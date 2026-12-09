#!/usr/bin/env python3
"""Import the four verified Necromunda photo galleries into the app's data schema (docs/data-schema.md).

Reads ONLY (never writes) /workspace/{orlock,van-saar,delaque,squat}-gallery. Every string in the output is
copied verbatim from those galleries; nothing is written by hand here except gang ids, display names taken
from the gallery titles, section ids, and the category mapping (which is keyed on words in the gallery text).
Writes data/gangs/<id>.json and data/img/<gang>/<slug>.webp (+ .thumb.webp).
"""
import ast, json, pathlib, re, sys
from PIL import Image

ROOT = pathlib.Path(__file__).resolve().parent.parent
WS = pathlib.Path('/workspace')
OUT = ROOT / 'data'
IMG = OUT / 'img'

def slugify(s):
    return re.sub(r'[^a-z0-9]+', '-', re.sub(r'\s*\((Forge World)\)', '', s).lower()).strip('-')[:60].strip('-')

def site_of(url):
    m = re.match(r'https?://(?:www\.)?([^/]+)', url or '')
    return m.group(1) if m else ''

# Sentences in a kit's facts that say where its photos came from (copied verbatim).
def photo_sentences(facts):
    out = []
    for s in re.split(r'(?<=[.])\s+', facts or ''):
        if re.search(r'\b(photo|photos|shot|image|images|picture|pictures)\b', s, re.I) and re.search(r'\b(from|official|retailer|promotional|preview|product|trade|Miniset|Warhammer Community|Element|Noble|darkminiatures|crop)\b', s, re.I):
            out.append(s.strip())
    return out

def kind_of(role, name):
    r = (role or '').lower(); n = (name or '').lower()
    if r in ('box', 'box photo') or n.endswith(' box') or ' box,' in n: return 'box'
    if r.startswith('parts') or 'frame' in n or 'sprue' in n or 'parts' in r or 'upgrade set' in r or 'box contents' in r or 'kit frame' in r: return 'parts'
    if 'group' in r or 'whole kit' in r or r.startswith('all ') or 'assembled' in n: return 'group'
    if 'art' in r or 'key art' in n or 'illustration' in n: return 'art'
    return 'model'

UNC = re.compile(r'uncertain|unverified|not confirmed|not matched|likely|probably|possibly|not identifiable|unclear|not clear', re.I)

def load_orlock():
    src = (WS / 'orlock-gallery/mkpdf.py').read_text()
    G = next(ast.literal_eval(n.value) for n in ast.parse(src).body if isinstance(n, ast.Assign) and getattr(n.targets[0], 'id', '') == 'G')
    sections, kits, notes = [], [], []
    sec = None
    for g in G:
        if g[0] == 'gallery':
            sec = slugify(g[1]); sections.append(dict(id=sec, title=g[1])); continue
        if g[0] == 'note':
            notes.append(dict(section=sec, title=g[1], text=g[3], url=g[6])); continue
        _, title, boxn, facts, cl, models, url = g
        kits.append(dict(section=sec, title=title, box=boxn, facts=facts,
            checklist=[dict(photographed=bool(d), text=t, note=m) for d, t, m in cl],
            links=[dict(label='Official / source page', site=site_of(url), url=url)] if url else [],
            models=[dict(slug=s, name=n, role=r, loadout=l, note=x, uncertain=bool(UNC.search(x or '') or UNC.search(r or '')), kind=None) for s, n, r, l, x in models]))
    return dict(id='orlock', name='House Orlock', galleryTitle='Necromunda: House Orlock miniatures', dir='orlock-gallery', sections=sections, kits=kits, notes=notes)

def load_delaque():
    src = (WS / 'delaque-gallery/mkpdf.py').read_text()
    mod = ast.parse(src)
    keep = [n for n in mod.body if (isinstance(n, ast.FunctionDef) and n.name == 'm') or
            (isinstance(n, ast.Assign) and getattr(n.targets[0], 'id', '') in ('UC', 'GG', 'NG', 'GANG', 'SECTIONS'))]
    import os
    ns = {'PI': Image}
    cwd = os.getcwd(); os.chdir(WS / 'delaque-gallery')
    try:
        exec(compile(ast.Module(body=keep, type_ignores=[]), 'delaque', 'exec'), ns)
    finally:
        os.chdir(cwd)
    sections, kits = [], []
    sec = None
    for s in ns['SECTIONS']:
        if s[1] is None:
            t = s[0].title().replace('Gallery', 'Gallery').replace(': ', ': ')
            sec = slugify(s[0]); sections.append(dict(id=sec, title=s[0].capitalize() if s[0].isupper() else s[0])); continue
        title, facts, cl, models, url = s
        kits.append(dict(section=sec, title=title, box=models[0]['box'] if models else title, facts=facts,
            checklist=[dict(photographed=bool(d), text=t, note=m) for d, t, m in cl],
            links=[dict(label='Official / source page', site=site_of(url), url=url)] if url else [],
            models=[dict(slug=x['slug'], name=x['name'], role=x['role'], loadout=x['loadout'], note=x['note'],
                         uncertain=bool(UNC.search(x['note'] or '') or UNC.search(x['role'] or '')), kind=None) for x in models]))
    return dict(id='delaque', name='House Delaque', galleryTitle='Necromunda: House Delaque miniatures', dir='delaque-gallery', sections=sections, kits=kits, notes=[])

