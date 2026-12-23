import * as THREE from 'three';
import {
  createEnergyBeamMaterial,
  createFresnelCageMaterial,
  createJaggedLightningGeometry,
  createRadialGlowTexture,
  createSoftSmokeTexture,
  createSolarPlasmaMaterial,
  createVortexFunnelMaterial,
} from './realisticVfxShaders';

export type Batch2Style =
  | 'solar_flare'
  | 'infinite_mass_punch'
  | 'bifrost_god_blast'
  | 'proton_cannon'
  | 'mirror_dimension';

export interface Batch2PropRig {
  style: Batch2Style;
  group: THREE.Group;
  dispose: () => void;
  // Superman: Orbital Heat-Vision Sweep & Aerial Solar Flare
  heatBeamLeft?: THREE.Mesh;
  heatBeamRight?: THREE.Mesh;
  heatBeamLeftOuter?: THREE.Mesh;
  heatBeamRightOuter?: THREE.Mesh;
  heatEyeFlareL?: THREE.Sprite;
  heatEyeFlareR?: THREE.Sprite;
  heatImpactFlare?: THREE.Sprite;
  heatScorchRings?: THREE.Mesh[];
  solarCore?: THREE.Mesh;
  solarDome?: THREE.Mesh;
  solarFlareHalo?: THREE.Sprite;
  solarRings?: THREE.Mesh[];
  solarSpikes?: THREE.Mesh[];
  // The Flash: Speed Force Tornado (multi-layer GLSL funnel + jagged lightning + dust cloud + rock debris)
  speedVortexRings?: THREE.Mesh[];
  tornadoCore?: THREE.Mesh;
  tornadoOuter?: THREE.Mesh;
  tornadoDustSprites?: THREE.Sprite[];
  tornadoArcs?: THREE.Mesh[];
  flashAfterimages?: THREE.Mesh[];
  spatialShards?: THREE.Mesh[];
  machRing?: THREE.Mesh;
  // Thor: Bifrost God Blast (stormcloud sprites + volumetric GLSL rainbow Bifrost + jagged 3D lightning + boiling thunder dome + flares + scorch + debris)
  stormCrown?: THREE.Group;
  bifrostStormSprites?: THREE.Sprite[];
  bifrostSkyFlare?: THREE.Sprite;
  bifrostGroundFlare?: THREE.Sprite;
  bifrostLayers?: THREE.Mesh[];
  lightningBolts?: THREE.Mesh[];
  thunderDome?: THREE.Mesh;
  bifrostScorch?: THREE.Mesh;
  bifrostDebris?: THREE.Mesh[];
  // Iron Man: Proton Cannon & Unibeam (multi-part PBR cannon + reticles + GLSL proton beam + flares + boiling supernova + scorch)
  protonCannon?: THREE.Group;
  cannonCoils?: THREE.Mesh[];
  targetReticle?: THREE.Group;
  protonBeamGroup?: THREE.Group;
  protonMuzzleFlare?: THREE.Sprite;
  protonImpactFlare?: THREE.Sprite;
  protonExplosion?: THREE.Mesh;
  protonScorch?: THREE.Mesh;
  // Doctor Strange: Mirror Dimension & Crimson Bands (twin Eldritch Mandalas + flares + Fresnel glass dome + mirror shards + Cyttorak bands + GLSL Agamotto Eye & beam)
  mandalaLeft?: THREE.Group;
  mandalaRight?: THREE.Group;
  mandalaFlareL?: THREE.Sprite;
  mandalaFlareR?: THREE.Sprite;
  mirrorCageDome?: THREE.Mesh;
  mirrorShards?: Array<{ mesh: THREE.Mesh; angle: number; radius: number; baseY: number }>;
  crimsonBands?: THREE.Mesh[];
  agamottoBeam?: THREE.Mesh;
  agamottoEye?: THREE.Group;
  agamottoCore?: THREE.Mesh;
}

const _tmpVec = new THREE.Vector3();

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

const _upAxis = new THREE.Vector3(0, 1, 0);
const _eyeL = new THREE.Vector3();
const _eyeR = new THREE.Vector3();
const _segDir = new THREE.Vector3();
const _segQuat = new THREE.Quaternion();
const _tCenter = new THREE.Vector3();
const _tLocal = new THREE.Vector3();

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
  const center = fwd.clone().multiplyScalar(8.5);
  const pts = [0, 1, 2, 3].map(i => {
    const ang = (i / 4) * Math.PI * 2 + 0.4;
    return center.clone().addScaledVector(right, Math.cos(ang) * 3.8).addScaledVector(fwd, Math.sin(ang) * 3.8);
  });
  return { center, points: pts };
}

// -----------------------------------------------------------------------------
// 1. SUPERMAN — ORBITAL HEAT-VISION SWEEP & AERIAL SOLAR FLARE
// -----------------------------------------------------------------------------
function buildSolarFlareRig(): Batch2PropRig {
  const group = new THREE.Group();

  // Layered volumetric Heat Vision laser beams (white-hot GLSL inner core + turbulent crimson outer plasma sheath)
  const coreGeo = new THREE.CylinderGeometry(0.065, 0.14, 1, 14, 1, true);
  coreGeo.translate(0, 0.5, 0);
  const outerGeo = new THREE.CylinderGeometry(0.18, 0.34, 1, 16, 1, true);
  outerGeo.translate(0, 0.5, 0);

  const heatBeamLeft = new THREE.Mesh(coreGeo, createEnergyBeamMaterial('#ffffff', '#fef08a'));
  heatBeamLeft.visible = false;
  const heatBeamRight = new THREE.Mesh(coreGeo.clone(), createEnergyBeamMaterial('#ffffff', '#fef08a'));
  heatBeamRight.visible = false;
  const heatBeamLeftOuter = new THREE.Mesh(outerGeo, createEnergyBeamMaterial('#fb923c', '#dc2626'));
  heatBeamLeftOuter.visible = false;
  const heatBeamRightOuter = new THREE.Mesh(outerGeo.clone(), createEnergyBeamMaterial('#fb923c', '#dc2626'));
  heatBeamRightOuter.visible = false;
  group.add(heatBeamLeft, heatBeamRight, heatBeamLeftOuter, heatBeamRightOuter);

  // Volumetric eye & impact lens-flare sprites
  const eyeTex = createRadialGlowTexture('rgba(255,190,80,0.95)', 'rgba(239,68,68,0.45)', 128);
  const heatEyeFlareL = new THREE.Sprite(
    new THREE.SpriteMaterial({
      map: eyeTex,
      transparent: true,
      opacity: 0,
      blending: THREE.AdditiveBlending,
      depthWrite: false,
    })
  );
  const heatEyeFlareR = new THREE.Sprite(
    new THREE.SpriteMaterial({
      map: eyeTex,
      transparent: true,
      opacity: 0,
      blending: THREE.AdditiveBlending,
      depthWrite: false,
    })
  );
  const impactTex = createRadialGlowTexture('rgba(254,240,138,0.98)', 'rgba(239,68,68,0.52)', 128);
  const heatImpactFlare = new THREE.Sprite(
    new THREE.SpriteMaterial({
      map: impactTex,
      transparent: true,
      opacity: 0,
      blending: THREE.AdditiveBlending,
      depthWrite: false,
    })
  );
  heatEyeFlareL.visible = false;
  heatEyeFlareR.visible = false;
  heatImpactFlare.visible = false;
  group.add(heatEyeFlareL, heatEyeFlareR, heatImpactFlare);

  // 4 molten ground scorch decals under struck enemies
  const heatScorchRings: THREE.Mesh[] = [];
  const scorchTex = createRadialGlowTexture('rgba(254,240,138,0.88)', 'rgba(220,38,38,0.45)', 128);
  for (let i = 0; i < 4; i++) {
    const sc = new THREE.Mesh(
      new THREE.PlaneGeometry(3.8, 3.8),
      new THREE.MeshBasicMaterial({
        map: scorchTex,
        transparent: true,
        opacity: 0.0,
        blending: THREE.AdditiveBlending,
        depthWrite: false,
        polygonOffset: true,
        polygonOffsetFactor: -1,
      })
    );
    sc.rotation.x = -Math.PI / 2;
    sc.visible = false;
    group.add(sc);
    heatScorchRings.push(sc);
  }

  // Boiling GLSL Kryptonian Solar Core high in the sky
  const solarCore = new THREE.Mesh(
    new THREE.SphereGeometry(1.5, 36, 26),
    createSolarPlasmaMaterial('#ffffff', '#fde047', '#ea580c')
  );
  solarCore.visible = false;
  group.add(solarCore);

  // Expanding atmospheric Fresnel supernova shockwave shell
  const solarDome = new THREE.Mesh(
    new THREE.SphereGeometry(2.1, 36, 26),
    createSolarPlasmaMaterial('#fef9c3', '#fb923c', '#ef4444')
  );
  solarDome.visible = false;
  group.add(solarDome);

  // Soft wide atmospheric corona flare behind Superman
  const haloTex = createRadialGlowTexture('rgba(254,249,195,0.92)', 'rgba(251,146,60,0.42)', 256);
  const solarFlareHalo = new THREE.Sprite(
    new THREE.SpriteMaterial({
      map: haloTex,
      transparent: true,
      opacity: 0,
      blending: THREE.AdditiveBlending,
      depthWrite: false,
    })
  );
  solarFlareHalo.visible = false;
  group.add(solarFlareHalo);

  // 3 tilted glowing plasma corona rings
  const solarRings: THREE.Mesh[] = [];
  const ringColors = ['#fef08a', '#fb923c', '#ffffff'];
  for (let i = 0; i < 3; i++) {
    const r = new THREE.Mesh(
      new THREE.TorusGeometry(2.1 + i * 1.15, 0.08 + i * 0.02, 12, 48),
      makeAdditive(ringColors[i], 0.0)
    );
    r.visible = false;
    group.add(r);
    solarRings.push(r);
  }

  // 8 sleek feathered solar flare light streaks (slim tapered flares instead of chunky cones)
  const solarSpikes: THREE.Mesh[] = [];
  for (let i = 0; i < 8; i++) {
    const streakGeo = new THREE.CylinderGeometry(0.03, 0.22, 11.0, 8, 1, true);
    streakGeo.translate(0, 5.5, 0);
    const spike = new THREE.Mesh(
      streakGeo,
      createEnergyBeamMaterial('#ffffff', i % 2 === 0 ? '#fde047' : '#f97316')
    );
    spike.rotation.set(
      Math.cos(i * 1.9) * 1.25,
      (i / 8) * Math.PI * 2,
      Math.sin(i * 1.3) * 1.15
    );
    spike.visible = false;
    group.add(spike);
    solarSpikes.push(spike);
  }

  return {
    style: 'solar_flare',
    group,
    heatBeamLeft,
    heatBeamRight,
    heatBeamLeftOuter,
    heatBeamRightOuter,
    heatEyeFlareL,
    heatEyeFlareR,
    heatImpactFlare,
    heatScorchRings,
    solarCore,
    solarDome,
    solarFlareHalo,
    solarRings,
    solarSpikes,
    dispose: () => disposeGroup(group),
  };
}

