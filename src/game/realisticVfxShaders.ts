import * as THREE from 'three';

// Shared 2D/3D GLSL noise chunk for turbulent plasma, tornado dust, and nebulae
const GLSL_NOISE = /* glsl */ `
float vfxHash(vec2 p) {
  return fract(sin(dot(p, vec2(127.1, 311.7))) * 43758.5453123);
}
float vfxNoise(vec2 p) {
  vec2 i = floor(p);
  vec2 f = fract(p);
  f = f * f * (3.0 - 2.0 * f);
  float a = vfxHash(i);
  float b = vfxHash(i + vec2(1.0, 0.0));
  float c = vfxHash(i + vec2(0.0, 1.0));
  float d = vfxHash(i + vec2(1.0, 1.0));
  return mix(mix(a, b, f.x), mix(c, d, f.x), f.y);
}
float vfxFbm(vec2 p) {
  float v = 0.0;
  float a = 0.5;
  mat2 rot = mat2(0.8, 0.6, -0.6, 0.8);
  for (int i = 0; i < 4; i++) {
    v += a * vfxNoise(p);
    p = rot * p * 2.02;
    a *= 0.5;
  }
  return v;
}
`;

/**
 * Swirling turbulent tornado funnel shader with spiral wind streaks and Speed Force lightning veins.
 */
export function createVortexFunnelMaterial(options: {
  colorLow: string;
  colorHigh: string;
  accentColor: string;
  additive?: boolean;
}): THREE.ShaderMaterial {
  return new THREE.ShaderMaterial({
    transparent: true,
    depthWrite: false,
    side: THREE.DoubleSide,
    blending: options.additive === false ? THREE.NormalBlending : THREE.AdditiveBlending,
    uniforms: {
      uTime: { value: 0 },
      uOpacity: { value: 0 },
      uColorLow: { value: new THREE.Color(options.colorLow) },
      uColorHigh: { value: new THREE.Color(options.colorHigh) },
      uAccent: { value: new THREE.Color(options.accentColor) },
    },
    vertexShader: /* glsl */ `
      uniform float uTime;
      varying vec2 vUv;
      varying vec3 vNormalView;
      varying vec3 vViewPos;
      void main() {
        vUv = uv;
        vec3 pos = position;
        float h = uv.y;
        float twist = uTime * 5.2 + h * 7.5;
        float wobble = (0.12 + h * 0.42);
        pos.x += sin(twist) * wobble + sin(uTime * 11.0 + h * 16.0) * 0.06;
        pos.z += cos(twist) * wobble + cos(uTime * 9.5 + h * 14.0) * 0.06;
        // Organic pulsing funnel bulge
        float breathe = 1.0 + sin(uTime * 8.0 - h * 10.0) * 0.055;
        pos.xz *= breathe;
        vec4 mv = modelViewMatrix * vec4(pos, 1.0);
        vViewPos = -mv.xyz;
        vNormalView = normalize(normalMatrix * normal);
        gl_Position = projectionMatrix * mv;
      }
    `,
    fragmentShader: /* glsl */ `
      ${GLSL_NOISE}
      uniform float uTime;
      uniform float uOpacity;
      uniform vec3 uColorLow;
      uniform vec3 uColorHigh;
      uniform vec3 uAccent;
      varying vec2 vUv;
      varying vec3 vNormalView;
      varying vec3 vViewPos;
      void main() {
        vec2 suv = vec2(vUv.x * 6.0 - uTime * 2.8 - vUv.y * 5.5, vUv.y * 4.2 - uTime * 1.45);
        float n1 = vfxFbm(suv);
        float n2 = vfxFbm(suv * 2.1 + vec2(uTime * 1.6, -uTime * 0.8));
        float wind = smoothstep(0.26, 0.82, n1 * 0.65 + n2 * 0.35);

        // Spiral glowing lightning streaks whipping up the funnel
        float streakPhase = fract(vUv.x * 3.0 + vUv.y * 2.2 - uTime * 2.1 + (n1 - 0.5) * 0.4);
        float streak = pow(1.0 - abs(streakPhase * 2.0 - 1.0), 10.0) * smoothstep(0.35, 0.78, n2);

        // Soft vertical fade at base and sky crown
        float edgeFade = smoothstep(0.0, 0.14, vUv.y) * smoothstep(1.0, 0.72, vUv.y);
        float fresnel = pow(1.0 - abs(dot(normalize(vNormalView), normalize(vViewPos))), 1.7);

        vec3 col = mix(uColorLow, uColorHigh, vUv.y * 0.7 + wind * 0.3);
        col += uAccent * streak * 2.1;
        col += uColorHigh * fresnel * 0.45;

        float alpha = (wind * 0.72 + streak * 0.85 + fresnel * 0.25) * edgeFade * uOpacity;
        if (alpha < 0.008) discard;
        gl_FragColor = vec4(col, alpha);
      }
    `,
  });
}

