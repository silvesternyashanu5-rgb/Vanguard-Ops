import * as THREE from 'three';
import {
  createEnergyBeamMaterial,
  createGroundCraterDecalTexture,
  createInkImpactMaterial,
  createJaggedLightningGeometry,
  createLightningPlasmaMaterial,
  createRadialGlowTexture,
  createShadowVoidMaterial,
  createShockwaveRingMaterial,
  createSoftSmokeTexture,
  createSolarPlasmaMaterial,
  createVolumetricCloudDomeMaterial,
  createVolumetricSlashMaterial,
  createVortexFunnelMaterial,
} from './realisticVfxShaders';

import {
  animateShadowSoldier,
  buildShadowArmySquad,
  disposeShadowSoldierRig,
  ShadowSoldierRig,
} from './jinwooShadowArmy';

export type Batch6Style =
  | 'king_hellfire_cannon'
  | 'zenitsu_flaming_thunder'
  | 'tanjiro_sun_halo_dragon'
  | 'muzan_black_blood'
  | 'rimuru_void_azathoth'
  | 'jinwoo_shadow_monarch';

export interface Batch6PropRig {
  style: Batch6Style;
  group: THREE.Group;
  dispose: () => void;

  // King: The King Engine & Hellfire Wave-Motion Cannon
  kingEngineRings?: THREE.Mesh[];
  kingAuraFunnel?: THREE.Mesh;
  kingChargeOrb?: THREE.Mesh;
  kingChargeHalo?: THREE.Sprite;
  kingBeamGroup?: THREE.Group;
  kingMuzzleFlare?: THREE.Sprite;
  kingImpactFlare?: THREE.Sprite;
  kingDetonationDome?: THREE.Mesh;
  kingScorchDecals?: THREE.Mesh[];
  kingArcs?: THREE.Mesh[];
  kingDustSprites?: THREE.Sprite[];

  // Zenitsu: 5-Phase Master Sequence (Setup -> Charge -> Trigger -> Blitz Dash -> Aftermath Resheath)
  zenitsuStaticRing?: THREE.Mesh;
  zenitsuBladeArcs?: THREE.Mesh[];
  zenitsuDashRibbons?: THREE.Mesh[];
  zenitsuAfterimages?: THREE.Mesh[];
  zenitsuDragonGroup?: THREE.Group;
  zenitsuDragonSegments?: THREE.Mesh[];
  zenitsuDragonHead?: THREE.Group;
  zenitsuStormSprites?: THREE.Sprite[];
  zenitsuSkyBolts?: THREE.Mesh[];
  zenitsuImpactFlare?: THREE.Sprite;
  zenitsuScorchDecals?: THREE.Mesh[];
  zenitsuDebris?: THREE.Mesh[];
  // Phase 1: Inward tension dust particles
  zenitsuInwardParticles?: THREE.Points;
  // Phase 2: Cracked glowing earth & leg lightning
  zenitsuFootCrack?: THREE.Mesh;
  zenitsuLegArcs?: THREE.Mesh[];
  // Phase 3: Iaido katana group with sliding blade, tsuba flick spark, impact flash & launch shock
  zenitsuIaidoKatanaGroup?: THREE.Group;
  zenitsuIaidoBladeMesh?: THREE.Mesh;
  zenitsuThumbSpark?: THREE.Sprite;
  zenitsuImpactFlashMesh?: THREE.Mesh;
  zenitsuLaunchShockRing?: THREE.Mesh;
  zenitsuLaunchRocks?: THREE.Mesh[];
  // Phase 4: Golden residual silhouette, blinding horizontal beam & anime speedlines
  zenitsuResidualSilhouette?: THREE.Mesh;
  zenitsuBlindingBeam?: THREE.Mesh;
  zenitsuSpeedlines?: THREE.LineSegments;
  // Phase 5: Lingering golden sparks & aftermath settling dust
  zenitsuLingeringSparks?: THREE.Points;
  zenitsuAftermathDust?: THREE.Sprite[];
  // Overdrive Godspeed Enhancements
  zenitsuLevitatingPebbles?: THREE.Mesh[];
  zenitsuMoltenFootDecal?: THREE.Mesh;
  zenitsuMachCone?: THREE.Mesh;
  zenitsuMachInnerRing?: THREE.Mesh;
  zenitsuDarkDomeMesh?: THREE.Mesh;
  zenitsuBrakingTrenches?: THREE.Mesh[];
  zenitsuSteamSprites?: THREE.Sprite[];
  zenitsuWakeSmokeSprites?: THREE.Sprite[];
  zenitsuGroundArcs?: THREE.Mesh[];
  zenitsuEyeGlares?: THREE.Sprite[];
  zenitsuLaunchCrater?: THREE.Mesh;
  zenitsuDashSlashes?: THREE.Mesh[];
  zenitsuDelayShockRing?: THREE.Mesh;

  // Tanjiro: Constant Flux Water Dragon -> Hinokami Kagura Sun Halo Dragon
  tanjiroWaterSpiral?: THREE.Mesh;
  tanjiroWaterOuterWave?: THREE.Mesh;
  tanjiroWaterPool?: THREE.Mesh;
  tanjiroWaterDroplets?: THREE.Points;
  tanjiroWaterSprites?: THREE.Sprite[];
  tanjiroSteamTransition?: THREE.Sprite[];
  tanjiroSunHaloGroup?: THREE.Group;
  tanjiroSunDragonGroup?: THREE.Group;
  tanjiroSunDragonHead?: THREE.Group;
  tanjiroFlameRibbon?: THREE.Mesh;
  tanjiroSlashRings?: THREE.Mesh[];
  tanjiroEmberSprites?: THREE.Sprite[];
  tanjiroPetalEmbers?: THREE.Points;
  tanjiroDawnRays?: THREE.Mesh[];
  tanjiroDawnDome?: THREE.Mesh;
  tanjiroHealRings?: THREE.Mesh[];
  tanjiroFlare?: THREE.Sprite;
  tanjiroScorchDecals?: THREE.Mesh[];

  // Muzan: Blood Moon Eclipse -> 9 Bone-Barbed Biokinesis Whips -> Black Blood Dominion
  muzanBloodDome?: THREE.Mesh;
  muzanBloodMoon?: THREE.Mesh;
  muzanBloodPool?: THREE.Mesh;
  muzanGroundVeins?: THREE.Mesh[];
  muzanMistSprites?: THREE.Sprite[];
  muzanDemonEyes?: THREE.Group[];
  muzanWhips?: THREE.Group[];
  muzanWhipFlares?: THREE.Sprite[];
  muzanBloodArcs?: THREE.Mesh[];
  muzanShockDome?: THREE.Mesh;
  muzanShockRings?: THREE.Mesh[];
  muzanBloodPillars?: THREE.Mesh[];
  muzanBloodShards?: THREE.Mesh[];
  muzanCellMotes?: THREE.Points;
  muzanRegenThreads?: THREE.Mesh[];
  muzanRegenFlare?: THREE.Sprite;
  muzanScorchDecals?: THREE.Mesh[];

  // Rimuru: Megiddo Water Lenses -> Ciel Sacred Geometry & Wings -> Beelzebuth Singularity -> Void God Azathoth -> Slime Restore
  rimuruSkyDome?: THREE.Mesh;
  rimuruSlimePool?: THREE.Mesh;
  rimuruWaterLenses?: THREE.Mesh[];
  rimuruMegiddoBeams?: THREE.Mesh[];
  rimuruLensFlares?: THREE.Sprite[];
  rimuruSteamSprites?: THREE.Sprite[];
  rimuruCielRings?: THREE.Mesh[];
  rimuruWingLeft?: THREE.Group;
  rimuruWingRight?: THREE.Group;
  rimuruBeelzebuthGroup?: THREE.Group;
  rimuruBeelzebuthCore?: THREE.Mesh;
  rimuruAccretionDisk?: THREE.Mesh;
  rimuruVortexFunnel?: THREE.Mesh;
  rimuruDevourTendrils?: THREE.Mesh[];
  rimuruDevourMotes?: THREE.Points;
  rimuruNihilityDome?: THREE.Mesh;
  rimuruShockRings?: THREE.Mesh[];
  rimuruBlackLightning?: THREE.Mesh[];
  rimuruNihilityShards?: THREE.Mesh[];
  rimuruCollapseFlare?: THREE.Sprite;
  rimuruSlimeCompanion?: THREE.Group;
  rimuruHealRings?: THREE.Mesh[];
  rimuruScorchDecals?: THREE.Mesh[];
  rimuruCielPillars?: THREE.Mesh[];
  rimuruHelixRibbons?: THREE.Mesh[];
  rimuruNebulaDisc?: THREE.Mesh;
  rimuruCraterDecal?: THREE.Mesh;
  rimuruBeelzebuthHalo?: THREE.Sprite;

  // Sung Jin-Woo: System Extraction -> ARISE Shadow Legion (7 sculpted soldiers) -> Ruler's Authority -> Monarch's Domain
  jinwooSkyDome?: THREE.Mesh;
  jinwooShadowSea?: THREE.Mesh;
  jinwooSystemPanels?: THREE.Mesh[];
  jinwooSoldiers?: ShadowSoldierRig[];
  jinwooRulerRings?: THREE.Mesh[];
  jinwooDomainDome?: THREE.Mesh;
  jinwooShockRings?: THREE.Mesh[];
  jinwooLightningArcs?: THREE.Mesh[];
  jinwooAshShards?: THREE.Mesh[];
  jinwooDomainFlare?: THREE.Sprite;
  jinwooScorchDecals?: THREE.Mesh[];
  jinwooCraterDecal?: THREE.Mesh;
  jinwooMistSprites?: THREE.Sprite[];
}

const _upAxis = new THREE.Vector3(0, 1, 0);
const _fwdAxis = new THREE.Vector3(0, 0, 1);
const _tmpDir = new THREE.Vector3();
const _tmpA = new THREE.Vector3();
const _tmpB = new THREE.Vector3();
const _tmpC = new THREE.Vector3();
const _tmpQ = new THREE.Quaternion();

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

function resolveClusterTargets(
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
    const ang = (i / 4) * Math.PI * 2 + 0.45;
    return center.clone().addScaledVector(right, Math.cos(ang) * 4.2).addScaledVector(fwd, Math.sin(ang) * 4.2);
  });
  return { center, points: pts };
}

// Helper: Sculpted 3D Eastern Dragon Head (used for Zenitsu Thunder Dragon & Tanjiro Sun Dragon)
function buildEasternDragonHead(
  scaleHex: string,
  eyeHex: string,
  hornHex: string,
  glowMat: THREE.Material
): THREE.Group {
  const head = new THREE.Group();

  const snoutMat = new THREE.MeshStandardMaterial({
    color: scaleHex,
    emissive: hornHex,
    emissiveIntensity: 1.15,
    roughness: 0.25,
    metalness: 0.45,
  });

  // Upper jaw & cranium
  const cranium = new THREE.Mesh(new THREE.ConeGeometry(0.62, 1.85, 8), snoutMat);
  cranium.rotation.x = Math.PI / 2;
  cranium.position.set(0, 0.16, 0.55);
  head.add(cranium);

  // Lower fierce jaw angled open
  const jaw = new THREE.Mesh(new THREE.ConeGeometry(0.42, 1.45, 7), glowMat);
  jaw.rotation.x = Math.PI / 2 + 0.28;
  jaw.position.set(0, -0.28, 0.48);
  head.add(jaw);

  // Swept horns
  const hornMat = new THREE.MeshBasicMaterial({ color: hornHex });
  [-1, 1].forEach(side => {
    const horn = new THREE.Mesh(new THREE.ConeGeometry(0.11, 1.4, 6), hornMat);
    horn.position.set(side * 0.34, 0.55, -0.35);
    horn.rotation.set(-0.75, 0, -side * 0.32);
    head.add(horn);

    // Blazing eyes
    const eye = new THREE.Mesh(
      new THREE.SphereGeometry(0.12, 10, 8),
      new THREE.MeshBasicMaterial({ color: eyeHex })
    );
    eye.position.set(side * 0.29, 0.26, 0.42);
    head.add(eye);

    // Trailing whisker ribbons
    const whiskerGeo = createJaggedLightningGeometry(
      new THREE.Vector3(side * 0.24, 0.04, 1.05),
      new THREE.Vector3(side * 1.15, 0.28, -1.1),
      7,
      0.16,
      0.032,
      side > 0 ? 3.1 : 7.4
    );
    const whisker = new THREE.Mesh(whiskerGeo, makeAdditive(eyeHex, 0.9));
    head.add(whisker);
  });

  // Inner dragon breath core glow
  const mouthCore = new THREE.Mesh(new THREE.SphereGeometry(0.32, 12, 10), makeAdditive('#ffffff', 0.95));
  mouthCore.position.set(0, -0.02, 0.72);
  head.add(mouthCore);

  return head;
}

// -----------------------------------------------------------------------------
// 1. KING (OPM) — THE KING ENGINE & HELLFIRE WAVE-MOTION CANNON
// -----------------------------------------------------------------------------
function buildKingHellfireRig(): Batch6PropRig {
  const group = new THREE.Group();

  // 4 pulsing chest pressure shockwave rings ("DO-THUMP!")
  const kingEngineRings: THREE.Mesh[] = [];
  const ringColors = ['#fbbf24', '#ef4444', '#fde047', '#dc2626'];
  for (let i = 0; i < 4; i++) {
    const r = new THREE.Mesh(
      new THREE.TorusGeometry(1.1 + i * 0.55, 0.055, 10, 48),
      makeAdditive(ringColors[i], 0)
    );
    r.rotation.x = Math.PI / 2;
    r.visible = false;
    group.add(r);
    kingEngineRings.push(r);
  }

  // Roaring golden-crimson intimidation pressure funnel
  const kingAuraFunnel = new THREE.Mesh(
    new THREE.CylinderGeometry(3.1, 1.25, 10.5, 28, 12, true),
    createVortexFunnelMaterial({
      colorLow: '#b91c1c',
      colorHigh: '#f59e0b',
      accentColor: '#fef08a',
    })
  );
  kingAuraFunnel.visible = false;
  group.add(kingAuraFunnel);

  // Boiling GLSL Hellfire compression orb between King's palms
  const kingChargeOrb = new THREE.Mesh(
    new THREE.SphereGeometry(0.75, 32, 24),
    createSolarPlasmaMaterial('#ffffff', '#fde047', '#dc2626')
  );
  kingChargeOrb.visible = false;
  group.add(kingChargeOrb);

  const flareTex = createRadialGlowTexture('rgba(254,240,138,0.96)', 'rgba(239,68,68,0.5)', 128);
  const kingChargeHalo = new THREE.Sprite(
    new THREE.SpriteMaterial({
      map: flareTex,
      transparent: true,
      opacity: 0,
      blending: THREE.AdditiveBlending,
      depthWrite: false,
    })
  );
  kingChargeHalo.visible = false;
  group.add(kingChargeHalo);

  // Multi-layered volumetric GLSL Hellfire Wave-Motion Cannon Beam (+Z local length)
  const kingBeamGroup = new THREE.Group();
  const beamLen = 36;
  const makeCyl = (rTop: number, rBot: number, len: number, mat: THREE.Material) => {
    const g = new THREE.CylinderGeometry(rTop, rBot, len, 22, 6, true);
    g.rotateX(Math.PI / 2);
    g.translate(0, 0, len * 0.5);
    return new THREE.Mesh(g, mat);
  };
  const coreMesh = makeCyl(0.42, 0.52, beamLen, createEnergyBeamMaterial('#ffffff', '#fef08a'));
  const midMesh = makeCyl(1.15, 1.45, beamLen, createEnergyBeamMaterial('#fde047', '#f97316'));
  const outerMesh = makeCyl(2.15, 2.75, beamLen, createEnergyBeamMaterial('#fb923c', '#b91c1c'));

  // Compression Mach shock cones blasting forward from palms
  const coneGeoA = new THREE.ConeGeometry(2.6, 5.4, 24, 1, true);
  coneGeoA.rotateX(-Math.PI / 2);
  coneGeoA.translate(0, 0, 3.0);
  const coneA = new THREE.Mesh(coneGeoA, createEnergyBeamMaterial('#fef08a', '#ea580c'));

  const coneGeoB = new THREE.ConeGeometry(3.8, 7.6, 24, 1, true);
  coneGeoB.rotateX(-Math.PI / 2);
  coneGeoB.translate(0, 0, 6.2);
  const coneB = new THREE.Mesh(coneGeoB, createEnergyBeamMaterial('#f97316', '#991b1b'));

  kingBeamGroup.add(coreMesh, midMesh, outerMesh, coneA, coneB);
  kingBeamGroup.visible = false;
  group.add(kingBeamGroup);

  const kingMuzzleFlare = new THREE.Sprite(
    new THREE.SpriteMaterial({
      map: flareTex,
      transparent: true,
      opacity: 0,
      blending: THREE.AdditiveBlending,
      depthWrite: false,
    })
  );
  const kingImpactFlare = new THREE.Sprite(
    new THREE.SpriteMaterial({
      map: flareTex,
      transparent: true,
      opacity: 0,
      blending: THREE.AdditiveBlending,
      depthWrite: false,
    })
  );
  kingMuzzleFlare.visible = false;
  kingImpactFlare.visible = false;
  group.add(kingMuzzleFlare, kingImpactFlare);

  const kingDetonationDome = new THREE.Mesh(
    new THREE.SphereGeometry(2.6, 32, 24),
    createSolarPlasmaMaterial('#ffffff', '#fb923c', '#991b1b')
  );
  kingDetonationDome.visible = false;
  group.add(kingDetonationDome);

  // Molten ground scorches under struck enemies
  const kingScorchDecals: THREE.Mesh[] = [];
  const scorchTex = createRadialGlowTexture('rgba(253,224,71,0.9)', 'rgba(185,28,28,0.48)', 128);
  for (let i = 0; i < 4; i++) {
    const sc = new THREE.Mesh(
      new THREE.PlaneGeometry(4.4, 4.4),
      new THREE.MeshBasicMaterial({
        map: scorchTex,
        transparent: true,
        opacity: 0,
        blending: THREE.AdditiveBlending,
        depthWrite: false,
        polygonOffset: true,
        polygonOffsetFactor: -1,
      })
    );
    sc.rotation.x = -Math.PI / 2;
    sc.visible = false;
    group.add(sc);
    kingScorchDecals.push(sc);
  }

  // Jagged golden-crimson energy arcs around cannon
  const kingArcs: THREE.Mesh[] = [];
  for (let i = 0; i < 6; i++) {
    const geo = createJaggedLightningGeometry(
      new THREE.Vector3(0, 0, 0),
      new THREE.Vector3(Math.cos(i * 1.1) * 1.8, Math.sin(i * 1.4) * 1.8, 12 + (i % 3) * 4),
      10,
      0.85,
      0.06,
      i * 4.3 + 1.1
    );
    const arc = new THREE.Mesh(geo, makeAdditive(i % 2 === 0 ? '#fde047' : '#ef4444', 0));
    arc.visible = false;
    group.add(arc);
    kingArcs.push(arc);
  }

  // Ground dust cloud sprites pushed back by wave pressure
  const smokeTex = createSoftSmokeTexture(128);
  const kingDustSprites: THREE.Sprite[] = [];
  for (let i = 0; i < 8; i++) {
    const sp = new THREE.Sprite(
      new THREE.SpriteMaterial({
        map: smokeTex,
        color: i % 2 === 0 ? '#fb923c' : '#fca5a5',
        transparent: true,
        opacity: 0,
        depthWrite: false,
      })
    );
    sp.visible = false;
    group.add(sp);
    kingDustSprites.push(sp);
  }

  return {
    style: 'king_hellfire_cannon',
    group,
    kingEngineRings,
    kingAuraFunnel,
    kingChargeOrb,
    kingChargeHalo,
    kingBeamGroup,
    kingMuzzleFlare,
    kingImpactFlare,
    kingDetonationDome,
    kingScorchDecals,
    kingArcs,
    kingDustSprites,
    dispose: () => disposeGroup(group),
  };
}

