import * as THREE from 'three';

export interface SharedRimUniforms {
  uRimColor: { value: THREE.Color };
  uAccentColor: { value: THREE.Color };
  uRimStrength: { value: number };
  uTime: { value: number };
}

/**
 * Generates an HDR studio IBL environment map via PMREMGenerator (zero external HDR files).
 * Combines overhead softboxes, electric cyan/cobalt side strips, warm gold horizon key,
 * and royal cobalt studio dome so clearcoat car paint, chrome rims, and visors gleam cleanly.
 */
export function createStudioEnvironmentMap(renderer: THREE.WebGLRenderer): THREE.Texture {
  const envScene = new THREE.Scene();
  envScene.background = new THREE.Color('#0a1b5c');

  const tempGeos: THREE.BufferGeometry[] = [];
  const tempMats: THREE.Material[] = [];

  const track = <T extends THREE.BufferGeometry>(g: T): T => {
    tempGeos.push(g);
    return g;
  };
  const trackMat = <T extends THREE.Material>(m: T): T => {
    tempMats.push(m);
    return m;
  };

  // Graduated royal cobalt-to-azure ambient bounce dome (BackSide)
  const domeGeo = track(new THREE.SphereGeometry(60, 24, 16));
  const domeMat = trackMat(
    new THREE.ShaderMaterial({
      side: THREE.BackSide,
      uniforms: {},
      vertexShader: /* glsl */ `
        varying vec3 vDir;
        void main() {
          vDir = normalize(position);
          gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0);
        }
      `,
      fragmentShader: /* glsl */ `
        varying vec3 vDir;
        void main() {
          float y = vDir.y;
          vec3 zenith = vec3(0.08, 0.22, 0.72);
          vec3 horizon = vec3(0.18, 0.56, 1.15);
          vec3 nadir = vec3(0.03, 0.06, 0.22);
          vec3 col = y >= 0.0
            ? mix(horizon, zenith, pow(y, 0.65))
            : mix(horizon * 0.6, nadir, pow(-y, 0.55));
          gl_FragColor = vec4(col, 1.0);
        }
      `,
    }),
  );
  envScene.add(new THREE.Mesh(domeGeo, domeMat));

  const addPanel = (
    w: number,
    h: number,
    r: number,
    g: number,
    b: number,
    x: number,
    y: number,
    z: number,
    lookAtZero = true,
  ) => {
    const geo = track(new THREE.PlaneGeometry(w, h));
    const mat = trackMat(
      new THREE.MeshBasicMaterial({
        color: new THREE.Color(r, g, b),
        side: THREE.DoubleSide,
        toneMapped: false,
      }),
    );
    const mesh = new THREE.Mesh(geo, mat);
    mesh.position.set(x, y, z);
    if (lookAtZero) mesh.lookAt(0, 0, 0);
    envScene.add(mesh);
  };

  // Primary overhead studio softboxes for crisp automotive clearcoat highlights
  addPanel(28, 12, 3.4, 3.7, 4.2, 0, 24, 6);
  addPanel(22, 8, 2.8, 3.1, 3.8, -10, 22, -12);

  // Electric SEGA cyan & royal blue side studio kicker strips
  addPanel(30, 6, 0.35, 2.4, 3.6, -26, 6, 0);
  addPanel(30, 6, 0.3, 1.3, 3.4, 26, 8, -4);

  // Championship gold horizon accent strip
  addPanel(26, 4.2, 3.2, 2.5, 0.35, 18, 3.5, 20);

  // Deep royal cobalt floor bounce
  const floorGeo = track(new THREE.CircleGeometry(45, 24));
  floorGeo.rotateX(-Math.PI / 2);
  const floorMat = trackMat(
    new THREE.MeshBasicMaterial({ color: '#081448', toneMapped: false }),
  );
  const floor = new THREE.Mesh(floorGeo, floorMat);
  floor.position.y = -18;
  envScene.add(floor);

  const pmrem = new THREE.PMREMGenerator(renderer);
  const rt = pmrem.fromScene(envScene, 0.035);
  pmrem.dispose();
  for (const g of tempGeos) g.dispose();
  for (const m of tempMats) m.dispose();

  return rt.texture;
}

/**
 * Procedural 512x512 asphalt diffuse & roughness textures (tarmac grain, wheel tracks,
 * dashed white centerline, electric cyan edge rails) with zero external image files.
 */