/**
 * Volumetric laser/plasma beam shader with hot white-core center, scrolling energy pulses, and soft edges.
 */
export function createEnergyBeamMaterial(coreColor: string, edgeColor: string): THREE.ShaderMaterial {
  return new THREE.ShaderMaterial({
    transparent: true,
    depthWrite: false,
    side: THREE.DoubleSide,
    blending: THREE.AdditiveBlending,
    uniforms: {
      uTime: { value: 0 },
      uOpacity: { value: 0 },
      uCore: { value: new THREE.Color(coreColor) },
      uEdge: { value: new THREE.Color(edgeColor) },
    },
    vertexShader: /* glsl */ `
      varying vec2 vUv;
      varying vec3 vNormalView;
      varying vec3 vViewPos;
      void main() {
        vUv = uv;
        vec4 mv = modelViewMatrix * vec4(position, 1.0);
        vViewPos = -mv.xyz;
        vNormalView = normalize(normalMatrix * normal);
        gl_Position = projectionMatrix * mv;
      }
    `,
    fragmentShader: /* glsl */ `
      ${GLSL_NOISE}
      uniform float uTime;
      uniform float uOpacity;
      uniform vec3 uCore;
      uniform vec3 uEdge;
      varying vec2 vUv;
      varying vec3 vNormalView;
      varying vec3 vViewPos;
      void main() {
        float facing = abs(dot(normalize(vNormalView), normalize(vViewPos)));
        float core = pow(facing, 2.2);
        float rim = pow(facing, 0.7);
        float n = vfxFbm(vec2(vUv.x * 4.0 + uTime * 3.0, vUv.y * 10.0 - uTime * 14.0));
        float pulse = 0.78 + 0.35 * sin(vUv.y * 28.0 - uTime * 42.0) * n;
        float tipFade = smoothstep(0.0, 0.04, vUv.y) * smoothstep(1.0, 0.92, vUv.y);
        vec3 col = mix(uEdge, uCore, clamp(core * 1.45, 0.0, 1.0)) * (1.0 + n * 0.45) * pulse;
        float alpha = (rim * 0.75 + core * 0.55) * tipFade * uOpacity;
        if (alpha < 0.008) discard;
        gl_FragColor = vec4(col, alpha);
      }
    `,
  });
}

/**
 * Animated boiling supernova/plasma sphere shader (Superman Solar Flare core & GL Power Battery core).
 */
export function createSolarPlasmaMaterial(
  colorInner: string,
  colorMid: string,
  colorOuter: string
): THREE.ShaderMaterial {
  return new THREE.ShaderMaterial({
    transparent: true,
    depthWrite: false,
    blending: THREE.AdditiveBlending,
    uniforms: {
      uTime: { value: 0 },
      uOpacity: { value: 0 },
      uInner: { value: new THREE.Color(colorInner) },
      uMid: { value: new THREE.Color(colorMid) },
      uOuter: { value: new THREE.Color(colorOuter) },
    },
    vertexShader: /* glsl */ `
      uniform float uTime;
      varying vec2 vUv;
      varying vec3 vNormalView;
      varying vec3 vViewPos;
      varying vec3 vLocalPos;
      void main() {
        vUv = uv;
        vLocalPos = normalize(position);
        float disp = sin(position.x * 6.0 + uTime * 5.0) * cos(position.y * 6.0 - uTime * 4.5) * 0.06;
        vec3 p = position * (1.0 + disp);
        vec4 mv = modelViewMatrix * vec4(p, 1.0);
        vViewPos = -mv.xyz;
        vNormalView = normalize(normalMatrix * normal);
        gl_Position = projectionMatrix * mv;
      }
    `,
    fragmentShader: /* glsl */ `
      ${GLSL_NOISE}
      uniform float uTime;
      uniform float uOpacity;
      uniform vec3 uInner;
      uniform vec3 uMid;
      uniform vec3 uOuter;
      varying vec2 vUv;
      varying vec3 vNormalView;
      varying vec3 vViewPos;
      varying vec3 vLocalPos;
      void main() {
        vec2 p = vLocalPos.xy * 3.5 + vec2(uTime * 0.7, -uTime * 0.55);
        float n1 = vfxFbm(p);
        float n2 = vfxFbm(p * 2.2 + vLocalPos.zx * 2.4 - uTime * 0.85);
        float boil = clamp(n1 * 0.6 + n2 * 0.4, 0.0, 1.0);

        float ndv = abs(dot(normalize(vNormalView), normalize(vViewPos)));
        float fresnel = pow(1.0 - ndv, 2.0);
        float hot = clamp(pow(ndv, 0.85) * 0.75 + boil * 0.55, 0.0, 1.0);

        vec3 col = mix(uOuter, uMid, smoothstep(0.15, 0.6, hot));
        col = mix(col, uInner, smoothstep(0.62, 0.96, hot));
        col += uOuter * fresnel * 0.9;

        float alpha = (0.55 + boil * 0.45) * (0.45 + fresnel * 0.55 + ndv * 0.35) * uOpacity;
        if (alpha < 0.008) discard;
        gl_FragColor = vec4(col, min(1.0, alpha));
      }
    `,
  });
}

