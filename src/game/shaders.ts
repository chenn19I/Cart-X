import * as THREE from 'three';

export interface SharedRimUniforms {
  uRimColor: { value: THREE.Color };
  uAccentColor: { value: THREE.Color };
  uRimStrength: { value: number };
  uTime: { value: number };
}

/**
 * Prisma Lit Material: Flat-shaded Phong + view-space Fresnel Rim + metallic prism facet glint.
 */
export function createPrismaLitMaterial(
  params: THREE.MeshPhongMaterialParameters,
  rimUniforms: SharedRimUniforms,
): THREE.MeshPhongMaterial {
  const mat = new THREE.MeshPhongMaterial({
    flatShading: true,
    shininess: 44,
    ...params,
  });
  mat.customProgramCacheKey = () => 'prisma-lit-v3';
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
        float prismaRim = pow(1.0 - prismaNdv, 2.35);
        float sharpBand = smoothstep(0.58, 0.94, prismaRim);
        float skyLift = 0.065 * (0.5 + 0.5 * clamp(normal.y, -1.0, 1.0));
        vec3 rimTint = mix(uRimColor, uAccentColor, 0.28);
        outgoingLight += rimTint * (prismaRim * uRimStrength * 1.22 + skyLift) + uRimColor * sharpBand * (uRimStrength * 0.34);
        #include <opaque_fragment>
        `,
      );
  };
  return mat;
}

/**
 * Prisma Road Material: Specular wet-asphalt sheen + subtle geometric micro-carbon grain + Fresnel rim.
 */
export function createPrismRoadMaterial(rimUniforms: SharedRimUniforms): THREE.MeshPhongMaterial {
  const mat = new THREE.MeshPhongMaterial({
    color: '#ffffff',
    vertexColors: true,
    flatShading: true,
    shininess: 38,
    specular: new THREE.Color('#dce8ff'),
  });
  mat.customProgramCacheKey = () => 'prisma-road-v1';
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
        float roadRim = pow(1.0 - clamp(dot(roadViewDir, normal), 0.0, 1.0), 3.0);
        float diagA = sin((vWorldPos.x + vWorldPos.z) * 1.65);
        float diagB = sin((vWorldPos.x - vWorldPos.z) * 1.65);
        float micro = 0.965 + 0.035 * (diagA * diagB);
        float sheenWave = pow(max(0.0, sin((vWorldPos.x * 0.14 - vWorldPos.z * 0.14) - uTime * 0.65)), 6.0);
        outgoingLight *= micro;
        outgoingLight += mix(uRimColor, uAccentColor, 0.35) * (roadRim * uRimStrength * 0.42 + sheenWave * 0.045);
        #include <opaque_fragment>
        `,
      );
  };
  return mat;
}

/**
 * Prisma Terrain Material: Faceted canyon topography with subtle glowing contour bands.
 */
