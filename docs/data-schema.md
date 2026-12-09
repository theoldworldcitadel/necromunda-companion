# Necromunda Companion: data format for Game DESIGN

Schema version **1.0**. This is the exact format the app reads. Send JSON files (UTF-8) and they drop straight into the app without code changes.

## Where to put your files

Put everything you send in **`data/game-design/`**:

```
data/game-design/
  units.json                 fighters, hired guns, bounty hunters, brutes, beasts, vehicles…
  wargear.json               weapon and equipment profiles
  dramatis-personae.json     Dramatis Personae
  gangs/<gang-id>.json       one file per gang: overview for an existing gang, or a whole new gang
```

Then run `python3 tools/build.py`. The build merges your files over the gallery data **by `id`**:

- Your non-null fields win. Fields you leave out or set to `null` keep what is there already.
- Photos, kit contents and build options from the four verified galleries are kept. You don't need to resend them.
- A new `id` adds a new entry.
- Leave a field `null` (or leave it out) when you don't have it. The app shows a labelled **Data pending** block. Never use filler text.

Every entry must have a `sources` list (see below), because every fact in the app has to trace back to a source.

Don't send images. Photos come only from the verified galleries in this preview.

## Ids

- Lower-case, `a-z`, `0-9` and `-` only, e.g. `orlock-road-captain`.
- Gang ids already in use: `orlock`, `van-saar`, `delaque`, `squat`.
- To fill in an existing entry, use the `id` it already has. The full list is in `data/units.json` (58 entries) and `data/wargear.json` (81 terms). Example ids: `orlock-road-sergeant`, `van-saar-archeotek`, `delaque-nacht-ghul`, `squat-drill-master`, `slate-merdena`, `grendl-grendlsen`.

## units.json

```json
{
  "schemaVersion": "1.0",
  "units": [ <Unit>, ... ]
}
```

**Unit**

| Field | Type | Required | Meaning |
|---|---|---|---|
| `id` | string | yes | Stable id. Reuse an existing id to fill in that entry. |
| `gang` | string | yes for new entries | Gang id this entry belongs to (house or faction). |
| `name` | string | yes for new entries | Display name, exactly as in the source. |
| `category` | enum | yes for new entries | One of `gang`, `beast`, `brute`, `vehicle`, `hired-gun`, `bounty-hunter`, `hanger-on`, `house-agent`, `named`, `dramatis-personae`, `unclassified`. |
| `type` | string or null | no | Fighter type as the source words it, e.g. `Leader`, `Champion`, `Specialist`. |
| `tiedTo` | string or null | no | Gang id, for hired guns and bounty hunters tied to one gang. These are listed under "Hired guns tied to …" on that gang's page and grouped by gang on the Hired Guns and Bounty Hunters pages. |
| `tieNote` | string or null | no | The source's own wording for the tie, shown as a tag, e.g. `Orlock Hired Gun`. |
| `summary` | string or null | no | **What they do**: the fighter's role and job at the table. A short paragraph. |
| `role` | string or null | no | One-line role, shown next to Type. |
| `profile` | object or null | no | `{ "stats": [ {"label": string, "value": string}, ... ], "note": string or null }`. Use the column labels and order exactly as printed in the source. `value` is a string, so `5"`, `4+` and `-` are fine. |
| `wargearList` | array or null | no | Wargear the fighter can take: `[ {"wargear": <wargear id or null>, "name": string or null, "cost": number or null, "note": string or null}, ... ]`. Use a `wargear` id from wargear.json where one exists, so the wargear filter finds this fighter. Otherwise set `name`. |
| `skills` | array or null | no | `[ {"name": string, "text": string or null}, ... ]`, e.g. skill sets or starting skills. |
| `specialRules` | array or null | no | `[ {"name": string, "text": string or null}, ... ]`. |
| `cost` | number, object or null | no | A credits number, or `{"credits": number or null, "note": string or null}`. |
| `background` | string or null | no | Background text, quoted or summarised from the source. |
| `images` | array | no | Gallery image ids, e.g. `"orlock/rs-captain"`. Only ids that already exist in `data/gangs/*.json`. |
| `sources` | array | **yes** | `[ {"type": "book" or "gallery" or "web" or "other", "title": string, "page": string or null, "url": string or null}, ... ]`. |

Don't send these. The build fills them from the galleries: `buildOptions`, `quotes`, `wargear` (the tag list), `status`.

## wargear.json

```json
{ "schemaVersion": "1.0", "wargear": [ <Wargear>, ... ] }
```

| Field | Type | Required | Meaning |
|---|---|---|---|
| `id` | string | yes | Reuse an existing id (e.g. `harpoon-launcher`, `plasma-gun`, `web-gauntlet`) or add a new one. |
| `name` | string | yes for new entries | Name as printed. |
| `aliases` | array of strings | no | Other spellings, used by search. |
| `profile` | array or null | no | One item per firing mode or profile: `[ {"name": string or null, "stats": [ {"label": string, "value": string}, ... ]}, ... ]`. Column labels and order exactly as in the source. |
| `traits` | array or null | no | `[ {"name": string, "text": string or null}, ... ]`. |
| `cost` | number or null | no | Credits. |
| `rarity` | string or null | no | As printed, e.g. a Rare or Illegal value. |
| `sources` | array | **yes** | Same shape as for units. |

## dramatis-personae.json

```json
{ "schemaVersion": "1.0", "status": "supplied", "entries": [ <Unit>, ... ] }
```

Entries use the **Unit** shape. `category` defaults to `dramatis-personae`. The four galleries label no model as a Dramatis Persona, so this list comes entirely from you.

## gangs/<gang-id>.json

Use this to add an overview to an existing gang, or to add a whole new gang:

```json
{
  "schemaVersion": "1.0",
  "id": "<gang id>",
  "name": "<display name, required for a new gang>",
  "overview": "<string or null>",
  "sources": [ { "type": "book", "title": "...", "page": null, "url": null } ]
}
```

A new gang without photos is fine. Its fighters show "No photo yet", and its kits and photos sections stay empty until verified photos exist. Put the new gang's fighters in `units.json` with `"gang": "<gang id>"`.

## What is in data/ already (for reference; don't edit)

- `data/index.json`: list of data files and pending areas.
- `data/gangs/<id>.json`: imported from the verified galleries by `tools/import_galleries.py`. Holds `kits[]` (`title`, `boxName`, `category`, `facts`, `checklist[] {photographed, text, note}`, `links[]`, `images[]`), `images[]` (`label`, `role`, `loadout`, `note`, `uncertain`, `kind`, `credit {kit, links[], provenance[]}`, `file`, `thumb`) and `notes[]`.
- `data/units.json`: built by `tools/build_units.py`. Each entry's name and type are gallery wording, and its build options are the gallery checklist lines, quoted word for word.
- `data/wargear.json`: weapon names found in the gallery kit text. Profiles are all `null` (pending).
- `data/img/`: WebP copies of the gallery photos (full size up to 1000px, plus 360px thumbnails).

## Checking a delivery

`node tests/overlay.js` builds a throwaway copy with test files covering every field above, and checks that each one renders. To try your real files, put them in `data/game-design/` and run `tests/run-all.sh`.
