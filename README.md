# Marimba Theodolite

A 2D physics puzzle game built with **HTML5 Canvas**, **CSS3**, **JavaScript**, and the **Web Audio API**. No external dependencies or build steps required.

## Features
- **Brass Theodolite & Calibration**: Sight the target bell with live elevation angle/distance readouts, a 26-dot trajectory preview, and instant calibration (`C`).
- **Mallet Pitch Synchronization**: Switch between 6 tuned marimba pitches (`C4`–`C5`) that control bounce height, acoustic wave size, and pitch-locked Resonance Bells.
- **Laser Viaduct Construction**: Drag between cyan pylon anchors in **Viaduct (`B`)** mode to build straight laser bridges with live `ALIGNED` / `UNALIGNED` projection feedback, traveling energy pulses, and bounce resonance flashes.
- **Acoustic Dampness & Laser Interference**: Static and moving off-beat velvet dampener zones muffle sound waves and create golden interference effects when crossed by laser viaducts.
- **Sound-Sensitive Sentries**: Static and patrolling sentries listen for mallet strikes with rotating radar sweeps, filling alert rings, and a live HUD alert meter.
- **5-Level Survey Atlas**: Progressive unlocking, 1–3 star ratings, best scores, and saved settings/progress in `localStorage`.
- **Procedural Audio**: Warm synthesized marimba tones, ambient music loop, off-beat percussion ticks, and interactive SFX.
- **Full Navigation**: Percussion-themed Main Menu, Level Selection, How to Play, Settings, Pause (`P` / `Esc`), Victory, and Failure overlays.

## Controls
| Action | Control |
|---|---|
| Aim / Power (Mouse) | Drag on canvas in **Aim (`A`)** mode |
| Aim / Power (Keyboard) | `Arrow` keys or `Q`/`E`/`W`/`S` (hold `Shift` for fine aim) |
| Mouse Wheel | Rotate angle (`Shift` + wheel adjusts power) |
| Select Mallet Pitch | `1`–`6` or `[` / `]` (`,` / `.`) |
| Auto-Calibrate | `C` |
| Laser Viaduct Mode | `B` (drag between cyan pylons) |
| Undo Last Viaduct | `Z` or Right-Click |
| Fire Mallet Orb | `Space` or `Enter` |
| Pause / Resume | `P` or `Escape` |
| Reset Survey | `R` |
| Mute / Unmute Audio | `M` |

## Project Structure
```text
marimba theodolite/
├── index.html      # Game shell, HUD, overlays, and canvas container
├── style.css       # Brass-and-blueprint theme & responsive layout
├── README.md       # Documentation
└── js/
    ├── audio.js    # Procedural Web Audio API marimba, ambient loop & SFX
    ├── levels.js   # 5 handcrafted survey levels (1000×560 world)
    └── game.js     # Physics engine, rendering, controls, and progression
```

## How to Run & Deploy
- **Local**: Open `index.html` directly in any modern web browser.
- **Deploy**: Upload the folder as-is to any static host (GitHub Pages, Netlify, Vercel, or Cloudflare Pages). No build step is needed.