// -----------------------------------------------------------------------------
// 2. THE FLASH — SPEED FORCE TORNADO (Multi-Layer GLSL Vortex + Jagged Lightning)
// -----------------------------------------------------------------------------
function buildInfiniteMassPunchRig(): Batch2PropRig {
  const group = new THREE.Group();

  // Inner dense swirling turbulent wind funnel (warm dusty slate + golden electric rim)
  const tornadoCore = new THREE.Mesh(
    new THREE.CylinderGeometry(6.1, 1.35, 13.0, 40, 20, true),
    createVortexFunnelMaterial({
      colorLow: '#334155',
      colorHigh: '#93c5fd',
      accentColor: '#facc15',
      additive: false,
    })
  );
  tornadoCore.position.y = 6.5;
  tornadoCore.visible = false;
  group.add(tornadoCore);

  // Outer additive electric Speed Force vortex sheath
  const tornadoOuter = new THREE.Mesh(
    new THREE.CylinderGeometry(7.2, 1.85, 13.8, 40, 20, true),
    createVortexFunnelMaterial({
      colorLow: '#38bdf8',
      colorHigh: '#fef08a',
      accentColor: '#ffffff',
      additive: true,
    })
  );
  tornadoOuter.position.y = 6.9;
  tornadoOuter.visible = false;
  group.add(tornadoOuter);

  // 5 slender tilted wind-shear ribbon rings (thin aerodynamic vortex wisps, NOT chunky stacked hoops!)
  const speedVortexRings: THREE.Mesh[] = [];
  for (let i = 0; i < 5; i++) {
    const frac = i / 4;
    const rad = 2.0 + Math.pow(frac, 1.25) * 4.9;
    const vr = new THREE.Mesh(
      new THREE.TorusGeometry(rad, 0.045, 8, 56, Math.PI * 1.45),
      makeAdditive(i % 2 === 0 ? '#e0f2fe' : '#fde047', 0.0)
    );
    vr.rotation.x = Math.PI / 2;
    vr.position.y = 0.8 + frac * 10.6;
    vr.visible = false;
    group.add(vr);
    speedVortexRings.push(vr);
  }

  // 16 soft swirling ground dust cloud sprites whipped around the base of the tornado
  const dustTex = createSoftSmokeTexture(128);
  const tornadoDustSprites: THREE.Sprite[] = [];
  for (let i = 0; i < 16; i++) {
    const sp = new THREE.Sprite(
      new THREE.SpriteMaterial({
        map: dustTex,
        color: i % 3 === 0 ? '#fde68a' : '#94a3b8',
        transparent: true,
        opacity: 0,
        depthWrite: false,
      })
    );
    sp.visible = false;
    group.add(sp);
    tornadoDustSprites.push(sp);
  }

  // 8 REAL jagged 3D branching Speed Force lightning bolts climbing up the tornado funnel
  const tornadoArcs: THREE.Mesh[] = [];
  for (let i = 0; i < 8; i++) {
    const baseAng = (i / 8) * Math.PI * 2;
    const start = new THREE.Vector3(Math.cos(baseAng) * 2.1, 0.3, Math.sin(baseAng) * 2.1);
    const end = new THREE.Vector3(Math.cos(baseAng + 1.35) * 6.4, 11.8, Math.sin(baseAng + 1.35) * 6.4);
    const boltGeo = createJaggedLightningGeometry(start, end, 14, 1.15, i % 2 === 0 ? 0.08 : 0.055, i + 1.7);
    const arc = new THREE.Mesh(
      boltGeo,
      makeAdditive(i % 2 === 0 ? '#fde047' : '#ffffff', 0.0, false)
    );
    arc.visible = false;
    group.add(arc);
    tornadoArcs.push(arc);
  }

  // 8 sleek curved lightning speed-streak trails racing around the funnel base
  const flashAfterimages: THREE.Mesh[] = [];
  for (let i = 0; i < 8; i++) {
    const trail = new THREE.Mesh(
      new THREE.TorusGeometry(5.3, i % 2 === 0 ? 0.09 : 0.055, 8, 28, Math.PI * 0.28),
      makeAdditive(i % 2 === 0 ? '#facc15' : '#ef4444', 0.0)
    );
    trail.rotation.x = Math.PI / 2;
    trail.visible = false;
    group.add(trail);
    flashAfterimages.push(trail);
  }

  // 18 realistic dark tumbling asphalt/concrete debris chunks (lit PBR stone, NOT neon diamonds!)
  const stoneMat = new THREE.MeshStandardMaterial({
    color: '#334155',
    roughness: 0.9,
    metalness: 0.12,
  });
  const spatialShards: THREE.Mesh[] = [];
  for (let i = 0; i < 18; i++) {
    const shard = new THREE.Mesh(
      new THREE.DodecahedronGeometry(0.18 + (i % 4) * 0.09, 0),
      stoneMat.clone()
    );
    shard.scale.set(0.7 + (i % 3) * 0.35, 0.5 + (i % 2) * 0.45, 1.25);
    shard.visible = false;
    group.add(shard);
    spatialShards.push(shard);
  }
  stoneMat.dispose();

  // Vortex collapse pressure wave ring
  const machRing = new THREE.Mesh(
    new THREE.TorusGeometry(2.2, 0.16, 12, 56),
    makeAdditive('#fef08a', 0.0)
  );
  machRing.rotation.x = Math.PI / 2;
  machRing.visible = false;
  group.add(machRing);

  return {
    style: 'infinite_mass_punch',
    group,
    speedVortexRings,
    tornadoCore,
    tornadoOuter,
    tornadoDustSprites,
    tornadoArcs,
    flashAfterimages,
    spatialShards,
    machRing,
    dispose: () => disposeGroup(group),
  };
}

