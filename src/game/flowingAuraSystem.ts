import * as THREE from 'three';

export interface FlowingAuraPalette {
  core: string;
  mid: string;
  outer: string;
  spark: string;
  darkCore?: boolean;
}

interface AuraBolt {
  line: THREE.Line;
  positions: Float32Array;
  baseAngle: number;
  baseRadius: number;
  heightOffset: number;
  phase: number;
}

interface AuraRibbon {
  mesh: THREE.Mesh;
  baseAngle: number;
  speed: number;
  radius: number;
  height: number;
}

interface AirStreak {
  mesh: THREE.Mesh;
  angle: number;
  radius: number;
  speed: number;
  baseY: number;
  phase: number;
  baseScaleY: number;
}

export interface FlowingAuraInstance {
  group: THREE.Group;
  elapsed: number;
  duration: number;
  plumeOuter: THREE.Mesh;
  plumeMid: THREE.Mesh;
  plumeCore: THREE.Mesh;
  plumeOuterMat: THREE.MeshBasicMaterial;
  plumeMidMat: THREE.MeshBasicMaterial;
  plumeCoreMat: THREE.MeshBasicMaterial;
  ribbons: AuraRibbon[];
  ribbonTex: THREE.CanvasTexture;
  streaks: AirStreak[];
  streakMat: THREE.MeshBasicMaterial;
  bolts: AuraBolt[];
  boltMat: THREE.LineBasicMaterial;
  groundGlow: THREE.Mesh;
  groundGlowMat: THREE.MeshBasicMaterial;
  palette: FlowingAuraPalette;
  disposed: boolean;
}

const auraTexCache = new Map<string, THREE.CanvasTexture>();

function getAnimeFlameTexture(variant: 'outer' | 'mid' | 'core'): THREE.CanvasTexture {
  const key = `aura_flame_${variant}`;
  if (auraTexCache.has(key)) return auraTexCache.get(key)!;

  const w = 256;
  const h = 512;
  const canvas = document.createElement('canvas');
  canvas.width = w;
  canvas.height = h;
  const ctx = canvas.getContext('2d')!;

  ctx.clearRect(0, 0, w, h);

  // Layer sculpted upward-licking anime flame tongues that tile seamlessly horizontally
  const tongues = variant === 'outer' ? 14 : variant === 'mid' ? 10 : 7;
  for (let i = 0; i < tongues; i++) {
    const u = (i + 0.5) / tongues;
    const cx = u * w;
    const tw = (w / tongues) * (variant === 'outer' ? 1.55 : variant === 'mid' ? 1.35 : 1.15);
    const th = h * (0.62 + ((i * 37) % 10) * 0.036);

    const drawTongue = (offsetX: number) => {
      const grad = ctx.createLinearGradient(cx + offsetX, h, cx + offsetX, h - th);
      grad.addColorStop(0, variant === 'core' ? 'rgba(255,255,255,0.95)' : 'rgba(255,255,255,0.78)');
      grad.addColorStop(0.35, 'rgba(255,255,255,0.68)');
      grad.addColorStop(0.72, 'rgba(255,255,255,0.28)');
      grad.addColorStop(1, 'rgba(255,255,255,0)');
      ctx.fillStyle = grad;

      const sway = Math.sin(i * 2.1) * 18;
      ctx.beginPath();
      ctx.moveTo(cx + offsetX - tw * 0.52, h);
      ctx.quadraticCurveTo(cx + offsetX - tw * 0.35 + sway * 0.4, h - th * 0.45, cx + offsetX + sway, h - th);
      ctx.quadraticCurveTo(cx + offsetX + tw * 0.35 + sway * 0.4, h - th * 0.45, cx + offsetX + tw * 0.52, h);
      ctx.closePath();
      ctx.fill();
    };

    drawTongue(0);
    if (i === 0) drawTongue(w);
    if (i === tongues - 1) drawTongue(-w);
  }

  // Soft vertical base fade so flames don't look cut with a ruler
  ctx.globalCompositeOperation = 'destination-in';
  const mask = ctx.createLinearGradient(0, h, 0, 0);
  mask.addColorStop(0, 'rgba(255,255,255,0.0)');
  mask.addColorStop(0.08, 'rgba(255,255,255,0.95)');
  mask.addColorStop(0.68, 'rgba(255,255,255,0.85)');
  mask.addColorStop(1, 'rgba(255,255,255,0.0)');
  ctx.fillStyle = mask;
  ctx.fillRect(0, 0, w, h);
  ctx.globalCompositeOperation = 'source-over';

  const tex = new THREE.CanvasTexture(canvas);
  tex.wrapS = THREE.RepeatWrapping;
  tex.wrapT = THREE.RepeatWrapping;
  auraTexCache.set(key, tex);
  return tex;
}

