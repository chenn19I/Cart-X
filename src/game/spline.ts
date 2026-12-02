import type { ForkId, ForkSegmentDef, TrackDef, TrackPoint, Vec3 } from './types';

export interface SplineSample {
  s: number;
  fraction: number;
  pos: Vec3;
  tangent: Vec3; // unit forward T
  right: Vec3;   // unit right R (banked)
  up: Vec3;      // unit up U = R x T
  bank: number;
  width: number;
  curvature: number; // signed yaw curvature rad/m (+ turns left, - turns right)
}

function clamp(v: number, min: number, max: number): number {
  return Math.max(min, Math.min(max, v));
}

function vecLen(v: Vec3): number {
  return Math.hypot(v.x, v.y, v.z);
}

function vecNorm(v: Vec3): Vec3 {
  const l = vecLen(v);
  if (l < 1e-8) return { x: 0, y: 0, z: -1 };
  return { x: v.x / l, y: v.y / l, z: v.z / l };
}

function vecSub(a: Vec3, b: Vec3): Vec3 {
  return { x: a.x - b.x, y: a.y - b.y, z: a.z - b.z };
}

function vecAdd(a: Vec3, b: Vec3): Vec3 {
  return { x: a.x + b.x, y: a.y + b.y, z: a.z + b.z };
}

function vecScale(a: Vec3, s: number): Vec3 {
  return { x: a.x * s, y: a.y * s, z: a.z * s };
}

function vecCross(a: Vec3, b: Vec3): Vec3 {
  return {
    x: a.y * b.z - a.z * b.y,
    y: a.z * b.x - a.x * b.z,
    z: a.x * b.y - a.y * b.x,
  };
}

function catmullRomScalar(p0: number, p1: number, p2: number, p3: number, t: number): number {
  const t2 = t * t;
  const t3 = t2 * t;
  return (
    0.5 *
    (2 * p1 +
      (-p0 + p2) * t +
      (2 * p0 - 5 * p1 + 4 * p2 - p3) * t2 +
      (-p0 + 3 * p1 - 3 * p2 + p3) * t3)
  );
}

function sampleRawPoints(points: TrackPoint[], u: number): { pos: Vec3; bank: number; width: number } {
  const n = points.length;
  const wrapped = ((u % 1) + 1) % 1;
  const scaled = wrapped * n;
  const i1 = Math.floor(scaled) % n;
  const t = scaled - Math.floor(scaled);
  const i0 = (i1 - 1 + n) % n;
  const i2 = (i1 + 1) % n;
  const i3 = (i1 + 2) % n;

  const p0 = points[i0];
  const p1 = points[i1];
  const p2 = points[i2];
  const p3 = points[i3];

  return {
    pos: {
      x: catmullRomScalar(p0.x, p1.x, p2.x, p3.x, t),
      y: catmullRomScalar(p0.y, p1.y, p2.y, p3.y, t),
      z: catmullRomScalar(p0.z, p1.z, p2.z, p3.z, t),
    },
    bank: catmullRomScalar(p0.bank, p1.bank, p2.bank, p3.bank, t),
    width: catmullRomScalar(p0.width, p1.width, p2.width, p3.width, t),
  };
}

function buildBasis(tangent: Vec3, bank: number): { right: Vec3; up: Vec3 } {
  const worldUp: Vec3 = { x: 0, y: 1, z: 0 };
  const rawRight = vecCross(tangent, worldUp);
  const r0 = vecLen(rawRight) < 1e-5 ? { x: 1, y: 0, z: 0 } : vecNorm(rawRight);
  const u0 = vecNorm(vecCross(r0, tangent));
  const cosB = Math.cos(bank);
  const sinB = Math.sin(bank);
  // Rotate right & up around tangent
  const right = vecNorm({
    x: r0.x * cosB + u0.x * sinB,
    y: r0.y * cosB + u0.y * sinB,
    z: r0.z * cosB + u0.z * sinB,
  });
  const up = vecNorm(vecCross(right, tangent));
  return { right, up };
}

export class ClosedSpline {
  readonly samples: SplineSample[];
  readonly totalLength: number;

