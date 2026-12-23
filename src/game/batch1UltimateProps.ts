import * as THREE from 'three';
import {
  createEnergyBeamMaterial,
  createGroundCraterDecalTexture,
  createJaggedLightningGeometry,
  createRadialGlowTexture,
  createShockwaveRingMaterial,
  createSoftSmokeTexture,
  createSolarPlasmaMaterial,
  createVolumetricCloudDomeMaterial,
} from './realisticVfxShaders';

export interface Batch1PropRig {
  style:
    | 'serious_punch'
    | 'kamehameha'
    | 'saiyan_awakening'
    | 'hollow_purple'
    | 'black_flash'
    | 'omega_sovereign';
  group: THREE.Group;
  dispose: () => void;
  // Saitama: horizontal shock-cone + twin air-split pressure walls
  shockCone?: THREE.Mesh;
  shockRings?: THREE.Mesh[];
  // Goku Super Saiyan: golden flame pillar + orbiting boulders + vertical aura rings
  saiyanPillar?: THREE.Mesh;
  saiyanCore?: THREE.Mesh;
  saiyanRings?: THREE.Mesh[];
  floatingRocks?: Array<{ mesh: THREE.Mesh; baseAngle: number; radius: number; speed: number; baseY: number }>;
  // Gojo: Unlimited Void domain dome + Lapse Blue + Reversal Red + converging 200% Hollow Purple + lightning & debris
  blueOrb?: THREE.Mesh;
  blueHalo?: THREE.Mesh;
  redOrb?: THREE.Mesh;
  redHalo?: THREE.Mesh;
  purpleCore?: THREE.Mesh;
  purpleAura?: THREE.Mesh;
  voidRings?: THREE.Mesh[];
  voidDomainDome?: THREE.Mesh;
  voidStarStreaks?: THREE.Mesh[];
  purpleLightning?: THREE.Mesh[];
  purpleDebris?: THREE.Mesh[];
  purpleBeamTunnel?: THREE.Mesh;
  blueFlare?: THREE.Sprite;
  redFlare?: THREE.Sprite;
  purpleFlare?: THREE.Sprite;
  purpleCraterDecal?: THREE.Mesh;
  purpleMotes?: THREE.Points;
  // Yuji: black/crimson lightning spikes + Malevolent Shrine silhouette + sky dome + jagged lightning bolts + shock rings
  blackFlashSpikes?: THREE.Mesh[];
  blackCore?: THREE.Mesh;
  crimsonBurst?: THREE.Mesh;
  speedAfterimages?: THREE.Mesh[];
  yujiSkyDome?: THREE.Mesh;
  yujiShrine?: THREE.Group;
  yujiBolts?: THREE.Mesh[];
  yujiShockRings?: THREE.Mesh[];
  yujiDivergentRing?: THREE.Mesh;
  yujiCraterDecal?: THREE.Mesh;
  yujiDustSprites?: THREE.Sprite[];
  // Jais: rotating 15-sigil sovereign halo + overhead singularity + 6 orbital strike pillars
  sigilHalo?: THREE.Group;
  singularityCore?: THREE.Mesh;
  singularityShell?: THREE.Mesh;
  energyStreams?: THREE.Mesh[];
  orbitalPillars?: Array<{ mesh: THREE.Mesh; ring: THREE.Mesh; angle: number; radius: number }>;
}

function disposeGroup(group: THREE.Group) {
  const seenTex = new Set<THREE.Texture>();
  group.traverse(obj => {
    if (obj instanceof THREE.Mesh || obj instanceof THREE.Line || obj instanceof THREE.Points) {
      obj.geometry?.dispose();
      const mats = Array.isArray(obj.material) ? obj.material : [obj.material];
      mats.forEach(m => {
        if (!m) return;
        const map = (m as THREE.MeshBasicMaterial).map;
        if (map && !seenTex.has(map)) {
          seenTex.add(map);
          map.dispose();
        }
        m.dispose();
      });
    } else if (obj instanceof THREE.Sprite) {
      const mat = obj.material;
      if (mat.map && !seenTex.has(mat.map)) {
        seenTex.add(mat.map);
        mat.map.dispose();
      }
      mat.dispose();
    }
  });
}

function makeAdditiveBasic(color: string, opacity: number, doubleSide = true): THREE.MeshBasicMaterial {
  return new THREE.MeshBasicMaterial({
    color,
    transparent: true,
    opacity,
    blending: THREE.AdditiveBlending,
    side: doubleSide ? THREE.DoubleSide : THREE.FrontSide,
    depthWrite: false,
  });
}

const makeAdditive = makeAdditiveBasic;
const _tmpPos = new THREE.Vector3();

export function buildSaitamaShockConeRig(): Batch1PropRig {
  const group = new THREE.Group();

  // Giant supersonic Mach cone oriented along +Z (rotated toward forward beam direction at runtime)
  const coneGeo = new THREE.ConeGeometry(7.2, 26, 28, 1, true);
  coneGeo.rotateX(Math.PI / 2);
  coneGeo.translate(0, 0, 13);
  const shockCone = new THREE.Mesh(coneGeo, makeAdditiveBasic('#fef08a', 0.0));
  shockCone.visible = false;
  group.add(shockCone);

  const innerGeo = new THREE.ConeGeometry(3.2, 24, 24, 1, true);
  innerGeo.rotateX(Math.PI / 2);
  innerGeo.translate(0, 0, 12);
  const innerCone = new THREE.Mesh(innerGeo, makeAdditiveBasic('#ef4444', 0.0));
  shockCone.add(innerCone);

  const shockRings: THREE.Mesh[] = [];
  for (let i = 0; i < 4; i++) {
    const ringGeo = new THREE.TorusGeometry(1.6 + i * 1.15, 0.14 + i * 0.04, 12, 32);
    const ring = new THREE.Mesh(ringGeo, makeAdditiveBasic(i % 2 === 0 ? '#ffffff' : '#fbbf24', 0.0));
    ring.visible = false;
    group.add(ring);
    shockRings.push(ring);
  }

  return {
    style: 'serious_punch',
    group,
    shockCone,
    shockRings,
    dispose: () => disposeGroup(group),
  };
}

export function buildSaiyanAwakeningRig(): Batch1PropRig {
  const group = new THREE.Group();

  const pillarGeo = new THREE.CylinderGeometry(2.6, 3.8, 28, 24, 1, true);
  const saiyanPillar = new THREE.Mesh(pillarGeo, makeAdditiveBasic('#facc15', 0.0));
  saiyanPillar.position.y = 14;
  group.add(saiyanPillar);

  const coreGeo = new THREE.CylinderGeometry(1.15, 1.85, 30, 18, 1, true);
  const saiyanCore = new THREE.Mesh(coreGeo, makeAdditiveBasic('#ffffff', 0.0));
  saiyanCore.position.y = 15;
  group.add(saiyanCore);

  const saiyanRings: THREE.Mesh[] = [];
  for (let i = 0; i < 3; i++) {
    const rGeo = new THREE.RingGeometry(1.4 + i * 0.9, 1.85 + i * 1.0, 32);
    rGeo.rotateX(-Math.PI / 2);
    const ring = new THREE.Mesh(rGeo, makeAdditiveBasic(i === 1 ? '#38bdf8' : '#fde047', 0.0));
    ring.position.y = 0.25 + i * 1.2;
    group.add(ring);
    saiyanRings.push(ring);
  }

  const floatingRocks: Array<{
    mesh: THREE.Mesh;
    baseAngle: number;
    radius: number;
    speed: number;
    baseY: number;
  }> = [];
  const rockMat = new THREE.MeshStandardMaterial({
    color: '#6b7280',
    roughness: 0.88,
    metalness: 0.08,
  });
  for (let i = 0; i < 12; i++) {
    const rockGeo = new THREE.DodecahedronGeometry(0.24 + (i % 4) * 0.09, 0);
    const rock = new THREE.Mesh(rockGeo, rockMat.clone());
    const angle = (i / 12) * Math.PI * 2;
    const radius = 2.6 + (i % 3) * 1.25;
    rock.position.set(Math.cos(angle) * radius, 0.25, Math.sin(angle) * radius);
    group.add(rock);
    floatingRocks.push({
      mesh: rock,
      baseAngle: angle,
      radius,
      speed: 1.4 + (i % 4) * 0.35,
      baseY: 0.35 + (i % 3) * 0.3,
    });
  }
  rockMat.dispose();

  return {
    style: 'saiyan_awakening',
    group,
    saiyanPillar,
    saiyanCore,
    saiyanRings,
    floatingRocks,
    dispose: () => disposeGroup(group),
  };
}

