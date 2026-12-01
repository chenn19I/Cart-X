import * as THREE from 'three';
import { mergeGeometries } from 'three/examples/jsm/utils/BufferGeometryUtils.js';
import { CHARACTERS, DEFAULT_VEHICLE_RIG, resolveRigColors } from '../data/characters';
import { DEFAULT_VEHICLE_ID, VEHICLES } from '../data/vehicles';
import type { CharacterId, RacerState, VehicleId, VehicleRig, WheelPartId, WingPartId } from './types';

export type ShowroomAction = 'idle' | 'drift' | 'boost' | 'glider' | 'trick' | 'ability';

export interface SharedSceneMaterials {
  skyMat: THREE.ShaderMaterial;
  roadMat: THREE.MeshLambertMaterial | THREE.MeshPhongMaterial;
  groundMat: THREE.MeshLambertMaterial | THREE.MeshPhongMaterial;
  seamMat: THREE.MeshBasicMaterial;
  portalMat: THREE.ShaderMaterial;
  canopyMat: THREE.MeshPhongMaterial;
  propMat: THREE.MeshPhongMaterial;
  kartMat: THREE.MeshPhongMaterial;
  boostPadMat: THREE.ShaderMaterial;
  hazardMat: THREE.ShaderMaterial;
  shadowMat: THREE.MeshBasicMaterial;
  underglowMat: THREE.MeshBasicMaterial;
  fxMat: THREE.MeshBasicMaterial;
  shieldMat: THREE.MeshBasicMaterial;
  odoMat: THREE.MeshPhongMaterial;
  warpTunnelMat: THREE.ShaderMaterial;
  waterMat: THREE.ShaderMaterial;
  particleMat: THREE.ShaderMaterial;
  flameMat: THREE.MeshBasicMaterial;
  trailMat: THREE.MeshBasicMaterial;
}

export function bakeVertexColor(geo: THREE.BufferGeometry, hexColor: string | number): THREE.BufferGeometry {
  const nonIdx = geo.index ? geo.toNonIndexed() : geo.clone();
  if (nonIdx.getAttribute('uv')) {
    nonIdx.deleteAttribute('uv');
  }
  if (!nonIdx.getAttribute('normal')) {
    nonIdx.computeVertexNormals();
  }
  const pos = nonIdx.getAttribute('position');
  const colors = new Float32Array(pos.count * 3);
  const col = new THREE.Color(hexColor);
  for (let i = 0; i < pos.count; i++) {
    colors[i * 3] = col.r;
    colors[i * 3 + 1] = col.g;
    colors[i * 3 + 2] = col.b;
  }
  nonIdx.setAttribute('color', new THREE.BufferAttribute(colors, 3));
  return nonIdx;
}

export function mergeColoredParts(parts: THREE.BufferGeometry[]): THREE.BufferGeometry {
  const merged = mergeGeometries(parts, false);
  for (const p of parts) p.dispose();
  if (!merged) {
    return bakeVertexColor(new THREE.BoxGeometry(1, 1, 1), '#ffffff');
  }
  merged.computeVertexNormals();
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
): THREE.BufferGeometry {
  const g = bakeVertexColor(geo, color);
  geo.dispose();
  if (rx !== 0) g.rotateX(rx);
  if (ry !== 0) g.rotateY(ry);
  if (rz !== 0) g.rotateZ(rz);
  if (x !== 0 || y !== 0 || z !== 0) g.translate(x, y, z);
  return g;
}

interface AnimPartDef {
  geo: THREE.BufferGeometry;
  pos: [number, number, number];
  rot?: [number, number, number];
  parentIndex?: number; // allow chained articulation (e.g. 3-segment scarf)
}

/**
 * Sculpts one of 15 unique low-poly Prisma Datar vehicle chassis (facing -Z forward).
 */
