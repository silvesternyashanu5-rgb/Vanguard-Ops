import * as THREE from 'three';

export type ShadowSoldierRole = 'igris' | 'beru' | 'iron' | 'tusk' | 'knight';

export interface ShadowSoldierRig {
  id: number;
  role: ShadowSoldierRole;
  name: string;
  group: THREE.Group;
  body: THREE.Group;
  torso: THREE.Group;
  head: THREE.Group;
  leftArm: THREE.Group;
  rightArm: THREE.Group;
  leftLeg: THREE.Group;
  rightLeg: THREE.Group;
  cape?: THREE.Mesh;
  wings?: THREE.Group[];
  floatingOrb?: THREE.Mesh;
  plume?: THREE.Mesh;
  portalDisc: THREE.Mesh;
  portalRing: THREE.Mesh;
  auraSprite: THREE.Sprite;
  fadeMaterials: Array<{
    mat: THREE.Material;
    baseOpacity: number;
  }>;
  baseScale: number;
  baseHeight: number;
  formationOffset: THREE.Vector3; // local (right, 0, back/front) relative to Jin-Woo
  attackCooldown: number;
  attackAnimTimer: number;
  damage: number;
  attackRange: number;
  speed: number;
}

let _cachedPortalTex: THREE.CanvasTexture | null = null;
let _cachedAuraTex: THREE.CanvasTexture | null = null;

function getPortalTexture(): THREE.CanvasTexture {
  if (_cachedPortalTex) return _cachedPortalTex;
  const size = 256;
  const canvas = document.createElement('canvas');
  canvas.width = size;
  canvas.height = size;
  const ctx = canvas.getContext('2d')!;
  const cx = size / 2;
  const cy = size / 2;

  const grad = ctx.createRadialGradient(cx, cy, 4, cx, cy, size * 0.5);
  grad.addColorStop(0.0, 'rgba(6, 2, 18, 0.98)');
  grad.addColorStop(0.45, 'rgba(20, 6, 48, 0.94)');
  grad.addColorStop(0.68, 'rgba(124, 58, 237, 0.72)');
  grad.addColorStop(0.84, 'rgba(56, 189, 248, 0.48)');
  grad.addColorStop(1.0, 'rgba(0, 0, 0, 0.0)');
  ctx.fillStyle = grad;
  ctx.fillRect(0, 0, size, size);

  // Subtle arcane shadow rings inside pool
  ctx.strokeStyle = 'rgba(192, 132, 252, 0.65)';
  ctx.lineWidth = 2.5;
  ctx.beginPath();
  ctx.arc(cx, cy, size * 0.36, 0, Math.PI * 2);
  ctx.stroke();

  ctx.strokeStyle = 'rgba(56, 189, 248, 0.55)';
  ctx.lineWidth = 1.5;
  ctx.setLineDash([8, 10]);
  ctx.beginPath();
  ctx.arc(cx, cy, size * 0.28, 0, Math.PI * 2);
  ctx.stroke();
  ctx.setLineDash([]);

  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.userData.keepAlive = true;
  _cachedPortalTex = tex;
  return tex;
}

function getShadowAuraTexture(): THREE.CanvasTexture {
  if (_cachedAuraTex) return _cachedAuraTex;
  const size = 128;
  const canvas = document.createElement('canvas');
  canvas.width = size;
  canvas.height = size;
  const ctx = canvas.getContext('2d')!;
  const g = ctx.createRadialGradient(size / 2, size / 2, 2, size / 2, size / 2, size / 2);
  g.addColorStop(0.0, 'rgba(168, 85, 247, 0.9)');
  g.addColorStop(0.35, 'rgba(88, 28, 135, 0.55)');
  g.addColorStop(0.7, 'rgba(56, 189, 248, 0.2)');
  g.addColorStop(1.0, 'rgba(0, 0, 0, 0)');
  ctx.fillStyle = g;
  ctx.fillRect(0, 0, size, size);
  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.userData.keepAlive = true;
  _cachedAuraTex = tex;
  return tex;
}

function createTrackedMats(
  fadeMaterials: Array<{ mat: THREE.Material; baseOpacity: number }>,
  accentHex: string,
  eyeHex: string,
  armorTint = '#0b0818'
) {
  const armor = new THREE.MeshStandardMaterial({
    color: armorTint,
    emissive: accentHex,
    emissiveIntensity: 0.28,
    roughness: 0.34,
    metalness: 0.78,
    transparent: true,
    opacity: 0.96,
  });
  const plate = new THREE.MeshStandardMaterial({
    color: '#17112c',
    emissive: accentHex,
    emissiveIntensity: 0.42,
    roughness: 0.24,
    metalness: 0.88,
    transparent: true,
    opacity: 0.98,
  });
  const shadowMist = new THREE.MeshBasicMaterial({
    color: accentHex,
    transparent: true,
    opacity: 0.72,
    side: THREE.DoubleSide,
    depthWrite: false,
  });
  const eyeGlow = new THREE.MeshBasicMaterial({
    color: eyeHex,
    transparent: true,
    opacity: 1.0,
    blending: THREE.AdditiveBlending,
    depthWrite: false,
  });
  const weaponEdge = new THREE.MeshBasicMaterial({
    color: eyeHex,
    transparent: true,
    opacity: 0.92,
    blending: THREE.AdditiveBlending,
    depthWrite: false,
  });

  fadeMaterials.push(
    { mat: armor, baseOpacity: 0.96 },
    { mat: plate, baseOpacity: 0.98 },
    { mat: shadowMist, baseOpacity: 0.72 },
    { mat: eyeGlow, baseOpacity: 1.0 },
    { mat: weaponEdge, baseOpacity: 0.92 }
  );

  return { armor, plate, shadowMist, eyeGlow, weaponEdge };
}

