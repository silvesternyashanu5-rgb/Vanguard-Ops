import * as THREE from 'three';
import { WeaponData } from '../types/game';

export type CinemaPunchStyle = 'realistic_3d' | 'cinema_mist' | 'both';

export interface CinemaHeroPalette {
  fistColor: string;
  cuffColor: string;
  waveColor: string;
  secondaryWaveColor: string;
  mistColor: string;
  smokeColor: string;
  scaleBoost: number;
}

const HERO_CINEMA_PALETTES: Record<string, CinemaHeroPalette> = {
  saitama: {
    fistColor: '#dc2626',
    cuffColor: '#991b1b',
    waveColor: '#ffffff',
    secondaryWaveColor: '#fde047',
    mistColor: '#f8fafc',
    smokeColor: '#e2e8f0',
    scaleBoost: 1.45,
  },
  son_goku: {
    fistColor: '#f59e0b',
    cuffColor: '#1d4ed8',
    waveColor: '#38bdf8',
    secondaryWaveColor: '#fef08a',
    mistColor: '#bae6fd',
    smokeColor: '#fef3c7',
    scaleBoost: 1.25,
  },
  superman: {
    fistColor: '#2563eb',
    cuffColor: '#dc2626',
    waveColor: '#fde047',
    secondaryWaveColor: '#ef4444',
    mistColor: '#e0f2fe',
    smokeColor: '#fecaca',
    scaleBoost: 1.28,
  },
  the_flash: {
    fistColor: '#eab308',
    cuffColor: '#b91c1c',
    waveColor: '#fef08a',
    secondaryWaveColor: '#f97316',
    mistColor: '#fef9c3',
    smokeColor: '#fde68a',
    scaleBoost: 1.18,
  },
  monkey_d_luffy: {
    fistColor: '#18181b',
    cuffColor: '#dc2626',
    waveColor: '#ef4444',
    secondaryWaveColor: '#fde047',
    mistColor: '#e9d5ff',
    smokeColor: '#d4d4d8',
    scaleBoost: 1.48,
  },
  yuji_itadori: {
    fistColor: '#991b1b',
    cuffColor: '#18181b',
    waveColor: '#ef4444',
    secondaryWaveColor: '#38bdf8',
    mistColor: '#fecdd3',
    smokeColor: '#27272a',
    scaleBoost: 1.24,
  },
  garou_opm: {
    fistColor: '#38bdf8',
    cuffColor: '#312e81',
    waveColor: '#a855f7',
    secondaryWaveColor: '#67e8f9',
    mistColor: '#cffafe',
    smokeColor: '#c4b5fd',
    scaleBoost: 1.28,
  },
  green_lantern: {
    fistColor: '#22c55e',
    cuffColor: '#15803d',
    waveColor: '#86efac',
    secondaryWaveColor: '#ffffff',
    mistColor: '#bbf7d0',
    smokeColor: '#dcfce7',
    scaleBoost: 1.35,
  },
  shazam_champion: {
    fistColor: '#dc2626',
    cuffColor: '#facc15',
    waveColor: '#fef08a',
    secondaryWaveColor: '#ffffff',
    mistColor: '#fef9c3',
    smokeColor: '#e2e8f0',
    scaleBoost: 1.25,
  },
  thor_odinson: {
    fistColor: '#64748b',
    cuffColor: '#92400e',
    waveColor: '#38bdf8',
    secondaryWaveColor: '#e0f2fe',
    mistColor: '#bae6fd',
    smokeColor: '#cbd5e1',
    scaleBoost: 1.32,
  },
  silvester_jais: {
    fistColor: '#0284c7',
    cuffColor: '#fbbf24',
    waveColor: '#7dd3fc',
    secondaryWaveColor: '#fde047',
    mistColor: '#e0f2fe',
    smokeColor: '#fde68a',
    scaleBoost: 1.36,
  },
  king_opm: {
    fistColor: '#f59e0b',
    cuffColor: '#7f1d1d',
    waveColor: '#ef4444',
    secondaryWaveColor: '#fde047',
    mistColor: '#fed7aa',
    smokeColor: '#fca5a5',
    scaleBoost: 1.3,
  },
  dre_titan: {
    fistColor: '#ea580c',
    cuffColor: '#18181b',
    waveColor: '#fbbf24',
    secondaryWaveColor: '#f97316',
    mistColor: '#fed7aa',
    smokeColor: '#94a3b8',
    scaleBoost: 1.32,
  },
  satoru_gojo: {
    fistColor: '#38bdf8',
    cuffColor: '#1e1b4b',
    waveColor: '#c084fc',
    secondaryWaveColor: '#7dd3fc',
    mistColor: '#e9d5ff',
    smokeColor: '#bae6fd',
    scaleBoost: 1.25,
  },
  naruto_uzumaki: {
    fistColor: '#f97316',
    cuffColor: '#18181b',
    waveColor: '#38bdf8',
    secondaryWaveColor: '#fde047',
    mistColor: '#fef08a',
    smokeColor: '#bae6fd',
    scaleBoost: 1.22,
  },
};

export function getHeroCinemaPalette(
  operatorId: string,
  weapon: WeaponData,
  saitamaTerraTier: number = 0,
  quadDamageActive: boolean = false
): CinemaHeroPalette {
  if (operatorId === 'saitama' && saitamaTerraTier > 0) {
    const terraPalettes: Record<number, CinemaHeroPalette> = {
      1: {
        fistColor: '#d97706',
        cuffColor: '#7c2d12',
        waveColor: '#fef08a',
        secondaryWaveColor: '#fbbf24',
        mistColor: '#fef3c7',
        smokeColor: '#fde68a',
        scaleBoost: 1.58,
      },
      2: {
        fistColor: '#0284c7',
        cuffColor: '#1e3a8a',
        waveColor: '#e0f2fe',
        secondaryWaveColor: '#38bdf8',
        mistColor: '#bae6fd',
        smokeColor: '#a5f3fc',
        scaleBoost: 1.68,
      },
      3: {
        fistColor: '#7e22ce',
        cuffColor: '#3b0764',
        waveColor: '#f5d0fe',
        secondaryWaveColor: '#a855f7',
        mistColor: '#e9d5ff',
        smokeColor: '#d8b4fe',
        scaleBoost: 1.78,
      },
      4: {
        fistColor: '#dc2626',
        cuffColor: '#881337',
        waveColor: '#fde047',
        secondaryWaveColor: '#fb7185',
        mistColor: '#fecdd3',
        smokeColor: '#fef08a',
        scaleBoost: 1.9,
      },
      5: {
        fistColor: '#f8fafc',
        cuffColor: '#ca8a04',
        waveColor: '#ffffff',
        secondaryWaveColor: '#fde047',
        mistColor: '#ffffff',
        smokeColor: '#bae6fd',
        scaleBoost: 2.05,
      },
    };
    const p = terraPalettes[saitamaTerraTier] || HERO_CINEMA_PALETTES.saitama;
    if (quadDamageActive) {
      return { ...p, waveColor: '#e879f9', secondaryWaveColor: '#fde047' };
    }
    return p;
  }

  const base = HERO_CINEMA_PALETTES[operatorId] || {
    fistColor: weapon.colorScheme.accent || weapon.colorScheme.primary || '#f59e0b',
    cuffColor: weapon.colorScheme.secondary || '#1f2937',
    waveColor: weapon.colorScheme.glow || '#fde047',
    secondaryWaveColor: '#ffffff',
    mistColor: weapon.colorScheme.glow || '#e2e8f0',
    smokeColor: '#cbd5e1',
    scaleBoost: 1.15,
  };

  if (quadDamageActive) {
    return {
      ...base,
      waveColor: '#e879f9',
      secondaryWaveColor: '#fde047',
    };
  }
  return base;
}