function buildVehicleChassisParts(
  vehicleId: VehicleId,
  pCol: string,
  sCol: string,
  vCol: string,
): THREE.BufferGeometry[] {
  const parts: THREE.BufferGeometry[] = [];
  const vehAccent = VEHICLES[vehicleId]?.accentColor ?? vCol;

  // === SHARED STRUCTURAL ENGINEERING ===
  parts.push(transformed(new THREE.BoxGeometry(1.42, 0.22, 2.75), sCol, 0, 0.34, 0.02));
  // Front aerodynamic splitter + vertical endplates
  parts.push(transformed(new THREE.BoxGeometry(1.66, 0.08, 0.62), '#141923', 0, 0.24, -1.34));
  parts.push(transformed(new THREE.BoxGeometry(0.07, 0.24, 0.44), vehAccent, -0.82, 0.31, -1.36));
  parts.push(transformed(new THREE.BoxGeometry(0.07, 0.24, 0.44), vehAccent, 0.82, 0.31, -1.36));
  // Side pods + recessed intake + luminous neon side-skirt rails
  parts.push(transformed(new THREE.BoxGeometry(0.42, 0.26, 1.62), pCol, -0.84, 0.44, 0.08, 0, 0, 0.08));
  parts.push(transformed(new THREE.BoxGeometry(0.42, 0.26, 1.62), pCol, 0.84, 0.44, 0.08, 0, 0, -0.08));
  parts.push(transformed(new THREE.BoxGeometry(0.06, 0.07, 1.48), vehAccent, -1.06, 0.35, 0.08));
  parts.push(transformed(new THREE.BoxGeometry(0.06, 0.07, 1.48), vehAccent, 1.06, 0.35, 0.08));
  parts.push(transformed(new THREE.BoxGeometry(0.28, 0.16, 0.14), '#0c1018', -0.86, 0.45, -0.68));
  parts.push(transformed(new THREE.BoxGeometry(0.28, 0.16, 0.14), '#0c1018', 0.86, 0.45, -0.68));

  // Exposed 4-corner double-wishbone suspension arms & spring shock struts
  const suspCoords: [number, number, number][] = [
    [-0.76, 0.38, -0.86],
    [0.76, 0.38, -0.86],
    [-0.78, 0.38, 0.86],
    [0.78, 0.38, 0.86],
  ];
  for (const [sx, sy, sz] of suspCoords) {
    const sign = Math.sign(sx);
    parts.push(transformed(new THREE.BoxGeometry(0.48, 0.06, 0.11), '#8e9bae', sx * 0.88, sy - 0.04, sz));
    parts.push(transformed(new THREE.BoxGeometry(0.46, 0.05, 0.09), '#68758a', sx * 0.86, sy + 0.08, sz, 0, 0, -sign * 0.12));
    parts.push(transformed(new THREE.CylinderGeometry(0.055, 0.055, 0.34, 6), vehAccent, sx * 0.72, sy + 0.18, sz, 0, 0, sign * 0.42));
  }

  // Cockpit cowling, illuminated telemetry dash, twin headlights, bucket seat & 3-strake rear diffuser
  parts.push(transformed(new THREE.BoxGeometry(1.04, 0.12, 0.36), '#171e2b', 0, 0.70, -0.44, 0.35, 0, 0));
  parts.push(transformed(new THREE.BoxGeometry(0.48, 0.06, 0.06), vehAccent, 0, 0.76, -0.34));
  parts.push(transformed(new THREE.CylinderGeometry(0.05, 0.05, 0.42, 6), '#9aa8bd', 0, 0.78, -0.36, 0.65, 0, 0));
  parts.push(transformed(new THREE.BoxGeometry(0.24, 0.11, 0.12), '#FFF8E6', -0.58, 0.48, -1.38));
  parts.push(transformed(new THREE.BoxGeometry(0.24, 0.11, 0.12), '#FFF8E6', 0.58, 0.48, -1.38));

  parts.push(transformed(new THREE.BoxGeometry(0.74, 0.70, 0.20), '#151b26', 0, 0.82, 0.50, -0.22, 0, 0));
  parts.push(transformed(new THREE.BoxGeometry(0.14, 0.48, 0.26), pCol, -0.34, 0.74, 0.44, -0.22, 0, 0));
  parts.push(transformed(new THREE.BoxGeometry(0.14, 0.48, 0.26), pCol, 0.34, 0.74, 0.44, -0.22, 0, 0));
  parts.push(transformed(new THREE.BoxGeometry(1.26, 0.28, 0.28), '#151a24', 0, 0.40, 1.34));
  // Triple rear diffuser strakes & glowing tail markers
  for (const dfX of [-0.34, 0, 0.34]) {
    parts.push(transformed(new THREE.BoxGeometry(0.06, 0.24, 0.26), '#293347', dfX, 0.28, 1.40));
  }
  parts.push(transformed(new THREE.BoxGeometry(0.28, 0.08, 0.08), vehAccent, -0.50, 0.50, 1.46));
  parts.push(transformed(new THREE.BoxGeometry(0.28, 0.08, 0.08), vehAccent, 0.50, 0.50, 1.46));

  parts.push(transformed(new THREE.CylinderGeometry(0.28, 0.34, 0.36, 6), '#202838', 0, 0.62, 1.04, Math.PI / 2, 0, 0));
  for (const exX of [-0.42, 0.42]) {
    parts.push(transformed(new THREE.CylinderGeometry(0.125, 0.155, 0.60, 6), '#b8c6db', exX, 0.56, 1.24, Math.PI / 2 - 0.18, 0, 0));
    parts.push(transformed(new THREE.CylinderGeometry(0.135, 0.135, 0.08, 6), vehAccent, exX, 0.59, 1.48, Math.PI / 2 - 0.18, 0, 0));
    parts.push(transformed(new THREE.CylinderGeometry(0.08, 0.08, 0.08, 6), '#090c12', exX, 0.60, 1.52, Math.PI / 2 - 0.18, 0, 0));
  }

  // === 15 DISTINCT VEHICLE SILHOUETTES ===
  switch (vehicleId) {
    case 'belati_fajar':
      parts.push(transformed(new THREE.ConeGeometry(0.84, 2.40, 5), pCol, 0, 0.54, -0.48, -Math.PI / 2, Math.PI / 5, 0));
      parts.push(transformed(new THREE.BoxGeometry(1.78, 0.10, 0.38), sCol, 0, 0.35, -1.52));
      parts.push(transformed(new THREE.BoxGeometry(0.08, 0.36, 0.46), vehAccent, -0.84, 0.46, -1.52));
      parts.push(transformed(new THREE.BoxGeometry(0.08, 0.36, 0.46), vehAccent, 0.84, 0.46, -1.52));
      // Dual swept front canards & split swan-neck GT wing
      parts.push(transformed(new THREE.BoxGeometry(0.32, 0.05, 0.24), vehAccent, -0.78, 0.58, -1.04, 0, -0.3, 0.18));
      parts.push(transformed(new THREE.BoxGeometry(0.32, 0.05, 0.24), vehAccent, 0.78, 0.58, -1.04, 0, 0.3, -0.18));
      parts.push(transformed(new THREE.BoxGeometry(0.10, 0.56, 0.32), sCol, -0.52, 0.82, 1.08));
      parts.push(transformed(new THREE.BoxGeometry(0.10, 0.56, 0.32), sCol, 0.52, 0.82, 1.08));
      parts.push(transformed(new THREE.BoxGeometry(1.88, 0.10, 0.48), pCol, 0, 1.10, 1.14, 0.16, 0, 0));
      break;
    case 'benteng_surya':
      parts.push(transformed(new THREE.BoxGeometry(1.94, 0.56, 2.38), pCol, 0, 0.66, -0.06));
      parts.push(transformed(new THREE.BoxGeometry(2.18, 0.40, 0.58), sCol, 0, 0.56, -1.22));
      parts.push(transformed(new THREE.BoxGeometry(0.28, 0.26, 0.22), vehAccent, -0.74, 0.58, -1.50));
      parts.push(transformed(new THREE.BoxGeometry(0.28, 0.26, 0.22), vehAccent, 0.74, 0.58, -1.50));
      parts.push(transformed(new THREE.BoxGeometry(1.40, 0.16, 0.18), '#dce6f5', 0, 0.68, -1.54));
      parts.push(transformed(new THREE.BoxGeometry(0.16, 0.84, 0.16), '#9aa8bd', -0.80, 1.12, 0.62));
      parts.push(transformed(new THREE.BoxGeometry(0.16, 0.84, 0.16), '#9aa8bd', 0.80, 1.12, 0.62));
      parts.push(transformed(new THREE.BoxGeometry(1.78, 0.14, 0.18), vehAccent, 0, 1.50, 0.62));
      break;
    case 'sayap_seruling':
      parts.push(transformed(new THREE.CylinderGeometry(0.50, 0.80, 2.45, 6), pCol, 0, 0.62, -0.26, Math.PI / 2, 0, 0));
      parts.push(transformed(new THREE.CylinderGeometry(0.22, 0.34, 2.02, 6), sCol, -0.80, 0.52, -0.26, Math.PI / 2, 0, 0));
      parts.push(transformed(new THREE.CylinderGeometry(0.22, 0.34, 2.02, 6), sCol, 0.80, 0.52, -0.26, Math.PI / 2, 0, 0));
      parts.push(transformed(new THREE.BoxGeometry(1.52, 0.12, 0.66), sCol, 0, 0.90, 1.04));
      parts.push(transformed(new THREE.BoxGeometry(0.12, 0.66, 0.72), vehAccent, 0, 1.12, 1.06, -0.25, 0, 0));
      parts.push(transformed(new THREE.BoxGeometry(0.42, 0.06, 0.42), vehAccent, -0.82, 0.86, 0.96, 0, -0.2, 0.32));
      parts.push(transformed(new THREE.BoxGeometry(0.42, 0.06, 0.42), vehAccent, 0.82, 0.86, 0.96, 0, 0.2, -0.32));
      break;
    case 'roket_kilat':
      parts.push(transformed(new THREE.BoxGeometry(1.34, 0.44, 1.98), pCol, 0, 0.58, -0.05));
      parts.push(transformed(new THREE.ConeGeometry(0.68, 1.28, 4), pCol, 0, 0.58, -1.34, -Math.PI / 2, Math.PI / 4, 0));
      parts.push(transformed(new THREE.BoxGeometry(1.52, 0.09, 0.30), vehAccent, 0, 0.90, 1.02, 0.22, 0, 0));
      parts.push(transformed(new THREE.CylinderGeometry(0.19, 0.30, 0.82, 6), sCol, -0.52, 0.72, 1.14, Math.PI / 2, 0, 0));
      parts.push(transformed(new THREE.CylinderGeometry(0.19, 0.30, 0.82, 6), sCol, 0.52, 0.72, 1.14, Math.PI / 2, 0, 0));
      parts.push(transformed(new THREE.CylinderGeometry(0.16, 0.25, 0.68, 6), vehAccent, 0, 0.86, 1.24, Math.PI / 2, 0, 0));
      parts.push(transformed(new THREE.TorusGeometry(0.24, 0.04, 4, 8), '#FFF6DA', 0, 0.86, 1.50));
      break;
    case 'gema_pulsator':
      parts.push(transformed(new THREE.BoxGeometry(1.58, 0.50, 2.28), sCol, 0, 0.62, -0.05));
      parts.push(transformed(new THREE.BoxGeometry(1.18, 0.28, 0.92), pCol, 0, 0.78, -0.68));
      parts.push(transformed(new THREE.BoxGeometry(0.18, 0.09, 0.64), vehAccent, -0.34, 0.95, -0.72));
      parts.push(transformed(new THREE.BoxGeometry(0.18, 0.09, 0.64), '#FFF6DA', 0.00, 0.95, -0.72));
      parts.push(transformed(new THREE.BoxGeometry(0.18, 0.09, 0.64), vehAccent, 0.34, 0.95, -0.72));
      parts.push(transformed(new THREE.CylinderGeometry(0.24, 0.28, 0.80, 6), pCol, -0.58, 0.76, 1.02, Math.PI / 2, 0, 0));
      parts.push(transformed(new THREE.CylinderGeometry(0.24, 0.28, 0.80, 6), pCol, 0.58, 0.76, 1.02, Math.PI / 2, 0, 0));
      parts.push(transformed(new THREE.BoxGeometry(0.10, 0.44, 0.56), vehAccent, -0.74, 0.88, 0.86, 0, 0, -0.22));
      parts.push(transformed(new THREE.BoxGeometry(0.10, 0.44, 0.56), vehAccent, 0.74, 0.88, 0.86, 0, 0, 0.22));
      break;
    case 'prisma_monolit':
      parts.push(transformed(new THREE.OctahedronGeometry(0.95, 0), sCol, 0, 0.56, -0.28, 0, Math.PI / 4, 0));
      parts.push(transformed(new THREE.BoxGeometry(1.36, 0.24, 1.92), sCol, 0, 0.50, 0.10));
      parts.push(transformed(new THREE.ConeGeometry(0.20, 1.08, 4), vehAccent, -0.58, 0.58, -1.32, -Math.PI / 2, 0, 0));
      parts.push(transformed(new THREE.ConeGeometry(0.20, 1.08, 4), vehAccent, 0.58, 0.58, -1.32, -Math.PI / 2, 0, 0));
      parts.push(transformed(new THREE.TorusGeometry(0.95, 0.06, 4, 6), vehAccent, 0, 0.80, 1.08));
      break;
    case 'kereta_mentari':
      parts.push(transformed(new THREE.ConeGeometry(0.92, 1.9, 6), vehAccent, 0, 0.58, -0.68, -Math.PI / 2, 0, 0));
      parts.push(transformed(new THREE.BoxGeometry(1.66, 0.26, 1.85), pCol, 0, 0.52, 0.12));
      parts.push(transformed(new THREE.BoxGeometry(0.80, 0.08, 0.56), vehAccent, -0.88, 0.68, 0.72, 0, -0.35, 0.42));
      parts.push(transformed(new THREE.BoxGeometry(0.80, 0.08, 0.56), vehAccent, 0.88, 0.68, 0.72, 0, 0.35, -0.42));
      parts.push(transformed(new THREE.OctahedronGeometry(0.30, 0), '#FFF6DA', 0, 0.78, -1.30));
      parts.push(transformed(new THREE.ConeGeometry(0.18, 0.75, 4), '#FFB703', 0, 0.96, 1.18, Math.PI / 3, 0, 0));
      break;
    case 'teratai_es':
      parts.push(transformed(new THREE.CylinderGeometry(0.88, 1.12, 0.32, 6), sCol, 0, 0.48, -0.2));
      parts.push(transformed(new THREE.ConeGeometry(0.62, 1.35, 5), vehAccent, -0.52, 0.56, -0.92, -Math.PI / 2, 0, -0.22));
      parts.push(transformed(new THREE.ConeGeometry(0.62, 1.35, 5), vehAccent, 0.52, 0.56, -0.92, -Math.PI / 2, 0, 0.22));
      parts.push(transformed(new THREE.BoxGeometry(1.88, 0.10, 0.38), pCol, 0, 0.96, 1.12));
      parts.push(transformed(new THREE.OctahedronGeometry(0.24, 0), '#E0FFFF', -0.92, 1.02, 1.12));
      parts.push(transformed(new THREE.OctahedronGeometry(0.24, 0), '#E0FFFF', 0.92, 1.02, 1.12));
      break;
    case 'palu_kaldera':
      parts.push(transformed(new THREE.BoxGeometry(1.86, 0.46, 2.15), sCol, 0, 0.62, -0.05));
      parts.push(transformed(new THREE.BoxGeometry(2.00, 0.40, 0.66), pCol, 0, 0.64, -1.16, 0.28, 0, 0));
      parts.push(transformed(new THREE.CylinderGeometry(0.16, 0.20, 0.94, 6), '#2a2224', -0.68, 0.96, 0.84, -0.2, 0, 0.14));
      parts.push(transformed(new THREE.CylinderGeometry(0.16, 0.20, 0.94, 6), '#2a2224', 0.68, 0.96, 0.84, -0.2, 0, -0.14));
      parts.push(transformed(new THREE.BoxGeometry(1.24, 0.14, 0.14), vehAccent, 0, 0.86, -1.04));
      parts.push(transformed(new THREE.OctahedronGeometry(0.22, 0), '#FF6B35', -0.72, 1.44, 0.94));
      parts.push(transformed(new THREE.OctahedronGeometry(0.22, 0), '#FF6B35', 0.72, 1.44, 0.94));
      break;
    case 'bintang_orbit':
      parts.push(transformed(new THREE.ConeGeometry(0.66, 2.88, 4), sCol, 0, 0.55, -0.42, -Math.PI / 2, Math.PI / 4, 0));
      parts.push(transformed(new THREE.BoxGeometry(1.92, 0.08, 0.42), vehAccent, 0, 0.48, -0.82));
      parts.push(transformed(new THREE.BoxGeometry(0.12, 0.68, 0.58), pCol, -0.58, 0.86, 1.04, 0, 0, -0.25));
      parts.push(transformed(new THREE.BoxGeometry(0.12, 0.68, 0.58), pCol, 0.58, 0.86, 1.04, 0, 0, 0.25));
      parts.push(transformed(new THREE.TorusGeometry(0.76, 0.06, 4, 12), '#F0E442', 0, 0.92, 1.06, Math.PI / 2, 0, 0));
      break;
    case 'cakar_terumbu':
      parts.push(transformed(new THREE.CylinderGeometry(0.56, 0.84, 1.98, 6), pCol, 0, 0.56, -0.08, Math.PI / 2, 0, 0));
      parts.push(transformed(new THREE.ConeGeometry(0.24, 1.28, 4), vehAccent, -0.56, 0.50, -1.36, -Math.PI / 2, 0, 0.20));
      parts.push(transformed(new THREE.ConeGeometry(0.24, 1.28, 4), vehAccent, 0.56, 0.50, -1.36, -Math.PI / 2, 0, -0.20));
      parts.push(transformed(new THREE.BoxGeometry(1.66, 0.10, 0.42), vehAccent, 0, 0.94, 1.06));
      parts.push(transformed(new THREE.BoxGeometry(0.12, 0.52, 0.36), sCol, -0.78, 0.80, 1.02));
      parts.push(transformed(new THREE.BoxGeometry(0.12, 0.52, 0.36), sCol, 0.78, 0.80, 1.02));
      break;
    case 'kilau_gua':
      parts.push(transformed(new THREE.BoxGeometry(1.18, 0.48, 2.35), sCol, 0, 0.60, -0.10));
      parts.push(transformed(new THREE.ConeGeometry(0.52, 1.42, 5), pCol, 0, 0.62, -1.35, -Math.PI / 2, 0, 0));
      parts.push(transformed(new THREE.OctahedronGeometry(0.34, 0), vehAccent, -0.82, 0.72, 0.34));
      parts.push(transformed(new THREE.OctahedronGeometry(0.34, 0), vehAccent, 0.82, 0.72, 0.34));
      parts.push(transformed(new THREE.BoxGeometry(1.68, 0.08, 0.24), '#CC79A7', 0, 0.74, 0.34));
      break;
    case 'panah_langit':
      parts.push(transformed(new THREE.BoxGeometry(0.94, 0.34, 2.75), pCol, 0, 0.54, -0.26));
      parts.push(transformed(new THREE.ConeGeometry(0.52, 1.18, 4), '#FFF6DA', 0, 0.54, -1.68, -Math.PI / 2, Math.PI / 4, 0));
      parts.push(transformed(new THREE.BoxGeometry(0.14, 0.68, 0.24), sCol, 0, 0.88, 1.08));
      parts.push(transformed(new THREE.BoxGeometry(1.98, 0.08, 0.40), vehAccent, 0, 1.22, 1.12));
      break;
    case 'badai_pasir':
      parts.push(transformed(new THREE.BoxGeometry(1.64, 0.42, 2.24), sCol, 0, 0.62, -0.02));
      parts.push(transformed(new THREE.BoxGeometry(1.42, 0.22, 0.85), pCol, 0, 0.68, -0.78, 0.18, 0, 0));
      parts.push(transformed(new THREE.CylinderGeometry(0.08, 0.08, 1.48, 6), '#9aa8bd', -0.62, 1.04, 0.38, 0.38, 0, 0));
      parts.push(transformed(new THREE.CylinderGeometry(0.08, 0.08, 1.48, 6), '#9aa8bd', 0.62, 1.04, 0.38, 0.38, 0, 0));
      parts.push(transformed(new THREE.BoxGeometry(1.42, 0.16, 0.22), vehAccent, 0, 1.44, 0.06));
      parts.push(transformed(new THREE.CylinderGeometry(0.12, 0.12, 0.16, 6), '#FFF6DA', -0.44, 1.54, 0.02, Math.PI / 2, 0, 0));
      parts.push(transformed(new THREE.CylinderGeometry(0.12, 0.12, 0.16, 6), '#FFF6DA', 0.44, 1.54, 0.02, Math.PI / 2, 0, 0));
      break;
    case 'kuantum_nova':
      parts.push(transformed(new THREE.BoxGeometry(1.44, 0.42, 2.15), sCol, 0, 0.56, -0.10));
      parts.push(transformed(new THREE.ConeGeometry(0.72, 1.14, 6), pCol, 0, 0.56, -1.34, -Math.PI / 2, 0, 0));
      parts.push(transformed(new THREE.TorusGeometry(0.86, 0.09, 5, 14), vehAccent, 0, 0.88, 1.08));
      parts.push(transformed(new THREE.TorusGeometry(0.56, 0.055, 4, 12), '#FFF6DA', 0, 0.88, 1.24));
      break;
  }

  return parts;
}

