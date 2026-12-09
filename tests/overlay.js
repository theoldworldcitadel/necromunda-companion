// Drop-in test for Game DESIGN data: builds a throwaway copy with synthetic files in data/game-design/
// (values are obviously fake test markers, never shipped) and checks the app renders every documented field.
const { chromium } = require('playwright-core'); const fs = require('fs'), path = require('path'), { execFileSync } = require('child_process');
const ROOT = path.resolve(__dirname, '..'), TMP = fs.mkdtempSync('/tmp/nc-overlay-');
let pass = 0, fail = 0; const check = (c, m) => { if (c) pass++; else { fail++; console.log('  ✗ ' + m); process.exitCode = 1; } };
const DATA = path.join(TMP, 'data'); fs.mkdirSync(path.join(DATA, 'gangs'), { recursive: true });
for (const f of fs.readdirSync(path.join(ROOT, 'data')).filter(n => n.endsWith('.json'))) fs.copyFileSync(path.join(ROOT, 'data', f), path.join(DATA, f));
for (const f of fs.readdirSync(path.join(ROOT, 'data/gangs'))) fs.copyFileSync(path.join(ROOT, 'data/gangs', f), path.join(DATA, 'gangs', f));
fs.symlinkSync(path.join(ROOT, 'data/img'), path.join(DATA, 'img'));
const GD = path.join(DATA, 'game-design'); fs.mkdirSync(path.join(GD, 'gangs'), { recursive: true });
const W = (f, o) => fs.writeFileSync(path.join(GD, f), JSON.stringify(o, null, 1));
W('units.json', { schemaVersion: '1.0', units: [
  { id: 'orlock-road-captain', summary: 'TEST-SUMMARY', role: 'TEST-ROLE', profile: { stats: [{ label: 'TA', value: 'T1' }, { label: 'TB', value: 'T2' }], note: 'TEST-NOTE' },
    wargearList: [{ wargear: 'grenade-launcher', cost: 99, note: 'TEST-WG' }], skills: [{ name: 'TEST-SKILL', text: 'TEST-SKILL-TEXT' }], specialRules: [{ name: 'TEST-RULE', text: 'x' }],
    cost: { credits: 123, note: 'TEST-COST' }, background: 'TEST-BACKGROUND', sources: [{ type: 'book', title: 'TEST-BOOK', page: '1' }] },
  { id: 'test-new-unit', gang: 'test-gang', name: 'TEST NEW UNIT', category: 'gang', type: 'TEST-TYPE', summary: 'TEST', sources: [{ type: 'book', title: 'TEST-BOOK' }] }] });
W('wargear.json', { schemaVersion: '1.0', wargear: [{ id: 'grenade-launcher', profile: [{ name: 'TEST-PROFILE', stats: [{ label: 'R', value: 'T9' }] }], traits: [{ name: 'TEST-TRAIT' }], cost: 7 }] });
W('dramatis-personae.json', { schemaVersion: '1.0', status: 'supplied', entries: [{ id: 'test-dp', gang: 'test-gang', name: 'TEST DRAMATIS', summary: 'TEST', sources: [{ type: 'book', title: 'TEST-BOOK' }] }] });
W('gangs/test-gang.json', { schemaVersion: '1.0', id: 'test-gang', name: 'TEST GANG', overview: 'TEST-OVERVIEW' });
W('gangs/orlock.json', { schemaVersion: '1.0', id: 'orlock', overview: 'TEST-ORLOCK-OVERVIEW' });
const out = execFileSync('python3', [path.join(ROOT, 'tools/build.py')], { env: Object.assign({}, process.env, { NC_DATA: DATA, NC_DIST: path.join(TMP, 'dist') }) }).toString();
check(/overlay merged: units, wargear, dramatis-personae, gang:orlock, gang:test-gang/.test(out), 'build reports the merged Game DESIGN files');
(async () => {
  const b = await chromium.launch({ executablePath: '/usr/bin/google-chrome', args: ['--no-sandbox'] });
  const pg = await b.newPage(); const errs = []; pg.on('pageerror', e => errs.push(e.message));
  const U = 'file://' + path.join(TMP, 'dist/index.html');
  const txt = async h => { await pg.goto(U + h); await pg.waitForSelector('#main h1'); return pg.textContent('#main'); };
  let t = await txt('#/unit/orlock-road-captain');
  for (const s of ['TEST-SUMMARY', 'TEST-ROLE', 'T1', 'TEST-NOTE', '99 cr', 'TEST-SKILL-TEXT', 'TEST-RULE', '123 credits', 'TEST-BACKGROUND', 'TEST-BOOK']) check(t.includes(s), 'unit page renders ' + s);
  check(!/What they do/.test(t), 'filled summary replaces its pending block');
  check(t.includes('Build options in the kit') && t.includes('2x Road Captain'), 'gallery build options kept after merge');
  t = await txt('#/wargear/grenade-launcher'); check(t.includes('TEST-PROFILE') && t.includes('T9') && t.includes('TEST-TRAIT'), 'wargear profile panel renders');
  t = await txt('#/gangs'); check(t.includes('TEST GANG'), 'new gang appears');
  t = await txt('#/gang/test-gang'); check(t.includes('TEST-OVERVIEW') && t.includes('TEST NEW UNIT'), 'new gang page lists its overview and units');
  t = await txt('#/gang/orlock'); check(t.includes('TEST-ORLOCK-OVERVIEW') && t.includes('53 photos'), 'existing gang overview merged, photos kept');
  t = await txt('#/dramatis-personae'); check(t.includes('TEST DRAMATIS'), 'Dramatis Personae entries render');
  t = await txt('#/unit/test-dp'); check(t.includes('TEST DRAMATIS'), 'Dramatis Personae entry has a detail page');
  t = await txt('#/search?q=TEST'); check(t.includes('TEST NEW UNIT'), 'merged data is searchable');
  check(!errs.length, 'no page errors ' + errs.join(' | '));
  await b.close(); fs.rmSync(TMP, { recursive: true, force: true });
  console.log(`overlay: ${pass} passed, ${fail} failed`);
})().catch(e => { console.error(e); process.exit(1); });
