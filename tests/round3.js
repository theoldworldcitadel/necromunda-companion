// Round-3 regression tests (Games DESIGN Editor r3, Game DESIGN reviewer rescore 2). Run: node tests/round3.js
const { chromium } = require('playwright-core'); const fs = require('fs'), path = require('path'), crypto = require('crypto');
const serve = require('./_server'); const R = require('./_routes');
let pass = 0, fail = 0; const check = (c, m) => { if (c) pass++; else { fail++; console.log('  ✗ ' + m); process.exitCode = 1; } };
const go = async (pg, hash) => { await pg.evaluate(h => { document.querySelector('#main').innerHTML = ''; if (location.hash === h) window.NCApp.route(); else location.hash = h; }, hash); await pg.waitForFunction(() => document.querySelector('#main h1'), null, { timeout: 5000 }); };
const text = pg => pg.evaluate(() => document.querySelector('#main').innerText.replace(/\s+/g, ' '));
const ROOT = path.resolve(__dirname, '..');
(async () => {
  const { srv, url } = await serve();
  const browser = await chromium.launch({ executablePath: '/usr/bin/google-chrome', args: ['--no-sandbox'] });
  try {
    const ctx = await browser.newContext({ viewport: { width: 390, height: 844 } }); const pg = await ctx.newPage(); const errs = []; pg.on('pageerror', e => errs.push(e.message));
    await pg.goto(url); await pg.waitForSelector('#main h1');
    const pending = [['van-saar-augurtek', 'Hive Secundus / Book of Desolation (2024)'], ['van-saar-gunntek', 'Hive Secundus / Book of Desolation (2024)'], ['van-saar-bioteknist', 'Hive Secundus / Book of Desolation (2024)'], ['van-saar-teknomat', 'Hive Secundus / Book of Desolation (2024)'], ['squat-exo-master', 'Halls of the Ancients (2025)'], ['squat-exo-kyn', 'Halls of the Ancients (2025)'], ['squat-svenotar-scout-trike', 'Halls of the Ancients (2025)']];
    for (const [id, book] of pending) {
      await go(pg, '#/unit/' + id); const t = await text(pg);
      check(!/not in the 2026 edition/i.test(t), `${id}: no 'not in the 2026 edition' claim`);
      check(/a 2017-edition book, not a 2026-only type/i.test(t), `${id}: says it is a 2017-edition book, not a 2026-only type`);
      check(!/rules pending/i.test(t), `${id}: no 'Rules pending' wording on the page`);
      const role = await pg.$$eval('.kv dt', l => { const d = l.find(x => x.textContent.trim() === 'Role'); return d ? d.nextElementSibling.textContent.trim() : ''; });
      check(!/^pending/i.test(role), `${id}: ROLE row does not show 'Pending (…)' ('${role}')`);
    }
    // S-7 reported rules
    for (const id of ['squat-exo-master', 'squat-exo-kyn']) { await go(pg, '#/unit/' + id); const t = await text(pg);
      check(/Reported by Sprues & Brews, not from the book/i.test(t), `${id}: Sprues & Brews text is labelled as reported, not from the book`);
      check((t.match(/Paragon of the Ancestors|Hot Headed/g) || []).length <= 2, `${id}: the reported rule text is not repeated more than in the labelled box`); }
    // N2-3 kits on Exo Master
    await go(pg, '#/unit/squat-exo-master'); { const kits = await pg.$$eval('.kv dt', l => { const d = l.find(x => x.textContent.trim() === 'Kits'); return d ? d.nextElementSibling.textContent : ''; });
      check(/Charter Masters and Drill Masters/.test(kits) && /Exo-kyn/.test(kits), `Exo Master lists both kits: ${kits}`); }
    // S-1 / N2-2 edition notes
    for (const [h, rx] of [['#/gang/squat', /predate Halls of the Ancients \(2025\)/], ['#/gang/van-saar', /predates Hive Secundus \/ Book of Desolation \(2024\)/], ['#/unit/squat-techmite-autoveyor', /also lets Charter Masters, Drill Masters, Exo Masters and Exo-kyn take a Techmite Autoveyor/], ['#/unit/squat-techmite-oculi', /also lets Charter Masters and Drill Masters take a Techmite Oculi/]]) {
      await go(pg, h); check(rx.test(await text(pg)), `${h}: edition note about the later 2017-edition book`); }
    // S-3, S-6 roles and edition terms
    await go(pg, '#/unit/servalen-and-hardcase-cyber-mastiff'); check(/Bounty Hunter · law-abiding gangs/.test(await pg.$$eval('.kv', l => l[0].innerText)), "Servalen's role says law-abiding gangs");
    await go(pg, '#/unit/mind-locked-wyrd'); check(/Psi-Syndica/.test(await pg.$$eval('.kv', l => l[0].innerText)) && !/Psi-syndica/.test(await pg.$$eval('.kv', l => l[0].innerText)), "Mind-locked Wyrd role capitalises Psi-Syndica");
    await go(pg, '#/about'); { const t = await text(pg); check(!/Labels follow the 2017–2023 books/.test(t) && /later N18 books/.test(t), 'About: label wording mentions later N18 books'); }
    // S-2 aliases
    for (const [q, want] of [['Kria the Huntress', /Kria Kytoro/], ['KB-88', /Servalen/], ['Deacon Malakev', /Klovis the Redeemer/], ['Lady Haera 13th Daughter', /Lady Haera/]]) {
      await go(pg, '#/search?q=' + encodeURIComponent(q)); const names = await pg.$$eval('#s-res h3', l => l.slice(0, 5).map(x => x.textContent)); check(names.some(n => want.test(n)), `'${q}' finds its entry: ${names.join(' | ')}`); }
    // N2-4 DP intro
    await go(pg, '#/dramatis-personae'); { const t = await text(pg); check((t.match(/named characters with their own rules/gi) || []).length === 1, 'Dramatis Personae intro does not repeat itself'); }
    // N2-6 title
    await go(pg, '#/wargear/listed-shard'); check(!/_/.test(await pg.title()), 'listed-shard tab title has no underscore: ' + await pg.title());
    check(!errs.length, 'no page errors ' + errs.slice(0, 2));
    await ctx.close();
  } finally { await browser.close(); srv.close(); }
  // N2-8 fingerprint recipe
  { const G = path.join(ROOT, 'data/game-design'); const files = ['units.json', 'wargear.json', 'dramatis-personae.json', ...fs.readdirSync(path.join(G, 'gangs')).filter(f => f.endsWith('.json')).sort().map(f => 'gangs/' + f)];
    const h = crypto.createHash('sha256'); for (const f of files) { h.update(Buffer.from(f, 'utf8')); h.update(Buffer.from([0])); h.update(fs.readFileSync(path.join(G, f))); h.update(Buffer.from([0])); }
    const fp = h.digest('hex').slice(0, 16); const doc = fs.readFileSync(path.join(ROOT, 'docs/data-issues-for-game-design.md'), 'utf8');
    check(doc.includes(fp) && /relative path/i.test(doc), `data-issues fingerprint matches the documented recipe (${fp})`); }
  console.log(`round3: ${pass} passed, ${fail} failed`);

// ---- round 6 data (Game DESIGN) and Road Warrior typing, as rendered
{
  const { srv, url } = await serve();
  const browser = await chromium.launch({ executablePath: '/usr/bin/google-chrome', args: ['--no-sandbox'] });
  try {
    const ctx = await browser.newContext({ viewport: { width: 390, height: 844 } }); const pg = await ctx.newPage(); await pg.goto(url); await pg.waitForSelector('#main h1');
    const stats = async id => { await go(pg, '#/unit/' + id); return pg.evaluate(() => { const o = {}; document.querySelectorAll('.statline .sc, .stattext .st').forEach(c => { const l = c.querySelector('.sl,dt'), v = c.querySelector('.sv,dd'); if (l && v) o[l.textContent.trim()] = v.textContent.trim(); }); return o; }); };
    for (const [id, lab, want] of [['grendl-grendlsen', 'T', '4'], ['yolanda-skorn', 'A', '2'], ['apollus-kage', 'T', '3'], ['eightfold-harvest-lord', 'Wil', '8+'], ['brute-iron-automata', 'Int', '8+'], ['vorgen-gunner-mortz', 'WS', '5+'], ['the-hermaphage-magos', 'Wil', '6+']]) {
      const s = await stats(id); check(s[lab] === want, `${id} ${lab} is ${want} (shows ${s[lab]})`); }
    await go(pg, '#/unit/apollus-kage'); const t = await text(pg); check(/T is 3\. The Necro-vox card prints T 4/.test(t) && !/tough \(T 4\)/.test(t), 'Apollus Kage: summary no longer says T 4; the profile note explains that the card prints T 4 while the value is 3');
    await go(pg, '#/unit/the-hermaphage-magos'); { const t = await text(pg); check(/Willpower is 6\+ on the Necro-vox card and on Yaktribe/.test(t) && /print 5\+/.test(t), 'Hermaphage Magos note names both Wil values'); }
    for (const id of ['orlock-road-shooter', 'orlock-road-blaster', 'orlock-road-engineer', 'orlock-road-enforcer']) {
      await go(pg, '#/unit/' + id); const kv = await pg.$$eval('.kv', l => l[0].innerText.replace(/\s+/g, ' ')); const src = await pg.evaluate(() => [...document.querySelectorAll('#main a')].map(a => a.href).join(' '));
      check(/TYPE Ganger(?! \(Specialist\))/.test(kv) && !/Specialist/.test(kv), `${id} type is Ganger: ${kv.slice(0, 120)}`);
      check(/tabletop-battles-reviews-underhive-journal-orlocks/.test(src), `${id} cites the Tabletop Battles Orlocks review`); }
    for (const id of ['grendl-grendlsen', 'urson-grimjarl']) { await go(pg, '#/unit/' + id); const kv = await pg.$$eval('.kv', l => l[0].innerText.replace(/\s+/g, ' ')); const ok = id === 'grendl-grendlsen' ? /GANG Any gang/.test(kv) : /GANG Ironhead Squat Prospectors/.test(kv); check(ok, `${id} gang row (tiedTo null in the data): ${kv.slice(0, 80)}`); }
    await go(pg, '#/unit/delaque-spyker-brute'); check(/current Spyker is a Hanger-on at 90 credits/.test(await text(pg)), 'Spyker line restored');
    for (const id of ['smoke-grenade-card-profile-2', 'grenade-launcher-array']) { await go(pg, '#/wargear/' + id); const t = await pg.evaluate(() => document.querySelector('#main').textContent.replace(/\s+/g, ' ')); check(/Blast size \(not stated\)/.test(t), `${id} carries the 'Blast size (not stated)' note`); }
    // no raw [U] marker anywhere in the rendered pages
    { const bad = []; const routes = [...R.unitR, ...R.wargearR]; for (const h of routes) { await go(pg, h); if (/\[U\]/.test(await pg.evaluate(() => document.querySelector('#main').textContent))) bad.push(h); }
      check(!bad.length, `no raw [U] marker on ${routes.length} fighter and wargear pages (${bad.slice(0, 3)})`); }
    await ctx.close();
  } finally { await browser.close(); srv.close(); }
  console.log(`round3 (incl. round 6): ${pass} passed, ${fail} failed`);
}
})().catch(e => { console.error(e); process.exit(1); });
