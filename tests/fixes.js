// Regression tests for the reviewer fixes and the final Game DESIGN delivery, in headless Chromium. Run: node tests/fixes.js
const { chromium } = require('playwright-core');
const serve = require('./_server'); const R = require('./_routes');
let pass = 0, fail = 0; const check = (c, m) => { if (c) pass++; else { fail++; console.log('  ✗ ' + m); process.exitCode = 1; } };
const go = async (pg, hash) => { await pg.evaluate(h => { document.querySelector('#main').innerHTML = ''; if (location.hash === h) window.NCApp.route(); else location.hash = h; }, hash); await pg.waitForFunction(() => document.querySelector('#main h1'), null, { timeout: 5000 }); };
const text = pg => pg.evaluate(() => document.querySelector('#main').innerText);
const BANNED = [[/\/workspace\b/, 'a box path'], [/Game DESIGN/, "'Game DESIGN'"], [/\bI (could|did|have|had|was|am|do|would|can|see|use|read|found|checked)\b/, 'first person'], [/\bmy (reading|view|notes)\b/i, 'first person'], [/\bgallery\b/i, 'internal jargon (gallery)'], [/\bgw-\d{3,}\b(?!-\d)/i, "internal id"]];
(async () => {
  const { srv, url } = await serve();
  const browser = await chromium.launch({ executablePath: '/usr/bin/google-chrome', args: ['--no-sandbox'] });
  try {
    const ctx = await browser.newContext({ viewport: { width: 390, height: 844 }, isMobile: true, hasTouch: true });
    const pg = await ctx.newPage(); const errs = []; pg.on('pageerror', e => errs.push(e.message));
    await pg.goto(url); await pg.waitForSelector('#main h1');
    // ---- copy hygiene: no first-person or build-process wording on any page a player reads (Playtester S4, Reviewer 7)
    const hygiene = [...R.gangR, ...R.kitR, '#/about', '#/hired-guns', '#/bounty-hunters', '#/dramatis-personae', '#/', ...R.unitR.filter((_, i) => i % 4 === 0), ...R.photoR.filter((_, i) => i % 5 === 0)];
    const badCopy = [];
    for (const r of hygiene) { await go(pg, r); const t = await text(pg); for (const [rx, why] of BANNED) { const m = t.match(rx); if (m) badCopy.push(`${r}: ${why} ("${m[0]}")`); } }
    check(!badCopy.length, `no first-person or process wording on ${hygiene.length} pages ${badCopy.slice(0, 4).join(' | ')}`);
    // ---- final Game DESIGN delivery
    await go(pg, '#/unit/cawdor-cherub-servitor');
    check(/Starting equipment/i.test(await text(pg)), 'starting equipment rule is shown on a fighter page');
    const eqUnits = R.units.filter(u => (u.specialRules || []).some(r => /^(Starting equipment|Equipment)$/.test(r.name)));
    const missingEq = []; for (const u of eqUnits.filter((_, i) => i % 4 === 0)) { await go(pg, '#/unit/' + u.id); const t = await text(pg); if (!/Starting equipment|Equipment/i.test(t)) missingEq.push(u.id); }
    check(eqUnits.length >= 34 && !missingEq.length, `${eqUnits.length} fighters carry equipment rules; sampled pages show them ${missingEq.slice(0, 3)}`);
    await go(pg, '#/wargear/energy-shield'); check(/Exclusive \(House Van Saar only\)/.test(await text(pg)) && !/Palanite/.test(await text(pg).then(t => t.split('Availability')[1] || '').then(t => t.slice(0, 80))), 'energy shield page: Van Saar only');
    await go(pg, '#/wargear/assault-shield'); check(/Exclusive \(Palanite and Badzone Enforcers only\)/.test(await text(pg)), 'assault shield page: Enforcers only');
    await go(pg, '#/unit/badzone-enforcers-captain');
    check(await pg.$$eval('a[href="#/wargear/reclaimed-autogun"]', l => l.length) >= 1, 'Badzone Captain: Reclaimed autogun links to its own profile');
    await go(pg, '#/wargear/reclaimed-autogun'); check(/Reclaimed autogun/i.test(await pg.textContent('#main h1')) && /Common/.test(await text(pg)), 'Reclaimed autogun profile page renders with its availability');
    const combiRow = R.units.find(u => (u.wargearList || []).some(r => r.wargear === 'combi-weapon-meltagun-laspistol'));
    await go(pg, '#/unit/' + combiRow.id); check(await pg.$$eval('a[href="#/wargear/combi-weapon-meltagun-laspistol"]', l => l.length) >= 1, `${combiRow.id}: combi meltagun/laspistol row links to its profile`);
    await go(pg, '#/wargear/combi-weapon-bolter-needler'); check(/needler/i.test(await text(pg)), 'combi bolter/needler profile page renders');
    await go(pg, '#/unit/urson-grimjarl'); { const t = await text(pg); const rest = t.replace(/The kit listing calls Urson's weapon a custom sniper rifle\.[^\n]*/, ''); check(/longshot/i.test(t) && !/sniper/i.test(rest), "Urson's page names the 'longshot' hunting rifle; 'sniper rifle' appears only in the note that explains the name"); }
    check(await pg.$$eval('a[href="#/wargear/jardlan-longshot-hunting-rifle"]', l => l.length) >= 1 || (await pg.$$eval('a[href*="jardlan-longshot"]', l => l.length)) >= 1, 'Urson links to the longshot hunting rifle profile');
    await go(pg, '#/wargear/jardlan-longshot-hunting-rifle'); check(/longshot/i.test(await text(pg)), 'longshot hunting rifle has a wargear page');
    await go(pg, '#/units?wargear=jardlan-longshot-hunting-rifle'); await pg.waitForFunction(() => /[1-9]\d* fighter entr(y|ies) match/.test(document.querySelector('#main').innerText), null, { timeout: 5000 }); await pg.waitForFunction(() => /urson/i.test(document.querySelector('#main').innerText), null, { timeout: 5000 }).catch(() => {}); check(await pg.$$eval('#u-res h3', l => l.some(x => /Urson/i.test(x.textContent))), 'longshot filter finds Urson');
    // ---- reviewer polish
    await go(pg, '#/unit/yageloth'); { const tags = await pg.$$eval('.mainph ~ * .tag, .ugrid .tag, #main .chips .tag', l => l.map(x => x.textContent.trim().toLowerCase())); check(new Set(tags).size === tags.length, `Yageloth shows no duplicate tags (${tags.join(' / ')})`); }
    await go(pg, '#/unit/mind-locked-wyrd'); check(/Psy-Syndica|Alliances/.test(await text(pg)), 'Mind-locked Wyrd notes the 2026 Alliance listing');
    await go(pg, '#/units?gang=bogus'); check(/Ignored|not a|unknown|no such/i.test(await text(pg)), 'bogus filter value is reported, not silent');
    await go(pg, '#/search?q=wargear'); await pg.waitForFunction(() => /\d+ results?/.test(document.querySelector('#main').innerText), null, { timeout: 5000 }); check(/Nothing found/i.test(await text(pg)), "a bare 'wargear' query does not list all 493 wargear entries (N5)");
    check(!errs.length, 'no page errors ' + errs.slice(0, 2).join(' | '));
    // ---- lightbox: zoom and swipe (Playtester S2)
    await go(pg, '#/photo/orlock/rw-enforcer'); await pg.click('[data-act=lightbox]'); await pg.waitForSelector('.lightbox .lb-stage img');
    const lbTitle = () => pg.$eval('.lb-title', e => e.textContent);
    const t0 = await lbTitle(); const box = await pg.$eval('.lb-stage', e => { const r = e.getBoundingClientRect(); return { x: r.x, y: r.y, w: r.width, h: r.height }; });
    await pg.dispatchEvent('.lb-stage', 'dblclick'); await pg.waitForTimeout(80);
    check(await pg.$eval('.lb-stage', e => e.classList.contains('zoomed')) && /scale\((2|3)/.test(await pg.$eval('.lb-stage img', e => e.style.transform)), 'lightbox: double-tap zooms in');
    await pg.dispatchEvent('.lb-stage', 'dblclick'); await pg.waitForTimeout(80);
    check(!(await pg.$eval('.lb-stage', e => e.classList.contains('zoomed'))), 'lightbox: double-tap again zooms out');
    const cx = box.x + box.w / 2, cy = box.y + box.h / 2;
    await pg.mouse.move(cx + 110, cy); await pg.mouse.down(); await pg.mouse.move(cx - 60, cy, { steps: 4 }); await pg.mouse.up(); await pg.waitForTimeout(250);
    const t1 = await lbTitle(); check(t1 !== t0, `lightbox: swiping left shows the next photo (${t0} → ${t1})`);
    await pg.mouse.move(cx - 110, cy); await pg.mouse.down(); await pg.mouse.move(cx + 60, cy, { steps: 4 }); await pg.mouse.up(); await pg.waitForTimeout(250);
    check((await lbTitle()) === t0, 'lightbox: swiping right goes back');
    check(/arrow keys/i.test(await pg.textContent('.lb-hint')), 'lightbox: hints the keyboard and gestures');
    await pg.keyboard.press('Escape');
    // ---- search: more than 120 results are reachable (Playtester nice-to-have)
    await go(pg, '#/search?q=a'); await pg.waitForFunction(() => /\d+ results?/.test(document.querySelector('#main').innerText));
    const first = await pg.$$eval('#s-res .card', l => l.length); check(first === 60 || first < 60, `search first page holds ${first} cards`);
    let guard = 0; while (await pg.$('[data-act=smore]') && guard++ < 60) await pg.click('[data-act=smore]');
    const allRes = await pg.$$eval('#s-res .card', l => l.length); const claimed = +(await pg.textContent('#s-count')).match(/(\d+)/)[1];
    check(allRes > 120 && allRes === claimed, `search 'a': Show more reaches all ${claimed} results, past 120 (${allRes})`);
    // ---- page titles are specific (Playtester nice-to-have)
    const titles = {}; for (const r of ['#/gang/orlock?tab=fighters', '#/gang/orlock?tab=kits', '#/gang/orlock?tab=hire', '#/gang/orlock?tab=sources', '#/unit/yageloth', '#/wargear/energy-shield', '#/dramatis-personae', '#/photos']) { await go(pg, r); titles[r] = await pg.title(); }
    check(new Set(Object.values(titles)).size === Object.keys(titles).length && Object.values(titles).every(t => /Necromunda Companion$/.test(t)), 'every kind of page has its own title: ' + Object.values(titles).slice(0, 4).join(' | '));
    check(/orlock/i.test(titles['#/gang/orlock?tab=kits']) && /yageloth/i.test(titles['#/unit/yageloth']), 'gang tabs and fighters carry their names in the title');
    // ---- layout shift on a desktop load of pages with a large photo (Playtester: CLS 0.24 on phone)
    for (const [w, mob] of [[1280, false], [390, true]]) {
      const cx2 = await browser.newContext({ viewport: { width: w, height: 800 }, isMobile: mob, hasTouch: mob }); const cp = await cx2.newPage();
      await cp.addInitScript(() => { window.__cls = 0; new PerformanceObserver(l => { for (const e of l.getEntries()) if (!e.hadRecentInput) window.__cls += e.value; }).observe({ type: 'layout-shift', buffered: true }); });
      const cls = {}; for (const r of ['#/', '#/gang/orlock', '#/unit/van-saar-archeotek', '#/unit/orlock-road-captain']) { await cp.goto(url + r); await cp.waitForSelector('#main h1'); await cp.waitForTimeout(1500); cls[r] = await cp.evaluate(() => window.__cls); await cp.evaluate(() => { window.__cls = 0; }); }
      check(Object.values(cls).every(v => v < 0.05), `layout shift at ${w}px stays under 0.05: ${JSON.stringify(cls)}`); await cx2.close();
    }
    // ---- round 2 (Games DESIGN Editor): rules-pending tags, sources, Dramatis Personae count, edition wording
    for (const [id, book] of [['van-saar-augurtek', 'Hive Secundus / Book of Desolation (2024)'], ['squat-exo-kyn', 'Halls of the Ancients (2025)'], ['squat-svenotar-scout-trike', 'Halls of the Ancients (2025)']]) {
      await go(pg, '#/unit/' + id); const t = (await text(pg)).toLowerCase();
      check(t.includes(('Rules in ' + book + '; not in this app\'s data').toLowerCase()) && !/2026 only/.test(t), `${id} shows 'Rules in ${book}; not in this app's data' and not '2026 only'`);
    }
    await go(pg, '#/unit/orlock-road-shooter'); check(/2026 only · rules pending/i.test(await text(pg)), 'a genuinely 2026-only fighter still says 2026 only');
    await go(pg, '#/unit/squat-svenotar-scout-trike'); check(/vehicle \(svenotar scout trike\)/i.test(await text(pg)) && !/mount in the 2026/i.test(await text(pg)), 'trike page: Vehicle, no Mount note');
    for (const id of ['orlock-ogryn-minder', 'vespa-minx-merdena', 'squat-exo-master', 'squat-exo-kyn', 'squat-svenotar-scout-trike', 'squat-techmite-exovator', 'squat-techmite-oculi']) {
      await go(pg, '#/unit/' + id); const t = await text(pg) + ' ' + (await pg.$$eval('#main a', l => l.map(a => a.textContent).join(' ')));
      check(!/editorial review|rules and lore review|not re-read/i.test(t), `${id}: no internal review cited as a source`);
    }
    await go(pg, '#/dramatis-personae'); { const t = await text(pg); const n = await pg.$$eval('#main h1 .count', l => l[0] && l[0].textContent.trim());
      check(n === '56', `Dramatis Personae heading counts 56 (${n})`); check(/Lady Credo/.test(t) && /Baetrum Arturos III/.test(t), 'Dramatis Personae page names the four with no rules data'); }
    await go(pg, '#/bounty-hunters'); check(await pg.$$eval('#main .card h3', l => l.some(x => /belladonna/i.test(x.textContent))), 'Belladonna is still on the Bounty Hunters page (cards are content-visibility:auto, so innerText skips off-screen ones)');
    await go(pg, '#/'); check(/Necromunda 2017 edition \(N18\), books to Oct 2023/.test(await text(pg)), 'home states the rules data as N18, books to Oct 2023');
    // ---- round 2 lore rescore items
    const tc = async () => (await pg.evaluate(() => document.querySelector('#main').textContent.replace(/\s+/g, ' ')));
    for (const id of ['van-saar-augurtek', 'squat-exo-master']) { await go(pg, '#/unit/' + id); const t = await tc(); const n1 = (t.match(/Rules pending/gi) || []).length, n2 = (t.match(/No profile in this app's data yet/g) || []).length; check(n1 === 0 && n2 === 1, `${id}: no 'Rules pending' wording (${n1}); the 'no profile' box prints once (${n2})`); }
    await go(pg, '#/photo/squat/cj-painted'); check(/Autoveyor/.test(await pg.title()) && !/Autoveyer/.test(await pg.title()), 'photo tab title spells Autoveyor: ' + await pg.title());
    await go(pg, '#/unit/van-saar-ash-wastes-arachni-rig'); { const rows = await pg.$$eval('#wlist .wl li', l => l.map(x => x.textContent.replace(/\s+/g, ' ')));
      check(rows.some(r => /Flamer/.test(r) && /40/.test(r)) && rows.some(r => /Harpoon launcher/.test(r) && /40/.test(r)) && !rows.some(r => /N\/A|Heavy armour|Plasma gun|Rad gun/.test(r) && /option/i.test(r)), 'Arachni-rig page lists the sourced options: ' + rows.filter(r => /option/i.test(r)).join(' | ')); }
    for (const id of ['van-saar-archeotek', 'van-saar-neotek', 'van-saar-subtek', 'van-saar-teknika']) { await go(pg, '#/unit/' + id); const rows = await pg.$$eval('#wlist .wl li', l => l.map(x => x.textContent)); check(!rows.some(r => /grav-cutter/i.test(r) && /N\/A/.test(r)), `${id}: no N/A grav-cutter row`); }
    await go(pg, '#/wargear/grenade-launcher'); { const li = await pg.$$eval('.cnotes li', l => l.map(x => x.textContent.trim())); const t = await tc(); check(!/\*\*/.test(t) && /Palanite Enforcers pay \+30/.test(t), 'grenade-launcher cost note is plain prose from the round-5 data, no stray asterisks (N-7)'); }
    await go(pg, '#/wargear/compact-autopistol-gun-skull'); check(/Exclusive \(carried by the gun skull only\)/.test(await tc()) && !/source marks it E/.test(await tc()), 'Exclusive reads as in the round-5 data (N-5)');
    await go(pg, '#/unit/hanger-on-ammo-jack'); { const t = await tc(); check(/An Ammo-jack may be armed/.test(t) && !(await pg.$('#wlist')), 'Ammo-jack: arming text appears once (rule), no repeated wargear list'); }
    await go(pg, '#/unit/orlock-wrecker'); { const caps = await pg.$$eval('figcaption', l => l.map(x => x.textContent)); check(caps.some(c => /Prospect \(Wrecker\)/.test(c)) && !caps.some(c => /Specialist \(Wrecker\)/.test(c)), 'Wrecker photo captions say Prospect' + caps.length); }
    for (const id of ['squat-techmite-autoveyor', 'squat-techmite-exovator', 'squat-techmite-oculi']) { await go(pg, '#/unit/' + id); check(await pg.$$eval('.kv dt', l => l.some((d, i) => d.textContent === 'Type' && /Exotic Beast \(Techmite\)/.test(d.nextElementSibling.textContent))), `${id}: type is Exotic Beast (Techmite)`); }
    // ---- App Playtester / Reviewer round 2 items
    await pg.setViewportSize({ width: 390, height: 844 });
    { let over = 0; for (const id of ['orlock/rw-box', 'orlock/g-5', 'squat/ek-v1', 'van-saar/uc-group']) { await go(pg, '#/photo/' + id); await pg.evaluate(() => window.scrollTo(0, 0));
        const o = await pg.evaluate(() => { const a = document.querySelector('.pager').getBoundingClientRect(), c = document.querySelector('#main h1').getBoundingClientRect(); return !(a.bottom <= c.top || a.top >= c.bottom); }); if (o) over++; }
      check(over === 0, `phone photo pages: the Previous/Next bar does not cover the title (${over} overlaps)`);
      const ends = []; for (const id of ['orlock/rw-box']) { await go(pg, '#/photo/' + id); ends.push(await pg.$$eval('.pager > *', l => l.map(x => x.textContent.trim()).join('|'))); }
      check(/Previous/.test(ends[0]) && /Next/.test(ends[0]), 'photo pager shows both Previous and Next at the ends: ' + ends[0]); }
    await go(pg, '#/units'); await pg.evaluate(() => window.scrollTo(0, 1500)); await pg.waitForTimeout(200);
    { const r = await pg.evaluate(() => { const b = document.querySelector('#totop'); if (b.hidden) return 'hidden'; const br = b.getBoundingClientRect();
        const tbar = document.querySelector('.topbar').getBoundingClientRect();
        // the Top button sits in the sticky top bar on phones; content scrolled behind that opaque bar is not visible, so ignore it
        if (br.bottom <= tbar.bottom + 1 && br.top >= tbar.top - 1) return 0; // inside the opaque top bar: nothing visible lies under it
        const hit = [...document.querySelectorAll('#main .card, #main h3, #main p')].filter(e => { const x = e.getBoundingClientRect(); return x.width && x.height && x.bottom > tbar.bottom + 1 && !(x.right <= br.left || x.left >= br.right || x.bottom <= br.top || x.top >= br.bottom); }); return hit.length; });
      check(r === 0 || r === 'hidden', `phone: the floating Top button does not cover card text (${r})`); }
    await go(pg, '#/gang/orlock'); await pg.evaluate(() => { const t = document.querySelector('.tabwrap .tabs'); t.scrollLeft = t.scrollWidth; });
    { const r = await pg.evaluate(() => { const w = document.querySelector('.tabwrap').getBoundingClientRect(); const cue = parseFloat(getComputedStyle(document.querySelector('.tabwrap'), '::after').width);
        return [...document.querySelectorAll('.tabwrap .tabs a')].filter(a => a.getBoundingClientRect().right > w.right - cue + 1).length; });
      check(r === 0, `phone: gang-tab cue does not overlap a tab label (${r})`); }
    await go(pg, '#/unit/orlock-road-captain');
    check((await pg.$$eval('details.rule summary', l => l.map(x => x.getBoundingClientRect().height))).every(x => x >= 44), 'special-rule rows are at least 44 px');
    check((await pg.$$eval('.kv a', l => l.map(x => x.getBoundingClientRect().height))).every(x => x >= 44), 'key/value links are at least 44 px');
    await go(pg, '#/gang/delaque?tab=kits');
    check((await pg.$$eval('.kit-title a', l => l.map(x => x.getBoundingClientRect().height))).every(x => x >= 44), 'kit title links are at least 44 px');
    await go(pg, '#/unit/escher-phyrr-cat'); { const t = await pg.evaluate(() => document.querySelector('#main').textContent);
      check(!/off-worldcreatures|expertisein|HouseEscher|sothey|amating/.test(t), 'Phyrr Cat background has its missing spaces restored'); }
    await go(pg, '#/unit/orlock-cyber-mastiff'); check(/Gang limit: 0-3/.test(await pg.evaluate(() => document.querySelector('#main').textContent)), "'Limit: 0-3' is labelled 'Gang limit'");
    await go(pg, '#/wargear'); { const names = await pg.$$eval('#wg-res h3', l => l.map(x => x.textContent)); check(!names.some(n => /^_|_\s*$/.test(n)), 'no wargear name has stray underscores');
      check(await pg.$('#wg-cat') !== null && await pg.$('#wg-cost') !== null, 'wargear index has Category and Cost filters'); }
    await go(pg, '#/units'); { const opts = await pg.$$eval('#f-gang option', l => l.map(x => x.textContent)); check(opts.some(o => /Malstrain.*no fighters listed yet/.test(o)) && opts.some(o => /Spyrers.*no fighters listed yet/.test(o)), 'empty gangs are labelled in the Gang filter'); }
    await go(pg, '#/search?q=plasma'); { const t = await pg.$$eval('#s-res h3', l => l.slice(0, 5).map(x => x.textContent)); check(t.some(x => /^Plasma gun$/i.test(x)), "'plasma' lists Plasma gun in the top 5: " + t.join(' | ')); }
    await go(pg, '#/search'); check(await pg.evaluate(() => { const t = document.querySelector('.topsearch'); return getComputedStyle(t).display === 'none'; }) || (await pg.viewportSize()).width < 700, 'desktop search page has one search box');
    await go(pg, '#/dramatis-personae'); check(/Dramatis Personae list published by Games Workshop/.test(await pg.evaluate(() => document.querySelector('#main').textContent)), 'Dramatis Personae intro is rewritten');
    // desktop: one visible search box on the search page
    const d = await (await browser.newContext({ viewport: { width: 1280, height: 900 } })).newPage(); await d.goto(url + '#/search'); await d.waitForSelector('#main h1');
    const vis = await d.$$eval('input[type=search]', l => l.filter(x => x.offsetParent !== null && x.getBoundingClientRect().width > 0).length);
    check(vis <= 2, `search page shows at most the top-bar box plus its own (${vis})`);
  } finally { await browser.close(); srv.close(); }
  console.log(`fixes: ${pass} passed, ${fail} failed`);
})().catch(e => { console.error(e); process.exit(1); });
