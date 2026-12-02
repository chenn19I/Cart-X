import { describe, expect, it } from 'vitest';
import { VEHICLE_ARCHETYPES } from '../src/data/characters';
import { createInitialLensTiers } from '../src/data/lenses';
import { TRACKS } from '../src/data/tracks';
import {
  applyGateFilter,
  applyStunToRacer,
  getItemWeights,
  rollItem,
  stepProjectiles,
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

  it('enforces anti-sandbagging on petir_dimensi and converts it via Gate Filter', () => {
    const earlyWeights = getItemWeights({
      rank: 6,
      timeGapToLeaderSec: 6,
      raceElapsedSec: 5,
      totalRacers: 6,
    });
    expect(earlyWeights.petir_dimensi).toBe(0);

    const lateTopWeights = getItemWeights({
      rank: 2,
      timeGapToLeaderSec: 2,
      raceElapsedSec: 25,
      totalRacers: 6,
    });
    expect(lateTopWeights.petir_dimensi).toBe(0);

    const trailingWeights = getItemWeights({
      rank: 5,
      timeGapToLeaderSec: 6,
      raceElapsedSec: 25,
      totalRacers: 6,
    });
    expect(trailingWeights.petir_dimensi).toBeGreaterThan(0);

    const carrier = makeRacer({ heldItem: 'petir_dimensi', fragmen: 2, scoreFragmen: 2 });
    expect(applyGateFilter(carrier)).toBe(true);
    expect(carrier.heldItem).toBeNull();
    expect(carrier.boostStrength).toBeCloseTo(0.38, 3);
    expect(carrier.fragmen).toBe(5);
  });

  it('activates cermin_prisma projectile reflection and magnet_fragmen / kabut_spektrum / petir_dimensi effects', () => {
    const track = new TrackGeometryModel(TRACKS.lembah_prisma);
    const projectiles: ActiveProjectile[] = [];
    const nextProjId = { value: 1 };

    const leader = makeRacer({ id: 'leader', rank: 1, s: 200, heldItem: 'cermin_prisma' });
    const mid = makeRacer({ id: 'mid', rank: 2, s: 180, shieldTimer: 5.0 });
    const chaser = makeRacer({ id: 'chaser', rank: 5, s: 150, heldItem: 'magnet_fragmen' });

    const evtMirror = useHeldItem(leader, [leader, mid, chaser], track, projectiles, nextProjId);
    expect(evtMirror?.type).toBe('mirror');
    expect(leader.mirrorTimer).toBeCloseTo(5.0, 2);

    const evtMagnet = useHeldItem(chaser, [leader, mid, chaser], track, projectiles, nextProjId);
    expect(evtMagnet?.type).toBe('magnet');
    expect(chaser.magnetTimer).toBeCloseTo(5.0, 2);

    // Incoming projectile reflects off leader's mirror
    const incoming: ActiveProjectile = {
      id: 99,
      kind: 'peluru_pantul',
      ownerId: 'chaser',
      fork: 'main',
      s: 200,
      d: 0,
      height: 0.5,
      speed: 80,
      lateralSpeed: 8,
      bouncesLeft: 2,
      ttl: 3.0,
      radius: 1.5,
      isGiant: false,
    };
    projectiles.push(incoming);
    const reflected = stepProjectiles(projectiles, [leader, mid, chaser], track, 0.016);
    expect(reflected).toBe(true);
    expect(leader.mirrorTimer).toBe(0);
    expect(leader.spinOutTimer).toBe(0);
    expect(leader.calloutKey).toBe('mirror_reflect');
    expect(incoming.ownerId).toBe('leader');
    expect(incoming.speed).toBeCloseTo(100, 1);

    // Chaser uses kabut_spektrum -> hits unshielded leader, blocked by mid's shield
    chaser.heldItem = 'kabut_spektrum';
    const evtMist = useHeldItem(chaser, [leader, mid, chaser], track, projectiles, nextProjId);
    expect(evtMist?.type).toBe('mist');
    expect(leader.mistTimer).toBeCloseTo(3.0, 2);
    expect(mid.shieldTimer).toBe(0);
    expect(mid.mistTimer ?? 0).toBe(0);

    // Chaser uses petir_dimensi -> stuns leader ahead, ignores trailing self
    chaser.heldItem = 'petir_dimensi';
    const evtBolt = useHeldItem(chaser, [leader, mid, chaser], track, projectiles, nextProjId);
    expect(evtBolt?.type).toBe('lightning');
    expect(leader.spinOutTimer).toBeGreaterThan(0);
    expect(chaser.spinOutTimer).toBe(0);
  });

  it('applies magma_armor stun reduction, Fragmen preservation, and recovery boost', () => {
    const normal = makeRacer({ id: 'norm', fragmen: 10, speed: 50 });
    const magma = makeRacer({ id: 'magma', abilityId: 'magma_armor', fragmen: 10, speed: 50 });

    expect(applyStunToRacer(normal, 1.0)).toBe('stunned');
    expect(applyStunToRacer(magma, 1.0)).toBe('stunned');

    expect(normal.spinOutTimer).toBeCloseTo(1.0, 4);
    expect(normal.fragmen).toBe(7);
    expect(normal.speed).toBeCloseTo(22.5, 4);
    expect(normal.boostTimer).toBe(0);

    expect(magma.spinOutTimer).toBeCloseTo(0.65, 4);
    expect(magma.fragmen).toBe(8);
    expect(magma.speed).toBeCloseTo(34, 4);
    expect(magma.boostTimer).toBeGreaterThanOrEqual(0.9);
    expect(magma.boostStrength).toBeGreaterThanOrEqual(0.18);
    expect(magma.calloutKey).toBe('ability_magma_armor');
  });

  it('invokes stepProjectiles onHit callback on impact and prevents kait_tarik backward start-line wrap', () => {
    const track = new TrackGeometryModel(TRACKS.lembah_prisma);
    const projectiles: ActiveProjectile[] = [
      {
        id: 201,
        kind: 'pelacak',
        ownerId: 'atk',
        fork: 'main',
        s: 150,
        d: 0,
        height: 0.7,
        speed: 80,
        lateralSpeed: 0,
        bouncesLeft: 0,
        ttl: 3,
        radius: 2.0,
        isGiant: false,
      },
    ];
    const attacker = makeRacer({ id: 'atk', s: 120 });
    const victim = makeRacer({ id: 'vic', s: 151 });
    const hits: { attackerId: string; victimId: string; outcome: string }[] = [];

    const reflected = stepProjectiles(projectiles, [attacker, victim], track, 0.016, (hit) => {
      hits.push({ attackerId: hit.attackerId, victimId: hit.victimId, outcome: hit.outcome });
    });
    expect(reflected).toBe(false);
    expect(hits).toEqual([{ attackerId: 'atk', victimId: 'vic', outcome: 'stunned' }]);

    // kait_tarik near s=1.0 must NOT wrap backwards past 0 to totalLength - 1.5!
    const chaser = makeRacer({ id: 'ch', s: track.mainSpline.totalLength - 8, heldItem: 'kait_tarik' });
    const nearLine = makeRacer({ id: 'nl', s: 1.0, d: 2 });
    const nextProjId = { value: 300 };
    useHeldItem(chaser, [chaser, nearLine], track, [], nextProjId);
    expect(chaser.s).toBeGreaterThanOrEqual(0);
    expect(chaser.s).toBeLessThan(3);
  });
});
