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
  createVolumetricSlashMaterial,
  createVortexFunnelMaterial,
} from './realisticVfxShaders';

export type Batch7Style =
  | 'naruto_shadow_clone'
  | 'naruto_kurama_bijuu'
  | 'luffy_gear_evolution';

export interface Batch7PropRig {
  style: Batch7Style;
  group: THREE.Group;
  dispose: () => void;

  // Naruto Base — Shadow Clone Jutsu Barrage & Twin Rasenshuriken
  cloneRigs?: Array<{
    group: THREE.Group;
    leftArm: THREE.Group;
    rightArm: THREE.Group;
    leftLeg: THREE.Group;
    rightLeg: THREE.Group;
    rasengan: THREE.Mesh;
    angleOffset: number;
    radius: number;
  }>;
  cloneSmokeSprites?: THREE.Sprite[];
  cloneSkyTint?: THREE.Mesh;
  cloneChakraRings?: THREE.Mesh[];
  rasenshurikens?: Array<{
    group: THREE.Group;
    blades: THREE.Group;
    core: THREE.Mesh;
  }>;
  cloneImpactDome?: THREE.Mesh;
  cloneWindStreaks?: THREE.Mesh[];
  cloneCraterDecal?: THREE.Mesh;

  // Naruto Awakened/Other Forms — Kurama Nine-Tails Avatar & Bijuu Dama
  kuramaSkyDome?: THREE.Mesh;
  kuramaGroundSeal?: THREE.Mesh;
  kuramaAvatar?: THREE.Group;
  kuramaTails?: THREE.Group[];
  kuramaHead?: THREE.Group;
  kuramaArms?: THREE.Group[];
  kuramaTruthOrbs?: THREE.Mesh[];
  kuramaBijuuOrb?: THREE.Mesh;
  kuramaBijuuHalo?: THREE.Sprite;
  kuramaBeamGroup?: THREE.Group;
  kuramaDetonationDome?: THREE.Mesh;
  kuramaShockRings?: THREE.Mesh[];
  kuramaLightning?: THREE.Mesh[];
  kuramaShards?: THREE.Mesh[];
  kuramaCraterDecal?: THREE.Mesh;

  // Monkey D. Luffy — Base -> Gear 2 -> Gear 3 -> Gear 4 -> Gear 5 Sun God Nika & Bajrang Gun
  luffyMoonDome?: THREE.Mesh;
  luffyFullMoon?: THREE.Mesh;
  luffySteamPlumes?: THREE.Sprite[];
  luffyJetRings?: THREE.Mesh[];
  luffyJetPunches?: THREE.Mesh[];
  luffyHakiAura?: THREE.Mesh;
  luffySnakemanTrails?: THREE.Mesh[];
  luffyHagoromoCloud?: THREE.Group;
  luffyDrumRings?: THREE.Mesh[];
  luffyConquerorBolts?: THREE.Mesh[];
  luffyBajrangFist?: THREE.Group;
  luffyBajrangShockRings?: THREE.Mesh[];
  luffyBajrangDome?: THREE.Mesh;
  luffyToonClouds?: THREE.Sprite[];
  luffyRocks?: THREE.Mesh[];
  luffyCraterDecal?: THREE.Mesh;
  luffyDustSprites?: THREE.Sprite[];
}

const _tmpV = new THREE.Vector3();
const _tmpDir = new THREE.Vector3();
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

function resolveTargets(
  origin: THREE.Vector3,
  fwd: THREE.Vector3,
  right: THREE.Vector3,
  targetPositions?: THREE.Vector3[]
): { center: THREE.Vector3; points: THREE.Vector3[] } {
  if (targetPositions && targetPositions.length > 0) {
    const center = new THREE.Vector3();
    const pts = targetPositions.slice(0, 4).map(p => {
      const lp = p.clone().sub(origin);
      center.add(lp);
      return lp;
    });
    center.divideScalar(pts.length);
    return { center, points: pts };
  }
  const center = fwd.clone().multiplyScalar(9.5);
  const pts = [0, 1, 2, 3].map(i => {
    const a = (i / 4) * Math.PI * 2 + 0.4;
    return center.clone().addScaledVector(right, Math.cos(a) * 4.0).addScaledVector(fwd, Math.sin(a) * 3.8);
  });
  return { center, points: pts };
}

function createKuramaSealTexture(accentHex = '#fbbf24'): THREE.CanvasTexture {
  const s = 512;
  const c = document.createElement('canvas');
  c.width = s;
  c.height = s;
  const ctx = c.getContext('2d')!;
  const cx = s / 2;
  const cy = s / 2;
  ctx.clearRect(0, 0, s, s);

  const g = ctx.createRadialGradient(cx, cy, 10, cx, cy, s * 0.48);
  g.addColorStop(0, 'rgba(255, 237, 213, 0.55)');
  g.addColorStop(0.4, 'rgba(249, 115, 22, 0.35)');
  g.addColorStop(0.85, 'rgba(234, 88, 12, 0.14)');
  g.addColorStop(1, 'rgba(0, 0, 0, 0)');
  ctx.fillStyle = g;
  ctx.fillRect(0, 0, s, s);

  ctx.strokeStyle = accentHex;
  ctx.lineWidth = 6;
  ctx.beginPath();
  ctx.arc(cx, cy, s * 0.42, 0, Math.PI * 2);
  ctx.stroke();

  ctx.lineWidth = 3;
  ctx.beginPath();
  ctx.arc(cx, cy, s * 0.32, 0, Math.PI * 2);
  ctx.stroke();

  // Eight-Trigrams seal spokes & magatama dots
  for (let i = 0; i < 8; i++) {
    const a = (i / 8) * Math.PI * 2;
    ctx.beginPath();
    ctx.moveTo(cx + Math.cos(a) * s * 0.16, cy + Math.sin(a) * s * 0.16);
    ctx.lineTo(cx + Math.cos(a) * s * 0.42, cy + Math.sin(a) * s * 0.42);
    ctx.stroke();
    ctx.fillStyle = '#090306';
    ctx.beginPath();
    ctx.arc(cx + Math.cos(a) * s * 0.37, cy + Math.sin(a) * s * 0.37, 9, 0, Math.PI * 2);
    ctx.fill();
  }
  const tex = new THREE.CanvasTexture(c);
  tex.colorSpace = THREE.SRGBColorSpace;
  return tex;
}