function buildPortalPair(
  fadeMaterials: Array<{ mat: THREE.Material; baseOpacity: number }>,
  radius: number,
  ringHex: string
) {
  const discMat = new THREE.MeshBasicMaterial({
    map: getPortalTexture(),
    transparent: true,
    opacity: 0.92,
    depthWrite: false,
    polygonOffset: true,
    polygonOffsetFactor: -1,
    polygonOffsetUnits: -1,
  });
  const ringMat = new THREE.MeshBasicMaterial({
    color: ringHex,
    transparent: true,
    opacity: 0.85,
    blending: THREE.AdditiveBlending,
    side: THREE.DoubleSide,
    depthWrite: false,
  });
  fadeMaterials.push(
    { mat: discMat, baseOpacity: 0.92 },
    { mat: ringMat, baseOpacity: 0.85 }
  );

  const portalDisc = new THREE.Mesh(new THREE.CircleGeometry(radius, 32), discMat);
  portalDisc.rotation.x = -Math.PI / 2;
  portalDisc.position.y = 0.04;

  const portalRing = new THREE.Mesh(new THREE.RingGeometry(radius * 0.82, radius * 1.02, 32), ringMat);
  portalRing.rotation.x = -Math.PI / 2;
  portalRing.position.y = 0.06;

  return { portalDisc, portalRing };
}

function buildAuraSprite(
  fadeMaterials: Array<{ mat: THREE.Material; baseOpacity: number }>,
  color: string,
  scale: number
) {
  const mat = new THREE.SpriteMaterial({
    map: getShadowAuraTexture(),
    color,
    transparent: true,
    opacity: 0.52,
    blending: THREE.AdditiveBlending,
    depthWrite: false,
  });
  fadeMaterials.push({ mat, baseOpacity: 0.52 });
  const sp = new THREE.Sprite(mat);
  sp.scale.set(scale, scale * 1.35, 1);
  sp.position.y = scale * 0.55;
  return sp;
}

function buildIgris(id: number, offset: THREE.Vector3): ShadowSoldierRig {
  const group = new THREE.Group();
  const body = new THREE.Group();
  group.add(body);

  const fadeMaterials: Array<{ mat: THREE.Material; baseOpacity: number }> = [];
  const { armor, plate, shadowMist, eyeGlow, weaponEdge } = createTrackedMats(
    fadeMaterials,
    '#7c3aed',
    '#e11d48',
    '#09071a'
  );
  const crimsonMat = new THREE.MeshBasicMaterial({
    color: '#be123c',
    transparent: true,
    opacity: 0.9,
    side: THREE.DoubleSide,
  });
  fadeMaterials.push({ mat: crimsonMat, baseOpacity: 0.9 });

  const { portalDisc, portalRing } = buildPortalPair(fadeMaterials, 1.35, '#9333ea');
  group.add(portalDisc, portalRing);
  const auraSprite = buildAuraSprite(fadeMaterials, '#7c3aed', 2.6);
  group.add(auraSprite);

  // Legs
  const leftLeg = new THREE.Group();
  leftLeg.position.set(-0.2, 0.92, 0);
  const rLeg = new THREE.Group();
  rLeg.position.set(0.2, 0.92, 0);
  [leftLeg, rLeg].forEach(leg => {
    const thigh = new THREE.Mesh(new THREE.BoxGeometry(0.2, 0.48, 0.22), armor);
    thigh.position.y = -0.22;
    const greave = new THREE.Mesh(new THREE.CylinderGeometry(0.11, 0.08, 0.48, 8), plate);
    greave.position.y = -0.66;
    const boot = new THREE.Mesh(new THREE.BoxGeometry(0.18, 0.12, 0.34), plate);
    boot.position.set(0, -0.88, 0.07);
    leg.add(thigh, greave, boot);
  });
  body.add(leftLeg, rLeg);

  // Torso
  const torso = new THREE.Group();
  torso.position.y = 0.92;
  const waist = new THREE.Mesh(new THREE.CylinderGeometry(0.2, 0.24, 0.28, 8), armor);
  waist.position.y = 0.14;
  const chest = new THREE.Mesh(new THREE.BoxGeometry(0.62, 0.62, 0.36), plate);
  chest.position.y = 0.56;
  const chestCore = new THREE.Mesh(new THREE.OctahedronGeometry(0.11, 0), eyeGlow);
  chestCore.position.set(0, 0.6, 0.2);
  torso.add(waist, chest, chestCore);

  // Layered Gothic Pauldrons
  [-1, 1].forEach(side => {
    const pld = new THREE.Mesh(new THREE.ConeGeometry(0.28, 0.44, 5), plate);
    pld.rotation.z = side * -0.95;
    pld.position.set(side * 0.46, 0.82, 0);
    torso.add(pld);
  });

  // Flowing Tattered Knight Cape
  const capeGeo = new THREE.PlaneGeometry(0.76, 1.48, 3, 5);
  capeGeo.translate(0, -0.74, 0);
  const cape = new THREE.Mesh(capeGeo, shadowMist);
  cape.position.set(0, 0.82, -0.2);
  cape.rotation.x = 0.18;
  torso.add(cape);

  // Head + Swept Crimson Plume
  const head = new THREE.Group();
  head.position.set(0, 0.96, 0);
  const helm = new THREE.Mesh(new THREE.CylinderGeometry(0.18, 0.22, 0.34, 8), plate);
  helm.position.y = 0.16;
  const visor = new THREE.Mesh(new THREE.BoxGeometry(0.26, 0.06, 0.16), eyeGlow);
  visor.position.set(0, 0.18, 0.17);
  // Twin swept helm fins
  [-1, 1].forEach(side => {
    const fin = new THREE.Mesh(new THREE.ConeGeometry(0.055, 0.42, 4), plate);
    fin.rotation.z = side * -0.55;
    fin.rotation.x = -0.35;
    fin.position.set(side * 0.2, 0.36, -0.06);
    head.add(fin);
  });
  const plume = new THREE.Mesh(new THREE.ConeGeometry(0.12, 0.95, 6), crimsonMat);
  plume.rotation.x = -1.25;
  plume.position.set(0, 0.42, -0.38);
  head.add(helm, visor, plume);
  torso.add(head);

  // Arms + Demon King Greatsword
  const leftArm = new THREE.Group();
  leftArm.position.set(-0.42, 0.78, 0);
  const rightArm = new THREE.Group();
  rightArm.position.set(0.42, 0.78, 0);
  [leftArm, rightArm].forEach(arm => {
    const upper = new THREE.Mesh(new THREE.CylinderGeometry(0.09, 0.08, 0.38, 7), armor);
    upper.position.y = -0.2;
    const gauntlet = new THREE.Mesh(new THREE.CylinderGeometry(0.095, 0.075, 0.38, 7), plate);
    gauntlet.position.y = -0.54;
    arm.add(upper, gauntlet);
  });

  // Igris Long Greatsword
  const sword = new THREE.Group();
  sword.position.set(0, -0.68, 0.12);
  sword.rotation.x = Math.PI * 0.32;
  const hilt = new THREE.Mesh(new THREE.CylinderGeometry(0.032, 0.032, 0.42, 6), armor);
  const guard = new THREE.Mesh(new THREE.BoxGeometry(0.42, 0.06, 0.1), plate);
  guard.position.y = 0.2;
  const blade = new THREE.Mesh(new THREE.BoxGeometry(0.14, 1.85, 0.04), armor);
  blade.position.y = 1.12;
  const fuller = new THREE.Mesh(new THREE.BoxGeometry(0.045, 1.72, 0.055), weaponEdge);
  fuller.position.y = 1.12;
  const tip = new THREE.Mesh(new THREE.ConeGeometry(0.09, 0.28, 4), weaponEdge);
  tip.position.y = 2.18;
  sword.add(hilt, guard, blade, fuller, tip);
  rightArm.add(sword);

  torso.add(leftArm, rightArm);
  body.add(torso);

  const baseScale = 1.18;
  body.scale.setScalar(baseScale);

  return {
    id,
    role: 'igris',
    name: 'IGRIS',
    group,
    body,
    torso,
    head,
    leftArm,
    rightArm,
    leftLeg: leftLeg,
    rightLeg: rLeg,
    cape,
    plume,
    portalDisc,
    portalRing,
    auraSprite,
    fadeMaterials,
    baseScale,
    baseHeight: 2.6,
    formationOffset: offset,
    attackCooldown: 0.4,
    attackAnimTimer: 0,
    damage: 85,
    attackRange: 3.4,
    speed: 13.5,
  };
}