export function isFistStyleAttack(operatorId: string, weapon: WeaponData): boolean {
  if (operatorId === 'saitama') return true;
  const fistWeaponTypes = new Set([
    'fist',
    'speed_punch',
    'kryptonian_strike',
    'haki_fist',
    'divergent_fist',
    'water_stream_fist',
    'cosmic_fist',
    'lantern_hammer',
    'mjolnir_strike',
    'tantrum_smash',
    'king_engine',
    'bat_gauntlet',
  ]);
  return fistWeaponTypes.has(weapon.type);
}

/**
 * Returns true when an operator/weapon attack should leave trailing 3D lightning arcs.
 */
export function shouldSpawnLightningTrail(
  operatorId: string,
  weaponType?: string,
  quadDamageActive: boolean = false
): boolean {
  if (quadDamageActive) return true;
  if (
    operatorId === 'the_flash' ||
    operatorId === 'green_lantern' ||
    operatorId === 'thor_odinson' ||
    operatorId === 'shazam_champion' ||
    operatorId === 'zenitsu_agatsuma' ||
    operatorId === 'silvester_jais'
  ) {
    return true;
  }
  if (!weaponType) return false;
  return new Set([
    'speed_lightning',
    'lightning_arc',
    'speed_punch',
    'lantern_beam',
    'lantern_hammer',
    'mjolnir_strike',
    'nichirin_thunder',
    'thunder_flash',
    'chidori_blade',
    'indra_arrow',
    'silvester_gauntlet',
    'silvester_cannon',
    'unibeam',
    'repulsor_beam',
    'trident_bolt',
  ]).has(weaponType);
}

/**
 * Builds a multi-part, realistic 3D FMJ copper-jacketed rifle/sniper bullet oriented along +Z
 * so calling `.lookAt(target)` points the ogive spitzer tip directly downrange.
 */
export function buildRealistic3DBulletGroup(
  options: {
    tracerColor?: string;
    scale?: number;
    isQuad?: boolean;
  } = {}
): THREE.Group {
  const root = new THREE.Group();
  const s = options.scale ?? 1.0;
  const bullet = new THREE.Group();
  bullet.scale.setScalar(s);

  const tracerHex = options.isQuad ? '#e879f9' : options.tracerColor || '#fbbf24';

  // 1. Copper-jacketed ogive spitzer bullet head (Lathe rotated onto +Z)
  const ogivePoints = [
    new THREE.Vector2(0.002, 0.42),
    new THREE.Vector2(0.022, 0.34),
    new THREE.Vector2(0.044, 0.24),
    new THREE.Vector2(0.056, 0.14),
    new THREE.Vector2(0.058, 0.04),
    new THREE.Vector2(0.052, -0.06),
    new THREE.Vector2(0.002, -0.06),
  ];
  const tipGeo = new THREE.LatheGeometry(ogivePoints, 14);
  tipGeo.rotateX(Math.PI / 2);
  const copperMat = new THREE.MeshStandardMaterial({
    color: options.isQuad ? '#c084fc' : '#d97706',
    metalness: 0.92,
    roughness: 0.18,
    emissive: options.isQuad ? '#a855f7' : '#92400e',
    emissiveIntensity: 0.28,
  });
  const tipMesh = new THREE.Mesh(tipGeo, copperMat);
  bullet.add(tipMesh);

  // 2. Machined brass driving band & cannelure collar
  const bandGeo = new THREE.CylinderGeometry(0.061, 0.061, 0.055, 14);
  bandGeo.rotateX(Math.PI / 2);
  const brassMat = new THREE.MeshStandardMaterial({
    color: '#fde68a',
    metalness: 0.95,
    roughness: 0.22,
  });
  const band = new THREE.Mesh(bandGeo, brassMat);
  band.position.z = -0.02;
  bullet.add(band);

  // 3. Hot glowing rear tracer cavity core + slim streak
  const coreGeo = new THREE.SphereGeometry(0.048, 10, 10);
  const coreMat = new THREE.MeshBasicMaterial({
    color: '#ffffff',
  });
  const core = new THREE.Mesh(coreGeo, coreMat);
  core.position.z = -0.08;
  bullet.add(core);

  const tailGeo = new THREE.ConeGeometry(0.056, 1.15, 12, 1, false);
  tailGeo.rotateX(-Math.PI / 2); // base at +Z (bullet rear), tip trailing back along -Z
  const tailMat = new THREE.MeshBasicMaterial({
    color: tracerHex,
    transparent: true,
    opacity: 0.72,
    blending: THREE.AdditiveBlending,
    depthWrite: false,
  });
  const tail = new THREE.Mesh(tailGeo, tailMat);
  tail.position.z = -0.66;
  bullet.add(tail);

  // 4. Crisp supersonic air-slip cone (no smoky fog)
  const slipGeo = new THREE.ConeGeometry(0.18, 0.78, 16, 1, true);
  slipGeo.rotateX(Math.PI / 2);
  const slipMat = new THREE.MeshBasicMaterial({
    color: options.isQuad ? '#f0abfc' : '#f8fafc',
    side: THREE.DoubleSide,
    transparent: true,
    opacity: 0.34,
    blending: THREE.AdditiveBlending,
    depthWrite: false,
  });
  const slip = new THREE.Mesh(slipGeo, slipMat);
  slip.position.z = -0.02;
  slip.userData.isHitWave = true;
  bullet.add(slip);

  // 5. Spinning rifling shock ring
  const ring = new THREE.Mesh(
    new THREE.TorusGeometry(0.13, 0.012, 6, 16),
    new THREE.MeshBasicMaterial({
      color: tracerHex,
      transparent: true,
      opacity: 0.85,
      blending: THREE.AdditiveBlending,
      depthWrite: false,
    })
  );
  ring.position.z = -0.14;
  ring.userData.isWaveRing = true;
  ring.userData.ringIndex = 0;
  bullet.add(ring);

  root.add(bullet);
  return root;
}

/**
 * Builds a volumetric 3D energy/construct projectile oriented cleanly along +Z
 * (fixes flat/sideways cylinder lines for Green Lantern, Flash, Thor, Shazam, Beams).
 */