function getWindRibbonTexture(): THREE.CanvasTexture {
  const key = 'aura_wind_ribbon_v1';
  if (auraTexCache.has(key)) return auraTexCache.get(key)!;

  const w = 256;
  const h = 64;
  const canvas = document.createElement('canvas');
  canvas.width = w;
  canvas.height = h;
  const ctx = canvas.getContext('2d')!;

  const g = ctx.createLinearGradient(0, 0, w, 0);
  g.addColorStop(0, 'rgba(255,255,255,0)');
  g.addColorStop(0.2, 'rgba(255,255,255,0.72)');
  g.addColorStop(0.5, 'rgba(255,255,255,1.0)');
  g.addColorStop(0.82, 'rgba(255,255,255,0.65)');
  g.addColorStop(1, 'rgba(255,255,255,0)');
  ctx.fillStyle = g;
  ctx.fillRect(0, 0, w, h);

  ctx.globalCompositeOperation = 'destination-in';
  const v = ctx.createLinearGradient(0, 0, 0, h);
  v.addColorStop(0, 'rgba(255,255,255,0)');
  v.addColorStop(0.5, 'rgba(255,255,255,1)');
  v.addColorStop(1, 'rgba(255,255,255,0)');
  ctx.fillStyle = v;
  ctx.fillRect(0, 0, w, h);
  ctx.globalCompositeOperation = 'source-over';

  const tex = new THREE.CanvasTexture(canvas);
  tex.wrapS = THREE.RepeatWrapping;
  tex.wrapT = THREE.ClampToEdgeWrapping;
  auraTexCache.set(key, tex);
  return tex;
}

function getGroundRingTexture(): THREE.CanvasTexture {
  const key = 'aura_ground_glow_v1';
  if (auraTexCache.has(key)) return auraTexCache.get(key)!;

  const size = 256;
  const canvas = document.createElement('canvas');
  canvas.width = size;
  canvas.height = size;
  const ctx = canvas.getContext('2d')!;

  const g = ctx.createRadialGradient(size / 2, size / 2, 10, size / 2, size / 2, size / 2);
  g.addColorStop(0, 'rgba(255,255,255,0.55)');
  g.addColorStop(0.42, 'rgba(255,255,255,0.42)');
  g.addColorStop(0.7, 'rgba(255,255,255,0.16)');
  g.addColorStop(1, 'rgba(255,255,255,0)');
  ctx.fillStyle = g;
  ctx.fillRect(0, 0, size, size);

  const tex = new THREE.CanvasTexture(canvas);
  auraTexCache.set(key, tex);
  return tex;
}

/**
 * Resolves a rich multi-stop anime aura palette matching the character & skin form.
 */
