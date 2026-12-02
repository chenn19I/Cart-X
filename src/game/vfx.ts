import * as THREE from 'three';

interface ParticleSlot {
  active: boolean;
  age: number;
  life: number;
  x: number;
  y: number;
  z: number;
  vx: number;
  vy: number;
  vz: number;
  gravity: number;
  size: number;
  rx: number;
  ry: number;
  colorHex: string;
}

const MAX_PARTICLES = 180;
const _dummy = new THREE.Object3D();
const _col = new THREE.Color();

/**
 * Zero-GC pooled low-poly crystal particle system rendered in a single GPU InstancedMesh.
 * Handles drift sparks/dust, ramp landing bursts, ability triggers, character ambient auras, and victory fireworks.
 */
export class PrismParticlePool {
  readonly mesh: THREE.InstancedMesh;
  private readonly geo: THREE.BufferGeometry;
  private readonly mat: THREE.MeshBasicMaterial;
  private readonly slots: ParticleSlot[];
  private cursor = 0;

  constructor() {
    this.geo = new THREE.OctahedronGeometry(0.32, 0);
    this.mat = new THREE.MeshBasicMaterial({
      color: '#ffffff',
      transparent: true,
      opacity: 0.9,
      blending: THREE.AdditiveBlending,
      depthWrite: false,
      toneMapped: false,
    });
    this.mesh = new THREE.InstancedMesh(this.geo, this.mat, MAX_PARTICLES);
    this.mesh.instanceMatrix.setUsage(THREE.DynamicDrawUsage);
    this.mesh.frustumCulled = false;

    this.slots = Array.from({ length: MAX_PARTICLES }, () => ({
      active: false,
      age: 0,
      life: 0.5,
      x: 0,
      y: -999,
      z: 0,
      vx: 0,
      vy: 0,
      vz: 0,
      gravity: 9,
      size: 0,
      rx: 0,
      ry: 0,
      colorHex: '#ffffff',
    }));

    _dummy.position.set(0, -999, 0);
    _dummy.scale.setScalar(0);
    _dummy.updateMatrix();
    _col.set('#ffffff');
    for (let i = 0; i < MAX_PARTICLES; i++) {
      this.mesh.setMatrixAt(i, _dummy.matrix);
      this.mesh.setColorAt(i, _col);
    }
    this.mesh.instanceMatrix.needsUpdate = true;
    if (this.mesh.instanceColor) this.mesh.instanceColor.needsUpdate = true;
  }

  private spawnOne(
    x: number,
    y: number,
    z: number,
    vx: number,
    vy: number,
    vz: number,
    colorHex: string,
    size: number,
    life: number,
    gravity: number,
  ): void {
    const slot = this.slots[this.cursor];
    this.cursor = (this.cursor + 1) % MAX_PARTICLES;

    slot.active = true;
    slot.age = 0;
    slot.life = life;
    slot.x = x;
    slot.y = y;
    slot.z = z;
    slot.vx = vx;
    slot.vy = vy;
    slot.vz = vz;
    slot.gravity = gravity;
    slot.size = size;
    slot.rx = Math.random() * Math.PI * 2;
    slot.ry = Math.random() * Math.PI * 2;
    slot.colorHex = colorHex;
  }

  emitBurst(
    x: number,
    y: number,
    z: number,
    colorHex: string,
    count = 12,
    speed = 11,
    upBias = 6,
    size = 1.0,
    life = 0.52,
    gravity = 16,
  ): void {
    for (let i = 0; i < count; i++) {
      const ang = (i / Math.max(1, count)) * Math.PI * 2 + Math.random() * 0.5;
      const spd = speed * (0.45 + Math.random() * 0.65);
      this.spawnOne(
        x + (Math.random() - 0.5) * 0.4,
        y + Math.random() * 0.35,
        z + (Math.random() - 0.5) * 0.4,
        Math.cos(ang) * spd,
        upBias * (0.6 + Math.random() * 0.7),
        Math.sin(ang) * spd,
        colorHex,
        size * (0.75 + Math.random() * 0.5),
        life * (0.8 + Math.random() * 0.4),
        gravity,
      );
    }
  }

