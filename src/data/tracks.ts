import type { CupId, TrackDef, TrackFeatureZone, TrackId } from '../game/types';

function makeBoostPads(fractions: number[]): TrackFeatureZone[] {
  const lats = [0, -0.32, 0.32, -0.18, 0.24, 0, -0.35, 0.28];
  return fractions.map((fraction, idx) => ({
    fraction,
    lateralFraction: idx === 0 ? 0 : lats[idx % lats.length],
  }));
}

function makeGliderRamps(fractions: number[]): TrackFeatureZone[] {
  const lats = [0, 0.12, -0.14, 0, 0.16, -0.12, 0.08, -0.1, 0];
  return fractions.map((fraction, idx) => ({
    fraction,
    lateralFraction: idx === 0 ? 0 : lats[idx % lats.length],
    isGlider: true,
  }));
}

function makeFragmenArcs(fractions: number[]): { startFraction: number; count: number; lateralFraction: number }[] {
  const lats = [0.32, -0.34, 0.28, -0.3, 0, -0.36, 0.35, -0.25];
  return fractions.map((startFraction, idx) => ({
    startFraction,
    count: 5,
    lateralFraction: lats[idx % lats.length],
  }));
}

function makeHazardSpots(fractions: number[]): TrackFeatureZone[] {
  const lats = [0.22, -0.24, 0.18, -0.22, 0.26, -0.18, 0.15];
  return fractions.map((fraction, idx) => ({
    fraction,
    lateralFraction: lats[idx % lats.length],
  }));
}

