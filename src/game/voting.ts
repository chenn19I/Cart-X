import { ALL_PLAYABLE_DIMENSIONS, LITE_PLAYABLE_DIMENSIONS } from '../data/dimensions';
import { LENSES } from '../data/lenses';
import type { LensId, PlayableDimensionId, RacerState, VotingState } from './types';

export function createVotingState(
  candidates: PlayableDimensionId[],
  seed: number,
  duration = 6.0,
): VotingState {
  return {
    active: true,
    locked: false,
    timeRemaining: duration,
    duration,
    candidates,
    votes: {},
    winner: null,
    seed,
  };
}

export function pickVotingCandidates(seed: number, includeExtended = true): PlayableDimensionId[] {
  const pool: PlayableDimensionId[] = includeExtended
    ? [...ALL_PLAYABLE_DIMENSIONS]
    : [...LITE_PLAYABLE_DIMENSIONS];

  // Deterministic Fisher-Yates shuffle
  let s = seed >>> 0;
  for (let i = pool.length - 1; i > 0; i--) {
    s = (s * 1664525 + 1013904223) >>> 0;
    const j = s % (i + 1);
    const tmp = pool[i];
    pool[i] = pool[j];
    pool[j] = tmp;
  }
  return pool.slice(0, 3);
}

/**
 * PRD v0.2 + v0.3:
 * - Linear base weight: 1.0 (rank 1) -> 2.0 (rank N)
 * - v0.3 Spectrum Lens bonus: +0.35 if racer's Spectrum Lens matches chosenDim
 */
export function computeVoteWeight(
  rank: number,
  totalRacers: number,
  chosenDim: PlayableDimensionId,
  spectrumLensId?: LensId,
): number {
  const clampedRank = Math.max(1, Math.min(totalRacers, rank));
  const denom = Math.max(1, totalRacers - 1);
  const linearBase = 1.0 + (clampedRank - 1) / denom;
  let bonus = 0;
  if (spectrumLensId && LENSES[spectrumLensId]?.affinityDimension === chosenDim) {
    bonus = 0.35;
  }
  return linearBase + bonus;
}

export function castVote(
  state: VotingState,
  racerId: string,
  choice: PlayableDimensionId,
): void {
  if (!state.active || state.locked) return;
  if (!state.candidates.includes(choice)) return;
  state.votes[racerId] = choice;
}

export function computeVoteTotals(
  state: VotingState,
  racers: Pick<RacerState, 'id' | 'rank' | 'loadout'>[],
): Record<PlayableDimensionId, number> {
  const totals = {} as Record<PlayableDimensionId, number>;
  for (const c of state.candidates) {
    totals[c] = 0;
  }
  const totalRacers = racers.length;
  for (const racer of racers) {
    const choice = state.votes[racer.id];
    if (!choice || !(choice in totals)) continue;
    totals[choice] += computeVoteWeight(
      racer.rank,
      totalRacers,
      choice,
      racer.loadout.spektrum,
    );
  }
  return totals;
}

/**
 * Resolves the winning dimension:
 * - Highest weighted sum wins
 * - Tie-breaker: candidate voted by the lowest-ranked racer (largest rank number)
 * - All abstain: deterministic seeded pick
 */
export function resolveVote(
  state: VotingState,
  racers: Pick<RacerState, 'id' | 'rank' | 'loadout'>[],
): PlayableDimensionId {
  const totals = {} as Record<PlayableDimensionId, number>;
  const worstVoterRank = {} as Record<PlayableDimensionId, number>;
  let totalVotesCast = 0;

  for (const c of state.candidates) {
    totals[c] = 0;
    worstVoterRank[c] = -1;
  }

  const totalRacers = racers.length;
  for (const racer of racers) {
    const choice = state.votes[racer.id];
    if (!choice || !(choice in totals)) continue;
    totalVotesCast++;
    totals[choice] += computeVoteWeight(
      racer.rank,
      totalRacers,
      choice,
      racer.loadout.spektrum,
    );
    if (racer.rank > worstVoterRank[choice]) {
      worstVoterRank[choice] = racer.rank;
    }
  }

  if (totalVotesCast === 0) {
    const nextSeed = (state.seed * 1664525 + 1013904223) >>> 0;
    const winner = state.candidates[nextSeed % state.candidates.length];
    state.winner = winner;
    state.locked = true;
    state.active = false;
    return winner;
  }

  let bestDim = state.candidates[0];
  let bestWeight = -1;
  let bestTieRank = -1;

  for (const c of state.candidates) {
    const w = totals[c];
    const tRank = worstVoterRank[c];
    if (w > bestWeight + 1e-6) {
      bestDim = c;
      bestWeight = w;
      bestTieRank = tRank;
    } else if (Math.abs(w - bestWeight) <= 1e-6 && tRank > bestTieRank) {
      bestDim = c;
      bestWeight = w;
      bestTieRank = tRank;
    }
  }

  state.winner = bestDim;
  state.locked = true;
  state.active = false;
  return bestDim;
}