/**
 * Hexagonal energy lattice + Fresnel shield cage shader (Green Lantern emerald constructs).
 */
export function createFresnelCageMaterial(color: string, edgeColor: string): THREE.ShaderMaterial {
  return new THREE.ShaderMaterial({
    transparent: true,
    depthWrite: false,
    side: THREE.DoubleSide,
    blending: THREE.AdditiveBlending,
    uniforms: {
      uTime: { value: 0 },
      uOpacity: { value: 0 },
      uColor: { value: new THREE.Color(color) },
      uEdge: { value: new THREE.Color(edgeColor) },
    },
    vertexShader: /* glsl */ `
      varying vec2 vUv;
      varying vec3 vNormalView;
      varying vec3 vViewPos;
      varying vec3 vObjPos;
      void main() {
        vUv = uv;
        vObjPos = normalize(position);
        vec4 mv = modelViewMatrix * vec4(position, 1.0);
        vViewPos = -mv.xyz;
        vNormalView = normalize(normalMatrix * normal);
        gl_Position = projectionMatrix * mv;
      }
    `,
    fragmentShader: /* glsl */ `
      uniform float uTime;
      uniform float uOpacity;
      uniform vec3 uColor;
      uniform vec3 uEdge;
      varying vec2 vUv;
      varying vec3 vNormalView;
      varying vec3 vViewPos;
      varying vec3 vObjPos;
      float hexDist(vec2 p) {
        p = abs(p);
        float c = dot(p, normalize(vec2(1.0, 1.732)));
        return max(c, p.x);
      }
      void main() {
        vec2 uv = vUv * vec2(12.0, 6.0);
        vec2 r = vec2(1.0, 1.732);
        vec2 h = r * 0.5;
        vec2 a = mod(uv, r) - h;
        vec2 b = mod(uv - h, r) - h;
        vec2 gv = length(a) < length(b) ? a : b;
        float hd = hexDist(gv);
        float grid = smoothstep(0.41, 0.48, hd);

        float scan = 0.72 + 0.28 * sin(vObjPos.y * 10.0 - uTime * 7.0);
        float fresnel = pow(1.0 - abs(dot(normalize(vNormalView), normalize(vViewPos))), 2.2);

        vec3 col = mix(uColor, uEdge, fresnel * 0.8 + grid * 0.55) * scan;
        float alpha = (0.14 + grid * 0.58 + fresnel * 0.72) * uOpacity;
        if (alpha < 0.008) discard;
        gl_FragColor = vec4(col, min(1.0, alpha));
      }
    `,
  });
}

/**
 * Swirling cosmic emerald deep-space nebula dome (Green Lantern pocket space).
 */
export function createDeepSpaceNebulaMaterial(
  colorDeep: string,
  colorNebula: string,
  colorAurora: string
): THREE.ShaderMaterial {
  return new THREE.ShaderMaterial({
    transparent: true,
    depthWrite: false,
    side: THREE.BackSide,
    uniforms: {
      uTime: { value: 0 },
      uOpacity: { value: 0 },
      uDeep: { value: new THREE.Color(colorDeep) },
      uNebula: { value: new THREE.Color(colorNebula) },
      uAurora: { value: new THREE.Color(colorAurora) },
    },
    vertexShader: /* glsl */ `
      varying vec3 vDir;
      void main() {
        vDir = normalize(position);
        gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0);
      }
    `,
    fragmentShader: /* glsl */ `
      ${GLSL_NOISE}
      uniform float uTime;
      uniform float uOpacity;
      uniform vec3 uDeep;
      uniform vec3 uNebula;
      uniform vec3 uAurora;
      varying vec3 vDir;
      void main() {
        float yNorm = clamp(vDir.y * 0.5 + 0.5, 0.0, 1.0);
        vec2 p = vec2(atan(vDir.z, vDir.x) * 1.4, vDir.y * 2.8);
        float n1 = vfxFbm(p + vec2(uTime * 0.08, -uTime * 0.05));
        float n2 = vfxFbm(p * 2.1 - vec2(uTime * 0.12, uTime * 0.04));
        float nebula = smoothstep(0.32, 0.85, n1 * 0.65 + n2 * 0.35);
        float aurora = pow(smoothstep(0.4, 0.92, sin(p.x * 2.0 + n1 * 4.0 + uTime * 0.6) * 0.5 + 0.5), 3.0);
        vec3 col = mix(uDeep, uNebula, nebula * 0.85);
        col += uAurora * aurora * (0.28 + 0.32 * yNorm);
        // Smooth edge feather near the ground so the dome feels atmospheric
        float horizon = smoothstep(-0.35, 0.2, vDir.y);
        gl_FragColor = vec4(col, uOpacity * mix(0.65, 1.0, horizon));
      }
    `,
  });
}

