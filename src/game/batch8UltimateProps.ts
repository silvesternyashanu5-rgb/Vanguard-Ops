import * as THREE from 'three';
import {
  createDeepSpaceNebulaMaterial,
  createEnergyBeamMaterial,
  createGroundCraterDecalTexture,
  createJaggedLightningGeometry,
  createRadialGlowTexture,
  createRealisticWaterMaterial,
  createShockwaveRingMaterial,
  createSoftSmokeTexture,
  createSolarPlasmaMaterial,
  createVolumetricCloudDomeMaterial,
  createVolumetricSlashMaterial,
} from './realisticVfxShaders';

export type Batch8Style =
  | 'garou_cosmic_fear'
  | 'sasuke_indras_arrow'
  | 'anos_venuzdonoa_egil'
  | 'itachi_tsukuyomi';

export interface Batch8PropRig {
  style: Batch8Style;
  group: THREE.Group;
  dispose: () => void;

  // Garou — Water Stream Fist -> Cosmic Fear -> Nuclear Fission -> Gamma Ray Burst
  garouWaterRibbons?: THREE.Mesh[];
  garouCosmicDome?: THREE.Mesh;
  garouGalaxyHalo?: THREE.Group;
  garouFissionOrbs?: THREE.Mesh[];
  garouBlackHoleCore?: THREE.Mesh;
  garouBlackHoleRing?: THREE.Mesh;
  garouGammaBeams?: THREE.Group;
  garouSupernovaDome?: THREE.Mesh;
  garouShockRings?: THREE.Mesh[];
  garouCosmicBolts?: THREE.Mesh[];
  garouDebris?: THREE.Mesh[];
  garouCraterDecal?: THREE.Mesh;
  garouLensFlare?: THREE.Sprite;

  // Sasuke — Rinnegan Sky Eye -> Complete Body Susanoo + Bow -> Kirin Thunderclouds -> Indra's Arrow
  sasukeStormDome?: THREE.Mesh;
  sasukeSkyEye?: THREE.Mesh;
  sasukeSusanoo?: THREE.Group;
  sasukeSusanooWings?: THREE.Group[];
  sasukeBowGroup?: THREE.Group;
  sasukeArrow?: THREE.Group;
  sasukeCloudBolts?: THREE.Mesh[];
  sasukeImpactPillar?: THREE.Mesh;
  sasukeImpactDome?: THREE.Mesh;
  sasukeAmaterasuFlames?: THREE.Mesh[];
  sasukeShockRings?: THREE.Mesh[];
  sasukeGroundBolts?: THREE.Mesh[];
  sasukeCraterDecal?: THREE.Mesh;

  // Anos Voldigoad — Demon King Magic Circles -> Chaotic Eyes -> Venuzdonoa Slash -> Egil Grone Angdroa
  anosSkyDome?: THREE.Mesh;
  anosMagicCircles?: THREE.Mesh[];
  anosChaoticEyes?: THREE.Group;
  anosVenuzdonoa?: THREE.Group;
  anosLawShards?: THREE.Mesh[];
  anosBlackSun?: THREE.Mesh;
  anosSunFlare?: THREE.Sprite;
  anosSunRings?: THREE.Mesh[];
  anosCrossSlashes?: THREE.Mesh[];
  anosApocalypseDome?: THREE.Mesh;
  anosShockRings?: THREE.Mesh[];
  anosHellBolts?: THREE.Mesh[];
  anosEmbers?: THREE.Sprite[];
  anosCraterDecal?: THREE.Mesh;

  // Itachi Uchiha — Tsukuyomi Crimson Moon -> Mangekyo Sharingan -> Crow Swarm -> Amaterasu -> Susanoo Totsuka Seal
  itachiSkyDome?: THREE.Mesh;
  itachiBloodMoon?: THREE.Mesh;
  itachiMangekyoEye?: THREE.Mesh;
  itachiCrows?: THREE.Group[];
  itachiSusanoo?: THREE.Group;
  itachiYataMirror?: THREE.Group;
  itachiTotsukaBlade?: THREE.Group;
  itachiAmaterasuPillars?: THREE.Mesh[];
  itachiSlashArcs?: THREE.Mesh[];
  itachiShockRings?: THREE.Mesh[];
  itachiCraterDecal?: THREE.Mesh;
}

const _tmpV = new THREE.Vector3();
const _tmpV2 = new THREE.Vector3();
const _up = new THREE.Vector3(0, 1, 0);

function disposeGroup(group: THREE.Group) {
  const seenTex = new Set<THREE.Texture>();
  group.traverse(obj => {
    if (obj instanceof THREE.Mesh || obj instanceof THREE.Line || obj instanceof THREE.Points) {
      obj.geometry?.dispose();
      const mats = Array.isArray(obj.material) ? obj.material : [obj.material];
      mats.forEach(m => {
        if (!m) return;
        const map = (m as THREE.MeshBasicMaterial).map;
        if (map && !map.userData?.keepAlive && !seenTex.has(map)) {
          seenTex.add(map);
          map.dispose();
        }
        m.dispose();
      });
    } else if (obj instanceof THREE.Sprite) {
      const mat = obj.material;
      if (mat.map && !mat.map.userData?.keepAlive && !seenTex.has(mat.map)) {
        seenTex.add(mat.map);
        mat.map.dispose();
      }
      mat.dispose();
    }
  });
}

function makeAdditive(color: string, opacity: number, doubleSide = true): THREE.MeshBasicMaterial {
  return new THREE.MeshBasicMaterial({
    color,
    transparent: true,
    opacity,
    blending: THREE.AdditiveBlending,
    side: doubleSide ? THREE.DoubleSide : THREE.FrontSide,
    depthWrite: false,
  });
}

function createDemonRuneCircleTexture(primary: string, accent: string): THREE.CanvasTexture {
  const size = 512;
  const c = document.createElement('canvas');
  c.width = size;
  c.height = size;
  const ctx = c.getContext('2d')!;
  const cx = size / 2;
  const cy = size / 2;
  ctx.clearRect(0, 0, size, size);

  const glow = ctx.createRadialGradient(cx, cy, size * 0.08, cx, cy, size * 0.49);
  glow.addColorStop(0, 'rgba(0,0,0,0)');
  glow.addColorStop(0.65, `${primary}22`);
  glow.addColorStop(0.92, `${accent}55`);
  glow.addColorStop(1, 'rgba(0,0,0,0)');
  ctx.fillStyle = glow;
  ctx.fillRect(0, 0, size, size);

  ctx.strokeStyle = primary;
  ctx.shadowColor = accent;
  ctx.shadowBlur = 12;

  [0.46, 0.41, 0.31, 0.19].forEach((r, idx) => {
    ctx.lineWidth = idx === 0 || idx === 2 ? 5 : 2.5;
    ctx.beginPath();
    ctx.arc(cx, cy, size * r, 0, Math.PI * 2);
    ctx.stroke();
  });

  // Twin overlapping demon triangles (hexagram seal)
  for (let pass = 0; pass < 2; pass++) {
    ctx.lineWidth = 4;
    ctx.strokeStyle = pass === 0 ? accent : primary;
    ctx.beginPath();
    for (let i = 0; i <= 3; i++) {
      const a = (i / 3) * Math.PI * 2 + pass * Math.PI;
      const x = cx + Math.cos(a) * size * 0.39;
      const y = cy + Math.sin(a) * size * 0.39;
      if (i === 0) ctx.moveTo(x, y);
      else ctx.lineTo(x, y);
    }
    ctx.stroke();
  }

  // Geometric arcane glyphs along the outer ring
  ctx.lineWidth = 3;
  ctx.strokeStyle = accent;
  for (let i = 0; i < 16; i++) {
    const a = (i / 16) * Math.PI * 2;
    ctx.save();
    ctx.translate(cx + Math.cos(a) * size * 0.36, cy + Math.sin(a) * size * 0.36);
    ctx.rotate(a + Math.PI / 2);
    ctx.beginPath();
    ctx.moveTo(-10, -10);
    ctx.lineTo(10, -10);
    ctx.lineTo(0, 12);
    ctx.closePath();
    ctx.stroke();
    ctx.beginPath();
    ctx.moveTo(-6, 0);
    ctx.lineTo(6, 0);
    ctx.stroke();
    ctx.restore();
  }

  const tex = new THREE.CanvasTexture(c);
  tex.colorSpace = THREE.SRGBColorSpace;
  return tex;
}

function createRinneganEyeTexture(): THREE.CanvasTexture {
  const size = 512;
  const c = document.createElement('canvas');
  c.width = size;
  c.height = size;
  const ctx = c.getContext('2d')!;
  const cx = size / 2;
  const cy = size / 2;
  ctx.clearRect(0, 0, size, size);

  const g = ctx.createRadialGradient(cx, cy, 8, cx, cy, size * 0.48);
  g.addColorStop(0, '#f5d0fe');
  g.addColorStop(0.25, '#a855f7');
  g.addColorStop(0.65, '#4c1d95');
  g.addColorStop(0.95, 'rgba(30, 10, 60, 0.5)');
  g.addColorStop(1, 'rgba(0,0,0,0)');
  ctx.fillStyle = g;
  ctx.beginPath();
  ctx.arc(cx, cy, size * 0.48, 0, Math.PI * 2);
  ctx.fill();

  ctx.strokeStyle = '#09090b';
  ctx.lineWidth = 6;
  [0.14, 0.24, 0.34, 0.43].forEach(r => {
    ctx.beginPath();
    ctx.arc(cx, cy, size * r, 0, Math.PI * 2);
    ctx.stroke();
  });

  // Pupil + 6 Rinnegan tomoe
  ctx.fillStyle = '#09090b';
  ctx.beginPath();
  ctx.arc(cx, cy, size * 0.045, 0, Math.PI * 2);
  ctx.fill();

  for (let ring = 0; ring < 2; ring++) {
    const r = ring === 0 ? size * 0.19 : size * 0.29;
    for (let i = 0; i < 3; i++) {
      const a = (i / 3) * Math.PI * 2 + ring * (Math.PI / 3);
      const tx = cx + Math.cos(a) * r;
      const ty = cy + Math.sin(a) * r;
      ctx.save();
      ctx.translate(tx, ty);
      ctx.rotate(a + Math.PI / 2);
      ctx.fillStyle = '#09090b';
      ctx.beginPath();
      ctx.arc(0, 0, 16, 0, Math.PI * 2);
      ctx.fill();
      ctx.beginPath();
      ctx.moveTo(14, -4);
      ctx.quadraticCurveTo(32, -16, 28, -28);
      ctx.quadraticCurveTo(10, -20, 0, -14);
      ctx.fill();
      ctx.restore();
    }
  }

  const tex = new THREE.CanvasTexture(c);
  tex.colorSpace = THREE.SRGBColorSpace;
  return tex;
}