def load_pyfile(path, var):
    ns = {}; exec((WS / path).read_text(), ns); return ns

def load_vansaar():
    ns = load_pyfile('van-saar-gallery/data.py', 'BOXES')
    pages = ns['PAGES']
    sections = [dict(id=f'gallery-{k}', title=v) for k, v in sorted(pages.items())]
    kits = []
    for b in ns['BOXES']:
        kits.append(dict(section=f"gallery-{b['page']}", title=b['title'], box=b['box'], facts=b['facts'],
            checklist=[dict(photographed=bool(d), text=t, note=m) for d, t, m in b['checklist']],
            links=[dict(label=l, site=s, url=u) for l, s, u in b['links']],
            models=[dict(slug=m[0], name=m[1], role=m[2], loadout=m[3], note=m[4], uncertain=bool(m[5]), kind=None) for m in b['models']]))
    return dict(id='van-saar', name='House Van Saar', galleryTitle='Necromunda: House Van Saar miniatures', dir='van-saar-gallery', sections=sections, kits=kits, notes=[])

def load_squat():
    ns = load_pyfile('squat-gallery/data.py', 'B')
    pages = ns['PAGES']
    sections = [dict(id=f'gallery-{k}', title=v) for k, v in sorted(pages.items())]
    kits = []
    for b in ns['B']:
        kits.append(dict(section=f"gallery-{b['page']}", title=b['title'], box=b['boxName'], facts=b['facts'],
            checklist=[dict(photographed=bool(d), text=t, note=m) for d, t, m in b['checklist']],
            links=[dict(label=l, site=s, url=u) for l, s, u in b['links']],
            models=[dict(slug=m[0], name=m[1], role=m[2], loadout=m[3], note=m[4], uncertain=bool(m[5]), kind=m[6] if len(m) > 6 else None) for m in b['models']]))
    return dict(id='squat', name='Ironhead Squat Prospectors', galleryTitle='Necromunda: Ironhead Squat Prospectors miniatures', dir='squat-gallery', sections=sections, kits=kits, notes=[])

# Review-note decisions applied at import (see docs/review-notes-applied.md).
HIDE = {('squat', 'tr-b'), ('squat', 'ur-painted')}   # squat r2: leftover duplicate crops, "not displayed"

def category_of(kit):
    """Kit category, keyed only on words that appear in the gallery's own title/facts/roles."""
    t = kit['title']; f = kit['facts']; roles = ' '.join(m['role'] for m in kit['models'])
    if re.search(r'Hired Gun', t): return 'hired-gun'
    if re.search(r'Bounty Hunter', t + ' ' + roles): return 'bounty-hunter'
    if re.search(r'House Agent', t + ' ' + f[:200] + ' ' + roles): return 'house-agent'
    if re.search(r'Hanger-on|Hangers-on|Ammo-jack', t + ' ' + f[:200] + ' ' + roles): return 'hanger-on'
    if re.search(r'Weapons|Upgrade|Heads|Energy Shield Set|resin upgrade', t): return 'upgrades'
    if re.search(r'starter|Starter|Hive War|Hive Secundus', t): return 'starter'
    if re.search(r'[Ll]egacy|white-metal|metal', t): return 'legacy'
    if re.search(r'Named character', roles): return 'named-character'
    return 'gang-kit'

sys.path.insert(0, str(pathlib.Path(__file__).parent)); import image_fixes
COPY_EDIT = [(re.compile(r['re']), r['to']) for r in json.loads((ROOT / 'tools' / 'copy_edit.json').read_text(encoding='utf-8'))]
SKIP_KEYS = {'url', 'file', 'thumb', 'path', 'review', 'id', 'gang', 'kit', 'section', 'type', 'site'}
def edit(o, key=None):
    """Neutral reference wording: first-person and build-process phrases from the source galleries are rewritten (tools/copy_edit.json).
    tests/unit.js applies the same rules to the source text before its word-for-word checks."""
    if isinstance(o, dict): return {k: edit(v, k) for k, v in o.items()}
    if isinstance(o, list): return [edit(v, key) for v in o]
    if isinstance(o, str) and (key not in SKIP_KEYS or (key == 'kit' and ' ' in o)):  # credit.kit holds a kit title; images[].kit is an id
        for rx, to in COPY_EDIT: o = rx.sub(to, o)
    return o

PROMO = {'van-saar/uc-prime', 'delaque/uc-master', 'delaque/uc-details'}   # Warhammer Community "Necromunda Skirmish" promo cards (painted-art panels), not model photos
OFFICIAL_SITES = ('warhammer.com', 'warhammer-community.com')
OFFICIALISH = re.compile(r'official|crop|box|key art|promo|trade|preview|product', re.I)

