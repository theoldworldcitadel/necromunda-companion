#!/usr/bin/env python3
"""Build dist/: index.html (CSS, JS and all JSON data inlined), fonts/, img/, icons/, manifest, sw.js, build.txt.
Data comes only from data/ (see docs/data-schema.md). Run tools/import_galleries.py and tools/build_units.py first
when the galleries change; Game DESIGN's files drop into data/ and need only this script."""
import gzip, hashlib, json, pathlib, re, shutil, subprocess, sys
ROOT = pathlib.Path(__file__).resolve().parent.parent
import os
D = pathlib.Path(os.environ.get('NC_DATA', ROOT / 'data'));
# The merged-data cache is only written by a build of the real data; a test build with NC_DATA/NC_DIST overrides must not overwrite it with fixtures.
CACHE = pathlib.Path(os.environ['NC_CACHE']) if os.environ.get('NC_CACHE') else (ROOT / 'build-cache' if not (os.environ.get('NC_DATA') or os.environ.get('NC_DIST')) else pathlib.Path(__import__('tempfile').mkdtemp(prefix='nc-cache-')))
S = ROOT / 'src'; DIST = pathlib.Path(os.environ.get('NC_DIST', ROOT / 'dist'))
J = lambda p: json.loads((D / p).read_text(encoding='utf-8'))

idx = J('index.json')
gangs = [J(g['file']) for g in idx['gangs']]
units = J(idx['units'])['units']
wargear = J(idx['wargear'])['wargear']
dp = J(idx['dramatisPersonae']) if (D / idx['dramatisPersonae']).exists() else {'entries': []}
# ---- Game DESIGN overlay: files dropped into data/game-design/ (docs/data-schema.md) are merged by id.
# Their non-null fields win; gallery-derived fields (photos, build options) are kept unless they send replacements.
GD = D / 'game-design'
def merge(base, extra, key='id'):
    by = {x[key]: x for x in base}
    for e in extra:
        if e[key] in by:
            tgt = by[e[key]]
            for k, v in e.items():
                if v is not None: tgt[k] = v
        else:
            base.append(e); by[e[key]] = e
    return base
overlay = []
if GD.exists():
    if (GD / 'units.json').exists(): merge(units, json.loads((GD / 'units.json').read_text())['units']); overlay.append('units')
    if (GD / 'wargear.json').exists(): merge(wargear, json.loads((GD / 'wargear.json').read_text())['wargear']); overlay.append('wargear')
    if (GD / 'dramatis-personae.json').exists(): dp = json.loads((GD / 'dramatis-personae.json').read_text()); overlay.append('dramatis-personae')
    for f in sorted((GD / 'gangs').glob('*.json')) if (GD / 'gangs').exists() else []:
        g = json.loads(f.read_text()); g.setdefault('kits', []); g.setdefault('images', []); g.setdefault('sections', []); g.setdefault('notes', [])
        g.setdefault('heroImage', None); g.setdefault('overview', None); g.setdefault('source', {'type': 'rules-data', 'title': 'Rules data, 2017–2023 community copy of the official books'})
        cur = next((x for x in gangs if x['id'] == g['id']), None)
        if cur:
            for k, v in g.items():
                if v not in (None, []) and k not in ('kits', 'images', 'sections', 'source'): cur[k] = v
            cur['kits'] += g['kits']; cur['images'] += g['images']; cur['sections'] += g['sections']
        else: gangs.append(g)
        overlay.append('gang:' + g['id'])
# ---- Dramatis Personae: Game DESIGN's list, plus units that Games Workshop's own list files under Dramatis Personae (data/dp-flags.json, sourced).
DEFAULTS = dict(type=None, tiedTo=None, tieNote=None, buildOptions=[], quotes=[], images=[], wargear=[], summary=None, role=None, profile=None,
                wargearList=None, skills=None, specialRules=None, cost=None, background=None, sources=[], general=False, typeSource=None, n26Only=False, editionNotes=[])
by_id = {u['id']: u for u in units}
dp_ids, dp_gd, dp_flag = [], set(), {}
for e in dp.get('entries', []):
    dp_gd.add(e['id']); dp_ids.append(e['id'])
    if e['id'] not in by_id:
        e = dict(e); e.setdefault('category', 'dramatis-personae'); units.append(e); by_id[e['id']] = e
