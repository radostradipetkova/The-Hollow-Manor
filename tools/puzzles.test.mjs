// Checks for puzzle answers that must never leak into the journal.
import assert from 'node:assert/strict';
import test from 'node:test';
import { readFileSync } from 'node:fs';

const src = f => readFileSync(new URL('../src/' + f, import.meta.url), 'utf8');
const slice = (s, from, to) => { const a = s.indexOf(from), b = s.indexOf(to, a); assert.ok(a !== -1 && b > a, from); return s.slice(a, b); };

test('cell walls give the frequency only as four steps, never the answer',()=>{
  const cells = src('cycle-02/02-cell-block.js');
  const CELLTX = new Function(slice(cells, 'const CELLTX=', 'const FOUR=') + 'return CELLTX')();
  const all = CELLTX.join('\n');
  assert.doesNotMatch(all, /91[.,]7|917/);
  for (const clue of ['began at 80', 'increased it by 15', 'lowered it by 4', 'seven tenths higher']) assert.match(all, new RegExp(clue));
  assert.equal(80 + 15 - 4 + 0.7, 91.7);
  assert.match(src('core/01-ui-and-input-puzzles.js'), /radioDigits\.join\(''\)==='917'/);
});

test('old journals lose the recording timestamps and the old frequency line, nothing else',()=>{
  const cells = src('cycle-02/02-cell-block.js');
  const env = { notes: [], JB: null };
  const run = new Function('env', 'with(env){' + slice(cells, 'const CELLTX=', 'const FOUR=') + slice(cells, 'function scrubC2Notes', 'ROOMS.ctrl2') + 'scrubC2Notes();return CELLTX}');
  env.notes = [
    { title: 'Recording 07-B', text: 'EXPERIMENT 07-B [04:48]: Subject 07 destroys the machine.' },
    { title: 'Cell D', text: 'Cell D. ... "I remembered. She talks to us at 91.7. Listen."' },
    { title: 'Mara\u2019s note', text: 'Untouched [12:00]: keep me.' }];
  env.JB = [{ title: 'Recording 07-A', text: 'EXPERIMENT 07-A [01:05]: Subject 07 carries a woman into the sunrise.' }];
  const CELLTX = run(env);
  assert.equal(env.notes[0].text, 'EXPERIMENT 07-B: Subject 07 destroys the machine.');
  assert.equal(env.notes[1].text, CELLTX[3]);
  assert.equal(env.notes[2].text, 'Untouched [12:00]: keep me.');
  assert.equal(env.JB[0].text, 'EXPERIMENT 07-A: Subject 07 carries a woman into the sunrise.');
  for (const n of [...env.notes, ...env.JB]) assert.doesNotMatch(n.text, /\[0\d:\d\d\]|91\.7/);
});

test('no recording timestamp is written into the journal any more',()=>{
  for (const f of ['cycle-02/01-changed-entrance-hall.js', 'cycle-02/04-restructured-route.js'])
    assert.doesNotMatch(src(f), /addNote\('Recording '[^;]*\['\+t\+'\]/);
});
