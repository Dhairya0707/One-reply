export async function getReplyFeedbackReport(db: D1Database, since: number) {
  const eligible = "r.status = 'succeeded' AND r.output_feature IS NOT NULL AND r.settled_at >= ?";
  const [outputs, reasons] = await db.batch([
    db.prepare(`SELECT r.output_feature AS feature, coalesce(r.memory_exposure, 'none') AS exposure,
        count(*) AS outputs, count(f.rating) AS rated, count(CASE WHEN f.rating = 'up' THEN 1 END) AS positive,
        round(avg(a.latency_ms)) AS latencyMs, round(avg(a.input_tokens)) AS inputTokens
      FROM usage_requests r LEFT JOIN reply_feedback f ON f.output_id = r.request_id
      LEFT JOIN ai_attempts a ON a.id = (
        SELECT id FROM ai_attempts WHERE request_id = r.request_id AND outcome = 'succeeded'
        ORDER BY attempt_order DESC, id LIMIT 1
      )
      WHERE ${eligible}
      GROUP BY r.output_feature, r.memory_exposure ORDER BY feature, exposure`).bind(since),
    db.prepare(`SELECT r.output_feature AS feature, reason.value AS reason, count(*) AS votes
      FROM usage_requests r JOIN reply_feedback f ON f.output_id = r.request_id
      JOIN json_each(f.reasons) reason
      WHERE ${eligible} AND f.rating = 'down'
      GROUP BY r.output_feature, reason.value ORDER BY feature, votes DESC, reason`).bind(since),
  ]);
  return { outputs: outputs.results, reasons: reasons.results };
}