function buildBeru(id: number, offset: THREE.Vector3): ShadowSoldierRig {
  const group = new THREE.Group();
  const body = new THREE.Group();
  group.add(body);

  const fadeMaterials: Array<{ mat: THREE.Material; baseOpacity: number }> = [];
  const { armor, plate, shadowMist, eyeGlow, weaponEdge } = createTrackedMats(
    fadeMaterials,
    '#5b21b6',
    '#22d3ee',
    '#070516'
  );
  const wingMat = new THREE.MeshBasicMaterial({
    color: '#38bdf8',
    transparent: true,
    opacity: 0.45,
    blending: THREE.AdditiveBlending,
    side: THREE.DoubleSide,
    depthWrite: false,
  });
  fadeMaterials.push({ mat: wingMat, baseOpacity: 0.45 });

  const { portalDisc, portalRing } = buildPortalPair(fadeMaterials, 1.4, '#22d3ee');
  group.add(portalDisc, portalRing);
  const auraSprite = buildAuraSprite(fadeMaterials, '#38bdf8', 2.75);
  group.add(auraSprite);

  // Digitigrade insectoid legs
  const leftLeg = new THREE.Group();
  leftLeg.position.set(-0.24, 0.96, 0);
  const rightLeg = new THREE.Group();
  rightLeg.position.set(0.24, 0.96, 0);
  [leftLeg, rightLeg].forEach(leg => {
    const femur = new THREE.Mesh(new THREE.CylinderGeometry(0.11, 0.08, 0.56, 6), plate);
    femur.rotation.x = -0.25;
    femur.position.set(0, -0.24, 0.08);
    const tibia = new THREE.Mesh(new THREE.CylinderGeometry(0.08, 0.045, 0.56, 6), armor);
    tibia.rotation.x = 0.28;
    tibia.position.set(0, -0.68, 0.02);
    leg.add(femur, tibia);
  });
  body.add(leftLeg, rightLeg);

  // Hunched Ant King exoskeleton torso
  const torso = new THREE.Group();
  torso.position.y = 0.96;
  const abdomen = new THREE.Mesh(new THREE.SphereGeometry(0.26, 10, 8), armor);
  abdomen.scale.set(0.85, 0.85, 1.45);
  abdomen.position.set(0, 0.08, -0.34);
  const thorax = new THREE.Mesh(new THREE.CylinderGeometry(0.32, 0.18, 0.72, 7), plate);
  thorax.rotation.x = 0.22;
  thorax.position.set(0, 0.48, 0.06);
  const crestSpine = new THREE.Mesh(new THREE.ConeGeometry(0.11, 0.58, 4), weaponEdge);
  crestSpine.rotation.x = -0.4;
  crestSpine.position.set(0, 0.76, -0.2);
  torso.add(abdomen, thorax, crestSpine);

  // Jagged Translucent Insectoid Wings (2 pairs)
  const wings: THREE.Group[] = [];
  [-1, 1].forEach(side => {
    for (let p = 0; p < 2; p++) {
      const wg = new THREE.Group();
      wg.position.set(side * 0.22, 0.68 - p * 0.14, -0.14);
      const blade = new THREE.Mesh(new THREE.PlaneGeometry(0.42, p === 0 ? 1.55 : 1.15), wingMat);
      blade.position.set(side * 0.48, p === 0 ? 0.35 : 0.05, -0.16);
      blade.rotation.z = side * (p === 0 ? -0.95 : -1.35);
      wg.add(blade);
      torso.add(wg);
      wings.push(wg);
    }
  });

  // Head + Scythe Mandibles & Blazing Cyan Eyes
  const head = new THREE.Group();
  head.position.set(0, 0.88, 0.22);
  const skull = new THREE.Mesh(new THREE.ConeGeometry(0.24, 0.52, 6), plate);
  skull.rotation.x = Math.PI * 0.45;
  skull.position.set(0, 0.12, 0.08);
  const crown = new THREE.Mesh(new THREE.ConeGeometry(0.08, 0.42, 4), armor);
  crown.rotation.x = -0.55;
  crown.position.set(0, 0.32, -0.12);
  [-1, 1].forEach(side => {
    const eye = new THREE.Mesh(new THREE.BoxGeometry(0.11, 0.05, 0.08), eyeGlow);
    eye.position.set(side * 0.11, 0.16, 0.24);
    eye.rotation.z = side * -0.28;
    const mand = new THREE.Mesh(new THREE.ConeGeometry(0.04, 0.32, 4), weaponEdge);
    mand.rotation.x = Math.PI * 0.58;
    mand.rotation.z = side * 0.35;
    mand.position.set(side * 0.11, 0.02, 0.32);
    head.add(eye, mand);
  });
  head.add(skull, crown);
  torso.add(head);

  // Scythe-claw arms
  const leftArm = new THREE.Group();
  leftArm.position.set(-0.36, 0.72, 0.08);
  const rightArm = new THREE.Group();
  rightArm.position.set(0.36, 0.72, 0.08);
  [leftArm, rightArm].forEach((arm, idx) => {
    const side = idx === 0 ? -1 : 1;
    const upper = new THREE.Mesh(new THREE.CylinderGeometry(0.085, 0.07, 0.42, 6), armor);
    upper.position.y = -0.2;
    const forearm = new THREE.Mesh(new THREE.CylinderGeometry(0.09, 0.06, 0.42, 6), plate);
    forearm.position.set(0, -0.52, 0.1);
    forearm.rotation.x = -0.45;
    // Triple serrated claw scythes
    for (let c = -1; c <= 1; c++) {
      const claw = new THREE.Mesh(new THREE.ConeGeometry(0.028, 0.62, 4), weaponEdge);
      claw.rotation.x = Math.PI * 0.42;
      claw.position.set(c * 0.055 + side * 0.02, -0.68, 0.42);
      arm.add(claw);
    }
    arm.add(upper, forearm);
  });

  // Back smoke ribbon
  const cape = new THREE.Mesh(new THREE.PlaneGeometry(0.55, 1.05), shadowMist);
  cape.position.set(0, 0.52, -0.32);
  cape.rotation.x = 0.45;
  torso.add(cape, leftArm, rightArm);
  body.add(torso);

  const baseScale = 1.22;
  body.scale.setScalar(baseScale);

  return {
    id,
    role: 'beru',
    name: 'BERU',
    group,
    body,
    torso,
    head,
    leftArm,
    rightArm,
    leftLeg,
    rightLeg,
    cape,
    wings,
    portalDisc,
    portalRing,
    auraSprite,
    fadeMaterials,
    baseScale,
    baseHeight: 2.5,
    formationOffset: offset,
    attackCooldown: 0.25,
    attackAnimTimer: 0,
    damage: 90,
    attackRange: 3.6,
    speed: 15.8,
  };
}

