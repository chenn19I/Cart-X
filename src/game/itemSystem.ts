import { ITEMS } from '../data/items';
import { LENS_TIER_MULTIPLIER } from '../data/lenses';
import { signedDistanceDiff, TrackGeometryModel, wrapDistanceDiff } from './spline';
import type { ActiveProjectile, ItemId, RacerState } from './types';

export interface ItemRollParams {
  rank: number;
  timeGapToLeaderSec: number;
  raceElapsedSec: number;
  totalRacers: number;
  rng?: () => number;
}

/**
 * PRD 7.3 anti-sandbagging item distribution:
 * - No strong items (gelombang_kejut, kait_tarik) in first 10s or for ranks 1..3
 * - Weighted by time gap to leader, not rank alone
 */
export function getItemWeights(params: ItemRollParams): Record<ItemId, number> {
  const { rank, timeGapToLeaderSec, raceElapsedSec } = params;
  const allowStrong = raceElapsedSec >= 10 && rank > 3;
  const gapFactor = Math.max(0, Math.min(1, timeGapToLeaderSec / 8.0));

  const weights: Record<ItemId, number> = {
    perisai: rank === 1 ? 30 : rank <= 3 ? 20 : 8,
    ranjau: rank === 1 ? 26 : rank <= 3 ? 18 : 7,
    cermin_prisma: rank === 1 ? 18 : rank <= 3 ? 16 : 8,
    magnet_fragmen: rank === 1 ? 10 : rank <= 4 ? 14 : 12,
    sprint: rank === 1 ? 14 : 20 + gapFactor * 22,
    peluru_pantul: rank === 1 ? 12 : 22,
    pelacak: rank === 1 ? 0 : rank <= 3 ? 15 : 20 + gapFactor * 12,
    jangkar_gravitasi: rank === 1 ? 5 : 13 + gapFactor * 8,
    kabut_spektrum: rank === 1 ? 0 : rank <= 4 ? 13 : 9,
    gelombang_kejut: allowStrong ? 8 + gapFactor * 22 : 0,
    kait_tarik: allowStrong ? 10 + gapFactor * 24 : 0,
    petir_dimensi: allowStrong ? 6 + gapFactor * 18 : 0,
  };
  return weights;
}

export function rollItem(params: ItemRollParams): ItemId {
  const weights = getItemWeights(params);
  const entries = Object.entries(weights) as [ItemId, number][];
  let total = 0;
  for (const [, w] of entries) total += w;
  const rand = (params.rng ? params.rng() : Math.random()) * total;
  let acc = 0;
  for (const [id, w] of entries) {
    acc += w;
    if (rand <= acc && w > 0) return id;
  }
  return 'sprint';
}

export function hasStokGanda(racer: Pick<RacerState, 'loadout' | 'lensTiers'>, isTimeAttack: boolean): boolean {
  if (isTimeAttack) return false;
  return racer.loadout.tempur === 'stok_ganda' && racer.lensTiers.stok_ganda === 'berkilau';
}

export function grantItemToRacer(racer: RacerState, item: ItemId, isTimeAttack: boolean): void {
  if (!racer.heldItem) {
    racer.heldItem = item;
    racer.itemHoldTime = 0;
    racer.itemStaleWarning = false;
  } else if (hasStokGanda(racer, isTimeAttack) && !racer.secondItem) {
    racer.secondItem = item;
  }
}

export interface StaleResult {
  autoPopped: boolean;
  maxHoldObserved: number;
}

/**
 * PRD 7.3 Item Basi:
 * > 20s => warning glow
 * > 30s => auto-consumed into weak Mini-Sprint (+18%, 1.0s)
 */