function createChaoticEyeTexture(): THREE.CanvasTexture {
  const size = 256;
  const c = document.createElement('canvas');
  c.width = size;
  c.height = size;
  const ctx = c.getContext('2d')!;
  const cx = size / 2;
  const cy = size / 2;
  ctx.clearRect(0, 0, size, size);

  const g = ctx.createRadialGradient(cx, cy, 4, cx, cy, size * 0.48);
  g.addColorStop(0, '#fdf4ff');
  g.addColorStop(0.18, '#d946ef');
  g.addColorStop(0.45, '#be123c');
  g.addColorStop(0.8, 'rgba(30,0,25,0.45)');
  g.addColorStop(1, 'rgba(0,0,0,0)');
  ctx.fillStyle = g;
  ctx.fillRect(0, 0, size, size);

  // Almond Demon Eye outline
  ctx.strokeStyle = '#fda4af';
  ctx.lineWidth = 6;
  ctx.beginPath();
  ctx.moveTo(18, cy);
  ctx.quadraticCurveTo(cx, 28, size - 18, cy);
  ctx.quadraticCurveTo(cx, size - 28, 18, cy);
  ctx.closePath();
  ctx.stroke();

  // Concentric destruction rings + slit pupil
  ctx.strokeStyle = '#f0abfc';
  ctx.lineWidth = 4;
  ctx.beginPath();
  ctx.arc(cx, cy, 38, 0, Math.PI * 2);
  ctx.stroke();
  ctx.fillStyle = '#09090b';
  ctx.beginPath();
  ctx.ellipse(cx, cy, 10, 34, 0, 0, Math.PI * 2);
  ctx.fill();

  const tex = new THREE.CanvasTexture(c);
  tex.colorSpace = THREE.SRGBColorSpace;
  return tex;
}

// =============================================================================
// 1. GAROU — Water Stream Fist -> Cosmic Fear -> Gamma Ray Burst
// =============================================================================
function buildGarouCosmicRig(): Batch8PropRig {
  const group = new THREE.Group();
  const garouGlowTex = createRadialGlowTexture('#e879f9', '#38bdf8', 256);

  // Deep Space Nebula Dome wrapping the battlefield
  const garouCosmicDome = new THREE.Mesh(
    new THREE.SphereGeometry(54, 32, 24),
    createDeepSpaceNebulaMaterial('#02010c', '#6366f1', '#e879f9')
  );
  (garouCosmicDome.material as THREE.ShaderMaterial).side = THREE.BackSide;
  garouCosmicDome.visible = false;
  group.add(garouCosmicDome);

  // Flowing cyan Water Stream Rock Smashing Fist ribbons with caustic foam shader (Phase 1)
  const garouWaterRibbons: THREE.Mesh[] = [];
  for (let i = 0; i < 4; i++) {
    const pts: THREE.Vector3[] = [];
    for (let k = 0; k <= 14; k++) {
      const a = (k / 14) * Math.PI * 2.4 + (i * Math.PI) / 2;
      const r = 1.15 + Math.sin(k * 0.7) * 0.38;
      pts.push(new THREE.Vector3(Math.cos(a) * r, 0.35 + (k / 14) * 2.2, Math.sin(a) * r));
    }
    const curve = new THREE.CatmullRomCurve3(pts);
    const mesh = new THREE.Mesh(
      new THREE.TubeGeometry(curve, 36, 0.11, 10, false),
      createRealisticWaterMaterial(i % 2 === 0 ? '#0284c7' : '#0ea5e9', '#e0f2fe')
    );
    mesh.visible = false;
    group.add(mesh);
    garouWaterRibbons.push(mesh);
  }

  // Radiant Cosmic Fear Galaxy Halo behind Garou
  const garouGalaxyHalo = new THREE.Group();
  const hRing1 = new THREE.Mesh(
    new THREE.TorusGeometry(2.6, 0.14, 10, 48),
    makeAdditive('#a855f7', 0.9)
  );
  const hRing2 = new THREE.Mesh(
    new THREE.TorusGeometry(3.35, 0.075, 8, 48),
    makeAdditive('#38bdf8', 0.85)
  );
  hRing2.rotation.y = Math.PI * 0.32;
  const hDisc = new THREE.Mesh(
    new THREE.RingGeometry(1.1, 2.55, 40),
    new THREE.MeshBasicMaterial({
      map: createDemonRuneCircleTexture('#38bdf8', '#c084fc'),
      transparent: true,
      opacity: 0.78,
      blending: THREE.AdditiveBlending,
      side: THREE.DoubleSide,
      depthWrite: false,
    })
  );
  garouGalaxyHalo.add(hRing1, hRing2, hDisc);
  garouGalaxyHalo.position.set(0, 2.2, -0.9);
  garouGalaxyHalo.visible = false;
  group.add(garouGalaxyHalo);

  // Orbiting Nuclear Fission mini-suns
  const garouFissionOrbs: THREE.Mesh[] = [];
  for (let i = 0; i < 6; i++) {
    const orb = new THREE.Mesh(
      new THREE.SphereGeometry(0.42 + (i % 2) * 0.14, 20, 16),
      createSolarPlasmaMaterial('#ffffff', i % 2 === 0 ? '#e879f9' : '#38bdf8', '#312e81')
    );
    orb.visible = false;
    group.add(orb);
    garouFissionOrbs.push(orb);
  }

  // Collapsing Binary Black Hole Core & Accretion Ring (Phase 3)
  const garouBlackHoleCore = new THREE.Mesh(
    new THREE.SphereGeometry(1.65, 28, 22),
    new THREE.MeshBasicMaterial({ color: '#020008', transparent: true, opacity: 0.98 })
  );
  garouBlackHoleCore.visible = false;
  group.add(garouBlackHoleCore);

  const garouBlackHoleRing = new THREE.Mesh(
    new THREE.TorusGeometry(2.45, 0.24, 12, 48),
    makeAdditive('#f5d0fe', 0)
  );
  garouBlackHoleRing.visible = false;
  garouBlackHoleCore.add(garouBlackHoleRing);

  // Twin hyper-relativistic Volumetric Gamma Ray Burst Polar Beams (Phase 4)
  const garouGammaBeams = new THREE.Group();
  const beamCore = new THREE.Mesh(
    new THREE.CylinderGeometry(1.25, 1.25, 58, 20, 1, true).rotateX(Math.PI / 2),
    createEnergyBeamMaterial('#ffffff', '#bae6fd')
  );
  const beamMid = new THREE.Mesh(
    new THREE.CylinderGeometry(2.6, 2.6, 62, 24, 1, true).rotateX(Math.PI / 2),
    createEnergyBeamMaterial('#bae6fd', '#38bdf8')
  );
  const beamOuter = new THREE.Mesh(
    new THREE.CylinderGeometry(4.2, 4.2, 66, 24, 1, true).rotateX(Math.PI / 2),
    createEnergyBeamMaterial('#e879f9', '#7c3aed')
  );
  garouGammaBeams.add(beamCore, beamMid, beamOuter);
  garouGammaBeams.visible = false;
  group.add(garouGammaBeams);

  const garouSupernovaDome = new THREE.Mesh(
    new THREE.SphereGeometry(1, 32, 24),
    createSolarPlasmaMaterial('#ffffff', '#c084fc', '#1e1b4b')
  );
  garouSupernovaDome.visible = false;
  group.add(garouSupernovaDome);

  const garouShockRings: THREE.Mesh[] = [];
  for (let i = 0; i < 6; i++) {
    const r = new THREE.Mesh(
      new THREE.TorusGeometry(2.0 + i * 0.95, 0.2, 12, 48),
      createShockwaveRingMaterial(i % 2 === 0 ? '#ffffff' : '#7dd3fc', '#a855f7')
    );
    r.visible = false;
    group.add(r);
    garouShockRings.push(r);
  }

  const garouCosmicBolts: THREE.Mesh[] = [];
  for (let i = 0; i < 12; i++) {
    const a = (i / 12) * Math.PI * 2;
    const pStart = new THREE.Vector3(Math.cos(a) * 1.1, 1.5, Math.sin(a) * 1.1);
    const pEnd = new THREE.Vector3(Math.cos(a + 0.45) * 9.5, 1.5 + ((i % 3) - 1) * 4.5, Math.sin(a + 0.45) * 9.5);
    const bolt = new THREE.Mesh(
      createJaggedLightningGeometry(pStart, pEnd, 12, 1.15, 0.12, i * 2.1 + 0.3),
      makeAdditive(i % 2 === 0 ? '#e879f9' : '#bae6fd', 0)
    );
    bolt.visible = false;
    group.add(bolt);
    garouCosmicBolts.push(bolt);
  }

  const garouDebris: THREE.Mesh[] = [];
  const rockGeo = new THREE.DodecahedronGeometry(0.42, 0);
  const rockMat = new THREE.MeshStandardMaterial({
    color: '#1e1b4b',
    emissive: '#6366f1',
    emissiveIntensity: 0.45,
    roughness: 0.65,
    metalness: 0.4,
  });
  for (let i = 0; i < 16; i++) {
    const d = new THREE.Mesh(rockGeo, rockMat);
    d.userData.ang = (i / 16) * Math.PI * 2;
    d.userData.rad = 3.6 + (i % 4) * 1.8;
    d.userData.h = 0.8 + (i % 5) * 1.1;
    d.visible = false;
    group.add(d);
    garouDebris.push(d);
  }

  const garouCraterDecal = new THREE.Mesh(
    new THREE.PlaneGeometry(22, 22),
    new THREE.MeshBasicMaterial({
      map: createGroundCraterDecalTexture('#a855f7', '#38bdf8', 512),
      transparent: true,
      opacity: 0,
      depthWrite: false,
      polygonOffset: true,
      polygonOffsetFactor: -1,
      polygonOffsetUnits: -1,
    })
  );
  garouCraterDecal.rotation.x = -Math.PI / 2;
  garouCraterDecal.visible = false;
  group.add(garouCraterDecal);

  const garouLensFlare = new THREE.Sprite(
    new THREE.SpriteMaterial({
      map: garouGlowTex,
      transparent: true,
      opacity: 0,
      blending: THREE.AdditiveBlending,
      depthWrite: false,
    })
  );
  garouLensFlare.visible = false;
  group.add(garouLensFlare);

  return {
    style: 'garou_cosmic_fear',
    group,
    garouWaterRibbons,
    garouCosmicDome,
    garouGalaxyHalo,
    garouFissionOrbs,
    garouBlackHoleCore,
    garouBlackHoleRing,
    garouGammaBeams,
    garouSupernovaDome,
    garouShockRings,
    garouCosmicBolts,
    garouDebris,
    garouCraterDecal,
    garouLensFlare,
    dispose: () => disposeGroup(group),
  };
}

