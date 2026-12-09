// No horizontal overflow at 360/412 (phone), 768 (tablet), 1280 (desktop) on every route; card text never clipped.
const { chromium } = require('playwright-core');
const serve = require('./_server'); const R = require('./_routes');
let pass = 0, fail = 0; const check = (c, m) => { if (c) pass++; else { fail++; console.log('  ✗ ' + m); process.exitCode = 1; } };
const go = async (pg, hash) => { await pg.evaluate(h => { document.querySelector('#main').innerHTML = ''; if (location.hash === h) window.NCApp.route(); else location.hash = h; }, hash); await pg.waitForFunction(() => document.querySelector('#main h1')); };
(async () => {
  const { srv, url } = await serve();
  const browser = await chromium.launch({ executablePath: '/usr/bin/google-chrome', args: ['--no-sandbox'] });
  for (const w of [360, 412, 768, 1280]) {
    const ctx = await browser.newContext({ viewport: { width: w, height: 800 }, isMobile: w < 800, hasTouch: w < 800 });
    const pg = await ctx.newPage(); await pg.goto(url); await pg.waitForSelector('#main h1');
    await pg.evaluate(() => document.fonts.ready);
    const bad = [];
    for (const r of R.all) {
      await go(pg, r);
      const o = await pg.evaluate(() => {
        const W = document.documentElement.clientWidth; const out = [];
        if (document.documentElement.scrollWidth > W + 1) out.push('page scrollWidth ' + document.documentElement.scrollWidth);
        const scrollers = el => { for (let p = el.parentElement; p; p = p.parentElement) { const ox = getComputedStyle(p).overflowX; if (ox === 'auto' || ox === 'scroll') return true; } return false; };
        document.querySelectorAll('#main *, .topbar *, .tabbar *').forEach(el => {
          const rc = el.getBoundingClientRect(); if (!rc.width || getComputedStyle(el).position === 'fixed' && el.closest('.update')) return;
          if ((rc.right > W + 1 || rc.left < -1) && !scrollers(el) && !el.closest('.sr,.skip')) out.push(el.tagName + '.' + el.className + ' r=' + Math.round(rc.right));
        });
        document.querySelectorAll('.card h3,.tag,.lbl,.kv dd,.opts .ot,h1,h2').forEach(el => { if (el.classList.contains('sr')) return; if (el.scrollWidth > el.clientWidth + 1 && getComputedStyle(el).overflow !== 'visible') out.push('clipped ' + el.textContent.slice(0, 30)); if (el.scrollWidth > el.clientWidth + 2 && el.clientWidth > 0) out.push('text wider than box: ' + el.textContent.slice(0, 30)); });
        return out.slice(0, 3);
      });
      if (o.length) bad.push(r + ' → ' + o.join('; '));
    }
    check(!bad.length, `${w}px: no overflow on ${R.all.length} routes\n    ${bad.slice(0, 8).join('\n    ')}`);
    await ctx.close();
  }
  await browser.close(); srv.close();
  console.log(`overflow: ${pass} passed, ${fail} failed`);
})().catch(e => { console.error(e); process.exit(1); });
