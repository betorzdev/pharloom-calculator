# Silksong: the sibling site, study and plan

A second site, in its own repository, that does for *Hollow Knight: Silksong* what this one does
for *Hollow Knight*: your real game followed from its save, the game's own map, the Journal, and
**how each of Hornet's stats changes with each Tool, Crest and upgrade**, in Spanish and English.
This document is the study behind it and the plan. It was written in hallownest-calculator's
`design/` on 27 September 2026 and moved here the same day, when the repository was created;
its references to `00-system.md`, `02-hollow-knight.md`, `08-live-sync.md`, `11-components.md`
and `12-seo.md` are to that repository's `design/`.

Researched on 27 September 2026. What's stated as fact here was checked from this machine:
the wiki's API was queried (categories, and the raw wikitext of the 54 Tools, 9 Crests, 43 bosses,
the damage page, the Journal, Completion and Save Data pages), the Silksong text dump was
downloaded and parsed, and the trackers', randomizer's and decoders' source was read on GitHub.
**Neither game is installed on this machine**, so two things could not be tried: reading a real
Silksong save, and extracting the map from the game's files. They're marked as such.

## 0. The short version

1. **Silksong maps onto the site piece by piece.** Charms become Tools and Crests, soul becomes
   silk, the nail becomes the Needle with five levels, the 112% becomes a 100%, the Journal is
   still the Hunter's Journal (236 entries), and the save file is **encrypted exactly as Hollow
   Knight's**: same header, same key, same AES-ECB. `js/savefile.js` decrypts it unchanged.
2. **The numbers are on the wiki, better organised than Hollow Knight's.** One page,
   [Damage Values and Enemy Health (Silksong)](https://hollowknight.wiki/w/Damage_Values_and_Enemy_Health_(Silksong)),
   carries the formula, the Needle per level, the Needle Strike per Crest, every Silk Skill and
   Tool per level, the modifiers, and a master table of **262 rows of enemies with health and
   five per-level damage modifiers each**. Every Tool, Crest and boss page has an infobox and a
   `{{Localisation}}` block with the Spanish name and the game's internal key.
3. **The game's texts exist in the same format**: the same author who publishes the Hollow Knight
   dump publishes `all_text.json` for Silksong (11 languages, 5,597 English keys, updated per
   patch, with a key-by-key changelog). `tools/game-text.js` needs a new URL and new key
   patterns, not a new design. And this time the Hunter's notes are in the dump too.
4. **The damage model is different in kind, not just in numbers.** Damage is
   `weapon[level] × enemy_modifier[level] × (1 + Σ modifiers)`: every enemy carries its own five
   modifiers, so "hits to kill" is a per-enemy figure, not a global one. That moves value from the
   sheet to the arena and the per-boss pages. There's no overcharm; slots are per colour and per
   Crest, unlocked with Memory Lockets; Tools have ammo, a refill cost, and their own upgrade
   ladder (the Crafting Kit), separate from the Needle's.
5. **There is no Godhome.** No boss rush, no Hall of Gods, no rematches: the Elegy memories are
   one-time fights. What Silksong has instead is 49 enemy gauntlets with their waves (the
   Colosseum's shape), 54 Wishes and 30 Fleas to track. Two screens of this site have no
   counterpart; two new, smaller ones take their place.
6. **The save-analyzer niche is no longer empty, and a calculator exists.** Seven save-based
   trackers already exist for Silksong (silksong-completionist, 80 stars, MIT; silksong-tracker,
   56 stars…), a dozen checklists, and one loadout calculator with DPS (the Hornet's Calculator,
   English, no licence). What nobody does: **hits to kill per enemy through its own modifiers**,
   anything in Spanish beyond checklists, following the game live, and the game's own map. That's
   the order to build in.
7. **Two gaps to close early, and one date.** The absolute attack speed per Crest (the wiki gives
   only "+34%" and "−23%" against the Hunter Crest, and DPS needs seconds); whether the map can
   be extracted from Silksong's files as it was from Hollow Knight's (nobody publishes it; the
   two interactive maps draw their own tiles). And **Sea of Sorrow**, a free expansion with new
   areas, bosses and Tools, announced for 2026: whatever ships before it will be re-fetched after it.

## 1. Piece by piece: what the site does, and what Silksong has for it

| Piece of the site | Hollow Knight (today) | Silksong | Source, state |
|---|---|---|---|
| The build | 45 charms in 11 notches, overcharm | **53 Tools** (20 red, 21 blue, 12 yellow, four of them replaced by an upgraded twin) in coloured slots on **7 Crests** (+ the Cloakless and Cursed states, and the Vesticrest's two extra slots); slots unlocked with 20 Memory Lockets; no overcharm | Wiki: `SS Infobox Tool` on all 54 pages, `SS Infobox Crest` on all; every damaging Tool tabulated per level |
| The weapon | 5 nails, 5/9/13/17/21 | **Needle, 5 levels: 5/9/13/17/21** (3 with the Cloakless Crest); upgrades at Pinmaster Plinney for rosaries + Pale Oil (3 in the game) | Wiki `Needle`; names `INV_NAME_NAIL1..5` in the dump |
| Soul | 99 + vessels, Focus heals 1 mask | **Silk**: a spool of 9 strands, up to 18 with the 18 Spool Fragments (21 with the Spool Extender); **Bind** costs 9 and heals 3 masks in 1.37 s; 1 strand per hit; 3 Silk Hearts regenerate | Wiki `Silk`, `Bind`, `Hornet (Silksong)` |
| Spells | 3 spells × 2 levels | **6 Silk Skills** (one per Skill slot, cost 4 silk), damage per Needle level tabulated | Wiki damage page |
| Nail Arts | 3 arts | **Needle Strike**, one per Crest, damage per level tabulated | Wiki damage page |
| Health | 5 masks + 4 | 5 masks + 5 from **20 Mask Shards** (4 each); Plasmium masks as lifeblood | Wiki `Mask Shard (Silksong)` |
| Hunter's Journal | 146 → 164 entries | **236 entries (237 in Steel Soul)**, from Nuu in Greymoor; kills per entry 1 to 80; 230 required for Nuu's reward | Wiki table (236 rows, 234 with a number); `NAME_/DESC_/NOTE_` triplets in the dump (238) |
| Completion | 112% in 15 categories | **100% in 10 categories**, Farsight needed to see it (§3.4) | Wiki `Completion (Silksong)` |
| Godhome, Colosseum | 44 statues, 5 pantheons, 3 trials | **None.** 49 Enemy Gauntlets with their waves; four one-time Elegy memories; the Festival of the Flea minigames (§3.5) | Wiki `Enemy Gauntlets (Silksong)/*` |
| Combat simulator | 180 foes with health | **262 rows** (201 enemies + 61 bosses and minibosses) with health, black-threaded health and five modifiers; 43 boss pages (47 fights) with attacks and `{{Damage}}` per attack | Wiki master table, boss pages |
| Save file | `user1.dat`, AES-ECB | **Identical cipher**; new JSON shape; four slots plus **autosaves** (`restoreData#.dat`) and a `shared.dat` | Two independent decoders read on GitHub; wiki `Save Data (Silksong)` |
| Live sync | File System Access, polling the file | The same, unchanged | |
| The map | Drawn from the game's files | **Not verified but feasible**: nobody publishes it; UnityPy already reads Silksong's scene bundles; the interactive maps draw their own; 33 areas (26 outer, 7 in the Citadel) | Needs the game installed (§4.7) |
| Rooms and doors | RandomizerMod `rooms.json`, `transitions.json` | The Archipelago randomizer's **room graph** (244 rooms in 29 areas, 862 locations, MIT) and a **list of 565 scene ids with their sizes** | GitHub (§4.5) |
| Collectibles | ItemChanger `locations.json` | silksong-completionist's dictionary (MIT): every trackable thing with its save field | GitHub (§4.4) |
| Texts | `all_text.json`, patch 1.5.12620 | **`all_text.json` for Silksong**, patch 1.0.30000, same shape | GitHub (§4.1) |
| Sprites | Wiki files | Wiki files (`HJ <Name>.png`, `<Tool>.png`, `Hunter Crest.png`, `SS Mask.png`, `Silk_Spool_HUD_*.png`) | Same CDN |

## 2. Hornet's side: the build model

### 2.1 The formula

The wiki states it, with the game's rounding:

```
total_damage = weapon_damage[level] × enemy_modifiers[level] × player_modifiers
```

- `weapon_damage[level]`: the Needle, a Needle Strike or a Silk Skill at **the Needle's level**;
  a Tool at **the Crafting Kit's level** (four upgrades, +60% each, rounded before anything
  else; it boosts the damaging blue Tools too). Two ladders, then: the Needle's (Pale Oil) and
  the Tools' (the Crafting Kit), plus the Tool Pouch's for ammo.
- `enemy_modifiers[level]`: **each enemy has five values, one per level**; the level that
  applies is the level of the thing that hit. Of the 201 standard enemies, 161 have non-uniform
  values (Alita: 1.5 / 1.2 / 1.1 / 1 / 1; Bell Eater: 1.75 / 1.35 / 1.2 / 1 / 1; Lace in the
  Cradle: 1.75 / 1.2 / 1 / 0.85 / 0.85). This is how the game keeps early enemies from being
  trivial with an upgraded needle, and it's what makes "hits to kill" a per-enemy question.
- `player_modifiers`: **additive**, `1 + 0.3 (Hunter Crest focus) + 0.2 (full focus) + 0.25
  (Barbed Bracelet) + 0.5 (Flintslate) + 0.5 (Challenge, first hit)`; the Wanderer Crest's
  critical hit is ×3 applied after the rest. For Silk Skills: Shaman Crest +40%, Volt Filament
  +25%, and they add (+65%).
- **Rounding**: half to the even integer, as in Hollow Knight, with exceptions the wiki names
  (Threefold Pin's and Silkshot's follow-up hits round down). The wiki's own worked example:
  29 × 1 × 2.75 = 79.75 → 80; 29 × 2.25 = 65.25 → 65.
- **Bonus damage** (Pollip Pouch's venom, Flintslate's burn, Volt Filament's flat 5s, Snitch
  Pick's third hit) doesn't scale and ignores modifiers.

This is a different engine from `js/engine.js`, not a re-skin: Hollow Knight's chain is
multiplicative with a rounding at each step (×1.5, round, ×1.75, round); Silksong's is one
product with one rounding, but with the enemy inside the formula.

### 2.2 The Needle

| Level | Needle | Damage | Cost |
|---|---|---|---|
| – | No Needle (Cloakless Crest) | 3, flat | |
| 0 | Needle · «Aguja» | 5 | |
| 1 | Sharpened Needle · «Aguja afilada» | 9 | free, once Bellhart is saved |
| 2 | Shining Needle · «Aguja resplandeciente» | 13 | 1 Pale Oil |
| 3 | Hivesteel Needle · «Aguja de acerocolmena» | 17 | 450 rosaries + 1 Pale Oil |
| 4 | Pale Steel Needle · «Aguja de acero pálido» | 21 | 680 rosaries + 1 Pale Oil |

The Spanish names are the game's (`INV_NAME_NAIL1..5`). Needle upgrades are 4% of completion.

### 2.3 The Crests

Each Crest is a moveset (its own slashes, down-slash, run-slash and Needle Strike) plus a slot
layout. The wiki's `Crests` page draws the layouts with a `{{CrestSlot|Red}}` /
`{{CrestSlot|RedLocked}}` template per slot, and each Crest's infobox carries the same counts
(`skill`, `red`, `redlock`, `blue`, `bluelock`, `yellow`, `yellowlock`), so a fetcher gets them
without parsing prose. The Spanish names are the game's, `CREST_<X>_NAME`.

| Crest | Skill | Red | Blue | Yellow | Speed vs Hunter | Needle Strike (× Needle; level 0 → 4) | Its mechanic |
|---|---|---|---|---|---|---|---|
| Hunter · «Cazadora» | 1 | 1 + 1 locked | 1 + 1 | 1 + 1 | – | 1.4 × 2 hits: 7 → 29 (14 → 58) | Evolved by Eva: ×1.3 after 6 hits; fully evolved (27 slots unlocked elsewhere): ×1.5 after 12; lost on taking damage or at a bench. Both Strike hits give silk |
| Reaper · «Parca» | 1 | 1 + 1 | 1 + 1 | 1 + 1 | −23% | 2.5: 12 → 52 | After a Bind, hits drop silk fragments for 10 s (3 make a strand) |
| Wanderer · «Errante» | 1 | 1 | 2 locked | 2 + 1 | +34% | about 0.55 × 5 (the damage page's table: 3/5/7/9/12, not the Architect's 0.6): 3 → 12 (15 → 60) | 2% critical hits ×3 while Bind is ready (2.2% with Magnetite Dice; about +4% on average) |
| Beast · «Bestia» | 1 | 2 | – | 2 locked | | 2.5, 3 in fury: 12 → 52 | Bind in about 1 s gives fury for 4.7 s: +25% damage, +20% range and speed, hits heal up to 3 masks (4 with Multibinder) |
| Witch · «Bruja» | 1 | 1 + 1 | 1 + 2 locked | – | −10% | about 0.8 per hit, up to 4 or 6 hits (the wiki disagrees with itself): 4 → 17 | Bind is a third faster and thrashes roots that damage and heal per hit; down-slash hits twice (0.55× + 0.5×) |
| Architect · «Arquitecta» | – | 3 | 2 locked | 2 locked | | 0.6 × 5: 3 → 13 (15 → 65) | Slashes are drills (0.9× + 0.1× + 0.1×; down and run 0.55× + 0.5×); "craft Bind" refills red Tools anywhere for 9 silk instead of healing. No Silk Skills |
| Shaman · «Chamana» | 3 | – | 2 locked | – | −22% | 2.3, a wave: 12 → 48 | Silk Skills +40%; no red Tools; a Bind slams to the ground first |

Plus the **Cloakless Crest** (the start: no Needle, 3 flat damage, no Strike), the **Cursed
Crest** (the story's Witch: silk capped at 3, Bind fails, no Tools or Skills) and the
**Vesticrest** from Eva: a yellow slot once 12 slots are unlocked on Crests other than the
Hunter's, a blue one at 20, the Hunter's second evolution at 27 and Sylphsong at 32; its Tools
stay equipped whatever Crest is worn. There are exactly 20 Memory Lockets, enough for every slot.

**The gap**, closed on 28 September: the wiki gives attack speed only relative to the Hunter
Crest (and Flea Brew's +50%, and Beast fury's +20%), and a DPS figure needs seconds. The game's
code says how it works (HeroController, read with ILSpy): a slash sets a cooldown of its Crest's
`attackCooldownTime`, never below its `attackDuration`, and the next waits for it; Flea Brew's
"quickening" swaps in `quickAttackCooldownTime` for 10 s, but the floor stays, so it speeds the
Hunter up by 17%, not the 50% the wiki reads off `quickAttackSpeedMult` (the animation's). Each
Crest's values are in its `HeroControllerConfig` (`tools/extract-hero.py` → `js/hero.js`):

| Crest | A slash every | Under Flea Brew | vs the Hunter (the wiki's) |
|---|---|---|---|
| Hunter (all three stages) | 0.41 s | 0.35 s | – |
| Wanderer | 0.30 s | 0.25 s | +37% (+34%) |
| Beast | 0.39 s, **0.32 s in fury** | 0.30 s | +5%, +28% in fury (fury +20%) |
| Witch | 0.45 s | 0.40 s | −9% (−10%) |
| Architect | 0.45 s | 0.35 s | −9% |
| Reaper | 0.50 s | 0.35 s | −18% (−23%) |
| Shaman | 0.50 s | 0.35 s | −18% (−22%) |

At 60 fps a slash starts the frame the cooldown runs out, up to one frame (0.017 s) later; the
wiki's percentages, measured by eye, sit within that and a bit. The Hunter's 0.41 s is Hollow
Knight's too.

### 2.4 The Tools

54 pages with `SS Infobox Tool` (`type`, `damage`, `max`, `refill_type`, `refill`, `effect`,
`location`), all with an `ESname`; the wiki counts 53 Tools, completion counts 51 (a replaced
Tool and its twin count once: Curveclaw → Curvesickle, Druid's Eye → Eyes, Claw Mirror →
Mirrors, Dead Bug's Purse → Shell Satchel in Steel Soul). Three colours:

- **Red (20)**: active, thrown or placed, with **ammo** (`max`, five values, one per Tool Pouch
  level: Straight Pin 12/15/18/21/24) and a **refill cost in Shell Shards** at a bench, 40 ÷ base
  capacity per unit, so any red Tool costs 40 shards from empty at the base capacity and about 80
  with the Pouch at its top, as the capacity doubles (the shard cap is 400, +100 per Pouch
  level). An earlier version of this study said 80 for both: `js/engine.js` and its test settle it. Damage per Crafting Kit level: Straight Pin and Longpin 5/8/11/14/17, Pimpillo
  15/24/33/42/51, Silkshot 10/16/22/28/34 (three mutually exclusive variants), Cogwork Wheel
  2 → 7 × 7 hits, Delver's Drill 4 → 14 × 6, Snare Setter 25/40/55/70/85, Voltvessels' spear
  17 + 10 × 6 at the top, Rosary Cannon spends rosaries, Flintslate ×1.5 Needle damage for 8 s
  and a burn. Two (Snare Setter, Needle Phial) are taken away by Wishes, so 18 in a completed
  game. Quick Sling throws two at once.
- **Blue (21)**: combat passives. With a number: Longclaw +20% range; Injector Band −40% Bind time; Multibinder two Binds of 2
  masks (1.94 s in all); Volt Filament +25% Silk Skill damage plus flat 5s; Egg of Flealia:
  Skills cost 3 at full health; Druid's Eye 1 silk per 2 hits taken; Weavelight +35%
  regeneration and a fourth Silk Heart; Warding Bell no damage while binding and a 9 → 31
  burst; Claw Mirror 11 + 5 × 2 → 37 + 5 × 2 after a Bind (Mirrors up to 51); Wispfire
  Lantern a wisp of 5 → 17 for 1 silk per 4 s; Memory Crystal 10 → 34; Sawtooth Circlet
  8 + 1 → 27 + 1; Pollip Pouch venom 1 → 3 per tick; Pin Badge: Needle Strike charge 1.35 →
  0.8 s; Fractured Mask one lethal hit; Reserve Bind one free Bind per bench; Spool Extender
  +3 silk; Wreath of Purity, Magma Bell (fire 2 → 1), Snitch Pick.
- **Yellow (12)**: exploration and economy, and one combat Tool with a drawback: **Barbed
  Bracelet** +25% Needle damage and double damage taken (yellow on the Tools page and in its
  infobox; this study had it blue until phase 1's data said otherwise). Weighted Belt (knockback halved, i-frames +30%),
  Shard Pendant +25% shards, Silkspeed Anklets (+34% sprint for 1 silk per 6 s), Spider
  Strings (Needolin +25%), Magnetite Dice (block chance +2.02% per hit taken, up to 10.1%),
  Thief's Mark (rosaries ×1.4, 30% chance to lose some on a hit), Dead Bug's Purse (half the
  rosaries kept), Magnetite Brooch, Compass, Scuttlebrace, Ascendant's Grip; plus the Steel
  Soul Shell Satchel, which replaces the Dead Bug's Purse there.

The Tools that change a figure on the sheet are about twenty. The rest are **Effects** in the
sense of the Hollow Knight site's plates (what a charm does that the numbers don't show), and
the plates carry over as a pattern.

### 2.5 Silk Skills, Ancestral Arts, other abilities

Six Silk Skills, one equipped per Skill slot, **4 silk each** (3 with Egg of Flealia at full
health); damage per Needle level from the wiki, names from the dump (`INV_NAME_SKILL_*`):

| Skill | × Needle | 0 | 1 | 2 | 3 | 4 |
|---|---|---|---|---|---|---|
| Silkspear · «Lanza sedeña» | 3 | 15 | 27 | 39 | 51 | 63 |
| Thread Storm · «Tormenta de hilos» (4 hits + 1, total; up to 93 extended) | 0.75 × 4 + 0.25 | 17 | 30 | 43 | 56 | 69 |
| Cross Stitch · «Punto de cruz» (4 hits, total; parries anything) | 0.75 × 4 | 16 | 28 | 40 | 52 | 64 |
| Sharpdart · «Dardo veloz» (main + 3, total) | 2.75 + 0.25 × 3 | 17 | 31 | 45 | 59 | 73 |
| Rune Rage · «Furia rúnica» (first rune of 9; the nth deals 1/n) | 2.1 | 10 | 19 | 27 | 36 | 44 |
| Pale Nails · «Uñas pálidas» (3 hits, total; Act 3) | 1 × 3 | 15 | 27 | 39 | 51 | 63 |

Ancestral Arts and the rest, all `INV_NAME_SKILL_*` in the dump: Swift Step «Paso ágil»,
Cling Grip, Needolin «Agujolín», Clawline «Garra elongada» (1 silk, refunded on a hit,
0.5× + 0.5×), Silk Soar «Vuelo sedeño», Sylphsong «Silfonía», plus Needle Strike «Golpe
concentrado» (a 1.35 s charge), Faydown and Drifter's Cloaks, the Needolin melodies (Beastling
Call «Reclamo de bestezuelas», Elegy of the Deep «Elegía de las profundidades»), the three Silk
Hearts, the Farsight «Vistalejana» and the Everbloom. Seven of them are the 7% "Abilities" of
completion; they go on the Inventory screen as the abilities do today.

### 2.6 What the engine computes, first version

What the charm engine's 81 stats become. The ones with a number today:

- **Needle**: damage per level; per Crest attack (Witch and Architect split hits); Needle Strike
  per Crest; range (+20% Longclaw, +20% Beast fury); modifiers stacked additively (Hunter
  focus, Beast fury, Barbed Bracelet, Flintslate, Challenge: 1 silk for +50% on the next hit);
  Wanderer's crit as expected value (×3 at 2%).
- **Silk**: spool size (9 + fragments ÷ 2 + Spool Extender's 3, up to 21), silk per hit (1;
  Reaper's fragments after a Bind; Clawline's refund), regeneration (Silk Hearts 0 to 3, one
  strand each; Weavelight), hits to a Bind (9, or 3 with the Cursed Crest), Silk Skill casts per
  spool (4 or 3 each), drains (Silkspeed Anklets, Wispfire Lantern, void).
- **Health**: masks (5 to 10); **hits to die** by attack damage 1 or 2 (the wiki marks it per
  attack: `{{Damage|1+1|type=Void}}`), doubled with Barbed Bracelet, halved for fire with the
  Magma Bell; Fractured Mask's extra life; Magnetite Dice's block chance; **Bind**: masks healed
  (3; 2 + 2 with Multibinder; Beast's fury heals per hit) and time (1.37 s; −40% Injector Band;
  a per-Crest table on the wiki); getting hit before the flash loses the whole spool.
- **Skills**: each of the six at the Needle's level, with Shaman +40% and Volt Filament +25%.
- **Red Tools**: damage per throw at the Kit's level; ammo at the Pouch's level; damage per
  full load; shards to refill; Quick Sling doubling.
- **Versus one enemy** (this is new): with an enemy chosen, every figure above becomes hits to
  kill through that enemy's modifier at your level, including the black-threaded variant, and
  the boss's stagger (hit-count based in Silksong: `{{Stagger|…|14|game=SS}}` on the Last Judge,
  11 on Lace; a stagger ends after 75 damage).

What can't be computed yet: DPS per Crest (§2.3's gap). What's deliberately left out at first:
knockback, i-frames beyond the Weighted Belt's +30%, and the wiki's environment damages.

## 3. The other side: enemies, bosses, the Journal, the 100%

### 3.1 Bosses

`Category:Bosses (Silksong)` has **43 boss pages** (47 fights counting the repeats: Lace twice,
Moss Mother twice, Savage Beastfly twice, Trobbio and his tormented self); the list page groups
them by Act, 13 / 18 / 15. From the wikitext: 39 carry `health` in the infobox
(`SS Infobox Boss`, which also has `damage_modifiers`, `numbers_required` for the Journal,
`drops` and `location`); the other four (Garmond and Zaza, Pinstress, Second Sentinel, Shakra)
have it in prose. **All 43 carry an `ESname`**, and 42 have a *Behaviour and Tactics* section
with the attacks in bold and `{{Damage|…}}` per attack (Lace 12 attacks, Lost Lace 34, Grand
Mother Silk 10), under an `{{AttackDisclaimer}}`: the names are the wiki's, as Hollow Knight's
were. The health is richer than Hollow Knight's: black-threaded variants in Act 3 (`600/{{BT|1200}}`:
Moorwing, Disgraced Chef Lugoli, Savage Beastfly, Skull Tyrant), phases with their own bars
(Cogwork Dancers 190 + 190, then 220 + 220 twice; Grand Mother Silk six phases summing 1224;
Father of the Flame four lanterns of 100 and a core of 250), two fights of the same boss (Lace
250 in Deep Docks and 800 in the Cradle, with different modifiers; Moss Mother 120 and 350/700).
Damage per attack is typed (`Void`, `Fire`), which matters for the Magma Bell. The wiki doesn't
tag bosses as required or optional; the Acts page and each boss's `drops` say what it gates.

The Spanish names are the game's, through the wiki's `ESname`: Bell Beast «Bestia Campana»,
Last Judge «Última Jueza», Widow «Viuda», Grand Mother Silk «Gran Madre Seda», Skarrsinger
Karmelita «Karmelita la Cantante»… The **attacks' Spanish names** aren't on the English wiki,
and the Spanish Fandom wiki has 39 Silksong pages, almost all pre-release stubs (four bosses,
five enemies, no Tools, no Crests, and a Hornet page with the wrong silk numbers): translation
rule number 4 applies, the attacks stay in English and it's noted.

### 3.2 Enemies

`Category:Enemies (Silksong)` has 238 pages, each with `SS Infobox Enemy` (`health` with
`{{BT|}}`, `damage_modifiers`, `numbers_required`, rosary and shard drops). The damage page's
master table has **201 rows of standard enemies (178 Journal ids, the rest variants such as
"Covetous Pilgrim (Bilewater)") and 61 rows of bosses and minibosses (54 ids)**, each with
`HP / BT` (115 standard rows have a black-threaded value: ×2 to ×4) and the five modifiers,
keyed by **the Journal's number**. The wiki's own disclaimer: enemies with several health
values (a summoned one inside a boss fight) aren't fully explored yet. This table is
`js/enemies.js`'s source, in one fetch; the `Enemies (Silksong)` page is only the icon compendium.

### 3.3 The Hunter's Journal

Given by **Nuu in Halfway Home, Greymoor**; the game calls it «Diario de caza»
(`INV_NAME_JOURNAL`) and the pane «Diario». 236 entries in Classic mode, 237 in Steel Soul
(the Summoned Saviour); each needs a number of kills for the full entry (1 to 80: 40 entries
need one kill, 40 need ten, Muckmaggot needs 80); Mossgrub's incomplete entry is there from the
start; Void Tendrils is completed by reading a tablet; the memory bosses complete their
minions' entries. **Six entries are optional** (Flintbeetle, Palestag, Shakra, Garmond & Zaza,
Lost Garmond, Lost Lace): Nuu's reward, the Hunter's Memento, comes at **230 required entries
(231 in Steel Soul)**, which is the site's "total", as 146 was. The Farsight shows the
encountered and required counts and grey slots for what's missing. The wiki page tabulates it
(`HJ <Name>.png`, kills, notes), and the dump has each entry's **name, description and the
Hunter's note** as `NAME_X`, `DESC_X`, `NOTE_X` (238 triplets, grouped by area: `NAME_BONE_*`,
`NAME_CORAL_*`, `NAME_SONG_*`…). Hollow Knight's `fetch-journal.js` had to take the notes from
two wikis; here they come from the game. The Journal doesn't count towards completion.

### 3.4 Completion: 100%

From the wiki's `Completion (Silksong)`, viewable in the menu once the Farsight is built:

| Category | Points |
|---|---|
| Tools | 51 (1 each; replaced pairs count once) |
| Silk Spools | 9 (18 Spool Fragments, 2 each) |
| Upgrades | 8 (Crafting Kit ×4, Tool Pouch ×4) |
| Abilities | 7 (Needolin, Swift Step, Cling Grip, Clawline, Silk Soar, Sylphsong, Needle Strike) |
| Silk Skills | 6 |
| Crests | 6 (the Hunter Crest doesn't count) |
| Mask upgrades | 5 (20 Mask Shards, 4 each) |
| Needle upgrades | 4 |
| Silk Hearts | 3 |
| Items | 1 (the Everbloom, from the Red Memory) |
| **Total** | **100** |

Simpler than Hollow Knight's 112 (no bosses, no dreamers, no Journal) and heavier on one
category: **half the game's completion is Tools**. Act 3 holds 7 of the points (the fifth mask,
the Pale Steel Needle, the Pin Badge, Pale Nails, the Shaman Crest, Silk Soar, the Everbloom),
so 93% is the most a game can show before it. `js/completion.js`'s shape (categories of
`[id, source, points]`) carries over unchanged. The achievements for it are in the save's
shared keys (`COMPLETION`, `SPEED_COMPLETION` under 30 hours, `STEEL_SOUL_FULL`), documented on
the wiki's Save Data page; they're awarded only after an ending.

### 3.5 Acts, Steel Soul, and what stands in for Godhome

**Three Acts** (`ACT_1_SUPER`… in the dump) and five endings: Act 1 to the Citadel's gate (five
Bellshrines and the Last Judge, or the Phantom), Act 2 to Grand Mother Silk, and Act 3 only
through the Silk and Soul wish, reopening the save black-threaded: void, Bone Bottom destroyed,
some bosses gone (Shakra, Garmond & Zaza) and others doubled in health, up to Lost Lace. The
Completionist tracker tags every item with its Act; the site's "what's missing near the bench"
has to too. It takes the tracker's (`tools/gen-collectibles.js` stops on a missing one), set
against the wiki where it gives one per thing (the Mask Shard and Spool Fragment tables, 6/10/4
and 6/12; the Wishes page, which files Pinmaster's Oil under Act 1, where Plinney offers it,
though no Pale Oil comes before Act 2) and against the author's 73 saves (`npm run check-pack`:
nothing held in an earlier Act; 15-Oct-2026, none). Tools, Crests, skills and abilities have no
Act on the wiki's pages: the saves are their check. **Steel Soul** is permadeath with a few pardons (deaths to the duels and inside the
memories), its own boss, its own Tool and its own Journal entry; no other difficulty exists.

**No Godhome.** Nothing in Silksong replays a boss: the four **Elegy memories** of Act 3 (Clover
Dancers, Crust King Khann, Karmelita, Nyleth through Seth) are safe to die in but close once
won; the First Sinner's is the same kind. So the Hall of Gods and the Pantheons have no
counterpart, and the site's Godhome group becomes two smaller things:

- **The Enemy Gauntlets**: 49 wiki subpages (`Enemy Gauntlets (Silksong)/<Area n>`), each an
  arena with its waves (enemy and spawn position), its reward and its map location, including
  the waves of the memory bosses. That's the Colosseum's shape (`kb/06-colosseum.md`,
  `trials.json`), and the arena can run a gauntlet as it runs a pantheon.
- **Wishes and Fleas**: 54 Wishes (16 Wayfarer, 6 Gather, 10 Hunt, 4 Grand Hunt, 7 Donate, 7
  Delivery, 4 Unique; `{{TaskEntry}}` blocks on the wiki, `QuestCompletionData` in the save)
  and 30 Fleas (caravan milestones at 5, 12, 22 and 30; Egg of Flealia at 30). Neither counts
  for the 100%, both are what people track, and the Festival of the Flea (three minigames with
  high scores) is what the Fleas unlock.

The other counts the Progress screen needs, all from the wiki: 20 Mask Shards (6 / 10 / 4 by
Act), 18 Spool Fragments (6 / 12), 20 Memory Lockets, 8 Craftmetal, 3 Pale Oil, 6 Psalm
Cylinders, 4 Simple Keys, 84 benches, 12 Bellway and 7 Ventrica stations (10 and 6 toll ones),
28 maps to buy, 4 Old Hearts (3 needed), the Materium's 41 materials, 5 relics, 2 cylinders and
11 mementos. The `Achievements (Silksong)` page is already laid out as a checklist.

## 4. Data sources and the toolchain, one by one

Every tool in `tools/` has a Silksong counterpart. What changes is the URL, the key patterns and
the wiki templates; the approach doesn't.

### 4.1 The game's texts: `tools/game-text.js`

**[stradivari96/silksong-translator](https://github.com/stradivari96/silksong-translator)**,
`src/all_text.json` (9.2 MB): the same author, the same shape as the Hollow Knight dump
(`{ EN: { key: text }, ES: … }`), **11 languages** (DE, EN, ES, FR, IT, JA, KO, PT, RU, ZH, ZH_TW),
**5,597 English keys**, Spanish complete but for 50 keys. The TextAssets are decrypted with **the
same AES key as the saves** (`decrypt_textassets.py` in that repo), so a dump can be made from
the game's files if the repo ever stops (done on 30 November 2026: `tools/extract-text.py`, which
reproduces the pinned dump byte for byte; `npm run refresh -- --text=game`). It's pinned by commit (`Patch 1.1.33339`, 12
December 2026; `Patch 1.0.30000` until 19 December), and the repo keeps a `changelog.json` **per patch, key by key**, which is exactly
what's needed to know when a name moved.