/**
 * Sculpts one of 10 unique articulated character drivers + animated silhouette parts.
 */
function buildVehicleAndDriverGeometry(
  charId: CharacterId,
  rig: VehicleRig,
  vehicleId: VehicleId,
): {
  chassisGeo: THREE.BufferGeometry;
  driverBodyGeo: THREE.BufferGeometry;
  odoCrystalGeo?: THREE.BufferGeometry;
  animDefs: AnimPartDef[];
} {
  const { primaryColor: pCol, secondaryColor: sCol, visorColor: vCol } = resolveRigColors(charId, rig);
  const cDef = CHARACTERS[charId];
  const dPrimary = rig.trim === 'signature' ? cDef.primaryColor : pCol;
  const dSecond = rig.trim === 'signature' ? cDef.secondaryColor : sCol;
  const dVisor = rig.trim === 'signature' ? cDef.visorColor : vCol;

  const chassisParts = buildVehicleChassisParts(vehicleId, pCol, sCol, vCol);
  const driverParts: THREE.BufferGeometry[] = [];
  const animDefs: AnimPartDef[] = [];

  if (charId === 'odo') {
    const cParts = [
      transformed(new THREE.OctahedronGeometry(0.46, 0), '#ffffff', 0, 0.38, -0.04),
      transformed(new THREE.OctahedronGeometry(0.34, 0), '#ffffff', 0, 0.94, -0.04),
      transformed(new THREE.ConeGeometry(0.17, 0.58, 4), '#ffffff', -0.46, 0.52, 0.12, 0, 0, 0.55),
      transformed(new THREE.ConeGeometry(0.17, 0.58, 4), '#ffffff', 0.46, 0.52, 0.12, 0, 0, -0.55),
      transformed(new THREE.ConeGeometry(0.11, 0.48, 4), '#ffffff', -0.32, 0.32, -0.28, -1.1, 0, -0.25),
      transformed(new THREE.ConeGeometry(0.11, 0.48, 4), '#ffffff', 0.32, 0.32, -0.28, -1.1, 0, 0.25),
    ];
    return {
      chassisGeo: mergeColoredParts(chassisParts),
      driverBodyGeo: mergeColoredParts([transformed(new THREE.BoxGeometry(0.28, 0.16, 0.24), dSecond, 0, 0.10, 0)]),
      odoCrystalGeo: mergeColoredParts(cParts),
      animDefs,
    };
  }

  // Standard articulated driver arms reaching toward steering wheel + shoulder pauldrons & collar rim
  const armWidth = charId === 'bayu' || charId === 'raka' ? 0.15 : 0.11;
  driverParts.push(transformed(new THREE.BoxGeometry(armWidth, armWidth, 0.54), dSecond, -0.32, 0.24, -0.24, 0.35, 0.36, 0));
  driverParts.push(transformed(new THREE.BoxGeometry(armWidth, armWidth, 0.54), dSecond, 0.32, 0.24, -0.24, 0.35, -0.36, 0));
  driverParts.push(transformed(new THREE.BoxGeometry(0.18, 0.12, 0.22), dPrimary, -0.30, 0.40, 0.02, 0, 0, 0.22));
  driverParts.push(transformed(new THREE.BoxGeometry(0.18, 0.12, 0.22), dPrimary, 0.30, 0.40, 0.02, 0, 0, -0.22));
  driverParts.push(transformed(new THREE.TorusGeometry(0.24, 0.035, 4, 8), dVisor, 0, 0.47, 0, Math.PI / 2, 0, 0));
  driverParts.push(transformed(new THREE.BoxGeometry(0.12, 0.11, 0.12), dVisor, -0.18, 0.14, -0.46));
  driverParts.push(transformed(new THREE.BoxGeometry(0.12, 0.11, 0.12), dVisor, 0.18, 0.14, -0.46));

  switch (charId) {
    case 'ratri':
      driverParts.push(transformed(new THREE.CylinderGeometry(0.24, 0.34, 0.58, 6), dSecond, 0, 0.20, 0));
      driverParts.push(transformed(new THREE.OctahedronGeometry(0.34, 0), dPrimary, 0, 0.68, -0.02));
      driverParts.push(transformed(new THREE.BoxGeometry(0.42, 0.14, 0.28), dVisor, 0, 0.68, -0.20));
      animDefs.push({ geo: transformed(new THREE.BoxGeometry(0.25, 0.06, 0.44), dVisor, 0, 0, 0.22), pos: [0.14, 0.48, 0.20], rot: [-0.10, 0.15, 0] });
      animDefs.push({ geo: transformed(new THREE.BoxGeometry(0.22, 0.055, 0.42), dPrimary, 0, 0, 0.21), pos: [0, 0, 0.42], parentIndex: 0 });
      animDefs.push({ geo: transformed(new THREE.BoxGeometry(0.18, 0.05, 0.40), dVisor, 0, 0, 0.20), pos: [0, 0, 0.40], parentIndex: 1 });
      break;
    case 'bayu':
      driverParts.push(transformed(new THREE.BoxGeometry(0.84, 0.60, 0.54), dSecond, 0, 0.34, 0.04));
      driverParts.push(transformed(new THREE.BoxGeometry(0.26, 0.22, 0.34), dPrimary, -0.50, 0.50, 0.04));
      driverParts.push(transformed(new THREE.BoxGeometry(0.26, 0.22, 0.34), dPrimary, 0.50, 0.50, 0.04));
      driverParts.push(transformed(new THREE.DodecahedronGeometry(0.44, 0), dPrimary, 0, 0.88, 0.02));
      animDefs.push({ geo: transformed(new THREE.BoxGeometry(0.60, 0.18, 0.20), dVisor, 0, 0, 0), pos: [0, 0.88, -0.34] });
      break;
    case 'kirana':
      driverParts.push(transformed(new THREE.CylinderGeometry(0.25, 0.35, 0.56, 6), dPrimary, 0, 0.24, 0));
      driverParts.push(transformed(new THREE.IcosahedronGeometry(0.33, 0), dSecond, 0, 0.70, -0.02));
      driverParts.push(transformed(new THREE.BoxGeometry(0.38, 0.12, 0.25), dVisor, 0, 0.70, -0.20));
      animDefs.push({ geo: transformed(new THREE.ConeGeometry(0.09, 0.88, 4), dVisor, 0, 0.42, 0), pos: [-0.22, 0.88, 0.10], rot: [-0.58, 0, 0.28] });
      animDefs.push({ geo: transformed(new THREE.ConeGeometry(0.09, 0.88, 4), dVisor, 0, 0.42, 0), pos: [0.22, 0.88, 0.10], rot: [-0.58, 0, -0.28] });
      animDefs.push({ geo: transformed(new THREE.BoxGeometry(0.18, 0.05, 0.58), dPrimary, 0, 0, 0.29), pos: [0, 0.56, 0.22] });
      break;
    case 'tala':
      driverParts.push(transformed(new THREE.BoxGeometry(0.48, 0.48, 0.42), dSecond, 0, 0.22, -0.04));
      driverParts.push(transformed(new THREE.BoxGeometry(0.36, 0.40, 0.24), dPrimary, 0, 0.28, 0.28));
      driverParts.push(transformed(new THREE.OctahedronGeometry(0.29, 0), dPrimary, 0, 0.64, -0.06));
      driverParts.push(transformed(new THREE.BoxGeometry(0.36, 0.12, 0.20), dVisor, 0, 0.64, -0.24));
      animDefs.push({ geo: transformed(new THREE.ConeGeometry(0.20, 0.72, 5), '#3DD6F5', 0, 0, 0.34, Math.PI / 2, 0, 0), pos: [-0.52, -0.14, 1.36] });
      animDefs.push({ geo: transformed(new THREE.ConeGeometry(0.20, 0.72, 5), '#3DD6F5', 0, 0, 0.34, Math.PI / 2, 0, 0), pos: [0.52, -0.14, 1.36] });
      break;
    case 'gema':
      driverParts.push(transformed(new THREE.BoxGeometry(0.58, 0.50, 0.48), dPrimary, 0, 0.28, -0.02));
      driverParts.push(transformed(new THREE.BoxGeometry(0.54, 0.38, 0.44), dSecond, 0, 0.76, -0.02));
      driverParts.push(transformed(new THREE.BoxGeometry(0.44, 0.15, 0.08), dVisor, 0, 0.78, -0.25));
      animDefs.push({ geo: transformed(new THREE.ConeGeometry(0.24, 0.46, 6), dVisor, 0, 0, 0, -Math.PI / 2.6, 0, 0.25), pos: [-0.42, 1.00, 0.02] });
      animDefs.push({ geo: transformed(new THREE.ConeGeometry(0.24, 0.46, 6), dVisor, 0, 0, 0, -Math.PI / 2.6, 0, -0.25), pos: [0.42, 1.00, 0.02] });
      break;
    case 'surya':
      driverParts.push(transformed(new THREE.CylinderGeometry(0.28, 0.36, 0.58, 6), dSecond, 0, 0.24, 0));
      driverParts.push(transformed(new THREE.OctahedronGeometry(0.35, 0), dPrimary, 0, 0.72, -0.02));
      driverParts.push(transformed(new THREE.BoxGeometry(0.40, 0.13, 0.26), dVisor, 0, 0.72, -0.20));
      // Sunburst Crown Rays + Shoulder Fins
      animDefs.push({ geo: transformed(new THREE.TorusGeometry(0.36, 0.055, 4, 8), '#FFF3B0', 0, 0, 0), pos: [0, 1.02, 0.06] });
      animDefs.push({ geo: transformed(new THREE.BoxGeometry(0.54, 0.07, 0.24), '#FFB703', -0.25, 0, 0, 0, -0.2, 0.3), pos: [-0.36, 0.46, 0.18] });
      animDefs.push({ geo: transformed(new THREE.BoxGeometry(0.54, 0.07, 0.24), '#FFB703', 0.25, 0, 0, 0, 0.2, -0.3), pos: [0.36, 0.46, 0.18] });
      break;
    case 'nirmala':
      driverParts.push(transformed(new THREE.CylinderGeometry(0.24, 0.38, 0.60, 6), dSecond, 0, 0.22, 0));
      driverParts.push(transformed(new THREE.IcosahedronGeometry(0.32, 0), dPrimary, 0, 0.70, -0.02));
      driverParts.push(transformed(new THREE.BoxGeometry(0.36, 0.12, 0.24), dVisor, 0, 0.70, -0.20));
      // Floating Ice Halo Crown + Twin Ice Ribbon Trails
      animDefs.push({ geo: transformed(new THREE.TorusGeometry(0.32, 0.045, 4, 6), '#E0FFFF', 0, 0, 0, Math.PI / 2, 0, 0), pos: [0, 1.12, -0.02] });
      animDefs.push({ geo: transformed(new THREE.BoxGeometry(0.16, 0.05, 0.68), '#00E5C4', 0, 0, 0.34), pos: [-0.14, 0.48, 0.22] });
      animDefs.push({ geo: transformed(new THREE.BoxGeometry(0.16, 0.05, 0.68), '#E0FFFF', 0, 0, 0.34), pos: [0.14, 0.48, 0.22] });
      break;
    case 'raka':
      driverParts.push(transformed(new THREE.BoxGeometry(0.76, 0.56, 0.52), dSecond, 0, 0.30, 0.02));
      driverParts.push(transformed(new THREE.DodecahedronGeometry(0.38, 0), dPrimary, 0, 0.80, 0));
      driverParts.push(transformed(new THREE.BoxGeometry(0.44, 0.14, 0.24), dVisor, 0, 0.80, -0.24));
      // Forge Horns & Pulsing Vent Packs
      animDefs.push({ geo: transformed(new THREE.ConeGeometry(0.12, 0.54, 4), '#FFD166', 0, 0.24, 0, 0.3, 0, 0.45), pos: [-0.28, 0.96, -0.04] });
      animDefs.push({ geo: transformed(new THREE.ConeGeometry(0.12, 0.54, 4), '#FFD166', 0, 0.24, 0, 0.3, 0, -0.45), pos: [0.28, 0.96, -0.04] });
      break;
    case 'lintang':
      driverParts.push(transformed(new THREE.CylinderGeometry(0.24, 0.35, 0.56, 6), dSecond, 0, 0.22, 0));
      driverParts.push(transformed(new THREE.OctahedronGeometry(0.35, 0), dPrimary, 0, 0.72, -0.02));
      driverParts.push(transformed(new THREE.BoxGeometry(0.38, 0.12, 0.26), dVisor, 0, 0.72, -0.22));
      // Orbiting Celestial Moons + Astrolabe Halo
      animDefs.push({ geo: transformed(new THREE.OctahedronGeometry(0.14, 0), '#3DD6F5', 0.48, 0.12, 0), pos: [0, 0.92, 0] });
      animDefs.push({ geo: transformed(new THREE.OctahedronGeometry(0.14, 0), '#F0E442', -0.48, -0.12, 0), pos: [0, 0.92, 0] });
      break;
  }

  return {
    chassisGeo: mergeColoredParts(chassisParts),
    driverBodyGeo: mergeColoredParts(driverParts),
    animDefs,
  };
}