// -----------------------------------------------------------------------------
// 3. THOR — BIFROST GOD BLAST (Realistic Stormclouds, GLSL Bifrost & Jagged Lightning)
// -----------------------------------------------------------------------------
function buildBifrostGodBlastRig(): Batch2PropRig {
  const group = new THREE.Group();

  // Layered overhead stormcloud sprites flashing internally with Asgardian blue/gold light
  const stormCrown = new THREE.Group();
  const cloudTex = createSoftSmokeTexture(128);
  const bifrostStormSprites: THREE.Sprite[] = [];
  for (let i = 0; i < 14; i++) {
    const ang = (i / 14) * Math.PI * 2 + (i % 3) * 0.2;
    const rad = i < 4 ? 1.5 + i * 1.1 : 5.4 + (i % 4) * 2.5;
    const mat = new THREE.SpriteMaterial({
      map: cloudTex,
      color: i % 2 === 0 ? '#1e293b' : '#334155',
      transparent: true,
      opacity: 0,
      depthWrite: false,
    });
    const sp = new THREE.Sprite(mat);
    sp.position.set(Math.cos(ang) * rad, 14.5 + (i % 3) * 1.55, Math.sin(ang) * rad);
    const baseScale = i < 4 ? 11.2 : 8.2 + (i % 3) * 2.4;
    sp.scale.set(baseScale * 1.45, baseScale * 0.65, 1);
    sp.userData = { baseScale, ang, rad, baseY: sp.position.y, phase: i * 0.85 };
    sp.visible = false;
    group.add(sp);
    bifrostStormSprites.push(sp);
  }
  stormCrown.visible = false;
  group.add(stormCrown);

  // Sky origin & ground impact lens flares
  const flareTex = createRadialGlowTexture('#7dd3fc', '#c084fc', 128);
  const bifrostSkyFlare = new THREE.Sprite(
    new THREE.SpriteMaterial({
      map: flareTex,
      transparent: true,
      opacity: 0,
      blending: THREE.AdditiveBlending,
      depthWrite: false,
    })
  );
  bifrostSkyFlare.position.set(0, 24.5, 0);
  bifrostSkyFlare.visible = false;
  group.add(bifrostSkyFlare);

  const bifrostGroundFlare = new THREE.Sprite(
    new THREE.SpriteMaterial({
      map: flareTex,
      transparent: true,
      opacity: 0,
      blending: THREE.AdditiveBlending,
      depthWrite: false,
    })
  );
  bifrostGroundFlare.position.set(0, 1.0, 0);
  bifrostGroundFlare.visible = false;
  group.add(bifrostGroundFlare);

  // Volumetric GLSL iridescent Bifrost Rainbow Bridge beam layers
  const bifrostPairs: Array<[string, string, number]> = [
    ['#ffffff', '#38bdf8', 0.95],
    ['#7dd3fc', '#818cf8', 1.65],
    ['#fde047', '#34d399', 2.4],
    ['#f472b6', '#38bdf8', 3.2],
  ];
  const bifrostLayers: THREE.Mesh[] = [];
  for (let i = 0; i < bifrostPairs.length; i++) {
    const [core, edge, rad] = bifrostPairs[i];
    const layer = new THREE.Mesh(
      new THREE.CylinderGeometry(rad * 0.85, rad * 1.28, 28, 24, 1, true),
      createEnergyBeamMaterial(core, edge)
    );
    layer.position.y = 14;
    layer.visible = false;
    group.add(layer);
    bifrostLayers.push(layer);
  }

  // 10 real jagged 3D Odinforce lightning bolts stabbing radially around impact
  const lightningBolts: THREE.Mesh[] = [];
  for (let i = 0; i < 10; i++) {
    const endR = 5.6 + (i % 3) * 1.8;
    const endY = i % 2 === 0 ? 1.8 + (i % 3) * 0.7 : 5.2 + (i % 2) * 1.6;
    const boltGeo = createJaggedLightningGeometry(
      new THREE.Vector3(0, 0.35, 0),
      new THREE.Vector3(endR, endY, 0),
      9,
      0.95,
      0.11,
      31.4 + i * 3.9
    );
    const bolt = new THREE.Mesh(
      boltGeo,
      makeAdditive(i % 2 === 0 ? '#7dd3fc' : '#fde047', 0.0, false)
    );
    bolt.visible = false;
    group.add(bolt);
    lightningBolts.push(bolt);
  }

  // Boiling GLSL plasma thunder dome
  const thunderDome = new THREE.Mesh(
    new THREE.SphereGeometry(2.3, 30, 22, 0, Math.PI * 2, 0, Math.PI * 0.54),
    createSolarPlasmaMaterial('#ffffff', '#38bdf8', '#fde047')
  );
  thunderDome.visible = false;
  group.add(thunderDome);

  // Bifrost prismatic electric ground scorch decal
  const scorchTex = createRadialGlowTexture('#bae6fd', '#a855f7', 128);
  const bifrostScorch = new THREE.Mesh(
    new THREE.CircleGeometry(7.6, 36),
    new THREE.MeshBasicMaterial({
      map: scorchTex,
      transparent: true,
      opacity: 0,
      blending: THREE.AdditiveBlending,
      depthWrite: false,
      polygonOffset: true,
      polygonOffsetFactor: -2,
    })
  );
  bifrostScorch.rotation.x = -Math.PI / 2;
  bifrostScorch.position.y = 0.06;
  bifrostScorch.visible = false;
  group.add(bifrostScorch);

  // 14 tumbling scorched asphalt/stone debris chunks blasted outward by Stormbreaker slam
  const bifrostDebris: THREE.Mesh[] = [];
  for (let i = 0; i < 14; i++) {
    const chunk = new THREE.Mesh(
      new THREE.DodecahedronGeometry(0.18 + (i % 4) * 0.09, 0),
      new THREE.MeshStandardMaterial({
        color: i % 2 === 0 ? '#334155' : '#1f2937',
        roughness: 0.9,
        metalness: 0.1,
      })
    );
    chunk.userData = {
      ang: (i / 14) * Math.PI * 2 + (i % 3) * 0.15,
      speedR: 4.0 + (i % 5) * 1.4,
      speedY: 5.8 + (i % 4) * 2.0,
      spinX: 4.1 + (i % 3) * 2.1,
      spinZ: 3.1 + (i % 4) * 1.8,
    };
    chunk.visible = false;
    group.add(chunk);
    bifrostDebris.push(chunk);
  }

  return {
    style: 'bifrost_god_blast',
    group,
    stormCrown,
    bifrostStormSprites,
    bifrostSkyFlare,
    bifrostGroundFlare,
    bifrostLayers,
    lightningBolts,
    thunderDome,
    bifrostScorch,
    bifrostDebris,
    dispose: () => disposeGroup(group),
  };
}

