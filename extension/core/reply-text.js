// Provider responses can contain unpaired UTF-16 surrogates. They cannot render
// as characters, so remove only those invalid code units.
export function sanitizeReplyText(text) {
  return String(text ?? "").replace(
    /[\uD800-\uDBFF](?![\uDC00-\uDFFF])|(?<![\uD800-\uDBFF])[\uDC00-\uDFFF]/g,
    "",
  );
}