function buildIron(id: number, offset: THREE.Vector3): ShadowSoldierRig {
  const group = new THREE.Group();
  const body = new THREE.Group();
  group.add(body);

  const fadeMaterials: Array<{ mat: THREE.Material; baseOpacity: number }> = [];
  const { armor, plate, shadowMist, eyeGlow, weaponEdge } = createTrackedMats(
    fadeMaterials,
    '#6366f1',
    '#38bdf8',
    '#0b0d1f'
  );
  const { portalDisc, portalRing } = buildPortalPair(fadeMaterials, 1.55, '#6366f1');
  group.add(portalDisc, portalRing);
  const auraSprite = buildAuraSprite(fadeMaterials, '#4f46e5', 2.9);
  group.add(auraSprite);

  // Heavy pillar legs
  const leftLeg = new THREE.Group();
  leftLeg.position.set(-0.28, 0.88, 0);
  const rightLeg = new THREE.Group();
  rightLeg.position.set(0.28, 0.88, 0);
  [leftLeg, rightLeg].forEach(leg => {
    const col = new THREE.Mesh(new THREE.BoxGeometry(0.3, 0.82, 0.34), plate);
    col.position.y = -0.4;
    const boot = new THREE.Mesh(new THREE.BoxGeometry(0.32, 0.16, 0.44), armor);
    boot.position.set(0, -0.82, 0.06);
    leg.add(col, boot);
  });
  body.add(leftLeg, rightLeg);

  // Broad Juggernaut Torso
  const torso = new THREE.Group();
  torso.position.y = 0.88;
  const chest = new THREE.Mesh(new THREE.BoxGeometry(0.94, 0.82, 0.56), plate);
  chest.position.y = 0.48;
  const chestRune = new THREE.Mesh(new THREE.BoxGeometry(0.34, 0.34, 0.05), eyeGlow);
  chestRune.rotation.z = Math.PI / 4;
  chestRune.position.set(0, 0.52, 0.3);
  [-1, 1].forEach(side => {
    const pld = new THREE.Mesh(new THREE.SphereGeometry(0.28, 8, 8), plate);
    pld.position.set(side * 0.62, 0.82, 0);
    const spike = new THREE.Mesh(new THREE.ConeGeometry(0.08, 0.38, 5), weaponEdge);
    spike.position.set(side * 0.68, 1.12, 0);
    spike.rotation.z = side * -0.4;
    torso.add(pld, spike);
  });
  torso.add(chest, chestRune);

  // Horned Greathelm
  const head = new THREE.Group();
  head.position.set(0, 0.94, 0);
  const helm = new THREE.Mesh(new THREE.CylinderGeometry(0.24, 0.28, 0.38, 8), plate);
  helm.position.y = 0.18;
  const slit = new THREE.Mesh(new THREE.BoxGeometry(0.3, 0.065, 0.14), eyeGlow);
  slit.position.set(0, 0.2, 0.22);
  [-1, 1].forEach(side => {
    const horn = new THREE.Mesh(new THREE.ConeGeometry(0.06, 0.46, 5), armor);
    horn.rotation.z = side * -0.9;
    horn.position.set(side * 0.32, 0.34, 0);
    head.add(horn);
  });
  head.add(helm, slit);
  torso.add(head);

  // Left Arm + Colossal Rune Tower Shield
  const leftArm = new THREE.Group();
  leftArm.position.set(-0.62, 0.72, 0);
  const lUpper = new THREE.Mesh(new THREE.BoxGeometry(0.24, 0.62, 0.26), armor);
  lUpper.position.y = -0.32;
  const shield = new THREE.Mesh(new THREE.BoxGeometry(0.76, 1.38, 0.12), plate);
  shield.position.set(-0.18, -0.34, 0.28);
  const shieldTrim = new THREE.Mesh(new THREE.BoxGeometry(0.18, 0.95, 0.15), eyeGlow);
  shieldTrim.position.set(-0.18, -0.34, 0.3);
  leftArm.add(lUpper, shield, shieldTrim);

  // Right Arm + Spiked Shadow Warhammer
  const rightArm = new THREE.Group();
  rightArm.position.set(0.62, 0.72, 0);
  const rUpper = new THREE.Mesh(new THREE.BoxGeometry(0.24, 0.62, 0.26), armor);
  rUpper.position.y = -0.32;
  const hammer = new THREE.Group();
  hammer.position.set(0, -0.62, 0.12);
  hammer.rotation.x = Math.PI * 0.36;
  const shaft = new THREE.Mesh(new THREE.CylinderGeometry(0.045, 0.045, 1.68, 6), armor);
  shaft.position.y = 0.65;
  const mallet = new THREE.Mesh(new THREE.BoxGeometry(0.58, 0.38, 0.38), plate);
  mallet.position.y = 1.48;
  const malletGlow = new THREE.Mesh(new THREE.BoxGeometry(0.62, 0.12, 0.42), weaponEdge);
  malletGlow.position.y = 1.48;
  hammer.add(shaft, mallet, malletGlow);
  rightArm.add(rUpper, hammer);

  const cape = new THREE.Mesh(new THREE.PlaneGeometry(0.86, 1.28), shadowMist);
  cape.position.set(0, 0.74, -0.32);
  cape.rotation.x = 0.14;
  torso.add(cape, leftArm, rightArm);
  body.add(torso);

  const baseScale = 1.26;
  body.scale.setScalar(baseScale);

  return {
    id,
    role: 'iron',
    name: 'IRON',
    group,
    body,
    torso,
    head,
    leftArm,
    rightArm,
    leftLeg,
    rightLeg,
    cape,
    portalDisc,
    portalRing,
    auraSprite,
    fadeMaterials,
    baseScale,
    baseHeight: 2.75,
    formationOffset: offset,
    attackCooldown: 0.7,
    attackAnimTimer: 0,
    damage: 78,
    attackRange: 3.1,
    speed: 10.6,
  };
}