FL = D / 'dp-flags.json'
dpflags = json.loads(FL.read_text(encoding='utf-8')) if FL.exists() else {'ids': [], 'source': None}
# With synthetic test data (NC_DATA set by tests/overlay.js) some flagged ids may be absent: skip them there. Real builds still fail.
dp_flag_missing = [i for i in dpflags['ids'] if i not in by_id]
if dp_flag_missing and not os.environ.get('NC_DATA'): raise SystemExit('dp-flags.json ids not found: ' + ', '.join(dp_flag_missing))
for i in dpflags['ids']:
    if i in dp_flag_missing: continue
    dp_flag[i] = True
    if i not in dp_ids: dp_ids.append(i)
for u in units:
    for k, v in DEFAULTS.items(): u.setdefault(k, v if not isinstance(v, list) else [])
    if u.get('wargearList'):
        u['wargear'] = sorted(set(u['wargear']) | {w['wargear'] for w in u['wargearList'] if w.get('wargear')})
    m = re.search(r'hire: ([a-z-]+)', u.get('role') or '')
    u['hireGang'] = m.group(1) if m and not u.get('tiedTo') else None
    u['dp'] = ('gd' if u['id'] in dp_gd else 'gw') if u['id'] in dp_ids else None
    if u['id'] in dp_flag and u['id'] in dp_gd: u['dp'] = 'both'
# Where the rules data gives a role, its wording wins over the gallery and over editorial opinion; changes are listed in build-cache/conflicts.json (for docs/data-issues-for-game-design.md)
conflicts = []
CAT_OF = {'bounty hunter': 'bounty-hunter', 'house agent': 'house-agent', 'hanger-on': 'hanger-on'}
for u in units:
    R = (u.get('role') or '').split(';')[0].strip()
    if not R or len(R) > 45 or '.' in R or R.lower().startswith('pending') or (u.get('typeSource') or {}).get('kind') == 'game-design': continue
    T = u.get('type')
    if T and R.lower() in T.lower(): continue
    if T and T.lower() in R.lower():
        u['type'] = R; u['typeSource'] = dict(kind='game-design'); continue
    if T: conflicts.append(dict(id=u['id'], was=T, gd=R, was_category=u['category']))
    u['type'] = R; u['typeSource'] = dict(kind='game-design')
    for k, c in CAT_OF.items():
        if k in R.lower() and u['category'] in ('hired-gun', 'bounty-hunter', 'house-agent', 'hanger-on', 'named', 'gang'): u['category'] = c; break
    if u.get('tieNote') and 'Hired Gun' in u['tieNote'] and u['category'] == 'bounty-hunter': u['tieNote'] = u['tieNote'].replace('Hired Gun', 'Bounty Hunter')
CACHE.mkdir(exist_ok=True); (CACHE / 'conflicts.json').write_text(json.dumps(conflicts, indent=1))
print('type conflicts resolved in favour of the rules data:', [c['id'] for c in conflicts])
# ---- App-side corrections (data/app-overlay.json), applied after the Game DESIGN merge so they survive it. Game DESIGN's files are never edited.
AO = D / 'app-overlay.json'
appover = json.loads(AO.read_text(encoding='utf-8')) if AO.exists() else {'units': {}, 'sources': {}}
SRC = appover.get('sources', {})
_res = lambda srcs: [dict(SRC[x]) if isinstance(x, str) else x for x in srcs]
for u in units:
    ov = appover.get('units', {}).get(u['id'])
    u.setdefault('rulesPending', None)
    if not ov: continue
    for k in ('type', 'category', 'tieNote', 'rulesPending'):
        if k in ov: u[k] = ov[k]
    if 'typeSource' in ov:
        ts = dict(ov['typeSource']); ts['sources'] = _res(ts.get('sources', [])); u['typeSource'] = ts
    if 'editionNotes' in ov:
        u['editionNotes'] = [dict(label=n['label'], text=n['text'], sources=_res(n.get('sources', []))) for n in ov['editionNotes']]
    if 'editionNotesAdd' in ov:
        u['editionNotes'] = list(u.get('editionNotes') or []) + [dict(label=n['label'], text=n['text'], sources=_res(n.get('sources', []))) for n in ov['editionNotesAdd']]
    if 'wargearListReplace' in ov and u.get('wargearList'):
        drop = ov['wargearListReplace'].get('drop', [])
        hit = lambda r, m: all(r.get(k) == v for k, v in m.items())
        first = next((i for i, r in enumerate(u['wargearList']) if any(hit(r, m) for m in drop)), len(u['wargearList']))
        kept = [r for r in u['wargearList'] if not any(hit(r, m) for m in drop)]
        add = [dict(x) for x in ov['wargearListReplace'].get('add', [])]
        u['wargearList'] = kept[:first] + add + kept[first:]
        dropped_ids = {m['wargear'] for m in drop if 'wargear' in m}
        still = {r.get('wargear') for r in u['wargearList']}
        u['wargear'] = sorted((set(u.get('wargear') or []) - (dropped_ids - still)) | {x['wargear'] for x in add if x.get('wargear')})
    for rw in ov.get('wargearListRewrite', []):
        for r in u.get('wargearList') or []:
            if all(r.get(k) == v for k, v in rw['match'].items()): r['note'] = rw['note']
