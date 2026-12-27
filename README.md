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

## Kraken Balance Lab (demo)

The balance lab plays the same 600-second demo, with the same five initial fish,
weapons, collisions, XP progression, level-up pauses and victory/death conditions
as the browser. Graphics and cosmetic effects are omitted, but the simulation
still advances at 60 Hz. It uses a fixed 1280×720 world viewport. Browser viewport
shape affects spawning, so this is a reference condition rather than all devices.

### Commands

- `npm run balance:quick` — 20 simulated games, useful for a quick regression check.
- `npm run balance` — 100 games (increase with `npm run balance -- --runs 500`).
- `npm run balance:tune` — search candidate configurations using 24 training games
  per candidate, then compare the winner and the baseline on 48 independent
  holdout games. Use `--runs 80 --holdout 200` for a more reliable estimate.
- `npm run test:balance` — headless/gameplay equivalence, deterministic bots,
  balance controls, parallel worker parity and reporting tests.
- `node balance-lab.cjs run --runs 100 --balance balance-reports/latest-tune.config.json --out balance-reports/confirmation`
  — test a proposed configuration without changing the game.
- `node balance-lab.cjs replay --report balance-reports/latest-tune.json --id 0 --trace balance-reports/replay.json`
  — replay a specific case deterministically and optionally save its 1-second trace.
  For a tuning report the default section is the recommended holdout; use
  `--section baselineHoldout` for its paired baseline.

For focused diagnosis, add `--profile expert`, `--strategy defensive`, or
`--primary harpoon` to a run. Hold the seed fixed to compare strategies while
controlling for the case's game and bot randomness. The 70% mixed-population
target does not apply to these controlled subsets.

Options: `--workers 6` (default up to six), `--seed 7812` (independent seed
for a new experiment), `--target 0.7`, and `--out balance-reports/example`.
Every run writes JSON and a self-contained HTML report. The tuner also writes
a proposed configuration JSON. Open the HTML locally in your browser; generated
reports are ignored by Git. The tuning report has a **Play demo with proposed
settings** link. This previews the configuration in the actual game without changing
the defaults. The game also accepts a `seed` URL parameter for reproducible manual runs.
The normal game still uses its original seed and balance.

### How the lab models players

Five assumed skill bands are stratified across each sample (15% beginner,
30% casual, 35% intermediate, 15% advanced, 5% expert). Seven upgrade policies
are also stratified by assumed population weights, then independently shuffled. Bots use discrete WASD-style movement,
limited awareness, skill-dependent decision delays and prediction, obstacle and
boundary avoidance, opportunistic XP collection, randomized navigation errors,
imperfect upgrade choices, and occasional missed super opportunities. The game
and bot random streams are separate and every run has a reproducible case ID.

These are **heuristic simulated players, not human-calibrated AI**. The model
does not account for every human tactic, individual motor behavior or learning
over repeated games. No causal claims should be made from upgrade associations.
Compare profile/strategy and weapon breakdowns, survival curve, death causes,
close/comfortable wins and minute-by-minute progress, not just the mean win rate.

### Automatic tuning and acceptance

The search changes five bounded multipliers: global enemy spawn rate, additional
late-game spawn pressure (after minute 3), enemy HP, enemy contact/slam damage,
and XP thresholds (lower means faster leveling). Default values are all 1.
It evaluates common cases across candidates, sweeps a coordinated pressure axis,
refines observed brackets and tries local XP/late-pressure changes if needed.
The objective prioritizes proximity to the chosen target with small penalties
for early deaths, excessive comfortable wins and large parameter changes.
The tuner does not assume win rate changes monotonically with a parameter.

The best training result is frozen before holdout evaluation. The report labels
the independent result within target (±5 percentage points), inconclusive, or
outside target. This is a point-estimate classification, not a guarantee; small
samples have wide Wilson intervals and model error is not captured by those intervals.
Do not repeatedly optimize against the same holdout. Confirm promising changes
with a new seed and larger sample, then play the proposed settings manually.
In the demo, a win means surviving 600 seconds; killing the Kraken is optional
and is reported separately. The tuner never silently changes production balance.

### Initial measured tuning experiment

The proposed demo configuration is saved in `balance-demo.proposed.json`. It is
not the game's default. In the first successful search, 14/20 training games won;
a separate 40-case test yielded 30/40 wins (75%) versus 0/40 on the original
configuration. A further 100-case confirmation using independently stratified
skill and strategy distributions yielded 73/100 wins (95% Wilson interval
63.6%–80.7%), with 9:04 mean survival, in 47.5 seconds on six workers.
The exact original training/holdout cases remain in their generated JSON report.

This is promising for the aggregate target, but not a claim about actual humans.
The confirmation showed Flintlock 31/50 vs Harpoon 42/50 wins, and advanced/expert
profiles did not outperform intermediate players consistently. Forty of 100 runs
won without hull dropping below 65%, and ten won after dipping below 25%.
Investigate weapon and skill effects with matched cases and human playtests
before adopting the candidate as the permanent default.

To repeat the proposed configuration with new cases:

```sh
node balance-lab.cjs run --runs 100 --seed 34029 --balance balance-demo.proposed.json
```
