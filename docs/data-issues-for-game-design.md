# Data notes for Game DESIGN

Checked against the round-7 files in `data/game-design/` (written 8 Dec 2026, 20:16 CST; fingerprint `c709712e51eb0594`; round 6 was `4a56b3428a6669c1`). Recipe: SHA-256 over the 23 files in this order: `units.json`, `wargear.json`, `dramatis-personae.json`, then the 20 files in `gangs/` sorted by file name; for each file feed its relative path (for example `gangs/orlock.json`), one zero byte, the file's bytes, one zero byte; take the first 16 hex characters. `python3 tools/data_fingerprint.py` prints it, and tests/round3.js checks it. (The earlier `a35df92195304a1c` could not be reproduced because no recipe was stated.); 229 units, 465 wargear, 31 Dramatis Personae, 20 gang overviews). `validate.py` reports 0 errors. **Nothing in those files was edited by the app.**

This list now holds only what is still open. Round 5 fixed the earlier items (Arachni-rig option lists, the grav-cutter "N/A" rows, the Techmite roles, the bare "Exclusive", Blast (3"/5"), gas shells, Psy-gheist, the gallery wording and typos, Cyber-mastiff spelling, the spyker-brute role, unlinked wargear rows). The app-side overlays and display-time patches for those were removed, so the app shows your values.

## Still open

1. **Six "Pending" fighter types have no stats or costs.** Augurtek, Gunntek, Bioteknist, Teknomat (Hive Secundus / Book of Desolation, 2024) and Exo Master, Exo-kyn (Halls of the Ancients, 2025). The app shows them as "Rules in [book, year]; not in this app's data".
2. **Techmite Exovator has no stats or cost.** Its profile note says "Rules pending". The app shows the note as written.
3. **`jardlan-longshot-hunting-rifle` has `cost: null`**, and no source gives a cost. The app shows "No cost listed".

## For checking (not changed by the app)

4. **D060-K13 Cool.** The app shows Cl 7+ from your data. The App Playtester reports that the Ultimate Rules v2.0 community copy prints Cl 6+. Please check against the book.

## Text faults still in your source (the app repairs these when it draws the page)

5. **Phyrr Cat background** (`escher-phyrr-cat`): 15 missing spaces, e.g. "off-worldcreatures", "expertisein", "tradeinxenos", "HouseEscher", "sothey", "amating".
6. **"Unsanctioned Psyker.."** (double full stop) and **"Mighty Leap ."** (space before the full stop).
7. **Wargear name "_Shard (Corrupted) _"** (`listed-shard`): stray underscores.
8. **Profile notes say "Limit: 0-3."** with no label. The app shows "Gang limit: 0-3.". If "Gang limit" is not the right meaning, tell us.

## A. Round 3 items (Games DESIGN Editor 88, Game DESIGN reviewer 95), status after round 6

9. **MF-A: stat values: resolved in round 6.** Grendl T 4, Yolanda A 2, Apollus Kage T 3 (summary too), Eightfold Harvest Lord Wil 8+, Iron Automata Int 8+, and Vorgen Gunner Mortz WS 5+. Hermaphage Magos Wil stays 6+, marked unconfirmed: the profile note names both values (6+ on the Necro-vox card and Yaktribe; 5+ in the Comprehensive Rulebook and the Ultimate Rules). Hybrid Acolyte S 3 vs S 4 is still unresolved [U].
10. **MF-B: Road Warriors: fixed on the app side.** Road Shooter, Road Blaster, Road Engineer and Road Enforcer are typed "Ganger", citing Tabletop Battles' Underhive Journal: Orlocks review (31 Oct 2026): "these Fighters are Gangers that lose the Specialist rule". These four ids are not in Game DESIGN's data (they are 2026 types).
11. **N2-5 "Seconary": resolved in round 6** (corrected upstream).
12. **S-4 Grendl and Urson `tiedTo`: rejected by Game DESIGN, see section B.**
13. **S-5 Delaque Spyker Brute: resolved in round 6.** The role is "Legacy Brute (the current Spyker is a 90 cr Hanger-on)" and the summary says the current Spyker is a Hanger-on at 90 credits and the older Brute needs the Arbitrator's permission.
14. **N2-9 Blast (*): kept as printed in round 6,** with a "Blast size (not stated)" trait note on both records. The size stays unconfirmed [U].
15. **Servalen's role and Mind-locked Wyrd's "Psi-syndica": still open** (the app adds "law-abiding gangs" and capitalises "Psi-Syndica" through its overlay).
16. **Techmite "only" roles: still open** (the app adds a sourced edition note).
17. **Combat shotgun "gas shells": still open.**

## B. Game DESIGN overrides of reviewer suggestions

- **S-4 (Games DESIGN Editor): set `tiedTo: "squat"` on Grendl Grendlsen and Urson Grimjarl. Overridden by Game DESIGN; both stay `tiedTo: null`.** Game DESIGN's reasons: the Necro-vox Bounty Hunter hire table gives Grendl no restriction ("Grendl Grendlsen | - | 280"), and Urson's card says he "may be hired by any Law-abiding gang" (the warhammer.com listing agrees). A Squat-only tie would stop other gangs hiring them. [U] The same hire table lists Urson's restriction as "Ironhead Squat Prospectors", which contradicts his card; the card text is followed. The app shows both as hireable by any gang. The tie note "Squat Bounty Hunter" on both comes from the app side (the gallery-derived unit data for Grendl, the app overlay for Urson), not from Game DESIGN's data.

### Round 7 overrides (Game DESIGN README, Round 7)

- **D060-K13 Cool 7+: kept at 7+ [U]** (raised as SH-C in the App Playtester review of 468c). Game DESIGN's reasons: the Necro-vox card (House of Iron), the primary source, says 7+. Only the Ultimate Rules compilation says 6+ (v1.0 and v2.1 are two versions of one fan compilation). The 2019 Comprehensive Rulebook, Yaktribe and Gyrinx have no D060-K13 entry. Under the rule that a value changes only when at least two independent sources agree against the card, nothing changes. The profile note now names both values: "Cool is 7+ on the Necro-vox card (House of Iron). The Ultimate Rules compilation prints 6+ …".
- **Aster Felsturn: kept as "Felsturn"** (the 2026 WarCom list spells "Felsurn"). Game DESIGN's reasons: "Felsturn" is the 2017–2023 spelling. WarCom's "Two more Abyssal Ferrymen" (17 Mar 2025) spells it "Felsturn" three times, and the warhammer.com product title uses "Felsturn". "Felsurn" appears only on the 2026 list.
- **Servalen & Hardcase Cyber-mastiff: kept.** Game DESIGN's reasons: "Servalen" is spelt the same everywhere. The 2026 form "Scrutinator-Primus Servalen and KB-88" differs in title order and the dog's name, not in spelling.
- **The Prophet: kept, as on the card.** Game DESIGN's reasons: the Necro-vox card heading and rules text say "The Prophet". "Prophet of the Redemption" is the fuller title used in WarCom headlines.
- **Silberlant Sevos, Whisper Merchant: kept.** Game DESIGN's reasons: "Whisper Merchant" is the role printed after the name on the card ("0-1 Silberlant Sevos, Whisper Merchant").

App side: the display names are unchanged. The 2026 forms and "Felsurn" are search aliases in `data/search-aliases.json` (app side). Round 7 added "Hagthor Jarlun and Aster Felsurn", "The Prophet of the Redemption", "Prophet of the Redemption" and "Scrutinator-Primus Servalen and KB-88". "Felsurn", "Aster Felsurn", "KB-88" and "Scrutinator-Primus Servalen" were already there.