function createUnlimitedVoidTexture(): THREE.CanvasTexture {
  const w = 1024;
  const h = 512;
  const c = document.createElement('canvas');
  c.width = w;
  c.height = h;
  const ctx = c.getContext('2d')!;
  const grad = ctx.createLinearGradient(0, 0, 0, h);
  grad.addColorStop(0, '#02010a');
  grad.addColorStop(0.5, '#0b0829');
  grad.addColorStop(1, '#02010a');
  ctx.fillStyle = grad;
  ctx.fillRect(0, 0, w, h);

  // Swirling cosmic cyan/violet nebula clouds
  for (let i = 0; i < 14; i++) {
    const x = Math.random() * w;
    const y = Math.random() * h;
    const r = 65 + Math.random() * 140;
    const g = ctx.createRadialGradient(x, y, 2, x, y, r);
    g.addColorStop(0, i % 2 === 0 ? 'rgba(124, 58, 237, 0.34)' : 'rgba(56, 189, 248, 0.28)');
    g.addColorStop(1, 'rgba(0, 0, 0, 0)');
    ctx.fillStyle = g;
    ctx.fillRect(x - r, y - r, r * 2, r * 2);
  }

  // Crisp stars + horizontal sensory-overload lines
  for (let i = 0; i < 240; i++) {
    const x = Math.random() * w;
    const y = Math.random() * h;
    const rad = Math.random() * 2.1 + 0.5;
    ctx.fillStyle = i % 5 === 0 ? '#bae6fd' : i % 7 === 0 ? '#e9d5ff' : '#ffffff';
    ctx.beginPath();
    ctx.arc(x, y, rad, 0, Math.PI * 2);
    ctx.fill();
  }
  ctx.strokeStyle = 'rgba(255, 255, 255, 0.32)';
  ctx.lineWidth = 1.5;
  for (let i = 0; i < 24; i++) {
    const y = (i / 24) * h;
    ctx.beginPath();
    ctx.moveTo(0, y);
    ctx.lineTo(w, y);
    ctx.stroke();
  }

  const tex = new THREE.CanvasTexture(c);
  tex.colorSpace = THREE.SRGBColorSpace;
  return tex;
}

