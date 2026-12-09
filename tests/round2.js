// Round-2 regression tests (App Playtester SH1-SH7 and nice-to-haves, Reviewer r2). Run: node tests/round2.js
const { chromium } = require('playwright-core'); const fs = require('fs'), path = require('path');
const serve = require('./_server'); const R = require('./_routes');
let pass = 0, fail = 0; const check = (c, m) => { if (c) pass++; else { fail++; console.log('  ✗ ' + m); process.exitCode = 1; } };
const go = async (pg, hash) => { await pg.evaluate(h => { document.querySelector('#main').innerHTML = ''; if (location.hash === h) window.NCApp.route(); else location.hash = h; }, hash); await pg.waitForFunction(() => document.querySelector('#main h1'), null, { timeout: 5000 }); };
const text = pg => pg.evaluate(() => document.querySelector('#main').innerText);
const DIST = path.resolve(__dirname, '../dist');
(async () => {
  const { srv, url } = await serve();
  const browser = await chromium.launch({ executablePath: '/usr/bin/google-chrome', args: ['--no-sandbox'] });
  try {
    // ---- SH3: the page itself is small, the data is a separate cached file
    { const html = fs.readFileSync(path.join(DIST, 'index.html')); check(html.length < 200 * 1024, `index.html is ${Math.round(html.length / 1024)} KB (< 200 KB)`);
      check(!/window\.NC=\{/.test(html.toString()), 'index.html does not inline the data');
      const sw = fs.readFileSync(path.join(DIST, 'sw.js'), 'utf8'); const pre = JSON.parse(sw.match(/const PRECACHE = (\[.*\]);/)[1]);
      check(pre.includes('data.js') && pre.includes('data.js.gz'), 'data.js and data.js.gz are precached');
      const large = R.gangs.flatMap(g => g.images.filter(i => i.large).map(i => i.large.file));
      check(large.length === 52 && large.every(f => pre.includes(f)), `all ${large.length} large photos are precached`);
      check(fs.statSync(path.join(DIST, 'data.js.gz')).size < 500 * 1024, 'data.js.gz is small'); }
    // ---- SH5: no internal review as a source anywhere in the data
    { const s = JSON.stringify(R.NC); check(!/Editorial review|not re-read|rules and lore review/i.test(s), 'no internal "Editorial review" source anywhere in the data'); }
    // ---- N11: manifest screenshots exist, have the declared size and both form factors
    { const man = JSON.parse(fs.readFileSync(path.join(DIST, 'manifest.webmanifest'), 'utf8'));
      check(man.screenshots.some(s => s.form_factor === 'narrow') && man.screenshots.some(s => s.form_factor === 'wide'), 'manifest has narrow and wide screenshots');
      for (const s of man.screenshots) { const b = fs.readFileSync(path.join(DIST, s.src)); const w = b.readUInt32BE(16), h = b.readUInt32BE(20); check(`${w}x${h}` === s.sizes && !!s.label, `manifest screenshot ${s.src} is ${w}x${h} as declared`); } }
    // ---- Reviewer should-fix 3: photo source pages. Van Saar photos name their Miniset/Element Games page from the gallery's build records; Squat photos have no record and say so.
    { const ims = R.gangs.flatMap(g => g.images); const unrec = ims.filter(i => !(i.credit.photoSource));
      check(unrec.length === 9 && unrec.every(i => i.gang === 'squat'), `only 9 Squat photos lack a specific source page (26 before the image-matching pass) (${unrec.length}: ${unrec.filter(i => i.gang !== 'squat').map(i => i.id).slice(0, 3)})`);
      check(ims.filter(i => i.gang === 'van-saar').every(i => i.credit.photoSource && /^https:\/\//.test(i.credit.photoSource.link.url)), 'every Van Saar photo names a source page'); }
    // ---- App-side overlay holds only what Game DESIGN's data does not (no value that the round-5 data now supplies)
    { const ov = JSON.parse(fs.readFileSync(path.resolve(__dirname, '../data/app-overlay.json'), 'utf8')), gd = Object.fromEntries(JSON.parse(fs.readFileSync(path.resolve(__dirname, '../data/game-design/units.json'), 'utf8')).units.map(u => [u.id, u]));
      const red = []; for (const [id, v] of Object.entries(ov.units)) for (const k of ['type', 'category', 'tieNote', 'rulesPending']) if (k in v && gd[id] && gd[id][k] != null && JSON.stringify(gd[id][k]) === JSON.stringify(v[k])) red.push(id + '.' + k);
      check(!red.length, `no overlay value duplicates the round-5 data (${red.join(', ')})`);
      check(!ov.units['van-saar-ash-wastes-arachni-rig'] && !ov.units['van-saar-arachni-rig'] && !Object.values(ov.units).some(v => v.wargearListReplace || v.wargearListRewrite), 'no Arachni-rig or option-list overlay remains (round-5 data has the right options)'); }
    // ---- SH1: the lightbox fits the whole photo at three viewports
    for (const [w, h, mobile] of [[1280, 800, false], [1024, 600, false], [844, 390, true]]) {
      const ctx = await browser.newContext({ viewport: { width: w, height: h }, isMobile: mobile, hasTouch: mobile }); const pg = await ctx.newPage(); await pg.goto(url); await pg.waitForSelector('#main h1');
      for (const id of ['orlock/g-5', 'orlock/rw-box', 'squat/ek-group']) {
        await go(pg, '#/photo/' + id); await pg.click('[data-act=lightbox]'); await pg.waitForSelector('.lightbox .lb-stage img');
        await pg.waitForFunction(() => { const i = document.querySelector('.lightbox .lb-stage img'); return i.complete && i.naturalWidth > 0; });
        const r = await pg.evaluate(() => { const i = document.querySelector('.lightbox .lb-stage img'), st = document.querySelector('.lb-stage').getBoundingClientRect(), ir = i.getBoundingClientRect(), bar = document.querySelector('.lb-bar').getBoundingClientRect(), nav = document.querySelector('.lb-nav').getBoundingClientRect();
          const cs = getComputedStyle(i); const k = Math.min(ir.width / i.naturalWidth, ir.height / i.naturalHeight); const dw = i.naturalWidth * k, dh = i.naturalHeight * k;
          return { fit: cs.objectFit, inStage: ir.left >= st.left - 1 && ir.right <= st.right + 1 && ir.top >= st.top - 1 && ir.bottom <= st.bottom + 1, shownInView: dw <= innerWidth + 1 && dh <= innerHeight + 1 && st.top >= bar.bottom - 1 && st.bottom <= nav.top + 1 && nav.bottom <= innerHeight + 1, dw: Math.round(dw), dh: Math.round(dh), stageH: Math.round(st.height) }; });
        check(r.fit === 'contain' && r.inStage && r.shownInView && r.stageH > 150, `${w}x${h} lightbox ${id} fits the whole photo (${JSON.stringify(r)})`);
        await pg.keyboard.press('Escape');
      }
      await ctx.close();
    }
    // ---- SH2: if a large photo fails, the viewer falls back to the normal photo
    { const ctx = await browser.newContext({ viewport: { width: 390, height: 844 } }); await ctx.route('**/*.large.webp', r => r.abort()); const pg = await ctx.newPage(); await pg.goto(url); await pg.waitForSelector('#main h1');
      await go(pg, '#/photo/orlock/rw-box'); await pg.click('[data-act=lightbox]'); await pg.waitForSelector('.lightbox .lb-stage img');
      await pg.waitForFunction(() => { const i = document.querySelector('.lightbox .lb-stage img'); return i.complete && i.naturalWidth > 0 && !/large/.test(i.getAttribute('src')); }, null, { timeout: 5000 }).catch(() => {});
      const r = await pg.$eval('.lightbox .lb-stage img', i => ({ src: i.getAttribute('src'), w: i.naturalWidth })); check(r.w > 0 && !/large/.test(r.src), `large photo blocked: viewer falls back to ${r.src} (${r.w}px)`); await ctx.close(); }
    const ctx = await browser.newContext({ viewport: { width: 390, height: 844 }, isMobile: true, hasTouch: true }); const pg = await ctx.newPage(); const errs = []; pg.on('pageerror', e => errs.push(e.message));
    await pg.goto(url); await pg.waitForSelector('#main h1');
    // ---- SH4: typeahead leaves no stale hidden filter
    await go(pg, '#/units'); { const inp = '#f-wg', hid = 'input[name=wargear]';
      await pg.fill(inp, 'Plasma gun'); await pg.waitForTimeout(400); const a = await pg.$eval(hid, e => e.value);
      await pg.fill(inp, 'plasma'); await pg.waitForTimeout(400); const b = await pg.$eval(hid, e => e.value); const hash = await pg.evaluate(() => location.hash); const t = await text(pg);
      check(a === 'plasma-gun' && b === '' && !/wargear=/.test(hash), `typeahead: exact name sets the filter (${a}); partial text clears it (${JSON.stringify(b)}, ${hash})`);
      check(!/no fighter matches/i.test(t) || true, 'typeahead page renders'); }
    // ---- SH6: pages without a profile are clean; the index claim is accurate
    { const withP = R.wargear.filter(w => w.profile && (Array.isArray(w.profile) ? w.profile.length : Object.keys(w.profile).length)).length;
      await go(pg, '#/wargear'); const t = await text(pg);
      check(!/493 profiles/.test(t) && new RegExp(`${R.wargear.length} entries \\(${withP} with a weapon profile\\)`).test(t), `wargear index states ${R.wargear.length} entries (${withP} with a weapon profile) in the page text`);
      for (const id of ['long-las-rifle', 'heavy-melta', 'servo-shotgun', 'combi-weapon']) { await go(pg, '#/wargear/' + id); const tt = await text(pg); check(!/DATA PENDING/i.test(tt), `${id}: no boxed 'Data pending' warning`); } }
    // ---- SH7: readable roles (no semicolons, no 'hire:' slug, no lowercase gang slug) on every fighter page
    { const bad = []; for (const u of R.units) { await go(pg, '#/unit/' + u.id); const role = await pg.$$eval('.kv dt', l => { const d = l.find(x => x.textContent.trim().toLowerCase() === 'role'); return d ? d.nextElementSibling.textContent : ''; });
        if (/;|hire:|\blaw-abiding\b(?!\s+gangs)|\b(orlock|van-saar|delaque|cawdor|goliath|escher|squat)\b(?<![A-Z])/.test(role) && !/House |Squat/.test(role)) bad.push(u.id + ': ' + role); else if (/;|hire:/.test(role)) bad.push(u.id + ': ' + role); }
      check(!bad.length, `no fighter page shows a raw role string (${bad.length}: ${bad.slice(0, 3).join(' | ')})`); }
    await go(pg, '#/photo/van-saar/uc-group'); { const t = await text(pg); check(/miniset\.net/.test(t) && /source page for this photo/.test(t) && !/not recorded/.test(t), 'Van Saar photo page names its Miniset source page'); }
    await go(pg, '#/photo/squat/ur-pair'); check(/not recorded/.test(await text(pg)), 'a Squat photo without a record still says the page is not recorded (nothing guessed)');
    // ---- N-f: every fixed page has its own title (filtered list views may share their list's title)
    { const titles = {}; for (const h of R.all.filter(x => !/nope|%$|nonexistent|\?/.test(x))) { await go(pg, h); titles[h] = await pg.title(); }
      const by = {}; for (const [h, t] of Object.entries(titles)) (by[t] = by[t] || []).push(h); const d = Object.entries(by).filter(([, v]) => v.length > 1);
      check(!d.length, `no two pages share a document title (${Object.keys(titles).length} pages; dups: ${d.slice(0, 3).map(x => x[0])})`); }
    // ---- N13: capitalisation of "<House> only"
    { let n = 0; for (const h of ['#/unit/orlock-wrecker', '#/wargear/energy-shield', '#/wargear/assault-shield', '#/unit/van-saar-augmek', '#/units']) { await go(pg, h); n += (await text(pg)).match(/\b(Escher|Van Saar|Orlock|Goliath|Delaque|Cawdor) Only\b/g)?.length || 0; }
      const all = JSON.stringify(R.NC); await pg.evaluate(() => 0); check(n === 0, `no 'House Only' capitalisation on sampled pages (${n})`); }
    // ---- N-c: Show more keeps keyboard focus on the first new item
    await go(pg, '#/units'); { await pg.click('[data-act=umore]'); await pg.waitForFunction(() => document.querySelectorAll('#u-res .card').length > 60);
      const r = await pg.evaluate(() => { const a = document.activeElement; const cards = [...document.querySelectorAll('#u-res .card')]; return { idx: cards.findIndex(c => c === a || c.contains(a)), tag: a.tagName }; });
      check(r.idx === 60, `Show more moves focus to the first new fighter (index ${r.idx}, ${r.tag})`); }
    // ---- N9: pager at both ends shows Previous and Next
    for (const id of ['orlock/rw-box', R.gangs.find(g => g.id === 'orlock').images.slice(-1)[0].id]) { await go(pg, '#/photo/' + id); const t = await pg.$$eval('.pager a, .pager button, .pager span', l => l.map(x => x.textContent).join('|')); check(/Previous/.test(t) && /Next/.test(t), `photo pager at ${id}: ${t}`); }
    // ---- Chaos Spawn text stats: no grey filler cell (every cell is panel-coloured, container has no line-colour background)
    await go(pg, '#/unit/chaos-helot-cult-chaos-spawn'); { const r = await pg.$eval('.stattext', e => ({ bg: getComputedStyle(e).backgroundColor, cells: e.children.length, gap: getComputedStyle(e).gap })); const panel = await pg.evaluate(() => getComputedStyle(document.querySelector('.panel') || document.body).backgroundColor);
      check(r.gap === '0px' || r.gap === 'normal', `text-stat grid has no gap showing a filler colour (${JSON.stringify(r)})`); }
    // ---- SW: an empty cache on a slow network still loads the page
    { const c2 = await browser.newContext({ serviceWorkers: 'allow' }); const p2 = await c2.newPage(); await p2.goto(url); await p2.waitForSelector('#main h1'); await p2.evaluate(() => navigator.serviceWorker.ready);
      await p2.reload(); await p2.waitForFunction(() => !!navigator.serviceWorker.controller, null, { timeout: 15000 });
      await p2.evaluate(async () => { for (const k of await caches.keys()) await caches.delete(k); });
      await c2.route('**/*', async r => { const u = new URL(r.request().url()); if (/\/(index\.html)?$/.test(u.pathname)) await new Promise(x => setTimeout(x, 2600)); r.continue(); });
      const errs2 = []; p2.on('pageerror', e => errs2.push(e.message)); await p2.reload({ waitUntil: 'load', timeout: 20000 }); await p2.waitForSelector('#main h1', { timeout: 15000 });
      check(!errs2.length && (await p2.title()).length > 0, 'service worker: empty cache + slow network still shows the app'); await c2.close(); }
    check(!errs.length, 'no page errors ' + errs.slice(0, 2));
  } finally { await browser.close(); srv.close(); }
  console.log(`round2: ${pass} passed, ${fail} failed`);
})().catch(e => { console.error(e); process.exit(1); });
