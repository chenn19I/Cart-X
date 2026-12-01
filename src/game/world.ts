import * as THREE from 'three';
import { DIMENSIONS } from '../data/dimensions';
import { bakeVertexColor, mergeColoredParts, SharedSceneMaterials } from './meshes';
import {
  createAmbientParticlesMaterial,
  createBoostPadMaterial,
  createHazardMaterial,
  createPrismaLitMaterial,
  createPrismaPortalMaterial,
  createPrismRoadMaterial,
  createPrismTerrainMaterial,
  createSkyDomeMaterial,
  createSoftBlobShadowTexture,
  createUnderglowTexture,
  createWarpTunnelMaterial,
  createWaterMirrorMaterial,
  SharedRimUniforms,
} from './shaders';
import { ClosedSpline, SplineSample, TrackGeometryModel } from './spline';
import type { ActiveProjectile, DimensionId, ForkId, HazardInstance, QualityPreset } from './types';
import { PrismParticlePool } from './vfx';

function transformedWorldPart(
  geo: THREE.BufferGeometry,
  color: string | number,
  x = 0,
  y = 0,
  z = 0,
  rx = 0,
  ry = 0,
  rz = 0,
): THREE.BufferGeometry {
  const g = bakeVertexColor(geo, color);
  geo.dispose();
  if (rx !== 0) g.rotateX(rx);
  if (ry !== 0) g.rotateY(ry);
  if (rz !== 0) g.rotateZ(rz);
  if (x !== 0 || y !== 0 || z !== 0) g.translate(x, y, z);
  return g;
}

function createRoadSegmentGeometry(
  spline: ClosedSpline,
  startFrac: number,
  endFrac: number,
  steps: number,
  roadHex: string,
  curbHex: string,
): { roadGeo: THREE.BufferGeometry; seamGeo: THREE.BufferGeometry } {
  const roadPos: number[] = [];
  const roadCol: number[] = [];
  const seamPos: number[] = [];

    const cRoad = new THREE.Color(roadHex);
    const cCenter = new THREE.Color(roadHex).multiplyScalar(0.84);
    const cCurb = new THREE.Color(curbHex);
    const cCurbAlt = new THREE.Color('#283244');
    const cWall = new THREE.Color('#202633');
  const cUnderside = new THREE.Color('#131720');
  const cDash = new THREE.Color('#f4f7fc');

  const pushTri = (
    arr: number[],
    colArr: number[] | null,
    ax: number,
    ay: number,
    az: number,
    bx: number,
    by: number,
    bz: number,
    cx: number,
    cy: number,
    cz: number,
    color?: THREE.Color,
  ) => {
    arr.push(ax, ay, az, bx, by, bz, cx, cy, cz);
    if (colArr && color) {
      colArr.push(color.r, color.g, color.b, color.r, color.g, color.b, color.r, color.g, color.b);
    }
  };

  for (let i = 0; i < steps; i++) {
    const f0 = startFrac + (endFrac - startFrac) * (i / steps);
    const f1 = startFrac + (endFrac - startFrac) * ((i + 1) / steps);
    const s0 = spline.sampleAtDistance(f0 * spline.totalLength);
    const s1 = spline.sampleAtDistance(f1 * spline.totalLength);

    const hw0 = s0.width * 0.5;
    const hw1 = s1.width * 0.5;
    const cw0 = hw0 + 1.45;
    const cw1 = hw1 + 1.45;

    const pt = (s: typeof s0, d: number, h: number) => ({
      x: s.pos.x + s.right.x * d + s.up.x * h,
      y: s.pos.y + s.right.y * d + s.up.y * h,
      z: s.pos.z + s.right.z * d + s.up.z * h,
    });

    const l0 = pt(s0, -hw0, 0);
    const m0 = pt(s0, 0, 0.02);
    const r0 = pt(s0, hw0, 0);
    const l1 = pt(s1, -hw1, 0);
    const m1 = pt(s1, 0, 0.02);
    const r1 = pt(s1, hw1, 0);

    pushTri(roadPos, roadCol, l0.x, l0.y, l0.z, m0.x, m0.y, m0.z, l1.x, l1.y, l1.z, cRoad);
    pushTri(roadPos, roadCol, m0.x, m0.y, m0.z, m1.x, m1.y, m1.z, l1.x, l1.y, l1.z, cCenter);
    pushTri(roadPos, roadCol, m0.x, m0.y, m0.z, r0.x, r0.y, r0.z, m1.x, m1.y, m1.z, cCenter);
    pushTri(roadPos, roadCol, r0.x, r0.y, r0.z, r1.x, r1.y, r1.z, m1.x, m1.y, m1.z, cRoad);

    if (i % 3 !== 2) {
      const dl0 = pt(s0, -0.22, 0.05);
      const dr0 = pt(s0, 0.22, 0.05);
      const dl1 = pt(s1, -0.22, 0.05);
      const dr1 = pt(s1, 0.22, 0.05);
      pushTri(roadPos, roadCol, dl0.x, dl0.y, dl0.z, dr0.x, dr0.y, dr0.z, dl1.x, dl1.y, dl1.z, cDash);
      pushTri(roadPos, roadCol, dr0.x, dr0.y, dr0.z, dr1.x, dr1.y, dr1.z, dl1.x, dl1.y, dl1.z, cDash);
    }

    const cl0 = pt(s0, -cw0, 0.34);
    const cr0 = pt(s0, cw0, 0.34);
    const cl1 = pt(s1, -cw1, 0.34);
    const cr1 = pt(s1, cw1, 0.34);
    const curbCol = i % 2 === 0 ? cCurb : cCurbAlt;
    pushTri(roadPos, roadCol, cl0.x, cl0.y, cl0.z, l0.x, l0.y, l0.z, cl1.x, cl1.y, cl1.z, curbCol);
    pushTri(roadPos, roadCol, l0.x, l0.y, l0.z, l1.x, l1.y, l1.z, cl1.x, cl1.y, cl1.z, curbCol);
    pushTri(roadPos, roadCol, r0.x, r0.y, r0.z, cr0.x, cr0.y, cr0.z, r1.x, r1.y, r1.z, curbCol);
    pushTri(roadPos, roadCol, cr0.x, cr0.y, cr0.z, cr1.x, cr1.y, cr1.z, r1.x, r1.y, r1.z, curbCol);

    const bl0 = pt(s0, -cw0 + 0.4, -1.5);
    const br0 = pt(s0, cw0 - 0.4, -1.5);
    const bl1 = pt(s1, -cw1 + 0.4, -1.5);
    const br1 = pt(s1, cw1 - 0.4, -1.5);
    pushTri(roadPos, roadCol, cl0.x, cl0.y, cl0.z, cl1.x, cl1.y, cl1.z, bl0.x, bl0.y, bl0.z, cWall);
    pushTri(roadPos, roadCol, cl1.x, cl1.y, cl1.z, bl1.x, bl1.y, bl1.z, bl0.x, bl0.y, bl0.z, cWall);
    pushTri(roadPos, roadCol, cr0.x, cr0.y, cr0.z, br0.x, br0.y, br0.z, cr1.x, cr1.y, cr1.z, cWall);
    pushTri(roadPos, roadCol, br0.x, br0.y, br0.z, br1.x, br1.y, br1.z, cr1.x, cr1.y, cr1.z, cWall);
    pushTri(roadPos, roadCol, bl0.x, bl0.y, bl0.z, bl1.x, bl1.y, bl1.z, br0.x, br0.y, br0.z, cUnderside);
    pushTri(roadPos, roadCol, bl1.x, bl1.y, bl1.z, br1.x, br1.y, br1.z, br0.x, br0.y, br0.z, cUnderside);

    const sl0i = pt(s0, -hw0 + 0.55, 0.08);
    const sl0o = pt(s0, -hw0 - 0.16, 0.08);
    const sl1i = pt(s1, -hw1 + 0.55, 0.08);
    const sl1o = pt(s1, -hw1 - 0.16, 0.08);
    pushTri(seamPos, null, sl0o.x, sl0o.y, sl0o.z, sl0i.x, sl0i.y, sl0i.z, sl1o.x, sl1o.y, sl1o.z);
    pushTri(seamPos, null, sl0i.x, sl0i.y, sl0i.z, sl1i.x, sl1i.y, sl1i.z, sl1o.x, sl1o.y, sl1o.z);

    const sr0i = pt(s0, hw0 - 0.55, 0.08);
    const sr0o = pt(s0, hw0 + 0.16, 0.08);
    const sr1i = pt(s1, hw1 - 0.55, 0.08);
    const sr1o = pt(s1, hw1 + 0.16, 0.08);
    pushTri(seamPos, null, sr0i.x, sr0i.y, sr0i.z, sr0o.x, sr0o.y, sr0o.z, sr1i.x, sr1i.y, sr1i.z);
    pushTri(seamPos, null, sr0o.x, sr0o.y, sr0o.z, sr1o.x, sr1o.y, sr1o.z, sr1i.x, sr1i.y, sr1i.z);
  }

  const roadGeo = new THREE.BufferGeometry();
  roadGeo.setAttribute('position', new THREE.Float32BufferAttribute(roadPos, 3));
  roadGeo.setAttribute('color', new THREE.Float32BufferAttribute(roadCol, 3));
  roadGeo.computeVertexNormals();

  const seamGeo = new THREE.BufferGeometry();
  seamGeo.setAttribute('position', new THREE.Float32BufferAttribute(seamPos, 3));
  seamGeo.computeVertexNormals();

  return { roadGeo, seamGeo };
}

interface ForkAnchoredMeta {
  group: THREE.Object3D;
  fraction: number;
  lateralOffset: number;
  heightOffset: number;
  inForkZone: boolean;
}

interface HazardVisualNode {
  group: THREE.Group;
  telegraphRing: THREE.Mesh;
  burstPillar: THREE.Mesh;
  fraction: number;
  lateralOffset: number;
  inForkZone: boolean;
}

interface ItemBoxVisualNode {
  group: THREE.Group;
  outerCube: THREE.Mesh;
  innerCore: THREE.Mesh;
  fraction: number;
  lateralOffset: number;
  inForkZone: boolean;
}

interface TransientVfx {
  kind: 'shockwave' | 'grapple' | 'lightning' | 'prism_burst' | 'sonic_ring';
  mesh: THREE.Mesh;
  age: number;
  duration: number;
}

interface AnimatedWorldNode {
  mesh: THREE.Object3D;
  mode: 'spinY' | 'spinXYZ' | 'bob' | 'pulse';
  baseY: number;
  speed: number;
  phase: number;
}

// Pre-allocated scratch objects for zero-GC updates
const _tSky = new THREE.Color();
const _tTop = new THREE.Color();
const _tGround = new THREE.Color();
const _tRoad = new THREE.Color();
const _tAccent = new THREE.Color();
const _tLight = new THREE.Color();
const _blendTmp = new THREE.Color();
const _mBasis = new THREE.Matrix4();
const _vX = new THREE.Vector3();
const _vY = new THREE.Vector3();
const _vZ = new THREE.Vector3();
const _vUp = new THREE.Vector3(0, 1, 0);
const _vFwdRef = new THREE.Vector3(0, 0, 1);
const _vStart = new THREE.Vector3();
const _vEnd = new THREE.Vector3();
const _vDelta = new THREE.Vector3();

export class RaceWorld3D {
  readonly scene: THREE.Scene;
  readonly rimUniforms: SharedRimUniforms;
  readonly mats: SharedSceneMaterials;
  readonly skyDome: THREE.Mesh;
  readonly sunLight: THREE.DirectionalLight;
  readonly backLight: THREE.DirectionalLight;
  readonly hemiLight: THREE.HemisphereLight;
  readonly warpTunnelMesh: THREE.Mesh;
  readonly vfx: PrismParticlePool;

  private shadowMapSize = 1024;

  private trackGroup = new THREE.Group();
  private showroomGroup = new THREE.Group();
  private cloudGroup = new THREE.Group();
  private ambientParticles: THREE.Points;

  private mainMiddleGroup = new THREE.Group();
  private forkAMiddleGroup = new THREE.Group();
  private forkBMiddleGroup = new THREE.Group();
  private shortcutGroup = new THREE.Group();
  private showroomHalos: THREE.Mesh[] = [];
  private gatePillar: THREE.Mesh | null = null;
  private gateCrystal: THREE.Mesh | null = null;
  private gateDashGroup: THREE.Group | null = null;
  private gateDashCore: THREE.Mesh | null = null;
  private animatedWorldNodes: AnimatedWorldNode[] = [];
  private countdownRedBulbs: THREE.Mesh[] = [];
  private countdownGreenBulbs: THREE.Mesh[] = [];

  private currentTrackModel: TrackGeometryModel | null = null;
  private forkStartFrac = 0.24;
  private forkEndFrac = 0.56;

  private itemBoxNodes: ItemBoxVisualNode[] = [];
  private fragmenNodes: ForkAnchoredMeta[] = [];
  private hazardNodes: HazardVisualNode[] = [];
  private projectileMeshes = new Map<number, THREE.Group>();
  private transientVfx: TransientVfx[] = [];

  private persistentGeos: THREE.BufferGeometry[] = [];
  private disposableGeos: THREE.BufferGeometry[] = [];
  private disposableTextures: THREE.Texture[] = [];

