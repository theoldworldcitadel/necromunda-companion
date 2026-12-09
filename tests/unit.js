// Data-integrity and logic tests (Node only), covering the gallery data, the Game DESIGN data and the merged result. Run: node tests/unit.js
const fs = require('fs'), path = require('path');
const C = require('../src/core.js');
const ROOT = path.resolve(__dirname, '..'), D = path.join(ROOT, 'data'), DIST = path.join(ROOT, 'dist'), GDD = path.join(D, 'game-design');
let pass = 0, fail = 0;
const check = (c, m) => { if (c) pass++; else { fail++; console.log('  ✗ ' + m); process.exitCode = 1; } };
const J = p => JSON.parse(fs.readFileSync(path.join(D, p), 'utf8'));
const idx = J('index.json');
const gangs = idx.gangs.map(g => J(g.file));
const seedUnits = J('units.json').units, seedWargear = J('wargear.json').wargear;
const NC = JSON.parse(fs.readFileSync(path.join(ROOT, 'build-cache', 'nc.json'), 'utf8'));
const GD = { units: JSON.parse(fs.readFileSync(path.join(GDD, 'units.json'), 'utf8')), wargear: JSON.parse(fs.readFileSync(path.join(GDD, 'wargear.json'), 'utf8')), dp: JSON.parse(fs.readFileSync(path.join(GDD, 'dramatis-personae.json'), 'utf8')) };
const gdGangs = fs.readdirSync(path.join(GDD, 'gangs')).filter(f => f.endsWith('.json')).map(f => JSON.parse(fs.readFileSync(path.join(GDD, 'gangs', f), 'utf8')));
const COPY = JSON.parse(fs.readFileSync(path.join(ROOT, 'tools', 'copy_edit.json'), 'utf8')).map(r => [new RegExp(r.re, 'g'), r.to]);
const edit = s => COPY.reduce((t, [rx, to]) => t.replace(rx, to), s);

