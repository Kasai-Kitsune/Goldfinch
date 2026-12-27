# GOLDFINCH

A single-player 3D spy campaign shooter for the browser, in the lineage of GoldenEye 007 (N64, 1997) and its DS remake (2010).

**Play now:** https://kasai-kitsune.github.io/Goldfinch/ — desktop browser, keyboard and mouse.

## The game

You are Agent Wren (07) of MI6. An orbital strike platform called GOLDFINCH is for sale, and the MERIDIAN syndicate is buying. Follow it through three acts and nine missions: a dam on the White Sea in 1986, a Siberian ground station and bunker in 1997, a freighter in a storm, and a temple in Cuba in 2001. Face Colonel Barros and billionaire Silas Kane.

- **Nine missions, three acts:** Cold Water, Cold Storage, Cold Departure, Frozen Signal, Deep Freeze, Cold Cargo, Green Hell, Launch Control, GOLDFINCH.
- **Three clearances:** Agent, Secret Agent and 00 Agent. Higher clearances add objectives and make enemies sharper and more numerous.
- **Objectives, not kill counts:** alarm bells, agent tanks, missile crates, uplink dishes, drone guns, coolant pumps and more. Some tasks fail the mission if you do them wrong.
- **Stealth that listens:** guards see and hear. The silenced PP7 carries a few metres; a rifle carries across the yard. Officers run for the alarm box, and reinforcements arrive until the alarm timer ends.
- **Eleven weapons**, from the silenced PP7 to the RC-P90, plus gadgets: keycards, door decoder, covert modem, camera and remote mines. Every level hides one weapon cache.
- **The Q-Watch:** press Tab to pause and open mission status, arsenal, briefing, field manual and options.
- **An original score:** eighteen cues, written for GOLDFINCH, that follow the missions, the alarm, both bosses and the final collapse.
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
| Tab | Open or close the Q-Watch (pause) |

## Run it locally

```
npm install
npm run dev       # http://localhost:3000
npm run build     # production site in dist/
npm run preview   # serve dist/ on port 3000
```

## How it is built

- three.js r170 and Vite, plain JavaScript. The world and weapons are built from primitives, textures are drawn on a canvas, and sound effects are synthesised with WebAudio.
- Characters are real skinned meshes. Bodies are generated offline with Google's GNM body model (Generative aNthropometric Model; code at github.com/google/GNM, weights at huggingface.co/google/gnm-v4, both under the Apache License 2.0) and dressed by `tools/gnm/`: clothing, helmets, goggles, balaclavas, masks and gear hide the body-model surface. The 22 variants (soldiers, officers, heavy troopers, crew, mercenaries, scientists, hostages, ally, Voss, Colonel Barros, Silas Kane and Wren) are written as compact `GFCH` files to `public/models/chars/` and loaded by `src/game/chars.js`; each enemy gets its own 20-bone skeleton and procedural animation (`src/game/character.js`). Male bodies are the default; named characters get their own designs (Col. Barros, Silas Kane, Voss, Dr. Volkov, Nadia Kuznetsova with a female body), and Wren uses the uploaded body mesh.
- GNM is used only as an offline tool. The game ships the meshes it generated, not the GNM code or weights, so there is no licence copy to bundle. GNM is credited by name, licence and link on the in-game credits screen and in this README.
- Wren's body is built from the uploaded `gnm_body_me.glb` mesh and is shown on the Q-Watch 3D avatar (`src/game/avatar.js`).
- Rebuild the character files with `python tools/gnm/build_characters.py --preview` from a Python environment that has the `gnm` package (github.com/google/GNM), `numpy`, `scipy`, `trimesh`, `fast-simplification` and `pillow` installed. Previews are written to `tools/out/chars/`.
- The score is stored as Ogg Opus in `public/audio/` and decoded with WebAudio. If a file cannot be loaded, a built-in synth sequencer takes over.
- `vite.config.js` sets `base: './'`, so the built site runs at a domain root or under a sub-path.
- `tools/regress.sh` runs the Playwright test flows against the dev server on port 3000. `node tools/drive.mjs tools/flows/prod.mjs` runs the production smoke flow; set `BASE=<url>` to point a flow at a preview server or the live site.

## More

- `DESIGN.md` — design dossier: research notes, mission list, technical plan, score map, deployment.
- `LICENSE` — Apache License 2.0.
