// 6 handcrafted levels using a logical 1000 x 560 blueprint coordinate space
window.LEVELS = [
  {
    id: 1,
    name: "First Sighting",
    hint: "Drag on the brass theodolite to aim, then press Space or Fire to ring the Resonance Bell.",
    parShots: 1,
    viaductBudget: 0,
    theodolite: { x: 130, y: 420, defaultAngle: -32, defaultPower: 0.68 },
    bell: { x: 820, y: 390, r: 30, requiredPitch: null }, // any pitch
    platforms: [
      { x: 40, y: 448, w: 200, h: 36, type: "stone" },
      { x: 700, y: 440, w: 240, h: 44, type: "stone" },
    ],
    dampZones: [],
    sentries: [],
    anchors: [],
  },
  {
    id: 2,
    name: "First Resonance",
    hint: "Introductory two-node alignment: switch to Viaduct (B), connect the two cyan pylons, then fire!",
    parShots: 1,
    viaductBudget: 1,
    theodolite: { x: 130, y: 380, defaultAngle: -28, defaultPower: 0.62 },
    bell: { x: 840, y: 330, r: 30, requiredPitch: null },
    platforms: [
      { x: 40, y: 408, w: 190, h: 34, type: "stone" },
      { x: 740, y: 375, w: 200, h: 36, type: "stone" },
    ],
    dampZones: [],
    sentries: [],
    anchors: [
      { x: 350, y: 410 },
      { x: 610, y: 395 },
    ],
  },
  {
    id: 3,
    name: "Resonant Bridge",
    hint: "Switch to Viaduct mode (B) and drag between the glowing cyan pylons to build a laser bridge!",
    parShots: 1,
    viaductBudget: 2,
    theodolite: { x: 120, y: 260, defaultAngle: -16, defaultPower: 0.56 },
    bell: { x: 870, y: 425, r: 30, requiredPitch: null },
    platforms: [
      { x: 40, y: 288, w: 170, h: 32, type: "stone" },
      { x: 760, y: 465, w: 190, h: 36, type: "stone" },
      { x: 430, y: 210, w: 46, h: 170, type: "stone" },
    ],
    dampZones: [],
    sentries: [],
    anchors: [
      { x: 250, y: 340 },
      { x: 520, y: 410 },
      { x: 750, y: 465 },
    ],
  },
  {
    id: 4,
    name: "Twin Angles",
    hint: "A wider chasm with four alignment pylons. Construct twin-angled laser viaducts to bounce across!",
    parShots: 1,
    viaductBudget: 3,
    theodolite: { x: 105, y: 310, defaultAngle: -20, defaultPower: 0.58 },
    bell: { x: 895, y: 290, r: 30, requiredPitch: null },
    platforms: [
      { x: 30, y: 338, w: 145, h: 32, type: "stone" },
      { x: 825, y: 330, w: 145, h: 32, type: "stone" },
    ],
    dampZones: [],
    sentries: [],
    anchors: [
      { x: 255, y: 375 },
      { x: 455, y: 445 },
      { x: 645, y: 415 },
      { x: 785, y: 335 },
    ],
  },
  {
    id: 5,
    name: "The Velvet Curtain",
    hint: "Green velvet zones add acoustic dampness—sound waves shrink and soften inside them.",
    parShots: 1,
    viaductBudget: 1,
    theodolite: { x: 120, y: 420, defaultAngle: -38, defaultPower: 0.72 },
    bell: { x: 860, y: 405, r: 30, requiredPitch: null },
    platforms: [
      { x: 40, y: 448, w: 180, h: 36, type: "stone" },
      { x: 350, y: 448, w: 320, h: 36, type: "stone" },
      { x: 760, y: 445, w: 180, h: 38, type: "stone" },
    ],
    dampZones: [
      { x: 360, y: 290, w: 300, h: 158, dampFactor: 0.30 },
    ],
    sentries: [
      { x: 510, y: 240, hearingRadius: 145, sensitivity: 0.85 },
    ],
    anchors: [
      { x: 220, y: 448 },
      { x: 350, y: 448 },
      { x: 670, y: 448 },
      { x: 760, y: 445 },
    ],
  },
  {
    id: 6,
    name: "Watchful Ears",
    hint: "Higher pitches (4–6) are quieter! Slip past the sound-sensitive sentries or dampen your bounce.",
    parShots: 1,
    viaductBudget: 2,
    theodolite: { x: 115, y: 425, defaultAngle: -45, defaultPower: 0.74 },
    bell: { x: 865, y: 245, r: 30, requiredPitch: null },
    platforms: [
      { x: 40, y: 453, w: 165, h: 36, type: "stone" },
      { x: 300, y: 390, w: 180, h: 28, type: "stone" },
      { x: 760, y: 290, w: 180, h: 32, type: "stone" },
    ],
    dampZones: [
      { x: 290, y: 265, w: 200, h: 125, dampFactor: 0.25, moving: true, axis: "x", amp: 45, speed: 1.4, phase: 0.7 },
    ],
    sentries: [
      { x: 560, y: 420, hearingRadius: 150, sensitivity: 0.9 },
      { x: 690, y: 155, hearingRadius: 125, sensitivity: 0.8 },
    ],
    anchors: [
      { x: 480, y: 390 },
      { x: 620, y: 340 },
      { x: 760, y: 290 },
    ],
  },
  {
    id: 7,
    name: "Silent Passage",
    hint: "Patrolling sentries guard the corridor. Time your shot, use higher pitches (4–6), and route through dampness!",
    parShots: 1,
    viaductBudget: 2,
    theodolite: { x: 110, y: 405, defaultAngle: -30, defaultPower: 0.66 },
    bell: { x: 880, y: 315, r: 30, requiredPitch: null },
    platforms: [
      { x: 32, y: 433, w: 155, h: 34, type: "stone" },
      { x: 310, y: 375, w: 150, h: 26, type: "stone" },
      { x: 560, y: 350, w: 140, h: 26, type: "stone" },
      { x: 800, y: 355, w: 165, h: 34, type: "stone" },
    ],
    dampZones: [
      { x: 305, y: 265, w: 160, h: 110, dampFactor: 0.22 },
      { x: 555, y: 245, w: 150, h: 105, dampFactor: 0.24 },
    ],
    sentries: [
      { x: 385, y: 185, hearingRadius: 135, sensitivity: 0.92, patrol: true, axis: "x", amp: 85, speed: 1.05, phase: 0 },
      { x: 630, y: 430, hearingRadius: 125, sensitivity: 0.90, patrol: true, axis: "x", amp: 70, speed: 1.3, phase: 1.7 },
    ],
    anchors: [
      { x: 225, y: 400 },
      { x: 460, y: 375 },
      { x: 700, y: 350 },
    ],
  },
  {
    id: 8,
    name: "Pitch Lock",
    hint: "This Resonance Bell is tuned to E4 (key 3). Strike it with the matching mallet pitch!",
    parShots: 1,
    viaductBudget: 2,
    theodolite: { x: 115, y: 390, defaultAngle: -42, defaultPower: 0.72 },
    bell: { x: 860, y: 350, r: 32, requiredPitch: 2 }, // E4
    platforms: [
      { x: 40, y: 418, w: 165, h: 34, type: "stone" },
      { x: 390, y: 160, w: 42, h: 210, type: "stone" },
      { x: 750, y: 392, w: 195, h: 36, type: "stone" },
    ],
    dampZones: [
      { x: 240, y: 350, w: 280, h: 150, dampFactor: 0.35, moving: true, axis: "y", amp: 36, speed: 1.65, phase: 1.3 },
    ],
    sentries: [
      { x: 610, y: 215, hearingRadius: 135, sensitivity: 0.9 },
    ],
    anchors: [
      { x: 240, y: 455 },
      { x: 510, y: 435 },
      { x: 750, y: 392 },
    ],
  },
  {
    id: 9,
    name: "Off-Beat Chamber",
    hint: "Three moving acoustic dampeners pulse off-beat. Time your shot through active velvet zones past the sentries!",
    parShots: 2,
    viaductBudget: 3,
    theodolite: { x: 108, y: 415, defaultAngle: -36, defaultPower: 0.72 },
    bell: { x: 882, y: 270, r: 30, requiredPitch: 4 }, // A4
    platforms: [
      { x: 30, y: 443, w: 155, h: 34, type: "stone" },
      { x: 330, y: 390, w: 145, h: 24, type: "stone" },
      { x: 560, y: 330, w: 135, h: 24, type: "stone" },
      { x: 800, y: 315, w: 165, h: 32, type: "stone" },
    ],
    dampZones: [
      { x: 240, y: 275, w: 135, h: 120, dampFactor: 0.24, moving: true, axis: "y", amp: 42, speed: 1.75, phase: 0.2 },
      { x: 465, y: 225, w: 135, h: 115, dampFactor: 0.22, moving: true, axis: "x", amp: 40, speed: 1.45, phase: 1.6 },
      { x: 660, y: 255, w: 125, h: 115, dampFactor: 0.25, moving: true, axis: "y", amp: 38, speed: 2.0, phase: 2.8 },
    ],
    sentries: [
      { x: 415, y: 165, hearingRadius: 125, sensitivity: 0.88, patrol: true, axis: "x", amp: 60, speed: 1.1, phase: 0.5 },
      { x: 705, y: 425, hearingRadius: 130, sensitivity: 0.90 },
    ],
    anchors: [
      { x: 185, y: 443 },
      { x: 330, y: 390 },
      { x: 560, y: 330 },
      { x: 800, y: 315 },
    ],
  },
  {
    id: 10,
    name: "Grand Conservatory",
    hint: "Finale: Tune to C5 (key 6), construct laser viaducts, and keep the sentries calm.",
    parShots: 2,
    viaductBudget: 3,
    theodolite: { x: 110, y: 430, defaultAngle: -48, defaultPower: 0.78 },
    bell: { x: 875, y: 220, r: 32, requiredPitch: 5 }, // C5
    platforms: [
      { x: 36, y: 458, w: 160, h: 34, type: "stone" },
      { x: 260, y: 320, w: 150, h: 24, type: "stone" },
      { x: 520, y: 400, w: 160, h: 24, type: "stone" },
      { x: 780, y: 268, w: 175, h: 32, type: "stone" },
    ],
    dampZones: [
      { x: 255, y: 195, w: 160, h: 125, dampFactor: 0.28, moving: true, axis: "y", amp: 32, speed: 1.8, phase: 0.4 },
      { x: 515, y: 285, w: 170, h: 115, dampFactor: 0.28, moving: true, axis: "x", amp: 38, speed: 1.5, phase: 2.1 },
    ],
    sentries: [
      { x: 465, y: 185, hearingRadius: 130, sensitivity: 0.9 },
      { x: 710, y: 420, hearingRadius: 135, sensitivity: 0.9 },
    ],
    anchors: [
      { x: 410, y: 320 },
      { x: 520, y: 400 },
      { x: 680, y: 400 },
      { x: 780, y: 268 },
    ],
  },
];
