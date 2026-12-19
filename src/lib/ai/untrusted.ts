// Escapes untrusted data before it is wrapped in prompt markers, so a nested
// closing tag or mixed-case marker can never break out of the data region.
export function escapeUntrusted(text: string): string {
  return text
    .replaceAll("&", "&amp;")
    .replaceAll("<", "&lt;")
    .replaceAll(">", "&gt;");
}