export function createAsphaltRoadTextures(): {
  map: THREE.CanvasTexture;
  roughnessMap: THREE.CanvasTexture;
  bumpMap: THREE.CanvasTexture;
} {
  const size = 512;
  const colCanvas = document.createElement('canvas');
  colCanvas.width = size;
  colCanvas.height = size;
  const ctx = colCanvas.getContext('2d')!;

  const rghCanvas = document.createElement('canvas');
  rghCanvas.width = size;
  rghCanvas.height = size;
  const rctx = rghCanvas.getContext('2d')!;

  const bmpCanvas = document.createElement('canvas');
  bmpCanvas.width = size;
  bmpCanvas.height = size;
  const bctx = bmpCanvas.getContext('2d')!;

  // Rich dark cobalt-slate asphalt so white dashes, cyan guide lines, and kerbs pop cleanly
  ctx.fillStyle = '#3c4760';
  ctx.fillRect(0, 0, size, size);

  // Base aggregate roughness (~0.66 = rgb 168)
  rctx.fillStyle = 'rgb(168,168,168)';
  rctx.fillRect(0, 0, size, size);

  // Neutral asphalt bump height base
  bctx.fillStyle = 'rgb(128,128,128)';
  bctx.fillRect(0, 0, size, size);

  // Subtle darkened rubberized dual racing-line tracks
  const drawTrackGroove = (cx: number) => {
    const grad = ctx.createLinearGradient(cx - 88, 0, cx + 88, 0);
    grad.addColorStop(0, 'rgba(34, 44, 68, 0)');
    grad.addColorStop(0.5, 'rgba(24, 32, 52, 0.42)');
    grad.addColorStop(1, 'rgba(34, 44, 68, 0)');
    ctx.fillStyle = grad;
    ctx.fillRect(cx - 88, 0, 176, size);

    const rgrad = rctx.createLinearGradient(cx - 88, 0, cx + 88, 0);
    rgrad.addColorStop(0, 'rgba(72, 72, 72, 0)');
    rgrad.addColorStop(0.5, 'rgba(72, 72, 72, 0.92)'); // slick polished wheel path (~0.28)
    rgrad.addColorStop(1, 'rgba(72, 72, 72, 0)');
    rctx.fillStyle = rgrad;
    rctx.fillRect(cx - 88, 0, 176, size);
  };
  drawTrackGroove(size * 0.30);
  drawTrackGroove(size * 0.70);

  // Deterministic asphalt micro-grain speckles (tileable without external noise images)
  let seed = 1337;
  const rand = () => {
    seed = (seed * 16807) % 2147483647;
    return (seed - 1) / 2147483646;
  };
  for (let i = 0; i < 6500; i++) {
    const px = Math.floor(rand() * size);
    const py = Math.floor(rand() * size);
    const v = rand();
    const s = v > 0.85 ? 2 : 1;
    ctx.fillStyle = v > 0.5 ? 'rgba(255,255,255,0.09)' : 'rgba(12,18,36,0.20)';
    ctx.fillRect(px, py, s, s);
    bctx.fillStyle = v > 0.5 ? 'rgb(174,174,174)' : 'rgb(84,84,84)';
    bctx.fillRect(px, py, s, s);
  }

  // Crisp horizontal expansion joints & bump grooves
  ctx.fillStyle = 'rgba(14, 22, 44, 0.22)';
  ctx.fillRect(0, 128, size, 2);
  ctx.fillRect(0, 384, size, 2);
  bctx.fillStyle = 'rgb(70,70,70)';
  bctx.fillRect(0, 128, size, 3);
  bctx.fillRect(0, 384, size, 3);

  // Crisp outer shoulder lines (pure white) + electric cyan inner lane guides
  ctx.fillStyle = '#f4f8ff';
  ctx.fillRect(6, 0, 10, size);
  ctx.fillRect(size - 16, 0, 10, size);

  ctx.fillStyle = '#00e5ff';
  ctx.fillRect(20, 0, 6, size);
  ctx.fillRect(size - 26, 0, 6, size);

  rctx.fillStyle = 'rgb(52,52,52)';
  rctx.fillRect(6, 0, 22, size);
  rctx.fillRect(size - 28, 0, 22, size);

  // Crisp dashed arcade centerline
  ctx.fillStyle = '#ffffff';
  for (let y = 16; y < size; y += 128) {
    ctx.fillRect(size / 2 - 6, y, 12, 76);
    rctx.fillRect(size / 2 - 6, y, 12, 76);
  }

  const map = new THREE.CanvasTexture(colCanvas);
  map.colorSpace = THREE.SRGBColorSpace;
  map.wrapS = THREE.RepeatWrapping;
  map.wrapT = THREE.RepeatWrapping;
  map.anisotropy = 8;

  const roughnessMap = new THREE.CanvasTexture(rghCanvas);
  roughnessMap.wrapS = THREE.RepeatWrapping;
  roughnessMap.wrapT = THREE.RepeatWrapping;
  roughnessMap.anisotropy = 8;

  const bumpMap = new THREE.CanvasTexture(bmpCanvas);
  bumpMap.wrapS = THREE.RepeatWrapping;
  bumpMap.wrapT = THREE.RepeatWrapping;
  bumpMap.anisotropy = 4;

  return { map, roughnessMap, bumpMap };
}

/**
 * Crisp high-contrast racing checkerboard CanvasTexture (zero external binary textures).
 */
export function createCheckeredTexture(
  colorA = '#ffffff',
  colorB = '#0b1433',
  squares = 8,
): THREE.CanvasTexture {
  const size = 256;
  const canvas = document.createElement('canvas');
  canvas.width = size;
  canvas.height = size;
  const ctx = canvas.getContext('2d')!;
  const cell = size / squares;
  for (let y = 0; y < squares; y++) {
    for (let x = 0; x < squares; x++) {
      ctx.fillStyle = (x + y) % 2 === 0 ? colorA : colorB;
      ctx.fillRect(x * cell, y * cell, cell, cell);
    }
  }
  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.wrapS = THREE.RepeatWrapping;
  tex.wrapT = THREE.RepeatWrapping;
  tex.anisotropy = 4;
  return tex;
}

/**
 * Fresnel-only translucent energy shield shader (near-zero center opacity so kart stays visible).
 */
