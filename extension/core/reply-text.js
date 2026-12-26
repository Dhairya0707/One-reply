// Provider responses can contain unpaired UTF-16 surrogates or orphaned
// emoji skin-tone modifiers (e.g. a lone 🏻 left after stripping a base emoji).
export function sanitizeReplyText(text) {
  return String(text ?? "")
    .replace(/[\uD800-\uDBFF](?![\uDC00-\uDFFF])|(?<![\uD800-\uDBFF])[\uDC00-\uDFFF]/g, "")
    .replace(/(?<!\p{Emoji_Modifier_Base})\p{Emoji_Modifier}/gu, "")
    .replace(/(?:^|\s)\u200D+|\u200D+(?=\s|$)/gu, (m) => (m.startsWith(" ") ? " " : ""));
}
