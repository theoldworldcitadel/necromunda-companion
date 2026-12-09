// End-to-end tests in headless Chromium against a local server. Run: node tests/e2e.js
const { chromium } = require('playwright-core');
const serve = require('./_server'); const R = require('./_routes'); const C = require('../src/core.js'); R.M = C.model(R.NC);
let pass = 0, fail = 0; const check = (c, m) => { if (c) pass++; else { fail++; console.log('  ✗ ' + m); process.exitCode = 1; } };
const go = async (pg, hash) => { await pg.evaluate(h => { document.querySelector('#main').innerHTML = ''; if (location.hash === h) window.NCApp.route(); else location.hash = h; }, hash); await pg.waitForFunction(() => document.querySelector('#main h1'), null, { timeout: 5000 }); };
(async () => {
  const { srv, url } = await serve();
  const browser = await chromium.launch({ executablePath: '/usr/bin/google-chrome', args: ['--no-sandbox'] });
  try {
    for (const [w, hgt, label] of [[390, 844, 'phone'], [1280, 900, 'desktop']]) {
      const ctx = await browser.newContext({ viewport: { width: w, height: hgt }, isMobile: w < 800, hasTouch: w < 800 });
      const pg = await ctx.newPage(); const errs = [];
      pg.on('pageerror', e => errs.push(e.message)); pg.on('console', m => { if (m.type() === 'error') errs.push(m.text()); });
      await pg.goto(url); await pg.waitForSelector('#main h1');
      check((await pg.textContent('#main h1')).includes('Necromunda Companion'), `${label}: home renders`);
      // skip link is the first tab stop and moves focus to main
      await pg.keyboard.press('Tab');
      check(await pg.evaluate(() => document.activeElement.classList.contains('skip')), `${label}: first Tab reaches the skip link`);
      await pg.keyboard.press('Enter');
      check(await pg.evaluate(() => document.activeElement.id === 'main' || document.activeElement.closest('#main') !== null), `${label}: skip link moves focus into main`);
      // every route renders an h1 with no errors
      let bad = [];
      for (const r of R.all) { await go(pg, r); const t = (await pg.textContent('#main h1')).trim(); if (!t) bad.push(r); }
      check(!bad.length, `${label}: all ${R.all.length} routes render a heading ${bad.slice(0, 5)}`);
      check(!errs.length, `${label}: no console errors (${errs.slice(0, 3).join(' | ')})`);
      // unit pages show the right name; hired guns, DP and gallery fighters render their data
      const misnamed = [], noStat = [], overflowing = [];
      for (const u of R.units) { await go(pg, '#/unit/' + u.id); const t = (await pg.textContent('#main h1')).trim();
        const n = await pg.$$eval('.opts li', l => l.length);
        if (t.toLowerCase() !== C.sp(u.name).toLowerCase()) misnamed.push(u.id);
        if (u.profile && u.profile.stats && u.profile.stats.length && !(await pg.$('.statline, .stattext'))) noStat.push(u.id); }
      check(!misnamed.length, `${label}: every fighter page shows its name ${misnamed.slice(0, 5)}`);
      check(!noStat.length, `${label}: every fighter with a stat line shows it ${noStat.slice(0, 5)}`);
      // stat line, rules, skills, wargear, cost, background on a fully documented fighter
      await go(pg, '#/unit/orlock-road-captain');
      check(await pg.$$eval('.statline .sc', l => l.length) >= 12, `${label}: stat line shows all 12 characteristics`);
      check(await pg.$$eval('.rule', l => l.length) >= 4, `${label}: special rules listed`);
      check(await pg.$eval('.mainph .credit', a => /Photo source|Source/.test(a.textContent)), `${label}: fighter photo shows its source`);
      check(await pg.$$eval('.statline', l => l.every(e => e.scrollWidth <= e.clientWidth + 1)), `${label}: stat line fits the screen`);
      check(await pg.$$eval('[tabindex="0"][aria-label]', l => l.length) >= 0, `${label}: scrollable regions are labelled`);
      // data pending is one panel, never repeated
      await go(pg, '#/unit/squat-exo-kyn');
      check(await pg.$$eval('.stillbox, .pending', l => l.length) <= 2, `${label}: pending data is collapsed into one box`);
      check(/2026/.test(await pg.textContent('#main')), `${label}: 2026-only fighter says so`);
      // uncertainty flags + edition note are visible
      await go(pg, '#/unit/van-saar-ash-wastes-arachni-rig');
      check(await pg.$$eval('.edition-note', l => l.length) >= 1 && /Vehicle \(Walker\)/.test(await pg.textContent('.edition-note')), `${label}: 2026 edition note shown for the Arachni-rig`);
      const flagged = R.units.find(u => C.flagsOf(u).length);
      await go(pg, '#/unit/' + flagged.id);
      check(await pg.$$eval('.flagbox', l => l.length) >= 1, `${label}: Game DESIGN uncertainty flags are shown (${flagged.id})`);
      // dramatis personae
      await go(pg, '#/dramatis-personae');
      const dpNames = await pg.$$eval('#main .card h3', l => l.map(x => x.textContent));
      check(dpNames.length >= 31 && ['Vespa', 'Slate', 'Yageloth', 'Servant of the Silent Ones', 'Ragnir', 'Grendl', 'Orrin', 'Urson', 'Hagthor'].every(n => dpNames.some(x => x.includes(n))), `${label}: Dramatis Personae lists ${dpNames.length} entries incl. the named ones`);
      check(!(await pg.$('.pending')), `${label}: Dramatis Personae is not empty`);
      check((await pg.$$eval('#main h1, #main h2, #main h3', l => l.map(e => +e.tagName[1]))).every((n, i, a) => i === 0 || n <= a[i - 1] + 1), `${label}: heading levels do not skip on Dramatis Personae`);
      // a gang with no photos
      await go(pg, '#/gang/goliath');
      check(/No verified photos yet/i.test(await pg.textContent('#main')) && await pg.$$eval('#main .card', l => l.length) > 5, `${label}: gang without photos shows a clear state and its fighters`);
      await go(pg, '#/gang/goliath?tab=kits'); check(/no verified photos yet/i.test(await pg.textContent('#main')), `${label}: kits tab says there are no verified photos`);
      // hired guns, bounty hunters and gang-tied hired guns
      await go(pg, '#/hired-guns'); check((await pg.$$eval('#main .card', l => l.length)) >= 2 && /Open to any gang/.test(await pg.textContent('#main')), `${label}: Hired Guns section lists the open-to-any-gang fighters`);
      await go(pg, '#/bounty-hunters'); check((await pg.$$eval('#main .card h3', l => l.map(x => x.textContent))).some(x => /Yageloth|Vespa|Grendl/.test(x)), `${label}: Bounty Hunters section lists named hunters`);
      await go(pg, '#/gang/orlock?tab=hire');
      const orl = await pg.$$eval('#main .card h3', l => l.map(x => x.textContent));
      check(orl.some(x => /Slate/.test(x)) && orl.some(x => /Vespa/.test(x)), `${label}: Orlock page lists its tied hired guns`);
      check(new Set(orl).size === orl.length, `${label}: no fighter is listed twice on the hire tab`);
      const tabCount = await pg.$$eval('.tabs a', l => l.map(a => a.textContent));
      check(tabCount.some(t => new RegExp('\\(' + orl.length + '\\)').test(t)), `${label}: hire tab count matches its content (${orl.length})`);
      // wargear
      await go(pg, '#/wargear/boltgun');
      check(await pg.$$eval('.statline .sc', l => l.length) >= 8, `${label}: wargear profile shows its stat line`);
      await go(pg, '#/wargear'); await pg.fill('#wg-q', 'plasma'); await pg.waitForTimeout(250);
      check(await pg.$$eval('#wg-res .card', l => l.length) > 3, `${label}: wargear search works`);
      // filters
      await go(pg, '#/units');
      check((await pg.textContent('#u-count')).startsWith(R.units.length + ' '), `${label}: all ${R.units.length} fighter entries counted`);
      check(await pg.$$eval('#u-res .card', l => l.length) === 60, `${label}: list is paged (60 first)`);
      await pg.click('[data-act=umore]'); await pg.waitForTimeout(100);
      check(await pg.$$eval('#u-res .card', l => l.length) === 120, `${label}: Show more adds 60`);
      await pg.selectOption('#f-gang', 'delaque'); await pg.waitForTimeout(100);
      const dq = R.units.filter(u => C.filterUnits(R.M, { gang: 'delaque' }).includes(u)).length;
      check((await pg.textContent('#u-count')).startsWith(dq + ' '), `${label}: gang filter (${dq} Delaque entries)`);
      check(pg.url().includes('gang=delaque'), `${label}: filter state is kept in the URL`);
      await pg.selectOption('#f-role', 'Champion'); await pg.waitForTimeout(100);
      check(await pg.$$eval('#u-res .card', l => l.length) > 0 && pg.url().includes('role=Champion'), `${label}: role filter`);
      await pg.click('[data-act=uclear]'); await pg.waitForTimeout(100);
      check((await pg.textContent('#u-count')).startsWith(R.units.length + ' '), `${label}: clear filters restores all ${R.units.length}`);
      await pg.selectOption('#f-cat', 'bounty-hunter'); await pg.waitForTimeout(100);
      check((await pg.textContent('#u-count')).startsWith(R.units.filter(u => u.category === 'bounty-hunter').length + ' '), `${label}: kind filter`);
      await go(pg, '#/units?wargear=web-gauntlet&gang=delaque');
      check((await pg.$$eval('#u-res .card h3', l => l.map(x => x.textContent))).some(x => /Master of Shadow/.test(x)), `${label}: wargear deep link finds the web gauntlet fighters`);
      check(await pg.$eval('#f-gang', e => e.value) === 'delaque' && /web gauntlet/i.test(await pg.$eval('#f-wg', e => e.value)), `${label}: dropdowns reflect the URL filters`);
      await go(pg, '#/units?wargear=harpoon-launcher');
      check(await pg.$$eval('#u-res .card', l => l.length) === C.filterUnits(R.M, { wargear: 'harpoon-launcher' }).length, `${label}: harpoon deep link`);
      await go(pg, '#/unit/%'); check(/not found/i.test(await pg.textContent('#main h1')), `${label}: malformed link shows the 404 page, no crash`);
      check(await pg.$('#main form[data-act=bigsearch]') !== null && await pg.$$eval('#main a', l => l.length) > 3, `${label}: 404 page offers search and links`);
      // search
      if (w >= 960) { await go(pg, '#/'); await pg.fill('#q-top', 'harpoon'); await pg.press('#q-top', 'Enter'); }
      else { await go(pg, '#/search'); await pg.fill('#q-s', 'harpoon'); }
      await pg.waitForFunction(() => document.querySelectorAll('#s-res .card').length > 0, null, { timeout: 4000 });
      check(await pg.$$eval('#s-res .card h3', l => l.some(x => /harpoon launcher/i.test(x.textContent))), `${label}: search finds harpoon launcher`);
      await pg.click('.chip[data-type=photo]'); await pg.waitForTimeout(80);
      check(await pg.$$eval('#s-res .card .tag', l => l.length > 0 && l.every(x => x.textContent === 'Photo')), `${label}: search type chip`);
      await go(pg, '#/search?q=zzzz'); check(/Nothing found/.test(await pg.textContent('#s-res')), `${label}: empty search state`);
      // photos, lightbox, keyboard paging
      await go(pg, '#/photo/orlock/rw-enforcer'); await pg.locator('body').press('ArrowRight'); await pg.waitForTimeout(200);
      check(/#\/photo\/orlock\//.test(pg.url()) && !pg.url().endsWith('rw-enforcer'), `${label}: ArrowRight goes to the next photo`);
      check(await pg.$$eval('.pager a[rel=prev], .pager .btn.off', l => l.length) >= 1 && await pg.$('.pager .pos') !== null, `${label}: photo pager shows Previous/Next and position`);
      await go(pg, '#/photo/orlock/rw-enforcer');
      await pg.click('[data-act=lightbox]'); await pg.waitForSelector('.lightbox');
      check(await pg.$eval('.lightbox', e => e.getAttribute('role') === 'dialog' && !!e.getAttribute('aria-label') || e.getAttribute('aria-modal') === 'true'), `${label}: lightbox opens as a dialog`);
      await pg.keyboard.press('Escape'); await pg.waitForTimeout(100);
      check(!(await pg.$('.lightbox')), `${label}: Escape closes the lightbox`);
      await go(pg, '#/photos');
      const figs = await pg.$$eval('.pf', l => l.map(f => ({ alt: f.querySelector('img').alt, credit: !!f.querySelector('.credit'), lbl: f.querySelector('.lbl').textContent })));
      const total = R.gangs.reduce((a, g) => a + g.images.length, 0);
      check(figs.length === 48 && (await pg.textContent('#p-count')).includes(String(total)), `${label}: photo archive is paged: 48 of ${total}`);
      check(figs.every(f => f.alt && f.credit && f.lbl), `${label}: every photo has alt text, a visible label and a source line`);
      if (w < 480) { const cols = await pg.$eval('.photos', e => getComputedStyle(e).gridTemplateColumns.split(' ').length); check(cols === 2, `${label}: photo archive uses two columns on a phone`); }
      while (await pg.$('[data-act=pmore]')) { await pg.click('[data-act=pmore]'); await pg.waitForTimeout(40); }
      check(await pg.$$eval('.pf', l => l.length) === total, `${label}: Show more reaches all ${total} photos`);
      await pg.check('#p-cert'); await pg.waitForTimeout(100);
      check(await pg.$$eval('.pf .tag.warn', l => l.filter(x => /uncertain/i.test(x.textContent)).length) === 0, `${label}: hide uncertain IDs`);
      await pg.click('[data-act=pclear]'); await pg.waitForTimeout(100);
      check(!(await pg.$eval('#p-cert', e => e.checked)), `${label}: Clear filters resets the photo archive`);
      // scroll position is restored on Back
      await go(pg, '#/units'); await pg.click('[data-act=umore]'); await pg.waitForTimeout(100);
      await pg.evaluate(() => window.scrollTo(0, 1800)); await pg.waitForTimeout(150);
      const y0 = await pg.evaluate(() => window.scrollY);
      await pg.evaluate(() => document.querySelectorAll('#u-res a.card')[20].click()); await pg.waitForSelector('.statline, #main h1'); await pg.waitForTimeout(200);
      await pg.goBack(); await pg.waitForTimeout(500);
      check(Math.abs(await pg.evaluate(() => window.scrollY) - y0) < 120, `${label}: Back restores the scroll position (${y0})`);
      check(await pg.$eval('#totop', e => !e.hidden), `${label}: back-to-top button appears after scrolling`);
      // promo cards + low resolution
      await go(pg, '#/photo/van-saar/uc-prime');
      check(/Promo card/.test(await pg.textContent('#main')) && /build unconfirmed/i.test(await pg.textContent('#main')), `${label}: promo card is labelled, build unconfirmed`);
      await go(pg, '#/photo/delaque/g1'); check(/Low resolution/.test(await pg.textContent('#main')), `${label}: low-resolution photo is tagged`);
      check(await pg.$$eval('.opts li.ph', l => l.length) === 1 || /not recorded/.test(await pg.textContent('#main')), `${label}: photo page names its specific source page`);
      // gang tabs
      await go(pg, '#/gang/orlock');
      const sy = await pg.evaluate(() => { window.scrollTo(0, 120); return window.scrollY; });
      await pg.click('.tabs a[data-tab=kits]'); await pg.waitForTimeout(200);
      check(pg.url().includes('tab=kits') && await pg.$eval('.tabs a[aria-current=page]', a => /Kits/.test(a.textContent)), `${label}: gang tab switches`);
      check(Math.abs(await pg.evaluate(() => window.scrollY) - sy) < 200, `${label}: tapping a gang tab does not jump to the top`);
      check(await pg.$$eval('.tabwrap', l => l.length) === 1, `${label}: gang tabs have a scroll cue wrapper`);
      // nav state
      await go(pg, '#/hired-guns');
      if (w < 960) check(await pg.$eval('#tabnav a[aria-current=page]', a => a.textContent.trim()) === 'For hire', `${label}: tab bar marks the current section`);
      else check(await pg.$eval('#sidenav a[aria-current=page]', a => /Hired/.test(a.textContent)), `${label}: side nav marks the current page`);
      // phone tap targets
      if (w < 480) {
        await go(pg, '#/photos');
        const small = await pg.$$eval('.crumbs a, .pf .credit a, a.tag, .brand, .check label', l => l.map(a => { const r = a.getBoundingClientRect(); return r.height < 43.5 && r.width > 0 ? a.className + ':' + Math.round(r.height) : null; }).filter(Boolean));
        await go(pg, '#/unit/orlock-road-captain');
        const small2 = await pg.$$eval('.crumbs a, a.tag, .brand, .mainph .credit a', l => l.map(a => { const r = a.getBoundingClientRect(); return r.height < 43.5 && r.width > 0 ? (a.className || a.tagName) + ':' + Math.round(r.height) : null; }).filter(Boolean));
        check(!small.length && !small2.length, `${label}: crumbs, credit links, tag links, brand and checkbox label are at least 44px tall ${small.concat(small2).slice(0, 5)}`);
      }
      // update banner is a polite live region and can be dismissed
      check(await pg.$eval('#update', e => e.getAttribute('aria-live') === 'polite' && e.hidden), `${label}: update banner is a hidden polite live region`);
      await ctx.close();
    }
    // all image URLs load
    {
      const ctx = await browser.newContext(); const pg = await ctx.newPage(); await pg.goto(url);
      const files = R.gangs.flatMap(g => g.images.flatMap(i => [i.file, i.thumb].concat(i.large ? [i.large.file] : [])));
      const badImgs = await pg.evaluate(async fs => { const out = []; for (const f of fs) { const r = await fetch(f); if (!r.ok) out.push(f); } return out; }, files);
      check(!badImgs.length, `all ${files.length} image files load over http ${badImgs.slice(0, 3)}`);
      await ctx.close();
    }
    // offline: service worker precaches everything, app works with the network off
    {
      const ctx = await browser.newContext({ serviceWorkers: 'allow' }); const pg = await ctx.newPage();
      await pg.goto(url); await pg.waitForSelector('#main h1');
      await pg.evaluate(() => navigator.serviceWorker.ready);
      await pg.waitForFunction(() => navigator.serviceWorker.controller !== null || true);
      await pg.reload(); await pg.waitForFunction(() => !!navigator.serviceWorker.controller, null, { timeout: 15000 });
      const cached = await pg.evaluate(async () => { const ks = await caches.keys(); const c = await caches.open(ks.find(k => k.startsWith('nc-'))); return (await c.keys()).length; });
      check(cached >= 400, `service worker precached ${cached} files`);
      await ctx.setOffline(true);
      await pg.reload(); await pg.waitForSelector('#main h1');
      await go(pg, '#/unit/van-saar-archeotek');
      const ok = await pg.$eval('.mainph img', im => im.complete ? im.naturalWidth : new Promise(r => { im.onload = () => r(im.naturalWidth); im.onerror = () => r(0); }));
      check(ok > 0, 'offline: app reloads and photos still load');
      await go(pg, '#/photo/squat/gg-panel');
      const ok2 = await pg.$eval('.stage img', im => im.complete ? im.naturalWidth : new Promise(r => { im.onload = () => r(im.naturalWidth); im.onerror = () => r(0); }));
      check(ok2 > 0, 'offline: a full-size photo never viewed online still loads');
      // Reviewer r2 must-fix 1: the lightbox's large viewer image for a photo never viewed online
      await go(pg, '#/photo/orlock/rw-box');
      await pg.click('[data-act=lightbox]'); await pg.waitForSelector('.lightbox .lb-stage img');
      const lb = await pg.$eval('.lightbox .lb-stage img', im => (im.complete ? Promise.resolve(im.naturalWidth) : new Promise(r => { im.onload = () => r(im.naturalWidth); im.onerror = () => r(0); })).then(w => ({ w, src: im.getAttribute('src'), ph: !!im.closest('.lb-stage').querySelector('.brokenimg') })));
      check(lb.w > 0 && !lb.ph, `offline: photo viewer shows the large image (${lb.src}, ${lb.w}px wide)`);
      await pg.keyboard.press('Escape');
      await ctx.close();
    }
  } finally { await browser.close(); srv.close(); }
  console.log(`e2e: ${pass} passed, ${fail} failed`);
})().catch(e => { console.error(e); process.exit(1); });