  emitDriftSparks(
    x: number,
    y: number,
    z: number,
    rightX: number,
    rightZ: number,
    fwdX: number,
    fwdZ: number,
    colorHex: string,
    level: 0 | 1 | 2 | 3,
  ): void {
    const count = level >= 2 ? 3 : 2;
    for (let i = 0; i < count; i++) {
      const side = i % 2 === 0 ? -1 : 1;
      const ox = x + rightX * side * 0.88 - fwdX * 1.1;
      const oz = z + rightZ * side * 0.88 - fwdZ * 1.1;
      const col = i === 2 ? '#ffffff' : level === 0 ? '#cbd5e1' : colorHex;
      this.spawnOne(
        ox,
        y + 0.2,
        oz,
        rightX * side * (2.6 + Math.random() * 2.8) - fwdX * (3.8 + Math.random() * 2.2),
        2.5 + Math.random() * 2.6,
        rightZ * side * (2.6 + Math.random() * 2.8) - fwdZ * (3.8 + Math.random() * 2.2),
        col,
        0.52 + level * 0.16,
        0.36,
        12,
      );
    }
  }

  emitWallSparks(x: number, y: number, z: number, inwardX: number, inwardZ: number): void {
    for (let i = 0; i < 8; i++) {
      const col = i % 2 === 0 ? '#fdd600' : '#ff6b35';
      this.spawnOne(
        x + (Math.random() - 0.5) * 0.4,
        y + 0.35 + Math.random() * 0.3,
        z + (Math.random() - 0.5) * 0.4,
        inwardX * (4 + Math.random() * 5) + (Math.random() - 0.5) * 4,
        4.5 + Math.random() * 5.0,
        inwardZ * (4 + Math.random() * 5) + (Math.random() - 0.5) * 4,
        col,
        0.65 + Math.random() * 0.3,
        0.34,
        18,
      );
    }
  }

  emitRampLaunchBurst(x: number, y: number, z: number, fwdX: number, fwdZ: number): void {
    for (let i = 0; i < 16; i++) {
      const ang = (i / 16) * Math.PI * 2;
      const col = i % 2 === 0 ? '#00ccff' : '#fdd600';
      this.spawnOne(
        x + Math.cos(ang) * 1.2,
        y + 0.4,
        z + Math.sin(ang) * 1.2,
        Math.cos(ang) * 5.5 - fwdX * 3.5,
        8.0 + Math.random() * 6.5,
        Math.sin(ang) * 5.5 - fwdZ * 3.5,
        col,
        0.95 + Math.random() * 0.35,
        0.55,
        10,
      );
    }
  }

  emitCharacterAura(x: number, y: number, z: number, colorHex: string, spread = 1.6): void {
    const ang = Math.random() * Math.PI * 2;
    this.spawnOne(
      x + Math.cos(ang) * spread,
      y + 0.5 + Math.random() * 0.8,
      z + Math.sin(ang) * spread,
      Math.cos(ang) * 0.9,
      1.6 + Math.random() * 1.4,
      Math.sin(ang) * 0.9,
      colorHex,
      0.52,
      0.65,
      -1.2,
    );
  }

  update(dt: number): void {
    let dirtyColor = false;
    for (let i = 0; i < MAX_PARTICLES; i++) {
      const p = this.slots[i];
      if (!p.active) {
        _dummy.position.set(0, -999, 0);
        _dummy.scale.setScalar(0);
        _dummy.updateMatrix();
        this.mesh.setMatrixAt(i, _dummy.matrix);
        continue;
      }

      p.age += dt;
      if (p.age >= p.life) {
        p.active = false;
        _dummy.position.set(0, -999, 0);
        _dummy.scale.setScalar(0);
        _dummy.updateMatrix();
        this.mesh.setMatrixAt(i, _dummy.matrix);
        continue;
      }

      p.vy -= p.gravity * dt;
      p.x += p.vx * dt;
      p.y += p.vy * dt;
      p.z += p.vz * dt;
      p.rx += 7.5 * dt;
      p.ry += 6.2 * dt;

      const tNorm = 1 - p.age / p.life;
      _dummy.position.set(p.x, p.y, p.z);
      _dummy.rotation.set(p.rx, p.ry, 0);
      _dummy.scale.setScalar(p.size * tNorm);
      _dummy.updateMatrix();
      this.mesh.setMatrixAt(i, _dummy.matrix);

      _col.set(p.colorHex);
      this.mesh.setColorAt(i, _col);
      dirtyColor = true;
    }

    this.mesh.instanceMatrix.needsUpdate = true;
    if (dirtyColor && this.mesh.instanceColor) {
      this.mesh.instanceColor.needsUpdate = true;
    }
  }

  clear(): void {
    for (let i = 0; i < MAX_PARTICLES; i++) {
      this.slots[i].active = false;
    }
  }

  dispose(): void {
    this.geo.dispose();
    this.mat.dispose();
  }
}