export function createShieldBubbleMaterial(hexColor: string): THREE.ShaderMaterial {
  return new THREE.ShaderMaterial({
    transparent: true,
    depthWrite: false,
    blending: THREE.AdditiveBlending,
    side: THREE.FrontSide,
    toneMapped: false,
    uniforms: {
      uTime: { value: 0 },
      uColor: { value: new THREE.Color(hexColor) },
    },
    vertexShader: /* glsl */ `
      varying vec3 vNormalView;
      varying vec3 vViewPos;
      varying vec3 vLocalPos;
      void main() {
        vLocalPos = position;
        vNormalView = normalize(normalMatrix * normal);
        vec4 mv = modelViewMatrix * vec4(position, 1.0);
        vViewPos = -mv.xyz;
        gl_Position = projectionMatrix * mv;
      }
    `,
    fragmentShader: /* glsl */ `
      uniform float uTime;
      uniform vec3 uColor;
      varying vec3 vNormalView;
      varying vec3 vViewPos;
      varying vec3 vLocalPos;

      void main() {
        vec3 N = normalize(vNormalView);
        vec3 V = normalize(vViewPos);
        float ndv = clamp(dot(N, V), 0.0, 1.0);
        float fresnel = pow(1.0 - ndv, 2.6);
        float scan = smoothstep(0.65, 0.98, abs(sin(vLocalPos.y * 10.0 - uTime * 5.2)));
        float hexBand = smoothstep(0.75, 0.99, abs(sin((vLocalPos.x + vLocalPos.z) * 7.5 + uTime * 3.0)));
        float alpha = clamp(0.03 + fresnel * 0.72 + (scan + hexBand) * fresnel * 0.35, 0.0, 0.88);
        vec3 col = mix(uColor, vec3(1.0), fresnel * 0.45);
        gl_FragColor = vec4(col * 1.25, alpha);
      }
    `,
  });
}

/**
 * Smooth PBR Prop/Architecture Material with HDR environment reflections & clean Fresnel edge lift.
 */
export function createPrismaLitMaterial(
  params: THREE.MeshStandardMaterialParameters & { shininess?: number },
  rimUniforms: SharedRimUniforms,
): THREE.MeshStandardMaterial {
  const { shininess: _ignoredShininess, ...stdParams } = params;
  const mat = new THREE.MeshStandardMaterial({
    flatShading: false,
    roughness: 0.68,
    metalness: 0.08,
    envMapIntensity: 0.62,
    ...stdParams,
  });
  mat.customProgramCacheKey = () => 'prisma-lit-pbr-v4';
  mat.onBeforeCompile = (shader) => {
    shader.uniforms.uRimColor = rimUniforms.uRimColor;
    shader.uniforms.uAccentColor = rimUniforms.uAccentColor;
    shader.uniforms.uRimStrength = rimUniforms.uRimStrength;
    shader.fragmentShader =
      'uniform vec3 uRimColor;\nuniform vec3 uAccentColor;\nuniform float uRimStrength;\n' +
      shader.fragmentShader.replace(
        '#include <opaque_fragment>',
        `
        vec3 prismaViewDir = normalize(vViewPosition);
        float prismaNdv = clamp(dot(prismaViewDir, normal), 0.0, 1.0);
        float prismaRim = pow(1.0 - prismaNdv, 3.0);
        float skyLift = 0.04 * (0.5 + 0.5 * clamp(normal.y, -1.0, 1.0));
        vec3 rimTint = mix(uRimColor, uAccentColor, 0.35);
        outgoingLight += rimTint * (prismaRim * uRimStrength * 0.52 + skyLift);
        #include <opaque_fragment>
        `,
      );
  };
  return mat;
}

/**
 * Smooth PBR Road Material with procedural wet-sheen asphalt & roughness maps.
 */
export function createPrismRoadMaterial(
  rimUniforms: SharedRimUniforms,
  roadTextures?: {
    map: THREE.CanvasTexture;
    roughnessMap: THREE.CanvasTexture;
    bumpMap?: THREE.CanvasTexture;
  },
): THREE.MeshStandardMaterial {
  const mat = new THREE.MeshStandardMaterial({
    color: '#ffffff',
    map: roadTextures?.map ?? null,
    roughnessMap: roadTextures?.roughnessMap ?? null,
    bumpMap: roadTextures?.bumpMap ?? null,
    bumpScale: 0.055,
    roughness: 0.85,
    metalness: 0.16,
    vertexColors: true,
    flatShading: false,
    envMapIntensity: 1.15,
  });
  mat.customProgramCacheKey = () => 'prisma-road-pbr-v2';
  mat.onBeforeCompile = (shader) => {
    shader.uniforms.uRimColor = rimUniforms.uRimColor;
    shader.uniforms.uAccentColor = rimUniforms.uAccentColor;
    shader.uniforms.uRimStrength = rimUniforms.uRimStrength;
    shader.uniforms.uTime = rimUniforms.uTime;

    shader.vertexShader =
      'varying vec3 vWorldPos;\n' +
      shader.vertexShader.replace(
        '#include <project_vertex>',
        `
        vec4 wpRoad = modelMatrix * vec4(transformed, 1.0);
        vWorldPos = wpRoad.xyz;
        #include <project_vertex>
        `,
      );

    shader.fragmentShader =
      'uniform vec3 uRimColor;\nuniform vec3 uAccentColor;\nuniform float uRimStrength;\nuniform float uTime;\nvarying vec3 vWorldPos;\n' +
      shader.fragmentShader.replace(
        '#include <opaque_fragment>',
        `
        vec3 roadViewDir = normalize(vViewPosition);
        float roadRim = pow(1.0 - clamp(dot(roadViewDir, normal), 0.0, 1.0), 3.4);
        float sheenWave = pow(max(0.0, sin((vWorldPos.x * 0.11 - vWorldPos.z * 0.11) - uTime * 0.7)), 6.0);
        outgoingLight += mix(uRimColor, uAccentColor, 0.45) * (roadRim * uRimStrength * 0.28 + sheenWave * 0.035);
        #include <opaque_fragment>
        `,
      );
  };
  return mat;
}

