import * as THREE from 'three';
import { OperatorSkin, WeaponData } from '../types/game';
import {
  getCapeNormalMap,
  getLeatherNormalMap,
  getSkinNormalMap,
} from './realisticAnatomy';

export type SaitamaExpression = 'idle' | 'alert' | 'focused' | 'serious' | 'ultimate';

const saitamaTexCache = new Map<string, THREE.CanvasTexture>();
const saitamaGeoCache = new Map<string, THREE.BufferGeometry>();

// Deterministic pseudo-random helper for consistent procedural textures across reloads
function hash2(x: number, y: number): number {
  const s = Math.sin(x * 127.1 + y * 311.7) * 43758.5453123;
  return s - Math.floor(s);
}

// ============================================================================
// 1. BESPOKE SAITAMA PBR FABRIC, LEATHER & CAPE TEXTURES
// ============================================================================

/**
 * Generates a high-detail matte yellow jumpsuit fabric texture with realistic
 * compression creases across shoulder blades, armpits, lumbar waist, glutes,
 * and knee/elbow bends (matching the target back-view reference closely).
 */
function getSaitamaSuitMaps(): {
  albedo: THREE.CanvasTexture;
  normal: THREE.CanvasTexture;
  roughness: THREE.CanvasTexture;
} {
  const aKey = 'saitama_suit_albedo_v1';
  const nKey = 'saitama_suit_normal_v1';
  const rKey = 'saitama_suit_rough_v1';

  if (
    saitamaTexCache.has(aKey) &&
    saitamaTexCache.has(nKey) &&
    saitamaTexCache.has(rKey)
  ) {
    return {
      albedo: saitamaTexCache.get(aKey)!,
      normal: saitamaTexCache.get(nKey)!,
      roughness: saitamaTexCache.get(rKey)!,
    };
  }

  const size = 512;

  // Heightfield representing directional fabric wrinkles + fine cotton weave
  const heightData = new Float32Array(size * size);
  for (let y = 0; y < size; y++) {
    const v = y / size;
    for (let x = 0; x < size; x++) {
      const u = x / size;

      // Fine cross-hatch woven tactical fabric micro-texture
      const weave =
        Math.sin(x * 1.65) * 0.045 +
        Math.cos(y * 1.65) * 0.045 +
        (hash2(x, y) - 0.5) * 0.06;

      // Diagonal tension folds radiating from shoulders/armpits/lumbar curve
      const diagA = Math.sin(u * Math.PI * 10 + v * Math.PI * 16 + Math.sin(v * 9) * 1.4);
      const diagB = Math.sin(u * Math.PI * 12 - v * Math.PI * 14 + Math.cos(u * 8) * 1.2);
      const ridgeA = Math.pow(Math.abs(diagA), 0.72) * Math.sign(diagA);
      const ridgeB = Math.pow(Math.abs(diagB), 0.76) * Math.sign(diagB);

      // Horizontal lumbar & waist compression folds (concentrated around mid-torso UV)
      const waistMask = Math.exp(-Math.pow((v - 0.56) / 0.22, 2));
      const waistCrease =
        Math.sin(v * Math.PI * 34 + Math.sin(u * Math.PI * 6) * 1.3) * 0.65 * waistMask;

      // Upper scapula / armhole tension wrinkles
      const shoulderMask = Math.exp(-Math.pow((v - 0.24) / 0.16, 2));
      const shoulderCrease = (ridgeA * 0.45 + ridgeB * 0.35) * shoulderMask;

      // Subtle vertical spine/side seam pinch
      const seamBack = Math.exp(-Math.pow(((u - 0.5) * 24), 2)) * -0.35;

      const h =
        0.5 +
        weave +
        ridgeA * 0.16 +
        ridgeB * 0.12 +
        waistCrease * 0.24 +
        shoulderCrease * 0.22 +
        seamBack * 0.2;

      heightData[y * size + x] = Math.max(0, Math.min(1, h));
    }
  }

  // Albedo (subtle warm fold AO — multiplies smoothly with skin/suit material color)
  const aCanvas = document.createElement('canvas');
  aCanvas.width = size;
  aCanvas.height = size;
  const aCtx = aCanvas.getContext('2d')!;
  const aImg = aCtx.createImageData(size, size);

  // Normal map (tangent-space)
  const nCanvas = document.createElement('canvas');
  nCanvas.width = size;
  nCanvas.height = size;
  const nCtx = nCanvas.getContext('2d')!;
  const nImg = nCtx.createImageData(size, size);

  // Roughness map (creases slightly more matte, ridges catch subtle cloth sheen)
  const rCanvas = document.createElement('canvas');
  rCanvas.width = size;
  rCanvas.height = size;
  const rCtx = rCanvas.getContext('2d')!;
  const rImg = rCtx.createImageData(size, size);

  const normalStrength = 4.2;

  for (let y = 0; y < size; y++) {
    const ym = (y - 1 + size) % size;
    const yp = (y + 1) % size;
    for (let x = 0; x < size; x++) {
      const xm = (x - 1 + size) % size;
      const xp = (x + 1) % size;
      const idx = y * size + x;
      const h = heightData[idx];

      // Subtle fold AO shading in grayscale (white = ridge, warm grey = crease valley)
      const ao = Math.round(THREE.MathUtils.clamp(182 + (h - 0.5) * 145, 138, 255));
      const p4 = idx * 4;
      aImg.data[p4] = ao;
      aImg.data[p4 + 1] = Math.max(0, ao - 4);
      aImg.data[p4 + 2] = Math.max(0, ao - 16);
      aImg.data[p4 + 3] = 255;

      // Sobel-style tangent normal
      const dx = (heightData[y * size + xp] - heightData[y * size + xm]) * normalStrength;
      const dy = (heightData[yp * size + x] - heightData[ym * size + x]) * normalStrength;
      const nx = -dx;
      const ny = -dy;
      const nz = 1.0;
      const invLen = 1 / Math.hypot(nx, ny, nz);

      nImg.data[p4] = Math.round((nx * invLen * 0.5 + 0.5) * 255);
      nImg.data[p4 + 1] = Math.round((ny * invLen * 0.5 + 0.5) * 255);
      nImg.data[p4 + 2] = Math.round((nz * invLen * 0.5 + 0.5) * 255);
      nImg.data[p4 + 3] = 255;

      // Roughness: deep wrinkles ~0.95 (242), raised cloth ridges ~0.78 (199)
      const rVal = Math.round(THREE.MathUtils.clamp(228 - (h - 0.5) * 58, 192, 248));
      rImg.data[p4] = rVal;
      rImg.data[p4 + 1] = rVal;
      rImg.data[p4 + 2] = rVal;
      rImg.data[p4 + 3] = 255;
    }
  }

  aCtx.putImageData(aImg, 0, 0);
  nCtx.putImageData(nImg, 0, 0);
  rCtx.putImageData(rImg, 0, 0);

  const albedo = new THREE.CanvasTexture(aCanvas);
  albedo.colorSpace = THREE.SRGBColorSpace;
  albedo.wrapS = THREE.RepeatWrapping;
  albedo.wrapT = THREE.RepeatWrapping;

  const normal = new THREE.CanvasTexture(nCanvas);
  normal.wrapS = THREE.RepeatWrapping;
  normal.wrapT = THREE.RepeatWrapping;

  const roughness = new THREE.CanvasTexture(rCanvas);
  roughness.wrapS = THREE.RepeatWrapping;
  roughness.wrapT = THREE.RepeatWrapping;

  saitamaTexCache.set(aKey, albedo);
  saitamaTexCache.set(nKey, normal);
  saitamaTexCache.set(rKey, roughness);

  return { albedo, normal, roughness };
}

/**
 * Generates subtle leather micro-grain + seam albedo darkening for oxblood gloves/boots/belt.
 */
function getOxbloodLeatherAlbedoMap(): THREE.CanvasTexture {
  const key = 'saitama_oxblood_leather_albedo_v1';
  if (saitamaTexCache.has(key)) return saitamaTexCache.get(key)!;

  const size = 256;
  const canvas = document.createElement('canvas');
  canvas.width = size;
  canvas.height = size;
  const ctx = canvas.getContext('2d')!;
  ctx.fillStyle = '#ffffff';
  ctx.fillRect(0, 0, size, size);

  // Subtle leather creasing & pore tonal variation
  for (let i = 0; i < 420; i++) {
    const x = hash2(i, 1.3) * size;
    const y = hash2(i, 4.7) * size;
    const rx = 4 + hash2(i, 8.1) * 18;
    const ry = 2 + hash2(i, 2.9) * 5;
    ctx.fillStyle = i % 2 === 0 ? 'rgba(0,0,0,0.08)' : 'rgba(255,220,210,0.06)';
    ctx.beginPath();
    ctx.ellipse(x, y, rx, ry, (hash2(i, 6.2) - 0.5) * 0.8, 0, Math.PI * 2);
    ctx.fill();
  }

  // Soft wrist/ankle horizontal fold bands
  for (let b = 0; b < 5; b++) {
    const y = 32 + b * 48;
    const grad = ctx.createLinearGradient(0, y - 6, 0, y + 6);
    grad.addColorStop(0, 'rgba(0,0,0,0)');
    grad.addColorStop(0.5, 'rgba(0,0,0,0.16)');
    grad.addColorStop(1, 'rgba(0,0,0,0)');
    ctx.fillStyle = grad;
    ctx.fillRect(0, y - 6, size, 12);
  }

  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.wrapS = THREE.RepeatWrapping;
  tex.wrapT = THREE.RepeatWrapping;
  saitamaTexCache.set(key, tex);
  return tex;
}

