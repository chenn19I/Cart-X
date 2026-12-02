import { DIMENSIONS } from '../data/dimensions';
import { LENS_TIER_MULTIPLIER } from '../data/lenses';
import { applyStunToRacer } from './itemSystem';
import { signedDistanceDiff, TrackGeometryModel } from './spline';
import type {
  AccessibilitySettings,
  DimensionId,
  DimensionMutator,
  HazardInstance,
  RacerInput,
  RacerState,
  VehicleAbilityId,
} from './types';

export const FIXED_DT = 1 / 60;
export const TRACK_BARRIER_MARGIN = 0.15;
export const RAMP_LENGTH = 12.0;
export const RAMP_HALF_WIDTH = 4.7;
export const RAMP_LIP_HEIGHT = 2.65;

export const DRIFT_THRESHOLDS = {
  lv1: 0.8,
  lv2: 1.6,
  lv3: 2.6,
} as const;

export const MINI_TURBO_TABLE = {
  1: { bonus: 0.2, duration: 0.6 },
  2: { bonus: 0.28, duration: 1.0 },
  3: { bonus: 0.35, duration: 1.5 },
} as const;

export interface SpectrumEffectSummary {
  driftMult: number;
  boostPadDurationMult: number;
  jumpMult: number;
  airControlMult: number;
  airTrickBonus: number;
  gliderSpeedBonus: number;
  gripOffset: number;
  kawahHazardImmunity: boolean;
}

/**
 * v0.3 2-Layer Spectrum Lens model:
 * - Universal small passive always active on all laps/dimensions
 * - Strong resonance bonus when activeDimension matches lens affinity
 */
export function getSpectrumEffects(
  racer: Pick<RacerState, 'loadout' | 'lensTiers' | 'activeDimension'>,
): SpectrumEffectSummary {
  const specId = racer.loadout.spektrum;
  const tierMult = LENS_TIER_MULTIPLIER[racer.lensTiers[specId]];
  const dim = racer.activeDimension;

  const res: SpectrumEffectSummary = {
    driftMult: 1.0,
    boostPadDurationMult: 1.0,
    jumpMult: 1.0,
    airControlMult: 1.0,
    airTrickBonus: 0,
    gliderSpeedBonus: 0,
    gripOffset: 0,
    kawahHazardImmunity: false,
  };

  switch (specId) {
    case 'afinitas_glasir':
      res.driftMult += 0.06 * tierMult;
      if (dim === 'glasir') res.gripOffset += 0.25;
      break;
    case 'afinitas_kawah':
      res.boostPadDurationMult += 0.08 * tierMult;
      if (dim === 'kawah') res.kawahHazardImmunity = true;
      break;
    case 'afinitas_lumut':
      res.jumpMult += 0.08 * tierMult;
      if (dim === 'lumut') res.airTrickBonus += 0.35 * tierMult;
      break;
    case 'afinitas_hampa':
      res.airControlMult += 0.12 * tierMult;
      if (dim === 'hampa') res.gliderSpeedBonus += 0.2 * tierMult;
      break;
  }

  return res;
}

export function getEffectiveMutator(dim: DimensionId, isPeakBiasLap3: boolean): DimensionMutator {
  const base = DIMENSIONS[dim].mutator;
  if (!isPeakBiasLap3) return base;
  // Lap 3 Bias Puncak blends 60% of dimension mutator energy with overdrive boost pads
  return {
    boostPadDurationMult: Math.max(1.15, base.boostPadDurationMult),
    gripMult: 1 + (base.gripMult - 1) * 0.5,
    driftChargeMult: Math.max(1.08, base.driftChargeMult),
    jumpHeightMult: Math.max(1.05, base.jumpHeightMult),
    airTrickBoostMult: Math.max(1.15, base.airTrickBoostMult),
    gravityMult: 1 + (base.gravityMult - 1) * 0.6,
    airControlMult: Math.max(1.1, base.airControlMult),
    windStrength: base.windStrength * 0.6,
    beatSyncBoost: base.beatSyncBoost,
  };
}

export function computeDriftChargeRate(params: {
  racer: Pick<RacerState, 'driftDir' | 'loadout' | 'lensTiers' | 'activeDimension' | 'abilityId'>;
  steer: number;
  isSeamGrazing: boolean;
  mutator: DimensionMutator;
}): number {
  const { racer, steer, isSeamGrazing, mutator } = params;
  let rate = 1.0;

  // Steering into the drift tightens arc and charges faster
  if (steer * racer.driftDir > 0.2) {
    rate *= 1.25;
  } else if (steer * racer.driftDir < -0.2) {
    rate *= 0.85;
  }

  // v0.3 Seam Graze mechanic (+55% with Prisma Monolit Seam Resonance)
  if (isSeamGrazing) {
    rate *= racer.abilityId === 'seam_resonance' ? 1.55 : 1.35;
  }

  // Mutator (Glasir +15%)
  rate *= mutator.driftChargeMult;

  // Lens Laju: Pengisi Cepat
  if (racer.loadout.laju === 'pengisi_cepat') {
    const tierMult = LENS_TIER_MULTIPLIER[racer.lensTiers.pengisi_cepat];
    rate *= 1 + 0.25 * tierMult;
  }

  // Spectrum passive
  rate *= getSpectrumEffects(racer).driftMult;

  return rate;
}