// =============================================================================
// 2. SASUKE UCHIHA — Rinnegan Sky Eye -> Complete Susanoo -> Kirin -> Indra's Arrow
// =============================================================================
function buildSasukeIndraRig(): Batch8PropRig {
  const group = new THREE.Group();

  const sasukeStormDome = new THREE.Mesh(
    new THREE.SphereGeometry(52, 32, 24),
    createVolumetricCloudDomeMaterial('#050314', '#1e1b4b', '#7dd3fc')
  );
  sasukeStormDome.visible = false;
  group.add(sasukeStormDome);

  // Overhead giant Rinnegan eye sigil opening in the storm clouds
  const sasukeSkyEye = new THREE.Mesh(
    new THREE.CircleGeometry(9.5, 48),
    new THREE.MeshBasicMaterial({
      map: createRinneganEyeTexture(),
      transparent: true,
      opacity: 0,
      blending: THREE.AdditiveBlending,
      side: THREE.DoubleSide,
      depthWrite: false,
    })
  );
  sasukeSkyEye.rotation.x = Math.PI / 2;
  sasukeSkyEye.position.set(0, 17.5, 0);
  sasukeSkyEye.visible = false;
  group.add(sasukeSkyEye);

  // Complete Body Violet Susanoo Avatar (composite samurai armor silhouette)
  const sasukeSusanoo = new THREE.Group();
  const susArmor = new THREE.MeshStandardMaterial({
    color: '#5b21b6',
    emissive: '#7c3aed',
    emissiveIntensity: 1.45,
    transparent: true,
    opacity: 0.72,
    roughness: 0.25,
    metalness: 0.55,
  });
  const susTrim = new THREE.MeshBasicMaterial({
    color: '#e9d5ff',
    transparent: true,
    opacity: 0.85,
    blending: THREE.AdditiveBlending,
    depthWrite: false,
  });

  // Armored chest torso + glowing ribcage rings + curved samurai shoulder pauldrons
  const torso = new THREE.Mesh(new THREE.CylinderGeometry(2.6, 1.85, 5.2, 10), susArmor);
  torso.position.y = 4.6;
  const chestPlate = new THREE.Mesh(new THREE.CylinderGeometry(2.85, 2.25, 2.4, 8), susTrim);
  chestPlate.position.set(0, 5.4, 0.25);
  chestPlate.scale.set(1.15, 1.0, 0.72);
  for (let rib = 0; rib < 3; rib++) {
    const ribArc = new THREE.Mesh(new THREE.TorusGeometry(2.25 - rib * 0.22, 0.14, 8, 24), susTrim);
    ribArc.rotation.x = Math.PI / 2;
    ribArc.position.set(0, 4.9 - rib * 0.85, 0.15);
    sasukeSusanoo.add(ribArc);
  }

  for (const side of [-1, 1]) {
    const pauldron = new THREE.Mesh(new THREE.CylinderGeometry(0.85, 1.75, 2.6, 6), susArmor);
    pauldron.position.set(side * 3.15, 6.8, 0);
    pauldron.rotation.z = -side * 0.72;
    const pauldronTrim = new THREE.Mesh(new THREE.TorusGeometry(1.45, 0.1, 6, 18), susTrim);
    pauldronTrim.position.set(side * 3.35, 6.2, 0);
    pauldronTrim.rotation.x = Math.PI / 2;
    pauldronTrim.rotation.y = -side * 0.72;
    sasukeSusanoo.add(pauldron, pauldronTrim);
  }

  // Tengu samurai head + glowing golden eyes + twin horns
  const head = new THREE.Mesh(new THREE.DodecahedronGeometry(1.38, 1), susArmor);
  head.position.set(0, 8.2, 0.25);
  const brow = new THREE.Mesh(new THREE.BoxGeometry(2.4, 0.35, 1.5), susTrim);
  brow.position.set(0, 8.6, 0.9);
  const eyeMat = new THREE.MeshBasicMaterial({ color: '#fde047' });
  const lEye = new THREE.Mesh(new THREE.SphereGeometry(0.22, 8, 8), eyeMat);
  lEye.position.set(-0.48, 8.25, 1.28);
  const rEye = lEye.clone();
  rEye.position.x = 0.48;
  for (const side of [-1, 1]) {
    const horn = new THREE.Mesh(new THREE.ConeGeometry(0.26, 2.3, 6), susTrim);
    horn.position.set(side * 0.95, 9.7, 0.1);
    horn.rotation.z = -side * 0.35;
    sasukeSusanoo.add(horn);
  }
  sasukeSusanoo.add(torso, chestPlate, head, brow, lEye, rEye);

  // Sweeping twin Susanoo energy wings
  const sasukeSusanooWings: THREE.Group[] = [];
  for (const side of [-1, 1]) {
    const wing = new THREE.Group();
    wing.position.set(side * 2.2, 6.4, -1.2);
    for (let f = 0; f < 4; f++) {
      const feather = new THREE.Mesh(
        new THREE.BoxGeometry(4.8 - f * 0.6, 0.72, 0.22),
        makeAdditive(f % 2 === 0 ? '#a855f7' : '#c084fc', 0.72)
      );
      feather.position.set(side * (2.6 - f * 0.25), 1.8 - f * 1.15, -f * 0.25);
      feather.rotation.z = side * (0.48 - f * 0.18);
      wing.add(feather);
    }
    sasukeSusanoo.add(wing);
    sasukeSusanooWings.push(wing);
  }

  // Colossal Susanoo Longbow + Bowstring
  const sasukeBowGroup = new THREE.Group();
  sasukeBowGroup.position.set(0, 5.6, 3.2);
  const bowArc = new THREE.Mesh(
    new THREE.TorusGeometry(4.4, 0.24, 10, 32, Math.PI * 1.15),
    makeAdditive('#c084fc', 0.92)
  );
  bowArc.rotation.z = -Math.PI * 0.575;
  const bowString = new THREE.Mesh(
    new THREE.CylinderGeometry(0.055, 0.055, 8.6, 6),
    makeAdditive('#bae6fd', 0.9)
  );
  bowString.position.set(0, 0, -0.5);
  sasukeBowGroup.add(bowArc, bowString);
  sasukeSusanoo.add(sasukeBowGroup);

  sasukeSusanoo.visible = false;
  group.add(sasukeSusanoo);

  // Indra's Arrow (blinding lightning spear with volumetric beam sheath & spiral plasma rings)
  const sasukeArrow = new THREE.Group();
  const arrowShaft = new THREE.Mesh(
    new THREE.CylinderGeometry(0.22, 0.22, 9.8, 12).rotateX(Math.PI / 2),
    makeAdditive('#ffffff', 0.98)
  );
  const arrowTip = new THREE.Mesh(
    new THREE.ConeGeometry(0.78, 2.6, 8).rotateX(Math.PI / 2),
    makeAdditive('#7dd3fc', 0.96)
  );
  arrowTip.position.z = 5.6;
  const arrowAura = new THREE.Mesh(
    new THREE.CylinderGeometry(0.65, 0.38, 10.6, 18, 1, true).rotateX(Math.PI / 2),
    createEnergyBeamMaterial('#ffffff', '#38bdf8')
  );
  (arrowAura.material as THREE.ShaderMaterial).uniforms.uOpacity.value = 0.88;
  for (let i = 0; i < 3; i++) {
    const ring = new THREE.Mesh(
      new THREE.TorusGeometry(0.95 + i * 0.22, 0.08, 8, 28),
      makeAdditive('#e0f2fe', 0.88)
    );
    ring.position.z = -2.2 + i * 2.4;
    sasukeArrow.add(ring);
  }
  sasukeArrow.add(arrowShaft, arrowTip, arrowAura);
  sasukeArrow.visible = false;
  group.add(sasukeArrow);

  // 8 sky-to-bow Kirin thunderbolts converging into Indra's Arrow
  const sasukeCloudBolts: THREE.Mesh[] = [];
  for (let i = 0; i < 8; i++) {
    const a = (i / 8) * Math.PI * 2;
    const start = new THREE.Vector3(Math.cos(a) * 11, 20, Math.sin(a) * 11);
    const end = new THREE.Vector3(0, 5.6, 3.5);
    const bolt = new THREE.Mesh(
      createJaggedLightningGeometry(start, end, 14, 1.35, 0.14, i * 1.7 + 0.4),
      makeAdditive(i % 2 === 0 ? '#bae6fd' : '#c084fc', 0)
    );
    bolt.visible = false;
    group.add(bolt);
    sasukeCloudBolts.push(bolt);
  }

  // Impact volumetric thunder pillar + dome + boiling black Amaterasu flame shards
  const sasukeImpactPillar = new THREE.Mesh(
    new THREE.CylinderGeometry(2.9, 5.4, 36, 24, 1, true),
    createEnergyBeamMaterial('#ffffff', '#6366f1')
  );
  sasukeImpactPillar.visible = false;
  group.add(sasukeImpactPillar);

  const sasukeImpactDome = new THREE.Mesh(
    new THREE.SphereGeometry(1, 28, 20),
    createSolarPlasmaMaterial('#ffffff', '#38bdf8', '#4c1d95')
  );
  sasukeImpactDome.visible = false;
  group.add(sasukeImpactDome);

  const sasukeAmaterasuFlames: THREE.Mesh[] = [];
  for (let i = 0; i < 10; i++) {
    const flame = new THREE.Mesh(
      new THREE.ConeGeometry(0.75, 3.6 + (i % 3) * 1.1, 8),
      createSolarPlasmaMaterial('#020617', '#7c3aed', '#09090b')
    );
    flame.userData.ang = (i / 10) * Math.PI * 2;
    flame.userData.rad = 2.6 + (i % 3) * 2.1;
    flame.visible = false;
    group.add(flame);
    sasukeAmaterasuFlames.push(flame);
  }

  const sasukeShockRings: THREE.Mesh[] = [];
  for (let i = 0; i < 5; i++) {
    const ring = new THREE.Mesh(
      new THREE.TorusGeometry(2.1 + i * 1.25, 0.2, 12, 48).rotateX(Math.PI / 2),
      createShockwaveRingMaterial('#ffffff', i % 2 === 0 ? '#7dd3fc' : '#a855f7')
    );
    ring.visible = false;
    group.add(ring);
    sasukeShockRings.push(ring);
  }

  const sasukeGroundBolts: THREE.Mesh[] = [];
  for (let i = 0; i < 8; i++) {
    const a = (i / 8) * Math.PI * 2;
    const bolt = new THREE.Mesh(
      createJaggedLightningGeometry(
        new THREE.Vector3(0, 1.5, 0),
        new THREE.Vector3(Math.cos(a) * 12, 0.4, Math.sin(a) * 12),
        10,
        1.1,
        0.13,
        i * 2.3
      ),
      makeAdditive('#7dd3fc', 0)
    );
    bolt.visible = false;
    group.add(bolt);
    sasukeGroundBolts.push(bolt);
  }

  const sasukeCraterDecal = new THREE.Mesh(
    new THREE.PlaneGeometry(24, 24),
    new THREE.MeshBasicMaterial({
      map: createGroundCraterDecalTexture('#38bdf8', '#7c3aed', 512),
      transparent: true,
      opacity: 0,
      depthWrite: false,
      polygonOffset: true,
      polygonOffsetFactor: -1,
      polygonOffsetUnits: -1,
    })
  );
  sasukeCraterDecal.rotation.x = -Math.PI / 2;
  sasukeCraterDecal.visible = false;
  group.add(sasukeCraterDecal);

  return {
    style: 'sasuke_indras_arrow',
    group,
    sasukeStormDome,
    sasukeSkyEye,
    sasukeSusanoo,
    sasukeSusanooWings,
    sasukeBowGroup,
    sasukeArrow,
    sasukeCloudBolts,
    sasukeImpactPillar,
    sasukeImpactDome,
    sasukeAmaterasuFlames,
    sasukeShockRings,
    sasukeGroundBolts,
    sasukeCraterDecal,
    dispose: () => disposeGroup(group),
  };
}

