import * as THREE from 'three';
import { mergeGeometries } from 'three/examples/jsm/utils/BufferGeometryUtils.js';
import { CHARACTERS, DEFAULT_VEHICLE_RIG, resolveRigColors } from '../data/characters';
import {
  DEFAULT_CC0_CHARACTER_MODELS,
  DEFAULT_CC0_KART_MODELS,
  DEFAULT_CC0_TIRE_MODELS,
} from '../data/cc0Defaults';
import { DEFAULT_VEHICLE_ID, VEHICLES } from '../data/vehicles';
import { ModelAssetLibrary } from './modelLoader';
import type { CharacterId, RacerState, VehicleId, VehicleRig, WheelPartId, WingPartId } from './types';

export type ShowroomAction = 'idle' | 'drift' | 'boost' | 'glider' | 'trick' | 'ability';

export interface SharedSceneMaterials {
  skyMat: THREE.ShaderMaterial;
  roadMat: THREE.MeshStandardMaterial;
  groundMat: THREE.MeshStandardMaterial;
  seamMat: THREE.MeshBasicMaterial;
  portalMat: THREE.ShaderMaterial;
  canopyMat: THREE.MeshPhysicalMaterial;
  propMat: THREE.MeshStandardMaterial;
  kartMat: THREE.MeshStandardMaterial;
  kartPaintMat: THREE.MeshPhysicalMaterial;
  chromeMat: THREE.MeshStandardMaterial;
  carbonMat: THREE.MeshStandardMaterial;
  fabricMat: THREE.MeshStandardMaterial;
  rubberMat: THREE.MeshStandardMaterial;
  ledGlowMat: THREE.MeshBasicMaterial;
  visorMat: THREE.MeshPhysicalMaterial;
  checkeredMat: THREE.MeshStandardMaterial;
  boostPadMat: THREE.ShaderMaterial;
  hazardMat: THREE.ShaderMaterial;
  shadowMat: THREE.MeshBasicMaterial;
  underglowMat: THREE.MeshBasicMaterial;
  fxMat: THREE.MeshBasicMaterial;
  shieldMat: THREE.MeshBasicMaterial;
  shieldBubbleMat: THREE.ShaderMaterial;
  mirrorBubbleMat: THREE.ShaderMaterial;
  odoMat: THREE.MeshStandardMaterial;
  warpTunnelMat: THREE.ShaderMaterial;
  waterMat: THREE.ShaderMaterial;
  particleMat: THREE.ShaderMaterial;
  flameMat: THREE.MeshBasicMaterial;
  trailMat: THREE.MeshBasicMaterial;
}

/**
 * Computes normals BEFORE converting to non-indexed so curved meshes keep silky-smooth vertex shading,
 * strips UVs to guarantee attribute parity inside mergeGeometries, and writes linear vertex colors.
 */
export function bakeVertexColor(
  geo: THREE.BufferGeometry,
  hexColor: string | number,
  intensity = 1.0,
): THREE.BufferGeometry {
  if (!geo.getAttribute('normal')) {
    geo.computeVertexNormals();
  }
  const nonIdx = geo.index ? geo.toNonIndexed() : geo.clone();
  const pos = nonIdx.getAttribute('position');
  if (!nonIdx.getAttribute('uv')) {
    nonIdx.setAttribute('uv', new THREE.BufferAttribute(new Float32Array(pos.count * 2), 2));
  }
  const colors = new Float32Array(pos.count * 3);
  const col = new THREE.Color(hexColor).multiplyScalar(intensity);
  for (let i = 0; i < pos.count; i++) {
    colors[i * 3] = col.r;
    colors[i * 3 + 1] = col.g;
    colors[i * 3 + 2] = col.b;
  }
  nonIdx.setAttribute('color', new THREE.BufferAttribute(colors, 3));
  return nonIdx;
}

export function bakeEmissiveColor(
  geo: THREE.BufferGeometry,
  hexColor: string | number,
  intensity = 1.65,
): THREE.BufferGeometry {
  return bakeVertexColor(geo, hexColor, intensity);
}

/**
 * Merges colored non-indexed geometries while strictly preserving smooth normals already baked on parts.
 */
export function mergeColoredParts(parts: THREE.BufferGeometry[]): THREE.BufferGeometry {
  if (parts.length === 0) {
    return bakeVertexColor(new THREE.BoxGeometry(0.01, 0.01, 0.01), '#ffffff');
  }
  const merged = mergeGeometries(parts, false);
  for (const p of parts) p.dispose();
  if (!merged) {
    return bakeVertexColor(new THREE.BoxGeometry(0.01, 0.01, 0.01), '#ffffff');
  }
  if (!merged.getAttribute('normal')) {
    merged.computeVertexNormals();
  }
  return merged;
}