// =============================================================================
// 1. NARUTO BASE — SHADOW CLONE JUTSU (Kage Bunshin) + TWIN RASENSHURIKEN
// =============================================================================
function buildNarutoShadowCloneRig(): Batch7PropRig {
  const group = new THREE.Group();
  const smokeTex = createSoftSmokeTexture(256);
  const glowBlue = createRadialGlowTexture('#bae6fd', '#0284c7', 256);
  const glowOrange = createRadialGlowTexture('#fde047', '#ea580c', 256);

  const cloneSkyTint = new THREE.Mesh(
    new THREE.SphereGeometry(48, 30, 22),
    createVolumetricCloudDomeMaterial('#070d1f', '#1e3a8a', '#38bdf8')
  );
  cloneSkyTint.visible = false;
  group.add(cloneSkyTint);

  const orangeMat = new THREE.MeshStandardMaterial({
    color: '#ea580c',
    roughness: 0.55,
    metalness: 0.1,
    emissive: '#9a3412',
    emissiveIntensity: 0.25,
  });
  const blackMat = new THREE.MeshStandardMaterial({ color: '#18181b', roughness: 0.65, metalness: 0.2 });
  const skinMat = new THREE.MeshStandardMaterial({ color: '#f5c79e', roughness: 0.6, metalness: 0.0 });
  const hairMat = new THREE.MeshStandardMaterial({
    color: '#facc15',
    emissive: '#eab308',
    emissiveIntensity: 0.25,
    roughness: 0.5,
  });
  const plateMat = new THREE.MeshStandardMaterial({ color: '#cbd5e1', metalness: 0.85, roughness: 0.22 });

  // 8 Sculpted Naruto Shadow Clones
  const cloneRigs: NonNullable<Batch7PropRig['cloneRigs']> = [];
  for (let i = 0; i < 8; i++) {
    const cg = new THREE.Group();
    const leftLeg = new THREE.Group();
    leftLeg.position.set(-0.15, 0.82, 0);
    const rightLeg = new THREE.Group();
    rightLeg.position.set(0.15, 0.82, 0);
    [leftLeg, rightLeg].forEach(leg => {
      const thigh = new THREE.Mesh(new THREE.BoxGeometry(0.18, 0.72, 0.2), orangeMat);
      thigh.position.y = -0.36;
      const shoe = new THREE.Mesh(new THREE.BoxGeometry(0.18, 0.14, 0.3), blackMat);
      shoe.position.set(0, -0.75, 0.06);
      leg.add(thigh, shoe);
    });

    const torso = new THREE.Mesh(new THREE.BoxGeometry(0.46, 0.62, 0.28), orangeMat);
    torso.position.y = 1.15;
    const jacketTop = new THREE.Mesh(new THREE.BoxGeometry(0.48, 0.24, 0.3), blackMat);
    jacketTop.position.y = 1.36;
    const headband = new THREE.Mesh(new THREE.CylinderGeometry(0.175, 0.175, 0.075, 10), blackMat);
    headband.position.y = 1.72;
    const plate = new THREE.Mesh(new THREE.BoxGeometry(0.16, 0.065, 0.05), plateMat);
    plate.position.set(0, 1.72, 0.165);
    const head = new THREE.Mesh(new THREE.SphereGeometry(0.17, 12, 10), skinMat);
    head.position.y = 1.66;
    const hair = new THREE.Mesh(new THREE.ConeGeometry(0.22, 0.26, 7), hairMat);
    hair.position.set(0, 1.84, -0.02);
    // Side spiky hair tufts
    const spikeL = new THREE.Mesh(new THREE.ConeGeometry(0.08, 0.2, 4), hairMat);
    spikeL.rotation.z = 0.9;
    spikeL.position.set(-0.18, 1.76, 0);
    const spikeR = new THREE.Mesh(new THREE.ConeGeometry(0.08, 0.2, 4), hairMat);
    spikeR.rotation.z = -0.9;
    spikeR.position.set(0.18, 1.76, 0);

    const leftArm = new THREE.Group();
    leftArm.position.set(-0.31, 1.4, 0);
    const rightArm = new THREE.Group();
    rightArm.position.set(0.31, 1.4, 0);
    [leftArm, rightArm].forEach(arm => {
      const a = new THREE.Mesh(new THREE.CylinderGeometry(0.07, 0.06, 0.56, 7), blackMat);
      a.position.y = -0.28;
      const hand = new THREE.Mesh(new THREE.SphereGeometry(0.065, 8, 8), skinMat);
      hand.position.y = -0.56;
      arm.add(a, hand);
    });

    // Spinning blue Rasengan sphere held in right hand!
    const rasengan = new THREE.Mesh(
      new THREE.SphereGeometry(0.24, 14, 12),
      makeAdditive('#7dd3fc', 0.92, false)
    );
    rasengan.position.set(0, -0.62, 0.22);
    const rShell = new THREE.Mesh(
      new THREE.TorusGeometry(0.26, 0.03, 6, 20),
      makeAdditive('#e0f2fe', 0.85)
    );
    rasengan.add(rShell);
    rightArm.add(rasengan);

    cg.add(leftLeg, rightLeg, torso, jacketTop, head, headband, plate, hair, spikeL, spikeR, leftArm, rightArm);
    cg.visible = false;
    group.add(cg);

    cloneRigs.push({
      group: cg,
      leftArm,
      rightArm,
      leftLeg,
      rightLeg,
      rasengan,
      angleOffset: (i / 8) * Math.PI * 2,
      radius: i % 2 === 0 ? 2.8 : 4.1,
    });
  }

  // 24 Poof Smoke Sprites for iconic white Shadow Clone summon burst
  const cloneSmokeSprites: THREE.Sprite[] = [];
  for (let i = 0; i < 24; i++) {
    const sp = new THREE.Sprite(
      new THREE.SpriteMaterial({
        map: smokeTex,
        color: i % 3 === 0 ? '#f8fafc' : '#e2e8f0',
        transparent: true,
        opacity: 0,
        depthWrite: false,
      })
    );
    sp.visible = false;
    group.add(sp);
    cloneSmokeSprites.push(sp);
  }

  // Concentric Wind Chakra Rings on ground
  const cloneChakraRings: THREE.Mesh[] = [];
  for (let i = 0; i < 3; i++) {
    const cr = new THREE.Mesh(
      new THREE.RingGeometry(1.4 + i * 0.7, 1.65 + i * 0.7, 48),
      makeAdditive(i === 1 ? '#fde047' : '#38bdf8', 0)
    );
    cr.rotation.x = -Math.PI / 2;
    cr.position.y = 0.14;
    cr.visible = false;
    group.add(cr);
    cloneChakraRings.push(cr);
  }

  // Twin Giant Spinning Wind Style: Rasenshuriken with FBM plasma wind blades!
  const rasenshurikens: NonNullable<Batch7PropRig['rasenshurikens']> = [];
  for (let r = 0; r < 2; r++) {
    const rg = new THREE.Group();
    const core = new THREE.Mesh(
      new THREE.SphereGeometry(0.68, 24, 18),
      createSolarPlasmaMaterial('#ffffff', '#38bdf8', '#0284c7')
    );
    const blades = new THREE.Group();
    const bladeGeo = new THREE.PlaneGeometry(3.2, 1.05);
    bladeGeo.translate(1.6, 0, 0);
    const bladeMat = createVolumetricSlashMaterial('#ffffff', '#38bdf8');
    for (let b = 0; b < 4; b++) {
      const bm = new THREE.Mesh(bladeGeo, bladeMat);
      bm.rotation.y = (b * Math.PI) / 2;
      bm.rotation.x = Math.PI * 0.44;
      blades.add(bm);
    }
    const halo = new THREE.Sprite(
      new THREE.SpriteMaterial({
        map: r === 0 ? glowBlue : glowOrange,
        transparent: true,
        opacity: 0.85,
        blending: THREE.AdditiveBlending,
        depthWrite: false,
      })
    );
    halo.scale.setScalar(4.8);
    rg.add(core, blades, halo);
    rg.visible = false;
    group.add(rg);
    rasenshurikens.push({ group: rg, blades, core });
  }

  const cloneImpactDome = new THREE.Mesh(
    new THREE.SphereGeometry(2.5, 32, 24),
    createVortexFunnelMaterial({
      colorLow: '#0284c7',
      colorHigh: '#e0f2fe',
      accentColor: '#fde047',
    })
  );
  cloneImpactDome.visible = false;
  group.add(cloneImpactDome);

  const cloneWindStreaks: THREE.Mesh[] = [];
  for (let i = 0; i < 8; i++) {
    const w = new THREE.Mesh(
      new THREE.TorusGeometry(2.6 + i * 0.45, 0.14, 10, 44),
      createShockwaveRingMaterial(i % 2 === 0 ? '#ffffff' : '#38bdf8', '#0284c7')
    );
    w.rotation.x = Math.PI / 2 + (i % 3 - 1) * 0.25;
    w.visible = false;
    group.add(w);
    cloneWindStreaks.push(w);
  }

  const cloneCraterDecal = new THREE.Mesh(
    new THREE.PlaneGeometry(18, 18),
    new THREE.MeshBasicMaterial({
      map: createGroundCraterDecalTexture('#38bdf8', '#fde047', 512),
      transparent: true,
      opacity: 0,
      depthWrite: false,
      polygonOffset: true,
      polygonOffsetFactor: -1,
      polygonOffsetUnits: -1,
    })
  );
  cloneCraterDecal.rotation.x = -Math.PI / 2;
  cloneCraterDecal.visible = false;
  group.add(cloneCraterDecal);

  return {
    style: 'naruto_shadow_clone',
    group,
    cloneRigs,
    cloneSmokeSprites,
    cloneSkyTint,
    cloneChakraRings,
    rasenshurikens,
    cloneImpactDome,
    cloneWindStreaks,
    cloneCraterDecal,
    dispose: () => disposeGroup(group),
  };
}