In the game the texts are XML "sheets" stored as TextAssets in `Hollow Knight Silksong_Data/resources.assets`
(`EN_Tools`, `EN_Journal`, `EN_Map Zones`, `EN_Titles`, `EN_Quests`, `EN_UI`, `EN_Achievements`, and
one per area's dialogue), each `<entry name="KEY">` encrypted as the saves are; another repo
publishes the 37 English sheets decrypted, and the `silksong-patchwork` mod dumps every language
to YAML, so there are three ways to a dump. The game is **Unity 6000.0.50f1** (Unity 6), which
matters for the map (§4.7). Its Spanish is **Spain's only**, no Latin American variant.

The keys follow different patterns from Hollow Knight's, so `--key` and `--audit` need new lists:

| What | Key | Example (EN → ES) |
|---|---|---|
| Tools | `<TOOL>_NAME`, `<TOOL>_DESC` | `STRAIGHT_PIN_NAME`: Straight Pin → «Alfiler recto»; `BARBED_WIRE_NAME`: Barbed Bracelet → «Cilicio» |
| Crests | `CREST_<X>_NAME` | `CREST_HUNTER_NAME`: Hunter → «Cazadora»; `CREST_PILGRIM` Wanderer → «Errante»; `CREST_REAPER` → «Parca»; `CREST_WARRIOR` Beast → «Bestia»; `CREST_WITCH` → «Bruja»; `CREST_SPELL` Shaman → «Chamana»; `CREST_TOOLMASTER` Architect → «Arquitecta» |
| Needle | `INV_NAME_NAIL1..5` | Needle → «Aguja» … Pale Steel Needle → «Aguja de acero pálido» |
| Skills and arts | `INV_NAME_SKILL_*` | `_THROW`: Silkspear → «Lanza sedeña»; `_PARRY`: Cross Stitch → «Punto de cruz»; `_SILKBOMB`: Rune Rage → «Furia rúnica»; `_HARPOON`: Clawline → «Garra elongada»; `_NEEDOLIN` → «Agujolín» |
| Items | `INV_NAME_*` (126) | `INV_NAME_CREST_SOCKET`: Memory Locket → «Relicario de memorias»; `INV_NAME_HEART_PIECE_1`: Mask Shard → «Fragmento de máscara»; `INV_NAME_SPOOL_PIECE_HALF`: Spool Fragment → «Fragmento de carrete»; `INV_NAME_JOURNAL` → «Diario de caza»; `INV_NAME_FARSIGHT` → «Vistalejana» |
| Journal | `NAME_X`, `DESC_X`, `NOTE_X` | `NAME_MOSSBONE_MOTHER`: Moss Mother → «Madremusgo» (the wiki's `ESname` says «Madre Musgo»: **the game wins**, as the rules say) |
| Areas | `<AREA>_MAIN` (+ `_SUPER`), `STATION_NAME_*` | `BONEBOTTOM_MAIN`: Bone Bottom → «Valle Óseo»; 103 titles with a `_SUPER`; the Acts are `ACT_1_SUPER` «ACTO 1» |
| UI | `PANE_*`, `BUTTON_*`, `PROMPT_*`, `UI_MENU_*`, `NOTIFICATION_*` | `BUTTON_CAST`: Bind → «Enlazar»; `PANE_JOURNAL` Journal → «Diario»; `COMPLETION_NAME` → «Finalización» |
| Achievements | `ALL_TOOLS` (Arsenal), `ALL_CRESTS` («Blasonada»), `ALL_SILK_SKILLS` («Tejidas»)… | |
| Vesticrest | `UI_MSG_TITLE_EXTRASLOT_NAME` | → «Vestiblasón» |

The wiki's `{{Localisation}}` block now carries a `CODEname` with the game's internal key
(`NAIL2`, `EXTRASLOT`, `BONETOWN`), so the audit can join wiki page and dump key without
guessing. It finds mismatches between the wiki and the game already (Moss Mother above), which
is the reason the rule exists. The `'` in the dump is curly (`Hunter’s Journal`), as in Hollow
Knight's: `norm()` handles it.

### 4.2 The wiki: the `fetch-*` scripts and `kb/`

The same API (`https://hollowknight.wiki/mw/api.php`, `?action=raw`), the same CDN for files.
The categories: `Bosses (Silksong)` (44), `Enemies (Silksong)` (239), `Tools` (56), `Crests`
(12), `Areas (Silksong)` (36), `Skills and Abilities (Silksong)` (22), `Items (Silksong)` (98),
`Steel Soul Mode (Silksong)`, and the hub `Hollow Knight: Silksong` (Completion, Save Data,
Acts, Tasks, Achievements, Controls, Menu Styles). No stub banners; `{{MissingInfo}}` on 17 of
some 160 pages read (the Patch 5 notes, the black-threading list), `{{Disclaimer}}` on 11; many
mechanics cite the decompiled code. The templates to parse:

- `{{SS Infobox Tool}}` with `type`, `damage`, `max`, `refill_type`, `refill`, `effect`, `location`.
- `{{SS Infobox Crest}}` with `skill`, `red`, `redlock`, `blue`, `bluelock`, `yellow`,
  `yellowlock`, `bind`, `effects`, and a second and third block for the evolved Hunter Crest.
- `{{SS Infobox Boss}}` and `{{SS Infobox Enemy}}` with `health` (`{{BT|n}}` for black-threaded),
  `damage_modifiers` (`{{SS Spaced Damage Modifiers|1.25|1|1|1|1}}`), `numbers_required`, drops.
- `{{CrestSlot|Red|1}}` inline where prose names a slot; `{{Damage|1+1|type=Void}}` per attack;
  `{{Stagger|…|hits|game=SS}}`; `{{S|3.33}}` for shards and `{{r|450}}` for rosaries.
- `{{Localisation|ESname=…|CODEname=…}}` on every page checked (54 Tools, 43 bosses, 21 of 22 skills).
- The master health table: rows of `! <HJ id>`, the `HJ <Name>.png` icon, the name, `HP / BT`
  and five modifier cells. A 30-line parser reads it (it was written for this study).
- `{{TaskEntry}}` blocks on `Wishes`; a `Waves` table on each gauntlet subpage.

`kb/` gets rebuilt for Silksong with the same `fetch-wiki.py` (`Category:Bosses (Silksong)`
instead of `(Hollow Knight)`; the script already handles both, as `kb/README.md` notes).

### 4.3 The save file: `js/savefile.js`, `js/live.js`, `js/completion.js`

**The cipher is identical**: the 22-byte .NET header, the 7-bit length prefix, base64, AES-256-ECB
with PKCS7 and the key `UKu52ePUBwetZ9wNX88o54dnfKRu0T1l`, and the trailing `0x0B`. Read in two
independent decoders (silksong-completionist's `codec.ts` and apocalyptech's
`silksong-save-decrypt`, whose README says it "is probably identical to Hollow Knight's").
`read()` works as is; what changes is **the JSON's shape**:

- `playerData` keeps its scalars (`hasDash`, `PlayTime`…) but the collections are lists of
  `{ Name, Data }` under `savedData`: `Tools`, `Crests`, `Collectables`, `Relics`,
  `MateriumCollected`, `QuestCompletionData`, `MementosDeposited`. A Tool is owned if its `Name`
  ("Tri Pin" for Threefold Pin: internal names differ from shown ones) is in `Tools.savedData`.
- The Journal is `EnemyJournalKillData.list[{ Name, … }]` (Mossgrub is "MossBone Crawler").
- `scenesVisited` is a list of scene names (`Dock_08`, `Bone_11b`, `Weave_05b`).
- `sceneData.persistentBools / persistentInts / geoRocks .serializedList[{ SceneName, ID, Value }]`
  is where the floor pickups live, as `persistentBoolItems` did.
- Scalars read by the trackers: `completionPercentage` (the game's own figure, as
  `check-pack` needs), `playTime`, `geo` (rosaries), `ShellShards`, `permadeathMode` (0 normal,
  1 Steel Soul, 2 Steel Soul dead), `version`, `nailUpgrades` 0–4, `maxHealth`, `silkMax`,
  `silkHearts`; abilities as `hasDash`, `hasWalljump`, `hasDoubleJump`, `hasHarpoonDash`,
  `hasSuperJump`, `hasBrolly`, `hasChargeSlash`, `hasNeedolin`, `hasQuill`; `ToolEquips`,
  `ToolPouchUpgrades`, `ToolKitUpgrades`; `UnlockedExtraBlueSlot` / `UnlockedExtraYellowSlot`
  for the Vesticrest; `Has<Area>Map` booleans for the 28 maps; `defeated<Boss>` flags; the
  Journal's `Record.Kills` per entry. The bench and the cocoon's scene: to confirm on a real save.

Files and places, from the wiki's `Save Data (Silksong)`: `user1..4.dat` with `user#.dat.bak1`
backups and `user#_<patch>.dat` copies from before a patch, **`restoreData#.dat` 1–99
autosaves** (and `NODELrestoreData#.dat`, protected), and `shared.dat` for the state shared by
all profiles (Steel Soul unlocked, achievements, map pin mode). Windows:
`%USERPROFILE%\AppData\LocalLow\Team Cherry\Hollow Knight Silksong\<SteamID3 or default>\`; the
Xbox app under `Packages\TeamCherry.HollowKnightSilksong_y4jvztpgccj42\SystemAppData\wgs\`;
**macOS** `~/Library/Application Support/unity.Team-Cherry.Silksong/`; **Linux and Steam Deck**
`~/.config/unity3d/Team Cherry/Hollow Knight Silksong/` (a native build, so no Proton prefix
unless forced). Switch saves dumped with JKSV are plain JSON, which the `{`-fallback in
`read()` already handles; PlayStation and Xbox saves aren't reachable, as now.

The autosaves are new and matter for the live link: Hollow Knight only wrote the file at a
bench, so "since the last bench" was the natural unit; if Silksong writes `restoreData` at
checkpoints, the page can follow more often, or choose to keep the bench as the unit. To decide
with a real save folder in hand.

`check-pack.js` is the test that made the 112% trustworthy (51 real saves). The same is needed
here, and the only saves available are the author's own; the completionist's issue tracker and
the wiki's page are the second source for the odd cases.

On the live link, `design/08-live-sync.md`'s three options stand. Nobody has ported HKTracker;
the closest is a Python tracker with an optional BepInEx "bridge" that posts Hornet's room to a
local port. Modding is mature (BepInEx 5.4.23.4, a `silksong-modding` organisation with GameLibs
and templates, and the Hollow Knight randomizer authors already on ItemChanger.Silksong), so a
mod of our own is as feasible as it was; the file watcher stays the first way, unchanged.

### 4.4 Collectibles: `tools/fetch-collectibles.js`

**[Br3zzly/silksong-completionist](https://github.com/Br3zzly/silksong-completionist)** (MIT)
has, in `src/dictionary/categories/`, every trackable thing with its **save field**
(`parsingInfo`: `tool`, `crest`, `journal`, `collectable`, `relic`, `materium`, `quest`,
`sceneDataBool [scene, id]`, `sceneDataInt`, `sceneVisited`, `mementoDeposit`), its Act, its
completion points, a location sentence and a mapgenie link: abilities, bosses, tools, crests,
mask shards, spool fragments, fleas, memory lockets, craftmetals, pale oil, relics, silkeaters,
mossberries, mementos, tasks (Wishes), bellways, Ventrica stations, unique spawns, and 198 KB of
"caches and secrets". It's the ItemChanger of this project: **facts are taken from it** (the
field names), the prose isn't, and it's credited as ItemChanger is. Its Journal file also
carries each enemy's `hp` ("10 / 20", normal / black-threaded) and the five modifiers.

### 4.5 Rooms and doors: `tools/fetch-rooms.js`

**[Batatvideogames/silksong-archipelago-randomizer](https://github.com/Batatvideogames/silksong-archipelago-randomizer)**
(MIT, active this week): `APWorld/silksong/room_graph_data.json` (7 MB, schema 2, 514 mapper
documents, nodes like `moss-grotto/moss-grotto-center#rock-bottom`), `entrance_pool.json`
(218 KB), `room_event_names.json`, `locations.py`, `items.py`. It's the transitions graph the
Knight walks on the Hollow Knight map. The open question is the mapping between its node ids
(slugs by area and room) and the game's scene names (`Bone_11b`) that the save reports in
`scenesVisited`; the completionist's `sceneDataBool` pairs give one side, and the randomizer's
`native_regions.py` the other. Two smaller repos close the gap: **timothymarriott/Silksong-Rando**
(MIT) ships `Resources/scenes.json`, **565 scene ids with their width and height** (`Tut_01`,
`Mosstown_01`, `Crawl_03b`…), which is what `extract-map.py` read from the `level<N>` files for
Hollow Knight, and a `locations.json` with per-scene item positions; **flibber-hk/Silksong.RosaryData**
has datamined rosary, shard and spool positions per scene. The wiki has no rooms page at all
(searches for scene ids return nothing), only each area's `CODEname` (`BONETOWN`, `DOCKS`,
`GREYMOOR`, `COG_CORE`…), which is the map-zone key. A day of work, to be done after the map
spike (§4.7), since the graph is worth most with the map.

### 4.6 The Journal: `tools/fetch-journal.js`

The wiki's `Hunter's Journal (Silksong)` table (order, `HJ <Name>.png`, kills) plus the dump's
`NAME_/DESC_/NOTE_` triplets, joined by name; the Spanish wiki isn't needed. The rules in
`js/hunter.js` change: the total is 230 required of 236 (231 of 237 in Steel Soul) instead of
146 growing to 164, there's no K−1 rule to verify (the save stores kills per entry directly in
`EnemyJournalKillData`), and "encountered" is the entry's presence with kills below the requirement.

### 4.7 The map: `tools/extract-map.py`

**Verified on 27 September 2026 with the game installed: the map can be extracted, and the spike
drew it.** `maps_assets_all.bundle` (Addressables, `StreamingAssets/aa/StandaloneLinux64/`) holds
a `Game_Map_Hornet` tree as Hollow Knight's `Game_Map`: one child per area, one GameObject per
room named after its scene, its Transform and a SpriteRenderer tinted with the area's colour;
the sprites are `hornet_map.spriteatlas` (4096², BC7, 1,199 rooms by name) and a patch atlas.
UnityPy reads them with the Unity version set by hand (6000.0.50f1). `tools/extract-map.py`
places 1,110 rooms and gives the game's map line for line. Since 3 October it extracts the map
piece by piece with the game's own rules for which drawing each piece shows (§9, «The map, piece
by piece»). What follows was written before:

Unverified, but the signs are good. `extract-map.py` reads Hollow Knight's `resources.assets`
for the `Game_Map` object tree (a `<scene>_Cornifer` sprite per room, the tint, the pins) and
the `level<N>` files for the tk2d sizes. Silksong is Unity 6 (AssetRipper and AssetStudio need
the version set by hand; **UnityPy already reads its 590 scene bundles**, a randomizer's
`extract_locations.py` scans them all), its map has its own mechanics (map pins, the Compass,
28 maps bought from Shakra, four areas that aren't on the world map at all), and the wiki
documents cut map segments taken from the files, so the map art is in there. **Nobody has
published it**: mapgenie, IGN, Game8 and the rest draw their own tiles; scripterswar renders a
"Sketch" layer from the in-game map on its own tiles (its data is 401 KB of icon coordinates,
no licence); mapsilksong stitches screenshots. Being first to draw the game's own map is the
same edge this site has. The first step of that phase is a **one-day spike with the game
installed**: open `resources.assets` with UnityPy, find the map GameObject, and see whether
the per-room sprites and tints are there as in Hollow Knight, with `scenes.json` (§4.5) for
the sizes. If they are, the rest of the script is the same shape; if they aren't, the fallback
is a schematic map from the randomizer's room graph (rooms as boxes in the area's tint, no
artwork), which is what the collectibles and the walking Hornet need, or leaving the map out
of the first release.

### 4.8 Sprites: `fetch-icons.js`, `fetch-enemies.js`, `fetch-knight.js`

The wiki's files, on the same CDN: `<Tool>.png` (and `<Tool> Pickup.png`), `Hunter Crest.png`
and `Hunter Crest Inventory.png` (HUD and inventory versions), `HJ <Name>.png` for the Journal,
`SS Mask.png`, `SS Mask Lifeblood.png`, `Silk_Spool_HUD_Broken_Filled.png`, `Icon_SS_Silkspear_Art.png`
for the skills, `Red Tools Heading.png`, and `Hornet_Idle.png` / `Hornet_No_Cloak.png` for
Hornet. The wiki's category `X SS Sprites Inventory` holds 751 of them, and `Special:FilePath/<name>.png`
resolves any by name. `fetch-knight.js` becomes `fetch-hornet.js`: the walking mark on the tab
bar and the map. The palette quantising stays. The sprite-rip sites have almost nothing for
Silksong (two sheets), so the wiki is the source, as it was.

### 4.9 Pages: `tools/pages.js`

Unchanged. New intents (§7): save analyzer, 100% checklist, tools and crests calculator, map,
Journal, boss damage; Spanish slugs with the game's names («blasones», «herramientas»).

### 4.10 The Map's requirements: `tools/gen-requires.js`

What each Map mark asks before its thing can be had (or its person met, its boss fought), as
`js/requires.js`: `AREAS` (to enter an area, only what every way in asks: Sands of Karak the
Clawline, the Citadel's areas Act 2), `MARKS` (the thing's own: its room, its route; a card adds its
area's), `WISHES` (before the game offers a wish: a giver's or a Wishwall's card shows them for each
wish still open there, so Greyroot's two wishes keep theirs apart), `ASKS` (what a wish asks to be
brought that lies at a Map mark of its own, a wish item: Infestation Operation's Steel Spines, the
Gourmand's dishes; the card of whoever offers it shows «bring …» while it's open, a count dropped by
enemies has no mark and stays out) and `CHECKS` (the save checks, by index). Each requirement is `{ kind, name, to, check, alt, n? }`: kind wish, item, key, ability,
boss, event or act; the game's name with its key; the mark where it's had; either all its `'a'` or
all its `'b'`. The marks' keys are worked out in Node by `tools/mark-keys.js`, as `js/app-map.js`
builds them, and checked against the live list (every `to` is on the Map).

The sources, best first: the game's data the site carries (each wish's playerData test, the wishes
and groups it waits for, the stage before it: `js/quests.js` CHAIN and GROUPS; a reward's way and
what it lies behind: `js/how.js` HOW and NEEDS; what a fight or a room waits for: `js/spots.js`
OPENS; a wish item's or wish place's mark shows while its wish is taken; the marks' Acts against
their areas'), then the wiki (the areas' "How to Access", the wishes' prerequisites, the things'
location tables), then a hand table, one row per mark with its sources: the audit of 31 October,
five research passes over pieces, Tools, bosses, wishes and people. The wiki pages it needed that
`kb/` lacked (the wishes and the NPCs, 143 pages) are in `kb/data/pages.txt` now.

Where the sources disagree, the game's data wins and the other is noted in the generator: the
Hidden Hunter (the wiki adds the Silk Soar), Liquid Lacquer (a talk with the Mask Maker), Queen's
Egg (another delivery), Bone Bottom Supplies (the Bell Beast) and Silk and Soul (the wiki's Bellhome
Key; the game's group asks Bellhart's Glory and the key's own flag, both kept). Sharpdart's two
routes (the Clawline, or the Drifter's Cloak and Swift Step) are alternatives; Rune Rage takes the
three Slab keys (`js/how.js` and the Slab's page; Rune Rage's own page names two); the Spool
Extender, Ascendant's Grip and the Songclave stall's Mask Shard wait for The Wandering Merchant
(Jubilana stands in Songclave only after it: `js/people.js` HERE, and the wiki agrees).

Left out on purpose: what the save can't say (the Hunter's March lever before Fastest in Pharloom,
a talk no flag records, the Mist crossed, a shortcut with no name, the First Shrine bell's own
flag), prices (rosaries, Craftmetal, the stations' tolls), conditions against (before Act 3, not
bought from someone, the other mode), counts no check can say (Eva's Crest slots, Silk and Soul's 17
wish points, the Journal's 230), what the game picks at random (Bellhart's crowds, Jubilana's
visits) and the audit's low rows (one weak source, or only the completionist): Sister Splinter
before a Lost Flea in Shellwood (piece:81), the Key of Indolent for another (piece:83), the Cling
Grip for Pimpillo, the Skull Tyrant and the Psalm Cylinder on the Vaults' roof (the Clawline, the
completionist alone), the Silk Soar for Shrine Guardian Seth, the Forebrothers before two Deep Docks
extras, The Wailing Mother before the second Key of Apostate, the Mask Maker's talk before Liquid
Lacquer's place, the Great Conchflies before the Pinstress's house, the Skarrgard gauntlet before
the Hunter's March entrance pilgrims, and how the Old Penitent's cell is reached. Areas whose ways in ask different things (Greymoor, Bellhart,
Shellwood, the Wormways, Bilewater, the Underworks, the Far Fields from Greymoor's side, the Cogwork
Core's rooms before the Dancers) have no area requirement; their marks keep their own.

## 5. What carries over from the code

From the inventory of this repository (27.2k lines of JS, tools, tests and CSS):

| Carries over | Lines | What changes |
|---|---|---|
| **As is**: `saves.js`, `live.js`, `app-boot.js`, `tools/pages.js`, `tools/artpack.js`, `kb/data/fetch-wiki.py`, the crypto half of `savefile.js`, the generic tests (`saves`, `codec` pattern, `pages`, `i18n` mechanism), the `debug*.html` harnesses | ≈ 4k + 2.4k of debug pages | A URL, a category name, the smoke test's assertions |
| **The pattern, new contents**: `app.js`'s core (routing, hash state, history, storage, masthead, nav, toast, colophon, `langPage`, click delegation), `app-saves.js`'s import and live UI, `i18n.js`'s 40 lines of mechanism, `codec.js`, `changes.js`, `progress.js`, `completion.js`, `app-map.js`'s renderer, `app-knight.js`, `extract-map.py`'s approach, `tokens.css`'s structure, `tools/game-text.js` | ≈ 5k | Fields, strings, categories, the palette |
| **Rebuilt**: `engine.js`, `fight.js`, `data.js`, `hunter.js`, `enemies.js`, the generated `journal.js`, `rooms.js`, `collectibles.js`, `map.js`, the screens (`app-charms`, `app-arena`, `app-journal`, `app-game`, `app-progress`, `app-home`), `kb/`, `pages-text.js`, `assets/` but the fonts | ≈ 10k | Everything, from the sources in §4 |
| **Dropped**: `hall.js`, `pantheons.js`, `app-hall.js`, `app-pantheons.js` and their tests | ≈ 1.6k | No Godhome (§3.5); the gauntlets reuse the arena and the pantheon timeline's pattern |

Three decisions follow:

1. **A copy, not a shared package.** With no build there's no package to share; a fork would
   drag the Hollow Knight content along. Start the new repository from this one's skeleton
   (`index.html`, `css/tokens.css`, `js/app.js`, `js/app-boot.js`, `js/saves.js`, `js/live.js`,
   `js/savefile.js`, `tools/pages.js`, `tools/game-text.js`, `tools/artpack.js`, the debug pages,
   the generic tests, `CLAUDE.md`, `design/01-web.md`) and accept that they diverge. What's fixed
   in one is ported by hand to the other when it matters; the two sites don't need to move together.
2. **The same rules.** `CLAUDE.md` carries over with the names changed: file://, no build, data
   in `.js`, `{ es, en }` on every string with the key in a comment, tokens only, the game's
   rounding, the repo in English, no hand translation. The translations section gets the new key
   patterns (§4.1), the wiki's `ESname` as the second source exactly as now, and drops the
   Spanish wiki as a third (it has nothing for Silksong).
3. **The name.** The kingdom is Pharloom, as Hollow Knight's is Hallownest:
   `pharloom-calculator`, at `betorzdev.github.io/pharloom-calculator/` (since October 2026 at
   `pharloomcalculator.com`, as the sibling at `hallownestcalculator.com`). It says what the site
   is to someone who has played, and it sits next to the first one.

## 6. Design: what changes on the page

The design system (`00-system.md` §3–6) is about the web, not about Hollow Knight: black page,
one card, filigree only in the corners, figures in a sans with tabular figures, the accent only
on what's interactive, tints from the game's map screen. All of that stands. What has to be
**measured again**, in a `02-silksong.md` written as `02-hollow-knight.md` was (quantising the
wiki's sprites and official screenshots):

- **The HUD**: the masks (`SS Mask.png`), the silk spool and its glow when a Bind is ready,
  the Crest wheel above it, the Plasmium mask, rosaries and shell shards. Silk is the new
  "soul" and its colour has to be measured, not assumed white as Hollow Knight's was found to be.
- **The accent**: Hornet's red is the obvious candidate and it's a trap for the same reason cyan
  was (§3 of the system: the accent doesn't decorate data). Measure the game's own interactive
  marks in the inventory (the Crest screen's selection, the Tool slot glow) and take those.
- **The tints**: whether Silksong's map screen is also black with a pale tint per region. The
  `Areas (Silksong)` category has 36 pages with the map images (`<Area> Map Clean.png`, and
  the Act 3 "Ruin" variants) to measure.
- **The menu styles** (`UI_MENU_STYLE_HORNET`, `_ABYSS`, `_SURFACE`, `_CURSED`…): the game
  itself ships several skins of its menu; the site's screens can take the default one.
- **Type**: confirmed the same as Hollow Knight's: **Trajan Pro** for the interface and
  **Perpetua** for dialogue (the font-injection mods name them; a tracker ships the Trajan
  files). Cinzel and Spectral carry over, and so does the rule that numbers don't go in Cinzel.
  Only the title wordmark is custom lettering.
- **Hornet** replaces the Knight as the walking mark (`Hornet_Idle.png` and the sprint strip).
- **Two screens change shape**: the Crest screen is a wheel of coloured slots, not a row of
  notches, and the Tool band has three colours and a locked state; the Progress tablet gets
  the Act as a column, since 7 of the 100 points and every black-threaded fight are Act 3's.

Nobody has published measured HUD colours for Silksong; the `02-silksong.md` audit does it on
the wiki's HUD sprites (`SS_Mask.png`, `Silk.png`, `Silk_Spool_HUD_Complete_Filled.png`,
`Hunter_Crest_HUD_Filled.png`, `Barbed_Bracelet_HUD.png`) as `02-hollow-knight.md` did.

## 7. The competition, and what people search for

A year after release the field is fuller than Hollow Knight's was after eight, and thinner
where it counts. In one line each:

- **Calculators**: [the Hornet's Calculator](https://stevencastro31.github.io/the-hornets-calculator/)
  (a Crest board to equip Tools on, an enemy database, DPS; English, no licence, the yardstick
  as the Knight's Calculator was); [a damage calculator](https://oblivionnamesgenerator.com/silksong-damage-calculator/)
  with a fan formula and breakpoints; [a build calculator](https://hollowknightsilksong.co/tools/build-calculator)
  with presets; [silksongtools.com](https://silksongtools.com/tools/), a Tool database. **None
  answers "how many hits does this enemy take" through the enemy's own modifiers for all 236,
  with the game's rounding, and none is in Spanish.**
- **Save analyzers**, all client-side, all English: [Silksong Tracker](https://th3r3dfox.github.io/silksong-tracker/),
  [silksong-completionist.com](https://silksong-completionist.com/) (80 stars, MIT, React,
  every category with map links, spoiler and Act filters), [silksong-save-viewer](https://silksong-save-viewer.vercel.app/),
  [tureptor's](https://tureptor.github.io/silksong-save-analyzer/) and [glikoliz's](https://glikoliz.github.io/silksong-save-analyzer/)
  analyzers, [silksong-completion.info](https://silksong-completion.info/) (what's missing, on a
  map), [silksongwiki.com's progression tracker](https://silksongwiki.com/progression-tracker/)
  (marks its map from the save). **None watches the file live, none is in Spanish.**
- **Hand-marked checklists**: [silksongchecklist.org](https://www.silksongchecklist.org/),
  [game-checklists.com](https://game-checklists.com/trackers/silksong/), silksongchecklists.com,
  checklistsilksong.com, two on GitHub. **In Spanish**: [hollowknightsilksongchecklist.com/es](https://hollowknightsilksongchecklist.com/)
  (ten languages, no save upload) and [silksong.codes/es](https://www.silksong.codes/es/)
  (guides, checklist and map in eight languages).
- **Maps**: [scripterswar](https://scripterswar.com/silksong/map) (a "Sketch" layer from the
  in-game map plus screenshots; open data), [mapsilksong.com](https://mapsilksong.com/)
  (stitched screenshots), and own-drawn commercial ones at MapGenie, IGN, Game8, Gamer Guides,
  Fextralife, wikimaps.gg; **in Spanish**, [lootmap.gg/es](https://lootmap.gg/es/silksong/guides/pharloom-interactive-map/)
  (5,019 markers, names from the game's Spanish text, eight languages) and silksongmaps.net/es.
  None draws the game's own map.
- **Data**: [HallownestAPI](https://github.com/yassenshopov/HallownestAPI) (an open data API
  for both games), and the trackers' JSON (§4.4).
- **Spanish guide sites**: 3DJuegos's complete guide, Vandal's completion page,
  hollowknight-silksong.com's Crest guide; the Fandom wiki's Silksong pages are stubs.

What people search for in Spanish, from the titles and queries seen: «guía silksong 100%»,
«completar al 100 %», «porcentaje de finalización silksong», «todas las herramientas
silksong», «cómo mejorar las herramientas», «todos los blasones», «mapa interactivo silksong»,
«fragmentos de máscara», «checklist silksong». The game's Spanish terms to lead the pages with:
**«Telalejana»** (Pharloom), «blasones», «herramientas», «seda», «rosarios», «fragmentos de
carrete», «Diario de caza», «Finalización». There is no Spanish save analyzer and no Spanish
damage calculator: the two pages to have indexed first are `es/analizador-partida/` and
`es/calculadora-de-danio/`, as `12-seo.md` chose for Hollow Knight.

## 8. Risks and open questions

- **Patches move the numbers, and an expansion is coming.** Release 1.0.28324 (4 September
  2025); Patch 1 cut the Crafting Kit's boost from 70% to 60% and softened several 2-mask
  enemies; Patch 2 gave silk to Needle Strikes and rebalanced Flintslate, Volt Filament, Cogfly
  and the Cogwork Wheel; Patch 3 raised the Hunter Crest's focus to 30/50% and reworked every
  Silk Skill and several blue Tools; Patch 4 fixed scalings; **Patch 5, 1.0.30000, 24 March
  2026**, is the current one and "the last significant update before the DLC". **Sea of
  Sorrow**, a free expansion with new areas, bosses and Tools, is announced for 2026; three
  backer bosses are still owed. Pin the dump by commit, keep the patch in `CLAUDE.md`, and keep
  `kb/` and every generated file regenerable in one command each: the expansion will be a
  re-fetch, not a rewrite, if the tooling is right.
- **Attack speed** per Crest isn't tabulated anywhere found. Without it there's no DPS. *(Closed
  on 28 September from the game's own files: §2.3.)*
- **The wiki disagrees with itself in places** (Silk Heart regeneration 1.45 or 1.5 s; Longclaw
  +20% or +27%; the Witch's Needle Strike 4 or 6 hits). Take the damage page's number, note the
  other, as the guide does for Hollow Knight's `~` values.
- **The map** may not be extractable, or not without the game (§4.7). It's the most visible
  feature and the least certain.
- **The Spanish wiki** has nothing usable; the bosses' attack names stay in English.
- **Seven save trackers already rank** for "silksong save" and a calculator for "silksong
  damage"; the intents to own are the ones they don't serve (§7): Spanish, live, per-enemy.
- **Console and Switch 2 saves** can't be read, as now; the hand-marked checklist covers them.
- **Licences**: the completionist's and the randomizer's data are MIT, the wiki's CC BY-SA, the
  game's texts and art © Team Cherry. The credits block carries over with the new names.

## 9. The plan, by value and cost

**Status (27 September 2026)**: the repository is `betorzdev/pharloom-calculator` (decided the
same day as the study). Phase 0 is done: the skeleton from hallownest-calculator's (the page
shell, the tokens with the placeholder palette, the four kinds of button, the language and the
URL, the save slots, the file watcher, the save decrypt, `game-text.js` on the Silksong dump,
the tests). The two other decisions (§5.1's copy rather than a shared package, and the first
release's scope) were left to the plan: a copy, and Your game first.

**Phase 1 is done** (the same day). `kb/data/raw/` holds the
wiki's wikitext for 522 pages (`npm run kb`, the list in `kb/data/pages.txt`), and three
generators read it with the game's text, offline (`npm run data`): `js/data.js` (the Needle,
7 Crests and the Vesticrest, 57 Tool entries with ammo, refill and damage as hits per level,
6 Silk Skills, 11 abilities, the modifiers, the items), `js/enemies.js` (the 262 rows of the
master tables, joined to the Journal by the game's own key, and 291 attacks and 31 staggers
from 51 boss pages) and `js/journal.js` (237 entries with the game's name, description and
Hunter's note). `npm run text -- --audit` checks 1,154 keyed texts against the dump, all
green. `design/02-silksong.md` measures the HUD, the slots and the 32 areas' tints
(`npm run palette`); the HUD and the slots are in `tokens.css`, and **the surfaces, the accent
and the frames were decided the same day (§5): the page is the main menu (its red-cast black, the red light from below, the embers), the screens the pause menu, framed and titled in its white filigree, a bone accent**. Found on the way:
the Barbed Bracelet is yellow, not blue (§2.4); the map's tints are darker and warmer than
Hallownest's; the game selects with white on grey, not with a hue. Left out on purpose: the
common enemies' contact damage (the wiki has it in prose only), and the Journal's seven
entries with no health row (Wisp, Muckmaggot, Sandcarver, Winged Lifeseed, Shadow Creeper,
Void Tendrils, Wingmould).

**Phase 2 has started** (the same day), with the author's saves (Steam Cloud brought them
to `~/.config/unity3d/Team Cherry/Hollow Knight Silksong/`): 92 of them, `user#.dat`, the
per-patch copies and every restore point (a `restoreData#.dat` wraps a whole `user#.dat` in
base64, one level down as `saveGameData`, labelled with the event that wrote it), from 0% to
100%, patches 1.0.28891 to 1.0.30000, one Steel Soul game among them. The 100% is solved:
`js/completion.js` matches the game's own figure in **all 92** (`npm run check-pack`). The
game counts whole masks and spools (`maxHealthBase − 5`, `silkMax − 9`), not loose pieces as the
trackers do, and the Silk Skills by their `has*` flags. `js/collectibles.js` is generated from
the completionist's dictionary (`npm run collectibles`, pinned) and joins the save's names to the
site's ids; its Mask Shards and Spool Fragments, found one by one, match the game's counters in
all 92 too. `savefile.game()` gives the Act (`act2Started`, `blackThreadWorld`) and the bench.
The same day, the **Saves screen** (ported from the Hollow Knight site: the import view by
system, the preview, following the file, Clear with the game's own question; restore points
import too) and **Your game** (the 100% by category against the game's figure, the Act, the
Journal), with the game's sprites from the wiki (`npm run art`). Driven end to end in headless
Chrome with a real restore point. Then **Progress**: every thing of the 100% by name or one by
one, and the collectibles beyond it, each with its Act and its area. The areas are the game's
own ids (`currentArea`: `CRADLE`, `HUNTERS_MARCH`…) with the game's names (the id's text, or the
whole title under another key where the map card splits it: «Escalones Ajados», not «Blasted
Escalones»), and a slot keeps its pieces by what they are, not by their place in the list, so a
regenerated list still reads an old slot. The upgrades and Silk Hearts one by one match the
game's counters on the 92 saves too. And **"Since the previous save"** (`js/changes.js`, on Your
game and in the live notice), checked on the restore points: between two of the same game, the
event that wrote the second (`GAINED_BEAST`, `GAINED_DOUBLE_JUMP`, `ACT_3`…) is always among
what's new. Three kinds weren't tracked at first and now are: the four Old Hearts
(`CollectedHeart*`), the three melodies (`HasMelody*`) and the two abilities outside the 100%
(Beastling Call is `UnlockedFastTravelTeleport`, Elegy of the Deep `hasNeedolinMemoryPowerup`),
all found as the flag that turned true between two restore points. The Cursed Crest
(`gainedCurse`) isn't shown: the game has no name for it, nor for the Cloakless one.
Last, the **Inventory**, as the game's pane, with the wiki's inventory icons (`npm run icons`:
100, each thing's infobox image, the "Icon SS <Name> Art" family for the Skills, abilities,
hearts and melodies; fitted into 256 px and saved as WebP, 0.9 MB instead of 3.4) and the game's
own descriptions (the Needles' and items' added to `js/data.js`). That closes phase 2's screens;
what's left of it is trying the live link by hand. The live link follows `user#.dat`
alone (the restore points go to `Restore_Points#/` and aren't followed), which should make the
bench its unit, as in Hollow Knight: whether Silksong writes `user#.dat` only on resting and
quitting (§4.3's open question) is still to see by hand. **Phase 2 is done** but for that: trying
the live link in Chrome with the game running, which a headless browser can't.

**Phase 3 has started** (the same day). `js/engine.js` computes a build's figures on the model of
§2.1 (the Needle, the Needle Strike, the six Silk Skills, the Tools with ammo, load and refill,
silk, masks, the Bind, the slots with the Vesticrest's), tested against the wiki's own examples
and the study's §2.5 table, which it matches level by level. The save gives the build worn
(`CurrentCrestID`, each Crest's slots in `ToolEquips`, `ExtraToolEquips`), and on the 89 real
saves that have one it always fits its Crest (`check-pack` checks it). The Crest screen shows it:
in a save, read-only as on the Hollow Knight site (decided with the author), the moment
switchable; in Free mode, every choice at hand, kept in `pharloom.build`. Found on the way: §2.4
said a red Tool costs 80 shards from empty at any Pouch level; it's 40 at the base capacity and
80 at the top. Then the Crests' own attacks (the Architect's drills and down- and run-slashes, the
Witch's down- and run-slashes: in prose on their pages, so `tools/gen-data.js` carries the
multipliers and checks each one against its sentence, failing if the wiki changes), the effects
of the passive Tools in the game's words, and the build in the URL (`js/codec.js`, readable, only
what differs from the base, the Tools by id so a patch that reorders the lists doesn't break a
link) with Share. **Phase 3 is done**; the DPS figure came last (28 September), once the game's
own files gave each Crest's pace (§2.3): damage per second on the Crest screen, with Flea Brew's,
the seconds to kill in Combat and on the boss pages. The figures summary on a phone came on 28 September: a strip on
the window's bottom edge (the Inventory's detail bar, the same frame), below 1,100 px.

**Phase 4 is done** (the same day): the Journal screen, with the wiki's 237 portraits paired to the
entries by the page each links to (pairing by the table's order shifted every row after the
Steel Soul one, which carries an icon in between). How the game completes an entry was read on
the author's full Journal: it writes the kills even for the entries it completes another way (a
boss's minions, the Void Tendrils' tablet), so "listed with its kills done" is the rule, one
function (`completion.journalDone`) for every screen, and `check-pack` checks it against Nuu's
Memento (`nuuMementoAwarded`: 230 of 230). Found on the way: the Void Tendrils, with no kill
count, were counted complete before being seen (`0 >= null`), on Your game and in `check-pack`.
Then (28 September) **where to find each entry**: an enemy placed in a scene carries an
EnemyDeathEffects that points at its EnemyJournalRecord (237 in `journalrecords.bundle`, each
with its NAME_ key), so `tools/extract-journal-rooms.py` counts them per scene into
`js/journal-rooms.js`: 208 entries, 2,622 enemies in 366 scenes (the other 29 are summoned at run
time: bosses, a hive's). The Journal says each entry's areas (a scene's area comes from the data:
each map branch takes the area its pieces, wishes and gauntlets carry) and, in a save, the nearest
one by rooms from the bench (`js/graph.js`); with nothing picked, what's missing closest. The same
pass read each enemy's health in the game (HealthManager): **the wiki's matches it for 202 of the
208**; Overgrown Pilgrim (20 in the game, 23 on the wiki) and Pondcatcher (30, 25) differ, the
rest are scripted cases (an untouchable Skarr Scout, the Second Sentinel's 99,999, the Clover
Dancers counted as one fight). The site keeps the wiki's numbers (CLAUDE.md). The gap it had (Verdania,
the Mist and the caravan were islands) was closed the same day: their doors say `[dynamic]`, and
the game's data says where they lead (a DoorTargetCondition or a PlayerDataTestResponse on the
door, the Mist's MazeController, a scene loaded on top of another, a memory's FSM;
`tools/extract-graph.py`'s header), so every scene is now reached from the first room. The
Cradle was reached only by the Ventrica, which hid an island (13 October): its way on foot is the
Cogwork Core's lift, no door but an FSM's ride (a BeginSceneTransition action, in Cog_Dancers'
Boss Scene and Song_Tower_01's Travel Control), so a game resting at the Terminus with no Ventrica
station open (`user2.dat`, Act 2 at 15%) reached the Cradle's six rooms alone and had nothing
nearest its bench on the Journal, Your game, Progress or the Map. The extractor now keeps an FSM's
ride when the other end rides back (that lift and nothing else; a ride one way is an event: a Slab
Fly's cage, a memory's end, an ending), and every bench reaches Bone Bottom on foot. The same sweep
found the Coral Tower's and the Hunter Queen's memories (`memory_coral_tower`, `memory_ant_queen`,
15 entries found only there) with no way there: `js/rooms.js` ENTRANCE was read in lower case for the map but not
for the walk. The scenes a boss fight, a cutscene or the Bellway's ride loads on
top are left out, so the stations still need the save's.

Then (28 September) **the 29 entries the game makes at run time**, placed from its own files too:
237 of 237. `tools/extract-journal-rooms.py` finds what names a record, or points at a prefab
whose enemy carries it, in every component's raw data, and its RUNTIME table says for each of the
29 which objects count:
- a boss's own object or its Boss Scene FSM;
- a hazard's attacker: each Sandcarver pit, each Stilkin burrow;
- the Void Mass's cores and the Void Tendrils' tablet;
- the cocoons and corpses that let Gloomsacs, Lifeseeds and Shellwood Gnats out;
- for Shakra and Garmond & Zaza, only their duel's room, since the ally FSM names them everywhere.

Every water names the Muckmaggots' record, and only the MaggotRegions that are on count
(overrideActive, or the scene's MapZone in the region's mask), which leaves the wiki's four areas
exactly. Lost Lace's cocoon and the Bell Eater's arena aren't on the map, so they count as the scenes
that load them (Abyss_05's dive, every Bellway station; since 21 October also the Wingmoulds' Red
Memory, by Tut_04, which first stayed off the map), and the nearest from the bench covers all
237. The Void Mass looked like a disagreement (45 scenes against 34), but it isn't one: see the
next paragraph.

Then (28 September) **the Journal entries with no health row.** The game keeps an enemy's health
and its five modifiers on its HealthManager (`hp` and `damageScaling`), with the same figures as
the wiki's tables (Skull Brute 1/0.8/0.75/0.6/0.6). None of the five entries the tables lack
carries one:
- The Wisp (what the lanterns let out, a Wisp Fireball whose FSM explodes on any damage) and the
  Winged Lifeseed (a HealthFlyer, dead on its first hit; the wiki's infobox says 1) die to the first
  hit. `tools/gen-enemies.js` adds them to FOES from the game's files (`src: 'game'`, health 1, no
  modifiers), so Combat can pick them, and the card says so.
- The Muckmaggots (the water), the Sandcarver (each pit's attacker, which some Tools kill, 5 to 8
  kills each) and the Void Tendrils (a tablet) have no health at all and stay out.

**The Void Mass has no disagreement:** the game's 47 cores in 45 scenes are the wiki's 47, area by
area (the 34 read before was a mistake). Every core turns on with `blackThreadWorld` (Act 3), and
Styx's two only with Steel Soul off, the wiki's 45 in Steel Soul.

**Phase 5 has started** (the same day): `js/engine.js` takes an enemy (`compute(state, { foe,
black })`): each hit is one product rounded once (weapon × the enemy's modifier at the level of
what hits × Hornet's bracket), bonus damage takes neither, and each attack says how many uses kill
it. Checked against the damage page's own two examples, which it reproduces: 9 for the first, and
80 then 65 for the second, which showed that the Challenge only reaches an attack's first hit (the
engine gave it to every hit until then). The Combat screen puts it on a page: the enemy picked,
its card, what you do to it and what it does to you, and the quickest way to kill it
(`engine.plan`: the red loads first, then the fewest slashes with the Skill casts their silk pays
for, from a full spool, no Bind; minimal by construction, tested). Then (28 September) **the
Binds**: what that fight's silk leaves (`engine.binds`: the spool, a strand a slash, less the
casts; the Reserve Bind's free one) and how many hits of each boss attack Hornet takes with them
(`engine.endure`: a Bind when it heals in full or the next hit would kill; Druid's Eye's silk per
hit taken; Silk Hearts' regeneration left out, since it needs the fight's length). Then (28 September) **the
phases**, from the game's own files: a boss's FSM takes its health when the fight starts
(GetHP), makes a share of it (MultiplyIntByFloat: Lace's second fight at 0.75 and 0.4) and a
CompareHP moves it on at or below that; or each phase has a health of its own (P1 HP…, which add
up to the fight's: Grand Mother Silk's six, 1,224; the Dancers'). `tools/extract-phases.py` runs
those actions over each FSM and joins it to its boss by the object's journal record (a table by
scene for the seven whose FSM isn't on it, and Lace's two fights): `js/phases.js`, 23 bosses, on
the Combat card with the slashes to reach each phase and on the boss pages. The others change
phase some other way, or not at all; the share's rounding (MultiplyIntByFloat's) was read later:
it truncates. With the per-boss pages (phase 8's) and the gauntlets (phase
7's), **phase 5 is done**.

**The phases the first pass missed** (28 September). Checked against the wiki's own phase labels
(each boss page's attacks, "Phase 1", "Phase 2"…), 14 bosses had phases on the wiki and none from
the game. Most compare their health another way: CompareHPBool (Karmelita, Crawfather), or GetHP
into a variable compared with IntCompare, IntTestToBool or IntCompareToBool (Sister Splinter, Gurr,
the Raging Conchfly); Lugoli's share is an IntOperator (an enum in the action's byteData: 3,
divide), and Gurr compares before the state that sets the threshold, so `thresholds()` now sets the
variables in a first pass. Trobbio, Tormented Trobbio, Groal and the First Sinner carry no journal
record on their FSM's object and go by scene (and object: both Trobbios fight in `library_13`).
The variables that are a phase are now the ones named so (`P2 HP`, `HP P3`, `Rage HP`), which
leaves out the Moss Mother's `HP Call Buddy` and Tormented Trobbio's `CrossFlash HP`. **37 bosses**
now, and the same pass found phases the old one missed in Lost Lace (75%, 50%, 30%), the Savage
Beastfly (80% before 45%), the Second Sentinel (50%) and the Moss Mother (95%). Against the wiki's
numbers: Trobbio, Groal, Lugoli, the First Sinner, the Raging Conchfly and Sister Splinter's third
(124) match; Tormented Trobbio (the wiki 375, the game half of 950), Gurr (750; 60% of 1,000) and
Karmelita (1,000 and 500; 65% and 35% of 1,500) don't, and the site shows the game's. Four change
phase with something other than their own health (read in the next paragraph): the Bell Eater (the head's and
the rear's added), Father of the Flame (four lanterns, then the core), the Forebrothers (two, each
upgraded at 350 by the scene's FSM) and Phantom (the Cross Stitch once at 0). The cross-check is a
test now (`test/data.test.js`): 13 match, 14 have none on either side, and the 24 that differ are
listed with the four above. The branches the extractor doesn't follow were checked
later: no threshold changes with Act 3 or Steel Soul (next paragraph).

**The four that go otherwise** (28 September), now read too: 41 bosses. The Bell Eater's FSM adds
the head's health and the rear's (GetHPEveryFrame, IntOperator +) and compares the sum with 75% and
40% of its 800 (600, the wiki's, and 320). Father of the Flame has no HealthManager: each of the
four lanterns and then the core keeps an HP of its own in its FSM (100 each, then 250) and breaks
at 0 or after 12 counted hits (the core 30), as the wiki says: `bars` [400, 250] with their
`pieces` and `hits`, and the slashes are each lantern's, since damage past one's 0 is lost. The
Forebrothers' shares are Signis's own (`of`: 90%, 70% and 50% of 720, the wiki's 648, 504 and 360;
each also waits for the workers or 8 s), and when one falls the scene's FSM heals the other at 350
or below (HealthManager.AddHP(200, 350), which adds and caps: `heal`). Phantom's rage is half of
70% (227; the 455 before it is Lightfall, an attack), and a missed Cross Stitch sets its health back
to 60 (`reset`); the Dancers' SetHP 9999 isn't one. The wiki test has none missing now: 15 match,
and the Bell Eater (3) and the Forebrothers (4) join those where the game changes more than the
wiki names. On the way, MultiplyIntByFloat, read in the game's code, truncates (forceRoundUp is off
in every boss), and `phases()` does too: seven thresholds move by one (the Savage Beastfly's 45% of
550 is 247, not the wiki's 248; of 650, 292 as the wiki says). No threshold changes with Act 3 or
Steel Soul: each is set in one state, the PlayerData tests only gate intros and refights, and a
black-threaded boss's shares follow its doubled health (BlackThreadState: hp × 2), as the wiki's
black-threaded numbers confirm; the absolute ones (the Widow's 150, the Fourth Chorus's) are of
bosses never black-threaded. Still open: IntCompare's strict "<" (the Bell Eater's) is taken as
"at or below", and the lanterns' hit count, with a cooldown of its own, isn't in the slashes.

**The phases, exact** (28 September): the two left open above, read in the game's code and FSMs.

- **Strict or "at or below".** CompareHP, CompareHPBool, IntCompare, IntTestToBool and
  IntCompareToBool all compare the same way: equal, then less than, then greater than, each with its
  own event or bool. So it's each FSM that makes a threshold "at or below" (equal goes where less
  than goes) or strict (only less than). `tools/extract-phases.py` tells them apart (`strict()`),
  and `js/phases.js` carries `below` where every comparison is strict: 18 bosses, whose phase comes
  one HP later. The Bell Eater's are at 599 and 319, and the Fourth Chorus's at 450, 325 and 200.
  The mixed ones (the Widow's 70%, Pinstress's 85%, Gurr's 60%) stay "at or below".
- **Father of the Flame's counted hits.** A hit counts only when its cooldown has run out: 1 s for
  a lantern, 0.5 s for the core. The cooldown runs only while the piece is still, after its
  recovery (a lantern's 0.55 s, restarted by each hit; the core's 0.1 s, with its collider off).
  These are `cooldown` and `recover` in the file, used by `engine.pieces()`. At every Crest's pace
  a lantern never gets still, so damage breaks it. The count comes first only with hits spaced out,
  as with a weak Needle.

**Phase 5's phases are exact now.**

**The fight played out as the sibling's arena** (29 September). `js/fight.js` replaces
`js/sim.js`: the Hollow Knight site's reducer with a clock, made Silksong's (design/03-redesign.md,
step 9). Read from the game's files for it:
- **Stagger** (`tools/extract-stagger.py` → `js/stagger.js`, 31 bosses): each boss's Stun Control
  FSM staggers at the hit after its hits' stun reaches Stun Hit Max, or when a combo (hits each
  within Combo Time, 1 s) reaches Stun Combo; its Control FSM keeps it down for Stun Timer (2 s;
  Phantom 1.5) less a fixed amount per hit taken (0.25 s; the Moss Mother and the Savage Beastfly
  0.1); hits while down count towards the next. The wiki's {{Stagger}} is Stun Hit Max + 1 for
  every boss but Grand Mother Silk (the wiki 19, the game 18); its "75 damage, no combos" isn't
  what the files do. Groal has no timer. Hornet's side, each attack's `stunDamage`: a slash 1
  (the Wanderer's 0.8, the Architect's a third a drill, the Cloakless kick 0.5), the Needle Strike
  per Crest, the Challenge 0.5, four Skills and ten Tools; the rest count 1.
- **The Crests in a fight** (`js/hero.js` COMBAT): the Needle Strike's charge (1.35 s, 0.8 with the
  Pin Badge), the Hunter's focus (6 hits ×1.3, 6 more ×1.5 evolved), the Beast's fury (5 s, cut to
  2.5 by a hit), the Reaper's mode (10 s).

**Silk Hearts in the Binds** (28 September), from the game's code (HeroController and the Hero
prefab, read into `js/hero.js` REGEN by `tools/extract-hero.py`). A strand comes after 0.65 + 0.8 =
1.45 s from an empty spool and 2.0 + 1.9 = 3.9 s otherwise, so the Silk page is right and the Silk
Heart page's 1.5 / 4.25 s isn't. It only regenerates below one strand per Heart (Weavelight: one
more, and ×0.65 on both times), and any silk change restarts it, the landing slash included. Over
the seconds the slash takes to kill (`needle.speed`), starting from a full spool and slashing every
0.5 s or faster, it adds nothing with any Crest, and the page says so (`engine.regen`,
`binds().hearts`). Pauses (dodging, the Bind itself) aren't modelled.

