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

test('chapel balance: of all 24 orders of 2, 3, 5 and 7, only the two mirror images balance',()=>{
  const ch = src('maze/06-chapel.js');
  const { bSolved, bMoments } = new Function(slice(ch, 'const BW=', 'const bLocked=') + 'return {bSolved,bMoments}')();
  const perms = a => a.length < 2 ? [a] : a.flatMap((x, i) => perms([...a.slice(0, i), ...a.slice(i + 1)]).map(p => [x, ...p]));
  const ok = perms([0, 1, 2, 3]).filter(h => bSolved(h)).map(h => h.map(i => [2, 3, 5, 7][i]).join(','));
  assert.deepEqual(ok.sort(), ['2,7,5,3', '3,5,7,2']);
  assert.equal(bSolved([-1, -1, -1, -1]), false, 'an empty beam is level but never solved');
  assert.equal(bSolved([0, -1, -1, 0]), false);
  assert.deepEqual(bMoments([0, 3, 2, 1]), [2 * 2 + 7, 5 + 3 * 2]);
  for (const t of ['11', 'LO', 'moment']) assert.doesNotMatch(ch.match(/(?:say|blMsg|showNote)\([^)]*\)/g).join('\n'), new RegExp('\\b' + t + '\\b'));
});

test('garden: the gardener’s notes have exactly one answer, and the text never states it',()=>{
  const h = src('maze/05-harder.js');
  const GNOTE = new Function(slice(h, 'const GNOTE=', 'const GDROWN=') + 'return GNOTE')();
  const sols = [];
  for (let w = 0; w <= 15; w++) for (let r = 0; r <= 15; r++) for (let y = 0; y <= 15; y++) for (let b = 0; b <= 15; b++) for (let p = 0; p <= 15; p++) {
    const v = [w, r, y, b, p];
    if (w === 1 && r === 2 * w && y === b - 1 && b === p + 2 && new Set(v).size === 5 && w + r + y + b + p === 15 && v.every(x => x > 0)) sols.push(v.join(','));
  }
  assert.deepEqual(sols, ['1,2,4,5,3']);
  // the clue "two measures more" is allowed; a finished amount such as "four measures" is not
  assert.doesNotMatch(GNOTE, /\b(two|three|four|five) measures?\b(?! more)|\b[2-5] measures?\b/i);
  const GDN = new Function(slice(h, 'const GDN=', 'const GNOTE=') + 'return GDN')();
  assert.deepEqual(Object.fromEntries(GDN.map(g => [g[0], g[2]])), { purple: 3, white: 1, blue: 5, red: 2, yellow: 4 });
});

test('vault: the dial and the plates start scrambled, and the plates can still be solved',()=>{
  const v = src('maze/07-vault.js');
  const { VR0, VPS, vpScramble, vpSolved } = new Function(slice(v, 'const VSEAL=', 'const vState=') + slice(v, 'const vpSide=', 'const VPPT=') + 'return {VR0,VPS,vpScramble,vpSolved}')();
  assert.ok(VR0.every(r => r > 0 && r < 8), 'every brass ring must be turned');
  const start = vpScramble(), key = a => a.join(','), seen = new Map([[key(start), 0]]), q = [start];
  assert.equal(start.filter(x => x === -1).length, 1);
  assert.deepEqual([...start].sort(), [-1, 0, 1, 2, 3, 4, 5, 6, 7]);
  assert.equal(vpSolved(start), false);
  let dist = -1;
  while (q.length) { const s = q.shift(), d = seen.get(key(s)); if (vpSolved(s)) { dist = d; break; }
    const e = s.indexOf(-1);
    for (const m of [-3, 3, -1, 1]) { const n = e + m; if (n < 0 || n > 8 || (m === -1 && e % 3 === 0) || (m === 1 && e % 3 === 2)) continue;
      const t = s.slice(); t[e] = t[n]; t[n] = -1; if (!seen.has(key(t))) { seen.set(key(t), d + 1); q.push(t); } } }
  assert.ok(dist >= 6 && dist <= 12, 'shortest solution is ' + dist + ' slides');
});