export function updateItemStaleTimer(racer: RacerState, dt: number): StaleResult {
  if (!racer.heldItem) {
    racer.itemHoldTime = 0;
    racer.itemStaleWarning = false;
    return { autoPopped: false, maxHoldObserved: 0 };
  }

  racer.itemHoldTime += dt;
  const maxHoldObserved = racer.itemHoldTime;

  if (racer.itemHoldTime > 20) {
    racer.itemStaleWarning = true;
  }

  if (racer.itemHoldTime > 30) {
    racer.heldItem = racer.secondItem;
    racer.secondItem = null;
    racer.itemHoldTime = 0;
    racer.itemStaleWarning = false;
    racer.boostTimer = Math.max(racer.boostTimer, 1.0);
    racer.boostStrength = Math.max(racer.boostStrength, 0.18);
    racer.calloutKey = 'stale_pop';
    racer.calloutTimer = 2.0;
    return { autoPopped: true, maxHoldObserved };
  }

  return { autoPopped: false, maxHoldObserved };
}

/**
 * PRD v0.3 Evolution of Gate Filter (Penyaringan Gerbang):
 * Crossing Prisma Gate holding a strong item converts it into Prism Burst (+38% speed, 2.2s, +3 Fragmen).
 */
export function applyGateFilter(racer: RacerState): boolean {
  let converted = false;
  if (racer.heldItem && ITEMS[racer.heldItem].isStrong) {
    racer.heldItem = null;
    converted = true;
  }
  if (racer.secondItem && ITEMS[racer.secondItem].isStrong) {
    racer.secondItem = null;
    converted = true;
  }
  if (!racer.heldItem && racer.secondItem) {
    racer.heldItem = racer.secondItem;
    racer.secondItem = null;
  }
  if (converted) {
    racer.itemHoldTime = 0;
    racer.itemStaleWarning = false;
    racer.boostTimer = Math.max(racer.boostTimer, 2.2);
    racer.boostStrength = Math.max(racer.boostStrength, 0.38);
    racer.fragmen = Math.min(30, racer.fragmen + 3);
    racer.scoreFragmen += 3;
    racer.calloutKey = 'prism_burst';
    racer.calloutTimer = 2.6;
  }
  return converted;
}

export function applyStunToRacer(racer: RacerState, baseStunSec: number): 'blocked' | 'stunned' {
  if (racer.shieldTimer > 0) {
    racer.shieldTimer = 0;
    racer.calloutKey = 'shield_block';
    racer.calloutTimer = 1.6;
    return 'blocked';
  }
  let duration = baseStunSec;
  if (racer.loadout.tempur === 'pemulihan_cepat') {
    const tierMult = LENS_TIER_MULTIPLIER[racer.lensTiers.pemulihan_cepat];
    const reduction = Math.min(0.5, 0.3 * tierMult);
    duration *= 1 - reduction;
  }
  const hasMagma = racer.abilityId === 'magma_armor';
  if (hasMagma) {
    duration *= 0.65;
  }
  racer.spinOutTimer = Math.max(racer.spinOutTimer, duration);
  racer.fragmen = Math.max(0, racer.fragmen - (hasMagma ? 2 : 3));
  racer.speed *= hasMagma ? 0.68 : 0.45;
  if (hasMagma) {
    racer.boostTimer = Math.max(racer.boostTimer, 0.9);
    racer.boostStrength = Math.max(racer.boostStrength, 0.18);
    racer.abilityGlowTimer = 1.6;
    racer.calloutKey = 'ability_magma_armor';
    racer.calloutTimer = 1.6;
  }
  racer.isDrifting = false;
  racer.driftChargeSec = 0;
  racer.driftLevel = 0;
  return 'stunned';
}

export interface ItemUseEvent {
  type:
    | 'shield'
    | 'sprint'
    | 'shockwave'
    | 'grapple'
    | 'projectile'
    | 'mirror'
    | 'magnet'
    | 'mist'
    | 'lightning';
  racerId: string;
  item: ItemId;
  targetId?: string;
  affectedIds?: string[];
}