  constructor(rawSamples: { pos: Vec3; bank: number; width: number }[]) {
    const count = rawSamples.length;
    const cumLengths: number[] = [0];
    let total = 0;
    for (let i = 1; i <= count; i++) {
      const a = rawSamples[i - 1].pos;
      const b = rawSamples[i % count].pos;
      total += vecLen(vecSub(b, a));
      cumLengths.push(total);
    }
    this.totalLength = total;

    // Resample uniformly by arc length
    const uniformCount = count;
    const uniform: { pos: Vec3; bank: number; width: number; s: number }[] = [];
    let segIdx = 0;
    for (let i = 0; i < uniformCount; i++) {
      const targetS = (i / uniformCount) * total;
      while (segIdx < count - 1 && cumLengths[segIdx + 1] < targetS) {
        segIdx++;
      }
      const s0 = cumLengths[segIdx];
      const s1 = cumLengths[segIdx + 1];
      const alpha = s1 > s0 ? (targetS - s0) / (s1 - s0) : 0;
      const pA = rawSamples[segIdx];
      const pB = rawSamples[(segIdx + 1) % count];
      uniform.push({
        pos: {
          x: pA.pos.x + (pB.pos.x - pA.pos.x) * alpha,
          y: pA.pos.y + (pB.pos.y - pA.pos.y) * alpha,
          z: pA.pos.z + (pB.pos.z - pA.pos.z) * alpha,
        },
        bank: pA.bank + (pB.bank - pA.bank) * alpha,
        width: pA.width + (pB.width - pA.width) * alpha,
        s: targetS,
      });
    }

    const ds = total / uniformCount;
    this.samples = [];
    for (let i = 0; i < uniformCount; i++) {
      const prev = uniform[(i - 1 + uniformCount) % uniformCount];
      const curr = uniform[i];
      const next = uniform[(i + 1) % uniformCount];
      const tangent = vecNorm(vecSub(next.pos, prev.pos));
      const { right, up } = buildBasis(tangent, curr.bank);

      // Compute horizontal signed curvature
      const tPrev = vecNorm(vecSub(curr.pos, prev.pos));
      const tNext = vecNorm(vecSub(next.pos, curr.pos));
      const yawPrev = Math.atan2(-tPrev.x, -tPrev.z);
      const yawNext = Math.atan2(-tNext.x, -tNext.z);
      let dYaw = yawNext - yawPrev;
      while (dYaw > Math.PI) dYaw -= Math.PI * 2;
      while (dYaw < -Math.PI) dYaw += Math.PI * 2;
      const curvature = dYaw / Math.max(0.01, ds);

      this.samples.push({
        s: curr.s,
        fraction: curr.s / total,
        pos: curr.pos,
        tangent,
        right,
        up,
        bank: curr.bank,
        width: curr.width,
        curvature,
      });
    }
  }

  wrapS(s: number): number {
    const m = s % this.totalLength;
    return m < 0 ? m + this.totalLength : m;
  }

  sampleAtDistance(s: number): SplineSample {
    const wrapped = this.wrapS(s);
    const n = this.samples.length;
    const fIdx = (wrapped / this.totalLength) * n;
    const i0 = Math.floor(fIdx) % n;
    const i1 = (i0 + 1) % n;
    const alpha = fIdx - Math.floor(fIdx);
    const a = this.samples[i0];
    const b = this.samples[i1];

    const pos = {
      x: a.pos.x + (b.pos.x - a.pos.x) * alpha,
      y: a.pos.y + (b.pos.y - a.pos.y) * alpha,
      z: a.pos.z + (b.pos.z - a.pos.z) * alpha,
    };
    const tangent = vecNorm({
      x: a.tangent.x + (b.tangent.x - a.tangent.x) * alpha,
      y: a.tangent.y + (b.tangent.y - a.tangent.y) * alpha,
      z: a.tangent.z + (b.tangent.z - a.tangent.z) * alpha,
    });
    const bank = a.bank + (b.bank - a.bank) * alpha;
    const { right, up } = buildBasis(tangent, bank);

    return {
      s: wrapped,
      fraction: wrapped / this.totalLength,
      pos,
      tangent,
      right,
      up,
      bank,
      width: a.width + (b.width - a.width) * alpha,
      curvature: a.curvature + (b.curvature - a.curvature) * alpha,
    };
  }
}

export class TrackGeometryModel {
  readonly def: TrackDef;
  readonly mainSpline: ClosedSpline;
  readonly forkASpline: ClosedSpline;
  readonly forkBSpline: ClosedSpline;

