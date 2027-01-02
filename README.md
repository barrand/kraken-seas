# Kraken Seas: vertical slice

Original naval survival roguelite for one player, or two to three on the same Wi-Fi. The Kraken rises after nine minutes, and sinking it wins the run. The game's runtime is dependency-free JavaScript, HTML and WebGL 1. No installation or internet is required for the bundled Kraken Seas.html. Open that file in a current desktop browser with hardware acceleration enabled.

## Controls
WASD or arrows: steer; all weapons automatically target and fire. Space: your captain's super (unlocks ready at level 2, then recharges in 18 to 60 seconds); Escape: pause. F2 toggles developer tools. Level-up choices pause the timer; click or press 1/2/3. Fullscreen button enters browser fullscreen where supported. Once the Kraken rises, a purple marker shows its remaining hull, and an arrow points to it when it is off screen. There is no time limit: the sea keeps getting rougher until the Kraken or your ship goes down.

## Levels
Pick a level on the captain screen (the host picks in co-op). Both levels are open from the start. **Level 1, Open Waters** is the island sea. **Level 2, The Drained Deep** is a drained seabed: ships and foes keep to the channels between dry rock plates, inside a purple storm wall. It has its own eight foes, two mini-bosses (Marrowback at 5:00, Mother Pearl at 7:45) and a final boss, The Undertow, at 9:00. Sinking it wins; see LEVEL2_ENEMIES.md. `?unlock&level=2&play` jumps straight in.

## Playing with friends (2-3 players, same Wi-Fi)
1. On one computer, with Node 18+ installed, run `npm start` in this folder. It prints the address friends should open, for example `http://192.168.0.20:8080`.
2. Everyone, host included, opens the game in a desktop browser, chooses **Sail with friends** and joins. The host can use `http://localhost:8080`.
3. Anyone presses **Set sail** once two or three captains are in.

If friends cannot connect: check they are on the same network (guest networks often block devices from seeing each other) and that the host's firewall allows Node. The server is for a trusted home network: there are no accounts or encryption, so do not expose it to the internet.

What is different from solo:
- **The sea never stops.** Upgrade cards appear at the bottom while you sail; pick with 1/2/3 or a click. Escape opens a menu but does not pause.
- **Rescue.** A sunk ship leaves a wreck. A crewmate who stays inside its ring for 4 seconds (about 3 for Barnaby) brings it back at half hull, with 2.5 seconds of protection. A captain can be rescued any number of times, but every rescue after the first takes 2 seconds longer than the last. Two rescuers take half the time, and the countdown runs twice as fast; progress slowly drains if the ring is empty. The run is lost only when every ship is down at once.
- **Shared gold.** Whoever picks up a coin, its value is split equally across the crew, so nobody falls behind.
- **Finding each other.** An arrow at the screen edge points to each off-screen crewmate with the distance. For a sunk crewmate it turns large and red. The ring fills with gold as the rescue progresses and a countdown shows the seconds left.
- **Dropped connections.** The game reconnects by itself. After 8 seconds away your ship leaves the sea; if you return later you come back as a wreck to be rescued.

## Weapon progression
Choose a captain before the run. Each captain brings one starting weapon: the Castaway has the Flintlock, Barnaby the Harpoon, Finn & Bones the Broadside, Shella the Cursed Anchors and Volta the Storm Mast. Perks are in `CAPTAINS` in sim.js. Each weapon has five ranks. Flintlock adds damage, additional shots, and reload speed; Harpoon adds damage, piercing, reload speed and a second projectile. Four additional passive weapons (Broadside, Powder Kegs, Cursed Anchors, Storm Mast) also have five ranks. Rank upgrades compete with ship-attribute choices at each level. Ship evolution remains at levels 5, 10 and 15.

**Finds.** Some captains (so far Finn & Bones, solo only) have two items to hunt, listed as `finds` in `CAPTAINS`, each with its own upgrade. They surface when the starting weapon reaches rank 3 and rank 5 (or by 4:00 and 7:00 at the latest), each with a card, a gold arrow and a mark on the sea chart. Hold its ring for five seconds against the guards to level up the super and charge it at once. Timings and rewards are in `FINDS`.

**The deep stirs.** A ship that stays within 360 units of one spot for 45 seconds is struck from below, harder each time, until it sails on (`STIR`). This holds in co-op too, so a parked ship cannot win.

**Level prices.** The first levels cost extra gold (`EARLY` in sim.js), so upgrade picks do not crowd the first two minutes.