// -----------------------------------------------------------------------------
// 4. IRON MAN — PROTON CANNON & UNIBEAM (Composite PBR Cannon + GLSL Plasma Beam)
// -----------------------------------------------------------------------------
function buildProtonCannonRig(): Batch2PropRig {
  const group = new THREE.Group();

  // Multi-part procedural 3D Proton Cannon (8 distinct mechanical parts, varied PBR metalness/roughness)
  const protonCannon = new THREE.Group();
  const crimsonArmorMat = new THREE.MeshStandardMaterial({
    color: '#b91c1c',
    metalness: 0.78,
    roughness: 0.24,
  });
  const goldTrimMat = new THREE.MeshStandardMaterial({
    color: '#d97706',
    metalness: 0.92,
    roughness: 0.18,
  });
  const gunmetalMat = new THREE.MeshStandardMaterial({
    color: '#1e293b',
    metalness: 0.85,
    roughness: 0.42,
  });

  // 1. Primary beveled barrel hull
  const barrel = new THREE.Mesh(new THREE.BoxGeometry(0.68, 0.72, 3.6), gunmetalMat);
  barrel.position.set(0, 0, 1.4);
  protonCannon.add(barrel);

  // 2. Twin armored cooling rails (left & right)
  const railGeo = new THREE.BoxGeometry(0.22, 0.44, 3.85);
  const railL = new THREE.Mesh(railGeo, crimsonArmorMat);
  railL.position.set(-0.46, 0.08, 1.55);
  const railR = new THREE.Mesh(railGeo, crimsonArmorMat);
  railR.position.set(0.46, 0.08, 1.55);
  protonCannon.add(railL, railR);

  // 3. Rear power capacitor drum
  const capDrum = new THREE.Mesh(
    new THREE.CylinderGeometry(0.55, 0.55, 0.95, 16),
    goldTrimMat
  );
  capDrum.rotation.x = Math.PI / 2;
  capDrum.position.set(0, 0.08, -0.35);
  protonCannon.add(capDrum);

  // 4. Lower stabilizer strut housing
  const strut = new THREE.Mesh(new THREE.BoxGeometry(0.32, 0.95, 0.48), crimsonArmorMat);
  strut.position.set(0, -0.62, 0.3);
  protonCannon.add(strut);

  // 5. Gold muzzle crown ring
  const muzzle = new THREE.Mesh(
    new THREE.TorusGeometry(0.44, 0.09, 10, 24),
    goldTrimMat
  );
  muzzle.position.set(0, 0, 3.25);
  protonCannon.add(muzzle);

  // 6-9. 4 glowing cyan Arc Reactor plasma accelerator coils
  const cannonCoils: THREE.Mesh[] = [];
  for (let i = 0; i < 4; i++) {
    const coil = new THREE.Mesh(
      new THREE.TorusGeometry(0.48, 0.055, 10, 24),
      makeAdditive('#38bdf8', 0.85)
    );
    coil.position.set(0, 0, 0.9 + i * 0.72);
    protonCannon.add(coil);
    cannonCoils.push(coil);
  }

  protonCannon.visible = false;
  group.add(protonCannon);

  // Holographic Stark HUD targeting reticle rings
  const targetReticle = new THREE.Group();
  const retOuter = new THREE.Mesh(
    new THREE.RingGeometry(1.15, 1.28, 36),
    makeAdditive('#38bdf8', 0.0)
  );
  const retInner = new THREE.Mesh(
    new THREE.RingGeometry(0.52, 0.62, 6),
    makeAdditive('#fbbf24', 0.0)
  );
  targetReticle.add(retOuter, retInner);
  targetReticle.visible = false;
  group.add(targetReticle);

  // Volumetric GLSL Proton Beam assembly oriented along +Z
  const protonBeamGroup = new THREE.Group();
  const len = 36;
  const coreGeo = new THREE.CylinderGeometry(0.36, 0.52, len, 20, 1, true);
  coreGeo.rotateX(Math.PI / 2);
  coreGeo.translate(0, 0, len * 0.5);
  const coreMesh = new THREE.Mesh(coreGeo, createEnergyBeamMaterial('#ffffff', '#38bdf8'));

  const outerGeo = new THREE.CylinderGeometry(1.0, 1.48, len, 22, 1, true);
  outerGeo.rotateX(Math.PI / 2);
  outerGeo.translate(0, 0, len * 0.5);
  const outerMesh = new THREE.Mesh(outerGeo, createEnergyBeamMaterial('#bae6fd', '#0ea5e9'));

  const helixGeo = new THREE.TorusKnotGeometry(0.66, 0.14, 72, 8, 2, 5);
  helixGeo.scale(1.0, 1.0, 9.5);
  helixGeo.translate(0, 0, 12);
  const helixMesh = new THREE.Mesh(helixGeo, createEnergyBeamMaterial('#fef08a', '#f97316'));

  protonBeamGroup.add(coreMesh, outerMesh, helixMesh);
  protonBeamGroup.visible = false;
  group.add(protonBeamGroup);

  const flareTex = createRadialGlowTexture('#bae6fd', '#38bdf8', 128);
  const protonMuzzleFlare = new THREE.Sprite(
    new THREE.SpriteMaterial({
      map: flareTex,
      transparent: true,
      opacity: 0,
      blending: THREE.AdditiveBlending,
      depthWrite: false,
    })
  );
  protonMuzzleFlare.visible = false;
  group.add(protonMuzzleFlare);

  const protonImpactFlare = new THREE.Sprite(
    new THREE.SpriteMaterial({
      map: createRadialGlowTexture('#fef08a', '#0ea5e9', 128),
      transparent: true,
      opacity: 0,
      blending: THREE.AdditiveBlending,
      depthWrite: false,
    })
  );
  protonImpactFlare.visible = false;
  group.add(protonImpactFlare);

  const protonExplosion = new THREE.Mesh(
    new THREE.SphereGeometry(2.6, 30, 22),
    createSolarPlasmaMaterial('#ffffff', '#38bdf8', '#f59e0b')
  );
  protonExplosion.visible = false;
  group.add(protonExplosion);

  const protonScorch = new THREE.Mesh(
    new THREE.CircleGeometry(6.8, 32),
    new THREE.MeshBasicMaterial({
      map: createRadialGlowTexture('#e0f2fe', '#0284c7', 128),
      transparent: true,
      opacity: 0,
      blending: THREE.AdditiveBlending,
      depthWrite: false,
      polygonOffset: true,
      polygonOffsetFactor: -2,
    })
  );
  protonScorch.rotation.x = -Math.PI / 2;
  protonScorch.position.y = 0.06;
  protonScorch.visible = false;
  group.add(protonScorch);

  return {
    style: 'proton_cannon',
    group,
    protonCannon,
    cannonCoils,
    targetReticle,
    protonBeamGroup,
    protonMuzzleFlare,
    protonImpactFlare,
    protonExplosion,
    protonScorch,
    dispose: () => disposeGroup(group),
  };
}

// -----------------------------------------------------------------------------
// 5. DOCTOR STRANGE — MIRROR DIMENSION, CRIMSON BANDS & EYE OF AGAMOTTO
// -----------------------------------------------------------------------------
function buildEldritchMandala(): THREE.Group {
  const mandala = new THREE.Group();
  const outer = new THREE.Mesh(
    new THREE.RingGeometry(0.88, 0.98, 40),
    makeAdditive('#f59e0b', 0.9)
  );
  const mid = new THREE.Mesh(
    new THREE.RingGeometry(0.58, 0.64, 8),
    makeAdditive('#fbbf24', 0.85)
  );
  const squareA = new THREE.Mesh(
    new THREE.RingGeometry(0.68, 0.74, 4),
    makeAdditive('#fb923c', 0.88)
  );
  const squareB = new THREE.Mesh(
    new THREE.RingGeometry(0.68, 0.74, 4),
    makeAdditive('#fef08a', 0.82)
  );
  squareB.rotation.z = Math.PI / 4;
  mandala.add(outer, mid, squareA, squareB);
  return mandala;
}

function buildMirrorDimensionRig(): Batch2PropRig {
  const group = new THREE.Group();

  const mandalaLeft = buildEldritchMandala();
  mandalaLeft.visible = false;
  const mandalaRight = buildEldritchMandala();
  mandalaRight.visible = false;
  group.add(mandalaLeft, mandalaRight);

  const eldritchFlareTex = createRadialGlowTexture('#fef08a', '#f97316', 128);
  const mandalaFlareL = new THREE.Sprite(
    new THREE.SpriteMaterial({
      map: eldritchFlareTex,
      transparent: true,
      opacity: 0,
      blending: THREE.AdditiveBlending,
      depthWrite: false,
    })
  );
  mandalaFlareL.visible = false;
  const mandalaFlareR = new THREE.Sprite(
    new THREE.SpriteMaterial({
      map: eldritchFlareTex,
      transparent: true,
      opacity: 0,
      blending: THREE.AdditiveBlending,
      depthWrite: false,
    })
  );
  mandalaFlareR.visible = false;
  group.add(mandalaFlareL, mandalaFlareR);

  // Shimmering hex-lattice Fresnel Mirror Dimension glass dome
  const mirrorCageDome = new THREE.Mesh(
    new THREE.SphereGeometry(8.6, 32, 24),
    createFresnelCageMaterial('#38bdf8', '#fbbf24')
  );
  mirrorCageDome.visible = false;
  group.add(mirrorCageDome);

  // 12 floating Mirror Dimension prism shards forming a fracturing glass cage
  const mirrorShards: Array<{ mesh: THREE.Mesh; angle: number; radius: number; baseY: number }> = [];
  for (let i = 0; i < 12; i++) {
    const angle = (i / 12) * Math.PI * 2;
    const radius = 5.2 + (i % 3) * 1.4;
    const shardMat = new THREE.MeshPhysicalMaterial({
      color: i % 2 === 0 ? '#bae6fd' : '#fed7aa',
      metalness: 0.35,
      roughness: 0.08,
      clearcoat: 1.0,
      clearcoatRoughness: 0.05,
      transparent: true,
      opacity: 0.0,
      side: THREE.DoubleSide,
      depthWrite: false,
    });
    const shard = new THREE.Mesh(new THREE.BoxGeometry(1.15, 2.35, 0.09), shardMat);
    const baseY = 1.4 + (i % 4) * 0.9;
    shard.position.set(Math.cos(angle) * radius, baseY, Math.sin(angle) * radius);
    shard.lookAt(0, baseY, 0);
    shard.visible = false;
    group.add(shard);
    mirrorShards.push({ mesh: shard, angle, radius, baseY });
  }

  // 3 writhing Crimson Bands of Cyttorak torus-knot binding ribbons (GLSL plasma!)
  const crimsonBands: THREE.Mesh[] = [];
  for (let i = 0; i < 3; i++) {
    const band = new THREE.Mesh(
      new THREE.TorusKnotGeometry(1.65 + i * 0.48, 0.11, 64, 8, 2 + (i % 2), 3),
      createEnergyBeamMaterial('#fda4af', i === 1 ? '#f43f5e' : '#dc2626')
    );
    band.visible = false;
    group.add(band);
    crimsonBands.push(band);
  }

  // Eye of Agamotto emerald temporal sigil + boiling plasma core + volumetric GLSL beam
  const agamottoEye = new THREE.Group();
  const eyeRing = new THREE.Mesh(
    new THREE.RingGeometry(1.25, 1.48, 40),
    makeAdditive('#22c55e', 0.9)
  );
  const agamottoCore = new THREE.Mesh(
    new THREE.SphereGeometry(0.46, 22, 16),
    createSolarPlasmaMaterial('#ffffff', '#86efac', '#16a34a')
  );
  agamottoEye.add(eyeRing, agamottoCore);
  agamottoEye.visible = false;
  group.add(agamottoEye);

  const agamottoBeamGeo = new THREE.CylinderGeometry(0.58, 1.25, 28, 22, 1, true);
  agamottoBeamGeo.rotateX(Math.PI / 2);
  agamottoBeamGeo.translate(0, 0, 14);
  const agamottoBeam = new THREE.Mesh(
    agamottoBeamGeo,
    createEnergyBeamMaterial('#dcfce7', '#22c55e')
  );
  agamottoBeam.visible = false;
  group.add(agamottoBeam);

  return {
    style: 'mirror_dimension',
    group,
    mandalaLeft,
    mandalaRight,
    mandalaFlareL,
    mandalaFlareR,
    mirrorCageDome,
    mirrorShards,
    crimsonBands,
    agamottoBeam,
    agamottoEye,
    agamottoCore,
    dispose: () => disposeGroup(group),
  };
}