function buildSteeringWheelGeometry(accentColor: string): THREE.BufferGeometry {
  const rim = transformed(new THREE.CylinderGeometry(0.19, 0.19, 0.045, 8), '#161b26', 0, 0, 0, Math.PI / 2, 0, 0);
  const cross = transformed(new THREE.BoxGeometry(0.32, 0.06, 0.055), '#dce4f2', 0, 0, 0);
  const center = transformed(new THREE.BoxGeometry(0.11, 0.11, 0.07), accentColor, 0, 0, 0.01);
  return mergeColoredParts([rim, cross, center]);
}

function buildWheelGeometry(wheelId: WheelPartId, primaryColor: string, visorColor: string): THREE.BufferGeometry {
  const caliper = transformed(new THREE.BoxGeometry(0.08, 0.16, 0.14), visorColor, 0, 0.08, -0.14);
  if (wheelId === 'aero') {
    const tire = transformed(new THREE.CylinderGeometry(0.39, 0.39, 0.38, 12), '#12151e', 0, 0, 0, 0, 0, Math.PI / 2);
    const dish = transformed(new THREE.CylinderGeometry(0.28, 0.28, 0.40, 8), '#dce4f2', 0, 0, 0, 0, 0, Math.PI / 2);
    const rimStripe = transformed(new THREE.TorusGeometry(0.33, 0.025, 4, 12), primaryColor, 0, 0, 0, 0, Math.PI / 2, 0);
    const ring = transformed(new THREE.CylinderGeometry(0.21, 0.21, 0.42, 8), visorColor, 0, 0, 0, 0, 0, Math.PI / 2);
    const hub = transformed(new THREE.CylinderGeometry(0.09, 0.09, 0.44, 6), primaryColor, 0, 0, 0, 0, 0, Math.PI / 2);
    return mergeColoredParts([tire, dish, rimStripe, ring, hub, caliper]);
  }
  if (wheelId === 'prism_grip') {
    const parts: THREE.BufferGeometry[] = [
      transformed(new THREE.CylinderGeometry(0.38, 0.38, 0.36, 8), '#151820', 0, 0, 0, 0, 0, Math.PI / 2),
      transformed(new THREE.CylinderGeometry(0.22, 0.22, 0.38, 6), '#c4d0e3', 0, 0, 0, 0, 0, Math.PI / 2),
      transformed(new THREE.TorusGeometry(0.30, 0.028, 4, 10), visorColor, 0, 0, 0, 0, Math.PI / 2, 0),
      transformed(new THREE.CylinderGeometry(0.12, 0.12, 0.41, 6), primaryColor, 0, 0, 0, 0, 0, Math.PI / 2),
      caliper,
    ];
    for (let i = 0; i < 6; i++) {
      const a = (i / 6) * Math.PI * 2;
      parts.push(
        transformed(
          new THREE.BoxGeometry(0.30, 0.08, 0.12),
          '#232a38',
          0,
          Math.cos(a) * 0.39,
          Math.sin(a) * 0.39,
          a,
          0,
          0,
        ),
      );
    }
    return mergeColoredParts(parts);
  }
  // Standard Prism wheel
  const tire = transformed(new THREE.CylinderGeometry(0.38, 0.38, 0.34, 10), '#151820', 0, 0, 0, 0, 0, Math.PI / 2);
  const rimOuter = transformed(new THREE.CylinderGeometry(0.24, 0.24, 0.36, 6), '#dce4f2', 0, 0, 0, 0, 0, Math.PI / 2);
  const rimGlow = transformed(new THREE.TorusGeometry(0.29, 0.024, 4, 10), primaryColor, 0, 0, 0, 0, Math.PI / 2, 0);
  const hub = transformed(new THREE.CylinderGeometry(0.11, 0.11, 0.39, 6), visorColor, 0, 0, 0, 0, 0, Math.PI / 2);
  return mergeColoredParts([tire, rimOuter, rimGlow, hub, caliper]);
}