/**
 * Living shadow blackout dome with eerie midnight-indigo rim fade (Batman swarm void).
 */
export function createShadowVoidMaterial(): THREE.ShaderMaterial {
  return new THREE.ShaderMaterial({
    transparent: true,
    depthWrite: false,
    side: THREE.DoubleSide,
    uniforms: {
      uTime: { value: 0 },
      uOpacity: { value: 0 },
    },
    vertexShader: /* glsl */ `
      varying vec3 vDir;
      varying vec3 vNormalView;
      varying vec3 vViewPos;
      void main() {
        vDir = normalize(position);
        vec4 mv = modelViewMatrix * vec4(position, 1.0);
        vViewPos = -mv.xyz;
        vNormalView = normalize(normalMatrix * normal);
        gl_Position = projectionMatrix * mv;
      }
    `,
    fragmentShader: /* glsl */ `
      ${GLSL_NOISE}
      uniform float uTime;
      uniform float uOpacity;
      varying vec3 vDir;
      varying vec3 vNormalView;
      varying vec3 vViewPos;
      void main() {
        vec2 p = vec2(atan(vDir.z, vDir.x) * 2.2 + uTime * 0.25, vDir.y * 3.0 - uTime * 0.15);
        float mist = vfxFbm(p);
        float fresnel = pow(1.0 - abs(dot(normalize(vNormalView), normalize(vViewPos))), 2.5);
        vec3 base = mix(vec3(0.008, 0.01, 0.022), vec3(0.04, 0.055, 0.11), mist * 0.7);
        // Soft atmospheric blue-amber silhouette edge so the void reads richly instead of a flat cutout
        vec3 col = base + vec3(0.09, 0.12, 0.22) * fresnel * (0.45 + 0.55 * mist);
        float fade = smoothstep(-0.25, 0.18, vDir.y);
        gl_FragColor = vec4(col, uOpacity * fade * mix(0.85, 1.0, fresnel));
      }
    `,
  });
}

/**
 * Generates a realistic jagged 3D lightning bolt TubeGeometry between start and end points.
 */
export function createJaggedLightningGeometry(
  start: THREE.Vector3,
  end: THREE.Vector3,
  segments: number,
  jitter: number,
  radius: number,
  seed: number
): THREE.TubeGeometry {
  const pts: THREE.Vector3[] = [];
  for (let i = 0; i <= segments; i++) {
    const t = i / segments;
    const p = new THREE.Vector3().lerpVectors(start, end, t);
    if (i > 0 && i < segments) {
      const env = Math.sin(t * Math.PI);
      const jx = Math.sin(seed * 17.3 + i * 29.7) * Math.cos(seed * 3.1 + i * 11.3);
      const jy = Math.cos(seed * 21.7 + i * 19.1) * Math.sin(seed * 5.7 + i * 7.9);
      const jz = Math.sin(seed * 13.1 + i * 37.3) * Math.cos(seed * 8.9 + i * 13.7);
      p.x += jx * jitter * env;
      p.y += jy * jitter * 0.35 * env;
      p.z += jz * jitter * env;
    }
    pts.push(p);
  }
  const curve = new THREE.CatmullRomCurve3(pts);
  return new THREE.TubeGeometry(curve, segments * 2, radius, 5, false);
}

/**
 * Generates a procedural radial lens-flare / glow CanvasTexture (SRGBColorSpace).
 */
export function createRadialGlowTexture(
  innerHex: string,
  midHex: string,
  size = 128
): THREE.CanvasTexture {
  const px = Math.max(64, Math.round(size < 4 ? 256 : size));
  const canvas = document.createElement('canvas');
  canvas.width = px;
  canvas.height = px;
  const ctx = canvas.getContext('2d');
  if (ctx) {
    const half = px * 0.5;
    const grad = ctx.createRadialGradient(half, half, 0, half, half, half);
    grad.addColorStop(0.0, '#ffffff');
    grad.addColorStop(0.18, innerHex);
    grad.addColorStop(0.48, midHex);
    grad.addColorStop(1.0, 'rgba(0,0,0,0)');
    ctx.fillStyle = grad;
    ctx.fillRect(0, 0, px, px);
  }
  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  return tex;
}