// -----------------------------------------------------------------------------
// 2. ZENITSU AGATSUMA — SIXFOLD BLITZ & SEVENTH FORM: FLAMING THUNDER GOD DRAGON
// -----------------------------------------------------------------------------
function buildZenitsuThunderRig(): Batch6PropRig {
  const group = new THREE.Group();

  // Shared high-voltage overloaded lightning plasma shaders (white-hot core + gold + deep orange)
  const overloadArcMat = createLightningPlasmaMaterial('#ffffff', '#facc15', '#ea580c');
  const goldCyanArcMat = createLightningPlasmaMaterial('#ffffff', '#fde047', '#38bdf8');

  // Overdrive electrostatic ground ring (turbulent shader ring)
  const zenitsuStaticRing = new THREE.Mesh(
    new THREE.RingGeometry(0.95, 1.85, 64, 2),
    createShockwaveRingMaterial('#ffffff', '#f59e0b')
  );
  zenitsuStaticRing.rotation.x = -Math.PI / 2;
  zenitsuStaticRing.visible = false;
  group.add(zenitsuStaticRing);

  // Orbiting thick white-hot/gold micro-bolts around crouched blade & haori
  const zenitsuBladeArcs: THREE.Mesh[] = [];
  for (let i = 0; i < 6; i++) {
    const ang = (i / 6) * Math.PI * 2;
    const geo = createJaggedLightningGeometry(
      new THREE.Vector3(Math.cos(ang) * 0.45, 0.15, Math.sin(ang) * 0.45),
      new THREE.Vector3(Math.cos(ang + 1.35) * 2.1, 1.45 + (i % 2) * 0.45, Math.sin(ang + 1.35) * 2.1),
      10,
      0.42,
      0.062,
      i * 2.9 + 0.7
    );
    const m = new THREE.Mesh(geo, i % 2 === 0 ? overloadArcMat.clone() : goldCyanArcMat.clone());
    m.visible = false;
    group.add(m);
    zenitsuBladeArcs.push(m);
  }

  // Outward-snapping ground scorching lightning arcs radiating from crouched stance
  const zenitsuGroundArcs: THREE.Mesh[] = [];
  for (let i = 0; i < 6; i++) {
    const ang = (i / 6) * Math.PI * 2 + 0.25;
    const geo = createJaggedLightningGeometry(
      new THREE.Vector3(0, 0.12, 0),
      new THREE.Vector3(Math.cos(ang) * 4.4, 0.16, Math.sin(ang) * 4.4),
      11,
      0.52,
      0.075,
      i * 4.7 + 1.9
    );
    const m = new THREE.Mesh(geo, i % 2 === 0 ? overloadArcMat.clone() : goldCyanArcMat.clone());
    m.visible = false;
    group.add(m);
    zenitsuGroundArcs.push(m);
  }

  // Sixfold target-to-target overloaded lightning blitz ribbons (thick white-hot/gold-orange)
  const zenitsuDashRibbons: THREE.Mesh[] = [];
  for (let i = 0; i < 6; i++) {
    const geo = createJaggedLightningGeometry(
      new THREE.Vector3(0, 0, 0),
      new THREE.Vector3(0, 0, 1),
      16,
      0.72,
      0.135,
      i * 5.7 + 2.1
    );
    const rib = new THREE.Mesh(geo, i % 3 === 2 ? goldCyanArcMat.clone() : overloadArcMat.clone());
    rib.visible = false;
    group.add(rib);
    zenitsuDashRibbons.push(rib);
  }

  // Volumetric crescent golden-white lightning slash waves tearing across each enemy
  const zenitsuDashSlashes: THREE.Mesh[] = [];
  for (let i = 0; i < 4; i++) {
    const slash = new THREE.Mesh(
      new THREE.RingGeometry(1.1, 2.55, 36, 1, 0, Math.PI * 1.35),
      createVolumetricSlashMaterial('#ffffff', i % 2 === 0 ? '#facc15' : '#f97316')
    );
    slash.visible = false;
    group.add(slash);
    zenitsuDashSlashes.push(slash);
  }

  // High-speed golden light-streak afterimage ghosts (sleek velocity cones, zero pill look)
  const zenitsuAfterimages: THREE.Mesh[] = [];
  for (let i = 0; i < 4; i++) {
    const ghostGeo = new THREE.ConeGeometry(0.42, 2.4, 12, 1, true);
    ghostGeo.rotateX(Math.PI / 2);
    const ghost = new THREE.Mesh(
      ghostGeo,
      createVolumetricSlashMaterial('#ffffff', i % 2 === 0 ? '#fde047' : '#f97316')
    );
    ghost.visible = false;
    group.add(ghost);
    zenitsuAfterimages.push(ghost);
  }

  // Seventh Form: Colossal 22m Flaming Thunder God Eastern Dragon
  const zenitsuDragonGroup = new THREE.Group();
  const dragonPlasmaMat = createLightningPlasmaMaterial('#ffffff', '#facc15', '#ea580c');
  const dragonInnerMat = createSolarPlasmaMaterial('#ffffff', '#fef08a', '#f59e0b');
  const dragonSpinePts: THREE.Vector3[] = [];
  for (let i = 0; i <= 28; i++) {
    const u = i / 28;
    const z = THREE.MathUtils.lerp(-15.5, 3.2, u);
    const wave = Math.sin(u * Math.PI * 3.0) * (2.25 * (1 - u * 0.42));
    const lift = 1.2 + Math.cos(u * Math.PI * 2.2) * 1.25 + u * 0.95;
    dragonSpinePts.push(new THREE.Vector3(wave, lift, z));
  }
  const dragonCurve = new THREE.CatmullRomCurve3(dragonSpinePts);

  // Inner blinding solar-white spine core
  const innerDragonGeo = new THREE.TubeGeometry(dragonCurve, 64, 0.56, 12, false);
  const innerDragonMesh = new THREE.Mesh(innerDragonGeo, dragonInnerMat);
  zenitsuDragonGroup.add(innerDragonMesh);

  // Main high-voltage lightning dragon torso
  const bodyGeo = new THREE.TubeGeometry(dragonCurve, 64, 0.94, 14, false);
  const dragonBody = new THREE.Mesh(bodyGeo, dragonPlasmaMat);
  zenitsuDragonGroup.add(dragonBody);

  // Outer crackling gold-orange flame & electricity corona
  const outerDragonGeo = new THREE.TubeGeometry(dragonCurve, 48, 1.48, 12, false);
  const outerDragonMesh = new THREE.Mesh(outerDragonGeo, createEnergyBeamMaterial('#fde047', '#f97316'));
  zenitsuDragonGroup.add(outerDragonMesh);

  // Articulated swept dorsal lightning horns + trailing mane flame ribbons along dragon spine
  const zenitsuDragonSegments: THREE.Mesh[] = [innerDragonMesh, dragonBody, outerDragonMesh];
  for (let i = 2; i < 25; i += 2) {
    const u = i / 28;
    const pt = dragonCurve.getPoint(u);
    const tang = dragonCurve.getTangent(u);
    const fin = new THREE.Mesh(
      new THREE.ConeGeometry(0.22, 1.38 * (0.65 + (1 - u) * 0.45), 5),
      createVolumetricSlashMaterial('#ffffff', i % 4 === 0 ? '#f97316' : '#facc15')
    );
    fin.position.copy(pt).add(new THREE.Vector3(0, 0.72, 0));
    fin.quaternion.setFromUnitVectors(_upAxis, tang.clone().add(new THREE.Vector3(0, 1.8, 0)).normalize());
    zenitsuDragonGroup.add(fin);
    zenitsuDragonSegments.push(fin);
  }

  const zenitsuDragonHead = buildEasternDragonHead('#facc15', '#38bdf8', '#ffffff', dragonPlasmaMat);
  zenitsuDragonHead.scale.setScalar(1.42);
  const headPt = dragonCurve.getPoint(1);
  zenitsuDragonHead.position.copy(headPt);
  zenitsuDragonGroup.add(zenitsuDragonHead);

  zenitsuDragonGroup.visible = false;
  group.add(zenitsuDragonGroup);

  // Overhead thunderclouds & sky lightning forks (256px crisp cloud textures)
  const cloudTex = createSoftSmokeTexture(256);
  const zenitsuStormSprites: THREE.Sprite[] = [];
  for (let i = 0; i < 10; i++) {
    const sp = new THREE.Sprite(
      new THREE.SpriteMaterial({
        map: cloudTex,
        color: i % 2 === 0 ? '#0f172a' : '#1e293b',
        transparent: true,
        opacity: 0,
        depthWrite: false,
      })
    );
    sp.visible = false;
    group.add(sp);
    zenitsuStormSprites.push(sp);
  }

  const zenitsuSkyBolts: THREE.Mesh[] = [];
  for (let i = 0; i < 6; i++) {
    const geo = createJaggedLightningGeometry(
      new THREE.Vector3((i - 2.5) * 2.1, 19.5, (i % 2) * 2.8),
      new THREE.Vector3((i - 2.5) * 1.1, 0.1, (i % 2) * 1.2),
      15,
      1.1,
      0.11,
      i * 6.3 + 4.0
    );
    const bolt = new THREE.Mesh(geo, i % 2 === 0 ? overloadArcMat.clone() : goldCyanArcMat.clone());
    bolt.visible = false;
    group.add(bolt);
    zenitsuSkyBolts.push(bolt);
  }

  const flareTex = createRadialGlowTexture('rgba(255,250,210,0.98)', 'rgba(249,115,22,0.62)', 256);
  const zenitsuImpactFlare = new THREE.Sprite(
    new THREE.SpriteMaterial({
      map: flareTex,
      transparent: true,
      opacity: 0,
      blending: THREE.AdditiveBlending,
      depthWrite: false,
    })
  );
  zenitsuImpactFlare.visible = false;
  group.add(zenitsuImpactFlare);

  // 512px charred ground scorch craters under each struck target
  const zenitsuScorchDecals: THREE.Mesh[] = [];
  const scorchTex = createGroundCraterDecalTexture('#facc15', '#ea580c', 512);
  for (let i = 0; i < 4; i++) {
    const sc = new THREE.Mesh(
      new THREE.PlaneGeometry(5.6, 5.6),
      new THREE.MeshBasicMaterial({
        map: scorchTex,
        transparent: true,
        opacity: 0,
        depthWrite: false,
        polygonOffset: true,
        polygonOffsetFactor: -1,
      })
    );
    sc.rotation.x = -Math.PI / 2;
    sc.visible = false;
    group.add(sc);
    zenitsuScorchDecals.push(sc);
  }

  const zenitsuDebris: THREE.Mesh[] = [];
  const rockMat = new THREE.MeshStandardMaterial({ color: '#334155', roughness: 0.92, metalness: 0.12 });
  for (let i = 0; i < 12; i++) {
    const rock = new THREE.Mesh(new THREE.DodecahedronGeometry(0.2 + (i % 3) * 0.09, 0), rockMat);
    rock.visible = false;
    group.add(rock);
    zenitsuDebris.push(rock);
  }

  // Phase 1: Electrostatic dust particles and debris swirling inward around his body
  const inwardCount = 72;
  const inwardGeo = new THREE.BufferGeometry();
  const inwardPos = new Float32Array(inwardCount * 3);
  const inwardInitial = new Float32Array(inwardCount * 3);
  for (let i = 0; i < inwardCount; i++) {
    const theta = Math.random() * Math.PI * 2;
    const r = 2.0 + Math.random() * 4.2;
    const y = 0.08 + Math.random() * 2.4;
    const x = Math.cos(theta) * r;
    const z = Math.sin(theta) * r;
    inwardPos[i * 3] = x;
    inwardPos[i * 3 + 1] = y;
    inwardPos[i * 3 + 2] = z;
    inwardInitial[i * 3] = x;
    inwardInitial[i * 3 + 1] = y;
    inwardInitial[i * 3 + 2] = z;
  }
  inwardGeo.setAttribute('position', new THREE.BufferAttribute(inwardPos, 3));
  inwardGeo.userData = { initial: inwardInitial };
  const inwardMat = new THREE.PointsMaterial({
    color: '#fef08a',
    size: 0.18,
    transparent: true,
    opacity: 0,
    blending: THREE.AdditiveBlending,
    depthWrite: false,
  });
  const zenitsuInwardParticles = new THREE.Points(inwardGeo, inwardMat);
  zenitsuInwardParticles.visible = false;
  group.add(zenitsuInwardParticles);

  // Twin fierce golden eye-glare streaks during tight face close-up
  const eyeTex = createRadialGlowTexture('rgba(255,255,255,1)', 'rgba(250,204,21,0.9)', 128);
  const zenitsuEyeGlares: THREE.Sprite[] = [];
  for (let i = 0; i < 2; i++) {
    const eyeSp = new THREE.Sprite(
      new THREE.SpriteMaterial({
        map: eyeTex,
        transparent: true,
        opacity: 0,
        blending: THREE.AdditiveBlending,
        depthWrite: false,
      })
    );
    eyeSp.visible = false;
    group.add(eyeSp);
    zenitsuEyeGlares.push(eyeSp);
  }

  // Phase 2: 512px glowing cracked splintered earth under front foot
  const crackTex = createGroundCraterDecalTexture('#fb923c', '#ffffff', 512);
  const zenitsuFootCrack = new THREE.Mesh(
    new THREE.PlaneGeometry(3.2, 3.2),
    new THREE.MeshBasicMaterial({
      map: crackTex,
      transparent: true,
      opacity: 0,
      depthWrite: false,
      polygonOffset: true,
      polygonOffsetFactor: -1,
    })
  );
  zenitsuFootCrack.rotation.x = -Math.PI / 2;
  zenitsuFootCrack.visible = false;
  group.add(zenitsuFootCrack);

  // Thick overloaded white-hot lightning arcs wrapping calves, ankles & haori
  const zenitsuLegArcs: THREE.Mesh[] = [];
  for (let i = 0; i < 5; i++) {
    const ang = (i / 5) * Math.PI * 2;
    const geo = createJaggedLightningGeometry(
      new THREE.Vector3(Math.cos(ang) * 0.24, 0.04, Math.sin(ang) * 0.24),
      new THREE.Vector3(Math.cos(ang + 1.0) * 0.56, 1.05, Math.sin(ang + 1.0) * 0.56),
      9,
      0.34,
      0.056,
      i * 3.3 + 1.2
    );
    const legArc = new THREE.Mesh(geo, i % 2 === 0 ? overloadArcMat.clone() : goldCyanArcMat.clone());
    legArc.visible = false;
    group.add(legArc);
    zenitsuLegArcs.push(legArc);
  }

  // Phase 3: Detailed Iaido Katana with sliding blade and thumb flick spark
  const zenitsuIaidoKatanaGroup = new THREE.Group();
  const sayaMat = new THREE.MeshStandardMaterial({ color: '#09090b', roughness: 0.18, metalness: 0.82 });
  const sayaMesh = new THREE.Mesh(new THREE.CylinderGeometry(0.025, 0.022, 1.08, 10), sayaMat);
  sayaMesh.rotation.x = Math.PI / 2;
  sayaMesh.position.set(0, 0, -0.45);
  zenitsuIaidoKatanaGroup.add(sayaMesh);

  const tsubaMat = new THREE.MeshStandardMaterial({ color: '#facc15', roughness: 0.25, metalness: 0.92, emissive: '#ca8a04', emissiveIntensity: 0.4 });
  const tsubaMesh = new THREE.Mesh(new THREE.CylinderGeometry(0.075, 0.075, 0.016, 8), tsubaMat);
  tsubaMesh.rotation.x = Math.PI / 2;
  tsubaMesh.position.set(0, 0, 0.08);
  zenitsuIaidoKatanaGroup.add(tsubaMesh);

  const tsukaMat = new THREE.MeshStandardMaterial({ color: '#fef08a', roughness: 0.45, metalness: 0.35 });
  const tsukaMesh = new THREE.Mesh(new THREE.CylinderGeometry(0.022, 0.024, 0.32, 8), tsukaMat);
  tsukaMesh.rotation.x = Math.PI / 2;
  tsukaMesh.position.set(0, 0, 0.25);
  zenitsuIaidoKatanaGroup.add(tsukaMesh);

  const bladeMat = new THREE.MeshStandardMaterial({
    color: '#ffffff',
    emissive: '#fde047',
    emissiveIntensity: 0.95,
    roughness: 0.08,
    metalness: 0.96,
  });
  const zenitsuIaidoBladeMesh = new THREE.Mesh(new THREE.BoxGeometry(0.016, 0.048, 1.02), bladeMat);
  zenitsuIaidoBladeMesh.position.set(0, 0, -0.42);
  zenitsuIaidoKatanaGroup.add(zenitsuIaidoBladeMesh);

  zenitsuIaidoKatanaGroup.visible = false;
  group.add(zenitsuIaidoKatanaGroup);

  // Thumb flick spark at tsuba
  const thumbSparkTex = createRadialGlowTexture('rgba(255,255,255,1)', 'rgba(250,204,21,0.9)', 128);
  const zenitsuThumbSpark = new THREE.Sprite(
    new THREE.SpriteMaterial({
      map: thumbSparkTex,
      transparent: true,
      opacity: 0,
      blending: THREE.AdditiveBlending,
      depthWrite: false,
    })
  );
  zenitsuThumbSpark.scale.set(0.65, 0.65, 1);
  zenitsuThumbSpark.visible = false;
  group.add(zenitsuThumbSpark);

  // Phase 3 Flash Point: Pure 2-to-3 frame high-contrast B&W anime sakuga ink-line impact flash!
  const zenitsuImpactFlashMesh = new THREE.Mesh(
    new THREE.PlaneGeometry(46, 46),
    createInkImpactMaterial()
  );
  zenitsuImpactFlashMesh.visible = false;
  group.add(zenitsuImpactFlashMesh);

  // Phase 3 Launch: Shockwave ring + 512px launch obliteration crater + shattered dirt splinters
  const zenitsuLaunchShockRing = new THREE.Mesh(
    new THREE.RingGeometry(0.45, 1.35, 64, 2),
    createShockwaveRingMaterial('#ffffff', '#fde047')
  );
  zenitsuLaunchShockRing.rotation.x = -Math.PI / 2;
  zenitsuLaunchShockRing.visible = false;
  group.add(zenitsuLaunchShockRing);

  const launchCraterTex = createGroundCraterDecalTexture('#fb923c', '#fde047', 512);
  const zenitsuLaunchCrater = new THREE.Mesh(
    new THREE.PlaneGeometry(6.8, 6.8),
    new THREE.MeshBasicMaterial({
      map: launchCraterTex,
      transparent: true,
      opacity: 0,
      depthWrite: false,
      polygonOffset: true,
      polygonOffsetFactor: -1,
    })
  );
  zenitsuLaunchCrater.rotation.x = -Math.PI / 2;
  zenitsuLaunchCrater.visible = false;
  group.add(zenitsuLaunchCrater);

  const zenitsuLaunchRocks: THREE.Mesh[] = [];
  const launchRockMat = new THREE.MeshStandardMaterial({ color: '#475569', roughness: 0.9 });
  for (let i = 0; i < 14; i++) {
    const rock = new THREE.Mesh(
      i % 2 === 0 ? new THREE.DodecahedronGeometry(0.14 + (i % 3) * 0.06, 0) : new THREE.BoxGeometry(0.08, 0.34, 0.08),
      launchRockMat
    );
    rock.visible = false;
    group.add(rock);
    zenitsuLaunchRocks.push(rock);
  }

  // Phase 4: Residual golden-white lightning burst silhouette at launch origin
  const zenitsuResidualSilhouette = new THREE.Mesh(
    new THREE.ConeGeometry(0.55, 2.2, 14, 1, true),
    createVolumetricSlashMaterial('#ffffff', '#facc15')
  );
  zenitsuResidualSilhouette.rotation.x = Math.PI / 2;
  zenitsuResidualSilhouette.visible = false;
  group.add(zenitsuResidualSilhouette);

  // Blinding Godspeed white-hot / golden-orange streak beam
  const beamGeo = new THREE.CylinderGeometry(0.32, 0.32, 1, 18, 1, true);
  const beamMat = createLightningPlasmaMaterial('#ffffff', '#fde047', '#ea580c');
  const zenitsuBlindingBeam = new THREE.Mesh(beamGeo, beamMat);
  zenitsuBlindingBeam.rotation.x = Math.PI / 2;
  zenitsuBlindingBeam.visible = false;
  group.add(zenitsuBlindingBeam);

  // High-contrast radial speedlines aligned dynamically to dash direction
  const speedlinePts: THREE.Vector3[] = [];
  for (let i = 0; i < 40; i++) {
    const ang = (i / 40) * Math.PI * 2;
    const rad = 1.6 + (i % 4) * 1.15;
    const x = Math.cos(ang) * rad;
    const y = 0.6 + Math.sin(ang) * rad * 0.65 + 1.1;
    const z1 = -9.0 + (i % 3) * 1.5;
    const z2 = 12.0 + (i % 5) * 2.0;
    speedlinePts.push(new THREE.Vector3(x, y, z1), new THREE.Vector3(x, y, z2));
  }
  const speedlineGeo = new THREE.BufferGeometry().setFromPoints(speedlinePts);
  const speedlineMat = new THREE.LineBasicMaterial({
    color: '#fef9c3',
    transparent: true,
    opacity: 0,
    blending: THREE.AdditiveBlending,
    depthWrite: false,
  });
  const zenitsuSpeedlines = new THREE.LineSegments(speedlineGeo, speedlineMat);
  zenitsuSpeedlines.visible = false;
  group.add(zenitsuSpeedlines);

  // Phase 5: Lingering golden sparks drifting like embers + delayed aftermath shockwave ring
  const sparkCount = 64;
  const sparkGeo = new THREE.BufferGeometry();
  const sparkPos = new Float32Array(sparkCount * 3);
  for (let i = 0; i < sparkCount; i++) {
    sparkPos[i * 3] = (Math.random() - 0.5) * 8.0;
    sparkPos[i * 3 + 1] = 0.4 + Math.random() * 3.8;
    sparkPos[i * 3 + 2] = (Math.random() - 0.5) * 8.0;
  }
  sparkGeo.setAttribute('position', new THREE.BufferAttribute(sparkPos, 3));
  const sparkMat = new THREE.PointsMaterial({
    color: '#fde047',
    size: 0.2,
    transparent: true,
    opacity: 0,
    blending: THREE.AdditiveBlending,
    depthWrite: false,
  });
  const zenitsuLingeringSparks = new THREE.Points(sparkGeo, sparkMat);
  zenitsuLingeringSparks.visible = false;
  group.add(zenitsuLingeringSparks);

  const zenitsuAftermathDust: THREE.Sprite[] = [];
  for (let i = 0; i < 8; i++) {
    const sp = new THREE.Sprite(
      new THREE.SpriteMaterial({
        map: cloudTex,
        color: '#cbd5e1',
        transparent: true,
        opacity: 0,
        depthWrite: false,
      })
    );
    sp.visible = false;
    group.add(sp);
    zenitsuAftermathDust.push(sp);
  }

  const zenitsuDelayShockRing = new THREE.Mesh(
    new THREE.RingGeometry(0.6, 1.5, 64, 2),
    createShockwaveRingMaterial('#fde047', '#f97316')
  );
  zenitsuDelayShockRing.rotation.x = -Math.PI / 2;
  zenitsuDelayShockRing.visible = false;
  group.add(zenitsuDelayShockRing);

  // --- OVERDRIVE GODSPEED 3D ENHANCEMENTS ---
  // 1. Levitating pebbles & splinters vibrating violently from electrostatic pressure
  const zenitsuLevitatingPebbles: THREE.Mesh[] = [];
  const pebbleMat = new THREE.MeshStandardMaterial({ color: '#334155', roughness: 0.92 });
  for (let i = 0; i < 28; i++) {
    const ang = (i / 28) * Math.PI * 2 + Math.sin(i * 3) * 0.35;
    const dist = 0.35 + (i % 6) * 0.32;
    const pebble = new THREE.Mesh(
      i % 3 === 0 ? new THREE.BoxGeometry(0.05, 0.22, 0.05) : new THREE.DodecahedronGeometry(0.05 + (i % 3) * 0.035, 0),
      pebbleMat
    );
    pebble.position.set(Math.cos(ang) * dist, 0.04, Math.sin(ang) * dist);
    pebble.userData = { origPos: pebble.position.clone(), seed: i * 2.7 };
    pebble.visible = false;
    group.add(pebble);
    zenitsuLevitatingPebbles.push(pebble);
  }

  // 2. Molten charred ground glowing beneath front foot (radiant orange/gold heat glow)
  const moltenTex = createRadialGlowTexture('rgba(255,248,195,1)', 'rgba(249,115,22,0.9)', 256);
  const zenitsuMoltenFootDecal = new THREE.Mesh(
    new THREE.PlaneGeometry(2.4, 2.4),
    new THREE.MeshBasicMaterial({
      map: moltenTex,
      transparent: true,
      opacity: 0,
      blending: THREE.AdditiveBlending,
      depthWrite: false,
      polygonOffset: true,
      polygonOffsetFactor: -2,
    })
  );
  zenitsuMoltenFootDecal.rotation.x = -Math.PI / 2;
  zenitsuMoltenFootDecal.visible = false;
  group.add(zenitsuMoltenFootDecal);

  // 3. Double-layered supersonic Mach cone of compressed white air bursting backward
  const machGeo = new THREE.ConeGeometry(3.4, 8.2, 36, 1, true);
  machGeo.rotateX(-Math.PI / 2);
  const machMat = createEnergyBeamMaterial('#ffffff', '#bae6fd');
  const zenitsuMachCone = new THREE.Mesh(machGeo, machMat);
  zenitsuMachCone.visible = false;
  group.add(zenitsuMachCone);

  const zenitsuMachInnerRing = new THREE.Mesh(
    new THREE.RingGeometry(0.9, 2.2, 64, 2),
    createShockwaveRingMaterial('#ffffff', '#e0f2fe')
  );
  zenitsuMachInnerRing.visible = false;
  group.add(zenitsuMachInnerRing);

  // 4. World Darkening Volumetric Thunderhead Sky Dome
  const zenitsuDarkDomeMesh = new THREE.Mesh(
    new THREE.SphereGeometry(180, 32, 24),
    createVolumetricCloudDomeMaterial('#02040a', '#172033', '#f59e0b')
  );
  zenitsuDarkDomeMesh.position.set(0, 20, 0);
  zenitsuDarkDomeMesh.visible = false;
  group.add(zenitsuDarkDomeMesh);

  // 5. Molten glowing braking trenches carved progressively by skidding boots
  const zenitsuBrakingTrenches: THREE.Mesh[] = [];
  for (let i = 0; i < 2; i++) {
    const tGeo = new THREE.PlaneGeometry(0.42, 5.2);
    tGeo.translate(0, 2.6, 0);
    const trench = new THREE.Mesh(
      tGeo,
      createLightningPlasmaMaterial('#ffffff', '#fb923c', '#9a3412')
    );
    trench.rotation.x = -Math.PI / 2;
    trench.visible = false;
    group.add(trench);
    zenitsuBrakingTrenches.push(trench);
  }

  // 6. Thick scalding steam sprites hissing off legs and haori
  const steamTex = createSoftSmokeTexture(256);
  const zenitsuSteamSprites: THREE.Sprite[] = [];
  for (let i = 0; i < 10; i++) {
    const sp = new THREE.Sprite(
      new THREE.SpriteMaterial({
        map: steamTex,
        color: '#f8fafc',
        transparent: true,
        opacity: 0,
        depthWrite: false,
      })
    );
    sp.visible = false;
    group.add(sp);
    zenitsuSteamSprites.push(sp);
  }

  // 7. Roaring dark thunderhead wake smoke trailing along Godspeed path
  const zenitsuWakeSmokeSprites: THREE.Sprite[] = [];
  for (let i = 0; i < 12; i++) {
    const sp = new THREE.Sprite(
      new THREE.SpriteMaterial({
        map: cloudTex,
        color: i % 2 === 0 ? '#090d16' : '#1e293b',
        transparent: true,
        opacity: 0,
        depthWrite: false,
      })
    );
    sp.visible = false;
    group.add(sp);
    zenitsuWakeSmokeSprites.push(sp);
  }

  return {
    style: 'zenitsu_flaming_thunder',
    group,
    zenitsuStaticRing,
    zenitsuBladeArcs,
    zenitsuGroundArcs,
    zenitsuDashRibbons,
    zenitsuDashSlashes,
    zenitsuAfterimages,
    zenitsuDragonGroup,
    zenitsuDragonSegments,
    zenitsuDragonHead,
    zenitsuStormSprites,
    zenitsuSkyBolts,
    zenitsuImpactFlare,
    zenitsuScorchDecals,
    zenitsuDebris,
    zenitsuInwardParticles,
    zenitsuEyeGlares,
    zenitsuFootCrack,
    zenitsuLegArcs,
    zenitsuIaidoKatanaGroup,
    zenitsuIaidoBladeMesh,
    zenitsuThumbSpark,
    zenitsuImpactFlashMesh,
    zenitsuLaunchShockRing,
    zenitsuLaunchCrater,
    zenitsuLaunchRocks,
    zenitsuResidualSilhouette,
    zenitsuBlindingBeam,
    zenitsuSpeedlines,
    zenitsuLingeringSparks,
    zenitsuAftermathDust,
    zenitsuDelayShockRing,
    zenitsuLevitatingPebbles,
    zenitsuMoltenFootDecal,
    zenitsuMachCone,
    zenitsuMachInnerRing,
    zenitsuDarkDomeMesh,
    zenitsuBrakingTrenches,
    zenitsuSteamSprites,
    zenitsuWakeSmokeSprites,
    dispose: () => disposeGroup(group),
  };
}