export function resolveAuraPalette(camoPattern: string, fallbackAuraHex?: string): FlowingAuraPalette {
  const pat = (camoPattern || '').toLowerCase();

  if (pat.includes('blackflash')) {
    return { core: '#190205', mid: '#dc2626', outer: '#ff1e3a', spark: '#ffe4e6', darkCore: true };
  }
  if (pat.includes('sukuna')) {
    return { core: '#450a0a', mid: '#ef4444', outer: '#dc2626', spark: '#fca5a5', darkCore: true };
  }
  if (pat.includes('itadori_uniform')) {
    return { core: '#e0f2fe', mid: '#38bdf8', outer: '#0284c7', spark: '#bae6fd' };
  }
  if (pat.includes('goku_mui') || pat.includes('goku_ui')) {
    return { core: '#ffffff', mid: '#e2e8f0', outer: '#93c5fd', spark: '#f8fafc' };
  }
  if (pat.includes('goku_ssb')) {
    return { core: '#e0f2fe', mid: '#06b6d4', outer: '#2563eb', spark: '#67e8f9' };
  }
  if (pat.includes('goku_ssg')) {
    return { core: '#fef08a', mid: '#f97316', outer: '#ef4444', spark: '#fde047' };
  }
  if (pat.includes('goku_ssj')) {
    return { core: '#fefce8', mid: '#facc15', outer: '#f59e0b', spark: '#fef08a' };
  }
  if (pat.includes('saitama_terra5')) {
    return { core: '#ffffff', mid: '#fef9c3', outer: '#38bdf8', spark: '#ffffff' };
  }
  if (pat.includes('saitama_terra4')) {
    return { core: '#fffbeb', mid: '#a855f7', outer: '#ec4899', spark: '#f5d0fe' };
  }
  if (pat.includes('saitama_terra3')) {
    return { core: '#fef9c3', mid: '#f97316', outer: '#ef4444', spark: '#fde68a' };
  }
  if (pat.includes('saitama')) {
    return { core: '#fffbeb', mid: '#facc15', outer: '#ea580c', spark: '#fef08a' };
  }
  if (pat.includes('gojo_shinjuku')) {
    return { core: '#f3e8ff', mid: '#a855f7', outer: '#6d28d9', spark: '#e879f9' };
  }
  if (pat.includes('gojo')) {
    return { core: '#e0f2fe', mid: '#38bdf8', outer: '#0369a1', spark: '#bae6fd' };
  }
  if (pat.includes('garou_cosmic')) {
    return { core: '#f5d0fe', mid: '#6366f1', outer: '#0f172a', spark: '#c084fc' };
  }

  const base = fallbackAuraHex || '#facc15';
  const baseCol = new THREE.Color(base);
  const brightCol = baseCol.clone().lerp(new THREE.Color('#ffffff'), 0.65);
  return {
    core: `#${brightCol.getHexString()}`,
    mid: `#${baseCol.getHexString()}`,
    outer: `#${baseCol.clone().multiplyScalar(0.85).getHexString()}`,
    spark: `#${brightCol.getHexString()}`,
  };
}

function buildFlameShell(topR: number, bottomR: number, height: number, wobbleAmp: number): THREE.BufferGeometry {
  const geo = new THREE.CylinderGeometry(topR, bottomR, height, 24, 10, true);
  geo.translate(0, height * 0.5, 0);
  const pos = geo.attributes.position as THREE.BufferAttribute;
  for (let i = 0; i < pos.count; i++) {
    const x = pos.getX(i);
    const y = pos.getY(i);
    const z = pos.getZ(i);
    const t = y / height;
    const ang = Math.atan2(z, x);
    // Taper gently inward near head, flare smoothly at hips
    const silhouette = 1 + Math.sin(t * Math.PI) * 0.16 - t * t * 0.28;
    const ripple = Math.sin(ang * 6 + t * 5.2) * wobbleAmp * (0.4 + 0.6 * t);
    const r = Math.hypot(x, z) * silhouette + ripple;
    pos.setX(i, Math.cos(ang) * r);
    pos.setZ(i, Math.sin(ang) * r);
  }
  geo.computeVertexNormals();
  return geo;
}

