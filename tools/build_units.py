#!/usr/bin/env python3
"""Build data/units.json and data/wargear.json from data/gangs/*.json.

A unit entry here is an index card, not new content: its name and type are words that appear in the
gallery text (tests/unit.js checks this), its build options are the gallery's checklist lines pulled by
reference (verbatim), and its photos are gallery image ids. Everything the galleries do not supply
(profile, rules, skills, costs, background) is null, which the app shows as "Data pending from Game DESIGN".
When Game DESIGN's data arrives it replaces/extends data/units.json directly (docs/data-schema.md).
"""
import json, pathlib, re
ROOT = pathlib.Path(__file__).resolve().parent.parent
D = ROOT / 'data'
GANGS = ['orlock', 'van-saar', 'delaque', 'squat']
gangs = {g: json.loads((D / 'gangs' / f'{g}.json').read_text()) for g in GANGS}

def U(gang, id, name, type, category, build=(), images=(), tiedTo=None, tieNote=None, quotes=(), general=False):
    return dict(gang=gang, id=id, name=name, type=type, category=category, build=list(build), images=list(images),
                tiedTo=tiedTo, tieNote=tieNote, quotes=list(quotes), general=general)

O, V, De, S = 'orlock', 'van-saar', 'delaque', 'squat'
RW, RS, OM, OUC, OG, AM, OQ, OCG = 'orlock-road-warriors', 'orlock-road-sergeants-cyber-mastiffs', 'orlock-ogryn-minders', 'orlock-underhive-crew', 'orlock-gang', 'orlock-arms-masters-wreckers', 'orlock-outrider-quads', 'orlock-champion-and-gangers'
VUC, VG, AG, TH, AR, FAR, FCH, FCY = 'van-saar-underhive-crew', 'van-saar-gang', 'van-saar-archeoteks-grav-cutters', 'van-saar-tek-hunters', 'van-saar-ash-wastes-arachni-rig', 'van-saar-arachni-rig', 'van-saar-champions-in-mesh-and-flak-armour', 'van-saar-champion-in-carapace-armour-with-cyberachnids'
DUC, DG, NG, MLW = 'delaque-underhive-crew', 'delaque-gang', 'delaque-nacht-ghul-psy-gheists-and-piscean-spektor', 'mind-locked-wyrd-and-cephalopod-spektors'
SG, TR, CM, EK = 'ironhead-squat-prospectors-gang', 'ironhead-squat-svenotar-scout-trikes', 'ironhead-squat-charter-masters-and-drill-masters', 'ironhead-squat-prospectors-exo-kyn'

