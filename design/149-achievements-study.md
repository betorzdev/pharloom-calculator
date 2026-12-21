# The achievements: what the game has, what the files say, and where they'd go

Researched on 21 December 2026 for the step that adds the game's achievements to the site.
Why (Albert, from the visits of 13 to 21 December): 45% of the players who load a save are
already at 100% or more and keep coming back to the Map, Reelbugs and the Journal; their next goal
is the achievements, which the site doesn't show. Players also drop `shared.dat` into the import
by mistake (40 `import-bad` events with `notSave` / `shared` this month), and `shared.dat` is
where the game keeps the achievements. The options were drawn in
`149-achievements-variants.html` (deleted once chosen: its seed carried Albert's saves). Albert
chose A in all five (§10), and it's built (§9; design/00-study.md §9, «The achievements»).

Every fact here was read on this machine: the game installed (patch 1.1.33404, Steam, Linux), its
text dump (`kb/data/all_text.json`, pinned to 1.1.33339), its Achievements List asset and icon
atlases (UnityPy, as `tools/extract-item-icons.py`), its code (`Assembly-CSharp.dll`, the IL read
with `dnfile` + `dncil`: no decompiler on the machine), the wiki (`Achievements (Silksong)` and
`Save Data (Silksong)`, fetched today), Albert's `shared.dat` and **all 97 save files** of his
folder (the four profiles, their `.bak` and pre-patch copies, and the 83 restore points).

## 0. The short version

1. **56 achievements**: 52 of the base game and 4 of Sea of Sorrow, in the order of the game's own
   Achievements List (`dataassets/achievementslist.asset`). **18 are hidden** (the list's `Type`
   1). The text dump names 62: the other six never fire (§2).
2. **The game ships every icon**: 268 px sprites in `achievement_icons_hornet.spriteatlas` and its
   `_patch` (Sea of Sorrow), extractable as the item icons are. The base game has no grey (locked)
   copy: the four DLC ones do, and show the locked look is the icon desaturated and darkened.
3. **`shared.dat` records them**: same cipher as a save, `{ "pairs": [{ "Key", "Value" }] }`, a
   key set to `"1"` per achievement earned, appended in the order they were earned (no dates).
   `js/savefile.js`'s `unwrap()` reads it today; `read()` rejects it as `notSave`.
4. **Every one of them can also be derived from a profile save**, from fields the site mostly
   reads already. Checked over the 97 files: each achievement in Albert's `shared.dat` is derived
   true in at least one of them, and none is derived where `shared.dat` lacks it.
5. **They're account-wide, never per profile.** `shared.dat` is one per Steam folder, the union of
   every profile ever played there (deleted ones too). A profile save says what *that* game did;
   only `shared.dat` says what the account has, which is what Steam shows.
6. **Ten are only awarded at an ending** (the five endings' and the five challenges': Completion,
   Speed Completion, Speedrunner, Steel Soul, Steel Heart). Speed Completion is **100% and an
   ending with `playTime` at most 108 000 s (30 h)**, read from the code: so "12 h 54 min left and
   12% to go" can be followed from the save.

## 1. Sources

| What | Where | Read how |
|---|---|---|
| The list, its order, hidden flag, icon | `Hollow Knight Silksong_Data/StreamingAssets/aa/StandaloneLinux64/dataassets_assets_assets/dataassets/achievementslist.asset.bundle` (MonoBehaviour "Achievements List": `achievements[{ PlatformKey, Type, Icon }]`) | UnityPy, fallback version 6000.0.50f1 |
| The icons | `atlases_assets_assets/sprites/_atlases/achievement_icons_hornet.spriteatlas.bundle` and `achievement_icons_hornet_patch.spriteatlas.bundle` | UnityPy, by the list's `Icon` path ids |
| Names and conditions | `<KEY>_NAME`, `<KEY>_DESC` in the EN_Achievements sheet of the dump | `kb/data/all_text.json` |
| How each is awarded | `GameManager.CheckCompletionAchievements`, `CheckBellwayAchievements`, `CheckTubeAchievements`, `CheckMapAchievements`, `CheckHeartAchievements`, `CheckSilkSpoolAchievements`; `HeroController.AddToMaxHealth`, `AddToMaxSilk`, `AddToMaxSilkRegen`; `ToolItemManager.ReportToolUnlocked`, `ReportCrestUnlocked`; `FullQuestBase.TryEndQuest`; `MateriumItemManager.CheckAchievements`; `AchievementHandler.AwardAchievementToPlayer`; `DesktopPlatform.PushAchievementUnlock` / `IsAchievementUnlocked` | IL of `Managed/Assembly-CSharp.dll` |
| Quests that award one | `quests.bundle`: a quest's `awardAchievementOnComplete` | UnityPy over every `dataassets` bundle |
| The rest (bosses, endings, people) | PlayMaker FSMs in the scenes | not read: derived from the save's flags and checked against `shared.dat` |
| The wiki | `Achievements (Silksong)` (52 base, 4 Sea of Sorrow, Xbox art gallery), `Save Data (Silksong)` (the shared keys) | `?action=raw`, 21-Dec-2026 |

## 2. The list

The game's order is its Achievements List's; the wiki groups them by kind (Tools, Silk Skills,
Mask Shards, Spool Fragments, Crests, Silk Hearts, Bosses, Fleas, Bellways and Ventrica Stations,
Miscellaneous, Challenges, Endings; Sea of Sorrow apart). "After an ending": awarded only when an
ending plays. The last column is §5's derivation in short.

| # | Key | Name (en / es) | Condition, the game's words | Hidden | After an ending | In Albert's shared.dat | From the profile save |
|---|---|---|---|---|---|---|---|
| 1 | `FIRST_TOOL` | Equipped / «Equipada» | Acquire your first Tool |  |  | yes | a Tool in `Tools` (not a Silk Skill) |
| 2 | `ALL_TOOLS` | Arsenal / «Arsenal» | Acquire all Tools |  |  | yes | every non-Skill Tool unlocked in `Tools` (61 per mode since 1.1: see §5) |
| 3 | `FIRST_SILK_SKILL` | Bound / «Enlazada» | Bind your first Silk Skill |  |  | yes | a Silk Skill in `Tools` |
| 4 | `ALL_SILK_SKILLS` | Woven / «Tejidas» | Bind all Silk Skills |  |  | yes | the 6 Silk Skills in `Tools` |
| 5 | `FIRST_CREST` | Claimed / «Reclamado» | Claim your first Crest |  |  | yes | a Crest besides the Hunter unlocked in `ToolEquips` |
| 6 | `ALL_CRESTS` | Consumed / «Blasonada» | Claim all Crests |  |  | yes | the 8 base Crests unlocked in `ToolEquips` (7 before 1.1) |
| 7 | `FIRST_MASK` | Protected / «Protegida» | Acquire 4 Mask Shards |  |  | yes | `maxHealthBase` above 5 |
| 8 | `ALL_MASKS` | Masked / «Enmascarada» | Acquire all Mask Shards |  |  | yes | `maxHealthBase` 10 (shards: `(maxHealthBase - 5) * 4 + heartPieces` of 20) |
| 9 | `FIRST_SILK_SPOOL` | Restored / «Restaurada» | Acquire 2 Spool Fragments |  |  | yes | `silkMax` above 9 |
| 10 | `ALL_SILK_SPOOLS` | Extended / «Ampliada» | Acquire all Spool Fragments |  |  | yes | `silkMax` 18 (fragments: `(silkMax - 9) * 2 + silkSpoolParts` of 18) |
| 11 | `ALL_SILK_HEARTS` | Regenerated / «Regenerada» | Acquire all Silk Hearts |  |  | yes | `silkRegenMax` 3 |
| 12 | `ALL_MAPS` | Cartographer / «Cartógrafa» | Acquire a map of each area |  |  | yes | the `Has<Area>Map` flags: 33 (28 before 1.1), or `mapAllRooms` |
| 13 | `BELLWAYS_FULL` | Connected / «Conectada» | Open all of Pharloom's Bellways |  |  | yes | the ten `Unlocked<X>Station` flags |
| 14 | `BELLWAY_MELODY` | Bonded / «Vinculada» | Learn the Beastling Call | yes |  | yes | `UnlockedFastTravelTeleport` |
| 15 | `TUBES_FULL` | Transported / «Transportada» | Open all of the Citadel's Ventrica Stations |  |  | yes | the six `Unlocked<X>Tube` flags |
| 16 | `JOURNAL_HALF` | Keen Hunter / «Cazadora hábil» | Grant Nuu's wish |  |  | yes | quest `Journal` completed (`QuestCompletionData`) |
| 17 | `JOURNAL_FULL` | True Hunter / «Auténtica cazadora» | Receive the Hunter's Memento |  |  | yes | `nuuMementoAwarded` |
| 18 | `FLEAS_HALF` | Flea Finder / «Buscadora de pulgas» | Rescue half of Pharloom's lost fleas |  |  | yes | 15 of the 30 fleas (`SavedFlea_*` and the special ones, js/collectibles.js) |
| 19 | `FLEAS_ALL` | Fleafriend / «Pulgosa» | Rescue all of Pharloom's lost fleas and receive their final gift |  |  | yes | the Egg of Flealia unlocked in `Tools` (the final gift) |
| 20 | `DEFEATED_BELLBEAST` | Liberated / «Liberada» | Defeat the Bell Beast |  |  | yes | `defeatedBellBeast` |
| 21 | `DEFEATED_LACE_1` | Pharloom's Welcome / «Bienvenida a Telalejana» | Defeat Lace in Deep Docks |  |  | yes | `defeatedLace1` |
| 22 | `DEFEATED_SONG_GOLEM` | Servant / «Sirviente» | Defeat Fourth Chorus |  |  | yes | `defeatedSongGolem` |
| 23 | `DEFEATED_WIDOW` | Fanatic / «Fanática» | Defeat Widow |  |  | yes | `spinnerDefeated` |
| 24 | `DEFEATED_LAST_JUDGE_1` | Judge / «Jueza» | Defeat the Last Judge |  |  | yes | `defeatedLastJudge` |
| 25 | `DEFEATED_COGWORK_DANCERS` | Last Dance / «Último baile» | Defeat the Cogwork Dancers |  |  | yes | `defeatedCogworkDancers` |
| 26 | `DEFEATED_TROBBIO` | Tragedian / «Trágico» | Defeat Trobbio |  |  | yes | `defeatedTrobbio` |
| 27 | `DEFEATED_LACE_2` | White Knight / «Caballera blanca» | Defeat Lace in the Cradle | yes |  | yes | `defeatedLaceTower` |
| 28 | `DEFEATED_PHANTOM_1` | Grey Ghost / «Espectro gris» | Defeat Phantom | yes |  | yes | `defeatedPhantom` |
| 29 | `DEFEATED_FIRST_SINNER` | Heretic / «Hereje» | Defeat First Sinner | yes |  | yes | `defeatedFirstWeaver` |
| 30 | `DEFEATED_CORAL_KING` | Tyrant / «Tirano» | Defeat Crust King Khann | yes |  | yes | `defeatedCoralKing` |
| 31 | `DEFEATED_FLOWER_QUEEN` | Seed / «Semilla» | Defeat Nyleth | yes |  | yes | `defeatedFlowerQueen` |
| 32 | `DEFEATED_HUNTER_QUEEN` | Diva / «Diva» | Defeat Skarrsinger Karmelita | yes |  | yes | `defeatedAntQueen` |
| 33 | `DEFEATED_GREEN_PRINCE` | Lamenter / «Lamentador» | Defeat the Clover Dancers | yes |  | yes | `defeatedCloverDancers` |
| 34 | `FIRST_WISH` | Granted / «Concedido» | Grant your first wish |  |  | yes | any wish (not a main quest) completed |
| 35 | `GOURMAND_WISH` | Glutton / «Glotón» | Satiate the Grand Gourmand |  |  | yes | quest `Great Gourmand` completed |
| 36 | `SHAKRA_FINAL_QUEST` | Trail's End / «Final del camino» | Grant Shakra's wish |  |  | yes | quest `Shakra Final Quest` completed |
| 37 | `GARMOND_FINAL_QUEST` | Hero's Call / «Se buscan héroes» | Defeat Lost Garmond | yes |  | yes | quest `Garmond Black Threaded` completed |
| 38 | `PINSTRESS_WISH` | Fatal Resolve / «Determinación fatal» | Defeat Pinstress | yes |  | yes | quest `Pinstress Battle` completed |
| 39 | `EVA_FINAL_QUEST` | Entwined / «Enredada» | Bind Eva | yes |  | yes | `HasBoundCrestUpgrader` (Sylphsong) |
| 40 | `BELLHOME` | Resident / «Residente» | Acquire your own Bellhome |  |  | yes | `BelltownHouseUnlocked` |
| 41 | `CITADEL_SONG` | Harmonious / «Armoniosa» | Learn the Citadel's Threefold song |  |  | yes | `HasMelodyArchitect`, `HasMelodyLibrarian` and `HasMelodyConductor` |
| 42 | `WHITE_FLOWER_GAINED` | Remembrance / «Remembranza» | Claim the Everbloom from within a distant memory | yes |  | yes | Collectable `White Flower` (the Everbloom) |
| 43 | `ENDING_A` | Weaver Queen / «Reina Tejedora» | Defeat Grand Mother Silk and bind her power | yes | yes | yes | `CompletedEndings` bit 1 |
| 44 | `ENDING_C` | Snared Silk / «Atadura de seda» | Defeat Grand Mother Silk and entrap her with the Soul Snare | yes | yes | yes | `CompletedEndings` bit 4 |
| 45 | `ENDING_D` | Twisted Child / «Niña retorcida» | Defeat Grand Mother Silk while cursed | yes | yes | yes | `CompletedEndings` bit 2 |
| 46 | `ENDING_E` | Sister of the Void / «Hermana del vacío» | Defeat Lost Lace and free Pharloom | yes | yes | yes | `CompletedEndings` bit 8 |
| 47 | `HERALD_WISH` | Passing of the Age / «Cambio de era» | Grant the Herald's wish and finish the game | yes | yes | yes | quest `Mr Mushroom` completed (finds: `MushroomQuestFound1..7`) |
| 48 | `COMPLETION` | Completion / «Finalización» | Achieve 100% game completion and finish the game |  | yes | yes | an ending and `completionPercentage` 100 or more (see §6) |
| 49 | `SPEEDRUN_1` | Speedrunner / «A toda mecha» | Complete the game in under 5 hours |  | yes | yes | an ending and `playTime` 18000 s or less (certain only while `playTime` is still under it) |
| 50 | `SPEED_COMPLETION` | Speed Completion / «Finalización veloz» | Achieve 100% game completion and finish the game in under 30 hours |  | yes | yes | an ending, 100% and `playTime` 108000 s or less (§6) |
| 51 | `STEEL_SOUL` | Steel Soul / «Alma de acero» | Finish the game in Steel Soul mode |  | yes | yes | an ending and `permadeathMode` 1 |
| 52 | `STEEL_SOUL_FULL` | Steel Heart / «Corazón de acero» | Achieve 100% game completion and finish the game in Steel Soul mode |  | yes | yes | an ending, `permadeathMode` 1 and 100% (§6) |
| 53 | `BAY_DEFEAT_BLUEBLOOD` | Marauder / «Merodeador» | Defeat Captain Blueblood |  |  | yes | `defeatedBayTownAssault` (the site's Captain Blueblood check) |
| 54 | `BAY_DEFEAT_ANGEL` | Daughter of the Depths / «Hija de las profundidades» | Defeat Plasmidia | yes |  | yes | `defeatedBlueAngel` |
| 55 | `BAY_GET_SUB` | Voyager / «Viajera» | Acquire the Seaswimmer |  |  | yes | `UnlockedBaySubmersible` |
| 56 | `BAY_GET_MEMENTO` | Angler / «Faenante» | Receive the Reeler's Memento |  |  | no | the Reeler's Memento; read as 60 reelbugs in `ReelbugsDeposited` (its save name unseen) |

**In the text, not in the list** (never shown, never awarded): `MATERIUM_FULL` (Materialist,
"Record all items in the Materium": the code still calls it, from
`MateriumItemManager.CheckAchievements`, but `AwardAchievementToPlayer` drops a key its list
lacks), `MEMENTO_FULL` (Momentous), `HEART_OF_PHARLOOM` (Pharloom's Heart, "Acquire all other
trophies": the PlayStation platinum, no icon in the atlas), `ENDING_ANY` ("(Ending Generic)"),
`SONGSHRINE_FIRST` (Awoken) and `ENDING_B` (Strung to Serve). Their icons are in the atlas for some
(`materium_full`, `memento_full`, `bell_first`, `ending_A`, `ending_all`, `speed_run2`,
`arts_full`, `bellway_half`): cut achievements.

**Hidden** (`Type` 1, 18): Bonded, White Knight, Grey Ghost, Heretic, Tyrant, Seed, Diva,
Lamenter, Hero's Call, Fatal Resolve, Entwined, Remembrance, the four endings, Passing of the Age,
Daughter of the Depths. The game shows a hidden one not yet earned as `HIDDEN_ACHIEVEMENT_TITLE`
«Secreto» / "Secret" and `HIDDEN_ACHIEVEMENT` «Este logro está oculto» / "This achievement is
hidden", with its `hidden` sigil. The wiki's Save Data page marks Servant (Fourth Chorus) secret
too and Daughter of the Depths not: **the game wins**.

**Sea of Sorrow made four harder** (the wiki's trivia): Arsenal, Consumed, Cartographer and True
Hunter now count its Tools, the Seafarer Crest, its maps and its Journal entries. The code checks
the count at each pickup, so whoever earned them before 1.1 keeps them (Albert did, at 1.0).

**Text oddities to copy as they are** (the rules: the game's text, its typos too): the Spanish
`COMPLETION_DESC` drops "and finish the game" («Consigue completar el juego al 100 %»); the Spanish
`DEFEATED_FIRST_SINNER_DESC` adds "and bind her power" («… y enlaza su poder»), the English
doesn't; Speed Completion says "under 30 hours" and the code takes 30 hours exactly too (`<=`).

## 3. The icons

- 56 sprites of 268 x 268 px, one per achievement, the game's art: a framed emblem, each kind with
  its colour (the Sea of Sorrow ones teal). 144 sprites in the two atlases in all (each twice: the
  sprite and its packed copy), with the cut ones (§2), a `hidden` sigil, blanks
  (`completion_blank`, `boss_blank`, `crest_blank`, `ending_blank`, `blank_coloured`) and
  `achievement_patch_grey__*`: the locked look of the four DLC ones.
- **The base game has no locked copy**: the four grey ones are the colour ones desaturated and
  darkened, which the site's `--missing-art` filter (`grayscale(1) brightness(0.4)`) matches
  closely enough to draw every locked one the same way, from the colour sprite.
- **Extractable in one command**, as `tools/extract-item-icons.py` does: load the list asset and the
  two atlases, take each entry's `Icon`, save `assets/icons/achievements/<key>.webp`, lossless, at
  its size (about 45 KB each; 2.9 MB the 63 drawn for the variants page). A
  `tools/extract-achievement-icons.py`, added to `npm run refresh`'s steps. The site draws them at
  48 to 112 px: smaller than their pixels, as the rule asks.
- The wiki has them too (`Achievement SS <Name>.png`, 64 px; the Xbox art in higher resolution),
  but the game's are the source and larger.

## 4. `shared.dat`

**The file.** Beside the profiles, one per Steam folder
(`~/.config/unity3d/Team Cherry/Hollow Knight Silksong/<SteamID3>/shared.dat` on Linux;
`…\AppData\LocalLow\Team Cherry\Hollow Knight Silksong\<id or default>\` on Windows), with a
`shared.dat.bak`. The same header and AES as a save: `js/savefile.js` `unwrap()` returns its JSON,
`{ "pairs": [{ "Key": "FIRST_TOOL", "Value": "1" }, …] }`. A missing key is 0. Albert's holds 59
pairs:

- **55 achievements**, every one but Angler, **in the order earned** (FIRST_TOOL first, the four
  Sea of Sorrow ones last): the file appends. No date, no profile.
- `RecPermadeathMode` 1: Steel Soul unlocked on the title screen.
- `MapPinVisibilityState`: the Map's pin mode (0 pins and key, 1 pins, 2 neither).
- **Menu style unlocks** (`MenuStyleUnlock.Unlock`): `COMPLETED_STEEL` (written at an ending in
  Steel Soul, beside the achievement) and, most likely, the endings' keys, which the menu styles
  share with the achievements: `ENDING_B` (Strung to Serve, no achievement) can only come from there.

**How it's written** (`AchievementHandler.AwardAchievementToPlayer`, then
`DesktopPlatform.PushAchievementUnlock`): an achievement is pushed only if its key is in the list
and the platform doesn't already have it; pushing sets it in Steam (or GOG) **and** in
`shared.dat` (`RoamingSharedData.SetBool(key, true)`). So:

- On Steam, **`shared.dat` can lag Steam**: an achievement Steam already had (earned on another
  PC with cloud saves off, or before the file was lost) isn't written again. Steam Cloud syncs the
  file (the folder has `steam_autocloud.vdf`), so for most players it matches Steam.
- With no online platform (DRM-free, GOG offline), `IsAchievementUnlocked` reads `shared.dat`
  itself: there it *is* the record.
- Xbox (Game Pass on PC) and consoles go through their own platform (`XBoxConsolePlatform`): not
  this file. Whether the Game Pass container has an equivalent wasn't checked (no such install).
- The game never re-fires achievements from a save (`CheckAllAchievements` is empty in this build).

**Per profile or shared**: all 56 are the account's. `shared.dat` is the union of every profile
ever played in that folder; a profile save says only what that game did. On Albert's folder:
Save 1 (107%, 68 h) shows 51 of 56; the account has 55 (Speedrunner from Save 2, Steel Soul and
Steel Heart from Save 3, Speed Completion from Saves 3 and 4 as they were at 1.0).

## 5. What a profile save says

Read over all 97 files with the site's own reader (`js/savefile.js` `read()` and `game()`), plus
a handful of `playerData` fields it doesn't keep yet. The rules (column "From the profile save" in
§2), from the code where it awards, from the save's flags where an FSM does:

- **Counts at pickup** (`QueueAchievementProgress` / `UpdateAchievementProgress`): masks
  `(maxHealthBase - 5) * 4` of 20 (plus `heartPieces` for the shards held), spools
  `(silkMax - 9) * 2` of 18 (plus `silkSpoolParts`), Silk Hearts `silkRegenMax` of 3, Bellways the
  ten `UnlockedDocksStation`, `UnlockedBoneforestEastStation`, `UnlockedGreymoorStation`,
  `UnlockedBelltownStation`, `UnlockedCoralTowerStation`, `UnlockedCityStation`,
  `UnlockedPeakStation`, `UnlockedShellwoodStation`, `UnlockedShadowStation`,
  `UnlockedAqueductStation`, Ventrica the six `UnlockedSongTube`, `UnlockedUnderTube`,
  `UnlockedCityBellwayTube`, `UnlockedHangTube`, `UnlockedEnclaveTube`, `UnlockedArboriumTube`,
  maps `PlayerData.MapCount` of **33** (`mapAllRooms` counts as 33).
- **Tools** (`ReportToolUnlocked`): unlocked Tools that aren't Silk Skills (`Type` 3) against all
  of them. Today that's **61 in each mode**: Dead Bug's Purse and Shell Satchel are one or the
  other (no normal save has the Satchel, no Steel Soul save the Purse), and Sea of Sorrow added
  Saltpillo, Linecaster, Salt Satchel, Deep Pearl and Trextant (56 before 1.1). A replaced Tool
  (Curveclaw after the Curvesickle) stays unlocked in the save and counts.
- **Crests** (`ReportCrestUnlocked`): unlocked Crests that aren't hidden (Cloakless, Cursed) and
  are a base version (not `Hunter_v2`, `_v3`, `Seafarer_v2`): eight with the Seafarer. The first
  Crest besides the Hunter (given at the start) is Claimed.
- **Wishes**: five quests award theirs on completion (`awardAchievementOnComplete`): `Journal`
  (Keen Hunter), `Great Gourmand`, `Shakra Final Quest`, `Pinstress Battle`, `Garmond Black
  Threaded`; the first non-main quest completed is Granted.
- **At an ending** (`CheckCompletionAchievements`): Steel Soul if `permadeathMode` > 0; Completion
  if `completionPercentage` >= 100; Steel Heart if both; Speedrunner if `playTime` <= 18 000;
  Speed Completion if 100% and `playTime` <= 108 000. Who calls it isn't in the C# (an FSM of the
  ending sequence does), so it runs at each ending.
- **The rest from flags**, each matched against `shared.dat` on the 97 files: the bosses' `defeated*`
  flags (the same js/spots.js reads for the Map), the endings' `CompletedEndings` bits, the Sylphsong
  (`HasBoundCrestUpgrader`) for Eva, `BelltownHouseUnlocked`, the three melodies,
  `UnlockedFastTravelTeleport`, the Everbloom, `nuuMementoAwarded`, the fleas (15, then the Egg of
  Flealia, which is the final gift), the quest `Mr Mushroom` for the Herald (its progress in
  `MushroomQuestFound1..7`), and Sea of Sorrow's `UnlockedBaySubmersible`,
  `defeatedBayTownAssault` and `defeatedBlueAngel`.

**The check** (`/tmp` scripts, not kept): for each of the 97 files the 56 were derived; the
union over the files is exactly the 55 of `shared.dat` (nothing derived that it lacks, nothing in
it underived). Per file the counts are believable: each profile's restore points climb with it, the
speedrun profile (Save 2: an ending at 3.1 h, 15%) is the only one with Speedrunner, Save 3
(Steel Soul, an ending at 100% and 19.1 h) the one with Steel Soul, Steel Heart and Speed
Completion. Note `user4.dat` holds another player's game since 14 December
(memory `slot4-is-a-players`): its derivations are its own, not Albert's account's.

## 6. What a save can't say for sure

- **Completion, Speed Completion and Steel Heart** need 100% *at* the ending. The save keeps the
  endings seen and today's completion, not the completion at each ending: a game that ended at 93%
  and reached 100% later hasn't earned them until it ends again. The site can say "at 100%: finish
  the game" when the save is at 100% and doesn't know which ending came last; with `shared.dat`,
  it knows.
- **Speedrunner** is certain from a save only while `playTime` is still at most 5 h; past that, a
  game with an ending may or may not have had it. `shared.dat` settles it.
- **Speed Completion's clock** is exact: `playTime` only grows, so `108 000 - playTime` is the time
  left, and the completion still to go is `100 - completionPercentage`. Past 30 h it's out of reach
  for that game: "only in a new game".
- **Angler**: the Reeler's Memento's save name wasn't seen (no save has it); read as the 60
  reelbugs given until one does.
- **Cartographer**: the game counts 33 maps; the site's `MAP_FLAGS` lists 34. Which one the game
  leaves out isn't known (its map getters are built at runtime); a save with all 34 or with 33
  and the achievement would tell. At 1.0 it was 28.
- **Marauder's flag**: the site's Map takes Captain Blueblood's defeat as `defeatedBayTownAssault`
  (the town assault); the restore points show it set at `PRE_ARMADA` (63.9 h), before
  `bayPirateBossFinalEncountered` (64.3 h, `UPGRADED_SEAFARER`). In `shared.dat` the achievement
  comes after Voyager and before Daughter of the Depths, which fits either. If Marauder is the
  armada's final fight, the flag is `bayPirateBossFinalEncountered` with
  `bayPirateBossDefeated_posX` set: a save between the two would tell.
- **A dead Steel Soul game** (`permadeathMode` 2) can't end, so its Steel Soul ones are lost to it.

## 7. Accepting `shared.dat` in the import

Today `read()` finds JSON without a `playerData` and says `notSave`; the import's hint tells the
player to pick a profile instead. To take it:

- **Reading**: `read()` (or a sibling, `readShared()`) recognises `Array.isArray(json.pairs)` and
  returns `{ ok: true, shared: { keys, steel } }`: the keys of the Achievements List set to `"1"`
  (the rest ignored: map pins, menu styles), and `RecPermadeathMode`. Nothing else leaves the
  file.
- **Pairing**: `shared.dat` names no account and no profile, and the browser's picker gives the
  file's name, never its folder. So the site can't tell which profiles it goes with. The honest
  pairing is **one `shared.dat` for the site** (`pharloom.shared`, kept like a slot, with the
  file's date), shown with whichever profile is open, and removable. Two Steam accounts on one
  browser is the rare case; the plaque says which file it is.
- **The import**: the same "Choose file" takes it, alone or with a profile (`multiple`); dropped
  alone, the site says it read the achievements, not a game, and opens them. The `import-bad`
  `shared` events would become a new success (an `import-shared` event: a feature only this site
  has may carry its own, beside the events it mirrors from the sibling).
- **Following it**: the live link watches one file handle per slot; a second handle for
  `shared.dat` would follow new achievements (the game rewrites it on each), optional.

## 8. The strings, both languages from the game

| Use | Key | en | es |
|---|---|---|---|
| The screen or card | `MAIN_ACHIEVEMENTS` (also `SCREEN_ACHIEVEMENTS`) | Achievements | Logros |
| A hidden one | `HIDDEN_ACHIEVEMENT_TITLE`, `HIDDEN_ACHIEVEMENT` | Secret; This achievement is hidden | Secreto; Este logro está oculto |
| Each one | `<KEY>_NAME`, `<KEY>_DESC` | as §2 | as §2 |
| Steel Soul | `STEEL_SOUL_NAME`, `MODE_STEEL` | Steel Soul | Alma de acero |
| Time | `GAME_COMPLETE_TIME` | TIME | TIEMPO |
| On Switch | `UI_MENU_ACHIEVEMENTS_ALT` | Feats | Hazañas |

What the site says around them ("left in this game", "in a new game", "h left of 30 h", the
`shared.dat` plaque) has no game text: written for the context, both languages.

## 9. Building it (built on 21 December 2026, as below)

- `tools/extract-achievements.py` (the game-art step of `npm run refresh`): the list (keys, order,
  hidden) into `kb/data/game/achievements.json` and the pictures into `assets/icons/achievements/`
  (128 px, lossless); `tools/gen-achievements.js` (`npm run data`) makes `js/achievements.js` of it
  with the dump's `{ es, en, key }` names and conditions.
- `js/feats.js`: §5's rules. `read(pd)` keeps in the slot (`game().feats`) the flags and two
  counters nothing else kept (`heartPieces`, `silkSpoolParts`, the stations and tubes, the melodies,
  the Herald's finds, `UnlockedFastTravelTeleport`, `nuuMementoAwarded`, `BelltownHouseUnlocked`,
  `UnlockedBaySubmersible`, `mapAllRooms`, the bosses' flags); `state(game, meta)` says each one's.
- `js/savefile.js readShared()`; the import takes shared.dat (`js/app-saves.js`), and so does the
  tab's own button (`js/app-feats.js`), kept once as `pharloom.shared`.
- `npm run check-pack`: with a `shared.dat` in the folder, each achievement it has must be earned in
  one of the saves (one earned and missing from it is a warning: Steam had it, or the save is
  another account's). On Albert's folder (94 saves as check-pack lists them): 55 and 55.
- The tab as chosen; `docs/guide.md` and the plan (§9 of `00-study.md`) updated.

## 10. The decisions (Albert chose A in all five)

Each with Albert's saves (Save 1: 107%, 68 h; Save 3 as it was at 1.0: Steel Soul, 88%, 17 h;
Free mode), `shared.dat` added or not, at 1440 and 390.

1. **Where they live**: (A, recommended) a fourth card in Progress, beside the road, the 100% and
   Tasks: no new tab, the phone's nav stays as it is, Your game stays calm. (B) their own tab.
   (C) the card plus one line on Your game (icon and count) under the completion.
2. **The list**: (A, recommended) what's left in this game first, sorted by how near it is (each
   with its count and bar, its place and pin, or its time), then what only a new game can earn,
   then the earned ones as a shelf of icons. (B) the game's own grid, in its order. (C) every row,
   grouped by kind.
3. **Secret ones**: (A, recommended) shown, tagged «Secreto». (B) hidden as the game hides them,
   with a button to show.
4. **The 30 hours**: (A, recommended) a clock card over the list while Speed Completion is still
   reachable: time left of 30 h, the time and 100% bars, and what the same run earns. (B) only in
   its row.
5. **`shared.dat`**: (A, recommended) as Steam: earned is the account's, the save says what's left.
   (B) this game's, and what another game earned marked in the shelf. (C) this game only, no
   `shared.dat`.