for u in units:
    ov = appover.get('units', {}).get(u['id'])
    if not ov: continue
    if 'role' in ov: u['role'] = ov['role']
    # extra kits the entry's own text names (linked on the fighter page after the kits from its build options)
    if 'kitsAdd' in ov: u['kitsAdd'] = list(ov['kitsAdd'])
    # reported rule text from a review site, shown with a label that says it is not from the book
    if 'reportedRules' in ov:
        rr = ov['reportedRules']; u['reportedRules'] = dict(label=rr['label'], text=rr['text'], sources=_res(rr.get('sources', [])))
for _g in gangs:
    _gn = appover.get('gangNotes', {}).get(_g['id'])
    if _gn: _g['appEditionNotes'] = [dict(label=n['label'], text=n['text'], sources=_res(n.get('sources', []))) for n in _gn]
for _g in gangs:
    for _im in _g.get('images', []):
        _r = appover.get('photoRoles', {}).get(_im['id'])
        if _r: _im['role'] = _r
# Specific source page per photo (data/photo-sources.json, written by tools/photo_sources.py from the gallery's own build records). Never overrides a page already known.
PS = D / 'photo-sources.json'
if PS.exists():
    _ps = json.loads(PS.read_text(encoding='utf-8')).get('photos', {})
    for _g in gangs:
        for _im in _g.get('images', []):
            _s = _ps.get(_im['id'])
            if _s and not (_im.get('credit', {}).get('photoSource')):
                _im.setdefault('credit', {})['photoSource'] = dict(link=dict(label=_s['label'], site=_s['site'], url=_s['url']), exact=True, basis=_s['basis'])
# Game DESIGN gave the type: record it when the role states it
for u in units:
    r = u.get('role') or ''
    if u.get('typeSource') and u['typeSource']['kind'] == 'game-design':
        assert u['type'] and (u['type'].split(' (')[0].lower() in r.lower() or u['type'].lower() in r.lower() or r.lower() in u['type'].lower()), (u['id'], u['type'], r)
if overlay: print('Game DESIGN overlay merged:', ', '.join(overlay))
ORDER = ['goliath', 'escher', 'orlock', 'van-saar', 'cawdor', 'delaque', 'palanite-enforcers', 'venators', 'corpse-grinder-cult', 'outcasts', 'slave-ogryns', 'genestealer-cult',
         'chaos-helot-cult', 'malstrain-corrupted', 'spyrers', 'squat', 'ash-waste-nomads', 'badzone-enforcers', 'hired-guns', 'bounty-hunters']
gangs.sort(key=lambda g: ORDER.index(g['id']) if g['id'] in ORDER else 99)
for g in gangs:
    g['pseudo'] = g['id'] in ('hired-guns', 'bounty-hunters')
NC = dict(schemaVersion=idx['schemaVersion'], gangs=gangs, units=units, wargear=wargear, dramatis=dict(missing=appover.get('dramatisMissing', []), status=dp.get('status'), ids=dp_ids, source=dpflags.get('source'), note=dpflags.get('note'), gdCount=len(dp_gd), gwFlagged=sorted(dp_flag)),
          edition=json.loads((D / 'edition.json').read_text(encoding='utf-8')), build='__BUILD__',
          searchAliases=(json.loads((D / 'search-aliases.json').read_text(encoding='utf-8')) if (D / 'search-aliases.json').exists() else {}))