function buildWingGeometry(
  side: -1 | 1,
  wingId: WingPartId,
  primaryColor: string,
  visorColor: string,
): THREE.BufferGeometry {
  if (wingId === 'twin_fin') {
    const upper = transformed(new THREE.BoxGeometry(1.48, 0.07, 0.72), primaryColor, side * 0.78, 0.10, 0.14, 0, side * -0.20, side * 0.10);
    const lower = transformed(new THREE.BoxGeometry(1.22, 0.06, 0.56), '#1f283b', side * 0.65, -0.10, 0.24, 0, side * -0.14, side * 0.04);
    const pod = transformed(new THREE.ConeGeometry(0.16, 0.66, 4), visorColor, side * 1.50, 0.16, 0.30, -Math.PI / 2, 0, 0);
    return mergeColoredParts([upper, lower, pod]);
  }
  if (wingId === 'crystal_halo') {
    const strut = transformed(new THREE.BoxGeometry(0.85, 0.08, 0.24), '#1c2334', side * 0.44, 0, 0.20, 0, side * -0.12, 0);
    const blade1 = transformed(new THREE.OctahedronGeometry(0.36, 0), primaryColor, side * 0.92, 0.06, 0.18, 0.1, side * -0.25, 0.1);
    const blade2 = transformed(new THREE.OctahedronGeometry(0.30, 0), visorColor, side * 1.32, 0.12, 0.36, 0.1, side * -0.35, 0.2);
    const blade3 = transformed(new THREE.ConeGeometry(0.18, 0.68, 4), '#FFF6DA', side * 1.62, 0.18, 0.52, -Math.PI / 2, 0, side * -0.3);
    return mergeColoredParts([strut, blade1, blade2, blade3]);
  }
  // Delta wing
  const wing = transformed(new THREE.BoxGeometry(1.45, 0.08, 0.98), primaryColor, side * 0.76, 0, 0.16, 0, side * -0.22, side * 0.08);
  const edge = transformed(new THREE.BoxGeometry(1.42, 0.09, 0.12), visorColor, side * 0.75, 0.01, -0.28, 0, side * -0.22, side * 0.08);
  const tip = transformed(new THREE.ConeGeometry(0.18, 0.55, 4), '#FFF6DA', side * 1.48, 0.05, 0.38, -Math.PI / 2, 0, side * -0.4);
  return mergeColoredParts([wing, edge, tip]);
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
  trailGroup: THREE.Group;
  steeringWheel: THREE.Mesh;
  canopyMesh: THREE.Mesh;
  coreMesh: THREE.Mesh;
  wheels: THREE.Mesh[];
  leftWing: THREE.Mesh;
  rightWing: THREE.Mesh;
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
  animMeshes: THREE.Mesh[];
  odoCrystal?: THREE.Mesh;
  odoOrbitGroup?: THREE.Group;
  leftTrail: TrailRibbon;
  rightTrail: TrailRibbon;
  charId: CharacterId;
  vehicleId: VehicleId;
  dispose: () => void;
}