export interface PhysicsStepEvents {
  achievedMiniTurboLevel: 0 | 1 | 2 | 3;
  seamGrazeTriggered: boolean;
  airTrickTriggered: boolean;
  airTrickCount: number;
  boostPadHit: boolean;
  rampLaunched: boolean;
  wallHit: boolean;
  hazardHit: boolean;
  landedFromJump: boolean;
  overdriveActivated: boolean;
  abilityTriggered: VehicleAbilityId | null;
  lapCompleted: number | null;
  crossedPrismaGate: boolean;
  fragmenCollected: number;
}

export function stepRacerPhysics(params: {
  racer: RacerState;
  input: RacerInput;
  track: TrackGeometryModel;
  settings: AccessibilitySettings;
  mutator: DimensionMutator;
  beatPhase: number; // 0..1 musical beat phase for Sirkuit
  raceTimeSec: number;
  rubberBandBonus: number; // 0..0.08 for trailing AI only
  hazards: HazardInstance[];
  fragmenPickups: { id: number; s: number; d: number; active: boolean; respawnTimer: number }[];
  itemBoxes: { id: number; s: number; d: number; active: boolean; respawnTimer: number }[];
  totalLaps: number;
  dt: number;
  onPickupItemBox?: (racer: RacerState) => void;
}): PhysicsStepEvents {
  const {
    racer,
    input,
    track,
    settings,
    mutator,
    beatPhase,
    raceTimeSec,
    rubberBandBonus,
    hazards,
    fragmenPickups,
    itemBoxes,
    totalLaps,
    dt,
    onPickupItemBox,
  } = params;

  const events: PhysicsStepEvents = {
    achievedMiniTurboLevel: 0,
    seamGrazeTriggered: false,
    airTrickTriggered: false,
    airTrickCount: 0,
    boostPadHit: false,
    rampLaunched: false,
    wallHit: false,
    hazardHit: false,
    landedFromJump: false,
    overdriveActivated: false,
    abilityTriggered: null,
    lapCompleted: null,
    crossedPrismaGate: false,
    fragmenCollected: 0,
  };

  if (racer.calloutTimer > 0) {
    racer.calloutTimer = Math.max(0, racer.calloutTimer - dt);
    if (racer.calloutTimer === 0) racer.calloutKey = null;
  }
  if ((racer.abilityGlowTimer ?? 0) > 0) {
    racer.abilityGlowTimer = Math.max(0, (racer.abilityGlowTimer ?? 0) - dt);
  }
  if (racer.shieldTimer > 0) {
    racer.shieldTimer = Math.max(0, racer.shieldTimer - dt);
  }
  if ((racer.mirrorTimer ?? 0) > 0) {
    racer.mirrorTimer = Math.max(0, racer.mirrorTimer! - dt);
  }
  if ((racer.magnetTimer ?? 0) > 0) {
    racer.magnetTimer = Math.max(0, racer.magnetTimer! - dt);
  }
  if ((racer.mistTimer ?? 0) > 0) {
    racer.mistTimer = Math.max(0, racer.mistTimer! - dt);
  }
  if ((racer.lapDeltaTimer ?? 0) > 0) {
    racer.lapDeltaTimer = Math.max(0, racer.lapDeltaTimer! - dt);
  }
  if ((racer.overdriveTimer ?? 0) > 0) {
    racer.overdriveTimer = Math.max(0, (racer.overdriveTimer ?? 0) - dt);
  }
  if ((racer.airTrickCooldown ?? 0) > 0) {
    racer.airTrickCooldown = Math.max(0, (racer.airTrickCooldown ?? 0) - dt);
  }
  racer.suspensionDip = (racer.suspensionDip ?? 0) * Math.max(0, 1 - 11 * dt);

  const addOverdrive = (amt: number): void => {
    if ((racer.overdriveTimer ?? 0) <= 0) {
      racer.overdriveCharge = Math.min(100, (racer.overdriveCharge ?? 0) + amt);
    }
  };

  const spectrum = getSpectrumEffects(racer);
  const spline = track.getSpline(racer.activeFork);
  const trackLen = spline.totalLength;
  const frame = spline.sampleAtDistance(racer.s);
  const halfWidth = frame.width * 0.5;

  // Check Lap-3 Prism Shortcut entry / tracking
  const sc = track.def.shortcut;
  const scStartS = sc.startFraction * trackLen;
  const scEndS = sc.endFraction * trackLen;
  const scSideSign = sc.lateralOffset >= 0 ? 1 : -1;
  if (racer.lap >= 3 && !racer.onShortcut && !racer.finished) {
    const nearMouth = Math.abs(signedDistanceDiff(racer.s, scStartS, trackLen)) < 14;
    const onInnerEdge = racer.d * scSideSign > halfWidth * 0.25 && Math.abs(racer.d) <= halfWidth + 2;
    if (nearMouth && onInnerEdge) {
      racer.onShortcut = true;
      racer.boostTimer = Math.max(racer.boostTimer, 1.0);
      racer.boostStrength = Math.max(racer.boostStrength, 0.25);
    }
  }

  // Controls + Assists
  const rawThrottle = racer.isHuman && settings.autoGas ? Math.max(input.throttle, 1.0) : input.throttle;
  let steerInput = input.steer;
  if (racer.isHuman && settings.steerAssist && !racer.onShortcut) {
    // Gentle steer assist pulling inward when dangerously close to off-road boundary
    if (Math.abs(racer.d) > halfWidth * 0.85) {
      const pullIn = -Math.sign(racer.d) * 0.35;
      steerInput = Math.max(-1, Math.min(1, steerInput + pullIn));
    }
  }
  racer.steerVisual += (steerInput - racer.steerVisual) * Math.min(1, 12 * dt);

  // Spin out recovery
  const stunned = racer.spinOutTimer > 0;
  if (racer.spinOutTimer > 0) {
    racer.spinOutTimer = Math.max(0, racer.spinOutTimer - dt);
  }

  // Cross-Boost Overdrive activation at 100% meter
  if (input.overdriveJustPressed && (racer.overdriveCharge ?? 0) >= 100 && !stunned) {
    racer.overdriveCharge = 0;
    racer.overdriveTimer = 2.6;
    racer.boostTimer = Math.max(racer.boostTimer, 2.6);
    racer.boostStrength = Math.max(racer.boostStrength, 0.42);
    racer.abilityGlowTimer = Math.max(racer.abilityGlowTimer ?? 0, 2.6);
    racer.calloutKey = 'cross_overdrive';
    racer.calloutTimer = 2.0;
    events.overdriveActivated = true;
  }

  // Stat scaling & vehicle passive abilities
  const ability = racer.abilityId;
  const baseMaxSpeed = 51 + (racer.stats.speed - 4) * 1.55; // 51..57.2 m/s
  const fragmenBonus = Math.min(30, racer.fragmen) * 0.0035; // up to +10.5%
  const offRoad = !racer.isAirborne && !racer.onShortcut && Math.abs(racer.d) > halfWidth - 0.55;
  const offRoadPenalty = ability === 'offroad_nomad' ? 0.89 : ability === 'frost_carve' ? 0.84 : 0.68;
  const offRoadMult = offRoad && racer.boostTimer <= 0 ? offRoadPenalty : 1.0;

  if (racer.boostTimer > 0) {
    racer.boostTimer = Math.max(0, racer.boostTimer - dt);
    if (racer.boostTimer === 0) racer.boostStrength = 0;
  }

  const boostMult = 1 + (racer.boostTimer > 0 ? racer.boostStrength * (1 + (racer.stats.boost - 5) * 0.03) : 0);
  const gliderBonus = racer.isAirborne
    ? 1 + spectrum.gliderSpeedBonus + (ability === 'zephyr_glide' ? 0.18 : 0)
    : 1;
  if (ability === 'zephyr_glide' && racer.isAirborne) {
    racer.abilityGlowTimer = Math.max(racer.abilityGlowTimer ?? 0, 0.25);
  }
  const starlightMult = ability === 'starlight_top' && racer.fragmen >= 15 ? 1.06 : 1.0;
  if (starlightMult > 1.0) {
    racer.abilityGlowTimer = Math.max(racer.abilityGlowTimer ?? 0, 0.25);
  }
  const targetMaxSpeed =
    baseMaxSpeed * (1 + fragmenBonus + rubberBandBonus) * offRoadMult * boostMult * gliderBonus * starlightMult;

  // Acceleration / brake-drift / braking
  const snapBonus = ability === 'reef_snap' && racer.speed < targetMaxSpeed * 0.88 ? 1.25 : 1.0;
  const accelRate = (28 + racer.stats.accel * 2.8) * snapBonus;
  const isBrakeDrifting = !stunned && racer.isDrifting && input.brake > 0.15;
  if (stunned) {
    racer.speed = Math.max(8, racer.speed - 24 * dt);
  } else if (isBrakeDrifting) {
    racer.speed = Math.max(24, racer.speed - 16 * input.brake * dt);
  } else if (rawThrottle > 0.05) {
    if (racer.speed < targetMaxSpeed) {
      const boostKick = racer.boostTimer > 0 ? 2.2 : 1.0;
      racer.speed = Math.min(targetMaxSpeed, racer.speed + accelRate * rawThrottle * boostKick * dt);
    } else {
      racer.speed += (targetMaxSpeed - racer.speed) * Math.min(1, 3.2 * dt);
    }
  } else if (input.brake > 0.05) {
    racer.speed = Math.max(0, racer.speed - 44 * input.brake * dt);
  } else {
    racer.speed = Math.max(0, racer.speed - 14 * dt);
  }
  racer.isBraking = input.brake > 0.1 && racer.speed > 4 && !stunned;

  // Drift Initiation, Charging & Release (PRD 7.1)
  const wasSeamGrazing = racer.isSeamGrazing;
  racer.isSeamGrazing = false;

  if (!racer.isAirborne && !stunned) {
    if (!racer.isDrifting && input.driftHeld && Math.abs(steerInput) > 0.16 && racer.speed > baseMaxSpeed * 0.32) {
      racer.isDrifting = true;
      racer.driftDir = steerInput > 0 ? 1 : -1;
      racer.driftChargeSec = 0;
      racer.driftLevel = 0;
      racer.vy = Math.max(racer.vy, 3.2); // crisp initiation hop
      racer.suspensionDip = 0.14;
    } else if (racer.isDrifting) {
      if (!input.driftHeld || racer.speed < baseMaxSpeed * 0.22) {
        // Release Mini-Turbo!
        const lvl = racer.driftLevel;
        if (lvl !== 0) {
          const mt = MINI_TURBO_TABLE[lvl];
          const boostStatScale = 1 + (racer.stats.boost - 5) * 0.035;
          const beatDurScale = ability === 'beat_overdrive' ? 1.22 : 1.0;
          const solarBonusDur = ability === 'solar_flare' && lvl === 3 ? 0.45 : 0;
          const solarBonusStr = ability === 'solar_flare' && lvl === 3 ? 0.06 : 0;
          racer.boostTimer = Math.max(racer.boostTimer, mt.duration * boostStatScale * beatDurScale + solarBonusDur);
          racer.boostStrength = Math.max(racer.boostStrength, mt.bonus + solarBonusStr);
          if (ability === 'solar_flare' && lvl === 3) {
            events.abilityTriggered = 'solar_flare';
            racer.abilityGlowTimer = 1.8;
            racer.calloutKey = 'ability_solar_flare';
            racer.calloutTimer = 1.6;
          } else if (ability === 'beat_overdrive') {
            racer.abilityGlowTimer = Math.max(racer.abilityGlowTimer ?? 0, 1.2);
          }
          addOverdrive(lvl === 1 ? 12 : lvl === 2 ? 20 : 30);
          events.achievedMiniTurboLevel = lvl;
        }
        racer.isDrifting = false;
        racer.driftDir = 0;
        racer.driftChargeSec = 0;
        racer.driftLevel = 0;
      } else {
        // Check Seam Graze (within 2.4m of road Warp Seam edge)
        const nearEdge = Math.abs(racer.d) >= halfWidth - 2.4 && Math.abs(racer.d) <= halfWidth + 0.6;
        racer.isSeamGrazing = nearEdge;
        if (nearEdge && !wasSeamGrazing) {
          events.seamGrazeTriggered = true;
          racer.calloutKey = 'seam_graze';
          racer.calloutTimer = 1.1;
        }
        if (nearEdge && ability === 'seam_resonance') {
          racer.seamGrazeAccum = (racer.seamGrazeAccum ?? 0) + dt;
          if (racer.seamGrazeAccum >= 2.0) {
            racer.seamGrazeAccum -= 2.0;
            racer.fragmen = Math.min(30, racer.fragmen + 1);
            racer.scoreFragmen += 1;
            events.abilityTriggered = 'seam_resonance';
            racer.abilityGlowTimer = 1.1;
            racer.calloutKey = 'ability_seam_resonance';
            racer.calloutTimer = 1.2;
          }
        }

        const rate = computeDriftChargeRate({
          racer,
          steer: steerInput,
          isSeamGrazing: nearEdge,
          mutator,
        });
        racer.driftChargeSec += dt * rate;
        addOverdrive((8 + (nearEdge ? 10 : 0)) * dt);
        if (racer.driftChargeSec >= DRIFT_THRESHOLDS.lv3) racer.driftLevel = 3;
        else if (racer.driftChargeSec >= DRIFT_THRESHOLDS.lv2) racer.driftLevel = 2;
        else if (racer.driftChargeSec >= DRIFT_THRESHOLDS.lv1) racer.driftLevel = 1;
      }
    }
  } else if (
    !stunned &&
    racer.isAirborne &&
    input.driftJustPressed &&
    racer.height > 0.85 &&
    (racer.airTrickCount ?? 0) < 3 &&
    (racer.airTrickCooldown ?? 0) <= 0
  ) {
    // v1.3 Multi-Trick Aerial Stunt Chain (up to 3 tricks per flight)
    const count = (racer.airTrickCount ?? 0) + 1;
    const trickShards = ability === 'trick_ascend' ? 3 : 2;
    racer.airTrickCount = count;
    racer.airTrickUsed = true;
    racer.airTrickCooldown = 0.36;
    racer.airTrickTimer = 0.48;
    racer.fragmen = Math.min(30, racer.fragmen + trickShards);
    racer.scoreFragmen += trickShards;
    if (spectrum.airTrickBonus > 0) {
      racer.fragmen = Math.min(30, racer.fragmen + 1);
      racer.scoreFragmen += 1;
    }
    addOverdrive(16);
    if (ability === 'trick_ascend') {
      events.abilityTriggered = 'trick_ascend';
      racer.abilityGlowTimer = 1.5;
      racer.calloutKey = 'ability_trick_ascend';
    } else {
      racer.calloutKey = count >= 3 ? 'air_trick_x3' : count === 2 ? 'air_trick_x2' : 'air_trick';
    }
    racer.calloutTimer = 1.3;
    events.airTrickTriggered = true;
    events.airTrickCount = count;
  }

  if (racer.airTrickTimer > 0) {
    racer.airTrickTimer = Math.max(0, racer.airTrickTimer - dt);
  }

  // Turning & Lateral Dynamics (True Manual Cornering Authority — zero auto-steer)
  const handlingFactor = (0.86 + racer.stats.handling * 0.045) * (ability === 'frost_carve' && racer.isDrifting ? 1.12 : 1.0);
  const frostSlipFix = ability === 'frost_carve' && mutator.gripMult < 1 ? (1 - mutator.gripMult) * 0.5 : 0;
  const gripFactor = Math.max(0.55, mutator.gripMult + frostSlipFix + spectrum.gripOffset);
  const airTurnScale = racer.isAirborne
    ? 0.62 * mutator.airControlMult * spectrum.airControlMult * (ability === 'zephyr_glide' ? 1.35 : 1.0)
    : 1.0;

  let targetYawRate = 0;
  if (!stunned && !racer.onShortcut) {
    if (racer.isDrifting) {
      const brakeTighten = input.brake > 0.15 ? 1.24 : 1.0;
      const driftSteerBias = racer.driftDir * 0.58 + steerInput * 0.62;
      targetYawRate = driftSteerBias * 1.90 * handlingFactor * brakeTighten;
    } else {
      targetYawRate = steerInput * 1.92 * handlingFactor * airTurnScale;
    }
  }

  // Spline curvature (+ = left turn, - = right turn). Positive headingOffset turns right (+d).
  // Without active manual steering/drifting, full spline curvature builds headingOffset and pushes straight into outer wall!
  const maxHeading = 1.45;
  const forwardComp = Math.cos(racer.headingOffset);
  const arcMetric = Math.max(0.55, 1 + frame.curvature * racer.d);
  const vsEstimate = (racer.speed * forwardComp) / arcMetric;
  const curvatureCoupling = racer.isHuman && settings.steerAssist ? 0.52 : 1.0;

  racer.headingOffset += targetYawRate * dt;
  racer.headingOffset += frame.curvature * vsEstimate * curvatureCoupling * dt;
  // Gentle spline centering applies ONLY when steerAssist is explicitly enabled by human player
  if (racer.isHuman && settings.steerAssist && Math.abs(steerInput) < 0.08 && !racer.isDrifting) {
    racer.headingOffset *= Math.max(0, 1 - 1.35 * gripFactor * dt);
  }
  racer.headingOffset = Math.max(-maxHeading, Math.min(maxHeading, racer.headingOffset));

  // Wind push (Fatamorgana mutator — Offroad Nomad immune)
  const windLateral =
    mutator.windStrength > 0 && ability !== 'offroad_nomad'
      ? Math.sin(raceTimeSec * 1.35) * mutator.windStrength
      : 0;
  const driftSlip = racer.isDrifting && !racer.isAirborne ? -racer.driftDir * (1.35 / gripFactor) : 0;

  // Advance curvilinear (s, d) using true Frenet arc-length metric
  const prevS = racer.s;
  const prevD = racer.d;
  const ds = (racer.speed * Math.cos(racer.headingOffset) * dt) / arcMetric;
  const dd = (racer.speed * Math.sin(racer.headingOffset) + windLateral + driftSlip) * dt;

  if (racer.onShortcut) {
    // Guide smoothly along Lap 3 shortcut chord toward scEndS
    racer.s += Math.max(ds, racer.speed * 0.96 * dt);
    const scTotal = Math.max(10, scEndS - scStartS);
    const u = Math.max(0, Math.min(1, (racer.s - scStartS) / scTotal));
    const targetD = scSideSign * halfWidth * 0.34;
    racer.d += (targetD - racer.d) * Math.min(1, 5 * dt);
    racer.height = Math.sin(Math.PI * u) * 4.5;
    racer.vy = 0;
    if (racer.s >= scEndS) {
      racer.onShortcut = false;
      racer.height = 0;
    }
  } else {
    racer.s += ds;
    racer.d += dd;
  }

  // Non-auto-turning outer guardrail impact: clamps position, bleeds cornering speed smoothly over dt, preserves manual exit angle
  const barrierLimit = halfWidth + TRACK_BARRIER_MARGIN;
  if (!racer.onShortcut && Math.abs(racer.d) > barrierLimit) {
    const side = Math.sign(racer.d);
    const wasAtBarrier = Math.abs(prevD) >= barrierLimit - 0.08;
    racer.d = side * barrierLimit;
    if (racer.headingOffset * side > 0) {
      const impactAngle = Math.abs(racer.headingOffset);
      if (!wasAtBarrier && impactAngle > 0.14) {
        racer.speed = Math.max(15, racer.speed * Math.max(0.58, 1 - Math.sin(impactAngle) * 0.36));
      }
      const wallDragRate = 0.95 + Math.sin(impactAngle) * 1.65;
      racer.speed = Math.max(15, racer.speed - (18 + racer.speed * wallDragRate) * dt);
      // Wall reaction damps normal heading angle toward parallel, NEVER auto-turns inward toward the corner!
      racer.headingOffset = side * Math.max(0.04, impactAngle * Math.exp(-4.2 * dt));
    }
    events.wallHit = true;
  }

  // Continuous Sloped Wedge Ramp Climb, Takeoff & Glider Physics
  if (!racer.onShortcut) {
    let onRampSurface = false;
    const currSWrapped = ((racer.s % trackLen) + trackLen) % trackLen;
    const prevSWrapped = ((prevS % trackLen) + trackLen) % trackLen;

    for (const ramp of track.def.ramps) {
      const rampCenterS = ramp.fraction * trackLen;
      const rampStartS = ((rampCenterS - RAMP_LENGTH * 0.5) % trackLen + trackLen) % trackLen;
      const rampD = ramp.lateralFraction * halfWidth;
      if (Math.abs(racer.d - rampD) > RAMP_HALF_WIDTH) continue;

      const relS = signedDistanceDiff(currSWrapped, rampStartS, trackLen);
      const prevRelS = signedDistanceDiff(prevSWrapped, rampStartS, trackLen);
      const lipCrossed = prevRelS >= 0 && prevRelS < RAMP_LENGTH && relS >= RAMP_LENGTH;

      if (lipCrossed && !events.rampLaunched && racer.height <= RAMP_LIP_HEIGHT + 1.8 && racer.vy < 18.2) {
        const jumpMult = mutator.jumpHeightMult * spectrum.jumpMult;
        racer.vy = Math.max(19.0, racer.speed * 0.37) * jumpMult;
        racer.height = Math.max(racer.height, RAMP_LIP_HEIGHT + 0.15);
        racer.isAirborne = true;
        racer.airTrickUsed = false;
        racer.boostTimer = Math.max(racer.boostTimer, 1.25);
        racer.boostStrength = Math.max(racer.boostStrength, 0.28);
        racer.rampPitch = 0.36;
        events.rampLaunched = true;
        onRampSurface = false;
        break;
      }

      if (relS >= 0 && relS <= RAMP_LENGTH) {
        const surfaceH = (relS / RAMP_LENGTH) * RAMP_LIP_HEIGHT;
        if (racer.height <= surfaceH + 0.75 && racer.vy < 14.5) {
          racer.height = surfaceH;
          racer.vy = Math.max(0, racer.speed * (RAMP_LIP_HEIGHT / RAMP_LENGTH));
          racer.rampPitch = Math.atan2(RAMP_LIP_HEIGHT, RAMP_LENGTH);
          racer.isAirborne = false;
          onRampSurface = true;
          break;
        }
      }
    }

    if (!onRampSurface) {
      const gravity = 24.0 * mutator.gravityMult;
      const gliderLift = racer.isAirborne && racer.vy < 0 ? (racer.activeDimension === 'hampa' ? 12.5 : 9.8) : 0;
      racer.vy -= (gravity - gliderLift) * dt;
      racer.height += racer.vy * dt;

      if (racer.height <= 0) {
        const wasAirborne = racer.isAirborne;
        racer.height = 0;
        racer.vy = 0;
        racer.isAirborne = false;

        if (wasAirborne) {
          racer.suspensionDip = -0.28;
          events.landedFromJump = true;
          // Landing bonus from Multi-Trick chains, Trick Ascend, or Pendaratan Mulus Lens
          const hasSmoothLanding = racer.loadout.laju === 'pendaratan_mulus';
          const tc = Math.max(1, racer.airTrickCount ?? (racer.airTrickUsed ? 1 : 0));
          if (racer.airTrickUsed || hasSmoothLanding) {
            const tierMult = hasSmoothLanding ? LENS_TIER_MULTIPLIER[racer.lensTiers.pendaratan_mulus] : 1.0;
            const dur =
              (racer.airTrickUsed ? 0.85 + (tc - 1) * 0.35 : 0.65) *
              mutator.airTrickBoostMult *
              (hasSmoothLanding ? tierMult : 1.0);
            const trickBaseStr = racer.airTrickUsed
              ? (ability === 'trick_ascend' ? 0.3 : 0.24) + (tc - 1) * 0.06
              : 0.24;
            racer.boostTimer = Math.max(racer.boostTimer, dur);
            racer.boostStrength = Math.max(racer.boostStrength, trickBaseStr + spectrum.airTrickBonus * 0.25);
          }
          racer.airTrickUsed = false;
          racer.airTrickCount = 0;
          racer.airTrickCooldown = 0;
        }
        racer.rampPitch = (racer.rampPitch ?? 0) * Math.max(0, 1 - 14 * dt);
      } else if (racer.height > 0.35) {
        racer.isAirborne = true;
        const targetPitch = Math.max(-0.34, Math.min(0.42, Math.atan2(racer.vy, Math.max(22, racer.speed))));
        racer.rampPitch = (racer.rampPitch ?? 0) + (targetPitch - (racer.rampPitch ?? 0)) * Math.min(1, 10 * dt);
      }
    }

    // Smooth Glider Wing transition (<= 0.5s PRD target)
    const targetGlider = racer.isAirborne && racer.height > 1.0 ? 1.0 : 0.0;
    const blendRate = dt / 0.35;
    if (racer.gliderBlend < targetGlider) {
      racer.gliderBlend = Math.min(1, racer.gliderBlend + blendRate);
    } else {
      racer.gliderBlend = Math.max(0, racer.gliderBlend - blendRate * 1.4);
    }
  }

  // Lap Wrap & Gate Crossing
  if (racer.s >= trackLen) {
    racer.s -= trackLen;
    if (!racer.finished) {
      const lapDur = raceTimeSec - racer.lapStartSec;
      if (lapDur > 4) {
        const prevBest = racer.bestLapSec;
        racer.lastLapDeltaSec = prevBest > 0 ? lapDur - prevBest : null;
        racer.lapDeltaTimer = prevBest > 0 ? 2.8 : 0;
        if (prevBest === 0 || lapDur < prevBest) {
          racer.bestLapSec = lapDur;
        }
      }
      racer.lapStartSec = raceTimeSec;
      events.lapCompleted = racer.lap;
      if (racer.lap === 1) {
        events.crossedPrismaGate = true;
      }
      if (racer.lap >= totalLaps) {
        racer.finished = true;
        racer.finishTimeSec = raceTimeSec;
      } else {
        racer.lap += 1;
      }
    }
  } else if (racer.s < 0) {
    racer.s += trackLen;
  }

  racer.totalProgress = (racer.finished ? totalLaps + 1 : racer.lap) * trackLen + racer.s;

  // Feature Checks (Boost Pads, Fragmen, Item Boxes, Hazards)
  // Boost Pads (+22% duration with Beat Overdrive)
  for (const pad of track.def.boostPads) {
    const padD = pad.lateralFraction * halfWidth;
    const dsPad = Math.abs(signedDistanceDiff(racer.s, pad.fraction * trackLen, trackLen));
    if (dsPad < 6.5 && Math.abs(racer.d - padD) < 3.0 && racer.height < 1.2) {
      const beatBonus = mutator.beatSyncBoost && (beatPhase < 0.25 || beatPhase > 0.75) ? 0.14 : 0;
      const dur =
        1.05 *
        mutator.boostPadDurationMult *
        spectrum.boostPadDurationMult *
        (ability === 'beat_overdrive' ? 1.22 : 1.0);
      if (racer.boostTimer < 0.85) {
        events.boostPadHit = true;
        addOverdrive(10);
      }
      if (ability === 'beat_overdrive') {
        racer.abilityGlowTimer = Math.max(racer.abilityGlowTimer ?? 0, 1.2);
      }
      racer.boostTimer = Math.max(racer.boostTimer, dur);
      racer.boostStrength = Math.max(racer.boostStrength, 0.30 + beatBonus);
    }
  }

  // Fragmen Pickups (+2.2m base siphon range + burst every 5 Shards for Crystal Siphon)
  const magnetActive = (racer.magnetTimer ?? 0) > 0;
  const siphonExtra = ability === 'crystal_siphon' ? 2.2 : 0;
  const fragRadius = magnetActive
    ? 18.0
    : (racer.loadout.laju === 'jangkauan_fragmen'
        ? 2.6 * (1 + LENS_TIER_MULTIPLIER[racer.lensTiers.jangkauan_fragmen])
        : 2.8) + siphonExtra;
  const fragMaxH = magnetActive ? 6.5 : 2.8;
  for (const f of fragmenPickups) {
    if (!f.active) continue;
    const ds = Math.abs(signedDistanceDiff(racer.s, f.s, trackLen));
    const dd = Math.abs(racer.d - f.d);
    if (Math.hypot(ds, dd) < fragRadius && racer.height < fragMaxH) {
      f.active = false;
      f.respawnTimer = 6.0;
      racer.fragmen = Math.min(30, racer.fragmen + 1);
      racer.scoreFragmen += 1;
      events.fragmenCollected += 1;
      addOverdrive(3);
      if (ability === 'crystal_siphon') {
        const nextCount = (racer.siphonCounter ?? 0) + 1;
        if (nextCount >= 5) {
          racer.siphonCounter = nextCount - 5;
          racer.boostTimer = Math.max(racer.boostTimer, 0.65);
          racer.boostStrength = Math.max(racer.boostStrength, 0.2);
          racer.abilityGlowTimer = 1.4;
          events.abilityTriggered = 'crystal_siphon';
          racer.calloutKey = 'ability_crystal_siphon';
          racer.calloutTimer = 1.4;
        } else {
          racer.siphonCounter = nextCount;
        }
      }
    }
  }

  // Item Boxes
  for (const box of itemBoxes) {
    if (!box.active) continue;
    const ds = Math.abs(signedDistanceDiff(racer.s, box.s, trackLen));
    const dd = Math.abs(racer.d - box.d);
    if (Math.hypot(ds, dd) < 2.6 && racer.height < 2.8) {
      box.active = false;
      box.respawnTimer = 4.5;
      if (onPickupItemBox) onPickupItemBox(racer);
    }
  }

  // Dimension Hazards (active in Lap 2 and Dimension Lab or residual in Lap 3)
  if (racer.activeDimension !== 'base' || racer.lap >= 3) {
    for (const h of hazards) {
      if (!h.active) continue;
      const ds = Math.abs(signedDistanceDiff(racer.s, h.s, trackLen));
      const dd = Math.abs(racer.d - h.d);
      if (Math.hypot(ds, dd) < 2.6 && racer.height < 1.5) {
        if (racer.activeDimension === 'lumut') {
          // Lumut spore trampoline bounces racer high instead of stunning!
          racer.vy = Math.max(racer.vy, 18.5);
          racer.height = 0.6;
          racer.isAirborne = true;
          racer.airTrickUsed = false;
        } else if (spectrum.kawahHazardImmunity && racer.kawahImmuneUsedLap < racer.lap) {
          racer.kawahImmuneUsedLap = racer.lap;
          racer.calloutKey = 'kawah_immune';
          racer.calloutTimer = 2.0;
        } else {
          const outcome = applyStunToRacer(racer, 1.05);
          if (outcome === 'stunned') events.hazardHit = true;
        }
      }
    }
  }

  // Update world position & yaw from final curvilinear coordinates
  const finalFrame = track.sampleFrame(racer.s, racer.activeFork);
  racer.worldX = finalFrame.pos.x + finalFrame.right.x * racer.d + finalFrame.up.x * racer.height;
  racer.worldY = finalFrame.pos.y + finalFrame.right.y * racer.d + finalFrame.up.y * racer.height;
  racer.worldZ = finalFrame.pos.z + finalFrame.right.z * racer.d + finalFrame.up.z * racer.height;
  const tangentYaw = Math.atan2(-finalFrame.tangent.x, -finalFrame.tangent.z);
  racer.worldYaw = tangentYaw - racer.headingOffset;
  racer.wheelSpin += racer.speed * dt * 1.4;

  return events;
}

