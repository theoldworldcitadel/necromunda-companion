# Necromunda Companion — status

Build: **067a3b3e80fe** (service-worker cache `nc-067a3b3e80fe`), built 8 Dec 2026, CST (Game DESIGN rounds 6 and 7 merged; App Playtester 468c and Reviewer r3 items).
**Local private preview only. Not published, pushed, deployed or submitted anywhere.** Photo licensing is unresolved (docs/photo-licensing.md), which blocks any public release.

## What is in it
- **20 gang entries**: 18 gangs plus the two shared sections, Hired Guns and Bounty Hunters. Every one has Game DESIGN's overview.
- **270 fighter entries** (249 with a full stat line), **493 wargear entries** (Game DESIGN's 465 plus 28 terms from the photo galleries), **56 Dramatis Personae** (Game DESIGN's 31 plus 28 flagged from the Warhammer Community Dramatis Personae list, 3 of them overlapping; sourced in data/dp-flags.json; 4 names on that list have no entry in the data and the page says so).
- **206 photos** and 59 kits for four gangs (Orlock 53, Van Saar 62, Delaque 38, Squat 53), each with a label and a source credit. The other 14 gangs say plainly that they have no verified photos yet.
- Search, filters (gang, kind, role, wargear), paged lists, photo archive (two columns on a phone, paged), photo viewer with zoom, swipe and keyboard, offline PWA.
- Rules edition: Necromunda 2017 edition (N18), books to Oct 2023 (community copy of the official books), stated on the home page, the footer and Sources & edition. 2026 differences appear only as sourced "Edition notes". Five 2026-only fighter types are marked "2026 only"; seven types from later 2017-edition books (Hive Secundus 2024, Halls of the Ancients 2025) are marked "Rules pending · [book, year]".

## Data
- `data/game-design/` is Game DESIGN's delivery (schema 1.0, round 5, last written 8 Dec 18:04). It is never edited here; the build merges it by id over the gallery data.
- Where their data and a reviewer disagree, the data wins. The list is in docs/data-issues-for-game-design.md.
- Every wargear id used by a fighter, a wargear row or a note resolves (checked in tests/unit.js).

## Reviewer fixes
All listed fixes from Games DESIGN Editor, Game DESIGN reviewer, App Playtester and Reviewer are in and covered by a test, except the two photo items that cannot be done without new sourcing (see below).

## Tests (all green on 067a3b3e80fe; `tests/run-all.sh`, about 7 minutes)
| Suite | Result |
|---|---|
| unit (data, links, counts, sources) | 15258 passed |
| contrast | 43 passed |
| e2e (routes, filters, offline, lightbox) | 133 passed |
| fixes (reviewer regressions) | 76 passed |
| round2 (Playtester SH1-SH7, Reviewer r2, overlay, photo sources) | 41 passed |
| round3 (Games DESIGN Editor r3, Game DESIGN reviewer rescore 2, data fingerprint) | 48 passed |
| playtester4 (SH-A, SH-B, Prev name, Dramatis search, empty gangs, round 7, Squat photo sources) | 18 passed |
| a11y (axe, 1121 pages at 360 and 1280 px) | 4486 passed |
| overflow | 4 passed |
| overlay (synthetic Game DESIGN data) | 21 passed |

## Run
- Rebuild: `python3 tools/import_galleries.py && python3 tools/build_units.py && python3 tools/build.py`
- Test: `tests/run-all.sh`
- Preview: `cd dist && python3 -m http.server 8080` (needed for offline mode); index.html also opens from file://.
- Screenshots: `node tools/screenshots.js` (writes preview/). The preview zip is made from dist/ (see preview/README.txt).

## Known limitations
- Photo licensing unresolved; no Games Workshop logos are used.
- orlock/fw-ash still shows its "15+" roundel (painting it out would cut a component); 33 photos are under 500 px and are tagged "Low resolution"; van-saar/fw-ch-a is cut at its right edge in the source photo. Details in docs/photo-licensing.md.
- Fourteen gangs have no verified photos.
- Open data questions for Game DESIGN: docs/data-issues-for-game-design.md section A.
- Not tested: real devices, iOS Safari, Firefox, a screen reader, a real install.

## Round 2 (final)
Round 2 covers the Games DESIGN Editor (85) and Game DESIGN reviewer (94) fixes, the App Playtester's findings (86, SH1-SH7 plus nice-to-haves) and Reviewer's two must-fixes and eight should-fixes. Each is covered by a test (tests/fixes.js, tests/round2.js, tests/e2e.js, tests/unit.js).