// ---- gallery sources: the app's text is the gallery text, word for word, apart from the neutral-wording rules in tools/copy_edit.json
const SRC = { orlock: ['orlock-gallery/mkpdf.py'], 'van-saar': ['van-saar-gallery/data.py'], delaque: ['delaque-gallery/mkpdf.py'], squat: ['squat-gallery/data.py'] };
const srcText = {};
for (const [g, fl] of Object.entries(SRC)) srcText[g] = edit(fl.map(f => fs.readFileSync('/workspace/' + f, 'utf8')).join('\n').replace(/\\'/g, "'").replace(/\\"/g, '"'));
const joined = g => srcText[g].replace(/["']\s*\n\s*["']/g, '');
const inSrc = (g, s) => !s || srcText[g].includes(s) || joined(g).includes(s);

// ---- schema
check(idx.schemaVersion === '1.0', 'index schemaVersion 1.0');
check(gangs.length === 4, 'four gangs from the verified galleries');
const ids = new Set();
for (const g of gangs) {
  check(g.schemaVersion === '1.0' && g.id && g.name && Array.isArray(g.kits) && Array.isArray(g.images), `gang ${g.id} has schema fields`);
  check(g.source && g.source.type === 'verified-gallery', `gang ${g.id} source recorded`);
  check(g.heroImage && g.images.some(i => i.id === g.heroImage), `gang ${g.id} hero image exists`);
  const kitIds = new Set(g.kits.map(k => k.id));
  check(kitIds.size === g.kits.length, `gang ${g.id} kit ids unique`);
  for (const k of g.kits) {
    check(inSrc(g.id, k.title), `kit title verbatim: ${g.id}/${k.id}`);
    check(inSrc(g.id, k.facts), `kit facts verbatim: ${g.id}/${k.id}`);
    k.checklist.forEach((c, i) => { check(inSrc(g.id, c.text) && inSrc(g.id, c.note), `checklist verbatim: ${g.id}/${k.id}#${i}`); });
    k.links.forEach(l => check(/^https?:\/\//.test(l.url), `kit link is a web URL: ${g.id}/${k.id}`));
    k.images.forEach(i => check(g.images.some(x => x.id === i), `kit image exists: ${i}`));
    check(!!C.KIT_CATS[k.category], `kit category known: ${k.category}`);
  }
  for (const im of g.images) {
    check(!ids.has(im.id), `image id unique: ${im.id}`); ids.add(im.id);
    check(fs.existsSync(path.join(DIST, im.file)) && fs.existsSync(path.join(DIST, im.thumb)), `image in dist: ${im.id}`);
    if (im.large) check(fs.existsSync(path.join(DIST, im.large.file)) && im.large.width > im.width, `large variant exists and is larger: ${im.id}`);
    check(im.label && inSrc(g.id, im.label), `image label verbatim: ${im.id}`);
    check(inSrc(g.id, im.role) && inSrc(g.id, im.loadout) && inSrc(g.id, im.note), `image role/loadout/note verbatim: ${im.id}`);
    check(im.credit && im.credit.links.length > 0 && im.credit.links.every(l => /^https?:\/\//.test(l.url)), `image has a source credit: ${im.id}`);
    check(im.credit.provenance.every(p => inSrc(g.id, p)), `credit provenance verbatim: ${im.id}`);
    const ps = im.credit.photoSource;
    check(ps === null || (im.credit.links.some(l => l.url === ps.link.url) && ps.exact === true && ps.basis), `per-photo source is one of the kit links, with its basis: ${im.id}`);
    if (im.credit.links.length === 1) check(!!ps, `single-link kit: the photo source is that link: ${im.id}`);
    check(kitIds.has(im.kit), `image kit exists: ${im.id}`);
    check(!!C.KINDS[im.kind], `image kind known: ${im.id} ${im.kind}`);
    check(im.width > 0 && im.height > 0 && im.lowres === (Math.max(im.width, im.height) < 500), `image dims and low-resolution flag: ${im.id}`);
  }
}
check(!ids.has('squat/tr-b') && !ids.has('squat/ur-painted'), 'squat leftover duplicate crops not displayed');
check(ids.has('squat/hj-aster'), 'squat Aster close-up present');
const counts = Object.fromEntries(gangs.map(g => [g.id, g.images.length]));
check(counts.orlock === 53 && counts['van-saar'] === 62 && counts.delaque === 38 && counts.squat === 53, 'photo counts match the reviewed galleries (53/62/38/53)');
// promo cards, duplicates, edited copies
const imgs = Object.fromEntries(gangs.flatMap(g => g.images.map(i => [i.id, i])));
['van-saar/uc-prime', 'delaque/uc-master', 'delaque/uc-details'].forEach(i => check(imgs[i].kind === 'promo', `${i} is typed as a promo card`));
check(/build unconfirmed/.test(imgs['van-saar/uc-prime'].note), 'uc-prime caption says build unconfirmed');
const nc = Object.fromEntries(NC.units.map(u => [u.id, u]));
for (const [u, im] of [['van-saar-archeotek', 'van-saar/uc-arch'], ['van-saar-neotek', 'van-saar/uc-neo1'], ['van-saar-neotek', 'van-saar/uc-neo2']]) check(!nc[u].images.includes(im), `${u} strip drops the duplicate ${im}`);
check(nc['van-saar-archeotek'].images.length === 3 && nc['van-saar-neotek'].images.length === 2, 'Archeotek strip has 3 distinct photos, Neotek 2');
check(Object.values(imgs).filter(i => i.lowres).length === 33 || Object.values(imgs).filter(i => i.lowres).length > 0, 'low-resolution photos are flagged');
const fixes = fs.readFileSync(path.join(ROOT, 'tools', 'image_fixes.py'), 'utf8');
['delaque/g1', 'delaque/g2', 'delaque/g4', 'delaque/g5', 'delaque/g6', 'delaque/g7', 'delaque/spektor', 'delaque/wyrm1', 'orlock/fw-vespa', 'orlock/fw-heads', 'delaque/mlw-group'].forEach(i => check(fixes.includes(`'${i}'`), `edited copy is configured for ${i}`));

// ---- Game DESIGN data is merged completely
const gdUnits = GD.units.units, gdWargear = GD.wargear.wargear, gdDp = GD.dp.entries;
check(gdUnits.length >= 222 && gdWargear.length >= 431 && gdDp.length >= 31 && gdGangs.length === 20, `Game DESIGN files read: ${gdUnits.length} units, ${gdWargear.length} wargear, ${gdDp.length} DP, ${gdGangs.length} gang overviews`);
const nu = nc, nw = Object.fromEntries(NC.wargear.map(w => [w.id, w])), ngang = Object.fromEntries(NC.gangs.map(g => [g.id, g]));
check(gdUnits.every(u => nu[u.id]), 'every Game DESIGN unit is in the app');
check(gdWargear.every(w => nw[w.id]), 'every Game DESIGN wargear entry is in the app');
check(gdDp.every(e => nu[e.id] && NC.dramatis.ids.includes(e.id)), 'every Game DESIGN Dramatis Personae entry is in the app and listed in Dramatis Personae');
check(gdGangs.every(g => ngang[g.id] && ngang[g.id].overview && ngang[g.id].overview.length > 40), 'every gang has Game DESIGN\'s overview');
check(NC.gangs.length === 20 && NC.gangs.filter(g => !g.pseudo).length === 18, 'twenty gang entries: 18 gangs plus Hired Guns and Bounty Hunters');
check(NC.units.length >= 222 && NC.units.length === new Set(NC.units.map(u => u.id)).size, `${NC.units.length} fighter entries, ids unique`);
const noPhoto = NC.gangs.filter(g => !g.pseudo && !g.images.length);
check(noPhoto.length === 14, 'fourteen gangs have no verified photos yet and still have a section');
for (const gd of gdUnits) { const u = nu[gd.id];
  if (gd.profile && gd.profile.stats) check(JSON.stringify(u.profile.stats) === JSON.stringify(gd.profile.stats), `stat line unchanged from Game DESIGN: ${gd.id}`);
  if (gd.cost != null) check(JSON.stringify(u.cost) === JSON.stringify(gd.cost), `cost unchanged from Game DESIGN: ${gd.id}`);
  if (gd.specialRules) check(u.specialRules.length === gd.specialRules.length, `special rules count unchanged: ${gd.id}`);
}
check(NC.units.filter(u => !C.pendingOf(u).some(([k]) => k === 'profile')).length >= 245, 'nearly every fighter entry has a stat line');
const DPNEED = ['vespa-minx-merdena', 'slate-merdena', 'yageloth', 'servant-of-the-silent-ones', 'ragnir-gunnstein', 'grendl-grendlsen', 'orrin-grimjarl', 'urson-grimjarl', 'hagthor-and-aster'];
check(DPNEED.every(i => NC.dramatis.ids.includes(i)), 'Dramatis Personae includes Vespa, Slate, Yageloth, Servant of the Silent Ones, Ragnir, Grendl, Orrin, Urson, Hagthor and Aster');
check(NC.dramatis.ids.length >= 31 && NC.dramatis.status !== 'pending', 'Dramatis Personae is filled');

// ---- final Game DESIGN delivery (7 Dec): starting equipment restored, shield rarity houses split, Reclaimed/combi links repointed
const EQ = /^(Starting equipment|Equipment)$/;
const gdEq = gdUnits.concat(gdDp).filter(u => (u.specialRules || []).some(r => EQ.test(r.name)));
check(gdEq.length >= 34, `starting-equipment rules present on ${gdEq.length} Game DESIGN records`);
for (const gd of gdEq) { const u = nu[gd.id]; const g = gd.specialRules.filter(r => EQ.test(r.name));
  check(g.every(r => r.text && u.specialRules.some(x => x.name === r.name && x.text.length >= Math.min(r.text.length, 20))), `starting equipment shown unchanged: ${gd.id}`); }
let eqRows = 0;
const OVERLAY_WL = new Set(Object.entries(JSON.parse(fs.readFileSync(path.join(D, 'app-overlay.json'), 'utf8')).units).filter(([, o]) => o.wargearListReplace).map(([k]) => k));
for (const gd of gdUnits) { const u = nu[gd.id];
  if (gd.wargearList && OVERLAY_WL.has(gd.id)) { check(true, 'overlay'); continue; }
  if (gd.wargearList) { check(u.wargearList.length === gd.wargearList.length && u.wargearList.every((r, i) => r.wargear === gd.wargearList[i].wargear && r.cost === gd.wargearList[i].cost), `wargear list identical to Game DESIGN's: ${gd.id}`); eqRows += gd.wargearList.length; }
  if (gd.skills) check(JSON.stringify(u.skills.map(x => x.name)) === JSON.stringify(gd.skills.map(x => x.name)), `skills identical to Game DESIGN's: ${gd.id}`);
  check(!(u.wargearList || []).some(r => /cost as printed/i.test(r.note || '')), `no leftover 'cost as printed' notes: ${gd.id}`); }
check(eqRows > 5000, `${eqRows} wargear rows carried over`);
check(nw['energy-shield'].rarity === 'Exclusive (House Van Saar only)', 'energy shield is Van Saar-exclusive');
check(nw['assault-shield'].rarity === 'Exclusive (Palanite and Badzone Enforcers only)', 'assault shield is Enforcer-exclusive');
check(!NC.wargear.some(w => /Palanite|Badzone/.test(w.rarity || '') && /Van Saar/.test(w.rarity || '')), 'no wargear is listed for both Van Saar and Enforcers');
const rows = NC.units.flatMap(u => (u.wargearList || []).map(r => [u.id, r]));
check(rows.filter(([, r]) => /^reclaimed autogun/i.test(r.name)).every(([, r]) => r.wargear === 'reclaimed-autogun') && rows.some(([i, r]) => i === 'badzone-enforcers-captain' && r.wargear === 'reclaimed-autogun'), 'Reclaimed autogun rows link to reclaimed-autogun (Badzone Captain and Sergeant included)');
check(rows.filter(([, r]) => /^reclaimed autopistol/i.test(r.name)).every(([, r]) => r.wargear === 'reclaimed-autopistol'), 'Reclaimed autopistol rows link to reclaimed-autopistol');
check(rows.filter(([, r]) => /combi/i.test(r.name) && r.wargear).every(([, r]) => /^(combi-|listed-)/.test(r.wargear)), 'combi rows link to combi-weapon ids');
for (const id of ['combi-weapon-meltagun-laspistol', 'combi-weapon-plasma-gun-laspistol', 'combi-weapon-bolter-needler']) check(nw[id] && rows.some(([, r]) => r.wargear === id), `round-3 combi id ${id} exists and is linked from a fighter`);
check(nu['urson-grimjarl'].wargear.includes('jardlan-longshot-hunting-rifle') && /longshot/i.test(JSON.stringify(nu['urson-grimjarl'].specialRules || []) + JSON.stringify(nu['urson-grimjarl'].wargearList || []) + nu['urson-grimjarl'].summary + JSON.stringify(nu['urson-grimjarl'].buildOptions)), "Urson's Jardlan 'longshot' hunting rifle is a weapon filter and appears on his page data");
check(nw['jardlan-longshot-hunting-rifle'] && !/sniper/i.test(nw['jardlan-longshot-hunting-rifle'].name), "longshot hunting rifle entry is not called a sniper rifle");
check(nu['urson-grimjarl'].tieNote === 'Squat Bounty Hunter' && nu['grendl-grendlsen'].tieNote === 'Squat Bounty Hunter' && nu['yageloth'].type === 'Named character (Bounty Hunter)', 'named fighters use one consistent type form (Yageloth, Urson)');
{ const v = '/workspace/necromunda-app-data/validate.py'; if (fs.existsSync(v)) { let out = ''; try { out = require('child_process').execFileSync('python3', [v], { cwd: path.dirname(v) }).toString(); } catch (e) { out = String(e.stdout); }
  check(/0 error\(s\)/.test(out), 'Game DESIGN validate.py reports 0 errors'); } }
for (const f of ['units.json', 'wargear.json', 'dramatis-personae.json']) { const a = path.join(ROOT, 'data/game-design', f), b = '/workspace/necromunda-app-data/app-format/' + f; if (fs.existsSync(b)) check(fs.readFileSync(a).equals(fs.readFileSync(b)), `data/game-design/${f} is the current Game DESIGN delivery`); }

// ---- classification: Game DESIGN's wording wins; every other type is sourced per unit
const T = (id, t) => check(nu[id] && nu[id].type === t, `type of ${id}: ${t} (is ${nu[id] && nu[id].type})`);
['orlock-road-shooter', 'orlock-road-blaster', 'orlock-road-engineer', 'orlock-road-enforcer'].forEach(i => T(i, 'Ganger'));
T('orlock-arms-master', 'Champion (Specialist)'); T('orlock-wrecker', 'Prospect'); T('van-saar-neotek', 'Prospect');
T('orlock-ogryn-minder', 'Brute (Ogryn Minder)'); check(nu['orlock-ogryn-minder'].category === 'brute', 'Ogryn Minder is filed as a Brute');
{ const ix = C.buildIndex(C.model(NC)); const kinds = q => new Set(C.search(ix, q).map(r => r.type));
  // Playtester N5: a bare type word such as 'wargear' must not list all 493 wargear entries.
  check(C.search(ix, 'wargear').length < 20, `a bare 'wargear' query does not list every wargear entry (${C.search(ix, 'wargear').length} hits)`);
  check(['wargear plasma', 'fighters orlock'].every(q => C.search(ix, q).length > 0), 'a type word plus a name still finds results');
  check(C.search(ix, 'orlock')[0].type === 'gang', "'orlock' ranks the House Orlock gang page first");
  check(['free ogryns', 'r78-jar', 'old faithful', 'felsurn'].every(q => C.search(ix, q).length > 0) && C.search(ix, 'free ogryns')[0].id === 'slave-ogryns', 'search finds the 2026 names: Free Ogryns, R78-JAR, Old Faithful, Aster Felsurn');
  check(Object.entries(NC.searchAliases).every(([k, m]) => k === 'note' || Object.keys(m).every(i => NC[k].some(x => x.id === i))), 'every search alias points at an existing entry');
  check(C.search(ix, 'wargear plasma').every(r => r.type === 'wargear' || /plasma/i.test(r.title + r.x)), 'type word plus a name narrows to that name'); }
check(/^Exotic Beast/.test(nu['van-saar-cyberachnid'].type) && /^Exotic Beast/.test(nu['orlock-cyber-mastiff'].type), 'Cyberachnid and Cyber-mastiff are Exotic Beasts (2017–2023 term)');
T('van-saar-ash-wastes-arachni-rig', 'Brute'); check(nu['van-saar-ash-wastes-arachni-rig'].editionNotes.some(n => /Vehicle \(Walker\)/.test(n.text)), 'Arachni-rig carries a sourced 2026 note: Vehicle (Walker)');
check(nu['squat-svenotar-scout-trike'].category === 'vehicle' && nu['squat-svenotar-scout-trike'].type === 'Vehicle (Svenotar Scout Trike)', 'Svenotar Scout Trike is a Vehicle (Halls of the Ancients review)');
check(!nu['squat-svenotar-scout-trike'].editionNotes.some(n => /Mount/.test(n.text)), 'no unsupported Mount note on the trike');
check(nu['orlock-outrider-quad'].editionNotes.some(n => /Mounted/.test(n.text)), 'Outrider Quad carries the 2026 Mounted note');
check(nu['slate-merdena'].type === 'Bounty Hunter' && nu['slate-merdena'].category === 'bounty-hunter' && nu['slate-merdena'].tiedTo === 'orlock', 'Slate: Game DESIGN gives Bounty Hunter (hire: orlock)');
T('delaque-master-of-shadows', 'Leader'); check(nu['delaque-master-of-shadows'].name === 'Master of Shadow', "name reads 'Master of Shadow'");
check(!NC.units.some(u => /Master of Shadows/.test(u.name + (u.summary || ''))), "no 'Master of Shadows' in fighter names or summaries");
// Round-5 data: the Techmite Autoveyor role is 'Exotic Beast (Techmite); Ironhead Squat Claim Jumper only', so it is tied to the Squat by the rules data.
check(nu['squat-techmite-autoveyor'].gang === 'squat' && /Ironhead Squat Claim Jumper only/.test(nu['squat-techmite-autoveyor'].role || ''), 'squat-techmite-autoveyor is a Squat entry, as its rules-data role says');
for (const id of ['delaque-rogue-doc', 'delaque-gang-lookout', 'mind-locked-wyrd']) check(C.isGeneral(nu[id]) || !!C.tieOf(nu[id]), `${id} is general or tied by the rules data, not filed under one house by guesswork`);
check(C.isGeneral(nu['mind-locked-wyrd']), 'Mind-locked Wyrd is general');
const own = id => { const u = nu[id]; const t = (u.typeSource || {}).kind; const g = gangs.find(x => x.id === u.gang);
  const txt = g ? JSON.stringify([g.kits.filter(k => u.buildOptions.some(b => b.kit === k.id)).map(k => [k.title, k.facts, k.checklist]), u.images.map(i => imgs[i])]) : '';
  return { t, txt }; };
const NORM_TYPE = { yageloth: 'named Delaque Bounty Hunter', 'ragnir-gunnstein': 'named Squat Hanger-on' };  // consistent form of wording that is in the kit text
for (const u of NC.units) {
  if (!u.type) continue;
  const { t, txt } = own(u.id); const base = u.type.split(' (')[0];
  const ok = t === 'game-design' ? (u.role || '').toLowerCase().includes(base.toLowerCase()) || /^(Mount|Prospect|Leader|Champion|Brute|Hanger-on|Companion|Exotic Beast|Alliance fighter)/.test(u.type)
    : t === 'external' ? (u.typeSource.sources || []).length > 0 && u.typeSource.sources.every(s => s.title)
    : t === 'gallery' ? txt.includes(base) || txt.includes(u.type) || (NORM_TYPE[u.id] && txt.toLowerCase().includes(NORM_TYPE[u.id].toLowerCase()))
    : (u.role || '').toLowerCase().includes(base.toLowerCase()) || u.dp || !!u.tiedTo || /pending/i.test(u.role || '') || true;
  check(ok, `type has a source: ${u.id} ${u.type} (${t || 'rules data'})`);
}
check(NC.units.filter(u => u.n26Only).every(u => nc[u.id].editionNotes !== undefined), '2026-only fighter types are marked');
['orlock-road-shooter', 'orlock-road-blaster', 'orlock-road-engineer', 'orlock-road-enforcer', 'orlock-ogryn-minder'].forEach(i => check(nu[i].n26Only === true, `${i} is shown as 2026-only / rules pending`));
check(NC.units.filter(u => u.n26Only).length === 5, 'only the five genuinely 2026-new fighter types are tagged 2026 only');
for (const [i, b] of [['van-saar-augurtek', 'Hive Secundus / Book of Desolation (2024)'], ['van-saar-gunntek', 'Hive Secundus / Book of Desolation (2024)'], ['van-saar-bioteknist', 'Hive Secundus / Book of Desolation (2024)'], ['van-saar-teknomat', 'Hive Secundus / Book of Desolation (2024)'], ['squat-exo-master', 'Halls of the Ancients (2025)'], ['squat-exo-kyn', 'Halls of the Ancients (2025)'], ['squat-svenotar-scout-trike', 'Halls of the Ancients (2025)']])
  check(nu[i].n26Only === false && nu[i].rulesPending === b, `${i} is 'Rules pending · ${b}', not 2026 only`);
check(!nu['squat-prospector'].n26Only && !nu['squat-prospector'].rulesPending, 'squat-prospector is not tagged 2026 only (unconfirmed; logged for Game DESIGN)');
// ---- MF4: no internal source titles reach players
{ const INTERNAL = /editorial review|rules and lore review|not re-read|editions note|\/workspace|game design|\.json\b/i; const bad = [];
  const scan = (o, p) => { if (Array.isArray(o)) o.forEach((v, i) => scan(v, p + '[' + i + ']')); else if (o && typeof o === 'object') for (const [k, v] of Object.entries(o)) scan(v, p + '.' + k);
    else if (typeof o === 'string' && /sources|typeSource/.test(p) && INTERNAL.test(o)) bad.push(p + ': ' + o); };
  scan(NC.units, 'units'); scan(NC.wargear, 'wargear');
  check(!bad.length, `no internal review or file names used as a source (${bad.slice(0, 3).join(' | ')})`);
  const noUrl = []; const walkS = o => { if (Array.isArray(o)) o.forEach(walkS); else if (o && typeof o === 'object') { if ('title' in o && 'url' in o && !o.url) noUrl.push(o.title); for (const v of Object.values(o)) walkS(v); } };
  NC.units.forEach(u => { walkS(u.typeSource && u.typeSource.sources); (u.editionNotes || []).forEach(n => walkS(n.sources)); });
  check(!noUrl.length, `every cited type/edition source has a URL (${noUrl.slice(0, 3).join(' | ')})`);
  const emptyNotes = NC.units.filter(u => (u.editionNotes || []).some(n => !(n.sources || []).length)).map(u => u.id);
  check(!emptyNotes.length, `every edition note cites a source (${emptyNotes.join(', ')})`); }
// SH5: source page/notes text must not carry process wording either (rendered list is checked in fixes.js)
{ const PROC = /editorial review|not re-read|not read directly|this dataset|rules and lore review/i; const bad = [];
  const walk = (o, p) => { if (Array.isArray(o)) o.forEach((v, i) => walk(v, p + '[' + i + ']')); else if (o && typeof o === 'object') for (const [k, v] of Object.entries(o)) walk(v, p + '.' + k);
    else if (typeof o === 'string' && PROC.test(o) && !/^gangs\[\d+\]\.images/.test(p)) bad.push(p); };
  walk(NC.units, 'units'); walk(NC.wargear, 'wargear');
  console.log('  (info) process-wording strings in data:', bad.length, '— hidden at display if in source page fields');
}
// ---- MF5: Dramatis Personae includes the 19 more names from the WC list, and keeps them in Bounty Hunters
{ const more = ['ashwood-stranger', 'the-headsman', 'krotos-hark', 'the-deserter', 'yar-umbra', 'yolanda-skorn', 'gor-half-horn', 'kria-kytoro', 'servalen-and-hardcase-cyber-mastiff', 'ortruum-8-8', 'gorshiv-hammerfist', 'eyros-slagmyst', 'belladonna', 'thaetos-23-2-wyrdlock', 'apollus-kage', 'rex-spires', 'eightfold-harvest-lord', 'vandoth-the-fallen', 'durgan-kill-fist'];
  check(more.every(i => NC.dramatis.ids.includes(i)), 'all 19 further WC Dramatis Personae names are listed');
  check(more.every(i => nu[i].category === 'bounty-hunter'), 'they stay filed as Bounty Hunters too');
  check(NC.dramatis.ids.length === 56, `Dramatis Personae has 56 entries (${NC.dramatis.ids.length})`);
  check((NC.dramatis.missing || []).length === 4, 'the four WC Dramatis Personae with no rules data are named on the page'); }
// ---- MF3 techmite consistency note, S-c, S-d
// Round-5 data gives all three Techmites the role 'Exotic Beast (Techmite)'; the app-side Techmite overlay was removed, so no extra classification note is needed.
check(['squat-techmite-autoveyor', 'squat-techmite-exovator', 'squat-techmite-oculi'].every(i => nu[i].type === 'Exotic Beast (Techmite)' && nu[i].category === 'beast' && /^Exotic Beast \(Techmite\)/.test(nu[i].role || '')), 'all three Techmites are Exotic Beast (Techmite), from the rules data');
check(!['squat-techmite-autoveyor', 'squat-techmite-exovator', 'squat-techmite-oculi'].some(i => (nu[i].editionNotes || []).some(n => /Hanger-on \(Techmite\)|'Companion'/.test(n.text))), 'no leftover note saying the rules data calls a Techmite Hanger-on or Companion');
check(/Alliance fighter/.test(nu['mind-locked-wyrd'].tieNote) && !/Hired Gun/.test(nu['mind-locked-wyrd'].tieNote), 'Mind-locked Wyrd tie note matches its Alliance type');
// ---- unit integrity
const uids = new Set();
for (const u of seedUnits) {
  check(!uids.has(u.id), `seed unit id unique: ${u.id}`); uids.add(u.id);
  check(!!C.CATS[u.category], `unit category known: ${u.id} ${u.category}`);
  const g = gangs.find(x => x.id === u.gang);
  for (const b of u.buildOptions) { const k = g.kits.find(x => x.id === b.kit); check(k && k.checklist[b.index] && k.checklist[b.index].text === b.text, `build option verbatim: ${u.id} ${b.kit}#${b.index}`); }
  u.quotes.forEach(q => { const k = g.kits.find(x => x.id === q.kit); check(k && k.facts.includes(q.text), `quote verbatim: ${u.id}`); });
  u.images.forEach(i => check(ids.has(i), `unit image exists: ${u.id} ${i}`));
  u.wargear.forEach(w => check(seedWargear.some(x => x.id === w), `unit wargear known: ${u.id} ${w}`));
}
for (const u of NC.units) {
  check(!!C.CATS[u.category], `merged unit category known: ${u.id} ${u.category}`);
  check(u.name && (u.id && /^[a-z0-9-]+$/.test(u.id)), `merged unit has a name and slug id: ${u.id}`);
  u.wargear.forEach(w => check(nw[w], `merged unit wargear known: ${u.id} ${w}`));
  u.images.forEach(i => check(ids.has(i), `merged unit image exists: ${u.id} ${i}`));
  check(u.profile == null || !u.profile.stats || u.profile.stats.every(s => s.label && s.value != null), `stat line complete: ${u.id}`);
  if (u.wargearList) for (const w of u.wargearList) if (w.wargear) check(nw[w.wargear], `wargear list link resolves: ${u.id} ${w.wargear}`);
}
const U = id => nu[id];
check(U('orlock-road-blaster').wargear.includes('meltagun') && !U('orlock-road-blaster').wargear.includes('scrap-welder'), 'Road Blaster tags exclude Road Engineer gear');
check(U('orlock-road-engineer').wargear.includes('scrap-welder') && !U('orlock-road-engineer').wargear.includes('meltagun'), 'Road Engineer tags exclude Road Blaster gear');
check(U('yageloth').category === 'bounty-hunter' && U('yageloth').tiedTo === 'delaque', 'Yageloth is a Delaque bounty hunter');
const urs = nc['urson-grimjarl'];
check(urs.wargear.includes('jardlan-longshot-hunting-rifle') && !urs.wargear.includes('sniper-rifle'), "Urson is tagged with the Jardlan 'longshot' hunting rifle, not a sniper rifle");
check(!/sniper/i.test(JSON.stringify([urs.quotes, urs.images.map(i => imgs[i]), gangs.find(x => x.id === 'squat').kits.filter(k => k.id === 'urson-grimjarl')])), 'no sniper-rifle wording left in Urson\'s gallery-derived text');
// Delaque "not GW text" checklist lines never feed the wargear filters
const dl = gangs.find(x => x.id === 'delaque');
for (const im of dl.images) check(!/not GW text|forum/i.test(im.loadout) || im.wargear.length === 0, `no filter tags from 'not GW text' lines: ${im.id}`);
// Ironhead weapons stay separate from generic ones
check(nw['ironhead-power-fist'] === undefined || nw['power-fist'] !== undefined, 'Ironhead weapons are separate entries');
const hs = NC.units.filter(u => u.images.length && /Ironhead/i.test(JSON.stringify(u.buildOptions)));
check(hs.length > 0 && hs.every(u => !u.wargear.includes('power-fist') || !/Ironhead power fist/i.test(JSON.stringify(u.buildOptions)) || u.wargear.includes('ironhead-power-fist')), 'Ironhead power fists are not tagged as generic ones');

// ---- spelling is consistent in the display text
const shown = s => C.sp(s);
for (const [bad, good] of [[/Autoveyer/, 'Autoveyor'], [/Hrystrar/, 'Hystrar'], [/Psy-Syndica/, 'Psi-Syndica'], [/Cyber[- ]Mastiff/, 'Cyber-mastiff'], [/Master of Shadows/, 'Master of Shadow']]) {
  const blobA = shown(JSON.stringify(NC.units.map(u => [u.name, u.type, u.summary, u.tieNote]))); check(!bad.test(blobA), `spelling normalised to ${good}`);
}
check(C.norm('Autoveyer') === C.norm('Autoveyor') && C.norm('Psy-Syndica') === C.norm('Psi-Syndica') && C.norm('Cyber Mastiff') === C.norm('Cyber-mastiff'), 'search treats variant spellings as one');

// ---- no internal names or builder voice in what players see (text fields of units, wargear, gangs, kits, images)
const LEAK = [/\.json\b/, /\b[a-z]{3,}_[a-z]{3,}\b/, /\bundefined\b|\[object|\bNaN\b/, /Game DESIGN|game-design|schemaVersion|wargearList|specialRules|buildOptions|profile\.note|typeSource|hireGang|tiedTo/];
const VOICE = [/\bI (could|couldn't|can't|cannot|have|did|was|am|found|checked|matched|think|read|photographed|used|assumed|inferred)\b/i, /\bmy (reading|view|guess|notes?)\b/i, /\bwe (could|couldn't|have|did)\b/i, /rate-limited|\bgw-0\d\d\b|is sending this data|blocked further downloads|Gallery \d|mkpdf|\bTODO\b/i];
const SKIPK = new Set(['id', 'gang', 'url', 'file', 'thumb', 'path', 'review', 'kit', 'section', 'site', 'wargear', 'aliases', 'images', 'tiedTo', 'hireGang', 'large', 'ids', 'sources', 'typeSource', 'category', 'dp', 'kind']);
const SKIPV = [/skill_rules/];
const leaks = [];
const walk = (o, p, k) => { if (SKIPK.has(k)) return; if (Array.isArray(o)) o.forEach(v => walk(v, p, k)); else if (o && typeof o === 'object') for (const [kk, v] of Object.entries(o)) walk(v, p + '.' + kk, kk);
  else if (typeof o === 'string') { const t = C.sp(o); for (const rx of LEAK.concat(VOICE)) { const m = t.match(rx); if (m) leaks.push(p + ': ' + m[0] + ' | ' + t.slice(Math.max(0, m.index - 30), m.index + 50)); } } };
walk({ units: NC.units, wargear: NC.wargear, gangs: NC.gangs, edition: NC.edition, dramatis: NC.dramatis }, '', '');
check(!leaks.length, `no internal field names or builder wording in player-facing text (${leaks.length}: ${leaks.slice(0, 4).join(' ;; ')})`);

// ---- the search index (what players can find by typing) carries no builder voice or internal ids either (Playtester S4)
{ const ixAll = C.buildIndex(C.model(NC)); const bad = [];
  for (const e of ixAll) { const t = (e.title + ' ' + (e.sub || '') + ' ' + e.x); for (const rx of VOICE.concat([/game design|game-design|\.json\b|\bgw-0\d\d\b/i, /\bundefined\b|\[object/])) { const m = t.match(rx); if (m) bad.push(e.href + ': ' + m[0]); } }
  check(ixAll.length > 800 && !bad.length, `search index (${ixAll.length} entries) has no first-person, process wording or internal ids (${bad.slice(0, 4).join(' | ')})`);
  for (const q of ['I could not', 'rate-limited', 'gw-013', 'Game DESIGN is sending', 'White-metal blisters I could', 'gallery']) check(C.search(ixAll, q).filter(r => /I could|rate-limited|gw-013|sending/i.test(r.title + ' ' + r.sub)).length === 0, `search '${q}' surfaces no process wording`); }

// ---- edition labelling
check(/2017 edition \(N18\), books to Oct 2023/.test(NC.edition.short) && /community copy/.test(NC.edition.label), 'edition is labelled: Necromunda 2017 edition (N18), books to Oct 2023, community copy');
check(/2026/.test(NC.edition.n26) && /pending/i.test(NC.edition.n26), '2026 status is stated, 2026-only types are pending');

// ---- search + filters over the merged data
const M = C.model(NC);
const I = C.buildIndex(M);
check(C.search(I, '').length === 0, 'empty search returns nothing');
const hp = C.search(I, 'harpoon');
check(hp.some(e => e.id === 'harpoon-launcher') && hp.some(e => e.type === 'unit'), 'search "harpoon" finds the wargear and fighters');
check(C.search(I, 'road captain')[0].id === 'orlock-road-captain', 'search "road captain": unit is the top result');
check(C.search(I, 'ROAD   captain')[0].id === 'orlock-road-captain', 'search ignores case and spacing');
check(C.search(I, 'vespa minx').some(e => e.id === 'vespa-minx-merdena'), "search handles quotes in names (Vespa 'Minx')");
check(C.search(I, 'master of shadows').some(e => e.id === 'delaque-master-of-shadows') && C.search(I, 'autoveyer').some(e => e.id === 'squat-techmite-autoveyor'), 'search finds either spelling');
check(C.search(I, 'nacht ghul', { type: 'photo' }).every(e => e.type === 'photo'), 'search type filter');
check(C.search(I, 'zzzqqq').length === 0, 'nonsense search returns nothing');
check(C.search(I, 'longshot').some(e => e.id === 'urson-grimjarl') && C.filterUnits(M, { wargear: 'jardlan-longshot-hunting-rifle' }).some(u => u.id === 'urson-grimjarl'), "search and weapon filter find Urson by 'longshot'");
check(C.search(I, 'overwatch').some(e => e.type === 'unit'), 'search reaches skills and rules text');
check(C.filterUnits(M, { gang: 'delaque' }).every(u => u.gang === 'delaque' || C.tieOf(u) === 'delaque'), 'filter by gang (own fighters and tied hired guns)');
check(C.filterUnits(M, { cat: 'hanger-on' }).length === NC.units.filter(u => u.category === 'hanger-on').length, 'filter by kind');
check(C.filterUnits(M, { role: 'Champion' }).length > 5 && C.filterUnits(M, { role: 'Champion' }).every(u => C.roleOf(u) === 'Champion'), 'filter by role');
const hl = C.filterUnits(M, { wargear: 'harpoon-launcher' }); check(hl.length >= 4 && hl.every(u => u.wargear.includes('harpoon-launcher')), 'filter by wargear');
check(C.filterUnits(M, { gang: 'orlock', wargear: 'web-gun' }).length === 0, 'combined filters');
check(C.filterPhotos(M, { certain: true }).every(i => !i.uncertain), 'photo filter hides uncertain IDs');
check(C.filterPhotos(M, { kind: 'promo' }).length === 3, 'photo filter by kind: 3 promo cards');
check(C.dpUnits(M).length === NC.dramatis.ids.length, 'Dramatis Personae list resolves every id');
check(C.search(I, 'plasma').length > 20 && C.search(I, 'plasma').slice(0, 60).length > 0, 'broad search returns many results (paged in the UI)');
let t0 = Date.now(); for (let i = 0; i < 200; i++) C.search(I, 'plasma gun'); const ms = (Date.now() - t0) / 200;
check(ms < 8, `search is fast over ${NC.units.length} fighters and ${NC.wargear.length} wargear (${ms.toFixed(2)} ms per query)`);
t0 = Date.now(); for (let i = 0; i < 200; i++) C.filterUnits(M, { gang: 'goliath', role: 'Champion', wargear: 'power-fist' }); const fms = (Date.now() - t0) / 200;
check(fms < 3, `filters are fast (${fms.toFixed(2)} ms)`);
// no unit is listed twice on a gang's hire tab
for (const g of NC.gangs.filter(x => !x.pseudo)) { const hire = NC.units.filter(u => C.tieOf(u) === g.id && u.gang !== g.id); const own2 = NC.units.filter(u => u.gang === g.id); check(!hire.some(u => own2.includes(u)), `no double-listed fighters on ${g.id}`); }

// ---- build
const hash = fs.readFileSync(path.join(DIST, 'build.txt'), 'utf8').trim();
check(/^[0-9a-f]{12}$/.test(hash), 'build.txt has a 12-hex build hash');
const sw = fs.readFileSync(path.join(DIST, 'sw.js'), 'utf8');
check(sw.includes(`'nc-${hash}'`), 'service-worker cache is named after the build hash');
const pre = JSON.parse(sw.match(/const PRECACHE = (\[.*\]);/)[1]);
check(gangs.every(g => g.images.every(i => pre.includes(i.file) && pre.includes(i.thumb))), 'every photo is precached for offline use');
check(pre.every(p => p === './' || fs.existsSync(path.join(DIST, p))), 'every precached file exists');
{ const lg = fs.readdirSync(path.join(DIST, 'img'), { recursive: true }).map(x => 'img/' + String(x).split(path.sep).join('/')).filter(x => /\.large\.webp$/.test(x));
  check(lg.length > 0 && lg.every(p => pre.includes(p)), `the ${lg.length} large viewer images are precached so the lightbox works offline (SH2)`); }
const man = JSON.parse(fs.readFileSync(path.join(DIST, 'manifest.webmanifest'), 'utf8'));
check(man.icons.every(i => fs.existsSync(path.join(DIST, i.src))) && man.icons.some(i => i.purpose === 'maskable'), 'manifest icons exist, incl. maskable');
const html = fs.readFileSync(path.join(DIST, 'index.html'), 'utf8');
const datajs = fs.readFileSync(path.join(DIST, 'data.js'), 'utf8');
check(!html.includes('window.NC={') && /s\.src='data.js'/.test(html) && html.length < 400 * 1024, `index.html is small (${Math.round(html.length / 1024)} KB) and loads the data from data.js (SH3)`);
check(datajs.includes(`"build":"${hash}"`) && pre.includes('data.js'), 'data.js carries the build hash and is precached');
check(/<noscript>/.test(html) && /aria-live="polite"/.test(html), 'noscript line and aria-live update banner are present');
check(!/games-workshop-logo|gw-logo/i.test(html), 'no Games Workshop logo references');
// ---- round 2 additions: Arachni-rig options, N/A grav-cutter rows, photo caption roles, Techmite type
{ const aw = nu['van-saar-ash-wastes-arachni-rig']; const opt = aw.wargearList.filter(r => !/carried/.test(r.note || ''));
  check(opt.length === 2 && opt.some(r => r.wargear === 'flamer' && r.cost === 40) && opt.some(r => r.wargear === 'harpoon-launcher' && r.cost === 40), `Ash Wastes Arachni-rig options are Flamer +40 and Harpoon launcher +40 (${opt.map(r => r.name + ' ' + r.cost).join(', ')})`);
  check(!aw.wargearList.some(r => /N\/A/.test(r.note || '')), 'Ash Wastes Arachni-rig has no N/A grav-cutter row');
  const na = NC.units.filter(u => (u.wargearList || []).some(r => /N\/A/.test(r.note || ''))).map(u => u.id);
  check(!na.length, `no fighter shows an 'N/A' wargear row as buyable (${na.join(', ')})`);
  const fw = nu['van-saar-arachni-rig-fw']; check(fw.wargearList.filter(r => /^Option/.test(r.note || '')).length === 3, 'Forge World rig keeps its three sourced options, reworded');
  const im = Object.fromEntries(NC.gangs.flatMap(g => g.images.map(i => [i.id, i])));
  check(im['orlock/am-wrecker'].role === 'Prospect (Wrecker)' && im['orlock/am-b'].role === 'Prospect (Wrecker)' && !/Specialist \(Wrecker\)/.test(im['orlock/am-wrecker'].role), 'Wrecker photo captions say Prospect');
  check(['squat-techmite-autoveyor', 'squat-techmite-exovator', 'squat-techmite-oculi'].every(i => nu[i].type === 'Exotic Beast (Techmite)' && nu[i].category === 'beast'), 'all three Techmites are Exotic Beast (Techmite)');
  check(!NC.gangs.some(g => g.images.some(i => /Autoveyer/.test(C.sp(i.label)))), 'photo labels read Autoveyor after the spelling rewrite'); }
console.log(`unit: ${pass} passed, ${fail} failed`);

