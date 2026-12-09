#!/usr/bin/env python3
"""Writes data/photo-sources.json: the specific source page for Van Saar photos whose page the kit data alone did not name.
Evidence (read-only): /workspace/van-saar-gallery/mkfinal.py maps every gallery photo to the file it was cut from, and dl.py / dl2.py show every
'img/gw-<set>-<n>.jpg' file was downloaded from https://miniset.net/files/set/<set>-<n>.jpg (the Miniset page for that set is https://miniset.net/sets/<set>);
'eg/gang-<n>.jpg' files come from the Element Games page of the Van Saar Gang (eg-gang.html). Nothing is inferred from the pictures themselves.
Squat photos (added after the Reviewer's round-3 review): the gallery keeps no per-photo build record, so each Squat photo was matched by image (SIFT + RANSAC, /workspace/sq-match/m.py) against the gallery's source files, and a
source file's page is taken from the gallery's own records: raw/gw-<set>-N.jpg files were downloaded from https://miniset.net/files/set/ (dl.py), and the saved article pages list their image files by name (wc3/<article id>-<image>.jpg in wc2/<article id>.html,
newsrc/imgs/wc2-nec_ferrymen-mar17-* in newsrc/wc-hagthor.html, wc/nec_trikes-oct14-* in wc-xvxsshw6.html). Only a match whose source page is one of that photo's kit links is recorded; photos whose best-matching file comes from a Miniswap listing (ms/),
a trade file with no page record (ret/trade-*), or from a Warhammer Community article that is not among the kit's links stay 'not recorded'."""
import json, pathlib, re, ast
ROOT = pathlib.Path(__file__).resolve().parent.parent
VS = pathlib.Path('/workspace/van-saar-gallery')
src = (VS / 'mkfinal.py').read_text()
m = re.search(r"src=\{(.*?)\n\}", src, re.S)
mapping = ast.literal_eval('{' + m.group(1) + '}')
# crops made further down mkfinal.py from a named source file
mapping.update({'uc-p1': 'img/gw-99120599097-9.jpg', 'uc-p2': 'img/gw-99120599097-9.jpg', 'uc-p3': 'img/gw-99120599097-9.jpg', 'uc-p4': 'img/gw-99120599097-9.jpg', 'fw-ch-a': 'img/gw-99850599058-0.jpg'})
g = json.loads((ROOT / 'data/gangs/van-saar.json').read_text(encoding='utf-8'))
kits = {k['id']: k for k in g['kits']}
out = {}
for im in g['images']:
    if (im['credit'].get('photoSource') or {}).get('exact'): continue
    slug = im['id'].split('/')[1]; f = mapping.get(slug)
    if not f: continue
    mm = re.match(r'img/(gw-[0-9a-z]+)-(\d+)\.jpg$', f)
    if mm:
        sid, n = mm.groups()
        url = f'https://miniset.net/sets/{sid}'
        out[im['id']] = dict(label=f"{kits[im['kit']]['title']}: set page on Miniset", site='miniset.net', url=url, basis=f'built from miniset.net/files/set/{sid}-{n}.jpg')
        continue
    mm = re.match(r'eg/gang-(\d+)\.jpg$', f)
    if mm:
        link = next((l for l in kits[im['kit']]['links'] if l['site'] == 'elementgames.co.uk'), None)
        if link: out[im['id']] = dict(label=link['label'], site=link['site'], url=link['url'], basis=f'built from the Element Games product image {mm.group(1)}')
