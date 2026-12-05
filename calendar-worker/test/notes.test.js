import { test } from 'node:test';
import assert from 'node:assert/strict';
import { parseNotes } from '../src/notes.js';

test('splits Shortcut text into titled notes and strips bullets', () => {
  const text = 'Important\r\n- Call the plumber\r\n\r\n☐ Renew passport\r\n---\r\nPacking\r\n• Chargers\r\n---\nGroceries\nMilk\nEggs\n';
  assert.deepEqual(parseNotes(text), [
    { title: 'Important', lines: ['Call the plumber', 'Renew passport'] },
    { title: 'Packing', lines: ['Chargers'] },
    { title: 'Groceries', lines: ['Milk', 'Eggs'] },
  ]);
});

test('drops ticked Markdown checklist items from Apple Notes', () => {
  const text = '# Costco\n- [x] Chicken\n- [ ] Eggs\n- [X] Rice\n☑ Paper towels\n- [ ] Coffee - dark roast\n';
  assert.deepEqual(parseNotes(text), [{ title: 'Costco', lines: ['Eggs', 'Coffee - dark roast'] }]);
});

test('keeps an empty list as a title only, ignores blank blocks', () => {
  assert.deepEqual(parseNotes('---\n\n---\nGroceries\n---\n'), [{ title: 'Groceries', lines: [] }]);
  assert.deepEqual(parseNotes(''), []);
});
