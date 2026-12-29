// Marimba Theodolite - Core 2D Physics Puzzle Engine
(function () {
  const WORLD_W = 1000;
  const WORLD_H = 560;
  const GRAVITY = 720; // px/s^2 in world coords
  const MAX_SPEED = 760;
  const BALL_R = 11;

  const canvas = document.getElementById("game-canvas");
  const ctx = canvas.getContext("2d");
  const sound = new window.SoundEngine();
  const PITCHES = window.MARIMBA_PITCHES;
  const LEVELS = window.LEVELS;

  // DOM references
  const levelLabel = document.getElementById("level-label");
  const viaductBudgetEl = document.getElementById("viaduct-budget");
  const shotsCountEl = document.getElementById("shots-count");
  const angleReadoutEl = document.getElementById("angle-readout");
  const pitchReadoutEl = document.getElementById("pitch-readout");
  const alignReadoutEl = document.getElementById("align-readout");
  const progressReadoutEl = document.getElementById("progress-readout");
  const alertBarFillEl = document.getElementById("alert-bar-fill");
  const hintBanner = document.getElementById("hint-banner");
  const pitchRack = document.getElementById("pitch-rack");

  const overlayTitle = document.getElementById("overlay-title");
  const overlayLevels = document.getElementById("overlay-levels");
  const overlayHowto = document.getElementById("overlay-howto");
  const overlaySettings = document.getElementById("overlay-settings");
  const overlayPause = document.getElementById("overlay-pause");
  const overlayWin = document.getElementById("overlay-win");
  const overlayFail = document.getElementById("overlay-fail");
  const levelGrid = document.getElementById("level-grid");

  const btnStart = document.getElementById("btn-start");
  const btnMenu = document.getElementById("btn-menu");
  const btnMenuLevels = document.getElementById("btn-menu-levels");
  const btnMenuHowto = document.getElementById("btn-menu-howto");
  const btnMenuSettings = document.getElementById("btn-menu-settings");
  const btnCloseHowto = document.getElementById("btn-close-howto");
  const btnCloseSettings = document.getElementById("btn-close-settings");
  const btnLevels = document.getElementById("btn-levels");
  const btnCloseLevels = document.getElementById("btn-close-levels");
  const settingVolume = document.getElementById("setting-volume");
  const settingAudio = document.getElementById("setting-audio");
  const settingTrajectory = document.getElementById("setting-trajectory");
  const settingWaves = document.getElementById("setting-waves");
  const btnResetProgress = document.getElementById("btn-reset-progress");
  const btnReset = document.getElementById("btn-reset");
  const btnPause = document.getElementById("btn-pause");
  const btnPauseResume = document.getElementById("btn-pause-resume");
  const btnPauseRestart = document.getElementById("btn-pause-restart");
  const btnPauseSettings = document.getElementById("btn-pause-settings");
  const btnPauseMenu = document.getElementById("btn-pause-menu");
  const btnMute = document.getElementById("btn-mute");
  const btnModeAim = document.getElementById("btn-mode-aim");
  const btnModeBuild = document.getElementById("btn-mode-build");
  const btnClearViaducts = document.getElementById("btn-clear-viaducts");
  const btnFire = document.getElementById("btn-fire");
  const btnWinRetry = document.getElementById("btn-win-retry");
  const btnWinLevels = document.getElementById("btn-win-levels");
  const btnWinNext = document.getElementById("btn-win-next");
  const btnFailRetry = document.getElementById("btn-fail-retry");
  const btnFailLevels = document.getElementById("btn-fail-levels");
  const btnFailMenu = document.getElementById("btn-fail-menu");

  // State
  let currentLevelIdx = 0;
  let level = null;
  let mode = "aim"; // "aim" | "build"
  let selectedPitch = 0;
  let aimAngleDeg = -32;
  let aimPower = 0.68;
  let shots = 0;
  let remainingViaducts = 0;
  let viaducts = []; // {x1, y1, x2, y2}
  let balls = []; // active mallet orbs
  let waves = []; // expanding acoustic waves
  let particles = [];
  let sentries = [];
  let bellPulse = 0;
  let gameState = "title"; // "title" | "playing" | "win" | "fail"
  let levelStars = JSON.parse(localStorage.getItem("mt_stars") || "{}"); // id -> 1..3
  let settings = Object.assign(
    { volume: 0.8, showTrajectory: true, showWaves: true },
    JSON.parse(localStorage.getItem("mt_settings") || "{}")
  );
  let time = 0;

  // Pointer / Interaction
  let viewScale = 1;
  let viewOffsetX = 0;
  let viewOffsetY = 0;
  let draggingAim = false;
  let dragStartAnchor = null;
  let pointerWorld = { x: 0, y: 0 };
  const heldKeys = new Set();

  function resize() {
    const rect = canvas.parentElement.getBoundingClientRect();
    const dpr = Math.min(window.devicePixelRatio || 1, 2);
    canvas.width = Math.max(1, Math.floor(rect.width * dpr));
    canvas.height = Math.max(1, Math.floor(rect.height * dpr));
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);

    const sx = rect.width / WORLD_W;
    const sy = rect.height / WORLD_H;
    viewScale = Math.min(sx, sy);
    viewOffsetX = (rect.width - WORLD_W * viewScale) * 0.5;
    viewOffsetY = (rect.height - WORLD_H * viewScale) * 0.5;
  }

  function clientToWorld(clientX, clientY) {
    const rect = canvas.getBoundingClientRect();
    const x = (clientX - rect.left - viewOffsetX) / viewScale;
    const y = (clientY - rect.top - viewOffsetY) / viewScale;
    return { x, y };
  }

  function buildPitchRack() {
    pitchRack.innerHTML = "";
    PITCHES.forEach((p, idx) => {
      const btn = document.createElement("button");
      btn.className = "pitch-key" + (idx === selectedPitch ? " selected" : "");
      btn.style.background = `linear-gradient(180deg, ${p.color} 0%, ${shadeHex(p.color, -18)} 100%)`;
      btn.style.height = p.height + "px";
      btn.innerHTML = `<span class="pitch-note">${p.name}</span><span class="pitch-idx">${idx + 1}</span>`;
      btn.addEventListener("click", () => selectPitch(idx, true));
      pitchRack.appendChild(btn);
    });
  }

  function shadeHex(hex, percent) {
    const num = parseInt(hex.slice(1), 16);
    const r = Math.min(255, Math.max(0, (num >> 16) + percent));
    const g = Math.min(255, Math.max(0, ((num >> 8) & 0xff) + percent));
    const b = Math.min(255, Math.max(0, (num & 0xff) + percent));
    return `rgb(${r},${g},${b})`;
  }

  function selectPitch(idx, previewSound = false) {
    if (idx < 0 || idx >= PITCHES.length) return;
    selectedPitch = idx;
    const keys = pitchRack.querySelectorAll(".pitch-key");
    keys.forEach((k, i) => k.classList.toggle("selected", i === idx));
    if (previewSound) {
      sound.playMarimba(idx, 0.18, 1.0);
    }
  }

  function setMode(nextMode) {
    mode = nextMode;
    dragStartAnchor = null;
    btnModeAim.classList.toggle("active", mode === "aim");
    btnModeBuild.classList.toggle("active", mode === "build");
    canvas.style.cursor = mode === "build" ? "cell" : "crosshair";
  }

  function loadLevel(idx, keepTitle = false) {
    currentLevelIdx = idx;
    level = LEVELS[idx];
    aimAngleDeg = level.theodolite.defaultAngle;
    aimPower = level.theodolite.defaultPower;
    shots = 0;
    remainingViaducts = level.viaductBudget;
    viaducts = [];
    balls = [];
    waves = [];
    particles = [];
    bellPulse = 0;
    sentries = level.sentries.map((s) => ({
      ...s,
      alert: 0,
      pulse: 0,
    }));

    levelLabel.textContent = `${level.id}. ${level.name}`;
    hintBanner.textContent = level.hint;
    updateHUD();

    if (!keepTitle) {
      gameState = "playing";
      hideAllOverlays();
    }
  }

  function hideAllOverlays() {
    overlayTitle.classList.remove("visible");
    overlayLevels.classList.remove("visible");
    overlayHowto.classList.remove("visible");
    overlaySettings.classList.remove("visible");
    overlayPause.classList.remove("visible");
    overlayWin.classList.remove("visible");
    overlayFail.classList.remove("visible");
  }

  function togglePause() {
    if (gameState === "playing") {
      gameState = "paused";
      overlayPause.classList.add("visible");
    } else if (gameState === "paused") {
      gameState = "playing";
      overlayPause.classList.remove("visible");
    }
  }

  function updateHUD() {
    viaductBudgetEl.textContent = remainingViaducts;
    shotsCountEl.textContent = shots;
    angleReadoutEl.textContent = `${Math.round(-aimAngleDeg)}°`;

    const pInfo = PITCHES[selectedPitch];
    if (pitchReadoutEl && pInfo) {
      pitchReadoutEl.textContent = pInfo.name;
      pitchReadoutEl.style.color = pInfo.color;
    }

    if (alignReadoutEl && level) {
      const dx = level.bell.x - level.theodolite.x;
      const dy = level.bell.y - (level.theodolite.y - 16);
      const sightDeg = (Math.atan2(dy, dx) * 180) / Math.PI;
      const diff = Math.abs(aimAngleDeg - (sightDeg - 22));
      const pct = Math.max(0, Math.min(100, Math.round(100 - diff * 1.8)));
      alignReadoutEl.textContent = `${pct}%`;
      alignReadoutEl.style.color = pct >= 85 ? "#4ee6d4" : pct >= 55 ? "#f2cf8b" : "#9eb0c4";
    }

    if (progressReadoutEl) {
      const earned = Object.values(levelStars).reduce((a, b) => a + b, 0);
      progressReadoutEl.textContent = `${earned}/${LEVELS.length * 3}`;
    }

    if (alertBarFillEl) {
      const maxAlert = sentries.reduce((m, s) => Math.max(m, s.alert || 0), 0);
      alertBarFillEl.style.width = `${Math.round(maxAlert * 100)}%`;
    }
  }

  function renderLevelGrid() {
    levelGrid.innerHTML = "";
    LEVELS.forEach((lv, i) => {
      const unlocked = i === 0 || (levelStars[LEVELS[i - 1].id] || 0) > 0;
      const tile = document.createElement("button");
      tile.className =
        "level-tile" +
        (i === currentLevelIdx ? " current" : "") +
        (unlocked ? "" : " locked");
      const stars = levelStars[lv.id] || 0;
      const starStr = unlocked ? "★".repeat(stars) + "☆".repeat(3 - stars) : "LOCKED";
      tile.innerHTML = `
        <div class="level-num">SURVEY ${String(lv.id).padStart(2, "0")}</div>
        <div class="level-name">${lv.name}</div>
        <div class="level-stars">${starStr}</div>
      `;
      if (unlocked) {
        tile.addEventListener("click", () => {
          loadLevel(i);
        });
      }
      levelGrid.appendChild(tile);
    });
  }

  function fireMallet() {
    if (gameState !== "playing") return;
    const rad = (aimAngleDeg * Math.PI) / 180;
    const speed = 260 + aimPower * (MAX_SPEED - 260);
    const muzzleDist = 38;
    const sx = level.theodolite.x + Math.cos(rad) * muzzleDist;
    const sy = level.theodolite.y - 16 + Math.sin(rad) * muzzleDist;

    balls = [
      {
        x: sx,
        y: sy,
        vx: Math.cos(rad) * speed,
        vy: Math.sin(rad) * speed,
        pitch: selectedPitch,
        trail: [],
        alive: true,
        age: 0,
      },
    ];
    shots++;
    updateHUD();
    sound.playFire();
    spawnWave(sx, sy, 38, PITCHES[selectedPitch].color, 0.25);
  }

  function spawnWave(x, y, maxR, color, noisePower) {
    waves.push({ x, y, r: 8, maxR, color, alpha: 0.9 });
    // Alert sentries
    if (noisePower > 0.05) {
      sentries.forEach((s) => {
        const d = Math.hypot(s.x - x, s.y - y);
        if (d < s.hearingRadius + maxR * 0.45) {
          const proximity = 1 - Math.min(1, d / (s.hearingRadius + maxR * 0.5));
          const delta = noisePower * (0.38 + proximity * 0.78) * s.sensitivity;
          s.alert = Math.min(1, s.alert + delta);
          s.pulse = 1;
          if (s.alert >= 1 && gameState === "playing") {
            triggerFail();
          }
        }
      });
    }
  }

  function spawnParticles(x, y, color, count = 10) {
    for (let i = 0; i < count; i++) {
      const ang = Math.random() * Math.PI * 2;
      const spd = 40 + Math.random() * 140;
      particles.push({
        x,
        y,
        vx: Math.cos(ang) * spd,
        vy: Math.sin(ang) * spd - 40,
        life: 0.4 + Math.random() * 0.35,
        maxLife: 0.75,
        r: 2 + Math.random() * 2.5,
        color,
      });
    }
  }

  function triggerWin() {
    gameState = "win";
    sound.playVictory();
    const earned = shots <= level.parShots ? 3 : shots <= level.parShots + 1 ? 2 : 1;
    levelStars[level.id] = Math.max(levelStars[level.id] || 0, earned);
    localStorage.setItem("mt_stars", JSON.stringify(levelStars));
    const isFinal = currentLevelIdx === LEVELS.length - 1;
    const winBadge = document.getElementById("win-badge");
    if (winBadge) {
      winBadge.textContent = isFinal ? "GRAND VICTORY" : "RESONANCE ACHIEVED";
    }
    document.getElementById("win-level-name").textContent = isFinal
      ? "Amphitheater Mastered!"
      : `${level.id}. ${level.name}`;
    document.getElementById("win-stars").textContent = "★".repeat(earned) + "☆".repeat(3 - earned);
    document.getElementById("win-stats").textContent = isFinal
      ? `All ${LEVELS.length} surveys complete! Final shot count: ${shots} (Par: ${level.parShots}).`
      : `Completed in ${shots} mallet shot${shots === 1 ? "" : "s"} (Par: ${level.parShots}).`;
    btnWinNext.style.display = isFinal ? "none" : "inline-flex";
    overlayWin.classList.add("visible");
  }

  function triggerFail() {
    gameState = "fail";
    sound.playAlert();
    overlayFail.classList.add("visible");
  }

  function getDampRect(z) {
    if (!z.moving) {
      return { x: z.x, y: z.y, w: z.w, h: z.h, active: true };
    }
    const offset = Math.sin(time * (z.speed || 1.5) + (z.phase || 0)) * (z.amp || 36);
    const rx = z.axis === "x" ? z.x + offset : z.x;
    const ry = z.axis === "y" ? z.y + offset : z.y;
    // Off-beat rhythmic activation cycle
    const beat = Math.sin(time * 2.7 + (z.phase || 0));
    const active = beat > -0.35;
    return { x: rx, y: ry, w: z.w, h: z.h, active };
  }

  function getDampFactor(x, y) {
    let f = 1.0;
    for (const z of level.dampZones) {
      const r = getDampRect(z);
      if (r.active && x >= r.x && x <= r.x + r.w && y >= r.y && y <= r.y + r.h) {
        f = Math.min(f, z.dampFactor);
      }
    }
    return f;
  }

  function segmentIntersectsRect(x1, y1, x2, y2, r) {
    for (let i = 0; i <= 6; i++) {
      const t = i / 6;
      const px = x1 + (x2 - x1) * t;
      const py = y1 + (y2 - y1) * t;
      if (px >= r.x && px <= r.x + r.w && py >= r.y && py <= r.y + r.h) {
        return { x: px, y: py };
      }
    }
    return null;
  }

  function findNearestAnchor(p, maxDist = 28) {
    let best = null;
    let bestD = maxDist;
    for (const a of level.anchors) {
      const d = Math.hypot(a.x - p.x, a.y - p.y);
      if (d < bestD) {
        bestD = d;
        best = a;
      }
    }
    return best;
  }

  function resolveSegmentCollision(ball, x1, y1, x2, y2, restitution, surfaceType) {
    const dx = x2 - x1;
    const dy = y2 - y1;
    const lenSq = dx * dx + dy * dy;
    if (lenSq < 1) return false;
    let t = ((ball.x - x1) * dx + (ball.y - y1) * dy) / lenSq;
    t = Math.max(0, Math.min(1, t));
    const cx = x1 + t * dx;
    const cy = y1 + t * dy;
    const nx = ball.x - cx;
    const ny = ball.y - cy;
    const dist = Math.hypot(nx, ny);
    if (dist < BALL_R && dist > 0.0001) {
      const ux = nx / dist;
      const uy = ny / dist;
      ball.x = cx + ux * BALL_R;
      ball.y = cy + uy * BALL_R;

      const vn = ball.vx * ux + ball.vy * uy;
      if (vn < 0) {
        const bounce = surfaceType === "laser" ? Math.min(0.95, restitution + 0.08) : restitution;
        ball.vx -= (1 + bounce) * vn * ux;
        ball.vy -= (1 + bounce) * vn * uy;
        // subtle friction
        ball.vx *= 0.985;

        const impactSpeed = Math.abs(vn);
        if (impactSpeed > 70) {
          const damp = getDampFactor(ball.x, ball.y);
          const pInfo = PITCHES[ball.pitch];
          const vol = Math.min(0.32, (impactSpeed / 520) * 0.3);
          sound.playMarimba(ball.pitch, vol, damp);
          const waveR = (45 + impactSpeed * 0.16) * pInfo.noise * damp;
          const noise = Math.min(1.0, (impactSpeed / 420) * pInfo.noise * damp);
          spawnWave(cx, cy, waveR, pInfo.color, noise);
          spawnParticles(cx, cy, surfaceType === "laser" ? "#4ee6d4" : pInfo.color, 6);
        }
      }
      return true;
    }
    return false;
  }

  function updatePhysics(dt) {
    time += dt;
    bellPulse = Math.max(0, bellPulse - dt * 2.2);

    // Smooth continuous keyboard rotation & power adjustment (hold Shift for fine aim)
    if (gameState === "playing") {
      const fine = heldKeys.has("ShiftLeft") || heldKeys.has("ShiftRight") ? 0.42 : 1.0;
      const rotSpeed = 58 * fine; // deg/s
      const pwrSpeed = 0.55 * fine; // units/s
      let changed = false;
      if (heldKeys.has("ArrowLeft") || heldKeys.has("KeyQ")) {
        aimAngleDeg = Math.max(-86, aimAngleDeg - rotSpeed * dt);
        changed = true;
      }
      if (heldKeys.has("ArrowRight") || heldKeys.has("KeyE")) {
        aimAngleDeg = Math.min(20, aimAngleDeg + rotSpeed * dt);
        changed = true;
      }
      if (heldKeys.has("ArrowUp") || heldKeys.has("KeyW")) {
        aimPower = Math.min(1, aimPower + pwrSpeed * dt);
        changed = true;
      }
      if (heldKeys.has("ArrowDown") || heldKeys.has("KeyS")) {
        aimPower = Math.max(0.18, aimPower - pwrSpeed * dt);
        changed = true;
      }
      if (changed) updateHUD();
    }

    // Update waves
    for (let i = waves.length - 1; i >= 0; i--) {
      const w = waves[i];
      w.r += (w.maxR - w.r) * Math.min(1, dt * 7.5) + dt * 40;
      w.alpha -= dt * 1.45;
      if (w.alpha <= 0) waves.splice(i, 1);
    }

    // Update particles
    for (let i = particles.length - 1; i >= 0; i--) {
      const pt = particles[i];
      pt.x += pt.vx * dt;
      pt.y += pt.vy * dt;
      pt.vy += 260 * dt;
      pt.life -= dt;
      if (pt.life <= 0) particles.splice(i, 1);
    }

    // Cool down sentry alert slowly & update patrolling sentries
    sentries.forEach((s) => {
      s.pulse = Math.max(0, s.pulse - dt * 3);
      if (s.patrol) {
        if (s.baseX === undefined) {
          s.baseX = s.x;
          s.baseY = s.y;
        }
        const offset = Math.sin(time * (s.speed || 1.1) + (s.phase || 0)) * (s.amp || 75);
        s.x = s.axis === "x" ? s.baseX + offset : s.baseX;
        s.y = s.axis === "y" ? s.baseY + offset : s.baseY;
      }
      if (gameState === "playing") {
        s.alert = Math.max(0, s.alert - dt * 0.11);
      }
    });
    if (alertBarFillEl) {
      const maxAlert = sentries.reduce((m, s) => Math.max(m, s.alert || 0), 0);
      alertBarFillEl.style.width = `${Math.round(maxAlert * 100)}%`;
    }

    if (gameState !== "playing") return;

    const substeps = 4;
    const sdt = dt / substeps;

    for (const ball of balls) {
      if (!ball.alive) continue;
      ball.age += dt;
      const pInfo = PITCHES[ball.pitch];

      for (let s = 0; s < substeps; s++) {
        ball.vy += GRAVITY * sdt;
        ball.x += ball.vx * sdt;
        ball.y += ball.vy * sdt;

        // Slight acoustic air drag inside damp zones
        const damp = getDampFactor(ball.x, ball.y);
        if (damp < 1) {
          ball.vx *= 1 - 0.14 * sdt;
          ball.vy *= 1 - 0.14 * sdt;
        }

        // Platform collisions (AABB)
        for (const pl of level.platforms) {
          const cx = Math.max(pl.x, Math.min(ball.x, pl.x + pl.w));
          const cy = Math.max(pl.y, Math.min(ball.y, pl.y + pl.h));
          const nx = ball.x - cx;
          const ny = ball.y - cy;
          const dist = Math.hypot(nx, ny);
          if (dist < BALL_R && dist > 0.0001) {
            const ux = nx / dist;
            const uy = ny / dist;
            ball.x = cx + ux * BALL_R;
            ball.y = cy + uy * BALL_R;
            const vn = ball.vx * ux + ball.vy * uy;
            if (vn < 0) {
              ball.vx -= (1 + pInfo.bounce) * vn * ux;
              ball.vy -= (1 + pInfo.bounce) * vn * uy;
              ball.vx *= 0.985;
              const impactSpeed = Math.abs(vn);
              if (impactSpeed > 65) {
                const vol = Math.min(0.32, (impactSpeed / 520) * 0.3);
                sound.playMarimba(ball.pitch, vol, damp);
                const waveR = (50 + impactSpeed * 0.17) * pInfo.noise * damp;
                const noise = Math.min(1.0, (impactSpeed / 400) * pInfo.noise * damp);
                spawnWave(cx, cy, waveR, pInfo.color, noise);
                spawnParticles(cx, cy, pInfo.color, 7);
              }
            }
          }
        }

        // Laser viaduct segment collisions (with dampener interference check)
        for (const v of viaducts) {
          let interfered = false;
          for (const z of level.dampZones) {
            const r = getDampRect(z);
            if (r.active && segmentIntersectsRect(v.x1, v.y1, v.x2, v.y2, r)) {
              interfered = true;
              break;
            }
          }
          const bounceVal = interfered ? Math.max(0.45, pInfo.bounce - 0.18) : pInfo.bounce;
          if (resolveSegmentCollision(ball, v.x1, v.y1, v.x2, v.y2, bounceVal, "laser")) {
            v.glow = 1.0;
            if (interfered) {
              spawnParticles(ball.x, ball.y, "#f2cf8b", 6);
            }
          }
        }

        // Bell check
        const b = level.bell;
        const db = Math.hypot(ball.x - b.x, ball.y - b.y);
        if (db < b.r + BALL_R) {
          bellPulse = 1;
          if (b.requiredPitch === null || b.requiredPitch === ball.pitch) {
            spawnWave(b.x, b.y, 130, "#4ee6d4", 0);
            spawnParticles(b.x, b.y, "#f2cf8b", 22);
            triggerWin();
            ball.alive = false;
            break;
          } else {
            // Wrong pitch bounce
            const ux = (ball.x - b.x) / (db || 1);
            const uy = (ball.y - b.y) / (db || 1);
            ball.x = b.x + ux * (b.r + BALL_R);
            ball.y = b.y + uy * (b.r + BALL_R);
            ball.vx = ux * 240;
            ball.vy = uy * 240 - 80;
            sound.playBellWrongPitch();
            spawnWave(b.x, b.y, 70, "#f06d64", 0.3);
          }
        }
      }

      ball.trail.push({ x: ball.x, y: ball.y });
      if (ball.trail.length > 22) ball.trail.shift();

      if (ball.y > WORLD_H + 80 || ball.x < -80 || ball.x > WORLD_W + 80 || ball.age > 12) {
        ball.alive = false;
      }
    }
  }

  function draw() {
    const rect = canvas.parentElement.getBoundingClientRect();
    ctx.clearRect(0, 0, rect.width, rect.height);

    ctx.save();
    ctx.translate(viewOffsetX, viewOffsetY);
    ctx.scale(viewScale, viewScale);

    // Atmospheric percussion amphitheater backdrop
    const bgGrad = ctx.createRadialGradient(WORLD_W * 0.5, WORLD_H * 0.2, 40, WORLD_W * 0.5, WORLD_H * 0.5, WORLD_W * 0.72);
    bgGrad.addColorStop(0, "#1c2b3e");
    bgGrad.addColorStop(0.6, "#121b27");
    bgGrad.addColorStop(1, "#0b1119");
    ctx.fillStyle = bgGrad;
    ctx.fillRect(0, 0, WORLD_W, WORLD_H);

    // Distant amphitheater acoustic arches
    ctx.save();
    for (let i = 0; i < 3; i++) {
      const rx = 260 + i * 165;
      const ry = 210 + i * 115;
      ctx.beginPath();
      ctx.ellipse(WORLD_W * 0.5, WORLD_H + 40, rx, ry, 0, Math.PI, 0);
      ctx.strokeStyle = `rgba(217, 168, 92, ${0.09 - i * 0.02})`;
      ctx.lineWidth = 2;
      ctx.stroke();
    }

    // Silhouette organ / marimba resonator pipes in the far back
    ctx.fillStyle = "rgba(10, 16, 24, 0.55)";
    for (let x = 35; x < WORLD_W; x += 58) {
      const h = 110 + Math.sin(x * 0.015) * 45 + ((x * 7) % 28);
      ctx.fillRect(x, 0, 20, h);
      ctx.fillStyle = "rgba(217, 168, 92, 0.07)";
      ctx.fillRect(x, h - 4, 20, 4);
      ctx.fillStyle = "rgba(10, 16, 24, 0.55)";
    }
    ctx.restore();

    // Subtle blueprint survey grid
    ctx.strokeStyle = "rgba(217, 168, 92, 0.055)";
    ctx.lineWidth = 1;
    for (let x = 0; x <= WORLD_W; x += 40) {
      ctx.beginPath();
      ctx.moveTo(x, 0);
      ctx.lineTo(x, WORLD_H);
      ctx.stroke();
    }
    for (let y = 0; y <= WORLD_H; y += 40) {
      ctx.beginPath();
      ctx.moveTo(0, y);
      ctx.lineTo(WORLD_W, y);
      ctx.stroke();
    }

    // Chasm abyss & rising acoustic mist along the bottom
    const chasmGrad = ctx.createLinearGradient(0, WORLD_H - 110, 0, WORLD_H);
    chasmGrad.addColorStop(0, "rgba(7, 11, 16, 0)");
    chasmGrad.addColorStop(0.55, "rgba(7, 11, 16, 0.55)");
    chasmGrad.addColorStop(1, "rgba(4, 7, 11, 0.92)");
    ctx.fillStyle = chasmGrad;
    ctx.fillRect(0, WORLD_H - 110, WORLD_W, 110);

    // Subtle drifting mist wisps in the chasm
    ctx.fillStyle = "rgba(78, 230, 212, 0.035)";
    for (let i = 0; i < 4; i++) {
      const mx = ((i * 310 + time * (12 + i * 3)) % (WORLD_W + 260)) - 130;
      const my = WORLD_H - 22 - (i % 2) * 16;
      ctx.beginPath();
      ctx.ellipse(mx, my, 120, 22, 0, 0, Math.PI * 2);
      ctx.fill();
    }

    // Floating golden ambient stage dust motes
    for (let i = 0; i < 16; i++) {
      const dx = (i * 73 + Math.sin(time * 0.4 + i) * 28) % WORLD_W;
      const dy = (WORLD_H - ((time * (6 + (i % 4) * 3) + i * 49) % WORLD_H));
      const a = 0.12 + 0.14 * Math.sin(time * 1.8 + i * 2.1);
      ctx.fillStyle = `rgba(242, 207, 139, ${a})`;
      ctx.beginPath();
      ctx.arc(dx, dy, 1.4 + (i % 2) * 0.7, 0, Math.PI * 2);
      ctx.fill();
    }

    // Fine border
    ctx.strokeStyle = "rgba(217, 168, 92, 0.25)";
    ctx.lineWidth = 2;
    ctx.strokeRect(1, 1, WORLD_W - 2, WORLD_H - 2);

    // Phase 5: Theodolite Sight-Angle Line to Resonance Bell
    if (level && gameState === "playing") {
      const tx0 = level.theodolite.x;
      const ty0 = level.theodolite.y - 16;
      const bx0 = level.bell.x;
      const by0 = level.bell.y;
      const sightAngle = Math.round((-Math.atan2(by0 - ty0, bx0 - tx0) * 180) / Math.PI);
      const sightDist = Math.round(Math.hypot(bx0 - tx0, by0 - ty0));

      ctx.save();
      ctx.strokeStyle = "rgba(242, 207, 139, 0.16)";
      ctx.setLineDash([4, 8]);
      ctx.lineWidth = 1.25;
      ctx.beginPath();
      ctx.moveTo(tx0, ty0);
      ctx.lineTo(bx0, by0);
      ctx.stroke();
      ctx.setLineDash([]);

      // Midpoint sight-angle calibration tag
      const mx = (tx0 + bx0) * 0.5;
      const my = (ty0 + by0) * 0.5 - 10;
      ctx.fillStyle = "rgba(242, 207, 139, 0.52)";
      ctx.font = "600 10px ui-monospace, monospace";
      ctx.textAlign = "center";
      ctx.fillText(`SIGHT ${sightAngle}° · ${sightDist}m`, mx, my);
      ctx.textAlign = "left";
      ctx.restore();
    }

    if (!level) {
      ctx.restore();
      return;
    }

    // Acoustic dampness zones (static & moving off-beat dampeners)
    for (const z of level.dampZones) {
      const r = getDampRect(z);
      const alphaScale = r.active ? 1.0 : 0.32;
      const grad = ctx.createLinearGradient(r.x, r.y, r.x, r.y + r.h);
      grad.addColorStop(0, `rgba(78, 154, 120, ${0.14 * alphaScale})`);
      grad.addColorStop(1, `rgba(78, 154, 120, ${0.32 * alphaScale})`);
      ctx.fillStyle = grad;
      ctx.fillRect(r.x, r.y, r.w, r.h);

      ctx.strokeStyle = r.active ? "rgba(110, 210, 165, 0.55)" : "rgba(110, 210, 165, 0.22)";
      ctx.setLineDash([6, 6]);
      ctx.lineWidth = r.active ? 1.8 : 1.2;
      ctx.strokeRect(r.x, r.y, r.w, r.h);
      ctx.setLineDash([]);

      ctx.fillStyle = r.active ? "rgba(155, 232, 196, 0.85)" : "rgba(155, 232, 196, 0.35)";
      ctx.font = "600 10px ui-monospace, monospace";
      const tag = z.moving ? (r.active ? "MOVING DAMP · ON" : "MOVING DAMP · OFF") : "DAMP ZONE";
      ctx.fillText(tag, r.x + 8, r.y + 15);

      // Laser interference check with constructed viaducts
      if (r.active) {
        for (const v of viaducts) {
          const hit = segmentIntersectsRect(v.x1, v.y1, v.x2, v.y2, r);
          if (hit) {
            ctx.save();
            ctx.beginPath();
            ctx.arc(hit.x, hit.y, 10 + Math.sin(time * 18) * 3, 0, Math.PI * 2);
            ctx.strokeStyle = "rgba(242, 207, 139, 0.85)";
            ctx.lineWidth = 1.5;
            ctx.stroke();
            ctx.fillStyle = "#f2cf8b";
            ctx.font = "700 9px ui-monospace, monospace";
            ctx.fillText("INTERFERENCE", hit.x + 12, hit.y - 6);
            ctx.restore();
          }
        }
      }
    }

    // Architectural Walkways & Chasm Support Columns
    for (const pl of level.platforms) {
      // Twin support pillars descending into the chasm for horizontal walkways
      if (pl.w >= 110 && pl.y + pl.h < WORLD_H) {
        const colW = 14;
        const leftCol = pl.x + 18;
        const rightCol = pl.x + pl.w - 18 - colW;
        [leftCol, rightCol].forEach((cx) => {
          const colGrad = ctx.createLinearGradient(cx, pl.y + pl.h, cx, WORLD_H);
          colGrad.addColorStop(0, "rgba(28, 39, 53, 0.92)");
          colGrad.addColorStop(1, "rgba(10, 15, 22, 0.2)");
          ctx.fillStyle = colGrad;
          ctx.fillRect(cx, pl.y + pl.h, colW, WORLD_H - (pl.y + pl.h));
          ctx.strokeStyle = "rgba(217, 168, 92, 0.16)";
          ctx.lineWidth = 1;
          ctx.strokeRect(cx, pl.y + pl.h, colW, WORLD_H - (pl.y + pl.h));
        });
      }

      const grad = ctx.createLinearGradient(pl.x, pl.y, pl.x, pl.y + pl.h);
      grad.addColorStop(0, "#354860");
      grad.addColorStop(0.5, "#263446");
      grad.addColorStop(1, "#18212e");
      ctx.fillStyle = grad;
      ctx.fillRect(pl.x, pl.y, pl.w, pl.h);

      // Subtle stone joint lines
      ctx.strokeStyle = "rgba(255, 255, 255, 0.05)";
      ctx.lineWidth = 1;
      for (let jx = pl.x + 48; jx < pl.x + pl.w - 10; jx += 48) {
        ctx.beginPath();
        ctx.moveTo(jx, pl.y + 4);
        ctx.lineTo(jx, pl.y + pl.h - 2);
        ctx.stroke();
      }

      ctx.strokeStyle = "rgba(217, 168, 92, 0.48)";
      ctx.lineWidth = 1.5;
      ctx.strokeRect(pl.x, pl.y, pl.w, pl.h);

      // Top brass rail trim
      ctx.fillStyle = "rgba(242, 207, 139, 0.62)";
      ctx.fillRect(pl.x, pl.y, pl.w, 3);

      // Corner brass rivets
      ctx.fillStyle = "rgba(242, 207, 139, 0.7)";
      [[pl.x + 7, pl.y + 9], [pl.x + pl.w - 7, pl.y + 9]].forEach(([rx, ry]) => {
        ctx.beginPath();
        ctx.arc(rx, ry, 2, 0, Math.PI * 2);
        ctx.fill();
      });
    }

    // Laser Viaduct anchors
    for (const a of level.anchors) {
      const glow = 0.5 + 0.3 * Math.sin(time * 4 + a.x);
      ctx.beginPath();
      ctx.arc(a.x, a.y, mode === "build" ? 10 : 7, 0, Math.PI * 2);
      ctx.fillStyle = `rgba(78, 230, 212, ${mode === "build" ? 0.35 + glow * 0.25 : 0.22})`;
      ctx.fill();
      ctx.strokeStyle = "#4ee6d4";
      ctx.lineWidth = 2;
      ctx.stroke();

      ctx.beginPath();
      ctx.arc(a.x, a.y, 3, 0, Math.PI * 2);
      ctx.fillStyle = "#eafffd";
      ctx.fill();
    }

    // Constructed Laser Viaducts with Emitter Caps
    for (const v of viaducts) {
      ctx.save();
      const glowAlpha = v.glow ? 0.28 + v.glow * 0.45 : 0.28;
      if (v.glow && v.glow > 0) v.glow = Math.max(0, v.glow - 0.04);

      ctx.strokeStyle = `rgba(78, 230, 212, ${glowAlpha})`;
      ctx.lineWidth = v.glow ? 12 + v.glow * 6 : 10;
      ctx.lineCap = "round";
      ctx.beginPath();
      ctx.moveTo(v.x1, v.y1);
      ctx.lineTo(v.x2, v.y2);
      ctx.stroke();

      ctx.strokeStyle = "#4ee6d4";
      ctx.lineWidth = 3;
      ctx.beginPath();
      ctx.moveTo(v.x1, v.y1);
      ctx.lineTo(v.x2, v.y2);
      ctx.stroke();

      // Core white laser filament
      ctx.strokeStyle = "rgba(234, 255, 253, 0.85)";
      ctx.lineWidth = 1;
      ctx.beginPath();
      ctx.moveTo(v.x1, v.y1);
      ctx.lineTo(v.x2, v.y2);
      ctx.stroke();

      // Animated traveling energy pulse along the laser viaduct
      const pulseT = (time * 0.65) % 1;
      const px = v.x1 + (v.x2 - v.x1) * pulseT;
      const py = v.y1 + (v.y2 - v.y1) * pulseT;
      ctx.fillStyle = "rgba(234, 255, 253, 0.95)";
      ctx.beginPath();
      ctx.arc(px, py, 3.2, 0, Math.PI * 2);
      ctx.fill();

      // Emitter caps
      [[v.x1, v.y1], [v.x2, v.y2]].forEach(([ex, ey]) => {
        ctx.fillStyle = "#eafffd";
        ctx.beginPath();
        ctx.arc(ex, ey, 4, 0, Math.PI * 2);
        ctx.fill();
      });
      ctx.restore();
    }

    // Straight Laser Projection & Alignment Detection Preview
    if (mode === "build" && dragStartAnchor) {
      const snap = findNearestAnchor(pointerWorld, 34);
      const aligned = Boolean(snap && snap !== dragStartAnchor && remainingViaducts > 0);
      const tx = snap ? snap.x : pointerWorld.x;
      const ty = snap ? snap.y : pointerWorld.y;
      const dx = tx - dragStartAnchor.x;
      const dy = ty - dragStartAnchor.y;
      const dist = Math.round(Math.hypot(dx, dy));
      const deg = Math.round((-Math.atan2(dy, dx) * 180) / Math.PI);

      ctx.save();
      ctx.strokeStyle = aligned ? "#4ee6d4" : "rgba(240, 109, 100, 0.78)";
      ctx.setLineDash(aligned ? [] : [8, 6]);
      ctx.lineWidth = aligned ? 3.5 : 2.5;
      ctx.beginPath();
      ctx.moveTo(dragStartAnchor.x, dragStartAnchor.y);
      ctx.lineTo(tx, ty);
      ctx.stroke();
      ctx.setLineDash([]);

      // Alignment readout tag
      const mx = (dragStartAnchor.x + tx) * 0.5;
      const my = (dragStartAnchor.y + ty) * 0.5 - 12;
      ctx.fillStyle = aligned ? "#4ee6d4" : "#f06d64";
      ctx.font = "700 10px ui-monospace, monospace";
      ctx.textAlign = "center";
      ctx.fillText(aligned ? `ALIGNED · ${dist}m · ${deg}°` : `UNALIGNED · ${dist}m`, mx, my);
      ctx.textAlign = "left";
      ctx.restore();
    }

    // Sentries
    for (const s of sentries) {
      // Hearing radius
      ctx.beginPath();
      ctx.arc(s.x, s.y, s.hearingRadius, 0, Math.PI * 2);
      ctx.fillStyle = `rgba(240, 109, 100, ${0.04 + s.alert * 0.14})`;
      ctx.fill();
      ctx.strokeStyle = `rgba(240, 109, 100, ${0.28 + s.alert * 0.5})`;
      ctx.setLineDash([5, 5]);
      ctx.lineWidth = 1.5;
      ctx.stroke();
      ctx.setLineDash([]);

      // Body
      const r = 18 + s.pulse * 4;
      ctx.beginPath();
      ctx.arc(s.x, s.y, r, 0, Math.PI * 2);
      ctx.fillStyle = "#261b24";
      ctx.fill();
      ctx.strokeStyle = s.alert > 0.5 ? "#ff6b61" : "#d9a85c";
      ctx.lineWidth = 2.5;
      ctx.stroke();

      // Alert ring arc
      if (s.alert > 0.01) {
        ctx.beginPath();
        ctx.arc(s.x, s.y, r + 6, -Math.PI / 2, -Math.PI / 2 + Math.PI * 2 * s.alert);
        ctx.strokeStyle = "#f06d64";
        ctx.lineWidth = 3.5;
        ctx.stroke();
      }

      // Ear / Eye symbol
      ctx.fillStyle = s.alert > 0.4 ? "#ff8278" : "#f2cf8b";
      ctx.beginPath();
      ctx.arc(s.x, s.y, 5, 0, Math.PI * 2);
      ctx.fill();

      // Rotating listening sweep tick
      const sweepAng = time * (1.8 + s.alert * 4.5);
      ctx.beginPath();
      ctx.arc(s.x, s.y, s.hearingRadius, sweepAng, sweepAng + 0.38);
      ctx.strokeStyle = `rgba(240, 109, 100, ${0.42 + s.alert * 0.45})`;
      ctx.lineWidth = 2.5;
      ctx.stroke();

      // Status readout tag
      ctx.fillStyle = s.alert > 0.5 ? "#ff8278" : "rgba(242, 207, 139, 0.75)";
      ctx.font = "700 9px ui-monospace, monospace";
      ctx.textAlign = "center";
      ctx.fillText(s.alert > 0.5 ? "ALERTING!" : s.alert > 0.08 ? "HEARING..." : "SENTRY", s.x, s.y - r - 9);
      ctx.textAlign = "left";
    }

    // Resonance Bell (Target) with Mallet-Pitch Synchronization indicator
    const b = level.bell;
    const pitchSynced = b.requiredPitch === null || b.requiredPitch === selectedPitch;
    const bellColor = b.requiredPitch !== null ? PITCHES[b.requiredPitch].color : "#f2cf8b";
    const br = b.r + bellPulse * 8;

    // Sync halo
    ctx.beginPath();
    ctx.arc(b.x, b.y, br + 12 + (pitchSynced ? Math.sin(time * 5) * 3 : 0), 0, Math.PI * 2);
    ctx.fillStyle = pitchSynced ? "rgba(78, 230, 212, 0.12)" : "rgba(240, 109, 100, 0.08)";
    ctx.fill();

    // Sync status ring
    if (b.requiredPitch !== null) {
      ctx.beginPath();
      ctx.arc(b.x, b.y, br + 10, 0, Math.PI * 2);
      ctx.strokeStyle = pitchSynced ? "#4ee6d4" : "rgba(240, 109, 100, 0.55)";
      ctx.setLineDash(pitchSynced ? [] : [4, 4]);
      ctx.lineWidth = 2;
      ctx.stroke();
      ctx.setLineDash([]);

      ctx.fillStyle = pitchSynced ? "#4ee6d4" : "#f06d64";
      ctx.font = "700 9px ui-monospace, monospace";
      ctx.textAlign = "center";
      ctx.fillText(pitchSynced ? "SYNCED" : "TUNE " + PITCHES[b.requiredPitch].name, b.x, b.y - br - 16);
    }

    ctx.beginPath();
    ctx.arc(b.x, b.y, br, 0, Math.PI * 2);
    ctx.fillStyle = "#1c2838";
    ctx.fill();
    ctx.strokeStyle = bellColor;
    ctx.lineWidth = 4;
    ctx.stroke();

    ctx.fillStyle = bellColor;
    ctx.font = "700 13px ui-monospace, monospace";
    ctx.textAlign = "center";
    ctx.textBaseline = "middle";
    ctx.fillText(b.requiredPitch !== null ? PITCHES[b.requiredPitch].name : "ANY", b.x, b.y);
    ctx.textAlign = "left";
    ctx.textBaseline = "alphabetic";

    // Trajectory Preview (when aiming)
    if (gameState === "playing" && mode === "aim" && settings.showTrajectory) {
      const rad = (aimAngleDeg * Math.PI) / 180;
      const speed = 260 + aimPower * (MAX_SPEED - 260);
      let px = level.theodolite.x + Math.cos(rad) * 38;
      let py = level.theodolite.y - 16 + Math.sin(rad) * 38;
      let pvx = Math.cos(rad) * speed;
      let pvy = Math.sin(rad) * speed;
      ctx.fillStyle = PITCHES[selectedPitch].color;
      for (let i = 0; i < 26; i++) {
        const dt = 0.048;
        pvy += GRAVITY * dt;
        px += pvx * dt;
        py += pvy * dt;
        ctx.globalAlpha = Math.max(0.08, 0.78 - i * 0.028);
        ctx.beginPath();
        ctx.arc(px, py, 3, 0, Math.PI * 2);
        ctx.fill();
      }
      ctx.globalAlpha = 1;
    }

    // Theodolite Node (Brass Surveyor Instrument + Protractor Arc)
    const tx = level.theodolite.x;
    const ty = level.theodolite.y;

    // Soft brass node halo
    const nodeGlow = ctx.createRadialGradient(tx, ty - 16, 8, tx, ty - 16, 62);
    nodeGlow.addColorStop(0, "rgba(217, 168, 92, 0.20)");
    nodeGlow.addColorStop(1, "rgba(217, 168, 92, 0)");
    ctx.fillStyle = nodeGlow;
    ctx.beginPath();
    ctx.arc(tx, ty - 16, 62, 0, Math.PI * 2);
    ctx.fill();

    // Engraved protractor arc
    ctx.save();
    ctx.translate(tx, ty - 16);
    ctx.beginPath();
    ctx.arc(0, 0, 50, -Math.PI * 0.5, Math.PI * 0.14);
    ctx.strokeStyle = "rgba(242, 207, 139, 0.35)";
    ctx.lineWidth = 1.5;
    ctx.stroke();
    for (let deg = -90; deg <= 20; deg += 15) {
      const r = (deg * Math.PI) / 180;
      const inner = deg % 30 === 0 ? 43 : 46;
      ctx.beginPath();
      ctx.moveTo(Math.cos(r) * inner, Math.sin(r) * inner);
      ctx.lineTo(Math.cos(r) * 51, Math.sin(r) * 51);
      ctx.strokeStyle = deg % 30 === 0 ? "rgba(242, 207, 139, 0.65)" : "rgba(242, 207, 139, 0.3)";
      ctx.stroke();
    }
    ctx.restore();

    // Tripod legs
    ctx.strokeStyle = "#b88944";
    ctx.lineWidth = 4;
    ctx.beginPath();
    ctx.moveTo(tx, ty - 14);
    ctx.lineTo(tx - 18, ty + 28);
    ctx.moveTo(tx, ty - 14);
    ctx.lineTo(tx + 18, ty + 28);
    ctx.stroke();
    ctx.strokeStyle = "rgba(242, 207, 139, 0.5)";
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.moveTo(tx - 11, ty + 10);
    ctx.lineTo(tx + 11, ty + 10);
    ctx.stroke();

    // Barrel
    ctx.save();
    ctx.translate(tx, ty - 16);
    ctx.rotate((aimAngleDeg * Math.PI) / 180);
    ctx.fillStyle = "#d9a85c";
    ctx.fillRect(-10, -8, 46, 16);
    ctx.strokeStyle = "#f2cf8b";
    ctx.lineWidth = 1.5;
    ctx.strokeRect(-10, -8, 46, 16);
    // Sighting scope detail
    ctx.fillStyle = "#2b2114";
    ctx.fillRect(-2, -12, 22, 4);
    // Pitch-tuned muzzle ring
    ctx.fillStyle = PITCHES[selectedPitch].color;
    ctx.fillRect(30, -9, 6, 18);
    ctx.restore();

    // Hub
    ctx.beginPath();
    ctx.arc(tx, ty - 16, 12, 0, Math.PI * 2);
    ctx.fillStyle = "#261d12";
    ctx.fill();
    ctx.strokeStyle = "#f2cf8b";
    ctx.lineWidth = 2.5;
    ctx.stroke();
    ctx.beginPath();
    ctx.arc(tx, ty - 16, 3.5, 0, Math.PI * 2);
    ctx.fillStyle = PITCHES[selectedPitch].color;
    ctx.fill();

    // Acoustic waves
    if (settings.showWaves) {
      for (const w of waves) {
        ctx.beginPath();
        ctx.arc(w.x, w.y, w.r, 0, Math.PI * 2);
        ctx.strokeStyle = w.color;
        ctx.globalAlpha = Math.max(0, w.alpha);
        ctx.lineWidth = 2.5;
        ctx.stroke();
        ctx.globalAlpha = 1;
      }
    }

    // Active balls
    for (const ball of balls) {
      const col = PITCHES[ball.pitch].color;
      // Trail
      for (let i = 0; i < ball.trail.length; i++) {
        const pt = ball.trail[i];
        ctx.globalAlpha = (i / ball.trail.length) * 0.45;
        ctx.fillStyle = col;
        ctx.beginPath();
        ctx.arc(pt.x, pt.y, BALL_R * (0.35 + 0.5 * (i / ball.trail.length)), 0, Math.PI * 2);
        ctx.fill();
      }
      ctx.globalAlpha = 1;

      ctx.beginPath();
      ctx.arc(ball.x, ball.y, BALL_R, 0, Math.PI * 2);
      ctx.fillStyle = col;
      ctx.fill();
      ctx.strokeStyle = "#ffffff";
      ctx.lineWidth = 2;
      ctx.stroke();
    }

    // Particles
    for (const pt of particles) {
      ctx.globalAlpha = Math.max(0, pt.life / pt.maxLife);
      ctx.fillStyle = pt.color;
      ctx.beginPath();
      ctx.arc(pt.x, pt.y, pt.r, 0, Math.PI * 2);
      ctx.fill();
    }
    ctx.globalAlpha = 1;

    ctx.restore();
  }

  let lastTime = performance.now();
  function loop(now) {
    const dt = Math.min(0.033, (now - lastTime) / 1000);
    lastTime = now;
    updatePhysics(dt);
    draw();
    requestAnimationFrame(loop);
  }

  // Input listeners
  canvas.addEventListener("pointerdown", (e) => {
    if (gameState !== "playing") return;
    sound.ensureContext();
    const p = clientToWorld(e.clientX, e.clientY);
    pointerWorld = p;
    if (mode === "aim") {
      draggingAim = true;
      updateAimFromPointer(p);
    } else if (mode === "build") {
      const anchor = findNearestAnchor(p, 30);
      if (anchor && remainingViaducts > 0) {
        dragStartAnchor = anchor;
      }
    }
  });

  window.addEventListener("pointermove", (e) => {
    const p = clientToWorld(e.clientX, e.clientY);
    pointerWorld = p;
    if (draggingAim && mode === "aim" && gameState === "playing") {
      updateAimFromPointer(p);
    }
  });

  window.addEventListener("pointerup", () => {
    if (draggingAim) {
      draggingAim = false;
    }
    if (mode === "build" && dragStartAnchor) {
      const endAnchor = findNearestAnchor(pointerWorld, 30);
      if (endAnchor && endAnchor !== dragStartAnchor && remainingViaducts > 0) {
        viaducts.push({
          x1: dragStartAnchor.x,
          y1: dragStartAnchor.y,
          x2: endAnchor.x,
          y2: endAnchor.y,
        });
        remainingViaducts--;
        updateHUD();
        sound.playViaductBuild();
      }
      dragStartAnchor = null;
    }
  });

  function updateAimFromPointer(p) {
    const dx = p.x - level.theodolite.x;
    const dy = p.y - (level.theodolite.y - 16);
    const angle = (Math.atan2(dy, dx) * 180) / Math.PI;
    aimAngleDeg = Math.max(-86, Math.min(20, angle));
    const dist = Math.hypot(dx, dy);
    aimPower = Math.max(0.18, Math.min(1, dist / 280));
    updateHUD();
  }

  canvas.addEventListener("wheel", (e) => {
    if (gameState !== "playing") return;
    e.preventDefault();
    const dir = Math.sign(e.deltaY);
    if (e.shiftKey) {
      aimPower = Math.max(0.18, Math.min(1, aimPower - dir * 0.04));
    } else {
      aimAngleDeg = Math.max(-86, Math.min(20, aimAngleDeg + dir * 2.5));
    }
    updateHUD();
  }, { passive: false });

  canvas.addEventListener("contextmenu", (e) => {
    e.preventDefault();
    if (gameState === "playing" && viaducts.length > 0) {
      viaducts.pop();
      remainingViaducts++;
      updateHUD();
    }
  });

  window.addEventListener("keydown", (e) => {
    heldKeys.add(e.code);
    if (["ArrowLeft", "ArrowRight", "ArrowUp", "ArrowDown"].includes(e.code)) {
      e.preventDefault();
    }
    if (e.key >= "1" && e.key <= "6") {
      selectPitch(parseInt(e.key, 10) - 1, true);
    } else if (e.key === "[" || e.key === ",") {
      selectPitch(selectedPitch - 1, true);
    } else if (e.key === "]" || e.key === ".") {
      selectPitch(selectedPitch + 1, true);
    } else if (e.code === "Space" || e.code === "Enter") {
      if (gameState === "playing") {
        e.preventDefault();
        fireMallet();
      }
    } else if (e.key.toLowerCase() === "a") {
      setMode("aim");
    } else if (e.key.toLowerCase() === "b") {
      setMode("build");
    } else if (e.key.toLowerCase() === "z") {
      if (gameState === "playing" && viaducts.length > 0) {
        viaducts.pop();
        remainingViaducts++;
        updateHUD();
      }
    } else if (e.key.toLowerCase() === "c") {
      // Theodolite Calibration: align sight angle toward Resonance Bell & sync pitch if locked
      if (gameState === "playing" && level) {
        const dx = level.bell.x - level.theodolite.x;
        const dy = level.bell.y - (level.theodolite.y - 16);
        const directAngle = (Math.atan2(dy, dx) * 180) / Math.PI;
        aimAngleDeg = Math.max(-86, Math.min(20, directAngle - 22));
        if (level.bell.requiredPitch !== null) {
          selectPitch(level.bell.requiredPitch, true);
        }
        updateHUD();
      }
    } else if (e.key.toLowerCase() === "p" || e.code === "Escape") {
      togglePause();
    } else if (e.key.toLowerCase() === "r") {
      if (gameState !== "title") loadLevel(currentLevelIdx);
    } else if (e.key.toLowerCase() === "m") {
      const muted = sound.toggleMute();
      btnMute.textContent = muted ? "Muted" : "Audio On";
    }
  });

  window.addEventListener("keyup", (e) => {
    heldKeys.delete(e.code);
  });

  window.addEventListener("blur", () => {
    heldKeys.clear();
  });

  // UI Buttons
  btnStart.addEventListener("click", () => {
    sound.ensureContext();
    loadLevel(currentLevelIdx);
  });

  btnMenu.addEventListener("click", () => {
    hideAllOverlays();
    gameState = "title";
    overlayTitle.classList.add("visible");
  });

  btnMenuLevels.addEventListener("click", () => {
    renderLevelGrid();
    overlayLevels.classList.add("visible");
  });

  btnMenuHowto.addEventListener("click", () => {
    overlayHowto.classList.add("visible");
  });

  btnCloseHowto.addEventListener("click", () => {
    overlayHowto.classList.remove("visible");
  });

  btnMenuSettings.addEventListener("click", () => {
    settingVolume.value = Math.round(settings.volume * 100);
    settingAudio.checked = !sound.muted;
    settingTrajectory.checked = settings.showTrajectory;
    settingWaves.checked = settings.showWaves;
    overlaySettings.classList.add("visible");
  });

  btnCloseSettings.addEventListener("click", () => {
    overlaySettings.classList.remove("visible");
  });

  settingVolume.addEventListener("input", () => {
    settings.volume = parseInt(settingVolume.value, 10) / 100;
    localStorage.setItem("mt_settings", JSON.stringify(settings));
  });

  settingAudio.addEventListener("change", () => {
    sound.muted = !settingAudio.checked;
    btnMute.textContent = sound.muted ? "Muted" : "Audio On";
  });

  settingTrajectory.addEventListener("change", () => {
    settings.showTrajectory = settingTrajectory.checked;
    localStorage.setItem("mt_settings", JSON.stringify(settings));
  });

  settingWaves.addEventListener("change", () => {
    settings.showWaves = settingWaves.checked;
    localStorage.setItem("mt_settings", JSON.stringify(settings));
  });

  btnResetProgress.addEventListener("click", () => {
    levelStars = {};
    localStorage.removeItem("mt_stars");
    renderLevelGrid();
  });

  btnLevels.addEventListener("click", () => {
    renderLevelGrid();
    overlayLevels.classList.add("visible");
  });

  btnCloseLevels.addEventListener("click", () => {
    overlayLevels.classList.remove("visible");
  });

  btnReset.addEventListener("click", () => loadLevel(currentLevelIdx));
  btnPause.addEventListener("click", togglePause);
  btnPauseResume.addEventListener("click", togglePause);
  btnPauseRestart.addEventListener("click", () => loadLevel(currentLevelIdx));
  btnPauseSettings.addEventListener("click", () => {
    settingVolume.value = Math.round(settings.volume * 100);
    settingAudio.checked = !sound.muted;
    settingTrajectory.checked = settings.showTrajectory;
    settingWaves.checked = settings.showWaves;
    overlaySettings.classList.add("visible");
  });
  btnPauseMenu.addEventListener("click", () => {
    hideAllOverlays();
    gameState = "title";
    overlayTitle.classList.add("visible");
  });

  btnMute.addEventListener("click", () => {
    const muted = sound.toggleMute();
    btnMute.textContent = muted ? "Muted" : "Audio On";
  });

  btnModeAim.addEventListener("click", () => setMode("aim"));
  btnModeBuild.addEventListener("click", () => setMode("build"));
  btnClearViaducts.addEventListener("click", () => {
    viaducts = [];
    remainingViaducts = level.viaductBudget;
    updateHUD();
  });

  btnFire.addEventListener("click", () => {
    sound.ensureContext();
    fireMallet();
  });

  btnWinRetry.addEventListener("click", () => loadLevel(currentLevelIdx));
  btnWinLevels.addEventListener("click", () => {
    hideAllOverlays();
    renderLevelGrid();
    overlayLevels.classList.add("visible");
  });
  btnWinNext.addEventListener("click", () => {
    if (currentLevelIdx < LEVELS.length - 1) {
      loadLevel(currentLevelIdx + 1);
    }
  });
  btnFailRetry.addEventListener("click", () => loadLevel(currentLevelIdx));
  btnFailLevels.addEventListener("click", () => {
    hideAllOverlays();
    renderLevelGrid();
    overlayLevels.classList.add("visible");
  });
  btnFailMenu.addEventListener("click", () => {
    hideAllOverlays();
    gameState = "title";
    overlayTitle.classList.add("visible");
  });

  window.addEventListener("resize", resize);

  // Boot
  buildPitchRack();
  resize();
  loadLevel(0, true);
  requestAnimationFrame(loop);
})();