function buildSpiralRibbonGeo(radius: number, height: number, turns: number, width: number): THREE.BufferGeometry {
  const pts: THREE.Vector3[] = [];
  const steps = 28;
  for (let i = 0; i <= steps; i++) {
    const t = i / steps;
    const ang = t * Math.PI * 2 * turns;
    const r = radius * (1.08 - t * 0.24) + Math.sin(t * Math.PI * 3) * 0.08;
    pts.push(new THREE.Vector3(Math.cos(ang) * r, t * height, Math.sin(ang) * r));
  }
  const curve = new THREE.CatmullRomCurve3(pts);
  const geo = new THREE.TubeGeometry(curve, 32, width, 4, false);
  // Flatten into a sleek wind ribbon blade
  const pos = geo.attributes.position as THREE.BufferAttribute;
  for (let i = 0; i < pos.count; i++) {
    const y = pos.getY(i);
    const t = THREE.MathUtils.clamp(y / height, 0, 1);
    const taper = Math.sin(t * Math.PI);
    const p = curve.getPoint(t);
    pos.setX(i, p.x + (pos.getX(i) - p.x) * (0.4 + 0.85 * taper));
    pos.setZ(i, p.z + (pos.getZ(i) - p.z) * (0.4 + 0.85 * taper));
    pos.setY(i, p.y + (pos.getY(i) - p.y) * 2.2);
  }
  geo.computeVertexNormals();
  return geo;
}

/**
 * Spawns a blended 5-second flowing anime power-up aura mixing:
 * 1. Sleek semi-transparent flowing air streaks
 * 2. Rising swirling wind ribbons
 * 3. Dense flaming anime energy plumes wrapping the body
 * 4. Intensifying jagged lightning sparks
 */