// =============================================================================
// 2. NARUTO OTHER FORMS — KURAMA NINE-TAILS AVATAR & BIJUU DAMA (Baryon-aware!)
// =============================================================================
function buildNarutoKuramaRig(isBaryon: boolean): Batch7PropRig {
  const group = new THREE.Group();
  const primary = isBaryon ? '#ef4444' : '#f97316';
  const secondary = isBaryon ? '#fb923c' : '#fde047';
  const coreCol = isBaryon ? '#fef08a' : '#fffbeb';
  const glowTex = createRadialGlowTexture(secondary, primary, 256);

  const kuramaSkyDome = new THREE.Mesh(
    new THREE.SphereGeometry(52, 32, 24),
    createVolumetricCloudDomeMaterial(
      isBaryon ? '#140203' : '#120802',
      isBaryon ? '#450a0a' : '#431407',
      secondary
    )
  );
  kuramaSkyDome.visible = false;
  group.add(kuramaSkyDome);

  const kuramaGroundSeal = new THREE.Mesh(
    new THREE.PlaneGeometry(18, 18),
    new THREE.MeshBasicMaterial({
      map: createKuramaSealTexture(secondary),
      transparent: true,
      opacity: 0,
      blending: THREE.AdditiveBlending,
      side: THREE.DoubleSide,
      depthWrite: false,
      polygonOffset: true,
      polygonOffsetFactor: -1,
      polygonOffsetUnits: -1,
    })
  );
  kuramaGroundSeal.rotation.x = -Math.PI / 2;
  kuramaGroundSeal.position.y = 0.08;
  kuramaGroundSeal.visible = false;
  group.add(kuramaGroundSeal);

  // Colossal Translucent Volumetric-Fire Chakra Kurama Avatar (Nine-Tails!)
  const kuramaAvatar = new THREE.Group();
  const chakraShellMat = createSolarPlasmaMaterial(coreCol, primary, isBaryon ? '#7f1d1d' : '#9a3412');
  chakraShellMat.uniforms.uOpacity.value = 0.78;
  const chakraHighlightMat = new THREE.MeshBasicMaterial({
    color: secondary,
    transparent: true,
    opacity: 0.72,
    blending: THREE.AdditiveBlending,
    depthWrite: false,
  });
  const eyeMat = new THREE.MeshBasicMaterial({ color: '#ffffff' });

  // Torso / ribcage aura mass
  const chest = new THREE.Mesh(new THREE.CylinderGeometry(2.1, 1.35, 3.8, 10), chakraShellMat);
  chest.position.set(0, 3.2, -1.6);
  const chestCore = new THREE.Mesh(new THREE.CylinderGeometry(1.35, 0.9, 3.2, 10), chakraHighlightMat);
  chestCore.position.set(0, 3.2, -1.5);
  kuramaAvatar.add(chest, chestCore);

  // Fierce Sculpted Kurama Fox Head
  const kuramaHead = new THREE.Group();
  kuramaHead.position.set(0, 5.45, -1.1);
  const skull = new THREE.Mesh(new THREE.SphereGeometry(1.25, 14, 12), chakraShellMat);
  skull.scale.set(1.05, 0.88, 1.25);
  const snout = new THREE.Mesh(new THREE.ConeGeometry(0.68, 2.0, 6), chakraHighlightMat);
  snout.rotation.x = Math.PI * 0.5;
  snout.position.set(0, -0.08, 1.35);
  const lowerJaw = new THREE.Mesh(new THREE.ConeGeometry(0.5, 1.55, 5), chakraShellMat);
  lowerJaw.rotation.x = Math.PI * 0.62;
  lowerJaw.position.set(0, -0.55, 1.15);
  // Pointed tall fox ears
  [-1, 1].forEach(side => {
    const ear = new THREE.Mesh(new THREE.ConeGeometry(0.42, 2.1, 5), chakraHighlightMat);
    ear.position.set(side * 0.78, 1.35, -0.2);
    ear.rotation.z = side * -0.35;
    ear.rotation.x = -0.18;
    const eye = new THREE.Mesh(new THREE.BoxGeometry(0.48, 0.14, 0.12), eyeMat);
    eye.position.set(side * 0.52, 0.22, 1.1);
    eye.rotation.z = side * -0.24;
    kuramaHead.add(ear, eye);
  });
  kuramaHead.add(skull, snout, lowerJaw);
  kuramaAvatar.add(kuramaHead);

  // Muscular chakra arms framing Naruto
  const kuramaArms: THREE.Group[] = [];
  [-1, 1].forEach(side => {
    const arm = new THREE.Group();
    arm.position.set(side * 2.35, 4.1, -1.1);
    const upper = new THREE.Mesh(new THREE.CylinderGeometry(0.62, 0.52, 2.6, 8), chakraShellMat);
    upper.position.set(0, -0.9, 0.65);
    upper.rotation.x = -0.65;
    const claw = new THREE.Mesh(new THREE.ConeGeometry(0.55, 1.4, 6), chakraHighlightMat);
    claw.position.set(0, -1.85, 1.75);
    claw.rotation.x = Math.PI * 0.45;
    arm.add(upper, claw);
    kuramaAvatar.add(arm);
    kuramaArms.push(arm);
  });

  // 9 Iconic Whipping Chakra Tails fanning behind Kurama!
  const kuramaTails: THREE.Group[] = [];
  for (let i = 0; i < 9; i++) {
    const tg = new THREE.Group();
    const frac = (i - 4) / 4; // -1 .. 1
    tg.position.set(frac * 1.4, 1.8, -2.5);
    const tailCurve = new THREE.CatmullRomCurve3([
      new THREE.Vector3(0, 0, 0),
      new THREE.Vector3(frac * 2.4, 1.8 + Math.abs(frac) * 0.9, -1.8),
      new THREE.Vector3(frac * 4.4, 4.4 + (i % 2) * 1.1, -3.2),
      new THREE.Vector3(frac * 5.2, 6.4 - Math.abs(frac) * 1.2, -1.6),
    ]);
    const tailMesh = new THREE.Mesh(
      new THREE.TubeGeometry(tailCurve, 18, 0.42, 8, false),
      i % 2 === 0 ? chakraHighlightMat : chakraShellMat
    );
    tg.add(tailMesh);
    kuramaAvatar.add(tg);
    kuramaTails.push(tg);
  }
  kuramaAvatar.visible = false;
  group.add(kuramaAvatar);

  // 6 Orbiting Black Truth-Seeking Orbs
  const kuramaTruthOrbs: THREE.Mesh[] = [];
  const tsoMat = new THREE.MeshStandardMaterial({
    color: '#09090b',
    emissive: isBaryon ? '#ef4444' : '#f59e0b',
    emissiveIntensity: 0.45,
    roughness: 0.12,
    metalness: 0.85,
  });
  for (let i = 0; i < 6; i++) {
    const orb = new THREE.Mesh(new THREE.SphereGeometry(0.24, 14, 12), tsoMat);
    orb.visible = false;
    group.add(orb);
    kuramaTruthOrbs.push(orb);
  }

  // Condensed Tailed Beast Bomb (Bijuu Dama)
  const kuramaBijuuOrb = new THREE.Mesh(
    new THREE.SphereGeometry(1.15, 28, 22),
    createSolarPlasmaMaterial(coreCol, primary, '#18050a')
  );
  kuramaBijuuOrb.visible = false;
  group.add(kuramaBijuuOrb);

  const kuramaBijuuHalo = new THREE.Sprite(
    new THREE.SpriteMaterial({
      map: glowTex,
      transparent: true,
      opacity: 0,
      blending: THREE.AdditiveBlending,
      depthWrite: false,
    })
  );
  kuramaBijuuHalo.visible = false;
  group.add(kuramaBijuuHalo);

  // Colossal Volumetric Bijuu Beam Tube + Detonation Supernova Dome
  const kuramaBeamGroup = new THREE.Group();
  const beamCore = new THREE.Mesh(
    new THREE.CylinderGeometry(0.65, 1.05, 30, 18, 1, true).rotateX(Math.PI / 2).translate(0, 0, 15),
    createEnergyBeamMaterial('#ffffff', secondary)
  );
  const beamOuter = new THREE.Mesh(
    new THREE.CylinderGeometry(1.55, 2.35, 30, 22, 1, true).rotateX(Math.PI / 2).translate(0, 0, 15),
    createEnergyBeamMaterial(secondary, primary)
  );
  kuramaBeamGroup.add(beamCore, beamOuter);
  kuramaBeamGroup.visible = false;
  group.add(kuramaBeamGroup);

  const kuramaDetonationDome = new THREE.Mesh(
    new THREE.SphereGeometry(2.8, 32, 24),
    createSolarPlasmaMaterial('#ffffff', secondary, primary)
  );
  kuramaDetonationDome.visible = false;
  group.add(kuramaDetonationDome);

  const kuramaShockRings: THREE.Mesh[] = [];
  for (let i = 0; i < 4; i++) {
    const sr = new THREE.Mesh(
      new THREE.TorusGeometry(2.1 + i * 0.45, 0.22, 12, 56),
      createShockwaveRingMaterial('#ffffff', secondary)
    );
    sr.rotation.x = Math.PI * 0.5 + (i - 1.5) * 0.22;
    sr.visible = false;
    group.add(sr);
    kuramaShockRings.push(sr);
  }

  const kuramaLightning: THREE.Mesh[] = [];
  for (let i = 0; i < 10; i++) {
    const a = (i / 10) * Math.PI * 2;
    const pStart = new THREE.Vector3(Math.cos(a) * 1.4, 2.2, Math.sin(a) * 1.4);
    const pEnd = new THREE.Vector3(Math.cos(a + 0.35) * 11.5, 0.4 + (i % 4) * 1.5, Math.sin(a + 0.35) * 11.5);
    const bolt = new THREE.Mesh(
      createJaggedLightningGeometry(pStart, pEnd, 12, 1.15, 0.11, i * 1.85 + 0.3),
      makeAdditive(i % 2 === 0 ? secondary : '#ffffff', 0)
    );
    bolt.visible = false;
    group.add(bolt);
    kuramaLightning.push(bolt);
  }

  const kuramaShards: THREE.Mesh[] = [];
  const shardGeo = new THREE.OctahedronGeometry(0.32, 0);
  for (let i = 0; i < 28; i++) {
    const sh = new THREE.Mesh(
      shardGeo,
      new THREE.MeshBasicMaterial({ color: i % 2 === 0 ? secondary : primary, transparent: true, opacity: 0.9 })
    );
    const a = (i / 28) * Math.PI * 2 + (i % 5) * 0.2;
    sh.userData.dir = new THREE.Vector3(Math.cos(a), 0.25 + (i % 4) * 0.2, Math.sin(a)).normalize();
    sh.userData.speed = 6.5 + (i % 6) * 1.8;
    sh.visible = false;
    group.add(sh);
    kuramaShards.push(sh);
  }

  const kuramaCraterDecal = new THREE.Mesh(
    new THREE.PlaneGeometry(22, 22),
    new THREE.MeshBasicMaterial({
      map: createGroundCraterDecalTexture(secondary, primary, 512),
      transparent: true,
      opacity: 0,
      depthWrite: false,
      polygonOffset: true,
      polygonOffsetFactor: -1,
      polygonOffsetUnits: -1,
    })
  );
  kuramaCraterDecal.rotation.x = -Math.PI / 2;
  kuramaCraterDecal.visible = false;
  group.add(kuramaCraterDecal);

  return {
    style: 'naruto_kurama_bijuu',
    group,
    kuramaSkyDome,
    kuramaGroundSeal,
    kuramaAvatar,
    kuramaTails,
    kuramaHead,
    kuramaArms,
    kuramaTruthOrbs,
    kuramaBijuuOrb,
    kuramaBijuuHalo,
    kuramaBeamGroup,
    kuramaDetonationDome,
    kuramaShockRings,
    kuramaLightning,
    kuramaShards,
    kuramaCraterDecal,
    dispose: () => disposeGroup(group),
  };
}

