import * as THREE from 'three';
import {
  createDeepSpaceNebulaMaterial,
  createEnergyBeamMaterial,
  createFresnelCageMaterial,
  createJaggedLightningGeometry,
  createRadialGlowTexture,
  createShadowVoidMaterial,
  createSoftSmokeTexture,
  createSolarPlasmaMaterial,
  createVortexFunnelMaterial,
} from './realisticVfxShaders';

export type Batch3Style =
  | 'lantern_construct_assault'
  | 'shazam_living_lightning'
  | 'batwing_orbital_strike'
  | 'amazonian_shockwave'
  | 'atlantean_tsunami';

export interface Batch3PropRig {
  style: Batch3Style;
  group: THREE.Group;
  dispose: () => void;
  // Green Lantern: Deep-Space Emerald Prison (Power Battery + starry nebula dome + hex Fresnel cages + volumetric tethers)
  lanternHalo?: THREE.Group;
  lanternBattery?: THREE.Group;
  lanternHandFlare?: THREE.Sprite;
  emeraldSpaceDome?: THREE.Group;
  emeraldCages?: THREE.Group[];
  lanternTethers?: THREE.Mesh[];
  lanternBurst?: THREE.Mesh;
  lanternBurstHalo?: THREE.Sprite;
  // Shazam: The Power of Shazam (stormcloud canopy + jagged branching 3D Living Lightning + GLSL plasma sheath/dome + flares + scorch + debris)
  livingLightningPillar?: THREE.Group;
  shazamBolts?: THREE.Mesh[];
  zeusDome?: THREE.Mesh;
  shazamHalo?: THREE.Mesh;
  shazamStormClouds?: THREE.Sprite[];
  shazamSkyFlare?: THREE.Sprite;
  shazamGroundFlare?: THREE.Sprite;
  shazamScorch?: THREE.Mesh;
  shazamDebris?: THREE.Mesh[];
  // Batman: Bat Swarm Blackout & Batmobile Multi-Takedown (40 sculpted bats + shadow void + ExtrudeGeometry Batmobile + drift smoke + bursts)
  batSwarm?: Array<{ group: THREE.Group; leftWing: THREE.Mesh; rightWing: THREE.Mesh; angle: number; radius: number; height: number; speed: number; phase: number }>;
  blackoutDome?: THREE.Mesh;
  batmobile?: THREE.Group;
  batmobileSmoke?: THREE.Sprite[];
  smokePuffs?: THREE.Mesh[];
  missileBlasts?: THREE.Mesh[];
  // Wonder Woman: Bracelets of Submission & Lasso of Truth (golden Lasso snare + wrist flare sprite + GLSL shockwave dome + jagged 3D Zeus lightning + scorch + debris)
  lassoRings?: THREE.Mesh[];
  braceletFlare?: THREE.Sprite;
  amazonShockRings?: THREE.Mesh[];
  amazonDome?: THREE.Mesh;
  zeusSpears?: THREE.Mesh[];
  amazonScorch?: THREE.Mesh;
  amazonDebris?: THREE.Mesh[];
  // Aquaman: Atlantean Rage (3D Trident of Atlan + maelstrom vortex + GLSL curving tsunami tidal wall + sea-spray sprites + volumetric geysers)
  tridentMesh?: THREE.Group;
  maelstromRings?: THREE.Mesh[];
  tsunamiWall?: THREE.Group;
  tsunamiSpraySprites?: THREE.Sprite[];
  tridentFlare?: THREE.Sprite;
  geyserPillars?: Array<{ mesh: THREE.Mesh; cap: THREE.Sprite; angle: number; radius: number }>;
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

const _upAxis3 = new THREE.Vector3(0, 1, 0);
const _ringHand = new THREE.Vector3();
const _tDir = new THREE.Vector3();
const _tQuat = new THREE.Quaternion();
const _carFrom = new THREE.Vector3();
const _carTo = new THREE.Vector3();
const _carLook = new THREE.Vector3();

function resolveBatch3Targets(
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
    const ang = (i / 4) * Math.PI * 2 + 0.45;
    return center.clone().addScaledVector(right, Math.cos(ang) * 4.2).addScaledVector(fwd, Math.sin(ang) * 4.2);
  });
  return { center, points: pts };
}

// -----------------------------------------------------------------------------
// 1. GREEN LANTERN — EMERALD DEEP-SPACE PRISON & POWER BATTERY IMPLOSION
// -----------------------------------------------------------------------------
function buildPowerBattery(): THREE.Group {
  const bat = new THREE.Group();
  const metalMat = new THREE.MeshPhysicalMaterial({
    color: '#064e3b',
    emissive: '#059669',
    emissiveIntensity: 0.42,
    metalness: 0.88,
    roughness: 0.2,
    clearcoat: 0.9,
    clearcoatRoughness: 0.14,
    transparent: true,
    opacity: 0.0,
  });
  // Sculpted upper & lower tapered housing bells
  const topCap = new THREE.Mesh(new THREE.CylinderGeometry(0.95, 1.48, 0.78, 24), metalMat);
  topCap.position.y = 1.65;
  const botCap = new THREE.Mesh(new THREE.CylinderGeometry(1.48, 1.05, 0.82, 24), metalMat.clone());
  botCap.position.y = -1.65;
  // Protective armored vertical lantern struts
  for (let i = 0; i < 4; i++) {
    const ang = (i / 4) * Math.PI * 2 + Math.PI / 4;
    const strut = new THREE.Mesh(new THREE.BoxGeometry(0.22, 2.7, 0.22), metalMat.clone());
    strut.position.set(Math.cos(ang) * 1.38, 0, Math.sin(ang) * 1.38);
    strut.rotation.y = -ang;
    bat.add(strut);
  }
  // Curved metallic handle arch on top
  const handle = new THREE.Mesh(new THREE.TorusGeometry(0.75, 0.1, 10, 24, Math.PI), metalMat.clone());
  handle.position.y = 2.02;
  bat.add(handle);
  // Boiling GLSL emerald plasma core inside the lantern glass
  const coreGlass = new THREE.Mesh(
    new THREE.SphereGeometry(1.22, 32, 24),
    createSolarPlasmaMaterial('#ffffff', '#4ade80', '#059669')
  );
  coreGlass.name = 'batteryCore';
  // Orbiting emerald energy gyro rings
  const rimA = new THREE.Mesh(new THREE.TorusGeometry(1.9, 0.08, 10, 40), makeAdditive('#bbf7d0', 0.0));
  const rimB = new THREE.Mesh(new THREE.TorusGeometry(2.38, 0.06, 10, 44), makeAdditive('#22c55e', 0.0));
  rimB.rotation.x = Math.PI / 2;
  bat.add(topCap, botCap, coreGlass, rimA, rimB);
  return bat;
}

function buildEmeraldCage(): THREE.Group {
  const cage = new THREE.Group();
  // Smooth animated hexagonal energy-lattice Fresnel sphere shield
  const shell = new THREE.Mesh(
    new THREE.SphereGeometry(1.42, 32, 24),
    createFresnelCageMaterial('#10b981', '#bbf7d0')
  );
  shell.name = 'cageShader';
  const bandA = new THREE.Mesh(new THREE.TorusGeometry(1.52, 0.045, 8, 36), makeAdditive('#bbf7d0', 0.0));
  const bandB = new THREE.Mesh(new THREE.TorusGeometry(1.52, 0.045, 8, 36), makeAdditive('#4ade80', 0.0));
  bandB.rotation.x = Math.PI / 2;
  cage.add(shell, bandA, bandB);
  return cage;
}