/**
 * Smooth PBR Terrain Material with vivid elevation contour ribbons.
 */
export function createPrismTerrainMaterial(rimUniforms: SharedRimUniforms): THREE.MeshStandardMaterial {
  const mat = new THREE.MeshStandardMaterial({
    color: '#ffffff',
    vertexColors: true,
    flatShading: false,
    roughness: 0.82,
    metalness: 0.05,
    envMapIntensity: 0.72,
  });
  mat.customProgramCacheKey = () => 'prisma-terrain-v2';
  mat.onBeforeCompile = (shader) => {
    shader.uniforms.uRimColor = rimUniforms.uRimColor;
    shader.uniforms.uAccentColor = rimUniforms.uAccentColor;
    shader.uniforms.uRimStrength = rimUniforms.uRimStrength;

    shader.vertexShader =
      'varying vec3 vWorldPos;\n' +
      shader.vertexShader.replace(
        '#include <project_vertex>',
        `
        vec4 wpTerrain = modelMatrix * vec4(transformed, 1.0);
        vWorldPos = wpTerrain.xyz;
        #include <project_vertex>
        `,
      );

    shader.fragmentShader =
      'uniform vec3 uRimColor;\nuniform vec3 uAccentColor;\nuniform float uRimStrength;\nvarying vec3 vWorldPos;\n' +
      shader.fragmentShader.replace(
        '#include <opaque_fragment>',
        `
        float contour = smoothstep(0.88, 0.99, abs(fract(vWorldPos.y * 0.2) - 0.5) * 2.0);
        float elevMask = smoothstep(2.0, 22.0, vWorldPos.y);
        float terrainRim = pow(1.0 - clamp(dot(normalize(vViewPosition), normal), 0.0, 1.0), 3.4);
        outgoingLight += mix(uAccentColor, uRimColor, 0.55) * (contour * elevMask * 0.14 + terrainRim * uRimStrength * 0.20);
        #include <opaque_fragment>
        `,
      );
  };
  return mat;
}

/**
 * Swirling CrossWorlds Golden-Cyan Travel Ring Vortex shader (renders a circular hyperspace portal).
 */
export function createPrismaPortalMaterial(): THREE.ShaderMaterial {
  return new THREE.ShaderMaterial({
    transparent: true,
    depthWrite: false,
    blending: THREE.AdditiveBlending,
    side: THREE.DoubleSide,
    toneMapped: false,
    uniforms: {
      uTime: { value: 0 },
      uAccent: { value: new THREE.Color('#00ccff') },
      uLight: { value: new THREE.Color('#fdd600') },
    },
    vertexShader: /* glsl */ `
      varying vec2 vUv;
      void main() {
        vUv = uv;
        gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0);
      }
    `,
    fragmentShader: /* glsl */ `
      uniform float uTime;
      uniform vec3 uAccent;
      uniform vec3 uLight;
      varying vec2 vUv;

      void main() {
        vec2 p = vUv * 2.0 - 1.0;
        float r = length(p);
        if (r > 1.0) discard;

        float angle = atan(p.y, p.x);
        float spiral = sin(angle * 7.0 - r * 14.0 + uTime * 5.0) * 0.5 + 0.5;
        float ripples = sin(r * 22.0 - uTime * 6.5) * 0.5 + 0.5;
        float rimGlow = smoothstep(0.68, 0.97, r) * (1.0 - smoothstep(0.97, 1.0, r));
        float innerCore = smoothstep(0.45, 0.02, r);

        vec3 coreCol = mix(uAccent, vec3(0.85, 0.97, 1.0), innerCore * 0.55);
        vec3 col = mix(coreCol, uLight, rimGlow * 0.85 + spiral * 0.28);
        float alpha = clamp((0.12 + spiral * 0.22 + ripples * 0.16 + rimGlow * 0.55 + innerCore * 0.25) * (1.0 - smoothstep(0.95, 1.0, r)), 0.0, 0.78);
        if (alpha <= 0.01) discard;
        gl_FragColor = vec4(col * 1.2, alpha);
      }
    `,
  });
}

export function createSoftBlobShadowTexture(): THREE.CanvasTexture {
  const size = 128;
  const canvas = document.createElement('canvas');
  canvas.width = size;
  canvas.height = size;
  const ctx = canvas.getContext('2d')!;
  const grad = ctx.createRadialGradient(size / 2, size / 2, size * 0.08, size / 2, size / 2, size * 0.48);
  grad.addColorStop(0, 'rgba(2, 6, 28, 0.68)');
  grad.addColorStop(0.55, 'rgba(2, 6, 28, 0.28)');
  grad.addColorStop(1, 'rgba(2, 6, 28, 0.0)');
  ctx.fillStyle = grad;
  ctx.fillRect(0, 0, size, size);
  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  return tex;
}

