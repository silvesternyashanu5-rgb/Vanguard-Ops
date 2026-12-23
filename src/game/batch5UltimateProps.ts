import * as THREE from 'three';
import {
  createEnergyBeamMaterial,
  createFresnelCageMaterial,
  createSoftSmokeTexture,
  createSolarPlasmaMaterial,
  createVortexFunnelMaterial,
} from './realisticVfxShaders';

export type Batch5Style =
  | 'the_baby_cosmic_tantrum'
  | 'dre_omega_mixtape'
  | 'spectre_neon_overdrive'
  | 'vanguard_arctic_blizzard'
  | 'reaper_orbital_extermination';

export interface Batch5PropRig {
  style: Batch5Style;
  group: THREE.Group;
  dispose: () => void;
  // The Baby: Cosmic Tantrum Shockwave (giant cosmic rattle + bubble halo + 6 star toys + 4 acoustic rings + burst dome)
  cosmicRattle?: THREE.Group;
  starToys?: THREE.Mesh[];
  bubbleHalo?: THREE.Group;
  tantrumRings?: THREE.Mesh[];
  tantrumDome?: THREE.Mesh;
  // Dre: Omega Mixtape Finale (twin subwoofer monoliths + 10-bar EQ ring + twin soundwave pillars + bass rings)
  subLeft?: THREE.Group;
  subRight?: THREE.Group;
  eqBars?: THREE.Mesh[];
  soundPillars?: THREE.Mesh[];
  bassRings?: THREE.Mesh[];
  // Spectre: Neon Phantom Zero Trace (4 ghost silhouettes + cyber grid dome + 6 plasma slice beams + EMP collapse)
  ghostClones?: THREE.Group[];
  cyberDome?: THREE.Group;
  sliceBeams?: THREE.Mesh[];
  empDome?: THREE.Mesh;
  empRings?: THREE.Mesh[];
  // Vanguard: Arctic Predator Whiteout (sonar radar sweep + 8 glacial ice spikes + polar vortex rings + cryo dome)
  sonarArray?: THREE.Group;
  iceSpikes?: THREE.Mesh[];
  blizzardRings?: THREE.Mesh[];
  blizzardFrostSprites?: THREE.Sprite[];
  cryoDome?: THREE.Mesh;
  // Reaper-T7: Extermination Protocol (twin heavy rail-turrets + red targeting cage + 6 laser locks + 5 orbital blasts)
  turretLeft?: THREE.Group;
  turretRight?: THREE.Group;
  laserCage?: THREE.Group;
  laserBeams?: THREE.Mesh[];
  orbitalBlasts?: THREE.Mesh[];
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
// 1. THE BABY — COSMIC TANTRUM SHOCKWAVE
// -----------------------------------------------------------------------------
function buildCosmicRattle(): THREE.Group {
  const r = new THREE.Group();
  const handleMat = new THREE.MeshStandardMaterial({
    color: '#fde047',
    emissive: '#f59e0b',
    emissiveIntensity: 0.55,
    metalness: 0.45,
    roughness: 0.25,
    transparent: true,
    opacity: 0.0,
  });
  const headMat = new THREE.MeshPhysicalMaterial({
    color: '#38bdf8',
    emissive: '#0ea5e9',
    emissiveIntensity: 0.9,
    roughness: 0.14,
    metalness: 0.2,
    transparent: true,
    opacity: 0.0,
    depthWrite: false,
  });

  const handle = new THREE.Mesh(new THREE.CylinderGeometry(0.18, 0.24, 2.2, 12), handleMat);
  handle.position.y = 1.1;
  const globe = new THREE.Mesh(new THREE.SphereGeometry(0.95, 20, 14), headMat);
  globe.position.y = 2.6;
  const band = new THREE.Mesh(new THREE.TorusGeometry(1.12, 0.1, 10, 28), makeAdditive('#f472b6', 0.0));
  band.position.y = 2.6;
  r.add(handle, globe, band);
  return r;
}

function buildTheBabyRig(): Batch5PropRig {
  const group = new THREE.Group();

  const cosmicRattle = buildCosmicRattle();
  cosmicRattle.visible = false;
  group.add(cosmicRattle);

  // 6 orbiting cosmic nursery star toys
  const starToys: THREE.Mesh[] = [];
  const toyColors = ['#38bdf8', '#fde047', '#f472b6', '#a78bfa', '#34d399', '#fb923c'];
  for (let i = 0; i < 6; i++) {
    const star = new THREE.Mesh(
      new THREE.OctahedronGeometry(0.45, 0),
      makeAdditive(toyColors[i], 0.0, false)
    );
    star.visible = false;
    group.add(star);
    starToys.push(star);
  }

  // Iridescent soap-bubble shield halo
  const bubbleHalo = new THREE.Group();
  for (let i = 0; i < 2; i++) {
    const ring = new THREE.Mesh(
      new THREE.TorusGeometry(2.1 + i * 0.85, 0.075, 10, 40),
      makeAdditive(i === 0 ? '#38bdf8' : '#fde047', 0.0)
    );
    ring.rotation.x = Math.PI * 0.4 * (i === 0 ? 1 : -1);
    bubbleHalo.add(ring);
  }
  bubbleHalo.visible = false;
  group.add(bubbleHalo);

  // 4 thick rising acoustic "WAAAAH!" shockwave rings
  const tantrumRings: THREE.Mesh[] = [];
  for (let i = 0; i < 4; i++) {
    const ring = new THREE.Mesh(
      new THREE.TorusGeometry(2.0, 0.22, 10, 42),
      makeAdditive(i % 2 === 0 ? '#38bdf8' : '#fde047', 0.0)
    );
    ring.rotation.x = Math.PI / 2;
    ring.position.y = 0.5 + i * 0.7;
    ring.visible = false;
    group.add(ring);
    tantrumRings.push(ring);
  }

  const tantrumDome = new THREE.Mesh(
    new THREE.SphereGeometry(2.25, 30, 22, 0, Math.PI * 2, 0, Math.PI * 0.54),
    createSolarPlasmaMaterial('#ffffff', '#38bdf8', '#fde047')
  );
  tantrumDome.visible = false;
  group.add(tantrumDome);

  return {
    style: 'the_baby_cosmic_tantrum',
    group,
    cosmicRattle,
    starToys,
    bubbleHalo,
    tantrumRings,
    tantrumDome,
    dispose: () => disposeGroup(group),
  };
}

// -----------------------------------------------------------------------------
// 2. DRE — OMEGA MIXTAPE FINALE (Subwoofer Monoliths + EQ Ring + Sound Pillars)
// -----------------------------------------------------------------------------
function buildSubwooferTower(): THREE.Group {
  const tower = new THREE.Group();
  const cabMat = new THREE.MeshStandardMaterial({
    color: '#0f172a',
    metalness: 0.7,
    roughness: 0.34,
    transparent: true,
    opacity: 0.0,
  });
  const cab = new THREE.Mesh(new THREE.BoxGeometry(2.1, 4.8, 1.55), cabMat);
  cab.position.y = 2.4;
  tower.add(cab);

  for (const h of [1.4, 3.35]) {
    const rim = new THREE.Mesh(
      new THREE.TorusGeometry(0.76, 0.09, 10, 28),
      makeAdditive('#fde047', 0.0)
    );
    rim.position.set(0, h, 0.8);
    const cone = new THREE.Mesh(
      new THREE.CircleGeometry(0.68, 24),
      makeAdditive('#f97316', 0.0)
    );
    cone.position.set(0, h, 0.82);
    tower.add(rim, cone);
  }
  return tower;
}

function buildDreMixtapeRig(): Batch5PropRig {
  const group = new THREE.Group();

  const subLeft = buildSubwooferTower();
  const subRight = buildSubwooferTower();
  subLeft.visible = false;
  subRight.visible = false;
  group.add(subLeft, subRight);

  // 10-bar circular golden-orange equalizer ring around Dre
  const eqBars: THREE.Mesh[] = [];
  for (let i = 0; i < 10; i++) {
    const bar = new THREE.Mesh(
      new THREE.BoxGeometry(0.32, 3.2, 0.32),
      makeAdditive(i % 2 === 0 ? '#f97316' : '#fde047', 0.0, false)
    );
    bar.visible = false;
    group.add(bar);
    eqBars.push(bar);
  }

  // Twin vertical volumetric GLSL golden soundwave pillars
  const soundPillars: THREE.Mesh[] = [];
  for (let i = 0; i < 2; i++) {
    const p = new THREE.Mesh(
      new THREE.CylinderGeometry(1.25, 2.05, 24, 22, 1, true),
      createVortexFunnelMaterial({ colorLow: '#ea580c', colorHigh: '#facc15', accentColor: '#ffffff' })
    );
    p.position.y = 12;
    p.visible = false;
    group.add(p);
    soundPillars.push(p);
  }

  // 3 booming bass-drop shockwave rings
  const bassRings: THREE.Mesh[] = [];
  for (let i = 0; i < 3; i++) {
    const r = new THREE.Mesh(
      new THREE.RingGeometry(1.5, 2.4, 44),
      makeAdditive(i === 0 ? '#fde047' : i === 1 ? '#f97316' : '#ffffff', 0.0)
    );
    r.rotation.x = -Math.PI / 2;
    r.position.y = 0.25 + i * 0.07;
    r.visible = false;
    group.add(r);
    bassRings.push(r);
  }

  return {
    style: 'dre_omega_mixtape',
    group,
    subLeft,
    subRight,
    eqBars,
    soundPillars,
    bassRings,
    dispose: () => disposeGroup(group),
  };
}

// -----------------------------------------------------------------------------
// 3. SPECTRE — NEON PHANTOM ZERO TRACE (Ghost Clones + Cyber Dome + Slash Beams)
// -----------------------------------------------------------------------------
function buildGhostSilhouette(color: string): THREE.Group {
  const g = new THREE.Group();
  const torso = new THREE.Mesh(new THREE.BoxGeometry(0.65, 1.35, 0.35), makeAdditive(color, 0.0, false));
  torso.position.y = 1.05;
  const head = new THREE.Mesh(new THREE.OctahedronGeometry(0.28, 0), makeAdditive('#06b6d4', 0.0, false));
  head.position.y = 2.02;
  g.add(torso, head);
  return g;
}

function buildSpectreRig(): Batch5PropRig {
  const group = new THREE.Group();

  // 4 neon holographic afterimage silhouettes
  const ghostClones: THREE.Group[] = [];
  for (let i = 0; i < 4; i++) {
    const clone = buildGhostSilhouette(i % 2 === 0 ? '#ec4899' : '#06b6d4');
    clone.visible = false;
    group.add(clone);
    ghostClones.push(clone);
  }

  // Cyber Matrix Hex-Lattice Fresnel Dome
  const cyberDome = new THREE.Group();
  const wire = new THREE.Mesh(
    new THREE.SphereGeometry(7.8, 28, 20, 0, Math.PI * 2, 0, Math.PI * 0.56),
    createFresnelCageMaterial('#06b6d4', '#ec4899')
  );
  const baseRing = new THREE.Mesh(new THREE.RingGeometry(7.2, 7.8, 42), makeAdditive('#06b6d4', 0.0));
  baseRing.rotation.x = -Math.PI / 2;
  baseRing.position.y = 0.2;
  cyberDome.add(wire, baseRing);
  cyberDome.visible = false;
  group.add(cyberDome);

  // 6 razor-sharp crisscrossing volumetric GLSL neon plasma slash beams
  const sliceBeams: THREE.Mesh[] = [];
  for (let i = 0; i < 6; i++) {
    const bGeo = new THREE.CylinderGeometry(0.11, 0.11, 15.0, 10, 1, true);
    bGeo.rotateX(Math.PI / 2);
    const beam = new THREE.Mesh(
      bGeo,
      createEnergyBeamMaterial('#ffffff', i % 2 === 0 ? '#06b6d4' : '#ec4899')
    );
    beam.visible = false;
    group.add(beam);
    sliceBeams.push(beam);
  }

  const empDome = new THREE.Mesh(
    new THREE.SphereGeometry(2.2, 28, 20, 0, Math.PI * 2, 0, Math.PI * 0.54),
    createSolarPlasmaMaterial('#ffffff', '#06b6d4', '#ec4899')
  );
  empDome.visible = false;
  group.add(empDome);

  const empRings: THREE.Mesh[] = [];
  for (let i = 0; i < 2; i++) {
    const r = new THREE.Mesh(
      new THREE.RingGeometry(1.5, 2.35, 42),
      makeAdditive(i === 0 ? '#06b6d4' : '#ec4899', 0.0)
    );
    r.rotation.x = -Math.PI / 2;
    r.position.y = 0.24 + i * 0.06;
    r.visible = false;
    group.add(r);
    empRings.push(r);
  }

  return {
    style: 'spectre_neon_overdrive',
    group,
    ghostClones,
    cyberDome,
    sliceBeams,
    empDome,
    empRings,
    dispose: () => disposeGroup(group),
  };
}

// -----------------------------------------------------------------------------
// 4. VANGUARD — ARCTIC PREDATOR WHITEOUT (Sonar Sweep + Ice Spikes + Cryo Dome)
// -----------------------------------------------------------------------------
function buildVanguardRig(): Batch5PropRig {
  const group = new THREE.Group();

  // Rotating arctic sonar radar array with sweeping scan wedge
  const sonarArray = new THREE.Group();
  const outer = new THREE.Mesh(new THREE.RingGeometry(7.2, 7.6, 48), makeAdditive('#0ea5e9', 0.0));
  outer.rotation.x = -Math.PI / 2;
  const inner = new THREE.Mesh(new THREE.RingGeometry(3.4, 3.65, 36), makeAdditive('#e0f2fe', 0.0));
  inner.rotation.x = -Math.PI / 2;
  const sweep = new THREE.Mesh(
    new THREE.RingGeometry(0.4, 7.4, 24, 1, 0, Math.PI * 0.35),
    makeAdditive('#38bdf8', 0.0)
  );
  sweep.rotation.x = -Math.PI / 2;
  sweep.position.y = 0.05;
  sonarArray.add(outer, inner, sweep);
  sonarArray.visible = false;
  group.add(sonarArray);

  // 8 towering translucent glacial ice spikes
  const iceSpikes: THREE.Mesh[] = [];
  for (let i = 0; i < 8; i++) {
    const spikeGeo = new THREE.ConeGeometry(0.85, 6.2 + (i % 2) * 2.1, 6);
    spikeGeo.translate(0, 3.1 + (i % 2) * 1.05, 0);
    const spike = new THREE.Mesh(
      spikeGeo,
      new THREE.MeshPhysicalMaterial({
        color: i % 2 === 0 ? '#bae6fd' : '#0ea5e9',
        emissive: '#38bdf8',
        emissiveIntensity: 0.65,
        roughness: 0.12,
        metalness: 0.15,
        transparent: true,
        opacity: 0.0,
        depthWrite: false,
      })
    );
    spike.visible = false;
    group.add(spike);
    iceSpikes.push(spike);
  }

  // 3 swirling polar blizzard rings
  const blizzardRings: THREE.Mesh[] = [];
  for (let i = 0; i < 3; i++) {
    const ring = new THREE.Mesh(
      new THREE.TorusGeometry(2.8 + i * 1.4, 0.11, 8, 40),
      makeAdditive(i % 2 === 0 ? '#e0f2fe' : '#0ea5e9', 0.0)
    );
    ring.rotation.x = Math.PI / 2;
    ring.position.y = 1.0 + i * 1.3;
    ring.visible = false;
    group.add(ring);
    blizzardRings.push(ring);
  }

  // Swirling blizzard snow/frost cloud sprites
  const frostTex = createSoftSmokeTexture(128);
  const blizzardFrostSprites: THREE.Sprite[] = [];
  for (let i = 0; i < 12; i++) {
    const sp = new THREE.Sprite(
      new THREE.SpriteMaterial({
        map: frostTex,
        color: i % 2 === 0 ? '#e0f2fe' : '#bae6fd',
        transparent: true,
        opacity: 0,
        depthWrite: false,
      })
    );
    sp.visible = false;
    group.add(sp);
    blizzardFrostSprites.push(sp);
  }

  const cryoDome = new THREE.Mesh(
    new THREE.SphereGeometry(2.25, 30, 22, 0, Math.PI * 2, 0, Math.PI * 0.54),
    createSolarPlasmaMaterial('#ffffff', '#bae6fd', '#0284c7')
  );
  cryoDome.visible = false;
  group.add(cryoDome);

  return {
    style: 'vanguard_arctic_blizzard',
    group,
    sonarArray,
    iceSpikes,
    blizzardRings,
    blizzardFrostSprites,
    cryoDome,
    dispose: () => disposeGroup(group),
  };
}

// -----------------------------------------------------------------------------
// 5. REAPER-T7 — EXTERMINATION PROTOCOL (Rail Turrets + Laser Cage + Barrage)
// -----------------------------------------------------------------------------
function buildRailTurret(): THREE.Group {
  const t = new THREE.Group();
  const hullMat = new THREE.MeshStandardMaterial({
    color: '#27272a',
    metalness: 0.85,
    roughness: 0.28,
    transparent: true,
    opacity: 0.0,
  });
  const pod = new THREE.Mesh(new THREE.BoxGeometry(0.95, 0.72, 1.55), hullMat);
  const barrelA = new THREE.Mesh(new THREE.CylinderGeometry(0.11, 0.13, 2.2, 10), hullMat.clone());
  barrelA.rotation.x = Math.PI / 2;
  barrelA.position.set(-0.22, 0, 1.4);
  const barrelB = barrelA.clone();
  barrelB.position.x = 0.22;
  const glow = new THREE.Mesh(new THREE.SphereGeometry(0.28, 12, 10), makeAdditive('#ef4444', 0.0, false));
  glow.position.set(0, 0, 2.45);
  t.add(pod, barrelA, barrelB, glow);
  return t;
}

function buildReaperRig(): Batch5PropRig {
  const group = new THREE.Group();

  const turretLeft = buildRailTurret();
  const turretRight = buildRailTurret();
  turretLeft.visible = false;
  turretRight.visible = false;
  group.add(turretLeft, turretRight);

  // Overhead crimson targeting kill-box ring
  const laserCage = new THREE.Group();
  const outer = new THREE.Mesh(new THREE.RingGeometry(6.8, 7.25, 44), makeAdditive('#ef4444', 0.0));
  outer.rotation.x = -Math.PI / 2;
  const inner = new THREE.Mesh(new THREE.RingGeometry(2.6, 2.9, 28), makeAdditive('#f97316', 0.0));
  inner.rotation.x = -Math.PI / 2;
  laserCage.add(outer, inner);
  laserCage.visible = false;
  group.add(laserCage);

  // 6 vertical volumetric GLSL orbital laser lock beams
  const laserBeams: THREE.Mesh[] = [];
  for (let i = 0; i < 6; i++) {
    const b = new THREE.Mesh(
      new THREE.CylinderGeometry(0.14, 0.28, 26, 14, 1, true),
      createEnergyBeamMaterial('#fef08a', i % 2 === 0 ? '#ef4444' : '#f97316')
    );
    b.position.y = 13;
    b.visible = false;
    group.add(b);
    laserBeams.push(b);
  }

  // 5 cascading boiling GLSL fiery extermination blasts
  const orbitalBlasts: THREE.Mesh[] = [];
  for (let i = 0; i < 5; i++) {
    const d = new THREE.Mesh(
      new THREE.SphereGeometry(2.1, 28, 20, 0, Math.PI * 2, 0, Math.PI * 0.55),
      createSolarPlasmaMaterial('#ffffff', '#fb923c', '#dc2626')
    );
    d.visible = false;
    group.add(d);
    orbitalBlasts.push(d);
  }

  return {
    style: 'reaper_orbital_extermination',
    group,
    turretLeft,
    turretRight,
    laserCage,
    laserBeams,
    orbitalBlasts,
    dispose: () => disposeGroup(group),
  };
}

export function buildBatch5PropRig(style: string): Batch5PropRig | null {
  switch (style) {
    case 'the_baby_cosmic_tantrum':
      return buildTheBabyRig();
    case 'dre_omega_mixtape':
      return buildDreMixtapeRig();
    case 'spectre_neon_overdrive':
      return buildSpectreRig();
    case 'vanguard_arctic_blizzard':
      return buildVanguardRig();
    case 'reaper_orbital_extermination':
      return buildReaperRig();
    default:
      return null;
  }
}

export function updateBatch5PropRig(
  rig: Batch5PropRig,
  elapsed: number,
  duration: number,
  origin: THREE.Vector3,
  fwd: THREE.Vector3,
  right: THREE.Vector3,
  heroOffsetY: number
) {
  rig.group.position.copy(origin);
  const yaw = Math.atan2(fwd.x, fwd.z);

  if (rig.style === 'the_baby_cosmic_tantrum') {
    const waveAt = 3.1;

    if (rig.cosmicRattle) {
      const on = elapsed >= 0.15 && elapsed <= duration - 0.3;
      rig.cosmicRattle.visible = on;
      if (on) {
        const s = Math.min(1, (elapsed - 0.15) / 0.7) * (elapsed > duration - 0.9 ? Math.max(0.05, (duration - 0.3 - elapsed) / 0.6) : 1);
        rig.cosmicRattle.position.set(fwd.x * 1.15, 1.5 + heroOffsetY + Math.sin(elapsed * 8) * 0.2, fwd.z * 1.15);
        rig.cosmicRattle.rotation.set(Math.sin(elapsed * 16) * 0.22, elapsed * 3.0, Math.cos(elapsed * 14) * 0.25);
        rig.cosmicRattle.scale.setScalar(s * (elapsed >= waveAt ? 1.45 : 0.95));
        rig.cosmicRattle.traverse(obj => {
          if (obj instanceof THREE.Mesh) (obj.material as THREE.Material).opacity = s * 0.85;
        });
      }
    }

    rig.starToys?.forEach((st, i) => {
      const on = elapsed >= 0.25 && elapsed <= duration - 0.3;
      st.visible = on;
      if (on) {
        const ang = (i / 6) * Math.PI * 2 + elapsed * 2.4;
        const rad = elapsed >= waveAt ? 2.8 + (elapsed - waveAt) * 5.2 : 2.3 + Math.sin(elapsed * 4 + i) * 0.4;
        st.position.set(Math.cos(ang) * rad, 1.6 + heroOffsetY + Math.sin(elapsed * 5 + i) * 0.6, Math.sin(ang) * rad);
        st.rotation.set(elapsed * 4, elapsed * 3, 0);
        const fade = elapsed > duration - 1.0 ? Math.max(0, (duration - 0.3 - elapsed) / 0.7) : 1;
        (st.material as THREE.MeshBasicMaterial).opacity = 0.88 * fade;
      }
    });

    if (rig.bubbleHalo) {
      const on = elapsed >= 0.3 && elapsed < waveAt + 0.5;
      rig.bubbleHalo.visible = on;
      if (on) {
        rig.bubbleHalo.position.y = 1.5 + heroOffsetY;
        rig.bubbleHalo.rotation.y = elapsed * 2.1;
        const op = elapsed > waveAt ? Math.max(0, 1 - (elapsed - waveAt) / 0.5) : 0.75;
        rig.bubbleHalo.children.forEach(c => {
          ((c as THREE.Mesh).material as THREE.MeshBasicMaterial).opacity = op;
        });
      }
    }

    const burstOn = elapsed >= waveAt && elapsed <= duration - 0.2;
    rig.tantrumRings?.forEach((r, i) => {
      const start = waveAt + i * 0.18;
      r.visible = burstOn && elapsed >= start;
      if (r.visible) {
        const bp = THREE.MathUtils.clamp((elapsed - start) / 1.9, 0, 1);
        r.scale.setScalar(0.8 + Math.pow(bp, 0.52) * 6.5);
        r.position.y = 0.5 + i * 0.65 + bp * 2.2;
        (r.material as THREE.MeshBasicMaterial).opacity = Math.max(0, (1 - bp) * 0.88);
      }
    });

    if (rig.tantrumDome) {
      rig.tantrumDome.visible = burstOn;
      if (burstOn) {
        const bp = THREE.MathUtils.clamp((elapsed - waveAt) / 2.0, 0, 1);
        rig.tantrumDome.scale.setScalar(0.8 + Math.pow(bp, 0.5) * 10.6);
        const sm = rig.tantrumDome.material as THREE.ShaderMaterial;
        sm.uniforms.uTime.value = elapsed * 1.4;
        sm.uniforms.uOpacity.value = Math.max(0, (1 - bp) * 0.78);
      }
    }
  } else if (rig.style === 'dre_omega_mixtape') {
    const dropAt = 3.25;

    // Twin subwoofer monoliths rising beside Dre and pumping with the beat
    for (const [side, sub] of [
      [-1, rig.subLeft],
      [1, rig.subRight],
    ] as const) {
      if (!sub) continue;
      const on = elapsed >= 0.2 && elapsed <= duration - 0.3;
      sub.visible = on;
      if (on) {
        const rise = Math.min(1, (elapsed - 0.2) / 0.85);
        const fade = elapsed > duration - 1.0 ? Math.max(0, (duration - 0.3 - elapsed) / 0.7) : 1;
        const beat = 1 + Math.sin(elapsed * 18) * (elapsed >= dropAt ? 0.14 : 0.05);
        sub.position.copy(right).multiplyScalar(side * 4.4);
        sub.position.y = -3.8 + rise * 3.8;
        sub.rotation.y = yaw + side * -0.35;
        sub.scale.set(1, beat, 1);
        sub.traverse(obj => {
          if (obj instanceof THREE.Mesh) (obj.material as THREE.Material).opacity = fade * 0.88;
        });
      }
    }

    // 10 dancing equalizer bars in a circle around Dre
    rig.eqBars?.forEach((bar, i) => {
      const on = elapsed >= 0.4 && elapsed <= duration - 0.3;
      bar.visible = on;
      if (on) {
        const ang = (i / 10) * Math.PI * 2 + elapsed * 0.45;
        const r = 6.2;
        const amp = 0.35 + Math.abs(Math.sin(elapsed * 12 + i * 0.75)) * (elapsed >= dropAt ? 2.1 : 1.0);
        const fade = elapsed > duration - 1.0 ? Math.max(0, (duration - 0.3 - elapsed) / 0.7) : 1;
        bar.position.set(Math.cos(ang) * r, amp * 1.4, Math.sin(ang) * r);
        bar.scale.set(1, amp, 1);
        (bar.material as THREE.MeshBasicMaterial).opacity = 0.78 * fade;
      }
    });

    const dropOn = elapsed >= dropAt && elapsed <= duration - 0.2;
    rig.soundPillars?.forEach((p, i) => {
      p.visible = dropOn;
      if (dropOn) {
        const dp = THREE.MathUtils.clamp((elapsed - dropAt) / 2.2, 0, 1);
        const side = i === 0 ? -1 : 1;
        p.position.set(right.x * side * 4.4, 12, right.z * side * 4.4);
        p.scale.set(0.9 + Math.sin(dp * Math.PI) * 0.65, 1, 0.9 + Math.sin(dp * Math.PI) * 0.65);
        p.rotation.y = elapsed * (i === 0 ? 3.5 : -3.5);
        const sm = p.material as THREE.ShaderMaterial;
        sm.uniforms.uTime.value = elapsed * 1.8;
        sm.uniforms.uOpacity.value = Math.max(0, (1 - dp) * 0.85);
      }
    });

    rig.bassRings?.forEach((r, i) => {
      const start = dropAt + i * 0.16;
      r.visible = dropOn && elapsed >= start;
      if (r.visible) {
        const dp = THREE.MathUtils.clamp((elapsed - start) / 2.1, 0, 1);
        r.scale.setScalar(0.85 + Math.pow(dp, 0.52) * 11.4);
        (r.material as THREE.MeshBasicMaterial).opacity = Math.max(0, (1 - dp) * 0.92);
      }
    });
  } else if (rig.style === 'spectre_neon_overdrive') {
    const slashAt = 1.2;
    const collapseAt = 3.2;

    rig.ghostClones?.forEach((clone, i) => {
      const on = elapsed >= 0.3 && elapsed <= collapseAt + 0.4;
      clone.visible = on;
      if (on) {
        const ang = (i / 4) * Math.PI * 2 + elapsed * 3.1;
        const rad = 4.6 + Math.sin(elapsed * 7 + i) * 0.8;
        clone.position.set(Math.cos(ang) * rad, 0.1, Math.sin(ang) * rad);
        clone.rotation.y = -ang + Math.PI;
        const flicker = 0.35 + Math.abs(Math.sin(elapsed * 22 + i * 1.4)) * 0.5;
        const fade = elapsed > collapseAt ? Math.max(0, 1 - (elapsed - collapseAt) / 0.4) : 1;
        clone.traverse(obj => {
          if (obj instanceof THREE.Mesh) (obj.material as THREE.MeshBasicMaterial).opacity = flicker * fade;
        });
      }
    });

    if (rig.cyberDome) {
      const on = elapsed >= 0.25 && elapsed <= duration - 0.25;
      rig.cyberDome.visible = on;
      if (on) {
        const grow = Math.min(1, (elapsed - 0.25) / 0.8);
        const fade = elapsed > collapseAt + 0.4 ? Math.max(0, 1 - (elapsed - (collapseAt + 0.4)) / 1.4) : 1;
        rig.cyberDome.rotation.y = elapsed * 0.6;
        rig.cyberDome.scale.setScalar(0.5 + grow * 0.65);
        rig.cyberDome.children.forEach((c, idx) => {
          const mat = (c as THREE.Mesh).material;
          if (mat instanceof THREE.ShaderMaterial) {
            mat.uniforms.uTime.value = elapsed * 1.4;
            mat.uniforms.uOpacity.value = 0.56 * grow * fade;
          } else {
            (mat as THREE.MeshBasicMaterial).opacity = (idx === 0 ? 0.42 : 0.72) * grow * fade;
          }
        });
      }
    }

    rig.sliceBeams?.forEach((b, i) => {
      const start = slashAt + i * 0.24;
      const on = elapsed >= start && elapsed <= start + 0.85;
      b.visible = on;
      if (on) {
        const p = (elapsed - start) / 0.85;
        b.position.set(0, 1.4 + (i % 3) * 0.7, 0);
        b.rotation.set((i % 2 === 0 ? 0.18 : -0.18), (i / 6) * Math.PI * 2 + 0.4, 0.2);
        const sm = b.material as THREE.ShaderMaterial;
        sm.uniforms.uTime.value = elapsed * 2.1;
        sm.uniforms.uOpacity.value = Math.sin(p * Math.PI) * 0.96;
      }
    });

    const empOn = elapsed >= collapseAt && elapsed <= duration - 0.2;
    if (rig.empDome) {
      rig.empDome.visible = empOn;
      if (empOn) {
        const ep = THREE.MathUtils.clamp((elapsed - collapseAt) / 1.85, 0, 1);
        rig.empDome.scale.setScalar(0.8 + Math.pow(ep, 0.5) * 10.0);
        const sm = rig.empDome.material as THREE.ShaderMaterial;
        sm.uniforms.uTime.value = elapsed * 1.5;
        sm.uniforms.uOpacity.value = Math.max(0, (1 - ep) * 0.82);
      }
    }
    rig.empRings?.forEach((r, i) => {
      r.visible = empOn;
      if (empOn) {
        const ep = THREE.MathUtils.clamp((elapsed - collapseAt - i * 0.12) / 1.85, 0, 1);
        r.scale.setScalar(0.8 + Math.pow(ep, 0.54) * 10.6);
        (r.material as THREE.MeshBasicMaterial).opacity = Math.max(0, (1 - ep) * 0.9);
      }
    });
  } else if (rig.style === 'vanguard_arctic_blizzard') {
    const freezeAt = 3.15;

    if (rig.sonarArray) {
      const on = elapsed >= 0.15 && elapsed <= freezeAt + 1.2;
      rig.sonarArray.visible = on;
      if (on) {
        const rise = Math.min(1, (elapsed - 0.15) / 0.6);
        const fade = elapsed > freezeAt + 0.4 ? Math.max(0, 1 - (elapsed - (freezeAt + 0.4)) / 0.8) : 1;
        rig.sonarArray.position.y = 0.22;
        rig.sonarArray.children[2].rotation.z = elapsed * 4.2;
        rig.sonarArray.children.forEach((c, idx) => {
          ((c as THREE.Mesh).material as THREE.MeshBasicMaterial).opacity = (idx === 2 ? 0.5 : 0.8) * rise * fade;
        });
      }
    }

    rig.iceSpikes?.forEach((sp, i) => {
      const start = 1.45 + i * 0.1;
      const on = elapsed >= start && elapsed <= duration - 0.25;
      sp.visible = on;
      if (on) {
        const ang = (i / 8) * Math.PI * 2 + 0.2;
        const rad = 6.8 + (i % 2) * 1.4;
        const grow = Math.min(1, (elapsed - start) / 0.42);
        const fade = elapsed > duration - 1.1 ? Math.max(0, (duration - 0.25 - elapsed) / 0.85) : 1;
        sp.position.set(Math.cos(ang) * rad, -2.0 + grow * 2.0, Math.sin(ang) * rad);
        sp.scale.setScalar(0.4 + grow * 0.65);
        (sp.material as THREE.MeshPhysicalMaterial).opacity = fade * 0.82;
      }
    });

    rig.blizzardRings?.forEach((r, i) => {
      const on = elapsed >= 0.6 && elapsed <= duration - 0.3;
      r.visible = on;
      if (on) {
        const fade = elapsed > duration - 1.0 ? Math.max(0, (duration - 0.3 - elapsed) / 0.7) : 1;
        r.rotation.z = elapsed * (i % 2 === 0 ? 3.2 : -2.6);
        r.scale.setScalar(1.0 + (elapsed >= freezeAt ? (elapsed - freezeAt) * 1.25 : 0));
        (r.material as THREE.MeshBasicMaterial).opacity = 0.65 * fade;
      }
    });

    rig.blizzardFrostSprites?.forEach((sp, i) => {
      const on = elapsed >= 0.45 && elapsed <= duration - 0.2;
      sp.visible = on;
      if (on) {
        const ang = (i / 12) * Math.PI * 2 + elapsed * (1.8 + (i % 3) * 0.45);
        const rad = 2.6 + (i % 4) * 2.1 + (elapsed >= freezeAt ? (elapsed - freezeAt) * 2.4 : 0);
        const fade = elapsed > duration - 1.1 ? Math.max(0, (duration - 0.2 - elapsed) / 0.9) : Math.min(1, (elapsed - 0.45) / 0.8);
        sp.position.set(Math.cos(ang) * rad, 0.8 + (i % 3) * 1.4 + Math.sin(elapsed * 3.5 + i) * 0.5, Math.sin(ang) * rad);
        sp.scale.setScalar(4.4 + (i % 3) * 1.4);
        sp.material.opacity = 0.44 * fade;
      }
    });

    const cOn = elapsed >= freezeAt && elapsed <= duration - 0.2;
    if (rig.cryoDome) {
      rig.cryoDome.visible = cOn;
      if (cOn) {
        const cp = THREE.MathUtils.clamp((elapsed - freezeAt) / 2.1, 0, 1);
        rig.cryoDome.scale.setScalar(0.8 + Math.pow(cp, 0.5) * 10.6);
        const sm = rig.cryoDome.material as THREE.ShaderMaterial;
        sm.uniforms.uTime.value = elapsed;
        sm.uniforms.uOpacity.value = Math.max(0, (1 - cp) * 0.78);
      }
    }
  } else if (rig.style === 'reaper_orbital_extermination') {
    const lockAt = 1.65;
    const fireAt = 3.2;

    for (const [side, turret] of [
      [-1, rig.turretLeft],
      [1, rig.turretRight],
    ] as const) {
      if (!turret) continue;
      const on = elapsed >= 0.2 && elapsed <= duration - 0.3;
      turret.visible = on;
      if (on) {
        const deploy = Math.min(1, (elapsed - 0.2) / 0.65);
        const fade = elapsed > duration - 0.9 ? Math.max(0, (duration - 0.3 - elapsed) / 0.6) : 1;
        turret.position.copy(right).multiplyScalar(side * (1.25 + deploy * 0.85));
        turret.position.y = 1.85 + heroOffsetY;
        turret.rotation.set(elapsed >= fireAt ? 0.14 : -0.1, yaw, 0);
        turret.traverse(obj => {
          if (obj instanceof THREE.Mesh) (obj.material as THREE.Material).opacity = fade * 0.92;
        });
      }
    }

    if (rig.laserCage) {
      const on = elapsed >= lockAt && elapsed <= fireAt + 1.6;
      rig.laserCage.visible = on;
      if (on) {
        rig.laserCage.position.set(fwd.x * 10.0, 0.24, fwd.z * 10.0);
        rig.laserCage.rotation.y = elapsed * 1.9;
        const fade = elapsed > fireAt + 0.6 ? Math.max(0, 1 - (elapsed - (fireAt + 0.6)) / 1.0) : 1;
        rig.laserCage.children.forEach(c => {
          ((c as THREE.Mesh).material as THREE.MeshBasicMaterial).opacity = 0.86 * fade;
        });
      }
    }

    rig.laserBeams?.forEach((b, i) => {
      const on = elapsed >= lockAt && elapsed <= fireAt + 0.6;
      b.visible = on;
      if (on) {
        const ang = (i / 6) * Math.PI * 2 + elapsed * 1.2;
        const rad = THREE.MathUtils.lerp(5.8, 1.4, THREE.MathUtils.clamp((elapsed - lockAt) / (fireAt - lockAt), 0, 1));
        b.position.set(fwd.x * 10.0 + Math.cos(ang) * rad, 13, fwd.z * 10.0 + Math.sin(ang) * rad);
        const fade = elapsed > fireAt ? Math.max(0, 1 - (elapsed - fireAt) / 0.6) : 0.88;
        const sm = b.material as THREE.ShaderMaterial;
        sm.uniforms.uTime.value = elapsed * 2.0;
        sm.uniforms.uOpacity.value = fade;
      }
    });

    rig.orbitalBlasts?.forEach((blast, i) => {
      const start = fireAt + i * 0.22;
      const on = elapsed >= start && elapsed <= start + 1.65;
      blast.visible = on;
      if (on) {
        const bp = (elapsed - start) / 1.65;
        const spread = (i - 2) * 3.1;
        blast.position.set(
          fwd.x * (9.5 + (i % 2) * 3.8) + right.x * spread,
          0.1,
          fwd.z * (9.5 + (i % 2) * 3.8) + right.z * spread
        );
        blast.scale.setScalar(0.75 + Math.pow(bp, 0.5) * 5.0);
        const sm = blast.material as THREE.ShaderMaterial;
        sm.uniforms.uTime.value = elapsed * 1.6;
        sm.uniforms.uOpacity.value = Math.max(0, (1 - bp) * 0.88);
      }
    });
  }
}
