# FOREST FIRE

A 2D browser-based survival arcade game built with **HTML5**, **CSS3**, **Vanilla JavaScript**, and **HTML5 Canvas**.

> *"Find your path. Escape the flames."*

## Overview

In **FOREST FIRE**, you navigate shifting wildfire corridors to reach the Evacuation Zone before flames block every escape path or the countdown expires. The game is structured for **12 planned levels**, with **Levels 1–8** currently implemented and fully playable.

## Implemented Levels (1–8)

1. **Level 1 – The First Escape** *(Easy · Green Forest)* — Core movement, heat zones, obstacles, and slow fire spread.
2. **Level 2 – The Burning Forest** *(Hard · Dense Forest)* — Faster fire fronts, drifting smoke, falling branches, and multiple routes.
3. **Level 3 – Smoke and Shadows** *(Medium-Hard · Dense Pine Forest)* — Thick smoke clouds and reduced local visibility.
4. **Level 4 – The Wildfire Storm** *(Hard · Windy Forest)* — Shifting wind directions driving downwind flames faster.
5. **Level 5 – The Burning Valley** *(Hard · Rocky Forest Valley)* — Multiple independent fire sources, Mud firebreaks, and fast-burning Dry Brush.
6. **Level 6 – Trapped in the Flames** *(Very Hard · Deep Forest)* — Temporary Safe Checkpoints (`2` required), limited stamina regen, and Supply Crates (`+`).
7. **Level 7 – The Last Escape** *(Very Hard · Abandoned Forest Settlement)* — Settlement building ruins, shifting wind, smoke fog, and collapsing obstacles.
8. **Level 8 – The Inferno Challenge** *(Extreme · Forest Fire Disaster Zone)* — All survival mechanics combined across a large disaster map.

*(Levels 9–12 are planned for the next expansion.)*

## Features

- **How To Play Card Before Every Level:** Unique mission briefing, challenges, controls, tips, and tactical map preview before starting or replaying any level.
- **Three Hint Lifelines Per Level:** Live A*-computed **Fire Clue**, **Safe Route**, and **Escape Guidance ("YOUR NEXT MOVE!")**.
- **Strict Sequential Unlocking & Persistence:** Completing Level `N` unlocks Level `N + 1`, saved in `localStorage` along with best scores and times.
- **Controls:** WASD / Arrow Keys, `Shift` to sprint, Touch D-Pad for mobile/tablet, `P`/`Esc` to pause, and procedural Web Audio sound effects with mute toggle.

## Project Structure

```
Forest_Fire/
├── index.html          # Screens, HUD, briefing card, lifelines, and overlays
├── style.css           # Arcade survival styling and responsive layout
├── js/
│   ├── audio.js        # Procedural Web Audio API sound effects
│   ├── levels.js       # Levels 1–8 maps, terrain, hazards, and 12-level config
│   ├── pathfinding.js  # BFS/A* safe-route pathfinding, wind/terrain/checkpoint logic
│   ├── renderer.js     # HTML5 Canvas rendering, smoke visibility fog, wind streaks
│   ├── game.js         # Core loop, collision, wind-driven fire, checkpoints, rules
│   └── ui.js           # Menu, level selection, HUD, lifelines, localStorage
└── README.md
```

## How to Run

Open `index.html` directly in any modern web browser, or serve the folder locally with any static HTTP server.
