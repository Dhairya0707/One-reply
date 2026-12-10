import { REPLY_MEMORY_LIMIT } from "./reply-memory";

const rules = [
  { id: "style-length", reason: "too_long", opposite: "too_short", preference: "Keep replies concise." },
  { id: "style-length", reason: "too_short", opposite: "too_long", preference: "Give replies a little more detail." },
  { id: "style-tone", reason: "too_formal", opposite: "too_casual", preference: "Use a conversational tone." },
  { id: "style-tone", reason: "too_casual", opposite: "too_formal", preference: "Use a more formal tone." },
  { id: "style-emoji", reason: "too_many_emojis", opposite: null, preference: "Avoid unnecessary emojis." },
];

export function replyMemoryLearningStatements(db: D1Database, user: string, output: string) {
  const optedIn = `SELECT s.evidence_after FROM reply_memory_settings s
    JOIN users u ON u.id = s.user_id AND u.status = 'active'
    WHERE s.user_id = ? AND s.enabled = 1
      AND EXISTS (SELECT 1 FROM usage_requests r WHERE r.request_id = ? AND r.user_id = s.user_id
        AND r.status = 'succeeded' AND r.output_feature IS NOT NULL)`;

  return rules.flatMap(({ id, reason, opposite, preference }) => {
    const promote = db.prepare(`WITH eligible AS (${optedIn}),
      evidence AS (
        SELECT r.request_id, r.admitted_date_utc,
          EXISTS (SELECT 1 FROM json_each(f.reasons) WHERE value = ?) AS supports,
          EXISTS (SELECT 1 FROM json_each(f.reasons) WHERE value = ?) AS conflicts
        FROM usage_requests r JOIN reply_feedback f ON f.output_id = r.request_id
        CROSS JOIN eligible
        LEFT JOIN reply_memory_removals removed ON removed.user_id = r.user_id AND removed.preference_id = ?
        WHERE r.user_id = ? AND f.rating = 'down' AND r.settled_at >= unixepoch() - 30 * 86400
          AND r.settled_at * 1000 > max(eligible.evidence_after, coalesce(removed.evidence_after, 0))
      )
      INSERT INTO reply_memory_preferences (user_id, id, preference, source, supporting_outputs)
      SELECT ?, ?, ?, 'learned', json_group_array(request_id) FROM evidence WHERE supports = 1 AND conflicts = 0
      HAVING count(*) >= 3 AND count(DISTINCT admitted_date_utc) >= 2
        AND NOT EXISTS (SELECT 1 FROM evidence WHERE conflicts = 1)
        AND (SELECT count(*) FROM reply_memory_preferences WHERE user_id = ?) < ?
        AND NOT EXISTS (SELECT 1 FROM reply_memory_preferences WHERE user_id = ? AND lower(preference) = lower(?))
      ON CONFLICT(user_id, id) DO NOTHING`)
      .bind(user, output, reason, opposite, id, user, user, id, preference, user, REPLY_MEMORY_LIMIT, user, preference);

    const retract = db.prepare(`WITH eligible AS (${optedIn})
      DELETE FROM reply_memory_preferences AS p
      WHERE p.user_id = ? AND p.id = ? AND p.preference = ? AND p.source = 'learned'
        AND EXISTS (SELECT 1 FROM eligible)
        AND EXISTS (SELECT 1 FROM json_each(p.supporting_outputs) WHERE value = ?)
        AND (
          SELECT count(*) < 3 OR count(DISTINCT r.admitted_date_utc) < 2
          FROM json_each(p.supporting_outputs) support
          JOIN usage_requests r ON r.request_id = support.value
          JOIN reply_feedback f ON f.output_id = support.value AND f.rating = 'down'
          WHERE EXISTS (SELECT 1 FROM json_each(f.reasons) WHERE value = ?)
            AND NOT EXISTS (SELECT 1 FROM json_each(f.reasons) WHERE value = ?)
        )`)
      .bind(user, output, user, id, preference, output, reason, opposite);
    return [retract, promote];
  });
}