// =============================================================================
// 3. ANOS VOLDIGOAD — Demon Magic Circles -> Chaotic Eyes -> Venuzdonoa -> Egil Grone Angdroa
// =============================================================================
function buildAnosEgilRig(): Batch8PropRig {
  const group = new THREE.Group();
  const smokeTex = createSoftSmokeTexture(256);
  const flareTex = createRadialGlowTexture('#fda4af', '#7f1d1d', 256);

  const anosSkyDome = new THREE.Mesh(
    new THREE.SphereGeometry(52, 32, 24),
    createVolumetricCloudDomeMaterial('#090105', '#3b0712', '#ef4444')
  );
  anosSkyDome.visible = false;
  group.add(anosSkyDome);

  // 3 towering concentric Demon King Magic Circles (ground + upright behind Anos + overhead)
  const anosMagicCircles: THREE.Mesh[] = [];
  const circleSpecs = [
    { r: 8.5, y: 0.16, z: 0, rx: -Math.PI / 2, p: '#dc2626', a: '#fbbf24' },
    { r: 5.2, y: 3.1, z: -2.2, rx: 0, p: '#ef4444', a: '#c084fc' },
    { r: 10.5, y: 12.8, z: 0, rx: Math.PI / 2, p: '#9333ea', a: '#f43f5e' },
  ];
  circleSpecs.forEach(spec => {
    const tex = createDemonRuneCircleTexture(spec.p, spec.a);
    const disc = new THREE.Mesh(
      new THREE.PlaneGeometry(spec.r * 2, spec.r * 2),
      new THREE.MeshBasicMaterial({
        map: tex,
        transparent: true,
        opacity: 0,
        blending: THREE.AdditiveBlending,
        side: THREE.DoubleSide,
        depthWrite: false,
      })
    );
    disc.position.set(0, spec.y, spec.z);
    disc.rotation.x = spec.rx;
    disc.visible = false;
    group.add(disc);
    anosMagicCircles.push(disc);
  });

  // Twin Chaotic Eyes of Destruction glowing menacingly behind Anos
  const anosChaoticEyes = new THREE.Group();
  const eyeTex = createChaoticEyeTexture();
  for (const side of [-1, 1]) {
    const eye = new THREE.Mesh(
      new THREE.PlaneGeometry(3.6, 2.2),
      new THREE.MeshBasicMaterial({
        map: eyeTex,
        transparent: true,
        opacity: 0,
        blending: THREE.AdditiveBlending,
        side: THREE.DoubleSide,
        depthWrite: false,
      })
    );
    eye.position.set(side * 2.9, 4.6, -2.0);
    anosChaoticEyes.add(eye);
  }
  anosChaoticEyes.visible = false;
  group.add(anosChaoticEyes);

  // Venuzdonoa — Abolisher of Reason (obsidian + glowing crimson blood-rune fuller greatsword)
  const anosVenuzdonoa = new THREE.Group();
  const blade = new THREE.Mesh(
    new THREE.BoxGeometry(0.42, 6.2, 0.14),
    new THREE.MeshStandardMaterial({
      color: '#09090b',
      emissive: '#991b1b',
      emissiveIntensity: 0.95,
      roughness: 0.15,
      metalness: 0.94,
    })
  );
  blade.position.y = 3.2;
  const bladeTip = new THREE.Mesh(
    new THREE.ConeGeometry(0.32, 1.1, 4),
    new THREE.MeshStandardMaterial({ color: '#09090b', emissive: '#dc2626', emissiveIntensity: 0.9, metalness: 0.95, roughness: 0.12 })
  );
  bladeTip.position.y = 6.8;
  bladeTip.rotation.y = Math.PI / 4;
  bladeTip.scale.set(1.0, 1.0, 0.35);
  const bloodGroove = new THREE.Mesh(
    new THREE.BoxGeometry(0.11, 5.7, 0.18),
    makeAdditive('#fda4af', 0.92)
  );
  bloodGroove.position.y = 3.1;
  const bladeEdge = new THREE.Mesh(
    new THREE.BoxGeometry(0.58, 6.4, 0.08),
    makeAdditive('#a855f7', 0.8)
  );
  bladeEdge.position.y = 3.2;
  const guard = new THREE.Mesh(
    new THREE.BoxGeometry(1.75, 0.34, 0.42),
    new THREE.MeshStandardMaterial({ color: '#450a0a', emissive: '#ef4444', emissiveIntensity: 0.8, metalness: 0.9, roughness: 0.25 })
  );
  guard.position.y = 0.05;
  const hilt = new THREE.Mesh(
    new THREE.CylinderGeometry(0.11, 0.13, 1.55, 8),
    new THREE.MeshStandardMaterial({ color: '#18181b', roughness: 0.55, metalness: 0.6 })
  );
  hilt.position.y = -0.78;
  anosVenuzdonoa.add(blade, bladeTip, bloodGroove, bladeEdge, guard, hilt);
  anosVenuzdonoa.visible = false;
  group.add(anosVenuzdonoa);

  // 12 crystalline "law/reason" shards shattered by Venuzdonoa
  const anosLawShards: THREE.Mesh[] = [];
  const shardGeo = new THREE.OctahedronGeometry(0.45, 0);
  for (let i = 0; i < 12; i++) {
    const s = new THREE.Mesh(shardGeo, makeAdditive(i % 2 === 0 ? '#f43f5e' : '#c084fc', 0));
    s.userData.ang = (i / 12) * Math.PI * 2;
    s.userData.rad = 2.4 + (i % 3) * 1.4;
    s.userData.h = 1.4 + (i % 4) * 0.85;
    s.visible = false;
    group.add(s);
    anosLawShards.push(s);
  }

  // Egil Grone Angdroa — colossal obsidian-and-hellfire black sun
  const anosBlackSun = new THREE.Mesh(
    new THREE.SphereGeometry(2.3, 32, 24),
    createSolarPlasmaMaterial('#140008', '#ef4444', '#fbbf24')
  );
  const sunCore = new THREE.Mesh(
    new THREE.SphereGeometry(1.75, 24, 18),
    new THREE.MeshBasicMaterial({ color: '#050004' })
  );
  anosBlackSun.add(sunCore);
  anosBlackSun.visible = false;
  group.add(anosBlackSun);

  const anosSunFlare = new THREE.Sprite(
    new THREE.SpriteMaterial({
      map: flareTex,
      transparent: true,
      opacity: 0,
      blending: THREE.AdditiveBlending,
      depthWrite: false,
    })
  );
  anosSunFlare.visible = false;
  group.add(anosSunFlare);

  const anosSunRings: THREE.Mesh[] = [];
  for (let i = 0; i < 3; i++) {
    const r = new THREE.Mesh(
      new THREE.TorusGeometry(3.1 + i * 0.85, 0.14, 10, 44),
      makeAdditive(i % 2 === 0 ? '#fbbf24' : '#f43f5e', 0)
    );
    r.visible = false;
    group.add(r);
    anosSunRings.push(r);
  }

  // Twin crossed volumetric reality-cleave slash planes
  const anosCrossSlashes: THREE.Mesh[] = [];
  for (let i = 0; i < 2; i++) {
    const slash = new THREE.Mesh(
      new THREE.PlaneGeometry(25, 1.75),
      createVolumetricSlashMaterial(i === 0 ? '#fda4af' : '#f5d0fe', i === 0 ? '#e11d48' : '#a855f7')
    );
    slash.rotation.z = i === 0 ? 0.42 : -0.42;
    slash.visible = false;
    group.add(slash);
    anosCrossSlashes.push(slash);
  }

  const anosApocalypseDome = new THREE.Mesh(
    new THREE.SphereGeometry(1, 32, 24),
    createSolarPlasmaMaterial('#090005', '#dc2626', '#fbbf24')
  );
  anosApocalypseDome.visible = false;
  group.add(anosApocalypseDome);

  const anosShockRings: THREE.Mesh[] = [];
  for (let i = 0; i < 6; i++) {
    const ring = new THREE.Mesh(
      new THREE.TorusGeometry(2.2 + i * 1.1, 0.22, 12, 48).rotateX(Math.PI / 2),
      createShockwaveRingMaterial('#fbbf24', '#ef4444')
    );
    ring.visible = false;
    group.add(ring);
    anosShockRings.push(ring);
  }

  const anosHellBolts: THREE.Mesh[] = [];
  for (let i = 0; i < 12; i++) {
    const a = (i / 12) * Math.PI * 2;
    const bolt = new THREE.Mesh(
      createJaggedLightningGeometry(
        new THREE.Vector3(Math.cos(a) * 1.4, 2.2, Math.sin(a) * 1.4),
        new THREE.Vector3(Math.cos(a + 0.5) * 11, 0.6 + (i % 3) * 2.5, Math.sin(a + 0.5) * 11),
        12,
        1.2,
        0.13,
        i * 1.9
      ),
      makeAdditive(i % 2 === 0 ? '#fb7185' : '#c084fc', 0)
    );
    bolt.visible = false;
    group.add(bolt);
    anosHellBolts.push(bolt);
  }

  const anosEmbers: THREE.Sprite[] = [];
  for (let i = 0; i < 14; i++) {
    const sp = new THREE.Sprite(
      new THREE.SpriteMaterial({
        map: smokeTex,
        color: i % 2 === 0 ? '#f43f5e' : '#fbbf24',
        transparent: true,
        opacity: 0,
        blending: THREE.AdditiveBlending,
        depthWrite: false,
      })
    );
    sp.userData.ang = (i / 14) * Math.PI * 2;
    sp.userData.rad = 2.4 + (i % 4) * 2.2;
    sp.userData.h = 0.6 + (i % 5) * 1.4;
    sp.visible = false;
    group.add(sp);
    anosEmbers.push(sp);
  }

  const anosCraterDecal = new THREE.Mesh(
    new THREE.PlaneGeometry(24, 24),
    new THREE.MeshBasicMaterial({
      map: createGroundCraterDecalTexture('#ef4444', '#fbbf24', 512),
      transparent: true,
      opacity: 0,
      depthWrite: false,
      polygonOffset: true,
      polygonOffsetFactor: -1,
      polygonOffsetUnits: -1,
    })
  );
  anosCraterDecal.rotation.x = -Math.PI / 2;
  anosCraterDecal.visible = false;
  group.add(anosCraterDecal);

  return {
    style: 'anos_venuzdonoa_egil',
    group,
    anosSkyDome,
    anosMagicCircles,
    anosChaoticEyes,
    anosVenuzdonoa,
    anosLawShards,
    anosBlackSun,
    anosSunFlare,
    anosSunRings,
    anosCrossSlashes,
    anosApocalypseDome,
    anosShockRings,
    anosHellBolts,
    anosEmbers,
    anosCraterDecal,
    dispose: () => disposeGroup(group),
  };
}

