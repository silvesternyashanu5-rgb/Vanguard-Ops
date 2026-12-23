import * as THREE from 'three';
import { OperatorSkin } from '../types/game';

/**
 * Generates a curved, tapered 3D anime/movie hair strand ribbon using custom BufferGeometry.
 * Starts thick & rounded at the scalp root (t=0) and tapers smoothly to a sharp sculpted tip (t=1),
 * with natural quadratic arch bend, subtle twist, and diamond cross-section so it catches crisp
 * specular highlights from every camera angle instead of looking like flat cones.
 */
function buildTaperedHairStrandGeo(opts: {
  length: number;
  width: number;
  thickness: number;
  bendZ?: number;
  bendX?: number;
  bendY?: number;
  twist?: number;
  segments?: number;
  tipSharpness?: number;
  rootWidthMul?: number;
}): THREE.BufferGeometry {
  const segs = opts.segments ?? 9;
  const len = opts.length;
  const wBase = opts.width * 0.5;
  const tBase = opts.thickness * 0.5;
  const bendZ = opts.bendZ ?? 0;
  const bendX = opts.bendX ?? 0;
  const bendY = opts.bendY ?? 0;
  const twist = opts.twist ?? 0;
  const tipSharp = opts.tipSharpness ?? 1.25;
  const rootMul = opts.rootWidthMul ?? 0.88;

  // 6-vertex rounded hexagon/diamond ring per segment for lush smooth shading
  const ringPts = 6;
  const positions: number[] = [];
  const uvs: number[] = [];
  const indices: number[] = [];

  for (let i = 0; i <= segs; i++) {
    const t = i / segs;
    // Slight swell right after root, tapering cleanly to tip
    const profile =
      t < 0.18
        ? rootMul + (1 - rootMul) * (t / 0.18)
        : Math.pow(Math.max(0, 1 - (t - 0.18) / 0.82), tipSharp);
    const rw = wBase * Math.max(0.015, profile);
    const rt = tBase * Math.max(0.015, profile);

    const cx = bendX * t * t;
    const cy = t * len + bendY * t * t;
    const cz = bendZ * t * t;

    // Tangent direction for clean perpendicular ring orientation
    const tx = 2 * bendX * t;
    const ty = len + 2 * bendY * t;
    const tz = 2 * bendZ * t;
    const tangent = new THREE.Vector3(tx, ty, tz).normalize();
    const refUp = Math.abs(tangent.z) < 0.9 ? new THREE.Vector3(0, 0, 1) : new THREE.Vector3(1, 0, 0);
    const right = new THREE.Vector3().crossVectors(refUp, tangent).normalize();
    const fwd = new THREE.Vector3().crossVectors(tangent, right).normalize();

    const tw = twist * t;
    const cosTw = Math.cos(tw);
    const sinTw = Math.sin(tw);

    for (let j = 0; j < ringPts; j++) {
      const ang = (j / ringPts) * Math.PI * 2;
      const lx = Math.cos(ang) * rw;
      const lz = Math.sin(ang) * rt * (Math.sin(ang) > 0 ? 1.15 : 0.72); // fuller outer ridge
      const rx = lx * cosTw - lz * sinTw;
      const rz = lx * sinTw + lz * cosTw;

      positions.push(
        cx + right.x * rx + fwd.x * rz,
        cy + right.y * rx + fwd.y * rz,
        cz + right.z * rx + fwd.z * rz
      );
      uvs.push(j / ringPts, t);
    }
  }

  for (let i = 0; i < segs; i++) {
    const rowA = i * ringPts;
    const rowB = (i + 1) * ringPts;
    for (let j = 0; j < ringPts; j++) {
      const jn = (j + 1) % ringPts;
      indices.push(rowA + j, rowB + j, rowA + jn);
      indices.push(rowA + jn, rowB + j, rowB + jn);
    }
  }

  const geo = new THREE.BufferGeometry();
  geo.setAttribute('position', new THREE.Float32BufferAttribute(positions, 3));
  geo.setAttribute('uv', new THREE.Float32BufferAttribute(uvs, 2));
  geo.setIndex(indices);
  geo.computeVertexNormals();
  return geo;
}

/**
 * Generates an anisotropic hair strand albedo+normal texture pair so hair gleams
 * naturally like movie/anime rendered hair rather than matte plastic clay.
 */
let hairNormalCache: THREE.CanvasTexture | null = null;
function getHairNormalMap(): THREE.CanvasTexture {
  if (hairNormalCache) return hairNormalCache;
  const size = 256;
  const canvas = document.createElement('canvas');
  canvas.width = size;
  canvas.height = size;
  const ctx = canvas.getContext('2d')!;
  ctx.fillStyle = 'rgb(128,128,255)';
  ctx.fillRect(0, 0, size, size);

  // Fine vertical hair fiber striations
  for (let x = 0; x < size; x += 2) {
    const shade = 92 + Math.floor((Math.sin(x * 0.7) * 0.5 + 0.5) * 72 + (Math.sin(x * 2.13) * 0.5 + 0.5) * 28);
    ctx.fillStyle = `rgb(${shade},128,248)`;
    ctx.fillRect(x, 0, 1.5, size);
  }
  const tex = new THREE.CanvasTexture(canvas);
  tex.wrapS = THREE.RepeatWrapping;
  tex.wrapT = THREE.RepeatWrapping;
  tex.colorSpace = THREE.NoColorSpace;
  hairNormalCache = tex;
  return tex;
}