export function buildRealistic3DConstructBeam(options: {
  primaryColor: string;
  secondaryColor?: string;
  length?: number;
  radius?: number;
  style?: 'green_lantern' | 'speed_lightning' | 'energy_lance' | 'heavy_beam';
  scale?: number;
}): THREE.Group {
  const group = new THREE.Group();
  const s = options.scale ?? 1.0;
  const len = Math.max(1.8, Math.min(7.5, options.length ?? 4.2));
  const rad = options.radius ?? 0.14;
  const primary = options.primaryColor;
  const secondary = options.secondaryColor || '#ffffff';
  const style = options.style ?? 'energy_lance';

  const inner = new THREE.Group();
  inner.scale.setScalar(s);

  // 1. White-hot inner core shaft aligned strictly along +Z
  const coreGeo = new THREE.CylinderGeometry(rad * 0.42, rad * 0.56, len, 12);
  coreGeo.rotateX(Math.PI / 2);
  const coreMat = new THREE.MeshBasicMaterial({
    color: secondary,
    transparent: true,
    opacity: 0.96,
  });
  const coreMesh = new THREE.Mesh(coreGeo, coreMat);
  coreMesh.position.z = -len * 0.32;
  inner.add(coreMesh);

  // 2. Sculpted outer crystalline/plasma sheath
  const sheathGeo = new THREE.CylinderGeometry(rad * 0.88, rad * 1.18, len * 0.96, 12, 1, true);
  sheathGeo.rotateX(Math.PI / 2);
  const sheathMat = new THREE.MeshPhysicalMaterial({
    color: primary,
    emissive: primary,
    emissiveIntensity: 0.95,
    roughness: 0.12,
    metalness: style === 'green_lantern' ? 0.38 : 0.18,
    transparent: true,
    opacity: 0.62,
    side: THREE.DoubleSide,
    depthWrite: false,
  });
  const sheath = new THREE.Mesh(sheathGeo, sheathMat);
  sheath.position.z = -len * 0.32;
  sheath.userData.isHitWave = true;
  inner.add(sheath);

  // 3. Faceted 3D spearhead / arrowhead tip pointing +Z
  const tipGeo = new THREE.ConeGeometry(rad * (style === 'green_lantern' ? 2.35 : 1.9), rad * 4.4, 6);
  tipGeo.rotateX(Math.PI / 2);
  const tipMat = new THREE.MeshPhysicalMaterial({
    color: primary,
    emissive: primary,
    emissiveIntensity: 0.85,
    roughness: 0.1,
    metalness: 0.42,
    clearcoat: 1.0,
    transparent: true,
    opacity: 0.94,
  });
  const tip = new THREE.Mesh(tipGeo, tipMat);
  tip.position.z = len * 0.18 + rad * 1.4;
  inner.add(tip);

  // 4. Twin counter-wound 3D energy helix coils wrapping the shaft (gives unmistakable 3D depth)
  for (let h = 0; h < 2; h++) {
    const helixPts: THREE.Vector3[] = [];
    const segs = 16;
    const phase = h * Math.PI;
    const turns = style === 'speed_lightning' ? 2.6 : 1.8;
    for (let i = 0; i <= segs; i++) {
      const t = i / segs;
      const z = -len * 0.78 + t * len * 0.94;
      const angle = t * Math.PI * 2 * turns + phase;
      const r = rad * (style === 'speed_lightning' ? 2.0 + Math.sin(t * Math.PI) * 0.7 : 1.85);
      // Add slight jagged electric offset for lightning bolts
      const jag = style === 'speed_lightning' ? (i % 2 === 0 ? 1.2 : 0.78) : 1.0;
      helixPts.push(new THREE.Vector3(Math.cos(angle) * r * jag, Math.sin(angle) * r * jag, z));
    }
    const curve = new THREE.CatmullRomCurve3(helixPts);
    const tubeGeo = new THREE.TubeGeometry(curve, 18, Math.max(0.024, rad * 0.24), 6, false);
    const tubeMat = new THREE.MeshBasicMaterial({
      color: h === 0 ? primary : secondary,
      transparent: true,
      opacity: 0.9,
      blending: THREE.AdditiveBlending,
      depthWrite: false,
    });
    const coil = new THREE.Mesh(tubeGeo, tubeMat);
    coil.userData.isHitWave = true;
    inner.add(coil);
  }

  // 5. Stabilization energy rings (Green Lantern gets beveled emerald willpower hex-rings!)
  const ringSides = style === 'green_lantern' ? 6 : 18;
  for (let rIdx = 0; rIdx < 2; rIdx++) {
    const ringGeo = new THREE.TorusGeometry(rad * (rIdx === 0 ? 2.45 : 3.05), Math.max(0.03, rad * 0.22), 6, ringSides);
    const ringMat = new THREE.MeshBasicMaterial({
      color: rIdx === 0 ? secondary : primary,
      transparent: true,
      opacity: 0.88,
      blending: THREE.AdditiveBlending,
      depthWrite: false,
    });
    const ring = new THREE.Mesh(ringGeo, ringMat);
    ring.position.z = rIdx === 0 ? len * 0.08 : -len * 0.42;
    ring.userData.isWaveRing = true;
    ring.userData.ringIndex = rIdx;
    inner.add(ring);
  }

  // 6. Green Lantern extra construct emblem: orbiting outer emerald cage ring
  if (style === 'green_lantern') {
    const cageGeo = new THREE.TorusGeometry(rad * 2.9, Math.max(0.028, rad * 0.18), 6, 8);
    const cageMat = new THREE.MeshStandardMaterial({
      color: '#4ade80',
      emissive: '#16a34a',
      emissiveIntensity: 1.0,
      metalness: 0.5,
      roughness: 0.15,
    });
    const cage = new THREE.Mesh(cageGeo, cageMat);
    cage.position.z = len * 0.14;
    cage.rotation.y = Math.PI * 0.18;
    cage.userData.isWaveRing = true;
    cage.userData.ringIndex = 2;
    inner.add(cage);
  }

  group.add(inner);
  return group;
}

/**
 * Builds a dramatic, sculpted 3D Cinema Edition Punch (👊) oriented along +Z
 * so calling `.lookAt(target)` points the impact knuckles directly at the target.
 */