/**
 * Update Slipstream Drafting across all racers
 */
export function updateSlipstream(
  racers: RacerState[],
  track: TrackGeometryModel,
  dt: number,
): void {
  const trackLen = track.mainSpline.totalLength;
  for (const r of racers) {
    if (r.finished || r.spinOutTimer > 0) {
      r.slipstreamCharge = 0;
      continue;
    }
    let drafting = false;
    for (const leader of racers) {
      if (leader.id === r.id) continue;
      const distAhead = leader.s - r.s >= 0 ? leader.s - r.s : leader.s - r.s + trackLen;
      if (distAhead >= 4 && distAhead <= 24 && Math.abs(leader.d - r.d) < 2.8 && Math.abs(leader.height - r.height) < 2.2) {
        drafting = true;
        break;
      }
    }
    if (drafting) {
      const surgeRate = r.abilityId === 'slipstream_surge' ? 1.45 : 1.0;
      r.slipstreamCharge += dt * surgeRate;
      if (r.slipstreamCharge >= 1.2) {
        r.slipstreamCharge = 0;
        r.boostTimer = Math.max(r.boostTimer, r.abilityId === 'slipstream_surge' ? 1.6 : 1.4);
        r.boostStrength = Math.max(r.boostStrength, r.abilityId === 'slipstream_surge' ? 0.25 : 0.18);
        if ((r.overdriveTimer ?? 0) <= 0) {
          r.overdriveCharge = Math.min(100, (r.overdriveCharge ?? 0) + 14);
        }
        if (r.abilityId === 'slipstream_surge') {
          r.abilityGlowTimer = 1.6;
          r.calloutKey = 'ability_slipstream_surge';
        } else {
          r.calloutKey = 'slipstream';
        }
        r.calloutTimer = 1.4;
      }
    } else {
      r.slipstreamCharge = Math.max(0, r.slipstreamCharge - dt * 1.5);
    }
  }
}