export function buildHollowPurpleRig(): Batch1PropRig {
  const group = new THREE.Group();
  const glowBlue = createRadialGlowTexture('#7dd3fc', '#0284c7', 256);
  const glowRed = createRadialGlowTexture('#fda4af', '#e11d48', 256);
  const glowPurple = createRadialGlowTexture('#f5d0fe', '#7c3aed', 256);

  // Domain Expansion: Unlimited Void cosmic dome
  const voidDomainDome = new THREE.Mesh(
    new THREE.SphereGeometry(52, 32, 24),
    new THREE.MeshBasicMaterial({
      map: createUnlimitedVoidTexture(),
      side: THREE.BackSide,
      transparent: true,
      opacity: 0,
      depthWrite: false,
    })
  );
  voidDomainDome.visible = false;
  group.add(voidDomainDome);

  // 16 converging Unlimited Void white-cyan light streaks
  const voidStarStreaks: THREE.Mesh[] = [];
  const streakGeo = new THREE.CylinderGeometry(0.03, 0.08, 12, 6, 1, true);
  for (let i = 0; i < 16; i++) {
    const sk = new THREE.Mesh(streakGeo, makeAdditive(i % 2 === 0 ? '#bae6fd' : '#e9d5ff', 0));
    const a = (i / 16) * Math.PI * 2;
    sk.userData.ang = a;
    sk.userData.rad = 6.5 + (i % 3) * 3.2;
    sk.visible = false;
    group.add(sk);
    voidStarStreaks.push(sk);
  }

  // Enhanced Lapse: Blue orb + twin rings + flare
  const blueOrb = new THREE.Mesh(
    new THREE.SphereGeometry(0.72, 26, 20),
    createSolarPlasmaMaterial('#ffffff', '#38bdf8', '#0c4a6e')
  );
  const blueHalo = new THREE.Mesh(new THREE.TorusGeometry(1.18, 0.085, 10, 36), makeAdditive('#bae6fd', 0.88));
  const blueRing2 = new THREE.Mesh(new THREE.TorusGeometry(1.42, 0.045, 8, 36), makeAdditive('#38bdf8', 0.65));
  blueRing2.rotation.x = Math.PI * 0.45;
  blueOrb.add(blueHalo, blueRing2);
  group.add(blueOrb);

  const blueFlare = new THREE.Sprite(
    new THREE.SpriteMaterial({
      map: glowBlue,
      transparent: true,
      opacity: 0.85,
      blending: THREE.AdditiveBlending,
      depthWrite: false,
    })
  );
  blueFlare.scale.setScalar(3.6);
  group.add(blueFlare);

  // Enhanced Reversal: Red orb + twin rings + flare
  const redOrb = new THREE.Mesh(
    new THREE.SphereGeometry(0.72, 26, 20),
    createSolarPlasmaMaterial('#ffffff', '#fb7185', '#881337')
  );
  const redHalo = new THREE.Mesh(new THREE.TorusGeometry(1.18, 0.085, 10, 36), makeAdditive('#fecdd3', 0.88));
  const redRing2 = new THREE.Mesh(new THREE.TorusGeometry(1.42, 0.045, 8, 36), makeAdditive('#f43f5e', 0.65));
  redRing2.rotation.y = Math.PI * 0.45;
  redOrb.add(redHalo, redRing2);
  group.add(redOrb);

  const redFlare = new THREE.Sprite(
    new THREE.SpriteMaterial({
      map: glowRed,
      transparent: true,
      opacity: 0.85,
      blending: THREE.AdditiveBlending,
      depthWrite: false,
    })
  );
  redFlare.scale.setScalar(3.6);
  group.add(redFlare);

  // 200% Hollow Purple: pitch-dark imaginary mass core + swirling violet plasma shell + white rim halo!
  const purpleCore = new THREE.Mesh(
    new THREE.SphereGeometry(2.2, 32, 24),
    new THREE.MeshBasicMaterial({
      color: '#110024',
      transparent: true,
      opacity: 0.96,
    })
  );
  purpleCore.visible = false;
  const purpleAura = new THREE.Mesh(
    new THREE.SphereGeometry(2.95, 32, 24),
    createSolarPlasmaMaterial('#ffffff', '#c084fc', '#4c1d95')
  );
  const purpleRim = new THREE.Mesh(
    new THREE.TorusGeometry(2.85, 0.16, 12, 48),
    makeAdditive('#f5d0fe', 0.92)
  );
  purpleCore.add(purpleAura, purpleRim);
  group.add(purpleCore);

  const purpleFlare = new THREE.Sprite(
    new THREE.SpriteMaterial({
      map: glowPurple,
      transparent: true,
      opacity: 0,
      blending: THREE.AdditiveBlending,
      depthWrite: false,
    })
  );
  purpleFlare.visible = false;
  group.add(purpleFlare);

  // Volumetric beam tunnel behind traveling Hollow Purple sphere
  const purpleBeamTunnel = new THREE.Mesh(
    new THREE.CylinderGeometry(2.5, 1.35, 32, 24, 1, true).rotateX(Math.PI / 2).translate(0, 0, 16),
    createEnergyBeamMaterial('#f5d0fe', '#6d28d9')
  );
  purpleBeamTunnel.visible = false;
  group.add(purpleBeamTunnel);

  const voidRings: THREE.Mesh[] = [];
  for (let i = 0; i < 6; i++) {
    const vr = new THREE.Mesh(
      new THREE.TorusGeometry(2.2 + i * 0.65, 0.14, 12, 48),
      createShockwaveRingMaterial(i % 2 === 0 ? '#f0abfc' : '#7dd3fc', '#4c1d95')
    );
    vr.visible = false;
    group.add(vr);
    voidRings.push(vr);
  }

  // 10 Jagged violet-cyan spatial lightning arcs around Hollow Purple
  const purpleLightning: THREE.Mesh[] = [];
  for (let i = 0; i < 10; i++) {
    const a = (i / 10) * Math.PI * 2;
    const pStart = new THREE.Vector3(Math.cos(a) * 1.4, 0, Math.sin(a) * 1.4);
    const pEnd = new THREE.Vector3(Math.cos(a + 0.5) * 6.5, (i % 3 - 1) * 2.4, Math.sin(a + 0.5) * 6.5);
    const bolt = new THREE.Mesh(
      createJaggedLightningGeometry(pStart, pEnd, 12, 0.95, 0.1, i * 1.9 + 0.5),
      makeAdditive(i % 2 === 0 ? '#f0abfc' : '#7dd3fc', 0)
    );
    bolt.visible = false;
    group.add(bolt);
    purpleLightning.push(bolt);
  }

  // 18 Shattered floating spatial debris cubes torn up by Purple
  const purpleDebris: THREE.Mesh[] = [];
  const cubeGeo = new THREE.BoxGeometry(0.45, 0.45, 0.45);
  const cubeMat = new THREE.MeshStandardMaterial({
    color: '#1e1b4b',
    emissive: '#9333ea',
    emissiveIntensity: 0.55,
    roughness: 0.25,
    metalness: 0.72,
  });
  for (let i = 0; i < 18; i++) {
    const db = new THREE.Mesh(cubeGeo, cubeMat);
    db.userData.ang = (i / 18) * Math.PI * 2;
    db.userData.rad = 3.2 + (i % 4) * 1.9;
    db.userData.h = 0.6 + (i % 5) * 0.95;
    db.visible = false;
    group.add(db);
    purpleDebris.push(db);
  }

  // Spatial erasure crater & glowing fracture trench along blast axis
  const purpleCraterDecal = new THREE.Mesh(
    new THREE.PlaneGeometry(14, 30),
    new THREE.MeshBasicMaterial({
      map: createGroundCraterDecalTexture('#e879f9', '#38bdf8', 512),
      transparent: true,
      opacity: 0,
      depthWrite: false,
      polygonOffset: true,
      polygonOffsetFactor: -1,
      polygonOffsetUnits: -1,
    })
  );
  purpleCraterDecal.rotation.x = -Math.PI / 2;
  purpleCraterDecal.visible = false;
  group.add(purpleCraterDecal);

  // 36 Converging Blue/Red Spark Motes pulled inward during Lapse/Reversal merge
  const pmCount = 36;
  const pmPos = new Float32Array(pmCount * 3);
  const pmSeeds = new Float32Array(pmCount * 3);
  for (let i = 0; i < pmCount; i++) {
    const a = (i / pmCount) * Math.PI * 2;
    const rad = 2.6 + (i % 5) * 1.1;
    const y = ((i % 4) - 1.5) * 0.9;
    pmPos[i * 3] = Math.cos(a) * rad;
    pmPos[i * 3 + 1] = y;
    pmPos[i * 3 + 2] = Math.sin(a) * rad;
    pmSeeds[i * 3] = a;
    pmSeeds[i * 3 + 1] = rad;
    pmSeeds[i * 3 + 2] = y;
  }
  const pmGeo = new THREE.BufferGeometry();
  pmGeo.setAttribute('position', new THREE.BufferAttribute(pmPos, 3));
  pmGeo.userData.seeds = pmSeeds;
  const purpleMotes = new THREE.Points(
    pmGeo,
    new THREE.PointsMaterial({
      color: '#e9d5ff',
      size: 0.42,
      map: glowPurple,
      transparent: true,
      opacity: 0,
      blending: THREE.AdditiveBlending,
      depthWrite: false,
    })
  );
  purpleMotes.visible = false;
  group.add(purpleMotes);

  return {
    style: 'hollow_purple',
    group,
    blueOrb,
    blueHalo,
    redOrb,
    redHalo,
    purpleCore,
    purpleAura,
    voidRings,
    voidDomainDome,
    voidStarStreaks,
    purpleLightning,
    purpleDebris,
    purpleBeamTunnel,
    blueFlare,
    redFlare,
    purpleFlare,
    purpleCraterDecal,
    purpleMotes,
    dispose: () => disposeGroup(group),
  };
}