export function buildCinemaFistGroup(
  palette: CinemaHeroPalette,
  options: {
    userScale?: number;
    isSerious?: boolean;
    isLeftHand?: boolean;
    showVapor?: boolean;
  } = {}
): THREE.Group {
  const root = new THREE.Group();
  const seriousBoost = options.isSerious ? 1.42 : 1.0;
  const totalScale = (options.userScale ?? 1.25) * palette.scaleBoost * seriousBoost;
  const handMirror = options.isLeftHand ? -1 : 1;

  const fistCore = new THREE.Group();
  fistCore.scale.setScalar(totalScale);

  const gloveMat = new THREE.MeshPhysicalMaterial({
    color: palette.fistColor,
    roughness: 0.28,
    metalness: 0.18,
    clearcoat: 0.8,
    clearcoatRoughness: 0.18,
    emissive: palette.fistColor,
    emissiveIntensity: 0.08,
  });

  const cuffMat = new THREE.MeshStandardMaterial({
    color: palette.cuffColor,
    roughness: 0.44,
    metalness: 0.3,
    emissive: palette.cuffColor,
    emissiveIntensity: 0.06,
  });

  const creaseMat = new THREE.MeshStandardMaterial({
    color: '#18181b',
    roughness: 0.72,
    metalness: 0.1,
  });

  // 1. Main sculpted metacarpal palm & knuckle block (+Z faces enemy)
  const palm = new THREE.Mesh(new THREE.BoxGeometry(0.38, 0.34, 0.36), gloveMat);
  palm.position.set(0, 0, 0.05);
  fistCore.add(palm);

  // Leading knuckle ridge
  const knuckleBar = new THREE.Mesh(
    new THREE.CapsuleGeometry(0.11, 0.26, 6, 10),
    gloveMat
  );
  knuckleBar.rotation.z = Math.PI / 2;
  knuckleBar.position.set(0, 0.06, 0.22);
  fistCore.add(knuckleBar);

  // 2. Four articulated curled fingers across the impact front with dark crease separation
  const fingerX = [-0.135, -0.045, 0.045, 0.135];
  fingerX.forEach((fx, idx) => {
    const fRadius = idx === 1 || idx === 2 ? 0.052 : 0.046;
    const finger = new THREE.Mesh(
      new THREE.CapsuleGeometry(fRadius, 0.13, 5, 8),
      gloveMat
    );
    finger.rotation.x = Math.PI * 0.14;
    finger.position.set(fx * handMirror, -0.04, 0.25);
    fistCore.add(finger);

    // Individual protruding knuckle dome
    const knuckle = new THREE.Mesh(new THREE.SphereGeometry(0.056, 10, 8), gloveMat);
    knuckle.position.set(fx * handMirror, 0.075, 0.245);
    fistCore.add(knuckle);

    // Subtle dark crease between curled fingers for razor-sharp overhead readability
    if (idx < 3) {
      const seam = new THREE.Mesh(new THREE.BoxGeometry(0.012, 0.19, 0.08), creaseMat);
      seam.position.set((fx + 0.045) * handMirror, 0.005, 0.265);
      fistCore.add(seam);
    }
  });

  // 3. Curled Thumb locking over the lower-side ridge
  const thumb = new THREE.Mesh(
    new THREE.CapsuleGeometry(0.056, 0.15, 5, 8),
    gloveMat
  );
  thumb.rotation.z = handMirror * 0.88;
  thumb.rotation.y = handMirror * 0.32;
  thumb.position.set(-0.17 * handMirror, -0.11, 0.18);
  fistCore.add(thumb);

  // 4. Tapered Glove Forearm, Wrist Seam & Cuff Flare trailing behind (-Z)
  const forearm = new THREE.Mesh(
    new THREE.CylinderGeometry(0.145, 0.185, 0.48, 12),
    gloveMat
  );
  forearm.rotation.x = Math.PI / 2;
  forearm.position.set(0, 0, -0.28);
  fistCore.add(forearm);

  const wristSeam = new THREE.Mesh(
    new THREE.TorusGeometry(0.158, 0.018, 6, 18),
    creaseMat
  );
  wristSeam.position.set(0, 0, -0.12);
  fistCore.add(wristSeam);

  // Subtle metallic/gold energy veins & stitching band across knuckles and forearm cuff
  const accentMat = new THREE.MeshStandardMaterial({
    color: palette.secondaryWaveColor,
    metalness: 0.72,
    roughness: 0.24,
    emissive: palette.secondaryWaveColor,
    emissiveIntensity: options.isSerious ? 0.85 : 0.25,
  });

  // Back-of-hand sculpted bevel plate & energy seam ribs
  const dorsumPlate = new THREE.Mesh(new THREE.BoxGeometry(0.32, 0.14, 0.24), cuffMat);
  dorsumPlate.position.set(0, 0.12, 0.03);
  fistCore.add(dorsumPlate);

  if (options.isSerious) {
    [-0.1, 0, 0.1].forEach(rx => {
      const rib = new THREE.Mesh(new THREE.BoxGeometry(0.018, 0.025, 0.22), accentMat);
      rib.position.set(rx, 0.19, 0.05);
      fistCore.add(rib);
    });
  }

  // Secondary leather wrist fold ring + flared cuff rim
  const wristFold2 = new THREE.Mesh(
    new THREE.TorusGeometry(0.168, 0.014, 6, 18),
    cuffMat
  );
  wristFold2.position.set(0, 0, -0.22);
  fistCore.add(wristFold2);

  const cuffRing = new THREE.Mesh(
    new THREE.TorusGeometry(0.19, 0.042, 8, 18),
    cuffMat
  );
  cuffRing.position.set(0, 0, -0.5);
  fistCore.add(cuffRing);

  const cuffAccentRing = new THREE.Mesh(
    new THREE.TorusGeometry(0.222, 0.011, 6, 20),
    accentMat
  );
  cuffAccentRing.position.set(0, 0, -0.49);
  fistCore.add(cuffAccentRing);

  const showVapor = options.showVapor ?? true;

  // 5. Subtle Rim Halo pushed behind the knuckles (never washes out the fist face!)
  if (showVapor) {
    const impactHalo = new THREE.Mesh(
      new THREE.SphereGeometry(0.24, 12, 12),
      new THREE.MeshBasicMaterial({
        color: palette.waveColor,
        transparent: true,
        opacity: 0.14,
        blending: THREE.AdditiveBlending,
        depthWrite: false,
      })
    );
    impactHalo.position.set(0, 0, -0.05);
    impactHalo.userData.isHitWave = true;
    fistCore.add(impactHalo);
  }

  // 6. Leading Mach Air-Slip Shock-Cone (sleek, unobstructed in Realistic 3D mode!)
  const machConeGeo = new THREE.ConeGeometry(showVapor ? 0.56 : 0.48, showVapor ? 1.18 : 0.96, 24, 1, true);
  // ConeGeometry apex is +Y, base is -Y -> rotate +90deg on X so apex points +Z!
  machConeGeo.rotateX(Math.PI / 2);
  const machCone = new THREE.Mesh(
    machConeGeo,
    new THREE.MeshBasicMaterial({
      color: palette.waveColor,
      side: THREE.DoubleSide,
      transparent: true,
      opacity: showVapor ? 0.24 : 0.14,
      blending: THREE.AdditiveBlending,
      depthWrite: false,
    })
  );
  machCone.position.set(0, 0, -0.38);
  machCone.userData.isHitWave = true;
  fistCore.add(machCone);

  // Secondary inner colored Mach shock cone
  const innerConeGeo = new THREE.ConeGeometry(showVapor ? 0.36 : 0.33, showVapor ? 0.82 : 0.68, 20, 1, true);
  innerConeGeo.rotateX(Math.PI / 2);
  const innerCone = new THREE.Mesh(
    innerConeGeo,
    new THREE.MeshBasicMaterial({
      color: palette.secondaryWaveColor,
      side: THREE.DoubleSide,
      transparent: true,
      opacity: showVapor ? 0.3 : 0.2,
      blending: THREE.AdditiveBlending,
      depthWrite: false,
    })
  );
  innerCone.position.set(0, 0, -0.26);
  innerCone.userData.isHitWave = true;
  fistCore.add(innerCone);

  // 7. Crisp Concentric Hit-Wave Shock Rings framing the wake
  const frontRing = new THREE.Mesh(
    new THREE.TorusGeometry(0.45, showVapor ? 0.032 : 0.022, 8, 26),
    new THREE.MeshBasicMaterial({
      color: palette.waveColor,
      transparent: true,
      opacity: showVapor ? 0.62 : 0.52,
      blending: THREE.AdditiveBlending,
      depthWrite: false,
    })
  );
  frontRing.position.set(0, 0, -0.1);
  frontRing.userData.isWaveRing = true;
  frontRing.userData.ringIndex = 0;
  fistCore.add(frontRing);

  const rearRing = new THREE.Mesh(
    new THREE.TorusGeometry(0.62, showVapor ? 0.026 : 0.018, 8, 26),
    new THREE.MeshBasicMaterial({
      color: palette.secondaryWaveColor,
      transparent: true,
      opacity: showVapor ? 0.48 : 0.4,
      blending: THREE.AdditiveBlending,
      depthWrite: false,
    })
  );
  rearRing.position.set(0, 0, -0.58);
  rearRing.userData.isWaveRing = true;
  rearRing.userData.ringIndex = 1;
  fistCore.add(rearRing);

  // 8. Speed-line kinetic streaks trailing behind the fist
  for (let i = 0; i < 4; i++) {
    const angle = (i / 4) * Math.PI * 2 + Math.PI * 0.25;
    const streak = new THREE.Mesh(
      new THREE.CylinderGeometry(0.012, 0.024, 0.85, 6),
      new THREE.MeshBasicMaterial({
        color: i % 2 === 0 ? palette.waveColor : palette.secondaryWaveColor,
        transparent: true,
        opacity: showVapor ? 0.5 : 0.44,
        blending: THREE.AdditiveBlending,
        depthWrite: false,
      })
    );
    streak.rotation.x = Math.PI / 2;
    streak.position.set(Math.cos(angle) * 0.34, Math.sin(angle) * 0.34, -0.68);
    fistCore.add(streak);
  }

  root.add(fistCore);
  return root;
}