// -----------------------------------------------------------------------------
// 3. TANJIRO KAMADO — CONSTANT FLUX WATER -> HINOKAMI KAGURA SUN HALO DRAGON
// -----------------------------------------------------------------------------
function buildTanjiroSunDragonRig(): Batch6PropRig {
  const group = new THREE.Group();

  // Warm Dawn Horizon Glow Dome (bright amber-crimson sunrise rim, opposite of Zenitsu/Muzan dark domes)
  const tanjiroDawnDome = new THREE.Mesh(
    new THREE.SphereGeometry(140, 24, 16),
    new THREE.MeshBasicMaterial({
      color: '#451a03',
      side: THREE.BackSide,
      transparent: true,
      opacity: 0,
      depthWrite: false,
    })
  );
  tanjiroDawnDome.position.set(0, 12, 0);
  tanjiroDawnDome.visible = false;
  group.add(tanjiroDawnDome);

  // Phase 1: Expanding Sapphire Water Pool Ripple on the ground
  const waterPoolTex = createRadialGlowTexture('rgba(224,242,254,0.9)', 'rgba(2,132,199,0.55)', 128);
  const tanjiroWaterPool = new THREE.Mesh(
    new THREE.CircleGeometry(4.4, 48),
    new THREE.MeshBasicMaterial({
      map: waterPoolTex,
      transparent: true,
      opacity: 0,
      blending: THREE.AdditiveBlending,
      depthWrite: false,
      polygonOffset: true,
      polygonOffsetFactor: -1,
    })
  );
  tanjiroWaterPool.rotation.x = -Math.PI / 2;
  tanjiroWaterPool.position.y = 0.05;
  tanjiroWaterPool.visible = false;
  group.add(tanjiroWaterPool);

  // Phase 1: Twin Counter-Rotating Sculpted Water Breathing Constant Flux Spirals
  const waterPts: THREE.Vector3[] = [];
  for (let i = 0; i <= 36; i++) {
    const u = i / 36;
    const ang = u * Math.PI * 5.2;
    const rad = THREE.MathUtils.lerp(2.7, 1.35, u);
    waterPts.push(new THREE.Vector3(Math.cos(ang) * rad, 0.22 + u * 4.1, Math.sin(ang) * rad));
  }
  const waterCurve = new THREE.CatmullRomCurve3(waterPts);
  const tanjiroWaterSpiral = new THREE.Mesh(
    new THREE.TubeGeometry(waterCurve, 72, 0.28, 10, false),
    createEnergyBeamMaterial('#e0f2fe', '#0284c7')
  );
  tanjiroWaterSpiral.visible = false;
  group.add(tanjiroWaterSpiral);

  const outerWaterPts: THREE.Vector3[] = [];
  for (let i = 0; i <= 30; i++) {
    const u = i / 30;
    const ang = -u * Math.PI * 3.8 + Math.PI * 0.6;
    const rad = THREE.MathUtils.lerp(3.8, 2.1, u);
    outerWaterPts.push(new THREE.Vector3(Math.cos(ang) * rad, 0.18 + Math.sin(u * Math.PI) * 1.65 + u * 1.2, Math.sin(ang) * rad));
  }
  const tanjiroWaterOuterWave = new THREE.Mesh(
    new THREE.TubeGeometry(new THREE.CatmullRomCurve3(outerWaterPts), 56, 0.2, 8, false),
    createEnergyBeamMaterial('#bae6fd', '#0369a1')
  );
  tanjiroWaterOuterWave.visible = false;
  group.add(tanjiroWaterOuterWave);

  // Rising crystalline water droplet spray
  const dropCount = 48;
  const dropGeo = new THREE.BufferGeometry();
  const dropPos = new Float32Array(dropCount * 3);
  const dropSeed = new Float32Array(dropCount * 3);
  for (let i = 0; i < dropCount; i++) {
    const ang = (i / dropCount) * Math.PI * 2 + Math.random() * 0.5;
    const rad = 1.4 + Math.random() * 2.6;
    const y = Math.random() * 3.8;
    dropPos[i * 3] = Math.cos(ang) * rad;
    dropPos[i * 3 + 1] = y;
    dropPos[i * 3 + 2] = Math.sin(ang) * rad;
    dropSeed[i * 3] = ang;
    dropSeed[i * 3 + 1] = rad;
    dropSeed[i * 3 + 2] = Math.random() * Math.PI * 2;
  }
  dropGeo.setAttribute('position', new THREE.BufferAttribute(dropPos, 3));
  dropGeo.userData = { seed: dropSeed };
  const tanjiroWaterDroplets = new THREE.Points(
    dropGeo,
    new THREE.PointsMaterial({
      color: '#bae6fd',
      size: 0.16,
      transparent: true,
      opacity: 0,
      blending: THREE.AdditiveBlending,
      depthWrite: false,
    })
  );
  tanjiroWaterDroplets.visible = false;
  group.add(tanjiroWaterDroplets);

  const mistTex = createSoftSmokeTexture(128);
  const tanjiroWaterSprites: THREE.Sprite[] = [];
  for (let i = 0; i < 8; i++) {
    const sp = new THREE.Sprite(
      new THREE.SpriteMaterial({
        map: mistTex,
        color: i % 2 === 0 ? '#38bdf8' : '#e0f2fe',
        transparent: true,
        opacity: 0,
        blending: THREE.AdditiveBlending,
        depthWrite: false,
      })
    );
    sp.visible = false;
    group.add(sp);
    tanjiroWaterSprites.push(sp);
  }

  // Phase 2: Evaporating White-Gold Steam Burst (Water -> Fire transition!)
  const tanjiroSteamTransition: THREE.Sprite[] = [];
  for (let i = 0; i < 10; i++) {
    const sp = new THREE.Sprite(
      new THREE.SpriteMaterial({
        map: mistTex,
        color: i % 2 === 0 ? '#fff7ed' : '#fed7aa',
        transparent: true,
        opacity: 0,
        depthWrite: false,
      })
    );
    sp.visible = false;
    group.add(sp);
    tanjiroSteamTransition.push(sp);
  }

  // Phase 2/3/4: Intricate 12-Ray Sacred Solar Halo Mandala behind Tanjiro
  const tanjiroSunHaloGroup = new THREE.Group();
  const haloMain = new THREE.Mesh(
    new THREE.TorusGeometry(2.15, 0.14, 12, 56),
    createSolarPlasmaMaterial('#ffffff', '#fbbf24', '#dc2626')
  );
  const haloOuter = new THREE.Mesh(
    new THREE.TorusGeometry(2.72, 0.085, 10, 56),
    createEnergyBeamMaterial('#fef08a', '#ea580c')
  );
  const haloInnerDisc = new THREE.Mesh(
    new THREE.CircleGeometry(1.95, 40),
    new THREE.MeshBasicMaterial({
      map: createRadialGlowTexture('rgba(254,249,195,0.65)', 'rgba(239,68,68,0.12)', 128),
      transparent: true,
      opacity: 0,
      blending: THREE.AdditiveBlending,
      side: THREE.DoubleSide,
      depthWrite: false,
    })
  );
  tanjiroSunHaloGroup.add(haloMain, haloOuter, haloInnerDisc);
  const rayMat = new THREE.MeshBasicMaterial({
    color: '#fde047',
    transparent: true,
    opacity: 0,
    blending: THREE.AdditiveBlending,
    side: THREE.DoubleSide,
    depthWrite: false,
  });
  for (let i = 0; i < 12; i++) {
    const ang = (i / 12) * Math.PI * 2;
    const isMajor = i % 2 === 0;
    const ray = new THREE.Mesh(
      new THREE.ConeGeometry(isMajor ? 0.14 : 0.08, isMajor ? 1.15 : 0.72, 5),
      rayMat
    );
    const dist = isMajor ? 3.15 : 2.92;
    ray.position.set(Math.cos(ang) * dist, Math.sin(ang) * dist, 0);
    ray.rotation.z = ang - Math.PI / 2;
    tanjiroSunHaloGroup.add(ray);
  }
  tanjiroSunHaloGroup.visible = false;
  group.add(tanjiroSunHaloGroup);

  // Phase 3: Colossal Articulated Solar Dragon with 24 dorsal flame crest fins!
  const tanjiroSunDragonGroup = new THREE.Group();
  const sunDragonMat = createSolarPlasmaMaterial('#ffffff', '#fbbf24', '#dc2626');
  const sunPts: THREE.Vector3[] = [];
  for (let i = 0; i <= 28; i++) {
    const u = i / 28;
    const ang = u * Math.PI * 3.1;
    const rad = THREE.MathUtils.lerp(4.7, 2.05, u);
    const y = 0.85 + Math.sin(u * Math.PI * 2.4) * 1.35 + u * 1.65;
    sunPts.push(new THREE.Vector3(Math.cos(ang) * rad, y, Math.sin(ang) * rad));
  }
  const sunCurve = new THREE.CatmullRomCurve3(sunPts);
  const sunBody = new THREE.Mesh(new THREE.TubeGeometry(sunCurve, 72, 0.56, 12, false), sunDragonMat);
  const sunSheath = new THREE.Mesh(
    new THREE.TubeGeometry(sunCurve, 56, 0.92, 10, false),
    createEnergyBeamMaterial('#fde047', '#dc2626')
  );
  tanjiroSunDragonGroup.add(sunBody, sunSheath);

  // Dorsal solar flame crest fins tracing the dragon's entire sinuous back
  const finMat = new THREE.MeshBasicMaterial({
    color: '#fb923c',
    transparent: true,
    opacity: 0.85,
    blending: THREE.AdditiveBlending,
    depthWrite: false,
  });
  for (let i = 1; i <= 24; i++) {
    const u = i / 25;
    const pt = sunCurve.getPoint(u);
    const tan = sunCurve.getTangent(u);
    const fin = new THREE.Mesh(new THREE.ConeGeometry(0.18 + (1 - Math.abs(u - 0.55)) * 0.14, 0.85 + Math.sin(u * Math.PI) * 0.65, 5), finMat);
    fin.position.copy(pt).add(new THREE.Vector3(0, 0.52, 0));
    fin.quaternion.setFromUnitVectors(_upAxis, tan.clone().negate().add(new THREE.Vector3(0, 1.4, 0)).normalize());
    tanjiroSunDragonGroup.add(fin);
  }

  const tanjiroSunDragonHead = buildEasternDragonHead('#dc2626', '#fef08a', '#f97316', sunDragonMat);
  const sHeadPt = sunCurve.getPoint(1);
  const sHeadTan = sunCurve.getTangent(1);
  tanjiroSunDragonHead.position.copy(sHeadPt);
  tanjiroSunDragonHead.quaternion.setFromUnitVectors(new THREE.Vector3(0, 0, 1), sHeadTan);
  tanjiroSunDragonGroup.add(tanjiroSunDragonHead);

  tanjiroSunDragonGroup.visible = false;
  group.add(tanjiroSunDragonGroup);

  // Sweeping horizontal solar crescent slash ribbons around struck targets
  const tanjiroSlashRings: THREE.Mesh[] = [];
  for (let i = 0; i < 4; i++) {
    const arc = new THREE.Mesh(
      new THREE.TorusGeometry(2.6 + (i % 2) * 0.9, 0.18, 8, 42, Math.PI * 1.45),
      createEnergyBeamMaterial('#ffffff', i % 2 === 0 ? '#f97316' : '#dc2626')
    );
    arc.rotation.x = Math.PI / 2;
    arc.visible = false;
    group.add(arc);
    tanjiroSlashRings.push(arc);
  }

  // Wide ground-skimming Sun Dance sweep ribbon
  const tanjiroFlameRibbon = new THREE.Mesh(
    new THREE.CylinderGeometry(7.6, 6.2, 2.1, 44, 4, true),
    createVortexFunnelMaterial({
      colorLow: '#991b1b',
      colorHigh: '#f97316',
      accentColor: '#fef08a',
    })
  );
  tanjiroFlameRibbon.visible = false;
  group.add(tanjiroFlameRibbon);

  // Rising glowing solar ember puffs
  const tanjiroEmberSprites: THREE.Sprite[] = [];
  for (let i = 0; i < 10; i++) {
    const sp = new THREE.Sprite(
      new THREE.SpriteMaterial({
        map: mistTex,
        color: i % 2 === 0 ? '#f97316' : '#fde047',
        transparent: true,
        opacity: 0,
        blending: THREE.AdditiveBlending,
        depthWrite: false,
      })
    );
    sp.visible = false;
    group.add(sp);
    tanjiroEmberSprites.push(sp);
  }

  // 56 Floating Hinokami Flame-Petals / Embers
  const petalCount = 56;
  const petalGeo = new THREE.BufferGeometry();
  const petalPos = new Float32Array(petalCount * 3);
  const petalSeeds = new Float32Array(petalCount * 3);
  for (let i = 0; i < petalCount; i++) {
    const ang = Math.random() * Math.PI * 2;
    const rad = 1.2 + Math.random() * 8.5;
    petalPos[i * 3] = Math.cos(ang) * rad;
    petalPos[i * 3 + 1] = Math.random() * 5.2;
    petalPos[i * 3 + 2] = Math.sin(ang) * rad;
    petalSeeds[i * 3] = ang;
    petalSeeds[i * 3 + 1] = rad;
    petalSeeds[i * 3 + 2] = Math.random() * 2.0;
  }
  petalGeo.setAttribute('position', new THREE.BufferAttribute(petalPos, 3));
  petalGeo.userData = { seeds: petalSeeds };
  const tanjiroPetalEmbers = new THREE.Points(
    petalGeo,
    new THREE.PointsMaterial({
      color: '#fde047',
      size: 0.22,
      transparent: true,
      opacity: 0,
      blending: THREE.AdditiveBlending,
      depthWrite: false,
    })
  );
  tanjiroPetalEmbers.visible = false;
  group.add(tanjiroPetalEmbers);

  // Phase 4: 6 Warm Golden Diagonal Sunrise Sunbeams descending onto Tanjiro
  const tanjiroDawnRays: THREE.Mesh[] = [];
  for (let i = 0; i < 6; i++) {
    const ang = (i / 6) * Math.PI * 2 + 0.3;
    const rayBeam = new THREE.Mesh(
      new THREE.CylinderGeometry(0.45, 1.45, 16, 12, 1, true),
      new THREE.MeshBasicMaterial({
        color: i % 2 === 0 ? '#fef08a' : '#fdba74',
        transparent: true,
        opacity: 0,
        blending: THREE.AdditiveBlending,
        side: THREE.DoubleSide,
        depthWrite: false,
      })
    );
    rayBeam.position.set(Math.cos(ang) * 1.4, 7.2, Math.sin(ang) * 1.4);
    rayBeam.rotation.set(Math.sin(ang) * 0.16, 0, -Math.cos(ang) * 0.16);
    rayBeam.visible = false;
    group.add(rayBeam);
    tanjiroDawnRays.push(rayBeam);
  }

  // Gentle golden warmth healing rings during dawn resolution
  const tanjiroHealRings: THREE.Mesh[] = [];
  for (let i = 0; i < 2; i++) {
    const hr = new THREE.Mesh(
      new THREE.RingGeometry(0.85, 1.18, 48),
      makeAdditive(i === 0 ? '#fef08a' : '#4ade80', 0)
    );
    hr.rotation.x = -Math.PI / 2;
    hr.visible = false;
    group.add(hr);
    tanjiroHealRings.push(hr);
  }

  const flareTex = createRadialGlowTexture('rgba(254,240,138,0.96)', 'rgba(220,38,38,0.52)', 128);
  const tanjiroFlare = new THREE.Sprite(
    new THREE.SpriteMaterial({
      map: flareTex,
      transparent: true,
      opacity: 0,
      blending: THREE.AdditiveBlending,
      depthWrite: false,
    })
  );
  tanjiroFlare.visible = false;
  group.add(tanjiroFlare);

  const tanjiroScorchDecals: THREE.Mesh[] = [];
  const scorchTex = createRadialGlowTexture('rgba(251,191,36,0.9)', 'rgba(220,38,38,0.48)', 128);
  for (let i = 0; i < 4; i++) {
    const sc = new THREE.Mesh(
      new THREE.PlaneGeometry(4.6, 4.6),
      new THREE.MeshBasicMaterial({
        map: scorchTex,
        transparent: true,
        opacity: 0,
        blending: THREE.AdditiveBlending,
        depthWrite: false,
        polygonOffset: true,
        polygonOffsetFactor: -1,
      })
    );
    sc.rotation.x = -Math.PI / 2;
    sc.visible = false;
    group.add(sc);
    tanjiroScorchDecals.push(sc);
  }

  return {
    style: 'tanjiro_sun_halo_dragon',
    group,
    tanjiroWaterSpiral,
    tanjiroWaterOuterWave,
    tanjiroWaterPool,
    tanjiroWaterDroplets,
    tanjiroWaterSprites,
    tanjiroSteamTransition,
    tanjiroSunHaloGroup,
    tanjiroSunDragonGroup,
    tanjiroSunDragonHead,
    tanjiroFlameRibbon,
    tanjiroSlashRings,
    tanjiroEmberSprites,
    tanjiroPetalEmbers,
    tanjiroDawnRays,
    tanjiroDawnDome,
    tanjiroHealRings,
    tanjiroFlare,
    tanjiroScorchDecals,
    dispose: () => disposeGroup(group),
  };
}

// -----------------------------------------------------------------------------
// 4. MUZAN KIBUTSUJI — BLOOD MOON ECLIPSE, 9 SCYTHE SPINE-WHIPS & BLACK BLOOD
// -----------------------------------------------------------------------------
function buildMuzanBlackBloodRig(): Batch6PropRig {
  const group = new THREE.Group();

  // Phase 1: Suffocating Obsidian-Burgundy Blood Moon Eclipse Dome
  const muzanBloodDome = new THREE.Mesh(
    new THREE.SphereGeometry(165, 24, 16),
    new THREE.MeshBasicMaterial({
      color: '#18020a',
      side: THREE.BackSide,
      transparent: true,
      opacity: 0,
      depthWrite: false,
    })
  );
  muzanBloodDome.position.set(0, 18, 0);
  muzanBloodDome.visible = false;
  group.add(muzanBloodDome);

  // Giant Ominous Crimson Blood Moon hanging behind Muzan's silhouette
  const bloodMoonTex = createRadialGlowTexture('rgba(255,205,210,0.98)', 'rgba(159,18,57,0.72)', 128);
  const muzanBloodMoon = new THREE.Mesh(
    new THREE.CircleGeometry(14.5, 48),
    new THREE.MeshBasicMaterial({
      map: bloodMoonTex,
      color: '#be123c',
      transparent: true,
      opacity: 0,
      side: THREE.DoubleSide,
      depthWrite: false,
    })
  );
  muzanBloodMoon.visible = false;
  group.add(muzanBloodMoon);

  // Dark Ink-Crimson Blood Pool spreading outward from beneath Muzan's shoes
  const poolTex = createRadialGlowTexture('rgba(136,19,55,0.95)', 'rgba(24,2,12,0.82)', 128);
  const muzanBloodPool = new THREE.Mesh(
    new THREE.CircleGeometry(6.8, 48),
    new THREE.MeshBasicMaterial({
      map: poolTex,
      transparent: true,
      opacity: 0,
      depthWrite: false,
      polygonOffset: true,
      polygonOffsetFactor: -1,
    })
  );
  muzanBloodPool.rotation.x = -Math.PI / 2;
  muzanBloodPool.position.y = 0.04;
  muzanBloodPool.visible = false;
  group.add(muzanBloodPool);

  // 8 Pulsing Jagged Black-Crimson Vein Tendrils snaking across ground toward targets
  const muzanGroundVeins: THREE.Mesh[] = [];
  for (let i = 0; i < 8; i++) {
    const geo = createJaggedLightningGeometry(
      new THREE.Vector3(0, 0.08, 0),
      new THREE.Vector3(0, 0.08, 1),
      10,
      0.28,
      0.065,
      i * 4.1 + 1.3
    );
    const vein = new THREE.Mesh(geo, makeAdditive(i % 2 === 0 ? '#9f1239' : '#4c0519', 0));
    vein.visible = false;
    group.add(vein);
    muzanGroundVeins.push(vein);
  }

  // Rolling Crimson-Violet Miasma Blood-Mist shrouding ground
  const mistTex = createSoftSmokeTexture(128);
  const muzanMistSprites: THREE.Sprite[] = [];
  for (let i = 0; i < 12; i++) {
    const sp = new THREE.Sprite(
      new THREE.SpriteMaterial({
        map: mistTex,
        color: i % 3 === 0 ? '#450a0a' : i % 3 === 1 ? '#3b0764' : '#9f1239',
        transparent: true,
        opacity: 0,
        depthWrite: false,
      })
    );
    sp.visible = false;
    group.add(sp);
    muzanMistSprites.push(sp);
  }

  // 8 Eerie Floating Demonic Vertical Slit-Eyes staring out from the mist!
  const muzanDemonEyes: THREE.Group[] = [];
  const scleraMat = new THREE.MeshBasicMaterial({ color: '#fda4af', transparent: true, opacity: 0, side: THREE.DoubleSide, depthWrite: false });
  const irisMat = new THREE.MeshBasicMaterial({ color: '#e11d48', transparent: true, opacity: 0, side: THREE.DoubleSide, depthWrite: false });
  const pupilMat = new THREE.MeshBasicMaterial({ color: '#090005', transparent: true, opacity: 0, side: THREE.DoubleSide, depthWrite: false });
  for (let i = 0; i < 8; i++) {
    const eyeGroup = new THREE.Group();
    const sclera = new THREE.Mesh(new THREE.PlaneGeometry(1.15, 0.48), scleraMat.clone());
    const iris = new THREE.Mesh(new THREE.CircleGeometry(0.24, 16), irisMat.clone());
    iris.position.z = 0.01;
    const pupil = new THREE.Mesh(new THREE.PlaneGeometry(0.08, 0.42), pupilMat.clone());
    pupil.position.z = 0.02;
    eyeGroup.add(sclera, iris, pupil);
    eyeGroup.visible = false;
    group.add(eyeGroup);
    muzanDemonEyes.push(eyeGroup);
  }

  // 9 Articulated Bone-Barbed Biokinesis Spine-Whips (dark chitin core + crimson energy sheath + 3 bone scythe barbs + snapping blood-maw tip!)
  const muzanWhips: THREE.Group[] = [];
  const muzanWhipFlares: THREE.Sprite[] = [];
  const whipFlareTex = createRadialGlowTexture('rgba(253,164,175,0.95)', 'rgba(159,18,57,0.58)', 128);
  const barbMat = new THREE.MeshStandardMaterial({
    color: '#ffe4e6',
    emissive: '#be123c',
    emissiveIntensity: 0.75,
    roughness: 0.25,
    metalness: 0.35,
  });
  const spineCoreMat = new THREE.MeshStandardMaterial({
    color: '#1f030d',
    emissive: '#881337',
    emissiveIntensity: 0.9,
    roughness: 0.22,
    metalness: 0.7,
  });

  for (let i = 0; i < 9; i++) {
    const whipGroup = new THREE.Group();
    const pts: THREE.Vector3[] = [];
    for (let k = 0; k <= 12; k++) {
      const u = k / 12;
      const spread = (i - 4) * 0.34;
      pts.push(
        new THREE.Vector3(
          Math.sin(u * Math.PI * 1.65 + i) * 0.85 + spread * u * 1.65,
          1.2 + Math.sin(u * Math.PI) * (1.35 + (i % 3) * 0.42) - u * 0.35,
          u * 9.5
        )
      );
    }
    const curve = new THREE.CatmullRomCurve3(pts);

    // Inner obsidian bone-spine tube
    const spineCore = new THREE.Mesh(
      new THREE.TubeGeometry(curve, 32, i % 3 === 0 ? 0.11 : 0.075, 7, false),
      spineCoreMat
    );
    whipGroup.add(spineCore);

    // Outer translucent glowing crimson energy sheath
    const whipMat =
      i % 2 === 0
        ? createEnergyBeamMaterial('#fda4af', '#9f1239')
        : createEnergyBeamMaterial('#c084fc', '#450a0a');
    const sheath = new THREE.Mesh(
      new THREE.TubeGeometry(curve, 28, i % 3 === 0 ? 0.18 : 0.13, 8, false),
      whipMat
    );
    whipGroup.add(sheath);

    // 3 Curved Ivory-Crimson Bone Scythe Barbs along the whip length
    [0.32, 0.58, 0.82].forEach((u, bIdx) => {
      const bp = curve.getPoint(u);
      const bt = curve.getTangent(u);
      const side = (bIdx + i) % 2 === 0 ? 1 : -1;
      const barb = new THREE.Mesh(new THREE.ConeGeometry(0.085, 0.72, 5), barbMat);
      barb.position.copy(bp);
      barb.quaternion.setFromUnitVectors(_upAxis, bt);
      barb.rotateZ(side * 0.92);
      whipGroup.add(barb);
    });

    // Fanged Blood-Maw Tip at end of whip
    const tipP = curve.getPoint(1);
    const tipT = curve.getTangent(1);
    const maw = new THREE.Group();
    const upperJaw = new THREE.Mesh(new THREE.ConeGeometry(0.18, 0.68, 6), spineCoreMat);
    upperJaw.position.set(0, 0.12, 0.25);
    upperJaw.rotation.x = Math.PI / 2 - 0.32;
    const lowerJaw = new THREE.Mesh(new THREE.ConeGeometry(0.14, 0.58, 6), barbMat);
    lowerJaw.position.set(0, -0.1, 0.22);
    lowerJaw.rotation.x = Math.PI / 2 + 0.38;
    maw.add(upperJaw, lowerJaw);
    maw.position.copy(tipP);
    maw.quaternion.setFromUnitVectors(new THREE.Vector3(0, 0, 1), tipT);
    whipGroup.add(maw);

    whipGroup.visible = false;
    group.add(whipGroup);
    muzanWhips.push(whipGroup);
  }
  for (let i = 0; i < 4; i++) {
    const sp = new THREE.Sprite(
      new THREE.SpriteMaterial({
        map: whipFlareTex,
        transparent: true,
        opacity: 0,
        blending: THREE.AdditiveBlending,
        depthWrite: false,
      })
    );
    sp.visible = false;
    group.add(sp);
    muzanWhipFlares.push(sp);
  }

  // Jagged Deep-Ruby/Violet Biokinetic Blood-Arcs crackling around Muzan
  const muzanBloodArcs: THREE.Mesh[] = [];
  for (let i = 0; i < 6; i++) {
    const ang = (i / 6) * Math.PI * 2;
    const geo = createJaggedLightningGeometry(
      new THREE.Vector3(Math.cos(ang) * 0.45, 0.4, Math.sin(ang) * 0.45),
      new THREE.Vector3(Math.cos(ang + 0.8) * 3.8, 1.8 + (i % 2) * 1.1, Math.sin(ang + 0.8) * 3.8),
      9,
      0.42,
      0.048,
      i * 3.7 + 1.1
    );
    const arc = new THREE.Mesh(geo, makeAdditive(i % 2 === 0 ? '#e11d48' : '#7e22ce', 0));
    arc.visible = false;
    group.add(arc);
    muzanBloodArcs.push(arc);
  }

  // Boiling GLSL Black Blood Apocalypse Shock Dome
  const muzanShockDome = new THREE.Mesh(
    new THREE.IcosahedronGeometry(2.45, 2),
    createSolarPlasmaMaterial('#fda4af', '#be123c', '#2e0219')
  );
  muzanShockDome.visible = false;
  group.add(muzanShockDome);

  // 3 Razor-Sharp Counter-Tilted Crimson Blade Rings
  const muzanShockRings: THREE.Mesh[] = [];
  for (let i = 0; i < 3; i++) {
    const ring = new THREE.Mesh(
      new THREE.TorusGeometry(2.4 + i * 1.25, 0.1, 6, 42),
      makeAdditive(i === 0 ? '#fda4af' : i === 1 ? '#e11d48' : '#9333ea', 0)
    );
    ring.rotation.x = Math.PI / 2 + (i - 1) * 0.28;
    ring.rotation.y = i * 0.55;
    ring.visible = false;
    group.add(ring);
    muzanShockRings.push(ring);
  }

  // 16 Twisted Obsidian-Crimson Stalagmite Spires erupting in a gothic crown around victims
  const muzanBloodPillars: THREE.Mesh[] = [];
  const pillarMat = new THREE.MeshStandardMaterial({
    color: '#140209',
    emissive: '#be123c',
    emissiveIntensity: 1.5,
    roughness: 0.18,
    metalness: 0.72,
  });
  for (let i = 0; i < 16; i++) {
    const spike = new THREE.Mesh(new THREE.ConeGeometry(0.38 + (i % 2) * 0.14, 4.4 + (i % 4) * 1.25, 5), pillarMat);
    spike.visible = false;
    group.add(spike);
    muzanBloodPillars.push(spike);
  }

  // 48 Anti-Gravity Crimson Blood Rain Shard Fragments bursting upward
  const muzanBloodShards: THREE.Mesh[] = [];
  const shardMat = new THREE.MeshBasicMaterial({
    color: '#e11d48',
    transparent: true,
    opacity: 0,
    blending: THREE.AdditiveBlending,
    depthWrite: false,
  });
  for (let i = 0; i < 48; i++) {
    const shard = new THREE.Mesh(new THREE.OctahedronGeometry(0.08 + (i % 3) * 0.055, 0), shardMat);
    shard.userData = {
      ang: (i / 48) * Math.PI * 2 + (i % 5) * 0.3,
      rad: 1.5 + (i % 7) * 1.35,
      speed: 2.2 + (i % 4) * 1.1,
    };
    shard.visible = false;
    group.add(shard);
    muzanBloodShards.push(shard);
  }

  // 44 Inward-Spiraling Ruby Cellular Regeneration Motes (Phase 4)
  const cellCount = 44;
  const cellGeo = new THREE.BufferGeometry();
  const cellPos = new Float32Array(cellCount * 3);
  const cellInit = new Float32Array(cellCount * 3);
  for (let i = 0; i < cellCount; i++) {
    const ang = (i / cellCount) * Math.PI * 2;
    const rad = 2.8 + Math.random() * 6.0;
    const y = 0.4 + Math.random() * 3.8;
    cellPos[i * 3] = Math.cos(ang) * rad;
    cellPos[i * 3 + 1] = y;
    cellPos[i * 3 + 2] = Math.sin(ang) * rad;
    cellInit[i * 3] = cellPos[i * 3];
    cellInit[i * 3 + 1] = y;
    cellInit[i * 3 + 2] = cellPos[i * 3 + 2];
  }
  cellGeo.setAttribute('position', new THREE.BufferAttribute(cellPos, 3));
  cellGeo.userData = { initial: cellInit };
  const muzanCellMotes = new THREE.Points(
    cellGeo,
    new THREE.PointsMaterial({
      color: '#fb7185',
      size: 0.22,
      transparent: true,
      opacity: 0,
      blending: THREE.AdditiveBlending,
      depthWrite: false,
    })
  );
  muzanCellMotes.visible = false;
  group.add(muzanCellMotes);

  // 4 Helical Crimson Bio-Lattice Regeneration Rings tightening around Muzan's body
  const muzanRegenThreads: THREE.Mesh[] = [];
  for (let i = 0; i < 4; i++) {
    const tr = new THREE.Mesh(
      new THREE.TorusGeometry(0.95 + i * 0.22, 0.045, 8, 36),
      makeAdditive(i % 2 === 0 ? '#fda4af' : '#9f1239', 0)
    );
    tr.rotation.x = Math.PI / 2 + (i - 1.5) * 0.22;
    tr.visible = false;
    group.add(tr);
    muzanRegenThreads.push(tr);
  }

  const regenTex = createRadialGlowTexture('rgba(254,205,211,0.95)', 'rgba(168,85,247,0.52)', 128);
  const muzanRegenFlare = new THREE.Sprite(
    new THREE.SpriteMaterial({
      map: regenTex,
      transparent: true,
      opacity: 0,
      blending: THREE.AdditiveBlending,
      depthWrite: false,
    })
  );
  muzanRegenFlare.visible = false;
  group.add(muzanRegenFlare);

  const muzanScorchDecals: THREE.Mesh[] = [];
  const scorchTex = createRadialGlowTexture('rgba(244,63,94,0.88)', 'rgba(59,7,100,0.48)', 128);
  for (let i = 0; i < 4; i++) {
    const sc = new THREE.Mesh(
      new THREE.PlaneGeometry(4.8, 4.8),
      new THREE.MeshBasicMaterial({
        map: scorchTex,
        transparent: true,
        opacity: 0,
        blending: THREE.AdditiveBlending,
        depthWrite: false,
        polygonOffset: true,
        polygonOffsetFactor: -1,
      })
    );
    sc.rotation.x = -Math.PI / 2;
    sc.visible = false;
    group.add(sc);
    muzanScorchDecals.push(sc);
  }

  return {
    style: 'muzan_black_blood',
    group,
    muzanBloodDome,
    muzanBloodMoon,
    muzanBloodPool,
    muzanGroundVeins,
    muzanMistSprites,
    muzanDemonEyes,
    muzanWhips,
    muzanWhipFlares,
    muzanBloodArcs,
    muzanShockDome,
    muzanShockRings,
    muzanBloodPillars,
    muzanBloodShards,
    muzanCellMotes,
    muzanRegenThreads,
    muzanRegenFlare,
    muzanScorchDecals,
    dispose: () => disposeGroup(group),
  };
}

function createCielMagicCircleTexture(size = 512, primary = '#fde047', secondary = '#38bdf8'): THREE.CanvasTexture {
  const canvas = document.createElement('canvas');
  canvas.width = size;
  canvas.height = size;
  const ctx = canvas.getContext('2d');
  if (ctx) {
    const cx = size / 2;
    const cy = size / 2;
    const r = size * 0.46;
    ctx.clearRect(0, 0, size, size);

    // Subtle radial halo glow
    const grad = ctx.createRadialGradient(cx, cy, r * 0.15, cx, cy, r * 1.05);
    grad.addColorStop(0, 'rgba(56, 189, 248, 0.22)');
    grad.addColorStop(0.55, 'rgba(253, 224, 71, 0.14)');
    grad.addColorStop(1, 'rgba(0, 0, 0, 0)');
    ctx.fillStyle = grad;
    ctx.fillRect(0, 0, size, size);

    // Concentric rings
    ctx.strokeStyle = primary;
    ctx.lineWidth = 4;
    ctx.beginPath();
    ctx.arc(cx, cy, r, 0, Math.PI * 2);
    ctx.stroke();

    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.arc(cx, cy, r * 0.89, 0, Math.PI * 2);
    ctx.stroke();

    ctx.strokeStyle = secondary;
    ctx.lineWidth = 3;
    ctx.beginPath();
    ctx.arc(cx, cy, r * 0.72, 0, Math.PI * 2);
    ctx.stroke();

    ctx.strokeStyle = primary;
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.arc(cx, cy, r * 0.46, 0, Math.PI * 2);
    ctx.stroke();

    // 72 precision astrolabe graduation ticks
    for (let i = 0; i < 72; i++) {
      const a = (i / 72) * Math.PI * 2;
      const major = i % 6 === 0;
      const r0 = r * (major ? 0.81 : 0.855);
      const r1 = r * 0.9;
      ctx.strokeStyle = major ? '#fef9c3' : secondary;
      ctx.lineWidth = major ? 3 : 1.5;
      ctx.beginPath();
      ctx.moveTo(cx + Math.cos(a) * r0, cy + Math.sin(a) * r0);
      ctx.lineTo(cx + Math.cos(a) * r1, cy + Math.sin(a) * r1);
      ctx.stroke();
    }

    // Two interlocking equilateral triangles (Ciel Hexagram)
    for (let t = 0; t < 2; t++) {
      const offset = t * (Math.PI / 3);
      ctx.strokeStyle = t === 0 ? primary : secondary;
      ctx.lineWidth = 3.2;
      ctx.beginPath();
      for (let v = 0; v <= 3; v++) {
        const a = offset + (v / 3) * Math.PI * 2;
        const x = cx + Math.cos(a) * r * 0.72;
        const y = cy + Math.sin(a) * r * 0.72;
        if (v === 0) ctx.moveTo(x, y);
        else ctx.lineTo(x, y);
      }
      ctx.stroke();
    }

    // 12 outer rune diamonds
    for (let i = 0; i < 12; i++) {
      const a = (i / 12) * Math.PI * 2;
      const dx = cx + Math.cos(a) * r * 0.945;
      const dy = cy + Math.sin(a) * r * 0.945;
      ctx.save();
      ctx.translate(dx, dy);
      ctx.rotate(a);
      ctx.fillStyle = i % 2 === 0 ? '#fef08a' : '#7dd3fc';
      ctx.beginPath();
      ctx.moveTo(6, 0);
      ctx.lineTo(0, 4);
      ctx.lineTo(-6, 0);
      ctx.lineTo(0, -4);
      ctx.closePath();
      ctx.fill();
      ctx.restore();
    }

    // Inner Ciel star eye
    ctx.fillStyle = '#ffffff';
    ctx.beginPath();
    for (let i = 0; i < 8; i++) {
      const a = (i / 8) * Math.PI * 2;
      const rad = i % 2 === 0 ? r * 0.22 : r * 0.06;
      const x = cx + Math.cos(a) * rad;
      const y = cy + Math.sin(a) * rad;
      if (i === 0) ctx.moveTo(x, y);
      else ctx.lineTo(x, y);
    }
    ctx.closePath();
    ctx.fill();
  }
  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.needsUpdate = true;
  return tex;
}

