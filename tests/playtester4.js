// App Playtester review of 468c (89): SH-A touch double-tap zoom, SH-B desktop click on the picture, Prev name, "Dramatis" search, empty-gang state.
const { chromium } = require('playwright-core'); const serve = require('./_server');
let pass = 0, fail = 0; const check = (c, m) => { if (c) { pass++; console.log('  ok   ' + m); } else { fail++; console.log('  FAIL ' + m); } };
const go = async (pg, h) => { await pg.evaluate(h => { document.querySelector('#main').innerHTML = ''; location.hash = h; }, h); await pg.waitForFunction(() => document.querySelector('#main h1')); await pg.waitForTimeout(150); };
const zoom = pg => pg.evaluate(() => { const s = document.querySelector('.lb-stage'); const m = /scale\(([\d.]+)/.exec(document.querySelector('.lb-stage img').style.transform || ''); return { zoomed: s.classList.contains('zoomed'), sc: m ? +m[1] : 1 }; });
const open = pg => pg.evaluate(() => !!document.querySelector('.lightbox'));
(async () => {
  const { srv, url } = await serve(); const b = await chromium.launch({ executablePath: '/usr/bin/google-chrome', args: ['--no-sandbox'] });
  try {
    // SH-A: 390x844 touch
    const t = await b.newContext({ viewport: { width: 390, height: 844 }, hasTouch: true, isMobile: true, deviceScaleFactor: 2 });
    let pg = await t.newPage(); await pg.goto(url + '#/photo/orlock/rw-box'); await pg.waitForSelector('[data-act=lightbox]');
    await pg.tap('[data-act=lightbox]'); await pg.waitForSelector('.lightbox .lb-stage img'); await pg.waitForTimeout(300);
    const c = await pg.$eval('.lb-stage img', e => { const r = e.getBoundingClientRect(); return { x: r.x + r.width / 2, y: r.y + r.height / 2 }; });
    const dtap = async () => { await pg.touchscreen.tap(c.x, c.y); await pg.waitForTimeout(60); await pg.touchscreen.tap(c.x, c.y); await pg.waitForTimeout(900); };
    await dtap(); let z = await zoom(pg);
    check(await open(pg) && z.zoomed && z.sc > 1, `SH-A 390x844 touch double-tap zooms in and stays zoomed (scale ${z.sc})`);
    await dtap(); z = await zoom(pg);
    check(await open(pg) && !z.zoomed && z.sc === 1, `SH-A 390x844 second touch double-tap zooms out (scale ${z.sc})`);
    // Prev accessible name
    const pv = await pg.$$eval('.lightbox button', l => l.map(x => ({ t: x.textContent.trim(), a: x.getAttribute('aria-label') })).filter(x => /Prev/i.test(x.t)));
    check(pv.length === 1 && pv[0].a && pv[0].t.includes(pv[0].a), `Prev button accessible name matches visible text (${pv.map(x => `"${x.t}" / "${x.a}"`)})`);
    // Dramatis search
    await pg.evaluate(() => location.hash = '#/search?q=Dramatis'); await pg.waitForSelector('#s-res'); await pg.waitForTimeout(300);
    const n = await pg.$$eval('#s-res .card', l => l.length); check(n === 56, `searching "Dramatis" returns all 56 Dramatis Personae (${n})`);
    for (const g of ['malstrain-corrupted', 'spyrers']) { await go(pg, '#/gang/' + g);
      const txt = await pg.$eval('.nophotobox', e => e.innerText); check(!/rules data/.test(txt) && /No fighter entries are listed for this gang yet/.test(txt), `${g}: empty state instead of "rules data" heading`); }
    // Round 7: D060-K13 Cool note, search aliases for the 2026 / "Felsurn" forms
    await go(pg, '#/unit/d060-k13'); const dt = await pg.evaluate(() => document.body.innerText);
    check(/Cool is 7\+ on the Necro-vox card \(House of Iron\)\. The Ultimate Rules compilation prints 6\+/.test(dt) && !dt.includes('[U]'), 'round 7: D060-K13 profile note names both Cool values (7+ card, 6+ compilation), no raw [U]');
    for (const [q, want] of [['Felsurn', /HAGTHOR JARLUN AND ASTER FELSTURN/i], ['Prophet of the Redemption', /THE PROPHET/], ['Scrutinator-Primus Servalen and KB-88', /SERVALEN/], ['Silberlant Sevos', /SILBERLANT SEVOS/]]) {
      await pg.evaluate(q => location.hash = '#/search?q=' + encodeURIComponent(q), q); await pg.waitForTimeout(500);
      const hits = await pg.$$eval('#s-res .card', l => l.map(c => c.innerText)); check(hits.some(x => want.test(x)), `search "${q}" finds the entry (${hits.length} results)`); }
    // Reviewer r3: Squat photo source pages from image matching
    { const fs = require('fs'); const s = fs.readFileSync('dist/data.js', 'utf8'); const D = JSON.parse(require('child_process').execFileSync('python3', ['-c', "import json,sys;s=open('dist/data.js',encoding='utf-8').read();print(json.dumps(json.JSONDecoder().raw_decode(s[len('window.NC='):])[0]))"], { maxBuffer: 1 << 28 }).toString());
      const sq = D.gangs.find(g => g.id === 'squat').images; const rec = sq.filter(i => i.credit.photoSource && i.credit.photoSource.exact);
      const un = sq.filter(i => !(i.credit.photoSource && i.credit.photoSource.exact)).map(i => i.id).sort();
      const want = ['squat/ed-grey','squat/ek-box','squat/or-grey','squat/or-painted','squat/sk-front','squat/sk-painted','squat/tr-box','squat/ur-pair','squat/ur-panel'].sort();
      check(rec.length === 44 && JSON.stringify(un) === JSON.stringify(want), `Squat: ${rec.length} of ${sq.length} photos name their source page; the 9 left unrecorded are the unverifiable ones (${un.join(', ')})`);
      const kitOk = rec.every(i => i.credit.links.some(l => l.url === i.credit.photoSource.link.url)); check(kitOk, 'Squat: every recorded photo source is one of the kit links'); }
    await t.close();
    // SH-B: 1280x800 desktop mouse
    const d = await b.newContext({ viewport: { width: 1280, height: 800 } }); pg = await d.newPage();
    await pg.goto(url + '#/photo/orlock/rw-box'); await pg.waitForSelector('[data-act=lightbox]');
    await pg.click('[data-act=lightbox]'); await pg.waitForSelector('.lightbox .lb-stage img'); await pg.waitForTimeout(300);
    const p = await pg.$eval('.lb-stage img', e => { const r = e.getBoundingClientRect(); return { x: r.x + r.width / 2, y: r.y + r.height / 2, top: r.y, h: r.height }; });
    await pg.mouse.click(p.x, p.y); await pg.waitForTimeout(400);
    check(await open(pg), 'SH-B 1280x800 single click on the picture keeps the viewer open');
    if (await open(pg)) { await pg.mouse.dblclick(p.x, p.y); await pg.waitForTimeout(300); z = await zoom(pg);
      check(await open(pg) && z.zoomed && z.sc > 1, `SH-B 1280x800 double-click on the picture zooms (scale ${z.sc})`);
      await pg.mouse.dblclick(p.x, p.y); await pg.waitForTimeout(300); z = await zoom(pg);
      check(await open(pg) && !z.zoomed, 'SH-B 1280x800 double-click again zooms out');
      const sr = await pg.$eval('.lb-stage', e => { const r = e.getBoundingClientRect(); return { x: r.x, y: r.y, w: r.width, h: r.height }; });
      await pg.mouse.click(sr.x + 8, sr.y + sr.h / 2); await pg.waitForTimeout(400);
      check(!(await open(pg)), 'SH-B 1280x800 click on the dark backdrop closes the viewer');
      if (!(await open(pg))) { await pg.click('[data-act=lightbox]'); await pg.waitForSelector('.lightbox .lb-stage img'); }
      await pg.click('.lb-x'); await pg.waitForTimeout(300); check(!(await open(pg)), 'SH-B 1280x800 close button closes the viewer'); }
    await d.close();
  } catch (e) { fail++; console.log('  FAIL exception ' + e.message); }
  console.log(`playtester4: ${pass} passed, ${fail} failed`); await b.close(); srv.close(); process.exit(fail ? 1 : 0);
})();