/**
 * Adds a sleek Mach hit-wave collar & shock ring to non-fist projectiles
 * so every hero's attacks look like Cinema Edition strikes.
 */
export function attachCinemaHitWaveCollar(
  projectileObj: THREE.Object3D,
  palette: CinemaHeroPalette,
  scale: number = 1.0
) {
  const collar = new THREE.Group();
  collar.scale.setScalar(scale);

  const coneGeo = new THREE.ConeGeometry(0.46, 0.9, 16, 1, true);
  coneGeo.rotateX(Math.PI / 2);
  const cone = new THREE.Mesh(
    coneGeo,
    new THREE.MeshBasicMaterial({
      color: palette.waveColor,
      side: THREE.DoubleSide,
      transparent: true,
      opacity: 0.34,
      blending: THREE.AdditiveBlending,
      depthWrite: false,
    })
  );
  cone.position.z = -0.22;
  cone.userData.isHitWave = true;
  collar.add(cone);

  const ring = new THREE.Mesh(
    new THREE.TorusGeometry(0.42, 0.035, 8, 20),
    new THREE.MeshBasicMaterial({
      color: palette.secondaryWaveColor,
      transparent: true,
      opacity: 0.78,
      blending: THREE.AdditiveBlending,
      depthWrite: false,
    })
  );
  ring.userData.isWaveRing = true;
  ring.userData.ringIndex = 0;
  collar.add(ring);

  projectileObj.add(collar);
}

interface MistPuff {
  mesh: THREE.Mesh;
  vel: THREE.Vector3;
  life: number;
  maxLife: number;
  baseScale: number;
  growScale: number;
  baseOpacity: number;
}

interface ImpactBurst {
  group: THREE.Group;
  ring: THREE.Mesh;
  flash: THREE.Mesh;
  life: number;
  maxLife: number;
  maxRadius: number;
}

interface OmniPortalInstance {
  ring: THREE.Mesh;
  life: number;
  maxLife: number;
  delay: number;
}

interface LightningArcInstance {
  group: THREE.Group;
  life: number;
  maxLife: number;
  baseOpacity: number;
}

interface ShardDebrisInstance {
  mesh: THREE.Mesh;
  vel: THREE.Vector3;
  rotSpeed: THREE.Vector3;
  life: number;
  maxLife: number;
  baseScale: number;
}

interface OmniStrikeInstance {
  mesh: THREE.Object3D;
  startPos: THREE.Vector3;
  targetPos: THREE.Vector3;
  travelDir: THREE.Vector3;
  delay: number;
  elapsed: number;
  duration: number;
  started: boolean;
  mistAccum: number;
  palette: CinemaHeroPalette;
  scale: number;
  style: CinemaPunchStyle;
}

/**
 * Lightweight manager for smoky mist trails, realistic 3D lightning arcs,
 * crisp impact debris shards, expanding shockwave bursts, and 360-degree Omni-Directional Strike clips.
 */
export class CinemaMistManager {
  private scene: THREE.Scene;
  private puffs: MistPuff[] = [];
  private bursts: ImpactBurst[] = [];
  private lightningArcs: LightningArcInstance[] = [];
  private shards: ShardDebrisInstance[] = [];
  private omniPortals: OmniPortalInstance[] = [];
  private omniStrikes: OmniStrikeInstance[] = [];
  private sharedSphereGeo = new THREE.SphereGeometry(0.26, 14, 12);
  private sharedRingGeo = new THREE.TorusGeometry(0.65, 0.075, 8, 26);
  private sharedFlashGeo = new THREE.SphereGeometry(0.45, 10, 10);
  private sharedPortalGeo = new THREE.RingGeometry(0.38, 0.72, 22);
  private sharedHexPortalGeo = new THREE.RingGeometry(0.48, 0.88, 6);
  private sharedShardGeo = new THREE.OctahedronGeometry(0.11, 0);

  constructor(scene: THREE.Scene) {
    this.scene = scene;
  }

  public spawnWakeMist(
    pos: THREE.Vector3,
    travelDir: THREE.Vector3,
    mistColor: string,
    smokeColor: string,
    intensity: number = 1.0
  ) {
    // Keep active puffs bounded for steady 60fps mobile & desktop performance
    while (this.puffs.length >= 170) {
      const oldest = this.puffs.shift()!;
      this.scene.remove(oldest.mesh);
      (oldest.mesh.material as THREE.Material).dispose();
    }

    const count = intensity >= 1.4 ? 2 : 1;
    for (let i = 0; i < count; i++) {
      const isSmoke = i % 2 === 1 || Math.random() < 0.45;
      const mat = new THREE.MeshBasicMaterial({
        color: isSmoke ? smokeColor : mistColor,
        transparent: true,
        opacity: isSmoke ? 0.38 : 0.46,
        depthWrite: false,
        blending: isSmoke ? THREE.NormalBlending : THREE.AdditiveBlending,
      });

      const mesh = new THREE.Mesh(this.sharedSphereGeo, mat);
      const jitter = 0.28 * intensity;
      mesh.position.set(
        pos.x + (Math.random() - 0.5) * jitter,
        pos.y + (Math.random() - 0.5) * jitter,
        pos.z + (Math.random() - 0.5) * jitter
      );

      const baseScale = (0.75 + Math.random() * 0.55) * intensity;
      mesh.scale.setScalar(baseScale);
      this.scene.add(mesh);

      const vel = new THREE.Vector3(
        -travelDir.x * (2.5 + Math.random() * 2.5) + (Math.random() - 0.5) * 3.2,
        0.9 + Math.random() * 2.2,
        -travelDir.z * (2.5 + Math.random() * 2.5) + (Math.random() - 0.5) * 3.2
      );

      this.puffs.push({
        mesh,
        vel,
        life: 0,
        maxLife: 0.34 + Math.random() * 0.24,
        baseScale,
        growScale: baseScale * (2.4 + Math.random() * 0.9),
        baseOpacity: isSmoke ? 0.38 : 0.46,
      });
    }
  }

