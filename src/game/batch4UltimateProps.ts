import * as THREE from 'three';
import {
  createEnergyBeamMaterial,
  createFresnelCageMaterial,
  createSolarPlasmaMaterial,
} from './realisticVfxShaders';

export type Batch4Style =
  | 'maximum_spider_web'
  | 'chaos_reality_erasure'
  | 'aether_five_elements'
  | 'truth_omniscient_verdict'
  | 'heiliea_seraphic_starfall';

export interface Batch4PropRig {
  style: Batch4Style;
  group: THREE.Group;
  dispose: () => void;
  // Spider-Man: Maximum Spider (4 Iron Spider waldoes + spinning web dome + 8 zip streaks + Venom burst)
  waldoes?: THREE.Group[];
  webDome?: THREE.Group;
  webZipStreaks?: Array<{ mesh: THREE.Mesh; dir: THREE.Vector3; offset: THREE.Vector3; delay: number }>;
  venomBurstDome?: THREE.Mesh;
  venomRings?: THREE.Mesh[];
  // Scarlet Witch: Reality Erasure (Hex distortion dome + 3 Chaos prism rings + 6 Chaos tendrils + erasure blast)
  hexDome?: THREE.Group;
  darkholdRings?: THREE.Group[];
  chaosTendrils?: THREE.Mesh[];
  erasureCore?: THREE.Mesh;
  erasureRings?: THREE.Mesh[];
  // The Aether (Maxwell): Five-Element Arcane Nova (5 elemental runestones + Astral Quill pillar + prism dome + ink rings)
  elementalStones?: Array<{ mesh: THREE.Group; baseAngle: number; color: string }>;
  astralPillar?: THREE.Group;
  prismDome?: THREE.Group;
  inkSealRings?: THREE.Mesh[];
  // The Truth: Omniscient Verdict (astrolabe All-Seeing Halo + 6 obelisk mirrors + inward beams + stasis pyramid + supernova)
  astrolabeHalo?: THREE.Group;
  truthObelisks?: THREE.Group[];
  revelationBeams?: THREE.Mesh[];
  stasisPyramid?: THREE.Mesh;
  verdictSupernova?: THREE.Mesh;
  verdictRings?: THREE.Mesh[];
  // Heiliea: Seraphic Starfall (unfolding pearl-pink Valkyrie wings + starlight halo + 10 shooting spears + sanctuary dome)
  valkyrieWings?: { left: THREE.Group; right: THREE.Group };
  starlightHalo?: THREE.Group;
  starfallSpears?: Array<{ mesh: THREE.Group; target: THREE.Vector3; delay: number }>;
  sanctuaryDome?: THREE.Mesh;
  sanctuaryRings?: THREE.Mesh[];
}

const _tmpVec = new THREE.Vector3();
const _tmpUp = new THREE.Vector3(0, 1, 0);
const _tmpQuat = new THREE.Quaternion();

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

// -----------------------------------------------------------------------------
// 1. SPIDER-MAN — MAXIMUM SPIDER (Iron Spider Waldoes + Web Dome + Blitz Streaks)
// -----------------------------------------------------------------------------
function buildIronSpiderWaldo(): THREE.Group {
  const waldo = new THREE.Group();
  const goldMat = new THREE.MeshStandardMaterial({
    color: '#fbbf24',
    emissive: '#d97706',
    emissiveIntensity: 0.45,
    metalness: 0.9,
    roughness: 0.22,
  });
  const redMat = new THREE.MeshStandardMaterial({
    color: '#dc2626',
    emissive: '#7f1d1d',
    emissiveIntensity: 0.35,
    metalness: 0.8,
    roughness: 0.28,
  });

  // Upper articulated strut rising from backpack harness
  const upper = new THREE.Mesh(new THREE.CylinderGeometry(0.08, 0.11, 2.2, 8), redMat);
  upper.position.set(0, 1.0, 0);
  upper.rotation.z = -0.35;
  waldo.add(upper);

  // Golden elbow joint
  const elbow = new THREE.Mesh(new THREE.OctahedronGeometry(0.18, 0), goldMat);
  elbow.position.set(0.4, 2.0, 0);
  waldo.add(elbow);

  // Forearm blade curving outward & forward
  const tip = new THREE.Mesh(new THREE.ConeGeometry(0.11, 2.65, 6), goldMat);
  tip.position.set(1.15, 1.7, 0.95);
  tip.rotation.set(0.9, 0, -0.78);
  waldo.add(tip);

  return waldo;
}

