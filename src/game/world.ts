import * as THREE from 'three';
import { WORLD_ART_ASSETS } from '../data/assets';
import { DIMENSIONS } from '../data/dimensions';
import { bakeEmissiveColor, bakeVertexColor, mergeColoredParts, SharedSceneMaterials } from './meshes';
import { modelLibrary, safeDisposeObject } from './modelLoader';
import { RAMP_HALF_WIDTH, RAMP_LENGTH, RAMP_LIP_HEIGHT } from './physics';
import {
  createAmbientParticlesMaterial,
  createAsphaltRoadTextures,
  createBoostPadMaterial,
  createChassisDetailTexture,
  createCheckeredTexture,
  createHazardMaterial,
  createPrismaLitMaterial,
  createPrismaPortalMaterial,
  createPrismRoadMaterial,
  createPrismTerrainMaterial,
  createShieldBubbleMaterial,
  createSkyDomeMaterial,
  createSoftBlobShadowTexture,
  createStudioEnvironmentMap,
  createTireTreadTexture,
  createUnderglowTexture,
  createWarpTunnelMaterial,
  createWaterMirrorMaterial,
  SharedRimUniforms,
} from './shaders';
import { ClosedSpline, signedDistanceDiff, SplineSample, TrackGeometryModel } from './spline';
import type { ActiveProjectile, DimensionId, ForkId, HazardInstance, QualityPreset } from './types';
import { PrismParticlePool } from './vfx';

const billboardLoader = new THREE.TextureLoader();

function transformedWorldPart(
  geo: THREE.BufferGeometry,
  color: string | number,
  x = 0,
  y = 0,
  z = 0,
  rx = 0,
  ry = 0,
  rz = 0,
  intensity = 1.0,
): THREE.BufferGeometry {
  if (!geo.getAttribute('normal')) {
    geo.computeVertexNormals();
  }
  const g = bakeVertexColor(geo, color, intensity);
  geo.dispose();
  if (rx !== 0) g.rotateX(rx);
  if (ry !== 0) g.rotateY(ry);
  if (rz !== 0) g.rotateZ(rz);
  if (x !== 0 || y !== 0 || z !== 0) g.translate(x, y, z);
  return g;
}

/**
 * Generates smooth UV-mapped PBR asphalt road + vibrant alternating 3D kerbs + glowing edge energy seams.
 */
function createRoadSegmentGeometry(
  spline: ClosedSpline,
  startFrac: number,
  endFrac: number,
  steps: number,
  curbHexA: string,
  curbHexB: string,
): { roadGeo: THREE.BufferGeometry; seamGeo: THREE.BufferGeometry } {
  const roadPos: number[] = [];
  const roadCol: number[] = [];
  const roadUv: number[] = [];
  const seamPos: number[] = [];

  const cRoadSurface = new THREE.Color('#ffffff');
  const cCurbA = new THREE.Color(curbHexA);
  const cCurbB = new THREE.Color(curbHexB);
  const cWall = new THREE.Color('#13225c');
  const cUnderside = new THREE.Color('#091030');

  const pushTriUv = (
    ax: number,
    ay: number,
    az: number,
    au: number,
    av: number,
    bx: number,
    by: number,
    bz: number,
    bu: number,
    bv: number,
    cx: number,
    cy: number,
    cz: number,
    cu: number,
    cv: number,
    color: THREE.Color,
  ) => {
    roadPos.push(ax, ay, az, bx, by, bz, cx, cy, cz);
    roadUv.push(au, av, bu, bv, cu, cv);
    roadCol.push(color.r, color.g, color.b, color.r, color.g, color.b, color.r, color.g, color.b);
  };

  const pushTriPlain = (
    arr: number[],
    ax: number,
    ay: number,
    az: number,
    bx: number,
    by: number,
    bz: number,
    cx: number,
    cy: number,
    cz: number,
  ) => {
    arr.push(ax, ay, az, bx, by, bz, cx, cy, cz);
  };

  for (let i = 0; i < steps; i++) {
    const f0 = startFrac + (endFrac - startFrac) * (i / steps);
    const f1 = startFrac + (endFrac - startFrac) * ((i + 1) / steps);
    const s0 = spline.sampleAtDistance(f0 * spline.totalLength);
    const s1 = spline.sampleAtDistance(f1 * spline.totalLength);

    const v0 = (f0 * spline.totalLength) / 14;
    const v1 = (f1 * spline.totalLength) / 14;

    const hw0 = s0.width * 0.5;
    const hw1 = s1.width * 0.5;
    const cw0 = hw0 + 1.5;
    const cw1 = hw1 + 1.5;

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

    // UV-mapped racing tarmac deck (0..1 across track width)
    pushTriUv(l0.x, l0.y, l0.z, 0, v0, m0.x, m0.y, m0.z, 0.5, v0, l1.x, l1.y, l1.z, 0, v1, cRoadSurface);
    pushTriUv(m0.x, m0.y, m0.z, 0.5, v0, m1.x, m1.y, m1.z, 0.5, v1, l1.x, l1.y, l1.z, 0, v1, cRoadSurface);
    pushTriUv(m0.x, m0.y, m0.z, 0.5, v0, r0.x, r0.y, r0.z, 1, v0, m1.x, m1.y, m1.z, 0.5, v1, cRoadSurface);
    pushTriUv(r0.x, r0.y, r0.z, 1, v0, r1.x, r1.y, r1.z, 1, v1, m1.x, m1.y, m1.z, 0.5, v1, cRoadSurface);

    // Alternating vibrant raised 3D kerbs sampling solid white border texel u=0.021
    const cl0 = pt(s0, -cw0, 0.36);
    const cr0 = pt(s0, cw0, 0.36);
    const cl1 = pt(s1, -cw1, 0.36);
    const cr1 = pt(s1, cw1, 0.36);
    const curbCol = i % 2 === 0 ? cCurbA : cCurbB;
    pushTriUv(cl0.x, cl0.y, cl0.z, 0.021, v0, l0.x, l0.y, l0.z, 0.021, v0, cl1.x, cl1.y, cl1.z, 0.021, v1, curbCol);
    pushTriUv(l0.x, l0.y, l0.z, 0.021, v0, l1.x, l1.y, l1.z, 0.021, v1, cl1.x, cl1.y, cl1.z, 0.021, v1, curbCol);
    pushTriUv(r0.x, r0.y, r0.z, 0.021, v0, cr0.x, cr0.y, cr0.z, 0.021, v0, r1.x, r1.y, r1.z, 0.021, v1, curbCol);
    pushTriUv(cr0.x, cr0.y, cr0.z, 0.021, v0, cr1.x, cr1.y, cr1.z, 0.021, v1, r1.x, r1.y, r1.z, 0.021, v1, curbCol);

    // Deep cobalt viaduct deck sidewalls & underside
    const bl0 = pt(s0, -cw0 + 0.4, -1.6);
    const br0 = pt(s0, cw0 - 0.4, -1.6);
    const bl1 = pt(s1, -cw1 + 0.4, -1.6);
    const br1 = pt(s1, cw1 - 0.4, -1.6);
    pushTriUv(cl0.x, cl0.y, cl0.z, 0.021, v0, cl1.x, cl1.y, cl1.z, 0.021, v1, bl0.x, bl0.y, bl0.z, 0.021, v0, cWall);
    pushTriUv(cl1.x, cl1.y, cl1.z, 0.021, v1, bl1.x, bl1.y, bl1.z, 0.021, v1, bl0.x, bl0.y, bl0.z, 0.021, v0, cWall);
    pushTriUv(cr0.x, cr0.y, cr0.z, 0.021, v0, br0.x, br0.y, br0.z, 0.021, v0, cr1.x, cr1.y, cr1.z, 0.021, v1, cWall);
    pushTriUv(br0.x, br0.y, br0.z, 0.021, v0, br1.x, br1.y, br1.z, 0.021, v1, cr1.x, cr1.y, cr1.z, 0.021, v1, cWall);
    pushTriUv(bl0.x, bl0.y, bl0.z, 0.021, v0, bl1.x, bl1.y, bl1.z, 0.021, v1, br0.x, br0.y, br0.z, 0.021, v0, cUnderside);
    pushTriUv(bl1.x, bl1.y, bl1.z, 0.021, v1, br1.x, br1.y, br1.z, 0.021, v1, br0.x, br0.y, br0.z, 0.021, v0, cUnderside);

    // Floating Neon Seam Guide Strips along Left & Right road edges
    const sl0i = pt(s0, -hw0 + 0.48, 0.09);
    const sl0o = pt(s0, -hw0 - 0.14, 0.09);
    const sl1i = pt(s1, -hw1 + 0.48, 0.09);
    const sl1o = pt(s1, -hw1 - 0.14, 0.09);
    pushTriPlain(seamPos, sl0o.x, sl0o.y, sl0o.z, sl0i.x, sl0i.y, sl0i.z, sl1o.x, sl1o.y, sl1o.z);
    pushTriPlain(seamPos, sl0i.x, sl0i.y, sl0i.z, sl1i.x, sl1i.y, sl1i.z, sl1o.x, sl1o.y, sl1o.z);

    const sr0i = pt(s0, hw0 - 0.48, 0.09);
    const sr0o = pt(s0, hw0 + 0.14, 0.09);
    const sr1i = pt(s1, hw1 - 0.48, 0.09);
    const sr1o = pt(s1, hw1 + 0.14, 0.09);
    pushTriPlain(seamPos, sr0i.x, sr0i.y, sr0i.z, sr0o.x, sr0o.y, sr0o.z, sr1i.x, sr1i.y, sr1i.z);
    pushTriPlain(seamPos, sr0o.x, sr0o.y, sr0o.z, sr1o.x, sr1o.y, sr1o.z, sr1i.x, sr1i.y, sr1i.z);
  }

  const roadGeo = new THREE.BufferGeometry();
  roadGeo.setAttribute('position', new THREE.Float32BufferAttribute(roadPos, 3));
  roadGeo.setAttribute('color', new THREE.Float32BufferAttribute(roadCol, 3));
  roadGeo.setAttribute('uv', new THREE.Float32BufferAttribute(roadUv, 2));
  roadGeo.computeVertexNormals();

  const seamGeo = new THREE.BufferGeometry();
  seamGeo.setAttribute('position', new THREE.Float32BufferAttribute(seamPos, 3));
  seamGeo.computeVertexNormals();

  return { roadGeo, seamGeo };
}