function makeHairMaterial(
  colorHex: string,
  opts?: {
    emissiveHex?: string;
    emissiveIntensity?: number;
    sheenColor?: string;
    roughness?: number;
    metalness?: number;
    gradientTipHex?: string;
  }
): THREE.MeshPhysicalMaterial {
  const baseCol = new THREE.Color(colorHex);
  const sheenCol = opts?.sheenColor
    ? new THREE.Color(opts.sheenColor)
    : baseCol.clone().lerp(new THREE.Color('#ffffff'), 0.42);

  let map: THREE.CanvasTexture | null = null;
  if (opts?.gradientTipHex) {
    const c = document.createElement('canvas');
    c.width = 64;
    c.height = 128;
    const ctx = c.getContext('2d')!;
    const grad = ctx.createLinearGradient(0, 128, 0, 0);
    grad.addColorStop(0.0, colorHex);
    grad.addColorStop(0.62, colorHex);
    grad.addColorStop(1.0, opts.gradientTipHex);
    ctx.fillStyle = grad;
    ctx.fillRect(0, 0, 64, 128);
    map = new THREE.CanvasTexture(c);
    map.colorSpace = THREE.SRGBColorSpace;
  }

  const mat = new THREE.MeshPhysicalMaterial({
    color: map ? '#ffffff' : baseCol,
    map,
    normalMap: getHairNormalMap(),
    normalScale: new THREE.Vector2(0.7, 0.7),
    roughness: opts?.roughness ?? 0.34,
    metalness: opts?.metalness ?? 0.08,
    clearcoat: 0.42,
    clearcoatRoughness: 0.36,
    sheen: 0.75,
    sheenRoughness: 0.42,
    sheenColor: sheenCol,
    envMapIntensity: 0.55,
    emissive: opts?.emissiveHex ? new THREE.Color(opts.emissiveHex) : new THREE.Color('#000000'),
    emissiveIntensity: opts?.emissiveIntensity ?? 0,
    side: THREE.DoubleSide,
  });
  mat.userData.realismUpgraded = true;
  return mat;
}

/** Smoothly fitted scalp cap seated tightly on the cranium with zero gap or boxy seam */
function addFittedScalpCap(
  hairGroup: THREE.Group,
  mat: THREE.Material,
  radius: number = 0.168,
  coverBottomAngle: number = Math.PI * 0.56
): THREE.Mesh {
  const geo = new THREE.SphereGeometry(radius, 24, 16, 0, Math.PI * 2, 0, coverBottomAngle);
  geo.scale(0.95, 1.07, 1.03);
  const cap = new THREE.Mesh(geo, mat);
  cap.position.set(0, 0.014, -0.012);
  cap.castShadow = true;
  cap.receiveShadow = true;
  hairGroup.add(cap);
  return cap;
}

function addStrand(
  hairGroup: THREE.Group,
  mat: THREE.Material,
  pos: [number, number, number],
  rot: [number, number, number],
  strandOpts: Parameters<typeof buildTaperedHairStrandGeo>[0]
): THREE.Mesh {
  const mesh = new THREE.Mesh(buildTaperedHairStrandGeo(strandOpts), mat);
  mesh.position.set(pos[0], pos[1], pos[2]);
  mesh.rotation.set(rot[0], rot[1], rot[2]);
  mesh.castShadow = true;
  mesh.receiveShadow = true;
  hairGroup.add(mesh);
  return mesh;
}

/**
 * Removes legacy low-poly cone hair spikes / simple sphere hair caps so the upgraded
 * curved layered anime/movie hair mounts cleanly onto the sculpted cranium.
 */
function stripLegacyHair(group: THREE.Group, headY: number): void {
  const toRemove: THREE.Object3D[] = [];
  group.traverse(obj => {
    if (obj === group) return;
    if (obj.name === 'GokuHair' || obj.name === 'UpgradedHeroHair') {
      toRemove.push(obj);
      return;
    }
    if (!(obj instanceof THREE.Mesh)) return;
    if (obj.parent?.name === 'GokuHair' || obj.parent?.name === 'UpgradedHeroHair') return;

    const geo = obj.geometry;
    // Legacy spiky ConeGeometry hair pieces sitting around crown height
    if (geo instanceof THREE.ConeGeometry && obj.position.y >= headY - 0.06 && obj.position.y <= headY + 0.34) {
      const p = geo.parameters;
      // Preserve tiny skin noses and wide metallic tiaras/crowns; strip hair cones
      if (p.radius >= 0.025 && p.height >= 0.1 && Math.abs(obj.position.z) < 0.22) {
        const mat = obj.material as THREE.MeshStandardMaterial | undefined;
        const isMetallicCrown = mat && mat.metalness >= 0.72 && p.radius >= 0.1;
        if (!isMetallicCrown) {
          toRemove.push(obj);
        }
      }
    }
    // Legacy partial hemisphere hair caps sitting right on top of the head
    if (geo instanceof THREE.SphereGeometry) {
      const p = geo.parameters;
      if (
        p.thetaLength !== undefined &&
        p.thetaLength < Math.PI * 0.8 &&
        p.radius >= 0.14 &&
        p.radius <= 0.21 &&
        obj.position.y >= headY - 0.04 &&
        obj.position.y <= headY + 0.1
      ) {
        toRemove.push(obj);
      }
    }
  });
  for (const obj of toRemove) {
    obj.parent?.remove(obj);
  }
}