  /**
   * Spawns a true 3D jagged lightning bolt arc (TubeGeometry) trailing behind an attack
   * or branching out of an impact point.
   */
  public spawnLightningTrailSegment(
    pos: THREE.Vector3,
    travelDir: THREE.Vector3,
    primaryColor: string,
    secondaryColor: string = '#ffffff',
    scale: number = 1.0,
    forked: boolean = false
  ) {
    while (this.lightningArcs.length >= 46) {
      const oldest = this.lightningArcs.shift()!;
      this.disposeStrikeObject(oldest.group);
    }

    const dir = travelDir.lengthSq() > 0.0001 ? travelDir.clone().normalize() : new THREE.Vector3(0, 0, -1);
    const refUp = Math.abs(dir.y) > 0.85 ? new THREE.Vector3(1, 0, 0) : new THREE.Vector3(0, 1, 0);
    const side = new THREE.Vector3().crossVectors(dir, refUp).normalize();
    const up = new THREE.Vector3().crossVectors(side, dir).normalize();

    const group = new THREE.Group();
    const boltLength = (2.1 + Math.random() * 1.45) * Math.min(1.85, Math.max(0.75, scale));
    const segments = 6;
    const pts: THREE.Vector3[] = [];
    for (let i = 0; i <= segments; i++) {
      const t = i / segments;
      const spread = Math.sin(t * Math.PI) * 0.62 * scale;
      const p = pos
        .clone()
        .addScaledVector(dir, -t * boltLength)
        .addScaledVector(side, (Math.random() - 0.5) * spread * 2)
        .addScaledVector(up, (Math.random() - 0.5) * spread * 2);
      pts.push(p);
    }

    const mainCurve = new THREE.CatmullRomCurve3(pts);
    const mainGeo = new THREE.TubeGeometry(mainCurve, 12, 0.042 * Math.min(1.6, scale), 5, false);
    const mainMat = new THREE.MeshBasicMaterial({
      color: primaryColor,
      transparent: true,
      opacity: 0.94,
      blending: THREE.AdditiveBlending,
      depthWrite: false,
    });
    group.add(new THREE.Mesh(mainGeo, mainMat));

    const coreGeo = new THREE.TubeGeometry(mainCurve, 10, 0.018 * Math.min(1.6, scale), 4, false);
    const coreMat = new THREE.MeshBasicMaterial({
      color: secondaryColor,
      transparent: true,
      opacity: 0.98,
      blending: THREE.AdditiveBlending,
      depthWrite: false,
    });
    group.add(new THREE.Mesh(coreGeo, coreMat));

    if (forked) {
      const forkStart = pts[2].clone();
      const forkDir = dir
        .clone()
        .multiplyScalar(-0.7)
        .addScaledVector(side, (Math.random() > 0.5 ? 1 : -1) * (0.65 + Math.random() * 0.45))
        .addScaledVector(up, (Math.random() - 0.5) * 0.9)
        .normalize();
      const forkPts = [
        forkStart,
        forkStart.clone().addScaledVector(forkDir, 0.55 * scale).addScaledVector(up, (Math.random() - 0.5) * 0.35),
        forkStart.clone().addScaledVector(forkDir, 1.25 * scale),
      ];
      const forkGeo = new THREE.TubeGeometry(new THREE.CatmullRomCurve3(forkPts), 6, 0.025 * Math.min(1.5, scale), 4, false);
      const forkMat = new THREE.MeshBasicMaterial({
        color: primaryColor,
        transparent: true,
        opacity: 0.85,
        blending: THREE.AdditiveBlending,
        depthWrite: false,
      });
      group.add(new THREE.Mesh(forkGeo, forkMat));
    }

    this.scene.add(group);
    this.lightningArcs.push({
      group,
      life: 0,
      maxLife: 0.16 + Math.random() * 0.1,
      baseOpacity: 0.94,
    });
  }

  /**
   * Spawns crisp 3D tumbling debris & energy shards (smoke-free impact burst).
   */
  public spawnDebrisShards(
    pos: THREE.Vector3,
    primaryColor: string,
    secondaryColor: string,
    scale: number = 1.0,
    count: number = 10
  ) {
    while (this.shards.length >= 96) {
      const oldest = this.shards.shift()!;
      this.scene.remove(oldest.mesh);
      (oldest.mesh.material as THREE.Material).dispose();
    }

    for (let i = 0; i < count; i++) {
      const isHot = i % 2 === 0;
      const mat = new THREE.MeshStandardMaterial({
        color: isHot ? primaryColor : secondaryColor,
        emissive: isHot ? primaryColor : '#ffffff',
        emissiveIntensity: isHot ? 0.9 : 0.45,
        metalness: isHot ? 0.45 : 0.82,
        roughness: 0.22,
        transparent: true,
        opacity: 0.96,
      });
      const mesh = new THREE.Mesh(this.sharedShardGeo, mat);
      mesh.position.copy(pos);
      const baseScale = (0.65 + Math.random() * 0.85) * Math.min(1.65, scale);
      mesh.scale.set(baseScale * 0.7, baseScale * 1.35, baseScale * 0.5);
      this.scene.add(mesh);

      const theta = Math.random() * Math.PI * 2;
      const phi = (Math.random() - 0.15) * Math.PI * 0.75;
      const speed = (6.5 + Math.random() * 10.5) * Math.max(0.75, scale * 0.85);
      const vel = new THREE.Vector3(
        Math.cos(theta) * Math.cos(phi) * speed,
        Math.abs(Math.sin(phi)) * speed * 0.85 + 2.4,
        Math.sin(theta) * Math.cos(phi) * speed
      );

      this.shards.push({
        mesh,
        vel,
        rotSpeed: new THREE.Vector3(
          (Math.random() - 0.5) * 20,
          (Math.random() - 0.5) * 20,
          (Math.random() - 0.5) * 20
        ),
        life: 0,
        maxLife: 0.28 + Math.random() * 0.22,
        baseScale,
      });
    }
  }

  public spawnImpactBurst(
    pos: THREE.Vector3,
    waveColor: string,
    mistColor: string,
    scale: number = 1.0,
    hitEnemy: boolean = true,
    opts?: {
      useMist?: boolean;
      useLightning?: boolean;
      useShards?: boolean;
      secondaryColor?: string;
    }
  ) {
    const useMist = opts?.useMist ?? true;
    const useShards = opts?.useShards ?? false;
    const useLightning = opts?.useLightning ?? false;

    // 1. Optional expanding radial mist/smoke cloud (skipped in clean Realistic 3D mode)
    if (useMist) {
      const puffCount = hitEnemy ? 8 : 5;
      for (let i = 0; i < puffCount; i++) {
        const angle = (i / puffCount) * Math.PI * 2 + Math.random() * 0.4;
        const dir = new THREE.Vector3(Math.cos(angle), (Math.random() - 0.2) * 0.6, Math.sin(angle)).normalize();
        this.spawnWakeMist(pos, dir.clone().negate(), waveColor, mistColor, scale * (hitEnemy ? 1.35 : 0.95));
      }
    }

    // 2. Crisp 3D shards & lightning forks for Realistic 3D / Both modes
    if (useShards) {
      this.spawnDebrisShards(
        pos,
        waveColor,
        opts?.secondaryColor || mistColor || '#f8fafc',
        scale,
        hitEnemy ? 10 : 5
      );
    }
    if (useLightning) {
      const boltCount = hitEnemy ? 3 : 2;
      for (let b = 0; b < boltCount; b++) {
        const a = (b / boltCount) * Math.PI * 2 + Math.random() * 0.6;
        const bDir = new THREE.Vector3(Math.cos(a), (Math.random() - 0.1) * 0.8, Math.sin(a)).normalize();
        this.spawnLightningTrailSegment(pos, bDir, waveColor, '#ffffff', scale * 0.95, true);
      }
    }

    // 3. Cinema shock-ring + core impact flash
    while (this.bursts.length >= 28) {
      const oldest = this.bursts.shift()!;
      this.disposeBurst(oldest);
    }

    const group = new THREE.Group();
    group.position.copy(pos);

    const ringMat = new THREE.MeshBasicMaterial({
      color: waveColor,
      transparent: true,
      opacity: 0.92,
      blending: THREE.AdditiveBlending,
      depthWrite: false,
    });
    const ring = new THREE.Mesh(this.sharedRingGeo, ringMat);
    ring.rotation.x = Math.PI / 2 + (Math.random() - 0.5) * 0.8;
    ring.rotation.y = Math.random() * Math.PI;
    group.add(ring);

    const flashMat = new THREE.MeshBasicMaterial({
      color: '#ffffff',
      transparent: true,
      opacity: 0.85,
      blending: THREE.AdditiveBlending,
      depthWrite: false,
    });
    const flash = new THREE.Mesh(this.sharedFlashGeo, flashMat);
    group.add(flash);

    this.scene.add(group);
    this.bursts.push({
      group,
      ring,
      flash,
      life: 0,
      maxLife: hitEnemy ? 0.34 : 0.24,
      maxRadius: (hitEnemy ? 3.2 : 1.9) * scale,
    });
  }

