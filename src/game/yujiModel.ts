import * as THREE from 'three';
import { OperatorSkin, WeaponData } from '../types/game';
import { getSkinNormalMap, getLeatherNormalMap } from './realisticAnatomy';

export type YujiForm = 'uniform' | 'sukuna' | 'blackflash';

const yujiTexCache = new Map<string, THREE.CanvasTexture>();

function getFabricTexture(baseHex: string, seamHex: string, cacheKey: string): THREE.CanvasTexture {
  if (yujiTexCache.has(cacheKey)) return yujiTexCache.get(cacheKey)!;
  const size = 256;
  const canvas = document.createElement('canvas');
  canvas.width = size;
  canvas.height = size;
  const ctx = canvas.getContext('2d')!;

  ctx.fillStyle = baseHex;
  ctx.fillRect(0, 0, size, size);

  // Subtle woven wool/cotton twill pattern
  ctx.fillStyle = 'rgba(255,255,255,0.035)';
  for (let y = 0; y < size; y += 4) {
    ctx.fillRect(0, y, size, 1);
  }
  ctx.fillStyle = 'rgba(0,0,0,0.06)';
  for (let x = 0; x < size; x += 6) {
    ctx.fillRect(x, 0, 1, size);
  }

  // Soft vertical fold shading
  const foldGrad = ctx.createLinearGradient(0, 0, size, 0);
  foldGrad.addColorStop(0, 'rgba(0,0,0,0.18)');
  foldGrad.addColorStop(0.22, 'rgba(255,255,255,0.04)');
  foldGrad.addColorStop(0.5, 'rgba(0,0,0,0.08)');
  foldGrad.addColorStop(0.78, 'rgba(255,255,255,0.05)');
  foldGrad.addColorStop(1, 'rgba(0,0,0,0.2)');
  ctx.fillStyle = foldGrad;
  ctx.fillRect(0, 0, size, size);

  // Tailored seam accents
  ctx.strokeStyle = seamHex;
  ctx.lineWidth = 2;
  ctx.beginPath();
  ctx.moveTo(size * 0.5, 0);
  ctx.lineTo(size * 0.5, size);
  ctx.stroke();

  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.wrapS = THREE.RepeatWrapping;
  tex.wrapT = THREE.RepeatWrapping;
  yujiTexCache.set(cacheKey, tex);
  return tex;
}