function buildTusk(id: number, offset: THREE.Vector3): ShadowSoldierRig {
  const group = new THREE.Group();
  const body = new THREE.Group();
  group.add(body);

  const fadeMaterials: Array<{ mat: THREE.Material; baseOpacity: number }> = [];
  const { armor, plate, shadowMist, eyeGlow, weaponEdge } = createTrackedMats(
    fadeMaterials,
    '#a21caf',
    '#f43f5e',
    '#14061f'
  );
  const { portalDisc, portalRing } = buildPortalPair(fadeMaterials, 1.38, '#e11d48');
  group.add(portalDisc, portalRing);
  const auraSprite = buildAuraSprite(fadeMaterials, '#d946ef', 2.65);
  group.add(auraSprite);

  const leftLeg = new THREE.Group();
  leftLeg.position.set(-0.22, 0.85, 0);
  const rightLeg = new THREE.Group();
  rightLeg.position.set(0.22, 0.85, 0);
  [leftLeg, rightLeg].forEach(leg => {
    const legMesh = new THREE.Mesh(new THREE.CylinderGeometry(0.14, 0.11, 0.82, 7), armor);
    legMesh.position.y = -0.4;
    leg.add(legMesh);
  });
  body.add(leftLeg, rightLeg);

  // Robed Shaman Torso + Skull Pauldrons
  const torso = new THREE.Group();
  torso.position.y = 0.85;
  const robe = new THREE.Mesh(new THREE.CylinderGeometry(0.36, 0.56, 1.05, 8), armor);
  robe.position.y = 0.24;
  const mantle = new THREE.Mesh(new THREE.TorusGeometry(0.38, 0.12, 8, 16), plate);
  mantle.rotation.x = Math.PI / 2;
  mantle.position.y = 0.72;
  [-1, 1].forEach(side => {
    const skull = new THREE.Mesh(new THREE.SphereGeometry(0.18, 7, 7), plate);
    skull.position.set(side * 0.48, 0.78, 0.04);
    const tusk = new THREE.Mesh(new THREE.ConeGeometry(0.035, 0.22, 4), weaponEdge);
    tusk.rotation.z = side * -0.5;
    tusk.position.set(side * 0.54, 0.94, 0.12);
    torso.add(skull, tusk);
  });
  torso.add(robe, mantle);

  // Hooded Head + Glowing Red Eyes & Orc Tusks
  const head = new THREE.Group();
  head.position.set(0, 0.9, 0);
  const hood = new THREE.Mesh(new THREE.ConeGeometry(0.32, 0.56, 7), plate);
  hood.position.set(0, 0.22, -0.04);
  const faceVoid = new THREE.Mesh(new THREE.SphereGeometry(0.18, 8, 8), armor);
  faceVoid.position.set(0, 0.12, 0.1);
  [-1, 1].forEach(side => {
    const eye = new THREE.Mesh(new THREE.BoxGeometry(0.08, 0.045, 0.05), eyeGlow);
    eye.position.set(side * 0.075, 0.16, 0.25);
    const lowerTusk = new THREE.Mesh(new THREE.ConeGeometry(0.03, 0.18, 4), weaponEdge);
    lowerTusk.position.set(side * 0.09, 0.04, 0.25);
    head.add(eye, lowerTusk);
  });
  head.add(hood, faceVoid);
  torso.add(head);

  const leftArm = new THREE.Group();
  leftArm.position.set(-0.44, 0.68, 0);
  const rightArm = new THREE.Group();
  rightArm.position.set(0.44, 0.68, 0);
  [leftArm, rightArm].forEach(arm => {
    const sleeve = new THREE.Mesh(new THREE.CylinderGeometry(0.1, 0.14, 0.58, 7), armor);
    sleeve.position.y = -0.26;
    arm.add(sleeve);
  });

  // Crooked Shaman Staff with Levitating Crimson Orb
  const staff = new THREE.Group();
  staff.position.set(0, -0.5, 0.12);
  staff.rotation.x = 0.12;
  const rod = new THREE.Mesh(new THREE.CylinderGeometry(0.038, 0.048, 2.25, 6), plate);
  rod.position.y = 0.55;
  const forkL = new THREE.Mesh(new THREE.ConeGeometry(0.04, 0.36, 4), plate);
  forkL.rotation.z = 0.45;
  forkL.position.set(-0.14, 1.72, 0);
  const forkR = new THREE.Mesh(new THREE.ConeGeometry(0.04, 0.36, 4), plate);
  forkR.rotation.z = -0.45;
  forkR.position.set(0.14, 1.72, 0);
  const floatingOrb = new THREE.Mesh(new THREE.OctahedronGeometry(0.19, 1), weaponEdge);
  floatingOrb.position.set(0, 1.92, 0);
  staff.add(rod, forkL, forkR, floatingOrb);
  rightArm.add(staff);

  const cape = new THREE.Mesh(new THREE.PlaneGeometry(0.72, 1.35), shadowMist);
  cape.position.set(0, 0.72, -0.28);
  cape.rotation.x = 0.16;
  torso.add(cape, leftArm, rightArm);
  body.add(torso);

  const baseScale = 1.16;
  body.scale.setScalar(baseScale);

  return {
    id,
    role: 'tusk',
    name: 'TUSK',
    group,
    body,
    torso,
    head,
    leftArm,
    rightArm,
    leftLeg,
    rightLeg,
    cape,
    floatingOrb,
    portalDisc,
    portalRing,
    auraSprite,
    fadeMaterials,
    baseScale,
    baseHeight: 2.55,
    formationOffset: offset,
    attackCooldown: 0.55,
    attackAnimTimer: 0,
    damage: 72,
    attackRange: 9.5, // Ranged shaman hymn bolts!
    speed: 11.2,
  };
}