function buildMaximumSpiderRig(): Batch4PropRig {
  const group = new THREE.Group();

  // 4 articulated Iron Spider mechanical waldoes
  const waldoes: THREE.Group[] = [];
  for (let i = 0; i < 4; i++) {
    const w = buildIronSpiderWaldo();
    w.visible = false;
    group.add(w);
    waldoes.push(w);
  }

  // Giant translucent web-storm dome (wireframe dome + glowing concentric web rings)
  const webDome = new THREE.Group();
  const domeWire = new THREE.Mesh(
    new THREE.SphereGeometry(7.2, 16, 10, 0, Math.PI * 2, 0, Math.PI * 0.55),
    new THREE.MeshBasicMaterial({
      color: '#f8fafc',
      wireframe: true,
      transparent: true,
      opacity: 0.0,
      blending: THREE.AdditiveBlending,
      depthWrite: false,
    })
  );
  webDome.add(domeWire);
  for (let i = 0; i < 3; i++) {
    const webRing = new THREE.Mesh(
      new THREE.TorusGeometry(2.2 + i * 2.1, 0.055, 8, 36),
      makeAdditive(i % 2 === 0 ? '#f8fafc' : '#38bdf8', 0.0)
    );
    webRing.rotation.x = Math.PI / 2;
    webRing.position.y = 0.35 + i * 0.45;
    webDome.add(webRing);
  }
  webDome.visible = false;
  group.add(webDome);

  // 8 crisscrossing kinetic web-zip streak lines slicing across the dome
  const webZipStreaks: Array<{ mesh: THREE.Mesh; dir: THREE.Vector3; offset: THREE.Vector3; delay: number }> = [];
  for (let i = 0; i < 8; i++) {
    const angle = (i / 8) * Math.PI * 2 + 0.25;
    const elev = 0.18 + (i % 3) * 0.26;
    const dir = new THREE.Vector3(Math.cos(angle), elev, Math.sin(angle)).normalize();
    const offset = new THREE.Vector3(
      Math.cos(angle + Math.PI * 0.5) * ((i % 3) - 1) * 1.6,
      1.5 + (i % 4) * 0.7,
      Math.sin(angle + Math.PI * 0.5) * ((i % 3) - 1) * 1.6
    );
    const streakGeo = new THREE.CylinderGeometry(0.07, 0.18, 13.5, 10, 1, true);
    const streak = new THREE.Mesh(
      streakGeo,
      createEnergyBeamMaterial(
        i % 3 === 0 ? '#fca5a5' : i % 3 === 1 ? '#bae6fd' : '#ffffff',
        i % 3 === 0 ? '#ef4444' : i % 3 === 1 ? '#0284c7' : '#38bdf8'
      )
    );
    _tmpQuat.setFromUnitVectors(_tmpUp, dir);
    streak.quaternion.copy(_tmpQuat);
    streak.visible = false;
    group.add(streak);
    webZipStreaks.push({ mesh: streak, dir, offset, delay: i * 0.14 });
  }

  // Boiling GLSL bio-electric cyan-crimson Venom shockwave burst on finisher slam
  const venomBurstDome = new THREE.Mesh(
    new THREE.SphereGeometry(2.2, 28, 20, 0, Math.PI * 2, 0, Math.PI * 0.55),
    createSolarPlasmaMaterial('#ffffff', '#38bdf8', '#ef4444')
  );
  venomBurstDome.visible = false;
  group.add(venomBurstDome);

  const venomRings: THREE.Mesh[] = [];
  for (let i = 0; i < 2; i++) {
    const r = new THREE.Mesh(
      new THREE.RingGeometry(1.5, 2.35, 40),
      makeAdditive(i === 0 ? '#ef4444' : '#38bdf8', 0.0)
    );
    r.rotation.x = -Math.PI / 2;
    r.position.y = 0.25 + i * 0.08;
    r.visible = false;
    group.add(r);
    venomRings.push(r);
  }

  return {
    style: 'maximum_spider_web',
    group,
    waldoes,
    webDome,
    webZipStreaks,
    venomBurstDome,
    venomRings,
    dispose: () => disposeGroup(group),
  };
}

// -----------------------------------------------------------------------------
// 2. SCARLET WITCH — REALITY ERASURE (Hex Dome + Chaos Prism Rings + Tendrils)
// -----------------------------------------------------------------------------
function buildChaosPrismRing(radius: number, color: string): THREE.Group {
  const g = new THREE.Group();
  const main = new THREE.Mesh(new THREE.TorusGeometry(radius, 0.07, 10, 48), makeAdditive(color, 0.0));
  g.add(main);
  const ticks = 8;
  for (let i = 0; i < ticks; i++) {
    const ang = (i / ticks) * Math.PI * 2;
    const rune = new THREE.Mesh(new THREE.BoxGeometry(0.16, 0.42, 0.04), makeAdditive('#fda4af', 0.0));
    rune.position.set(Math.cos(ang) * radius, Math.sin(ang) * radius, 0);
    rune.rotation.z = ang + Math.PI * 0.5;
    g.add(rune);
  }
  return g;
}

function buildChaosRealityErasureRig(): Batch4PropRig {
  const group = new THREE.Group();

  // Rising WandaVision Hex Distortion Dome (Fresnel hex lattice shader!)
  const hexDome = new THREE.Group();
  const shell = new THREE.Mesh(
    new THREE.SphereGeometry(8.5, 32, 24),
    createFresnelCageMaterial('#fb7185', '#e11d48')
  );
  const wire = new THREE.Mesh(
    new THREE.IcosahedronGeometry(8.62, 2),
    new THREE.MeshBasicMaterial({
      color: '#fda4af',
      wireframe: true,
      transparent: true,
      opacity: 0.0,
      blending: THREE.AdditiveBlending,
      depthWrite: false,
    })
  );
  hexDome.add(shell, wire);
  hexDome.visible = false;
  group.add(hexDome);

  // 3 counter-rotating luminous rose Chaos prism rings
  const darkholdRings: THREE.Group[] = [
    buildChaosPrismRing(2.3, '#fb7185'),
    buildChaosPrismRing(3.4, '#fda4af'),
    buildChaosPrismRing(4.6, '#f43f5e'),
  ];
  darkholdRings.forEach(r => {
    r.visible = false;
    group.add(r);
  });

  // 6 writhing GLSL Chaos tendril ribbons pulling inward
  const chaosTendrils: THREE.Mesh[] = [];
  for (let i = 0; i < 6; i++) {
    const tGeo = new THREE.TorusGeometry(3.2 + (i % 2) * 1.1, 0.13, 10, 32, Math.PI * 0.8);
    const tendril = new THREE.Mesh(
      tGeo,
      createEnergyBeamMaterial('#ffe4e6', i % 2 === 0 ? '#f43f5e' : '#e11d48')
    );
    tendril.visible = false;
    group.add(tendril);
    chaosTendrils.push(tendril);
  }

  // Reality Erasure boiling GLSL crimson-white blast sphere + collapsing rings
  const erasureCore = new THREE.Mesh(
    new THREE.SphereGeometry(2.2, 30, 22),
    createSolarPlasmaMaterial('#ffffff', '#fb7185', '#9f1239')
  );
  erasureCore.visible = false;
  group.add(erasureCore);

  const erasureRings: THREE.Mesh[] = [];
  for (let i = 0; i < 3; i++) {
    const ring = new THREE.Mesh(
      new THREE.RingGeometry(1.4, 2.5, 48),
      makeAdditive(i === 0 ? '#ffffff' : i === 1 ? '#e11d48' : '#881337', 0.0)
    );
    ring.rotation.x = -Math.PI / 2;
    ring.position.y = 0.28 + i * 0.06;
    ring.visible = false;
    group.add(ring);
    erasureRings.push(ring);
  }

  return {
    style: 'chaos_reality_erasure',
    group,
    hexDome,
    darkholdRings,
    chaosTendrils,
    erasureCore,
    erasureRings,
    dispose: () => disposeGroup(group),
  };
}