// =============================================================================
// 4. ITACHI UCHIHA — Tsukuyomi Crimson Moon -> Crow Swarm -> Amaterasu -> Totsuka Blade
// =============================================================================
function createMangekyoSharinganTexture(): THREE.CanvasTexture {
  const size = 512;
  const c = document.createElement('canvas');
  c.width = size;
  c.height = size;
  const ctx = c.getContext('2d')!;
  const cx = size / 2;
  const cy = size / 2;
  ctx.clearRect(0, 0, size, size);

  const g = ctx.createRadialGradient(cx, cy, 10, cx, cy, size * 0.48);
  g.addColorStop(0, '#dc2626');
  g.addColorStop(0.55, '#991b1b');
  g.addColorStop(0.88, '#450a0a');
  g.addColorStop(1, 'rgba(0,0,0,0)');
  ctx.fillStyle = g;
  ctx.beginPath();
  ctx.arc(cx, cy, size * 0.48, 0, Math.PI * 2);
  ctx.fill();

  // Outer iris dark ring
  ctx.strokeStyle = '#09090b';
  ctx.lineWidth = 12;
  ctx.beginPath();
  ctx.arc(cx, cy, size * 0.43, 0, Math.PI * 2);
  ctx.stroke();

  // Inner circle
  ctx.lineWidth = 6;
  ctx.beginPath();
  ctx.arc(cx, cy, size * 0.14, 0, Math.PI * 2);
  ctx.stroke();

  // Itachi's 3-bladed Mangekyo pinwheel
  ctx.fillStyle = '#09090b';
  for (let i = 0; i < 3; i++) {
    const a = (i / 3) * Math.PI * 2 - Math.PI / 2;
    ctx.save();
    ctx.translate(cx, cy);
    ctx.rotate(a);
    ctx.beginPath();
    ctx.moveTo(0, -size * 0.06);
    ctx.bezierCurveTo(size * 0.24, -size * 0.12, size * 0.38, -size * 0.3, size * 0.36, -size * 0.02);
    ctx.bezierCurveTo(size * 0.26, size * 0.14, size * 0.1, size * 0.08, 0, size * 0.06);
    ctx.closePath();
    ctx.fill();
    ctx.restore();
  }

  // Crimson core pupil dot
  ctx.fillStyle = '#ef4444';
  ctx.beginPath();
  ctx.arc(cx, cy, size * 0.042, 0, Math.PI * 2);
  ctx.fill();

  const tex = new THREE.CanvasTexture(c);
  tex.colorSpace = THREE.SRGBColorSpace;
  return tex;
}

function buildItachiTsukuyomiRig(): Batch8PropRig {
  const group = new THREE.Group();

  // Inverted Blood-Red Tsukuyomi Genjutsu Sky Dome
  const itachiSkyDome = new THREE.Mesh(
    new THREE.SphereGeometry(52, 32, 24),
    createVolumetricCloudDomeMaterial('#120003', '#450a0a', '#dc2626')
  );
  itachiSkyDome.visible = false;
  group.add(itachiSkyDome);

  // Colossal Crimson Tsukuyomi Full Moon
  const itachiBloodMoon = new THREE.Mesh(
    new THREE.SphereGeometry(6.8, 28, 20),
    createSolarPlasmaMaterial('#fca5a5', '#dc2626', '#450a0a')
  );
  itachiBloodMoon.position.set(0, 18.5, -18.0);
  itachiBloodMoon.visible = false;
  group.add(itachiBloodMoon);

  // Giant Rotating Overhead Mangekyo Sharingan Eye Sigil
  const itachiMangekyoEye = new THREE.Mesh(
    new THREE.CircleGeometry(9.2, 48),
    new THREE.MeshBasicMaterial({
      map: createMangekyoSharinganTexture(),
      transparent: true,
      opacity: 0,
      blending: THREE.AdditiveBlending,
      side: THREE.DoubleSide,
      depthWrite: false,
    })
  );
  itachiMangekyoEye.rotation.x = Math.PI / 2;
  itachiMangekyoEye.position.set(0, 16.5, 0);
  itachiMangekyoEye.visible = false;
  group.add(itachiMangekyoEye);

  // 18 Articulated Flapping Obsidian Sharingan Crows
  const itachiCrows: THREE.Group[] = [];
  const crowMat = new THREE.MeshStandardMaterial({
    color: '#09090b',
    emissive: '#450a0a',
    emissiveIntensity: 0.4,
    roughness: 0.45,
  });
  const crowEyeMat = new THREE.MeshBasicMaterial({ color: '#ef4444' });
  const bodyGeo = new THREE.ConeGeometry(0.14, 0.56, 6);
  bodyGeo.rotateX(Math.PI / 2);
  const wingGeo = new THREE.BoxGeometry(0.56, 0.03, 0.24);
  wingGeo.translate(0.28, 0, 0);

  for (let i = 0; i < 18; i++) {
    const crow = new THREE.Group();
    const cBody = new THREE.Mesh(bodyGeo, crowMat);
    const lWing = new THREE.Mesh(wingGeo, crowMat);
    lWing.position.set(0.05, 0.02, 0);
    const rWing = new THREE.Mesh(wingGeo, crowMat);
    rWing.scale.x = -1;
    rWing.position.set(-0.05, 0.02, 0);
    const lEye = new THREE.Mesh(new THREE.SphereGeometry(0.028, 6, 6), crowEyeMat);
    lEye.position.set(-0.05, 0.05, 0.22);
    const rEye = lEye.clone();
    rEye.position.x = 0.05;
    crow.add(cBody, lWing, rWing, lEye, rEye);
    crow.userData = {
      lWing,
      rWing,
      ang: (i / 18) * Math.PI * 2,
      rad: 2.0 + (i % 4) * 1.4,
      height: 1.2 + (i % 5) * 0.9,
      flapPhase: i * 0.85,
    };
    crow.visible = false;
    group.add(crow);
    itachiCrows.push(crow);
  }

  // Vermilion-Orange Armored Susanoo Avatar + Yata Mirror Shield + Sword of Totsuka
  const itachiSusanoo = new THREE.Group();
  const susBodyMat = new THREE.MeshStandardMaterial({
    color: '#c2410c',
    emissive: '#ea580c',
    emissiveIntensity: 1.4,
    transparent: true,
    opacity: 0.72,
    roughness: 0.25,
    metalness: 0.5,
  });
  const susFlameMat = new THREE.MeshBasicMaterial({
    color: '#fb923c',
    transparent: true,
    opacity: 0.88,
    blending: THREE.AdditiveBlending,
    depthWrite: false,
  });

  const susTorso = new THREE.Mesh(new THREE.CylinderGeometry(2.35, 1.7, 4.9, 10), susBodyMat);
  susTorso.position.y = 4.4;
  for (let rib = 0; rib < 3; rib++) {
    const ribArc = new THREE.Mesh(new THREE.TorusGeometry(2.1 - rib * 0.2, 0.14, 8, 24), susFlameMat);
    ribArc.rotation.x = Math.PI / 2;
    ribArc.position.set(0, 4.6 - rib * 0.82, 0.14);
    itachiSusanoo.add(ribArc);
  }
  for (const side of [-1, 1]) {
    const pauldron = new THREE.Mesh(new THREE.CylinderGeometry(0.78, 1.6, 2.4, 6), susBodyMat);
    pauldron.position.set(side * 2.85, 6.4, 0);
    pauldron.rotation.z = -side * 0.68;
    itachiSusanoo.add(pauldron);
  }
  const susHead = new THREE.Mesh(new THREE.DodecahedronGeometry(1.3, 1), susBodyMat);
  susHead.position.set(0, 7.8, 0.22);
  const tenguNose = new THREE.Mesh(new THREE.ConeGeometry(0.24, 0.9, 6), susFlameMat);
  tenguNose.rotation.x = Math.PI / 2;
  tenguNose.position.set(0, 7.7, 1.55);
  const susEyeMat = new THREE.MeshBasicMaterial({ color: '#fef08a' });
  const sEyeL = new THREE.Mesh(new THREE.SphereGeometry(0.2, 8, 8), susEyeMat);
  sEyeL.position.set(-0.44, 7.9, 1.22);
  const sEyeR = sEyeL.clone();
  sEyeR.position.x = 0.44;
  itachiSusanoo.add(susTorso, susHead, tenguNose, sEyeL, sEyeR);

  // Yata Mirror (Left-arm octagram shield)
  const itachiYataMirror = new THREE.Group();
  itachiYataMirror.position.set(-3.4, 5.2, 1.8);
  const mirrorDisc = new THREE.Mesh(
    new THREE.CylinderGeometry(2.1, 2.1, 0.28, 8),
    createSolarPlasmaMaterial('#ffffff', '#fb923c', '#9a3412')
  );
  mirrorDisc.rotation.x = Math.PI / 2;
  const mirrorRim = new THREE.Mesh(
    new THREE.TorusGeometry(2.15, 0.16, 8, 24),
    makeAdditive('#fde047', 0.9)
  );
  itachiYataMirror.add(mirrorDisc, mirrorRim);
  itachiSusanoo.add(itachiYataMirror);

  // Sword of Totsuka (Right-arm gourd-forged ethereal flame sealing blade)
  const itachiTotsukaBlade = new THREE.Group();
  itachiTotsukaBlade.position.set(3.2, 5.4, 1.6);
  const gourd = new THREE.Mesh(
    new THREE.SphereGeometry(0.65, 14, 12),
    makeAdditive('#f97316', 0.85)
  );
  const bladeMesh = new THREE.Mesh(
    new THREE.ConeGeometry(0.62, 8.6, 6),
    createEnergyBeamMaterial('#fef08a', '#ea580c')
  );
  bladeMesh.position.y = 4.6;
  const bladeCore = new THREE.Mesh(
    new THREE.ConeGeometry(0.28, 8.2, 6),
    makeAdditive('#ffffff', 0.96)
  );
  bladeCore.position.y = 4.4;
  itachiTotsukaBlade.add(gourd, bladeMesh, bladeCore);
  itachiSusanoo.add(itachiTotsukaBlade);

  itachiSusanoo.visible = false;
  group.add(itachiSusanoo);

  // 10 Black Amaterasu Flame Pillars erupting around the targets
  const itachiAmaterasuPillars: THREE.Mesh[] = [];
  for (let i = 0; i < 10; i++) {
    const pillar = new THREE.Mesh(
      new THREE.ConeGeometry(0.85, 5.2 + (i % 3) * 1.4, 8),
      createSolarPlasmaMaterial('#020617', '#dc2626', '#09090b')
    );
    pillar.userData.ang = (i / 10) * Math.PI * 2;
    pillar.userData.rad = 2.4 + (i % 3) * 2.2;
    pillar.visible = false;
    group.add(pillar);
    itachiAmaterasuPillars.push(pillar);
  }

  // Twin Totsuka Crescent Sealing Slashes
  const itachiSlashArcs: THREE.Mesh[] = [];
  for (let i = 0; i < 2; i++) {
    const arc = new THREE.Mesh(
      new THREE.PlaneGeometry(24, 2.0),
      createVolumetricSlashMaterial('#fef08a', i === 0 ? '#ea580c' : '#dc2626')
    );
    arc.rotation.z = i === 0 ? 0.36 : -0.36;
    arc.visible = false;
    group.add(arc);
    itachiSlashArcs.push(arc);
  }

  const itachiShockRings: THREE.Mesh[] = [];
  for (let i = 0; i < 5; i++) {
    const ring = new THREE.Mesh(
      new THREE.TorusGeometry(2.0 + i * 1.15, 0.2, 12, 48).rotateX(Math.PI / 2),
      createShockwaveRingMaterial('#fde047', '#dc2626')
    );
    ring.visible = false;
    group.add(ring);
    itachiShockRings.push(ring);
  }

  const itachiCraterDecal = new THREE.Mesh(
    new THREE.PlaneGeometry(24, 24),
    new THREE.MeshBasicMaterial({
      map: createGroundCraterDecalTexture('#dc2626', '#f97316', 512),
      transparent: true,
      opacity: 0,
      depthWrite: false,
      polygonOffset: true,
      polygonOffsetFactor: -1,
      polygonOffsetUnits: -1,
    })
  );
  itachiCraterDecal.rotation.x = -Math.PI / 2;
  itachiCraterDecal.visible = false;
  group.add(itachiCraterDecal);

  return {
    style: 'itachi_tsukuyomi',
    group,
    itachiSkyDome,
    itachiBloodMoon,
    itachiMangekyoEye,
    itachiCrows,
    itachiSusanoo,
    itachiYataMirror,
    itachiTotsukaBlade,
    itachiAmaterasuPillars,
    itachiSlashArcs,
    itachiShockRings,
    itachiCraterDecal,
    dispose: () => disposeGroup(group),
  };
}