export function createSkyDomeMaterial(horizonHex: string, topHex: string): THREE.ShaderMaterial {
  return new THREE.ShaderMaterial({
    side: THREE.BackSide,
    depthWrite: false,
    fog: false,
    uniforms: {
      uHorizon: { value: new THREE.Color(horizonHex) },
      uTop: { value: new THREE.Color(topHex) },
      uSunDir: { value: new THREE.Vector3(0.45, 0.48, -0.75).normalize() },
      uSunColor: { value: new THREE.Color('#fdd600') },
      uStarIntensity: { value: 0.15 },
      uTime: { value: 0 },
    },
    vertexShader: /* glsl */ `
      varying vec3 vLocalPos;
      void main() {
        vLocalPos = position;
        gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0);
      }
    `,
    fragmentShader: /* glsl */ `
      uniform vec3 uHorizon;
      uniform vec3 uTop;
      uniform vec3 uSunDir;
      uniform vec3 uSunColor;
      uniform float uStarIntensity;
      uniform float uTime;
      varying vec3 vLocalPos;

      float hash21(vec2 p) {
        p = fract(p * vec2(123.34, 456.21));
        p += dot(p, p + 45.32);
        return fract(p.x * p.y);
      }

      void main() {
        vec3 dir = normalize(vLocalPos);
        float h = clamp(dir.y * 1.18 + 0.06, 0.0, 1.0);
        vec3 col = mix(uHorizon, uTop, pow(h, 0.68));

        // Crisp atmospheric horizon scattering band
        float horizonGlow = pow(1.0 - clamp(abs(dir.y), 0.0, 1.0), 5.0);
        col = mix(col, uHorizon * 1.18 + vec3(0.04, 0.08, 0.12), horizonGlow * 0.42);

        // Crisp golden sun disc + soft halo corona
        float sunDot = max(dot(dir, normalize(uSunDir)), 0.0);
        float halo = pow(sunDot, 12.0) * 0.34;
        float corona = smoothstep(0.968, 0.975, sunDot) * (1.0 - smoothstep(0.975, 0.982, sunDot)) * 0.28;
        float disc = smoothstep(0.994, 0.9988, sunDot) * 1.35;
        col += mix(uSunColor, vec3(1.0), disc * 0.6) * (halo + corona + disc);

        // Subtle high-altitude wispy cloud / orbital aurora ribbons
        if (dir.y > 0.04 && dir.y < 0.80) {
          float wave1 = sin(dir.x * 4.8 + dir.z * 3.4 + uTime * 0.36) * 0.5 + 0.5;
          float wave2 = sin(dir.z * 6.2 - dir.x * 3.9 + uTime * 0.26) * 0.5 + 0.5;
          float band = smoothstep(0.04, 0.22, dir.y) * (1.0 - smoothstep(0.35, 0.80, dir.y));
          float ribbonStr = mix(0.06, 0.20, uStarIntensity);
          col += mix(vec3(0.85, 0.95, 1.0), uSunColor, 0.35) * (wave1 * wave2) * band * ribbonStr;
        }

        // Crisp cosmic starfield for night / space worlds
        if (dir.y > 0.06 && uStarIntensity > 0.01) {
          vec2 uv = dir.xz / (dir.y + 0.35) * 22.0;
          vec2 grid = floor(uv);
          vec2 f = fract(uv) - 0.5;
          float rnd = hash21(grid);
          if (rnd > 0.86) {
            float twinkle = 0.65 + 0.35 * sin(uTime * 2.6 + rnd * 40.0);
            float dist = length(f);
            float star = smoothstep(0.18, 0.02, dist) * twinkle;
            col += vec3(0.94, 0.98, 1.0) * star * uStarIntensity * smoothstep(0.06, 0.26, dir.y);
          }
        }

        gl_FragColor = vec4(col, 1.0);
        #include <tonemapping_fragment>
        #include <colorspace_fragment>
      }
    `,
  });
}