SEED = [
 # ---- House Orlock
 U(O, 'orlock-road-captain', 'Road Captain', 'Leader', 'gang', [(RS, [0]), (OUC, [0])], ['rs-captain']),
 U(O, 'orlock-road-sergeant', 'Road Sergeant', 'Champion', 'gang', [(RS, [1, 2])], ['rs-sgt-b', 'rs-sgt-a', 'rs-sgt-c']),
 U(O, 'orlock-road-shooter', 'Road Shooter', 'Ganger', 'gang', [(RW, [0])], ['rw-d']),
 U(O, 'orlock-road-blaster', 'Road Blaster', 'Ganger', 'gang', [(RW, [1, 2])], ['rw-blaster']),
 U(O, 'orlock-road-engineer', 'Road Engineer', 'Ganger', 'gang', [(RW, [1, 2])], ['rw-b', 'rw-c']),
 U(O, 'orlock-road-enforcer', 'Road Enforcer', 'Ganger', 'gang', [(RW, [3, 4])], ['rw-enforcer', 'rw-a']),
 U(O, 'orlock-gang-fighter', 'Orlock Gang fighter', 'Ganger', 'gang', [(OG, [0, 1, 2, 3, 4, 5, 6])], ['g-1', 'g-2', 'g-3', 'g-4', 'g-5', 'fw-cg-hb', 'fw-cg-auto']),
 U(O, 'orlock-champion-fw', 'Orlock Champion (Forge World)', 'Champion (can be used as Leader)', 'gang', [(OCG, [0])], ['fw-cg-champ']),
 U(O, 'orlock-arms-master', 'Arms Master', 'Champion (Specialist)', 'gang', [(AM, [0, 1])], ['am-master']),
 U(O, 'orlock-wrecker', 'Wrecker', 'Prospect', 'gang', [(AM, [4, 5, 6])], ['am-wrecker', 'am-b']),
 U(O, 'orlock-ogryn-minder', 'Ogryn Minder', 'Brute (Ogryn Minder)', 'brute', [(OM, [0, 1, 2])], ['om-a', 'om-b']),
 U(O, 'orlock-cyber-mastiff', 'Cyber-mastiff', 'Exotic Beast (Cyber-mastiff)', 'beast', [(AM, [2, 3]), (RS, [3])], ['am-mastiff']),
 U(O, 'orlock-outrider-quad', 'Outrider Quad', 'Vehicle (Outrider Quad) with driver', 'vehicle', [(OQ, [0, 1, 2, 3])], ['oq-1', 'oq-2']),
 U(O, 'slate-merdena', 'Slate Merdena & Macula', 'Named character (Road Boss, leader)', 'hired-gun', [('slate-merdena-macula-orlock-hired-gun', [0, 1])], ['fw-slate', 'fw-macula', 'fw-sl-pack'], O, 'Orlock Hired Gun'),
 U(O, 'vespa-minx-merdena', "Vespa 'Minx' Merdena", 'Named character (Bounty Hunter), mounted', 'bounty-hunter', [('vespa-minx-merdena-orlock-bounty-hunter', [0, 1, 2])], ['fw-vespa'], O, 'Orlock Bounty Hunter'),
 # ---- House Van Saar
 U(V, 'van-saar-gang-fighter', 'Van Saar Gang fighter', 'Ganger', 'gang', [(VG, [0, 1, 2, 3, 4, 5])], ['uc-g3', 'uc-p1', 'uc-g1', 'uc-g2', 'uc-p2', 'uc-p3', 'uc-p4']),
 U(V, 'van-saar-prime', 'Van Saar Prime', 'Leader', 'gang', [(VUC, [5])], ['uc-prime']),
 U(V, 'van-saar-archeotek', 'Archeotek', 'Champion', 'gang', [(AG, [0, 1]), (VUC, [6, 7])], ['ag-rad', 'ag-spider', 'ag-panel']),  # uc-arch is the same sculpt and shot as ag-spider; it stays on the kit page
 U(V, 'van-saar-neotek', 'Neotek', 'Prospect', 'gang', [(AG, [2]), (VUC, [8])], ['ag-neo1', 'ag-neo2']),  # uc-neo1/2 duplicate ag-neo1/2; they stay on the kit page
 U(V, 'van-saar-augurtek', 'Augurtek', 'Specialist', 'gang', [(TH, [0, 1])], ['th-aug']),
 U(V, 'van-saar-gunntek', 'Gunntek', 'Specialist', 'gang', [(TH, [0, 2])], ['th-gun', 'th-p2']),
 U(V, 'van-saar-bioteknist', 'Bioteknist', 'Specialist', 'gang', [(TH, [1, 2])], ['th-bio', 'th-p2']),
 U(V, 'van-saar-teknomat', 'Teknomat', 'Specialist', 'gang', [(TH, [3])], ['th-tm']),
 U(V, 'van-saar-champion-fw', 'Van Saar Champion (Forge World)', 'Champion', 'gang', [(FCH, [0, 1])], ['fw-ch-a', 'fw-ch-b']),
 U(V, 'van-saar-augmek-champion', 'Augmek Champion in carapace armour', 'Champion (Augmek)', 'gang', [(FCY, [0])], ['fw-cy-aug', 'fw-cy-group']),
 U(V, 'van-saar-cyberachnid', 'Cyberachnid', 'Exotic Beast (Cyberachnid)', 'beast', [(FCY, [1])], ['fw-cy-1', 'fw-cy-2', 'fw-cy-3']),
 U(V, 'van-saar-ash-wastes-arachni-rig', 'Ash Wastes Arachni-rig', 'Brute', 'brute', [(AR, [0, 1, 2])], ['ar-a', 'ar-b', 'ar-panel']),
 U(V, 'van-saar-arachni-rig-fw', 'Arachni-rig (Forge World)', 'Brute (Arachni-rig)', 'brute', [(FAR, [0])], ['fw-ar-a', 'fw-ar-b']),
 # ---- House Delaque
 U(De, 'delaque-gang-fighter', 'Delaque Gang fighter', 'Ganger sculpt (role not assigned)', 'gang', [(DG, [0, 1, 2]), (DUC, [1])], ['g1', 'g2', 'g3', 'g4', 'g5', 'g6', 'g7', 'g9', 'g10']),
 U(De, 'delaque-master-of-shadows', 'Master of Shadow', 'Leader', 'gang', [(DUC, [2]), (DG, [0])], ['g8', 'uc-master']),
 U(De, 'delaque-nacht-ghul', 'Nacht-Ghul', 'Champion', 'gang', [(NG, [0]), (DUC, [3])], ['ng1', 'ng2']),
 U(De, 'delaque-psy-gheist', 'Psy-Gheist', 'Prospect', 'gang', [(NG, [1, 2]), (DUC, [4])], ['psy1', 'psy2', 'uc-details']),
 U(De, 'delaque-psychoteric-wyrm', 'Psychoteric Wyrm', 'Exotic Beast', 'beast', [(NG, [3]), (DUC, [5])], ['wyrm1', 'wyrm2']),
 U(De, 'delaque-piscean-spektor', 'Piscean Spektor', 'Brute', 'brute', [(NG, [4]), (DUC, [6])], ['spektor']),
 U(De, 'delaque-cephalopod-spektor', 'Cephalopod Spektor', 'Exotic Beast', 'beast', [(MLW, [1])], ['mlw-sp1', 'mlw-sp2', 'mlw-sp3'], quotes=[(MLW, 'three Cephalopod Spektors (Delaque-exclusive Exotic Beasts)')]),
 U(De, 'delaque-spyker', 'Delaque Spyker', 'Hanger-on', 'hanger-on', [('delaque-spyker', [0])], ['spyker'], quotes=[('delaque-spyker', 'a psychic Hanger-on floating in a medicae harness')]),
 U(De, 'delaque-rogue-doc', 'Rogue Doc', 'Hanger-on', 'hanger-on', [('delaque-rogue-doc-gang-lookout', [0])], ['rogue-pair'], general=True),
 U(De, 'delaque-gang-lookout', 'Gang Lookout', 'Hanger-on', 'hanger-on', [('delaque-rogue-doc-gang-lookout', [1])], ['rogue-single', 'rogue-pair'], general=True),
 U(De, 'servant-of-the-silent-ones', 'Servant of the Silent Ones', 'House Agent', 'house-agent', [('servant-of-the-silent-ones', [0])], ['servant'], quotes=[('servant-of-the-silent-ones', 'a construct made by the Delaque Star Chamber, a House Agent')]),
 U(De, 'yageloth', 'Yageloth, the Master of Whispers', 'Named character (Bounty Hunter)', 'bounty-hunter', [('yageloth-the-master-of-whispers', [0])], ['yageloth'], De, 'named Delaque Bounty Hunter', quotes=[('yageloth-the-master-of-whispers', 'hooded psyker with a psychoteric blade on a wrist gauntlet')]),
 U(De, 'mind-locked-wyrd', 'Mind-locked Wyrd', 'Alliance fighter (Psi-Syndica)', 'hired-gun', [(MLW, [0])], ['mlw-wyrd', 'mlw-group'], None, 'Hired Gun for Psi-Syndica allies', general=True),
 # ---- Ironhead Squat Prospectors
 U(S, 'squat-prospector', 'Prospector', 'Ganger', 'gang', [(SG, [0, 1, 2, 3, 4, 5])], ['g-1', 'g-2', 'g-3', 'g-4', 'g-5', 'g-6', 'g-7', 'g-8']),
 U(S, 'squat-charter-master', 'Charter Master', 'Leader', 'gang', [(CM, [3, 4, 5]), (SG, [0])], ['cm-charterb', 'cm-chartera', 'g-7']),
 U(S, 'squat-drill-master', 'Drill Master', 'Champion', 'gang', [(CM, [6, 7, 8]), ('champion-with-mining-laser', [0])], ['cm-drilla', 'cm-drillb', 'ch-painted', 'ch-grey']),
 U(S, 'squat-exo-master', 'Exo Master', 'Champion', 'gang', [(CM, [0, 1, 2])], ['cm-exob', 'cm-exoa']),
 U(S, 'squat-exo-kyn', 'Exo-kyn', 'Prospect', 'gang', [(EK, [0, 2, 3, 4, 5])], ['ek-1', 'ek-4', 'ek-2', 'ek-3']),
 U(S, 'squat-techmite-autoveyor', 'Techmite Autoveyor', 'Exotic Beast (Techmite)', 'beast', [(CM, [9]), ('claim-jumper', [1])], ['cm-autoa', 'cm-autob']),
 U(S, 'squat-techmite-exovator', 'Techmite Exovator', 'Exotic Beast (Techmite)', 'beast', [(EK, [1]), ('orrin-grimjarl', [1])], ['ek-v1', 'ek-v2']),
 U(S, 'squat-techmite-oculi', 'Techmite Oculi', 'Exotic Beast (Techmite)', 'beast', [(TR, [1]), ('urson-grimjarl', [1])], ['ur-pair']),
 U(S, 'squat-svenotar-scout-trike', 'Svenotar Scout Trike', 'Mount', 'mount', [(TR, [0, 2])], ['tr-a']),
 U(S, 'squat-vartijan-exo-driller', 'Vartijan Exo-Driller', 'Brute', 'brute', [('vartijan-exo-driller', [0, 1])], ['ed-painted', 'ed-grey']),
 U(S, 'squat-skalvian-explorator', 'Skalvian Explorator', 'Vehicle', 'vehicle', [('skalvian-explorator', [0, 1])], ['sk-painted', 'sk-front']),
 U(S, 'squat-claim-jumper', 'Claim Jumper', 'Hanger-on', 'hanger-on', [('claim-jumper', [0])], ['cj-painted', 'cj-panel']),
 U(S, 'ragnir-gunnstein', 'Ragnir Gunnstein', 'Named character (Hanger-on, Ammo-jack)', 'hanger-on', [('ragnir-gunnstein', [0, 1])], ['rg-painted', 'rg-grey'], quotes=[('ragnir-gunnstein', 'Any gang can hire him')], general=True),
 U(S, 'grendl-grendlsen', 'Grendl Grendlsen', 'Named character (Bounty Hunter)', 'bounty-hunter', [('grendl-grendlsen', [0, 1])], ['gg-painted', 'gg-grey', 'gg-panel'], None, 'Squat Bounty Hunter', quotes=[('grendl-grendlsen', 'Rules for using him with any gang are included in the kit.')], general=True),
 U(S, 'urson-grimjarl', 'Urson Grimjarl', 'Named character (Bounty Hunter)', 'bounty-hunter', [('urson-grimjarl', [0, 1])], ['ur-pair', 'ur-panel'], None, 'Bounty Hunter', quotes=[('urson-grimjarl', "His weapon is a Jardlan 'longshot' hunting rifle.")]),
 U(S, 'orrin-grimjarl', 'Orrin Grimjarl', 'Named character (House Agent)', 'house-agent', [('orrin-grimjarl', [0, 1, 2])], ['or-painted', 'or-grey'], quotes=[('orrin-grimjarl', 'His weapon is the fractal pulse beamer')]),
 U(S, 'hagthor-and-aster', 'Hagthor Jarlun and Aster Felsturn', 'Abyssal Ferryman team (Squat and human)', 'named', [('hagthor-jarlun-and-aster-felsturn', [0, 1])], ['hj-pair', 'hj-hagthor', 'hj-aster']),
]