  constructor(def: TrackDef) {
    this.def = def;
    const sampleCount = 2000;
    const mainRaw: { pos: Vec3; bank: number; width: number }[] = [];
    for (let i = 0; i < sampleCount; i++) {
      mainRaw.push(sampleRawPoints(def.points, i / sampleCount));
    }
    this.mainSpline = new ClosedSpline(mainRaw);
    this.forkASpline = this.buildForkSpline(def.forkA, sampleCount);
    this.forkBSpline = this.buildForkSpline(def.forkB, sampleCount);
  }

  private buildForkSpline(fork: ForkSegmentDef, sampleCount: number): ClosedSpline {
    const raw: { pos: Vec3; bank: number; width: number }[] = [];
    for (let i = 0; i < sampleCount; i++) {
      const frac = i / sampleCount;
      const base = this.mainSpline.sampleAtDistance(frac * this.mainSpline.totalLength);
      if (frac >= fork.startFraction && frac <= fork.endFraction) {
        const u = (frac - fork.startFraction) / (fork.endFraction - fork.startFraction);
        // C^1 smooth envelope: value and first derivative are 0 at u=0 and u=1
        const s = Math.sin(Math.PI * u);
        const env = s * s;
        const offsetPos = vecAdd(
          base.pos,
          vecAdd(
            vecScale(base.right, fork.maxLateralOffset * env),
            { x: 0, y: fork.elevationOffset * env, z: 0 },
          ),
        );
        raw.push({
          pos: offsetPos,
          bank: base.bank + Math.sin(Math.PI * 2 * u) * (fork.maxLateralOffset > 0 ? -0.06 : 0.06),
          width: base.width + fork.extraWidth * env,
        });
      } else {
        raw.push({
          pos: { ...base.pos },
          bank: base.bank,
          width: base.width,
        });
      }
    }
    return new ClosedSpline(raw);
  }

  getSpline(activeFork: ForkId): ClosedSpline {
    if (activeFork === 'forkA') return this.forkASpline;
    if (activeFork === 'forkB') return this.forkBSpline;
    return this.mainSpline;
  }

  getTotalLength(activeFork: ForkId): number {
    return this.getSpline(activeFork).totalLength;
  }

  sampleFrame(s: number, activeFork: ForkId): SplineSample {
    return this.getSpline(activeFork).sampleAtDistance(s);
  }

  getWorldPosition(s: number, d: number, height: number, activeFork: ForkId): Vec3 {
    const f = this.sampleFrame(s, activeFork);
    return {
      x: f.pos.x + f.right.x * d + f.up.x * height,
      y: f.pos.y + f.right.y * d + f.up.y * height,
      z: f.pos.z + f.right.z * d + f.up.z * height,
    };
  }

  /**
   * Computes world position on the Lap-3 Prism Shortcut bridge if active.
   */
  sampleShortcutPosition(u: number): { pos: Vec3; tangent: Vec3; right: Vec3; up: Vec3; width: number } {
    const sc = this.def.shortcut;
    const cu = clamp(u, 0, 1);
    const startSample = this.mainSpline.sampleAtDistance(sc.startFraction * this.mainSpline.totalLength);
    const endSample = this.mainSpline.sampleAtDistance(sc.endFraction * this.mainSpline.totalLength);

    const sideSign = sc.lateralOffset >= 0 ? 1 : -1;
    const pStart = vecAdd(startSample.pos, vecScale(startSample.right, sideSign * (startSample.width * 0.32)));
    const pEnd = vecAdd(endSample.pos, vecScale(endSample.right, sideSign * (endSample.width * 0.32)));

    const pos: Vec3 = {
      x: pStart.x + (pEnd.x - pStart.x) * cu,
      y: pStart.y + (pEnd.y - pStart.y) * cu + Math.sin(Math.PI * cu) * 4.5,
      z: pStart.z + (pEnd.z - pStart.z) * cu,
    };
    const tangent = vecNorm(vecSub(pEnd, pStart));
    const { right, up } = buildBasis(tangent, 0);
    return { pos, tangent, right, up, width: sc.width };
  }
}

export function wrapDistanceDiff(fromS: number, toS: number, totalLength: number): number {
  let diff = (toS - fromS) % totalLength;
  if (diff < 0) diff += totalLength;
  return diff;
}

export function signedDistanceDiff(aS: number, bS: number, totalLength: number): number {
  let diff = aS - bS;
  const half = totalLength * 0.5;
  while (diff > half) diff -= totalLength;
  while (diff < -half) diff += totalLength;
  return diff;
}
