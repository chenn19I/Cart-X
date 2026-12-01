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
  const lookAhead = spline.sampleAtDistance(racer.s + 24);
  const halfW = currSample.width * 0.5;

  // Periodic lane variation per lap/segment
  racer.aiLineTimer -= dt;
  if (racer.aiLineTimer <= 0) {
    racer.aiLineTimer = 2.4 + Math.random() * 2.5;
    racer.aiLineOffset = (Math.random() - 0.5) * currSample.width * 0.52;
  }

  let targetD = racer.aiLineOffset;

  // Aim toward boost pad if close ahead
  const currFrac = racer.s / trackLen;
  for (const pad of track.def.boostPads) {
    const fDiff = ((pad.fraction - currFrac + 1) % 1);
    if (fDiff > 0.005 && fDiff < 0.045) {
      targetD = pad.lateralFraction * halfW;
      break;
    }
  }

  // Dodge telegraphed hazards ahead
  for (const h of hazards) {
    if (!h.active && h.telegraph < 0.35) continue;
    const ahead = wrapDistanceDiff(racer.s, h.s, trackLen);
    if (ahead > 0 && ahead < 26 && Math.abs(h.d - targetD) < 3.6) {
      targetD = h.d > 0 ? -halfW * 0.48 : halfW * 0.48;
    }
  }

  // Aim for Lap 3 Prism Shortcut occasionally when on fast AI
  if (racer.lap >= 3 && racer.aiSkill > 0.92) {
    const sc = track.def.shortcut;
    const fDiff = ((sc.startFraction - currFrac + 1) % 1);
    if (fDiff < 0.04) {
      targetD = (sc.lateralOffset >= 0 ? 1 : -1) * halfW * 0.55;
    }
  }

  const desiredHeading = Math.max(-0.5, Math.min(0.5, (targetD - racer.d) * 0.095));
  const headingErr = desiredHeading - racer.headingOffset;
  const steer = Math.max(-1, Math.min(1, headingErr * 2.6));

  // Drift on sharp corners!
  const cornerSharpness = Math.abs(lookAhead.curvature);
  const shouldDrift =
    !racer.isAirborne &&
    racer.speed > 32 &&
    (cornerSharpness > 0.013 || (racer.isDrifting && racer.driftLevel < 1 && cornerSharpness > 0.007));

  // Air Trick in mid-air
  const driftJustPressed = racer.isAirborne && !racer.airTrickUsed && racer.height > 1.8;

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