# Wargear vocabulary: each term must appear (case-insensitively) in the gallery text; tests check it.
# Canonical name first, then spellings the galleries also use.
WARGEAR = [
 ('Lasgun', []), ('Laspistol', []), ('Las carbine', ['lascarbine']), ('Las sub-carbine', []), ('Long las rifle', ['long las']),
 ('Suppression laser', []), ('Plasma gun', ['plasmagun']), ('Plasma pistol', []), ('Plasma cannon', []), ('Rad cannon', []), ('Rad gun', []),
 ('Rad beamer', []), ('Heavy las carbine', ['heavy las carbines']), ('Meltagun', []), ('Multi-melta', []), ('Heavy melta', []), ('Grav gun', ['gravgun']), ('Heavy flamer', []),
 ('Hand flamer', []), ('Flamer', []), ('Combi-weapon', []), ('Combi-plasmagun', []), ('Combi-melta', []), ('Power knife', []), ('Shock stave', ['shockstave']),
 ('Shock maul', []), ('Shock baton', []), ('Servo claw', ['servoclaw', 'servo-claws']), ('Energy shield', ['energy shields']),
 ('Autogun', []), ('Autopistol', ['auto pistol']), ('Stub gun', []), ('Servo shotgun', []), ('Sawn-off shotgun', ['sawn-off shotguns']),
 ('Combat shotgun', []), ('Shotgun', []), ('Heavy bolter', []), ('Boltgun', ['bolter']), ('Bolt pistol', []), ('Heavy stubber', []),
 ('Harpoon launcher', []), ('Grenade launcher', []), ('Pneumatic hammer', []), ('Fighting knife', []), ('Outrider flail', []),
 ('Blasting charge', []), ('Mechanic kit', []), ('Scrap welder', []), ('Trophy mace', []), ('Spud-jacker', []), ('Scrap shield', []),
 ('Knuckledusters', []), ('Ripper gun', []), ('Arc hammer', []), ('Demolition charge', []), ('Chainsword', []), ('Chainsaw', []),
 ('Power hammer', []), ('Power fist', []), ('Ironhead power fist', []), ('Ironhead combat shotgun', []), ('Ironhead inferno pistol', []), ('Ironhead grenade launcher', []), ('Ironhead autopistol', []), ('Power pick', []), ('Chainaxe', []), ('Inferno pistol', []), ('Bolt spitter', []),
 ('Heavy drill', []), ('Mining laser', []), ('Stone burner', []), ('Rock saw', []), ('Circular stone saw', []), ('Two-handed hammer', []),
 ('Shivver blade', []), ("Serpent's fangs", []), ('Web gun', []), ('Web pistol', []), ('Web gauntlet', []), ('Long rifle', []),
 ('Flechette pistol', []), ('Throwing knives', []), ('Sniper rifle', []), ('Jardlan longshot hunting rifle', ["jardlan 'longshot' hunting rifle"]), ('Fractal pulse beamer', []), ('Portable lascannon', []),
 ('Servo-medicae', []), ('Augurspex', []), ('Man-catcher', []), ('Refraction cloak', []), ('Rocket launcher', []), ('Maul', []),
 ('Storm-welder', []), ('Hydraulic drill', []), ('Seismic crusher', []), ('Gem extractor', []), ('Axe', [])]