// -----------------------------------------------------------------------------
// 3. THE AETHER (MAXWELL) — FIVE-ELEMENT ARCANE NOVA
// -----------------------------------------------------------------------------
function buildElementalRunestone(color: string): THREE.Group {
  const stone = new THREE.Group();
  const crystal = new THREE.Mesh(
    new THREE.OctahedronGeometry(0.55, 0),
    new THREE.MeshPhysicalMaterial({
      color,
      emissive: color,
      emissiveIntensity: 1.35,
      roughness: 0.14,
      metalness: 0.25,
      transparent: true,
      opacity: 0.0,
      depthWrite: false,
    })
  );
  crystal.scale.set(0.75, 1.55, 0.75);
  const halo = new THREE.Mesh(new THREE.TorusGeometry(0.72, 0.045, 8, 24), makeAdditive('#fde047', 0.0));
  stone.add(crystal, halo);
  return stone;
}

function buildAetherFiveElementsRig(): Batch4PropRig {
  const group = new THREE.Group();

  // 5 Giant Orbiting Elemental Runestones matching Maxwell's lore elements
  const elemColors = ['#a855f7', '#f97316', '#38bdf8', '#e0f2fe', '#6d28d9'];
  const elementalStones = elemColors.map((color, idx) => {
    const mesh = buildElementalRunestone(color);
    mesh.visible = false;
    group.add(mesh);
    return {
      mesh,
      baseAngle: (idx / elemColors.length) * Math.PI * 2,
      color,
    };
  });

  // Towering Astral Quill GLSL sigil pillar descending from above
  const astralPillar = new THREE.Group();
  const core = new THREE.Mesh(
    new THREE.CylinderGeometry(0.68, 1.1, 28, 20, 1, true),
    createEnergyBeamMaterial('#ffffff', '#fef08a')
  );
  core.position.y = 14;
  const outer = new THREE.Mesh(
    new THREE.CylinderGeometry(1.6, 2.35, 28, 22, 1, true),
    createEnergyBeamMaterial('#fde047', '#a855f7')
  );
  outer.position.y = 14;
  for (let i = 0; i < 3; i++) {
    const seal = new THREE.Mesh(
      new THREE.TorusGeometry(2.2 + i * 0.55, 0.08, 10, 36),
      makeAdditive(i % 2 === 0 ? '#fde047' : '#38bdf8', 0.0)
    );
    seal.rotation.x = Math.PI / 2;
    seal.position.y = 2.0 + i * 4.2;
    astralPillar.add(seal);
  }
  astralPillar.add(core, outer);
  astralPillar.visible = false;
  group.add(astralPillar);

  // Shattering multicolored Arcane Nova Fresnel prism dome
  const prismDome = new THREE.Group();
  const shell = new THREE.Mesh(
    new THREE.SphereGeometry(2.25, 28, 20),
    createFresnelCageMaterial('#a855f7', '#fde047')
  );
  const lattice = new THREE.Mesh(
    new THREE.IcosahedronGeometry(2.28, 1),
    new THREE.MeshBasicMaterial({
      color: '#fde047',
      wireframe: true,
      transparent: true,
      opacity: 0.0,
      blending: THREE.AdditiveBlending,
      depthWrite: false,
    })
  );
  prismDome.add(shell, lattice);
  prismDome.visible = false;
  group.add(prismDome);

  // 3 golden ink-seal ground shock rings
  const inkSealRings: THREE.Mesh[] = [];
  const ringColors = ['#fde047', '#38bdf8', '#f97316'];
  for (let i = 0; i < 3; i++) {
    const r = new THREE.Mesh(
      new THREE.RingGeometry(1.5, 2.35, 44),
      makeAdditive(ringColors[i], 0.0)
    );
    r.rotation.x = -Math.PI / 2;
    r.position.y = 0.25 + i * 0.06;
    r.visible = false;
    group.add(r);
    inkSealRings.push(r);
  }

  return {
    style: 'aether_five_elements',
    group,
    elementalStones,
    astralPillar,
    prismDome,
    inkSealRings,
    dispose: () => disposeGroup(group),
  };
}

// -----------------------------------------------------------------------------
// 4. THE TRUTH — OMNISCIENT VERDICT (Astrolabe Halo + Obelisk Mirrors + Seal)
// -----------------------------------------------------------------------------
function buildTruthObelisk(): THREE.Group {
  const ob = new THREE.Group();
  const body = new THREE.Mesh(
    new THREE.BoxGeometry(0.68, 6.2, 0.34),
    new THREE.MeshPhysicalMaterial({
      color: '#fef08a',
      emissive: '#d97706',
      emissiveIntensity: 0.9,
      metalness: 0.85,
      roughness: 0.14,
      transparent: true,
      opacity: 0.0,
      depthWrite: false,
    })
  );
  body.position.y = 3.1;
  const cap = new THREE.Mesh(new THREE.OctahedronGeometry(0.45, 0), makeAdditive('#ffffff', 0.0, false));
  cap.position.y = 6.75;
  ob.add(body, cap);
  return ob;
}