export function useHeldItem(
  racer: RacerState,
  allRacers: RacerState[],
  track: TrackGeometryModel,
  projectiles: ActiveProjectile[],
  nextProjId: { value: number },
): ItemUseEvent | null {
  const item = racer.heldItem;
  if (!item) return null;

  racer.heldItem = racer.secondItem;
  racer.secondItem = null;
  racer.itemHoldTime = 0;
  racer.itemStaleWarning = false;

  const trackLen = track.getTotalLength(racer.activeFork);

  switch (item) {
    case 'perisai': {
      racer.shieldTimer = 6.0;
      return { type: 'shield', racerId: racer.id, item };
    }
    case 'sprint': {
      racer.boostTimer = Math.max(racer.boostTimer, 2.0);
      racer.boostStrength = Math.max(racer.boostStrength, 0.30);
      return { type: 'sprint', racerId: racer.id, item };
    }
    case 'gelombang_kejut': {
      // Spin out anyone within 20 m unless shielded or jumping (height > 1.2)
      for (const other of allRacers) {
        if (other.id === racer.id) continue;
        const ds = Math.abs(signedDistanceDiff(other.s, racer.s, trackLen));
        const dd = Math.abs(other.d - racer.d);
        const dist = Math.hypot(ds, dd);
        if (dist <= 20 && other.height < 1.2) {
          applyStunToRacer(other, 1.35);
        }
      }
      racer.boostTimer = Math.max(racer.boostTimer, 0.6);
      racer.boostStrength = Math.max(racer.boostStrength, 0.15);
      return { type: 'shockwave', racerId: racer.id, item };
    }
    case 'kait_tarik': {
      // Find closest racer ahead within 30m
      let bestTarget: RacerState | null = null;
      let bestDist = 31;
      for (const other of allRacers) {
        if (other.id === racer.id || other.finished) continue;
        const forwardDist = wrapDistanceDiff(racer.s, other.s, trackLen);
        if (forwardDist > 1 && forwardDist <= 30 && forwardDist < bestDist) {
          bestDist = forwardDist;
          bestTarget = other;
        }
      }
      if (bestTarget) {
        if (bestTarget.shieldTimer > 0) {
          bestTarget.shieldTimer = 0;
          bestTarget.calloutKey = 'shield_block';
          bestTarget.calloutTimer = 1.6;
        } else {
          racer.s = bestTarget.s < 3.0 ? Math.max(0.5, bestTarget.s - 1.5) : bestTarget.s - 2.5;
          racer.d = bestTarget.d;
          racer.boostTimer = Math.max(racer.boostTimer, 1.3);
          racer.boostStrength = Math.max(racer.boostStrength, 0.28);
          racer.calloutKey = 'grapple_hit';
          racer.calloutTimer = 1.8;
        }
        return { type: 'grapple', racerId: racer.id, item, targetId: bestTarget.id };
      } else {
        // Fallback small forward boost if nobody in range
        racer.boostTimer = Math.max(racer.boostTimer, 1.1);
        racer.boostStrength = Math.max(racer.boostStrength, 0.22);
        return { type: 'sprint', racerId: racer.id, item };
      }
    }
    case 'pelacak': {
      const isGiant = racer.loadout.tempur === 'tinju_raksasa';
      projectiles.push({
        id: nextProjId.value++,
        kind: 'pelacak',
        ownerId: racer.id,
        fork: racer.activeFork,
        s: track.getSpline(racer.activeFork).wrapS(racer.s + 3.0),
        d: racer.d,
        height: racer.height + 0.7,
        speed: isGiant ? 74 : 88,
        lateralSpeed: 0,
        bouncesLeft: 0,
        ttl: 5.5,
        radius: isGiant ? 2.8 : 1.7,
        isGiant,
      });
      return { type: 'projectile', racerId: racer.id, item };
    }
    case 'peluru_pantul': {
      projectiles.push({
        id: nextProjId.value++,
        kind: 'peluru_pantul',
        ownerId: racer.id,
        fork: racer.activeFork,
        s: track.getSpline(racer.activeFork).wrapS(racer.s + 3.0),
        d: racer.d,
        height: racer.height + 0.6,
        speed: 96,
        lateralSpeed: Math.sin(racer.headingOffset) * 26,
        bouncesLeft: 2,
        ttl: 4.5,
        radius: 1.5,
        isGiant: false,
      });
      return { type: 'projectile', racerId: racer.id, item };
    }
    case 'ranjau': {
      projectiles.push({
        id: nextProjId.value++,
        kind: 'ranjau',
        ownerId: racer.id,
        fork: racer.activeFork,
        s: track.getSpline(racer.activeFork).wrapS(racer.s - 3.5),
        d: racer.d,
        height: 0.5,
        speed: 0,
        lateralSpeed: 0,
        bouncesLeft: 0,
        ttl: 18,
        radius: 2.0,
        isGiant: false,
      });
      return { type: 'projectile', racerId: racer.id, item };
    }
    case 'jangkar_gravitasi': {
      projectiles.push({
        id: nextProjId.value++,
        kind: 'jangkar_gravitasi',
        ownerId: racer.id,
        fork: racer.activeFork,
        s: track.getSpline(racer.activeFork).wrapS(racer.s + 14),
        d: racer.d,
        height: 0.4,
        speed: 0,
        lateralSpeed: 0,
        bouncesLeft: 0,
        ttl: 4.0,
        radius: 5.5,
        isGiant: false,
      });
      return { type: 'projectile', racerId: racer.id, item };
    }
    case 'cermin_prisma': {
      racer.mirrorTimer = 5.0;
      return { type: 'mirror', racerId: racer.id, item };
    }
    case 'magnet_fragmen': {
      racer.magnetTimer = 5.0;
      racer.calloutKey = 'magnet_on';
      racer.calloutTimer = 1.8;
      return { type: 'magnet', racerId: racer.id, item };
    }
    case 'kabut_spektrum': {
      const affectedIds: string[] = [];
      for (const other of allRacers) {
        if (other.id === racer.id || other.finished || other.rank >= racer.rank) continue;
        if (other.shieldTimer > 0) {
          other.shieldTimer = 0;
          other.calloutKey = 'shield_block';
          other.calloutTimer = 1.6;
        } else if ((other.mirrorTimer ?? 0) > 0) {
          other.mirrorTimer = 0;
          other.calloutKey = 'mirror_reflect';
          other.calloutTimer = 1.6;
        } else {
          other.mistTimer = 3.0;
          other.calloutKey = 'mist_hit';
          other.calloutTimer = 1.6;
          affectedIds.push(other.id);
        }
      }
      return { type: 'mist', racerId: racer.id, item, affectedIds };
    }
    case 'petir_dimensi': {
      const affectedIds: string[] = [];
      for (const other of allRacers) {
        if (other.id === racer.id || other.finished || other.rank >= racer.rank) continue;
        if ((other.mirrorTimer ?? 0) > 0) {
          other.mirrorTimer = 0;
          other.calloutKey = 'mirror_reflect';
          other.calloutTimer = 1.6;
        } else if (other.shieldTimer > 0) {
          other.shieldTimer = 0;
          other.calloutKey = 'shield_block';
          other.calloutTimer = 1.6;
        } else {
          applyStunToRacer(other, 1.35);
          other.calloutKey = 'lightning_hit';
          other.calloutTimer = 1.6;
          affectedIds.push(other.id);
        }
      }
      return { type: 'lightning', racerId: racer.id, item, affectedIds };
    }
  }
}