/** Finds head center Y by scanning for the sculpted cranium sphere/head mesh */
function detectHeadCenter(group: THREE.Group): number {
  let bestY = 1.66;
  let found = false;
  group.traverse(obj => {
    if (!(obj instanceof THREE.Mesh)) return;
    if (obj.position.y >= 1.48 && obj.position.y <= 1.82 && Math.abs(obj.position.x) < 0.05 && Math.abs(obj.position.z) < 0.05) {
      if (obj.geometry instanceof THREE.SphereGeometry) {
        const r = obj.geometry.parameters.radius;
        if (r >= 0.145 && r <= 0.185 && (obj.geometry.parameters.thetaLength === undefined || obj.geometry.parameters.thetaLength > Math.PI * 0.85)) {
          bestY = obj.position.y;
          found = true;
        }
      } else if (!found && obj.geometry.boundingSphere && obj.geometry.boundingSphere.radius >= 0.13 && obj.geometry.boundingSphere.radius <= 0.22) {
        bestY = obj.position.y;
        found = true;
      }
    }
  });
  return bestY;
}

// ============================================================================
// ANIME & MOVIE ACCURATE SCULPTED HAIR ARCHITECTS
// ============================================================================

function buildGokuHair(hg: THREE.Group, pat: string, skin?: OperatorSkin): void {
  const isSSJ = pat.includes('ssj');
  const isSSJ3 = pat === 'goku_ssj3';
  const isSSG = pat === 'goku_ssg';
  const isSSB = pat === 'goku_ssb';
  const isUI = pat === 'goku_ui_sign' || pat === 'goku_mui';
  const isMUI = pat === 'goku_mui';

  const hairHex = isSSG
    ? '#dc2626'
    : isSSB
    ? '#06b6d4'
    : isMUI
    ? '#e2e8f0'
    : isUI
    ? '#18181b'
    : isSSJ || isSSJ3
    ? '#facc15'
    : skin?.hairColor || '#141419';

  const isGlowing = isSSJ || isSSJ3 || isSSG || isSSB || isMUI;
  const mat = makeHairMaterial(hairHex, {
    emissiveHex: isGlowing ? hairHex : isUI ? '#60a5fa' : undefined,
    emissiveIntensity: isGlowing ? 0.34 : isUI ? 0.12 : 0,
    roughness: isGlowing ? 0.24 : 0.3,
    sheenColor: isUI ? '#93c5fd' : isGlowing ? '#ffffff' : '#64748b',
  });

  addFittedScalpCap(hg, mat, 0.166, Math.PI * 0.58);

  if (isSSJ || isSSJ3 || isSSB) {
    // Fierce upward sweeping Super Saiyan crown spikes (iconic sweeping silhouette!)
    addStrand(hg, mat, [0, 0.08, -0.02], [-0.14, 0, 0.04], { length: 0.36, width: 0.115, thickness: 0.09, bendZ: -0.1, bendX: 0.03 });
    addStrand(hg, mat, [-0.08, 0.06, -0.02], [-0.2, 0.1, 0.42], { length: 0.34, width: 0.105, thickness: 0.08, bendZ: -0.08, bendX: -0.06 });
    addStrand(hg, mat, [0.08, 0.06, -0.02], [-0.2, -0.1, -0.42], { length: 0.34, width: 0.105, thickness: 0.08, bendZ: -0.08, bendX: 0.06 });
    addStrand(hg, mat, [-0.12, 0.02, -0.04], [-0.3, 0.25, 0.85], { length: 0.29, width: 0.095, thickness: 0.075, bendZ: -0.06 });
    addStrand(hg, mat, [0.12, 0.02, -0.04], [-0.3, -0.25, -0.85], { length: 0.29, width: 0.095, thickness: 0.075, bendZ: -0.06 });
    // Center parted forehead Super Saiyan bangs
    addStrand(hg, mat, [-0.038, 0.09, 0.12], [2.42, 0.08, 0.14], { length: 0.18, width: 0.056, thickness: 0.044, bendZ: 0.03 });
    addStrand(hg, mat, [0.044, 0.09, 0.12], [2.36, -0.12, -0.16], { length: 0.21, width: 0.062, thickness: 0.048, bendZ: 0.035 });
    // Rear crown volume
    addStrand(hg, mat, [-0.07, 0.03, -0.11], [-1.05, 0.25, 0.35], { length: 0.26, width: 0.09, thickness: 0.07, bendZ: -0.06 });
    addStrand(hg, mat, [0.07, 0.03, -0.11], [-1.05, -0.25, -0.35], { length: 0.26, width: 0.09, thickness: 0.07, bendZ: -0.06 });
  } else {
    // Classic Base / SSG / UI asymmetrical Goku hair: 4 huge iconic left spikes, 3 smaller right spikes!
    addStrand(hg, mat, [-0.1, 0.05, -0.01], [-0.08, 0.08, 0.92], { length: 0.33, width: 0.115, thickness: 0.085, bendZ: -0.04, bendY: -0.05 });
    addStrand(hg, mat, [-0.12, 0.02, -0.02], [-0.12, 0.16, 1.38], { length: 0.31, width: 0.105, thickness: 0.08, bendZ: -0.05, bendY: -0.06 });
    addStrand(hg, mat, [-0.11, -0.03, -0.04], [-0.22, 0.25, 1.85], { length: 0.26, width: 0.095, thickness: 0.07, bendZ: -0.04 });
    addStrand(hg, mat, [-0.06, 0.09, -0.02], [-0.18, 0.04, 0.45], { length: 0.29, width: 0.108, thickness: 0.08, bendZ: -0.06 });

    // Right side (3 slightly smaller spikes jutting outward)
    addStrand(hg, mat, [0.09, 0.05, -0.01], [-0.08, -0.08, -0.96], { length: 0.29, width: 0.105, thickness: 0.078, bendZ: -0.04 });
    addStrand(hg, mat, [0.11, -0.01, -0.03], [-0.18, -0.2, -1.52], { length: 0.27, width: 0.095, thickness: 0.072, bendZ: -0.04 });
    addStrand(hg, mat, [0.06, 0.09, -0.03], [-0.18, -0.08, -0.4], { length: 0.26, width: 0.095, thickness: 0.072, bendZ: -0.05 });

    // Forehead sculpted curved bangs (iconic 3 hanging locks)
    addStrand(hg, mat, [-0.055, 0.09, 0.115], [2.42, 0.12, 0.22], { length: 0.18, width: 0.056, thickness: 0.044, bendZ: 0.03 });
    addStrand(hg, mat, [0.048, 0.095, 0.12], [2.38, -0.08, -0.18], { length: 0.2, width: 0.06, thickness: 0.046, bendZ: 0.03 });
    addStrand(hg, mat, [0.0, 0.1, 0.12], [2.5, 0.02, -0.04], { length: 0.15, width: 0.046, thickness: 0.036, bendZ: 0.02 });
  }

  // Rear nape hair flares (so back camera view looks unmistakably like Goku!)
  [-0.085, 0, 0.085].forEach((x, i) => {
    addStrand(hg, mat, [x, -0.03, -0.12], [-2.18, (i - 1) * -0.18, (i - 1) * 0.22], {
      length: 0.18,
      width: 0.075,
      thickness: 0.055,
      bendZ: -0.05,
    });
  });

  // SSJ3 cascading waist-length layered golden mane
  if (isSSJ3) {
    for (let i = -3; i <= 3; i++) {
      addStrand(hg, mat, [i * 0.052, 0.03, -0.12], [-2.88 + Math.abs(i) * 0.04, 0, i * 0.08], {
        length: 0.92 - Math.abs(i) * 0.06,
        width: 0.12,
        thickness: 0.085,
        bendZ: -0.16 + Math.abs(i) * 0.02,
        bendX: i * 0.02,
      });
    }
  }
}

