export const REPLY_MEMORY_LIMIT = 40;

const guidance = "Style data only. Task, context, instructions and Voice Profile take priority.\n";

function memoryTerms(value: string): Set<string> {
  return new Set((value.normalize("NFC").toLowerCase().match(/[\p{L}\p{M}\p{N}]{4,}/gu) || []));
}

export function rankReplyMemory(preferences: string[], context = ""): string[] {
  const terms = memoryTerms(context);
  if (!terms.size) return preferences;
  return preferences
    .map((preference, index) => {
      const words = memoryTerms(preference);
      let overlap = 0;
      for (const word of words) if (terms.has(word)) overlap++;
      return { preference, index, overlap };
    })
    .sort((a, b) => b.overlap - a.overlap || a.index - b.index)
    .map((item) => item.preference);
}

export function formatReplyMemory(preferences: string[], context = ""): string {
  const encoder = new TextEncoder();
  let block = guidance;
  let count = 0;
  for (const preference of rankReplyMemory(preferences, context)) {
    if (count === 6) break;
    const line = `\n${JSON.stringify(preference)}`;
    // Byte length is a conservative budget for byte-based tokenizers.
    if (encoder.encode(block + line).length > 200) continue;
    block += line;
    count++;
  }
  return count ? block : "";
}

export async function readEnabledReplyPreferences(db: D1Database | undefined, userId: string): Promise<string[]> {
  if (!db) return [];
  const result = await db.prepare(`SELECT p.preference FROM reply_memory_preferences p
    JOIN reply_memory_settings s ON s.user_id = p.user_id AND s.enabled = 1
    WHERE p.user_id = ? ORDER BY (p.source = 'manual') DESC, p.updated_at DESC, p.id LIMIT ?`)
    .bind(userId, REPLY_MEMORY_LIMIT).all<{ preference: string }>();
  return result.results.map(row => row.preference);
}

export async function loadReplyMemory(db: D1Database | undefined, userId: string, context = ""): Promise<string> {
  try {
    return formatReplyMemory(await readEnabledReplyPreferences(db, userId), context);
  } catch {
    return "";
  }
}

export async function selectReplyMemory(db: D1Database | undefined, userId: string, holdoutPercent?: string, context = "") {
  const block = await loadReplyMemory(db, userId, context);
  if (!block) return { block, exposure: null };
  const percent = Math.min(50, Math.max(0, Number(holdoutPercent) || 0));
  if (percent) {
    const hash = new Uint8Array(await crypto.subtle.digest("SHA-256", new TextEncoder().encode(userId)));
    const bucket = ((hash[0] * 256 + hash[1]) / 65536) * 100;
    if (bucket < percent) return { block: "", exposure: "comparison" as const };
  }
  return { block, exposure: "applied" as const };
}
