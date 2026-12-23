import * as THREE from 'three';
import { MusicBeatSnapshot } from '../audio/soundEngine';
import { getWeaponsForOperator, OPERATORS } from '../data/gameData';
import { OperatorData, WeaponData } from '../types/game';
import {
  createEnergyBeamMaterial,
  createFresnelCageMaterial,
  createInkImpactMaterial,
  createLightningPlasmaMaterial,
  createShockwaveRingMaterial,
  createSolarPlasmaMaterial,
  createVolumetricSlashMaterial,
} from './realisticVfxShaders';
import { createOperatorMesh } from './threeModels';

type HeroId = 'thor' | 'saitama' | 'lantern' | 'goku' | 'ironman' | 'gojo' | 'zenitsu' | 'jinwoo';

interface HeroCastSpec {
  id: HeroId;
  operatorId: string;
  skinId: string;
  color: string;
  edgeColor: string;
  baseScale: number;
}

const HERO_CAST: HeroCastSpec[] = [
  {
    id: 'thor',
    operatorId: 'thor_odinson',
    skinId: 'skin_thor_odinson',
    color: '#38bdf8',
    edgeColor: '#bae6fd',
    baseScale: 0.92,
  },
  {
    id: 'ironman',
    operatorId: 'iron_man',
    skinId: 'skin_ironman_mk85',
    color: '#facc15',
    edgeColor: '#ef4444',
    baseScale: 0.92,
  },
  {
    id: 'lantern',
    operatorId: 'green_lantern',
    skinId: 'skin_lantern_emerald',
    color: '#22c55e',
    edgeColor: '#86efac',
    baseScale: 0.92,
  },
  {
    id: 'zenitsu',
    operatorId: 'zenitsu_agatsuma',
    skinId: 'skin_zenitsu_godspeed',
    color: '#fde047',
    edgeColor: '#f59e0b',
    baseScale: 0.92,
  },
  {
    id: 'jinwoo',
    operatorId: 'sung_jinwoo',
    skinId: 'skin_jinwoo_monarch',
    color: '#9333ea',
    edgeColor: '#e879f9',
    baseScale: 0.92,
  },
  {
    id: 'saitama',
    operatorId: 'saitama',
    skinId: 'skin_saitama_serious',
    color: '#ef4444',
    edgeColor: '#facc15',
    baseScale: 0.96,
  },
  {
    id: 'goku',
    operatorId: 'son_goku',
    skinId: 'skin_goku_ssb',
    color: '#0ea5e9',
    edgeColor: '#e0f2fe',
    baseScale: 0.92,
  },
  {
    id: 'gojo',
    operatorId: 'satoru_gojo',
    skinId: 'skin_gojo_shinjuku',
    color: '#a855f7',
    edgeColor: '#f43f5e',
    baseScale: 0.92,
  },
];

// 5-Act Cinematic Showcase — starts IMMEDIATELY on the 8-hero convergence
// so Thor, Saitama, Green Lantern, Goku, Iron Man, Gojo, Zenitsu & Sung Jin-Woo are all visible on load.
const ACT_DURATIONS = [9.0, 6.0, 6.0, 6.0, 6.0] as const;
const TOTAL_LOOP_DURATION =
  ACT_DURATIONS[0] + ACT_DURATIONS[1] + ACT_DURATIONS[2] + ACT_DURATIONS[3] + ACT_DURATIONS[4];

interface BeamHandle {
  group: THREE.Group;
  coreMesh: THREE.Mesh;
  coreMat: THREE.ShaderMaterial;
  outerMesh: THREE.Mesh;
  outerMat: THREE.MeshBasicMaterial;
}

interface ShockRingSlot {
  mesh: THREE.Mesh;
  mat: THREE.ShaderMaterial;
  active: boolean;
  age: number;
  maxAge: number;
  startScale: number;
  endScale: number;
}

interface DebrisChunk {
  x: number;
  y: number;
  z: number;
  vx: number;
  vy: number;
  vz: number;
  rx: number;
  ry: number;
  scale: number;
}

interface MissileStreak {
  mesh: THREE.Mesh;
  mat: THREE.MeshBasicMaterial;
  phase: number;
  speed: number;
  arcHeight: number;
  spreadY: number;
  spreadZ: number;
}

function createSoftSparkTexture(size = 64): THREE.CanvasTexture {
  const canvas = document.createElement('canvas');
  canvas.width = size;
  canvas.height = size;
  const ctx = canvas.getContext('2d')!;
  const half = size / 2;
  const g = ctx.createRadialGradient(half, half, 0, half, half, half);
  g.addColorStop(0.0, 'rgba(255,255,255,1.0)');
  g.addColorStop(0.32, 'rgba(255,255,255,0.72)');
  g.addColorStop(1.0, 'rgba(255,255,255,0.0)');
  ctx.fillStyle = g;
  ctx.fillRect(0, 0, size, size);
  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  return tex;
}

// Module-scope scratch math objects (zero-GC animation loop)
const _upAxis = new THREE.Vector3(0, 1, 0);
const _vA = new THREE.Vector3();
const _vB = new THREE.Vector3();
const _vDir = new THREE.Vector3();
const _dummyObj = new THREE.Object3D();
const _tempColor = new THREE.Color();

export class LobbyUltimateBackdrop {
  public readonly group: THREE.Group;

  // Dynamic lights syncing the wet terrace & center foreground hero rim
  private backLight: THREE.PointLight;
  private leftFillLight: THREE.PointLight;
  private rightFillLight: THREE.PointLight;
  private clashLight: THREE.PointLight;

  // Cast of 6 hero rigs + glowing aura shells
  private actors = new Map<HeroId, THREE.Group>();
  private auras = new Map<HeroId, THREE.Mesh>();
  private auraMats = new Map<HeroId, THREE.MeshBasicMaterial>();
  private ownedResources: Array<{ dispose: () => void }> = [];

  // Shared geometry pool for beams & lightning
  private beamCoreGeo: THREE.CylinderGeometry;
  private beamOuterGeo: THREE.CylinderGeometry;

  // 6 Ultimate beams (used simultaneously in Act 1, and paired in Acts 2–4)
  private heroBeams = new Map<HeroId, BeamHandle>();

  // Central supernova clash sphere & outer energy corona
  private clashOrb: THREE.Mesh;
  private clashOrbMat: THREE.ShaderMaterial;
  private clashCorona: THREE.Mesh;
  private clashCoronaMat: THREE.ShaderMaterial;

  // Thor: Bifrost Awakening rainbow sky pillar + crackling plasma lightning ribbons
  private bifrostPillar: THREE.Mesh;
  private bifrostPillarMat: THREE.ShaderMaterial;
  private bifrostRings: THREE.Mesh[] = [];
  private bifrostRingMats: THREE.MeshBasicMaterial[] = [];
  private lightningRibbons: THREE.Mesh[] = [];
  private lightningRibbonMats: THREE.ShaderMaterial[] = [];

  // Iron Man: Arc-reactor glow sphere + thruster flames + curving micro-missile streaks
  private ironManUnibeamCore: THREE.Mesh;
  private ironManUnibeamCoreMat: THREE.MeshBasicMaterial;
  private missileStreaks: MissileStreak[] = [];
  private missileGeo: THREE.CylinderGeometry;
  private thrusterFlames: THREE.Mesh[] = [];
  private thrusterFlameMat: THREE.MeshBasicMaterial;

  // Green Lantern: Hex-lattice willpower shield cage + colossal emerald Warhammer construct
  private lanternShield: THREE.Mesh;
  private lanternShieldMat: THREE.ShaderMaterial;
  private lanternHammerGroup: THREE.Group;
  private lanternHammerMat: THREE.MeshStandardMaterial;
  private lanternHammerEdgeMat: THREE.MeshBasicMaterial;

  // Saitama: Serious Punch pressure shock-cone + volumetric wind-slice rings
  private saitamaConeGroup: THREE.Group;
  private saitamaConeMat: THREE.ShaderMaterial;
  private saitamaOuterConeMat: THREE.MeshBasicMaterial;

  // Goku: Kamehameha charging sphere + electric ki rings
  private gokuChargeOrb: THREE.Mesh;
  private gokuChargeOrbMat: THREE.ShaderMaterial;
  private gokuAuraRing: THREE.Mesh;
  private gokuAuraRingMat: THREE.MeshBasicMaterial;

  // Gojo: 200% Hollow Purple sphere + orbiting Lapse: Blue & Reversal: Red orbs + halo
  private gojoPurpleOrb: THREE.Mesh;
  private gojoPurpleOrbMat: THREE.ShaderMaterial;
  private gojoBlueOrb: THREE.Mesh;
  private gojoRedOrb: THREE.Mesh;
  private gojoHalo: THREE.Mesh;
  private gojoHaloMat: THREE.MeshBasicMaterial;

  // Zenitsu: Flaming Thunder God lightning dragon coil & slash ring
  private zenitsuDragonGroup: THREE.Group;
  private zenitsuDragonMat: THREE.ShaderMaterial;
  private zenitsuDragonCoreMat: THREE.MeshBasicMaterial;
  private zenitsuSlashRing: THREE.Mesh;
  private zenitsuSlashRingMat: THREE.ShaderMaterial;

  // Sung Jin-Woo: Shadow Monarch domain pillar + portal ring + sovereign halo
  private jinwooPillar: THREE.Mesh;
  private jinwooPillarMat: THREE.ShaderMaterial;
  private jinwooPortalRing: THREE.Mesh;
  private jinwooPortalMat: THREE.ShaderMaterial;
  private jinwooHalo: THREE.Mesh;
  private jinwooHaloMat: THREE.MeshBasicMaterial;

  // Sakuga B&W impact flash & volumetric slash arcs
  private impactFlashMesh: THREE.Mesh;
  private impactFlashMat: THREE.ShaderMaterial;
  private slashArcs: THREE.Mesh[] = [];
  private slashMats: THREE.ShaderMaterial[] = [];

  // Pooled shockwave rings
  private shockRingPool: ShockRingSlot[] = [];

  // Background embers + tumbling concrete debris
  private energySparks: THREE.Points;
  private energySparkVel: Float32Array;
  private debrisInst: THREE.InstancedMesh;
  private debrisChunks: DebrisChunk[] = [];

  // Timing & state
  private elapsed: number = 0;
  private lastEventKey: string = '';
  private activeLightHex: string = '#38bdf8';
  private impactIntensity: number = 0;