function buildSupermanHair(hg: THREE.Group): void {
  const mat = makeHairMaterial('#111827', {
    sheenColor: '#475569',
    roughness: 0.28,
  });
  addFittedScalpCap(hg, mat, 0.163, Math.PI * 0.56);

  // Slick swept-back executive crown wave (classic Henry Cavill / comic Superman volume)
  for (let i = -2; i <= 2; i++) {
    addStrand(hg, mat, [i * 0.042, 0.12, 0.08 - Math.abs(i) * 0.015], [-1.32, i * -0.1, i * 0.08], {
      length: 0.21 - Math.abs(i) * 0.018,
      width: 0.072,
      thickness: 0.042,
      bendZ: -0.06,
      bendY: 0.02,
    });
  }
  // Tapered temples & clean combed back nape
  [-1, 1].forEach(s => {
    addStrand(hg, mat, [s * 0.145, 0.04, 0.02], [-1.85, s * -0.25, s * -0.35], {
      length: 0.14,
      width: 0.055,
      thickness: 0.03,
      bendZ: -0.03,
    });
  });
  [-0.07, 0, 0.07].forEach(x => {
    addStrand(hg, mat, [x, -0.01, -0.135], [-2.72, 0, x * 0.6], {
      length: 0.13,
      width: 0.068,
      thickness: 0.036,
      bendZ: -0.025,
    });
  });

  // Iconic Superman forehead S-curl lock!
  const curlCurve = new THREE.CatmullRomCurve3([
    new THREE.Vector3(-0.025, 0.115, 0.142),
    new THREE.Vector3(0.012, 0.078, 0.168),
    new THREE.Vector3(0.002, 0.048, 0.162),
    new THREE.Vector3(-0.024, 0.056, 0.156),
  ]);
  const sCurl = new THREE.Mesh(new THREE.TubeGeometry(curlCurve, 14, 0.014, 8, false), mat);
  sCurl.castShadow = true;
  hg.add(sCurl);
}

function buildNarutoHair(hg: THREE.Group, pat: string): void {
  const isGlowing = pat === 'naruto_kcm2' || pat === 'naruto_baryon' || pat === 'naruto_sixpaths';
  const mat = makeHairMaterial(pat === 'naruto_baryon' ? '#fb923c' : '#facc15', {
    emissiveHex: isGlowing ? '#f59e0b' : undefined,
    emissiveIntensity: isGlowing ? 0.35 : 0,
    sheenColor: '#fef9c3',
  });
  addFittedScalpCap(hg, mat, 0.164, Math.PI * 0.56);

  // Leaf Village headband sitting cleanly beneath Naruto's spiky crown!
  const bandMat = new THREE.MeshStandardMaterial({ color: pat === 'naruto_sixpaths' ? '#09090b' : '#1e3a8a', roughness: 0.65 });
  const band = new THREE.Mesh(new THREE.CylinderGeometry(0.164, 0.162, 0.052, 24, 1, true), bandMat);
  band.position.set(0, 0.068, 0.004);
  hg.add(band);
  const plateMat = new THREE.MeshStandardMaterial({ color: '#cbd5e1', metalness: 0.88, roughness: 0.2 });
  const plate = new THREE.Mesh(new THREE.BoxGeometry(0.12, 0.036, 0.022), plateMat);
  plate.position.set(0, 0.068, 0.164);
  hg.add(plate);

  // Radial spiky blonde crown tuft (distinct shorter uniform spikes than Goku!)
  const ringCount = 9;
  for (let i = 0; i < ringCount; i++) {
    const ang = (i / ringCount) * Math.PI * 2;
    addStrand(
      hg,
      mat,
      [Math.sin(ang) * 0.095, 0.115, Math.cos(ang) * 0.095 - 0.015],
      [Math.cos(ang) * 0.72, 0, -Math.sin(ang) * 0.72],
      { length: 0.165, width: 0.072, thickness: 0.056, bendZ: -0.02 }
    );
  }
  addStrand(hg, mat, [0, 0.14, -0.01], [-0.15, 0, 0], { length: 0.17, width: 0.08, thickness: 0.06 });
  // Cheek framing spikes below headband
  [-1, 1].forEach(s => {
    addStrand(hg, mat, [s * 0.145, 0.04, 0.06], [2.45, s * -0.35, s * 0.3], {
      length: 0.13,
      width: 0.048,
      thickness: 0.036,
    });
  });
}

