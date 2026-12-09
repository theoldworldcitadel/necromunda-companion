// Preview screenshots (phone 390x844 @2x, desktop 1440x900) into preview/. Run after tools/build.py.
const { chromium } = require('playwright-core'); const fs = require('fs'), path = require('path');
const serve = require('../tests/_server');
const OUT = path.resolve(__dirname, '../preview'); fs.mkdirSync(OUT, { recursive: true });
const HASH = fs.readFileSync(path.resolve(__dirname, '../dist/build.txt'), 'utf8').trim();
// [name, device, route, scroll: pixels or a CSS selector to bring to the top, click: a selector to click before the shot]
const SHOTS = [
  ['01-phone-home', 'phone', '#/'],
  ['02-phone-gang-orlock', 'phone', '#/gang/orlock'],
  ['03-phone-fighter-stat-line', 'phone', '#/unit/orlock-road-captain', '.statline'],
  ['04-phone-fighter-wargear-list', 'phone', '#/unit/goliath-forge-tyrant', '#wlist'],
  ['05-phone-lightbox', 'phone', '#/photo/orlock/rw-enforcer', null, '[data-act=lightbox]'],
  ['06-phone-dramatis-personae', 'phone', '#/dramatis-personae'],
  ['07-phone-gang-no-photos', 'phone', '#/gang/goliath'],
  ['08-phone-photo-credit', 'phone', '#/photo/delaque/yageloth', 380],
  ['09-desktop-fighter-stat-line', 'desktop', '#/unit/orlock-road-captain'],
  ['10-desktop-hired-guns', 'desktop', '#/hired-guns'],
];
(async () => {
  const { srv, url } = await serve();
  const b = await chromium.launch({ executablePath: '/usr/bin/google-chrome', args: ['--no-sandbox'] });
  const ctxs = {
    phone: await b.newContext({ viewport: { width: 390, height: 844 }, deviceScaleFactor: 2, isMobile: true, hasTouch: true }),
    desktop: await b.newContext({ viewport: { width: 1440, height: 900 }, deviceScaleFactor: 1 })
  };
  for (const [name, dev, hash, scroll, click] of SHOTS) {
    const pg = await ctxs[dev].newPage(); await pg.goto(url + hash); await pg.waitForSelector('#main h1');
    await pg.evaluate(() => document.fonts.ready); await pg.evaluate(() => document.activeElement && document.activeElement.blur());
    await pg.evaluate(() => Promise.all([...document.images].filter(i => i.getBoundingClientRect().top < 2000).map(i => { i.loading = 'eager'; return i.complete ? 0 : new Promise(r => { i.onload = i.onerror = r; }); })));
    if (typeof scroll === 'string') { await pg.evaluate(sel => { const e = document.querySelector(sel); window.scrollTo(0, e.getBoundingClientRect().top + window.scrollY - 70); }, scroll); await pg.waitForTimeout(150); }
    else if (scroll) { await pg.evaluate(y => window.scrollTo(0, y), scroll); await pg.waitForTimeout(150); }
    if (click) { await pg.click(click); await pg.waitForSelector('.lightbox .lb-stage img'); await pg.waitForFunction(() => { const i = document.querySelector('.lightbox img'); return i && i.complete && i.naturalWidth > 0; }); }
    await pg.waitForTimeout(300);
    await pg.screenshot({ path: path.join(OUT, `necromunda-${HASH}-${name}.png`) }); await pg.close();
    console.log('shot', name);
  }
  await b.close(); srv.close();
})().catch(e => { console.error(e); process.exit(1); });
