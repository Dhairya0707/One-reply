// Keep literal examples and links intact. In prose, an em dash or a spaced
// double hyphen separates clauses. A range or a CLI option is not a separator.
export function cleanProse(text: string): string {
  return text.replace(/```[\s\S]*?```|`[^`\n]*`|https?:\/\/\S+|[ \t]*(?:—+|[ \t]--(?=[ \t]))[ \t]*/gu,
    (match, offset: number) => {
      if (/^(?:`|https?:)/u.test(match)) return match;
      const left = text[offset - 1];
      const right = text[offset + match.length];
      if (!left || !right || /[\r\n]/u.test(left + right) || /[,.;!?]/u.test(right)) return "";
      return /[,.;!?]/u.test(left) ? " " : ", ";
    });
}

export type DraftEdit = { draft: string; action: string };

const literal = /https?:\/\/[^\s]+|(?:^|\s)(?:[@#][\p{L}\p{N}_]+|--[\w-]+)|\b\d+(?:[.,–-]\d+)*%?/gu;
const firstPerson = /\b(?:i|me|my|mine|myself|we|our|us|hum|mera|meri|mujhe|maine)\b|मैं|मुझे/iu;
const negation = /\b(?:not|never|cannot|(?:do|does|did|is|are|was|were|have|has|had|would|could|should|wo|ca)n['’]?t)\b/iu;
const secondPerson = /\b(?:you|your|yourself|tum|aap)\b|तुम|आप/iu;

// Restore deliberate lowercase in light edits without downcasing new proper
// names, acronyms, URLs or commands. Never normalize casing on a mixed-case draft.
export function cleanDraft(text: string, edit?: DraftEdit) {
  const cleaned = cleanProse(text.trim()).trim();
  if (!edit || !["grammar", "polish"].includes(edit.action) || /\p{Lu}/u.test(edit.draft)) return cleaned;
  const original = new Set(edit.draft.match(/\p{L}+/gu));
  return cleaned.replace(/https?:\/\/\S+|`[^`]*`|(?<!\p{L})\p{Lu}\p{Ll}*(?!\p{L})/gu, word =>
    original.has(word.toLowerCase()) ? word.toLowerCase() : word);
}

function units(text: string) {
  return (text.normalize("NFC").toLowerCase().match(/[\p{L}\p{M}\p{N}]+/gu) || []).join("");
}

// Minimal edits should retain recognizable source wording. Consecutive
// character pairs work with unspaced scripts too. Skip very short drafts.
function lostWording(before: string, after: string) {
  const source = Array.from(before);
  if (source.length < 12) return false;
  const pairs = new Set<string>();
  const candidate = Array.from(after);
  for (let i = 1; i < candidate.length; i++) pairs.add(candidate[i - 1] + candidate[i]);
  let kept = 0;
  for (let i = 1; i < source.length; i++) {
    if (pairs.has(source[i - 1] + source[i])) kept++;
  }
  return kept < (source.length - 1) * 0.35;
}

function details(text: string) {
  return new Set((text.match(literal) || []).map(token => token.trim().replace(/[.,!?]+$/u, "")));
}

export function editProblem({ draft, action }: DraftEdit, text: string) {
  const normalize = (s: string) => s.trim().normalize("NFC").replace(/\r\n/g, "\n");
  if (!text || text.length > 4000) return "invalid";
  if (normalize(draft) === normalize(text)) return "unchanged";
  if (action === "custom") return null; // May explicitly request a new perspective or emoji.
  if (firstPerson.test(draft) && !secondPerson.test(draft) && secondPerson.test(text) && !firstPerson.test(text)) {
    return "perspective";
  }
  const original = details(draft), revised = details(text);
  if (original.size !== revised.size || [...original].some(token => !revised.has(token))) return "details";
  const before = units(draft), after = units(text);
  if (before && !after) return "invalid";
  if (action === "grammar" || action === "polish") {
    if (firstPerson.test(draft) && !firstPerson.test(text)) return "perspective";
    if (negation.test(draft) !== negation.test(text)) return "wording";
    if (lostWording(before, after)) return "wording";
    return null;
  }
  if (before === after) return "unchanged";
  // A modest floor filters punctuation swaps and one-letter changes. The
  // prompt aims higher, but short drafts need room to keep their meaning.
  const delta = Math.max(1, Math.ceil(before.length * 0.1));
  if (action === "shorter" && after.length > before.length - delta) return "length";
  if (action === "longer" && after.length < before.length + delta) return "length";
  return null;
}

export function repairEdit(edit: DraftEdit, problem: string) {
  if (edit.action === "grammar" || edit.action === "custom") return "";
  if (edit.action === "polish" && problem === "unchanged") return "";
  if (problem === "details") return "Keep the exact same numbers, links, mentions and hashtags. Do not introduce new ones.";
  if (problem === "wording") return "Only correct errors in the original words. Keep the language, speaker and meaning.";
  if (problem === "perspective") return "Keep the author's first-person perspective. Never give them advice.";
  if (edit.action === "shorter" || edit.action === "longer") return `The previous edit missed the length request. Make the original draft about 25% ${edit.action}. Keep all facts and never add filler.`;
  return "The previous edit barely changed the original. Change the wording to match the requested edit, keeping the same point.";
}

export function noEditMessage(action: string, problem: string) {
  if (problem === "unchanged" && action === "grammar") return "No grammar changes needed.";
  if (problem === "unchanged" && action === "polish") return "Your wording looks good as is.";
  if (action === "shorter") return "I couldn't shorten this without losing your point.";
  if (action === "longer") return "I couldn't expand this without adding details. Try adding a little more context.";
  return "I couldn't make a useful edit while keeping your meaning.";
}