function buildTruthOmniscientRig(): Batch4PropRig {
  const group = new THREE.Group();

  // Concentric golden Astrolabe All-Seeing Halo behind The Truth
  const astrolabeHalo = new THREE.Group();
  const outerRing = new THREE.Mesh(new THREE.TorusGeometry(2.35, 0.08, 10, 48), makeAdditive('#fde047', 0.0));
  const midRing = new THREE.Mesh(new THREE.TorusGeometry(1.65, 0.065, 10, 40), makeAdditive('#38bdf8', 0.0));
  const innerEye = new THREE.Mesh(new THREE.OctahedronGeometry(0.55, 0), makeAdditive('#ffffff', 0.0, false));
  innerEye.scale.set(1.35, 0.85, 0.55);
  astrolabeHalo.add(outerRing, midRing, innerEye);
  astrolabeHalo.visible = false;
  group.add(astrolabeHalo);

  // 6 towering Golden Truth Obelisk Mirrors rising in a hexagon
  const truthObelisks: THREE.Group[] = [];
  const revelationBeams: THREE.Mesh[] = [];
  for (let i = 0; i < 6; i++) {
    const ob = buildTruthObelisk();
    ob.visible = false;
    group.add(ob);
    truthObelisks.push(ob);

    const beamGeo = new THREE.CylinderGeometry(0.13, 0.28, 9.2, 12, 1, true);
    beamGeo.rotateX(Math.PI / 2);
    const beam = new THREE.Mesh(
      beamGeo,
      createEnergyBeamMaterial('#ffffff', i % 2 === 0 ? '#fde047' : '#38bdf8')
    );
    beam.visible = false;
    group.add(beam);
    revelationBeams.push(beam);
  }

  // Glowing golden Stasis Lock pyramid/cage in the center
  const stasisPyramid = new THREE.Mesh(
    new THREE.OctahedronGeometry(3.1, 0),
    new THREE.MeshBasicMaterial({
      color: '#fde047',
      wireframe: true,
      transparent: true,
      opacity: 0.0,
      blending: THREE.AdditiveBlending,
      depthWrite: false,
    })
  );
  stasisPyramid.visible = false;
  group.add(stasisPyramid);

  // Boiling GLSL white-gold Judgment Supernova & expanding rings
  const verdictSupernova = new THREE.Mesh(
    new THREE.SphereGeometry(2.15, 30, 22),
    createSolarPlasmaMaterial('#ffffff', '#fde047', '#38bdf8')
  );
  verdictSupernova.visible = false;
  group.add(verdictSupernova);

  const verdictRings: THREE.Mesh[] = [];
  for (let i = 0; i < 2; i++) {
    const r = new THREE.Mesh(
      new THREE.RingGeometry(1.6, 2.55, 48),
      makeAdditive(i === 0 ? '#ffffff' : '#fde047', 0.0)
    );
    r.rotation.x = -Math.PI / 2;
    r.position.y = 0.28 + i * 0.08;
    r.visible = false;
    group.add(r);
    verdictRings.push(r);
  }

  return {
    style: 'truth_omniscient_verdict',
    group,
    astrolabeHalo,
    truthObelisks,
    revelationBeams,
    stasisPyramid,
    verdictSupernova,
    verdictRings,
    dispose: () => disposeGroup(group),
  };
}

// -----------------------------------------------------------------------------
// 5. HEILIEA — SERAPHIC STARFALL (Valkyrie Wings + Halo + Shooting Spears)
// -----------------------------------------------------------------------------
function buildWingSide(side: -1 | 1): THREE.Group {
  const wing = new THREE.Group();
  const featherCount = 6;
  for (let i = 0; i < featherCount; i++) {
    const len = 3.6 - i * 0.34;
    const featherGeo = new THREE.BoxGeometry(len, 0.36 - i * 0.03, 0.08);
    featherGeo.translate(side * (len * 0.5), 0, 0);
    const mat = new THREE.MeshPhysicalMaterial({
      color: i % 2 === 0 ? '#fbcfe8' : '#f472b6',
      emissive: i % 2 === 0 ? '#f472b6' : '#fde047',
      emissiveIntensity: 0.95,
      roughness: 0.16,
      metalness: 0.22,
      transparent: true,
      opacity: 0.0,
      side: THREE.DoubleSide,
      depthWrite: false,
    });
    const feather = new THREE.Mesh(featherGeo, mat);
    feather.position.set(0, 0.55 - i * 0.26, -0.05 * i);
    feather.rotation.z = side * (0.58 - i * 0.22);
    wing.add(feather);
  }
  return wing;
}

function buildStarlightSpear(): THREE.Group {
  const spear = new THREE.Group();
  const shaft = new THREE.Mesh(
    new THREE.CylinderGeometry(0.09, 0.16, 5.2, 12, 1, true),
    createEnergyBeamMaterial('#fef08a', '#f472b6')
  );
  shaft.position.y = 2.6;
  const head = new THREE.Mesh(new THREE.OctahedronGeometry(0.42, 0), makeAdditive('#fef08a', 0.0, false));
  head.scale.set(0.75, 1.8, 0.75);
  spear.add(shaft, head);
  return spear;
}

function buildHeilieaSeraphicRig(): Batch4PropRig {
  const group = new THREE.Group();

  // Colossal unfolding pearl-pink Valkyrie wings
  const leftWing = buildWingSide(-1);
  const rightWing = buildWingSide(1);
  leftWing.visible = false;
  rightWing.visible = false;
  group.add(leftWing, rightWing);

  // Radiant rose-gold starlight crown halo with 8 star points
  const starlightHalo = new THREE.Group();
  const crown = new THREE.Mesh(new THREE.TorusGeometry(1.85, 0.075, 10, 40), makeAdditive('#fde047', 0.0));
  starlightHalo.add(crown);
  for (let i = 0; i < 8; i++) {
    const ang = (i / 8) * Math.PI * 2;
    const star = new THREE.Mesh(new THREE.OctahedronGeometry(0.22, 0), makeAdditive(i % 2 === 0 ? '#fbcfe8' : '#fef08a', 0.0, false));
    star.position.set(Math.cos(ang) * 2.15, Math.sin(ang) * 2.15, 0);
    starlightHalo.add(star);
  }
  starlightHalo.visible = false;
  group.add(starlightHalo);

  // 10 cascading Shooting Starlight Spears raining across the arena
  const starfallSpears: Array<{ mesh: THREE.Group; target: THREE.Vector3; delay: number }> = [];
  for (let i = 0; i < 10; i++) {
    const mesh = buildStarlightSpear();
    mesh.visible = false;
    group.add(mesh);
    const ang = (i / 10) * Math.PI * 2 + 0.15;
    const rad = i < 3 ? 2.8 + i * 1.1 : 6.2 + (i % 3) * 2.0;
    starfallSpears.push({
      mesh,
      target: new THREE.Vector3(Math.cos(ang) * rad, 0.4, Math.sin(ang) * rad),
      delay: i * 0.14,
    });
  }

  // Boiling rose-gold GLSL Seraphic Sanctuary Bloom Dome + heal rings
  const sanctuaryDome = new THREE.Mesh(
    new THREE.SphereGeometry(2.25, 30, 22, 0, Math.PI * 2, 0, Math.PI * 0.54),
    createSolarPlasmaMaterial('#ffffff', '#fbcfe8', '#f472b6')
  );
  sanctuaryDome.visible = false;
  group.add(sanctuaryDome);

  const sanctuaryRings: THREE.Mesh[] = [];
  for (let i = 0; i < 3; i++) {
    const ring = new THREE.Mesh(
      new THREE.RingGeometry(1.5, 2.35, 44),
      makeAdditive(i === 0 ? '#fde047' : i === 1 ? '#fbcfe8' : '#f472b6', 0.0)
    );
    ring.rotation.x = -Math.PI / 2;
    ring.position.y = 0.24 + i * 0.06;
    ring.visible = false;
    group.add(ring);
    sanctuaryRings.push(ring);
  }

  return {
    style: 'heiliea_seraphic_starfall',
    group,
    valkyrieWings: { left: leftWing, right: rightWing },
    starlightHalo,
    starfallSpears,
    sanctuaryDome,
    sanctuaryRings,
    dispose: () => disposeGroup(group),
  };
}