  private currSky = new THREE.Color(DIMENSIONS.base.palette.sky);
  private currSkyTop = new THREE.Color(DIMENSIONS.base.palette.skyTop);
  private currGround = new THREE.Color(DIMENSIONS.base.palette.ground);
  private currRoad = new THREE.Color(DIMENSIONS.base.palette.road);
  private currAccent = new THREE.Color(DIMENSIONS.base.palette.accent);
  private currLight = new THREE.Color(DIMENSIONS.base.palette.light);
  private currStar = 0.15;

  constructor() {
    this.scene = new THREE.Scene();
    const base = DIMENSIONS.base.palette;
    this.scene.background = this.currSky.clone();
    this.scene.fog = new THREE.Fog(base.sky, 75, 340);

    this.rimUniforms = {
      uRimColor: { value: new THREE.Color(base.light) },
      uAccentColor: { value: new THREE.Color(base.accent) },
      uRimStrength: { value: 0.48 },
      uTime: { value: 0 },
    };

    const blobTex = createSoftBlobShadowTexture();
    const underglowTex = createUnderglowTexture();
    this.disposableTextures.push(blobTex, underglowTex);

    this.mats = {
      skyMat: createSkyDomeMaterial(base.sky, base.skyTop),
      roadMat: createPrismRoadMaterial(this.rimUniforms),
      groundMat: createPrismTerrainMaterial(this.rimUniforms),
      seamMat: new THREE.MeshBasicMaterial({ color: base.accent, toneMapped: false }),
      portalMat: createPrismaPortalMaterial(),
      canopyMat: new THREE.MeshPhongMaterial({
        color: '#8ee7ff',
        vertexColors: true,
        flatShading: true,
        transparent: true,
        opacity: 0.46,
        shininess: 110,
        specular: new THREE.Color('#ffffff'),
        side: THREE.DoubleSide,
      }),
      propMat: createPrismaLitMaterial({ color: '#ffffff', vertexColors: true, shininess: 28 }, this.rimUniforms),
      kartMat: createPrismaLitMaterial({ color: '#ffffff', vertexColors: true, shininess: 52 }, this.rimUniforms),
      boostPadMat: createBoostPadMaterial(base.light, base.accent),
      hazardMat: createHazardMaterial(base.accent),
      shadowMat: new THREE.MeshBasicMaterial({
        map: blobTex,
        transparent: true,
        depthWrite: false,
      }),
      underglowMat: new THREE.MeshBasicMaterial({
        map: underglowTex,
        vertexColors: true,
        transparent: true,
        opacity: 0.72,
        blending: THREE.AdditiveBlending,
        depthWrite: false,
        toneMapped: false,
      }),
      fxMat: new THREE.MeshBasicMaterial({
        color: '#ffffff',
        vertexColors: true,
        transparent: true,
        opacity: 0.72,
      }),
      shieldMat: new THREE.MeshBasicMaterial({
        color: '#ffffff',
        vertexColors: true,
        transparent: true,
        opacity: 0.22,
        blending: THREE.AdditiveBlending,
        depthWrite: false,
        side: THREE.DoubleSide,
      }),
      odoMat: createPrismaLitMaterial(
        { color: base.accent, emissive: base.accent, emissiveIntensity: 0.45, shininess: 80 },
        this.rimUniforms,
      ),
      warpTunnelMat: createWarpTunnelMaterial(),
      waterMat: createWaterMirrorMaterial(base.sky, base.accent),
      particleMat: createAmbientParticlesMaterial(),
      flameMat: new THREE.MeshBasicMaterial({ color: '#ffffff', vertexColors: true, toneMapped: false }),
      trailMat: new THREE.MeshBasicMaterial({
        color: '#ffffff',
        vertexColors: true,
        transparent: true,
        opacity: 0.82,
        side: THREE.DoubleSide,
        depthWrite: false,
        forceSinglePass: true,
        toneMapped: false,
      }),
    };

    const skyGeo = new THREE.SphereGeometry(520, 20, 14);
    this.persistentGeos.push(skyGeo);
    this.skyDome = new THREE.Mesh(skyGeo, this.mats.skyMat);
    this.scene.add(this.skyDome);

    this.hemiLight = new THREE.HemisphereLight(base.sky, base.ground, 0.92);
    this.scene.add(this.hemiLight);

    this.sunLight = new THREE.DirectionalLight('#fff8eb', 1.62);
    this.sunLight.position.set(70, 110, -85);
    this.sunLight.castShadow = true;
    this.sunLight.shadow.mapSize.set(1024, 1024);
    this.sunLight.shadow.camera.left = -46;
    this.sunLight.shadow.camera.right = 46;
    this.sunLight.shadow.camera.top = 46;
    this.sunLight.shadow.camera.bottom = -46;
    this.sunLight.shadow.camera.near = 15;
    this.sunLight.shadow.camera.far = 260;
    this.sunLight.shadow.bias = -0.0005;
    this.sunLight.shadow.normalBias = 0.04;
    this.scene.add(this.sunLight);
    this.scene.add(this.sunLight.target);

    // Opposite chromatic rim back-light for crisp 3-point separation
    this.backLight = new THREE.DirectionalLight(base.accent, 0.55);
    this.backLight.position.set(-65, 48, 82);
    this.scene.add(this.backLight);
    this.scene.add(this.backLight.target);

    this.buildClouds();
    this.scene.add(this.cloudGroup);

    this.ambientParticles = this.buildAmbientParticles();
    this.scene.add(this.ambientParticles);

    const tunnelGeo = new THREE.CylinderGeometry(7, 16, 46, 12, 1, true);
    tunnelGeo.rotateX(Math.PI / 2);
    this.persistentGeos.push(tunnelGeo);
    this.warpTunnelMesh = new THREE.Mesh(tunnelGeo, this.mats.warpTunnelMat);
    this.warpTunnelMesh.visible = false;
    this.warpTunnelMesh.renderOrder = 999;
    this.scene.add(this.warpTunnelMesh);

    this.scene.add(this.trackGroup);
    this.scene.add(this.showroomGroup);

    this.vfx = new PrismParticlePool();
    this.scene.add(this.vfx.mesh);
  }

  getMaterialCount(): number {
    return Object.keys(this.mats).length;
  }

  private buildClouds(): void {
    const cloudParts: THREE.BufferGeometry[] = [];
    const offsets: [number, number, number, number][] = [
      [0, 0, 0, 7.5],
      [6.5, -1.2, 2.5, 5.4],
      [-6.2, -1.4, -2.0, 5.2],
      [2.2, 2.0, -3.5, 4.6],
    ];
    for (const [x, y, z, r] of offsets) {
      const g = new THREE.IcosahedronGeometry(r, 0);
      g.scale(1.4, 0.55, 1.1);
      g.translate(x, y, z);
      cloudParts.push(bakeVertexColor(g, '#ffffff'));
      g.dispose();
    }
    const cloudGeo = mergeColoredParts(cloudParts);
    this.persistentGeos.push(cloudGeo);

    for (let i = 0; i < 12; i++) {
      const ang = (i / 12) * Math.PI * 2;
      const rad = 175 + (i % 3) * 65;
      const m = new THREE.Mesh(cloudGeo, this.mats.propMat);
      m.position.set(Math.cos(ang) * rad, 84 + (i % 4) * 11, Math.sin(ang) * rad);
      m.rotation.y = ang + 0.5;
      m.scale.setScalar(0.9 + (i % 3) * 0.35);
      this.cloudGroup.add(m);
    }
  }

  private buildAmbientParticles(): THREE.Points {
    const count = 420;
    const positions = new Float32Array(count * 3);
    const sizes = new Float32Array(count);
    for (let i = 0; i < count; i++) {
      positions[i * 3] = (Math.random() - 0.5) * 150;
      positions[i * 3 + 1] = (Math.random() - 0.3) * 56;
      positions[i * 3 + 2] = (Math.random() - 0.5) * 150;
      sizes[i] = 2.6 + Math.random() * 3.2;
    }
    const geo = new THREE.BufferGeometry();
    geo.setAttribute('position', new THREE.BufferAttribute(positions, 3));
    geo.setAttribute('aSize', new THREE.BufferAttribute(sizes, 1));
    this.persistentGeos.push(geo);
    const pts = new THREE.Points(geo, this.mats.particleMat);
    pts.frustumCulled = false;
    return pts;
  }

  updateSunShadowFocus(target: THREE.Vector3): void {
    const sx = Math.round(target.x);
    const sy = Math.round(target.y);
    const sz = Math.round(target.z);
    this.sunLight.target.position.set(sx, sy, sz);
    this.sunLight.position.set(sx + 65, sy + 105, sz - 80);
    this.backLight.target.position.set(sx, sy, sz);
    this.backLight.position.set(sx - 65, sy + 48, sz + 82);
  }

  applyQualityPreset(preset: QualityPreset): void {
    const targetSize = preset === 'high' ? 2048 : 1024;
    if (this.shadowMapSize !== targetSize) {
      this.shadowMapSize = targetSize;
      this.sunLight.shadow.mapSize.set(targetSize, targetSize);
      if (this.sunLight.shadow.map) {
        this.sunLight.shadow.map.dispose();
        this.sunLight.shadow.map = null;
      }
    }
    this.sunLight.castShadow = preset !== 'low';
    this.backLight.intensity = preset === 'high' ? 0.72 : preset === 'medium' ? 0.52 : 0.25;
    this.ambientParticles.visible = preset !== 'low';
    this.vfx.mesh.visible = preset !== 'low';
  }

  clearTrack(): void {
    this.trackGroup.clear();
    this.showroomGroup.clear();
    this.showroomHalos = [];
    this.animatedWorldNodes = [];
    this.vfx.clear();
    this.mainMiddleGroup = new THREE.Group();
    this.forkAMiddleGroup = new THREE.Group();
    this.forkBMiddleGroup = new THREE.Group();
    this.shortcutGroup = new THREE.Group();
    this.itemBoxNodes = [];
    this.fragmenNodes = [];
    this.hazardNodes = [];
    this.countdownRedBulbs = [];
    this.countdownGreenBulbs = [];
    this.gatePillar = null;
    this.gateCrystal = null;
    this.gateDashGroup = null;
    this.gateDashCore = null;
    this.currentTrackModel = null;

    for (const grp of this.projectileMeshes.values()) {
      this.scene.remove(grp);
      grp.traverse((child) => {
        if ((child as THREE.Mesh).isMesh) {
          (child as THREE.Mesh).geometry.dispose();
        }
      });
    }
    this.projectileMeshes.clear();

    for (const vfx of this.transientVfx) {
      this.scene.remove(vfx.mesh);
      vfx.mesh.geometry.dispose();
    }
    this.transientVfx = [];

    for (const g of this.disposableGeos) g.dispose();
    this.disposableGeos = [];
  }

  dispose(): void {
    this.clearTrack();
    for (const g of this.persistentGeos) g.dispose();
    this.persistentGeos = [];
    for (const tex of this.disposableTextures) tex.dispose();
    this.disposableTextures = [];
    for (const mat of Object.values(this.mats)) {
      (mat as THREE.Material).dispose();
    }
  }

