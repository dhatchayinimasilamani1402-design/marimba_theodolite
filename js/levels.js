// 5 handcrafted, progressively challenging levels (1000 x 560 logical world)
window.LEVELS = [
  {
    id: 1,
    name: "First Sighting",
    hint: "Tune Node A (1–6) & Node B (T) to D4, align both theodolites, and fire when the patrolling sentries clear the lane!",
    parShots: 1,
    viaductBudget: 0,
    theodolite: { x: 130, y: 420, defaultAngle: -32, defaultPower: 0.68 },
    bell: { x: 820, y: 390, r: 30, requiredPitch: 1 }, // D4
    platforms: [
      { x: 40, y: 448, w: 200, h: 36, type: "stone" },
      { x: 700, y: 440, w: 240, h: 44, type: "stone" },
    ],
    dampZones: [
      { x: 360, y: 342, w: 195, h: 134, dampFactor: 0.25 },
    ],
    sentries: [
      { x: 278, y: 292, hearingRadius: 80, sensitivity: 1.05, patrol: true, axis: "y", amp: 145, speed: 1.15, phase: 0.2 },
      { x: 618, y: 298, hearingRadius: 80, sensitivity: 1.02, patrol: true, axis: "y", amp: 145, speed: 1.15, phase: 1.4 },
    ],
    anchors: [],
  },
  {
    id: 2,
    name: "First Resonance",
    hint: "Tune both nodes to G4, use Viaduct (B) if desired, and time your launch past the patrolling sentries and moving dampener.",
    parShots: 1,
    viaductBudget: 1,
    theodolite: { x: 130, y: 380, defaultAngle: -28, defaultPower: 0.62 },
    bell: { x: 840, y: 330, r: 30, requiredPitch: 3 }, // G4
    platforms: [
      { x: 40, y: 408, w: 190, h: 34, type: "stone" },
      { x: 740, y: 375, w: 200, h: 36, type: "stone" },
    ],
    dampZones: [
      { x: 365, y: 294, w: 195, h: 132, dampFactor: 0.26, moving: true, axis: "y", amp: 26, speed: 1.35, phase: 0.5 },
    ],
    sentries: [
      { x: 282, y: 275, hearingRadius: 90, sensitivity: 1.08, patrol: true, axis: "y", amp: 138, speed: 1.38, phase: 0.0 },
      { x: 622, y: 278, hearingRadius: 90, sensitivity: 1.08, patrol: true, axis: "y", amp: 138, speed: 1.25, phase: 2.2 },
    ],
    anchors: [
      { x: 350, y: 410 },
      { x: 610, y: 395 },
    ],
  },
  {
    id: 3,
    name: "Resonant Bridge",
    hint: "Node B starts detuned! Press Tab (or click Node B) to tune it to C5, align both nodes, and clear the sentry timing window.",
    parShots: 1,
    viaductBudget: 2,
    theodolite: { x: 120, y: 260, defaultAngle: -16, defaultPower: 0.56 },
    bell: { x: 870, y: 425, r: 30, requiredPitch: 5 }, // C5
    platforms: [
      { x: 40, y: 288, w: 170, h: 32, type: "stone" },
      { x: 760, y: 465, w: 190, h: 36, type: "stone" },
      { x: 430, y: 210, w: 46, h: 170, type: "stone" },
    ],
    dampZones: [
      { x: 345, y: 286, w: 215, h: 132, dampFactor: 0.25, moving: true, axis: "x", amp: 28, speed: 1.45, phase: 0.8 },
    ],
    sentries: [
      { x: 266, y: 220, hearingRadius: 92, sensitivity: 1.12, patrol: true, axis: "y", amp: 138, speed: 1.48, phase: 0.4 },
      { x: 626, y: 325, hearingRadius: 92, sensitivity: 1.12, patrol: true, axis: "y", amp: 140, speed: 1.32, phase: 2.7 },
    ],
    anchors: [
      { x: 250, y: 340 },
      { x: 520, y: 410 },
      { x: 750, y: 465 },
    ],
  },
  {
    id: 4,
    name: "Twin Angles",
    hint: "Wide chasm with dual moving dampeners and 4 pylons. Tune both nodes to D4 and thread between both patrolling sentries!",
    parShots: 1,
    viaductBudget: 3,
    theodolite: { x: 105, y: 310, defaultAngle: -20, defaultPower: 0.58 },
    bell: { x: 895, y: 290, r: 30, requiredPitch: 1 }, // D4
    platforms: [
      { x: 30, y: 338, w: 145, h: 32, type: "stone" },
      { x: 825, y: 330, w: 145, h: 32, type: "stone" },
    ],
    dampZones: [
      { x: 305, y: 238, w: 145, h: 128, dampFactor: 0.26, moving: true, axis: "y", amp: 28, speed: 1.55, phase: 0.3 },
      { x: 540, y: 242, w: 145, h: 128, dampFactor: 0.26, moving: true, axis: "y", amp: 28, speed: 1.45, phase: 2.2 },
    ],
    sentries: [
      { x: 238, y: 232, hearingRadius: 94, sensitivity: 1.16, patrol: true, axis: "y", amp: 140, speed: 1.58, phase: 0.0 },
      { x: 495, y: 238, hearingRadius: 92, sensitivity: 1.16, patrol: true, axis: "y", amp: 140, speed: 1.42, phase: 2.0 },
    ],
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
    hint: "Finale: Use the moving velvet dampener field, match both nodes to G4, and slip past the fast twin sentries!",
    parShots: 1,
    viaductBudget: 2,
    theodolite: { x: 120, y: 420, defaultAngle: -38, defaultPower: 0.72 },
    bell: { x: 860, y: 405, r: 30, requiredPitch: 3 }, // G4
    platforms: [
      { x: 40, y: 448, w: 180, h: 36, type: "stone" },
      { x: 350, y: 448, w: 320, h: 36, type: "stone" },
      { x: 760, y: 445, w: 180, h: 38, type: "stone" },
    ],
    dampZones: [
      { x: 355, y: 318, w: 270, h: 146, dampFactor: 0.24, moving: true, axis: "y", amp: 24, speed: 1.65, phase: 0.9 },
    ],
    sentries: [
      { x: 268, y: 296, hearingRadius: 88, sensitivity: 1.2, patrol: true, axis: "y", amp: 148, speed: 1.5, phase: 0.2 },
      { x: 662, y: 302, hearingRadius: 88, sensitivity: 1.2, patrol: true, axis: "y", amp: 148, speed: 1.5, phase: 1.3 },
    ],
    anchors: [
      { x: 220, y: 448 },
      { x: 350, y: 448 },
      { x: 670, y: 448 },
      { x: 760, y: 445 },
    ],
  },
];
