# SILVERFINCH — Design Dossier

*A single-player 3D spy campaign shooter built for the browser, in the lineage of GoldenEye 007 (N64, 1997) and its DS remake (2010).*

## 1. Research notes

### GoldenEye 007 (Rare, N64, 1997)
- **Structure:** 9 missions / 20 levels following the film plus original stages. Three difficulties — Agent, Secret Agent, 00 Agent — change more than numbers: higher difficulties **add objectives** (and remove body armour at 00). Every level has one "core" objective plus clearance-specific extras.
- **Objectives, not kill counts:** missions require several discrete tasks (install a modem, copy a key, protect scientists, photograph a screen, defuse bombs, bungee jump). Some tasks fail the mission if done wrongly (killing civilians, destroying the wrong equipment).
- **Level design:** "Mario 64 ethos" applied to FPS — compact sandboxes with multiple routes, optional rooms, secrets and gadgets. Pacing alternates loud levels (Dam, Runway) with quiet ones (Facility, Surface). Opening fly-by cinematics, pre-mission M briefings and Q gadget notes.
- **AI:** guards see and hear; vision and hearing are separate sensors. Weapons have loudness values (silenced FN 57 is quiet, rifles and explosions carry). Guards patrol, investigate noises, call reinforcements, can surrender when badly hurt, run to alarms, strafe and fire bursts. Civilians freeze, flee or cower.
- **Combat feel:** hitscan weapons with positional damage (headshots, limbs), auto-aim by default plus manual aim mode, lean left/right, crouch, reload button, dual-wield in places. Health and armour never regenerate; the bars appear only when hit or on the watch.
- **Interface:** ammo counter bottom-right; pause opens the **Q Watch** (mission status, inventory, objectives, options). Briefing dossier before each mission; debrief with time and stats after.
- **World:** destructible cameras, alarms, glass, crates; bullets leave holes; gadgets (keycards, door decoder, covert modem, camera, mines, detonator).

### GoldenEye 007 (n-Space, DS/DSi, 2010)
- Modernised retelling of the same plot with the Daniel Craig-era cast. 15 single-player stages, all rebuilt for handheld, plus a mission-select hub.
- **Controls:** stylus aim with a touch HUD (reload, weapon, interact) or buttons-only mode; ADS zoom, sprint, quick weapon switching, close-quarters strikes, context interactions for keypads and keycards.
- **Systems:** regenerating health when in cover in the main campaign (a hybrid of the N64 bars and modern shooters), stronger stealth affordances, alternate routes, an always-visible map, enemy-triggered explosives, a tank sequence, and 6-player local/Wi-Fi multiplayer with a Golden Gun mode.
- **What the remake teaches:** readability on small screens, clear objective waypoints, instant weapon feedback, and a short, punchy objective list per stage.

### What we keep, what we modernise
| GoldenEye idea | SILVERFINCH implementation |
| --- | --- |
| Difficulty changes objectives | Agent / Case Officer / Deep Cover — 4 objectives per mission, extra objectives and stronger, sharper, more numerous enemies at each tier |
| Mission briefings, fly-by intros | Dossier screen (Deputy Director + Technical Services notes, tips, objective matrix), 3D fly-by intro card, debrief with stats, tracker badges and "Next mission" |
| Ops Watch pause menu | Live Ops Watch overlay: Status / Arsenal / Briefing / Controls / Options |
| Auto-aim + manual aim + lean + crouch | Auto-aim cone (scalable), RMB aim, Q/E lean, C crouch, PC mouse + WASD, and on touch devices an analog stick, drag-to-look and an action button cluster |
| Silenced vs loud weapons | Per-weapon loudness drives guard hearing; patrols, alarm runners, reinforcements, cameras and alarms |
| Health + armour, no regen | 100 health + 100 armour, armour pick-ups, medkits, no regeneration |
| Destructible world | Bullet holes, shatterable glass, **shootable crates** (bullets or explosions), explosive barrels, agent tanks, shootable alarms, cameras, comms arrays, drone guns, uplink dishes |
| Gadgets | Keycards, padlocks, Door Decoder, Covert Modem, Remote Mines + detonator, camera-gadget objectives |
| Hostages & civilians | Bound hostages (Dr. Volkov, Nadia Kuznetsova) that run out to safety when freed; scientists flee or cower; killing Nadia fails the mission |
| Hand-built sandboxes | Nine original levels across three acts, each with its own palette, weather, geometry, enemy roster and objective chain |
| Weapons & hidden caches | Eleven weapons: FN 57-S (silenced start; FN 57 without the suppressor), Kestrel P9, Tundra .44, Sokol 7, Adler K4, Wasp 9, Gnat, Sniper Rifle, Shotgun, Automatic Shotgun, Velox PDW. Mission loadouts and enemy drops, plus one hidden weapon cache and shell boxes tucked into side rooms on every level |
| Enemy roster | Soldiers, officers (run for the alarm), armoured heavies (Wasp 9), mercenaries (faster, alarm runners on Isla Ceniza), snipers, shotgunners, scientists, hostages, scripted allies, and two bosses (Col. Barros, Silas Kane) with their own bark lines |
| Save progress | Per-level completion records per difficulty, unlocked mission select, best time and stats in localStorage |

