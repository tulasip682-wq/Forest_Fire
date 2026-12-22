/**
 * js/ui.js
 * UI controller for Main Menu animation, Level Selection, localStorage progression,
 * mandatory How-To-Play briefing cards, HUD updates, Hint Lifelines, and Overlays.
 */
(function (global) {
  'use strict';

  const STORAGE_KEY = 'forest_fire_progress_v1';

  const ProgressStore = {
    defaults() {
      return {
        plannedLevels: global.ForestLevels ? global.ForestLevels.TOTAL_PLANNED_LEVELS : 12,
        unlockedLevels: [1],
        completedLevels: [],
        bestScores: {},
        bestTimes: {}
      };
    },

    load() {
      try {
        const raw = localStorage.getItem(STORAGE_KEY);
        if (!raw) return this.defaults();
        const parsed = JSON.parse(raw);
        return {
          plannedLevels: global.ForestLevels ? global.ForestLevels.TOTAL_PLANNED_LEVELS : 12,
          unlockedLevels: Array.isArray(parsed.unlockedLevels) && parsed.unlockedLevels.length
            ? parsed.unlockedLevels
            : [1],
          completedLevels: Array.isArray(parsed.completedLevels) ? parsed.completedLevels : [],
          bestScores: parsed.bestScores || {},
          bestTimes: parsed.bestTimes || {}
        };
      } catch (_) {
        return this.defaults();
      }
    },

    save(data) {
      try {
        localStorage.setItem(STORAGE_KEY, JSON.stringify(data));
      } catch (_) {
        // Ignore storage quota errors gracefully
      }
    },

    isUnlocked(data, levelId) {
      return data.unlockedLevels.includes(levelId);
    },

    isCompleted(data, levelId) {
      return data.completedLevels.includes(levelId);
    }
  };

  const defaultProgress = () => ProgressStore.defaults();
  const loadProgress = () => ProgressStore.load();
  const saveProgress = (data) => ProgressStore.save(data);

  function formatTime(seconds) {
    const s = Math.max(0, Math.floor(seconds));
    const mins = String(Math.floor(s / 60)).padStart(2, '0');
    const secs = String(s % 60).padStart(2, '0');
    return `${mins}:${secs}`;
  }

  function getDifficultyClass(difficulty) {
    const slug = String(difficulty || 'EASY').toLowerCase().replace(/\s+/g, '-');
    return `diff-${slug}`;
  }

  // ==================== DOM REFERENCES ====================
  const screens = {
    menu: document.getElementById('screen-menu'),
    levels: document.getElementById('screen-levels'),
    briefing: document.getElementById('screen-briefing'),
    game: document.getElementById('screen-game')
  };

  const modals = {
    generalHelp: document.getElementById('modal-general-help'),
    pause: document.getElementById('overlay-pause'),
    win: document.getElementById('overlay-win'),
    lose: document.getElementById('overlay-lose'),
    victory: document.getElementById('overlay-victory'),
    resetConfirm: document.getElementById('modal-reset-confirm')
  };

  let progress = loadProgress();
  let selectedLevelId = 1;
  let lastLevel1Result = null;
  let menuAnimId = null;
  let victoryAnimId = null;

  function showScreen(name) {
    Object.values(screens).forEach((el) => el.classList.remove('active'));
    if (screens[name]) screens[name].classList.add('active');
    hideAllOverlays();
    if (name === 'menu') updateMenuProgressSummary();
  }

  function updateMenuProgressSummary() {
    const pill = document.getElementById('menu-progress-pill');
    if (!pill) return;
    const total = global.ForestLevels.LEVELS.length;
    const done = progress.completedLevels.filter((id) => id <= total).length;
    pill.textContent = `${done} / ${total} STAGES COMPLETED`;
  }

  function hideAllOverlays() {
    Object.values(modals).forEach((el) => el.classList.add('hidden'));
    stopVictoryConfetti();
  }

  function updateSoundButtons() {
    const on = global.ForestAudio.isEnabled();
    const icon = on ? '&#128266;' : '&#128263;';
    document.getElementById('sound-icon').innerHTML = icon;
    document.getElementById('sound-label').textContent = on ? 'SOUND: ON' : 'SOUND: OFF';
    document.getElementById('btn-hud-sound').innerHTML = icon;
    document.getElementById('btn-sound-toggle').setAttribute('aria-pressed', String(on));
  }

  // ==================== LEVEL SELECTION ====================
  function renderLevelSelection() {
    const grid = document.getElementById('levels-grid');
    const toast = document.getElementById('level-lock-toast');
    toast.classList.add('hidden');
    grid.innerHTML = '';

    global.ForestLevels.LEVELS.forEach((lvl) => {
      const unlocked = ProgressStore.isUnlocked(progress, lvl.id);
      const completed = ProgressStore.isCompleted(progress, lvl.id);
      const bestScore = progress.bestScores[lvl.id];
      const bestTime = progress.bestTimes[lvl.id];

      const card = document.createElement('article');
      card.className = `level-card ${unlocked ? '' : 'locked'} ${completed ? 'completed' : ''}`;
      card.setAttribute('tabindex', '0');

      const statusClass = completed
        ? 'status-completed'
        : unlocked
          ? 'status-unlocked'
          : 'status-locked';
      const statusText = completed
        ? '&#10004; COMPLETED'
        : unlocked
          ? '&#9654; UNLOCKED'
          : '&#128274; LOCKED';

      const diffClass = getDifficultyClass(lvl.difficulty);

      card.innerHTML = `
        <div class="level-art">
          <canvas width="380" height="155" aria-label="Level ${lvl.number} illustration"></canvas>
          <span class="level-status-pill ${statusClass}">${statusText}</span>
        </div>
        <div class="level-card-body">
          <div class="level-card-meta">
            <span>LEVEL ${lvl.number} &bull; ${lvl.environment}</span>
            <span class="diff-badge ${diffClass}">${lvl.difficulty}</span>
          </div>
          <h3 class="level-card-title">${lvl.name}</h3>
          <p class="level-card-desc">${lvl.shortDesc}</p>
          <div class="level-records">
            <span>Best Score: <strong>${bestScore !== undefined ? bestScore : '--'}</strong></span>
            <span>Best Time: <strong>${bestTime !== undefined ? formatTime(bestTime) : '--:--'}</strong></span>
          </div>
          <div class="level-card-action">
            <button class="btn ${unlocked ? 'btn-primary' : 'btn-outline'} btn-sm" style="width:100%">
              ${completed ? 'REPLAY LEVEL' : unlocked ? 'SELECT LEVEL' : 'LOCKED'}
            </button>
          </div>
        </div>
      `;

      const previewCanvas = card.querySelector('canvas');
      global.ForestRenderer.renderLevelPreview(previewCanvas, lvl.id);

      const handleSelect = () => {
        if (!unlocked) {
          toast.textContent = `Complete Level ${Math.max(1, lvl.number - 1)} to unlock this level!`;
          toast.classList.remove('hidden');
          global.ForestAudio.playWarning();
          return;
        }
        openLevelBriefing(lvl.id);
      };

      card.addEventListener('click', handleSelect);
      card.addEventListener('keydown', (e) => {
        if (e.key === 'Enter' || e.key === ' ') {
          e.preventDefault();
          handleSelect();
        }
      });

      grid.appendChild(card);
    });
  }

  // ==================== HOW TO PLAY THIS LEVEL CARD ====================
  const LEVEL_FOCUS_MAP = {
    1: 'Focus: Core Movement & Fire Warnings',
    2: 'Focus: Shifting Routes, Smoke & Falling Branches',
    3: 'Focus: Thick Smoke & Reduced Visibility',
    4: 'Focus: Shifting Wind-Driven Fire Spread',
    5: 'Focus: Multiple Fire Sources & Valley Terrain',
    6: 'Focus: Temporary Safe Zones & Checkpoints',
    7: 'Focus: Settlement Ruins, Wind & Collapsing Paths',
    8: 'Focus: All Survival Mechanics Combined'
  };

  function openLevelBriefing(levelId) {
    selectedLevelId = levelId;
    const lvl = global.ForestLevels.getLevelById(levelId);

    document.getElementById('briefing-title').textContent = lvl.fullTitle;
    document.getElementById('briefing-env').textContent = `Environment: ${lvl.environment} • Time Limit: ${formatTime(lvl.timeLimit)}`;
    const mechanicPill = document.getElementById('briefing-mechanic-pill');
    if (mechanicPill) {
      mechanicPill.textContent = LEVEL_FOCUS_MAP[lvl.id] || `Focus: ${lvl.environment}`;
    }
    document.getElementById('briefing-desc').textContent = lvl.shortDesc;
    document.getElementById('briefing-mission').textContent = lvl.mission;

    const badge = document.getElementById('briefing-diff-badge');
    badge.textContent = lvl.difficulty;
    badge.className = `diff-badge ${getDifficultyClass(lvl.difficulty)}`;

    const fillList = (id, items) => {
      const ul = document.getElementById(id);
      ul.innerHTML = '';
      items.forEach((txt) => {
        const li = document.createElement('li');
        li.textContent = txt;
        ul.appendChild(li);
      });
    };

    fillList('briefing-challenges', lvl.challenges);
    fillList('briefing-controls', lvl.controls);
    fillList('briefing-tips', lvl.tips);

    const previewCanvas = document.getElementById('briefing-preview-canvas');
    global.ForestRenderer.renderLevelPreview(previewCanvas, levelId);

    showScreen('briefing');
  }

  // ==================== GAMEPLAY & HUD ====================
  function beginGameplay(levelId) {
    selectedLevelId = levelId;
    showScreen('game');
    resetHintUI();
    global.ForestGame.startLevel(levelId);
  }

  function resetHintUI() {
    document.getElementById('hints-remaining-badge').textContent = '3 LEFT';
    [1, 2, 3].forEach((n) => {
      const btn = document.getElementById(`btn-hint-${n}`);
      btn.disabled = false;
      btn.classList.remove('used');
      btn.querySelector('.lifeline-status').textContent = 'USE';
    });
    document.getElementById('hint-output-box').classList.add('hidden');
    document.getElementById('next-move-card').classList.add('hidden');
  }

  function updateHud(snap) {
    if (!snap) return;

    document.getElementById('hud-level-name').textContent = snap.fullTitle;
    const diffBadge = document.getElementById('hud-difficulty');
    diffBadge.textContent = snap.difficulty;
    diffBadge.className = `diff-badge ${getDifficultyClass(snap.difficulty)}`;

    if (snap.objectiveText) {
      document.getElementById('hud-objective').textContent = snap.objectiveText;
    }

    const windStat = document.getElementById('hud-wind-stat');
    if (snap.windLabel) {
      windStat.classList.remove('hidden');
      document.getElementById('hud-wind-value').textContent = snap.windLabel;
    } else {
      windStat.classList.add('hidden');
    }

    const cpStat = document.getElementById('hud-cp-stat');
    if (snap.requiredCheckpoints > 0) {
      cpStat.classList.remove('hidden');
      document.getElementById('hud-cp-value').textContent = `${snap.checkpointsVisited}/${snap.requiredCheckpoints}`;
    } else {
      cpStat.classList.add('hidden');
    }

    const timerEl = document.getElementById('hud-timer');
    timerEl.textContent = formatTime(snap.timeLeft);
    timerEl.classList.toggle('timer-urgent', snap.timeLeft <= 15);

    document.getElementById('hud-score').textContent = String(snap.score);
    document.getElementById('hud-distance').textContent = `${snap.distMeters} m`;

    const dangerEl = document.getElementById('hud-fire-danger');
    dangerEl.textContent = snap.danger;
    dangerEl.className = `danger-pill danger-${snap.danger.toLowerCase()}`;

    const healthBar = document.getElementById('hud-health-bar');
    healthBar.style.width = `${snap.health}%`;
    healthBar.classList.toggle('health-critical', snap.health <= 30);
    document.getElementById('hud-health-text').textContent = `${snap.health}%`;

    const staminaBar = document.getElementById('hud-stamina-bar');
    staminaBar.style.width = `${snap.stamina}%`;
    staminaBar.classList.toggle('stamina-low', snap.stamina <= 20);
    document.getElementById('hud-stamina-text').textContent = `${snap.stamina}%`;

    const remaining = snap.hintsUsed.filter((u) => !u).length;
    document.getElementById('hints-remaining-badge').textContent = `${remaining} LEFT`;

    snap.hintsUsed.forEach((used, idx) => {
      const btn = document.getElementById(`btn-hint-${idx + 1}`);
      btn.disabled = used;
      btn.classList.toggle('used', used);
      btn.querySelector('.lifeline-status').textContent = used ? 'USED' : 'USE';
    });
  }

  function handleHintClick(hintNum) {
    const result = global.ForestGame.useHint(hintNum);
    if (!result) return;

    if (hintNum === 3) {
      document.getElementById('next-move-text').textContent = result.message;
      document.getElementById('next-move-card').classList.remove('hidden');
    } else {
      document.getElementById('hint-output-header').textContent = result.title;
      document.getElementById('hint-output-text').textContent = result.message;
      document.getElementById('hint-output-box').classList.remove('hidden');
    }
  }

  // ==================== WIN / LOSE / VICTORY ====================
  function recordCompletion(result) {
    if (!progress.completedLevels.includes(result.levelId)) {
      progress.completedLevels.push(result.levelId);
    }

    let unlockedLevel = null;
    const nextLvl = global.ForestLevels.getNextLevel(result.levelId);
    if (nextLvl && !progress.unlockedLevels.includes(nextLvl.id)) {
      progress.unlockedLevels.push(nextLvl.id);
      unlockedLevel = nextLvl;
    }

    const prevBestScore = progress.bestScores[result.levelId];
    const isNewBestScore = prevBestScore !== undefined && result.score > prevBestScore;
    if (prevBestScore === undefined || result.score > prevBestScore) {
      progress.bestScores[result.levelId] = result.score;
    }

    const prevBestTime = progress.bestTimes[result.levelId];
    if (prevBestTime === undefined || result.completionTime < prevBestTime) {
      progress.bestTimes[result.levelId] = result.completionTime;
    }

    saveProgress(progress);
    return { unlockedLevel, isNewBestScore };
  }

  function handleWin(result) {
    const { unlockedLevel: newlyUnlockedLevel, isNewBestScore } = recordCompletion(result);
    const nextLvl = global.ForestLevels.getNextLevel(result.levelId);

    // Reserve full-game victory screen for future 12-level completion
    if (!nextLvl && result.levelId >= global.ForestLevels.TOTAL_PLANNED_LEVELS) {
      const totalScore = Object.values(progress.bestScores).reduce((acc, s) => acc + s, 0);
      const totalTime = Object.values(progress.bestTimes).reduce((acc, t) => acc + t, 0);
      document.getElementById('victory-total-score').textContent = String(totalScore);
      document.getElementById('victory-total-time').textContent = formatTime(totalTime);
      document.getElementById('victory-lvl2-score').textContent = String(result.score);
      document.getElementById('victory-lvl2-hints').textContent = `${result.hintsUsed} / 3`;
      modals.victory.classList.remove('hidden');
      startVictoryConfetti();
      return;
    }

    if (result.levelId === 1) lastLevel1Result = result;

    document.getElementById('win-score').textContent = String(result.score);
    const bestBadge = document.getElementById('win-best-badge');
    if (bestBadge) bestBadge.classList.toggle('hidden', !isNewBestScore);
    document.getElementById('win-time').textContent = formatTime(result.completionTime);
    document.getElementById('win-health').textContent = `${result.healthRemaining}%`;
    document.getElementById('win-hints').textContent = `${result.hintsUsed} / 3`;

    const stars = document.querySelectorAll('#win-stars .star');
    stars.forEach((s, idx) => s.classList.toggle('earned', idx < result.stars));

    const winTitle = document.getElementById('win-title');
    const winSubtitle = document.getElementById('win-subtitle');
    const banner = document.getElementById('win-unlock-banner');
    const btnNext = document.getElementById('btn-win-next');
    const btnReplay = document.getElementById('btn-win-replay');

    if (nextLvl) {
      winTitle.textContent = 'ESCAPE SUCCESSFUL!';
      winSubtitle.textContent = 'You reached the evacuation point safely!';
      if (newlyUnlockedLevel) {
        banner.innerHTML = `&#128275; ${newlyUnlockedLevel.fullTitle} UNLOCKED!`;
        banner.classList.remove('hidden');
      } else {
        banner.classList.add('hidden');
      }
      btnNext.classList.remove('hidden');
      btnReplay.textContent = 'REPLAY';
    } else {
      // Level 8 completion (current phase finale; Levels 9–12 await in next expansion)
      winTitle.textContent = 'LEVEL 8 COMPLETED – THE JOURNEY CONTINUES!';
      winSubtitle.textContent = 'You have survived eight stages of the wildfire. Four more challenges will await in the next expansion.';
      banner.classList.add('hidden');
      btnNext.classList.add('hidden');
      btnReplay.textContent = 'REPLAY LEVEL 8';
    }

    modals.win.classList.remove('hidden');
  }

  function handleLose(info) {
    document.getElementById('lose-reason').textContent = info.reason;
    modals.lose.classList.remove('hidden');
  }

  function togglePause() {
    if (!global.ForestGame.running || global.ForestGame.ended) return;
    if (global.ForestGame.paused) {
      modals.pause.classList.add('hidden');
      global.ForestGame.resume();
    } else {
      global.ForestGame.pause();
      modals.pause.classList.remove('hidden');
    }
  }

  // ==================== ANIMATED MENU BACKGROUND ====================
  function startMenuBackground() {
    const canvas = document.getElementById('menu-bg-canvas');
    if (!canvas) return;
    const ctx = canvas.getContext('2d');

    const embers = Array.from({ length: 45 }, () => ({
      x: Math.random(),
      y: Math.random(),
      vy: 0.04 + Math.random() * 0.09,
      vx: (Math.random() - 0.5) * 0.03,
      size: 1.5 + Math.random() * 3,
      alpha: 0.4 + Math.random() * 0.6
    }));

    const smoke = Array.from({ length: 12 }, (_, i) => ({
      x: (i / 12) + Math.random() * 0.05,
      y: 0.55 + Math.random() * 0.3,
      r: 35 + Math.random() * 45,
      vx: 0.015 + Math.random() * 0.02
    }));

    let last = performance.now();

    function frame(now) {
      if (!screens.menu.classList.contains('active')) {
        menuAnimId = requestAnimationFrame(frame);
        return;
      }

      const dt = Math.min(0.05, (now - last) / 1000);
      last = now;
      const t = now / 1000;

      if (canvas.width !== window.innerWidth || canvas.height !== window.innerHeight) {
        canvas.width = window.innerWidth;
        canvas.height = window.innerHeight;
      }

      const w = canvas.width;
      const h = canvas.height;

      // Sky gradient with distant wildfire glow
      const sky = ctx.createLinearGradient(0, 0, 0, h);
      sky.addColorStop(0, '#0a120e');
      sky.addColorStop(0.55, '#19231b');
      sky.addColorStop(0.82, '#5c240c');
      sky.addColorStop(1, '#9a3412');
      ctx.fillStyle = sky;
      ctx.fillRect(0, 0, w, h);

      // Distant fire horizon glow
      const glow = ctx.createRadialGradient(w * 0.72, h * 0.78, 10, w * 0.72, h * 0.78, w * 0.42);
      glow.addColorStop(0, 'rgba(251, 146, 60, 0.55)');
      glow.addColorStop(1, 'rgba(251, 146, 60, 0)');
      ctx.fillStyle = glow;
      ctx.fillRect(0, 0, w, h);

      // Smoke puffs
      smoke.forEach((s) => {
        s.x += s.vx * dt;
        if (s.x > 1.15) s.x = -0.15;
        ctx.fillStyle = 'rgba(75, 85, 80, 0.22)';
        ctx.beginPath();
        ctx.arc(s.x * w, s.y * h, s.r, 0, Math.PI * 2);
        ctx.fill();
      });

      // Distant flickering flames along horizon
      for (let i = 0; i < 18; i++) {
        const fx = (i / 17) * w;
        const fh = 34 + Math.sin(t * 7 + i * 1.4) * 14;
        ctx.fillStyle = i % 2 === 0 ? 'rgba(249, 115, 22, 0.75)' : 'rgba(250, 204, 21, 0.65)';
        ctx.beginPath();
        ctx.moveTo(fx - 26, h * 0.82);
        ctx.quadraticCurveTo(fx, h * 0.82 - fh, fx + 26, h * 0.82);
        ctx.fill();
      }

      // Forest ground & silhouette trees
      ctx.fillStyle = '#0d1c12';
      ctx.fillRect(0, h * 0.78, w, h * 0.22);

      const treeCount = Math.max(10, Math.floor(w / 95));
      for (let i = 0; i <= treeCount; i++) {
        const tx = (i / treeCount) * w;
        const treeH = 120 + (i % 3) * 38;
        ctx.fillStyle = i % 2 === 0 ? '#0c2314' : '#122f1c';
        ctx.beginPath();
        ctx.moveTo(tx - 38, h * 0.82);
        ctx.lineTo(tx, h * 0.82 - treeH);
        ctx.lineTo(tx + 38, h * 0.82);
        ctx.closePath();
        ctx.fill();

        // Bushes
        ctx.fillStyle = '#14331f';
        ctx.beginPath();
        ctx.arc(tx + 24, h * 0.82, 24, Math.PI, 0);
        ctx.fill();
      }

      // Visible Evacuation Sign on left side of forest
      const signX = Math.max(36, w * 0.08);
      const signY = h * 0.73;
      ctx.fillStyle = '#5c3a21';
      ctx.fillRect(signX - 3, signY, 6, 46);
      ctx.fillStyle = '#166534';
      ctx.strokeStyle = '#4ade80';
      ctx.lineWidth = 2;
      ctx.fillRect(signX - 42, signY - 22, 84, 24);
      ctx.strokeRect(signX - 42, signY - 22, 84, 24);
      ctx.fillStyle = '#ecfdf5';
      ctx.font = 'bold 11px sans-serif';
      ctx.textAlign = 'center';
      ctx.fillText('EVACUATION ->', signX, signY - 6);

      // Rising fire embers
      embers.forEach((e) => {
        e.y -= e.vy * dt;
        e.x += e.vx * dt;
        if (e.y < -0.05) {
          e.y = 1.02;
          e.x = Math.random();
        }
        ctx.fillStyle = `rgba(251, 146, 60, ${e.alpha})`;
        ctx.beginPath();
        ctx.arc(e.x * w, e.y * h, e.size, 0, Math.PI * 2);
        ctx.fill();
      });

      menuAnimId = requestAnimationFrame(frame);
    }

    if (menuAnimId) cancelAnimationFrame(menuAnimId);
    menuAnimId = requestAnimationFrame(frame);
  }

  // ==================== VICTORY CONFETTI ====================
  function startVictoryConfetti() {
    const canvas = document.getElementById('victory-confetti-canvas');
    if (!canvas) return;
    const ctx = canvas.getContext('2d');
    canvas.width = window.innerWidth;
    canvas.height = window.innerHeight;

    const colors = ['#facc15', '#4ade80', '#f97316', '#38bdf8', '#fde047'];
    const bits = Array.from({ length: 75 }, () => ({
      x: Math.random() * canvas.width,
      y: Math.random() * -canvas.height,
      vy: 90 + Math.random() * 140,
      vx: (Math.random() - 0.5) * 60,
      size: 5 + Math.random() * 6,
      color: colors[Math.floor(Math.random() * colors.length)]
    }));

    let last = performance.now();
    function tick(now) {
      const dt = Math.min(0.05, (now - last) / 1000);
      last = now;
      ctx.clearRect(0, 0, canvas.width, canvas.height);

      bits.forEach((b) => {
        b.y += b.vy * dt;
        b.x += b.vx * dt;
        if (b.y > canvas.height + 20) {
          b.y = -15;
          b.x = Math.random() * canvas.width;
        }
        ctx.fillStyle = b.color;
        ctx.fillRect(b.x, b.y, b.size, b.size * 0.65);
      });

      victoryAnimId = requestAnimationFrame(tick);
    }

    stopVictoryConfetti();
    victoryAnimId = requestAnimationFrame(tick);
  }

  function stopVictoryConfetti() {
    if (victoryAnimId) {
      cancelAnimationFrame(victoryAnimId);
      victoryAnimId = null;
    }
  }

  // ==================== TOUCH CONTROLS ====================
  function setupTouchControls() {
    const touchPanel = document.getElementById('touch-controls');
    const toggleBtn = document.getElementById('btn-toggle-touch');

    const isTouchDevice = 'ontouchstart' in window || navigator.maxTouchPoints > 0;
    if (isTouchDevice) {
      touchPanel.classList.remove('hidden');
      toggleBtn.textContent = 'HIDE TOUCH PAD';
    }

    toggleBtn.addEventListener('click', () => {
      const hidden = touchPanel.classList.toggle('hidden');
      toggleBtn.textContent = hidden ? 'SHOW TOUCH PAD' : 'HIDE TOUCH PAD';
    });

    document.querySelectorAll('.dpad-btn').forEach((btn) => {
      const dir = btn.dataset.dir;
      const onDown = (e) => {
        e.preventDefault();
        btn.classList.add('active');
        global.ForestGame.setTouchInput(dir, true);
      };
      const onUp = (e) => {
        e.preventDefault();
        btn.classList.remove('active');
        global.ForestGame.setTouchInput(dir, false);
      };
      btn.addEventListener('pointerdown', onDown);
      btn.addEventListener('pointerup', onUp);
      btn.addEventListener('pointerleave', onUp);
      btn.addEventListener('pointercancel', onUp);
    });

    const sprintBtn = document.getElementById('btn-touch-sprint');
    const sprintOn = (e) => {
      e.preventDefault();
      global.ForestGame.setTouchInput('sprint', true);
    };
    const sprintOff = (e) => {
      e.preventDefault();
      global.ForestGame.setTouchInput('sprint', false);
    };
    sprintBtn.addEventListener('pointerdown', sprintOn);
    sprintBtn.addEventListener('pointerup', sprintOff);
    sprintBtn.addEventListener('pointerleave', sprintOff);
    sprintBtn.addEventListener('pointercancel', sprintOff);
  }

  // ==================== EVENT WIRING ====================
  function bindEvents() {
    // Main Menu
    document.getElementById('btn-play-game').addEventListener('click', () => {
      global.ForestAudio.init();
      const nextPlayable = global.ForestLevels.LEVELS.find(
        (lvl) => progress.unlockedLevels.includes(lvl.id) && !progress.completedLevels.includes(lvl.id)
      );
      const targetLevel = nextPlayable ? nextPlayable.id : 1;
      openLevelBriefing(targetLevel);
    });

    document.getElementById('btn-level-select').addEventListener('click', () => {
      global.ForestAudio.init();
      renderLevelSelection();
      showScreen('levels');
    });

    document.getElementById('btn-how-to-play-main').addEventListener('click', () => {
      modals.generalHelp.classList.remove('hidden');
    });

    document.getElementById('btn-close-general-help').addEventListener('click', () => {
      modals.generalHelp.classList.add('hidden');
    });

    document.getElementById('btn-general-help-ok').addEventListener('click', () => {
      modals.generalHelp.classList.add('hidden');
    });

    document.addEventListener('keydown', (e) => {
      if (e.key === 'Escape') {
        if (!modals.generalHelp.classList.contains('hidden')) {
          modals.generalHelp.classList.add('hidden');
        } else if (!modals.resetConfirm.classList.contains('hidden')) {
          modals.resetConfirm.classList.add('hidden');
        }
      } else if (
        screens.game.classList.contains('active') &&
        global.ForestGame.running &&
        !global.ForestGame.ended
      ) {
        if ((e.key === 'r' || e.key === 'R') && !e.ctrlKey && !e.metaKey) {
          hideAllOverlays();
          beginGameplay(selectedLevelId);
        } else if (!global.ForestGame.paused && (e.key === '1' || e.key === '2' || e.key === '3')) {
          handleHintClick(Number(e.key));
        }
      }
    });

    const handleSoundToggle = () => {
      global.ForestAudio.toggle();
      updateSoundButtons();
    };
    document.getElementById('btn-sound-toggle').addEventListener('click', handleSoundToggle);
    document.getElementById('btn-hud-sound').addEventListener('click', handleSoundToggle);

    // Level Selection
    document.getElementById('btn-levels-back').addEventListener('click', () => {
      showScreen('menu');
    });

    document.getElementById('btn-reset-progress').addEventListener('click', () => {
      modals.resetConfirm.classList.remove('hidden');
    });

    document.getElementById('btn-reset-cancel').addEventListener('click', () => {
      modals.resetConfirm.classList.add('hidden');
    });

    document.getElementById('btn-reset-confirm').addEventListener('click', () => {
      progress = defaultProgress();
      lastLevel1Result = null;
      saveProgress(progress);
      modals.resetConfirm.classList.add('hidden');
      renderLevelSelection();
    });

    // Briefing Card
    document.getElementById('btn-briefing-back').addEventListener('click', () => {
      renderLevelSelection();
      showScreen('levels');
    });

    document.getElementById('btn-start-level').addEventListener('click', () => {
      global.ForestAudio.init();
      beginGameplay(selectedLevelId);
    });

    // Gameplay HUD Buttons
    document.getElementById('btn-pause').addEventListener('click', togglePause);

    document.getElementById('btn-restart').addEventListener('click', () => {
      hideAllOverlays();
      beginGameplay(selectedLevelId);
    });

    document.getElementById('btn-home').addEventListener('click', () => {
      global.ForestGame.stop();
      showScreen('menu');
    });

    // Lifelines
    [1, 2, 3].forEach((n) => {
      document.getElementById(`btn-hint-${n}`).addEventListener('click', () => {
        handleHintClick(n);
      });
    });

    // Pause Overlay
    document.getElementById('btn-pause-resume').addEventListener('click', togglePause);
    document.getElementById('btn-pause-restart').addEventListener('click', () => {
      hideAllOverlays();
      beginGameplay(selectedLevelId);
    });
    document.getElementById('btn-pause-menu').addEventListener('click', () => {
      global.ForestGame.stop();
      showScreen('menu');
    });

    // Win Overlay
    document.getElementById('btn-win-next').addEventListener('click', () => {
      hideAllOverlays();
      const nextLvl = global.ForestLevels.getNextLevel(selectedLevelId);
      if (nextLvl) openLevelBriefing(nextLvl.id);
    });
    document.getElementById('btn-win-replay').addEventListener('click', () => {
      hideAllOverlays();
      openLevelBriefing(selectedLevelId);
    });
    document.getElementById('btn-win-levels').addEventListener('click', () => {
      global.ForestGame.stop();
      renderLevelSelection();
      showScreen('levels');
    });

    // Lose Overlay
    document.getElementById('btn-lose-retry').addEventListener('click', () => {
      hideAllOverlays();
      beginGameplay(selectedLevelId);
    });
    document.getElementById('btn-lose-levels').addEventListener('click', () => {
      global.ForestGame.stop();
      renderLevelSelection();
      showScreen('levels');
    });

    // Final Victory Overlay
    document.getElementById('btn-victory-play-again').addEventListener('click', () => {
      hideAllOverlays();
      openLevelBriefing(1);
    });
    document.getElementById('btn-victory-levels').addEventListener('click', () => {
      global.ForestGame.stop();
      renderLevelSelection();
      showScreen('levels');
    });
  }

  // ==================== BOOTSTRAP ====================
  document.addEventListener('DOMContentLoaded', () => {
    const gameCanvas = document.getElementById('game-canvas');
    global.ForestGame.init(gameCanvas, {
      onHudUpdate: updateHud,
      onTogglePause: togglePause,
      onWin: handleWin,
      onLose: handleLose
    });

    bindEvents();
    setupTouchControls();
    updateSoundButtons();
    updateMenuProgressSummary();
    startMenuBackground();
  });
})(window);