export function createKartVisual(
  charId: CharacterId,
  mats: SharedSceneMaterials,
  isGhost = false,
  rig: VehicleRig = DEFAULT_VEHICLE_RIG,
  vehicleId: VehicleId = DEFAULT_VEHICLE_ID,
): KartVisual {
  const resolvedVehicleId = vehicleId ?? CHARACTERS[charId]?.defaultVehicle ?? DEFAULT_VEHICLE_ID;
  const { primaryColor, visorColor } = resolveRigColors(charId, rig);
  const vehAccent = VEHICLES[resolvedVehicleId]?.accentColor ?? visorColor;
  const root = new THREE.Group();
  const tiltGroup = new THREE.Group();
  const driverGroup = new THREE.Group();
  driverGroup.position.set(0, 0.86, 0.14);
  const trailGroup = new THREE.Group();
  root.add(tiltGroup);
  tiltGroup.add(driverGroup);

  const { chassisGeo, driverBodyGeo, odoCrystalGeo, animDefs } = buildVehicleAndDriverGeometry(
    charId,
    rig,
    resolvedVehicleId,
  );
  const bodyMat = isGhost ? mats.fxMat : mats.kartMat;
  const bodyMesh = new THREE.Mesh(chassisGeo, bodyMat);
  bodyMesh.castShadow = !isGhost;
  bodyMesh.receiveShadow = !isGhost;
  tiltGroup.add(bodyMesh);

  const driverMesh = new THREE.Mesh(driverBodyGeo, bodyMat);
  driverMesh.castShadow = !isGhost;
  driverGroup.add(driverMesh);

  // Steering wheel (rotates dynamically with steering) + Translucent Aero Windscreen Canopy
  const steerGeo = buildSteeringWheelGeometry(visorColor);
  const steeringWheel = new THREE.Mesh(steerGeo, bodyMat);
  steeringWheel.position.set(0, 0.88, -0.34);
  steeringWheel.rotation.x = 0.65;
  tiltGroup.add(steeringWheel);

  const canopyGeo = bakeVertexColor(new THREE.CylinderGeometry(0.46, 0.56, 0.52, 6, 1, true, -Math.PI * 0.36, Math.PI * 0.72), '#aee8ff');
  const canopyMesh = new THREE.Mesh(canopyGeo, isGhost ? mats.fxMat : mats.canopyMat);
  canopyMesh.position.set(0, 0.80, -0.40);
  canopyMesh.rotation.set(-0.55, Math.PI, 0);
  tiltGroup.add(canopyMesh);

  // Glowing Rear Prism Reactor Core
  const coreGeo = bakeVertexColor(new THREE.OctahedronGeometry(0.24, 0), visorColor);
  const coreMesh = new THREE.Mesh(coreGeo, isGhost ? mats.fxMat : charId === 'odo' ? mats.odoMat : mats.seamMat);
  coreMesh.position.set(0, 0.64, 1.08);
  tiltGroup.add(coreMesh);

  // Animated living silhouette parts
  const animMeshes: THREE.Mesh[] = [];
  for (const ad of animDefs) {
    const am = new THREE.Mesh(ad.geo, bodyMat);
    am.position.set(...ad.pos);
    if (ad.rot) am.rotation.set(...ad.rot);
    am.castShadow = !isGhost;
    if (ad.parentIndex !== undefined && animMeshes[ad.parentIndex]) {
      animMeshes[ad.parentIndex].add(am);
    } else {
      driverGroup.add(am);
    }
    animMeshes.push(am);
  }

  let odoCrystal: THREE.Mesh | undefined;
  let odoOrbitGroup: THREE.Group | undefined;
  let orbitGeo: THREE.BufferGeometry | undefined;
  if (odoCrystalGeo) {
    odoCrystal = new THREE.Mesh(odoCrystalGeo, isGhost ? mats.fxMat : mats.odoMat);
    odoCrystal.castShadow = !isGhost;
    driverGroup.add(odoCrystal);

    if (!isGhost) {
      odoOrbitGroup = new THREE.Group();
      odoOrbitGroup.position.set(0, 0.56, 0);
      orbitGeo = new THREE.OctahedronGeometry(0.17, 0);
      for (let i = 0; i < 4; i++) {
        const ang = (i / 4) * Math.PI * 2;
        const shard = new THREE.Mesh(orbitGeo, mats.odoMat);
        shard.position.set(Math.cos(ang) * 0.96, Math.sin(ang * 2) * 0.18, Math.sin(ang) * 0.96);
        odoOrbitGroup.add(shard);
      }
      driverGroup.add(odoOrbitGroup);
    }
  }

  // 4 Custom Wheels
  const wheelGeo = buildWheelGeometry(rig.wheels, primaryColor, visorColor);
  const wheelOffsets: [number, number, number][] = [
    [-0.92, 0.38, -0.86],
    [0.92, 0.38, -0.86],
    [-0.96, 0.38, 0.86],
    [0.96, 0.38, 0.86],
  ];
  const wheels: THREE.Mesh[] = [];
  for (const [wx, wy, wz] of wheelOffsets) {
    const w = new THREE.Mesh(wheelGeo, bodyMat);
    w.position.set(wx, wy, wz);
    w.castShadow = !isGhost;
    tiltGroup.add(w);
    wheels.push(w);
  }

  // Deployable Custom Glider Wings
  const lwGeo = buildWingGeometry(-1, rig.wing, primaryColor, visorColor);
  const rwGeo = buildWingGeometry(1, rig.wing, primaryColor, visorColor);
  const leftWing = new THREE.Mesh(lwGeo, bodyMat);
  const rightWing = new THREE.Mesh(rwGeo, bodyMat);
  leftWing.position.set(-0.35, 1.15, 0.3);
  rightWing.position.set(0.35, 1.15, 0.3);
  leftWing.scale.set(0.01, 0.01, 0.01);
  rightWing.scale.set(0.01, 0.01, 0.01);
  leftWing.visible = false;
  rightWing.visible = false;
  leftWing.castShadow = !isGhost;
  rightWing.castShadow = !isGhost;
  tiltGroup.add(leftWing, rightWing);

  // Exhaust Boost Flames (HDR bright dual cones)
  const flamePart = mergeColoredParts([
    transformed(new THREE.ConeGeometry(0.17, 1.22, 5), '#FF6B35', 0, 0, 0.58, Math.PI / 2, 0, 0),
    transformed(new THREE.ConeGeometry(0.095, 0.78, 5), '#FFF6DA', 0, 0, 0.38, Math.PI / 2, 0, 0),
  ]);
  const flameMeshes: THREE.Mesh[] = [];
  for (const xOff of [-0.42, 0.42]) {
    const fm = new THREE.Mesh(flamePart, mats.flameMat);
    fm.position.set(xOff, 0.60, 1.52);
    fm.visible = false;
    tiltGroup.add(fm);
    flameMeshes.push(fm);
  }

  // Slipstream Airflow Chevrons
  const slipGeo = bakeVertexColor(new THREE.ConeGeometry(0.14, 0.9, 4), '#FFF6DA');
  slipGeo.rotateX(-Math.PI / 2);
  const slipstreamMeshes: THREE.Mesh[] = [];
  for (const side of [-1, 1]) {
    const sm = new THREE.Mesh(slipGeo, mats.seamMat);
    sm.position.set(side * 1.05, 0.72, -1.25);
    sm.visible = false;
    tiltGroup.add(sm);
    slipstreamMeshes.push(sm);
  }

  // Soft Radial-Gradient Contact Blob Shadow
  const shadowGeo = new THREE.PlaneGeometry(3.2, 4.0);
  shadowGeo.rotateX(-Math.PI / 2);
  const shadow = new THREE.Mesh(shadowGeo, mats.shadowMat);
  shadow.position.y = 0.05;
  shadow.visible = !isGhost;
  root.add(shadow);

  // Additive Vehicle Neon Underglow Plane
  const ugPlane = new THREE.PlaneGeometry(3.4, 4.5);
  ugPlane.rotateX(-Math.PI / 2);
  const ugNonIdx = ugPlane.toNonIndexed();
  ugPlane.dispose();
  const ugUv = ugNonIdx.getAttribute('uv');
  const ugPos = ugNonIdx.getAttribute('position');
  const ugColors = new Float32Array(ugPos.count * 3);
  const ugCol = new THREE.Color(vehAccent);
  for (let i = 0; i < ugPos.count; i++) {
    ugColors[i * 3] = ugCol.r;
    ugColors[i * 3 + 1] = ugCol.g;
    ugColors[i * 3 + 2] = ugCol.b;
  }
  ugNonIdx.setAttribute('color', new THREE.BufferAttribute(ugColors, 3));
  if (!ugUv) ugNonIdx.computeVertexNormals();
  const underglowMesh = new THREE.Mesh(ugNonIdx, mats.underglowMat);
  underglowMesh.position.y = 0.08;
  underglowMesh.visible = !isGhost;
  root.add(underglowMesh);

  // Twin Forward Headlight Beam Cones
  const beamGeo = mergeColoredParts([
    transformed(new THREE.ConeGeometry(0.55, 2.8, 6, 1, true), '#FFF6DA', -0.58, 0.42, -2.7, -Math.PI / 2, 0, 0),
    transformed(new THREE.ConeGeometry(0.55, 2.8, 6, 1, true), '#FFF6DA', 0.58, 0.42, -2.7, -Math.PI / 2, 0, 0),
  ]);
  const headlightBeams = new THREE.Mesh(beamGeo, mats.fxMat);
  headlightBeams.visible = !isGhost;
  tiltGroup.add(headlightBeams);

  // Vehicle Ability Activation Ring
  const abilityRing = new THREE.Group();
  abilityRing.position.set(0, 0.88, 0);
  abilityRing.visible = false;
  const abRingGeo1 = bakeVertexColor(new THREE.TorusGeometry(2.35, 0.065, 4, 8), vehAccent);
  abRingGeo1.rotateX(Math.PI / 2);
  const abRingGeo2 = bakeVertexColor(new THREE.OctahedronGeometry(0.24, 0), '#FFF6DA');
  const abOrbA = new THREE.Mesh(abRingGeo2, mats.flameMat);
  abOrbA.position.set(2.35, 0.12, 0);
  const abOrbB = new THREE.Mesh(abRingGeo2, mats.flameMat);
  abOrbB.position.set(-2.35, 0.12, 0);
  abilityRing.add(new THREE.Mesh(abRingGeo1, mats.seamMat), abOrbA, abOrbB);
  root.add(abilityRing);

  // Faceted Perisai Shield Dome + Equatorial Ring
  const shield = new THREE.Group();
  shield.position.set(0, 1.0, 0);
  shield.visible = false;
  const shieldDomeGeo = bakeVertexColor(new THREE.IcosahedronGeometry(1.88, 0), '#3DD6F5');
  const shieldRingGeo = bakeVertexColor(new THREE.TorusGeometry(2.05, 0.06, 4, 12), '#FFF6DA');
  shieldRingGeo.rotateX(Math.PI / 2);
  shield.add(new THREE.Mesh(shieldDomeGeo, mats.shieldMat));
  shield.add(new THREE.Mesh(shieldRingGeo, mats.seamMat));
  root.add(shield);

  // Cermin Prisma Mirror Shell (Diamond-Gold Reflective Dome)
  const mirrorShell = new THREE.Group();
  mirrorShell.position.set(0, 1.0, 0);
  mirrorShell.visible = false;
  const mirrorShellGeo = bakeVertexColor(new THREE.OctahedronGeometry(2.08, 1), '#F0E442');
  const mirrorRingGeo = bakeVertexColor(new THREE.TorusGeometry(2.16, 0.07, 4, 10), '#FFFFFF');
  mirrorRingGeo.rotateX(Math.PI / 2);
  mirrorShell.add(new THREE.Mesh(mirrorShellGeo, mats.shieldMat));
  mirrorShell.add(new THREE.Mesh(mirrorRingGeo, mats.seamMat));
  root.add(mirrorShell);

  // Magnet Fragmen Halo Ring (2.25m Cyan/Amber Pulse Ring)
  const magnetRingGeo = bakeVertexColor(new THREE.TorusGeometry(2.25, 0.085, 5, 16), '#3DD6F5');
  magnetRingGeo.rotateX(Math.PI / 2);
  const magnetRing = new THREE.Mesh(magnetRingGeo, mats.seamMat);
  magnetRing.position.set(0, 0.48, 0);
  magnetRing.visible = false;
  root.add(magnetRing);

  // Rear Brake Light Bar
  const brakeLightGeo = bakeVertexColor(new THREE.BoxGeometry(0.92, 0.12, 0.10), '#FF3B30');
  const brakeLight = new THREE.Mesh(brakeLightGeo, mats.flameMat);
  brakeLight.position.set(0, 0.54, 1.40);
  brakeLight.visible = false;
  tiltGroup.add(brakeLight);

  // Mini-Turbo distinct low-poly spark shapes
  const sparkLv1Geo = bakeVertexColor(new THREE.SphereGeometry(0.21, 6, 5), '#56B4E9');
  const sparkLv2Geo = bakeVertexColor(new THREE.ConeGeometry(0.25, 0.56, 4), '#E69F00');
  const sparkLv3Geo = bakeVertexColor(new THREE.OctahedronGeometry(0.33, 0), '#F0E442');
  const sparkMeshes: THREE.Mesh[] = [];
  const sparkGeos = [sparkLv1Geo, sparkLv2Geo, sparkLv3Geo];
  for (let i = 0; i < 6; i++) {
    const m = new THREE.Mesh(sparkGeos[Math.floor(i / 2)], mats.fxMat);
    m.visible = false;
    tiltGroup.add(m);
    sparkMeshes.push(m);
  }

  // Drift / Seam Graze / Boost Light Trails in World Space
  const leftTrail = new TrailRibbon(mats.trailMat);
  const rightTrail = new TrailRibbon(mats.trailMat);
  if (!isGhost) {
    trailGroup.add(leftTrail.mesh, rightTrail.mesh);
  }

  return {
    root,
    tiltGroup,
    driverGroup,
    trailGroup,
    steeringWheel,
    canopyMesh,
    coreMesh,
    wheels,
    leftWing,
    rightWing,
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
    leftTrail,
    rightTrail,
    charId,
    vehicleId: resolvedVehicleId,
    dispose: () => {
      chassisGeo.dispose();
      driverBodyGeo.dispose();
      steerGeo.dispose();
      canopyGeo.dispose();
      coreGeo.dispose();
      odoCrystalGeo?.dispose();
      orbitGeo?.dispose();
      for (const ad of animDefs) ad.geo.dispose();
      wheelGeo.dispose();
      lwGeo.dispose();
      rwGeo.dispose();
      flamePart.dispose();
      slipGeo.dispose();
      shadowGeo.dispose();
      ugNonIdx.dispose();
      beamGeo.dispose();
      abRingGeo1.dispose();
      abRingGeo2.dispose();
      shieldDomeGeo.dispose();
      shieldRingGeo.dispose();
      mirrorShellGeo.dispose();
      mirrorRingGeo.dispose();
      magnetRingGeo.dispose();
      brakeLightGeo.dispose();
      sparkLv1Geo.dispose();
      sparkLv2Geo.dispose();
      sparkLv3Geo.dispose();
      leftTrail.dispose();
      rightTrail.dispose();
    },
  };
}

