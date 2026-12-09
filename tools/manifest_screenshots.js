// Manifest (install-dialog) screenshots into src/screenshots/: run after tools/build.py, then build again so dist/ carries them.
const { chromium } = require('playwright-core'); const fs = require('fs'), path = require('path'); const serve = require('../tests/_server');
const OUT = path.resolve(__dirname, '../src/screenshots'); fs.mkdirSync(OUT, { recursive: true });
(async () => {
  const { srv, url } = await serve(); const b = await chromium.launch({ executablePath: '/usr/bin/google-chrome', args: ['--no-sandbox'] });
  for (const [file, vp, dsf, mob, hash] of [['phone-home.png', { width: 390, height: 844 }, 2, true, '#/'], ['desktop-fighter.png', { width: 1440, height: 900 }, 1, false, '#/unit/orlock-road-captain']]) {
    const c = await b.newContext({ viewport: vp, deviceScaleFactor: dsf, isMobile: mob, hasTouch: mob }); const pg = await c.newPage(); await pg.goto(url + hash); await pg.waitForSelector('#main h1');
    await pg.evaluate(() => document.fonts.ready); await pg.evaluate(() => Promise.all([...document.images].filter(i => i.getBoundingClientRect().top < 1500).map(i => { i.loading = 'eager'; return i.complete ? 0 : new Promise(r => { i.onload = i.onerror = r; }); })));
    await pg.waitForTimeout(400); await pg.screenshot({ path: path.join(OUT, file) }); await c.close(); console.log('wrote', file);
  }
  await b.close(); srv.close();
})().catch(e => { console.error(e); process.exit(1); });