interface ForkAnchoredMeta {
  group: THREE.Group;
  fraction: number;
  lateralOffset: number;
  heightOffset: number;
  inForkZone: boolean;
  procMesh?: THREE.Mesh;
  glbSlot?: THREE.Group;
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
  glbSlot: THREE.Group;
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
  mode: 'spinY' | 'spinXYZ' | 'bob' | 'pulse' | 'cheer' | 'wave' | 'orbit';
  baseY: number;
  speed: number;
  phase: number;
  isGlbProp?: boolean;
}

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

  private envTex: THREE.Texture | null = null;
  private shadowMapSize = 1024;

  private trackGroup = new THREE.Group();
  private showroomGroup = new THREE.Group();
  private cloudGroup = new THREE.Group();
  private ambientParticles: THREE.Points;

  private mainMiddleGroup = new THREE.Group();
  private forkAMiddleGroup = new THREE.Group();
  private forkBMiddleGroup = new THREE.Group();
  private shortcutGroup = new THREE.Group();
  private glbWorldGroup = new THREE.Group();
  private showroomHalos: THREE.Object3D[] = [];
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
  private billboardTexs: THREE.Texture[] = [];
  private billboardMats: THREE.Material[] = [];
  private lastShadowFocus = new THREE.Vector3(1e9, 1e9, 1e9);

  private currSky = new THREE.Color(DIMENSIONS.base.palette.sky);
  private currSkyTop = new THREE.Color(DIMENSIONS.base.palette.skyTop);
  private currGround = new THREE.Color(DIMENSIONS.base.palette.ground);
  private currRoad = new THREE.Color(DIMENSIONS.base.palette.road);
  private currAccent = new THREE.Color(DIMENSIONS.base.palette.accent);
  private currLight = new THREE.Color(DIMENSIONS.base.palette.light);
  private currStar = 0.12;

  constructor() {
    this.scene = new THREE.Scene();
    const base = DIMENSIONS.base.palette;
    this.scene.background = this.currSky.clone();
    this.scene.fog = new THREE.Fog(base.sky, 260, 1280);

    this.rimUniforms = {
      uRimColor: { value: new THREE.Color(base.light) },
      uAccentColor: { value: new THREE.Color(base.accent) },
      uRimStrength: { value: 0.42 },
      uTime: { value: 0 },
    };

    const roadTextures = createAsphaltRoadTextures();
    const checkerTex = createCheckeredTexture('#ffffff', '#0b1433', 8);
    const blobTex = createSoftBlobShadowTexture();
    const underglowTex = createUnderglowTexture();
    const treadTex = createTireTreadTexture();
    const chassisBumpTex = createChassisDetailTexture();
    this.disposableTextures.push(
      roadTextures.map,
      roadTextures.roughnessMap,
      roadTextures.bumpMap,
      checkerTex,
      blobTex,
      underglowTex,
      treadTex.bumpMap,
      treadTex.roughnessMap,
      chassisBumpTex,
    );

    this.mats = {
      skyMat: createSkyDomeMaterial(base.sky, base.skyTop),
      roadMat: createPrismRoadMaterial(this.rimUniforms, roadTextures),
      groundMat: createPrismTerrainMaterial(this.rimUniforms),
      seamMat: new THREE.MeshBasicMaterial({ color: base.accent, toneMapped: false }),
      portalMat: createPrismaPortalMaterial(),
      canopyMat: new THREE.MeshPhysicalMaterial({
        color: '#6ce8ff',
        vertexColors: true,
        flatShading: false,
        transparent: true,
        opacity: 0.44,
        metalness: 0.16,
        roughness: 0.06,
        clearcoat: 1.0,
        clearcoatRoughness: 0.04,
        envMapIntensity: 1.85,
        side: THREE.DoubleSide,
      }),
      propMat: createPrismaLitMaterial({ color: '#ffffff', vertexColors: true, roughness: 0.68, metalness: 0.08 }, this.rimUniforms),
      kartMat: createPrismaLitMaterial({ color: '#ffffff', vertexColors: true, roughness: 0.45, metalness: 0.25 }, this.rimUniforms),
      kartPaintMat: new THREE.MeshPhysicalMaterial({
        color: '#ffffff',
        vertexColors: true,
        flatShading: false,
        bumpMap: chassisBumpTex,
        bumpScale: 0.014,
        metalness: 0.38,
        roughness: 0.30,
        clearcoat: 0.48,
        clearcoatRoughness: 0.16,
        envMapIntensity: 1.15,
      }),
      chromeMat: new THREE.MeshStandardMaterial({
        color: '#ffffff',
        vertexColors: true,
        flatShading: false,
        metalness: 0.88,
        roughness: 0.16,
        envMapIntensity: 1.45,
      }),
      carbonMat: new THREE.MeshStandardMaterial({
        color: '#ffffff',
        vertexColors: true,
        flatShading: false,
        metalness: 0.16,
        roughness: 0.62,
        envMapIntensity: 0.65,
      }),
      fabricMat: new THREE.MeshStandardMaterial({
        color: '#ffffff',
        vertexColors: true,
        flatShading: false,
        metalness: 0.04,
        roughness: 0.80,
        envMapIntensity: 0.40,
      }),
      rubberMat: new THREE.MeshStandardMaterial({
        color: '#ffffff',
        vertexColors: true,
        flatShading: false,
        bumpMap: treadTex.bumpMap,
        bumpScale: 0.065,
        roughnessMap: treadTex.roughnessMap,
        metalness: 0.05,
        roughness: 0.90,
        envMapIntensity: 0.35,
      }),
      ledGlowMat: new THREE.MeshBasicMaterial({
        color: '#ffffff',
        vertexColors: true,
        toneMapped: false,
      }),
      visorMat: new THREE.MeshPhysicalMaterial({
        color: '#ffffff',
        vertexColors: true,
        flatShading: false,
        metalness: 0.86,
        roughness: 0.05,
        clearcoat: 1.0,
        clearcoatRoughness: 0.04,
        envMapIntensity: 1.9,
      }),
      checkeredMat: new THREE.MeshStandardMaterial({
        map: checkerTex,
        roughness: 0.32,
        metalness: 0.15,
      }),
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
        opacity: 0.45,
      }),
      shieldMat: new THREE.MeshBasicMaterial({
        color: '#ffffff',
        vertexColors: true,
        transparent: true,
        opacity: 0.18,
        blending: THREE.AdditiveBlending,
        depthWrite: false,
        side: THREE.DoubleSide,
      }),
      shieldBubbleMat: createShieldBubbleMaterial('#00ccff'),
      mirrorBubbleMat: createShieldBubbleMaterial('#fdd600'),
      odoMat: createPrismaLitMaterial(
        { color: base.accent, emissive: base.accent, emissiveIntensity: 0.55, roughness: 0.22, metalness: 0.65 },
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
        opacity: 0.84,
        side: THREE.DoubleSide,
        depthWrite: false,
        forceSinglePass: true,
        toneMapped: false,
      }),
    };

    const skyGeo = new THREE.SphereGeometry(1750, 28, 18);
    this.persistentGeos.push(skyGeo);
    this.skyDome = new THREE.Mesh(skyGeo, this.mats.skyMat);
    this.scene.add(this.skyDome);

    this.hemiLight = new THREE.HemisphereLight('#88ddff', '#163878', 1.05);
    this.scene.add(this.hemiLight);

    this.sunLight = new THREE.DirectionalLight('#fffaf0', 1.75);
    this.sunLight.position.set(70, 115, -85);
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

    this.backLight = new THREE.DirectionalLight('#00ccff', 0.68);
    this.backLight.position.set(-65, 52, 82);
    this.scene.add(this.backLight);
    this.scene.add(this.backLight.target);

    this.buildClouds();
    this.scene.add(this.cloudGroup);

    this.ambientParticles = this.buildAmbientParticles();
    this.scene.add(this.ambientParticles);

    const tunnelGeo = new THREE.CylinderGeometry(7, 16, 46, 16, 1, true);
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

  setupEnvironment(renderer: THREE.WebGLRenderer): void {
    if (this.envTex) {
      this.envTex.dispose();
    }
    this.envTex = createStudioEnvironmentMap(renderer);
    this.scene.environment = this.envTex;
    this.scene.environmentIntensity = 1.18;
  }

  getMaterialCount(): number {
    return Object.keys(this.mats).length;
  }

  isShowroomVisible(): boolean {
    return this.showroomGroup.visible && this.showroomGroup.children.length > 0;
  }

  getTrackChildCount(): number {
    return this.trackGroup.children.length;
  }

  private buildClouds(): void {
    const cloudParts: THREE.BufferGeometry[] = [];
    const offsets: [number, number, number, number][] = [
      [0, 0, 0, 8.2],
      [7.2, -1.0, 2.2, 5.8],
      [-6.8, -1.2, -2.0, 5.6],
      [2.6, 2.2, -3.4, 5.0],
    ];
    for (const [x, y, z, r] of offsets) {
      const g = new THREE.SphereGeometry(r, 14, 10);
      g.computeVertexNormals();
      g.scale(1.45, 0.56, 1.15);
      g.translate(x, y, z);
      cloudParts.push(bakeVertexColor(g, '#ffffff'));
      g.dispose();
    }
    const cloudGeo = mergeColoredParts(cloudParts);
    this.persistentGeos.push(cloudGeo);

    for (let i = 0; i < 26; i++) {
      const ang = (i / 26) * Math.PI * 2;
      const rad = 380 + (i % 4) * 190;
      const m = new THREE.Mesh(cloudGeo, this.mats.propMat);
      m.position.set(Math.cos(ang) * rad, 138 + (i % 4) * 20, Math.sin(ang) * rad);
      m.rotation.y = ang + 0.5;
      m.scale.setScalar(2.1 + (i % 3) * 0.65);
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
    if (target.distanceToSquared(this.lastShadowFocus) < 12.25) return;
    this.lastShadowFocus.copy(target);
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
    this.backLight.intensity = preset === 'high' ? 0.85 : preset === 'medium' ? 0.65 : 0.32;
    this.ambientParticles.visible = preset !== 'low';
    this.vfx.mesh.visible = preset !== 'low';
  }

  clearTrack(): void {
    this.trackGroup.clear();
    this.glbWorldGroup.clear();
    this.showroomGroup.clear();
    this.showroomHalos = [];
    this.animatedWorldNodes = [];
    this.vfx.clear();
    this.lastShadowFocus.set(1e9, 1e9, 1e9);
    this.mainMiddleGroup = new THREE.Group();
    this.forkAMiddleGroup = new THREE.Group();
    this.forkBMiddleGroup = new THREE.Group();
    this.shortcutGroup = new THREE.Group();
    this.glbWorldGroup = new THREE.Group();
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
      safeDisposeObject(grp);
    }
    this.projectileMeshes.clear();

    for (const vfx of this.transientVfx) {
      this.scene.remove(vfx.mesh);
      vfx.mesh.geometry.dispose();
    }
    this.transientVfx = [];

    for (const g of this.disposableGeos) g.dispose();
    this.disposableGeos = [];
    for (const m of this.billboardMats) m.dispose();
    this.billboardMats = [];
    for (const tex of this.billboardTexs) tex.dispose();
    this.billboardTexs = [];
  }

  dispose(): void {
    this.clearTrack();
    for (const g of this.persistentGeos) g.dispose();
    this.persistentGeos = [];
    for (const tex of this.disposableTextures) tex.dispose();
    this.disposableTextures = [];
    if (this.envTex) {
      this.envTex.dispose();
      this.envTex = null;
    }
    for (const mat of Object.values(this.mats)) {
      (mat as THREE.Material).dispose();
    }
  }

  /**
   * Builds the SEGA CrossWorlds Royal Cobalt Broadcast Arena with a glossy floor,
   * checkered turntable rim, sleek studio light columns, and giant Golden Travel Ring Portal.
   */
  buildShowroomStage(): void {
    this.clearTrack();
    this.showroomGroup.visible = true;
    this.cloudGroup.visible = false;
    this.updateSunShadowFocus(_vStart.set(0, 0, 0));

    // Satin Midnight-Cobalt Studio Arena Floor (prevents specular mirror wash-out)
    const floorGeo = bakeVertexColor(new THREE.CircleGeometry(62, 48).rotateX(-Math.PI / 2), '#061142');
    this.disposableGeos.push(floorGeo);
    const floorMesh = new THREE.Mesh(floorGeo, this.mats.carbonMat);
    floorMesh.position.y = -0.64;
    floorMesh.receiveShadow = true;
    this.showroomGroup.add(floorMesh);

    // Smooth Tiered Cylindrical Metallic & Painted Pedestal
    const pedPaintGeo = mergeColoredParts([
      transformedWorldPart(new THREE.CylinderGeometry(3.8, 4.3, 0.22, 44), '#07144a', 0, -0.52, 0),
      transformedWorldPart(new THREE.CylinderGeometry(2.6, 2.75, 0.14, 44), '#10247a', 0, -0.08, 0),
    ]);
    const pedChromeGeo = transformedWorldPart(new THREE.CylinderGeometry(3.15, 3.45, 0.22, 44), '#8fa7cc', 0, -0.28, 0);
    const pedCheckerGeo = new THREE.RingGeometry(2.62, 2.98, 48);
    pedCheckerGeo.rotateX(-Math.PI / 2);
    pedCheckerGeo.translate(0, 0.005, 0);
    this.disposableGeos.push(pedPaintGeo, pedChromeGeo, pedCheckerGeo);

    const pedPaint = new THREE.Mesh(pedPaintGeo, this.mats.kartPaintMat);
    const pedChrome = new THREE.Mesh(pedChromeGeo, this.mats.chromeMat);
    const pedCheck = new THREE.Mesh(pedCheckerGeo, this.mats.checkeredMat);
    pedPaint.receiveShadow = true;
    pedChrome.receiveShadow = true;
    pedCheck.receiveShadow = true;
    this.showroomGroup.add(pedPaint, pedChrome, pedCheck);

    // Neon Cyan & Championship Gold Pedestal Energy Rings + Subtle Radial Accent Rays
    const ledParts: THREE.BufferGeometry[] = [
      transformedWorldPart(new THREE.TorusGeometry(2.62, 0.036, 10, 48), '#00ccff', 0, 0.01, 0, Math.PI / 2, 0, 0, 1.55),
      transformedWorldPart(new THREE.TorusGeometry(3.84, 0.04, 10, 48), '#fdd600', 0, -0.40, 0, Math.PI / 2, 0, 0, 1.45),
      transformedWorldPart(new THREE.TorusGeometry(7.2, 0.035, 8, 56), '#00ccff', 0, -0.60, 0, Math.PI / 2, 0, 0, 1.35),
    ];
    for (let i = 0; i < 16; i++) {
      const ang = (i / 16) * Math.PI * 2;
      ledParts.push(
        transformedWorldPart(
          new THREE.BoxGeometry(0.05, 0.02, 16),
          i % 2 === 0 ? '#00ccff' : '#1b4dff',
          Math.sin(ang) * 14,
          -0.61,
          Math.cos(ang) * 14,
          0,
          ang,
          0,
          1.2,
        ),
      );
    }
    const ledFloorGeo = mergeColoredParts(ledParts);
    this.disposableGeos.push(ledFloorGeo);
    this.showroomGroup.add(new THREE.Mesh(ledFloorGeo, this.mats.ledGlowMat));

    // Signature Centerpiece: Giant Spinning CrossWorlds Golden Travel Ring framing BEHIND Kart
    const travelRingGroup = new THREE.Group();
    travelRingGroup.position.set(-1.8, 2.75, 4.6);
    travelRingGroup.rotation.y = -0.38;
    const goldRingGeo = transformedWorldPart(new THREE.TorusGeometry(4.5, 0.24, 18, 52), '#fdd600', 0, 0, 0);
    const innerRingGlowGeo = transformedWorldPart(new THREE.TorusGeometry(4.22, 0.055, 10, 48), '#ffffff', 0, 0, 0, 0, 0, 0, 1.65);
    const portalDiscGeo = new THREE.CircleGeometry(4.2, 40);
    this.disposableGeos.push(goldRingGeo, innerRingGlowGeo, portalDiscGeo);
    travelRingGroup.add(new THREE.Mesh(goldRingGeo, this.mats.chromeMat));
    travelRingGroup.add(new THREE.Mesh(innerRingGlowGeo, this.mats.ledGlowMat));
    travelRingGroup.add(new THREE.Mesh(portalDiscGeo, this.mats.portalMat));
    this.showroomHalos.push(travelRingGroup);
    this.showroomGroup.add(travelRingGroup);

    // Balanced Studio 3-Point Key / Rim Lighting (front-right key + cool back-left rim)
    const fillWarm = new THREE.PointLight('#fffaf0', 6.0, 28, 1.45);
    fillWarm.position.set(4.5, 4.8, -5.2);
    const fillCyan = new THREE.PointLight('#00ccff', 5.5, 26, 1.45);
    fillCyan.position.set(-5.2, 3.2, 4.4);
    const fillGold = new THREE.PointLight('#fdd600', 4.2, 24, 1.45);
    fillGold.position.set(-1.8, 2.2, 5.0);
    this.showroomGroup.add(fillWarm, fillCyan, fillGold);

    // Full 360° Ring of Sleek Royal Cobalt Studio Light Columns facing inward
    const colGeo = mergeColoredParts([
      transformedWorldPart(new THREE.CylinderGeometry(0.42, 0.62, 10, 16), '#0b1854', 0, 4.8, 0),
      transformedWorldPart(new THREE.CylinderGeometry(0.48, 0.48, 0.35, 16), '#8fa7cc', 0, 9.8, 0),
    ]);
    const colStripGeo = bakeEmissiveColor(new THREE.CapsuleGeometry(0.075, 8.6, 6, 10), '#00ccff', 1.45);
    colStripGeo.translate(0, 4.8, 0.42);
    this.disposableGeos.push(colGeo, colStripGeo);

    const colInst = new THREE.InstancedMesh(colGeo, this.mats.propMat, 10);
    const stripInst = new THREE.InstancedMesh(colStripGeo, this.mats.ledGlowMat, 10);
    const dummy = new THREE.Object3D();
    for (let i = 0; i < 10; i++) {
      const ang = (i / 10) * Math.PI * 2;
      const dist = 16.5 + (i % 2) * 2.5;
      dummy.position.set(Math.sin(ang) * dist, -0.64, Math.cos(ang) * dist);
      dummy.rotation.set(0, Math.PI + ang, 0);
      dummy.scale.setScalar(0.92 + (i % 3) * 0.14);
      dummy.updateMatrix();
      colInst.setMatrixAt(i, dummy.matrix);
      stripInst.setMatrixAt(i, dummy.matrix);
    }
    colInst.instanceMatrix.needsUpdate = true;
    stripInst.instanceMatrix.needsUpdate = true;
    this.showroomGroup.add(colInst, stripInst);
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

    // Smooth vertex-colored vista terrain (compute vertex normals BEFORE converting to non-indexed!)
    const groundGeo = new THREE.PlaneGeometry(3600, 3600, 72, 72);
    groundGeo.rotateX(-Math.PI / 2);
    const idxPos = groundGeo.getAttribute('position');
    for (let i = 0; i < idxPos.count; i++) {
      const gx = idxPos.getX(i);
      const gz = idxPos.getZ(i);
      const dist = Math.hypot(gx, gz);
      let rim = -14.5;
      if (dist > 1050) {
        const ridge = Math.abs(Math.sin(gx * 0.008 + gz * 0.005)) * 52 + Math.cos(gz * 0.011) * 18;
        rim = -14.5 + (dist - 1050) * 0.24 + ridge;
      }
      idxPos.setY(i, rim);
    }
    groundGeo.computeVertexNormals();
    const nonIdxGround = groundGeo.toNonIndexed();
    groundGeo.dispose();
    const gPos = nonIdxGround.getAttribute('position');
    const gCol = new Float32Array(gPos.count * 3);
    const cFloor = new THREE.Color('#c8d4e0');
    const cSlope = new THREE.Color('#9fb5cf');
    const cPeak = new THREE.Color('#ffffff');

    for (let i = 0; i < gPos.count; i++) {
      const rim = gPos.getY(i);
      const bandCol = rim > 26 ? cPeak : rim > 4 ? cSlope : cFloor;
      gCol[i * 3] = bandCol.r;
      gCol[i * 3 + 1] = bandCol.g;
      gCol[i * 3 + 2] = bandCol.b;
    }
    nonIdxGround.setAttribute('color', new THREE.BufferAttribute(gCol, 3));
    this.disposableGeos.push(nonIdxGround);
    const groundMesh = new THREE.Mesh(nonIdxGround, this.mats.groundMat);
    groundMesh.receiveShadow = true;
    this.trackGroup.add(groundMesh);

    const fStart = Math.min(def.forkA.startFraction, def.forkB.startFraction);
    const fEnd = Math.max(def.forkA.endFraction, def.forkB.endFraction);
    this.forkStartFrac = fStart;
    this.forkEndFrac = fEnd;

    const segPre = createRoadSegmentGeometry(model.mainSpline, 0, fStart, 180, '#ff2a4d', '#ffffff');
    const segPost = createRoadSegmentGeometry(model.mainSpline, fEnd, 1, 280, '#ff2a4d', '#ffffff');
    const segMidMain = createRoadSegmentGeometry(model.mainSpline, fStart, fEnd, 190, '#ff2a4d', '#ffffff');
    const segMidA = createRoadSegmentGeometry(model.forkASpline, fStart, fEnd, 190, '#00ccff', '#fdd600');
    const segMidB = createRoadSegmentGeometry(model.forkBSpline, fStart, fEnd, 190, '#fdd600', '#1733a1');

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

    this.buildTrackGuardrails(model, fStart, fEnd);
    this.buildViaductPillars(model.mainSpline);
    this.buildCornerChevrons(model);
    this.buildTrackLightPylons(model);

    // Lap-3 Prism Shortcut Glowing Energy Bridge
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

    this.buildPrismaGate(model);
    this.buildCountdownGantry(model);

    // Boost Pads with Sleek Chrome Rails
    const padGeo = new THREE.PlaneGeometry(5.2, 9.2);
    padGeo.rotateX(-Math.PI / 2);
    const padFrameGeo = mergeColoredParts([
      transformedWorldPart(new THREE.CapsuleGeometry(0.14, 9.2, 4, 8), '#c8d6eb', -2.75, 0.12, 0, Math.PI / 2, 0, 0),
      transformedWorldPart(new THREE.CapsuleGeometry(0.14, 9.2, 4, 8), '#c8d6eb', 2.75, 0.12, 0, Math.PI / 2, 0, 0),
    ]);
    this.disposableGeos.push(padGeo, padFrameGeo);

    const placePadInGroup = (group: THREE.Group, spline: ClosedSpline, frac: number, latFrac: number) => {
      const f = spline.sampleAtDistance(frac * spline.totalLength);
      const padGroup = new THREE.Group();
      padGroup.add(new THREE.Mesh(padGeo, this.mats.boostPadMat));
      padGroup.add(new THREE.Mesh(padFrameGeo, this.mats.chromeMat));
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

    // True Solid Sloped 3D Wedge Glider Ramps + Animated Launch Deck + Overhead Glider Arch
    const rw = RAMP_HALF_WIDTH * 2;
    const wedgeShape = new THREE.Shape();
    wedgeShape.moveTo(RAMP_LENGTH * 0.5, 0);
    wedgeShape.lineTo(-RAMP_LENGTH * 0.5, 0);
    wedgeShape.lineTo(-RAMP_LENGTH * 0.5, RAMP_LIP_HEIGHT);
    wedgeShape.closePath();
    const wedgeRaw = new THREE.ExtrudeGeometry(wedgeShape, {
      depth: rw,
      steps: 1,
      bevelEnabled: false,
    });
    wedgeRaw.translate(0, 0, -rw * 0.5);
    wedgeRaw.rotateY(-Math.PI / 2);
    wedgeRaw.computeVertexNormals();

    const rampSlope = Math.atan2(RAMP_LIP_HEIGHT, RAMP_LENGTH);
    const rampDeckLen = Math.hypot(RAMP_LENGTH, RAMP_LIP_HEIGHT);
    const rampDeckGeo = new THREE.PlaneGeometry(rw - 0.8, rampDeckLen);
    rampDeckGeo.rotateX(-Math.PI / 2 + rampSlope);
    rampDeckGeo.translate(0, RAMP_LIP_HEIGHT * 0.5 + 0.05, 0);

    const rampBodyGeo = mergeColoredParts([
      transformedWorldPart(wedgeRaw, '#1733a1'),
      transformedWorldPart(new THREE.BoxGeometry(0.32, RAMP_LIP_HEIGHT + 0.35, RAMP_LENGTH * 0.45), '#0d1a52', -RAMP_HALF_WIDTH, RAMP_LIP_HEIGHT * 0.5, -RAMP_LENGTH * 0.25),
      transformedWorldPart(new THREE.BoxGeometry(0.32, RAMP_LIP_HEIGHT + 0.35, RAMP_LENGTH * 0.45), '#0d1a52', RAMP_HALF_WIDTH, RAMP_LIP_HEIGHT * 0.5, -RAMP_LENGTH * 0.25),
      transformedWorldPart(new THREE.CylinderGeometry(0.24, 0.32, 6.2, 12), '#cbd7eb', -RAMP_HALF_WIDTH - 0.1, 3.1, -RAMP_LENGTH * 0.48),
      transformedWorldPart(new THREE.CylinderGeometry(0.24, 0.32, 6.2, 12), '#cbd7eb', RAMP_HALF_WIDTH + 0.1, 3.1, -RAMP_LENGTH * 0.48),
      transformedWorldPart(new THREE.TorusGeometry(RAMP_HALF_WIDTH + 0.15, 0.26, 10, 26, Math.PI), '#fdd600', 0, 5.8, -RAMP_LENGTH * 0.48),
    ]);
    const rampLedGeo = mergeColoredParts([
      transformedWorldPart(new THREE.BoxGeometry(rw, 0.22, 0.36), '#fdd600', 0, RAMP_LIP_HEIGHT + 0.06, -RAMP_LENGTH * 0.5, 0, 0, 0, 1.9),
      transformedWorldPart(new THREE.TorusGeometry(RAMP_HALF_WIDTH - 0.25, 0.08, 8, 24, Math.PI), '#00ccff', 0, 5.8, -RAMP_LENGTH * 0.48, 0, 0, 0, 2.0),
      transformedWorldPart(new THREE.SphereGeometry(0.38, 12, 10), '#00ccff', -RAMP_HALF_WIDTH - 0.1, 6.3, -RAMP_LENGTH * 0.48, 0, 0, 0, 1.95),
      transformedWorldPart(new THREE.SphereGeometry(0.38, 12, 10), '#00ccff', RAMP_HALF_WIDTH + 0.1, 6.3, -RAMP_LENGTH * 0.48, 0, 0, 0, 1.95),
    ]);
    this.disposableGeos.push(rampDeckGeo, rampBodyGeo, rampLedGeo);

    const placeRampInGroup = (group: THREE.Group, spline: ClosedSpline, frac: number, latFrac: number) => {
      const f = spline.sampleAtDistance(frac * spline.totalLength);
      const grp = new THREE.Group();
      const body = new THREE.Mesh(rampBodyGeo, this.mats.propMat);
      body.castShadow = true;
      body.receiveShadow = true;
      const deck = new THREE.Mesh(rampDeckGeo, this.mats.boostPadMat);
      const led = new THREE.Mesh(rampLedGeo, this.mats.ledGlowMat);
      grp.add(body, deck, led);
      this.placeOnFrame(grp, f, latFrac * (f.width * 0.5), 0);
      group.add(grp);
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

    // Glossy Item Capsules (Always White-Gold per PRD 6.3)
    const outerBoxGeo = mergeColoredParts([
      transformedWorldPart(new THREE.BoxGeometry(1.56, 1.56, 1.56), '#fffaf0'),
      transformedWorldPart(new THREE.TorusGeometry(1.06, 0.11, 8, 20), '#fdd600', 0, 0, 0, Math.PI / 2, 0, 0),
    ]);
    const innerBoxCoreGeo = bakeEmissiveColor(new THREE.SphereGeometry(0.56, 14, 10), '#fdd600', 1.8);
    this.disposableGeos.push(outerBoxGeo, innerBoxCoreGeo);

    const mainLen = model.mainSpline.totalLength;
    for (const box of itemBoxes) {
      const frac = box.fraction ?? box.s / mainLen;
      const f = model.mainSpline.sampleAtDistance(frac * mainLen);
      const latOff = box.lateralFraction !== undefined ? box.lateralFraction * (f.width * 0.5) : box.d;

      const grp = new THREE.Group();
      const outerCube = new THREE.Mesh(outerBoxGeo, this.mats.propMat);
      outerCube.castShadow = false;
      const innerCore = new THREE.Mesh(innerBoxCoreGeo, this.mats.ledGlowMat);
      const glbSlot = new THREE.Group();
      grp.add(outerCube, innerCore, glbSlot);
      this.placeOnFrame(grp, f, latOff, 1.35);

      this.itemBoxNodes.push({
        group: grp,
        outerCube,
        innerCore,
        glbSlot,
        fraction: frac,
        lateralOffset: latOff,
        inForkZone: frac >= fStart && frac <= fEnd,
      });
      this.trackGroup.add(grp);
    }

    // Golden CrossWorld Fragmen Ring Shards (single merged draw call per pickup)
    const fragCombinedGeo = mergeColoredParts([
      transformedWorldPart(new THREE.TorusGeometry(0.74, 0.14, 12, 24), '#fdd600', 0, 0, 0, 0, 0, 0, 1.5),
      transformedWorldPart(new THREE.OctahedronGeometry(0.32, 0), '#00ccff', 0, 0, 0, 0, 0, 0, 1.9),
    ]);
    this.disposableGeos.push(fragCombinedGeo);

    for (const frag of fragmenPickups) {
      const frac = frag.fraction ?? frag.s / mainLen;
      const f = model.mainSpline.sampleAtDistance(frac * mainLen);
      const latOff = frag.lateralFraction !== undefined ? frag.lateralFraction * (f.width * 0.5) : frag.d;

      const grp = new THREE.Group();
      const procMesh = new THREE.Mesh(fragCombinedGeo, this.mats.ledGlowMat);
      const glbSlot = new THREE.Group();
      grp.add(procMesh, glbSlot);
      this.placeOnFrame(grp, f, latOff, 1.15);

      this.fragmenNodes.push({
        group: grp,
        fraction: frac,
        lateralOffset: latOff,
        heightOffset: 1.15,
        inForkZone: frac >= fStart && frac <= fEnd,
        procMesh,
        glbSlot,
      });
      this.trackGroup.add(grp);
    }

    // Smooth 3D Dimension Hazards
    const hazDiscGeo = new THREE.PlaneGeometry(5.6, 5.6);
    hazDiscGeo.rotateX(-Math.PI / 2);
    const hazTeleRingGeo = new THREE.TorusGeometry(2.6, 0.14, 8, 28);
    hazTeleRingGeo.rotateX(Math.PI / 2);
    const hazPillarGeo = new THREE.ConeGeometry(1.85, 5.8, 16);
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
    this.buildNpcsAndAccessories(model);
    this.trackGroup.add(this.glbWorldGroup);
    this.refreshGlbWorldModels();
  }

  /**
   * Hydrates item boxes, Fragmen coins, and CC0 trackside props from loaded GLB templates.
   */
  refreshGlbWorldModels(): void {
    const model = this.currentTrackModel;
    if (!model) return;

    for (let i = 0; i < this.itemBoxNodes.length; i++) {
      const node = this.itemBoxNodes[i];
      if (node.glbSlot.children.length === 0) {
        const inst = modelLibrary.cloneModel('items', 'item_box', { enableAnimation: false });
        if (inst) {
          node.glbSlot.add(inst.root);
          node.outerCube.visible = false;
        }
      }
    }

    for (let i = 0; i < this.fragmenNodes.length; i++) {
      const node = this.fragmenNodes[i];
      if (node.glbSlot && node.glbSlot.children.length === 0) {
        const inst =
          modelLibrary.cloneModel('items', 'cc0_item_coin_gold', { enableAnimation: false }) ??
          modelLibrary.cloneModel('items', 'fragmen_ring', { enableAnimation: false });
        if (inst) {
          node.glbSlot.add(inst.root);
          if (node.procMesh) node.procMesh.visible = false;
        }
      }
    }

    this.animatedWorldNodes = this.animatedWorldNodes.filter((n) => !n.isGlbProp);
    this.glbWorldGroup.clear();

    const isClearOfTracks = (px: number, pz: number, clearance: number): boolean => {
      for (const sp of [model.mainSpline, model.forkASpline, model.forkBSpline]) {
        for (let k = 0; k < sp.samples.length; k += 14) {
          const s = sp.samples[k];
          if (Math.hypot(px - s.pos.x, pz - s.pos.z) < s.width * 0.5 + clearance) {
            return false;
          }
        }
      }
      return true;
    };

    const mainLen = model.mainSpline.totalLength;
    const biome = model.def.biome;

    // 1. Paddock Garages, Stadium Grandstands, Pit Bays, Billboards & Floodlights near Start Straight
    for (const [sideIdx, side] of [-1, 1].entries()) {
      const sf = model.sampleFrame(20, 'main');
      const lat = side * (sf.width * 0.5 + 17.5);
      const px = sf.pos.x + sf.right.x * lat;
      const pz = sf.pos.z + sf.right.z * lat;
      if (isClearOfTracks(px, pz, 8.5)) {
        const garageInst = modelLibrary.cloneModel('props', 'garage_cc0', { enableAnimation: false });
        if (garageInst) {
          this.placeOnFrame(garageInst.root, sf, lat, 0);
          garageInst.root.rotateY(side > 0 ? -Math.PI * 0.5 : Math.PI * 0.5);
          this.glbWorldGroup.add(garageInst.root);
        }
      }

      const tf = model.sampleFrame(sideIdx === 0 ? mainLen - 28 : 48, 'main');
      const tLat = side * (tf.width * 0.5 + 18.5);
      const tPx = tf.pos.x + tf.right.x * tLat;
      const tPz = tf.pos.z + tf.right.z * tLat;
      if (isClearOfTracks(tPx, tPz, 8.5)) {
        const tentsInst = modelLibrary.cloneModel('props', 'tents_cc0', { enableAnimation: false });
        if (tentsInst) {
          this.placeOnFrame(tentsInst.root, tf, tLat, 0);
          tentsInst.root.rotateY(side > 0 ? Math.PI : 0);
          this.glbWorldGroup.add(tentsInst.root);
        }
      }

      const bnrF = model.sampleFrame(sideIdx === 0 ? 14 : 62, 'main');
      const bnrLat = side * (bnrF.width * 0.5 + 5.0);
      const bnrInst = modelLibrary.cloneModel('props', 'banner_cc0', { enableAnimation: false });
      if (bnrInst) {
        this.placeOnFrame(bnrInst.root, bnrF, bnrLat, 0);
        bnrInst.root.rotateY(side > 0 ? -Math.PI * 0.5 : Math.PI * 0.5);
        this.glbWorldGroup.add(bnrInst.root);
      }

      // Trackside TankCo Racing Billboards facing oncoming drivers
      const bbF = model.sampleFrame(sideIdx === 0 ? 44 : 88, 'main');
      const bbLat = side * (bbF.width * 0.5 + 7.5);
      const bbInst = modelLibrary.cloneModel('props', 'racing_billboard_cc0', { enableAnimation: false });
      if (bbInst) {
        this.placeOnFrame(bbInst.root, bbF, bbLat, 0);
        bbInst.root.rotateY(Math.PI + (side > 0 ? 0.22 : -0.22));
        this.glbWorldGroup.add(bbInst.root);
      }

      // Sector Pylons (Red left / Green right) flanking grid launch
      const pyF = model.sampleFrame(52, 'main');
      const pyLat = side * (pyF.width * 0.5 + 4.4);
      const pyId = side < 0 ? 'banner_tower_red_cc0' : 'banner_tower_green_cc0';
      const pyInst = modelLibrary.cloneModel('props', pyId, { enableAnimation: false });
      if (pyInst) {
        this.placeOnFrame(pyInst.root, pyF, pyLat, 0);
        this.glbWorldGroup.add(pyInst.root);
      }
    }

    // Covered Spectator Grandstands (left side) & Pit Garages (right side) along Start Straight
    for (const sStand of [30, 58, 86]) {
      const stF = model.sampleFrame(sStand, 'main');
      const stLat = -(stF.width * 0.5 + 15.5);
      if (isClearOfTracks(stF.pos.x + stF.right.x * stLat, stF.pos.z + stF.right.z * stLat, 9)) {
        const stInst = modelLibrary.cloneModel('props', 'grandstand_covered_cc0', { enableAnimation: false });
        if (stInst) {
          this.placeOnFrame(stInst.root, stF, stLat, 0);
          stInst.root.rotateY(-Math.PI * 0.5);
          this.glbWorldGroup.add(stInst.root);
        }
      }
    }
    for (const sPit of [12, 36]) {
      const pF = model.sampleFrame(sPit, 'main');
      const pLat = pF.width * 0.5 + 15.5;
      if (isClearOfTracks(pF.pos.x + pF.right.x * pLat, pF.pos.z + pF.right.z * pLat, 9)) {
        const pInst = modelLibrary.cloneModel('props', 'pits_garage_cc0', { enableAnimation: false });
        if (pInst) {
          this.placeOnFrame(pInst.root, pF, pLat, 0);
          pInst.root.rotateY(Math.PI * 0.5);
          this.glbWorldGroup.add(pInst.root);
        }
      }
    }

    // Overhead Racing Floodlight Gantry down the Start Straight
    const flF = model.sampleFrame(72, 'main');
    const flInst = modelLibrary.cloneModel('props', 'overhead_lights_cc0', { enableAnimation: false });
    if (flInst) {
      this.placeOnFrame(flInst.root, flF, 0, 0);
      const spanScale = Math.max(1.05, (flF.width + 4.2) / 14.5);
      flInst.root.scale.multiplyScalar(spanScale);
      this.glbWorldGroup.add(flInst.root);
    }

    // Giant Golden Championship Trophy visible ahead of the starting grid (s = 44)
    const trF = model.sampleFrame(44, 'main');
    const trLat = -(trF.width * 0.5 + 15);
    if (isClearOfTracks(trF.pos.x + trF.right.x * trLat, trF.pos.z + trF.right.z * trLat, 8)) {
      const trInst = modelLibrary.cloneModel('props', 'trophy_cc0', { enableAnimation: false });
      if (trInst) {
        this.placeOnFrame(trInst.root, trF, trLat, 0);
        this.glbWorldGroup.add(trInst.root);
      }
    }

    // Overhead Sector CC0 Finish / Sector Arches along major straightaways
    for (const aFrac of [0.15, 0.56, 0.90]) {
      const af = model.mainSpline.sampleAtDistance(aFrac * mainLen);
      const archInst = modelLibrary.cloneModel('props', aFrac > 0.5 ? 'wall_gate_cc0' : 'finish_arch_cc0', {
        enableAnimation: false,
      });
      if (archInst) {
        this.placeOnFrame(archInst.root, af, 0, 0);
        this.glbWorldGroup.add(archInst.root);
      }
    }

    // 2. CC0 Checkered & Waving Circuit Flags lining Start Straight & Early Curves
    for (const [fIdx, sPos] of [12, 32, 52, 95, mainLen * 0.14, mainLen * 0.52, mainLen * 0.85].entries()) {
      const ff = model.sampleFrame(sPos, 'main');
      const side = fIdx % 2 === 0 ? -1 : 1;
      const fLat = side * (ff.width * 0.5 + 3.2);
      const flagId = fIdx % 2 === 0 ? 'flag_checkers_cc0' : 'flag_cc0';
      const inst = modelLibrary.cloneModel('props', flagId, { enableAnimation: false });
      if (inst) {
        this.placeOnFrame(inst.root, ff, fLat, 0);
        inst.root.rotateY(side > 0 ? -Math.PI * 0.5 : Math.PI * 0.5);
        this.glbWorldGroup.add(inst.root);
        this.animatedWorldNodes.push({
          mesh: inst.root,
          mode: 'wave',
          baseY: ff.pos.y,
          speed: 3.4,
          phase: fIdx * 1.1,
          isGlbProp: true,
        });
      }
    }

    // 3. Multi-District CC0 Architecture, Stadium Grandstands, Billboards & Biome Landmarks along 6km Circuit
    const districtBuildings = ['building_a_cc0', 'building_b_cc0', 'building_c_cc0', 'building_d_cc0'];
    const plazaProps = ['fountain_cc0', 'statue_cc0', 'column_cc0', 'grandstand_cc0', 'racing_billboard_cc0'];
    for (let i = 0; i < 48; i++) {
      const frac = ((i + 0.4) / 48) * 0.92 + 0.04;
      const pf = model.mainSpline.sampleAtDistance(frac * mainLen);
      const side = i % 2 === 0 ? 1 : -1;
      const isBillboard = i % 7 === 0;
      const isStand = i % 6 === 0 && !isBillboard;
      const lat = side * (pf.width * 0.5 + (isBillboard ? 9.5 : 22 + (i % 3) * 8));
      const px = pf.pos.x + pf.right.x * lat;
      const pz = pf.pos.z + pf.right.z * lat;
      if (!isClearOfTracks(px, pz, isBillboard ? 6.5 : 13)) continue;

      const isUrban = biome === 'skyline' || biome === 'nusantara' || biome === 'astral' || i % 3 === 0;
      const propId = isBillboard
        ? 'racing_billboard_cc0'
        : isStand
          ? 'grandstand_cc0'
          : (biome === 'cavern' || biome === 'kaldera') && i % 4 === 0
            ? 'space_crystal_cc0'
            : (biome === 'astral' || biome === 'skyline') && i % 8 === 0
              ? 'space_dish_cc0'
              : i % 5 === 0
                ? plazaProps[Math.floor(i / 5) % plazaProps.length]
                : isUrban
                  ? districtBuildings[i % districtBuildings.length]
                  : i % 2 === 0
                    ? 'banner_tower_red_cc0'
                    : 'banner_tower_green_cc0';

      const inst = modelLibrary.cloneModel('props', propId, { enableAnimation: false });
      if (inst) {
        const groundProps = propId === 'racing_billboard_cc0' || propId === 'grandstand_cc0' || propId.startsWith('banner_tower');
        const yOff = groundProps ? 0 : biome === 'skyline' ? -10 : -1.2;
        this.placeOnFrame(inst.root, pf, lat, yOff);
        if (propId === 'racing_billboard_cc0') {
          inst.root.rotateY(Math.PI);
        } else if (propId === 'grandstand_cc0') {
          inst.root.rotateY(side > 0 ? Math.PI * 0.5 : -Math.PI * 0.5);
        } else {
          inst.root.rotateY(side > 0 ? -Math.PI * 0.5 : Math.PI * 0.5);
        }
        this.glbWorldGroup.add(inst.root);
      }
    }

    // 4. CC0 Scenic Groves, Tall Trees & Sanctuary Trees across Mega-Circuit
    const treeProps =
      biome === 'nusantara' || biome === 'reef'
        ? ['forest_cc0', 'trees_tall_cc0', 'trees_cc0', 'arena_tree_cc0']
        : ['trees_cc0', 'trees_tall_cc0', 'arena_tree_cc0'];
    const treeCount = 38;
    for (let i = 0; i < treeCount; i++) {
      const frac = ((i + 0.5) / treeCount) * 0.94 + 0.02;
      const tf = model.mainSpline.sampleAtDistance(frac * mainLen);
      const side = i % 2 === 0 ? 1 : -1;
      const dist = tf.width * 0.5 + 20 + (i % 4) * 7;
      const px = tf.pos.x + tf.right.x * side * dist;
      const pz = tf.pos.z + tf.right.z * side * dist;
      if (!isClearOfTracks(px, pz, 11)) continue;
      const propId = treeProps[i % treeProps.length];
      const inst = modelLibrary.cloneModel('props', propId, { enableAnimation: false });
      if (inst) {
        inst.root.position.set(px, biome === 'skyline' ? tf.pos.y - 12 : Math.max(-14.5, tf.pos.y - 2.0), pz);
        inst.root.rotation.y = i * 1.37;
        this.glbWorldGroup.add(inst.root);
      }
    }

    // 5. Animated Hovering CC0 Patrol Drones in Scenic Sectors
    for (const [dIdx, dFrac] of [0.11, 0.29, 0.48, 0.66, 0.82].entries()) {
      const df = model.mainSpline.sampleAtDistance(dFrac * mainLen);
      const droneInst = modelLibrary.cloneModel('props', 'drone_cc0', { enableAnimation: false });
      if (droneInst) {
        const dSide = dIdx % 2 === 0 ? 1 : -1;
        const dy = df.pos.y + 9.5 + (dIdx % 3) * 2.2;
        droneInst.root.position.set(df.pos.x + df.right.x * dSide * 11, dy, df.pos.z + df.right.z * dSide * 11);
        this.glbWorldGroup.add(droneInst.root);
        this.animatedWorldNodes.push({
          mesh: droneInst.root,
          mode: 'bob',
          baseY: dy,
          speed: 2.4,
          phase: dIdx * 1.4,
          isGlbProp: true,
        });
      }
    }

    // 6. High Sky CC0 Clouds Spanning Mega-Arena
    for (let cIdx = 0; cIdx < 14; cIdx++) {
      const cInst = modelLibrary.cloneModel('props', 'cloud_cc0', { enableAnimation: false });
      if (cInst) {
        const ang = (cIdx / 14) * Math.PI * 2 + 0.35;
        const rad = 420 + (cIdx % 4) * 145;
        cInst.root.position.set(Math.cos(ang) * rad, 148 + (cIdx % 4) * 20, Math.sin(ang) * rad);
        cInst.root.scale.multiplyScalar(1.85);
        cInst.root.rotation.y = ang;
        this.glbWorldGroup.add(cInst.root);
      }
    }
  }

  private buildTrackGuardrails(model: TrackGeometryModel, fStart: number, fEnd: number): void {
    const sc = model.def.shortcut;
    const scSide = sc.lateralOffset >= 0 ? 1 : -1;

    const addSpan = (
      group: THREE.Group,
      spline: ClosedSpline,
      startFrac: number,
      endFrac: number,
      steps: number,
      colA: string,
      colB: string,
      ledHex: string,
    ) => {
      const solidParts: THREE.BufferGeometry[] = [];
      const ledParts: THREE.BufferGeometry[] = [];
      const railPos: number[] = [];
      const railCol: number[] = [];
      const ledPos: number[] = [];
      const ledCol: number[] = [];

      const cA = new THREE.Color(colA);
      const cB = new THREE.Color(colB);
      const cLed = new THREE.Color(ledHex).multiplyScalar(1.65);

      const pushQuad = (
        arrPos: number[],
        arrCol: number[],
        ax: number, ay: number, az: number,
        bx: number, by: number, bz: number,
        cx: number, cy: number, cz: number,
        dx: number, dy: number, dz: number,
        c: THREE.Color,
      ) => {
        arrPos.push(ax, ay, az, bx, by, bz, cx, cy, cz, bx, by, bz, dx, dy, dz, cx, cy, cz);
        for (let k = 0; k < 6; k++) arrCol.push(c.r, c.g, c.b);
      };

      const dummy = new THREE.Object3D();
      const postGeoBase = new THREE.BoxGeometry(0.28, 1.48, 0.34);

      for (let i = 0; i < steps; i++) {
        const f0 = startFrac + (endFrac - startFrac) * (i / steps);
        const f1 = startFrac + (endFrac - startFrac) * ((i + 1) / steps);
        const s0 = spline.sampleAtDistance(f0 * spline.totalLength);
        const s1 = spline.sampleAtDistance(f1 * spline.totalLength);
        const stripCol = i % 2 === 0 ? cA : cB;

        for (const side of [-1, 1]) {
          // Leave opening into Lap-3 shortcut portal mouth (~22m clear)
          if (
            side === scSide &&
            Math.abs(signedDistanceDiff(f0 * spline.totalLength, sc.startFraction * spline.totalLength, spline.totalLength)) <= 22
          ) {
            continue;
          }
          const d0 = side * (s0.width * 0.5 + 1.32);
          const d1 = side * (s1.width * 0.5 + 1.32);
          const p0B = { x: s0.pos.x + s0.right.x * d0 + s0.up.x * 0.32, y: s0.pos.y + s0.right.y * d0 + s0.up.y * 0.32, z: s0.pos.z + s0.right.z * d0 + s0.up.z * 0.32 };
          const p0T = { x: s0.pos.x + s0.right.x * d0 + s0.up.x * 1.32, y: s0.pos.y + s0.right.y * d0 + s0.up.y * 1.32, z: s0.pos.z + s0.right.z * d0 + s0.up.z * 1.32 };
          const p1B = { x: s1.pos.x + s1.right.x * d1 + s1.up.x * 0.32, y: s1.pos.y + s1.right.y * d1 + s1.up.y * 0.32, z: s1.pos.z + s1.right.z * d1 + s1.up.z * 0.32 };
          const p1T = { x: s1.pos.x + s1.right.x * d1 + s1.up.x * 1.32, y: s1.pos.y + s1.right.y * d1 + s1.up.y * 1.32, z: s1.pos.z + s1.right.z * d1 + s1.up.z * 1.32 };

          // Inner & outer visible barrier faces (bidirectional double face so crisp from every camera angle)
          if (side < 0) {
            pushQuad(railPos, railCol, p0B.x, p0B.y, p0B.z, p1B.x, p1B.y, p1B.z, p0T.x, p0T.y, p0T.z, p1T.x, p1T.y, p1T.z, stripCol);
            pushQuad(railPos, railCol, p1B.x, p1B.y, p1B.z, p0B.x, p0B.y, p0B.z, p1T.x, p1T.y, p1T.z, p0T.x, p0T.y, p0T.z, stripCol);
          } else {
            pushQuad(railPos, railCol, p1B.x, p1B.y, p1B.z, p0B.x, p0B.y, p0B.z, p1T.x, p1T.y, p1T.z, p0T.x, p0T.y, p0T.z, stripCol);
            pushQuad(railPos, railCol, p0B.x, p0B.y, p0B.z, p1B.x, p1B.y, p1B.z, p0T.x, p0T.y, p0T.z, p1T.x, p1T.y, p1T.z, stripCol);
          }

          // Top Neon Energy Rail Ribbon (visible guide highlight)
          const l0L = { x: p0T.x - s0.right.x * side * 0.14, y: p0T.y + 0.08, z: p0T.z - s0.right.z * side * 0.14 };
          const l0R = { x: p0T.x + s0.right.x * side * 0.14, y: p0T.y + 0.08, z: p0T.z + s0.right.z * side * 0.14 };
          const l1L = { x: p1T.x - s1.right.x * side * 0.14, y: p1T.y + 0.08, z: p1T.z - s1.right.z * side * 0.14 };
          const l1R = { x: p1T.x + s1.right.x * side * 0.14, y: p1T.y + 0.08, z: p1T.z + s1.right.z * side * 0.14 };
          pushQuad(ledPos, ledCol, l0L.x, l0L.y, l0L.z, l0R.x, l0R.y, l0R.z, l1L.x, l1L.y, l1L.z, l1R.x, l1R.y, l1R.z, cLed);

          if (i % 3 === 0) {
            this.placeOnFrame(dummy, s0, d0 + side * 0.18, 0.78);
            const post = bakeVertexColor(postGeoBase, '#162866');
            post.applyMatrix4((dummy.updateMatrix(), dummy.matrix));
            solidParts.push(post);
          }
        }
      }
      postGeoBase.dispose();

      if (railPos.length > 0) {
        const rg = new THREE.BufferGeometry();
        rg.setAttribute('position', new THREE.Float32BufferAttribute(railPos, 3));
        rg.setAttribute('color', new THREE.Float32BufferAttribute(railCol, 3));
        rg.setAttribute('uv', new THREE.Float32BufferAttribute(new Float32Array((railPos.length / 3) * 2), 2));
        rg.computeVertexNormals();
        solidParts.push(rg);
      }
      if (solidParts.length > 0) {
        const merged = mergeColoredParts(solidParts);
        this.disposableGeos.push(merged);
        group.add(new THREE.Mesh(merged, this.mats.propMat));
      }

      if (ledPos.length > 0) {
        const lg = new THREE.BufferGeometry();
        lg.setAttribute('position', new THREE.Float32BufferAttribute(ledPos, 3));
        lg.setAttribute('color', new THREE.Float32BufferAttribute(ledCol, 3));
        lg.setAttribute('uv', new THREE.Float32BufferAttribute(new Float32Array((ledPos.length / 3) * 2), 2));
        lg.computeVertexNormals();
        ledParts.push(lg);
      }
      if (ledParts.length > 0) {
        const mergedLed = mergeColoredParts(ledParts);
        this.disposableGeos.push(mergedLed);
        group.add(new THREE.Mesh(mergedLed, this.mats.ledGlowMat));
      }
    };

    addSpan(this.trackGroup, model.mainSpline, 0, fStart, 140, '#e11d48', '#f8fafc', '#00ccff');
    addSpan(this.trackGroup, model.mainSpline, fEnd, 1, 220, '#e11d48', '#f8fafc', '#00ccff');
    addSpan(this.mainMiddleGroup, model.mainSpline, fStart, fEnd, 150, '#e11d48', '#f8fafc', '#00ccff');
    addSpan(this.forkAMiddleGroup, model.forkASpline, fStart, fEnd, 150, '#00a3ff', '#fdd600', '#fdd600');
    addSpan(this.forkBMiddleGroup, model.forkBSpline, fStart, fEnd, 150, '#fdd600', '#1d4ed8', '#fb2669');
  }

  private buildNpcsAndAccessories(model: TrackGeometryModel): void {
    const mainLen = model.mainSpline.totalLength;

    // 1. Cheering Spectator NPCs in 3 Sector Grandstands (start straight + 2 vista sectors)
    const jerseyCols = ['#fb2669', '#00ccff', '#fdd600', '#22c55e', '#f97316', '#f8fafc'];
    const specGeo = mergeColoredParts([
      transformedWorldPart(new THREE.CapsuleGeometry(0.24, 0.34, 6, 10), '#ffffff', 0, 0.35, 0),
      transformedWorldPart(new THREE.SphereGeometry(0.22, 12, 10), '#f6d6c2', 0, 0.80, 0),
      transformedWorldPart(new THREE.CapsuleGeometry(0.08, 0.32, 4, 8), '#ffffff', -0.28, 0.62, 0, 0, 0, 0.55),
      transformedWorldPart(new THREE.CapsuleGeometry(0.08, 0.32, 4, 8), '#ffffff', 0.28, 0.62, 0, 0, 0, -0.55),
    ]);
    this.disposableGeos.push(specGeo);

    const standPositions = [20, mainLen * 0.36, mainLen * 0.74];
    const specCount = 48 * standPositions.length;
    const specInst = new THREE.InstancedMesh(specGeo, this.mats.fabricMat, specCount);
    const dummy = new THREE.Object3D();
    const specCol = new THREE.Color();
    let idx = 0;
    for (const sPos of standPositions) {
      const standFrame = model.sampleFrame(sPos, 'main');
      for (const side of [-1, 1]) {
        for (let row = 0; row < 2; row++) {
          for (let seat = 0; seat < 12; seat++) {
            const along = -6.6 + seat * 1.2;
            const lat = side * (standFrame.width * 0.5 + 3.4 + row * 1.35);
            const elev = 1.9 + row * 1.5;
            dummy.position.set(
              standFrame.pos.x + standFrame.right.x * lat + standFrame.tangent.x * along,
              standFrame.pos.y + elev,
              standFrame.pos.z + standFrame.right.z * lat + standFrame.tangent.z * along,
            );
            const yaw = Math.atan2(-standFrame.tangent.x, -standFrame.tangent.z);
            dummy.rotation.set(0, yaw + (side < 0 ? Math.PI * 0.5 : -Math.PI * 0.5), 0);
            dummy.scale.setScalar(0.92 + (seat % 3) * 0.08);
            dummy.updateMatrix();
            specInst.setMatrixAt(idx, dummy.matrix);
            specCol.set(jerseyCols[(seat + row * 2 + (side > 0 ? 1 : 0)) % jerseyCols.length]);
            specInst.setColorAt(idx, specCol);
            idx++;
          }
        }
      }
    }
    specInst.instanceMatrix.needsUpdate = true;
    if (specInst.instanceColor) specInst.instanceColor.needsUpdate = true;
    this.trackGroup.add(specInst);
    this.animatedWorldNodes.push({ mesh: specInst, mode: 'cheer', baseY: 0, speed: 6.5, phase: 0 });

    // 2. Animated Flag Marshal NPCs around track sectors
    const marshalBodyGeo = mergeColoredParts([
      transformedWorldPart(new THREE.BoxGeometry(1.4, 0.9, 1.4), '#112275', 0, 0.45, 0),
      transformedWorldPart(new THREE.CapsuleGeometry(0.22, 0.42, 6, 10), '#fdd600', 0, 1.28, 0),
      transformedWorldPart(new THREE.SphereGeometry(0.22, 12, 10), '#f8fafc', 0, 1.78, 0),
      transformedWorldPart(new THREE.SphereGeometry(0.16, 10, 8), '#00ccff', 0, 1.80, -0.10),
    ]);
    const flagGeo = mergeColoredParts([
      transformedWorldPart(new THREE.CylinderGeometry(0.035, 0.035, 1.8, 8), '#e2ecf8', 0, 0.9, 0),
      transformedWorldPart(new THREE.BoxGeometry(0.05, 0.55, 0.85), '#fdd600', 0, 1.52, -0.42),
    ]);
    this.disposableGeos.push(marshalBodyGeo, flagGeo);

    for (const [mIdx, mFrac] of [0.022, 0.14, 0.32, 0.54, 0.72, 0.88].entries()) {
      const mf = model.mainSpline.sampleAtDistance(mFrac * mainLen);
      const mSide = mIdx % 2 === 0 ? 1 : -1;
      const mg = new THREE.Group();
      mg.add(new THREE.Mesh(marshalBodyGeo, this.mats.fabricMat));
      const flag = new THREE.Mesh(flagGeo, this.mats.fabricMat);
      flag.position.set(mSide * -0.35, 1.35, 0);
      mg.add(flag);
      this.placeOnFrame(mg, mf, mSide * (mf.width * 0.5 + 2.45), 0);
      this.trackGroup.add(mg);
      this.animatedWorldNodes.push({ mesh: flag, mode: 'wave', baseY: 1.35, speed: 5.5, phase: mIdx * 1.3 });
    }

    // 3. Trackside Racing Pennant Flags lining Start Straight
    const pennantPoleGeo = mergeColoredParts([
      transformedWorldPart(new THREE.CylinderGeometry(0.08, 0.11, 5.4, 8), '#cbd7eb', 0, 2.7, 0),
      transformedWorldPart(new THREE.ConeGeometry(0.65, 1.55, 4), '#fb2669', 0, 4.75, -0.75, Math.PI * 0.5, 0, Math.PI * 0.25),
      transformedWorldPart(new THREE.ConeGeometry(0.50, 1.35, 4), '#fdd600', 0, 3.65, -0.65, Math.PI * 0.5, 0, Math.PI * 0.25),
    ]);
    this.disposableGeos.push(pennantPoleGeo);
    for (const ps of [8, 16, 28, 40, 56, 76]) {
      const pf = model.sampleFrame(ps, 'main');
      for (const side of [-1, 1]) {
        const pm = new THREE.Mesh(pennantPoleGeo, this.mats.fabricMat);
        this.placeOnFrame(pm, pf, side * (pf.width * 0.5 + 2.1), 0);
        this.trackGroup.add(pm);
      }
    }

    // 4. Orbiting CrossWorlds Broadcast Blimps / Airships + Camera Drones
    const blimpHullGeo = mergeColoredParts([
      transformedWorldPart(new THREE.CapsuleGeometry(4.4, 15.0, 10, 20), '#f8fafc', 0, 0, 0, Math.PI / 2, 0, 0),
      transformedWorldPart(new THREE.BoxGeometry(1.6, 1.8, 6.0), '#1733a1', 0, -4.7, 0),
      transformedWorldPart(new THREE.BoxGeometry(0.35, 4.2, 3.6), '#fb2669', 0, 2.5, 7.0),
      transformedWorldPart(new THREE.BoxGeometry(5.0, 0.35, 3.4), '#fb2669', 0, 0, 7.0),
    ]);
    const blimpLedGeo = mergeColoredParts([
      transformedWorldPart(new THREE.TorusGeometry(4.6, 0.26, 10, 28), '#00ccff', 0, 0, 0, 0, 0, 0, 1.85),
      transformedWorldPart(new THREE.TorusGeometry(4.6, 0.22, 10, 28), '#fdd600', 0, 0, -3.2, 0, 0, 0, 1.85),
    ]);
    this.disposableGeos.push(blimpHullGeo, blimpLedGeo);

    for (let bIdx = 0; bIdx < 4; bIdx++) {
      const blimp = new THREE.Group();
      blimp.add(new THREE.Mesh(blimpHullGeo, this.mats.propMat), new THREE.Mesh(blimpLedGeo, this.mats.ledGlowMat));
      const baseY = 98 + (bIdx % 2) * 24;
      blimp.position.set(0, baseY, 0);
      this.trackGroup.add(blimp);
      this.animatedWorldNodes.push({
        mesh: blimp,
        mode: 'orbit',
        baseY,
        speed: 0.08 + bIdx * 0.025,
        phase: (bIdx / 4) * Math.PI * 2,
      });
    }

    // Hovering Broadcast Camera Drones along mega-circuit
    const droneBodyGeo = mergeColoredParts([
      transformedWorldPart(new THREE.SphereGeometry(0.75, 14, 10), '#0f172a', 0, 0, 0),
      transformedWorldPart(new THREE.TorusGeometry(1.35, 0.09, 8, 22), '#cbd7eb', 0, 0.12, 0, Math.PI / 2, 0, 0),
    ]);
    const droneLedGeo = mergeColoredParts([
      transformedWorldPart(new THREE.SphereGeometry(0.24, 10, 8), '#ff2a4d', 0, -0.35, -0.58, 0, 0, 0, 2.0),
      transformedWorldPart(new THREE.TorusGeometry(1.38, 0.04, 6, 22), '#00ccff', 0, 0.15, 0, Math.PI / 2, 0, 0, 1.8),
    ]);
    this.disposableGeos.push(droneBodyGeo, droneLedGeo);
    for (const [dIdx, dFrac] of [0.012, 0.09, 0.21, 0.35, 0.49, 0.64, 0.79, 0.92].entries()) {
      const df = model.mainSpline.sampleAtDistance(dFrac * mainLen);
      const dg = new THREE.Group();
      dg.add(new THREE.Mesh(droneBodyGeo, this.mats.propMat), new THREE.Mesh(droneLedGeo, this.mats.ledGlowMat));
      const dSide = dIdx % 2 === 1 ? -1 : 1;
      const dy = df.pos.y + 8.5 + (dIdx % 2) * 2.5;
      dg.position.set(df.pos.x + df.right.x * dSide * 9.5, dy, df.pos.z + df.right.z * dSide * 9.5);
      this.trackGroup.add(dg);
      this.animatedWorldNodes.push({ mesh: dg, mode: 'bob', baseY: dy, speed: 2.2, phase: dIdx * 1.7 });
    }
  }

  private buildViaductPillars(spline: ClosedSpline): void {
    const pillarGeo = mergeColoredParts([
      transformedWorldPart(new THREE.CylinderGeometry(1.4, 2.2, 76, 12), '#17285e', 0, -38, 0),
      transformedWorldPart(new THREE.BoxGeometry(6.4, 1.4, 3.0), '#263e85', 0, -1.6, 0),
    ]);
    this.disposableGeos.push(pillarGeo);

    const spots: THREE.Object3D[] = [];
    const stepFrac = 55 / Math.max(100, spline.totalLength);
    for (let f = 0.02; f < 0.98; f += stepFrac) {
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
    inst.castShadow = false;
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
      transformedWorldPart(new THREE.CylinderGeometry(0.14, 0.14, 3.2, 10), '#17285e', 0, 1.6, 0),
      transformedWorldPart(new THREE.BoxGeometry(2.2, 1.25, 0.18), '#0c1742', 0, 2.55, 0),
    ]);
    const chevronGeo = bakeEmissiveColor(new THREE.ConeGeometry(0.45, 0.95, 3).rotateZ(-Math.PI / 2).translate(0, 2.55, 0.14), '#fdd600', 1.65);
    this.disposableGeos.push(postGeo, chevronGeo);

    const transforms: THREE.Matrix4[] = [];
    const dummy = new THREE.Object3D();
    const samples = model.mainSpline.samples;

    for (let i = 0; i < samples.length; i += 10) {
      const s = samples[i];
      if (Math.abs(s.curvature) < 0.008) continue;
      const side = Math.sign(s.curvature);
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
    const chevInst = new THREE.InstancedMesh(chevronGeo, this.mats.ledGlowMat, transforms.length);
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
      transformedWorldPart(new THREE.CylinderGeometry(0.18, 0.24, 6.4, 12), '#162866', 0, 3.2, 0),
      transformedWorldPart(new THREE.BoxGeometry(1.85, 0.26, 0.34), '#274494', -0.75, 6.2, 0, 0, 0, 0.14),
    ]);
    const barGeo = bakeEmissiveColor(new THREE.CapsuleGeometry(0.09, 1.35, 4, 10).rotateZ(Math.PI / 2).translate(-0.75, 6.0, 0), '#00ccff', 1.8);
    this.disposableGeos.push(pylonGeo, barGeo);

    const matrices: THREE.Matrix4[] = [];
    const dummy = new THREE.Object3D();
    for (let i = 0; i < 96; i++) {
      const frac = i / 96;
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
    const bInst = new THREE.InstancedMesh(barGeo, this.mats.ledGlowMat, matrices.length);
    pInst.castShadow = false;
    matrices.forEach((m, idx) => {
      pInst.setMatrixAt(idx, m);
      bInst.setMatrixAt(idx, m);
    });
    pInst.instanceMatrix.needsUpdate = true;
    bInst.instanceMatrix.needsUpdate = true;
    this.trackGroup.add(pInst, bInst);
  }

  /**
   * Builds the Monumental CrossWorlds Golden Travel Ring Start/Finish Gate, Checkered Finish Strip,
   * Grandstand Spectator Arches, and Trackside Holographic Jumbotron Billboards.
   */
  private buildPrismaGate(model: TrackGeometryModel): void {
    const gFrame = model.sampleFrame(0, 'main');
    const gateGroup = new THREE.Group();
    gateGroup.position.set(gFrame.pos.x, gFrame.pos.y, gFrame.pos.z);
    const gZ = new THREE.Vector3(gFrame.tangent.x, gFrame.tangent.y, gFrame.tangent.z).negate();
    const gX = new THREE.Vector3(gFrame.right.x, gFrame.right.y, gFrame.right.z);
    const gY = new THREE.Vector3(gFrame.up.x, gFrame.up.y, gFrame.up.z);
    gateGroup.quaternion.setFromRotationMatrix(new THREE.Matrix4().makeBasis(gX, gY, gZ));

    // Royal Cobalt Side Towers Supporting the Giant Golden Travel Ring
    const towerGeo = mergeColoredParts([
      transformedWorldPart(new THREE.BoxGeometry(2.0, 13, 2.4), '#112275', -11.4, 6.5, 0),
      transformedWorldPart(new THREE.BoxGeometry(2.0, 13, 2.4), '#112275', 11.4, 6.5, 0),
      transformedWorldPart(new THREE.BoxGeometry(1.1, 10, 3.2), '#1d3cb8', -12.6, 5.0, 0, 0, 0, -0.14),
      transformedWorldPart(new THREE.BoxGeometry(1.1, 10, 3.2), '#1d3cb8', 12.6, 5.0, 0, 0, 0, 0.14),
    ]);
    const goldRingGeo = transformedWorldPart(new THREE.TorusGeometry(10.8, 0.78, 20, 52), '#fdd600', 0, 9.6, 0);
    const innerRingGlowGeo = transformedWorldPart(new THREE.TorusGeometry(9.95, 0.14, 12, 48), '#ffffff', 0, 9.6, 0, 0, 0, 0, 1.85);
    const portalGeo = new THREE.CircleGeometry(9.9, 44);
    portalGeo.translate(0, 9.6, 0);
    this.disposableGeos.push(towerGeo, goldRingGeo, innerRingGlowGeo, portalGeo);

    const archMesh = new THREE.Mesh(towerGeo, this.mats.propMat);
    archMesh.castShadow = true;
    const goldRingMesh = new THREE.Mesh(goldRingGeo, this.mats.chromeMat);
    goldRingMesh.castShadow = true;
    gateGroup.add(archMesh, goldRingMesh, new THREE.Mesh(innerRingGlowGeo, this.mats.ledGlowMat), new THREE.Mesh(portalGeo, this.mats.portalMat));

    // Floating Golden-Cyan Crown Crystal & Sky Beacon
    const gateCrysGeo = new THREE.OctahedronGeometry(1.75, 0);
    this.disposableGeos.push(gateCrysGeo);
    this.gateCrystal = new THREE.Mesh(gateCrysGeo, this.mats.odoMat);
    this.gateCrystal.position.set(0, 21.8, 0);
    gateGroup.add(this.gateCrystal);

    const pillarGeo = new THREE.CylinderGeometry(0.65, 1.8, 140, 12, 1, true);
    this.disposableGeos.push(pillarGeo);
    this.gatePillar = new THREE.Mesh(pillarGeo, this.mats.seamMat);
    this.gatePillar.position.set(0, 92, 0);
    gateGroup.add(this.gatePillar);

    // High-contrast Checkered Start/Finish Line Strip
    const checkGeo = new THREE.PlaneGeometry(19.2, 3.2);
    checkGeo.rotateX(-Math.PI / 2);
    const uvAttr = checkGeo.getAttribute('uv');
    for (let i = 0; i < uvAttr.count; i++) {
      uvAttr.setXY(i, uvAttr.getX(i) * 6, uvAttr.getY(i));
    }
    this.disposableGeos.push(checkGeo);
    const lineMesh = new THREE.Mesh(checkGeo, this.mats.checkeredMat);
    lineMesh.position.y = 0.09;
    lineMesh.receiveShadow = true;
    gateGroup.add(lineMesh);

    this.trackGroup.add(gateGroup);

    // Tiered Spectator Grandstands (s = 20 and two scenic sector bleachers)
    const standGeo = mergeColoredParts([
      transformedWorldPart(new THREE.BoxGeometry(3.8, 2.2, 16), '#0d1a52', 0, 1.1, 0),
      transformedWorldPart(new THREE.BoxGeometry(2.8, 3.8, 15.6), '#1733a1', 0.6, 2.8, 0),
      transformedWorldPart(new THREE.BoxGeometry(5.2, 0.45, 16.4), '#1139ff', -0.4, 6.2, 0, 0, 0, -0.14),
      transformedWorldPart(new THREE.CylinderGeometry(0.18, 0.22, 6.2, 8), '#c4d4ed', 1.5, 3.1, -6.5),
      transformedWorldPart(new THREE.CylinderGeometry(0.18, 0.22, 6.2, 8), '#c4d4ed', 1.5, 3.1, 6.5),
    ]);
    const standGlowGeo = bakeEmissiveColor(new THREE.BoxGeometry(0.24, 0.22, 15.8).translate(-1.95, 2.1, 0), '#00ccff', 1.5);
    this.disposableGeos.push(standGeo, standGlowGeo);
    const mainLen = model.mainSpline.totalLength;
    for (const sPos of [20, mainLen * 0.36, mainLen * 0.74]) {
      const standFrame = model.sampleFrame(sPos, 'main');
      for (const side of [-1, 1]) {
        const sg = new THREE.Group();
        sg.add(new THREE.Mesh(standGeo, this.mats.propMat), new THREE.Mesh(standGlowGeo, this.mats.ledGlowMat));
        this.placeOnFrame(sg, standFrame, side * (standFrame.width * 0.5 + 4.4), 0);
        if (side < 0) sg.rotateY(Math.PI);
        this.trackGroup.add(sg);
      }
    }

    // Trackside Course Jumbotron Billboards at s = 48 showing course key art
    const frameGeo = mergeColoredParts([
      transformedWorldPart(new THREE.CylinderGeometry(0.32, 0.42, 6.8, 10), '#112275', 0, 3.4, 0),
      transformedWorldPart(new THREE.BoxGeometry(9.6, 5.6, 0.45), '#081242', 0, 7.6, 0),
    ]);
    const rimGeo = mergeColoredParts([
      transformedWorldPart(new THREE.BoxGeometry(9.8, 0.18, 0.52), '#00ccff', 0, 10.45, 0, 0, 0, 0, 1.7),
      transformedWorldPart(new THREE.BoxGeometry(9.8, 0.18, 0.52), '#fdd600', 0, 4.75, 0, 0, 0, 0, 1.7),
    ]);
    const screenGeo = new THREE.PlaneGeometry(8.8, 4.95);
    this.disposableGeos.push(frameGeo, rimGeo, screenGeo);

    const screenMat = new THREE.MeshBasicMaterial({ color: '#1b389e', toneMapped: false });
    this.billboardMats.push(screenMat);
    billboardLoader.load(WORLD_ART_ASSETS[model.def.id], (tex) => {
      if (!this.billboardMats.includes(screenMat)) {
        tex.dispose();
        return;
      }
      tex.colorSpace = THREE.SRGBColorSpace;
      this.billboardTexs.push(tex);
      screenMat.color.set('#ffffff');
      screenMat.map = tex;
      screenMat.needsUpdate = true;
    });

    const bFrame = model.sampleFrame(48, 'main');
    for (const side of [-1, 1]) {
      const bg = new THREE.Group();
      const scr = new THREE.Mesh(screenGeo, screenMat);
      scr.position.set(0, 7.6, 0.26);
      bg.add(new THREE.Mesh(frameGeo, this.mats.propMat), new THREE.Mesh(rimGeo, this.mats.ledGlowMat), scr);
      this.placeOnFrame(bg, bFrame, side * (bFrame.width * 0.5 + 6.4), 0);
      bg.rotateY(side * -0.32);
      this.trackGroup.add(bg);
    }
  }

  private buildCountdownGantry(model: TrackGeometryModel): void {
    const cFrame = model.sampleFrame(36, 'main');
    const gantryGroup = new THREE.Group();
    this.placeOnFrame(gantryGroup, cFrame, 0, 0);

    const gantryGeo = mergeColoredParts([
      transformedWorldPart(new THREE.CylinderGeometry(0.48, 0.62, 9.6, 14), '#112275', -10.8, 4.8, 0),
      transformedWorldPart(new THREE.CylinderGeometry(0.48, 0.62, 9.6, 14), '#112275', 10.8, 4.8, 0),
      transformedWorldPart(new THREE.BoxGeometry(22.4, 0.92, 1.25), '#1733a1', 0, 9.0, 0),
    ]);
    const trimGeo = bakeEmissiveColor(new THREE.BoxGeometry(21.6, 0.14, 0.14).translate(0, 8.6, 0.68), '#00ccff', 1.7);
    const socketGeo = bakeVertexColor(new THREE.CylinderGeometry(0.76, 0.82, 0.85, 18).rotateX(Math.PI / 2), '#0b1024');
    const redBulbGeo = bakeEmissiveColor(new THREE.SphereGeometry(0.60, 16, 12), '#ff2a4d', 2.2);
    const greenBulbGeo = bakeEmissiveColor(new THREE.SphereGeometry(0.62, 16, 12), '#00ff88', 2.2);
    this.disposableGeos.push(gantryGeo, trimGeo, socketGeo, redBulbGeo, greenBulbGeo);

    const gMesh = new THREE.Mesh(gantryGeo, this.mats.propMat);
    gMesh.castShadow = true;
    gantryGroup.add(gMesh, new THREE.Mesh(trimGeo, this.mats.ledGlowMat));

    for (let i = 0; i < 3; i++) {
      const lx = (i - 1) * 2.55;
      const ly = 7.45;
      const sock = new THREE.Mesh(socketGeo, this.mats.propMat);
      sock.position.set(lx, ly, 0.42);
      gantryGroup.add(sock);

      const red = new THREE.Mesh(redBulbGeo, this.mats.flameMat);
      red.position.set(lx, ly, 0.94);
      red.visible = false;
      gantryGroup.add(red);
      this.countdownRedBulbs.push(red);

      const green = new THREE.Mesh(greenBulbGeo, this.mats.flameMat);
      green.position.set(lx, ly, 0.94);
      green.visible = false;
      gantryGroup.add(green);
      this.countdownGreenBulbs.push(green);
    }
    this.trackGroup.add(gantryGroup);

    const slotGeo = mergeColoredParts([
      transformedWorldPart(new THREE.PlaneGeometry(2.6, 0.24), '#ffffff', 0, 0.11, -1.6, -Math.PI / 2, 0, 0),
      transformedWorldPart(new THREE.PlaneGeometry(0.24, 2.2), '#00ccff', -1.2, 0.11, -0.5, -Math.PI / 2, 0, 0),
      transformedWorldPart(new THREE.PlaneGeometry(0.24, 2.2), '#00ccff', 1.2, 0.11, -0.5, -Math.PI / 2, 0, 0),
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

    // 1. Sleek Rounded Biome Road Arches
    const archParts: THREE.BufferGeometry[] = (() => {
      switch (biome) {
        case 'nusantara':
          return [
            transformedWorldPart(new THREE.CylinderGeometry(1.1, 1.5, 14, 12), '#1d3269', -12.2, 7, 0),
            transformedWorldPart(new THREE.CylinderGeometry(1.1, 1.5, 14, 12), '#1d3269', 12.2, 7, 0),
            transformedWorldPart(new THREE.ConeGeometry(2.6, 5.2, 4), '#fdd600', -12.2, 16.5, 0, 0, Math.PI / 4, 0),
            transformedWorldPart(new THREE.ConeGeometry(2.6, 5.2, 4), '#fdd600', 12.2, 16.5, 0, 0, Math.PI / 4, 0),
            transformedWorldPart(new THREE.TorusGeometry(12.2, 0.55, 10, 28, Math.PI), '#00ccff', 0, 12.0, 0),
          ];
        case 'kaldera':
          return [
            transformedWorldPart(new THREE.CylinderGeometry(1.2, 1.7, 15, 10), '#2b1b26', -11.4, 7.2, 0, 0, 0, -0.16),
            transformedWorldPart(new THREE.CylinderGeometry(1.2, 1.7, 15, 10), '#2b1b26', 11.4, 7.2, 0, 0, 0, 0.16),
            transformedWorldPart(new THREE.TorusGeometry(11.4, 0.52, 10, 26, Math.PI), '#ff5436', 0, 11.6, 0),
          ];
        case 'cavern':
          return [
            transformedWorldPart(new THREE.ConeGeometry(2.6, 16, 8), '#261e48', -11.6, 7.8, 0, 0, 0, -0.14),
            transformedWorldPart(new THREE.ConeGeometry(2.6, 16, 8), '#261e48', 11.6, 7.8, 0, 0, 0, 0.14),
            transformedWorldPart(new THREE.BoxGeometry(21, 1.4, 2.0), '#332b63', 0, 14.8, 0),
            transformedWorldPart(new THREE.OctahedronGeometry(2.0, 0), '#00ccff', 0, 12.8, 0),
            transformedWorldPart(new THREE.ConeGeometry(0.85, 3.6, 7), '#fb2669', -5.4, 12.6, 0, Math.PI, 0, 0),
            transformedWorldPart(new THREE.ConeGeometry(0.80, 3.2, 7), '#00ccff', 5.4, 12.8, 0, Math.PI, 0, 0),
          ];
        case 'reef':
          return [
            transformedWorldPart(new THREE.CylinderGeometry(1.1, 1.6, 15, 14), '#f4ece0', -11.8, 7.5, 0, 0, 0, 0.12),
            transformedWorldPart(new THREE.CylinderGeometry(1.1, 1.6, 15, 14), '#f4ece0', 11.8, 7.5, 0, 0, 0, -0.12),
            transformedWorldPart(new THREE.TorusGeometry(11.8, 0.48, 12, 28, Math.PI), '#fdd600', 0, 12.5, 0),
          ];
        case 'astral':
          return [
            transformedWorldPart(new THREE.CylinderGeometry(0.9, 1.25, 18, 14), '#17286b', -11.6, 9, 0, 0, 0, 0.08),
            transformedWorldPart(new THREE.CylinderGeometry(0.9, 1.25, 18, 14), '#17286b', 11.6, 9, 0, 0, 0, -0.08),
            transformedWorldPart(new THREE.TorusGeometry(6.8, 0.44, 12, 32), '#fdd600', 0, 16.2, 0),
            transformedWorldPart(new THREE.SphereGeometry(1.5, 16, 12), '#ffffff', 0, 16.2, 0),
          ];
        default: // skyline
          return [
            transformedWorldPart(new THREE.CylinderGeometry(1.0, 1.3, 19, 14), '#14245e', -11.8, 9.2, 0, 0, 0, 0.10),
            transformedWorldPart(new THREE.CylinderGeometry(1.0, 1.3, 19, 14), '#14245e', 11.8, 9.2, 0, 0, 0, -0.10),
            transformedWorldPart(new THREE.BoxGeometry(22.4, 1.0, 1.6), '#244099', 0, 17.5, 0),
            transformedWorldPart(new THREE.BoxGeometry(18.0, 0.28, 0.36), '#00ccff', 0, 16.8, 0.9),
            transformedWorldPart(new THREE.TorusGeometry(2.2, 0.25, 10, 24), '#fdd600', 0, 19.8, 0),
          ];
      }
    })();
    const archGeo = mergeColoredParts(archParts);
    this.disposableGeos.push(archGeo);

    for (const frac of [0.08, 0.16, 0.24, 0.32, 0.40, 0.48, 0.56, 0.64, 0.72, 0.80, 0.88, 0.95]) {
      const f = model.mainSpline.sampleAtDistance(frac * model.mainSpline.totalLength);
      const m = new THREE.Mesh(archGeo, this.mats.propMat);
      m.castShadow = true;
      this.placeOnFrame(m, f, 0, 0);
      this.trackGroup.add(m);
    }

    // 2. Centerpieces & Dynamic Animated Landmarks
    if (biome === 'kaldera' || biome === 'cavern' || biome === 'reef') {
      const cx = biome === 'cavern' ? 240 : -220;
      const cz = biome === 'cavern' ? -45 : -30;
      const lakeRad = biome === 'reef' ? 860 : 460;
      const lakeGeo = new THREE.CircleGeometry(lakeRad, 44);
      lakeGeo.rotateX(-Math.PI / 2);
      this.disposableGeos.push(lakeGeo);
      const lakeMesh = new THREE.Mesh(lakeGeo, this.mats.waterMat);
      lakeMesh.position.set(cx, biome === 'cavern' ? -13.5 : biome === 'reef' ? -2.2 : -2.0, cz);
      this.trackGroup.add(lakeMesh);

      const islandParts =
        biome === 'cavern'
          ? [
              transformedWorldPart(new THREE.CylinderGeometry(16, 24, 8, 14), '#261f3a', 0, 0, 0),
              transformedWorldPart(new THREE.ConeGeometry(8.5, 32, 7), '#00ccff', 0, 19, 0),
              transformedWorldPart(new THREE.ConeGeometry(5.2, 22, 7), '#fb2669', 9.0, 12.4, 4.4, 0, 0, -0.22),
            ]
          : biome === 'reef'
            ? [
                transformedWorldPart(new THREE.CylinderGeometry(18, 26, 7, 18), '#f0e2ca', 0, 0, 0),
                transformedWorldPart(new THREE.CylinderGeometry(4.5, 6.2, 28, 16), '#fdd600', 0, 16, 0),
                transformedWorldPart(new THREE.SphereGeometry(4.5, 16, 12), '#00ccff', 0, 34, 0),
              ]
            : [
                transformedWorldPart(new THREE.CylinderGeometry(18, 26, 8, 14), '#2b2433', 0, 0, 0),
                transformedWorldPart(new THREE.OctahedronGeometry(9.0, 0), '#ff6a33', 0, 19, 0),
              ];
      const islandGeo = mergeColoredParts(islandParts);
      this.disposableGeos.push(islandGeo);
      const island = new THREE.Mesh(islandGeo, this.mats.propMat);
      island.position.set(cx, 0, cz);
      this.trackGroup.add(island);
      if (biome === 'reef') {
        const beaconGeo = bakeEmissiveColor(new THREE.SphereGeometry(4.5, 16, 12), '#fff8e0', 1.85);
        const beamGeo = mergeColoredParts([
          transformedWorldPart(new THREE.ConeGeometry(7.2, 48, 14, 1, true), '#fff8e0', 24, 0, 0, 0, 0, Math.PI / 2),
          transformedWorldPart(new THREE.ConeGeometry(7.2, 48, 14, 1, true), '#00ccff', -24, 0, 0, 0, 0, -Math.PI / 2),
        ]);
        this.disposableGeos.push(beaconGeo, beamGeo);
        const beaconGroup = new THREE.Group();
        beaconGroup.position.set(cx, 36, cz);
        beaconGroup.add(new THREE.Mesh(beaconGeo, this.mats.ledGlowMat));
        beaconGroup.add(new THREE.Mesh(beamGeo, this.mats.shieldMat));
        this.trackGroup.add(beaconGroup);
        this.animatedWorldNodes.push({ mesh: beaconGroup, mode: 'spinY', baseY: 36, speed: 1.4, phase: 0 });
      } else {
        this.animatedWorldNodes.push({ mesh: island, mode: 'spinY', baseY: 0, speed: 0.35, phase: 0 });
        if (biome === 'kaldera') {
          const magmaShardGeo = bakeEmissiveColor(new THREE.OctahedronGeometry(4.2, 0), '#ff5436', 1.8);
          this.disposableGeos.push(magmaShardGeo);
          for (let k = 0; k < 4; k++) {
            const ang = (k / 4) * Math.PI * 2;
            const ms = new THREE.Mesh(magmaShardGeo, this.mats.ledGlowMat);
            const sy = 20 + (k % 2) * 6;
            ms.position.set(cx + Math.cos(ang) * 26, sy, cz + Math.sin(ang) * 26);
            this.trackGroup.add(ms);
            this.animatedWorldNodes.push({ mesh: ms, mode: 'bob', baseY: sy, speed: 1.9, phase: k * 1.4 });
          }
        }
      }
    } else if (biome === 'nusantara') {
      // Glowing Nusantara Sky-Lanterns along valley
      const lanternGeo = mergeColoredParts([
        transformedWorldPart(new THREE.CylinderGeometry(1.4, 1.0, 2.4, 12), '#fe8d00', 0, 0, 0, 0, 0, 0, 1.5),
        transformedWorldPart(new THREE.SphereGeometry(0.85, 12, 10), '#fff6d1', 0, -0.4, 0, 0, 0, 0, 1.8),
      ]);
      this.disposableGeos.push(lanternGeo);
      for (let i = 0; i < 42; i++) {
        const f = model.mainSpline.sampleAtDistance((i / 42) * model.mainSpline.totalLength);
        const side = i % 2 === 0 ? 1 : -1;
        const m = new THREE.Mesh(lanternGeo, this.mats.flameMat);
        const ly = f.pos.y + 12 + (i % 4) * 3.5;
        m.position.set(f.pos.x + f.right.x * side * 24, ly, f.pos.z + f.right.z * side * 24);
        this.trackGroup.add(m);
        this.animatedWorldNodes.push({ mesh: m, mode: 'bob', baseY: ly, speed: 1.4, phase: i * 0.9 });
      }
    } else if (biome === 'skyline') {
      const skyRingGeo = bakeEmissiveColor(new THREE.TorusGeometry(28, 0.65, 12, 36), '#00ccff', 1.6);
      this.disposableGeos.push(skyRingGeo);
      for (const [idx, frac] of [0.12, 0.34, 0.56, 0.78, 0.92].entries()) {
        const f = model.mainSpline.sampleAtDistance(frac * model.mainSpline.totalLength);
        const ring = new THREE.Mesh(skyRingGeo, this.mats.ledGlowMat);
        this.placeOnFrame(ring, f, 0, 5.5);
        this.trackGroup.add(ring);
        this.animatedWorldNodes.push({ mesh: ring, mode: 'spinY', baseY: ring.position.y, speed: 0.9, phase: idx });
      }
    } else if (biome === 'astral') {
      // Celestial Ringed Exoplanet + 3-Axis Golden Armillary Spheres
      const planetGeo = mergeColoredParts([
        transformedWorldPart(new THREE.SphereGeometry(24, 24, 18), '#262e7a', 0, 0, 0),
        transformedWorldPart(new THREE.TorusGeometry(40, 2.2, 12, 42), '#fdd600', 0, 0, 0, Math.PI * 0.42, 0.25, 0),
      ]);
      this.disposableGeos.push(planetGeo);
      const planet = new THREE.Mesh(planetGeo, this.mats.propMat);
      planet.position.set(320, 145, -110);
      this.trackGroup.add(planet);
      this.animatedWorldNodes.push({ mesh: planet, mode: 'spinY', baseY: 145, speed: 0.22, phase: 0 });

      const armillaryRadii = [64, 84, 104];
      for (let i = 0; i < armillaryRadii.length; i++) {
        const ringGeo = new THREE.TorusGeometry(armillaryRadii[i], 1.25, 12, 44);
        this.disposableGeos.push(ringGeo);
        const ring = new THREE.Mesh(ringGeo, i === 1 ? this.mats.chromeMat : this.mats.seamMat);
        const ry = 145;
        ring.position.set(320, ry, -110);
        ring.rotation.set(0.35 + i * 0.42, i * 0.6, 0.25);
        this.trackGroup.add(ring);
        this.animatedWorldNodes.push({ mesh: ring, mode: 'spinXYZ', baseY: ry, speed: 0.28 + i * 0.14, phase: i * 1.1 });
      }
    }

    // 3. Smooth Stylized Trackside Architecture & Landmarks
    const propParts: THREE.BufferGeometry[] = (() => {
      switch (biome) {
        case 'nusantara':
          return [
            transformedWorldPart(new THREE.CylinderGeometry(4.2, 4.8, 4.2, 12), '#1f3b6e', 0, 2.1, 0),
            transformedWorldPart(new THREE.CylinderGeometry(3.2, 3.6, 6.0, 12), '#2b589c', 0, 7.0, 0),
            transformedWorldPart(new THREE.ConeGeometry(4.8, 5.2, 8), '#fdd600', 0, 12.6, 0),
          ];
        case 'kaldera':
          return [
            transformedWorldPart(new THREE.ConeGeometry(4.4, 17, 10), '#352638', 0, 8.5, 0),
            transformedWorldPart(new THREE.OctahedronGeometry(2.6, 0), '#ff6a33', 0, 19.2, 0),
          ];
        case 'cavern':
          return [
            transformedWorldPart(new THREE.ConeGeometry(3.6, 19, 8), '#432d75', 0, 9.5, 0),
            transformedWorldPart(new THREE.ConeGeometry(2.2, 13, 8), '#00ccff', 2.8, 6.5, 1.8, 0, 0, -0.28),
            transformedWorldPart(new THREE.ConeGeometry(1.9, 10, 8), '#fb2669', -2.4, 5.0, -1.6, 0, 0, 0.30),
          ];
        case 'reef':
          return [
            transformedWorldPart(new THREE.CylinderGeometry(1.6, 3.2, 6, 16), '#f0e2ca', 0, 3.0, 0),
            transformedWorldPart(new THREE.CylinderGeometry(1.8, 2.6, 12, 16), '#fe8d00', 0, 10.5, 0),
            transformedWorldPart(new THREE.SphereGeometry(2.0, 14, 10), '#00ccff', 0, 17.5, 0),
          ];
        case 'astral':
          return [
            transformedWorldPart(new THREE.CylinderGeometry(4.0, 4.8, 8.5, 20), '#1b285c', 0, 4.25, 0),
            transformedWorldPart(new THREE.SphereGeometry(4.1, 20, 12, 0, Math.PI * 2, 0, Math.PI * 0.5), '#d4e2fa', 0, 8.5, 0),
            transformedWorldPart(new THREE.CylinderGeometry(0.60, 0.80, 7.5, 14), '#fdd600', 1.8, 11.8, 0, 0, 0, -0.65),
          ];
        default: // skyline
          return [
            transformedWorldPart(new THREE.CylinderGeometry(3.6, 4.2, 24, 16), '#112275', 0, 12, 0),
            transformedWorldPart(new THREE.BoxGeometry(0.45, 22, 6.2), '#00ccff', 0, 12, 0),
            transformedWorldPart(new THREE.BoxGeometry(6.2, 22, 0.45), '#00ccff', 0, 12, 0),
            transformedWorldPart(new THREE.ConeGeometry(3.4, 9.5, 16), '#fdd600', 0, 28.5, 0),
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
    for (let i = 0; i < 160; i++) {
      const frac = i / 160;
      const sample = model.mainSpline.sampleAtDistance(frac * model.mainSpline.totalLength);
      const side = i % 2 === 0 ? 1 : -1;
      const dist = sample.width * 0.5 + 26 + (i % 4) * 16;
      let px = sample.pos.x + sample.right.x * side * dist;
      let pz = sample.pos.z + sample.right.z * side * dist;
      if (!isClearOfTracks(px, pz, 14)) {
        px = sample.pos.x - sample.right.x * side * dist;
        pz = sample.pos.z - sample.right.z * side * dist;
        if (!isClearOfTracks(px, pz, 14)) continue;
      }
      const baseY = biome === 'skyline' ? sample.pos.y - 16 : Math.max(-14.5, sample.pos.y - 4.0);
      dummy.position.set(px, baseY, pz);
      dummy.rotation.y = i * 1.13;
      const scale = 0.9 + (i % 4) * 0.38;
      dummy.scale.set(scale, scale * (1 + (i % 2) * 0.35), scale);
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

    // 4. Secondary Biome Trees / Crystals / Sky Buoys (Smooth Spheres/Cones!)
    const secParts: THREE.BufferGeometry[] = (() => {
      switch (biome) {
        case 'nusantara':
          return [
            transformedWorldPart(new THREE.CylinderGeometry(0.45, 0.78, 5.2, 10), '#6b4c35', 0, 2.6, 0),
            transformedWorldPart(new THREE.ConeGeometry(3.4, 3.6, 10), '#1f8a48', 0, 6.2, 0),
            transformedWorldPart(new THREE.ConeGeometry(2.7, 3.2, 10), '#32b85c', 0, 8.2, 0),
            transformedWorldPart(new THREE.ConeGeometry(1.9, 2.8, 10), '#5ce07d', 0, 9.9, 0),
          ];
        case 'kaldera':
          return [
            transformedWorldPart(new THREE.CylinderGeometry(1.4, 1.9, 10, 12), '#262336', 0, 5, 0),
            transformedWorldPart(new THREE.CylinderGeometry(1.1, 1.4, 14, 12), '#36324d', 2.2, 7, 1.4),
          ];
        case 'cavern':
          return [
            transformedWorldPart(new THREE.CylinderGeometry(0.55, 0.8, 4.8, 10), '#2b243f', 0, 2.4, 0),
            transformedWorldPart(new THREE.ConeGeometry(2.8, 2.4, 12), '#00ccff', 0, 5.4, 0),
          ];
        case 'reef':
          return [
            transformedWorldPart(new THREE.CylinderGeometry(2.2, 3.0, 2.2, 14), '#dfcdb2', 0, 1.1, 0),
            transformedWorldPart(new THREE.SphereGeometry(1.5, 14, 10), '#fdd600', 0, 3.2, 0),
          ];
        case 'astral':
          return [
            transformedWorldPart(new THREE.SphereGeometry(2.2, 16, 12), '#263370', 0, 0, 0),
            transformedWorldPart(new THREE.TorusGeometry(3.8, 0.28, 10, 26), '#fdd600', 0, 0, 0, Math.PI / 2, 0, 0),
          ];
        default: // skyline
          return [
            transformedWorldPart(new THREE.ConeGeometry(5.6, 8.5, 14), '#17296b', 0, -4.2, 0, Math.PI, 0, 0),
            transformedWorldPart(new THREE.CylinderGeometry(5.6, 5.6, 0.9, 18), '#dce6f7', 0, 0.45, 0),
            transformedWorldPart(new THREE.SphereGeometry(1.6, 14, 10), '#00ccff', 0, 3.2, 0),
          ];
      }
    })();
    const secondaryGeo = mergeColoredParts(secParts);
    this.disposableGeos.push(secondaryGeo);

    const secMatrices: THREE.Matrix4[] = [];
    for (let i = 0; i < 240; i++) {
      const frac = (i + 0.35) / 240;
      const sample = model.mainSpline.sampleAtDistance(frac * model.mainSpline.totalLength);
      const side = i % 2 === 0 ? -1 : 1;
      const dist = sample.width * 0.5 + 17 + (i % 5) * 9;
      let px = sample.pos.x + sample.right.x * side * dist;
      let pz = sample.pos.z + sample.right.z * side * dist;
      if (!isClearOfTracks(px, pz, 10)) {
        px = sample.pos.x - sample.right.x * side * dist;
        pz = sample.pos.z - sample.right.z * side * dist;
        if (!isClearOfTracks(px, pz, 10)) continue;
      }
      const posY =
        biome === 'skyline' || biome === 'astral'
          ? sample.pos.y + 4 + ((i % 3) - 1) * 5
          : Math.max(-14.5, sample.pos.y - 2.6);
      dummy.position.set(px, posY, pz);
      dummy.rotation.y = i * 2.17;
      dummy.scale.setScalar(0.88 + (i % 3) * 0.28);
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

  spawnShockwaveVfx(x: number, y: number, z: number, colorHex = '#fb2669'): void {
    const geo = bakeEmissiveColor(new THREE.TorusGeometry(1.0, 0.22, 10, 26), colorHex, 1.8);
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
    colorHex = '#00e5a3',
  ): void {
    _vStart.set(x1, y1 + 0.7, z1);
    _vEnd.set(x2, y2 + 0.7, z2);
    _vDelta.subVectors(_vEnd, _vStart);
    const dist = Math.max(0.5, _vDelta.length());

    const geo = bakeEmissiveColor(new THREE.CylinderGeometry(0.18, 0.18, dist, 10), colorHex, 1.7);
    const mesh = new THREE.Mesh(geo, this.mats.fxMat);
    mesh.position.copy(_vStart).addScaledVector(_vDelta, 0.5);
    mesh.quaternion.setFromUnitVectors(_vUp, _vDelta.normalize());
    this.scene.add(mesh);
    this.transientVfx.push({ kind: 'grapple', mesh, age: 0, duration: 0.45 });
  }

  spawnLightningVfx(x: number, y: number, z: number, colorHex = '#fdd600'): void {
    const geo = mergeColoredParts([
      transformedWorldPart(new THREE.BoxGeometry(0.45, 11, 0.45), colorHex, 0.5, 20.5, 0, 0, 0, 0.22, 1.9),
      transformedWorldPart(new THREE.BoxGeometry(0.52, 11, 0.52), '#ffffff', -0.45, 12.0, 0, 0, 0, -0.25, 2.2),
      transformedWorldPart(new THREE.BoxGeometry(0.60, 10, 0.60), colorHex, 0.2, 4.8, 0, 0, 0, 0.18, 1.9),
      transformedWorldPart(new THREE.TorusGeometry(2.6, 0.22, 8, 20), colorHex, 0, 0.35, 0, Math.PI / 2, 0, 0, 1.8),
    ]);
    const mesh = new THREE.Mesh(geo, this.mats.flameMat);
    mesh.position.set(x, y, z);
    this.scene.add(mesh);
    this.transientVfx.push({ kind: 'lightning', mesh, age: 0, duration: 0.44 });
  }

  spawnPrismBurstVfx(x: number, y: number, z: number, colorHex = '#00ccff'): void {
    const geo = mergeColoredParts([
      transformedWorldPart(new THREE.SphereGeometry(1.2, 14, 10), '#ffffff', 0, 0.9, 0, 0, 0, 0, 2.0),
      transformedWorldPart(new THREE.TorusGeometry(2.0, 0.24, 10, 24), colorHex, 0, 0.7, 0, Math.PI / 2, 0, 0, 1.8),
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
    colorHex = '#00ccff',
  ): void {
    const geo = bakeEmissiveColor(new THREE.TorusGeometry(1.6, 0.14, 10, 26), colorHex, 1.8);
    const mesh = new THREE.Mesh(geo, this.mats.fxMat);
    mesh.position.set(x, y + 0.85, z);
    _vDelta.set(fwdX, fwdY, fwdZ).normalize();
    mesh.quaternion.setFromUnitVectors(_vFwdRef, _vDelta);
    this.scene.add(mesh);
    this.transientVfx.push({ kind: 'sonic_ring', mesh, age: 0, duration: 0.42 });
  }

  spawnLandingRingVfx(x: number, y: number, z: number, colorHex = '#8cf4ff'): void {
    const geo = bakeEmissiveColor(new THREE.TorusGeometry(1.3, 0.16, 8, 24), colorHex, 1.8);
    geo.rotateX(Math.PI / 2);
    const mesh = new THREE.Mesh(geo, this.mats.fxMat);
    mesh.position.set(x, y + 0.25, z);
    this.scene.add(mesh);
    this.transientVfx.push({ kind: 'sonic_ring', mesh, age: 0, duration: 0.36 });
  }

  spawnVictoryFireworks(x: number, y: number, z: number): void {
    const palette = ['#fdd600', '#00ccff', '#5aff7e', '#fb2669', '#ffffff'];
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
        transformedWorldPart(new THREE.CylinderGeometry(0.55, 0.72, 10.5, 12), '#112275', -9.2, 5.25, 0),
        transformedWorldPart(new THREE.CylinderGeometry(0.55, 0.72, 10.5, 12), '#112275', 9.2, 5.25, 0),
        transformedWorldPart(new THREE.TorusGeometry(7.6, 0.52, 16, 36), '#fdd600', 0, 6.2, 0),
      ]);
      const coreGeo = bakeEmissiveColor(new THREE.OctahedronGeometry(1.35, 0), '#00ccff', 1.85);
      this.disposableGeos.push(gateGeo, coreGeo);
      grp.add(new THREE.Mesh(gateGeo, this.mats.chromeMat));
      this.gateDashCore = new THREE.Mesh(coreGeo, this.mats.ledGlowMat);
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
    let tStar = targetDim === 'base' ? 0.12 : targetDim === 'glasir' || targetDim === 'fatamorgana' ? 0.24 : 0.88;

    if (isShowroomStage) {
      if (targetDim === 'base') {
        _tSky.set('#0b2478');
        _tTop.set('#020320');
        _tGround.set('#071238');
        tStar = 0.56;
      } else {
        _tSky.lerp(_blendTmp.set('#081548'), 0.48);
        _tTop.lerp(_blendTmp.set('#020320'), 0.45);
        _tGround.lerp(_blendTmp.set('#0b1b52'), 0.5);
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
      _tRoad.multiplyScalar(0.8);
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
    this.skyDome.position.copy(cameraPos);

    this.mats.skyMat.uniforms.uHorizon.value.copy(this.currSky);
    this.mats.skyMat.uniforms.uTop.value.copy(this.currSkyTop);
    this.mats.skyMat.uniforms.uSunColor.value.copy(this.currLight);
    this.mats.skyMat.uniforms.uStarIntensity.value = this.currStar;
    this.mats.skyMat.uniforms.uTime.value = timeSec;

    this.hemiLight.color.copy(this.currSky);
    this.hemiLight.groundColor.copy(this.currGround);
    this.hemiLight.intensity = isShowroomStage ? 0.78 : 1.18;
    this.sunLight.intensity = isShowroomStage ? 1.65 : 1.98;
    this.mats.groundMat.color.copy(this.currGround);
    // Tint procedural asphalt smoothly around satin charcoal slate so lane lines & kerbs pop
    this.mats.roadMat.color.set('#ffffff').lerp(this.currRoad, 0.48);

    this.rimUniforms.uRimColor.value.copy(this.currLight);
    this.rimUniforms.uAccentColor.value.copy(this.currAccent);
    this.rimUniforms.uRimStrength.value = targetDim === 'base' ? 0.36 : 0.56;
    this.rimUniforms.uTime.value = timeSec;
    this.backLight.color.copy(this.currAccent);

    this.mats.portalMat.uniforms.uTime.value = timeSec;
    this.mats.portalMat.uniforms.uAccent.value.copy(this.currAccent);
    this.mats.portalMat.uniforms.uLight.value.copy(this.currLight);

    this.mats.shieldBubbleMat.uniforms.uTime.value = timeSec;
    this.mats.mirrorBubbleMat.uniforms.uTime.value = timeSec;

    const pulse = isPeakBiasLap3 ? 1.25 + 0.3 * Math.sin(timeSec * 6) : 1.35;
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
      this.gateCrystal.position.y = 21.8 + Math.sin(timeSec * 2.4) * 0.4;
    }
    if (this.gateDashCore && this.gateDashGroup?.visible) {
      this.gateDashCore.rotation.y = -timeSec * 2.8;
      this.gateDashCore.position.y = 7.2 + Math.sin(timeSec * 3.8) * 0.45;
    }

    this.cloudGroup.rotation.y += dt * 0.008;
    for (let i = 0; i < this.showroomHalos.length; i++) {
      this.showroomHalos[i].rotation.z += dt * 0.25;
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
      } else if (node.mode === 'cheer') {
        node.mesh.position.y = node.baseY + Math.abs(Math.sin(timeSec * node.speed + node.phase)) * 0.28;
      } else if (node.mode === 'wave') {
        node.mesh.rotation.z = Math.sin(timeSec * node.speed + node.phase) * 0.42;
      } else if (node.mode === 'orbit') {
        const ang = timeSec * node.speed + node.phase;
        node.mesh.position.set(
          Math.cos(ang) * 420,
          node.baseY + Math.sin(timeSec * 0.8 + node.phase) * 5.5,
          Math.sin(ang) * 420,
        );
        node.mesh.rotation.y = -ang;
      }
    }
    this.vfx.update(dt);
  }

  private buildProjectileVisual(p: ActiveProjectile): THREE.Group {
    const grp = new THREE.Group();
    const glbItem = modelLibrary.cloneModel('items', p.kind, { enableAnimation: false });
    if (glbItem) {
      if (p.isGiant) glbItem.root.scale.setScalar(1.85);
      grp.add(glbItem.root);
      return grp;
    }
    if (p.kind === 'pelacak') {
      const s = p.isGiant ? 1.85 : 1.0;
      const body = mergeColoredParts([
        transformedWorldPart(new THREE.ConeGeometry(0.46 * s, 1.32 * s, 14), '#ff3b30', 0, 0, -0.5 * s, -Math.PI / 2, 0, 0),
        transformedWorldPart(new THREE.CylinderGeometry(0.42 * s, 0.42 * s, 0.88 * s, 14), '#1733a1', 0, 0, 0.45 * s, Math.PI / 2, 0, 0),
        transformedWorldPart(new THREE.BoxGeometry(1.36 * s, 0.1 * s, 0.42 * s), '#fdd600', 0, 0, 0.65 * s),
        transformedWorldPart(new THREE.BoxGeometry(0.1 * s, 1.36 * s, 0.42 * s), '#fdd600', 0, 0, 0.65 * s),
      ]);
      grp.add(new THREE.Mesh(body, this.mats.kartPaintMat));
    } else if (p.kind === 'peluru_pantul') {
      const orb = bakeVertexColor(new THREE.SphereGeometry(0.62, 16, 12), '#00ccff');
      const ring = bakeEmissiveColor(new THREE.TorusGeometry(0.86, 0.08, 8, 22), '#ffffff', 1.8);
      ring.rotateX(Math.PI * 0.32);
      grp.add(new THREE.Mesh(orb, this.mats.kartPaintMat));
      grp.add(new THREE.Mesh(ring, this.mats.flameMat));
    } else if (p.kind === 'ranjau') {
      const mine = mergeColoredParts([
        transformedWorldPart(new THREE.CylinderGeometry(1.0, 1.2, 0.42, 16), '#17224d', 0, 0.21, 0),
        transformedWorldPart(new THREE.SphereGeometry(0.55, 14, 10), '#fe8d00', 0, 0.55, 0),
      ]);
      grp.add(new THREE.Mesh(mine, this.mats.kartPaintMat));
    } else {
      const ring = bakeEmissiveColor(new THREE.TorusGeometry(p.radius * 0.72, 0.22, 10, 24), '#fb2669', 1.8);
      ring.rotateX(Math.PI / 2);
      const core = bakeEmissiveColor(new THREE.SphereGeometry(0.95, 16, 12), '#00ccff', 1.7);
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
        node.glbSlot.rotation.y = timeSec * 1.6 + i;
        node.glbSlot.rotation.x = Math.sin(timeSec * 1.4 + i) * 0.22;
        node.innerCore.rotation.y = -timeSec * 2.8 - i;
      }
    }

    for (let i = 0; i < this.fragmenNodes.length; i++) {
      const node = this.fragmenNodes[i];
      const active = fragmenPickups[i]?.active ?? false;
      node.group.visible = active;
      if (active) {
        node.group.rotation.y = timeSec * 2.6 + i * 0.5;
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
        safeDisposeObject(grp);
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