## Developing
Requires Node 18+ for local server/test/build; no npm dependencies.
- npm start: http://localhost:8080, and the co-op server for your network. Set PORT to change the port, or HOST=127.0.0.1 to keep it on this computer only.
- npm test: mechanics assertions, three automated balance runs, 650-enemy simulation stress benchmark, multi-ship assertions.
- npm run test:coop: end-to-end checks of the co-op server with real sockets.
- npm run balance:coop: win rates for bot crews of 1, 2 and 3 (see Co-op balance).
- npm run bench:mp: multi-ship load bench (1, 8, 20 and 50 bot ships; about ten minutes).
- npm run build: creates the standalone HTML.
- npm run test:browser: optional Chromium smoke/stress test on Windows; adjust Chrome path for other machines. It uses the local browser's headless software rendering, not representative of hardware-accelerated performance.

## Architecture
- sim.js is a seeded, fixed-step 60 Hz game simulation independent of DOM and WebGL. Simulation owns movement, damage, spawning, XP, upgrade choices, evolution and win/death.
- render.js builds an original pixel-sprite atlas and draws with one WebGL sprite batch. It never owns game outcomes.
- game.js maps keyboard/mouse input, performs fixed-step scheduling, drives the UI/audio and displays diagnostics.
- server.cjs serves the game files (and nothing else in this folder); websocket.cjs is a small WebSocket layer; room.cjs owns the one shared sea, steps it at 60 Hz and sends each player what is near their ship 30 times a second.
- net.js is the binary format both sides share. A screen with 650 enemies is about 5 KB.
- coop.js is the browser side: it predicts your own ship with the simulation's own movement code, corrects it from the server, and shows everything else 80 ms in the past.
- No dynamic assets or dependencies. Solo play makes no network requests.

Co-op runs on a local network only. Internet play would still need hosting, encryption (wss), room codes and testing under real latency and packet loss.

The demo uses original procedurally drawn, overhead pixel-style sprites as functional artwork. It is not the full production-art look of the visual mood boards. Further tuning, audio/art polish, browser/device coverage and multiplayer are future work.

## Multi-ship simulation

`sim.js` can run several ships in one world. With one ship it behaves exactly as before: the same seed and inputs give the same run, tick for tick.

```js
const sim=new Sim(seed,'flintlock',{players:8,headless:true}).startDemo(); // or players:['flintlock','harpoon',...]
sim.step(1/60,[input0,input1,...]);   // one {x,y,super} per ship, indexed by ship
sim.choose(upgradeId,shipIndex);      // each ship has its own sim.players[i].pending
```

What changes when there is more than one ship:
- `sim.players` holds every ship; `sim.p` is still ship 0, so the existing game, renderer and balance lab are untouched.
- The world never pauses for a level-up. A ship with a pending choice keeps sailing until `choose` is called for it. Pass `pauseOnLevel:true` to force the old behavior.
- Each ship has its own hull, gold, level, weapons and cooldowns. The nearest ship in magnet range picks up a coin and its value is split across the crew (`shareGold:false` gives it all to the collector). A ship at 0 hull is down (`dead`), and the run is lost when all are down at once. Sinking the Kraken wins it. Crewmates can revive a downed ship (`RESCUE` in sim.js; pass `rescue:false` to turn it off). The Kraken's hull is multiplied by the number of ships.
- Enemies chase the nearest ship, re-picking every 8 ticks. The Kraken's slam hits every ship in its circle.
- Spawning uses the sim's own view size (`viewW`/`viewH` options, default 1280×720), not a size reported by a client. Each ship spawns at the single-player rate, but only while fewer than 650 enemies are near it, so ships sailing together share one 650-enemy swarm.
- Coins are capped at 32 per 256-unit cell; extra value joins the newest coin in that cell.
- Events carry a `player` index, and a `down` event marks a sunk ship.

### Co-op balance

`CREW_BALANCE` in sim.js holds one setting per crew size. Compared with a one-ship room, enemies have 1.3 times the hull and damage for two ships and 1.6 times for three. `npm run balance:coop` plays crews of mixed-skill bots that stay within about a screen of each other, rescue wrecks and take 2.5 seconds to pick each upgrade:

| Ships | Games | Wins (95% range) | Kraken fight in winning runs |
|---|---|---|---|
| 1 | 108 | 67% (57-75%) | about 30 s |
| 2 | 108 | 69% (60-77%) | about 24 s |
| 3 | 108 | 70% (61-78%) | about 27 s |