function getYujiFaceTexture(form: YujiForm): THREE.CanvasTexture {
  const key = `yuji_face_${form}`;
  if (yujiTexCache.has(key)) return yujiTexCache.get(key)!;

  const size = 256;
  const canvas = document.createElement('canvas');
  canvas.width = size;
  canvas.height = size;
  const ctx = canvas.getContext('2d')!;

  // Warm peach anime skin tone
  const skinGrad = ctx.createLinearGradient(0, 0, 0, size);
  skinGrad.addColorStop(0, '#f5c7a9');
  skinGrad.addColorStop(0.65, '#f2bc9b');
  skinGrad.addColorStop(1, '#dfa181');
  ctx.fillStyle = skinGrad;
  ctx.fillRect(0, 0, size, size);

  // Subtle nose bridge & cheek shading
  ctx.fillStyle = 'rgba(186, 108, 78, 0.22)';
  ctx.beginPath();
  ctx.ellipse(size * 0.5, size * 0.58, 12, 6, 0, 0, Math.PI * 2);
  ctx.fill();

  const eyeY = size * 0.44;
  const leftEyeX = size * 0.36;
  const rightEyeX = size * 0.64;

  // Eye whites
  ctx.fillStyle = '#ffffff';
  const drawEyeShape = (cx: number, cy: number, rx: number, ry: number) => {
    ctx.beginPath();
    ctx.ellipse(cx, cy, rx, ry, 0, 0, Math.PI * 2);
    ctx.fill();
  };
  drawEyeShape(leftEyeX, eyeY, 20, 14);
  drawEyeShape(rightEyeX, eyeY, 20, 14);

  // Iris color by transformation
  const irisOuter = form === 'sukuna' ? '#991b1b' : form === 'blackflash' ? '#d97706' : '#78350f';
  const irisInner = form === 'sukuna' ? '#ff2d3d' : form === 'blackflash' ? '#fef08a' : '#c27b38';

  [leftEyeX, rightEyeX].forEach(ex => {
    const g = ctx.createRadialGradient(ex, eyeY, 2, ex, eyeY, 12);
    g.addColorStop(0, irisInner);
    g.addColorStop(0.7, irisOuter);
    g.addColorStop(1, '#1a0a06');
    ctx.fillStyle = g;
    ctx.beginPath();
    ctx.arc(ex, eyeY + 1, 11.5, 0, Math.PI * 2);
    ctx.fill();

    // Pupil
    ctx.fillStyle = '#090505';
    ctx.beginPath();
    ctx.arc(ex, eyeY + 1, 4.8, 0, Math.PI * 2);
    ctx.fill();

    // Eye catchlight
    ctx.fillStyle = form === 'blackflash' ? '#fffbeb' : '#ffffff';
    ctx.beginPath();
    ctx.arc(ex - 4, eyeY - 4, 3.2, 0, Math.PI * 2);
    ctx.fill();

    // Upper lash line
    ctx.strokeStyle = '#18100d';
    ctx.lineWidth = 4.2;
    ctx.lineCap = 'round';
    ctx.beginPath();
    ctx.moveTo(ex - 22, eyeY - 4);
    ctx.quadraticCurveTo(ex, eyeY - 19, ex + 22, eyeY - 4);
    ctx.stroke();

    // Expressive eyebrow
    ctx.strokeStyle = '#291518';
    ctx.lineWidth = 4.5;
    ctx.beginPath();
    const tilt = form === 'uniform' ? 2 : 7;
    if (ex < size * 0.5) {
      ctx.moveTo(ex - 24, eyeY - 26 - (form === 'uniform' ? 0 : 2));
      ctx.lineTo(ex + 20, eyeY - 22 + tilt);
    } else {
      ctx.moveTo(ex - 20, eyeY - 22 + tilt);
      ctx.lineTo(ex + 24, eyeY - 26 - (form === 'uniform' ? 0 : 2));
    }
    ctx.stroke();
  });

  // Yuji's iconic under-eye tiny scars (Base & Black Flash)
  if (form !== 'sukuna') {
    ctx.strokeStyle = 'rgba(130, 58, 48, 0.58)';
    ctx.lineWidth = 2.4;
    ctx.beginPath();
    ctx.moveTo(leftEyeX - 10, eyeY + 21);
    ctx.quadraticCurveTo(leftEyeX, eyeY + 24, leftEyeX + 10, eyeY + 21);
    ctx.stroke();
    ctx.beginPath();
    ctx.moveTo(rightEyeX - 10, eyeY + 21);
    ctx.quadraticCurveTo(rightEyeX, eyeY + 24, rightEyeX + 10, eyeY + 21);
    ctx.stroke();
  }

  // Sukuna Vessel crimson slit second eyes + sharp black ritual markings
  if (form === 'sukuna') {
    ctx.strokeStyle = '#09090b';
    ctx.lineWidth = 6.5;
    ctx.lineCap = 'round';
    // Forehead V/tri-marks
    ctx.beginPath();
    ctx.moveTo(size * 0.5, size * 0.14);
    ctx.lineTo(size * 0.5, size * 0.28);
    ctx.moveTo(size * 0.28, size * 0.16);
    ctx.quadraticCurveTo(size * 0.36, size * 0.28, size * 0.41, size * 0.31);
    ctx.moveTo(size * 0.72, size * 0.16);
    ctx.quadraticCurveTo(size * 0.64, size * 0.28, size * 0.59, size * 0.31);
    ctx.stroke();

    // Cheek curved markings
    ctx.lineWidth = 5.5;
    ctx.beginPath();
    ctx.moveTo(size * 0.18, size * 0.52);
    ctx.quadraticCurveTo(size * 0.26, size * 0.57, size * 0.29, size * 0.72);
    ctx.moveTo(size * 0.82, size * 0.52);
    ctx.quadraticCurveTo(size * 0.74, size * 0.57, size * 0.71, size * 0.72);
    ctx.stroke();

    // Nose bridge line
    ctx.lineWidth = 4;
    ctx.beginPath();
    ctx.moveTo(size * 0.38, size * 0.54);
    ctx.lineTo(size * 0.62, size * 0.54);
    ctx.stroke();

    // Twin glowing crimson slit eyes below main eyes
    [leftEyeX - 2, rightEyeX + 2].forEach(ex => {
      ctx.fillStyle = '#09090b';
      ctx.beginPath();
      ctx.ellipse(ex, eyeY + 28, 13, 5.5, ex < size * 0.5 ? 0.12 : -0.12, 0, Math.PI * 2);
      ctx.fill();
      ctx.fillStyle = '#ff1e3a';
      ctx.beginPath();
      ctx.ellipse(ex, eyeY + 28, 8.5, 2.7, ex < size * 0.5 ? 0.12 : -0.12, 0, Math.PI * 2);
      ctx.fill();
    });
  }

  // Mouth / expression
  ctx.strokeStyle = '#3f1e1a';
  ctx.lineWidth = 3.2;
  ctx.lineCap = 'round';
  ctx.beginPath();
  if (form === 'sukuna') {
    // Confident sinister smirk
    ctx.moveTo(size * 0.4, size * 0.74);
    ctx.quadraticCurveTo(size * 0.52, size * 0.8, size * 0.64, size * 0.69);
  } else if (form === 'blackflash') {
    // Determined clenched grin
    ctx.moveTo(size * 0.4, size * 0.74);
    ctx.quadraticCurveTo(size * 0.5, size * 0.7, size * 0.6, size * 0.74);
  } else {
    // Warm upbeat Yuji smile
    ctx.moveTo(size * 0.42, size * 0.73);
    ctx.quadraticCurveTo(size * 0.5, size * 0.79, size * 0.58, size * 0.73);
  }
  ctx.stroke();

  // Subtle battle scuff on Black Flash cheek
  if (form === 'blackflash') {
    ctx.strokeStyle = 'rgba(136, 19, 55, 0.55)';
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.moveTo(rightEyeX + 12, eyeY + 28);
    ctx.lineTo(rightEyeX + 24, eyeY + 34);
    ctx.stroke();
  }

  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  yujiTexCache.set(key, tex);
  return tex;
}

