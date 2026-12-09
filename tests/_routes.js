// Every route the app has, built from the merged data (build-cache/nc.json, written by tools/build.py), so new data is tested automatically.
const fs = require('fs'), path = require('path');
const NC = JSON.parse(fs.readFileSync(path.resolve(__dirname, '../build-cache/nc.json'), 'utf8'));
const gangs = NC.gangs, units = NC.units, wargear = NC.wargear;
const real = gangs.filter(g => !g.pseudo);
const core = ['#/', '#/gangs', '#/units', '#/units?gang=delaque', '#/units?cat=hanger-on', '#/units?role=Champion', '#/units?wargear=harpoon-launcher', '#/wargear', '#/wargear?q=plasma', '#/hired-guns', '#/bounty-hunters', '#/dramatis-personae',
  '#/photos', '#/photos?gang=squat&kind=model', '#/search', '#/search?q=plasma', '#/search?q=web&type=wargear', '#/about', '#/nope', '#/unit/%', '#/units?gang=nonexistent'];
const gangR = real.flatMap(g => ['fighters', 'hire', 'kits', 'sources'].map(t => `#/gang/${g.id}?tab=${t}`));
const kitR = gangs.flatMap(g => g.kits.map(k => `#/gang/${g.id}/kit/${k.id}`));
const unitR = units.map(u => `#/unit/${u.id}`);
const wargearR = wargear.map(w => `#/wargear/${w.id}`);
const photoR = gangs.flatMap(g => g.images.map(i => `#/photo/${i.id}`));
module.exports = { core, gangR, kitR, unitR, wargearR, photoR, gangs, real, units, wargear, NC, all: [...core, ...gangR, ...kitR, ...unitR, ...wargearR, ...photoR] };