**Games DESIGN Editor and reviewer fixes (done earlier in round 2)**
- Also kept from that pass: edition wording (S-a), Cyberachnid and Urson edition-note sources, Mind-locked Wyrd and Grendl/Urson tie notes, photo tab title "Autoveyor", Wrecker and Arms Master photo captions, footnote asterisks shown as "Note 1…4", test builds no longer write build-cache/, the preview zip includes docs/. Spelling "Hystrar" is kept (it is the correct spelling).
- MF1 / M1: Augurtek, Gunntek, Bioteknist, Teknomat, Exo Master and Exo-kyn are "Rules pending · [book, year]", not 2026-only. The Pending paragraph prints once per page.
- MF2: Svenotar Scout Trike is a Vehicle (rules pending, Halls of the Ancients). MF3: the Techmites are "Exotic Beast (Techmite)" (round-5 data).
- MF4: internal "Editorial review" sources are gone from every page (a test scans the whole data set). MF5: 56 Dramatis Personae (Game DESIGN's 31 plus 28 flagged from the Warhammer Community list, 3 overlapping).
- Round-5 data is merged (229 units, 465 wargear, 31 Dramatis Personae, 20 gang files). The app overlay for the Arachni-rig option lists, grav-cutter rows and Techmite roles was removed, so the data's values show. `data/app-overlay.json` now holds only editorial notes and sources that Game DESIGN's data does not have (fighters pending rules, edition notes, tie notes). A test fails if an overlay value duplicates the data again.

**App Playtester**
- SH1: the photo viewer fits the whole photo (object-fit: contain) at 1280x800, 1024x600 and 844x390; checked in tests/round2.js.
- SH2: all 52 large viewer photos are precached (best effort, so one failed file cannot fail the install); if a large photo fails to load, the viewer shows the normal photo.
- SH3: index.html is 125 KB. The rules data is a separate `data.js` (with a gzip copy `data.js.gz` that the page unpacks in the browser), both precached; file:// still works.
- SH4: typing part of a wargear name no longer leaves an earlier filter applied behind the scenes.
- SH5: no internal review source on any page. SH6: wargear without a profile shows "Profile not yet listed"; the index says "493 entries (279 with a weapon profile)". SH7: roles read like "Named House Agent · law-abiding gangs · hired by House Delaque".
- Also done: Previous and Next both show at the ends of the photo pager; manifest screenshots (phone and desktop, regenerated in this build); one search box on the desktop search page; "wargear" no longer matches everything; exact-name matches rank first (Plasma gun is in the top 5 for "plasma"); Show more keeps keyboard focus on the first new item; wargear index Category and Cost filters; "_Shard (Corrupted) _" shown clean; empty gangs are labelled in the Gang filter; no two fixed pages share a title (filtered views of a list share that list's title); service worker serves an empty cache on a slow network; Dramatis Personae intro reworded; "Escher only" capitalisation; the Chaos Spawn text-stat grid has no grey filler cells.
- D060-K13 Cl 7+ vs 6+ is logged for Game DESIGN (docs/data-issues-for-game-design.md, item 4).

**Reviewer**
- Must-fix 1 (offline large photos): see SH2; tested offline. Must-fix 2: the Previous/Next bar does not cover the title on phone photo pages (tested on four photos).
- Should-fixes: the Top button sits in the top bar on phones and covers no card text; the gang-tab "›" cue does not overlap labels; special-rule rows, key/value links and kit titles are at least 44 px; the Phyrr Cat background spaces, "Unsanctioned Psyker..", "Mighty Leap ." and the Grenade Launcher footnotes read cleanly; "Limit: 0-3." reads "Gang limit: 0-3."; delaque/g1's neighbour strips are painted out.
- **Photo source pages: 180 of 206 photos now name their own page** (was 134). The 46 Van Saar additions come from the Van Saar gallery's own build records (data/photo-sources.json, tools/photo_sources.py). 17 more Squat photos were later matched by image to Squat gallery source files (see "Reviewer r3" below), so 197 of 206 name their page. The 9 left are Squat photos whose source file has no verifiable page among the kit links.
- **squat ek-v1 / ek-v2 not re-cropped**: they are native-resolution crops (scale 1.000) of the 1840x1900 raw Exo-kyn group photo (raw/gw-99120599073-0.jpg), the largest source the gallery holds; final/ek-group.jpg (1549x1600) is a smaller copy of the same photo. The raw file shows more of the surroundings but no more detail of the Techmite itself. The only other Techmite photo there (920 px) shows a different pose. They stay tagged "Low resolution".

## Round 3
Round 3 covers Games DESIGN Editor's round-3 review (88) and the Game DESIGN reviewer's rescore 2 (95, N2-1 to N2-9). Tests: tests/round3.js.
- **MF-C and N2-1, "Rules pending" wording:** the badge and box now read "Rules in [book, year]; not in this app's data". The box says the type is from a 2017-edition book, not a 2026-only type, and that the rules are published in that book but are not in this app's data. The old claim "not in the 2026 edition" is gone. The "Still to come" sentence says the same. The ROLE row no longer shows "Pending (…)". The summary's leading "Rules pending." label is not shown.
- **S-1 and N2-2, later books:** edition notes on the Squat gang page (predates Halls of the Ancients, 2025), the Van Saar gang page (predates Hive Secundus / Book of Desolation, 2024, which adds the Tek-hunters) and on the Techmite Autoveyor ("Claim Jumper only") and Techmite Oculi ("Urson Grimjarl only") pages. The notes use only what the reviews cite and are sourced to the Sprues & Brews and Tabletop Battles Halls of the Ancients reviews, and to Warhammer Community's Tek-Hunters article.
- **S-2, search aliases:** "Kria the Huntress", "KB-88", "Scrutinator-Primus Servalen", "Deacon Malakev" and "Lady Haera 13th Daughter" now find the existing entries.
- **S-3 and S-6:** Servalen's role reads "Bounty Hunter · law-abiding gangs" and Mind-locked Wyrd's reads "Alliance fighter (Psi-Syndica)", both through the app overlay. The edition.json `terms` line now mentions later N18 books.
- **S-7:** the Sprues & Brews rule text on the Exo Master and Exo-kyn pages is shown in a box labelled "Reported by Sprues & Brews, not from the book", and is not repeated in the summary.
- **N2-3:** the Exo Master page's Kits row lists both "Charter Masters and Drill Masters" and "Ironhead Squat Prospectors Exo-kyn" (the kit facts say the Exo-kyn kit is "also usable as Exo Masters").
- **N2-4:** the Dramatis Personae intro no longer repeats itself. **N2-6:** the listed-shard tab title no longer ends in " _".
- **N2-7:** the preview zip leaves out docs/round2-progress.md and docs/round3-progress.md (tools/make_preview.py).
- **N2-8:** the data fingerprint in docs/data-issues-for-game-design.md now has an exact recipe (tools/data_fingerprint.py); it is `2eff2b8554616daf`.
- **Data-side, logged for Game DESIGN:** MF-A stat values, MF-B Road Warrior typing, N2-5 "Seconary", S-4 Grendl/Urson tiedTo, S-5 Spyker line, N2-9 Blast (*). See docs/data-issues-for-game-design.md, Round 3.
- **warhammer.com kit links** (Orlock Arms Masters & Wreckers, Van Saar Champion with Cyberachnids, Urson Grimjarl): curl got HTTP 202 with a bot-check page and WebFetch got 403. The Internet Archive's closest snapshots are also recorded as 202, so the three pages could not be checked.

## Open
- Game DESIGN: six pending fighter types and the Exovator have no stats; the jardlan longshot has no cost; D060-K13 Cl; source-text faults (docs/data-issues-for-game-design.md).
- Squat photo source pages: 9 remain unrecorded (tr-box, ek-box, ed-grey, sk-painted, sk-front, or-grey, or-painted, ur-pair, ur-panel); see "Reviewer r3".
- Everything under "Known limitations" above.

## Round 6, 7 and reviewer/playtester items (build after 08654fae3a1c)
- **Game DESIGN round 6 data merged** (229 units, 465 wargear, 31 DP, 20 gangs). Rendered values: Grendl T 4, Yolanda Skorn A 2, Apollus Kage T 3, Eightfold Harvest Lord Wil 8+, Iron Automata Int 8+, Vorgen Mortz WS 5+, Hermaphage Magos Wil 6+ (note gives both values). The four Road Warriors are typed "Ganger" (Tabletop Battles, Orlocks review).
- **Game DESIGN round 7 merged:** the D060-K13 profile note names both Cool values; Cl stays 7+. No name spellings changed (Servalen, The Prophet, Silberlant Sevos, Aster Felsturn). Search aliases added for the 2026 forms and "Felsurn". Overrides are logged in docs/data-issues-for-game-design.md section B.
- **App Playtester (468c, 89):** SH-A touch double-tap now toggles zoom once; SH-B on desktop a click on the picture keeps the viewer open and double-click zooms, while the backdrop and close button close it (tests/playtester4.js, 390x844 touch and 1280x800). Prev/Next accessible names match the visible text; searching "Dramatis" returns all 56; Malstrain and Spyrers show an empty state instead of the "rules data" sentence; 12 px and 12.5 px text raised to 13 px; desktop inline links are at least 24 px tall.
- **Reviewer (468c r3):** 17 of the 26 Squat photos now name their source page (197 of 206 photos overall); 9 Squat photos stay "not recorded" (source not verifiable among the kit links). Docs now say the 1840x1900 raw is the largest source for the ek-v1/ek-v2 crops. van-saar/fw-ch-a was not swapped for fw-ch-b: they are different Champions (cloaked with lasgun vs. uncloaked with a servo-claw).
- **Process:** earlier preview zips are kept.
