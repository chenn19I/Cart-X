import { describe, expect, it } from 'vitest';
import {
  castVote,
  computeVoteTotals,
  computeVoteWeight,
  createVotingState,
  resolveVote,
} from '../src/game/voting';
import type { LensLoadout, RacerState } from '../src/game/types';

function makeVoter(
  id: string,
  rank: number,
  spektrum: LensLoadout['spektrum'] = 'afinitas_glasir',
): Pick<RacerState, 'id' | 'rank' | 'loadout'> {
  return {
    id,
    rank,
    loadout: { laju: 'pengisi_cepat', tempur: 'pelindung_awal', spektrum },
  };
}

describe('Gate Voting (PRD 5.1 + v0.3 Spectrum Lens Bonus)', () => {
  it('assigns linear weight from 1.0 (rank 1) to 2.0 (last rank) plus +0.35 Spectrum affinity bonus', () => {
    expect(computeVoteWeight(1, 6, 'kawah', 'afinitas_glasir')).toBeCloseTo(1.0, 5);
    expect(computeVoteWeight(6, 6, 'kawah', 'afinitas_glasir')).toBeCloseTo(2.0, 5);
    // Matching Spectrum Lens adds +0.35
    expect(computeVoteWeight(1, 6, 'glasir', 'afinitas_glasir')).toBeCloseTo(1.35, 5);
    expect(computeVoteWeight(6, 6, 'glasir', 'afinitas_glasir')).toBeCloseTo(2.35, 5);
  });

  it('breaks ties in favor of the voter with the lowest rank (largest rank number)', () => {
    const state = createVotingState(['kawah', 'glasir', 'lumut'], 42);
    const racers = [
      makeVoter('r1', 1, 'afinitas_hampa'), // weight 1.0
      makeVoter('r2', 6, 'afinitas_hampa'), // weight 2.0
      makeVoter('r3', 2, 'afinitas_hampa'), // weight 1.2
      makeVoter('r4', 5, 'afinitas_hampa'), // weight 1.8
      makeVoter('r5', 3, 'afinitas_hampa'), // abstains
      makeVoter('r6', 4, 'afinitas_hampa'), // abstains
    ];
    // Total for kawah: r1 (1.0) + r2 (2.0) = 3.0, worst rank = 6
    // Total for lumut: r3 (1.2) + r4 (1.8) = 3.0, worst rank = 5
    castVote(state, 'r1', 'kawah');
    castVote(state, 'r2', 'kawah');
    castVote(state, 'r3', 'lumut');
    castVote(state, 'r4', 'lumut');

    const totals = computeVoteTotals(state, racers);
    expect(totals.kawah).toBeCloseTo(3.0, 5);
    expect(totals.lumut).toBeCloseTo(3.0, 5);

    const winner = resolveVote(state, racers);
    expect(winner).toBe('kawah'); // Rank 6 outranks Rank 5 on tie!
  });

  it('picks deterministically via seed when all players abstain', () => {
    const voters = [makeVoter('r1', 1), makeVoter('r2', 2)];
    const s1 = createVotingState(['kawah', 'glasir', 'lumut'], 12345);
    const s2 = createVotingState(['kawah', 'glasir', 'lumut'], 12345);
    expect(resolveVote(s1, voters)).toBe(resolveVote(s2, voters));
  });
});