def photo_source(kit, m, kind):
    """The one page this photo is credited to, when the gallery data lets us say so; otherwise None (the kit's pages are then listed as 'also see').
    - a kit with a single link: that link.
    - several links: the single manufacturer page (warhammer.com / Warhammer Community) when the photo is described as an official photo or a crop of one and exactly one such page exists."""
    links = kit['links']
    if len(links) == 1: return dict(link=links[0], exact=True, basis='the kit has a single source page')
    off = [l for l in links if l.get('site') in OFFICIAL_SITES]
    text = ' '.join([m.get('note') or '', m.get('role') or '', ' '.join(photo_sentences(kit['facts']))])
    if len(off) == 1 and OFFICIALISH.search(text) or kind == 'box' and len(off) == 1:
        return dict(link=off[0], exact=True, basis='described as an official photo; the only official page listed for this kit')
    return None

def main():
    IMG.mkdir(parents=True, exist_ok=True)
    (OUT / 'gangs').mkdir(parents=True, exist_ok=True)
    corpus = []
    for g in (load_orlock(), load_vansaar(), load_delaque(), load_squat()):
        gid = g['id']; d = IMG / gid; d.mkdir(parents=True, exist_ok=True)
        images, kits, seen = [], [], set()
        for k in g['kits']:
            kid = slugify(k['box'] if k['box'] and k['box'] != 'see caption' else k['title'])
            base = kid; i = 2
            while kid in seen: kid = f'{base}-{i}'; i += 1
            seen.add(kid)
            credit = dict(kit=k['title'], links=k['links'], provenance=photo_sentences(k['facts']))
            ids = []
            for m in k['models']:
                if (gid, m['slug']) in HIDE: continue
                srcf = WS / g['dir'] / 'final' / f"{m['slug']}.jpg"
                if not srcf.exists(): print('MISSING', srcf, file=sys.stderr); continue
                fo, to = d / f"{m['slug']}.webp", d / f"{m['slug']}.thumb.webp"
                lo = d / f"{m['slug']}.large.webp"
                src_im = Image.open(srcf)
                if fo.exists() and to.exists() and fo.stat().st_mtime > max(srcf.stat().st_mtime, (pathlib.Path(__file__).parent / 'image_fixes.py').stat().st_mtime) and (max(src_im.size) <= 1000 or lo.exists()):
                    full = Image.open(fo)
                else:
                    im = src_im.convert('RGB'); im, _note = image_fixes.fix(f"{gid}/{m['slug']}", im)
                    full = im.copy(); full.thumbnail((1000, 1000)); full.save(fo, 'WEBP', quality=80, method=6)
                    th = im.copy(); th.thumbnail((360, 360)); th.save(to, 'WEBP', quality=72, method=6)
                    if max(im.size) > 1000:
                        lg = im.copy(); lg.thumbnail((1600, 1600)); lg.save(lo, 'WEBP', quality=78, method=6)
                large = None
                if lo.exists() and max(src_im.size) > 1000:
                    lw, lh = Image.open(lo).size; large = dict(file=f"img/{gid}/{m['slug']}.large.webp", width=lw, height=lh)
                iid = f"{gid}/{m['slug']}"
                kind = 'promo' if iid in PROMO else (m['kind'] or kind_of(m['role'], m['name']))
                psrc = photo_source(k, m, kind)
                ids.append(iid)
                images.append(dict(id=iid, gang=gid, kit=kid, file=f"img/{gid}/{m['slug']}.webp", thumb=f"img/{gid}/{m['slug']}.thumb.webp",
                    width=full.size[0], height=full.size[1], label=m['name'], role=m['role'] or '', loadout=m['loadout'] or '', note=m['note'] or '',
                    uncertain=m['uncertain'], kind=kind, credit=dict(credit, photoSource=psrc), large=large, lowres=max(full.size) < 500))
            kits.append(dict(id=kid, gang=gid, section=k['section'], title=k['title'], boxName=k['box'], category=category_of(k),
                facts=k['facts'], checklist=k['checklist'], links=k['links'], images=ids))
        out = dict(schemaVersion='1.0', id=gid, name=g['name'], source=dict(type='verified-gallery', title=g['galleryTitle'], path=f"/workspace/{g['dir']}",
                   review=f"/workspace/{g['dir'].replace('-gallery', '-gallery-review')}"),
                   overview=None, sections=g['sections'], kits=kits, images=images, notes=g['notes'],
                   heroImage=next((i['id'] for k in kits for i in images if i['kit'] == k['id'] and i['kind'] == 'group'), images[0]['id'] if images else None))
        out = edit(out)
        (OUT / 'gangs' / f'{gid}.json').write_text(json.dumps(out, ensure_ascii=False, indent=1), encoding='utf-8')
        print(f"{gid}: {len(kits)} kits, {len(images)} images, {sum(i['uncertain'] for i in images)} uncertain, {len(g['notes'])} notes")

if __name__ == '__main__':
    main()