for _k in ('units', 'gangs'):
    for _i in (NC['searchAliases'].get(_k) or {}):
        if not any(x['id'] == _i for x in NC[_k]): print(f'warning: search alias for unknown {_k} id {_i} (tests/unit.js fails on this)')
CACHE.mkdir(exist_ok=True); (CACHE / 'nc.json').write_text(json.dumps(NC, ensure_ascii=False), encoding='utf-8')

# ---- fonts (OFL, from the system font library), subset to Latin
FONTS = [('Oswald', '/usr/share/fonts/truetype/sand-box/google/Oswald/Oswald-VariableFont_wght.ttf', '400 700', 'oswald.woff2'),
         ('Plex Cond', '/usr/share/fonts/truetype/sand-box/google/IBM Plex Sans Condensed/IBMPlexSansCondensed-Regular.ttf', '400', 'plexc-400.woff2'),
         ('Plex Cond', '/usr/share/fonts/truetype/sand-box/google/IBM Plex Sans Condensed/IBMPlexSansCondensed-SemiBold.ttf', '600', 'plexc-600.woff2'),
         ('JetBrains Mono', '/usr/share/fonts/truetype/sand-box/google/JetBrains Mono/JetBrainsMono-VariableFont_wght.ttf', '400 700', 'jbmono.woff2')]
FD = ROOT / 'build-cache' / 'fonts'; FD.mkdir(parents=True, exist_ok=True)
U = 'U+0020-007E,U+00A0-00FF,U+2010-2027,U+2030-203A,U+2190-2193,U+2713,U+00D7,U+2212'
ff = []
for fam, src, wt, out in FONTS:
    o = FD / out
    if pathlib.Path(src).exists() and not o.exists():
        subprocess.run(['pyftsubset', src, f'--unicodes={U}', '--flavor=woff2', f'--output-file={o}', '--layout-features=kern,liga,tnum'], check=True)
    if o.exists():
        ff.append(f"@font-face{{font-family:'{fam}';src:url(fonts/{out}) format('woff2');font-weight:{wt};font-style:normal;font-display:swap}}")

shutil.rmtree(DIST, ignore_errors=True); DIST.mkdir()
(DIST / 'fonts').mkdir(); [shutil.copyfile(FD / f[3], DIST / 'fonts' / f[3]) for f in FONTS if (FD / f[3]).exists()]
shutil.copytree(D / 'img', DIST / 'img')
shutil.copytree(S / 'icons', DIST / 'icons')
if (S / 'screenshots').is_dir(): shutil.copytree(S / 'screenshots', DIST / 'screenshots')

css = '\n'.join(ff) + '\n' + (S / 'styles.css').read_text(encoding='utf-8')
js = (S / 'core.js').read_text(encoding='utf-8') + '\n' + (S / 'app.js').read_text(encoding='utf-8')
safe = lambda s: s.replace('</script', '<\\/script')
# SH3: the rules data goes in its own file (data.js) so index.html stays small and paints first. A classic <script src>
# also works when index.html is opened directly from disk (file://), where fetch() of a JSON file would be blocked.
data_js = 'window.NC=' + json.dumps(NC, ensure_ascii=False, separators=(',', ':')) + ';window.NCReady&&window.NCReady();'
loader = r"""window.NCReady=function(){};(function(){
function plain(){var s=document.createElement('script');s.src='data.js';s.async=false;
s.onerror=function(){var m=document.getElementById('main');if(m)m.innerHTML='<h1>Data could not be loaded</h1><p>Reload the page. If this keeps happening, the offline copy may be incomplete.</p>';};
document.head.appendChild(s);}
if(location.protocol.indexOf('http')!==0||!window.DecompressionStream||!window.fetch){plain();return;}
fetch('data.js.gz').then(function(r){if(!r.ok)throw 0;return new Response(r.body.pipeThrough(new DecompressionStream('gzip'))).text();})
.then(function(t){var s=document.createElement('script');s.text=t;document.head.appendChild(s);if(!window.NC)plain();})
.catch(plain);})();"""
html = (S / 'index.html').read_text(encoding='utf-8').replace('/*@CSS@*/', css).replace('/*@DATA@*/', loader).replace('/*@JS@*/', safe(js))