# ---- Where each classification comes from. A type must be (a) found in this unit's own kit/photo text, (b) given by Game DESIGN's role,
# or (c) cited below. tests/unit.js enforces this per unit (no gang-wide substring matching).
WC_ORLOCK = dict(title='Warhammer Community: Sunday Preview - Orlocks rule the roads of Necromunda (25 Oct 2026)', url='https://www.warhammer-community.com/en-gb/articles/1bpkd6my/sunday-preview-orlocks-rule-the-roads-of-necromunda/')
WC_MOST_WANTED = dict(title="Warhammer Community: Classic characters are getting Necromunda rules (30 Jul 2026), 'Necromunda's Most Wanted' list", url='https://www.warhammer-community.com/en-gb/articles/xxoq2ns3/classic-characters-are-getting-free-necromunda-rules/')
TBT = dict(title='Tabletop Battles: Gangs of the Underhive & Outlands review (24 Aug 2026)', url='https://www.tabletopbattles.com/tabletop-battles-reviews-gangs-of-the-underhive-outlands')
TBT_ORLOCK = dict(title='Tabletop Battles: Underhive Journal, Orlocks review (31 Oct 2026)', url='https://www.tabletopbattles.com/tabletop-battles-reviews-underhive-journal-orlocks')
TBT_HOA = dict(title='Tabletop Battles: Necromunday, Halls of the Ancients review (28 Dec 2024)', url='https://www.tabletopbattles.com/necromunday-halls-of-the-ancients-review')
WC_NEW_ORLOCKS = dict(title='Warhammer Community: New Orlocks revealed for Necromunda (28 Sep 2026)', url='https://www.warhammer-community.com/en-gb/articles/tuafs5pk/new-orlocks-revealed-for-necromunda/')
EXT = {  # unit id -> sources for a type the unit's own text does not contain
 'orlock-road-shooter': [TBT_ORLOCK], 'orlock-road-blaster': [TBT_ORLOCK], 'orlock-road-engineer': [TBT_ORLOCK], 'orlock-road-enforcer': [TBT_ORLOCK],
 'van-saar-gang-fighter': [TBT], 'squat-exo-master': [TBT_HOA], 'squat-exo-kyn': [TBT_HOA], 'squat-svenotar-scout-trike': [TBT_HOA],
 'orlock-ogryn-minder': [WC_NEW_ORLOCKS, TBT_ORLOCK], 'vespa-minx-merdena': [TBT],
 'squat-techmite-autoveyor': [TBT_HOA], 'squat-techmite-oculi': [TBT_HOA],}