  constructor(fallbackWeapon: WeaponData, allowShadows = false) {
    this.group = new THREE.Group();
    this.group.name = 'LobbyEightHeroUltimateShowcase';

    const track = <T extends { dispose: () => void }>(res: T): T => {
      this.ownedResources.push(res);
      return res;
    };

    // --- 1. Dramatic Terrace & Clash Lighting ---
    this.backLight = new THREE.PointLight('#38bdf8', 5.2, 22, 1.35);
    this.backLight.position.set(0, 4.4, -7.2);
    this.group.add(this.backLight);

    this.leftFillLight = new THREE.PointLight('#22c55e', 4.4, 18, 1.4);
    this.leftFillLight.position.set(-3.4, 2.2, -4.4);
    this.group.add(this.leftFillLight);

    this.rightFillLight = new THREE.PointLight('#a855f7', 4.4, 18, 1.4);
    this.rightFillLight.position.set(3.4, 2.2, -4.4);
    this.group.add(this.rightFillLight);

    this.clashLight = new THREE.PointLight('#ffffff', 4.0, 24, 1.25);
    this.clashLight.position.set(0, 2.2, -4.7);
    this.group.add(this.clashLight);

    // --- 2. Build the 8 Requested Hero Models ---
    const auraGeo = track(new THREE.SphereGeometry(0.95, 16, 14));
    for (const spec of HERO_CAST) {
      const op: OperatorData | undefined = OPERATORS.find(o => o.id === spec.operatorId);
      const skin =
        op?.skins.find(s => s.id === spec.skinId) ||
        op?.skins[0] ||
        OPERATORS[0].skins[0];
      const heroWeapons = op ? getWeaponsForOperator(op) : [];
      const weapon = heroWeapons[0] || fallbackWeapon;

      const actor = createOperatorMesh(skin, weapon);
      actor.scale.setScalar(spec.baseScale);
      if (allowShadows) {
        actor.traverse(obj => {
          if ((obj as THREE.Mesh).isMesh) {
            obj.castShadow = true;
            obj.receiveShadow = false;
          }
        });
      }
      // Subtle rim glow envelope around each fighter so silhouettes read crisply at distance
      const auraMat = track(
        new THREE.MeshBasicMaterial({
          color: spec.color,
          transparent: true,
          opacity: 0.22,
          blending: THREE.AdditiveBlending,
          depthWrite: false,
          side: THREE.BackSide,
        })
      );
      const aura = new THREE.Mesh(auraGeo, auraMat);
      aura.position.set(0, 1.05, 0);
      aura.scale.set(0.86, 1.28, 0.86);
      actor.add(aura);

      actor.visible = false;
      this.group.add(actor);
      this.actors.set(spec.id, actor);
      this.auras.set(spec.id, aura);
      this.auraMats.set(spec.id, auraMat);
    }

    // --- 3. Build 6 Volumetric Ultimate Beam Handles ---
    this.beamCoreGeo = track(new THREE.CylinderGeometry(0.11, 0.16, 1, 14, 1, true));
    this.beamOuterGeo = track(new THREE.CylinderGeometry(0.24, 0.34, 1, 14, 1, true));

    for (const spec of HERO_CAST) {
      const bGroup = new THREE.Group();
      const coreMat = track(createEnergyBeamMaterial('#ffffff', spec.color));
      const coreMesh = new THREE.Mesh(this.beamCoreGeo, coreMat);
      const outerMat = track(
        new THREE.MeshBasicMaterial({
          color: spec.edgeColor,
          transparent: true,
          opacity: 0,
          blending: THREE.AdditiveBlending,
          depthWrite: false,
          side: THREE.DoubleSide,
        })
      );
      const outerMesh = new THREE.Mesh(this.beamOuterGeo, outerMat);
      bGroup.add(outerMesh, coreMesh);
      bGroup.visible = false;
      this.group.add(bGroup);
      this.heroBeams.set(spec.id, { group: bGroup, coreMesh, coreMat, outerMesh, outerMat });
    }

    // --- 4. Central Supernova Clash Core & Outer Corona ---
    const orbGeo = track(new THREE.SphereGeometry(0.72, 24, 20));
    this.clashOrbMat = track(createSolarPlasmaMaterial('#ffffff', '#38bdf8', '#a855f7'));
    this.clashOrb = new THREE.Mesh(orbGeo, this.clashOrbMat);
    this.clashOrb.visible = false;
    this.group.add(this.clashOrb);

    const coronaGeo = track(new THREE.SphereGeometry(1.18, 22, 18));
    this.clashCoronaMat = track(createFresnelCageMaterial('#38bdf8', '#ffffff'));
    this.clashCorona = new THREE.Mesh(coronaGeo, this.clashCoronaMat);
    this.clashCorona.visible = false;
    this.group.add(this.clashCorona);

    // --- 5. Thor: Bifrost Awakening Sky Pillar + Rainbow Rings + Jagged Lightning Ribbons ---
    const pillarGeo = track(new THREE.CylinderGeometry(0.55, 0.85, 13.5, 22, 1, true));
    this.bifrostPillarMat = track(createEnergyBeamMaterial('#ffffff', '#38bdf8'));
    this.bifrostPillar = new THREE.Mesh(pillarGeo, this.bifrostPillarMat);
    this.bifrostPillar.visible = false;
    this.group.add(this.bifrostPillar);

    const bifrostColors = ['#38bdf8', '#a855f7', '#facc15', '#22c55e'];
    const bifrostRingGeo = track(new THREE.TorusGeometry(0.78, 0.045, 8, 32));
    for (let i = 0; i < bifrostColors.length; i++) {
      const rMat = track(
        new THREE.MeshBasicMaterial({
          color: bifrostColors[i],
          transparent: true,
          opacity: 0,
          blending: THREE.AdditiveBlending,
          depthWrite: false,
        })
      );
      const rMesh = new THREE.Mesh(bifrostRingGeo, rMat);
      rMesh.rotation.x = Math.PI * 0.5;
      rMesh.visible = false;
      this.group.add(rMesh);
      this.bifrostRings.push(rMesh);
      this.bifrostRingMats.push(rMat);
    }

    const boltGeo = track(new THREE.CylinderGeometry(0.032, 0.055, 1, 6, 4, true));
    for (let i = 0; i < 8; i++) {
      const lMat = track(createLightningPlasmaMaterial('#ffffff', '#7dd3fc', '#2563eb'));
      const bolt = new THREE.Mesh(boltGeo, lMat);
      bolt.visible = false;
      this.group.add(bolt);
      this.lightningRibbons.push(bolt);
      this.lightningRibbonMats.push(lMat);
    }

    // --- 6. Iron Man: Arc Reactor Unibeam Flare + Thruster Cones + Micro-Missiles ---
    const smallOrbGeo = track(new THREE.SphereGeometry(0.28, 16, 14));
    this.ironManUnibeamCoreMat = track(
      new THREE.MeshBasicMaterial({
        color: '#fef08a',
        transparent: true,
        opacity: 0,
        blending: THREE.AdditiveBlending,
        depthWrite: false,
      })
    );
    this.ironManUnibeamCore = new THREE.Mesh(smallOrbGeo, this.ironManUnibeamCoreMat);
    this.ironManUnibeamCore.visible = false;
    this.group.add(this.ironManUnibeamCore);

    const thrusterGeo = track(new THREE.ConeGeometry(0.11, 0.65, 10, 1, true));
    this.thrusterFlameMat = track(
      new THREE.MeshBasicMaterial({
        color: '#7dd3fc',
        transparent: true,
        opacity: 0.78,
        blending: THREE.AdditiveBlending,
        depthWrite: false,
        side: THREE.DoubleSide,
      })
    );
    for (let i = 0; i < 2; i++) {
      const flame = new THREE.Mesh(thrusterGeo, this.thrusterFlameMat);
      flame.rotation.x = Math.PI;
      flame.visible = false;
      this.group.add(flame);
      this.thrusterFlames.push(flame);
    }

    this.missileGeo = track(new THREE.CylinderGeometry(0.025, 0.06, 0.85, 6, 1, true));
    this.missileGeo.rotateX(Math.PI * 0.5);
    for (let i = 0; i < 7; i++) {
      const mMat = track(
        new THREE.MeshBasicMaterial({
          color: i % 2 === 0 ? '#fde047' : '#f97316',
          transparent: true,
          opacity: 0,
          blending: THREE.AdditiveBlending,
          depthWrite: false,
        })
      );
      const mMesh = new THREE.Mesh(this.missileGeo, mMat);
      mMesh.visible = false;
      this.group.add(mMesh);
      this.missileStreaks.push({
        mesh: mMesh,
        mat: mMat,
        phase: i / 7,
        speed: 1.45 + (i % 3) * 0.25,
        arcHeight: 0.75 + (i % 4) * 0.32,
        spreadY: ((i % 3) - 1) * 0.35,
        spreadZ: ((i % 2) - 0.5) * 0.5,
      });
    }

    // --- 7. Green Lantern: Hex Willpower Shield Sphere + Giant Emerald Warhammer Construct ---
    const shieldGeo = track(new THREE.SphereGeometry(1.15, 24, 18));
    this.lanternShieldMat = track(createFresnelCageMaterial('#16a34a', '#bbf7d0'));
    this.lanternShield = new THREE.Mesh(shieldGeo, this.lanternShieldMat);
    this.lanternShield.visible = false;
    this.group.add(this.lanternShield);

    this.lanternHammerGroup = new THREE.Group();
    this.lanternHammerMat = track(
      new THREE.MeshStandardMaterial({
        color: '#22c55e',
        emissive: '#16a34a',
        emissiveIntensity: 1.75,
        transparent: true,
        opacity: 0.78,
        roughness: 0.2,
        metalness: 0.4,
      })
    );
    this.lanternHammerEdgeMat = track(
      new THREE.MeshBasicMaterial({
        color: '#bbf7d0',
        wireframe: true,
        transparent: true,
        opacity: 0.52,
        blending: THREE.AdditiveBlending,
        depthWrite: false,
      })
    );
    const hHeadGeo = track(new THREE.BoxGeometry(0.92, 0.52, 0.52));
    const hHead = new THREE.Mesh(hHeadGeo, this.lanternHammerMat);
    hHead.position.set(0, 1.35, 0);
    const hWire = new THREE.Mesh(hHeadGeo, this.lanternHammerEdgeMat);
    hWire.position.set(0, 1.35, 0);
    hWire.scale.setScalar(1.03);
    const hShaftGeo = track(new THREE.CylinderGeometry(0.065, 0.085, 1.65, 10));
    const hShaft = new THREE.Mesh(hShaftGeo, this.lanternHammerMat);
    hShaft.position.set(0, 0.55, 0);
    this.lanternHammerGroup.add(hHead, hWire, hShaft);
    this.lanternHammerGroup.visible = false;
    this.group.add(this.lanternHammerGroup);

    // --- 8. Saitama: Serious Punch Shockwave Cone ---
    this.saitamaConeGroup = new THREE.Group();
    const coneGeo = track(new THREE.ConeGeometry(1.15, 2.85, 24, 1, true));
    coneGeo.rotateZ(Math.PI * 0.5);
    this.saitamaConeMat = track(createShockwaveRingMaterial('#ffffff', '#ef4444'));
    const coneInner = new THREE.Mesh(coneGeo, this.saitamaConeMat);
    this.saitamaOuterConeMat = track(
      new THREE.MeshBasicMaterial({
        color: '#facc15',
        transparent: true,
        opacity: 0.35,
        blending: THREE.AdditiveBlending,
        depthWrite: false,
        side: THREE.DoubleSide,
      })
    );
    const coneOuter = new THREE.Mesh(coneGeo, this.saitamaOuterConeMat);
    coneOuter.scale.set(1.06, 1.18, 1.18);
    this.saitamaConeGroup.add(coneOuter, coneInner);
    this.saitamaConeGroup.visible = false;
    this.group.add(this.saitamaConeGroup);

    // --- 9. Goku: Kamehameha Charge Sphere + Ki Aura Ring ---
    const chargeGeo = track(new THREE.SphereGeometry(0.42, 18, 16));
    this.gokuChargeOrbMat = track(createSolarPlasmaMaterial('#ffffff', '#38bdf8', '#0284c7'));
    this.gokuChargeOrb = new THREE.Mesh(chargeGeo, this.gokuChargeOrbMat);
    this.gokuChargeOrb.visible = false;
    this.group.add(this.gokuChargeOrb);

    const gokuRingGeo = track(new THREE.TorusGeometry(0.75, 0.04, 8, 36));
    this.gokuAuraRingMat = track(
      new THREE.MeshBasicMaterial({
        color: '#38bdf8',
        transparent: true,
        opacity: 0,
        blending: THREE.AdditiveBlending,
        depthWrite: false,
      })
    );
    this.gokuAuraRing = new THREE.Mesh(gokuRingGeo, this.gokuAuraRingMat);
    this.gokuAuraRing.visible = false;
    this.group.add(this.gokuAuraRing);

    // --- 10. Gojo: 200% Hollow Purple Orb + Lapse Blue & Reversal Red + Halo ---
    const purpleGeo = track(new THREE.SphereGeometry(0.68, 22, 18));
    this.gojoPurpleOrbMat = track(createSolarPlasmaMaterial('#ffffff', '#c084fc', '#581c87'));
    this.gojoPurpleOrb = new THREE.Mesh(purpleGeo, this.gojoPurpleOrbMat);
    this.gojoPurpleOrb.visible = false;
    this.group.add(this.gojoPurpleOrb);

    const gojoSubGeo = track(new THREE.SphereGeometry(0.24, 16, 14));
    const blueMat = track(
      new THREE.MeshBasicMaterial({
        color: '#38bdf8',
        transparent: true,
        opacity: 0.95,
        blending: THREE.AdditiveBlending,
        depthWrite: false,
      })
    );
    const redMat = track(
      new THREE.MeshBasicMaterial({
        color: '#f43f5e',
        transparent: true,
        opacity: 0.95,
        blending: THREE.AdditiveBlending,
        depthWrite: false,
      })
    );
    this.gojoBlueOrb = new THREE.Mesh(gojoSubGeo, blueMat);
    this.gojoRedOrb = new THREE.Mesh(gojoSubGeo, redMat);
    this.gojoBlueOrb.visible = false;
    this.gojoRedOrb.visible = false;
    this.group.add(this.gojoBlueOrb, this.gojoRedOrb);

    const haloGeo = track(new THREE.TorusGeometry(0.64, 0.036, 8, 40));
    this.gojoHaloMat = track(
      new THREE.MeshBasicMaterial({
        color: '#c084fc',
        transparent: true,
        opacity: 0,
        blending: THREE.AdditiveBlending,
        depthWrite: false,
      })
    );
    this.gojoHalo = new THREE.Mesh(haloGeo, this.gojoHaloMat);
    this.gojoHalo.visible = false;
    this.group.add(this.gojoHalo);

    // --- 10b. Zenitsu: Flaming Thunder God Coiled Lightning Dragon ---
    this.zenitsuDragonGroup = new THREE.Group();
    const dragonPts: THREE.Vector3[] = [];
    for (let i = 0; i <= 18; i++) {
      const f = i / 18;
      dragonPts.push(
        new THREE.Vector3(
          (f - 0.5) * 3.1,
          Math.sin(f * Math.PI * 3.0) * 0.42,
          Math.cos(f * Math.PI * 2.5) * 0.34
        )
      );
    }
    const dragonCurve = new THREE.CatmullRomCurve3(dragonPts);
    const dragonBodyGeo = track(new THREE.TubeGeometry(dragonCurve, 32, 0.14, 7, false));
    this.zenitsuDragonMat = track(createLightningPlasmaMaterial('#ffffff', '#fde047', '#f59e0b'));
    const dragonBody = new THREE.Mesh(dragonBodyGeo, this.zenitsuDragonMat);
    this.zenitsuDragonCoreMat = track(
      new THREE.MeshBasicMaterial({
        color: '#fef9c3',
        transparent: true,
        opacity: 0.78,
        blending: THREE.AdditiveBlending,
        depthWrite: false,
      })
    );
    const dragonHeadGeo = track(new THREE.ConeGeometry(0.28, 0.72, 6));
    dragonHeadGeo.rotateZ(-Math.PI * 0.5);
    const dragonHead = new THREE.Mesh(dragonHeadGeo, this.zenitsuDragonCoreMat);
    dragonHead.position.copy(dragonPts[dragonPts.length - 1]);
    this.zenitsuDragonGroup.add(dragonBody, dragonHead);
    this.zenitsuDragonGroup.visible = false;
    this.group.add(this.zenitsuDragonGroup);

    const zRingGeo = track(new THREE.TorusGeometry(1.15, 0.12, 6, 28, Math.PI * 1.15));
    this.zenitsuSlashRingMat = track(createVolumetricSlashMaterial('#ffffff', '#facc15'));
    this.zenitsuSlashRing = new THREE.Mesh(zRingGeo, this.zenitsuSlashRingMat);
    this.zenitsuSlashRing.visible = false;
    this.group.add(this.zenitsuSlashRing);

    // --- 10c. Sung Jin-Woo: Shadow Monarch Pillar + Portal Ring + Sovereign Halo ---
    const jPillarGeo = track(new THREE.CylinderGeometry(0.48, 0.92, 11.5, 20, 1, true));
    this.jinwooPillarMat = track(createEnergyBeamMaterial('#e879f9', '#6b21a8'));
    this.jinwooPillar = new THREE.Mesh(jPillarGeo, this.jinwooPillarMat);
    this.jinwooPillar.visible = false;
    this.group.add(this.jinwooPillar);

    const jPortalGeo = track(new THREE.TorusGeometry(1.25, 0.11, 8, 36));
    this.jinwooPortalMat = track(createShockwaveRingMaterial('#e879f9', '#4c1d95'));
    this.jinwooPortalRing = new THREE.Mesh(jPortalGeo, this.jinwooPortalMat);
    this.jinwooPortalRing.rotation.x = Math.PI * 0.5;
    this.jinwooPortalRing.visible = false;
    this.group.add(this.jinwooPortalRing);

    const jHaloGeo = track(new THREE.TorusGeometry(0.72, 0.04, 8, 36));
    this.jinwooHaloMat = track(
      new THREE.MeshBasicMaterial({
        color: '#a855f7',
        transparent: true,
        opacity: 0,
        blending: THREE.AdditiveBlending,
        depthWrite: false,
      })
    );
    this.jinwooHalo = new THREE.Mesh(jHaloGeo, this.jinwooHaloMat);
    this.jinwooHalo.visible = false;
    this.group.add(this.jinwooHalo);

    // --- 11. Sakuga B&W Impact Frame & Volumetric Slash Arcs ---
    const flashGeo = track(new THREE.PlaneGeometry(16, 9));
    this.impactFlashMat = track(createInkImpactMaterial());
    this.impactFlashMesh = new THREE.Mesh(flashGeo, this.impactFlashMat);
    this.impactFlashMesh.position.set(0, 2.0, -5.6);
    this.impactFlashMesh.renderOrder = 20;
    this.impactFlashMesh.visible = false;
    this.group.add(this.impactFlashMesh);

    const slashGeo = track(new THREE.TorusGeometry(1.65, 0.14, 6, 26, Math.PI * 0.9));
    for (let i = 0; i < 4; i++) {
      const sMat = track(createVolumetricSlashMaterial('#ffffff', i % 2 === 0 ? '#38bdf8' : '#facc15'));
      const slash = new THREE.Mesh(slashGeo, sMat);
      slash.visible = false;
      this.group.add(slash);
      this.slashArcs.push(slash);
      this.slashMats.push(sMat);
    }

    // --- 12. Shockwave Ring Pool ---
    const ringGeo = track(new THREE.TorusGeometry(1.0, 0.085, 8, 40));
    for (let i = 0; i < 10; i++) {
      const mat = track(createShockwaveRingMaterial('#ffffff', '#38bdf8'));
      const mesh = new THREE.Mesh(ringGeo, mat);
      mesh.visible = false;
      this.group.add(mesh);
      this.shockRingPool.push({
        mesh,
        mat,
        active: false,
        age: 0,
        maxAge: 0.7,
        startScale: 0.4,
        endScale: 5.0,
      });
    }

    // --- 13. Rising Background Energy Sparks ---
    const sparkCount = 120;
    const sparkPos = new Float32Array(sparkCount * 3);
    this.energySparkVel = new Float32Array(sparkCount * 3);
    for (let i = 0; i < sparkCount; i++) {
      sparkPos[i * 3] = (Math.random() - 0.5) * 12;
      sparkPos[i * 3 + 1] = Math.random() * 5.2;
      sparkPos[i * 3 + 2] = -3.8 - Math.random() * 3.8;
      this.energySparkVel[i * 3] = (Math.random() - 0.5) * 0.65;
      this.energySparkVel[i * 3 + 1] = 0.55 + Math.random() * 1.45;
      this.energySparkVel[i * 3 + 2] = (Math.random() - 0.5) * 0.3;
    }
    const sparkGeo = track(new THREE.BufferGeometry());
    sparkGeo.setAttribute('position', new THREE.BufferAttribute(sparkPos, 3));
    const sparkTex = track(createSoftSparkTexture(64));
    const sparkMat = track(
      new THREE.PointsMaterial({
        map: sparkTex,
        color: '#e0f2fe',
        size: 0.14,
        transparent: true,
        opacity: 0.8,
        blending: THREE.AdditiveBlending,
        depthWrite: false,
      })
    );
    this.energySparks = new THREE.Points(sparkGeo, sparkMat);
    this.group.add(this.energySparks);

    // --- 14. Instanced Battleground Debris ---
    const debrisCount = 30;
    const debrisGeo = track(new THREE.DodecahedronGeometry(0.14, 0));
    const debrisMat = track(
      new THREE.MeshStandardMaterial({
        color: '#3f4754',
        roughness: 0.88,
        metalness: 0.12,
      })
    );
    this.debrisInst = new THREE.InstancedMesh(debrisGeo, debrisMat, debrisCount);
    for (let i = 0; i < debrisCount; i++) {
      this.debrisChunks.push({
        x: 0,
        y: -0.5,
        z: -5.2,
        vx: 0,
        vy: 0,
        vz: 0,
        rx: 0,
        ry: 0,
        scale: 0.6 + (i % 5) * 0.28,
      });
      _dummyObj.position.set(0, -2, -5.2);
      _dummyObj.scale.setScalar(0.01);
      _dummyObj.updateMatrix();
      this.debrisInst.setMatrixAt(i, _dummyObj.matrix);
    }
    this.debrisInst.instanceMatrix.needsUpdate = true;
    this.group.add(this.debrisInst);
  }

