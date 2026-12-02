import { describe, expect, it } from 'vitest';
import { RACER_PORTRAIT_ASSETS, UI_ASSETS, WORLD_ART_ASSETS } from '../src/data/assets';
import {
  CHARACTER_LIST,
  CHARACTERS,
  computeEffectiveStats,
  resolveRigColors,
  VEHICLE_ARCHETYPES,
  WHEEL_PART_LIST,
  WING_PART_LIST,
} from '../src/data/characters';
import { DIMENSIONS } from '../src/data/dimensions';
import { createInitialLensTiers } from '../src/data/lenses';
import { getCharacterName, t } from '../src/data/i18n';
import { TRACK_LIST, TRACKS } from '../src/data/tracks';
import { computeVehicleStats, VEHICLE_LIST, VEHICLES } from '../src/data/vehicles';
import {
  renderCharacterEmblem,
  renderStatRadarSvg,
  renderTrackHorizonArt,
  renderVehicleSilhouette,
} from '../src/ui/icons';
import { AI_DIFFICULTY_PROFILES, computeAiInput } from '../src/game/ai';
import {
  applyBumpImpulses,
  computeDriftChargeRate,
  FIXED_DT,
  getSpectrumEffects,
  RAMP_LENGTH,
  stepRacerPhysics,
  TRACK_BARRIER_MARGIN,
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

  it('ensures all 10 drivers, 15 unique vehicle abilities, and 3-part rig combos preserve 28 stat points', () => {
    expect(CHARACTER_LIST).toHaveLength(10);
    for (const charDef of CHARACTER_LIST) {
      expect(VEHICLES[charDef.defaultVehicle]).toBeDefined();
    }

    expect(VEHICLE_LIST).toHaveLength(15);
    expect(new Set(VEHICLE_LIST.map((v) => v.abilityId)).size).toBe(15);

    for (const vehicle of VEHICLE_LIST) {
      const baseSum =
        vehicle.stats.speed +
        vehicle.stats.accel +
        vehicle.stats.handling +
        vehicle.stats.power +
        vehicle.stats.boost;
      expect(baseSum).toBe(28);

      for (const wheels of WHEEL_PART_LIST) {
        for (const wing of WING_PART_LIST) {
          const eff = computeVehicleStats(vehicle.id, { wheels, wing, trim: 'signature' });
          const effSum = eff.speed + eff.accel + eff.handling + eff.power + eff.boost;
          expect(effSum).toBe(28);
        }
      }
    }
  });

  it('applies distinct gameplay effects across v0.6 vehicle abilities', () => {
    // 1. seam_resonance boosts Seam Graze charge rate to +55%
    const seamRacer = makeTestRacer({ driftDir: 1, abilityId: 'seam_resonance' });
    const seamBase = computeDriftChargeRate({
      racer: seamRacer,
      steer: 0,
      isSeamGrazing: false,
      mutator: DIMENSIONS.base.mutator,
    });
    const seamGraze = computeDriftChargeRate({
      racer: seamRacer,
      steer: 0,
      isSeamGrazing: true,
      mutator: DIMENSIONS.base.mutator,
    });
    expect(seamGraze / seamBase).toBeCloseTo(1.55, 4);

    // 2. offroad_nomad resists Fatamorgana lateral wind push
    const track = new TrackGeometryModel(TRACKS.lembah_prisma);
    const settings = createDefaultSettings();
    settings.steerAssist = false;

    const windZero = makeTestRacer({ s: 50, d: 0, speed: 50 });
    stepRacerPhysics({
      racer: windZero,
      input: { throttle: 1, brake: 0, steer: 0, driftHeld: false, driftJustPressed: false, useItemJustPressed: false },
      track,
      settings,
      mutator: { ...DIMENSIONS.fatamorgana.mutator, windStrength: 0 },
      beatPhase: 0,
      raceTimeSec: 1.0,
      rubberBandBonus: 0,
      hazards: [],
      fragmenPickups: [],
      itemBoxes: [],
      totalLaps: 3,
      dt: FIXED_DT,
    });

    const windNormal = makeTestRacer({ s: 50, d: 0, speed: 50 });
    const windNomad = makeTestRacer({ s: 50, d: 0, speed: 50, abilityId: 'offroad_nomad' });
    for (const r of [windNormal, windNomad]) {
      stepRacerPhysics({
        racer: r,
        input: { throttle: 1, brake: 0, steer: 0, driftHeld: false, driftJustPressed: false, useItemJustPressed: false },
        track,
        settings,
        mutator: DIMENSIONS.fatamorgana.mutator,
        beatPhase: 0,
        raceTimeSec: 1.0,
        rubberBandBonus: 0,
        hazards: [],
        fragmenPickups: [],
        itemBoxes: [],
        totalLaps: 3,
        dt: FIXED_DT,
      });
    }
    expect(Math.abs(windNormal.d - windZero.d)).toBeGreaterThan(0.05);
    expect(windNomad.d).toBeCloseTo(windZero.d, 10);

    // 3. starlight_top grants +6% top speed & aura glow when fragmen >= 15
    const stdTop = makeTestRacer({ s: 50, speed: 59, fragmen: 15 });
    const starTop = makeTestRacer({ s: 50, speed: 59, fragmen: 15, abilityId: 'starlight_top' });
    for (let i = 0; i < 30; i++) {
      for (const r of [stdTop, starTop]) {
        stepRacerPhysics({
          racer: r,
          input: { throttle: 1, brake: 0, steer: 0, driftHeld: false, driftJustPressed: false, useItemJustPressed: false },
          track,
          settings,
          mutator: DIMENSIONS.base.mutator,
          beatPhase: 0,
          raceTimeSec: 1.0 + i * FIXED_DT,
          rubberBandBonus: 0,
          hazards: [],
          fragmenPickups: [],
          itemBoxes: [],
          totalLaps: 3,
          dt: FIXED_DT,
        });
      }
    }
    expect(starTop.abilityGlowTimer ?? 0).toBeGreaterThan(0);
    expect(starTop.speed).toBeGreaterThan(stdTop.speed + 1.0);

    // 4. crystal_siphon pulls Fragmen +2.2m further and triggers boost on every 5th Shard
    const siphonRacer = makeTestRacer({
      s: 50,
      d: 0,
      fragmen: 4,
      scoreFragmen: 4,
      abilityId: 'crystal_siphon',
      siphonCounter: 4,
    });
    const farFrag = [{ id: 77, s: 50, d: 4.5, active: true, respawnTimer: 0 }];
    const siphonEvt = stepRacerPhysics({
      racer: siphonRacer,
      input: { throttle: 0, brake: 0, steer: 0, driftHeld: false, driftJustPressed: false, useItemJustPressed: false },
      track,
      settings,
      mutator: DIMENSIONS.base.mutator,
      beatPhase: 0,
      raceTimeSec: 1.0,
      rubberBandBonus: 0,
      hazards: [],
      fragmenPickups: farFrag,
      itemBoxes: [],
      totalLaps: 3,
      dt: FIXED_DT,
    });
    expect(farFrag[0].active).toBe(false);
    expect(siphonEvt.fragmenCollected).toBe(1);
    expect(siphonEvt.abilityTriggered).toBe('crystal_siphon');
    expect(siphonRacer.siphonCounter).toBe(0);
    expect(siphonRacer.boostTimer).toBeGreaterThanOrEqual(0.65);
    expect(siphonRacer.calloutKey).toBe('ability_crystal_siphon');

    // 5. juggernaut_ram pushes rivals much harder with minimal self-recoil
    const equalStats = { speed: 6, accel: 5, handling: 5, power: 6, boost: 6 };
    const ramRacer = makeTestRacer({
      id: 'ram_0',
      s: 60,
      d: 0.4,
      abilityId: 'juggernaut_ram',
      stats: { ...equalStats },
    });
    const normalRacer = makeTestRacer({
      id: 'norm_0',
      s: 60,
      d: -0.4,
      stats: { ...equalStats },
    });
    applyBumpImpulses([ramRacer, normalRacer], track);
    const ramShift = Math.abs(ramRacer.d - 0.4);
    const normalShift = Math.abs(normalRacer.d + 0.4);
    expect(normalShift).toBeGreaterThan(ramShift * 3);
    expect(ramRacer.calloutKey).toBe('ability_juggernaut_ram');
  });

  it('provides unique non-cliche English names and bespoke SVG artwork across all drivers, vehicles, and worlds', () => {
    const enTr = t('en');
    const idTr = t('id');
    const seenNames = new Set<string>();

    for (const c of CHARACTER_LIST) {
      const enName = getCharacterName('en', c.id);
      const idName = getCharacterName('id', c.id);
      expect(enName.length).toBeGreaterThan(2);
      expect(enName).toBe(idName);
      expect(seenNames.has(enName)).toBe(false);
      seenNames.add(enName);
      expect(enTr.characters[c.id].callsign.length).toBeGreaterThan(2);
      expect(idTr.characters[c.id].title.length).toBeGreaterThan(2);

      const crest = renderCharacterEmblem(c.id, c.primaryColor, c.visorColor);
      expect(crest).toContain('<svg');
      expect(crest).toContain('</svg>');
    }
    expect(seenNames.size).toBe(10);

    for (const tk of TRACK_LIST) {
      const art = renderTrackHorizonArt(tk.biome, '#3dd6f5');
      expect(art).toContain('<svg');
      expect(art).toContain('world-art-svg');
    }

    for (const arch of Object.values(VEHICLE_ARCHETYPES)) {
      const blueprint = renderVehicleSilhouette(arch.id, '#3dd6f5');
      expect(blueprint).toContain('<svg');
      const radar = renderStatRadarSvg(arch.stats, '#3dd6f5', '#fff6da', enTr.statLabels);
      expect(radar).toContain('stat-radar-svg');
      expect(radar).toContain('<polygon');
    }
  });

  it('enforces English v0.9 defaults and complete CrossWorlds visual asset mappings', () => {
    const settings = createDefaultSettings();
    expect(settings.language).toBe('en');

    const enTr = t('en');
    const archValues = Object.values(enTr.archetypes).join(' ').toLowerCase();
    expect(archValues).not.toMatch(/\b(lesat|sentak|lincah|kokoh|dorong)\b/);

    for (const tk of TRACK_LIST) {
      expect(WORLD_ART_ASSETS[tk.id]).toMatch(/assets\/worlds\/.+\.png$/);
    }
    for (const ch of CHARACTER_LIST) {
      expect(RACER_PORTRAIT_ASSETS[ch.id]).toMatch(/assets\/racers\/.+\.png$/);
    }
    expect(UI_ASSETS.heroKeyArt).toMatch(/assets\/ui\/hero_keyart\.png$/);
    expect(UI_ASSETS.travelRingFlare).toMatch(/assets\/ui\/travel_ring_flare\.png$/);
  });

  it('prevents karts from leaving the arena across hard track guardrails and after bump impulses', () => {
    const track = new TrackGeometryModel(TRACKS.lembah_prisma);
    const settings = createDefaultSettings();
    settings.steerAssist = false;
    const frame = track.sampleFrame(50, 'main');
    const halfWidth = frame.width * 0.5;
    const barrierLimit = halfWidth + TRACK_BARRIER_MARGIN;

    const racer = makeTestRacer({ s: 50, d: halfWidth, headingOffset: 0.48, speed: 52 });
    let sawWallHit = false;
    for (let i = 0; i < 20; i++) {
      const evt = stepRacerPhysics({
        racer,
        input: { throttle: 1, brake: 0, steer: 1, driftHeld: false, driftJustPressed: false, useItemJustPressed: false },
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
      if (evt.wallHit) sawWallHit = true;
      expect(Math.abs(racer.d)).toBeLessThanOrEqual(barrierLimit + 1e-6);
    }
    expect(sawWallHit).toBe(true);

    const a = makeTestRacer({ id: 'a', s: 50, d: barrierLimit - 0.1, stats: { speed: 6, accel: 5, handling: 5, power: 4, boost: 6 } });
    const b = makeTestRacer({ id: 'b', s: 50, d: barrierLimit - 1.1, abilityId: 'juggernaut_ram', stats: { speed: 6, accel: 5, handling: 5, power: 8, boost: 6 } });
    applyBumpImpulses([a, b], track);
    expect(Math.abs(a.d)).toBeLessThanOrEqual(barrierLimit + 1e-6);
  });

  it('climbs sloped glider ramps continuously, launches airborne with glider wings, and lands cleanly', () => {
    const track = new TrackGeometryModel(TRACKS.lembah_prisma);
    const settings = createDefaultSettings();
    settings.steerAssist = false;
    const trackLen = track.mainSpline.totalLength;
    const firstRamp = TRACKS.lembah_prisma.ramps[0];
    const entryS = firstRamp.fraction * trackLen - RAMP_LENGTH * 0.5 - 4;
    const racer = makeTestRacer({
      s: entryS,
      d: firstRamp.lateralFraction * 9.5,
      speed: 52,
      vy: 2.5,
      height: 0.2,
    });

    let maxClimbPitch = 0;
    let launched = false;
    let maxHeight = 0;
    let maxGliderBlend = 0;
    let landed = false;

    for (let i = 0; i < 160; i++) {
      const evt = stepRacerPhysics({
        racer,
        input: { throttle: 1, brake: 0, steer: 0, driftHeld: false, driftJustPressed: false, useItemJustPressed: false },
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
      maxClimbPitch = Math.max(maxClimbPitch, racer.rampPitch ?? 0);
      maxHeight = Math.max(maxHeight, racer.height);
      maxGliderBlend = Math.max(maxGliderBlend, racer.gliderBlend);
      if (evt.rampLaunched) launched = true;
      if (evt.landedFromJump) landed = true;
    }

    expect(maxClimbPitch).toBeGreaterThan(0.15);
    expect(launched).toBe(true);
    expect(maxHeight).toBeGreaterThan(5.0);
    expect(maxGliderBlend).toBeGreaterThan(0.5);
    expect(landed).toBe(true);
  });

  it('defaults steerAssist to false, carries real outward inertia on curves, detects meter-based pads, and keeps AI cornering cleanly', () => {
    const settings = createDefaultSettings();
    expect(settings.steerAssist).toBe(false);
    expect(settings.commentatorEnabled).toBe(true);
    expect(settings.commentatorProvider).toBe('browser');

    const track = new TrackGeometryModel(TRACKS.lembah_prisma);
    const trackLen = track.mainSpline.totalLength;

    // Pick a sustained curve segment with meaningful curvature
    const curveSample = track.mainSpline.samples.find((samp) => samp.s > 300 && Math.abs(samp.curvature) > 0.009);
    expect(curveSample).toBeDefined();
    const curveS = curveSample!.s;
    const curveSign = Math.sign(curveSample!.curvature);

    const noSteer = makeTestRacer({ s: curveS, d: 0, speed: 54 });
    const withSteer = makeTestRacer({ s: curveS, d: 0, speed: 54 });

    for (let i = 0; i < 70; i++) {
      stepRacerPhysics({
        racer: noSteer,
        input: { throttle: 1, brake: 0, steer: 0, driftHeld: false, driftJustPressed: false, useItemJustPressed: false },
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
      stepRacerPhysics({
        racer: withSteer,
        input: {
          throttle: 1,
          brake: 0,
          steer: -curveSign * 0.35,
          driftHeld: false,
          driftJustPressed: false,
          useItemJustPressed: false,
        },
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

    // Without steering, kart pushes strongly outward into the outside of the turn (+curvature -> +d outside)
    expect(Math.sign(noSteer.d)).toBe(curveSign);
    expect(Math.abs(noSteer.d)).toBeGreaterThan(3.5);
    expect(Math.abs(withSteer.d)).toBeLessThan(Math.abs(noSteer.d));

    // Meter-based boost pad detection on 6km track
    const pad0 = TRACKS.lembah_prisma.boostPads[0];
    const padS = pad0.fraction * trackLen;
    const padFrame = track.sampleFrame(padS, 'main');
    const padD = pad0.lateralFraction * (padFrame.width * 0.5);

    const beforePad = makeTestRacer({ s: padS - 40, d: padD, speed: 50, boostTimer: 0 });
    const beforeEvt = stepRacerPhysics({
      racer: beforePad,
      input: { throttle: 1, brake: 0, steer: 0, driftHeld: false, driftJustPressed: false, useItemJustPressed: false },
      track,
      settings,
      mutator: DIMENSIONS.base.mutator,
      beatPhase: 0,
      raceTimeSec: 1,
      rubberBandBonus: 0,
      hazards: [],
      fragmenPickups: [],
      itemBoxes: [],
      totalLaps: 3,
      dt: FIXED_DT,
    });
    expect(beforeEvt.boostPadHit).toBe(false);

    const onPad = makeTestRacer({ s: padS, d: padD, speed: 50, boostTimer: 0 });
    const onEvt = stepRacerPhysics({
      racer: onPad,
      input: { throttle: 1, brake: 0, steer: 0, driftHeld: false, driftJustPressed: false, useItemJustPressed: false },
      track,
      settings,
      mutator: DIMENSIONS.base.mutator,
      beatPhase: 0,
      raceTimeSec: 1,
      rubberBandBonus: 0,
      hazards: [],
      fragmenPickups: [],
      itemBoxes: [],
      totalLaps: 3,
      dt: FIXED_DT,
    });
    expect(onEvt.boostPadHit).toBe(true);

    // AI carves sustained mega-track curve cleanly under curvature physics
    const aiRacer = makeTestRacer({
      id: 'ai_1',
      isHuman: false,
      humanIndex: -1,
      s: curveS,
      d: 0,
      speed: 50,
      aiSkill: AI_DIFFICULTY_PROFILES.normal.skill,
      aiAggression: AI_DIFFICULTY_PROFILES.normal.aggression,
    });
    for (let i = 0; i < 150; i++) {
      const aiInput = computeAiInput({
        racer: aiRacer,
        allRacers: [aiRacer],
        track,
        hazards: [],
        dt: FIXED_DT,
      });
      stepRacerPhysics({
        racer: aiRacer,
        input: aiInput,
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
    const aiFrame = track.sampleFrame(aiRacer.s, 'main');
    expect(aiRacer.speed).toBeGreaterThan(30);
    expect(Math.abs(aiRacer.d)).toBeLessThan(aiFrame.width * 0.5 + 0.05);
  });

  it('never auto-turns out of sharp hairpins, scrubs wall-scrape speed, supports Frenet arc-length, multi-trick stunts, and Cross-Boost Overdrive', () => {
    const specTrack = new TrackGeometryModel(TRACKS.menara_spektrum);
    const settings = createDefaultSettings();
    settings.steerAssist = false;

    // Locate sharpest corner on Spectrum Spire
    let sharpest = specTrack.mainSpline.samples[0];
    for (const samp of specTrack.mainSpline.samples) {
      if (Math.abs(samp.curvature) > Math.abs(sharpest.curvature)) {
        sharpest = samp;
      }
    }
    expect(Math.abs(sharpest.curvature)).toBeGreaterThan(0.02);
    const curveSign = Math.sign(sharpest.curvature);
    const entryS = ((sharpest.s - 20) + specTrack.mainSpline.totalLength) % specTrack.mainSpline.totalLength;

    const wallScraper = makeTestRacer({ s: entryS, d: 0, speed: 54 });
    const manualDrifter = makeTestRacer({ s: entryS, d: 0, speed: 54 });

    for (let i = 0; i < 95; i++) {
      stepRacerPhysics({
        racer: wallScraper,
        input: { throttle: 1, brake: 0, steer: 0, driftHeld: false, driftJustPressed: false, useItemJustPressed: false },
        track: specTrack,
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

      const curSamp = specTrack.sampleFrame(manualDrifter.s, 'main');
      const targetSteer = -Math.sign(curSamp.curvature || curveSign) * 0.52;
      stepRacerPhysics({
        racer: manualDrifter,
        input: {
          throttle: 1,
          brake: i > 10 && i < 32 ? 0.35 : 0,
          steer: i === 0 ? -curveSign * 0.6 : targetSteer,
          driftHeld: Math.abs(curSamp.curvature) > 0.006,
          driftJustPressed: i === 0,
          useItemJustPressed: false,
        },
        track: specTrack,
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

    // Unsteered kart slams outer barrier, scrubs speed heavily, and never auto-flips heading inward
    expect(Math.sign(wallScraper.d)).toBe(curveSign);
    expect(wallScraper.headingOffset * curveSign).toBeGreaterThan(0);
    expect(wallScraper.speed).toBeLessThan(35);
    expect(manualDrifter.speed).toBeGreaterThan(wallScraper.speed + 8);

    // Frenet metric: inner apex racer advances further ds than outer-lane racer at same speed
    const apexS = ((sharpest.s - 5) + specTrack.mainSpline.totalLength) % specTrack.mainSpline.totalLength;
    const inner = makeTestRacer({ s: apexS, d: -curveSign * 7, speed: 50 });
    const outer = makeTestRacer({ s: apexS, d: curveSign * 7, speed: 50 });
    stepRacerPhysics({
      racer: inner,
      input: { throttle: 1, brake: 0, steer: 0, driftHeld: false, driftJustPressed: false, useItemJustPressed: false },
      track: specTrack,
      settings,
      mutator: DIMENSIONS.base.mutator,
      beatPhase: 0,
      raceTimeSec: 1,
      rubberBandBonus: 0,
      hazards: [],
      fragmenPickups: [],
      itemBoxes: [],
      totalLaps: 3,
      dt: FIXED_DT,
    });
    stepRacerPhysics({
      racer: outer,
      input: { throttle: 1, brake: 0, steer: 0, driftHeld: false, driftJustPressed: false, useItemJustPressed: false },
      track: specTrack,
      settings,
      mutator: DIMENSIONS.base.mutator,
      beatPhase: 0,
      raceTimeSec: 1,
      rubberBandBonus: 0,
      hazards: [],
      fragmenPickups: [],
      itemBoxes: [],
      totalLaps: 3,
      dt: FIXED_DT,
    });
    expect(inner.s - apexS).toBeGreaterThan(outer.s - apexS);

    // Multi-trick aerial stunt chain + boosted landing
    const stuntRacer = makeTestRacer({ s: 120, isAirborne: true, height: 11, vy: 5, speed: 50 });
    let tricksDone = 0;
    let landingTriggered = false;
    for (let i = 0; i < 120; i++) {
      const pressTrick = i === 1 || i === 30 || i === 58;
      const evt = stepRacerPhysics({
        racer: stuntRacer,
        input: {
          throttle: 1,
          brake: 0,
          steer: 0,
          driftHeld: false,
          driftJustPressed: pressTrick,
          useItemJustPressed: false,
        },
        track: specTrack,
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
      if (evt.airTrickTriggered) tricksDone = evt.airTrickCount;
      if (evt.landedFromJump) landingTriggered = true;
    }
    expect(tricksDone).toBe(3);
    expect(landingTriggered).toBe(true);
    expect(stuntRacer.boostStrength).toBeGreaterThanOrEqual(0.35);

    // Cross-Boost Overdrive triggers cleanly at 100 charge
    const ovRacer = makeTestRacer({ s: 50, speed: 50, overdriveCharge: 100 });
    const ovEvt = stepRacerPhysics({
      racer: ovRacer,
      input: {
        throttle: 1,
        brake: 0,
        steer: 0,
        driftHeld: false,
        driftJustPressed: false,
        useItemJustPressed: false,
        overdriveJustPressed: true,
      },
      track: specTrack,
      settings,
      mutator: DIMENSIONS.base.mutator,
      beatPhase: 0,
      raceTimeSec: 1,
      rubberBandBonus: 0,
      hazards: [],
      fragmenPickups: [],
      itemBoxes: [],
      totalLaps: 3,
      dt: FIXED_DT,
    });
    expect(ovEvt.overdriveActivated).toBe(true);
    expect(ovRacer.overdriveCharge).toBe(0);
    expect(ovRacer.overdriveTimer).toBeGreaterThan(2.0);
    expect(ovRacer.boostStrength).toBeCloseTo(0.42, 3);
    expect(ovRacer.calloutKey).toBe('cross_overdrive');
  });
});
