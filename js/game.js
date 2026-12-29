// Marimba Theodolite — Redesigned Acoustic Physics Puzzle Engine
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
  const scoreReadoutEl = document.getElementById("score-readout");
  const timerReadoutEl = document.getElementById("timer-readout");
  const viaductBudgetEl = document.getElementById("viaduct-budget");
  const shotsCountEl = document.getElementById("shots-count");
  const angleReadoutEl = document.getElementById("angle-readout");
  const pitchReadoutEl = document.getElementById("pitch-readout");
  const alignReadoutEl = document.getElementById("align-readout");
  const progressReadoutEl = document.getElementById("progress-readout");
  const alertBarFillEl = document.getElementById("alert-bar-fill");
  const hintBanner = document.getElementById("hint-banner");
  const pitchRack = document.getElementById("pitch-rack");

  // Objective panel DOM
  const objBody = document.getElementById("obj-body");
  const btnToggleObj = document.getElementById("btn-toggle-obj");
  const objPitchRow = document.getElementById("obj-pitch");
  const objPitchName = document.getElementById("obj-pitch-name");
  const objAlignRow = document.getElementById("obj-align");
  const objDampRow = document.getElementById("obj-damp");
  const objDampReadout = document.getElementById("obj-damp-readout");
  const objBellRow = document.getElementById("obj-bell");

  // Overlays
  const overlayTitle = document.getElementById("overlay-title");
  const overlayLevels = document.getElementById("overlay-levels");
  const overlayHowto = document.getElementById("overlay-howto");
  const overlaySettings = document.getElementById("overlay-settings");
  const overlayPause = document.getElementById("overlay-pause");
  const overlayWin = document.getElementById("overlay-win");
  const overlayFail = document.getElementById("overlay-fail");
  const levelGrid = document.getElementById("level-grid");

  // Buttons
  const btnStart = document.getElementById("btn-start");
  const btnMenu = document.getElementById("btn-menu");
  const btnMenuLevels = document.getElementById("btn-menu-levels");
  const btnMenuHowto = document.getElementById("btn-menu-howto");
  const btnMenuSettings = document.getElementById("btn-menu-settings");
  const btnHudSettings = document.getElementById("btn-hud-settings");
  const btnCloseHowto = document.getElementById("btn-close-howto");
  const btnCloseSettings = document.getElementById("btn-close-settings");
  const btnLevels = document.getElementById("btn-levels");
  const btnCloseLevels = document.getElementById("btn-close-levels");
  const settingVolume = document.getElementById("setting-volume");
  const settingVolumeVal = document.getElementById("setting-volume-val");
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
  const btnNodeToggle = document.getElementById("btn-node-toggle");
  const activeNodeLabel = document.getElementById("active-node-label");
  const btnNodeBPitch = document.getElementById("btn-nodeb-pitch");
  const nodeBPitchLabel = document.getElementById("nodeb-pitch-label");
  const btnClearViaducts = document.getElementById("btn-clear-viaducts");
  const btnFire = document.getElementById("btn-fire");
  const btnWinRetry = document.getElementById("btn-win-retry");
  const btnWinLevels = document.getElementById("btn-win-levels");
  const btnWinNext = document.getElementById("btn-win-next");
  const btnFailRetry = document.getElementById("btn-fail-retry");
  const btnFailLevels = document.getElementById("btn-fail-levels");
  const btnFailMenu = document.getElementById("btn-fail-menu");
  const failReasonEl = document.getElementById("fail-reason");

  // State
  let currentLevelIdx = 0;
  let level = null;
  let mode = "aim"; // "aim" | "build"
  let selectedPitch = 0;
  let aimAngleDeg = -32;
  let aimPower = 0.68;
  let activeTheodolite = 0; // 0 = Node A, 1 = Node B
  let t2 = { x: 820, y: 400, angleDeg: -165, pitch: 0 };
  let twinBridgeActive = false;
  let wasTwinBridgeActive = false;
  let shots = 0;
  let elapsedSec = 0;
  let currentScore = 0;
  let dampBonusEarned = 0;
  let remainingViaducts = 0;
  let viaducts = []; // {x1, y1, x2, y2, glow}
  let dampZones = [];
  let balls = [];
  let waves = [];
  let particles = [];
  let sentries = [];
  let failTimer = 0;
  let failMessage = "";
  let captureSentry = null;
  let bellPulse = 0;
  let gameState = "title"; // "title" | "playing" | "paused" | "win" | "fail"
  let levelStars = JSON.parse(localStorage.getItem("mt_stars") || "{}");
  let bestScores = JSON.parse(localStorage.getItem("mt_scores") || "{}");
  let settings = Object.assign(
    { volume: 0.8, showTrajectory: false, showWaves: true },
    JSON.parse(localStorage.getItem("mt_settings") || "{}")
  );
  sound.setVolume(settings.volume);
  let time = 0;

  // Pointer / Viewport
  let viewScale = 1;
  let viewOffsetX = 0;
  let viewOffsetY = 0;
  let draggingAim = false;
  let dragStartAnchor = null;
  let pointerWorld = { x: 0, y: 0 };
  const heldKeys = new Set();

  function formatTime(sec) {
    const s = Math.max(0, Math.floor(sec));
    const m = Math.floor(s / 60);
    const r = s % 60;
    return `${String(m).padStart(2, "0")}:${String(r).padStart(2, "0")}`;
  }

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
    return {
      x: (clientX - rect.left - viewOffsetX) / viewScale,
      y: (clientY - rect.top - viewOffsetY) / viewScale,
    };
  }

  function shadeHex(hex, percent) {
    const num = parseInt(hex.slice(1), 16);
    const r = Math.min(255, Math.max(0, (num >> 16) + percent));
    const g = Math.min(255, Math.max(0, ((num >> 8) & 0xff) + percent));
    const b = Math.min(255, Math.max(0, (num & 0xff) + percent));
    return `rgb(${r},${g},${b})`;
  }

  function buildPitchRack() {
    pitchRack.innerHTML = "";
    PITCHES.forEach((p, idx) => {
      const btn = document.createElement("button");
      btn.className = "pitch-key" + (idx === selectedPitch ? " selected" : "");
      btn.style.background = `linear-gradient(180deg, ${p.color} 0%, ${shadeHex(p.color, -28)} 100%)`;
      btn.style.height = p.height + "px";
      btn.innerHTML = `<span class="pitch-note">${p.name}</span><span class="pitch-idx">${idx + 1}</span>`;
      btn.addEventListener("click", () => selectPitch(idx, true));
      pitchRack.appendChild(btn);
    });
  }

  function syncPitchRackHighlight() {
    const activePitch = activeTheodolite === 1 ? t2.pitch : selectedPitch;
    const keys = pitchRack.querySelectorAll(".pitch-key");
    keys.forEach((k, i) => k.classList.toggle("selected", i === activePitch));
  }

  function selectPitch(idx, previewSound = false) {
    if (idx < 0 || idx >= PITCHES.length) return;
    if (activeTheodolite === 1) {
      t2.pitch = idx;
    } else {
      selectedPitch = idx;
    }
    syncPitchRackHighlight();
    if (previewSound) {
      sound.playMarimba(idx, 0.18, 1.0);
    }
    updateHUD();
  }

  function setActiveTheodolite(nodeIdx) {
    activeTheodolite = nodeIdx === 1 ? 1 : 0;
    syncPitchRackHighlight();
    updateHUD();
  }

  function setMode(nextMode) {
    mode = nextMode;
    dragStartAnchor = null;
    btnModeAim.classList.toggle("active", mode === "aim");
    btnModeBuild.classList.toggle("active", mode === "build");
    canvas.style.cursor = mode === "build" ? "cell" : "crosshair";
  }

  function normDiff(a, b) {
    return Math.abs((((a - b) % 360) + 540) % 360 - 180);
  }

  function getLevelRequiredPitch(lv, idx) {
    return lv.bell.requiredPitch !== null ? lv.bell.requiredPitch : (idx * 2 + 1) % PITCHES.length;
  }

  function loadLevel(idx, keepTitle = false) {
    currentLevelIdx = idx;
    level = LEVELS[idx];
    aimAngleDeg = level.theodolite.defaultAngle;
    aimPower = level.theodolite.defaultPower;
    activeTheodolite = 0;

    const reqPitch = getLevelRequiredPitch(level, idx);
    // Keep runtime bell pitch copy without mutating original level catalog
    level = {
      ...level,
      bell: { ...level.bell, requiredPitch: reqPitch },
    };

    const bell = level.bell;
    t2 = level.theodolite2
      ? { ...level.theodolite2 }
      : {
          x: Math.max(260, bell.x - 105),
          y: Math.min(WORLD_H - 95, bell.y + 38),
          angleDeg:
            Math.round(
              (Math.atan2(
                level.theodolite.y - 16 - (bell.y + 22),
                level.theodolite.x - (bell.x - 105)
              ) *
                180) /
                Math.PI
            ) + (idx % 2 === 0 ? 22 : -24),
          pitch: idx >= 2 ? (reqPitch + 2) % PITCHES.length : reqPitch,
        };

    twinBridgeActive = false;
    wasTwinBridgeActive = false;
    failTimer = 0;
    failMessage = "";
    captureSentry = null;
    shots = 0;
    elapsedSec = 0;
    currentScore = 0;
    dampBonusEarned = 0;
    remainingViaducts = level.viaductBudget;
    viaducts = [];
    balls = [];
    waves = [];
    particles = [];
    bellPulse = 0;

    // Clone handcrafted damp zones directly from the level definition
    dampZones = level.dampZones.map((z) => ({ ...z }));

    // Clone handcrafted patrolling sentries directly so they actively guard the bridge lane
    sentries = level.sentries.map((s) => ({
      ...s,
      baseX: s.x,
      baseY: s.y,
      hearingRadius: s.hearingRadius || 92,
      sensitivity: s.sensitivity || 1.1,
      alert: 0,
      pulse: 0,
      caught: false,
    }));

    levelLabel.textContent = `${String(level.id).padStart(2, "0")}. ${level.name}`;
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

  function computeLiveScore() {
    if (!level) return 0;
    const parBonus = shots > 0 && shots <= level.parShots ? 450 : 150;
    const shotPenalty = Math.max(0, shots - level.parShots) * 120;
    const timeBonus = Math.max(0, Math.round(350 - elapsedSec * 4));
    const bridgeBonus = twinBridgeActive ? 150 : 0;
    const viaductBonus = remainingViaducts * 60;
    return Math.max(100, 600 + parBonus + timeBonus + bridgeBonus + viaductBonus + dampBonusEarned - shotPenalty);
  }

  function getDampState(z) {
    const baseStrength = Math.max(0.2, Math.min(0.92, 1 - (z.dampFactor || 0.25)));
    if (!z.moving) {
      return {
        x: z.x,
        y: z.y,
        w: z.w,
        h: z.h,
        strength: baseStrength,
        active: true,
        moving: false,
      };
    }
    const offset = Math.sin(time * (z.speed || 1.5) + (z.phase || 0)) * (z.amp || 36);
    const rx = z.axis === "x" ? z.x + offset : z.x;
    const ry = z.axis === "y" ? z.y + offset : z.y;
    // Smooth off-beat rhythmic strength envelope (0%..baseStrength)
    const raw = (Math.sin(time * 2.4 + (z.phase || 0)) + 1) * 0.5;
    const strength = raw < 0.28 ? 0 : Math.min(baseStrength, raw * baseStrength * 1.15);
    return {
      x: rx,
      y: ry,
      w: z.w,
      h: z.h,
      strength,
      active: strength >= 0.22,
      moving: true,
    };
  }

  function getDampFactor(x, y) {
    let f = 1.0;
    for (const z of dampZones) {
      const r = getDampState(z);
      if (r.active && x >= r.x && x <= r.x + r.w && y >= r.y && y <= r.y + r.h) {
        f = Math.min(f, 1 - r.strength);
      }
    }
    return f;
  }

  function getDampStrengthAt(x, y) {
    let s = 0;
    for (const z of dampZones) {
      const r = getDampState(z);
      if (r.active && x >= r.x && x <= r.x + r.w && y >= r.y && y <= r.y + r.h) {
        s = Math.max(s, r.strength);
      }
    }
    return s;
  }

  function segmentRectOverlap(x1, y1, x2, y2, r) {
    const steps = 16;
    let first = null;
    let last = null;
    for (let i = 0; i <= steps; i++) {
      const t = i / steps;
      const px = x1 + (x2 - x1) * t;
      const py = y1 + (y2 - y1) * t;
      if (px >= r.x && px <= r.x + r.w && py >= r.y && py <= r.y + r.h) {
        if (!first) first = { x: px, y: py, t };
        last = { x: px, y: py, t };
      }
    }
    if (!first) return null;
    return {
      x1: first.x,
      y1: first.y,
      x2: last.x,
      y2: last.y,
      mx: (first.x + last.x) * 0.5,
      my: (first.y + last.y) * 0.5,
    };
  }

  function updateHUD() {
    viaductBudgetEl.textContent = remainingViaducts;
    shotsCountEl.textContent = shots;
    if (scoreReadoutEl) scoreReadoutEl.textContent = String(computeLiveScore());
    if (timerReadoutEl) timerReadoutEl.textContent = formatTime(elapsedSec);

    angleReadoutEl.textContent =
      activeTheodolite === 1
        ? `B ${Math.round(((t2.angleDeg % 360) + 540) % 360 - 180)}°`
        : `A ${Math.round(-aimAngleDeg)}°`;

    const pInfo = PITCHES[activeTheodolite === 1 ? t2.pitch : selectedPitch];
    if (pitchReadoutEl && pInfo) {
      pitchReadoutEl.textContent = `${activeTheodolite === 1 ? "B " : "A "}${pInfo.name}`;
      pitchReadoutEl.style.color = pInfo.color;
    }
    syncPitchRackHighlight();

    if (activeNodeLabel) {
      activeNodeLabel.textContent = activeTheodolite === 1 ? "Node B" : "Node A";
    }
    if (btnNodeToggle) {
      btnNodeToggle.classList.toggle("node-b", activeTheodolite === 1);
    }
    if (nodeBPitchLabel && PITCHES[t2.pitch]) {
      nodeBPitchLabel.textContent = `B: ${PITCHES[t2.pitch].name}`;
      nodeBPitchLabel.style.color = PITCHES[t2.pitch].color;
    }

    if (alignReadoutEl && level) {
      const ax = level.theodolite.x;
      const ay = level.theodolite.y - 16;
      const bx = t2.x;
      const by = t2.y - 16;
      const dir =
        activeTheodolite === 1
          ? (Math.atan2(ay - by, ax - bx) * 180) / Math.PI
          : (Math.atan2(by - ay, bx - ax) * 180) / Math.PI;
      const cur = activeTheodolite === 1 ? t2.angleDeg : aimAngleDeg;
      const diff = normDiff(cur, dir);
      const pct = Math.max(0, Math.min(100, Math.round(100 - diff * 2.2)));
      alignReadoutEl.textContent = `${activeTheodolite === 1 ? "B" : "A"} ${pct}%`;
      alignReadoutEl.style.color = pct >= 85 ? "#52e3d7" : pct >= 55 ? "#f8da95" : "#93a7be";
    }

    if (progressReadoutEl) {
      const earned = LEVELS.reduce((sum, lv) => sum + (levelStars[lv.id] || 0), 0);
      progressReadoutEl.textContent = `${earned}/${LEVELS.length * 3}`;
    }

    if (alertBarFillEl) {
      const maxAlert = sentries.reduce((m, s) => Math.max(m, s.alert || 0), 0);
      alertBarFillEl.style.width = `${Math.round(maxAlert * 100)}%`;
    }

    // Update live Objective Panel
    if (level && objPitchRow) {
      const req = level.bell.requiredPitch;
      const reqName = PITCHES[req] ? PITCHES[req].name : "ANY";
      if (objPitchName) {
        objPitchName.textContent = reqName;
        objPitchName.style.color = PITCHES[req] ? PITCHES[req].color : "#f8da95";
      }
      const pitchesOk = selectedPitch === req && t2.pitch === req;
      objPitchRow.classList.toggle("done", pitchesOk);
      objPitchRow.querySelector(".obj-check").textContent = pitchesOk ? "●" : "○";

      objAlignRow.classList.toggle("done", twinBridgeActive);
      objAlignRow.classList.toggle("active", !twinBridgeActive && pitchesOk);
      objAlignRow.querySelector(".obj-check").textContent = twinBridgeActive ? "●" : "○";

      const maxDamp = dampZones.reduce((m, z) => Math.max(m, getDampState(z).strength), 0);
      const pctDamp = Math.round(maxDamp * 100);
      if (objDampReadout) {
        objDampReadout.textContent = `${pctDamp}%`;
        objDampReadout.style.color = pctDamp >= 25 ? "#4be89e" : "#93a7be";
      }
      objDampRow.classList.toggle("done", pctDamp >= 25);
      objDampRow.querySelector(".obj-check").textContent = pctDamp >= 25 ? "●" : "○";

      const won = gameState === "win";
      objBellRow.classList.toggle("done", won);
      objBellRow.querySelector(".obj-check").textContent = won ? "●" : "○";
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
      const best = bestScores[lv.id] || 0;
      const reqP = PITCHES[getLevelRequiredPitch(lv, i)];
      const starStr = unlocked ? "★".repeat(stars) + "☆".repeat(3 - stars) : "LOCKED";
      tile.innerHTML = `
        <div class="level-top-row">
          <span class="level-num">SURVEY ${String(lv.id).padStart(2, "0")}</span>
          <span class="level-pitch-chip" style="color:${reqP.color}">♫ ${reqP.name}</span>
        </div>
        <div class="level-name">${lv.name}</div>
        <div class="level-meta">
          <span class="level-stars">${starStr}</span>
          <span class="level-best">${best > 0 ? best + " PTS" : ""}</span>
        </div>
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
    if (gameState !== "playing" || failTimer > 0) return;
    const rad = (aimAngleDeg * Math.PI) / 180;
    const speed = 260 + aimPower * (MAX_SPEED - 260);
    const muzzleDist = 38;
    const sx = level.theodolite.x + Math.cos(rad) * muzzleDist;
    const sy = level.theodolite.y - 16 + Math.sin(rad) * muzzleDist;

    balls = [
      {
        x: sx,
        y: sy,
        vx: twinBridgeActive ? (t2.x - sx) * 1.4 : Math.cos(rad) * speed,
        vy: twinBridgeActive ? (t2.y - 16 - sy) * 1.4 : Math.sin(rad) * speed,
        pitch: selectedPitch,
        trail: [],
        alive: true,
        age: 0,
        onTwinBridge: twinBridgeActive,
        bridgeT: 0,
        frozen: false,
        frozenBy: null,
        damped: false,
      },
    ];
    shots++;
    updateHUD();
    sound.playFire();
    const isDetuned = level.bell.requiredPitch !== null && selectedPitch !== level.bell.requiredPitch;
    if (isDetuned) {
      sound.playBellWrongPitch();
      spawnWave(sx, sy, 145, "#ff6b6b", 0.58);
      spawnParticles(sx, sy, "#ff6b6b", 16);
    } else {
      spawnWave(sx, sy, 38, PITCHES[selectedPitch].color, 0.25);
    }
  }

  function freezeBallBySentry(ball, sentry, reason = "SENTRY BLOCKED") {
    if (failTimer > 0 && ball.frozen) return;
    balls.forEach((b) => {
      b.vx = 0;
      b.vy = 0;
      b.onTwinBridge = false;
      b.frozen = true;
      b.frozenBy = sentry;
      b.freezeReason = reason;
    });
    sentry.alert = 1;
    sentry.pulse = 1;
    sentry.caught = true;
    captureSentry = sentry;
    failMessage =
      reason === "HEARD THROUGH DAMP"
        ? "A sentry heard your mallet reverberating even through the dampener field. Time your pass when the patrol moves away."
        : "A sound-sensitive sentry intercepted your mallet orb and froze it in place. Match the target pitch and slip through active green dampener fields.";
    if (failTimer === 0) {
      failTimer = 0.72;
      sound.playAlert();
      spawnParticles(ball.x, ball.y, "#ff6b6b", 20);
      waves.push({ x: sentry.x, y: sentry.y, r: 10, maxR: sentry.hearingRadius + 24, color: "#ff6b6b", alpha: 0.95 });
    }
    updateHUD();
  }

  function spawnWave(x, y, maxR, color, noisePower) {
    waves.push({ x, y, r: 8, maxR, color, alpha: 0.92 });
    if (noisePower > 0.05) {
      sentries.forEach((s) => {
        const d = Math.hypot(s.x - x, s.y - y);
        if (d < s.hearingRadius + maxR * 0.45) {
          const proximity = 1 - Math.min(1, d / (s.hearingRadius + maxR * 0.5));
          const delta = noisePower * (0.38 + proximity * 0.78) * s.sensitivity;
          s.alert = Math.min(1, s.alert + delta);
          s.pulse = 1;
          if (s.alert >= 1 && gameState === "playing") {
            if (balls.length > 0 && balls[0].alive) {
              freezeBallBySentry(balls[0], s, "ALERTED — STOPPED");
            } else {
              triggerFail();
            }
          }
        }
      });
    }
  }

  function spawnParticles(x, y, color, count = 10) {
    for (let i = 0; i < count; i++) {
      const ang = Math.random() * Math.PI * 2;
      const spd = 40 + Math.random() * 145;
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
    currentScore = computeLiveScore();
    levelStars[level.id] = Math.max(levelStars[level.id] || 0, earned);
    bestScores[level.id] = Math.max(bestScores[level.id] || 0, currentScore);
    localStorage.setItem("mt_stars", JSON.stringify(levelStars));
    localStorage.setItem("mt_scores", JSON.stringify(bestScores));

    const isFinal = currentLevelIdx === LEVELS.length - 1;
    const winBadge = document.getElementById("win-badge");
    if (winBadge) winBadge.textContent = isFinal ? "GRAND VICTORY" : "RESONANCE ACHIEVED";
    document.getElementById("win-level-name").textContent = isFinal
      ? "Amphitheater Mastered!"
      : `${String(level.id).padStart(2, "0")}. ${level.name}`;
    document.getElementById("win-stars").textContent = "★".repeat(earned) + "☆".repeat(3 - earned);
    document.getElementById("win-score").textContent = String(currentScore);
    document.getElementById("win-time").textContent = formatTime(elapsedSec);
    document.getElementById("win-shots").textContent = String(shots);
    document.getElementById("win-stats").textContent = isFinal
      ? `All ${LEVELS.length} surveys complete! Best score: ${bestScores[level.id]} pts.`
      : `Par: ${level.parShots} shot${level.parShots === 1 ? "" : "s"} · Best score: ${bestScores[level.id]} pts.`;
    btnWinNext.style.display = isFinal ? "none" : "inline-flex";
    overlayWin.classList.add("visible");
    updateHUD();
  }

  function triggerFail() {
    gameState = "fail";
    sound.playAlert();
    if (failReasonEl && failMessage) {
      failReasonEl.textContent = failMessage;
    }
    overlayFail.classList.add("visible");
  }

  function findNearestAnchor(p, maxDist = 30) {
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

  function resolveSegmentCollision(ball, x1, y1, x2, y2, restitution, surfaceType, dampStrength) {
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
        const bounce = surfaceType === "laser" ? Math.min(0.95, restitution + 0.06) : restitution;
        ball.vx -= (1 + bounce) * vn * ux;
        ball.vy -= (1 + bounce) * vn * uy;
        ball.vx *= 0.985;

        const impactSpeed = Math.abs(vn);
        if (impactSpeed > 68) {
          const damp = Math.max(0.18, 1 - dampStrength);
          const pInfo = PITCHES[ball.pitch];
          const vol = Math.min(0.32, (impactSpeed / 520) * 0.3);
          sound.playMarimba(ball.pitch, vol, damp);
          const waveR = (48 + impactSpeed * 0.16) * pInfo.noise * damp;
          const noise = Math.min(1.0, (impactSpeed / 410) * pInfo.noise * damp);
          spawnWave(cx, cy, waveR, dampStrength > 0.2 ? "#4be89e" : pInfo.color, noise);
          spawnParticles(cx, cy, surfaceType === "laser" ? (dampStrength > 0.2 ? "#f8da95" : "#52e3d7") : pInfo.color, 7);
        }
      }
      return true;
    }
    return false;
  }

  function updatePhysics(dt) {
    time += dt;
    bellPulse = Math.max(0, bellPulse - dt * 2.2);

    if (gameState === "playing" && failTimer === 0) {
      elapsedSec += dt;
    }

    // Continuous smooth keyboard rotation & power adjustment (Shift for fine aim)
    if (gameState === "playing" && failTimer === 0) {
      const fine = heldKeys.has("ShiftLeft") || heldKeys.has("ShiftRight") ? 0.42 : 1.0;
      const rotSpeed = 58 * fine;
      const pwrSpeed = 0.55 * fine;
      let changed = false;
      if (heldKeys.has("ArrowLeft") || heldKeys.has("KeyQ")) {
        if (activeTheodolite === 0) aimAngleDeg = Math.max(-86, aimAngleDeg - rotSpeed * dt);
        else t2.angleDeg -= rotSpeed * dt;
        changed = true;
      }
      if (heldKeys.has("ArrowRight") || heldKeys.has("KeyE")) {
        if (activeTheodolite === 0) aimAngleDeg = Math.min(20, aimAngleDeg + rotSpeed * dt);
        else t2.angleDeg += rotSpeed * dt;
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

    // Check Twin-Theodolite alignment & pitch sync
    if (level) {
      const ax = level.theodolite.x;
      const ay = level.theodolite.y - 16;
      const bx = t2.x;
      const by = t2.y - 16;
      const dirAB = (Math.atan2(by - ay, bx - ax) * 180) / Math.PI;
      const dirBA = (Math.atan2(ay - by, ax - bx) * 180) / Math.PI;
      const aimedA = normDiff(aimAngleDeg, dirAB) < 10;
      const aimedB = normDiff(t2.angleDeg, dirBA) < 10;
      const pitchMatch = selectedPitch === t2.pitch;
      twinBridgeActive = aimedA && aimedB && pitchMatch;
      if (twinBridgeActive && !wasTwinBridgeActive && gameState === "playing") {
        sound.playBridgeLock(selectedPitch);
        spawnParticles((ax + bx) * 0.5, (ay + by) * 0.5, "#52e3d7", 12);
      }
      wasTwinBridgeActive = twinBridgeActive;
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

    // Dramatic freeze delay before fail overlay appears
    if (failTimer > 0 && gameState === "playing") {
      failTimer -= dt;
      if (failTimer <= 0) {
        failTimer = 0;
        triggerFail();
      }
      return;
    }

    // Update patrolling sentries & cooldown
    sentries.forEach((s) => {
      s.pulse = Math.max(0, s.pulse - dt * 3);
      if (s.patrol && !s.caught && gameState !== "paused") {
        const offset = Math.sin(time * (s.speed || 1.1) + (s.phase || 0)) * (s.amp || 75);
        s.x = s.axis === "x" ? s.baseX + offset : s.baseX;
        s.y = s.axis === "y" ? s.baseY + offset : s.baseY;
      }
      if (gameState === "playing" && !s.caught) {
        s.alert = Math.max(0, s.alert - dt * 0.05);
      }
    });

    if (gameState !== "playing") return;

    // Keep live timer, score, and dampening objective readout updated
    if (Math.floor(time * 10) !== Math.floor((time - dt) * 10)) {
      updateHUD();
    }

    const checkSentryEncounter = (ball) => {
      if (ball.frozen) return true;
      const dampStr = getDampStrengthAt(ball.x, ball.y);
      ball.damped = dampStr >= 0.22;
      if (ball.damped && !ball.scoredDamp) {
        ball.scoredDamp = true;
        dampBonusEarned += 120;
      }
      for (const s of sentries) {
        const d = Math.hypot(ball.x - s.x, ball.y - s.y);
        if (d < 18 + BALL_R) {
          freezeBallBySentry(ball, s, "STOPPED BY SENTRY");
          return true;
        }
        if (d < s.hearingRadius) {
          if (dampStr < 0.22) {
            freezeBallBySentry(ball, s, "DETECTED — FROZEN");
            return true;
          } else {
            s.alert = Math.min(1, s.alert + dt * 0.42 * s.sensitivity * (1 - dampStr * 0.5));
            s.pulse = Math.max(s.pulse, 0.35);
            if (s.alert >= 1) {
              freezeBallBySentry(ball, s, "HEARD THROUGH DAMP");
              return true;
            }
          }
        }
      }
      return false;
    };

    const substeps = 4;
    const sdt = dt / substeps;

    for (const ball of balls) {
      if (!ball.alive) continue;
      if (ball.frozen) {
        ball.vx = 0;
        ball.vy = 0;
        continue;
      }
      ball.age += dt;
      const pInfo = PITCHES[ball.pitch];

      // Twin-Theodolite Pitch-Synced Laser Bridge transit
      if (ball.onTwinBridge && twinBridgeActive) {
        const ax = level.theodolite.x;
        const ay = level.theodolite.y - 16;
        const bx = t2.x;
        const by = t2.y - 16;
        const dampStr = getDampStrengthAt(ball.x, ball.y);
        const transitSpeed = dampStr >= 0.22 ? 0.92 : 1.18;
        ball.bridgeT = Math.min(1, (ball.bridgeT || 0) + dt * transitSpeed);
        ball.x = ax + (bx - ax) * ball.bridgeT;
        ball.y = ay + (by - ay) * ball.bridgeT;
        ball.trail.push({ x: ball.x, y: ball.y });
        if (ball.trail.length > 24) ball.trail.shift();

        if (checkSentryEncounter(ball)) continue;

        if (ball.bridgeT >= 1) {
          ball.onTwinBridge = false;
          // Exact ballistic handoff from Node B straight into the Resonance Bell
          const dx = level.bell.x - bx;
          const dy = level.bell.y - by;
          const len = Math.hypot(dx, dy) || 1;
          const flightT = Math.max(0.18, len / 380);
          ball.vx = dx / flightT;
          ball.vy = (dy - 0.5 * GRAVITY * flightT * flightT) / flightT;
          sound.playMarimba(ball.pitch, 0.25, 1.0);
          spawnParticles(bx, by, "#52e3d7", 14);
        }
        continue;
      }

      for (let s = 0; s < substeps; s++) {
        ball.vy += GRAVITY * sdt;
        ball.x += ball.vx * sdt;
        ball.y += ball.vy * sdt;

        const dampStr = getDampStrengthAt(ball.x, ball.y);
        const damp = Math.max(0.18, 1 - dampStr);
        if (dampStr >= 0.22) {
          ball.vx *= 1 - 0.16 * sdt;
          ball.vy *= 1 - 0.16 * sdt;
        }

        if (checkSentryEncounter(ball)) break;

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
                spawnWave(cx, cy, waveR, dampStr >= 0.22 ? "#4be89e" : pInfo.color, noise);
                spawnParticles(cx, cy, pInfo.color, 7);
              }
            }
          }
        }

        // Laser viaduct segment collisions (with dampener interference scaling)
        for (const v of viaducts) {
          let maxInterference = 0;
          for (const z of dampZones) {
            const r = getDampState(z);
            if (r.active && segmentRectOverlap(v.x1, v.y1, v.x2, v.y2, r)) {
              maxInterference = Math.max(maxInterference, r.strength);
            }
          }
          const bounceVal = Math.max(0.42, pInfo.bounce - maxInterference * 0.22);
          if (resolveSegmentCollision(ball, v.x1, v.y1, v.x2, v.y2, bounceVal, "laser", maxInterference)) {
            v.glow = 1.0;
          }
        }

        // Check twin-bridge handoff — ignore platform clipping right after leaving Node B
        const b = level.bell;
        const db = Math.hypot(ball.x - b.x, ball.y - b.y);
        if (db < b.r + BALL_R) {
          bellPulse = 1;
          if (b.requiredPitch === null || b.requiredPitch === ball.pitch) {
            spawnWave(b.x, b.y, 145, "#52e3d7", 0);
            spawnParticles(b.x, b.y, "#f8da95", 26);
            triggerWin();
            ball.alive = false;
            break;
          } else {
            const ux = (ball.x - b.x) / (db || 1);
            const uy = (ball.y - b.y) / (db || 1);
            ball.x = b.x + ux * (b.r + BALL_R);
            ball.y = b.y + uy * (b.r + BALL_R);
            ball.vx = ux * 240;
            ball.vy = uy * 240 - 80;
            sound.playBellWrongPitch();
            spawnWave(b.x, b.y, 95, "#ff6b6b", 0.42);
          }
        }
      }

      ball.trail.push({ x: ball.x, y: ball.y });
      if (ball.trail.length > 24) ball.trail.shift();

      if (ball.y > WORLD_H + 80 || ball.x < -80 || ball.x > WORLD_W + 80 || ball.age > 12) {
        ball.alive = false;
      }
    }
  }

  function drawAmphitheaterBackdrop() {
    // Deep obsidian-indigo hall gradient
    const bgGrad = ctx.createRadialGradient(WORLD_W * 0.5, 80, 40, WORLD_W * 0.5, WORLD_H * 0.5, WORLD_W * 0.78);
    bgGrad.addColorStop(0, "#1a2f4a");
    bgGrad.addColorStop(0.55, "#0d1726");
    bgGrad.addColorStop(1, "#060b12");
    ctx.fillStyle = bgGrad;
    ctx.fillRect(0, 0, WORLD_W, WORLD_H);

    // Soft volumetric stage spotlight beams
    ctx.save();
    [0.18, 0.5, 0.82].forEach((pos, idx) => {
      const topX = WORLD_W * pos;
      const sway = Math.sin(time * 0.35 + idx * 1.9) * 32;
      const beam = ctx.createLinearGradient(topX, 0, topX + sway, WORLD_H);
      beam.addColorStop(0, idx === 1 ? "rgba(82, 227, 215, 0.08)" : "rgba(226, 180, 102, 0.06)");
      beam.addColorStop(1, "rgba(0, 0, 0, 0)");
      ctx.fillStyle = beam;
      ctx.beginPath();
      ctx.moveTo(topX - 24, 0);
      ctx.lineTo(topX + 24, 0);
      ctx.lineTo(topX + 145 + sway, WORLD_H);
      ctx.lineTo(topX - 145 + sway, WORLD_H);
      ctx.closePath();
      ctx.fill();
    });
    ctx.restore();

    // Resonator organ pipe ranks silhouetted in back
    ctx.save();
    for (let x = 22; x < WORLD_W; x += 48) {
      const h = 95 + Math.sin(x * 0.017) * 42 + ((x * 5) % 24);
      const pg = ctx.createLinearGradient(x, 0, x + 18, 0);
      pg.addColorStop(0, "rgba(6, 11, 18, 0.72)");
      pg.addColorStop(0.5, "rgba(20, 33, 52, 0.58)");
      pg.addColorStop(1, "rgba(6, 11, 18, 0.78)");
      ctx.fillStyle = pg;
      ctx.fillRect(x, 0, 18, h);
      ctx.fillStyle = "rgba(226, 180, 102, 0.14)";
      ctx.fillRect(x, h - 3, 18, 3);
    }
    ctx.restore();

    // Concentric acoustic hall arches
    ctx.save();
    for (let i = 0; i < 4; i++) {
      const rx = 210 + i * 145;
      const ry = 180 + i * 105;
      ctx.beginPath();
      ctx.ellipse(WORLD_W * 0.5, WORLD_H + 55, rx, ry, 0, Math.PI, 0);
      ctx.strokeStyle = i % 2 === 0
        ? `rgba(226, 180, 102, ${0.11 - i * 0.02})`
        : `rgba(82, 227, 215, ${0.08 - i * 0.015})`;
      ctx.lineWidth = i === 0 ? 2 : 1.5;
      ctx.stroke();
    }
    ctx.restore();

    // Crisp precision survey grid
    ctx.strokeStyle = "rgba(147, 167, 190, 0.055)";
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

    // Chasm abyss gradient + ambient harmonic wave bars
    const chasmGrad = ctx.createLinearGradient(0, WORLD_H - 120, 0, WORLD_H);
    chasmGrad.addColorStop(0, "rgba(4, 8, 14, 0)");
    chasmGrad.addColorStop(0.55, "rgba(4, 8, 14, 0.58)");
    chasmGrad.addColorStop(1, "rgba(3, 6, 10, 0.95)");
    ctx.fillStyle = chasmGrad;
    ctx.fillRect(0, WORLD_H - 120, WORLD_W, 120);

    // Subtle animated harmonic visualizer rising from the chasm floor
    for (let x = 20; x < WORLD_W - 10; x += 22) {
      const h = 8 + Math.abs(Math.sin(time * 1.4 + x * 0.035)) * 24;
      ctx.fillStyle = "rgba(82, 227, 215, 0.075)";
      ctx.fillRect(x, WORLD_H - h, 10, h);
    }

    // Drifting cyan mist wisps
    ctx.fillStyle = "rgba(82, 227, 215, 0.04)";
    for (let i = 0; i < 4; i++) {
      const mx = ((i * 310 + time * (11 + i * 3)) % (WORLD_W + 260)) - 130;
      const my = WORLD_H - 22 - (i % 2) * 18;
      ctx.beginPath();
      ctx.ellipse(mx, my, 130, 22, 0, 0, Math.PI * 2);
      ctx.fill();
    }

    // Floating golden & cyan ambient dust motes
    for (let i = 0; i < 20; i++) {
      const dx = (i * 63 + Math.sin(time * 0.45 + i) * 26) % WORLD_W;
      const dy = WORLD_H - ((time * (6 + (i % 4) * 3) + i * 43) % WORLD_H);
      const a = 0.14 + 0.15 * Math.sin(time * 1.9 + i * 2.1);
      ctx.fillStyle = i % 3 === 0 ? `rgba(82, 227, 215, ${a})` : `rgba(248, 218, 149, ${a})`;
      ctx.beginPath();
      ctx.arc(dx, dy, 1.3 + (i % 2) * 0.8, 0, Math.PI * 2);
      ctx.fill();
    }

    // Architectural brass frame border
    ctx.strokeStyle = "rgba(226, 180, 102, 0.28)";
    ctx.lineWidth = 2;
    ctx.strokeRect(1, 1, WORLD_W - 2, WORLD_H - 2);
  }

  function drawDampenerFields() {
    for (const z of dampZones) {
      const r = getDampState(z);
      const s = r.strength;
      const pct = Math.round(s * 100);
      const alphaScale = r.active ? 0.35 + s * 0.9 : 0.18;

      ctx.save();
      // Transparent emerald energy field fill
      const grad = ctx.createLinearGradient(r.x, r.y, r.x, r.y + r.h);
      grad.addColorStop(0, `rgba(75, 232, 158, ${0.06 * alphaScale})`);
      grad.addColorStop(0.5, `rgba(52, 211, 153, ${0.18 * alphaScale})`);
      grad.addColorStop(1, `rgba(75, 232, 158, ${0.28 * alphaScale})`);
      ctx.fillStyle = grad;
      ctx.fillRect(r.x, r.y, r.w, r.h);

      // Clip interior animations
      ctx.beginPath();
      ctx.rect(r.x, r.y, r.w, r.h);
      ctx.clip();

      // Animated harmonic sine waves inside the dampener energy field
      if (r.active) {
        const waveCount = 3;
        for (let w = 0; w < waveCount; w++) {
          ctx.beginPath();
          const baseY = r.y + ((w + 1) * r.h) / (waveCount + 1);
          for (let px = r.x; px <= r.x + r.w; px += 8) {
            const wy = baseY + Math.sin(px * 0.055 + time * (2.6 + w * 0.6) + w) * (5 + s * 6);
            if (px === r.x) ctx.moveTo(px, wy);
            else ctx.lineTo(px, wy);
          }
          ctx.strokeStyle = `rgba(110, 248, 185, ${0.18 + s * 0.22})`;
          ctx.lineWidth = 1.4;
          ctx.stroke();
        }

        // Animated inward sound-absorption rings
        const cx = r.x + r.w * 0.5;
        const cy = r.y + r.h * 0.5;
        const ringT = (time * 0.7) % 1;
        ctx.beginPath();
        ctx.arc(cx, cy, (1 - ringT) * Math.min(r.w, r.h) * 0.44, 0, Math.PI * 2);
        ctx.strokeStyle = `rgba(75, 232, 158, ${ringT * 0.35})`;
        ctx.lineWidth = 1.5;
        ctx.stroke();

        // Rising dampening energy particles
        for (let i = 0; i < 6; i++) {
          const px = r.x + ((i * 37 + Math.sin(time + i) * 14 + r.w) % Math.max(10, r.w - 8)) + 4;
          const py = r.y + r.h - ((time * (22 + i * 4) + i * 29) % Math.max(10, r.h));
          ctx.fillStyle = "rgba(155, 255, 212, 0.55)";
          ctx.beginPath();
          ctx.arc(px, py, 1.8, 0, Math.PI * 2);
          ctx.fill();
        }
      }
      ctx.restore();

      // Field border
      ctx.save();
      ctx.strokeStyle = r.active ? `rgba(75, 232, 158, ${0.5 + s * 0.35})` : "rgba(147, 167, 190, 0.28)";
      ctx.setLineDash([7, 5]);
      ctx.lineWidth = r.active ? 1.8 : 1.2;
      ctx.strokeRect(r.x, r.y, r.w, r.h);
      ctx.setLineDash([]);

      // Luminous corner brackets
      const bl = 10;
      ctx.strokeStyle = r.active ? "#7ff7c0" : "rgba(147, 167, 190, 0.4)";
      ctx.lineWidth = 2.2;
      [
        [r.x, r.y, 1, 1],
        [r.x + r.w, r.y, -1, 1],
        [r.x, r.y + r.h, 1, -1],
        [r.x + r.w, r.y + r.h, -1, -1],
      ].forEach(([cx, cy, dx, dy]) => {
        ctx.beginPath();
        ctx.moveTo(cx + dx * bl, cy);
        ctx.lineTo(cx, cy);
        ctx.lineTo(cx, cy + dy * bl);
        ctx.stroke();
      });

      // Real-time Dampening Strength HUD bar inside top edge
      const barW = Math.min(82, r.w - 16);
      ctx.fillStyle = "rgba(6, 16, 14, 0.72)";
      ctx.fillRect(r.x + 8, r.y + 6, Math.min(r.w - 16, 152), 18);
      ctx.fillStyle = r.active ? "#a8ffd8" : "rgba(180, 200, 215, 0.55)";
      ctx.font = "700 9px ui-monospace, monospace";
      const label = r.moving ? (r.active ? `DAMP ${pct}%` : `OFF-BEAT 0%`) : `DAMP ${pct}%`;
      ctx.fillText(label, r.x + 12, r.y + 18);

      const meterX = r.x + 8;
      const meterY = r.y + 25;
      ctx.fillStyle = "rgba(0, 0, 0, 0.45)";
      ctx.fillRect(meterX, meterY, barW, 4);
      ctx.fillStyle = r.active ? "#4be89e" : "#4b5c6e";
      ctx.fillRect(meterX, meterY, barW * s, 4);
      ctx.restore();
    }
  }

  function draw() {
    const rect = canvas.parentElement.getBoundingClientRect();
    ctx.clearRect(0, 0, rect.width, rect.height);

    ctx.save();
    ctx.translate(viewOffsetX, viewOffsetY);
    ctx.scale(viewScale, viewScale);

    drawAmphitheaterBackdrop();

    if (!level) {
      ctx.restore();
      return;
    }

    drawDampenerFields();

    // Futuristic Slate Walkways & Chasm Support Columns
    for (const pl of level.platforms) {
      if (pl.w >= 110 && pl.y + pl.h < WORLD_H) {
        const colW = 14;
        [pl.x + 18, pl.x + pl.w - 18 - colW].forEach((cx) => {
          const colGrad = ctx.createLinearGradient(cx, pl.y + pl.h, cx, WORLD_H);
          colGrad.addColorStop(0, "rgba(26, 40, 58, 0.94)");
          colGrad.addColorStop(1, "rgba(6, 11, 18, 0.15)");
          ctx.fillStyle = colGrad;
          ctx.fillRect(cx, pl.y + pl.h, colW, WORLD_H - (pl.y + pl.h));
          ctx.strokeStyle = "rgba(226, 180, 102, 0.2)";
          ctx.lineWidth = 1;
          ctx.strokeRect(cx, pl.y + pl.h, colW, WORLD_H - (pl.y + pl.h));
        });
      }

      const grad = ctx.createLinearGradient(pl.x, pl.y, pl.x, pl.y + pl.h);
      grad.addColorStop(0, "#2f445e");
      grad.addColorStop(0.5, "#1f2e42");
      grad.addColorStop(1, "#121c29");
      ctx.fillStyle = grad;
      ctx.fillRect(pl.x, pl.y, pl.w, pl.h);

      // Subtle stone / deck panel seams
      ctx.strokeStyle = "rgba(255, 255, 255, 0.06)";
      ctx.lineWidth = 1;
      for (let jx = pl.x + 48; jx < pl.x + pl.w - 10; jx += 48) {
        ctx.beginPath();
        ctx.moveTo(jx, pl.y + 4);
        ctx.lineTo(jx, pl.y + pl.h - 2);
        ctx.stroke();
      }

      ctx.strokeStyle = "rgba(226, 180, 102, 0.5)";
      ctx.lineWidth = 1.5;
      ctx.strokeRect(pl.x, pl.y, pl.w, pl.h);

      // Luminous top brass trim + thin cyan LED edge line
      ctx.fillStyle = "rgba(248, 218, 149, 0.72)";
      ctx.fillRect(pl.x, pl.y, pl.w, 3);
      ctx.fillStyle = "rgba(82, 227, 215, 0.28)";
      ctx.fillRect(pl.x + 2, pl.y + pl.h - 3, pl.w - 4, 2);

      // Corner brass rivets
      ctx.fillStyle = "#f8da95";
      [[pl.x + 7, pl.y + 9], [pl.x + pl.w - 7, pl.y + 9]].forEach(([rx, ry]) => {
        ctx.beginPath();
        ctx.arc(rx, ry, 2, 0, Math.PI * 2);
        ctx.fill();
      });
    }

    // Cyan Alignment Nodes (Pylons)
    for (const a of level.anchors) {
      const rOuter = mode === "build" ? 13 : 9;
      ctx.save();
      ctx.translate(a.x, a.y);

      // Rotating telemetry reticle ring
      ctx.rotate(time * 1.4 + a.x * 0.02);
      ctx.beginPath();
      ctx.arc(0, 0, rOuter, 0, Math.PI * 2);
      ctx.strokeStyle = mode === "build" ? "rgba(82, 227, 215, 0.85)" : "rgba(82, 227, 215, 0.48)";
      ctx.setLineDash([4, 4]);
      ctx.lineWidth = 1.8;
      ctx.stroke();
      ctx.setLineDash([]);
      ctx.restore();

      // Core glow & socket
      ctx.beginPath();
      ctx.arc(a.x, a.y, mode === "build" ? 7 : 5, 0, Math.PI * 2);
      ctx.fillStyle = mode === "build" ? "rgba(82, 227, 215, 0.45)" : "rgba(82, 227, 215, 0.24)";
      ctx.fill();
      ctx.strokeStyle = "#52e3d7";
      ctx.lineWidth = 1.8;
      ctx.stroke();

      ctx.beginPath();
      ctx.arc(a.x, a.y, 2.5, 0, Math.PI * 2);
      ctx.fillStyle = "#eafffd";
      ctx.fill();
    }

    // Constructed Laser Viaducts + Dampener Interference Effects
    for (const v of viaducts) {
      ctx.save();
      const glowAlpha = v.glow ? 0.3 + v.glow * 0.48 : 0.28;
      if (v.glow && v.glow > 0) v.glow = Math.max(0, v.glow - 0.04);

      ctx.strokeStyle = `rgba(82, 227, 215, ${glowAlpha})`;
      ctx.lineWidth = v.glow ? 13 + v.glow * 6 : 11;
      ctx.lineCap = "round";
      ctx.beginPath();
      ctx.moveTo(v.x1, v.y1);
      ctx.lineTo(v.x2, v.y2);
      ctx.stroke();

      ctx.strokeStyle = "#52e3d7";
      ctx.lineWidth = 3;
      ctx.beginPath();
      ctx.moveTo(v.x1, v.y1);
      ctx.lineTo(v.x2, v.y2);
      ctx.stroke();

      ctx.strokeStyle = "rgba(234, 255, 253, 0.9)";
      ctx.lineWidth = 1.1;
      ctx.beginPath();
      ctx.moveTo(v.x1, v.y1);
      ctx.lineTo(v.x2, v.y2);
      ctx.stroke();

      // Dual animated plasma packets traveling along beam
      for (let p = 0; p < 2; p++) {
        const pt = ((time * 0.65) + p * 0.5) % 1;
        const px = v.x1 + (v.x2 - v.x1) * pt;
        const py = v.y1 + (v.y2 - v.y1) * pt;
        ctx.fillStyle = "#ffffff";
        ctx.beginPath();
        ctx.arc(px, py, 3, 0, Math.PI * 2);
        ctx.fill();
      }

      // Draw exact interference overlap segment if beam crosses active dampener
      for (const z of dampZones) {
        const r = getDampState(z);
        if (!r.active) continue;
        const ov = segmentRectOverlap(v.x1, v.y1, v.x2, v.y2, r);
        if (ov) {
          ctx.strokeStyle = "rgba(248, 218, 149, 0.85)";
          ctx.lineWidth = 5;
          ctx.beginPath();
          ctx.moveTo(ov.x1, ov.y1);
          ctx.lineTo(ov.x2, ov.y2);
          ctx.stroke();

          ctx.beginPath();
          ctx.arc(ov.mx, ov.my, 8 + Math.sin(time * 16) * 2.5, 0, Math.PI * 2);
          ctx.strokeStyle = "#f8da95";
          ctx.lineWidth = 1.5;
          ctx.stroke();

          ctx.fillStyle = "#f8da95";
          ctx.font = "700 9px ui-monospace, monospace";
          ctx.textAlign = "center";
          ctx.fillText(`INTERFERENCE -${Math.round(r.strength * 22)}%`, ov.mx, ov.my - 13);
          ctx.textAlign = "left";
        }
      }

      // Machined emitter caps
      [[v.x1, v.y1], [v.x2, v.y2]].forEach(([ex, ey]) => {
        ctx.fillStyle = "#0e1a28";
        ctx.beginPath();
        ctx.arc(ex, ey, 5.5, 0, Math.PI * 2);
        ctx.fill();
        ctx.strokeStyle = "#52e3d7";
        ctx.lineWidth = 2;
        ctx.stroke();
        ctx.fillStyle = "#eafffd";
        ctx.beginPath();
        ctx.arc(ex, ey, 2.2, 0, Math.PI * 2);
        ctx.fill();
      });
      ctx.restore();
    }

    // Laser Viaduct Build Preview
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
      ctx.strokeStyle = aligned ? "#52e3d7" : "rgba(255, 107, 107, 0.8)";
      ctx.setLineDash(aligned ? [] : [8, 6]);
      ctx.lineWidth = aligned ? 3.5 : 2.5;
      ctx.beginPath();
      ctx.moveTo(dragStartAnchor.x, dragStartAnchor.y);
      ctx.lineTo(tx, ty);
      ctx.stroke();
      ctx.setLineDash([]);

      const mx = (dragStartAnchor.x + tx) * 0.5;
      const my = (dragStartAnchor.y + ty) * 0.5 - 12;
      ctx.fillStyle = aligned ? "#52e3d7" : "#ff6b6b";
      ctx.font = "700 10px ui-monospace, monospace";
      ctx.textAlign = "center";
      ctx.fillText(aligned ? `ALIGNED · ${dist}m · ${deg}°` : `UNALIGNED · ${dist}m`, mx, my);
      ctx.textAlign = "left";
      ctx.restore();
    }

    // Sentries (Armored Acoustic Drones)
    for (const s of sentries) {
      // Patrol rail with brass end-caps
      if (s.patrol && s.baseX !== undefined) {
        const amp = s.amp || 75;
        ctx.save();
        ctx.strokeStyle = "rgba(226, 180, 102, 0.24)";
        ctx.setLineDash([4, 6]);
        ctx.lineWidth = 1.6;
        const x1 = s.axis === "x" ? s.baseX - amp : s.baseX;
        const y1 = s.axis === "y" ? s.baseY - amp : s.baseY;
        const x2 = s.axis === "x" ? s.baseX + amp : s.baseX;
        const y2 = s.axis === "y" ? s.baseY + amp : s.baseY;
        ctx.beginPath();
        ctx.moveTo(x1, y1);
        ctx.lineTo(x2, y2);
        ctx.stroke();
        ctx.setLineDash([]);
        ctx.fillStyle = "rgba(226, 180, 102, 0.55)";
        [[x1, y1], [x2, y2]].forEach(([ex, ey]) => {
          ctx.beginPath();
          ctx.arc(ex, ey, 3, 0, Math.PI * 2);
          ctx.fill();
        });
        ctx.restore();
      }

      // Hearing field
      ctx.beginPath();
      ctx.arc(s.x, s.y, s.hearingRadius, 0, Math.PI * 2);
      ctx.fillStyle = s.caught
        ? "rgba(255, 70, 62, 0.24)"
        : `rgba(255, 107, 107, ${0.055 + s.alert * 0.14})`;
      ctx.fill();
      ctx.strokeStyle = s.caught
        ? "#ff6b6b"
        : `rgba(255, 107, 107, ${0.34 + s.alert * 0.5})`;
      ctx.setLineDash(s.caught ? [] : [5, 5]);
      ctx.lineWidth = s.caught ? 2.5 : 1.5;
      ctx.stroke();
      ctx.setLineDash([]);

      // Translucent rotating radar wedge
      const sweepAng = time * (1.8 + s.alert * 4.5);
      ctx.beginPath();
      ctx.moveTo(s.x, s.y);
      ctx.arc(s.x, s.y, s.hearingRadius, sweepAng, sweepAng + 0.52);
      ctx.closePath();
      ctx.fillStyle = `rgba(255, 107, 107, ${0.08 + s.alert * 0.16})`;
      ctx.fill();

      // Armored drone body
      const r = 18 + s.pulse * 4;
      ctx.save();
      ctx.translate(s.x, s.y);
      ctx.rotate(time * (s.caught ? 0 : 1.1));
      ctx.strokeStyle = s.caught ? "#ff6b6b" : "rgba(226, 180, 102, 0.6)";
      ctx.lineWidth = 2;
      for (let k = 0; k < 4; k++) {
        const ang = (k * Math.PI) / 2;
        ctx.beginPath();
        ctx.moveTo(Math.cos(ang) * (r - 2), Math.sin(ang) * (r - 2));
        ctx.lineTo(Math.cos(ang) * (r + 5), Math.sin(ang) * (r + 5));
        ctx.stroke();
      }
      ctx.restore();

      ctx.beginPath();
      ctx.arc(s.x, s.y, r, 0, Math.PI * 2);
      ctx.fillStyle = "#1c1522";
      ctx.fill();
      ctx.strokeStyle = s.alert > 0.5 || s.caught ? "#ff6b6b" : "#d9a85c";
      ctx.lineWidth = 2.6;
      ctx.stroke();

      // Alert arc
      if (s.alert > 0.01) {
        ctx.beginPath();
        ctx.arc(s.x, s.y, r + 6, -Math.PI / 2, -Math.PI / 2 + Math.PI * 2 * s.alert);
        ctx.strokeStyle = "#ff6b6b";
        ctx.lineWidth = 3.5;
        ctx.stroke();
      }

      // Glowing acoustic eye
      ctx.fillStyle = s.alert > 0.4 || s.caught ? "#ff7b7b" : "#f8da95";
      ctx.beginPath();
      ctx.arc(s.x, s.y, 5.5, 0, Math.PI * 2);
      ctx.fill();

      // Status readout
      ctx.fillStyle = s.alert > 0.5 || s.caught ? "#ff8278" : "rgba(248, 218, 149, 0.85)";
      ctx.font = "700 9px ui-monospace, monospace";
      ctx.textAlign = "center";
      const pctAlert = Math.round(s.alert * 100);
      const label = s.caught ? "LOCKED!" : pctAlert > 0 ? `ALERT ${pctAlert}%` : "SENTRY";
      ctx.fillText(label, s.x, s.y - r - 11);
      ctx.textAlign = "left";
    }

    // Resonance Bell (Target)
    const b = level.bell;
    const reqP = b.requiredPitch;
    const pitchSynced = reqP === null || (reqP === selectedPitch && reqP === t2.pitch);
    const bellColor = reqP !== null ? PITCHES[reqP].color : "#f8da95";
    const br = b.r + bellPulse * 8;

    const bellGlow = ctx.createRadialGradient(b.x, b.y, 10, b.x, b.y, br + 34);
    bellGlow.addColorStop(0, pitchSynced ? "rgba(82, 227, 215, 0.25)" : "rgba(226, 180, 102, 0.14)");
    bellGlow.addColorStop(1, "rgba(0, 0, 0, 0)");
    ctx.fillStyle = bellGlow;
    ctx.beginPath();
    ctx.arc(b.x, b.y, br + 34, 0, Math.PI * 2);
    ctx.fill();

    ctx.beginPath();
    ctx.arc(b.x, b.y, br + 10 + (pitchSynced ? Math.sin(time * 5) * 3 : 0), 0, Math.PI * 2);
    ctx.strokeStyle = pitchSynced ? "#52e3d7" : "rgba(255, 107, 107, 0.65)";
    ctx.setLineDash(pitchSynced ? [] : [5, 5]);
    ctx.lineWidth = 2.2;
    ctx.stroke();
    ctx.setLineDash([]);

    ctx.fillStyle = pitchSynced ? "#52e3d7" : "#ff8278";
    ctx.font = "700 9px ui-monospace, monospace";
    ctx.textAlign = "center";
    ctx.fillText(pitchSynced ? "SYNCED" : `TUNE ${PITCHES[reqP].name}`, b.x, b.y - br - 16);

    ctx.beginPath();
    ctx.arc(b.x, b.y, br, 0, Math.PI * 2);
    ctx.fillStyle = "#111c2c";
    ctx.fill();
    ctx.strokeStyle = bellColor;
    ctx.lineWidth = 4;
    ctx.stroke();

    ctx.fillStyle = bellColor;
    ctx.font = "800 13px ui-monospace, monospace";
    ctx.textAlign = "center";
    ctx.textBaseline = "middle";
    ctx.fillText(reqP !== null ? PITCHES[reqP].name : "ANY", b.x, b.y);
    ctx.textAlign = "left";
    ctx.textBaseline = "alphabetic";

    // Optional Trajectory Guide (controlled in Settings)
    if (gameState === "playing" && mode === "aim" && settings.showTrajectory) {
      const rad = (aimAngleDeg * Math.PI) / 180;
      const speed = 260 + aimPower * (MAX_SPEED - 260);
      let px = level.theodolite.x + Math.cos(rad) * 38;
      let py = level.theodolite.y - 16 + Math.sin(rad) * 38;
      let pvx = Math.cos(rad) * speed;
      let pvy = Math.sin(rad) * speed;
      ctx.fillStyle = PITCHES[selectedPitch].color;
      for (let i = 0; i < 24; i++) {
        const dt = 0.048;
        pvy += GRAVITY * dt;
        px += pvx * dt;
        py += pvy * dt;
        ctx.globalAlpha = Math.max(0.08, 0.72 - i * 0.028);
        ctx.beginPath();
        ctx.arc(px, py, 2.8, 0, Math.PI * 2);
        ctx.fill();
      }
      ctx.globalAlpha = 1;
    }

    // Twin-Theodolite Pitch-Synced Laser Bridge + Dampener Shielding
    const tx = level.theodolite.x;
    const ty = level.theodolite.y;
    if (twinBridgeActive) {
      ctx.save();
      ctx.strokeStyle = "rgba(82, 227, 215, 0.34)";
      ctx.lineWidth = 15;
      ctx.lineCap = "round";
      ctx.beginPath();
      ctx.moveTo(tx, ty - 16);
      ctx.lineTo(t2.x, t2.y - 16);
      ctx.stroke();

      ctx.strokeStyle = PITCHES[selectedPitch].color;
      ctx.lineWidth = 4;
      ctx.beginPath();
      ctx.moveTo(tx, ty - 16);
      ctx.lineTo(t2.x, t2.y - 16);
      ctx.stroke();

      // Highlight shielded segments crossing active dampener fields
      let shielded = false;
      for (const z of dampZones) {
        const r = getDampState(z);
        if (!r.active) continue;
        const ov = segmentRectOverlap(tx, ty - 16, t2.x, t2.y - 16, r);
        if (ov) {
          shielded = true;
          ctx.strokeStyle = "rgba(75, 232, 158, 0.85)";
          ctx.lineWidth = 9;
          ctx.beginPath();
          ctx.moveTo(ov.x1, ov.y1);
          ctx.lineTo(ov.x2, ov.y2);
          ctx.stroke();
        }
      }

      const pT = (time * 0.9) % 1;
      const lx = tx + (t2.x - tx) * pT;
      const ly = ty - 16 + (t2.y - 16 - (ty - 16)) * pT;
      ctx.fillStyle = "#ffffff";
      ctx.beginPath();
      ctx.arc(lx, ly, 4.2, 0, Math.PI * 2);
      ctx.fill();

      ctx.fillStyle = shielded ? "#7ff7c0" : "#52e3d7";
      ctx.font = "700 10px ui-monospace, monospace";
      ctx.textAlign = "center";
      ctx.fillText(
        shielded ? "PITCH-SYNCED · DAMP SHIELDED" : "PITCH-SYNCED LASER BRIDGE",
        (tx + t2.x) * 0.5,
        (ty - 16 + (t2.y - 16)) * 0.5 - 15
      );
      ctx.textAlign = "left";
      ctx.restore();
    }

    // Helper to draw futuristic brass-and-obsidian Theodolite
    const drawTheodolite = (x, y, angleDeg, pitchIdx, isActive, labelText, hasProtractor) => {
      const nodeGlow = ctx.createRadialGradient(x, y - 16, 8, x, y - 16, 56);
      nodeGlow.addColorStop(0, isActive ? "rgba(82, 227, 215, 0.24)" : "rgba(226, 180, 102, 0.16)");
      nodeGlow.addColorStop(1, "rgba(0, 0, 0, 0)");
      ctx.fillStyle = nodeGlow;
      ctx.beginPath();
      ctx.arc(x, y - 16, 56, 0, Math.PI * 2);
      ctx.fill();

      if (hasProtractor) {
        ctx.save();
        ctx.translate(x, y - 16);
        ctx.beginPath();
        ctx.arc(0, 0, 48, -Math.PI * 0.5, Math.PI * 0.14);
        ctx.strokeStyle = "rgba(248, 218, 149, 0.35)";
        ctx.lineWidth = 1.4;
        ctx.stroke();
        for (let deg = -90; deg <= 20; deg += 15) {
          const rad = (deg * Math.PI) / 180;
          const inner = deg % 30 === 0 ? 41 : 44;
          ctx.beginPath();
          ctx.moveTo(Math.cos(rad) * inner, Math.sin(rad) * inner);
          ctx.lineTo(Math.cos(rad) * 49, Math.sin(rad) * 49);
          ctx.strokeStyle = deg % 30 === 0 ? "rgba(248, 218, 149, 0.65)" : "rgba(248, 218, 149, 0.28)";
          ctx.stroke();
        }
        ctx.restore();
      }

      // Tripod struts
      ctx.strokeStyle = "#b88944";
      ctx.lineWidth = 4;
      ctx.beginPath();
      ctx.moveTo(x, y - 14);
      ctx.lineTo(x - 16, y + 26);
      ctx.moveTo(x, y - 14);
      ctx.lineTo(x + 16, y + 26);
      ctx.stroke();
      ctx.strokeStyle = "rgba(248, 218, 149, 0.55)";
      ctx.lineWidth = 1.8;
      ctx.beginPath();
      ctx.moveTo(x - 10, y + 9);
      ctx.lineTo(x + 10, y + 9);
      ctx.stroke();

      // Rotating gimbal barrel
      ctx.save();
      ctx.translate(x, y - 16);
      ctx.rotate((angleDeg * Math.PI) / 180);
      ctx.fillStyle = "#162233";
      ctx.fillRect(-10, -8, 44, 16);
      ctx.fillStyle = "#d9a85c";
      ctx.fillRect(-6, -5, 34, 10);
      ctx.strokeStyle = "#f8da95";
      ctx.lineWidth = 1.5;
      ctx.strokeRect(-10, -8, 44, 16);
      ctx.fillStyle = PITCHES[pitchIdx].color;
      ctx.fillRect(28, -9, 7, 18);
      // Short subtle laser emitter stub on nozzle
      ctx.strokeStyle = PITCHES[pitchIdx].color;
      ctx.globalAlpha = 0.55;
      ctx.lineWidth = 2;
      ctx.beginPath();
      ctx.moveTo(35, 0);
      ctx.lineTo(54, 0);
      ctx.stroke();
      ctx.globalAlpha = 1;
      ctx.restore();

      // Hub
      ctx.beginPath();
      ctx.arc(x, y - 16, 12, 0, Math.PI * 2);
      ctx.fillStyle = "#101a28";
      ctx.fill();
      ctx.strokeStyle = isActive ? "#52e3d7" : "#f8da95";
      ctx.lineWidth = isActive ? 3 : 2.2;
      ctx.stroke();
      ctx.beginPath();
      ctx.arc(x, y - 16, 4, 0, Math.PI * 2);
      ctx.fillStyle = PITCHES[pitchIdx].color;
      ctx.fill();

      // Node badge
      ctx.fillStyle = PITCHES[pitchIdx].color;
      ctx.font = "700 9px ui-monospace, monospace";
      ctx.textAlign = "center";
      ctx.fillText(labelText, x, y - 38);
      ctx.textAlign = "left";
    };

    drawTheodolite(tx, ty, aimAngleDeg, selectedPitch, activeTheodolite === 0, `NODE A · ${PITCHES[selectedPitch].name}`, true);
    drawTheodolite(t2.x, t2.y, t2.angleDeg, t2.pitch, activeTheodolite === 1, `NODE B · ${PITCHES[t2.pitch].name}`, false);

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

    // Active Mallet Orbs
    for (const ball of balls) {
      const col = PITCHES[ball.pitch].color;

      if (ball.frozen && ball.frozenBy) {
        ctx.save();
        ctx.strokeStyle = "#ff6b6b";
        ctx.lineWidth = 3;
        ctx.setLineDash([6, 4]);
        ctx.beginPath();
        ctx.moveTo(ball.frozenBy.x, ball.frozenBy.y);
        ctx.lineTo(ball.x, ball.y);
        ctx.stroke();
        ctx.setLineDash([]);
        ctx.restore();
      }

      for (let i = 0; i < ball.trail.length; i++) {
        const pt = ball.trail[i];
        ctx.globalAlpha = (i / ball.trail.length) * 0.48;
        ctx.fillStyle = ball.frozen ? "#ff6b6b" : col;
        ctx.beginPath();
        ctx.arc(pt.x, pt.y, BALL_R * (0.35 + 0.52 * (i / ball.trail.length)), 0, Math.PI * 2);
        ctx.fill();
      }
      ctx.globalAlpha = 1;

      if (ball.damped && !ball.frozen) {
        ctx.beginPath();
        ctx.arc(ball.x, ball.y, BALL_R + 7, 0, Math.PI * 2);
        ctx.strokeStyle = "rgba(75, 232, 158, 0.85)";
        ctx.lineWidth = 2.2;
        ctx.stroke();
      }

      ctx.beginPath();
      ctx.arc(ball.x, ball.y, BALL_R, 0, Math.PI * 2);
      ctx.fillStyle = ball.frozen ? "#4a1b1b" : col;
      ctx.fill();
      ctx.strokeStyle = ball.frozen ? "#ff6b6b" : "#ffffff";
      ctx.lineWidth = ball.frozen ? 3 : 2;
      ctx.stroke();

      if (ball.frozen) {
        ctx.fillStyle = "#ff8278";
        ctx.font = "700 10px ui-monospace, monospace";
        ctx.textAlign = "center";
        ctx.fillText(ball.freezeReason || "STOPPED BY SENTRY", ball.x, ball.y - 22);
        ctx.textAlign = "left";
      }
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
      const dA = Math.hypot(p.x - level.theodolite.x, p.y - (level.theodolite.y - 16));
      const dB = Math.hypot(p.x - t2.x, p.y - (t2.y - 16));
      if (dB < 42) setActiveTheodolite(1);
      else if (dA < 42) setActiveTheodolite(0);
      draggingAim = true;
      updateAimFromPointer(p);
    } else if (mode === "build") {
      const anchor = findNearestAnchor(p, 32);
      if (anchor && remainingViaducts > 0) dragStartAnchor = anchor;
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
    if (draggingAim) draggingAim = false;
    if (mode === "build" && dragStartAnchor) {
      const endAnchor = findNearestAnchor(pointerWorld, 34);
      if (endAnchor && endAnchor !== dragStartAnchor && remainingViaducts > 0) {
        viaducts.push({
          x1: dragStartAnchor.x,
          y1: dragStartAnchor.y,
          x2: endAnchor.x,
          y2: endAnchor.y,
          glow: 1.0,
        });
        remainingViaducts--;
        updateHUD();
        sound.playViaductBuild();
      }
      dragStartAnchor = null;
    }
  });

  function updateAimFromPointer(p) {
    if (activeTheodolite === 1) {
      const dx = p.x - t2.x;
      const dy = p.y - (t2.y - 16);
      t2.angleDeg = (Math.atan2(dy, dx) * 180) / Math.PI;
    } else {
      const dx = p.x - level.theodolite.x;
      const dy = p.y - (level.theodolite.y - 16);
      const angle = (Math.atan2(dy, dx) * 180) / Math.PI;
      aimAngleDeg = Math.max(-86, Math.min(20, angle));
      aimPower = Math.max(0.18, Math.min(1, Math.hypot(dx, dy) / 280));
    }
    updateHUD();
  }

  canvas.addEventListener(
    "wheel",
    (e) => {
      if (gameState !== "playing") return;
      e.preventDefault();
      const dir = Math.sign(e.deltaY);
      if (e.shiftKey) {
        aimPower = Math.max(0.18, Math.min(1, aimPower - dir * 0.04));
      } else if (activeTheodolite === 1) {
        t2.angleDeg += dir * 2.5;
      } else {
        aimAngleDeg = Math.max(-86, Math.min(20, aimAngleDeg + dir * 2.5));
      }
      updateHUD();
    },
    { passive: false }
  );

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
      const cur = activeTheodolite === 1 ? t2.pitch : selectedPitch;
      selectPitch(cur - 1, true);
    } else if (e.key === "]" || e.key === ".") {
      const cur = activeTheodolite === 1 ? t2.pitch : selectedPitch;
      selectPitch(cur + 1, true);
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
    } else if (e.code === "Tab") {
      e.preventDefault();
      setActiveTheodolite(activeTheodolite === 0 ? 1 : 0);
    } else if (e.key.toLowerCase() === "t") {
      t2.pitch = (t2.pitch + 1) % PITCHES.length;
      sound.playMarimba(t2.pitch, 0.16, 1.0);
      syncPitchRackHighlight();
      updateHUD();
    } else if (e.key.toLowerCase() === "c") {
      sound.playMarimba(selectedPitch, 0.14, 1.0);
    } else if (e.key.toLowerCase() === "p" || e.code === "Escape") {
      togglePause();
    } else if (e.key.toLowerCase() === "r") {
      if (gameState !== "title") loadLevel(currentLevelIdx);
    } else if (e.key.toLowerCase() === "m") {
      const muted = sound.toggleMute();
      btnMute.textContent = muted ? "Muted" : "Audio On";
      btnMute.classList.toggle("muted", muted);
    }
  });

  window.addEventListener("keyup", (e) => heldKeys.delete(e.code));
  window.addEventListener("blur", () => heldKeys.clear());

  // Open settings helper
  function openSettings() {
    settingVolume.value = Math.round(settings.volume * 100);
    if (settingVolumeVal) settingVolumeVal.textContent = `${settingVolume.value}%`;
    settingAudio.checked = !sound.muted;
    settingTrajectory.checked = settings.showTrajectory;
    settingWaves.checked = settings.showWaves;
    overlaySettings.classList.add("visible");
  }

  // UI Button Listeners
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
  btnLevels.addEventListener("click", () => {
    renderLevelGrid();
    overlayLevels.classList.add("visible");
  });
  btnCloseLevels.addEventListener("click", () => overlayLevels.classList.remove("visible"));
  btnMenuHowto.addEventListener("click", () => overlayHowto.classList.add("visible"));
  btnCloseHowto.addEventListener("click", () => overlayHowto.classList.remove("visible"));
  btnMenuSettings.addEventListener("click", openSettings);
  btnHudSettings.addEventListener("click", openSettings);
  btnCloseSettings.addEventListener("click", () => overlaySettings.classList.remove("visible"));

  settingVolume.addEventListener("input", () => {
    settings.volume = parseInt(settingVolume.value, 10) / 100;
    if (settingVolumeVal) settingVolumeVal.textContent = `${settingVolume.value}%`;
    sound.setVolume(settings.volume);
    localStorage.setItem("mt_settings", JSON.stringify(settings));
  });
  settingAudio.addEventListener("change", () => {
    sound.muted = !settingAudio.checked;
    sound.setVolume(settings.volume);
    btnMute.textContent = sound.muted ? "Muted" : "Audio On";
    btnMute.classList.toggle("muted", sound.muted);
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
    bestScores = {};
    localStorage.removeItem("mt_stars");
    localStorage.removeItem("mt_scores");
    renderLevelGrid();
    updateHUD();
  });

  btnToggleObj.addEventListener("click", () => {
    const collapsed = objBody.classList.toggle("collapsed");
    btnToggleObj.textContent = collapsed ? "+" : "−";
  });

  btnReset.addEventListener("click", () => loadLevel(currentLevelIdx));
  btnPause.addEventListener("click", togglePause);
  btnPauseResume.addEventListener("click", togglePause);
  btnPauseRestart.addEventListener("click", () => loadLevel(currentLevelIdx));
  btnPauseSettings.addEventListener("click", openSettings);
  btnPauseMenu.addEventListener("click", () => {
    hideAllOverlays();
    gameState = "title";
    overlayTitle.classList.add("visible");
  });
  btnMute.addEventListener("click", () => {
    const muted = sound.toggleMute();
    btnMute.textContent = muted ? "Muted" : "Audio On";
    btnMute.classList.toggle("muted", muted);
  });

  btnModeAim.addEventListener("click", () => setMode("aim"));
  btnModeBuild.addEventListener("click", () => setMode("build"));
  btnNodeToggle.addEventListener("click", () => {
    setActiveTheodolite(activeTheodolite === 0 ? 1 : 0);
  });
  btnNodeBPitch.addEventListener("click", () => {
    t2.pitch = (t2.pitch + 1) % PITCHES.length;
    sound.playMarimba(t2.pitch, 0.16, 1.0);
    syncPitchRackHighlight();
    updateHUD();
  });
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
    if (currentLevelIdx < LEVELS.length - 1) loadLevel(currentLevelIdx + 1);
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