export function buildBlackFlashRig(): Batch1PropRig {
  const group = new THREE.Group();
  const smokeTex = createSoftSmokeTexture(128);

  // Volumetric Blood-Red Cursed Domain storm sky dome
  const yujiSkyDome = new THREE.Mesh(
    new THREE.SphereGeometry(52, 32, 24),
    createVolumetricCloudDomeMaterial('#090003', '#2d060e', '#ef4444')
  );
  yujiSkyDome.visible = false;
  group.add(yujiSkyDome);

  // Ornate Tiered Malevolent Shrine rising behind Yuji during the Black Flash climax
  const yujiShrine = new THREE.Group();
  const shrineWood = new THREE.MeshStandardMaterial({
    color: '#230409',
    emissive: '#7f1d1d',
    emissiveIntensity: 0.78,
    roughness: 0.55,
    metalness: 0.35,
  });
  const shrineBone = new THREE.MeshStandardMaterial({
    color: '#e7e5e4',
    emissive: '#991b1b',
    emissiveIntensity: 0.35,
    roughness: 0.4,
    metalness: 0.15,
  });
  const shrineTrim = makeAdditiveBasic('#ef4444', 0.88);
  const basePlinth = new THREE.Mesh(new THREE.BoxGeometry(8.2, 0.95, 5.8), shrineWood);
  basePlinth.position.y = 0.48;
  const plinthStep = new THREE.Mesh(new THREE.BoxGeometry(6.8, 0.55, 4.4), shrineWood);
  plinthStep.position.y = 1.22;
  for (const sx of [-2.6, -0.9, 0.9, 2.6]) {
    for (const sz of [-1.7, 1.7]) {
      const col = new THREE.Mesh(new THREE.CylinderGeometry(0.28, 0.36, 4.8, 10), shrineWood);
      col.position.set(sx, 3.1, sz);
      yujiShrine.add(col);
    }
  }
  // Curved pagoda double roofs with upturned eaves & horn finials
  const lowerEave = new THREE.Mesh(new THREE.CylinderGeometry(4.4, 6.2, 1.35, 4), shrineWood);
  lowerEave.position.y = 5.65;
  lowerEave.rotation.y = Math.PI / 4;
  const upperEave = new THREE.Mesh(new THREE.CylinderGeometry(2.6, 4.4, 1.4, 4), shrineWood);
  upperEave.position.y = 7.1;
  upperEave.rotation.y = Math.PI / 4;
  const spireRoof = new THREE.Mesh(new THREE.ConeGeometry(2.9, 2.4, 4), shrineTrim);
  spireRoof.position.y = 8.85;
  spireRoof.rotation.y = Math.PI / 4;
  // Demon skull / horn gables + torii archway + floating glowing talisman seals
  for (const side of [-1, 1]) {
    const horn = new THREE.Mesh(new THREE.ConeGeometry(0.32, 2.4, 6), shrineBone);
    horn.position.set(side * 2.2, 7.9, 1.4);
    horn.rotation.z = -side * 0.55;
    horn.rotation.x = 0.25;
    const talisman = new THREE.Mesh(new THREE.PlaneGeometry(0.45, 1.45), makeAdditiveBasic('#fecaca', 0.85));
    talisman.position.set(side * 1.9, 4.1, 2.2);
    yujiShrine.add(horn, talisman);
  }
  const skullCrest = new THREE.Mesh(new THREE.DodecahedronGeometry(0.75, 0), shrineBone);
  skullCrest.position.set(0, 6.3, 2.25);
  const toriiTop = new THREE.Mesh(new THREE.BoxGeometry(9.2, 0.42, 0.52), shrineTrim);
  toriiTop.position.set(0, 4.8, 3.3);
  yujiShrine.add(basePlinth, plinthStep, lowerEave, upperEave, spireRoof, skullCrest, toriiTop);
  yujiShrine.visible = false;
  group.add(yujiShrine);

  // Divergent Fist blue-white double-impact ring
  const yujiDivergentRing = new THREE.Mesh(
    new THREE.TorusGeometry(1.5, 0.14, 10, 36),
    makeAdditiveBasic('#38bdf8', 0)
  );
  yujiDivergentRing.visible = false;
  group.add(yujiDivergentRing);

  // Sharp dark distortion sphere
  const blackCore = new THREE.Mesh(
    new THREE.IcosahedronGeometry(1.05, 1),
    new THREE.MeshBasicMaterial({
      color: '#050507',
      transparent: true,
      opacity: 0.96,
    })
  );
  blackCore.visible = false;
  group.add(blackCore);

  const crimsonBurst = new THREE.Mesh(
    new THREE.SphereGeometry(1.75, 24, 18),
    createSolarPlasmaMaterial('#090003', '#ef4444', '#7f1d1d')
  );
  crimsonBurst.visible = false;
  group.add(crimsonBurst);

  // 12 jagged black/crimson lightning spikes radiating from the impact center
  const blackFlashSpikes: THREE.Mesh[] = [];
  for (let i = 0; i < 12; i++) {
    const spikeGeo = new THREE.ConeGeometry(0.26 + (i % 2) * 0.16, 8.8 + (i % 3) * 2.6, 5);
    spikeGeo.translate(0, 4.4, 0);
    const mat =
      i % 2 === 0
        ? new THREE.MeshBasicMaterial({
            color: '#050507',
            transparent: true,
            opacity: 0.0,
          })
        : makeAdditiveBasic('#f43f5e', 0.0, false);
    const spike = new THREE.Mesh(spikeGeo, mat);
    spike.rotation.set(
      (i % 3) * 0.65 - 0.6,
      (i / 12) * Math.PI * 2,
      Math.PI * 0.35 + (i % 4) * 0.22
    );
    spike.visible = false;
    group.add(spike);
    blackFlashSpikes.push(spike);
  }

  // 10 real jagged Black-Flash lightning bolts crackling outward
  const yujiBolts: THREE.Mesh[] = [];
  for (let i = 0; i < 10; i++) {
    const a = (i / 10) * Math.PI * 2;
    const pStart = new THREE.Vector3(0, 0, 0);
    const pEnd = new THREE.Vector3(Math.cos(a) * 8.5, ((i % 3) - 1) * 3.8, Math.sin(a) * 8.5);
    const bolt = new THREE.Mesh(
      createJaggedLightningGeometry(pStart, pEnd, 12, 1.15, 0.13, i * 1.9 + 0.3),
      i % 2 === 0
        ? new THREE.MeshBasicMaterial({ color: '#050507', transparent: true, opacity: 0 })
        : makeAdditiveBasic('#ff1e42', 0)
    );
    bolt.visible = false;
    group.add(bolt);
    yujiBolts.push(bolt);
  }

  // 5 expanding volumetric FBM cursed shockwave rings
  const yujiShockRings: THREE.Mesh[] = [];
  for (let i = 0; i < 5; i++) {
    const ring = new THREE.Mesh(
      new THREE.TorusGeometry(1.8 + i * 1.1, 0.2, 12, 48),
      createShockwaveRingMaterial(i % 2 === 0 ? '#ffffff' : '#ef4444', '#7f1d1d')
    );
    ring.visible = false;
    group.add(ring);
    yujiShockRings.push(ring);
  }

  // 4 crimson dash ghost planes for kinetic blitz frames
  const speedAfterimages: THREE.Mesh[] = [];
  for (let i = 0; i < 4; i++) {
    const ghost = new THREE.Mesh(
      new THREE.CylinderGeometry(0.32, 0.52, 1.9, 10, 1, true),
      makeAdditiveBasic(i % 2 === 0 ? '#ef4444' : '#09090b', 0.0)
    );
    ghost.visible = false;
    group.add(ghost);
    speedAfterimages.push(ghost);
  }

  // Shattered Black-Flash crater fissure decal + billowing shock smoke clouds
  const yujiCraterDecal = new THREE.Mesh(
    new THREE.PlaneGeometry(18, 18),
    new THREE.MeshBasicMaterial({
      map: createGroundCraterDecalTexture('#ff1e42', '#7f1d1d', 512),
      transparent: true,
      opacity: 0,
      depthWrite: false,
      polygonOffset: true,
      polygonOffsetFactor: -1,
      polygonOffsetUnits: -1,
    })
  );
  yujiCraterDecal.rotation.x = -Math.PI / 2;
  yujiCraterDecal.visible = false;
  group.add(yujiCraterDecal);

  const yujiDustSprites: THREE.Sprite[] = [];
  for (let i = 0; i < 12; i++) {
    const sp = new THREE.Sprite(
      new THREE.SpriteMaterial({
        map: smokeTex,
        color: i % 3 === 0 ? '#fca5a5' : '#27272a',
        transparent: true,
        opacity: 0,
        depthWrite: false,
      })
    );
    sp.visible = false;
    group.add(sp);
    yujiDustSprites.push(sp);
  }

  return {
    style: 'black_flash',
    group,
    blackCore,
    crimsonBurst,
    blackFlashSpikes,
    speedAfterimages,
    yujiSkyDome,
    yujiShrine,
    yujiBolts,
    yujiShockRings,
    yujiDivergentRing,
    yujiCraterDecal,
    yujiDustSprites,
    dispose: () => disposeGroup(group),
  };
}