export function buildBatch8PropRig(style: string): Batch8PropRig | null {
  if (style === 'garou_cosmic_fear') return buildGarouCosmicRig();
  if (style === 'sasuke_indras_arrow') return buildSasukeIndraRig();
  if (style === 'anos_venuzdonoa_egil') return buildAnosEgilRig();
  if (style === 'itachi_tsukuyomi') return buildItachiTsukuyomiRig();
  return null;
}

export function updateBatch8PropRig(
  rig: Batch8PropRig,
  elapsed: number,
  duration: number,
  origin: THREE.Vector3,
  fwd: THREE.Vector3,
  right: THREE.Vector3,
  heroOffsetY: number,
  targetWorldPts: THREE.Vector3[],
  heroOffsetX = 0,
  heroOffsetZ = 0
) {
  rig.group.position.set(origin.x, origin.y, origin.z);
  const yaw = Math.atan2(fwd.x, fwd.z);
  const centerLocal =
    targetWorldPts.length > 0
      ? targetWorldPts
          .reduce((acc, p) => acc.add(p), _tmpV.set(0, 0, 0))
          .divideScalar(targetWorldPts.length)
          .sub(origin)
      : _tmpV.copy(fwd).multiplyScalar(9.5);

  if (rig.style === 'garou_cosmic_fear') {
    const t = elapsed;
    const waterOn = t < 2.2;
    const cosmicOn = t >= 1.3 && t < duration - 0.15;
    const holeOn = t >= 3.1 && t < 4.7;
    const burstOn = t >= 4.6 && t < 6.4;

    if (rig.garouCosmicDome) {
      rig.garouCosmicDome.visible = cosmicOn;
      if (cosmicOn) {
        const m = rig.garouCosmicDome.material as THREE.ShaderMaterial;
        m.uniforms.uTime.value = t * 0.85;
        const fade = t < 2.2 ? (t - 1.3) / 0.9 : t > duration - 1.1 ? Math.max(0, (duration - t) / 1.1) : 1;
        m.uniforms.uOpacity.value = 0.88 * fade;
      }
    }

    rig.garouWaterRibbons?.forEach((rb, i) => {
      rb.visible = waterOn;
      if (waterOn) {
        rb.position.set(heroOffsetX, heroOffsetY, heroOffsetZ);
        rb.rotation.y = t * (3.8 + i * 0.55) + i * 1.1;
        const fade = t < 1.55 ? Math.min(1, t / 0.45) : Math.max(0, 1 - (t - 1.55) / 0.65);
        const wm = rb.material as THREE.ShaderMaterial;
        wm.uniforms.uTime.value = t * 2.2 + i;
        wm.uniforms.uOpacity.value = 0.88 * fade;
      }
    });

    if (rig.garouGalaxyHalo) {
      rig.garouGalaxyHalo.visible = cosmicOn;
      if (cosmicOn) {
        rig.garouGalaxyHalo.position.set(
          heroOffsetX - fwd.x * 1.1,
          2.2 + heroOffsetY,
          heroOffsetZ - fwd.z * 1.1
        );
        rig.garouGalaxyHalo.rotation.set(0, yaw, t * 1.4);
        const s = 0.55 + Math.min(1, (t - 1.3) / 0.9) * 0.85;
        rig.garouGalaxyHalo.scale.setScalar(s);
      }
    }

    rig.garouFissionOrbs?.forEach((orb, i) => {
      const show = t >= 1.8 && t < 4.7;
      orb.visible = show;
      if (show) {
        const pull = t >= 3.2 ? THREE.MathUtils.clamp((t - 3.2) / 1.3, 0, 1) : 0;
        const a = t * 2.8 + (i / 6) * Math.PI * 2;
        const r = THREE.MathUtils.lerp(3.2, 0.2, pull);
        orb.position.set(
          heroOffsetX + Math.cos(a) * r + fwd.x * pull * 3.0,
          1.8 + heroOffsetY + Math.sin(t * 3 + i) * 0.65,
          heroOffsetZ + Math.sin(a) * r + fwd.z * pull * 3.0
        );
        const m = orb.material as THREE.ShaderMaterial;
        m.uniforms.uTime.value = t * 2.4 + i;
        m.uniforms.uOpacity.value = 0.95 * (1 - pull * 0.65);
      }
    });

    if (rig.garouBlackHoleCore) {
      rig.garouBlackHoleCore.visible = holeOn;
      if (holeOn) {
        const p = THREE.MathUtils.clamp((t - 3.1) / 1.4, 0, 1);
        rig.garouBlackHoleCore.position.set(fwd.x * 3.2, 2.4, fwd.z * 3.2);
        rig.garouBlackHoleCore.scale.setScalar(0.3 + p * 1.45);
        if (rig.garouBlackHoleRing) {
          rig.garouBlackHoleRing.rotation.set(t * 4.5, yaw, t * 2.8);
          (rig.garouBlackHoleRing.material as THREE.MeshBasicMaterial).opacity = 0.92 * Math.min(1, p * 2.2);
        }
      }
    }

    if (rig.garouLensFlare) {
      const fOn = holeOn || burstOn;
      rig.garouLensFlare.visible = fOn;
      if (fOn) {
        rig.garouLensFlare.position.set(fwd.x * 3.2, 2.4, fwd.z * 3.2);
        const s = holeOn ? 4.5 + (t - 3.1) * 3.5 : Math.max(1, 13 - (t - 4.6) * 5.2);
        rig.garouLensFlare.scale.setScalar(s);
        rig.garouLensFlare.material.opacity = holeOn ? 0.78 : Math.max(0, (1 - (t - 4.6) / 1.8) * 0.92);
      }
    }

    if (rig.garouGammaBeams) {
      rig.garouGammaBeams.visible = burstOn;
      if (burstOn) {
        const bp = (t - 4.6) / 1.8;
        rig.garouGammaBeams.position.set(fwd.x * 3.2, 2.4, fwd.z * 3.2);
        rig.garouGammaBeams.rotation.y = yaw;
        const rScale = 0.55 + Math.sin(Math.min(1, bp * 3.2) * Math.PI * 0.5) * 1.35;
        rig.garouGammaBeams.scale.set(rScale, rScale, Math.min(1, bp * 4.5));
        const opFade = bp < 0.55 ? 1 : Math.max(0, 1 - (bp - 0.55) / 0.45);
        rig.garouGammaBeams.children.forEach((child, idx) => {
          const base = idx === 0 ? 0.98 : idx === 1 ? 0.72 : 0.48;
          const bm = (child as THREE.Mesh).material as THREE.ShaderMaterial;
          bm.uniforms.uTime.value = t * 3.2 + idx * 0.4;
          bm.uniforms.uOpacity.value = base * opFade;
        });
      }
    }

    if (rig.garouSupernovaDome) {
      rig.garouSupernovaDome.visible = burstOn;
      if (burstOn) {
        const bp = (t - 4.6) / 1.8;
        rig.garouSupernovaDome.position.set(fwd.x * 3.2, 2.4, fwd.z * 3.2);
        rig.garouSupernovaDome.scale.setScalar(0.8 + bp * 15.5);
        const m = rig.garouSupernovaDome.material as THREE.ShaderMaterial;
        m.uniforms.uTime.value = t * 3.5;
        m.uniforms.uOpacity.value = Math.max(0, (1 - bp) * 0.88);
      }
    }

    if (rig.garouCraterDecal) {
      rig.garouCraterDecal.visible = burstOn;
      if (burstOn) {
        const bp = (t - 4.6) / 1.8;
        rig.garouCraterDecal.position.set(fwd.x * 3.2, 0.08, fwd.z * 3.2);
        rig.garouCraterDecal.scale.setScalar(0.5 + Math.min(1, bp * 3.5) * 0.75);
        (rig.garouCraterDecal.material as THREE.MeshBasicMaterial).opacity = Math.max(0, (1 - bp * 0.8) * 0.92);
      }
    }

    rig.garouShockRings?.forEach((ring, i) => {
      const rp = (t - (4.6 + i * 0.1)) / 1.45;
      ring.visible = rp > 0 && rp < 1;
      if (ring.visible) {
        ring.position.set(fwd.x * (3.2 + rp * 12), 2.4, fwd.z * (3.2 + rp * 12));
        ring.rotation.set(0, yaw, t * 2 + i);
        ring.scale.setScalar(0.8 + rp * 3.6);
        const rm = ring.material as THREE.ShaderMaterial;
        rm.uniforms.uTime.value = t * 3.5 + i;
        rm.uniforms.uOpacity.value = Math.max(0, (1 - rp) * 0.94);
      }
    });

    rig.garouCosmicBolts?.forEach((bolt, i) => {
      bolt.visible = t >= 3.2 && t < 6.1;
      if (bolt.visible) {
        bolt.rotation.y = Math.floor(t * 14) * 0.38 + i * 0.2;
        const fade = t > 5.2 ? Math.max(0, 1 - (t - 5.2) / 0.9) : 1;
        (bolt.material as THREE.MeshBasicMaterial).opacity = 0.88 * fade;
      }
    });

    rig.garouDebris?.forEach((d, i) => {
      d.visible = cosmicOn;
      if (cosmicOn) {
        const a = d.userData.ang + t * 0.85;
        const r = d.userData.rad + (burstOn ? (t - 4.6) * 5.2 : 0);
        d.position.set(Math.cos(a) * r, d.userData.h + Math.sin(t * 2 + i) * 0.45, Math.sin(a) * r);
        d.rotation.set(t * 1.6 + i, t * 2.1, i);
      }
    });
    return;
  }

  if (rig.style === 'sasuke_indras_arrow') {
    const t = elapsed;
    const stormOn = t < duration - 0.15;
    const susanooOn = t >= 1.1 && t < duration - 0.25;
    const chargeOn = t >= 2.8 && t < 4.85;
    const fireOn = t >= 4.8 && t < 5.7;
    const impactOn = t >= 5.25 && t < duration - 0.1;

    if (rig.sasukeStormDome) {
      rig.sasukeStormDome.visible = stormOn;
      const fade = t < 0.8 ? t / 0.8 : t > duration - 1.1 ? Math.max(0, (duration - t) / 1.1) : 1;
      const sm = rig.sasukeStormDome.material as THREE.ShaderMaterial;
      sm.uniforms.uTime.value = t * 1.3;
      sm.uniforms.uOpacity.value = 0.86 * fade;
    }

    if (rig.sasukeSkyEye) {
      rig.sasukeSkyEye.visible = stormOn;
      rig.sasukeSkyEye.rotation.z = t * 0.45;
      const fade = t < 1.1 ? t / 1.1 : t > duration - 1.2 ? Math.max(0, (duration - t) / 1.2) : 1;
      (rig.sasukeSkyEye.material as THREE.MeshBasicMaterial).opacity = 0.85 * fade;
      rig.sasukeSkyEye.scale.setScalar(0.65 + Math.min(1, t / 1.4) * 0.55);
    }

    if (rig.sasukeSusanoo) {
      rig.sasukeSusanoo.visible = susanooOn;
      if (susanooOn) {
        const rise = THREE.MathUtils.clamp((t - 1.1) / 0.9, 0, 1);
        const fade = t > duration - 1.2 ? Math.max(0, (duration - t) / 1.2) : 1;
        rig.sasukeSusanoo.position.set(
          heroOffsetX - fwd.x * 1.4,
          heroOffsetY - (1 - rise) * 4.5,
          heroOffsetZ - fwd.z * 1.4
        );
        rig.sasukeSusanoo.rotation.y = yaw;
        rig.sasukeSusanoo.scale.setScalar(0.85 + rise * 0.35 + (1 - fade) * 0.08);
        rig.sasukeSusanooWings?.forEach((w, idx) => {
          const s = idx === 0 ? -1 : 1;
          w.rotation.y = s * (0.18 + Math.sin(t * 2.8) * 0.08);
        });
      }
    }

    if (rig.sasukeArrow) {
      const showArrow = chargeOn || fireOn;
      rig.sasukeArrow.visible = showArrow;
      if (chargeOn) {
        const cp = (t - 2.8) / 2.0;
        rig.sasukeArrow.position.set(fwd.x * 2.4, 5.6 + heroOffsetY, fwd.z * 2.4);
        rig.sasukeArrow.rotation.set(0.18, yaw, 0);
        rig.sasukeArrow.scale.setScalar(0.45 + cp * 0.85);
      } else if (fireOn) {
        const fp = (t - 4.8) / 0.55;
        _tmpV2.set(fwd.x * 2.4, 5.6, fwd.z * 2.4).lerp(centerLocal, Math.min(1, fp));
        rig.sasukeArrow.position.copy(_tmpV2);
        rig.sasukeArrow.lookAt(origin.x + centerLocal.x, origin.y + 1.0, origin.z + centerLocal.z);
        rig.sasukeArrow.scale.setScalar(1.3);
      }
      if (rig.sasukeArrow.visible) {
        const aura = rig.sasukeArrow.children[2] as THREE.Mesh | undefined;
        if (aura) {
          const am = aura.material as THREE.ShaderMaterial;
          if (am.uniforms?.uTime) am.uniforms.uTime.value = t * 3.8;
        }
      }
    }

    rig.sasukeCloudBolts?.forEach((bolt, i) => {
      bolt.visible = chargeOn;
      if (chargeOn) {
        bolt.rotation.y = Math.floor(t * 16) * 0.35 + i * 0.1;
        const flicker = Math.sin(t * 48 + i * 2.5) > -0.2 ? 1 : 0.3;
        (bolt.material as THREE.MeshBasicMaterial).opacity = 0.92 * flicker;
      }
    });

    if (rig.sasukeImpactPillar) {
      rig.sasukeImpactPillar.visible = impactOn;
      if (impactOn) {
        const ip = (t - 5.25) / (duration - 5.35);
        rig.sasukeImpactPillar.position.set(centerLocal.x, 16, centerLocal.z);
        rig.sasukeImpactPillar.scale.set(0.75 + Math.sin(Math.min(1, ip * 3) * Math.PI * 0.5) * 1.4, 1, 0.75 + ip * 0.8);
        const pm = rig.sasukeImpactPillar.material as THREE.ShaderMaterial;
        pm.uniforms.uTime.value = t * 3.5;
        pm.uniforms.uOpacity.value = Math.max(0, (1 - ip) * 0.9);
      }
    }

    if (rig.sasukeImpactDome) {
      rig.sasukeImpactDome.visible = impactOn;
      if (impactOn) {
        const ip = (t - 5.25) / (duration - 5.35);
        rig.sasukeImpactDome.position.set(centerLocal.x, 1.8, centerLocal.z);
        rig.sasukeImpactDome.scale.setScalar(0.9 + ip * 13.5);
        const m = rig.sasukeImpactDome.material as THREE.ShaderMaterial;
        m.uniforms.uTime.value = t * 3.8;
        m.uniforms.uOpacity.value = Math.max(0, (1 - ip) * 0.92);
      }
    }

    if (rig.sasukeCraterDecal) {
      rig.sasukeCraterDecal.visible = impactOn;
      if (impactOn) {
        const ip = (t - 5.25) / (duration - 5.35);
        rig.sasukeCraterDecal.position.set(centerLocal.x, 0.08, centerLocal.z);
        rig.sasukeCraterDecal.scale.setScalar(0.55 + Math.min(1, ip * 3.5) * 0.75);
        (rig.sasukeCraterDecal.material as THREE.MeshBasicMaterial).opacity = Math.max(0, (1 - ip * 0.8) * 0.94);
      }
    }

    rig.sasukeAmaterasuFlames?.forEach((fl, i) => {
      fl.visible = impactOn;
      if (impactOn) {
        const ip = (t - 5.25) / (duration - 5.35);
        const a = fl.userData.ang;
        const r = fl.userData.rad + ip * 3.5;
        fl.position.set(centerLocal.x + Math.cos(a) * r, 1.4 + Math.sin(t * 9 + i) * 0.4, centerLocal.z + Math.sin(a) * r);
        const fm = fl.material as THREE.ShaderMaterial;
        fm.uniforms.uTime.value = t * 3.2 + i;
        fm.uniforms.uOpacity.value = Math.max(0, (1 - ip * 0.8) * 0.92);
      }
    });

    rig.sasukeShockRings?.forEach((ring, i) => {
      const rp = (t - (5.25 + i * 0.12)) / 1.4;
      ring.visible = rp > 0 && rp < 1;
      if (ring.visible) {
        ring.position.set(centerLocal.x, 0.35 + i * 0.4, centerLocal.z);
        ring.scale.setScalar(0.8 + rp * 4.4);
        const rm = ring.material as THREE.ShaderMaterial;
        rm.uniforms.uTime.value = t * 3.5 + i;
        rm.uniforms.uOpacity.value = Math.max(0, (1 - rp) * 0.94);
      }
    });

    rig.sasukeGroundBolts?.forEach((bolt, i) => {
      bolt.visible = impactOn;
      if (impactOn) {
        const ip = (t - 5.25) / (duration - 5.35);
        bolt.position.set(centerLocal.x, 0.2, centerLocal.z);
        bolt.rotation.y = Math.floor(t * 14) * 0.4 + i * 0.1;
        (bolt.material as THREE.MeshBasicMaterial).opacity = Math.max(0, (1 - ip) * 0.94);
      }
    });
    return;
  }

  if (rig.style === 'itachi_tsukuyomi') {
    const t = elapsed;
    const skyOn = t < duration - 0.12;
    const crowsOn = t >= 0.35 && t < duration - 0.2;
    const susanooOn = t >= 1.45 && t < duration - 0.25;
    const amaterasuOn = t >= 3.1 && t < duration - 0.2;
    const sealOn = t >= 4.8 && t < duration - 0.1;

    if (rig.itachiSkyDome) {
      rig.itachiSkyDome.visible = skyOn;
      const fade = t < 0.7 ? t / 0.7 : t > duration - 1.1 ? Math.max(0, (duration - t) / 1.1) : 1;
      const sm = rig.itachiSkyDome.material as THREE.ShaderMaterial;
      sm.uniforms.uTime.value = t * 1.1;
      sm.uniforms.uOpacity.value = 0.88 * fade;
    }

    if (rig.itachiBloodMoon) {
      rig.itachiBloodMoon.visible = skyOn;
      rig.itachiBloodMoon.position.set(-fwd.x * 16.5, 17.5, -fwd.z * 16.5);
      const sm = rig.itachiBloodMoon.material as THREE.ShaderMaterial;
      sm.uniforms.uTime.value = t * 0.9;
      sm.uniforms.uOpacity.value = t > duration - 1.1 ? Math.max(0, (duration - t) / 1.1) : 0.94;
    }

    if (rig.itachiMangekyoEye) {
      rig.itachiMangekyoEye.visible = skyOn;
      rig.itachiMangekyoEye.rotation.z = t * 0.65;
      const fade = t < 0.9 ? t / 0.9 : t > duration - 1.1 ? Math.max(0, (duration - t) / 1.1) : 1;
      (rig.itachiMangekyoEye.material as THREE.MeshBasicMaterial).opacity = 0.88 * fade;
      rig.itachiMangekyoEye.scale.setScalar(0.6 + Math.min(1, t / 1.3) * 0.55);
    }

    rig.itachiCrows?.forEach((crow, i) => {
      crow.visible = crowsOn;
      if (crowsOn) {
        const rush = t >= 2.2 && t < 4.8 ? THREE.MathUtils.clamp((t - 2.2) / 1.6, 0, 1) : 0;
        const a = crow.userData.ang + t * (2.6 + (i % 3) * 0.45);
        const r = crow.userData.rad * (1 - rush * 0.25) + (t >= 4.8 ? (t - 4.8) * 3.8 : 0);
        const cx = THREE.MathUtils.lerp(heroOffsetX, centerLocal.x, rush) + Math.cos(a) * r;
        const cz = THREE.MathUtils.lerp(heroOffsetZ, centerLocal.z, rush) + Math.sin(a) * r;
        const cy = crow.userData.height + heroOffsetY + Math.sin(t * 5.2 + i) * 0.75;
        crow.position.set(cx, cy, cz);
        crow.rotation.y = -a;
        const flap = Math.sin(t * 19 + crow.userData.flapPhase) * 0.72;
        if (crow.userData.lWing) crow.userData.lWing.rotation.z = flap;
        if (crow.userData.rWing) crow.userData.rWing.rotation.z = -flap;
      }
    });

    if (rig.itachiSusanoo) {
      rig.itachiSusanoo.visible = susanooOn;
      if (susanooOn) {
        const rise = THREE.MathUtils.clamp((t - 1.45) / 0.85, 0, 1);
        const fade = t > duration - 1.2 ? Math.max(0, (duration - t) / 1.2) : 1;
        rig.itachiSusanoo.position.set(
          heroOffsetX - fwd.x * 1.4,
          heroOffsetY - (1 - rise) * 4.4,
          heroOffsetZ - fwd.z * 1.4
        );
        rig.itachiSusanoo.rotation.y = yaw;
        rig.itachiSusanoo.scale.setScalar((0.82 + rise * 0.32) * (0.4 + fade * 0.6));
        if (rig.itachiTotsukaBlade) {
          const swing = t >= 4.65 && t < 5.45 ? THREE.MathUtils.clamp((t - 4.65) / 0.45, 0, 1) : 0;
          rig.itachiTotsukaBlade.rotation.x = THREE.MathUtils.lerp(-0.45, 1.35, swing);
          rig.itachiTotsukaBlade.rotation.z = THREE.MathUtils.lerp(-0.25, 0.45, swing);
        }
        if (rig.itachiYataMirror) {
          rig.itachiYataMirror.rotation.y = Math.sin(t * 2.2) * 0.15;
        }
      }
    }

    rig.itachiAmaterasuPillars?.forEach((fl, i) => {
      fl.visible = amaterasuOn;
      if (amaterasuOn) {
        const fade = t < 3.6 ? (t - 3.1) / 0.5 : t > duration - 1.0 ? Math.max(0, (duration - t) / 1.0) : 1;
        const a = fl.userData.ang + t * 0.25;
        const r = fl.userData.rad;
        fl.position.set(centerLocal.x + Math.cos(a) * r, 2.1 + Math.sin(t * 8 + i) * 0.35, centerLocal.z + Math.sin(a) * r);
        const fm = fl.material as THREE.ShaderMaterial;
        fm.uniforms.uTime.value = t * 3.4 + i;
        fm.uniforms.uOpacity.value = 0.94 * fade;
      }
    });

    rig.itachiSlashArcs?.forEach((sl, i) => {
      const sp = (t - 4.8) / 0.85;
      sl.visible = sp > 0 && sp < 1;
      if (sl.visible) {
        sl.position.set(centerLocal.x, 3.0, centerLocal.z);
        sl.rotation.y = yaw;
        sl.scale.set(0.55 + sp * 1.5, 1.25 - sp * 0.7, 1);
        const sm = sl.material as THREE.ShaderMaterial;
        sm.uniforms.uTime.value = t * 4.2 + i;
        sm.uniforms.uOpacity.value = Math.max(0, (1 - sp) * 0.98);
      }
    });

    rig.itachiShockRings?.forEach((ring, i) => {
      const rp = (t - (5.25 + i * 0.12)) / 1.45;
      ring.visible = rp > 0 && rp < 1;
      if (ring.visible) {
        ring.position.set(centerLocal.x, 0.35 + i * 0.4, centerLocal.z);
        ring.scale.setScalar(0.85 + rp * 4.5);
        const rm = ring.material as THREE.ShaderMaterial;
        rm.uniforms.uTime.value = t * 3.5 + i;
        rm.uniforms.uOpacity.value = Math.max(0, (1 - rp) * 0.95);
      }
    });

    if (rig.itachiCraterDecal) {
      rig.itachiCraterDecal.visible = sealOn;
      if (sealOn) {
        const bp = (t - 4.8) / Math.max(0.1, duration - 4.9);
        rig.itachiCraterDecal.position.set(centerLocal.x, 0.08, centerLocal.z);
        rig.itachiCraterDecal.scale.setScalar(0.55 + Math.min(1, bp * 3.2) * 0.78);
        (rig.itachiCraterDecal.material as THREE.MeshBasicMaterial).opacity = Math.max(0, (1 - bp * 0.8) * 0.94);
      }
    }
    return;
  }

  // Anos Voldigoad — Demon Circles -> Chaotic Eyes -> Venuzdonoa -> Egil Grone Angdroa
  const t = elapsed;
  const active = t < duration - 0.15;
  const eyesOn = t >= 1.3 && t < 5.6;
  const bladeOn = t >= 1.8 && t < 3.9;
  const sunOn = t >= 3.25 && t < 5.45;
  const blastOn = t >= 5.2 && t < duration - 0.1;

  if (rig.anosSkyDome) {
    rig.anosSkyDome.visible = active;
    const fade = t < 0.8 ? t / 0.8 : t > duration - 1.1 ? Math.max(0, (duration - t) / 1.1) : 1;
    const sm = rig.anosSkyDome.material as THREE.ShaderMaterial;
    sm.uniforms.uTime.value = t * 1.15;
    sm.uniforms.uOpacity.value = 0.86 * fade;
  }

  rig.anosMagicCircles?.forEach((mc, i) => {
    mc.visible = active;
    if (active) {
      mc.rotation.z = t * (i % 2 === 0 ? 0.55 : -0.75) + i * 1.1;
      const fade = t < 0.9 ? t / 0.9 : t > duration - 1.1 ? Math.max(0, (duration - t) / 1.1) : 1;
      (mc.material as THREE.MeshBasicMaterial).opacity = (i === 1 ? 0.9 : 0.76) * fade;
      if (i === 1) {
        mc.position.set(heroOffsetX - fwd.x * 2.2, 3.1 + heroOffsetY, heroOffsetZ - fwd.z * 2.2);
        mc.rotation.set(0, yaw, t * -0.7);
      }
    }
  });

  if (rig.anosChaoticEyes) {
    rig.anosChaoticEyes.visible = eyesOn;
    if (eyesOn) {
      rig.anosChaoticEyes.position.set(heroOffsetX - fwd.x * 2.0, heroOffsetY, heroOffsetZ - fwd.z * 2.0);
      rig.anosChaoticEyes.rotation.y = yaw;
      const ep = t < 2.1 ? (t - 1.3) / 0.8 : t > 4.9 ? Math.max(0, (5.6 - t) / 0.7) : 1;
      rig.anosChaoticEyes.children.forEach(c => {
        ((c as THREE.Mesh).material as THREE.MeshBasicMaterial).opacity = 0.94 * ep;
      });
    }
  }

  if (rig.anosVenuzdonoa) {
    rig.anosVenuzdonoa.visible = bladeOn;
    if (bladeOn) {
      const bp = (t - 1.8) / 2.1;
      rig.anosVenuzdonoa.position.set(
        heroOffsetX + right.x * 1.8 + fwd.x * (0.8 + bp * 1.8),
        2.2 + heroOffsetY,
        heroOffsetZ + right.z * 1.8 + fwd.z * (0.8 + bp * 1.8)
      );
      rig.anosVenuzdonoa.rotation.set(bp < 0.45 ? -0.4 : bp * 2.2, yaw, -0.35);
    }
  }

  rig.anosLawShards?.forEach((sh, i) => {
    const show = t >= 2.4 && t < 4.5;
    sh.visible = show;
    if (show) {
      const sp = (t - 2.4) / 2.1;
      const a = sh.userData.ang + sp * 1.2;
      const r = sh.userData.rad + sp * 4.5;
      sh.position.set(Math.cos(a) * r + fwd.x * 2.5, sh.userData.h + Math.sin(sp * Math.PI) * 1.6, Math.sin(a) * r + fwd.z * 2.5);
      sh.rotation.set(t * 4 + i, t * 5, i);
      (sh.material as THREE.MeshBasicMaterial).opacity = Math.max(0, (1 - sp) * 0.92);
    }
  });

  if (rig.anosBlackSun) {
    rig.anosBlackSun.visible = sunOn;
    if (sunOn) {
      const sp = (t - 3.25) / 2.2;
      const throwP = THREE.MathUtils.clamp((t - 4.75) / 0.55, 0, 1);
      _tmpV2.set(fwd.x * 1.8, 4.9 + heroOffsetY, fwd.z * 1.8).lerp(centerLocal.clone().add(_up), throwP);
      rig.anosBlackSun.position.copy(_tmpV2);
      const scale = 0.35 + Math.min(1, sp * 1.75) * 1.35;
      rig.anosBlackSun.scale.setScalar(scale);
      const m = rig.anosBlackSun.material as THREE.ShaderMaterial;
      m.uniforms.uTime.value = t * 2.6;
      m.uniforms.uOpacity.value = 0.96;
      if (rig.anosSunFlare) {
        rig.anosSunFlare.visible = true;
        rig.anosSunFlare.position.copy(_tmpV2);
        rig.anosSunFlare.scale.setScalar(8.5 * scale);
        rig.anosSunFlare.material.opacity = 0.88;
      }
      rig.anosSunRings?.forEach((r, idx) => {
        r.visible = true;
        r.position.copy(_tmpV2);
        r.rotation.set(t * (2.6 + idx), yaw + idx, t * 1.8);
        r.scale.setScalar(0.65 + sp * 0.7);
        (r.material as THREE.MeshBasicMaterial).opacity = 0.85;
      });
    }
  } else {
    if (rig.anosSunFlare) rig.anosSunFlare.visible = false;
    rig.anosSunRings?.forEach(r => (r.visible = false));
  }

  rig.anosCrossSlashes?.forEach((sl, i) => {
    const sp = (t - 5.15) / 0.9;
    sl.visible = sp > 0 && sp < 1;
    if (sl.visible) {
      sl.position.set(centerLocal.x, 3.2, centerLocal.z);
      sl.rotation.y = yaw;
      sl.scale.set(0.5 + sp * 1.6, 1.3 - sp * 0.75, 1);
      const sm = sl.material as THREE.ShaderMaterial;
      sm.uniforms.uTime.value = t * 4.5 + i;
      sm.uniforms.uOpacity.value = Math.max(0, (1 - sp) * 0.98);
    }
  });

  if (rig.anosApocalypseDome) {
    rig.anosApocalypseDome.visible = blastOn;
    if (blastOn) {
      const bp = (t - 5.2) / (duration - 5.3);
      rig.anosApocalypseDome.position.set(centerLocal.x, 1.8, centerLocal.z);
      rig.anosApocalypseDome.scale.setScalar(1.0 + bp * 16.5);
      const m = rig.anosApocalypseDome.material as THREE.ShaderMaterial;
      m.uniforms.uTime.value = t * 3.2;
      m.uniforms.uOpacity.value = Math.max(0, (1 - bp) * 0.92);
    }
  }

  if (rig.anosCraterDecal) {
    rig.anosCraterDecal.visible = blastOn;
    if (blastOn) {
      const bp = (t - 5.2) / (duration - 5.3);
      rig.anosCraterDecal.position.set(centerLocal.x, 0.08, centerLocal.z);
      rig.anosCraterDecal.scale.setScalar(0.55 + Math.min(1, bp * 3.5) * 0.78);
      (rig.anosCraterDecal.material as THREE.MeshBasicMaterial).opacity = Math.max(0, (1 - bp * 0.8) * 0.95);
    }
  }

  rig.anosShockRings?.forEach((ring, i) => {
    const rp = (t - (5.2 + i * 0.1)) / 1.45;
    ring.visible = rp > 0 && rp < 1;
    if (ring.visible) {
      ring.position.set(centerLocal.x, 0.3 + i * 0.45, centerLocal.z);
      ring.scale.setScalar(0.85 + rp * 4.8);
      const rm = ring.material as THREE.ShaderMaterial;
      rm.uniforms.uTime.value = t * 3.6 + i;
      rm.uniforms.uOpacity.value = Math.max(0, (1 - rp) * 0.95);
    }
  });

  rig.anosHellBolts?.forEach((bolt, i) => {
    bolt.visible = blastOn;
    if (blastOn) {
      const bp = (t - 5.2) / (duration - 5.3);
      bolt.position.set(centerLocal.x, 0.2, centerLocal.z);
      bolt.rotation.y = Math.floor(t * 14) * 0.36 + i * 0.15;
      (bolt.material as THREE.MeshBasicMaterial).opacity = Math.max(0, (1 - bp) * 0.95);
    }
  });

  rig.anosEmbers?.forEach((em, i) => {
    em.visible = active;
    if (active) {
      const a = em.userData.ang + t * 0.65;
      const r = em.userData.rad + (blastOn ? (t - 5.2) * 3.2 : 0);
      em.position.set(Math.cos(a) * r, em.userData.h + (t * 0.85 + i) % 5.0, Math.sin(a) * r);
      em.scale.setScalar(0.85 + Math.sin(t * 6 + i) * 0.25);
      em.material.opacity = 0.72 * (t > duration - 1.1 ? Math.max(0, (duration - t) / 1.1) : 1);
    }
  });
}