/**
 * Generates a procedural molten scorch / dust cloud CanvasTexture (SRGBColorSpace).
 */
export function createSoftSmokeTexture(size = 128): THREE.CanvasTexture {
  const px = Math.max(64, Math.round(size < 4 ? 128 : size));
  const canvas = document.createElement('canvas');
  canvas.width = px;
  canvas.height = px;
  const ctx = canvas.getContext('2d');
  if (ctx) {
    const half = px * 0.5;
    const grad = ctx.createRadialGradient(half, half, px * 0.06, half, half, half);
    grad.addColorStop(0.0, 'rgba(226,232,240,0.85)');
    grad.addColorStop(0.35, 'rgba(148,163,184,0.48)');
    grad.addColorStop(0.7, 'rgba(71,85,105,0.18)');
    grad.addColorStop(1.0, 'rgba(0,0,0,0)');
    ctx.fillStyle = grad;
    ctx.fillRect(0, 0, px, px);
  }
  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  return tex;
}

/**
 * Procedural animated volumetric storm cloud & atmospheric rim-scattering sky dome shader.
 */
export function createVolumetricCloudDomeMaterial(
  deepHex: string,
  cloudHex: string,
  rimHex: string
): THREE.ShaderMaterial {
  return new THREE.ShaderMaterial({
    transparent: true,
    depthWrite: false,
    side: THREE.BackSide,
    uniforms: {
      uTime: { value: 0 },
      uOpacity: { value: 0 },
      uDeep: { value: new THREE.Color(deepHex) },
      uCloud: { value: new THREE.Color(cloudHex) },
      uRim: { value: new THREE.Color(rimHex) },
    },
    vertexShader: /* glsl */ `
      varying vec3 vDir;
      void main() {
        vDir = normalize(position);
        gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0);
      }
    `,
    fragmentShader: /* glsl */ `
      ${GLSL_NOISE}
      uniform float uTime;
      uniform float uOpacity;
      uniform vec3 uDeep;
      uniform vec3 uCloud;
      uniform vec3 uRim;
      varying vec3 vDir;
      void main() {
        float elev = clamp(vDir.y, -0.35, 1.0);
        // Planar cloud projection near zenith + cylindrical wrap near horizon for natural storm depth
        vec2 skyUv = vDir.xz / (abs(vDir.y) + 0.38);
        float c1 = vfxFbm(skyUv * 1.15 + vec2(uTime * 0.08, -uTime * 0.05));
        float c2 = vfxFbm(skyUv * 2.4 - vec2(uTime * 0.14, uTime * 0.09) + c1 * 0.6);
        float density = smoothstep(0.28, 0.88, c1 * 0.62 + c2 * 0.38);

        // Rim-lit storm crevices + electric atmospheric horizon glow
        float ridge = smoothstep(0.45, 0.82, c2) * (1.0 - smoothstep(0.68, 0.96, c1));
        float horizonGlow = pow(1.0 - clamp(abs(vDir.y), 0.0, 1.0), 3.2);

        vec3 col = mix(uDeep, uCloud, density * 0.88);
        col += uRim * (ridge * 0.52 + horizonGlow * 0.42);

        float alphaFade = smoothstep(-0.32, 0.16, elev);
        gl_FragColor = vec4(col, uOpacity * mix(0.62, 1.0, alphaFade));
      }
    `,
  });
}

/**
 * Turbulent supersonic heat-wave shock ring shader with white-hot inner core and frayed plasma edge.
 */
export function createShockwaveRingMaterial(
  coreHex: string,
  edgeHex: string
): THREE.ShaderMaterial {
  return new THREE.ShaderMaterial({
    transparent: true,
    depthWrite: false,
    side: THREE.DoubleSide,
    blending: THREE.AdditiveBlending,
    uniforms: {
      uTime: { value: 0 },
      uOpacity: { value: 0 },
      uCore: { value: new THREE.Color(coreHex) },
      uEdge: { value: new THREE.Color(edgeHex) },
    },
    vertexShader: /* glsl */ `
      varying vec2 vUv;
      varying vec3 vNormalView;
      varying vec3 vViewPos;
      varying vec3 vLocalPos;
      void main() {
        vUv = uv;
        vLocalPos = position;
        vec4 mv = modelViewMatrix * vec4(position, 1.0);
        vViewPos = -mv.xyz;
        vNormalView = normalize(normalMatrix * normal);
        gl_Position = projectionMatrix * mv;
      }
    `,
    fragmentShader: /* glsl */ `
      ${GLSL_NOISE}
      uniform float uTime;
      uniform float uOpacity;
      uniform vec3 uCore;
      uniform vec3 uEdge;
      varying vec2 vUv;
      varying vec3 vNormalView;
      varying vec3 vViewPos;
      varying vec3 vLocalPos;
      void main() {
        float ang = atan(vLocalPos.y, vLocalPos.x);
        float n1 = vfxFbm(vec2(ang * 3.5 - uTime * 3.4, vUv.y * 6.0 + uTime * 2.2));
        float n2 = vfxFbm(vec2(vUv.x * 14.0 + uTime * 4.5, vUv.y * 5.0 - uTime * 2.8));
        float turb = clamp(n1 * 0.55 + n2 * 0.45, 0.0, 1.0);

        float facing = abs(dot(normalize(vNormalView), normalize(vViewPos)));
        float coreMask = pow(clamp(facing * 0.7 + turb * 0.55, 0.0, 1.0), 1.6);
        float streak = smoothstep(0.28, 0.88, turb);

        vec3 col = mix(uEdge, uCore, clamp(coreMask * 1.25, 0.0, 1.0)) * (0.85 + streak * 0.65);
        float alpha = (0.32 + streak * 0.68) * uOpacity;
        if (alpha < 0.008) discard;
        gl_FragColor = vec4(col, min(1.0, alpha));
      }
    `,
  });
}