function animateCharacterLivingParts(
  vis: KartVisual,
  timeSec: number,
  speedRatio: number,
  isBoosting: boolean,
  steerVal: number,
): void {
  // Driver leans into turns and tucks forward during boosts
  vis.driverGroup.rotation.z = -steerVal * 0.16;
  vis.driverGroup.rotation.x = isBoosting ? -0.14 : -speedRatio * 0.04;
  vis.driverGroup.position.y = 0.86 + Math.sin(timeSec * 14) * 0.012 * speedRatio;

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
    vis.animMeshes[0].rotation.z = 0.28 + sway;
    vis.animMeshes[1].rotation.z = -0.28 - sway;
    vis.animMeshes[2].rotation.x = Math.sin(timeSec * (8 + speedRatio * 10)) * 0.18;
  } else if (vis.charId === 'tala' && vis.animMeshes.length >= 2) {
    const pulse = 0.7 + (speedRatio * 0.7 + (isBoosting ? 0.85 : 0)) + Math.sin(timeSec * 28) * 0.25;
    vis.animMeshes[0].scale.set(1, 1, Math.max(0.4, pulse));
    vis.animMeshes[1].scale.set(1, 1, Math.max(0.4, pulse));
  } else if (vis.charId === 'gema' && vis.animMeshes.length >= 2) {
    const beat = 1.0 + Math.pow(Math.abs(Math.sin(timeSec * 7.2)), 4) * 0.28;
    vis.animMeshes[0].scale.setScalar(beat);
    vis.animMeshes[1].scale.setScalar(beat);
  } else if (vis.charId === 'bayu' && vis.animMeshes.length >= 1) {
    const pulse = 1.0 + Math.sin(timeSec * 5) * 0.05;
    vis.animMeshes[0].scale.set(pulse, 1, 1);
  } else if (vis.charId === 'surya' && vis.animMeshes.length >= 3) {
    vis.animMeshes[0].rotation.z = timeSec * 1.8;
    const flap = 0.12 * Math.sin(timeSec * (5 + speedRatio * 8));
    vis.animMeshes[1].rotation.z = 0.3 + flap;
    vis.animMeshes[2].rotation.z = -0.3 - flap;
  } else if (vis.charId === 'nirmala' && vis.animMeshes.length >= 3) {
    vis.animMeshes[0].position.y = 1.12 + Math.sin(timeSec * 3.5) * 0.06;
    vis.animMeshes[0].rotation.z = timeSec * 1.5;
    vis.animMeshes[1].rotation.x = Math.sin(timeSec * (7 + speedRatio * 10)) * 0.16;
    vis.animMeshes[2].rotation.x = Math.cos(timeSec * (7 + speedRatio * 10)) * 0.16;
  } else if (vis.charId === 'raka' && vis.animMeshes.length >= 2) {
    const ember = 1.0 + (isBoosting ? 0.25 : 0.08 * Math.sin(timeSec * 9));
    vis.animMeshes[0].scale.setScalar(ember);
    vis.animMeshes[1].scale.setScalar(ember);
  } else if (vis.charId === 'lintang' && vis.animMeshes.length >= 2) {
    vis.animMeshes[0].rotation.y = timeSec * 2.8;
    vis.animMeshes[1].rotation.y = timeSec * 2.8;
  }
}

