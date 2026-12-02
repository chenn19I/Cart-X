import { LENSES } from '../data/lenses';
import { signedDistanceDiff, TrackGeometryModel, wrapDistanceDiff } from './spline';
import type {
  AiDifficulty,
  HazardInstance,
  PlayableDimensionId,
  RacerInput,
  RacerState,
  VotingState,
} from './types';

export const AI_DIFFICULTY_PROFILES: Record<
  AiDifficulty,
  { skill: number; aggression: number; rubberMax: number }
> = {
  santai: { skill: 0.78, aggression: 0.35, rubberMax: 0.05 },
  normal: { skill: 0.90, aggression: 0.55, rubberMax: 0.07 },
  cepat: { skill: 0.97, aggression: 0.75, rubberMax: 0.08 },
  master: { skill: 1.03, aggression: 0.92, rubberMax: 0.08 },
};

export function computeAiInput(params: {
  racer: RacerState;
  allRacers: RacerState[];
  track: TrackGeometryModel;
  hazards: HazardInstance[];
  dt: number;
}): RacerInput {
  const { racer, allRacers, track, hazards, dt } = params;
  const spline = track.getSpline(racer.activeFork);
  const trackLen = spline.totalLength;
  const currSample = spline.sampleAtDistance(racer.s);
  const lookAheadNear = spline.sampleAtDistance(racer.s + 26);
  const lookAheadFar = spline.sampleAtDistance(racer.s + 68);
  const halfW = currSample.width * 0.5;

  // Periodic lane variation per lap/segment
  racer.aiLineTimer -= dt;
  if (racer.aiLineTimer <= 0) {
    racer.aiLineTimer = 2.4 + Math.random() * 2.5;
    racer.aiLineOffset = (Math.random() - 0.5) * currSample.width * 0.48;
  }

  let targetD = racer.aiLineOffset;

  // Aim toward boost pad using meter-based distance (works on mega-tracks)
  for (const pad of track.def.boostPads) {
    const aheadM = wrapDistanceDiff(racer.s, pad.fraction * trackLen, trackLen);
    if (aheadM > 6 && aheadM < 72) {
      targetD = pad.lateralFraction * halfW;
      break;
    }
  }

  // Dodge telegraphed hazards ahead
  for (const h of hazards) {
    if (!h.active && h.telegraph < 0.35) continue;
    const ahead = wrapDistanceDiff(racer.s, h.s, trackLen);
    if (ahead > 0 && ahead < 34 && Math.abs(h.d - targetD) < 3.8) {
      targetD = h.d > 0 ? -halfW * 0.48 : halfW * 0.48;
    }
  }

  // Aim for Lap 3 Prism Shortcut occasionally when on fast AI
  if (racer.lap >= 3 && racer.aiSkill > 0.92) {
    const sc = track.def.shortcut;
    const aheadSc = wrapDistanceDiff(racer.s, sc.startFraction * trackLen, trackLen);
    if (aheadSc > 4 && aheadSc < 80) {
      targetD = (sc.lateralOffset >= 0 ? 1 : -1) * halfW * 0.55;
    }
  }

  // Feedforward + lane-tracking steering for full curvature-coupled physics
  const handlingFactor =
    (0.86 + racer.stats.handling * 0.045) * (racer.abilityId === 'frost_carve' && racer.isDrifting ? 1.12 : 1.0);
  const avgCurv = currSample.curvature * 0.55 + lookAheadNear.curvature * 0.45;
  const desiredHeading = Math.max(-0.52, Math.min(0.52, (targetD - racer.d) * 0.085));
  const headingErr = desiredHeading - racer.headingOffset;
  const desiredYawRate = -avgCurv * racer.speed + headingErr * 3.8;

  const enterSharp = Math.abs(lookAheadNear.curvature) > 0.0075 || Math.abs(lookAheadFar.curvature) > 0.009;
  const curveStraight = Math.abs(lookAheadNear.curvature) < 0.004;
  const reversedCurve = racer.isDrifting && lookAheadNear.curvature * racer.driftDir > 0.002;
  const nearWall = Math.abs(racer.d) > halfW * 0.78;

  let shouldDrift = false;
  if (!racer.isAirborne && racer.speed > 34) {
    if (racer.isDrifting) {
      shouldDrift = !curveStraight && !reversedCurve && !nearWall && (racer.driftLevel < 2 || enterSharp);
    } else if (enterSharp && !nearWall) {
      shouldDrift = true;
    }
  }

  let steer: number;
  if (!racer.isDrifting && shouldDrift) {
    // Initiation frame requires steer > 0.16 in the corner turn direction (+ steer = right = -curvature)
    const dirCurv = Math.abs(lookAheadNear.curvature) >= Math.abs(lookAheadFar.curvature) ? lookAheadNear.curvature : lookAheadFar.curvature;
    const turnSign = -Math.sign(dirCurv || desiredYawRate || 1);
    steer = Math.max(-1, Math.min(1, turnSign * 0.78));
  } else if (racer.isDrifting && shouldDrift) {
    const rawDriftSteer = (desiredYawRate / (1.90 * handlingFactor) - racer.driftDir * 0.58) / 0.62;
    steer = Math.max(-1, Math.min(1, rawDriftSteer));
  } else {
    steer = Math.max(-1, Math.min(1, desiredYawRate / (1.92 * handlingFactor)));
  }

  // Multi-trick Aerial Stunt chain in mid-air
  const driftJustPressed =
    racer.isAirborne &&
    racer.height > 1.8 &&
    (racer.airTrickCount ?? 0) < 2 &&
    (racer.airTrickCooldown ?? 0) <= 0;
  const overdriveJustPressed =
    (racer.overdriveCharge ?? 0) >= 100 && Math.abs(avgCurv) < 0.006 && !racer.isAirborne;

  // Item usage logic
  let useItemJustPressed = false;
  if (racer.heldItem) {
    if (racer.itemHoldTime > 16) {
      useItemJustPressed = true;
    } else if (racer.heldItem === 'cermin_prisma') {
      useItemJustPressed = Boolean(racer.incomingThreat) || Math.random() < 0.025 * racer.aiAggression;
    } else if (racer.heldItem === 'perisai' || racer.heldItem === 'sprint' || racer.heldItem === 'magnet_fragmen') {
      useItemJustPressed = Math.random() < 0.03 * racer.aiAggression;
    } else if (racer.heldItem === 'petir_dimensi' || racer.heldItem === 'kabut_spektrum') {
      useItemJustPressed = racer.rank > 1 && Math.random() < 0.04 * racer.aiAggression;
    } else if (racer.heldItem === 'pelacak' || racer.heldItem === 'peluru_pantul' || racer.heldItem === 'kait_tarik') {
      // Fire when rival is within 32m ahead
      for (const other of allRacers) {
        if (other.id === racer.id) continue;
        const dS = wrapDistanceDiff(racer.s, other.s, trackLen);
        if (dS > 2 && dS < 32) {
          useItemJustPressed = true;
          break;
        }
      }
    } else if (racer.heldItem === 'gelombang_kejut') {
      for (const other of allRacers) {
        if (other.id === racer.id) continue;
        if (Math.abs(signedDistanceDiff(other.s, racer.s, trackLen)) < 17) {
          useItemJustPressed = true;
          break;
        }
      }
    } else {
      useItemJustPressed = Math.random() < 0.025;
    }
  }

  return {
    throttle: Math.min(1.0, racer.aiSkill),
    brake: 0,
    steer,
    driftHeld: shouldDrift,
    driftJustPressed,
    useItemJustPressed,
    overdriveJustPressed,
  };
}

export function pickAiVote(racer: RacerState, voting: VotingState): PlayableDimensionId {
  const affinity = LENSES[racer.loadout.spektrum]?.affinityDimension;
  if (affinity && voting.candidates.includes(affinity) && Math.random() < 0.72) {
    return affinity;
  }
  const idx = Math.floor(Math.random() * voting.candidates.length);
  return voting.candidates[idx];
}
