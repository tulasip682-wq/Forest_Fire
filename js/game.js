/**
 * js/game.js
 * Core simulation loop, player physics & collision, wind-driven wildfire spreading,
 * terrain speed/flammability, checkpoints, supply resources, environmental hazards,
 * scoring, pause/restart, and win/lose checks.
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
    fireWaveCount: 0,
    triggeredIgnitions: null,
    triggeredBranches: null,
    triggeredWindShifts: null,
    pendingBranches: [],
    smokeClouds: [],
    particles: [],

    hintsUsed: [false, false, false],
    activeHint: null,
    safeRoutePulse: null,
    routeCheckTimer: 0,
    statusAlert: null,
    statusAlertTimer: 0,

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

      window.addEventListener('blur', () => {
        this.clearInputs();
      });
    },

    getMovementVector() {
      let ix = (this.keys.right ? 1 : 0) - (this.keys.left ? 1 : 0);
      let iy = (this.keys.down ? 1 : 0) - (this.keys.up ? 1 : 0);
      const mag = Math.hypot(ix, iy);
      if (mag > 0) {
        ix /= mag;
        iy /= mag;
      }
      return { ix, iy, isMoving: mag > 0 };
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

    _setAlert(msg, duration = 3.2) {
      this.statusAlert = msg;
      this.statusAlertTimer = duration;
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
      this.fireWaveCount = 0;
      this.routeCheckTimer = 0;
      this.statusAlert = null;
      this.statusAlertTimer = 0;

      this.triggeredIgnitions = new Set();
      this.triggeredBranches = new Set();
      this.triggeredWindShifts = new Set();
      this.pendingBranches = [];
      this.particles = [];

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

      this.hintsUsed = [false, false, false];
      this.activeHint = null;

      const ts = level.tileSize;
      this.player = {
        x: (level.start.col + 0.5) * ts,
        y: (level.start.row + 0.5) * ts,
        radius: Math.max(9, Math.round(ts * 0.28)),
        baseSpeed: levelId === 1 ? 142 : levelId <= 4 ? 148 : 150,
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
          safeRoutePulse: this.safeRoutePulse,
          inSmoke: this._inSmokeCloud()
        },
        this.simTime
      );

      this.rafId = requestAnimationFrame((t) => this._loop(t));
    },

    _update(dt) {
      this.simTime += dt;
      this.elapsedTime += dt;
      this.timeLeft = Math.max(0, this.timeLeft - dt);

      if (this.statusAlertTimer > 0) {
        this.statusAlertTimer = Math.max(0, this.statusAlertTimer - dt);
        if (this.statusAlertTimer === 0) this.statusAlert = null;
      }

      if (this.timeLeft <= 0) {
        this._triggerLose('The countdown timer expired before you reached the evacuation point.');
        return;
      }

      this._updateWindShifts();
      this._updateSmokeClouds();
      this._updatePlayer(dt);
      if (this.ended) return;

      this._updateFireSystem(dt);
      if (this.ended) return;

      this._updateFallingBranches(dt);
      if (this.ended) return;

      this._updateParticles(dt);

      // Periodic safe-route & checkpoint accessibility check
      this.routeCheckTimer += dt;
      if (this.routeCheckTimer >= 0.45) {
        this.routeCheckTimer = 0;
        const pos = this.getPlayerGridPos();

        // Mark unreachable checkpoints as lost
        if (this.level.checkpoints && this.level.checkpoints.length) {
          for (const cp of this.level.checkpoints) {
            if (!cp.visited && !cp.lost) {
              const reachable = global.ForestPathfinding.hasValidPath(
                this.level,
                pos.col,
                pos.row,
                cp.col,
                cp.row
              );
              if (!reachable) {
                cp.lost = true;
                this._setAlert(`${cp.name} cut off by wildfire!`, 3.5);
              }
            }
          }
        }

        this._recalculateSafeRoute();
        const canWin = global.ForestPathfinding.canCompleteLevelObjectives(
          this.level,
          pos.col,
          pos.row
        );
        if (!canWin) {
          this._triggerLose('The spreading wildfire and fallen obstacles cut off every remaining escape route.');
          return;
        }
      }

      this.score = this.calculateScore(false);

      if (this.callbacks.onHudUpdate) {
        this.callbacks.onHudUpdate(this.getHudSnapshot());
      }
    },

    _updateWindShifts() {
      const shifts = this.level.config.windShiftSchedule || [];
      for (let i = 0; i < shifts.length; i++) {
        const s = shifts[i];
        if (!this.triggeredWindShifts.has(i) && this.elapsedTime >= s.timeElapsed) {
          this.triggeredWindShifts.add(i);
          this.level.wind = {
            dirCol: s.dirCol,
            dirRow: s.dirRow,
            label: s.label,
            strength: s.strength
          };
          global.ForestAudio.playWarning();
          this._setAlert(`Wind shifted ${s.label}! Watch downwind flames.`, 3.8);
        }
      }
    },

    _recalculateSafeRoute() {
      const pos = this.getPlayerGridPos();
      const goal = global.ForestPathfinding.getActiveGoal(this.level, pos.col, pos.row, {
        avoidWarning: true,
        pendingBranches: this.pendingBranches
      });
      this.safeRoutePulse = global.ForestPathfinding.findSafePath(
        this.level,
        pos.col,
        pos.row,
        goal.col,
        goal.row,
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
      const { TILE, FIRE_STATE, getTerrainSpeedMultiplier } = global.ForestLevels;
      const p = this.player;
      const ts = this.level.tileSize;

      if (p.damageFlash > 0) {
        p.damageFlash = Math.max(0, p.damageFlash - dt * 2.2);
      }

      const { ix, iy, isMoving } = this.getMovementVector();
      p.isMoving = isMoving;
      if (p.isMoving) {
        p.dirX = ix;
        p.dirY = iy;
      }

      const gridPosBefore = this.getPlayerGridPos();
      const tileHere = this.level.tiles[gridPosBefore.row][gridPosBefore.col];
      const onSafeZone = tileHere === TILE.CHECKPOINT;
      const inSmoke = !onSafeZone && this._inSmokeCloud();

      // Stamina & Sprint (limited stamina regen in Levels 6 & 8)
      const regenRate = this.level.config.limitedStaminaRegen ? (onSafeZone ? 35 : 8) : 20;
      if (this.keys.sprint && p.isMoving && p.stamina > 2 && !inSmoke) {
        p.isSprinting = true;
        p.stamina = Math.max(0, p.stamina - 28 * dt);
      } else {
        p.isSprinting = false;
        if (inSmoke) {
          p.stamina = Math.max(0, p.stamina - 22 * dt);
        } else {
          p.stamina = Math.min(100, p.stamina + regenRate * dt);
        }
      }

      let speed = p.baseSpeed * getTerrainSpeedMultiplier(tileHere);
      if (p.isSprinting) speed *= 1.42;
      if (inSmoke) speed *= 0.84;

      if (p.isMoving) {
        p.walkPhase += dt * (p.isSprinting ? 18 : 12);
        global.ForestAudio.playStep();
        this._tryMoveWithSlide(ix * speed * dt, iy * speed * dt);
      }

      p.x = Math.max(p.radius, Math.min(this.canvas.width - p.radius, p.x));
      p.y = Math.max(p.radius, Math.min(this.canvas.height - p.radius, p.y));

      const posAfter = this.getPlayerGridPos();
      const tileAfter = this.level.tiles[posAfter.row][posAfter.col];

      // Supply Crate Pickup
      if (tileAfter === TILE.SUPPLY) {
        this.level.tiles[posAfter.row][posAfter.col] = TILE.PATH;
        p.health = Math.min(100, p.health + 22);
        p.stamina = Math.min(100, p.stamina + 45);
        global.ForestAudio.playHint();
        this._setAlert('Supply crate collected! +22 HP & +45 Stamina', 2.6);
      }

      // Checkpoint / Temporary Safe Zone activation
      if (tileAfter === TILE.CHECKPOINT) {
        const cp = (this.level.checkpoints || []).find(
          (item) => item.col === posAfter.col && item.row === posAfter.row
        );
        if (cp && !cp.visited && !cp.lost) {
          cp.visited = true;
          this.level.checkpointsVisited += 1;
          p.health = Math.min(100, p.health + (cp.bonusHealth || 20));
          p.stamina = Math.min(100, p.stamina + (cp.bonusStamina || 40));
          global.ForestAudio.playHint();
          const remaining = Math.max(0, this.level.requiredCheckpoints - this.level.checkpointsVisited);
          this._setAlert(
            remaining === 0
              ? `${cp.name} secured! Evacuation Zone is now UNLOCKED!`
              : `${cp.name} secured! (${this.level.checkpointsVisited}/${this.level.requiredCheckpoints})`,
            3.5
          );
          this._recalculateSafeRoute();
        }
      }

      // Check Evacuation Win!
      const evacX = (this.level.evac.col + 0.5) * ts;
      const evacY = (this.level.evac.row + 0.5) * ts;
      if (Math.hypot(p.x - evacX, p.y - evacY) < ts * 0.56) {
        if ((this.level.checkpointsVisited || 0) >= (this.level.requiredCheckpoints || 0)) {
          this._triggerWin();
          return;
        } else {
          this._setAlert(
            `Visit ${this.level.requiredCheckpoints - this.level.checkpointsVisited} more Safe Checkpoint(s) first!`,
            2.2
          );
        }
      }

      // Heat Zone / Warning tile damage (Temporary Safe Zones shield from heat)
      if (tileAfter !== TILE.CHECKPOINT) {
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
      }
    },

    _tryMoveWithSlide(dx, dy) {
      const p = this.player;
      const slideNudge = Math.max(1.5, Math.abs(dx || dy) * 0.65);

      if (dx !== 0) {
        if (!this._collidesAt(p.x + dx, p.y)) {
          p.x += dx;
        } else if (dy === 0) {
          if (!this._collidesAt(p.x + dx, p.y - slideNudge)) p.y -= slideNudge * 0.6;
          else if (!this._collidesAt(p.x + dx, p.y + slideNudge)) p.y += slideNudge * 0.6;
        }
      }

      if (dy !== 0) {
        if (!this._collidesAt(p.x, p.y + dy)) {
          p.y += dy;
        } else if (dx === 0) {
          if (!this._collidesAt(p.x - slideNudge, p.y + dy)) p.x -= slideNudge * 0.6;
          else if (!this._collidesAt(p.x + slideNudge, p.y + dy)) p.x += slideNudge * 0.6;
        }
      }
    },

    circleIntersectsTile(cx, cy, r, col, row) {
      const ts = this.level.tileSize;
      const rx = col * ts;
      const ry = row * ts;
      const nearestX = Math.max(rx, Math.min(cx, rx + ts));
      const nearestY = Math.max(ry, Math.min(cy, ry + ts));
      return (cx - nearestX) ** 2 + (cy - nearestY) ** 2 < r * r;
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
          if (!isTileWalkable(tile, fire) && this.circleIntersectsTile(cx, cy, r, col, row)) {
            return true;
          }
        }
      }
      return false;
    },

    getFireStats() {
      if (!this.level) return { burning: 0, warning: 0, spreadProgress: 0 };
      const { FIRE_STATE } = global.ForestLevels;
      let burning = 0;
      let warning = 0;
      for (let r = 0; r < this.level.rows; r++) {
        for (let c = 0; c < this.level.cols; c++) {
          const fs = this.level.fireGrid[r][c];
          if (fs === FIRE_STATE.BURNING) burning++;
          else if (fs === FIRE_STATE.WARNING) warning++;
        }
      }
      const spreadProgress = Math.min(
        1,
        this.fireSpreadTimer / Math.max(0.1, this.level.config.fireSpreadInterval)
      );
      return { burning, warning, spreadProgress };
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
      const wind = this.level.wind;

      // 1. Advance WARNING tiles to BURNING (terrain + wind affect speed)
      for (let r = 0; r < this.level.rows; r++) {
        for (let c = 0; c < this.level.cols; c++) {
          if (this.level.fireGrid[r][c] === FIRE_STATE.WARNING) {
            const tile = this.level.tiles[r][c];
            let rate =
              tile === TILE.PATH ? 0.55 :
              tile === TILE.BUSH ? 1.35 :
              tile === TILE.DRY_BRUSH ? 1.65 : 1.0;

            if (wind) {
              const upC = c - Math.sign(wind.dirCol);
              const upR = r - Math.sign(wind.dirRow);
              if (
                upC >= 0 && upR >= 0 && upC < this.level.cols && upR < this.level.rows &&
                this.level.fireGrid[upR][upC] === FIRE_STATE.BURNING
              ) {
                rate *= wind.strength || 1.6;
              }
            }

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
              this.level.tiles[ir][ic] !== TILE.CHECKPOINT &&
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

      // 3. Periodic wildfire spread wave (wind influences direction & speed)
      this.fireSpreadTimer += dt;
      if (this.fireSpreadTimer >= cfg.fireSpreadInterval) {
        this.fireSpreadTimer = 0;
        this.fireWaveCount += 1;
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
                  tile !== TILE.CHECKPOINT &&
                  this.level.fireGrid[nr][nc] === FIRE_STATE.NONE &&
                  isTileFlammable(tile)
                ) {
                  let initialTimer = 0;
                  if (wind) {
                    const dot = dc * Math.sign(wind.dirCol) + dr * Math.sign(wind.dirRow);
                    if (dot < 0 && this.fireWaveCount % 2 === 1) {
                      // Upwind spread pauses every other wave
                      continue;
                    }
                    if (dot > 0) {
                      // Downwind head start
                      initialTimer = cfg.fireWarningDuration * 0.35;
                    }
                  }
                  toWarn.push({ col: nc, row: nr, initialTimer });
                }
              }
            }
          }
        }

        if (toWarn.length > 0) {
          for (const cell of toWarn) {
            if (this.level.fireGrid[cell.row][cell.col] === FIRE_STATE.NONE) {
              this.level.fireGrid[cell.row][cell.col] = FIRE_STATE.WARNING;
              this.level.fireTimers[cell.row][cell.col] = cell.initialTimer;
            }
          }
          global.ForestAudio.playFireCrackle();
        }
      }

      // Ambient ember particles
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
            vx: (Math.random() - 0.5) * 14 + (wind ? wind.dirCol * 18 : 0),
            vy: -18 - Math.random() * 20 + (wind ? wind.dirRow * 12 : 0),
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

          const pos = this.getPlayerGridPos();
          const extra = new Set([`${br.col},${br.row}`]);
          const stillSolvable = global.ForestPathfinding.canCompleteLevelObjectives(
            this.level,
            pos.col,
            pos.row,
            extra
          );

          if (stillSolvable) {
            this.level.tiles[br.row][br.col] = TILE.BRANCH;
            global.ForestAudio.playBranchFall();

            if (pos.col === br.col && pos.row === br.row) {
              this.player.health = Math.max(0, this.player.health - 28);
              this.player.damageFlash = 1.0;
              global.ForestAudio.playDamage();
              if (this.player.health <= 0) {
                this._triggerLose('A collapsing tree branch struck you as it fell.');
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

    calculateScore(isFinal = false) {
      if (!this.level) return 0;
      const hintsCount = this.hintsUsed.filter(Boolean).length;
      const cpBonus = (this.level.checkpointsVisited || 0) * (isFinal ? 200 : 180);
      const base = this.level.config.id * (isFinal ? 1000 : 500);
      const timeMult = isFinal ? 18 : 12;
      const healthMult = isFinal ? 7 : 5;
      const hintPenalty = isFinal ? 120 : 100;
      return Math.max(
        isFinal ? 250 : 0,
        Math.round(base + cpBonus + this.timeLeft * timeMult + this.player.health * healthMult - hintsCount * hintPenalty)
      );
    },

    calculateStarRating() {
      const hintsCount = this.hintsUsed.filter(Boolean).length;
      if (
        this.player.health >= 70 &&
        hintsCount <= 1 &&
        this.timeLeft >= this.level.config.timeLimit * 0.28
      ) {
        return 3;
      }
      if (this.player.health >= 45 && hintsCount <= 2) return 2;
      return 1;
    },

    _triggerWin() {
      this.ended = true;
      this.clearInputs();
      global.ForestAudio.playWin();

      const hintsCount = this.hintsUsed.filter(Boolean).length;
      const finalScore = this.calculateScore(true);
      const stars = this.calculateStarRating();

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
      const goal = global.ForestPathfinding.getActiveGoal(this.level, pos.col, pos.row, {
        avoidWarning: false
      });
      const goalX = (goal.col + 0.5) * ts;
      const goalY = (goal.row + 0.5) * ts;
      const distMeters = Math.max(0, Math.round(Math.hypot(goalX - this.player.x, goalY - this.player.y) / ts * 8));
      const danger = global.ForestPathfinding.computeDangerLevel(this.level, pos.col, pos.row);
      const inSmoke = this._inSmokeCloud();
      const tileHere = this.level.tiles[pos.row][pos.col];
      const fireHere = this.level.fireGrid[pos.row][pos.col];
      const inHeatZone =
        tileHere !== global.ForestLevels.TILE.CHECKPOINT &&
        (fireHere !== global.ForestLevels.FIRE_STATE.NONE || this._isAdjacentToBurning(pos.col, pos.row));

      let objectiveText = 'Reach the green Evacuation Zone';
      if (this.statusAlert) {
        objectiveText = this.statusAlert;
      } else if (inHeatZone) {
        objectiveText = 'Heat Zone! Move away from nearby flames';
      } else if ((this.level.requiredCheckpoints || 0) > 0) {
        if (this.level.checkpointsVisited < this.level.requiredCheckpoints) {
          objectiveText = `Next Safe Zone: ${goal.label} (${this.level.checkpointsVisited}/${this.level.requiredCheckpoints})`;
        } else {
          objectiveText = 'EVAC Unlocked! Reach the green Evacuation Zone';
        }
      } else if (inSmoke) {
        objectiveText = 'Thick Smoke! Vision reduced & stamina draining';
      }

      return {
        levelId: this.level.config.id,
        fullTitle: this.level.config.fullTitle,
        difficulty: this.level.config.difficulty,
        timeLeft: Math.ceil(this.timeLeft),
        score: this.score,
        distMeters,
        danger,
        windLabel: this.level.wind ? this.level.wind.label : null,
        checkpointsVisited: this.level.checkpointsVisited || 0,
        requiredCheckpoints: this.level.requiredCheckpoints || 0,
        inSmoke,
        inHeatZone,
        objectiveText,
        health: Math.round(this.player.health),
        stamina: Math.round(this.player.stamina),
        hintsUsed: [...this.hintsUsed]
      };
    }
  };

  global.ForestGame = GameEngine;
})(window);