/**
 * Incandescent FBM-streaked energy slash / wind-blade shader.
 */
export function createVolumetricSlashMaterial(
  coreHex: string,
  edgeHex: string
): THREE.ShaderMaterial {
  return new THREE.ShaderMaterial({
    transparent: true,
    depthWrite: false,
    side: THREE.DoubleSide,
    blending: THREE.AdditiveBlending,
    uniforms: {
      uTime: { value: 0 },
      uOpacity: { value: 0 },
      uCore: { value: new THREE.Color(coreHex) },
      uEdge: { value: new THREE.Color(edgeHex) },
    },
    vertexShader: /* glsl */ `
      varying vec2 vUv;
      void main() {
        vUv = uv;
        gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0);
      }
    `,
    fragmentShader: /* glsl */ `
      ${GLSL_NOISE}
      uniform float uTime;
      uniform float uOpacity;
      uniform vec3 uCore;
      uniform vec3 uEdge;
      varying vec2 vUv;
      void main() {
        float taperX = sin(clamp(vUv.x, 0.0, 1.0) * 3.14159265);
        float centerY = 1.0 - abs(vUv.y * 2.0 - 1.0);
        float n = vfxFbm(vec2(vUv.x * 8.0 - uTime * 7.5, vUv.y * 4.5));
        float spine = pow(clamp(centerY, 0.0, 1.0), 2.4) * taperX;
        float trail = pow(clamp(centerY * (0.65 + n * 0.65), 0.0, 1.0), 1.1) * pow(taperX, 0.6);

        vec3 col = mix(uEdge, uCore, clamp(spine * 1.6, 0.0, 1.0)) * (0.95 + n * 0.55);
        float alpha = clamp(trail * 0.95 + spine * 0.5, 0.0, 1.0) * uOpacity;
        if (alpha < 0.008) discard;
        gl_FragColor = vec4(col, alpha);
      }
    `,
  });
}

/**
 * Flowing martial-arts water-stream shader with white foam crests and Fresnel glint (Garou Fist).
 */
export function createRealisticWaterMaterial(
  deepHex: string,
  foamHex: string
): THREE.ShaderMaterial {
  return new THREE.ShaderMaterial({
    transparent: true,
    depthWrite: false,
    side: THREE.DoubleSide,
    blending: THREE.NormalBlending,
    uniforms: {
      uTime: { value: 0 },
      uOpacity: { value: 0 },
      uDeep: { value: new THREE.Color(deepHex) },
      uFoam: { value: new THREE.Color(foamHex) },
    },
    vertexShader: /* glsl */ `
      varying vec2 vUv;
      varying vec3 vNormalView;
      varying vec3 vViewPos;
      void main() {
        vUv = uv;
        vec4 mv = modelViewMatrix * vec4(position, 1.0);
        vViewPos = -mv.xyz;
        vNormalView = normalize(normalMatrix * normal);
        gl_Position = projectionMatrix * mv;
      }
    `,
    fragmentShader: /* glsl */ `
      ${GLSL_NOISE}
      uniform float uTime;
      uniform float uOpacity;
      uniform vec3 uDeep;
      uniform vec3 uFoam;
      varying vec2 vUv;
      varying vec3 vNormalView;
      varying vec3 vViewPos;
      void main() {
        vec2 uv = vec2(vUv.x * 12.0 - uTime * 4.8, vUv.y * 3.5 + sin(vUv.x * 10.0) * 0.25);
        float flow = vfxFbm(uv);
        float caustic = vfxFbm(uv * 2.1 + vec2(-uTime * 2.5, uTime * 1.4));
        float foam = smoothstep(0.56, 0.86, flow * 0.55 + caustic * 0.45);
        float fresnel = pow(1.0 - abs(dot(normalize(vNormalView), normalize(vViewPos))), 2.0);
        float tip = smoothstep(0.0, 0.08, vUv.x) * smoothstep(1.0, 0.88, vUv.x);

        vec3 col = mix(uDeep, uFoam, clamp(foam * 0.85 + fresnel * 0.55, 0.0, 1.0));
        float alpha = (0.55 + foam * 0.4 + fresnel * 0.25) * tip * uOpacity;
        if (alpha < 0.008) discard;
        gl_FragColor = vec4(col, min(1.0, alpha));
      }
    `,
  });
}

