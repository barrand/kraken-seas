# Kraken Seas: vertical slice

Original, single-player 10-minute naval survival roguelite. The game's runtime is dependency-free JavaScript, HTML and WebGL 1. No installation or internet is required for the bundled Kraken Seas.html. Open that file in a current desktop browser with hardware acceleration enabled.

## Controls
WASD or arrows: steer; all weapons automatically target and fire. Space: Tidal Surge (unlocks ready at level 2; 60-second cooldown after each use); Escape: pause. F2 toggles developer tools. Level-up choices pause the timer; click or press 1/2/3. Fullscreen button enters browser fullscreen where supported.

## Weapon progression
Select Flintlock or Harpoon before the run. Each has five ranks. Flintlock adds damage, additional shots, and reload speed; Harpoon adds damage, piercing, reload speed and a second projectile. Four additional passive weapons (Broadside, Powder Kegs, Cursed Anchors, Storm Mast) also have five ranks. Rank upgrades compete with ship-attribute choices at each level. Ship evolution remains at levels 5, 10 and 15.

## Developing
Requires Node 18+ for local server/test/build; no npm dependencies.
- npm start: http://localhost:8080
- npm test: mechanics assertions, three automated balance runs, 650-enemy simulation stress benchmark.
- npm run build: creates the standalone HTML.
- npm run test:browser: optional Chromium smoke/stress test on Windows; adjust Chrome path for other machines. It uses the local browser's headless software rendering, not representative of hardware-accelerated performance.

## Architecture
- sim.js is a seeded, fixed-step 60 Hz game simulation independent of DOM and WebGL. Simulation owns movement, damage, spawning, XP, upgrade choices, evolution and win/death.
- render.js builds an original pixel-sprite atlas and draws with one WebGL sprite batch. It never owns game outcomes.
- game.js maps keyboard/mouse input, performs fixed-step scheduling, drives the UI/audio and displays diagnostics.
- No dynamic assets, network requests or dependencies.

Multiplayer is NOT implemented. For an authoritative multiplayer server, move the existing simulation into a server process, replace the single player record with a keyed player collection, move spawning to a server-defined viewport/arena policy, send sequenced input frames, publish snapshots/deltas and interpolate remote actors. Separate per-player level-choice pauses from the shared simulation; add reconciliation, latency handling, and validation. The current seeded simulation and independent rendering are useful foundations, not finished netcode.

The demo uses original procedurally drawn, overhead pixel-style sprites as functional artwork. It is not the full production-art look of the visual mood boards. Further tuning, audio/art polish, browser/device coverage and multiplayer are future work.