export function buildOmegaApocalypseRig(): Batch1PropRig {
  const group = new THREE.Group();

  // Rotating 15-Sigil Sovereign Halo around Jais
  const sigilHalo = new THREE.Group();
  const outerRing = new THREE.Mesh(
    new THREE.RingGeometry(3.2, 3.55, 48),
    makeAdditiveBasic('#fbbf24', 0.85)
  );
  outerRing.rotation.x = -Math.PI / 2;
  sigilHalo.add(outerRing);

  const innerRing = new THREE.Mesh(
    new THREE.RingGeometry(1.9, 2.15, 36),
    makeAdditiveBasic('#22d3ee', 0.82)
  );
  innerRing.rotation.x = -Math.PI / 2;
  sigilHalo.add(innerRing);

  for (let i = 0; i < 15; i++) {
    const ang = (i / 15) * Math.PI * 2;
    const node = new THREE.Mesh(
      new THREE.OctahedronGeometry(0.24, 0),
      makeAdditiveBasic(i % 2 === 0 ? '#fde047' : '#c084fc', 0.92, false)
    );
    node.position.set(Math.cos(ang) * 3.38, 0.15, Math.sin(ang) * 3.38);
    sigilHalo.add(node);
  }
  sigilHalo.position.y = 0.35;
  group.add(sigilHalo);

  // Overhead Omega Singularity Sphere
  const singularityCore = new THREE.Mesh(
    new THREE.SphereGeometry(1.45, 24, 18),
    new THREE.MeshBasicMaterial({
      color: '#0b0417',
      transparent: true,
      opacity: 0.96,
    })
  );
  singularityCore.position.y = 8.4;
  singularityCore.visible = false;
  const singularityShell = new THREE.Mesh(
    new THREE.TorusGeometry(2.35, 0.18, 12, 42),
    makeAdditiveBasic('#fbbf24', 0.9)
  );
  singularityShell.rotation.x = Math.PI * 0.38;
  singularityCore.add(singularityShell);
  group.add(singularityCore);

  // Rising energy streams converging into the singularity
  const energyStreams: THREE.Mesh[] = [];
  for (let i = 0; i < 6; i++) {
    const ang = (i / 6) * Math.PI * 2;
    const beam = new THREE.Mesh(
      new THREE.CylinderGeometry(0.06, 0.16, 8.2, 8, 1, true),
      makeAdditiveBasic(i % 2 === 0 ? '#22d3ee' : '#c084fc', 0.0)
    );
    beam.position.set(Math.cos(ang) * 4.5, 4.1, Math.sin(ang) * 4.5);
    beam.rotation.z = Math.cos(ang) * 0.48;
    beam.rotation.x = -Math.sin(ang) * 0.48;
    beam.visible = false;
    group.add(beam);
    energyStreams.push(beam);
  }

  // 6 simultaneous radial orbital strike pillars
  const orbitalPillars: Array<{ mesh: THREE.Mesh; ring: THREE.Mesh; angle: number; radius: number }> = [];
  for (let i = 0; i < 6; i++) {
    const angle = (i / 6) * Math.PI * 2 + 0.25;
    const radius = 8.5 + (i % 2) * 3.5;
    const pMesh = new THREE.Mesh(
      new THREE.CylinderGeometry(1.15, 1.55, 28, 18, 1, true),
      makeAdditiveBasic(i % 2 === 0 ? '#c084fc' : '#fde047', 0.0)
    );
    pMesh.position.set(Math.cos(angle) * radius, 14, Math.sin(angle) * radius);
    pMesh.visible = false;
    group.add(pMesh);

    const gRing = new THREE.Mesh(
      new THREE.RingGeometry(1.2, 2.8, 28),
      makeAdditiveBasic('#fbbf24', 0.0)
    );
    gRing.rotation.x = -Math.PI / 2;
    gRing.position.set(Math.cos(angle) * radius, 0.22, Math.sin(angle) * radius);
    gRing.visible = false;
    group.add(gRing);

    orbitalPillars.push({ mesh: pMesh, ring: gRing, angle, radius });
  }

  return {
    style: 'omega_sovereign',
    group,
    sigilHalo,
    singularityCore,
    singularityShell,
    energyStreams,
    orbitalPillars,
    dispose: () => disposeGroup(group),
  };
}

export function buildBatch1PropRig(
  style: string
): Batch1PropRig | null {
  switch (style) {
    case 'serious_punch':
      return buildSaitamaShockConeRig();
    case 'saiyan_awakening':
      return buildSaiyanAwakeningRig();
    case 'hollow_purple':
      return buildHollowPurpleRig();
    case 'black_flash':
      return buildBlackFlashRig();
    case 'omega_sovereign':
      return buildOmegaApocalypseRig();
    default:
      return null;
  }
}