// =============================================================================
// 3. MONKEY D. LUFFY — BASE -> GEAR 2 -> GEAR 3 -> GEAR 4 -> GEAR 5 BAJRANG GUN
// =============================================================================
function buildLuffyGearEvolutionRig(): Batch7PropRig {
  const group = new THREE.Group();
  const smokeTex = createSoftSmokeTexture(256);
  const moonTex = createRadialGlowTexture('#ffffff', '#cbd5e1', 256);

  // Volumetric Moonlight Storm Dome for Gear 5 Sun God Nika Awakening
  const luffyMoonDome = new THREE.Mesh(
    new THREE.SphereGeometry(54, 32, 24),
    createVolumetricCloudDomeMaterial('#030712', '#1e293b', '#94a3b8')
  );
  luffyMoonDome.visible = false;
  group.add(luffyMoonDome);

  // Giant Luminous Full Moon behind Gear 5 Luffy
  const luffyFullMoon = new THREE.Mesh(
    new THREE.CircleGeometry(7.2, 48),
    new THREE.MeshBasicMaterial({
      map: moonTex,
      color: '#f8fafc',
      transparent: true,
      opacity: 0,
      blending: THREE.AdditiveBlending,
      side: THREE.DoubleSide,
      depthWrite: false,
    })
  );
  luffyFullMoon.visible = false;
  group.add(luffyFullMoon);

  // Gear 2 Rose-Red Steam Plumes
  const luffySteamPlumes: THREE.Sprite[] = [];
  for (let i = 0; i < 18; i++) {
    const sp = new THREE.Sprite(
      new THREE.SpriteMaterial({
        map: smokeTex,
        color: i % 3 === 0 ? '#ffe4e6' : i % 3 === 1 ? '#fda4af' : '#f8fafc',
        transparent: true,
        opacity: 0,
        depthWrite: false,
      })
    );
    sp.visible = false;
    group.add(sp);
    luffySteamPlumes.push(sp);
  }

  // Gear 2 Sonic Steam Rings + Rapid Jet Gatling Fist Afterimages
  const luffyJetRings: THREE.Mesh[] = [];
  const luffyJetPunches: THREE.Mesh[] = [];
  for (let i = 0; i < 6; i++) {
    const jr = new THREE.Mesh(
      new THREE.RingGeometry(0.95, 1.35, 36),
      makeAdditive(i % 2 === 0 ? '#fda4af' : '#ffffff', 0)
    );
    jr.visible = false;
    group.add(jr);
    luffyJetRings.push(jr);

    const jp = new THREE.Mesh(
      new THREE.SphereGeometry(0.32, 12, 10),
      makeAdditive('#fb7185', 0)
    );
    jp.scale.set(1.0, 1.0, 2.8);
    jp.visible = false;
    group.add(jp);
    luffyJetPunches.push(jp);
  }

  // Gear 3 / 4 Glossy Armament Haki Aura Shell + Snakeman Zig-Zag Trails
  const luffyHakiAura = new THREE.Mesh(
    new THREE.SphereGeometry(1.75, 24, 18),
    createSolarPlasmaMaterial('#ef4444', '#18181b', '#7f1d1d')
  );
  luffyHakiAura.visible = false;
  group.add(luffyHakiAura);

  const luffySnakemanTrails: THREE.Mesh[] = [];
  for (let i = 0; i < 8; i++) {
    const a = (i / 8) * Math.PI * 2;
    const pStart = new THREE.Vector3(Math.cos(a) * 1.1, 1.3, Math.sin(a) * 1.1);
    const pEnd = new THREE.Vector3(Math.cos(a + 0.5) * 9.5, 1.1 + (i % 3) * 0.9, Math.sin(a + 0.5) * 9.5);
    const bolt = new THREE.Mesh(
      createJaggedLightningGeometry(pStart, pEnd, 10, 0.95, 0.14, i * 1.7 + 0.2),
      makeAdditive(i % 2 === 0 ? '#ef4444' : '#fbbf24', 0)
    );
    bolt.visible = false;
    group.add(bolt);
    luffySnakemanTrails.push(bolt);
  }

  // Gear 5 Flowing White Hagoromo Cloud Halo orbiting Luffy!
  const luffyHagoromoCloud = new THREE.Group();
  const cloudMat = new THREE.MeshBasicMaterial({
    color: '#f8fafc',
    transparent: true,
    opacity: 0.92,
    depthWrite: false,
  });
  for (let i = 0; i < 16; i++) {
    const a = (i / 16) * Math.PI * 2;
    const puff = new THREE.Mesh(new THREE.SphereGeometry(0.32 + (i % 3) * 0.08, 12, 10), cloudMat);
    puff.position.set(Math.cos(a) * 1.45, Math.sin(a) * 0.85, Math.sin(a) * 0.55 - 0.35);
    luffyHagoromoCloud.add(puff);
  }
  luffyHagoromoCloud.visible = false;
  group.add(luffyHagoromoCloud);

  // Drums of Liberation Concentric White-Gold Pulse Rings
  const luffyDrumRings: THREE.Mesh[] = [];
  for (let i = 0; i < 4; i++) {
    const dr = new THREE.Mesh(
      new THREE.RingGeometry(1.5, 1.95, 48),
      makeAdditive(i % 2 === 0 ? '#ffffff' : '#fde047', 0)
    );
    dr.rotation.x = -Math.PI / 2;
    dr.position.y = 0.16;
    dr.visible = false;
    group.add(dr);
    luffyDrumRings.push(dr);
  }

  // Black-Crimson Supreme King Conqueror's Haki Lightning Bolts
  const luffyConquerorBolts: THREE.Mesh[] = [];
  for (let i = 0; i < 12; i++) {
    const a = (i / 12) * Math.PI * 2;
    const pStart = new THREE.Vector3(Math.cos(a) * 0.8, 1.8, Math.sin(a) * 0.8);
    const pEnd = new THREE.Vector3(Math.cos(a + 0.3) * 13.0, 0.2 + (i % 4) * 2.2, Math.sin(a + 0.3) * 13.0);
    const bolt = new THREE.Mesh(
      createJaggedLightningGeometry(pStart, pEnd, 14, 1.35, i % 2 === 0 ? 0.15 : 0.1, i * 2.3 + 0.5),
      makeAdditive(i % 3 === 0 ? '#09090b' : '#ef4444', 0)
    );
    bolt.visible = false;
    group.add(bolt);
    luffyConquerorBolts.push(bolt);
  }

  // COLOSSAL GEAR 5 BAJRANG GUN GIANT HAKI FIST!
  const luffyBajrangFist = new THREE.Group();
  const hakiMat = new THREE.MeshPhysicalMaterial({
    color: '#0b0b12',
    emissive: '#be123c',
    emissiveIntensity: 0.42,
    roughness: 0.18,
    metalness: 0.85,
    clearcoat: 1.0,
    clearcoatRoughness: 0.1,
  });
  const whiteArmMat = new THREE.MeshStandardMaterial({
    color: '#f8fafc',
    emissive: '#cbd5e1',
    emissiveIntensity: 0.25,
    roughness: 0.4,
  });

  // Sculpted back-hand metacarpal dome + rounded palm base
  const palm = new THREE.Mesh(new THREE.SphereGeometry(2.85, 24, 18), hakiMat);
  palm.scale.set(1.05, 0.88, 0.92);
  palm.position.y = 0.25;
  const wrist = new THREE.Mesh(new THREE.CylinderGeometry(2.35, 2.55, 2.4, 20), hakiMat);
  wrist.position.y = 2.45;
  // 4 articulated 3-joint curled Haki fingers (proximal + middle + distal knuckles)
  for (let k = 0; k < 4; k++) {
    const fx = -1.75 + k * 1.15;
    const prox = new THREE.Mesh(new THREE.CylinderGeometry(0.46, 0.52, 1.85, 12), hakiMat);
    prox.position.set(fx, -1.35, 0.95);
    prox.rotation.x = 0.48;
    const mid = new THREE.Mesh(new THREE.CylinderGeometry(0.42, 0.46, 1.55, 12), hakiMat);
    mid.position.set(fx, -2.15, 0.15);
    mid.rotation.x = 1.35;
    const knuckleCap = new THREE.Mesh(new THREE.SphereGeometry(0.56, 12, 10), hakiMat);
    knuckleCap.position.set(fx, -1.95, 1.25);
    luffyBajrangFist.add(prox, mid, knuckleCap);
  }
  // Articulated thumb locked tightly across knuckles
  const thumb = new THREE.Mesh(new THREE.CylinderGeometry(0.62, 0.78, 2.9, 14), hakiMat);
  thumb.rotation.z = Math.PI * 0.46;
  thumb.position.set(-0.35, -1.55, 2.15);
  // Giant forearm stretching into storm clouds + billowing Gear 5 cloud cuff
  const forearm = new THREE.Mesh(new THREE.CylinderGeometry(2.45, 2.15, 12.5, 20), hakiMat);
  forearm.position.y = 8.4;
  const cloudCuff = new THREE.Mesh(new THREE.TorusGeometry(2.85, 0.85, 12, 28), whiteArmMat);
  cloudCuff.rotation.x = Math.PI / 2;
  cloudCuff.position.y = 12.2;
  // Glowing crimson Haoshoku Haki volcanic ring collar around fist
  const fistHalo = new THREE.Mesh(
    new THREE.TorusGeometry(4.1, 0.34, 14, 48),
    createShockwaveRingMaterial('#ffffff', '#ef4444')
  );
  fistHalo.rotation.x = Math.PI / 2;
  fistHalo.position.y = -0.6;
  luffyBajrangFist.add(palm, wrist, thumb, forearm, cloudCuff, fistHalo);
  luffyBajrangFist.visible = false;
  group.add(luffyBajrangFist);

  const luffyBajrangShockRings: THREE.Mesh[] = [];
  for (let i = 0; i < 4; i++) {
    const sr = new THREE.Mesh(
      new THREE.TorusGeometry(2.4 + i * 0.55, 0.24, 12, 56),
      createShockwaveRingMaterial('#ffffff', '#f43f5e')
    );
    sr.rotation.x = Math.PI / 2;
    sr.position.y = 0.2;
    sr.visible = false;
    group.add(sr);
    luffyBajrangShockRings.push(sr);
  }

  const luffyBajrangDome = new THREE.Mesh(
    new THREE.SphereGeometry(3.0, 32, 24),
    createSolarPlasmaMaterial('#ffffff', '#fbbf24', '#be123c')
  );
  luffyBajrangDome.visible = false;
  group.add(luffyBajrangDome);

  // Joy Boy billowing white cartoon puff clouds
  const luffyToonClouds: THREE.Sprite[] = [];
  for (let i = 0; i < 16; i++) {
    const sp = new THREE.Sprite(
      new THREE.SpriteMaterial({
        map: smokeTex,
        color: '#f8fafc',
        transparent: true,
        opacity: 0,
        depthWrite: false,
      })
    );
    sp.visible = false;
    group.add(sp);
    luffyToonClouds.push(sp);
  }

  const luffyRocks: THREE.Mesh[] = [];
  const rockGeo = new THREE.DodecahedronGeometry(0.45, 0);
  const rockMat = new THREE.MeshStandardMaterial({ color: '#44403c', roughness: 0.9, metalness: 0.05 });
  for (let i = 0; i < 24; i++) {
    const rk = new THREE.Mesh(rockGeo, rockMat);
    const a = (i / 24) * Math.PI * 2 + (i % 5) * 0.2;
    rk.userData.dir = new THREE.Vector3(Math.cos(a), 0.35 + (i % 4) * 0.22, Math.sin(a)).normalize();
    rk.userData.speed = 6.5 + (i % 6) * 1.9;
    rk.visible = false;
    group.add(rk);
    luffyRocks.push(rk);
  }

  const luffyCraterDecal = new THREE.Mesh(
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
  luffyCraterDecal.rotation.x = -Math.PI / 2;
  luffyCraterDecal.visible = false;
  group.add(luffyCraterDecal);

  const luffyDustSprites: THREE.Sprite[] = [];
  for (let i = 0; i < 14; i++) {
    const sp = new THREE.Sprite(
      new THREE.SpriteMaterial({
        map: smokeTex,
        color: i % 3 === 0 ? '#e2e8f0' : '#44403c',
        transparent: true,
        opacity: 0,
        depthWrite: false,
      })
    );
    sp.visible = false;
    group.add(sp);
    luffyDustSprites.push(sp);
  }

  return {
    style: 'luffy_gear_evolution',
    group,
    luffyMoonDome,
    luffyFullMoon,
    luffySteamPlumes,
    luffyJetRings,
    luffyJetPunches,
    luffyHakiAura,
    luffySnakemanTrails,
    luffyHagoromoCloud,
    luffyDrumRings,
    luffyConquerorBolts,
    luffyBajrangFist,
    luffyBajrangShockRings,
    luffyBajrangDome,
    luffyToonClouds,
    luffyRocks,
    luffyCraterDecal,
    luffyDustSprites,
    dispose: () => disposeGroup(group),
  };
}

export function buildBatch7PropRig(style: string, skinId?: string): Batch7PropRig | null {
  switch (style) {
    case 'naruto_shadow_clone':
      return buildNarutoShadowCloneRig();
    case 'naruto_kurama_bijuu':
      return buildNarutoKuramaRig(skinId === 'skin_naruto_baryon');
    case 'luffy_gear_evolution':
      return buildLuffyGearEvolutionRig();
    default:
      return null;
  }
}

export function updateBatch7PropRig(
  rig: Batch7PropRig,
  elapsed: number,
  duration: number,
  origin: THREE.Vector3,
  fwd: THREE.Vector3,
  right: THREE.Vector3,
  heroOffsetY: number,
  targetPositions?: THREE.Vector3[],
  heroOffsetX: number = 0,
  heroOffsetZ: number = 0
) {
  rig.group.position.copy(origin);
  const cluster = resolveTargets(origin, fwd, right, targetPositions);
  const count = Math.max(1, cluster.points.length);
  const t = elapsed;

  // =========================================================================
  // 1. NARUTO BASE — SHADOW CLONE JUTSU + TWIN RASENSHURIKEN (6.8s)
  // =========================================================================
  if (rig.style === 'naruto_shadow_clone') {
    const poofAt = 0.7;
    const rushAt = 2.0;
    const throwAt = 3.8;
    const boomAt = 4.9;
    const center = _tmpV.copy(cluster.center).setY(1.8);

    if (rig.cloneSkyTint) {
      rig.cloneSkyTint.visible = true;
      const op = t < 0.8 ? (t / 0.8) * 0.56 : t > boomAt + 0.8 ? Math.max(0, (1 - (t - (boomAt + 0.8)) / 1.1) * 0.56) : 0.56;
      const sm = rig.cloneSkyTint.material as THREE.ShaderMaterial;
      sm.uniforms.uTime.value = t * 1.1;
      sm.uniforms.uOpacity.value = op;
    }

    // 8 Shadow Clones pop out in white smoke puffs -> encircle -> blitz enemies with Rasengan -> vanish in poof!
    rig.cloneRigs?.forEach((clone, idx) => {
      const alive = t >= poofAt + idx * 0.05 && t < boomAt + 0.35;
      clone.group.visible = alive;
      if (!alive) return;

      const ang = clone.angleOffset + t * (t >= rushAt ? 2.6 : 0.4);
      let px = heroOffsetX + Math.cos(ang) * clone.radius;
      let pz = heroOffsetZ + Math.sin(ang) * clone.radius;
      let lookX = px + fwd.x * 6;
      let lookZ = pz + fwd.z * 6;

      if (t >= rushAt && t < throwAt + 0.6) {
        const rp = THREE.MathUtils.clamp((t - rushAt) / 1.1, 0, 1);
        const tgt = cluster.points[idx % count];
        px = THREE.MathUtils.lerp(px, tgt.x + Math.cos(ang) * 1.9, rp);
        pz = THREE.MathUtils.lerp(pz, tgt.z + Math.sin(ang) * 1.9, rp);
        lookX = tgt.x;
        lookZ = tgt.z;
      }

      clone.group.position.set(px, 0, pz);
      clone.group.rotation.y = Math.atan2(lookX - px, lookZ - pz);
      const stride = t >= rushAt ? Math.sin(t * 18 + idx) * 0.72 : Math.sin(t * 4 + idx) * 0.08;
      clone.leftLeg.rotation.x = stride;
      clone.rightLeg.rotation.x = -stride;
      clone.rightArm.rotation.x = t >= rushAt ? -1.45 : -0.85;
      clone.leftArm.rotation.x = -0.35 - stride * 0.4;
      clone.rasengan.rotation.z = t * 18 + idx;
      clone.rasengan.scale.setScalar(t >= rushAt ? 1.25 : 0.85);
    });

    // White anime POOF smoke sprites at summon (0.7s) and clone vanish (boomAt)
    rig.cloneSmokeSprites?.forEach((sp, i) => {
      const summonWindow = t >= poofAt - 0.1 && t <= poofAt + 0.95;
      const vanishWindow = t >= boomAt && t <= boomAt + 1.15;
      const on = summonWindow || vanishWindow;
      sp.visible = on;
      if (on) {
        const p = summonWindow
          ? THREE.MathUtils.clamp((t - (poofAt - 0.1)) / 1.05, 0, 1)
          : THREE.MathUtils.clamp((t - boomAt) / 1.15, 0, 1);
        const base = summonWindow ? _tmpDir.set(heroOffsetX, 0, heroOffsetZ) : center;
        const a = (i / 24) * Math.PI * 2;
        const rad = 1.6 + (i % 3) * 1.3 + p * 2.2;
        sp.position.set(base.x + Math.cos(a) * rad, 0.9 + (i % 2) * 0.8 + p * 1.6, base.z + Math.sin(a) * rad);
        sp.scale.setScalar(1.8 + p * 2.8);
        sp.material.opacity = Math.sin(p * Math.PI) * 0.78;
      }
    });

    rig.cloneChakraRings?.forEach((cr, i) => {
      const on = t >= 0.1 && t <= boomAt + 0.5;
      cr.visible = on;
      if (on) {
        const pulse = (t * 1.2 + i * 0.33) % 1;
        cr.position.set(heroOffsetX, 0.14 + i * 0.2, heroOffsetZ);
        cr.scale.setScalar(0.8 + pulse * 3.8);
        (cr.material as THREE.MeshBasicMaterial).opacity = (1 - pulse) * 0.75;
      }
    });

    // Twin Giant Wind Style: Rasenshuriken hurled into the target cluster!
    rig.rasenshurikens?.forEach((rs, idx) => {
      const on = t >= throwAt - 0.65 && t <= boomAt + 0.3;
      rs.group.visible = on;
      if (on) {
        const tp = THREE.MathUtils.clamp((t - throwAt) / (boomAt - throwAt), 0, 1);
        const side = idx === 0 ? -1 : 1;
        const sx = heroOffsetX + right.x * side * 1.5;
        const sz = heroOffsetZ + right.z * side * 1.5;
        const tx = center.x + right.x * side * 0.8;
        const tz = center.z + right.z * side * 0.8;
        rs.group.position.set(
          THREE.MathUtils.lerp(sx, tx, tp),
          THREE.MathUtils.lerp(2.2 + heroOffsetY, 1.8, tp),
          THREE.MathUtils.lerp(sz, tz, tp)
        );
        rs.blades.rotation.y = t * (28 + idx * 4);
        const bladeChild = rs.blades.children[0] as THREE.Mesh | undefined;
        if (bladeChild) {
          const bm = bladeChild.material as THREE.ShaderMaterial;
          if (bm.uniforms?.uTime) bm.uniforms.uTime.value = t * 4.5 + idx;
          if (bm.uniforms?.uOpacity) bm.uniforms.uOpacity.value = 0.96;
        }
        const grow = t < throwAt ? THREE.MathUtils.clamp((t - (throwAt - 0.65)) / 0.65, 0.2, 1) : 1 + tp * 0.45;
        rs.group.scale.setScalar(grow);
        const cMat = rs.core.material as THREE.ShaderMaterial;
        cMat.uniforms.uTime.value = t * 3.0;
        cMat.uniforms.uOpacity.value = 0.96;
      }
    });

    if (rig.cloneImpactDome) {
      const dOn = t >= boomAt && t <= duration;
      rig.cloneImpactDome.visible = dOn;
      if (dOn) {
        const bp = THREE.MathUtils.clamp((t - boomAt) / 1.45, 0, 1);
        rig.cloneImpactDome.position.copy(center);
        rig.cloneImpactDome.scale.setScalar(1.0 + Math.pow(bp, 0.52) * 5.8);
        const mat = rig.cloneImpactDome.material as THREE.ShaderMaterial;
        mat.uniforms.uTime.value = t * 3.4;
        mat.uniforms.uOpacity.value = Math.max(0, (1 - bp) * 0.92);
      }
    }

    if (rig.cloneCraterDecal) {
      const cOn = t >= boomAt - 0.04 && t <= duration;
      rig.cloneCraterDecal.visible = cOn;
      if (cOn) {
        const bp = THREE.MathUtils.clamp((t - boomAt) / 1.75, 0, 1);
        rig.cloneCraterDecal.position.set(center.x, 0.08, center.z);
        rig.cloneCraterDecal.scale.setScalar(0.45 + Math.min(1, bp * 3.2) * 0.68);
        (rig.cloneCraterDecal.material as THREE.MeshBasicMaterial).opacity = Math.max(0, (1 - bp * 0.85) * 0.92);
      }
    }

    rig.cloneWindStreaks?.forEach((w, i) => {
      const on = t >= boomAt && t <= duration;
      w.visible = on;
      if (on) {
        const wp = THREE.MathUtils.clamp((t - boomAt) / 1.3, 0, 1);
        w.position.set(center.x, 1.4 + i * 0.45, center.z);
        w.rotation.z = t * (i % 2 === 0 ? 5.5 : -5.5);
        w.scale.setScalar(0.8 + wp * 3.4);
        const wm = w.material as THREE.ShaderMaterial;
        wm.uniforms.uTime.value = t * 3.6 + i;
        wm.uniforms.uOpacity.value = Math.max(0, (1 - wp) * 0.9);
      }
    });
    return;
  }

  // =========================================================================
  // 2. NARUTO OTHER FORMS — KURAMA NINE-TAILS AVATAR & BIJUU DAMA (7.2s)
  // =========================================================================
  if (rig.style === 'naruto_kurama_bijuu') {
    const summonAt = 0.5;
    const chargeAt = 2.6;
    const fireAt = 4.35;
    const boomAt = 5.35;
    const center = _tmpV.copy(cluster.center).setY(2.2);

    if (rig.kuramaSkyDome) {
      rig.kuramaSkyDome.visible = true;
      const skyOp = t < 0.8 ? (t / 0.8) * 0.82 : t > boomAt + 0.9 ? Math.max(0, (1 - (t - (boomAt + 0.9)) / 1.0) * 0.82) : 0.82;
      const sm = rig.kuramaSkyDome.material as THREE.ShaderMaterial;
      sm.uniforms.uTime.value = t * 1.25;
      sm.uniforms.uOpacity.value = skyOp;
    }

    if (rig.kuramaGroundSeal) {
      rig.kuramaGroundSeal.visible = true;
      const sp = THREE.MathUtils.clamp(t / 1.1, 0, 1);
      const fade = t > boomAt + 1.0 ? Math.max(0, 1 - (t - (boomAt + 1.0)) / 0.9) : 1;
      rig.kuramaGroundSeal.scale.setScalar(0.4 + sp * 0.8);
      rig.kuramaGroundSeal.rotation.z = t * 0.45;
      (rig.kuramaGroundSeal.material as THREE.MeshBasicMaterial).opacity = 0.88 * fade;
    }

    // Colossal Kurama Avatar rising behind Naruto!
    if (rig.kuramaAvatar) {
      const kOn = t >= summonAt - 0.1;
      rig.kuramaAvatar.visible = kOn;
      if (kOn) {
        const rise = THREE.MathUtils.clamp((t - summonAt) / 1.3, 0, 1);
        const fadeOut = t > boomAt + 1.0 ? Math.max(0, 1 - (t - (boomAt + 1.0)) / 0.85) : 1;
        rig.kuramaAvatar.position.set(heroOffsetX - fwd.x * 1.4, (rise - 1) * 3.5, heroOffsetZ - fwd.z * 1.4);
        rig.kuramaAvatar.rotation.y = Math.atan2(fwd.x, fwd.z);
        rig.kuramaAvatar.scale.setScalar((0.55 + rise * 0.65) * (0.3 + fadeOut * 0.7));

        // Roaring head bob
        if (rig.kuramaHead) {
          rig.kuramaHead.rotation.x = t >= fireAt ? -0.18 : Math.sin(t * 3.2) * 0.08;
        }
        // Arms lunge forward during Bijuu fire
        rig.kuramaArms?.forEach((arm, idx) => {
          arm.rotation.x = t >= chargeAt && t < fireAt ? -0.45 : t >= fireAt ? -0.92 : Math.sin(t * 2.5 + idx) * 0.12;
        });
        // 9 Whipping Chakra Tails!
        rig.kuramaTails?.forEach((tail, idx) => {
          tail.rotation.z = Math.sin(t * 3.4 + idx * 0.75) * 0.18;
          tail.rotation.x = Math.cos(t * 2.8 + idx * 0.6) * 0.12;
        });
        // Animate Kurama roaring chakra shell shader
        const chestMesh = rig.kuramaAvatar.children[0] as THREE.Mesh | undefined;
        if (chestMesh) {
          const km = chestMesh.material as THREE.ShaderMaterial;
          if (km.uniforms?.uTime) km.uniforms.uTime.value = t * 2.8;
          if (km.uniforms?.uOpacity) km.uniforms.uOpacity.value = 0.82 * fadeOut;
        }
      }
    }

    // 6 Orbiting Truth-Seeking Orbs
    rig.kuramaTruthOrbs?.forEach((orb, i) => {
      orb.visible = t < duration - 0.3;
      const a = t * 2.2 + (i / 6) * Math.PI * 2;
      orb.position.set(
        heroOffsetX + Math.cos(a) * 2.15,
        2.35 + heroOffsetY + Math.sin(a * 1.5 + i) * 0.45,
        heroOffsetZ + Math.sin(a) * 2.15
      );
    });

    // Condensing Bijuu Dama (Tailed Beast Bomb)
    const orbPos = _tmpDir.set(heroOffsetX + fwd.x * 2.4, 3.2 + heroOffsetY, heroOffsetZ + fwd.z * 2.4);
    if (rig.kuramaBijuuOrb) {
      const charging = t >= chargeAt && t <= fireAt + 0.5;
      rig.kuramaBijuuOrb.visible = charging;
      if (charging) {
        const cp = THREE.MathUtils.clamp((t - chargeAt) / (fireAt - chargeAt), 0, 1);
        rig.kuramaBijuuOrb.position.copy(orbPos);
        rig.kuramaBijuuOrb.scale.setScalar(0.35 + cp * 1.65 + Math.sin(t * 32) * 0.08);
        const m = rig.kuramaBijuuOrb.material as THREE.ShaderMaterial;
        m.uniforms.uTime.value = t * 2.8;
        m.uniforms.uOpacity.value = t > fireAt ? Math.max(0, 1 - (t - fireAt) / 0.5) : 0.98;
      }
    }
    if (rig.kuramaBijuuHalo) {
      const hOn = t >= chargeAt && t <= boomAt + 0.5;
      rig.kuramaBijuuHalo.visible = hOn;
      if (hOn) {
        const cp = THREE.MathUtils.clamp((t - chargeAt) / (fireAt - chargeAt), 0, 1);
        rig.kuramaBijuuHalo.position.copy(orbPos);
        rig.kuramaBijuuHalo.scale.setScalar(3.2 + cp * 6.5);
        rig.kuramaBijuuHalo.material.opacity = t > fireAt ? Math.max(0, 0.9 * (1 - (t - fireAt) / 1.4)) : 0.85;
      }
    }

    if (rig.kuramaBeamGroup) {
      const firing = t >= fireAt && t <= boomAt + 0.65;
      rig.kuramaBeamGroup.visible = firing;
      if (firing) {
        const bp = THREE.MathUtils.clamp((t - fireAt) / (boomAt + 0.65 - fireAt), 0, 1);
        rig.kuramaBeamGroup.position.copy(orbPos);
        rig.kuramaBeamGroup.quaternion.setFromUnitVectors(new THREE.Vector3(0, 0, 1), fwd);
        rig.kuramaBeamGroup.scale.set(1 + Math.sin(t * 36) * 0.14, 1 + Math.sin(t * 36) * 0.14, Math.min(1, bp * 5.0));
        const op = bp < 0.7 ? 1.0 : Math.max(0, 1 - (bp - 0.7) / 0.3);
        rig.kuramaBeamGroup.children.forEach((c, idx) => {
          const bm = (c as THREE.Mesh).material as THREE.ShaderMaterial;
          if (bm.uniforms?.uTime) bm.uniforms.uTime.value = t * 3.4 + idx * 0.5;
          if (bm.uniforms?.uOpacity) bm.uniforms.uOpacity.value = op * (idx === 0 ? 0.96 : 0.74);
        });
      }
    }

    if (rig.kuramaDetonationDome) {
      const dOn = t >= boomAt - 0.15 && t <= duration;
      rig.kuramaDetonationDome.visible = dOn;
      if (dOn) {
        const dp = THREE.MathUtils.clamp((t - (boomAt - 0.15)) / 1.65, 0, 1);
        rig.kuramaDetonationDome.position.copy(center);
        rig.kuramaDetonationDome.scale.setScalar(0.9 + Math.pow(dp, 0.5) * 6.8);
        const m = rig.kuramaDetonationDome.material as THREE.ShaderMaterial;
        m.uniforms.uTime.value = t * 3.0;
        m.uniforms.uOpacity.value = Math.max(0, (1 - dp * 0.88) * 0.94);
      }
    }

    if (rig.kuramaCraterDecal) {
      const cOn = t >= boomAt - 0.05 && t <= duration;
      rig.kuramaCraterDecal.visible = cOn;
      if (cOn) {
        const dp = THREE.MathUtils.clamp((t - boomAt) / 1.8, 0, 1);
        rig.kuramaCraterDecal.position.set(center.x, 0.08, center.z);
        rig.kuramaCraterDecal.scale.setScalar(0.5 + Math.min(1, dp * 3.0) * 0.72);
        (rig.kuramaCraterDecal.material as THREE.MeshBasicMaterial).opacity = Math.max(0, (1 - dp * 0.85) * 0.92);
      }
    }

    rig.kuramaShockRings?.forEach((sr, i) => {
      const sOn = t >= boomAt - 0.1 + i * 0.08 && t <= duration;
      sr.visible = sOn;
      if (sOn) {
        const sp = THREE.MathUtils.clamp((t - (boomAt - 0.1 + i * 0.08)) / 1.35, 0, 1);
        sr.position.copy(center);
        sr.scale.setScalar(0.85 + sp * (8.5 + i * 1.9));
        const rm = sr.material as THREE.ShaderMaterial;
        rm.uniforms.uTime.value = t * 3.4 + i;
        rm.uniforms.uOpacity.value = Math.max(0, (1 - sp) * 0.94);
      }
    });

    rig.kuramaLightning?.forEach((bolt, i) => {
      const bOn = t >= chargeAt && t <= duration - 0.25;
      bolt.visible = bOn;
      if (bOn) {
        bolt.position.set(t >= boomAt ? center.x : heroOffsetX, 0, t >= boomAt ? center.z : heroOffsetZ);
        bolt.rotation.y = Math.floor(t * 10) * 0.35 + i * 0.1;
        const flicker = Math.sin(t * 50 + i * 3.2) > -0.2 ? 1 : 0.2;
        (bolt.material as THREE.MeshBasicMaterial).opacity = (t >= boomAt ? 0.95 : 0.55) * flicker;
      }
    });

    rig.kuramaShards?.forEach((sh, i) => {
      const shOn = t >= boomAt && t <= duration;
      sh.visible = shOn;
      if (shOn) {
        const sp = THREE.MathUtils.clamp((t - boomAt) / 1.7, 0, 1);
        const dir = sh.userData.dir as THREE.Vector3;
        const spd = sh.userData.speed as number;
        sh.position.set(
          center.x + dir.x * spd * sp,
          Math.max(0.25, center.y + dir.y * spd * sp - 1.5 * sp * sp),
          center.z + dir.z * spd * sp
        );
        sh.rotation.set(t * 4 + i, t * 3, i);
        (sh.material as THREE.MeshBasicMaterial).opacity = Math.max(0, (1 - sp) * 0.92);
      }
    });
    return;
  }

  // =========================================================================
  // 3. MONKEY D. LUFFY — BASE -> GEAR 2 -> GEAR 3/4 -> GEAR 5 BAJRANG GUN (8.0s)
  // =========================================================================
  if (rig.style === 'luffy_gear_evolution') {
    const gear4At = 1.55;
    const gear5At = 3.35;
    const bajrangAt = 5.25;
    const impactAt = 6.25;
    const finishAt = 7.0;
    const center = _tmpV.copy(cluster.center).setY(1.2);

    // Volumetric Moonlight Sky Dome & Full Moon for Gear 5 Sun God Nika!
    if (rig.luffyMoonDome) {
      rig.luffyMoonDome.visible = t >= gear5At - 0.35;
      const op = t < gear5At + 0.5 ? ((t - (gear5At - 0.35)) / 0.85) * 0.84 : t > finishAt ? Math.max(0, (1 - (t - finishAt) / 0.95) * 0.84) : 0.84;
      const sm = rig.luffyMoonDome.material as THREE.ShaderMaterial;
      sm.uniforms.uTime.value = t * 1.15;
      sm.uniforms.uOpacity.value = Math.max(0, op);
    }
    if (rig.luffyFullMoon) {
      rig.luffyFullMoon.visible = t >= gear5At - 0.2;
      if (rig.luffyFullMoon.visible) {
        const mp = THREE.MathUtils.clamp((t - (gear5At - 0.2)) / 0.75, 0, 1);
        const fade = t > finishAt ? Math.max(0, 1 - (t - finishAt) / 0.95) : 1;
        rig.luffyFullMoon.position.set(heroOffsetX - fwd.x * 16, 12.5, heroOffsetZ - fwd.z * 16);
        rig.luffyFullMoon.rotation.y = Math.atan2(fwd.x, fwd.z);
        (rig.luffyFullMoon.material as THREE.MeshBasicMaterial).opacity = mp * fade * 0.92;
      }
    }

    // Phase 1: Gear 2nd Rose-Red Steam Plumes & Jet Gatling Punches
    rig.luffySteamPlumes?.forEach((sp, i) => {
      const on = t < gear5At + 0.3;
      sp.visible = on;
      if (on) {
        const life = (t * 1.8 + i * 0.17) % 1;
        const a = (i / 18) * Math.PI * 2 + t * 0.8;
        sp.position.set(heroOffsetX + Math.cos(a) * (0.6 + life * 1.8), 0.5 + life * 3.1, heroOffsetZ + Math.sin(a) * (0.6 + life * 1.8));
        sp.scale.setScalar(1.1 + life * 2.2);
        sp.material.opacity = Math.sin(life * Math.PI) * 0.65;
      }
    });

    rig.luffyJetRings?.forEach((jr, i) => {
      const on = t >= 0.35 && t < gear4At + 0.25;
      jr.visible = on;
      if (on) {
        const phase = ((t - 0.35) * 3.5 + i * 0.25) % 1;
        jr.position.set(heroOffsetX + fwd.x * (1.2 + phase * 6.5), 1.35 + ((i % 3) - 1) * 0.55, heroOffsetZ + fwd.z * (1.2 + phase * 6.5));
        jr.rotation.y = Math.atan2(fwd.x, fwd.z);
        jr.scale.setScalar(0.6 + phase * 1.8);
        (jr.material as THREE.MeshBasicMaterial).opacity = (1 - phase) * 0.85;
      }
    });

    rig.luffyJetPunches?.forEach((jp, i) => {
      const on = t >= 0.35 && t < gear4At + 0.25;
      jp.visible = on;
      if (on) {
        const phase = ((t - 0.35) * 5.2 + i * 0.2) % 1;
        const ox = ((i % 3) - 1) * 0.85;
        const oy = ((i % 2) * 2 - 1) * 0.45;
        jp.position.set(
          heroOffsetX + fwd.x * (1.0 + phase * 7.5) + right.x * ox,
          1.35 + oy,
          heroOffsetZ + fwd.z * (1.0 + phase * 7.5) + right.z * ox
        );
        jp.rotation.y = Math.atan2(fwd.x, fwd.z);
        (jp.material as THREE.MeshBasicMaterial).opacity = Math.sin(phase * Math.PI) * 0.92;
      }
    });

    // Phase 2: Gear 3rd & Gear 4th Haki Coil + Snakeman Zig-Zag Trails
    if (rig.luffyHakiAura) {
      const hOn = t >= gear4At - 0.1 && t < gear5At + 0.2;
      rig.luffyHakiAura.visible = hOn;
      if (hOn) {
        const hp = THREE.MathUtils.clamp((t - gear4At) / 0.8, 0, 1);
        rig.luffyHakiAura.position.set(heroOffsetX, 1.45 + heroOffsetY, heroOffsetZ);
        rig.luffyHakiAura.scale.setScalar(0.75 + hp * 0.95 + Math.sin(t * 20) * 0.12);
        const hm = rig.luffyHakiAura.material as THREE.ShaderMaterial;
        hm.uniforms.uTime.value = t * 2.6;
        hm.uniforms.uOpacity.value = 0.72 * (t > gear5At ? Math.max(0, 1 - (t - gear5At) / 0.2) : 1);
      }
    }

    rig.luffySnakemanTrails?.forEach((st, i) => {
      const on = t >= gear4At && t < gear5At + 0.25;
      st.visible = on;
      if (on) {
        st.position.set(heroOffsetX, 0, heroOffsetZ);
        st.rotation.y = t * 1.4 + i * 0.15;
        const flicker = Math.sin(t * 42 + i * 3.1) > -0.2 ? 1 : 0.25;
        (st.material as THREE.MeshBasicMaterial).opacity = 0.88 * flicker;
      }
    });

    // Phase 3: Gear 5 Sun God Nika — Hagoromo White Cloud Halo & Drums of Liberation!
    if (rig.luffyHagoromoCloud) {
      rig.luffyHagoromoCloud.visible = t >= gear5At - 0.15;
      if (rig.luffyHagoromoCloud.visible) {
        const gp = THREE.MathUtils.clamp((t - (gear5At - 0.15)) / 0.6, 0, 1);
        rig.luffyHagoromoCloud.position.set(heroOffsetX, 1.55 + heroOffsetY, heroOffsetZ);
        rig.luffyHagoromoCloud.rotation.y = Math.atan2(fwd.x, fwd.z);
        rig.luffyHagoromoCloud.rotation.z = Math.sin(t * 3.2) * 0.14;
        rig.luffyHagoromoCloud.scale.setScalar(0.35 + gp * 0.85);
      }
    }

    rig.luffyDrumRings?.forEach((dr, i) => {
      const on = t >= gear5At - 0.1 && t <= finishAt + 0.5;
      dr.visible = on;
      if (on) {
        // Rhythmic heartbeat pulse! ("DOOM-DUT-DA-DA!")
        const beat = (t * 2.1 + i * 0.25) % 1;
        dr.position.set(heroOffsetX, 0.22 + i * 0.35, heroOffsetZ);
        dr.scale.setScalar(0.8 + beat * 4.5);
        (dr.material as THREE.MeshBasicMaterial).opacity = (1 - beat) * 0.85;
      }
    });

    rig.luffyConquerorBolts?.forEach((bolt, i) => {
      const on = t >= gear5At && t <= finishAt + 0.4;
      bolt.visible = on;
      if (on) {
        bolt.position.set(t >= impactAt ? center.x : heroOffsetX, 0, t >= impactAt ? center.z : heroOffsetZ);
        bolt.rotation.y = Math.floor(t * 12) * 0.4 + i * 0.1;
        const flicker = Math.sin(t * 54 + i * 4.3) > -0.25 ? 1 : 0.2;
        (bolt.material as THREE.MeshBasicMaterial).opacity = (t >= bajrangAt ? 0.98 : 0.72) * flicker;
      }
    });

    // Phase 4: COLOSSAL BAJRANG GUN GIANT FIST SLAMMING FROM THE CLOUDS!
    if (rig.luffyBajrangFist) {
      const fOn = t >= bajrangAt - 0.2 && t <= finishAt + 0.35;
      rig.luffyBajrangFist.visible = fOn;
      if (fOn) {
        const dropP = THREE.MathUtils.clamp((t - bajrangAt) / (impactAt - bajrangAt), 0, 1);
        const eased = dropP * dropP * dropP; // Accelerating colossal slam!
        const yPos = THREE.MathUtils.lerp(18.5, 2.25, eased);
        const fade = t > finishAt ? Math.max(0, 1 - (t - finishAt) / 0.35) : 1;
        rig.luffyBajrangFist.position.set(center.x, yPos, center.z);
        rig.luffyBajrangFist.rotation.y = Math.atan2(fwd.x, fwd.z);
        rig.luffyBajrangFist.scale.setScalar((0.85 + eased * 0.55) * (0.2 + fade * 0.8));
        const fistHalo = rig.luffyBajrangFist.children[rig.luffyBajrangFist.children.length - 1] as THREE.Mesh | undefined;
        if (fistHalo) {
          const hm = fistHalo.material as THREE.ShaderMaterial;
          if (hm.uniforms?.uTime) hm.uniforms.uTime.value = t * 4.2;
          if (hm.uniforms?.uOpacity) hm.uniforms.uOpacity.value = 0.95 * fade;
        }
      }
    }

    rig.luffyBajrangShockRings?.forEach((sr, i) => {
      const on = t >= impactAt - 0.08 + i * 0.06 && t <= duration;
      sr.visible = on;
      if (on) {
        const sp = THREE.MathUtils.clamp((t - (impactAt - 0.08 + i * 0.06)) / 1.35, 0, 1);
        sr.position.set(center.x, 0.24 + i * 0.45, center.z);
        sr.scale.setScalar(0.9 + sp * (9.2 + i * 1.8));
        const rm = sr.material as THREE.ShaderMaterial;
        rm.uniforms.uTime.value = t * 3.6 + i;
        rm.uniforms.uOpacity.value = Math.max(0, (1 - sp) * 0.95);
      }
    });

    if (rig.luffyCraterDecal) {
      const cOn = t >= impactAt - 0.04 && t <= duration;
      rig.luffyCraterDecal.visible = cOn;
      if (cOn) {
        const cp = THREE.MathUtils.clamp((t - impactAt) / 1.75, 0, 1);
        rig.luffyCraterDecal.position.set(center.x, 0.08, center.z);
        rig.luffyCraterDecal.scale.setScalar(0.55 + Math.min(1, cp * 3.5) * 0.72);
        (rig.luffyCraterDecal.material as THREE.MeshBasicMaterial).opacity = Math.max(0, (1 - cp * 0.85) * 0.94);
      }
    }

    rig.luffyDustSprites?.forEach((sp, i) => {
      const on = t >= impactAt - 0.04 && t <= duration;
      sp.visible = on;
      if (on) {
        const dp = THREE.MathUtils.clamp((t - impactAt) / 1.7, 0, 1);
        const a = (i / 14) * Math.PI * 2;
        const rad = 2.0 + dp * (7.2 + (i % 3) * 2.0);
        sp.position.set(center.x + Math.cos(a) * rad, 0.8 + dp * (3.2 + (i % 4) * 0.9), center.z + Math.sin(a) * rad);
        sp.scale.setScalar(2.8 + dp * 4.2);
        sp.material.opacity = Math.max(0, Math.sin(dp * Math.PI) * 0.58);
      }
    });

    if (rig.luffyBajrangDome) {
      const on = t >= impactAt - 0.08 && t <= duration;
      rig.luffyBajrangDome.visible = on;
      if (on) {
        const dp = THREE.MathUtils.clamp((t - (impactAt - 0.08)) / 1.4, 0, 1);
        rig.luffyBajrangDome.position.set(center.x, 1.5, center.z);
        rig.luffyBajrangDome.scale.setScalar(1.0 + Math.pow(dp, 0.48) * 6.5);
        const m = rig.luffyBajrangDome.material as THREE.ShaderMaterial;
        m.uniforms.uTime.value = t * 3.0;
        m.uniforms.uOpacity.value = Math.max(0, (1 - dp) * 0.9);
      }
    }

    rig.luffyRocks?.forEach((rk, i) => {
      const on = t >= impactAt && t <= duration;
      rk.visible = on;
      if (on) {
        const rp = THREE.MathUtils.clamp((t - impactAt) / 1.65, 0, 1);
        const dir = rk.userData.dir as THREE.Vector3;
        const spd = rk.userData.speed as number;
        rk.position.set(
          center.x + dir.x * spd * rp,
          Math.max(0.25, 1.0 + dir.y * spd * rp - 2.6 * rp * rp),
          center.z + dir.z * spd * rp
        );
        rk.rotation.set(t * 5 + i, t * 4, i);
      }
    });

    // Phase 5: Joy Boy cartoon white clouds gently drifting around Luffy
    rig.luffyToonClouds?.forEach((sp, i) => {
      const on = t >= gear5At;
      sp.visible = on;
      if (on) {
        const a = (i / 16) * Math.PI * 2 + t * 0.45;
        const rad = 2.8 + (i % 3) * 1.6;
        sp.position.set(heroOffsetX + Math.cos(a) * rad, 0.9 + (i % 3) * 1.4 + Math.sin(t * 2 + i) * 0.25, heroOffsetZ + Math.sin(a) * rad);
        sp.scale.setScalar(2.2 + (i % 2) * 1.2);
        sp.material.opacity = t > finishAt ? 0.52 : 0.38;
      }
    });
  }
}