// Pre-allocated scratch math objects (Zero per-frame GC churn)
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
): void {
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
  if (racer.airTrickTimer > 0) {
    const p = 1 - racer.airTrickTimer / 0.55;
    roll += p * Math.PI * 2;
  }
  const spinY = racer.spinOutTimer > 0 ? racer.spinOutTimer * 12 : racer.isDrifting ? -racer.driftDir * 0.28 : 0;
  const pitch = racer.isAirborne ? Math.max(-0.35, Math.min(0.35, racer.vy * 0.025)) : 0;
  vis.tiltGroup.position.y = racer.suspensionDip ?? 0;
  vis.tiltGroup.rotation.set(pitch, spinY, roll);

  vis.steeringWheel.rotation.y = -racer.steerVisual * 0.55;

  for (let i = 0; i < vis.wheels.length; i++) {
    const w = vis.wheels[i];
    w.rotation.x = -racer.wheelSpin;
    if (i < 2) {
      w.rotation.y = -racer.steerVisual * 0.38;
    }
  }

  if (racer.gliderBlend > 0.02) {
    vis.leftWing.visible = true;
    vis.rightWing.visible = true;
    vis.leftWing.scale.setScalar(racer.gliderBlend);
    vis.rightWing.scale.setScalar(racer.gliderBlend);
  } else {
    vis.leftWing.visible = false;
    vis.rightWing.visible = false;
  }

  const isBoosting = racer.boostTimer > 0;
  const coreScale = 0.88 + (isBoosting ? 0.35 : racer.driftLevel * 0.1) + Math.sin(timeSec * 12) * 0.08;
  vis.coreMesh.scale.setScalar(coreScale);
  vis.coreMesh.rotation.z = timeSec * (isBoosting ? 6.0 : 2.2);

  for (let i = 0; i < vis.flameMeshes.length; i++) {
    const fm = vis.flameMeshes[i];
    fm.visible = isBoosting;
    if (isBoosting) {
      const flicker = 0.85 + 0.4 * Math.sin(timeSec * 42 + i * 2.1);
      fm.scale.set(1.0, 1.0, flicker * (1 + racer.boostStrength * 1.4));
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
  vis.headlightBeams.visible = racer.activeDimension !== 'base';

  const abilityActive = (racer.abilityGlowTimer ?? 0) > 0;
  vis.abilityRing.visible = abilityActive;
  if (abilityActive) {
    vis.abilityRing.rotation.y = timeSec * 5.2;
    const s = 0.96 + Math.sin(timeSec * 14) * 0.08;
    vis.abilityRing.scale.setScalar(s);
  }

  vis.shield.visible = racer.shieldTimer > 0;
  if (vis.shield.visible) {
    vis.shield.rotation.y = timeSec * 2.2;
    vis.shield.rotation.x = timeSec * 1.4;
  }

  vis.mirrorShell.visible = (racer.mirrorTimer ?? 0) > 0;
  if (vis.mirrorShell.visible) {
    vis.mirrorShell.rotation.y = -timeSec * 3.1;
    vis.mirrorShell.rotation.z = Math.sin(timeSec * 2.5) * 0.16;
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
      m.position.set(side * (0.85 + jitter * 0.14), 0.35 + Math.abs(jitter) * 0.25, 1.25 + (i % 2) * 0.15);
      const scale = colorblindMode ? 1.2 : 1.0;
      m.scale.setScalar((0.75 + 0.35 * Math.abs(jitter)) * scale);
      m.rotation.z = timeSec * 10 * side;
    }
  }

  // Update world-space Drift / Seam Graze / Boost ribbon trails
  const showTrail = (racer.isDrifting && racer.driftLevel > 0) || racer.isSeamGrazing || isBoosting;
  if (racer.isSeamGrazing) _trailCol.set('#3DD6F5');
  else if (racer.isDrifting && racer.driftLevel === 3) _trailCol.set('#F0E442');
  else if (racer.isDrifting && racer.driftLevel === 2) _trailCol.set('#E69F00');
  else if (racer.isDrifting && racer.driftLevel === 1) _trailCol.set('#56B4E9');
  else _trailCol.set('#FF9F43');

  _lEmitter
    .set(racer.worldX, racer.worldY + 0.18, racer.worldZ)
    .addScaledVector(_kartRight, -0.92)
    .addScaledVector(_fwd, -0.95);
  _rEmitter
    .set(racer.worldX, racer.worldY + 0.18, racer.worldZ)
    .addScaledVector(_kartRight, 0.92)
    .addScaledVector(_fwd, -0.95);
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
): void {
  const hoverY = action === 'glider' ? 0.72 + Math.sin(timeSec * 2.5) * 0.12 : action === 'trick' ? 0.85 : 0.16;
  vis.root.position.set(0, hoverY, 0);
  vis.root.rotation.set(0, 0, 0);

  let roll = 0;
  let yaw = 0;
  let pitch = 0;
  let wheelSpeed = 6;
  let steer = 0;

  if (action === 'drift') {
    yaw = -0.32;
    roll = -0.18;
    steer = 0.75;
    wheelSpeed = 14;
  } else if (action === 'boost') {
    pitch = -0.06;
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
  for (let i = 0; i < vis.wheels.length; i++) {
    vis.wheels[i].rotation.x = -timeSec * wheelSpeed;
    if (i < 2) vis.wheels[i].rotation.y = -steer * 0.4;
  }

  const showWing = action === 'glider' || action === 'trick';
  vis.leftWing.visible = showWing;
  vis.rightWing.visible = showWing;
  if (showWing) {
    vis.leftWing.scale.setScalar(1);
    vis.rightWing.scale.setScalar(1);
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

  vis.coreMesh.scale.setScalar(showFlame ? 1.2 + Math.sin(timeSec * 14) * 0.12 : 0.92);
  vis.coreMesh.rotation.z = timeSec * (showFlame ? 5.5 : 2.0);

  for (let i = 0; i < vis.sparkMeshes.length; i++) {
    const m = vis.sparkMeshes[i];
    m.visible = action === 'drift';
    if (action === 'drift') {
      const side = i % 2 === 0 ? -1 : 1;
      const jitter = Math.sin(timeSec * 24 + i * 2);
      m.position.set(side * (0.85 + jitter * 0.12), 0.36 + Math.abs(jitter) * 0.22, 1.25);
      m.scale.setScalar((colorblindMode ? 1.2 : 1.0) * (0.75 + 0.3 * Math.abs(jitter)));
      m.rotation.z = timeSec * 9 * side;
    }
  }

  vis.shadow.position.y = -hoverY + 0.04;
  const sScale = Math.max(0.55, 1.0 - hoverY * 0.18);
  vis.shadow.scale.set(sScale, sScale, sScale);
  animateCharacterLivingParts(vis, timeSec, action === 'boost' ? 1.0 : 0.45, action === 'boost', steer);
}