**The Binds in a fight's order** (28 September), from the game's code and the Hero's Bind FSM (a
template in `fsmtemplates_assets_shared`).
- **The spool caps what comes in** (PlayerData.AddSilk: past CurrentSilkMax a strand is lost), so
  the fight's silk is no longer one total. `engine.binds` gives its slashes and casts, and `endure`
  plays n hits spread evenly over them:
  - the spool starts full, and a slash at full gives nothing;
  - casts are spent as soon as their silk is there;
  - a Bind comes as soon as it heals in full or the next hit would kill;
  - Druid's Eye counts only hits taken below a full spool (DoMossToolHit), its count starting
    over when the spool fills.
- **What it changes:** Lace with the Needle at 1 goes from 18 to 15 hits of 1, and Grand Mother Silk
  from 54 to 49 (27 to 20 of 2).
- **The Bind's times, from the FSM:** 1.2 s to heal (Multibinder: 0.8 s, twice), then a 0.17 s
  burst, and the Injector Band multiplies only the first. That gives 1.37, 1.94, 0.89 and 1.3 s,
  the Bind page's table; the site had 1.37 × 0.6 and missed the Multibinder.
- **No pause model:** it wouldn't change a number. The Bind blocks Silk Hearts' regeneration while
  it lasts (SetSilkRegenBlocked) and restarts its delay afterwards.
- **Still open:** dodging pauses; the Beast's, the Witch's and the Shaman's own Binds; and the
  Egg of Flealia's Skill cost of 3, which the game gives only at full health.

**What enemies do to Hornet, from the game's files** (28 September). `tools/extract-damage.py`
reads the DamageHero hitboxes on every enemy placed in the 590 scenes, joined to its Journal key as
`extract-journal-rooms.py` does, into `js/enemy-damage.js`: 199 entries, 198 with a contact value,
47 of them 2 masks. Combat shows, for every enemy without a wiki attack list, its contact damage and
its strongest attack when that is more. In the game's code a fire or void hit is set to 2 masks, not
doubled, and black-threading makes every hit void, so a black-threaded enemy's every hit is 2, as
the wiki's Black-Threading page says. The Barbed Bracelet's multiplier is read from the Gameplay
settings (2.0, floored). Against the wiki's `{{damage}}`, the highest hit agrees for 143 of 154 and
contact for 99 of 102: projectiles spawned at run time aren't read, a few enemies are placed with
two values, and three bosses' contact changes with the phase. `test/data.test.js` pins the counts
and lists each disagreement.

**What enemies spawn, from the game's files** (28 September). `tools/extract-damage.py` now also
reads what each enemy makes at run time:
- its FSMs' spawn actions (pool spawns, flings, CreateObject, AddPersonalObjectPool,
  SpawnProjectile, and the actions that choose the prefab);
- its corpse.

Each prefab is read from the bundles outside the scenes, with its children and whatever it spawns
in turn, down to an enemy with a Journal record of its own, and becomes an attack named by its
prefab: 64 entries have one. A prefab only a black-threaded enemy throws (`threaded`) is left out
of the checks and of Combat for an enemy that isn't threaded. That makes 220 entries, 215 with
contact damage.

Against the wiki's `{{damage}}`, the highest hit now agrees for 166 of 172 (it was 143 of 154), and
contact for 105 of 110. Of the 45 bosses with a wiki figure, 43 agree on the max hit: Raging
Conchfly (game 2) and Moss Mother (game 1) don't. Lampbearer opened a new disagreement: its
globe's pop is 2 in the game and 1 on the wiki. Left without game data: Garpid, the Bell Eater, the
Cogwork Dancers, Father of the Flame, Lost Lace, Fourth Chorus, and the Wisp, whose fireball a
lantern lets out.

**Phase 6's spike is done** (the same day): the map comes out of the game's files (§4.7), so the
fallback (a schematic map from the randomizer's room graph) isn't needed. The author decided to
publish it as the Hollow Knight site does, and the Map screen followed: `tools/extract-map.py`
draws the 770 rooms with each one's full drawing (the component's `fullSprite`; the renderer holds
the rough sketch until the map is bought) into `assets/map/rooms.webp` (507 KB) and writes
`js/map.js` (827 scenes with their box, 57 of them points: rooms with no drawing of their own);
`js/rooms.js` places a scene, falling back to its name without the last part for the interiors
the map doesn't draw. Every floor piece but one has its room, and every bench of the author's 92
saves but a tutorial one. Left: the icons (the site's own, by what the game has found), the
rooms with two states, Hornet walking between benches. **The first drawing was wrong** (found by
the author, 28 September): the atlas trims the transparent margins of 869 of the map's 1,204
sprites, UnityPy gives the trimmed texture, and each room was placed by a pivot that is a
fraction of the whole rectangle, so every trimmed room sat off its place by what it had lost and
the corridors didn't meet. `extract-map.py` now puts the texture back in its rectangle
(`textureRectOffset`) before placing it. Ruled out on the way: no room is mirrored, two are
turned half a degree, and each room's full drawing is the right sprite. The author then found
what was still wrong (the Abyss, Verdania, Cogwork Core, Grand Gate, Whiteward), and the game's own
code (`GameMapScene`, read with ILSpy) said why: a room is Hidden, Rough or Full, only a Rough
one takes its full drawing (Hidden halves and secrets that point at their main room's were drawn
with it, out of place), and some rooms change with the game's state: 14 hidden in Act 3 under
their destroyed versions (both were drawn, one over the other), Verdania's colours and two of
its drawings once the Dancers are beaten, Whiteward's pit after the Unravelled, the Abyss's
diving bell. The image now shows one state, written in `extract-map.py`'s STATE: the world
explored before Act 3, with those bosses beaten; a patch that adds a condition stops the run.
Then **the places**: the game's own pins come out of the same tree (95: 76 benches with the toll,
Bellshrine and Swamp Shaman ones, 12 Bellway and 7 Ventrica stations; the caravan's, which move,
and the vendors' left out), each with what lights it in the game (the station unlocked, the toll
paid), which `savefile.game().lit` reads; the gauntlets not cleared go in their arena's room
(`js/gauntlets.js`'s scene, an interior by its door: `js/rooms.js`'s ENTRANCE, read from the
scenes' doors), and the fleas, which weren't drawn, by the room their flag names. And **how the
rooms connect** (28 September): `tools/extract-graph.py` reads every scene's TransitionPoints
(its ways out, directed, since a drop leads one way) into `js/graph.js`, 536 scenes and 1,277
ways; from the first room every piece's room is reached. `js/rooms.js` walks it with the
stations a save has opened: Hornet's way from the previous bench to this one is drawn on the Map,
and what's missing is ordered by rooms from your bench, on the Map and in Progress. That closes
phase 6.

**Hornet walks the page** (28 September), ported from the Hollow Knight site's Knight as
`js/app-hornet.js`, with her frames from the game's own sprites (the wiki's only run is a grey
capture that turns around). `tools/extract-hornet.py` reads the tk2d collection, still named
"Knight" (1,828 frames in four atlases), and the 535-clip animation library, and writes three strips
in 120 px cells into `assets/hornet/`: the Run clip (10 frames at 15 fps), sitting and standing, 18
KB in all. On a computer she sits under the current tab in place of its accent rule and runs to
the new one on a screen change; below 900 px she leaves the bar and the rule returns; with reduced
motion she only sits; she's hidden from screen readers. On the Map, when the previous save rested
elsewhere, she runs once from that bench to this one, room by room along `js/rooms.js`'s path,
with the view following her. `test/hornet.test.js` checks the strips, the tokens, the script order
on every page and a path between benches.

**The map in Act 3** (28 September): the game's own conditions say which rooms change, and only
five flags do.
- `act3MapUpdated` hides 14 rooms of the Cradle, the Ventrica hub and Cogwork Core. The 11
  destroyed rooms over them have no condition of their own, and stand in their place.
- The Abyss's diving bell is broken, gone (`SeenDivingBellGoneAbyss`) or mended (`HasWhiteFlower`).
- Verdania and Whiteward stay as they are once their bosses are beaten.

`tools/extract-map.py` works out each room's condition over the three flags a save changes
(`VARY`). The rooms that are there in every state go into `rooms.webp` (508 KB); the others go
into `assets/map/states.webp` (22 KB, four layers, one per condition), which `js/map.js` LAYERS
places on the map. Their pins show only while their room does: 98 pins, three of them Act 3's or
the mended bell's. The save gives the flags it has set (`mapFlags`); in the saves,
`act3MapUpdated` comes a little after `blackThreadWorld`, and the bell's later. The Map draws the
layers whose condition the save meets, and in Free mode the world before Act 3. The walk graph
doesn't yet know the fallen Cradle.

**Phase 7 has started** (the same day): the Tasks. The completionist's 74 (21 main objectives and
53 wishes in 11 types) with their save field, joined to the game's own names by their English
among its quest titles (`QUEST_<X>_TITLE`, `MQ_<X>_NAME`, `SQ_<X>_NAME`; compared without commas:
the completionist's "Pain, Anguish, and Misery" is the game's "Pain, Anguish and Misery"), all 74
named; the types by `TYPE_<X>_TITLE`. They show in Progress as a third part and in "since the
previous save"; the author's 100% game has 64 done (two are one mode's only, a few one path's).
The fleas were already in Progress and on the Map. Then the **49 enemy gauntlets**
(`tools/gen-gauntlets.js`: the wiki's index page for each one's area and place, each subpage's
reward and waves, 220 waves and 454 enemies all joined to `js/enemies.js`; the rewards the game
names, the Crests by `js/data.js`, the wiki's sentences left out), run in Combat wave by wave and
as a whole. **Phase 7 is done.** Then (28 September) **which gauntlets a save has cleared**, the
Colosseum's marks: the game's arenas are BattleScene components in its scene bundles
(`tools/extract-battles.py`: 59, each with its waves, the playerData flag it sets and the
sceneData flag it saves), paired by hand to the wiki's 49 by area and waves. 39 are an arena's
flag; the rest take what the fight leaves: the boss defeated (Karmelita, Khann, the Unravelled,
whose gauntlets are memories or boss fights), the lava challenge's own flag, the Vintage Nectar
picked up in Ant_08, Sherma's wish, the Simple Key in Dust_06 (the Roachkeeper's, not an arena
at all). The Coral Tower's four floors are a memory that saves nothing: Khann counts for them.
The Slab's two arenas set the same flag; which was fought is whether Hornet was caught
(`door_slabCaged`). The conditions live in `tools/gen-gauntlets.js`, the save's list in
`savefile.game().gauntlets`, and they show in Combat, Progress and "since the previous save";
`check-pack` checks that no game loses one from a save to a later one (0 in the 92). Found on
the way: the black-threaded Act 3 variants were already three of the wiki's 49 (Greymoor 2,
Hunter's March 6, High Halls 2), each with an arena of its own; the Marrow's shares its flag
with the Act 1 one. Not seen in any save yet: the Simple Key's gauntlet and the Whispering
Vaults' second (the Acolytes').