## 2. Original game

**Title:** SILVERFINCH. The orbital strike platform at the heart of the story is **GOLDFINCH**. The player is **Agent Crow**, CIA. **Voss** is Crow's old partner, who sold GOLDFINCH to the highest bidder. **Technical Services** equips Crow; **Deputy Director Hale** runs the operation. Enemy syndicate **MERIDIAN**, fronted by billionaire **Silas Kane** and guarded on Isla Ceniza by **Col. Barros**. Software engineer **Nadia Kuznetsova** wrote half of the GOLDFINCH software and is held by MERIDIAN; **Dr. Volkov** is the chief chemist at the Arkhangelsk plant.

**Acts and missions** (objective markers: ★ core, A–D as shown in the briefing matrix)
1. **Act I — Arkhangelsk, USSR, 12 March 1986 (loud → quiet → loud)**
   - **01 COLD WATER — Byeloye More Dam.** Silence four alarm bells, shoot the padlock to open the checkpoint gate, install the covert modem (CO) and intercept the pump-room data backup (DC), then bungee jump from the crest platform.
   - **02 COLD STORAGE — Byeloye Chemical Plant No. 7.** Enter the yard, sabotage both pressurised agent tanks, free Dr. Volkov from the holding cell (CO), install the modem in the control-room mainframe (DC), escape through the ventilation shaft. Gas tanks and wood crates are shootable.
   - **03 COLD DEPARTURE — Arkhangelsk Military Airfield.** Destroy both MiG fighters on the apron, level the fuel depot (CO), photograph the missile crates with the camera gadget (DC), then board the transport plane.
2. **Act II — Zarya, Siberia, 8 November 1997**
   - **04 FROZEN SIGNAL — Zarya Ground Station.** Abort the satellite uplink at the array console (this triggers the alarm), destroy the backup generator (CO), install the modem in the comms hut (DC), take the keycard and enter the bunker blast door.
   - **05 DEEP FREEZE — Zarya Bunker, Sub-level 2.** Free Nadia Kuznetsova from the holding block (do not hit her), destroy the guidance core (CO), install the modem at the archive terminal (DC), escape by the emergency lift.
   - **06 COLD CARGO — MV Kestrel, ice harbour, 23:40.** Board over the stern gangway in a rain storm, plant the tracker on the guidance crate amidships, knock out the foredeck comms array (CO), install the modem in the radio room (DC), leave by the launch boat.
3. **Act III — Isla Ceniza, Cuba, 14 March 2001 (climax)**
   - **07 GREEN HELL — Outer trail & Ceniza temple.** Reach the temple courtyard, destroy the three automated drone guns (CO), photograph the launch schedule at the command post (DC), enter the temple.
   - **08 LAUNCH CONTROL — Ceniza Sub-level 4.** Cross the magma gallery, take the launch key from Col. Barros (boss fight, Velox PDW), destroy the coolant pumps (CO), install the modem in the data vault (DC), escape by the service tram.
   - **09 GOLDFINCH — La Cuna, caldera.** Destroy the GOLDFINCH command core, which starts a timed collapse (118 / 94 / 76 s by difficulty) while Voss escapes by helicopter; neutralise Silas Kane (CO), destroy both uplink dishes (DC), and reach the lift before the cradle falls.