  /**
   * Builds the illuminated 3D Prismatic Showroom Stage when browsing garage / showcase.
   */
  buildShowroomStage(): void {
    this.clearTrack();
    this.showroomGroup.visible = true;
    this.cloudGroup.visible = true;
    this.updateSunShadowFocus(_vStart.set(0, 0, 0));

    // Matte Obsidian Faceted Studio Floor
    const floorGeo = new THREE.CircleGeometry(52, 36);
    floorGeo.rotateX(-Math.PI / 2);
    const darkFloor = bakeVertexColor(floorGeo, '#0f1626');
    floorGeo.dispose();
    this.disposableGeos.push(darkFloor);
    const floorMesh = new THREE.Mesh(darkFloor, this.mats.propMat);
    floorMesh.position.y = -0.64;
    floorMesh.receiveShadow = true;
    this.showroomGroup.add(floorMesh);

    // Three-tier dark obsidian octagonal prism turntable pedestal
    const pedGeo = mergeColoredParts([
      transformedWorldPart(new THREE.CylinderGeometry(3.65, 4.15, 0.26, 8), '#0e131e', 0, -0.50, 0),
      transformedWorldPart(new THREE.CylinderGeometry(2.96, 3.35, 0.24, 8), '#161e2e', 0, -0.24, 0),
      transformedWorldPart(new THREE.CylinderGeometry(2.44, 2.58, 0.14, 8), '#232f47', 0, -0.05, 0),
    ]);
    this.disposableGeos.push(pedGeo);
    const pedMesh = new THREE.Mesh(pedGeo, this.mats.propMat);
    pedMesh.receiveShadow = true;
    pedMesh.castShadow = true;
    this.showroomGroup.add(pedMesh);

    // Glowing Warp Seam rings & 16 radial studio telemetry spokes
    const seamParts: THREE.BufferGeometry[] = [];
    const ring1 = new THREE.TorusGeometry(2.68, 0.055, 6, 8);
    ring1.rotateX(Math.PI / 2);
    ring1.rotateY(Math.PI / 8);
    ring1.translate(0, 0.03, 0);
    seamParts.push(ring1);
    const ring2 = new THREE.TorusGeometry(3.85, 0.045, 6, 8);
    ring2.rotateX(Math.PI / 2);
    ring2.rotateY(Math.PI / 8);
    ring2.translate(0, -0.35, 0);
    seamParts.push(ring2);
    const ring3 = new THREE.TorusGeometry(6.8, 0.04, 5, 24);
    ring3.rotateX(Math.PI / 2);
    ring3.translate(0, -0.60, 0);
    seamParts.push(ring3);
    for (let i = 0; i < 16; i++) {
      const ang = (i / 16) * Math.PI * 2;
      const strip = new THREE.BoxGeometry(0.08, 0.03, 20);
      strip.translate(0, -0.60, 14.5);
      strip.rotateY(ang);
      seamParts.push(strip);
    }
    const seamMerged = mergeColoredParts(
      seamParts.map((s) => {
        const nb = s.index ? s.toNonIndexed() : s.clone();
        if (nb.getAttribute('uv')) nb.deleteAttribute('uv');
        s.dispose();
        return nb;
      }),
    );
    this.disposableGeos.push(seamMerged);
    this.showroomGroup.add(new THREE.Mesh(seamMerged, this.mats.seamMat));

    // Counter-rotating Triangular Prism Halo Rings framing the kart
    for (let i = 0; i < 2; i++) {
      const hGeo = new THREE.TorusGeometry(4.4 + i * 1.25, 0.065, 4, 3);
      this.disposableGeos.push(hGeo);
      const hMesh = new THREE.Mesh(hGeo, this.mats.seamMat);
      hMesh.position.set(0, 2.3, -4.6 - i * 1.3);
      hMesh.rotation.z = i === 0 ? 0.2 : -0.3;
      this.showroomHalos.push(hMesh);
      this.showroomGroup.add(hMesh);
    }

    // 3-Point Studio Illumination (Warm Key + Cool Cyan Rim + Chromatic Edge Fill, balanced against bloom)
    const fillWarm = new THREE.PointLight('#fff4e2', 12, 30, 1.4);
    fillWarm.position.set(4.8, 3.8, 5.4);
    const fillCool = new THREE.PointLight('#3dd6f5', 10, 28, 1.4);
    fillCool.position.set(-5.2, 2.8, -3.4);
    const fillEdge = new THREE.PointLight('#ff8f4c', 7, 22, 1.4);
    fillEdge.position.set(0, 1.0, -5.0);
    this.showroomGroup.add(fillWarm, fillCool, fillEdge);

    // Semicircle of crystal monoliths + floating bobbing diamond crystals
    const monoGeo = mergeColoredParts([
      transformedWorldPart(new THREE.BoxGeometry(1.8, 7.5, 1.8), '#1a2232', 0, 3.75, 0),
      transformedWorldPart(new THREE.ConeGeometry(1.4, 4.2, 4), '#ffffff', 0, 9.6, 0, 0, Math.PI / 4, 0),
    ]);
    const shardGeo = bakeVertexColor(new THREE.OctahedronGeometry(0.55, 0), '#3DD6F5');
    this.disposableGeos.push(monoGeo, shardGeo);
    const monoInst = new THREE.InstancedMesh(monoGeo, this.mats.propMat, 10);
    monoInst.castShadow = true;
    const dummy = new THREE.Object3D();
    for (let i = 0; i < 10; i++) {
      const ang = -Math.PI * 0.85 + (i / 9) * Math.PI * 1.7;
      const dist = 14 + (i % 2) * 3.5;
      dummy.position.set(Math.sin(ang) * dist, -0.65, -Math.cos(ang) * dist);
      dummy.rotation.y = ang;
      dummy.scale.setScalar(0.85 + (i % 3) * 0.28);
      dummy.updateMatrix();
      monoInst.setMatrixAt(i, dummy.matrix);

      if (i < 8) {
        const sMesh = new THREE.Mesh(shardGeo, this.mats.odoMat);
        const sy = 1.6 + (i % 3) * 0.9;
        sMesh.position.set(Math.sin(ang + 0.2) * (dist - 3.5), sy, -Math.cos(ang + 0.2) * (dist - 3.5));
        this.showroomGroup.add(sMesh);
        this.animatedWorldNodes.push({ mesh: sMesh, mode: 'bob', baseY: sy, speed: 1.8 + (i % 3) * 0.4, phase: i * 0.7 });
      }
    }
    monoInst.instanceMatrix.needsUpdate = true;
    this.showroomGroup.add(monoInst);
  }

  buildTrack(
    model: TrackGeometryModel,
    fragmenPickups: { id: number; s: number; d: number; fraction?: number; lateralFraction?: number }[],
    itemBoxes: { id: number; s: number; d: number; fraction?: number; lateralFraction?: number }[],
    hazards: HazardInstance[],
  ): void {
    this.clearTrack();
    this.currentTrackModel = model;
    this.showroomGroup.visible = false;
    this.cloudGroup.visible = true;
    const def = model.def;

    // Multi-band vertex-colored faceted terrain keeping inner valley clear
    const groundGeo = new THREE.PlaneGeometry(1160, 1160, 44, 44);
    groundGeo.rotateX(-Math.PI / 2);
    const nonIdxGround = groundGeo.toNonIndexed();
    groundGeo.dispose();
    const gPos = nonIdxGround.getAttribute('position');
    const gCol = new Float32Array(gPos.count * 3);
    const cFloor = new THREE.Color('#c8c8c8');
    const cSlope = new THREE.Color('#a6a6a6');
    const cPeak = new THREE.Color('#ffffff');

    for (let i = 0; i < gPos.count; i++) {
      const gx = gPos.getX(i);
      const gz = gPos.getZ(i);
      const dist = Math.hypot(gx, gz);
      let rim = -4.8;
      if (dist > 235) {
        const ridge = Math.abs(Math.sin(gx * 0.025 + gz * 0.015)) * 28 + Math.cos(gz * 0.035) * 10;
        rim = -4.8 + (dist - 235) * 0.22 + ridge;
      }
      gPos.setY(i, rim);

      const bandCol = rim > 26 ? cPeak : rim > 4 ? cSlope : cFloor;
      gCol[i * 3] = bandCol.r;
      gCol[i * 3 + 1] = bandCol.g;
      gCol[i * 3 + 2] = bandCol.b;
    }
    nonIdxGround.setAttribute('color', new THREE.BufferAttribute(gCol, 3));
    nonIdxGround.computeVertexNormals();
    this.disposableGeos.push(nonIdxGround);
    const groundMesh = new THREE.Mesh(nonIdxGround, this.mats.groundMat);
    groundMesh.receiveShadow = true;
    this.trackGroup.add(groundMesh);

    const fStart = Math.min(def.forkA.startFraction, def.forkB.startFraction);
    const fEnd = Math.max(def.forkA.endFraction, def.forkB.endFraction);
    this.forkStartFrac = fStart;
    this.forkEndFrac = fEnd;

    const segPre = createRoadSegmentGeometry(model.mainSpline, 0, fStart, 64, '#ffffff', '#c5cad4');
    const segPost = createRoadSegmentGeometry(model.mainSpline, fEnd, 1, 104, '#ffffff', '#c5cad4');
    const segMidMain = createRoadSegmentGeometry(model.mainSpline, fStart, fEnd, 76, '#ffffff', '#c5cad4');
    const segMidA = createRoadSegmentGeometry(model.forkASpline, fStart, fEnd, 76, '#ffffff', '#e0e6f2');
    const segMidB = createRoadSegmentGeometry(model.forkBSpline, fStart, fEnd, 76, '#ffffff', '#d4dde8');

    for (const seg of [segPre, segPost, segMidMain, segMidA, segMidB]) {
      this.disposableGeos.push(seg.roadGeo, seg.seamGeo);
    }

    const makeRoadMesh = (geo: THREE.BufferGeometry) => {
      const m = new THREE.Mesh(geo, this.mats.roadMat);
      m.receiveShadow = true;
      return m;
    };

    this.trackGroup.add(
      makeRoadMesh(segPre.roadGeo),
      new THREE.Mesh(segPre.seamGeo, this.mats.seamMat),
      makeRoadMesh(segPost.roadGeo),
      new THREE.Mesh(segPost.seamGeo, this.mats.seamMat),
    );

    this.mainMiddleGroup.add(makeRoadMesh(segMidMain.roadGeo), new THREE.Mesh(segMidMain.seamGeo, this.mats.seamMat));
    this.forkAMiddleGroup.add(makeRoadMesh(segMidA.roadGeo), new THREE.Mesh(segMidA.seamGeo, this.mats.seamMat));
    this.forkBMiddleGroup.add(makeRoadMesh(segMidB.roadGeo), new THREE.Mesh(segMidB.seamGeo, this.mats.seamMat));

    this.forkAMiddleGroup.visible = false;
    this.forkBMiddleGroup.visible = false;
    this.trackGroup.add(this.mainMiddleGroup, this.forkAMiddleGroup, this.forkBMiddleGroup);

    this.buildViaductPillars(model.mainSpline);
    this.buildCornerChevrons(model);
    this.buildTrackLightPylons(model);

    // Lap-3 Prism Shortcut glowing crystal bridge
    const scSteps = 24;
    const scParts: THREE.BufferGeometry[] = [];
    for (let i = 0; i < scSteps; i++) {
      const a = model.sampleShortcutPosition(i / scSteps);
      const b = model.sampleShortcutPosition((i + 1) / scSteps);
      const hw = a.width * 0.5;
      const al = { x: a.pos.x - a.right.x * hw, y: a.pos.y, z: a.pos.z - a.right.z * hw };
      const ar = { x: a.pos.x + a.right.x * hw, y: a.pos.y, z: a.pos.z + a.right.z * hw };
      const bl = { x: b.pos.x - b.right.x * hw, y: b.pos.y, z: b.pos.z - b.right.z * hw };
      const br = { x: b.pos.x + b.right.x * hw, y: b.pos.y, z: b.pos.z + b.right.z * hw };
      const g = new THREE.BufferGeometry();
      g.setAttribute(
        'position',
        new THREE.Float32BufferAttribute(
          [
            al.x, al.y, al.z, ar.x, ar.y, ar.z, bl.x, bl.y, bl.z,
            ar.x, ar.y, ar.z, br.x, br.y, br.z, bl.x, bl.y, bl.z,
          ],
          3,
        ),
      );
      scParts.push(bakeVertexColor(g, '#ffffff'));
      g.dispose();
    }
    const scMerged = mergeColoredParts(scParts);
    this.disposableGeos.push(scMerged);
    this.shortcutGroup.add(new THREE.Mesh(scMerged, this.mats.seamMat));
    this.shortcutGroup.visible = false;
    this.trackGroup.add(this.shortcutGroup);

    // Start/Finish Prisma Gate + Ahead Countdown Light Gantry
    this.buildPrismaGate(model);
    this.buildCountdownGantry(model);

    // Fork-Aligned Boost Pads with Metallic Edge Rails
    const padGeo = new THREE.PlaneGeometry(5.2, 9.2);
    padGeo.rotateX(-Math.PI / 2);
    const padFrameGeo = mergeColoredParts([
      transformedWorldPart(new THREE.BoxGeometry(0.32, 0.16, 9.4), '#1f2636', -2.75, 0.08, 0),
      transformedWorldPart(new THREE.BoxGeometry(0.32, 0.16, 9.4), '#1f2636', 2.75, 0.08, 0),
    ]);
    this.disposableGeos.push(padGeo, padFrameGeo);

    const placePadInGroup = (group: THREE.Group, spline: ClosedSpline, frac: number, latFrac: number) => {
      const f = spline.sampleAtDistance(frac * spline.totalLength);
      const padGroup = new THREE.Group();
      padGroup.add(new THREE.Mesh(padGeo, this.mats.boostPadMat));
      padGroup.add(new THREE.Mesh(padFrameGeo, this.mats.propMat));
      this.placeOnFrame(padGroup, f, latFrac * (f.width * 0.5), 0.14);
      group.add(padGroup);
    };

    for (const pad of def.boostPads) {
      if (pad.fraction >= fStart && pad.fraction <= fEnd) {
        placePadInGroup(this.mainMiddleGroup, model.mainSpline, pad.fraction, pad.lateralFraction);
        placePadInGroup(this.forkAMiddleGroup, model.forkASpline, pad.fraction, pad.lateralFraction);
        placePadInGroup(this.forkBMiddleGroup, model.forkBSpline, pad.fraction, pad.lateralFraction);
      } else {
        placePadInGroup(this.trackGroup, model.mainSpline, pad.fraction, pad.lateralFraction);
      }
    }

    // Fork-Aligned Sculpted Jump Ramps with Side Pylons
    const rampGeo = mergeColoredParts([
      transformedWorldPart(new THREE.BoxGeometry(8.8, 1.35, 9.6), '#F4A259', 0, 0, 0, 0.24, 0, 0),
      transformedWorldPart(new THREE.BoxGeometry(9.0, 0.28, 0.7), '#FFF6DA', 0, 1.5, -4.4),
      transformedWorldPart(new THREE.BoxGeometry(0.45, 1.9, 1.1), '#1f2636', -4.4, 0.9, -4.1),
      transformedWorldPart(new THREE.BoxGeometry(0.45, 1.9, 1.1), '#1f2636', 4.4, 0.9, -4.1),
    ]);
    this.disposableGeos.push(rampGeo);

    const placeRampInGroup = (group: THREE.Group, spline: ClosedSpline, frac: number, latFrac: number) => {
      const f = spline.sampleAtDistance(frac * spline.totalLength);
      const m = new THREE.Mesh(rampGeo, this.mats.propMat);
      m.castShadow = true;
      this.placeOnFrame(m, f, latFrac * (f.width * 0.5), 0.45);
      group.add(m);
    };

    for (const r of def.ramps) {
      if (r.fraction >= fStart && r.fraction <= fEnd) {
        placeRampInGroup(this.mainMiddleGroup, model.mainSpline, r.fraction, r.lateralFraction);
        placeRampInGroup(this.forkAMiddleGroup, model.forkASpline, r.fraction, r.lateralFraction);
        placeRampInGroup(this.forkBMiddleGroup, model.forkBSpline, r.fraction, r.lateralFraction);
      } else {
        placeRampInGroup(this.trackGroup, model.mainSpline, r.fraction, r.lateralFraction);
      }
    }

    // Multi-Part Item Boxes (Always White-Gold per PRD 6.3!)
    const outerBoxGeo = mergeColoredParts([
      transformedWorldPart(new THREE.BoxGeometry(1.62, 1.62, 1.62), '#FFF8DC'),
      transformedWorldPart(new THREE.BoxGeometry(1.74, 0.22, 1.74), '#F4A259', 0, 0.72, 0),
      transformedWorldPart(new THREE.BoxGeometry(1.74, 0.22, 1.74), '#F4A259', 0, -0.72, 0),
    ]);
    const innerBoxCoreGeo = bakeVertexColor(new THREE.OctahedronGeometry(0.68, 0), '#FFD166');
    this.disposableGeos.push(outerBoxGeo, innerBoxCoreGeo);

    const mainLen = model.mainSpline.totalLength;
    for (const box of itemBoxes) {
      const frac = box.fraction ?? box.s / mainLen;
      const f = model.mainSpline.sampleAtDistance(frac * mainLen);
      const latOff = box.lateralFraction !== undefined ? box.lateralFraction * (f.width * 0.5) : box.d;

      const grp = new THREE.Group();
      const outerCube = new THREE.Mesh(outerBoxGeo, this.mats.kartMat);
      outerCube.castShadow = true;
      const innerCore = new THREE.Mesh(innerBoxCoreGeo, this.mats.flameMat);
      grp.add(outerCube, innerCore);
      this.placeOnFrame(grp, f, latOff, 1.35);

      this.itemBoxNodes.push({
        group: grp,
        outerCube,
        innerCore,
        fraction: frac,
        lateralOffset: latOff,
        inForkZone: frac >= fStart && frac <= fEnd,
      });
      this.trackGroup.add(grp);
    }

    // Multi-Part Fragmen Crystals with Tilted Halo Ring
    const fragBodyGeo = bakeVertexColor(new THREE.ConeGeometry(0.55, 1.15, 5), '#ffffff');
    const fragBaseGeo = bakeVertexColor(new THREE.ConeGeometry(0.55, 0.75, 5), '#ffffff');
    fragBaseGeo.rotateX(Math.PI);
    fragBaseGeo.translate(0, -0.95, 0);
    const fragCoreGeo = mergeColoredParts([fragBodyGeo, fragBaseGeo]);
    fragCoreGeo.translate(0, 0.45, 0);
    const fragRingGeo = new THREE.TorusGeometry(0.95, 0.055, 4, 8);
    fragRingGeo.rotateX(Math.PI * 0.36);
    this.disposableGeos.push(fragCoreGeo, fragRingGeo);

    for (const frag of fragmenPickups) {
      const frac = frag.fraction ?? frag.s / mainLen;
      const f = model.mainSpline.sampleAtDistance(frac * mainLen);
      const latOff = frag.lateralFraction !== undefined ? frag.lateralFraction * (f.width * 0.5) : frag.d;

      const grp = new THREE.Group();
      const crystal = new THREE.Mesh(fragCoreGeo, this.mats.odoMat);
      crystal.castShadow = true;
      const halo = new THREE.Mesh(fragRingGeo, this.mats.seamMat);
      grp.add(crystal, halo);
      this.placeOnFrame(grp, f, latOff, 1.15);

      this.fragmenNodes.push({
        group: grp,
        fraction: frac,
        lateralOffset: latOff,
        heightOffset: 1.15,
        inForkZone: frac >= fStart && frac <= fEnd,
      });
      this.trackGroup.add(grp);
    }

    // Independent 3D Dimension Hazards (Ground Disc + Shrinking Telegraph Ring + Rising Burst Pillar)
    const hazDiscGeo = new THREE.PlaneGeometry(5.6, 5.6);
    hazDiscGeo.rotateX(-Math.PI / 2);
    const hazTeleRingGeo = new THREE.TorusGeometry(2.6, 0.14, 4, 16);
    hazTeleRingGeo.rotateX(Math.PI / 2);
    const hazPillarGeo = new THREE.ConeGeometry(1.85, 5.8, 5);
    hazPillarGeo.translate(0, 2.9, 0);
    this.disposableGeos.push(hazDiscGeo, hazTeleRingGeo, hazPillarGeo);

    for (const haz of hazards) {
      const frac = haz.fraction;
      const f = model.mainSpline.sampleAtDistance(frac * mainLen);
      const latOff = haz.lateralFraction !== undefined ? haz.lateralFraction * (f.width * 0.5) : haz.d;

      const grp = new THREE.Group();
      const disc = new THREE.Mesh(hazDiscGeo, this.mats.hazardMat);
      disc.position.y = 0.04;
      const telegraphRing = new THREE.Mesh(hazTeleRingGeo, this.mats.seamMat);
      telegraphRing.position.y = 0.25;
      const burstPillar = new THREE.Mesh(hazPillarGeo, this.mats.seamMat);
      burstPillar.visible = false;
      grp.add(disc, telegraphRing, burstPillar);
      this.placeOnFrame(grp, f, latOff, 0.12);
      grp.visible = false;

      this.hazardNodes.push({
        group: grp,
        telegraphRing,
        burstPillar,
        fraction: frac,
        lateralOffset: latOff,
        inForkZone: frac >= fStart && frac <= fEnd,
      });
      this.trackGroup.add(grp);
    }

    this.buildBiomeLandmarks(model);
  }

