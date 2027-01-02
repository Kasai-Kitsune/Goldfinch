# SILVERFINCH

A single-player 3D spy campaign shooter

SILVERFINCH is the name of the game. **GOLDFINCH** is the satellite in the story.

## The game

You are Agent Crow. An orbital strike platform called GOLDFINCH is for sale, and the MERIDIAN syndicate is buying. Follow it through three acts and nine missions: a dam on the White Sea in 1986, a Siberian ground station and bunker in 1997, a freighter in a storm, and a temple in Cuba in 2001. Face Colonel Barros and billionaire Silas Kane.

- **Nine missions, three acts:** Cold Water, Cold Storage, Cold Departure, Frozen Signal, Deep Freeze, Cold Cargo, Green Hell, Launch Control, GOLDFINCH.
- **Three clearances:** Agent, Case Officer and Deep Cover. Higher clearances add objectives and make enemies sharper and more numerous.
- **Objectives, not kill counts:** alarm bells, agent tanks, missile crates, uplink dishes, drone guns, coolant pumps and more. Some tasks fail the mission if you do them wrong.
- **Stealth that listens:** guards see and hear. The silenced FN 57 carries a few metres; a rifle carries across the yard. Officers run for the alarm box, and reinforcements arrive until the alarm timer ends.
- **Eleven weapons**, from the silenced FN 57 to the Velox PDW, plus gadgets: keycards, door decoder, covert modem, camera and remote mines. Every level hides one weapon cache.
- **The Ops Watch:** press Tab to pause and open mission status, arsenal, briefing, field manual and options.
- **An original score:** eighteen cues, written for SILVERFINCH, that follow the missions, the alarm, both bosses and the final collapse.
- **Touch controls:** the game switches to a phone/tablet layout by itself (or add `?touch=1`): analog stick, drag-to-look, and on-screen fire, aim, use, reload, jump, crouch, switch, detonate and pause buttons.
- **Tracker badges:** Merciful, War Criminal, Ghost, Pacifist, Untouchable, Deadeye and Headhunter are earned at mission end and saved with your records.
- **Records** for each mission and clearance (best time, kills, accuracy) are saved in the browser.

## Controls

| Input | Action |
| --- | --- |
| W A S D | Move |
| Mouse | Look and aim |
| Left click | Fire the weapon or gadget |
| Right click | Aim down sights (scope on the sniper rifle) |
| R | Reload |
| F | Interact: doors, decoders, terminals, hostages, pickups |
| Shift | Sprint (loud) |
| C | Crouch (toggle) |
| Q / E | Lean left / right |
| G | Detonate armed remote mines |
| 1–9, mouse wheel | Switch weapon or gadget |
| Space | Jump |
| Tab | Open or close the Ops Watch (pause) |
| Touch | On phones and tablets (or with `?touch=1`): left stick to move, drag the view to look, buttons for fire, aim, use, reload, jump, crouch, weapon switch, mine detonator and pause |

## How it is built

- three.js r170 and Vite, plain JavaScript. The world and weapons are built from primitives, textures are drawn on a canvas, and sound effects are synthesised with WebAudio.
- Characters are real skinned meshes. Bodies are generated offline with Google's GNM body model (Generative aNthropometric Model; code at github.com/google/GNM, weights at huggingface.co/google/gnm-v4, both under the Apache License 2.0) and dressed by `tools/gnm/`: clothing, helmets, goggles, balaclavas, masks and gear hide the body-model surface. The 22 variants (soldiers, officers, heavy troopers, crew, mercenaries, scientists, hostages, ally, Voss, Colonel Barros, Silas Kane and Crow) are written as compact `GFCH` files to `public/models/chars/` and loaded by `src/game/chars.js`. Every variant shares the same 49-bone rig: rig v2's 25 game bones (fingers and toes included) plus Google's 24 limb twist helper bones (a swing-twist deformation in `src/game/character.js`), and runs on procedural animation (`src/game/character.js`): distance-driven gait with two-bone leg IK so planted feet stay put, two-bone arm IK for two-handed aiming, and lite verlet ragdoll physics on death (`src/game/ragdoll.js`). Male bodies are the default; named characters get their own designs (Col. Barros, Silas Kane, Voss, Dr. Volkov, Nadia Kuznetsova with a female body), and Crow is built from the uploaded rigged body mesh.
- The 49-bone rig, the Google 88-joint skin weights mapped onto it and the arm-down rest pose live in `tools/gnm/rig25.py`. Crow's body is built from the uploaded Google-rigged mesh (`tools/gnm/build_crow.py`); all other variants use the same rig and pose with per-character GNM body types and procedural clothing (`tools/gnm/build_characters.py`, `tools/gnm/charkit.py`).
- GNM is used only as an offline tool. The game ships the meshes it generated, not the GNM code or weights, so there is no licence copy to bundle. GNM is credited by name, licence and link on the in-game credits screen and in this README.

## More

- `DESIGN.md` — design dossier: research notes, mission list, technical plan, score map, deployment.
- `LICENSE` — Apache License 2.0.
