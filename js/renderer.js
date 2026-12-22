/**
 * js/renderer.js
 * HTML5 Canvas 2D renderer for FOREST FIRE:
 * terrain types (grass, path, mud, dry brush), obstacles (trees, rocks, buildings),
 * checkpoints, supply crates, animated flames, wind streaks, smoke visibility fog,
 * falling obstacle warnings, player walking sprite, and tactical level previews.
 */
(function (global) {
  'use strict';

  function drawRoundedRect(ctx, x, y, w, h, r) {
    ctx.beginPath();
    ctx.moveTo(x + r, y);
    ctx.lineTo(x + w - r, y);
    ctx.quadraticCurveTo(x + w, y, x + w, y + r);
    ctx.lineTo(x + w, y + h - r);
    ctx.quadraticCurveTo(x + w, y + h, x + w - r, y + h);
    ctx.lineTo(x + r, y + h);
    ctx.quadraticCurveTo(x, y + h, x, y + h - r);
    ctx.lineTo(x, y + r);
    ctx.quadraticCurveTo(x, y, x + r, y);
    ctx.closePath();
  }

  function renderGame(ctx, state, timeSec) {
    const { TILE, FIRE_STATE } = global.ForestLevels;
    const { level, player, particles, smokeClouds, pendingBranches, activeHint, safeRoutePulse, inSmoke } = state;
    const ts = level.tileSize;
    const w = level.cols * ts;
    const h = level.rows * ts;

    ctx.clearRect(0, 0, w, h);

    // 1. Base Terrain Layer
    for (let r = 0; r < level.rows; r++) {
      for (let c = 0; c < level.cols; c++) {
        const x = c * ts;
        const y = r * ts;
        const tile = level.tiles[r][c];
        const fire = level.fireGrid[r][c];

        // Default grass base
        ctx.fillStyle = (c + r) % 2 === 0 ? '#1b3a24' : '#183420';
        ctx.fillRect(x, y, ts, ts);

        if (tile === TILE.GRASS) {
          ctx.fillStyle = '#244d30';
          ctx.fillRect(x + ts * 0.22, y + ts * 0.3, 3, 5);
          ctx.fillRect(x + ts * 0.68, y + ts * 0.65, 3, 5);
          if ((c * 3 + r) % 5 === 0) {
            ctx.fillStyle = '#2f633e';
            ctx.fillRect(x + ts * 0.45, y + ts * 0.18, 2, 4);
          }
        } else if (tile === TILE.PATH) {
          ctx.fillStyle = '#4a3726';
          ctx.fillRect(x + 1, y + 1, ts - 2, ts - 2);
          ctx.fillStyle = '#5c4632';
          ctx.fillRect(x + 3, y + 3, ts - 6, ts - 6);
          ctx.fillStyle = '#6f553d';
          ctx.fillRect(x + ts * 0.2, y + ts * 0.25, 4, 3);
          ctx.fillRect(x + ts * 0.65, y + ts * 0.7, 5, 3);
        } else if (tile === TILE.MUD) {
          ctx.fillStyle = '#3e2d20';
          ctx.fillRect(x, y, ts, ts);
          ctx.fillStyle = '#523b2a';
          ctx.beginPath();
          ctx.ellipse(x + ts * 0.45, y + ts * 0.55, ts * 0.28, ts * 0.16, 0.2, 0, Math.PI * 2);
          ctx.fill();
        } else if (tile === TILE.DRY_BRUSH) {
          ctx.fillStyle = '#4a4723';
          ctx.fillRect(x, y, ts, ts);
          ctx.fillStyle = '#8a7a32';
          ctx.fillRect(x + ts * 0.2, y + ts * 0.3, 3, 7);
          ctx.fillRect(x + ts * 0.52, y + ts * 0.55, 3, 7);
          ctx.fillRect(x + ts * 0.74, y + ts * 0.26, 3, 6);
        } else if (tile === TILE.CHECKPOINT) {
          const cp = (level.checkpoints || []).find((item) => item.col === c && item.row === r);
          const visited = cp && cp.visited;
          const lost = cp && cp.lost;

          ctx.fillStyle = lost ? '#3f1d1d' : visited ? '#14532d' : '#0f3d56';
          ctx.fillRect(x, y, ts, ts);

          const pulse = 0.55 + 0.4 * Math.sin(timeSec * 4.5);
          ctx.strokeStyle = lost
            ? '#ef4444'
            : visited
              ? '#4ade80'
              : `rgba(56, 189, 248, ${pulse})`;
          ctx.lineWidth = 2.5;
          ctx.strokeRect(x + 3, y + 3, ts - 6, ts - 6);

          ctx.fillStyle = lost ? '#991b1b' : visited ? '#22c55e' : '#38bdf8';
          ctx.beginPath();
          ctx.arc(x + ts / 2, y + ts / 2, ts * 0.28, 0, Math.PI * 2);
          ctx.fill();

          ctx.fillStyle = '#081b26';
          ctx.font = `bold ${Math.max(8, Math.floor(ts * 0.22))}px sans-serif`;
          ctx.textAlign = 'center';
          ctx.textBaseline = 'middle';
          ctx.fillText(lost ? 'X' : visited ? 'OK' : 'SAFE', x + ts / 2, y + ts / 2 + 1);
        } else if (tile === TILE.SUPPLY) {
          ctx.fillStyle = '#5c4632';
          ctx.fillRect(x + 2, y + 2, ts - 4, ts - 4);
          ctx.fillStyle = '#15803d';
          drawRoundedRect(ctx, x + ts * 0.2, y + ts * 0.2, ts * 0.6, ts * 0.6, 5);
          ctx.fill();
          ctx.strokeStyle = '#86efac';
          ctx.lineWidth = 1.8;
          ctx.stroke();
          ctx.fillStyle = '#ecfdf5';
          ctx.fillRect(x + ts * 0.44, y + ts * 0.3, ts * 0.12, ts * 0.4);
          ctx.fillRect(x + ts * 0.3, y + ts * 0.44, ts * 0.4, ts * 0.12);
        } else if (tile === TILE.EVAC) {
          const evacUnlocked = (level.checkpointsVisited || 0) >= (level.requiredCheckpoints || 0);
          ctx.fillStyle = evacUnlocked ? '#14532d' : '#422006';
          ctx.fillRect(x, y, ts, ts);

          const pulse = 0.65 + 0.35 * Math.sin(timeSec * 4.5);
          ctx.strokeStyle = evacUnlocked
            ? `rgba(74, 222, 128, ${pulse})`
            : `rgba(250, 204, 21, ${pulse})`;
          ctx.lineWidth = 3;
          ctx.strokeRect(x + 3, y + 3, ts - 6, ts - 6);

          ctx.fillStyle = evacUnlocked ? '#22c55e' : '#eab308';
          ctx.beginPath();
          ctx.arc(x + ts / 2, y + ts / 2, ts * 0.31, 0, Math.PI * 2);
          ctx.fill();

          if (evacUnlocked) {
            const beaconR = ts * (0.34 + ((timeSec * 0.7) % 0.25));
            const beaconAlpha = Math.max(0, 0.65 - ((timeSec * 0.7) % 0.25) * 2.4);
            ctx.strokeStyle = `rgba(74, 222, 128, ${beaconAlpha})`;
            ctx.lineWidth = 2;
            ctx.beginPath();
            ctx.arc(x + ts / 2, y + ts / 2, beaconR, 0, Math.PI * 2);
            ctx.stroke();
          }

          ctx.fillStyle = evacUnlocked ? '#052e16' : '#422006';
          ctx.font = `bold ${Math.max(8, Math.floor(ts * 0.22))}px sans-serif`;
          ctx.textAlign = 'center';
          ctx.textBaseline = 'middle';
          ctx.fillText(evacUnlocked ? 'EVAC' : 'LOCK', x + ts / 2, y + ts / 2 + 1);
        }

        // Heat zone indicator next to burning tiles
        if (fire === FIRE_STATE.NONE && tile !== TILE.EVAC && tile !== TILE.CHECKPOINT && tile !== TILE.MUD) {
          let nearFire = false;
          const dirs = [[1, 0], [-1, 0], [0, 1], [0, -1]];
          for (const [dc, dr] of dirs) {
            const nc = c + dc;
            const nr = r + dr;
            if (nc >= 0 && nr >= 0 && nc < level.cols && nr < level.rows) {
              if (level.fireGrid[nr][nc] === FIRE_STATE.BURNING) {
                nearFire = true;
                break;
              }
            }
          }
          if (nearFire) {
            const heatAlpha = 0.16 + 0.08 * Math.sin(timeSec * 6 + c + r);
            ctx.fillStyle = `rgba(249, 115, 22, ${heatAlpha})`;
            ctx.fillRect(x, y, ts, ts);
          }
        }

        // Warning pre-ignition indicator with live ignition progress arc
        if (fire === FIRE_STATE.WARNING) {
          const warnRatio = Math.min(
            1,
            (level.fireTimers[r][c] || 0) / Math.max(0.1, level.config.fireWarningDuration)
          );
          const warnPulse = 0.45 + 0.35 * Math.sin(timeSec * 10 + c);
          ctx.fillStyle = `rgba(250, 204, 21, ${warnPulse * 0.55})`;
          ctx.fillRect(x + 1, y + 1, ts - 2, ts - 2);
          ctx.strokeStyle = '#facc15';
          ctx.lineWidth = 2;
          ctx.strokeRect(x + 3, y + 3, ts - 6, ts - 6);

          ctx.strokeStyle = '#ea580c';
          ctx.lineWidth = 2.5;
          ctx.beginPath();
          ctx.arc(x + ts / 2, y + ts / 2, ts * 0.3, -Math.PI / 2, -Math.PI / 2 + warnRatio * Math.PI * 2);
          ctx.stroke();

          ctx.fillStyle = '#fef08a';
          ctx.font = `bold ${Math.floor(ts * 0.34)}px sans-serif`;
          ctx.textAlign = 'center';
          ctx.textBaseline = 'middle';
          ctx.fillText('!', x + ts / 2, y + ts / 2);
        }
      }
    }

    // 2. Subtle Safe-Route Breadcrumb & Hint Overlays
    if (safeRoutePulse && safeRoutePulse.length > 1) {
      const nextStep = safeRoutePulse[1];
      const nx = nextStep.col * ts + ts / 2;
      const ny = nextStep.row * ts + ts / 2;
      ctx.save();
      ctx.fillStyle = 'rgba(56, 189, 248, 0.18)';
      ctx.beginPath();
      ctx.arc(nx, ny, ts * 0.24, 0, Math.PI * 2);
      ctx.fill();
      ctx.restore();
    }

    if (activeHint && activeHint.expiresAt > timeSec) {
      if (activeHint.highlightArea) {
        const ha = activeHint.highlightArea;
        const hx = ha.col * ts + ts / 2;
        const hy = ha.row * ts + ts / 2;
        const pulseR = ts * ha.radius + Math.sin(timeSec * 5) * 4;
        ctx.save();
        ctx.fillStyle = 'rgba(56, 189, 248, 0.22)';
        ctx.strokeStyle = '#38bdf8';
        ctx.lineWidth = 2.5;
        ctx.setLineDash([6, 4]);
        ctx.beginPath();
        ctx.arc(hx, hy, pulseR, 0, Math.PI * 2);
        ctx.fill();
        ctx.stroke();
        ctx.restore();
      }

      if (activeHint.path && activeHint.path.length > 1) {
        ctx.save();
        ctx.strokeStyle = '#4ade80';
        ctx.lineWidth = 4;
        ctx.setLineDash([8, 6]);
        ctx.lineDashOffset = -timeSec * 36;
        ctx.beginPath();
        activeHint.path.forEach((pt, idx) => {
          const px = pt.col * ts + ts / 2;
          const py = pt.row * ts + ts / 2;
          if (idx === 0) ctx.moveTo(px, py);
          else ctx.lineTo(px, py);
        });
        ctx.stroke();
        ctx.setLineDash([]);

        if (activeHint.waypoint) {
          const wx = activeHint.waypoint.col * ts + ts / 2;
          const wy = activeHint.waypoint.row * ts + ts / 2;
          const wpPulse = 10 + Math.sin(timeSec * 7) * 3;
          ctx.fillStyle = 'rgba(34, 197, 94, 0.35)';
          ctx.beginPath();
          ctx.arc(wx, wy, wpPulse + 6, 0, Math.PI * 2);
          ctx.fill();
          ctx.fillStyle = '#4ade80';
          ctx.beginPath();
          ctx.arc(wx, wy, 7, 0, Math.PI * 2);
          ctx.fill();
        }
        ctx.restore();
      }

      if (activeHint.dangerSpot) {
        const dx = activeHint.dangerSpot.col * ts + ts / 2;
        const dy = activeHint.dangerSpot.row * ts + ts / 2;
        ctx.save();
        ctx.strokeStyle = '#ef4444';
        ctx.lineWidth = 3;
        const s = ts * 0.26;
        ctx.beginPath();
        ctx.moveTo(dx - s, dy - s);
        ctx.lineTo(dx + s, dy + s);
        ctx.moveTo(dx + s, dy - s);
        ctx.lineTo(dx - s, dy + s);
        ctx.stroke();
        ctx.restore();
      }
    }

    // 3. Obstacles & Burning Fire Layer
    for (let r = 0; r < level.rows; r++) {
      for (let c = 0; c < level.cols; c++) {
        const x = c * ts;
        const y = r * ts;
        const tile = level.tiles[r][c];
        const fire = level.fireGrid[r][c];

        if (tile === TILE.BUSH) {
          ctx.fillStyle = '#2d5a36';
          ctx.beginPath();
          ctx.arc(x + ts * 0.36, y + ts * 0.56, ts * 0.22, 0, Math.PI * 2);
          ctx.arc(x + ts * 0.62, y + ts * 0.54, ts * 0.24, 0, Math.PI * 2);
          ctx.arc(x + ts * 0.48, y + ts * 0.4, ts * 0.22, 0, Math.PI * 2);
          ctx.fill();
          ctx.fillStyle = '#3b7345';
          ctx.beginPath();
          ctx.arc(x + ts * 0.48, y + ts * 0.45, ts * 0.14, 0, Math.PI * 2);
          ctx.fill();
        } else if (tile === TILE.ROCK) {
          ctx.fillStyle = 'rgba(0,0,0,0.22)';
          ctx.beginPath();
          ctx.ellipse(x + ts * 0.5, y + ts * 0.78, ts * 0.34, ts * 0.13, 0, 0, Math.PI * 2);
          ctx.fill();
          ctx.fillStyle = '#4b5563';
          drawRoundedRect(ctx, x + ts * 0.14, y + ts * 0.2, ts * 0.72, ts * 0.64, 7);
          ctx.fill();
          ctx.fillStyle = '#6b7280';
          drawRoundedRect(ctx, x + ts * 0.2, y + ts * 0.24, ts * 0.48, ts * 0.34, 4);
          ctx.fill();
          ctx.strokeStyle = '#374151';
          ctx.lineWidth = 1.2;
          ctx.beginPath();
          ctx.moveTo(x + ts * 0.45, y + ts * 0.42);
          ctx.lineTo(x + ts * 0.62, y + ts * 0.62);
          ctx.stroke();
        } else if (tile === TILE.BUILDING) {
          // Abandoned settlement stone/timber structure with roof ridge
          ctx.fillStyle = '#334155';
          ctx.fillRect(x + 2, y + 2, ts - 4, ts - 4);
          ctx.fillStyle = '#64748b';
          ctx.fillRect(x + 4, y + 4, ts * 0.42, ts * 0.36);
          ctx.fillRect(x + ts * 0.5, y + ts * 0.48, ts * 0.4, ts * 0.36);
          ctx.fillStyle = '#78350f';
          ctx.fillRect(x + 3, y + ts * 0.44, ts - 6, Math.max(3, ts * 0.12));
          ctx.strokeStyle = '#1e293b';
          ctx.lineWidth = 1.5;
          ctx.strokeRect(x + 2, y + 2, ts - 4, ts - 4);
        } else if (tile === TILE.BARRIER) {
          ctx.fillStyle = '#78350f';
          ctx.fillRect(x + ts * 0.1, y + ts * 0.3, ts * 0.8, ts * 0.16);
          ctx.fillRect(x + ts * 0.1, y + ts * 0.58, ts * 0.8, ts * 0.16);
          ctx.fillStyle = '#92400e';
          ctx.fillRect(x + ts * 0.2, y + ts * 0.18, ts * 0.14, ts * 0.66);
          ctx.fillRect(x + ts * 0.66, y + ts * 0.18, ts * 0.14, ts * 0.66);
        } else if (tile === TILE.BRANCH) {
          ctx.fillStyle = '#5c3419';
          drawRoundedRect(ctx, x + ts * 0.1, y + ts * 0.34, ts * 0.8, ts * 0.32, 5);
          ctx.fill();
          ctx.fillStyle = '#7c4a27';
          ctx.fillRect(x + ts * 0.18, y + ts * 0.41, ts * 0.62, ts * 0.1);
        } else if (tile === TILE.TREE) {
          ctx.fillStyle = 'rgba(0,0,0,0.28)';
          ctx.beginPath();
          ctx.ellipse(x + ts * 0.5, y + ts * 0.8, ts * 0.32, ts * 0.14, 0, 0, Math.PI * 2);
          ctx.fill();

          ctx.fillStyle = '#5c3a21';
          ctx.fillRect(x + ts * 0.42, y + ts * 0.54, ts * 0.16, ts * 0.28);

          ctx.fillStyle = '#113a20';
          ctx.beginPath();
          ctx.arc(x + ts * 0.5, y + ts * 0.42, ts * 0.36, 0, Math.PI * 2);
          ctx.fill();

          ctx.fillStyle = '#1b5831';
          ctx.beginPath();
          ctx.arc(x + ts * 0.47, y + ts * 0.38, ts * 0.25, 0, Math.PI * 2);
          ctx.fill();
        }

        if (fire === FIRE_STATE.BURNING) {
          drawFireTile(ctx, x, y, ts, timeSec, c * 7 + r * 13);
        }
      }
    }

    // 4. Collapsing Obstacle Warnings
    for (const br of pendingBranches) {
      const bx = br.col * ts + ts / 2;
      const by = br.row * ts + ts / 2;
      const ratio = Math.min(1, br.elapsed / br.warningDuration);
      const pulse = 0.55 + 0.45 * Math.sin(timeSec * 14);

      ctx.save();
      ctx.fillStyle = `rgba(239, 68, 68, ${0.22 + 0.2 * pulse})`;
      ctx.beginPath();
      ctx.arc(bx, by, ts * 0.44, 0, Math.PI * 2);
      ctx.fill();

      ctx.strokeStyle = '#ef4444';
      ctx.lineWidth = 2.5;
      ctx.beginPath();
      ctx.arc(bx, by, ts * 0.42 * (1 - ratio * 0.35), 0, Math.PI * 2);
      ctx.stroke();

      ctx.fillStyle = '#fca5a5';
      ctx.font = `bold ${Math.floor(ts * 0.25)}px sans-serif`;
      ctx.textAlign = 'center';
      ctx.textBaseline = 'middle';
      ctx.fillText('FALL!', bx, by);
      ctx.restore();
    }

    // 5. Player Character Sprite
    drawPlayer(ctx, player, timeSec);

    // 6. Fire & Ember Particles
    for (const p of particles) {
      ctx.save();
      ctx.globalAlpha = Math.max(0, p.alpha);
      ctx.fillStyle = p.color;
      ctx.beginPath();
      ctx.arc(p.x, p.y, p.size, 0, Math.PI * 2);
      ctx.fill();
      ctx.restore();
    }

    // 7. Drifting Smoke Clouds
    for (const sc of smokeClouds) {
      const sx = sc.x * ts;
      const sy = sc.y * ts;
      const sr = sc.radiusTiles * ts;
      const grad = ctx.createRadialGradient(sx, sy, sr * 0.15, sx, sy, sr);
      grad.addColorStop(0, 'rgba(65, 72, 70, 0.78)');
      grad.addColorStop(0.65, 'rgba(55, 62, 60, 0.52)');
      grad.addColorStop(1, 'rgba(45, 52, 50, 0)');
      ctx.fillStyle = grad;
      ctx.beginPath();
      ctx.arc(sx, sy, sr, 0, Math.PI * 2);
      ctx.fill();
    }

    // 8. Thick Smoke Reduced Visibility Fog Overlay (Levels 3, 5, 7, 8)
    if (level.config.smokeVisibilityRadius) {
      const visR = level.config.smokeVisibilityRadius * ts * (inSmoke ? 0.68 : 1.0);
      const darkness = inSmoke ? 0.84 : 0.56;
      const fog = ctx.createRadialGradient(player.x, player.y, visR * 0.38, player.x, player.y, visR * 1.45);
      fog.addColorStop(0, 'rgba(15, 20, 18, 0)');
      fog.addColorStop(0.6, `rgba(18, 22, 20, ${darkness * 0.65})`);
      fog.addColorStop(1, `rgba(12, 15, 14, ${darkness})`);
      ctx.fillStyle = fog;
      ctx.fillRect(0, 0, w, h);

      // Re-draw subtle glowing fire & evac beacon hints through smoke so player has fair orientation
      const ex = (level.evac.col + 0.5) * ts;
      const ey = (level.evac.row + 0.5) * ts;
      const eGlow = ctx.createRadialGradient(ex, ey, 2, ex, ey, ts * 1.1);
      eGlow.addColorStop(0, 'rgba(74, 222, 128, 0.45)');
      eGlow.addColorStop(1, 'rgba(74, 222, 128, 0)');
      ctx.fillStyle = eGlow;
      ctx.beginPath();
      ctx.arc(ex, ey, ts * 1.1, 0, Math.PI * 2);
      ctx.fill();

      // Draw subtle evacuation direction compass indicator at visibility edge when inside smoke
      if (inSmoke) {
        const angleToEvac = Math.atan2(ey - player.y, ex - player.x);
        const compassDist = Math.min(visR * 0.88, Math.hypot(ex - player.x, ey - player.y));
        const cx = player.x + Math.cos(angleToEvac) * compassDist;
        const cy = player.y + Math.sin(angleToEvac) * compassDist;
        ctx.save();
        ctx.translate(cx, cy);
        ctx.rotate(angleToEvac);
        ctx.fillStyle = 'rgba(74, 222, 128, 0.78)';
        ctx.beginPath();
        ctx.moveTo(8, 0);
        ctx.lineTo(-5, -5);
        ctx.lineTo(-5, 5);
        ctx.closePath();
        ctx.fill();
        ctx.restore();
      }
    }

    // 9. Animated Wind Streaks (Levels 4, 7, 8)
    if (level.wind) {
      drawWindStreaks(ctx, w, h, level.wind, timeSec);
    }

    // 10. Low-Health / Heat Damage Edge Vignette
    if (player.damageFlash > 0) {
      ctx.save();
      ctx.fillStyle = `rgba(239, 68, 68, ${Math.min(0.35, player.damageFlash * 0.35)})`;
      ctx.fillRect(0, 0, w, h);
      ctx.restore();
    }
  }

  function drawWindStreaks(ctx, w, h, wind, timeSec) {
    const angle = Math.atan2(wind.dirRow, wind.dirCol);
    const speed = 170;
    ctx.save();
    ctx.strokeStyle = 'rgba(224, 242, 254, 0.22)';
    ctx.lineWidth = 1.6;
    for (let i = 0; i < 14; i++) {
      const baseX = ((i * 173 + timeSec * speed * (wind.dirCol || 0.3)) % (w + 80) + (w + 80)) % (w + 80) - 40;
      const baseY = ((i * 97 + timeSec * speed * (wind.dirRow || 0.2)) % (h + 80) + (h + 80)) % (h + 80) - 40;
      const len = 26 + (i % 3) * 10;
      ctx.beginPath();
      ctx.moveTo(baseX, baseY);
      ctx.lineTo(baseX + Math.cos(angle) * len, baseY + Math.sin(angle) * len);
      ctx.stroke();
    }
    ctx.restore();
  }

  function drawFireTile(ctx, x, y, ts, timeSec, seed) {
    const cx = x + ts / 2;
    const cy = y + ts * 0.58;
    const flicker = Math.sin(timeSec * 12 + seed) * (ts * 0.05);
    const flicker2 = Math.cos(timeSec * 16 + seed * 1.7) * (ts * 0.04);

    ctx.fillStyle = 'rgba(234, 88, 12, 0.38)';
    ctx.fillRect(x + 1, y + 1, ts - 2, ts - 2);

    ctx.fillStyle = '#f97316';
    ctx.beginPath();
    ctx.moveTo(x + ts * 0.18, y + ts * 0.85);
    ctx.quadraticCurveTo(x + ts * 0.15, y + ts * 0.4, cx + flicker, y + ts * 0.12 + flicker2);
    ctx.quadraticCurveTo(x + ts * 0.85, y + ts * 0.4, x + ts * 0.82, y + ts * 0.85);
    ctx.closePath();
    ctx.fill();

    ctx.fillStyle = '#facc15';
    ctx.beginPath();
    ctx.moveTo(x + ts * 0.32, y + ts * 0.84);
    ctx.quadraticCurveTo(x + ts * 0.33, y + ts * 0.5, cx - flicker * 0.7, y + ts * 0.28 - flicker2);
    ctx.quadraticCurveTo(x + ts * 0.68, y + ts * 0.5, x + ts * 0.68, y + ts * 0.84);
    ctx.closePath();
    ctx.fill();

    ctx.fillStyle = '#fef9c3';
    ctx.beginPath();
    ctx.arc(cx, cy + ts * 0.12, ts * 0.12, 0, Math.PI * 2);
    ctx.fill();
  }

  function drawPlayer(ctx, player, timeSec) {
    const { x, y, radius, isMoving, isSprinting, walkPhase, dirX, dirY, damageFlash } = player;
    const bob = isMoving ? Math.sin(walkPhase) * 2.5 : 0;
    const stride = isMoving ? Math.sin(walkPhase) * 4.5 : 0;

    ctx.save();
    ctx.translate(x, y);

    ctx.fillStyle = 'rgba(0, 0, 0, 0.38)';
    ctx.beginPath();
    ctx.ellipse(0, radius * 0.82, radius * 0.75, radius * 0.35, 0, 0, Math.PI * 2);
    ctx.fill();

    ctx.strokeStyle = '#1f2937';
    ctx.lineWidth = 4;
    ctx.lineCap = 'round';
    ctx.beginPath();
    ctx.moveTo(-4, 4);
    ctx.lineTo(-4 + stride * 0.4, radius * 0.72);
    ctx.moveTo(4, 4);
    ctx.lineTo(4 - stride * 0.4, radius * 0.72);
    ctx.stroke();

    ctx.fillStyle = '#78350f';
    ctx.fillRect(-radius * 0.58, -4 + bob, radius * 1.16, radius * 0.62);

    ctx.fillStyle = damageFlash > 0.2 ? '#ef4444' : isSprinting ? '#38bdf8' : '#0ea5e9';
    ctx.beginPath();
    ctx.arc(0, bob, radius * 0.58, 0, Math.PI * 2);
    ctx.fill();
    ctx.strokeStyle = '#e0f2fe';
    ctx.lineWidth = 1.6;
    ctx.stroke();

    ctx.fillStyle = '#fde68a';
    ctx.beginPath();
    ctx.arc(0, -4 + bob, radius * 0.42, 0, Math.PI * 2);
    ctx.fill();

    ctx.fillStyle = '#facc15';
    ctx.beginPath();
    ctx.arc(dirX * 3.5, -5 + bob + dirY * 2.5, radius * 0.25, 0, Math.PI * 2);
    ctx.fill();

    if (isSprinting && isMoving) {
      ctx.strokeStyle = 'rgba(250, 204, 21, 0.6)';
      ctx.lineWidth = 1.5;
      ctx.beginPath();
      ctx.arc(0, 0, radius + 3 + Math.sin(timeSec * 20) * 1.5, 0, Math.PI * 2);
      ctx.stroke();
    }

    ctx.restore();
  }

  /**
   * Renders a clean tactical miniature map preview for Level Selection & Briefing cards.
   */
  function renderLevelPreview(canvas, levelId) {
    if (!canvas) return;
    const ctx = canvas.getContext('2d');
    const instance = global.ForestLevels.createLevelInstance(levelId);
    const { TILE, FIRE_STATE } = global.ForestLevels;

    const w = canvas.width;
    const h = canvas.height;
    ctx.clearRect(0, 0, w, h);
    ctx.fillStyle = '#112217';
    ctx.fillRect(0, 0, w, h);

    const cellW = w / instance.cols;
    const cellH = h / instance.rows;

    for (let r = 0; r < instance.rows; r++) {
      for (let c = 0; c < instance.cols; c++) {
        const tile = instance.tiles[r][c];
        const fire = instance.fireGrid[r][c];
        const x = c * cellW;
        const y = r * cellH;

        if (tile === TILE.TREE) ctx.fillStyle = '#133820';
        else if (tile === TILE.ROCK) ctx.fillStyle = '#4b5563';
        else if (tile === TILE.BUILDING) ctx.fillStyle = '#64748b';
        else if (tile === TILE.MUD) ctx.fillStyle = '#422e20';
        else if (tile === TILE.DRY_BRUSH) ctx.fillStyle = '#6b632c';
        else if (tile === TILE.BARRIER || tile === TILE.BRANCH) ctx.fillStyle = '#78350f';
        else if (tile === TILE.PATH) ctx.fillStyle = '#6b5239';
        else if (tile === TILE.BUSH) ctx.fillStyle = '#245c34';
        else if (tile === TILE.CHECKPOINT) ctx.fillStyle = '#38bdf8';
        else if (tile === TILE.SUPPLY) ctx.fillStyle = '#4ade80';
        else if (tile === TILE.EVAC) ctx.fillStyle = '#22c55e';
        else ctx.fillStyle = '#1b4027';

        ctx.fillRect(x, y, Math.ceil(cellW), Math.ceil(cellH));

        if (fire === FIRE_STATE.BURNING) {
          ctx.fillStyle = '#f97316';
          ctx.fillRect(x + 1, y + 1, Math.max(2, cellW - 2), Math.max(2, cellH - 2));
        }
      }
    }

    ctx.fillStyle = '#38bdf8';
    ctx.beginPath();
    ctx.arc(
      (instance.start.col + 0.5) * cellW,
      (instance.start.row + 0.5) * cellH,
      Math.max(3, cellW * 0.42),
      0,
      Math.PI * 2
    );
    ctx.fill();
  }

  global.ForestRenderer = {
    renderGame,
    renderLevelPreview
  };
})(window);