  private buildViaductPillars(spline: ClosedSpline): void {
    const pillarGeo = mergeColoredParts([
      transformedWorldPart(new THREE.CylinderGeometry(1.3, 1.9, 34, 6), '#384052', 0, -17, 0),
      transformedWorldPart(new THREE.BoxGeometry(5.8, 1.3, 2.8), '#505a70', 0, -1.6, 0),
    ]);
    this.disposableGeos.push(pillarGeo);

    const spots: THREE.Object3D[] = [];
    const stepFrac = 0.032;
    for (let f = 0.04; f < 0.96; f += stepFrac) {
      const s = spline.sampleAtDistance(f * spline.totalLength);
      if (s.pos.y > 2.2) {
        const d = new THREE.Object3D();
        d.position.set(s.pos.x, s.pos.y - 0.5, s.pos.z);
        d.rotation.y = Math.atan2(-s.tangent.x, -s.tangent.z);
        spots.push(d);
      }
    }
    if (spots.length === 0) return;

    const inst = new THREE.InstancedMesh(pillarGeo, this.mats.propMat, spots.length);
    inst.castShadow = true;
    inst.receiveShadow = true;
    spots.forEach((d, idx) => {
      d.updateMatrix();
      inst.setMatrixAt(idx, d.matrix);
    });
    inst.instanceMatrix.needsUpdate = true;
    this.trackGroup.add(inst);
  }

  private buildCornerChevrons(model: TrackGeometryModel): void {
    const postGeo = mergeColoredParts([
      transformedWorldPart(new THREE.BoxGeometry(0.24, 3.2, 0.24), '#1b2230', 0, 1.6, 0),
      transformedWorldPart(new THREE.BoxGeometry(2.2, 1.25, 0.18), '#131824', 0, 2.55, 0),
    ]);
    const chevronGeo = new THREE.ConeGeometry(0.45, 0.95, 3);
    chevronGeo.rotateZ(-Math.PI / 2);
    chevronGeo.translate(0, 2.55, 0.14);
    this.disposableGeos.push(postGeo, chevronGeo);

    const transforms: THREE.Matrix4[] = [];
    const dummy = new THREE.Object3D();
    const samples = model.mainSpline.samples;

    for (let i = 0; i < samples.length; i += 10) {
      const s = samples[i];
      if (Math.abs(s.curvature) < 0.015) continue;
      const side = Math.sign(s.curvature); // positive curvature turns left -> outer edge is +right
      const dist = s.width * 0.5 + 1.9;
      dummy.position.set(
        s.pos.x + s.right.x * side * dist,
        s.pos.y + s.right.y * side * dist,
        s.pos.z + s.right.z * side * dist,
      );
      const yaw = Math.atan2(-s.tangent.x, -s.tangent.z);
      dummy.rotation.set(0, yaw - side * 0.38, 0);
      dummy.scale.set(side > 0 ? -1 : 1, 1, 1);
      dummy.updateMatrix();
      transforms.push(dummy.matrix.clone());
    }

    if (transforms.length === 0) return;

    const postInst = new THREE.InstancedMesh(postGeo, this.mats.propMat, transforms.length);
    const chevInst = new THREE.InstancedMesh(chevronGeo, this.mats.seamMat, transforms.length);
    transforms.forEach((m, idx) => {
      postInst.setMatrixAt(idx, m);
      chevInst.setMatrixAt(idx, m);
    });
    postInst.instanceMatrix.needsUpdate = true;
    chevInst.instanceMatrix.needsUpdate = true;
    this.trackGroup.add(postInst, chevInst);
  }

  private buildTrackLightPylons(model: TrackGeometryModel): void {
    const pylonGeo = mergeColoredParts([
      transformedWorldPart(new THREE.BoxGeometry(0.32, 6.2, 0.42), '#19202e', 0, 3.1, 0),
      transformedWorldPart(new THREE.BoxGeometry(1.75, 0.28, 0.36), '#29354d', -0.7, 6.0, 0, 0, 0, 0.14),
    ]);
    const barGeo = new THREE.BoxGeometry(1.45, 0.14, 0.24);
    barGeo.translate(-0.7, 5.82, 0);
    this.disposableGeos.push(pylonGeo, barGeo);

    const matrices: THREE.Matrix4[] = [];
    const dummy = new THREE.Object3D();
    for (let i = 0; i < 24; i++) {
      const frac = i / 24;
      const f = model.mainSpline.sampleAtDistance(frac * model.mainSpline.totalLength);
      const side = i % 2 === 0 ? 1 : -1;
      const dist = f.width * 0.5 + 1.55;
      dummy.position.set(
        f.pos.x + f.right.x * side * dist,
        f.pos.y + f.right.y * side * dist,
        f.pos.z + f.right.z * side * dist,
      );
      const yaw = Math.atan2(-f.tangent.x, -f.tangent.z);
      dummy.rotation.set(0, yaw + (side < 0 ? Math.PI : 0), 0);
      dummy.scale.set(1, 1, 1);
      dummy.updateMatrix();
      matrices.push(dummy.matrix.clone());
    }
    if (matrices.length === 0) return;

    const pInst = new THREE.InstancedMesh(pylonGeo, this.mats.propMat, matrices.length);
    const bInst = new THREE.InstancedMesh(barGeo, this.mats.seamMat, matrices.length);
    pInst.castShadow = true;
    matrices.forEach((m, idx) => {
      pInst.setMatrixAt(idx, m);
      bInst.setMatrixAt(idx, m);
    });
    pInst.instanceMatrix.needsUpdate = true;
    bInst.instanceMatrix.needsUpdate = true;
    this.trackGroup.add(pInst, bInst);
  }