function buildLanternConstructRig(): Batch3PropRig {
  const group = new THREE.Group();

  // Iconic Green Lantern Emblem Ring Halo hovering behind him
  const lanternHalo = new THREE.Group();
  const outer = new THREE.Mesh(new THREE.RingGeometry(1.75, 1.98, 44), makeAdditive('#22c55e', 0.0));
  const inner = new THREE.Mesh(new THREE.RingGeometry(0.88, 1.1, 36), makeAdditive('#86efac', 0.0));
  const topBar = new THREE.Mesh(new THREE.BoxGeometry(2.1, 0.22, 0.08), makeAdditive('#4ade80', 0.0));
  topBar.position.y = 1.1;
  const botBar = new THREE.Mesh(new THREE.BoxGeometry(2.1, 0.22, 0.08), makeAdditive('#4ade80', 0.0));
  botBar.position.y = -1.1;
  lanternHalo.add(outer, inner, topBar, botBar);
  lanternHalo.visible = false;
  group.add(lanternHalo);

  // Glowing power-ring lens flare on GL's raised hand
  const handTex = createRadialGlowTexture('rgba(187,247,208,0.95)', 'rgba(16,185,129,0.52)', 128);
  const lanternHandFlare = new THREE.Sprite(
    new THREE.SpriteMaterial({
      map: handTex,
      transparent: true,
      opacity: 0,
      blending: THREE.AdditiveBlending,
      depthWrite: false,
    })
  );
  lanternHandFlare.visible = false;
  group.add(lanternHandFlare);

  // Swirling cosmic emerald deep-space nebula sky-dome + 220 crisp twinkling stars!
  const emeraldSpaceDome = new THREE.Group();
  const skyShell = new THREE.Mesh(
    new THREE.SphereGeometry(18.0, 36, 26),
    createDeepSpaceNebulaMaterial('#011510', '#065f46', '#34d399')
  );
  emeraldSpaceDome.add(skyShell);
  const starCount = 220;
  const starPositions = new Float32Array(starCount * 3);
  for (let i = 0; i < starCount; i++) {
    const theta = Math.random() * Math.PI * 2;
    const phi = Math.acos(2 * Math.random() - 1);
    const r = 14.2 + Math.random() * 2.8;
    starPositions[i * 3] = r * Math.sin(phi) * Math.cos(theta);
    starPositions[i * 3 + 1] = Math.abs(r * Math.cos(phi)) + 0.6;
    starPositions[i * 3 + 2] = r * Math.sin(phi) * Math.sin(theta);
  }
  const starGeo = new THREE.BufferGeometry();
  starGeo.setAttribute('position', new THREE.BufferAttribute(starPositions, 3));
  const starField = new THREE.Points(
    starGeo,
    new THREE.PointsMaterial({
      color: '#ecfdf5',
      size: 0.28,
      transparent: true,
      opacity: 0.0,
      blending: THREE.AdditiveBlending,
      depthWrite: false,
    })
  );
  emeraldSpaceDome.add(starField);
  emeraldSpaceDome.visible = false;
  group.add(emeraldSpaceDome);

  // Giant hovering sculpted Green Lantern Power Battery above the enemies
  const lanternBattery = buildPowerBattery();
  lanternBattery.visible = false;
  group.add(lanternBattery);

  // 4 individual Hex-Lattice Fresnel Emerald Cages + volumetric GLSL tether beams
  const emeraldCages: THREE.Group[] = [];
  const lanternTethers: THREE.Mesh[] = [];
  const tetherGeo = new THREE.CylinderGeometry(0.065, 0.11, 1, 12, 1, true);
  tetherGeo.translate(0, 0.5, 0);
  for (let i = 0; i < 4; i++) {
    const cage = buildEmeraldCage();
    cage.visible = false;
    group.add(cage);
    emeraldCages.push(cage);

    const beam = new THREE.Mesh(tetherGeo.clone(), createEnergyBeamMaterial('#ecfdf5', '#10b981'));
    beam.visible = false;
    group.add(beam);
    lanternTethers.push(beam);
  }

  // Boiling GLSL aerial emerald starburst on cage implosion + soft flare halo
  const lanternBurst = new THREE.Mesh(
    new THREE.SphereGeometry(2.6, 32, 24),
    createSolarPlasmaMaterial('#ffffff', '#86efac', '#059669')
  );
  lanternBurst.visible = false;
  group.add(lanternBurst);

  const burstTex = createRadialGlowTexture('rgba(187,247,208,0.92)', 'rgba(16,185,129,0.45)', 256);
  const lanternBurstHalo = new THREE.Sprite(
    new THREE.SpriteMaterial({
      map: burstTex,
      transparent: true,
      opacity: 0,
      blending: THREE.AdditiveBlending,
      depthWrite: false,
    })
  );
  lanternBurstHalo.visible = false;
  group.add(lanternBurstHalo);

  return {
    style: 'lantern_construct_assault',
    group,
    lanternHalo,
    lanternBattery,
    lanternHandFlare,
    emeraldSpaceDome,
    emeraldCages,
    lanternTethers,
    lanternBurst,
    lanternBurstHalo,
    dispose: () => disposeGroup(group),
  };
}