  public getActiveLightColorHex(): string {
    return this.activeLightHex;
  }

  public getImpactIntensity(): number {
    return this.impactIntensity;
  }

  private fireEvent(key: string, fn: () => void) {
    if (this.lastEventKey === key) return;
    this.lastEventKey = key;
    fn();
  }

  private spawnShockRing(
    x: number,
    y: number,
    z: number,
    coreHex: string,
    edgeHex: string,
    startScale: number,
    endScale: number,
    maxAge: number,
    verticalFaceCamera: boolean
  ) {
    for (let i = 0; i < this.shockRingPool.length; i++) {
      const slot = this.shockRingPool[i];
      if (!slot.active) {
        slot.active = true;
        slot.age = 0;
        slot.maxAge = maxAge;
        slot.startScale = startScale;
        slot.endScale = endScale;
        slot.mesh.position.set(x, y, z);
        slot.mesh.rotation.set(verticalFaceCamera ? 0 : Math.PI * 0.5, 0, Math.random() * Math.PI);
        slot.mesh.scale.setScalar(startScale);
        slot.mesh.visible = true;
        slot.mat.uniforms.uCore.value.set(coreHex);
        slot.mat.uniforms.uEdge.value.set(edgeHex);
        slot.mat.uniforms.uOpacity.value = 0.96;
        return;
      }
    }
  }

