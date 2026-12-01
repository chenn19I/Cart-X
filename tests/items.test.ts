import { describe, expect, it } from 'vitest';
import { VEHICLE_ARCHETYPES } from '../src/data/characters';
import { createInitialLensTiers } from '../src/data/lenses';
import { TRACKS } from '../src/data/tracks';
import {
  applyGateFilter,
  getItemWeights,
  rollItem,
  updateItemStaleTimer,
  useHeldItem,
} from '../src/game/itemSystem';
import { TrackGeometryModel } from '../src/game/spline';
import type { ActiveProjectile, RacerState } from '../src/game/types';

function makeRacer(overrides: Partial<RacerState> = {}): RacerState {
  return {
    id: 'p1',
    name: 'P1',
    characterId: 'ratri',
    archetype: 'lesat',
    isHuman: true,
    humanIndex: 0,
    loadout: { laju: 'pengisi_cepat', tempur: 'pelindung_awal', spektrum: 'afinitas_glasir' },
    lensTiers: createInitialLensTiers(),
    stats: { ...VEHICLE_ARCHETYPES.lesat.stats },
    s: 100,
    d: 0,
    height: 0,
    vy: 0,
    speed: 45,
    headingOffset: 0,
    worldX: 0,
    worldY: 0,
    worldZ: 0,
    worldYaw: 0,
    lap: 1,
    activeDimension: 'base',
    activeFork: 'main',
    totalProgress: 100,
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

describe('Anti-Sandbagging Item System (PRD 7.3 & v0.3 Prism Burst)', () => {
  it('blocks strong items during first 10 seconds and for top 3 racers', () => {
    const earlyWeights = getItemWeights({
      rank: 6,
      timeGapToLeaderSec: 5.0,
      raceElapsedSec: 4.5,
      totalRacers: 6,
    });
    expect(earlyWeights.gelombang_kejut).toBe(0);
    expect(earlyWeights.kait_tarik).toBe(0);

    const top3Weights = getItemWeights({
      rank: 2,
      timeGapToLeaderSec: 1.0,
      raceElapsedSec: 35,
      totalRacers: 6,
    });
    expect(top3Weights.gelombang_kejut).toBe(0);
    expect(top3Weights.kait_tarik).toBe(0);

    const trailingWeights = getItemWeights({
      rank: 6,
      timeGapToLeaderSec: 7.0,
      raceElapsedSec: 35,
      totalRacers: 6,
    });
    expect(trailingWeights.gelombang_kejut).toBeGreaterThan(0);
    expect(trailingWeights.kait_tarik).toBeGreaterThan(0);
    expect(rollItem({ rank: 1, timeGapToLeaderSec: 0, raceElapsedSec: 25, totalRacers: 6 })).not.toBe(
      'gelombang_kejut',
    );
  });

  it('warns on stale item after 20s and auto-pops Mini-Sprint after 30s', () => {
    const r = makeRacer({ heldItem: 'sprint', itemHoldTime: 19.5 });
    const s1 = updateItemStaleTimer(r, 1.0);
    expect(s1.autoPopped).toBe(false);
    expect(r.itemStaleWarning).toBe(true);

    const s2 = updateItemStaleTimer(r, 10.0);
    expect(s2.autoPopped).toBe(true);
    expect(r.heldItem).toBeNull();
    expect(r.boostTimer).toBeGreaterThanOrEqual(1.0);
    expect(r.boostStrength).toBeGreaterThanOrEqual(0.18);
  });

  it('converts strong hoarded items into Prism Burst (+38% speed, +3 Fragmen) at Prisma Gate', () => {
    const r = makeRacer({ heldItem: 'gelombang_kejut', fragmen: 4, scoreFragmen: 4 });
    const converted = applyGateFilter(r);
    expect(converted).toBe(true);
    expect(r.heldItem).toBeNull();
    expect(r.boostStrength).toBeCloseTo(0.38, 3);
    expect(r.boostTimer).toBeCloseTo(2.2, 3);
    expect(r.fragmen).toBe(7);
    expect(r.scoreFragmen).toBe(7);
    expect(r.calloutKey).toBe('prism_burst');
  });

  it('spawns projectiles bound to the racer active Lap-2 fork', () => {
    const track = new TrackGeometryModel(TRACKS.menara_spektrum);
    const projectiles: ActiveProjectile[] = [];
    const nextProjId = { value: 1 };
    const r = makeRacer({ activeFork: 'forkA', heldItem: 'pelacak', s: 450 });

    const evt = useHeldItem(r, [r], track, projectiles, nextProjId);
    expect(evt?.type).toBe('projectile');
    expect(projectiles).toHaveLength(1);
    expect(projectiles[0].fork).toBe('forkA');
  });
});