// -----------------------------------------------------------------------------
// 2. SHAZAM — THE POWER OF SHAZAM (Realistic Stormcloud & Jagged Living Lightning)
// -----------------------------------------------------------------------------
function buildShazamLightningRig(): Batch3PropRig {
  const group = new THREE.Group();

  // Layered overhead stormcloud canopy illuminated from within when Zeus's bolt strikes
  const cloudTex = createSoftSmokeTexture(128);
  const shazamStormClouds: THREE.Sprite[] = [];
  for (let i = 0; i < 14; i++) {
    const ang = (i / 14) * Math.PI * 2 + (i % 3) * 0.25;
    const rad = i < 4 ? 1.8 + i * 0.9 : 5.2 + (i % 4) * 2.7;
    const mat = new THREE.SpriteMaterial({
      map: cloudTex,
      color: i % 2 === 0 ? '#1e293b' : '#334155',
      transparent: true,
      opacity: 0,
      depthWrite: false,
    });
    const sprite = new THREE.Sprite(mat);
    sprite.position.set(Math.cos(ang) * rad, 15.2 + (i % 3) * 1.65, Math.sin(ang) * rad);
    const baseScale = i < 4 ? 11.5 : 8.5 + (i % 3) * 2.5;
    sprite.scale.set(baseScale * 1.45, baseScale * 0.68, 1);
    sprite.userData = { baseScale, ang, rad, baseY: sprite.position.y, phase: i * 0.9 };
    sprite.visible = false;
    group.add(sprite);
    shazamStormClouds.push(sprite);
  }

  // Sky origin & ground strike lens flares
  const flareTex = createRadialGlowTexture('#fef08a', '#38bdf8', 128);
  const shazamSkyFlare = new THREE.Sprite(
    new THREE.SpriteMaterial({
      map: flareTex,
      transparent: true,
      opacity: 0,
      blending: THREE.AdditiveBlending,
      depthWrite: false,
    })
  );
  shazamSkyFlare.position.set(0, 24.5, 0);
  shazamSkyFlare.visible = false;
  group.add(shazamSkyFlare);

  const shazamGroundFlare = new THREE.Sprite(
    new THREE.SpriteMaterial({
      map: flareTex,
      transparent: true,
      opacity: 0,
      blending: THREE.AdditiveBlending,
      depthWrite: false,
    })
  );
  shazamGroundFlare.position.set(0, 1.0, 0);
  shazamGroundFlare.visible = false;
  group.add(shazamGroundFlare);

  // Main jagged 3D Living Lightning pillar + coiled gold arc + GLSL volumetric sheath + 6 sky fork branches
  const livingLightningPillar = new THREE.Group();
  const mainBolt = new THREE.Mesh(
    createJaggedLightningGeometry(new THREE.Vector3(0, 28, 0), new THREE.Vector3(0, 0.2, 0), 14, 1.5, 0.36, 1.7),
    makeAdditive('#ffffff', 0.0, false)
  );
  mainBolt.userData = { isSheath: false, baseOpacity: 0.98 };
  livingLightningPillar.add(mainBolt);

  const twinArc = new THREE.Mesh(
    createJaggedLightningGeometry(new THREE.Vector3(0.35, 28, -0.2), new THREE.Vector3(-0.15, 0.25, 0.15), 12, 2.15, 0.2, 4.9),
    makeAdditive('#fde047', 0.0, false)
  );
  twinArc.userData = { isSheath: false, baseOpacity: 0.92 };
  livingLightningPillar.add(twinArc);

  const sheathMat = createEnergyBeamMaterial('#ffffff', '#facc15');
  const auraCore = new THREE.Mesh(
    new THREE.CylinderGeometry(1.05, 2.25, 28, 22, 1, true),
    sheathMat
  );
  auraCore.position.y = 14;
  auraCore.userData = { isSheath: true };
  livingLightningPillar.add(auraCore);

  for (let i = 0; i < 6; i++) {
    const startY = 7.0 + i * 2.9;
    const forkAng = (i / 6) * Math.PI * 2 + 0.4;
    const forkR = 4.2 + (i % 3) * 1.45;
    const forkEndY = Math.max(0.8, startY - 5.2 - (i % 2) * 2.1);
    const fork = new THREE.Mesh(
      createJaggedLightningGeometry(
        new THREE.Vector3(0, startY, 0),
        new THREE.Vector3(Math.cos(forkAng) * forkR, forkEndY, Math.sin(forkAng) * forkR),
        7,
        0.95,
        0.11,
        11.3 + i * 3.7
      ),
      makeAdditive(i % 2 === 0 ? '#fef08a' : '#7dd3fc', 0.0, false)
    );
    fork.userData = { isSheath: false, baseOpacity: 0.88 };
    livingLightningPillar.add(fork);
  }
  livingLightningPillar.visible = false;
  group.add(livingLightningPillar);

  // 10 real jagged 3D radial lightning arcs crackling across the impact zone
  const shazamBolts: THREE.Mesh[] = [];
  for (let i = 0; i < 10; i++) {
    const endR = 5.4 + (i % 3) * 1.9;
    const endY = i % 2 === 0 ? 1.6 + (i % 3) * 0.8 : 4.2 + (i % 2) * 1.4;
    const bGeo = createJaggedLightningGeometry(
      new THREE.Vector3(0, 0.35, 0),
      new THREE.Vector3(endR, endY, 0),
      8,
      0.85,
      0.11,
      23.1 + i * 4.3
    );
    const bolt = new THREE.Mesh(
      bGeo,
      makeAdditive(i % 2 === 0 ? '#fef08a' : '#38bdf8', 0.0, false)
    );
    bolt.visible = false;
    group.add(bolt);
    shazamBolts.push(bolt);
  }

  // Chest-emblem expanding golden shock ring
  const shazamHalo = new THREE.Mesh(
    new THREE.TorusGeometry(2.2, 0.14, 12, 48),
    makeAdditive('#fde047', 0.0)
  );
  shazamHalo.rotation.x = Math.PI / 2;
  shazamHalo.visible = false;
  group.add(shazamHalo);

  // Boiling GLSL plasma dome expanding outward on strike
  const zeusDomeMat = createSolarPlasmaMaterial('#ffffff', '#fde047', '#38bdf8');
  const zeusDome = new THREE.Mesh(
    new THREE.SphereGeometry(2.3, 30, 22, 0, Math.PI * 2, 0, Math.PI * 0.54),
    zeusDomeMat
  );
  zeusDome.visible = false;
  group.add(zeusDome);

  // Molten electric ground scorch decal
  const scorchTex = createRadialGlowTexture('#fef08a', '#0ea5e9', 128);
  const shazamScorch = new THREE.Mesh(
    new THREE.CircleGeometry(7.2, 36),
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
  shazamScorch.rotation.x = -Math.PI / 2;
  shazamScorch.position.y = 0.06;
  shazamScorch.visible = false;
  group.add(shazamScorch);

  // 14 tumbling dark scorched asphalt/stone debris chunks blasted outward on impact
  const shazamDebris: THREE.Mesh[] = [];
  for (let i = 0; i < 14; i++) {
    const s = 0.18 + (i % 4) * 0.09;
    const chunk = new THREE.Mesh(
      new THREE.DodecahedronGeometry(s, 0),
      new THREE.MeshStandardMaterial({
        color: i % 3 === 0 ? '#334155' : '#1f2937',
        roughness: 0.9,
        metalness: 0.08,
      })
    );
    const ang = (i / 14) * Math.PI * 2 + (i % 3) * 0.18;
    chunk.userData = {
      ang,
      speedR: 3.6 + (i % 5) * 1.45,
      speedY: 5.5 + (i % 4) * 2.1,
      spinX: 3.5 + (i % 3) * 2.4,
      spinZ: 2.8 + (i % 4) * 1.9,
    };
    chunk.visible = false;
    group.add(chunk);
    shazamDebris.push(chunk);
  }

  return {
    style: 'shazam_living_lightning',
    group,
    livingLightningPillar,
    shazamBolts,
    zeusDome,
    shazamHalo,
    shazamStormClouds,
    shazamSkyFlare,
    shazamGroundFlare,
    shazamScorch,
    shazamDebris,
    dispose: () => disposeGroup(group),
  };
}

// -----------------------------------------------------------------------------
// 3. BATMAN — BAT SWARM BLACKOUT & SCULPTED BATMOBILE MULTI-TAKEDOWN
// -----------------------------------------------------------------------------
function buildFlappingBatMesh(): { group: THREE.Group; leftWing: THREE.Mesh; rightWing: THREE.Mesh } {
  const bat = new THREE.Group();
  const batMat = new THREE.MeshStandardMaterial({
    color: '#0a0e18',
    roughness: 0.65,
    metalness: 0.18,
    side: THREE.DoubleSide,
  });
  const body = new THREE.Mesh(new THREE.CapsuleGeometry(0.075, 0.24, 4, 8), batMat);
  body.rotation.x = Math.PI / 2;
  bat.add(body);
  // Pointed bat ears
  const earGeo = new THREE.ConeGeometry(0.032, 0.11, 4);
  const earL = new THREE.Mesh(earGeo, batMat);
  earL.position.set(-0.04, 0.075, 0.14);
  earL.rotation.z = 0.2;
  const earR = new THREE.Mesh(earGeo, batMat);
  earR.position.set(0.04, 0.075, 0.14);
  earR.rotation.z = -0.2;
  bat.add(earL, earR);

  // Scalloped curved bat-wing membrane using bezier curves
  const wShape = new THREE.Shape();
  wShape.moveTo(0, 0.08);
  wShape.quadraticCurveTo(0.24, 0.24, 0.45, 0.26);
  wShape.quadraticCurveTo(0.66, 0.12, 0.84, -0.02);
  wShape.quadraticCurveTo(0.58, -0.02, 0.5, -0.18);
  wShape.quadraticCurveTo(0.32, -0.04, 0.22, -0.16);
  wShape.quadraticCurveTo(0.1, -0.08, 0, -0.1);
  wShape.closePath();
  const wGeo = new THREE.ShapeGeometry(wShape, 6);
  wGeo.rotateX(-Math.PI / 2);

  const rightWing = new THREE.Mesh(wGeo, batMat);
  const leftWing = new THREE.Mesh(wGeo.clone(), batMat);
  leftWing.scale.x = -1;
  bat.add(leftWing, rightWing);
  return { group: bat, leftWing, rightWing };
}

function buildBatmobileModel(): THREE.Group {
  const car = new THREE.Group();
  const armorMat = new THREE.MeshPhysicalMaterial({
    color: '#0d1321',
    metalness: 0.88,
    roughness: 0.26,
    clearcoat: 0.85,
    clearcoatRoughness: 0.18,
  });
  const mattePlateMat = new THREE.MeshStandardMaterial({
    color: '#1e293b',
    metalness: 0.72,
    roughness: 0.48,
  });
  const glassMat = new THREE.MeshPhysicalMaterial({
    color: '#0f172a',
    emissive: '#92400e',
    emissiveIntensity: 0.55,
    metalness: 0.3,
    roughness: 0.08,
    clearcoat: 1.0,
    clearcoatRoughness: 0.05,
    transparent: true,
    opacity: 0.88,
  });
  const rimMat = new THREE.MeshStandardMaterial({
    color: '#475569',
    metalness: 0.92,
    roughness: 0.22,
  });
  const tireMat = new THREE.MeshStandardMaterial({
    color: '#09090b',
    roughness: 0.92,
    metalness: 0.08,
  });
  const amberGlowMat = new THREE.MeshBasicMaterial({ color: '#fbbf24' });
  const tailGlowMat = new THREE.MeshBasicMaterial({ color: '#ef4444' });

  // 1. Beveled ExtrudeGeometry Stealth Wedge Side Profile
  const profile = new THREE.Shape();
  profile.moveTo(-2.55, 0.34);
  profile.lineTo(-2.35, 0.96);
  profile.lineTo(-1.05, 1.08);
  profile.lineTo(-0.25, 1.32);
  profile.lineTo(0.85, 0.92);
  profile.lineTo(2.45, 0.62);
  profile.lineTo(2.92, 0.4);
  profile.lineTo(2.75, 0.26);
  profile.lineTo(-2.45, 0.26);
  profile.closePath();

  const hullGeo = new THREE.ExtrudeGeometry(profile, {
    depth: 1.88,
    bevelEnabled: true,
    bevelThickness: 0.14,
    bevelSize: 0.1,
    bevelSegments: 2,
  });
  hullGeo.center();
  hullGeo.rotateY(Math.PI / 2);
  const hull = new THREE.Mesh(hullGeo, armorMat);
  hull.position.set(0, 0.72, 0.15);
  car.add(hull);

  // 2. Sculpted armored side fenders, beveled bat-fins, headlights & dual GLSL afterburners
  for (const side of [-1, 1]) {
    const pod = new THREE.Mesh(new THREE.BoxGeometry(0.46, 0.48, 3.6), mattePlateMat);
    pod.position.set(side * 1.12, 0.6, 0.1);
    car.add(pod);

    const intake = new THREE.Mesh(new THREE.BoxGeometry(0.32, 0.26, 0.95), armorMat);
    intake.position.set(side * 1.02, 0.86, -0.55);
    car.add(intake);

    const finShape = new THREE.Shape();
    finShape.moveTo(0, 0);
    finShape.lineTo(-1.55, 0.12);
    finShape.lineTo(-1.95, 1.05);
    finShape.lineTo(-0.55, 0.68);
    finShape.lineTo(0, 0.3);
    finShape.closePath();
    const finGeo = new THREE.ExtrudeGeometry(finShape, {
      depth: 0.08,
      bevelEnabled: true,
      bevelThickness: 0.03,
      bevelSize: 0.02,
      bevelSegments: 1,
    });
    finGeo.rotateY(Math.PI / 2);
    const fin = new THREE.Mesh(finGeo, armorMat);
    fin.position.set(side * 0.92, 0.86, -0.92);
    fin.rotation.z = side * -0.22;
    car.add(fin);

    const lamp = new THREE.Mesh(new THREE.BoxGeometry(0.36, 0.12, 0.08), makeAdditive('#fef9c3', 0.98, false));
    lamp.position.set(side * 0.68, 0.56, 2.75);
    const beamGeo = new THREE.ConeGeometry(1.5, 11.5, 18, 1, true);
    beamGeo.rotateX(-Math.PI / 2);
    beamGeo.translate(0, 0, 5.75);
    const beam = new THREE.Mesh(beamGeo, createEnergyBeamMaterial('#fef9c3', '#94a3b8'));
    beam.position.set(side * 0.68, 0.56, 2.75);
    beam.name = 'headlightBeam';
    car.add(lamp, beam);

    const nozzle = new THREE.Mesh(new THREE.CylinderGeometry(0.28, 0.34, 0.55, 14), rimMat);
    nozzle.rotation.x = Math.PI / 2;
    nozzle.position.set(side * 0.38, 0.64, -2.55);
    const flameGeo = new THREE.ConeGeometry(0.26, 3.6, 14, 1, true);
    flameGeo.rotateX(-Math.PI / 2);
    flameGeo.translate(0, 0, -1.8);
    const jetFlame = new THREE.Mesh(flameGeo, createEnergyBeamMaterial('#ffffff', '#38bdf8'));
    jetFlame.position.set(side * 0.38, 0.64, -2.75);
    jetFlame.name = 'jetFlame';
    car.add(nozzle, jetFlame);
  }

  // 3. Tinted Clearcoat Cockpit Canopy + subtle amber dash glow
  const canopy = new THREE.Mesh(new THREE.BoxGeometry(1.16, 0.34, 1.55), glassMat);
  canopy.position.set(0, 1.24, -0.05);
  canopy.rotation.x = 0.14;
  const dashGlow = new THREE.Mesh(new THREE.BoxGeometry(0.9, 0.08, 0.2), amberGlowMat);
  dashGlow.position.set(0, 1.15, 0.52);
  car.add(canopy, dashGlow);

  // 4. Sleek Rear Crimson LED Brake Light Bar
  const tailBar = new THREE.Mesh(new THREE.BoxGeometry(1.75, 0.09, 0.08), tailGlowMat);
  tailBar.position.set(0, 0.88, -2.42);
  car.add(tailBar);

  // 5. Heavy Tactical Wide Tires (bigger rear!) with metallic rims & amber brake caliper accent
  const wheelCoords: Array<[number, number, number, number, number]> = [
    [-1.24, 0.48, 1.58, 0.48, 0.46],
    [1.24, 0.48, 1.58, 0.48, 0.46],
    [-1.36, 0.6, -1.55, 0.62, 0.62],
    [1.36, 0.6, -1.55, 0.62, 0.62],
  ];
  for (const [x, y, z, r, w] of wheelCoords) {
    const tire = new THREE.Mesh(new THREE.CylinderGeometry(r, r, w, 24), tireMat);
    tire.rotation.z = Math.PI / 2;
    tire.position.set(x, y, z);
    const rim = new THREE.Mesh(new THREE.CylinderGeometry(r * 0.62, r * 0.62, w + 0.03, 14), rimMat);
    rim.rotation.z = Math.PI / 2;
    rim.position.set(x, y, z);
    const caliperRing = new THREE.Mesh(new THREE.TorusGeometry(r * 0.48, 0.035, 8, 18), amberGlowMat);
    caliperRing.rotation.y = Math.PI / 2;
    caliperRing.position.set(x + (x > 0 ? w * 0.52 : -w * 0.52), y, z);
    car.add(tire, rim, caliperRing);
  }

  return car;
}

function buildBatwingOrbitalRig(): Batch3PropRig {
  const group = new THREE.Group();

  // 40 articulated curved-wing 3D bats bursting outward to plunge enemies into darkness
  const batSwarm: Array<{ group: THREE.Group; leftWing: THREE.Mesh; rightWing: THREE.Mesh; angle: number; radius: number; height: number; speed: number; phase: number }> = [];
  for (let i = 0; i < 40; i++) {
    const built = buildFlappingBatMesh();
    built.group.visible = false;
    group.add(built.group);
    batSwarm.push({
      ...built,
      angle: (i / 40) * Math.PI * 2 + (i % 3) * 0.35,
      radius: 2.0 + (i % 8) * 1.15,
      height: 0.75 + (i % 7) * 0.98,
      speed: 2.8 + (i % 5) * 0.68,
      phase: i * 1.43,
    });
  }

  // Living GLSL Shadow Void dome enveloping the enemy cluster!
  const blackoutDome = new THREE.Mesh(
    new THREE.SphereGeometry(18.5, 36, 26),
    createShadowVoidMaterial()
  );
  blackoutDome.visible = false;
  group.add(blackoutDome);

  // Sculpted composite 3D Batmobile ramming each enemy 1-by-1 inside the shadow void!
  const batmobile = buildBatmobileModel();
  batmobile.visible = false;
  group.add(batmobile);

  // Procedural tire-drift smoke cloud sprites trailing behind the Batmobile
  const smokeTex = createSoftSmokeTexture(128);
  const batmobileSmoke: THREE.Sprite[] = [];
  for (let i = 0; i < 10; i++) {
    const sp = new THREE.Sprite(
      new THREE.SpriteMaterial({
        map: smokeTex,
        color: i % 2 === 0 ? '#475569' : '#64748b',
        transparent: true,
        opacity: 0,
        depthWrite: false,
      })
    );
    sp.visible = false;
    group.add(sp);
    batmobileSmoke.push(sp);
  }

  // Dark smoke concealment puffs early around Batman
  const smokePuffs: THREE.Mesh[] = [];
  for (let i = 0; i < 6; i++) {
    const puff = new THREE.Mesh(
      new THREE.IcosahedronGeometry(1.15 + (i % 3) * 0.35, 1),
      new THREE.MeshStandardMaterial({
        color: '#1e293b',
        roughness: 0.96,
        metalness: 0,
        transparent: true,
        opacity: 0.0,
        depthWrite: false,
      })
    );
    puff.visible = false;
    group.add(puff);
    smokePuffs.push(puff);
  }

  // 4 boiling orange-gold spark impact bursts right as the Batmobile hits each target!
  const missileBlasts: THREE.Mesh[] = [];
  for (let i = 0; i < 4; i++) {
    const dome = new THREE.Mesh(
      new THREE.SphereGeometry(2.0, 26, 18),
      createSolarPlasmaMaterial('#ffffff', '#fbbf24', '#ea580c')
    );
    dome.visible = false;
    group.add(dome);
    missileBlasts.push(dome);
  }

  return {
    style: 'batwing_orbital_strike',
    group,
    batSwarm,
    blackoutDome,
    batmobile,
    batmobileSmoke,
    smokePuffs,
    missileBlasts,
    dispose: () => disposeGroup(group),
  };
}

// -----------------------------------------------------------------------------
// 4. WONDER WOMAN — BRACELETS OF SUBMISSION & LASSO OF TRUTH
// -----------------------------------------------------------------------------
function buildAmazonianShockwaveRig(): Batch3PropRig {
  const group = new THREE.Group();

  // Spiraling golden Lasso of Truth tether rings
  const lassoRings: THREE.Mesh[] = [];
  for (let i = 0; i < 3; i++) {
    const ring = new THREE.Mesh(
      new THREE.TorusGeometry(2.4 + i * 1.15, 0.08, 12, 48),
      createEnergyBeamMaterial('#fef08a', '#f59e0b')
    );
    ring.rotation.x = Math.PI / 2;
    ring.visible = false;
    group.add(ring);
    lassoRings.push(ring);
  }

  // Intense white-gold wrist-clash lens flare sprite right as Bracelets of Submission collide
  const braceletFlare = new THREE.Sprite(
    new THREE.SpriteMaterial({
      map: createRadialGlowTexture('#fef08a', '#38bdf8', 128),
      transparent: true,
      opacity: 0,
      blending: THREE.AdditiveBlending,
      depthWrite: false,
    })
  );
  braceletFlare.visible = false;
  group.add(braceletFlare);

  // 3 concentric Zeus-forged golden-white shockwave rings
  const amazonShockRings: THREE.Mesh[] = [];
  for (let i = 0; i < 3; i++) {
    const r = new THREE.Mesh(
      new THREE.RingGeometry(1.5, 2.38, 48),
      makeAdditive(i === 0 ? '#ffffff' : i === 1 ? '#fde047' : '#38bdf8', 0.0)
    );
    r.rotation.x = -Math.PI / 2;
    r.position.y = 0.28;
    r.visible = false;
    group.add(r);
    amazonShockRings.push(r);
  }

  // Expanding boiling GLSL golden-blue Amazonian blast dome
  const amazonDome = new THREE.Mesh(
    new THREE.SphereGeometry(2.2, 30, 22, 0, Math.PI * 2, 0, Math.PI * 0.54),
    createSolarPlasmaMaterial('#ffffff', '#fbbf24', '#38bdf8')
  );
  amazonDome.visible = false;
  group.add(amazonDome);

  // 10 real jagged 3D Zeus lightning arcs crackling outward from the bracelet clash
  const zeusSpears: THREE.Mesh[] = [];
  for (let i = 0; i < 10; i++) {
    const endR = 5.4 + (i % 3) * 1.9;
    const endY = i % 2 === 0 ? 1.8 + (i % 3) * 0.7 : 4.5 + (i % 2) * 1.3;
    const geo = createJaggedLightningGeometry(
      new THREE.Vector3(0, 0.5, 0),
      new THREE.Vector3(endR, endY, 0),
      8,
      0.85,
      0.11,
      41.2 + i * 3.7
    );
    const spear = new THREE.Mesh(geo, makeAdditive(i % 2 === 0 ? '#38bdf8' : '#fde047', 0.0, false));
    spear.visible = false;
    group.add(spear);
    zeusSpears.push(spear);
  }

  // Golden electric ground scorch decal
  const amazonScorch = new THREE.Mesh(
    new THREE.CircleGeometry(7.2, 36),
    new THREE.MeshBasicMaterial({
      map: createRadialGlowTexture('#fef08a', '#f59e0b', 128),
      transparent: true,
      opacity: 0,
      blending: THREE.AdditiveBlending,
      depthWrite: false,
      polygonOffset: true,
      polygonOffsetFactor: -2,
    })
  );
  amazonScorch.rotation.x = -Math.PI / 2;
  amazonScorch.position.y = 0.06;
  amazonScorch.visible = false;
  group.add(amazonScorch);

  // 12 tumbling asphalt/stone debris chunks blasted outward on clash
  const amazonDebris: THREE.Mesh[] = [];
  for (let i = 0; i < 12; i++) {
    const chunk = new THREE.Mesh(
      new THREE.DodecahedronGeometry(0.17 + (i % 4) * 0.08, 0),
      new THREE.MeshStandardMaterial({
        color: i % 2 === 0 ? '#334155' : '#1f2937',
        roughness: 0.9,
        metalness: 0.1,
      })
    );
    chunk.userData = {
      ang: (i / 12) * Math.PI * 2 + (i % 3) * 0.16,
      speedR: 3.8 + (i % 4) * 1.6,
      speedY: 5.2 + (i % 4) * 1.8,
      spinX: 3.8 + (i % 3) * 2.1,
      spinZ: 2.9 + (i % 4) * 1.7,
    };
    chunk.visible = false;
    group.add(chunk);
    amazonDebris.push(chunk);
  }

  return {
    style: 'amazonian_shockwave',
    group,
    lassoRings,
    braceletFlare,
    amazonShockRings,
    amazonDome,
    zeusSpears,
    amazonScorch,
    amazonDebris,
    dispose: () => disposeGroup(group),
  };
}

// -----------------------------------------------------------------------------
// 5. AQUAMAN — ATLANTEAN RAGE (Trident of Atlan + GLSL Maelstrom + Realistic Tsunami)
// -----------------------------------------------------------------------------
function buildTridentModel(): THREE.Group {
  const trident = new THREE.Group();
  const goldMat = new THREE.MeshStandardMaterial({
    color: '#eab308',
    emissive: '#a16207',
    emissiveIntensity: 0.75,
    metalness: 0.94,
    roughness: 0.16,
  });

  // Central shaft
  const shaft = new THREE.Mesh(new THREE.CylinderGeometry(0.09, 0.09, 4.2, 12), goldMat);
  shaft.position.y = 2.1;
  trident.add(shaft);

  // Center prong & twin curved side prongs
  const centerProng = new THREE.Mesh(new THREE.ConeGeometry(0.15, 1.35, 8), goldMat);
  centerProng.position.y = 4.85;
  trident.add(centerProng);

  const crossBar = new THREE.Mesh(new THREE.BoxGeometry(1.45, 0.16, 0.16), goldMat);
  crossBar.position.y = 4.15;
  trident.add(crossBar);

  for (const side of [-1, 1]) {
    const prong = new THREE.Mesh(new THREE.ConeGeometry(0.12, 1.05, 8), goldMat);
    prong.position.set(side * 0.65, 4.68, 0);
    prong.rotation.z = side * -0.14;
    trident.add(prong);
  }

  return trident;
}

function buildAtlanteanTsunamiRig(): Batch3PropRig {
  const group = new THREE.Group();

  const tridentMesh = buildTridentModel();
  tridentMesh.visible = false;
  group.add(tridentMesh);

  const tridentFlare = new THREE.Sprite(
    new THREE.SpriteMaterial({
      map: createRadialGlowTexture('#bae6fd', '#0284c7', 128),
      transparent: true,
      opacity: 0,
      blending: THREE.AdditiveBlending,
      depthWrite: false,
    })
  );
  tridentFlare.visible = false;
  group.add(tridentFlare);

  // 3 swirling Atlantean Maelstrom vortex rings flooding the ground
  const maelstromRings: THREE.Mesh[] = [];
  for (let i = 0; i < 3; i++) {
    const vr = new THREE.Mesh(
      new THREE.RingGeometry(2.2 + i * 2.1, 3.4 + i * 2.2, 48),
      createEnergyBeamMaterial(i % 2 === 0 ? '#bae6fd' : '#38bdf8', '#0284c7')
    );
    vr.rotation.x = -Math.PI / 2;
    vr.position.y = 0.24 + i * 0.06;
    vr.visible = false;
    group.add(vr);
    maelstromRings.push(vr);
  }

  // Towering curving GLSL Tsunami Tidal Wall surging forward across the arena
  const tsunamiWall = new THREE.Group();
  const waveBody = new THREE.Mesh(
    new THREE.CylinderGeometry(3.3, 4.4, 14.5, 28, 1, true, 0, Math.PI * 0.9),
    createVortexFunnelMaterial({ colorLow: '#0369a1', colorHigh: '#38bdf8', accentColor: '#e0f2fe' })
  );
  waveBody.rotation.z = Math.PI / 2;
  waveBody.position.y = 2.7;
  const waveCrestGeo = new THREE.CylinderGeometry(0.95, 1.45, 14.8, 22, 1, true);
  waveCrestGeo.rotateZ(Math.PI / 2);
  const waveCrest = new THREE.Mesh(
    waveCrestGeo,
    createEnergyBeamMaterial('#ffffff', '#bae6fd')
  );
  waveCrest.position.set(0, 5.2, 1.85);
  tsunamiWall.add(waveBody, waveCrest);
  tsunamiWall.visible = false;
  group.add(tsunamiWall);

  // 14 billowing sea-spray mist sprites riding across the tsunami crest & base
  const sprayTex = createSoftSmokeTexture(128);
  const tsunamiSpraySprites: THREE.Sprite[] = [];
  for (let i = 0; i < 14; i++) {
    const sp = new THREE.Sprite(
      new THREE.SpriteMaterial({
        map: sprayTex,
        color: i % 2 === 0 ? '#e0f2fe' : '#7dd3fc',
        transparent: true,
        opacity: 0,
        depthWrite: false,
      })
    );
    sp.visible = false;
    group.add(sp);
    tsunamiSpraySprites.push(sp);
  }

  // 6 erupting volumetric GLSL ocean geyser pillars with mist foam plumes
  const geyserPillars: Array<{ mesh: THREE.Mesh; cap: THREE.Sprite; angle: number; radius: number }> = [];
  for (let i = 0; i < 6; i++) {
    const angle = (i / 6) * Math.PI * 2 + 0.3;
    const radius = 5.5 + (i % 2) * 3.0;
    const pMesh = new THREE.Mesh(
      new THREE.CylinderGeometry(0.75, 1.55, 14, 20, 1, true),
      createVortexFunnelMaterial({ colorLow: '#0284c7', colorHigh: '#7dd3fc', accentColor: '#ffffff' })
    );
    pMesh.position.set(Math.cos(angle) * radius, 7, Math.sin(angle) * radius);
    pMesh.visible = false;
    group.add(pMesh);

    const cap = new THREE.Sprite(
      new THREE.SpriteMaterial({
        map: sprayTex,
        color: '#e0f2fe',
        transparent: true,
        opacity: 0,
        depthWrite: false,
      })
    );
    cap.position.set(Math.cos(angle) * radius, 13.8, Math.sin(angle) * radius);
    cap.visible = false;
    group.add(cap);

    geyserPillars.push({ mesh: pMesh, cap, angle, radius });
  }

  return {
    style: 'atlantean_tsunami',
    group,
    tridentMesh,
    tridentFlare,
    maelstromRings,
    tsunamiWall,
    tsunamiSpraySprites,
    geyserPillars,
    dispose: () => disposeGroup(group),
  };
}

export function buildBatch3PropRig(style: string): Batch3PropRig | null {
  switch (style) {
    case 'lantern_construct_assault':
      return buildLanternConstructRig();
    case 'shazam_living_lightning':
      return buildShazamLightningRig();
    case 'batwing_orbital_strike':
      return buildBatwingOrbitalRig();
    case 'amazonian_shockwave':
      return buildAmazonianShockwaveRig();
    case 'atlantean_tsunami':
      return buildAtlanteanTsunamiRig();
    default:
      return null;
  }
}

export function updateBatch3PropRig(
  rig: Batch3PropRig,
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

  if (rig.style === 'lantern_construct_assault') {
    const { center, points } = resolveBatch3Targets(origin, fwd, right, targetPositions);
    const liftStart = 1.05;
    const implodeAt = 4.55;

    if (rig.lanternHalo) {
      const on = elapsed >= 0.15 && elapsed <= duration - 0.3;
      rig.lanternHalo.visible = on;
      if (on) {
        const s = Math.min(1, (elapsed - 0.15) / 0.7) * (elapsed > duration - 1.0 ? Math.max(0.05, (duration - 0.3 - elapsed) / 0.7) : 1);
        rig.lanternHalo.position.set(fwd.x * -0.95, 1.85 + heroOffsetY, fwd.z * -0.95);
        rig.lanternHalo.rotation.set(0, yaw, elapsed * 0.85);
        rig.lanternHalo.scale.setScalar(s * 1.15);
        rig.lanternHalo.children.forEach(c => {
          ((c as THREE.Mesh).material as THREE.MeshBasicMaterial).opacity = 0.8 * s;
        });
      }
    }

    // Cosmic GLSL emerald deep-space nebula sky-dome + 220 crisp twinkling stars!
    if (rig.emeraldSpaceDome) {
      const dOn = elapsed >= 0.45 && elapsed <= duration - 0.2;
      rig.emeraldSpaceDome.visible = dOn;
      if (dOn) {
        const fadeIn = THREE.MathUtils.clamp((elapsed - 0.45) / 1.05, 0, 1);
        const fadeOut = elapsed >= implodeAt + 0.45 ? Math.max(0, 1 - (elapsed - (implodeAt + 0.45)) / 1.1) : 1;
        const alpha = fadeIn * fadeOut;
        rig.emeraldSpaceDome.position.set(center.x, 1.5, center.z);
        rig.emeraldSpaceDome.rotation.y = elapsed * 0.16;
        const sky = rig.emeraldSpaceDome.children[0] as THREE.Mesh;
        const stars = rig.emeraldSpaceDome.children[1] as THREE.Points;
        const sm = sky.material as THREE.ShaderMaterial;
        sm.uniforms.uTime.value = elapsed;
        sm.uniforms.uOpacity.value = 0.9 * alpha;
        (stars.material as THREE.PointsMaterial).opacity = 0.95 * alpha;
      }
    }

    // Giant hovering sculpted Green Lantern Power Battery with boiling GLSL plasma core
    if (rig.lanternBattery) {
      const bOn = elapsed >= 0.85 && elapsed <= duration - 0.3;
      rig.lanternBattery.visible = bOn;
      if (bOn) {
        const rise = THREE.MathUtils.clamp((elapsed - 0.85) / 1.05, 0, 1);
        const fadeOut = elapsed >= implodeAt + 0.4 ? Math.max(0, 1 - (elapsed - (implodeAt + 0.4)) / 0.95) : 1;
        rig.lanternBattery.position.set(center.x, 8.8 + Math.sin(elapsed * 2.5) * 0.35, center.z);
        rig.lanternBattery.rotation.y = elapsed * 1.25;
        rig.lanternBattery.scale.setScalar(0.35 + rise * 0.92);
        rig.lanternBattery.traverse(obj => {
          if (obj instanceof THREE.Mesh) {
            if (obj.material instanceof THREE.ShaderMaterial) {
              obj.material.uniforms.uTime.value = elapsed * 1.2;
              obj.material.uniforms.uOpacity.value = 0.95 * rise * fadeOut;
            } else {
              (obj.material as THREE.Material).opacity = 0.9 * rise * fadeOut;
            }
          }
        });
      }
    }

    // Individual Hex-Lattice Fresnel Emerald Cages lifting & trapping each enemy!
    _ringHand.set(right.x * 0.42 + fwd.x * 0.55, 1.55 + heroOffsetY, right.z * 0.42 + fwd.z * 0.55);
    if (rig.lanternHandFlare) {
      const hOn = elapsed >= 0.55 && elapsed < implodeAt + 0.1;
      rig.lanternHandFlare.visible = hOn;
      if (hOn) {
        rig.lanternHandFlare.position.copy(_ringHand);
        rig.lanternHandFlare.scale.setScalar(1.8 + Math.sin(elapsed * 30) * 0.35);
        rig.lanternHandFlare.material.opacity = 0.92;
      }
    }

    rig.emeraldCages?.forEach((cage, i) => {
      const hasTarget = i < points.length;
      const show = hasTarget && elapsed >= 0.65 && elapsed <= implodeAt + 0.55;
      cage.visible = show;
      const tether = rig.lanternTethers?.[i];
      if (tether) tether.visible = show && elapsed < implodeAt + 0.05;

      if (show) {
        const pt = points[i];
        const liftP = THREE.MathUtils.clamp((elapsed - liftStart) / 2.6, 0, 1);
        const liftSmooth = liftP * liftP * (3 - 2 * liftP);
        const ang = (i / Math.max(1, points.length)) * Math.PI * 2 + elapsed * 0.65;
        const orbX = THREE.MathUtils.lerp(pt.x, center.x + Math.cos(ang) * 4.1, liftSmooth);
        const orbZ = THREE.MathUtils.lerp(pt.z, center.z + Math.sin(ang) * 4.1, liftSmooth);
        const orbY = THREE.MathUtils.lerp(1.2, 5.2 + (i % 2) * 1.15, liftSmooth);

        cage.position.set(orbX, orbY, orbZ);
        cage.rotation.set(elapsed * 1.4 + i, elapsed * 1.9, i * 0.7);
        const implodeP = elapsed >= implodeAt ? THREE.MathUtils.clamp((elapsed - implodeAt) / 0.35, 0, 1) : 0;
        const sc = (0.35 + Math.min(1, (elapsed - 0.65) / 0.45) * 0.74) * Math.max(0.06, 1 - implodeP);
        cage.scale.setScalar(sc);
        cage.children.forEach(child => {
          const mat = (child as THREE.Mesh).material;
          if (mat instanceof THREE.ShaderMaterial) {
            mat.uniforms.uTime.value = elapsed;
            mat.uniforms.uOpacity.value = (1 - implodeP) * 0.94;
          } else {
            (mat as THREE.MeshBasicMaterial).opacity = 0.85 * (1 - implodeP);
          }
        });

        if (tether && tether.visible) {
          _tDir.set(orbX - _ringHand.x, orbY - _ringHand.y, orbZ - _ringHand.z);
          const dist = Math.max(0.2, _tDir.length());
          _tDir.normalize();
          _tQuat.setFromUnitVectors(_upAxis3, _tDir);
          tether.position.copy(_ringHand);
          tether.quaternion.copy(_tQuat);
          tether.scale.set(1, dist, 1);
          const sm = tether.material as THREE.ShaderMaterial;
          sm.uniforms.uTime.value = elapsed * 1.4;
          sm.uniforms.uOpacity.value = 0.88 * Math.min(1, (elapsed - 0.65) / 0.4);
        }
      }
    });

    if (rig.lanternBurst) {
      const bOn = elapsed >= implodeAt && elapsed <= duration - 0.15;
      rig.lanternBurst.visible = bOn;
      if (bOn) {
        const bp = THREE.MathUtils.clamp((elapsed - implodeAt) / 1.45, 0, 1);
        rig.lanternBurst.position.set(center.x, 5.5, center.z);
        rig.lanternBurst.scale.setScalar(0.8 + Math.pow(bp, 0.5) * 6.8);
        const sm = rig.lanternBurst.material as THREE.ShaderMaterial;
        sm.uniforms.uTime.value = elapsed * 1.5;
        sm.uniforms.uOpacity.value = Math.max(0, (1 - bp) * 0.82);
      }
    }
    if (rig.lanternBurstHalo) {
      const bOn = elapsed >= implodeAt && elapsed <= duration - 0.15;
      rig.lanternBurstHalo.visible = bOn;
      if (bOn) {
        const bp = THREE.MathUtils.clamp((elapsed - implodeAt) / 1.45, 0, 1);
        rig.lanternBurstHalo.position.set(center.x, 5.5, center.z);
        rig.lanternBurstHalo.scale.setScalar(12.0 + bp * 22.0);
        rig.lanternBurstHalo.material.opacity = Math.max(0, (1 - bp) * 0.86);
      }
    }
  } else if (rig.style === 'shazam_living_lightning') {
    const boltAt = 1.95;
    const slamAt = 3.2;
    const strobe = 0.72 + 0.28 * Math.abs(Math.sin(elapsed * 46));
    const boltFade = elapsed > slamAt + 0.6 ? Math.max(0, 1 - (elapsed - (slamAt + 0.6)) / 1.15) : 1;
    const stormOn = elapsed >= 0.2 && elapsed <= duration - 0.15;

    // Stormcloud canopy swirling overhead and flashing gold/blue inside when Zeus's bolt fires
    rig.shazamStormClouds?.forEach((cloud, i) => {
      cloud.visible = stormOn;
      if (stormOn) {
        const ud = cloud.userData as { baseScale: number; ang: number; rad: number; baseY: number; phase: number };
        const inP = Math.min(1, (elapsed - 0.2) / 1.0);
        const outP = elapsed > duration - 1.1 ? Math.max(0, (duration - 0.15 - elapsed) / 0.95) : 1;
        const swirl = ud.ang + elapsed * 0.24;
        cloud.position.set(
          Math.cos(swirl) * ud.rad,
          ud.baseY + Math.sin(elapsed * 1.6 + ud.phase) * 0.45,
          Math.sin(swirl) * ud.rad
        );
        const sc = ud.baseScale * (0.7 + 0.35 * inP);
        cloud.scale.set(sc * 1.45, sc * 0.68, 1);
        const flashing = elapsed >= boltAt && elapsed <= slamAt + 1.1;
        if (flashing && (i < 5 || Math.sin(elapsed * 32 + ud.phase) > 0.35)) {
          cloud.material.color.set(i % 2 === 0 ? '#fef08a' : '#7dd3fc');
          cloud.material.opacity = (0.72 + strobe * 0.24) * outP;
        } else {
          cloud.material.color.set(i % 2 === 0 ? '#1e293b' : '#334155');
          cloud.material.opacity = 0.74 * inP * outP;
        }
      }
    });

    // Main jagged 3D Living Lightning pillar + volumetric GLSL sheath + 6 fork branches
    if (rig.livingLightningPillar) {
      const pOn = elapsed >= boltAt && elapsed <= slamAt + 1.75;
      rig.livingLightningPillar.visible = pOn;
      if (pOn) {
        const strikeIn = Math.min(1, (elapsed - boltAt) / 0.08);
        rig.livingLightningPillar.rotation.y = Math.floor(elapsed * 22) * 1.25;
        rig.livingLightningPillar.scale.set(0.92 + Math.sin(elapsed * 52) * 0.12, strikeIn, 0.92 + Math.cos(elapsed * 48) * 0.12);
        rig.livingLightningPillar.children.forEach(c => {
          const mesh = c as THREE.Mesh;
          if (mesh.userData?.isSheath && mesh.material instanceof THREE.ShaderMaterial) {
            mesh.material.uniforms.uTime.value = elapsed;
            mesh.material.uniforms.uOpacity.value = 0.85 * boltFade * strobe;
          } else if (mesh.material instanceof THREE.MeshBasicMaterial) {
            mesh.material.opacity = ((mesh.userData?.baseOpacity as number) ?? 0.92) * boltFade * strobe;
          }
        });
      }
    }

    // Sky origin & ground strike lens flares
    if (rig.shazamSkyFlare) {
      const sfOn = elapsed >= boltAt - 0.12 && elapsed <= slamAt + 1.6;
      rig.shazamSkyFlare.visible = sfOn;
      if (sfOn) {
        rig.shazamSkyFlare.scale.setScalar((10.5 + strobe * 6.5) * boltFade);
        rig.shazamSkyFlare.material.opacity = 0.92 * boltFade;
      }
    }
    if (rig.shazamGroundFlare) {
      const gfOn = elapsed >= boltAt + 0.04 && elapsed <= slamAt + 1.8;
      rig.shazamGroundFlare.visible = gfOn;
      if (gfOn) {
        const slamBoost = elapsed >= slamAt ? 1.55 : 0.95;
        rig.shazamGroundFlare.scale.setScalar((8.5 + strobe * 7.5) * slamBoost * boltFade);
        rig.shazamGroundFlare.material.opacity = 0.96 * boltFade;
      }
    }

    if (rig.shazamHalo) {
      rig.shazamHalo.visible = elapsed >= 0.4 && elapsed <= duration - 0.45;
      if (rig.shazamHalo.visible) {
        rig.shazamHalo.position.y = 0.35 + heroOffsetY * 0.35;
        const slamExp = elapsed >= slamAt ? THREE.MathUtils.clamp((elapsed - slamAt) / 1.4, 0, 1) * 5.2 : 0;
        rig.shazamHalo.scale.setScalar(0.85 + Math.sin(elapsed * 18) * 0.18 + slamExp);
        (rig.shazamHalo.material as THREE.MeshBasicMaterial).opacity =
          elapsed >= slamAt ? Math.max(0, 0.9 * (1 - (elapsed - slamAt) / 1.75)) : 0.78;
      }
    }

    const burstOn = elapsed >= slamAt && elapsed <= duration - 0.25;
    rig.shazamBolts?.forEach((bolt, i) => {
      bolt.visible = burstOn;
      if (burstOn) {
        const tp = THREE.MathUtils.clamp((elapsed - slamAt) / 1.9, 0, 1);
        const ang = (i / 10) * Math.PI * 2 + Math.floor(elapsed * 20) * 0.31;
        bolt.position.set(0, 0.12, 0);
        bolt.rotation.set(0, ang, Math.sin(elapsed * 38 + i) * 0.14);
        const stretch = 0.7 + Math.pow(tp, 0.45) * 1.15;
        bolt.scale.set(stretch, 0.8 + strobe * 0.35, 1);
        (bolt.material as THREE.MeshBasicMaterial).opacity = Math.max(0, (1 - tp) * 0.96 * strobe);
      }
    });

    if (rig.zeusDome) {
      rig.zeusDome.visible = burstOn;
      if (burstOn) {
        const tp = THREE.MathUtils.clamp((elapsed - slamAt) / 1.85, 0, 1);
        rig.zeusDome.scale.setScalar(0.85 + Math.pow(tp, 0.48) * 10.2);
        const dMat = rig.zeusDome.material;
        if (dMat instanceof THREE.ShaderMaterial) {
          dMat.uniforms.uTime.value = elapsed;
          dMat.uniforms.uOpacity.value = Math.max(0, (1 - tp) * 0.78);
        }
      }
    }

    if (rig.shazamScorch) {
      const scOn = elapsed >= boltAt + 0.05 && elapsed <= duration - 0.15;
      rig.shazamScorch.visible = scOn;
      if (scOn) {
        const expand = elapsed >= slamAt ? THREE.MathUtils.clamp((elapsed - slamAt) / 1.4, 0, 1) : 0;
        const fade = elapsed > duration - 1.2 ? Math.max(0, (duration - 0.15 - elapsed) / 1.05) : 1;
        rig.shazamScorch.scale.setScalar(0.55 + expand * 1.35);
        (rig.shazamScorch.material as THREE.MeshBasicMaterial).opacity = Math.min(0.95, 0.72 + expand * 0.23) * fade;
      }
    }

    rig.shazamDebris?.forEach(chunk => {
      const dt = elapsed - slamAt;
      const dOn = dt >= 0 && dt <= 2.3;
      chunk.visible = dOn;
      if (dOn) {
        const ud = chunk.userData as { ang: number; speedR: number; speedY: number; spinX: number; spinZ: number };
        const r = 0.8 + ud.speedR * dt;
        const y = Math.max(0.16, 0.45 + ud.speedY * dt - 6.8 * dt * dt);
        chunk.position.set(Math.cos(ud.ang) * r, y, Math.sin(ud.ang) * r);
        chunk.rotation.set(dt * ud.spinX, ud.ang, dt * ud.spinZ);
        const sc = dt > 1.75 ? Math.max(0.01, 1 - (dt - 1.75) / 0.55) : 1;
        chunk.scale.setScalar(sc);
      }
    });
  } else if (rig.style === 'batwing_orbital_strike') {
    const { center, points } = resolveBatch3Targets(origin, fwd, right, targetPositions);
    const count = Math.max(1, points.length);
    const blackoutStart = 1.1;
    const carStart = 2.4;
    const carEnd = 5.8;
    const segDur = (carEnd - carStart) / count;

    // Smoke puffs billowing at Batman's feet early
    rig.smokePuffs?.forEach((puff, i) => {
      const sOn = elapsed >= 0.1 && elapsed < 2.2;
      puff.visible = sOn;
      if (sOn) {
        const sp = THREE.MathUtils.clamp(elapsed / 1.4, 0, 1);
        const ang = (i / 6) * Math.PI * 2;
        puff.position.set(Math.cos(ang) * (0.9 + sp * 3.8), 0.7 + sp * 0.9, Math.sin(ang) * (0.9 + sp * 3.8));
        puff.scale.setScalar(0.7 + sp * 1.45);
        (puff.material as THREE.MeshStandardMaterial).opacity = elapsed < 1.3 ? 0.62 * sp : Math.max(0, 0.62 * (1 - (elapsed - 1.3) / 0.9));
      }
    });

    // 40 articulated curved-wing bats swarming around the enemies to form the living shadow void!
    rig.batSwarm?.forEach(bt => {
      const bOn = elapsed >= 0.12 && elapsed <= duration - 0.3;
      bt.group.visible = bOn;
      if (bOn) {
        const flyP = THREE.MathUtils.clamp((elapsed - 0.12) / 1.35, 0, 1);
        const scatter = elapsed >= carEnd ? (elapsed - carEnd) * 10.5 : 0;
        const ang = bt.angle + elapsed * bt.speed;
        const r = THREE.MathUtils.lerp(1.1, bt.radius, flyP) + scatter;
        const cx = THREE.MathUtils.lerp(0, center.x, flyP);
        const cz = THREE.MathUtils.lerp(0, center.z, flyP);
        bt.group.position.set(
          cx + Math.cos(ang) * r,
          bt.height + Math.sin(elapsed * 5.2 + bt.phase) * 0.72 + scatter * 0.45,
          cz + Math.sin(ang) * r
        );
        bt.group.rotation.y = -ang;
        const flap = Math.sin(elapsed * 28 + bt.phase) * 0.76;
        bt.leftWing.rotation.z = -flap;
        bt.rightWing.rotation.z = flap;
      }
    });

    // Living GLSL Shadow Void dome plunging the enemies into creeping darkness!
    if (rig.blackoutDome) {
      const dOn = elapsed >= blackoutStart && elapsed <= duration - 0.2;
      rig.blackoutDome.visible = dOn;
      if (dOn) {
        const inP = THREE.MathUtils.clamp((elapsed - blackoutStart) / 0.95, 0, 1);
        const outP = elapsed >= carEnd ? Math.max(0, 1 - (elapsed - carEnd) / 1.1) : 1;
        rig.blackoutDome.position.set(center.x, 1.0, center.z);
        rig.blackoutDome.scale.setScalar(0.55 + inP * 0.55);
        const sm = rig.blackoutDome.material as THREE.ShaderMaterial;
        sm.uniforms.uTime.value = elapsed;
        sm.uniforms.uOpacity.value = 0.88 * inP * outP;
      }
    }

    // Sculpted 3D Batmobile screaming straight through each of the 3–4 enemies one by one!
    if (rig.batmobile) {
      const cOn = elapsed >= carStart && elapsed <= carEnd + 0.45;
      rig.batmobile.visible = cOn;
      if (cOn) {
        const localT = THREE.MathUtils.clamp(elapsed - carStart, 0, carEnd - carStart);
        const idx = Math.min(count - 1, Math.floor(localT / segDur));
        const sp = THREE.MathUtils.clamp((localT - idx * segDur) / segDur, 0, 1);
        const prev = idx === 0
          ? _carFrom.set(points[0].x - fwd.x * 9.5, 0, points[0].z - fwd.z * 9.5)
          : _carFrom.copy(points[idx - 1]);
        _carTo.copy(points[idx]);
        _carLook.subVectors(_carTo, prev).normalize();
        rig.batmobile.position.lerpVectors(prev, _carTo, Math.min(1.12, sp * 1.18));
        rig.batmobile.position.y = 0.0;
        rig.batmobile.rotation.set(0, Math.atan2(_carLook.x, _carLook.z), 0);

        // Animate volumetric headlight beams & flickering dual cyan jet afterburners
        rig.batmobile.traverse(obj => {
          if (obj instanceof THREE.Mesh && obj.material instanceof THREE.ShaderMaterial) {
            obj.material.uniforms.uTime.value = elapsed * 1.8;
            if (obj.name === 'jetFlame') {
              const jPulse = 0.85 + Math.sin(elapsed * 58) * 0.25;
              obj.scale.set(jPulse, jPulse, 0.85 + Math.sin(elapsed * 42) * 0.3);
              obj.material.uniforms.uOpacity.value = 0.94;
            } else {
              obj.material.uniforms.uOpacity.value = 0.42;
            }
          }
        });

        // Tire-drift smoke sprites trailing behind the Batmobile
        rig.batmobileSmoke?.forEach((sm, i) => {
          sm.visible = true;
          const back = 2.6 + i * 0.85 + ((elapsed * 5 + i) % 1.2);
          sm.position.set(
            rig.batmobile!.position.x - _carLook.x * back + Math.sin(elapsed * 9 + i) * 0.65,
            0.55 + i * 0.14,
            rig.batmobile!.position.z - _carLook.z * back + Math.cos(elapsed * 8 + i) * 0.65
          );
          sm.scale.setScalar(1.5 + i * 0.32);
          sm.material.opacity = Math.max(0.05, 0.36 - i * 0.032);
        });
      } else {
        rig.batmobileSmoke?.forEach(sm => {
          sm.visible = false;
        });
      }
    }

    // Boiling orange-gold impact spark bursts flashing right as the Batmobile hits each enemy!
    rig.missileBlasts?.forEach((blast, i) => {
      const hitAt = carStart + (i + 0.82) * segDur;
      const bOn = i < points.length && elapsed >= hitAt && elapsed <= hitAt + 0.9;
      blast.visible = bOn;
      if (bOn) {
        const bp = (elapsed - hitAt) / 0.9;
        blast.position.set(points[i].x, 1.15, points[i].z);
        blast.scale.setScalar(0.55 + Math.pow(bp, 0.48) * 2.5);
        const sm = blast.material as THREE.ShaderMaterial;
        sm.uniforms.uTime.value = elapsed * 2.0;
        sm.uniforms.uOpacity.value = Math.max(0, (1 - bp) * 0.92);
      }
    });
  } else if (rig.style === 'amazonian_shockwave') {
    const clashAt = 2.85;
    const strobe = 0.72 + 0.28 * Math.abs(Math.sin(elapsed * 44));

    // Golden Lasso of Truth sweeping outward with GLSL energy before the bracelet clash
    rig.lassoRings?.forEach((ring, i) => {
      const rOn = elapsed >= 0.25 && elapsed <= clashAt + 0.5;
      ring.visible = rOn;
      if (rOn) {
        const p = THREE.MathUtils.clamp((elapsed - 0.25) / 2.2, 0, 1);
        ring.position.y = 0.5 + i * 0.65 + heroOffsetY * 0.3;
        ring.rotation.z = elapsed * (2.6 + i * 1.1);
        ring.scale.setScalar(0.65 + p * 1.65);
        const sm = ring.material as THREE.ShaderMaterial;
        sm.uniforms.uTime.value = elapsed * 1.3;
        sm.uniforms.uOpacity.value =
          elapsed > clashAt ? Math.max(0, 0.9 * (1 - (elapsed - clashAt) / 0.5)) : 0.88;
      }
    });

    // Intense white-gold wrist-clash lens flare sprite right as Bracelets of Submission collide
    if (rig.braceletFlare) {
      const fOn = elapsed >= clashAt - 0.22 && elapsed <= clashAt + 1.1;
      rig.braceletFlare.visible = fOn;
      if (fOn) {
        const fp = Math.abs(elapsed - clashAt);
        rig.braceletFlare.position.set(fwd.x * 0.7, 1.35 + heroOffsetY, fwd.z * 0.7);
        rig.braceletFlare.scale.setScalar(Math.max(0.2, (1 - fp / 1.1) * 14.5));
        rig.braceletFlare.material.opacity = Math.max(0, (1 - fp / 1.1) * 0.98);
      }
    }

    const shockOn = elapsed >= clashAt && elapsed <= duration - 0.25;
    rig.amazonShockRings?.forEach((ring, i) => {
      const start = clashAt + i * 0.16;
      ring.visible = shockOn && elapsed >= start;
      if (ring.visible) {
        const sp = THREE.MathUtils.clamp((elapsed - start) / 2.1, 0, 1);
        ring.scale.setScalar(0.8 + Math.pow(sp, 0.55) * 10.5);
        (ring.material as THREE.MeshBasicMaterial).opacity = Math.max(0, (1 - sp) * 0.92);
      }
    });

    if (rig.amazonDome) {
      rig.amazonDome.visible = shockOn;
      if (shockOn) {
        const sp = THREE.MathUtils.clamp((elapsed - clashAt) / 2.1, 0, 1);
        rig.amazonDome.scale.setScalar(0.8 + Math.pow(sp, 0.5) * 11.2);
        const sm = rig.amazonDome.material as THREE.ShaderMaterial;
        sm.uniforms.uTime.value = elapsed;
        sm.uniforms.uOpacity.value = Math.max(0, (1 - sp) * 0.78);
      }
    }

    rig.zeusSpears?.forEach((sp, i) => {
      sp.visible = shockOn;
      if (shockOn) {
        const p = THREE.MathUtils.clamp((elapsed - clashAt) / 1.9, 0, 1);
        const ang = (i / 10) * Math.PI * 2 + Math.floor(elapsed * 20) * 0.28;
        sp.position.set(0, 0.16, 0);
        sp.rotation.set(0, ang, Math.sin(elapsed * 34 + i) * 0.14);
        const stretch = 0.75 + Math.pow(p, 0.45) * 1.15;
        sp.scale.set(stretch, 0.85 + strobe * 0.3, 1);
        (sp.material as THREE.MeshBasicMaterial).opacity = Math.max(0, (1 - p) * 0.96 * strobe);
      }
    });

    if (rig.amazonScorch) {
      const scOn = elapsed >= clashAt && elapsed <= duration - 0.15;
      rig.amazonScorch.visible = scOn;
      if (scOn) {
        const sp = THREE.MathUtils.clamp((elapsed - clashAt) / 1.6, 0, 1);
        const fade = elapsed > duration - 1.1 ? Math.max(0, (duration - 0.15 - elapsed) / 0.95) : 1;
        rig.amazonScorch.scale.setScalar(0.6 + sp * 1.35);
        (rig.amazonScorch.material as THREE.MeshBasicMaterial).opacity = 0.88 * fade;
      }
    }

    rig.amazonDebris?.forEach(chunk => {
      const dt = elapsed - clashAt;
      const dOn = dt >= 0 && dt <= 2.2;
      chunk.visible = dOn;
      if (dOn) {
        const ud = chunk.userData as { ang: number; speedR: number; speedY: number; spinX: number; spinZ: number };
        const r = 0.8 + ud.speedR * dt;
        const y = Math.max(0.16, 0.45 + ud.speedY * dt - 6.8 * dt * dt);
        chunk.position.set(Math.cos(ud.ang) * r, y, Math.sin(ud.ang) * r);
        chunk.rotation.set(dt * ud.spinX, ud.ang, dt * ud.spinZ);
        chunk.scale.setScalar(dt > 1.7 ? Math.max(0.01, 1 - (dt - 1.7) / 0.5) : 1);
      }
    });
  } else if (rig.style === 'atlantean_tsunami') {
    const waveAt = 2.85;

    if (rig.tridentMesh) {
      const tOn = elapsed >= 0.2 && elapsed <= duration - 0.35;
      rig.tridentMesh.visible = tOn;
      if (tOn) {
        const rise = Math.min(1, (elapsed - 0.2) / 1.6);
        rig.tridentMesh.position.set(fwd.x * 1.1, 0.9 + rise * 2.2 + Math.sin(elapsed * 4) * 0.18, fwd.z * 1.1);
        rig.tridentMesh.rotation.set(0.15, elapsed * 3.8, elapsed >= waveAt ? 0.45 : 0);
      }
    }
    if (rig.tridentFlare) {
      const tfOn = elapsed >= 0.4 && elapsed <= duration - 0.35;
      rig.tridentFlare.visible = tfOn;
      if (tfOn) {
        const rise = Math.min(1, (elapsed - 0.2) / 1.6);
        rig.tridentFlare.position.set(fwd.x * 1.1, 4.9 + rise * 2.2 + Math.sin(elapsed * 4) * 0.18, fwd.z * 1.1);
        const fSz = elapsed >= waveAt ? 7.5 + Math.sin(elapsed * 24) * 1.8 : 4.2;
        rig.tridentFlare.scale.setScalar(fSz);
        rig.tridentFlare.material.opacity = elapsed > duration - 1.0 ? Math.max(0, (duration - 0.35 - elapsed) / 0.65) : 0.86;
      }
    }

    rig.maelstromRings?.forEach((vr, i) => {
      const mOn = elapsed >= 0.3 && elapsed <= duration - 0.3;
      vr.visible = mOn;
      if (mOn) {
        const mp = Math.min(1, (elapsed - 0.3) / 1.5);
        const fade = elapsed > duration - 1.3 ? Math.max(0, (duration - 0.3 - elapsed) / 1.0) : 1;
        vr.rotation.z = elapsed * (i % 2 === 0 ? 2.4 : -2.0);
        vr.scale.setScalar(0.5 + mp * 1.1 + (elapsed >= waveAt ? 0.45 : 0));
        const sm = vr.material as THREE.ShaderMaterial;
        sm.uniforms.uTime.value = elapsed * 1.4;
        sm.uniforms.uOpacity.value = mp * fade * 0.82;
      }
    });

    const wOn = elapsed >= waveAt && elapsed <= duration - 0.2;
    if (rig.tsunamiWall) {
      rig.tsunamiWall.visible = wOn;
      if (wOn) {
        const wp = THREE.MathUtils.clamp((elapsed - waveAt) / 2.6, 0, 1);
        const travel = THREE.MathUtils.lerp(-3.5, 28, wp);
        rig.tsunamiWall.position.set(fwd.x * travel, 0, fwd.z * travel);
        rig.tsunamiWall.rotation.set(0, yaw, 0);
        const fade = wp < 0.7 ? 1 : Math.max(0, (1 - wp) / 0.3);
        const body = rig.tsunamiWall.children[0] as THREE.Mesh;
        const crest = rig.tsunamiWall.children[1] as THREE.Mesh;
        const bMat = body.material as THREE.ShaderMaterial;
        bMat.uniforms.uTime.value = elapsed * 1.6;
        bMat.uniforms.uOpacity.value = 0.88 * fade;
        const cMat = crest.material as THREE.ShaderMaterial;
        cMat.uniforms.uTime.value = elapsed * 2.1;
        cMat.uniforms.uOpacity.value = 0.92 * fade;

        rig.tsunamiSpraySprites?.forEach((sp, i) => {
          sp.visible = true;
          const xOff = -6.8 + (i / 13) * 13.6;
          const top = i % 2 === 0;
          sp.position.set(
            rig.tsunamiWall!.position.x + right.x * xOff + fwd.x * (top ? 1.5 : -0.6),
            top ? 5.1 + Math.sin(elapsed * 8 + i) * 0.7 : 1.1 + Math.sin(elapsed * 10 + i) * 0.5,
            rig.tsunamiWall!.position.z + right.z * xOff + fwd.z * (top ? 1.5 : -0.6)
          );
          sp.scale.setScalar((top ? 4.4 : 3.6) + (i % 3) * 0.9);
          sp.material.opacity = 0.56 * fade;
        });
      }
    } else {
      rig.tsunamiSpraySprites?.forEach(sp => {
        sp.visible = false;
      });
    }

    rig.geyserPillars?.forEach((gp, i) => {
      const start = waveAt - 0.4 + i * 0.14;
      const gOn = elapsed >= start && elapsed <= start + 2.5;
      gp.mesh.visible = gOn;
      gp.cap.visible = gOn;
      if (gOn) {
        const p = (elapsed - start) / 2.5;
        const rise = Math.sin(Math.min(1, p * 1.6) * Math.PI * 0.5);
        const fade = p < 0.6 ? 1 : Math.max(0, (1 - p) / 0.4);
        gp.mesh.scale.set(0.85, Math.max(0.1, rise), 0.85);
        gp.mesh.rotation.y = elapsed * (i % 2 === 0 ? 3.2 : -3.2);
        const gMat = gp.mesh.material as THREE.ShaderMaterial;
        gMat.uniforms.uTime.value = elapsed * 1.8;
        gMat.uniforms.uOpacity.value = 0.84 * fade;
        gp.cap.position.y = 13.8 * rise;
        gp.cap.scale.setScalar(3.2 + rise * 4.4);
        gp.cap.material.opacity = 0.78 * fade;
      }
    });
  }
}