export function createWaterMirrorMaterial(skyHex: string, accentHex: string): THREE.ShaderMaterial {
  return new THREE.ShaderMaterial({
    uniforms: {
      uTime: { value: 0 },
      uSkyColor: { value: new THREE.Color(skyHex) },
      uAccentColor: { value: new THREE.Color(accentHex) },
      uLightColor: { value: new THREE.Color('#fdd600') },
      uSunDir: { value: new THREE.Vector3(0.45, 0.48, -0.75).normalize() },
    },
    vertexShader: /* glsl */ `
      varying vec3 vWorldPos;
      void main() {
        vec4 wp = modelMatrix * vec4(position, 1.0);
        vWorldPos = wp.xyz;
        gl_Position = projectionMatrix * viewMatrix * wp;
      }
    `,
    fragmentShader: /* glsl */ `
      uniform float uTime;
      uniform vec3 uSkyColor;
      uniform vec3 uAccentColor;
      uniform vec3 uLightColor;
      uniform vec3 uSunDir;
      varying vec3 vWorldPos;

      void main() {
        float w1 = sin(vWorldPos.x * 0.16 + uTime * 1.5) * cos(vWorldPos.z * 0.14 - uTime * 1.2);
        float w2 = sin((vWorldPos.x + vWorldPos.z) * 0.22 + uTime * 2.3);
        vec3 n = normalize(vec3(w1 * 0.12 + w2 * 0.05, 1.0, w1 * 0.10 - w2 * 0.05));

        vec3 viewDir = normalize(cameraPosition - vWorldPos);
        float fresnel = pow(1.0 - max(dot(viewDir, n), 0.0), 2.2);

        vec3 deepCol = mix(uAccentColor * 0.28, vec3(0.02, 0.08, 0.26), 0.62);
        vec3 reflCol = mix(uSkyColor * 0.85, uAccentColor * 0.72, 0.25 + 0.2 * w1);
        vec3 col = mix(deepCol, reflCol, clamp(fresnel * 1.18, 0.16, 0.92));

        float caustic = pow(abs(sin(vWorldPos.x * 0.40 + uTime * 1.2) * cos(vWorldPos.z * 0.40 - uTime * 0.9)), 6.0);
        col += mix(uAccentColor, uLightColor, 0.5) * caustic * 0.22;

        vec3 halfVec = normalize(normalize(uSunDir) + viewDir);
        float spec = pow(max(dot(n, halfVec), 0.0), 64.0);
        col += vec3(1.0, 0.97, 0.86) * spec * 1.3;

        gl_FragColor = vec4(col, 1.0);
        #include <tonemapping_fragment>
        #include <colorspace_fragment>
      }
    `,
  });
}

export function createAmbientParticlesMaterial(): THREE.ShaderMaterial {
  return new THREE.ShaderMaterial({
    transparent: true,
    depthWrite: false,
    blending: THREE.AdditiveBlending,
    uniforms: {
      uTime: { value: 0 },
      uCameraPos: { value: new THREE.Vector3() },
      uVelocity: { value: new THREE.Vector3(0.8, 2.2, 0.5) },
      uColor: { value: new THREE.Color('#00ccff') },
      uOpacity: { value: 0.62 },
    },
    vertexShader: /* glsl */ `
      attribute float aSize;
      uniform float uTime;
      uniform vec3 uCameraPos;
      uniform vec3 uVelocity;

      void main() {
        vec3 box = vec3(150.0, 56.0, 150.0);
        vec3 halfBox = box * 0.5;
        vec3 p = position + uVelocity * uTime - uCameraPos;
        p = mod(p + halfBox, box) - halfBox + uCameraPos;
        vec4 mvPosition = modelViewMatrix * vec4(p, 1.0);
        gl_Position = projectionMatrix * mvPosition;
        gl_PointSize = clamp(aSize * (220.0 / max(2.0, -mvPosition.z)), 2.0, 14.0);
      }
    `,
    fragmentShader: /* glsl */ `
      uniform vec3 uColor;
      uniform float uOpacity;

      void main() {
        vec2 c = gl_PointCoord * 2.0 - 1.0;
        float dist = length(c);
        if (dist > 1.0) discard;
        float core = 1.0 - smoothstep(0.18, 1.0, dist);
        gl_FragColor = vec4(uColor * (0.95 + core * 0.65), core * uOpacity);
      }
    `,
  });
}

export function createSpeedLinesVignetteShader() {
  return {
    uniforms: {
      tDiffuse: { value: null as THREE.Texture | null },
      uTime: { value: 0 },
      uBoostIntensity: { value: 0 },
      uAccentColor: { value: new THREE.Color('#00ccff') },
      uReducedMotion: { value: 0 },
    },
    vertexShader: /* glsl */ `
      varying vec2 vUv;
      void main() {
        vUv = uv;
        gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0);
      }
    `,
    fragmentShader: /* glsl */ `
      uniform sampler2D tDiffuse;
      uniform float uTime;
      uniform float uBoostIntensity;
      uniform vec3 uAccentColor;
      uniform float uReducedMotion;
      varying vec2 vUv;

      void main() {
        vec2 p = vUv - 0.5;
        float dist = length(p) * 1.414;
        float boost = clamp(uBoostIntensity, 0.0, 1.0) * (1.0 - uReducedMotion);

        vec2 dir = dist > 0.001 ? normalize(p) : vec2(0.0);
        float ca = boost * smoothstep(0.58, 1.15, dist) * 0.004;
        float r = texture2D(tDiffuse, vUv + dir * ca).r;
        float g = texture2D(tDiffuse, vUv).g;
        float b = texture2D(tDiffuse, vUv - dir * ca).b;
        vec3 col = vec3(r, g, b);

        if (boost > 0.02) {
          float angle = atan(p.y, p.x);
          float rayHash = fract(sin(floor(angle * 42.0) * 127.1) * 437.54);
          float rayPulse = fract(dist * 3.4 - uTime * 8.0 + rayHash);
          float streak = step(0.72, rayHash) * smoothstep(0.60, 0.96, rayPulse) * smoothstep(0.54, 0.98, dist);
          col += uAccentColor * streak * boost * 0.68;
        }

        float luma = dot(col, vec3(0.299, 0.587, 0.114));
        col = mix(vec3(luma), col, 1.06);
        float vig = 1.0 - smoothstep(0.75, 1.42, dist) * 0.16;
        col *= vig;

        gl_FragColor = vec4(col, 1.0);
      }
    `,
  };
}