  /**
   * Launches an anime "Omni-Directional" strike clip where visible punches or hero strikes
   * emerge from 360-degree portals around a target (sides, front, back, diagonals, overhead)
   * and converge inward with Mach hit-waves, dimensional shatter rifts, lightning, or smoky mist.
   */
  public spawnOmniDirectionalStrikeClip(
    targetCenter: THREE.Vector3,
    palette: CinemaHeroPalette,
    options: {
      operatorId: string;
      weapon: WeaponData;
      strikeCount?: number;
      radius?: number;
      userScale?: number;
      isSerious?: boolean;
      useFists?: boolean;
      style?: CinemaPunchStyle;
    }
  ) {
    const count = Math.max(6, Math.min(14, options.strikeCount ?? 10));
    const radius = options.radius ?? 5.6;
    const useFists = options.useFists ?? isFistStyleAttack(options.operatorId, options.weapon);
    const style: CinemaPunchStyle = options.style ?? 'realistic_3d';

    // Cap active omni strikes to stay performant if player spams
    while (this.omniStrikes.length > 42) {
      const oldest = this.omniStrikes.shift()!;
      this.disposeStrikeObject(oldest.mesh);
    }

    for (let i = 0; i < count; i++) {
      const azimuth = (i / count) * Math.PI * 2 + (Math.random() - 0.5) * 0.28;
      // Mix horizontal flanks, upper diagonals, and overhead dive strikes
      const elevPattern = i % 3 === 0 ? 0.65 : i % 3 === 1 ? 0.22 : -0.08;
      const horizR = Math.cos(elevPattern) * radius;
      const startPos = new THREE.Vector3(
        targetCenter.x + Math.cos(azimuth) * horizR,
        Math.max(0.75, targetCenter.y + 0.8 + Math.sin(elevPattern) * radius * 0.72),
        targetCenter.z + Math.sin(azimuth) * horizR
      );
      const impactPos = new THREE.Vector3(
        targetCenter.x + (Math.random() - 0.5) * 0.65,
        targetCenter.y + 0.85 + (Math.random() - 0.5) * 0.55,
        targetCenter.z + (Math.random() - 0.5) * 0.65
      );
      const travelDir = impactPos.clone().sub(startPos).normalize();
      const delay = i * 0.036;

      // Flash dimensional rift portal ring at the spawn origin (hexagonal spatial shatter in realistic_3d/both)
      const portalGeo = style === 'cinema_mist' ? this.sharedPortalGeo : this.sharedHexPortalGeo;
      const portalMat = new THREE.MeshBasicMaterial({
        color: i % 2 === 0 ? palette.waveColor : palette.secondaryWaveColor,
        side: THREE.DoubleSide,
        transparent: true,
        opacity: 0,
        blending: THREE.AdditiveBlending,
        depthWrite: false,
      });
      const portal = new THREE.Mesh(portalGeo, portalMat);
      portal.position.copy(startPos);
      portal.lookAt(impactPos);
      portal.scale.setScalar((options.isSerious ? 1.65 : 1.2) * (options.userScale ?? 1.15));
      portal.visible = false;
      this.scene.add(portal);
      this.omniPortals.push({
        ring: portal,
        life: 0,
        maxLife: 0.36,
        delay,
      });

      // Build visible 3D punch or volumetric 3D hero energy strike mesh
      let strikeObj: THREE.Object3D;
      if (useFists) {
        strikeObj = buildCinemaFistGroup(palette, {
          userScale: (options.userScale ?? 1.15) * (options.isSerious ? 1.05 : 0.85),
          isSerious: options.isSerious && i % 2 === 0,
          isLeftHand: i % 2 === 1,
          showVapor: style !== 'realistic_3d',
        });
      } else {
        strikeObj = buildRealistic3DConstructBeam({
          primaryColor: i % 2 === 0 ? palette.fistColor : palette.waveColor,
          secondaryColor: palette.secondaryWaveColor,
          length: 2.6,
          radius: 0.16,
          style: options.operatorId === 'green_lantern' ? 'green_lantern' : shouldSpawnLightningTrail(options.operatorId, options.weapon.type) ? 'speed_lightning' : 'energy_lance',
          scale: (options.userScale ?? 1.15) * (options.isSerious ? 1.2 : 0.95),
        });
      }

      strikeObj.position.copy(startPos);
      strikeObj.lookAt(impactPos);
      strikeObj.visible = false;
      this.scene.add(strikeObj);

      this.omniStrikes.push({
        mesh: strikeObj,
        startPos,
        targetPos: impactPos,
        travelDir,
        delay,
        elapsed: 0,
        duration: options.isSerious ? 0.22 : 0.19,
        started: false,
        mistAccum: 0,
        palette,
        scale: options.isSerious ? 1.25 : 0.95,
        style,
      });
    }
  }

