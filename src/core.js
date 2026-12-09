/* Necromunda Companion: pure data helpers (no DOM). Shared by the app and by tests/unit.js under Node. */
(function (root) {
  'use strict';
  // One set of labels, used everywhere. They follow the 2017-2023 books and Game DESIGN's data (docs/status.md).
  const CATS = {
    'gang': 'Gang fighters', 'beast': 'Exotic Beasts', 'brute': 'Brutes', 'vehicle': 'Vehicles', 'mount': 'Mounts', 'unclassified': 'Type pending',
    'hired-gun': 'Hired Guns', 'bounty-hunter': 'Bounty Hunters', 'hanger-on': 'Hangers-on', 'house-agent': 'House Agents',
    'named': 'Named characters', 'dramatis-personae': 'Dramatis Personae'
  };
  const CAT_ONE = {
    'gang': 'Gang fighter', 'beast': 'Exotic Beast', 'brute': 'Brute', 'vehicle': 'Vehicle', 'mount': 'Mount', 'unclassified': 'Type pending',
    'hired-gun': 'Hired Gun', 'bounty-hunter': 'Bounty Hunter', 'hanger-on': 'Hanger-on', 'house-agent': 'House Agent',
    'named': 'Named character', 'dramatis-personae': 'Dramatis Persona'
  };
  const KINDS = { model: 'Miniature', group: 'Group shot', box: 'Box', parts: 'Parts / frames', art: 'Artwork', promo: 'Promo card' };
  const KIT_CATS = { 'gang-kit': 'Gang kits', 'upgrades': 'Weapons & upgrades', 'starter': 'Starter sets', 'legacy': 'Legacy metal',
    'hired-gun': 'Hired Gun kits', 'bounty-hunter': 'Bounty Hunter kits', 'hanger-on': 'Hanger-on kits', 'house-agent': 'House Agent kits', 'named-character': 'Named character kits' };
  const PSEUDO = ['hired-guns', 'bounty-hunters'];

  // Spelling: one display form, and search that finds every variant the sources use.
  const SPELL = [[/Autoveyer/g, 'Autoveyor'], [/Hrystrar/g, 'Hystrar'], [/Psy-Syndica/g, 'Psi-Syndica'], [/Cyber[- ]Mastiff/g, 'Cyber-mastiff'], [/Master of Shadows/g, 'Master of Shadow'], [/see weapons\.json\/wargear\.json notes\.?/g, 'see the wargear notes.'], [/\b(\w+)\.json\b/g, 'the $1 list'], [/skill_rules/g, 'the skill rules'], [/(^|[.;]\s+|\s)Limit: (?=\d)/g, '$1Gang limit: '], [/off-worldcreatures/g, 'off-world creatures'], [/expertisein/g, 'expertise in'], [/tradeinxenos/g, 'trade in xenos'], [/manywonderful/g, 'many wonderful'], [/alsonot/g, 'also not'], [/featurein/g, 'feature in'], [/House toset/g, 'House to set'], [/thefightingpits/g, 'the fighting pits'], [/thevariousfelids/g, 'the various felids'], [/thebigcats/g, 'the big cats'], [/arerare/g, 'are rare'], [/meanfeat/g, 'mean feat'], [/sothey/g, 'so they'], [/HouseEscher/g, 'House Escher'], [/amating/g, 'a mating'], [/(?<!\.)\.\.(?!\.)/g, '.'], [/(\S) \.(?=\s|$)/g, '$1.'], [/\b(Escher|Van Saar|Orlock|Goliath|Delaque|Cawdor) Only\b/g, '$1 only'], [/(^|\s)_+(?=\S)/g, '$1'], [/\s_+(?=\s|$)/g, ''], [/(\S)_+(?=\s|$)/g, '$1']];
  const sp = s => { s = String(s == null ? '' : s); for (const [a, b] of SPELL) s = s.replace(a, b); return s; };
  const norm = s => String(s == null ? '' : s).normalize('NFKD').replace(/[\u0300-\u036f]/g, '').toLowerCase()
    .replace(/autoveyer/g, 'autoveyor').replace(/hrystrar/g, 'hystrar').replace(/psy[- ]?syndica/g, 'psi syndica').replace(/cyber[- ]?mastiff/g, 'cyber mastiff')
    .replace(/master of shadows/g, 'master of shadow').replace(/felsurn/g, 'felsturn').replace(/[’'`]/g, '').replace(/[^a-z0-9]+/g, ' ').trim();
  const tokens = q => norm(q).split(' ').filter(Boolean);

  const tieOf = u => u.tiedTo || u.hireGang || null;
  const isGeneral = u => !tieOf(u) && (!!u.general || PSEUDO.includes(u.gang));
  // role used by the Role filter: first word(s) of Game DESIGN's/gallery type
  const roleOf = u => { const r = (u.type || u.role || '').split(/[;(]/)[0].trim(); return r || ''; };

  function model(NC) {
    const gangs = {}, images = {}, kits = {}, units = {}, wargear = {};
    NC.gangs.forEach(g => {
      gangs[g.id] = g;
      g.kits.forEach(k => { kits[g.id + '/' + k.id] = k; });
      g.images.forEach(i => { images[i.id] = i; });
    });
    NC.units.forEach(u => { units[u.id] = u; });
    NC.wargear.forEach(w => { wargear[w.id] = w; });
    const dpIds = (NC.dramatis && NC.dramatis.ids) || [];
    const used = {}; NC.units.forEach(u => u.wargear.forEach(w => { used[w] = (used[w] || 0) + 1; }));
    const realGangs = NC.gangs.filter(g => !PSEUDO.includes(g.id));
    return { gangs, images, kits, units, wargear, gangList: NC.gangs, realGangs, unitList: NC.units, wargearList: NC.wargear, dpIds, used,
      dp: NC.dramatis || { ids: [] }, edition: NC.edition || {}, aliases: NC.searchAliases || {} };
  }

  const clip = (a, n) => { const seen = new Set(), out = []; for (const x of a) { if (x && !seen.has(x)) { seen.add(x); out.push(x); if (out.length >= n) break; } } return out; };
  function buildIndex(M) {
    const out = [];
    M.unitList.forEach(u => {
      const g = M.gangs[u.gang];
      const text = [u.name, u.type, u.role, CAT_ONE[u.category], g && g.name, u.tieNote, u.wargear.map(w => M.wargear[w] ? M.wargear[w].name : w).join(' '),
        u.buildOptions.map(b => b.text + ' ' + b.kitTitle).join(' '), u.quotes.map(q => q.text).join(' '),
        clip((u.wargearList || []).map(w => w.name), 80).join(' '), (u.specialRules || []).map(r => r.name).join(' '), (u.skills || []).map(r => r.name).join(' '), ((M.aliases.units || {})[u.id] || []).join(' '), u.dp ? 'Dramatis Personae Dramatis Persona' : ''].join(' ');
      out.push({ type: 'unit', id: u.id, gang: u.gang, title: sp(u.name), sub: [CAT_ONE[u.category], isGeneral(u) ? 'Any gang' : g && g.name].filter(Boolean).join(' · '),
        href: '#/unit/' + u.id, thumb: u.images[0] ? (M.images[u.images[0]] || {}).thumb : null, t: norm(u.name), x: norm(text) });
    });
    M.gangList.forEach(g => {
      out.push({ type: 'gang', id: g.id, gang: g.id, title: g.name, sub: 'Gang', href: '#/gang/' + g.id,
        thumb: g.heroImage ? M.images[g.heroImage].thumb : null, t: norm(g.name), x: norm(g.name + ' ' + ((g.source || {}).title || '') + ' ' + ((M.aliases.gangs || {})[g.id] || []).join(' ')) });
      g.kits.forEach(k => {
        out.push({ type: 'kit', id: g.id + '/' + k.id, gang: g.id, title: sp(k.title), sub: 'Kit · ' + g.name, href: '#/gang/' + g.id + '/kit/' + k.id,
          thumb: k.images[0] ? M.images[k.images[0]].thumb : null, t: norm(k.title), x: norm([k.title, k.boxName, k.facts, k.checklist.map(c => c.text).join(' ')].join(' ')) });
      });
      g.images.forEach(i => {
        out.push({ type: 'photo', id: i.id, gang: g.id, title: sp(i.label), sub: [i.role, g.name].filter(Boolean).join(' · '), href: '#/photo/' + i.id,
          thumb: i.thumb, t: norm(i.label), x: norm([i.label, i.role, i.loadout, i.note].join(' ')) });
      });
    });
    M.wargearList.forEach(w => {
      const n = M.used[w.id] || 0;
      out.push({ type: 'wargear', id: w.id, gang: null, title: sp(w.name), sub: 'Wargear' + (w.cost != null ? ' · ' + w.cost + ' credits' : '') + ' · on ' + n + ' fighter' + (n === 1 ? '' : 's'), href: '#/wargear/' + w.id,
        thumb: null, t: norm(w.name), x: norm([w.name].concat(w.aliases || []).join(' ')) });
    });
    return out;
  }

  const TYPE_RANK = { unit: 0, gang: 1, wargear: 2, kit: 3, photo: 4 };
  // Words that name a kind of result: 'wargear' finds wargear, 'fighters' finds fighters, and so on.
  const TYPE_WORDS = { wargear: 'wargear', weapon: 'wargear', weapons: 'wargear', fighter: 'unit', fighters: 'unit', unit: 'unit', units: 'unit', gang: 'gang', gangs: 'gang', kit: 'kit', kits: 'kit', photo: 'photo', photos: 'photo' };
  function search(index, q, opts) {
    opts = opts || {};
    const ts = tokens(q);
    if (!ts.length) return [];
    const res = [];
    for (const e of index) {
      if (opts.type && e.type !== opts.type) continue;
      if (opts.gang && e.gang !== opts.gang) continue;
      let ok = true, score = 0;
      for (const t of ts) {
        const inTitle = e.t.indexOf(t);
        const wordStart = inTitle === 0 || e.t[inTitle - 1] === ' ';
        const wholeWord = inTitle >= 0 && wordStart && (inTitle + t.length === e.t.length || e.t[inTitle + t.length] === ' ');
        if (inTitle >= 0) { score += wholeWord ? 10 : wordStart ? 6 : 3; continue; }
        // A word that names a kind of result ('wargear', 'fighters') only counts when the query has another word too:
        // on its own it would list every entry of that kind (N5).
        if (TYPE_WORDS[t] === e.type && ts.length > 1) { score += 1; continue; }
        if (e.x.indexOf(t) >= 0) { score += 1; continue; }
        ok = false; break;
      }
      if (!ok) continue;
      if (e.t === ts.join(' ')) score += 20;
      else if ((' ' + e.t + ' ').includes(' ' + ts.join(' ') + ' ')) score += 4;
      if (e.t === ts.join(' ')) score += 8; else if (ts.length && e.t.startsWith(ts[0] + ' ')) score += 4;
      // A gang's own page ranks above entries that merely mention the gang.
      if (e.type === 'gang' && e.t.replace(/^house /, '') === ts.join(' ')) score += 12;
      res.push({ e, score });
    }
    res.sort((a, b) => b.score - a.score || TYPE_RANK[a.e.type] - TYPE_RANK[b.e.type] || a.e.title.localeCompare(b.e.title));
    return res.map(r => r.e);
  }

  // Cached per-unit search text for the Fighters list.
  const _ux = new WeakMap();
  const unitText = u => { let x = _ux.get(u); if (x === undefined) { x = norm([u.name, u.type, u.role, CAT_ONE[u.category], u.tieNote, u.wargear.join(' '), u.buildOptions.map(b => b.text).join(' '),
    clip((u.wargearList || []).map(w => w.name), 80).join(' '), (u.specialRules || []).map(r => r.name).join(' ')].join(' ')); _ux.set(u, x); } return x; };
  function filterUnits(M, f) {
    f = f || {};
    const ts = tokens(f.q || '');
    return M.unitList.filter(u => {
      if (u.category === 'dramatis-personae' && f.cat !== 'dramatis-personae' && !f.dp) { /* DP-only entries are listed with everyone else too */ }
      if (f.gang && u.gang !== f.gang && !(f.tied && tieOf(u) === f.gang)) return false;
      if (f.cat && u.category !== f.cat) return false;
      if (f.role && roleOf(u) !== f.role) return false;
      if (f.wargear && !u.wargear.includes(f.wargear)) return false;
      if (ts.length) { const x = unitText(u); if (!ts.every(t => x.includes(t))) return false; }
      return true;
    });
  }

  function filterPhotos(M, f) {
    f = f || {};
    const ts = tokens(f.q || '');
    const all = [].concat.apply([], M.gangList.map(g => g.images));
    return all.filter(i => {
      if (f.gang && i.gang !== f.gang) return false;
      if (f.kind && i.kind !== f.kind) return false;
      if (f.wargear && !(i.wargear || []).includes(f.wargear)) return false;
      if (f.certain && i.uncertain) return false;
      if (ts.length) { const x = norm([i.label, i.role, i.loadout, i.note].join(' ')); if (!ts.every(t => x.includes(t))) return false; }
      return true;
    });
  }

  const unitsFor = (M, cat) => M.unitList.filter(u => u.category === cat);
  const dpUnits = M => M.dpIds.map(id => M.units[id]).filter(Boolean);
  function groupBy(list, key) {
    const m = new Map();
    list.forEach(x => { const k = typeof key === 'function' ? key(x) : x[key]; if (!m.has(k)) m.set(k, []); m.get(k).push(x); });
    return m;
  }
  // Fields that Game DESIGN supplies; null/empty = pending.
  const PENDING_FIELDS = [['summary', 'What they do'], ['profile', 'Profile'], ['wargearList', 'Full wargear list and costs'], ['skills', 'Skills'],
    ['specialRules', 'Special rules'], ['cost', 'Recruitment cost'], ['background', 'Background']];
  const isEmpty = v => v == null || (Array.isArray(v) && !v.length) || (typeof v === 'object' && !Array.isArray(v) && v.stats && !v.stats.length && !v.note);
  const pendingOf = u => PENDING_FIELDS.filter(([k]) => isEmpty(u[k]));
  // Wargear list rows: split the note into hiring group / list section / extra remarks (text only, nothing reworded).
  function rowParts(w) {
    const parts = (w.note || '').split(' · '); let hire = null;
    if (/^cost when hired by /i.test(parts[0])) hire = parts.shift().replace(/^cost when hired by /i, '');
    const section = parts.length ? parts.shift() : '';
    return { hire, section, rest: parts, name: (w.name || '').replace(/^-\s+/, ''), sub: /^-\s+/.test(w.name || '') };
  }
  // Uncertainty flags: any note mentioning a flag or a mismatch Game DESIGN raised.
  const FLAG_RX = /flagged uncertain|uncertain|differ|looks like a transcription|not fully matched|no matching armoury|no armoury profile|variable, petition/i;
  const flagsOf = u => {
    const out = []; const n = u.profile && u.profile.note; if (n) n.split(/(?<=\.)\s+/).forEach(s => { if (FLAG_RX.test(s)) out.push(s); });
    if (u.cost && typeof u.cost === 'object' && u.cost.note && /uncertain|As printed/i.test(u.cost.note)) out.push('Cost: ' + u.cost.note);
    return out;
  };

  const api = { CATS, CAT_ONE, KINDS, KIT_CATS, PSEUDO, norm, sp, tokens, model, buildIndex, search, filterUnits, filterPhotos, unitsFor, dpUnits, groupBy,
    PENDING_FIELDS, pendingOf, tieOf, isGeneral, roleOf, rowParts, flagsOf };
  if (typeof module !== 'undefined' && module.exports) module.exports = api; else root.NCCore = api;
})(typeof window !== 'undefined' ? window : globalThis);