  private buildPrismaGate(model: TrackGeometryModel): void {
    const gFrame = model.sampleFrame(0, 'main');
    const gateGroup = new THREE.Group();
    gateGroup.position.set(gFrame.pos.x, gFrame.pos.y, gFrame.pos.z);
    const gZ = new THREE.Vector3(gFrame.tangent.x, gFrame.tangent.y, gFrame.tangent.z).negate();
    const gX = new THREE.Vector3(gFrame.right.x, gFrame.right.y, gFrame.right.z);
    const gY = new THREE.Vector3(gFrame.up.x, gFrame.up.y, gFrame.up.z);
    gateGroup.quaternion.setFromRotationMatrix(new THREE.Matrix4().makeBasis(gX, gY, gZ));

    const gateArchGeo = mergeColoredParts([
      transformedWorldPart(new THREE.BoxGeometry(2.1, 17, 2.2), '#1f2533', -11.4, 8.5, 0),
      transformedWorldPart(new THREE.BoxGeometry(2.1, 17, 2.2), '#1f2533', 11.4, 8.5, 0),
      transformedWorldPart(new THREE.BoxGeometry(1.2, 11, 3.2), '#2e384f', -12.6, 5.5, 0, 0, 0, -0.15),
      transformedWorldPart(new THREE.BoxGeometry(1.2, 11, 3.2), '#2e384f', 12.6, 5.5, 0, 0, 0, 0.15),
      transformedWorldPart(new THREE.BoxGeometry(25.2, 1.3, 1.9), '#252d3e', 0, 15.8, 0),
      transformedWorldPart(new THREE.CylinderGeometry(0, 13.5, 6.8, 3), '#ffffff', 0, 19.8, 0, 0, Math.PI / 6, 0),
    ]);
    this.disposableGeos.push(gateArchGeo);
    const archMesh = new THREE.Mesh(gateArchGeo, this.mats.propMat);
    archMesh.castShadow = true;
    gateGroup.add(archMesh);

    // Floating centerpiece crystal above arch
    const gateCrysGeo = new THREE.OctahedronGeometry(1.85, 0);
    this.disposableGeos.push(gateCrysGeo);
    this.gateCrystal = new THREE.Mesh(gateCrysGeo, this.mats.odoMat);
    this.gateCrystal.position.set(0, 12.4, 0);
    gateGroup.add(this.gateCrystal);

    const pillarGeo = new THREE.CylinderGeometry(0.85, 2.2, 150, 6, 1, true);
    this.disposableGeos.push(pillarGeo);
    this.gatePillar = new THREE.Mesh(pillarGeo, this.mats.seamMat);
    this.gatePillar.position.set(0, 92, 0);
    gateGroup.add(this.gatePillar);

    // Swirling Hex-Vortex Energy Portal Curtain under Gate Arch
    const portalGeo = new THREE.PlaneGeometry(20.4, 14.0);
    this.disposableGeos.push(portalGeo);
    const portalMesh = new THREE.Mesh(portalGeo, this.mats.portalMat);
    portalMesh.position.set(0, 7.6, 0);
    gateGroup.add(portalMesh);

    // Checkered Start Line Strip
    const startParts: THREE.BufferGeometry[] = [];
    for (let c = 0; c < 12; c++) {
      const x = -8.25 + c * 1.5;
      startParts.push(
        transformedWorldPart(
          new THREE.PlaneGeometry(1.5, 1.4),
          c % 2 === 0 ? '#FFFFFF' : '#182030',
          x,
          0.11,
          -0.7,
          -Math.PI / 2,
          0,
          0,
        ),
      );
      startParts.push(
        transformedWorldPart(
          new THREE.PlaneGeometry(1.5, 1.4),
          c % 2 === 1 ? '#FFFFFF' : '#182030',
          x,
          0.11,
          0.7,
          -Math.PI / 2,
          0,
          0,
        ),
      );
    }
    const lineGeo = mergeColoredParts(startParts);
    this.disposableGeos.push(lineGeo);
    gateGroup.add(new THREE.Mesh(lineGeo, this.mats.propMat));

    this.trackGroup.add(gateGroup);
  }

  private buildCountdownGantry(model: TrackGeometryModel): void {
    // Dedicated Countdown Start Gantry at s = 36 facing oncoming racers on s = 7..28
    const cFrame = model.sampleFrame(36, 'main');
    const gantryGroup = new THREE.Group();
    this.placeOnFrame(gantryGroup, cFrame, 0, 0);

    const gantryGeo = mergeColoredParts([
      transformedWorldPart(new THREE.BoxGeometry(1.0, 9.4, 1.2), '#1d2433', -10.8, 4.7, 0),
      transformedWorldPart(new THREE.BoxGeometry(1.0, 9.4, 1.2), '#1d2433', 10.8, 4.7, 0),
      transformedWorldPart(new THREE.BoxGeometry(22.6, 0.95, 1.3), '#273146', 0, 8.9, 0),
    ]);
    const socketGeo = bakeVertexColor(new THREE.BoxGeometry(1.45, 1.45, 0.95), '#111622');
    const redBulbGeo = bakeVertexColor(new THREE.OctahedronGeometry(0.62, 0), '#FF3B30');
    const greenBulbGeo = bakeVertexColor(new THREE.OctahedronGeometry(0.65, 0), '#4CD964');
    this.disposableGeos.push(gantryGeo, socketGeo, redBulbGeo, greenBulbGeo);

    const gMesh = new THREE.Mesh(gantryGeo, this.mats.propMat);
    gMesh.castShadow = true;
    gantryGroup.add(gMesh);

    for (let i = 0; i < 3; i++) {
      const lx = (i - 1) * 2.55;
      const ly = 7.35;
      const sock = new THREE.Mesh(socketGeo, this.mats.propMat);
      sock.position.set(lx, ly, 0.42);
      gantryGroup.add(sock);

      const red = new THREE.Mesh(redBulbGeo, this.mats.flameMat);
      red.position.set(lx, ly, 0.96);
      red.visible = false;
      gantryGroup.add(red);
      this.countdownRedBulbs.push(red);

      const green = new THREE.Mesh(greenBulbGeo, this.mats.flameMat);
      green.position.set(lx, ly, 0.96);
      green.visible = false;
      gantryGroup.add(green);
      this.countdownGreenBulbs.push(green);
    }
    this.trackGroup.add(gantryGroup);

    // Painted Starting Grid Slots matching s = 28 - idx * 4.2, d = ±3.2
    const slotGeo = mergeColoredParts([
      transformedWorldPart(new THREE.PlaneGeometry(2.6, 0.24), '#F0F6FF', 0, 0.11, -1.6, -Math.PI / 2, 0, 0),
      transformedWorldPart(new THREE.PlaneGeometry(0.24, 2.2), '#3DD6F5', -1.2, 0.11, -0.5, -Math.PI / 2, 0, 0),
      transformedWorldPart(new THREE.PlaneGeometry(0.24, 2.2), '#3DD6F5', 1.2, 0.11, -0.5, -Math.PI / 2, 0, 0),
    ]);
    this.disposableGeos.push(slotGeo);
    for (let idx = 0; idx < 6; idx++) {
      const slotS = 28 - idx * 4.2;
      const slotD = (idx % 2 === 0 ? -1 : 1) * 3.2;
      const sFrame = model.sampleFrame(slotS, 'main');
      const m = new THREE.Mesh(slotGeo, this.mats.propMat);
      this.placeOnFrame(m, sFrame, slotD, 0);
      this.trackGroup.add(m);
    }
  }

  setCountdownLights(phase: 'countdown' | 'racing' | 'paused' | 'menu', countdownValue: number, raceTimeSec = 0): void {
    const showGreen = phase === 'countdown' ? countdownValue <= 0 : phase === 'racing' && raceTimeSec < 1.8;
    const redCount =
      phase === 'countdown' && countdownValue > 0 ? Math.max(1, Math.min(3, 4 - countdownValue)) : 0;

    for (let i = 0; i < this.countdownRedBulbs.length; i++) {
      this.countdownRedBulbs[i].visible = !showGreen && i < redCount;
      this.countdownGreenBulbs[i].visible = showGreen;
    }
  }