function getSukunaChestTexture(): THREE.CanvasTexture {
  const key = 'yuji_sukuna_chest';
  if (yujiTexCache.has(key)) return yujiTexCache.get(key)!;

  const size = 256;
  const canvas = document.createElement('canvas');
  canvas.width = size;
  canvas.height = size;
  const ctx = canvas.getContext('2d')!;

  ctx.fillStyle = '#efc0a2';
  ctx.fillRect(0, 0, size, size);

  // Subtle pec / abs shading
  ctx.fillStyle = 'rgba(160, 92, 65, 0.2)';
  ctx.fillRect(size * 0.48, 0, size * 0.04, size);
  ctx.fillRect(size * 0.22, size * 0.36, size * 0.56, 5);
  ctx.fillRect(size * 0.28, size * 0.56, size * 0.44, 4);
  ctx.fillRect(size * 0.3, size * 0.74, size * 0.4, 4);

  // Iconic sharp black Sukuna chest & collarbone ritual markings
  ctx.strokeStyle = '#09090b';
  ctx.lineWidth = 9;
  ctx.lineCap = 'round';
  ctx.beginPath();
  // Collarbone arcs
  ctx.moveTo(size * 0.08, size * 0.22);
  ctx.quadraticCurveTo(size * 0.3, size * 0.34, size * 0.46, size * 0.2);
  ctx.moveTo(size * 0.92, size * 0.22);
  ctx.quadraticCurveTo(size * 0.7, size * 0.34, size * 0.54, size * 0.2);
  // Central rib chevrons
  ctx.moveTo(size * 0.16, size * 0.44);
  ctx.lineTo(size * 0.42, size * 0.52);
  ctx.moveTo(size * 0.84, size * 0.44);
  ctx.lineTo(size * 0.58, size * 0.52);
  // Outer waist marks
  ctx.moveTo(size * 0.18, size * 0.68);
  ctx.lineTo(size * 0.38, size * 0.78);
  ctx.moveTo(size * 0.82, size * 0.68);
  ctx.lineTo(size * 0.62, size * 0.78);
  ctx.stroke();

  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  yujiTexCache.set(key, tex);
  return tex;
}

function getBlackFlashGauntletTexture(): THREE.CanvasTexture {
  const key = 'yuji_bf_gauntlet';
  if (yujiTexCache.has(key)) return yujiTexCache.get(key)!;

  const size = 256;
  const canvas = document.createElement('canvas');
  canvas.width = size;
  canvas.height = size;
  const ctx = canvas.getContext('2d')!;

  ctx.fillStyle = '#0c080a';
  ctx.fillRect(0, 0, size, size);

  // Subtle metallic/chitin sheen bands
  const g = ctx.createLinearGradient(0, 0, size, size);
  g.addColorStop(0, 'rgba(60,12,24,0.6)');
  g.addColorStop(0.5, 'rgba(10,4,8,0.2)');
  g.addColorStop(1, 'rgba(120,16,32,0.5)');
  ctx.fillStyle = g;
  ctx.fillRect(0, 0, size, size);

  // Glowing crimson Black Flash cracks
  ctx.strokeStyle = '#ff1e3a';
  ctx.lineWidth = 4;
  ctx.shadowColor = '#ff1e3a';
  ctx.shadowBlur = 10;
  for (let i = 0; i < 6; i++) {
    ctx.beginPath();
    let cx = (i / 6) * size + 18;
    let cy = 0;
    ctx.moveTo(cx, cy);
    for (let s = 0; s < 6; s++) {
      cx += (s % 2 === 0 ? 1 : -1) * (14 + (i % 3) * 6);
      cy += size / 6;
      ctx.lineTo(cx, cy);
    }
    ctx.stroke();
  }

  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  yujiTexCache.set(key, tex);
  return tex;
}

function buildCurvedHairSpike(
  mat: THREE.Material,
  baseWidth: number,
  length: number,
  curveBack: number
): THREE.Mesh {
  const geo = new THREE.ConeGeometry(baseWidth, length, 6, 4);
  geo.translate(0, length * 0.5, 0);
  const pos = geo.attributes.position as THREE.BufferAttribute;
  for (let i = 0; i < pos.count; i++) {
    const y = pos.getY(i);
    const t = THREE.MathUtils.clamp(y / length, 0, 1);
    const x = pos.getX(i);
    const z = pos.getZ(i);
    // Taper smoothly with slightly flattened ribbon look
    pos.setZ(i, z * 0.68 + curveBack * t * t);
    pos.setX(i, x * (1 - 0.12 * t));
  }
  geo.computeVertexNormals();
  return new THREE.Mesh(geo, mat);
}