export function createPrismTerrainMaterial(rimUniforms: SharedRimUniforms): THREE.MeshPhongMaterial {
  const mat = new THREE.MeshPhongMaterial({
    color: '#ffffff',
    vertexColors: true,
    flatShading: true,
    shininess: 12,
  });
  mat.customProgramCacheKey = () => 'prisma-terrain-v1';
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
        float contour = smoothstep(0.86, 0.98, abs(fract(vWorldPos.y * 0.22) - 0.5) * 2.0);
        float elevMask = smoothstep(1.5, 18.0, vWorldPos.y);
        float terrainRim = pow(1.0 - clamp(dot(normalize(vViewPosition), normal), 0.0, 1.0), 3.2);
        outgoingLight += mix(uAccentColor, uRimColor, 0.55) * (contour * elevMask * 0.18 + terrainRim * uRimStrength * 0.25);
        #include <opaque_fragment>
        `,
      );
  };
  return mat;
}

export function createPrismaPortalMaterial(): THREE.ShaderMaterial {
  return new THREE.ShaderMaterial({
    transparent: true,
    depthWrite: false,
    blending: THREE.AdditiveBlending,
    side: THREE.DoubleSide,
    toneMapped: false,
    uniforms: {
      uTime: { value: 0 },
      uAccent: { value: new THREE.Color('#3DD6F5') },
      uLight: { value: new THREE.Color('#FFF6DA') },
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
        float r = length(vec2(p.x * 0.9, p.y));
        float wave = sin(r * 16.0 - uTime * 4.2) * 0.5 + 0.5;
        float lattice = step(0.76, abs(sin((vUv.x * 12.0 + vUv.y * 6.0) + uTime * 1.1)))
                      + step(0.78, abs(sin((vUv.x * 12.0 - vUv.y * 6.0) - uTime * 1.1)));
        float edgeMask = smoothstep(1.05, 0.72, max(abs(p.x), abs(p.y * 0.92)));
        float archGlow = smoothstep(0.62, 0.96, abs(p.x)) * (1.0 - smoothstep(0.95, 1.02, abs(p.x)));
        vec3 col = mix(uAccent, uLight, wave * 0.45 + clamp(lattice, 0.0, 1.0) * 0.35 + archGlow * 0.5);
        float alpha = clamp((0.14 + wave * 0.18 + clamp(lattice, 0.0, 1.0) * 0.14 + archGlow * 0.38) * edgeMask, 0.0, 0.72);
        if (alpha <= 0.01) discard;
        gl_FragColor = vec4(col * 1.15, alpha);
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
  grad.addColorStop(0, 'rgba(6, 9, 16, 0.65)');
  grad.addColorStop(0.55, 'rgba(6, 9, 16, 0.28)');
  grad.addColorStop(1, 'rgba(6, 9, 16, 0.0)');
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
      uSunColor: { value: new THREE.Color('#FFF6DA') },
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
        float h = clamp(dir.y * 1.15 + 0.08, 0.0, 1.0);
        vec3 col = mix(uHorizon, uTop, pow(h, 0.72));

        // Subtle atmospheric horizon band + secondary solar corona ring
        float horizonGlow = pow(1.0 - clamp(abs(dir.y), 0.0, 1.0), 5.2);
        col = mix(col, uHorizon * 1.18, horizonGlow * 0.42);

        // Crisp geometric sun disc + soft halo + orbital prism ring
        float sunDot = max(dot(dir, normalize(uSunDir)), 0.0);
        float halo = pow(sunDot, 10.0) * 0.36;
        float corona = smoothstep(0.968, 0.974, sunDot) * (1.0 - smoothstep(0.974, 0.980, sunDot)) * 0.32;
        float disc = smoothstep(0.994, 0.9985, sunDot) * 1.45;
        col += uSunColor * (halo + corona + disc);

        // Dual-band spectral prism ribbon across high sky
        if (dir.y > 0.05 && dir.y < 0.78) {
          float wave1 = sin(dir.x * 5.5 + dir.z * 3.8 + uTime * 0.48) * 0.5 + 0.5;
          float wave2 = sin(dir.z * 6.8 - dir.x * 4.2 + uTime * 0.34) * 0.5 + 0.5;
          float band = smoothstep(0.05, 0.24, dir.y) * (1.0 - smoothstep(0.32, 0.78, dir.y));
          float auroraStr = max(0.075, uStarIntensity * 0.24);
          col += uSunColor * (wave1 * 0.72 + wave2 * 0.48) * band * auroraStr;
        }

        // Procedural faceted starfield
        if (dir.y > 0.06 && uStarIntensity > 0.01) {
          vec2 uv = dir.xz / (dir.y + 0.35) * 19.0;
          vec2 grid = floor(uv);
          vec2 f = fract(uv) - 0.5;
          float rnd = hash21(grid);
          if (rnd > 0.87) {
            float twinkle = 0.62 + 0.38 * sin(uTime * 2.5 + rnd * 40.0);
            float dist = abs(f.x) + abs(f.y);
            float star = smoothstep(0.22, 0.02, dist) * twinkle;
            col += vec3(0.95, 0.98, 1.0) * star * uStarIntensity * smoothstep(0.06, 0.28, dir.y);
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
      uLightColor: { value: new THREE.Color('#FFF6DA') },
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
        // Faceted triangular water grid + geometric prism caustics
        vec2 cell = floor(vWorldPos.xz * 0.14);
        float w1 = sin(cell.x * 1.7 + uTime * 1.4) * cos(cell.y * 1.3 - uTime * 1.1);
        float w2 = sin((vWorldPos.x + vWorldPos.z) * 0.18 + uTime * 2.1);
        vec3 n = normalize(vec3(w1 * 0.14 + w2 * 0.05, 1.0, w1 * 0.12 - w2 * 0.05));

        vec3 viewDir = normalize(cameraPosition - vWorldPos);
        float fresnel = pow(1.0 - max(dot(viewDir, n), 0.0), 2.3);

        vec3 deepCol = mix(uAccentColor * 0.22, vec3(0.03, 0.06, 0.13), 0.68);
        vec3 reflCol = mix(uSkyColor * 0.76, uAccentColor * 0.62, 0.25 + 0.22 * w1);
        vec3 col = mix(deepCol, reflCol, clamp(fresnel * 1.2, 0.14, 0.9));

        float caustic = pow(abs(sin(vWorldPos.x * 0.42 + uTime * 1.2) * cos(vWorldPos.z * 0.42 - uTime * 0.9)), 6.0);
        col += mix(uAccentColor, uLightColor, 0.6) * caustic * 0.22;

        // Sun specular glint
        vec3 halfVec = normalize(normalize(uSunDir) + viewDir);
        float spec = pow(max(dot(n, halfVec), 0.0), 52.0);
        col += uLightColor * spec * 1.25;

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
      uColor: { value: new THREE.Color('#FFF6DA') },
      uOpacity: { value: 0.65 },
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
        float diamond = abs(c.x) + abs(c.y);
        if (diamond > 1.0) discard;
        float core = 1.0 - smoothstep(0.25, 1.0, diamond);
        gl_FragColor = vec4(uColor * (0.9 + core * 0.7), core * uOpacity);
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
      uAccentColor: { value: new THREE.Color('#F4A259') },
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

        // Subtle outer prism chromatic fringe during boost
        vec2 dir = dist > 0.001 ? normalize(p) : vec2(0.0);
        float ca = boost * smoothstep(0.55, 1.15, dist) * 0.0045;
        float r = texture2D(tDiffuse, vUv + dir * ca).r;
        float g = texture2D(tDiffuse, vUv).g;
        float b = texture2D(tDiffuse, vUv - dir * ca).b;
        vec3 col = vec3(r, g, b);

        // Radial speed streaks around screen perimeter
        if (boost > 0.02) {
          float angle = atan(p.y, p.x);
          float rayHash = fract(sin(floor(angle * 38.0) * 127.1) * 437.54);
          float rayPulse = fract(dist * 3.2 - uTime * 7.5 + rayHash);
          float streak = step(0.72, rayHash) * smoothstep(0.58, 0.96, rayPulse) * smoothstep(0.52, 0.98, dist);
          col += uAccentColor * streak * boost * 0.65;
        }

        // Subtle saturation lift & crisp edge vignette
        float luma = dot(col, vec3(0.299, 0.587, 0.114));
        col = mix(vec3(luma), col, 1.07);
        float vig = 1.0 - smoothstep(0.70, 1.40, dist) * 0.22;
        col *= vig;

        gl_FragColor = vec4(col, 1.0);
      }
    `,
  };
}

export function createBoostPadMaterial(lightHex: string, accentHex: string): THREE.ShaderMaterial {
  return new THREE.ShaderMaterial({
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
        float chevron = fract(vUv.y * 3.4 - uTime * 3.6 + xDist * 0.92);
        float stripe = step(0.50, chevron);
        float innerAccent = step(0.84, chevron);
        float border = step(0.86, xDist);
        // HDR boost so chevrons glow crisply in UnrealBloomPass
        vec3 col = mix(uAccent * 0.5, uLight * (1.45 + uBeatPulse * 0.55), max(stripe, border));
        col += uLight * innerAccent * 0.35;
        gl_FragColor = vec4(col, 1.0);
        #include <tonemapping_fragment>
        #include <colorspace_fragment>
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
      uAccent: { value: new THREE.Color('#FF6B35') },
      uLight: { value: new THREE.Color('#FFC857') },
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