export function createBoostPadMaterial(lightHex: string, accentHex: string): THREE.ShaderMaterial {
  return new THREE.ShaderMaterial({
    toneMapped: false,
    uniforms: {
      uTime: { value: 0 },
      uLight: { value: new THREE.Color(lightHex) },
      uAccent: { value: new THREE.Color(accentHex) },
      uBeatPulse: { value: 0 },
    },
    vertexShader: /* glsl */ `
      varying vec2 vUv;
      void main() {
        vUv = uv;
        gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0);
      }
    `,
    fragmentShader: /* glsl */ `
      uniform float uTime;
      uniform vec3 uLight;
      uniform vec3 uAccent;
      uniform float uBeatPulse;
      varying vec2 vUv;

      void main() {
        float xDist = abs(vUv.x - 0.5) * 2.0;
        float chevron = fract(vUv.y * 3.6 - uTime * 4.2 + xDist * 0.95);
        float stripe = step(0.48, chevron);
        float coreLine = step(0.84, chevron);
        float border = step(0.88, xDist);
        vec3 darkPad = vec3(0.03, 0.07, 0.24);
        vec3 col = mix(darkPad, uAccent * (1.28 + uBeatPulse * 0.4), stripe);
        col = mix(col, uLight * 1.45, max(coreLine, border));
        gl_FragColor = vec4(col, 1.0);
      }
    `,
  });
}

export function createHazardMaterial(accentHex: string): THREE.ShaderMaterial {
  return new THREE.ShaderMaterial({
    transparent: true,
    uniforms: {
      uTime: { value: 0 },
      uColor: { value: new THREE.Color(accentHex) },
      uTelegraph: { value: 0 },
      uActive: { value: 0 },
    },
    vertexShader: /* glsl */ `
      varying vec2 vUv;
      void main() {
        vUv = uv;
        gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0);
      }
    `,
    fragmentShader: /* glsl */ `
      uniform float uTime;
      uniform vec3 uColor;
      uniform float uTelegraph;
      uniform float uActive;
      varying vec2 vUv;

      void main() {
        vec2 p = vUv * 2.0 - 1.0;
        float r = length(p);
        if (r > 1.0) discard;

        float stripes = step(0.5, fract((p.x + p.y) * 5.0 - uTime * 1.6));
        float ring = smoothstep(0.75, 0.88, r) * (1.0 - smoothstep(0.95, 1.0, r));
        float telegraphRing = smoothstep(uTelegraph - 0.08, uTelegraph, r) * (1.0 - smoothstep(uTelegraph, uTelegraph + 0.08, r));

        float intensity = 0.35 + uTelegraph * 0.8 + uActive * 1.35;
        vec3 col = uColor * intensity;
        col = mix(col, vec3(1.2), ring * 0.55 + telegraphRing * 0.85 + uActive * 0.45);
        float alpha = clamp(0.32 + ring * 0.55 + stripes * (0.2 + uTelegraph * 0.4) + uActive * 0.55, 0.0, 0.95);

        gl_FragColor = vec4(col, alpha);
        #include <tonemapping_fragment>
        #include <colorspace_fragment>
      }
    `,
  });
}

export function createWarpTunnelMaterial(): THREE.ShaderMaterial {
  return new THREE.ShaderMaterial({
    side: THREE.BackSide,
    transparent: true,
    depthTest: false,
    depthWrite: false,
    uniforms: {
      uTime: { value: 0 },
      uIntensity: { value: 0 },
      uAccent: { value: new THREE.Color('#00ccff') },
      uLight: { value: new THREE.Color('#fdd600') },
      uMotif: { value: 0 },
      uReducedMotion: { value: 0 },
    },
    vertexShader: /* glsl */ `
      varying vec2 vUv;
      void main() {
        vUv = uv;
        gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0);
      }
    `,
    fragmentShader: /* glsl */ `
      uniform float uTime;
      uniform float uIntensity;
      uniform vec3 uAccent;
      uniform vec3 uLight;
      uniform float uMotif;
      uniform float uReducedMotion;
      varying vec2 vUv;

      void main() {
        if (uIntensity <= 0.005) discard;
        float speed = mix(3.6, 0.6, uReducedMotion);
        float angle = vUv.x * 6.28318;
        float depth = vUv.y * 8.0 - uTime * speed;

        float pattern = 0.0;
        if (uMotif < 0.5) {
          pattern = step(0.75, abs(sin(angle * 6.0 + sin(depth * 2.0) * 1.4)));
        } else if (uMotif < 1.5) {
          pattern = step(0.65, fract(vUv.x * 12.0 + depth * 0.5)) * step(0.5, fract(depth));
        } else if (uMotif < 2.5) {
          float d = length(vec2(fract(vUv.x * 10.0) - 0.5, fract(depth) - 0.5));
          pattern = smoothstep(0.28, 0.12, d);
        } else if (uMotif < 3.5) {
          pattern = step(0.86, fract(sin(floor(vUv.x * 16.0) * 19.3 + floor(depth * 2.0) * 7.1) * 437.5));
        } else if (uMotif < 4.5) {
          pattern = 0.5 + 0.5 * sin(angle * 4.0 + depth * 2.5);
        } else {
          float gx = step(0.85, fract(vUv.x * 14.0));
          float gy = step(0.85, fract(depth * 1.5));
          pattern = max(gx, gy);
        }

        float vignette = smoothstep(0.05, 0.65, abs(vUv.y - 0.5) * 2.0);
        vec3 col = mix(uAccent * 0.45, uLight * 1.35, pattern * (1.0 - uReducedMotion * 0.65));
        col += uAccent * vignette * 0.45;
        float alpha = uIntensity * mix(0.92, 0.65, uReducedMotion) * (0.45 + 0.55 * vignette);

        gl_FragColor = vec4(col, alpha);
        #include <tonemapping_fragment>
        #include <colorspace_fragment>
      }
    `,
  });
}