/**
 * Generates a high-detail 512px radial scorched impact crater + branching glowing ground fissure decal.
 */
export function createGroundCraterDecalTexture(
  crackHex: string,
  rimGlowHex: string,
  size = 512
): THREE.CanvasTexture {
  const px = Math.max(256, Math.round(size));
  const canvas = document.createElement('canvas');
  canvas.width = px;
  canvas.height = px;
  const ctx = canvas.getContext('2d');
  if (ctx) {
    const cx = px * 0.5;
    const cy = px * 0.5;

    // Charred scorched basalt soot core fading cleanly into ground
    const soot = ctx.createRadialGradient(cx, cy, px * 0.04, cx, cy, px * 0.48);
    soot.addColorStop(0.0, 'rgba(6, 6, 10, 0.94)');
    soot.addColorStop(0.35, 'rgba(15, 16, 24, 0.76)');
    soot.addColorStop(0.68, 'rgba(24, 24, 32, 0.34)');
    soot.addColorStop(1.0, 'rgba(0, 0, 0, 0)');
    ctx.fillStyle = soot;
    ctx.fillRect(0, 0, px, px);

    // Outer ambient heat glow
    const glow = ctx.createRadialGradient(cx, cy, 0, cx, cy, px * 0.36);
    glow.addColorStop(0.0, rimGlowHex + '66');
    glow.addColorStop(0.5, crackHex + '22');
    glow.addColorStop(1.0, 'rgba(0, 0, 0, 0)');
    ctx.fillStyle = glow;
    ctx.fillRect(0, 0, px, px);

    // Jagged branching radial shock fractures
    const branches = 14;
    for (let i = 0; i < branches; i++) {
      const baseAngle = (i / branches) * Math.PI * 2 + Math.sin(i * 7.3) * 0.14;
      const steps = 9;
      let curX = cx + Math.cos(baseAngle) * (px * 0.03);
      let curY = cy + Math.sin(baseAngle) * (px * 0.03);
      const pts: Array<[number, number]> = [[curX, curY]];
      for (let s = 1; s <= steps; s++) {
        const frac = s / steps;
        const r = px * (0.04 + frac * 0.41);
        const jitter = Math.sin(i * 19.1 + s * 11.7) * 0.12;
        const a = baseAngle + jitter;
        curX = cx + Math.cos(a) * r;
        curY = cy + Math.sin(a) * r;
        pts.push([curX, curY]);
      }

      // Outer shadow fissure trench
      ctx.strokeStyle = 'rgba(0, 0, 0, 0.85)';
      ctx.lineWidth = 7;
      ctx.lineCap = 'round';
      ctx.lineJoin = 'round';
      ctx.beginPath();
      pts.forEach(([x, y], idx) => (idx === 0 ? ctx.moveTo(x, y) : ctx.lineTo(x, y)));
      ctx.stroke();

      // Inner glowing energy fissure
      ctx.shadowColor = rimGlowHex;
      ctx.shadowBlur = 12;
      ctx.strokeStyle = crackHex;
      ctx.lineWidth = 2.6;
      ctx.beginPath();
      pts.forEach(([x, y], idx) => (idx === 0 ? ctx.moveTo(x, y) : ctx.lineTo(x, y)));
      ctx.stroke();
      ctx.shadowBlur = 0;
    }

    // Concentric shatter rim crack
    ctx.strokeStyle = 'rgba(10, 10, 14, 0.65)';
    ctx.lineWidth = 4;
    ctx.beginPath();
    ctx.arc(cx, cy, px * 0.24, 0, Math.PI * 2);
    ctx.stroke();
  }
  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  return tex;
}

/**
 * Pure stark Black-and-White Sakuga Ink Impact Frame shader (radial ink spikes, fractured ring, & inverted flash).
 */