export const TRACKS: Record<TrackId, TrackDef> = {
  lembah_prisma: {
    id: 'lembah_prisma',
    biome: 'nusantara',
    points: [
      // Start/Finish straight along -Z (x = 0)
      { x: 0, y: 0, z: 120, bank: 0, width: 21 },
      { x: 0, y: 0, z: 20, bank: 0, width: 21 },
      { x: 0, y: 0, z: -80, bank: 0, width: 21 },
      { x: 0, y: 0, z: -180, bank: 0, width: 21 },
      // Sector 1: North-East Royal Terrace Ascent
      { x: 75, y: 5, z: -300, bank: -0.12, width: 20 },
      { x: 225, y: 15, z: -415, bank: -0.16, width: 19 },
      { x: 425, y: 26, z: -455, bank: -0.14, width: 19 },
      { x: 605, y: 38, z: -375, bank: -0.12, width: 18 },
      { x: 705, y: 44, z: -205, bank: -0.10, width: 18 },
      { x: 660, y: 34, z: -25, bank: -0.06, width: 19 },
      // Sector 2: Emerald Valley Sweeper & Split Fork Section
      { x: 525, y: 20, z: 125, bank: 0.12, width: 21 },
      { x: 425, y: 11, z: 255, bank: 0.10, width: 21 },
      { x: 525, y: 10, z: 405, bank: -0.14, width: 20 },
      { x: 635, y: 18, z: 555, bank: -0.16, width: 19 },
      { x: 520, y: 22, z: 685, bank: -0.14, width: 19 },
      { x: 325, y: 14, z: 675, bank: -0.08, width: 20 },
      { x: 165, y: 7, z: 575, bank: 0.10, width: 21 },
      { x: -10, y: 10, z: 635, bank: -0.12, width: 20 },
      // Sector 3: Bamboo Aqueduct & Western Caldera Switchbacks
      { x: -215, y: 18, z: 645, bank: -0.14, width: 19 },
      { x: -420, y: 26, z: 545, bank: -0.16, width: 18 },
      { x: -590, y: 30, z: 385, bank: -0.14, width: 18 },
      { x: -675, y: 22, z: 180, bank: -0.10, width: 19 },
      { x: -620, y: 14, z: -25, bank: -0.08, width: 19 },
      { x: -535, y: 20, z: -235, bank: -0.14, width: 18 },
      { x: -375, y: 26, z: -405, bank: -0.16, width: 18 },
      { x: -205, y: 16, z: -365, bank: -0.12, width: 19 },
      // Sector 4: Inner Gorge Chicane to Finish Boulevard
      { x: -190, y: 10, z: -190, bank: 0.12, width: 20 },
      { x: -335, y: 8, z: -75, bank: 0.14, width: 19 },
      { x: -400, y: 6, z: 100, bank: 0.12, width: 19 },
      { x: -315, y: 4, z: 275, bank: 0.10, width: 20 },
      { x: -180, y: 2, z: 365, bank: 0.12, width: 21 },
      { x: -62, y: 1, z: 305, bank: 0.08, width: 21 },
      { x: 0, y: 0, z: 220, bank: 0, width: 21 },
    ],
    forkA: {
      id: 'forkA',
      startFraction: 0.25,
      endFraction: 0.50,
      maxLateralOffset: 38,
      elevationOffset: 13,
      extraWidth: 2,
    },
    forkB: {
      id: 'forkB',
      startFraction: 0.25,
      endFraction: 0.50,
      maxLateralOffset: -36,
      elevationOffset: -7,
      extraWidth: 0,
    },
    shortcut: {
      startFraction: 0.62,
      endFraction: 0.70,
      lateralOffset: -22,
      width: 12,
    },
    boostPads: makeBoostPads([
      0.045, 0.11, 0.175, 0.23, 0.30, 0.37, 0.44, 0.52,
      0.59, 0.66, 0.73, 0.80, 0.86, 0.92, 0.965,
    ]),
    ramps: makeGliderRamps([0.025, 0.145, 0.27, 0.40, 0.55, 0.68, 0.77, 0.89, 0.945]),
    itemRows: [0.06, 0.15, 0.24, 0.34, 0.43, 0.53, 0.63, 0.74, 0.84, 0.93],
    fragmenArcs: makeFragmenArcs([
      0.035, 0.09, 0.16, 0.22, 0.29, 0.36, 0.43, 0.50,
      0.57, 0.64, 0.71, 0.78, 0.85, 0.91,
    ]),
    hazardSpots: makeHazardSpots([
      0.125, 0.20, 0.28, 0.355, 0.425, 0.495,
      0.575, 0.65, 0.725, 0.79, 0.87, 0.935,
    ]),
  },

  kaldera_cermin: {
    id: 'kaldera_cermin',
    biome: 'kaldera',
    points: [
      // Start/Finish straight along -Z (x = 0)
      { x: 0, y: 0, z: 120, bank: 0, width: 21 },
      { x: 0, y: 0, z: 20, bank: 0, width: 21 },
      { x: 0, y: 0, z: -80, bank: 0, width: 21 },
      { x: 0, y: 0, z: -180, bank: 0, width: 21 },
      // West-First Volcanic Rim Climb
      { x: -80, y: 8, z: -300, bank: 0.12, width: 20 },
      { x: -240, y: 20, z: -415, bank: 0.16, width: 19 },
      { x: -450, y: 36, z: -460, bank: 0.16, width: 18 },
      { x: -640, y: 48, z: -365, bank: 0.14, width: 18 },
      { x: -720, y: 52, z: -165, bank: 0.10, width: 18 },
      { x: -665, y: 38, z: 45, bank: 0.06, width: 19 },
      // Magma Basin & Geothermal Switchback (Fork Zone)
      { x: -525, y: 22, z: 190, bank: -0.12, width: 21 },
      { x: -615, y: 14, z: 375, bank: 0.14, width: 20 },
      { x: -550, y: 18, z: 575, bank: 0.16, width: 19 },
      { x: -340, y: 24, z: 675, bank: 0.14, width: 19 },
      { x: -110, y: 12, z: 625, bank: 0.08, width: 20 },
      { x: 90, y: 8, z: 695, bank: 0.12, width: 21 },
      { x: 335, y: 12, z: 675, bank: 0.14, width: 20 },
      { x: 545, y: 20, z: 540, bank: 0.16, width: 19 },
      // Eastern Obsidian Canyon & Caldera Rim
      { x: 670, y: 28, z: 335, bank: 0.14, width: 18 },
      { x: 650, y: 22, z: 115, bank: 0.08, width: 19 },
      { x: 485, y: 12, z: -50, bank: -0.14, width: 19 },
      { x: 615, y: 24, z: -245, bank: 0.14, width: 18 },
      { x: 565, y: 34, z: -450, bank: 0.16, width: 18 },
      { x: 345, y: 26, z: -515, bank: 0.12, width: 19 },
      { x: 195, y: 14, z: -360, bank: 0.10, width: 19 },
      { x: 255, y: 8, z: -165, bank: -0.12, width: 20 },
      { x: 350, y: 6, z: 25, bank: -0.10, width: 20 },
      { x: 330, y: 4, z: 220, bank: 0.12, width: 20 },
      { x: 220, y: 3, z: 360, bank: 0.14, width: 21 },
      { x: 80, y: 1, z: 315, bank: 0.10, width: 21 },
      { x: 0, y: 0, z: 220, bank: 0, width: 21 },
    ],
    forkA: {
      id: 'forkA',
      startFraction: 0.24,
      endFraction: 0.50,
      maxLateralOffset: -38,
      elevationOffset: 13,
      extraWidth: 2,
    },
    forkB: {
      id: 'forkB',
      startFraction: 0.24,
      endFraction: 0.50,
      maxLateralOffset: 36,
      elevationOffset: -6,
      extraWidth: 0,
    },
    shortcut: {
      startFraction: 0.61,
      endFraction: 0.69,
      lateralOffset: 22,
      width: 12,
    },
    boostPads: makeBoostPads([
      0.045, 0.105, 0.17, 0.235, 0.31, 0.38, 0.45, 0.525,
      0.60, 0.675, 0.74, 0.81, 0.87, 0.93, 0.97,
    ]),
    ramps: makeGliderRamps([0.025, 0.15, 0.28, 0.41, 0.54, 0.69, 0.78, 0.88, 0.95]),
    itemRows: [0.06, 0.14, 0.24, 0.35, 0.44, 0.55, 0.64, 0.75, 0.85, 0.94],
    fragmenArcs: makeFragmenArcs([
      0.035, 0.095, 0.16, 0.225, 0.30, 0.37, 0.44, 0.51,
      0.58, 0.65, 0.72, 0.79, 0.86, 0.92,
    ]),
    hazardSpots: makeHazardSpots([
      0.12, 0.195, 0.27, 0.34, 0.42, 0.49,
      0.56, 0.635, 0.71, 0.795, 0.875, 0.94,
    ]),
  },

  menara_spektrum: {
    id: 'menara_spektrum',
    biome: 'skyline',
    points: [
      // Start/Finish Elevated Metropolis Deck along -Z (x = 0)
      { x: 0, y: 18, z: 120, bank: 0, width: 22 },
      { x: 0, y: 18, z: 20, bank: 0, width: 22 },
      { x: 0, y: 18, z: -80, bank: 0, width: 22 },
      { x: 0, y: 18, z: -180, bank: 0, width: 22 },
      // Skyway District 1: Northern Neon Interchange
      { x: 85, y: 24, z: -300, bank: -0.14, width: 21 },
      { x: 265, y: 34, z: -420, bank: -0.16, width: 20 },
      { x: 485, y: 48, z: -440, bank: -0.14, width: 19 },
      { x: 665, y: 60, z: -305, bank: -0.14, width: 19 },
      { x: 715, y: 66, z: -95, bank: -0.10, width: 20 },
      { x: 615, y: 52, z: 95, bank: -0.06, width: 21 },
      // Skyway District 2: Split Cantilever Overpass
      { x: 435, y: 36, z: 210, bank: 0.10, width: 22 },
      { x: 550, y: 28, z: 380, bank: -0.14, width: 21 },
      { x: 625, y: 38, z: 575, bank: -0.16, width: 20 },
      { x: 445, y: 42, z: 705, bank: -0.14, width: 20 },
      { x: 215, y: 30, z: 655, bank: -0.08, width: 21 },
      { x: 35, y: 20, z: 545, bank: 0.12, width: 22 },
      { x: -155, y: 28, z: 645, bank: -0.14, width: 20 },
      { x: -390, y: 40, z: 630, bank: -0.16, width: 19 },
      // Skyway District 3: West Highrise Ribbon & S-Deck
      { x: -600, y: 48, z: 475, bank: -0.14, width: 19 },
      { x: -695, y: 40, z: 255, bank: -0.10, width: 19 },
      { x: -630, y: 28, z: 40, bank: -0.06, width: 20 },
      { x: -600, y: 34, z: -195, bank: -0.14, width: 19 },
      { x: -460, y: 50, z: -385, bank: -0.16, width: 19 },
      { x: -245, y: 44, z: -420, bank: -0.14, width: 19 },
      { x: -190, y: 28, z: -235, bank: -0.06, width: 20 },
      { x: -315, y: 20, z: -70, bank: 0.14, width: 20 },
      { x: -375, y: 17, z: 115, bank: 0.12, width: 20 },
      { x: -295, y: 18, z: 285, bank: 0.10, width: 21 },
      { x: -150, y: 20, z: 350, bank: 0.12, width: 21 },
      { x: -55, y: 18, z: 295, bank: 0.06, width: 22 },
      { x: 0, y: 18, z: 220, bank: 0, width: 22 },
    ],
    forkA: {
      id: 'forkA',
      startFraction: 0.24,
      endFraction: 0.51,
      maxLateralOffset: 38,
      elevationOffset: 15,
      extraWidth: 2,
    },
    forkB: {
      id: 'forkB',
      startFraction: 0.24,
      endFraction: 0.51,
      maxLateralOffset: -36,
      elevationOffset: -8,
      extraWidth: 0,
    },
    shortcut: {
      startFraction: 0.63,
      endFraction: 0.72,
      lateralOffset: -22,
      width: 12.5,
    },
    boostPads: makeBoostPads([
      0.042, 0.10, 0.165, 0.225, 0.29, 0.36, 0.43, 0.505,
      0.58, 0.65, 0.72, 0.79, 0.855, 0.915, 0.965,
    ]),
    ramps: makeGliderRamps([0.025, 0.135, 0.275, 0.395, 0.535, 0.67, 0.77, 0.88, 0.945]),
    itemRows: [0.06, 0.145, 0.235, 0.33, 0.44, 0.54, 0.635, 0.74, 0.84, 0.93],
    fragmenArcs: makeFragmenArcs([
      0.035, 0.088, 0.155, 0.22, 0.285, 0.355, 0.425, 0.495,
      0.57, 0.64, 0.71, 0.785, 0.855, 0.92,
    ]),
    hazardSpots: makeHazardSpots([
      0.115, 0.19, 0.265, 0.34, 0.415, 0.49,
      0.565, 0.645, 0.725, 0.80, 0.875, 0.94,
    ]),
  },

  gua_kristal: {
    id: 'gua_kristal',
    biome: 'cavern',
    points: [
      // Start/Finish Crystal Nave along -Z (x = 0)
      { x: 0, y: 6, z: 120, bank: 0, width: 21 },
      { x: 0, y: 6, z: 20, bank: 0, width: 21 },
      { x: 0, y: 6, z: -80, bank: 0, width: 21 },
      { x: 0, y: 6, z: -180, bank: 0, width: 21 },
      // North Geode Vault & Amethyst Drop
      { x: 90, y: 11, z: -295, bank: -0.14, width: 20 },
      { x: 270, y: 20, z: -410, bank: -0.18, width: 19 },
      { x: 495, y: 28, z: -430, bank: -0.16, width: 19 },
      { x: 655, y: 22, z: -280, bank: -0.12, width: 19 },
      { x: 680, y: 8, z: -70, bank: -0.06, width: 20 },
      // Deep Subterranean Lake Perimeter (Width expands to 24m)
      { x: 570, y: -6, z: 145, bank: -0.10, width: 23 },
      { x: 460, y: -10, z: 350, bank: 0.10, width: 24 },
      { x: 550, y: -2, z: 530, bank: -0.16, width: 20 },
      { x: 410, y: 10, z: 670, bank: -0.16, width: 19 },
      { x: 195, y: 18, z: 630, bank: -0.10, width: 20 },
      { x: 15, y: 7, z: 555, bank: 0.12, width: 21 },
      { x: -155, y: -2, z: 655, bank: -0.14, width: 20 },
      { x: -375, y: 8, z: 650, bank: -0.16, width: 19 },
      // Western Quartz Chimney Climb
      { x: -570, y: 22, z: 510, bank: -0.16, width: 18 },
      { x: -660, y: 34, z: 295, bank: -0.14, width: 18 },
      { x: -600, y: 28, z: 85, bank: -0.08, width: 19 },
      { x: -645, y: 18, z: -140, bank: -0.12, width: 19 },
      { x: -525, y: 26, z: -360, bank: -0.16, width: 18 },
      { x: -315, y: 32, z: -445, bank: -0.16, width: 18 },
      { x: -190, y: 20, z: -305, bank: -0.10, width: 19 },
      { x: -255, y: 12, z: -115, bank: 0.12, width: 20 },
      { x: -360, y: 8, z: 80, bank: 0.14, width: 20 },
      { x: -305, y: 6, z: 265, bank: 0.12, width: 20 },
      { x: -155, y: 6, z: 350, bank: 0.12, width: 21 },
      { x: -55, y: 6, z: 295, bank: 0.06, width: 21 },
      { x: 0, y: 6, z: 220, bank: 0, width: 21 },
    ],
    forkA: {
      id: 'forkA',
      startFraction: 0.24,
      endFraction: 0.50,
      maxLateralOffset: 37,
      elevationOffset: 12,
      extraWidth: 2,
    },
    forkB: {
      id: 'forkB',
      startFraction: 0.24,
      endFraction: 0.50,
      maxLateralOffset: -36,
      elevationOffset: -6,
      extraWidth: 0,
    },
    shortcut: {
      startFraction: 0.62,
      endFraction: 0.70,
      lateralOffset: -22,
      width: 12,
    },
    boostPads: makeBoostPads([
      0.045, 0.11, 0.175, 0.24, 0.31, 0.38, 0.455, 0.525,
      0.595, 0.665, 0.735, 0.805, 0.865, 0.925, 0.97,
    ]),
    ramps: makeGliderRamps([0.025, 0.14, 0.275, 0.405, 0.545, 0.68, 0.78, 0.885, 0.95]),
    itemRows: [0.06, 0.15, 0.245, 0.34, 0.44, 0.545, 0.64, 0.745, 0.845, 0.93],
    fragmenArcs: makeFragmenArcs([
      0.035, 0.09, 0.16, 0.23, 0.295, 0.365, 0.435, 0.505,
      0.575, 0.645, 0.715, 0.785, 0.855, 0.915,
    ]),
    hazardSpots: makeHazardSpots([
      0.12, 0.195, 0.265, 0.345, 0.42, 0.495,
      0.57, 0.645, 0.72, 0.795, 0.87, 0.94,
    ]),
  },

  terumbu_cahaya: {
    id: 'terumbu_cahaya',
    biome: 'reef',
    points: [
      // Start/Finish Boardwalk Lagoon Straight along -Z (x = 0)
      { x: 0, y: 4, z: 120, bank: 0, width: 22 },
      { x: 0, y: 4, z: 20, bank: 0, width: 22 },
      { x: 0, y: 4, z: -80, bank: 0, width: 22 },
      { x: 0, y: 4, z: -180, bank: 0, width: 22 },
      // West-First Atoll Bay & Coral Sanctuary
      { x: -85, y: 7, z: -300, bank: 0.14, width: 21 },
      { x: -265, y: 15, z: -415, bank: 0.18, width: 20 },
      { x: -495, y: 24, z: -440, bank: 0.16, width: 19 },
      { x: -660, y: 18, z: -295, bank: 0.12, width: 19 },
      { x: -690, y: 10, z: -90, bank: 0.06, width: 20 },
      { x: -550, y: 5, z: 105, bank: -0.10, width: 22 },
      // Archipelago Hop & Lighthouse Peninsula
      { x: -600, y: 12, z: 315, bank: 0.14, width: 21 },
      { x: -525, y: 22, z: 525, bank: 0.16, width: 20 },
      { x: -315, y: 16, z: 660, bank: 0.14, width: 20 },
      { x: -85, y: 7, z: 615, bank: 0.06, width: 21 },
      { x: 125, y: 4, z: 685, bank: 0.12, width: 22 },
      { x: 375, y: 9, z: 665, bank: 0.14, width: 21 },
      { x: 590, y: 18, z: 525, bank: 0.16, width: 20 },
      { x: 690, y: 24, z: 300, bank: 0.14, width: 19 },
      { x: 645, y: 19, z: 75, bank: 0.08, width: 20 },
      // Eastern Pearl Seawall & Final Lagoon Arc
      { x: 485, y: 10, z: -90, bank: -0.12, width: 21 },
      { x: 600, y: 18, z: -295, bank: 0.14, width: 19 },
      { x: 500, y: 26, z: -475, bank: 0.16, width: 19 },
      { x: 275, y: 20, z: -475, bank: 0.12, width: 19 },
      { x: 190, y: 12, z: -295, bank: 0.08, width: 20 },
      { x: 270, y: 7, z: -110, bank: -0.14, width: 21 },
      { x: 350, y: 5, z: 90, bank: -0.10, width: 21 },
      { x: 315, y: 4, z: 275, bank: 0.12, width: 21 },
      { x: 180, y: 4, z: 355, bank: 0.14, width: 22 },
      { x: 62, y: 4, z: 295, bank: 0.08, width: 22 },
      { x: 0, y: 4, z: 220, bank: 0, width: 22 },
    ],
    forkA: {
      id: 'forkA',
      startFraction: 0.23,
      endFraction: 0.50,
      maxLateralOffset: -38,
      elevationOffset: 12,
      extraWidth: 2,
    },
    forkB: {
      id: 'forkB',
      startFraction: 0.23,
      endFraction: 0.50,
      maxLateralOffset: 36,
      elevationOffset: -4.5,
      extraWidth: 0,
    },
    shortcut: {
      startFraction: 0.62,
      endFraction: 0.71,
      lateralOffset: 22,
      width: 12,
    },
    boostPads: makeBoostPads([
      0.045, 0.105, 0.17, 0.235, 0.30, 0.37, 0.44, 0.515,
      0.585, 0.655, 0.725, 0.795, 0.86, 0.92, 0.97,
    ]),
    ramps: makeGliderRamps([0.025, 0.14, 0.265, 0.39, 0.53, 0.675, 0.775, 0.88, 0.95]),
    itemRows: [0.06, 0.145, 0.24, 0.335, 0.435, 0.54, 0.635, 0.74, 0.845, 0.935],
    fragmenArcs: makeFragmenArcs([
      0.035, 0.09, 0.155, 0.22, 0.29, 0.36, 0.43, 0.50,
      0.57, 0.64, 0.71, 0.78, 0.85, 0.915,
    ]),
    hazardSpots: makeHazardSpots([
      0.115, 0.19, 0.265, 0.34, 0.415, 0.49,
      0.565, 0.64, 0.72, 0.795, 0.87, 0.94,
    ]),
  },

  observatorium_bintang: {
    id: 'observatorium_bintang',
    biome: 'astral',
    points: [
      // Start/Finish Orbital Ring Straight along -Z (x = 0)
      { x: 0, y: 20, z: 120, bank: 0, width: 22 },
      { x: 0, y: 20, z: 20, bank: 0, width: 22 },
      { x: 0, y: 20, z: -80, bank: 0, width: 22 },
      { x: 0, y: 20, z: -180, bank: 0, width: 22 },
      // Astrolabe Ring North-East Spiral
      { x: 90, y: 26, z: -305, bank: -0.16, width: 21 },
      { x: 280, y: 38, z: -435, bank: -0.20, width: 20 },
      { x: 520, y: 54, z: -445, bank: -0.18, width: 19 },
      { x: 690, y: 66, z: -285, bank: -0.16, width: 19 },
      { x: 710, y: 62, z: -55, bank: -0.12, width: 20 },
      { x: 585, y: 46, z: 140, bank: -0.06, width: 21 },
      // Celestial Meridian Sweep & South Nebula Arc
      { x: 470, y: 32, z: 320, bank: -0.12, width: 21 },
      { x: 595, y: 42, z: 525, bank: -0.18, width: 20 },
      { x: 470, y: 50, z: 700, bank: -0.18, width: 19 },
      { x: 230, y: 38, z: 685, bank: -0.12, width: 20 },
      { x: 15, y: 24, z: 580, bank: 0.12, width: 22 },
      { x: -195, y: 34, z: 675, bank: -0.16, width: 20 },
      { x: -445, y: 48, z: 625, bank: -0.18, width: 19 },
      { x: -645, y: 56, z: 435, bank: -0.16, width: 19 },
      // Western Starfield Straight & Observatory Dome Chicane
      { x: -710, y: 44, z: 190, bank: -0.10, width: 20 },
      { x: -625, y: 30, z: -50, bank: -0.06, width: 21 },
      { x: -575, y: 40, z: -290, bank: -0.16, width: 19 },
      { x: -405, y: 54, z: -460, bank: -0.18, width: 19 },
      { x: -195, y: 46, z: -415, bank: -0.14, width: 19 },
      { x: -180, y: 30, z: -220, bank: -0.04, width: 20 },
      { x: -315, y: 22, z: -50, bank: 0.14, width: 20 },
      { x: -375, y: 17, z: 140, bank: 0.12, width: 21 },
      { x: -290, y: 18, z: 305, bank: 0.10, width: 21 },
      { x: -145, y: 20, z: 355, bank: 0.12, width: 22 },
      { x: -55, y: 20, z: 295, bank: 0.06, width: 22 },
      { x: 0, y: 20, z: 220, bank: 0, width: 22 },
    ],
    forkA: {
      id: 'forkA',
      startFraction: 0.25,
      endFraction: 0.52,
      maxLateralOffset: 38,
      elevationOffset: 15,
      extraWidth: 2,
    },
    forkB: {
      id: 'forkB',
      startFraction: 0.25,
      endFraction: 0.52,
      maxLateralOffset: -36,
      elevationOffset: -8,
      extraWidth: 0,
    },
    shortcut: {
      startFraction: 0.63,
      endFraction: 0.72,
      lateralOffset: -22,
      width: 12.5,
    },
    boostPads: makeBoostPads([
      0.045, 0.105, 0.17, 0.235, 0.305, 0.375, 0.445, 0.52,
      0.59, 0.66, 0.73, 0.80, 0.865, 0.925, 0.97,
    ]),
    ramps: makeGliderRamps([0.025, 0.14, 0.28, 0.405, 0.545, 0.68, 0.78, 0.885, 0.95]),
    itemRows: [0.06, 0.15, 0.245, 0.34, 0.445, 0.545, 0.64, 0.745, 0.85, 0.935],
    fragmenArcs: makeFragmenArcs([
      0.035, 0.09, 0.16, 0.225, 0.295, 0.365, 0.435, 0.505,
      0.575, 0.645, 0.715, 0.785, 0.855, 0.92,
    ]),
    hazardSpots: makeHazardSpots([
      0.12, 0.195, 0.27, 0.345, 0.42, 0.495,
      0.57, 0.645, 0.725, 0.80, 0.875, 0.94,
    ]),
  },
};

export const GRAND_PRIX_CUPS: Record<CupId, TrackId[]> = {
  prism_cup: ['lembah_prisma', 'kaldera_cermin', 'menara_spektrum'],
  horizon_cup: ['gua_kristal', 'terumbu_cahaya', 'observatorium_bintang'],
};

export const GRAND_PRIX_ORDER: TrackId[] = GRAND_PRIX_CUPS.prism_cup;

export const TRACK_LIST: TrackDef[] = Object.values(TRACKS);