function buildShadowKnight(id: number, offset: THREE.Vector3, variant: number): ShadowSoldierRig {
  const group = new THREE.Group();
  const body = new THREE.Group();
  group.add(body);

  const fadeMaterials: Array<{ mat: THREE.Material; baseOpacity: number }> = [];
  const accentHex = variant === 0 ? '#7c3aed' : variant === 1 ? '#6366f1' : '#9333ea';
  const eyeHex = variant === 0 ? '#a855f7' : variant === 1 ? '#38bdf8' : '#c084fc';
  const { armor, plate, shadowMist, eyeGlow, weaponEdge } = createTrackedMats(
    fadeMaterials,
    accentHex,
    eyeHex,
    '#0a081a'
  );
  const { portalDisc, portalRing } = buildPortalPair(fadeMaterials, 1.08, accentHex);
  group.add(portalDisc, portalRing);
  const auraSprite = buildAuraSprite(fadeMaterials, accentHex, 2.15);
  group.add(auraSprite);

  const leftLeg = new THREE.Group();
  leftLeg.position.set(-0.16, 0.84, 0);
  const rightLeg = new THREE.Group();
  rightLeg.position.set(0.16, 0.84, 0);
  [leftLeg, rightLeg].forEach(leg => {
    const l = new THREE.Mesh(new THREE.CylinderGeometry(0.085, 0.065, 0.82, 6), armor);
    l.position.y = -0.4;
    leg.add(l);
  });
  body.add(leftLeg, rightLeg);

  const torso = new THREE.Group();
  torso.position.y = 0.84;
  const chest = new THREE.Mesh(new THREE.BoxGeometry(0.46, 0.56, 0.28), plate);
  chest.position.y = 0.44;
  const cape = new THREE.Mesh(new THREE.PlaneGeometry(0.56, 1.18), shadowMist);
  cape.position.set(0, 0.68, -0.18);
  cape.rotation.x = 0.22;
  torso.add(chest, cape);

  const head = new THREE.Group();
  head.position.set(0, 0.8, 0);
  const helm = new THREE.Mesh(new THREE.CylinderGeometry(0.15, 0.18, 0.28, 7), plate);
  helm.position.y = 0.14;
  const visor = new THREE.Mesh(new THREE.BoxGeometry(0.2, 0.05, 0.12), eyeGlow);
  visor.position.set(0, 0.16, 0.14);
  const crest = new THREE.Mesh(new THREE.ConeGeometry(0.045, 0.28, 4), weaponEdge);
  crest.position.set(0, 0.36, -0.04);
  crest.rotation.x = -0.45;
  head.add(helm, visor, crest);
  torso.add(head);

  const leftArm = new THREE.Group();
  leftArm.position.set(-0.32, 0.66, 0);
  const rightArm = new THREE.Group();
  rightArm.position.set(0.32, 0.66, 0);
  [leftArm, rightArm].forEach(arm => {
    const a = new THREE.Mesh(new THREE.CylinderGeometry(0.068, 0.056, 0.58, 6), armor);
    a.position.y = -0.28;
    arm.add(a);
  });

  if (variant === 0) {
    // Twin amethyst daggers
    [leftArm, rightArm].forEach(arm => {
      const dag = new THREE.Mesh(new THREE.ConeGeometry(0.055, 0.72, 4), weaponEdge);
      dag.position.set(0, -0.56, 0.22);
      dag.rotation.x = Math.PI * 0.45;
      arm.add(dag);
    });
  } else if (variant === 1) {
    // Shadow halberd
    const pole = new THREE.Mesh(new THREE.CylinderGeometry(0.028, 0.028, 1.95, 6), armor);
    pole.position.set(0, 0.24, 0.16);
    pole.rotation.x = 0.3;
    const tip = new THREE.Mesh(new THREE.ConeGeometry(0.08, 0.42, 4), weaponEdge);
    tip.position.set(0, 1.24, 0.46);
    tip.rotation.x = 0.3;
    rightArm.add(pole, tip);
  } else {
    // Curved shadow sabre
    const blade = new THREE.Mesh(new THREE.BoxGeometry(0.075, 1.25, 0.03), weaponEdge);
    blade.position.set(0, -0.18, 0.38);
    blade.rotation.x = Math.PI * 0.32;
    rightArm.add(blade);
  }

  torso.add(leftArm, rightArm);
  body.add(torso);

  const baseScale = 1.02;
  body.scale.setScalar(baseScale);

  return {
    id,
    role: 'knight',
    name: `SHADOW ${variant + 1}`,
    group,
    body,
    torso,
    head,
    leftArm,
    rightArm,
    leftLeg,
    rightLeg,
    cape,
    portalDisc,
    portalRing,
    auraSprite,
    fadeMaterials,
    baseScale,
    baseHeight: 2.15,
    formationOffset: offset,
    attackCooldown: 0.35 + variant * 0.15,
    attackAnimTimer: 0,
    damage: 48,
    attackRange: 2.9,
    speed: 14.0 + variant * 0.4,
  };
}