export function createUnderglowTexture(): THREE.CanvasTexture {
  const size = 128;
  const canvas = document.createElement('canvas');
  canvas.width = size;
  canvas.height = size;
  const ctx = canvas.getContext('2d')!;
  const grad = ctx.createRadialGradient(size / 2, size / 2, size * 0.1, size / 2, size / 2, size * 0.49);
  grad.addColorStop(0, 'rgba(255, 255, 255, 0.85)');
  grad.addColorStop(0.45, 'rgba(255, 255, 255, 0.42)');
  grad.addColorStop(1, 'rgba(255, 255, 255, 0.0)');
  ctx.fillStyle = grad;
  ctx.fillRect(0, 0, size, size);
  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  return tex;
}

/**
 * Procedural 256x256 chevron tire tread bump & roughness maps so rubber tires read crisp instead of smooth plastic.
 */
export function createTireTreadTexture(): {
  bumpMap: THREE.CanvasTexture;
  roughnessMap: THREE.CanvasTexture;
} {
  const size = 256;
  const bCanvas = document.createElement('canvas');
  bCanvas.width = size;
  bCanvas.height = size;
  const bctx = bCanvas.getContext('2d')!;

  const rCanvas = document.createElement('canvas');
  rCanvas.width = size;
  rCanvas.height = size;
  const rctx = rCanvas.getContext('2d')!;

  bctx.fillStyle = 'rgb(165,165,165)';
  bctx.fillRect(0, 0, size, size);
  rctx.fillStyle = 'rgb(218,218,218)';
  rctx.fillRect(0, 0, size, size);

  bctx.strokeStyle = 'rgb(64,64,64)';
  bctx.lineWidth = 7;
  rctx.strokeStyle = 'rgb(238,238,238)';
  rctx.lineWidth = 7;
  for (let y = -32; y < size + 32; y += 32) {
    bctx.beginPath();
    bctx.moveTo(0, y + 18);
    bctx.lineTo(size * 0.44, y);
    bctx.moveTo(size, y + 18);
    bctx.lineTo(size * 0.56, y);
    bctx.stroke();

    rctx.beginPath();
    rctx.moveTo(0, y + 18);
    rctx.lineTo(size * 0.44, y);
    rctx.moveTo(size, y + 18);
    rctx.lineTo(size * 0.56, y);
    rctx.stroke();
  }
  bctx.fillStyle = 'rgb(54,54,54)';
  bctx.fillRect(size * 0.44, 0, 8, size);
  bctx.fillRect(size * 0.56 - 8, 0, 8, size);

  const bumpMap = new THREE.CanvasTexture(bCanvas);
  bumpMap.wrapS = THREE.RepeatWrapping;
  bumpMap.wrapT = THREE.RepeatWrapping;
  bumpMap.repeat.set(3, 2);

  const roughnessMap = new THREE.CanvasTexture(rCanvas);
  roughnessMap.wrapS = THREE.RepeatWrapping;
  roughnessMap.wrapT = THREE.RepeatWrapping;
  roughnessMap.repeat.set(3, 2);

  return { bumpMap, roughnessMap };
}

/**
 * Procedural 256x256 machined metal seam + fine carbon twill micro-bump map for crisp hard-surface chassis panels.
 */
export function createChassisDetailTexture(): THREE.CanvasTexture {
  const size = 256;
  const canvas = document.createElement('canvas');
  canvas.width = size;
  canvas.height = size;
  const ctx = canvas.getContext('2d')!;

  ctx.fillStyle = 'rgb(132,132,132)';
  ctx.fillRect(0, 0, size, size);

  for (let y = 0; y < size; y += 8) {
    for (let x = 0; x < size; x += 8) {
      ctx.fillStyle = ((x + y) / 8) % 2 === 0 ? 'rgb(140,140,140)' : 'rgb(120,120,120)';
      ctx.fillRect(x, y, 4, 4);
    }
  }
  ctx.strokeStyle = 'rgb(76,76,76)';
  ctx.lineWidth = 2;
  ctx.strokeRect(8, 8, size - 16, size - 16);
  ctx.beginPath();
  ctx.moveTo(0, size / 2);
  ctx.lineTo(size, size / 2);
  ctx.moveTo(size / 2, 0);
  ctx.lineTo(size / 2, size);
  ctx.stroke();

  const bumpMap = new THREE.CanvasTexture(canvas);
  bumpMap.wrapS = THREE.RepeatWrapping;
  bumpMap.wrapT = THREE.RepeatWrapping;
  bumpMap.repeat.set(2, 2);
  return bumpMap;
}
