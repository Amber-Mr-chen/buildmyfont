// Release check: node scripts/check-home-sections.mjs after npm run build
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';

const { sections } = JSON.parse(readFileSync('content/home.json', 'utf8'));
const html = readFileSync('dist/index.html', 'utf8');
const anchors = Array.from(html.matchAll(/<\w+\b[^>]*?\sid="([^"]+)"/g), match => match[1]);
let previous = anchors.indexOf('tool');
assert.ok(previous >= 0, 'Missing home tool');
for (const { id } of sections) {
  assert.equal(anchors.filter(value => value === id).length, 1, `Expected one home anchor: ${id}`);
  const index = anchors.indexOf(id);
  assert.ok(index > previous, `Out of order home section: ${id}`);
  previous = index;
}
console.log(`Verified ${sections.length} unique home sections after the tool.`);
