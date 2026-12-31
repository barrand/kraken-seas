# Kraken Seas — Playable Captains Design & Ideas

Brainstorming and design reference for expanding the harbor start screen from a 2-weapon toggle (**Flintlock** / **Harpoon**) into a **4-captain character select** filled with quirky, story-first sea oddballs.

## Visual & Design Pillars
- **Genuine Retro Pixel Art:** Chunky, low-resolution 8-bit/16-bit arcade portrait aesthetic (visible square pixels, flat cel-pixel blocks, limited punchy palette, `#071932` dark-navy ink outlines) matching `Kraken Seas`'s procedural pixel atlas rather than smooth modern digital painting.
- **Story at a Glance:** Every captain communicates an unmistakable backstory purely through silhouette, expression, and props.
- **Matched Kits:** Each captain brings a signature rank 1–5 primary weapon, a lightweight passive perk, and a **rule-breaking `SPACE` Super** (60-second cooldown, unlocks ready at level 2).

---

## Core 4-Captain Roster

| Captain | Visual Backstory | Signature Primary (`Rank 1–5`) | Passive Perk | Recommended `SPACE` Super |
|---|---|---|---|---|
| **Barnaby** *(Deep Diver)* | Went down on a salvage job 12 years ago and never took the brass diving suit off; barnacles on shoulders, glowing cyan visor, rising bubbles. | **Diving Harpoon** — Heavy piercing brass bolts that punch through packs and shove foes back. | **Salvage Crew:** +35% faster wreck rescue in co-op. | **Deep Freeze** — Freezes all on-screen foes in ice bubbles for 5.5s; hull contact shatters frozen enemies instead of hurting you. |
| **Finn & Bones** *(Fishbowl Admiral)* | Dapper headless skeleton admiral steered by a grumpy orange goldfish inside a hatted glass fishbowl sitting on his collar. | **Ghost Flintlock** — Fast, snappy spectral shot volleys with quick multi-shot scaling. | **Goldfish Eye:** +30 coin magnet radius (great for shared co-op gold). | **Dead Men's Dread** — Haunted foghorn repellant makes every on-screen foe panic, turn pale blue, and flee for 6s while dropping loose coins. |
| **Shella** *(Crabmaid)* | Fierce, grinning half-woman, half-crab mermaid with wild green kelp hair, red bandana, sailor stripes, and huge coral-red claws breaking out of the frame. | **Snapper Claws** — Wide twin short-to-mid-range claw arcs (or boomerang pinch waves) with knockback. | **Armored Shell:** +25 maximum Hull. | **Soft-Shell Crack** — Sonic claw-snap reduces every normal enemy on screen to **1 HP ("peeled!")** for 6s (+50% damage taken on Kraken). |
| **Volta** *(Angler-Eel)* | Wild half-woman, half-anglerfish/electric-eel captain with a glowing bioluminescent lure over her brow and crackling static fins. | **Lure Zap** — Built-in chain lightning arcing straight from her lure across enemy packs. | **Live Wire:** +12% attack speed (`rate`), -10 max Hull. | **Hypno-Lure** — Tosses a glowing orb decoy; every enemy on screen ignores players and swarms the orb for 5s before it overloads in lightning. |

### Next Art-Pass Note for Volta
- Keep her wild half-anglerfish / half-electric-eel energy, glowing forehead lure, and hard-edged pixel lightning, while making her **more feminine**: sharper feminine cheekbones, expressive eyes/lashes, longer sweeping electric-teal/violet fin-hair framing her face, and a tattered pirate-corset/coat collar.

---

## Creative `SPACE` Supers & Wildcard Swaps

*Built so far: Powder Trail (Castaway), Deep Freeze (Barnaby), Dead Men's Dread (Finn & Bones), Anchor Fling (Shella) and Hypno-Lure (Volta). The full list of unbuilt ideas is in the tome (`SUPER_IDEAS` in tome.html). A captain may start weak and grow slowly if a huge super pays it back.*

