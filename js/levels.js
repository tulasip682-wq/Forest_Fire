/**
 * js/levels.js
 * Level definitions, tile constants, terrain rules, and How-To-Play briefing
 * metadata for FOREST FIRE (Phase 1 & 2: Levels 1–8 implemented; 12 total planned).
 */
(function (global) {
  'use strict';

  const TOTAL_PLANNED_LEVELS = 12;

  const TILE = {
    GRASS: 'grass',
    PATH: 'path',
    TREE: 'tree',
    ROCK: 'rock',
    BUSH: 'bush',
    DRY_BRUSH: 'dry_brush',
    MUD: 'mud',
    BARRIER: 'barrier',
    BRANCH: 'branch',
    BUILDING: 'building',
    CHECKPOINT: 'checkpoint',
    SUPPLY: 'supply',
    EVAC: 'evac'
  };

  const FIRE_STATE = {
    NONE: 0,
    WARNING: 1,
    BURNING: 2,
    BURNED: 3
  };

  const CHAR_TO_TILE = {
    '.': TILE.GRASS,
    'P': TILE.PATH,
    'S': TILE.PATH,
    'F': TILE.GRASS,
    'E': TILE.EVAC,
    'T': TILE.TREE,
    '#': TILE.ROCK,
    'b': TILE.BUSH,
    'd': TILE.DRY_BRUSH,
    'M': TILE.MUD,
    'B': TILE.BARRIER,
    'L': TILE.BRANCH,
    'H': TILE.BUILDING,
    'C': TILE.CHECKPOINT,
    '+': TILE.SUPPLY
  };

  const LEVELS = [
    // ==================== LEVEL 1 ====================
    {
      id: 1,
      number: 1,
      name: 'THE FIRST ESCAPE',
      fullTitle: 'LEVEL 1 – THE FIRST ESCAPE',
      difficulty: 'EASY',
      environment: 'Green Forest',
      shortDesc: 'A small wildfire has sparked in the southern woods. Learn to read fire warnings, avoid blocked trails, and reach the eastern evacuation clearing.',
      mission: 'Navigate through the green forest and reach the glowing green evacuation zone before the spreading flames cut off your path.',
      challenges: [
        'Slowly spreading wildfire from the southern woods.',
        'Stationary forest obstacles: trees, rocks, wooden barriers, and fallen logs.',
        'Short central shortcut vs. safer northern ridge path.',
        'Heat zones near active flames that drain health.'
      ],
      controls: [
        'WASD or Arrow Keys (or Touch D-Pad) to move smoothly.',
        'Hold Shift (or Sprint button) to move faster using stamina.',
        'Avoid bright orange burning tiles and amber warning zones.',
        'Use your 3 Hint Lifelines on the right if you get stuck.'
      ],
      tips: [
        'Amber pulsing tiles mean fire is about to ignite there—step clear!',
        'The shorter central trail heats up quickly; the northern trail is safer.',
        'Don’t linger right next to flames or heat will reduce your health.'
      ],
      learningObjectives: [
        'Master smooth WASD/Arrow movement and obstacle avoidance.',
        'Recognize amber pre-ignition warnings before flames erupt.',
        'Compare shorter risky trails against safer northern routes.'
      ],
      tileSize: 48,
      timeLimit: 90,
      fireSpreadInterval: 6.2,
      fireWarningDuration: 2.5,
      wind: null,
      windShiftSchedule: [],
      smokeVisibilityRadius: null,
      limitedStaminaRegen: false,
      requiredCheckpoints: 0,
      checkpoints: [],
      extraIgnitionEvents: [
        { timeElapsed: 28, coords: [[6, 8]] }
      ],
      smokeZones: [],
      fallingBranchSchedule: [],
      map: [
        'TTTTTTTTTTTTTTTT',
        'T..PPPPPPP..b.TT',
        'T.P.T##T.PP..T.T',
        'T.P..b....P.T..T',
        'T.P.TT.L..P...TT',
        'T.PP..B...PPP.ET',
        'TS..b..#....P..T',
        'T..PPP.T.B..PP.T',
        'T.b.P..#..P..b.T',
        'T...PF...FP....T',
        'T..b..T....b...T',
        'TTTTTTTTTTTTTTTT'
      ]
    },

    // ==================== LEVEL 2 ====================
    {
      id: 2,
      number: 2,
      name: 'THE BURNING FOREST',
      fullTitle: 'LEVEL 2 – THE BURNING FOREST',
      difficulty: 'HARD',
      environment: 'Dense Forest',
      shortDesc: 'Multiple fire fronts are converging across a dense forest under heavy smoke. Adapt quickly as central paths collapse and time ticks down.',
      mission: 'Find a safe route through the burning dense forest and reach the distant eastern evacuation point before flames block every path or the countdown expires.',
      challenges: [
        'Faster spreading flames from multiple active fire fronts.',
        'Drifting smoke clouds that reduce visibility and drain stamina.',
        'Falling branches that block corridors after a short warning.',
        'Strict 80-second countdown timer.',
        'Multiple competing routes requiring quick adaptation.'
      ],
      controls: [
        'WASD or Arrow Keys to navigate between obstacles.',
        'Hold Shift to sprint through risky stretches and smoke.',
        'Watch for pulsing red circles—falling branches will block that spot!',
        'Use Hint Lifelines to detect safe corridors when paths close.'
      ],
      tips: [
        'The central gorge is fast at the start, but fire closes it quickly.',
        'Both the northern ridge and southern trail offer longer escape routes.',
        'Move out of smoke clouds to let your stamina recover.'
      ],
      routeOptions: ['Northern Ridge', 'Central Gorge (Fast/Risky)', 'Southern Trail'],
      tileSize: 44,
      timeLimit: 80,
      fireSpreadInterval: 4.5,
      fireWarningDuration: 2.0,
      wind: null,
      windShiftSchedule: [],
      smokeVisibilityRadius: null,
      limitedStaminaRegen: false,
      requiredCheckpoints: 0,
      checkpoints: [],
      extraIgnitionEvents: [
        { timeElapsed: 16, coords: [[9, 7], [13, 7]] },
        { timeElapsed: 32, coords: [[6, 8], [15, 5]] }
      ],
      smokeZones: [
        { cx: 10.5, cy: 6.5, radiusTiles: 2.3, driftX: 0.6, driftY: 0.3, speed: 0.7 },
        { cx: 6.5, cy: 11.5, radiusTiles: 2.0, driftX: 0.5, driftY: -0.4, speed: 0.6 },
        { cx: 15.5, cy: 9.0, radiusTiles: 2.1, driftX: -0.5, driftY: 0.4, speed: 0.65 }
      ],
      fallingBranchSchedule: [
        { timeElapsed: 9, col: 8, row: 7, warningDuration: 2.6 },
        { timeElapsed: 19, col: 14, row: 3, warningDuration: 2.6 },
        { timeElapsed: 28, col: 10, row: 12, warningDuration: 2.6 },
        { timeElapsed: 38, col: 16, row: 7, warningDuration: 2.6 }
      ],
      map: [
        'TTTTTTTTTTTTTTTTTTTTTT',
        'T..PPPPPP..##..PPPPP.T',
        'T.P.T..bP.T..T.P...P.T',
        'T.P.##..PP....PP.T.P.T',
        'T.P....T.#B##B##T..P.T',
        'T.PP.b...P....P.#..P.T',
        'T..P.TT..PF.F...#T.PPT',
        'TS.P....P..##..P...PET',
        'T..P.B..P......P#B.PPT',
        'T.PP..T..PF.F..P.T.P.T',
        'T.P..b...P........b..T',
        'T.P.T##T.#.##...T##T.T',
        'T.PP...P..b..b..P..P.T',
        'T..PPPPPPPPPPPPPPPP..T',
        'TTTTTTTTTTTTTTTTTTTTTT'
      ]
    },

    // ==================== LEVEL 3 ====================
    {
      id: 3,
      number: 3,
      name: 'SMOKE AND SHADOWS',
      fullTitle: 'LEVEL 3 – SMOKE AND SHADOWS',
      difficulty: 'MEDIUM-HARD',
      environment: 'Dense Pine Forest',
      shortDesc: 'Thick smoke blankets the pine forest, obscuring nearby trails while multiple fire zones spread and cut off central paths.',
      mission: 'Navigate through the smoke-filled pine forest, avoid spreading flames and moving smoke hazards, and reach the eastern evacuation point safely.',
      challenges: [
        'NEW MECHANIC: Thick smoke clouds severely reduce local visibility.',
        'Multiple active fire-spreading zones closing central trails.',
        'Drifting smoke hazards that drain stamina inside obscured paths.',
        'Dense pine trees, boulders, and falling branch hazards.'
      ],
      controls: [
        'WASD or Arrow Keys to feel your way through smoky clearings.',
        'Hold Shift to sprint cleanly out of thick smoke pockets.',
        'Watch the Evacuation compass edge arrow when visibility drops.',
        'Use Hint Lifelines to reveal clear corridors through the smoke.'
      ],
      tips: [
        'In thick smoke, your vision narrows—rely on dirt trails and Hint 2/3 if disoriented.',
        'Smoke drains stamina rapidly; step into clear air to recover.',
        'When the central pine corridor catches fire, flank north or south.'
      ],
      tileSize: 44,
      timeLimit: 85,
      fireSpreadInterval: 4.8,
      fireWarningDuration: 2.1,
      wind: null,
      windShiftSchedule: [],
      smokeVisibilityRadius: 3.4,
      limitedStaminaRegen: false,
      requiredCheckpoints: 0,
      checkpoints: [],
      extraIgnitionEvents: [
        { timeElapsed: 15, coords: [[10, 6], [10, 8]] },
        { timeElapsed: 30, coords: [[15, 5], [14, 9]] }
      ],
      smokeZones: [
        { cx: 6.5, cy: 5.5, radiusTiles: 2.9, driftX: 0.9, driftY: 0.5, speed: 0.55 },
        { cx: 11.5, cy: 3.5, radiusTiles: 2.7, driftX: 0.8, driftY: -0.4, speed: 0.6 },
        { cx: 12.0, cy: 10.5, radiusTiles: 2.9, driftX: -0.8, driftY: 0.6, speed: 0.5 },
        { cx: 17.0, cy: 7.5, radiusTiles: 2.6, driftX: 0.6, driftY: -0.7, speed: 0.65 }
      ],
      fallingBranchSchedule: [
        { timeElapsed: 11, col: 9, row: 7, warningDuration: 2.6 },
        { timeElapsed: 24, col: 15, row: 12, warningDuration: 2.6 }
      ],
      map: [
        'TTTTTTTTTTTTTTTTTTTTTT',
        'T..PPPPPP..##..PPPPP.T',
        'T.P.T..bP.T..T.P...P.T',
        'T.P.##..PP....PP.T.P.T',
        'T.P....T.#B##B##T..P.T',
        'T.PP.b...P....P.#..P.T',
        'T..P.TT..PF.F...#T.PPT',
        'TS.P....P..##..P...PET',
        'T..P.B..P......P#B.PPT',
        'T.PP..T..PF.F..P.T.P.T',
        'T.P..b...P........b..T',
        'T.P.T##T.#.##...T##T.T',
        'T.PP...P..b..b..P..P.T',
        'T..PPPPPPPPPPPPPPPP..T',
        'TTTTTTTTTTTTTTTTTTTTTT'
      ]
    },

    // ==================== LEVEL 4 ====================
    {
      id: 4,
      number: 4,
      name: 'THE WILDFIRE STORM',
      fullTitle: 'LEVEL 4 – THE WILDFIRE STORM',
      difficulty: 'HARD',
      environment: 'Windy Forest',
      shortDesc: 'Fierce gusts drive the wildfire eastward before shifting direction mid-storm, turning safe upwind paths into downwind danger zones.',
      mission: 'Escape the windy forest before wind-driven flames overtake the eastern clearings or the 75-second storm countdown expires.',
      challenges: [
        'NEW MECHANIC: Shifting Wind drives fire faster downwind and slows upwind spread.',
        'Wind shifts mid-level (East -> South -> North-East), changing safe routes.',
        'Falling trees and collapsing barriers along windy ridges.',
        'Tight 75-second countdown timer.'
      ],
      controls: [
        'Check the live WIND indicator in the top HUD and wind streaks on screen.',
        'Move perpendicular or upwind of flames rather than running downwind.',
        'Hold Shift to outrun fast downwind flame surges.',
        'Watch for red falling-tree warnings along trails.'
      ],
      tips: [
        'Fire spreads almost twice as fast in the direction the wind is blowing!',
        'When the wind shifts South at 18s, the northern ridge becomes much safer.',
        'Avoid staying directly east of burning tiles while an East wind blows.'
      ],
      tileSize: 44,
      timeLimit: 75,
      fireSpreadInterval: 5.0,
      fireWarningDuration: 2.0,
      wind: { dirCol: 1, dirRow: 0, label: 'EAST →', strength: 1.7 },
      windShiftSchedule: [
        { timeElapsed: 18, dirCol: 0, dirRow: 1, label: 'SOUTH ↓', strength: 1.7 },
        { timeElapsed: 36, dirCol: 1, dirRow: -1, label: 'N-EAST ↗', strength: 1.65 }
      ],
      smokeVisibilityRadius: null,
      limitedStaminaRegen: false,
      requiredCheckpoints: 0,
      checkpoints: [],
      extraIgnitionEvents: [
        { timeElapsed: 18, coords: [[9, 6], [9, 8]] },
        { timeElapsed: 32, coords: [[15, 11]] }
      ],
      smokeZones: [
        { cx: 13.5, cy: 7.5, radiusTiles: 2.2, driftX: 1.1, driftY: 0.2, speed: 0.9 }
      ],
      fallingBranchSchedule: [
        { timeElapsed: 8, col: 9, row: 3, warningDuration: 2.5 },
        { timeElapsed: 16, col: 11, row: 7, warningDuration: 2.5 },
        { timeElapsed: 25, col: 14, row: 12, warningDuration: 2.5 },
        { timeElapsed: 34, col: 17, row: 4, warningDuration: 2.5 }
      ],
      map: [
        'TTTTTTTTTTTTTTTTTTTTTT',
        'T..PPPPPPP.##..PPPPP.T',
        'T.P.T..b.PT..T.P...P.T',
        'T.P.##..PP....PP.T.P.T',
        'T.P....T.#B##B##T..P.T',
        'T.PP.b...P....P.#..P.T',
        'T..P.TT..PF.F...#T.PPT',
        'TS.P....P..##..P...PET',
        'T..P.B..P......P#B.PPT',
        'T.PP..T..PF.F..P.T.P.T',
        'T.P..b...P........b..T',
        'T.P.T##T.#.##...T##T.T',
        'T.PP...P..b..b..P..P.T',
        'T..PPPPPPPPPPPPPPPP..T',
        'TTTTTTTTTTTTTTTTTTTTTT'
      ]
    },

    // ==================== LEVEL 5 ====================
    {
      id: 5,
      number: 5,
      name: 'THE BURNING VALLEY',
      fullTitle: 'LEVEL 5 – THE BURNING VALLEY',
      difficulty: 'HARD',
      environment: 'Rocky Forest Valley',
      shortDesc: 'Five independent fire pockets burn across a rugged valley of mud bogs, dry tinder brush, and narrow rock passes.',
      mission: 'Plan your route carefully across varying valley terrain, avoid multiple independent fire sources, and reach the eastern pass.',
      challenges: [
        'NEW MECHANIC: Terrain affects speed & fire—Mud slows you but blocks fire; Dry Brush burns rapidly!',
        'Five independent fire sources closing narrow rocky passes.',
        'Thick smoke pockets settling in lower valley basins.',
        'Multiple competing routes where careful planning beats blind sprinting.'
      ],
      controls: [
        'WASD or Arrow Keys to thread through narrow rock bottlenecks.',
        'Sprint across Mud patches if safe, or save stamina for Dry Brush zones.',
        'Use Hint Lifelines if multiple fire fronts obscure which valley pass is open.'
      ],
      tips: [
        'Dark brown Mud tiles slow your movement, but fire CANNOT burn across them.',
        'Yellow-brown Dry Brush ignites very fast—cross early or avoid it!',
        'The northern canyon pass and southern mud flats offer contrasting routes.'
      ],
      tileSize: 40,
      timeLimit: 85,
      fireSpreadInterval: 4.5,
      fireWarningDuration: 2.0,
      wind: null,
      windShiftSchedule: [],
      smokeVisibilityRadius: 4.2,
      limitedStaminaRegen: false,
      requiredCheckpoints: 0,
      checkpoints: [],
      extraIgnitionEvents: [
        { timeElapsed: 18, coords: [[11, 4], [12, 10]] },
        { timeElapsed: 34, coords: [[17, 5], [17, 10]] }
      ],
      smokeZones: [
        { cx: 9.0, cy: 7.5, radiusTiles: 2.4, driftX: 0.6, driftY: 0.4, speed: 0.6 },
        { cx: 16.5, cy: 11.0, radiusTiles: 2.3, driftX: -0.5, driftY: 0.5, speed: 0.55 }
      ],
      fallingBranchSchedule: [
        { timeElapsed: 12, col: 10, row: 7, warningDuration: 2.5 },
        { timeElapsed: 26, col: 15, row: 2, warningDuration: 2.5 }
      ],
      map: [
        'TTTTTTTTTTTTTTTTTTTTTTTT',
        'T..PPPPPP#M##M#PPPPPP..T',
        'T.P.#..dP.M..M.P..#..P.T',
        'T.P..##.PP....PP.#.T.P.T',
        'T.P.dd.T.#B##B##T.dd.P.T',
        'T.PP.F...P.MM.P.#....P.T',
        'T..P.#T..P.d..P..#T.PP.T',
        'TS.P....P..##..P.F..PPET',
        'T..P.B..P..d...P#B..PP.T',
        'T.PP.#T..PF..FP..#T..P.T',
        'T.P..dd..P....P..dd..P.T',
        'T.P.#M#T.#.##...T#M#.P.T',
        'T.PP.M.P..b..b..P.M.PP.T',
        'T..PPPPPPPMMMMPPPPPPP..T',
        'TTTTTTTTTTTTTTTTTTTTTTTT'
      ]
    },

    // ==================== LEVEL 6 ====================
    {
      id: 6,
      number: 6,
      name: 'TRAPPED IN THE FLAMES',
      fullTitle: 'LEVEL 6 – TRAPPED IN THE FLAMES',
      difficulty: 'VERY HARD',
      environment: 'Deep Forest',
      shortDesc: 'Rapid flames sweep through the deep forest. Visit temporary safe checkpoints to resupply limited stamina and unlock the final evacuation gate.',
      mission: 'Navigate between active temporary safe zones (visit 2 checkpoints), conserve limited stamina, and escape through the unlocked evacuation point.',
      challenges: [
        'NEW MECHANIC: Visit 2 Temporary Safe Checkpoints (cyan pads) to unlock EVAC!',
        'NEW MECHANIC: Limited stamina recovery outside safe zones—use Supply Crates (+).',
        'Some checkpoints (like the central one) can become blocked as flames converge.',
        'Rapidly spreading fire fronts and frequent falling branch hazards.'
      ],
      controls: [
        'Follow blue/cyan CHECKPOINT indicators first until 2/2 checkpoints are secured.',
        'Stand briefly on cyan Safe Zones to block heat and recharge health & stamina.',
        'Pick up green Supply Crates (+) for an instant health & stamina boost.'
      ],
      tips: [
        'The Central Safe Zone gets surrounded quickly—grab it early or route via North & South-East!',
        'Hint Lifelines automatically guide you to the nearest reachable checkpoint, then to EVAC.',
        'Conserve Sprint for emergencies since stamina regenerates slowly here.'
      ],
      tileSize: 40,
      timeLimit: 90,
      fireSpreadInterval: 4.7,
      fireWarningDuration: 2.0,
      wind: null,
      windShiftSchedule: [],
      smokeVisibilityRadius: null,
      limitedStaminaRegen: true,
      requiredCheckpoints: 2,
      checkpoints: [
        { id: 'cp1', name: 'North Ranger Post', col: 9, row: 2, bonusHealth: 22, bonusStamina: 45 },
        { id: 'cp2', name: 'Central Clearing', col: 11, row: 7, bonusHealth: 22, bonusStamina: 45 },
        { id: 'cp3', name: 'South-East Shelter', col: 17, row: 12, bonusHealth: 22, bonusStamina: 45 }
      ],
      extraIgnitionEvents: [
        { timeElapsed: 14, coords: [[9, 6], [13, 8]] },
        { timeElapsed: 26, coords: [[7, 10], [15, 5]] }
      ],
      smokeZones: [
        { cx: 12.0, cy: 5.5, radiusTiles: 2.3, driftX: 0.7, driftY: 0.4, speed: 0.7 },
        { cx: 15.0, cy: 10.5, radiusTiles: 2.2, driftX: -0.6, driftY: 0.4, speed: 0.65 }
      ],
      fallingBranchSchedule: [
        { timeElapsed: 10, col: 7, row: 7, warningDuration: 2.5 },
        { timeElapsed: 20, col: 13, row: 2, warningDuration: 2.5 },
        { timeElapsed: 30, col: 14, row: 12, warningDuration: 2.5 }
      ],
      map: [
        'TTTTTTTTTTTTTTTTTTTTTTTT',
        'T..PPPPPP..##..PPPPPP..T',
        'T.P.T..bPC.T.T.P...+P..T',
        'T.P.##..PP....PP.#.T.P.T',
        'T.P....T.#B##B##T....P.T',
        'T.PP.b...P....P.#..b.P.T',
        'T..P.TT.FP....PF.#T.PP.T',
        'TS.P....P..C...P...PPPET',
        'T..P.B..P..#...P#B..PP.T',
        'T.PP..T.FP....FP.T...P.T',
        'T.P..b+..P....P.....b..T',
        'T.P.T##T.#.##...T##T.P.T',
        'T.PP...P..b..b..PC..PP.T',
        'T..PPPPPPPPPPPPPPPPPP..T',
        'TTTTTTTTTTTTTTTTTTTTTTTT'
      ]
    },

    // ==================== LEVEL 7 ====================
    {
      id: 7,
      number: 7,
      name: 'THE LAST ESCAPE',
      fullTitle: 'LEVEL 7 – THE LAST ESCAPE',
      difficulty: 'VERY HARD',
      environment: 'Abandoned Forest Settlement',
      shortDesc: 'Escape a burning abandoned timber settlement where collapsing cabins, shifting winds, and thick smoke cut across village streets.',
      mission: 'Navigate the abandoned forest settlement streets, adapt as collapsing obstacles and wind-driven smoke alter paths, and reach evacuation.',
      challenges: [
        'NEW MECHANIC: Abandoned settlement buildings and barricaded alleys.',
        'Wind-driven flames shifting from East to North mid-escape.',
        'Thick smoke clouds reducing visibility inside settlement alleys.',
        'Collapsing timber obstacles blocking shortcuts under an 85s countdown.'
      ],
      controls: [
        'Use WASD / Arrows to weave around stone cabin ruins (H) and fences (B).',
        'Monitor the WIND HUD indicator and avoid downwind street corridors.',
        'Use Hint Lifelines when smoke and collapsed alleys force detours.'
      ],
      tips: [
        'Stone settlement walls (H) block fire as well as movement—use them as shields!',
        'The central settlement street is fastest early on, but collapses first.',
        'A longer southern mud road remains reliable when wind shifts North.'
      ],
      tileSize: 38,
      timeLimit: 85,
      fireSpreadInterval: 4.1,
      fireWarningDuration: 1.9,
      wind: { dirCol: 1, dirRow: 0, label: 'EAST →', strength: 1.65 },
      windShiftSchedule: [
        { timeElapsed: 22, dirCol: 0, dirRow: -1, label: 'NORTH ↑', strength: 1.65 }
      ],
      smokeVisibilityRadius: 3.8,
      limitedStaminaRegen: false,
      requiredCheckpoints: 0,
      checkpoints: [],
      extraIgnitionEvents: [
        { timeElapsed: 14, coords: [[8, 6], [14, 9]] },
        { timeElapsed: 28, coords: [[11, 3], [17, 10]] }
      ],
      smokeZones: [
        { cx: 9.5, cy: 8.0, radiusTiles: 2.6, driftX: 0.8, driftY: 0.4, speed: 0.65 },
        { cx: 16.0, cy: 5.5, radiusTiles: 2.5, driftX: 0.6, driftY: -0.6, speed: 0.7 },
        { cx: 17.5, cy: 11.5, radiusTiles: 2.4, driftX: -0.7, driftY: 0.3, speed: 0.6 }
      ],
      fallingBranchSchedule: [
        { timeElapsed: 9, col: 10, row: 8, warningDuration: 2.4 },
        { timeElapsed: 18, col: 13, row: 2, warningDuration: 2.4 },
        { timeElapsed: 27, col: 16, row: 8, warningDuration: 2.4 },
        { timeElapsed: 36, col: 19, row: 13, warningDuration: 2.4 }
      ],
      map: [
        'TTTTTTTTTTTTTTTTTTTTTTTT',
        'T..PPPPPPP.H#H.PPPPPP..T',
        'T.P.HH.b.P.H.H.P.HH..P.T',
        'T.P.HH..PP....PP.HH..P.T',
        'T.P....B.#H##H##B....P.T',
        'T.PP.b...P....P.#.dd.P.T',
        'T..P.TT.FP....PF.#H.PP.T',
        'TS.P....P..##..P...P...T',
        'T..P.B..P......P#B.P.PET',
        'T.PP..H.FP....FP.H.P.P.T',
        'T.P..bH..P....P..H..bP.T',
        'T.P.T##T.#.##...T##T.P.T',
        'T.PP...P..d..d..P....P.T',
        'T..PPPPPMMMMMMMMPPPPP..T',
        'T.b....P........P....b.T',
        'TTTTTTTTTTTTTTTTTTTTTTTT'
      ]
    },

    // ==================== LEVEL 8 ====================
    {
      id: 8,
      number: 8,
      name: 'THE INFERNO CHALLENGE',
      fullTitle: 'LEVEL 8 – THE INFERNO CHALLENGE',
      difficulty: 'EXTREME',
      environment: 'Forest Fire Disaster Zone',
      shortDesc: 'Every wildfire hazard converges in a massive disaster zone: shifting winds, thick smoke, collapsing ruins, rugged terrain, and checkpoint evacuations.',
      mission: 'Combine everything you have learned: secure 2 Temporary Safe Checkpoints, manage limited resources across shifting terrain, and reach the final Stage 8 evacuation zone.',
      challenges: [
        'ALL MECHANICS COMBINED: Multiple fire sources + rapid spread.',
        'Shifting wind currents, thick smoke fog, and collapsing hazards.',
        'Visit 2 Temporary Safe Checkpoints to unlock Evacuation.',
        'Limited stamina recovery, Supply Crates (+), Mud, and Dry Brush.',
        'Extreme 95-second disaster zone countdown.'
      ],
      controls: [
        'WASD / Arrows to navigate; Shift to sprint cleanly across danger gaps.',
        'Track both CHECKPOINTS (0/2) and WIND direction in the top HUD.',
        'Use all 3 Hint Lifelines strategically when routes shift dynamically.'
      ],
      tips: [
        'Checkpoints restore health & stamina—plan a route connecting 2 active safe zones.',
        'Use Mud (M) and Stone Ruins (H) as natural firebreaks against downwind surges.',
        'Surviving Stage 8 completes this expansion and prepares you for Levels 9–12!'
      ],
      tileSize: 36,
      timeLimit: 95,
      fireSpreadInterval: 4.6,
      fireWarningDuration: 1.95,
      wind: { dirCol: 1, dirRow: 0, label: 'EAST →', strength: 1.75 },
      windShiftSchedule: [
        { timeElapsed: 20, dirCol: 1, dirRow: 1, label: 'S-EAST ↘', strength: 1.7 },
        { timeElapsed: 40, dirCol: 0, dirRow: -1, label: 'NORTH ↑', strength: 1.7 }
      ],
      smokeVisibilityRadius: 3.6,
      limitedStaminaRegen: true,
      requiredCheckpoints: 2,
      checkpoints: [
        { id: 'cp1', name: 'North Watchtower', col: 10, row: 2, bonusHealth: 24, bonusStamina: 50 },
        { id: 'cp2', name: 'Central Bunker', col: 12, row: 8, bonusHealth: 24, bonusStamina: 50 },
        { id: 'cp3', name: 'South Ridge Depot', col: 18, row: 13, bonusHealth: 24, bonusStamina: 50 }
      ],
      extraIgnitionEvents: [
        { timeElapsed: 13, coords: [[8, 6], [15, 9]] },
        { timeElapsed: 26, coords: [[11, 4], [17, 6]] },
        { timeElapsed: 38, coords: [[6, 11], [20, 10]] }
      ],
      smokeZones: [
        { cx: 8.5, cy: 5.5, radiusTiles: 2.5, driftX: 0.9, driftY: 0.4, speed: 0.7 },
        { cx: 14.5, cy: 9.5, radiusTiles: 2.6, driftX: -0.7, driftY: 0.5, speed: 0.65 },
        { cx: 19.5, cy: 5.0, radiusTiles: 2.4, driftX: 0.6, driftY: -0.5, speed: 0.75 }
      ],
      fallingBranchSchedule: [
        { timeElapsed: 9, col: 9, row: 8, warningDuration: 2.4 },
        { timeElapsed: 19, col: 14, row: 2, warningDuration: 2.4 },
        { timeElapsed: 29, col: 16, row: 14, warningDuration: 2.4 },
        { timeElapsed: 39, col: 21, row: 8, warningDuration: 2.4 }
      ],
      map: [
        'TTTTTTTTTTTTTTTTTTTTTTTTTT',
        'T..PPPPPPP..H#H..PPPPPP..T',
        'T.P.HH.b.PC.H.H.P.HH.+P..T',
        'T.P.HH..PP.....PP.HH..P..T',
        'T.P....B.#H###H#B.....P..T',
        'T.PP.b...P.MM..P.#.dd.P..T',
        'T..P.TT.FP.....PF.#H.PP..T',
        'TS.P....P..###..P....P...T',
        'T..P.B..P...C...P#B..P.PET',
        'T.PP..H.FP.....FP.H..P.P.T',
        'T.P.+bH..P.....P..H...bP.T',
        'T.P.T##T.#.###...T##T..P.T',
        'T.PP...P..dd.dd..P.....P.T',
        'T.P..M.P.........PC.M.PP.T',
        'T..PPPPPMMMMMMMMMPPPPPP..T',
        'TTTTTTTTTTTTTTTTTTTTTTTTTT'
      ]
    }
  ];

  function getLevelById(id) {
    return LEVELS.find((lvl) => lvl.id === Number(id)) || LEVELS[0];
  }

  function getNextLevel(currentId) {
    return LEVELS.find((lvl) => lvl.id === Number(currentId) + 1) || null;
  }

  /**
   * Parses a level config into fresh mutable grid/fire/checkpoint arrays for a new attempt.
   */
  function createLevelInstance(levelId) {
    const cfg = getLevelById(levelId);
    const rows = cfg.map.length;
    const cols = cfg.map[0].length;
    const tiles = [];
    const fireGrid = [];
    const fireTimers = [];

    let start = { col: 1, row: 1 };
    let evac = { col: cols - 2, row: Math.floor(rows / 2) };
    const initialFires = [];

    for (let r = 0; r < rows; r++) {
      const tileRow = [];
      const fireRow = [];
      const timerRow = [];
      const line = cfg.map[r];
      for (let c = 0; c < cols; c++) {
        const ch = line[c] || '.';
        const tileType = CHAR_TO_TILE[ch] || TILE.GRASS;
        tileRow.push(tileType);

        if (ch === 'S') start = { col: c, row: r };
        if (ch === 'E') evac = { col: c, row: r };

        if (ch === 'F') {
          fireRow.push(FIRE_STATE.BURNING);
          timerRow.push(0);
          initialFires.push({ col: c, row: r });
        } else {
          fireRow.push(FIRE_STATE.NONE);
          timerRow.push(0);
        }
      }
      tiles.push(tileRow);
      fireGrid.push(fireRow);
      fireTimers.push(timerRow);
    }

    const checkpoints = (cfg.checkpoints || []).map((cp) => ({
      ...cp,
      visited: false,
      lost: false
    }));

    return {
      config: cfg,
      rows,
      cols,
      tileSize: cfg.tileSize,
      tiles,
      fireGrid,
      fireTimers,
      start,
      evac,
      initialFires,
      checkpoints,
      checkpointsVisited: 0,
      requiredCheckpoints: cfg.requiredCheckpoints || 0,
      wind: cfg.wind ? { ...cfg.wind } : null
    };
  }

  function isTileWalkable(tileType, fireState) {
    if (
      tileType === TILE.TREE ||
      tileType === TILE.ROCK ||
      tileType === TILE.BARRIER ||
      tileType === TILE.BRANCH ||
      tileType === TILE.BUILDING
    ) {
      return false;
    }
    if (fireState === FIRE_STATE.BURNING) {
      return false;
    }
    return true;
  }

  function isTileFlammable(tileType) {
    return (
      tileType === TILE.GRASS ||
      tileType === TILE.PATH ||
      tileType === TILE.BUSH ||
      tileType === TILE.DRY_BRUSH
    );
  }

  function getTerrainSpeedMultiplier(tileType) {
    if (tileType === TILE.BUSH) return 0.78;
    if (tileType === TILE.DRY_BRUSH) return 0.85;
    if (tileType === TILE.MUD) return 0.66;
    return 1.0;
  }

  global.ForestLevels = {
    TOTAL_PLANNED_LEVELS,
    TILE,
    FIRE_STATE,
    LEVELS,
    getLevelById,
    getNextLevel,
    createLevelInstance,
    isTileWalkable,
    isTileFlammable,
    getTerrainSpeedMultiplier
  };
})(window);
