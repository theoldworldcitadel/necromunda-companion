/* Necromunda Companion: UI. Data is window.NC (built by tools/build.py from data/). */
(function () {
  'use strict';
  if (!window.NC) { window.NCReady = function () { window.NCReady = null; start(); }; return; }
  start();
  function start() {
  const C = window.NCCore, NC = window.NC, M = C.model(NC), ED = M.edition || {};
  const INDEX = C.buildIndex(M);
  const $ = (s, el) => (el || document).querySelector(s);
  const $$ = (s, el) => Array.from((el || document).querySelectorAll(s));
  // h(): HTML-escape, and show one spelling for the names the sources spell two ways (core.js SPELL).
  const h = s => C.sp(String(s == null ? '' : s)).replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
  const raw = s => String(s == null ? '' : s).replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
  const main = $('#main');
  const say = msg => { const l = $('#live'); l.textContent = ''; setTimeout(() => { l.textContent = msg; }, 30); };
  const plural = (n, one, many) => n + ' ' + (n === 1 ? one : (many || one + 's'));
  const gname = id => (M.gangs[id] ? M.gangs[id].name : id);
  const HIRE_CATS = ['hired-gun', 'bounty-hunter', 'hanger-on', 'house-agent', 'dramatis-personae'];
  const REAL = M.realGangs;
  const ICON = {
    home: '<path d="M3 11 12 3l9 8v10h-6v-6H9v6H3z" fill="none" stroke="currentColor" stroke-width="2.2"/>',
    gangs: '<path d="M12 2 21 7v10l-9 5-9-5V7z" fill="none" stroke="currentColor" stroke-width="2.2"/><path d="M12 7v10M8 10h8" stroke="currentColor" stroke-width="2.2"/>',
    units: '<circle cx="12" cy="7" r="4" fill="none" stroke="currentColor" stroke-width="2.2"/><path d="M4 21c1-5 4-7 8-7s7 2 8 7" fill="none" stroke="currentColor" stroke-width="2.2"/>',
    hire: '<path d="M4 20 20 4M14 4h6v6M4 14v6h6" fill="none" stroke="currentColor" stroke-width="2.2"/>',
    wargear: '<circle cx="12" cy="12" r="7" fill="none" stroke="currentColor" stroke-width="2.2"/><path d="M12 2v6M12 16v6M2 12h6M16 12h6" stroke="currentColor" stroke-width="2.2"/>',
    kit: '<path d="M3 7l9-4 9 4v10l-9 4-9-4z M3 7l9 4 9-4M12 11v10" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linejoin="round"/>',
    photos: '<rect x="3" y="5" width="18" height="14" fill="none" stroke="currentColor" stroke-width="2.2"/><path d="m3 16 5-5 4 4 3-3 6 6" fill="none" stroke="currentColor" stroke-width="2.2"/>'
  };
  const svg = k => `<svg viewBox="0 0 24 24" aria-hidden="true" focusable="false">${ICON[k]}</svg>`;
  const safeDec = s => { try { return decodeURIComponent(s); } catch (e) { return null; } };

  /* ---------- navigation ---------- */
  const TABS = [['#/', 'Home', 'home', ['', 'about']], ['#/gangs', 'Gangs', 'gangs', ['gangs', 'gang']], ['#/units', 'Fighters', 'units', ['units', 'unit', 'wargear']],
    ['#/hired-guns', 'For hire', 'hire', ['hired-guns', 'bounty-hunters', 'dramatis-personae']], ['#/photos', 'Photos', 'photos', ['photos', 'photo']]];
  $('#tabnav').innerHTML = TABS.map(([href, label, ic]) => `<li><a href="${href}" data-sec="${ic}">${svg(ic)}<span>${label}</span></a></li>`).join('');
  const SIDE = [['#/', 'Home'], ['#/search', 'Search'], ['', 'Gangs'], ['#/gangs', 'All gangs']]
    .concat(REAL.map(g => ['#/gang/' + g.id, g.name, 'sub']))
    .concat([['', 'Fighters'], ['#/units', 'Fighters & units'], ['#/units?cat=gang', 'Gang fighters', 'sub'], ['#/units?cat=beast', 'Exotic Beasts', 'sub'], ['#/units?cat=hanger-on', 'Hangers-on', 'sub'], ['#/wargear', 'Wargear'],
      ['', 'For hire'], ['#/hired-guns', 'Hired Guns'], ['#/bounty-hunters', 'Bounty Hunters'], ['#/dramatis-personae', 'Dramatis Personae'],
      ['', 'Archive'], ['#/photos', 'Photo archive'], ['#/about', 'Sources & edition']]);
  $('#sidenav').innerHTML = SIDE.map(([href, label, cls]) => href ? `<li><a href="${href}"${cls ? ` class="${cls}"` : ''}>${h(label)}</a></li>` : `<li class="navhead" aria-hidden="true">${h(label)}</li>`).join('');

  function parse() {
    const rawh = location.hash.replace(/^#\/?/, '');
    const [path, qs] = rawh.split('?');
    const parts = path.split('/').filter(Boolean).map(safeDec);
    const q = {}; try { new URLSearchParams(qs || '').forEach((v, k) => { q[k] = v; }); } catch (e) { /* ignore bad query */ }
    return { parts, q, raw: '#/' + rawh, bad: parts.includes(null) };
  }
  function markNav(r) {
    const sec = r.parts[0] || '';
    $$('#tabnav a').forEach((a, i) => { if (TABS[i][3].includes(sec)) a.setAttribute('aria-current', 'page'); else a.removeAttribute('aria-current'); });
    const cur = location.hash || '#/';
    let best = null;
    $$('#sidenav a').forEach(a => { a.removeAttribute('aria-current'); const href = a.getAttribute('href'); if (cur === href || (href !== '#/' && cur.split('?')[0] === href)) best = best || a; });
    if (!best) $$('#sidenav a').forEach(a => { const href = a.getAttribute('href'); if (!best && href !== '#/' && cur.startsWith(href.split('?')[0])) best = a; });
    if (!best && (cur === '#/' || cur === '#' || cur === '')) best = $('#sidenav a[href="#/"]');
    if (best) best.setAttribute('aria-current', 'page');
  }

  /* ---------- shared pieces ---------- */
  const DEAD = /collecting-citadel-miniatures\.com|anrygame\.com/;
  const ext = (url, label) => `<a href="${h(url)}" target="_blank" rel="noopener">${h(label || url)}</a>${DEAD.test(url) || /^http:\/\//.test(url) ? ' <span class="muted">(link may be out of date)</span>' : ''}`;
  const srcPage = p => (p && !/\/workspace|saved copy|not read directly|dataset|editorial/i.test(p)) ? p : '';
  function pending(title, text) {
    return `<div class="pending" role="note"><span class="pt">Data pending</span><strong>${h(title)}</strong><p>${h(text || 'Not available yet.')}</p></div>`;
  }
  const a_ = l => `<a href="${h(l.url)}" target="_blank" rel="noopener">${h(l.site || l.url)}</a>`;
  function credit(img, short) {
    const c = img.credit || {}; const links = c.links || []; const ps = c.photoSource;
    if (short) return `<div class="credit">${ps ? 'Photo source: ' + a_(ps.link) : links.length ? 'Source: see photo page' : 'Source not recorded'}</div>`;
    return `<div class="credit">${ps ? 'Photo source: ' + a_(ps.link) : 'Source: ' + (links.map(a_).join(' · ') || 'not recorded')}<br>Kit: ${h(c.kit || '')}</div>`;
  }
  const imgTags = img => `${img.kind === 'promo' ? '<span class="tag warn">Promo card · build unconfirmed</span>' : ''}${img.lowres ? '<span class="tag">Low resolution</span>' : ''}${img.uncertain ? '<span class="tag warn">Identification uncertain</span>' : ''}`;
  function photoFig(img) {
    return `<figure class="pf"><a class="img" href="#/photo/${h(img.id)}" aria-label="Open photo: ${h(img.label)}"><img src="${h(img.thumb)}" alt="${h(img.label)}" loading="lazy" decoding="async" width="360" height="360"></a>
      <figcaption><div class="lbl">${h(img.label)}</div>${img.role ? `<div class="role">${h(img.role)}</div>` : ''}${imgTags(img)}${credit(img, true)}</figcaption></figure>`;
  }
  const fmtCost = c => c == null ? '' : (typeof c === 'object' ? (c.credits != null ? c.credits + ' credits' : '') : c + ' credits');
  const costShort = c => { const v = c == null ? null : (typeof c === 'object' ? c.credits : c); return v == null ? '' : v + ' cr'; };
  const badgeOf = u => C.roleOf(u) || (u.type || '');
  function where(u) {
    const t = C.tieOf(u);
    if (t && M.gangs[t]) return gname(t);
    if (C.isGeneral(u)) return 'Any gang' + (!C.PSEUDO.includes(u.gang) && M.gangs[u.gang] && u.images.length ? ' · ' + M.gangs[u.gang].name.replace(/^House /, '') + ' kit' : '');
    return gname(u.gang);
  }
  const same = (a, b) => C.norm(a) === C.norm(b);
  // A summary that opens with 'Rules pending.' (the rules data's own label) is shown without it: the fighter's badge and box already say the rules are in the book but not in this app's data.
  const summaryText = u => { let t = String(u.summary || '').replace(/^Rules pending\.\s*/, '');
    if (u.reportedRules) t = t.split(/(?<=\.)\s+/).filter(x => !/^The Sprues & Brews review of the book says/.test(x)).join(' ');
    return t; };
  // SH7: rules-data role strings such as 'Named House Agent; law-abiding gangs; hire: delaque' are shown as readable labels.
  const roleLabel = r => {
    if (!r || !/;|\bhire:/.test(r)) return r;
    return String(r).split(';').map(x => x.trim()).filter(Boolean).map(x => {
      const m = /^hire:\s*(.+)$/i.exec(x);
      if (m) { const gs = m[1].split(',').map(g => g.trim()).filter(Boolean).map(g => (M.gangs[g] || {}).name || g);
        return 'hired by ' + (gs.length > 1 ? gs.slice(0, -1).join(', ') + ' and ' + gs[gs.length - 1] : gs[0]); }
      return x;
    }).join(' · ');
  };
  function unitCard(u) {
    const im = u.images[0] && M.images[u.images[0]];
    const badge = badgeOf(u);
    const tags = [];
    if (badge) tags.push(`<span class="tag">${h(badge)}</span>`);
    const cs = costShort(u.cost); if (cs) tags.push(`<span class="tag brass">${h(cs)}</span>`);
    if (u.tieNote && !same(u.tieNote, u.type) && !same(u.tieNote, badge) && tags.length < 3) tags.push(`<span class="tag brass">${h(u.tieNote)}</span>`);
    if (u.n26Only) tags.push('<span class="tag warn">2026 only · rules pending</span>');
    else if (u.rulesPending) tags.push(`<span class="tag warn">Rules in ${h(u.rulesPending)}; not in this app's data</span>`);
    else if (C.flagsOf(u).length) tags.push('<span class="tag warn">Data flag</span>');
    return `<a class="card panel" href="#/unit/${h(u.id)}">${im ? `<span class="th"><img src="${h(im.thumb)}" alt="" loading="lazy" decoding="async" width="84" height="84"></span>` : '<span class="th none">No photo yet</span>'}
      <span class="bd"><h3>${h(u.name)}</h3><span class="sub">${h(C.CAT_ONE[u.category])} · ${h(where(u))}</span><span class="tags">${tags.join('')}</span></span></a>`;
  }
  const edLine = () => `<p class="edline"><strong>${h(ED.line || 'Rules data: Necromunda 2017 edition (N18), books to Oct 2023')}</strong> · 2026 rules not included · <a href="#/about">Details</a></p>`;
  const foot = () => `<footer class="foot"><span id="offline-cue" class="tag">Checking offline status…</span> ${h(ED.short || 'Rules edition: Necromunda 2017–2023')}. Unofficial fan-made companion, not endorsed by Games Workshop. Photos are credited to their sources on every card. Build ${h(NC.build)}.</footer>`;
  // Page titles are unique: a fighter whose name is shared with another fighter gets its gang, and wargear/photo pages say what they are.
  const dupUnitNames = (() => { const c = new Map(); M.unitList.forEach(u => c.set(C.norm(u.name), (c.get(C.norm(u.name)) || 0) + 1)); return c; })();
  const unitTitle = u => { const g = M.gangs[u.gang]; const clash = dupUnitNames.get(C.norm(u.name)) > 1 || M.wargearList.some(w => C.norm(w.name) === C.norm(u.name));
    return clash && g ? `${u.name} (${g.name})` : u.name; };
  const photoDupLabel = im => { const same = M.gangList.flatMap(g => g.images).filter(x => C.sp(x.label) === C.sp(im.label));
    if (same.length < 2) return '';
    const gangs = new Set(same.map(x => x.gang)); if (gangs.size > 1) return ' (' + gname(im.gang) + ')';
    const k = im.kit && M.kits[im.gang + '/' + im.kit]; return k ? ' (' + k.title + ')' : ''; };
  function render(html, title, focus, noEd) {
    main.innerHTML = (noEd ? '' : edLine()) + html + foot();
    document.title = C.sp((title ? title + ' · ' : '') + 'Necromunda Companion');
    if (focus !== false) { const t = main.querySelector('h1'); if (t) { t.setAttribute('tabindex', '-1'); t.focus({ preventScroll: true }); } }
    offlineCue();
  }
  const paras = (t, keep) => { const a = String(t || '').split(/\n{2,}/).filter(Boolean); const f = x => x.map(p => `<p>${h(p)}</p>`).join(''); return keep && a.length > keep ? f(a.slice(0, keep)) + `<details class="facts"><summary>Edition and range notes</summary>${f(a.slice(keep))}</details>` : f(a); };
  function srcList(list, label) {
    list = (list || []).filter(x => x && x.type !== 'verified-gallery' && x.title);
    if (!list.length) return '';
    return `<details class="srcs"><summary>${h(label || 'Sources')} (${list.length})</summary><ul class="opts">${list.map(x => `<li><div class="ot">${x.url ? ext(x.url, x.title) : h(x.title)}</div><div class="om">${h([x.type, srcPage(x.page) ? 'p. ' + srcPage(x.page) : ''].filter(Boolean).join(' · '))}</div></li>`).join('')}</ul></details>`;
  }
  // Cost notes carry the source's footnote markers (* ** *** ****) run together on one line; show one footnote per line.
  const costNoteLines = t => { const ls = String(t || '').split(/\s+(?=\*{1,4}\s)/).map(x => x.trim()).filter(Boolean).map((x, i) => i === 0 && !/^\*/.test(x) && /\s\*{2,}\s/.test(t) ? '* ' + x : x);
    const mk = ls.filter(x => /^\*{1,}\s/.test(x)); if (mk.length < 2 || !/^\*/.test(ls[0])) return ls;
    return ls.map((x, i) => x.replace(/^\*{1,}\s+/, `Note ${i + 1}: `)); };
  // A bare 'Exclusive' has no gang in the source (printed 'E' with no footnote).
  const backTop = () => { const b = $('#totop'); if (b) b.hidden = window.scrollY < 700; };

  /* ---------- home / gangs ---------- */
  const nPhotos = M.gangList.reduce((a, g) => a + g.images.length, 0);
  const cnt = cat => M.unitList.filter(u => u.category === cat).length;
  const dpList = C.dpUnits(M);
  function home() {
    const hg = M.unitList.filter(u => u.category === 'hired-gun').length, bh = cnt('bounty-hunter');
    const withPhotos = REAL.filter(g => g.images.length).length;
    render(`<section class="hero panel"><p class="kicker">Underhive field reference</p><h1>Necromunda Companion</h1>
      <p class="lede">Every gang, fighter, hired gun and wargear profile in one place, with photos of the miniatures where they have been checked. Made to use at the table, offline.</p>
      <form class="bigsearch" role="search" aria-label="Quick search" data-act="bigsearch"><label for="q-home" class="sr">Search</label><input id="q-home" type="search" name="q" placeholder="Try “harpoon launcher”, “Road Captain”, “web gauntlet”…" autocomplete="off" enterkeyhint="search"><button type="submit">Search</button></form>
      <div class="stats"><div class="stat"><b>${REAL.length}</b><span>Gangs</span></div><div class="stat"><b>${M.unitList.length}</b><span>Fighter entries</span></div><div class="stat"><b>${M.wargearList.length}</b><span>Wargear entries</span></div><div class="stat"><b>${nPhotos}</b><span>Credited photos</span></div></div></section>
      <div class="notice"><strong>${h(ED.short || 'Rules edition: Necromunda 2017–2023')}.</strong> ${h(ED.detail || '')} ${h(ED.n26 || '')}</div>
      <h2>Gangs</h2><p class="muted">${plural(withPhotos, 'gang')} ${withPhotos === 1 ? 'has' : 'have'} checked photos so far. The others show “No verified photos yet”, with their fighters and rules.</p>${gangGroups()}
      <h2>For hire</h2><div class="grid cards">
        <a class="card panel" href="#/hired-guns"><span class="bd"><h3>Hired Guns</h3><span class="sub">${plural(hg, 'entry', 'entries')}, grouped by the house each is tied to</span></span></a>
        <a class="card panel" href="#/bounty-hunters"><span class="bd"><h3>Bounty Hunters</h3><span class="sub">${plural(bh, 'entry', 'entries')}, named and generic</span></span></a>
        <a class="card panel" href="#/dramatis-personae"><span class="bd"><h3>Dramatis Personae</h3><span class="sub">${plural(dpList.length, 'named character')}</span></span></a>
        <a class="card panel" href="#/wargear"><span class="bd"><h3>Wargear</h3><span class="sub">${plural(M.wargearList.length, 'entry', 'entries')} with traits and costs</span></span></a>
        <a class="card panel" href="#/photos"><span class="bd"><h3>Photo archive</h3><span class="sub">${nPhotos} photos, each with its label and source</span></span></a></div>`, '', false);
  }
  function gangTile(g) {
    const hero = g.heroImage && M.images[g.heroImage];
    const nu = M.unitList.filter(u => u.gang === g.id).length;
    return `<a class="gangtile panel" href="#/gang/${h(g.id)}"><div class="ph">${hero ? `<img src="${h(hero.thumb)}" alt="" loading="lazy" decoding="async" width="360" height="270">` : '<span class="nophoto">No verified photos yet</span>'}</div>
      <div class="cap"><h3>${h(g.name)}</h3><div class="meta">${plural(nu, 'fighter entry', 'fighter entries')}${g.images.length ? ' · ' + plural(g.kits.length, 'kit') + ' · ' + plural(g.images.length, 'photo') : ''}</div></div></a>`;
  }
  function gangGroups(hl = 'h3') {
    const houses = REAL.filter(g => /^House /.test(g.name)), others = REAL.filter(g => !/^House /.test(g.name));
    return `<${hl} class="grp">House gangs</${hl}><div class="grid tiles">${houses.map(gangTile).join('')}</div><${hl} class="grp">Other gangs</${hl}><div class="grid tiles">${others.map(gangTile).join('')}</div>`;
  }
  function gangs() {
    render(`<p class="kicker">Gangs</p><h1>Gangs</h1><p class="lede">${plural(REAL.length, 'gang')}. Each page lists the gang's fighters, the hired guns tied to it, and its kits and photos where verified photos exist.</p>${gangGroups('h2')}
      <h2>Open to many gangs</h2><div class="grid cards"><a class="card panel" href="#/hired-guns"><span class="bd"><h3>Hired Guns</h3><span class="sub">Hangers-on, Brutes, Hive Scum and House Agents any suitable gang can hire</span></span></a>
      <a class="card panel" href="#/bounty-hunters"><span class="bd"><h3>Bounty Hunters</h3><span class="sub">Generic and named bounty hunters</span></span></a></div>`, 'Gangs');
  }
  const ROLE_RANK = ['Leader', 'Champion', 'Ganger', 'Specialist', 'Juve', 'Prospect', 'Crew'];
  const roleRank = u => { const i = ROLE_RANK.indexOf(C.roleOf(u)); return i < 0 ? 99 : i; };
  const byRole = (a, b) => roleRank(a) - roleRank(b) || a.name.localeCompare(b.name);
  const GTABS = [['fighters', 'Fighters'], ['hire', 'Hired guns & agents'], ['kits', 'Kits & photos'], ['sources', 'Notes & sources']];
  function gangData(g) {
    const us = M.unitList.filter(u => u.gang === g.id);
    const own = us.filter(u => !HIRE_CATS.includes(u.category));
    const hire = M.unitList.filter(u => HIRE_CATS.includes(u.category) && (u.gang === g.id || C.tieOf(u) === g.id) && !(C.PSEUDO.includes(u.gang) && C.tieOf(u) !== g.id));
    return { us, own, hire };
  }
  function gangTabBody(g, tab) {
    const { own, hire } = gangData(g);
    if (tab === 'fighters') {
      let b = `<h2>Overview</h2>${g.overview ? paras(g.overview, 2) : pending('House overview', 'No overview for ' + g.name + ' yet.')}`;
      b += (g.appEditionNotes || []).map(n => `<div class="edition-note" role="note"><span class="pt">Edition note · ${h(n.label)}</span><p>${h(n.text)}</p>${n.sources && n.sources.length ? `<p class="src">${n.sources.map(x => x.url ? ext(x.url, x.title) : h(x.title)).join(' · ')}</p>` : ''}</div>`).join('');
      if (!g.images.length) b += `<div class="nophotobox panel pad"><strong>No verified photos yet</strong><p>No photos of ${h(g.name)} miniatures have been checked and added.${own.length ? ' Fighters, profiles and rules below come from the rules data.' : ' No fighter entries are listed for this gang yet.'}</p></div>`;
      const by = C.groupBy(own.slice().sort(byRole), 'category');
      by.forEach((list, cat) => { b += `<h2>${h(C.CATS[cat])} <span class="count">${list.length}</span></h2><div class="grid cards">${list.map(unitCard).join('')}</div>`; });
      if (!own.length) b += '<p class="muted">No fighter entries yet.</p>';
      return b;
    }
    if (tab === 'hire') {
      const secs = [['hired-gun', 'Hired guns'], ['bounty-hunter', 'Bounty hunters'], ['house-agent', 'House agents'], ['hanger-on', 'Hangers-on'], ['dramatis-personae', 'Dramatis Personae']];
      let b = `<h2>Hired guns & agents for ${h(g.name)} <span class="count">${hire.length}</span></h2><p class="muted">Hired guns, bounty hunters, house agents, hangers-on and named characters tied to this house, or sold in its range. Others any gang can hire are under <a href="#/hired-guns">Hired Guns</a> and <a href="#/bounty-hunters">Bounty Hunters</a>.</p>`;
      if (!hire.length) b += `<p class="panel pad">None tied to ${h(g.name)}.</p>`;
      secs.forEach(([cat, label]) => { const l = hire.filter(u => u.category === cat); if (l.length) b += `<h3 class="grp">${label} (${l.length})</h3><div class="grid cards">${l.map(unitCard).join('')}</div>`; });
      return b;
    }
    if (tab === 'kits') {
      if (!g.kits.length) return `<h2>Kits & photos</h2><div class="nophotobox panel pad"><strong>No verified photos yet</strong><p>No kits or photos for ${h(g.name)} have been checked and added.</p></div>`;
      const secs = C.groupBy(g.kits, 'section');
      return g.sections.map(s => { const ks = secs.get(s.id) || []; return ks.length ? `<h2>${h(s.title)}</h2>${ks.map(k => kitBlock(g, k, true)).join('')}` : ''; }).join('');
    }
    return `<h2>Coverage notes</h2>${(g.notes || []).length ? g.notes.map(n => `<div class="panel pad kit"><h3>${h(n.title)}</h3><p>${h(n.text)}</p>${n.url ? `<div class="src">Source: ${ext(n.url)}</div>` : ''}</div>`).join('') : '<p class="muted">No extra notes.</p>'}
      <h2>Where this data comes from</h2><dl class="kv"><dt>Rules data</dt><dd>${h(ED.label || '2017–2023 rules')}</dd><dt>Photos</dt><dd>${g.images.length ? g.images.length + ', of which ' + g.images.filter(i => i.uncertain).length + ' carry an identification caveat; each is credited to its source' : 'No verified photos yet'}</dd><dt>Kits</dt><dd>${g.kits.length}</dd></dl>
      ${srcList(g.sources, 'Rules and background sources')}`;
  }
  function gang(id, tab, q) {
    const g = M.gangs[id]; if (!g) return notFound();
    if (C.PSEUDO.includes(id)) { location.replace(id === 'hired-guns' ? '#/hired-guns' : '#/bounty-hunters'); return; }
    tab = GTABS.some(t => t[0] === tab) ? tab : 'fighters';
    const { us, hire, own } = gangData(g);
    const T = GTABS.map(([k, l]) => [k, k === 'fighters' ? `Fighters (${own.length})` : k === 'hire' ? `Hired guns & agents (${hire.length})` : k === 'kits' ? `Kits & photos (${g.kits.length})` : l]);
    const tname = GTABS.find(t => t[0] === tab)[1];
    // switching tabs on the page that is already shown: swap the panel only (no jump to top, hero stays)
    const cur = $('[data-gang]', main);
    if (cur && cur.dataset.gang === id) {
      $('#gtab').innerHTML = gangTabBody(g, tab);
      $$('.tabs a', main).forEach(a => { if (a.dataset.tab === tab) a.setAttribute('aria-current', 'page'); else a.removeAttribute('aria-current'); });
      document.title = C.sp(`${tname} · ${g.name} · Necromunda Companion`); centerTab(); return;
    }
    const hero = g.heroImage && M.images[g.heroImage];
    render(`<div data-gang="${h(id)}"><nav class="crumbs" aria-label="Breadcrumb"><a href="#/gangs">Gangs</a><span aria-hidden="true">/</span><span>${h(g.name)}</span></nav>
      <div class="dhead"><div><p class="kicker">Gang</p><h1>${h(g.name)}</h1><p class="lede">${plural(own.length + hire.length, 'fighter entry', 'fighter entries')}${g.images.length ? ' · ' + plural(g.kits.length, 'kit') + ' · ' + plural(g.images.length, 'photo') : ' · No verified photos yet'}</p></div>
      ${hero ? `<figure class="mainph" style="margin:0"><img src="${h(hero.file)}" alt="${h(hero.label)}" width="${hero.width}" height="${hero.height}" style="--ar:${hero.width}/${hero.height};--mw:${(hero.width / hero.height).toFixed(4)}"><figcaption><div class="lbl">${h(hero.label)}</div>${imgTags(hero)}${credit(hero, true)}</figcaption></figure>` : ''}</div>
      <div class="tabwrap"><nav class="tabs" aria-label="${h(g.name)} sections">${T.map(([k, l]) => `<a href="#/gang/${h(id)}?tab=${k}" data-tab="${k}"${k === tab ? ' aria-current="page"' : ''}>${h(l)}</a>`).join('')}</nav></div><div id="gtab">${gangTabBody(g, tab)}</div></div>`, tname + ' · ' + g.name, !q.keepfocus);
    document.title = C.sp(`${tname} · ${g.name} · Necromunda Companion`); centerTab();
  }
  function centerTab() { const a = $('.tabs a[aria-current]', main); if (a && a.scrollIntoView) { const t = a.parentElement; t.scrollLeft = Math.max(0, a.offsetLeft - (t.clientWidth - a.offsetWidth) / 2); } }
  function kitBlock(g, k, link) {
    const ims = k.images.map(i => M.images[i]).filter(Boolean);
    return `<section class="kit panel" id="kit-${h(k.id)}" aria-labelledby="kh-${h(k.id)}"><p class="kicker">${h(C.KIT_CATS[k.category] || 'Kit')}</p>
      <h3 class="kit-title" id="kh-${h(k.id)}">${link ? `<a href="#/gang/${h(g.id)}/kit/${h(k.id)}">${h(k.title)}</a>` : h(k.title)}</h3>
      <details class="facts"${link ? '' : ' open'}><summary>Kit facts</summary><p>${h(k.facts)}</p></details>
      ${ims.length ? `<div class="photos" style="margin:10px 0 12px">${ims.map(i => photoFig(i)).join('')}</div>` : ''}
      ${k.checklist.length ? `<ul class="opts" aria-label="Contents and build options">${k.checklist.map(c => `<li class="${c.photographed ? 'ph' : ''}"><div class="ot">${h(c.text)}</div><div class="om">${c.photographed ? '<span class="ok">Photographed</span>' : 'Not photographed separately'}</div>${c.note ? `<div class="on">${h(c.note)}</div>` : ''}</li>`).join('')}</ul>` : ''}
      ${k.links.length ? `<div class="src" style="margin-top:10px">Sources: ${k.links.map(l => `${ext(l.url, l.label)} (${h(l.site)})`).join(' · ')}</div>` : ''}</section>`;
  }
  function kitPage(gid, kid) {
    const g = M.gangs[gid], k = g && M.kits[gid + '/' + kid]; if (!k) return notFound();
    const us = M.unitList.filter(u => u.buildOptions.some(b => b.kit === kid) && u.gang === gid);
    render(`<nav class="crumbs" aria-label="Breadcrumb"><a href="#/gangs">Gangs</a><span aria-hidden="true">/</span><a href="#/gang/${h(gid)}?tab=kits">${h(g.name)}</a><span aria-hidden="true">/</span><span>Kit</span></nav>
      <p class="kicker">Kit</p><h1>${h(k.boxName && k.boxName !== 'see caption' ? k.boxName : k.title)}</h1><p class="lede">${h(k.title)}</p>
      ${kitBlock(g, k, false).replace('<h3', '<h2 class="sr"').replace('</h3>', '</h2>')}
      ${us.length ? `<h2>Fighters built from this kit</h2><div class="grid cards">${us.map(unitCard).join('')}</div>` : ''}`, k.title);
  }

  /* ---------- fighters list ---------- */
  const PAGE = 60;
  const limits = {};
  const wgByName = new Map(M.wargearList.map(w => [C.norm(w.name), w]));
  const roleCounts = (() => { const m = new Map(); M.unitList.forEach(u => { const r = C.roleOf(u); if (r) m.set(r, (m.get(r) || 0) + 1); }); return [...m].filter(([, n]) => n >= 2).sort((a, b) => { const ra = ROLE_RANK.indexOf(a[0]), rb = ROLE_RANK.indexOf(b[0]); return (ra < 0 ? 99 : ra) - (rb < 0 ? 99 : rb) || a[0].localeCompare(b[0]); }); })();
  const cleanUnitFilter = q => {
    const f = { q: q.q || '', gang: q.gang || '', cat: q.cat || '', role: q.role || '', wargear: q.wargear || '' };
    const bad = [];
    if (f.gang && !M.gangs[f.gang]) { bad.push('gang'); f.gang = ''; }
    if (f.cat && !C.CATS[f.cat]) { bad.push('type'); f.cat = ''; }
    if (f.role && !roleCounts.some(r => r[0] === f.role)) { bad.push('role'); f.role = ''; }
    if (f.wargear && !M.wargear[f.wargear]) { bad.push('wargear'); f.wargear = ''; }
    f.bad = bad; return f;
  };
  function unitsView(q) {
    const f = cleanUnitFilter(q);
    const cats = [...new Set(M.unitList.map(u => u.category))];
    const wgName = f.wargear ? M.wargear[f.wargear].name : '';
    render(`<p class="kicker">Fighters & units</p><h1>Fighters</h1><p class="lede">Every fighter entry: profile, wargear options, rules and photos. Filter by gang, kind, role or wargear.</p>
      <form class="filters panel" data-act="ufilter" role="search" aria-label="Filter fighters">
        <div class="field wide"><label for="f-q">Search</label><input id="f-q" name="q" type="search" value="${h(f.q)}" placeholder="Name, role or weapon" autocomplete="off"></div>
        <div class="field"><label for="f-gang">Gang</label><select id="f-gang" name="gang"><option value="">All gangs</option>${M.gangList.map(g => `<option value="${h(g.id)}"${g.id === f.gang ? ' selected' : ''}>${h(C.PSEUDO.includes(g.id) ? g.name + ' (any gang)' : g.name)}${M.unitList.some(u => u.gang === g.id) ? '' : ' (no fighters listed yet)'}</option>`).join('')}</select></div>
        <div class="field"><label for="f-cat">Kind</label><select id="f-cat" name="cat"><option value="">All kinds</option>${cats.map(c => `<option value="${h(c)}"${c === f.cat ? ' selected' : ''}>${h(C.CATS[c])}</option>`).join('')}</select></div>
        <div class="field"><label for="f-role">Role</label><select id="f-role" name="role"><option value="">Any role</option>${roleCounts.map(([r, n]) => `<option value="${h(r)}"${r === f.role ? ' selected' : ''}>${h(r)} (${n})</option>`).join('')}</select></div>
        <div class="field"><label for="f-wg">Wargear</label><input id="f-wg" type="search" list="wg-list" value="${raw(wgName)}" placeholder="Type a weapon…" autocomplete="off" data-wg><input type="hidden" name="wargear" value="${h(f.wargear)}"><datalist id="wg-list">${M.wargearList.slice().sort((a, b) => a.name.localeCompare(b.name)).map(w => `<option value="${raw(w.name)}"></option>`).join('')}</datalist></div>
      </form>
      <div class="resbar"><span id="u-count" role="status"></span><button type="button" class="btn" data-act="uclear">Clear filters</button></div>${f.bad.length ? `<p class="notice">Ignored an unknown ${h(f.bad.join(', '))} filter in the link.</p>` : ''}<div id="u-wg"></div>
      <div id="u-res"></div>`, 'Fighters', !q.keepfocus);
    if (f.bad.length) setQuery('#/units', f);
    drawUnits(f, false);
  }
  const key = () => location.hash.split('?')[0];
  function drawUnits(f, announce, more) {
    const res = C.filterUnits(M, f);
    const k = key(); if (more) limits[k] = (limits[k] || PAGE) + PAGE; else if (!more && announce) limits[k] = PAGE;
    const lim = limits[k] || PAGE;
    $('#u-count').textContent = plural(res.length, 'fighter entry', 'fighter entries') + (f.gang || f.cat || f.role || f.wargear || f.q ? ' match' : '');
    $('#u-wg').innerHTML = f.wargear ? wargearMini(f.wargear) : '';
    const shown = res.slice(0, lim);
    const by = C.groupBy(shown, 'gang');
    $('#u-res').innerHTML = res.length ? [...by].map(([g, list]) => `<h2>${h(gname(g))} <span class="count">${f.gang || by.size === 1 ? res.filter(u => u.gang === g).length : list.length}</span></h2><div class="grid cards">${list.map(unitCard).join('')}</div>`).join('') +
      (res.length > lim ? `<div class="more"><button type="button" class="btn primary" data-act="umore">Show ${Math.min(PAGE, res.length - lim)} more (${res.length - lim} left)</button></div>` : '') : `<div class="empty panel">No fighter matches these filters.</div>`;
    if (announce) say($('#u-count').textContent);
  }
  function readUnitForm() {
    const fm = $('form[data-act=ufilter]'); const d = new FormData(fm);
    return { q: d.get('q') || '', gang: d.get('gang') || '', cat: d.get('cat') || '', role: d.get('role') || '', wargear: d.get('wargear') || '' };
  }
  function setQuery(base, f) {
    const p = new URLSearchParams(); Object.entries(f).forEach(([k, v]) => { if (v && k !== 'bad') p.set(k, v === true ? '1' : v); });
    const s = p.toString(); history.replaceState({ nc: 1 }, '', base + (s ? '?' + s : '')); curKey = location.hash; markNav(parse());
  }
  function wargearMini(id) {
    const w = M.wargear[id]; if (!w) return '';
    return `<section class="panel pad wmini" aria-label="${h(w.name)}"><p class="kicker">Wargear filter</p><h2 style="margin:4px 0 6px">${h(w.name)}</h2><p class="muted">${[w.cost != null ? w.cost + ' credits' : '', w.rarity || ''].filter(Boolean).join(' · ') || 'No cost listed'} · <a href="#/wargear/${h(w.id)}">Profile and traits</a></p></section>`;
  }

  /* ---------- fighter page ---------- */
  // N-a: profiles with text values ('variable (rolled randomly)', as on Chaos Spawn) use an even two-column label/value list instead of a grid with full-width rows.
  const texty = stats => stats.filter(x => String(x.value).length > 8).length >= 2;
  const statText = (stats, caption) => `<dl class="stattext" aria-label="${h(caption)}">${stats.map(x => `<div class="st"><dt>${h(x.label)}</dt><dd>${h(x.value)}</dd></div>`).join('')}</dl>`;
  const statLine = (stats, caption) => texty(stats) ? statText(stats, caption) : `<div class="statline${(n => n === 12 ? ' st12' : n === 8 ? ' st8' : '')(stats.filter(x => String(x.value).length <= 8).length)}" role="group" aria-label="${h(caption)}">${stats.map(x => `<div class="sc${String(x.value).length > 8 ? ' wide' : ''}"><span class="sl">${h(x.label)}</span><span class="sv">${h(x.value)}</span></div>`).join('')}</div>`;
  const namedList = (list, open) => `<div class="rules">${list.map(x => {
    const t = x.text || ''; if (!t) return `<div class="rule"><strong>${h(x.name)}</strong></div>`;
    if (t.length < 150) return `<div class="rule"><strong>${h(x.name)}</strong><p>${h(t)}</p></div>`;
    return `<details class="rule"${open ? ' open' : ''}><summary>${h(x.name)}</summary><p>${h(t).replace(/ • /g, '</p><p>• ')}</p></details>`; }).join('')}</div>`;
  function wargearRows(u, hire) {
    const rows = u.wargearList.map(w => ({ w, r: C.rowParts(w) })).filter(x => !x.r.hire || x.r.hire === hire);
    const secs = C.groupBy(rows, x => x.r.section || 'Other');
    const big = rows.length > 40;
    return [...secs].map(([s, l], i) => `<details class="wsec"${big && i > 0 ? '' : ' open'}><summary>${h(s)} <span class="count">${l.length}</span></summary><ul class="wl">${l.map(x => rowHTML(x.w, x.r)).join('')}</ul></details>`).join('');
  }
  function rowHTML(w, r) {
    const wid = w.wargear && M.wargear[w.wargear] ? w.wargear : null;
    return `<li class="${r.sub || /\(upgrade\/ammo for /.test(r.name) ? 'sub' : ''}" data-t="${raw(C.norm(r.name))}"><span class="wn">${wid ? `<a href="#/wargear/${h(wid)}">${h(r.name)}</a>` : h(r.name)}</span><span class="wc">${w.cost != null ? h(w.cost) + ' cr' : ''}</span>${r.rest.length ? `<span class="wr">${r.rest.map(h).join(' · ')}</span>` : ''}</li>`;
  }
  // A hangers-on's 'Equipment' rule states its arming; if every wargear row only repeats that text as carried kit, the list adds nothing and is not shown.
  const armingRepeated = u => {
    const rows = u.wargearList || []; if (!rows.length) return false;
    const eq = (u.specialRules || []).filter(r => /^(Equipment|Starting equipment)$/.test(r.name)).map(r => C.norm(r.text)).join(' ');
    if (!eq) return false;
    return rows.every(r => /carried \(fixed equipment\)/.test(r.note || '') && C.norm(r.name.replace(/\s*\([^)]*\)/g, '')).split(/,? or |, /).every(part => eq.includes(part.trim())));
  };
  function wargearBlock(u) {
    const hires = [...new Set(u.wargearList.map(C.rowParts).map(r => r.hire).filter(Boolean))];
    const n = u.wargearList.length;
    return `<h2>Wargear <span class="count">${n}</span> <span class="edb">2017–2023 rules</span></h2>
      <div class="wtools">${hires.length ? `<div class="field"><label for="w-hire">Cost when hired by</label><select id="w-hire" data-act="whire">${hires.map(x => `<option>${h(x)}</option>`).join('')}</select></div>` : ''}${n > 12 ? `<div class="field"><label for="w-find">Find in this list</label><input id="w-find" type="search" data-act="wfind" placeholder="e.g. plasma" autocomplete="off"></div>` : ''}</div>
      <div id="wlist" data-uid="${h(u.id)}">${wargearRows(u, hires[0] || null)}</div><p class="muted" id="w-none" hidden>Nothing in this list matches.</p>`;
  }
  function unit(id, q) {
    const u = M.units[id]; if (!u) return notFound();
    const ims = u.images.map(i => M.images[i]).filter(Boolean);
    const sel = Math.min(Math.max(0, parseInt(q.img || '0', 10) || 0), Math.max(0, ims.length - 1));
    const im = ims[sel];
    const kitsUsed = [...new Set(u.buildOptions.map(b => b.kit).concat(u.kitsAdd || []))].map(k => M.kits[u.gang + '/' + k]).filter(Boolean);
    const tie = C.tieOf(u);
    const hub = { 'hired-gun': ['#/hired-guns', 'Hired Guns'], 'bounty-hunter': ['#/bounty-hunters', 'Bounty Hunters'], 'dramatis-personae': ['#/dramatis-personae', 'Dramatis Personae'] }[u.category] || ['#/units', 'Fighters'];
    const crumbGang = C.isGeneral(u) && C.PSEUDO.includes(u.gang) ? '' : `<span aria-hidden="true">/</span><a href="#/gang/${h(tie || u.gang)}">${h(gname(tie || u.gang))}</a>`;
    const flags = C.flagsOf(u);
    const noteRest = ((u.profile && u.profile.note) || '').split(/(?<=\.)\s+/).filter(x => x && !/^2017.2023 edition rules\.?$/.test(x) && !flags.includes(x) && !(u.summary && C.norm(u.summary).includes(C.norm(x)))).join(' ');
    const pend = C.pendingOf(u).filter(([k]) => k !== 'summary' || true);
    const tsrc = u.typeSource;
    const unitSources = (u.sources || []).concat(tsrc && tsrc.kind === 'external' ? tsrc.sources : []);
    render(`<nav class="crumbs" aria-label="Breadcrumb"><a href="${hub[0]}">${hub[1]}</a>${crumbGang}</nav>
      <div class="ugrid"><div class="uhead">
        <p class="kicker">${h(C.CAT_ONE[u.category])}${u.dp ? ' · Dramatis Persona' : ''}</p><h1>${h(u.name)}</h1>
        <dl class="kv"><dt>Gang</dt><dd>${tie && M.gangs[tie] ? `<a href="#/gang/${h(tie)}">${h(gname(tie))}</a>${u.tieNote && !same(u.tieNote, u.type) ? ` <span class="tag brass">${h(u.tieNote)}</span>` : ''}` : (C.isGeneral(u) ? 'Any gang' + (M.gangs[u.gang] && !C.PSEUDO.includes(u.gang) ? ` <span class="tag">${h(M.gangs[u.gang].name)} kit</span>` : '') : `<a href="#/gang/${h(u.gang)}">${h(gname(u.gang))}</a>`)}</dd>
          ${u.type ? `<dt>Type</dt><dd>${h(u.type)}</dd>` : ''}${u.role && !same(u.role, u.type) && !/^pending\b/i.test(u.role) ? `<dt>Role</dt><dd>${h(roleLabel(u.role))}</dd>` : ''}
          ${u.cost != null && fmtCost(u.cost) ? `<dt>Cost</dt><dd><b class="costv">${h(fmtCost(u.cost))}</b></dd>` : ''}
          ${kitsUsed.length ? `<dt>Kits</dt><dd>${kitsUsed.map(k => `<a href="#/gang/${h(u.gang)}/kit/${h(k.id)}">${h(k.boxName && k.boxName !== 'see caption' ? k.boxName : k.title)}</a>`).join(', ')}</dd>` : ''}</dl>
        ${u.summary ? `<p class="summ">${h(summaryText(u))}</p>` : ''}
      </div>
      <div class="uphoto">${im ? `<figure class="mainph" style="margin:0"><a href="#/photo/${h(im.id)}" aria-label="Open full photo: ${h(im.label)}"><img src="${h(im.file)}" alt="${h(im.label)}" width="${im.width}" height="${im.height}" style="--ar:${im.width}/${im.height};--mw:${(im.width / im.height).toFixed(4)}"></a>
        <figcaption><div class="lbl">${h(im.label)}</div>${im.role ? `<div class="muted">${h(im.role)}</div>` : ''}${im.loadout ? `<div>${h(im.loadout)}</div>` : ''}${im.note ? `<div class="muted">${h(im.note)}</div>` : ''}${imgTags(im)}${credit(im)}</figcaption></figure>
        ${ims.length > 1 ? `<ul class="strip" aria-label="Photos of ${h(u.name)}">${ims.map((x, i) => `<li><a href="#/unit/${h(u.id)}?img=${i}" aria-label="Photo ${i + 1} of ${ims.length}: ${h(x.label)}"${i === sel ? ' aria-current="true"' : ''}><img src="${h(x.thumb)}" alt="" width="76" height="76" loading="lazy"></a></li>`).join('')}</ul>` : ''}`
        : `<div class="nophotobox panel pad"><strong>No verified photo yet</strong><p>No checked photo of this fighter has been added.</p></div>`}</div>
      <div class="ubody">
        ${u.profile && u.profile.stats && u.profile.stats.length ? `<h2 class="first">Profile <span class="edb">2017–2023 rules</span></h2>${statLine(u.profile.stats, u.name + ' profile')}` : ''}
        ${flags.length ? `<div class="flagbox" role="note"><span class="pt">Data flag</span><ul>${flags.map(x => `<li>${h(x)}</li>`).join('')}</ul></div>` : ''}
        ${noteRest ? `<p class="muted pnote">${h(noteRest)}</p>` : ''}
        ${u.n26Only ? `<div class="pending" role="note"><span class="pt">2026 only · rules pending</span><strong>No 2017–2023 rules for this fighter type</strong><p>This fighter type exists in the 2026 edition. The 2017–2023 rules data has no entry for it, and 2026 numbers are not included.</p></div>` : ''}
        ${u.rulesPending ? `<div class="pending" role="note"><span class="pt">Rules in ${h(u.rulesPending)}; not in this app's data</span><strong>No profile in this app's data yet</strong><p>This fighter type is from ${h(u.rulesPending)}, a 2017-edition book, not a 2026-only type. The rules are published in that book; this app's data does not include them yet.</p></div>` : ''}
        ${u.reportedRules ? `<div class="edition-note" role="note"><span class="pt">${h(u.reportedRules.label)}</span><p>${h(u.reportedRules.text)}</p>${u.reportedRules.sources && u.reportedRules.sources.length ? `<p class="src">${u.reportedRules.sources.map(x => x.url ? ext(x.url, x.title) : h(x.title)).join(' · ')}</p>` : ''}</div>` : ''}
        ${(u.editionNotes || []).map(n => `<div class="edition-note" role="note"><span class="pt">Edition note · ${h(n.label)}</span><p>${h(n.text)}</p>${n.sources && n.sources.length ? `<p class="src">${n.sources.map(s => s.url ? ext(s.url, s.title) : h(s.title)).join(' · ')}</p>` : ''}</div>`).join('')}
      </div></div>
      ${u.specialRules && u.specialRules.length ? `<h2>Special rules <span class="count">${u.specialRules.length}</span> <span class="edb">2017–2023 rules</span></h2>${namedList(u.specialRules)}` : ''}
      ${u.skills && u.skills.length ? `<h2>Skills <span class="count">${u.skills.length}</span></h2>${namedList(u.skills)}` : ''}
      ${u.wargearList && u.wargearList.length && !armingRepeated(u) ? wargearBlock(u) : ''}
      ${u.background ? `<h2>Background</h2>${paras(u.background)}` : ''}
      ${u.quotes.length ? `<h2>From the kit text</h2>${u.quotes.map(x => `<blockquote>${h(x.text)}<footer>${h((M.kits[u.gang + '/' + x.kit] || {}).title || '')}</footer></blockquote>`).join('')}` : ''}
      ${u.buildOptions.length ? `<h2>Build options in the kit</h2><p class="muted">Kit contents as listed on the product. A green bar means a separate photo of that option exists.</p>
      <ul class="opts">${u.buildOptions.map(b => `<li class="${b.photographed ? 'ph' : ''}"><div class="ot">${h(b.text)}</div><div class="om">${h(b.kitTitle)} · ${b.photographed ? '<span class="ok">Photographed</span>' : 'Not photographed separately'}${b.filterable === false ? ' · <span class="warn">not official text, not used for filters</span>' : ''}</div>${b.note ? `<div class="on">${h(b.note)}</div>` : ''}</li>`).join('')}</ul>` : ''}
      ${u.wargear.length ? `<h2>Wargear tags <span class="count">${u.wargear.length}</span></h2><div class="chips tight">${u.wargear.map(w => `<a class="tag brass lk" href="#/wargear/${h(w)}">${h(M.wargear[w] ? M.wargear[w].name : w)}</a>`).join('')}</div>` : ''}
      ${pend.length ? `<div class="stillbox" role="note"><span class="pt">Still to come</span><p>${pend.map(p => h(p[1].toLowerCase())).join(', ')}. ${h(u.n26Only ? 'These are not available for 2026-only fighter types.' : u.rulesPending ? `These are not in this app's data yet; the rules are published in ${u.rulesPending}.` : 'The rules data does not include these for this entry yet.')}</p></div>` : ''}
      <h2>Sources</h2><dl class="kv"><dt>Type</dt><dd>${!u.type ? '—' : tsrc ? ({ gallery: 'From the kit text', 'game-design': 'From the 2017–2023 rules data', external: 'Cited below' }[tsrc.kind]) : 'From the kit text'}</dd><dt>Rules</dt><dd>${h(ED.label || '2017–2023 rules')}</dd></dl>${srcList(unitSources)}`, unitTitle(u), !q.keepfocus);
  }

  /* ---------- wargear ---------- */
  const WPAGE = 60;
  function wargearIndex(q) {
    const f = { q: q.q || '', cat: WG_CATS.some(c => c[0] === q.cat) ? q.cat : '', cost: COST_BANDS.some(c => c[0] === q.cost) ? q.cost : '' };
    render(`<p class="kicker">Reference</p><h1>Wargear</h1><p class="lede">${M.wargearList.length} entries (${M.wargearList.filter(w => (w.profile || []).length).length} with a weapon profile) from the ${h(ED.label || '2017–2023 rules')}: weapons, armour and gear, with traits, costs, availability and the fighters who can take each.</p>
      <form class="filters panel one" data-act="wfilter" role="search" aria-label="Filter wargear"><div class="field wide"><label for="wg-q">Search wargear</label><input id="wg-q" name="q" type="search" value="${h(f.q)}" placeholder="Name or trait, e.g. plasma, Rending" autocomplete="off"></div><div class="field"><label for="wg-cat">Category</label><select id="wg-cat" name="cat" data-act="wsel"><option value="">All categories</option>${WG_CATS.map(c => `<option value="${c[0]}"${c[0] === f.cat ? ' selected' : ''}>${h(c[1])}</option>`).join('')}</select></div><div class="field"><label for="wg-cost">Cost</label><select id="wg-cost" name="cost" data-act="wsel"><option value="">${COST_BANDS[0][1]}</option>${COST_BANDS.slice(1).map(c => `<option value="${c[0]}"${c[0] === f.cost ? ' selected' : ''}>${h(c[1])}</option>`).join('')}</select></div></form>
      <div class="resbar"><span id="wg-count" role="status"></span></div><div id="wg-res"></div>`, 'Wargear', !q.keepfocus);
    drawWargear(f, false);
  }
  const wgText = new Map(M.wargearList.map(w => [w.id, C.norm([w.name].concat(w.aliases || [], (w.traits || []).map(t => t.name)).join(' '))]));
  // Wargear index filters (N-d). Categories come from the equipment-list section names on the fighter pages.
  const readWargearForm = () => { const fm = $('form[data-act=wfilter]'); if (!fm) return { q: '' }; const g = n => (fm.querySelector(`[name=${n}]`) || {}).value || ''; return { q: g('q'), cat: g('cat'), cost: g('cost') }; };
  const WG_CATS = [['weapons', 'Weapons', /weapons?$|weapon attachments|augmetic|hand held/i], ['grenades', 'Grenades', /grenades/i], ['armour', 'Armour', /armour/i],
    ['equipment', 'Equipment and gear', /equipment|accessor/i], ['vehicles', 'Vehicles and vehicle upgrades', /vehicle/i], ['beasts', 'Exotic beasts', /exotic beast/i]];
  const wgCat = (() => { const m = new Map();
    M.unitList.forEach(u => (u.wargearList || []).forEach(r => { if (!r.wargear) return; const sec = String(r.note || '').split(' · ')[0].trim();
      const c = WG_CATS.find(x => x[2].test(sec)); if (c && !m.has(r.wargear)) m.set(r.wargear, c[0]); }));
    return m; })();
  const COST_BANDS = [['', 'Any cost'], ['0-19', 'Under 20 credits'], ['20-49', '20–49 credits'], ['50-99', '50–99 credits'], ['100+', '100 credits or more'], ['none', 'No cost listed']];
  const inBand = (c, b) => b === 'none' ? c == null : c != null && (b === '0-19' ? c < 20 : b === '20-49' ? c >= 20 && c < 50 : b === '50-99' ? c >= 50 && c < 100 : b === '100+' ? c >= 100 : true);
  function drawWargear(f, announce, more) {
    const ts = C.tokens(f.q || '');
    const res = M.wargearList.filter(w => ts.every(t => wgText.get(w.id).includes(t)) && (!f.cat || wgCat.get(w.id) === f.cat) && (!f.cost || inBand(w.cost, f.cost))).sort((a, b) => C.sp(a.name).localeCompare(C.sp(b.name)));
    const k = key(); if (more) limits[k] = (limits[k] || WPAGE) + WPAGE; else if (announce) limits[k] = WPAGE;
    const lim = limits[k] || WPAGE;
    $('#wg-count').textContent = plural(res.length, 'wargear entry', 'wargear entries') + ((f.q || f.cat || f.cost) ? ' match' : '');
    $('#wg-res').innerHTML = res.length ? `<h2 class="sr">Wargear results</h2><div class="grid cards">${res.slice(0, lim).map(w => `<a class="card panel" href="#/wargear/${h(w.id)}"><span class="bd"><h3>${h(w.name)}</h3><span class="sub">${[w.cost != null ? w.cost + ' credits' : '', w.rarity || ''].filter(Boolean).join(' · ') || 'No cost listed'}</span><span class="tags">${w.profile && w.profile.length ? '<span class="tag">Profile</span>' : ''}${(w.traits || []).some(t => /flagged uncertain/.test(t.name)) ? '<span class="tag warn">Data flag</span>' : ''}</span></span></a>`).join('')}</div>` +
      (res.length > lim ? `<div class="more"><button type="button" class="btn primary" data-act="wmore">Show ${Math.min(WPAGE, res.length - lim)} more (${res.length - lim} left)</button></div>` : '') : '<div class="empty panel">No wargear matches.</div>';
    if (announce) say($('#wg-count').textContent);
  }
  function wargearPage(id) {
    const w = M.wargear[id];
    if (!w) return notFound();
    const tr = w.traits || [];
    const text = tr.filter(t => t.name === 'Rules text'), restr = tr.filter(t => t.name === 'Restriction'), cnote = tr.filter(t => t.name === 'Cost note');
    const notes = tr.filter(t => /^Data note/.test(t.name)), opts = tr.filter(t => /^Option: /.test(t.name));
    const kw = tr.filter(t => !text.includes(t) && !restr.includes(t) && !cnote.includes(t) && !notes.includes(t) && !opts.includes(t));
    const users = M.unitList.filter(u => u.wargear.includes(id));
    const flagged = notes.filter(n => /flagged uncertain/i.test(n.name) || /uncertain|no armoury profile/i.test(n.text || ''));
    render(`<nav class="crumbs" aria-label="Breadcrumb"><a href="#/wargear">Wargear</a></nav><p class="kicker">Wargear <span class="edb">2017–2023 rules</span></p><h1>${h(w.name)}</h1>
      <dl class="kv">${w.cost != null ? `<dt>Cost</dt><dd><b class="costv">${h(w.cost)} credits</b></dd>` : ''}${w.rarity ? `<dt>Availability</dt><dd>${h(w.rarity)}</dd>` : ''}${(w.aliases || []).length ? `<dt>Also called</dt><dd>${w.aliases.map(h).join(', ')}</dd>` : ''}</dl>
      ${(w.profile || []).map(p => `<h2>${h(p.name || 'Profile')}</h2>${statLine(p.stats || [], (p.name || w.name) + ' profile')}`).join('')}
      ${flagged.length ? `<div class="flagbox" role="note"><span class="pt">Data flag</span><ul>${flagged.map(n => `<li>${h(n.text)}</li>`).join('')}</ul></div>` : ''}
      ${text.map(t => `<div class="wtext">${paras(t.text)}</div>`).join('')}
      ${restr.map(t => `<p class="restr"><strong>Restriction:</strong> ${h(t.text)}</p>`).join('')}${cnote.map(t => `<ul class="cnotes">${costNoteLines(t.text).map(x => `<li>${h(x)}</li>`).join('')}</ul>`).join('')}
      ${kw.length ? `<h2>Traits</h2>${namedList(kw)}` : ''}
      ${opts.length ? `<h2>Options</h2><ul class="wl">${opts.map(o => `<li><span class="wn">${h(o.name.replace(/^Option: /, ''))}</span><span class="wc">${o.text && /^\+?\d+$/.test(o.text.trim()) ? h(o.text.trim().replace(/^\+?/, '+')) + ' cr' : ''}</span>${o.text && !/^\+?\d+$/.test(o.text.trim()) ? `<span class="wr">${h(o.text)}</span>` : ''}</li>`).join('')}</ul>` : ''}
      ${notes.filter(n => !flagged.includes(n)).map(n => `<p class="muted">${h(n.text)}</p>`).join('')}
      ${!(w.profile || []).length && !tr.length ? `<p class="muted noprof">Profile not yet listed for ${h(w.name)}.</p>` : ''}
      <h2>Fighters who can take it <span class="count">${users.length}</span></h2>${users.length ? `<div class="chips tight">${users.slice(0, 40).map(u => `<a class="tag lk" href="#/unit/${h(u.id)}">${h(u.name)}</a>`).join('')}</div>${users.length > 40 ? `<p><a href="#/units?wargear=${h(id)}">See all ${users.length} in the fighters list</a></p>` : `<p><a href="#/units?wargear=${h(id)}">Open as a fighters filter</a></p>`}` : '<p class="muted">No fighter entry lists this item.</p>'}
      ${srcList(w.sources)}`, `Wargear · ${w.name}`);
  }

  /* ---------- for hire ---------- */
  const SEGS = [['#/hired-guns', 'Hired Guns', 'hired-gun'], ['#/bounty-hunters', 'Bounty Hunters', 'bounty-hunter'], ['#/dramatis-personae', 'Dramatis Personae', 'dp']];
  function segNav(cur) { return `<nav class="chips" aria-label="For hire sections">${SEGS.map(([href, l], i) => `<a class="chip" href="${href}"${i === cur ? ' aria-current="page"' : ''}>${l}</a>`).join('')}</nav>`; }
  function groupedHire(list) {
    const groups = new Map();
    const put = (k, u) => { if (!groups.has(k)) groups.set(k, []); groups.get(k).push(u); };
    list.forEach(u => { const t = C.tieOf(u); put(t && M.gangs[t] ? 't:' + t : C.isGeneral(u) ? 'a' : 'g:' + u.gang, u); });
    const order = k => k === 'a' ? 0 : k.startsWith('t:') ? 1 + REAL.findIndex(g => g.id === k.slice(2)) : 100 + REAL.findIndex(g => g.id === k.slice(2));
    return [...groups].sort((a, b) => order(a[0]) - order(b[0])).map(([k, l]) => {
      const head = k === 'a' ? 'Open to any gang' : k.startsWith('t:') ? 'Tied to ' + gname(k.slice(2)) : 'Listed with ' + gname(k.slice(2)) + ' (no tie stated)';
      return `<h2>${h(head)} <span class="count">${l.length}</span></h2><div class="grid cards">${l.sort((a, b) => a.name.localeCompare(b.name)).map(unitCard).join('')}</div>`;
    }).join('');
  }
  function hireView(cat, title, intro, extra) {
    const list = C.unitsFor(M, cat);
    render(`<p class="kicker">For hire</p><h1>${h(title)} <span class="count">${list.length}</span></h1><p class="lede">${h(intro)}</p>${segNav(cat === 'hired-gun' ? 0 : 1)}${extra || ''}
      ${list.length ? groupedHire(list) : pending(title, 'No entries yet.')}`, title);
  }
  function dramatis() {
    const e = dpList;
    render(`<p class="kicker">For hire</p><h1>Dramatis Personae <span class="count">${e.length}</span></h1>
      <p class="lede">Named characters with their own rules, taken from the rules data and from the Dramatis Personae list published by Games Workshop.</p>${segNav(2)}
      ${NC.dramatis.source ? `<p class="muted">Games Workshop list: ${ext(NC.dramatis.source.url, NC.dramatis.source.title)}</p>` : ''}
      ${(NC.dramatis.missing || []).length ? `<div class="edition-note" role="note"><span class="pt">Also on the Games Workshop list</span><p>${NC.dramatis.missing.length} more Dramatis Personae are named on that list but have no rules in the data in this app, so they have no entry here: ${h(NC.dramatis.missing.join(', '))}.</p></div>` : ''}
      ${e.length ? groupedHire(e) : pending('Dramatis Personae', 'No entries yet. Games Workshop publishes a Dramatis Personae list (Necromunda\'s Most Wanted); this section fills as that data is added.')}`, 'Dramatis Personae');
  }

  /* ---------- photos ---------- */
  const PHPAGE = 48;
  function photosView(q) {
    const f = { q: q.q || '', gang: M.gangs[q.gang] ? q.gang : '', kind: C.KINDS[q.kind] ? q.kind : '', certain: q.certain === '1' };
    render(`<p class="kicker">Archive</p><h1>Photo archive</h1><p class="lede">Every checked photo, with its label, what it shows and where it came from. Gangs without photos are not listed here.</p>
      <form class="filters panel" data-act="pfilter" role="search" aria-label="Filter photos">
        <div class="field wide"><label for="p-q">Search captions</label><input id="p-q" name="q" type="search" value="${h(f.q)}" placeholder="e.g. hammer, Neotek" autocomplete="off"></div>
        <div class="field"><label for="p-gang">Gang</label><select id="p-gang" name="gang"><option value="">All gangs</option>${M.gangList.filter(g => g.images.length).map(g => `<option value="${h(g.id)}"${g.id === f.gang ? ' selected' : ''}>${h(g.name)}</option>`).join('')}</select></div>
        <div class="field"><label for="p-kind">Shows</label><select id="p-kind" name="kind"><option value="">Everything</option>${Object.entries(C.KINDS).map(([k, l]) => `<option value="${k}"${k === f.kind ? ' selected' : ''}>${h(l)}</option>`).join('')}</select></div>
        <div class="field"><span class="check"><input id="p-cert" name="certain" type="checkbox" value="1"${f.certain ? ' checked' : ''}><label for="p-cert" style="letter-spacing:.06em">Hide uncertain IDs</label></span></div>
      </form><div class="resbar"><span id="p-count" role="status"></span><button type="button" class="btn" data-act="pclear">Clear filters</button></div><div id="p-res"></div>`, 'Photo archive', !q.keepfocus);
    drawPhotos(f, false);
  }
  function drawPhotos(f, announce, more) {
    const res = C.filterPhotos(M, f);
    const k = key(); if (more) limits[k] = (limits[k] || PHPAGE) + PHPAGE; else if (announce) limits[k] = PHPAGE;
    const lim = limits[k] || PHPAGE;
    $('#p-count').textContent = plural(res.length, 'photo');
    $('#p-res').innerHTML = res.length ? `<div class="photos">${res.slice(0, lim).map(i => photoFig(i)).join('')}</div>` + (res.length > lim ? `<div class="more"><button type="button" class="btn primary" data-act="pmore">Show ${Math.min(PHPAGE, res.length - lim)} more (${res.length - lim} left)</button></div>` : '') : '<div class="empty panel">No photo matches.</div>';
    if (announce) say($('#p-count').textContent);
  }
  function readPhotoForm() {
    const d = new FormData($('form[data-act=pfilter]'));
    return { q: d.get('q') || '', gang: d.get('gang') || '', kind: d.get('kind') || '', certain: d.get('certain') === '1' };
  }
  const allImages = [].concat.apply([], M.gangList.map(g => g.images));
  function photo(id) {
    const im = M.images[id]; if (!im) return notFound();
    const k = M.kits[im.gang + '/' + im.kit];
    const seq = M.gangs[im.gang].images.map(x => x.id); const i = seq.indexOf(im.id);
    const prev = seq[i - 1], next = seq[i + 1];
    const us = M.unitList.filter(u => u.images.includes(im.id));
    const c = im.credit || {};
    const big = im.large || { file: im.file, width: im.width, height: im.height };
    render(`<nav class="crumbs" aria-label="Breadcrumb"><a href="#/photos">Photos</a><span aria-hidden="true">/</span><a href="#/gang/${h(im.gang)}?tab=kits">${h(gname(im.gang))}</a>${k ? `<span aria-hidden="true">/</span><a href="#/gang/${h(im.gang)}/kit/${h(k.id)}">${h(k.boxName && k.boxName !== 'see caption' ? k.boxName : k.title)}</a>` : ''}</nav>
      <div class="viewer"><figure class="stage${im.lowres ? ' imgplate' : ''}" style="margin:0"><button type="button" class="zoombtn" data-act="lightbox" aria-label="Open full-screen viewer for ${h(im.label)}"><img src="${h(im.file)}" alt="${h(im.label)}" width="${im.width}" height="${im.height}"></button><figcaption class="hint">Tap the photo to zoom. <span class="kbd-hint">Arrow keys move between photos.</span></figcaption></figure>
      <div><p class="kicker">${h(C.KINDS[im.kind] || 'Photo')} · ${i + 1} of ${seq.length} in ${h(gname(im.gang))}</p><h1 style="font-size:clamp(22px,4.5vw,32px)">${h(im.label)}</h1>
        ${im.kind === 'promo' || im.lowres ? `<p class="chips tight">${im.kind === 'promo' ? '<span class="tag warn">Promo card · build unconfirmed</span>' : ''}${im.lowres ? '<span class="tag">Low resolution</span>' : ''}</p>` : ''}
        <dl class="kv">${im.role ? `<dt>Shown as</dt><dd>${h(im.role)}</dd>` : ''}${im.loadout ? `<dt>Carries</dt><dd>${h(im.loadout)}</dd>` : ''}${im.note ? `<dt>Note</dt><dd>${h(im.note)}</dd>` : ''}
          <dt>ID</dt><dd>${im.kind === 'promo' ? '<span class="warn">Promo card; build unconfirmed</span>' : im.uncertain ? '<span class="warn">Identification uncertain (see note)</span>' : '<span class="ok">As labelled on the product page</span>'}</dd><dt>Gang</dt><dd>${h(gname(im.gang))}</dd></dl>
        <h2>Photo source</h2>${(c.provenance || []).map(p => `<p class="muted">${h(p)}</p>`).join('')}
        ${c.photoSource ? `<ul class="opts"><li class="ph"><div class="ot">${ext(c.photoSource.link.url, c.photoSource.link.label)}</div><div class="om">${h(c.photoSource.link.site)} · source page for this photo</div></li></ul>
        ${(c.links || []).length > 1 ? `<h3 class="grp">Also see (other pages for this kit)</h3><ul class="opts">${c.links.filter(l => l.url !== c.photoSource.link.url).map(l => `<li><div class="ot">${ext(l.url, l.label)}</div><div class="om">${h(l.site)}</div></li>`).join('')}</ul>` : ''}`
        : `<p class="muted">${(c.links || []).length ? 'The page that supplied this exact photo is not recorded. It is one of the pages for this kit:' : ''}</p><ul class="opts">${(c.links || []).map(l => `<li><div class="ot">${ext(l.url, l.label)}</div><div class="om">${h(l.site)}</div></li>`).join('') || '<li>Source not recorded</li>'}</ul>`}
        <p class="credit">Kit: ${h(c.kit || '')}</p>
        ${us.length ? `<h2>Fighters shown</h2><div class="grid">${us.map(unitCard).join('')}</div>` : ''}
      </div></div>
      <nav class="pager" aria-label="Photo navigation">${prev ? `<a class="btn" href="#/photo/${h(prev)}" rel="prev">‹ Previous</a>` : '<span class="btn off" aria-disabled="true">‹ Previous</span>'}<span class="pos">${i + 1} / ${seq.length}</span>${next ? `<a class="btn" href="#/photo/${h(next)}" rel="next">Next ›</a>` : '<span class="btn off" aria-disabled="true">Next ›</span>'}</nav>`, `Photo · ${im.label}${photoDupLabel(im)}`);
    main.dataset.large = JSON.stringify({ id: im.id, file: big.file, label: im.label });
  }

  /* ---------- lightbox: zoom, pan, swipe ---------- */
  let lb = null;
  function openLightbox(id) {
    const im = M.images[id]; if (!im) return;
    const seq = M.gangs[im.gang].images; let idx = seq.findIndex(x => x.id === id);
    const opener = document.activeElement;
    const el = document.createElement('div'); el.className = 'lightbox'; el.setAttribute('role', 'dialog'); el.setAttribute('aria-modal', 'true'); el.setAttribute('aria-label', 'Photo viewer');
    el.innerHTML = `<div class="lb-bar"><span class="lb-title"></span><button type="button" class="lb-x" aria-label="Close viewer">✕</button></div><div class="lb-stage"><img alt="" draggable="false"></div>
      <div class="lb-nav"><button type="button" class="btn" data-lb="prev" aria-label="Prev">‹ Prev</button><span class="lb-hint">Double-tap to zoom · swipe or arrow keys to move · Esc closes</span><button type="button" class="btn" data-lb="next" aria-label="Next">Next ›</button></div>`;
    document.body.appendChild(el); document.body.classList.add('lb-open');
    const img = $('img', el), stage = $('.lb-stage', el);
    let sc = 1, tx = 0, ty = 0;
    const apply = () => { img.style.transform = `translate(${tx}px,${ty}px) scale(${sc})`; stage.classList.toggle('zoomed', sc > 1); };
    const show = n => { idx = (n + seq.length) % seq.length; const x = seq[idx]; sc = 1; tx = ty = 0; apply(); img.dataset.small = x.file; img.src = (x.large || x).file; img.alt = x.label; $('.lb-title', el).textContent = x.label + ' (' + (idx + 1) + ' of ' + seq.length + ')'; };
    const close = () => { el.remove(); document.body.classList.remove('lb-open'); document.removeEventListener('keydown', keyAll, true); lb = null; if (opener && opener.focus) opener.focus(); };
    const onKey = e => { if (e.key === 'Escape') { e.preventDefault(); close(); } else if (e.key === 'ArrowLeft') { e.preventDefault(); show(idx - 1); } else if (e.key === 'ArrowRight') { e.preventDefault(); show(idx + 1); } else if (e.key === '+' || e.key === '=') { sc = Math.min(4, sc + .5); apply(); } else if (e.key === '-') { sc = Math.max(1, sc - .5); if (sc === 1) tx = ty = 0; apply(); } };
    // Keep Tab inside the viewer (it is a modal dialog).
    const trapTab = e => { if (e.key !== 'Tab') return; const f = $$('button:not([disabled]), a[href], [tabindex]:not([tabindex="-1"])', el).filter(x => x.offsetParent !== null);
      if (!f.length) return; const i = f.indexOf(document.activeElement); e.preventDefault();
      f[e.shiftKey ? (i <= 0 ? f.length - 1 : i - 1) : (i === f.length - 1 || i < 0 ? 0 : i + 1)].focus(); };
    const keyAll = e => { trapTab(e); if (!e.defaultPrevented) onKey(e); };
    document.addEventListener('keydown', keyAll, true);
    $('.lb-x', el).addEventListener('click', close);
    // SH-B: pointer capture makes the stage the click target even when the picture itself was clicked, so compare the click point with the picture's
    // visible rectangle: a click on the picture does nothing (a double-click zooms); only a click on the dark backdrop around it closes the viewer.
    const onPicture = e => { const r = img.getBoundingClientRect(); const k = Math.min(r.width / (img.naturalWidth || r.width), r.height / (img.naturalHeight || r.height));
      const dw = (img.naturalWidth || r.width) * k, dh = (img.naturalHeight || r.height) * k; const x0 = r.left + (r.width - dw) / 2, y0 = r.top + (r.height - dh) / 2;
      return e.clientX >= x0 && e.clientX <= x0 + dw && e.clientY >= y0 && e.clientY <= y0 + dh; };
    el.addEventListener('click', e => { const b = e.target.closest('[data-lb]'); if (b) show(idx + (b.dataset.lb === 'next' ? 1 : -1)); else if (e.target === stage && !onPicture(e)) { if (Date.now() - dragEnd < 400) return; close(); } });
    // SH-A: touch double-taps are handled by the tap timer in pointerup below; the browser's follow-on dblclick (pointerType 'touch') must not toggle the zoom back.
    stage.addEventListener('dblclick', e => { if (e.pointerType === 'touch' || (e.sourceCapabilities && e.sourceCapabilities.firesTouchEvents) || Date.now() - lastTouchTap < 700) return; if (sc > 1) { sc = 1; tx = ty = 0; } else sc = 2.5; apply(); });
    stage.addEventListener('wheel', e => { e.preventDefault(); sc = Math.min(4, Math.max(1, sc - e.deltaY * .002)); if (sc === 1) tx = ty = 0; apply(); }, { passive: false });
    let dragEnd = 0;
    let lastTouchTap = 0;
    const pts = new Map(); let startX = 0, startY = 0, startD = 0, startSc = 1, moved = false, lastTap = 0;
    stage.addEventListener('pointerdown', e => { stage.setPointerCapture(e.pointerId); pts.set(e.pointerId, e); startX = e.clientX; startY = e.clientY; moved = false; if (pts.size === 2) { const [a, b] = [...pts.values()]; startD = Math.hypot(a.clientX - b.clientX, a.clientY - b.clientY); startSc = sc; } });
    stage.addEventListener('pointermove', e => {
      if (!pts.has(e.pointerId)) return; const prev = pts.get(e.pointerId); pts.set(e.pointerId, e);
      if (pts.size === 2) { const [a, b] = [...pts.values()]; sc = Math.min(4, Math.max(1, startSc * Math.hypot(a.clientX - b.clientX, a.clientY - b.clientY) / startD)); if (sc === 1) tx = ty = 0; apply(); moved = true; }
      else if (sc > 1) { tx += e.clientX - prev.clientX; ty += e.clientY - prev.clientY; apply(); moved = true; }
    });
    const end = e => {
      if (!pts.has(e.pointerId)) return; pts.delete(e.pointerId);
      const dx = e.clientX - startX, dy = e.clientY - startY;
      if (Math.abs(dx) > 6 || Math.abs(dy) > 6) dragEnd = Date.now();
      if (pts.size === 0 && sc === 1 && Math.abs(dx) > 50 && Math.abs(dx) > Math.abs(dy) * 1.5) show(idx + (dx < 0 ? 1 : -1));
      else if (!moved && Math.abs(dx) < 6 && Math.abs(dy) < 6 && e.pointerType === 'touch') { const t = Date.now(); if (t - lastTap < 320) { if (sc > 1) { sc = 1; tx = ty = 0; } else sc = 2.5; apply(); lastTap = 0; } else lastTap = t; } if (e.pointerType === 'touch') lastTouchTap = Date.now();
    };
    stage.addEventListener('pointerup', end); stage.addEventListener('pointercancel', end);
    show(idx); lb = { close, el }; $('.lb-x', el).focus();
  }

  /* ---------- search ---------- */
  const TYPES = [['', 'All'], ['unit', 'Fighters'], ['gang', 'Gangs'], ['wargear', 'Wargear'], ['kit', 'Kits'], ['photo', 'Photos']];
  const SPAGE = 60;
  function searchView(q) {
    const type = TYPES.some(t => t[0] === q.type) ? q.type : '';
    render(`<p class="kicker">Search</p><h1>Search</h1>
      <form class="bigsearch" role="search" aria-label="Search everything" data-act="searchform" style="margin-top:12px"><label for="q-s" class="sr">Search everything</label><input id="q-s" name="q" type="search" value="${h(q.q || '')}" placeholder="Fighter, weapon, kit or photo" autocomplete="off" enterkeyhint="search"><button type="submit">Go</button></form>
      <div class="chips" role="group" aria-label="Result type">${TYPES.map(([t, l]) => `<button type="button" class="chip" data-type="${t}" aria-pressed="${t === type}">${l}</button>`).join('')}</div>
      <div class="resbar"><span id="s-count" role="status"></span></div><div id="s-res"></div>`, 'Search', false);
    const inp = $('#q-s'); inp.focus(); inp.setSelectionRange(inp.value.length, inp.value.length);
    drawSearch(q.q || '', type, false);
  }
  const TICON = { unit: 'units', gang: 'gangs', wargear: 'wargear', kit: 'kit', photo: 'photos' };
  const TLABEL = { unit: 'Fighter', gang: 'Gang', wargear: 'Wargear', kit: 'Kit', photo: 'Photo' };
  function drawSearch(qs, type, announce, more) {
    const res = C.search(INDEX, qs, { type: type || undefined });
    const k = key() + '|s'; if (more) limits[k] = (limits[k] || SPAGE) + SPAGE; else if (announce) limits[k] = SPAGE;
    const lim = limits[k] || SPAGE; const shown = res.slice(0, lim);
    $('#s-count').textContent = qs.trim() ? plural(res.length, 'result') + (res.length > shown.length ? ', showing ' + shown.length : '') : 'Type to search fighters, wargear, kits and photos.';
    $('#s-res').innerHTML = shown.length ? `<h2 class="sr">Results</h2><div class="grid cards">${shown.map(e => `<a class="card panel" href="${h(e.href)}">${e.thumb ? `<span class="th"><img src="${h(e.thumb)}" alt="" loading="lazy" width="84" height="84"></span>` : `<span class="th none" aria-hidden="true">${svg(TICON[e.type] || 'photos')}</span>`}<span class="bd"><span class="tag">${h(TLABEL[e.type])}</span><h3>${h(e.title)}</h3><span class="sub">${h(e.sub)}</span></span></a>`).join('')}</div>` +
      (res.length > shown.length ? `<div class="more"><button type="button" class="btn primary" data-act="smore">Show ${Math.min(SPAGE, res.length - shown.length)} more (${res.length - shown.length} left)</button></div>` : '')
      : (qs.trim() ? '<div class="empty panel">Nothing found. Try a shorter word, a weapon name, or a gang.</div>' : '');
    if (announce) say($('#s-count').textContent);
  }

  /* ---------- about ---------- */
  function about() {
    render(`<p class="kicker">About</p><h1>Sources & edition</h1>
      <h2 id="edition">Rules edition</h2><div class="notice"><strong>${h(ED.short || '')}.</strong> ${h(ED.detail || '')}</div><p>${h(ED.n26 || '')}</p><p class="muted">${h(ED.terms || '')}</p>
      <h2>Covered now</h2><ul class="opts">${M.gangList.filter(g => !g.pseudo).map(g => `<li class="${g.images.length ? 'ph' : ''}"><div class="ot"><a href="#/gang/${h(g.id)}">${h(g.name)}</a></div><div class="om">${M.unitList.filter(u => u.gang === g.id).length} fighter entries · ${g.images.length ? g.kits.length + ' kits · ' + g.images.length + ' photos' : 'No verified photos yet'}</div></li>`).join('')}</ul>
      <h2>How to read the data</h2><p>Stats, costs, skills, rules and wargear come from the rules data. Where the data flags a doubt (for example a value that differs between sources), the entry shows a <span class="warn">Data flag</span>. Where a photo may not show the build it is labelled with, the app says <span class="warn">Identification uncertain</span>. Fields without data say so.</p>
      <h2>Spelling</h2><p>Names the sources spell two ways are shown one way here: Autoveyor, Hystrar, Psi-Syndica, Cyber-mastiff and Master of Shadow. Search finds either spelling. Quoted source text is stored unchanged.</p>
      <h2>Install</h2><p>To keep this app on your phone or computer, use your browser's menu: “Add to Home Screen” on a phone, or the install icon in the address bar on a computer. It then opens like an app and works without a connection once it has said “Ready offline”.</p>
      <h2>Photos</h2><p>${nPhotos} photos are shown for this private preview. Each one carries its label and source link. Their licensing must be settled before any public release.</p>
      <h2>Build</h2><dl class="kv"><dt>Build</dt><dd class="mono">${h(NC.build)}</dd><dt>Data</dt><dd>Schema ${h(NC.schemaVersion)}</dd><dt>Offline</dt><dd id="offline-about">${'serviceWorker' in navigator && location.protocol.startsWith('http') ? 'Checking…' : 'Open over https to install'}</dd></dl>`, 'Sources & edition');
    offlineCue();
  }
  function notFound() { render(`<p class="kicker">404</p><h1>Page not found</h1><p class="lede">That address does not match any page in this app. Search for what you were after, or pick a section.</p>
      <form class="bigsearch" role="search" aria-label="Search" data-act="bigsearch"><label class="sr" for="nf-q">Search</label><input id="nf-q" type="search" name="q" placeholder="Fighter, weapon, gang or kit" autocomplete="off" enterkeyhint="search"><button class="btn primary" type="submit">Search</button></form>
      <h2 style="margin-top:20px">Where to next</h2><div class="grid cards"><a class="card panel" href="#/gangs"><span class="bd"><h3>Gangs</h3><span class="sub">All gangs and their fighters</span></span></a><a class="card panel" href="#/units"><span class="bd"><h3>Fighters</h3><span class="sub">Filter by gang, kind, role or wargear</span></span></a><a class="card panel" href="#/wargear"><span class="bd"><h3>Wargear</h3><span class="sub">Weapon and equipment profiles</span></span></a><a class="card panel" href="#/"><span class="bd"><h3>Home</h3><span class="sub">Back to the start</span></span></a></div>`, 'Page not found', true, true); }

  /* ---------- offline status ---------- */
  function offlineCue() {
    const cue = $('#offline-cue'), ab = $('#offline-about');
    const set = (txt, ok) => { if (cue) { cue.textContent = txt; cue.className = 'tag ' + (ok ? 'ok' : ''); } if (ab) ab.textContent = txt; };
    if (!('serviceWorker' in navigator) || !location.protocol.startsWith('http')) { set('Offline needs https', false); return; }
    if (!window.caches) { set('Offline not available', false); return; }
    caches.has('nc-' + NC.build).then(has => set(has && navigator.serviceWorker.controller ? 'Ready offline' : 'Preparing offline copy…', has && !!navigator.serviceWorker.controller)).catch(() => set('Offline status unknown', false));
  }

  /* ---------- router ---------- */
  history.scrollRestoration = 'manual';
  let curKey = '', curParts = [], scrollPos = {};
  const BH_NOTE = `<div class="edition-note" role="note"><span class="pt">Edition note · 2026</span><p>Bounty Hunters have no rules in the 2026 books; named characters are in Necromunda's Most Wanted, a free PDF from Games Workshop. The entries here use the 2017–2023 rules data.</p><p class="src">Source: <a href="https://www.tabletopbattles.com/tabletop-battles-reviews-gangs-of-the-underhive-outlands" target="_blank" rel="noopener">Tabletop Battles: Gangs of the Underhive &amp; Outlands review (24 Aug 2026)</a>.</p></div>`;
  function route() {
    const r = parse(); const [a, b, c, d] = r.parts;
    markNav(r);
    document.body.classList.toggle('on-search', r.parts[0] === 'search');
    const prevParts = curParts; curParts = r.parts; curKey = location.hash;
    const visited = !!(history.state && history.state.nc);
    const tabOnly = a === 'gang' && !c && prevParts[0] === 'gang' && prevParts[1] === b && !!$('[data-gang]', main);
    if (lb) lb.close();
    if (r.bad) notFound();
    else if (!a) home();
    else if (a === 'gangs') gangs();
    else if (a === 'gang' && c === 'kit') kitPage(b, d);
    else if (a === 'gang') gang(b, r.q.tab, r.q);
    else if (a === 'units') unitsView(r.q);
    else if (a === 'unit') unit(b, r.q);
    else if (a === 'wargear' && b) wargearPage(b);
    else if (a === 'wargear') wargearIndex(r.q);
    else if (a === 'hired-guns') hireView('hired-gun', 'Hired Guns', 'Hired guns grouped by the house each is tied to, then those any gang can hire. Hangers-on and House Agents are on each house page and in the fighters list.');
    else if (a === 'bounty-hunters') hireView('bounty-hunter', 'Bounty Hunters', 'Generic and named bounty hunters, grouped by the house each is tied to.', BH_NOTE);
    else if (a === 'dramatis-personae') dramatis();
    else if (a === 'photos') photosView(r.q);
    else if (a === 'photo') photo(r.parts.slice(1).join('/'));
    else if (a === 'search') searchView(r.q);
    else if (a === 'about') about();
    else notFound();
    if (!tabOnly) {
      if (visited && scrollPos[curKey] != null) window.scrollTo(0, scrollPos[curKey]); else window.scrollTo(0, 0);
    }
    if (!visited) history.replaceState({ nc: 1 }, '');
    backTop();
  }
  window.addEventListener('hashchange', route);
  let st = 0;
  window.addEventListener('scroll', () => { if (curKey) scrollPos[curKey] = window.scrollY; if (!st) st = setTimeout(() => { st = 0; backTop(); }, 120); }, { passive: true });

  /* ---------- events ---------- */
  let tmr;
  const hash = (base, f) => { const p = new URLSearchParams(); Object.entries(f).forEach(([k, v]) => { if (v) p.set(k, v === true ? '1' : v); }); const s = p.toString(); return base + (s ? '?' + s : ''); };
  document.addEventListener('submit', e => {
    const f = e.target; const act = f.getAttribute('data-act');
    if (!act) return; e.preventDefault();
    const v = (new FormData(f).get('q') || '').trim();
    if (act === 'topsearch' || act === 'bigsearch') { location.hash = '#/search' + (v ? '?q=' + encodeURIComponent(v) : ''); f.reset(); }
    else if (act === 'searchform') { const t = (document.querySelector('.chip[aria-pressed=true]') || {}).dataset; drawSearch(v, t ? t.type : '', true); }
    else if (act === 'ufilter') { const fl = readUnitForm(); setQuery('#/units', fl); drawUnits(fl, true); }
    else if (act === 'pfilter') { const fl = readPhotoForm(); setQuery('#/photos', fl); drawPhotos(fl, true); }
    else if (act === 'wfilter') { const fl = readWargearForm(); setQuery('#/wargear', fl); drawWargear(fl, true); }
  });
  document.addEventListener('input', e => {
    const t = e.target;
    if (t.matches('[data-act=wfind]')) {
      const ts = C.tokens(t.value); let any = false;
      $$('#wlist li').forEach(li => { const ok = ts.every(x => li.dataset.t.includes(x)); li.hidden = !ok; if (ok) any = true; });
      $$('#wlist .wsec').forEach(s => { const vis = $$('li', s).some(li => !li.hidden); s.hidden = !vis; if (ts.length && vis) s.open = true; });
      $('#w-none').hidden = any || !ts.length; return;
    }
    if (t.matches('[data-wg]')) {
      const w = wgByName.get(C.norm(t.value)); const hid = t.form.querySelector('input[name=wargear]');
      // SH4: text that is not a wargear name must not leave an earlier picked wargear filter applied behind the scenes.
      if (w) hid.value = w.id; else hid.value = '';
    }
    const f = t.form; if (!f) return; const act = f.getAttribute('data-act');
    clearTimeout(tmr);
    tmr = setTimeout(() => {
      if (act === 'ufilter') { const fl = readUnitForm(); setQuery('#/units', fl); drawUnits(fl, true); }
      else if (act === 'pfilter') { const fl = readPhotoForm(); setQuery('#/photos', fl); drawPhotos(fl, true); }
      else if (act === 'wfilter') { const fl = readWargearForm(); setQuery('#/wargear', fl); drawWargear(fl, true); }
      else if (act === 'searchform') { const v = t.value; const tt = (document.querySelector('.chip[aria-pressed=true]') || {}).dataset; const type = tt ? tt.type : '';
        const p = new URLSearchParams(); if (v) p.set('q', v); if (type) p.set('type', type); history.replaceState({ nc: 1 }, '', '#/search' + (p.toString() ? '?' + p : '')); curKey = location.hash; drawSearch(v, type, true); }
    }, t.tagName === 'SELECT' || t.type === 'checkbox' ? 0 : 140);
  });
  document.addEventListener('change', e => {
    const t = e.target;
    if (t.matches('[data-act=wsel]')) { const fl = readWargearForm(); setQuery('#/wargear', fl); drawWargear(fl, true); }
    if (t.matches('[data-act=whire]')) { const u = M.units[$('#wlist').dataset.uid]; $('#wlist').innerHTML = wargearRows(u, t.value); const f = $('#w-find'); if (f) f.value = ''; }
  });
  // N-c: 'Show more' moves keyboard focus to the first newly shown item.
  const moreFocus = (sel, fn) => { const before = $$(sel).length; fn(); const items = $$(sel); const nx = items[before]; if (nx) { if (!nx.hasAttribute('tabindex') && nx.tagName !== 'A' && nx.tagName !== 'BUTTON') nx.setAttribute('tabindex', '-1'); nx.focus({ preventScroll: true }); nx.scrollIntoView({ block: 'nearest' }); } };
  document.addEventListener('click', e => {
    const t = e.target.closest('[data-act],[data-type]'); if (!t) return;
    const act = t.dataset.act;
    if (t.matches('.chip[data-type]')) {
      $$('.chip[data-type]').forEach(c => c.setAttribute('aria-pressed', String(c === t)));
      const v = $('#q-s').value; const p = new URLSearchParams(); if (v) p.set('q', v); if (t.dataset.type) p.set('type', t.dataset.type);
      history.replaceState({ nc: 1 }, '', '#/search' + (p.toString() ? '?' + p : '')); curKey = location.hash; drawSearch(v, t.dataset.type, true);
    } else if (act === 'uclear') {
      const fm = $('form[data-act=ufilter]'); fm.reset(); fm.querySelectorAll('input,select').forEach(x => { x.value = ''; });
      setQuery('#/units', {}); drawUnits({}, true); $('#f-q').focus();
    } else if (act === 'pclear') {
      const fm = $('form[data-act=pfilter]'); fm.reset(); fm.querySelectorAll('input[type=search],select').forEach(x => { x.value = ''; }); fm.querySelectorAll('input[type=checkbox]').forEach(x => { x.checked = false; });
      setQuery('#/photos', {}); drawPhotos({}, true); $('#p-q').focus();
        } else if (act === 'umore') { moreFocus('#u-res .card, #u-res a.card', () => drawUnits(readUnitForm(), false, true)); say('Showing more fighters'); }
    else if (act === 'pmore') { moreFocus('#p-res .photos a.img', () => drawPhotos(readPhotoForm(), false, true)); say('Showing more photos'); }
    else if (act === 'wmore') { moreFocus('#wg-res .card', () => drawWargear(readWargearForm(), false, true)); say('Showing more wargear'); }
    else if (act === 'smore') { const tt = (document.querySelector('.chip[aria-pressed=true]') || {}).dataset; moreFocus('#s-res .card', () => drawSearch($('#q-s').value, tt ? tt.type : '', false, true)); say('Showing more results'); }
    else if (act === 'lightbox') { const im = JSON.parse(main.dataset.large || '{}'); openLightbox(im.id); }
    else if (act === 'totop') window.scrollTo({ top: 0, behavior: 'smooth' });
    else if (act === 'reload') { if (window.__waitingSW) window.__waitingSW.postMessage('skipWaiting'); }
    else if (act === 'later') { $('#update').hidden = true; document.body.classList.remove('has-update'); }
  });
  document.addEventListener('keydown', e => {
    if (e.key === '/' && !/^(INPUT|SELECT|TEXTAREA)$/.test(document.activeElement.tagName) && !lb) {
      e.preventDefault(); const inp = window.matchMedia('(min-width:960px)').matches ? $('#q-top') : null;
      if (inp) inp.focus(); else location.hash = '#/search';
    }
    if ((e.key === 'ArrowLeft' || e.key === 'ArrowRight') && location.hash.startsWith('#/photo/') && !lb && !/^(INPUT|SELECT|TEXTAREA)$/.test(document.activeElement.tagName)) {
      const a = document.querySelector(e.key === 'ArrowLeft' ? 'a[rel=prev]' : 'a[rel=next]'); if (a) { location.hash = a.getAttribute('href'); }
    }
  });
  // a photo that fails to load shows a labelled placeholder instead of an empty box
  document.addEventListener('error', e => {
    const im = e.target; if (!im || im.tagName !== 'IMG') return;
    // Lightbox: if the large viewer image fails (for example offline before it was cached), fall back to the 800 px photo.
    if (im.closest('.lightbox')) { const small = im.dataset.small; if (small && im.getAttribute('src') !== small) { im.src = small; return; } }
    const ph = document.createElement('span'); ph.className = 'brokenimg'; ph.setAttribute('role', 'img'); ph.setAttribute('aria-label', 'Photo unavailable' + (im.alt ? ': ' + im.alt : '')); ph.textContent = 'Photo unavailable';
    im.replaceWith(ph);
  }, true);

  /* ---------- offline (PWA) ---------- */
  if ('serviceWorker' in navigator && location.protocol.startsWith('http')) {
    navigator.serviceWorker.register('sw.js').then(reg => {
      const show = w => { window.__waitingSW = w; $('#update').hidden = false; document.body.classList.add('has-update'); };
      if (reg.waiting && navigator.serviceWorker.controller) show(reg.waiting);
      reg.addEventListener('updatefound', () => { const n = reg.installing; n && n.addEventListener('statechange', () => { if (n.state === 'installed' && navigator.serviceWorker.controller) show(n); if (n.state === 'activated') offlineCue(); }); });
      navigator.serviceWorker.ready.then(offlineCue);
    }).catch(() => {});
    let reloaded = false;
    navigator.serviceWorker.addEventListener('controllerchange', () => { if (window.__waitingSW && !reloaded) { reloaded = true; location.reload(); } else offlineCue(); });
  }
  window.NCApp = { route, M, INDEX };
  route();
  }
})();
