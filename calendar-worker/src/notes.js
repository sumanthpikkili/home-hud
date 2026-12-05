// The iPhone Shortcut sends plain text: notes separated by a line of just "---".
// Each note's first line is its title; the rest are its lines.
const BULLET = /^\s*(?:[-*•◦▪]|\[[ xX]?\]|[☐☑✓✔])\s*/;

export function parseNotes(text) {
  return ('\n' + String(text).replace(/\r\n?/g, '\n') + '\n')
    .split(/\n\s*-{3,}\s*(?=\n)/)
    .map((block) => block.split('\n').map((l) => l.replace(BULLET, '').trim()).filter(Boolean))
    .filter((lines) => lines.length)
    .slice(0, 12)
    .map((lines) => ({ title: lines[0].slice(0, 80), lines: lines.slice(1, 61).map((l) => l.slice(0, 200)) }));
}