/**
 * Builds the 7 signature Shadow Legion soldiers in V-formation:
 * Igris (front-right), Beru (front-left), Iron (mid-right), Tusk (mid-left),
 * and 3 agile Shadow Knights flanking the rear arc.
 */
export function buildShadowArmySquad(): ShadowSoldierRig[] {
  return [
    buildIgris(0, new THREE.Vector3(2.8, 0, 2.2)),
    buildBeru(1, new THREE.Vector3(-2.8, 0, 2.2)),
    buildIron(2, new THREE.Vector3(4.9, 0, -0.4)),
    buildTusk(3, new THREE.Vector3(-4.9, 0, -0.4)),
    buildShadowKnight(4, new THREE.Vector3(-2.6, 0, -3.1), 0),
    buildShadowKnight(5, new THREE.Vector3(0.0, 0, -3.8), 1),
    buildShadowKnight(6, new THREE.Vector3(2.6, 0, -3.1), 2),
  ];
}

/**
 * Animates a single Shadow Soldier rig cleanly:
 * - emergence: 0 (sunk underground) .. 1 (fully risen standing tall)
 * - opacity: 0 .. 1 (for emergence & 15s fade-out dissolve)
 * - moveSpeed: 0 (idle combat stance) .. 1+ (charging stride)
 * - attackPulse: 0 .. 1 (overhead cleave / lunge swing)
 */
