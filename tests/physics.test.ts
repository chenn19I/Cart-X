import { describe, expect, it } from 'vitest';
import {
  CHARACTERS,
  computeEffectiveStats,
  resolveRigColors,
  VEHICLE_ARCHETYPES,
  WHEEL_PART_LIST,
  WING_PART_LIST,
} from '../src/data/characters';
import { DIMENSIONS } from '../src/data/dimensions';
import { createInitialLensTiers } from '../src/data/lenses';
import { TRACKS } from '../src/data/tracks';
import {
  computeDriftChargeRate,
  FIXED_DT,
  getSpectrumEffects,
  stepRacerPhysics,
} from '../src/game/physics';
import { TrackGeometryModel } from '../src/game/spline';
import { createDefaultSettings } from '../src/game/storage';
import type { RacerState } from '../src/game/types';

function makeTestRacer(overrides: Partial<RacerState> = {}): RacerState {
  return {
    id: 'human_0',
    name: 'TEST',
    characterId: 'ratri',
    archetype: 'lesat',
    isHuman: true,
    humanIndex: 0,
    loadout: { laju: 'pengisi_cepat', tempur: 'pelindung_awal', spektrum: 'afinitas_glasir' },
    lensTiers: createInitialLensTiers(),
    stats: { ...VEHICLE_ARCHETYPES.lesat.stats },
    s: 40,
    d: 0,
    height: 0,
    vy: 0,
    speed: 48,
    headingOffset: 0,
    worldX: 0,
    worldY: 0,
    worldZ: 0,
    worldYaw: 0,
    lap: 1,
    activeDimension: 'base',
    activeFork: 'main',
    totalProgress: 40,
    rank: 1,
    finished: false,
    finishTimeSec: 0,
    lapStartSec: 0,
    bestLapSec: 0,
    onShortcut: false,
    isDrifting: false,
    driftDir: 0,
    driftChargeSec: 0,
    driftLevel: 0,
    isSeamGrazing: false,
    boostTimer: 0,
    boostStrength: 0,
    gliderBlend: 0,
    isAirborne: false,
    airTrickUsed: false,
    airTrickTimer: 0,
    slipstreamCharge: 0,
    fragmen: 0,
    scoreFragmen: 0,
    heldItem: null,
    secondItem: null,
    itemHoldTime: 0,
    itemStaleWarning: false,
    shieldTimer: 0,
    spinOutTimer: 0,
    kawahImmuneUsedLap: 0,
    warpTunnelTimer: 0,
    warpTunnelTargetDim: null,
    calloutKey: null,
    calloutTimer: 0,
    wheelSpin: 0,
    steerVisual: 0,
    aiLineOffset: 0,
    aiLineTimer: 0,
    aiSkill: 1,
    aiAggression: 0.5,
    ...overrides,
  };
}