export function buildBatch4PropRig(style: string): Batch4PropRig | null {
  switch (style) {
    case 'maximum_spider_web':
      return buildMaximumSpiderRig();
    case 'chaos_reality_erasure':
      return buildChaosRealityErasureRig();
    case 'aether_five_elements':
      return buildAetherFiveElementsRig();
    case 'truth_omniscient_verdict':
      return buildTruthOmniscientRig();
    case 'heiliea_seraphic_starfall':
      return buildHeilieaSeraphicRig();
    default:
      return null;
  }
}

export function updateBatch4PropRig(
  rig: Batch4PropRig,
  elapsed: number,
  duration: number,
  origin: THREE.Vector3,
  fwd: THREE.Vector3,
  right: THREE.Vector3,
  heroOffsetY: number
) {
  rig.group.position.copy(origin);
  const yaw = Math.atan2(fwd.x, fwd.z);

  if (rig.style === 'maximum_spider_web') {
    const blitzStart = 1.15;
    const slamAt = 3.05;

    // 4 Iron Spider waldoes flaring behind Spider-Man
    rig.waldoes?.forEach((w, i) => {
      const on = elapsed >= 0.15 && elapsed <= duration - 0.35;
      w.visible = on;
      if (on) {
        const side = i % 2 === 0 ? -1 : 1;
        const row = i < 2 ? 0 : 1;
        const deploy = Math.min(1, (elapsed - 0.15) / 0.65);
        const fade = elapsed > duration - 0.9 ? Math.max(0, (duration - 0.35 - elapsed) / 0.55) : 1;
        w.position
          .set(fwd.x * -0.45, 1.35 + heroOffsetY - row * 0.25, fwd.z * -0.45)
          .addScaledVector(right, side * 0.32);
        w.scale.set(side * (0.45 + deploy * 0.72), 0.45 + deploy * 0.72, 0.45 + deploy * 0.72);
        w.rotation.set(0.18 + Math.sin(elapsed * 9 + i) * 0.16 + row * 0.22, yaw, side * (0.14 + row * 0.28));
        w.traverse(obj => {
          if (obj instanceof THREE.Mesh && obj.material instanceof THREE.MeshStandardMaterial) {
            obj.material.transparent = fade < 1;
            obj.material.opacity = fade;
          }
        });
      }
    });

    // Translucent web dome spinning around the blitz zone
    if (rig.webDome) {
      const dOn = elapsed >= 0.35 && elapsed <= duration - 0.35;
      rig.webDome.visible = dOn;
      if (dOn) {
        const rise = Math.min(1, (elapsed - 0.35) / 0.9);
        const fade = elapsed > slamAt + 0.6 ? Math.max(0, 1 - (elapsed - (slamAt + 0.6)) / 1.4) : 1;
        rig.webDome.rotation.y = elapsed * 0.55;
        rig.webDome.scale.setScalar(0.65 + rise * 0.58 + (elapsed >= slamAt ? (elapsed - slamAt) * 0.35 : 0));
        rig.webDome.children.forEach((c, idx) => {
          ((c as THREE.Mesh).material as THREE.MeshBasicMaterial).opacity = (idx === 0 ? 0.38 : 0.65) * rise * fade;
        });
      }
    }

    // 8 crisscrossing web-zip kinetic streaks flashing during Maximum Spider
    rig.webZipStreaks?.forEach((st, i) => {
      const sTime = blitzStart + st.delay;
      const active = elapsed >= sTime && elapsed <= slamAt + 0.55;
      st.mesh.visible = active;
      if (active) {
        const pulse = Math.abs(Math.sin((elapsed - sTime) * 14 + i));
        st.mesh.position.copy(st.offset).addScaledVector(st.dir, ((elapsed - sTime) * 12) % 3.2 - 1.6);
        const sm = st.mesh.material as THREE.ShaderMaterial;
        sm.uniforms.uTime.value = elapsed * 1.8;
        sm.uniforms.uOpacity.value = Math.max(0.15, pulse * 0.92);
      }
    });

    // Final boiling GLSL cyan-crimson bio-electric Venom shockwave burst
    const burstOn = elapsed >= slamAt && elapsed <= duration - 0.2;
    if (rig.venomBurstDome) {
      rig.venomBurstDome.visible = burstOn;
      if (burstOn) {
        const bp = THREE.MathUtils.clamp((elapsed - slamAt) / 1.85, 0, 1);
        rig.venomBurstDome.scale.setScalar(0.8 + Math.pow(bp, 0.5) * 9.2);
        const sm = rig.venomBurstDome.material as THREE.ShaderMaterial;
        sm.uniforms.uTime.value = elapsed * 1.4;
        sm.uniforms.uOpacity.value = Math.max(0, (1 - bp) * 0.78);
      }
    }
    rig.venomRings?.forEach((r, i) => {
      r.visible = burstOn;
      if (burstOn) {
        const bp = THREE.MathUtils.clamp((elapsed - slamAt - i * 0.12) / 1.85, 0, 1);
        r.scale.setScalar(0.8 + Math.pow(bp, 0.55) * 9.5);
        (r.material as THREE.MeshBasicMaterial).opacity = Math.max(0, (1 - bp) * 0.88);
      }
    });
  } else if (rig.style === 'chaos_reality_erasure') {
    const eraseAt = 3.85;

    // WandaVision Hex distortion dome engulfing the arena
    if (rig.hexDome) {
      const hOn = elapsed >= 0.2 && elapsed <= duration - 0.3;
      rig.hexDome.visible = hOn;
      if (hOn) {
        const grow = Math.min(1, (elapsed - 0.2) / 1.5);
        const fade = elapsed > eraseAt + 0.35 ? Math.max(0, 1 - (elapsed - (eraseAt + 0.35)) / 1.6) : 1;
        const scale = elapsed >= eraseAt ? 1.15 - Math.min(0.45, (elapsed - eraseAt) * 0.45) : 0.35 + grow * 0.82;
        rig.hexDome.scale.setScalar(scale);
        rig.hexDome.rotation.y = elapsed * 0.24;
        const shell = rig.hexDome.children[0] as THREE.Mesh;
        const wire = rig.hexDome.children[1] as THREE.Mesh;
        const sm = shell.material as THREE.ShaderMaterial;
        sm.uniforms.uTime.value = elapsed * 1.2;
        sm.uniforms.uOpacity.value = 0.58 * grow * fade;
        (wire.material as THREE.MeshBasicMaterial).opacity = 0.35 * grow * fade;
      }
    }

    // 3 counter-rotating Darkhold crimson rune rings
    rig.darkholdRings?.forEach((dr, i) => {
      const rOn = elapsed >= 0.35 && elapsed <= eraseAt + 0.9;
      dr.visible = rOn;
      if (rOn) {
        const op = elapsed > eraseAt ? Math.max(0, 1 - (elapsed - eraseAt) / 0.9) : Math.min(1, (elapsed - 0.35) / 0.7);
        dr.position.y = 1.6 + heroOffsetY * 0.75 + i * 0.22;
        dr.rotation.set(
          Math.PI * 0.35 * (i % 2 === 0 ? 1 : -1) + Math.sin(elapsed + i) * 0.25,
          elapsed * (i % 2 === 0 ? 1.8 : -2.1),
          elapsed * (i === 1 ? 2.4 : -1.4)
        );
        dr.traverse(obj => {
          if (obj instanceof THREE.Mesh) {
            (obj.material as THREE.MeshBasicMaterial).opacity = 0.78 * op;
          }
        });
      }
    });

    // 6 writhing Chaos tendrils pulling inward toward Scarlet Witch before erasure
    rig.chaosTendrils?.forEach((td, i) => {
      const tOn = elapsed >= 0.6 && elapsed <= eraseAt + 0.25;
      td.visible = tOn;
      if (tOn) {
        const pull = THREE.MathUtils.clamp((elapsed - 0.6) / (eraseAt - 0.6), 0, 1);
        td.position.y = 1.4 + heroOffsetY * 0.6;
        td.rotation.set(elapsed * (1.7 + i * 0.35), (i / 6) * Math.PI * 2 + elapsed * 1.4, Math.sin(elapsed * 3 + i) * 0.8);
        td.scale.setScalar(1.35 - pull * 0.65);
        const sm = td.material as THREE.ShaderMaterial;
        sm.uniforms.uTime.value = elapsed * 1.6;
        sm.uniforms.uOpacity.value = 0.85 * Math.sin(pull * Math.PI * 0.95);
      }
    });

    // Boiling GLSL crimson-white Reality Erasure supernova
    const blastOn = elapsed >= eraseAt && elapsed <= duration - 0.2;
    if (rig.erasureCore) {
      rig.erasureCore.visible = blastOn;
      if (blastOn) {
        const bp = THREE.MathUtils.clamp((elapsed - eraseAt) / 1.9, 0, 1);
        rig.erasureCore.position.y = 1.4 + heroOffsetY * 0.35;
        rig.erasureCore.scale.setScalar(0.55 + Math.pow(bp, 0.48) * 10.8);
        const sm = rig.erasureCore.material as THREE.ShaderMaterial;
        sm.uniforms.uTime.value = elapsed * 1.5;
        sm.uniforms.uOpacity.value = Math.max(0, (1 - bp) * 0.86);
      }
    }
    rig.erasureRings?.forEach((er, i) => {
      const start = eraseAt + i * 0.14;
      er.visible = blastOn && elapsed >= start;
      if (er.visible) {
        const bp = THREE.MathUtils.clamp((elapsed - start) / 1.9, 0, 1);
        er.scale.setScalar(0.85 + Math.pow(bp, 0.52) * 11.4);
        (er.material as THREE.MeshBasicMaterial).opacity = Math.max(0, (1 - bp) * 0.9);
      }
    });
  } else if (rig.style === 'aether_five_elements') {
    const pillarAt = 2.65;
    const novaAt = 3.9;

    // 5 orbiting Elemental Runestones snapping into a celestial prism halo
    rig.elementalStones?.forEach((st, i) => {
      const sOn = elapsed >= 0.2 && elapsed <= novaAt + 0.9;
      st.mesh.visible = sOn;
      if (sOn) {
        const gather = THREE.MathUtils.clamp((elapsed - 0.2) / 2.2, 0, 1);
        const radius = elapsed >= novaAt
          ? 2.8 + (elapsed - novaAt) * 14.0
          : THREE.MathUtils.lerp(5.8, 2.85, gather);
        const ang = st.baseAngle + elapsed * (elapsed >= pillarAt ? 2.8 : 1.35);
        st.mesh.position.set(Math.cos(ang) * radius, 2.2 + heroOffsetY * 0.65 + Math.sin(elapsed * 3.5 + i) * 0.35, Math.sin(ang) * radius);
        st.mesh.rotation.set(elapsed * 1.9, elapsed * 2.4, 0);
        const op = elapsed > novaAt ? Math.max(0, 1 - (elapsed - novaAt) / 0.9) : Math.min(1, (elapsed - 0.2) / 0.5);
        st.mesh.traverse(obj => {
          if (obj instanceof THREE.Mesh) {
            (obj.material as THREE.Material).opacity = op * 0.88;
          }
        });
      }
    });

    // Descending Astral Quill sigil pillar
    if (rig.astralPillar) {
      const pOn = elapsed >= pillarAt && elapsed <= novaAt + 1.5;
      rig.astralPillar.visible = pOn;
      if (pOn) {
        const grow = Math.min(1, (elapsed - pillarAt) / 0.65);
        const fade = elapsed > novaAt + 0.35 ? Math.max(0, 1 - (elapsed - (novaAt + 0.35)) / 1.15) : 1;
        rig.astralPillar.rotation.y = elapsed * 1.8;
        rig.astralPillar.scale.set(0.85 + grow * 0.35, grow, 0.85 + grow * 0.35);
        rig.astralPillar.children.forEach((c, idx) => {
          const mat = (c as THREE.Mesh).material;
          if (mat instanceof THREE.ShaderMaterial) {
            mat.uniforms.uTime.value = elapsed * (1.2 + idx * 0.15);
            mat.uniforms.uOpacity.value = 0.84 * fade;
          } else {
            (mat as THREE.MeshBasicMaterial).opacity = 0.82 * fade;
          }
        });
      }
    }

    // Iridescent shattering Fresnel prism dome + 3 golden ink-seal rings
    const nOn = elapsed >= novaAt && elapsed <= duration - 0.2;
    if (rig.prismDome) {
      rig.prismDome.visible = nOn;
      if (nOn) {
        const np = THREE.MathUtils.clamp((elapsed - novaAt) / 2.2, 0, 1);
        rig.prismDome.scale.setScalar(0.8 + Math.pow(np, 0.52) * 10.2);
        rig.prismDome.rotation.y = elapsed * 0.85;
        rig.prismDome.children.forEach((c, idx) => {
          const mat = (c as THREE.Mesh).material;
          if (mat instanceof THREE.ShaderMaterial) {
            mat.uniforms.uTime.value = elapsed;
            mat.uniforms.uOpacity.value = Math.max(0, (1 - np) * 0.74);
          } else {
            (mat as THREE.MeshBasicMaterial).opacity = Math.max(0, (1 - np) * (idx === 0 ? 0.45 : 0.72));
          }
        });
      }
    }
    rig.inkSealRings?.forEach((r, i) => {
      const start = novaAt + i * 0.16;
      r.visible = nOn && elapsed >= start;
      if (r.visible) {
        const np = THREE.MathUtils.clamp((elapsed - start) / 2.2, 0, 1);
        r.scale.setScalar(0.8 + Math.pow(np, 0.55) * 11.2);
        (r.material as THREE.MeshBasicMaterial).opacity = Math.max(0, (1 - np) * 0.9);
      }
    });
  } else if (rig.style === 'truth_omniscient_verdict') {
    const beamAt = 1.85;
    const verdictAt = 3.7;

    // Astrolabe All-Seeing Halo behind The Truth
    if (rig.astrolabeHalo) {
      const hOn = elapsed >= 0.2 && elapsed <= duration - 0.35;
      rig.astrolabeHalo.visible = hOn;
      if (hOn) {
        const s = Math.min(1, (elapsed - 0.2) / 0.85) * (elapsed > duration - 1.1 ? Math.max(0.05, (duration - 0.35 - elapsed) / 0.75) : 1);
        rig.astrolabeHalo.position.set(fwd.x * -0.95, 2.0 + heroOffsetY, fwd.z * -0.95);
        rig.astrolabeHalo.rotation.set(0, yaw, 0);
        rig.astrolabeHalo.scale.setScalar(s * 1.12);
        rig.astrolabeHalo.children[0].rotation.z = elapsed * 0.9;
        rig.astrolabeHalo.children[1].rotation.x = elapsed * 1.5;
        rig.astrolabeHalo.children[1].rotation.y = elapsed * 1.1;
        rig.astrolabeHalo.children[2].rotation.y = elapsed * 2.4;
        rig.astrolabeHalo.children.forEach(c => {
          ((c as THREE.Mesh).material as THREE.MeshBasicMaterial).opacity = 0.86 * s;
        });
      }
    }

    // 6 Golden Truth Obelisk Mirrors rising around the center hexagon + converging beams
    const obRadius = 8.4;
    rig.truthObelisks?.forEach((ob, i) => {
      const on = elapsed >= 0.45 && elapsed <= verdictAt + 1.5;
      ob.visible = on;
      if (on) {
        const ang = (i / 6) * Math.PI * 2 + 0.2;
        const rise = Math.min(1, (elapsed - 0.45) / 0.95);
        const fade = elapsed > verdictAt + 0.5 ? Math.max(0, 1 - (elapsed - (verdictAt + 0.5)) / 1.0) : 1;
        ob.position.set(Math.cos(ang) * obRadius, -2.6 + rise * 2.6, Math.sin(ang) * obRadius);
        ob.rotation.y = -ang + Math.PI * 0.5;
        ob.traverse(obj => {
          if (obj instanceof THREE.Mesh) {
            (obj.material as THREE.Material).opacity = fade * 0.84;
          }
        });

        const beam = rig.revelationBeams?.[i];
        if (beam) {
          const bOn = elapsed >= beamAt && elapsed <= verdictAt + 0.35;
          beam.visible = bOn;
          if (bOn) {
            beam.position.set(Math.cos(ang) * obRadius * 0.5, 2.2, Math.sin(ang) * obRadius * 0.5);
            beam.lookAt(_tmpVec.copy(origin).add(new THREE.Vector3(0, 2.2, 0)));
            const op = elapsed > verdictAt ? Math.max(0, 1 - (elapsed - verdictAt) / 0.35) : Math.min(1, (elapsed - beamAt) / 0.4);
            const sm = beam.material as THREE.ShaderMaterial;
            sm.uniforms.uTime.value = elapsed * 1.5;
            sm.uniforms.uOpacity.value = 0.86 * op;
          }
        }
      }
    });

    // Stasis Lock Pyramid cage glowing at center before detonation
    if (rig.stasisPyramid) {
      const cOn = elapsed >= beamAt && elapsed <= verdictAt + 0.35;
      rig.stasisPyramid.visible = cOn;
      if (cOn) {
        const p = THREE.MathUtils.clamp((elapsed - beamAt) / (verdictAt - beamAt), 0, 1);
        rig.stasisPyramid.position.y = 2.4;
        rig.stasisPyramid.rotation.set(elapsed * 0.9, elapsed * 1.6, 0);
        rig.stasisPyramid.scale.setScalar(1.35 - p * 0.45);
        (rig.stasisPyramid.material as THREE.MeshBasicMaterial).opacity =
          elapsed > verdictAt ? Math.max(0, 1 - (elapsed - verdictAt) / 0.35) : 0.82 * Math.min(1, p * 2.5);
      }
    }

    // Boiling GLSL white-gold Judgment Supernova
    const vOn = elapsed >= verdictAt && elapsed <= duration - 0.2;
    if (rig.verdictSupernova) {
      rig.verdictSupernova.visible = vOn;
      if (vOn) {
        const vp = THREE.MathUtils.clamp((elapsed - verdictAt) / 2.0, 0, 1);
        rig.verdictSupernova.position.y = 2.0;
        rig.verdictSupernova.scale.setScalar(0.7 + Math.pow(vp, 0.5) * 11.4);
        const sm = rig.verdictSupernova.material as THREE.ShaderMaterial;
        sm.uniforms.uTime.value = elapsed * 1.4;
        sm.uniforms.uOpacity.value = Math.max(0, (1 - vp) * 0.86);
      }
    }
    rig.verdictRings?.forEach((vr, i) => {
      const start = verdictAt + i * 0.16;
      vr.visible = vOn && elapsed >= start;
      if (vr.visible) {
        const vp = THREE.MathUtils.clamp((elapsed - start) / 2.0, 0, 1);
        vr.scale.setScalar(0.85 + Math.pow(vp, 0.54) * 11.8);
        (vr.material as THREE.MeshBasicMaterial).opacity = Math.max(0, (1 - vp) * 0.92);
      }
    });
  } else if (rig.style === 'heiliea_seraphic_starfall') {
    const rainAt = 1.95;
    const bloomAt = 3.55;

    // Colossal unfolding Valkyrie wings
    if (rig.valkyrieWings) {
      const wOn = elapsed >= 0.15 && elapsed <= duration - 0.3;
      const unfold = Math.min(1, (elapsed - 0.15) / 1.1);
      const fade = elapsed > duration - 1.1 ? Math.max(0, (duration - 0.3 - elapsed) / 0.8) : 1;
      const flap = Math.sin(elapsed * (elapsed >= bloomAt ? 4.8 : 2.6)) * 0.22;
      for (const [side, wing] of [
        [-1, rig.valkyrieWings.left],
        [1, rig.valkyrieWings.right],
      ] as const) {
        wing.visible = wOn;
        if (wOn) {
          wing.position.set(fwd.x * -0.35, 1.45 + heroOffsetY, fwd.z * -0.35);
          wing.rotation.set(0.12, yaw + side * (0.28 + flap), 0);
          wing.scale.setScalar(0.35 + unfold * 0.95);
          wing.children.forEach(f => {
            ((f as THREE.Mesh).material as THREE.MeshPhysicalMaterial).opacity = 0.82 * unfold * fade;
          });
        }
      }
    }

    // Rose-gold starlight crown halo
    if (rig.starlightHalo) {
      const hOn = elapsed >= 0.3 && elapsed <= duration - 0.35;
      rig.starlightHalo.visible = hOn;
      if (hOn) {
        const s = Math.min(1, (elapsed - 0.3) / 0.7) * (elapsed > duration - 1.0 ? Math.max(0.05, (duration - 0.35 - elapsed) / 0.65) : 1);
        rig.starlightHalo.position.set(fwd.x * -0.65, 2.35 + heroOffsetY, fwd.z * -0.65);
        rig.starlightHalo.rotation.set(0, yaw, elapsed * 1.1);
        rig.starlightHalo.scale.setScalar(s);
        rig.starlightHalo.children.forEach(c => {
          ((c as THREE.Mesh).material as THREE.MeshBasicMaterial).opacity = 0.88 * s;
        });
      }
    }

    // 10 cascading Shooting Starlight Spears raining from above
    rig.starfallSpears?.forEach(sp => {
      const start = rainAt + sp.delay;
      const active = elapsed >= start && elapsed <= start + 1.15;
      sp.mesh.visible = active;
      if (active) {
        const p = (elapsed - start) / 1.15;
        const drop = Math.min(1, p * 1.55);
        sp.mesh.position.set(
          sp.target.x + (1 - drop) * 2.4,
          sp.target.y + (1 - drop) * 24.0,
          sp.target.z + (1 - drop) * 1.8
        );
        sp.mesh.rotation.set(0.1, 0, -0.1);
        const fade = p < 0.72 ? 1 : Math.max(0, (1 - p) / 0.28);
        sp.mesh.children.forEach(c => {
          const mat = (c as THREE.Mesh).material;
          if (mat instanceof THREE.ShaderMaterial) {
            mat.uniforms.uTime.value = elapsed * 1.8;
            mat.uniforms.uOpacity.value = 0.92 * fade;
          } else {
            (mat as THREE.MeshBasicMaterial).opacity = 0.9 * fade;
          }
        });
      }
    });

    // Warm boiling GLSL Seraphic Sanctuary Bloom Dome & expanding heal rings
    const bOn = elapsed >= bloomAt && elapsed <= duration - 0.2;
    if (rig.sanctuaryDome) {
      rig.sanctuaryDome.visible = bOn;
      if (bOn) {
        const bp = THREE.MathUtils.clamp((elapsed - bloomAt) / 2.2, 0, 1);
        rig.sanctuaryDome.scale.setScalar(0.8 + Math.pow(bp, 0.5) * 11.2);
        const sm = rig.sanctuaryDome.material as THREE.ShaderMaterial;
        sm.uniforms.uTime.value = elapsed;
        sm.uniforms.uOpacity.value = Math.max(0, (1 - bp) * 0.76);
      }
    }
    rig.sanctuaryRings?.forEach((r, i) => {
      const start = bloomAt + i * 0.16;
      r.visible = bOn && elapsed >= start;
      if (r.visible) {
        const bp = THREE.MathUtils.clamp((elapsed - start) / 2.2, 0, 1);
        r.scale.setScalar(0.85 + Math.pow(bp, 0.55) * 11.6);
        (r.material as THREE.MeshBasicMaterial).opacity = Math.max(0, (1 - bp) * 0.88);
      }
    });
  }
}