# --- Squat: verified image matches (see docstring). app photo id -> (gallery source file, SIFT inliers, source page url)
SQ = {
 'squat/wu-parts': ('raw/gw-99120599070-0.jpg', 264, 'https://miniset.net/sets/gw-99120599070'),
 'squat/ek-group': ('raw/gw-99120599073-0.jpg', 922, 'https://miniset.net/sets/gw-99120599073'),
 'squat/ek-1': ('raw/gw-99120599073-0.jpg', 481, 'https://miniset.net/sets/gw-99120599073'),
 'squat/ek-2': ('raw/gw-99120599073-0.jpg', 335, 'https://miniset.net/sets/gw-99120599073'),
 'squat/ek-3': ('raw/gw-99120599073-0.jpg', 575, 'https://miniset.net/sets/gw-99120599073'),
 'squat/ek-4': ('raw/gw-99120599073-0.jpg', 503, 'https://miniset.net/sets/gw-99120599073'),
 'squat/ek-v1': ('raw/gw-99120599073-0.jpg', 240, 'https://miniset.net/sets/gw-99120599073'),
 'squat/ek-v2': ('raw/gw-99120599073-0.jpg', 296, 'https://miniset.net/sets/gw-99120599073'),
 'squat/ed-painted': ('raw/gw-99850599084-0.jpg', 1763, 'https://miniset.net/sets/gw-99850599084'),
 'squat/ch-painted': ('raw/gw-99850599109-0.jpg', 1306, 'https://miniset.net/sets/gw-99850599109'),
 'squat/ch-grey': ('raw/gw-99850599109-5.jpg', 874, 'https://miniset.net/sets/gw-99850599109'),
 'squat/cj-panel': ('raw/gw-99850599101-3.jpg', 2498, 'https://miniset.net/sets/gw-99850599101'),
 'squat/cj-painted': ('wc3/rtn61gys-xlfbmochoseiwyob.jpg', 2021, 'https://www.warhammer-community.com/en-gb/articles/rtn61gys/forge-world-pre-orders-stake-claims-with-a-squat-and-his-robot-pet/'),
 'squat/tr-a': ('wc/nec_trikes-oct14-feature.jpg', 887, 'https://www.warhammer-community.com/en-gb/articles/xvxsshw6/embrace-three-wheeled-freedom-on-a-new-squat-scout-trike/'),
 'squat/hj-pair': ('newsrc/imgs/wc2-nec_ferrymen-mar17-minis-pkmnbphn25.jpg', 2260, 'https://www.warhammer-community.com/en-gb/articles/eeduulzn/two-more-abyssal-ferrymen-are-waiting-to-guide-you-into-the-underhells/'),
 'squat/hj-hagthor': ('newsrc/imgs/wc2-nec_ferrymen-mar17-hagthorjarlun_detail-tmptueomif.jpg', 2454, 'https://www.warhammer-community.com/en-gb/articles/eeduulzn/two-more-abyssal-ferrymen-are-waiting-to-guide-you-into-the-underhells/'),
 'squat/hj-aster': ('newsrc/imgs/wc2-nec_ferrymen-mar17-asterfelsturn_detail-ihpmkkcciq.jpg', 2412, 'https://www.warhammer-community.com/en-gb/articles/eeduulzn/two-more-abyssal-ferrymen-are-waiting-to-guide-you-into-the-underhells/'),
}
sg = json.loads((ROOT / 'data/gangs/squat.json').read_text(encoding='utf-8'))
skits = {k['id']: k for k in sg['kits']}
nsq = 0
for im in sg['images']:
    if (im['credit'].get('photoSource') or {}).get('exact'): continue
    m = SQ.get(im['id'])
    if not m: continue
    f, inl, url = m
    link = next((l for l in skits[im['kit']]['links'] if l['url'].rstrip('/') == url.rstrip('/')), None)
    assert link, (im['id'], url)
    label = link['label']
    if 'miniset.net' in url and 'Miniset' not in label: label += ' (Miniset)'
    out[im['id']] = dict(label=label, site=link['site'], url=link['url'], basis=f'image match with the Squat gallery source file {f} ({inl} SIFT inliers)')
    nsq += 1
(ROOT / 'data/photo-sources.json').write_text(json.dumps(dict(schemaVersion='1.0', note=__doc__.split('\n')[0], photos=out), indent=1, ensure_ascii=False), encoding='utf-8')
print(len(out), 'photo sources written,', nsq, 'of them Squat')