## 3. Technical plan
- Three.js r170 + Vite, built with relative asset paths (`base: './'`) so one bundle runs at a domain root or under a GitHub Pages sub-path. Custom AABB collision and hitscan ballistics, skinned character meshes built with Google's GNM body model (`tools/gnm/`, Apache License 2.0, credited on the credits screen; dressed with procedural clothing and gear, one shared 49-bone rig (rig v2's 25 game bones plus Google's 24 twist helper bones, all variants including Crow's Ops Watch avatar) with IK-grounded gait, two-handed aim and lite ragdoll on death) with hit zones (head / torso / legs), an Ops Watch 3D avatar for Crow, DOM HUD, WebAudio synthesis for sound effects, a recorded score decoded through WebAudio with a synth fallback, procedural canvas textures (no external art beyond the GNM-built character meshes, the bundled fonts and the score files).
- Level code is data + builder: every mission exports `{ id, code, act, name, location, date, music, surface, briefM, briefQ, tips, objectives, loadout(diff), build(w) }`. Shared prefabs (watchtowers, crates, trucks, computers, lamps, hostages, snow/rain FX, cliffs) live in `src/levels/common.js`.
- World runtime (`world.js`): builders for walls/boxes, doors with locks/decoders, alarms, cameras, agent tanks, barrels, crates, glass, padlocks, pickups, targets, triggers, laser-free interact system, waypoints; raycast shared by gunfire, enemy sight and drone guns.
- AI (`enemy.js`): patrol → suspicious → search → combat / alarm-run / surrender states, noise and sight perception, group alerts, reinforcement waves, scripted movers (hostages, Voss/kane scripted events), boss type with the Velox PDW and custom lines.
- Look: cold Cold-War cinema. Low-poly readable architecture, heavy atmospheric fog, film grain, muted cold palette + signal-red hazards + gold GOLDFINCH accents.
- Type: Bebas Neue (titles), Barlow Semi Condensed (UI/body), Share Tech Mono (data).
- Signature: the Ops Watch overlay and a gold iris/gun-barrel style title treatment.
- Verification: headless Playwright flows in `tools/flows/` (one functional flow per mission reaching MISSION COMPLETE, plus campaign UI, AI/combat, difficulty tiers, UI screens, spatial validity plus real-AI patrol displacement of every spawn/patrol/pickup in all 27 level×difficulty builds, cache collection and firing, hostage-escort and crate-break checks, a real-keyboard walk check to every mission's gated exit, progression and save persistence, responsive layout checks at 390×780 / 800×450 / 1024×600 / 1280×720, a production-bundle smoke test, a music flow that checks every recorded cue (title, briefing, nine missions, alarm, both bosses, final descent, debrief, failed, credits, synth fallback), and `tools/regress.sh` to run them all).

## 4. Score
Eighteen original cues, mixed to −14 LUFS, are stored as Ogg Opus (128 kb/s VBR) in `public/audio/` and decoded through WebAudio. `src/engine/audio.js` maps logical track names to files. `playMusic(name)` sets the base track for a screen or mission; `setCue(name)` and `clearCue(name)` layer cue tracks over it. Cue priority: descent (3) > boss (2) > alarm (1). If a file cannot be fetched or decoded, the built-in step sequencer plays a synth fallback for that name, so the game still has music.

| Cue | File | Plays on |
| --- | --- | --- |
| Goldfinch | `goldfinch.ogg` | Title screen, mission select, main-menu screens |
| Eyes Only | `eyes-only.ogg` | Mission briefing (dossier) |
| Byeloye More | `byeloye-more.ogg` | 01 COLD WATER — Byeloye More Dam |
| Quiet Plant | `quiet-plant.ogg` | 02 COLD STORAGE — Chemical Plant No. 7 |
| Scramble | `scramble.ogg` | 03 COLD DEPARTURE — Arkhangelsk airfield |
| White Static | `white-static.ogg` | 04 FROZEN SIGNAL — Zarya Ground Station |
| Sub-level Two | `sub-level-two.ogg` | 05 DEEP FREEZE — Zarya Bunker |
| MV Kestrel | `mv-kestrel.ogg` | 06 COLD CARGO — MV Kestrel |
| Ceniza | `ceniza.ogg` | 07 GREEN HELL — Isla Ceniza |
| Sub-level Four | `sub-level-four.ogg` | 08 LAUNCH CONTROL — Ceniza Sub-level 4 |
| The Cradle | `the-cradle.ogg` | 09 GOLDFINCH — La Cuna |
| The Keyholder | `the-keyholder.ogg` | Boss cue — Col. Barros enters combat (mission 08); ends when he falls |
| The Philanthropist | `the-philanthropist.ogg` | Boss cue — Silas Kane enters combat (mission 09); ends when he falls |
| Final Descent | `final-descent.ogg` | Mission 09 — GOLDFINCH core destroyed, timed collapse begins (outranks the boss cue) |
| Alarm Raised | `alarm-raised.ogg` | Cue — alarm active on any mission; ends when the alarm times out |
| Operation Complete | `operation-complete.ogg` | Mission debrief (success) |
| Operation Compromised | `operation-compromised.ogg` | Mission failed screen |
| Extraction | `extraction.ogg` | Credits screen |

The source masters were supplied as AAC `.m4a` files in the first upload of the GitHub repository (commit `3871d5cf`, repository root). They were converted with
`ffmpeg -i "<Track>.m4a" -map_metadata -1 -c:a libopus -b:a 128k -vbr on -application audio public/audio/<slug>.ogg`
and the masters were removed from the tree to keep the repository lean; `git show 3871d5cf:"<Track>.m4a"` retrieves any of them.

## 5. Repository and deployment
- `main` holds the game source (`src/`, `index.html`, `public/`), the dev and verification tools (`tools/`), this dossier and the Apache-2.0 licence.
- `.github/workflows/deploy.yml` builds the game on every push to `main` and on manual dispatch (Node 22, `npm ci`, `npm run build`) and publishes `dist/` to GitHub Pages with the official Pages actions. Pages → Build and deployment → Source must be **GitHub Actions**.
- Live site: `https://kasai-kitsune.github.io/Silverfinch/`
- Local: `npm install`, `npm run dev` (port 3000), `npm run build`, `npm run preview`.
- `tools/regress.sh` runs the Playwright flows against the dev server on port 3000 (`node tools/drive.mjs tools/flows/<name>.mjs` runs one flow; the Playwright package is a devDependency).
