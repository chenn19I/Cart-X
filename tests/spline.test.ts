import { describe, expect, it } from 'vitest';
import { GRAND_PRIX_ORDER, TRACKS } from '../src/data/tracks';
import { TrackGeometryModel } from '../src/game/spline';

describe('TrackGeometryModel & ClosedSpline', () => {
  it('maintains closed loop continuity and orthonormal right-handed basis', () => {
    for (const trackDef of Object.values(TRACKS)) {
      const model = new TrackGeometryModel(trackDef);
      const len = model.mainSpline.totalLength;
      expect(len).toBeGreaterThanOrEqual(5000);
      expect(len).toBeLessThanOrEqual(6800);

      const maxCurv = Math.max(...model.mainSpline.samples.map((x) => Math.abs(x.curvature)));
      expect(maxCurv).toBeLessThan(0.055);

      const r0Sample = model.sampleFrame(trackDef.ramps[0].fraction * len, 'main');
      expect(Math.abs(r0Sample.curvature)).toBeLessThan(0.002);

      const start = model.sampleFrame(0, 'main');
      const end = model.sampleFrame(len - 0.001, 'main');
      const gap = Math.hypot(
        start.pos.x - end.pos.x,
        start.pos.y - end.pos.y,
        start.pos.z - end.pos.z,
      );
      expect(gap).toBeLessThan(0.25);

      for (const s of [0, len * 0.25, len * 0.5, len * 0.75]) {
        const f = model.sampleFrame(s, 'main');
        const tLen = Math.hypot(f.tangent.x, f.tangent.y, f.tangent.z);
        const rLen = Math.hypot(f.right.x, f.right.y, f.right.z);
        const uLen = Math.hypot(f.up.x, f.up.y, f.up.z);
        expect(tLen).toBeCloseTo(1, 4);
        expect(rLen).toBeCloseTo(1, 4);
        expect(uLen).toBeCloseTo(1, 4);

        // Right orthogonal to Tangent
        const dotRT = f.right.x * f.tangent.x + f.right.y * f.tangent.y + f.right.z * f.tangent.z;
        expect(Math.abs(dotRT)).toBeLessThan(1e-4);

        // Right-handed: U = R x T
        const ux = f.right.y * f.tangent.z - f.right.z * f.tangent.y;
        const uy = f.right.z * f.tangent.x - f.right.x * f.tangent.z;
        const uz = f.right.x * f.tangent.y - f.right.y * f.tangent.x;
        expect(ux).toBeCloseTo(f.up.x, 3);
        expect(uy).toBeCloseTo(f.up.y, 3);
        expect(uz).toBeCloseTo(f.up.z, 3);
      }
    }
  });

  it('merges Fork A and Fork B with C1 continuity at s=0 and keeps length within +-10%', () => {
    for (const trackDef of Object.values(TRACKS)) {
      const model = new TrackGeometryModel(trackDef);
      const mainLen = model.getTotalLength('main');
      const forkALen = model.getTotalLength('forkA');
      const forkBLen = model.getTotalLength('forkB');

      expect(Math.abs(forkALen - mainLen) / mainLen).toBeLessThanOrEqual(0.1);
      expect(Math.abs(forkBLen - mainLen) / mainLen).toBeLessThanOrEqual(0.1);

      // At Prisma Gate s=0, all splines share exact start point and tangent
      const main0 = model.sampleFrame(0, 'main');
      const forkA0 = model.sampleFrame(0, 'forkA');
      const forkB0 = model.sampleFrame(0, 'forkB');

      expect(Math.hypot(main0.pos.x - forkA0.pos.x, main0.pos.z - forkA0.pos.z)).toBeLessThan(0.05);
      expect(Math.hypot(main0.pos.x - forkB0.pos.x, main0.pos.z - forkB0.pos.z)).toBeLessThan(0.05);

      const dotA = main0.tangent.x * forkA0.tangent.x + main0.tangent.z * forkA0.tangent.z;
      expect(dotA).toBeGreaterThan(0.999);
    }

    expect(GRAND_PRIX_ORDER).toHaveLength(3);
    expect(new Set(GRAND_PRIX_ORDER).size).toBe(3);
  });
});
