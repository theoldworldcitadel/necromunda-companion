// Accessibility: axe-core (WCAG 2.2 A/AA incl. colour contrast) + minimum text size + focus visibility, phone and desktop.
// Run: node tests/a11y.js   (FULL=1 also runs every fighter, kit and photo page)
const { chromium } = require('playwright-core'); const fs = require('fs');
const AXE = fs.readFileSync(require.resolve('axe-core/axe.min.js'), 'utf8');
const serve = require('./_server'); const R = require('./_routes');
let pass = 0, fail = 0; const check = (c, m) => { if (c) pass++; else { fail++; console.log('  ✗ ' + m); process.exitCode = 1; } };
const go = async (pg, hash) => { await pg.evaluate(h => { document.querySelector('#main').innerHTML = ''; if (location.hash === h) window.NCApp.route(); else location.hash = h; }, hash); await pg.waitForFunction(() => document.querySelector('#main h1')); await pg.waitForTimeout(60); };
(async () => {
  const { srv, url } = await serve();
  const browser = await chromium.launch({ executablePath: '/usr/bin/google-chrome', args: ['--no-sandbox'] });
  const routes = process.env.FULL ? R.all : [...R.core, ...R.gangR, R.kitR[0], R.kitR[20], ...R.unitR.filter((_, i) => i % 6 === 0), ...R.photoR.filter((_, i) => i % 25 === 0)];
  for (const w of [360, 1280]) {
    const ctx = await browser.newContext({ viewport: { width: w, height: w > 800 ? 900 : 760 }, isMobile: w < 800, hasTouch: w < 800 });
    const pg = await ctx.newPage(); await pg.goto(url); await pg.waitForSelector('#main h1'); await pg.addScriptTag({ content: AXE });
    let n = 0;
    for (const r of routes) {
      await go(pg, r);
      const res = await pg.evaluate(async () => {
        const out = await axe.run(document, { runOnly: { type: 'tag', values: ['wcag2a', 'wcag2aa', 'wcag21a', 'wcag21aa', 'wcag22aa', 'best-practice'] }, resultTypes: ['violations'] });
        const v = out.violations.map(x => `${x.id}: ${x.nodes.slice(0, 2).map(n => n.target.join(' ')).join(', ')}`);
        const small = [];
        document.querySelectorAll('body *').forEach(el => {
          if (!el.offsetParent && getComputedStyle(el).position !== 'fixed') return;
          const own = [...el.childNodes].some(c => c.nodeType === 3 && c.textContent.trim()); if (!own) return;
          const fs = parseFloat(getComputedStyle(el).fontSize); if (fs < 12) small.push(el.tagName + '.' + el.className + ' ' + fs);
        });
        return { v, small };
      });
      check(!res.v.length, `${w}px ${r}: axe ${res.v.join(' | ')}`);
      check(!res.small.length, `${w}px ${r}: text under 12px ${res.small.slice(0, 3)}`);
      n++;
    }
    // focus is always visible: tab through the first 25 stops on the units page
    await go(pg, '#/units'); await pg.evaluate(() => document.body.focus());
    let invisible = [];
    for (let i = 0; i < 25; i++) {
      await pg.keyboard.press('Tab');
      const f = await pg.evaluate(() => { const a = document.activeElement; if (!a || a === document.body) return null; const cs = getComputedStyle(a); const r = a.getBoundingClientRect();
        const ring = cs.outlineStyle !== 'none' && parseFloat(cs.outlineWidth) >= 2; const within = a.closest('.topsearch,.bigsearch') && getComputedStyle(a.closest('.topsearch,.bigsearch')).outlineStyle !== 'none';
        return { ok: ring || within, vis: r.width > 0 && r.height > 0, d: a.tagName + (a.id ? '#' + a.id : '') + ' ' + (a.textContent || '').trim().slice(0, 20) }; });
      if (f && (!f.ok && f.vis)) invisible.push(f.d);
    }
    check(!invisible.length, `${w}px: keyboard focus ring visible on every stop ${invisible.slice(0, 3)}`);
    console.log(`  ${w}px: ${n} pages checked`);
    await ctx.close();
  }
  await browser.close(); srv.close();
  console.log(`a11y: ${pass} passed, ${fail} failed`);
})().catch(e => { console.error(e); process.exit(1); });