**Phase 8 is built** (the same day): `tools/pages.js` from the Hollow Knight site as it was (the
address changed) and `tools/pages-text.js` written for Silksong, seven pages in each language
(the home, the save analyzer, the 100% checklist, the map, the Journal, the Tools and Crests
calculator, the damage calculator: §7's two Spanish ones first), `sitemap.xml`, the preview card
and the icons, all checked by `test/pages.test.js` and opened over file:// from their subfolders.
Then (28 September) **the per-boss pages** that phase 5 left: 51 in each language, 116 pages in
all, written from the data by `tools/pages-bosses.js` (each boss's fights, the engine's slashes
at each Needle level, its attacks and staggers, and where it's fought and what it gives, which
`tools/gen-enemies.js` now reads from each boss page's infobox by the game's names:
`js/enemies.js` BOSSES, 40 of the 51, all through `--audit`). Each opens Combat on its boss
(`<html data-foe>`, applied at boot unless the link names another screen); the texts are written
with no pronoun and no verb on the boss's name, since Spanish would have to agree with Lace,
Khann or the Forebrothers.
Left, and the author's to do: publishing (GitHub Pages) and Search Console; and trying the live
link by hand with the game running.

**Progress reviewed, and the road to the next Act** (28 September). What confuses players most is
what opens Act 3, and the game's own files say it exactly: `dataassets/questsystem/
completetotalgroups.bundle`'s group Soul Snare, which the wish Silk and Soul («Seda y alma») waits
for. `tools/extract-quests.py` reads it into `js/quests.js` (GROUPS, each quest's CHAIN,
BELLSHRINES, SNARE), with the test and comparison enums from Assembly-CSharp:
- 10 required wishes (the wiki names six: the last step of each chain);
- 17 of 25 wish points (a delivery is worth half, the first time only);
- four checks: the Flea Caravan at Fleatopia, the Faydown Cloak, Lace defeated in the Cradle, and
  Pavo's Bellhome Key. Pavo gives the key after Bellhart's Glory and 2 of his group's wishes (read
  from his FSM).

After that come the offer, the four pieces, the snare, and Grand Mother Silk snared with the
Needolin. Act 2 opens after the five Bellshrines and the Grand Gate, which is one step with the
Last Judge (the Needolin at its door calls her; the objective ends once she's beaten and the door
opens: the arena's Gate Quest Ender, on SeenLastJudgeGateOpen), or with the Phantom, open from the
start with the Needolin (the Mist) and the Cling Grip (Sinner's Road), which goes round both. Broodfeast done the Runt's way gives no point.
`js/acts.js` `next(g)` gives the road as steps, and check-pack checks it on the 92 saves: every Act
3 save meets it all and no earlier one does, and one had everything but Pavo's talk until it.

**What the screens show:**
- Progress opens with the road, the steps numbered as the game's objectives. Each missing wish has
  its Act, its area and the one before it. A part already met hides its rows.
- Your game says which step you're on.
- Each missing thing of the 100% says how to get it. `tools/extract-shops.py` reads the shops, the
  wishes' rewards and Plinney's costs into `js/shop.js` (83 items from 9 vendors; 31 of the
  completionist's prices match), and `tools/gen-how.js` joins them into `js/how.js`: every one of
  the 124 things has a way.
- Under the heading, what the missing purchases cost against the rosaries carried.
- The Tools' note warns of the Curveclaw handed to a Skarr and the Silkshot's first repair.
- "Nearest first" orders the missing things by rooms from the bench.
- "Beyond 100%" became «Otros coleccionables», each group saying what it's for.

**A fix on the way:** the game counts a Tool only when it's unlocked and not hidden
(`ToolItemManager`, IsUnlockedNotHidden), and `savefile.game()` now does too; the 92 saves still
match.

**Progress's last holes** (28 September).
- **Where each wish is taken.** `tools/extract-quests.py` reads it from the game's files: the three
  Wishwalls and the scene that places each one, the NPCs who offer a wish (their FSM actions, and
  the templates those run), and Bellhart's couriers. `js/quests.js` `FROM` covers 62 quests: every
  wish outside the main objectives. The wiki's Wishes page agrees on all 54 entries ("Wishwall"
  exactly when a board lists the wish or the one before it). The road's wishes and Tasks count
  rooms from the bench to where the wish is taken: the board, then the NPC it sends you to.
- **Keys.** The same pass reads the game's key locks (`LOCKS`), and its four Simple Key doors are
  the wiki's four. `js/how.js` `NEEDS` puts nine things of the 100% behind their keys, named as
  the inventory names them: the Architect Crest, the Rosary Cannon, the Flintslate unless you have
  the Clawline, the Whiteward's three, its Silk Heart, and the Slab's Mask Shard and Rune Rage.
- **The Spanish we took to be missing** from the dump was under another key: Spanish puts a
  title's second half under `_SUB`, not `_SUPER`. So the Forge Daughter is «Hija de la Forja», the
  Mottled Skarr «Skarr Moteado», and Lost Verdania «Verdania Perdida».
- **Still open.** A wish's area is still the completionist's, so a wish whose NPC lives elsewhere
  counts rooms to the NPC. The keys and doors a save already has aren't read yet.

**A review before the commit** (28 September), of everything since `2f09e3f`: 29 findings, 2
already fixed by the work after them.

**Fixed:**
- `tools/extract-phases.py`:
  - its second pass starts from the variables' own values, so an in-place share can't
    compound;
  - an IntOperator on a share only divides, and a health divides as the game's ints do;
  - a literal compared with IntCompare isn't a phase;
  - the comparisons written the other way round count;
  - `below` is cleared when a later FSM compares at or below;
  - the name filter ignores case and says what it leaves out.

  `js/phases.js` came out identical: these guard against a patch, they didn't change a number.
- `tools/extract-damage.py`: a prefab reached first through a black-threaded branch is walked
  again through a plain one (the output was identical too).
- Black-threaded bosses: their wiki attacks now take 2 masks each, as the game makes every hit
  void.
- The map: a save just in Act 3, whose map the game hasn't updated yet, no longer shows the Cradle
  fallen (`mapRead`).
- Progress: the Flintslate's Simple Key isn't asked for once you have the Clawline.
- Hornet's walk: its key includes when the save was written, so a later return between the same
  two benches walks again, and the way is only computed while still to walk.
- Smaller:
  - `phases()` has guards for a partial `pieces`;
  - the one-hit note reads `oneHit`;
  - the dead `grandGate` field and the unused `App.mapAt` are gone;
  - a `--column` token replaces three loose 720px values;
  - the phases test checks that its pages exist.

**Left as they are:**
- three evaluators of the same condition form (`savefile`, `rooms`, `extract-map`);
- `endure()`'s linear scan (a few ms a row);
- the regeneration figure, which always says 0 while slashing nonstop, as it should;
- the boss pages' phase texts, which are written apart from Combat's.

**The whole map** (28 September). The Map drew six kinds of loose piece, the benches, stations
and gauntlets; 21 pieces of the 100% (the ones a shop or a wish gives) had no room, so its
counts didn't match what it showed. Now everything the game has for a room is on it, in layers
grouped under the map (Missing for 100%, Places, People, Other collectibles, Your game):
- `tools/extract-pickups.py` reads every scene for what points at an item asset (the Tools,
  Crests, Collectables, Relics, Mementos of the data bundles: a CollectableItemPickup lies there,
  an FSM gives it), the FSMs that name an ability's playerData flag, and where each NPC stands,
  into `kb/data/game/pickups.json`.
- `tools/gen-spots.js` (in `npm run data`) writes `js/spots.js`: each thing of the 100% by its
  first way with a room (`js/how.js`: lying there, its vendor, its Wishwall or giver, its boss's
  arena, the person who gives it), all 194 placed; a short HAND table for what a script gives
  (the Crests' chapels, the Weaver shrines, the abilities), checked against the scenes the game
  names. The completionist's extras (800: relics, Mossberries, Silkeaters, Mementos, the
  Bellhome, unique spawns, rosary and shell shard caches, breakable walls), 44 bosses, the
  vendors, the people, the Bellshrines, the keys and the 28 maps. Four walls sit in rooms the
  map doesn't draw and are left out. Its caches' checks aren't the completionist's word for
  word: a shell shard cache's int is its hits left (0 once broken, never -1), and a Geo Rock not
  in the save is a room never entered, not a rock broken.
- `savefile.game()` adds the rooms visited, the maps bought, the cocoon (`HeroCorpseScene`), the
  extras had and the bosses beaten; the 92 saves still match the game.
- The screen: the Act filter and «only what I can reach now» (the completionist's prereqs), the
  rooms not visited dimmed, an area's card, a card for each kind, a search over everything, and
  «See on the map» from Progress, the Journal and Your game (`App.mapShow`).

**The map as the Hollow Knight site draws it** (28 September). Set side by side, the sibling's map
read better: each thing's own picture filling a dark disc, each on its spot, all in SVG. Ours had
a coloured rim round a small picture, every thing in its room's middle in rows, and the map scaled
as an HTML layer. Now:
- **Each thing on its own point.** `tools/extract-pickups.py` also keeps each object's place in
  its scene (its Transforms composed), each scene's size (its tk2dTileMap) and each RestBench;
  `tools/spots-wanted.js` names the objects a save's checks point at (their ids are the objects'
  names). `tools/gen-spots.js` puts a scene's point on its room's drawing as x / width across and
  y / height up, and stops unless the benches fall by the map's own bench pins (median about
  3 px over 49 benches; Bone Bottom's and Bellhart's are the worst, 25 and 36 px, their pins set
  by hand in the game). 820 things have a point of their own.
  `js/spots.js` XY holds each point.
- **The map in SVG**, its view the viewBox, as the sibling's: the marks a dark disc with a thin
  rim and the picture at 0.92, about 22 px on screen (18 on a phone), up to a quarter more close
  up; things on one point in a small grid round it. Hornet stays the page's sprite, placed over
  the map at her point (`App.mapHornetAt`).

**Launch, with Combat hidden** (2 October). The site goes up on GitHub Pages as a beta (a
notice above the screens, closable, and «Beta» by the title), with Search Console and a
`404.html`. Its focus is following your game live, so **Combat is hidden** for now (Albert's
call; whether it comes back is decided later): `OFF` in `js/app.js` takes it out of the views,
so no tab, link, hash or saved preference reaches it, and the Map's cards lose their way to it;
`OFF` in `tools/pages.js` leaves out its pages, the damage calculator and the 51 bosses', so 12
pages are written and listed instead of 116. The bar is six tabs in a row, Crest no longer
apart; on a phone the Inventory still folds under Your game, and Build is gone. The screen's
code, its texts and its tests stay: bringing it back is taking `'fight'` out of both `OFF`s,
the tabs from git history (`ea0d729`) and `npm run pages`.

**The map, piece by piece as the game draws it** (3 October). Set against the game's own map
screen, the Map was wrong in many places: it drew one image of the world explored and laid over
it a veil with a box cut out for each room in `scenesVisited`. The game draws something else, and
its code (`GameMap.SetupMap`, `GameMapScene`, read with ILSpy) says what. The map is 838 pieces,
not rooms: most rooms have two or three parts (`Greymoor_02`, `_mid`, `_top`), each mapped on its
own, and each part's sprite is the room's whole canvas with only its part drawn, so their boxes
are all the same and a box cut out of the veil for one part opened its neighbours. An area shows
only while its map is bought (`Has<Area>Map`; the Dust Maze and the Surface have none, and the
game never shows them). A piece is mapped when its scene is in **`scenesMapped`** (not
`scenesVisited`: it trails it until a bench), when every scene of its `mappedIfAllMapped` is, or
when its `mappedParent` is. Mapped, or Full from the start, and with the Quill, it shows its whole
drawing. Otherwise a Rough piece shows its rough sketch and a Hidden one nothing. A handful of
playerData fields change pieces (Act 3, the diving bell, Verdania's colours, Whiteward's pit,
`Coral_19_base`), and two move an area (the Slab with the Cloakless crest, the Dust Maze by its
entrance). A rule with no tests holds.

`tools/extract-map.py` now writes each piece's drawings (whole, each tint its rules give, and the
sketch) into `assets/map/pieces.webp` (915 KB, and `pieces-hd.webp`, 2 MB, twice as fine) and
the rules into `js/map.js`: PIECES, CELLS, ZONES, VARS and FREE. `ROOMS` and `PINS` come out the
same, so nothing on the map moves. `js/rooms.js mapView` applies the game's rules to a save
(`savefile.game()` now keeps `mapped`, the Quill, `mapAllRooms` and the rules' values, `mapVars`),
and `js/app-map.js` draws each piece as a window on the sheet. The veil and the «Maps not bought»
layer are gone; what the game doesn't draw yet is there faint (below). With no save it's the whole map before Act 3,
which matches the earlier single image except for `Cog_11_Destroyed`, a passage no save maps.
`tools/map-debug.html`, which nothing links, draws the map for a save or a game made by hand,
with what each piece shows and why, to set against the game's pause screen.
The same day Albert turned the default round: the site is a guide for getting everything, and an
area left black hides what's missing in it. So the whole map is always there, what the game draws
in colour and the rest faint, and the switch became **Only what the game shows**, off at first.
A room mapped in part then showed a change of tone in its middle, where the game's straight cut
between two parts falls (33 rooms in one save), so as a guide a room goes whole in colour once any
part of it is (until 14 October: «Colour only where the game draws», below). A part is a piece named after another and not a scene of the game (`js/graph.js`):
237 of them; Belltown_06 or Hang_03_top are scenes, rooms of their own.
Then a black hairline where two pieces met: each piece is a window of its own, and the browser
smooths a window's edge, so the black under two touching windows showed through (the single image
never had it). `extract-map.py` now lets each drawing reach a pixel (two in `pieces-hd.webp`)
under its neighbours, only where the other pieces cover the map, so outer outlines stay as they
are; it needs numpy.
The pieces are drawn in the game's order, the farthest first (the largest z: they share their
sorting layer and order, so the camera sorts by depth), not the bundle's. Some broken lines are
the game's own drawing: Song_09b's top edge is dashed and sits over Song_09b_top in the game too.
Albert then set the Map beside mapgenie's whole map of Pharloom
(mapgenie.io/hollow-knight-silksong/maps/pharloom): it looked clean and the site full of small
flaws. Aligned at the same scale, the drawing is the same, flaws and all; mapgenie's is much
dimmer (median brightness 40 against the site's 54, the 99th percentile 90 against 148) and a
little greyer (saturation 0.30 against 0.38), so its soft edges and dashes hardly show. The pieces
now take that tone (`--map-tone`: saturate 0.8, brightness 0.7, contrast 0.95, a CSS filter on
them alone), and the guide view's faint parts went from 0.3 to 0.45 to stay readable over it.
Whether the game's own map screen is that dim is still to check against a capture of it.
mapgenie's map is a composite, not one game's state: it has the Cradle fallen and Cogwork Core
standing, which the game never shows together (act3MapUpdated switches both).
Close up, set against mapgenie's finest tiles, the site still drew flaws mapgenie hasn't: lines
through the Vaults' fades, a wavy line in the Arborium's band, light ticks where rooms join. The
game's own sprites, composed at their native 100 pixels a unit, are as clean as mapgenie's, so
the flaws were ours, three of them. Each sprite was rounded to the pixel on its own, so rooms
that touch were up to a pixel apart; `extract-map.py` now places each to the fraction of a pixel
(`placed()`, four times finer and averaged, premultiplied). The pixel each drawing reached under
its neighbours drew its fades and outline ends over them; it's gone. And the hairlines were the
browser's, which smoothed the edge of each piece's SVG window: the pieces are now composed on a
canvas first (`js/map-paint.js`, one to one from the sheet, at twice the size in four tiles close
up so that no canvas passes Safari's limit) and the view draws that one image, as the game does.

**The map's blurs and fades** (11 October). Albert still saw uneven blurs and fades on the Map.
Rendered in headless Chrome (1, 1.5 and 2 screen pixels a CSS pixel; the whole map, three zooms
and the closest; Free mode and a made-up game with maps bought and rooms mapped in turns), before
and after, they had seven causes, none of them the game's:
1. **The faint pieces were faded one by one**, so where two of them overlap (a room's parts along
   their cut, soft edges, Arborium_11's two halves) the guide view was stronger: lighter
   rectangles inside faint rooms and a smeared streak along the Arborium's band (11,000 pixels
   more than a tenth stronger in that game). `compose()` now draws them among themselves at full
   strength on a layer and fades the layer once, under the pieces in colour.
2. **The sheets were lossy WebP.** Each drawing's edge pixels were coded against whatever lay
   beside it in the sheet, so where two rooms meet one side came out lighter and the other darker,
   a line along the join (Greymoor_05 against Greymoor_06), fills were blotched and colours ran at
   the edges. They're lossless now: 953 KB and 2.5 MB, against 824 KB and 1.8 MB.
3. **Two pieces that meet edge to edge left a dark line between them.** Each drawing's pixel on
   the line is partly covered, a coverage and its complement, and drawn one over the other they
   cover it less than whole: Library_09_top's 64 and Enclave_bridge_left's 191 of 255 made 207, a
   line a fifth dark through a fill. `close_joins()` in `extract-map.py` gives that pixel to the
   drawing the game draws later, with both coverages and their colours mixed by them (4,018
   pixels, 9,747 in the fine sheet), only where the two coverages add up to about one and each is
   a real edge (8 to 247), so overlaps and gaps are left alone. The one-pixel dips in the whole
   map went from 1,583 to 239; what's left is the art's own lines and real gaps between parts.
   One more kind showed close up (11-Oct-2026, Library_09_top against Enclave_bridge_left again):
   placed to the fraction, two drawings can overlap on the join by part of a pixel, so their
   coverages add up to more than one (191 and 128 of 255 made 223 in the fine sheet). Where the two
   edges face each other (each drawing on its own side of the pixel) and add up to at most 1.5,
   `close_joins()` closes them too (5,959 pixels, 14,616 fine). In the composed map only joins
   change, never lighter: the one-pixel dips went from 801 to 175 (1,758 to 452 fine).
4. **A dark line ran straight through the map close up**, at its middle (map x 1372): the four
   tiles of the fine map were smoothed each on its own, and at a tile's edge the smoothing read
   the transparent outside. The tiles now reach 8 pixels into each other.
5. **The whole map looked different after a zoom in and out**: once wanted, the fine map was
   drawn at every zoom, so the whole map became the fine one shrunk five times (3,797 pixels of
   the fitted view changed by more than 10 levels), which a browser that samples without
   averaging (Firefox) draws with broken outlines. The view is now drawn from the level nearest
   above what the screen needs (twice as fine, the map's own pixels, a half, a quarter, each made
   by halving), never shrunk more than twice: the same view draws the same pixels however it was
   reached.
6. **An area moved by a fraction of a pixel was smoothed over** (the Dust Maze, by its entrance);
   a move without scaling is now by whole pixels. And the canvas takes its size in screen pixels
   from the browser where it can (`ResizeObserver`'s `device-pixel-content-box`): rounded from CSS
   pixels, at a fractional ratio (a zoomed page, a 125% screen) it could be a pixel off, and the
   browser stretched the whole map by it.
7. **Eighteen rooms changed tone halfway through in the guide view**: the map draws them only in
   parts named after their scene (Under_13_left, _right, _bot), and the rule that makes a room
   whole in colour once any part is looked only for parts named after another piece. Those parts
   are grouped by their scene now (the rule went on 14 October; the grouping stays for the benches).
What stays soft is the closest zoom, past the game's own resolution: each pixel of the fine
sheet (96 a unit, the game's is 100) is then about one and a half CSS pixels wide on any screen.
The made-up game and the render harness aren't kept; `tools/map-debug.html` draws the map as the
site does.

**The Map's counts against mapgenie's** (11 October). Albert found things missing on the Map
next to mapgenie's Pharloom. Category by category (mapgenie's list read as a pointer only; every
fix from the game's files and a save field):
- **Benches**, mapgenie 81, the site 76 shown (78 pins: the Ventrica hub's and the diving bell's
  benches each have a pin per state). Missing were four the game's files have: the Flea
  Caravan's benches in Greymoor and the Blasted Steps ("Bench Pin Caravan", shown by the game
  only while CaravanTroupeLocation is 1 or 2), Fleatopia's (its "Pre" bench until the caravan
  comes, then the caravan's: always one), and the Songclave's, a RestBench the game's map never
  pins. `extract-map.py` now keeps them, after the other pins so their indices hold, the caravan's
  with where the caravan has to be (`here`, read by `rooms.js pinsOn` against the save's
  `caravan`; with no save, both); the Songclave's is placed by its RestBench. The Marrow's caravan
  bench is the Act 3 bench's spot, always pinned. The fifth, the Cradle's hidden bench
  (`Cradle_Destroyed_Challenge_Bench`), is in a scene the map has no room for: left out, as the
  walls there. 80 in Free mode.
- **Ventrica stations**, mapgenie 7, the site 7 at once: Terminus has a pin in each of its two
  states (`Tube_Hub_right`, `Tube_Hub_Destroyed`), and one shows.
- **Mementos**, mapgenie 11, the site 8: mapgenie lists each of the four Old Hearts, but only the
  one not given to the Snail Shamans becomes a memento (the wiki's Materium page): one mark, had
  with any of them. The Fleatopia Memento in the game's text is cut content.
- **Silkeaters**, mapgenie 10, the site 9: the tenth is what Styx grows in Sinner's Road, one an
  hour, with nothing in the save to say it's had. (21 October: the site has ten, Under_20's lying
  one added; Styx's is still out.)
- **Bosses**, mapgenie 46, the site 44, now 48. The completionist checks each boss by its first
  fight, and gen-spots named the fight by the last foe of that name in `enemies.js`, so the first
  Moss Mother, Lace and Savage Beastfly carried their later fights' ids (and the first Moss Mother
  sat in Tut_02, the Act 3 one's room, not Tut_03). Each fight is its own mark now, with what the
  save keeps (`BOSS_MORE`): Lace atop the Cradle (`defeatedLaceTower`), the Moss Mothers of
  Weavenest Atla (Weave_03's `Boss Scene` bool), the Act 3 Moss Mother (Tut_02's
  `Mossbone Mother Ambient`, its PersistentBoolItem: no save has it yet to confirm), the Savage
  Beastfly of the Far Fields (`defeatedBoneFlyerGiantGolemScene`). The Weavelight and the Silk
  Heart Lace leaves moved to their fights' rooms with them. Not added: the Skull Tyrant's return
  to Bone Bottom (no foe of its own; `skullKingKilled` looks like its flag). (21 October: added,
  BOSS_BACK, below.) The site also has
  three mapgenie hasn't: Garmond & Zaza, Craggler and Shakra.
- **Vendors**, mapgenie 23 (eight shopkeepers and fifteen of Shakra's spots), the site 10 shop
  marks (the same eight, Jubilana in her three rooms) and 17 of Shakra's: none missing. The game's
  own shop pins add the Flea Caravan's and one in the Whispering Vaults (Library_08), left to the
  people and vendors layer. (30 October: Jubilana's three follow the save, as Shakra's do,
  js/people.js HERE.jubilana from her scenes' switches and FSMs: the Songclave once The Wandering
  Merchant is done and not while The Lost Merchant is posted and not done, at the room's east
  corner in Act 3; the Forum and Library_03 once met there, not while The Lost Merchant is taken,
  never in Act 3. The same day the other shops followed, tools/gen-people.js SHOPS, read in each
  object's switches, its parents' and its FSMs: Pebb's Bonechurch_Shop under Bonetown's Normal
  World (off in Act 3) and off itself while skullKingInvaded, during the funeral
  (boneBottomFuneral, not boneBottomFuneralComplete) and once BoneBottomShopKeepLeft (a
  DeactivatePlayerDataTest, a switch tools/extract-people.py didn't read till then); Mort under
  his room's Normal World, gone in Act 3; the Mottled Skarr off once antMerchantKilled; Frey under
  Bellhart's Spinner Defeated (the Bagpipers above her never come: their Here? state cancels
  itself); the Couriers' shop under Couriers States/Here, once both couriers' wishes are done.
  Nothing switches the Forge Daughter, Grindle, the Moss Druid or Creige; the generator stops on
  a shop with no rule. Over the 94 saves (11 in Act 1, 38 in Act 2, 45 in Act 3): Frey hidden in
  the 9 before the Widow, Pebb in the 4 Act 2 ones where he'd sold out and left and in every Act 3
  one, Mort in Act 3, the Skarr in the 79 where he's dead, the Couriers' shop in the 40 before
  both are found; none caught mid-invasion or mid-funeral. A shop's card lists its wares by the way the game takes now (wayOf), so
  Grindle's gets Pebb's and Mort's only in Act 3. The same day, from Albert's save 4: what
  Jubilana sells in the Songclave (her Spool Fragment, Mask Shard, Craftmetal, Spool Extender,
  Ascendant's Grip, Spider Strings, and the Seal Chit she hands over) goes with her to the east
  corner in Act 3, not left at her Act 2 stall by the Wishwall: tools/gen-spots.js gives every
  point placed at a vendor SHOP_ACT3 moves a '<key>:act3' twin. Read again in every vendor's and
  trader's scenes, each object with their NpcDialogueTitle: she is the only one the game moves
  within a room in Act 3.)

**What opens a way** (11 October). Against mapgenie's categories the Map lacked levers, locked
doors, shortcuts, Needolin doors and silk walls, and Albert's rule was that each must come from the
save. In the scenes, every such object that stays open carries a `PersistentBoolItem` of its own,
the bool the save keeps in `sceneData.persistentBools` by scene and id; about twenty of the 100%
saves' 1,962 bools have no such component behind them, so the save holds nothing else.
`tools/extract-pickups.py` now writes them (`doors`), by kind: 87 levers (`Lever`, `Lever_tk2d`),
16 pressure plates, 37 gates (`Gate`, `Trapdoor`, `DialDoorBridge`, `TrapBridgeExtend`, and the
ring gates Clawline pulls), 25 doors a key opens (7 of `js/quests.js` LOCKS' 10, the Slab's 14
locks, its cells), 44 shortcuts and the 2 silk walls of Mosshome, each with the scene's own name as
the save writes it (`aa/catalog.bin`: the bundles are lower case, and three map rooms differ in
case). Left out, and why: the Needolin's doors (`Song_Gate_set`) open each time and keep nothing;
about 255 levers of trapdoors, vent hatches and flip bridges that close again keep nothing either;
three key doors (the Bellhome's, Ward_01's, the demo's) keep nothing in `sceneData`, so they stay
as before. `tools/gen-spots.js` appends them to EXTRAS as `['bool', Scene, id]` (after the
completionist's, whose order `js/map-fixes.js` keys by) and `js/app-map.js` draws them in a new
group, Passages (design/03-redesign.md, step 6).

**The wishes and the main objectives on the Map** (11 October). Albert set the Map beside
mapgenie's Quests group (66 quest items, 21 objectives, 48 wishes) with one rule: everything added
follows the save. `tools/extract-wishes.py` reads the game's files into `kb/data/game/wishes.json`
and the marks' pictures: each quest's type and targets, every pickup of a target, the flower that
gives a Pollip Heart, the Flintbeetle that drops a Flintgem (its flag is "<object>_item_<quest>"),
the NPCs who give the souls, the room where each quest is ended (the FSM action's own quest, as
`extract-quests.py` maps an offer), the Herald's seven `MushroomQuestFound<n>`, and the map's own
quest pins (`Main Quest Pins`, QuestMapMarker, which `extract-map.py` leaves out), put on the map
by the bench pins. `tools/gen-spots.js` writes `js/spots.js` TASKS: 22 things a wish asks for, 30
places where a wish is done, 31 objective pins (19 of the 20 objectives; After the Fall has none;
the Bellshrines', Old Hearts' and Melodies' pins are layers already). The save says each: a
pickup's flag, the item held (`held`; only when it lies in one spot: one Pollip Heart held marked
all six flowers, fixed 16 October), the wish granted, a Steel Sentinel spot seen (`steel`:
`SteelQuestSpots` keeps the three of six a game chose), an objective complete or a later step of
it (the author's 100% save left Pale Monarch incomplete, Act 3 opened through the Soul Snare).
Inscriptions (57 in 51 rooms) keep nothing in the save: left out. The 72 saves of the author's
folder still match. On 21 October the three Plasmium buds of Alchemist's Assistant joined them
(25 things): a bud (LifebloodPustule) names no item, the Needle Phial gives Plasmium from code,
so `extract-wishes.py` takes them by component (BUDS), only the ones there before
`BlueScientistSceneryPustulesGrown` (Crawl_03, Crawl_07, Crawl_09; the large ones that grow in
Act 3 after the wish only give Plasmium masks), each done by its persistentBroken bool, which the
author's saves set one by one (restoreData19: one extracted, one Plasmium held). Advanced
Alchemy's Plasmified Blood comes from infected worms, semi-persistent, so it stays off the Map.

**The people** (11 October). Set against mapgenie's 146 NPC marks, the Map had seven people. The
game's scenes give every person: an NpcDialogueTitle names them (its keys are the dump's
`<KEY>_SUPER/_MAIN/_SUB`, Flick «El arreglador»), and some talkers show their title from their
own FSM. `tools/extract-people.py` reads them all into kb/data/game/people.json (each one's spots,
one per scene, and every name their scripts and the tests switching them read) and cuts each
figure from its tk2d sprite into assets/map/people/ (the Old Statue's from the Unity sprites
that draw him, 24 October). `tools/gen-people.js` keeps those on the Map
under no other layer: 54 people in 140 spots (Lugoli, the Crawfather and the Father of the Flame
are bosses with no talker and drop out). What a save says of each is a hand table checked against
the scans: 25 have a met flag their own scripts read (others, such as MetBelltownDoctor, exist but
aren't read by Yarnaby's objects, so they're left out rather than guessed); the troupe's camp is
`CaravanTroupeLocation` (0 Bone_10, 1 Greymoor_08_caravan, 2 Coral_Judge_Arena, 3 Aqueduct_05),
Kratt is at Greymoor_24 until `CaravanLechReturnedToCaravan`, Vog at the Putrified Ducts' Bellway
until `MetTroupeHunterWild`, the Second Sentinel where `songChevalierActiveIn<Room>` says. Still
open: Sherma's `shermaPos`, `gillyLocation`, `GreenPrinceLocation`, Mister Mushroom's
`MushroomQuestFound1..7`, Ballow's diving bell, and Garmond, whose `garmondIn<Room>` flags stay
set after he moves on: every spot shows for them. The vendors: the game's ShopOwners are exactly
js/shop.js's nine; the Couriers (a SimpleQuestsShopOwner), the Moss Druid and Creige trade too.

**The area maps, and a sweep of the 100% save** (11 October). Albert missed the Weavenest Atla
Map. Of the 28 Has<Area>Map flags, Shakra sells 14 (js/shop.js); the other 14 are fake
collectables (`fakecollectables.bundle`, `isMap`, with the flag they set and their words,
`WEAVE_MAP_GET_MSG`), given by a pickup in the room (a map lying or on a sign: the Slab's, the
Underworks', Weavenest Atla's, the Abyss's, Verdania's, the Putrified Ducts', the Cogwork Core's)
or by the Citadel's map machines (an FSM: High Halls, Grand Gate, Whiteward, Whispering Vaults,
Memorium, two for the Choral Chambers, the Cradle's and a pickup at Ventrica's Terminus).
`tools/extract-pickups.py` now reads them (`maps`) and gen-spots marks each where it's had, a
bought one at Shakra's spot in its area (the one whose scripts set her SeenMapper flags; the
Mosslands' where she's first met, in the Marrow): 30 marks for 28 flags, a new Maps layer among
the Collectibles. Then the sweep: every playerData field and sceneData bool and int the author's
100% save has set, less what the site reads (330 of its 1,317 fields; 1,026 sceneData keys). Of
the 935 bools and 80 ints left, the pickups each with a bool of its own were the clear gap:
the rosary strings and necklaces and the shell shard bundles, Great Shards and Pristine Cores
lying in a room (`lying`, 31 and 16; the Flea Games' prizes left out), two more layers. What was
left, for Albert to choose: the levers and walls the save keeps in playerData rather than in
sceneData (about 30: bone01shortcutPlat, libraryRoofShortcut, explodeWallMosstown3…), the keys
lying (Simple Keys, the Slab's three, the Whiteward keys, the Sinner's Road cage key), the Cog
Heart pieces and their music boxes, lifts, 97 loose rosaries ("Geo Small/Med Persistent"),
13 small silk cocoons, and the 370 Remaskers and 12 Secret Masks that reveal hidden rooms.
Internal state (talks, cutscenes, prompts, NPC moves, breakables, ambient silkflies) stays out.

**The leftovers built, and the sweep over every save** (11 October, Albert's choice for all four).
Every check is now confirmed over the 72 saves of the author's folder (every user#.dat and restore
point: an early game, a mid game, Steel Soul, 100%), not one: at 0% only the first room's rosary
string is had (picked up at once), and each count grows along a game's restore points. In playerData, 37 levers, walls and gates (`PD_WAYS`), of which 21 are
already marked by their object's own bool: 16 new, the Bellhome's door among them, which now has a
check. Keys (8 marks): the Simple Keys, the Slab's three (fake collectables, HasSlabKey), the
Whiteward's two; the Sinner's Road key's and the Whiteward's pickups keep no bool in any save, so
they go by the flag the game sets (CollectedDustCageKey, collectedWardKey, collectedWardBossKey).
Key items (6): the Cogheart Pieces by their pickup (the music boxes are the puzzle that drops them),
the broken Silkshot, Farsight, the Materium. A later sweep added what the first one missed
(built from pickups lying only): the two keys an NPC gives (the Diving Bell Key, Ballow's, by
BallowGivenKey; the Bellhome Key, Pavo's, by BelltownGreeterHouseFullDlg or BelltownHouseUnlocked)
and the Crawbell (Room_CrowCourt_02), so 10 keys and 7 key items; no save of the author's has the
Crawbell picked up, so it is had by its pickup's bool, held, or CrawbellInstalled. In sceneData (`kept`): 101 loose rosaries, 18 small
silk cocoons (the large ones are the Silkeaters; Under_20 has a large one the completionist hasn't),
7 lifts by their bool (the int beside it is where the lift stands; the Whispering Vaults' keeps
only that, and Organ_01's bool no save sets), and the Remaskers and Secret Masks: 516 in 237 rooms,
one to ten a room, so one mark per room, had once all are uncovered, without the inverse ones, the
glow rims and the sound regions (225 rooms). Eva's other four rewards, by her Crest list
(Hunter_v2, _v3) and the Vesticrest flags, with the slots each needs (Eva.wiki, js/data.js
VESTICREST); the save's count (every Crest's open slots but the Hunter's) matches every flag in the
72 saves (37 at the author's 100%, the most there is). The wider sweep added nothing to build: the
fields only other saves set are talks, NPC moves, Steel Soul state, the flea pins bought
(hasPinFlea…), the Second Sentinel's spots and, in sceneData, more Remaskers, three "Rock Roller"
bools and two more lifts' ints. Eleven rosary and shard pickups are set in none of the saves
(present and false in all three games: Bone_East_01's sits under a "Demo Gate", Under_17's under
the Architect's final scene); they stay, unproven.

**Progress's 100% audited against every save** (13 October). The ten categories are the wiki's
`Completion (Silksong)` one by one (51 Tools with their three pairs, the Hunter Crest out, the
cloaks out), Act 3 holds exactly its 7 points (93% before it, now a test), and over the 72 saves
of the author's folder (and `user1.dat.bak1`) the site's figure equals the game's in all of them.
Each Progress row was read as the screen reads it, from the slot (`toSnapshot` → `gameOf`), not
from `game()`: every category's ticked rows add up to its count, the fleas to the game's own
counter (the FleasCollected Target: the 27 SavedFlea_ flags with Kratt, Vog and the Huge Flea),
no row is ticked in an Act before its own, and along each game's restore points no row goes from
done to not done but one: a Steel Soul restore point has Rune Rage and the First Sinner beaten,
and the next one hasn't (the game's own 45% → 55% agrees: the save, not the site). Over file://
with real saves, the figures and counts on screen match the saves in both languages at 1440 and
390, and the live link fed three later files in turn (55% → 95% → 100%) repaints Progress each
time with no reload and no stale row. Fixed on the way:
- **The flea caravan's rewards**: the Spool Fragment at 12 fleas and the Tool Pouch at 22, not the
  completionist's 14 and 20 (the Troupe Leader's Dialogue FSM, Greymoor_08_caravan and
  Coral_Judge_Arena, compares the FleasCollected Target's count against 12 and 22; the wiki agrees).
  And that Spool Fragment's place (15 October): not Greymoor, as the completionist files it, but
  the caravan's Blasted Steps camp, where Mooshka gives it the first time Hornet speaks to him there
  (Coral_Judge_Arena's FSM, "Award Spool Piece", which sets MetCaravanTroupeLeaderJudge: now its
  check, in place of CaravanTroupeLocation ≥ 2, the same on all 73 saves). The Progress row says
  the Blasted Steps, and the Map puts it on Mooshka there instead of at Fleatopia
  (`tools/completionist.js PIECE_FIX`; the wiki's Spool Fragment and Blasted Steps pages agree).
  And its three moves (24 October; js/acts.js LEGS, from Mooshka's Dialogue FSM at each stop and
  GameManager.TimePasses): 5 fleas to leave the Marrow (the wish The Lost Fleas ending), 12 with
  the Last Judge beaten, the Grand Gate seen open and a rest since he was met to leave Greymoor,
  22 with the empty Pale Lake seen (SeenFleatopiaEmpty, a trigger in aqueduct_05_pre) and a rest
  to leave the Blasted Steps. The road's row said 22 for all of them; it now gives the next move's
  fleas and what it still asks (savefile's caravanFlags). Over the 88 saves, no stop is reached
  without its leg's conditions, and the site's flea count equals the game's Fleas Saved.
- **Nineteen things of the 100% had no area** (Voltvessels, Flintslate, Swift Step, Clawline,
  Silkspear, three Spool Fragments…): the completionist files them as the area alone ("Deep Docks"),
  which the generator only read with a colon after it. Only the Everbloom has none now (a wish's).
- **How to get it** follows your Act: a way the wiki tags with one (Pebb's and Mort's wares at
  Grindle's in Act 3, the Curveclaw and the Fractured Mask by the Mottled Skarr's corpse, the
  Magnetite Dice by Lumble's) replaces the earlier ones once the game is there
  (`completion.js wayOf`). A shop now says what it still waits on: the wish to do first (Frey's
  Multibinder and Spool Fragment after My Missing Courier, Jubilana's after The Lost Merchant)
  and the ability (Grindle's Snitch Pick, the Clawline; the Architect's Sawtooth Circlet, the
  Drifter's Cloak). The Map's cards say the same.
Checked and left: Kratt counts by CaravanLechReturnedToCaravan where the game counts
CaravanLechSaved, but both turn true at once in every save; the "what the missing purchases cost"
line under the heading went with the design rounds (e80f0c0), and the guide no longer mentions it.

**The road to Act 3, audited** (13 October). The rules (`js/quests.js`) were extracted again from
the installed game: unchanged. Then each step against the game's FSMs, the wiki (Acts, Silk and
Soul, the four pieces, Bellhome Key, Flea Caravan, Endings) and the popular guides (PCGamesN,
Dexerto, Nintendo Life, allthings.how, gameshorizon; no Game8 or IGN page came up):
- **The offer was ticked when only offered.** The Caretaker's FSM (Enclave Caretaker, Dialogue)
  sets CaretakerOfferedSnareQuest as he offers, before the answer: turned down, the wish isn't
  taken and his family's souls aren't given. The step is now the wish accepted: Soul Snare begun,
  which completes Soul Snare Pre (a step begun completes the one before it in every one of the
  72 saves); offered and turned down says to talk to him again.
- **Your game and Progress counted the step apart** (12 of 15 against 28 of 31): Your game now
  counts as Progress's card (`App.roadNow`).
- **What makes each row actionable**, all from the game: each quest's `location` line («Creige of
  the Halfway Home», `tools/extract-quests.py` → CHAIN `loc`), a pin to the Wishwall or the giver
  on the Map, the area it's taken in when the pane has none (Trail's End, Roach Guts). The caravan
  says its stop and the fleas: Mooshka's FSM at the Blasted Steps moves on with 22 Fleas Saved and
  SeenFleatopiaEmpty (the empty Pale Lake); its stop there is the Last Judge's arena, so the Phantom's
  way still needs the Judge. The pieces: the Chapel Maid's and the Bell Hermit's souls only once
  accepted, the Seeker's Soul past Groal, the Snare Setter behind the Faydown Cloak, each with its
  Map pin. What posts the late required wishes (Shakra's 14 maps, counted, for Trail's End; Sherma
  and the Whiteward; Songclave grown by 3 more of its wishes; the Needle and a relic for
  Restoration of Bellhart; the Cogwork Dancers or the Clawline for Bellhart's Glory, and entering
  Songclave too: see the second audit, 16 October), each checked against the saves. Pinmaster's Oil counts with Plinney's second Needle upgrade, wish or not (the
  Steel Soul game has it complete and never accepted). The last step says the Needolin, not a Bind;
  in Act 3, the Act 2 endings never seen are closed in that game.
- **The guides, where they're wrong:** "every wish" (it's 10 required and 17 of 25 points);
  "20" or "25 fleas" (22 at the last stop, and the Pale Lake seen); "fix the Second Sentinel"
  (its wishes are optional points); "the Bellhome after buying Shakra's maps" (that's Trail's End;
  the key is Bellhart's Glory and 2 of Pavo's four). None names the Faydown Cloak or Lace in the
  Cradle, which the game requires. Where they're right and the site was silent: the Chapel Maid
  and the Bell Hermit give their souls only once the wish is taken.
- `npm run check-pack` now prints the step each save is on and fails if a later save of a game
  undoes a step of either road: none of the 72 does; every Act 3 save meets the road, no earlier
  one shows it done.

**The road's last data gaps** (13 October, the same day).
- **What each wish asks to be brought.** `tools/extract-quests.py` now loads
  `questsystem/proxies.bundle` and `collectables/fakecollectables.bundle`, the counters a quest's
  targets name: the Rosary Quest Target and Shard Quest Target (currencyType 0 and 1) carry each
  donation's Count. CHAIN `asks`: the four required donations are 250 (Restoration of Bellhart),
  400 (Bellhart's Glory), 300 and 500 (Building Up and Strengthening Songclave): 1,450 rosaries,
  as the audit had it. Flick's three ask 200, 300 and 440 shell shards (the first two required);
  Bugs of Pharloom 100 Journal entries seen; the rest, their things in number (25 Ragpelts, 12
  Fine Pins, 16 Choir Cloaks, the Huntress's 15/35/10 organs, the Gourmand's five dishes…). A
  delivery's thing is one, carried: its Count isn't a number to bring (the Swag's 5 are the hits
  it takes, the wiki says; the Rasher's 1 isn't its 8 segments), so a delivery wish says nothing
  more. The fleas', races', Sentinel spots' and Journal kills' counters aren't brought: not in
  asks. Progress's wish rows and «What's next» say it after who asks («Pabo de Campanilla · pide
  250 rosarios»).
- **Bugs of Pharloom's line.** Its asset leaves `location` empty, but the text has its title's own
  `QUEST_JOURNAL_LOC`, «Nuu en Hogar a medio camino» / "Nuu at the Halfway Home", and Nuu's FSM in
  Halfway_01 is the one that offers it: a wish with no location now takes its title's `_LOC`
  when the text has one (it changes only that one and two later stages that already inherited
  the same line).
- **The Bell Hermit's soul.** Bellhart's Bellway is in Belltown_basement (the station at x≈21-28).
  Its right side is a hidden area, a Remasker with a PersistentBoolItem at x≈78 (the Map's masked
  extra there), and past it the drop bot1 (x 81) leads into Belltown_basement_03, the bell shaft,
  where the Hermit sits (x≈95, below and left of where you land, at top1 x 136). The room holds no
  breakable wall (its Breakables are bell piles, sacks and lamps; the shaft's One Way Walls are
  below him): the guides' "breakable wall" is a wall you walk through. The wiki's Bell Hermit page
  says the same ("a hidden wall to the right, then descending… at the far left edge"). The
  piece's row says so.
- **The live link, for real.** Over file://, headless Chrome with a Windows user agent (so
  `canLive()` holds) and a stand-in for the picker whose handle reads the file last fed to it
  through a real file input (IndexedDB can't clone a fake handle, so the harness hands it back on
  `links.get`): a save imported with real clicks and "follow" on, then the file swapped under the
  watcher, Restore_Points1's Act 2 early (31%) → Act 2 late (61%) → Act 3 (69%), each unwrapped
  to the user.dat it holds. Progress repainted each time with no reload (step 1 with 22 things
  left → 3 → the endings), and Your game's line too (9 of 31 → 28 of 31 → gone in Act 3).
- **The live link's pause** (1 December 2026, Albert's live-sync review). Chrome takes the read
  permission back after 5 minutes with the page in the background, when the site's last tab closes,
  and after 16 h at most; the next request on a kept handle offers «Permitir en todas las visitas»
  ("Allow on every visit", its es label; es-419 «Permitir en cada visita»), which then lasts. Footworn
  showed linked players coming back and re-importing before any sync (83 of 102, median 19 s after
  load) instead of pressing the paused notice's Resume. So the notice names that option, Import on
  the paused profile asks for the permission from its click (refused: the import as before), and the
  watcher re-queries on coming back to the tab and goes on when it's granted. Checked over file:// in
  headless Chrome (1440 and 390, es and en) with a stand-in handle whose permission the harness sets:
  the notice's text, Import refused then allowed, focus and visibilitychange resuming with no ask. The
  real Chrome prompt and its revocation can't be shown headless: those rest on Chrome's own posts.
- Fixed on the way: Trail's End's line printed «({n} de {of})» raw (the count comes after it).

**Progress's leftovers** (13 October, design/03-redesign.md step 5). The endings: CompletedEndings
is per game and set as each ending is seen (the restore points show it: Weaver Queen between the
melody lift and the Faydown Cloak, Twisted Child with the Witch Crest), so an Act 2 ending missing
in an Act 3 game is closed for good, and the ring counts the ones still within reach: the Steel
Soul game at 100% (user3.dat: Weaver Queen, Snared Silk, Sister of the Void) is 3 of 3, not 3 of
4. A way the wiki calls `found` had no words, so those rows looked like missing data; they say
they're found in the area. Free mode with marks was run for the first time: marking from Progress
works (the boxes, the counts and the 100% follow), but its top said «no save, the guide»; it now
says what it counts. Its 40% with four Tools marked is the Inventory's ladders, which Free mode
starts at the top («Everything maxed»): the same on the Inventory, so left as it is.

**Free mode's start** (13 October, design/03-redesign.md step 4). Free mode is now a New Game marked by
hand: the ladders and the Hunter's evolution are its marks (in `pharloom.progress`, as a save keeps
them), so Progress counts what's marked (0% to start; the Act 2 save's marks read 15%, not 40%). The
Crest screen's build is apart and tries with everything, or with «What I have». An older visit's marks
are moved once (`saves.migrateFree`, with unit tests): a level moved by hand stays, one still at the top
goes to a New Game's. `check-pack` still matches all 72 saves: a save never goes through it.

**The map's marks where the game places them** (13 October). Albert had been moving many marks by hand
in the admin mode (139 fixes). `GameMap.GetMapPosition` (Assembly-CSharp, read again with dnfile and
dncil) is how the game puts Hornet's compass and her cocoon on its map: a point of a scene goes x / width
across a box and y / height up it, the scene's size its tilemap's (the root object tagged TileMap). The
box is the piece's BoundsSprite (its fullSprite when it starts Rough, else its own sprite), its whole
rectangle by the piece's scale, centred on the area's place plus the piece's. Every map sprite has its
pivot in the middle, nothing is scaled above the pieces and none is flipped, so that box was already the
drawing's canvas that ROOMS kept, to within 0.75 px of rounding; the scenes' own walls (their tilemap
colliders) placed so trace the drawings. ROOMS is now that box to a tenth of a pixel
(`tools/extract-map.py bounds_box`) and `js/rooms.js mapPoint` the rule, for the generators and for the
cocoon, which now sits where the game draws it (the save's HeroDeathScenePos and HeroDeathSceneSize,
kept in a slot as `cocoonAt`). The 51 benches against the game's own bench pins: median 2.86 → 2.84 px,
mean 4.33 → 4.30, worst 36 (Belltown; the pins are set by hand, about 3 px above the bench, Bonetown's
25 px off). So the fixes weren't the box's: they spread crowded rooms, pulled marks out of parts of a
room the map doesn't draw, and gave a place to what had none. Albert dropped them all
(`js/map-fixes.js` is empty, its admin mode as before), and what had no object of its own now goes where
whoever stands for it is (`tools/gen-spots.js`, from `tools/extract-pickups.py`'s new battles, records,
fleas and locks and people.json): Shakra and the vendors where they stand and their stock with them,
a wish's reward at its Wishwall or giver (from 21 October, with whoever hands it over: below), a boss where the game has it in its arena, a gauntlet at the
middle of its waves, a lost flea in its cage, a key's door at its lock. Of the 71 fixed marks that had no
point of their own, 62 have one now, a median 6.7 px from where Albert had put them by hand (32.8 at
the room's middle). Of the Map's 2,170 marks (Free mode), 260 still sit at their room's middle: 232 in a
room the map doesn't draw (an interior, a bench's room, a memory: the game places nothing of them on its
map either; from 21 October an interior's are at its door: below), and 28 with nothing to go by: five bosses the game spawns at run time or parks at the
scene's origin (the Last Judge, Tormented Trobbio, the Cogwork Dancers, the Forebrothers, Weavenest
Atla's Moss Mothers) and two whose fight is in an arena off the map (Lost Lace, the Far Fields
Beastfly), the Sinner's Road gauntlet (no BattleScene), Fleatopia's Tool Pouch and Mr Mushroom wish
(nobody of theirs in the room), twelve extras whose object is parked off its room, and six people's
spots that walk in from off-screen. The map's own wish and objective pins now name the scene of the part
they fall in (five did a part: Abyss_09_top, Dust_11_left…), so a hair's change in a box doesn't move them
to another. Visually checked in headless Chrome over file:// at 1440 and 390,
in Free mode and with a 55% save; `check-pack` still matches all 72 saves.

**Each step of the road in the game's own words, and on the Map** (13 October, design/03-redesign.md
step 5). `tools/extract-quests.py` now keeps each quest's three descriptions from its asset
(FullQuestBase `inventoryDescription`, `inventoryCompletableDescription`, `wallDescription`: CHAIN
`desc`, `ready`, `wall`, their paragraphs a line each), which is how the game itself picks the key:
the Grand Gate's `MQ_BELLSHRINES_DESC` while Bellshrines are left and `_DESC_READY` once rung, Silk
and Soul's `Q_SOUL_SNARE_DESC` and then `_DESC_GOT`, a wish's Wishwall text until it's taken. The save
says which are taken (QuestCompletionData `IsAccepted`, `game().taken`). Every quest has a `desc`.
Progress shows it under the step's heading, from the thread and the later medallions, and under each
row that has words in the game (a wish as it stands, the Caretaker's directions to each snare piece,
`CARETAKER_SNARE_REPEAT_*`, the Inventory's lines for the Faydown Cloak and the Bellhome Key, Lace's
objective `MQ_CITADEL_ASCENT_DESC_*` by its stage). With no objective for the Last Judge, her Journal
line speaks; unlocking Silk and Soul and the Flea Caravan have no game text and get none. A step's
«See the n on the map» is a new Map focus (`App.mapFocus`, the sibling's): only those marks, fitted,
‹ i of n › nearest the bench first. The objectives' pins are found by their quest (`js/spots.js` TASKS
'goal'), not by index; Lace's row and the key's (Pavo, `js/people.js`) have their pins now, as the
Bellshrines' rows do. Found on the way: the snare's fourth step read «… en {clave}». No new
`track()` events. Checked in headless Chrome over file:// at 1440 and 390, es and en, over five real
saves (Act 1 at 7% and 10% by the Phantom, Act 2 at 15%, 42% and 61%), the later steps simulated
from them, Act 3 at 100% and Free mode.

**The Map's Act filter, removed** (14 October 2026). Checked over the 72 saves: of the 1,831 marks
it filtered, 469 carry a real Act (all borne out by the saves but the Summoned Saviour's, the
completionist's Act 3 for a Steel Soul fight beaten in Act 2, now 2 in `tools/gen-spots.js`), 875
had a placeholder 0 that showed as Act 1 (the walls, caches and the ways open, some in the Abyss)
and 487 none, shown under every Act; and an Act showed only what first appears in it, hiding what's
still to get from the Acts before. The game sorts nothing by Act. Albert's choice: gone; a mark's
card and title still say its Act, and Progress keeps its own. (Back on 24 October, up to an Act and
with every mark given one: «The Map's Act filter, back», below.)

**The Map with every mark shown** (14 October). Albert found the site slow once the Map showed
everything. Measured in headless Chrome over file:// (ANGLE-GL on the GPU; 1440 px, and 390 px at
three device pixels a CSS pixel with the CPU four times slower, as a phone), with five saves and Free
mode: «Whole map» (the faint layer) costs nothing per frame, the composed map being one image
either way; «Show all» is what weighs: 2,600 to 2,800 marks in an early save or Free mode (1,385
at 100%), 18,000 nodes, a pan of the whole map at 40 to 55 ms of main thread a frame, a zoom step
at 40, every legend switch 250 ms (a second on the phone). The causes, and what changed in
`js/app-map.js`: every mark read its transform from a `--k` the SVG passed down, so each zoom step
restyled every node of every mark (now the transform is written on each mark, only when it
changes, and `spread()` lists the marks once per map with a numeric grid); close up, every mark of
every layer was laid out and painted though most were far out of the view (now those beyond a
quarter of the view past an edge leave the layout, from 1.5 times closer); the map was drawn at
its finest at every frame, the browser making its mipmaps again each time (now plain bilinear
while the view moves, and as before once it's been still for 150 ms); every switch drew every
screen again (now the legend's draw the Map only, `App.renderOnly`); and the grab cursor, changed
at each drag's start and end, was passed down to every mark. In an early save with every mark
shown, on the desktop a zoom step went from 50 to 30 ms and a close-up pan from 42 to 20 ms a
frame, the renderer's memory after zooming from 1,090 to 640 MB, «Only the 100%» from 78 to 49 ms;
on the phone a zoom step from 212 to 103 ms. At rest the Map is the same: of 48 screenshots set
against `dev`'s (three saves, two widths, default and every layer, the whole map, zoomed in, after a
drag and back out), 43 are the same to the pixel and none differs by more than one level, on at
most 31 pixels. Left for later (step B): panning the whole map with every mark
shown still repaints them all at every frame (about 15 to 20 frames a second on a desktop, 6 on
the phone); moving the drawn view with a transform while the drag lasts, and leaving the caches and
walls out of the page until close up, would take it to 60, at the cost of a margin drawn past the
view's edges (a design question).

**Hornet on the ground** (14 October). Albert saw Hornet sitting in mid-air at Bone Bottom's bench
and in the rock at one of Mount Fay's. The Map and Your game's area map put her feet on the game's
bench pin, and the game sets its pins by hand: a median 2.8 px above the bench, Bone Bottom's 24 px
up, Belltown's 36, Peak_02's 7 px down. Where she is now comes from where the game wakes her: the
respawn marker the save names (`respawnScene`, `respawnMarkerName`, kept as `marker` by
`savefile.game()`), a bench's RestBench or a room's Death Respawn Marker. `tools/extract-pickups.py`
keeps every RespawnMarker of every scene (`respawns`: 166 in 143 scenes) with the ground her feet
go on: a bench's own foot, the bottom of its RestBench's trigger box, which sits within a third of a
unit of the scene's terrain under every bench (the Terrain layer's colliders, read for the check;
a unit above it on the four Choral Chambers benches, which stand on their fountain); under a death
marker, the top of the terrain straight below (a Death Respawn Marker sits 0.4 to 4 units up, a
median of 1.9; the Flea Caravan's additive scenes on their host's). `tools/gen-spots.js` places them as the game
places a point (SEATS, 125 in 106 rooms) and stops unless the bench pins fall by them (median 3.9
px); `js/rooms.js restPoint` puts her there, sitting or standing, and the Map, the area map and her
walk between benches use it. The sprite's anchor was already her feet (row 116 of her cell, the
bottom of the game's Sit frame). A room the map draws as a point (an interior: the Pilgrim's Rest,
the Cogwork Core's bench) has her at that point or on the game's pin, as before. Left as it was: a
death marker in an interior the map doesn't have (Belltown_Room_doctor: its room's middle) and
Tut_05, which has no room (no Hornet). Checked over every bench (the 90 RestBench scenes, each set
in an Act 2 and an Act 3 save) and the author's 71 user and restore-point files, the Map zoomed onto
her and the area map, in headless Chrome over file:// (1440 and 390, es and en, no console errors);
`check-pack` still matches all 72.
Then the benches' marks (Albert: «the position of the benches is still the same… the bench's pin
should be on the ground»): Bellhart's floated over the floor she sat on, Mount Fay's (Peak_02) sat
below its room, in the black. `js/rooms.js benchSeat` gives a bench pin the foot of its RestBench
(SEATS: in its scene or the room it's a part of, the nearest where a room has two or three), and the
Map and Your game's area map draw the mark there, its disc's bottom on the floor (lifted by its
radius and half its rim, in pins, so at any zoom; js/app-map.js layout, REST): 66 of the 84 bench
pins; the other 18 (interiors, rooms drawn as a point, Act 3's destroyed Ventrica hub, the diving
bell) keep the game's pin. Hornet sits on the same point, drawn over her bench's mark, as when both
were on the pin. Checked against every bench mark close up, before and after, in headless Chrome.

**Parts of a room the game hasn't mapped** (14 October 2026). Albert saw parts of his 100% game
(a corner of Bellhart) in colour with «Whole map» and gone without it: eleven pieces, each a part
of a room whose other parts are mapped. The game's code (Assembly-CSharp, read with dnfile and
dncil; `tools/extract-map.py`'s header) maps a part only by its own name in `scenesMapped`, which a
trigger inside the part (a MapSceneRegion) writes into `scenesVisited` when Hornet enters it, for
the next map update to move. Every scene was read for those triggers (333): ten of the eleven sit
in a secret part, behind a breakable or twig wall or under a mask the game lifts, and over the 72
saves each part is there exactly when its way was opened and walked (Coral_37's two parts in the
19 saves whose mask is lifted, Mosstown_03_top in the 16 whose twig wall is broken; the other
seven in none: Greymoor_02's breakable wall and the tunnel through Greymoor_17 to Dust_11's bottom,
Bone_East_14's blast wall, Shadow_18's and Bellhart's masks never lifted, Bellhart's around a door
to Belltown_Room_Fisher, a scene the game doesn't have; Under_14's and Dust_Chef's lifted but
their far end never reached). The eleventh, Coral_19_base, is never mapped: its trigger writes
Coral_19_Base (in `scenesVisited` in 45 saves, in `scenesMapped` in none), and the game looks a
name up as written. So without
«Whole map» the Map draws what the game draws; with it, a room goes whole in colour once any part
is, secret parts too. A test pins the rule. Keeping secret parts faint was weighed and dropped: the
game's files don't tell a secret part from one not walked into yet. The 673 masks over hidden areas
(Remasker, Unmasker) cover 8 of the 11 parts' triggers but also 119 ordinary ones (interiors the
game hides from outside), and a breakable wall leaves no mark on the map; and keeping every part not
mapped faint brought back the change of tone in about 34 rooms of a 56% save. The rule stayed, for
a few hours.

**Colour only where the game draws** (the same day, 14 October 2026). On a new game (user4, 5%)
Albert saw in colour a part of the Marrow he hadn't been in: Bone_16_top, an ordinary part of
Bone_16 (mapped in 48 of the 73 saves), drawn because Bone_16 and Bone_16_right were. Over the 73
saves the rule coloured what the game doesn't draw in 52 of them, a median of 34 parts in 32 rooms
(up to 56 in 49, a 55% save), 114 parts in all, only 8 of them never mapped in any save; and in 11
saves it coloured a room across into an area whose map isn't bought (Peak_01 in Mount Fay beside
its parts in the Slab, Coral_35_top_break_base). The 100% saves PR #88 looked at hid the scale.
Albert's choice: in colour only what the game draws whole, piece by piece, as with «Whole map»
off, and everything else in the one faint layer, a room's parts not mapped too. Of the looks drawn
for those parts (faint as the rest, a stronger faint, the outline only, a soft edge at the cut) he
took faint as the rest: the game's straight cut shows as a change of tone, and nothing new is
drawn. `js/rooms.js mapView` lost the rule; the test pins that, with the whole map, colour is
exactly what the game draws, and over the 73 saves no piece is in colour that the game doesn't draw.

**The pane «Tareas»'s own pictures** (14 October 2026, design/03-redesign.md step 5). Albert asked
whether the Tasks could have pictures, if the game has them. It does, for all 74: each QuestType of
`questsystem/types.bundle` has a small `icon` (QI_Wayfarer, QI_Hunt…, in `inventory.spriteatlas`;
the Witness's QI_herald in types.bundle itself), the one the pane draws by each wish, besides the
large emblem the Wishwalls show; and each MainQuest of `mainquests.bundle` its own `typeIcon`
(QI_Main_*: the Citadel's for five objectives, the Black Thread's for eight, the Bellshrines' and
the Snare's, each melody and Old Heart its own; two of them live in mainquests.bundle). The two Soul
Snare wishes the site files apart are Wayfarer ones in the game. Rewards were looked at too
(`rewardItem`, `rewardIcon`): only 28 of the 74 name one, the rest give theirs through the NPC's
script, so they weren't used. `tools/extract-wish-icons.py` writes them into `assets/icons/tasks/`
(37 lossless WebP, at most 64 px), and Progress's Tasks, now a tab of its own, draws them. The main
objectives have no emblem of their group: every MainQuest's `typeLargeIcon` is empty, and the pane
draws them on top with no heading, then only a filigree (`completed_quests_spacer`, its «Current
Heading») before the wishes; the script writes it too (`tasks/spacer.webp`; design/80, E).

**Every mark where it stands in its room, the rest of the audit** (16 October 2026, Albert's four
choices). After the bosses, Crests and pieces (the 15th), the people, wishes, vendors and extras,
set against mapgenie's whole map (fitted by the 103 bench, Bellway and Ventrica pins, a median 2.1 px
apart), the map's drawing and the scenes themselves. Four rules were behind what was wrong:
- The extractors composed an object's place without its parents' turn (`world()` in
  `extract-pickups.py`, `extract-people.py`, `extract-wishes.py`; only the terrain counted it). Most
  scenes keep their Act 3 variants under a "Black Thread States Thread Only Variant" turned 14 to
  62 degrees, its children turned back, so what lies under it landed under the floor or above the
  room: Shakra on guard in Greymoor_08 (clamped to the box's edge, in the black), Garmond in
  Greymoor_07, Bone_East_02 and Bone_East_05, Sherma, a pilgrim and Pilby at the Pilgrim's Rest (at
  its middle), two of Bellhart's pilgrims, Ant_04's two shard caches, Mosstown_02's silk walls,
  twenty-odd Remaskers, three Void Masses and 21 Journal marks. `tools/scene_place.py` composes
  scale, turn and place for all three; each moved mark now falls where mapgenie has it.
- `tools/gen-people.js` placed a point its own way: an interior's coordinates in its door room's
  box (the Bellway Pilgrim at Bone Bottom's far west), no clamp to the edge. `tools/map-point.js` is
  now the one rule of both generators.
- Pondcatcher Reed walks from Bellhart through Belltown_07 to Shellwood (a CrossSceneWalker on a
  HermiteSplinePath), parked under the scenes until then: each spot is now where her path ends on
  the ground (Bellhart's pond).
- The wish nobody offers in person (Fleatopia's Passing of the Age) sat at Aqueduct_05's middle,
  in the black: `extract-wishes.py` now keeps what offers each wish (`offers`), and it's at the Mr
  Mushroom Tablet.
The generators stop on a new person off their scene in a room the map draws (none is), and on a new
extra parked so (six are: two walls above their tilemaps, a lever, a lock, planks and a Remasker past
an edge, each read). Everything else held: Shakra's 17 spots and the shops within 9.5 px of mapgenie,
the Wishwalls, the wish items and places, the game's own objective pins. test/positions.test.js.
Then the Void Masses (Albert saw some slightly off): 12 of the 46 were 10 to 28 px from mapgenie's
pins, in every direction, and mapgenie files some under another room (Song_18 for Song_27,
Bone_East_04b for Bone_East_03). Read in the scenes, every mass's sprites (its Core and Threads)
lie within two units of the core object the Map uses, and the rooms' other marks sit on mapgenie's
within a few pixels: the game's points stay (Albert's choice). The one kept by a flag, Dust_11's
pair in the silk farm's Act 3 arena, now sits at the middle of its two cores (pickups.json battles
keep the Void Masses an arena's waves hold), not at Styx. test/void-mass.test.js.

**The save checks' four leftovers** (16 October 2026, design/03-redesign.md step 6, Albert's A in
all four on design/89-map-leftovers). Read in the game's scenes and over the 77 files of the author's saves:
Slab_16's jail gate, filed as a key door, is a gate struck open from above after the Cloakless
fight (its FSM sets `slab_cloak_gate_reopened`), and the room has none once the Broodmother's hunt
is taken (open in 37 saves); Library_02's Heavy Rosary Necklace is the Acolytes' arena's drop
(its activeAfterBattle), so that gauntlet has a reward where the wiki says none and the necklace's
card names it; Bone_12's two cell doors are breakable walls with no key, and Grindle's goes with
his cell, unbroken, once Shellwood or Far Fields is reached or Widow beaten (broken in 32 saves,
gone in 38, crossed «Ya no está»); Coral_41's three chained crust walls stay three marks, each
break setting that wall's own bool. `check-pack` still matches all 77.

**The Map's requirements, the data** (31 October 2026, Albert's design: every mark's card says
what the player still needs before its thing, each requirement a chip that is a button to the mark
where it's had; with a save only the missing ones, Free mode all). `js/requires.js` is generated
(`tools/gen-requires.js`, last in `npm run data`): 20 areas, 561 marks and 57 wishes with
requirements, 269 save checks; `js/savefile.js` game() keeps the checks met (`needs`, `needsRead`).
Its sources and what was left out are in §4.10. Read over the 94 files of the author's saves: what
a game still misses (of the 870 mark requirements) falls as it goes on: all at 0%, about 560 at 15%,
330 to 360 at 60%, 22 to 44 at 100% (optional deliveries, Steel Soul's wish, an unbought Bellhome
piece); `check-pack` still matches all 94.
Found on the way: Songclave's giver mark was named «Doncella de la Capilla» (people.json files the
«Enclave Caretaker» object under the Chapel Maid's title); the wish it offers names the Caretaker,
and so does the mark now (tools/gen-spots.js GIVER_NAME). The card that shows them is the next step
(design/119), then the wiring.

**The update rehearsed** (30 November 2026, before Sea of Sorrow on 11 December: Albert's call, with
the traffic tripled since the date was set). §8 asked for "a re-fetch, not a rewrite"; now it's one
command, `npm run refresh` (`tools/refresh.js`; the order and why in `kb/README.md`, "After a game
patch"): the text dump, the wiki, the completionist, the 23 extractors that read the game, the art,
the marks' sizes, `npm run data` and the pages. Run whole on 1.0.30000 with the game installed: 58
minutes (the scenes 16, the combat scans 10, the Journal's rooms 7.5, the art 6.5, the people 6),
and what came out against what's committed:
- **Identical**: every `js/` file, `kb/data/game/` but two, the map's sheets, every picture but the
  eleven below, the pages.
- **`wanted.json` and `pickups.json`** were behind: #150 (18 October) gave the Volatile Flintbeetles'
  Memory Locket its Bone_10 pickup as a check, and the scenes weren't read again after it. Now
  pickups.json places «Collectable Item Pickup Locket»; nothing else moves. The run now catches this
  itself: it says so when `npm run data` changes wanted.json after the scenes were read.
- **`js/shop.js` lost a join, fixed**: the same #150 made that Locket's check `any(the wish, the
  pickup)`, and `tools/extract-shops.py` joined a wish's reward to a piece by an equal check only, so
  run again it gave «Rock Rollers» a thing instead of piece 44, and the Map lost the Locket's mark at
  the Wishwall. It takes a check inside an `any` now (as gen-spots' `takes`); shop.js is as committed.
- **Eleven WebP pictures** (eight people's heads, two task icons, the rosary bead) came out a few
  levels apart (at most 17 of 255, a handful of pixels), from another Pillow and libwebp (13.0.0
  here): the encoder, not the data. Left as committed.
- **The wiki, fetched again** (`wiki`, 266 of 670 pages changed since October): it already carries
  Sea of Sorrow's pre-release pages (Pharloom Bay, the Bay Hermit Crab, Dustpillo with `dlc = sea of
  sorrow` and every field TBD). `tools/gen-data.js` broke on Dustpillo (no `{{Localisation}}`); it
  leaves out such a Tool now, said, until the game's text has its name. Then `tools/gen-journal.js`
  stops on Lace's kills, written "2 / 1" where they were "1/2" (spaces, and the order swapped): a
  wiki edit to read and decide on, left for the release week. The fetched wiki wasn't kept.
- **The wiki's pictures** (`wiki-art`) can't be fetched: 403 on `Special:FilePath`, as on 24
  October. The step is optional: the run goes on with the pictures there.
- **The text's plan B**: the translator hasn't a commit since May. `tools/extract-text.py` makes the
  dump from the game's own TextAssets (resources.assets, 405 sheets, the saves' AES key) and
  reproduces the pinned `all_text.json` byte for byte; `npm run refresh -- --text=game` uses it, and
  the run stops while the game's patch isn't the pin's (`tools/game-text.js` PATCH).
- **A save from the next patch**: `test/future-save.test.js` makes each of the author's saves into
  one (a higher version, unknown fields, new scenes visited and mapped, new sceneData rooms, a new
  Tool, Crest, wish, relic and Journal entry, Hornet resting at a new bench in a new Crest, the
  cocoon in a new room) and runs it through the import, the 100%, the Acts, the Map's view and pins,
  "Since last time" and the build: nothing thrown, and the 100%, the things had and the Journal as
  before. The screens, driven in headless Chrome with three such saves, show no console errors.
  Seen there: wearing an unknown Crest, Your game draws the Hunter's (the build has no Crest), and
  resting at an unknown bench, no area name and the default bench; harmless until the refresh.

**Sea of Sorrow, phase 1** (12 December 2026, patch 1.1.33339, out on the 11th; Albert's plan: the
completion past 100% and the refresh first, then all the expansion's content, spoilers allowed).
`npm run refresh -- --text=game` runs whole on 1.1.33339; what it took:
- **The completion goes to 107%**, the game's own count (PlayerData.CountGameCompletion): five
  Tools (Trextant, Salt Satchel, Deep Pearl, Linecaster, Saltpillo), the Seafarer Crest and its
  evolution (`upgradedSeafarerCrest`), each in its category (design/03-redesign.md, step 1g: Tools
  56, Crests 8, one scale to 107). `tools/extract-tools.py` reads the game's Tools and Crests
  (`kb/data/game/tools.json`), so a Tool the wiki has no page for yet comes from the game.
  `check-pack` matches the game in all 93 saves, the six from 1.1 among them (100 to 106%).
- **The game marks the expansion itself**: its text is in a sheet of its own, `Bay` (each
  language's 37th). A Tool, a Crest or a wish whose name is there is Sea of Sorrow's
  (`expansion` in js/data.js and js/quests.js CHAIN), and the generators leave what they can't
  place yet for phase 2, said in their output: the wishes' givers and requirements, the Bay's
  shop (Squill's, `extract-shops.py` LATER), the Journal's 28 new entries (their rooms and damage
  are read, not written), the Tools' ways and rooms.
- **The open sea wasn't drawn yet** (it is since phase 2, below): the game's map has six new
  areas. Pharloom Bay joins the rest (east of Bilewater) and is drawn; five (Undersea, BlueIsland,
  Bay_Fort, Galleon, Kelp_Forest) lie over one another east of it, each shown by its own map
  (`HasBaySeaMap`…), their rooms a level deeper. `tools/extract-map.py` left them out. The Bay joins
  Bilewater (Shadow_23) to the Aqueduct (Aqueduct_05), round the Grand Gate: gen-spots' Act 1 flood
  doesn't go through bay_* rooms until what opens them is read.
- **The base game moved too**: the High Halls' area (`Hang`) is inside Cog on the map now
  (`extract-map.py` reads a zone inside another as its own area, as before); nine of the
  expansion's wishes count toward Act 3's 17 points (25 → 33.5); Frey's gramophone also asks for
  the Vaultkeeper's melody; a fifth Simple Key door (Bay_Fort_08); a «Wall Slam Damager» on four
  enemies. The wiki renamed two gauntlets ("Sinner's Road 1" and "Whiteward 1" lost their number:
  `gen-gauntlets.js` KEPT keeps their ids), took the {{damage}} off three enemy pages, and the
  Witch's Needle Strike reads 6/9/12/15 (was 7/10/14/17).
- **Hand keys by index** (`extra:N`, `pin:N` in tools/gen-requires.js HAND) didn't follow a list
  that shifts, as js/map-fixes.js does: 128 were rekeyed by hand with follow-fixes' pairing. **Done**
  (fix/requires-follow-lists): `tools/follow-fixes.js run()` now rekeys `js/map-fixes.js` and
  `tools/gen-requires.js` in one pass with the same pairing, tiers and stop rules, rewriting only the
  key literals in the source's strings (`tools/js-lex.js`, no parser) and its `EXTRAS[N]` cites in
  comments; a key whose mark vanished stops both files, naming file, line and key.

**The Journal's new entries** (phase 2, feat/bay-journal, 12-Dec-2026). 28, read from the game
(`tools/extract-journal.py` → `kb/data/game/journal.json`), since the wiki's table had none: their
order (200 to 231, so later numbers moved), kills, texts, portraits and enemies. **All 28 are
required**, and nothing in the game tests for the expansion (`PlayerData.JournalIsCompleted`,
Nuu's FSMs): 1.1 asks 258 (259 in Steel Soul) for the Memento and True Hunter, where 1.0 asked 230
(231); who had it keeps it. So the count goes by the save's version (`js/completion.js` `inBook`):
a 1.0 save has the Journal of 1.0. In the author's six 1.1 saves, 230 to 248 of 258. Health and
modifiers for 26 (the Saltspores and the Flinnskipper have none to kill), checked by reading the
base game's the same way: they agree with the wiki's. Five bosses on the Map (Abersham, Captain
Blueblood in the Bay, Dreadclaw, Plasmalax, Plasmidia) and seven gauntlets, each with its save
check; the Captain's second fight (Hatchery Rock) and the arenas that save nothing have no mark.
The wiki gives attacks for Plasmalax and Plasmidia only.

Phase 2 (all of Sea of Sorrow's content, through /orchestrate): the open sea's map (a design
round first), the Bay's wishes and people, the Journal's new entries, the Tools' and Crest's ways,
rooms and Acts, Squill's shop, the Bay's travel (the Boatbug, the submersible's map).

**The Bay's wishes and people: done** (feat/bay-wishes). The 19 quests are ten tasks (`BAY_WISHES`,
tools/gen-collectibles.js): the main objective Strength of the Sea (Bay Crest, three parts) and nine
wishes, with their giver or the Bay's own Wishwall, what they ask for on the Map, what posts them,
their Act and the road's points. Read in the scenes, the FSMs and the quest assets of 1.1.33339:
- **What opens the Bay**: Aqueduct_05's wall, from Fleatopia, so it's Act 2's; Bilewater's way
  (Shadow_23) opens only from the Bay's side. `gen-spots.js` ACT2_DOORS has that one and the Act 1
  flood leaves the bay_* rooms to the ways, as any other.
- **Rebuilding the Bay** (`Bay Donation 2`) has its asset and its texts but nobody offers it in any
  scene, and the wiki doesn't name it: left out, its point too (the game's 33.5 is 32.5 to be had).
  `gen-collectibles.js` stops if a patch ever offers it.
- **On no map**, so without a mark: Hatchery Rock, where Sea of Sorrow ends, and the open water
  where Bugs Adrift's raft is (its mark is the Boatbug's, who takes you).
- **A person in several places** holds one at a time by the save (tools/gen-people.js HAND): the
  Fisher by his walk's timer, the raiders' captain, Meego, Seth by `SethNpcLocation`…

**How the game shows the open sea** (read from Assembly-CSharp and the map prefabs, 1.1.33339; the
design round is design/03-redesign.md, step 6d). The sea is ten **isolated groups** under four zone
maps, each a `GameMapIsolatedSceneGroup` (its `quickMapPosition`, its `areaNameOverride`):
Undersea's six (Bay_Island_Twins, _Clam, _Test, _Pillars, _Tavern and Bay_Mansion: Twin Isles,
Clambite Cove, Sharpshoal Reef, The Pillars, The Salty Shell, Saltbreak Manor; `HasBaySeaMap`),
BlueIsland's Bay_Island (Gamorga, `HasBlueIslandMap`), Bay_Fort (Scourer's Fort, `HasBayFortMap`),
Galleon (The Dauntilus, `HasBayGalleonMap`) and Kelp_Forest (Drowned Depths, `HasBayKelpForestMap`).
Their parents sit on top of one another east of the Bay (Undersea, BlueIsland, Bay_Fort and Galleon
at one point, Kelp_Forest near it), because **the game never shows two at once**:
`GameMap.EnableUnlockedAreas` always turns the isolated groups off on the pause map, and
`GameMap.IsOnIslandMap` (the current scene's `GameMapScene` has a `ParentSceneGroup` whose map is
unlocked) shows that one group alone, with every other zone and the main quest pins off;
`IsIslandMapZone` names the zones (14, 42, 43, 44: the Bay, Kelp_Forest, Bay_Fort, Undersea).
The wide map does the same: `InventoryWideMap.get_PositionOffset` centres it on
`soloIslandPosition`, and `InventoryItemWideMapZone.get_IsUnlocked` lets only the item of zone 44
(Wide_map_Undersea, east of Wide_map_Bay) through on an island, hidden everywhere else. Nothing of
the open sea is drawn on Pharloom's map: Bay_Raft (Reelers' Raft) and the `*_sub` pieces have no
sprite. The sea's overview is the **Seaswimmer's travel map** ("Bay Sub Travel Map", title
`BAY_SUB_MAP_TITLE` «UNDERSEA», art in the `Bay_Undersea_Map` atlas): its `FastTravelMap*` pieces are
the islands' outlines and each stop is a `BaySubTravelMapButton` (enum `BaySubTravelLocations`)
shown by a bool: Bay, Twins, Clam and Tavern always, the rest once found
(`DiscoveredLocation_Reef`, `_Pillars`, `_Blue`, `_Fort`, `_Mansion`, `_DeepCave`, `_Armada`;
Armada, Hatchery Rock, the Dauntilus's stop, gone with `upgradedSeafarerCrest`).
Each island also has the game's own Seaswimmer pin: a "Boat Pin" in its mooring room (and the
Bay's in Bay_01), drawn once Hornet has travelled by Boatbug or Seaswimmer, its sprite `pin_boat`
(the Boatbug) until `BaySubmersibleDidFirstTravel` and `pin_sub` after; the Dauntilus has none.
One pin for both boats, so the Bay's is at the Boatbug's end of the dock, 89 px east of the Seaswimmer,
moored under the house: the site's stops go where `submersible_outer` lies in each scene
(`tools/extract-map.py` SUBMERSIBLE, 14 December 2026; the islands' pins were 4 to 9 px off).

**The open sea on the Map** (12 December 2026, design/03-redesign.md step 6d, Albert's 1A 2A 3A):
built. `tools/extract-map.py` reads each island as an area of its own (root / island / piece, its
zone's bool its map, its `areaNameOverride` its name in ZONES), lays it out on Pharloom's map at
SEA_PLACE (the site's layout: east of the Bay, at the game's scale), grows the frame east to hold
them (3795 × 2237 px, Pharloom's pixels unchanged; 54 new marks in the islands' rooms) and puts their benches and the ten Seaswimmer stops
(kind `seaswimmer`, lit by `DiscoveredLocation_*` as the travel map reveals them) after every
other pin. FREE has `BaySubmersibleDidFirstTravel`; js/savefile.js MAP_FLAGS reads the Bay's and
the five sea maps (the Bay had shown faint for every save); js/collectibles.js AREAS has the Bay's
and the islands' names from the game's text. The islands' outdoor rooms are filled and fade at
their edges: the game's own sprites (the open air around each island), not a backdrop.

**The Bay's shop, its travel and the sea's maps** (12 December 2026): built, from the game's files
(1.1.33339). `tools/extract-shops.py` reads Squill's stock (`Bay Shopkeeper Stock`: seven things, no
conditions) and the Boatbug's fares (`BayBoatbugShop` → js/shop.js BOAT). The six maps are marks: the
Bay's (80) and the Undersea's (120) at Squill's, the other four lying in Gamorga (Bay_Island_Lab),
the fort (Bay_Fort_11), the Dauntilus (Bay_Ship_01; two more rooms carry stray copies of it, outside
their bounds) and the Drowned Depths (Bay_Cave_08). Three Memory Lockets join the 20 (Squill's,
Bay_Fort_Sub's and Reeler's Rite's). The travel: the Boatbug goes between the Bay and an island for
rosaries, from the start; each farther island by another's spyglass (Twin Isles → Sharpshoal Reef →
Scourer's Fort → Saltbreak Manor; Clambite Cove → Gamorga, with the Lightning Bulb, had on Reelers'
Raft in Bugs Adrift). The lever in Bay_Island_Basement_03 drops the Seaswimmer
(`UnlockedBaySubmersible`): free, from any stop to any other, and the Boatbug is gone: from the
Drowned Depths' first visit she's in Scourer's Fort's brig (Bay_Fort_11), whose lock, opened with the
Brig Key, brings her back (`BoatbugReturned`), no longer to travel but to catch Flinn. The Pillars (Gurly, with Abersham driven off), the Drowned Depths (Meego, Bay Final
Treasure taken) and Hatchery Rock (Meego, the Lodestone given) are the Seaswimmer's alone. From
Hatchery Rock it won't leave: the way back is the Dauntilus's end (Bay_Ship_03 → Bay_Ship_Escape →
Bay_Treasure_Island), and its stop goes with `upgradedSeafarerCrest`. js/rooms.js `SEA` and `walk`
have it, so a bench on any island reaches the rest; js/savefile.js lit carries the four checks no pin
says. Not placed: Bay Saltpilo (in no stock), Reelers' Raft and Hatchery Rock (no room on the map;
told on the Boatbug's and the Dauntilus's cards).
**Resting inside the Seaswimmer** (`Bay_Submersible`, on no map) the game draws Hornet where it's
moored: `GameMap.GetSceneName` takes the scene of `BaySubmersibleLocation` (thirteen places,
`FastTravelScenes`) with `_sub` after it, an empty point its map has at eleven of them
(`tools/extract-map.py` MOORED → `js/map.js` ROOMS). Hatchery Rock's two have none, and the game
shows no Hornet there. `js/rooms.js` `sceneIn` is the one answer to "where is she", for the Map, Your
game, the nearest and the steps; moored at `Bay_Armada` the site puts her on the Dauntilus's deck (`BESIDE`).

**Found by a search** (12 December 2026, Albert's choice: publish what's done now, the fishing and the
rest as they're ready). The pages' titles and texts name the expansion and the 107%, and it has its own
page, `sea-of-sorrow/` (tools/pages-text.js `sos`), the Map opened on the Bay. Its names, fares, maps'
prices and counts are checked against the data by test/pages.test.js. The fishing has its own,
`reelbugs/` and `es/bichos-capturables/` (`reelbugs` there; the list of the sixty from the data,
tools/pages-reelbugs.js), linked from this one.

**The fishing** (12 December 2026, feat/fishing; 1.1.33339; the options and Albert's picks in
design/03-redesign.md, step 6e). The sixty reelbugs (`Collectable Item Reelbug` assets), what each water
holds with its weights, and where each water is, from the game's files: `tools/extract-reelbugs.py` →
`kb/data/game/reelbugs.json` → `tools/gen-reelbugs.js` → `js/reelbugs.js` (60 species, 153 waters in
140 rooms). `js/savefile.js` reads those given (`ReelbugsDeposited`) and in the net (`reelGiven`,
`reelNet`), and they travel in the phone hand-off. In Free mode the species given are marked by hand into the
same `reelGiven` (15 December 2026, design/03-redesign.md step 6n); the net and the one-offs stay a guide there.
- **The odds** are of a bite, each weight over its group's with the lure the species takes. The Lava Lure
  is for the eight that live only in lava, the Lifeblood Lure for five; the other 47 take the Linecaster's own.
- **Scratch's rewards**: 12 (Reeler's Rite, the third Memory Locket), 22 Lava Lure, 36 Bedchamber Key,
  60 Reeler's Memento and the achievement. None of it counts for the 107%.
- **Where a water's mark goes** (`waterAt`): on its surface where a cast reaches it. The extractor gives
  each water's open stretches (no terrain in them and three units of air above); the generator cuts
  them to what the Map draws of the room (`tools/map-drawn.py` → `map-drawn.json`, `tools/map-point.js`
  `drawn`), drops those less than half as wide as the widest, and takes the one nearest the room's middle.
  One mark per room and group, its widest pool.
- **By hand**, in gen-reelbugs.js, each with its reason, and one that stops being needed stops the run:
  `AS` (a room the Map draws under another's name: Under_13), `TOP` (the Abyss's exit, drawn apart in the Deep
  Docks), `OPEN` (Bay_Cave_10's stretch and the gauntlet's shaft), `AT` (two rooms the Map draws nothing of, at the
  one point the game puts them; the Craw Lake's second room and the lava gauntlet's, at their doors), `WAITS` (what a
  water waits for, as the card's Needs say it), `DRY` (eight rooms' waters no cast reaches: under the floor, past the
  room's end, the climb out of the Abyss, which `SUNK` keeps dry though the Map draws it since #286) and `OFF` (Bay_Open_Sea, Bay_Raft, Bay_Treasure_Island: on no map; no
  species depends on them).
- **Every source, swept again** (13 December 2026, fix/abyss-exit-lava: a player fished where the site had nothing, by
  the Abyss's exit). 420 in 181 scenes, none made by a prefab or a script, and the lure takes no other class. Two kinds of
  mistake were in it, each fixed by its rule:
  - *Lava that rises and stays* (the extractor's `RISEN`, its height read from the FSM's End Y). The climb out of the
    Abyss ends with it by the exit, under the church in the Deep Docks: Act 3, after Return to Pharloom (Gem
    Chuttle and Lavaslig 29%, Chuttle 14%). The Far Fields' lava gauntlet leaves it at its entrance (seven
    species at 11%). `completedAbyssAscent` is that wish done, and `completedLavaChallenge` that gauntlet, in all 93 saves.
  - *A memory keeps nothing caught*: the reelbug's FSM asks `GameManager.CanPickupsExist` and fades into silk (the wiki
    says it too), and the memory closes for good with its boss. Lost Verdania's ten rooms were on the Map: they're out, and
    Greenleaf bites only in the Memorium.
  - What's left out, and why. In the extractor, 159: 121 lava falls, 19 in the memory, 11 that reject the lure (the
    Dauntilus's, Hatchery Rock's storm), 4 of the Abyss's void, 2 hazard currents, 2 by hand (`OFF`: a cutscene's sea,
    a second box of the gauntlet's lava). In the generator, 108 of 261: 68 in a room that already has the same, 24 `DRY`, 13
    with no reelbug in what bites (two of those rooms are in ONCE), 3 on no map. That leaves 153.

**What else bites** (13 December 2026, feat/fishing-catches; 1.1.33339; the options in design/03-redesign.md,
step 6g; asked for on Reddit). From the game's code (`ReelbugSource`, `SurfaceWaterRegion`, `LavaBox`) and scenes:
- **Eleven waters give a thing once** (`caughtReelbugPersistent`, `js/reelbugs.js` ONCE): rolled before the
  rest at every bite, `Random.Range(1, 100)` against its chance, so its share never grows. The other things
  (`GROUPS` loot) weigh in the water's draw like a species, and grow as the species do when they don't come.
- **How the save keeps it**: a `persistentBools` row, `{ SceneName, ID }` of the water's object ("Surface Water
  Region", "Lava Box"…, the last field of each ONCE row), not semi-persistent. It's set true when the
  thing is drawn, before the strike: one lost reads as one caught, and the Lifeblood Lure, which draws
  until one of its own comes, spends it. Hence «has bitten» on the site, never «caught».
- **Read from the code, not seen**: none of the author's 95 saves (6 of them of 1.1.33339) has a row of any
  of the eleven, true or false; the rooms weren't visited since the patch. The mechanism is the one of every other
  room's bool, which those saves do show. No row, or false, is «hasn't bitten yet».
- `js/savefile.js` `reelOnce` (the rooms), in the phone hand-off as bits, so in its fingerprint. A slot kept before reads
  it from its kept save at the next start, in silence. Free mode has no hand marks for the one-offs: a guide.
- Two of the waters (Hang_01, Under_07b) hold no species, so they're on the Map only for this.

**Sea of Sorrow's Tools and Crest** (12 December 2026, feat/bay-tools; 1.1.33339). Where and how each
is had, read in the scenes' FSMs (the wiki was still {{WIP}}); all the Bay's Act, 2, none waits for
Act 3:
- **Saltpillo** lies in Bay_Fort_11. **Linecaster**: Saltservant Scratch (Bay_Mansion_Interior) gives
  it on taking Reeler's Rite, not at its end. **Deep Pearl**: left by Plasmidia in Bay_Cave_10, who
  only rises to the Linecaster with the Lifeblood Lure, past the lock of Scratch's Bedchamber Key (36
  kinds of reelbug). **Seafarer**: the shrine of Bay_Fort_08. tools/gen-how.js HAND, tools/gen-spots.js
  HAND, tools/gen-collectibles.js WHERE_SEA, tools/gen-requires.js HAND.
- **Salt Satchel** (the wish Retrieve Fishing Hooks) and **Trextant** (Squill, Bay_Shop, 350
  rosaries) get their way and mark by themselves once js/collectibles.js WISHES and js/shop.js SHOP
  have their source: gen-how's PENDING names the two, and any other without a way stops the run.
- **The evolution** has no mark: its shrine is at Hatchery Rock (bay_treasure_island), no room of
  the map. Progress names its wish (Sea of Sorrow) and the place.
- **Ten marks the completionist's list lacks** (gen-spots SEA_EXTRAS, last of the extras): three
  Relics, three keys, the two lures, Reeler's Memento and the Pearl Cluster (a purse item now, 480
  rosaries; the keys join the Inventory). Left for their own work: the wishes' things (Lodestone,
  Groll Plume, Lightning Bulb, the squib jigs, the eggs), the keepsakes (Bright Shells, the Lookout's,
  Scourer's Flag) and the Brig's lock (it keeps BoatbugReturned: the Boatbug's).
- **Figures from the game's files** where the wiki has none (tools/extract-tools.py DAMAGE, its header
  says how the game's code uses each; gen-data.js GAME_FIGURES, which checks the ammo and refill rules
  against every base red Tool): the Saltpillo's uses, refill, burst and cloud; the Salt Satchel's +20%
  on the Needle Strike, in the modifiers' sum, and its tick; the Seafarer's Bind (3 x 1 mask, 2.01 s)
  and rends (1x; charged 1x + 3 x 0.333). From the wiki: her Needle Strike, the Linecaster's damage.
  Not given: the Deep Pearl's and the Trextant's, said by their own text (the Pearl's shield comes
  back after 7 needle hits or a bench; whether it takes a two-mask hit whole wasn't read), and how
  fast a rend follows.

**The Map against other maps** (12 December 2026, fix/map-positions; 1.1.33339). Every Sea of Sorrow
mark against the scenes' own places, then the Map against Gamer Guides' two maps (Pharloom, and the
Undersea's with the Depths, the Fort, Gamorga, the Manor and the Dauntilus) and lootmap.gg's (base
game only), each fitted by its benches and stations: a difference was a lead, the game's files
decided. mapgenie answers scripts with a bot check, so it wasn't read. Nothing of the base game moved
with 1.1 but two hidden corners the patch itself changed (Shellwood_11 lost a mask, Coral_37's is
Steel Soul's now). What the files said was wrong, by its rule:
- **A scene's origin is the room's corner, not a place**: the Shellwood_25 twig wall (the first object
  of that name only reads Mosstown_03's: a wanted object is now the one saved under that name), the
  Cogwork Core's Pristine Core (at the arena that drops it) and Sharpshoal Reef's chimes (at the
  spyglass they raise: gen-spots HOLDER). A new one stops the run.
- **What the Linecaster reels in is parked off the scene** until then: at what it hangs from (the
  Drowned Depths' Psalm Cylinder).
- **The Bay's Wishwall** is another object («Quest_Board Bay Variant»): it and the Salt Satchel sat at
  the room's middle.
- **A mask well off its scene** no longer pulls its room's hidden corner (Under_23, Song_11, Shadow_20,
  Ward_01, Bay_Ship_02).
- **A gate a key opens** was a gate and a locked door on one point (the Scourer's Fort's): the lock stays.
And what was missing, which the save keeps and the completionist's list lacks: Sea of Sorrow's 32
breakable walls, 18 rosary and 22 shell shard caches, Gamorga's three door levers, and the base
game's four rosary shrines. Left out: the planks and fossils that only stand during the Dauntilus's
escape, and the windows, as in the base game. With no layer for them, no mark: cannons, thread
memories (a bool each: Bay_Fort_15's, the Manor's two), lore and collapsing floors.

**The achievements** (21 December 2026, feat/achievements; 1.1.33404). The game's 56 (52 and Sea of
Sorrow's 4), as Progress's fourth tab (design/149-achievements-study.md, the research and the
choices, all A: a card in Progress, what's left in this game first then a shelf of the earned, the
secret ones shown and tagged, Speed Completion's 30 hours as a clock, shared.dat as Steam has them).
The list, its order, the 18 hidden and the pictures come from the game (`tools/extract-achievements.py`,
in `npm run refresh`'s game-art step; `tools/gen-achievements.js` → `js/achievements.js`, the dump's
names and conditions); what each asks of a save is `js/feats.js`, read in the game's code where it
awards them, and the slot keeps the few fields it needs and nothing else did (`game().feats`).
shared.dat, the account's (where the game writes each one as it awards it), is read too
(`savefile.js readShared`), from the tab or the import, which rejected it before (40 import-bad in
December), and kept once (`pharloom.shared`). check-pack checks every achievement in the folder's
shared.dat is earned in one of its saves: on Albert's 94, all 55. Left open (the study's §6):
Completion and the challenges take today's completion for the one at the ending; Angler is read as
the 60 reelbugs given (the memento's save name unseen); which of the 34 map flags the game's 33
leaves out; Marauder's flag (the town assault, as the Map's mark, or the armada's last fight).

**The route to 100%** (21 December 2026, feat/route-100; 1.1.33339; the study and the numbers in
`design/151-route-study.md`, Albert's picks all A). A focus of the Map: what of the 100% the switches
and the Act show and can be had now, and the first step of what waits (a wish's Wishwall or giver
once nothing holds it back, by `js/requires.js` WISHES and the wishes it waits for; a taken wish's
errand; the boss, the key, the person), from Hornet's point. `js/route.js`: greedy, then Or-opt
(runs of 1 to 3 moved, never reversed: a drop goes one way) in at most 200 ms; rooms are the cost,
stations and the sea one each. The thread goes through the doors: `tools/extract-graph.py` now also
writes `js/doors.js`, each TransitionPoint placed as `mapPoint` places a point (1,510 of 1,607, the
rest in scenes the map doesn't draw or well past their room: the sea's triggers). A ride, or a
doorway whose two sides the map draws apart, is a dotted arc between two rings. The
next five are numbered on their marks and framed with Hornet; the rest a faint thread with knots.
Swept over the author's 94 saves with the real page (the study's §9): 92 routes, no error, no leg
without a way, the longest straight piece 339 px (in the open sea), worked out in 133 ms at worst.

**The way finder** (22 December 2026, fix/route-follows-rooms; 1.1.33339). The route's thread cut
through walls: it joined door points with straight lines. `js/paths.js` is an engine any feature
can ask for the way from a point to another (the route; later the way to a thing, your run):
Dijkstra over the doors' sides, the stations' and the sea stops' points, and inside a room A* over
its cells as the Map draws it (`tools/gen-shapes.js`, from `kb/data/game/map-drawn.json`'s fill:
1 px cells, a drawn line dear to cross). Which doors of a room Hornet can walk between comes from
the game's own colliders (`tools/extract-terrain.py`, `kb/data/game/terrain.json`: layer 8, the
pieces that move, open or break left out; a lift joins the parts it carries Hornet between), and
Albert's audit corrects it room by room (`js/way-fixes.js`, `#view=map&ways=1`). The rooms' walks
are worked out once by the generator (`js/shapes.js`, 508 KB, ~135 KB gzipped). Rules found on the
way: a piece named for no scene (Slab_03b, the Slab shaft's middle; 18 of them) joins the room its
name leads to; two scenes with one box are versions of one room (Clover_01b); a stop the Map
doesn't draw is ridden through (the Dauntilus's escape); a door point the game puts in the rock is
dear to walk to and is left out of the drawing when going round it would leave the drawing more;
a station's point is the floor under its pin; a room's little houses are walked past, not over. A
point lands in the version of a room its game has (the Act 3 Cradle). Checked by sweeps of
thousands of random ways over six zones of the map, by agents and by hand, and `npm test` (the
share of a way off the drawing under 1%, every drawn piece a room's). Left: the route's first draw
on a phone, 1.5 s against 0.4 s before (only the next five legs need the fine way); Albert's audit
of the 230 rooms; the Fort's Bay_Fort_08 to 13 crosses rock where the game joins them.

*In and out of the Abyss* (22 December 2026, fix/abyss-ways). The ways went down the escape's shaft
and up it for ever, and the diving bell joined nothing (its ride's scene is a variable, which
`tools/extract-graph.py` leaves out). Read in the scenes' objects: the bell goes down until Silk Soar
is had, then there's none below until the Everbloom, when it goes both ways; the shaft (Abyss_09) is
climbed until Spell Seeker is done, when a wall of rubble shuts its foot, and never gone down (lava).
`js/rooms.js` ABYSS, CLIMB and `litOf(g)`, which every count and way takes instead of the save's `lit`.

The Flea Caravan is no transport (22 December 2026): its Spa is one scene with a door at each of the
four stops, and the ways, the route and the counts of rooms went through it from a stop to another.
The game's way out of it is the one Hornet came in by, and each move of the caravan happens once: a
way may end in the Spa, never cross it (`js/rooms.js` deadEnd).

**The way to a mark, and what's shut** (22 December 2026, feat/way-to-a-mark; 1.1.33404's files). Every
card's «Way there» asks the way finder for the way from Hornet to it (step 6q). Being near the thread
doesn't make a gate be in the way (Wisp Thicket's plank walls aren't), so `tools/extract-terrain.py`
now draws each moving piece the save keeps alone over the fixed terrain and keeps those that part the
room (`cuts`, 319; the save's name of the piece, or of the lever or lock whose script points at it);
`tools/gen-shapes.js` keeps the ones the site has a mark for (`js/shapes.js` cuts, 211 marks), and
`js/paths.js` from() makes going through one still shut dearer than any way round. Checked on the
author's 94 saves: of 58,329 things already had, none is behind something it says is shut. Not known:
the abilities a jump asks for; doors the save keeps by a flag alone; locks on a doorway itself (the
Slab's), which part no room. Also mended: a door drawn in a little house apart from its room was
ridden to, not walked (Yarnaby's; 26 rooms had such a pair). A route for any
group came the same day (step 6r). Next: Your run through the doors.

*Drops* (22 December 2026, fix/one-way-drops). Every walk went both ways, so a way climbed the shaft from
Bilewater to the Whispering Vaults, a one-way drop. The game marks the walls Hornet can't cling to
(NonSlider), so a sweep of the 590 scenes simulated her climb from door to door (floors, walls, water,
updrafts, hooks and bounce pods, a jump of 10 units, then of 14 to leave out the near misses), and each room left was
drawn and looked at: 14 lines in `js/paths.js` DROPS, under which there's no walk to over it. Eight are
climbed by Silk Soar (`litOf`'s 'soar'), as its FSM has it: charged on the ground, straight up; six never.
Not kept: doubtful ones (the Fort's Bay_Fort_06, where hooks may help). By hand: after a patch that
redraws a room, its row is read again.

*Nearest, by the way there* (22 December 2026, feat/nearest-by-way). The lists that go by nearness (Progress's
«Nearest first» and its steps, the Journal's nearest place, a group's order on the Map, a reelbug's waters)
counted rooms, a big one as much as a corridor: against the way finder, 10 to 20% of the pairs of things came the
wrong way round. `js/paths.js` farFrom(g) goes by the way finder's own graph without the rooms' shapes (176 KB
gzipped, still loaded only for a way): what walking between two doors costs is `js/walks.js` (15 KB gzipped, split
from `js/shapes.js`, with the floors and the box its nodes need), and in the first and the last room a straight
line. 1 to 7% now. It doesn't know what's shut. From a room the Map draws nowhere (Act 3's waking) it goes by the
first drawn room its doors lead to. The Mist's inner rooms have no way, as in the way finder: last.

In the order that gets something publishable soonest, with the days this site's history
suggests (it went from the first commit to the live tracker, the map and the Journal in about
two weeks of September 2026).

0. **Bootstrap** (1 day). The new repository from the skeleton (§5.1), `CLAUDE.md` rewritten,
   `tokens.css` with a placeholder palette, `game-text.js` pointed at the Silksong dump with
   the new key lists, `pages.js` with the new intents, GoatCounter, the tests green on empty data.
1. **The data foundation** (2–3 days). `kb/` regenerated for Silksong (the batch fetch of Tools,
   Crests, bosses, enemies, the damage page, the Journal, the gauntlets, the Wishes);
   `js/data.js` (Tools, Crests, Needle, Skills, Arts, items) from the infoboxes and the dump;
   `js/enemies.js` from the master table with the modifiers, the black-threaded values and the
   boss attacks with their damage and stagger; `js/journal.js` generated; `design/02-silksong.md`
   with the measured palette. `npm run text -- --audit` green.
2. **Your game** (3–4 days). `savefile.js` with the new shape, `completion.js` with the ten
   categories, `progress.js` and `changes.js` with the new ids and the Act, the Saves screen
   and the live link as they are, the start screen with the bench, the Act and what changed.
   `check-pack` against the author's saves. **This is the first release**: it's the niche that
   worked, and it's where the live link and Spanish already set the site apart.
3. **Tools and Crests** (4–6 days). The engine of §2, the Crest screen drawn as the game's
   inventory (the wheel with its coloured slots, locked ones dimmed, the Vesticrest), the Tool
   band with the hover preview, the figures, the Skill and Needle Strike plates, the Effects
   plates for the passive Tools, the URL codec and Share. The DPS figure waits for the speed data.
4. **The Journal** (1–2 days). 236 entries with the game's notes, kills left, the six optional
   ones marked, the Steel Soul entry.
5. **Combat** (3–5 days). The arena with the enemy's modifiers at your level, black-threaded
   variants, phases with their own bars, hit-count staggers, Tool ammo and refills, silk gained
   and Binds, and the per-boss pages. This is where Silksong's model shines: the answer is
   different for each enemy.
6. **The map and the collectibles** (a 1-day spike, then 3–5 days if it works). The UnityPy
   spike with the game installed; the room graph from the randomizer; the collectibles from the
   completionist's fields; Hornet walking between benches.
7. **Gauntlets, Wishes and Fleas** (2–3 days). The 49 gauntlets as the Colosseum was (waves in
   the arena, marked from the save's scene data), and the Wishes and Fleas as Progress rows.
8. **Pages and launch** (1–2 days). The generated pages per intent in both languages, the
   sitemap, Search Console. Timing: before Sea of Sorrow if the date firms up, since the wave of
   returning players will search for what's new; and a re-fetch the week it ships.
9. **More languages** (added 21 December 2026; `design/148-languages-plan.md`). Brazilian
   Portuguese and Russian first: 31% of the views came from browsers in languages the site didn't
   speak. **Built, phases A to C**: the engine speaks any number of languages, with English
   where one lacks a word, and loads a language's packs only while it's in use (`js/i18n.js`
   `ready()`); the game's text in pt and ru comes from the dump (`tools/gen-lang.js`,
   `js/lang/*-game.js`), checked by the audit; the site's own 862 strings are written in each
   (`js/lang/pt.js`, `ru.js`) and reviewed on every screen (the plan's §8); Russian's titles take
   Cormorant SC's Cyrillic. Both are in the selector and the browser's choice. No pt or ru
   landing pages for now; **next: two weeks of numbers** decide the next language (D7).

About **18 to 27 days** of work for the whole of it, with a first release after phase 2 (about
a week). What to decide before phase 0: the repository's name (§5.3), and whether the first
release is Your game alone or Your game with the Tools screen.

## Sources

Wiki (hollowknight.wiki, raw wikitext via `?action=raw` and the API, 27 September 2026):
[Damage Values and Enemy Health (Silksong)](https://hollowknight.wiki/w/Damage_Values_and_Enemy_Health_(Silksong)) ·
[Tools](https://hollowknight.wiki/w/Tools) · [Tool Pouch & Crafting Kit](https://hollowknight.wiki/w/Tool_Pouch_%26_Crafting_Kit) ·
[Crests](https://hollowknight.wiki/w/Crests) · [Needle](https://hollowknight.wiki/w/Needle) ·
[Needle Strike](https://hollowknight.wiki/w/Needle_Strike) · [Silk](https://hollowknight.wiki/w/Silk) ·
[Bind](https://hollowknight.wiki/w/Bind) · [Combat (Silksong)](https://hollowknight.wiki/w/Combat_(Silksong)) ·
[Black-Threading](https://hollowknight.wiki/w/Black-Threading) · [Hornet (Silksong)](https://hollowknight.wiki/w/Hornet_(Silksong)) ·
[Skills and Abilities (Silksong)](https://hollowknight.wiki/w/Skills_and_Abilities_(Silksong)) ·
[Hunter's Journal (Silksong)](https://hollowknight.wiki/w/Hunter%27s_Journal_(Silksong)) ·
[Completion (Silksong)](https://hollowknight.wiki/w/Completion_(Silksong)) ·
[Save Data (Silksong)](https://hollowknight.wiki/w/Save_Data_(Silksong)) ·
[Bosses (Silksong)](https://hollowknight.wiki/w/Bosses_(Silksong)) · [Enemies (Silksong)](https://hollowknight.wiki/w/Enemies_(Silksong)) ·
[Enemy Gauntlets (Silksong)](https://hollowknight.wiki/w/Enemy_Gauntlets_(Silksong)) · [Elegy of the Deep](https://hollowknight.wiki/w/Elegy_of_the_Deep) ·
[Wishes](https://hollowknight.wiki/w/Wishes) · [Acts](https://hollowknight.wiki/w/Acts) · [Steel Soul Mode (Silksong)](https://hollowknight.wiki/w/Steel_Soul_Mode_(Silksong)) ·
[Areas (Silksong)](https://hollowknight.wiki/w/Areas_(Silksong)) · [Achievements (Silksong)](https://hollowknight.wiki/w/Achievements_(Silksong)) ·
[Updates (Silksong)](https://hollowknight.wiki/w/Updates_(Silksong)) · the 54 Tool, 9 Crest and 43 boss pages.

Team Cherry and press: [Holiday 2025 blog (Sea of Sorrow)](https://www.teamcherry.com.au/blog/holiday2025) ·
[Steam news, patch 1.0.30000](https://store.steampowered.com/news/app/1030300) ·
[Nintendo Life, Patch 5 notes](https://www.nintendolife.com/news/2026/03/silksongs-last-significant-update-before-dlc-launch-has-been-revealed-here-are-the-full-patch-notes).

GitHub: [stradivari96/silksong-translator](https://github.com/stradivari96/silksong-translator) ·
[Br3zzly/silksong-completionist](https://github.com/Br3zzly/silksong-completionist) ·
[th3r3dfox/silksong-tracker](https://github.com/th3r3dfox/silksong-tracker) ·
[Batatvideogames/silksong-archipelago-randomizer](https://github.com/Batatvideogames/silksong-archipelago-randomizer) ·
[apocalyptech/silksong-save-decrypt](https://github.com/apocalyptech/silksong-save-decrypt) ·
[RainingChain/silksong-map-data](https://github.com/RainingChain/silksong-map-data) ·
[timothymarriott/Silksong-Rando](https://github.com/timothymarriott/Silksong-Rando) ·
[EthanTheBrave/SilaSong](https://github.com/EthanTheBrave/SilaSong) ·
[flibber-hk/Silksong.RosaryData](https://github.com/flibber-hk/Silksong.RosaryData) ·
[KyleNeubarth/SilkSongTextAssetDecrypter](https://github.com/KyleNeubarth/SilkSongTextAssetDecrypter) ·
[Ashiepaws/silksong-patchwork](https://github.com/Ashiepaws/silksong-patchwork) ·
[Wersky/silksong-save-toolkit](https://github.com/Wersky/silksong-save-toolkit) ·
[liuYousefKahwaji/SilksongTracker](https://github.com/liuYousefKahwaji/SilksongTracker) ·
[silksong-modding](https://github.com/silksong-modding) · [homothetyhk/ItemChanger.Silksong](https://github.com/homothetyhk/ItemChanger.Silksong) ·
[yassenshopov/HallownestAPI](https://github.com/yassenshopov/HallownestAPI).

Save locations: [checkpoint64](https://checkpoint64.com/games/hollow-knight-silksong/save/) ·
[Shacknews](https://www.shacknews.com/article/145800/where-to-find-hollow-knight-silksong-steam-save-file).
Fonts: [SilksongFontsInject on Nexus](https://www.nexusmods.com/hollowknightsilksong/mods/416).
Unity version: [AssetRipper issue 1925](https://github.com/AssetRipper/AssetRipper/issues/1925).

**The road to Act 3, audited again** (16 October 2026, Albert's four confirmed). Against the game's
own files only (scene FSMs read with UnityPy, Assembly-CSharp disassembled), the wiki as
corroboration, never a web guide:
- **The Cursed Crest blocks the road.** Pavo's FSM (belltown, Belltown Greeter NPC, Convo) tests
  IsAnyCursed (PlayerData: CurrentCrestID is the Cursed Crest) with soulSnareReady false first and
  gives only GREETER_CURSED, never the key; Couriers Quest Giver (Shop?) gives no deliveries with
  the Cursed Crest equipped; Grand Mother Silk's Silk Boss FSM (cradle_03, Death Type) sends a
  cursed Hornet to Death Sequence Cursed and Ending D (Twisted Child), never the snare. A real save
  shows it: Restore_Points3/restoreData24 is cursed with the key the one check left, where the road
  said «Talk to Pavo». The road now carries `cursed` (js/acts.js, from savefile's build) and says it
  on the step you're on and on the key's row; the cure is Infestation Operation. The wiki's Cursed
  Crest page also says Trail's End won't begin while cursed; no game file was found to back it, so
  the road doesn't say it. No check-pack test was added: the key and the snare can be had before
  the curse, so neither held while cursed is a contradiction.
- **Bellhart's Glory** waits for citadelHalfwayComplete, which GameManager.TimePasses sets on the
  Cogwork Dancers, the Clawline or Songclave entered (visitedEnclave); the road named two.
- **Trail's End** waits for ShakraFinalQuestAppear: every map of Shakra's stock bought and Groal
  defeated (DefeatedSwampShaman) or 2 of the 3 melodies, set by TimePasses outside the Belltown
  scene; the road named the maps and the cloak only.
- **Time passing.** These flags, the Bellhome's BelltownHouseState (1 after Restoration, 2 after
  Glory, both away from Bellhart's map zone; Pavo gives the key at 2) and the caravan's
  CaravanTroupeLeaderCanLeaveGreymoor and Judge (after Mooshka is met at that stop, away from its
  room) are set by GameManager.TimePasses, which a bench's rest runs (its Bench Control FSM's Save
  Game state; dying and quitting to the menu run it too). Balm for the Wounded's shermaQuestActive
  is set in TimePassesElsewhere, which runs only when the map zone differs from the last time's.
  Each of those rows now says the rest.
- **What posts a wish is its quest asset's own test** (read 31-Oct-2026 in
  `questsystem/quests.bundle`, each quest's `playerDataTest`): Restoration of Bellhart wants
  nailUpgrades > 0, BelltownRelicDealerGaveRelic and BelltownGreeterMetTimePassed (which TimePasses
  sets once BelltownGreeterConvo > 0, outside Bellhart's zone: Pavo's FSM has no other gate); Trail's
  End ShakraFinalQuestAppear and hasDoubleJump; Bellhart's Glory BelltownHouseState 1 and
  citadelHalfwayComplete; Balm shermaQuestActive (TimePassesElsewhere: metShermaEnclave and
  visitedWard, not metSherma); Strengthening Songclave enclaveLevel 2 and enclaveDonation2_Available;
  Final Audience songChevalierQuestReady. The save keeps them all (js/savefile.js `posting`, checked
  on the 87 saves: no game sets a flag without its conditions), so the Tasks tab says, per game,
  whether each is on its wall and the next step if not (design/03-redesign.md, step 5, 31 October).
- **The Bell Hermit** gives his soul only once BelltownHermitMet is set (his FSM, Do Snare Convo?):
  never met, the first talk is his meeting.
Checked: npm test, the text audit, check-pack on the 77 saves (nothing changes in its counts), and
Progress in headless Chrome at 1440 and 390, es and en, on the cursed save, a clean Act 2 save
(Restore_Points1/restoreData18) and Free mode with every station open.

**A Tool in two places, and caches that only hold an item** (18 October 2026, Albert saw the
Curveclaw in two places). The Map marked the Curveclaw only at the Mottled Skarr's shop, and
Ant_21's `ant_item_string`, which holds it, among the rosary caches. Read in the game's scenes:
that string is on only once the Skarr is dead (DeactivateIfPlayerdataFalse antMerchantKilled; he
dies after the Cogwork Dancers, the First Shrine's bell or the Clawline and a rest outside Hunter's
March) and while Curve Claws isn't unlocked (ToolGameObjectActivator); its bool is set when it's
struck down. The Weighted Belt is the same case: Bone_East_07's «Mort Death Scene» is on only when
mortKeptWeightedAnklet. `tools/gen-spots.js` now finds every Tool whose ways are a shop and
'found' with its pickup in another room (these two only) and writes `js/spots.js ALSO`, the room
and the check (`['tool', name]` joins the checks); the Map draws the mark there alone when the
save says so (`savefile.js elsewhere`), at the shop otherwise (its card then says the shop, not
the Act's 'found' way), and both with no save. Progress chooses the same way: a 'found' way may
carry `when` (`tools/gen-how.js WHEN`, the check the scene gives), which a save that has said
(`savefile.js foundNow`, `foundRead`) takes over the Act (`completion.js wayOf`); the Act still
decides in Free mode and in a slot kept before. The sweep of every thing with several ways found
one more: the Magnetite Dice lie by Lumble's body only when dicePilgrimState is 1 (his
Control FSM: 0 he plays, 2 departed) and outside Act 3, under Coral_33's «Normal World»; the
others (Pebb's and Mort's wares at Grindle's, the Tacks, Loddie's Tool Pouch) are the Act's. And
the caches: the four ant_item_strings
(BreakableHolders with no holdingGameObjects, unlike the ant_rosary_strings) and Dock_03's City
Shard Chest (its Chest Control's Shards and Geo counts at 0, where Bone_19's Bone Chest has 8 and
20) pay nothing and only hold an item on their own point, each marked already (two Rosary
Necklaces, the Ant Trapper's item, the Craftmetal, the Curveclaw): left out of the Secrets.
Checked on the 87 saves now in the folder: Skarr alive in 21 (shop), dead in 66 (Ant_21; 18
found it there), Mort's belt by his corpse in 15. None bought the Curveclaw, so that case is the
test's only. On Progress, 4 Act 2 saves with the Skarr and Lumble alive now read the shop and the
challenge, where the Act alone said found.

**The Map's Acts, one by one** (18 October 2026, Albert: «many items on the Map say the Act they
appear in: check them all»). A mark's card and title say the first Act its thing can be had in,
there. Every mark of Free mode was dumped with the Act it shows and where it comes from (1,773
marks: 465 with an Act, the rest without one by design), each distinct thing set against the
game's files first (gating.json `world`, the map's Act 3 pieces, the scenes read with UnityPy), the
wiki's How to Acquire and Accessible-in-Act tables next, and the 87 save files of the author's
folder (the lowest Act each mark is had in, and each room entered in). The completionist's Acts held
for the 121 pieces (item by item against the wiki's Mask Shard, Spool Fragment, Memory Locket,
Craftmetal, Fleas and Tool Pouch tables), the wishes (already against the Wishes page), the Crests
and abilities, 47 of 48 bosses and 38 of 39 gauntlets. Nine were wrong, each a small table with
its source: the upgrades it files with their Tool (Curvesickle and Claw Mirrors are Act 3's, the
Druid's Eyes Act 2's: the seventh Mossberry is the Memorium's), the Silkshot and Sharpdart (Act 1:
the Ruined Tool lies in Bilewater then, Weavenest Karn opens with the Drifter's Cloak and Swift
Step), the Craggler (Act 1: Crawl_04's Roof Crab goes only once beaten), the Slab's Weaver Effigy
(Act 2: the Key of Apostate's door), Whiteward's second Choral Commandment (Act 2: a Faydown Cloak
jump) and Hunter's March's fifth gauntlet (Act 2: once the Mottled Skarr is dead). And 52 marks
with no Act of their own that only Act 3 has now say Act 3: under their room's Black Thread World
(the beads in Mort's room, Bellway_01's wall, Cog_07's Pristine Core) or in a room only Act 3 has
(the destroyed Cradle and Cogwork Core, the Border Caves and the Nameless Town, the Abyss,
Verdania). test/mark-acts.test.js. Left as they are, the wiki silent and the completionist
consistent with the area: upper Bilewater's flea and Quick Sling (Faydown Cloak). The main
objectives' pins still carry no Act (their stages don't line up with the completionist's; the steps
pinned on one point have theirs since 21 October, below).

**Grindle's Act 3 stock on the Map** (18 October 2026, Albert: «marcar también en el Acto 3 lo
que vende Grindle»). Progress already said Grindle's in Act 3 (the Act picks the way); the Map kept
the marks at Bonetown, the Pilgrim's Rest and Coral_33. Read in the game's scenes: Pebb's
Bonechurch_Shop, Mort's Pilgrims Rest Shop and Lumble's Dice Game (his corpse too) each sit under
their room's «Normal World», which its «Black Thread States» (TestGameObjectActivator,
blackThreadWorld) switches off, so in Act 3 only Grindle sells them (Pebb also leaves once his stock
is sold out, BoneBottomShopKeepLeft, by then all had). `tools/gen-spots.js` now writes `ALSO` for
every Act 3 ware of a vendor (js/shop.js act 3) that's a Tool or a piece with a mark in another
room, with a third element, the way { kind: 'shop', vendor, price, act: 3, from }, and the check
blackThreadWorld: the Mask Shard, Craftmetal and Magnetite Brooch (Pebb), the Memory Locket and
Tool Pouch (Mort) and the Magnetite Dice (Lumble), its point at Grindle (`XY '<key>:grindle'`). It
stops if a ware's earlier source isn't one read gone in Act 3 (GONE_ACT3). `js/app-map.js
withAlso` serves pieces and Tools alike: with a save, at Grindle while the game is in Act 3 (the
save's act, blackThreadWorld) and doesn't have it, where it was otherwise; with none, both,
counted once (chk), the Grindle card saying Act 3, who's gone and the price. Grindle's Simple Key
has no mark, as no sold key has. Bought from either, the save keeps the same flag, so a thing had
in Act 3 shows where it was before. Checked: npm test, the text audit, check-pack on the 87 saves
(all match), and the Map in headless Chrome at 1440 and 390, es and en, in Free mode, an Act 2 save
(Restore_Points2/restoreData10: at Mort's and Pebb's), an Act 3 save without Mort's wares
(Restore_Points3/restoreData27: the Memory Locket and Tool Pouch at Grindle alone) and a 100% Act
3 save, the legend's counts the same as on dev in all three.

**What Act 3 moves** (18 October 2026, Albert's, from the acts audit). Two marks stayed at their
Act 1 spot though Act 3 moves the thing. Read in the scenes with UnityPy: Bonetown's «Aspid
Collector (3)», the Aknid carrying Mossberry no. 3, sits under «Normal World»; Bone_01b's «Black
Thread World» has its twin, with the same DeactivateIfPlayerdataTrue bonetownAspidBerryCollected and
a Mossberry Pickup whose «PD Bool» is that flag. Bone_10's «Black Thread World» holds «Rock Rollers
Quest Not Completed» (a TestGameObjectActivator that switches it off once the quest is done) around
«Collectable Item Pickup Locket», with its own bool. The wiki agrees (Mossberry: "In Act 3 the
Aknid moves one room east"; Memory Locket: Survivor's Camp in Act 3, the wish not done). The
locket's check now takes that bool (tools/completionist.js PIECE_FIX), and `tools/gen-spots.js
MOVED` puts both in the same ALSO as the Tools and Grindle's wares, with the way { kind: 'moved',
act: 3, foe | wish } for the card and the check that says the game has them there; savefile's
foundNow carries them (kept in a slot by what they are), and `js/app-map.js withAlso` shows the Act
3 room alone in Act 3 while not had (or once the locket was picked up there), the first one
otherwise, both without a save. The acts rule («What only Act 3 has») now reads a piece's check way
by way: an 'any' is Act 3's only if all its ways are, so the locket keeps Act 1 (its quest) while its
Bone_10 spot says Act 3, and so does the Ladybugs' Tool Pouch (the pin galleries, or Bone_12's Act 3
pickup). A sweep of every pickup in pickups.json by the world its scene puts it in found no other
move (the Cradle Map's machine and Act 3 pickup were two extras already; Bone_18's locket is in
both worlds; Hero's Memento, the Pristine Cores, the Tacks and the Conductor relic are Act 3's own),
and gen-spots now stops on an Act 3-only pickup no mark has. Of the 87 saves, 11 Act 3 ones lack
the Mossberry (shown in Bone_01b); none in Act 3 lacks the locket, so its Act 3 room is the tests'
only.

**The Silkshot's three repairs on the Map** (18 October 2026, Albert: «silkshot lo estamos mostrando
en el mapa? no lo veo»; design/99, all A). The Map had one Silkshot, at the Forge Daughter, and the
Ruined Tool only among the Key items (off at first): a game repaired in Mount Fay (Albert's) showed
nothing there. Read in the game's files with UnityPy: the Ruined Tool (Broken SilkShot) lies in
Shadow_Weavehome; Peak_12's «Webshot Scene» («Repair webshot» FSM: WEB_SHOT_WORKSHOP_MSG, «Repair
the Ruined Tool?», then WebShot Weaver) and the ShopItems «Forge SilkShot» (240) and «Architect
SilkShot» (130) take it (upgradeFromItem Broken SilkShot, requiredItem one Tool Metal; shown once
ForgeDaughterMentionedWebShot or ArchitectMentionedWebShot, which each sets on seeing it on you), and
the first repair uses it up (Amount 0 after), so the other two can't follow. Under_17's «Architect
Scene Control» switches «Architect Scene» (him, his shop) off on ArchitectLeft, after his Tools,
Crest, key and melody: then his version is closed too. `tools/gen-spots.js` writes `VARIANTS` (the
three, by js/how.js TRAPS, each at what takes the Ruined Tool there and with the first Act of the
100% in its room or area: 1, 2, 2) and `LEFT` (a vendor gone for good: the Architect); ALSO holds one
other room per thing, a place the save says it lies, where these are three ways of which the save
says which was taken, so they stay apart, served by the same `withAlso` on the Map. Four marks of one
thing in the red Tools layer: the Ruined Tool (its card naming the three, «See the three»), and each
repair with its version's picture and way. With a save that repaired it, only that place, had (its
savefile silkshot); before, every place, the Architect's crossed when savefile `left` says he's gone,
his shop pin gone too; with none, all four. Progress's row (design/102, all A) says what to do
first («Find the Ruined Tool in Bilewater, then repair it», or «Repair the Ruined Tool» once held),
then each place still open with its price, folded on a phone; its area where to go now (Bilewater,
then the places' areas), and its pin all its marks on the Map at once, the Ruined Tool first. Of the 87 saves: 57 without the Ruined Tool (11 of them in
Act 3 with the Architect gone), 8 holding it, 19 repaired the Original, 4 the Forge Daughter's, none
the Architect's. Checked: npm test, the text audit, check-pack on the 87 saves (all match), the Map in
headless Chrome at 1440 and 390, es and en, in Free mode and five saves, no console errors.

**Places and moves on the Map** (21 October 2026, Albert's choices from the Map's audit, design
phase 2, W2). Read in the game's files (scenes and quest assets with UnityPy, Assembly-CSharp with
dnfile and dncil) and over the 89 files of the author's saves:
- **A wish's reward where the game hands it over.** A quest with `canTurnInAtBoard` 0 whose FSM ends
  it in person in another room than it's taken in (kb/data/game/wishes.json `ends`) gives its reward
  there: Trail's End's Throwing Ring from Shakra in Shadow_24, Fatal Resolve's Pin Badge from the
  Pinstress in Peak_07, Balm for the Wounded's Spool Fragment from Sherma in Ward_09 («Get Spool
  Piece»). `tools/gen-how.js endBy` gives such a way `by` (who, joined through people.json), the Map
  draws it there (`tools/gen-spots.js endScene`) and its card and Progress's row say who gives it and
  where the wish is taken (`howWishBy`). The Growstone (Steel Sentinel Pt2) has no mark: its place is
  the wish's own spot in Coral_37 already.
- **The Vaultkeeper's Melody** is Cardinius's, in Library_08 (the only FSM that sets
  HasMelodyLibrarian), not the Sacred Cylinder's spot in library_10, which keeps its relic mark; its
  way says to bring him the cylinder first (`how.js` way `bring`, `howBring`).
- **What's inside an interior is at its door.** `tools/extract-entrances.py` writes every
  TransitionPoint into kb/data/game/entrances.json (1,386 doors into 519 scenes); `tools/map-point.js`
  puts a point of an interior (a scene with a tilemap and no room on the map) at the door into it in
  the room the Map files it under (js/rooms.js roomOf), for gen-spots and gen-people alike: Plinney and
  the Needle upgrades at his house's door in Bellhart, the Skull Cave's Mask Shard at its door in
  Bone_East_14b, the Bellhome's built furnishings at its door, the Bellway Pilgrim at Bellway_01's door
  in Bone Bottom. An interior with no door in that room keeps the room's point. The Doctor's house
  (Belltown_Room_doctor) was one, at Bellhart's middle by its name; its only TransitionPoint is
  Wisp_03's, at the top of Greymoor («Yarnaby of Greymoor»), so from 30 October `js/rooms.js`
  ENTRANCE files it there: Yarnaby and the Witch Crest are at her door, and the crest's area is
  Greymoor (`tools/gen-collectibles.js` WHERE_AREA: the completionist says Bellhart). The benches and where Hornet wakes keep the game's own pins
  (`toRoom`). The Flea Games' Pale Oil, which had no point, is on the piñata (aqueduct_05_festival
  shares Aqueduct_05's place).
- **Plinney leaves in Act 3.** Belltown's «hanging_bell_house_Pinsmith» opens on (!blackThreadWorld
  && spinnerDefeated) || (savedPlinney && blackThreadWorld); Shellgrave's «Event Control» puts him in a
  battle there while blackThreadWorld, not savedPlinney and sawPlinneyLeft; GameManager.StartAct3 sets
  savedPlinney when he was never met. js/spots.js ALSO now holds what someone takes away (MOVED_BY):
  Plinney's person mark and the four Needle upgrades, each while not had, go to Shellgrave at «Plinney
  Outside» with the check blackThreadWorld and not savedPlinney (17 of the author's Act 3 files: game 1's
  restore points 23 to 34 at two upgrades, the Steel Soul game's 26 to 30 at three). The withAlso rule
  lost a clause (Act 3 and not had) the save checks already say.
- **Moorwing**: Greymoor_08's Boss Scene Loader loads its first arena only while visitedBellhart is
  false; once Bellhart is entered unbeaten it's fought at greymoor_05_boss from Act 2. An ALSO moved
  way with `skipped` (game 1's NODELrestoreData12, restoreData16 and 17 have it there); bosses now go
  through withAlso.
- **PLACES, where a value of the save puts a thing**: the Flea Brew is Grishkin's («Give Brew» at the
  caravan's Greymoor, Blasted Steps and Fleatopia stops, never in the Marrow), so its way is his, not The
  Lost Fleas', and with a save it's at the stop CaravanTroupeLocation names (Greymoor while still 0);
  in Free mode at the three. The Bell Eater's check is its fight (UnlockedFastTravelTeleport, or its
  Journal kill), not bellCentipedeAppeared, which the game sets before the fight; while it has appeared
  and isn't beaten it waits at the Bellway FastTravelNPCLocation names (no save of the author's is
  caught between). savefile `placesNow`.
- **The Herald** shows one spot at a time while his wish is on (each Mr Mushroom NPC's Check: its own
  MushroomQuestFound false and the count reaching its Location Index): TASKS alt, the next spot only
  (no save is caught mid-wish). And Frey's five furnishings are at Frey with their price.
Checked: npm test, the text audit, check-pack on the 88 saves (all match), the Map in headless Chrome
at 1440 and 390, es and en, in Free mode and five saves (early, mid, Act 3 Steel Soul, 100%), no
console errors; each moved mark and its card looked at.

**The Journal by Act, fights that wait for something, how an extra is had** (21 October 2026, the Map
appearance audit, Albert's D25, D27, D28, D29, D16 and D32; design notes in the audit's reports). Read
in the game's scenes with UnityPy and its code with dnfile/dncil (TestGameObjectActivator.Evaluate
sets activateGameObject active when its test passes and deactivateGameObject when it fails):
- **The Journal by Act.** The Journal's mark sat in its entry's first room, the one with the most of
  it, whatever the Act: for 37 of the 192 that was a gauntlet's waves (Beastfly at Deep Docks 2, the
  three Skarr at Hunter's March 2, the Cogworkers at Cogwork Core 1), a room Act 3 has them in only
  (Snitchfly at Bone Bottom) or one Act 3 empties (Gromling and Grom in the Wormways, turned
  Plasmified). `tools/extract-journal-rooms.py` now reads, per entry and room, each enemy's world by
  the nearest switch above it (a TestGameObjectActivator testing blackThreadWorld alone, a
  DeactivateIfPlayerdata on it), its scene's loaders (Hang_04_boss, the Forum's arena, loads only
  before Act 3) or a memory (Act 3), and the BattleScene whose waves alone bring it
  (`SS.journalWhen`); `tools/gen-spots.js` adds the rooms only Act 3 has and the ones
  act3MapUpdated takes away (`js/spots.js JOURNAL`, `JOURNAL_ACT3`, and an XY point per room the Map
  may give). With a save the mark goes where the entry roams in its Act, else to a gauntlet not yet
  won whose waves bring it, else its first room there; an entry no room has before Act 3 says Act 3
  (40, the Coral Tower's, Lost Verdania's, the Abyss's, the Plasmified grubs'). The focus of an
  entry's rooms dims a room the game's Act lacks it in or only a won gauntlet brought it to, and each
  room's card says when it's there.
- **Off the map.** A scene `js/rooms.js roomOf` can't place is given by the rooms that load it or name
  it (a loader, a door), through the ones in between: the Wingmoulds (entry 222, in the Red Memory)
  now have Tut_04, and `SS.sceneHosts` lists every such scene, so Hornet's cocoon in the Bell Eater's
  or Lost Lace's arena goes to the room that leads there (or a door's room for a graph-only interior),
  and its card says the rosaries it holds (HeroCorpseMoneyPool: 463 in the one save of the 89 that
  has a cocoon). No arenas beyond the wiki's 49 gauntlets (D30).
- **What opens a fight** (`js/spots.js OPENS`, savefile `opens`): a boss or gauntlet the game puts
  there only once something holds says so on its card, and with a save whether yours has it: the
  wish taken (the Broodmother, the Far Fields Beastfly whose loader tests it, Gurr, Lost Garmond,
  Tormented Trobbio, the Second Sentinel), Trail's End granted (Greymoor_08's Mapper Sparring Scene
  Loader), the Drifter's Cloak (the Fourth Chorus's loader, hasBrolly), scholarAcolytesReleased (the
  Acolytes' arena in Library_02, which TimePassesElsewhere fills once they're freed; StartAct3 frees
  them). Over the 89 saves no fight is beaten without its opening held.
- **How an extra is had** (`EXTRAS more`): an extra a vendor sells takes its shop entry (js/shop.js:
  Jubilana's Choral Commandment, 180, after The Lost Merchant; Grindle's Psalm Cylinder, 240; Frey's
  five furnishings, with what his shop waits for: the Bellhome entered, a relic sold to Scrounge,
  the Vaultkeeper's collection, the Desk; the Spa's own flag isn't one the site can name, so it's left
  out), and a small table the rest (the Grey, Hero's and Craw Mementos by their fights, the Hunter's
  by Nuu, the Guardian's and Sprintmaster's by their challenges, the Far Fields Rune Harp the speed
  challenge's prize, Shellwood's Weaver Effigy through the Chapel of the Witch after Rite of Rebirth).
  The cards say it in the words Progress already uses (howShop, howBoss, howGift, howChallenge).
- **Objective steps on one point** (`js/spots.js STEPS`, `GOAL_ACT`): the game draws one pin of an
  objective at a time, and the site drew its steps stacked (Tut_03 49, 52, 53; Dock_12 68, 70;
  Cog_Dancers 55, 57; the Abyss 50, 54, 2 px apart). They're one mark now, the first step's key, named
  by the step a save is on, its card listing them in order (complete, current), with an Act from the
  objective's chain: 3 past After the Fall, 2 past The Great Citadel (none done in a save of an
  earlier Act, over the 89).
test/journal-acts.test.js. Checked: npm test, the text audit, check-pack on the 88 saves (all match), and the Map in
headless Chrome over file:// at 1440 and 390, es and en, Free mode and saves of Acts 1, 2 and 3, the
cocoon's and Steel Soul's among them.

**The Map's checks and small fixes** (21 October 2026, the Map audit's phase 2, W3; Albert's picks
D8 to D34 of audit-B/C/D/F/G). Each read in the game's files first and checked over the 88 saves of
the author's folder:
- **The Dead Bug's Purse and the Shell Satchel** (D8): Crawl_01's «Tool Conditions»
  (TestGameObjectActivator, permadeathMode) lays the purse in a normal game and the satchel in Steel
  Soul (the 26 Steel Soul saves hold only the satchel, the 62 others only the purse). The Map drew
  both everywhere and called the satchel an upgrade: now one mark, as Progress (js/data.js replaces),
  the satchel's in a Steel Soul game, the purse's otherwise, its card in Free mode naming Steel Soul's.
- **The Snare Setter** (D9) lies in Weave_14 and is handed to the Caretaker for Silk and Soul: its
  card says so (`mapToolGivenUp`), not that a wish lends it; only the Needle Phial is lent.
- **The Fractured Mask** (D10) lies on the Mottled Skarr's body only once he's dead (Ant_Merchant's
  «Ant Merchant Dead», antMerchantKilled): tools/gen-how.js WHEN, the Curveclaw's rule. Three Act 2
  saves with him alive read the shop now, not «found».
- **A card's area** (D11) is its mark's room's (js/rooms.js areaOf), as the area cards count it; the
  completionist's WHERE stays Progress's. It moves the Curvesickle and the Warding Bell to the Far
  Fields, the Longpin to Shellwood, the Compass to Bellhart.
- **NEEDS takes abilities** (D13): the Threefold Pin lies in a Group of Greymoor_15b that its
  «Needolin Memory» switches on only once the Needolin is played there. Its card and Progress row say
  «Needs: Needolin» while the game lacks it.
- **Acts** (D14, D20): the Ruined Tool is Act 1 (no condition on its pickup; Bilewater through Sinner's
  Road, the wiki), the Silkshot's own; the Diving Bell Key is Act 3 (BallowGivenKey false in every Act
  1 and 2 save), and a door a key opens takes its key's Act when every mark of the key has one
  (Dock_12's door, Act 3; the others keep none).
- **What the completionist's list lacks** (D15), appended last so no index moves: Dock_01's two
  rosary strings (RosaryCacheString, new in 1.0.30000: emptied in every 1.0.30000 save that entered the
  room, absent before; tools/extract-pickups.py's caches now keep each one's point), and Under_20's
  «Silk Grub Large Cocoon», a tenth Silkeater (Act 2, the Architect's chapel; unbroken in the 25 saves
  that entered the room). The generator stops if that list changes.
- **The Skull Tyrant's return** (D26, overturning 11 October): Bonetown's Boss Loader loads
  bonetown_boss while skullKingKilled is false and skullKingWillInvade or skullKingInvaded is true,
  outside Act 3. `tools/gen-spots.js BOSS_BACK` adds a boss mark of its own at Bone Bottom (BOSSES'
  fifth element { of, coming, gone }), had by skullKingKilled; savefile `coming`. With a save it shows
  while coming or once beaten, crossed in Act 3 if unbeaten (the game clears its coming then: 15 Steel
  Soul Act 3 saves); in Free mode its card says it may come back. Over the saves: coming in 9 Act 2
  saves, beaten in 19.
- **Gourmand** (D33): a pickup's own removedBy flag joins its wish item's check (Dust_Chef's «Return
  Pickup» goes with gotPickledRoachEgg, which the first egg sets: two Steel Soul saves had it before
  the wish was done); the Rasher's delivery pin is done by GourmandGivenMeat too. All five dishes
  are marked (21-Oct-2026): the Mossberry Stew where the Druid hands it over (mosstown_02c's «Moss
  Creep NPC», CollectableItemCollect; it was left out as if made from the berries) and the Courier's
  Rasher where Tipp & Pill hand it over in Bellhart (a DeliveryQuestItemStandalone their «Couriers
  Quest Giver» compares, ObjectCompare). Each dish is done by its own GourmandGiven<x> flag too
  (the servant's Get Collected sets one per dish; tools/gen-spots.js GIVEN): a dish handed over is
  no longer held, and the Vintage Nectar's pickup bool is set in no save. Over the 88 saves: the
  five flags set in all 27 with the wish done, none in the 8 with it taken and not done.
- **Pins and rooms** (D34): a map pin falls in the smallest room box within 3 px of it. Last Dive's
  pin is Abyss_05's now (1 px below its box, it was Abyss_09_top's); the same margin files the
  Snail Shamans' three pins under Tut_04, the chapel they stand in (1.6 px from its point), and the
  Mask Maker's delivery under his house, Peak_Mask_Maker. The other pins don't move.
Checked: npm test, the text audit, check-pack on the 88 saves (all match), and the Map in headless
Chrome at 1440 and 390, es and en, in Free mode and six saves (early, Act 2 with the Skarr alive and
dead, Steel Soul before and after the satchel, 100%, Steel Soul Act 3), no console errors.

**Where to hunt** (21 October, design/103, Albert's picks 1 A, 2 B, 3 A). Albert asked whether the
Map shows everything each wish needs. Seven wishes ask for things that only enemies give while the
wish is taken, and the Map had nothing for them but the Wishwall or the giver. `tools/extract-hunts.py`
reads the game's files into kb/data/game/hunts.json: a quest is a thing the game can drop (dropping
it drops its target while it's on), and an enemy placed in a scene (its EnemyJournalRecord) gives
one by its HealthManager's drops (the Craws: Crawbug Clearing), by its corpse prefab's ActiveCorpse
or a SpecialQuestItemVariant under it (the pilgrims' Pilgrim Shawl, the Choir's cloaks, the
Muckroach's guts, the Choristors' and Reeds' Fine Pins), by another prefab it throws (the Hoker's
spines) or by a LifebloodState, which the Needle Phial draws Plasmified Blood from (Advanced
Alchemy; the infected Bone Worms, only in Act 3). Broodfeast's organs come from the kind of Tool
damage on any enemy: nothing to place. The rooms match the Journal's (js/journal-rooms.js) but for a
few variants whose corpse is another. The saves keep nothing per enemy or room (the enemies'
PersistentBoolItem is semi-persistent and never reaches the save, but for a few unique ones); they
keep the wish's count (QuestCompletionData CompletedCount), equal to the thing held in every open
hunt of the 88 saves. So no marks (there's nothing a mark could tick): js/spots.js HUNTS gives each
hunt's Journal entries and rooms, the Wishwall's or giver's card has «Where to hunt: <wish>» for
each one still open, a focus of those rooms (one portrait per room, the most first), and each
room's card says what the enemy gives there and for which wish, with the wish taken «You have
7 of 12» (savefile's carried). Progress's pin of a hunt taken and still short opens the same rooms,
the nearest first. The two Spine Cores stuck in Bone_East_14b's wall (copies of the Hoker's spine,
each with a persistent flag) stay off: in every save Flexile Spines was done before their flags
appear, so it's unverified they count. Checked: npm test, the text audit, the Map and Progress in
headless Chrome at 1440 and 390, es and en, with three saves (Pilgrim Shawls 7 of 12; Ragpelt 7
of 25 and Roach Guts 0 of 10; Choir Cloaks 0 of 16) and in Free mode, no console errors.

**Every wish and objective on the Map, audited** (21 October 2026, Albert: «revisar todas las tasks
para ver si estamos mostrando todo lo necesario en el mapa»; the Hunt wishes whose items drop from
enemies went to their own task). Each of the 74, against what the Map shows for it (its qitem,
wspot or goal marks, its Wishwall or giver, a boss card, another layer), left three wishes with
nothing where they're done: Pain, Anguish and Misery, Final Audience and Hero's Call. No scene
ends them: read in the game's files with UnityPy, their bosses' corpses do, prefabs outside the
scenes (Corpse Tormented Trobbio and Corpse Garmond BlackThreaded EndQuest, Corpse Song Knight
TryEndQuest, once the fight is won and they've spoken). `tools/extract-wishes.py` now reads every
other bundle for an FSM that ends a quest (TryEndQuest added to the actions) and files it under the
scene whose enemy leaves that prefab as its corpse (EnemyDeathEffectsRegular corpsePrefab or
altCorpses): an end marked 'corpse'. `tools/gen-spots.js` puts such a wish where the fight is,
whatever else may end it (Hero's Call's Memento Pickups in Bellway_08, Coral_33, Coral_35 and
Coral_43, which Zaza carries along her trail while Garmond is undefeated), and of several rooms in
the boss's arena (the Second Sentinel's prefab is also its Act 3 resting place, Hang_07's Song Reed
Scene). The Map folds the three places into their boss's card (js/app-map.js WISH_FIGHT, now looked
up by scene and boss: Library_13 has Trobbio and Tormented Trobbio). In all 88 saves of the author's
folder each quest is complete exactly when its boss's flag is set (defeatedTormentedTrobbio,
defeatedSongChevalierBoss, garmondBlackThreadDefeated). Final Audience's «markers left near
Songclave» (Song Knight Trail Quest Parent: a Tracking Object and its trails in Cog_Dancers, Hang_06,
Hang_07, Hang_08, Hang_17b and Song_25) keep nothing in the save: shown while the wish is taken and
not done, their FSM (the tracking_object template) only sets disablePause. Left out. Confirmed
covered: Fastest in Pharloom (the three races are all in Sprintmaster_Cave, its giver's room), Ecstasy
of the End (Flea Games, ended at the festival, where Mooshka offers it), After the Fall (begun by
the Act 3 intro cutscene in Song_Tower_Destroyed, ended by nothing in a room, no pin in the game).

**Every wish's targets, audited from the game** (21 October 2026, Albert: «¿y no habría que revisar
todos los wishes?», after Great Taste of Pharloom showed 3 of its 5 dishes, #166). Each of the 53
wishes (and the 21 objectives' targets) read from the quest assets first (questsystem quests,
mainquests and proxies bundles, UnityPy: each target's Counter, Count and AltTest), then where each
target is had (every reference to it in every scene and prefab bundle), then what the Map marks and
what Progress's pin opens, each check set against the quest's own state in all 88 saves of the
author's folder. What was missing, and is fixed (`tools/extract-wishes.py`, `tools/gen-spots.js`
ASKS, `js/app-progress.js` taskPin, `js/app-map.js` giverMark):
- **Targets the Map marks on another layer, never on the wish's pin** (js/spots.js ASKS, from
  wishes.json targets and counts): Pinmaster's Oil's Pale Oil (any of the three pieces), Berry
  Picking's three Mossberries, The Lost Fleas' five fleas (its FleasCollected Target counts every
  SavedFlea_ bool, Kratt's, Vog's and the giant flea's), Dark Hearts' twelve Black Thread Cores
  (each a saved bool of its own, as many set as the entry's Journal kills in all 33 Act 3 saves:
  the Void Mass layer, whose every core `extract-wishes.py` kills checks), Silk and Soul's Snare
  Setter, the Alchemist's Needle Phial. The pin opens them once the wish is taken, until the save
  has enough (the thing held, or n of the marks had).
- **Ecstasy of the End's three Flea Games** had no marks: targets with no Counter, met by AltTest
  FleaGamesIs<Game>Champion, which PlayerData doesn't keep but computes (Assembly-CSharp getters,
  read with dnfile: highscore > 30, 65, 42). Three qitems at the games' hosts in the festival, with
  the pane's own pictures (AltSprite) and names (FESTIVAL_BOARD_TITLE_*), done by ['min',
  'fleaGames_<game>_highscore', n]. No save is caught mid-festival; the 16 done have all three past.
- **The Lost Fleas was «done» at its Wishwall step** (the completionist's any of Save the Fleas and
  its Pre): three saves have the wish on in the game with 1 and 5 fleas. tools/completionist.js
  WISH_FIX: Save the Fleas only; now it agrees with the game in all 88.
- **Six givers drawn on another mark** (js/spots.js GIVER's third: Plinney, the Couriers, Creige,
  Mooshka at the festival, the Moss Druid, the Pinstress): their wishes' pins and the qitems' «To
  who asks» looked for a giver: mark that isn't drawn, so Pinmaster's Oil had no pin before it was
  taken and the deliveries went to their destination. App.giverMark gives the mark that is them.
- **Dustpens' Void Mass** (Dust_11's two cores, silkFarmAbyssCoresCleared) is normal games only: its
  arena is under «Steel Soul States/Regular» (the 19 Steel Soul saves that entered Dust_11 have none
  of its bools, the 26 others all); it showed in Steel Soul. EXTRAS more.mode 'normal'.

| Wish | What the game asks | Marks before | After | Left unmarked, why |
|---|---|---|---|---|
| The Lost Fleas | 5 fleas (bools) | giver; done at the Pre | the 30 fleas on its pin; done with the quest | |
| My Missing Courier, My Missing Brother, The Wandering Merchant, The Lost Merchant, Balm for the Wounded, Trail's End | a rescue or a meeting (no target) | where the game ends it | same | |
| Pinmaster's Oil | 1 Pale Oil | no pin before, nothing once taken | Plinney, then the 3 Pale Oils | |
| Rite of Rebirth | Twisted Bud | Shadow_20 | same | |
| Infestation Operation | Steel Spines | the Dust Traders (Act 3: lying in the same shack) | same | |
| Final Audience, Fatal Resolve, Hero's Call, Pain, Anguish and Misery | a fight | the boss's card | same | |
| Ecstasy of the End | 3 games, champion | none | 3 qitems at the hosts | |
| Berry Picking | 3 Mossberries | giver | the 7 Mossberries on its pin | |
| Rite of the Pollip | 6 Pollip Hearts | 6 flowers | same | |
| Silver Bells | 8, dropped at random | 14 drop spots | same | the save keeps the count only |
| Alchemist's Assistant | 3 Plasmium, Needle Phial | 3 buds | + the Phial (lent on taking) | |
| Great Taste of Pharloom | 5 dishes | 5 qitems, Rasher's delivery (#166) | same | |
| Advanced Alchemy, Garb of the Pilgrims, Crawbug Clearing, Roach Guts, Fine Pins, Cloaks of the Choir, Flexile Spines | enemy drops | «Where to hunt» | same | enemies keep nothing per room; lists complete against every prefab that drops them |
| Volatile Flintbeetles | 3 Flintgems | 4 qitems (5 places) | same | |
| Broodfeast | organs from Tool kills | none | none | any enemy |
| 7 donations | rosaries, shards | Wishwall | same | nothing to place |
| The Terrible Tyrant, Savage Beastfly, The Wailing Mother, The Hidden Hunter | a trophy | where it drops | same | the Tyrant's return to Bone Bottom drops none |
| Dark Hearts | 12 Black Thread Core kills | Wishwall (Void Masses apart) | the 46 Void Masses (45 Steel Soul) on its pin | |
| 7 deliveries | the courier's load | destination pins | + the Couriers before taking | |
| Bugs of Pharloom | 100 entries seen | Nuu | same | the Journal is its own layer |
| Silk and Soul / Soul Snare | 3 souls, Snare Setter | 3 qitems | + the Snare Setter | no save caught with it taken |
| Fastest in Pharloom | 3 races | the cave | same | all run in Sprintmaster_Cave |
| Passing of the Age | 7 spots | the next spot | same | |
| A Vassal Lost | 3 of 6 spots, Coral_37 | the save's spots | same | |

Not fixed, for Albert: five pilgrim corpses placed in rooms give a Pilgrim Shawl while Garb of the
Pilgrims is on (three hanging sacks in Shadow_08, a glass stand in Arborium_07, rubble in
Bone_East_10); «Where to hunt» goes by Journal entry, so their rooms aren't in it, and a sack's bool
is set whether or not the wish was on. The two Spine Cores in Bone_East_14b's wall stay as noted
above. test/wish-asks.test.js. Checked: npm test, the text audit, check-pack on the 88 saves (all
match), Progress's pins in headless Chrome at 1440 and 390, es and en, with saves before, during
and after each fixed wish and in Free mode, no console errors.

**What posts Final Audience** (30 October 2026, Albert: «Revisa el wish final audience. Ver qué
hace falta para que aparezca»). The Tasks tab listed it on Songclave's Wall with no word of why the
wall didn't have it. Its offer test is `songChevalierQuestReady` (js/quests.js CHAIN when), which no
FSM sets: `GameManager.TimePasses` does (Assembly-CSharp, read with dnfile and dncil), at a bench's
rest, when the wish isn't complete and either `songChevalierEncounters` ≥ 2, `HasMelodyConductor`
and `enclaveLevel` ≥ 2 (Building Up Songclave and 2 of Songclave's board done, at a rest away from
it, the same method), or `songChevalierEncounters` ≥ 1 and the Everbloom held (`HasWhiteFlower`:
Collectables "White Flower"). The encounters count only once the Second Sentinel is woken
(`wokeSongChevalier`, Cog_10's «Song Knight Sleeping»: the tube broken, then 3 "Cog Heart Pieces"
given, Collectables Amount 3 → 0): each rest sends it to Song_25 and Song_27 (fighting beside
Hornet), Song_04 (once its gauntlet is won) and in Act 3 to Song_02, Song_24, Hang_02 and Song_07
(this one with The Wandering Merchant done), and the first sight of it in each adds one, once per
rest (`songChevalierEncounterCooldown`). The wiki (Second Sentinel) asks the melody and the two
Songclave wishes of both ways; the game doesn't, and wins. Of the 94 saves, 14 have it woken, all in Act 3
with the Everbloom; Restore_Points1 has it woken and met 0 (33), met 1 and posted (34), taken (35),
done (36); user4 holds the 3 pieces, not woken. js/savefile.js `sentinel` reads the six fields;
js/app-progress.js OPENS «Song Knight» says the rule and, with a save, the pieces held or the
meetings of how many and what's missing; shown on the road's points, under «More» on its Tasks row
(«Not on its Wishwall yet» in place of who asks, with a save that says so: every OPENS wish now
folds its rule there too) and on the Second Sentinel's card on the Map (App.wishPosts), gone once
posted. Left out: the battle encounters and the Cog_10 body aren't Map marks (the people layer has
only its Act 3 resting spots).

**Rooms a wish shuts** (30 October 2026, Albert: «si voy a la ubicación de Reserve Bind, no puedo
acceder a ese pasillo», with user4). The mark was in the right room and spot: Hang_17b, the Second
Sentinel's arena, where it hands the Reserve Bind over. But that room's only door (entrances.json)
is Hang_08's right1, and Hang_08's «Song_Knight_Wall» (a TestGameObjectActivator testing Song Knight
IsAccepted) keeps «closed» there until Final Audience is taken; user4 hasn't even woken the Sentinel.
The card said «Wish: Final Audience» and nothing of the wall. tools/extract-gating.py now writes
gating.json `doors`: each door a quest-tested wall (one quest, no playerData, a wall that doesn't
save its own state) stands within 3 units of, → [quest, accepted | completable | completed]. Over
the game's 589 scenes: Hang_08 → Hang_17b and Ward_03 → Ward_09 (Balm for the Wounded) shut a room
outright; Song_05 ↔ Song_27 (The Wandering Merchant) is one door of three; Bonegrave → Bone_Steel_Servant
opens once Steel Sentinel can be handed in, which the save doesn't keep (left out). tools/gen-spots.js
gives every mark in a room all of whose doors one wish shuts that wish's opening (OPENS { wish, room,
check }: the Reserve Bind and Sherma's Spool Fragment), not the wish's own place there, and stops if a
fight there lacks it or another room's mark lands there. The card adds «Its room opens once the wish
"…" is taken» (yours: not yet / Wish Promised / Wish Granted) while it isn't had. Albert on the PR:
«no me gusta tanto texto (la gente no se va a parar a leerlo). ¿no sería mejor poner enlace hacia el
wish?». So no card with an OPENS line carries what posts the wish any more (the bosses' neither): a
«See who asks for "…"» button (mapToFirst, as the Witch Crest's) goes to the wish's mark (App.wishFrom,
its Wishwall), unless the card has a way there already (the Second Sentinel's «See the Wishwall»), and
a Wishwall's or a giver's card says what posts each of its wishes not yet taken (App.wishPosts). Then
Albert's «Marca + botón al paso»: the button goes to the next step. For Final Audience before the
Sentinel is woken, that's the Sentinel itself, now a mark of its own in Cog_10 (tools/gen-people.js
DORMANT: the «Song Knight Sleeping» FSM that takes the Cogheart, its point where pickups.json items
gives the Cogheart Pieces; shown while wokeSongChevalier isn't set, through peopleHere; its card the
game's SONG_KNIGHT_TUBE_PROMPT and the pieces held as a count, no met state: Albert, «una guía, no lore»). js/people.js STEP names it
as the wish's first step; the Wishwall's card has the same button while it's shown. Woken, the button
goes to the Wishwall, which counts the meetings. In all 94 saves neither room is entered before its
wish is taken.
test/journal-acts.test.js.

**A guide, not lore** (31 October 2026, Albert: «La gente que entra en nuestra web lo que busca es
una guía, no lore»). Every kind of Map card and every Progress row that quotes the game, swept in
es and en over Free mode and seven saves (Act 1 and Act 2 restore points, user2, user3, user4,
user1 at 100%), each card's text dumped through cardHtml. The Map had almost no lore left (the
dormant Sentinel's flavour line went in PR #212); what it had were states that don't help, long
sentences and repeats. The lore was in Progress's quotes: the Wishwalls' pleas (35 wishes have
one), the Faydown Cloak's and the Bellhome Key's descriptions, the Phantom's Journal entry and the
Caretaker's four lines. Decided in design/03-redesign.md, step 6, «A guide, not lore»; the rule
now: cards and rows say what it is, where, what to do, the game's prompt when it names the action
(quoted), what's missing, the save's state as a count («Defeated 9/25»), a way to the next step;
never flavour text, never a state that doesn't help. test/guide-not-lore.test.js keeps it. Counts
before → after (en; es the same, but for its own words): the met state 40 → 0 (Act 1 save), place
notes 95 → 0 (Free mode), prose counts 1,341 → 0 (100%, as many states now), sentences of nothing
left 33 → 0 (user3; 26 «Nothing left here» states), areas with a zero 31 → 0, the hidden corners'
long note 216 → 0, the Citadel's machines 8, «Had in this room.» 8, «Makes a wish» 13, the bosses'
repeated wish 4, «first» twice 2, Creige's drinks 1 → 0 each; on Progress, quotes in the 51% save
{Tasks 13, Wishwall 7, Inventory 1} → {Tasks 20}, the road's posting paragraphs 8 → 0.

**The Flea Caravan on the Map** (24 October). Albert asked for the caravan itself on the Map, only
at the stop the save has it at. The game has a pin for it: "Flea Caravan Pin" (sprite pin_flea,
the map key's KEY_CARAVAN «Caravana de las pulgas», apart from Vendor and Lost Flea), one under each
stop's room (Bone_10_left, Greymoor_08, Coral_Judge_Arena, Aqueduct_05), each switched off by a
DeactivatePlayerDataTest while CaravanTroupeLocation names another stop, while SeenFleaCaravan is
false, or without the vendor pins (hasPinShop, left out as every pin set). `tools/extract-map.py`
keeps them as PINS of kind `caravan` (here its stop, lit SeenFleaCaravan), last of all so no index
moves; `rooms.js pinsOn` already shows a pin with a `here` only at the save's stop (in Free mode,
the four). The Map draws it as the stations, a layer of its own in Places, on at first (a list
stored before it gets it once, silently), dimmed with «Not met yet» until seen. Over the 88 saves:
35 at 0 (32 not seen yet, 3 seen), 10 at 1, 4 at 2, 39 at 3; SeenFleaCaravan is set exactly when
MetCaravanTroupeLeader is. Checked in headless Chrome at 1440 and 390, en and es, with a save at
each stop, one before the caravan is seen, and Free mode.

**The Map's Act filter, back** (24 October 2026, Albert: «a big and important task would be to be
able to put an Act filter on the Map»; `design/03-redesign.md`, step 6, the Act filter, round
`98`). What killed the first one is fixed at the source: «Up to Act N» shows what can be had by
Act N (not only what first appears in it), and every mark has an Act. Of the 2,066 marks of Free
mode, 541 carry their own (the completionist's, read again on 18 October); the other 1,525 take
their room's first Act, which `tools/gen-spots.js` works out on the game's doors (js/graph.js) as
ROOM_ACT: Act 3 what only Act 3 has (the 18-October rule), Act 1 what the doors reach from Tut_01 or
from a room holding a thing of Act 1 (115 rooms: it proves the room open then, as the Slab's cell),
without a door of ACT2_DOORS, Act 2 the rest. The twelve doors, each with its source: the Grand Gate
and the Phantom's way (the Acts page: Act 2 «begins upon entering the Citadel after defeating the
Last Judge or Phantom»), the Citadel's doors from Bilewater and the Slab, Mount Fay's two and the
Sands of Karak's three (their wiki pages: the Clawline), Wisp Thicket's (the Faydown Cloak), the
Ducts' from Bilewater (opened from within) and the Flea Caravan's to Fleatopia. 308 rooms of Act 1,
189 of Act 2, 46 of Act 3; every area of the Citadel, Mount Fay, the Sands, Wisp Thicket and the
Ducts is Act 2 whole, every other outer area Act 1 whole. A scene the doors don't know takes its
area's (AREA_ACT: the Ventrica hub's station). The run stops if a door's far side is open in Act 1
anyway, and test/room-acts.test.js checks no thing's own Act is earlier than its room's. Act 1 is
generous where an ability of Act 2 opens a corner of an Act 1 area (the Faydown Cloak's ledges):
those things carry their own Act already, and the doors can't say more. Marks by Act in Free mode:
1,111 / 757 / 198. Only the Act fields of js/spots.js changed (ROOM_ACT, AREA_ACT).

**The Inventory's items, audited** (24 October 2026). The game's collectables
(`collectableitems.bundle`, 87 of them) against the screen: the purse, the Relics, the Mementos,
the materials and the upgrades were all there; the keys and three lasting items were not. Added to
the Items shelf, each by how the save says it was had, read over the 88 saves (`js/data.js` ITEMS
`had` / `of`, from `tools/gen-data.js` HELD): the Plasmium Gland, the Materium, the Crawbell, the
Simple Keys (of 4, by where each is had: held plus the doors opened equals it in every save), the
Slab's keys (of 3, one item in the game), the White Key (bought from Jubilana in the Steel Soul game,
whose pickup flag stays false), the Surgeon's, the Architect's, the Diving Bell's and the Bellhome's
keys, and the Craw Summons. A key stays had once spent. Their pictures are the game's
(`tools/extract-item-icons.py`, lossless): the wiki refused its files to scripts that day. No save
holds the Plasmium Gland or the Crawbell, so theirs are the game's own checks, not seen true. Left
out for Albert: the wish deliverables (about 35 things carried for a wish and handed over), the
Cogheart Pieces and the Ruined Tool, the Map & Quill, the Gate Key (the demo's).

**Shakra, and everyone else, where the save has them** (24 October 2026, Albert: «Shakra aparece en
todas las áreas… pero va desapareciendo»; his pick: only where she still is, then the same for every
other person). Shakra's 17 spots all run one FSM template, `mapper_evaluate_location`
(`fsmtemplates_assets_mapper.bundle`), with their area's `SeenMapper<Area>`: its
`SceneTravelerTempEval` sends her away when `MapperLeft<Area>` is set, which
`GameManager.MapperLeavePreviousLocations` sets for every area she's been seen in but the one Hornet
sees her in now, `MapperLeaveAll` for all once her last maps are bought (`ShakraFinalQuestAppear`),
and the template's own "Set Left" states once Hornet's past an area (the Bell Beast for the Marrow,
the Citadel for Hunter's March and the Wormways, the Faydown Cloak for Mount Fay…). Bone Bottom and
Bellhart are rests ruled by their Mapper Control FSMs; Act 3's guard posts in Greymoor_08 and
Shellwood_01 and her Bellhart rest go by `mapperLocationAct3` (`GameManager.TimePasses` draws 1 to
3 once she's been seen in Act 3), and nowhere while Trail's End is taken. `tools/gen-people.js`
SHAKRA writes it, `js/savefile.js peopleHere` says it per save, and the Map shows her only there
(Free mode: all 17). Over the 91 saves: Act 1 between 9 and 13 spots (she's ahead of Hornet in
every area she maps), Act 2 from 1 to 9, Act 3 one place or the two guard posts, and one save
nowhere (her last maps bought, Trail's End not taken yet: she's at Shadow_24). The same sweep over
the People layer (`HAND here`, each spot by its object's and its parents' switches): 29 people now
go by the save spot by spot, six more are gone in Act 3 (or once they leave). Only scripts decide for Garmond,
Mister Mushroom, Seth's other rooms and the Green Prince caged, so those spots stay. The People
(100%) layer and the vendors were looked at and left as they are: they guide to what someone
gives or sells, and hiding them would hide what's missable (Loddie and Lumble leave in Act 3, the
Mottled Skarr when killed, Pebb when Bone Bottom's shop closes). (30 October 2026, Albert's: the
vendors' shop marks now follow the save; their wares keep their own marks, moved where the game
moves them, so nothing missable hides. The Vendors note above.)

**The live link, sturdier** (1 December 2026, Albert's review of the live sync). A file missing
for one tick (the game or Steam Cloud replacing it as it saves) no longer drops the link for good:
`js/live.js watch` says 'lost' only once the misses in a row span 10 s, keeps looking every 12 s
and on coming back to the tab, and is 'live' again (taking the file in) when it's back
(`test/live.test.js`, fake source and timers). Two tabs on the same profile: the one that takes
the save in writes localStorage, and the other repaints on its `storage` event (pharloom.* only,
its preferences aside); if the other tab entered another profile or cleared this one
(`pharloom.saves`' active slot changed), this one reloads, as entering a game does, so it never
shows two games mixed. A save that comes in while the page is hidden keeps its notice until the
page shows again (the latest save's, as `App.gainedLine` reads it then). Checked over file:// in
headless Chrome at 1440 and 390 with a stand-in handle and Restore_Points1's 45% → 55% → 59%;
not yet with the game running and Steam Cloud on.

**The load and the change of tab** (13 December 2026, Albert: «tarda mucho en cargar y/o cambiar de
tab a veces»). Measured with `tools/perf.js` (`npm run perf`, new): headless Chrome on the GPU, a local
HTTP/2 server that gzips and caches as GitHub Pages does, as a desktop (10 Mbps) and as a phone (390
px, the CPU four times slower, a slow 4G), cold, stale (past the ten minutes of `max-age`) and warm,
in Free mode, with a 106% save and with that save and three more profiles. «Sometimes» was how many
profiles you have. The causes, the heaviest first:

1. **The other profiles, read again at every question.** Each `App.game()`, `App.gameMeta()` and
   `activeSlot()` parsed the whole of `pharloom.saves` (every other profile's game, half a megabyte)
   and made the game anew, and the Journal asks two or three times an entry, some 500 a render: of the
   2.3 s a phone took to open it with four profiles, 2 were `js/saves.js read`. A save coming in live
   froze the page as long again (a second on a desktop with the Journal open, half with the Map). Now
   `read` parses the text only when it changes, and all that a render draws shares one reading of the
   game (`App.oneReading`, `js/app-saves.js`), which no painter may change.
2. **The map's sheets, decoded in the page's thread.** Drawn first from an `<img>`, the fine one (4096 ×
   3162, Your game's backdrop) stopped everything for 240 ms just after the screen showed, 950 on the
   phone, at every load with a save; the coarse one 70 and 250 as the Map first opened. `img.decode()`
   and `createImageBitmap(img)` still decode it there; a bitmap made from the file's bytes doesn't
   (`js/app-map.js sheet`), with the same pixels. Over file://, where `fetch` is refused, it stays as
   it was. And the backdrop is composed on a canvas in memory: on the graphics card, the whole sheet
   went up to it first for a few rooms.
3. **The Map's marks, made and searched over and over.** Progress built a map of the 2,800 marks by key
   for every row and group, and `App.mapHas` walked the list: now one, kept with the list
   (`App.mapApi.byKey`). The list itself, half of the first visit to the Map, Progress, the Journal or
   the Inventory, is made when the page is at rest after loading (`js/app-boot.js`).
4. **Each screen styled and laid out twice.** `--title-half`, set on the screen, is passed down to
   every node in it; now it's on the frame's line, the one that reads it.
5. **Combat's scripts**, 35 KB gzipped and 25 ms of the phone's time in every load, for a screen that's
   hidden: out of the page until it comes back (`js/app.js OFF`, `test/boot.test.js`).

From the click to the next frame, in ms (the median, and the worst):

| Opening | Free mode, phone, first | One save, phone, first | Four profiles, desktop, first | and again | Four profiles, phone, first | and again |
|---|---|---|---|---|---|---|
| Map | 578 (604) → 391 (415) | 382 (413) → 158 (159) | 622 (624) → 70 (71) | 64 (69) → 43 (47) | 2,286 (2,309) → 152 (174) | 139 (144) → 80 (99) |
| Progress | 446 (473) → 159 (185) | 381 (416) → 109 (111) | 645 (646) → 45 (46) | 103 (107) → 24 (28) | 2,438 (2,470) → 114 (115) | 315 (318) → 64 (74) |
| Journal | 297 (328) → 246 (256) | 589 (747) → 84 (91) | 1,085 (1,112) → 34 (35) | 578 (598) → 24 (26) | 4,339 (4,497) → 83 (89) | 2,194 (2,212) → 63 (72) |
| Reelbugs | 334 (387) → 155 (164) | 532 (554) → 142 (166) | 716 (724) → 58 (60) | 176 (188) → 38 (41) | 2,752 (2,850) → 144 (164) | 622 (634) → 96 (106) |
| Inventory | 438 (505) → 234 (247) | 498 (506) → 207 (208) | 676 (684) → 85 (92) | 114 (115) → 47 (50) | 2,538 (2,544) → 217 (218) | 365 (398) → 123 (148) |
| Crest | 176 (188) → 155 (165) | 164 (176) → 118 (140) | 70 (72) → 45 (52) | 42 (46) → 27 (30) | 176 (186) → 143 (150) | 105 (111) → 68 (78) |

Of the 360 changes measured on each side (the desktop in Free mode and with one save too), 107 took
more than 200 ms before and 14 now, 57 more than half a second and none now. The load, with one save:

| | Screen shown | Longest with nothing answering | At rest |
|---|---|---|---|
| Desktop, warm | 172 (174) → 150 (163) | 243 (247) → under 50 (55) | 419 → 148 at most |
| Desktop, cold | 931 (941) → 906 (962) | 266 (266) → 57 (98) | 4,117 → 1,276 |
| Phone, warm | 726 (731) → 632 (642) | 942 (996) → 200 (203) | 1,671 → 960 |
| Phone, stale | 1,822 (1,862) → 1,718 (1,792) | 966 (973) → 147 (165) | 3,560 → 2,816 |
| Phone, cold | 8,097 (8,221) → 7,263 (7,291) | 969 (997) → 200 (235) | 29,799 → 10,203 |

In Free mode the load changes little (phone cold 7,958 → 7,255, warm 571 → 511), and the marks made at
rest are a block of some 150 ms on the phone after it. The layout shift isn't touched: 0.129 or 0.018
on a cold desktop, as the first paint comes before the screen or with it (15 times of 20 now, 10
before), 0.196 on the phone.

Checked: the page's HTML the same after each of 543 steps (every button of every screen, the search,
the language, back and forward, the links) in Free mode and three saves against `dev`'s, with the
shared game frozen, so that a painter changing it would throw; 168 screenshots of every tab, over http
and file://, the same but for one level in 255 in the backdrop (composed in memory, it rounds the faint
layer its own way) and what `dev` differs from itself from one run to the next (a mark's picture on
the Map); `check-pack`, 93 of 93.

**Four heavy profiles, and the Map with everything on** (16 December 2026, Albert: how the site does
for a user with four big saves, loading and moving round, and what makes it worse, «showing everything
on the map»). Four games at 100 to 106% (680 KB in `localStorage`) cost the same as one: the load and
every change of tab within a few ms of one profile's (the fix above holds). The worst case is the Map
with every layer on and «Show Completed»: 2,544 marks where a 100% game shows 75 by default. Measured
with headless Chrome as above, the clicks and moves sent to the page itself (scripts kept out of the
repo); the median step, desktop / phone:

| | Before | Now |
|---|---|---|
| A layer switched | 264 / 1,035 ms | 97 / 312 ms |
| A step of the wheel, closer | 103 / 224 ms | 49 / 83 ms |
| A step of a drag, whole map | 138 / 124 ms | 42 / 66 ms |
| A step of a drag, close up | 25 / 64 ms | 16 / 30 ms |
| Back to the Map from another tab | 220 / 823 ms | 152 / 581 ms |

1. **A switch drew the whole screen again** (`js/app-map.js paintScreen`): now, when nothing but the
   marks, the area names and the legend changed, only the marks whose HTML changed are made, the rest
   kept as they are. Checked against a whole render after every switch of the legend (layers, groups,
   Acts, names, whole map, show and hide all, only the 100%, a mark picked, zoomed in): the same
   marks, names and legend.
2. **Opacity on each disc, plate and picture of a mark had**, and its tick moved by a transform: each
   one a piece of its own for the browser, sorted out again at every frame. The disc and the plate dim
   their paints (`fill-opacity`, `stroke-opacity`), the tick is drawn in place (`TICK_AT`). On screen
   the same but for the inner half pixel of a dimmed disc's rim (its fill no longer under it); the
   pictures keep their opacity (no paint of their own to dim).
3. **Every mark placed again at every step of a move**: with over 800 marks, the SVG and Hornet slide
   whole while a drag moves the view (`.mp-move`, on its own layer) and are drawn at the view when it
   ends. Close up, a slide past what's laid out draws it again. A zoom slid and scaled whole too until
   19 December (below).
4. **Things on one point grouped by a walk through every group** (`arrange`): by cells now, the same
   groups (`test/map-heavy.test.js` checks it against the walk).

**The zoom with every layer on** (19 December 2026, Albert: with «Show all», the marks' size changes
during a zoom, most of all closer). Scaled whole with the slide, the pins went from 21 to 48 px in six
steps of the wheel, blurred (the layer was scaled as a picture) and snapped back to 25 once it ended.
Now a zoom sets the view and, at each step, gives the marks in it their size and pushes all of them
apart as at rest, writing only the ones in view (`zoomMarks`); the zoom's levels (the caches and walls,
the other waters) show at the step that reaches them. Measured in headless Chrome, Free mode at 1440
and 390: the same size during a zoom as after it, and 0 px moved when it ends. Pushing only the marks
near the view was tried and left: a crowd's pushes carry far, and 5% of the marks then moved up to
16 px at the end. The cost, `npm run perf -- map --layers all` with the four saves, median (worst)
step, desktop / phone:

| | Before | Now |
|---|---|---|
| A step of the wheel, closer | 49 (177) / 84 (226) ms | 64 (113) / 180 (691) ms |
| A step of the wheel, back | 63 (104) / 168 (564) ms | 60 (105) / 191 (491) ms |

The drags, the layers and the rest as before.

Left: Hornet's glow (a `filter`) makes the browser sort out every piece of the page at each frame of a
slide, most of what the phone's drag still takes (66 ms; 16 without it); building the 2,544 marks the
first time (1.3 s on the phone, a freeze of 1.2 s when the site opens straight on such a Map); and the
first visit on a slow phone (7.5 s, the network's). The Map as it starts, and every other screen, as
before.

Seen and not touched: «Songclave» on the whole Map at 1440, hidden for being over a neighbour's name when the
Map opens by its tab, shows in most loads of the Map's own address: the names are measured again on
`document.fonts.ready` (js/app-map.js), which can resolve before their typeface has begun to load.

Weighed and left: keeping each screen drawn until its data changes (what's left of a change is mostly
the layout of what shows, which showing it again does anyway); `content-visibility`, as no one list is
what costs; and drawing Your game before the other screens' scripts come: on the live site they're
among the last of the files to arrive, so it's about 1.1 s of 8 on a slow 4G and 0.2 on a common one,
but only with no save, as a save's Your game needs the Map's and Progress's code. Still slow: the first
visit ever on a slow 4G, nearly all of it the scripts' 720 KB; a visit past the ten minutes of GitHub
Pages' `max-age`, which asks for the 80 files again (1.7 s against 0.6 on that 4G); the Map in Free mode
on a phone, its 2,800 marks («The Map with every mark shown», step B); and the 3.4 MB of the fine
sheet for Your game's backdrop alone, now behind everything else.

**Your run** (21 December 2026, feat/run-story; design/150-run-story-study.md, Albert's picks A, A, A,
A). A mode of the Map: the thread through the rooms in the order Hornet first walked in (the save keeps
it, `pharloom.trail`), and with the game's Auto Saves added (a multiple-file pick, each kept only if it
belongs to the save, cut down to a few hundred bytes in `pharloom.story`) the map as the game had it at
each one, played an Auto Save a second, each moment with the thing's picture and game name, the area,
the hours, the %, the day and what came since the one before. Checked against all four of Albert's
saves and all 83 Auto Saves: each folder's own kept, none of another game's. Left: Portuguese and
Russian for its strings (the languages engine, PR #333, wasn't merged when it was built).