function buildRimuruAzathothRig(): Batch6PropRig {
  const group = new THREE.Group();
  const glowAzure = createRadialGlowTexture('#7dd3fc', '#0ea5e9', 256);
  const glowGold = createRadialGlowTexture('#fef08a', '#f59e0b', 256);
  const glowVoid = createRadialGlowTexture('#e0e7ff', '#7c3aed', 256);
  const smokeTex = createSoftSmokeTexture(128);
  const cielCircleTex = createCielMagicCircleTexture(512, '#fde047', '#38bdf8');
  const cielCircleVioletTex = createCielMagicCircleTexture(512, '#c084fc', '#67e8f9');

  // Volumetric Deep-Sapphire Storm Sky Dome so Megiddo crystals, Ciel gold rings, and Azathoth supernova gleam vividly
  const rimuruSkyDome = new THREE.Mesh(
    new THREE.SphereGeometry(56, 32, 24),
    createVolumetricCloudDomeMaterial('#020617', '#0c4a6e', '#38bdf8')
  );
  rimuruSkyDome.visible = false;
  group.add(rimuruSkyDome);

  // Liquid iridescent azure slime-mirror ground pool
  const rimuruSlimePool = new THREE.Mesh(
    new THREE.CircleGeometry(14.5, 48),
    new THREE.MeshPhysicalMaterial({
      color: '#0284c7',
      emissive: '#0c4a6e',
      emissiveIntensity: 0.75,
      roughness: 0.08,
      metalness: 0.35,
      clearcoat: 1.0,
      clearcoatRoughness: 0.04,
      transparent: true,
      opacity: 0,
      depthWrite: false,
      polygonOffset: true,
      polygonOffsetFactor: -1,
      polygonOffsetUnits: -1,
    })
  );
  rimuruSlimePool.rotation.x = -Math.PI / 2;
  rimuruSlimePool.position.y = 0.06;
  rimuruSlimePool.visible = false;
  group.add(rimuruSlimePool);

  // Phase 1: 24 Floating Glossy Crystal Water Lenses (Megiddo) + 24 Refracted Laser Beams + Lens Flares
  const rimuruWaterLenses: THREE.Mesh[] = [];
  const rimuruMegiddoBeams: THREE.Mesh[] = [];
  const rimuruLensFlares: THREE.Sprite[] = [];
  const lensGeo = new THREE.SphereGeometry(0.46, 20, 16);
  lensGeo.scale(1.0, 0.42, 1.0); // crisp convex optical water lens
  const lensMat = new THREE.MeshPhysicalMaterial({
    color: '#bae6fd',
    emissive: '#38bdf8',
    emissiveIntensity: 0.9,
    roughness: 0.04,
    metalness: 0.12,
    clearcoat: 1.0,
    clearcoatRoughness: 0.02,
    ior: 1.36,
    transparent: true,
    opacity: 0.86,
  });
  const beamGeo = new THREE.CylinderGeometry(0.05, 0.13, 1.0, 10, 1, true);
  beamGeo.translate(0, 0.5, 0);

  for (let i = 0; i < 24; i++) {
    const lens = new THREE.Mesh(lensGeo, lensMat.clone());
    lens.visible = false;
    group.add(lens);
    rimuruWaterLenses.push(lens);

    const beam = new THREE.Mesh(
      beamGeo,
      makeAdditive(i % 3 === 0 ? '#ffffff' : i % 3 === 1 ? '#7dd3fc' : '#38bdf8', 0)
    );
    beam.visible = false;
    group.add(beam);
    rimuruMegiddoBeams.push(beam);

    const lf = new THREE.Sprite(
      new THREE.SpriteMaterial({
        map: i % 4 === 0 ? glowGold : glowAzure,
        color: '#ffffff',
        transparent: true,
        opacity: 0,
        blending: THREE.AdditiveBlending,
        depthWrite: false,
      })
    );
    lf.visible = false;
    group.add(lf);
    rimuruLensFlares.push(lf);
  }

  // Ground evaporation steam sprites from Megiddo lasers
  const rimuruSteamSprites: THREE.Sprite[] = [];
  for (let i = 0; i < 16; i++) {
    const sp = new THREE.Sprite(
      new THREE.SpriteMaterial({
        map: smokeTex,
        color: i % 2 === 0 ? '#bae6fd' : '#e0f2fe',
        transparent: true,
        opacity: 0,
        depthWrite: false,
      })
    );
    sp.visible = false;
    group.add(sp);
    rimuruSteamSprites.push(sp);
  }

  // Phase 2: 5 Interlocking Golden-Cyan Ciel Sacred Geometry Astrolabe Rings
  const rimuruCielRings: THREE.Mesh[] = [];
  const ringRadii = [2.9, 3.8, 4.9, 2.2, 6.0];
  for (let i = 0; i < 5; i++) {
    const disc = new THREE.Mesh(
      new THREE.PlaneGeometry(ringRadii[i] * 2, ringRadii[i] * 2),
      new THREE.MeshBasicMaterial({
        map: i % 2 === 0 ? cielCircleTex : cielCircleVioletTex,
        transparent: true,
        opacity: 0,
        blending: THREE.AdditiveBlending,
        side: THREE.DoubleSide,
        depthWrite: false,
      })
    );
    disc.visible = false;
    group.add(disc);
    rimuruCielRings.push(disc);
  }

  // Articulated True Dragon / Demon Lord Wings (Left & Right, 6 beveled crystalline feathers per side!)
  const makeWing = (side: -1 | 1): THREE.Group => {
    const wing = new THREE.Group();
    const spineMat = new THREE.MeshStandardMaterial({
      color: '#0f172a',
      emissive: '#38bdf8',
      emissiveIntensity: 0.75,
      roughness: 0.2,
      metalness: 0.85,
    });
    const featherGeo = new THREE.ConeGeometry(0.18, 2.2, 4);
    featherGeo.scale(1.8, 1.0, 0.24);
    featherGeo.translate(0, 1.1, 0);

    for (let f = 0; f < 6; f++) {
      const fMat = new THREE.MeshPhysicalMaterial({
        color: f < 2 ? '#e0f2fe' : f < 4 ? '#38bdf8' : '#818cf8',
        emissive: f < 2 ? '#38bdf8' : '#4f46e5',
        emissiveIntensity: 1.05 - f * 0.1,
        roughness: 0.12,
        metalness: 0.55,
        clearcoat: 1.0,
        transparent: true,
        opacity: 0.9,
      });
      const feather = new THREE.Mesh(featherGeo, fMat);
      feather.scale.set(1.0 + f * 0.08, 1.35 - f * 0.14, 1.0);
      feather.rotation.z = side * -(0.35 + f * 0.22);
      feather.position.set(side * (0.28 + f * 0.16), 0.35 - f * 0.14, -0.08 * f);
      wing.add(feather);
    }
    const spar = new THREE.Mesh(new THREE.CylinderGeometry(0.05, 0.09, 2.4, 8), spineMat);
    spar.rotation.z = side * -1.08;
    spar.position.set(side * 1.1, 0.42, 0.04);
    wing.add(spar);
    wing.visible = false;
    return wing;
  };
  const rimuruWingLeft = makeWing(-1);
  const rimuruWingRight = makeWing(1);
  group.add(rimuruWingLeft);
  group.add(rimuruWingRight);

  // Phase 3: Gluttonous King Beelzebuth Singularity Group
  const rimuruBeelzebuthGroup = new THREE.Group();
  const rimuruBeelzebuthCore = new THREE.Mesh(
    new THREE.SphereGeometry(1.55, 32, 24),
    createShadowVoidMaterial()
  );
  rimuruBeelzebuthGroup.add(rimuruBeelzebuthCore);

  const rimuruAccretionDisk = new THREE.Mesh(
    new THREE.TorusGeometry(2.65, 0.32, 16, 64),
    createSolarPlasmaMaterial('#38bdf8', '#a855f7', '#020617')
  );
  rimuruAccretionDisk.rotation.x = Math.PI * 0.42;
  rimuruBeelzebuthGroup.add(rimuruAccretionDisk);

  const rimuruVortexFunnel = new THREE.Mesh(
    new THREE.CylinderGeometry(4.2, 0.85, 7.2, 32, 1, true),
    createVortexFunnelMaterial({
      colorLow: '#312e81',
      colorHigh: '#38bdf8',
      accentColor: '#e0e7ff',
    })
  );
  rimuruVortexFunnel.rotation.x = Math.PI * 0.5;
  rimuruBeelzebuthGroup.add(rimuruVortexFunnel);

  // 8 Curving Dark-Cyan Devour Tendrils reaching out toward enemies
  const rimuruDevourTendrils: THREE.Mesh[] = [];
  for (let i = 0; i < 8; i++) {
    const a = (i / 8) * Math.PI * 2;
    const curve = new THREE.CatmullRomCurve3([
      new THREE.Vector3(0, 0, 0),
      new THREE.Vector3(Math.cos(a) * 2.2, Math.sin(a) * 1.4, 1.4),
      new THREE.Vector3(Math.cos(a + 0.5) * 4.2, Math.sin(a + 0.3) * 1.6, 2.2),
      new THREE.Vector3(Math.cos(a + 0.9) * 5.8, -0.6, 1.2),
    ]);
    const mesh = new THREE.Mesh(
      new THREE.TubeGeometry(curve, 22, 0.14, 8, false),
      makeAdditive(i % 2 === 0 ? '#a855f7' : '#38bdf8', 0.82)
    );
    rimuruBeelzebuthGroup.add(mesh);
    rimuruDevourTendrils.push(mesh);
  }
  rimuruBeelzebuthGroup.visible = false;
  group.add(rimuruBeelzebuthGroup);

  // 42 Inward-Spiraling Mana Devour Motes
  const moteCount = 42;
  const motePositions = new Float32Array(moteCount * 3);
  const moteSeeds = new Float32Array(moteCount * 3);
  for (let i = 0; i < moteCount; i++) {
    const ang = Math.random() * Math.PI * 2;
    const rad = 3.5 + Math.random() * 9.5;
    const y = (Math.random() - 0.3) * 6.0;
    motePositions[i * 3] = Math.cos(ang) * rad;
    motePositions[i * 3 + 1] = y;
    motePositions[i * 3 + 2] = Math.sin(ang) * rad;
    moteSeeds[i * 3] = ang;
    moteSeeds[i * 3 + 1] = rad;
    moteSeeds[i * 3 + 2] = y;
  }
  const moteGeo = new THREE.BufferGeometry();
  moteGeo.setAttribute('position', new THREE.BufferAttribute(motePositions, 3));
  moteGeo.userData.seeds = moteSeeds;
  const rimuruDevourMotes = new THREE.Points(
    moteGeo,
    new THREE.PointsMaterial({
      color: '#7dd3fc',
      size: 0.34,
      map: glowAzure,
      transparent: true,
      opacity: 0,
      blending: THREE.AdditiveBlending,
      depthWrite: false,
    })
  );
  rimuruDevourMotes.visible = false;
  group.add(rimuruDevourMotes);

  // Phase 4: Void God Azathoth — Turn Zero Imaginary Collapse Supernova
  const rimuruNihilityDome = new THREE.Mesh(
    new THREE.SphereGeometry(2.8, 32, 24),
    createSolarPlasmaMaterial('#ffffff', '#38bdf8', '#4c1d95')
  );
  rimuruNihilityDome.visible = false;
  group.add(rimuruNihilityDome);

  const rimuruShockRings: THREE.Mesh[] = [];
  for (let i = 0; i < 3; i++) {
    const sr = new THREE.Mesh(
      new THREE.TorusGeometry(2.0 + i * 0.45, 0.22, 12, 56),
      createShockwaveRingMaterial(i === 0 ? '#ffffff' : i === 1 ? '#38bdf8' : '#c084fc', '#1e1b4b')
    );
    sr.rotation.x = Math.PI * 0.5 + (i - 1) * 0.34;
    sr.rotation.y = (i - 1) * 0.28;
    sr.visible = false;
    group.add(sr);
    rimuruShockRings.push(sr);
  }

  // 10 Jagged Veldora Black Lightning Arcs (Royal Violet outer / Pure White core)
  const rimuruBlackLightning: THREE.Mesh[] = [];
  for (let i = 0; i < 10; i++) {
    const a = (i / 10) * Math.PI * 2;
    const pStart = new THREE.Vector3(Math.cos(a) * 1.4, 2.4, Math.sin(a) * 1.4);
    const pEnd = new THREE.Vector3(Math.cos(a + 0.35) * 13.5, 0.2 + (i % 3) * 1.6, Math.sin(a + 0.35) * 13.5);
    const bolt = new THREE.Mesh(
      createJaggedLightningGeometry(pStart, pEnd, 14, 1.35, i % 2 === 0 ? 0.14 : 0.08, i * 1.9 + 0.7),
      makeAdditive(i % 2 === 0 ? '#c084fc' : '#ffffff', 0)
    );
    bolt.visible = false;
    group.add(bolt);
    rimuruBlackLightning.push(bolt);
  }

  // 28 Turn-Zero Octahedral Nihility Crystals blasting outward
  const rimuruNihilityShards: THREE.Mesh[] = [];
  const shardGeo = new THREE.OctahedronGeometry(0.32, 0);
  shardGeo.scale(0.65, 1.85, 0.65);
  for (let i = 0; i < 28; i++) {
    const sh = new THREE.Mesh(
      shardGeo,
      new THREE.MeshPhysicalMaterial({
        color: i % 3 === 0 ? '#fef08a' : i % 3 === 1 ? '#7dd3fc' : '#a855f7',
        emissive: i % 3 === 0 ? '#f59e0b' : i % 3 === 1 ? '#0ea5e9' : '#7e22ce',
        emissiveIntensity: 1.4,
        roughness: 0.06,
        metalness: 0.4,
        clearcoat: 1.0,
        transparent: true,
        opacity: 0.92,
      })
    );
    const a = (i / 28) * Math.PI * 2 + (i % 5) * 0.25;
    sh.userData.dir = new THREE.Vector3(Math.cos(a), 0.18 + (i % 4) * 0.22, Math.sin(a)).normalize();
    sh.userData.speed = 6.5 + (i % 7) * 1.45;
    sh.visible = false;
    group.add(sh);
    rimuruNihilityShards.push(sh);
  }

  const rimuruCollapseFlare = new THREE.Sprite(
    new THREE.SpriteMaterial({
      map: glowVoid,
      color: '#ffffff',
      transparent: true,
      opacity: 0,
      blending: THREE.AdditiveBlending,
      depthWrite: false,
    })
  );
  rimuruCollapseFlare.visible = false;
  group.add(rimuruCollapseFlare);

  // Phase 5: Adorable Hyper-Glossy Translucent 3D Companion Slime Rimuru!
  const rimuruSlimeCompanion = new THREE.Group();
  const slimeOuterGeo = new THREE.SphereGeometry(0.46, 28, 22);
  slimeOuterGeo.scale(1.18, 0.78, 1.12);
  const slimeBody = new THREE.Mesh(
    slimeOuterGeo,
    new THREE.MeshPhysicalMaterial({
      color: '#38bdf8',
      emissive: '#0284c7',
      emissiveIntensity: 0.55,
      roughness: 0.04,
      metalness: 0.05,
      clearcoat: 1.0,
      clearcoatRoughness: 0.02,
      ior: 1.42,
      transparent: true,
      opacity: 0.84,
    })
  );
  slimeBody.position.y = 0.34;
  rimuruSlimeCompanion.add(slimeBody);

  const slimeCore = new THREE.Mesh(
    new THREE.SphereGeometry(0.24, 16, 12),
    new THREE.MeshBasicMaterial({
      color: '#e0f2fe',
      transparent: true,
      opacity: 0.72,
      blending: THREE.AdditiveBlending,
      depthWrite: false,
    })
  );
  slimeCore.position.y = 0.32;
  rimuruSlimeCompanion.add(slimeCore);

  // Cute Rimuru Slime curved eyes
  const eyeGeo = new THREE.BoxGeometry(0.11, 0.028, 0.03);
  const eyeMat = new THREE.MeshBasicMaterial({ color: '#082f49' });
  const lEye = new THREE.Mesh(eyeGeo, eyeMat);
  lEye.position.set(-0.14, 0.39, 0.45);
  lEye.rotation.z = 0.14;
  const rEye = new THREE.Mesh(eyeGeo, eyeMat);
  rEye.position.set(0.14, 0.39, 0.45);
  rEye.rotation.z = -0.14;
  rimuruSlimeCompanion.add(lEye, rEye);
  rimuruSlimeCompanion.visible = false;
  group.add(rimuruSlimeCompanion);

  // 3 Gentle Rising Sky-Blue & Gold Healing Mana Rings (+40 HP)
  const rimuruHealRings: THREE.Mesh[] = [];
  for (let i = 0; i < 3; i++) {
    const hr = new THREE.Mesh(
      new THREE.RingGeometry(1.15, 1.38, 48),
      makeAdditive(i === 1 ? '#fde047' : '#7dd3fc', 0)
    );
    hr.rotation.x = -Math.PI / 2;
    hr.visible = false;
    group.add(hr);
    rimuruHealRings.push(hr);
  }

  // Ground scorch/frost crystal decals under hit enemies
  const rimuruScorchDecals: THREE.Mesh[] = [];
  for (let i = 0; i < 4; i++) {
    const sc = new THREE.Mesh(
      new THREE.CircleGeometry(2.4, 32),
      new THREE.MeshBasicMaterial({
        map: glowAzure,
        color: '#a855f7',
        transparent: true,
        opacity: 0,
        blending: THREE.AdditiveBlending,
        depthWrite: false,
        polygonOffset: true,
        polygonOffsetFactor: -1,
        polygonOffsetUnits: -1,
      })
    );
    sc.rotation.x = -Math.PI / 2;
    sc.position.y = 0.08;
    sc.visible = false;
    group.add(sc);
    rimuruScorchDecals.push(sc);
  }

  // Upgrade: 6 Floating Golden Hexagonal Ciel Rune Pillars orbiting Rimuru in Phase 2
  const rimuruCielPillars: THREE.Mesh[] = [];
  const pillarGeo = new THREE.CylinderGeometry(0.14, 0.22, 3.6, 6);
  const pillarMat = new THREE.MeshPhysicalMaterial({
    color: '#fef08a',
    emissive: '#38bdf8',
    emissiveIntensity: 1.15,
    roughness: 0.12,
    metalness: 0.72,
    clearcoat: 1.0,
    transparent: true,
    opacity: 0,
  });
  for (let i = 0; i < 6; i++) {
    const p = new THREE.Mesh(pillarGeo, pillarMat.clone());
    p.visible = false;
    group.add(p);
    rimuruCielPillars.push(p);
  }

  // Upgrade: Double-Helix Chromatic Aura Ribbons rising around Rimuru
  const rimuruHelixRibbons: THREE.Mesh[] = [];
  for (let r = 0; r < 2; r++) {
    const pts: THREE.Vector3[] = [];
    for (let s = 0; s <= 28; s++) {
      const f = s / 28;
      const ang = f * Math.PI * 5 + r * Math.PI;
      const rad = 1.65 + Math.sin(f * Math.PI) * 0.85;
      pts.push(new THREE.Vector3(Math.cos(ang) * rad, 0.2 + f * 4.8, Math.sin(ang) * rad));
    }
    const curve = new THREE.CatmullRomCurve3(pts);
    const rib = new THREE.Mesh(
      new THREE.TubeGeometry(curve, 32, 0.065, 6, false),
      makeAdditive(r === 0 ? '#7dd3fc' : '#fde047', 0)
    );
    rib.visible = false;
    group.add(rib);
    rimuruHelixRibbons.push(rib);
  }

  // Upgrade: Expanding Galactic Nebula Shock Disc during Azathoth Turn-Zero Collapse
  const rimuruNebulaDisc = new THREE.Mesh(
    new THREE.RingGeometry(1.2, 6.2, 64),
    createVortexFunnelMaterial({
      colorLow: '#312e81',
      colorHigh: '#38bdf8',
      accentColor: '#fde047',
    })
  );
  rimuruNebulaDisc.rotation.x = -Math.PI / 2;
  rimuruNebulaDisc.visible = false;
  group.add(rimuruNebulaDisc);

  // Azathoth Void Fracture Ground Crater Decal + Beelzebuth Gravitational Lensing Halo
  const rimuruCraterDecal = new THREE.Mesh(
    new THREE.PlaneGeometry(18, 18),
    new THREE.MeshBasicMaterial({
      map: createGroundCraterDecalTexture('#38bdf8', '#c084fc', 512),
      transparent: true,
      opacity: 0,
      depthWrite: false,
      polygonOffset: true,
      polygonOffsetFactor: -1,
      polygonOffsetUnits: -1,
    })
  );
  rimuruCraterDecal.rotation.x = -Math.PI / 2;
  rimuruCraterDecal.visible = false;
  group.add(rimuruCraterDecal);

  const rimuruBeelzebuthHalo = new THREE.Sprite(
    new THREE.SpriteMaterial({
      map: glowVoid,
      color: '#a855f7',
      transparent: true,
      opacity: 0,
      blending: THREE.AdditiveBlending,
      depthWrite: false,
    })
  );
  rimuruBeelzebuthHalo.visible = false;
  group.add(rimuruBeelzebuthHalo);

  return {
    style: 'rimuru_void_azathoth',
    group,
    rimuruSkyDome,
    rimuruSlimePool,
    rimuruWaterLenses,
    rimuruMegiddoBeams,
    rimuruLensFlares,
    rimuruSteamSprites,
    rimuruCielRings,
    rimuruWingLeft,
    rimuruWingRight,
    rimuruBeelzebuthGroup,
    rimuruBeelzebuthCore,
    rimuruAccretionDisk,
    rimuruVortexFunnel,
    rimuruDevourTendrils,
    rimuruDevourMotes,
    rimuruNihilityDome,
    rimuruShockRings,
    rimuruBlackLightning,
    rimuruNihilityShards,
    rimuruCollapseFlare,
    rimuruSlimeCompanion,
    rimuruHealRings,
    rimuruScorchDecals,
    rimuruCielPillars,
    rimuruHelixRibbons,
    rimuruNebulaDisc,
    rimuruCraterDecal,
    rimuruBeelzebuthHalo,
    dispose: () => disposeGroup(group),
  };
}

function createSystemPanelTexture(header: string, title: string, detail: string, accentHex = '#38bdf8'): THREE.CanvasTexture {
  const w = 512;
  const h = 256;
  const canvas = document.createElement('canvas');
  canvas.width = w;
  canvas.height = h;
  const ctx = canvas.getContext('2d')!;

  ctx.clearRect(0, 0, w, h);

  // Translucent dark-cyan holographic window backdrop
  const bg = ctx.createLinearGradient(0, 0, 0, h);
  bg.addColorStop(0, 'rgba(6, 20, 48, 0.92)');
  bg.addColorStop(1, 'rgba(12, 8, 36, 0.88)');
  ctx.fillStyle = bg;
  ctx.fillRect(10, 10, w - 20, h - 20);

  // Double glowing holographic border
  ctx.strokeStyle = accentHex;
  ctx.lineWidth = 4;
  ctx.strokeRect(10, 10, w - 20, h - 20);
  ctx.strokeStyle = 'rgba(186, 230, 253, 0.55)';
  ctx.lineWidth = 1.5;
  ctx.strokeRect(20, 20, w - 40, h - 40);

  // Scanlines
  ctx.fillStyle = 'rgba(56, 189, 248, 0.08)';
  for (let y = 24; y < h - 24; y += 8) {
    ctx.fillRect(22, y, w - 44, 2);
  }

  // Header bar
  ctx.fillStyle = 'rgba(56, 189, 248, 0.22)';
  ctx.fillRect(20, 20, w - 40, 44);
  ctx.font = '700 22px monospace';
  ctx.fillStyle = '#e0f2fe';
  ctx.textAlign = 'center';
  ctx.fillText(header, w / 2, 50);

  // Main callout
  ctx.font = '900 44px sans-serif';
  ctx.fillStyle = '#ffffff';
  ctx.shadowColor = accentHex;
  ctx.shadowBlur = 18;
  ctx.fillText(title, w / 2, 134);
  ctx.shadowBlur = 0;

  // Detail line
  ctx.font = '700 22px monospace';
  ctx.fillStyle = accentHex;
  ctx.fillText(detail, w / 2, 196);

  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  return tex;
}