export function createFlowingAura(palette: FlowingAuraPalette, duration = 5.0): FlowingAuraInstance {
  const group = new THREE.Group();
  group.name = 'FlowingPowerUpAura5s';

  const outerTex = getAnimeFlameTexture('outer').clone();
  outerTex.needsUpdate = true;
  const midTex = getAnimeFlameTexture('mid').clone();
  midTex.needsUpdate = true;
  const coreTex = getAnimeFlameTexture('core').clone();
  coreTex.needsUpdate = true;

  // Dense Flaming Anime Energy Plumes wrapping the body (3 nested layered shells)
  const plumeOuterMat = new THREE.MeshBasicMaterial({
    color: palette.outer,
    map: outerTex,
    transparent: true,
    opacity: 0,
    side: THREE.DoubleSide,
    blending: THREE.AdditiveBlending,
    depthWrite: false,
  });
  const plumeOuter = new THREE.Mesh(buildFlameShell(0.56, 0.96, 2.38, 0.085), plumeOuterMat);
  plumeOuter.position.y = 0.02;
  group.add(plumeOuter);

  const plumeMidMat = new THREE.MeshBasicMaterial({
    color: palette.mid,
    map: midTex,
    transparent: true,
    opacity: 0,
    side: THREE.DoubleSide,
    blending: THREE.AdditiveBlending,
    depthWrite: false,
  });
  const plumeMid = new THREE.Mesh(buildFlameShell(0.45, 0.78, 2.15, 0.068), plumeMidMat);
  plumeMid.position.y = 0.04;
  group.add(plumeMid);

  const plumeCoreMat = new THREE.MeshBasicMaterial({
    color: palette.core,
    map: coreTex,
    transparent: true,
    opacity: 0,
    side: THREE.DoubleSide,
    blending: palette.darkCore ? THREE.NormalBlending : THREE.AdditiveBlending,
    depthWrite: false,
  });
  const plumeCore = new THREE.Mesh(buildFlameShell(0.36, 0.58, 1.88, 0.052), plumeCoreMat);
  plumeCore.position.y = 0.06;
  group.add(plumeCore);

  // Rising Swirling Wind Ribbons (5 counter-rotating helical ribbons)
  const ribbonTex = getWindRibbonTexture().clone();
  ribbonTex.needsUpdate = true;
  const ribbons: AuraRibbon[] = [];
  for (let i = 0; i < 5; i++) {
    const rMat = new THREE.MeshBasicMaterial({
      color: i % 2 === 0 ? palette.mid : palette.spark,
      map: ribbonTex,
      transparent: true,
      opacity: 0,
      side: THREE.DoubleSide,
      blending: THREE.AdditiveBlending,
      depthWrite: false,
    });
    const radius = 0.62 + (i % 3) * 0.22;
    const height = 2.0 + (i % 2) * 0.55;
    const mesh = new THREE.Mesh(
      buildSpiralRibbonGeo(radius, height, 1.35 + (i % 2) * 0.35, 0.028 + (i % 2) * 0.012),
      rMat
    );
    mesh.position.y = 0.05;
    mesh.rotation.y = (i / 5) * Math.PI * 2;
    group.add(mesh);
    ribbons.push({
      mesh,
      baseAngle: (i / 5) * Math.PI * 2,
      speed: (i % 2 === 0 ? 1 : -1) * (2.6 + i * 0.32),
      radius,
      height,
    });
  }

  // Sleek Semi-Transparent Flowing Air Streaks (14 rising curved pressure blades)
  const streakMat = new THREE.MeshBasicMaterial({
    color: palette.spark,
    transparent: true,
    opacity: 0,
    side: THREE.DoubleSide,
    blending: THREE.AdditiveBlending,
    depthWrite: false,
  });
  const streakGeo = new THREE.PlaneGeometry(0.055, 0.92, 1, 6);
  const sPos = streakGeo.attributes.position as THREE.BufferAttribute;
  for (let i = 0; i < sPos.count; i++) {
    const y = sPos.getY(i);
    const t = (y + 0.46) / 0.92;
    sPos.setX(i, sPos.getX(i) * Math.sin(t * Math.PI));
    sPos.setZ(i, Math.sin(t * Math.PI) * 0.08);
  }
  streakGeo.computeVertexNormals();

  const streaks: AirStreak[] = [];
  for (let i = 0; i < 14; i++) {
    const mesh = new THREE.Mesh(streakGeo, streakMat);
    const angle = (i / 14) * Math.PI * 2 + Math.random() * 0.25;
    const radius = 0.52 + Math.random() * 0.68;
    const baseScaleY = 0.65 + Math.random() * 0.95;
    mesh.scale.set(1, baseScaleY, 1);
    mesh.position.set(Math.cos(angle) * radius, Math.random() * 1.6, Math.sin(angle) * radius);
    mesh.lookAt(0, mesh.position.y, 0);
    group.add(mesh);
    streaks.push({
      mesh,
      angle,
      radius,
      speed: 2.2 + Math.random() * 1.9,
      baseY: Math.random() * 0.4,
      phase: Math.random() * Math.PI * 2,
      baseScaleY,
    });
  }

  // Jagged Dynamic Lightning Sparks (8 crackling 3D arcs intensifying through the flow)
  const boltMat = new THREE.LineBasicMaterial({
    color: palette.spark,
    transparent: true,
    opacity: 0,
    blending: THREE.AdditiveBlending,
    depthWrite: false,
  });
  const bolts: AuraBolt[] = [];
  const segCount = 9;
  for (let i = 0; i < 8; i++) {
    const positions = new Float32Array(segCount * 3);
    const geo = new THREE.BufferGeometry();
    geo.setAttribute('position', new THREE.BufferAttribute(positions, 3));
    const line = new THREE.Line(geo, boltMat);
    group.add(line);
    bolts.push({
      line,
      positions,
      baseAngle: (i / 8) * Math.PI * 2,
      baseRadius: 0.48 + (i % 3) * 0.16,
      heightOffset: 0.25 + (i % 4) * 0.35,
      phase: Math.random() * 10,
    });
  }

  // Soft swirling ground energy pressure bloom
  const groundGlowMat = new THREE.MeshBasicMaterial({
    color: palette.outer,
    map: getGroundRingTexture(),
    transparent: true,
    opacity: 0,
    blending: THREE.AdditiveBlending,
    depthWrite: false,
  });
  const groundGlow = new THREE.Mesh(new THREE.PlaneGeometry(2.65, 2.65), groundGlowMat);
  groundGlow.rotation.x = -Math.PI / 2;
  groundGlow.position.y = 0.035;
  group.add(groundGlow);

  return {
    group,
    elapsed: 0,
    duration,
    plumeOuter,
    plumeMid,
    plumeCore,
    plumeOuterMat,
    plumeMidMat,
    plumeCoreMat,
    ribbons,
    ribbonTex,
    streaks,
    streakMat,
    bolts,
    boltMat,
    groundGlow,
    groundGlowMat,
    palette,
    disposed: false,
  };
}