  private buildBiomeLandmarks(model: TrackGeometryModel): void {
    const biome = model.def.biome;

    // 1. Overpass Road Arches (Distinct per biome)
    const archParts: THREE.BufferGeometry[] = (() => {
      switch (biome) {
        case 'nusantara':
          return [
            transformedWorldPart(new THREE.BoxGeometry(2.6, 14, 3.2), '#4c5261', -12.2, 7, 0),
            transformedWorldPart(new THREE.BoxGeometry(2.6, 14, 3.2), '#4c5261', 12.2, 7, 0),
            transformedWorldPart(new THREE.ConeGeometry(2.8, 5.5, 4), '#d8cfc0', -12.2, 16.5, 0, 0, Math.PI / 4, 0),
            transformedWorldPart(new THREE.ConeGeometry(2.8, 5.5, 4), '#d8cfc0', 12.2, 16.5, 0, 0, Math.PI / 4, 0),
            transformedWorldPart(new THREE.BoxGeometry(26, 1.3, 1.4), '#757d91', 0, 14.5, 0),
            transformedWorldPart(new THREE.OctahedronGeometry(1.3, 0), '#FFF6DA', 0, 12.8, 0),
          ];
        case 'kaldera':
          return [
            transformedWorldPart(new THREE.BoxGeometry(2.2, 15, 2.4), '#232533', -11.4, 7.2, 0, 0, 0, -0.18),
            transformedWorldPart(new THREE.BoxGeometry(2.2, 15, 2.4), '#232533', 11.4, 7.2, 0, 0, 0, 0.18),
            transformedWorldPart(new THREE.OctahedronGeometry(2.2, 0), '#ffffff', 0, 15.8, 0),
          ];
        case 'cavern':
          return [
            transformedWorldPart(new THREE.ConeGeometry(2.8, 16, 5), '#2b243f', -11.6, 7.8, 0, 0, 0, -0.16),
            transformedWorldPart(new THREE.ConeGeometry(2.8, 16, 5), '#2b243f', 11.6, 7.8, 0, 0, 0, 0.16),
            transformedWorldPart(new THREE.BoxGeometry(21, 1.6, 2.2), '#372e52', 0, 14.8, 0),
            transformedWorldPart(new THREE.OctahedronGeometry(2.1, 0), '#3DD6F5', 0, 12.8, 0),
            // Hanging stalactite amethyst clusters under cavern arch
            transformedWorldPart(new THREE.ConeGeometry(0.95, 3.8, 5), '#CC79A7', -5.4, 12.6, 0, Math.PI, 0, 0),
            transformedWorldPart(new THREE.ConeGeometry(0.85, 3.2, 5), '#3DD6F5', 5.4, 12.8, 0, Math.PI, 0, 0),
          ];
        case 'reef':
          return [
            transformedWorldPart(new THREE.CylinderGeometry(1.1, 1.8, 15, 6), '#f0e2ca', -11.8, 7.5, 0, 0, 0, 0.14),
            transformedWorldPart(new THREE.CylinderGeometry(1.1, 1.8, 15, 6), '#f0e2ca', 11.8, 7.5, 0, 0, 0, -0.14),
            transformedWorldPart(new THREE.ConeGeometry(2.2, 5.2, 5), '#E69F00', -10.8, 15.8, 0, 0, 0, -0.25),
            transformedWorldPart(new THREE.ConeGeometry(2.2, 5.2, 5), '#E69F00', 10.8, 15.8, 0, 0, 0, 0.25),
            transformedWorldPart(new THREE.BoxGeometry(21, 0.9, 1.6), '#56B4E9', 0, 15.4, 0),
          ];
        case 'astral':
          return [
            transformedWorldPart(new THREE.CylinderGeometry(0.9, 1.3, 18, 6), '#1f2648', -11.6, 9, 0, 0, 0, 0.08),
            transformedWorldPart(new THREE.CylinderGeometry(0.9, 1.3, 18, 6), '#1f2648', 11.6, 9, 0, 0, 0, -0.08),
            transformedWorldPart(new THREE.TorusGeometry(6.8, 0.42, 4, 18), '#F0E442', 0, 16.2, 0),
            transformedWorldPart(new THREE.OctahedronGeometry(1.8, 0), '#FFFFFF', 0, 16.2, 0),
          ];
        default: // skyline
          return [
            transformedWorldPart(new THREE.BoxGeometry(1.7, 19, 2.2), '#1e273a', -11.8, 9.2, 0, 0, 0, 0.12),
            transformedWorldPart(new THREE.BoxGeometry(1.7, 19, 2.2), '#1e273a', 11.8, 9.2, 0, 0, 0, -0.12),
            transformedWorldPart(new THREE.BoxGeometry(22.4, 1.0, 1.6), '#344666', 0, 17.5, 0),
            transformedWorldPart(new THREE.BoxGeometry(18.0, 0.25, 0.35), '#3DD6F5', 0, 16.8, 0.9),
            transformedWorldPart(new THREE.OctahedronGeometry(1.7, 0), '#3DD6F5', 0, 19.6, 0),
          ];
      }
    })();
    const archGeo = mergeColoredParts(archParts);
    this.disposableGeos.push(archGeo);

    for (const frac of [0.18, 0.42, 0.67, 0.88]) {
      const f = model.mainSpline.sampleAtDistance(frac * model.mainSpline.totalLength);
      const m = new THREE.Mesh(archGeo, this.mats.propMat);
      m.castShadow = true;
      this.placeOnFrame(m, f, 0, 0);
      this.trackGroup.add(m);
    }

    // 2. Biome Centerpieces (anchored in open loop basins, clear of x=0 start straight)
    if (biome === 'kaldera' || biome === 'cavern' || biome === 'reef') {
      const cx = biome === 'cavern' ? 118 : -115;
      const cz = biome === 'cavern' ? -25 : -15;
      const lakeRad = biome === 'reef' ? 320 : 190;
      const lakeGeo = new THREE.CircleGeometry(lakeRad, 36);
      lakeGeo.rotateX(-Math.PI / 2);
      this.disposableGeos.push(lakeGeo);
      const lakeMesh = new THREE.Mesh(lakeGeo, this.mats.waterMat);
      lakeMesh.position.set(cx, biome === 'cavern' ? -1.8 : biome === 'reef' ? -1.6 : -1.2, cz);
      this.trackGroup.add(lakeMesh);

      const islandParts =
        biome === 'cavern'
          ? [
              transformedWorldPart(new THREE.CylinderGeometry(8, 12, 4, 6), '#261f3a', 0, 0, 0),
              transformedWorldPart(new THREE.ConeGeometry(4.2, 16, 5), '#3DD6F5', 0, 9.5, 0),
              transformedWorldPart(new THREE.ConeGeometry(2.6, 11, 5), '#CC79A7', 4.5, 6.2, 2.2, 0, 0, -0.22),
            ]
          : biome === 'reef'
            ? [
                transformedWorldPart(new THREE.CylinderGeometry(10, 14, 3.6, 7), '#eadbc3', 0, 0, 0),
                transformedWorldPart(new THREE.ConeGeometry(3.2, 15, 6), '#E69F00', 0, 8.5, 0),
                transformedWorldPart(new THREE.OctahedronGeometry(2.4, 0), '#56B4E9', 0, 18.2, 0),
              ]
            : [
                transformedWorldPart(new THREE.CylinderGeometry(9, 13, 4, 6), '#292c3c', 0, 0, 0),
                transformedWorldPart(new THREE.OctahedronGeometry(4.5, 0), '#ffffff', 0, 9.5, 0),
              ];
      const islandGeo = mergeColoredParts(islandParts);
      this.disposableGeos.push(islandGeo);
      const island = new THREE.Mesh(islandGeo, this.mats.propMat);
      island.position.set(cx, 0, cz);
      this.trackGroup.add(island);
      if (biome === 'reef') {
        const beaconGeo = bakeVertexColor(new THREE.OctahedronGeometry(2.8, 0), '#FFF6DA');
        const beamGeo = mergeColoredParts([
          transformedWorldPart(new THREE.ConeGeometry(4.2, 26, 6, 1, true), '#FFF6DA', 13, 0, 0, 0, 0, Math.PI / 2),
          transformedWorldPart(new THREE.ConeGeometry(4.2, 26, 6, 1, true), '#3DD6F5', -13, 0, 0, 0, 0, -Math.PI / 2),
        ]);
        this.disposableGeos.push(beaconGeo, beamGeo);
        const beaconGroup = new THREE.Group();
        beaconGroup.position.set(cx, 19.8, cz);
        beaconGroup.add(new THREE.Mesh(beaconGeo, this.mats.flameMat));
        beaconGroup.add(new THREE.Mesh(beamGeo, this.mats.shieldMat));
        this.trackGroup.add(beaconGroup);
        this.animatedWorldNodes.push({ mesh: beaconGroup, mode: 'spinY', baseY: 19.8, speed: 1.4, phase: 0 });
      } else {
        this.animatedWorldNodes.push({ mesh: island, mode: 'spinY', baseY: 0, speed: 0.35, phase: 0 });
        if (biome === 'kaldera') {
          const magmaShardGeo = bakeVertexColor(new THREE.OctahedronGeometry(2.1, 0), '#FF6B35');
          this.disposableGeos.push(magmaShardGeo);
          for (let k = 0; k < 4; k++) {
            const ang = (k / 4) * Math.PI * 2;
            const ms = new THREE.Mesh(magmaShardGeo, this.mats.flameMat);
            const sy = 10 + (k % 2) * 3;
            ms.position.set(cx + Math.cos(ang) * 14, sy, cz + Math.sin(ang) * 14);
            this.trackGroup.add(ms);
            this.animatedWorldNodes.push({ mesh: ms, mode: 'bob', baseY: sy, speed: 1.9, phase: k * 1.4 });
          }
        }
      }
    } else if (biome === 'nusantara') {
      // Floating glowing Nusantara Sky-Lanterns around canyon valley
      const lanternGeo = mergeColoredParts([
        transformedWorldPart(new THREE.CylinderGeometry(1.4, 1.0, 2.4, 6), '#F4A259', 0, 0, 0),
        transformedWorldPart(new THREE.OctahedronGeometry(0.9, 0), '#FFF6DA', 0, -0.4, 0),
      ]);
      this.disposableGeos.push(lanternGeo);
      for (let i = 0; i < 16; i++) {
        const f = model.mainSpline.sampleAtDistance((i / 16) * model.mainSpline.totalLength);
        const side = i % 2 === 0 ? 1 : -1;
        const m = new THREE.Mesh(lanternGeo, this.mats.flameMat);
        const ly = f.pos.y + 10 + (i % 4) * 3.5;
        m.position.set(f.pos.x + f.right.x * side * 22, ly, f.pos.z + f.right.z * side * 22);
        this.trackGroup.add(m);
        this.animatedWorldNodes.push({ mesh: m, mode: 'bob', baseY: ly, speed: 1.4, phase: i * 0.9 });
      }
    } else if (biome === 'skyline') {
      const skyRingGeo = new THREE.TorusGeometry(24, 0.52, 4, 18);
      this.disposableGeos.push(skyRingGeo);
      for (const [idx, frac] of [0.15, 0.56, 0.84].entries()) {
        const f = model.mainSpline.sampleAtDistance(frac * model.mainSpline.totalLength);
        const ring = new THREE.Mesh(skyRingGeo, this.mats.seamMat);
        this.placeOnFrame(ring, f, 0, 4.5);
        this.trackGroup.add(ring);
        this.animatedWorldNodes.push({ mesh: ring, mode: 'spinY', baseY: ring.position.y, speed: 0.9, phase: idx });
      }
    } else if (biome === 'astral') {
      // Celestial Planetoid + 3-axis Armillary Spheres floating in eastern sky basin
      const planetGeo = mergeColoredParts([
        transformedWorldPart(new THREE.IcosahedronGeometry(12, 1), '#352e6e', 0, 0, 0),
        transformedWorldPart(new THREE.TorusGeometry(20, 1.1, 4, 24), '#F0E442', 0, 0, 0, Math.PI * 0.42, 0.25, 0),
      ]);
      this.disposableGeos.push(planetGeo);
      const planet = new THREE.Mesh(planetGeo, this.mats.propMat);
      planet.position.set(128, 76, -32);
      this.trackGroup.add(planet);
      this.animatedWorldNodes.push({ mesh: planet, mode: 'spinY', baseY: 76, speed: 0.22, phase: 0 });

      const armillaryRadii = [32, 42, 52];
      for (let i = 0; i < armillaryRadii.length; i++) {
        const ringGeo = new THREE.TorusGeometry(armillaryRadii[i], 0.62, 5, 28);
        this.disposableGeos.push(ringGeo);
        const ring = new THREE.Mesh(ringGeo, i === 1 ? this.mats.propMat : this.mats.seamMat);
        const ry = 76;
        ring.position.set(128, ry, -32);
        ring.rotation.set(0.35 + i * 0.42, i * 0.6, 0.25);
        this.trackGroup.add(ring);
        this.animatedWorldNodes.push({ mesh: ring, mode: 'spinXYZ', baseY: ry, speed: 0.28 + i * 0.14, phase: i * 1.1 });
      }
    }

    // 3. Primary Landmarks
    const propParts: THREE.BufferGeometry[] = (() => {
      switch (biome) {
        case 'nusantara':
          return [
            transformedWorldPart(new THREE.BoxGeometry(5.6, 4.2, 5.6), '#585c66', 0, 2.1, 0),
            transformedWorldPart(new THREE.BoxGeometry(3.8, 6.2, 3.8), '#7c8291', 0, 7.0, 0),
            transformedWorldPart(new THREE.ConeGeometry(2.5, 7.8, 4), '#dfd7c6', 0, 13.8, 0, 0, Math.PI / 4, 0),
          ];
        case 'kaldera':
          return [
            transformedWorldPart(new THREE.ConeGeometry(4.4, 17, 5), '#353242', 0, 8.5, 0),
            transformedWorldPart(new THREE.OctahedronGeometry(2.6, 0), '#b0c2d9', 0, 19.2, 0),
          ];
        case 'cavern':
          return [
            transformedWorldPart(new THREE.ConeGeometry(3.6, 19, 5), '#463370', 0, 9.5, 0),
            transformedWorldPart(new THREE.ConeGeometry(2.2, 13, 5), '#3DD6F5', 2.8, 6.5, 1.8, 0, 0, -0.28),
            transformedWorldPart(new THREE.ConeGeometry(1.9, 10, 5), '#CC79A7', -2.4, 5.0, -1.6, 0, 0, 0.30),
          ];
        case 'reef':
          return [
            transformedWorldPart(new THREE.CylinderGeometry(1.4, 3.2, 6, 6), '#e5d4b7', 0, 3.0, 0),
            transformedWorldPart(new THREE.ConeGeometry(2.6, 13, 5), '#E69F00', 0, 10.5, 0),
            transformedWorldPart(new THREE.ConeGeometry(1.8, 8.5, 5), '#56B4E9', 2.6, 8.0, 0.8, 0, 0, -0.35),
          ];
        case 'astral':
          return [
            transformedWorldPart(new THREE.CylinderGeometry(4.2, 5.0, 9, 8), '#232b4f', 0, 4.5, 0),
            transformedWorldPart(new THREE.SphereGeometry(4.1, 8, 5, 0, Math.PI * 2, 0, Math.PI * 0.5), '#3c4a7d', 0, 9.0, 0),
            transformedWorldPart(new THREE.CylinderGeometry(0.65, 0.85, 8, 6), '#F0E442', 1.8, 12.2, 0, 0, 0, -0.65),
          ];
        default: // skyline
          return [
            transformedWorldPart(new THREE.BoxGeometry(5.4, 24, 5.4), '#1f283d', 0, 12, 0),
            transformedWorldPart(new THREE.BoxGeometry(0.45, 22, 5.7), '#FFF6DA', 0, 12, 0),
            transformedWorldPart(new THREE.BoxGeometry(5.7, 22, 0.45), '#FFF6DA', 0, 12, 0),
            transformedWorldPart(new THREE.ConeGeometry(3.4, 9.5, 4), '#8cb4e8', 0, 28.5, 0, 0, Math.PI / 4, 0),
          ];
      }
    })();
    const propGeo = mergeColoredParts(propParts);
    this.disposableGeos.push(propGeo);

    const isClearOfTracks = (px: number, pz: number, clearance: number): boolean => {
      for (const sp of [model.mainSpline, model.forkASpline, model.forkBSpline]) {
        for (let k = 0; k < sp.samples.length; k += 6) {
          const s = sp.samples[k];
          if (Math.hypot(px - s.pos.x, pz - s.pos.z) < s.width * 0.5 + clearance) {
            return false;
          }
        }
      }
      return true;
    };

    const monoMatrices: THREE.Matrix4[] = [];
    const dummy = new THREE.Object3D();
    for (let i = 0; i < 56; i++) {
      const frac = i / 56;
      const sample = model.mainSpline.sampleAtDistance(frac * model.mainSpline.totalLength);
      const side = i % 2 === 0 ? 1 : -1;
      const dist = sample.width * 0.5 + 24 + (i % 3) * 14;
      let px = sample.pos.x + sample.right.x * side * dist;
      let pz = sample.pos.z + sample.right.z * side * dist;
      if (!isClearOfTracks(px, pz, 11)) {
        px = sample.pos.x - sample.right.x * side * dist;
        pz = sample.pos.z - sample.right.z * side * dist;
        if (!isClearOfTracks(px, pz, 11)) continue;
      }
      const baseY = biome === 'skyline' ? sample.pos.y - 12 : Math.max(-3.5, sample.pos.y - 3.5);
      dummy.position.set(px, baseY, pz);
      dummy.rotation.y = i * 1.13;
      const scale = 0.8 + (i % 4) * 0.35;
      dummy.scale.set(scale, scale * (1 + (i % 2) * 0.32), scale);
      dummy.updateMatrix();
      monoMatrices.push(dummy.matrix.clone());
    }
    if (monoMatrices.length > 0) {
      const monoInst = new THREE.InstancedMesh(propGeo, this.mats.propMat, monoMatrices.length);
      monoInst.castShadow = true;
      monoMatrices.forEach((mat, idx) => monoInst.setMatrixAt(idx, mat));
      monoInst.instanceMatrix.needsUpdate = true;
      this.trackGroup.add(monoInst);
    }

    // 4. Secondary Biome Props
    const secParts: THREE.BufferGeometry[] = (() => {
      switch (biome) {
        case 'nusantara':
          return [
            transformedWorldPart(new THREE.CylinderGeometry(0.45, 0.68, 4.2, 5), '#5a4332', 0, 2.1, 0),
            transformedWorldPart(new THREE.ConeGeometry(3.1, 5.4, 6), '#387549', 0, 5.8, 0),
            transformedWorldPart(new THREE.ConeGeometry(2.2, 4.4, 6), '#529c60', 0, 8.6, 0),
          ];
        case 'kaldera':
          return [
            transformedWorldPart(new THREE.CylinderGeometry(1.6, 1.9, 10, 6), '#232634', 0, 5, 0),
            transformedWorldPart(new THREE.CylinderGeometry(1.2, 1.4, 14, 6), '#34394d', 2.2, 7, 1.4),
          ];
        case 'cavern':
          return [
            transformedWorldPart(new THREE.CylinderGeometry(0.55, 0.8, 4.8, 5), '#2b243f', 0, 2.4, 0),
            transformedWorldPart(new THREE.ConeGeometry(2.8, 2.2, 6), '#3DD6F5', 0, 5.4, 0),
          ];
        case 'reef':
          return [
            transformedWorldPart(new THREE.CylinderGeometry(2.2, 3.0, 2.2, 6), '#dfcdb2', 0, 1.1, 0),
            transformedWorldPart(new THREE.OctahedronGeometry(1.4, 0), '#FFF6DA', 0, 3.2, 0),
          ];
        case 'astral':
          return [
            transformedWorldPart(new THREE.OctahedronGeometry(2.6, 0), '#2d375c', 0, 0, 0),
            transformedWorldPart(new THREE.TorusGeometry(3.8, 0.25, 4, 10), '#F0E442', 0, 0, 0, Math.PI / 2, 0, 0),
          ];
        default: // skyline
          return [
            transformedWorldPart(new THREE.ConeGeometry(5.6, 8.5, 6), '#3b465e', 0, -4.2, 0, Math.PI, 0, 0),
            transformedWorldPart(new THREE.CylinderGeometry(5.6, 5.6, 0.9, 6), '#c4d2e6', 0, 0.45, 0),
            transformedWorldPart(new THREE.OctahedronGeometry(1.6, 0), '#3DD6F5', 0, 3.2, 0),
          ];
      }
    })();
    const secondaryGeo = mergeColoredParts(secParts);
    this.disposableGeos.push(secondaryGeo);

    const secMatrices: THREE.Matrix4[] = [];
    for (let i = 0; i < 84; i++) {
      const frac = (i + 0.35) / 84;
      const sample = model.mainSpline.sampleAtDistance(frac * model.mainSpline.totalLength);
      const side = i % 2 === 0 ? -1 : 1;
      const dist = sample.width * 0.5 + 16 + (i % 4) * 8;
      let px = sample.pos.x + sample.right.x * side * dist;
      let pz = sample.pos.z + sample.right.z * side * dist;
      if (!isClearOfTracks(px, pz, 8.5)) {
        px = sample.pos.x - sample.right.x * side * dist;
        pz = sample.pos.z - sample.right.z * side * dist;
        if (!isClearOfTracks(px, pz, 8.5)) continue;
      }
      const posY =
        biome === 'skyline' || biome === 'astral'
          ? sample.pos.y + 4 + ((i % 3) - 1) * 5
          : Math.max(-3.5, sample.pos.y - 2.6);
      dummy.position.set(px, posY, pz);
      dummy.rotation.y = i * 2.17;
      dummy.scale.setScalar(0.85 + (i % 3) * 0.25);
      dummy.updateMatrix();
      secMatrices.push(dummy.matrix.clone());
    }
    if (secMatrices.length > 0) {
      const secInst = new THREE.InstancedMesh(secondaryGeo, this.mats.propMat, secMatrices.length);
      secInst.castShadow = true;
      secMatrices.forEach((mat, idx) => secInst.setMatrixAt(idx, mat));
      secInst.instanceMatrix.needsUpdate = true;
      this.trackGroup.add(secInst);
    }
  }