/**
 * PRD 9: Soft bump impulse between karts (never full rigidbody chaos)
 */
export function applyBumpImpulses(racers: RacerState[], track: TrackGeometryModel): void {
  const trackLen = track.mainSpline.totalLength;
  const minDist = 2.3;
  for (let i = 0; i < racers.length; i++) {
    for (let j = i + 1; j < racers.length; j++) {
      const a = racers[i];
      const b = racers[j];
      if (Math.abs(a.height - b.height) > 1.8) continue;
      const ds = signedDistanceDiff(a.s, b.s, trackLen);
      const dd = a.d - b.d;
      const dist = Math.hypot(ds, dd);
      if (dist > 0.001 && dist < minDist) {
        const overlap = (minDist - dist) * 0.5;
        const nx = dd / dist;
        const ns = ds / dist;
        const powerA = a.stats.power;
        const powerB = b.stats.power;
        const ramA = a.abilityId === 'juggernaut_ram';
        const ramB = b.abilityId === 'juggernaut_ram';
        const ratioA = (powerB / (powerA + powerB)) * (ramA ? 0.35 : 1.0) * (ramB ? 1.6 : 1.0);
        const ratioB = (powerA / (powerA + powerB)) * (ramB ? 0.35 : 1.0) * (ramA ? 1.6 : 1.0);

        if (ramA) {
          a.abilityGlowTimer = 1.1;
          a.calloutKey = 'ability_juggernaut_ram';
          a.calloutTimer = 1.2;
        }
        if (ramB) {
          b.abilityGlowTimer = 1.1;
          b.calloutKey = 'ability_juggernaut_ram';
          b.calloutTimer = 1.2;
        }

        a.d += nx * overlap * ratioA * 1.5;
        b.d -= nx * overlap * ratioB * 1.5;
        a.s += ns * overlap * ratioA * 0.5;
        b.s -= ns * overlap * ratioB * 0.5;
        a.headingOffset += nx * 0.03 * ratioA;
        b.headingOffset -= nx * 0.03 * ratioB;
      }
    }
  }

  for (const r of racers) {
    if (r.onShortcut) continue;
    const f = track.sampleFrame(r.s, r.activeFork);
    const limit = f.width * 0.5 + TRACK_BARRIER_MARGIN;
    if (Math.abs(r.d) > limit) {
      r.d = Math.sign(r.d) * limit;
    }
  }
}
