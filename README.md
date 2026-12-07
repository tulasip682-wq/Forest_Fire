# FOREST FIRE

A 2D browser-based survival arcade game built with **HTML5**, **CSS3**, **Vanilla JavaScript**, and **HTML5 Canvas**.

> *"Find your path. Escape the flames."*

## Overview

In **FOREST FIRE**, you play as a forest ranger navigating shifting wildfire corridors to reach the green **Evacuation Zone**. Flames spread across flammable terrain over time, warning indicators alert you before areas ignite, and environmental hazards test your route planning and quick decision-making.

## Features

- **Two Playable Levels**
  - **Level 1 – The First Escape (Easy):** Green forest environment introducing movement, heat zones, obstacles, and slow wildfire spread.
  - **Level 2 – The Burning Forest (Hard):** Dense forest with faster spreading fire fronts, drifting smoke clouds, falling branch warnings, multiple routes, and an 80-second countdown.
- **How To Play Card Before Every Level:** Dedicated mission briefing, challenges, controls, tips, and tactical map preview before starting or replaying any level.
- **Three Hint Lifelines Per Level:**
  1. **Fire Clue** — Subtle situational alert on nearby flames and open sectors.
  2. **Safe Route** — Corridor guidance and temporary safe-zone highlight.
  3. **Escape Guidance** — Live safest path segment, waypoint beacon, and **"YOUR NEXT MOVE!"** card.
- **Strict Sequential Unlocking & Persistence:** Level 2 unlocks only upon completing Level 1, saved in `localStorage` along with best scores and completion times.
- **Controls & Accessibility:** WASD / Arrow Keys, Shift to sprint, Touch D-Pad for mobile/tablet, Pause/Restart, and procedural Web Audio sound effects with mute toggle.

## Project Structure

```
Forest_Fire/
├── index.html          # Screens, HUD, briefing card, lifelines, and overlays
├── style.css           # Arcade survival styling and responsive layout
├── js/
│   ├── audio.js        # Procedural Web Audio API sound effects
│   ├── levels.js       # Level 1 & Level 2 maps, hazards, and briefing data
│   ├── pathfinding.js  # BFS/A* safe-route pathfinding and live hints
│   ├── renderer.js     # HTML5 Canvas rendering and level map previews
│   ├── game.js         # Core loop, collision, wildfire spread, and rules
│   └── ui.js           # Menu, level selection, HUD, lifelines, localStorage
└── README.md
```

## How to Run

Open `index.html` directly in any modern web browser, or serve the folder locally with any static HTTP server.