export function createInkImpactMaterial(): THREE.ShaderMaterial {
  return new THREE.ShaderMaterial({
    transparent: true,
    depthTest: false,
    depthWrite: false,
    side: THREE.DoubleSide,
    uniforms: {
      uTime: { value: 0 },
      uOpacity: { value: 0 },
    },
    vertexShader: /* glsl */ `
      varying vec2 vUv;
      void main() {
        vUv = uv;
        gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0);
      }
    `,
    fragmentShader: /* glsl */ `
      ${GLSL_NOISE}
      uniform float uTime;
      uniform float uOpacity;
      varying vec2 vUv;
      void main() {
        vec2 p = vUv * 2.0 - 1.0;
        float r = length(p);
        float ang = atan(p.y, p.x);

        // Razor-sharp radial sakuga ink spikes
        float rays = vfxNoise(vec2(ang * 24.0, floor(uTime * 30.0) * 1.7));
        float raysFine = vfxNoise(vec2(ang * 56.0 + 3.1, r * 3.0));
        float spikeMask = step(0.46, rays * 0.65 + raysFine * 0.35 + (1.0 - smoothstep(0.05, 0.72, r)) * 0.45);

        // Jagged concentric fracture ring
        float frac = vfxFbm(vec2(ang * 6.0, uTime * 8.0));
        float ringDist = abs(r - (0.36 + frac * 0.22));
        float ring = 1.0 - step(0.035, ringDist);

        // Alternate stark black vs stark white like real anime impact frames
        float bw = clamp(spikeMask - ring * 0.9, 0.0, 1.0);
        // Inner white flash core surrounded by stark black void spikes
        if (r < 0.14) bw = 1.0;
        vec3 col = mix(vec3(0.02, 0.02, 0.03), vec3(1.0, 0.99, 0.95), bw);
        float edgeAlpha = 1.0 - smoothstep(0.86, 1.0, r);
        gl_FragColor = vec4(col, edgeAlpha * uOpacity);
      }
    `,
  });
}

/**
 * High-voltage overloaded lightning plasma shader: blinding white-hot inner core wrapped in chaotic gold & deep orange arcs.
 */
export function createLightningPlasmaMaterial(
  coreHex = '#ffffff',
  midHex = '#facc15',
  outerHex = '#ea580c'
): THREE.ShaderMaterial {
  return new THREE.ShaderMaterial({
    transparent: true,
    depthWrite: false,
    side: THREE.DoubleSide,
    blending: THREE.AdditiveBlending,
    uniforms: {
      uTime: { value: 0 },
      uOpacity: { value: 0 },
      uCore: { value: new THREE.Color(coreHex) },
      uMid: { value: new THREE.Color(midHex) },
      uOuter: { value: new THREE.Color(outerHex) },
    },
    vertexShader: /* glsl */ `
      uniform float uTime;
      varying vec2 vUv;
      varying vec3 vNormalView;
      varying vec3 vViewPos;
      void main() {
        vUv = uv;
        vec3 pos = position;
        float crack = sin(uv.x * 36.0 - uTime * 28.0) * cos(uv.y * 14.0 + uTime * 21.0) * 0.045;
        pos += normal * crack;
        vec4 mv = modelViewMatrix * vec4(pos, 1.0);
        vViewPos = -mv.xyz;
        vNormalView = normalize(normalMatrix * normal);
        gl_Position = projectionMatrix * mv;
      }
    `,
    fragmentShader: /* glsl */ `
      ${GLSL_NOISE}
      uniform float uTime;
      uniform float uOpacity;
      uniform vec3 uCore;
      uniform vec3 uMid;
      uniform vec3 uOuter;
      varying vec2 vUv;
      varying vec3 vNormalView;
      varying vec3 vViewPos;
      void main() {
        float facing = abs(dot(normalize(vNormalView), normalize(vViewPos)));
        float n1 = vfxFbm(vec2(vUv.x * 10.0 - uTime * 11.0, vUv.y * 6.0 + uTime * 5.0));
        float n2 = vfxFbm(vec2(vUv.x * 22.0 + uTime * 15.0, vUv.y * 12.0 - uTime * 8.0));
        float arc = pow(1.0 - abs(fract(vUv.y * 3.0 + n1 * 1.4 - uTime * 2.5) * 2.0 - 1.0), 4.0);

        float core = pow(facing, 2.0) * (0.7 + n2 * 0.45);
        float corona = pow(facing, 0.55) * (0.45 + n1 * 0.75) + arc * 0.85;

        vec3 col = mix(uOuter, uMid, smoothstep(0.25, 0.72, corona));
        col = mix(col, uCore, clamp(core * 1.55 + arc * 0.55, 0.0, 1.0));
        col *= 1.15 + arc * 0.65;

        float alpha = clamp(corona * 0.75 + core * 0.65, 0.0, 1.0) * uOpacity;
        if (alpha < 0.008) discard;
        gl_FragColor = vec4(col, alpha);
      }
    `,
  });
}