**The sea adapts to the crew.** Those settings are only the starting point. During a co-op run, `temperStep` in sim.js multiplies enemy hull and damage by a temper between 0.5 and 1.4 (`TEMPER`). Level 2 never eases below 0.75, which gave mixed bot crews of 4 to 10 ships 20 wins in 28 runs (71%). It climbs slowly while hulls are healthy, drops at every sinking, and keeps falling while a third of the crew is down. About 1.5 sinkings per captain hold it level. Only new foes change, and it is fixed at normal or calmer just before the last boss rises. The room tells the crew when the mood changes. Solo play and the lab use a fixed sea; pass `adapt:false` to a room to turn it off.

The table above was measured when co-op was added, with a fixed sea and older settings for 2 and 3 ships. Crews of 4 to 20 were measured later, also with a fixed sea, using `crewBalance(n, level)`. A big crew almost never sinks all at once, so from 6 ships up the aim is 1 to 2 sinkings per captain instead of 70% wins:

| Ships | Level | Games | Wins | Sinkings per captain |
|---|---|---|---|---|
| 4 | 1 | 16 | 75% | 1.7 |
| 6 | 1 | 8 | 88% | 1.5 |
| 10 | 1 | 5 | 100% | 1.4 |
| 14 | 1 | 4 | 100% | 1.1 |
| 20 | 1 | 4 | 100% | 2.0 |
| 4 | 2 | 14 | 64% | 0.8 |
| 6 | 2 | 9 | 89% | 0.9 |
| 10 | 2 | 7 | 71% | 0.9 |

Nearly every run that reaches the Kraken wins, so the difficulty is in the nine minutes before it. To make the fight itself harder, raise `krakenHp`, for example `node coop-lab.cjs --balance '{"krakenHp":2}'`.

Splitting gold matters: when each ship kept what it collected, the best and worst ship in a crew ended 6.5 levels apart with two players and 9.7 with three. Shared, the gap is about 0.4.

These are heuristic bots, not people. A crew that scatters, or one with much stronger or weaker players than the assumed mix, will see different odds. To retune, try `node coop-lab.cjs --ships 3 --pressure 0.9,1,1.1`, which scales enemy hull and damage from the shipped values.

### Measured load

These figures were measured before rescue, shared gold and the co-op balance were added, at the original balance.

`npm run bench:mp` runs bot ships for a full 600 seconds and times `sim.step()` only. Bots are kept alive so every run reaches late-game load. "Spread" sends each ship to its own patch of sea; "together" keeps the fleet on one screen. Measured on an Intel Core Ultra 7 355 with Node 24; one 60 Hz tick is 16.67 ms.

| Ships | Mode | Mean step (ms) | p99 (ms) | Max (ms) | Busiest minute, share of a tick | Peak enemies in world | Most enemies on one screen | Most coins on one screen | Avg level |
|---|---|---|---|---|---|---|---|---|---|
| 1 | solo | 0.08 | 0.29 | 4.4 | 1.1% | 194 | 186 | 995 | 30.0 |
| 8 | spread | 0.65 | 2.66 | 9.0 | 8.5% | 1,351 | 374 | 646 | 28.9 |
| 8 | together | 0.41 | 1.80 | 5.8 | 3.7% | 652 | 650 | 773 | 15.8 |
| 20 | spread | 1.33 | 4.61 | 17.1 | 16.3% | 2,450 | 446 | 662 | 29.8 |
| 20 | together | 0.49 | 0.98 | 4.3 | 3.9% | 671 | 650 | 881 | 8.7 |
| 50 | spread | 2.19 | 6.14 | 13.9 | 23.1% | 3,108 | 530 | 725 | 29.0 |
| 50 | together | 0.64 | 1.24 | 4.5 | 4.2% | 687 | 650 | 1,086 | 4.3 |

One tick out of 36,000 ran past 16.67 ms (20 ships spread, 17.1 ms). These are simple bots on one machine and one seed, with no networking or snapshot encoding in the measurement.

## Kraken Balance Lab (demo)

The balance lab plays the same demo, with the same five initial fish,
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
The normal game uses its original seed and the tuned `SOLO_BALANCE` settings in sim.js, one per level (`FIND_BALANCE` for captains with finds); the lab's own baseline is still the original balance (all multipliers 1).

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
A win means sinking the Kraken, which rises at 540 seconds. A simulated run that
has not done so after 20 minutes counts as a loss. The tuner never silently changes production balance.

### Initial measured tuning experiment

These results predate the Kraken ending: a win here meant surviving 600 seconds.

The proposed demo configuration is saved in `balance-demo.proposed.json`. It is
now the setting for a one-ship co-op room (`CREW_BALANCE[1]` in sim.js). In the first successful search, 14/20 training games won;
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