function buildGojoHair(hg: THREE.Group, pat: string): void {
  const mat = makeHairMaterial('#f1f5f9', {
    sheenColor: '#e0f2fe',
    emissiveHex: '#e2e8f0',
    emissiveIntensity: 0.08,
    roughness: 0.28,
  });
  addFittedScalpCap(hg, mat, 0.164, Math.PI * 0.56);

  const isBlindfold = pat === 'gojo_blindfold';
  if (isBlindfold) {
    // Tall gravity-defying brushed-up white spiky hairstyle above black blindfold!
    for (let i = -3; i <= 3; i++) {
      addStrand(hg, mat, [i * 0.042, 0.11, 0.01 - Math.abs(i) * 0.015], [-0.22 - Math.abs(i) * 0.05, 0, -i * 0.22], {
        length: 0.24 - Math.abs(i) * 0.018,
        width: 0.072,
        thickness: 0.054,
        bendZ: -0.04,
      });
    }
    for (let i = -2; i <= 2; i++) {
      addStrand(hg, mat, [i * 0.055, 0.09, -0.09], [-0.75, 0, -i * 0.18], {
        length: 0.2,
        width: 0.068,
        thickness: 0.052,
        bendZ: -0.03,
      });
    }
  } else {
    // Hair down sleek airy layered white locks over forehead & temples (Unsealed Six Eyes!)
    for (let i = -3; i <= 3; i++) {
      addStrand(hg, mat, [i * 0.042, 0.12, 0.105 - Math.abs(i) * 0.012], [2.42, -i * 0.08, -i * 0.12], {
        length: 0.175 + (i % 2 === 0 ? 0.025 : 0),
        width: 0.052,
        thickness: 0.032,
        bendZ: 0.03,
      });
    }
    for (let i = -2; i <= 2; i++) {
      addStrand(hg, mat, [i * 0.055, 0.06, -0.12], [-2.58, 0, -i * 0.12], {
        length: 0.2,
        width: 0.074,
        thickness: 0.042,
        bendZ: -0.03,
      });
    }
  }
}

function buildZenitsuHair(hg: THREE.Group): void {
  // Iconic square-cut layered golden-yellow hair with fiery orange tips!
  const mat = makeHairMaterial('#facc15', {
    gradientTipHex: '#ea580c',
    roughness: 0.34,
    sheenColor: '#fef08a',
  });
  addFittedScalpCap(hg, mat, 0.164, Math.PI * 0.56);

  // Blunt flared bowl-cut locks radiating cleanly around the head
  for (let i = 0; i < 12; i++) {
    const ang = (i / 12) * Math.PI * 2;
    const isFront = Math.cos(ang) > 0.35;
    addStrand(
      hg,
      mat,
      [Math.sin(ang) * 0.125, 0.09, Math.cos(ang) * 0.125],
      [Math.cos(ang) * (isFront ? 2.25 : 2.38), 0, -Math.sin(ang) * 2.28],
      {
        length: isFront ? 0.155 : 0.195,
        width: 0.092,
        thickness: 0.046,
        tipSharpness: 0.68, // boxy square-ended Demon Slayer locks!
        bendZ: isFront ? 0.035 : -0.04,
      }
    );
  }
}

function buildTanjiroHair(hg: THREE.Group): void {
  // Dark burgundy-black jagged swept-back forehead spikes
  const mat = makeHairMaterial('#2d1216', {
    gradientTipHex: '#991b1b',
    sheenColor: '#dc2626',
    roughness: 0.32,
  });
  addFittedScalpCap(hg, mat, 0.164, Math.PI * 0.56);

  // Iconic forehead-revealing flame-tipped spikes swept left & up
  for (let i = -3; i <= 3; i++) {
    addStrand(hg, mat, [i * 0.04, 0.11, 0.06 - Math.abs(i) * 0.015], [-0.45 + (i % 2) * 0.12, 0.12, -i * 0.25 - 0.15], {
      length: 0.22 - Math.abs(i) * 0.016,
      width: 0.072,
      thickness: 0.048,
      bendZ: -0.06,
      bendX: -0.04,
    });
  }
  // Swept side bangs & layered nape flares
  [-1, 1].forEach(s => {
    addStrand(hg, mat, [s * 0.142, 0.05, 0.05], [2.42, s * -0.25, s * 0.22], {
      length: 0.16,
      width: 0.056,
      thickness: 0.036,
    });
  });
  [-0.08, 0, 0.08].forEach(x => {
    addStrand(hg, mat, [x, -0.01, -0.125], [-2.5, 0, x * 0.45], {
      length: 0.17,
      width: 0.078,
      thickness: 0.044,
      bendZ: -0.04,
    });
  });
}

