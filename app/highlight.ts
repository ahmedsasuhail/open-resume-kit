// Colours JSON text like a code editor: keys, strings, numbers, true/false/null and punctuation.
// Pure function: it returns HTML for a <pre> that sits behind the (transparent) editor textarea, so it must
// keep the text exactly as it is, character for character. It also copes with half-typed JSON.

const TOKEN = /("(?:[^"\\\n]|\\.)*")(\s*:)?|(-?\d+(?:\.\d+)?(?:[eE][+-]?\d+)?)|\b(true|false|null)\b|([{}[\],:])/g;

const escapeHtml = (text: string): string => text.replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;");

const span = (kind: string, text: string): string => `<span class="tok-${kind}">${escapeHtml(text)}</span>`;

export function highlightJson(text: string): string {
  let html = "";
  let last = 0;
  for (const match of text.matchAll(TOKEN)) {
    const index = match.index ?? 0;
    html += escapeHtml(text.slice(last, index));
    const [whole, string, colon, number, literal] = match;
    if (string !== undefined) {
      // A string followed by a colon is a key.
      html += colon ? span("key", string) + span("punc", colon) : span("str", string);
    } else if (number !== undefined) html += span("num", number);
    else if (literal !== undefined) html += span("lit", literal);
    else html += span("punc", whole);
    last = index + whole.length;
  }
  html += escapeHtml(text.slice(last));
  // A final line break would not take up a row in a <pre>, but it does in a textarea.
  return text.endsWith("\n") ? `${html}\n` : html;
}