export interface ProjectileHitEvent {
  attackerId: string;
  victimId: string;
  kind: ActiveProjectile['kind'];
  outcome: 'blocked' | 'stunned';
}

export function stepProjectiles(
  projectiles: ActiveProjectile[],
  racers: RacerState[],
  track: TrackGeometryModel,
  dt: number,
  onHit?: (hit: ProjectileHitEvent) => void,
): boolean {
  let reflectedAny = false;
  const trackLen = track.mainSpline.totalLength;
  for (let i = projectiles.length - 1; i >= 0; i--) {
    const p = projectiles[i];
    p.ttl -= dt;
    if (p.ttl <= 0) {
      projectiles.splice(i, 1);
      continue;
    }

    if (p.kind === 'pelacak') {
      const pLen = track.getTotalLength(p.fork ?? 'main');
      let target: RacerState | null = null;
      let minDist = 140;
      for (const r of racers) {
        if (r.id === p.ownerId) continue;
        const fDist = wrapDistanceDiff(p.s, r.s, pLen);
        if (fDist > 0.5 && fDist < minDist) {
          minDist = fDist;
          target = r;
        }
      }
      if (target) {
        const diffD = target.d - p.d;
        p.d += Math.sign(diffD) * Math.min(Math.abs(diffD), 16 * dt);
      }
      p.s = (p.s + p.speed * dt) % pLen;
    } else if (p.kind === 'peluru_pantul') {
      const pLen = track.getTotalLength(p.fork ?? 'main');
      p.s = (p.s + p.speed * dt) % pLen;
      p.d += p.lateralSpeed * dt;
      const sample = track.sampleFrame(p.s, p.fork ?? 'main');
      const halfW = sample.width * 0.52;
      if (Math.abs(p.d) > halfW) {
        if (p.bouncesLeft > 0) {
          p.d = Math.sign(p.d) * halfW;
          p.lateralSpeed = -p.lateralSpeed || -Math.sign(p.d) * 14;
          p.bouncesLeft--;
        } else {
          projectiles.splice(i, 1);
          continue;
        }
      }
    }

    // Collision check with racers
    for (const r of racers) {
      if (r.id === p.ownerId && (p.kind === 'pelacak' || p.kind === 'peluru_pantul')) continue;
      if (p.kind === 'ranjau' && r.id === p.ownerId && p.ttl > 17.2) continue;

      const rTrackLen = track.getTotalLength(r.activeFork);
      const ds = Math.abs(signedDistanceDiff(r.s, p.s, rTrackLen));
      const dd = Math.abs(r.d - p.d);
      const dist = Math.hypot(ds, dd);

      if (p.kind === 'jangkar_gravitasi') {
        if (dist <= p.radius && r.id !== p.ownerId) {
          r.speed *= 1 - 0.55 * dt;
          if (r.height < 1.2) {
            r.vy = Math.max(r.vy, 3.2);
          }
          r.isDrifting = false;
        }
      } else if (dist <= p.radius + 1.0 && Math.abs(r.height - p.height) < 2.4) {
        if (p.kind === 'ranjau' && r.height > 1.3) continue; // Jumped over mine!
        if ((p.kind === 'pelacak' || p.kind === 'peluru_pantul') && (r.mirrorTimer ?? 0) > 0) {
          // Prism Mirror reflects projectile back at +25% speed!
          r.mirrorTimer = 0;
          r.calloutKey = 'mirror_reflect';
          r.calloutTimer = 1.6;
          p.ownerId = r.id;
          p.fork = r.activeFork;
          p.speed = Math.abs(p.speed) * 1.25;
          p.ttl = Math.max(p.ttl, 4.0);
          if (p.kind === 'peluru_pantul') {
            p.lateralSpeed = -p.lateralSpeed;
          }
          reflectedAny = true;
          continue;
        }
        const outcome = applyStunToRacer(r, p.isGiant ? 1.65 : 1.25);
        onHit?.({
          attackerId: p.ownerId,
          victimId: r.id,
          kind: p.kind,
          outcome,
        });
        projectiles.splice(i, 1);
        break;
      }
    }
  }
  return reflectedAny;
}