  public update(delta: number) {
    for (let i = this.puffs.length - 1; i >= 0; i--) {
      const p = this.puffs[i];
      p.life += delta;
      const t = Math.min(1, p.life / p.maxLife);
      p.mesh.position.addScaledVector(p.vel, delta);
      p.vel.multiplyScalar(Math.exp(-3.5 * delta));
      const s = THREE.MathUtils.lerp(p.baseScale, p.growScale, t);
      p.mesh.scale.setScalar(s);
      (p.mesh.material as THREE.MeshBasicMaterial).opacity = Math.max(0, p.baseOpacity * (1 - t));

      if (p.life >= p.maxLife) {
        this.scene.remove(p.mesh);
        (p.mesh.material as THREE.Material).dispose();
        this.puffs.splice(i, 1);
      }
    }

    for (let i = this.bursts.length - 1; i >= 0; i--) {
      const b = this.bursts[i];
      b.life += delta;
      const t = Math.min(1, b.life / b.maxLife);
      const radiusScale = THREE.MathUtils.lerp(0.35, b.maxRadius, 1 - Math.pow(1 - t, 2));
      b.ring.scale.setScalar(radiusScale);
      b.flash.scale.setScalar(THREE.MathUtils.lerp(0.6, b.maxRadius * 0.72, t));
      (b.ring.material as THREE.MeshBasicMaterial).opacity = Math.max(0, 0.92 * (1 - t));
      (b.flash.material as THREE.MeshBasicMaterial).opacity = Math.max(0, 0.85 * (1 - t * 1.15));

      if (b.life >= b.maxLife) {
        this.disposeBurst(b);
        this.bursts.splice(i, 1);
      }
    }

    for (let i = this.omniPortals.length - 1; i >= 0; i--) {
      const portal = this.omniPortals[i];
      if (portal.delay > 0) {
        portal.delay -= delta;
        continue;
      }
      portal.ring.visible = true;
      portal.life += delta;
      const t = Math.min(1, portal.life / portal.maxLife);
      portal.ring.rotation.z += delta * 14;
      portal.ring.scale.setScalar(0.8 + t * 1.1);
      (portal.ring.material as THREE.MeshBasicMaterial).opacity = Math.max(0, (1 - t) * 0.88);
      if (portal.life >= portal.maxLife) {
        this.scene.remove(portal.ring);
        (portal.ring.material as THREE.Material).dispose();
        this.omniPortals.splice(i, 1);
      }
    }

    for (let i = this.lightningArcs.length - 1; i >= 0; i--) {
      const arc = this.lightningArcs[i];
      arc.life += delta;
      const t = Math.min(1, arc.life / arc.maxLife);
      const flicker = 0.65 + Math.random() * 0.35;
      arc.group.traverse(child => {
        if (child instanceof THREE.Mesh && child.material instanceof THREE.MeshBasicMaterial) {
          child.material.opacity = Math.max(0, arc.baseOpacity * (1 - t) * flicker);
        }
      });
      if (arc.life >= arc.maxLife) {
        this.disposeStrikeObject(arc.group);
        this.lightningArcs.splice(i, 1);
      }
    }

    for (let i = this.shards.length - 1; i >= 0; i--) {
      const sh = this.shards[i];
      sh.life += delta;
      const t = Math.min(1, sh.life / sh.maxLife);
      sh.vel.y -= 18 * delta;
      sh.mesh.position.addScaledVector(sh.vel, delta);
      sh.mesh.rotation.x += sh.rotSpeed.x * delta;
      sh.mesh.rotation.y += sh.rotSpeed.y * delta;
      sh.mesh.rotation.z += sh.rotSpeed.z * delta;
      const s = THREE.MathUtils.lerp(sh.baseScale, sh.baseScale * 0.15, t);
      sh.mesh.scale.set(s * 0.7, s * 1.35, s * 0.5);
      (sh.mesh.material as THREE.MeshStandardMaterial).opacity = Math.max(0, 1 - t);
      if (sh.life >= sh.maxLife) {
        this.scene.remove(sh.mesh);
        (sh.mesh.material as THREE.Material).dispose();
        this.shards.splice(i, 1);
      }
    }

    for (let i = this.omniStrikes.length - 1; i >= 0; i--) {
      const s = this.omniStrikes[i];
      const useMist = s.style === 'cinema_mist' || s.style === 'both';
      const useRealistic = s.style === 'realistic_3d' || s.style === 'both';
      if (s.delay > 0) {
        s.delay -= delta;
        continue;
      }
      if (!s.started) {
        s.started = true;
        s.mesh.visible = true;
        if (useMist) {
          this.spawnWakeMist(
            s.startPos,
            s.travelDir,
            s.palette.mistColor,
            s.palette.smokeColor,
            s.scale * 1.15
          );
        }
        if (useRealistic) {
          this.spawnLightningTrailSegment(
            s.startPos,
            s.travelDir,
            s.palette.waveColor,
            s.palette.secondaryWaveColor,
            s.scale * 0.95,
            true
          );
        }
      }
      s.elapsed += delta;
      const t = Math.min(1, s.elapsed / s.duration);
      s.mesh.position.lerpVectors(s.startPos, s.targetPos, t);
      s.mesh.lookAt(s.targetPos);

      s.mesh.traverse(obj => {
        if (obj.userData?.isWaveRing) {
          obj.rotation.z += delta * 16;
          const pulse = 1 + Math.sin(s.elapsed * 32) * 0.18;
          obj.scale.setScalar(pulse);
        } else if (obj.userData?.isHitWave) {
          obj.rotation.z -= delta * 11;
        }
      });

      s.mistAccum += delta;
      if (s.mistAccum >= 0.032) {
        s.mistAccum = 0;
        if (useMist) {
          this.spawnWakeMist(
            s.mesh.position,
            s.travelDir,
            s.palette.mistColor,
            s.palette.smokeColor,
            s.scale * 0.9
          );
        }
        if (useRealistic) {
          this.spawnLightningTrailSegment(
            s.mesh.position,
            s.travelDir,
            s.palette.secondaryWaveColor,
            '#ffffff',
            s.scale * 0.72,
            false
          );
        }
      }

      if (t >= 1) {
        this.spawnImpactBurst(
          s.targetPos,
          s.palette.waveColor,
          s.palette.mistColor,
          s.scale * 0.95,
          true,
          {
            useMist,
            useShards: useRealistic,
            useLightning: useRealistic,
            secondaryColor: s.palette.secondaryWaveColor,
          }
        );
        this.disposeStrikeObject(s.mesh);
        this.omniStrikes.splice(i, 1);
      }
    }
  }

  private disposeStrikeObject(obj: THREE.Object3D) {
    this.scene.remove(obj);
    obj.traverse(child => {
      if (child instanceof THREE.Mesh || child instanceof THREE.Line) {
        child.geometry?.dispose();
        if (Array.isArray(child.material)) child.material.forEach(m => m.dispose());
        else child.material?.dispose();
      }
    });
  }

  private disposeBurst(b: ImpactBurst) {
    this.scene.remove(b.group);
    (b.ring.material as THREE.Material).dispose();
    (b.flash.material as THREE.Material).dispose();
  }

  public dispose() {
    for (const p of this.puffs) {
      this.scene.remove(p.mesh);
      (p.mesh.material as THREE.Material).dispose();
    }
    this.puffs = [];

    for (const b of this.bursts) {
      this.disposeBurst(b);
    }
    this.bursts = [];

    for (const portal of this.omniPortals) {
      this.scene.remove(portal.ring);
      (portal.ring.material as THREE.Material).dispose();
    }
    this.omniPortals = [];

    for (const arc of this.lightningArcs) {
      this.disposeStrikeObject(arc.group);
    }
    this.lightningArcs = [];

    for (const sh of this.shards) {
      this.scene.remove(sh.mesh);
      (sh.mesh.material as THREE.Material).dispose();
    }
    this.shards = [];

    for (const s of this.omniStrikes) {
      this.disposeStrikeObject(s.mesh);
    }
    this.omniStrikes = [];

    this.sharedSphereGeo.dispose();
    this.sharedRingGeo.dispose();
    this.sharedFlashGeo.dispose();
    this.sharedPortalGeo.dispose();
    this.sharedHexPortalGeo.dispose();
    this.sharedShardGeo.dispose();
  }
}