# Types written in one consistent form; the phrase in the kit text they are normalised from must still be in that text.
NORM_TYPE = {'yageloth': 'named Delaque Bounty Hunter', 'ragnir-gunnstein': 'named Squat Hanger-on'}
GD_TYPED = {'orlock-arms-master', 'orlock-wrecker', 'orlock-cyber-mastiff', 'van-saar-prime', 'van-saar-neotek', 'van-saar-cyberachnid', 'van-saar-ash-wastes-arachni-rig',
            'delaque-master-of-shadows', 'squat-charter-master', 'mind-locked-wyrd'}
# Fighter types that exist only in the 2026 edition; the 2017-2023 data has no rules for them (EDITIONS.md).
N26_ONLY = {'orlock-road-shooter', 'orlock-road-blaster', 'orlock-road-engineer', 'orlock-road-enforcer', 'orlock-ogryn-minder'}
# Not in N26_ONLY any more (Games DESIGN Editor round 2, MF1): Augurtek, Gunntek, Bioteknist, Teknomat (Hive Secundus / Book of Desolation, 2024),
# Exo Master, Exo-kyn and the Svenotar Scout Trike (Halls of the Ancients, 2025). They are N18-era books, not 2026; they get rulesPending below.
# Tools for the app-side corrections that must survive the Game DESIGN merge: see data/app-overlay.json (applied by tools/build.py).
NOTES = {  # sourced 2026 / classification notes, shown as "Edition note"
 'orlock-outrider-quad': [("2026 edition", "In the 2026 edition the Outrider Quad is described as an option that makes a fighter Mounted, not a separate vehicle. This entry keeps the 2017–2023 classification (Vehicle) used by the rules data.", [TBT])],
 'vespa-minx-merdena': [("Mounted", "The kit text puts Vespa on a quad. In the 2026 edition quads are a Mounted option rather than vehicles (see Outrider Quad), so the type reads 'mounted'.", [TBT])],
 'van-saar-ash-wastes-arachni-rig': [("2026 edition", "In the 2026 edition the Ash Wastes Arachni-rig is a Vehicle (Walker). The 2017–2023 rules data classes it as a Brute, and that is what this entry shows.", [TBT])],
 'van-saar-cyberachnid': [("Kit wording", "The kit text calls the Cyberachnid a Pet. The 2017–2023 rules data lists it as an Exotic Beast.", [])],
 'mind-locked-wyrd': [("2026 edition", "The 2026 'Most Wanted' list files this under Alliances & Delegations. The 2017–2023 rules data and the kit text spell it with an i; this app uses that spelling and finds both.", [WC_MOST_WANTED])],
 'urson-grimjarl': [("Weapon wording", "The kit listing calls Urson's weapon a custom sniper rifle. The rules data names it the Jardlan 'longshot' hunting rifle, which is the name used here and in the weapon filter.", [])],
}

