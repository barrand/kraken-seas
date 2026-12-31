# Level 2: The Drained Deep — enemies and bosses

Built as described below (The Undertow, not the Drowned King). Differences after tuning with practice bots:

- Shell Squid are rarer than first tried and hit softer.
- Shield Crabs are a little weaker.
- Latched Lampreys drop off by themselves after 3 seconds.
- Only three kinds of regular foe arrive at a time: from 3:30 on, each newcomer replaces the easiest one.

The section "What it takes to build" is the original estimate.

**Theme:** things that lived too deep to be seen, stranded in what water is left.
**Rule kept:** nothing enters the dry rock. The walls are part of how each foe fights.

## Regular foes

Arrival times match Level 1, so the run keeps the same pace.

| Arrives | Name | Looks like | What it does | What you do about it |
|---|---|---|---|---|
| 0:00 | **Glasslings** | Clear little fish with a glowing gut | Swim in tight schools of 6 that turn together. One hit kills. | Splash and piercing weapons pay off early. |
| 0:45 | **Snaggle Pike** | Long bony fish, underbite | Swims straight up and bites. | Shoot it on the way in. |
| 1:45 | **Spike Urchin** | Sea urchin | Creeps up and pokes your hull. | Keep your distance. |
| 3:30 | **Wall Lurker** | Worm in a hole in the cliff | Never moves. Its eyes show in the rock face, and it lunges when you pass. | Keep to the middle, or shoot it first. |
| 4:15 | **Bloom Jelly** | Violet jellyfish | Drifts slowly and leaves a stinging trail. Splits into two small ones when killed. | Don't circle back through your own battlefield. |
| 5:45 | **Shell Squid** | Spiral-shelled squid | Creeps toward you and bumps your hull. | Keep your distance. |
| 6:30 | **Shield Crab** | Crab holding a sunken temple tile | Blocks shots from the front. | Get behind it, or use splash, lightning or anchors. |
| 7:15 | **Lampreys** | Ring-mouthed eels | Latch on and slow you (up to 3). | Shoot them off, or wait for them to drop. |

## Mini-bosses

**5:00 — Marrowback.** The skeleton of a whale, swimming again. It lines up down a channel and charges its whole length. Ribs break off and stay as obstacles for a few seconds. Beat it by leading it into a wall: it sticks, and takes double damage.

**7:45 — Mother Pearl.** A clam the size of a galleon. Shut, she takes almost no damage. Open, she fires a ring of pearls that bounce off the walls, and her soft middle can be hurt. A greedy fight: hits landed while she is open drop bonus gold.

## Final boss

**9:00 — The Undertow (recommended).** A sea serpent long enough to fill a channel. Its one move is to circle you, so that its body becomes a moving wall that cuts off your way out. Only the head takes full damage.

**Alternative — The Drowned King.** The giant stone head from the seabed wakes in an open basin. It stays put and fights with sweeping currents that drag you toward it, falling crown spikes and summoned guards. Simpler to build, but it uses the maze much less.

## What it takes to build

- **Art:** all drawn in code. The sprite sheet is nearly full, so each level will load only its own creatures.
- **New rules:** bouncing movement, enemy projectiles, damaging trails, front shields, latching, and a segmented body for The Undertow.
- **Co-op:** the network format holds 16 enemy types and 11 are used, so it needs widening.
- **Balance:** the practice bots don't know the maze or these attacks, so they need teaching before their win rates mean anything.
- **Order:** the eight regular foes first, then the two mini-bosses, then the final boss, playable after each step.
