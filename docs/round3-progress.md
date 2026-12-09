# Round 3 progress (append-only)
- 2026-12-08 19:53:34 started from 468cda2a053f. Reading reviews.
- MF-C/N2-1 wording, role row, DP intro, shard title, gang notes support, overlay keys (role, kitsAdd, reportedRules, gangNotes) done in code
- overlay: servalen role, mind-locked wyrd role, techmite edition notes, reported-rules boxes, exo master kitsAdd, squat/van-saar gang notes; aliases x4; edition terms reworded. Built
- exo master/exo-kyn: summary's Sprues sentence removed from display (shown in labelled 'Reported by Sprues & Brews' box)
- van-saar gang note sourced to WC Tek-Hunters article
- data-issues updated with round-3 data-side list; fingerprint recipe tools/data_fingerprint.py = 2eff2b8554616daf
- full rebuild done (import_galleries, build_units, build); round3 tests 48 pass, fixes 76 pass
- full run-all green on 08654fae3a1c (unit 15258, contrast 43, e2e 133, fixes 76, round2 41, round3 48, a11y 4486, overflow 4, overlay 21)
- DONE round 3: build 08654fae3a1c; preview zip (dist/ + docs/, no progress logs) + 10 screenshots; 468c preview deleted; status.md updated
- 2026-12-08 20:07:19 round 6 merge started (from 08654fae3a1c)
- round 6: Road Warriors typed Ganger in tools/build_units.py (EXT cites TBT Orlocks review), data/units.json, tests/unit.js:126. Rebuilt
- docs/data-issues: round-6 status per item; section B = S-4 override with GD reasons. fingerprint 4a56b3428a6669c1
- tests/round3.js extended for round-6 stats, Road Warrior typing, Spyker, Blast note, [U] marker scan

## Playtester 468c (89) steering items
- SH-A (touch double-tap): the browser's touch-generated `dblclick` (a MouseEvent, so it has no `pointerType`) toggled the zoom back. The dblclick handler now also skips when `sourceCapabilities.firesTouchEvents` or when a touch pointerup happened in the last 700 ms. Verified at 390x844 with real touch: double-tap gives scale 2.5 and stays there; a second double-tap gives 1.
- SH-B (desktop): a click closes the viewer only when it lands on the stage outside the picture's visible rect (letterbox/backdrop); the picture itself does nothing; the close button closes. Verified at 1280x800.
- tests/playtester4.js added (11 checks) and wired into tests/run-all.sh.
- Cheap extras: Prev/Next aria-labels = "Prev"/"Next"; "Dramatis" search indexes "Dramatis Personae" for units with dp (56 results); Malstrain/Spyrers no-photo box now says "No fighter entries are listed for this gang yet." instead of "…rules below come from the rules data."; 12px and 12.5px font sizes raised to 13px; desktop (fine-pointer) inline source/credit/edition/crumb links get min-height 24px (phones already 44px).
- Port 8931: node srv.js pid 1355552 (started 18:25) was not started by this worker; left running.
- Round 7 picked up (data/game-design/ 20:16): D060-K13 profile note names both Cl values, Cl 7+. Section B of docs/data-issues-for-game-design.md logs the five round-7 overrides. search-aliases.json gained 4 aliases; no name spellings changed.
- Reviewer r3: 17 Squat photos got a source page by image matching (197/206 recorded); 9 left unrecorded. ek-v1/v2 docs say 1840x1900 raw. fw-ch-a not swapped (different model from fw-ch-b). Earlier preview zips kept.
- Final: build 067a3b3e80fe; run-all all green (playtester4 18); preview zip preview/necromunda-companion-preview-067a3b3e80fe.zip + 10 screenshots; 0865 zip kept; status.md updated.