BG = '#0B0C0D'
manifest = {'id': './', 'name': 'Necromunda Companion', 'short_name': 'Necromunda',
    'description': 'Unofficial Necromunda companion: gang miniatures with photos, fighters, wargear options, hired guns and bounty hunters. Works offline.',
    'start_url': './', 'scope': './', 'display': 'standalone', 'display_override': ['standalone', 'minimal-ui'], 'orientation': 'any',
    'background_color': BG, 'theme_color': BG, 'lang': 'en', 'dir': 'ltr', 'categories': ['games', 'utilities'],
    'icons': [{'src': 'icons/icon-192.png', 'sizes': '192x192', 'type': 'image/png', 'purpose': 'any'},
              {'src': 'icons/icon-512.png', 'sizes': '512x512', 'type': 'image/png', 'purpose': 'any'},
              {'src': 'icons/icon-maskable-512.png', 'sizes': '512x512', 'type': 'image/png', 'purpose': 'maskable'},
              {'src': 'icons/icon-monochrome-512.png', 'sizes': '512x512', 'type': 'image/png', 'purpose': 'monochrome'}],
    'screenshots': [{'src': 'screenshots/phone-home.png', 'sizes': '780x1688', 'type': 'image/png', 'form_factor': 'narrow', 'label': 'Home page on a phone'},
                    {'src': 'screenshots/desktop-fighter.png', 'sizes': '1440x900', 'type': 'image/png', 'form_factor': 'wide', 'label': 'Fighter page on a desktop'}],
    'shortcuts': [{'name': 'Search', 'url': './#/search'}, {'name': 'Fighters', 'url': './#/units'}, {'name': 'Hired Guns', 'url': './#/hired-guns'}]}
(DIST / 'manifest.webmanifest').write_text(json.dumps(manifest, indent=1), encoding='utf-8')

(DIST / 'data.js').write_text(safe(data_js), encoding='utf-8')
assets = sorted(p.relative_to(DIST).as_posix() for p in DIST.rglob('*') if p.is_file())
h = hashlib.sha256(html.encode('utf-8'))
for a in assets: h.update(a.encode()); h.update((DIST / a).read_bytes())
h.update((S / 'sw.js').read_bytes())
BUILD = h.hexdigest()[:12]
html = html.replace('"build":"__BUILD__"', f'"build":"{BUILD}"')
(DIST / 'index.html').write_text(html, encoding='utf-8')
_dj = DIST / 'data.js'; _dj.write_text(_dj.read_text(encoding='utf-8').replace('"build":"__BUILD__"', f'"build":"{BUILD}"'), encoding='utf-8')
# Gzip copy of the data: the page loads this over http(s) and unpacks it in the browser (SH3). Made after the build hash is filled in.
(DIST / 'data.js.gz').write_bytes(gzip.compress((DIST / 'data.js').read_bytes(), 9, mtime=0))
assets = sorted(p.relative_to(DIST).as_posix() for p in DIST.rglob('*') if p.is_file())
precache = ['./'] + assets  # assets already contains index.html; listing it twice makes cache.addAll fail (duplicate request)  # SH2: the large viewer photos are precached too, so the lightbox works offline (about +6 MB)
sw = (S / 'sw.js').read_text(encoding='utf-8').replace('__BUILD_HASH__', BUILD).replace('__PRECACHE__', json.dumps(precache))
(DIST / 'sw.js').write_text(sw, encoding='utf-8')
(DIST / '.nojekyll').write_text('')
(DIST / 'build.txt').write_text(BUILD + '\n')
size = sum((DIST / a).stat().st_size for a in assets) + len(html.encode())
print(f'dist/ build {BUILD} (cache nc-{BUILD}); index.html {len(html.encode())/1024:.0f} KB; {len(precache)} precached files, {size/1048576:.1f} MB; '
      f'{len(gangs)} gangs, {len(units)} units, {sum(len(g["images"]) for g in gangs)} photos')
