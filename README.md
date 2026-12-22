# FOREST FIRE

A 2D browser-based survival arcade game built with **HTML5**, **CSS3**, **Vanilla JavaScript**, and **HTML5 Canvas**.

> *"Find your path. Escape the flames."*

## Overview

In **FOREST FIRE**, you navigate shifting wildfire corridors to reach the Evacuation Zone before spreading flames block every escape path or the countdown expires. The game is structured for **12 planned levels**, with **Levels 1–8** implemented and playable in the current phase and **Levels 9–12** reserved for the next expansion.

## Implemented Levels (1–8)

1. **Level 1 – The First Escape** *(Easy · Green Forest)* — Core movement, obstacle avoidance, heat zones, amber fire warnings, and slow wildfire spread.
2. **Level 2 – The Burning Forest** *(Hard · Dense Forest)* — Faster fire fronts, drifting smoke clouds, falling branches, and competing routes.
3. **Level 3 – Smoke and Shadows** *(Medium-Hard · Dense Pine Forest)* — Thick smoke clouds with reduced visibility and evacuation compass guidance.
4. **Level 4 – The Wildfire Storm** *(Hard · Windy Forest)* — Shifting wind directions driving downwind flames faster and slowing upwind spread.
5. **Level 5 – The Burning Valley** *(Hard · Rocky Forest Valley)* — Five independent fire sources, Mud firebreaks (`0.66×` speed), and fast-burning Dry Brush.
6. **Level 6 – Trapped in the Flames** *(Very Hard · Deep Forest)* — Temporary Safe Checkpoints (`2` required to unlock Evacuation), limited stamina recovery, and Supply Crates (`+`).
7. **Level 7 – The Last Escape** *(Very Hard · Abandoned Forest Settlement)* — Abandoned settlement building ruins, shifting winds, thick smoke fog, and collapsing obstacles.
8. **Level 8 – The Inferno Challenge** *(Extreme · Forest Fire Disaster Zone)* — Combined survival challenge across a large `26×16` disaster zone (`LEVEL 8 COMPLETED – THE JOURNEY CONTINUES!`).

*(Levels 9–12 are planned for the next expansion phase and have no placeholder cards yet.)*

## Controls & Shortcuts

- **Move:** `WASD` or `Arrow Keys` (or on-screen **Touch D-Pad**)
- **Sprint:** Hold `Shift` (or Touch **SPRINT** button)
- **Hint Lifelines:** Click **1 / 2 / 3** or press keys `1`, `2`, `3` (`Fire Clue`, `Safe Route`, `Escape Guidance`)
- **Pause / Resume:** `P` or `Esc`
- **Restart Level:** `R` or **RESTART** button

## Features

- **How To Play Card Before Every Level:** Unique mission briefing, challenges, controls, tips, focus badge, and tactical map preview before starting or replaying any stage.
- **Live A* Safe-Route Pathfinding:** Evaluates walkable corridors, terrain costs, wind threats, and active checkpoints to power Hint Lifelines without ever suggesting burning or blocked tiles.
- **Strict Sequential Progression & Persistence:** Completing Level `N` unlocks Level `N + 1`, persisted in `localStorage` along with best scores and completion times.
- **Procedural Web Audio Effects:** Offline sound synthesis with mute/unmute toggle.

## Project Structure

```
Forest_Fire/
├── index.html             # Screens, HUD, briefing card, lifelines, and overlays
├── style.css              # Arcade survival styling and responsive layouts
├── script.js              # Root app manifest and module status bootstrap
├── js/
│   ├── audio.js           # Procedural Web Audio API sound effects
│   ├── levels.js          # Levels 1–8 maps, terrain, hazards, and 12-level config
│   ├── pathfinding.js     # BFS/A* safe-route pathfinding, wind/terrain/checkpoint logic
│   ├── renderer.js        # HTML5 Canvas rendering, smoke fog, wind streaks, previews
│   ├── game.js            # Core loop, collision, wind-driven fire, checkpoints, rules
│   └── ui.js              # Menu, level selection, HUD, lifelines, ProgressStore
├── tests/
│   ├── test-harness.js    # Shared Node.js DOM/Canvas/localStorage verification harness
│   ├── level-1.test.js … level-8.test.js
│   ├── progression.test.js
│   └── run-all.js         # Unified test runner for all 9 test suites
└── README.md
```

## How to Run & Test

- **Play in Browser:** Open `index.html` directly in any modern browser (or serve the folder with any static HTTP server).
- **Run Automated Verification:**
  ```bash
  node tests/run-all.js
  ```