  private placeOnFrame(
    obj: THREE.Object3D,
    f: SplineSample,
    d: number,
    h: number,
  ): void {
    obj.position.set(
      f.pos.x + f.right.x * d + f.up.x * h,
      f.pos.y + f.right.y * d + f.up.y * h,
      f.pos.z + f.right.z * d + f.up.z * h,
    );
    _vX.set(f.right.x, f.right.y, f.right.z);
    _vY.set(f.up.x, f.up.y, f.up.z);
    _vZ.set(-f.tangent.x, -f.tangent.y, -f.tangent.z);
    _mBasis.makeBasis(_vX, _vY, _vZ);
    obj.quaternion.setFromRotationMatrix(_mBasis);
  }

  setActiveFork(fork: ForkId): void {
    this.mainMiddleGroup.visible = fork === 'main';
    this.forkAMiddleGroup.visible = fork === 'forkA';
    this.forkBMiddleGroup.visible = fork === 'forkB';

    if (!this.currentTrackModel) return;
    const spline = this.currentTrackModel.getSpline(fork);
    const len = spline.totalLength;

    for (const node of this.itemBoxNodes) {
      if (!node.inForkZone) continue;
      const f = spline.sampleAtDistance(node.fraction * len);
      this.placeOnFrame(node.group, f, node.lateralOffset, 1.35);
    }
    for (const node of this.fragmenNodes) {
      if (!node.inForkZone) continue;
      const f = spline.sampleAtDistance(node.fraction * len);
      this.placeOnFrame(node.group, f, node.lateralOffset, node.heightOffset);
    }
    for (const node of this.hazardNodes) {
      if (!node.inForkZone) continue;
      const f = spline.sampleAtDistance(node.fraction * len);
      this.placeOnFrame(node.group, f, node.lateralOffset, 0.12);
    }
  }

  setShortcutOpen(open: boolean): void {
    this.shortcutGroup.visible = open;
  }

  spawnShockwaveVfx(x: number, y: number, z: number, colorHex = '#CC79A7'): void {
    const geo = bakeVertexColor(new THREE.TorusGeometry(1.0, 0.22, 6, 18), colorHex);
    geo.rotateX(Math.PI / 2);
    const mesh = new THREE.Mesh(geo, this.mats.fxMat);
    mesh.position.set(x, y + 0.6, z);
    this.scene.add(mesh);
    this.transientVfx.push({ kind: 'shockwave', mesh, age: 0, duration: 0.55 });
  }

  spawnGrappleBeamVfx(
    x1: number,
    y1: number,
    z1: number,
    x2: number,
    y2: number,
    z2: number,
    colorHex = '#009E73',
  ): void {
    _vStart.set(x1, y1 + 0.7, z1);
    _vEnd.set(x2, y2 + 0.7, z2);
    _vDelta.subVectors(_vEnd, _vStart);
    const dist = Math.max(0.5, _vDelta.length());

    const geo = bakeVertexColor(new THREE.CylinderGeometry(0.18, 0.18, dist, 6), colorHex);
    const mesh = new THREE.Mesh(geo, this.mats.fxMat);
    mesh.position.copy(_vStart).addScaledVector(_vDelta, 0.5);
    mesh.quaternion.setFromUnitVectors(_vUp, _vDelta.normalize());
    this.scene.add(mesh);
    this.transientVfx.push({ kind: 'grapple', mesh, age: 0, duration: 0.45 });
  }

  spawnLightningVfx(x: number, y: number, z: number, colorHex = '#F0E442'): void {
    const geo = mergeColoredParts([
      transformedWorldPart(new THREE.BoxGeometry(0.45, 11, 0.45), colorHex, 0.5, 20.5, 0, 0, 0, 0.22),
      transformedWorldPart(new THREE.BoxGeometry(0.52, 11, 0.52), '#FFFFFF', -0.45, 12.0, 0, 0, 0, -0.25),
      transformedWorldPart(new THREE.BoxGeometry(0.60, 10, 0.60), colorHex, 0.2, 4.8, 0, 0, 0, 0.18),
      transformedWorldPart(new THREE.TorusGeometry(2.6, 0.22, 4, 14), colorHex, 0, 0.35, 0, Math.PI / 2, 0, 0),
    ]);
    const mesh = new THREE.Mesh(geo, this.mats.flameMat);
    mesh.position.set(x, y, z);
    this.scene.add(mesh);
    this.transientVfx.push({ kind: 'lightning', mesh, age: 0, duration: 0.44 });
  }

  spawnPrismBurstVfx(x: number, y: number, z: number, colorHex = '#3DD6F5'): void {
    const geo = mergeColoredParts([
      transformedWorldPart(new THREE.OctahedronGeometry(1.4, 0), '#FFFFFF', 0, 0.9, 0),
      transformedWorldPart(new THREE.TorusGeometry(2.0, 0.24, 5, 16), colorHex, 0, 0.7, 0, Math.PI / 2, 0, 0),
    ]);
    const mesh = new THREE.Mesh(geo, this.mats.fxMat);
    mesh.position.set(x, y, z);
    this.scene.add(mesh);
    this.transientVfx.push({ kind: 'prism_burst', mesh, age: 0, duration: 0.48 });
    this.vfx.emitBurst(x, y + 0.8, z, colorHex, 16, 14, 8, 1.15, 0.55, 14);
  }

  spawnSonicRingVfx(
    x: number,
    y: number,
    z: number,
    fwdX: number,
    fwdY: number,
    fwdZ: number,
    colorHex = '#3DD6F5',
  ): void {
    const geo = bakeVertexColor(new THREE.TorusGeometry(1.6, 0.14, 5, 18), colorHex);
    const mesh = new THREE.Mesh(geo, this.mats.fxMat);
    mesh.position.set(x, y + 0.85, z);
    _vDelta.set(fwdX, fwdY, fwdZ).normalize();
    mesh.quaternion.setFromUnitVectors(_vFwdRef, _vDelta);
    this.scene.add(mesh);
    this.transientVfx.push({ kind: 'sonic_ring', mesh, age: 0, duration: 0.42 });
  }

  spawnVictoryFireworks(x: number, y: number, z: number): void {
    const palette = ['#F0E442', '#3DD6F5', '#7CFF6B', '#FF6B35', '#CC79A7'];
    for (let i = 0; i < 4; i++) {
      const col = palette[i % palette.length];
      this.vfx.emitBurst(
        x + (Math.random() - 0.5) * 14,
        y + 6 + Math.random() * 6,
        z + (Math.random() - 0.5) * 14,
        col,
        18,
        16,
        10,
        1.4,
        1.1,
        11,
      );
    }
  }

  setGateDashTarget(model: TrackGeometryModel | null, s: number | null, fork: ForkId = 'main'): void {
    if (!model || s === null) {
      if (this.gateDashGroup) this.gateDashGroup.visible = false;
      return;
    }
    if (!this.gateDashGroup) {
      const grp = new THREE.Group();
      const gateGeo = mergeColoredParts([
        transformedWorldPart(new THREE.BoxGeometry(1.1, 10.5, 1.1), '#1f2638', -9.2, 5.25, 0),
        transformedWorldPart(new THREE.BoxGeometry(1.1, 10.5, 1.1), '#1f2638', 9.2, 5.25, 0),
        transformedWorldPart(new THREE.TorusGeometry(7.6, 0.44, 5, 18), '#F0E442', 0, 6.2, 0),
      ]);
      const coreGeo = bakeVertexColor(new THREE.OctahedronGeometry(1.45, 0), '#3DD6F5');
      this.disposableGeos.push(gateGeo, coreGeo);
      grp.add(new THREE.Mesh(gateGeo, this.mats.propMat));
      this.gateDashCore = new THREE.Mesh(coreGeo, this.mats.odoMat);
      this.gateDashCore.position.set(0, 7.2, 0);
      grp.add(this.gateDashCore);
      this.gateDashGroup = grp;
      this.trackGroup.add(grp);
    }
    this.gateDashGroup.visible = true;
    const f = model.sampleFrame(s, fork);
    this.placeOnFrame(this.gateDashGroup, f, 0, 0);
  }