describe('Vehicle Archetypes, Drift, Seam Graze & 2-Layer Spectrum Lenses', () => {
  it('ensures every vehicle archetype and 3-part rig combination sums strictly to 28 stat points', () => {
    for (const arch of Object.values(VEHICLE_ARCHETYPES)) {
      const sum =
        arch.stats.speed +
        arch.stats.accel +
        arch.stats.handling +
        arch.stats.power +
        arch.stats.boost;
      expect(sum).toBe(28);

      for (const wheels of WHEEL_PART_LIST) {
        for (const wing of WING_PART_LIST) {
          const eff = computeEffectiveStats(arch.id, { wheels, wing, trim: 'signature' });
          const effSum = eff.speed + eff.accel + eff.handling + eff.power + eff.boost;
          expect(effSum).toBe(28);
        }
      }
    }

    const sigCols = resolveRigColors('ratri', { wheels: 'standard', wing: 'delta', trim: 'signature' });
    expect(sigCols.primaryColor).toBe(CHARACTERS.ratri.primaryColor);
    const cyberCols = resolveRigColors('ratri', { wheels: 'aero', wing: 'crystal_halo', trim: 'cyber' });
    expect(cyberCols.primaryColor).not.toBe(CHARACTERS.ratri.primaryColor);
  });

  it('accelerates drift charge by +35% during Seam Graze and hits Lv1/Lv2/Lv3 mini-turbo', () => {
    const r = makeTestRacer({ driftDir: 1 });
    const normalRate = computeDriftChargeRate({
      racer: r,
      steer: 0,
      isSeamGrazing: false,
      mutator: DIMENSIONS.base.mutator,
    });
    const grazeRate = computeDriftChargeRate({
      racer: r,
      steer: 0,
      isSeamGrazing: true,
      mutator: DIMENSIONS.base.mutator,
    });
    expect(grazeRate / normalRate).toBeCloseTo(1.35, 4);

    // Step physics across drift + release
    const track = new TrackGeometryModel(TRACKS.lembah_prisma);
    const settings = createDefaultSettings();
    settings.steerAssist = false;

    const racer = makeTestRacer({ s: 50, speed: 46 });
    // Initiate right drift
    for (let i = 0; i < 65; i++) {
      stepRacerPhysics({
        racer,
        input: { throttle: 1, brake: 0, steer: 0.9, driftHeld: true, driftJustPressed: i === 0, useItemJustPressed: false },
        track,
        settings,
        mutator: DIMENSIONS.base.mutator,
        beatPhase: 0,
        raceTimeSec: i * FIXED_DT,
        rubberBandBonus: 0,
        hazards: [],
        fragmenPickups: [],
        itemBoxes: [],
        totalLaps: 3,
        dt: FIXED_DT,
      });
    }
    expect(racer.isDrifting).toBe(true);
    expect(racer.driftLevel).toBeGreaterThanOrEqual(1);

    // Release drift -> triggers Mini-Turbo!
    const releaseEvt = stepRacerPhysics({
      racer,
      input: { throttle: 1, brake: 0, steer: 0, driftHeld: false, driftJustPressed: false, useItemJustPressed: false },
      track,
      settings,
      mutator: DIMENSIONS.base.mutator,
      beatPhase: 0,
      raceTimeSec: 2,
      rubberBandBonus: 0,
      hazards: [],
      fragmenPickups: [],
      itemBoxes: [],
      totalLaps: 3,
      dt: FIXED_DT,
    });
    expect(releaseEvt.achievedMiniTurboLevel).toBeGreaterThanOrEqual(1);
    expect(racer.boostTimer).toBeGreaterThan(0);
    expect(racer.boostStrength).toBeGreaterThanOrEqual(0.2);
  });

  it('applies 2-layer Spectrum Lens universal passive everywhere and strong resonance in matching dimension', () => {
    const baseRacer = makeTestRacer({ activeDimension: 'kawah' });
    baseRacer.loadout.spektrum = 'afinitas_glasir';
    const outside = getSpectrumEffects(baseRacer);
    expect(outside.driftMult).toBeCloseTo(1.06, 4);
    expect(outside.gripOffset).toBe(0);

    baseRacer.activeDimension = 'glasir';
    const inside = getSpectrumEffects(baseRacer);
    expect(inside.driftMult).toBeCloseTo(1.06, 4);
    expect(inside.gripOffset).toBeCloseTo(0.25, 4);
  });

  it('pulls Fragmen pickups from up to 18m when magnetTimer is active', () => {
    const track = new TrackGeometryModel(TRACKS.lembah_prisma);
    const settings = createDefaultSettings();

    const noMagnet = makeTestRacer({ s: 50, d: 0, magnetTimer: 0, fragmen: 0, scoreFragmen: 0 });
    const farFragsNoMag = [{ id: 1, s: 50, d: 14, active: true, respawnTimer: 0 }];
    stepRacerPhysics({
      racer: noMagnet,
      input: { throttle: 0, brake: 0, steer: 0, driftHeld: false, driftJustPressed: false, useItemJustPressed: false },
      track,
      settings,
      mutator: DIMENSIONS.base.mutator,
      beatPhase: 0,
      raceTimeSec: 1,
      rubberBandBonus: 0,
      hazards: [],
      fragmenPickups: farFragsNoMag,
      itemBoxes: [],
      totalLaps: 3,
      dt: FIXED_DT,
    });
    expect(farFragsNoMag[0].active).toBe(true);
    expect(noMagnet.fragmen).toBe(0);

    const withMagnet = makeTestRacer({ s: 50, d: 0, magnetTimer: 4.0, fragmen: 0, scoreFragmen: 0 });
    const farFragsMag = [{ id: 2, s: 50, d: 14, active: true, respawnTimer: 0 }];
    const evt = stepRacerPhysics({
      racer: withMagnet,
      input: { throttle: 0, brake: 0, steer: 0, driftHeld: false, driftJustPressed: false, useItemJustPressed: false },
      track,
      settings,
      mutator: DIMENSIONS.base.mutator,
      beatPhase: 0,
      raceTimeSec: 1,
      rubberBandBonus: 0,
      hazards: [],
      fragmenPickups: farFragsMag,
      itemBoxes: [],
      totalLaps: 3,
      dt: FIXED_DT,
    });
    expect(farFragsMag[0].active).toBe(false);
    expect(evt.fragmenCollected).toBe(1);
    expect(withMagnet.fragmen).toBe(1);
  });
});