TAG_DROP = {}  # Game DESIGN's card text names a different weapon; the kit line itself stays visible
def wslug(n): return re.sub(r'[^a-z0-9]+', '-', n.lower()).strip('-')
PATTERNS = []
for name, alts in WARGEAR:
    for t in [name] + alts:
        PATTERNS.append((t.lower(), wslug(name)))
PATTERNS.sort(key=lambda p: -len(p[0]))

def tag(text):
    t = ' ' + text.lower() + ' '; found = []
    for term, wid in PATTERNS:
        rx = re.compile(r'(?<![a-z-])' + re.escape(term) + r's?(?![a-z])')
        if rx.search(t):
            found.append(wid); t = rx.sub(' # ', t)
    return sorted(set(found))

def segment(text, name, others):
    """When one kit line offers two different fighters ("2x Road Blaster (...) or Road Engineer (...)"),
    keep only the part of the line that belongs to this fighter, for wargear tagging."""
    i = text.find(name)
    if i < 0: return text
    ends = [j for j in (text.find(o, i + len(name)) for o in others) if j > i]
    pre = [j for j in (text.rfind(o, 0, i) for o in others) if j >= 0]
    start = i if pre else 0
    return text[start:min(ends)] if ends else text[start:]

def main():
    kits = {(g, k['id']): k for g, d in gangs.items() for k in d['kits']}
    imgs = {i['id']: i for d in gangs.values() for i in d['images']}
    units = []
    for u in SEED:
        build = []
        for kid, idxs in u['build']:
            k = kits[(u['gang'], kid)]
            for i in idxs:
                c = k['checklist'][i]
                build.append(dict(kit=kid, kitTitle=k['title'], index=i, text=c['text'], photographed=c['photographed'], note=c['note']))
        ims = [f"{u['gang']}/{s}" for s in u['images']]
        for i in ims: assert i in imgs, i
        quotes = []
        for kid, q in u['quotes']:
            assert q in kits[(u['gang'], kid)]['facts'], (kid, q)
            quotes.append(dict(kit=kid, text=q))
        others = [x['name'] for x in SEED if x['gang'] == u['gang'] and x['name'] != u['name']]
        notgw = lambda b: re.search(r'not GW text|forum', b['text'], re.I)
        for b in build: b['filterable'] = not notgw(b)
        wg = [w for w in tag(' ; '.join(segment(b['text'], u['name'], others) for b in build if b['filterable'])) if w not in TAG_DROP.get(u['id'], [])]
        ev = json.dumps([[k['title'], k['facts'], k['checklist']] for (g_, kid_), k in kits.items() if g_ == u['gang'] and kid_ in {x['kit'] for x in build}] +
                        [[imgs[i][f] for f in ('label', 'role', 'loadout', 'note')] for i in ims], ensure_ascii=False).lower()
        if u['type'] is None: tsrc = None
        elif u['id'] in EXT: tsrc = dict(kind='external', sources=EXT[u['id']])
        elif u['id'] in GD_TYPED: tsrc = dict(kind='game-design')
        elif u['type'].lower() in ev or NORM_TYPE.get(u['id'], '\0').lower() in ev: tsrc = dict(kind='gallery')
        else: raise SystemExit(f"type not sourced for {u['id']}: {u['type']!r}")
        units.append(dict(id=u['id'], gang=u['gang'], name=u['name'], type=u['type'], category=u['category'],
            tiedTo=u['tiedTo'], tieNote=u['tieNote'], buildOptions=build, quotes=quotes, images=ims, wargear=wg,
            general=u['general'], typeSource=tsrc, n26Only=u['id'] in N26_ONLY,
            editionNotes=[dict(label=l, text=t, sources=src) for l, t, src in NOTES.get(u['id'], [])],
            # --- Game DESIGN fields: null = "Data pending from Game DESIGN" in the app
            summary=None, role=None, profile=None, wargearList=None, skills=None, specialRules=None, cost=None,
            background=None, sources=[dict(type='verified-gallery', gang=u['gang'])], status='gallery-only'))
    for gid, d in gangs.items():
        for i in d['images']:
            pass
    used = sorted({w for u in units for w in u['wargear']})
    wargear = [dict(id=wslug(n), name=n, aliases=a, profile=None, traits=None, cost=None, rarity=None, status='name-only')
               for n, a in WARGEAR if wslug(n) in used]
    (D / 'units.json').write_text(json.dumps(dict(schemaVersion='1.0', units=units), ensure_ascii=False, indent=1), encoding='utf-8')
    (D / 'wargear.json').write_text(json.dumps(dict(schemaVersion='1.0', wargear=wargear), ensure_ascii=False, indent=1), encoding='utf-8')
    # image wargear tags (from the photo loadout text; inherit the photo's uncertainty)
    for gid, d in gangs.items():
        for i in d['images']:
            tags = [] if re.search(r'not GW text|forum', i['loadout'] or '', re.I) else tag(i['loadout'])
            drop = [w for uid, ws_ in TAG_DROP.items() for w in ws_ if any(x['id'] == uid and i['id'] in x['images'] for x in units)]
            i['wargear'] = [w for w in tags if w not in drop]
        (D / 'gangs' / f'{gid}.json').write_text(json.dumps(d, ensure_ascii=False, indent=1), encoding='utf-8')
    index = dict(schemaVersion='1.0', title='Necromunda Companion data',
        gangs=[dict(id=g, file=f'gangs/{g}.json', status='verified-gallery') for g in GANGS],
        units='units.json', wargear='wargear.json', dramatisPersonae='dramatis-personae.json',
        pending=['Gangs not yet supplied (Game DESIGN)', 'Fighter profiles, skills, special rules, costs', 'Wargear profiles and traits', 'Dramatis Personae', 'Background text'])
    (D / 'index.json').write_text(json.dumps(index, ensure_ascii=False, indent=1), encoding='utf-8')
    dp = D / 'dramatis-personae.json'
    if not dp.exists():
        dp.write_text(json.dumps(dict(schemaVersion='1.0', status='pending', note='No Dramatis Personae are labelled as such in the four verified galleries. Game DESIGN supplies this list.', entries=[]), indent=1), encoding='utf-8')
    print(f'units {len(units)}; wargear terms {len(wargear)}')

if __name__ == '__main__':
    main()