Every super is meant to **temporarily change the rules of the sea** for 5–8 seconds, with a safe interaction rule for the Kraken so the final boss cannot be trivially one-shot.

### 1. Barnaby (The Stubborn Deep Diver)
- **Recommended — *Deep Freeze*:**
  - Freezes all visible enemies in pressurized ice bubbles for `5.5s` (pauses enemy movement, contact damage, and the Kraken's slam countdown).
  - **Rule-breaker:** Any ship bumping into a frozen normal enemy **shatters it on contact** while taking zero hull damage — turning your crew into icebreakers.
- **Wildcard Swap — *Submerge*:**
  - Barnaby dives underwater for `5s`. Surface enemies lose aggro and mill around confused while Barnaby glides underneath invulnerable at `1.5x` speed, releasing rising bubble-mines beneath anything he passes under.

### 2. Finn & Bones (Fishbowl Skeleton Admiral)
- **Recommended — *Dead Men's Dread (Repellant)*:**
  - Bones blasts a haunted foghorn while Finn glares through the glass. Every normal enemy on screen panics, turns ghostly cyan, and **flees away** from all ships and downed co-op wrecks for `6s`.
  - **Rule-breaker:** Fleeing enemies shed bonus 1-gold coins as they scatter, opening a safe lane to scoop loot or rescue a sunken crewmate. *(Briefly slows and shoves the Kraken backward.)*
- **Wildcard Swap — *Mutiny!*:**
  - Hypnotizes the `12` nearest normal enemies into switching sides for `8s` — turning ghostly gold and ramming into other enemies on your crew's behalf.

### 3. Shella (Half-Woman, Half-Crab Mermaid)
- **Recommended — *Soft-Shell Crack (1-Hit Screen)*:**
  - Sonic underwater claw-snap cracks armor and scales across the viewport, setting every on-screen normal enemy to **1 HP ("peeled!")** for `6s`.
  - **Rule-breaker:** One volley, barrel, or teammate shot pops hundreds of foes like bubble wrap. *(Against the Kraken: applies an armor-cracked debuff increasing all incoming damage by `+50%` for `6s`.)*
- **Wildcard Swap — *Crab Stampede*:**
  - Summons a screen-wide line of friendly stampeding sea-crabs that march across the viewport like a bulldozer, shoving enemies backward and pinching through swarms.

### 4. Volta (Half-Woman, Half-Anglerfish / Electric-Eel)
- **Recommended — *Hypno-Lure*:**
  - Detaches a bright bioluminescent angler-orb into the sea. For `5s`, **every enemy on screen stops chasing players and swarms hypnotized toward the orb**, clumping into a tight ball.
  - **Rule-breaker:** After `5s`, the orb overloads in a high-target chain-lightning detonation through the entire clumped swarm.
- **Wildcard Swap — *Living Lightning Rods*:**
  - Paralyzes all on-screen foes in twitching static for `5s` and links them electrically — any damage dealt to *one* enemy automatically arcs to nearby paralyzed enemies.

---

## Reserve / Unlockable Oddball Concepts

Additional character concepts from our brainstorming sessions that could return as unlockables or NPCs:
- **Nana Tide:** Fierce 85-year-old retired sea granny with crossed mini-harpoons in her silver hair bun, orange life-vest over a kelp-green knit sweater, and a steaming teacup.
- **Mabel:** Cozy weathered lighthouse hermit wearing a brass Fresnel beacon on her striped beanie with a grumpy puffin tucked in her coat pocket.
- **Ink:** Sleep-deprived Kraken-obsessed researcher covered in purple squid ink, quill-and-compass hair bun, and frantic tentacle journal.
- **Tessa:** Sharp-grinned salvage engineer with signal-flag & brass hex-nut locs, copper welding goggles, and a bioluminescent jellyfish-jar necklace.
- **Biscuit:** Plump ship's cook who abandoned the gold to save the soup pot; tall crooked toque with a cheeky seagull perched on top ("Stew Kegs").
- **Squawk:** Mutinous scarlet macaw in an oversized admiral's tricorne with an eyepatch and a gold doubloon clamped in his beak.
- **Fizzwick:** Storm-chasing tinkerer wearing a battered copper colander lightning-rod hat to "charge the kettle."
- **Postmaster Pip:** Perpetually flustered sea-mailman with a wax-sealed cork-bobber cap, jeweler's loupes, and a satchel overflowing with message-bottles.

---

## Map Boundary & Edge-of-the-World Ideas (2 per Level)

Each level uses a **large circular sea** (no invisible square walls or corner traps) enclosed by **2 combined visual edge techniques**:

### Level 1 — Implemented (`WORLD_RADIUS = 5600`)
*5.2× the area of the original `4900×4900` square (~32s from center to rim).*
1. **Barrier Atoll Land & Cliffs** — Continuous turquoise lagoons, sandy beaches, dark coral rock ridges, and foliage enclosing most of the perimeter right along the physical hull boundary.
2. **Edge of the Flat Earth (Waterfalls into Starry Void)** — Four wide whitewater gaps pouring off the circular rim into pitch-black starry abyss. Sailing into a waterfall lip hits an inward current push (`1.35×` normal reflection) so it feels like fighting a rushing brink instead of hitting glass.

### Future Level Boundary Concepts
- **Eye of the Mega-Storm (Maelstrom Wall):** Ink-dark swirling hurricane clouds, sideways rain, and lightning flashes lining the rim; elastic wind/wave forces smoothly push your ship back toward the calm eye.
- **The Sleeping World-Serpent:** A colossal scaled sea-serpent (or barnacled tentacles) coiled around the horizon, breathing and bobbing with foam — brushing against it gives a rubbery bounce back into the sea with a splash and low rumble.
- **Future pairings (2 ideas per level):**
  - *Level 2 (Stormy Reefs):* **Eye of the Mega-Storm** + **Sunken Shipwreck Reef** (jagged galleons wedged into shallow shoals).
  - *Level 3 (Abyssal Trench):* **Sleeping World-Serpent** + **Flat-Earth Void Waterfalls**.

---

## Codebase Fit & Implementation Notes

- **`sim.js`:** Add `CAPTAINS` config (`barnaby`, `finn`, `shella`, `volta`), lightweight enemy status timers (`frozen`, `flee`, `peeled`), and optional decoy entity (`lures`) inside fixed-step 60 Hz deterministic simulation (no `Math.random` or clock).
- **`render.js`:** Add procedural retro pixel-art portraits + top-down `ship0` raft variants + super status visuals into the `2048x2048` WebGL sprite atlas.
- **`game.js` & `index.html`:** Replace the 2-weapon start buttons (and co-op lobby weapon buttons) with the 4-captain card selector; update the HUD super box title/icon per captain.
- **`net.js`, `coop.js`, `room.cjs`:** Sync captain ID and enemy super-status bits across the binary snapshot protocol.
- **Testing & Balance:** Run `npm test`, `npm run test:coop`, and `npm run balance:quick` after prototyping.

---

## Open Decisions Before Prototyping
1. **The Original Castaway (decided):** Every starting weapon has exactly one captain. The Castaway has the Flintlock, Barnaby the Harpoon, Finn & Bones the Broadside, Shella the Cursed Anchors and Volta the Storm Mast. The signature weapons above remain ideas.
2. **Final Super Picks:** Stick with the 4 recommended supers (*Deep Freeze*, *Dead Men's Dread*, *Soft-Shell Crack*, *Hypno-Lure*), or swap in any wildcard (*Submerge*, *Mutiny!*, *Crab Stampede*, *Living Lightning Rods*)?
3. **Top-Down Ship Evolutions:** Should captain visual identity apply only to the starting Raft (`ship0`), or also carry colored sail emblems/pennants onto the Dinghy, Sloop, and Brigantine (`ship1`–`ship3`)?