// ============================================================================
// 2. 5-STAGE LIVE SAITAMA FACIAL EXPRESSION SYSTEM
//    Stages: 'idle' -> 'alert' -> 'focused' -> 'serious' -> 'ultimate'
//    Closely matches the user's 4-stage chart + glowing Serious Strike sheets!
// ============================================================================

export function createSaitamaExpressionTexture(
  expression: SaitamaExpression,
  terraLevel: number = 0
): THREE.CanvasTexture {
  const key = `saitama_expr_v2_${expression}_t${terraLevel}`;
  if (saitamaTexCache.has(key)) return saitamaTexCache.get(key)!;

  const canvas = document.createElement('canvas');
  canvas.width = 512;
  canvas.height = 512;
  const ctx = canvas.getContext('2d')!;

  // Realistic anatomical bald head skin base (warm crown, temple warmth, cool occipital back shadow)
  const skinTop = terraLevel >= 5 ? '#f5e1cf' : '#e6bda0';
  const skinMid = terraLevel >= 5 ? '#f9e7d6' : '#ecc5a8';
  const skinJaw = terraLevel >= 5 ? '#dfb898' : '#d2a182';
  const skinNape = terraLevel >= 5 ? '#ba8b6a' : '#ad795c';

  const baseGrad = ctx.createLinearGradient(0, 0, 0, 512);
  baseGrad.addColorStop(0.0, skinTop);
  baseGrad.addColorStop(0.42, skinMid);
  baseGrad.addColorStop(0.75, skinJaw);
  baseGrad.addColorStop(1.0, skinNape);
  ctx.fillStyle = baseGrad;
  ctx.fillRect(0, 0, 512, 512);

  // Crown soft specular warmth (natural bald head highlight — subtle, not plastic orange!)
  const crownGlow = ctx.createRadialGradient(246, 95, 10, 246, 95, 130);
  crownGlow.addColorStop(0, 'rgba(255, 240, 224, 0.28)');
  crownGlow.addColorStop(1, 'rgba(255, 240, 224, 0)');
  ctx.fillStyle = crownGlow;
  ctx.fillRect(0, 0, 512, 240);

  // Rear skull / occipital bone shadow (UV edges x<135 and x>377 wrap cleanly around back of head!)
  const leftOccip = ctx.createLinearGradient(0, 140, 155, 140);
  leftOccip.addColorStop(0, 'rgba(92, 55, 42, 0.62)');
  leftOccip.addColorStop(0.55, 'rgba(122, 76, 58, 0.26)');
  leftOccip.addColorStop(1, 'rgba(122, 76, 58, 0)');
  ctx.fillStyle = leftOccip;
  ctx.fillRect(0, 0, 155, 512);

  const rightOccip = ctx.createLinearGradient(512, 140, 357, 140);
  rightOccip.addColorStop(0, 'rgba(92, 55, 42, 0.62)');
  rightOccip.addColorStop(0.55, 'rgba(122, 76, 58, 0.26)');
  rightOccip.addColorStop(1, 'rgba(122, 76, 58, 0)');
  ctx.fillStyle = rightOccip;
  ctx.fillRect(357, 0, 155, 512);

  // Subtle nape muscle shadow right along the lower rear hairline zone
  const napeGrad = ctx.createLinearGradient(0, 390, 0, 512);
  napeGrad.addColorStop(0, 'rgba(95, 56, 40, 0)');
  napeGrad.addColorStop(1, 'rgba(72, 40, 28, 0.45)');
  ctx.fillStyle = napeGrad;
  ctx.fillRect(0, 390, 512, 122);

  // Fine dermal skin micro-variation (prevents flat cartoon skin)
  for (let i = 0; i < 900; i++) {
    const px = hash2(i, 11.7) * 512;
    const py = hash2(i, 23.1) * 512;
    ctx.fillStyle = i % 3 === 0 ? 'rgba(255, 234, 214, 0.08)' : 'rgba(120, 68, 50, 0.06)';
    ctx.fillRect(px, py, 2, 2);
  }

  // Subtle temple/neck aura veins in high Terra levels
  if (terraLevel >= 4) {
    ctx.strokeStyle = terraLevel === 5 ? 'rgba(250, 204, 21, 0.78)' : 'rgba(244, 63, 94, 0.68)';
    ctx.lineWidth = 3;
    ctx.beginPath();
    ctx.moveTo(142, 170); ctx.lineTo(160, 202); ctx.lineTo(152, 232);
    ctx.moveTo(370, 170); ctx.lineTo(352, 202); ctx.lineTo(360, 232);
    ctx.stroke();
  }

  const terraIrisColors = ['#18181b', '#f59e0b', '#38bdf8', '#c084fc', '#fb7185', '#fef08a'];
  const accentColor = terraIrisColors[Math.min(5, terraLevel)] || '#18181b';

  if (expression === 'idle') {
    // Stage 1: Iconic derpy / blank "OK" expression
    ctx.strokeStyle = '#3f3028';
    ctx.lineWidth = 2.6;
    ctx.lineCap = 'round';
    ctx.beginPath();
    ctx.moveTo(174, 186); ctx.bezierCurveTo(188, 178, 205, 182, 222, 187);
    ctx.moveTo(290, 187); ctx.bezierCurveTo(307, 182, 324, 178, 338, 186);
    ctx.stroke();

    // Wide oval blank eyes
    ctx.fillStyle = '#fcfcfc';
    ctx.strokeStyle = '#18181b';
    ctx.lineWidth = 3.2;
    ctx.beginPath();
    ctx.ellipse(202, 236, 23, 21, -0.05, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();

    ctx.beginPath();
    ctx.ellipse(310, 236, 23, 21, 0.05, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();

    // Tiny centered dot pupils
    ctx.fillStyle = terraLevel > 0 ? accentColor : '#18181b';
    ctx.beginPath();
    ctx.arc(202, 236, 3.8, 0, Math.PI * 2);
    ctx.arc(310, 236, 3.8, 0, Math.PI * 2);
    ctx.fill();

    // Minimalist nose & flat neutral mouth
    ctx.strokeStyle = '#52382c';
    ctx.lineWidth = 2.6;
    ctx.beginPath();
    ctx.moveTo(256, 258); ctx.lineTo(253, 286); ctx.lineTo(261, 287);
    ctx.stroke();

    ctx.strokeStyle = '#271a14';
    ctx.lineWidth = 3.2;
    ctx.beginPath();
    ctx.moveTo(234, 336); ctx.quadraticCurveTo(256, 339, 278, 336);
    ctx.stroke();
  } else if (expression === 'alert') {
    // Stage 2: Mildly alert / moving / skirmish (from 4-stage chart row 2)
    ctx.strokeStyle = '#2d1e17';
    ctx.lineWidth = 3.2;
    ctx.lineCap = 'round';
    ctx.beginPath();
    ctx.moveTo(174, 198); ctx.lineTo(228, 212);
    ctx.moveTo(338, 198); ctx.lineTo(284, 212);
    ctx.stroke();

    // Slightly firmer oval eyes
    ctx.fillStyle = '#fcfcfc';
    ctx.strokeStyle = '#18181b';
    ctx.lineWidth = 3.5;
    ctx.beginPath();
    ctx.ellipse(202, 236, 22, 17, 0.08, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();
    ctx.beginPath();
    ctx.ellipse(310, 236, 22, 17, -0.08, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();

    ctx.fillStyle = terraLevel > 0 ? accentColor : '#18181b';
    ctx.beginPath();
    ctx.arc(204, 236, 4.4, 0, Math.PI * 2);
    ctx.arc(308, 236, 4.4, 0, Math.PI * 2);
    ctx.fill();

    // Nose & firm short mouth
    ctx.strokeStyle = '#52382c';
    ctx.lineWidth = 2.8;
    ctx.beginPath();
    ctx.moveTo(256, 250); ctx.lineTo(252, 287); ctx.lineTo(262, 288);
    ctx.stroke();

    ctx.strokeStyle = '#231612';
    ctx.lineWidth = 3.8;
    ctx.beginPath();
    ctx.moveTo(228, 338); ctx.lineTo(284, 338);
    ctx.stroke();
  } else if (expression === 'focused') {
    // Stage 3: Focused anime fighter (from 4-stage chart row 3)
    const noseShadow = ctx.createLinearGradient(256, 220, 288, 295);
    noseShadow.addColorStop(0, 'rgba(72, 42, 32, 0.34)');
    noseShadow.addColorStop(1, 'rgba(72, 42, 32, 0)');
    ctx.fillStyle = noseShadow;
    ctx.beginPath();
    ctx.moveTo(256, 220); ctx.lineTo(286, 220); ctx.lineTo(272, 300); ctx.lineTo(254, 292);
    ctx.closePath();
    ctx.fill();

    // Sharp angled anime eyebrows
    ctx.strokeStyle = '#18181b';
    ctx.lineWidth = 4.6;
    ctx.lineCap = 'round';
    ctx.beginPath();
    ctx.moveTo(166, 204); ctx.lineTo(234, 224);
    ctx.moveTo(346, 204); ctx.lineTo(278, 224);
    ctx.stroke();

    // Narrowed slanted sharp eyes
    ctx.fillStyle = '#ffffff';
    ctx.strokeStyle = '#0f172a';
    ctx.lineWidth = 4.0;
    ctx.beginPath();
    ctx.moveTo(169, 222); ctx.lineTo(231, 232); ctx.lineTo(224, 248); ctx.lineTo(176, 244);
    ctx.closePath();
    ctx.fill();
    ctx.stroke();

    ctx.beginPath();
    ctx.moveTo(343, 222); ctx.lineTo(281, 232); ctx.lineTo(288, 248); ctx.lineTo(336, 244);
    ctx.closePath();
    ctx.fill();
    ctx.stroke();

    // Determined iris + crisp pupil highlight
    ctx.fillStyle = terraLevel > 0 ? accentColor : '#27272a';
    ctx.beginPath();
    ctx.arc(204, 237, 6.2, 0, Math.PI * 2);
    ctx.arc(308, 237, 6.2, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = '#09090b';
    ctx.beginPath();
    ctx.arc(204, 237, 2.8, 0, Math.PI * 2);
    ctx.arc(308, 237, 2.8, 0, Math.PI * 2);
    ctx.fill();

    // Subtle stern nose ridge & mouth
    ctx.strokeStyle = '#3b251c';
    ctx.lineWidth = 3.2;
    ctx.beginPath();
    ctx.moveTo(254, 238); ctx.lineTo(250, 290); ctx.lineTo(262, 292);
    ctx.stroke();

    ctx.strokeStyle = '#18181b';
    ctx.lineWidth = 4.4;
    ctx.beginPath();
    ctx.moveTo(224, 342); ctx.quadraticCurveTo(256, 336, 288, 342);
    ctx.stroke();
  } else if (expression === 'serious') {
    // Stage 4: Heavy dramatic manga shadow Serious face (Chart row 4 + Image 5, 8, 9, 12)
    // Deep dramatic half-face & upper-brow shadow
    const browShadow = ctx.createLinearGradient(0, 120, 0, 260);
    browShadow.addColorStop(0, 'rgba(18, 12, 16, 0.90)');
    browShadow.addColorStop(0.55, 'rgba(26, 16, 18, 0.65)');
    browShadow.addColorStop(1, 'rgba(26, 16, 18, 0)');
    ctx.fillStyle = browShadow;
    ctx.fillRect(104, 120, 304, 145);

    // Side-cheek & nose dramatic manga hatching shadow
    const cheekShade = ctx.createLinearGradient(118, 160, 262, 340);
    cheekShade.addColorStop(0, 'rgba(18, 11, 14, 0.78)');
    cheekShade.addColorStop(0.6, 'rgba(32, 19, 18, 0.42)');
    cheekShade.addColorStop(1, 'rgba(32, 19, 18, 0)');
    ctx.fillStyle = cheekShade;
    ctx.beginPath();
    ctx.moveTo(118, 165); ctx.lineTo(256, 185); ctx.lineTo(252, 365); ctx.lineTo(132, 365);
    ctx.closePath();
    ctx.fill();

    // Vertical pen-hatch speed lines across forehead shadow
    ctx.strokeStyle = 'rgba(10, 6, 8, 0.65)';
    ctx.lineWidth = 2.2;
    for (let x = 132; x <= 376; x += 8) {
      const len = 58 + ((x * 17) % 42);
      ctx.beginPath();
      ctx.moveTo(x, 128);
      ctx.lineTo(x - 6, 128 + len);
      ctx.stroke();
    }

    // Razor-sharp furrowed eyebrows
    ctx.strokeStyle = '#09090b';
    ctx.lineWidth = 7.2;
    ctx.lineCap = 'round';
    ctx.beginPath();
    ctx.moveTo(154, 206); ctx.lineTo(238, 228);
    ctx.moveTo(358, 206); ctx.lineTo(274, 228);
    ctx.stroke();

    // Under-brow glare creases
    ctx.lineWidth = 3.0;
    ctx.beginPath();
    ctx.moveTo(238, 214); ctx.lineTo(246, 232);
    ctx.moveTo(274, 214); ctx.lineTo(266, 232);
    ctx.stroke();

    // Narrow fierce anime eyes glowing sharply under shadow
    ctx.fillStyle = '#ffffff';
    ctx.strokeStyle = '#09090b';
    ctx.lineWidth = 4.6;
    ctx.beginPath();
    ctx.moveTo(162, 224); ctx.lineTo(234, 234); ctx.lineTo(222, 248); ctx.lineTo(170, 243);
    ctx.closePath();
    ctx.fill();
    ctx.stroke();

    ctx.beginPath();
    ctx.moveTo(350, 224); ctx.lineTo(278, 234); ctx.lineTo(290, 248); ctx.lineTo(342, 243);
    ctx.closePath();
    ctx.fill();
    ctx.stroke();

    // Sharp piercing irises
    ctx.fillStyle = terraLevel > 0 ? accentColor : '#111827';
    ctx.beginPath();
    ctx.arc(204, 238, 5.8, 0, Math.PI * 2);
    ctx.arc(308, 238, 5.8, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = '#ffffff';
    ctx.beginPath();
    ctx.arc(202, 236, 1.8, 0, Math.PI * 2);
    ctx.arc(306, 236, 1.8, 0, Math.PI * 2);
    ctx.fill();

    // Defined nose bridge & stern clenched jaw mouth
    ctx.fillStyle = 'rgba(20, 12, 14, 0.52)';
    ctx.beginPath();
    ctx.moveTo(256, 234); ctx.lineTo(240, 294); ctx.lineTo(258, 296);
    ctx.closePath();
    ctx.fill();

    ctx.strokeStyle = '#09090b';
    ctx.lineWidth = 5.4;
    ctx.beginPath();
    ctx.moveTo(216, 348); ctx.lineTo(256, 341); ctx.lineTo(296, 348);
    ctx.stroke();

    // Lower lip shadow
    ctx.strokeStyle = 'rgba(42, 22, 18, 0.55)';
    ctx.lineWidth = 3.5;
    ctx.beginPath();
    ctx.moveTo(242, 362); ctx.lineTo(270, 362);
    ctx.stroke();
  } else {
    // Stage 5: Ultimate Serious Punch — pitch-black upper-face silhouette + glowing white/gold eyes (Images 6 & 13)
    const voidGrad = ctx.createRadialGradient(256, 232, 26, 256, 210, 168);
    voidGrad.addColorStop(0.0, 'rgba(6, 6, 10, 0.98)');
    voidGrad.addColorStop(0.58, 'rgba(8, 8, 12, 0.94)');
    voidGrad.addColorStop(0.82, 'rgba(18, 12, 18, 0.58)');
    voidGrad.addColorStop(1.0, 'rgba(18, 12, 18, 0)');
    ctx.fillStyle = voidGrad;
    ctx.fillRect(60, 70, 392, 330);

    // Manga radial ink streaks radiating upward around crown edge
    ctx.strokeStyle = 'rgba(12, 10, 14, 0.85)';
    ctx.lineWidth = 2.6;
    for (let x = 128; x <= 384; x += 9) {
      ctx.beginPath();
      ctx.moveTo(x, 120 + ((x * 13) % 28));
      ctx.lineTo(x + (x - 256) * 0.08, 65 + ((x * 7) % 20));
      ctx.stroke();
    }

    // Glowing pinprick/oval eyes with crisp aura bloom
    const eyeGlow = terraLevel > 0 ? accentColor : '#fefce8';
    ctx.save();
    ctx.shadowColor = terraLevel > 0 ? accentColor : '#ffffff';
    ctx.shadowBlur = 22;
    ctx.fillStyle = '#ffffff';
    ctx.beginPath();
    ctx.ellipse(202, 238, 19, 13, 0.14, 0, Math.PI * 2);
    ctx.fill();
    ctx.beginPath();
    ctx.ellipse(310, 238, 19, 13, -0.14, 0, Math.PI * 2);
    ctx.fill();
    ctx.restore();

    // Subtle colored core rim on Terra ultimate
    if (terraLevel > 0) {
      ctx.strokeStyle = eyeGlow;
      ctx.lineWidth = 3.2;
      ctx.beginPath();
      ctx.ellipse(202, 238, 22, 15, 0.14, 0, Math.PI * 2);
      ctx.ellipse(310, 238, 22, 15, -0.14, 0, Math.PI * 2);
      ctx.stroke();
    }

    // Sharp clenched grit line below shadow
    ctx.strokeStyle = 'rgba(255,255,255,0.45)';
    ctx.lineWidth = 2.6;
    ctx.beginPath();
    ctx.moveTo(222, 348); ctx.lineTo(256, 342); ctx.lineTo(290, 348);
    ctx.stroke();
  }

  const texture = new THREE.CanvasTexture(canvas);
  texture.colorSpace = THREE.SRGBColorSpace;
  saitamaTexCache.set(key, texture);
  return texture;
}

/**
 * Live zero-GC expression switcher for Saitama in Combat & Lobby.
 */
export function setSaitamaExpression(
  group: THREE.Group,
  expression: SaitamaExpression
): void {
  if (!group || !group.userData?.isSaitamaV2) return;
  if (group.userData.saitamaExpression === expression) return;

  const headMat = group.userData.saitamaHeadMat as THREE.MeshPhysicalMaterial | undefined;
  const terraLevel = Number(group.userData.saitamaTerraLevel || 0);
  if (!headMat) return;

  headMat.map = createSaitamaExpressionTexture(expression, terraLevel);
  headMat.needsUpdate = true;
  group.userData.saitamaExpression = expression;
}

// ============================================================================
// 3. BESPOKE SAITAMA SCULPTED ANATOMY (MATCHING TARGET BACK RENDER)
// ============================================================================

/**
 * Sculpted athletic male torso + lumbar + glutes + smooth trapezius shoulder slope.
 * Engineered specifically so shoulders integrate cleanly WITHOUT balloon sphere seams!
 */
function getSaitamaTorsoGeo(): THREE.BufferGeometry {
  const key = 'saitama_torso_v2';
  if (saitamaGeoCache.has(key)) return saitamaGeoCache.get(key)!;

  const radialSegs = 44;
  const heightSegs = 36;
  const height = 0.65;
  const geo = new THREE.CylinderGeometry(0.18, 0.16, height, radialSegs, heightSegs, false);
  const pos = geo.attributes.position as THREE.BufferAttribute;

  for (let i = 0; i < pos.count; i++) {
    const x = pos.getX(i);
    const y = pos.getY(i);
    const z = pos.getZ(i);
    const t = THREE.MathUtils.clamp((y + height * 0.5) / height, 0, 1); // 0 bottom pelvis -> 1 neck base
    const angle = Math.atan2(x, z); // 0 = front (+Z), +-PI = rear (-Z)
    const r = Math.hypot(x, z);
    if (r < 0.001) continue;

    let scaleX = 1.0;
    let scaleZ = 0.68;

    if (t < 0.23) {
      // Athletic pelvis & full glute seat
      const p = t / 0.23;
      scaleX = 0.96 + 0.11 * Math.sin(p * Math.PI);
      scaleZ = 0.69 + 0.10 * Math.sin(p * Math.PI);
    } else if (t < 0.43) {
      // Tight waist taper cinched right at belt line (t ~ 0.30)
      const p = (t - 0.23) / 0.20;
      scaleX = 0.94 - 0.10 * Math.sin(p * Math.PI);
      scaleZ = 0.63 - 0.06 * Math.sin(p * Math.PI);
    } else if (t < 0.85) {
      // Defined V-taper lats & broad athletic ribcage
      const p = (t - 0.43) / 0.42;
      scaleX = 0.94 + 0.35 * Math.sin(p * Math.PI * 0.74);
      scaleZ = 0.66 + 0.16 * Math.sin(p * Math.PI * 0.82);
    } else {
      // Smooth trapezius taper into tailored white collar
      const p = (t - 0.85) / 0.15;
      scaleX = 1.24 - 0.52 * Math.pow(p, 0.9);
      scaleZ = 0.78 - 0.28 * Math.pow(p, 0.9);
    }

    const frontFactor = Math.max(0, Math.cos(angle));
    const backFactor = Math.max(0, -Math.cos(angle));

    // Pectorals (+Z)
    const chestBulge =
      frontFactor > 0.18 && t > 0.52 && t < 0.86
        ? Math.sin(((t - 0.52) / 0.34) * Math.PI) * 0.032 * frontFactor
        : 0;

    // Dorsal spinal furrow & shoulder-blade (scapulae) planes (-Z)
    const spineGroove =
      backFactor > 0.35 && t > 0.12 && t < 0.89
        ? -Math.exp(-Math.pow(Math.sin(angle) * 4.9, 2)) * 0.028 * backFactor
        : 0;
    const scapulaSwell =
      backFactor > 0.2 && t > 0.54 && t < 0.86
        ? Math.pow(Math.sin(angle), 2) *
          0.024 *
          backFactor *
          Math.sin(((t - 0.54) / 0.32) * Math.PI)
        : 0;

    // Sculpted glutes & deep vertical center crease (matches Image 1!)
    const gluteSwell =
      backFactor > 0.2 && t > 0.02 && t < 0.26
        ? Math.sin(((t - 0.02) / 0.24) * Math.PI) *
          (0.044 * Math.abs(Math.sin(angle)) -
            0.024 * Math.exp(-Math.pow(Math.sin(angle) * 5.6, 2))) *
          backFactor
        : 0;

    // Subtle fabric bunching wrinkles tucked right above & below belt line
    const beltBunch =
      t > 0.25 && t < 0.56
        ? Math.sin(t * 64 + Math.abs(Math.sin(angle)) * 3.8) *
          0.0055 *
          Math.sin(((t - 0.25) / 0.31) * Math.PI)
        : 0;

    // Diagonal side-rib/underarm cloth creases
    const sideCrease =
      Math.pow(Math.abs(Math.sin(angle)), 1.6) *
      Math.sin((t * 40 + angle * 2.2)) *
      0.0032 *
      (t > 0.38 && t < 0.82 ? 1 : 0);

    const radialFactor =
      1.0 + (chestBulge + spineGroove + scapulaSwell + gluteSwell + beltBunch + sideCrease) / Math.max(0.08, r);

    pos.setX(i, x * scaleX * radialFactor);
    pos.setZ(i, z * scaleZ * radialFactor);
  }

  geo.computeVertexNormals();
  saitamaGeoCache.set(key, geo);
  return geo;
}

/**
 * Refined Saitama cranium with smooth rounded occiput (rear head), cheekbones & heroic jaw taper.
 * Preserves spherical UVs so `rotation.y = -Math.PI/2` puts the painted face forward (+Z).
 */
function getSaitamaHeadGeo(): THREE.BufferGeometry {
  const key = 'saitama_head_v2';
  if (saitamaGeoCache.has(key)) return saitamaGeoCache.get(key)!;

  const geo = new THREE.SphereGeometry(0.148, 36, 28);
  const pos = geo.attributes.position as THREE.BufferAttribute;

  for (let i = 0; i < pos.count; i++) {
    let x = pos.getX(i);
    let y = pos.getY(i);
    let z = pos.getZ(i);

    // Note: prior to rotation.y = -Math.PI/2, local +X becomes forward (+Z)!
    // So +X is face front, -X is back occiput, Z is left/right width!
    y *= 1.15;
    const ny = y / (0.148 * 1.15); // -1 chin -> +1 crown

    if (ny < -0.1) {
      // Taper jaw & chin smoothly on front half while curving nape in on back half
      const jawT = Math.min(1, (-ny - 0.1) / 0.9);
      z *= 1 - jawT * 0.28;
      if (x < 0) {
        x *= 1 - jawT * 0.22; // sleek occipital base into neck
      } else {
        x *= 1 - jawT * 0.12; // firm heroic chin line
      }
    } else if (ny > 0.12) {
      // Rounded realistic human skull dome (slightly fuller occipital back!)
      x *= x < 0 ? 1.03 : 0.95;
      z *= 0.94;
    } else {
      // Subtle cheekbone contour
      z *= 0.92;
    }

    pos.setXYZ(i, x, y, z);
  }

  geo.computeVertexNormals();
  saitamaGeoCache.set(key, geo);
  return geo;
}

function getSaitamaNeckGeo(): THREE.BufferGeometry {
  const key = 'saitama_neck_v2';
  if (saitamaGeoCache.has(key)) return saitamaGeoCache.get(key)!;

  const pts = [
    new THREE.Vector2(0.098, -0.095), // traps flare into yellow shoulders
    new THREE.Vector2(0.076, -0.03),
    new THREE.Vector2(0.064, 0.035),
    new THREE.Vector2(0.066, 0.095), // skull base
  ];
  const geo = new THREE.LatheGeometry(pts, 24);
  geo.scale(1.04, 1.0, 0.96);
  geo.computeVertexNormals();
  saitamaGeoCache.set(key, geo);
  return geo;
}

function getSaitamaThighGeo(): THREE.BufferGeometry {
  const key = 'saitama_thigh_v2';
  if (saitamaGeoCache.has(key)) return saitamaGeoCache.get(key)!;

  const pts = [
    new THREE.Vector2(0.061, -0.225), // knee
    new THREE.Vector2(0.072, -0.14),
    new THREE.Vector2(0.089, -0.02), // hamstring/quad belly
    new THREE.Vector2(0.097, 0.11),
    new THREE.Vector2(0.091, 0.225), // hip tuck
  ];
  const geo = new THREE.LatheGeometry(pts, 24);
  geo.scale(0.95, 1.0, 1.06);
  geo.computeVertexNormals();
  saitamaGeoCache.set(key, geo);
  return geo;
}

function getSaitamaCalfGeo(): THREE.BufferGeometry {
  const key = 'saitama_calf_v2';
  if (saitamaGeoCache.has(key)) return saitamaGeoCache.get(key)!;

  const pts = [
    new THREE.Vector2(0.048, -0.20), // ankle entering boot
    new THREE.Vector2(0.058, -0.09),
    new THREE.Vector2(0.074, 0.035), // gastrocnemius calf muscle
    new THREE.Vector2(0.071, 0.12),
    new THREE.Vector2(0.062, 0.20), // knee socket
  ];
  const geo = new THREE.LatheGeometry(pts, 24);
  geo.computeVertexNormals();
  saitamaGeoCache.set(key, geo);
  return geo;
}

function getSaitamaUpperArmGeo(): THREE.BufferGeometry {
  const key = 'saitama_upperarm_v2';
  if (saitamaGeoCache.has(key)) return saitamaGeoCache.get(key)!;

  // Seamless shoulder-to-elbow taper so deltoid merges smoothly instead of popping as a ball!
  const pts = [
    new THREE.Vector2(0.051, -0.165), // elbow
    new THREE.Vector2(0.062, -0.06),
    new THREE.Vector2(0.069, 0.03), // bicep/tricep swell
    new THREE.Vector2(0.077, 0.11), // deltoid contour
    new THREE.Vector2(0.070, 0.165), // tucked shoulder cap
    new THREE.Vector2(0.034, 0.195), // smooth dome close
  ];
  const geo = new THREE.LatheGeometry(pts, 22);
  geo.scale(0.95, 1.0, 1.04);
  geo.computeVertexNormals();
  saitamaGeoCache.set(key, geo);
  return geo;
}

function getSaitamaForearmGeo(): THREE.BufferGeometry {
  const key = 'saitama_forearm_v2';
  if (saitamaGeoCache.has(key)) return saitamaGeoCache.get(key)!;

  const pts = [
    new THREE.Vector2(0.042, -0.13), // wrist into glove
    new THREE.Vector2(0.050, -0.04),
    new THREE.Vector2(0.060, 0.06), // brachioradialis
    new THREE.Vector2(0.052, 0.14), // elbow
  ];
  const geo = new THREE.LatheGeometry(pts, 20);
  geo.computeVertexNormals();
  saitamaGeoCache.set(key, geo);
  return geo;
}

/**
 * Tailored oxblood calf-high hero boot with contoured shaft, subtle rolled cuff lip,
 * ankle creases, sculpted vamp/toe box, and distinct dark rubber sole + low heel.
 */
function createSaitamaBootGroup(
  bootMat: THREE.Material,
  soleMat: THREE.Material
): THREE.Group {
  const g = new THREE.Group();

  // Tall tapered calf shaft (up to upper calf ~0.34m matching Image 7 & 14)
  const shaftPts = [
    new THREE.Vector2(0.056, 0.06),
    new THREE.Vector2(0.054, 0.11), // ankle pinch
    new THREE.Vector2(0.062, 0.19),
    new THREE.Vector2(0.072, 0.28),
    new THREE.Vector2(0.076, 0.34), // flared top calf rim
  ];
  const shaft = new THREE.Mesh(new THREE.LatheGeometry(shaftPts, 24), bootMat);
  shaft.castShadow = true;
  shaft.receiveShadow = true;
  g.add(shaft);

  // Subtle folded boot cuff lip
  const rim = new THREE.Mesh(new THREE.TorusGeometry(0.074, 0.011, 10, 24), bootMat);
  rim.rotation.x = Math.PI / 2;
  rim.position.set(0, 0.338, 0);
  rim.castShadow = true;
  g.add(rim);

  // Subtle leather ankle creases
  [0.105, 0.132].forEach((y, idx) => {
    const crease = new THREE.Mesh(
      new THREE.TorusGeometry(0.055 + idx * 0.002, 0.0065, 6, 20),
      bootMat
    );
    crease.rotation.x = Math.PI / 2 + 0.08;
    crease.position.set(0, y, 0.004);
    g.add(crease);
  });

  // Sculpted foot vamp & rounded hero toe box
  const vampGeo = new THREE.SphereGeometry(0.063, 20, 14);
  vampGeo.scale(0.92, 0.72, 1.98);
  const vPos = vampGeo.attributes.position as THREE.BufferAttribute;
  for (let i = 0; i < vPos.count; i++) {
    if (vPos.getY(i) < -0.018) vPos.setY(i, -0.018);
  }
  vampGeo.computeVertexNormals();
  const vamp = new THREE.Mesh(vampGeo, bootMat);
  vamp.position.set(0, 0.052, 0.048);
  vamp.castShadow = true;
  vamp.receiveShadow = true;
  g.add(vamp);

  // Grounded flat rubber outsole (sits flush at y = 0.0)
  const outsole = new THREE.Mesh(
    new THREE.CylinderGeometry(0.062, 0.067, 0.022, 22),
    soleMat
  );
  outsole.scale.set(0.92, 1.0, 2.02);
  outsole.position.set(0, 0.011, 0.048);
  outsole.castShadow = true;
  outsole.receiveShadow = true;
  g.add(outsole);

  // Distinct stacked heel block
  const heel = new THREE.Mesh(new THREE.BoxGeometry(0.082, 0.032, 0.072), soleMat);
  heel.position.set(0, 0.016, -0.018);
  heel.castShadow = true;
  heel.receiveShadow = true;
  g.add(heel);

  return g;
}

/**
 * Tailored oxblood long gauntlet glove with flared cuff lip, wrist folds & clenched fist.
 */
function createSaitamaGloveGroup(gloveMat: THREE.Material): THREE.Group {
  const g = new THREE.Group();

  // Contoured flared forearm sleeve
  const sleevePts = [
    new THREE.Vector2(0.047, -0.04),
    new THREE.Vector2(0.052, 0.03),
    new THREE.Vector2(0.064, 0.12),
    new THREE.Vector2(0.072, 0.185),
  ];
  const sleeve = new THREE.Mesh(new THREE.LatheGeometry(sleevePts, 22), gloveMat);
  sleeve.castShadow = true;
  sleeve.receiveShadow = true;
  g.add(sleeve);

  // Thick folded cuff rim lip
  const cuffRim = new THREE.Mesh(new THREE.TorusGeometry(0.069, 0.013, 10, 22), gloveMat);
  cuffRim.rotation.x = Math.PI / 2;
  cuffRim.position.set(0, 0.182, 0);
  cuffRim.castShadow = true;
  g.add(cuffRim);

  // Wrist compression fold rings (realistic glove bunching like Image 1!)
  [-0.01, 0.016].forEach(y => {
    const fold = new THREE.Mesh(new THREE.TorusGeometry(0.049, 0.007, 6, 18), gloveMat);
    fold.rotation.x = Math.PI / 2;
    fold.position.set(0, y, 0);
    g.add(fold);
  });

  // Sculpted clenched fist (palm + knuckle bar + curled fingers + thumb)
  const palm = new THREE.Mesh(new THREE.SphereGeometry(0.055, 16, 14), gloveMat);
  palm.scale.set(0.95, 1.06, 1.08);
  palm.position.set(0, -0.076, 0.012);
  palm.castShadow = true;
  g.add(palm);

  const knuckles = new THREE.Mesh(new THREE.CapsuleGeometry(0.022, 0.048, 6, 10), gloveMat);
  knuckles.rotation.z = Math.PI / 2;
  knuckles.position.set(0, -0.095, 0.042);
  knuckles.castShadow = true;
  g.add(knuckles);

  const thumb = new THREE.Mesh(new THREE.CapsuleGeometry(0.018, 0.032, 6, 10), gloveMat);
  thumb.position.set(0.042, -0.072, 0.034);
  thumb.rotation.z = -0.46;
  g.add(thumb);

  return g;
}

// ============================================================================
// 4. NON-CLIPPING RIGHTWARD WIND-SWEPT WHITE HEAVYWEIGHT CAPE
//    Camera views back (-Z) looking toward +Z, so viewer's RIGHT = local -X!
// ============================================================================

/**
 * Enforces an analytic clearance shell around Saitama's torso, scapulae, waist,
 * and deltoids so the cape NEVER clips into the yellow suit at rest or during wind animation!
 */
export function enforceSaitamaCapeClearance(
  x: number,
  y: number,
  z: number
): number {
  // Cape mesh sits at local position (0, 0.96, -0.145) relative to character root.
  // Convert vertex (x, y, z) to character root coords to test against body volume:
  const wy = y + 0.96;
  const wz = z - 0.145;

  // Compute safe rear surface Z bound of the torso/back/glutes at this (x, wy)
  let bodyBackZ = -0.09; // default clearance center
  const absX = Math.abs(x);

  if (wy > 1.33 && wy <= 1.56) {
    // Upper back & deltoid shoulder zone — generous clearance so yellow shoulder balls NEVER poke through!
    const shoulderBell = Math.exp(-Math.pow((absX - 0.22) / 0.12, 2)) * 0.055;
    const midBack = Math.exp(-Math.pow(absX / 0.28, 2)) * 0.11;
    bodyBackZ = -(midBack + shoulderBell + 0.055);
  } else if (wy > 1.08 && wy <= 1.33) {
    // Scapulae / lats / lumbar
    const latEnvelope = Math.exp(-Math.pow(absX / 0.27, 2)) * 0.135;
    bodyBackZ = -(latEnvelope + 0.045);
  } else if (wy > 0.80 && wy <= 1.08) {
    // Waist belt + glute fullness
    const gluteEnv = Math.exp(-Math.pow(absX / 0.23, 2)) * 0.145;
    bodyBackZ = -(gluteEnv + 0.045);
  } else if (wy > 0.35 && wy <= 0.80) {
    // Hamstrings & calves clearance
    const legEnv = Math.exp(-Math.pow(absX / 0.20, 2)) * 0.11;
    bodyBackZ = -(legEnv + 0.035);
  }

  // Since rear is negative Z, ensure wz <= bodyBackZ
  const safeWz = Math.min(wz, bodyBackZ);
  return safeWz + 0.145;
}

/**
 * Builds Saitama's signature heavyweight off-white cotton cape sweeping smoothly
 * to the viewer's RIGHT (local -X in back view) as if caught in a rightward wind,
 * with 4 broad, soft sculpted pleats and cool slate-grey ambient occlusion inside folds.
 */
function buildSaitamaCape(
  targetGroup: THREE.Group,
  capeMat: THREE.Material,
  claspMat: THREE.Material,
  terraLevel: number
): void {
  const width = 0.78 + terraLevel * 0.03;
  const length = 1.18 + terraLevel * 0.04;
  const segX = 36;
  const segY = 32;

  // 1. Tailored shoulder yoke cowl draped naturally over traps & upper back (zero deltoid clip!)
  const yokeGeo = new THREE.TorusGeometry(0.185, 0.038, 16, 36, Math.PI * 1.48);
  const yoke = new THREE.Mesh(yokeGeo, capeMat);
  yoke.position.set(0, 1.472, -0.028);
  yoke.rotation.x = Math.PI / 2 + 0.14;
  yoke.rotation.z = Math.PI * 0.76;
  yoke.scale.set(1.16, 0.96, 0.88);
  yoke.castShadow = true;
  yoke.receiveShadow = true;
  targetGroup.add(yoke);

  // Soft diagonal shoulder gather crossing upper back cleanly toward the rightward drape
  const drapeWrapGeo = new THREE.TorusGeometry(0.205, 0.030, 12, 28, Math.PI * 0.95);
  const drapeWrap = new THREE.Mesh(drapeWrapGeo, capeMat);
  drapeWrap.position.set(-0.04, 1.43, -0.105);
  drapeWrap.rotation.set(Math.PI * 0.44, 0.24, Math.PI * 0.14);
  drapeWrap.scale.set(1.22, 0.82, 0.95);
  drapeWrap.castShadow = true;
  drapeWrap.receiveShadow = true;
  targetGroup.add(drapeWrap);

  // Subtle folded cloth shoulder pads resting ON TOP of yellow trapezius slopes
  [-1, 1].forEach(side => {
    const pad = new THREE.Mesh(new THREE.SphereGeometry(0.088, 16, 12), capeMat);
    pad.scale.set(1.28, 0.34, 0.96);
    pad.position.set(side * 0.165, 1.468, -0.015);
    pad.rotation.z = side * -0.26;
    pad.rotation.x = -0.1;
    pad.castShadow = true;
    pad.receiveShadow = true;
    targetGroup.add(pad);
  });

  // 2. Twin iconic glossy BLACK round clasp buttons on front chest shoulders (Images 5, 7, 8, 12, 14)
  [-0.148, 0.148].forEach(xPos => {
    const clasp = new THREE.Mesh(new THREE.CylinderGeometry(0.030, 0.032, 0.022, 22), claspMat);
    clasp.rotation.x = Math.PI / 2 - 0.34;
    clasp.position.set(xPos, 1.456, 0.095);
    clasp.castShadow = true;
    targetGroup.add(clasp);

    // Thin silver-grey rim ring around each clasp
    const claspRim = new THREE.Mesh(
      new THREE.TorusGeometry(0.031, 0.004, 8, 22),
      new THREE.MeshStandardMaterial({ color: '#52525b', metalness: 0.72, roughness: 0.32 })
    );
    claspRim.rotation.x = -0.34;
    claspRim.position.set(xPos, 1.456, 0.102);
    targetGroup.add(claspRim);
  });

  // 3. Flowing rightward wind-swept heavyweight cape sheet
  const capeGeo = new THREE.PlaneGeometry(width, length, segX, segY);
  const pos = capeGeo.attributes.position as THREE.BufferAttribute;
  const colors = new Float32Array(pos.count * 3);

  for (let i = 0; i < pos.count; i++) {
    const origX = pos.getX(i);
    const origY = pos.getY(i);
    const u = THREE.MathUtils.clamp(origX / width + 0.5, 0, 1); // 0 (-X, viewer RIGHT) -> 1 (+X, viewer LEFT)
    const v = THREE.MathUtils.clamp(origY / length + 0.5, 0, 1); // 0 bottom hem -> 1 top collar
    const hang = 1 - v; // 0 top collar -> 1 bottom hem

    // Narrow gathered across top shoulders, fans wide & sweeps RIGHT (-X) in the breeze!
    const topPinWidth = 0.56 + Math.pow(hang, 0.92) * 0.88;
    const windRightSweep = -0.52 * Math.pow(hang, 1.12); // Strong graceful rightward wind billow!
    const newX = origX * topPinWidth + windRightSweep;

    // Right hem tip lifts slightly higher as wind catches the cloth (exact Image 1 silhouette!)
    const rightTipLift = (1 - u) * 0.21 * Math.pow(hang, 1.05);
    const hemArc = Math.sin(u * Math.PI) * 0.035 * hang;
    const newY = origY + rightTipLift + hemArc;

    // Broad, smooth heavyweight cotton folds (4 soft pleats fanning diagonally with wind)
    const pleatPhase = u * Math.PI * 4.4 + hang * 1.15;
    const rawWave = Math.sin(pleatPhase);
    const softFold = Math.sign(rawWave) * Math.pow(Math.abs(rawWave), 0.92);
    const foldAmp = 0.015 + 0.048 * Math.pow(hang, 0.76);
    const pleatDepth = foldAmp * softFold;
    const subFold = 0.011 * hang * Math.cos(u * Math.PI * 8.8 - hang * 1.3);

    // Gentle backward curve away from calves + natural wind puff
    const backSweep = -0.055 * Math.pow(hang, 0.8) - 0.14 * Math.sin(hang * Math.PI * 0.78);
    // Keep top edge tucked smoothly behind shoulder yoke with zero sharp curl into deltoids
    const rawZ = backSweep + pleatDepth + subFold;
    const newZ = enforceSaitamaCapeClearance(newX, newY, rawZ);

    pos.setXYZ(i, newX, newY, newZ);

    // Soft cool slate-grey ambient occlusion in valleys, warm crisp off-white on ridges
    const foldAO = 0.81 + 0.19 * softFold;
    const depthShade = 0.89 + 0.11 * hang;
    const ao = THREE.MathUtils.clamp(foldAO * depthShade, 0.60, 1.0);
    const cool = (1 - ao) * 0.07;

    colors[i * 3] = Math.max(0.54, ao - cool);
    colors[i * 3 + 1] = Math.max(0.56, ao - cool * 0.4);
    colors[i * 3 + 2] = Math.max(0.60, ao);
  }

  capeGeo.setAttribute('color', new THREE.BufferAttribute(colors, 3));
  capeGeo.computeVertexNormals();
  capeGeo.computeBoundingBox();
  capeGeo.computeBoundingSphere();

  const vcMat = (capeMat as THREE.MeshPhysicalMaterial).clone();
  vcMat.vertexColors = true;
  vcMat.side = THREE.DoubleSide;
  vcMat.needsUpdate = true;

  const cape = new THREE.Mesh(capeGeo, vcMat);
  cape.position.set(0, 0.96, -0.145);
  cape.castShadow = true;
  cape.receiveShadow = true;

  targetGroup.userData.capeMesh = cape;
  targetGroup.userData.capeBasePos = new Float32Array(capeGeo.attributes.position.array as Float32Array);
  targetGroup.add(cape);
}

// ============================================================================
// 5. MAIN DEDICATED SAITAMA MODEL BUILDER (DOES NOT TOUCH OTHER HEROES!)
// ============================================================================

export function createSaitamaMeshV2(skin: OperatorSkin, _weapon?: WeaponData): THREE.Group {
  const group = new THREE.Group();
  group.name = 'Saitama_V2_Realistic';
  group.userData.isSaitamaV2 = true;
  group.userData.isRealisticBody = true;

  const pat = skin.camoPattern || 'saitama_classic';
  const terraMatch = /^saitama_terra([1-5])$/.exec(pat);
  const terraLevel = terraMatch ? parseInt(terraMatch[1], 10) : 0;

  const isSeriousSkin = pat === 'saitama_serious' || terraLevel > 0;
  const isOppai = pat === 'saitama_oppai';
  const isTracksuit = pat === 'saitama_tracksuit';

  const terraSuitColors: Record<number, string> = {
    1: '#d97706',
    2: '#ca8a04',
    3: '#581c87',
    4: '#881337',
    5: '#f8fafc',
  };
  const terraAuraColors: Record<number, string> = {
    1: '#f59e0b',
    2: '#38bdf8',
    3: '#a855f7',
    4: '#f43f5e',
    5: '#fde047',
  };

  // Suit fabric PBR (matte tactical mustard-yellow w/ bespoke compression wrinkle maps!)
  const suitMaps = getSaitamaSuitMaps();
  const suitColor =
    terraLevel > 0
      ? terraSuitColors[terraLevel]
      : isOppai
      ? '#dc2626'
      : isTracksuit
      ? '#0284c7'
      : isSeriousSkin
      ? '#bf941d'
      : '#c9a02a';

  const suitMat = new THREE.MeshPhysicalMaterial({
    color: suitColor,
    map: suitMaps.albedo,
    normalMap: suitMaps.normal,
    normalScale: new THREE.Vector2(1.15, 1.15),
    roughnessMap: suitMaps.roughness,
    roughness: terraLevel >= 3 ? 0.44 : 0.88,
    metalness: terraLevel >= 3 ? 0.30 : 0.03,
    sheen: terraLevel >= 3 ? 0.15 : 0.32,
    sheenRoughness: 0.78,
    sheenColor: new THREE.Color('#f7df8d'),
    envMapIntensity: terraLevel >= 3 ? 0.55 : 0.25,
  });

  const pantsMat = isOppai
    ? new THREE.MeshPhysicalMaterial({
        color: '#1e3a8a',
        map: suitMaps.albedo,
        normalMap: suitMaps.normal,
        normalScale: new THREE.Vector2(0.9, 0.9),
        roughness: 0.90,
        metalness: 0.02,
      })
    : suitMat;

  // Heavyweight off-white cotton cape material
  const capeMat = new THREE.MeshPhysicalMaterial({
    color: skin.capeColor || '#eeede7',
    normalMap: getCapeNormalMap(),
    normalScale: new THREE.Vector2(0.65, 0.65),
    roughness: terraLevel >= 4 ? 0.58 : 0.90,
    metalness: terraLevel >= 4 ? 0.20 : 0.01,
    sheen: 0.38,
    sheenRoughness: 0.82,
    sheenColor: new THREE.Color('#ffffff'),
    envMapIntensity: 0.26,
    side: THREE.DoubleSide,
  });

  // Confirmed Decision 1: Realistic dark oxblood leather gloves, boots & belt + oval gold buckle!
  const leatherAlbedo = getOxbloodLeatherAlbedoMap();
  const leatherNormal = getLeatherNormalMap();

  const gloveMat = new THREE.MeshPhysicalMaterial({
    color: terraLevel === 5 ? '#991b1b' : '#4a1414', // Rich dark oxblood leather
    map: leatherAlbedo,
    normalMap: leatherNormal,
    normalScale: new THREE.Vector2(0.85, 0.85),
    roughness: terraLevel >= 3 ? 0.28 : 0.42,
    metalness: terraLevel >= 3 ? 0.45 : 0.08,
    clearcoat: 0.32,
    clearcoatRoughness: 0.38,
    envMapIntensity: 0.52,
  });

  const bootMat = new THREE.MeshPhysicalMaterial({
    color: isOppai ? '#1e293b' : terraLevel === 5 ? '#b45309' : terraLevel === 4 ? '#1c1215' : '#3a1111',
    map: leatherAlbedo,
    normalMap: leatherNormal,
    normalScale: new THREE.Vector2(0.85, 0.85),
    roughness: terraLevel >= 3 ? 0.30 : 0.44,
    metalness: terraLevel >= 3 ? 0.42 : 0.08,
    clearcoat: 0.26,
    clearcoatRoughness: 0.42,
    envMapIntensity: 0.48,
  });

  const soleMat = new THREE.MeshStandardMaterial({
    color: '#110d0d',
    roughness: 0.86,
    metalness: 0.06,
  });

  const beltLeatherMat = new THREE.MeshPhysicalMaterial({
    color: terraLevel >= 4 ? '#0c0a0b' : '#24110e', // Deep dark oxblood-brown leather belt
    map: leatherAlbedo,
    normalMap: leatherNormal,
    normalScale: new THREE.Vector2(0.75, 0.75),
    roughness: 0.46,
    metalness: 0.10,
    clearcoat: 0.22,
    clearcoatRoughness: 0.44,
  });

  const goldBuckleMat = new THREE.MeshPhysicalMaterial({
    color: terraLevel === 5 ? '#fde047' : '#cfa034',
    metalness: 0.92,
    roughness: 0.22,
    anisotropy: 0.65,
    envMapIntensity: 0.95,
  });

  const blackClaspMat = new THREE.MeshPhysicalMaterial({
    color: '#121216',
    metalness: 0.35,
    roughness: 0.22,
    clearcoat: 0.85,
    clearcoatRoughness: 0.12,
  });

  const whiteCollarMat = new THREE.MeshPhysicalMaterial({
    color: '#f1f0ea',
    normalMap: getCapeNormalMap(),
    normalScale: new THREE.Vector2(0.4, 0.4),
    roughness: 0.86,
    metalness: 0.02,
    envMapIntensity: 0.28,
  });

  // Initial facial expression from skin (Serious/Terra start serious; Classic starts iconic idle OK)
  const initialExpression: SaitamaExpression = isSeriousSkin ? 'serious' : 'idle';
  const headTex = createSaitamaExpressionTexture(initialExpression, terraLevel);

  const skinMat = new THREE.MeshPhysicalMaterial({
    color: terraLevel >= 5 ? '#f3d8c2' : '#d8a383',
    normalMap: getSkinNormalMap(),
    normalScale: new THREE.Vector2(0.28, 0.28),
    roughness: 0.56,
    metalness: 0.0,
    sheen: 0.18,
    sheenRoughness: 0.7,
    sheenColor: new THREE.Color('#ffd8be'),
    envMapIntensity: 0.24,
  });

  const headMat = new THREE.MeshPhysicalMaterial({
    color: '#f6e8dc',
    map: headTex,
    normalMap: getSkinNormalMap(),
    normalScale: new THREE.Vector2(0.22, 0.22),
    roughness: 0.52,
    metalness: 0.0,
    sheen: 0.16,
    sheenRoughness: 0.68,
    sheenColor: new THREE.Color('#ffe0c8'),
    envMapIntensity: 0.28,
  });

  group.userData.saitamaHeadMat = headMat;
  group.userData.saitamaTerraLevel = terraLevel;
  group.userData.saitamaExpression = initialExpression;
  group.userData.saitamaIsSeriousSkin = isSeriousSkin;

  const sScale = 1.05 + terraLevel * 0.022;

  // ------------------------------------------------------------------
  // A. Muscular Torso + Waist Belt + Keepers + Oval Gold Buckle
  // ------------------------------------------------------------------
  const torso = new THREE.Mesh(getSaitamaTorsoGeo(), suitMat);
  torso.position.set(0, 1.18, 0);
  torso.scale.set(sScale, 1.0, sScale);
  torso.castShadow = true;
  torso.receiveShadow = true;
  group.add(torso);
  group.userData.torsoMesh = torso;

  if (!isOppai) {
    // Fabric waist bunching rims above and below belt so leather visibly cinches suit!
    [1.046, 0.972].forEach(y => {
      const pinch = new THREE.Mesh(
        new THREE.TorusGeometry(0.166 * sScale, 0.011, 8, 30),
        suitMat
      );
      pinch.rotation.x = Math.PI / 2;
      pinch.scale.set(1.0, 0.71, 1.0);
      pinch.position.set(0, y, -0.004);
      group.add(pinch);
    });

    const beltGroup = new THREE.Group();
    beltGroup.position.set(0, 1.008, 0);

    const strap = new THREE.Mesh(
      new THREE.CylinderGeometry(0.175 * sScale, 0.180 * sScale, 0.064, 32),
      beltLeatherMat
    );
    strap.scale.set(1.0, 1.0, 0.71);
    strap.castShadow = true;
    strap.receiveShadow = true;
    beltGroup.add(strap);

    // Sculpted rear & side belt loops / keepers (seen clearly in Image 1 back view!)
    [-0.145, -0.065, 0.065, 0.145, 0].forEach((kx, idx) => {
      const loop = new THREE.Mesh(
        new THREE.BoxGeometry(0.022, 0.072, 0.016),
        beltLeatherMat
      );
      if (idx === 4) {
        // Center rear keeper
        loop.position.set(0, 0, -0.128 * sScale);
      } else {
        const isFront = Math.abs(kx) < 0.1;
        loop.position.set(
          kx * sScale,
          0,
          (isFront ? 0.118 : 0.012) * sScale
        );
        loop.rotation.y = isFront ? (kx < 0 ? -0.35 : 0.35) : Math.PI / 2;
      }
      loop.castShadow = true;
      beltGroup.add(loop);
    });

    // Iconic bevelled OVAL GOLD BUCKLE (Images 5, 7, 10, 12, 14, 15)
    const buckleRim = new THREE.Mesh(
      new THREE.TorusGeometry(0.044, 0.009, 12, 28),
      goldBuckleMat
    );
    buckleRim.scale.set(0.84, 1.06, 0.9);
    buckleRim.position.set(0, 0, 0.132 * sScale);
    buckleRim.castShadow = true;
    beltGroup.add(buckleRim);

    const buckleDome = new THREE.Mesh(
      new THREE.SphereGeometry(0.041, 20, 14),
      goldBuckleMat
    );
    buckleDome.scale.set(0.82, 1.02, 0.30);
    buckleDome.position.set(0, 0, 0.131 * sScale);
    buckleDome.castShadow = true;
    beltGroup.add(buckleDome);

    group.add(beltGroup);
  }

  // ------------------------------------------------------------------
  // B. Articulated Muscular Legs + Tailored Oxblood Calf-High Boots
  // ------------------------------------------------------------------
  const buildLeg = (side: -1 | 1): THREE.Group => {
    const legPivot = new THREE.Group();
    legPivot.position.set(side * 0.104 * sScale, 0.90, 0);

    const thigh = new THREE.Mesh(getSaitamaThighGeo(), pantsMat);
    thigh.position.set(0, -0.22, 0);
    thigh.castShadow = true;
    thigh.receiveShadow = true;
    legPivot.add(thigh);

    const kneeCap = new THREE.Mesh(new THREE.SphereGeometry(0.062, 14, 12), pantsMat);
    kneeCap.position.set(0, -0.445, 0.009);
    kneeCap.scale.set(0.95, 1.0, 0.92);
    kneeCap.castShadow = true;
    legPivot.add(kneeCap);

    const calf = new THREE.Mesh(getSaitamaCalfGeo(), pantsMat);
    calf.position.set(0, -0.64, 0);
    calf.castShadow = true;
    calf.receiveShadow = true;
    legPivot.add(calf);

    const boot = createSaitamaBootGroup(bootMat, soleMat);
    boot.position.set(0, -0.90, 0);
    legPivot.add(boot);

    group.add(legPivot);
    return legPivot;
  };

  const rightLegGroup = buildLeg(-1);
  const leftLegGroup = buildLeg(1);
  group.userData.leftLegGroup = leftLegGroup;
  group.userData.rightLegGroup = rightLegGroup;

  // ------------------------------------------------------------------
  // C. Seamless Muscular Arms + Oxblood Leather Gauntlet Gloves
  // ------------------------------------------------------------------
  const buildArm = (side: -1 | 1): THREE.Group => {
    const armPivot = new THREE.Group();
    // Tucked snugly into trapezius/scapula slope — zero oversized floating ball!
    armPivot.position.set(side * 0.218 * sScale, 1.40, 0);

    const upperArm = new THREE.Mesh(getSaitamaUpperArmGeo(), suitMat);
    upperArm.position.set(side * 0.012, -0.145, 0.006);
    upperArm.castShadow = true;
    upperArm.receiveShadow = true;
    armPivot.add(upperArm);

    const elbowCap = new THREE.Mesh(new THREE.SphereGeometry(0.052, 14, 10), suitMat);
    elbowCap.position.set(side * 0.018, -0.31, 0.016);
    armPivot.add(elbowCap);

    const forearmPivot = new THREE.Group();
    forearmPivot.position.set(side * 0.018, -0.31, 0.016);
    forearmPivot.rotation.x = -0.18; // Relaxed heroic posture like Image 1
    forearmPivot.rotation.z = side * -0.04;

    const forearm = new THREE.Mesh(getSaitamaForearmGeo(), suitMat);
    forearm.position.set(0, -0.115, 0);
    forearm.castShadow = true;
    forearm.receiveShadow = true;
    forearmPivot.add(forearm);

    const glove = createSaitamaGloveGroup(gloveMat);
    glove.position.set(0, -0.22, 0);
    forearmPivot.add(glove);

    armPivot.add(forearmPivot);

    // Natural heroic idle angle (arms hang slightly clear of hips like Image 1!)
    armPivot.rotation.z = side * 0.115;
    armPivot.rotation.x = -0.02;

    group.add(armPivot);
    return armPivot;
  };

  const rightArmGroup = buildArm(-1);
  const leftArmGroup = buildArm(1);
  group.userData.leftArmGroup = leftArmGroup;
  group.userData.rightArmGroup = rightArmGroup;

  // ------------------------------------------------------------------
  // D. Anatomical Neck, Sculpted Bald Cranium, Ears & Soft Nose Bridge
  // ------------------------------------------------------------------
  const neck = new THREE.Mesh(getSaitamaNeckGeo(), skinMat);
  neck.position.set(0, 1.54, 0.002);
  neck.castShadow = true;
  neck.receiveShadow = true;
  group.add(neck);

  const headGroup = new THREE.Group();
  headGroup.position.set(0, 1.69, 0.01);
  group.add(headGroup);

  const head = new THREE.Mesh(getSaitamaHeadGeo(), headMat);
  head.rotation.y = -Math.PI / 2;
  head.castShadow = true;
  head.receiveShadow = true;
  headGroup.add(head);

  const innerEarMat = skinMat.clone();
  innerEarMat.color = innerEarMat.color.clone().multiplyScalar(0.68);

  [-1, 1].forEach(side => {
    const earGroup = new THREE.Group();
    earGroup.position.set(side * 0.138, -0.016, -0.012);
    earGroup.rotation.z = side * -0.14;
    earGroup.rotation.y = side * 0.22;

    const helix = new THREE.Mesh(new THREE.SphereGeometry(0.030, 14, 10), skinMat);
    helix.scale.set(0.36, 1.15, 0.72);
    helix.castShadow = true;
    earGroup.add(helix);

    const concha = new THREE.Mesh(new THREE.SphereGeometry(0.018, 10, 8), innerEarMat);
    concha.scale.set(0.30, 0.90, 0.56);
    concha.position.set(side * 0.004, -0.002, -0.003);
    earGroup.add(concha);

    headGroup.add(earGroup);
  });

  // Soft sculpted nose bridge (tucked flush into face!)
  const nose = new THREE.Mesh(new THREE.CapsuleGeometry(0.011, 0.032, 6, 8), skinMat);
  nose.position.set(0, -0.014, 0.137);
  nose.rotation.x = 0.28;
  nose.scale.set(0.85, 1.0, 0.72);
  headGroup.add(nose);

  // ------------------------------------------------------------------
  // E. Front White V-Collar, Silver Zipper Tab + Right-Swept White Cape
  // ------------------------------------------------------------------
  if (!isOppai) {
    // Clean white collar band circling base of neck
    const collarBand = new THREE.Mesh(
      new THREE.TorusGeometry(0.112, 0.020, 12, 28),
      terraLevel >= 2 ? goldBuckleMat : whiteCollarMat
    );
    collarBand.rotation.x = Math.PI / 2 + 0.08;
    collarBand.position.set(0, 1.482, 0.010);
    collarBand.castShadow = true;
    group.add(collarBand);

    // Front vertical white zipper placket tab + metallic silver zipper teeth & ring pull (Images 5, 7, 12, 14)
    const placket = new THREE.Mesh(
      new THREE.BoxGeometry(0.034, 0.185, 0.016),
      whiteCollarMat
    );
    placket.position.set(0, 1.385, 0.140 * sScale);
    placket.rotation.x = -0.14;
    group.add(placket);

    const zipMetalMat = new THREE.MeshStandardMaterial({
      color: terraLevel >= 3 ? '#facc15' : '#94a3b8',
      metalness: 0.88,
      roughness: 0.26,
    });
    const zipTrack = new THREE.Mesh(new THREE.BoxGeometry(0.008, 0.17, 0.018), zipMetalMat);
    zipTrack.position.set(0, 1.385, 0.145 * sScale);
    zipTrack.rotation.x = -0.14;
    group.add(zipTrack);

    const zipPull = new THREE.Mesh(new THREE.TorusGeometry(0.012, 0.0035, 8, 16), zipMetalMat);
    zipPull.position.set(0, 1.432, 0.156 * sScale);
    zipPull.rotation.x = -0.16;
    group.add(zipPull);

    buildSaitamaCape(group, capeMat, blackClaspMat, terraLevel);
  }

  // ------------------------------------------------------------------
  // F. Terra 1–5 Aura, Fist Glows, Solar Back Halo & Orbiting Orbs
  // ------------------------------------------------------------------
  if (terraLevel > 0) {
    const auraColor = terraAuraColors[terraLevel];

    const fistGlowGeo = new THREE.SphereGeometry(0.082 + terraLevel * 0.01, 12, 10);
    const fistGlowMat = new THREE.MeshBasicMaterial({
      color: auraColor,
      transparent: true,
      opacity: 0.40 + terraLevel * 0.06,
      blending: THREE.AdditiveBlending,
      depthWrite: false,
    });
    const leftFistGlow = new THREE.Mesh(fistGlowGeo, fistGlowMat);
    leftFistGlow.position.set(0.02, -0.58, 0.11);
    leftArmGroup.add(leftFistGlow);
    group.userData.leftFistGlow = leftFistGlow;

    const rightFistGlow = new THREE.Mesh(fistGlowGeo, fistGlowMat);
    rightFistGlow.position.set(-0.02, -0.58, 0.11);
    rightArmGroup.add(rightFistGlow);
    group.userData.rightFistGlow = rightFistGlow;

    if (terraLevel >= 2) {
      const haloRing = new THREE.Mesh(
        new THREE.TorusGeometry(0.32 + terraLevel * 0.04, 0.022, 8, 28),
        new THREE.MeshBasicMaterial({
          color: terraLevel === 5 ? '#ffffff' : auraColor,
          transparent: true,
          opacity: 0.85,
          blending: THREE.AdditiveBlending,
          depthWrite: false,
        })
      );
      haloRing.position.set(0, 1.48, -0.26);
      group.add(haloRing);
      group.userData.terraHalo = haloRing;
    }

    if (terraLevel >= 3) {
      const orbitGroup = new THREE.Group();
      orbitGroup.position.set(0, 1.15, 0);
      const orbCount = terraLevel === 5 ? 6 : terraLevel === 4 ? 4 : 3;
      const orbMat = new THREE.MeshBasicMaterial({
        color: terraLevel === 5 ? '#fef08a' : auraColor,
        transparent: true,
        opacity: 0.9,
        blending: THREE.AdditiveBlending,
        depthWrite: false,
      });
      for (let i = 0; i < orbCount; i++) {
        const ang = (i / orbCount) * Math.PI * 2;
        const orb = new THREE.Mesh(
          new THREE.SphereGeometry(terraLevel === 5 ? 0.085 : 0.065, 10, 10),
          orbMat
        );
        const orbitRad = 0.65 + (terraLevel - 3) * 0.08;
        orb.position.set(Math.cos(ang) * orbitRad, Math.sin(ang * 2) * 0.16, Math.sin(ang) * orbitRad);
        orbitGroup.add(orb);
      }
      group.add(orbitGroup);
      group.userData.terraOrbitGroup = orbitGroup;
    }
  }

  return group;
}