export function updateBatch1PropRig(
  rig: Batch1PropRig,
  elapsed: number,
  duration: number,
  origin: THREE.Vector3,
  fwd: THREE.Vector3,
  right: THREE.Vector3,
  heroOffsetY: number
) {
  rig.group.position.copy(origin);
  const yaw = Math.atan2(fwd.x, fwd.z);

  if (rig.style === 'serious_punch') {
    const active = elapsed >= 5.1 && elapsed <= 8.2;
    if (rig.shockCone) {
      rig.shockCone.visible = active;
      if (active) {
        const p = THREE.MathUtils.clamp((elapsed - 5.1) / 2.2, 0, 1);
        const punchOrigin = new THREE.Vector3(fwd.x * 1.1, 1.35, fwd.z * 1.1);
        rig.shockCone.position.copy(punchOrigin);
        rig.shockCone.rotation.set(0, yaw, 0);
        const sLen = 0.25 + Math.pow(p, 0.55) * 1.85;
        const sRad = 0.55 + Math.pow(p, 0.7) * 1.15;
        rig.shockCone.scale.set(sRad, sRad, sLen);
        const fade = p < 0.72 ? 0.56 : Math.max(0, 0.56 * (1 - (p - 0.72) / 0.28));
        (rig.shockCone.material as THREE.MeshBasicMaterial).opacity = fade;
        const inner = rig.shockCone.children[0] as THREE.Mesh | undefined;
        if (inner) {
          (inner.material as THREE.MeshBasicMaterial).opacity = fade * 0.78;
        }
      }
    }
    rig.shockRings?.forEach((ring, idx) => {
      const start = 5.15 + idx * 0.16;
      const show = elapsed >= start && elapsed <= start + 1.45;
      ring.visible = show;
      if (show) {
        const rp = (elapsed - start) / 1.45;
        ring.position.set(fwd.x * (2.5 + rp * 24), 1.35, fwd.z * (2.5 + rp * 24));
        ring.rotation.set(0, yaw, 0);
        ring.scale.setScalar(0.55 + rp * 2.4);
        (ring.material as THREE.MeshBasicMaterial).opacity = Math.max(0, (1 - rp) * 0.82);
      }
    });
  } else if (rig.style === 'saiyan_awakening') {
    const p = THREE.MathUtils.clamp(elapsed / duration, 0, 1);
    const erupt = elapsed < 0.65 ? elapsed / 0.65 : elapsed < 4.7 ? 1 : Math.max(0, (duration - elapsed) / 1.5);
    const flicker = 0.92 + Math.sin(elapsed * 32) * 0.12;
    if (rig.saiyanPillar) {
      rig.saiyanPillar.scale.set(erupt * flicker * 1.15, 1, erupt * flicker * 1.15);
      (rig.saiyanPillar.material as THREE.MeshBasicMaterial).opacity = erupt * 0.42;
    }
    if (rig.saiyanCore) {
      rig.saiyanCore.scale.set(erupt * (0.85 + Math.sin(elapsed * 42) * 0.15), 1, erupt * 0.85);
      (rig.saiyanCore.material as THREE.MeshBasicMaterial).opacity = erupt * 0.65;
    }
    rig.saiyanRings?.forEach((ring, idx) => {
      const cycle = (elapsed * (1.8 + idx * 0.35) + idx * 0.33) % 1;
      ring.position.y = 0.25 + cycle * 9.5;
      ring.scale.setScalar(0.8 + cycle * 2.6);
      (ring.material as THREE.MeshBasicMaterial).opacity = erupt * (1 - cycle) * 0.72;
    });
    rig.floatingRocks?.forEach((rk, i) => {
      const ang = rk.baseAngle + elapsed * rk.speed;
      const lift = p < 0.78 ? Math.sin(Math.min(1, p * 1.35) * Math.PI * 0.5) * (2.6 + (i % 4) * 1.1) : Math.max(0, (1 - p) / 0.22) * 2.8;
      rk.mesh.position.set(
        Math.cos(ang) * rk.radius,
        rk.baseY + lift + Math.sin(elapsed * 3.2 + i) * 0.25,
        Math.sin(ang) * rk.radius
      );
      rk.mesh.rotation.x += 0.04;
      rk.mesh.rotation.y += 0.06;
    });
  } else if (rig.style === 'hollow_purple') {
    const mergeStart = 2.6;
    const fireAt = 4.0;
    const orbCenter = new THREE.Vector3(fwd.x * 1.9, 1.5 + heroOffsetY, fwd.z * 1.9);

    // Unlimited Void cosmic dome fades in around Gojo and intensifies during merge & blast
    if (rig.voidDomainDome) {
      rig.voidDomainDome.visible = true;
      const dOp =
        elapsed < 0.7
          ? (elapsed / 0.7) * 0.78
          : elapsed > duration - 1.1
          ? Math.max(0, ((duration - elapsed) / 1.1) * 0.78)
          : 0.78;
      (rig.voidDomainDome.material as THREE.MeshBasicMaterial).opacity = dOp;
      rig.voidDomainDome.rotation.y = elapsed * 0.14;
    }

    // Converging Unlimited Void light streaks
    rig.voidStarStreaks?.forEach((sk, i) => {
      const on = elapsed >= 0.25 && elapsed < duration - 0.55;
      sk.visible = on;
      if (on) {
        const ang = (sk.userData.ang as number) + elapsed * 0.5;
        const rad = sk.userData.rad as number;
        const zDrift = ((elapsed * 9 + i * 2.1) % 18) - 9;
        sk.position.set(
          Math.cos(ang) * rad + fwd.x * zDrift,
          2.8 + Math.sin(ang * 2) * 2.4,
          Math.sin(ang) * rad + fwd.z * zDrift
        );
        sk.rotation.z = Math.PI * 0.5;
        sk.rotation.y = yaw;
        const fade = elapsed > duration - 1.1 ? Math.max(0, (duration - elapsed) / 0.55) : 1;
        (sk.material as THREE.MeshBasicMaterial).opacity = 0.45 * fade;
      }
    });

    // Floating shattered debris cubes lifted by Limitless gravity
    rig.purpleDebris?.forEach((db, i) => {
      const on = elapsed >= 0.6 && elapsed < duration - 0.35;
      db.visible = on;
      if (on) {
        const ang = (db.userData.ang as number) + elapsed * 0.45;
        const rad = (db.userData.rad as number) + (elapsed >= fireAt ? (elapsed - fireAt) * 3.5 : 0);
        const h = (db.userData.h as number) + Math.sin(elapsed * 2.5 + i) * 0.45 + (elapsed >= fireAt ? 0.6 : 0);
        db.position.set(Math.cos(ang) * rad, h, Math.sin(ang) * rad);
        db.rotation.set(elapsed * 1.6 + i, elapsed * 2.1, i);
      }
    });

    if (elapsed < fireAt) {
      const mp = THREE.MathUtils.clamp((elapsed - mergeStart) / (fireAt - mergeStart), 0, 1);
      const easeM = mp * mp * (3 - 2 * mp);
      const sep = THREE.MathUtils.lerp(2.45, 0.04, easeM);
      const spin = elapsed * (2.6 + easeM * 8.0);
      if (rig.blueOrb) {
        rig.blueOrb.visible = true;
        rig.blueOrb.position
          .copy(orbCenter)
          .addScaledVector(right, Math.cos(spin) * sep)
          .add(new THREE.Vector3(0, Math.sin(spin) * sep * 0.42, 0));
        rig.blueOrb.scale.setScalar(0.88 + Math.sin(elapsed * 16) * 0.1 + easeM * 0.52);
        const bm = rig.blueOrb.material as THREE.ShaderMaterial;
        bm.uniforms.uTime.value = elapsed * 2.6;
        bm.uniforms.uOpacity.value = 0.96;
        if (rig.blueHalo) rig.blueHalo.rotation.set(elapsed * 5, elapsed * 3, 0);
        if (rig.blueFlare) {
          rig.blueFlare.visible = true;
          rig.blueFlare.position.copy(rig.blueOrb.position);
          rig.blueFlare.scale.setScalar(3.4 + easeM * 2.2);
          rig.blueFlare.material.opacity = 0.85;
        }
      }
      if (rig.redOrb) {
        rig.redOrb.visible = true;
        rig.redOrb.position
          .copy(orbCenter)
          .addScaledVector(right, -Math.cos(spin) * sep)
          .add(new THREE.Vector3(0, -Math.sin(spin) * sep * 0.42, 0));
        rig.redOrb.scale.setScalar(0.88 + Math.cos(elapsed * 16) * 0.1 + easeM * 0.52);
        const rm = rig.redOrb.material as THREE.ShaderMaterial;
        rm.uniforms.uTime.value = elapsed * 2.6;
        rm.uniforms.uOpacity.value = 0.96;
        if (rig.redHalo) rig.redHalo.rotation.set(-elapsed * 5, elapsed * 4, 0);
        if (rig.redFlare) {
          rig.redFlare.visible = true;
          rig.redFlare.position.copy(rig.redOrb.position);
          rig.redFlare.scale.setScalar(3.4 + easeM * 2.2);
          rig.redFlare.material.opacity = 0.85;
        }
      }
      if (rig.purpleMotes) {
        const showM = elapsed >= 0.4;
        rig.purpleMotes.visible = showM;
        if (showM) {
          const geo = rig.purpleMotes.geometry as THREE.BufferGeometry;
          const posAttr = geo.attributes.position as THREE.BufferAttribute;
          const seeds = geo.userData.seeds as Float32Array;
          const pull = THREE.MathUtils.clamp((elapsed - 2.2) / 1.8, 0, 1);
          for (let i = 0; i < posAttr.count; i++) {
            const ang = seeds[i * 3] + elapsed * (2.2 + pull * 5.0);
            const r = seeds[i * 3 + 1] * (1 - pull * 0.85);
            const y = orbCenter.y + seeds[i * 3 + 2] * (1 - pull * 0.7);
            posAttr.setXYZ(i, orbCenter.x + Math.cos(ang) * r, y, orbCenter.z + Math.sin(ang) * r);
          }
          posAttr.needsUpdate = true;
          (rig.purpleMotes.material as THREE.PointsMaterial).opacity = 0.88 * (0.4 + pull * 0.6);
        }
      }
      if (rig.purpleCraterDecal) rig.purpleCraterDecal.visible = false;
      if (rig.purpleCore) rig.purpleCore.visible = false;
      if (rig.purpleFlare) rig.purpleFlare.visible = false;
      if (rig.purpleBeamTunnel) rig.purpleBeamTunnel.visible = false;
      rig.voidRings?.forEach(r => (r.visible = false));
      rig.purpleLightning?.forEach((bolt, i) => {
        bolt.visible = elapsed >= mergeStart;
        if (bolt.visible) {
          bolt.position.copy(orbCenter);
          bolt.rotation.y = Math.floor(elapsed * 12) * 0.4 + i * 0.1;
          bolt.scale.setScalar(0.45 + easeM * 0.55);
          (bolt.material as THREE.MeshBasicMaterial).opacity = 0.7 * easeM;
        }
      });
    } else {
      if (rig.blueOrb) rig.blueOrb.visible = false;
      if (rig.redOrb) rig.redOrb.visible = false;
      if (rig.blueFlare) rig.blueFlare.visible = false;
      if (rig.redFlare) rig.redFlare.visible = false;
      if (rig.purpleMotes) rig.purpleMotes.visible = false;
      const fp = THREE.MathUtils.clamp((elapsed - fireAt) / Math.max(0.01, duration - fireAt), 0, 1);
      const dist = 2.0 + fp * 34;
      const spherePos = _tmpPos.set(fwd.x * dist, 1.9, fwd.z * dist);
      if (rig.purpleCraterDecal) {
        rig.purpleCraterDecal.visible = fp < 0.96;
        if (rig.purpleCraterDecal.visible) {
          rig.purpleCraterDecal.position.set(fwd.x * 16, 0.08, fwd.z * 16);
          rig.purpleCraterDecal.rotation.z = -yaw;
          (rig.purpleCraterDecal.material as THREE.MeshBasicMaterial).opacity =
            fp < 0.75 ? Math.min(0.88, fp * 4.0) : Math.max(0, 0.88 * (1 - (fp - 0.75) / 0.21));
        }
      }
      if (rig.purpleCore) {
        rig.purpleCore.visible = fp < 0.94;
        rig.purpleCore.position.copy(spherePos);
        const s = 0.95 + Math.sin(Math.min(1, fp * 3) * Math.PI * 0.5) * 1.35 + Math.sin(elapsed * 28) * 0.08;
        rig.purpleCore.scale.setScalar(s);
        if (rig.purpleAura) {
          rig.purpleAura.rotation.set(elapsed * 4, elapsed * 6, 0);
          const pm = rig.purpleAura.material as THREE.ShaderMaterial;
          pm.uniforms.uTime.value = elapsed * 3.2;
          pm.uniforms.uOpacity.value = fp < 0.8 ? 0.92 : Math.max(0, 0.92 * (1 - (fp - 0.8) / 0.2));
        }
      }
      if (rig.purpleFlare) {
        rig.purpleFlare.visible = fp < 0.92;
        rig.purpleFlare.position.copy(spherePos);
        rig.purpleFlare.scale.setScalar(8.5 + Math.sin(elapsed * 22) * 1.2);
        rig.purpleFlare.material.opacity = fp < 0.78 ? 0.92 : Math.max(0, 0.92 * (1 - (fp - 0.78) / 0.14));
      }
      if (rig.purpleBeamTunnel) {
        rig.purpleBeamTunnel.visible = fp < 0.9;
        rig.purpleBeamTunnel.position.set(fwd.x * 1.8, 1.9, fwd.z * 1.8);
        rig.purpleBeamTunnel.rotation.y = yaw;
        rig.purpleBeamTunnel.scale.set(1 + Math.sin(elapsed * 30) * 0.1, 1 + Math.sin(elapsed * 30) * 0.1, Math.min(1, fp * 2.2));
        const bm = rig.purpleBeamTunnel.material as THREE.ShaderMaterial;
        bm.uniforms.uTime.value = elapsed * 2.8;
        bm.uniforms.uOpacity.value = Math.max(0, (1 - fp) * 0.82);
      }
      rig.voidRings?.forEach((vr, idx) => {
        const lag = Math.max(0, fp - idx * 0.075);
        vr.visible = lag > 0.02 && fp < 0.95;
        if (vr.visible) {
          vr.position.set(fwd.x * (1.8 + lag * 30), 1.9, fwd.z * (1.8 + lag * 30));
          vr.rotation.set(0, yaw, elapsed * 2.4 + idx);
          vr.scale.setScalar(0.9 + lag * 2.25);
          const rm = vr.material as THREE.ShaderMaterial;
          rm.uniforms.uTime.value = elapsed * 3.0 + idx;
          rm.uniforms.uOpacity.value = Math.max(0, (1 - fp) * 0.92);
        }
      });
      rig.purpleLightning?.forEach((bolt, i) => {
        bolt.visible = fp < 0.88;
        if (bolt.visible) {
          bolt.position.copy(spherePos);
          bolt.rotation.y = Math.floor(elapsed * 14) * 0.45 + i * 0.1;
          bolt.scale.setScalar(1.25);
          const flicker = Math.sin(elapsed * 54 + i * 3.1) > -0.25 ? 1 : 0.25;
          (bolt.material as THREE.MeshBasicMaterial).opacity = Math.max(0, (1 - fp) * 0.95 * flicker);
        }
      });
    }
  } else if (rig.style === 'black_flash') {
    const blitzPhase = elapsed >= 0.9 && elapsed < 2.85;
    const hitAt = 3.35;
    const impactActive = elapsed >= hitAt && elapsed <= duration - 0.2;

    if (rig.yujiSkyDome) {
      rig.yujiSkyDome.visible = elapsed < duration - 0.1;
      const fade = elapsed < 0.8 ? elapsed / 0.8 : elapsed > duration - 1.1 ? Math.max(0, (duration - elapsed) / 1.1) : 1;
      const sm = rig.yujiSkyDome.material as THREE.ShaderMaterial;
      sm.uniforms.uTime.value = elapsed * 1.2;
      sm.uniforms.uOpacity.value = 0.86 * fade;
    }

    if (rig.yujiShrine) {
      const shrineOn = elapsed >= 2.2 && elapsed <= duration - 0.2;
      rig.yujiShrine.visible = shrineOn;
      if (shrineOn) {
        const rise = THREE.MathUtils.clamp((elapsed - 2.2) / 1.0, 0, 1);
        rig.yujiShrine.position.set(-fwd.x * 5.8, -3.5 * (1 - rise), -fwd.z * 5.8);
        rig.yujiShrine.rotation.y = yaw;
        rig.yujiShrine.scale.setScalar(0.85 + rise * 0.45);
      }
    }

    if (rig.yujiDivergentRing) {
      const divOn = elapsed >= 1.1 && elapsed < 3.2;
      rig.yujiDivergentRing.visible = divOn;
      if (divOn) {
        const dp = (elapsed - 1.1) / 2.1;
        rig.yujiDivergentRing.position.set(fwd.x * 1.6, 1.35 + heroOffsetY, fwd.z * 1.6);
        rig.yujiDivergentRing.rotation.set(0, yaw, elapsed * 5);
        rig.yujiDivergentRing.scale.setScalar(0.6 + dp * 1.8);
        (rig.yujiDivergentRing.material as THREE.MeshBasicMaterial).opacity = Math.sin(dp * Math.PI) * 0.82;
      }
    }

    rig.speedAfterimages?.forEach((ghost, i) => {
      ghost.visible = blitzPhase;
      if (blitzPhase) {
        const ang = elapsed * 14 + i * 1.6;
        ghost.position.set(Math.cos(ang) * 2.5, 0.95, Math.sin(ang) * 2.5);
        (ghost.material as THREE.MeshBasicMaterial).opacity = 0.42 + Math.sin(elapsed * 24 + i) * 0.16;
      }
    });

    if (rig.blackCore) {
      rig.blackCore.visible = impactActive;
      if (impactActive) {
        const ip = (elapsed - hitAt) / Math.max(0.01, duration - 0.2 - hitAt);
        rig.blackCore.position.set(fwd.x * 2.4, 1.45, fwd.z * 2.4);
        rig.blackCore.scale.setScalar(0.65 + Math.sin(Math.min(1, ip * 2.8) * Math.PI * 0.5) * 3.1);
        rig.blackCore.rotation.set(elapsed * 7, elapsed * 9, 0);
        (rig.blackCore.material as THREE.MeshBasicMaterial).opacity = Math.max(0, (1 - ip) * 0.96);
      }
    }
    if (rig.crimsonBurst) {
      rig.crimsonBurst.visible = impactActive;
      if (impactActive) {
        const ip = (elapsed - hitAt) / Math.max(0.01, duration - 0.2 - hitAt);
        rig.crimsonBurst.position.set(fwd.x * 2.4, 1.45, fwd.z * 2.4);
        rig.crimsonBurst.scale.setScalar(0.6 + ip * 7.8);
        const m = rig.crimsonBurst.material as THREE.ShaderMaterial;
        m.uniforms.uTime.value = elapsed * 4.2;
        m.uniforms.uOpacity.value = Math.max(0, (1 - ip) * 0.88);
      }
    }
    rig.blackFlashSpikes?.forEach((spike, i) => {
      spike.visible = impactActive;
      if (impactActive) {
        const ip = (elapsed - hitAt) / Math.max(0.01, duration - 0.2 - hitAt);
        spike.position.set(fwd.x * 2.4, 1.45, fwd.z * 2.4);
        spike.scale.set(1, 0.35 + Math.min(1, ip * 4.0) * 1.9, 1);
        const fade = Math.max(0, 1 - ip * 1.15);
        (spike.material as THREE.MeshBasicMaterial).opacity = (i % 2 === 0 ? 0.95 : 0.92) * fade;
      }
    });
    rig.yujiBolts?.forEach((bolt, i) => {
      bolt.visible = impactActive;
      if (impactActive) {
        const ip = (elapsed - hitAt) / Math.max(0.01, duration - 0.2 - hitAt);
        bolt.position.set(fwd.x * 2.4, 1.45, fwd.z * 2.4);
        bolt.rotation.y = Math.floor(elapsed * 16) * 0.45 + i * 0.15;
        (bolt.material as THREE.MeshBasicMaterial).opacity = Math.max(0, (1 - ip * 1.05) * 0.96);
      }
    });
    rig.yujiShockRings?.forEach((ring, i) => {
      const rp = (elapsed - (hitAt + i * 0.09)) / 1.3;
      ring.visible = rp > 0 && rp < 1;
      if (ring.visible) {
        ring.position.set(fwd.x * (2.4 + rp * 8.5), 1.45, fwd.z * (2.4 + rp * 8.5));
        ring.rotation.set(0, yaw, elapsed * 3 + i);
        ring.scale.setScalar(0.75 + rp * 3.8);
        const rm = ring.material as THREE.ShaderMaterial;
        rm.uniforms.uTime.value = elapsed * 3.4 + i;
        rm.uniforms.uOpacity.value = Math.max(0, (1 - rp) * 0.95);
      }
    });
    if (rig.yujiCraterDecal) {
      rig.yujiCraterDecal.visible = impactActive;
      if (impactActive) {
        const ip = (elapsed - hitAt) / Math.max(0.01, duration - 0.2 - hitAt);
        rig.yujiCraterDecal.position.set(fwd.x * 2.4, 0.08, fwd.z * 2.4);
        rig.yujiCraterDecal.scale.setScalar(0.5 + Math.min(1, ip * 4.0) * 0.65);
        (rig.yujiCraterDecal.material as THREE.MeshBasicMaterial).opacity = Math.max(0, (1 - ip * 0.85) * 0.94);
      }
    }
    rig.yujiDustSprites?.forEach((sp, i) => {
      sp.visible = impactActive;
      if (impactActive) {
        const ip = (elapsed - hitAt) / Math.max(0.01, duration - 0.2 - hitAt);
        const a = (i / 12) * Math.PI * 2;
        const rad = 1.6 + ip * (5.5 + (i % 3) * 1.8);
        sp.position.set(fwd.x * 2.4 + Math.cos(a) * rad, 0.65 + ip * (2.2 + (i % 4) * 0.8), fwd.z * 2.4 + Math.sin(a) * rad);
        sp.scale.setScalar(2.4 + ip * 3.8);
        sp.material.opacity = Math.max(0, Math.sin(ip * Math.PI) * 0.56);
      }
    });
  } else if (rig.style === 'omega_sovereign') {
    if (rig.sigilHalo) {
      rig.sigilHalo.rotation.y = elapsed * 1.65;
      rig.sigilHalo.position.y = 0.35 + Math.max(0, heroOffsetY * 0.35);
      const sScale = 0.7 + Math.min(1, elapsed / 1.8) * 0.65;
      rig.sigilHalo.scale.setScalar(sScale);
    }

    const singActive = elapsed >= 1.2 && elapsed <= 6.3;
    if (rig.singularityCore) {
      rig.singularityCore.visible = singActive;
      if (singActive) {
        const sp = THREE.MathUtils.clamp((elapsed - 1.2) / 3.2, 0, 1);
        const collapse = elapsed > 4.6 ? Math.max(0.05, 1 - (elapsed - 4.6) / 1.7) : 1;
        rig.singularityCore.scale.setScalar((0.35 + sp * 1.55) * collapse);
        if (rig.singularityShell) {
          rig.singularityShell.rotation.set(elapsed * 3.2, elapsed * 4.5, 0);
        }
      }
    }

    rig.energyStreams?.forEach((stream, i) => {
      const show = elapsed >= 1.4 && elapsed < 4.7;
      stream.visible = show;
      if (show) {
        const ep = Math.min(1, (elapsed - 1.4) / 1.5);
        (stream.material as THREE.MeshBasicMaterial).opacity = ep * (0.35 + Math.sin(elapsed * 20 + i) * 0.2);
      }
    });

    const rainActive = elapsed >= 4.4 && elapsed <= duration - 0.3;
    rig.orbitalPillars?.forEach((pil, i) => {
      const pStart = 4.4 + i * 0.14;
      const show = rainActive && elapsed >= pStart;
      pil.mesh.visible = show;
      pil.ring.visible = show;
      if (show) {
        const rp = THREE.MathUtils.clamp((elapsed - pStart) / 2.1, 0, 1);
        const radScale = 0.65 + Math.sin(Math.min(1, rp * 2.5) * Math.PI * 0.5) * 0.85;
        pil.mesh.scale.set(radScale, 1, radScale);
        pil.ring.scale.setScalar(0.8 + rp * 3.2);
        const op = rp < 0.65 ? 0.62 : Math.max(0, 0.62 * (1 - (rp - 0.65) / 0.35));
        (pil.mesh.material as THREE.MeshBasicMaterial).opacity = op;
        (pil.ring.material as THREE.MeshBasicMaterial).opacity = op * 1.15;
      }
    });
  }
}