export function animateShadowSoldier(
  rig: ShadowSoldierRig,
  time: number,
  emergence: number,
  opacity: number,
  moveSpeed: number,
  attackPulse: number
) {
  const e = THREE.MathUtils.clamp(emergence, 0, 1);
  const op = THREE.MathUtils.clamp(opacity, 0, 1);
  const bob = Math.sin(time * (rig.role === 'beru' ? 4.4 : 2.6) + rig.id * 1.1) * 0.05;

  // Rise vertically from portal plane
  rig.body.position.y = (e - 1) * rig.baseHeight * 1.05 + (e > 0.85 ? bob : 0);
  const sc = rig.baseScale * (0.25 + 0.75 * e);
  rig.body.scale.setScalar(sc);
  rig.body.visible = e > 0.02;

  // Portal pulse & scale
  const portalScale = THREE.MathUtils.clamp(e * 1.15, 0.01, 1.18) * (0.94 + Math.sin(time * 5 + rig.id) * 0.06);
  rig.portalDisc.scale.setScalar(portalScale);
  rig.portalRing.scale.setScalar(portalScale * (1.02 + Math.sin(time * 7 + rig.id) * 0.05));
  rig.portalRing.rotation.z = time * (rig.id % 2 === 0 ? 1.4 : -1.4);

  // Stride legs & arms
  const strideFreq = rig.role === 'iron' ? 7.5 : 11.5;
  const strideAmp = THREE.MathUtils.clamp(moveSpeed, 0, 1) * 0.58;
  rig.leftLeg.rotation.x = Math.sin(time * strideFreq + rig.id) * strideAmp;
  rig.rightLeg.rotation.x = -Math.sin(time * strideFreq + rig.id) * strideAmp;
  rig.torso.rotation.x = 0.08 * THREE.MathUtils.clamp(moveSpeed, 0, 1) + Math.sin(attackPulse * Math.PI) * 0.28;

  // Weapon swing & guard arm animation
  const swing = Math.sin(attackPulse * Math.PI);
  if (rig.role === 'tusk') {
    rig.rightArm.rotation.x = -0.35 - swing * 1.1;
    rig.leftArm.rotation.x = -0.22 + Math.sin(time * 3 + rig.id) * 0.1;
  } else if (rig.role === 'beru') {
    rig.rightArm.rotation.x = -0.32 - swing * 1.35 + Math.cos(time * strideFreq) * strideAmp * 0.4;
    rig.leftArm.rotation.x = -0.32 - swing * 1.15 - Math.cos(time * strideFreq) * strideAmp * 0.4;
  } else if (rig.role === 'iron') {
    rig.leftArm.rotation.x = -0.42; // Tower shield held up
    rig.rightArm.rotation.x = -0.25 - swing * 1.55;
  } else {
    rig.rightArm.rotation.x = -0.28 - swing * 1.45 - Math.cos(time * strideFreq) * strideAmp * 0.35;
    rig.leftArm.rotation.x = -0.15 + Math.cos(time * strideFreq) * strideAmp * 0.4;
  }

  // Flowing cape wave
  if (rig.cape) {
    rig.cape.rotation.x = 0.18 + THREE.MathUtils.clamp(moveSpeed, 0, 1) * 0.38 + Math.sin(time * 6.5 + rig.id) * 0.12;
  }
  if (rig.plume) {
    rig.plume.rotation.x = -1.25 + Math.sin(time * 8.0 + rig.id) * 0.14;
  }
  // Beru wings rapid buzz
  if (rig.wings) {
    rig.wings.forEach((wg, i) => {
      const side = i < 2 ? -1 : 1;
      wg.rotation.y = side * (0.25 + Math.sin(time * 24 + i * 0.8) * 0.32);
    });
  }
  // Tusk floating staff orb pulse
  if (rig.floatingOrb) {
    rig.floatingOrb.rotation.y = time * 3.5;
    rig.floatingOrb.rotation.x = time * 2.2;
    rig.floatingOrb.position.y = 1.92 + Math.sin(time * 5.2) * 0.08;
    rig.floatingOrb.scale.setScalar(0.92 + Math.sin(time * 8) * 0.16 + swing * 0.45);
  }

  // Aura sprite gentle float & pulse
  rig.auraSprite.position.y = rig.baseHeight * 0.55 * e;
  rig.auraSprite.scale.setScalar(rig.baseHeight * (0.88 + Math.sin(time * 6 + rig.id) * 0.08));

  // Opacity fade for smooth emergence & 15s vanish
  for (let i = 0; i < rig.fadeMaterials.length; i++) {
    const entry = rig.fadeMaterials[i];
    (entry.mat as THREE.Material & { opacity: number }).opacity = entry.baseOpacity * op;
  }
}

export function disposeShadowSoldierRig(rig: ShadowSoldierRig) {
  rig.group.traverse(obj => {
    if (obj instanceof THREE.Mesh) {
      obj.geometry?.dispose();
    }
  });
  for (const entry of rig.fadeMaterials) {
    entry.mat.dispose();
  }
  rig.fadeMaterials.length = 0;
}