function buildYujiHair(headGroup: THREE.Group, form: YujiForm) {
  const hairColor = form === 'sukuna' ? '#f1889d' : form === 'blackflash' ? '#ef7f98' : '#f497a9';
  const undercutColor = form === 'blackflash' ? '#141117' : '#1f1b24';

  const pinkHairMat = new THREE.MeshPhysicalMaterial({
    color: hairColor,
    roughness: 0.42,
    metalness: 0.04,
    sheen: 0.65,
    sheenRoughness: 0.45,
    sheenColor: new THREE.Color('#ffd6df'),
  });

  const undercutMat = new THREE.MeshStandardMaterial({
    color: undercutColor,
    roughness: 0.78,
    metalness: 0.02,
  });

  const hairGroup = new THREE.Group();
  hairGroup.name = 'YujiHairGroup';
  headGroup.add(hairGroup);

  // Dark charcoal undercut wrap around sides and back of skull
  const undercutCap = new THREE.Mesh(
    new THREE.SphereGeometry(0.156, 20, 14, 0, Math.PI * 2, Math.PI * 0.34, Math.PI * 0.48),
    undercutMat
  );
  undercutCap.position.set(0, 0.015, -0.012);
  undercutCap.scale.set(0.98, 1.0, 1.04);
  hairGroup.add(undercutCap);

  // Lower dark nape fade
  const nape = new THREE.Mesh(
    new THREE.CylinderGeometry(0.132, 0.112, 0.095, 16, 1, false, Math.PI * 0.45, Math.PI * 1.1),
    undercutMat
  );
  nape.position.set(0, -0.06, -0.045);
  hairGroup.add(nape);

  // Salmon-pink upper crown dome
  const crown = new THREE.Mesh(
    new THREE.SphereGeometry(0.162, 20, 14, 0, Math.PI * 2, 0, Math.PI * 0.56),
    pinkHairMat
  );
  crown.position.set(0, 0.042, -0.008);
  crown.scale.set(1.03, 0.94, 1.05);
  crown.castShadow = true;
  hairGroup.add(crown);

  // Iconic layered salmon-pink spikes (front bangs swept up for Sukuna, messy spiked crown for Base/BF)
  const swept = form === 'sukuna';
  const spikes: Array<{ pos: [number, number, number]; rot: [number, number, number]; w: number; l: number; c: number }> = [
    // Front forehead fringe spikes
    { pos: [0, 0.12, 0.135], rot: [swept ? -0.45 : 1.05, 0, 0], w: 0.046, l: 0.145, c: swept ? -0.045 : 0.035 },
    { pos: [-0.068, 0.115, 0.125], rot: [swept ? -0.42 : 0.98, 0.18, 0.25], w: 0.044, l: 0.14, c: swept ? -0.04 : 0.028 },
    { pos: [0.068, 0.115, 0.125], rot: [swept ? -0.42 : 0.98, -0.18, -0.25], w: 0.044, l: 0.14, c: swept ? -0.04 : 0.028 },
    // Mid-crown iconic chunky spikes
    { pos: [0, 0.165, 0.04], rot: [-0.42, 0, 0], w: 0.062, l: 0.175, c: -0.055 },
    { pos: [-0.085, 0.148, 0.045], rot: [-0.28, 0.22, 0.56], w: 0.055, l: 0.165, c: -0.048 },
    { pos: [0.085, 0.148, 0.045], rot: [-0.28, -0.22, -0.56], w: 0.055, l: 0.165, c: -0.048 },
    { pos: [-0.125, 0.105, 0.0], rot: [-0.15, 0.35, 0.92], w: 0.048, l: 0.145, c: -0.035 },
    { pos: [0.125, 0.105, 0.0], rot: [-0.15, -0.35, -0.92], w: 0.048, l: 0.145, c: -0.035 },
    // Rear crown volume spikes
    { pos: [0, 0.145, -0.08], rot: [-1.05, 0, 0], w: 0.066, l: 0.18, c: -0.04 },
    { pos: [-0.08, 0.132, -0.075], rot: [-0.95, 0.28, 0.48], w: 0.056, l: 0.168, c: -0.036 },
    { pos: [0.08, 0.132, -0.075], rot: [-0.95, -0.28, -0.48], w: 0.056, l: 0.168, c: -0.036 },
    { pos: [-0.11, 0.08, -0.105], rot: [-1.22, 0.2, 0.55], w: 0.048, l: 0.138, c: -0.03 },
    { pos: [0.11, 0.08, -0.105], rot: [-1.22, -0.2, -0.55], w: 0.048, l: 0.138, c: -0.03 },
  ];

  spikes.forEach(s => {
    const mesh = buildCurvedHairSpike(pinkHairMat, s.w, s.l, s.c);
    mesh.position.set(s.pos[0], s.pos[1], s.pos[2]);
    mesh.rotation.set(s.rot[0], s.rot[1], s.rot[2]);
    mesh.castShadow = true;
    hairGroup.add(mesh);
  });
}

function buildRedSneaker(isDarkVariant: boolean): THREE.Group {
  const shoe = new THREE.Group();
  const upperColor = isDarkVariant ? '#881337' : '#d92638';
  const soleColor = isDarkVariant ? '#18181b' : '#f4f4f5';
  const stripeColor = isDarkVariant ? '#ff1e3a' : '#18181b';

  const upperMat = new THREE.MeshStandardMaterial({
    color: upperColor,
    roughness: 0.52,
    metalness: 0.05,
    normalMap: getLeatherNormalMap(),
    normalScale: new THREE.Vector2(0.35, 0.35),
  });
  const soleMat = new THREE.MeshStandardMaterial({ color: soleColor, roughness: 0.68 });
  const accentMat = new THREE.MeshStandardMaterial({ color: stripeColor, roughness: 0.45 });

  // Thick rubber midsole
  const sole = new THREE.Mesh(new THREE.BoxGeometry(0.145, 0.048, 0.285), soleMat);
  sole.position.set(0, 0.024, 0.052);
  sole.castShadow = true;
  shoe.add(sole);

  // Rounded front toe bumper
  const toeBumper = new THREE.Mesh(new THREE.CylinderGeometry(0.072, 0.074, 0.048, 12), soleMat);
  toeBumper.position.set(0, 0.024, 0.185);
  toeBumper.scale.set(1, 1, 0.72);
  shoe.add(toeBumper);

  // Red main upper body
  const upper = new THREE.Mesh(new THREE.BoxGeometry(0.132, 0.095, 0.245), upperMat);
  upper.position.set(0, 0.088, 0.038);
  upper.castShadow = true;
  shoe.add(upper);

  // Rounded toe box
  const toe = new THREE.Mesh(new THREE.SphereGeometry(0.068, 14, 10), upperMat);
  toe.position.set(0, 0.072, 0.145);
  toe.scale.set(0.96, 0.68, 1.08);
  shoe.add(toe);

  // High-top padded ankle collar
  const collar = new THREE.Mesh(new THREE.CylinderGeometry(0.068, 0.072, 0.085, 14), upperMat);
  collar.position.set(0, 0.155, -0.025);
  shoe.add(collar);

  // Side accent stripe & crisp white/dark laces
  [-1, 1].forEach(side => {
    const stripe = new THREE.Mesh(new THREE.BoxGeometry(0.012, 0.028, 0.14), accentMat);
    stripe.position.set(side * 0.067, 0.088, 0.055);
    stripe.rotation.x = 0.22;
    shoe.add(stripe);
  });

  const laceMat = new THREE.MeshStandardMaterial({ color: isDarkVariant ? '#f43f5e' : '#f8fafc', roughness: 0.75 });
  for (let i = 0; i < 3; i++) {
    const lace = new THREE.Mesh(new THREE.BoxGeometry(0.088, 0.012, 0.016), laceMat);
    lace.position.set(0, 0.118 + i * 0.022, 0.088 - i * 0.024);
    shoe.add(lace);
  }

  return shoe;
}