test('vault plates: the groove is checked, not hidden numbers; alike plates are interchangeable',()=>{
  const v = src('maze/07-vault.js');
  const { VPS, vpSolved, vpPath, vpTrace } = new Function(slice(v, 'const VSEAL=', 'const vState=') + slice(v, 'const vpSide=', 'const VPPT=') + 'return {VPS,vpSolved,vpPath,vpTrace}')();
  assert.doesNotMatch(slice(v, 'function vpPlate', 'let VPART'), /'I','II'|VIII/, 'no numerals on the plates');
  const solved = Array(9).fill(-1); VPS.forEach((cell, p) => solved[cell] = p);
  assert.ok(vpSolved(solved)); assert.deepEqual(vpTrace(solved), VPS);
  const look = p => vpPath(p).slice().sort().join('');
  const alike = [0, 1, 2, 3, 4, 5, 6, 7].filter(p => look(p) === 'LR');
  assert.equal(alike.length, 4, 'four straight plates');
  /* every ordering of the four straight plates in the straight cells is accepted */
  const cells = alike.map(p => VPS[p]);
  const perms = a => a.length < 2 ? [a] : a.flatMap((x, i) => perms([...a.slice(0, i), ...a.slice(i + 1)]).map(t => [x, ...t]));
  for (const o of perms(alike)) { const c = solved.slice(); cells.forEach((cell, i) => c[cell] = o[i]); assert.ok(vpSolved(c), 'straights ' + o); }
  /* swapping two bent plates breaks the groove; so does a gap anywhere but the catch */
  const bent = [0, 1, 2, 3, 4, 5, 6, 7].filter(p => look(p) !== 'LR');
  for (let i = 0; i < bent.length; i++) for (let j = i + 1; j < bent.length; j++) { const c = solved.slice(), a = VPS[bent[i]], b = VPS[bent[j]]; [c[a], c[b]] = [c[b], c[a]]; assert.equal(vpSolved(c), false, 'bent ' + bent[i] + '/' + bent[j]); }
  for (let e = 0; e < 8; e++) { const c = solved.slice(); c[8] = c[e]; c[e] = -1; assert.equal(vpSolved(c), false, 'gap at ' + e); }
});

test('descent: from the top and from every landing, a player steering in time always has a way down',()=>{
  const d = src('maze/09-descent.js');
  const { dsReach, DSROWS, DSCP, DSLAT } = new Function(slice(d, 'const DSL=', 'const DS={') + 'return {dsReach,DSROWS,DSCP,DSLAT}')();
  for (let cp = 0; cp < DSCP.length; cp++) assert.ok(dsReach(DSROWS, DSLAT * .8, .3, cp), 'no way down from landing ' + cp);
  for (const r of DSROWS) assert.ok((r.h || '') + (r.c || '') + (r.s || '') !== '012', 'a row closes all three lanes at ' + r.y);
  /* and the late rows really do ask for something: at half the steering speed some row cannot be made */
  assert.ok(!dsReach(DSROWS, DSLAT * .5, .3, 0));
  for (const cp of DSCP.slice(1)) assert.ok(DSROWS.every(r => r.y + 6 > cp + 12 + 90 || r.y + 34 < cp + 12), 'a hole sits too close below the landing at ' + cp);
});

test('elevator: every breach leaves time to cross from a standstill, at every stage of the hunt', () => {
  const d = src('maze/10-elevator.js');
  const m = new Function('T', slice(d, 'const EZ=', '/* ---------- the top landing') + 'return {eBreach,eCross,EBR,EZ,ECAGE,EBZ}')({});
  const cross = m.eCross();
  assert.ok(cross < 2.2, 'crossing takes ' + cross);
  for (let n = 0; n <= 3; n++) for (let i = 0; i < m.EBR.length; i++) {
    const b = m.eBreach(i, n, 5);
    assert.ok(b.per - b.live >= cross + .3, 'breach ' + i + ' with ' + n + ' seals leaves ' + (b.per - b.live).toFixed(2) + 's');
    assert.ok(b.warn < b.per - b.live, 'the warning fits inside the clear time');
  }
  /* no breach so close to a landing that the cage would stop inside it */
  for (const z of m.EBR) for (const f of m.EZ) assert.ok(Math.abs(z - f) > m.ECAGE + m.EBZ + 40, 'breach at ' + z + ' crowds the landing at ' + f);
});

test('elevator: the initial animation frame keeps cable strain finite and responsive', () => {
  const d = src('maze/10-elevator.js');
  const state = { t:0, br:[] };
  const step = new Function('ET','clamp','noise',slice(d, 'const ESEG=', 'function eHome()') +
    'eAscReset(0); ET.br=[]; return eAscStep')(state,(v,lo,hi)=>Math.max(lo,Math.min(v,hi)),()=>{});
  step(0,0);
  assert.equal(state.strain,14);
  step(.025,.025);
  assert.ok(Number.isFinite(state.strain) && state.strain>14);
});

test('closing a solved puzzle pays once and its timer never closes the next panel',()=>{
  const timers = [];
  let rewards = 0;
  const ui = src('core/01-ui-and-input-puzzles.js');
  const app = new Function('setTimeout', `
    let mode='play', modal=null;
    const keys={}, $=()=>({classList:{add(){},remove(){}}}), saveGame=()=>{};
    ${slice(ui,'function openModal(', 'function showNote(')}
    return {openModal,finishModal,closeModal,current:()=>modal?.id};
  `)(f=>timers.push(f));
  app.openModal('lock');
  app.finishModal(()=>rewards++,700);
  app.closeModal();
  app.openModal('lock');
  timers.shift()();
  assert.equal(app.current(),'lock');
  assert.equal(rewards,1);
  app.finishModal(()=>rewards++,700);
  timers.shift()();
  assert.equal(app.current(),undefined);
  assert.equal(rewards,2);
});