function buildJinwooShadowMonarchRig(): Batch6PropRig {
  const group = new THREE.Group();
  const glowViolet = createRadialGlowTexture('#7c3aed', '#1e1b4b', 256);
  const glowBlue = createRadialGlowTexture('#38bdf8', '#0c4a6e', 256);
  const smokeTex = createSoftSmokeTexture(128);

  // Volumetric Abyssal Shadow Monarch Storm Dome
  const jinwooSkyDome = new THREE.Mesh(
    new THREE.SphereGeometry(48, 32, 24),
    createVolumetricCloudDomeMaterial('#02010a', '#1e1b4b', '#7c3aed')
  );
  jinwooSkyDome.visible = false;
  group.add(jinwooSkyDome);

  // Rippling Liquid Shadow Sea beneath player & legion
  const jinwooShadowSea = new THREE.Mesh(
    new THREE.CircleGeometry(18.5, 48),
    createVortexFunnelMaterial({
      colorLow: '#050212',
      colorHigh: '#5b21b6',
      accentColor: '#38bdf8',
      additive: false,
    })
  );
  jinwooShadowSea.rotation.x = -Math.PI / 2;
  jinwooShadowSea.position.y = 0.03;
  jinwooShadowSea.visible = false;
  group.add(jinwooShadowSea);

  // 3 Procedural Ice-Blue Solo Leveling System Windows
  const panelSpecs = [
    { header: '[ SYSTEM NOTIFICATION ]', title: 'SHADOW EXTRACTION', detail: 'TARGET: ELITE SQUAD  •  RANK S', color: '#38bdf8' },
    { header: '[ MONARCH AUTHORITY ]', title: 'ARISE', detail: 'COMMAND: RISE FROM THE SHADOWS', color: '#c084fc' },
    { header: '[ SHADOW LEGION ACTIVE ]', title: '7 / 7 SUMMONED', detail: 'IGRIS • BERU • IRON • TUSK • +3', color: '#38bdf8' },
  ];
  const jinwooSystemPanels: THREE.Mesh[] = panelSpecs.map(spec => {
    const tex = createSystemPanelTexture(spec.header, spec.title, spec.detail, spec.color);
    const panel = new THREE.Mesh(
      new THREE.PlaneGeometry(3.4, 1.7),
      new THREE.MeshBasicMaterial({
        map: tex,
        transparent: true,
        opacity: 0,
        side: THREE.DoubleSide,
        depthWrite: false,
        blending: THREE.AdditiveBlending,
      })
    );
    panel.visible = false;
    group.add(panel);
    return panel;
  });

  // 7 Distinct Sculpted Shadow Soldiers (Igris, Beru, Iron, Tusk, + 3 Shadow Knights)
  const jinwooSoldiers = buildShadowArmySquad();
  for (const s of jinwooSoldiers) {
    s.group.visible = false;
    group.add(s.group);
  }

  // Ruler's Authority Telekinetic Concentric Rings
  const jinwooRulerRings: THREE.Mesh[] = [];
  for (let i = 0; i < 4; i++) {
    const rr = new THREE.Mesh(
      new THREE.RingGeometry(1.4 + i * 0.55, 1.56 + i * 0.55, 48),
      makeAdditive(i % 2 === 0 ? '#38bdf8' : '#a855f7', 0)
    );
    rr.rotation.x = -Math.PI / 2;
    rr.position.y = 0.25 + i * 0.4;
    rr.visible = false;
    group.add(rr);
    jinwooRulerRings.push(rr);
  }

  // Monarch's Domain Detonation Dome
  const jinwooDomainDome = new THREE.Mesh(
    new THREE.SphereGeometry(2.6, 32, 24),
    createSolarPlasmaMaterial('#e0e7ff', '#7c3aed', '#09031a')
  );
  jinwooDomainDome.visible = false;
  group.add(jinwooDomainDome);

  // 3 Expanding Volumetric Domain Shock Rings
  const jinwooShockRings: THREE.Mesh[] = [];
  for (let i = 0; i < 3; i++) {
    const sr = new THREE.Mesh(
      new THREE.TorusGeometry(2.1 + i * 0.4, 0.22, 12, 56),
      createShockwaveRingMaterial(i === 0 ? '#ffffff' : i === 1 ? '#c084fc' : '#38bdf8', '#1e1b4b')
    );
    sr.rotation.x = Math.PI * 0.5 + (i - 1) * 0.28;
    sr.rotation.y = (i - 1) * 0.22;
    sr.visible = false;
    group.add(sr);
    jinwooShockRings.push(sr);
  }

  // 12 Jagged Shadow-Lightning Arcs (violet & electric ice-blue)
  const jinwooLightningArcs: THREE.Mesh[] = [];
  for (let i = 0; i < 12; i++) {
    const ang = (i / 12) * Math.PI * 2;
    const pStart = new THREE.Vector3(Math.cos(ang) * 1.1, 0.35, Math.sin(ang) * 1.1);
    const pEnd = new THREE.Vector3(Math.cos(ang + 0.4) * 12.5, 1.4 + (i % 4) * 1.4, Math.sin(ang + 0.4) * 12.5);
    const bolt = new THREE.Mesh(
      createJaggedLightningGeometry(pStart, pEnd, 14, 1.2, i % 3 === 0 ? 0.13 : 0.08, i * 2.13 + 0.4),
      makeAdditive(i % 2 === 0 ? '#a855f7' : '#38bdf8', 0)
    );
    bolt.visible = false;
    group.add(bolt);
    jinwooLightningArcs.push(bolt);
  }

  // 36 Obsidian Shadow Ash Shards exploding outward
  const jinwooAshShards: THREE.Mesh[] = [];
  const ashGeo = new THREE.OctahedronGeometry(0.28, 0);
  ashGeo.scale(0.6, 1.9, 0.6);
  for (let i = 0; i < 36; i++) {
    const sh = new THREE.Mesh(
      ashGeo,
      new THREE.MeshBasicMaterial({
        color: i % 3 === 0 ? '#090316' : i % 3 === 1 ? '#9333ea' : '#38bdf8',
        transparent: true,
        opacity: 0.9,
      })
    );
    const a = (i / 36) * Math.PI * 2 + (i % 5) * 0.22;
    sh.userData.dir = new THREE.Vector3(Math.cos(a), 0.2 + (i % 5) * 0.18, Math.sin(a)).normalize();
    sh.userData.speed = 6.2 + (i % 6) * 1.7;
    sh.visible = false;
    group.add(sh);
    jinwooAshShards.push(sh);
  }

  const jinwooDomainFlare = new THREE.Sprite(
    new THREE.SpriteMaterial({
      map: glowViolet,
      color: '#ffffff',
      transparent: true,
      opacity: 0,
      blending: THREE.AdditiveBlending,
      depthWrite: false,
    })
  );
  jinwooDomainFlare.visible = false;
  group.add(jinwooDomainFlare);

  const jinwooScorchDecals: THREE.Mesh[] = [];
  for (let i = 0; i < 4; i++) {
    const sc = new THREE.Mesh(
      new THREE.CircleGeometry(2.5, 32),
      new THREE.MeshBasicMaterial({
        map: glowBlue,
        color: '#7c3aed',
        transparent: true,
        opacity: 0,
        blending: THREE.AdditiveBlending,
        depthWrite: false,
        polygonOffset: true,
        polygonOffsetFactor: -1,
        polygonOffsetUnits: -1,
      })
    );
    sc.rotation.x = -Math.PI / 2;
    sc.position.y = 0.08;
    sc.visible = false;
    group.add(sc);
    jinwooScorchDecals.push(sc);
  }

  // Monarch Domain Fissure Crater Decal + 16 Billowing Abyssal Shadow Mist Clouds
  const jinwooCraterDecal = new THREE.Mesh(
    new THREE.PlaneGeometry(20, 20),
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
  jinwooCraterDecal.rotation.x = -Math.PI / 2;
  jinwooCraterDecal.visible = false;
  group.add(jinwooCraterDecal);

  const jinwooMistSprites: THREE.Sprite[] = [];
  for (let i = 0; i < 16; i++) {
    const sp = new THREE.Sprite(
      new THREE.SpriteMaterial({
        map: smokeTex,
        color: i % 3 === 0 ? '#7c3aed' : i % 3 === 1 ? '#1e1b4b' : '#38bdf8',
        transparent: true,
        opacity: 0,
        depthWrite: false,
      })
    );
    sp.visible = false;
    group.add(sp);
    jinwooMistSprites.push(sp);
  }

  return {
    style: 'jinwoo_shadow_monarch',
    group,
    jinwooSkyDome,
    jinwooShadowSea,
    jinwooSystemPanels,
    jinwooSoldiers,
    jinwooRulerRings,
    jinwooDomainDome,
    jinwooShockRings,
    jinwooLightningArcs,
    jinwooAshShards,
    jinwooDomainFlare,
    jinwooScorchDecals,
    jinwooCraterDecal,
    jinwooMistSprites,
    dispose: () => {
      jinwooSoldiers.forEach(s => disposeShadowSoldierRig(s));
      disposeGroup(group);
    },
  };
}

export function buildBatch6PropRig(style: string): Batch6PropRig | null {
  switch (style) {
    case 'king_hellfire_cannon':
      return buildKingHellfireRig();
    case 'zenitsu_flaming_thunder':
      return buildZenitsuThunderRig();
    case 'tanjiro_sun_halo_dragon':
      return buildTanjiroSunDragonRig();
    case 'muzan_black_blood':
      return buildMuzanBlackBloodRig();
    case 'rimuru_void_azathoth':
      return buildRimuruAzathothRig();
    case 'jinwoo_shadow_monarch':
      return buildJinwooShadowMonarchRig();
    default:
      return null;
  }
}

export function updateBatch6PropRig(
  rig: Batch6PropRig,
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
  const cluster = resolveClusterTargets(origin, fwd, right, targetPositions);
  const count = Math.max(1, cluster.points.length);

  // =========================================================================
  // 1. KING — KING ENGINE & HELLFIRE WAVE-MOTION CANNON
  // =========================================================================
  if (rig.style === 'king_hellfire_cannon') {
    const t = elapsed;
    const chargeAt = 1.45;
    const fireAt = 2.90;
    const endAt = 5.05;

    // Heartbeat shockwave rings ("DO-THUMP!" pulse every 0.65s)
    const heartbeatBeat = (t % 0.65) / 0.65;
    const showHeartbeat = t < fireAt + 0.6;
    rig.kingEngineRings?.forEach((ring, i) => {
      ring.visible = showHeartbeat;
      if (showHeartbeat) {
        const phase = (heartbeatBeat + i * 0.22) % 1;
        const sc = 0.7 + phase * 3.8;
        ring.position.set(0, 1.15 + heroOffsetY, 0);
        ring.scale.setScalar(sc);
        (ring.material as THREE.MeshBasicMaterial).opacity = (1 - phase) * 0.75;
      }
    });

    if (rig.kingAuraFunnel) {
      const auraOn = t < endAt;
      rig.kingAuraFunnel.visible = auraOn;
      if (auraOn) {
        const mat = rig.kingAuraFunnel.material as THREE.ShaderMaterial;
        mat.uniforms.uTime.value = t * 1.45;
        const fade = t < 0.4 ? t / 0.4 : t > fireAt ? Math.max(0, 1 - (t - fireAt) / 2.1) : 1;
        mat.uniforms.uOpacity.value = 0.62 * fade;
        rig.kingAuraFunnel.position.set(0, 5.2 + heroOffsetY, 0);
      }
    }

    const palmPos = _tmpA.copy(fwd).multiplyScalar(1.05).setY(1.22 + heroOffsetY);

    if (rig.kingChargeOrb) {
      const charging = t >= chargeAt && t <= fireAt + 0.45;
      rig.kingChargeOrb.visible = charging;
      if (charging) {
        const p = THREE.MathUtils.clamp((t - chargeAt) / (fireAt - chargeAt), 0, 1);
        const sc = 0.35 + p * 1.15 + Math.sin(t * 28) * 0.08;
        rig.kingChargeOrb.position.copy(palmPos);
        rig.kingChargeOrb.scale.setScalar(sc);
        const mat = rig.kingChargeOrb.material as THREE.ShaderMaterial;
        mat.uniforms.uTime.value = t * 2.4;
        mat.uniforms.uOpacity.value = t > fireAt ? Math.max(0, 1 - (t - fireAt) / 0.45) : 0.95;
      }
    }

    if (rig.kingChargeHalo) {
      const haloOn = t >= chargeAt && t <= endAt;
      rig.kingChargeHalo.visible = haloOn;
      if (haloOn) {
        rig.kingChargeHalo.position.copy(palmPos);
        const pulse = t < fireAt ? 2.5 + ((t - chargeAt) / (fireAt - chargeAt)) * 4.5 : 7.0;
        rig.kingChargeHalo.scale.set(pulse, pulse, 1);
        rig.kingChargeHalo.material.opacity = t > fireAt ? Math.max(0, 0.85 * (1 - (t - fireAt) / 2.0)) : 0.78;
      }
    }

    // Colossal Wave-Motion Beam aimed toward target cluster center
    _tmpDir.copy(cluster.center).setY(0);
    if (_tmpDir.lengthSq() < 0.01) _tmpDir.copy(fwd);
    _tmpDir.normalize();

    if (rig.kingBeamGroup) {
      const firing = t >= fireAt && t <= endAt;
      rig.kingBeamGroup.visible = firing;
      if (firing) {
        const bp = THREE.MathUtils.clamp((t - fireAt) / (endAt - fireAt), 0, 1);
        const lenScale = Math.min(1, bp * 6.5);
        const radPulse = (1.0 + Math.sin(t * 36) * 0.14) * (bp < 0.7 ? 1 : Math.max(0.15, (1 - bp) / 0.3));
        const op = bp < 0.72 ? 1.0 : Math.max(0, (1 - bp) / 0.28);
        rig.kingBeamGroup.position.copy(palmPos);
        rig.kingBeamGroup.quaternion.setFromUnitVectors(new THREE.Vector3(0, 0, 1), _tmpDir);
        rig.kingBeamGroup.scale.set(radPulse, radPulse, lenScale);
        rig.kingBeamGroup.children.forEach((c, idx) => {
          const mat = (c as THREE.Mesh).material as THREE.ShaderMaterial;
          mat.uniforms.uTime.value = t * 2.2 + idx * 0.5;
          mat.uniforms.uOpacity.value = op * (idx === 0 ? 0.98 : idx === 1 ? 0.72 : 0.48);
        });
      }
    }

    if (rig.kingMuzzleFlare && rig.kingImpactFlare) {
      const firing = t >= fireAt && t <= endAt;
      rig.kingMuzzleFlare.visible = firing;
      rig.kingImpactFlare.visible = firing;
      if (firing) {
        const bp = THREE.MathUtils.clamp((t - fireAt) / (endAt - fireAt), 0, 1);
        const op = bp < 0.7 ? 0.92 : Math.max(0, (1 - bp) / 0.3);
        rig.kingMuzzleFlare.position.copy(palmPos);
        rig.kingMuzzleFlare.scale.setScalar(6.5 + Math.sin(t * 42) * 1.1);
        rig.kingMuzzleFlare.material.opacity = op;

        rig.kingImpactFlare.position.copy(cluster.center).setY(1.8);
        rig.kingImpactFlare.scale.setScalar(9.5 + Math.cos(t * 38) * 1.6);
        rig.kingImpactFlare.material.opacity = op;
      }
    }

    if (rig.kingDetonationDome) {
      const domeOn = t >= 4.05 && t <= duration;
      rig.kingDetonationDome.visible = domeOn;
      if (domeOn) {
        const dp = THREE.MathUtils.clamp((t - 4.05) / 1.85, 0, 1);
        rig.kingDetonationDome.position.copy(cluster.center).setY(1.5);
        rig.kingDetonationDome.scale.setScalar(1.0 + Math.sin(dp * Math.PI * 0.5) * 4.8);
        const mat = rig.kingDetonationDome.material as THREE.ShaderMaterial;
        mat.uniforms.uTime.value = t * 1.8;
        mat.uniforms.uOpacity.value = Math.max(0, (1 - dp) * 0.85);
      }
    }

    rig.kingArcs?.forEach((arc, i) => {
      const arcOn = t >= chargeAt && t <= endAt;
      arc.visible = arcOn;
      if (arcOn) {
        arc.position.copy(palmPos);
        arc.quaternion.setFromUnitVectors(new THREE.Vector3(0, 0, 1), _tmpDir);
        arc.rotation.z += t * (i % 2 === 0 ? 5.5 : -5.5);
        const sc = t < fireAt ? 0.25 : 1.0;
        arc.scale.set(1, 1, sc);
        (arc.material as THREE.MeshBasicMaterial).opacity = t > endAt - 0.5 ? (endAt - t) * 1.6 : 0.82;
      }
    });

    rig.kingScorchDecals?.forEach((sc, i) => {
      const pt = cluster.points[i];
      const on = Boolean(pt && t >= fireAt + 0.35);
      sc.visible = on;
      if (on && pt) {
        sc.position.set(pt.x, 0.08, pt.z);
        const fade = t > 4.6 ? Math.max(0, 1 - (t - 4.6) / 1.6) : 1;
        (sc.material as THREE.MeshBasicMaterial).opacity = 0.85 * fade;
      }
    });

    rig.kingDustSprites?.forEach((sp, i) => {
      const dustOn = t >= fireAt - 0.2 && t <= endAt + 0.6;
      sp.visible = dustOn;
      if (dustOn) {
        const dp = (t - (fireAt - 0.2) + i * 0.14) % 1.4;
        const ang = (i / 8) * Math.PI * 2;
        sp.position.set(
          cluster.center.x + Math.cos(ang) * (1.8 + dp * 4.5),
          0.9 + dp * 2.8,
          cluster.center.z + Math.sin(ang) * (1.8 + dp * 4.5)
        );
        sp.scale.setScalar(2.6 + dp * 3.8);
        sp.material.opacity = Math.max(0, (1 - dp / 1.4) * 0.45);
      }
    });
    return;
  }

  // =========================================================================
  // 2. ZENITSU AGATSUMA — GODSPEED OVERDRIVE (5-PHASE MASTER SEQUENCE)
  // =========================================================================
  if (rig.style === 'zenitsu_flaming_thunder') {
    const t = elapsed;
    const triggerAt = 2.70;
    const launchAt = 2.85;
    const blitzStart = 3.00;
    const dragonAt = 3.02;
    const aftermathAt = 4.80;
    const lockAt = 5.80;

    // Front foot world-local coordinate along fwd + slight right offset
    const footX = fwd.x * 0.44 + right.x * 0.14;
    const footZ = fwd.z * 0.44 + right.z * 0.14;

    // --- 1. VOLUMETRIC DARK THUNDERSTORM WORLD DOME ---
    if (rig.zenitsuDarkDomeMesh) {
      const showDark = t < 6.6;
      rig.zenitsuDarkDomeMesh.visible = showDark;
      if (showDark) {
        rig.zenitsuDarkDomeMesh.position.set(heroOffsetX, 20, heroOffsetZ);
        const darkP = t < 1.1 ? t / 1.1 : t > 5.6 ? Math.max(0, 1 - (t - 5.6) / 1.0) : 1;
        const dm = rig.zenitsuDarkDomeMesh.material as THREE.ShaderMaterial;
        dm.uniforms.uTime.value = t * 1.4;
        dm.uniforms.uOpacity.value = 0.96 * darkP;
      }
    }

    // --- 2. PHASE 1: OVERDRIVE SETUP (Levitating pebbles, swirling dust, fierce eye glare) ---
    rig.zenitsuLevitatingPebbles?.forEach(pebble => {
      const showPebbles = t < launchAt + 0.65;
      pebble.visible = showPebbles;
      if (showPebbles) {
        const orig = pebble.userData.origPos as THREE.Vector3;
        const seed = pebble.userData.seed as number;
        if (t < 0.22) {
          pebble.position.set(orig.x, 0.04, orig.z);
        } else if (t < launchAt) {
          const levP = (t - 0.22) / (launchAt - 0.22);
          const y = 0.04 + levP * 1.05 + Math.sin(t * 72 + seed) * 0.05;
          const jitX = Math.cos(t * 86 + seed) * (0.018 + levP * 0.04);
          const jitZ = Math.sin(t * 80 + seed) * (0.018 + levP * 0.04);
          pebble.position.set(orig.x + jitX, y, orig.z + jitZ);
          pebble.rotation.set(t * 9 + seed, t * 7.5, t * 10);
        } else {
          const blastP = (t - launchAt) / 0.65;
          const rad = 1.0 + blastP * 13.0;
          const y = Math.max(0.04, 1.05 + Math.sin(blastP * Math.PI) * 1.8 - blastP * 2.2);
          pebble.position.set(orig.x * rad, y, orig.z * rad);
          pebble.rotation.set(t * 14 + seed, t * 12, seed);
        }
      }
    });

    // Twin glowing golden eye-glare streaks during tight face close-up (t = 0.1 - 2.75s)
    rig.zenitsuEyeGlares?.forEach((eyeSp, i) => {
      const showEye = t >= 0.15 && t < triggerAt + 0.05;
      eyeSp.visible = showEye;
      if (showEye) {
        const side = i === 0 ? -0.09 : 0.09;
        eyeSp.position.set(
          heroOffsetX + fwd.x * 0.22 + right.x * side,
          1.34 + heroOffsetY,
          heroOffsetZ + fwd.z * 0.22 + right.z * side
        );
        const ep = Math.min(1, (t - 0.15) / 0.6);
        const pulse = 0.34 + Math.sin(t * 36 + i) * 0.06 + (t > 1.5 ? 0.16 : 0);
        eyeSp.scale.set(pulse * 2.2, pulse * 0.55, 1);
        eyeSp.material.opacity = 0.94 * ep;
      }
    });

    if (rig.zenitsuInwardParticles) {
      const showInward = t < triggerAt;
      rig.zenitsuInwardParticles.visible = showInward;
      if (showInward) {
        const geo = rig.zenitsuInwardParticles.geometry as THREE.BufferGeometry;
        const posAttr = geo.attributes.position as THREE.BufferAttribute;
        const initial = geo.userData.initial as Float32Array;
        const pullFactor = t < 0.3 ? 0 : Math.min(1, Math.pow((t - 0.3) / 2.1, 1.75));
        const targetX = heroOffsetX - right.x * 0.26;
        const targetY = 0.72 + heroOffsetY;
        const targetZ = heroOffsetZ - right.z * 0.26;
        for (let i = 0; i < posAttr.count; i++) {
          const ix = initial[i * 3];
          const iy = initial[i * 3 + 1];
          const iz = initial[i * 3 + 2];
          posAttr.setXYZ(
            i,
            THREE.MathUtils.lerp(ix, targetX, pullFactor),
            THREE.MathUtils.lerp(iy, targetY, pullFactor),
            THREE.MathUtils.lerp(iz, targetZ, pullFactor)
          );
        }
        posAttr.needsUpdate = true;
        const pMat = rig.zenitsuInwardParticles.material as THREE.PointsMaterial;
        pMat.opacity = t < 0.3 ? t / 0.3 : t > 2.2 ? Math.max(0, 1 - (t - 2.2) / 0.5) : 0.88;
      }
    }

    if (rig.zenitsuStaticRing) {
      const showRing = t < launchAt;
      rig.zenitsuStaticRing.visible = showRing;
      if (showRing) {
        rig.zenitsuStaticRing.position.set(heroOffsetX, 0.08, heroOffsetZ);
        const charge = t / launchAt;
        const pulse = 0.95 + Math.sin(t * 42) * 0.16 + charge * 0.75;
        rig.zenitsuStaticRing.scale.setScalar(pulse);
        const sm = rig.zenitsuStaticRing.material as THREE.ShaderMaterial;
        sm.uniforms.uTime.value = t * 4.5;
        sm.uniforms.uOpacity.value = Math.min(0.96, charge * 1.15);
      }
    }

    // --- 3. PHASE 2: OVERLOADED LIGHTNING IGNITION (Ground scorches, molten front foot, outward arcs) ---
    if (rig.zenitsuMoltenFootDecal) {
      const showMolten = t >= 0.9 && t < launchAt + 1.0;
      rig.zenitsuMoltenFootDecal.visible = showMolten;
      if (showMolten) {
        rig.zenitsuMoltenFootDecal.position.set(footX, 0.05, footZ);
        const mP = t < launchAt ? Math.min(1, (t - 0.9) / 1.4) : Math.max(0, 1 - (t - launchAt) / 1.0);
        (rig.zenitsuMoltenFootDecal.material as THREE.MeshBasicMaterial).opacity = 0.98 * mP;
        const sc = 0.85 + Math.min(1, (t - 0.9) / 1.6) * 0.55 + Math.sin(t * 36) * 0.12;
        rig.zenitsuMoltenFootDecal.scale.setScalar(sc);
      }
    }

    if (rig.zenitsuFootCrack) {
      const showCrack = t >= 1.15 && t < launchAt + 1.2;
      rig.zenitsuFootCrack.visible = showCrack;
      if (showCrack) {
        rig.zenitsuFootCrack.position.set(footX, 0.04, footZ);
        const crackP = t < launchAt ? Math.min(1, (t - 1.15) / 1.2) : Math.max(0, 1 - (t - launchAt) / 1.2);
        (rig.zenitsuFootCrack.material as THREE.MeshBasicMaterial).opacity = 0.96 * crackP;
        rig.zenitsuFootCrack.scale.setScalar(0.75 + crackP * 0.45);
      }
    }

    rig.zenitsuGroundArcs?.forEach((arc, i) => {
      const showGround = t >= 1.35 && t < launchAt + 0.25;
      arc.visible = showGround;
      if (showGround) {
        arc.position.set(footX, 0.06, footZ);
        arc.rotation.y = Math.floor(t * 18) * 0.55 + i * 1.05;
        const ip = Math.min(1, (t - 1.35) / 1.0);
        arc.scale.set(0.6 + ip * 0.85, 1.0, 0.6 + ip * 0.85);
        const am = arc.material as THREE.ShaderMaterial;
        am.uniforms.uTime.value = t * 5.2 + i;
        am.uniforms.uOpacity.value = 0.96 * (0.55 + 0.45 * Math.abs(Math.sin(t * 48 + i)));
      }
    });

    rig.zenitsuLegArcs?.forEach((arc, i) => {
      const showLeg = t >= 1.05 && t < launchAt + 0.2;
      arc.visible = showLeg;
      if (showLeg) {
        arc.position.set(heroOffsetX, 0.05 + heroOffsetY, heroOffsetZ);
        arc.rotation.y = t * (10.5 + i * 3.5);
        const am = arc.material as THREE.ShaderMaterial;
        am.uniforms.uTime.value = t * 5.5 + i * 0.7;
        am.uniforms.uOpacity.value = 0.96 * (0.5 + 0.5 * Math.abs(Math.sin(t * 46 + i * 1.7)));
        const thick = 1.0 + Math.sin(t * 36 + i) * 0.35;
        arc.scale.set(thick, thick, thick);
      }
    });

    rig.zenitsuBladeArcs?.forEach((arc, i) => {
      const showBladeArcs = t >= 1.2 && t < blitzStart;
      arc.visible = showBladeArcs;
      if (showBladeArcs) {
        arc.position.set(
          heroOffsetX - right.x * 0.25 + fwd.x * 0.08,
          0.65 + heroOffsetY,
          heroOffsetZ - right.z * 0.25 + fwd.z * 0.08
        );
        arc.rotation.y = t * (12.0 + i * 3.2);
        arc.rotation.z = Math.sin(t * 16 + i) * 0.48;
        const am = arc.material as THREE.ShaderMaterial;
        am.uniforms.uTime.value = t * 5.8 + i;
        am.uniforms.uOpacity.value = 0.94 * (0.45 + 0.55 * Math.abs(Math.sin(t * 44 + i)));
      }
    });

    // --- 4. PHASE 3: DETONATION (World-Aligned Iaido Blade, B&W Ink Impact Frame, Mach Cone, Launch Crater) ---
    if (rig.zenitsuIaidoKatanaGroup && rig.zenitsuIaidoBladeMesh) {
      rig.zenitsuIaidoKatanaGroup.visible = t < launchAt || t >= aftermathAt;
      if (rig.zenitsuIaidoKatanaGroup.visible) {
        rig.zenitsuIaidoKatanaGroup.position.set(
          heroOffsetX - right.x * 0.28 + fwd.x * 0.08,
          0.74 + heroOffsetY,
          heroOffsetZ - right.z * 0.28 + fwd.z * 0.08
        );
        _tmpDir.copy(fwd).multiplyScalar(t >= aftermathAt ? -1 : 1);
        rig.zenitsuIaidoKatanaGroup.quaternion.setFromUnitVectors(_fwdAxis, _tmpDir);
        rig.zenitsuIaidoKatanaGroup.rotateX(0.18);
        rig.zenitsuIaidoKatanaGroup.rotateZ(-0.32);

        if (t < triggerAt + 0.04) {
          rig.zenitsuIaidoBladeMesh.position.z = -0.42;
        } else if (t < launchAt) {
          const clickP = Math.min(1, (t - triggerAt) / 0.1);
          rig.zenitsuIaidoBladeMesh.position.z = THREE.MathUtils.lerp(-0.42, -0.28, clickP);
        } else if (t < lockAt) {
          const sheathP = (t - aftermathAt) / (lockAt - aftermathAt);
          rig.zenitsuIaidoBladeMesh.position.z = THREE.MathUtils.lerp(0.38, -0.42, sheathP);
        } else {
          rig.zenitsuIaidoBladeMesh.position.z = -0.42;
        }
      }
    }

    if (rig.zenitsuThumbSpark) {
      const showSpark = t >= 2.71 && t <= 2.86;
      rig.zenitsuThumbSpark.visible = showSpark;
      if (showSpark) {
        rig.zenitsuThumbSpark.position.set(
          heroOffsetX - right.x * 0.28 + fwd.x * 0.18,
          0.76 + heroOffsetY,
          heroOffsetZ - right.z * 0.28 + fwd.z * 0.18
        );
        const spP = (t - 2.71) / 0.15;
        rig.zenitsuThumbSpark.scale.setScalar(0.95 + Math.sin(spP * Math.PI) * 0.85);
        rig.zenitsuThumbSpark.material.opacity = Math.sin(spP * Math.PI);
      }
    }

    // Pure 2-to-3 frame inverted B&W sakuga ink-lines impact flash facing camera axis
    if (rig.zenitsuImpactFlashMesh) {
      const showImpactFlash = t >= 2.84 && t <= 2.95;
      rig.zenitsuImpactFlashMesh.visible = showImpactFlash;
      if (showImpactFlash) {
        rig.zenitsuImpactFlashMesh.position.set(heroOffsetX + fwd.x * 0.8, 1.5 + heroOffsetY, heroOffsetZ + fwd.z * 0.8);
        _tmpDir.copy(fwd).addScaledVector(right, 0.45).normalize();
        rig.zenitsuImpactFlashMesh.quaternion.setFromUnitVectors(_fwdAxis, _tmpDir);
        const im = rig.zenitsuImpactFlashMesh.material as THREE.ShaderMaterial;
        im.uniforms.uTime.value = t * 10.0;
        im.uniforms.uOpacity.value = 0.96;
      }
    }

    // Double-layered supersonic white Mach Cone of compressed air bursting behind him
    if (rig.zenitsuMachCone) {
      const showMach = t >= launchAt && t <= launchAt + 0.65;
      rig.zenitsuMachCone.visible = showMach;
      if (showMach) {
        const mp = (t - launchAt) / 0.65;
        _tmpDir.copy(fwd).normalize();
        rig.zenitsuMachCone.position.set(0, 1.15, 0).addScaledVector(_tmpDir, -0.8 - mp * 1.6);
        rig.zenitsuMachCone.quaternion.setFromUnitVectors(_fwdAxis, _tmpDir);
        rig.zenitsuMachCone.scale.set(0.9 + mp * 4.8, 0.9 + mp * 4.8, 0.9 + mp * 3.6);
        const mat = rig.zenitsuMachCone.material as THREE.ShaderMaterial;
        mat.uniforms.uTime.value = t * 6.0;
        mat.uniforms.uOpacity.value = Math.max(0, (1 - mp) * 0.95);
      }
    }

    if (rig.zenitsuMachInnerRing) {
      const showMachR = t >= launchAt && t <= launchAt + 0.55;
      rig.zenitsuMachInnerRing.visible = showMachR;
      if (showMachR) {
        const mp = (t - launchAt) / 0.55;
        _tmpDir.copy(fwd).normalize();
        rig.zenitsuMachInnerRing.position.set(0, 1.15, 0).addScaledVector(_tmpDir, 0.6 + mp * 2.2);
        rig.zenitsuMachInnerRing.quaternion.setFromUnitVectors(_fwdAxis, _tmpDir);
        rig.zenitsuMachInnerRing.scale.setScalar(0.8 + mp * 4.6);
        const rm = rig.zenitsuMachInnerRing.material as THREE.ShaderMaterial;
        rm.uniforms.uTime.value = t * 5.2;
        rm.uniforms.uOpacity.value = Math.max(0, (1 - mp) * 0.96);
      }
    }

    if (rig.zenitsuLaunchShockRing) {
      const showShock = t >= launchAt && t <= launchAt + 0.72;
      rig.zenitsuLaunchShockRing.visible = showShock;
      if (showShock) {
        const lp = (t - launchAt) / 0.72;
        rig.zenitsuLaunchShockRing.position.set(-fwd.x * 0.2, 0.08, -fwd.z * 0.2);
        rig.zenitsuLaunchShockRing.scale.setScalar(0.85 + lp * 7.8);
        const sm = rig.zenitsuLaunchShockRing.material as THREE.ShaderMaterial;
        sm.uniforms.uTime.value = t * 4.8;
        sm.uniforms.uOpacity.value = Math.max(0, (1 - lp) * 0.96);
      }
    }

    if (rig.zenitsuLaunchCrater) {
      const showCrater = t >= launchAt && t <= aftermathAt + 1.2;
      rig.zenitsuLaunchCrater.visible = showCrater;
      if (showCrater) {
        const cp = Math.min(1, (t - launchAt) / 0.14);
        rig.zenitsuLaunchCrater.position.set(0, 0.05, 0);
        rig.zenitsuLaunchCrater.scale.setScalar(0.65 + cp * 0.55);
        const fade = t > aftermathAt ? Math.max(0, 1 - (t - aftermathAt) / 1.2) : 1;
        (rig.zenitsuLaunchCrater.material as THREE.MeshBasicMaterial).opacity = 0.96 * fade;
      }
    }

    rig.zenitsuLaunchRocks?.forEach((rock, i) => {
      const showRocks = t >= launchAt && t <= launchAt + 0.95;
      rock.visible = showRocks;
      if (showRocks) {
        const rp = (t - launchAt) / 0.95;
        const ang = (i / 14) * Math.PI * 2;
        const rad = 0.6 + rp * 6.2;
        const y = Math.max(0.1, Math.sin(rp * Math.PI) * (3.2 + (i % 3) * 0.8) - rp * 1.1);
        rock.position.set(Math.cos(ang) * rad, y, Math.sin(ang) * rad);
        rock.rotation.set(t * 9 + i, t * 7, i);
      }
    });

    // --- 5. PHASE 4: THE GODSPEED DASH & FLAMING THUNDER DRAGON PURSUIT (t = 3.0 - 4.8s) ---
    if (rig.zenitsuResidualSilhouette) {
      const showSil = t >= launchAt && t < 4.35;
      rig.zenitsuResidualSilhouette.visible = showSil;
      if (showSil) {
        rig.zenitsuResidualSilhouette.position.set(0, 0.85, 0);
        _tmpDir.copy(fwd).normalize();
        rig.zenitsuResidualSilhouette.quaternion.setFromUnitVectors(_fwdAxis, _tmpDir);
        const silFade = Math.max(0, 1 - (t - launchAt) / 1.45);
        const sm = rig.zenitsuResidualSilhouette.material as THREE.ShaderMaterial;
        sm.uniforms.uTime.value = t * 5.0;
        sm.uniforms.uOpacity.value = 0.9 * silFade;
      }
    }

    // Active dash segment calculation for camera-synced light beam, speedlines, and dragon direction
    const segDur = (aftermathAt - blitzStart) / count;
    const localDashT = Math.max(0, t - blitzStart);
    const activeIdx = Math.min(count - 1, Math.floor(localDashT / segDur));
    const segStart = activeIdx === 0 ? _tmpA.set(0, 1.05, 0) : _tmpA.copy(cluster.points[activeIdx - 1]).setY(1.05);
    const segEnd = _tmpB.copy(cluster.points[activeIdx] || cluster.center).setY(1.05);
    _tmpC.copy(segEnd).sub(segStart);
    if (_tmpC.lengthSq() < 0.01) _tmpC.copy(fwd);
    _tmpC.normalize();

    if (rig.zenitsuBlindingBeam) {
      const showBeam = t >= launchAt && t < aftermathAt;
      rig.zenitsuBlindingBeam.visible = showBeam;
      if (showBeam) {
        if (t < blitzStart) {
          _tmpDir.copy(cluster.points[0] || cluster.center).setY(1.0);
        } else {
          _tmpDir.copy(segEnd).sub(segStart);
        }
        const dist = Math.max(1.5, _tmpDir.length());
        const midX = t < blitzStart ? _tmpDir.x * 0.5 : (segStart.x + segEnd.x) * 0.5;
        const midZ = t < blitzStart ? _tmpDir.z * 0.5 : (segStart.z + segEnd.z) * 0.5;
        _tmpDir.normalize();
        rig.zenitsuBlindingBeam.position.set(midX, 1.05, midZ);
        rig.zenitsuBlindingBeam.quaternion.setFromUnitVectors(_upAxis, _tmpDir);
        const pulse = 1.0 + Math.sin(t * 48) * 0.28;
        rig.zenitsuBlindingBeam.scale.set(1.35 * pulse, dist, 1.35 * pulse);
        const mat = rig.zenitsuBlindingBeam.material as THREE.ShaderMaterial;
        mat.uniforms.uTime.value = t * 7.5;
        mat.uniforms.uOpacity.value = 0.96;
      }
    }

    // Radial speedlines rotated dynamically onto live dash vector
    if (rig.zenitsuSpeedlines) {
      const showSpeed = t >= launchAt && t < aftermathAt;
      rig.zenitsuSpeedlines.visible = showSpeed;
      if (showSpeed) {
        rig.zenitsuSpeedlines.position.set(heroOffsetX, 0.2 + heroOffsetY, heroOffsetZ);
        rig.zenitsuSpeedlines.quaternion.setFromUnitVectors(_fwdAxis, _tmpC);
        const lineMat = rig.zenitsuSpeedlines.material as THREE.LineBasicMaterial;
        lineMat.opacity = 0.94 * (0.65 + Math.abs(Math.sin(t * 44)) * 0.35);
      }
    }

    // Thick white-hot / gold / orange Sixfold lightning ribbons across every enemy
    rig.zenitsuDashRibbons?.forEach((rib, i) => {
      const ptIdx = i % count;
      const appearAt = blitzStart + ptIdx * segDur;
      const show = (i < count || t >= blitzStart + 0.15) && t >= appearAt && t < aftermathAt + 0.95;
      rib.visible = show;
      if (show) {
        const sPt = ptIdx === 0 ? _tmpA.set(0, 1.0, 0) : _tmpA.copy(cluster.points[ptIdx - 1]).setY(1.05);
        const ePt = _tmpB.copy(cluster.points[ptIdx]).setY(1.1);
        _tmpDir.copy(ePt).sub(sPt);
        const dist = Math.max(0.4, _tmpDir.length());
        _tmpDir.normalize();
        rib.position.copy(sPt);
        rib.quaternion.setFromUnitVectors(_fwdAxis, _tmpDir);
        const localP = THREE.MathUtils.clamp((t - appearAt) / (segDur * 0.5), 0, 1);
        rib.scale.set(1.35, 1.35, dist * localP);
        const fade = t > aftermathAt ? Math.max(0, 1 - (t - aftermathAt) / 0.95) : 1;
        const rm = rib.material as THREE.ShaderMaterial;
        rm.uniforms.uTime.value = t * 6.4 + i * 0.9;
        rm.uniforms.uOpacity.value = 0.98 * fade;
      }
    });

    // Crescent lightning slashes & golden velocity streaks at struck targets
    rig.zenitsuDashSlashes?.forEach((slash, i) => {
      const appearAt = blitzStart + i * segDur;
      const show = i < count && t >= appearAt && t < aftermathAt + 0.75;
      slash.visible = show;
      if (show) {
        const sp = Math.min(1, (t - appearAt) / 0.65);
        const pt = cluster.points[i];
        slash.position.set(pt.x, 1.25, pt.z);
        slash.rotation.set(0.45 + i * 0.5, i * 1.3 + t * 5.5, i * 0.8);
        slash.scale.setScalar(0.85 + sp * 1.65);
        const sm = slash.material as THREE.ShaderMaterial;
        sm.uniforms.uTime.value = t * 5.0 + i;
        sm.uniforms.uOpacity.value = Math.max(0, (1 - sp * 0.65) * 0.96);
      }
    });

    rig.zenitsuAfterimages?.forEach((ghost, i) => {
      const appearAt = blitzStart + i * segDur;
      const show = i < count && t >= appearAt && t < aftermathAt + 0.55;
      ghost.visible = show;
      if (show) {
        const sPt = i === 0 ? _tmpA.set(0, 1.05, 0) : _tmpA.copy(cluster.points[i - 1]).setY(1.05);
        const pt = cluster.points[i];
        _tmpDir.copy(pt).sub(sPt).setY(0);
        if (_tmpDir.lengthSq() < 0.01) _tmpDir.copy(fwd);
        _tmpDir.normalize();
        ghost.position.set(pt.x, 1.1, pt.z);
        ghost.quaternion.setFromUnitVectors(_fwdAxis, _tmpDir);
        const gm = ghost.material as THREE.ShaderMaterial;
        gm.uniforms.uTime.value = t * 5.2 + i;
        gm.uniforms.uOpacity.value = Math.max(0, 0.88 * (1 - (t - appearAt) / 1.3));
      }
    });

    // Roaring dark thundercloud smoke wake along dash path
    rig.zenitsuWakeSmokeSprites?.forEach((sp, i) => {
      const showWake = t >= launchAt + 0.05 && t <= aftermathAt + 1.0;
      sp.visible = showWake;
      if (showWake) {
        const wp = (t - launchAt) / (aftermathAt + 1.0 - launchAt);
        const targetPt = cluster.points[i % cluster.points.length] || cluster.center;
        const frac = ((i + 0.5) / 12);
        sp.position.set(
          THREE.MathUtils.lerp(0, targetPt.x, frac) + Math.sin(t * 9 + i) * 1.1,
          1.15 + Math.cos(t * 7 + i) * 0.6,
          THREE.MathUtils.lerp(0, targetPt.z, frac) + Math.cos(t * 9 + i) * 1.1
        );
        sp.scale.setScalar(3.4 + wp * 3.2);
        sp.material.opacity = Math.max(0, 0.68 * (1 - Math.abs(wp - 0.45) * 1.5));
      }
    });

    // --- FLAMING THUNDER GOD DRAGON PURSUIT ---
    if (rig.zenitsuDragonGroup) {
      const dOn = t >= dragonAt && t <= lockAt + 0.55;
      rig.zenitsuDragonGroup.visible = dOn;
      if (dOn) {
        if (t < aftermathAt) {
          // Dragon coils closely BEHIND Zenitsu tracking live dash direction (_tmpC)
          rig.zenitsuDragonGroup.position.set(
            heroOffsetX - _tmpC.x * 4.0,
            heroOffsetY + 1.35 + Math.sin(t * 14) * 0.45,
            heroOffsetZ - _tmpC.z * 4.0
          );
          rig.zenitsuDragonGroup.quaternion.setFromUnitVectors(_fwdAxis, _tmpC);
          rig.zenitsuDragonGroup.rotateZ(Math.sin(t * 8.5) * 0.18);
          rig.zenitsuDragonGroup.scale.setScalar(1.38);
        } else {
          // Aftermath: spirals high overhead above targets before plunging on sheath lock!
          const dp = THREE.MathUtils.clamp((t - aftermathAt) / (lockAt - aftermathAt), 0, 1);
          const dive = dp > 0.72 ? (dp - 0.72) / 0.28 : 0;
          const hoverY = THREE.MathUtils.lerp(5.2 + dp * 2.2, 1.4, dive * dive);
          rig.zenitsuDragonGroup.position.set(
            cluster.center.x + Math.sin(dp * Math.PI * 2) * 1.8 * (1 - dive),
            cluster.center.y + hoverY,
            cluster.center.z + Math.cos(dp * Math.PI * 2) * 1.8 * (1 - dive)
          );
          _tmpDir.copy(fwd).normalize();
          rig.zenitsuDragonGroup.quaternion.setFromUnitVectors(_fwdAxis, _tmpDir);
          rig.zenitsuDragonGroup.rotateX(dive > 0 ? 0.58 * dive : -0.18);
          rig.zenitsuDragonGroup.scale.setScalar(1.3 + dive * 0.22);
        }

        const op = t > lockAt ? Math.max(0, 1 - (t - lockAt) / 0.55) : 0.98;
        rig.zenitsuDragonSegments?.forEach((seg, idx) => {
          const mat = seg.material;
          if (mat instanceof THREE.ShaderMaterial) {
            mat.uniforms.uTime.value = t * 3.8 + idx * 0.3;
            mat.uniforms.uOpacity.value = op;
          } else if (mat instanceof THREE.MeshBasicMaterial) {
            mat.opacity = op;
          }
        });
      }
    }

    // Overhead dark stormclouds & jagged golden-cyan sky bolts
    rig.zenitsuStormSprites?.forEach((sp, i) => {
      const on = t >= dragonAt - 0.4 && t <= lockAt + 0.5;
      sp.visible = on;
      if (on) {
        const ang = (i / 10) * Math.PI * 2 + t * 0.35;
        sp.position.set(
          cluster.center.x + Math.cos(ang) * 8.2,
          15.8 + (i % 3) * 1.5,
          cluster.center.z + Math.sin(ang) * 8.2
        );
        sp.scale.set(12.5, 6.8, 1);
        const fade = t > lockAt ? Math.max(0, 1 - (t - lockAt) / 0.5) : Math.min(1, (t - (dragonAt - 0.4)) / 0.5);
        sp.material.opacity = 0.78 * fade;
      }
    });

    rig.zenitsuSkyBolts?.forEach((bolt, i) => {
      const on = t >= dragonAt && t <= aftermathAt + 0.55;
      bolt.visible = on;
      if (on) {
        bolt.position.set(cluster.center.x, 0, cluster.center.z);
        bolt.rotation.y = (i / 6) * Math.PI * 2 + Math.floor(t * 16) * 0.42;
        const flicker = 0.4 + 0.6 * Math.abs(Math.sin(t * 42 + i * 2.1));
        const bm = bolt.material as THREE.ShaderMaterial;
        bm.uniforms.uTime.value = t * 6.0 + i;
        bm.uniforms.uOpacity.value = flicker * 0.96;
      }
    });

    if (rig.zenitsuImpactFlare) {
      const fOn = (t >= dragonAt + 0.45 && t <= aftermathAt + 0.25) || (t >= lockAt && t <= lockAt + 0.65);
      rig.zenitsuImpactFlare.visible = fOn;
      if (fOn) {
        rig.zenitsuImpactFlare.position.copy(cluster.center).setY(2.2);
        rig.zenitsuImpactFlare.scale.setScalar(14.5 + Math.sin(t * 48) * 2.4);
        rig.zenitsuImpactFlare.material.opacity = t >= lockAt ? Math.max(0, 1 - (t - lockAt) / 0.65) : 0.95;
      }
    }

    // --- 6. PHASE 5: BRAKING TRENCHES, STEAM, DELAYED SHOCKWAVE & EXHAUSTION AFTERMATH ---
    const endLandingX = cluster.center.x + fwd.x * 4.2;
    const endLandingZ = cluster.center.z + fwd.z * 4.2;
    rig.zenitsuBrakingTrenches?.forEach((trench, i) => {
      const showTrench = t >= aftermathAt;
      trench.visible = showTrench;
      if (showTrench) {
        const sideOff = i === 0 ? -0.24 : 0.24;
        const carveP = Math.min(1, (t - aftermathAt) / 0.34);
        trench.position.set(
          endLandingX + right.x * sideOff - fwd.x * 4.4,
          0.06,
          endLandingZ + right.z * sideOff - fwd.z * 4.4
        );
        _tmpDir.copy(fwd).normalize();
        // PlaneGeometry rotated -PI/2 around X puts local +Y along +Z; orient +Z toward fwd
        trench.quaternion.setFromUnitVectors(_fwdAxis, _tmpDir);
        trench.rotateX(-Math.PI / 2);
        trench.scale.set(1.0, carveP, 1.0);
        const tFade = t > lockAt + 0.7 ? Math.max(0, 1 - (t - (lockAt + 0.7)) / 0.8) : 1;
        const tm = trench.material as THREE.ShaderMaterial;
        tm.uniforms.uTime.value = t * 4.0 + i;
        tm.uniforms.uOpacity.value = 0.96 * tFade;
      }
    });

    // Delayed sonic aftermath shockwave catching up from behind Zenitsu at t = 5.15s
    if (rig.zenitsuDelayShockRing) {
      const delayAt = 5.12;
      const showDelay = t >= delayAt && t <= delayAt + 0.95;
      rig.zenitsuDelayShockRing.visible = showDelay;
      if (showDelay) {
        const dp = (t - delayAt) / 0.95;
        rig.zenitsuDelayShockRing.position.set(heroOffsetX - fwd.x * 1.4, 0.25, heroOffsetZ - fwd.z * 1.4);
        rig.zenitsuDelayShockRing.scale.setScalar(0.8 + dp * 6.5);
        const dm = rig.zenitsuDelayShockRing.material as THREE.ShaderMaterial;
        dm.uniforms.uTime.value = t * 4.5;
        dm.uniforms.uOpacity.value = Math.max(0, (1 - dp) * 0.94);
      }
    }

    // Thick scalding steam hissing off calves and uniform (blown forward after t = 5.15s)
    rig.zenitsuSteamSprites?.forEach((sp, i) => {
      const showSteam = t >= aftermathAt && t <= lockAt + 0.85;
      sp.visible = showSteam;
      if (showSteam) {
        const steamProgress = ((t - aftermathAt) * 1.55 + i * 0.18) % 1.15;
        const ang = (i / 10) * Math.PI * 2;
        const gust = t >= 5.12 ? Math.min(1.6, (t - 5.12) * 2.2) : 0;
        sp.position.set(
          heroOffsetX + Math.cos(ang) * 0.26 + fwd.x * gust * 0.85,
          0.32 + steamProgress * 1.45,
          heroOffsetZ + Math.sin(ang) * 0.26 + fwd.z * gust * 0.85
        );
        sp.scale.setScalar(1.3 + steamProgress * 1.9);
        const sFade = t > lockAt ? Math.max(0, 1 - (t - lockAt) / 0.85) : 1;
        sp.material.opacity = (1 - steamProgress / 1.15) * 0.62 * sFade;
      }
    });

    rig.zenitsuScorchDecals?.forEach((sc, i) => {
      const pt = cluster.points[i];
      const on = Boolean(pt && t >= aftermathAt - 0.15);
      sc.visible = on;
      if (on && pt) {
        sc.position.set(pt.x, 0.08, pt.z);
        const fade = t > lockAt + 0.8 ? Math.max(0, 1 - (t - (lockAt + 0.8)) / 0.8) : 1;
        (sc.material as THREE.MeshBasicMaterial).opacity = 0.94 * fade;
      }
    });

    if (rig.zenitsuLingeringSparks) {
      const showSparks = t >= aftermathAt;
      rig.zenitsuLingeringSparks.visible = showSparks;
      if (showSparks) {
        rig.zenitsuLingeringSparks.position.set(heroOffsetX, 0, heroOffsetZ);
        const sparkMat = rig.zenitsuLingeringSparks.material as THREE.PointsMaterial;
        const sparkFade = t > 6.3 ? Math.max(0, 1 - (t - 6.3) / 0.5) : Math.min(1, (t - aftermathAt) / 0.35);
        sparkMat.opacity = 0.92 * sparkFade;
        const geo = rig.zenitsuLingeringSparks.geometry as THREE.BufferGeometry;
        const posAttr = geo.attributes.position as THREE.BufferAttribute;
        for (let i = 0; i < posAttr.count; i++) {
          let y = posAttr.getY(i) - 0.01;
          if (y < 0.08) y = 3.4;
          posAttr.setY(i, y);
        }
        posAttr.needsUpdate = true;
      }
    }

    rig.zenitsuAftermathDust?.forEach((sp, i) => {
      const showDust = t >= aftermathAt;
      sp.visible = showDust;
      if (showDust) {
        const ang = (i / 8) * Math.PI * 2;
        sp.position.set(
          heroOffsetX + Math.cos(ang) * (2.0 + i * 0.35),
          0.85 + (i % 2) * 0.5,
          heroOffsetZ + Math.sin(ang) * (2.0 + i * 0.35)
        );
        sp.scale.setScalar(3.4 + (t - aftermathAt) * 0.85);
        const dustFade = t > 6.2 ? Math.max(0, 1 - (t - 6.2) / 0.6) : 0.42;
        sp.material.opacity = dustFade;
      }
    });

    // Delayed target debris explosion when katana locks into scabbard (lockAt = 5.8s)
    rig.zenitsuDebris?.forEach((rock, i) => {
      const on = t >= lockAt && t <= duration;
      rock.visible = on;
      if (on) {
        const dp = THREE.MathUtils.clamp((t - lockAt) / 0.9, 0, 1);
        const ang = (i / 12) * Math.PI * 2;
        const rad = 1.6 + dp * 8.4;
        const y = Math.max(0.15, Math.sin(dp * Math.PI) * (4.6 + (i % 3) * 1.2));
        rock.position.set(cluster.center.x + Math.cos(ang) * rad, y, cluster.center.z + Math.sin(ang) * rad);
        rock.rotation.set(t * 6 + i, t * 4.5, i);
      }
    });
    return;
  }

  // =========================================================================
  // 3. TANJIRO KAMADO — CONSTANT FLUX WATER -> SUN HALO DRAGON HEAD DANCE
  // =========================================================================
  if (rig.style === 'tanjiro_sun_halo_dragon') {
    const t = elapsed;
    const igniteAt = 1.75;
    const danceAt = 3.15;
    const dawnAt = 5.20;

    // Warm Sunrise Glow Dome (amber-crimson dawn rim tint — bright & noble)
    if (rig.tanjiroDawnDome) {
      const showDome = t >= igniteAt - 0.15 && t <= duration;
      rig.tanjiroDawnDome.visible = showDome;
      if (showDome) {
        const dp = t < igniteAt + 0.5 ? (t - (igniteAt - 0.15)) / 0.65 : t > dawnAt + 0.5 ? Math.max(0, 1 - (t - (dawnAt + 0.5)) / 1.1) : 1;
        (rig.tanjiroDawnDome.material as THREE.MeshBasicMaterial).opacity = 0.42 * dp;
      }
    }

    // Phase 1: Sapphire water pool ripple beneath Tanjiro
    if (rig.tanjiroWaterPool) {
      const pOn = t < igniteAt + 0.45;
      rig.tanjiroWaterPool.visible = pOn;
      if (pOn) {
        rig.tanjiroWaterPool.position.set(heroOffsetX, 0.05, heroOffsetZ);
        const expand = Math.min(1.4, 0.55 + t * 0.55);
        rig.tanjiroWaterPool.scale.setScalar(expand);
        const fade = t > igniteAt ? Math.max(0, 1 - (t - igniteAt) / 0.45) : Math.min(1, t / 0.35);
        (rig.tanjiroWaterPool.material as THREE.MeshBasicMaterial).opacity = 0.85 * fade;
      }
    }

    // Twin counter-rotating Water Breathing Constant Flux spirals
    if (rig.tanjiroWaterSpiral) {
      const wOn = t < igniteAt + 0.55;
      rig.tanjiroWaterSpiral.visible = wOn;
      if (wOn) {
        rig.tanjiroWaterSpiral.position.set(heroOffsetX, heroOffsetY, heroOffsetZ);
        rig.tanjiroWaterSpiral.rotation.y = t * 5.6;
        const mat = rig.tanjiroWaterSpiral.material as THREE.ShaderMaterial;
        mat.uniforms.uTime.value = t * 2.2;
        const fade = t > igniteAt ? Math.max(0, 1 - (t - igniteAt) / 0.55) : Math.min(1, t / 0.3);
        mat.uniforms.uOpacity.value = 0.94 * fade;
      }
    }
    if (rig.tanjiroWaterOuterWave) {
      const wOn = t < igniteAt + 0.5;
      rig.tanjiroWaterOuterWave.visible = wOn;
      if (wOn) {
        rig.tanjiroWaterOuterWave.position.set(heroOffsetX, heroOffsetY, heroOffsetZ);
        rig.tanjiroWaterOuterWave.rotation.y = -t * 3.8;
        const mat = rig.tanjiroWaterOuterWave.material as THREE.ShaderMaterial;
        mat.uniforms.uTime.value = t * 2.0;
        const fade = t > igniteAt ? Math.max(0, 1 - (t - igniteAt) / 0.5) : Math.min(1, t / 0.35);
        mat.uniforms.uOpacity.value = 0.82 * fade;
      }
    }

    // Rising crystalline water droplets
    if (rig.tanjiroWaterDroplets) {
      const dOn = t < igniteAt + 0.35;
      rig.tanjiroWaterDroplets.visible = dOn;
      if (dOn) {
        const geo = rig.tanjiroWaterDroplets.geometry as THREE.BufferGeometry;
        const posAttr = geo.attributes.position as THREE.BufferAttribute;
        const seeds = geo.userData.seed as Float32Array;
        for (let i = 0; i < posAttr.count; i++) {
          const ang = seeds[i * 3] + t * 3.4;
          const rad = seeds[i * 3 + 1] * (0.9 + Math.sin(t * 2 + seeds[i * 3 + 2]) * 0.14);
          const y = ((seeds[i * 3 + 2] + t * 2.2) % 4.0) + heroOffsetY;
          posAttr.setXYZ(i, heroOffsetX + Math.cos(ang) * rad, y, heroOffsetZ + Math.sin(ang) * rad);
        }
        posAttr.needsUpdate = true;
        const fade = t > igniteAt ? Math.max(0, 1 - (t - igniteAt) / 0.35) : Math.min(1, t / 0.25);
        (rig.tanjiroWaterDroplets.material as THREE.PointsMaterial).opacity = 0.9 * fade;
      }
    }

    rig.tanjiroWaterSprites?.forEach((sp, i) => {
      const wOn = t < igniteAt + 0.55;
      sp.visible = wOn;
      if (wOn) {
        const ang = (i / 8) * Math.PI * 2 + t * 4.1;
        sp.position.set(
          heroOffsetX + Math.cos(ang) * 2.55,
          0.9 + (i % 3) * 0.85 + heroOffsetY,
          heroOffsetZ + Math.sin(ang) * 2.55
        );
        sp.scale.setScalar(2.6);
        const fade = t > igniteAt ? Math.max(0, 1 - (t - igniteAt) / 0.55) : 0.72;
        sp.material.opacity = fade;
      }
    });

    // Phase 2: Evaporating white-gold steam burst on Water -> Sun shift!
    rig.tanjiroSteamTransition?.forEach((sp, i) => {
      const sOn = t >= igniteAt - 0.15 && t <= igniteAt + 1.05;
      sp.visible = sOn;
      if (sOn) {
        const spP = (t - (igniteAt - 0.15)) / 1.2;
        const ang = (i / 10) * Math.PI * 2 + spP * 1.4;
        const rad = 1.1 + spP * 4.8;
        sp.position.set(
          heroOffsetX + Math.cos(ang) * rad,
          0.7 + spP * 2.8 + (i % 3) * 0.4,
          heroOffsetZ + Math.sin(ang) * rad
        );
        sp.scale.setScalar(2.6 + spP * 3.6);
        sp.material.opacity = Math.sin(spP * Math.PI) * 0.78;
      }
    });

    // Sacred 12-Ray Hinokami Kagura Solar Halo Mandala behind Tanjiro
    if (rig.tanjiroSunHaloGroup) {
      const hOn = t >= igniteAt - 0.12 && t <= duration - 0.25;
      rig.tanjiroSunHaloGroup.visible = hOn;
      if (hOn) {
        rig.tanjiroSunHaloGroup.position.set(heroOffsetX, 1.65 + heroOffsetY, heroOffsetZ);
        rig.tanjiroSunHaloGroup.lookAt(
          origin.x + heroOffsetX + fwd.x * 5,
          origin.y + 1.65 + heroOffsetY,
          origin.z + heroOffsetZ + fwd.z * 5
        );
        const haloFade = t > dawnAt + 0.2 ? Math.max(0, 1 - (t - (dawnAt + 0.2)) / 1.25) : Math.min(1, (t - (igniteAt - 0.12)) / 0.35);
        const grow = 0.65 + Math.min(1, (t - (igniteAt - 0.12)) / 0.55) * 0.48;
        rig.tanjiroSunHaloGroup.scale.setScalar(grow);
        rig.tanjiroSunHaloGroup.rotation.z = t * 0.85;
        rig.tanjiroSunHaloGroup.children.forEach((c, idx) => {
          const mat = (c as THREE.Mesh).material;
          if (mat instanceof THREE.ShaderMaterial) {
            mat.uniforms.uTime.value = t * 2.4 + idx;
            mat.uniforms.uOpacity.value = 0.96 * haloFade;
          } else if (mat instanceof THREE.MeshBasicMaterial) {
            mat.opacity = (idx === 2 ? 0.55 : 0.92) * haloFade;
          }
        });
      }
    }

    // Colossal Articulated Sun Dragon soaring & diving head-first across targets!
    if (rig.tanjiroSunDragonGroup) {
      const dOn = t >= igniteAt && t <= dawnAt + 0.85;
      rig.tanjiroSunDragonGroup.visible = dOn;
      if (dOn) {
        const sweeping = t >= danceAt;
        const p = sweeping ? THREE.MathUtils.clamp((t - danceAt) / 2.05, 0, 1) : 0;
        const pos = sweeping
          ? _tmpA.set(0, 0, 0).lerp(cluster.center, Math.min(1, p * 1.25))
          : _tmpA.set(0, 0, 0);
        rig.tanjiroSunDragonGroup.position.set(
          pos.x + (sweeping ? Math.sin(p * Math.PI * 2) * 1.65 : 0),
          heroOffsetY * 0.42 + (sweeping ? Math.sin(p * Math.PI) * 1.55 : 0),
          pos.z + (sweeping ? Math.cos(p * Math.PI * 2) * 1.2 : 0)
        );
        rig.tanjiroSunDragonGroup.rotation.y = t * (sweeping ? 5.2 : 2.9);
        const fade = t > dawnAt ? Math.max(0, 1 - (t - dawnAt) / 0.85) : Math.min(1, (t - igniteAt) / 0.5);
        rig.tanjiroSunDragonGroup.scale.setScalar(0.88 + Math.min(1, (t - igniteAt) / 1.0) * 0.52);
        rig.tanjiroSunDragonGroup.traverse(obj => {
          if (obj instanceof THREE.Mesh) {
            if (obj.material instanceof THREE.ShaderMaterial) {
              obj.material.uniforms.uTime.value = t * 2.8;
              obj.material.uniforms.uOpacity.value = 0.96 * fade;
            } else if (obj.material instanceof THREE.MeshBasicMaterial) {
              obj.material.opacity = 0.86 * fade;
            }
          }
        });
      }
    }

    // Sweeping horizontal solar crescent slash arcs carving across target cluster
    rig.tanjiroSlashRings?.forEach((arc, i) => {
      const segDur = (dawnAt - danceAt) / 4;
      const fireAt = danceAt + i * segDur;
      const on = t >= fireAt && t <= fireAt + 0.85;
      arc.visible = on;
      if (on) {
        const sp = (t - fireAt) / 0.85;
        const pt = cluster.points[i % count] || cluster.center;
        arc.position.set(pt.x, 1.15 + (i % 2) * 0.35, pt.z);
        arc.rotation.z = t * 8.5 + i * 1.6;
        arc.rotation.x = Math.PI / 2 + (i % 2 === 0 ? 0.25 : -0.25);
        arc.scale.setScalar(0.65 + sp * 1.55);
        const mat = arc.material as THREE.ShaderMaterial;
        mat.uniforms.uTime.value = t * 3.8 + i;
        mat.uniforms.uOpacity.value = Math.max(0, (1 - sp) * 0.98);
      }
    });

    if (rig.tanjiroFlameRibbon) {
      const rOn = t >= danceAt - 0.15 && t <= dawnAt + 0.45;
      rig.tanjiroFlameRibbon.visible = rOn;
      if (rOn) {
        rig.tanjiroFlameRibbon.position.copy(cluster.center).setY(1.1);
        const mat = rig.tanjiroFlameRibbon.material as THREE.ShaderMaterial;
        mat.uniforms.uTime.value = t * 2.8;
        const fade = t > dawnAt - 0.4 ? Math.max(0, 1 - (t - (dawnAt - 0.4)) / 0.85) : Math.min(1, (t - (danceAt - 0.15)) / 0.4);
        mat.uniforms.uOpacity.value = 0.88 * fade;
      }
    }

    // Floating Hinokami Flame-Petals
    if (rig.tanjiroPetalEmbers) {
      const pOn = t >= igniteAt && t <= duration;
      rig.tanjiroPetalEmbers.visible = pOn;
      if (pOn) {
        const geo = rig.tanjiroPetalEmbers.geometry as THREE.BufferGeometry;
        const posAttr = geo.attributes.position as THREE.BufferAttribute;
        const seeds = geo.userData.seeds as Float32Array;
        const anchorX = t >= danceAt && t < dawnAt ? cluster.center.x : heroOffsetX;
        const anchorZ = t >= danceAt && t < dawnAt ? cluster.center.z : heroOffsetZ;
        for (let i = 0; i < posAttr.count; i++) {
          const ang = seeds[i * 3] + t * (t >= dawnAt ? 0.65 : 1.85);
          const rad = seeds[i * 3 + 1] * (t >= dawnAt ? 0.72 : 1.0);
          const y = t >= dawnAt
            ? 5.2 - ((t - dawnAt + seeds[i * 3 + 2]) % 4.5)
            : ((t * 2.1 + seeds[i * 3 + 2] * 2.4) % 5.6);
          posAttr.setXYZ(i, anchorX + Math.cos(ang) * rad, Math.max(0.15, y), anchorZ + Math.sin(ang) * rad);
        }
        posAttr.needsUpdate = true;
        const fade = t > dawnAt + 0.8 ? Math.max(0, 1 - (t - (dawnAt + 0.8)) / 0.8) : 0.92;
        (rig.tanjiroPetalEmbers.material as THREE.PointsMaterial).opacity = fade;
      }
    }

    rig.tanjiroEmberSprites?.forEach((sp, i) => {
      const on = t >= igniteAt && t <= duration;
      sp.visible = on;
      if (on) {
        const ep = (t + i * 0.18) % 1.4;
        const ang = (i / 10) * Math.PI * 2 + t * 1.4;
        sp.position.set(
          cluster.center.x * (t >= danceAt ? 1 : 0.25) + Math.cos(ang) * (2.5 + ep * 3.5),
          0.6 + ep * 4.5,
          cluster.center.z * (t >= danceAt ? 1 : 0.25) + Math.sin(ang) * (2.5 + ep * 3.5)
        );
        sp.scale.setScalar(2.4 + (i % 3) * 0.6);
        const fade = t > dawnAt ? Math.max(0, 1 - (t - dawnAt) / 1.2) : 1;
        sp.material.opacity = (1 - ep / 1.4) * 0.72 * fade;
      }
    });

    // Phase 4: Warm golden diagonal dawn sunbeams + healing warmth rings
    rig.tanjiroDawnRays?.forEach((ray, i) => {
      const rOn = t >= dawnAt - 0.1 && t <= duration;
      ray.visible = rOn;
      if (rOn) {
        const rp = (t - (dawnAt - 0.1)) / Math.max(0.2, duration - (dawnAt - 0.1));
        const ang = (i / 6) * Math.PI * 2 + 0.3 + t * 0.22;
        ray.position.set(heroOffsetX + Math.cos(ang) * 1.5, 7.2, heroOffsetZ + Math.sin(ang) * 1.5);
        (ray.material as THREE.MeshBasicMaterial).opacity = Math.sin(rp * Math.PI) * 0.28;
      }
    });
    rig.tanjiroHealRings?.forEach((hr, i) => {
      const hOn = t >= dawnAt + i * 0.2 && t <= dawnAt + 1.15 + i * 0.2;
      hr.visible = hOn;
      if (hOn) {
        const hp = (t - (dawnAt + i * 0.2)) / 1.15;
        hr.position.set(heroOffsetX, 0.12 + hp * 0.35, heroOffsetZ);
        hr.scale.setScalar(1.0 + hp * 4.2);
        (hr.material as THREE.MeshBasicMaterial).opacity = Math.max(0, (1 - hp) * 0.85);
      }
    });

    if (rig.tanjiroFlare) {
      const on = t >= danceAt && t <= dawnAt + 0.2;
      rig.tanjiroFlare.visible = on;
      if (on) {
        rig.tanjiroFlare.position.copy(cluster.center).setY(2.1);
        rig.tanjiroFlare.scale.setScalar(11.0 + Math.sin(t * 30) * 1.8);
        rig.tanjiroFlare.material.opacity = t > 4.55 ? Math.max(0, 0.92 * (1 - (t - 4.55) / 0.85)) : 0.92;
      }
    }

    rig.tanjiroScorchDecals?.forEach((sc, i) => {
      const pt = cluster.points[i];
      const on = Boolean(pt && t >= danceAt + 0.35);
      sc.visible = on;
      if (on && pt) {
        sc.position.set(pt.x, 0.08, pt.z);
        const fade = t > dawnAt ? Math.max(0, 1 - (t - dawnAt) / 1.4) : 1;
        (sc.material as THREE.MeshBasicMaterial).opacity = 0.88 * fade;
      }
    });
    return;
  }

  // =========================================================================
  // 4. MUZAN KIBUTSUJI — BLOOD MOON ECLIPSE, 9 SCYTHE WHIPS & BLACK BLOOD
  // =========================================================================
  if (rig.style === 'muzan_black_blood') {
    const t = elapsed;
    const whipsAt = 1.45;
    const shockAt = 3.55;
    const regenAt = 5.15;

    // Phase 1: Suffocating Obsidian-Burgundy Blood Moon Eclipse Sky Dome
    if (rig.muzanBloodDome) {
      const dOn = t <= duration;
      rig.muzanBloodDome.visible = dOn;
      if (dOn) {
        const dp = t < 0.7 ? t / 0.7 : t > regenAt + 0.5 ? Math.max(0, 1 - (t - (regenAt + 0.5)) / 1.15) : 1;
        (rig.muzanBloodDome.material as THREE.MeshBasicMaterial).opacity = 0.90 * dp;
      }
    }

    // Giant Glowing Crimson Blood Moon directly behind Muzan's silhouette
    if (rig.muzanBloodMoon) {
      const mOn = t <= duration;
      rig.muzanBloodMoon.visible = mOn;
      if (mOn) {
        rig.muzanBloodMoon.position.set(-fwd.x * 24, 10.5, -fwd.z * 24);
        rig.muzanBloodMoon.lookAt(origin.x + fwd.x * 6, origin.y + 2.5, origin.z + fwd.z * 6);
        const mp = t < 0.8 ? t / 0.8 : t > regenAt + 0.4 ? Math.max(0, 1 - (t - (regenAt + 0.4)) / 1.2) : 1;
        (rig.muzanBloodMoon.material as THREE.MeshBasicMaterial).opacity = 0.92 * mp;
      }
    }

    // Spreading glossy dark crimson blood pool beneath Muzan's shoes
    if (rig.muzanBloodPool) {
      const pOn = t <= duration;
      rig.muzanBloodPool.visible = pOn;
      if (pOn) {
        const bp = Math.min(1, t / 1.35);
        rig.muzanBloodPool.scale.setScalar(0.35 + bp * 1.45);
        const fade = t > regenAt + 0.6 ? Math.max(0, 1 - (t - (regenAt + 0.6)) / 1.0) : 1;
        (rig.muzanBloodPool.material as THREE.MeshBasicMaterial).opacity = 0.9 * fade;
      }
    }

    // 8 Pulsing Jagged Black-Crimson Vein Tendrils snaking across ground toward targets
    rig.muzanGroundVeins?.forEach((vein, i) => {
      const vOn = t >= 0.35 && t <= shockAt + 0.8;
      vein.visible = vOn;
      if (vOn) {
        const pt = cluster.points[i % count] || cluster.center;
        _tmpDir.copy(pt).setY(0.08);
        const dist = Math.max(1.2, _tmpDir.length());
        _tmpDir.normalize();
        vein.position.set(0, 0.08, 0);
        vein.quaternion.setFromUnitVectors(new THREE.Vector3(0, 0, 1), _tmpDir);
        const reach = THREE.MathUtils.clamp((t - 0.35) / 1.0, 0, 1);
        vein.scale.set(1.2, 1, dist * reach);
        const fade = t > shockAt ? Math.max(0, 1 - (t - shockAt) / 0.8) : 0.85 + Math.sin(t * 14 + i) * 0.12;
        (vein.material as THREE.MeshBasicMaterial).opacity = fade;
      }
    });

    // Crimson-violet blood-mist shrouding the arena
    rig.muzanMistSprites?.forEach((sp, i) => {
      const on = t <= duration - 0.25;
      sp.visible = on;
      if (on) {
        const ang = (i / 12) * Math.PI * 2 + t * 0.35;
        const rad = 2.6 + (i % 4) * 2.2;
        sp.position.set(
          cluster.center.x * 0.65 + Math.cos(ang) * rad,
          0.9 + (i % 3) * 0.72,
          cluster.center.z * 0.65 + Math.sin(ang) * rad
        );
        sp.scale.set(6.8, 4.4, 1);
        const fade = t < 0.6 ? t / 0.6 : t > regenAt ? Math.max(0, 1 - (t - regenAt) / 1.2) : 1;
        sp.material.opacity = 0.62 * fade;
      }
    });

    // 8 Eerie Floating Demonic Vertical Slit-Eyes glaring out from the blood mist!
    rig.muzanDemonEyes?.forEach((eyeGroup, i) => {
      const eOn = t >= 0.8 && t <= shockAt + 0.5;
      eyeGroup.visible = eOn;
      if (eOn) {
        const ang = (i / 8) * Math.PI * 2 + 0.35;
        const rad = 6.2 + (i % 3) * 1.8;
        eyeGroup.position.set(
          cluster.center.x * 0.5 + Math.cos(ang) * rad,
          1.8 + (i % 3) * 1.25 + Math.sin(t * 1.6 + i) * 0.22,
          cluster.center.z * 0.5 + Math.sin(ang) * rad
        );
        eyeGroup.lookAt(origin.x + cluster.center.x * 0.4, origin.y + 1.5, origin.z + cluster.center.z * 0.4);
        const blink = Math.min(1, (t - 0.8 - i * 0.08) / 0.35);
        const openScaleY = Math.max(0.01, blink * (t > shockAt ? Math.max(0, 1 - (t - shockAt) / 0.5) : 1));
        eyeGroup.scale.set(1.25, openScaleY * 1.25, 1);
        eyeGroup.children.forEach(c => {
          const mat = (c as THREE.Mesh).material as THREE.MeshBasicMaterial;
          mat.opacity = 0.92 * openScaleY;
        });
      }
    });

    // 9 Articulated Bone-Barbed Biokinesis Spine-Whips lashing out toward targets 1-by-1
    rig.muzanWhips?.forEach((whipGroup, i) => {
      const on = t >= whipsAt && t <= shockAt + 0.95;
      whipGroup.visible = on;
      if (on) {
        const target = cluster.points[i % count];
        _tmpDir.copy(target).setY(0.95);
        const dist = Math.max(1.2, _tmpDir.length());
        _tmpDir.normalize();
        const whipOrigin = _tmpA.set(0, 1.35 + heroOffsetY, 0);
        whipGroup.position.copy(whipOrigin);
        whipGroup.quaternion.setFromUnitVectors(new THREE.Vector3(0, 0, 1), _tmpDir);
        const thrash = Math.sin(t * (11 + i * 1.6) + i * 0.9) * 0.26;
        whipGroup.rotateZ(thrash);
        whipGroup.rotateX(Math.cos(t * 9.5 + i) * 0.16);
        const reach = THREE.MathUtils.clamp((t - whipsAt) / 0.58, 0, 1);
        whipGroup.scale.set(1, 1, (dist / 9.5) * reach);
        const fade = t > shockAt ? Math.max(0, 1 - (t - shockAt) / 0.95) : 0.96;
        whipGroup.traverse(obj => {
          if (obj instanceof THREE.Mesh && obj.material instanceof THREE.ShaderMaterial) {
            obj.material.uniforms.uTime.value = t * 3.0 + i * 0.6;
            obj.material.uniforms.uOpacity.value = fade;
          }
        });
      }
    });

    // Jagged Deep-Ruby/Violet Biokinetic Blood-Arcs crackling around Muzan
    rig.muzanBloodArcs?.forEach((arc, i) => {
      const aOn = t >= whipsAt - 0.1 && t <= regenAt;
      arc.visible = aOn;
      if (aOn) {
        arc.position.set(0, heroOffsetY, 0);
        arc.rotation.y = t * (4.2 + i * 1.5);
        const flicker = Math.abs(Math.sin(t * 28 + i * 2.1));
        const fade = t > shockAt + 0.6 ? Math.max(0, 1 - (t - (shockAt + 0.6)) / 1.0) : 1;
        (arc.material as THREE.MeshBasicMaterial).opacity = flicker * 0.92 * fade;
      }
    });

    rig.muzanWhipFlares?.forEach((sp, i) => {
      const pt = cluster.points[i];
      const segDur = (shockAt - whipsAt) / count;
      const hitAt = whipsAt + (i + 0.4) * segDur;
      const on = Boolean(pt && t >= hitAt && t <= hitAt + 0.8);
      sp.visible = on;
      if (on && pt) {
        const fp = (t - hitAt) / 0.8;
        sp.position.set(pt.x, 1.15, pt.z);
        sp.scale.setScalar(3.4 + fp * 4.8);
        sp.material.opacity = (1 - fp) * 0.92;
      }
    });

    // 16 Twisted Obsidian-Crimson Stalagmite Spires forming an impaling gothic crown!
    rig.muzanBloodPillars?.forEach((spike, i) => {
      const on = t >= shockAt - 0.15 && t <= duration - 0.35;
      spike.visible = on;
      if (on) {
        const pt = cluster.points[i % count];
        const ang = (i / 16) * Math.PI * 2;
        const rad = 1.45 + (i % 2) * 1.15;
        spike.position.set(pt.x + Math.cos(ang) * rad, 1.45, pt.z + Math.sin(ang) * rad);
        spike.rotation.set(Math.sin(ang) * 0.28, ang, Math.cos(ang) * 0.28);
        const rise = THREE.MathUtils.clamp((t - (shockAt - 0.15)) / 0.32, 0, 1);
        const sink = t > regenAt ? Math.max(0, 1 - (t - regenAt) / 1.0) : 1;
        spike.scale.set(1, rise * sink, 1);
      }
    });

    // 48 Anti-Gravity Crimson Blood Shard Fragments bursting upward
    rig.muzanBloodShards?.forEach((shard, i) => {
      const sOn = t >= shockAt && t <= duration - 0.3;
      shard.visible = sOn;
      if (sOn) {
        const sp = (t - shockAt) / 1.65;
        const ang = (shard.userData.ang as number) + sp * 0.65;
        const rad = (shard.userData.rad as number) + sp * 3.8;
        const y = 0.2 + sp * (shard.userData.speed as number) * 2.2;
        shard.position.set(cluster.center.x * 0.55 + Math.cos(ang) * rad, y, cluster.center.z * 0.55 + Math.sin(ang) * rad);
        shard.rotation.set(t * 6 + i, t * 5, t * 4);
        (shard.material as THREE.MeshBasicMaterial).opacity = Math.max(0, (1 - sp * 0.65) * 0.9);
      }
    });

    // GLSL Black Blood Apocalypse Shock Dome expanding across arena
    if (rig.muzanShockDome) {
      const on = t >= shockAt && t <= duration;
      rig.muzanShockDome.visible = on;
      if (on) {
        const dp = THREE.MathUtils.clamp((t - shockAt) / 1.85, 0, 1);
        rig.muzanShockDome.position.set(cluster.center.x * 0.45, 0.9, cluster.center.z * 0.45);
        rig.muzanShockDome.rotation.y = t * 1.6;
        rig.muzanShockDome.scale.setScalar(1.0 + Math.sin(dp * Math.PI * 0.5) * 6.8);
        const mat = rig.muzanShockDome.material as THREE.ShaderMaterial;
        mat.uniforms.uTime.value = t * 2.4;
        mat.uniforms.uOpacity.value = Math.max(0, (1 - dp) * 0.9);
      }
    }

    // 3 Razor-Sharp Counter-Tilted Crimson Blade Rings
    rig.muzanShockRings?.forEach((ring, i) => {
      const on = t >= shockAt + i * 0.1 && t <= duration;
      ring.visible = on;
      if (on) {
        const rp = THREE.MathUtils.clamp((t - (shockAt + i * 0.1)) / 1.6, 0, 1);
        ring.position.set(0, 0.35 + i * 0.45, 0);
        ring.rotation.z = t * (i % 2 === 0 ? 4.2 : -3.6);
        ring.scale.setScalar(1 + rp * 5.6);
        (ring.material as THREE.MeshBasicMaterial).opacity = Math.max(0, (1 - rp) * 0.92);
      }
    });

    // Phase 4: Cellular Regeneration — inward spiraling ruby motes & tightening lattice rings!
    if (rig.muzanCellMotes) {
      const cOn = t >= regenAt - 0.1 && t <= duration;
      rig.muzanCellMotes.visible = cOn;
      if (cOn) {
        const cp = THREE.MathUtils.clamp((t - (regenAt - 0.1)) / 1.3, 0, 1);
        const geo = rig.muzanCellMotes.geometry as THREE.BufferGeometry;
        const posAttr = geo.attributes.position as THREE.BufferAttribute;
        const init = geo.userData.initial as Float32Array;
        const pull = Math.pow(cp, 1.35);
        for (let i = 0; i < posAttr.count; i++) {
          const ix = init[i * 3];
          const iy = init[i * 3 + 1];
          const iz = init[i * 3 + 2];
          posAttr.setXYZ(
            i,
            THREE.MathUtils.lerp(ix, 0, pull),
            THREE.MathUtils.lerp(iy, 1.35 + heroOffsetY, pull),
            THREE.MathUtils.lerp(iz, 0, pull)
          );
        }
        posAttr.needsUpdate = true;
        (rig.muzanCellMotes.material as THREE.PointsMaterial).opacity = Math.sin(cp * Math.PI) * 0.95;
      }
    }

    rig.muzanRegenThreads?.forEach((tr, i) => {
      const rOn = t >= regenAt && t <= duration;
      tr.visible = rOn;
      if (rOn) {
        const rp = THREE.MathUtils.clamp((t - regenAt) / Math.max(0.2, duration - regenAt), 0, 1);
        tr.position.set(0, 0.7 + i * 0.36 + heroOffsetY, 0);
        tr.rotation.z = t * (i % 2 === 0 ? 5.2 : -4.4);
        tr.scale.setScalar(Math.max(0.45, 1.35 - rp * 0.7));
        (tr.material as THREE.MeshBasicMaterial).opacity = Math.sin(rp * Math.PI) * 0.88;
      }
    });

    if (rig.muzanRegenFlare) {
      const rOn = t >= regenAt && t <= duration;
      rig.muzanRegenFlare.visible = rOn;
      if (rOn) {
        const rp = (t - regenAt) / Math.max(0.1, duration - regenAt);
        rig.muzanRegenFlare.position.set(0, 1.4 + heroOffsetY, 0);
        rig.muzanRegenFlare.scale.setScalar(4.0 + Math.sin(rp * Math.PI) * 5.8);
        rig.muzanRegenFlare.material.opacity = Math.sin(rp * Math.PI) * 0.88;
      }
    }

    rig.muzanScorchDecals?.forEach((sc, i) => {
      const pt = cluster.points[i];
      const on = Boolean(pt && t >= shockAt);
      sc.visible = on;
      if (on && pt) {
        sc.position.set(pt.x, 0.08, pt.z);
        const fade = t > regenAt ? Math.max(0, 1 - (t - regenAt) / 1.3) : 1;
        (sc.material as THREE.MeshBasicMaterial).opacity = 0.88 * fade;
      }
    });
  }

  // =========================================================================
  // 5. RIMURU TEMPEST — MEGIDDO -> CIEL -> BEELZEBUTH -> VOID GOD AZATHOTH
  // =========================================================================
  if (rig.style === 'rimuru_void_azathoth') {
    const t = elapsed;
    const cielAt = 1.75;
    const vortexAt = 3.05;
    const collapseAt = 4.55;
    const restoreAt = 5.85;
    const singularityPos = _tmpA.copy(cluster.center).multiplyScalar(0.58);
    singularityPos.y = 2.55;

    // Iridescent sapphire volumetric sky dome dimming arena cleanly for prismatic contrast
    if (rig.rimuruSkyDome) {
      const domeIn = THREE.MathUtils.clamp(t / 0.85, 0, 1);
      const domeOut = t > restoreAt ? Math.max(0, 1 - (t - restoreAt) / 1.05) : 1;
      const op = domeIn * domeOut * (t >= collapseAt && t < restoreAt ? 0.9 : 0.78);
      rig.rimuruSkyDome.visible = op > 0.01;
      const sm = rig.rimuruSkyDome.material as THREE.ShaderMaterial;
      sm.uniforms.uTime.value = t * 1.15;
      sm.uniforms.uOpacity.value = op;
    }

    // Glossy liquid-azure slime mirror pool
    if (rig.rimuruSlimePool) {
      const pIn = THREE.MathUtils.clamp(t / 0.7, 0, 1);
      const pOut = t > restoreAt + 0.1 ? Math.max(0, 1 - (t - (restoreAt + 0.1)) / 0.95) : 1;
      const pOp = pIn * pOut * 0.62;
      rig.rimuruSlimePool.visible = pOp > 0.01;
      rig.rimuruSlimePool.scale.setScalar(0.35 + pIn * 0.68 + Math.sin(t * 2.8) * 0.025);
      (rig.rimuruSlimePool.material as THREE.MeshPhysicalMaterial).opacity = pOp;
    }

    // Phase 1: 24 Floating Megiddo Crystal Water Lenses + Refracted Solar-Water Laser Grid
    const lensActive = t < vortexAt + 0.35;
    rig.rimuruWaterLenses?.forEach((lens, i) => {
      lens.visible = lensActive;
      const beam = rig.rimuruMegiddoBeams?.[i];
      const lf = rig.rimuruLensFlares?.[i];
      if (!lensActive) {
        if (beam) beam.visible = false;
        if (lf) lf.visible = false;
        return;
      }

      const ringIdx = i < 12 ? 0 : 1;
      const localIdx = i % 12;
      const baseAngle = (localIdx / 12) * Math.PI * 2 + t * (ringIdx === 0 ? 0.65 : -0.48);
      const rad = ringIdx === 0 ? 4.4 : 7.8;
      const height = ringIdx === 0 ? 5.6 + Math.sin(t * 3 + i) * 0.25 : 7.4 + Math.cos(t * 2.4 + i) * 0.3;
      const lx = Math.cos(baseAngle) * rad + cluster.center.x * 0.32;
      const lz = Math.sin(baseAngle) * rad + cluster.center.z * 0.32;
      const enterP = THREE.MathUtils.clamp((t - i * 0.022) / 0.35, 0, 1);
      const fadeOut = t > vortexAt - 0.25 ? Math.max(0, 1 - (t - (vortexAt - 0.25)) / 0.6) : 1;

      lens.position.set(lx, height, lz);
      lens.scale.setScalar(Math.max(0.01, enterP * fadeOut * (1.0 + Math.sin(t * 6 + i) * 0.08)));
      const targetPt = cluster.points[i % count] || cluster.center;
      lens.lookAt(rig.group.position.x + targetPt.x, rig.group.position.y + 0.6, rig.group.position.z + targetPt.z);

      if (lf) {
        lf.visible = enterP * fadeOut > 0.05;
        lf.position.set(lx, height, lz);
        lf.scale.setScalar(1.35 + Math.sin(t * 14 + i) * 0.35);
        lf.material.opacity = enterP * fadeOut * 0.78;
      }

      if (beam) {
        const fireOn = t >= 0.32 && t <= vortexAt + 0.1;
        beam.visible = fireOn;
        if (fireOn) {
          _tmpB.set(targetPt.x, 0.2, targetPt.z);
          _tmpDir.set(_tmpB.x - lx, _tmpB.y - height, _tmpB.z - lz);
          const dist = Math.max(0.1, _tmpDir.length());
          _tmpDir.divideScalar(dist);
          beam.position.set(lx, height, lz);
          beam.quaternion.setFromUnitVectors(_upAxis, _tmpDir);
          const pulse = 0.6 + 0.4 * Math.sin(t * 36 + i * 2.1);
          beam.scale.set(0.65 + pulse * 0.55, dist, 0.65 + pulse * 0.55);
          (beam.material as THREE.MeshBasicMaterial).opacity = fadeOut * (0.48 + 0.45 * pulse);
        }
      }
    });

    // Ground steam sprites rising from Megiddo laser strikes
    rig.rimuruSteamSprites?.forEach((sp, i) => {
      const on = t >= 0.38 && t <= vortexAt + 0.6;
      sp.visible = on;
      if (on) {
        const pt = cluster.points[i % count] || cluster.center;
        const life = ((t * 1.4 + i * 0.19) % 1);
        const ang = i * 1.7 + t * 0.4;
        sp.position.set(pt.x + Math.cos(ang) * (0.4 + life * 1.6), 0.3 + life * 2.6, pt.z + Math.sin(ang) * (0.4 + life * 1.6));
        sp.scale.setScalar(1.4 + life * 2.8);
        sp.material.opacity = Math.sin(life * Math.PI) * 0.42;
      }
    });

    // Phase 2: 5 Interlocking Golden-Cyan Ciel Sacred Geometry Astrolabe Rings
    const cielOn = t >= cielAt - 0.35 && t <= collapseAt + 0.8;
    rig.rimuruCielRings?.forEach((ring, i) => {
      ring.visible = cielOn;
      if (!cielOn) return;
      const inP = THREE.MathUtils.clamp((t - (cielAt - 0.35 + i * 0.08)) / 0.45, 0, 1);
      const outP = t > collapseAt ? Math.max(0, 1 - (t - collapseAt) / 0.78) : 1;
      const sc = inP * outP * (1.0 + (t >= collapseAt ? (t - collapseAt) * 1.8 : 0));
      ring.position.set(heroOffsetX, 1.55 + heroOffsetY + (i === 4 ? -0.45 : 0), heroOffsetZ);
      if (i === 0) {
        ring.rotation.set(0, Math.atan2(fwd.x, fwd.z), t * 1.45);
      } else if (i === 1) {
        ring.rotation.set(Math.PI * 0.38, t * -1.2, t * 0.85);
      } else if (i === 2) {
        ring.rotation.set(-Math.PI * 0.36, t * 1.1, t * -1.05);
      } else if (i === 3) {
        ring.rotation.set(0, Math.atan2(fwd.x, fwd.z), t * -2.6);
      } else {
        ring.position.set(heroOffsetX, 0.14, heroOffsetZ);
        ring.rotation.set(-Math.PI / 2, 0, t * 0.9);
      }
      ring.scale.setScalar(Math.max(0.01, sc));
      (ring.material as THREE.MeshBasicMaterial).opacity = inP * outP * (i === 4 ? 0.65 : 0.88);
    });

    // Articulated True Dragon / Demon Lord Wings (unfold at Ciel reveal, fold cleanly at restore!)
    if (rig.rimuruWingLeft && rig.rimuruWingRight) {
      const wingsOn = t >= cielAt - 0.25 && t <= duration - 0.15;
      rig.rimuruWingLeft.visible = wingsOn;
      rig.rimuruWingRight.visible = wingsOn;
      if (wingsOn) {
        const openP = THREE.MathUtils.clamp((t - (cielAt - 0.25)) / 0.55, 0, 1);
        const closeP = t > restoreAt ? Math.max(0, 1 - (t - restoreAt) / 0.85) : 1;
        const spread = openP * closeP;
        const flap = Math.sin(t * 5.2) * 0.16;
        const wingX = heroOffsetX - fwd.x * 0.28;
        const wingZ = heroOffsetZ - fwd.z * 0.28;
        const baseYaw = Math.atan2(fwd.x, fwd.z);
        rig.rimuruWingLeft.position.set(wingX, 1.38 + heroOffsetY, wingZ);
        rig.rimuruWingRight.position.set(wingX, 1.38 + heroOffsetY, wingZ);
        rig.rimuruWingLeft.rotation.set(0.08, baseYaw + 0.22 + flap, 0);
        rig.rimuruWingRight.rotation.set(0.08, baseYaw - 0.22 - flap, 0);
        rig.rimuruWingLeft.scale.setScalar(Math.max(0.01, spread * 1.18));
        rig.rimuruWingRight.scale.setScalar(Math.max(0.01, spread * 1.18));
      }
    }

    // Phase 3: Gluttonous King Beelzebuth Singularity & Devour Tendrils
    if (rig.rimuruBeelzebuthGroup) {
      const vOn = t >= vortexAt && t <= collapseAt + 0.18;
      rig.rimuruBeelzebuthGroup.visible = vOn;
      if (vOn) {
        const vp = THREE.MathUtils.clamp((t - vortexAt) / (collapseAt - vortexAt), 0, 1);
        // Dramatic compression crunch right before collapseAt (split-second silence!)
        const crunch = t >= collapseAt - 0.2 ? Math.max(0.18, 1 - ((t - (collapseAt - 0.2)) / 0.2) * 0.82) : 1;
        const grow = THREE.MathUtils.clamp(vp * 2.2, 0, 1) * crunch;
        rig.rimuruBeelzebuthGroup.position.copy(singularityPos);
        rig.rimuruBeelzebuthGroup.rotation.y = t * 1.9;
        rig.rimuruBeelzebuthGroup.scale.setScalar(Math.max(0.01, grow * 1.25));

        if (rig.rimuruBeelzebuthCore) {
          const cm = rig.rimuruBeelzebuthCore.material as THREE.ShaderMaterial;
          if (cm.uniforms?.uTime) cm.uniforms.uTime.value = t * 2.2;
          if (cm.uniforms?.uOpacity) cm.uniforms.uOpacity.value = Math.min(0.95, vp * 2.2) * crunch;
        }
        if (rig.rimuruAccretionDisk) {
          rig.rimuruAccretionDisk.rotation.z = t * 4.2;
          const dm = rig.rimuruAccretionDisk.material as THREE.ShaderMaterial;
          if (dm.uniforms?.uTime) dm.uniforms.uTime.value = t * 2.4;
          if (dm.uniforms?.uOpacity) dm.uniforms.uOpacity.value = Math.min(0.92, vp * 2.0) * crunch;
        }
        if (rig.rimuruVortexFunnel) {
          rig.rimuruVortexFunnel.rotation.y = -t * 5.0;
          const vm = rig.rimuruVortexFunnel.material as THREE.ShaderMaterial;
          if (vm.uniforms?.uTime) vm.uniforms.uTime.value = t * 2.6;
          if (vm.uniforms?.uOpacity) vm.uniforms.uOpacity.value = Math.min(0.82, vp * 1.8) * crunch;
        }
        rig.rimuruDevourTendrils?.forEach((td, i) => {
          td.rotation.z = Math.sin(t * 6.5 + i) * 0.35;
          td.rotation.x = Math.cos(t * 4.8 + i) * 0.25;
          (td.material as THREE.MeshBasicMaterial).opacity = Math.min(0.92, vp * 1.8) * crunch;
        });
      }
    }

    if (rig.rimuruBeelzebuthHalo) {
      const vOn = t >= vortexAt && t <= collapseAt + 0.18;
      rig.rimuruBeelzebuthHalo.visible = vOn;
      if (vOn) {
        const vp = THREE.MathUtils.clamp((t - vortexAt) / (collapseAt - vortexAt), 0, 1);
        rig.rimuruBeelzebuthHalo.position.copy(singularityPos);
        rig.rimuruBeelzebuthHalo.scale.setScalar(4.8 + Math.sin(t * 14) * 0.65 + vp * 3.5);
        rig.rimuruBeelzebuthHalo.material.opacity = Math.sin(vp * Math.PI) * 0.86;
      }
    }

    // 42 Inward-Spiraling Mana Devour Motes converging into Beelzebuth
    if (rig.rimuruDevourMotes) {
      const mOn = t >= vortexAt && t <= collapseAt;
      rig.rimuruDevourMotes.visible = mOn;
      if (mOn) {
        const mp = THREE.MathUtils.clamp((t - vortexAt) / (collapseAt - vortexAt), 0, 1);
        const geo = rig.rimuruDevourMotes.geometry as THREE.BufferGeometry;
        const pos = geo.attributes.position as THREE.BufferAttribute;
        const seeds = geo.userData.seeds as Float32Array;
        for (let i = 0; i < pos.count; i++) {
          const ang = seeds[i * 3] + t * (2.6 + mp * 4.5);
          const rad = seeds[i * 3 + 1] * (1 - mp * 0.88);
          const y = THREE.MathUtils.lerp(seeds[i * 3 + 2] + 2.2, singularityPos.y, mp * 0.92);
          pos.setXYZ(i, singularityPos.x + Math.cos(ang) * rad, y, singularityPos.z + Math.sin(ang) * rad);
        }
        pos.needsUpdate = true;
        (rig.rimuruDevourMotes.material as THREE.PointsMaterial).opacity = Math.sin(mp * Math.PI) * 0.95;
      }
    }

    // Phase 4: Void God Azathoth — Turn Zero Imaginary Collapse Supernova
    if (rig.rimuruNihilityDome) {
      const nOn = t >= collapseAt && t <= duration;
      rig.rimuruNihilityDome.visible = nOn;
      if (nOn) {
        const np = THREE.MathUtils.clamp((t - collapseAt) / 1.55, 0, 1);
        rig.rimuruNihilityDome.position.copy(singularityPos);
        rig.rimuruNihilityDome.rotation.y = t * 2.1;
        rig.rimuruNihilityDome.scale.setScalar(0.6 + Math.sin(np * Math.PI * 0.5) * 6.8);
        const nm = rig.rimuruNihilityDome.material as THREE.ShaderMaterial;
        if (nm.uniforms?.uTime) nm.uniforms.uTime.value = t * 3.0;
        if (nm.uniforms?.uOpacity) nm.uniforms.uOpacity.value = Math.max(0, (1 - np) * 0.94);
      }
    }

    if (rig.rimuruCraterDecal) {
      const cOn = t >= collapseAt - 0.05 && t <= duration;
      rig.rimuruCraterDecal.visible = cOn;
      if (cOn) {
        const cp = THREE.MathUtils.clamp((t - collapseAt) / 1.85, 0, 1);
        rig.rimuruCraterDecal.position.set(singularityPos.x, 0.08, singularityPos.z);
        rig.rimuruCraterDecal.scale.setScalar(0.45 + Math.min(1, cp * 3.2) * 0.72);
        (rig.rimuruCraterDecal.material as THREE.MeshBasicMaterial).opacity = Math.max(0, (1 - cp * 0.85) * 0.92);
      }
    }

    // 3 Counter-Tilted Volumetric Shock Rings
    rig.rimuruShockRings?.forEach((sr, i) => {
      const sOn = t >= collapseAt + i * 0.08 && t <= duration;
      sr.visible = sOn;
      if (sOn) {
        const rp = THREE.MathUtils.clamp((t - (collapseAt + i * 0.08)) / 1.35, 0, 1);
        sr.position.copy(singularityPos);
        sr.rotation.z = t * (i % 2 === 0 ? 4.8 : -4.2);
        sr.scale.setScalar(0.8 + rp * 6.2);
        const rm = sr.material as THREE.ShaderMaterial;
        rm.uniforms.uTime.value = t * 3.5 + i;
        rm.uniforms.uOpacity.value = Math.max(0, (1 - rp) * 0.94);
      }
    });

    // 10 Jagged Veldora Black Lightning Arcs erupting from Turn-Zero Collapse
    rig.rimuruBlackLightning?.forEach((bolt, i) => {
      const bOn = t >= collapseAt && t <= restoreAt + 0.25;
      bolt.visible = bOn;
      if (bOn) {
        const bp = THREE.MathUtils.clamp((t - collapseAt) / 1.45, 0, 1);
        const flicker = Math.sin(t * 58 + i * 3.7) > -0.25 ? 1 : 0.25;
        bolt.position.set(singularityPos.x, 0, singularityPos.z);
        bolt.rotation.y = Math.floor(t * 14) * 0.4 + i * 0.1;
        bolt.scale.setScalar(0.9 + bp * 0.45);
        (bolt.material as THREE.MeshBasicMaterial).opacity = Math.max(0, (1 - bp) * 0.96 * flicker);
      }
    });

    // 28 Turn-Zero Octahedral Nihility Crystals blasting outward
    rig.rimuruNihilityShards?.forEach((sh, i) => {
      const shOn = t >= collapseAt && t <= duration;
      sh.visible = shOn;
      if (shOn) {
        const sp = THREE.MathUtils.clamp((t - collapseAt) / 1.8, 0, 1);
        const dir = sh.userData.dir as THREE.Vector3;
        const speed = sh.userData.speed as number;
        sh.position.set(
          singularityPos.x + dir.x * speed * sp,
          Math.max(0.25, singularityPos.y + dir.y * speed * sp - 1.6 * sp * sp),
          singularityPos.z + dir.z * speed * sp
        );
        sh.rotation.set(t * 4.5 + i, t * 3.6, i);
        (sh.material as THREE.MeshPhysicalMaterial).opacity = Math.max(0, (1 - sp * 0.85) * 0.92);
      }
    });

    // Blinding central white-gold collapse flare
    if (rig.rimuruCollapseFlare) {
      const fOn = t >= collapseAt - 0.12 && t <= restoreAt + 0.1;
      rig.rimuruCollapseFlare.visible = fOn;
      if (fOn) {
        const fp = THREE.MathUtils.clamp((t - (collapseAt - 0.12)) / 1.15, 0, 1);
        rig.rimuruCollapseFlare.position.copy(singularityPos);
        rig.rimuruCollapseFlare.scale.setScalar(5.5 + Math.sin(fp * Math.PI) * 14.5);
        rig.rimuruCollapseFlare.material.opacity = Math.sin(fp * Math.PI) * 0.96;
      }
    }

    // Phase 5: Adorable Hyper-Glossy Companion Slime Rimuru + Healing Mana Rings (+40 HP)
    if (rig.rimuruSlimeCompanion) {
      const cOn = t >= restoreAt - 0.1 && t <= duration;
      rig.rimuruSlimeCompanion.visible = cOn;
      if (cOn) {
        const cp = THREE.MathUtils.clamp((t - (restoreAt - 0.1)) / 0.35, 0, 1);
        const bounce = Math.abs(Math.sin((t - restoreAt) * 7.5));
        const sideX = heroOffsetX + right.x * 1.15;
        const sideZ = heroOffsetZ + right.z * 1.15;
        rig.rimuruSlimeCompanion.position.set(sideX, bounce * 0.38, sideZ);
        rig.rimuruSlimeCompanion.rotation.y = Math.atan2(fwd.x, fwd.z);
        const squash = 1.0 + Math.sin((t - restoreAt) * 15) * 0.12;
        rig.rimuruSlimeCompanion.scale.set(cp * squash, cp * (2 - squash), cp * squash);
      }
    }

    rig.rimuruHealRings?.forEach((hr, i) => {
      const hOn = t >= restoreAt && t <= duration;
      hr.visible = hOn;
      if (hOn) {
        const hp = THREE.MathUtils.clamp((t - (restoreAt + i * 0.18)) / 0.95, 0, 1);
        hr.position.set(heroOffsetX, 0.25 + hp * 2.6, heroOffsetZ);
        hr.scale.setScalar(0.85 + hp * 1.45);
        (hr.material as THREE.MeshBasicMaterial).opacity = hp > 0 ? Math.sin(hp * Math.PI) * 0.85 : 0;
      }
    });

    // Ground crystalline decals beneath hit enemies
    rig.rimuruScorchDecals?.forEach((sc, i) => {
      const pt = cluster.points[i];
      const on = Boolean(pt && t >= collapseAt);
      sc.visible = on;
      if (on && pt) {
        sc.position.set(pt.x, 0.08, pt.z);
        const fade = t > restoreAt ? Math.max(0, 1 - (t - restoreAt) / 1.05) : 1;
        (sc.material as THREE.MeshBasicMaterial).opacity = 0.82 * fade;
      }
    });

    // Upgraded Rimuru FX: 6 floating golden hexagonal Ciel rune pillars
    rig.rimuruCielPillars?.forEach((p, i) => {
      const on = t >= cielAt - 0.15 && t <= collapseAt + 0.35;
      p.visible = on;
      if (on) {
        const inP = THREE.MathUtils.clamp((t - (cielAt - 0.15)) / 0.55, 0, 1);
        const outP = t > collapseAt ? Math.max(0, 1 - (t - collapseAt) / 0.35) : 1;
        const a = (i / 6) * Math.PI * 2 + t * 0.72;
        p.position.set(
          heroOffsetX + Math.cos(a) * 3.8,
          2.0 + Math.sin(t * 3.4 + i) * 0.35,
          heroOffsetZ + Math.sin(a) * 3.8
        );
        p.rotation.y = -a;
        p.scale.set(inP, inP * (0.85 + Math.sin(t * 5 + i) * 0.15), inP);
        (p.material as THREE.MeshPhysicalMaterial).opacity = 0.84 * inP * outP;
      }
    });

    // Upgraded Rimuru FX: Double-Helix Chromatic Aura Ribbons
    rig.rimuruHelixRibbons?.forEach((rib, i) => {
      const on = t >= 0.4 && t <= collapseAt + 0.4;
      rib.visible = on;
      if (on) {
        const fade = t > collapseAt ? Math.max(0, 1 - (t - collapseAt) / 0.4) : Math.min(1, t / 0.6);
        rib.position.set(heroOffsetX, heroOffsetY, heroOffsetZ);
        rib.rotation.y = t * (i === 0 ? 1.85 : -1.85);
        (rib.material as THREE.MeshBasicMaterial).opacity = 0.68 * fade;
      }
    });

    // Upgraded Rimuru FX: Expanding Galactic Nebula Shock Disc during Collapse
    if (rig.rimuruNebulaDisc) {
      const nOn = t >= collapseAt - 0.08 && t <= duration;
      rig.rimuruNebulaDisc.visible = nOn;
      if (nOn) {
        const np = THREE.MathUtils.clamp((t - (collapseAt - 0.08)) / 1.8, 0, 1);
        rig.rimuruNebulaDisc.position.set(singularityPos.x, 0.22, singularityPos.z);
        rig.rimuruNebulaDisc.scale.setScalar(0.55 + Math.pow(np, 0.48) * 3.2);
        const nm = rig.rimuruNebulaDisc.material as THREE.ShaderMaterial;
        nm.uniforms.uTime.value = t * 2.4;
        nm.uniforms.uOpacity.value = Math.max(0, (1 - np * 0.88) * 0.88);
      }
    }
  }

  // =========================================================================
  // 6. SUNG JIN-WOO — SHADOW MONARCH: ARISE (7.2s)
  // =========================================================================
  if (rig.style === 'jinwoo_shadow_monarch') {
    const t = elapsed;
    const ariseAt = 1.75;
    const blitzAt = 3.45;
    const domainAt = 5.25;
    const finishAt = 6.25;
    const domainCenter = _tmpB.copy(cluster.center).setY(2.2);

    // Volumetric Abyssal Sky Dome darkening into Monarch's Night
    if (rig.jinwooSkyDome) {
      rig.jinwooSkyDome.visible = true;
      const skyOp = t < 0.8 ? (t / 0.8) * 0.86 : t > finishAt ? Math.max(0, (1 - (t - finishAt) / 0.95) * 0.86) : 0.86;
      const sm = rig.jinwooSkyDome.material as THREE.ShaderMaterial;
      sm.uniforms.uTime.value = t * 1.1;
      sm.uniforms.uOpacity.value = skyOp;
    }

    // Rippling Liquid Shadow Sea beneath hero & legion
    if (rig.jinwooShadowSea) {
      rig.jinwooShadowSea.visible = true;
      const seaMat = rig.jinwooShadowSea.material as THREE.ShaderMaterial;
      seaMat.uniforms.uTime.value = t * (t >= domainAt ? 2.4 : 1.05);
      const seaScale = THREE.MathUtils.clamp(t / 1.4, 0.05, 1.15) * (t >= domainAt ? 1.32 : 1.0);
      rig.jinwooShadowSea.scale.setScalar(seaScale);
      const fade = t > finishAt ? Math.max(0, 1 - (t - finishAt) / 0.95) : 1;
      seaMat.uniforms.uOpacity.value = 0.86 * fade;
    }

    // 3 Ice-Blue Solo Leveling System Alert Windows
    const panelTimes: Array<[number, number]> = [
      [0.12, 1.95],
      [1.75, 3.6],
      [6.15, duration],
    ];
    rig.jinwooSystemPanels?.forEach((panel, i) => {
      const [s0, s1] = panelTimes[i];
      const on = t >= s0 && t <= s1;
      panel.visible = on;
      if (on) {
        const localP = THREE.MathUtils.clamp((t - s0) / Math.max(0.01, s1 - s0), 0, 1);
        const pop = Math.min(1, localP * 5.2);
        const outFade = localP > 0.78 ? Math.max(0, (1 - localP) / 0.22) : 1;
        const sideShift = i === 0 ? -1.9 : i === 1 ? 0 : 1.85;
        panel.position.set(
          heroOffsetX + fwd.x * 2.8 + right.x * sideShift,
          2.6 + (i === 1 ? 0.55 : 0.05) + Math.sin(t * 2.6 + i) * 0.08,
          heroOffsetZ + fwd.z * 2.8 + right.z * sideShift
        );
        panel.rotation.y = Math.atan2(-fwd.x, -fwd.z) + (i - 1) * -0.18;
        panel.scale.set(0.7 + pop * 0.35, 0.7 + pop * 0.35, 1);
        (panel.material as THREE.MeshBasicMaterial).opacity = Math.min(0.95, pop * 0.95) * outFade;
      }
    });

    // 7 Sculpted Shadow Soldiers: Rise -> Charge/Blitz -> V-Formation Guard
    rig.jinwooSoldiers?.forEach((soldier, idx) => {
      const stagger = idx * 0.14;
      const soldierOn = t >= ariseAt - 0.15 + stagger * 0.6;
      soldier.group.visible = soldierOn;
      if (!soldierOn) return;

      const emergence = THREE.MathUtils.clamp((t - (ariseAt - 0.05 + stagger)) / 0.85, 0, 1);
      const basePosX = heroOffsetX + right.x * soldier.formationOffset.x + fwd.x * soldier.formationOffset.z;
      const basePosZ = heroOffsetZ + right.z * soldier.formationOffset.x + fwd.z * soldier.formationOffset.z;

      let px = basePosX;
      let pz = basePosZ;
      let moveSpd = 0;
      let atkPulse = 0;
      let lookX = basePosX + fwd.x * 8;
      let lookZ = basePosZ + fwd.z * 8;

      if (t >= blitzAt && t < finishAt) {
        // Charge & surround enemies during Phase 3 blitz!
        const targetPt = cluster.points[idx % count];
        const bp = THREE.MathUtils.clamp((t - blitzAt) / 0.95, 0, 1);
        const orbitAng = t * (idx % 2 === 0 ? 1.8 : -1.8) + idx * ((Math.PI * 2) / 7);
        const tx = targetPt.x + Math.cos(orbitAng) * (soldier.role === 'tusk' ? 4.4 : 2.1);
        const tz = targetPt.z + Math.sin(orbitAng) * (soldier.role === 'tusk' ? 4.4 : 2.1);
        px = THREE.MathUtils.lerp(basePosX, tx, Math.pow(bp, 0.72));
        pz = THREE.MathUtils.lerp(basePosZ, tz, Math.pow(bp, 0.72));
        lookX = targetPt.x;
        lookZ = targetPt.z;
        moveSpd = bp < 0.85 ? 1.0 : 0.35;
        atkPulse = ((t - blitzAt) * 1.9 + idx * 0.31) % 1;
      } else if (t >= finishAt) {
        // Snap back into proud Sovereign V-formation flanking Jin-Woo
        const fp = THREE.MathUtils.clamp((t - finishAt) / 0.65, 0, 1);
        const smooth = fp * fp * (3 - 2 * fp);
        const targetPt = cluster.points[idx % count];
        px = THREE.MathUtils.lerp(targetPt.x, basePosX, smooth);
        pz = THREE.MathUtils.lerp(targetPt.z, basePosZ, smooth);
        moveSpd = 1 - smooth;
      }

      soldier.group.position.set(px, 0, pz);
      soldier.group.rotation.y = Math.atan2(lookX - px, lookZ - pz);
      animateShadowSoldier(soldier, t, emergence, emergence, moveSpd, atkPulse);
    });

    // Ruler's Authority concentric telekinetic rings
    rig.jinwooRulerRings?.forEach((rr, i) => {
      const rOn = t >= 0.35 && t <= finishAt;
      rr.visible = rOn;
      if (rOn) {
        const pulse = (t * 0.9 + i * 0.25) % 1;
        const sc = 0.8 + pulse * (t >= domainAt ? 4.6 : 2.6);
        rr.position.set(heroOffsetX, 0.22 + i * 0.38 + (t >= blitzAt ? 0.5 : 0), heroOffsetZ);
        rr.scale.setScalar(sc);
        (rr.material as THREE.MeshBasicMaterial).opacity = (1 - pulse) * (t >= blitzAt ? 0.78 : 0.48);
      }
    });

    // Monarch's Domain Detonation Dome
    if (rig.jinwooDomainDome) {
      const dOn = t >= domainAt && t <= finishAt + 0.55;
      rig.jinwooDomainDome.visible = dOn;
      if (dOn) {
        const dp = THREE.MathUtils.clamp((t - domainAt) / 1.15, 0, 1);
        rig.jinwooDomainDome.position.copy(domainCenter);
        rig.jinwooDomainDome.scale.setScalar(0.85 + Math.pow(dp, 0.55) * 6.2);
        const dMat = rig.jinwooDomainDome.material as THREE.ShaderMaterial;
        dMat.uniforms.uTime.value = t * 2.8;
        dMat.uniforms.uOpacity.value = Math.max(0, (1 - dp * 0.88) * 0.88);
      }
    }

    // 3 Expanding Volumetric Shock Rings
    rig.jinwooShockRings?.forEach((sr, i) => {
      const sOn = t >= domainAt + i * 0.08 && t <= finishAt + 0.4;
      sr.visible = sOn;
      if (sOn) {
        const sp = THREE.MathUtils.clamp((t - (domainAt + i * 0.08)) / 1.05, 0, 1);
        sr.position.copy(domainCenter);
        sr.scale.setScalar(0.9 + sp * (8.4 + i * 1.8));
        const rm = sr.material as THREE.ShaderMaterial;
        rm.uniforms.uTime.value = t * 3.4 + i;
        rm.uniforms.uOpacity.value = Math.max(0, (1 - sp) * 0.94);
      }
    });

    if (rig.jinwooCraterDecal) {
      const cOn = t >= domainAt - 0.05 && t <= duration;
      rig.jinwooCraterDecal.visible = cOn;
      if (cOn) {
        const cp = THREE.MathUtils.clamp((t - domainAt) / 1.85, 0, 1);
        rig.jinwooCraterDecal.position.set(domainCenter.x, 0.08, domainCenter.z);
        rig.jinwooCraterDecal.scale.setScalar(0.5 + Math.min(1, cp * 3.5) * 0.7);
        (rig.jinwooCraterDecal.material as THREE.MeshBasicMaterial).opacity = Math.max(0, (1 - cp * 0.8) * 0.92);
      }
    }

    rig.jinwooMistSprites?.forEach((sp, i) => {
      const mOn = t >= ariseAt - 0.2 && t <= duration;
      sp.visible = mOn;
      if (mOn) {
        const life = (t * 0.75 + i * 0.19) % 1;
        const a = (i / 16) * Math.PI * 2 + t * 0.35;
        const rad = 2.8 + (i % 4) * 2.2 + life * 3.0;
        sp.position.set(heroOffsetX + Math.cos(a) * rad, 0.45 + life * 2.4, heroOffsetZ + Math.sin(a) * rad);
        sp.scale.setScalar(2.6 + life * 3.4);
        const fade = t > finishAt ? Math.max(0, (duration - t) / 0.95) : 1;
        sp.material.opacity = Math.sin(life * Math.PI) * 0.48 * fade;
      }
    });

    // 12 Jagged Violet & Ice-Blue Shadow Lightning Arcs
    rig.jinwooLightningArcs?.forEach((bolt, i) => {
      const bOn = (t >= ariseAt && t < finishAt + 0.35);
      bolt.visible = bOn;
      if (bOn) {
        const activePeak = t >= domainAt ? 1.0 : t >= blitzAt ? 0.65 : 0.45;
        const flicker = Math.sin(t * 52 + i * 4.1) > -0.25 ? 1 : 0.2;
        const fade = t > finishAt ? Math.max(0, 1 - (t - finishAt) / 0.35) : 1;
        bolt.position.set(t >= domainAt ? domainCenter.x : heroOffsetX, 0, t >= domainAt ? domainCenter.z : heroOffsetZ);
        bolt.rotation.y = Math.floor(t * 10) * 0.35 + i * 0.08;
        bolt.scale.setScalar(t >= domainAt ? 1.25 : 0.82);
        (bolt.material as THREE.MeshBasicMaterial).opacity = activePeak * flicker * fade;
      }
    });

    // 36 Obsidian Shadow Ash Shards exploding outward at Domain Detonation
    rig.jinwooAshShards?.forEach((sh, i) => {
      const shOn = t >= domainAt && t <= duration;
      sh.visible = shOn;
      if (shOn) {
        const sp = THREE.MathUtils.clamp((t - domainAt) / 1.75, 0, 1);
        const dir = sh.userData.dir as THREE.Vector3;
        const speed = sh.userData.speed as number;
        sh.position.set(
          domainCenter.x + dir.x * speed * sp,
          Math.max(0.25, domainCenter.y + dir.y * speed * sp - 1.5 * sp * sp),
          domainCenter.z + dir.z * speed * sp
        );
        sh.rotation.set(t * 4.2 + i, t * 3.1, i);
        (sh.material as THREE.MeshBasicMaterial).opacity = Math.max(0, (1 - sp * 0.9) * 0.9);
      }
    });

    if (rig.jinwooDomainFlare) {
      const fOn = t >= domainAt - 0.1 && t <= finishAt + 0.1;
      rig.jinwooDomainFlare.visible = fOn;
      if (fOn) {
        const fp = THREE.MathUtils.clamp((t - (domainAt - 0.1)) / 1.05, 0, 1);
        rig.jinwooDomainFlare.position.copy(domainCenter);
        rig.jinwooDomainFlare.scale.setScalar(5.0 + Math.sin(fp * Math.PI) * 14.0);
        rig.jinwooDomainFlare.material.opacity = Math.sin(fp * Math.PI) * 0.92;
      }
    }

    rig.jinwooScorchDecals?.forEach((sc, i) => {
      const pt = cluster.points[i];
      const on = Boolean(pt && t >= domainAt);
      sc.visible = on;
      if (on && pt) {
        sc.position.set(pt.x, 0.08, pt.z);
        const fade = t > finishAt ? Math.max(0, 1 - (t - finishAt) / 0.95) : 1;
        (sc.material as THREE.MeshBasicMaterial).opacity = 0.85 * fade;
      }
    });
  }
}