/**
 * Dedicated realistic articulated 3D Yuji Itadori builder matching every transformation skin:
 * - itadori_uniform: Tokyo Jujutsu High navy jacket, crimson layered hoodie, back hood, gold buttons, red sneakers
 * - itadori_sukuna: King of Curses Vessel with torn crimson-black vestments, bare marked torso, twin slit crimson eyes
 * - itadori_blackflash: Awakened battle-torn uniform, heavy spiked black-crimson cursed gauntlets, gold eyes, live knuckle arcs
 */
export function createYujiMesh(skin: OperatorSkin, weapon: WeaponData): THREE.Group {
  const pat = skin.camoPattern || 'itadori_uniform';
  const form: YujiForm = pat.includes('sukuna')
    ? 'sukuna'
    : pat.includes('blackflash')
    ? 'blackflash'
    : 'uniform';

  const group = new THREE.Group();
  group.name = `YujiItadori_${form}`;
  group.userData.isYujiV2 = true;
  group.userData.yujiForm = form;
  group.userData.isArticulated = true;

  const skinNormal = getSkinNormalMap();
  const skinMat = new THREE.MeshStandardMaterial({
    color: '#f1bfa0',
    roughness: 0.56,
    metalness: 0.02,
    normalMap: skinNormal,
    normalScale: new THREE.Vector2(0.2, 0.2),
  });

  const navyHex = form === 'blackflash' ? '#131624' : '#1b263b';
  const jacketMat = new THREE.MeshStandardMaterial({
    color: '#ffffff',
    map: getFabricTexture(navyHex, form === 'blackflash' ? '#4c0519' : '#0f172a', `yuji_jacket_${form}`),
    roughness: 0.72,
    metalness: 0.04,
  });
  const pantsMat = new THREE.MeshStandardMaterial({
    color: '#ffffff',
    map: getFabricTexture(form === 'sukuna' ? '#18181b' : navyHex, '#09090b', `yuji_pants_${form}`),
    roughness: 0.76,
    metalness: 0.03,
  });
  const hoodieRedMat = new THREE.MeshStandardMaterial({
    color: form === 'blackflash' ? '#9f1239' : '#c81e2d',
    roughness: 0.68,
    metalness: 0.03,
  });
  const goldButtonMat = new THREE.MeshStandardMaterial({
    color: '#eab308',
    roughness: 0.26,
    metalness: 0.82,
  });
  const tapeMat = new THREE.MeshStandardMaterial({
    color: form === 'blackflash' ? '#be123c' : '#e5e7eb',
    roughness: 0.84,
  });
  const sukunaInkMat = new THREE.MeshStandardMaterial({
    color: '#09090b',
    roughness: 0.55,
  });
  const crimsonSashMat = new THREE.MeshStandardMaterial({
    color: '#7f1d1d',
    roughness: 0.72,
  });
  const gauntletMat =
    form === 'blackflash'
      ? new THREE.MeshStandardMaterial({
          color: '#ffffff',
          map: getBlackFlashGauntletTexture(),
          roughness: 0.34,
          metalness: 0.45,
          emissive: new THREE.Color('#7f1d1d'),
          emissiveIntensity: 0.65,
        })
      : jacketMat;

  // ------------------------------------------------------------------
  // 1. TORSO & HIPS GROUP
  // ------------------------------------------------------------------
  const torsoGroup = new THREE.Group();
  torsoGroup.position.set(0, 0.94, 0);
  group.add(torsoGroup);
  group.userData.torsoGroup = torsoGroup;

  // Pelvis / Belt zone
  const hips = new THREE.Mesh(new THREE.CylinderGeometry(0.168, 0.16, 0.19, 16), pantsMat);
  hips.position.set(0, -0.02, 0);
  hips.scale.set(1.06, 1, 0.82);
  hips.castShadow = true;
  torsoGroup.add(hips);

  // Waist belt / sash
  const belt = new THREE.Mesh(
    new THREE.CylinderGeometry(0.172, 0.17, form === 'sukuna' ? 0.085 : 0.048, 16),
    form === 'sukuna' ? crimsonSashMat : new THREE.MeshStandardMaterial({ color: '#111827', roughness: 0.45 })
  );
  belt.position.set(0, 0.055, 0);
  belt.scale.set(1.07, 1, 0.83);
  torsoGroup.add(belt);

  if (form !== 'sukuna') {
    const buckle = new THREE.Mesh(new THREE.BoxGeometry(0.062, 0.042, 0.026), goldButtonMat);
    buckle.position.set(0, 0.055, 0.145);
    torsoGroup.add(buckle);
  }

  // Main upper torso
  if (form === 'sukuna') {
    // Sculpted bare athletic torso with crisp black Sukuna chest markings
    const chestMat = new THREE.MeshStandardMaterial({
      color: '#ffffff',
      map: getSukunaChestTexture(),
      roughness: 0.52,
      metalness: 0.02,
      normalMap: skinNormal,
      normalScale: new THREE.Vector2(0.18, 0.18),
    });
    const chest = new THREE.Mesh(new THREE.CylinderGeometry(0.205, 0.158, 0.48, 18), chestMat);
    chest.position.set(0, 0.29, 0);
    chest.scale.set(1.08, 1, 0.78);
    chest.castShadow = true;
    torsoGroup.add(chest);

    // Open torn dark crimson-black haori/jacket flaps draped over both shoulders
    [-1, 1].forEach(side => {
      const flap = new THREE.Mesh(new THREE.BoxGeometry(0.115, 0.48, 0.175), jacketMat);
      flap.position.set(side * 0.195, 0.29, -0.025);
      flap.rotation.z = side * -0.08;
      flap.castShadow = true;
      torsoGroup.add(flap);

      const trim = new THREE.Mesh(new THREE.BoxGeometry(0.022, 0.48, 0.04), crimsonSashMat);
      trim.position.set(side * 0.138, 0.29, 0.062);
      torsoGroup.add(trim);
    });
    const backJacket = new THREE.Mesh(new THREE.BoxGeometry(0.36, 0.46, 0.08), jacketMat);
    backJacket.position.set(0, 0.3, -0.125);
    backJacket.castShadow = true;
    torsoGroup.add(backJacket);
  } else {
    // Jujutsu High fitted navy jacket (crisp silhouette for Base & battle-torn for Black Flash)
    const chest = new THREE.Mesh(new THREE.CylinderGeometry(0.215, 0.168, 0.5, 18), jacketMat);
    chest.position.set(0, 0.3, 0);
    chest.scale.set(1.08, 1, 0.8);
    chest.castShadow = true;
    torsoGroup.add(chest);

    // Tailored lower jacket hem slightly flaring over waist
    const jacketHem = new THREE.Mesh(new THREE.CylinderGeometry(0.178, 0.192, 0.14, 18), jacketMat);
    jacketHem.position.set(0, 0.09, 0);
    jacketHem.scale.set(1.06, 1, 0.82);
    torsoGroup.add(jacketHem);

    // Central placket + iconic gold Jujutsu swirl buttons
    const placket = new THREE.Mesh(new THREE.BoxGeometry(0.055, 0.46, 0.022), jacketMat);
    placket.position.set(0, 0.31, 0.162);
    torsoGroup.add(placket);

    [0.44, 0.31, 0.19].forEach(by => {
      const btn = new THREE.Mesh(new THREE.CylinderGeometry(0.017, 0.017, 0.014, 12), goldButtonMat);
      btn.rotation.x = Math.PI / 2;
      btn.position.set(0, by, 0.176);
      torsoGroup.add(btn);
    });

    // Chest pocket flaps
    [-0.105, 0.105].forEach(px => {
      const pocket = new THREE.Mesh(new THREE.BoxGeometry(0.072, 0.032, 0.018), jacketMat);
      pocket.position.set(px, 0.36, 0.155);
      torsoGroup.add(pocket);
    });

    // Layered Navy High Collar
    const navyCollar = new THREE.Mesh(new THREE.CylinderGeometry(0.125, 0.145, 0.095, 16, 1, true), jacketMat);
    navyCollar.position.set(0, 0.56, -0.005);
    navyCollar.material = jacketMat.clone();
    (navyCollar.material as THREE.MeshStandardMaterial).side = THREE.DoubleSide;
    torsoGroup.add(navyCollar);

    // SIGNATURE CRIMSON RED HOODIE layered over the navy collar!
    const hoodRing = new THREE.Mesh(new THREE.TorusGeometry(0.126, 0.044, 12, 20), hoodieRedMat);
    hoodRing.rotation.x = Math.PI / 2 + 0.18;
    hoodRing.position.set(0, 0.565, 0.0);
    hoodRing.scale.set(1.06, 1.0, 0.85);
    hoodRing.castShadow = true;
    torsoGroup.add(hoodRing);

    // Draped 3D Back Hood resting naturally between shoulder blades
    const backHood = new THREE.Mesh(new THREE.SphereGeometry(0.155, 16, 12), hoodieRedMat);
    backHood.position.set(0, 0.495, -0.155);
    backHood.scale.set(1.12, 0.78, 0.62);
    backHood.rotation.x = -0.35;
    backHood.castShadow = true;
    torsoGroup.add(backHood);

    // Hoodie inner fold shadow
    const hoodCrease = new THREE.Mesh(
      new THREE.TorusGeometry(0.09, 0.022, 8, 16, Math.PI),
      new THREE.MeshStandardMaterial({ color: '#7f1d1d', roughness: 0.78 })
    );
    hoodCrease.position.set(0, 0.525, -0.175);
    hoodCrease.rotation.set(0.75, 0, Math.PI);
    torsoGroup.add(hoodCrease);

    // Twin hoodie drawstrings hanging down the front chest
    const stringMat = new THREE.MeshStandardMaterial({ color: form === 'blackflash' ? '#fda4af' : '#f8fafc', roughness: 0.7 });
    [-0.048, 0.048].forEach(sx => {
      const cord = new THREE.Mesh(new THREE.CylinderGeometry(0.006, 0.005, 0.16, 6), stringMat);
      cord.position.set(sx, 0.455, 0.178);
      cord.rotation.z = sx * -0.8;
      torsoGroup.add(cord);
      const aglet = new THREE.Mesh(new THREE.CylinderGeometry(0.008, 0.008, 0.02, 6), goldButtonMat);
      aglet.position.set(sx * 1.15, 0.372, 0.178);
      torsoGroup.add(aglet);
    });
  }

  // Neck
  const neck = new THREE.Mesh(new THREE.CylinderGeometry(0.064, 0.074, 0.12, 12), skinMat);
  neck.position.set(0, 0.59, 0);
  torsoGroup.add(neck);

  // ------------------------------------------------------------------
  // 2. HEAD, EXPRESSION FACE, EARS & ICONIC HAIR
  // ------------------------------------------------------------------
  const headGroup = new THREE.Group();
  headGroup.position.set(0, 0.74, 0.01);
  torsoGroup.add(headGroup);
  group.userData.headGroup = headGroup;

  const headGeo = new THREE.SphereGeometry(0.148, 22, 18);
  headGeo.scale(0.94, 1.05, 0.98);
  const head = new THREE.Mesh(headGeo, skinMat);
  head.castShadow = true;
  headGroup.add(head);

  // Sculpted ears
  [-1, 1].forEach(side => {
    const ear = new THREE.Mesh(new THREE.SphereGeometry(0.032, 10, 8), skinMat);
    ear.position.set(side * 0.136, -0.01, -0.01);
    ear.scale.set(0.45, 0.95, 0.7);
    headGroup.add(ear);
  });

  // Curved front face plane with crisp anime eyes, scars & Sukuna marks
  const faceGeo = new THREE.PlaneGeometry(0.215, 0.225, 10, 10);
  const fPos = faceGeo.attributes.position as THREE.BufferAttribute;
  for (let i = 0; i < fPos.count; i++) {
    const fx = fPos.getX(i);
    const fy = fPos.getY(i);
    const curveZ = -(fx * fx * 2.1 + fy * fy * 0.85);
    fPos.setZ(i, curveZ);
  }
  faceGeo.computeVertexNormals();
  const faceMat = new THREE.MeshStandardMaterial({
    map: getYujiFaceTexture(form),
    transparent: false,
    roughness: 0.52,
    metalness: 0.02,
  });
  const facePlate = new THREE.Mesh(faceGeo, faceMat);
  facePlate.position.set(0, -0.008, 0.145);
  headGroup.add(facePlate);

  // Iconic salmon-pink spiky hair + dark undercut
  buildYujiHair(headGroup, form);

  // ------------------------------------------------------------------
  // 3. ARTICULATED ARMS (Sleeves, Sukuna Bands, or Black Flash Gauntlets)
  // ------------------------------------------------------------------
  const makeArm = (side: -1 | 1): THREE.Group => {
    const armGroup = new THREE.Group();
    armGroup.position.set(side * 0.268, 0.5, 0);

    // Shoulder cap
    const shoulder = new THREE.Mesh(
      new THREE.SphereGeometry(0.082, 14, 12),
      form === 'sukuna' ? skinMat : jacketMat
    );
    shoulder.castShadow = true;
    armGroup.add(shoulder);

    // Upper arm
    const upper = new THREE.Mesh(
      new THREE.CylinderGeometry(0.068, 0.06, 0.26, 12),
      form === 'sukuna' ? skinMat : jacketMat
    );
    upper.position.set(0, -0.14, 0);
    upper.castShadow = true;
    armGroup.add(upper);

    if (form === 'sukuna') {
      // Sukuna black bicep bands
      const band1 = new THREE.Mesh(new THREE.TorusGeometry(0.065, 0.012, 8, 16), sukunaInkMat);
      band1.rotation.x = Math.PI / 2;
      band1.position.y = -0.12;
      armGroup.add(band1);
      const band2 = band1.clone();
      band2.position.y = -0.22;
      armGroup.add(band2);
    }

    // Forearm
    if (form === 'blackflash') {
      // Frayed torn sleeve rim + heavy spiked Black Flash cursed gauntlet
      const tornRim = new THREE.Mesh(new THREE.CylinderGeometry(0.068, 0.075, 0.075, 12), hoodieRedMat);
      tornRim.position.set(0, -0.27, 0.02);
      armGroup.add(tornRim);

      const forearm = new THREE.Mesh(new THREE.CylinderGeometry(0.078, 0.064, 0.28, 12), gauntletMat);
      forearm.position.set(0, -0.4, 0.045);
      forearm.rotation.x = -0.22;
      forearm.castShadow = true;
      armGroup.add(forearm);

      // Spiked cursed dorsal ridges on gauntlet
      for (let s = 0; s < 3; s++) {
        const spike = new THREE.Mesh(new THREE.ConeGeometry(0.02, 0.072, 5), gauntletMat);
        spike.position.set(side * 0.056, -0.32 - s * 0.07, 0.02 + s * 0.015);
        spike.rotation.z = side * -1.15;
        armGroup.add(spike);
      }
    } else if (form === 'sukuna') {
      const forearm = new THREE.Mesh(new THREE.CylinderGeometry(0.058, 0.048, 0.25, 12), skinMat);
      forearm.position.set(0, -0.38, 0.04);
      forearm.rotation.x = -0.2;
      forearm.castShadow = true;
      armGroup.add(forearm);

      const wristBand = new THREE.Mesh(new THREE.CylinderGeometry(0.054, 0.052, 0.045, 12), sukunaInkMat);
      wristBand.position.set(0, -0.44, 0.052);
      wristBand.rotation.x = -0.2;
      armGroup.add(wristBand);
    } else {
      // Base Jujutsu High jacket sleeve + signature red hoodie cuff peek
      const forearm = new THREE.Mesh(new THREE.CylinderGeometry(0.062, 0.058, 0.24, 12), jacketMat);
      forearm.position.set(0, -0.37, 0.035);
      forearm.rotation.x = -0.18;
      forearm.castShadow = true;
      armGroup.add(forearm);

      const redCuff = new THREE.Mesh(new THREE.CylinderGeometry(0.061, 0.057, 0.048, 12), hoodieRedMat);
      redCuff.position.set(0, -0.48, 0.055);
      redCuff.rotation.x = -0.18;
      armGroup.add(redCuff);
    }

    // Fist / hand
    const fist = new THREE.Mesh(
      new THREE.SphereGeometry(form === 'blackflash' ? 0.072 : 0.056, 12, 10),
      form === 'blackflash' ? gauntletMat : skinMat
    );
    fist.position.set(side * -0.01, -0.535, 0.075);
    fist.scale.set(0.95, 0.92, 1.08);
    fist.castShadow = true;
    armGroup.add(fist);

    // Subtle crimson/black fist glow for Black Flash & Sukuna combat energy
    if (form === 'blackflash' || form === 'sukuna') {
      const glowColor = form === 'blackflash' ? '#ff1e3a' : '#dc2626';
      const fistGlow = new THREE.Mesh(
        new THREE.SphereGeometry(form === 'blackflash' ? 0.095 : 0.075, 10, 8),
        new THREE.MeshBasicMaterial({
          color: glowColor,
          transparent: true,
          opacity: form === 'blackflash' ? 0.42 : 0.25,
          blending: THREE.AdditiveBlending,
          depthWrite: false,
        })
      );
      fistGlow.position.copy(fist.position);
      armGroup.add(fistGlow);
      if (side === -1) group.userData.leftFistGlow = fistGlow;
      else group.userData.rightFistGlow = fistGlow;
    }

    torsoGroup.add(armGroup);
    return armGroup;
  };

  group.userData.leftArmGroup = makeArm(-1);
  group.userData.rightArmGroup = makeArm(1);

  // ------------------------------------------------------------------
  // 4. ARTICULATED LEGS & ICONIC RED SNEAKERS
  // ------------------------------------------------------------------
  const makeLeg = (side: -1 | 1): THREE.Group => {
    const legGroup = new THREE.Group();
    legGroup.position.set(side * 0.105, 0.88, 0);

    const thigh = new THREE.Mesh(new THREE.CylinderGeometry(0.088, 0.076, 0.42, 12), pantsMat);
    thigh.position.set(0, -0.21, 0);
    thigh.castShadow = true;
    legGroup.add(thigh);

    const shin = new THREE.Mesh(new THREE.CylinderGeometry(0.074, 0.062, 0.36, 12), pantsMat);
    shin.position.set(0, -0.57, 0);
    shin.castShadow = true;
    legGroup.add(shin);

    // Ankle cuff / tape wrap
    const cuff = new THREE.Mesh(
      new THREE.CylinderGeometry(0.068, 0.064, form === 'sukuna' ? 0.08 : 0.048, 12),
      form === 'sukuna' ? tapeMat : pantsMat
    );
    cuff.position.set(0, -0.73, 0);
    legGroup.add(cuff);

    const sneaker = buildRedSneaker(form === 'blackflash');
    sneaker.position.set(0, -0.88, 0);
    legGroup.add(sneaker);

    group.add(legGroup);
    return legGroup;
  };

  group.userData.leftLegGroup = makeLeg(-1);
  group.userData.rightLegGroup = makeLeg(1);

  // Soft ground contact shadow
  const shadowCanvas = document.createElement('canvas');
  shadowCanvas.width = 128;
  shadowCanvas.height = 128;
  const sCtx = shadowCanvas.getContext('2d')!;
  const sGrad = sCtx.createRadialGradient(64, 64, 6, 64, 64, 58);
  sGrad.addColorStop(0, 'rgba(0,0,0,0.62)');
  sGrad.addColorStop(1, 'rgba(0,0,0,0)');
  sCtx.fillStyle = sGrad;
  sCtx.fillRect(0, 0, 128, 128);
  const shadowTex = new THREE.CanvasTexture(shadowCanvas);
  const shadowPlane = new THREE.Mesh(
    new THREE.PlaneGeometry(1.05, 1.05),
    new THREE.MeshBasicMaterial({ map: shadowTex, transparent: true, depthWrite: false })
  );
  shadowPlane.rotation.x = -Math.PI / 2;
  shadowPlane.position.y = 0.012;
  group.add(shadowPlane);

  // Optional weapon tag compatibility
  if (weapon.type !== 'fist' && weapon.type !== 'kryptonian_strike') {
    group.userData.wantsWeaponAttachment = true;
  }

  return group;
}
