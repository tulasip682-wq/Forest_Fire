/**
 * js/pathfinding.js
 * Grid-based BFS / A* pathfinding, safe-route scoring,
 * and live Hint Lifeline generation based on current wildfire state.
 */
(function (global) {
  'use strict';

  const DIRS = [
    { dc: 0, dr: -1, name: 'north' },
    { dc: 1, dr: 0, name: 'east' },
    { dc: 0, dr: 1, name: 'south' },
    { dc: -1, dr: 0, name: 'west' }
  ];

  function key(c, r) {
    return `${c},${r}`;
  }

  function inBounds(levelState, c, r) {
    return c >= 0 && r >= 0 && c < levelState.cols && r < levelState.rows;
  }

  function hasAdjacentFire(levelState, c, r) {
    const { FIRE_STATE } = global.ForestLevels;
    for (const d of DIRS) {
      const nc = c + d.dc;
      const nr = r + d.dr;
      if (inBounds(levelState, nc, nr)) {
        const fs = levelState.fireGrid[nr][nc];
        if (fs === FIRE_STATE.BURNING) return true;
      }
    }
    return false;
  }

  function hasAdjacentWarning(levelState, c, r) {
    const { FIRE_STATE } = global.ForestLevels;
    for (const d of DIRS) {
      const nc = c + d.dc;
      const nr = r + d.dr;
      if (inBounds(levelState, nc, nr)) {
        if (levelState.fireGrid[nr][nc] === FIRE_STATE.WARNING) return true;
      }
    }
    return false;
  }

  /**
   * Pure BFS connectivity check: is there at least one walkable path
   * from (startCol, startRow) to (goalCol, goalRow)?
   */
  function hasValidPath(levelState, startCol, startRow, goalCol, goalRow, blockedExtra = null) {
    const { isTileWalkable } = global.ForestLevels;
    if (!inBounds(levelState, startCol, startRow) || !inBounds(levelState, goalCol, goalRow)) {
      return false;
    }

    const queue = [{ col: startCol, row: startRow }];
    const visited = new Set([key(startCol, startRow)]);
    let head = 0;

    while (head < queue.length) {
      const curr = queue[head++];
      if (curr.col === goalCol && curr.row === goalRow) {
        return true;
      }

      for (const d of DIRS) {
        const nc = curr.col + d.dc;
        const nr = curr.row + d.dr;
        if (!inBounds(levelState, nc, nr)) continue;

        const k = key(nc, nr);
        if (visited.has(k)) continue;
        if (blockedExtra && blockedExtra.has(k)) continue;

        const tile = levelState.tiles[nr][nc];
        const fire = levelState.fireGrid[nr][nc];
        if (!isTileWalkable(tile, fire)) continue;

        visited.add(k);
        queue.push({ col: nc, row: nr });
      }
    }

    return false;
  }

  /**
   * A* safe-route finder. Prefers tiles away from fire, warning zones,
   * and pending branch hazards.
   */
  function findSafePath(levelState, startCol, startRow, goalCol, goalRow, options = {}) {
    const { TILE, FIRE_STATE, isTileWalkable } = global.ForestLevels;
    const avoidWarning = options.avoidWarning !== false;
    const pendingBranches = options.pendingBranches || [];

    const branchSet = new Set(pendingBranches.map((b) => key(b.col, b.row)));
    const startKey = key(startCol, startRow);
    const goalKey = key(goalCol, goalRow);

    const open = [{ col: startCol, row: startRow, g: 0, f: Math.abs(goalCol - startCol) + Math.abs(goalRow - startRow) }];
    const gScore = new Map([[startKey, 0]]);
    const cameFrom = new Map();
    const closed = new Set();

    while (open.length > 0) {
      open.sort((a, b) => a.f - b.f);
      const curr = open.shift();
      const cKey = key(curr.col, curr.row);

      if (cKey === goalKey) {
        const path = [];
        let trace = goalKey;
        while (trace) {
          const [tc, tr] = trace.split(',').map(Number);
          path.push({ col: tc, row: tr });
          trace = cameFrom.get(trace);
        }
        path.reverse();
        return path;
      }

      closed.add(cKey);

      for (const d of DIRS) {
        const nc = curr.col + d.dc;
        const nr = curr.row + d.dr;
        if (!inBounds(levelState, nc, nr)) continue;

        const nKey = key(nc, nr);
        if (closed.has(nKey)) continue;

        const tile = levelState.tiles[nr][nc];
        const fire = levelState.fireGrid[nr][nc];
        if (!isTileWalkable(tile, fire)) continue;
        if (avoidWarning && fire === FIRE_STATE.WARNING && nKey !== goalKey) continue;

        let stepCost = 1;
        if (tile === TILE.BUSH) stepCost += 0.6;
        if (fire === FIRE_STATE.WARNING) stepCost += 12;
        if (hasAdjacentFire(levelState, nc, nr)) stepCost += 5.5;
        else if (hasAdjacentWarning(levelState, nc, nr)) stepCost += 2.2;
        if (branchSet.has(nKey)) stepCost += 15;

        const tentativeG = curr.g + stepCost;
        const prevG = gScore.get(nKey);
        if (prevG === undefined || tentativeG < prevG) {
          cameFrom.set(nKey, cKey);
          gScore.set(nKey, tentativeG);
          const h = Math.abs(goalCol - nc) + Math.abs(goalRow - nr);
          const existing = open.find((n) => n.col === nc && n.row === nr);
          if (existing) {
            existing.g = tentativeG;
            existing.f = tentativeG + h;
          } else {
            open.push({ col: nc, row: nr, g: tentativeG, f: tentativeG + h });
          }
        }
      }
    }

    // Fallback: if strict warning avoidance blocked every path, try allowing warning tiles with penalty
    if (avoidWarning) {
      return findSafePath(levelState, startCol, startRow, goalCol, goalRow, {
        ...options,
        avoidWarning: false
      });
    }

    return null;
  }

  function getNearestFireInfo(levelState, col, row) {
    const { FIRE_STATE } = global.ForestLevels;
    let minDist = Infinity;
    let nearest = null;
    let activeCount = 0;

    for (let r = 0; r < levelState.rows; r++) {
      for (let c = 0; c < levelState.cols; c++) {
        const fs = levelState.fireGrid[r][c];
        if (fs === FIRE_STATE.BURNING || fs === FIRE_STATE.WARNING) {
          if (fs === FIRE_STATE.BURNING) activeCount++;
          const d = Math.hypot(c - col, r - row);
          if (d < minDist) {
            minDist = d;
            nearest = { col: c, row: r, state: fs, dist: d };
          }
        }
      }
    }

    return { minDist, nearest, activeCount };
  }

  function computeDangerLevel(levelState, playerCol, playerRow) {
    const info = getNearestFireInfo(levelState, playerCol, playerRow);
    if (info.minDist <= 1.6) return 'CRITICAL';
    if (info.minDist <= 2.8 || info.activeCount >= 22) return 'HIGH';
    if (info.minDist <= 4.5 || info.activeCount >= 10) return 'MODERATE';
    return 'LOW';
  }

  function describeDirection(dc, dr) {
    const horiz = dc > 0 ? 'east' : dc < 0 ? 'west' : '';
    const vert = dr > 0 ? 'south' : dr < 0 ? 'north' : '';
    if (vert && horiz) return `${vert}-${horiz}`;
    return vert || horiz || 'forward';
  }

  function describeSector(levelState, col, row) {
    const rowRatio = row / Math.max(1, levelState.rows - 1);
    const colRatio = col / Math.max(1, levelState.cols - 1);
    const ns = rowRatio < 0.36 ? 'northern' : rowRatio > 0.64 ? 'southern' : 'central';
    const ew = colRatio < 0.35 ? 'western' : colRatio > 0.65 ? 'eastern' : 'middle';
    return { ns, ew };
  }

  /**
   * Generates deterministic, map-accurate guidance for Hint 1, 2, or 3.
   */
  function generateHint(hintNum, levelState, playerCol, playerRow, pendingBranches = []) {
    const { evac } = levelState;
    const safePath = findSafePath(levelState, playerCol, playerRow, evac.col, evac.row, {
      avoidWarning: true,
      pendingBranches
    });

    const fireInfo = getNearestFireInfo(levelState, playerCol, playerRow);

    if (!safePath || safePath.length === 0) {
      return {
        title: hintNum === 1 ? 'FIRE CLUE' : hintNum === 2 ? 'SAFE ROUTE' : 'YOUR NEXT MOVE!',
        message: 'Warning: Fire is surrounding your immediate position. Move away from flames toward open ground immediately!',
        path: null,
        highlightArea: null,
        waypoint: null,
        dangerSpot: fireInfo.nearest
      };
    }

    // Look ahead along the safe path
    const midIdx = Math.min(safePath.length - 1, 5);
    const midStep = safePath[midIdx];
    const nextIdx = Math.min(safePath.length - 1, 3);
    const nextStep = safePath[nextIdx];

    const routeSector = describeSector(levelState, midStep.col, midStep.row);
    const moveDir = describeDirection(midStep.col - playerCol, midStep.row - playerRow);
    const immediateDir = describeDirection(nextStep.col - playerCol, nextStep.row - playerRow);

    if (hintNum === 1) {
      let fireWarningText = 'Keep clear of nearby amber warning tiles.';
      if (fireInfo.nearest) {
        const fireSector = describeSector(levelState, fireInfo.nearest.col, fireInfo.nearest.row);
        const fireDir = describeDirection(fireInfo.nearest.col - playerCol, fireInfo.nearest.row - playerRow);
        fireWarningText = `Watch the flames building in the ${fireSector.ns} section (to your ${fireDir}).`;
      }
      return {
        title: 'FIRE CLUE',
        message: `${fireWarningText} A safer passage currently looks open toward the ${routeSector.ns} side.`,
        path: null,
        highlightArea: null,
        waypoint: null,
        dangerSpot: fireInfo.nearest
      };
    }

    if (hintNum === 2) {
      const targetSector = describeSector(levelState, midStep.col, midStep.row);
      let avoidText = '';
      if (fireInfo.nearest && fireInfo.minDist < 6) {
        const fireSector = describeSector(levelState, fireInfo.nearest.col, fireInfo.nearest.row);
        avoidText = ` Avoid the ${fireSector.ns} pockets where fire is actively spreading.`;
      }
      return {
        title: 'SAFE ROUTE',
        message: `Head ${moveDir} toward the ${targetSector.ns}-${targetSector.ew} corridor (highlighted on your map).${avoidText}`,
        path: null,
        highlightArea: { col: midStep.col, row: midStep.row, radius: 1.8 },
        waypoint: null,
        dangerSpot: fireInfo.nearest
      };
    }

    // Hint 3: Escape Guidance + YOUR NEXT MOVE!
    const segment = safePath.slice(0, Math.min(safePath.length, 10));
    const waypoint = segment[segment.length - 1];
    const distToEvac = safePath.length - 1;

    let nextMoveMsg = '';
    if (distToEvac <= 4) {
      nextMoveMsg = `Move ${immediateDir} right into the green Evacuation Zone—the final stretch is clear!`;
    } else {
      nextMoveMsg = `Move ${immediateDir} along the glowing green markers toward the ${routeSector.ns} trail (${distToEvac} safe steps to evacuation). Stay clear of any red/amber hazard marks.`;
    }

    return {
      title: 'YOUR NEXT MOVE!',
      message: nextMoveMsg,
      path: segment,
      highlightArea: null,
      waypoint,
      dangerSpot: fireInfo.nearest
    };
  }

  global.ForestPathfinding = {
    hasValidPath,
    findSafePath,
    computeDangerLevel,
    generateHint
  };
})(window);