function buildMuzanHair(hg: THREE.Group): void {
  // Slick curly middle-parted jet-black Demon King hair (wavy volume!)
  const mat = makeHairMaterial('#0b0b0f', {
    sheenColor: '#4c1d95',
    roughness: 0.26,
  });
  addFittedScalpCap(hg, mat, 0.163, Math.PI * 0.56);

  [-1, 1].forEach(s => {
    // Soft curled side curtains framing cheeks
    addStrand(hg, mat, [s * 0.065, 0.11, 0.11], [2.42, s * -0.25, s * -0.22], {
      length: 0.22,
      width: 0.068,
      thickness: 0.042,
      bendX: s * 0.06,
      bendZ: 0.04,
      twist: s * 0.65,
    });
    addStrand(hg, mat, [s * 0.138, 0.06, 0.04], [2.52, s * -0.12, s * -0.15], {
      length: 0.23,
      width: 0.072,
      thickness: 0.044,
      bendX: s * 0.05,
      twist: s * 0.85,
    });
  });
  for (let i = -2; i <= 2; i++) {
    addStrand(hg, mat, [i * 0.056, 0.02, -0.13], [-2.72, 0, -i * 0.14], {
      length: 0.24,
      width: 0.078,
      thickness: 0.046,
      bendZ: -0.05,
      twist: i * 0.4,
    });
  }
}

function buildThorHair(hg: THREE.Group): void {
  // Flowing golden-blonde Asgardian shoulder-length waves
  const mat = makeHairMaterial('#d9a441', {
    gradientTipHex: '#f5d07a',
    sheenColor: '#fef9c3',
    roughness: 0.34,
  });
  addFittedScalpCap(hg, mat, 0.164, Math.PI * 0.56);

  for (let i = -3; i <= 3; i++) {
    addStrand(hg, mat, [i * 0.048, 0.04, -0.12], [-2.82, 0, -i * 0.12], {
      length: 0.38 - Math.abs(i) * 0.025,
      width: 0.088,
      thickness: 0.05,
      bendZ: -0.09,
      twist: i * 0.25,
    });
  }
  [-1, 1].forEach(s => {
    addStrand(hg, mat, [s * 0.145, 0.05, 0.03], [2.65, s * -0.18, s * 0.16], {
      length: 0.29,
      width: 0.068,
      thickness: 0.042,
      bendZ: -0.04,
      twist: s * 0.35,
    });
  });
}

function buildGarouHair(hg: THREE.Group, pat: string): void {
  // Iconic fierce twin wolf-horn swept silver-white hair!
  const isCosmic = pat === 'garou_cosmic';
  const mat = makeHairMaterial(
    isCosmic ? '#0f172a' : pat === 'garou_monster' ? '#b91c1c' : '#e2e8f0',
    {
      emissiveHex: isCosmic ? '#38bdf8' : pat === 'garou_monster' ? '#ef4444' : undefined,
      emissiveIntensity: isCosmic ? 0.35 : pat === 'garou_monster' ? 0.28 : 0,
      sheenColor: isCosmic ? '#a855f7' : '#ffffff',
    }
  );
  addFittedScalpCap(hg, mat, 0.162, Math.PI * 0.56);

  // Iconic twin sweeping upward-and-outward wolf horns
  [-1, 1].forEach(s => {
    addStrand(hg, mat, [s * 0.075, 0.08, 0.02], [-0.25, s * -0.22, s * -0.82], {
      length: 0.34,
      width: 0.115,
      thickness: 0.075,
      bendX: s * 0.09,
      bendZ: -0.08,
    });
    addStrand(hg, mat, [s * 0.12, 0.02, -0.03], [-0.45, s * -0.3, s * -1.18], {
      length: 0.26,
      width: 0.088,
      thickness: 0.062,
      bendX: s * 0.06,
      bendZ: -0.06,
    });
  });
  // Rear flared wolf mane
  [-0.08, 0, 0.08].forEach(x => {
    addStrand(hg, mat, [x, 0.02, -0.12], [-2.18, 0, -x * 1.4], {
      length: 0.2,
      width: 0.076,
      thickness: 0.052,
      bendZ: -0.06,
    });
  });
}

function buildLongLayeredHair(
  hg: THREE.Group,
  colorHex: string,
  opts?: {
    length?: number;
    tipHex?: string;
    emissiveHex?: string;
    emissiveIntensity?: number;
    hasBangs?: boolean;
    sweptSide?: boolean;
  }
): void {
  const mat = makeHairMaterial(colorHex, {
    gradientTipHex: opts?.tipHex,
    emissiveHex: opts?.emissiveHex,
    emissiveIntensity: opts?.emissiveIntensity ?? 0,
    roughness: 0.28,
  });
  addFittedScalpCap(hg, mat, 0.163, Math.PI * 0.56);

  const len = opts?.length ?? 0.48;
  for (let i = -3; i <= 3; i++) {
    addStrand(hg, mat, [i * 0.048, 0.04, -0.12], [-2.9 + Math.abs(i) * 0.02, 0, -i * 0.1], {
      length: len - Math.abs(i) * 0.035,
      width: 0.095,
      thickness: 0.05,
      bendZ: -0.09,
      twist: i * 0.18,
    });
  }
  [-1, 1].forEach(s => {
    addStrand(hg, mat, [s * 0.138, 0.06, 0.05], [2.62, s * -0.18, s * 0.12], {
      length: len * 0.68,
      width: 0.068,
      thickness: 0.04,
      bendZ: 0.03,
    });
  });
  if (opts?.hasBangs !== false) {
    for (let i = -2; i <= 2; i++) {
      addStrand(
        hg,
        mat,
        [i * 0.042 + (opts?.sweptSide ? 0.02 : 0), 0.115, 0.11],
        [2.4, opts?.sweptSide ? -0.18 : -i * 0.08, opts?.sweptSide ? -0.18 : -i * 0.08],
        { length: 0.155, width: 0.05, thickness: 0.03, bendZ: 0.03 }
      );
    }
  }
}