function transformed(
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

type BucketKind = 'paint' | 'chrome' | 'carbon' | 'fabric' | 'rubber' | 'led' | 'visor';

interface MeshBuckets {
  paint: THREE.BufferGeometry[];
  chrome: THREE.BufferGeometry[];
  carbon: THREE.BufferGeometry[];
  fabric: THREE.BufferGeometry[];
  rubber: THREE.BufferGeometry[];
  led: THREE.BufferGeometry[];
  visor: THREE.BufferGeometry[];
}

function createBuckets(): MeshBuckets {
  return { paint: [], chrome: [], carbon: [], fabric: [], rubber: [], led: [], visor: [] };
}

function pushPart(
  buckets: MeshBuckets,
  kind: BucketKind,
  geo: THREE.BufferGeometry,
  color: string | number,
  x = 0,
  y = 0,
  z = 0,
  rx = 0,
  ry = 0,
  rz = 0,
  intensity?: number,
): void {
  const mult = intensity ?? (kind === 'led' ? 1.7 : 1.0);
  buckets[kind].push(transformed(geo, color, x, y, z, rx, ry, rz, mult));
}

function mergeBucketsToGroup(
  buckets: MeshBuckets,
  group: THREE.Group,
  mats: SharedSceneMaterials,
  isGhost: boolean,
  ownedGeos: THREE.BufferGeometry[],
): void {
  const entries: [BucketKind, THREE.Material][] = [
    ['paint', isGhost ? mats.fxMat : mats.kartPaintMat],
    ['chrome', isGhost ? mats.fxMat : mats.chromeMat],
    ['carbon', isGhost ? mats.fxMat : mats.carbonMat],
    ['fabric', isGhost ? mats.fxMat : mats.fabricMat],
    ['rubber', isGhost ? mats.fxMat : mats.rubberMat],
    ['led', isGhost ? mats.fxMat : mats.ledGlowMat],
    ['visor', isGhost ? mats.fxMat : mats.visorMat],
  ];
  for (const [kind, mat] of entries) {
    const arr = buckets[kind];
    if (arr.length === 0) continue;
    const merged = mergeColoredParts(arr);
    ownedGeos.push(merged);
    const mesh = new THREE.Mesh(merged, mat);
    mesh.castShadow = !isGhost && kind !== 'led';
    mesh.receiveShadow = !isGhost && kind !== 'led';
    group.add(mesh);
  }
}

function makeExtrudedGeo(
  shape: THREE.Shape,
  depth: number,
  bevelThickness = 0.06,
  bevelSize = 0.05,
  bevelSegments = 3,
): THREE.ExtrudeGeometry {
  const geo = new THREE.ExtrudeGeometry(shape, {
    depth,
    steps: 1,
    bevelEnabled: true,
    bevelThickness,
    bevelSize,
    bevelSegments,
    curveSegments: 14,
  });
  geo.center();
  geo.computeVertexNormals();
  return geo;
}

/**
 * Sculpts the swept side-profile racing monocoque tub (extruded along X, then centered).
 */
function buildMonocoqueGeo(): THREE.BufferGeometry {
  const shape = new THREE.Shape();
  // Local X maps to car Z after Y-rotation by Math.PI/2, or draw directly in (Z, Y) and rotateY(-Math.PI/2)
  // Using coordinates where x = forward (-1.58 is nose, +1.22 is tail) so rotateY(Math.PI/2) aligns +X -> -Z!
  shape.moveTo(-1.38, -0.22);
  shape.quadraticCurveTo(-1.58, -0.02, -1.24, 0.14);
  shape.lineTo(-0.36, 0.30);
  shape.lineTo(-0.20, 0.16);
  shape.lineTo(0.42, 0.16);
  shape.lineTo(0.56, 0.42);
  shape.quadraticCurveTo(0.94, 0.44, 1.18, 0.22);
  shape.lineTo(1.18, -0.18);
  shape.lineTo(-1.38, -0.22);

  const g = makeExtrudedGeo(shape, 0.92, 0.08, 0.07, 4);
  // rotateY(-PI/2): local +X becomes +Z, local -X becomes -Z! Wait: rotateY(-PI/2) sends (1,0,0) -> (0,0,1). So local x=-1.58 becomes z=-1.58 (FRONT nose)!
  g.rotateY(-Math.PI / 2);
  return g;
}

/**
 * Sculpts a sweeping sidepod contour with curved wheel fairings.
 */
function buildSidepodGeo(): THREE.BufferGeometry {
  const s = new THREE.Shape();
  s.moveTo(-0.78, -0.14);
  s.quadraticCurveTo(-0.86, 0.04, -0.58, 0.14);
  s.lineTo(0.56, 0.16);
  s.quadraticCurveTo(0.84, 0.04, 0.72, -0.14);
  s.closePath();
  const g = makeExtrudedGeo(s, 0.32, 0.05, 0.05, 3);
  g.rotateY(-Math.PI / 2);
  return g;
}

/**
 * Sharp hard-surface Formula/CrossWorlds sculpted aero nose cowling (facing -Z).
 */
function buildAeroCowlGeo(tipWidth = 0.28, baseWidth = 0.78, len = 1.65, height = 0.36): THREE.BufferGeometry {
  const s = new THREE.Shape();
  s.moveTo(-baseWidth * 0.5, len * 0.45);
  s.lineTo(-tipWidth * 0.5, -len * 0.55);
  s.lineTo(tipWidth * 0.5, -len * 0.55);
  s.lineTo(baseWidth * 0.5, len * 0.45);
  s.closePath();
  const g = makeExtrudedGeo(s, height, 0.05, 0.04, 2);
  g.rotateX(Math.PI / 2);
  return g;
}

interface AnimPartDef {
  buckets: MeshBuckets;
  pos: [number, number, number];
  rot?: [number, number, number];
  parentIndex?: number;
}

/**
 * Sculpts one of 15 unique AAA CrossWorlds racing machine bodies (facing -Z forward).
 */
function buildVehicleChassisBuckets(
  vehicleId: VehicleId,
  pCol: string,
  sCol: string,
  vCol: string,
): MeshBuckets {
  const b = createBuckets();
  const vehAccent = VEHICLES[vehicleId]?.accentColor ?? vCol;

  // 1. Sleek Carbon Floorpan, Sculpted Front Splitter Wing & Triple Diffuser Strakes
  pushPart(b, 'carbon', new THREE.BoxGeometry(1.36, 0.12, 2.74), '#161c2c', 0, 0.25, 0.02);
  const splitterShape = new THREE.Shape();
  splitterShape.moveTo(-0.92, 0.24);
  splitterShape.lineTo(0.92, 0.24);
  splitterShape.lineTo(0.76, -0.32);
  splitterShape.quadraticCurveTo(0, -0.44, -0.76, -0.32);
  splitterShape.closePath();
  const splitterGeo = makeExtrudedGeo(splitterShape, 0.05, 0.02, 0.02, 2);
  splitterGeo.rotateX(Math.PI / 2);
  pushPart(b, 'carbon', splitterGeo, '#141926', 0, 0.22, -1.32);
  // Checkered front nose racing inlay + white number crest + intake louvers + chin winglet edge trim
  pushPart(b, 'fabric', new THREE.BoxGeometry(0.46, 0.045, 0.34), '#f8fafc', 0, 0.585, -1.04);
  pushPart(b, 'carbon', new THREE.BoxGeometry(0.14, 0.05, 0.14), '#0b1024', -0.14, 0.59, -1.04);
  pushPart(b, 'paint', new THREE.BoxGeometry(0.14, 0.05, 0.14), vehAccent, 0.14, 0.59, -1.04);
  pushPart(b, 'carbon', new THREE.BoxGeometry(0.42, 0.06, 0.24), '#0e1424', 0, 0.54, -0.68);
  pushPart(b, 'chrome', new THREE.BoxGeometry(0.38, 0.025, 0.03), '#c8d6eb', 0, 0.575, -0.62);
  pushPart(b, 'chrome', new THREE.BoxGeometry(0.38, 0.025, 0.03), '#c8d6eb', 0, 0.575, -0.74);
  pushPart(b, 'paint', new THREE.BoxGeometry(0.06, 0.22, 0.44), vehAccent, -0.84, 0.30, -1.32, 0, 0.08, 0.12);
  pushPart(b, 'paint', new THREE.BoxGeometry(0.06, 0.22, 0.44), vehAccent, 0.84, 0.30, -1.32, 0, -0.08, -0.12);
  pushPart(b, 'carbon', new THREE.BoxGeometry(0.28, 0.16, 0.56), '#171e30', -0.94, 0.54, -0.92, -0.18, 0, 0);
  pushPart(b, 'carbon', new THREE.BoxGeometry(0.28, 0.16, 0.56), '#171e30', 0.94, 0.54, -0.92, -0.18, 0, 0);
  pushPart(b, 'led', new THREE.CapsuleGeometry(0.022, 0.32, 4, 8), vehAccent, -0.84, 0.41, -1.32, Math.PI / 2, 0, 0.12, 1.75);
  pushPart(b, 'led', new THREE.CapsuleGeometry(0.022, 0.32, 4, 8), vehAccent, 0.84, 0.41, -1.32, Math.PI / 2, 0, -0.12, 1.75);

  // Rear diffuser housing + strakes + dual lower fin blades + full-width glowing LED tail-light bar
  pushPart(b, 'carbon', new THREE.BoxGeometry(1.28, 0.26, 0.30), '#151a28', 0, 0.36, 1.32);
  for (const dfX of [-0.46, -0.22, 0, 0.22, 0.46]) {
    pushPart(b, 'chrome', new THREE.BoxGeometry(0.045, 0.24, 0.34), '#9fb0cf', dfX, 0.28, 1.38);
  }
  pushPart(b, 'led', new THREE.CapsuleGeometry(0.04, 0.88, 4, 10), '#ff2244', 0, 0.54, 1.44, 0, 0, Math.PI / 2, 1.9);

  // 2. Sculpted Central Monocoque Bodywork & Aerodynamic Sidepods
  pushPart(b, 'paint', buildMonocoqueGeo(), pCol, 0, 0.54, -0.08);
  pushPart(b, 'paint', buildSidepodGeo(), sCol, -0.80, 0.42, 0.08, 0, 0, 0.08);
  pushPart(b, 'paint', buildSidepodGeo(), sCol, 0.80, 0.42, 0.08, 0, 0, -0.08);

  // Glowing electric LED side-skirt blades & deep sidepod intakes
  pushPart(b, 'led', new THREE.CapsuleGeometry(0.032, 1.32, 4, 8), vehAccent, -1.03, 0.32, 0.08, Math.PI / 2, 0, 0, 1.75);
  pushPart(b, 'led', new THREE.CapsuleGeometry(0.032, 1.32, 4, 8), vehAccent, 1.03, 0.32, 0.08, Math.PI / 2, 0, 0, 1.75);
  pushPart(b, 'carbon', new THREE.CylinderGeometry(0.14, 0.16, 0.16, 12), '#0b0e18', -0.82, 0.44, -0.62, Math.PI / 2, 0, 0);
  pushPart(b, 'carbon', new THREE.CylinderGeometry(0.14, 0.16, 0.16, 12), '#0b0e18', 0.82, 0.44, -0.62, Math.PI / 2, 0, 0);

  // 3. Exposed Metallic Double-Wishbone Suspension Struts + Wheel Hubs
  const suspCoords: [number, number, number][] = [
    [-0.78, 0.38, -0.92],
    [0.78, 0.38, -0.92],
    [-0.80, 0.38, 0.90],
    [0.80, 0.38, 0.90],
  ];
  for (const [sx, sy, sz] of suspCoords) {
    const sign = Math.sign(sx);
    pushPart(b, 'chrome', new THREE.CylinderGeometry(0.036, 0.036, 0.50, 10), '#b6c4dc', sx * 0.88, sy - 0.03, sz, 0, 0, Math.PI / 2);
    pushPart(b, 'chrome', new THREE.CylinderGeometry(0.032, 0.032, 0.48, 10), '#8c9ab5', sx * 0.86, sy + 0.08, sz, 0, 0, Math.PI / 2 - sign * 0.14);
    pushPart(b, 'paint', new THREE.CylinderGeometry(0.048, 0.048, 0.32, 10), vehAccent, sx * 0.70, sy + 0.17, sz, 0, 0, sign * 0.44);
  }

  // 4. Sculpted Bucket Seat, Halo Dash Cowl & Sleek Headlights
  pushPart(b, 'carbon', new THREE.CapsuleGeometry(0.28, 0.38, 6, 12), '#171e30', 0, 0.78, 0.48, -0.22, 0, 0);
  pushPart(b, 'paint', new THREE.CapsuleGeometry(0.10, 0.36, 6, 10), pCol, -0.32, 0.72, 0.42, -0.22, 0, 0);
  pushPart(b, 'paint', new THREE.CapsuleGeometry(0.10, 0.36, 6, 10), pCol, 0.32, 0.72, 0.42, -0.22, 0, 0);
  pushPart(b, 'led', new THREE.BoxGeometry(0.42, 0.045, 0.05), '#00ccff', 0, 0.74, -0.33, 0, 0, 0, 1.65);

  // Twin curved swept LED headlights up front
  pushPart(b, 'led', new THREE.CapsuleGeometry(0.055, 0.24, 4, 10), '#fff9e6', -0.58, 0.47, -1.36, 0, 0.4, Math.PI / 2, 2.0);
  pushPart(b, 'led', new THREE.CapsuleGeometry(0.055, 0.24, 4, 10), '#fff9e6', 0.58, 0.47, -1.36, 0, -0.4, Math.PI / 2, 2.0);

  // 5. Chrome Roll Hoop & Twin Angled Metallic Exhaust Barrels
  pushPart(b, 'chrome', new THREE.TorusGeometry(0.26, 0.045, 10, 20, Math.PI), '#dce6f7', 0, 0.94, 0.54, 0.18, 0, 0);
  pushPart(b, 'chrome', new THREE.CylinderGeometry(0.24, 0.30, 0.38, 16), '#263047', 0, 0.62, 1.04, Math.PI / 2, 0, 0);
  for (const exX of [-0.42, 0.42]) {
    pushPart(b, 'chrome', new THREE.CylinderGeometry(0.13, 0.16, 0.58, 16), '#d2dff2', exX, 0.57, 1.24, Math.PI / 2 - 0.18, 0, 0);
    pushPart(b, 'led', new THREE.TorusGeometry(0.12, 0.025, 8, 18), vehAccent, exX, 0.62, 1.50, -0.18, 0, 0, 1.85);
    pushPart(b, 'carbon', new THREE.CylinderGeometry(0.09, 0.09, 0.08, 12), '#070a14', exX, 0.62, 1.51, Math.PI / 2 - 0.18, 0, 0);
  }

  // === 15 BESPOKE SCULPTED VEHICLE BODY KITS ===
  switch (vehicleId) {
    case 'belati_fajar': {
      // Sculpted angular Formula aero cowling + raised nose keel + swan-neck GT wing
      pushPart(b, 'paint', buildAeroCowlGeo(0.28, 0.88, 1.75, 0.34), pCol, 0, 0.50, -0.92, 0.10, 0, 0);
      pushPart(b, 'paint', new THREE.BoxGeometry(0.18, 0.16, 1.48), sCol, 0, 0.63, -0.82, 0.12, 0, 0);
      pushPart(b, 'led', new THREE.TorusGeometry(0.56, 0.035, 8, 20, Math.PI), vehAccent, 0, 0.58, -1.24, Math.PI / 2, 0, Math.PI, 1.8);
      pushPart(b, 'carbon', new THREE.BoxGeometry(1.76, 0.07, 0.34), '#171e30', 0, 0.36, -1.52);
      pushPart(b, 'paint', new THREE.BoxGeometry(0.10, 0.14, 0.36), vehAccent, -0.84, 0.46, -1.50);
      pushPart(b, 'paint', new THREE.BoxGeometry(0.10, 0.14, 0.36), vehAccent, 0.84, 0.46, -1.50);
      // Curved GT Rear Wing
      pushPart(b, 'carbon', new THREE.BoxGeometry(0.09, 0.58, 0.30), '#202a40', -0.48, 0.82, 1.06, -0.12, 0, 0);
      pushPart(b, 'carbon', new THREE.BoxGeometry(0.09, 0.58, 0.30), '#202a40', 0.48, 0.82, 1.06, -0.12, 0, 0);
      pushPart(b, 'paint', new THREE.BoxGeometry(1.94, 0.09, 0.46), pCol, 0, 1.12, 1.14, 0.16, 0, 0);
      pushPart(b, 'led', new THREE.BoxGeometry(1.98, 0.035, 0.06), vehAccent, 0, 1.15, 1.36, 0, 0, 0, 1.8);
      break;
    }
    case 'benteng_surya': {
      // Heavy armored rally-raid front bullbar, wide arches, chrome roof cage
      pushPart(b, 'paint', new THREE.CylinderGeometry(0.95, 1.02, 1.88, 12), pCol, 0, 0.66, -0.10, Math.PI / 2, Math.PI / 12, 0);
      pushPart(b, 'chrome', new THREE.CylinderGeometry(0.08, 0.08, 1.86, 12), '#dce6f5', 0, 0.56, -1.56, 0, 0, Math.PI / 2);
      pushPart(b, 'chrome', new THREE.TorusGeometry(0.45, 0.065, 10, 18, Math.PI), '#c8d6eb', -0.58, 0.54, -1.46, Math.PI / 2, 0, Math.PI);
      pushPart(b, 'chrome', new THREE.TorusGeometry(0.45, 0.065, 10, 18, Math.PI), '#c8d6eb', 0.58, 0.54, -1.46, Math.PI / 2, 0, Math.PI);
      // Chrome rear cage + roof rally lights
      pushPart(b, 'chrome', new THREE.CapsuleGeometry(0.06, 0.90, 6, 10), '#b4c2d9', -0.78, 1.08, 0.56, -0.18, 0, 0);
      pushPart(b, 'chrome', new THREE.CapsuleGeometry(0.06, 0.90, 6, 10), '#b4c2d9', 0.78, 1.08, 0.56, -0.18, 0, 0);
      pushPart(b, 'chrome', new THREE.CapsuleGeometry(0.06, 1.56, 6, 10), '#b4c2d9', 0, 1.48, 0.48, 0, 0, Math.PI / 2);
      pushPart(b, 'led', new THREE.CylinderGeometry(0.11, 0.11, 0.14, 14), vehAccent, -0.44, 1.52, 0.40, Math.PI / 2, 0, 0, 2.0);
      pushPart(b, 'led', new THREE.CylinderGeometry(0.11, 0.11, 0.14, 14), vehAccent, 0, 1.52, 0.40, Math.PI / 2, 0, 0, 2.0);
      pushPart(b, 'led', new THREE.CylinderGeometry(0.11, 0.11, 0.14, 14), vehAccent, 0.44, 1.52, 0.40, Math.PI / 2, 0, 0, 2.0);
      break;
    }
    case 'sayap_seruling': {
      // Triple-pod hydrofoil jet hull + shark fin + glowing winglet tips
      pushPart(b, 'paint', new THREE.CapsuleGeometry(0.46, 1.70, 10, 20), pCol, 0, 0.58, -0.35, Math.PI / 2, 0, 0);
      pushPart(b, 'paint', new THREE.CapsuleGeometry(0.24, 1.48, 8, 16), sCol, -0.82, 0.52, -0.25, Math.PI / 2, 0, 0);
      pushPart(b, 'paint', new THREE.CapsuleGeometry(0.24, 1.48, 8, 16), sCol, 0.82, 0.52, -0.25, Math.PI / 2, 0, 0);
      pushPart(b, 'led', new THREE.TorusGeometry(0.22, 0.032, 8, 18), vehAccent, -0.82, 0.52, -1.02, 0, 0, 0, 1.9);
      pushPart(b, 'led', new THREE.TorusGeometry(0.22, 0.032, 8, 18), vehAccent, 0.82, 0.52, -1.02, 0, 0, 0, 1.9);
      pushPart(b, 'paint', new THREE.ConeGeometry(0.28, 0.88, 14), pCol, 0, 1.10, 1.02, -0.34, 0, 0);
      pushPart(b, 'led', new THREE.CapsuleGeometry(0.04, 1.44, 4, 8), vehAccent, 0, 0.88, 1.08, 0, 0, Math.PI / 2, 1.7);
      break;
    }
    case 'roket_kilat': {
      // Machined interceptor wedge nose + carbon intake bezel + triple afterburners
      pushPart(b, 'paint', buildAeroCowlGeo(0.24, 0.82, 1.55, 0.34), pCol, 0, 0.52, -1.04, 0.08, 0, 0);
      pushPart(b, 'carbon', new THREE.BoxGeometry(0.32, 0.14, 0.28), '#0c101d', 0, 0.56, -1.62);
      pushPart(b, 'visor', new THREE.SphereGeometry(0.42, 18, 12), '#1a3870', 0, 0.68, -0.52);
      const thrusters: [number, number, number][] = [
        [-0.50, 0.72, 1.18],
        [0.50, 0.72, 1.18],
        [0, 0.94, 1.24],
      ];
      for (const [tx, ty, tz] of thrusters) {
        pushPart(b, 'chrome', new THREE.CylinderGeometry(0.22, 0.30, 0.78, 18), '#ced9eb', tx, ty, tz, Math.PI / 2, 0, 0);
        pushPart(b, 'led', new THREE.TorusGeometry(0.23, 0.045, 10, 22), vehAccent, tx, ty, tz + 0.36, 0, 0, 0, 2.1);
      }
      break;
    }
    case 'gema_pulsator': {
      // Acoustic twin turbine woofers + glowing equalizer deck slats
      pushPart(b, 'paint', new THREE.CapsuleGeometry(0.56, 1.45, 8, 18), pCol, 0, 0.62, -0.25, Math.PI / 2, 0, 0);
      for (const xEq of [-0.30, 0, 0.30]) {
        pushPart(b, 'led', new THREE.CapsuleGeometry(0.045, 0.56, 4, 8), xEq === 0 ? '#00ccff' : vehAccent, xEq, 0.90, -0.70, Math.PI / 2, 0, 0, 1.9);
      }
      for (const side of [-1, 1]) {
        pushPart(b, 'chrome', new THREE.CylinderGeometry(0.28, 0.32, 0.72, 18), '#d4e0f2', side * 0.62, 0.80, 0.96, Math.PI / 2, 0, 0);
        pushPart(b, 'led', new THREE.TorusGeometry(0.28, 0.045, 10, 22), side < 0 ? '#00ccff' : '#fdd600', side * 0.62, 0.80, 1.32, 0, 0, 0, 2.0);
        pushPart(b, 'led', new THREE.TorusGeometry(0.16, 0.035, 8, 18), '#ffffff', side * 0.62, 0.80, 1.34, 0, 0, 0, 2.0);
      }
      break;
    }
    case 'prisma_monolit': {
      // Sleek sculpted crystal prow + glowing accelerator halo ring behind cockpit
      pushPart(b, 'visor', new THREE.ConeGeometry(0.76, 1.65, 6), pCol, 0, 0.58, -0.96, -Math.PI / 2, 0, 0);
      pushPart(b, 'chrome', new THREE.CylinderGeometry(0.12, 0.18, 1.15, 14), '#d2ddf0', -0.58, 0.54, -1.24, Math.PI / 2, 0, 0);
      pushPart(b, 'chrome', new THREE.CylinderGeometry(0.12, 0.18, 1.15, 14), '#d2ddf0', 0.58, 0.54, -1.24, Math.PI / 2, 0, 0);
      pushPart(b, 'led', new THREE.SphereGeometry(0.13, 14, 10), vehAccent, -0.58, 0.54, -1.80, 0, 0, 0, 2.0);
      pushPart(b, 'led', new THREE.SphereGeometry(0.13, 14, 10), vehAccent, 0.58, 0.54, -1.80, 0, 0, 0, 2.0);
      pushPart(b, 'chrome', new THREE.TorusGeometry(0.96, 0.075, 14, 34), '#d8e3f5', 0, 0.90, 1.06);
      pushPart(b, 'led', new THREE.TorusGeometry(0.84, 0.035, 10, 28), vehAccent, 0, 0.90, 1.06, 0, 0, 0, 2.0);
      break;
    }
    case 'kereta_mentari': {
      // Golden sculpted sunburst prow + gull-wing fins + radiant solar orb
      pushPart(b, 'chrome', new THREE.ConeGeometry(0.76, 1.75, 16), '#fdd600', 0, 0.56, -0.94, -Math.PI / 2, 0, 0);
      pushPart(b, 'led', new THREE.SphereGeometry(0.24, 16, 12), '#fff2a6', 0, 0.72, -1.52, 0, 0, 0, 2.0);
      pushPart(b, 'paint', new THREE.BoxGeometry(0.86, 0.07, 0.58), '#fdd600', -0.88, 0.74, 0.68, 0.12, -0.28, 0.42);
      pushPart(b, 'paint', new THREE.BoxGeometry(0.86, 0.07, 0.58), '#fdd600', 0.88, 0.74, 0.68, 0.12, 0.28, -0.42);
      pushPart(b, 'led', new THREE.CapsuleGeometry(0.035, 0.76, 4, 8), '#fff6d1', -0.92, 0.82, 0.72, 0.12, -0.28, Math.PI / 2 + 0.42, 1.85);
      pushPart(b, 'led', new THREE.CapsuleGeometry(0.035, 0.76, 4, 8), '#fff6d1', 0.92, 0.82, 0.72, 0.12, 0.28, Math.PI / 2 - 0.42, 1.85);
      break;
    }
    case 'teratai_es': {
      // Sculpted twin ice-carver sponsons + mirror glass canopy fairing + LED frost spoiler
      pushPart(b, 'paint', new THREE.CapsuleGeometry(0.28, 1.42, 8, 16), pCol, -0.58, 0.52, -0.98, Math.PI / 2, -0.18, 0);
      pushPart(b, 'paint', new THREE.CapsuleGeometry(0.28, 1.42, 8, 16), pCol, 0.58, 0.52, -0.98, Math.PI / 2, 0.18, 0);
      pushPart(b, 'visor', new THREE.SphereGeometry(0.56, 20, 14), '#8ef5ff', 0, 0.62, -0.86);
      pushPart(b, 'paint', new THREE.BoxGeometry(1.94, 0.08, 0.36), pCol, 0, 1.00, 1.12, 0.12, 0, 0);
      pushPart(b, 'led', new THREE.SphereGeometry(0.16, 14, 10), '#9efaff', -0.98, 1.04, 1.14, 0, 0, 0, 1.9);
      pushPart(b, 'led', new THREE.SphereGeometry(0.16, 14, 10), '#9efaff', 0.98, 1.04, 1.14, 0, 0, 0, 1.9);
      break;
    }
    case 'palu_kaldera': {
      // Heavy supercharger blower intake + forged ram bumper + twin tall chrome stacks
      pushPart(b, 'chrome', new THREE.CylinderGeometry(0.32, 0.36, 0.56, 16), '#d2ddf0', 0, 0.88, -0.96, Math.PI / 2, 0, 0);
      pushPart(b, 'led', new THREE.TorusGeometry(0.22, 0.045, 8, 18), '#ff6a33', 0, 0.90, -1.25, 0, 0, 0, 2.1);
      pushPart(b, 'paint', new THREE.BoxGeometry(2.04, 0.34, 0.56), pCol, 0, 0.56, -1.32, 0.20, 0, 0);
      for (const sx of [-0.68, 0.68]) {
        pushPart(b, 'chrome', new THREE.CylinderGeometry(0.14, 0.18, 1.05, 16), '#c4d2e6', sx, 1.00, 0.86, -0.22, 0, -Math.sign(sx) * 0.12);
        pushPart(b, 'led', new THREE.TorusGeometry(0.14, 0.035, 8, 18), '#ff5436', sx * 1.06, 1.48, 0.98, -Math.PI / 2 - 0.22, 0, 0, 2.0);
      }
      break;
    }
    case 'bintang_orbit': {
      // Razor land-speed angular prow + canted V-tails + golden orbital ring
      pushPart(b, 'paint', buildAeroCowlGeo(0.20, 0.78, 1.95, 0.34), pCol, 0, 0.51, -0.96, 0.08, 0, 0);
      pushPart(b, 'paint', new THREE.BoxGeometry(0.14, 0.14, 1.65), sCol, 0, 0.62, -0.88, 0.1, 0, 0);
      pushPart(b, 'paint', new THREE.BoxGeometry(0.10, 0.72, 0.56), sCol, -0.58, 0.88, 1.04, 0, 0, -0.32);
      pushPart(b, 'paint', new THREE.BoxGeometry(0.10, 0.72, 0.56), sCol, 0.58, 0.88, 1.04, 0, 0, 0.32);
      pushPart(b, 'chrome', new THREE.TorusGeometry(0.84, 0.065, 14, 34), '#fdd600', 0, 0.96, 1.06, Math.PI / 2, 0, 0);
      pushPart(b, 'led', new THREE.TorusGeometry(0.76, 0.03, 10, 28), '#00ccff', 0, 0.96, 1.06, Math.PI / 2, 0, 0, 1.9);
      break;
    }
    case 'cakar_terumbu': {
      // Twin sculpted hydro-catamaran sponsons + arch bridge spoiler
      pushPart(b, 'paint', new THREE.CapsuleGeometry(0.32, 1.50, 8, 16), pCol, -0.60, 0.50, -0.78, Math.PI / 2, 0.14, 0);
      pushPart(b, 'paint', new THREE.CapsuleGeometry(0.32, 1.50, 8, 16), pCol, 0.60, 0.50, -0.78, Math.PI / 2, -0.14, 0);
      pushPart(b, 'led', new THREE.SphereGeometry(0.14, 14, 10), vehAccent, -0.70, 0.50, -1.62, 0, 0, 0, 1.9);
      pushPart(b, 'led', new THREE.SphereGeometry(0.14, 14, 10), vehAccent, 0.70, 0.50, -1.62, 0, 0, 0, 1.9);
      pushPart(b, 'chrome', new THREE.TorusGeometry(0.88, 0.075, 12, 24, Math.PI), '#e6f0fa', 0, 0.62, 1.06);
      break;
    }
    case 'kilau_gua': {
      // Angular crystal prow + glowing plasma condenser spheres + chrome clamp conduits
      pushPart(b, 'paint', buildAeroCowlGeo(0.24, 0.76, 1.50, 0.34), pCol, 0, 0.52, -0.98, 0.1, 0, 0);
      for (const cx of [-0.78, 0.78]) {
        pushPart(b, 'led', new THREE.SphereGeometry(0.28, 18, 14), vehAccent, cx, 0.74, 0.34, 0, 0, 0, 1.95);
        pushPart(b, 'chrome', new THREE.TorusGeometry(0.32, 0.045, 10, 20), '#dce6f7', cx, 0.74, 0.34, Math.PI / 2, 0, 0);
      }
      pushPart(b, 'led', new THREE.CapsuleGeometry(0.055, 1.40, 4, 10), '#00ccff', 0, 0.74, 0.34, 0, 0, Math.PI / 2, 1.85);
      break;
    }
    case 'panah_langit': {
      // Angular dart cowling + dorsal aerodynamic stabilizer + wide stunt wing
      pushPart(b, 'paint', buildAeroCowlGeo(0.18, 0.76, 1.65, 0.32), pCol, 0, 0.50, -1.04, 0.1, 0, 0);
      pushPart(b, 'paint', new THREE.BoxGeometry(0.12, 0.64, 0.96), sCol, 0, 0.88, 0.92, -0.22, 0, 0);
      pushPart(b, 'paint', new THREE.BoxGeometry(2.06, 0.08, 0.42), pCol, 0, 1.22, 1.12);
      pushPart(b, 'led', new THREE.CapsuleGeometry(0.05, 0.44, 4, 8), vehAccent, -1.03, 1.24, 1.12, Math.PI / 2, 0, 0, 1.95);
      pushPart(b, 'led', new THREE.CapsuleGeometry(0.05, 0.44, 4, 8), vehAccent, 1.03, 1.24, 1.12, Math.PI / 2, 0, 0, 1.95);
      break;
    }
    case 'badai_pasir': {
      // Tubular Baja desert trophy buggy cage + roof twin spotlights
      pushPart(b, 'chrome', new THREE.CapsuleGeometry(0.055, 1.40, 6, 10), '#cad7eb', -0.60, 0.98, 0.24, 0.44, 0, 0);
      pushPart(b, 'chrome', new THREE.CapsuleGeometry(0.055, 1.40, 6, 10), '#cad7eb', 0.60, 0.98, 0.24, 0.44, 0, 0);
      pushPart(b, 'chrome', new THREE.CapsuleGeometry(0.055, 1.24, 6, 10), '#cad7eb', 0, 1.42, -0.02, 0, 0, Math.PI / 2);
      pushPart(b, 'led', new THREE.CylinderGeometry(0.14, 0.14, 0.12, 16), '#fff6d1', -0.38, 1.54, -0.04, Math.PI / 2, 0, 0, 2.0);
      pushPart(b, 'led', new THREE.CylinderGeometry(0.14, 0.14, 0.12, 16), '#fff6d1', 0.38, 1.54, -0.04, Math.PI / 2, 0, 0, 2.0);
      break;
    }
    case 'kuantum_nova': {
      // Flagship CrossWorlds angular Formula cowling + Golden & Cyan Travel Ring Warp Coils
      pushPart(b, 'paint', buildAeroCowlGeo(0.24, 0.84, 1.62, 0.34), pCol, 0, 0.50, -0.96, 0.1, 0, 0);
      pushPart(b, 'paint', new THREE.BoxGeometry(0.16, 0.14, 1.38), '#ffffff', 0, 0.63, -0.88, 0.1, 0, 0);
      pushPart(b, 'chrome', new THREE.TorusGeometry(0.88, 0.085, 16, 38), '#fdd600', 0, 0.92, 1.06);
      pushPart(b, 'led', new THREE.TorusGeometry(0.76, 0.04, 10, 32), '#00ccff', 0, 0.92, 1.08, 0, 0, 0, 2.1);
      pushPart(b, 'led', new THREE.TorusGeometry(0.56, 0.045, 10, 28), '#ffffff', 0, 0.92, 1.26, 0, 0, 0, 2.0);
      break;
    }
  }

  return b;
}

/**
 * Shared stylized helmeted & gloved arcade motorsport racer core + unique signature silhouettes.
 * Zero pyramid/blocky cube heads — smooth spheres, capsules, curved reflective visors & chrome gear!
 */
function buildDriverBuckets(
  charId: CharacterId,
  rig: VehicleRig,
): {
  driverBuckets: MeshBuckets;
  odoCrystalGeo?: THREE.BufferGeometry;
  animDefs: AnimPartDef[];
} {
  const { primaryColor: pCol, secondaryColor: sCol, visorColor: vCol } = resolveRigColors(charId, rig);
  const cDef = CHARACTERS[charId];
  const dPrimary = rig.trim === 'signature' ? cDef.primaryColor : pCol;
  const dSecond = rig.trim === 'signature' ? cDef.secondaryColor : sCol;
  const dVisor = rig.trim === 'signature' ? cDef.visorColor : vCol;

  const db = createBuckets();
  const animDefs: AnimPartDef[] = [];

  if (charId === 'odo') {
    // Living faceted sapphire/violet chrome-rimmed diamond sentinel
    const cParts = [
      transformed(new THREE.OctahedronGeometry(0.42, 0), '#7a4dff', 0, 0.42, -0.04, 0, 0, 0, 1.35),
      transformed(new THREE.OctahedronGeometry(0.30, 0), '#ffffff', 0, 0.92, -0.04, 0, 0, 0, 1.65),
      transformed(new THREE.TorusGeometry(0.52, 0.04, 10, 26), '#fdd600', 0, 0.62, -0.04, 0.45, 0.3, 0, 1.3),
      transformed(new THREE.TorusGeometry(0.66, 0.032, 10, 26), '#00ccff', 0, 0.62, -0.04, -0.45, 0.2, 0, 1.4),
    ];
    pushPart(db, 'chrome', new THREE.CylinderGeometry(0.24, 0.30, 0.14, 16), '#d2dff2', 0, 0.08, 0);
    return {
      driverBuckets: db,
      odoCrystalGeo: mergeColoredParts(cParts),
      animDefs,
    };
  }

  const isHeavy = charId === 'bayu' || charId === 'raka';
  const torsoRadius = isHeavy ? 0.25 : 0.19;
  const armRadius = isHeavy ? 0.072 : 0.056;
  const faceTint = charId === 'bayu' || charId === 'raka' ? '#f2ceb6' : '#f7dfd0';

  // Tailored Matte Fabric Racing Suit + Collar + V-Chevron Stripe + Articulated Gloves
  pushPart(db, 'fabric', new THREE.CapsuleGeometry(torsoRadius, 0.28, 8, 16), dPrimary, 0, 0.24, 0.02, 0.16, 0, 0);
  pushPart(db, 'fabric', new THREE.BoxGeometry(torsoRadius * 1.45, 0.26, torsoRadius * 1.1), dSecond, 0, 0.25, -0.05, 0.16, 0, 0);
  pushPart(db, 'led', new THREE.BoxGeometry(0.18, 0.045, 0.04), dVisor, -0.07, 0.30, -torsoRadius - 0.01, 0.16, 0, 0.38, 1.45);
  pushPart(db, 'led', new THREE.BoxGeometry(0.18, 0.045, 0.04), dVisor, 0.07, 0.30, -torsoRadius - 0.01, 0.16, 0, -0.38, 1.45);
  pushPart(db, 'fabric', new THREE.TorusGeometry(0.19, 0.048, 8, 18), '#f5f7fc', 0, 0.44, -0.02, Math.PI / 2, 0, 0);

  // Articulated Shoulder Pads + Exact Vector-Connected Arms + White Racing Gloves gripping wheel
  const upUnit = new THREE.Vector3(0, 1, 0);
  for (const side of [-1, 1]) {
    const sh = new THREE.Vector3(side * 0.27, 0.36, 0.02);
    const gl = new THREE.Vector3(side * 0.17, 0.08, -0.42);
    const mid = sh.clone().add(gl).multiplyScalar(0.5);
    const dir = gl.clone().sub(sh);
    const segLen = Math.max(0.12, dir.length() - armRadius * 1.4);
    const armGeo = new THREE.CapsuleGeometry(armRadius, segLen, 6, 12);
    armGeo.applyQuaternion(new THREE.Quaternion().setFromUnitVectors(upUnit, dir.normalize()));
    pushPart(db, 'fabric', new THREE.SphereGeometry(isHeavy ? 0.15 : 0.12, 14, 10), dPrimary, sh.x, sh.y + 0.01, sh.z);
    pushPart(db, 'fabric', armGeo, dSecond, mid.x, mid.y, mid.z);
    pushPart(db, 'fabric', new THREE.SphereGeometry(armRadius * 1.42, 14, 10), '#f8fafc', gl.x, gl.y, gl.z);
  }

  // Expressive Stylized Mascot Head (Matte Sculpted Surface + Cheekplate/Muzzle + Nose + Eyes + Catchlights)
  const headY = isHeavy ? 0.72 : 0.69;
  const rHead = isHeavy ? 0.32 : 0.295;
  const headGeo = new THREE.SphereGeometry(rHead, 22, 16);
  headGeo.scale(1.02, 0.96, 1.06);
  pushPart(db, 'fabric', headGeo, dPrimary, 0, headY, -0.02);

  // Sculpted tapered muzzle / face mask + dark nose tip
  const muzzleGeo = new THREE.SphereGeometry(rHead * 0.62, 18, 12);
  muzzleGeo.scale(1.05, 0.52, 0.85);
  pushPart(db, 'fabric', muzzleGeo, faceTint, 0, headY - 0.11, -rHead * 0.56);
  pushPart(db, 'carbon', new THREE.SphereGeometry(0.042, 10, 8), '#141826', 0, headY - 0.055, -rHead * 1.03);

  // Large Expressive Arcade Eyes (White sclera + vivid iris + dark pupil + crisp catchlight + angled brows)
  for (const ex of [-0.095, 0.095]) {
    const sign = Math.sign(ex);
    const scleraGeo = new THREE.SphereGeometry(0.088, 12, 10);
    scleraGeo.scale(0.86, 1.24, 0.56);
    pushPart(db, 'fabric', scleraGeo, '#ffffff', ex, headY + 0.03, -rHead * 0.84, 0, sign * 0.16, 0);
    pushPart(db, 'visor', new THREE.SphereGeometry(0.058, 12, 10), dVisor, ex * 0.96, headY + 0.025, -rHead * 0.95);
    pushPart(db, 'carbon', new THREE.SphereGeometry(0.034, 10, 8), '#070b18', ex * 0.95, headY + 0.025, -rHead * 0.99);
    pushPart(db, 'fabric', new THREE.SphereGeometry(0.016, 8, 6), '#ffffff', ex * 0.92 + 0.02, headY + 0.05, -rHead * 1.01);
    // Determined brow ridge
    pushPart(db, 'fabric', new THREE.BoxGeometry(0.14, 0.036, 0.07), dPrimary, ex, headY + 0.14, -rHead * 0.84, 0.12, sign * 0.18, sign * -0.22);
  }

  // Forehead-Mounted Racing Goggles (Chrome frame + dual tinted lens pods)
  pushPart(db, 'chrome', new THREE.TorusGeometry(rHead * 0.96, 0.028, 8, 22), '#e2ecf8', 0, headY + 0.16, -0.02, Math.PI / 2 - 0.16, 0, 0);
  for (const gx of [-0.115, 0.115]) {
    const sign = Math.sign(gx);
    pushPart(db, 'chrome', new THREE.CylinderGeometry(0.095, 0.095, 0.06, 14), '#d8e3f5', gx, headY + 0.19, -rHead * 0.78, Math.PI / 2 - 0.18, sign * 0.22, 0);
    pushPart(db, 'visor', new THREE.CylinderGeometry(0.074, 0.074, 0.07, 14), dVisor, gx, headY + 0.19, -rHead * 0.80, Math.PI / 2 - 0.18, sign * 0.22, 0);
  }

  const mkAnim = (pos: [number, number, number], rot?: [number, number, number], parentIndex?: number): AnimPartDef => ({
    buckets: createBuckets(),
    pos,
    rot,
    parentIndex,
  });

  switch (charId) {
    case 'ratri': {
      // Vespera: Swept aerodynamic fox/speed quills + twin pointed ears + billowing 3-segment scarf
      for (const [qx, qy, qz, rx, ry, rz] of [
        [0, headY + 0.24, 0.16, 0.78, 0, 0],
        [0, headY + 0.08, 0.26, 1.05, 0, 0],
        [-0.18, headY + 0.14, 0.20, 0.88, -0.26, 0.18],
        [0.18, headY + 0.14, 0.20, 0.88, 0.26, -0.18],
        [0, headY - 0.06, 0.25, 1.24, 0, 0],
      ]) {
        pushPart(db, 'fabric', new THREE.ConeGeometry(0.115, 0.46, 10), dPrimary, qx, qy, qz, rx, ry, rz);
      }
      pushPart(db, 'fabric', new THREE.ConeGeometry(0.095, 0.26, 8), dPrimary, -0.19, headY + 0.30, -0.06, -0.2, 0, 0.35);
      pushPart(db, 'fabric', new THREE.ConeGeometry(0.095, 0.26, 8), dPrimary, 0.19, headY + 0.30, -0.06, -0.2, 0, -0.35);
      const s0 = mkAnim([0.14, 0.48, 0.20], [-0.08, 0.14, 0]);
      pushPart(s0.buckets, 'fabric', new THREE.CapsuleGeometry(0.06, 0.38, 6, 10), dVisor, 0, 0, 0.20, Math.PI / 2, 0, 0);
      const s1 = mkAnim([0, 0, 0.40], undefined, 0);
      pushPart(s1.buckets, 'fabric', new THREE.CapsuleGeometry(0.055, 0.38, 6, 10), dPrimary, 0, 0, 0.19, Math.PI / 2, 0, 0);
      const s2 = mkAnim([0, 0, 0.38], undefined, 1);
      pushPart(s2.buckets, 'led', new THREE.CapsuleGeometry(0.045, 0.34, 6, 10), dVisor, 0, 0, 0.17, Math.PI / 2, 0, 0, 1.75);
      animDefs.push(s0, s1, s2);
      break;
    }
    case 'bayu': {
      // Bramwell: Heavy armored shoulder pauldrons, lion-mane swept spikes & glowing battle visor
      for (let i = -2; i <= 2; i++) {
        pushPart(db, 'fabric', new THREE.ConeGeometry(0.12, 0.42, 10), '#f59e0b', i * 0.11, headY + 0.14 - Math.abs(i) * 0.04, 0.22, 0.95, i * 0.22, -i * 0.14);
      }
      pushPart(db, 'chrome', new THREE.SphereGeometry(0.20, 14, 10), '#d6e2f5', -0.36, 0.46, 0.02);
      pushPart(db, 'chrome', new THREE.SphereGeometry(0.20, 14, 10), '#d6e2f5', 0.36, 0.46, 0.02);
      const shieldBar = mkAnim([0, headY + 0.02, -0.34]);
      pushPart(shieldBar.buckets, 'led', new THREE.CapsuleGeometry(0.045, 0.38, 6, 10), dVisor, 0, 0, 0, 0, 0, Math.PI / 2, 1.85);
      animDefs.push(shieldBar);
      break;
    }
    case 'kirana': {
      // Elowen: Swept wing ears, flowing turquoise hair plumes & tail streamer
      pushPart(db, 'fabric', new THREE.ConeGeometry(0.12, 0.44, 10), dPrimary, 0, headY + 0.16, 0.22, 1.05, 0, 0);
      pushPart(db, 'fabric', new THREE.ConeGeometry(0.10, 0.40, 10), dSecond, 0, headY + 0.02, 0.26, 1.25, 0, 0);
      const antL = mkAnim([-0.21, 0.86, 0.04], [-0.48, 0, 0.32]);
      pushPart(antL.buckets, 'fabric', new THREE.ConeGeometry(0.08, 0.56, 10), dPrimary, 0, 0.26, 0);
      pushPart(antL.buckets, 'led', new THREE.SphereGeometry(0.055, 10, 8), dVisor, 0, 0.54, 0, 0, 0, 0, 1.9);
      const antR = mkAnim([0.21, 0.86, 0.04], [-0.48, 0, -0.32]);
      pushPart(antR.buckets, 'fabric', new THREE.ConeGeometry(0.08, 0.56, 10), dPrimary, 0, 0.26, 0);
      pushPart(antR.buckets, 'led', new THREE.SphereGeometry(0.055, 10, 8), dVisor, 0, 0.54, 0, 0, 0, 0, 1.9);
      const tail = mkAnim([0, 0.56, 0.22]);
      pushPart(tail.buckets, 'fabric', new THREE.CapsuleGeometry(0.05, 0.48, 6, 10), dPrimary, 0, 0, 0.24, Math.PI / 2, 0, 0);
      animDefs.push(antL, antR, tail);
      break;
    }
    case 'tala': {
      // Kestrel: Crisp electric-cyan spiky hawk crest + dual jet-pack thruster flames
      for (const [qy, qz, rx] of [
        [0.28, 0.08, 0.65],
        [0.16, 0.20, 0.92],
        [0.02, 0.26, 1.18],
      ]) {
        pushPart(db, 'fabric', new THREE.ConeGeometry(0.11, 0.42, 10), dPrimary, 0, headY + qy, qz, rx, 0, 0);
      }
      pushPart(db, 'chrome', new THREE.CapsuleGeometry(0.14, 0.26, 8, 12), '#d6e2f5', -0.18, 0.26, 0.26);
      pushPart(db, 'chrome', new THREE.CapsuleGeometry(0.14, 0.26, 8, 12), '#d6e2f5', 0.18, 0.26, 0.26);
      const jetL = mkAnim([-0.50, -0.14, 1.36]);
      pushPart(jetL.buckets, 'led', new THREE.ConeGeometry(0.17, 0.68, 14), '#00ccff', 0, 0, 0.34, Math.PI / 2, 0, 0, 2.0);
      const jetR = mkAnim([0.50, -0.14, 1.36]);
      pushPart(jetR.buckets, 'led', new THREE.ConeGeometry(0.17, 0.68, 14), '#00ccff', 0, 0, 0.34, Math.PI / 2, 0, 0, 2.0);
      animDefs.push(jetL, jetR);
      break;
    }
    case 'gema': {
      // Cadence: Vibrant neon-magenta swept spiky hair + studio DJ headphone earcups
      for (let i = -2; i <= 2; i++) {
        pushPart(db, 'fabric', new THREE.ConeGeometry(0.10, 0.38, 10), dPrimary, i * 0.10, headY + 0.18, 0.20, 0.98, i * 0.18, 0);
      }
      const earL = mkAnim([-0.33, headY, 0.0], [0, 0, Math.PI / 2]);
      pushPart(earL.buckets, 'fabric', new THREE.CylinderGeometry(0.16, 0.16, 0.09, 18), dSecond, 0, 0, 0);
      pushPart(earL.buckets, 'led', new THREE.TorusGeometry(0.135, 0.024, 8, 18), dVisor, 0, 0.05, 0, Math.PI / 2, 0, 0, 2.0);
      const earR = mkAnim([0.33, headY, 0.0], [0, 0, -Math.PI / 2]);
      pushPart(earR.buckets, 'fabric', new THREE.CylinderGeometry(0.16, 0.16, 0.09, 18), dSecond, 0, 0, 0);
      pushPart(earR.buckets, 'led', new THREE.TorusGeometry(0.135, 0.024, 8, 18), dVisor, 0, 0.05, 0, Math.PI / 2, 0, 0, 2.0);
      animDefs.push(earL, earR);
      break;
    }
    case 'surya': {
      // Aurelian: Golden sunburst hair spikes, spinning solar crown & winglet fins
      for (const [qx, rx, ry] of [
        [0, 0.85, 0],
        [-0.16, 0.95, -0.25],
        [0.16, 0.95, 0.25],
      ]) {
        pushPart(db, 'fabric', new THREE.ConeGeometry(0.105, 0.42, 10), '#fdd600', qx, headY + 0.16, 0.22, rx, ry, 0);
      }
      const crown = mkAnim([0, 1.06, 0.04]);
      pushPart(crown.buckets, 'chrome', new THREE.TorusGeometry(0.30, 0.038, 10, 24), '#fdd600', 0, 0, 0);
      pushPart(crown.buckets, 'led', new THREE.TorusGeometry(0.24, 0.02, 8, 20), '#fff4b8', 0, 0, 0, 0, 0, 0, 1.9);
      const wingL = mkAnim([-0.34, 0.44, 0.16], [0, -0.18, 0.28]);
      pushPart(wingL.buckets, 'chrome', new THREE.BoxGeometry(0.48, 0.06, 0.22), '#fdd600', -0.22, 0, 0);
      const wingR = mkAnim([0.34, 0.44, 0.16], [0, 0.18, -0.28]);
      pushPart(wingR.buckets, 'chrome', new THREE.BoxGeometry(0.48, 0.06, 0.22), '#fdd600', 0.22, 0, 0);
      animDefs.push(crown, wingL, wingR);
      break;
    }
    case 'nirmala': {
      // Isolde: Twin frost-white swept hair plumes + floating ice halo crown + ribbons
      pushPart(db, 'fabric', new THREE.ConeGeometry(0.105, 0.48, 10), dSecond, -0.14, headY + 0.10, 0.22, 1.05, -0.22, 0);
      pushPart(db, 'fabric', new THREE.ConeGeometry(0.105, 0.48, 10), dSecond, 0.14, headY + 0.10, 0.22, 1.05, 0.22, 0);
      const halo = mkAnim([0, 1.12, -0.02]);
      pushPart(halo.buckets, 'led', new THREE.TorusGeometry(0.28, 0.032, 10, 22), '#aef7ff', 0, 0, 0, Math.PI / 2, 0, 0, 1.95);
      const ribL = mkAnim([-0.14, 0.48, 0.22]);
      pushPart(ribL.buckets, 'led', new THREE.CapsuleGeometry(0.038, 0.56, 6, 10), '#00e5ff', 0, 0, 0.28, Math.PI / 2, 0, 0, 1.7);
      const ribR = mkAnim([0.14, 0.48, 0.22]);
      pushPart(ribR.buckets, 'led', new THREE.CapsuleGeometry(0.038, 0.56, 6, 10), '#e0ffff', 0, 0, 0.28, Math.PI / 2, 0, 0, 1.7);
      animDefs.push(halo, ribL, ribR);
      break;
    }
    case 'raka': {
      // Calder: Swept ember mane spikes + obsidian chin guard + twin curved golden forge horns
      for (let i = -1; i <= 1; i++) {
        pushPart(db, 'fabric', new THREE.ConeGeometry(0.115, 0.44, 10), '#f97316', i * 0.12, headY + 0.14, 0.24, 1.0, i * 0.20, 0);
      }
      pushPart(db, 'carbon', new THREE.BoxGeometry(0.32, 0.10, 0.16), '#171c2b', 0, headY - 0.16, -0.20);
      const hornL = mkAnim([-0.24, headY + 0.18, -0.02], [0.25, 0, 0.42]);
      pushPart(hornL.buckets, 'chrome', new THREE.ConeGeometry(0.09, 0.48, 14), '#fdd600', 0, 0.22, 0);
      const hornR = mkAnim([0.24, headY + 0.18, -0.02], [0.25, 0, -0.42]);
      pushPart(hornR.buckets, 'chrome', new THREE.ConeGeometry(0.09, 0.48, 14), '#fdd600', 0, 0.22, 0);
      animDefs.push(hornL, hornR);
      break;
    }
    case 'lintang': {
      // Oriel: Starlight swept spikes + orbiting golden astrolabe ring & glowing celestial moons
      for (const [qx, rx, ry] of [
        [0, 0.9, 0],
        [-0.14, 1.0, -0.24],
        [0.14, 1.0, 0.24],
      ]) {
        pushPart(db, 'fabric', new THREE.ConeGeometry(0.10, 0.42, 10), dSecond, qx, headY + 0.14, 0.22, rx, ry, 0);
      }
      pushPart(db, 'chrome', new THREE.TorusGeometry(0.46, 0.026, 8, 24), '#fdd600', 0, 0.82, 0, 0.42, 0.2, 0.25);
      const moonA = mkAnim([0, 0.90, 0]);
      pushPart(moonA.buckets, 'led', new THREE.SphereGeometry(0.11, 14, 10), '#00ccff', 0.46, 0.10, 0, 0, 0, 0, 2.0);
      const moonB = mkAnim([0, 0.90, 0]);
      pushPart(moonB.buckets, 'led', new THREE.SphereGeometry(0.11, 14, 10), '#fdd600', -0.46, -0.10, 0, 0, 0, 0, 2.0);
      animDefs.push(moonA, moonB);
      break;
    }
  }

  return { driverBuckets: db, animDefs };
}

function buildSteeringWheelGroup(accentColor: string, mats: SharedSceneMaterials, isGhost: boolean, ownedGeos: THREE.BufferGeometry[]): THREE.Group {
  const b = createBuckets();
  pushPart(b, 'carbon', new THREE.TorusGeometry(0.17, 0.032, 10, 22), '#171d2c', 0, 0, 0);
  pushPart(b, 'chrome', new THREE.BoxGeometry(0.30, 0.055, 0.04), '#dce4f2', 0, 0, 0);
  // Central telemetry dash screen + illuminated shift LED array
  pushPart(b, 'carbon', new THREE.BoxGeometry(0.14, 0.09, 0.05), '#070b18', 0, 0.02, 0.02);
  pushPart(b, 'led', new THREE.BoxGeometry(0.11, 0.05, 0.02), '#00ccff', 0, 0.02, 0.042, 0, 0, 0, 1.9);
  pushPart(b, 'led', new THREE.CylinderGeometry(0.035, 0.035, 0.055, 12), accentColor, 0, -0.04, 0.015, Math.PI / 2, 0, 0, 1.8);
  const g = new THREE.Group();
  mergeBucketsToGroup(b, g, mats, isGhost, ownedGeos);
  return g;
}

/**
 * Smooth 24-segment beveled racing tires with deep-dish metallic spokes, ventilated brake rotor + caliper, and glowing LED rim rings.
 */
function buildWheelTemplateGeometries(
  wheelId: WheelPartId,
  primaryColor: string,
  visorColor: string,
): { tireGeo: THREE.BufferGeometry; rimGeo: THREE.BufferGeometry; ledGeo: THREE.BufferGeometry } {
  const b = createBuckets();

  // Lathe-sculpted rounded racing tire profile
  const profile: THREE.Vector2[] = [
    new THREE.Vector2(0.24, -0.17),
    new THREE.Vector2(0.37, -0.17),
    new THREE.Vector2(0.40, -0.12),
    new THREE.Vector2(0.40, 0.12),
    new THREE.Vector2(0.37, 0.17),
    new THREE.Vector2(0.24, 0.17),
  ];
  const tireLathe = new THREE.LatheGeometry(profile, 24);
  tireLathe.computeVertexNormals();
  tireLathe.rotateZ(Math.PI / 2);
  pushPart(b, 'rubber', tireLathe, '#171c29');
  // Detailed brake caliper housing tucked behind spokes
  pushPart(b, 'paint', new THREE.BoxGeometry(0.09, 0.15, 0.14), visorColor, 0, 0.09, -0.13);

  // Subtle tread shoulder blocks on all tires (pronounced off-road lugs on prism_grip)
  const lugCount = wheelId === 'prism_grip' ? 8 : 6;
  const lugW = wheelId === 'prism_grip' ? 0.28 : 0.24;
  const lugH = wheelId === 'prism_grip' ? 0.05 : 0.022;
  for (let i = 0; i < lugCount; i++) {
    const a = (i / lugCount) * Math.PI * 2;
    pushPart(b, 'rubber', new THREE.BoxGeometry(lugW, lugH, 0.08), '#232a3b', 0, Math.cos(a) * 0.39, Math.sin(a) * 0.39, a, 0, 0);
  }

  // Deep-dish metallic alloy rim + ventilated steel brake rotor + 5 sporty spokes + center lock nut
  const rimDishR = wheelId === 'aero' ? 0.27 : 0.25;
  pushPart(b, 'chrome', new THREE.CylinderGeometry(rimDishR, rimDishR, 0.36, 20), wheelId === 'aero' ? '#e6eefc' : '#cbd7eb', 0, 0, 0, 0, 0, Math.PI / 2);
  pushPart(b, 'chrome', new THREE.CylinderGeometry(0.21, 0.21, 0.08, 18), '#7a8ba8', 0, 0, 0, 0, 0, Math.PI / 2);
  if (wheelId !== 'aero') {
    for (let i = 0; i < 5; i++) {
      const a = (i / 5) * Math.PI * 2;
      pushPart(b, 'chrome', new THREE.BoxGeometry(0.40, 0.055, 0.05), '#ffffff', 0, Math.cos(a) * 0.14, Math.sin(a) * 0.14, a, 0, 0);
    }
  }
  pushPart(b, 'chrome', new THREE.CylinderGeometry(0.085, 0.085, 0.42, 12), '#ffffff', 0, 0, 0, 0, 0, Math.PI / 2);
  pushPart(b, 'led', new THREE.SphereGeometry(0.045, 8, 8), '#fdd600', 0.19, 0, 0, 0, 0, 0, 1.5);

  // Glowing LED wheel rim stripes on outer & inner lip
  pushPart(b, 'led', new THREE.TorusGeometry(0.29, 0.022, 8, 24), primaryColor, 0.17, 0, 0, 0, Math.PI / 2, 0, 1.8);
  pushPart(b, 'led', new THREE.TorusGeometry(0.29, 0.022, 8, 24), primaryColor, -0.17, 0, 0, 0, Math.PI / 2, 0, 1.8);

  return {
    tireGeo: mergeColoredParts(b.rubber.concat(b.paint)),
    rimGeo: mergeColoredParts(b.chrome),
    ledGeo: mergeColoredParts(b.led),
  };
}

function buildWingGroup(
  side: -1 | 1,
  wingId: WingPartId,
  primaryColor: string,
  visorColor: string,
  mats: SharedSceneMaterials,
  isGhost: boolean,
  ownedGeos: THREE.BufferGeometry[],
): THREE.Group {
  const b = createBuckets();
  const s = new THREE.Shape();
  s.moveTo(0, -0.34);
  s.lineTo(side * 1.48, 0.16);
  s.lineTo(side * 1.38, 0.56);
  s.lineTo(0, 0.44);
  s.closePath();
  const foil = makeExtrudedGeo(s, 0.05, 0.02, 0.02, 2);
  foil.rotateX(Math.PI / 2);

  if (wingId === 'twin_fin') {
    pushPart(b, 'paint', foil, primaryColor, side * 0.72, 0.06, 0.10, 0, 0, side * 0.08);
    pushPart(b, 'carbon', new THREE.BoxGeometry(1.18, 0.05, 0.50), '#1f283b', side * 0.64, -0.10, 0.24, 0, side * -0.14, side * 0.04);
    pushPart(b, 'led', new THREE.CapsuleGeometry(0.08, 0.52, 6, 12), visorColor, side * 1.48, 0.14, 0.30, Math.PI / 2, 0, 0, 1.9);
  } else if (wingId === 'crystal_halo') {
    foil.dispose();
    pushPart(b, 'chrome', new THREE.CylinderGeometry(0.045, 0.045, 0.88, 10), '#dce6f7', side * 0.44, 0, 0.18, 0, 0, Math.PI / 2);
    pushPart(b, 'paint', new THREE.CapsuleGeometry(0.18, 0.90, 8, 14), primaryColor, side * 1.05, 0.08, 0.20, 0, side * -0.25, Math.PI / 2);
    pushPart(b, 'led', new THREE.SphereGeometry(0.16, 14, 10), visorColor, side * 1.56, 0.14, 0.36, 0, 0, 0, 1.95);
  } else {
    pushPart(b, 'paint', foil, primaryColor, side * 0.72, 0, 0.10, 0, 0, side * 0.08);
    pushPart(b, 'led', new THREE.CapsuleGeometry(0.036, 1.38, 4, 10), visorColor, side * 0.74, 0.02, -0.14, 0, side * -0.20, Math.PI / 2, 1.8);
  }

  const grp = new THREE.Group();
  mergeBucketsToGroup(b, grp, mats, isGhost, ownedGeos);
  return grp;
}

class TrailRibbon {
  readonly mesh: THREE.Mesh;
  private readonly maxPts = 18;
  private readonly points: THREE.Vector3[];
  private readonly colors: THREE.Color[];
  private count = 0;
  private readonly posAttr: THREE.BufferAttribute;
  private readonly colAttr: THREE.BufferAttribute;
  private readonly geo: THREE.BufferGeometry;

  constructor(mat: THREE.Material) {
    this.points = Array.from({ length: this.maxPts }, () => new THREE.Vector3());
    this.colors = Array.from({ length: this.maxPts }, () => new THREE.Color());
    this.geo = new THREE.BufferGeometry();
    const vertCount = this.maxPts * 2;
    const posArr = new Float32Array(vertCount * 3);
    const colArr = new Float32Array(vertCount * 3);
    this.posAttr = new THREE.BufferAttribute(posArr, 3);
    this.posAttr.setUsage(THREE.DynamicDrawUsage);
    this.colAttr = new THREE.BufferAttribute(colArr, 3);
    this.colAttr.setUsage(THREE.DynamicDrawUsage);

    const indices: number[] = [];
    for (let i = 0; i < this.maxPts - 1; i++) {
      const a = i * 2;
      const b = a + 1;
      const c = a + 2;
      const d = a + 3;
      indices.push(a, b, c, b, d, c);
    }

    this.geo.setAttribute('position', this.posAttr);
    this.geo.setAttribute('color', this.colAttr);
    this.geo.setIndex(indices);
    this.mesh = new THREE.Mesh(this.geo, mat);
    this.mesh.frustumCulled = false;
    this.mesh.visible = false;
  }

  reset(): void {
    this.count = 0;
    this.mesh.visible = false;
  }

  pushSample(active: boolean, worldPos: THREE.Vector3, rightVec: THREE.Vector3, color: THREE.Color): void {
    if (!active) {
      if (this.count > 0) {
        for (let i = 0; i < this.count - 1; i++) {
          this.points[i].copy(this.points[i + 1]);
          this.colors[i].copy(this.colors[i + 1]);
        }
        this.count--;
      }
      if (this.count < 2) {
        this.mesh.visible = false;
        return;
      }
    } else {
      const last = this.count > 0 ? this.points[this.count - 1] : null;
      if (!last || last.distanceToSquared(worldPos) > 0.12) {
        if (this.count < this.maxPts) {
          this.points[this.count].copy(worldPos);
          this.colors[this.count].copy(color);
          this.count++;
        } else {
          for (let i = 0; i < this.maxPts - 1; i++) {
            this.points[i].copy(this.points[i + 1]);
            this.colors[i].copy(this.colors[i + 1]);
          }
          this.points[this.maxPts - 1].copy(worldPos);
          this.colors[this.maxPts - 1].copy(color);
        }
      }
    }

    if (this.count < 2) {
      this.mesh.visible = false;
      return;
    }

    this.mesh.visible = true;
    const posArr = this.posAttr.array as Float32Array;
    const colArr = this.colAttr.array as Float32Array;

    for (let i = 0; i < this.maxPts; i++) {
      const idx = Math.min(i, this.count - 1);
      const p = this.points[idx];
      const c = this.colors[idx];
      const taper = 0.08 + (idx / Math.max(1, this.count - 1)) * 0.26;
      const vBase = i * 6;
      posArr[vBase] = p.x - rightVec.x * taper;
      posArr[vBase + 1] = p.y - rightVec.y * taper;
      posArr[vBase + 2] = p.z - rightVec.z * taper;
      posArr[vBase + 3] = p.x + rightVec.x * taper;
      posArr[vBase + 4] = p.y + rightVec.y * taper;
      posArr[vBase + 5] = p.z + rightVec.z * taper;

      const fade = i < this.count ? i / Math.max(1, this.count - 1) : 0;
      colArr[vBase] = c.r * fade;
      colArr[vBase + 1] = c.g * fade;
      colArr[vBase + 2] = c.b * fade;
      colArr[vBase + 3] = c.r * fade;
      colArr[vBase + 4] = c.g * fade;
      colArr[vBase + 5] = c.b * fade;
    }

    this.posAttr.needsUpdate = true;
    this.colAttr.needsUpdate = true;
  }

  dispose(): void {
    this.geo.dispose();
  }
}

export interface KartVisual {
  root: THREE.Group;
  tiltGroup: THREE.Group;
  driverGroup: THREE.Group;
  driverProceduralGroup: THREE.Group;
  driverGlbSlot: THREE.Group;
  chassisProceduralGroup: THREE.Group;
  chassisGlbSlot: THREE.Group;
  trailGroup: THREE.Group;
  steeringWheel: THREE.Object3D;
  canopyMesh: THREE.Mesh;
  coreMesh: THREE.Mesh;
  wheels: THREE.Object3D[];
  wheelProceduralNodes: THREE.Group[];
  wheelGlbSlots: THREE.Group[];
  integratedFrontWheels: THREE.Object3D[];
  integratedBackWheels: THREE.Object3D[];
  integratedFork: THREE.Object3D | null;
  hasIntegratedGlbWheels: boolean;
  leftWing: THREE.Object3D;
  rightWing: THREE.Object3D;
  wingGlbSlot: THREE.Group;
  shadow: THREE.Mesh;
  underglowMesh: THREE.Mesh;
  headlightBeams: THREE.Mesh;
  abilityRing: THREE.Group;
  shield: THREE.Group;
  mirrorShell: THREE.Group;
  magnetRing: THREE.Mesh;
  brakeLight: THREE.Mesh;
  slipstreamMeshes: THREE.Mesh[];
  sparkMeshes: THREE.Mesh[];
  flameMeshes: THREE.Mesh[];
  animMeshes: THREE.Object3D[];
  odoCrystal?: THREE.Mesh;
  odoOrbitGroup?: THREE.Group;
  mixers: THREE.AnimationMixer[];
  leftTrail: TrailRibbon;
  rightTrail: TrailRibbon;
  charId: CharacterId;
  vehicleId: VehicleId;
  driverBaseY: number;
  rig: VehicleRig;
  isGhost: boolean;
  appliedKeys: Record<'character' | 'kart' | 'tire' | 'glider', string>;
  syncGlbAttachments: (lib: ModelAssetLibrary) => void;
  dispose: () => void;
}

export function createKartVisual(
  charId: CharacterId,
  mats: SharedSceneMaterials,
  isGhost = false,
  rig: VehicleRig = DEFAULT_VEHICLE_RIG,
  vehicleId: VehicleId = DEFAULT_VEHICLE_ID,
): KartVisual {
  const ownedGeos: THREE.BufferGeometry[] = [];
  const track = <T extends THREE.BufferGeometry>(g: T): T => {
    ownedGeos.push(g);
    return g;
  };

  const resolvedVehicleId = vehicleId ?? CHARACTERS[charId]?.defaultVehicle ?? DEFAULT_VEHICLE_ID;
  const { primaryColor, secondaryColor, visorColor } = resolveRigColors(charId, rig);
  const vehAccent = VEHICLES[resolvedVehicleId]?.accentColor ?? visorColor;
  const root = new THREE.Group();
  const tiltGroup = new THREE.Group();
  const driverGroup = new THREE.Group();
  driverGroup.position.set(0, 0.86, 0.14);
  const driverProceduralGroup = new THREE.Group();
  const driverGlbSlot = new THREE.Group();
  driverGroup.add(driverProceduralGroup, driverGlbSlot);

  const chassisProceduralGroup = new THREE.Group();
  const chassisGlbSlot = new THREE.Group();
  tiltGroup.add(chassisProceduralGroup, chassisGlbSlot);

  const trailGroup = new THREE.Group();
  root.add(tiltGroup);
  tiltGroup.add(driverGroup);

  // Chassis + Stylized Helmeted Driver (Multi-Material Clearcoat/Chrome/Carbon/LED/Visor)
  const chassisBuckets = buildVehicleChassisBuckets(resolvedVehicleId, primaryColor, secondaryColor, visorColor);
  mergeBucketsToGroup(chassisBuckets, chassisProceduralGroup, mats, isGhost, ownedGeos);

  const { driverBuckets, odoCrystalGeo, animDefs } = buildDriverBuckets(charId, rig);
  mergeBucketsToGroup(driverBuckets, driverProceduralGroup, mats, isGhost, ownedGeos);

  const steeringWheel = buildSteeringWheelGroup(visorColor, mats, isGhost, ownedGeos);
  steeringWheel.position.set(0, 0.88, -0.34);
  steeringWheel.rotation.x = 0.62;
  tiltGroup.add(steeringWheel);

  // Curved Tinted Glossy Aero Windscreen Canopy
  const canopyGeo = track(
    bakeVertexColor(
      new THREE.CylinderGeometry(0.45, 0.56, 0.48, 20, 1, true, -Math.PI * 0.36, Math.PI * 0.72),
      '#6ce8ff',
    ),
  );
  const canopyMesh = new THREE.Mesh(canopyGeo, isGhost ? mats.fxMat : mats.canopyMat);
  canopyMesh.position.set(0, 0.80, -0.38);
  canopyMesh.rotation.set(-0.56, Math.PI, 0);
  tiltGroup.add(canopyMesh);

  // Glowing Rear Reactor Plasma Core
  const coreGeo = track(bakeEmissiveColor(new THREE.SphereGeometry(0.22, 16, 12), vehAccent, 1.85));
  const coreMesh = new THREE.Mesh(coreGeo, isGhost ? mats.fxMat : mats.ledGlowMat);
  coreMesh.position.set(0, 0.64, 1.08);
  tiltGroup.add(coreMesh);

  // Living Animated Signature Accessories
  const animMeshes: THREE.Object3D[] = [];
  for (const ad of animDefs) {
    const grp = new THREE.Group();
    grp.position.set(...ad.pos);
    if (ad.rot) grp.rotation.set(...ad.rot);
    mergeBucketsToGroup(ad.buckets, grp, mats, isGhost, ownedGeos);
    if (ad.parentIndex !== undefined && animMeshes[ad.parentIndex]) {
      animMeshes[ad.parentIndex].add(grp);
    } else {
      driverProceduralGroup.add(grp);
    }
    animMeshes.push(grp);
  }

  let odoCrystal: THREE.Mesh | undefined;
  let odoOrbitGroup: THREE.Group | undefined;
  if (odoCrystalGeo) {
    track(odoCrystalGeo);
    odoCrystal = new THREE.Mesh(odoCrystalGeo, isGhost ? mats.fxMat : mats.visorMat);
    odoCrystal.castShadow = !isGhost;
    driverProceduralGroup.add(odoCrystal);

    if (!isGhost) {
      odoOrbitGroup = new THREE.Group();
      odoOrbitGroup.position.set(0, 0.56, 0);
      const orbitGeo = track(bakeEmissiveColor(new THREE.SphereGeometry(0.11, 14, 10), '#00ccff', 1.9));
      for (let i = 0; i < 4; i++) {
        const ang = (i / 4) * Math.PI * 2;
        const shard = new THREE.Mesh(orbitGeo, mats.ledGlowMat);
        shard.position.set(Math.cos(ang) * 0.92, Math.sin(ang * 2) * 0.16, Math.sin(ang) * 0.92);
        odoOrbitGroup.add(shard);
      }
      driverProceduralGroup.add(odoOrbitGroup);
    }
  }

  // 4 Sculpted Racing Wheels (sharing 3 template geometries)
  const { tireGeo, rimGeo, ledGeo } = buildWheelTemplateGeometries(rig.wheels, primaryColor, visorColor);
  track(tireGeo);
  track(rimGeo);
  track(ledGeo);

  const wheelOffsets: [number, number, number][] = [
    [-0.94, 0.39, -0.92],
    [0.94, 0.39, -0.92],
    [-0.98, 0.39, 0.90],
    [0.98, 0.39, 0.90],
  ];
  const wheels: THREE.Object3D[] = [];
  const wheelProceduralNodes: THREE.Group[] = [];
  const wheelGlbSlots: THREE.Group[] = [];
  for (const [wx, wy, wz] of wheelOffsets) {
    const wGrp = new THREE.Group();
    const wProc = new THREE.Group();
    const wSlot = new THREE.Group();
    const tireM = new THREE.Mesh(tireGeo, isGhost ? mats.fxMat : mats.rubberMat);
    const rimM = new THREE.Mesh(rimGeo, isGhost ? mats.fxMat : mats.chromeMat);
    const ledM = new THREE.Mesh(ledGeo, isGhost ? mats.fxMat : mats.ledGlowMat);
    tireM.castShadow = !isGhost;
    rimM.castShadow = !isGhost;
    wProc.add(tireM, rimM, ledM);
    wGrp.add(wProc, wSlot);
    wGrp.position.set(wx, wy, wz);
    tiltGroup.add(wGrp);
    wheels.push(wGrp);
    wheelProceduralNodes.push(wProc);
    wheelGlbSlots.push(wSlot);
  }

  // Deployable Custom Glider Wings + Full-Span GLB Glider Slot
  const leftWing = buildWingGroup(-1, rig.wing, primaryColor, visorColor, mats, isGhost, ownedGeos);
  const rightWing = buildWingGroup(1, rig.wing, primaryColor, visorColor, mats, isGhost, ownedGeos);
  leftWing.position.set(-0.35, 1.15, 0.3);
  rightWing.position.set(0.35, 1.15, 0.3);
  leftWing.scale.set(0.01, 0.01, 0.01);
  rightWing.scale.set(0.01, 0.01, 0.01);
  leftWing.visible = false;
  rightWing.visible = false;
  const wingGlbSlot = new THREE.Group();
  wingGlbSlot.position.set(0, 1.15, 0.3);
  wingGlbSlot.scale.set(0.01, 0.01, 0.01);
  wingGlbSlot.visible = false;
  tiltGroup.add(leftWing, rightWing, wingGlbSlot);

  // Smooth Dual Exhaust Afterburner Plumes
  const flamePart = track(
    mergeColoredParts([
      transformed(new THREE.ConeGeometry(0.16, 1.25, 14), '#ff7024', 0, 0, 0.60, Math.PI / 2, 0, 0, 1.9),
      transformed(new THREE.ConeGeometry(0.09, 0.80, 12), '#ffffff', 0, 0, 0.40, Math.PI / 2, 0, 0, 2.2),
    ]),
  );
  const flameMeshes: THREE.Mesh[] = [];
  for (const xOff of [-0.42, 0.42]) {
    const fm = new THREE.Mesh(flamePart, mats.flameMat);
    fm.position.set(xOff, 0.60, 1.52);
    fm.visible = false;
    tiltGroup.add(fm);
    flameMeshes.push(fm);
  }

  // Smooth Slipstream Airflow Streaks
  const slipGeo = track(bakeEmissiveColor(new THREE.ConeGeometry(0.11, 0.95, 12), '#ffffff', 1.6));
  slipGeo.rotateX(-Math.PI / 2);
  const slipstreamMeshes: THREE.Mesh[] = [];
  for (const side of [-1, 1]) {
    const sm = new THREE.Mesh(slipGeo, mats.ledGlowMat);
    sm.position.set(side * 1.05, 0.72, -1.25);
    sm.visible = false;
    tiltGroup.add(sm);
    slipstreamMeshes.push(sm);
  }

  // Ground Contact Shadow & Neon Underglow
  const shadowGeo = track(new THREE.PlaneGeometry(3.3, 4.1));
  shadowGeo.rotateX(-Math.PI / 2);
  const shadow = new THREE.Mesh(shadowGeo, mats.shadowMat);
  shadow.position.y = 0.05;
  shadow.visible = !isGhost;
  root.add(shadow);

  const ugPlane = new THREE.PlaneGeometry(3.4, 4.5);
  ugPlane.rotateX(-Math.PI / 2);
  const ugNonIdx = track(ugPlane.toNonIndexed());
  ugPlane.dispose();
  const ugPos = ugNonIdx.getAttribute('position');
  const ugColors = new Float32Array(ugPos.count * 3);
  const ugCol = new THREE.Color(vehAccent);
  for (let i = 0; i < ugPos.count; i++) {
    ugColors[i * 3] = ugCol.r;
    ugColors[i * 3 + 1] = ugCol.g;
    ugColors[i * 3 + 2] = ugCol.b;
  }
  ugNonIdx.setAttribute('color', new THREE.BufferAttribute(ugColors, 3));
  const underglowMesh = new THREE.Mesh(ugNonIdx, mats.underglowMat);
  underglowMesh.position.y = 0.08;
  underglowMesh.visible = !isGhost;
  root.add(underglowMesh);

  // Subtle Low Ground Headlight Pools (zero obstructive lampshade cones over wheels)
  const beamGeo = track(
    mergeColoredParts([
      transformed(new THREE.PlaneGeometry(0.95, 2.8), '#fff8e6', -0.58, 0.11, -2.55, -Math.PI / 2, 0, 0),
      transformed(new THREE.PlaneGeometry(0.95, 2.8), '#fff8e6', 0.58, 0.11, -2.55, -Math.PI / 2, 0, 0),
    ]),
  );
  const headlightBeams = new THREE.Mesh(beamGeo, mats.underglowMat);
  headlightBeams.visible = false;
  tiltGroup.add(headlightBeams);

  // Ability Halo Ring (smooth 28-segment torus + glowing orbs)
  const abilityRing = new THREE.Group();
  abilityRing.position.set(0, 0.72, 0);
  abilityRing.visible = false;
  const abRingGeo = track(bakeEmissiveColor(new THREE.TorusGeometry(2.25, 0.05, 10, 32), vehAccent, 1.8));
  abRingGeo.rotateX(Math.PI / 2);
  const abOrbGeo = track(bakeEmissiveColor(new THREE.SphereGeometry(0.16, 12, 10), '#fdd600', 2.0));
  const abOrbA = new THREE.Mesh(abOrbGeo, mats.ledGlowMat);
  abOrbA.position.set(2.25, 0.08, 0);
  const abOrbB = new THREE.Mesh(abOrbGeo, mats.ledGlowMat);
  abOrbB.position.set(-2.25, 0.08, 0);
  abilityRing.add(new THREE.Mesh(abRingGeo, mats.ledGlowMat), abOrbA, abOrbB);
  root.add(abilityRing);

  // Crystal-Clear Fresnel Perisai Shield Bubble (never obscures the car inside!)
  const shield = new THREE.Group();
  shield.position.set(0, 0.92, 0);
  shield.visible = false;
  const shieldDomeGeo = track(new THREE.SphereGeometry(1.92, 28, 20));
  const shieldRingGeo = track(bakeEmissiveColor(new THREE.TorusGeometry(1.94, 0.036, 10, 36), '#00ccff', 1.8));
  shieldRingGeo.rotateX(Math.PI / 2);
  shield.add(new THREE.Mesh(shieldDomeGeo, mats.shieldBubbleMat));
  shield.add(new THREE.Mesh(shieldRingGeo, mats.ledGlowMat));
  root.add(shield);

  // Gold Fresnel Mirror Bubble
  const mirrorShell = new THREE.Group();
  mirrorShell.position.set(0, 0.92, 0);
  mirrorShell.visible = false;
  const mirrorDomeGeo = track(new THREE.SphereGeometry(2.02, 28, 20));
  const mirrorRingGeo = track(bakeEmissiveColor(new THREE.TorusGeometry(2.04, 0.042, 10, 36), '#fdd600', 1.9));
  mirrorRingGeo.rotateX(Math.PI / 2);
  mirrorShell.add(new THREE.Mesh(mirrorDomeGeo, mats.mirrorBubbleMat));
  mirrorShell.add(new THREE.Mesh(mirrorRingGeo, mats.ledGlowMat));
  root.add(mirrorShell);

  // Magnet Halo Ring
  const magnetRingGeo = track(bakeEmissiveColor(new THREE.TorusGeometry(2.2, 0.06, 10, 32), '#00ccff', 1.8));
  magnetRingGeo.rotateX(Math.PI / 2);
  const magnetRing = new THREE.Mesh(magnetRingGeo, mats.ledGlowMat);
  magnetRing.position.set(0, 0.45, 0);
  magnetRing.visible = false;
  root.add(magnetRing);

  // Bright Brake Glow Bar
  const brakeLightGeo = track(bakeEmissiveColor(new THREE.CapsuleGeometry(0.055, 0.86, 4, 10), '#ff2442', 2.2));
  brakeLightGeo.rotateZ(Math.PI / 2);
  const brakeLight = new THREE.Mesh(brakeLightGeo, mats.flameMat);
  brakeLight.position.set(0, 0.56, 1.46);
  brakeLight.visible = false;
  tiltGroup.add(brakeLight);

  // Smooth Mini-Turbo Sparks
  const sparkLv1Geo = track(bakeEmissiveColor(new THREE.SphereGeometry(0.18, 12, 10), '#00ccff', 2.0));
  const sparkLv2Geo = track(bakeEmissiveColor(new THREE.ConeGeometry(0.20, 0.48, 10), '#fe8d00', 2.0));
  const sparkLv3Geo = track(bakeEmissiveColor(new THREE.SphereGeometry(0.24, 12, 10), '#fdd600', 2.2));
  const sparkMeshes: THREE.Mesh[] = [];
  const sparkGeos = [sparkLv1Geo, sparkLv2Geo, sparkLv3Geo];
  for (let i = 0; i < 6; i++) {
    const m = new THREE.Mesh(sparkGeos[Math.floor(i / 2)], mats.ledGlowMat);
    m.visible = false;
    tiltGroup.add(m);
    sparkMeshes.push(m);
  }

  const leftTrail = new TrailRibbon(mats.trailMat);
  const rightTrail = new TrailRibbon(mats.trailMat);
  if (!isGhost) {
    trailGroup.add(leftTrail.mesh, rightTrail.mesh);
  }

  const mixes: Partial<Record<'character' | 'kart' | 'glider', THREE.AnimationMixer>> = {};
  const vis: KartVisual = {
    root,
    tiltGroup,
    driverGroup,
    driverProceduralGroup,
    driverGlbSlot,
    chassisProceduralGroup,
    chassisGlbSlot,
    trailGroup,
    steeringWheel,
    canopyMesh,
    coreMesh,
    wheels,
    wheelProceduralNodes,
    wheelGlbSlots,
    integratedFrontWheels: [],
    integratedBackWheels: [],
    integratedFork: null,
    hasIntegratedGlbWheels: false,
    leftWing,
    rightWing,
    wingGlbSlot,
    shadow,
    underglowMesh,
    headlightBeams,
    abilityRing,
    shield,
    mirrorShell,
    magnetRing,
    brakeLight,
    slipstreamMeshes,
    sparkMeshes,
    flameMeshes,
    animMeshes,
    odoCrystal,
    odoOrbitGroup,
    mixers: [],
    leftTrail,
    rightTrail,
    charId,
    vehicleId: resolvedVehicleId,
    driverBaseY: 0.86,
    rig: { ...rig },
    isGhost,
    appliedKeys: { character: '', kart: '', tire: '', glider: '' },
    syncGlbAttachments: (lib: ModelAssetLibrary) => {
      if (isGhost) return;

      const rebuildMixers = () => {
        vis.mixers = Object.values(mixes).filter((m): m is THREE.AnimationMixer => Boolean(m));
      };

      // 1. Driver / Character GLB Slot (defaults to animated CC0 pilots; keeps procedural mascot while loading)
      const charOv = lib.getOverride('character');
      const targetCharId = charOv ?? DEFAULT_CC0_CHARACTER_MODELS[charId] ?? charId;
      const charKey = `glb:${targetCharId}`;
      if (vis.appliedKeys.character !== charKey) {
        driverGlbSlot.clear();
        mixes.character?.stopAllAction();
        delete mixes.character;
        const inst = lib.cloneModel('characters', targetCharId, {
          enableAnimation: true,
          preferredClipNames: ['drive', 'sit', 'idle'],
        });
        if (inst) {
          driverGlbSlot.add(inst.root);
          if (inst.mixer) mixes.character = inst.mixer;
          driverProceduralGroup.visible = false;
          vis.appliedKeys.character = charKey;
        } else {
          driverProceduralGroup.visible = true;
        }
      }

      // 2. Kart Chassis GLB Slot (defaults to curated CC0 racing chassis; procedural mesh while loading)
      const kartOv = lib.getOverride('kart');
      const mountSpec = DEFAULT_CC0_KART_MODELS[resolvedVehicleId];
      const targetKartId = kartOv ?? mountSpec?.modelId ?? resolvedVehicleId;
      const kartKey = `glb:${targetKartId}`;
      if (vis.appliedKeys.kart !== kartKey) {
        chassisGlbSlot.clear();
        vis.integratedFrontWheels = [];
        vis.integratedBackWheels = [];
        vis.integratedFork = null;
        vis.hasIntegratedGlbWheels = false;
        mixes.kart?.stopAllAction();
        delete mixes.kart;

        const inst = lib.cloneModel('karts', targetKartId, { enableAnimation: true });
        if (inst) {
          // Hide built-in driver node on kart-oo* models so the selectable pilot sits cleanly
          const builtInChar = inst.root.getObjectByName('character');
          if (builtInChar) builtInChar.visible = false;

          chassisGlbSlot.add(inst.root);
          if (inst.mixer) mixes.kart = inst.mixer;

          const frontNames = [
            'wheel-front-left',
            'wheel-front-right',
            'wheel-fl',
            'wheel-fr',
            'wheelFrontLeft',
            'wheelFrontRight',
            'wheel-front',
          ];
          const backNames = [
            'wheel-back-left',
            'wheel-back-right',
            'wheel-bl',
            'wheel-br',
            'wheelBackLeft',
            'wheelBackRight',
            'wheel-back',
          ];
          for (const wn of frontNames) {
            const node = inst.root.getObjectByName(wn);
            if (node) vis.integratedFrontWheels.push(node);
          }
          for (const wn of backNames) {
            const node = inst.root.getObjectByName(wn);
            if (node) vis.integratedBackWheels.push(node);
          }
          vis.integratedFork = inst.root.getObjectByName('fork') ?? null;
          vis.hasIntegratedGlbWheels =
            vis.integratedFrontWheels.length > 0 || vis.integratedBackWheels.length > 0;

          const isAltCc0 = Boolean(inst.template.entry.isAlternateCc0 || inst.template.entry.isLocal);
          chassisProceduralGroup.visible = false;
          canopyMesh.visible = false;
          steeringWheel.visible = !isAltCc0;
          coreMesh.visible = !isAltCc0;

          if (kartOv) {
            driverGroup.visible = true;
            driverGlbSlot.scale.setScalar(1);
            if (targetKartId.includes('motorcycle')) {
              vis.driverBaseY = 0.90;
              driverGroup.position.set(0, 0.90, 0.08);
            } else if (targetKartId.includes('truck')) {
              vis.driverBaseY = 0.98;
              driverGroup.position.set(0, 0.98, 0.02);
            } else {
              vis.driverBaseY = 0.86;
              driverGroup.position.set(0, 0.86, 0.14);
            }
          } else if (mountSpec) {
            driverGroup.visible = !mountSpec.hideDriver;
            vis.driverBaseY = mountSpec.driverPos[1];
            driverGroup.position.set(mountSpec.driverPos[0], mountSpec.driverPos[1], mountSpec.driverPos[2]);
            driverGlbSlot.scale.setScalar(mountSpec.driverScale);
          } else {
            driverGroup.visible = true;
            driverGlbSlot.scale.setScalar(1);
            vis.driverBaseY = 0.86;
            driverGroup.position.set(0, 0.86, 0.14);
          }
          vis.appliedKeys.kart = kartKey;
        } else {
          chassisProceduralGroup.visible = true;
          canopyMesh.visible = true;
          steeringWheel.visible = true;
          coreMesh.visible = true;
          driverGroup.visible = true;
          driverGlbSlot.scale.setScalar(1);
          vis.driverBaseY = 0.86;
          driverGroup.position.set(0, 0.86, 0.14);
        }
      }

      // Sync external vs integrated / hover-craft wheel visibility
      const hideWheels = vis.hasIntegratedGlbWheels || vis.appliedKeys.kart.endsWith('quantumnova');
      for (let i = 0; i < wheels.length; i++) {
        wheels[i].visible = !hideWheels;
      }

      // 3. Tires GLB Slot
      const tireOv = lib.getOverride('tire');
      const targetTireId = tireOv ?? DEFAULT_CC0_TIRE_MODELS[rig.wheels] ?? rig.wheels;
      const tireKey = hideWheels ? 'integrated' : `glb:${targetTireId}`;
      if (vis.appliedKeys.tire !== tireKey) {
        for (let i = 0; i < wheelGlbSlots.length; i++) {
          wheelGlbSlots[i].clear();
        }
        if (hideWheels) {
          vis.appliedKeys.tire = tireKey;
        } else {
          let attachedAll = true;
          for (let i = 0; i < wheelGlbSlots.length; i++) {
            const inst = lib.cloneModel('tires', targetTireId, { enableAnimation: false });
            if (inst) {
              wheelGlbSlots[i].add(inst.root);
              wheelProceduralNodes[i].visible = false;
            } else {
              attachedAll = false;
              wheelProceduralNodes[i].visible = true;
            }
          }
          if (attachedAll) {
            vis.appliedKeys.tire = tireKey;
          }
        }
      }

      // 4. Glider GLB Slot
      const gliderOv = lib.getOverride('glider');
      const useGliderGlb = Boolean(gliderOv) || rig.trim === 'signature';
      const gliderKey = useGliderGlb ? `glb:${gliderOv ?? rig.wing}` : 'procedural';
      if (vis.appliedKeys.glider !== gliderKey) {
        wingGlbSlot.clear();
        mixes.glider?.stopAllAction();
        delete mixes.glider;
        if (useGliderGlb) {
          const targetGliderId = gliderOv ?? rig.wing;
          const inst = lib.cloneModel('gliders', targetGliderId, { enableAnimation: true });
          if (inst) {
            wingGlbSlot.add(inst.root);
            if (inst.mixer) mixes.glider = inst.mixer;
            vis.appliedKeys.glider = gliderKey;
          }
        } else {
          vis.appliedKeys.glider = gliderKey;
        }
      }

      rebuildMixers();
    },
    dispose: () => {
      for (const mx of vis.mixers) mx.stopAllAction();
      for (const g of ownedGeos) g.dispose();
      leftTrail.dispose();
      rightTrail.dispose();
    },
  };
  return vis;
}

function animateCharacterLivingParts(
  vis: KartVisual,
  timeSec: number,
  speedRatio: number,
  isBoosting: boolean,
  steerVal: number,
): void {
  vis.driverGroup.rotation.z = -steerVal * 0.20;
  vis.driverGroup.rotation.y = -steerVal * 0.24;
  vis.driverGroup.rotation.x = isBoosting ? -0.15 : -speedRatio * 0.05;
  vis.driverGroup.position.y = vis.driverBaseY + Math.sin(timeSec * 14) * 0.012 * speedRatio;

  if (vis.odoOrbitGroup) {
    vis.odoOrbitGroup.rotation.y = timeSec * (isBoosting ? 5.2 : 2.3);
    vis.odoOrbitGroup.position.y = 0.56 + Math.sin(timeSec * 3.4) * 0.08;
  }

  if (vis.charId === 'ratri' && vis.animMeshes.length >= 3) {
    const freq = 9 + speedRatio * 15;
    const amp = 0.10 + speedRatio * 0.14;
    vis.animMeshes[0].rotation.x = -0.10 + Math.sin(timeSec * freq) * amp;
    vis.animMeshes[0].rotation.y = 0.14 - steerVal * 0.22;
    vis.animMeshes[1].rotation.x = Math.sin(timeSec * freq - 1.1) * amp * 1.15;
    vis.animMeshes[1].rotation.y = Math.cos(timeSec * freq * 0.7) * 0.09;
    vis.animMeshes[2].rotation.x = Math.sin(timeSec * freq - 2.2) * amp * 1.3;
  } else if (vis.charId === 'kirana' && vis.animMeshes.length >= 3) {
    const sway = Math.sin(timeSec * 6.5) * 0.12;
    vis.animMeshes[0].rotation.z = 0.26 + sway;
    vis.animMeshes[1].rotation.z = -0.26 - sway;
    vis.animMeshes[2].rotation.x = Math.sin(timeSec * (8 + speedRatio * 10)) * 0.18;
  } else if (vis.charId === 'tala' && vis.animMeshes.length >= 2) {
    const pulse = 0.7 + (speedRatio * 0.7 + (isBoosting ? 0.85 : 0)) + Math.sin(timeSec * 28) * 0.25;
    vis.animMeshes[0].scale.set(1, 1, Math.max(0.4, pulse));
    vis.animMeshes[1].scale.set(1, 1, Math.max(0.4, pulse));
  } else if (vis.charId === 'gema' && vis.animMeshes.length >= 2) {
    const beat = 1.0 + Math.pow(Math.abs(Math.sin(timeSec * 7.2)), 4) * 0.22;
    vis.animMeshes[0].scale.setScalar(beat);
    vis.animMeshes[1].scale.setScalar(beat);
  } else if (vis.charId === 'bayu' && vis.animMeshes.length >= 1) {
    const pulse = 1.0 + Math.sin(timeSec * 5) * 0.05;
    vis.animMeshes[0].scale.set(pulse, 1, 1);
  } else if (vis.charId === 'surya' && vis.animMeshes.length >= 3) {
    vis.animMeshes[0].rotation.z = timeSec * 1.8;
    const flap = 0.12 * Math.sin(timeSec * (5 + speedRatio * 8));
    vis.animMeshes[1].rotation.z = 0.28 + flap;
    vis.animMeshes[2].rotation.z = -0.28 - flap;
  } else if (vis.charId === 'nirmala' && vis.animMeshes.length >= 3) {
    vis.animMeshes[0].position.y = 1.12 + Math.sin(timeSec * 3.5) * 0.06;
    vis.animMeshes[0].rotation.y = timeSec * 1.5;
    vis.animMeshes[1].rotation.x = Math.sin(timeSec * (7 + speedRatio * 10)) * 0.16;
    vis.animMeshes[2].rotation.x = Math.cos(timeSec * (7 + speedRatio * 10)) * 0.16;
  } else if (vis.charId === 'raka' && vis.animMeshes.length >= 2) {
    const ember = 1.0 + (isBoosting ? 0.18 : 0.06 * Math.sin(timeSec * 9));
    vis.animMeshes[0].scale.setScalar(ember);
    vis.animMeshes[1].scale.setScalar(ember);
  } else if (vis.charId === 'lintang' && vis.animMeshes.length >= 2) {
    vis.animMeshes[0].rotation.y = timeSec * 2.8;
    vis.animMeshes[1].rotation.y = timeSec * 2.8;
  }
}

const _fwd = new THREE.Vector3();
const _kartRight = new THREE.Vector3();
const _zAxis = new THREE.Vector3();
const _basisMat = new THREE.Matrix4();
const _trailCol = new THREE.Color();
const _lEmitter = new THREE.Vector3();
const _rEmitter = new THREE.Vector3();

export function syncKartVisual(
  vis: KartVisual,
  racer: RacerState,
  frameRight: THREE.Vector3,
  frameUp: THREE.Vector3,
  frameTangent: THREE.Vector3,
  timeSec: number,
  colorblindMode: boolean,
  dt = 1 / 60,
): void {
  for (let i = 0; i < vis.mixers.length; i++) {
    vis.mixers[i].update(dt);
  }
  vis.root.position.set(racer.worldX, racer.worldY, racer.worldZ);

  const cosH = Math.cos(racer.headingOffset);
  const sinH = Math.sin(racer.headingOffset);
  _fwd
    .set(0, 0, 0)
    .addScaledVector(frameTangent, cosH)
    .addScaledVector(frameRight, sinH)
    .normalize();
  _kartRight
    .set(0, 0, 0)
    .addScaledVector(frameRight, cosH)
    .addScaledVector(frameTangent, -sinH)
    .normalize();
  _zAxis.copy(_fwd).negate();

  _basisMat.makeBasis(_kartRight, frameUp, _zAxis);
  vis.root.quaternion.setFromRotationMatrix(_basisMat);

  let roll = -racer.steerVisual * 0.14;
  if (racer.isDrifting) {
    roll += -racer.driftDir * 0.18;
  }
  const spinY = racer.spinOutTimer > 0 ? racer.spinOutTimer * 12 : racer.isDrifting ? -racer.driftDir * 0.28 : 0;
  let pitch = racer.rampPitch ?? (racer.isAirborne ? Math.max(-0.35, Math.min(0.38, racer.vy * 0.025)) : 0);
  if (racer.airTrickTimer > 0) {
    const p = 1 - racer.airTrickTimer / 0.48;
    const trickIdx = racer.airTrickCount ?? 1;
    if (trickIdx === 2) {
      pitch += p * Math.PI * 2;
    } else {
      roll += p * Math.PI * 2 * (trickIdx === 3 ? 2 : 1);
    }
  }
  vis.tiltGroup.position.y = racer.suspensionDip ?? 0;
  vis.tiltGroup.rotation.set(pitch, spinY, roll);

  vis.steeringWheel.rotation.y = -racer.steerVisual * 0.55;

  if (vis.hasIntegratedGlbWheels) {
    for (let i = 0; i < vis.integratedFrontWheels.length; i++) {
      const w = vis.integratedFrontWheels[i];
      w.rotation.x = racer.wheelSpin;
      w.rotation.y = -racer.steerVisual * 0.38;
    }
    for (let i = 0; i < vis.integratedBackWheels.length; i++) {
      vis.integratedBackWheels[i].rotation.x = racer.wheelSpin;
    }
    if (vis.integratedFork) {
      vis.integratedFork.rotation.y = -racer.steerVisual * 0.38;
    }
  } else {
    for (let i = 0; i < vis.wheels.length; i++) {
      const w = vis.wheels[i];
      w.rotation.x = -racer.wheelSpin;
      if (i < 2) {
        w.rotation.y = -racer.steerVisual * 0.38;
      }
    }
  }

  const hasGlbWing = vis.wingGlbSlot.children.length > 0;
  if (racer.gliderBlend > 0.02) {
    if (hasGlbWing) {
      vis.leftWing.visible = false;
      vis.rightWing.visible = false;
      vis.wingGlbSlot.visible = true;
      vis.wingGlbSlot.scale.setScalar(racer.gliderBlend);
    } else {
      vis.wingGlbSlot.visible = false;
      vis.leftWing.visible = true;
      vis.rightWing.visible = true;
      vis.leftWing.scale.setScalar(racer.gliderBlend);
      vis.rightWing.scale.setScalar(racer.gliderBlend);
    }
  } else {
    vis.wingGlbSlot.visible = false;
    vis.leftWing.visible = false;
    vis.rightWing.visible = false;
  }

  const isOverdrive = (racer.overdriveTimer ?? 0) > 0;
  const isBoosting = racer.boostTimer > 0;
  const coreScale = 0.88 + (isBoosting ? 0.35 : racer.driftLevel * 0.1) + Math.sin(timeSec * 12) * 0.08;
  vis.coreMesh.scale.setScalar(coreScale);

  for (let i = 0; i < vis.flameMeshes.length; i++) {
    const fm = vis.flameMeshes[i];
    fm.visible = isBoosting;
    if (isBoosting) {
      const flicker = 0.85 + 0.4 * Math.sin(timeSec * 42 + i * 2.1);
      fm.scale.set(1.0, 1.0, flicker * (1 + racer.boostStrength * 1.4) * (isOverdrive ? 1.55 : 1.0));
    }
  }

  const showSlip = racer.slipstreamCharge > 0.15;
  for (let i = 0; i < vis.slipstreamMeshes.length; i++) {
    const sm = vis.slipstreamMeshes[i];
    sm.visible = showSlip;
    if (showSlip) {
      const zShift = -1.1 - ((timeSec * 4 + i * 0.4) % 0.8);
      sm.position.z = zShift;
      sm.scale.setScalar(0.65 + racer.slipstreamCharge * 0.55);
    }
  }

  animateCharacterLivingParts(vis, timeSec, Math.min(1, racer.speed / 60), isBoosting, racer.steerVisual);

  vis.shadow.position.y = -racer.height + 0.06;
  const shadowScale = Math.max(0.45, 1.0 - racer.height * 0.04);
  vis.shadow.scale.set(shadowScale, shadowScale, shadowScale);

  if (vis.underglowMesh.visible) {
    vis.underglowMesh.position.y = -racer.height + 0.08;
    const ugPulse = (isBoosting ? 1.24 : 0.96 + Math.sin(timeSec * 8) * 0.05) * shadowScale;
    vis.underglowMesh.scale.set(ugPulse, 1, ugPulse);
  }
  vis.headlightBeams.visible = racer.activeDimension === 'sirkuit' || racer.activeDimension === 'hampa' || racer.activeDimension === 'kawah';

  const abilityActive = (racer.abilityGlowTimer ?? 0) > 0 || isOverdrive;
  vis.abilityRing.visible = abilityActive;
  if (abilityActive) {
    vis.abilityRing.rotation.y = timeSec * 5.2;
    const s = 0.96 + Math.sin(timeSec * 14) * 0.08;
    vis.abilityRing.scale.setScalar(s);
  }

  vis.shield.visible = racer.shieldTimer > 0;
  if (vis.shield.visible) {
    vis.shield.rotation.y = timeSec * 1.8;
  }

  vis.mirrorShell.visible = (racer.mirrorTimer ?? 0) > 0;
  if (vis.mirrorShell.visible) {
    vis.mirrorShell.rotation.y = -timeSec * 2.4;
  }

  vis.magnetRing.visible = (racer.magnetTimer ?? 0) > 0;
  if (vis.magnetRing.visible) {
    const pulse = 1.0 + Math.sin(timeSec * 9.5) * 0.12;
    vis.magnetRing.scale.set(pulse, 1, pulse);
    vis.magnetRing.rotation.z = timeSec * 4.0;
  }

  vis.brakeLight.visible = Boolean(racer.isBraking);

  for (let i = 0; i < vis.sparkMeshes.length; i++) {
    const m = vis.sparkMeshes[i];
    const lvlGroup = Math.floor(i / 2) + 1;
    const active = (racer.isDrifting && racer.driftLevel >= lvlGroup) || (racer.isSeamGrazing && lvlGroup === 3);
    m.visible = active;
    if (active) {
      const side = i % 2 === 0 ? -1 : 1;
      const jitter = Math.sin(timeSec * 26 + i * 2.1);
      m.position.set(side * (0.88 + jitter * 0.14), 0.35 + Math.abs(jitter) * 0.25, 1.25 + (i % 2) * 0.15);
      const scale = colorblindMode ? 1.2 : 1.0;
      m.scale.setScalar((0.75 + 0.35 * Math.abs(jitter)) * scale);
      m.rotation.z = timeSec * 10 * side;
    }
  }

  const showTrail = (racer.isDrifting && racer.driftLevel > 0) || racer.isSeamGrazing || isBoosting || racer.gliderBlend > 0.25;
  if (isOverdrive) _trailCol.set('#fdd600');
  else if (racer.gliderBlend > 0.25 && !racer.isDrifting) _trailCol.set('#8cf4ff');
  else if (racer.isSeamGrazing) _trailCol.set('#00ccff');
  else if (racer.isDrifting && racer.driftLevel === 3) _trailCol.set('#fdd600');
  else if (racer.isDrifting && racer.driftLevel === 2) _trailCol.set('#fe8d00');
  else if (racer.isDrifting && racer.driftLevel === 1) _trailCol.set('#00aaff');
  else _trailCol.set('#ff8f33');

  if (racer.gliderBlend > 0.25) {
    _lEmitter
      .set(racer.worldX, racer.worldY, racer.worldZ)
      .addScaledVector(frameUp, 1.02)
      .addScaledVector(_kartRight, -1.55)
      .addScaledVector(_fwd, -0.35);
    _rEmitter
      .set(racer.worldX, racer.worldY, racer.worldZ)
      .addScaledVector(frameUp, 1.02)
      .addScaledVector(_kartRight, 1.55)
      .addScaledVector(_fwd, -0.35);
  } else {
    _lEmitter
      .set(racer.worldX, racer.worldY + 0.18, racer.worldZ)
      .addScaledVector(_kartRight, -0.94)
      .addScaledVector(_fwd, -0.95);
    _rEmitter
      .set(racer.worldX, racer.worldY + 0.18, racer.worldZ)
      .addScaledVector(_kartRight, 0.94)
      .addScaledVector(_fwd, -0.95);
  }
  vis.leftTrail.pushSample(showTrail, _lEmitter, _kartRight, _trailCol);
  vis.rightTrail.pushSample(showTrail, _rEmitter, _kartRight, _trailCol);
}

/**
 * Animates a kart directly on the 3D Showroom pedestal for live inspection.
 */
export function syncShowroomKartVisual(
  vis: KartVisual,
  action: ShowroomAction,
  timeSec: number,
  colorblindMode: boolean,
  dt = 1 / 60,
): void {
  for (let i = 0; i < vis.mixers.length; i++) {
    vis.mixers[i].update(dt);
  }
  const hoverY = action === 'glider' ? 0.74 + Math.sin(timeSec * 2.5) * 0.12 : action === 'trick' ? 0.86 : 0.16;
  vis.root.position.set(0, hoverY, 0);
  vis.root.rotation.set(0, 0, 0);

  let roll = 0;
  let yaw = 0;
  let pitch = 0;
  let wheelSpeed = 7;
  let steer = 0;

  if (action === 'drift') {
    yaw = -0.32;
    roll = -0.18;
    steer = 0.75;
    wheelSpeed = 14;
  } else if (action === 'boost') {
    pitch = -0.05;
    wheelSpeed = 24;
  } else if (action === 'glider') {
    pitch = 0.08 + Math.sin(timeSec * 2.5) * 0.06;
    roll = Math.sin(timeSec * 1.8) * 0.12;
    wheelSpeed = 4;
  } else if (action === 'trick') {
    roll = (timeSec * 3.8) % (Math.PI * 2);
    pitch = 0.12;
    wheelSpeed = 10;
  } else if (action === 'ability') {
    pitch = -0.04;
    wheelSpeed = 18;
  }

  vis.tiltGroup.position.y = 0;
  vis.tiltGroup.rotation.set(pitch, yaw, roll);
  vis.shield.visible = false;
  vis.mirrorShell.visible = false;
  vis.magnetRing.visible = false;
  vis.brakeLight.visible = false;
  vis.headlightBeams.visible = action === 'boost' || action === 'ability';
  vis.abilityRing.visible = action === 'ability';
  if (vis.abilityRing.visible) {
    vis.abilityRing.rotation.y = timeSec * 4.5;
    vis.abilityRing.scale.setScalar(0.98 + Math.sin(timeSec * 10) * 0.08);
  }
  if (vis.underglowMesh.visible) {
    vis.underglowMesh.position.y = -hoverY + 0.07;
    vis.underglowMesh.scale.setScalar(action === 'boost' || action === 'ability' ? 1.25 : 1.0);
  }
  vis.steeringWheel.rotation.y = -steer * 0.55;
  if (vis.hasIntegratedGlbWheels) {
    for (let i = 0; i < vis.integratedFrontWheels.length; i++) {
      vis.integratedFrontWheels[i].rotation.x = timeSec * wheelSpeed;
      vis.integratedFrontWheels[i].rotation.y = -steer * 0.4;
    }
    for (let i = 0; i < vis.integratedBackWheels.length; i++) {
      vis.integratedBackWheels[i].rotation.x = timeSec * wheelSpeed;
    }
    if (vis.integratedFork) vis.integratedFork.rotation.y = -steer * 0.4;
  } else {
    for (let i = 0; i < vis.wheels.length; i++) {
      vis.wheels[i].rotation.x = -timeSec * wheelSpeed;
      if (i < 2) vis.wheels[i].rotation.y = -steer * 0.4;
    }
  }

  const showWing = action === 'glider' || action === 'trick';
  const hasGlbWing = vis.wingGlbSlot.children.length > 0;
  if (showWing) {
    if (hasGlbWing) {
      vis.leftWing.visible = false;
      vis.rightWing.visible = false;
      vis.wingGlbSlot.visible = true;
      vis.wingGlbSlot.scale.setScalar(1);
    } else {
      vis.wingGlbSlot.visible = false;
      vis.leftWing.visible = true;
      vis.rightWing.visible = true;
      vis.leftWing.scale.setScalar(1);
      vis.rightWing.scale.setScalar(1);
    }
  } else {
    vis.wingGlbSlot.visible = false;
    vis.leftWing.visible = false;
    vis.rightWing.visible = false;
  }

  const showFlame = action === 'boost' || action === 'drift';
  for (let i = 0; i < vis.flameMeshes.length; i++) {
    const fm = vis.flameMeshes[i];
    fm.visible = showFlame;
    if (showFlame) {
      const flicker = 0.9 + 0.35 * Math.sin(timeSec * 38 + i * 2);
      fm.scale.set(1, 1, action === 'boost' ? flicker * 1.55 : flicker * 0.9);
    }
  }

  vis.coreMesh.scale.setScalar(showFlame ? 1.22 + Math.sin(timeSec * 14) * 0.12 : 0.95);

  for (let i = 0; i < vis.sparkMeshes.length; i++) {
    const m = vis.sparkMeshes[i];
    m.visible = action === 'drift';
    if (action === 'drift') {
      const side = i % 2 === 0 ? -1 : 1;
      const jitter = Math.sin(timeSec * 24 + i * 2);
      m.position.set(side * (0.88 + jitter * 0.12), 0.36 + Math.abs(jitter) * 0.22, 1.25);
      m.scale.setScalar((colorblindMode ? 1.2 : 1.0) * (0.75 + 0.3 * Math.abs(jitter)));
      m.rotation.z = timeSec * 9 * side;
    }
  }

  vis.shadow.position.y = -hoverY + 0.04;
  const sScale = Math.max(0.55, 1.0 - hoverY * 0.18);
  vis.shadow.scale.set(sScale, sScale, sScale);
  animateCharacterLivingParts(vis, timeSec, action === 'boost' ? 1.0 : 0.45, action === 'boost', steer);
}

/**
 * Lightweight PBR material set for headless Node GLTFExporter serialization (zero WebGL/canvas textures).
 */
export function createGlbExportMaterials(): SharedSceneMaterials {
  const mkStd = (roughness: number, metalness: number, emissive = '#000000', emissiveIntensity = 0) =>
    new THREE.MeshStandardMaterial({
      vertexColors: true,
      roughness,
      metalness,
      emissive: new THREE.Color(emissive),
      emissiveIntensity,
    });
  const mkPhys = (roughness: number, metalness: number, clearcoat = 0, opacity = 1) =>
    new THREE.MeshPhysicalMaterial({
      vertexColors: true,
      roughness,
      metalness,
      clearcoat,
      clearcoatRoughness: 0.22,
      transparent: opacity < 1,
      opacity,
    });

  const stdPaint = mkPhys(0.32, 0.12, 0.25);
  const chrome = mkStd(0.24, 0.85);
  const carbon = mkStd(0.58, 0.18);
  const fabric = mkStd(0.84, 0.04);
  const rubber = mkStd(0.88, 0.05);
  const led = new THREE.MeshStandardMaterial({
    vertexColors: true,
    roughness: 0.35,
    metalness: 0.05,
    emissive: new THREE.Color('#44ccff'),
    emissiveIntensity: 0.35,
  });
  const visor = mkPhys(0.18, 0.14, 0.55, 0.85);
  const dummyShader = new THREE.ShaderMaterial();
  const basic = new THREE.MeshBasicMaterial({ vertexColors: true });

  return {
    skyMat: dummyShader,
    roadMat: fabric,
    groundMat: fabric,
    seamMat: basic,
    portalMat: dummyShader,
    canopyMat: visor,
    propMat: mkStd(0.55, 0.15),
    kartMat: stdPaint,
    kartPaintMat: stdPaint,
    chromeMat: chrome,
    carbonMat: carbon,
    fabricMat: fabric,
    rubberMat: rubber,
    ledGlowMat: led as unknown as THREE.MeshBasicMaterial,
    visorMat: visor,
    checkeredMat: fabric,
    boostPadMat: dummyShader,
    hazardMat: dummyShader,
    shadowMat: basic,
    underglowMat: basic,
    fxMat: basic,
    shieldMat: basic,
    shieldBubbleMat: dummyShader,
    mirrorBubbleMat: dummyShader,
    odoMat: led,
    warpTunnelMat: dummyShader,
    waterMat: dummyShader,
    particleMat: dummyShader,
    flameMat: basic,
    trailMat: basic,
  };
}

export function exportDriverGroup(charId: CharacterId, mats: SharedSceneMaterials): THREE.Group {
  const root = new THREE.Group();
  root.name = `driver_${charId}`;
  const ownedGeos: THREE.BufferGeometry[] = [];
  const { driverBuckets, odoCrystalGeo, animDefs } = buildDriverBuckets(charId, DEFAULT_VEHICLE_RIG);
  mergeBucketsToGroup(driverBuckets, root, mats, false, ownedGeos);
  if (odoCrystalGeo) {
    root.add(new THREE.Mesh(odoCrystalGeo, mats.visorMat));
  }
  const animGroups: THREE.Group[] = [];
  for (const ad of animDefs) {
    const grp = new THREE.Group();
    grp.position.set(...ad.pos);
    if (ad.rot) grp.rotation.set(...ad.rot);
    mergeBucketsToGroup(ad.buckets, grp, mats, false, ownedGeos);
    if (ad.parentIndex !== undefined && animGroups[ad.parentIndex]) {
      animGroups[ad.parentIndex].add(grp);
    } else {
      root.add(grp);
    }
    animGroups.push(grp);
  }
  return root;
}

export function exportKartChassisGroup(vehicleId: VehicleId, mats: SharedSceneMaterials): THREE.Group {
  const vDef = VEHICLES[vehicleId] ?? VEHICLES[DEFAULT_VEHICLE_ID];
  const primary = vDef.accentColor;
  const secondary = '#1a2542';
  const visor = '#00e5ff';
  const ownedGeos: THREE.BufferGeometry[] = [];
  const root = new THREE.Group();
  root.name = `kart_${vehicleId}`;
  const chassisBuckets = buildVehicleChassisBuckets(vehicleId, primary, secondary, visor);
  mergeBucketsToGroup(chassisBuckets, root, mats, false, ownedGeos);

  const steeringWheel = buildSteeringWheelGroup(visor, mats, false, ownedGeos);
  steeringWheel.position.set(0, 0.88, -0.34);
  steeringWheel.rotation.x = 0.62;
  root.add(steeringWheel);

  const canopyGeo = bakeVertexColor(
    new THREE.CylinderGeometry(0.45, 0.56, 0.48, 20, 1, true, -Math.PI * 0.36, Math.PI * 0.72),
    '#6ce8ff',
  );
  const canopyMesh = new THREE.Mesh(canopyGeo, mats.canopyMat);
  canopyMesh.position.set(0, 0.80, -0.38);
  canopyMesh.rotation.set(-0.56, Math.PI, 0);
  root.add(canopyMesh);

  const coreGeo = bakeEmissiveColor(new THREE.SphereGeometry(0.22, 16, 12), primary, 1.0);
  const coreMesh = new THREE.Mesh(coreGeo, mats.ledGlowMat);
  coreMesh.position.set(0, 0.64, 1.08);
  root.add(coreMesh);
  return root;
}

export function exportWheelGroup(wheelId: WheelPartId, mats: SharedSceneMaterials): THREE.Group {
  const root = new THREE.Group();
  root.name = `wheel_${wheelId}`;
  const primary = wheelId === 'aero' ? '#3dd6f5' : wheelId === 'prism_grip' ? '#f59e0b' : '#00ccff';
  const { tireGeo, rimGeo, ledGeo } = buildWheelTemplateGeometries(wheelId, primary, '#fdd600');
  root.add(new THREE.Mesh(tireGeo, mats.rubberMat));
  root.add(new THREE.Mesh(rimGeo, mats.chromeMat));
  root.add(new THREE.Mesh(ledGeo, mats.ledGlowMat));
  return root;
}

export function exportGliderGroup(wingId: WingPartId, mats: SharedSceneMaterials): THREE.Group {
  const root = new THREE.Group();
  root.name = `glider_${wingId}`;
  const ownedGeos: THREE.BufferGeometry[] = [];
  const primary = wingId === 'twin_fin' ? '#fb2669' : wingId === 'crystal_halo' ? '#00e5ff' : '#3dd6f5';
  const leftW = buildWingGroup(-1, wingId, primary, '#fdd600', mats, false, ownedGeos);
  const rightW = buildWingGroup(1, wingId, primary, '#fdd600', mats, false, ownedGeos);
  leftW.position.set(-0.35, 0, 0);
  rightW.position.set(0.35, 0, 0);
  root.add(leftW, rightW);
  return root;
}

export function exportProjectileGroup(
  kind: 'pelacak' | 'peluru_pantul' | 'ranjau' | 'jangkar_gravitasi',
  mats: SharedSceneMaterials,
): THREE.Group {
  const root = new THREE.Group();
  root.name = `item_${kind}`;
  if (kind === 'pelacak') {
    const body = mergeColoredParts([
      transformed(new THREE.ConeGeometry(0.46, 1.32, 14), '#ff3b30', 0, 0, -0.5, -Math.PI / 2, 0, 0),
      transformed(new THREE.CylinderGeometry(0.42, 0.42, 0.88, 14), '#1733a1', 0, 0, 0.45, Math.PI / 2, 0, 0),
      transformed(new THREE.BoxGeometry(1.36, 0.1, 0.42), '#fdd600', 0, 0, 0.65),
      transformed(new THREE.BoxGeometry(0.1, 1.36, 0.42), '#fdd600', 0, 0, 0.65),
    ]);
    root.add(new THREE.Mesh(body, mats.kartPaintMat));
  } else if (kind === 'peluru_pantul') {
    const orb = bakeVertexColor(new THREE.SphereGeometry(0.62, 16, 12), '#00ccff');
    const ring = bakeVertexColor(new THREE.TorusGeometry(0.86, 0.08, 8, 22), '#ffffff');
    ring.rotateX(Math.PI * 0.32);
    root.add(new THREE.Mesh(orb, mats.kartPaintMat), new THREE.Mesh(ring, mats.ledGlowMat));
  } else if (kind === 'ranjau') {
    const mine = mergeColoredParts([
      transformed(new THREE.CylinderGeometry(1.0, 1.2, 0.42, 16), '#17224d', 0, 0.21, 0),
      transformed(new THREE.SphereGeometry(0.55, 14, 10), '#fe8d00', 0, 0.55, 0),
    ]);
    root.add(new THREE.Mesh(mine, mats.kartPaintMat));
  } else {
    const ring = bakeVertexColor(new THREE.TorusGeometry(1.8, 0.22, 10, 24), '#fb2669');
    ring.rotateX(Math.PI / 2);
    const core = bakeVertexColor(new THREE.SphereGeometry(0.9, 16, 12), '#00ccff');
    core.translate(0, 1.1, 0);
    root.add(new THREE.Mesh(ring, mats.ledGlowMat), new THREE.Mesh(core, mats.chromeMat));
  }
  return root;
}

export function exportPropGroup(kind: 'blimp' | 'glider_ramp', mats: SharedSceneMaterials): THREE.Group {
  const root = new THREE.Group();
  root.name = `prop_${kind}`;
  if (kind === 'blimp') {
    const hull = mergeColoredParts([
      transformed(new THREE.CapsuleGeometry(3.8, 13.0, 10, 20), '#f8fafc', 0, 0, 0, Math.PI / 2, 0, 0),
      transformed(new THREE.BoxGeometry(1.4, 1.6, 5.4), '#1733a1', 0, -4.1, 0),
      transformed(new THREE.BoxGeometry(0.32, 3.8, 3.2), '#fb2669', 0, 2.2, 6.2),
      transformed(new THREE.BoxGeometry(4.4, 0.32, 3.0), '#fb2669', 0, 0, 6.2),
    ]);
    const leds = mergeColoredParts([
      transformed(new THREE.TorusGeometry(4.0, 0.24, 10, 28), '#00ccff', 0, 0, 0),
      transformed(new THREE.TorusGeometry(4.0, 0.20, 10, 28), '#fdd600', 0, 0, -2.8),
    ]);
    root.add(new THREE.Mesh(hull, mats.propMat), new THREE.Mesh(leds, mats.ledGlowMat));
  } else {
    const rw = 9.4;
    const rLen = 12.0;
    const rH = 2.65;
    const wedgeShape = new THREE.Shape();
    wedgeShape.moveTo(rLen * 0.5, 0);
    wedgeShape.lineTo(-rLen * 0.5, 0);
    wedgeShape.lineTo(-rLen * 0.5, rH);
    wedgeShape.closePath();
    const wedgeRaw = new THREE.ExtrudeGeometry(wedgeShape, { depth: rw, steps: 1, bevelEnabled: false });
    wedgeRaw.translate(0, 0, -rw * 0.5);
    wedgeRaw.rotateY(-Math.PI / 2);
    wedgeRaw.computeVertexNormals();
    const body = mergeColoredParts([
      transformed(wedgeRaw, '#1733a1'),
      transformed(new THREE.CylinderGeometry(0.24, 0.32, 6.2, 12), '#cbd7eb', -4.8, 3.1, -rLen * 0.48),
      transformed(new THREE.CylinderGeometry(0.24, 0.32, 6.2, 12), '#cbd7eb', 4.8, 3.1, -rLen * 0.48),
      transformed(new THREE.TorusGeometry(4.85, 0.26, 10, 26, Math.PI), '#fdd600', 0, 5.8, -rLen * 0.48),
    ]);
    const lip = bakeVertexColor(new THREE.BoxGeometry(rw, 0.22, 0.36), '#fdd600');
    lip.translate(0, rH + 0.06, -rLen * 0.5);
    root.add(new THREE.Mesh(body, mats.propMat), new THREE.Mesh(lip, mats.ledGlowMat));
  }
  return root;
}