  private triggerDebrisBurst(x: number, y: number, z: number, power = 1.0) {
    for (let i = 0; i < this.debrisChunks.length; i++) {
      const c = this.debrisChunks[i];
      const ang = (i / this.debrisChunks.length) * Math.PI * 2 + Math.random() * 0.45;
      const spd = (2.4 + Math.random() * 4.2) * power;
      c.x = x + Math.cos(ang) * 0.3;
      c.y = y + Math.random() * 0.25;
      c.z = z + Math.sin(ang) * 0.25;
      c.vx = Math.cos(ang) * spd;
      c.vy = (4.2 + Math.random() * 5.2) * power;
      c.vz = Math.sin(ang) * spd * 0.45;
    }
  }

  private setLimbPose(
    actor: THREE.Group,
    leftLegX: number,
    rightLegX: number,
    leftArmX: number,
    rightArmX: number,
    leftArmZ = 0.12,
    rightArmZ = -0.12
  ) {
    const lLeg = actor.userData?.leftLegGroup as THREE.Group | undefined;
    const rLeg = actor.userData?.rightLegGroup as THREE.Group | undefined;
    const lArm = actor.userData?.leftArmGroup as THREE.Group | undefined;
    const rArm = actor.userData?.rightArmGroup as THREE.Group | undefined;
    if (lLeg) lLeg.rotation.x = leftLegX;
    if (rLeg) rLeg.rotation.x = rightLegX;
    if (lArm) {
      lArm.rotation.x = leftArmX;
      lArm.rotation.z = leftArmZ;
    }
    if (rArm) {
      rArm.rotation.x = rightArmX;
      rArm.rotation.z = rightArmZ;
    }
  }

  private flutterCape(actor: THREE.Group, time: number, intensity: number) {
    const cape = actor.userData?.capeMesh as THREE.Mesh | undefined;
    const basePos = actor.userData?.capeBasePos as Float32Array | undefined;
    if (!cape || !basePos) return;
    const posAttr = cape.geometry.attributes.position as THREE.BufferAttribute;
    for (let i = 0; i < posAttr.count; i++) {
      const bx = basePos[i * 3];
      const by = basePos[i * 3 + 1];
      const bz = basePos[i * 3 + 2];
      const pin = THREE.MathUtils.clamp((0.55 - by) / 1.12, 0, 1);
      const wave = Math.sin(time * 9.5 + by * 4.5 + bx * 3.0) * 0.095 * intensity * pin;
      const lift = Math.abs(Math.cos(time * 6.0 + bx * 2.2)) * 0.14 * intensity * pin;
      posAttr.setXYZ(i, bx, by + lift * 0.35, bz - lift + wave);
    }
    posAttr.needsUpdate = true;
  }

  private aimBeam(
    id: HeroId,
    x0: number,
    y0: number,
    z0: number,
    x1: number,
    y1: number,
    z1: number,
    thickness: number,
    coreHex: string,
    edgeHex: string,
    opacity: number
  ) {
    const b = this.heroBeams.get(id);
    if (!b) return;
    _vA.set(x0, y0, z0);
    _vB.set(x1, y1, z1);
    _vDir.subVectors(_vB, _vA);
    const len = Math.max(0.08, _vDir.length());
    b.group.visible = opacity > 0.01;
    b.group.position.copy(_vA).addScaledVector(_vDir, 0.5);
    _vDir.normalize();
    b.group.quaternion.setFromUnitVectors(_upAxis, _vDir);
    b.coreMesh.scale.set(thickness, len, thickness);
    b.outerMesh.scale.set(thickness * 1.18, len, thickness * 1.18);
    b.coreMat.uniforms.uTime.value = this.elapsed * 3.2;
    b.coreMat.uniforms.uOpacity.value = opacity;
    b.coreMat.uniforms.uCore.value.set(coreHex);
    b.coreMat.uniforms.uEdge.value.set(edgeHex);
    b.outerMat.color.set(edgeHex);
    b.outerMat.opacity = opacity * 0.42;
  }

  private aimLightning(
    count: number,
    x0: number,
    y0: number,
    z0: number,
    x1: number,
    y1: number,
    z1: number,
    midHex: string,
    outerHex: string,
    spread: number,
    opacity: number
  ) {
    for (let i = 0; i < this.lightningRibbons.length; i++) {
      const bolt = this.lightningRibbons[i];
      const mat = this.lightningRibbonMats[i];
      if (i >= count || opacity <= 0.01) {
        bolt.visible = false;
        continue;
      }
      bolt.visible = true;
      const jitter = Math.sin(this.elapsed * 29 + i * 7.3) * spread;
      const jitterY = Math.cos(this.elapsed * 24 + i * 4.9) * spread * 0.8;
      _vA.set(x0 + jitter * 0.25, y0 + jitterY * 0.2, z0);
      _vB.set(x1 + jitter, y1 + jitterY, z1 + (i % 2 === 0 ? 0.15 : -0.15));
      _vDir.subVectors(_vB, _vA);
      const len = Math.max(0.1, _vDir.length());
      bolt.position.copy(_vA).addScaledVector(_vDir, 0.5);
      _vDir.normalize();
      bolt.quaternion.setFromUnitVectors(_upAxis, _vDir);
      const thick = 0.72 + Math.sin(this.elapsed * 38 + i) * 0.28;
      bolt.scale.set(thick, len, thick);
      mat.uniforms.uTime.value = this.elapsed * 4.8 + i * 1.9;
      mat.uniforms.uOpacity.value = opacity;
      mat.uniforms.uMid.value.set(midHex);
      mat.uniforms.uOuter.value.set(outerHex);
    }
  }

  private hideAll() {
    for (const actor of this.actors.values()) actor.visible = false;
    for (const b of this.heroBeams.values()) b.group.visible = false;
    this.clashOrb.visible = false;
    this.clashCorona.visible = false;
    this.bifrostPillar.visible = false;
    for (const r of this.bifrostRings) r.visible = false;
    for (const l of this.lightningRibbons) l.visible = false;
    this.ironManUnibeamCore.visible = false;
    for (const f of this.thrusterFlames) f.visible = false;
    for (const m of this.missileStreaks) m.mesh.visible = false;
    this.lanternShield.visible = false;
    this.lanternHammerGroup.visible = false;
    this.saitamaConeGroup.visible = false;
    this.gokuChargeOrb.visible = false;
    this.gokuAuraRing.visible = false;
    this.gojoPurpleOrb.visible = false;
    this.gojoBlueOrb.visible = false;
    this.gojoRedOrb.visible = false;
    this.gojoHalo.visible = false;
    this.zenitsuDragonGroup.visible = false;
    this.zenitsuSlashRing.visible = false;
    this.jinwooPillar.visible = false;
    this.jinwooPortalRing.visible = false;
    this.jinwooHalo.visible = false;
    this.impactFlashMesh.visible = false;
    for (const s of this.slashArcs) s.visible = false;
  }

  private updateMissiles(x0: number, y0: number, z0: number, x1: number, y1: number, z1: number, opacity: number) {
    for (const m of this.missileStreaks) {
      const cyc = (this.elapsed * m.speed + m.phase) % 1;
      const mx = THREE.MathUtils.lerp(x0, x1, cyc);
      const my = THREE.MathUtils.lerp(y0, y1, cyc) + Math.sin(cyc * Math.PI) * m.arcHeight + m.spreadY * (1 - cyc);
      const mz = THREE.MathUtils.lerp(z0, z1, cyc) + Math.sin(cyc * Math.PI) * m.spreadZ;
      const nx = THREE.MathUtils.lerp(x0, x1, Math.min(1, cyc + 0.05));
      const ny =
        THREE.MathUtils.lerp(y0, y1, Math.min(1, cyc + 0.05)) +
        Math.sin(Math.min(1, cyc + 0.05) * Math.PI) * m.arcHeight +
        m.spreadY * (1 - Math.min(1, cyc + 0.05));
      const nz = THREE.MathUtils.lerp(z0, z1, Math.min(1, cyc + 0.05)) + Math.sin(Math.min(1, cyc + 0.05) * Math.PI) * m.spreadZ;
      m.mesh.visible = opacity > 0.02;
      m.mesh.position.set(mx, my, mz);
      m.mesh.lookAt(nx, ny, nz);
      m.mat.opacity = opacity * Math.sin(cyc * Math.PI);
    }
  }

  private updateBifrost(x: number, yBase: number, z: number, intensity: number) {
    this.bifrostPillar.visible = intensity > 0.01;
    this.bifrostPillar.position.set(x, yBase + 6.4, z);
    const pulse = 0.88 + Math.sin(this.elapsed * 22) * 0.14;
    this.bifrostPillar.scale.set(pulse * intensity, 1, pulse * intensity);
    this.bifrostPillarMat.uniforms.uTime.value = this.elapsed * 4.5;
    this.bifrostPillarMat.uniforms.uOpacity.value = 0.88 * intensity;
    this.bifrostPillarMat.uniforms.uEdge.value.set('#38bdf8');

    for (let i = 0; i < this.bifrostRings.length; i++) {
      const r = this.bifrostRings[i];
      const m = this.bifrostRingMats[i];
      r.visible = intensity > 0.05;
      const frac = ((this.elapsed * 1.4 + i / this.bifrostRings.length) % 1);
      r.position.set(x, yBase + frac * 6.2, z);
      r.scale.setScalar(0.95 + Math.sin(frac * Math.PI) * 0.55);
      m.opacity = intensity * Math.sin(frac * Math.PI) * 0.82;
    }
  }