function buildSpikyStyledHair(
  hg: THREE.Group,
  colorHex: string,
  opts?: {
    height?: number;
    sweptBack?: boolean;
    emissiveHex?: string;
    emissiveIntensity?: number;
    streakHex?: string;
  }
): void {
  const mat = makeHairMaterial(colorHex, {
    emissiveHex: opts?.emissiveHex,
    emissiveIntensity: opts?.emissiveIntensity ?? 0,
    roughness: 0.3,
  });
  addFittedScalpCap(hg, mat, 0.163, Math.PI * 0.56);

  const h = opts?.height ?? 0.2;
  const tilt = opts?.sweptBack ? -0.82 : -0.35;

  for (let i = -3; i <= 3; i++) {
    const useStreak = Boolean(opts?.streakHex && i === -2);
    const sMat = useStreak ? makeHairMaterial(opts!.streakHex!, { roughness: 0.28 }) : mat;
    addStrand(hg, sMat, [i * 0.042, 0.1, 0.06 - Math.abs(i) * 0.02], [tilt, 0, -i * 0.22], {
      length: h - Math.abs(i) * 0.015,
      width: 0.072,
      thickness: 0.048,
      bendZ: opts?.sweptBack ? -0.07 : -0.03,
    });
  }
  for (let i = -2; i <= 2; i++) {
    addStrand(hg, mat, [i * 0.054, 0.03, -0.115], [-2.35, 0, -i * 0.16], {
      length: h * 0.92,
      width: 0.074,
      thickness: 0.046,
      bendZ: -0.05,
    });
  }
  [-1, 1].forEach(s => {
    addStrand(hg, mat, [s * 0.14, 0.05, 0.055], [2.42, s * -0.25, s * 0.2], {
      length: 0.15,
      width: 0.052,
      thickness: 0.034,
    });
  });
}

// ============================================================================
// PUBLIC ENTRY POINT: UPGRADE ANY HERO'S HAIR & PBR MATERIAL POLISH
// ============================================================================

