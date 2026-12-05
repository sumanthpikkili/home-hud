// The iPhone Shortcut sends plain text: notes separated by a line of just "---".
// Each note's first line is its title; the rest are its lines. Notes arrive as Markdown,
// so checklists look like "- [x] Milk" (ticked) and "- [ ] Eggs"; ticked items are dropped.
const BULLET = /^\s*(?:[-*+•◦▪]\s+|#+\s*)?/;
const BOX = /^(?:\[([ xX]?)\]|([☐☑✓✔]))\s*/;

function clean(line) {
  let l = line.replace(BULLET, '');
  const m = BOX.exec(l);
  if (m) {
    if ((m[1] || '').toLowerCase() === 'x' || /[☑✓✔]/.test(m[2] || '')) return '';
    l = l.slice(m[0].length);
  }
  return l.trim();
}

export function parseNotes(text) {
  return ('\n' + String(text).replace(/\r\n?/g, '\n') + '\n')
    .split(/\n\s*-{3,}\s*(?=\n)/)
    .map((block) => block.split('\n').map(clean).filter(Boolean))
    .filter((lines) => lines.length)
    .slice(0, 12)
    .map((lines) => ({ title: lines[0].slice(0, 80), lines: lines.slice(1, 61).map((l) => l.slice(0, 200)) }));
}