export function buildBatch2PropRig(style: string): Batch2PropRig | null {
  switch (style) {
    case 'solar_flare':
      return buildSolarFlareRig();
    case 'infinite_mass_punch':
      return buildInfiniteMassPunchRig();
    case 'bifrost_god_blast':
      return buildBifrostGodBlastRig();
    case 'proton_cannon':
      return buildProtonCannonRig();
    case 'mirror_dimension':
      return buildMirrorDimensionRig();
    default:
      return null;
  }
}

export function updateBatch2PropRig(
  rig: Batch2PropRig,
  elapsed: number,
  duration: number,
  origin: THREE.Vector3,
  fwd: THREE.Vector3,
  right: THREE.Vector3,
  heroOffsetY: number,
  targetPositions?: THREE.Vector3[]
) {
  rig.group.position.copy(origin);
  const yaw = Math.atan2(fwd.x, fwd.z);

  if (rig.style === 'solar_flare') {
    const { points } = resolveClusterTargets(origin, fwd, right, targetPositions);
    const beamStart = 0.95;
    const beamEnd = 4.25;
    const flareStart = 4.6;
    const count = Math.max(1, points.length);
    const segDur = (beamEnd - beamStart) / count;

    // 0.95 -> 4.25s: Layered volumetric GLSL Heat Vision laser beams lock down from Superman's sky hover onto each enemy 1-by-1!
    const beamActive = elapsed >= beamStart && elapsed < beamEnd;
    if (rig.heatBeamLeft && rig.heatBeamRight) {
      rig.heatBeamLeft.visible = beamActive;
      rig.heatBeamRight.visible = beamActive;
      if (rig.heatBeamLeftOuter) rig.heatBeamLeftOuter.visible = beamActive;
      if (rig.heatBeamRightOuter) rig.heatBeamRightOuter.visible = beamActive;
      if (rig.heatEyeFlareL) rig.heatEyeFlareL.visible = beamActive;
      if (rig.heatEyeFlareR) rig.heatEyeFlareR.visible = beamActive;
      if (rig.heatImpactFlare) rig.heatImpactFlare.visible = beamActive;

      if (beamActive) {
        const idx = Math.min(count - 1, Math.floor((elapsed - beamStart) / segDur));
        const tgt = points[idx];
        const eyeBaseY = 1.65 + heroOffsetY;
        _eyeL.set(right.x * -0.18 + fwd.x * 0.28, eyeBaseY, right.z * -0.18 + fwd.z * 0.28);
        _eyeR.set(right.x * 0.18 + fwd.x * 0.28, eyeBaseY, right.z * 0.18 + fwd.z * 0.28);
        _tLocal.set(tgt.x, 0.95, tgt.z);

        const pulse = 0.85 + Math.sin(elapsed * 46) * 0.18;
        const pairs: Array<[THREE.Mesh | undefined, THREE.Vector3, number]> = [
          [rig.heatBeamLeft, _eyeL, 1.0],
          [rig.heatBeamRight, _eyeR, 1.0],
          [rig.heatBeamLeftOuter, _eyeL, 1.35],
          [rig.heatBeamRightOuter, _eyeR, 1.35],
        ];
        for (const [beam, eye, wMul] of pairs) {
          if (!beam) continue;
          _segDir.subVectors(_tLocal, eye);
          const dist = Math.max(0.5, _segDir.length());
          _segDir.normalize();
          _segQuat.setFromUnitVectors(_upAxis, _segDir);
          beam.position.copy(eye);
          beam.quaternion.copy(_segQuat);
          beam.scale.set(pulse * wMul, dist, pulse * wMul);
          const sm = beam.material as THREE.ShaderMaterial;
          sm.uniforms.uTime.value = elapsed;
          sm.uniforms.uOpacity.value = wMul > 1 ? 0.72 * pulse : 0.98;
        }
        if (rig.heatEyeFlareL && rig.heatEyeFlareR) {
          rig.heatEyeFlareL.position.copy(_eyeL);
          rig.heatEyeFlareR.position.copy(_eyeR);
          const fSz = 1.35 + Math.sin(elapsed * 52) * 0.35;
          rig.heatEyeFlareL.scale.setScalar(fSz);
          rig.heatEyeFlareR.scale.setScalar(fSz);
          rig.heatEyeFlareL.material.opacity = 0.95;
          rig.heatEyeFlareR.material.opacity = 0.95;
        }
        if (rig.heatImpactFlare) {
          rig.heatImpactFlare.position.copy(_tLocal);
          const iSz = 3.2 + Math.sin(elapsed * 38) * 0.75;
          rig.heatImpactFlare.scale.setScalar(iSz);
          rig.heatImpactFlare.material.opacity = 0.92;
        }
      }
    }

    rig.heatScorchRings?.forEach((sc, i) => {
      const hitStart = beamStart + i * segDur;
      const show = i < points.length && elapsed >= hitStart && elapsed < hitStart + 2.2;
      sc.visible = show;
      if (show) {
        const sp = THREE.MathUtils.clamp((elapsed - hitStart) / 2.2, 0, 1);
        sc.position.set(points[i].x, 0.24, points[i].z);
        sc.scale.setScalar(0.75 + Math.pow(sp, 0.5) * 1.45);
        (sc.material as THREE.MeshBasicMaterial).opacity = Math.max(0, (1 - sp) * 0.95);
      }
    });

    // 4.25 -> duration: Boiling GLSL supernova aerial Solar Flare detonation high in the sky!
    const flaring = elapsed >= flareStart && elapsed <= duration - 0.15;
    if (rig.solarCore) {
      rig.solarCore.visible = elapsed >= beamEnd - 0.4 && elapsed <= duration - 0.25;
      if (rig.solarCore.visible) {
        rig.solarCore.position.set(0, 1.2 + heroOffsetY, 0);
        const coreScale =
          elapsed < flareStart
            ? 0.45 + ((elapsed - (beamEnd - 0.4)) / 0.75) * 1.65
            : 2.0 + Math.sin(Math.min(1, (elapsed - flareStart) / 1.15) * Math.PI) * 3.4;
        rig.solarCore.scale.setScalar(coreScale);
        const sm = rig.solarCore.material as THREE.ShaderMaterial;
        sm.uniforms.uTime.value = elapsed;
        sm.uniforms.uOpacity.value =
          elapsed < flareStart ? 0.72 : Math.max(0, 0.98 * (1 - (elapsed - flareStart) / 1.85));
      }
    }
    if (rig.solarDome) {
      rig.solarDome.visible = flaring;
      if (flaring) {
        const fp = THREE.MathUtils.clamp((elapsed - flareStart) / 1.8, 0, 1);
        rig.solarDome.position.set(0, 1.0 + heroOffsetY, 0);
        rig.solarDome.scale.setScalar(0.65 + Math.pow(fp, 0.52) * 11.8);
        const sm = rig.solarDome.material as THREE.ShaderMaterial;
        sm.uniforms.uTime.value = elapsed * 1.3;
        sm.uniforms.uOpacity.value = Math.max(0, (1 - fp) * 0.62);
      }
    }
    if (rig.solarFlareHalo) {
      rig.solarFlareHalo.visible = elapsed >= beamEnd - 0.4 && elapsed <= duration - 0.15;
      if (rig.solarFlareHalo.visible) {
        rig.solarFlareHalo.position.set(0, 1.2 + heroOffsetY, 0);
        const fp = elapsed < flareStart ? 0 : THREE.MathUtils.clamp((elapsed - flareStart) / 1.85, 0, 1);
        rig.solarFlareHalo.scale.setScalar(elapsed < flareStart ? 6.0 + (elapsed - (beamEnd - 0.4)) * 6 : 16.0 + fp * 26.0);
        rig.solarFlareHalo.material.opacity = elapsed < flareStart ? 0.52 : Math.max(0, (1 - fp) * 0.88);
      }
    }
    rig.solarRings?.forEach((ring, i) => {
      ring.visible = elapsed >= beamEnd - 0.55 && elapsed <= duration - 0.2;
      if (ring.visible) {
        ring.position.set(0, 1.2 + heroOffsetY, 0);
        ring.rotation.set(elapsed * (2.2 + i * 0.8), elapsed * (1.4 - i * 0.5), i * 0.9);
        const expand = elapsed < flareStart ? 0.9 + (elapsed - (beamEnd - 0.55)) * 0.5 : 1.5 + (elapsed - flareStart) * 5.8;
        ring.scale.setScalar(expand);
        (ring.material as THREE.MeshBasicMaterial).opacity =
          elapsed < flareStart ? 0.6 : Math.max(0, 0.78 * (1 - (elapsed - flareStart) / 1.7));
      }
    });
    rig.solarSpikes?.forEach((sp, i) => {
      sp.visible = flaring;
      if (flaring) {
        const fp = THREE.MathUtils.clamp((elapsed - flareStart) / 1.65, 0, 1);
        sp.position.set(0, 1.2 + heroOffsetY, 0);
        sp.scale.set(1 + fp * 1.1, 0.35 + Math.min(1, fp * 3.0) * (1.55 + (i % 3) * 0.4), 1 + fp * 1.1);
        const sm = sp.material as THREE.ShaderMaterial;
        sm.uniforms.uTime.value = elapsed;
        sm.uniforms.uOpacity.value = Math.max(0, (1 - fp) * 0.78);
      }
    });
  } else if (rig.style === 'infinite_mass_punch') {
    const { center } = resolveClusterTargets(origin, fwd, right, targetPositions);
    _tCenter.set(center.x, 0, center.z);
    const collapseAt = 4.55;
    const grow = THREE.MathUtils.clamp(elapsed / 1.5, 0, 1);
    const smoothGrow = grow * grow * (3 - 2 * grow);
    const fade = elapsed >= collapseAt ? Math.max(0, 1 - (elapsed - collapseAt) / 0.85) : 1;
    const heightScale = elapsed >= collapseAt ? Math.max(0.25, 1 - (elapsed - collapseAt) * 0.78) : Math.max(0.12, smoothGrow);

    // Multi-layer GLSL swirling tornado funnels
    if (rig.tornadoCore) {
      rig.tornadoCore.visible = elapsed < duration - 0.2;
      if (rig.tornadoCore.visible) {
        rig.tornadoCore.position.set(_tCenter.x, 6.5 * heightScale, _tCenter.z);
        rig.tornadoCore.rotation.y = elapsed * 4.2;
        rig.tornadoCore.scale.set(0.32 + smoothGrow * 0.76, heightScale, 0.32 + smoothGrow * 0.76);
        const sm = rig.tornadoCore.material as THREE.ShaderMaterial;
        sm.uniforms.uTime.value = elapsed;
        sm.uniforms.uOpacity.value = 0.74 * smoothGrow * fade;
      }
    }
    if (rig.tornadoOuter) {
      rig.tornadoOuter.visible = elapsed < duration - 0.2;
      if (rig.tornadoOuter.visible) {
        rig.tornadoOuter.position.set(_tCenter.x, 6.9 * heightScale, _tCenter.z);
        rig.tornadoOuter.rotation.y = -elapsed * 6.5;
        rig.tornadoOuter.scale.set(0.38 + smoothGrow * 0.78, heightScale, 0.38 + smoothGrow * 0.78);
        const sm = rig.tornadoOuter.material as THREE.ShaderMaterial;
        sm.uniforms.uTime.value = elapsed * 1.45;
        sm.uniforms.uOpacity.value = 0.56 * smoothGrow * fade;
      }
    }

    // Thin aerodynamic wind-shear ribbon arcs
    rig.speedVortexRings?.forEach((vr, i) => {
      vr.visible = elapsed < duration - 0.25;
      if (vr.visible) {
        const frac = i / 4;
        const wobbleX = Math.sin(elapsed * 7.5 + frac * 4.5) * (0.22 + frac * 0.5);
        const wobbleZ = Math.cos(elapsed * 6.8 + frac * 4.2) * (0.22 + frac * 0.5);
        vr.position.set(_tCenter.x + wobbleX, (0.8 + frac * 10.6) * heightScale, _tCenter.z + wobbleZ);
        vr.rotation.set(Math.PI / 2 + Math.sin(elapsed * 4 + i) * 0.14, Math.cos(elapsed * 3.5 + i) * 0.14, elapsed * (12 - frac * 3));
        const sc = (0.35 + smoothGrow * 0.78) * (elapsed >= collapseAt ? 1 + (elapsed - collapseAt) * 1.4 : 1);
        vr.scale.setScalar(sc);
        (vr.material as THREE.MeshBasicMaterial).opacity = smoothGrow * fade * 0.65;
      }
    });

    // Swirling dust cloud billowing at the funnel base
    rig.tornadoDustSprites?.forEach((sp, i) => {
      sp.visible = elapsed >= 0.08 && elapsed < duration - 0.15;
      if (sp.visible) {
        const ang = elapsed * (3.6 + (i % 3) * 0.9) + (i / 16) * Math.PI * 2;
        const r = 1.9 + (i % 4) * 1.05 + (elapsed >= collapseAt ? (elapsed - collapseAt) * 3.8 : 0);
        sp.position.set(
          _tCenter.x + Math.cos(ang) * r,
          0.65 + (i % 3) * 0.55 + Math.sin(elapsed * 4 + i) * 0.25,
          _tCenter.z + Math.sin(ang) * r
        );
        const sz = (2.8 + (i % 3) * 1.2) * (0.5 + smoothGrow * 0.65);
        sp.scale.setScalar(sz);
        sp.material.opacity = 0.36 * smoothGrow * fade;
      }
    });

    // Jagged 3D branching Speed Force lightning bolts flickering around the tornado
    rig.tornadoArcs?.forEach((arc, i) => {
      const flicker = Math.sin(elapsed * 38 + i * 7.1) > -0.35;
      arc.visible = elapsed >= 0.3 && elapsed < collapseAt + 0.55 && flicker;
      if (arc.visible) {
        arc.position.set(_tCenter.x, 0, _tCenter.z);
        arc.rotation.y = elapsed * (5.2 + (i % 3) * 1.8) + i * 0.85;
        arc.scale.set(0.4 + smoothGrow * 0.68, heightScale, 0.4 + smoothGrow * 0.68);
        (arc.material as THREE.MeshBasicMaterial).opacity = (i % 2 === 0 ? 0.92 : 0.78) * fade;
      }
    });

    // High-speed golden/crimson Speed Force ribbon trails orbiting the funnel base
    rig.flashAfterimages?.forEach((trail, i) => {
      trail.visible = elapsed >= 0.12 && elapsed < collapseAt;
      if (trail.visible) {
        const ang = elapsed * (10.5 + Math.min(13, elapsed * 3.8)) + (i / 8) * Math.PI * 2;
        trail.position.set(_tCenter.x, 0.75 + (i % 3) * 0.42, _tCenter.z);
        trail.rotation.set(Math.PI / 2, 0, ang);
        trail.scale.setScalar(THREE.MathUtils.lerp(1.22, 0.92, smoothGrow));
        (trail.material as THREE.MeshBasicMaterial).opacity = 0.58 + Math.sin(elapsed * 30 + i) * 0.2;
      }
    });

    // Realistic tumbling asphalt/stone debris chunks spiraling inside the vortex
    rig.spatialShards?.forEach((shard, i) => {
      shard.visible = elapsed >= 0.35 && elapsed < duration - 0.2;
      if (shard.visible) {
        const ang = elapsed * (7.2 + (i % 3) * 2.1) + (i / 18) * Math.PI * 2;
        const h = ((elapsed * 4.8 + i * 0.85) % 10.5) + 0.4;
        const r = 1.6 + (h / 10.5) * 4.7;
        shard.position.set(
          _tCenter.x + Math.cos(ang) * r,
          h * (elapsed >= collapseAt ? Math.max(0.08, 1 - (elapsed - collapseAt)) : 1),
          _tCenter.z + Math.sin(ang) * r
        );
        shard.rotation.set(elapsed * 6.5 + i, elapsed * 5.2, i * 0.9);
      }
    });

    if (rig.machRing) {
      const bursting = elapsed >= collapseAt && elapsed <= duration - 0.1;
      rig.machRing.visible = bursting;
      if (bursting) {
        const mp = THREE.MathUtils.clamp((elapsed - collapseAt) / 1.1, 0, 1);
        rig.machRing.position.set(_tCenter.x, 0.55, _tCenter.z);
        rig.machRing.scale.setScalar(1.0 + Math.pow(mp, 0.65) * 5.8);
        (rig.machRing.material as THREE.MeshBasicMaterial).opacity = Math.max(0, (1 - mp) * 0.92);
      }
    }
  } else if (rig.style === 'bifrost_god_blast') {
    const slamAt = 3.5;
    const strobe = 0.72 + 0.28 * Math.abs(Math.sin(elapsed * 42));
    const stormOn = elapsed < duration - 0.25;
    const cFade =
      elapsed < 1.1 ? elapsed / 1.1 : elapsed > duration - 1.4 ? Math.max(0, (duration - 0.25 - elapsed) / 1.15) : 1;

    rig.bifrostStormSprites?.forEach((sp, i) => {
      sp.visible = stormOn;
      if (stormOn) {
        const ud = sp.userData as { baseScale: number; ang: number; rad: number; baseY: number; phase: number };
        const swirl = ud.ang + elapsed * 0.28;
        sp.position.set(
          Math.cos(swirl) * ud.rad,
          ud.baseY + Math.sin(elapsed * 1.8 + ud.phase) * 0.45,
          Math.sin(swirl) * ud.rad
        );
        const sc = ud.baseScale * (0.72 + 0.34 * cFade);
        sp.scale.set(sc * 1.45, sc * 0.65, 1);
        const flashing = elapsed >= 1.8 && elapsed <= slamAt + 1.4;
        if (flashing && (i < 5 || Math.sin(elapsed * 30 + ud.phase) > 0.35)) {
          sp.material.color.set(i % 2 === 0 ? '#7dd3fc' : '#fde047');
          sp.material.opacity = (0.68 + strobe * 0.26) * cFade;
        } else {
          sp.material.color.set(i % 2 === 0 ? '#1e293b' : '#334155');
          sp.material.opacity = 0.74 * cFade;
        }
      }
    });

    const beamOn = elapsed >= 1.8 && elapsed <= duration - 0.4;
    const beamFade = elapsed > slamAt + 1.4 ? Math.max(0, 1 - (elapsed - (slamAt + 1.4)) / 1.35) : 1;
    rig.bifrostLayers?.forEach((layer, i) => {
      layer.visible = beamOn;
      if (beamOn) {
        const bp = elapsed < slamAt ? Math.min(1, (elapsed - 1.8) / 0.85) : 1;
        const pulse = 0.88 + Math.sin(elapsed * 28 + i * 1.1) * 0.14;
        const w = bp * pulse * (elapsed >= slamAt ? 1.38 : 0.9);
        layer.scale.set(w, 1, w);
        layer.rotation.y = elapsed * (i % 2 === 0 ? 2.6 : -2.6);
        const sm = layer.material as THREE.ShaderMaterial;
        sm.uniforms.uTime.value = elapsed * (1 + i * 0.18);
        sm.uniforms.uOpacity.value = (i === 0 ? 0.92 : 0.46) * beamFade * strobe;
      }
    });

    if (rig.bifrostSkyFlare) {
      rig.bifrostSkyFlare.visible = beamOn;
      if (beamOn) {
        rig.bifrostSkyFlare.scale.setScalar((10.5 + strobe * 6.5) * beamFade);
        rig.bifrostSkyFlare.material.opacity = 0.9 * beamFade;
      }
    }
    if (rig.bifrostGroundFlare) {
      rig.bifrostGroundFlare.visible = beamOn;
      if (beamOn) {
        rig.bifrostGroundFlare.scale.setScalar((9.0 + strobe * 8.0) * (elapsed >= slamAt ? 1.45 : 0.95) * beamFade);
        rig.bifrostGroundFlare.material.opacity = 0.95 * beamFade;
      }
    }

    const thunderActive = elapsed >= slamAt && elapsed <= duration - 0.3;
    rig.lightningBolts?.forEach((bolt, i) => {
      bolt.visible = thunderActive;
      if (thunderActive) {
        const tp = THREE.MathUtils.clamp((elapsed - slamAt) / 1.9, 0, 1);
        const ang = (i / 10) * Math.PI * 2 + Math.floor(elapsed * 18) * 0.25;
        bolt.position.set(0, 0.12, 0);
        bolt.rotation.set(0, ang, Math.sin(elapsed * 34 + i) * 0.12);
        const stretch = 0.72 + Math.pow(tp, 0.46) * 1.15;
        bolt.scale.set(stretch, 0.85 + strobe * 0.3, 1);
        (bolt.material as THREE.MeshBasicMaterial).opacity = Math.max(0, (1 - tp) * 0.95 * strobe);
      }
    });

    if (rig.thunderDome) {
      rig.thunderDome.visible = thunderActive;
      if (thunderActive) {
        const tp = THREE.MathUtils.clamp((elapsed - slamAt) / 1.85, 0, 1);
        rig.thunderDome.scale.setScalar(0.85 + Math.pow(tp, 0.5) * 9.8);
        const sm = rig.thunderDome.material as THREE.ShaderMaterial;
        sm.uniforms.uTime.value = elapsed;
        sm.uniforms.uOpacity.value = Math.max(0, (1 - tp) * 0.74);
      }
    }

    if (rig.bifrostScorch) {
      const scOn = elapsed >= 1.85 && elapsed <= duration - 0.2;
      rig.bifrostScorch.visible = scOn;
      if (scOn) {
        const exp = elapsed >= slamAt ? THREE.MathUtils.clamp((elapsed - slamAt) / 1.4, 0, 1) : 0;
        const fade = elapsed > duration - 1.2 ? Math.max(0, (duration - 0.2 - elapsed) / 1.0) : 1;
        rig.bifrostScorch.scale.setScalar(0.6 + exp * 1.35);
        (rig.bifrostScorch.material as THREE.MeshBasicMaterial).opacity = (0.72 + exp * 0.22) * fade;
      }
    }

    rig.bifrostDebris?.forEach(chunk => {
      const dt = elapsed - slamAt;
      const dOn = dt >= 0 && dt <= 2.3;
      chunk.visible = dOn;
      if (dOn) {
        const ud = chunk.userData as { ang: number; speedR: number; speedY: number; spinX: number; spinZ: number };
        const r = 0.9 + ud.speedR * dt;
        const y = Math.max(0.16, 0.45 + ud.speedY * dt - 6.8 * dt * dt);
        chunk.position.set(Math.cos(ud.ang) * r, y, Math.sin(ud.ang) * r);
        chunk.rotation.set(dt * ud.spinX, ud.ang, dt * ud.spinZ);
        chunk.scale.setScalar(dt > 1.75 ? Math.max(0.01, 1 - (dt - 1.75) / 0.55) : 1);
      }
    });
  } else if (rig.style === 'proton_cannon') {
    const fireAt = 2.35;
    const endFire = 4.35;
    if (rig.protonCannon) {
      rig.protonCannon.visible = elapsed >= 0.25 && elapsed <= duration - 0.35;
      if (rig.protonCannon.visible) {
        const deploy = Math.min(1, (elapsed - 0.25) / 0.75);
        const recoil = elapsed >= fireAt && elapsed < endFire ? Math.sin(elapsed * 38) * 0.08 - 0.22 : 0;
        rig.protonCannon.position
          .copy(_tmpVec.set(0, 1.48 + heroOffsetY, 0))
          .addScaledVector(right, 0.92 * deploy)
          .addScaledVector(fwd, -0.35 + recoil);
        rig.protonCannon.rotation.set(0, yaw, 0);
        rig.protonCannon.scale.setScalar(0.35 + deploy * 0.65);

        rig.cannonCoils?.forEach((coil, i) => {
          const glow = elapsed < fireAt ? 0.55 + Math.sin(elapsed * (12 + i * 3)) * 0.35 : 1.0;
          (coil.material as THREE.MeshBasicMaterial).opacity = glow;
        });
      }
    }

    if (rig.targetReticle) {
      rig.targetReticle.visible = elapsed >= 0.9 && elapsed < fireAt + 0.3;
      if (rig.targetReticle.visible) {
        rig.targetReticle.position.set(fwd.x * 7.5, 1.45 + heroOffsetY, fwd.z * 7.5);
        rig.targetReticle.rotation.set(0, yaw, elapsed * 3.8);
        const retScale = THREE.MathUtils.lerp(1.9, 0.78, Math.min(1, (elapsed - 0.9) / 1.3));
        rig.targetReticle.scale.setScalar(retScale);
        rig.targetReticle.children.forEach(c => {
          ((c as THREE.Mesh).material as THREE.MeshBasicMaterial).opacity = 0.85;
        });
      }
    }

    const beamOn = elapsed >= fireAt && elapsed <= endFire;
    if (rig.protonBeamGroup) {
      rig.protonBeamGroup.visible = beamOn;
      if (beamOn) {
        const bp = (elapsed - fireAt) / (endFire - fireAt);
        rig.protonBeamGroup.position
          .set(0, 1.48 + heroOffsetY, 0)
          .addScaledVector(right, 0.92)
          .addScaledVector(fwd, 2.95);
        rig.protonBeamGroup.rotation.set(0, yaw, elapsed * 9.5);
        const sLen = Math.min(1, bp * 6.5);
        const pulse = 0.95 + Math.sin(elapsed * 40) * 0.14;
        rig.protonBeamGroup.scale.set(pulse, pulse, sLen);
        const fade = bp < 0.82 ? 1 : Math.max(0, (1 - bp) / 0.18);
        rig.protonBeamGroup.children.forEach((child, idx) => {
          const baseOp = idx === 0 ? 0.98 : idx === 1 ? 0.72 : 0.68;
          const sm = (child as THREE.Mesh).material as THREE.ShaderMaterial;
          sm.uniforms.uTime.value = elapsed * (1.2 + idx * 0.25);
          sm.uniforms.uOpacity.value = baseOp * fade;
        });
      }
    }

    if (rig.protonMuzzleFlare) {
      rig.protonMuzzleFlare.visible = beamOn;
      if (beamOn) {
        rig.protonMuzzleFlare.position
          .set(0, 1.48 + heroOffsetY, 0)
          .addScaledVector(right, 0.92)
          .addScaledVector(fwd, 3.0);
        rig.protonMuzzleFlare.scale.setScalar(4.8 + Math.sin(elapsed * 48) * 1.4);
        rig.protonMuzzleFlare.material.opacity = 0.94;
      }
    }
    if (rig.protonImpactFlare) {
      rig.protonImpactFlare.visible = beamOn && elapsed >= fireAt + 0.2;
      if (rig.protonImpactFlare.visible) {
        rig.protonImpactFlare.position.set(fwd.x * 17, 1.55, fwd.z * 17);
        rig.protonImpactFlare.scale.setScalar(8.5 + Math.sin(elapsed * 38) * 2.2);
        rig.protonImpactFlare.material.opacity = 0.92;
      }
    }

    if (rig.protonExplosion) {
      const exOn = elapsed >= 3.25 && elapsed <= duration - 0.2;
      rig.protonExplosion.visible = exOn;
      if (exOn) {
        const ep = THREE.MathUtils.clamp((elapsed - 3.25) / 1.85, 0, 1);
        rig.protonExplosion.position.set(fwd.x * 17, 1.5, fwd.z * 17);
        rig.protonExplosion.scale.setScalar(0.65 + Math.pow(ep, 0.52) * 5.6);
        const sm = rig.protonExplosion.material as THREE.ShaderMaterial;
        sm.uniforms.uTime.value = elapsed * 1.3;
        sm.uniforms.uOpacity.value = Math.max(0, (1 - ep) * 0.88);
      }
    }

    if (rig.protonScorch) {
      const scOn = elapsed >= 3.1 && elapsed <= duration - 0.15;
      rig.protonScorch.visible = scOn;
      if (scOn) {
        const sp = THREE.MathUtils.clamp((elapsed - 3.1) / 2.2, 0, 1);
        rig.protonScorch.position.set(fwd.x * 17, 0.07, fwd.z * 17);
        rig.protonScorch.scale.setScalar(0.65 + sp * 1.35);
        (rig.protonScorch.material as THREE.MeshBasicMaterial).opacity = Math.max(0, (1 - sp * 0.85) * 0.86);
      }
    }
  } else if (rig.style === 'mirror_dimension') {
    const bindAt = 2.4;
    const beamAt = 4.1;

    if (rig.mandalaLeft && rig.mandalaRight) {
      const mOn = elapsed >= 0.15 && elapsed <= duration - 0.4;
      rig.mandalaLeft.visible = mOn;
      rig.mandalaRight.visible = mOn;
      if (rig.mandalaFlareL) rig.mandalaFlareL.visible = mOn;
      if (rig.mandalaFlareR) rig.mandalaFlareR.visible = mOn;
      if (mOn) {
        const mScale = Math.min(1, (elapsed - 0.15) / 0.8) * (elapsed > duration - 1.0 ? Math.max(0.05, (duration - 0.4 - elapsed) / 0.6) : 1);
        const yBase = 1.35 + heroOffsetY;
        rig.mandalaLeft.position.copy(_tmpVec.set(0, yBase, 0)).addScaledVector(right, -1.15).addScaledVector(fwd, 0.95);
        rig.mandalaRight.position.copy(_tmpVec.set(0, yBase, 0)).addScaledVector(right, 1.15).addScaledVector(fwd, 0.95);
        rig.mandalaLeft.rotation.set(0, yaw, elapsed * 2.8);
        rig.mandalaRight.rotation.set(0, yaw, -elapsed * 2.8);
        rig.mandalaLeft.scale.setScalar(mScale * 1.15);
        rig.mandalaRight.scale.setScalar(mScale * 1.15);
        if (rig.mandalaFlareL && rig.mandalaFlareR) {
          rig.mandalaFlareL.position.copy(rig.mandalaLeft.position);
          rig.mandalaFlareR.position.copy(rig.mandalaRight.position);
          const fSz = (2.6 + Math.sin(elapsed * 22) * 0.45) * mScale;
          rig.mandalaFlareL.scale.setScalar(fSz);
          rig.mandalaFlareR.scale.setScalar(fSz);
          rig.mandalaFlareL.material.opacity = 0.78 * mScale;
          rig.mandalaFlareR.material.opacity = 0.78 * mScale;
        }
      }
    }

    if (rig.mirrorCageDome) {
      const dOn = elapsed >= 0.8 && elapsed <= duration - 0.25;
      rig.mirrorCageDome.visible = dOn;
      if (dOn) {
        const inP = Math.min(1, (elapsed - 0.8) / 1.1);
        const outP = elapsed > duration - 1.2 ? Math.max(0, (duration - 0.25 - elapsed) / 0.95) : 1;
        rig.mirrorCageDome.rotation.y = elapsed * 0.22;
        rig.mirrorCageDome.scale.setScalar(0.65 + inP * 0.42);
        const sm = rig.mirrorCageDome.material as THREE.ShaderMaterial;
        sm.uniforms.uTime.value = elapsed;
        sm.uniforms.uOpacity.value = 0.45 * inP * outP;
      }
    }

    rig.mirrorShards?.forEach((sd, i) => {
      const sOn = elapsed >= 0.9 && elapsed <= duration - 0.3;
      sd.mesh.visible = sOn;
      if (sOn) {
        const rise = Math.min(1, (elapsed - 0.9) / 1.4);
        const fade = elapsed > duration - 1.2 ? Math.max(0, (duration - 0.3 - elapsed) / 0.9) : 1;
        const ang = sd.angle + elapsed * 0.42;
        sd.mesh.position.set(
          Math.cos(ang) * sd.radius,
          sd.baseY + rise * 2.2 + Math.sin(elapsed * 2.4 + i) * 0.35,
          Math.sin(ang) * sd.radius
        );
        sd.mesh.rotation.y = -ang + Math.sin(elapsed + i) * 0.25;
        sd.mesh.rotation.z = Math.sin(elapsed * 1.5 + i) * 0.2;
        (sd.mesh.material as THREE.MeshPhysicalMaterial).opacity = rise * fade * 0.48;
      }
    });

    const bandOn = elapsed >= bindAt && elapsed <= duration - 0.45;
    rig.crimsonBands?.forEach((band, i) => {
      band.visible = bandOn;
      if (bandOn) {
        const bp = Math.min(1, (elapsed - bindAt) / 1.0);
        const tighten = THREE.MathUtils.lerp(2.4, 0.95, bp);
        const fade = elapsed > beamAt + 1.4 ? Math.max(0, 1 - (elapsed - (beamAt + 1.4)) / 0.9) : 1;
        band.position.set(fwd.x * 6.5, 1.55, fwd.z * 6.5);
        band.rotation.set(elapsed * (2.6 + i), elapsed * 1.9, i * 1.1);
        band.scale.setScalar(tighten * (0.85 + i * 0.2));
        const sm = band.material as THREE.ShaderMaterial;
        sm.uniforms.uTime.value = elapsed * 1.4;
        sm.uniforms.uOpacity.value = 0.9 * fade;
      }
    });

    if (rig.agamottoEye) {
      const eyeOn = elapsed >= 3.2 && elapsed <= duration - 0.35;
      rig.agamottoEye.visible = eyeOn;
      if (eyeOn) {
        const ep = Math.min(1, (elapsed - 3.2) / 0.7);
        rig.agamottoEye.position.set(fwd.x * 1.35, 1.65 + heroOffsetY, fwd.z * 1.35);
        rig.agamottoEye.rotation.set(0, yaw, elapsed * 3.2);
        rig.agamottoEye.scale.setScalar(0.5 + ep * 0.85);
        if (rig.agamottoCore) {
          const sm = rig.agamottoCore.material as THREE.ShaderMaterial;
          sm.uniforms.uTime.value = elapsed;
          sm.uniforms.uOpacity.value = 0.96;
        }
      }
    }

    if (rig.agamottoBeam) {
      const gOn = elapsed >= beamAt && elapsed <= duration - 0.45;
      rig.agamottoBeam.visible = gOn;
      if (gOn) {
        const gp = THREE.MathUtils.clamp((elapsed - beamAt) / 1.8, 0, 1);
        rig.agamottoBeam.position.set(fwd.x * 1.35, 1.65 + heroOffsetY, fwd.z * 1.35);
        rig.agamottoBeam.rotation.set(0, yaw, 0);
        const pulse = 0.9 + Math.sin(elapsed * 32) * 0.16;
        rig.agamottoBeam.scale.set(pulse, pulse, Math.min(1, gp * 4.5));
        const sm = rig.agamottoBeam.material as THREE.ShaderMaterial;
        sm.uniforms.uTime.value = elapsed * 1.3;
        sm.uniforms.uOpacity.value = gp < 0.75 ? 0.9 : Math.max(0, 0.9 * (1 - (gp - 0.75) / 0.25));
      }
    }
  }
}