export function applyHeroHairAndFinishUpgrade(group: THREE.Group, skin?: OperatorSkin): void {
  const pat = skin?.camoPattern || '';
  if (
    !pat ||
    pat.startsWith('saitama') ||
    pat.startsWith('flash_') ||
    pat.startsWith('ironman_') ||
    pat.startsWith('spiderman_') ||
    pat.startsWith('batman_') ||
    pat.startsWith('baby_')
  ) {
    return;
  }

  const headY = detectHeadCenter(group);
  stripLegacyHair(group, headY);

  const hg = new THREE.Group();
  hg.name = 'UpgradedHeroHair';
  hg.position.set(0, headY, 0);

  if (pat.startsWith('goku_')) {
    buildGokuHair(hg, pat, skin);
  } else if (pat.startsWith('superman_')) {
    buildSupermanHair(hg);
  } else if (pat.startsWith('naruto_')) {
    buildNarutoHair(hg, pat);
  } else if (pat.startsWith('gojo_')) {
    buildGojoHair(hg, pat);
  } else if (pat.startsWith('zenitsu_')) {
    buildZenitsuHair(hg);
  } else if (pat.startsWith('tanjiro_')) {
    buildTanjiroHair(hg);
  } else if (pat.startsWith('muzan_')) {
    buildMuzanHair(hg);
  } else if (pat.startsWith('thor_')) {
    buildThorHair(hg);
  } else if (pat.startsWith('garou_')) {
    buildGarouHair(hg, pat);
  } else if (pat.startsWith('king_')) {
    // Tall swept blonde pompadour spikes (King from One Punch Man!)
    buildSpikyStyledHair(hg, '#facc15', { height: 0.25, sweptBack: true });
  } else if (pat.startsWith('maxwell_')) {
    // Dark swept sorcerer hair with signature silver temple streak
    buildSpikyStyledHair(hg, '#18181b', { height: 0.21, sweptBack: true, streakHex: '#e2e8f0' });
  } else if (pat.startsWith('silvester_')) {
    // Sovereign swept obsidian-silver hair with gold sheen
    buildSpikyStyledHair(hg, skin?.hairColor || '#0f172a', {
      height: 0.23,
      sweptBack: true,
      streakHex: '#fbbf24',
      emissiveHex: pat === 'silvester_seraph' ? '#fde047' : undefined,
      emissiveIntensity: pat === 'silvester_seraph' ? 0.14 : 0,
    });
  } else if (pat.startsWith('lantern_')) {
    // Clean parted chestnut Hal Jordan cut
    buildSpikyStyledHair(hg, '#4a2c1d', { height: 0.16, sweptBack: true });
  } else if (pat.startsWith('shazam_')) {
    // Dark brown wavy classic hero hair
    buildSpikyStyledHair(hg, '#2b1b12', { height: 0.17, sweptBack: false });
  } else if (pat.startsWith('strange_')) {
    // Doctor Strange dark swept hair with classic silver wings on temples!
    buildSpikyStyledHair(hg, '#171717', { height: 0.18, sweptBack: true, streakHex: '#cbd5e1' });
  } else if (pat.startsWith('wanda_')) {
    // Scarlet Witch flowing auburn wavy hair
    buildLongLayeredHair(hg, '#7c2d12', { length: 0.5, tipHex: '#b91c1c', hasBangs: false, sweptSide: true });
  } else if (pat.startsWith('ww_')) {
    // Wonder Woman glossy raven flowing hair
    buildLongLayeredHair(hg, '#111827', { length: 0.54, hasBangs: false });
  } else if (pat.startsWith('aquaman_')) {
    // Aquaman swept wavy ocean-bronze hair
    buildLongLayeredHair(hg, '#3b2416', { length: 0.42, tipHex: '#92623a', hasBangs: false });
  } else if (pat.startsWith('heiliea_')) {
    // Heiliea cascading starlight silver-lavender waves
    buildLongLayeredHair(hg, skin?.hairColor || '#e0e7ff', {
      length: 0.62,
      tipHex: '#c084fc',
      emissiveHex: '#a5b4fc',
      emissiveIntensity: 0.16,
    });
  } else if (pat.startsWith('truth_')) {
    // Ethereal swept cosmic white-cyan hair
    buildLongLayeredHair(hg, skin?.hairColor || '#e2e8f0', {
      length: 0.52,
      tipHex: '#38bdf8',
      emissiveHex: '#7dd3fc',
      emissiveIntensity: 0.14,
    });
  } else if (pat.startsWith('rimuru_')) {
    // Rimuru Tempest silky sky-blue flowing hair
    buildLongLayeredHair(hg, '#7dd3fc', { length: 0.54, tipHex: '#38bdf8' });
  } else if (pat.startsWith('jinwoo_')) {
    // Sung Jin-Woo sharp parted jet-black Shadow Monarch hair
    buildSpikyStyledHair(hg, '#09090b', { height: 0.2, sweptBack: false, emissiveHex: '#3b82f6', emissiveIntensity: 0.08 });
  } else if (pat.startsWith('itadori_') || pat.startsWith('yuji_')) {
    // Yuji Itadori iconic spiky salmon-pink hair with dark undercut!
    buildSpikyStyledHair(hg, '#fb7185', { height: 0.18, sweptBack: true });
    const undercut = new THREE.Mesh(
      new THREE.CylinderGeometry(0.156, 0.148, 0.06, 20, 1, true),
      makeHairMaterial('#18181b', { roughness: 0.55 })
    );
    undercut.position.set(0, -0.02, -0.02);
    hg.add(undercut);
  } else if (pat.startsWith('luffy_')) {
    // Luffy messy jet-black strands peeking cleanly under straw hat!
    buildSpikyStyledHair(hg, pat === 'luffy_gear5' ? '#f8fafc' : '#09090b', {
      height: 0.14,
      sweptBack: false,
      emissiveHex: pat === 'luffy_gear5' ? '#fef9c3' : undefined,
      emissiveIntensity: pat === 'luffy_gear5' ? 0.18 : 0,
    });
    hg.position.y -= 0.02;
  } else if (pat.startsWith('anos_')) {
    // Anos Voldigoad sharp swept jet-black Demon King hair
    buildSpikyStyledHair(hg, '#0f0f14', { height: 0.21, sweptBack: true, streakHex: '#4c1d95' });
  } else if (pat.startsWith('itachi_')) {
    // Itachi Uchiha sleek raven hair + low ponytail & cheek locks
    buildSpikyStyledHair(hg, '#0b0b0f', { height: 0.16, sweptBack: true });
    addStrand(hg, makeHairMaterial('#0b0b0f'), [0, -0.06, -0.15], [-2.95, 0, 0], {
      length: 0.32,
      width: 0.068,
      thickness: 0.052,
      bendZ: -0.04,
    });
  } else if (pat.startsWith('sasuke_')) {
    // Sasuke Uchiha iconic duckbutt spiky rear hair & cheek-framing bangs!
    buildSpikyStyledHair(hg, '#0d111d', { height: 0.22, sweptBack: true });
    [-1, 1].forEach(s => {
      addStrand(hg, makeHairMaterial('#0d111d'), [s * 0.125, 0.08, 0.105], [2.42, s * -0.12, s * 0.1], {
        length: 0.22,
        width: 0.058,
        thickness: 0.038,
      });
    });
  } else if (pat.startsWith('dre_')) {
    // Dre Titan sharp braided/locs crown silhouette
    const locMat = makeHairMaterial('#18181b', { roughness: 0.48, sheenColor: '#64748b' });
    addFittedScalpCap(hg, locMat, 0.162, Math.PI * 0.5);
    for (let i = -3; i <= 3; i++) {
      addStrand(hg, locMat, [i * 0.042, 0.1, -0.01 - Math.abs(i) * 0.01], [-0.95, 0, -i * 0.24], {
        length: 0.2,
        width: 0.04,
        thickness: 0.04,
        bendZ: -0.08,
      });
    }
  } else {
    return;
  }

  group.add(hg);
  group.userData.upgradedHairGroup = hg;
}