  updateDimensionPalette(params: {
    targetDim: DimensionId;
    lap2Winner: DimensionId;
    isPeakBiasLap3: boolean;
    isShowroomStage?: boolean;
    colorblindMode: boolean;
    highContrast: boolean;
    dt: number;
    timeSec: number;
    cameraPos: THREE.Vector3;
    beatPhase?: number;
  }): void {
    const {
      targetDim,
      lap2Winner,
      isPeakBiasLap3,
      isShowroomStage = false,
      colorblindMode,
      highContrast,
      dt,
      timeSec,
      cameraPos,
      beatPhase = 0,
    } = params;

    const dimDef = DIMENSIONS[targetDim];
    const winDef = DIMENSIONS[lap2Winner];

    _tSky.set(dimDef.palette.sky);
    _tTop.set(dimDef.palette.skyTop);
    _tGround.set(dimDef.palette.ground);
    _tRoad.set(dimDef.palette.road);
    _tAccent.set(colorblindMode ? dimDef.okabeColor : dimDef.palette.accent);
    _tLight.set(dimDef.palette.light);
    let tStar = targetDim === 'base' ? 0.14 : targetDim === 'glasir' || targetDim === 'fatamorgana' ? 0.28 : 0.88;

    if (isShowroomStage) {
      if (targetDim === 'base') {
        _tSky.set('#141d30');
        _tTop.set('#070b14');
        _tGround.set('#0e1524');
        tStar = 0.58;
      } else {
        _tSky.lerp(_blendTmp.set('#0d1220'), 0.48);
        _tTop.lerp(_blendTmp.set('#060912'), 0.45);
        _tGround.lerp(_blendTmp.set('#0f1626'), 0.5);
      }
    }

    if (isPeakBiasLap3) {
      _tSky.lerp(_blendTmp.set(winDef.palette.sky), 0.45);
      _tTop.lerp(_blendTmp.set(winDef.palette.skyTop), 0.45);
      _tGround.lerp(_blendTmp.set(winDef.palette.ground), 0.42);
      _tAccent.lerp(_blendTmp.set(colorblindMode ? winDef.okabeColor : winDef.palette.accent), 0.72);
      _tLight.lerp(_blendTmp.set(winDef.palette.light), 0.65);
      tStar = 0.68;
    }

    if (highContrast) {
      _tGround.lerp(_blendTmp.set('#7a7a7a'), 0.45);
      _tRoad.multiplyScalar(0.75);
    }

    const lerpAmt = Math.min(1, dt * 3.0);
    this.currSky.lerp(_tSky, lerpAmt);
    this.currSkyTop.lerp(_tTop, lerpAmt);
    this.currGround.lerp(_tGround, lerpAmt);
    this.currRoad.lerp(_tRoad, lerpAmt);
    this.currAccent.lerp(_tAccent, lerpAmt);
    this.currLight.lerp(_tLight, lerpAmt);
    this.currStar += (tStar - this.currStar) * lerpAmt;

    (this.scene.background as THREE.Color).copy(this.currSky);
    if (this.scene.fog instanceof THREE.Fog) {
      this.scene.fog.color.copy(this.currSky);
    }

    this.mats.skyMat.uniforms.uHorizon.value.copy(this.currSky);
    this.mats.skyMat.uniforms.uTop.value.copy(this.currSkyTop);
    this.mats.skyMat.uniforms.uSunColor.value.copy(this.currLight);
    this.mats.skyMat.uniforms.uStarIntensity.value = this.currStar;
    this.mats.skyMat.uniforms.uTime.value = timeSec;

    this.hemiLight.color.copy(this.currSky);
    this.hemiLight.groundColor.copy(this.currGround);
    this.mats.groundMat.color.copy(this.currGround);
    this.mats.roadMat.color.setRGB(
      Math.max(0.08, this.currRoad.r),
      Math.max(0.09, this.currRoad.g),
      Math.max(0.12, this.currRoad.b),
    );

    this.rimUniforms.uRimColor.value.copy(this.currLight);
    this.rimUniforms.uAccentColor.value.copy(this.currAccent);
    this.rimUniforms.uRimStrength.value = targetDim === 'base' ? 0.48 : 0.68;
    this.rimUniforms.uTime.value = timeSec;
    this.backLight.color.copy(this.currAccent);

    this.mats.portalMat.uniforms.uTime.value = timeSec;
    this.mats.portalMat.uniforms.uAccent.value.copy(this.currAccent);
    this.mats.portalMat.uniforms.uLight.value.copy(this.currLight);

    const pulse = isPeakBiasLap3 ? 1.3 + 0.35 * Math.sin(timeSec * 6) : 1.45;
    this.mats.seamMat.color.copy(this.currAccent).multiplyScalar(pulse);
    this.mats.odoMat.color.copy(this.currLight);
    this.mats.odoMat.emissive.copy(this.currAccent);

    this.mats.boostPadMat.uniforms.uTime.value = timeSec;
    this.mats.boostPadMat.uniforms.uLight.value.copy(this.currLight);
    this.mats.boostPadMat.uniforms.uAccent.value.copy(this.currAccent);
    this.mats.boostPadMat.uniforms.uBeatPulse.value =
      dimDef.mutator.beatSyncBoost ? Math.max(0, Math.cos(beatPhase * Math.PI * 2)) : 0;

    this.mats.hazardMat.uniforms.uTime.value = timeSec;
    this.mats.hazardMat.uniforms.uColor.value.copy(this.currAccent);

    this.mats.waterMat.uniforms.uTime.value = timeSec;
    this.mats.waterMat.uniforms.uSkyColor.value.copy(this.currSky);
    this.mats.waterMat.uniforms.uAccentColor.value.copy(this.currAccent);
    this.mats.waterMat.uniforms.uLightColor.value.copy(this.currLight);

    const pu = this.mats.particleMat.uniforms;
    pu.uTime.value = timeSec;
    pu.uCameraPos.value.copy(cameraPos);
    pu.uColor.value.copy(this.currLight);
    if (targetDim === 'kawah') pu.uVelocity.value.set(1.2, 4.5, 0.8);
    else if (targetDim === 'glasir') pu.uVelocity.value.set(2.8, -3.5, 1.5);
    else if (targetDim === 'lumut') pu.uVelocity.value.set(0.6, 1.6, -0.6);
    else if (targetDim === 'fatamorgana') pu.uVelocity.value.set(14.0, 0.8, 3.0);
    else if (targetDim === 'sirkuit') pu.uVelocity.value.set(0.0, -7.5, 0.0);
    else pu.uVelocity.value.set(0.9, 1.1, 0.7);

    if (this.gateCrystal) {
      this.gateCrystal.rotation.y = timeSec * 1.4;
      this.gateCrystal.position.y = 12.4 + Math.sin(timeSec * 2.4) * 0.4;
    }
    if (this.gateDashCore && this.gateDashGroup?.visible) {
      this.gateDashCore.rotation.y = -timeSec * 2.8;
      this.gateDashCore.position.y = 7.2 + Math.sin(timeSec * 3.8) * 0.45;
    }

    this.cloudGroup.rotation.y += dt * 0.008;
    for (let i = 0; i < this.showroomHalos.length; i++) {
      this.showroomHalos[i].rotation.z += dt * (i === 0 ? 0.35 : -0.25);
    }
    for (let i = 0; i < this.animatedWorldNodes.length; i++) {
      const node = this.animatedWorldNodes[i];
      if (node.mode === 'spinY') {
        node.mesh.rotation.y += dt * node.speed;
      } else if (node.mode === 'spinXYZ') {
        node.mesh.rotation.x += dt * node.speed * 0.6;
        node.mesh.rotation.y += dt * node.speed;
      } else if (node.mode === 'bob') {
        node.mesh.position.y = node.baseY + Math.sin(timeSec * node.speed + node.phase) * 1.4;
        node.mesh.rotation.y += dt * 0.65;
      } else if (node.mode === 'pulse') {
        const s = 0.92 + Math.sin(timeSec * node.speed + node.phase) * 0.08;
        node.mesh.scale.set(s, 1, 1);
      }
    }
    this.vfx.update(dt);
  }

  private buildProjectileVisual(p: ActiveProjectile): THREE.Group {
    const grp = new THREE.Group();
    if (p.kind === 'pelacak') {
      const s = p.isGiant ? 1.85 : 1.0;
      const body = mergeColoredParts([
        transformedWorldPart(new THREE.ConeGeometry(0.48 * s, 1.35 * s, 6), '#FF6B35', 0, 0, -0.5 * s, -Math.PI / 2, 0, 0),
        transformedWorldPart(new THREE.CylinderGeometry(0.44 * s, 0.44 * s, 0.9 * s, 6), '#222836', 0, 0, 0.45 * s, Math.PI / 2, 0, 0),
        transformedWorldPart(new THREE.BoxGeometry(1.4 * s, 0.1 * s, 0.45 * s), '#D55E00', 0, 0, 0.65 * s),
        transformedWorldPart(new THREE.BoxGeometry(0.1 * s, 1.4 * s, 0.45 * s), '#D55E00', 0, 0, 0.65 * s),
      ]);
      grp.add(new THREE.Mesh(body, this.mats.kartMat));
    } else if (p.kind === 'peluru_pantul') {
      const orb = bakeVertexColor(new THREE.IcosahedronGeometry(0.68, 0), '#56B4E9');
      const ring = bakeVertexColor(new THREE.TorusGeometry(0.92, 0.08, 4, 10), '#FFF6DA');
      ring.rotateX(Math.PI * 0.32);
      grp.add(new THREE.Mesh(orb, this.mats.kartMat));
      grp.add(new THREE.Mesh(ring, this.mats.flameMat));
    } else if (p.kind === 'ranjau') {
      const mine = mergeColoredParts([
        transformedWorldPart(new THREE.CylinderGeometry(1.05, 1.25, 0.45, 6), '#262b38', 0, 0.22, 0),
        transformedWorldPart(new THREE.ConeGeometry(0.55, 1.05, 4), '#E69F00', 0, 0.85, 0),
      ]);
      grp.add(new THREE.Mesh(mine, this.mats.kartMat));
    } else {
      const ring = bakeVertexColor(new THREE.TorusGeometry(p.radius * 0.72, 0.22, 5, 14), '#9B6BFF');
      ring.rotateX(Math.PI / 2);
      const core = bakeVertexColor(new THREE.OctahedronGeometry(1.1, 0), '#E3D4FF');
      core.translate(0, 1.4, 0);
      grp.add(new THREE.Mesh(ring, this.mats.fxMat));
      grp.add(new THREE.Mesh(core, this.mats.odoMat));
    }
    return grp;
  }

  updateVisuals(params: {
    targetDim: DimensionId;
    lap2Winner: DimensionId;
    isPeakBiasLap3: boolean;
    colorblindMode: boolean;
    highContrast: boolean;
    reducedMotion: boolean;
    beatPhase: number;
    timeSec: number;
    dt: number;
    cameraPos: THREE.Vector3;
    itemBoxes: { active: boolean }[];
    fragmenPickups: { active: boolean }[];
    hazards: HazardInstance[];
    projectiles: ActiveProjectile[];
    model: TrackGeometryModel;
  }): void {
    this.updateDimensionPalette(params);

    const { targetDim, isPeakBiasLap3, timeSec, dt, itemBoxes, fragmenPickups, hazards, projectiles, model } = params;

    for (let i = 0; i < this.itemBoxNodes.length; i++) {
      const node = this.itemBoxNodes[i];
      const active = itemBoxes[i]?.active ?? false;
      node.group.visible = active;
      if (active) {
        node.outerCube.rotation.y = timeSec * 1.6 + i;
        node.outerCube.rotation.x = Math.sin(timeSec * 1.4 + i) * 0.25;
        node.innerCore.rotation.y = -timeSec * 2.8 - i;
      }
    }

    for (let i = 0; i < this.fragmenNodes.length; i++) {
      const node = this.fragmenNodes[i];
      const active = fragmenPickups[i]?.active ?? false;
      node.group.visible = active;
      if (active) {
        node.group.rotation.y = timeSec * 2.4 + i * 0.5;
      }
    }

    const showHazards = targetDim !== 'base' || isPeakBiasLap3;
    let maxTele = 0;
    let maxActive = 0;
    for (let i = 0; i < this.hazardNodes.length; i++) {
      const node = this.hazardNodes[i];
      const h = hazards[i];
      if (!h) continue;
      const visible = showHazards && (h.active || h.telegraph > 0);
      node.group.visible = visible;
      if (visible) {
        if (h.telegraph > maxTele) maxTele = h.telegraph;
        if (h.active) maxActive = 1.0;

        if (h.active) {
          node.telegraphRing.visible = false;
          node.burstPillar.visible = true;
          const eruptScale = 0.85 + 0.2 * Math.sin(timeSec * 24 + i);
          node.burstPillar.scale.set(1.0, eruptScale, 1.0);
          node.burstPillar.rotation.y = timeSec * 4 + i;
        } else {
          node.burstPillar.visible = false;
          node.telegraphRing.visible = true;
          const shrink = Math.max(0.22, 1.25 - h.telegraph * 0.95);
          node.telegraphRing.scale.set(shrink, shrink, shrink);
        }
      }
    }
    this.mats.hazardMat.uniforms.uTelegraph.value = maxTele;
    this.mats.hazardMat.uniforms.uActive.value = maxActive;

    const activeIds = new Set(projectiles.map((p) => p.id));
    for (const [id, grp] of this.projectileMeshes.entries()) {
      if (!activeIds.has(id)) {
        this.scene.remove(grp);
        grp.traverse((child) => {
          if ((child as THREE.Mesh).isMesh) {
            (child as THREE.Mesh).geometry.dispose();
          }
        });
        this.projectileMeshes.delete(id);
      }
    }

    for (const p of projectiles) {
      let grp = this.projectileMeshes.get(p.id);
      if (!grp) {
        grp = this.buildProjectileVisual(p);
        this.projectileMeshes.set(p.id, grp);
        this.scene.add(grp);
      }
      const frame = model.sampleFrame(p.s, p.fork ?? 'main');
      grp.position.set(
        frame.pos.x + frame.right.x * p.d + frame.up.x * p.height,
        frame.pos.y + frame.right.y * p.d + frame.up.y * p.height,
        frame.pos.z + frame.right.z * p.d + frame.up.z * p.height,
      );
      if (p.kind === 'pelacak') {
        _vX.set(frame.right.x, frame.right.y, frame.right.z);
        _vY.set(frame.up.x, frame.up.y, frame.up.z);
        _vZ.set(-frame.tangent.x, -frame.tangent.y, -frame.tangent.z);
        _mBasis.makeBasis(_vX, _vY, _vZ);
        grp.quaternion.setFromRotationMatrix(_mBasis);
      } else {
        grp.rotation.y = timeSec * 4.5;
      }
    }

    // Update & clean up transient combat VFX
    for (let i = this.transientVfx.length - 1; i >= 0; i--) {
      const v = this.transientVfx[i];
      v.age += dt;
      const p = v.age / v.duration;
      if (p >= 1) {
        this.scene.remove(v.mesh);
        v.mesh.geometry.dispose();
        this.transientVfx.splice(i, 1);
      } else if (v.kind === 'shockwave') {
        const s = 1 + p * 19;
        v.mesh.scale.set(s, 1.2 - p * 0.8, s);
      } else if (v.kind === 'lightning') {
        const flicker = Math.max(0.1, (1 - p) * (0.8 + 0.45 * Math.sin(v.age * 70)));
        v.mesh.scale.set(flicker * 1.4, 1, flicker * 1.4);
      } else if (v.kind === 'prism_burst') {
        const s = 0.8 + p * 4.2;
        v.mesh.scale.set(s, s * (1 - p * 0.3), s);
      } else if (v.kind === 'sonic_ring') {
        const s = 1.0 + p * 3.8;
        v.mesh.scale.set(s, s, Math.max(0.15, 1.0 - p * 0.85));
      } else {
        const shrink = Math.max(0.05, 1 - p);
        v.mesh.scale.set(shrink, 1, shrink);
      }
    }
  }
}