  public update(delta: number, beat: MusicBeatSnapshot, _heroAccentHex?: string) {
    this.elapsed += delta;
    this.impactIntensity = Math.max(0, this.impactIntensity - delta * 1.65);

    const tLoop = this.elapsed % TOTAL_LOOP_DURATION;
    const loopIdx = Math.floor(this.elapsed / TOTAL_LOOP_DURATION);

    let act = 0;
    let actLocal = tLoop;
    for (let i = 0; i < ACT_DURATIONS.length; i++) {
      if (actLocal < ACT_DURATIONS[i]) {
        act = i;
        break;
      }
      actLocal -= ACT_DURATIONS[i];
    }
    const phase = actLocal / ACT_DURATIONS[act];

    this.hideAll();
    const beatPulse = beat.kickPulse;

    if (act === 0) {
      // =========================================================================
      // ACT 1: ALL 8 HEROES ULTIMATE CONVERGENCE
      // Thor, Iron Man, Green Lantern, Zenitsu, Sung Jin-Woo, Saitama, Goku, Gojo
      // =========================================================================
      const cx = 0;
      const cy = 2.68 + Math.sin(this.elapsed * 3.1) * 0.1;
      const cz = -5.55;
      const isClimax = phase > 0.78;
      const climaxP = isClimax ? (phase - 0.78) / 0.22 : 0;
      const beamRamp = THREE.MathUtils.clamp(phase / 0.14, 0.22, 1.0);
      const beamPow = isClimax ? Math.max(0.1, 1 - climaxP * 1.15) : beamRamp;

      const colors = ['#38bdf8', '#22c55e', '#fde047', '#9333ea', '#facc15', '#a855f7'];
      this.activeLightHex = colors[Math.floor(this.elapsed * 2.1) % colors.length];
      this.leftFillLight.color.set('#facc15');
      this.rightFillLight.color.set('#9333ea');
      this.backLight.color.set('#38bdf8');
      this.clashLight.color.set('#ffffff');
      this.clashLight.position.set(cx, cy, cz + 0.65);
      this.clashLight.intensity = 5.0 + beamPow * 5.6 + beatPulse * 2.6 + climaxP * 4.2;

      // 1) THOR (Far High-Left): Bifrost Sky Pillar + Mjolnir raised + lightning into center
      const thor = this.actors.get('thor')!;
      thor.visible = true;
      const ty = 2.25 + Math.sin(this.elapsed * 3.4) * 0.12;
      thor.position.set(-3.55, ty, -5.8);
      thor.rotation.set(0.1, Math.PI * 0.36, -0.08);
      this.setLimbPose(thor, -0.35, 0.38, -0.45, -2.55, 0.28, -0.32);
      this.flutterCape(thor, this.elapsed, 1.25);
      this.updateBifrost(-3.55, 0.0, -5.8, beamPow * 0.9);
      this.aimBeam('thor', -3.22, ty + 1.52, -5.65, cx, cy, cz, 0.78 + beatPulse * 0.2, '#ffffff', '#38bdf8', beamPow * 0.92);

      // 2) IRON MAN (Mid-Left): Hovering with foot thrusters, gold Unibeam & curving micro-missiles
      const iron = this.actors.get('ironman')!;
      iron.visible = true;
      const iy = 1.22 + Math.sin(this.elapsed * 4.2 + 1.2) * 0.12;
      iron.position.set(-2.62, iy, -5.4);
      iron.rotation.set(0.24, Math.PI * 0.4, -0.05);
      this.setLimbPose(iron, -0.18, 0.18, -1.45, -1.45, 0.2, -0.2);
      for (let f = 0; f < 2; f++) {
        this.thrusterFlames[f].visible = true;
        this.thrusterFlames[f].position.set(-2.62 + (f === 0 ? -0.17 : 0.17), iy - 0.18, -5.45);
        this.thrusterFlames[f].scale.setScalar(0.95 + Math.sin(this.elapsed * 32 + f) * 0.25);
      }
      this.ironManUnibeamCore.visible = beamPow > 0.05;
      this.ironManUnibeamCore.position.set(-2.32, iy + 1.15, -5.28);
      this.ironManUnibeamCore.scale.setScalar(0.8 + beatPulse * 0.32);
      this.ironManUnibeamCoreMat.opacity = beamPow * 0.95;
      this.aimBeam('ironman', -2.3, iy + 1.15, -5.3, cx, cy, cz, 0.76 + beatPulse * 0.2, '#ffffff', '#facc15', beamPow * 0.95);
      this.updateMissiles(-2.55, iy + 1.32, -5.3, cx, cy, cz, beamPow * 0.9);

      // 3) GREEN LANTERN (Ground Inner-Left): Hex Emerald Shield + Warhammer Construct + Oan Beam
      const lantern = this.actors.get('lantern')!;
      lantern.visible = true;
      const ly = 0.22 + Math.sin(this.elapsed * 3.0 + 0.8) * 0.08;
      lantern.position.set(-1.72, ly, -4.95);
      lantern.rotation.set(0.14, Math.PI * 0.34, -0.05);
      this.setLimbPose(lantern, -0.42, 0.42, -0.45, -1.65, 0.22, -0.12);
      this.lanternShield.visible = true;
      this.lanternShield.position.set(-1.72, ly + 0.96, -4.95);
      this.lanternShield.rotation.y = this.elapsed * 0.85;
      this.lanternShield.scale.setScalar(0.86);
      this.lanternShieldMat.uniforms.uTime.value = this.elapsed * 2.5;
      this.lanternShieldMat.uniforms.uOpacity.value = 0.6 * beamPow;
      this.lanternHammerGroup.visible = true;
      this.lanternHammerGroup.position.set(-2.05, ly + 1.35, -4.95);
      this.lanternHammerGroup.rotation.set(0.15, 0.3, -0.65 + Math.sin(this.elapsed * 5.0) * 0.32);
      this.lanternHammerGroup.scale.setScalar(0.62);
      this.aimBeam('lantern', -1.48, ly + 1.24, -4.95, cx, cy, cz, 0.72 + beatPulse * 0.2, '#dcfce7', '#22c55e', beamPow * 0.94);

      // 4) ZENITSU (Mid-High Inner-Left): Seventh Form Flaming Thunder God slash + coiled lightning dragon
      const zenitsu = this.actors.get('zenitsu')!;
      zenitsu.visible = true;
      const zy = 1.62 + Math.sin(this.elapsed * 6.0) * 0.1;
      zenitsu.position.set(-1.05, zy, -5.25);
      zenitsu.rotation.set(0.32, Math.PI * 0.42, -0.14);
      this.setLimbPose(zenitsu, 0.55, -0.65, 0.35, -1.92, 0.24, -0.1);
      this.flutterCape(zenitsu, this.elapsed, 1.9);
      this.zenitsuSlashRing.visible = beamPow > 0.06;
      this.zenitsuSlashRing.position.set(-0.92, zy + 1.0, -5.18);
      this.zenitsuSlashRing.rotation.set(0.4, 0.2, this.elapsed * 8.5);
      this.zenitsuSlashRing.scale.setScalar(0.68 + beatPulse * 0.18);
      this.zenitsuSlashRingMat.uniforms.uTime.value = this.elapsed * 6.0;
      this.zenitsuSlashRingMat.uniforms.uOpacity.value = 0.88 * beamPow;
      this.zenitsuDragonGroup.visible = beamPow > 0.05;
      this.zenitsuDragonGroup.position.set(-0.55, zy + 1.25, -5.32);
      this.zenitsuDragonGroup.lookAt(cx, cy, cz);
      this.zenitsuDragonGroup.rotateY(-Math.PI * 0.5);
      this.zenitsuDragonGroup.scale.setScalar(0.54 + beatPulse * 0.1);
      this.zenitsuDragonMat.uniforms.uTime.value = this.elapsed * 6.5;
      this.zenitsuDragonMat.uniforms.uOpacity.value = 0.92 * beamPow;
      this.zenitsuDragonCoreMat.opacity = 0.78 * beamPow;
      this.aimBeam('zenitsu', -0.82, zy + 1.15, -5.2, cx, cy, cz, 0.72 + beatPulse * 0.22, '#ffffff', '#fde047', beamPow * 0.96);

      // 5) SUNG JIN-WOO (Mid-High Inner-Right): Shadow Monarch Domain pillar + Sovereign halo + violet surge
      const jinwoo = this.actors.get('jinwoo')!;
      jinwoo.visible = true;
      const wy = 1.62 + Math.cos(this.elapsed * 2.8) * 0.12;
      jinwoo.position.set(1.05, wy, -5.25);
      jinwoo.rotation.set(0.14, -Math.PI * 0.4, 0.06);
      this.setLimbPose(jinwoo, -0.3, 0.35, -1.55, -1.55, 0.25, -0.25);
      this.flutterCape(jinwoo, this.elapsed, 1.45);
      this.jinwooHalo.visible = beamPow > 0.06;
      this.jinwooHalo.position.set(1.05, wy + 1.45, -5.42);
      this.jinwooHalo.rotation.z = -this.elapsed * 1.9;
      this.jinwooHalo.scale.setScalar(0.86);
      this.jinwooHaloMat.opacity = 0.8 * beamPow;
      this.jinwooPillar.visible = beamPow > 0.05;
      this.jinwooPillar.position.set(1.05, 4.8, -5.48);
      this.jinwooPillar.scale.set(0.55 * beamPow, 1, 0.55 * beamPow);
      this.jinwooPillarMat.uniforms.uTime.value = this.elapsed * 3.8;
      this.jinwooPillarMat.uniforms.uOpacity.value = 0.58 * beamPow;
      this.jinwooPortalRing.visible = beamPow > 0.06;
      this.jinwooPortalRing.position.set(1.05, wy - 0.1, -5.28);
      this.jinwooPortalRing.scale.setScalar(0.68 + beatPulse * 0.12);
      this.jinwooPortalMat.uniforms.uTime.value = this.elapsed * 3.2;
      this.jinwooPortalMat.uniforms.uOpacity.value = 0.72 * beamPow;
      this.aimBeam('jinwoo', 0.85, wy + 1.15, -5.2, cx, cy, cz, 0.74 + beatPulse * 0.22, '#e879f9', '#7e22ce', beamPow * 0.95);

      // 6) SAITAMA (Ground Inner-Right): Low Serious Lunge + Crimson/Gold Shock Cone
      const saitama = this.actors.get('saitama')!;
      saitama.visible = true;
      saitama.position.set(1.72, 0.06, -4.95);
      saitama.rotation.set(0.28, -Math.PI * 0.34, 0.08);
      this.setLimbPose(saitama, 0.58, -0.62, 0.62, -1.85, 0.28, -0.08);
      this.flutterCape(saitama, this.elapsed, 1.9);
      this.saitamaConeGroup.visible = beamPow > 0.05;
      this.saitamaConeGroup.position.set(1.38, 1.32, -5.05);
      this.saitamaConeGroup.lookAt(cx, cy, cz);
      this.saitamaConeGroup.rotateY(-Math.PI * 0.5);
      this.saitamaConeGroup.scale.setScalar(0.58 + beatPulse * 0.18);
      this.saitamaConeMat.uniforms.uTime.value = this.elapsed * 5.2;
      this.saitamaConeMat.uniforms.uOpacity.value = 0.85 * beamPow;
      this.saitamaOuterConeMat.opacity = 0.32 * beamPow;
      this.aimBeam('saitama', 1.48, 1.32, -5.0, cx, cy, cz, 0.84 + beatPulse * 0.24, '#ffffff', '#ef4444', beamPow * 0.94);

      // 7) GOKU (Mid-Right): Super Saiyan Blue Kamehameha Charge + Cyan Beam
      const goku = this.actors.get('goku')!;
      goku.visible = true;
      const gy = 1.22 + Math.sin(this.elapsed * 3.8 + 2.0) * 0.12;
      goku.position.set(2.62, gy, -5.4);
      goku.rotation.set(0.18, -Math.PI * 0.4, 0.05);
      this.setLimbPose(goku, 0.35, -0.45, -1.52, -1.52, 0.12, -0.12);
      this.gokuChargeOrb.visible = true;
      this.gokuChargeOrb.position.set(2.26, gy + 1.15, -5.28);
      this.gokuChargeOrb.scale.setScalar(0.72 + Math.sin(this.elapsed * 20) * 0.18);
      this.gokuChargeOrbMat.uniforms.uTime.value = this.elapsed * 4.5;
      this.gokuChargeOrbMat.uniforms.uOpacity.value = 0.95 * beamPow;
      this.gokuAuraRing.visible = true;
      this.gokuAuraRing.position.set(2.62, gy + 1.02, -5.42);
      this.gokuAuraRing.rotation.set(Math.PI * 0.42, 0, this.elapsed * 2.2);
      this.gokuAuraRingMat.opacity = 0.52 * beamPow;
      this.aimBeam('goku', 2.26, gy + 1.15, -5.3, cx, cy, cz, 0.86 + beatPulse * 0.22, '#ffffff', '#0ea5e9', beamPow * 0.96);

      // 8) GOJO (Far High-Right): Floating Honored One + Halo + Blue/Red + 200% Hollow Purple
      const gojo = this.actors.get('gojo')!;
      gojo.visible = true;
      const jy = 2.25 + Math.sin(this.elapsed * 2.6 + 0.5) * 0.14;
      gojo.position.set(3.55, jy, -5.8);
      gojo.rotation.set(-0.08, -Math.PI * 0.36, 0.06);
      this.setLimbPose(gojo, -0.25, 0.18, 0.35, -1.62, 0.22, -0.06);
      this.gojoHalo.visible = true;
      this.gojoHalo.position.set(3.55, jy + 1.45, -5.95);
      this.gojoHalo.rotation.z = this.elapsed * 1.4;
      this.gojoHaloMat.opacity = 0.72 * beamPow;
      this.gojoBlueOrb.visible = true;
      this.gojoRedOrb.visible = true;
      const gAng = this.elapsed * 4.2;
      this.gojoBlueOrb.position.set(3.08 + Math.cos(gAng) * 0.4, jy + 1.28 + Math.sin(gAng) * 0.34, -5.58);
      this.gojoRedOrb.position.set(3.08 - Math.cos(gAng) * 0.4, jy + 1.28 - Math.sin(gAng) * 0.34, -5.58);
      this.gojoPurpleOrb.visible = true;
      this.gojoPurpleOrb.position.set(2.88, jy + 1.28, -5.5);
      this.gojoPurpleOrb.scale.setScalar(0.84 + Math.sin(this.elapsed * 18) * 0.16);
      this.gojoPurpleOrbMat.uniforms.uTime.value = this.elapsed * 4.2;
      this.gojoPurpleOrbMat.uniforms.uOpacity.value = 0.96 * beamPow;
      this.aimBeam('gojo', 2.88, jy + 1.28, -5.5, cx, cy, cz, 0.84 + beatPulse * 0.24, '#f5d0fe', '#a855f7', beamPow * 0.96);

      // Center Convergence Supernova Sphere & Lightning Web
      this.clashOrb.visible = true;
      this.clashOrb.position.set(cx, cy, cz);
      const orbScale = isClimax ? 1.65 + climaxP * 4.0 : 1.0 + Math.sin(this.elapsed * 20) * 0.18 + beatPulse * 0.38;
      this.clashOrb.scale.setScalar(orbScale);
      this.clashOrbMat.uniforms.uTime.value = this.elapsed * 4.0;
      this.clashOrbMat.uniforms.uOpacity.value = isClimax ? Math.max(0, 1 - climaxP * 0.85) : 0.96;
      this.clashOrbMat.uniforms.uInner.value.set('#ffffff');
      this.clashOrbMat.uniforms.uMid.value.set('#fde047');
      this.clashOrbMat.uniforms.uOuter.value.set('#a855f7');

      this.clashCorona.visible = true;
      this.clashCorona.position.set(cx, cy, cz);
      this.clashCorona.rotation.set(this.elapsed * 1.1, this.elapsed * 1.7, 0);
      this.clashCorona.scale.setScalar(orbScale * 1.12);
      this.clashCoronaMat.uniforms.uTime.value = this.elapsed * 2.8;
      this.clashCoronaMat.uniforms.uOpacity.value = (isClimax ? 1 - climaxP : 0.7) * 0.9;

      this.aimLightning(8, cx, cy, cz, -2.6, cy + 0.5, cz, '#fde047', '#a855f7', 1.65, beamPow * 0.88);
      this.impactIntensity = Math.max(this.impactIntensity, isClimax ? 0.98 - climaxP * 0.4 : 0.48 + beatPulse * 0.38);

      const pulseSlot = Math.floor(phase * 5);
      this.fireEvent(`${loopIdx}_a0_p${pulseSlot}`, () => {
        if (pulseSlot < 4) {
          const ringCols = ['#38bdf8', '#fde047', '#22c55e', '#a855f7'];
          this.spawnShockRing(cx, cy, cz, '#ffffff', ringCols[pulseSlot], 0.45, 5.4, 0.72, true);
        } else {
          this.spawnShockRing(cx, cy, cz, '#ffffff', '#fde047', 0.75, 8.2, 0.94, true);
          this.spawnShockRing(0, 0.08, -5.2, '#ffffff', '#9333ea', 0.8, 7.6, 0.9, false);
          this.triggerDebrisBurst(0, 0.4, -5.2, 1.45);
        }
      });

      if (isClimax && climaxP < 0.25) {
        this.impactFlashMesh.visible = true;
        this.impactFlashMat.uniforms.uTime.value = this.elapsed * 15;
        this.impactFlashMat.uniforms.uOpacity.value = 0.86 * (1 - climaxP / 0.25);
      }
    } else if (act === 1) {
      // =========================================================================
      // ACT 2: THOR (Bifrost Awakening) vs IRON MAN (Mark 85 Unibeam & Missiles)
      // =========================================================================
      const struggleX = Math.sin(this.elapsed * 3.0) * 0.42;
      const isClimax = phase > 0.76;
      const climaxP = isClimax ? (phase - 0.76) / 0.24 : 0;

      this.activeLightHex = '#38bdf8';
      this.leftFillLight.color.set('#38bdf8');
      this.rightFillLight.color.set('#facc15');
      this.backLight.color.set('#0284c7');
      this.clashLight.color.set('#bae6fd');
      this.clashLight.position.set(struggleX, 1.9, -4.7);
      this.clashLight.intensity = 5.2 + beatPulse * 3.0 + climaxP * 3.5;

      const thor = this.actors.get('thor')!;
      thor.visible = true;
      const ty = phase < 0.2 ? 2.4 - (phase / 0.2) * 1.3 : 1.1 + Math.sin(this.elapsed * 4.5) * 0.14;
      thor.position.set(-2.45 - climaxP * 0.45, ty, -5.2);
      thor.rotation.set(0.14, Math.PI * 0.44, -0.06);
      this.setLimbPose(thor, -0.45, 0.35, -0.5, -2.55, 0.28, -0.25);
      this.flutterCape(thor, this.elapsed, 1.65);
      this.updateBifrost(-2.45, 0, -5.2, isClimax ? 1 - climaxP : 1.0);

      const iron = this.actors.get('ironman')!;
      iron.visible = true;
      const iy = 1.48 + Math.sin(this.elapsed * 4.0) * 0.18;
      iron.position.set(2.45 + climaxP * 0.45, iy, -5.2);
      iron.rotation.set(0.2, -Math.PI * 0.44, 0.06);
      this.setLimbPose(iron, -0.2, 0.2, -1.5, -1.5, 0.22, -0.22);
      for (let f = 0; f < 2; f++) {
        this.thrusterFlames[f].visible = true;
        this.thrusterFlames[f].position.set(2.45 + climaxP * 0.45 + (f === 0 ? -0.18 : 0.18), iy - 0.2, -5.25);
        this.thrusterFlames[f].scale.setScalar(1.1 + Math.sin(this.elapsed * 30 + f) * 0.25);
      }

      const bOp = isClimax ? Math.max(0, 1 - climaxP * 1.2) : 0.98;
      this.aimBeam('thor', -2.15, ty + 1.45, -5.1, struggleX, 1.85, -5.15, 1.35 + beatPulse * 0.3, '#ffffff', '#38bdf8', bOp);
      this.aimBeam('ironman', 2.08, iy + 1.12, -5.1, struggleX, 1.85, -5.15, 1.3 + beatPulse * 0.28, '#ffffff', '#facc15', bOp);
      this.ironManUnibeamCore.visible = bOp > 0.05;
      this.ironManUnibeamCore.position.set(2.08, iy + 1.12, -5.05);
      this.ironManUnibeamCore.scale.setScalar(1.05 + beatPulse * 0.35);
      this.ironManUnibeamCoreMat.opacity = bOp;
      this.updateMissiles(2.35, iy + 1.3, -5.1, struggleX, 1.85, -5.15, bOp);

      this.clashOrb.visible = true;
      this.clashOrb.position.set(struggleX, 1.85, -5.1);
      this.clashOrb.scale.setScalar(isClimax ? 1.8 + climaxP * 3.6 : 1.25 + beatPulse * 0.35);
      this.clashOrbMat.uniforms.uTime.value = this.elapsed * 4.5;
      this.clashOrbMat.uniforms.uOpacity.value = isClimax ? 1 - climaxP : 0.98;
      this.clashOrbMat.uniforms.uInner.value.set('#ffffff');
      this.clashOrbMat.uniforms.uMid.value.set('#38bdf8');
      this.clashOrbMat.uniforms.uOuter.value.set('#facc15');
      this.aimLightning(8, -2.45, ty + 1.5, -5.1, struggleX, 1.85, -5.1, '#7dd3fc', '#facc15', 1.35, bOp);
      this.impactIntensity = Math.max(this.impactIntensity, 0.58 + beatPulse * 0.35);

      const evKey = `${loopIdx}_a1_${isClimax ? 'climax' : Math.floor(phase * 4)}`;
      this.fireEvent(evKey, () => {
        if (isClimax) {
          this.spawnShockRing(0, 1.85, -5.0, '#ffffff', '#38bdf8', 0.65, 7.2, 0.85, true);
          this.spawnShockRing(0, 0.08, -5.2, '#ffffff', '#facc15', 0.7, 6.8, 0.85, false);
          this.triggerDebrisBurst(0, 0.35, -5.1, 1.45);
        } else {
          this.spawnShockRing(struggleX, 1.85, -5.0, '#ffffff', '#facc15', 0.45, 4.4, 0.58, true);
        }
      });

      if (isClimax && climaxP < 0.25) {
        this.impactFlashMesh.visible = true;
        this.impactFlashMat.uniforms.uTime.value = this.elapsed * 14;
        this.impactFlashMat.uniforms.uOpacity.value = 0.85 * (1 - climaxP / 0.25);
      }
    } else if (act === 2) {
      // =========================================================================
      // ACT 3: GOKU (Super Saiyan Blue Kamehameha) vs SAITAMA (Serious Punch)
      // =========================================================================
      const struggleX = Math.sin(this.elapsed * 3.4) * 0.48;
      const isClimax = phase > 0.76;
      const climaxP = isClimax ? (phase - 0.76) / 0.24 : 0;

      this.activeLightHex = '#0ea5e9';
      this.leftFillLight.color.set('#0ea5e9');
      this.rightFillLight.color.set('#ef4444');
      this.backLight.color.set('#38bdf8');
      this.clashLight.color.set('#fef08a');
      this.clashLight.position.set(struggleX, 1.65, -4.7);
      this.clashLight.intensity = 5.4 + beatPulse * 3.2 + climaxP * 3.8;

      const goku = this.actors.get('goku')!;
      goku.visible = true;
      const gy = 0.85 + Math.sin(this.elapsed * 3.6) * 0.14;
      goku.position.set(-2.55 - climaxP * 0.5, gy, -5.15);
      goku.rotation.set(0.22, Math.PI * 0.45, -0.05);
      this.setLimbPose(goku, -0.45, 0.52, -1.55, -1.55, 0.1, -0.1);
      this.gokuChargeOrb.visible = true;
      this.gokuChargeOrb.position.set(-2.05, gy + 1.15, -5.05);
      this.gokuChargeOrb.scale.setScalar(1.0 + Math.sin(this.elapsed * 24) * 0.2);
      this.gokuChargeOrbMat.uniforms.uTime.value = this.elapsed * 5.0;
      this.gokuChargeOrbMat.uniforms.uOpacity.value = isClimax ? 1 - climaxP : 0.96;
      this.gokuAuraRing.visible = true;
      this.gokuAuraRing.position.set(-2.55, gy + 1.05, -5.15);
      this.gokuAuraRing.rotation.set(Math.PI * 0.45, 0, this.elapsed * 3.2);
      this.gokuAuraRingMat.opacity = isClimax ? (1 - climaxP) * 0.7 : 0.72;

      const saitama = this.actors.get('saitama')!;
      saitama.visible = true;
      saitama.position.set(2.38 + climaxP * 0.55, 0.08, -5.1);
      saitama.rotation.set(0.32, -Math.PI * 0.44, 0.08);
      this.setLimbPose(saitama, 0.65, -0.72, 0.68, -1.92, 0.25, -0.05);
      this.flutterCape(saitama, this.elapsed, 2.25);

      const bOp = isClimax ? Math.max(0, 1 - climaxP * 1.15) : 0.98;
      this.aimBeam('goku', -2.05, gy + 1.15, -5.05, struggleX, 1.65, -5.05, 1.55 + beatPulse * 0.34, '#ffffff', '#0ea5e9', bOp);
      this.aimBeam('saitama', 1.85, 1.4, -5.05, struggleX, 1.65, -5.05, 1.65 + beatPulse * 0.38, '#ffffff', '#ef4444', bOp);

      this.saitamaConeGroup.visible = bOp > 0.05;
      this.saitamaConeGroup.position.set(1.25, 1.55, -5.05);
      this.saitamaConeGroup.rotation.set(0, 0, 0);
      this.saitamaConeGroup.scale.setScalar(1.05 + beatPulse * 0.28);
      this.saitamaConeMat.uniforms.uTime.value = this.elapsed * 6.0;
      this.saitamaConeMat.uniforms.uOpacity.value = 0.95 * bOp;
      this.saitamaOuterConeMat.opacity = 0.42 * bOp;

      this.clashOrb.visible = true;
      this.clashOrb.position.set(struggleX, 1.65, -5.0);
      this.clashOrb.scale.setScalar(isClimax ? 2.0 + climaxP * 3.8 : 1.38 + beatPulse * 0.38);
      this.clashOrbMat.uniforms.uTime.value = this.elapsed * 4.8;
      this.clashOrbMat.uniforms.uOpacity.value = isClimax ? 1 - climaxP : 0.98;
      this.clashOrbMat.uniforms.uInner.value.set('#ffffff');
      this.clashOrbMat.uniforms.uMid.value.set('#facc15');
      this.clashOrbMat.uniforms.uOuter.value.set('#ef4444');
      this.aimLightning(6, struggleX, 1.65, -5.0, struggleX, 1.65, -5.0, '#facc15', '#0ea5e9', 2.4, bOp * 0.9);
      this.impactIntensity = Math.max(this.impactIntensity, 0.72 + beatPulse * 0.35);

      const evKey = `${loopIdx}_a2_${isClimax ? 'climax' : Math.floor(phase * 5)}`;
      this.fireEvent(evKey, () => {
        if (isClimax) {
          this.spawnShockRing(0, 1.65, -4.95, '#ffffff', '#ef4444', 0.75, 8.2, 0.9, true);
          this.spawnShockRing(0, 0.08, -5.1, '#ffffff', '#facc15', 0.8, 7.6, 0.88, false);
          this.triggerDebrisBurst(0, 0.35, -5.05, 1.65);
        } else {
          this.spawnShockRing(struggleX, 1.65, -4.95, '#ffffff', '#0ea5e9', 0.48, 4.8, 0.56, true);
        }
      });

      if (isClimax && climaxP < 0.28) {
        this.impactFlashMesh.visible = true;
        this.impactFlashMat.uniforms.uTime.value = this.elapsed * 16;
        this.impactFlashMat.uniforms.uOpacity.value = 0.92 * (1 - climaxP / 0.28);
      }
    } else if (act === 3) {
      // =========================================================================
      // ACT 4: GREEN LANTERN (Emerald Construct) vs GOJO (200% Hollow Purple)
      // =========================================================================
      const struggleX = Math.sin(this.elapsed * 2.8) * 0.45;
      const isClimax = phase > 0.76;
      const climaxP = isClimax ? (phase - 0.76) / 0.24 : 0;

      this.activeLightHex = '#a855f7';
      this.leftFillLight.color.set('#22c55e');
      this.rightFillLight.color.set('#a855f7');
      this.backLight.color.set('#7e22ce');
      this.clashLight.color.set('#e879f9');
      this.clashLight.position.set(struggleX, 1.78, -4.7);
      this.clashLight.intensity = 5.2 + beatPulse * 2.8 + climaxP * 3.5;

      const lantern = this.actors.get('lantern')!;
      lantern.visible = true;
      const ly = 0.92 + Math.sin(this.elapsed * 3.2) * 0.14;
      lantern.position.set(-2.45 - climaxP * 0.45, ly, -5.15);
      lantern.rotation.set(0.14, Math.PI * 0.44, -0.06);
      this.setLimbPose(lantern, -0.35, 0.35, -0.4, -1.62, 0.2, -0.1);
      this.lanternShield.visible = true;
      this.lanternShield.position.set(-2.45 - climaxP * 0.45, ly + 1.0, -5.15);
      this.lanternShield.rotation.y = this.elapsed * 1.1;
      this.lanternShield.scale.setScalar(1.08 + beatPulse * 0.08);
      this.lanternShieldMat.uniforms.uTime.value = this.elapsed * 2.8;
      this.lanternShieldMat.uniforms.uOpacity.value = isClimax ? (1 - climaxP) * 0.8 : 0.82;
      this.lanternHammerGroup.visible = true;
      this.lanternHammerGroup.position.set(-1.35, ly + 1.45, -5.05);
      this.lanternHammerGroup.rotation.set(0.15, 0.25, -0.95 + Math.sin(this.elapsed * 5.8) * 0.42);
      this.lanternHammerGroup.scale.setScalar(1.08);

      const gojo = this.actors.get('gojo')!;
      gojo.visible = true;
      const jy = 1.48 + Math.sin(this.elapsed * 2.8) * 0.16;
      gojo.position.set(2.55 + climaxP * 0.45, jy, -5.2);
      gojo.rotation.set(-0.06, -Math.PI * 0.44, 0.06);
      this.setLimbPose(gojo, -0.22, 0.2, 0.35, -1.65, 0.18, -0.05);
      this.gojoHalo.visible = true;
      this.gojoHalo.position.set(2.55 + climaxP * 0.45, jy + 1.45, -5.35);
      this.gojoHalo.rotation.z = this.elapsed * 1.8;
      this.gojoHaloMat.opacity = isClimax ? (1 - climaxP) * 0.85 : 0.9;
      this.gojoBlueOrb.visible = true;
      this.gojoRedOrb.visible = true;
      const gAng = this.elapsed * 5.5;
      this.gojoBlueOrb.position.set(1.95 + Math.cos(gAng) * 0.48, jy + 1.15 + Math.sin(gAng) * 0.42, -5.05);
      this.gojoRedOrb.position.set(1.95 - Math.cos(gAng) * 0.48, jy + 1.15 - Math.sin(gAng) * 0.42, -5.05);
      this.gojoPurpleOrb.visible = true;
      this.gojoPurpleOrb.position.set(1.72, jy + 1.15, -5.05);
      this.gojoPurpleOrb.scale.setScalar(1.22 + beatPulse * 0.25);
      this.gojoPurpleOrbMat.uniforms.uTime.value = this.elapsed * 4.6;
      this.gojoPurpleOrbMat.uniforms.uOpacity.value = isClimax ? 1 - climaxP : 0.96;

      const bOp = isClimax ? Math.max(0, 1 - climaxP * 1.2) : 0.98;
      this.aimBeam('lantern', -1.95, ly + 1.18, -5.05, struggleX, 1.78, -5.05, 1.4 + beatPulse * 0.28, '#dcfce7', '#22c55e', bOp);
      this.aimBeam('gojo', 1.72, jy + 1.15, -5.05, struggleX, 1.78, -5.05, 1.55 + beatPulse * 0.32, '#f5d0fe', '#a855f7', bOp);

      for (let i = 0; i < this.slashArcs.length; i++) {
        const s = this.slashArcs[i];
        const sm = this.slashMats[i];
        s.visible = bOp > 0.08;
        s.position.set(struggleX, 1.78, -4.95);
        s.rotation.set(i * 0.7 + this.elapsed * 2.2, i * 1.1, this.elapsed * (i % 2 === 0 ? 3.5 : -3.5));
        s.scale.setScalar(0.85 + (i % 2) * 0.35 + beatPulse * 0.22);
        sm.uniforms.uTime.value = this.elapsed * 4.2 + i;
        sm.uniforms.uOpacity.value = bOp * 0.72;
        sm.uniforms.uEdge.value.set(i % 2 === 0 ? '#22c55e' : '#a855f7');
      }

      this.clashOrb.visible = true;
      this.clashOrb.position.set(struggleX, 1.78, -5.0);
      this.clashOrb.scale.setScalar(isClimax ? 1.85 + climaxP * 3.8 : 1.32 + beatPulse * 0.34);
      this.clashOrbMat.uniforms.uTime.value = this.elapsed * 4.2;
      this.clashOrbMat.uniforms.uOpacity.value = isClimax ? 1 - climaxP : 0.98;
      this.clashOrbMat.uniforms.uInner.value.set('#ffffff');
      this.clashOrbMat.uniforms.uMid.value.set('#22c55e');
      this.clashOrbMat.uniforms.uOuter.value.set('#a855f7');
      this.impactIntensity = Math.max(this.impactIntensity, 0.65 + beatPulse * 0.32);

      const evKey = `${loopIdx}_a3_${isClimax ? 'climax' : Math.floor(phase * 4)}`;
      this.fireEvent(evKey, () => {
        if (isClimax) {
          this.spawnShockRing(0, 1.78, -4.95, '#ffffff', '#a855f7', 0.7, 7.8, 0.88, true);
          this.spawnShockRing(0, 0.08, -5.1, '#ffffff', '#22c55e', 0.75, 7.2, 0.86, false);
          this.triggerDebrisBurst(0, 0.35, -5.05, 1.5);
        } else {
          this.spawnShockRing(struggleX, 1.78, -4.95, '#ffffff', '#22c55e', 0.45, 4.6, 0.6, true);
        }
      });

      if (isClimax && climaxP < 0.25) {
        this.impactFlashMesh.visible = true;
        this.impactFlashMat.uniforms.uTime.value = this.elapsed * 15;
        this.impactFlashMat.uniforms.uOpacity.value = 0.85 * (1 - climaxP / 0.25);
      }
    } else {
      // =========================================================================
      // ACT 5: ZENITSU (Flaming Thunder God) vs SUNG JIN-WOO (Shadow Monarch Domain)
      // =========================================================================
      const struggleX = Math.sin(this.elapsed * 3.8) * 0.48;
      const isClimax = phase > 0.76;
      const climaxP = isClimax ? (phase - 0.76) / 0.24 : 0;

      this.activeLightHex = '#fde047';
      this.leftFillLight.color.set('#fde047');
      this.rightFillLight.color.set('#9333ea');
      this.backLight.color.set('#7e22ce');
      this.clashLight.color.set('#fef08a');
      this.clashLight.position.set(struggleX, 1.72, -4.7);
      this.clashLight.intensity = 5.4 + beatPulse * 3.2 + climaxP * 3.8;

      const zenitsu = this.actors.get('zenitsu')!;
      zenitsu.visible = true;
      const zy = 0.45 + Math.abs(Math.sin(this.elapsed * 5.2)) * 0.65;
      zenitsu.position.set(-2.35 - climaxP * 0.5 + Math.sin(this.elapsed * 18) * 0.08, zy, -5.12);
      zenitsu.rotation.set(0.38, Math.PI * 0.46, -0.18);
      this.setLimbPose(zenitsu, 0.65, -0.75, 0.35, -1.96, 0.22, -0.08);
      this.flutterCape(zenitsu, this.elapsed, 2.3);

      const bOp = isClimax ? Math.max(0, 1 - climaxP * 1.15) : 0.98;
      this.zenitsuSlashRing.visible = bOp > 0.05;
      this.zenitsuSlashRing.position.set(-1.95, zy + 0.95, -5.05);
      this.zenitsuSlashRing.rotation.set(0.5, 0.15, this.elapsed * 11.0);
      this.zenitsuSlashRing.scale.setScalar(1.05 + beatPulse * 0.25);
      this.zenitsuSlashRingMat.uniforms.uTime.value = this.elapsed * 7.2;
      this.zenitsuSlashRingMat.uniforms.uOpacity.value = 0.96 * bOp;

      this.zenitsuDragonGroup.visible = bOp > 0.05;
      this.zenitsuDragonGroup.position.set(-0.95, 1.72, -5.1);
      this.zenitsuDragonGroup.rotation.set(0.15, 0.08, Math.sin(this.elapsed * 7.5) * 0.12);
      this.zenitsuDragonGroup.scale.setScalar(1.05 + beatPulse * 0.14);
      this.zenitsuDragonMat.uniforms.uTime.value = this.elapsed * 7.2;
      this.zenitsuDragonMat.uniforms.uOpacity.value = 0.95 * bOp;
      this.zenitsuDragonCoreMat.opacity = 0.85 * bOp;

      const jinwoo = this.actors.get('jinwoo')!;
      jinwoo.visible = true;
      const wy = 1.25 + Math.cos(this.elapsed * 3.0) * 0.14;
      jinwoo.position.set(2.45 + climaxP * 0.45, wy, -5.15);
      jinwoo.rotation.set(0.12, -Math.PI * 0.44, 0.08);
      this.setLimbPose(jinwoo, -0.35, 0.38, -1.55, -1.55, 0.24, -0.24);
      this.flutterCape(jinwoo, this.elapsed, 1.85);
      this.jinwooHalo.visible = bOp > 0.05;
      this.jinwooHalo.position.set(2.45 + climaxP * 0.45, wy + 1.48, -5.32);
      this.jinwooHalo.rotation.z = -this.elapsed * 2.2;
      this.jinwooHalo.scale.setScalar(1.15 + beatPulse * 0.15);
      this.jinwooHaloMat.opacity = 0.9 * bOp;
      this.jinwooPillar.visible = bOp > 0.05;
      this.jinwooPillar.position.set(2.45, 5.2, -5.45);
      this.jinwooPillar.scale.set(0.95 * bOp, 1, 0.95 * bOp);
      this.jinwooPillarMat.uniforms.uTime.value = this.elapsed * 4.5;
      this.jinwooPillarMat.uniforms.uOpacity.value = 0.78 * bOp;
      this.jinwooPortalRing.visible = bOp > 0.05;
      this.jinwooPortalRing.position.set(2.45, 0.12, -5.15);
      this.jinwooPortalRing.scale.setScalar(1.15 + beatPulse * 0.18);
      this.jinwooPortalMat.uniforms.uTime.value = this.elapsed * 3.8;
      this.jinwooPortalMat.uniforms.uOpacity.value = 0.88 * bOp;

      this.aimBeam('zenitsu', -2.0, zy + 1.05, -5.05, struggleX, 1.72, -5.05, 1.42 + beatPulse * 0.32, '#ffffff', '#fde047', bOp);
      this.aimBeam('jinwoo', 2.05, wy + 1.15, -5.05, struggleX, 1.72, -5.05, 1.48 + beatPulse * 0.34, '#e879f9', '#6b21a8', bOp);

      for (let i = 0; i < this.slashArcs.length; i++) {
        const s = this.slashArcs[i];
        const sm = this.slashMats[i];
        s.visible = bOp > 0.08;
        s.position.set(struggleX, 1.72, -4.95);
        s.rotation.set(i * 0.8 + this.elapsed * 3.5, i * 0.9, this.elapsed * (i % 2 === 0 ? 5.2 : -5.2));
        s.scale.setScalar(0.92 + (i % 2) * 0.38 + beatPulse * 0.25);
        sm.uniforms.uTime.value = this.elapsed * 5.2 + i;
        sm.uniforms.uOpacity.value = bOp * 0.84;
        sm.uniforms.uEdge.value.set(i % 2 === 0 ? '#fde047' : '#9333ea');
      }

      this.clashOrb.visible = true;
      this.clashOrb.position.set(struggleX, 1.72, -5.0);
      this.clashOrb.scale.setScalar(isClimax ? 1.95 + climaxP * 3.9 : 1.35 + beatPulse * 0.36);
      this.clashOrbMat.uniforms.uTime.value = this.elapsed * 4.8;
      this.clashOrbMat.uniforms.uOpacity.value = isClimax ? 1 - climaxP : 0.98;
      this.clashOrbMat.uniforms.uInner.value.set('#ffffff');
      this.clashOrbMat.uniforms.uMid.value.set('#fde047');
      this.clashOrbMat.uniforms.uOuter.value.set('#9333ea');
      this.aimLightning(8, -2.25, zy + 1.1, -5.05, struggleX, 1.72, -5.0, '#fde047', '#9333ea', 1.65, bOp * 0.92);
      this.impactIntensity = Math.max(this.impactIntensity, 0.72 + beatPulse * 0.35);

      const evKey = `${loopIdx}_a4_${isClimax ? 'climax' : Math.floor(phase * 5)}`;
      this.fireEvent(evKey, () => {
        if (isClimax) {
          this.spawnShockRing(0, 1.72, -4.95, '#ffffff', '#fde047', 0.72, 8.0, 0.9, true);
          this.spawnShockRing(0, 0.08, -5.1, '#ffffff', '#9333ea', 0.78, 7.6, 0.88, false);
          this.triggerDebrisBurst(0, 0.35, -5.05, 1.6);
        } else {
          this.spawnShockRing(struggleX, 1.72, -4.95, '#ffffff', '#fde047', 0.45, 4.8, 0.56, true);
        }
      });

      if (isClimax && climaxP < 0.28) {
        this.impactFlashMesh.visible = true;
        this.impactFlashMat.uniforms.uTime.value = this.elapsed * 16;
        this.impactFlashMat.uniforms.uOpacity.value = 0.9 * (1 - climaxP / 0.28);
      }
    }

    // Pulse hero rim aura envelopes subtly on the beat
    _tempColor.set(this.activeLightHex);
    for (const [id, auraMat] of this.auraMats) {
      const actor = this.actors.get(id);
      if (actor && actor.visible) {
        auraMat.opacity = 0.16 + beatPulse * 0.14 + this.impactIntensity * 0.08;
      }
    }

    // Update rising background sparks
    const sPos = this.energySparks.geometry.attributes.position as THREE.BufferAttribute;
    const sparkBoost = 1 + beatPulse * 1.6 + this.impactIntensity * 1.3;
    for (let i = 0; i < sPos.count; i++) {
      let x = sPos.getX(i) + this.energySparkVel[i * 3] * delta;
      let y = sPos.getY(i) + this.energySparkVel[i * 3 + 1] * delta * sparkBoost;
      const z = sPos.getZ(i) + this.energySparkVel[i * 3 + 2] * delta;
      if (y > 5.4) {
        y = 0;
        x = (Math.random() - 0.5) * 12;
      }
      sPos.setXYZ(i, x, y, z);
    }
    sPos.needsUpdate = true;

    // Update tumbling concrete debris
    let debrisMoving = false;
    for (let i = 0; i < this.debrisChunks.length; i++) {
      const c = this.debrisChunks[i];
      if (c.y > -0.18 || c.vy > 0.05) {
        debrisMoving = true;
        c.vy -= 14.5 * delta;
        c.x += c.vx * delta;
        c.y += c.vy * delta;
        c.z += c.vz * delta;
        c.rx += delta * 6.2;
        c.ry += delta * 5.0;
        if (c.y <= -0.02 && c.vy < 0) {
          c.y = -0.02;
          c.vy = Math.abs(c.vy) * 0.28;
          c.vx *= 0.52;
          c.vz *= 0.52;
          if (c.vy < 0.35) {
            c.y = -0.25;
            c.vy = 0;
          }
        }
        _dummyObj.position.set(c.x, c.y, c.z);
        _dummyObj.rotation.set(c.rx, c.ry, 0);
        _dummyObj.scale.setScalar(c.scale);
        _dummyObj.updateMatrix();
        this.debrisInst.setMatrixAt(i, _dummyObj.matrix);
      }
    }
    if (debrisMoving) {
      this.debrisInst.instanceMatrix.needsUpdate = true;
    }

    // Update shockwave ring pool
    for (let i = 0; i < this.shockRingPool.length; i++) {
      const slot = this.shockRingPool[i];
      if (!slot.active) continue;
      slot.age += delta;
      if (slot.age >= slot.maxAge) {
        slot.active = false;
        slot.mesh.visible = false;
        continue;
      }
      const p = slot.age / slot.maxAge;
      const eased = 1 - Math.pow(1 - p, 2);
      slot.mesh.scale.setScalar(slot.startScale + (slot.endScale - slot.startScale) * eased);
      slot.mat.uniforms.uTime.value = this.elapsed * 3.6;
      slot.mat.uniforms.uOpacity.value = (1 - p) * 0.92;
    }
  }

  public dispose() {
    for (const r of this.ownedResources) {
      r.dispose();
    }
    this.ownedResources = [];

    const actorSet = new Set<THREE.Object3D>(this.actors.values());
    const auraSet = new Set<THREE.Object3D>(this.auras.values());
    const isActorOwned = (obj: THREE.Object3D): boolean => {
      if (auraSet.has(obj)) return false;
      let cur: THREE.Object3D | null = obj;
      while (cur) {
        if (actorSet.has(cur)) return true;
        cur = cur.parent;
      }
      return false;
    };

    this.group.traverse(obj => {
      const mesh = obj as THREE.Mesh;
      if (!isActorOwned(obj)) return;
      if (mesh.geometry) {
        mesh.geometry.dispose();
      }
      const mat = mesh.material;
      if (Array.isArray(mat)) {
        mat.forEach(m => m.dispose());
      } else if (mat) {
        mat.dispose();
      }
    });
  }
}
