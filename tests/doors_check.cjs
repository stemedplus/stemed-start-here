// Checks the doorways page's data and link rules: node tests/doors_check.cjs
const assert = require('assert');
const D = require('../site/doors/doors.js');
assert.deepStrictEqual(D.DOORS.map(d => d.id), ['teach', 'study', 'people', 'career']);
for (const d of D.DOORS) {
  assert.strictEqual(d.steps.length, 5, d.id + ' has five steps');
  assert.ok(d.story.lines.length >= 4, d.id + ' story');
  assert.ok(d.beyond.length >= 1, d.id + ' trusted resources');
  for (const s of d.stats) assert.ok(s[0] in D.FALLBACK, 'fallback for ' + s[0]);
  const all = d.steps.flatMap(s => s.links).concat(d.more);
  for (const l of all) assert.match(l.href, /^https:\/\//, l.t);
}
assert.deepStrictEqual(D.order('career').map(d => d.id), ['career', 'teach', 'study', 'people']);
assert.deepStrictEqual(D.order('nope').map(d => d.id), ['teach', 'study', 'people', 'career']);
const atl = { href: 'x', kind: 'atlas', topic: 'formal_education', src: 'library' };
assert.strictEqual(D.linkFor(atl, '', ''), 'https://stemedplus.github.io/stemed-atlas/#p=formal_education&s=library');
assert.strictEqual(D.linkFor(atl, '', 'physics'), 'https://stemedplus.github.io/stemed-atlas/#p=formal_education&s=library&d=physics');
const pd = { href: 'https://stemedplus.github.io/stemed-professional-development/', kind: 'pd' };
assert.strictEqual(D.linkFor(pd, 'k12', ''), pd.href + '#audience=K-12%20teachers');
assert.strictEqual(D.linkFor(pd, '', ''), pd.href);
const fund = { href: 'https://stemedplus.github.io/stemed-funding/#kind=Research', kind: 'funding' };
assert.strictEqual(D.linkFor(fund, 'grad', ''), 'https://stemedplus.github.io/stemed-funding/#kind=Students%20and%20training');
assert.strictEqual(D.linkFor(fund, '', 'physics', 'Physics'), 'https://stemedplus.github.io/stemed-funding/#kind=Research&discipline=Physics');
const jobs = { href: 'https://stemedplus.github.io/stemed-jobs/', kind: 'jobs' };
assert.strictEqual(D.linkFor(jobs, 'grad', 'chemistry', 'Chemistry'), jobs.href + '#aud=postdocs&disc=Chemistry');
const tl = { href: 'https://stemedplus.github.io/stemed-digital-tools/', kind: 'tools' };
assert.strictEqual(D.linkFor(tl, 'k12', 'physics', 'Physics'), tl.href + '#level=K-12&discipline=Physics');
const c = D.countsFrom({ items: [{ s: 'library', p: ['formal_education'] }, { s: 'library', p: [] }, { s: 'jobs' }] });
assert.strictEqual(c.libteach, 1); assert.strictEqual(c.jobs, 1);
console.log('doors ok');
