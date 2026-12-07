/**
 * js/game.js
 * Core simulation loop, player physics & collision, wildfire spreading,
 * environmental hazards, scoring, pause/restart, and win/lose checks.
 */
(function (global) {
  'use strict';

  const GameEngine = {
    canvas: null,
    ctx: null,
    callbacks: {},

    running: false,
    paused: false,
    ended: false,
    rafId: null,
    lastTimestamp: 0,
    simTime: 0,

    level: null,
    timeLeft: 90,
    elapsedTime: 0,
    score: 0,

    fireSpreadTimer: 0,
    triggeredIgnitions: null,
    triggeredBranches: null,
    pendingBranches: [],
    smokeClouds: [],
    particles: [],

    hintsUsed: [false, false, false],
    activeHint: null,
    safeRoutePulse: null,
    routeCheckTimer: 0,

    keys: {
      up: false,
      down: false,
      left: false,
      right: false,
      sprint: false
    },

    player: {
      x: 0,
      y: 0,
      radius: 13,
      baseSpeed: 138,
      health: 100,
      stamina: 100,
      isMoving: false,
      isSprinting: false,
      walkPhase: 0,
      dirX: 1,
      dirY: 0,
      damageFlash: 0
    },

    init(canvas, callbacks) {
      this.canvas = canvas;
      this.ctx = canvas.getContext('2d');
      this.callbacks = callbacks || {};
      this._bindKeyboard();
    },

    _bindKeyboard() {
      window.addEventListener('keydown', (e) => {
        if (!this.running || this.ended) return;

        if (e.code === 'KeyP' || e.code === 'Escape') {
          e.preventDefault();
          if (this.callbacks.onTogglePause) this.callbacks.onTogglePause();
          return;
        }

        if (this.paused) return;

        switch (e.code) {
          case 'KeyW':
          case 'ArrowUp':
            this.keys.up = true;
            e.preventDefault();
            break;
          case 'KeyS':
          case 'ArrowDown':
            this.keys.down = true;
            e.preventDefault();
            break;
          case 'KeyA':
          case 'ArrowLeft':
            this.keys.left = true;
            e.preventDefault();
            break;
          case 'KeyD':
          case 'ArrowRight':
            this.keys.right = true;
            e.preventDefault();
            break;
          case 'ShiftLeft':
          case 'ShiftRight':
            this.keys.sprint = true;
            break;
        }
      });

      window.addEventListener('keyup', (e) => {
        switch (e.code) {
          case 'KeyW':
          case 'ArrowUp':
            this.keys.up = false;
            break;
          case 'KeyS':
          case 'ArrowDown':
            this.keys.down = false;
            break;
          case 'KeyA':
          case 'ArrowLeft':
            this.keys.left = false;
            break;
          case 'KeyD':
          case 'ArrowRight':
            this.keys.right = false;
            break;
          case 'ShiftLeft':
          case 'ShiftRight':
            this.keys.sprint = false;
            break;
        }
      });
    },

    setTouchInput(dir, active) {
      if (dir in this.keys) {
        this.keys[dir] = active;
      }
    },

    clearInputs() {
      this.keys.up = false;
      this.keys.down = false;
      this.keys.left = false;
      this.keys.right = false;
      this.keys.sprint = false;
    },

    startLevel(levelId) {
      this.stop();
      const level = global.ForestLevels.createLevelInstance(levelId);
      this.level = level;

      this.canvas.width = level.cols * level.tileSize;
      this.canvas.height = level.rows * level.tileSize;

      this.timeLeft = level.config.timeLimit;
      this.elapsedTime = 0;
      this.simTime = 0;
      this.score = 0;
      this.fireSpreadTimer = 0;
      this.routeCheckTimer = 0;

      this.triggeredIgnitions = new Set();
      this.triggeredBranches = new Set();
      this.pendingBranches = [];
      this.particles = [];

      // Clone smoke clouds
      this.smokeClouds = (level.config.smokeZones || []).map((sz) => ({
        baseX: sz.cx,
        baseY: sz.cy,
        x: sz.cx,
        y: sz.cy,
        radiusTiles: sz.radiusTiles,
        driftX: sz.driftX,
        driftY: sz.driftY,
        speed: sz.speed
      }));

      // Reset hints
      this.hintsUsed = [false, false, false];
      this.activeHint = null;

      // Reset player
      const ts = level.tileSize;
      this.player = {
        x: (level.start.col + 0.5) * ts,
        y: (level.start.row + 0.5) * ts,
        radius: Math.round(ts * 0.28),
        baseSpeed: levelId === 1 ? 142 : 148,
        health: 100,
        stamina: 100,
        isMoving: false,
        isSprinting: false,
        walkPhase: 0,
        dirX: 1,
        dirY: 0,
        damageFlash: 0
      };

      this.clearInputs();
      this.running = true;
      this.paused = false;
      this.ended = false;
      this._recalculateSafeRoute();

      if (this.callbacks.onHudUpdate) {
        this.callbacks.onHudUpdate(this.getHudSnapshot());
      }

      this.lastTimestamp = performance.now();
      this.rafId = requestAnimationFrame((t) => this._loop(t));
    },

    pause() {
      if (!this.running || this.ended) return;
      this.paused = true;
      this.clearInputs();
    },

    resume() {
      if (!this.running || this.ended) return;
      this.paused = false;
      this.lastTimestamp = performance.now();
    },

    stop() {
      this.running = false;
      this.paused = false;
      this.clearInputs();
      if (this.rafId) {
        cancelAnimationFrame(this.rafId);
        this.rafId = null;
      }
    },

    getPlayerGridPos() {
      const ts = this.level.tileSize;
      return {
        col: Math.max(0, Math.min(this.level.cols - 1, Math.floor(this.player.x / ts))),
        row: Math.max(0, Math.min(this.level.rows - 1, Math.floor(this.player.y / ts)))
      };
    },

    useHint(hintNum) {
      if (!this.running || this.paused || this.ended) return null;
      const idx = hintNum - 1;
      if (idx < 0 || idx > 2 || this.hintsUsed[idx]) return null;

      this.hintsUsed[idx] = true;
      const pos = this.getPlayerGridPos();
      const result = global.ForestPathfinding.generateHint(
        hintNum,
        this.level,
        pos.col,
        pos.row,
        this.pendingBranches
      );

      this.activeHint = {
        ...result,
        expiresAt: this.simTime + (hintNum === 3 ? 8.5 : 6.0)
      };

      global.ForestAudio.playHint();

      if (this.callbacks.onHudUpdate) {
        this.callbacks.onHudUpdate(this.getHudSnapshot());
      }
      return result;
    },

    _loop(timestamp) {
      if (!this.running) return;

      const rawDt = (timestamp - this.lastTimestamp) / 1000;
      this.lastTimestamp = timestamp;
      const dt = Math.min(0.05, Math.max(0, rawDt));

      if (!this.paused && !this.ended) {
        this._update(dt);
      }

      global.ForestRenderer.renderGame(
        this.ctx,
        {
          level: this.level,
          player: this.player,
          particles: this.particles,
          smokeClouds: this.smokeClouds,
          pendingBranches: this.pendingBranches,
          activeHint: this.activeHint,
          safeRoutePulse: this.safeRoutePulse
        },
        this.simTime
      );

      this.rafId = requestAnimationFrame((t) => this._loop(t));
    },

    _update(dt) {
      this.simTime += dt;
      this.elapsedTime += dt;
      this.timeLeft = Math.max(0, this.timeLeft - dt);

      if (this.timeLeft <= 0) {
        this._triggerLose('The countdown timer expired before you reached the evacuation point.');
        return;
      }

      this._updateSmokeClouds();
      this._updatePlayer(dt);
      if (this.ended) return;

      this._updateFireSystem(dt);
      if (this.ended) return;

      this._updateFallingBranches(dt);
      if (this.ended) return;

      this._updateParticles(dt);

      // Periodic safe-route check to detect if wildfire cut off all paths
      this.routeCheckTimer += dt;
      if (this.routeCheckTimer >= 0.45) {
        this.routeCheckTimer = 0;
        this._recalculateSafeRoute();
        const pos = this.getPlayerGridPos();
        const hasPath = global.ForestPathfinding.hasValidPath(
          this.level,
          pos.col,
          pos.row,
          this.level.evac.col,
          this.level.evac.row
        );
        if (!hasPath) {
          this._triggerLose('The spreading wildfire and fallen obstacles cut off every remaining escape route.');
          return;
        }
      }

      // Live score preview
      const hintsCount = this.hintsUsed.filter(Boolean).length;
      this.score = Math.max(
        0,
        Math.round(
          this.level.config.id * 500 +
            this.timeLeft * 12 +
            this.player.health * 5 -
            hintsCount * 100
        )
      );

      if (this.callbacks.onHudUpdate) {
        this.callbacks.onHudUpdate(this.getHudSnapshot());
      }
    },

    _recalculateSafeRoute() {
      const pos = this.getPlayerGridPos();
      this.safeRoutePulse = global.ForestPathfinding.findSafePath(
        this.level,
        pos.col,
        pos.row,
        this.level.evac.col,
        this.level.evac.row,
        { avoidWarning: true, pendingBranches: this.pendingBranches }
      );
    },

    _updateSmokeClouds() {
      for (const sc of this.smokeClouds) {
        sc.x = sc.baseX + Math.sin(this.simTime * sc.speed) * sc.driftX;
        sc.y = sc.baseY + Math.cos(this.simTime * sc.speed * 0.85) * sc.driftY;
      }
    },

    _inSmokeCloud() {
      const ts = this.level.tileSize;
      const px = this.player.x / ts;
      const py = this.player.y / ts;
      for (const sc of this.smokeClouds) {
        const dist = Math.hypot(px - sc.x, py - sc.y);
        if (dist <= sc.radiusTiles * 0.88) return true;
      }
      return false;
    },

    _updatePlayer(dt) {
      const { TILE, FIRE_STATE } = global.ForestLevels;
      const p = this.player;
      const ts = this.level.tileSize;

      if (p.damageFlash > 0) {
        p.damageFlash = Math.max(0, p.damageFlash - dt * 2.2);
      }

      let ix = (this.keys.right ? 1 : 0) - (this.keys.left ? 1 : 0);
      let iy = (this.keys.down ? 1 : 0) - (this.keys.up ? 1 : 0);
      const mag = Math.hypot(ix, iy);

      p.isMoving = mag > 0;
      if (p.isMoving) {
        ix /= mag;
        iy /= mag;
        p.dirX = ix;
        p.dirY = iy;
      }

      const inSmoke = this._inSmokeCloud();

      // Stamina & Sprint
      if (this.keys.sprint && p.isMoving && p.stamina > 2 && !inSmoke) {
        p.isSprinting = true;
        p.stamina = Math.max(0, p.stamina - 28 * dt);
      } else {
        p.isSprinting = false;
        if (inSmoke) {
          p.stamina = Math.max(0, p.stamina - 22 * dt);
        } else {
          p.stamina = Math.min(100, p.stamina + 20 * dt);
        }
      }

      const gridPos = this.getPlayerGridPos();
      const currentTile = this.level.tiles[gridPos.row][gridPos.col];
      let speed = p.baseSpeed;
      if (p.isSprinting) speed *= 1.42;
      if (currentTile === TILE.BUSH) speed *= 0.78;
      if (inSmoke) speed *= 0.84;

      if (p.isMoving) {
        p.walkPhase += dt * (p.isSprinting ? 18 : 12);
        global.ForestAudio.playStep();

        const nextX = p.x + ix * speed * dt;
        if (!this._collidesAt(nextX, p.y)) {
          p.x = nextX;
        }

        const nextY = p.y + iy * speed * dt;
        if (!this._collidesAt(p.x, nextY)) {
          p.y = nextY;
        }
      }

      // Clamp to playable bounds
      p.x = Math.max(p.radius, Math.min(this.canvas.width - p.radius, p.x));
      p.y = Math.max(p.radius, Math.min(this.canvas.height - p.radius, p.y));

      // Check Evacuation Win!
      const evacX = (this.level.evac.col + 0.5) * ts;
      const evacY = (this.level.evac.row + 0.5) * ts;
      if (Math.hypot(p.x - evacX, p.y - evacY) < ts * 0.56) {
        this._triggerWin();
        return;
      }

      // Check Heat Zone / Warning tile damage
      const posAfter = this.getPlayerGridPos();
      const fireHere = this.level.fireGrid[posAfter.row][posAfter.col];
      let heatDps = 0;

      if (fireHere === FIRE_STATE.BURNING) {
        heatDps = 55;
      } else if (fireHere === FIRE_STATE.WARNING) {
        heatDps = 7;
      } else if (this._isAdjacentToBurning(posAfter.col, posAfter.row)) {
        heatDps = 16;
      }

      if (heatDps > 0) {
        p.health = Math.max(0, p.health - heatDps * dt);
        p.damageFlash = 0.85;
        global.ForestAudio.playDamage();
        if (p.health <= 0) {
          this._triggerLose('Extreme wildfire heat and flames depleted your health.');
        }
      }
    },

    _collidesAt(cx, cy) {
      const { isTileWalkable } = global.ForestLevels;
      const ts = this.level.tileSize;
      const r = this.player.radius;

      const minCol = Math.floor((cx - r) / ts);
      const maxCol = Math.floor((cx + r) / ts);
      const minRow = Math.floor((cy - r) / ts);
      const maxRow = Math.floor((cy + r) / ts);

      for (let row = minRow; row <= maxRow; row++) {
        for (let col = minCol; col <= maxCol; col++) {
          if (col < 0 || row < 0 || col >= this.level.cols || row >= this.level.rows) {
            return true;
          }
          const tile = this.level.tiles[row][col];
          const fire = this.level.fireGrid[row][col];
          if (!isTileWalkable(tile, fire)) {
            // Circle vs Tile AABB check
            const rx = col * ts;
            const ry = row * ts;
            const nearestX = Math.max(rx, Math.min(cx, rx + ts));
            const nearestY = Math.max(ry, Math.min(cy, ry + ts));
            const distSq = (cx - nearestX) ** 2 + (cy - nearestY) ** 2;
            if (distSq < r * r) {
              return true;
            }
          }
        }
      }
      return false;
    },

    _isAdjacentToBurning(col, row) {
      const { FIRE_STATE } = global.ForestLevels;
      const dirs = [[1, 0], [-1, 0], [0, 1], [0, -1]];
      for (const [dc, dr] of dirs) {
        const nc = col + dc;
        const nr = row + dr;
        if (nc >= 0 && nr >= 0 && nc < this.level.cols && nr < this.level.rows) {
          if (this.level.fireGrid[nr][nc] === FIRE_STATE.BURNING) return true;
        }
      }
      return false;
    },

    _updateFireSystem(dt) {
      const { TILE, FIRE_STATE, isTileFlammable } = global.ForestLevels;
      const cfg = this.level.config;

      // 1. Advance existing WARNING tiles to BURNING (terrain affects ignition speed)
      for (let r = 0; r < this.level.rows; r++) {
        for (let c = 0; c < this.level.cols; c++) {
          if (this.level.fireGrid[r][c] === FIRE_STATE.WARNING) {
            const tile = this.level.tiles[r][c];
            const rate = tile === TILE.PATH ? 0.55 : tile === TILE.BUSH ? 1.35 : 1.0;
            this.level.fireTimers[r][c] += dt * rate;
            if (this.level.fireTimers[r][c] >= cfg.fireWarningDuration) {
              this.level.fireGrid[r][c] = FIRE_STATE.BURNING;
              this.level.fireTimers[r][c] = 0;
              global.ForestAudio.playFireSpread();
              this._spawnFireBurst(c, r);
              this._handlePlayerOnNewFire(c, r);
              if (this.ended) return;
            }
          }
        }
      }

      // 2. Scheduled extra ignition events
      for (let i = 0; i < (cfg.extraIgnitionEvents || []).length; i++) {
        const ev = cfg.extraIgnitionEvents[i];
        if (!this.triggeredIgnitions.has(i) && this.elapsedTime >= ev.timeElapsed) {
          this.triggeredIgnitions.add(i);
          for (const [ic, ir] of ev.coords) {
            if (
              ir >= 0 && ir < this.level.rows &&
              ic >= 0 && ic < this.level.cols &&
              this.level.tiles[ir][ic] !== TILE.EVAC &&
              this.level.fireGrid[ir][ic] === FIRE_STATE.NONE &&
              isTileFlammable(this.level.tiles[ir][ic])
            ) {
              this.level.fireGrid[ir][ic] = FIRE_STATE.WARNING;
              this.level.fireTimers[ir][ic] = 0;
            }
          }
          global.ForestAudio.playWarning();
        }
      }

      // 3. Periodic wildfire spread wave
      this.fireSpreadTimer += dt;
      if (this.fireSpreadTimer >= cfg.fireSpreadInterval) {
        this.fireSpreadTimer = 0;
        const toWarn = [];
        const dirs = [[1, 0], [-1, 0], [0, 1], [0, -1]];

        for (let r = 0; r < this.level.rows; r++) {
          for (let c = 0; c < this.level.cols; c++) {
            if (this.level.fireGrid[r][c] === FIRE_STATE.BURNING) {
              for (const [dc, dr] of dirs) {
                const nc = c + dc;
                const nr = r + dr;
                if (nc < 0 || nr < 0 || nc >= this.level.cols || nr >= this.level.rows) continue;
                const tile = this.level.tiles[nr][nc];
                if (
                  tile !== TILE.EVAC &&
                  this.level.fireGrid[nr][nc] === FIRE_STATE.NONE &&
                  isTileFlammable(tile)
                ) {
                  // Deterministic spread: grass/bush ignite immediately into warning;
                  // dirt paths near fire also warn, keeping spread steady & predictable.
                  toWarn.push({ col: nc, row: nr });
                }
              }
            }
          }
        }

        if (toWarn.length > 0) {
          for (const cell of toWarn) {
            this.level.fireGrid[cell.row][cell.col] = FIRE_STATE.WARNING;
            this.level.fireTimers[cell.row][cell.col] = 0;
          }
          global.ForestAudio.playFireCrackle();
        }
      }

      // Ambient fire ember particles
      if (Math.random() < 0.45) {
        const burningCells = [];
        for (let r = 0; r < this.level.rows; r++) {
          for (let c = 0; c < this.level.cols; c++) {
            if (this.level.fireGrid[r][c] === FIRE_STATE.BURNING) {
              burningCells.push({ c, r });
            }
          }
        }
        if (burningCells.length > 0) {
          const pick = burningCells[Math.floor(Math.random() * burningCells.length)];
          const ts = this.level.tileSize;
          this.particles.push({
            x: (pick.c + 0.25 + Math.random() * 0.5) * ts,
            y: (pick.r + 0.35 + Math.random() * 0.3) * ts,
            vx: (Math.random() - 0.5) * 14,
            vy: -18 - Math.random() * 20,
            size: 1.8 + Math.random() * 2.2,
            alpha: 0.9,
            life: 0.7 + Math.random() * 0.5,
            maxLife: 1.2,
            color: Math.random() < 0.6 ? '#fb923c' : '#fde047'
          });
        }
      }
    },

    _handlePlayerOnNewFire(col, row) {
      const pos = this.getPlayerGridPos();
      if (pos.col !== col || pos.row !== row) return;

      // Player was standing on a WARNING tile when it ignited!
      this.player.health = Math.max(0, this.player.health - 38);
      this.player.damageFlash = 1.0;
      global.ForestAudio.playDamage();

      if (this.player.health <= 0) {
        this._triggerLose('You were caught inside a tile as it ignited into flames.');
        return;
      }

      const pushed = this._nudgePlayerToSafeNeighbor(col, row);
      if (!pushed) {
        this._triggerLose('You were engulfed by flames with no safe step nearby.');
      }
    },

    _nudgePlayerToSafeNeighbor(col, row) {
      const { isTileWalkable } = global.ForestLevels;
      const ts = this.level.tileSize;
      const dirs = [[0, -1], [-1, 0], [1, 0], [0, 1]];
      for (const [dc, dr] of dirs) {
        const nc = col + dc;
        const nr = row + dr;
        if (nc >= 0 && nr >= 0 && nc < this.level.cols && nr < this.level.rows) {
          if (isTileWalkable(this.level.tiles[nr][nc], this.level.fireGrid[nr][nc])) {
            this.player.x = (nc + 0.5) * ts;
            this.player.y = (nr + 0.5) * ts;
            return true;
          }
        }
      }
      return false;
    },

    _updateFallingBranches(dt) {
      const { TILE, isTileWalkable } = global.ForestLevels;
      const schedule = this.level.config.fallingBranchSchedule || [];

      for (let i = 0; i < schedule.length; i++) {
        const item = schedule[i];
        if (!this.triggeredBranches.has(i) && this.elapsedTime >= item.timeElapsed) {
          this.triggeredBranches.add(i);
          if (isTileWalkable(this.level.tiles[item.row][item.col], this.level.fireGrid[item.row][item.col])) {
            this.pendingBranches.push({
              col: item.col,
              row: item.row,
              elapsed: 0,
              warningDuration: item.warningDuration
            });
            global.ForestAudio.playWarning();
          }
        }
      }

      for (let i = this.pendingBranches.length - 1; i >= 0; i--) {
        const br = this.pendingBranches[i];
        br.elapsed += dt;
        if (br.elapsed >= br.warningDuration) {
          this.pendingBranches.splice(i, 1);

          // Fairness check: only drop branch if a valid escape path still remains!
          const pos = this.getPlayerGridPos();
          const extra = new Set([`${br.col},${br.row}`]);
          const stillSolvable = global.ForestPathfinding.hasValidPath(
            this.level,
            pos.col,
            pos.row,
            this.level.evac.col,
            this.level.evac.row,
            extra
          );

          if (stillSolvable) {
            this.level.tiles[br.row][br.col] = TILE.BRANCH;
            global.ForestAudio.playBranchFall();

            // Check if player was standing on that tile
            if (pos.col === br.col && pos.row === br.row) {
              this.player.health = Math.max(0, this.player.health - 28);
              this.player.damageFlash = 1.0;
              global.ForestAudio.playDamage();
              if (this.player.health <= 0) {
                this._triggerLose('A heavy burning branch struck you as it collapsed.');
                return;
              }
              this._nudgePlayerToSafeNeighbor(br.col, br.row);
            }
          }
        }
      }
    },

    _spawnFireBurst(col, row) {
      const ts = this.level.tileSize;
      for (let i = 0; i < 6; i++) {
        this.particles.push({
          x: (col + 0.5) * ts,
          y: (row + 0.5) * ts,
          vx: (Math.random() - 0.5) * 42,
          vy: -20 - Math.random() * 35,
          size: 2.2 + Math.random() * 2.5,
          alpha: 1,
          life: 0.55,
          maxLife: 0.55,
          color: '#facc15'
        });
      }
    },

    _updateParticles(dt) {
      for (let i = this.particles.length - 1; i >= 0; i--) {
        const p = this.particles[i];
        p.x += p.vx * dt;
        p.y += p.vy * dt;
        p.life -= dt;
        p.alpha = Math.max(0, p.life / p.maxLife);
        if (p.life <= 0) {
          this.particles.splice(i, 1);
        }
      }
    },

    _triggerWin() {
      this.ended = true;
      this.clearInputs();
      global.ForestAudio.playWin();

      const hintsCount = this.hintsUsed.filter(Boolean).length;
      const finalScore = Math.max(
        250,
        Math.round(
          this.level.config.id * 1000 +
            this.timeLeft * 18 +
            this.player.health * 7 -
            hintsCount * 120
        )
      );

      let stars = 1;
      if (this.player.health >= 45 && hintsCount <= 2) stars = 2;
      if (
        this.player.health >= 70 &&
        hintsCount <= 1 &&
        this.timeLeft >= this.level.config.timeLimit * 0.3
      ) {
        stars = 3;
      }

      const result = {
        levelId: this.level.config.id,
        score: finalScore,
        completionTime: Math.round(this.elapsedTime),
        healthRemaining: Math.round(this.player.health),
        hintsUsed: hintsCount,
        stars
      };

      if (this.callbacks.onWin) {
        this.callbacks.onWin(result);
      }
    },

    _triggerLose(reason) {
      this.ended = true;
      this.clearInputs();
      global.ForestAudio.playLose();
      if (this.callbacks.onLose) {
        this.callbacks.onLose({
          levelId: this.level.config.id,
          reason
        });
      }
    },

    getHudSnapshot() {
      if (!this.level) return null;
      const pos = this.getPlayerGridPos();
      const ts = this.level.tileSize;
      const evacX = (this.level.evac.col + 0.5) * ts;
      const evacY = (this.level.evac.row + 0.5) * ts;
      const distMeters = Math.max(0, Math.round(Math.hypot(evacX - this.player.x, evacY - this.player.y) / ts * 8));
      const danger = global.ForestPathfinding.computeDangerLevel(this.level, pos.col, pos.row);

      return {
        levelId: this.level.config.id,
        fullTitle: this.level.config.fullTitle,
        difficulty: this.level.config.difficulty,
        timeLeft: Math.ceil(this.timeLeft),
        score: this.score,
        distMeters,
        danger,
        health: Math.round(this.player.health),
        stamina: Math.round(this.player.stamina),
        hintsUsed: [...this.hintsUsed]
      };
    }
  };

  global.ForestGame = GameEngine;
})(window);