/**
 * Advances the blended flowing aura smoothly across its 5-second lifecycle.
 * Returns true once finished & disposed so caller can remove the reference.
 */
export function updateFlowingAura(aura: FlowingAuraInstance, delta: number): boolean {
  if (aura.disposed) return true;
  aura.elapsed += delta;

  const t = aura.elapsed;
  const dur = aura.duration;
  const norm = Math.min(1, t / dur);

  // Smooth organic envelope: swift surge in (0..0.55s), rich breathing flow (0.55..3.6s), graceful fade out (3.6..5.0s)
  const fadeIn = THREE.MathUtils.smoothstep(t, 0, 0.52);
  const fadeOut = 1 - THREE.MathUtils.smoothstep(t, dur - 1.35, dur);
  const env = fadeIn * fadeOut;

  // Slightly staggered "going with the flow" harmonic weights so elements weave organically
  const plumeWave = env * (0.85 + Math.sin(t * 7.2) * 0.14);
  const ribbonWave = env * (0.8 + Math.sin(t * 4.4 + 0.9) * 0.18);
  const streakWave = env * (0.78 + Math.cos(t * 5.6 + 1.6) * 0.2);
  // Lightning sparks build up across the middle-to-late surge before dissolving
  const sparkRamp = THREE.MathUtils.smoothstep(norm, 0.04, 0.58);
  const sparkWave = env * (0.45 + 0.55 * sparkRamp);

  // Scroll anime flame plume maps continuously upward
  if (aura.plumeOuterMat.map) {
    aura.plumeOuterMat.map.offset.y -= delta * 1.35;
    aura.plumeOuterMat.map.offset.x += delta * 0.22;
  }
  if (aura.plumeMidMat.map) {
    aura.plumeMidMat.map.offset.y -= delta * 1.85;
    aura.plumeMidMat.map.offset.x -= delta * 0.31;
  }
  if (aura.plumeCoreMat.map) {
    aura.plumeCoreMat.map.offset.y -= delta * 2.25;
  }

  aura.plumeOuter.rotation.y += delta * 1.15;
  aura.plumeMid.rotation.y -= delta * 1.55;
  aura.plumeCore.rotation.y += delta * 0.85;

  const stretch = 0.94 + Math.sin(t * 8.4) * 0.07 + (1 - fadeOut) * 0.28;
  aura.plumeOuter.scale.set(0.95 + env * 0.14, stretch, 0.95 + env * 0.14);
  aura.plumeMid.scale.set(0.96 + env * 0.1, stretch * 1.03, 0.96 + env * 0.1);
  aura.plumeCore.scale.set(0.94 + env * 0.08, stretch * 0.98, 0.94 + env * 0.08);

  aura.plumeOuterMat.opacity = 0.52 * plumeWave;
  aura.plumeMidMat.opacity = 0.44 * plumeWave;
  aura.plumeCoreMat.opacity = (aura.palette.darkCore ? 0.52 : 0.36) * plumeWave;

  // Update swirling rising wind ribbons
  aura.ribbons.forEach((rb, idx) => {
    rb.mesh.rotation.y = rb.baseAngle + t * rb.speed;
    rb.mesh.position.y = 0.02 + Math.sin(t * 3.1 + idx) * 0.14 + (1 - fadeOut) * 0.45;
    const mat = rb.mesh.material as THREE.MeshBasicMaterial;
    if (mat.map) mat.map.offset.x -= delta * 1.4;
    mat.opacity = (0.36 + (idx % 2) * 0.16) * ribbonWave;
  });

  // Update sleek flowing air streaks sweeping upward past the body
  aura.streakMat.opacity = 0.52 * streakWave;
  aura.streaks.forEach(s => {
    const cycle = (t * s.speed + s.phase) % 2.4;
    const y = s.baseY + cycle * 1.15;
    const ang = s.angle + t * 1.3;
    const r = s.radius * (1.06 - (cycle / 2.4) * 0.32);
    s.mesh.position.set(Math.cos(ang) * r, y, Math.sin(ang) * r);
    s.mesh.scale.set(1, s.baseScaleY * (0.7 + Math.sin((cycle / 2.4) * Math.PI) * 0.55), 1);
    s.mesh.lookAt(0, y, 0);
  });

  // Update dynamic crackling lightning sparks (re-jitter cleanly with zero allocations)
  const flicker = 0.55 + 0.45 * Math.sin(t * 38.0);
  aura.boltMat.opacity = 0.92 * sparkWave * flicker;
  const shouldJitter = Math.floor(t * 22) !== Math.floor((t - delta) * 22);
  aura.bolts.forEach(b => {
    if (shouldJitter || t < 0.08) {
      const angBase = b.baseAngle + t * 1.9 + (Math.random() - 0.5) * 0.85;
      const segs = b.positions.length / 3;
      for (let i = 0; i < segs; i++) {
        const f = i / (segs - 1);
        const ang = angBase + (Math.random() - 0.5) * 0.48;
        const rad = b.baseRadius * (0.85 + Math.random() * 0.65);
        const yy = b.heightOffset + f * (0.95 + sparkRamp * 0.45) + (Math.random() - 0.5) * 0.14;
        b.positions[i * 3] = Math.cos(ang) * rad;
        b.positions[i * 3 + 1] = yy;
        b.positions[i * 3 + 2] = Math.sin(ang) * rad;
      }
      (b.line.geometry.attributes.position as THREE.BufferAttribute).needsUpdate = true;
    }
  });

  // Ground pressure glow pulse
  aura.groundGlow.rotation.z += delta * 1.8;
  const gScale = 0.86 + env * 0.28 + Math.sin(t * 6.5) * 0.06;
  aura.groundGlow.scale.set(gScale, gScale, 1);
  aura.groundGlowMat.opacity = 0.46 * env;

  if (aura.elapsed >= aura.duration) {
    disposeFlowingAura(aura);
    return true;
  }
  return false;
}

export function disposeFlowingAura(aura: FlowingAuraInstance) {
  if (aura.disposed) return;
  aura.disposed = true;
  aura.group.parent?.remove(aura.group);

  aura.plumeOuter.geometry.dispose();
  aura.plumeMid.geometry.dispose();
  aura.plumeCore.geometry.dispose();
  aura.plumeOuterMat.map?.dispose();
  aura.plumeMidMat.map?.dispose();
  aura.plumeCoreMat.map?.dispose();
  aura.plumeOuterMat.dispose();
  aura.plumeMidMat.dispose();
  aura.plumeCoreMat.dispose();

  aura.ribbons.forEach(r => {
    r.mesh.geometry.dispose();
    const m = r.mesh.material as THREE.MeshBasicMaterial;
    m.map?.dispose();
    m.dispose();
  });
  aura.ribbonTex.dispose();

  if (aura.streaks.length > 0) {
    aura.streaks[0].mesh.geometry.dispose();
  }
  aura.streakMat.dispose();

  aura.bolts.forEach(b => b.line.geometry.dispose());
  aura.boltMat.dispose();

  aura.groundGlow.geometry.dispose();
  aura.groundGlowMat.dispose();
}
