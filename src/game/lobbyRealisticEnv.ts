import * as THREE from 'three';
import { MusicBeatSnapshot } from '../audio/soundEngine';
import { getConcreteSlabMaps, getConcreteWallMaps, getRockNormalMap } from './threeModels';

function seededRand(seed: number) {
  let a = seed >>> 0;
  return () => {
    a |= 0;
    a = (a + 0x6d2b79f5) | 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

export interface RealisticLobbyEnvHandle {
  group: THREE.Group;
  update: (delta: number, elapsed: number, beat: MusicBeatSnapshot, accentHex: string) => void;
  dispose: () => void;
}

/**
 * Creates a soft radial glow / mist particle sprite texture (avoids blocky square PointSprites).
 */
function createSoftParticleTexture(size = 128): THREE.CanvasTexture {
  const canvas = document.createElement('canvas');
  canvas.width = size;
  canvas.height = size;
  const ctx = canvas.getContext('2d')!;
  const half = size / 2;
  const grad = ctx.createRadialGradient(half, half, 0, half, half, half);
  grad.addColorStop(0.0, 'rgba(255,255,255,1.0)');
  grad.addColorStop(0.28, 'rgba(255,255,255,0.68)');
  grad.addColorStop(0.62, 'rgba(255,255,255,0.16)');
  grad.addColorStop(1.0, 'rgba(255,255,255,0.0)');
  ctx.fillStyle = grad;
  ctx.fillRect(0, 0, size, size);
  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  return tex;
}

/**
 * Creates a soft contact-shadow oval texture to anchor the hero onto the concrete pad.
 */
function createContactShadowTexture(size = 256): THREE.CanvasTexture {
  const canvas = document.createElement('canvas');
  canvas.width = size;
  canvas.height = size;
  const ctx = canvas.getContext('2d')!;
  const half = size / 2;
  const grad = ctx.createRadialGradient(half, half, size * 0.04, half, half, half);
  grad.addColorStop(0.0, 'rgba(0,0,0,0.78)');
  grad.addColorStop(0.45, 'rgba(0,0,0,0.42)');
  grad.addColorStop(0.78, 'rgba(0,0,0,0.10)');
  grad.addColorStop(1.0, 'rgba(0,0,0,0.0)');
  ctx.fillStyle = grad;
  ctx.fillRect(0, 0, size, size);
  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  return tex;
}

/**
 * Creates a procedural atmospheric dusk/night storm sky dome texture with wispy clouds and starfield.
 */
function createNightSkyTexture(anisotropy: number): THREE.CanvasTexture {
  const w = 1024;
  const h = 512;
  const canvas = document.createElement('canvas');
  canvas.width = w;
  canvas.height = h;
  const ctx = canvas.getContext('2d')!;
  const rand = seededRand(4021);

  // Sky vertical gradient: deep space zenith -> nocturnal slate -> distant urban amber-copper horizon
  const skyGrad = ctx.createLinearGradient(0, 0, 0, h);
  skyGrad.addColorStop(0.0, '#03060d');
  skyGrad.addColorStop(0.28, '#09111f');
  skyGrad.addColorStop(0.50, '#132036');
  skyGrad.addColorStop(0.64, '#212b3f');
  skyGrad.addColorStop(0.75, '#3b2926');
  skyGrad.addColorStop(0.84, '#1c181d');
  skyGrad.addColorStop(1.0, '#080b10');
  ctx.fillStyle = skyGrad;
  ctx.fillRect(0, 0, w, h);

  // Distant warm urban glow behind skyline
  const cityGlow = ctx.createRadialGradient(w * 0.5, h * 0.72, 10, w * 0.5, h * 0.72, w * 0.42);
  cityGlow.addColorStop(0.0, 'rgba(245, 130, 55, 0.24)');
  cityGlow.addColorStop(0.55, 'rgba(180, 75, 45, 0.11)');
  cityGlow.addColorStop(1.0, 'rgba(0, 0, 0, 0.0)');
  ctx.fillStyle = cityGlow;
  ctx.fillRect(0, h * 0.4, w, h * 0.5);

  // Subtle high-altitude stars
  for (let i = 0; i < 360; i++) {
    const x = rand() * w;
    const y = rand() * h * 0.48;
    const a = (0.18 + rand() * 0.65) * (1 - y / (h * 0.5));
    const r = rand() > 0.88 ? 1.5 : 0.9;
    ctx.fillStyle = rand() > 0.2 ? `rgba(226, 238, 255, ${a})` : `rgba(255, 224, 185, ${a})`;
    ctx.beginPath();
    ctx.arc(x, y, r, 0, Math.PI * 2);
    ctx.fill();
  }

  // Layered realistic storm cloud bands
  for (let i = 0; i < 95; i++) {
    const cx = rand() * w;
    const cy = h * (0.26 + rand() * 0.44);
    const rx = 50 + rand() * 140;
    const ry = 8 + rand() * 24;
    const warmRim = cy > h * 0.54;
    const g = ctx.createRadialGradient(cx, cy, 2, cx, cy, rx);
    g.addColorStop(0.0, warmRim ? 'rgba(54, 42, 48, 0.34)' : 'rgba(24, 38, 62, 0.38)');
    g.addColorStop(0.65, warmRim ? 'rgba(34, 29, 36, 0.18)' : 'rgba(14, 22, 38, 0.18)');
    g.addColorStop(1.0, 'rgba(0, 0, 0, 0.0)');
    ctx.save();
    ctx.translate(cx, cy);
    ctx.scale(1, ry / rx);
    ctx.fillStyle = g;
    ctx.beginPath();
    ctx.arc(0, 0, rx, 0, Math.PI * 2);
    ctx.fill();
    ctx.restore();
  }

  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.anisotropy = anisotropy;
  return tex;
}

/**
 * Creates a realistic textured full moon CanvasTexture with craters and maria shading.
 */
function createMoonTexture(size = 256): THREE.CanvasTexture {
  const canvas = document.createElement('canvas');
  canvas.width = size;
  canvas.height = size;
  const ctx = canvas.getContext('2d')!;
  const rand = seededRand(8812);
  const half = size / 2;

  ctx.clearRect(0, 0, size, size);
  ctx.save();
  ctx.beginPath();
  ctx.arc(half, half, half * 0.94, 0, Math.PI * 2);
  ctx.clip();

  const base = ctx.createRadialGradient(half * 0.78, half * 0.75, size * 0.05, half, half, half);
  base.addColorStop(0.0, '#f4f6fa');
  base.addColorStop(0.65, '#cfd8e6');
  base.addColorStop(1.0, '#8d9cb5');
  ctx.fillStyle = base;
  ctx.fillRect(0, 0, size, size);

  // Dark lunar maria patches
  for (let i = 0; i < 24; i++) {
    const x = half + (rand() - 0.5) * size * 0.72;
    const y = half + (rand() - 0.5) * size * 0.72;
    const r = 12 + rand() * 34;
    const mg = ctx.createRadialGradient(x, y, 2, x, y, r);
    mg.addColorStop(0, 'rgba(92, 105, 128, 0.34)');
    mg.addColorStop(1, 'rgba(92, 105, 128, 0)');
    ctx.fillStyle = mg;
    ctx.beginPath();
    ctx.arc(x, y, r, 0, Math.PI * 2);
    ctx.fill();
  }

  // Subtle craters
  for (let i = 0; i < 36; i++) {
    const x = half + (rand() - 0.5) * size * 0.78;
    const y = half + (rand() - 0.5) * size * 0.78;
    const r = 2 + rand() * 7;
    ctx.strokeStyle = 'rgba(255,255,255,0.22)';
    ctx.lineWidth = 1;
    ctx.beginPath();
    ctx.arc(x, y, r, 0, Math.PI * 2);
    ctx.stroke();
    ctx.fillStyle = 'rgba(70,80,98,0.22)';
    ctx.beginPath();
    ctx.arc(x + 1, y + 1, r * 0.85, 0, Math.PI * 2);
    ctx.fill();
  }

  ctx.restore();
  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  return tex;
}

/**
 * Generates wet, rain-slicked concrete terrace PBR textures (albedo + dramatic puddle roughness + normal/bump)
 * so environmental lights & energy beams cast realistic wet specular reflections across the battleground floor.
 */
function createWetConcreteTerraceMaps(anisotropy: number) {
  const size = 1024;
  const rand = seededRand(9921);

  const baseMaps = getConcreteSlabMaps('#2c333f');
  const albedo = document.createElement('canvas');
  albedo.width = size;
  albedo.height = size;
  const aCtx = albedo.getContext('2d')!;
  aCtx.drawImage(baseMaps.map.image as HTMLCanvasElement, 0, 0, size, size);

  const rough = document.createElement('canvas');
  rough.width = size;
  rough.height = size;
  const rCtx = rough.getContext('2d')!;
  // Damp concrete baseline (~0.82 roughness = #d1d1d1)
  rCtx.fillStyle = '#cfcfcf';
  rCtx.fillRect(0, 0, size, size);

  // Paint organic rain puddles: darker wet concrete in albedo + near-mirror low roughness (#161616) in roughnessMap
  for (let i = 0; i < 22; i++) {
    const cx = rand() * size;
    const cy = rand() * size;
    const rx = 48 + rand() * 125;
    const ry = 36 + rand() * 95;
    const rot = rand() * Math.PI;

    aCtx.save();
    aCtx.translate(cx, cy);
    aCtx.rotate(rot);
    const ag = aCtx.createRadialGradient(0, 0, rx * 0.15, 0, 0, rx);
    ag.addColorStop(0.0, 'rgba(8, 12, 18, 0.56)');
    ag.addColorStop(0.72, 'rgba(12, 16, 24, 0.34)');
    ag.addColorStop(1.0, 'rgba(12, 16, 24, 0.0)');
    aCtx.scale(1, ry / rx);
    aCtx.fillStyle = ag;
    aCtx.beginPath();
    aCtx.arc(0, 0, rx, 0, Math.PI * 2);
    aCtx.fill();
    aCtx.restore();

    rCtx.save();
    rCtx.translate(cx, cy);
    rCtx.rotate(rot);
    const rg = rCtx.createRadialGradient(0, 0, rx * 0.25, 0, 0, rx);
    rg.addColorStop(0.0, 'rgba(16, 16, 16, 0.96)');
    rg.addColorStop(0.68, 'rgba(32, 32, 32, 0.86)');
    rg.addColorStop(0.9, 'rgba(140, 140, 140, 0.35)');
    rg.addColorStop(1.0, 'rgba(207, 207, 207, 0.0)');
    rCtx.scale(1, ry / rx);
    rCtx.fillStyle = rg;
    rCtx.beginPath();
    rCtx.arc(0, 0, rx, 0, Math.PI * 2);
    rCtx.fill();
    rCtx.restore();
  }

  // Subtle tire/boot scuff marks & hairline cracks
  aCtx.strokeStyle = 'rgba(10, 12, 16, 0.45)';
  aCtx.lineWidth = 1.6;
  for (let i = 0; i < 28; i++) {
    let px = rand() * size;
    let py = rand() * size;
    aCtx.beginPath();
    aCtx.moveTo(px, py);
    for (let s = 0; s < 5; s++) {
      px += (rand() - 0.5) * 44;
      py += (rand() - 0.5) * 44;
      aCtx.lineTo(px, py);
    }
    aCtx.stroke();
  }

  const map = new THREE.CanvasTexture(albedo);
  map.wrapS = THREE.RepeatWrapping;
  map.wrapT = THREE.RepeatWrapping;
  map.repeat.set(9, 9);
  map.colorSpace = THREE.SRGBColorSpace;
  map.anisotropy = anisotropy;

  const roughnessMap = new THREE.CanvasTexture(rough);
  roughnessMap.wrapS = THREE.RepeatWrapping;
  roughnessMap.wrapT = THREE.RepeatWrapping;
  roughnessMap.repeat.set(9, 9);
  roughnessMap.colorSpace = THREE.NoColorSpace;
  roughnessMap.anisotropy = anisotropy;

  const normalMap = baseMaps.normalMap.clone();
  normalMap.needsUpdate = true;
  normalMap.wrapS = THREE.RepeatWrapping;
  normalMap.wrapT = THREE.RepeatWrapping;
  normalMap.repeat.set(9, 9);
  normalMap.colorSpace = THREE.NoColorSpace;
  normalMap.anisotropy = anisotropy;

  return { map, roughnessMap, normalMap };
}

/**
 * Creates a weathered tactical helipad top-deck texture with subtle caution ring & worn stencil marks.
 */
function createHelipadDeckTexture(anisotropy: number): THREE.CanvasTexture {
  const size = 1024;
  const canvas = document.createElement('canvas');
  canvas.width = size;
  canvas.height = size;
  const ctx = canvas.getContext('2d')!;
  const rand = seededRand(5510);
  const cx = size / 2;
  const cy = size / 2;

  // Dark weathered concrete + brushed steel core
  ctx.fillStyle = '#252a32';
  ctx.fillRect(0, 0, size, size);

  // Subtle radial concrete aggregate variation
  for (let i = 0; i < 6500; i++) {
    const x = rand() * size;
    const y = rand() * size;
    const v = rand() > 0.5 ? 'rgba(255,255,255,0.045)' : 'rgba(0,0,0,0.14)';
    ctx.fillStyle = v;
    ctx.fillRect(x, y, 2.2, 2.2);
  }

  // Concentric panel seam lines
  ctx.strokeStyle = 'rgba(8, 10, 14, 0.72)';
  ctx.lineWidth = 4;
  ctx.beginPath();
  ctx.arc(cx, cy, size * 0.41, 0, Math.PI * 2);
  ctx.stroke();

  ctx.beginPath();
  ctx.arc(cx, cy, size * 0.28, 0, Math.PI * 2);
  ctx.stroke();

  // Radial expansion seams
  for (let i = 0; i < 8; i++) {
    const ang = (i / 8) * Math.PI * 2;
    ctx.beginPath();
    ctx.moveTo(cx + Math.cos(ang) * size * 0.14, cy + Math.sin(ang) * size * 0.14);
    ctx.lineTo(cx + Math.cos(ang) * size * 0.49, cy + Math.sin(ang) * size * 0.49);
    ctx.stroke();
  }

  // Worn amber painted tactical ring segments (muted industrial paint, not glowing neon)
  ctx.save();
  ctx.strokeStyle = 'rgba(217, 152, 42, 0.52)';
  ctx.lineWidth = 14;
  for (let i = 0; i < 4; i++) {
    const a0 = i * (Math.PI / 2) + 0.18;
    const a1 = (i + 1) * (Math.PI / 2) - 0.18;
    ctx.beginPath();
    ctx.arc(cx, cy, size * 0.445, a0, a1);
    ctx.stroke();
  }
  ctx.restore();

  // Subtle grime & scorch scuffing on the pad center
  const scorch = ctx.createRadialGradient(cx, cy, size * 0.03, cx, cy, size * 0.36);
  scorch.addColorStop(0.0, 'rgba(6, 8, 12, 0.38)');
  scorch.addColorStop(0.6, 'rgba(12, 14, 18, 0.18)');
  scorch.addColorStop(1.0, 'rgba(12, 14, 18, 0.0)');
  ctx.fillStyle = scorch;
  ctx.fillRect(0, 0, size, size);

  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.anisotropy = anisotropy;
  return tex;
}

/**
 * Generates realistic skyscraper facade albedo & emissive window-grid textures.
 */
function createSkyscraperFacadeMaps(anisotropy: number) {
  const w = 512;
  const h = 1024;
  const rand = seededRand(7741);

  const albedo = document.createElement('canvas');
  albedo.width = w;
  albedo.height = h;
  const aCtx = albedo.getContext('2d')!;
  aCtx.fillStyle = '#0d131d';
  aCtx.fillRect(0, 0, w, h);

  const emissive = document.createElement('canvas');
  emissive.width = w;
  emissive.height = h;
  const eCtx = emissive.getContext('2d')!;
  eCtx.fillStyle = '#000000';
  eCtx.fillRect(0, 0, w, h);

  const cols = 12;
  const rows = 36;
  const cellW = w / cols;
  const cellH = h / rows;

  for (let r = 1; r < rows - 1; r++) {
    const floorActiveChance = 0.18 + rand() * 0.42;
    for (let c = 1; c < cols - 1; c++) {
      const wx = c * cellW + 4;
      const wy = r * cellH + 4;
      const ww = cellW - 8;
      const wh = cellH - 9;

      // Dark architectural glass bay
      aCtx.fillStyle = '#182334';
      aCtx.fillRect(wx, wy, ww, wh);

      if (rand() < floorActiveChance) {
        const isWarm = rand() > 0.34;
        const lum = 0.35 + rand() * 0.65;
        const col = isWarm
          ? `rgba(255, 204, 132, ${lum})`
          : `rgba(175, 218, 255, ${lum * 0.85})`;
        aCtx.fillStyle = col;
        aCtx.fillRect(wx, wy, ww, wh);
        eCtx.fillStyle = col;
        eCtx.fillRect(wx, wy, ww, wh);
      }
    }
  }

  // Horizontal concrete spandrel bands
  aCtx.fillStyle = 'rgba(6, 9, 14, 0.72)';
  for (let r = 0; r < rows; r += 4) {
    aCtx.fillRect(0, r * cellH - 2, w, 4);
  }

  const map = new THREE.CanvasTexture(albedo);
  map.colorSpace = THREE.SRGBColorSpace;
  map.anisotropy = anisotropy;

  const emissiveMap = new THREE.CanvasTexture(emissive);
  emissiveMap.colorSpace = THREE.SRGBColorSpace;
  emissiveMap.anisotropy = anisotropy;

  return { map, emissiveMap };
}

/**
 * Soft vertical + radial fading beam texture for realistic atmospheric floodlight shafts.
 */
function createLightBeamTexture(): THREE.CanvasTexture {
  const canvas = document.createElement('canvas');
  canvas.width = 128;
  canvas.height = 256;
  const ctx = canvas.getContext('2d')!;
  const grad = ctx.createLinearGradient(0, 0, 0, 256);
  grad.addColorStop(0.0, 'rgba(255, 245, 224, 0.55)');
  grad.addColorStop(0.25, 'rgba(255, 238, 206, 0.24)');
  grad.addColorStop(0.75, 'rgba(220, 232, 250, 0.06)');
  grad.addColorStop(1.0, 'rgba(220, 232, 250, 0.0)');
  ctx.fillStyle = grad;
  ctx.fillRect(0, 0, 128, 256);
  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  return tex;
}

/**
 * Soft smoke/fog cloud wisp texture for drifting battleground mist cards.
 */
function createMistWispTexture(): THREE.CanvasTexture {
  const size = 256;
  const canvas = document.createElement('canvas');
  canvas.width = size;
  canvas.height = size;
  const ctx = canvas.getContext('2d')!;
  const rand = seededRand(3340);

  ctx.clearRect(0, 0, size, size);
  for (let i = 0; i < 16; i++) {
    const cx = size * (0.28 + rand() * 0.44);
    const cy = size * (0.3 + rand() * 0.4);
    const r = 42 + rand() * 68;
    const g = ctx.createRadialGradient(cx, cy, 4, cx, cy, r);
    g.addColorStop(0.0, 'rgba(205, 218, 238, 0.14)');
    g.addColorStop(0.6, 'rgba(170, 190, 220, 0.05)');
    g.addColorStop(1.0, 'rgba(170, 190, 220, 0.0)');
    ctx.fillStyle = g;
    ctx.beginPath();
    ctx.arc(cx, cy, r, 0, Math.PI * 2);
    ctx.fill();
  }

  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  return tex;
}

export function createRealisticLobbyEnv(
  maxAnisotropy: number,
  allowShadows: boolean
): RealisticLobbyEnvHandle {
  const group = new THREE.Group();
  group.name = 'RealisticLobbyEnv';

  const ownedTextures: THREE.Texture[] = [];
  const ownedGeos: THREE.BufferGeometry[] = [];
  const ownedMats: THREE.Material[] = [];

  const trackTex = <T extends THREE.Texture>(t: T): T => {
    ownedTextures.push(t);
    return t;
  };
  const trackGeo = <T extends THREE.BufferGeometry>(g: T): T => {
    ownedGeos.push(g);
    return g;
  };
  const trackMat = <T extends THREE.Material>(m: T): T => {
    ownedMats.push(m);
    return m;
  };

  const anisotropy = Math.min(8, Math.max(1, maxAnisotropy));

  // 1. Atmospheric Night-Dusk Sky Dome + Moon
  const skyTex = trackTex(createNightSkyTexture(anisotropy));
  const skyDome = new THREE.Mesh(
    trackGeo(new THREE.SphereGeometry(62, 36, 24)),
    trackMat(
      new THREE.MeshBasicMaterial({
        map: skyTex,
        side: THREE.BackSide,
        fog: false,
        depthWrite: false,
      })
    )
  );
  skyDome.rotation.y = Math.PI * 0.5;
  group.add(skyDome);

  const moonTex = trackTex(createMoonTexture(256));
  const moonMesh = new THREE.Mesh(
    trackGeo(new THREE.PlaneGeometry(5.6, 5.6)),
    trackMat(
      new THREE.MeshBasicMaterial({
        map: moonTex,
        transparent: true,
        opacity: 0.92,
        fog: false,
        depthWrite: false,
      })
    )
  );
  moonMesh.position.set(-14.5, 13.8, -42);
  moonMesh.lookAt(0, 1.2, 4);
  group.add(moonMesh);

  const softSpriteTex = trackTex(createSoftParticleTexture(128));
  const moonHalo = new THREE.Sprite(
    trackMat(
      new THREE.SpriteMaterial({
        map: softSpriteTex,
        color: '#93c5fd',
        transparent: true,
        opacity: 0.24,
        blending: THREE.AdditiveBlending,
        fog: false,
        depthWrite: false,
      })
    )
  );
  moonHalo.position.set(-14.5, 13.8, -42.5);
  moonHalo.scale.set(17, 17, 1);
  group.add(moonHalo);

  // 2. Wet Rain-Slicked Concrete Battleground Terrace Floor
  const terraceMaps = createWetConcreteTerraceMaps(anisotropy);
  trackTex(terraceMaps.map);
  trackTex(terraceMaps.roughnessMap);
  trackTex(terraceMaps.normalMap);

  const groundMat = trackMat(
    new THREE.MeshStandardMaterial({
      map: terraceMaps.map,
      roughnessMap: terraceMaps.roughnessMap,
      normalMap: terraceMaps.normalMap,
      normalScale: new THREE.Vector2(0.85, 0.85),
      roughness: 1.0,
      metalness: 0.14,
      envMapIntensity: 1.45,
    })
  );
  const groundPlane = new THREE.Mesh(
    trackGeo(new THREE.PlaneGeometry(56, 56)),
    groundMat
  );
  groundPlane.rotation.x = -Math.PI / 2;
  groundPlane.position.y = -0.06;
  groundPlane.receiveShadow = allowShadows;
  group.add(groundPlane);

  // 3. Multi-Part Tactical Helipad Pedestal at (0,0,0)
  const padGroup = new THREE.Group();
  const padDeckTex = trackTex(createHelipadDeckTexture(anisotropy));
  const slabMaps = getConcreteSlabMaps('#3b4250');

  // Heavy chamfered concrete base plinth
  const basePlinth = new THREE.Mesh(
    trackGeo(new THREE.CylinderGeometry(1.42, 1.56, 0.08, 32)),
    trackMat(
      new THREE.MeshStandardMaterial({
        map: slabMaps.map,
        normalMap: slabMaps.normalMap,
        roughnessMap: slabMaps.roughnessMap,
        roughness: 0.86,
        metalness: 0.1,
      })
    )
  );
  basePlinth.position.y = -0.035;
  basePlinth.receiveShadow = allowShadows;
  padGroup.add(basePlinth);

  // Brushed gunmetal steel rim trim collar
  const steelTrim = new THREE.Mesh(
    trackGeo(new THREE.TorusGeometry(1.36, 0.032, 10, 48)),
    trackMat(
      new THREE.MeshStandardMaterial({
        color: '#475569',
        metalness: 0.86,
        roughness: 0.28,
        envMapIntensity: 1.3,
      })
    )
  );
  steelTrim.rotation.x = Math.PI / 2;
  steelTrim.position.y = 0.002;
  steelTrim.receiveShadow = allowShadows;
  padGroup.add(steelTrim);

  // Top weathered tactical landing deck surface
  const topDeck = new THREE.Mesh(
    trackGeo(new THREE.CylinderGeometry(1.31, 1.34, 0.024, 36)),
    trackMat(
      new THREE.MeshStandardMaterial({
        map: padDeckTex,
        normalMap: slabMaps.normalMap,
        normalScale: new THREE.Vector2(0.4, 0.4),
        roughness: 0.62,
        metalness: 0.22,
        envMapIntensity: 1.15,
      })
    )
  );
  topDeck.position.y = -0.004;
  topDeck.receiveShadow = allowShadows;
  padGroup.add(topDeck);

  // 8 Recessed deck perimeter beacon lights mounted flush in the steel collar
  const padBeaconMats: THREE.MeshStandardMaterial[] = [];
  const beaconHousingMat = trackMat(
    new THREE.MeshStandardMaterial({
      color: '#1e293b',
      metalness: 0.8,
      roughness: 0.35,
    })
  );
  const beaconHousingGeo = trackGeo(new THREE.BoxGeometry(0.11, 0.018, 0.06));
  const beaconLensGeo = trackGeo(new THREE.BoxGeometry(0.08, 0.01, 0.035));

  for (let i = 0; i < 8; i++) {
    const ang = (i / 8) * Math.PI * 2 + Math.PI / 8;
    const bx = Math.cos(ang) * 1.35;
    const bz = Math.sin(ang) * 1.35;

    const housing = new THREE.Mesh(beaconHousingGeo, beaconHousingMat);
    housing.position.set(bx, 0.032, bz);
    housing.rotation.y = -ang + Math.PI / 2;
    padGroup.add(housing);

    const lensMat = trackMat(
      new THREE.MeshStandardMaterial({
        color: '#f59e0b',
        emissive: '#f59e0b',
        emissiveIntensity: 1.4,
        roughness: 0.2,
      })
    );
    padBeaconMats.push(lensMat);
    const lens = new THREE.Mesh(beaconLensGeo, lensMat);
    lens.position.set(bx, 0.041, bz);
    lens.rotation.y = -ang + Math.PI / 2;
    padGroup.add(lens);
  }

  // Soft contact shadow directly under the hero's boots
  const contactShadowTex = trackTex(createContactShadowTexture(256));
  const contactShadow = new THREE.Mesh(
    trackGeo(new THREE.PlaneGeometry(1.55, 1.55)),
    trackMat(
      new THREE.MeshBasicMaterial({
        map: contactShadowTex,
        transparent: true,
        opacity: 0.72,
        depthWrite: false,
      })
    )
  );
  contactShadow.rotation.x = -Math.PI / 2;
  contactShadow.position.y = 0.011;
  padGroup.add(contactShadow);
  group.add(padGroup);

  // 4. Composite Reinforced Concrete Jersey Barriers & Ruined Parapet Walls (Flanking & Rear Overlook)
  const wallMaps = getConcreteWallMaps('#454c57');
  const barrierMat = trackMat(
    new THREE.MeshStandardMaterial({
      map: wallMaps.map,
      bumpMap: wallMaps.bumpMap,
      bumpScale: 0.04,
      roughness: 0.9,
      metalness: 0.05,
    })
  );
  const rebarMat = trackMat(
    new THREE.MeshStandardMaterial({
      color: '#52433c',
      roughness: 0.65,
      metalness: 0.75,
    })
  );
  const cautionMat = trackMat(
    new THREE.MeshStandardMaterial({
      color: '#b47b1e',
      roughness: 0.78,
      metalness: 0.08,
    })
  );

  const buildJerseyBarrier = (px: number, py: number, pz: number, rotY: number, damaged = false) => {
    const bGroup = new THREE.Group();
    const foot = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(2.1, 0.22, 0.62)), barrierMat);
    foot.position.y = 0.11;
    foot.castShadow = allowShadows;
    foot.receiveShadow = allowShadows;
    bGroup.add(foot);

    const mid = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(damaged ? 1.82 : 2.04, 0.42, 0.4)), barrierMat);
    mid.position.set(damaged ? -0.1 : 0, 0.43, 0);
    mid.castShadow = allowShadows;
    mid.receiveShadow = allowShadows;
    bGroup.add(mid);

    const cap = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(damaged ? 1.55 : 1.98, 0.18, 0.28)), barrierMat);
    cap.position.set(damaged ? -0.18 : 0, 0.72, 0);
    cap.castShadow = allowShadows;
    cap.receiveShadow = allowShadows;
    bGroup.add(cap);

    // Subtle painted industrial caution strip on top shoulder
    const stripe = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(0.45, 0.03, 0.295)), cautionMat);
    stripe.position.set(damaged ? -0.45 : 0, 0.74, 0);
    bGroup.add(stripe);

    if (damaged) {
      // Exposed bent steel rebar rods protruding from shattered concrete end
      for (let r = 0; r < 3; r++) {
        const rod = new THREE.Mesh(trackGeo(new THREE.CylinderGeometry(0.014, 0.014, 0.42, 6)), rebarMat);
        rod.rotation.z = Math.PI / 2 + (r - 1) * 0.18;
        rod.position.set(0.84, 0.42 + r * 0.12, (r - 1) * 0.07);
        rod.castShadow = allowShadows;
        bGroup.add(rod);
      }
    }

    bGroup.position.set(px, py, pz);
    bGroup.rotation.y = rotY;
    group.add(bGroup);
  };

  buildJerseyBarrier(-3.95, -0.06, -2.55, 0.42, true);
  buildJerseyBarrier(4.1, -0.06, -2.65, -0.46, false);
  buildJerseyBarrier(-5.25, -0.06, -5.85, 0.18, false);
  buildJerseyBarrier(5.35, -0.06, -5.95, -0.22, true);

  // Low raised combat overlook step along rear battleground zone (grounds the distant Top 8 hero vignettes)
  const overlookEdge = new THREE.Mesh(
    trackGeo(new THREE.BoxGeometry(11.6, 0.14, 3.6)),
    trackMat(
      new THREE.MeshStandardMaterial({
        map: slabMaps.map,
        normalMap: slabMaps.normalMap,
        roughnessMap: slabMaps.roughnessMap,
        roughness: 0.84,
        metalness: 0.14,
      })
    )
  );
  overlookEdge.position.set(0, -0.07, -5.2);
  overlookEdge.receiveShadow = allowShadows;
  group.add(overlookEdge);

  // 5. Twin Articulated Tactical Floodlight Stanchions + Volumetric Atmospheric Beams
  const floodlightBeamMats: THREE.MeshBasicMaterial[] = [];
  const floodlightBulbMats: THREE.MeshStandardMaterial[] = [];
  const beamTex = trackTex(createLightBeamTexture());

  const metalTowerMat = trackMat(
    new THREE.MeshStandardMaterial({
      color: '#27313d',
      metalness: 0.82,
      roughness: 0.42,
    })
  );

  const buildFloodlightTower = (px: number, pz: number, rotY: number) => {
    const tGroup = new THREE.Group();

    const footing = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(0.75, 0.45, 0.75)), barrierMat);
    footing.position.y = 0.225;
    footing.castShadow = allowShadows;
    footing.receiveShadow = allowShadows;
    tGroup.add(footing);

    const mast = new THREE.Mesh(trackGeo(new THREE.CylinderGeometry(0.08, 0.12, 4.9, 10)), metalTowerMat);
    mast.position.y = 2.85;
    mast.castShadow = allowShadows;
    tGroup.add(mast);

    const crossBar = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(1.15, 0.1, 0.12)), metalTowerMat);
    crossBar.position.y = 5.2;
    tGroup.add(crossBar);

    // Dual halogen lamp heads + volumetric mist cones angled forward toward center terrace
    const headGeo = trackGeo(new THREE.BoxGeometry(0.36, 0.24, 0.22));
    const lensGeo = trackGeo(new THREE.PlaneGeometry(0.3, 0.18));
    const coneGeo = trackGeo(new THREE.CylinderGeometry(0.18, 2.35, 9.2, 22, 1, true));
    coneGeo.translate(0, -4.6, 0);

    [-0.36, 0.36].forEach(lx => {
      const head = new THREE.Mesh(headGeo, metalTowerMat);
      head.position.set(lx, 5.28, 0.12);
      head.rotation.x = 0.48;
      tGroup.add(head);

      const bulbMat = trackMat(
        new THREE.MeshStandardMaterial({
          color: '#fff7ed',
          emissive: '#fed7aa',
          emissiveIntensity: 3.2,
          roughness: 0.15,
        })
      );
      floodlightBulbMats.push(bulbMat);

      const lens = new THREE.Mesh(lensGeo, bulbMat);
      lens.position.set(lx, 5.21, 0.23);
      lens.rotation.x = 0.48;
      tGroup.add(lens);

      const coneMat = trackMat(
        new THREE.MeshBasicMaterial({
          map: beamTex,
          color: '#ffe8c8',
          transparent: true,
          opacity: 0.11,
          blending: THREE.AdditiveBlending,
          side: THREE.DoubleSide,
          depthWrite: false,
        })
      );
      floodlightBeamMats.push(coneMat);

      const cone = new THREE.Mesh(coneGeo, coneMat);
      cone.position.set(lx, 5.2, 0.24);
      cone.rotation.x = -0.78;
      tGroup.add(cone);
    });

    tGroup.position.set(px, -0.06, pz);
    tGroup.rotation.y = rotY;
    group.add(tGroup);
  };

  buildFloodlightTower(-6.2, -6.4, 0.56);
  buildFloodlightTower(6.2, -6.4, -0.56);

  // 6. Grounded Tactical Supply Crates & Steel Armor Plates on the Flanks
  const crateMat = trackMat(
    new THREE.MeshStandardMaterial({
      color: '#2c3633',
      roughness: 0.72,
      metalness: 0.38,
    })
  );
  const buildSupplyCrate = (px: number, pz: number, rotY: number, scale = 1) => {
    const cGrp = new THREE.Group();
    const body = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(0.95, 0.56, 0.62)), crateMat);
    body.position.y = 0.28;
    body.castShadow = allowShadows;
    body.receiveShadow = allowShadows;
    cGrp.add(body);

    const lid = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(1.0, 0.08, 0.66)), metalTowerMat);
    lid.position.y = 0.58;
    lid.castShadow = allowShadows;
    cGrp.add(lid);

    const latchA = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(0.08, 0.16, 0.68)), cautionMat);
    latchA.position.set(-0.28, 0.52, 0);
    const latchB = latchA.clone();
    latchB.position.x = 0.28;
    cGrp.add(latchA, latchB);

    cGrp.position.set(px, -0.06, pz);
    cGrp.rotation.y = rotY;
    cGrp.scale.setScalar(scale);
    group.add(cGrp);
  };

  buildSupplyCrate(-4.65, -3.55, 0.34, 1.0);
  buildSupplyCrate(4.75, -3.7, -0.42, 0.95);

  // 7. Scattered Instanced Rubble & Broken Concrete Chunks
  const rockNormal = getRockNormalMap();
  const rubbleMat = trackMat(
    new THREE.MeshStandardMaterial({
      color: '#3c414a',
      normalMap: rockNormal,
      roughness: 0.92,
      metalness: 0.06,
    })
  );
  const rubbleGeo = trackGeo(new THREE.DodecahedronGeometry(0.18, 0));
  const rubbleCount = 44;
  const rubbleInst = new THREE.InstancedMesh(rubbleGeo, rubbleMat, rubbleCount);
  rubbleInst.castShadow = allowShadows;
  rubbleInst.receiveShadow = allowShadows;
  const rubbleRand = seededRand(6120);
  const dummy = new THREE.Object3D();
  for (let i = 0; i < rubbleCount; i++) {
    const side = i % 2 === 0 ? -1 : 1;
    const rx = side * (2.6 + rubbleRand() * 6.5);
    const rz = -1.2 - rubbleRand() * 8.2;
    const sx = 0.55 + rubbleRand() * 1.45;
    const sy = 0.32 + rubbleRand() * 0.72;
    const sz = 0.55 + rubbleRand() * 1.35;
    dummy.position.set(rx, -0.06 + sy * 0.08, rz);
    dummy.rotation.set(rubbleRand() * Math.PI, rubbleRand() * Math.PI, rubbleRand() * Math.PI);
    dummy.scale.set(sx, sy, sz);
    dummy.updateMatrix();
    rubbleInst.setMatrixAt(i, dummy.matrix);
  }
  rubbleInst.instanceMatrix.needsUpdate = true;
  group.add(rubbleInst);

  // 8. Distant Metropolitan Ruined Skyline & Mountain Silhouettes
  const facadeMaps = createSkyscraperFacadeMaps(anisotropy);
  trackTex(facadeMaps.map);
  trackTex(facadeMaps.emissiveMap);

  const buildingMat = trackMat(
    new THREE.MeshStandardMaterial({
      map: facadeMaps.map,
      emissiveMap: facadeMaps.emissiveMap,
      emissive: new THREE.Color('#ffdca8'),
      emissiveIntensity: 0.95,
      roughness: 0.55,
      metalness: 0.45,
    })
  );
  const roofBeaconMat = trackMat(
    new THREE.MeshBasicMaterial({
      color: '#ef4444',
    })
  );

  const skylineSpecs = [
    { x: -18, z: -22, w: 3.4, h: 13.5, d: 3.2 },
    { x: -14.2, z: -24, w: 2.9, h: 17.2, d: 3.0, beacon: true },
    { x: -10.5, z: -21, w: 3.1, h: 10.8, d: 2.9 },
    { x: -7.2, z: -26, w: 3.6, h: 19.6, d: 3.4, beacon: true },
    { x: -3.5, z: -23, w: 2.6, h: 9.2, d: 2.5 },
    { x: 0.2, z: -28, w: 4.1, h: 21.8, d: 3.8, beacon: true },
    { x: 4.0, z: -24, w: 2.8, h: 11.4, d: 2.6 },
    { x: 7.4, z: -26.5, w: 3.5, h: 18.4, d: 3.3, beacon: true },
    { x: 11.2, z: -21.5, w: 3.0, h: 12.6, d: 2.8 },
    { x: 14.8, z: -25, w: 3.3, h: 15.9, d: 3.1, beacon: true },
    { x: 18.6, z: -22.5, w: 3.6, h: 11.2, d: 3.2 },
    // Second deeper backdrop tier
    { x: -16, z: -32, w: 4.5, h: 23.0, d: 4.2 },
    { x: -9, z: -34, w: 4.8, h: 25.5, d: 4.4 },
    { x: -1.8, z: -35, w: 5.0, h: 24.0, d: 4.6 },
    { x: 5.8, z: -33, w: 4.6, h: 26.2, d: 4.2 },
    { x: 13.0, z: -32, w: 4.4, h: 21.4, d: 4.0 },
  ];

  const roofBeacons: THREE.Mesh[] = [];
  const beaconSphereGeo = trackGeo(new THREE.SphereGeometry(0.11, 8, 8));
  for (const b of skylineSpecs) {
    const bGeo = trackGeo(new THREE.BoxGeometry(b.w, b.h, b.d));
    const mesh = new THREE.Mesh(bGeo, buildingMat);
    mesh.position.set(b.x, b.h * 0.5 - 0.1, b.z);
    group.add(mesh);

    // Subtle rooftop mechanical penthouse
    const pent = new THREE.Mesh(
      trackGeo(new THREE.BoxGeometry(b.w * 0.45, 0.9, b.d * 0.45)),
      metalTowerMat
    );
    pent.position.set(b.x, b.h + 0.35, b.z);
    group.add(pent);

    if (b.beacon) {
      const beacon = new THREE.Mesh(beaconSphereGeo, roofBeaconMat);
      beacon.position.set(b.x, b.h + 0.92, b.z);
      group.add(beacon);
      roofBeacons.push(beacon);
    }
  }

  // 9. Low Drifting Atmospheric Mist Cards across the Rear Warzone
  const mistTex = trackTex(createMistWispTexture());
  const mistCards: Array<{ mesh: THREE.Mesh; mat: THREE.MeshBasicMaterial; baseX: number; speed: number; phase: number }> = [];
  const mistGeo = trackGeo(new THREE.PlaneGeometry(8.5, 2.4));
  for (let i = 0; i < 6; i++) {
    const mat = trackMat(
      new THREE.MeshBasicMaterial({
        map: mistTex,
        color: '#94a3b8',
        transparent: true,
        opacity: 0.22,
        depthWrite: false,
      })
    );
    const card = new THREE.Mesh(mistGeo, mat);
    const baseX = (i - 2.5) * 3.1;
    card.position.set(baseX, 0.85 + (i % 2) * 0.35, -3.5 - i * 1.45);
    group.add(card);
    mistCards.push({
      mesh: card,
      mat,
      baseX,
      speed: 0.22 + (i % 3) * 0.08,
      phase: i * 1.3,
    });
  }

  // 10. Soft Bokeh Dust & Atmospheric Embers (using soft radial sprite texture)
  const dustCount = 85;
  const dustPos = new Float32Array(dustCount * 3);
  const dustSpeed = new Float32Array(dustCount);
  const dRand = seededRand(2044);
  for (let i = 0; i < dustCount; i++) {
    dustPos[i * 3] = (dRand() - 0.5) * 14;
    dustPos[i * 3 + 1] = dRand() * 4.5;
    dustPos[i * 3 + 2] = 1.8 - dRand() * 11;
    dustSpeed[i] = 0.14 + dRand() * 0.32;
  }
  const dustGeo = trackGeo(new THREE.BufferGeometry());
  dustGeo.setAttribute('position', new THREE.BufferAttribute(dustPos, 3));
  const dustMat = trackMat(
    new THREE.PointsMaterial({
      map: softSpriteTex,
      color: '#fed7aa',
      size: 0.11,
      transparent: true,
      opacity: 0.48,
      blending: THREE.AdditiveBlending,
      depthWrite: false,
    })
  );
  const dustPoints = new THREE.Points(dustGeo, dustMat);
  group.add(dustPoints);

  const tempAccent = new THREE.Color('#f59e0b');
  const tempMistColor = new THREE.Color('#94a3b8');

  return {
    group,
    update: (delta: number, elapsed: number, beat: MusicBeatSnapshot, accentHex: string) => {
      tempAccent.set(accentHex || '#f59e0b');

      // Subtle music-reactive deck edge LEDs
      for (let i = 0; i < padBeaconMats.length; i++) {
        const bin = beat.bins[i * 3] ?? 0.25;
        padBeaconMats[i].color.copy(tempAccent);
        padBeaconMats[i].emissive.copy(tempAccent);
        padBeaconMats[i].emissiveIntensity = 0.65 + beat.kickPulse * 1.45 + bin * 0.7;
      }

      // Floodlight volumetric haze breathes smoothly with bass/mid energy
      const beamOp = 0.085 + beat.bass * 0.055 + beat.kickPulse * 0.045;
      for (const bm of floodlightBeamMats) {
        bm.opacity = beamOp;
      }
      for (const lb of floodlightBulbMats) {
        lb.emissiveIntensity = 2.6 + beat.kickPulse * 1.8;
      }

      // Distant rooftop aviation warning beacons blink realistically
      const blinkOn = Math.sin(elapsed * 2.4) > 0.35;
      roofBeaconMat.color.set(blinkOn ? '#ef4444' : '#450a0a');

      // Drifting low atmospheric mist tinted slightly by distant energy glow
      tempMistColor.set('#94a3b8').lerp(tempAccent, 0.16);
      for (const m of mistCards) {
        m.mesh.position.x = m.baseX + Math.sin(elapsed * m.speed + m.phase) * 1.35;
        m.mat.color.copy(tempMistColor);
        m.mat.opacity = 0.16 + beat.bass * 0.08;
      }

      // Soft dust/ember motes floating naturally
      const posAttr = dustGeo.attributes.position as THREE.BufferAttribute;
      for (let i = 0; i < dustCount; i++) {
        let x = posAttr.getX(i) + Math.sin(elapsed * 0.6 + i) * delta * 0.12;
        let y = posAttr.getY(i) + dustSpeed[i] * delta * (1 + beat.kickPulse * 0.65);
        if (y > 4.6) {
          y = 0.05;
          x = (dRand() - 0.5) * 14;
        }
        posAttr.setXY(i, x, y);
      }
      posAttr.needsUpdate = true;
    },
    dispose: () => {
      ownedGeos.forEach(g => g.dispose());
      ownedMats.forEach(m => m.dispose());
      ownedTextures.forEach(t => t.dispose());
    },
  };
}
