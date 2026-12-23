import * as THREE from 'three';
import { RoomEnvironment } from 'three/examples/jsm/environments/RoomEnvironment.js';
import { 
  ArenaMap, 
  GameMode, 
  GameSettings, 
  KillFeedEntry, 
  OperatorData, 
  PowerUpInstance, 
  WeaponData, 
  CombatantScore,
  EndOfMatchStats,
  MatchAward,
  MatchLaunchConfig,
  MaxwellElement,
  KillScorePopupData,
  DualUltimateClashHudState,
  DuelOpponentStatus
} from '../types/game';
import { multiplayerClient, ClashNetworkEvent } from '../services/multiplayerClient';
import { buildArenaMap, BuiltMap } from './mapBuilder';
import {
  clipCameraRayAgainstObstacles,
  CollisionQueryContext,
  resolveCharacterCollision,
} from './collision';
import { createOperatorMesh, createPowerUpMesh, createWeaponMesh, createWitchMesh } from './threeModels';
import {
  enforceSaitamaCapeClearance,
  SaitamaExpression,
  setSaitamaExpression,
} from './saitamaModel';
import {
  createFlowingAura,
  disposeFlowingAura,
  FlowingAuraInstance,
  resolveAuraPalette,
  updateFlowingAura,
} from './flowingAuraSystem';
import { soundEngine } from '../audio/soundEngine';
import { ArcanumDynamicWorldSimulator } from './arcanumWorldSimulator';
import {
  attachCinemaHitWaveCollar,
  buildCinemaFistGroup,
  buildRealistic3DBulletGroup,
  buildRealistic3DConstructBeam,
  CinemaMistManager,
  CinemaPunchStyle,
  getHeroCinemaPalette,
  isFistStyleAttack,
  shouldSpawnLightningTrail,
} from './cinemaAttackVfx';
import {
  CinematicUltimateBannerState,
  evaluateUltimateCinematicFrame,
  getCinematicCueTimes,
  getCinematicDefaultDuration,
  isCinematicHeroEnabled,
  resolveHeroCinematicStyle,
  UltimateCinematicSession,
  UltimateCinematicStyle,
} from './ultimateCinematic';
import { buildBatch1PropRig, updateBatch1PropRig } from './batch1UltimateProps';
import { buildBatch2PropRig, updateBatch2PropRig } from './batch2UltimateProps';
import { buildBatch3PropRig, updateBatch3PropRig } from './batch3UltimateProps';
import { buildBatch4PropRig, updateBatch4PropRig } from './batch4UltimateProps';
import { buildBatch5PropRig, updateBatch5PropRig } from './batch5UltimateProps';
import { buildBatch6PropRig, updateBatch6PropRig } from './batch6UltimateProps';
import { buildBatch7PropRig, updateBatch7PropRig } from './batch7UltimateProps';
import { buildBatch8PropRig, updateBatch8PropRig } from './batch8UltimateProps';
import {
  animateShadowSoldier,
  buildShadowArmySquad,
  disposeShadowSoldierRig,
  ShadowSoldierRig,
} from './jinwooShadowArmy';
import { calculateMatchXpEarned, computeLevelFromXp } from '../utils/leveling';

const MAXWELL_ELEMENT_ORDER: MaxwellElement[] = ['arcane', 'fire', 'lightning', 'frost', 'void'];

const MAXWELL_ELEMENT_PROFILES: Record<
  MaxwellElement,
  {
    label: string;
    coatHex: string;
    capeHex: string;
    gloveHex: string;
    runeHex: string;
    auraHex: string;
    tracerHex: string;
  }
> = {
  arcane: {
    label: 'ARCANE FORM — -30% MANA COST',
    coatHex: '#2e1065',
    capeHex: '#581c87',
    gloveHex: '#3b0764',
    runeHex: '#c084fc',
    auraHex: '#a855f7',
    tracerHex: '#c084fc',
  },
  fire: {
    label: 'PYRO TRANSMISSION — +35% DMG & BURN IMMUNE',
    coatHex: '#450a0a',
    capeHex: '#991b1b',
    gloveHex: '#7c2d12',
    runeHex: '#fb923c',
    auraHex: '#f97316',
    tracerHex: '#fb923c',
  },
  lightning: {
    label: 'VOLT TRANSMISSION — +38% SPD & RAPID CAST',
    coatHex: '#0c4a6e',
    capeHex: '#0369a1',
    gloveHex: '#164e63',
    runeHex: '#fde047',
    auraHex: '#38bdf8',
    tracerHex: '#38bdf8',
  },
  frost: {
    label: 'FROST TRANSMISSION — CHILL HIT & WARD REGEN',
    coatHex: '#083344',
    capeHex: '#155e75',
    gloveHex: '#0e7490',
    runeHex: '#a5f3fc',
    auraHex: '#22d3ee',
    tracerHex: '#67e8f9',
  },
  void: {
    label: 'VOID TRANSMISSION — +45% DMG & LIFESTEAL',
    coatHex: '#09090b',
    capeHex: '#4c0519',
    gloveHex: '#3b0764',
    runeHex: '#f43f5e',
    auraHex: '#e11d48',
    tracerHex: '#f43f5e',
  },
};

export interface CombatEngineCallbacks {
  onHealthChanged: (health: number, armor: number) => void;
  onAmmoChanged: (current: number, reserve: number) => void;
  onWeaponChanged: (weapon: WeaponData) => void;
  onKillFeed: (entry: KillFeedEntry) => void;
  onScoresUpdated: (scores: CombatantScore[]) => void;
  onMatchOver: (winner: string, isPlayerWinner: boolean) => void;
  onMatchOverWithStats?: (stats: EndOfMatchStats) => void;
  onHitmarker: (isHeadshot: boolean, damage: number) => void;
  onPowerUpActive: (type: string, duration: number) => void;
  onKiChanged?: (energy: number) => void;
  onStaggerChanged?: (stagger: number, isStaggered: boolean) => void;
  onFlightChanged?: (flying: boolean) => void;
  onThermalOverloadChanged?: (active: boolean) => void;
  onElementChanged?: (element: MaxwellElement) => void;
  onSkinChanged?: (skinId: string, skinName: string) => void;
  onKillScorePopup?: (popup: KillScorePopupData) => void;
  onAbilityUsed?: (countDelta: number) => void;
  onDamageDealt?: (amount: number) => void;
  onTrainingEvent?: (event: 'shielded_hit' | 'world_repaired') => void;
  onUltimateCinematicChanged?: (state: CinematicUltimateBannerState | null) => void;
  onDualUltimateClashChanged?: (state: DualUltimateClashHudState | null) => void;
  onDuelOpponentChanged?: (status: DuelOpponentStatus | null) => void;
}

export class CombatEngine {
  public renderer: THREE.WebGLRenderer;
  public scene: THREE.Scene;
  public camera: THREE.PerspectiveCamera;
  private container: HTMLElement;
  private isSoftwareGl: boolean = false;
  private animFrameId: number = 0;
  private swFrameTimeout: number | null = null;
  private isDisposed: boolean = false;
  private clock: THREE.Clock;

  // Active Map & Environment
  private activeMap: ArenaMap;
  private builtMap: BuiltMap | null = null;

  // Player State
  public playerPos: THREE.Vector3 = new THREE.Vector3(0, 1.7, 0);
  public playerVelocity: THREE.Vector3 = new THREE.Vector3();
  public playerYaw: number = 0;
  public playerPitch: number = 0;
  public isGrounded: boolean = true;
  public isCrouched: boolean = false;
  public isADS: boolean = false;
  public isReloading: boolean = false;
  public isFiring: boolean = false;
  public isSprinting: boolean = false;
  public health: number = 100;
  public armor: number = 50;
  public kills: number = 0;
  public deaths: number = 0;
  public streak: number = 0;
  public highestStreak: number = 0;
  public totalDamage: number = 0;
  public headshots: number = 0;
  public shotsFired: number = 0;
  public shotsHit: number = 0;
  public powerUpsCollected: number = 0;
  public abilitiesUsed: number = 0;
  private lastReportedAbilitiesUsed: number = 0;
  public matchStartTime: number = Date.now();
  private killIdCounter: number = 0;
  private startingXp: number = 0;
  public kiEnergy: number = 100;
  public isKiCharging: boolean = false;
  public currentMagicElement: MaxwellElement = 'arcane';
  private frostArmorAccum: number = 0;
  private activeSkinOverrideId: string | null = null;
  public operator: OperatorData;
  public weapons: WeaponData[];
  public activeWeaponIndex: number = 0;
  private weaponMesh: THREE.Group | null = null;
  private muzzleFlashLight: THREE.PointLight | null = null;
  private ultimateActionLight: THREE.PointLight | null = null;
  private lastFireTime: number = 0;
  private reloadEndTime: number = 0;

  // Superman Mechanics: Flight, Super-Speed Dash, Stagger Resistance, Thermal Overload
  public isFlying: boolean = false;
  public isThermalOverload: boolean = false;
  private thermalOverloadTimer: number = 0;
  private thermalTickAccum: number = 0;
  private thermalScorchAccum: number = 0;
  public staggerResistance: number = 100;
  public isStaggered: boolean = false;
  private staggerRecoverTimer: number = 0;
  private staggerDelayTimer: number = 0;
  private superDashTimer: number = 0;
  private superDashDir: THREE.Vector3 = new THREE.Vector3();
  private wasFastFlight: boolean = false;
  private dashTrails: Array<{ mesh: THREE.Mesh; life: number }> = [];
  private thermalBeamsGroup: THREE.Group | null = null;
  private thermalLeftSheath: THREE.Mesh | null = null;
  private thermalRightSheath: THREE.Mesh | null = null;
  private thermalLeftCore: THREE.Mesh | null = null;
  private thermalRightCore: THREE.Mesh | null = null;
  private thermalImpactLight: THREE.PointLight | null = null;
  private snappedFloraIds: Set<string> = new Set();
  private fartPropulsionTimer: number = 0;
  private fartPuffAccum: number = 0;
  private landingDip: number = 0;
  private fartClouds: Array<{ mesh: THREE.Group; vel: THREE.Vector3; life: number; maxLife: number }> = [];

  // Recoil & Sway
  private recoilPitch: number = 0;
  private recoilYaw: number = 0;
  private swayOffset: THREE.Vector3 = new THREE.Vector3();

  // Active Power-Ups on Player
  public quadDamageTimer: number = 0;
  public speedBoostTimer: number = 0;

  // 3D Power-Up Pickups in World
  private powerUps: PowerUpInstance[] = [];
  private powerUpMeshes: Map<string, THREE.Group> = new Map();

  // Bots
  private bots: Array<{
    id: string;
    name: string;
    team: 'red' | 'blue';
    pos: THREE.Vector3;
    rotY: number;
    health: number;
    maxHealth: number;
    armor: number;
    ultCharge: number;
    ultWindowTimer: number;
    mesh: THREE.Group;
    target: THREE.Vector3 | null;
    state: 'patrol' | 'hunt' | 'attack';
    lastShotTime: number;
    isAlive: boolean;
    respawnTimer: number;
    frozenTimer: number;
    kills: number;
    deaths: number;
    isWitch: boolean;
    nextSpell: 'fire' | 'water';
    castAnimTimer: number;
  }> = [];

  // Bullets, Homing Cinema Punches, Witch Elemental Spells & Visual FX
  private bulletTracers: Array<{
    line: THREE.Object3D;
    origin: THREE.Vector3;
    direction: THREE.Vector3;
    distance: number;
    progress: number;
    speed?: number;
    isBotAttack?: boolean;
    attackerName?: string;
    weaponName?: string;
    damageKind?: 'normal' | 'skill' | 'ultimate' | 'clash_win';
    targetBotId?: string;
    targetLockPos?: THREE.Vector3;
    evadeRadius?: number;
    homingActive?: boolean;
    homingBroken?: boolean;
    pendingDamage?: number;
    isHeadshot?: boolean;
    saitamaTier?: number;
    applyFrost?: boolean;
    applyVoidHeal?: boolean;
    mistAccum?: number;
    mistColor?: string;
    smokeColor?: string;
    waveColor?: string;
    secondaryColor?: string;
    lightningTrail?: boolean;
    lightningColor?: string;
    spinBullet?: boolean;
    cinemaScale?: number;
    age?: number;
    maxAge?: number;
  }> = [];

  private witchSpells: Array<{
    mesh: THREE.Group;
    element: 'fire' | 'water';
    pos: THREE.Vector3;
    vel: THREE.Vector3;
    life: number;
    attackerName: string;
  }> = [];

  private playerBurnTimer: number = 0;
  private burnTickAccum: number = 0;
  private playerBurnAttacker: string = 'Fire Witch';
  private playerWaterSlowTimer: number = 0;

  // Realism FX: Camera shake, impact particles, footsteps, atmospheric effects
  private screenShake: number = 0;
  private damageFlinch: number = 0;
  private footstepAccumulator: number = 0;
  private footstepSide: number = 1;
  private lastHeartbeatTime: number = 0;
  private wasGrounded: boolean = true;
  private sunLight: THREE.DirectionalLight | null = null;
  private hemiLight: THREE.HemisphereLight | null = null;
  private worldSimulator: ArcanumDynamicWorldSimulator | null = null;
  private cinemaMistManager: CinemaMistManager | null = null;

  // Third-person Character Avatar & Action Timers
  public isThirdPerson: boolean = true;
  private playerMesh: THREE.Group | null = null;
  private meshFacingYaw: number = 0;
  private slideTimer: number = 0;
  private slideDir: THREE.Vector3 = new THREE.Vector3();
  private kickTimer: number = 0;
  private punchAnimTimer: number = 0;
  private saitamaUltimateFaceTimer: number = 0;
  private saitamaHitFaceTimer: number = 0;
  private ultimateCinematic: UltimateCinematicSession | null = null;
  private activeFlowingAura: FlowingAuraInstance | null = null;
  private deferredVictoryPending: boolean = false;
  private shadowArmy: {
    soldiers: ShadowSoldierRig[];
    remainingSec: number;
    durationSec: number;
    elapsedSec: number;
  } | null = null;

  // Match State
  private gameMode: GameMode;
  private settings: GameSettings;
  public callbacks: CombatEngineCallbacks;
  private matchTimer: number = 300; // 5 minutes
  private killGoal: number = 25;
  private isMatchRunning: boolean = true;
  private isTraining: boolean = false;
  private lastTrainingShieldTime: number = 0;
  private roomCode: string | null = null;
  private unsubClashNet: (() => void) | null = null;
  private duelUiAccum: number = 0;
  private thermalDuelDamageCap: number = 0;

  // Input state
  public moveInput = { x: 0, y: 0 };
  public lookInput = { x: 0, y: 0 };
  public lookDelta = { x: 0, y: 0 };
  public operatorName: string = 'Saitama';

  constructor(
    container: HTMLElement,
    map: ArenaMap,
    operator: OperatorData,
    weapons: WeaponData[],
    mode: GameMode,
    settings: GameSettings,
    callbacks: CombatEngineCallbacks,
    matchConfig?: MatchLaunchConfig
  ) {
    this.container = container;
    this.activeMap = map;
    this.operator = operator;
    this.operatorName = operator.name;
    this.weapons = JSON.parse(JSON.stringify(weapons)); // clone
    this.gameMode = mode;
    this.isTraining = Boolean(matchConfig?.isTraining);
    this.startingXp = Math.max(0, Math.floor(Number(matchConfig?.startingXp) || 0));
    this.killGoal = this.isTraining ? 999 : mode === 'duel_1v1' ? 3 : 20;
    if (this.gameMode === 'duel_1v1') {
      this.armor = 0;
    }
    this.roomCode = matchConfig?.roomCode || multiplayerClient.getLatestRoom()?.roomCode || null;
    this.settings = settings;
    this.callbacks = callbacks;
    this.clock = new THREE.Clock();

    this.unsubClashNet = multiplayerClient.subscribeClash((ev: ClashNetworkEvent) => {
      this.handleNetworkClashEvent(ev);
    });

    // 1. Detect Software WebGL
    this.isSoftwareGl = (() => {
      const gl = document.createElement('canvas').getContext('webgl2');
      if (!gl) return true;
      const ext = gl.getExtension('WEBGL_debug_renderer_info');
      const param = ext ? ext.UNMASKED_RENDERER_WEBGL : gl.RENDERER;
      const gpu = String(gl.getParameter(param));
      gl.getExtension('WEBGL_lose_context')?.loseContext();
      return /SwiftShader|llvmpipe|softpipe|Software|Basic Render/i.test(gpu);
    })();

    // 2. Initialize WebGLRenderer
    this.renderer = new THREE.WebGLRenderer({
      antialias: !this.isSoftwareGl && settings.graphicsQuality !== 'low',
      powerPreference: 'high-performance',
      alpha: false,
    });
    this.renderer.setSize(container.clientWidth, container.clientHeight);
    this.renderer.setPixelRatio(this.isSoftwareGl ? 1 : Math.min(window.devicePixelRatio, 2));
    this.renderer.outputColorSpace = THREE.SRGBColorSpace;
    this.renderer.toneMapping = THREE.ACESFilmicToneMapping;
    this.renderer.toneMappingExposure = 1.15;
    this.renderer.shadowMap.enabled = !this.isSoftwareGl && settings.shadows;
    this.renderer.shadowMap.type = THREE.PCFSoftShadowMap;

    container.appendChild(this.renderer.domElement);

    // 3. Scene & Camera
    this.scene = new THREE.Scene();
    this.scene.background = new THREE.Color(map.skyColor);
    this.scene.fog = new THREE.FogExp2(map.fogColor, map.fogDensity);

    const initFov = THREE.MathUtils.clamp(settings.cameraFov ?? 54, 40, 95);
    this.camera = new THREE.PerspectiveCamera(
      initFov,
      container.clientWidth / container.clientHeight,
      0.05,
      300
    );
    this.scene.add(this.camera);

    // 4. Calibrated Studio Environment Reflection (subdued so shadows & normal relief stay crisp)
    try {
      const pmremGenerator = new THREE.PMREMGenerator(this.renderer);
      this.scene.environment = pmremGenerator.fromScene(new RoomEnvironment(), 0.04).texture;
      this.scene.environmentIntensity = 0.34;
      pmremGenerator.dispose();
    } catch {
      // Ignored if environment generator fails
    }

    // 5. Lighting Rig
    this.setupLighting();

    // 6. Build Arena Geometry
    this.builtMap = buildArenaMap(map);
    this.scene.add(this.builtMap.group);

    // 6B. Initialize ARCANUM_DYNAMIC_WORLD_SIMULATOR
    if (this.sunLight && this.hemiLight) {
      this.worldSimulator = new ArcanumDynamicWorldSimulator(
        this.scene,
        map,
        this.builtMap.groundMesh,
        this.builtMap.groundSegments,
        this.sunLight,
        this.hemiLight,
        this.builtMap.flora,
        this.isSoftwareGl
      );
      // Enable self-repair for every world/match automatically
      this.worldSimulator.setSelfRepairMode(true, () => {
        if (this.isTraining) {
          this.callbacks.onTrainingEvent?.('world_repaired');
        }
      });
    }

    // 6C. Initialize Cinema Mist & Omni-Directional Punch FX Manager
    this.cinemaMistManager = new CinemaMistManager(this.scene);

    // 7. Setup Power-Up Pickups
    this.setupPowerUps();

    // 8. Setup First-Person Handheld Weapon & Third-Person Player Avatar
    this.setupFirstPersonWeapon();
    this.setupPlayerAvatar();

    // 9. Spawn Bots (1 rival in 1v1 Match; 2+ rivals in Free-For-All)
    this.setupBots(operator, matchConfig);

    // 10. Position Player at Spawn (preserving elevated spawn Y + eye height and clearing any overlapping props)
    const spawn = this.builtMap.spawnPoints[0] || new THREE.Vector3(0, 0, 0);
    const spawnTerrainY = this.worldSimulator ? this.worldSimulator.getGroundHeightAt(spawn.x, spawn.z) : 0;
    const spawnFeetY = Math.max(spawn.y, spawnTerrainY);
    this.playerPos.set(spawn.x, spawnFeetY + this.getEyeHeightOffset(), spawn.z);
    this.resolvePlayerCollision(spawnFeetY, null);
    this.updateThirdPersonCamera(0);

    // Initial state trigger
    this.callbacks.onHealthChanged(this.health, this.armor);
    this.callbacks.onStaggerChanged?.(this.staggerResistance, this.isStaggered);
    if (this.operator.id === 'maxwell_shodron') {
      this.callbacks.onElementChanged?.(this.currentMagicElement);
    }
    const curWep = this.getCurrentWeapon();
    this.callbacks.onAmmoChanged(curWep.currentAmmo, curWep.reserveAmmo);
    this.callbacks.onWeaponChanged(curWep);
    this.updateScoresList();

    // Pre-compile scene & shader programs to eliminate first-shot frame hitches
    try {
      this.renderer.compile(this.scene, this.camera);
    } catch {
      // Safe fallback if driver blocks eager compile
    }

    // 11. Start Loop & Custom Arena Soundtrack
    this.tick = this.tick.bind(this);
    this.tick();

    soundEngine.setVolumes(settings.masterVolume, settings.sfxVolume, settings.musicVolume);
    soundEngine.setUltimateVoicesEnabled(settings.ultimateVoices ?? true);
    soundEngine.setMusicTrackPreference(settings.musicTrack ?? 'auto', map.theme);
    soundEngine.startMatchMusic(map.theme);
    soundEngine.playAnnouncer('match_start');
    soundEngine.prefetchHeroVoices(this.operator.id);
  }

  private setupLighting() {
    const { lightingPreset } = this.activeMap;

    // Subdued Hemisphere light so shadows keep rich depth & cloth folds pop
    const hemiLight = new THREE.HemisphereLight(
      lightingPreset.hemiSky,
      lightingPreset.hemiGround,
      0.42
    );
    this.hemiLight = hemiLight;
    this.scene.add(hemiLight);

    // Key directional sun light with tight high-resolution shadow frustum
    const dirLight = new THREE.DirectionalLight(lightingPreset.sunColor, lightingPreset.sunIntensity * 1.22);
    dirLight.position.set(
      lightingPreset.sunPosition[0],
      lightingPreset.sunPosition[1],
      lightingPreset.sunPosition[2]
    );

    if (!this.isSoftwareGl && this.settings.shadows) {
      dirLight.castShadow = true;
      dirLight.shadow.mapSize.width = 2048;
      dirLight.shadow.mapSize.height = 2048;
      dirLight.shadow.camera.near = 1;
      dirLight.shadow.camera.far = 95;
      const d = 12;
      dirLight.shadow.camera.left = -d;
      dirLight.shadow.camera.right = d;
      dirLight.shadow.camera.top = d;
      dirLight.shadow.camera.bottom = -d;
      dirLight.shadow.bias = -0.0003;
      dirLight.shadow.normalBias = 0.012;
      dirLight.shadow.radius = 2.0;
    }
    this.sunLight = dirLight;
    this.scene.add(dirLight);
    this.scene.add(dirLight.target);

    // Cool twilight rim light separating cape, cranium, and shoulders from dark concrete
    const rimFill = new THREE.DirectionalLight('#93c5fd', 0.78);
    rimFill.position.set(-lightingPreset.sunPosition[0] * 0.7, 16, -lightingPreset.sunPosition[2] * 0.7);
    this.scene.add(rimFill);

    // Minimal ambient floor bounce
    const amb = new THREE.AmbientLight('#ffffff', 0.08);
    this.scene.add(amb);
  }

  private setupFirstPersonWeapon() {
    if (this.weaponMesh) {
      this.camera.remove(this.weaponMesh);
    }

    const curWep = this.getCurrentWeapon();
    this.weaponMesh = createWeaponMesh(curWep);
    
    // Position weapon in lower-right first person perspective (hidden while third-person avatar active)
    this.weaponMesh.position.set(0.24, -0.22, -0.45);
    this.weaponMesh.rotation.set(0.04, -0.08, 0);
    this.weaponMesh.visible = !this.isThirdPerson;
    this.camera.add(this.weaponMesh);

    // Muzzle flash light
    this.muzzleFlashLight = new THREE.PointLight('#fef08a', 0, 8);
    this.muzzleFlashLight.position.set(0.24, -0.18, -0.85);
    this.camera.add(this.muzzleFlashLight);

    // Dynamic world light for realistic cinematic ultimate illumination
    if (!this.ultimateActionLight) {
      this.ultimateActionLight = new THREE.PointLight('#ffffff', 0, 38, 1.4);
      this.scene.add(this.ultimateActionLight);
    }
  }

  public getSaitamaTerraTier(): 0 | 1 | 2 | 3 | 4 | 5 {
    if (this.operator.id !== 'saitama') return 0;
    const id = this.activeSkinOverrideId || this.operator.selectedSkinId || '';
    if (id.includes('terra5')) return 5;
    if (id.includes('terra4')) return 4;
    if (id.includes('terra3')) return 3;
    if (id.includes('terra2')) return 2;
    if (id.includes('terra1')) return 1;
    return 0;
  }

  public getIsTraining(): boolean {
    return this.isTraining;
  }

  private setupPlayerAvatar() {
    if (this.playerMesh) {
      this.scene.remove(this.playerMesh);
    }
    const targetSkinId = this.activeSkinOverrideId || this.operator.selectedSkinId;
    const requested = this.operator.skins.find(s => s.id === targetSkinId);
    const selectedSkin =
      requested && !requested.isLocked
        ? requested
        : this.operator.skins.find(s => !s.isLocked) || this.operator.skins[0];
    if (this.operator.id === 'maxwell_shodron') {
      if (selectedSkin.camoPattern === 'maxwell_fire') this.currentMagicElement = 'fire';
      else if (selectedSkin.camoPattern === 'maxwell_lightning') this.currentMagicElement = 'lightning';
      else if (selectedSkin.camoPattern === 'maxwell_frost') this.currentMagicElement = 'frost';
      else if (
        selectedSkin.camoPattern === 'maxwell_void' ||
        selectedSkin.camoPattern === 'maxwell_blood_moon'
      ) {
        this.currentMagicElement = 'void';
      } else {
        this.currentMagicElement = 'arcane';
      }
    }
    this.playerMesh = createOperatorMesh(selectedSkin, this.getCurrentWeapon());
    this.playerMesh.visible = this.isThirdPerson;
    this.scene.add(this.playerMesh);
    if (this.operator.id === 'maxwell_shodron') {
      this.applyMaxwellElementAppearance();
    }
    this.callbacks.onSkinChanged?.(selectedSkin.id, selectedSkin.name);
  }

  public transformNextForm() {
    if (!this.isMatchRunning) return;
    // Mid-match transformations are disabled — players stay in their equipped pre-match form/skin.
    this.callbacks.onPowerUpActive('TRANSFORMATIONS LOCKED IN-MATCH — EQUIP IN OPERATORS!', 2.2);
  }

  private triggerFlowingAura(camoPattern: string, auraHex?: string, duration = 5.0) {
    if (this.activeFlowingAura) {
      disposeFlowingAura(this.activeFlowingAura);
      this.activeFlowingAura = null;
    }
    if (!this.playerMesh) return;
    const palette = resolveAuraPalette(camoPattern, auraHex);
    const aura = createFlowingAura(palette, duration);
    this.playerMesh.add(aura.group);
    this.activeFlowingAura = aura;
  }

  private transformJaisIntoPower(skinId: string, powerLabel: string, accentHex: string) {
    if (this.operator.id !== 'silvester_jais') return;
    // Keep pre-match skin locked; trigger ability aura, sigil, and voice FX only
    soundEngine.playFormTransform();
    soundEngine.playHeroTransformVoice(this.operator.id);
    this.triggerFlowingAura(skinId, accentHex, 5.0);
    this.screenShake = Math.max(this.screenShake, 0.55);
    const groundY = this.worldSimulator ? this.worldSimulator.getGroundHeightAt(this.playerPos.x, this.playerPos.z) : 0;
    this.spawnSigilRing(new THREE.Vector3(this.playerPos.x, groundY + 0.3, this.playerPos.z), accentHex, 14, 460);
    this.callbacks.onPowerUpActive(`POWER ACTIVE: ${powerLabel.toUpperCase()}!`, 2.6);
  }

  private tryPlayHeroUltimateCinematic(cfg: {
    title: string;
    subtitle: string;
    accentColor: string;
    secondaryColor: string;
    regenColor?: string;
    voiceKey?: string;
    tier?: number;
    useFist?: boolean;
    style?: UltimateCinematicStyle;
    duration?: number;
    aimDir?: THREE.Vector3;
  }): boolean {
    if (!this.isMatchRunning || this.ultimateCinematic?.active) return false;
    if (this.tryTriggerDuelClashOnUlt(cfg.accentColor)) return true;
    // Hard Batch 1 allowlist: all 32 unfinished heroes run clean instant attacks (never Saitama's clone)
    if (!isCinematicHeroEnabled(this.operator.id)) return false;
    this.startUltimateCinematic({
      title: cfg.title,
      subtitle: cfg.subtitle,
      accentColor: cfg.accentColor,
      secondaryColor: cfg.secondaryColor,
      regenColor: cfg.regenColor || '#34d399',
      voiceKey: cfg.voiceKey || 'super',
      tier: cfg.tier ?? 0,
      useFist: cfg.useFist ?? isFistStyleAttack(this.operator.id, this.getCurrentWeapon()),
      style: cfg.style,
      duration: cfg.duration,
      aimDir: cfg.aimDir,
    });
    return true;
  }

  private applyMaxwellElementAppearance() {
    const mats = this.playerMesh?.userData?.maxwellMats as
      | {
          coatMat?: THREE.MeshStandardMaterial;
          capeMat?: THREE.MeshStandardMaterial;
          runeGlowMat?: THREE.MeshStandardMaterial;
          gloveMat?: THREE.MeshStandardMaterial;
          auraMat?: THREE.MeshBasicMaterial;
        }
      | undefined;
    if (!mats) return;
    const p = MAXWELL_ELEMENT_PROFILES[this.currentMagicElement];
    mats.coatMat?.color.set(p.coatHex);
    mats.capeMat?.color.set(p.capeHex);
    mats.gloveMat?.color.set(p.gloveHex);
    if (mats.runeGlowMat) {
      mats.runeGlowMat.color.set(p.runeHex);
      mats.runeGlowMat.emissive.set(p.runeHex);
    }
    if (mats.auraMat) {
      mats.auraMat.color.set(p.auraHex);
    }
  }

  public transmuteElement(target?: MaxwellElement) {
    if (!this.isMatchRunning || this.operator.id !== 'maxwell_shodron') return;
    let next: MaxwellElement;
    if (target) {
      if (target === this.currentMagicElement) return;
      next = target;
    } else {
      const idx = MAXWELL_ELEMENT_ORDER.indexOf(this.currentMagicElement);
      next = MAXWELL_ELEMENT_ORDER[(idx + 1) % MAXWELL_ELEMENT_ORDER.length];
    }

    this.currentMagicElement = next;
    this.abilitiesUsed += 1;
    this.applyMaxwellElementAppearance();
    soundEngine.playElementTransmission(next);

    const profile = MAXWELL_ELEMENT_PROFILES[next];
    const footOrigin = this.playerPos.clone().add(new THREE.Vector3(0, -1.0, 0));
    this.spawnSigilRing(footOrigin, profile.tracerHex, 4.4, 420);
    this.spawnSigilRing(footOrigin.clone().add(new THREE.Vector3(0, 0.35, 0)), profile.runeHex, 3.0, 340);
    this.screenShake = Math.max(this.screenShake, 0.36);

    if (next === 'fire') this.playerBurnTimer = 0;
    if (next === 'frost') this.playerWaterSlowTimer = 0;

    this.callbacks.onElementChanged?.(next);
    this.callbacks.onPowerUpActive(profile.label, 2.2);
  }

  public setThirdPerson(enabled: boolean) {
    this.isThirdPerson = enabled;
    if (this.playerMesh) this.playerMesh.visible = enabled;
    if (this.weaponMesh) this.weaponMesh.visible = !enabled;
  }

  public updateSettings(next: GameSettings) {
    this.settings = next;
    if (this.sunLight && !this.isSoftwareGl) {
      this.renderer.shadowMap.enabled = next.shadows;
      this.sunLight.castShadow = next.shadows;
    }
    soundEngine.setVolumes(next.masterVolume, next.sfxVolume, next.musicVolume);
    soundEngine.setUltimateVoicesEnabled(next.ultimateVoices ?? true);
    soundEngine.setMusicTrackPreference(next.musicTrack ?? 'auto', this.activeMap.theme);
    if (!this.isADS) {
      const customFov = THREE.MathUtils.clamp(next.cameraFov ?? 54, 40, 95);
      this.camera.fov = this.isThirdPerson ? customFov : Math.max(customFov, 68);
      this.camera.updateProjectionMatrix();
    }
  }

  public getRadarState() {
    return {
      playerX: this.playerPos.x,
      playerZ: this.playerPos.z,
      playerYaw: this.playerYaw,
      mapSize: this.activeMap.mapSize,
      bots: this.bots.map(b => ({
        id: b.id,
        x: b.pos.x,
        z: b.pos.z,
        isAlive: b.isAlive,
      })),
      powerUps: this.powerUps.map(p => ({
        id: p.id,
        x: p.position[0],
        z: p.position[2],
        isAvailable: p.isAvailable,
        type: p.type,
      })),
    };
  }

  private setupPowerUps() {
    this.activeMap.powerUpSpawns.forEach((spawn, idx) => {
      const groundY = this.worldSimulator
        ? this.worldSimulator.getGroundHeightAt(spawn.position[0], spawn.position[2])
        : 0;
      const worldPos: [number, number, number] = [
        spawn.position[0],
        spawn.position[1] + groundY,
        spawn.position[2],
      ];
      const pUp: PowerUpInstance = {
        id: `powerup_${idx}`,
        type: spawn.type,
        position: worldPos,
        name: spawn.type.replace('_', ' ').toUpperCase(),
        duration: spawn.type === 'quad_damage' || spawn.type === 'speed' ? 15 : 0,
        color: spawn.type === 'quad_damage' ? '#a855f7' :
               spawn.type === 'speed' ? '#eab308' :
               spawn.type === 'health' ? '#22c55e' :
               spawn.type === 'armor' ? '#06b6d4' : '#f97316',
        glowColor: spawn.type === 'quad_damage' ? '#c084fc' :
                   spawn.type === 'speed' ? '#fde047' :
                   spawn.type === 'health' ? '#4ade80' :
                   spawn.type === 'armor' ? '#38bdf8' : '#fb923c',
        isAvailable: true,
        respawnTimeRemaining: 0,
        respawnDelay: spawn.respawnDelay,
      };

      const mesh = createPowerUpMesh(pUp.type, pUp.color);
      mesh.position.set(worldPos[0], worldPos[1], worldPos[2]);
      this.scene.add(mesh);

      this.powerUps.push(pUp);
      this.powerUpMeshes.set(pUp.id, mesh);
    });
  }

  private setupBots(playerOperator: OperatorData, matchConfig?: MatchLaunchConfig) {
    const isDuel = this.gameMode === 'duel_1v1';
    const isWitches = matchConfig?.enemyType === 'witches' || (!matchConfig?.isRanked && matchConfig?.enemyType !== 'operators');
    const desiredTotal = isDuel
      ? 2
      : Math.max(3, matchConfig?.totalCombatants ?? 5);
    const botCount = Math.max(1, desiredTotal - 1);
    const defaultNames = isWitches
      ? ['Ignis_Witch', 'Aqua_Sorceress', 'Pyro_Hex', 'Tide_Siren', 'Ember_Coven', 'Frost_Witch', 'Cinder_Mage']
      : ['Viper_07', 'Ghost_K9', 'ShadowReaper', 'Apex_Sniper', 'NightStalker', 'Kal_El_Prime', 'Kakarot_Ultra'];
    const opponentNames = matchConfig?.opponentNames || [];
    const dummyWeapon = this.weapons[0];

    for (let i = 0; i < botCount; i++) {
      const spawnIdx = (i + 1) % (this.builtMap?.spawnPoints.length || 1);
      const spawn = this.builtMap?.spawnPoints[spawnIdx] || new THREE.Vector3(0, 0, 0);

      let botMesh: THREE.Group;
      if (isWitches) {
        botMesh = createWitchMesh(i);
      } else {
        const botSkin = playerOperator.skins[i % playerOperator.skins.length];
        botMesh = createOperatorMesh(botSkin, dummyWeapon);
      }
      botMesh.position.copy(spawn);
      this.scene.add(botMesh);

      this.bots.push({
        id: `bot_${i}`,
        name: opponentNames[i] || defaultNames[i % defaultNames.length],
        team: isDuel ? 'red' : i % 2 === 0 ? 'red' : 'blue',
        pos: spawn.clone(),
        rotY: Math.random() * Math.PI * 2,
        health: isDuel ? 100 : isWitches ? 120 : 100,
        maxHealth: isDuel ? 100 : isWitches ? 120 : 100,
        armor: isDuel ? 0 : isWitches ? 30 : 25,
        ultCharge: isDuel ? 50 : 0,
        ultWindowTimer: 0,
        mesh: botMesh,
        target: null,
        state: 'patrol',
        lastShotTime: 0,
        isAlive: true,
        respawnTimer: 0,
        frozenTimer: 0,
        kills: 0,
        deaths: 0,
        isWitch: isWitches,
        nextSpell: i % 2 === 0 ? 'fire' : 'water',
        castAnimTimer: 0,
      });
    }
    this.emitDuelOpponentStatus();
  }

  public getCurrentWeapon(): WeaponData {
    return this.weapons[this.activeWeaponIndex];
  }

  public getMatchTimeRemaining(): number {
    return Math.max(0, Math.ceil(this.matchTimer));
  }

  public getKillGoal(): number {
    return this.killGoal;
  }

  public switchWeapon(index?: number) {
    if (this.isReloading) return;
    if (index !== undefined) {
      this.activeWeaponIndex = index % this.weapons.length;
    } else {
      this.activeWeaponIndex = (this.activeWeaponIndex + 1) % this.weapons.length;
    }

    const cur = this.getCurrentWeapon();
    this.setupFirstPersonWeapon();
    this.setupPlayerAvatar();
    soundEngine.playUIClick('tab');
    this.callbacks.onWeaponChanged(cur);
    this.callbacks.onAmmoChanged(cur.currentAmmo, cur.reserveAmmo);
  }

  public reload() {
    const cur = this.getCurrentWeapon();
    if (this.isReloading || cur.currentAmmo === cur.magSize || cur.reserveAmmo <= 0) return;

    this.isReloading = true;
    this.reloadEndTime = this.clock.getElapsedTime() + cur.reloadTime;
    soundEngine.playReload('mag_out');

    setTimeout(() => {
      if (this.isReloading) soundEngine.playReload('mag_in');
    }, (cur.reloadTime * 1000) * 0.45);

    setTimeout(() => {
      if (this.isReloading) soundEngine.playReload('bolt');
    }, (cur.reloadTime * 1000) * 0.85);
  }

  public setADS(ads: boolean) {
    this.isADS = ads;
    soundEngine.playUIClick('tab');
  }

  public startFiring() {
    this.isFiring = true;
  }

  public stopFiring() {
    this.isFiring = false;
  }

  public jump() {
    const isMoon = this.activeMap.theme === 'the_moon';
    if (this.isFlying) {
      this.playerVelocity.y = isMoon ? 8.6 : 7.2;
      this.isGrounded = false;
      if (this.operator.id === 'saitama') {
        this.spawnSeriousFartCloud(false);
      }
      return;
    }
    if (this.isGrounded) {
      this.playerVelocity.y = isMoon ? 9.4 : 7.8;
      this.isGrounded = false;
      this.slideTimer = 0;
      this.worldSimulator?.spawnFootstepDust(this.playerPos, isMoon ? 1.5 : 1.1);
    }
  }

  public triggerSlide() {
    if (!this.isMatchRunning || this.slideTimer > 0.1) return;
    if (this.isFlying) {
      if (this.operator.id === 'saitama') {
        // Mid-flight Serious Fart Turbo Boost!
        const forward = new THREE.Vector3();
        this.camera.getWorldDirection(forward);
        if (forward.lengthSq() < 1e-4) forward.set(0, 0, -1);
        forward.normalize();
        this.superDashDir.copy(forward);
        this.superDashTimer = 0.34;
        this.fartPropulsionTimer = Math.max(this.fartPropulsionTimer, 0.9);
        this.screenShake = Math.max(this.screenShake, 0.45);
        soundEngine.playSeriousFartPropulsion(true);
        this.spawnSeriousFartCloud(true);
        return;
      }
      this.playerVelocity.y = -6.5;
      return;
    }
    const forward = new THREE.Vector3(-Math.sin(this.playerYaw), 0, -Math.cos(this.playerYaw));
    const right = new THREE.Vector3(Math.cos(this.playerYaw), 0, -Math.sin(this.playerYaw));
    const moveDir = new THREE.Vector3()
      .addScaledVector(forward, this.moveInput.y)
      .addScaledVector(right, this.moveInput.x);

    if (moveDir.lengthSq() > 0.01) {
      moveDir.normalize();
    } else {
      moveDir.copy(forward);
    }

    this.slideDir.copy(moveDir);
    this.slideTimer = 0.48;
    this.playerVelocity.x = moveDir.x * 16.5;
    this.playerVelocity.z = moveDir.z * 16.5;
    soundEngine.playFootstep();
    this.worldSimulator?.spawnFootstepDust(this.playerPos, 1.6);
  }

  public triggerKick() {
    if (!this.isMatchRunning || this.kickTimer > 0.15) return;
    this.kickTimer = 0.38;
    const saitamaTier = this.getSaitamaTerraTier();
    this.screenShake = Math.max(this.screenShake, 0.55 + saitamaTier * 0.08);
    if (this.operator.id === 'dre_titan') {
      soundEngine.playDreBass(false);
    } else if (this.operator.id === 'zenitsu_agatsuma') {
      soundEngine.playZenitsuThunder(false);
    } else if (this.operator.id === 'tanjiro_kamado') {
      soundEngine.playTanjiroBreath(true);
    } else if (this.operator.id === 'muzan_kibutsuji') {
      soundEngine.playMuzanBlood(false);
    } else if (this.operator.id === 'rimuru_tempest') {
      soundEngine.playRimuruMegiddoZap(0);
    } else if (this.operator.id === 'sung_jinwoo') {
      soundEngine.playJinwooShadowSlash(0);
    } else {
      soundEngine.playGunshot(
        this.operator.id === 'superman' || this.operator.id === 'shazam_champion'
          ? 'kryptonian_strike'
          : this.operator.id === 'thor_odinson'
          ? 'mjolnir_strike'
          : 'fist',
        true
      );
    }

    const forward = new THREE.Vector3(-Math.sin(this.playerYaw), 0, -Math.cos(this.playerYaw)).normalize();
    const strikeOrigin = this.playerPos.clone().addScaledVector(forward, 2.2);

    // Medium kinetic shockwave + cone foliage whip + Cinema impact burst
    this.worldSimulator?.onHeavyPunchThrown(
      strikeOrigin,
      forward.clone().multiplyScalar(82 * (1 + saitamaTier * 0.22)),
      2.8 * (1 + saitamaTier * 0.2)
    );
    if (this.settings.cinemaPunchVfx !== false) {
      const kickPalette = getHeroCinemaPalette(
        this.operator.id,
        this.getCurrentWeapon(),
        saitamaTier,
        this.quadDamageTimer > 0
      );
      const kickStyle: CinemaPunchStyle = this.settings.cinemaPunchStyle ?? 'realistic_3d';
      const kickUseMist = kickStyle === 'cinema_mist' || kickStyle === 'both';
      const kickUseRealistic = kickStyle === 'realistic_3d' || kickStyle === 'both';
      this.cinemaMistManager?.spawnImpactBurst(
        strikeOrigin.clone().setY(this.playerPos.y - 0.5),
        kickPalette.waveColor,
        kickPalette.mistColor,
        (this.settings.cinemaPunchScale ?? 1.25) * 1.15,
        true,
        {
          useMist: kickUseMist,
          useShards: kickUseRealistic,
          useLightning: kickUseRealistic && shouldSpawnLightningTrail(this.operator.id, this.getCurrentWeapon().type, this.quadDamageTimer > 0),
          secondaryColor: kickPalette.secondaryWaveColor,
        }
      );
      if (this.operator.id === 'saitama') {
        this.triggerHeroOmniClip(this.findOmniClipTargetCenter(forward, 12), {
          strikeCount: 6,
          radius: 4.5,
          useFists: true,
        });
      }
    }

    const quadMult = this.quadDamageTimer > 0 ? 4 : 1;
    const strongHeroSet = new Set([
      'saitama', 'son_goku', 'superman', 'the_flash', 'green_lantern', 'shazam_champion',
      'thor_odinson', 'silvester_jais', 'the_truth', 'heiliea_valkyrie', 'the_baby',
      'zenitsu_agatsuma', 'tanjiro_kamado', 'muzan_kibutsuji', 'iron_man', 'spider_man',
      'doctor_strange', 'scarlet_witch', 'batman', 'wonder_woman', 'aquaman',
      'rimuru_tempest', 'sung_jinwoo', 'naruto_uzumaki', 'monkey_d_luffy',
      'satoru_gojo', 'yuji_itadori', 'garou_opm', 'anos_voldigoad', 'itachi_uchiha', 'sasuke_uchiha',
    ]);
    const isStrongHero = strongHeroSet.has(this.operator.id);
    const saitamaKickMult =
      this.operator.id === 'saitama' ? [1.0, 1.4, 1.8, 2.3, 2.9, 3.6][saitamaTier] : 1;
    const kickDamage = Math.round(
      (this.operator.id === 'silvester_jais' || this.operator.id === 'anos_voldigoad'
        ? 220
        : isStrongHero
        ? 155
        : 75) *
        quadMult *
        saitamaKickMult
    );

    const kickRange = this.operator.id === 'saitama' ? 5.6 + saitamaTier * 0.5 : 4.8;
    for (const bot of this.bots) {
      if (!bot.isAlive) continue;
      const toBot = bot.pos.clone().sub(this.playerPos);
      toBot.y = 0;
      const dist = toBot.length();
      if (dist < kickRange && (dist < 1.2 || forward.dot(toBot.normalize()) > 0.35)) {
        bot.pos.addScaledVector(forward, this.operator.id === 'saitama' ? 3.2 + saitamaTier * 0.6 : 1.4);
        bot.pos.y += this.operator.id === 'saitama' ? 1.8 : 0.6;
        const applied = this.damageBot(bot, kickDamage, false, 'skill');
        this.totalDamage += applied;
        this.shotsHit += 1;
        soundEngine.playHitmarker(false);
        this.callbacks.onHitmarker(false, applied);
      }
    }
  }

  public toggleCrouch() {
    this.isCrouched = !this.isCrouched;
  }

  private getEffectiveAimRay(spread: number): THREE.Ray {
    const screenCoord = new THREE.Vector2(
      (Math.random() - 0.5) * spread * 2,
      (Math.random() - 0.5) * spread * 2
    );

    if (this.isThirdPerson && (this.settings.cameraPitchOffset ?? 0) < -18) {
      // Overhead / "From Up" / "Sky View": shoot forward along player facing rather than downward into ground
      const aimPitch = THREE.MathUtils.clamp(this.playerPitch * 0.25, -0.35, 0.35);
      const dir = new THREE.Vector3(
        -Math.sin(this.playerYaw) * Math.cos(aimPitch),
        Math.sin(aimPitch),
        -Math.cos(this.playerYaw) * Math.cos(aimPitch)
      );
      dir.x += screenCoord.x * 0.45;
      dir.y += screenCoord.y * 0.35;
      dir.normalize();
      const origin = this.playerPos.clone().add(new THREE.Vector3(0, -0.15, 0));
      return new THREE.Ray(origin, dir);
    }

    const raycaster = new THREE.Raycaster();
    raycaster.setFromCamera(screenCoord, this.camera);
    if (this.isThirdPerson) {
      const camToPlayer = this.camera.position.distanceTo(this.playerPos);
      raycaster.ray.origin.addScaledVector(raycaster.ray.direction, Math.max(0.5, camToPlayer * 0.82));
    }
    return raycaster.ray;
  }

  private findOmniClipTargetCenter(forward: THREE.Vector3, maxRange: number = 28): THREE.Vector3 {
    let bestBot: typeof this.bots[0] | null = null;
    let bestScore = Infinity;
    for (const bot of this.bots) {
      if (!bot.isAlive) continue;
      const toBot = bot.pos.clone().sub(this.playerPos);
      const dist = toBot.length();
      if (dist > maxRange) continue;
      const ang = dist > 0.1 ? forward.angleTo(toBot.normalize()) : 0;
      if (ang > 1.05 && dist > 6) continue;
      const score = ang * 18 + dist * 0.35;
      if (score < bestScore) {
        bestScore = score;
        bestBot = bot;
      }
    }
    if (bestBot) {
      return bestBot.pos.clone();
    }
    const fallback = this.playerPos.clone().addScaledVector(forward, 8.5);
    const groundY = this.worldSimulator ? this.worldSimulator.getGroundHeightAt(fallback.x, fallback.z) : 0;
    fallback.y = Math.max(groundY + 0.4, fallback.y - 0.6);
    return fallback;
  }

  private triggerHeroOmniClip(
    targetCenter: THREE.Vector3,
    options: {
      strikeCount?: number;
      radius?: number;
      isSerious?: boolean;
      useFists?: boolean;
      customWaveColor?: string;
      customFistColor?: string;
    } = {}
  ) {
    if (!this.cinemaMistManager || this.settings.cinemaPunchVfx === false) return;
    const cur = this.getCurrentWeapon();
    const tier = this.getSaitamaTerraTier();
    let palette = getHeroCinemaPalette(this.operator.id, cur, tier, this.quadDamageTimer > 0);
    if (options.customWaveColor || options.customFistColor) {
      palette = {
        ...palette,
        fistColor: options.customFistColor || palette.fistColor,
        waveColor: options.customWaveColor || palette.waveColor,
        mistColor: options.customWaveColor || palette.mistColor,
      };
    }
    this.cinemaMistManager.spawnOmniDirectionalStrikeClip(targetCenter, palette, {
      operatorId: this.operator.id,
      weapon: cur,
      strikeCount: options.strikeCount ?? 10,
      radius: options.radius ?? 5.6,
      userScale: this.settings.cinemaPunchScale ?? 1.25,
      isSerious: options.isSerious ?? false,
      useFists: options.useFists,
      style: this.settings.cinemaPunchStyle ?? 'realistic_3d',
    });
  }

  // Shoot weapon action (78% homing lock-on with 2m slide/move evade + Cinema Edition 3D punches)
  private shoot() {
    const cur = this.getCurrentWeapon();
    if (this.isReloading) return;

    if (cur.currentAmmo <= 0) {
      this.reload();
      return;
    }

    const now = this.clock.getElapsedTime();
    const saitamaTier = this.getSaitamaTerraTier();
    const isLightningMaxwell =
      this.operator.id === 'maxwell_shodron' && this.currentMagicElement === 'lightning';
    const effectiveFireRate =
      cur.fireRate * (isLightningMaxwell ? 1.35 : 1.0) * (1 + saitamaTier * 0.14);
    if (now - this.lastFireTime < 1 / effectiveFireRate) return;

    this.lastFireTime = now;
    cur.currentAmmo -= 1;
    this.shotsFired += 1;
    this.callbacks.onAmmoChanged(cur.currentAmmo, cur.reserveAmmo);

    // Audio
    soundEngine.playGunshot(cur.type, this.quadDamageTimer > 0);

    // Recoil kickback
    const recoilAmount = cur.recoil * (this.isADS ? 0.45 : 1.0);
    this.recoilPitch += recoilAmount;
    this.recoilYaw += (Math.random() - 0.5) * recoilAmount * 0.5;

    // Visual Muzzle Flash & Punch/Fire Swing Animation
    this.punchAnimTimer = 0.22;
    if (this.muzzleFlashLight) {
      this.muzzleFlashLight.intensity = 4.5;
      setTimeout(() => {
        if (this.muzzleFlashLight) this.muzzleFlashLight.intensity = 0;
      }, 50);
    }

    // Weapon kick animation in camera space
    if (this.weaponMesh) {
      this.weaponMesh.position.z = -0.36;
      this.weaponMesh.rotation.x = 0.12;
    }

    const spread = cur.spread * (this.isADS ? 0.2 : 1.0);
    const ray = this.getEffectiveAimRay(spread);

    const tracerStart = this.isThirdPerson
      ? this.playerPos.clone().addScaledVector(ray.direction, 0.75).setY(this.playerPos.y - 0.22)
      : ray.origin.clone();

    // Check nearest obstacle wall hit along ray
    let obstacleHitDist = 75;
    let obstacleHitPoint: THREE.Vector3 | null = null;
    if (this.builtMap) {
      const obsHit = new THREE.Vector3();
      for (const obs of this.builtMap.obstacles) {
        if (ray.intersectBox(obs.box, obsHit)) {
          const d = ray.origin.distanceTo(obsHit);
          if (d < obstacleHitDist) {
            obstacleHitDist = d;
            obstacleHitPoint = obsHit.clone();
          }
        }
      }
    }

    const botTargets = this.bots.filter(b => b.isAlive);
    const damageMultiplier = this.quadDamageTimer > 0 ? 4 : 1;

    // 1. Direct reticle hit check
    let lockedBot: typeof this.bots[0] | null = null;
    let lockPoint: THREE.Vector3 | null = null;
    let directRayHit = false;

    for (const bot of botTargets) {
      const botBox = new THREE.Box3().setFromObject(bot.mesh);
      botBox.expandByScalar(0.26);
      const intersectionPoint = new THREE.Vector3();
      if (ray.intersectBox(botBox, intersectionPoint)) {
        const dist = ray.origin.distanceTo(intersectionPoint);
        if (dist <= obstacleHitDist + 0.15) {
          lockedBot = bot;
          lockPoint = intersectionPoint;
          directRayHit = true;
          break;
        }
      }
    }

    // 2. Generous 78% homing target acquisition inside 32-degree forward attack cone
    const trackingChance = THREE.MathUtils.clamp((this.settings.attackTrackingChance ?? 78) / 100, 0, 1);
    const evadeDist = THREE.MathUtils.clamp(this.settings.dodgeEvadeDistance ?? 2.0, 0.6, 5.0);

    if (!lockedBot && trackingChance > 0) {
      let bestCandidate: typeof this.bots[0] | null = null;
      let bestScore = Infinity;
      for (const bot of botTargets) {
        const center = bot.pos.clone().add(new THREE.Vector3(0, 1.05, 0));
        const toBot = center.clone().sub(ray.origin);
        const dist = toBot.length();
        if (dist > 64) continue;
        const dirToBot = toBot.clone().normalize();
        const angle = ray.direction.angleTo(dirToBot);
        if (angle > 0.56 && dist > 6.0) continue; // ~32 deg cone or close melee proximity
        if (dist > obstacleHitDist + 1.5 && dist > 6.5) continue;

        const score = angle * 18 + dist * 0.04;
        if (score < bestScore) {
          bestScore = score;
          bestCandidate = bot;
        }
      }

      if (bestCandidate && Math.random() < trackingChance) {
        lockedBot = bestCandidate;
        lockPoint = bestCandidate.pos.clone().add(new THREE.Vector3(0, 1.08, 0));
      }
    }

    if (lockedBot && lockPoint) {
      const isHeadshot = directRayHit
        ? lockPoint.y > lockedBot.pos.y + 1.42
        : Math.random() < 0.24;
      if (isHeadshot) this.headshots += 1;

      const elementDmgMult =
        this.operator.id === 'maxwell_shodron'
          ? this.currentMagicElement === 'void'
            ? 1.45
            : this.currentMagicElement === 'fire'
            ? 1.35
            : 1.0
          : 1.0;
      const saitamaTierMult =
        this.operator.id === 'saitama' ? [1.2, 1.6, 2.2, 3.0, 4.2, 6.0][saitamaTier] : 1.0;
      const baseDmg = cur.damage * (isHeadshot ? 1.75 : 1.0) * elementDmgMult * saitamaTierMult;
      const finalDmg = Math.round(baseDmg * damageMultiplier);

      // Nimble AI enemies occasionally attempt a quick 2.25m sidestep so evade counterplay is visible
      if (!directRayHit && lockedBot.frozenTimer <= 0 && Math.random() < 0.16) {
        const toPlayer = this.playerPos.clone().sub(lockedBot.pos).setY(0).normalize();
        const sidestep = new THREE.Vector3(-toPlayer.z, 0, toPlayer.x).multiplyScalar(
          Math.random() < 0.5 ? 2.25 : -2.25
        );
        lockedBot.pos.add(sidestep);
      }

      const isFist = isFistStyleAttack(this.operator.id, cur);
      const projSpeed =
        this.operator.id === 'saitama'
          ? 52 + saitamaTier * 6
          : isFist
          ? 54
          : 78;

      this.createBulletTracer(tracerStart, lockPoint, {
        targetBotId: lockedBot.id,
        targetLockPos: lockedBot.pos.clone(),
        evadeRadius: evadeDist,
        homingActive: true,
        pendingDamage: finalDmg,
        damageKind: 'normal',
        isHeadshot,
        saitamaTier,
        applyFrost: this.operator.id === 'maxwell_shodron' && this.currentMagicElement === 'frost',
        applyVoidHeal: this.operator.id === 'maxwell_shodron' && this.currentMagicElement === 'void',
        speed: projSpeed,
      });

      // Saitama Cinema Multi-Angle Flank Punches on rapid/heavy strikes
      if (
        this.operator.id === 'saitama' &&
        (cur.id === 'saitama_consecutive' ||
          cur.id === 'saitama_afterimage' ||
          cur.id === 'saitama_serious' ||
          this.shotsFired % 3 === 0)
      ) {
        if (cur.id === 'saitama_serious' || saitamaTier >= 4) {
          this.saitamaUltimateFaceTimer = Math.max(this.saitamaUltimateFaceTimer, 2.2);
        }
        this.triggerHeroOmniClip(lockedBot.pos.clone(), {
          strikeCount: cur.id === 'saitama_serious' ? 10 : 6,
          radius: cur.id === 'saitama_serious' ? 6.2 : 4.2,
          isSerious: cur.id === 'saitama_serious' || saitamaTier >= 4,
          useFists: true,
        });
      }
    } else {
      const endPoint =
        obstacleHitPoint ||
        ray.origin.clone().add(ray.direction.clone().multiplyScalar(75));
      this.createBulletTracer(tracerStart, endPoint, {
        speed: isFistStyleAttack(this.operator.id, cur) ? 58 : 96,
      });
    }

    // Trigger environmental physics for punches, Ki blasts, and heavy ballistics
    if (this.worldSimulator) {
      const strikeDir = ray.direction.clone().normalize();
      const strikeOrigin = this.playerPos.clone().addScaledVector(strikeDir, 3.2);
      const quadMult = (this.quadDamageTimer > 0 ? 1.45 : 1.0) * (1 + saitamaTier * 0.25);

      if (cur.id === 'saitama_serious') {
        this.saitamaUltimateFaceTimer = Math.max(this.saitamaUltimateFaceTimer, 2.2);
        this.worldSimulator.onHeavyPunchThrown(
          strikeOrigin,
          strikeDir.clone().multiplyScalar(125 * quadMult),
          4.8 * quadMult
        );
      } else if (
        cur.id === 'saitama_afterimage' ||
        cur.id === 'goku_dragon_fist' ||
        cur.id === 'goku_spirit_bomb' ||
        cur.id === 'superman_kryptonian_fist' ||
        cur.id === 'maxwell_void_nova' ||
        cur.id === 'maxwell_chronos_orb' ||
        cur.id === 'flash_infinite_mass' ||
        cur.id === 'thor_mjolnir_throw' ||
        cur.id === 'lantern_warhammer' ||
        cur.id === 'shazam_hercules_fist' ||
        cur.id === 'king_hellfire_wave' ||
        cur.id === 'silvester_omega_blade' ||
        cur.id === 'silvester_hyperion_cannon' ||
        cur.id === 'dre_boom_amp' ||
        cur.id === 'truth_oracle_prism' ||
        cur.id === 'heiliea_petal_storm' ||
        cur.id === 'baby_rattle_smash' ||
        cur.id === 'zenitsu_thunderclap' ||
        cur.id === 'tanjiro_hinokami_blade' ||
        cur.id === 'muzan_blood_bramble' ||
        cur.type === 'unibeam' ||
        cur.type === 'hollow_purple' ||
        cur.type === 'venuzdonoa_blade' ||
        cur.type === 'indra_arrow' ||
        cur.type === 'cosmic_fist'
      ) {
        this.worldSimulator.onHeavyPunchThrown(
          strikeOrigin,
          strikeDir.clone().multiplyScalar(98 * quadMult),
          3.9 * quadMult
        );
      } else if (
        cur.id === 'saitama_normal_punch' ||
        cur.id === 'goku_kamehameha' ||
        cur.id === 'superman_heat_vision' ||
        cur.id === 'maxwell_rune_beam' ||
        cur.id === 'king_engine_pulse' ||
        cur.id === 'silvester_cosmic_gauntlet' ||
        cur.id === 'dre_sonic_cannon' ||
        cur.id === 'truth_veritas_ray' ||
        cur.id === 'heiliea_starlight_lance' ||
        cur.id === 'baby_bottle_blaster' ||
        cur.id === 'zenitsu_nichirin_blade' ||
        cur.id === 'tanjiro_water_blade' ||
        cur.id === 'muzan_spine_whip' ||
        cur.type === 'repulsor_beam' ||
        cur.type === 'haki_fist' ||
        cur.type === 'rasengan_orb' ||
        cur.type === 'chidori_blade' ||
        cur.type === 'megiddo_ray'
      ) {
        this.worldSimulator.onHeavyPunchThrown(
          strikeOrigin,
          strikeDir.clone().multiplyScalar(78 * quadMult),
          3.0 * quadMult
        );
      } else if (cur.id === 'saitama_consecutive') {
        if (this.shotsFired % 2 === 1) {
          this.worldSimulator.onHeavyPunchThrown(
            strikeOrigin,
            strikeDir.clone().multiplyScalar(52 * quadMult),
            1.8 * quadMult
          );
        }
      } else if (cur.type === 'sniper' || cur.type === 'shotgun') {
        this.worldSimulator.onHeavyPunchThrown(
          strikeOrigin,
          strikeDir.clone().multiplyScalar(42 * quadMult),
          1.3
        );
      }
    }

    // Auto-reload on empty
    if (cur.currentAmmo === 0) {
      this.reload();
    }
  }

  private createBulletTracer(
    origin: THREE.Vector3,
    target: THREE.Vector3,
    trackingOpts?: {
      isBotAttack?: boolean;
      attackerName?: string;
      weaponName?: string;
      damageKind?: 'normal' | 'skill' | 'ultimate' | 'clash_win';
      targetBotId?: string;
      targetLockPos?: THREE.Vector3;
      evadeRadius?: number;
      homingActive?: boolean;
      pendingDamage?: number;
      isHeadshot?: boolean;
      saitamaTier?: number;
      applyFrost?: boolean;
      applyVoidHeal?: boolean;
      speed?: number;
    }
  ) {
    const dir = target.clone().sub(origin);
    const dist = Math.max(0.5, dir.length());
    dir.normalize();
    const cur = this.getCurrentWeapon();
    const saitamaTier = trackingOpts?.saitamaTier ?? this.getSaitamaTerraTier();
    const cinemaEnabled = this.settings.cinemaPunchVfx !== false;
    const cinemaStyle: CinemaPunchStyle = this.settings.cinemaPunchStyle ?? 'realistic_3d';
    const useMist = cinemaEnabled && (cinemaStyle === 'cinema_mist' || cinemaStyle === 'both');
    const useRealistic = cinemaEnabled && (cinemaStyle === 'realistic_3d' || cinemaStyle === 'both');
    const cinemaScale = THREE.MathUtils.clamp(this.settings.cinemaPunchScale ?? 1.25, 0.65, 2.2);
    const palette = getHeroCinemaPalette(this.operator.id, cur, saitamaTier, this.quadDamageTimer > 0);
    const hasLightningTrail = !trackingOpts?.isBotAttack && shouldSpawnLightningTrail(this.operator.id, cur.type, this.quadDamageTimer > 0);
    let isSpinBullet = false;

    let projectileObj: THREE.Object3D;

    if (trackingOpts?.isBotAttack) {
      // Enemy Tracked Cinema Strike Orb + Hit-Wave Collar so players can clearly see & evade it by 2m
      const botStrike = new THREE.Group();
      const core = new THREE.Mesh(
        new THREE.SphereGeometry(0.28, 10, 10),
        new THREE.MeshBasicMaterial({ color: trackingOpts.homingActive ? '#ef4444' : '#fbbf24' })
      );
      botStrike.add(core);
      if (cinemaEnabled) {
        attachCinemaHitWaveCollar(
          botStrike,
          {
            fistColor: '#ef4444',
            cuffColor: '#7f1d1d',
            waveColor: trackingOpts.homingActive ? '#fb7185' : '#fde047',
            secondaryWaveColor: '#ffffff',
            mistColor: '#fecdd3',
            smokeColor: '#fca5a5',
            scaleBoost: 1.0,
          },
          0.95
        );
      }
      botStrike.position.copy(origin);
      botStrike.lookAt(target);
      this.scene.add(botStrike);
      projectileObj = botStrike;
    } else if (cinemaEnabled && isFistStyleAttack(this.operator.id, cur)) {
      // Large sculpted Cinema Edition 3D Fist (Saitama & all fist-style heroes) with Mach cones + hit-wave rings
      const isSeriousStrike =
        cur.id === 'saitama_serious' ||
        cur.id === 'saitama_afterimage' ||
        cur.id === 'goku_dragon_fist' ||
        cur.id === 'flash_infinite_mass' ||
        cur.id === 'luffy_bajrang' ||
        saitamaTier >= 4;
      const fistGroup = buildCinemaFistGroup(palette, {
        userScale: cinemaScale,
        isSerious: isSeriousStrike,
        isLeftHand: this.shotsFired % 2 === 1,
        showVapor: useMist,
      });
      fistGroup.position.copy(origin);
      fistGroup.lookAt(target);
      this.scene.add(fistGroup);
      projectileObj = fistGroup;
    } else if (cur.type === 'fist') {
      const saitamaTier = this.getSaitamaTerraTier();
      if (this.operator.id === 'saitama' && saitamaTier >= 1) {
        // Distinct Terra 1 - Terra 5 Nova punch wave projectiles
        const wave = new THREE.Group();
        if (saitamaTier === 1) {
          // Terra 1: Amber Gravity Fist Wave
          const orb = new THREE.Mesh(
            new THREE.SphereGeometry(0.28, 10, 10),
            new THREE.MeshBasicMaterial({ color: '#fbbf24', transparent: true, opacity: 0.92 })
          );
          const ring = new THREE.Mesh(
            new THREE.RingGeometry(0.35, 0.85, 20),
            new THREE.MeshBasicMaterial({ color: '#fef08a', side: THREE.DoubleSide, transparent: true, opacity: 0.88 })
          );
          wave.add(orb, ring);
        } else if (saitamaTier === 2) {
          // Terra 2: Cyan Cosmic Vortex Punch
          const outer = new THREE.Mesh(
            new THREE.TorusGeometry(0.68, 0.11, 8, 22),
            new THREE.MeshBasicMaterial({ color: '#38bdf8', transparent: true, opacity: 0.92 })
          );
          const inner = new THREE.Mesh(
            new THREE.RingGeometry(0.22, 0.56, 18),
            new THREE.MeshBasicMaterial({ color: '#e0f2fe', side: THREE.DoubleSide, transparent: true, opacity: 0.85 })
          );
          wave.add(outer, inner);
        } else if (saitamaTier === 3) {
          // Terra 3: Violet Orbital Shock-Slab
          const slab = new THREE.Mesh(
            new THREE.BoxGeometry(1.15, 0.48, 0.35),
            new THREE.MeshBasicMaterial({ color: '#a855f7', transparent: true, opacity: 0.88 })
          );
          const halo = new THREE.Mesh(
            new THREE.TorusGeometry(0.88, 0.09, 8, 22),
            new THREE.MeshBasicMaterial({ color: '#e879f9', transparent: true, opacity: 0.92 })
          );
          wave.add(slab, halo);
        } else if (saitamaTier === 4) {
          // Terra 4: Crimson & Gold Twin Star-Splitter Fist
          const leftCore = new THREE.Mesh(
            new THREE.SphereGeometry(0.28, 10, 10),
            new THREE.MeshBasicMaterial({ color: '#ef4444' })
          );
          leftCore.position.x = -0.34;
          const rightCore = new THREE.Mesh(
            new THREE.SphereGeometry(0.28, 10, 10),
            new THREE.MeshBasicMaterial({ color: '#fde047' })
          );
          rightCore.position.x = 0.34;
          const shockRing = new THREE.Mesh(
            new THREE.TorusGeometry(0.95, 0.1, 8, 24),
            new THREE.MeshBasicMaterial({ color: '#fb7185', transparent: true, opacity: 0.9 })
          );
          wave.add(leftCore, rightCore, shockRing);
        } else {
          // Terra 5 Nova: White-Gold Supernova Singularity Punch
          const novaCore = new THREE.Mesh(
            new THREE.SphereGeometry(0.42, 12, 12),
            new THREE.MeshBasicMaterial({ color: '#ffffff' })
          );
          const corona = new THREE.Mesh(
            new THREE.TorusGeometry(1.12, 0.12, 10, 28),
            new THREE.MeshBasicMaterial({ color: '#fde047', transparent: true, opacity: 0.94 })
          );
          const auraRing = new THREE.Mesh(
            new THREE.RingGeometry(0.55, 1.35, 24),
            new THREE.MeshBasicMaterial({ color: '#38bdf8', side: THREE.DoubleSide, transparent: true, opacity: 0.75 })
          );
          wave.add(novaCore, corona, auraRing);
        }
        wave.position.copy(origin);
        wave.lookAt(target);
        this.scene.add(wave);
        projectileObj = wave;
      } else {
        // Atmospheric pressure kinetic shockwave ring
        const ringGeo = new THREE.RingGeometry(0.25, 0.65, 16);
        const ringMat = new THREE.MeshBasicMaterial({
          color: this.quadDamageTimer > 0 ? '#c084fc' : cur.colorScheme.glow || '#f59e0b',
          side: THREE.DoubleSide,
          transparent: true,
          opacity: 0.85,
        });
        const mesh = new THREE.Mesh(ringGeo, ringMat);
        mesh.position.copy(origin);
        mesh.lookAt(target);
        this.scene.add(mesh);
        projectileObj = mesh;
      }
    } else if (cur.type === 'ki_blast') {
      // Glowing Ki energy sphere
      const sphereGeo = new THREE.SphereGeometry(0.32, 12, 12);
      const sphereMat = new THREE.MeshBasicMaterial({
        color: this.quadDamageTimer > 0 ? '#c084fc' : cur.colorScheme.glow || '#facc15',
      });
      const mesh = new THREE.Mesh(sphereGeo, sphereMat);
      mesh.position.copy(origin);
      this.scene.add(mesh);
      projectileObj = mesh;
    } else if (cur.type === 'beam') {
      // Volumetric 3D Kamehameha radiant beam aligned strictly along +Z
      const beamGroup = buildRealistic3DConstructBeam({
        primaryColor: this.quadDamageTimer > 0 ? '#c084fc' : '#38bdf8',
        secondaryColor: '#ffffff',
        length: Math.min(dist, 6.2),
        radius: 0.24,
        style: 'heavy_beam',
        scale: useRealistic ? Math.max(1.0, cinemaScale * 0.9) : 1.0,
      });
      beamGroup.position.copy(origin);
      beamGroup.lookAt(target);
      this.scene.add(beamGroup);
      projectileObj = beamGroup;
    } else if (cur.type === 'kryptonian_strike') {
      // Gold & Crimson Kryptonian Sonic Shockwave Ring
      const ringGeo = new THREE.RingGeometry(0.35, 0.85, 18);
      const ringMat = new THREE.MeshBasicMaterial({
        color: this.quadDamageTimer > 0 ? '#c084fc' : '#ef4444',
        side: THREE.DoubleSide,
        transparent: true,
        opacity: 0.9,
      });
      const mesh = new THREE.Mesh(ringGeo, ringMat);
      mesh.position.copy(origin);
      mesh.lookAt(target);
      this.scene.add(mesh);
      projectileObj = mesh;
    } else if (cur.type === 'heat_vision') {
      // Twin searing crimson-amber plasma bolts
      const boltGroup = new THREE.Group();
      [-0.08, 0.08].forEach(xOff => {
        const boltGeo = new THREE.CylinderGeometry(0.06, 0.08, Math.min(dist, 9), 8);
        const boltMat = new THREE.MeshBasicMaterial({
          color: this.quadDamageTimer > 0 ? '#c084fc' : '#ef4444',
          transparent: true,
          opacity: 0.95,
        });
        const bolt = new THREE.Mesh(boltGeo, boltMat);
        bolt.rotation.x = Math.PI / 2;
        bolt.position.x = xOff;
        boltGroup.add(bolt);
      });
      boltGroup.position.copy(origin);
      boltGroup.lookAt(target);
      this.scene.add(boltGroup);
      projectileObj = boltGroup;
    } else if (cur.type === 'super_breath') {
      // Sub-zero crystalline frost blast sphere
      const iceGeo = new THREE.OctahedronGeometry(0.45, 0);
      const iceMat = new THREE.MeshBasicMaterial({
        color: '#a5f3fc',
        transparent: true,
        opacity: 0.85,
      });
      const mesh = new THREE.Mesh(iceGeo, iceMat);
      mesh.position.copy(origin);
      this.scene.add(mesh);
      projectileObj = mesh;
    } else if (cur.type === 'energy_ball') {
      // Celestial Spirit Bomb orb
      const orbGeo = new THREE.SphereGeometry(0.7, 16, 16);
      const orbMat = new THREE.MeshBasicMaterial({
        color: this.quadDamageTimer > 0 ? '#c084fc' : '#38bdf8',
      });
      const mesh = new THREE.Mesh(orbGeo, orbMat);
      mesh.position.copy(origin);
      this.scene.add(mesh);
      projectileObj = mesh;
    } else if (cur.type === 'arcane_bolt') {
      // Shimmering elemental crystal bolt
      const elColor =
        this.operator.id === 'maxwell_shodron'
          ? MAXWELL_ELEMENT_PROFILES[this.currentMagicElement].tracerHex
          : '#c084fc';
      const boltGeo = new THREE.OctahedronGeometry(0.28, 0);
      const boltMat = new THREE.MeshBasicMaterial({
        color: this.quadDamageTimer > 0 ? '#facc15' : elColor,
      });
      const mesh = new THREE.Mesh(boltGeo, boltMat);
      mesh.position.copy(origin);
      mesh.lookAt(target);
      this.scene.add(mesh);
      projectileObj = mesh;
    } else if (cur.type === 'rune_beam') {
      // Piercing radiant elemental beam
      const elColor =
        this.operator.id === 'maxwell_shodron'
          ? MAXWELL_ELEMENT_PROFILES[this.currentMagicElement].tracerHex
          : '#e879f9';
      const beamGeo = new THREE.CylinderGeometry(0.18, 0.22, Math.min(dist, 12), 10);
      const beamMat = new THREE.MeshBasicMaterial({
        color: this.quadDamageTimer > 0 ? '#facc15' : elColor,
        transparent: true,
        opacity: 0.92,
      });
      const mesh = new THREE.Mesh(beamGeo, beamMat);
      mesh.rotation.x = Math.PI / 2;
      mesh.position.copy(origin);
      mesh.lookAt(target);
      this.scene.add(mesh);
      projectileObj = mesh;
    } else if (cur.type === 'chronos_orb') {
      // Elemental temporal stasis orb
      const elColor =
        this.operator.id === 'maxwell_shodron'
          ? MAXWELL_ELEMENT_PROFILES[this.currentMagicElement].tracerHex
          : '#67e8f9';
      const orbGeo = new THREE.IcosahedronGeometry(0.46, 0);
      const orbMat = new THREE.MeshBasicMaterial({
        color: this.quadDamageTimer > 0 ? '#facc15' : elColor,
        transparent: true,
        opacity: 0.9,
      });
      const mesh = new THREE.Mesh(orbGeo, orbMat);
      mesh.position.copy(origin);
      this.scene.add(mesh);
      projectileObj = mesh;
    } else if (cur.type === 'void_nova') {
      // Expanding elemental cataclysmic sigil ring
      const elColor =
        this.operator.id === 'maxwell_shodron'
          ? MAXWELL_ELEMENT_PROFILES[this.currentMagicElement].tracerHex
          : '#f43f5e';
      const ringGeo = new THREE.TorusGeometry(0.55, 0.12, 8, 18);
      const ringMat = new THREE.MeshBasicMaterial({
        color: this.quadDamageTimer > 0 ? '#facc15' : elColor,
        transparent: true,
        opacity: 0.92,
      });
      const mesh = new THREE.Mesh(ringGeo, ringMat);
      mesh.position.copy(origin);
      mesh.lookAt(target);
      this.scene.add(mesh);
      projectileObj = mesh;
    } else if (cur.type === 'king_engine') {
      // Intimidating golden-crimson King Engine acoustic ring
      const ringGeo = new THREE.TorusGeometry(0.5, 0.1, 8, 18);
      const ringMat = new THREE.MeshBasicMaterial({
        color: this.quadDamageTimer > 0 ? '#c084fc' : '#f59e0b',
        transparent: true,
        opacity: 0.92,
      });
      const mesh = new THREE.Mesh(ringGeo, ringMat);
      mesh.position.copy(origin);
      mesh.lookAt(target);
      this.scene.add(mesh);
      projectileObj = mesh;
    } else if (cur.type === 'king_wave') {
      // Hellfire Wave-Motion Cannon beam
      const beamGeo = new THREE.CylinderGeometry(0.35, 0.42, Math.min(dist, 13), 12);
      const beamMat = new THREE.MeshBasicMaterial({
        color: this.quadDamageTimer > 0 ? '#c084fc' : '#ef4444',
        transparent: true,
        opacity: 0.94,
      });
      const mesh = new THREE.Mesh(beamGeo, beamMat);
      mesh.rotation.x = Math.PI / 2;
      mesh.position.copy(origin);
      mesh.lookAt(target);
      this.scene.add(mesh);
      projectileObj = mesh;
    } else if (cur.type === 'speed_lightning' || cur.type === 'lightning_arc') {
      // Volumetric 3D Speed Force / Thunder lightning bolt aligned along +Z
      const boltColor =
        this.operator.id === 'thor_odinson'
          ? '#38bdf8'
          : this.operator.id === 'shazam_champion'
          ? '#fef08a'
          : '#facc15';
      const boltGroup = buildRealistic3DConstructBeam({
        primaryColor: this.quadDamageTimer > 0 ? '#c084fc' : boltColor,
        secondaryColor: '#ffffff',
        length: Math.min(dist, 5.2),
        radius: 0.14,
        style: 'speed_lightning',
        scale: useRealistic ? Math.max(1.0, cinemaScale * 0.95) : 1.0,
      });
      boltGroup.position.copy(origin);
      boltGroup.lookAt(target);
      this.scene.add(boltGroup);
      projectileObj = boltGroup;
    } else if (cur.type === 'speed_punch') {
      // 3D Infinite Mass kinetic shock lance & ring
      const speedGroup = buildRealistic3DConstructBeam({
        primaryColor: this.quadDamageTimer > 0 ? '#c084fc' : '#facc15',
        secondaryColor: '#fef9c3',
        length: 3.4,
        radius: 0.18,
        style: 'speed_lightning',
        scale: Math.max(1.0, cinemaScale * 0.95),
      });
      speedGroup.position.copy(origin);
      speedGroup.lookAt(target);
      this.scene.add(speedGroup);
      projectileObj = speedGroup;
    } else if (cur.type === 'lantern_beam') {
      // Volumetric 3D Emerald Oan Willpower construct lance (replaces flat green line!)
      const lanternGroup = buildRealistic3DConstructBeam({
        primaryColor: this.quadDamageTimer > 0 ? '#c084fc' : '#22c55e',
        secondaryColor: '#dcfce7',
        length: Math.min(dist, 5.6),
        radius: 0.17,
        style: 'green_lantern',
        scale: useRealistic ? Math.max(1.05, cinemaScale * 0.95) : 1.0,
      });
      lanternGroup.position.copy(origin);
      lanternGroup.lookAt(target);
      this.scene.add(lanternGroup);
      projectileObj = lanternGroup;
    } else if (cur.type === 'lantern_hammer') {
      // Projected Emerald Construct Warhammer Head
      const hammerGeo = new THREE.BoxGeometry(0.62, 0.42, 0.86);
      const hammerMat = new THREE.MeshBasicMaterial({
        color: this.quadDamageTimer > 0 ? '#c084fc' : '#4ade80',
        transparent: true,
        opacity: 0.9,
      });
      const mesh = new THREE.Mesh(hammerGeo, hammerMat);
      mesh.position.copy(origin);
      mesh.lookAt(target);
      this.scene.add(mesh);
      projectileObj = mesh;
    } else if (cur.type === 'mjolnir_strike') {
      // Spinning Uru hammer-charged thunderhead projectile
      const uruGeo = new THREE.BoxGeometry(0.55, 0.36, 0.72);
      const uruMat = new THREE.MeshBasicMaterial({
        color: this.quadDamageTimer > 0 ? '#c084fc' : '#7dd3fc',
        transparent: true,
        opacity: 0.95,
      });
      const mesh = new THREE.Mesh(uruGeo, uruMat);
      mesh.position.copy(origin);
      mesh.lookAt(target);
      this.scene.add(mesh);
      projectileObj = mesh;
    } else if (cur.type === 'silvester_gauntlet') {
      const boltGeo = new THREE.OctahedronGeometry(0.32, 0);
      const boltMat = new THREE.MeshBasicMaterial({
        color: this.quadDamageTimer > 0 ? '#fde047' : '#38bdf8',
        transparent: true,
        opacity: 0.95,
      });
      const mesh = new THREE.Mesh(boltGeo, boltMat);
      mesh.position.copy(origin);
      this.scene.add(mesh);
      projectileObj = mesh;
    } else if (cur.type === 'silvester_blade') {
      const arcGeo = new THREE.TorusGeometry(0.58, 0.1, 8, 18, Math.PI);
      const arcMat = new THREE.MeshBasicMaterial({
        color: this.quadDamageTimer > 0 ? '#fde047' : '#c084fc',
        transparent: true,
        opacity: 0.95,
      });
      const mesh = new THREE.Mesh(arcGeo, arcMat);
      mesh.position.copy(origin);
      mesh.lookAt(target);
      this.scene.add(mesh);
      projectileObj = mesh;
    } else if (cur.type === 'silvester_cannon') {
      const beamGeo = new THREE.CylinderGeometry(0.26, 0.34, Math.min(dist, 12), 12);
      const beamMat = new THREE.MeshBasicMaterial({
        color: this.quadDamageTimer > 0 ? '#fde047' : '#fbbf24',
        transparent: true,
        opacity: 0.95,
      });
      const mesh = new THREE.Mesh(beamGeo, beamMat);
      mesh.rotation.x = Math.PI / 2;
      mesh.position.copy(origin);
      mesh.lookAt(target);
      this.scene.add(mesh);
      projectileObj = mesh;
    } else if (cur.type === 'sonic_bass' || cur.type === 'sonic_boom') {
      const ringGeo = new THREE.TorusGeometry(cur.type === 'sonic_boom' ? 0.65 : 0.42, 0.1, 8, 18);
      const ringMat = new THREE.MeshBasicMaterial({
        color: this.quadDamageTimer > 0 ? '#fde047' : cur.type === 'sonic_boom' ? '#fbbf24' : '#f97316',
        transparent: true,
        opacity: 0.92,
      });
      const mesh = new THREE.Mesh(ringGeo, ringMat);
      mesh.position.copy(origin);
      mesh.lookAt(target);
      this.scene.add(mesh);
      projectileObj = mesh;
    } else if (cur.type === 'truth_ray' || cur.type === 'truth_prism') {
      if (cur.type === 'truth_ray') {
        const beamGeo = new THREE.CylinderGeometry(0.16, 0.2, Math.min(dist, 12), 10);
        const beamMat = new THREE.MeshBasicMaterial({
          color: this.quadDamageTimer > 0 ? '#38bdf8' : '#fef08a',
          transparent: true,
          opacity: 0.95,
        });
        const mesh = new THREE.Mesh(beamGeo, beamMat);
        mesh.rotation.x = Math.PI / 2;
        mesh.position.copy(origin);
        mesh.lookAt(target);
        this.scene.add(mesh);
        projectileObj = mesh;
      } else {
        const prismGeo = new THREE.OctahedronGeometry(0.45, 0);
        const prismMat = new THREE.MeshBasicMaterial({
          color: this.quadDamageTimer > 0 ? '#38bdf8' : '#fbbf24',
          transparent: true,
          opacity: 0.94,
        });
        const mesh = new THREE.Mesh(prismGeo, prismMat);
        mesh.position.copy(origin);
        mesh.lookAt(target);
        this.scene.add(mesh);
        projectileObj = mesh;
      }
    } else if (cur.type === 'star_lance' || cur.type === 'petal_storm') {
      const lanceGeo = new THREE.CylinderGeometry(0.1, 0.22, Math.min(dist, 9), 8);
      const lanceMat = new THREE.MeshBasicMaterial({
        color: this.quadDamageTimer > 0 ? '#fde047' : cur.type === 'petal_storm' ? '#fbcfe8' : '#f472b6',
        transparent: true,
        opacity: 0.95,
      });
      const mesh = new THREE.Mesh(lanceGeo, lanceMat);
      mesh.rotation.x = Math.PI / 2;
      mesh.position.copy(origin);
      mesh.lookAt(target);
      this.scene.add(mesh);
      projectileObj = mesh;
    } else if (cur.type === 'bottle_blaster' || cur.type === 'tantrum_smash') {
      const orbGeo =
        cur.type === 'tantrum_smash'
          ? new THREE.TorusGeometry(0.55, 0.12, 8, 16)
          : new THREE.SphereGeometry(0.3, 12, 10);
      const orbMat = new THREE.MeshBasicMaterial({
        color: this.quadDamageTimer > 0 ? '#f472b6' : cur.type === 'tantrum_smash' ? '#fde047' : '#38bdf8',
        transparent: true,
        opacity: 0.94,
      });
      const mesh = new THREE.Mesh(orbGeo, orbMat);
      mesh.position.copy(origin);
      mesh.lookAt(target);
      this.scene.add(mesh);
      projectileObj = mesh;
    } else if (cur.type === 'nichirin_thunder' || cur.type === 'thunder_flash') {
      const boltGroup = buildRealistic3DConstructBeam({
        primaryColor: this.quadDamageTimer > 0 ? '#38bdf8' : cur.type === 'thunder_flash' ? '#fde047' : '#facc15',
        secondaryColor: '#ffffff',
        length: Math.min(dist, 5.2),
        radius: 0.15,
        style: 'speed_lightning',
        scale: useRealistic ? Math.max(1.0, cinemaScale * 0.92) : 1.0,
      });
      boltGroup.position.copy(origin);
      boltGroup.lookAt(target);
      this.scene.add(boltGroup);
      projectileObj = boltGroup;
    } else if (cur.type === 'water_slash' || cur.type === 'sun_flame') {
      const arcGeo = new THREE.TorusGeometry(0.52, 0.1, 8, 16, Math.PI * 1.1);
      const arcMat = new THREE.MeshBasicMaterial({
        color: this.quadDamageTimer > 0 ? '#fde047' : cur.type === 'sun_flame' ? '#ef4444' : '#38bdf8',
        transparent: true,
        opacity: 0.94,
      });
      const mesh = new THREE.Mesh(arcGeo, arcMat);
      mesh.position.copy(origin);
      mesh.lookAt(target);
      this.scene.add(mesh);
      projectileObj = mesh;
    } else if (cur.type === 'demon_whip' || cur.type === 'blood_thorn') {
      const whipGeo = new THREE.TorusGeometry(0.56, 0.09, 8, 16, Math.PI * 1.2);
      const whipMat = new THREE.MeshBasicMaterial({
        color: this.quadDamageTimer > 0 ? '#c084fc' : cur.type === 'blood_thorn' ? '#be123c' : '#f43f5e',
        transparent: true,
        opacity: 0.94,
      });
      const mesh = new THREE.Mesh(whipGeo, whipMat);
      mesh.position.copy(origin);
      mesh.lookAt(target);
      this.scene.add(mesh);
      projectileObj = mesh;
    } else if (
      cur.type === 'repulsor_beam' ||
      cur.type === 'unibeam' ||
      cur.type === 'megiddo_ray' ||
      cur.type === 'chidori_blade' ||
      cur.type === 'indra_arrow'
    ) {
      const col =
        this.quadDamageTimer > 0
          ? '#fde047'
          : cur.type === 'unibeam'
          ? '#38bdf8'
          : cur.type === 'indra_arrow'
          ? '#a855f7'
          : cur.colorScheme.glow || '#38bdf8';
      const beamGroup = buildRealistic3DConstructBeam({
        primaryColor: col,
        secondaryColor: '#ffffff',
        length: Math.min(dist, 5.6),
        radius: cur.type === 'unibeam' ? 0.24 : 0.15,
        style: cur.type === 'chidori_blade' || cur.type === 'indra_arrow' ? 'speed_lightning' : 'energy_lance',
        scale: useRealistic ? Math.max(1.0, cinemaScale * 0.9) : 1.0,
      });
      beamGroup.position.copy(origin);
      beamGroup.lookAt(target);
      this.scene.add(beamGroup);
      projectileObj = beamGroup;
    } else if (
      cur.type === 'rasengan_orb' ||
      cur.type === 'limitless_blue' ||
      cur.type === 'hollow_purple' ||
      cur.type === 'jio_graze' ||
      cur.type === 'chaos_hex' ||
      cur.type === 'chaos_rift' ||
      cur.type === 'eldritch_bolt' ||
      cur.type === 'trident_bolt'
    ) {
      const orbGeo = new THREE.SphereGeometry(cur.type === 'hollow_purple' || cur.type === 'chaos_rift' ? 0.56 : 0.34, 14, 12);
      const mesh = new THREE.Mesh(
        orbGeo,
        new THREE.MeshBasicMaterial({ color: this.quadDamageTimer > 0 ? '#fde047' : cur.colorScheme.glow, transparent: true, opacity: 0.94 })
      );
      mesh.position.copy(origin);
      this.scene.add(mesh);
      projectileObj = mesh;
    } else if (
      cur.type === 'web_shooter' ||
      cur.type === 'web_gauntlet' ||
      cur.type === 'eldritch_whip' ||
      cur.type === 'batarang' ||
      cur.type === 'bat_gauntlet' ||
      cur.type === 'amazon_sword' ||
      cur.type === 'lasso_truth' ||
      cur.type === 'hydro_lance' ||
      cur.type === 'tempest_katana' ||
      cur.type === 'monarch_daggers' ||
      cur.type === 'kamish_wrath' ||
      cur.type === 'shinobi_kunai' ||
      cur.type === 'gum_pistol' ||
      cur.type === 'haki_fist' ||
      cur.type === 'divergent_fist' ||
      cur.type === 'blood_pierce' ||
      cur.type === 'water_stream_fist' ||
      cur.type === 'cosmic_fist' ||
      cur.type === 'venuzdonoa_blade' ||
      cur.type === 'uchiha_kunai' ||
      cur.type === 'totsuka_blade'
    ) {
      const ringGeo = new THREE.TorusGeometry(0.45, 0.09, 8, 16);
      const mesh = new THREE.Mesh(
        ringGeo,
        new THREE.MeshBasicMaterial({ color: this.quadDamageTimer > 0 ? '#fde047' : cur.colorScheme.glow, transparent: true, opacity: 0.94 })
      );
      mesh.position.copy(origin);
      mesh.lookAt(target);
      this.scene.add(mesh);
      projectileObj = mesh;
    } else {
      // Realistic 3D copper-jacketed FMJ bullet in Realistic 3D / Both modes (replaces flat line!)
      if (useRealistic) {
        const bulletObj = buildRealistic3DBulletGroup({
          tracerColor: cur.colorScheme.glow || '#fef08a',
          scale: Math.max(1.15, Math.min(2.1, cinemaScale * 1.15)),
          isQuad: this.quadDamageTimer > 0,
        });
        bulletObj.position.copy(origin);
        bulletObj.lookAt(target);
        this.scene.add(bulletObj);
        projectileObj = bulletObj;
        isSpinBullet = true;
      } else {
        // Classic tactical bullet tracer line
        const geo = new THREE.BufferGeometry().setFromPoints([
          new THREE.Vector3(0, 0, 0),
          new THREE.Vector3(0, 0, -1.8)
        ]);
        const mat = new THREE.LineBasicMaterial({
          color: this.quadDamageTimer > 0 ? '#c084fc' : '#fef08a',
          linewidth: 2,
        });
        const line = new THREE.Line(geo, mat);
        line.position.copy(origin);
        line.lookAt(target);
        this.scene.add(line);
        projectileObj = line;
      }
    }

    // Attach Cinema Hit-Wave collar to non-fist hero projectiles (skip duplicating on 3D bullets/beams)
    if (useMist && !trackingOpts?.isBotAttack && !isFistStyleAttack(this.operator.id, cur) && !isSpinBullet) {
      attachCinemaHitWaveCollar(projectileObj, palette, cinemaScale * 0.9);
    }

    const activeMistColor = trackingOpts?.isBotAttack ? '#fecdd3' : palette.mistColor;
    const activeSmokeColor = trackingOpts?.isBotAttack ? '#fca5a5' : palette.smokeColor;
    const activeWaveColor = trackingOpts?.isBotAttack ? '#fb7185' : palette.waveColor;
    const activeLightningColor =
      this.operator.id === 'green_lantern'
        ? '#4ade80'
        : this.operator.id === 'the_flash'
        ? '#fde047'
        : palette.waveColor;

    if (useMist && this.cinemaMistManager) {
      this.cinemaMistManager.spawnWakeMist(
        origin,
        dir,
        activeMistColor,
        activeSmokeColor,
        trackingOpts?.isBotAttack ? 0.85 : cinemaScale * 1.1
      );
    }
    if (useRealistic && hasLightningTrail && this.cinemaMistManager) {
      this.cinemaMistManager.spawnLightningTrailSegment(
        origin,
        dir,
        activeLightningColor,
        '#ffffff',
        Math.max(0.85, cinemaScale * 0.95),
        true
      );
    }

    const defaultSpeed = trackingOpts?.isBotAttack
      ? 34
      : trackingOpts?.homingActive
      ? 58
      : isSpinBullet
      ? 92
      : 112;

    this.bulletTracers.push({
      line: projectileObj,
      origin: origin.clone(),
      direction: dir,
      distance: trackingOpts?.homingActive ? Math.max(dist + 18, 66) : dist,
      progress: 0,
      speed: trackingOpts?.speed ?? defaultSpeed,
      isBotAttack: trackingOpts?.isBotAttack,
      attackerName: trackingOpts?.attackerName,
      weaponName: trackingOpts?.weaponName,
      damageKind: trackingOpts?.damageKind ?? 'normal',
      targetBotId: trackingOpts?.targetBotId,
      targetLockPos: trackingOpts?.targetLockPos,
      evadeRadius: trackingOpts?.evadeRadius ?? (this.settings.dodgeEvadeDistance ?? 2.0),
      homingActive: trackingOpts?.homingActive ?? false,
      homingBroken: false,
      pendingDamage: trackingOpts?.pendingDamage,
      isHeadshot: trackingOpts?.isHeadshot,
      saitamaTier,
      applyFrost: trackingOpts?.applyFrost,
      applyVoidHeal: trackingOpts?.applyVoidHeal,
      mistAccum: 0,
      mistColor: activeMistColor,
      smokeColor: activeSmokeColor,
      waveColor: activeWaveColor,
      secondaryColor: palette.secondaryWaveColor,
      lightningTrail: useRealistic && hasLightningTrail,
      lightningColor: activeLightningColor,
      spinBullet: isSpinBullet,
      cinemaScale: trackingOpts?.isBotAttack ? 0.9 : cinemaScale * palette.scaleBoost * 0.85,
      age: 0,
      maxAge: trackingOpts?.homingActive ? 2.4 : 1.15,
    });
  }

  private normalizeDuelDamage(
    rawDamage: number,
    damageKind: 'normal' | 'skill' | 'ultimate' | 'clash_win',
    isHeadshot: boolean = false
  ): number {
    if (this.gameMode !== 'duel_1v1') return rawDamage;
    if (rawDamage <= 0) return 0;
    if (damageKind === 'normal') {
      // Normal punches / primary shots remove 3% of HP bar (4% headshot, strictly <= 5%)
      return isHeadshot ? 4 : 3;
    }
    if (damageKind === 'skill') {
      // Special non-ultimate skills strictly capped <= 5%
      return Math.min(5, Math.max(3, Math.round(rawDamage / 95)));
    }
    if (damageKind === 'ultimate') {
      // Ultimate attacks destroy 15% of HP bar (never above 20%)
      return 15;
    }
    // Simultaneous Ultimate Clash win deals 15%..20% HP based on tap dominance (never > 20%)
    return Math.min(20, Math.max(15, Math.round(rawDamage)));
  }

  private emitDuelOpponentStatus(hitBot?: typeof this.bots[0], isHitEvent: boolean = false) {
    const target = hitBot ?? (this.gameMode === 'duel_1v1' ? this.bots[0] : undefined);
    if (!target) {
      if (this.gameMode === 'duel_1v1') {
        this.callbacks.onDuelOpponentChanged?.(null);
      }
      return;
    }
    this.callbacks.onDuelOpponentChanged?.({
      name: target.name,
      health: Math.max(0, Math.round(target.health)),
      maxHealth: target.maxHealth || 100,
      ultCharge: Math.round(target.ultCharge),
      ultWindowActive: target.ultWindowTimer > 0,
      isAlive: target.isAlive,
      isHitEvent,
    });
  }

  private damageBot(
    bot: typeof this.bots[0],
    damage: number,
    isHeadshot: boolean,
    damageKind: 'normal' | 'skill' | 'ultimate' | 'clash_win' = 'skill'
  ): number {
    const effectiveDamage = this.normalizeDuelDamage(damage, damageKind, isHeadshot);
    if (effectiveDamage > 0) {
      this.callbacks.onDamageDealt?.(Math.max(1, Math.round(effectiveDamage)));
    }
    if (this.gameMode !== 'duel_1v1' && bot.armor > 0) {
      const armorAbsorb = Math.min(bot.armor, Math.floor(effectiveDamage * 0.6));
      bot.armor -= armorAbsorb;
      bot.health -= (effectiveDamage - armorAbsorb);
    } else {
      bot.health -= effectiveDamage;
    }
    this.emitDuelOpponentStatus(bot, true);

    // Bot hit reaction: turn toward player
    bot.state = 'hunt';
    bot.target = this.playerPos.clone();

    if (bot.health <= 0) {
      // Bot Killed!
      bot.isAlive = false;
      bot.deaths += 1;
      bot.respawnTimer = 4.0;
      bot.ultWindowTimer = 0;
      bot.mesh.visible = false;
      this.emitDuelOpponentStatus(bot, true);

      this.kills += 1;
      this.streak += 1;
      if (this.streak > this.highestStreak) {
        this.highestStreak = this.streak;
      }

      const killEntry: KillFeedEntry = {
        id: `kill_${Date.now()}_${++this.killIdCounter}`,
        killerName: this.operatorName,
        killerIsPlayer: true,
        victimName: bot.name,
        victimIsPlayer: false,
        weaponName: this.getCurrentWeapon().name,
        isHeadshot,
        timestamp: Date.now(),
      };
      this.callbacks.onKillFeed(killEntry);
      this.updateScoresList();
      this.emitKillScorePopup(killEntry);

      // Announcer streak check
      if (this.streak === 2) soundEngine.playAnnouncer('double_kill');
      else if (this.streak === 3) soundEngine.playAnnouncer('triple_kill');
      else if (this.streak >= 5) soundEngine.playAnnouncer('rampage');

      // Check win condition (defer victory banner if an ultimate cinematic is actively playing so every scene finishes!)
      if (this.kills >= this.killGoal) {
        if (this.ultimateCinematic?.active) {
          this.deferredVictoryPending = true;
        } else {
          this.flushAbilityTelemetry();
          this.isMatchRunning = false;
          soundEngine.playAnnouncer('victory');
          this.callbacks.onMatchOver(this.operatorName, true);
          const stats = this.buildEndOfMatchStats(true);
          this.callbacks.onMatchOverWithStats?.(stats);
        }
      }
    }
    return effectiveDamage;
  }

  public damagePlayer(
    damage: number,
    attackerName: string,
    weaponName: string = 'M4-Vanguard',
    damageKind: 'normal' | 'skill' | 'ultimate' | 'clash_win' = 'skill',
    isHeadshot: boolean = false
  ) {
    if (this.health <= 0) return;

    // Training Center Zero-Injury Protocol: enemy gunfire, spells & burns do 0 injury
    if (this.isTraining) {
      this.playerBurnTimer = 0;
      this.playerWaterSlowTimer = 0;
      const now = performance.now();
      if (now - this.lastTrainingShieldTime > 700) {
        this.lastTrainingShieldTime = now;
        soundEngine.playStaggerDeflect();
        this.callbacks.onTrainingEvent?.('shielded_hit');
      }
      return;
    }

    const isDuel = this.gameMode === 'duel_1v1';
    if (isDuel) {
      // In 1v1 duels: Infinity / invulnerability / DR do not work; strict HP % applies directly
      damage = this.normalizeDuelDamage(damage, damageKind, isHeadshot);
    } else {
      // Superman Invulnerability / Stagger Resistance (Poise) mechanic:
      // Standard enemy hits deal 0 HP damage while Poise holds, absorbing solar charge!
      if (this.operator.id === 'superman') {
        if (!this.isStaggered && this.staggerResistance > 0) {
          this.staggerDelayTimer = 2.0;
          const poiseCost = Math.max(8, Math.round(damage * 0.55));
          this.staggerResistance = Math.max(0, this.staggerResistance - poiseCost);
          this.kiEnergy = Math.min(100, this.kiEnergy + 6);
          this.callbacks.onKiChanged?.(Math.round(this.kiEnergy));
          soundEngine.playStaggerDeflect();

          if (this.staggerResistance <= 0) {
            this.isStaggered = true;
            this.staggerRecoverTimer = 3.0;
            this.screenShake = Math.max(this.screenShake, 0.75);
            this.callbacks.onPowerUpActive('POISE BROKEN — STAGGERED!', 3.0);
          }
          this.callbacks.onStaggerChanged?.(Math.round(this.staggerResistance), this.isStaggered);
          return;
        }
      }

      // Silvester A.Jais Sovereign Armor passively mitigates 45% of incoming damage
      if (this.operator.id === 'silvester_jais') {
        damage = Math.max(1, Math.round(damage * 0.55));
      } else if (this.operator.id === 'saitama') {
        const tier = this.getSaitamaTerraTier();
        const drMult = [0.55, 0.48, 0.42, 0.35, 0.28, 0.22][tier];
        damage = Math.max(1, Math.round(damage * drMult));
        this.saitamaHitFaceTimer = 1.4;
      } else if (this.operator.id === 'satoru_gojo' || this.operator.id === 'anos_voldigoad') {
        // Gojo Limitless Infinity & Anos Demon King Tyrant barrier mitigate 35% of incoming damage
        damage = Math.max(1, Math.round(damage * 0.65));
      } else if (this.operator.id === 'iron_man' || this.operator.id === 'monkey_d_luffy' || this.operator.id === 'garou_opm') {
        damage = Math.max(1, Math.round(damage * 0.78));
      }
    }

    soundEngine.playDamageTaken();

    if (!isDuel && this.armor > 0) {
      const absorbed = Math.min(this.armor, Math.floor(damage * 0.65));
      this.armor -= absorbed;
      this.health -= (damage - absorbed);
    } else {
      this.health -= damage;
    }

    this.callbacks.onHealthChanged(Math.max(0, this.health), Math.max(0, this.armor));

    // Player Death
    if (this.health <= 0) {
      this.deaths += 1;
      this.streak = 0;
      this.playerBurnTimer = 0;
      this.playerWaterSlowTimer = 0;

      if (this.isThermalOverload) {
        this.stopThermalOverload();
      }

      const killEntry: KillFeedEntry = {
        id: `kill_${Date.now()}_${++this.killIdCounter}`,
        killerName: attackerName,
        killerIsPlayer: false,
        victimName: this.operatorName,
        victimIsPlayer: true,
        weaponName,
        isHeadshot: false,
        timestamp: Date.now(),
      };
      this.callbacks.onKillFeed(killEntry);
      this.updateScoresList();
      this.emitKillScorePopup(killEntry);

      // Respawn after 3 seconds
      setTimeout(() => {
        this.respawnPlayer();
      }, 3000);
    }
  }

  private respawnPlayer() {
    this.health = 100;
    this.armor = this.gameMode === 'duel_1v1' ? 0 : 50;
    this.staggerResistance = 100;
    this.isStaggered = false;
    this.playerBurnTimer = 0;
    this.playerWaterSlowTimer = 0;
    this.callbacks.onStaggerChanged?.(100, false);
    const spawnIdx = Math.floor(Math.random() * (this.builtMap?.spawnPoints.length || 1));
    const spawn = this.builtMap?.spawnPoints[spawnIdx] || new THREE.Vector3(0, 0, 0);
    const spawnTerrainY = this.worldSimulator ? this.worldSimulator.getGroundHeightAt(spawn.x, spawn.z) : 0;
    const spawnFeetY = Math.max(spawn.y, spawnTerrainY);
    this.playerPos.set(spawn.x, spawnFeetY + this.getEyeHeightOffset(), spawn.z);
    this.playerVelocity.set(0, 0, 0);
    this.resolvePlayerCollision(spawnFeetY, null);
    this.callbacks.onHealthChanged(this.health, this.armor);
  }

  private computeSortedScores(): CombatantScore[] {
    const list: CombatantScore[] = [
      {
        id: 'player',
        name: this.operatorName,
        isPlayer: true,
        team: 'blue',
        kills: this.kills,
        deaths: this.deaths,
        score: this.kills * 100,
        ping: 24,
      },
      ...this.bots.map(b => ({
        id: b.id,
        name: b.name,
        isPlayer: false,
        team: b.team,
        kills: b.kills,
        deaths: b.deaths,
        score: b.kills * 100,
        ping: Math.floor(Math.random() * 20 + 25),
      }))
    ];

    list.sort((a, b) => b.score - a.score);
    return list;
  }

  private updateScoresList() {
    this.callbacks.onScoresUpdated(this.computeSortedScores());
  }

  private emitKillScorePopup(entry: KillFeedEntry) {
    if (entry.killerIsPlayer && (entry.isHeadshot || this.streak >= 2)) {
      soundEngine.playHeroKillQuip(this.operator.id);
    }
    this.callbacks.onKillScorePopup?.({
      id: entry.id,
      killerName: entry.killerName,
      killerIsPlayer: entry.killerIsPlayer,
      victimName: entry.victimName,
      victimIsPlayer: entry.victimIsPlayer,
      timeRemainingSeconds: this.getMatchTimeRemaining(),
      killGoal: this.killGoal,
      scores: this.computeSortedScores(),
      timestamp: entry.timestamp,
    });
  }

  private flushAbilityTelemetry() {
    if (this.abilitiesUsed > this.lastReportedAbilitiesUsed) {
      const diff = this.abilitiesUsed - this.lastReportedAbilitiesUsed;
      this.lastReportedAbilitiesUsed = this.abilitiesUsed;
      this.callbacks.onAbilityUsed?.(diff);
    }
  }

  private afterDraw(cb: () => void) {
    if (this.isDisposed) return;
    if (!this.isSoftwareGl) {
      this.animFrameId = requestAnimationFrame(cb);
      return;
    }
    const gl = this.renderer.getContext() as WebGL2RenderingContext;
    const sync = gl.fenceSync?.(gl.SYNC_GPU_COMMANDS_COMPLETE, 0);
    if (!sync) {
      this.swFrameTimeout = window.setTimeout(cb, 80);
      return;
    }
    const poll = () => {
      if (this.isDisposed) {
        gl.deleteSync(sync);
        return;
      }
      const status = gl.clientWaitSync(sync, gl.SYNC_FLUSH_COMMANDS_BIT, 0);
      if (status === gl.TIMEOUT_EXPIRED) {
        this.swFrameTimeout = window.setTimeout(poll, 4);
      } else {
        gl.deleteSync(sync);
        this.swFrameTimeout = window.setTimeout(cb, 80);
      }
    };
    this.swFrameTimeout = window.setTimeout(poll, 4);
  }

  // Main 60fps Loop
  private tick() {
    if (!this.container || this.isDisposed) return;
    const delta = Math.min(this.clock.getDelta(), 0.05);

    if (this.isMatchRunning) {
      if (this.ultimateCinematic?.active) {
        this.updateUltimateCinematic(delta);
        if (this.activeFlowingAura) {
          const done = updateFlowingAura(this.activeFlowingAura, delta);
          if (done) this.activeFlowingAura = null;
        }
        this.updateCapeClothPhysics(delta);
        this.updateBulletTracers(delta);
        this.cinemaMistManager?.update(delta);
        this.worldSimulator?.update(delta, this.playerPos);
        this.renderer.render(this.scene, this.camera);
        this.afterDraw(this.tick);
        return;
      }
      this.updatePlayerMovement(delta);
      this.updateWeaponAnimation(delta);
      this.updateCapeClothPhysics(delta);
      this.updateDashTrails(delta);
      if (this.isThermalOverload) {
        this.updateThermalOverload(delta);
      }
      this.updatePowerUps(delta);
      this.updateBots(delta);
      this.updateBulletTracers(delta);
      this.cinemaMistManager?.update(delta);
      this.updateWitchSpells(delta);
      this.updateFartClouds(delta);
      if (this.shadowArmy) {
        this.updateShadowArmy(delta);
      }
      if (this.isFlying && this.operator.id === 'saitama') {
        if (this.fartPropulsionTimer > 0) {
          this.fartPropulsionTimer = Math.max(0, this.fartPropulsionTimer - delta);
        }
        const flightSpeed = this.playerVelocity.length();
        this.fartPuffAccum += delta * (flightSpeed > 10 ? 1.8 : 0.75);
        if (this.fartPuffAccum >= 0.24) {
          this.fartPuffAccum = 0;
          this.spawnSeriousFartCloud(false);
          if (flightSpeed > 12) {
            soundEngine.playSeriousFartPropulsion(false);
          }
        }
      }
      this.worldSimulator?.update(delta, this.playerPos);

      // Witch Elemental Burn DoT & Water Slow timers (resisted by Fire/Frost Maxwell)
      if (this.operator.id === 'maxwell_shodron') {
        if (this.currentMagicElement === 'fire') this.playerBurnTimer = 0;
        if (this.currentMagicElement === 'frost') {
          this.playerWaterSlowTimer = 0;
          if (this.armor < 100 && this.health > 0) {
            this.armor = Math.min(100, this.armor + delta * 4.5);
            this.frostArmorAccum += delta;
            if (this.frostArmorAccum >= 0.25) {
              this.frostArmorAccum = 0;
              this.callbacks.onHealthChanged(Math.round(this.health), Math.round(this.armor));
            }
          }
        }
      }
      if (this.playerWaterSlowTimer > 0) {
        this.playerWaterSlowTimer = Math.max(0, this.playerWaterSlowTimer - delta);
      }
      if (this.playerBurnTimer > 0 && this.health > 0) {
        this.playerBurnTimer = Math.max(0, this.playerBurnTimer - delta);
        this.burnTickAccum += delta;
        if (this.burnTickAccum >= 0.7) {
          this.burnTickAccum = 0;
          this.damagePlayer(5, this.playerBurnAttacker, 'Fire Magic (Burn)');
        }
      }

      // Firing continuously if automatic weapon (disabled while Thermal Overload beams active)
      if (!this.isThermalOverload) {
        if (this.isFiring && this.getCurrentWeapon().isAutomatic) {
          this.shoot();
        } else if (this.isFiring && !this.getCurrentWeapon().isAutomatic && this.clock.getElapsedTime() - this.lastFireTime > 0.3) {
          this.shoot();
        }
      }

      // Check reload completion
      if (this.isReloading && this.clock.getElapsedTime() >= this.reloadEndTime) {
        const cur = this.getCurrentWeapon();
        const needed = cur.magSize - cur.currentAmmo;
        const toTake = Math.min(needed, cur.reserveAmmo);
        cur.currentAmmo += toTake;
        cur.reserveAmmo -= toTake;
        this.isReloading = false;
        this.callbacks.onAmmoChanged(cur.currentAmmo, cur.reserveAmmo);
      }

      // Ki / Yellow Sun / Aether Mana charging & Superman Poise recovery
      if (this.isKiCharging) {
        this.kiEnergy = Math.min(100, this.kiEnergy + delta * 45);
        this.callbacks.onKiChanged?.(Math.round(this.kiEnergy));
      } else if (this.operator.id === 'superman' && !this.isThermalOverload && this.kiEnergy < 100) {
        // Passive Yellow Sun radiation charge
        this.kiEnergy = Math.min(100, this.kiEnergy + delta * 5.0);
        this.callbacks.onKiChanged?.(Math.round(this.kiEnergy));
      } else if (this.operator.id === 'maxwell_shodron' && this.kiEnergy < 100) {
        // Passive Aether Mana regeneration (accelerated in Lightning & Arcane forms)
        const regenRate =
          this.currentMagicElement === 'lightning'
            ? 13.0
            : this.currentMagicElement === 'arcane'
            ? 11.0
            : 7.5;
        this.kiEnergy = Math.min(100, this.kiEnergy + delta * regenRate);
        this.callbacks.onKiChanged?.(Math.round(this.kiEnergy));
      } else if (
        (this.operator.id === 'king_opm' ||
          this.operator.id === 'the_flash' ||
          this.operator.id === 'green_lantern' ||
          this.operator.id === 'shazam_champion' ||
          this.operator.id === 'thor_odinson' ||
          this.operator.id === 'silvester_jais' ||
          this.operator.id === 'dre_titan' ||
          this.operator.id === 'the_truth' ||
          this.operator.id === 'heiliea_valkyrie' ||
          this.operator.id === 'the_baby' ||
          this.operator.id === 'zenitsu_agatsuma' ||
          this.operator.id === 'tanjiro_kamado' ||
          this.operator.id === 'muzan_kibutsuji' ||
          this.operator.id === 'anos_voldigoad' ||
          this.operator.id === 'satoru_gojo' ||
          this.operator.id === 'rimuru_tempest' ||
          this.operator.id === 'sung_jinwoo' ||
          this.operator.id === 'naruto_uzumaki') &&
        this.kiEnergy < 100
      ) {
        const heroRegen =
          this.operator.id === 'silvester_jais' || this.operator.id === 'anos_voldigoad'
            ? 18.0
            : this.operator.id === 'satoru_gojo' || this.operator.id === 'rimuru_tempest'
            ? 15.0
            : this.operator.id === 'the_truth' || this.operator.id === 'sung_jinwoo' || this.operator.id === 'naruto_uzumaki'
            ? 13.0
            : 11.5;
        this.kiEnergy = Math.min(100, this.kiEnergy + delta * heroRegen);
        this.callbacks.onKiChanged?.(Math.round(this.kiEnergy));
      } else if (this.operator.id === 'saitama' && this.kiEnergy < 100) {
        const tier = this.getSaitamaTerraTier();
        this.kiEnergy = Math.min(100, this.kiEnergy + delta * (24.0 + tier * 2.5));
        this.callbacks.onKiChanged?.(Math.round(this.kiEnergy));
      } else if (this.kiEnergy < 100 && !this.operator.id.startsWith('vanguard') && !this.operator.id.startsWith('spectre') && !this.operator.id.startsWith('reaper')) {
        this.kiEnergy = Math.min(100, this.kiEnergy + delta * 12.0);
        this.callbacks.onKiChanged?.(Math.round(this.kiEnergy));
      }

      // Passive Cellular / Spirit / Demon / Terra Regeneration
      const saitamaTier = this.getSaitamaTerraTier();
      if (
        ((this.operator.id === 'saitama' && saitamaTier >= 1) ||
          this.operator.id === 'muzan_kibutsuji' ||
          this.operator.id === 'rimuru_tempest' ||
          this.operator.id === 'naruto_uzumaki' ||
          this.operator.id === 'anos_voldigoad' ||
          this.operator.id === 'itachi_uchiha') &&
        this.health > 0 &&
        this.health < 100
      ) {
        const prevFloor = Math.floor(this.health);
        const regenPerSec = this.operator.id === 'saitama' ? 1.5 + saitamaTier * 0.9 : 2.8;
        this.health = Math.min(100, this.health + delta * regenPerSec);
        if (Math.floor(this.health) !== prevFloor || this.health >= 100) {
          this.callbacks.onHealthChanged(Math.round(this.health), Math.round(this.armor));
        }
      }

      if (this.operator.id === 'superman') {
        if (this.isStaggered) {
          this.staggerRecoverTimer -= delta;
          if (this.staggerRecoverTimer <= 0) {
            this.isStaggered = false;
            this.staggerResistance = 65;
            this.callbacks.onStaggerChanged?.(65, false);
          }
        } else if (this.staggerResistance < 100) {
          if (this.staggerDelayTimer > 0) {
            this.staggerDelayTimer -= delta;
          } else {
            this.staggerResistance = Math.min(100, this.staggerResistance + delta * 14);
            this.callbacks.onStaggerChanged?.(Math.round(this.staggerResistance), false);
          }
        }
      }

      this.flushAbilityTelemetry();

      // Match timer countdown (paused in infinite-time Training Center)
      if (!this.isTraining) {
        this.matchTimer -= delta;
        if (this.matchTimer <= 0) {
          this.isMatchRunning = false;
          if (this.isThermalOverload) this.stopThermalOverload();
          const isPlayerWin = this.kills >= 10;
          this.callbacks.onMatchOver(isPlayerWin ? this.operatorName : 'Hostile Team', isPlayerWin);
          const stats = this.buildEndOfMatchStats(isPlayerWin);
          this.callbacks.onMatchOverWithStats?.(stats);
        }
      }
    }

    this.renderer.render(this.scene, this.camera);
    this.afterDraw(this.tick);
  }

  private updatePlayerMovement(delta: number) {
    // 1. Process Look Angles with Sensitivity (supports drag delta + continuous orbit lookInput)
    const sens = this.settings.touchSensitivity * (this.isADS ? 0.45 : 1.0);
    this.playerYaw -= (this.lookDelta.x * 0.003 + this.lookInput.x * delta * 2.4) * sens;
    this.playerPitch -=
      (this.lookDelta.y * 0.003 + this.lookInput.y * delta * 1.8) *
      sens *
      (this.settings.invertY ? -1 : 1);
    this.playerPitch = Math.max(-Math.PI / 2.2, Math.min(Math.PI / 2.2, this.playerPitch));

    // Reset look delta
    this.lookDelta.x = 0;
    this.lookDelta.y = 0;

    // Smooth Recoil Recovery & Environmental Camera Shake
    this.recoilPitch = THREE.MathUtils.damp(this.recoilPitch, 0, 15, delta);
    this.recoilYaw = THREE.MathUtils.damp(this.recoilYaw, 0, 15, delta);
    this.screenShake = THREE.MathUtils.damp(this.screenShake, 0, 8, delta);
    const simShake = this.worldSimulator ? this.worldSimulator.sampleCameraShake() : { pitchOffset: 0, yawOffset: 0, rollOffset: 0 };
    const localShakePitch = (Math.random() - 0.5) * this.screenShake * 0.025;
    const localShakeYaw = (Math.random() - 0.5) * this.screenShake * 0.025;

    // Update slide / kick / punch timers
    if (this.slideTimer > 0) {
      this.slideTimer = Math.max(0, this.slideTimer - delta);
      this.playerVelocity.x = this.slideDir.x * 13.5 * (0.4 + this.slideTimer);
      this.playerVelocity.z = this.slideDir.z * 13.5 * (0.4 + this.slideTimer);
      if (Math.random() < 0.35) {
        this.worldSimulator?.spawnFootstepDust(this.playerPos, 0.8);
      }
    }
    if (this.kickTimer > 0) {
      this.kickTimer = Math.max(0, this.kickTimer - delta);
    }
    if (this.punchAnimTimer > 0) {
      this.punchAnimTimer = Math.max(0, this.punchAnimTimer - delta);
    }
    if (this.saitamaUltimateFaceTimer > 0) {
      this.saitamaUltimateFaceTimer = Math.max(0, this.saitamaUltimateFaceTimer - delta);
    }
    if (this.saitamaHitFaceTimer > 0) {
      this.saitamaHitFaceTimer = Math.max(0, this.saitamaHitFaceTimer - delta);
    }

    // Apply rotation to Camera (supports custom vertical viewpoint tilt such as From Up / Sky View)
    const camPitchBias = this.isThirdPerson
      ? THREE.MathUtils.degToRad(THREE.MathUtils.clamp(this.settings.cameraPitchOffset ?? 0, -65, 25))
      : 0;
    const effectivePitch = THREE.MathUtils.clamp(
      this.playerPitch + camPitchBias + this.recoilPitch + simShake.pitchOffset + localShakePitch,
      -1.42,
      1.28
    );
    this.camera.rotation.order = 'YXZ';
    this.camera.rotation.y = this.playerYaw + this.recoilYaw + simShake.yawOffset + localShakeYaw;
    this.camera.rotation.x = effectivePitch;
    this.camera.rotation.z = simShake.rollOffset + (this.slideTimer > 0 ? 0.04 : 0);

    // 2. Process Movement Vector with GroundLayer FrictionCoefficient (0.85)
    const friction = this.worldSimulator ? this.worldSimulator.getFrictionCoefficient() : 0.85;
    const groundDamping = 10.5 + friction * 4.5;
    const heroSpeedMap: Record<string, number> = {
      the_flash: 1.52,
      silvester_jais: 1.48,
      zenitsu_agatsuma: 1.44,
      the_baby: 1.4,
      garou_opm: 1.4,
      sung_jinwoo: 1.38,
      spider_man: 1.36,
      satoru_gojo: 1.36,
      anos_voldigoad: 1.36,
      sasuke_uchiha: 1.36,
      naruto_uzumaki: 1.35,
      rimuru_tempest: 1.34,
      monkey_d_luffy: 1.34,
      yuji_itadori: 1.34,
      itachi_uchiha: 1.32,
      iron_man: 1.26,
      heiliea_valkyrie: 1.24,
      muzan_kibutsuji: 1.22,
      tanjiro_kamado: 1.2,
      wonder_woman: 1.2,
    };
    const saitamaMoveBonus =
      this.operator.id === 'saitama' ? 1.42 + this.getSaitamaTerraTier() * 0.05 : 0;
    const speedMultiplier =
      (this.speedBoostTimer > 0 ? 1.7 : 1.0) *
      (saitamaMoveBonus || heroSpeedMap[this.operator.id] || 1.0) *
      (this.operator.id === 'maxwell_shodron' && this.currentMagicElement === 'lightning' ? 1.38 : 1.0) *
      (this.isADS ? 0.6 : 1.0) *
      (this.isCrouched ? 0.5 : 1.0) *
      (this.playerWaterSlowTimer > 0 ? 0.68 : 1.0);
    const baseSpeed = 7.0 * speedMultiplier;

    // Move forward/strafe relative to yaw
    const forward = new THREE.Vector3(-Math.sin(this.playerYaw), 0, -Math.cos(this.playerYaw));
    const right = new THREE.Vector3(Math.cos(this.playerYaw), 0, -Math.sin(this.playerYaw));

    // Flash, Silvester, Zenitsu & high-speed heroes ambient trail orbs
    if (
      (this.operator.id === 'the_flash' ||
        this.operator.id === 'silvester_jais' ||
        this.operator.id === 'zenitsu_agatsuma' ||
        this.operator.id === 'heiliea_valkyrie' ||
        this.operator.id === 'sung_jinwoo' ||
        this.operator.id === 'naruto_uzumaki' ||
        this.operator.id === 'garou_opm' ||
        this.operator.id === 'satoru_gojo') &&
      Math.hypot(this.playerVelocity.x, this.playerVelocity.z) > 8.0 &&
      Math.random() < 0.45
    ) {
      this.spawnDashTrailOrb(
        this.operator.id === 'silvester_jais' || this.operator.id === 'satoru_gojo'
          ? '#38bdf8'
          : this.operator.id === 'heiliea_valkyrie'
          ? '#f472b6'
          : this.operator.id === 'sung_jinwoo' || this.operator.id === 'garou_opm'
          ? '#a855f7'
          : '#facc15'
      );
    }

    // Super-Speed Dash burst
    if (this.superDashTimer > 0) {
      this.superDashTimer = Math.max(0, this.superDashTimer - delta);
      this.playerVelocity.x = this.superDashDir.x * 28.5;
      this.playerVelocity.z = this.superDashDir.z * 28.5;
      if (this.isFlying) {
        this.playerVelocity.y = this.superDashDir.y * 22.0;
      }
      this.spawnDashTrailOrb(
        this.operator.id === 'the_flash' ||
          this.operator.id === 'shazam_champion' ||
          this.operator.id === 'zenitsu_agatsuma'
          ? '#facc15'
          : this.operator.id === 'silvester_jais'
          ? '#38bdf8'
          : this.operator.id === 'heiliea_valkyrie'
          ? '#f472b6'
          : undefined
      );
    } else if (this.isThermalOverload) {
      // Mid-air locked hover during Thermal Overload while sweeping 180+ deg laser beams
      this.playerVelocity.x = THREE.MathUtils.damp(this.playerVelocity.x, 0, 12, delta);
      this.playerVelocity.z = THREE.MathUtils.damp(this.playerVelocity.z, 0, 12, delta);
      this.playerVelocity.y = THREE.MathUtils.damp(this.playerVelocity.y, 0, 12, delta);
    } else if (this.slideTimer <= 0) {
      if (this.isFlying) {
        // Omni-directional Flight with smooth acceleration curves & Sonic Boom transition
        const camForward = new THREE.Vector3();
        this.camera.getWorldDirection(camForward);
        const flightDir = camForward
          .multiplyScalar(this.moveInput.y)
          .add(right.clone().multiplyScalar(this.moveInput.x));
        const isSaitama = this.operator.id === 'saitama';
        const terraTier = this.getSaitamaTerraTier();
        const flightMaxSpeed =
          (this.speedBoostTimer > 0 ? 25.0 : 18.5) + (isSaitama ? 6.0 + terraTier * 1.8 : 0);
        if (flightDir.lengthSq() > 0.01) {
          flightDir.normalize();
          this.playerVelocity.x = THREE.MathUtils.damp(this.playerVelocity.x, flightDir.x * flightMaxSpeed, 4.2, delta);
          this.playerVelocity.z = THREE.MathUtils.damp(this.playerVelocity.z, flightDir.z * flightMaxSpeed, 4.2, delta);
          this.playerVelocity.y = THREE.MathUtils.damp(this.playerVelocity.y, flightDir.y * flightMaxSpeed, 4.2, delta);
        } else {
          // Hover glide damp
          this.playerVelocity.x = THREE.MathUtils.damp(this.playerVelocity.x, 0, 3.8, delta);
          this.playerVelocity.z = THREE.MathUtils.damp(this.playerVelocity.z, 0, 3.8, delta);
          this.playerVelocity.y = THREE.MathUtils.damp(this.playerVelocity.y, Math.sin(this.clock.getElapsedTime() * 2.5) * 0.25, 4.5, delta);
        }

        const flightSpeed = this.playerVelocity.length();
        const isFastFlight = flightSpeed > 13.5;
        if (isFastFlight && !this.wasFastFlight) {
          soundEngine.playSonicBoom();
          this.spawnSonicBoomRing();
          this.screenShake = Math.max(this.screenShake, 0.45);
        }
        this.wasFastFlight = isFastFlight;
      } else {
        this.wasFastFlight = false;
        const moveDir = forward.multiplyScalar(this.moveInput.y).add(right.multiplyScalar(this.moveInput.x));
        if (moveDir.lengthSq() > 0.01) {
          moveDir.normalize();
          this.playerVelocity.x = THREE.MathUtils.damp(this.playerVelocity.x, moveDir.x * baseSpeed, 12, delta);
          this.playerVelocity.z = THREE.MathUtils.damp(this.playerVelocity.z, moveDir.z * baseSpeed, 12, delta);

          // Stride-based footstep sound + granular terrain dust kick-up
          if (this.isGrounded) {
            const horizSpeed = Math.hypot(this.playerVelocity.x, this.playerVelocity.z);
            this.footstepAccumulator += horizSpeed * delta;
            if (this.footstepAccumulator >= 2.2) {
              this.footstepAccumulator = 0;
              this.footstepSide *= -1;
              soundEngine.playFootstep();
              this.worldSimulator?.spawnFootstepDust(this.playerPos, speedMultiplier);
            }
          }
        } else {
          this.playerVelocity.x = THREE.MathUtils.damp(this.playerVelocity.x, 0, groundDamping, delta);
          this.playerVelocity.z = THREE.MathUtils.damp(this.playerVelocity.z, 0, groundDamping, delta);
        }
      }
    }

    // Gravity (Moon 0.38G reduced gravity, disabled during active Flight or Thermal Overload hover)
    if (!this.isFlying && !this.isThermalOverload) {
      const gravityAccel = this.activeMap.theme === 'the_moon' ? 7.2 : 18.0;
      this.playerVelocity.y -= gravityAccel * delta;
    }

    const eyeHeightOffset = this.getEyeHeightOffset();
    const prevFeetY = this.playerPos.y - eyeHeightOffset;

    // Proposed feet position
    const nextFeetPos = new THREE.Vector3(
      this.playerPos.x + this.playerVelocity.x * delta,
      prevFeetY + this.playerVelocity.y * delta,
      this.playerPos.z + this.playerVelocity.z * delta
    );
    if (this.isFlying) {
      nextFeetPos.y = Math.min(28 - eyeHeightOffset, nextFeetPos.y);
    }

    // Separate player horizontally from living bots/Witches so characters cannot walk straight through each other
    const playerRadius = 0.48;
    const botRadius = 0.45;
    const minEntityDist = playerRadius + botRadius;
    for (let i = 0; i < this.bots.length; i++) {
      const bot = this.bots[i];
      if (!bot.isAlive) continue;
      if (Math.abs(nextFeetPos.y - bot.pos.y) > 1.75) continue;
      const dx = nextFeetPos.x - bot.pos.x;
      const dz = nextFeetPos.z - bot.pos.z;
      const distSq = dx * dx + dz * dz;
      if (distSq < minEntityDist * minEntityDist) {
        const dist = Math.sqrt(distSq);
        const nx = dist > 1e-4 ? dx / dist : 1;
        const nz = dist > 1e-4 ? dz / dist : 0;
        const push = (minEntityDist - dist) * 0.65;
        nextFeetPos.x += nx * push;
        nextFeetPos.z += nz * push;
        bot.pos.x -= nx * (minEntityDist - dist) * 0.35;
        bot.pos.z -= nz * (minEntityDist - dist) * 0.35;
      }
    }

    // Full narrowphase 3D collision resolution (walls, buildings, waist-high barriers, cylinders, trees, walkable ramps, craters)
    const charHeight = eyeHeightOffset + 0.16;
    const preLandingVelY = this.playerVelocity.y;
    const collisionRes = resolveCharacterCollision(
      nextFeetPos,
      prevFeetY,
      playerRadius,
      charHeight,
      this.playerVelocity,
      this.getCollisionContext(),
      { isFlying: this.isFlying }
    );

    if (collisionRes.isGrounded) {
      if (!this.wasGrounded && preLandingVelY <= -2.5) {
        this.landingDip = Math.min(0.24, Math.abs(preLandingVelY) * 0.016);
        this.worldSimulator?.spawnFootstepDust(
          nextFeetPos,
          this.activeMap.theme === 'the_moon' ? 2.4 : 1.8
        );
        soundEngine.playFootstep();
      }
      this.isGrounded = true;
    } else {
      this.isGrounded = false;
    }
    this.wasGrounded = this.isGrounded;

    this.playerPos.set(nextFeetPos.x, collisionRes.feetY + eyeHeightOffset, nextFeetPos.z);
    this.updateThirdPersonCamera(delta);
  }

  private getEyeHeightOffset(): number {
    return this.slideTimer > 0 ? 0.95 : this.isCrouched ? 1.1 : 1.7;
  }

  private getCollisionContext(): CollisionQueryContext {
    this.snappedFloraIds.clear();
    if (this.builtMap) {
      for (let i = 0; i < this.builtMap.flora.length; i++) {
        if (this.builtMap.flora[i].isSnapped) {
          this.snappedFloraIds.add(this.builtMap.flora[i].id);
        }
      }
    }
    return {
      obstacles: this.builtMap?.obstacles ?? [],
      mapSize: this.activeMap.mapSize,
      getTerrainHeight: (x: number, z: number) =>
        this.worldSimulator ? this.worldSimulator.getGroundHeightAt(x, z) : 0,
      snappedFloraIds: this.snappedFloraIds,
    };
  }

  private resolvePlayerCollision(prevFeetY: number, vel: THREE.Vector3 | null = this.playerVelocity): boolean {
    const eyeHeightOffset = this.getEyeHeightOffset();
    const feetPos = new THREE.Vector3(this.playerPos.x, this.playerPos.y - eyeHeightOffset, this.playerPos.z);
    const res = resolveCharacterCollision(
      feetPos,
      prevFeetY,
      0.48,
      eyeHeightOffset + 0.16,
      vel,
      this.getCollisionContext(),
      { isFlying: this.isFlying }
    );
    this.playerPos.set(feetPos.x, res.feetY + eyeHeightOffset, feetPos.z);
    return res.isGrounded;
  }

  /**
   * Moves the player across high-speed dashes, blinks, and teleports using swept collision substeps
   * so abilities never clip inside buildings, perimeter walls, trees, or waist-high cover.
   */
  private movePlayerBySweptStep(dir: THREE.Vector3, distance: number) {
    const stepDir = dir.clone();
    if (!this.isFlying) {
      stepDir.y *= 0.28;
    }
    if (stepDir.lengthSq() > 1e-6) {
      stepDir.normalize();
    } else {
      stepDir.set(0, 0, -1);
    }

    const steps = Math.max(1, Math.ceil(Math.abs(distance) / 0.85));
    const stepLen = distance / steps;
    const eyeHeightOffset = this.getEyeHeightOffset();
    const feetPos = new THREE.Vector3(this.playerPos.x, this.playerPos.y - eyeHeightOffset, this.playerPos.z);
    const ctx = this.getCollisionContext();

    for (let s = 0; s < steps; s++) {
      const prevFeetY = feetPos.y;
      feetPos.addScaledVector(stepDir, stepLen);
      if (this.isFlying) {
        feetPos.y = Math.min(28 - eyeHeightOffset, feetPos.y);
      }
      const res = resolveCharacterCollision(
        feetPos,
        prevFeetY,
        0.48,
        eyeHeightOffset + 0.16,
        null,
        ctx,
        { isFlying: this.isFlying, stepHeight: 0.55 }
      );
      feetPos.y = res.feetY;
      // Stop sweeping forward if dash slammed squarely into a solid obstacle/wall
      if (res.hitWall) {
        break;
      }
    }

    // Also separate cleanly from any bot standing at the arrival spot
    for (let i = 0; i < this.bots.length; i++) {
      const bot = this.bots[i];
      if (!bot.isAlive) continue;
      if (Math.abs(feetPos.y - bot.pos.y) > 1.75) continue;
      const dx = feetPos.x - bot.pos.x;
      const dz = feetPos.z - bot.pos.z;
      const distSq = dx * dx + dz * dz;
      const minD = 0.93;
      if (distSq < minD * minD) {
        const dist = Math.sqrt(distSq);
        const nx = dist > 1e-4 ? dx / dist : 1;
        const nz = dist > 1e-4 ? dz / dist : 0;
        feetPos.x += nx * (minD - dist);
        feetPos.z += nz * (minD - dist);
      }
    }
    resolveCharacterCollision(
      feetPos,
      feetPos.y,
      0.48,
      eyeHeightOffset + 0.16,
      null,
      ctx,
      { isFlying: this.isFlying }
    );

    this.playerPos.set(feetPos.x, feetPos.y + eyeHeightOffset, feetPos.z);
  }

  private updateThirdPersonCamera(delta: number) {
    const groundY = this.worldSimulator
      ? this.worldSimulator.getGroundHeightAt(this.playerPos.x, this.playerPos.z)
      : 0;
    const horizSpeed = Math.hypot(this.playerVelocity.x, this.playerVelocity.z);
    const isMoving = horizSpeed > 0.6;
    const elapsed = this.clock.getElapsedTime();

    // Update 3D player character mesh position & action animations
    if (this.playerMesh) {
      const halo = this.playerMesh.userData?.arcaneHalo as THREE.Object3D | undefined;
      if (halo) {
        halo.rotation.z += delta * (this.currentMagicElement === 'lightning' ? 2.4 : 1.1);
      }
      const orbitGroup = this.playerMesh.userData?.elementalOrbitGroup as THREE.Object3D | undefined;
      if (orbitGroup) {
        orbitGroup.rotation.y += delta * (this.currentMagicElement === 'lightning' ? 3.2 : 1.45);
      }
      const terraHalo = this.playerMesh.userData?.terraHalo as THREE.Object3D | undefined;
      if (terraHalo) {
        terraHalo.rotation.z += delta * 1.9;
        if (!this.playerMesh.userData?.isSaitamaV2) {
          terraHalo.rotation.x = Math.PI / 2 + Math.sin(elapsed * 2.1) * 0.18;
        }
      }
      const terraOrbit = this.playerMesh.userData?.terraOrbitGroup as THREE.Object3D | undefined;
      if (terraOrbit) {
        terraOrbit.rotation.y += delta * (1.8 + this.getSaitamaTerraTier() * 0.55);
      }
      const leftFistGlow = this.playerMesh.userData?.leftFistGlow as THREE.Mesh | undefined;
      const rightFistGlow = this.playerMesh.userData?.rightFistGlow as THREE.Mesh | undefined;
      if (leftFistGlow && rightFistGlow) {
        const pulse = 1 + Math.sin(elapsed * 7.5) * 0.16 + (this.punchAnimTimer > 0 ? 0.45 : 0);
        leftFistGlow.scale.setScalar(pulse);
        rightFistGlow.scale.setScalar(pulse);
      }

      if (this.activeFlowingAura) {
        const done = updateFlowingAura(this.activeFlowingAura, delta);
        if (done) {
          this.activeFlowingAura = null;
        }
      }

      // Live 5-stage facial expressions for dedicated Saitama V2 model
      if (this.operator.id === 'saitama' && this.playerMesh.userData?.isSaitamaV2) {
        const saitamaTier = this.getSaitamaTerraTier();
        const isSeriousSkin = Boolean(this.playerMesh.userData?.saitamaIsSeriousSkin);
        let nextExpr: SaitamaExpression = 'idle';
        if (
          this.saitamaUltimateFaceTimer > 0 ||
          (saitamaTier >= 4 && (this.punchAnimTimer > 0 || this.isFiring))
        ) {
          nextExpr = 'ultimate';
        } else if (
          isSeriousSkin ||
          this.health <= 35 ||
          this.quadDamageTimer > 0 ||
          saitamaTier >= 1
        ) {
          nextExpr = 'serious';
        } else if (
          this.punchAnimTimer > 0 ||
          this.kickTimer > 0 ||
          this.isFiring ||
          this.saitamaHitFaceTimer > 0 ||
          this.streak >= 2
        ) {
          nextExpr = 'focused';
        } else if (isMoving || !this.isGrounded || this.isSprinting || this.isFlying) {
          nextExpr = 'alert';
        }
        setSaitamaExpression(this.playerMesh, nextExpr);
      }

      const feetY = Math.max(groundY, this.playerPos.y - (this.slideTimer > 0 ? 0.95 : this.isCrouched ? 1.1 : 1.7));
      const walkBob = isMoving && this.isGrounded && this.slideTimer <= 0 && !this.isFlying ? Math.abs(Math.sin(elapsed * 11)) * 0.06 : 0;
      const hoverBob = (this.isFlying || this.isThermalOverload) && !this.isGrounded ? Math.sin(elapsed * 2.8) * 0.08 : 0;

      this.playerMesh.position.set(this.playerPos.x, feetY + walkBob + hoverBob, this.playerPos.z);

      // Smoothly turn character toward 360 movement direction (front/back/left/right) when walking freely,
      // and snap cleanly toward camera aim yaw when attacking, aiming, or unleashing Thermal Overload
      const isAttackingOrAiming =
        this.isFiring ||
        this.isADS ||
        this.punchAnimTimer > 0 ||
        this.kickTimer > 0 ||
        this.isThermalOverload;
      let targetFacingYaw = this.playerYaw;
      if (!isAttackingOrAiming && isMoving) {
        targetFacingYaw = Math.atan2(-this.playerVelocity.x, -this.playerVelocity.z);
      }
      // Shortest angular interpolation
      let angleDiff = targetFacingYaw - this.meshFacingYaw;
      while (angleDiff > Math.PI) angleDiff -= Math.PI * 2;
      while (angleDiff < -Math.PI) angleDiff += Math.PI * 2;
      this.meshFacingYaw += angleDiff * Math.min(1, delta * (isAttackingOrAiming ? 22 : 12));

      // Base rotation faces away from camera along character facing angle
      let yawOffset = Math.PI;
      let pitchLean = 0;
      let rollLean = 0;

      if (this.slideTimer > 0) {
        pitchLean = 0.55; // low slide lean back
        this.playerMesh.position.y -= 0.25;
      } else if (this.isThermalOverload) {
        // Hover poised mid-air aiming laser eyes
        pitchLean = -0.14;
      } else if (this.isFlying && !this.isGrounded) {
        // Superman flight angle scales smoothly with horizontal flight speed
        pitchLean = -Math.min(0.95, horizSpeed / 18.0) - 0.1;
      } else if (this.kickTimer > 0) {
        const p = 1 - this.kickTimer / 0.38;
        yawOffset += Math.sin(p * Math.PI) * 1.45;
        pitchLean = -0.32 * Math.sin(p * Math.PI);
        rollLean = 0.28 * Math.sin(p * Math.PI);
      } else if (this.punchAnimTimer > 0) {
        const p = 1 - this.punchAnimTimer / 0.22;
        pitchLean = -0.25 * Math.sin(p * Math.PI);
        yawOffset -= 0.38 * Math.sin(p * Math.PI);
      } else if (isMoving) {
        pitchLean = -0.06;
      }

      this.playerMesh.rotation.set(pitchLean, this.meshFacingYaw + yawOffset, rollLean);

      // Articulated realistic limb stride, combat punch/kick, and natural breathing motion
      const leftLeg = this.playerMesh.userData?.leftLegGroup as THREE.Object3D | undefined;
      const rightLeg = this.playerMesh.userData?.rightLegGroup as THREE.Object3D | undefined;
      const leftArm = this.playerMesh.userData?.leftArmGroup as THREE.Object3D | undefined;
      const rightArm = this.playerMesh.userData?.rightArmGroup as THREE.Object3D | undefined;
      if (leftLeg && rightLeg && leftArm && rightArm) {
        const strideAmp = isMoving && this.isGrounded && this.slideTimer <= 0 && !this.isFlying ? 0.52 : 0;
        const phase = elapsed * 11.5;
        let targetLLeg = Math.sin(phase) * strideAmp;
        let targetRLeg = -Math.sin(phase) * strideAmp;
        let targetLArm = -0.08 - Math.sin(phase) * strideAmp * 0.65 + Math.sin(elapsed * 2.1) * 0.02;
        let targetRArm = -0.08 + Math.sin(phase) * strideAmp * 0.65 - Math.sin(elapsed * 2.1) * 0.02;

        if (this.punchAnimTimer > 0) {
          const p = Math.sin((1 - this.punchAnimTimer / 0.22) * Math.PI);
          targetRArm = -1.38 * p;
          targetLArm = 0.22 * p;
        } else if (this.kickTimer > 0) {
          const p = Math.sin((1 - this.kickTimer / 0.38) * Math.PI);
          targetRLeg = -1.25 * p;
          targetLArm = -0.5 * p;
        }

        const lerpRate = Math.min(1, delta * 18);
        leftLeg.rotation.x = THREE.MathUtils.lerp(leftLeg.rotation.x, targetLLeg, lerpRate);
        rightLeg.rotation.x = THREE.MathUtils.lerp(rightLeg.rotation.x, targetRLeg, lerpRate);
        leftArm.rotation.x = THREE.MathUtils.lerp(leftArm.rotation.x, targetLArm, lerpRate);
        rightArm.rotation.x = THREE.MathUtils.lerp(rightArm.rotation.x, targetRArm, lerpRate);
      }
    }

    if (!this.isThirdPerson) {
      this.camera.position.copy(this.playerPos);
      return;
    }

    // Third-person customizable cinematic viewing point (distance zoom, overhead height, and shoulder offset)
    const zoomDistMult = THREE.MathUtils.clamp(this.settings.cameraZoom ?? 1.0, 0.5, 3.2);
    const userHeight = THREE.MathUtils.clamp(this.settings.cameraHeight ?? 0.0, -0.6, 10.5);
    const userShoulder = THREE.MathUtils.clamp(this.settings.cameraShoulder ?? 0.0, -1.0, 1.0);

    const isSaitamaV2 = this.operator.id === 'saitama' && Boolean(this.playerMesh?.userData?.isSaitamaV2);
    const backDist = (this.isADS ? (isSaitamaV2 ? 1.15 : 1.22) : (isSaitamaV2 ? 1.44 : 1.72)) * zoomDistMult;
    const sideOffset = this.isADS
      ? (userShoulder >= 0 ? Math.max(0.42, userShoulder) : Math.min(-0.42, userShoulder))
      : userShoulder;
    const feetYForCam = Math.max(groundY, this.playerPos.y - (this.slideTimer > 0 ? 0.95 : this.isCrouched ? 1.1 : 1.7));

    const camForward = new THREE.Vector3();
    this.camera.getWorldDirection(camForward);
    // For overhead / "From Up" viewpoints, anchor horizontal pull-back along playerYaw so high camera stays over player
    const horizForward = new THREE.Vector3(-Math.sin(this.playerYaw), 0, -Math.cos(this.playerYaw)).normalize();
    const overheadBlend = THREE.MathUtils.clamp((userHeight - 1.0) / 2.2, 0, 1);
    const pullBackDir = camForward.clone().lerp(horizForward, overheadBlend).normalize();
    const camRight = new THREE.Vector3(Math.cos(this.playerYaw), 0, -Math.sin(this.playerYaw));

    this.landingDip = THREE.MathUtils.damp(this.landingDip, 0, 12, Math.max(0, delta));
    const defaultPivotY = this.slideTimer > 0 ? 0.55 : this.isADS ? 1.28 : isSaitamaV2 ? 1.12 : 1.04;
    const pivot = new THREE.Vector3(
      this.playerPos.x,
      Math.max(
        groundY + 0.35,
        feetYForCam + defaultPivotY + userHeight - this.landingDip
      ),
      this.playerPos.z
    );

    const desiredCamPos = pivot
      .clone()
      .addScaledVector(pullBackDir, -backDist)
      .addScaledVector(camRight, sideOffset);

    // Clamp camera above ground heightfield
    const camGround = this.worldSimulator
      ? this.worldSimulator.getGroundHeightAt(desiredCamPos.x, desiredCamPos.z)
      : 0;
    desiredCamPos.y = Math.max(camGround + 0.45, desiredCamPos.y);

    // Prevent camera from clipping inside arena obstacles (exact OBB, cylinder, and AABB raycast)
    if (this.builtMap) {
      const rayDir = desiredCamPos.clone().sub(pivot);
      const maxLen = rayDir.length();
      if (maxLen > 0.01) {
        rayDir.divideScalar(maxLen);
        const clippedDist = clipCameraRayAgainstObstacles(
          pivot,
          desiredCamPos,
          this.builtMap.obstacles,
          this.snappedFloraIds
        );
        if (clippedDist < maxLen) {
          desiredCamPos.copy(pivot).addScaledVector(rayDir, clippedDist);
        }
      }
    }

    if (delta <= 0) {
      this.camera.position.copy(desiredCamPos);
    } else {
      this.camera.position.lerp(desiredCamPos, 1 - Math.exp(-24 * delta));
    }
  }

  private updateWeaponAnimation(delta: number) {
    if (!this.weaponMesh) return;

    // ADS Zoom & User-Calibrated Viewpoint Lens
    const customFov = THREE.MathUtils.clamp(this.settings.cameraFov ?? 54, 40, 95);
    const baseFov = this.isThirdPerson ? customFov : Math.max(customFov, 68);
    const adsFov =
      this.getCurrentWeapon().type === 'sniper'
        ? 22
        : this.isThirdPerson
        ? Math.min(38, Math.round(customFov * 0.72))
        : 48;
    const targetFOV = this.isADS ? adsFov : baseFov;
    this.camera.fov = THREE.MathUtils.damp(this.camera.fov, targetFOV, 16, delta);
    this.camera.updateProjectionMatrix();

    // Weapon position lerp (ADS centers weapon in view)
    const targetPos = this.isADS 
      ? new THREE.Vector3(0, -0.16, -0.38) 
      : new THREE.Vector3(0.24, -0.22, -0.45);

    // Subtle breathing bob
    const isMoving = this.moveInput.x !== 0 || this.moveInput.y !== 0;
    const time = this.clock.getElapsedTime();
    const bobX = Math.sin(time * (isMoving ? 8 : 2)) * (isMoving ? 0.015 : 0.003);
    const bobY = Math.cos(time * (isMoving ? 16 : 4)) * (isMoving ? 0.015 : 0.003);

    targetPos.x += bobX;
    targetPos.y += bobY;

    this.weaponMesh.position.lerp(targetPos, delta * 14);

    // Return recoil rotation to center
    this.weaponMesh.rotation.x = THREE.MathUtils.damp(this.weaponMesh.rotation.x, 0.04, 12, delta);
  }

  private updatePowerUps(delta: number) {
    // Player active power-up timers
    if (this.quadDamageTimer > 0) {
      this.quadDamageTimer = Math.max(0, this.quadDamageTimer - delta);
    }
    if (this.speedBoostTimer > 0) {
      this.speedBoostTimer = Math.max(0, this.speedBoostTimer - delta);
    }

    // World pickup meshes animation & proximity detection
    const time = this.clock.getElapsedTime();

    this.powerUps.forEach(pUp => {
      const mesh = this.powerUpMeshes.get(pUp.id);
      if (!mesh) return;

      if (!pUp.isAvailable) {
        mesh.visible = false;
        pUp.respawnTimeRemaining -= delta;
        if (pUp.respawnTimeRemaining <= 0) {
          pUp.isAvailable = true;
          mesh.visible = true;
        }
        return;
      }

      // Rotate & Bob hologram
      const holo = mesh.getObjectByName('Hologram');
      if (holo) {
        holo.rotation.y = time * 2.5;
        holo.position.y = 1.0 + Math.sin(time * 3) * 0.15;
      }

      // Proximity check with player
      const pUpVec = new THREE.Vector3(pUp.position[0], pUp.position[1], pUp.position[2]);
      if (this.playerPos.distanceTo(pUpVec) < 1.8) {
        this.collectPowerUp(pUp);
      }
    });
  }

  private collectPowerUp(pUp: PowerUpInstance) {
    pUp.isAvailable = false;
    pUp.respawnTimeRemaining = pUp.respawnDelay;
    this.powerUpsCollected += 1;

    soundEngine.playPowerUp(pUp.type);

    if (pUp.type === 'health') {
      this.health = Math.min(100, this.health + 50);
      this.callbacks.onHealthChanged(this.health, this.armor);
    } else if (pUp.type === 'armor') {
      if (this.gameMode === 'duel_1v1') {
        this.health = Math.min(100, this.health + 15);
        this.callbacks.onHealthChanged(this.health, 0);
        this.callbacks.onPowerUpActive('1v1 DUEL: +15 HP (NO ARMOR)', 1.8);
      } else {
        this.armor = Math.min(100, this.armor + 50);
        this.callbacks.onHealthChanged(this.health, this.armor);
      }
    } else if (pUp.type === 'quad_damage') {
      this.quadDamageTimer = 15;
      soundEngine.playAnnouncer('quad_damage');
      this.triggerFlowingAura(this.operator.selectedSkinId, '#f59e0b', 5.0);
      this.callbacks.onPowerUpActive('QUAD DAMAGE (4x)', 15);
    } else if (pUp.type === 'speed') {
      this.speedBoostTimer = 15;
      this.triggerFlowingAura(this.operator.selectedSkinId, '#38bdf8', 5.0);
      this.callbacks.onPowerUpActive('SPEED OVERDRIVE (2x)', 15);
    } else if (pUp.type === 'ammo') {
      const cur = this.getCurrentWeapon();
      cur.currentAmmo = cur.magSize;
      cur.reserveAmmo = cur.magSize * 4;
      this.callbacks.onAmmoChanged(cur.currentAmmo, cur.reserveAmmo);
    }
  }

  private updateBots(delta: number) {
    const time = this.clock.getElapsedTime();
    const ctx = this.getCollisionContext();
    const isDuel = this.gameMode === 'duel_1v1';
    this.duelUiAccum += delta;
    if (isDuel && this.duelUiAccum >= 0.12) {
      this.duelUiAccum = 0;
      this.emitDuelOpponentStatus();
    }

    this.bots.forEach(bot => {
      if (!bot.isAlive) {
        bot.respawnTimer -= delta;
        if (bot.respawnTimer <= 0) {
          // Respawn Bot
          bot.isAlive = true;
          bot.health = isDuel ? 100 : (bot.isWitch ? 120 : 100);
          bot.maxHealth = bot.health;
          bot.armor = isDuel ? 0 : (bot.isWitch ? 30 : 25);
          bot.ultCharge = 0;
          bot.ultWindowTimer = 0;
          bot.frozenTimer = 0;
          bot.castAnimTimer = 0;
          bot.mesh.visible = true;
          if (isDuel) this.emitDuelOpponentStatus();

          const spawnIdx = Math.floor(Math.random() * (this.builtMap?.spawnPoints.length || 1));
          const spawn = this.builtMap?.spawnPoints[spawnIdx] || new THREE.Vector3(0, 0, 0);
          bot.pos.copy(spawn);
          resolveCharacterCollision(bot.pos, spawn.y, 0.45, 1.8, null, ctx);
          bot.mesh.position.copy(bot.pos);
        }
        return;
      }

      // Super-Breath Arctic Freeze state
      if (bot.frozenTimer > 0) {
        bot.frozenTimer = Math.max(0, bot.frozenTimer - delta);
        bot.mesh.position.copy(bot.pos);
        return;
      }

      // Animate Witch orbiting Fire/Water orbs & spell-casting staff
      if (bot.isWitch) {
        const orbitPivot = bot.mesh.userData?.magicOrbitPivot as THREE.Object3D | undefined;
        if (orbitPivot) {
          orbitPivot.rotation.y += delta * 2.5;
          orbitPivot.position.y = 1.48 + Math.sin(time * 3.2) * 0.08;
        }
        if (bot.castAnimTimer > 0) {
          bot.castAnimTimer = Math.max(0, bot.castAnimTimer - delta);
        }
        const staffGroup = bot.mesh.userData?.staffGroup as THREE.Object3D | undefined;
        if (staffGroup) {
          const swing = bot.castAnimTimer > 0 ? Math.sin((bot.castAnimTimer / 0.35) * Math.PI) * 0.65 : 0;
          staffGroup.rotation.x = 0.14 + swing + Math.sin(time * 2.2) * 0.04;
        }
      }

      const prevBotY = bot.pos.y;
      // Distance to Player
      const distToPlayer = bot.pos.distanceTo(this.playerPos);

      // AI Logic: If close to player, aim and cast/shoot
      if (distToPlayer < 38 && this.health > 0) {
        bot.state = 'attack';
        // Look at player (horizontal direction only so bots don't pitch into terrain)
        const lookDir = new THREE.Vector3(this.playerPos.x - bot.pos.x, 0, this.playerPos.z - bot.pos.z);
        if (lookDir.lengthSq() > 1e-4) lookDir.normalize();
        bot.rotY = Math.atan2(lookDir.x, lookDir.z);
        bot.mesh.rotation.y = bot.rotY;

        if (isDuel && !this.ultimateCinematic?.active) {
          if (bot.ultWindowTimer > 0) {
            bot.ultWindowTimer -= delta;
            if (bot.ultWindowTimer <= 0) {
              bot.ultCharge = 0;
              bot.ultWindowTimer = 0;
              this.spawnSigilRing(bot.pos.clone().setY(bot.pos.y + 0.5), '#ef4444', 14, 480);
              soundEngine.playUltimateExplosion(0.95, 'plasma');
              this.screenShake = Math.max(this.screenShake, 0.9);
              this.damagePlayer(15, bot.name, 'Rival Ultimate', 'ultimate', false);
              this.callbacks.onPowerUpActive(`${bot.name.toUpperCase()} LANDED ULTIMATE (-15% HP)!`, 2.0);
              this.emitDuelOpponentStatus();
            }
          } else {
            bot.ultCharge = Math.min(100, bot.ultCharge + delta * 9.5);
            if (bot.ultCharge >= 100) {
              bot.ultWindowTimer = 1.8;
              soundEngine.playAnnouncer('quad_damage');
              this.callbacks.onPowerUpActive('RIVAL CHARGING ULTIMATE — HIT [Q] TO CLASH!', 1.8);
              this.emitDuelOpponentStatus();
            }
          }
        }

        if (bot.isWitch) {
          // Elemental Witch casts Fire Magic & Water Magic projectiles
          if (time - bot.lastShotTime > 1.45) {
            bot.lastShotTime = time;
            bot.castAnimTimer = 0.35;
            this.castWitchSpell(bot, bot.nextSpell);
            bot.nextSpell = bot.nextSpell === 'fire' ? 'water' : 'fire';
          }
          // Witches strafe & maintain mid-range casting distance
          if (distToPlayer > 15) {
            bot.pos.addScaledVector(lookDir, delta * 3.4);
          } else if (distToPlayer < 9) {
            bot.pos.addScaledVector(lookDir, -delta * 2.6);
          }
        } else {
          // Shoot/strike at player with 78% tracked lock-on (evadable by sliding or moving 2m away)
          if (time - bot.lastShotTime > 1.25) {
            bot.lastShotTime = time;
            const trackingChance = THREE.MathUtils.clamp(
              (this.settings.attackTrackingChance ?? 78) / 100,
              0,
              1
            );
            const evadeDist = THREE.MathUtils.clamp(
              this.settings.dodgeEvadeDistance ?? 2.0,
              0.6,
              5.0
            );
            const willTrack = Math.random() < trackingChance;
            const origin = bot.pos.clone().setY(bot.pos.y + 1.28);
            const targetPt = this.playerPos.clone().add(new THREE.Vector3(0, -0.15, 0));
            if (!willTrack) {
              targetPt.x += (Math.random() - 0.5) * 4.4;
              targetPt.z += (Math.random() - 0.5) * 4.4;
            }
            this.createBulletTracer(origin, targetPt, {
              isBotAttack: true,
              attackerName: bot.name,
              weaponName: 'Tracked Strike',
              damageKind: 'normal',
              targetLockPos: this.playerPos.clone(),
              evadeRadius: evadeDist,
              homingActive: willTrack,
              pendingDamage: 16,
              speed: 33,
            });
          }
          if (distToPlayer > 12) {
            bot.pos.addScaledVector(lookDir, delta * 3.5);
          }
        }
      } else {
        // Patrol around map
        bot.rotY += delta * 0.5;
        bot.mesh.rotation.y = bot.rotY;
        const forward = new THREE.Vector3(Math.sin(bot.rotY), 0, Math.cos(bot.rotY));
        bot.pos.addScaledVector(forward, delta * 2.2);
      }

      // Gravity + solid obstacle/ramp collision for bots (Moon 0.38G reduced gravity)
      const botGrav = this.activeMap.theme === 'the_moon' ? 4.2 : 9.0;
      bot.pos.y = Math.max(0, bot.pos.y - botGrav * delta);
      const botRes = resolveCharacterCollision(bot.pos, prevBotY, 0.45, 1.8, null, ctx);
      if (botRes.hitWall) {
        // Nudge patrol heading away from walls so bots steer around obstacles cleanly
        bot.rotY += delta * 2.2;
      }
      const movedHoriz =
        Math.hypot(bot.pos.x - bot.mesh.position.x, bot.pos.z - bot.mesh.position.z) > 0.001 ||
        bot.state === 'patrol' ||
        distToPlayer > 12;
      bot.mesh.position.copy(bot.pos);

      // Articulated realistic limb stride for humanoid bots
      const leftLeg = bot.mesh.userData?.leftLegGroup as THREE.Object3D | undefined;
      const rightLeg = bot.mesh.userData?.rightLegGroup as THREE.Object3D | undefined;
      const leftArm = bot.mesh.userData?.leftArmGroup as THREE.Object3D | undefined;
      const rightArm = bot.mesh.userData?.rightArmGroup as THREE.Object3D | undefined;
      if (leftLeg && rightLeg && leftArm && rightArm) {
        const botAmp = movedHoriz ? 0.45 : 0.05;
        const phase = time * 8.5 + (bot.id.charCodeAt(bot.id.length - 1) || 0);
        const lr = Math.min(1, delta * 14);
        leftLeg.rotation.x = THREE.MathUtils.lerp(leftLeg.rotation.x, Math.sin(phase) * botAmp, lr);
        rightLeg.rotation.x = THREE.MathUtils.lerp(rightLeg.rotation.x, -Math.sin(phase) * botAmp, lr);
        leftArm.rotation.x = THREE.MathUtils.lerp(leftArm.rotation.x, -0.1 - Math.sin(phase) * botAmp * 0.6, lr);
        rightArm.rotation.x = THREE.MathUtils.lerp(
          rightArm.rotation.x,
          bot.state === 'attack' ? -0.45 : -0.1 + Math.sin(phase) * botAmp * 0.6,
          lr
        );
      }
    });

    // Bot-to-Bot horizontal capsule separation so AI fighters never stack inside one another
    for (let i = 0; i < this.bots.length; i++) {
      const a = this.bots[i];
      if (!a.isAlive) continue;
      for (let j = i + 1; j < this.bots.length; j++) {
        const b = this.bots[j];
        if (!b.isAlive) continue;
        if (Math.abs(a.pos.y - b.pos.y) > 1.7) continue;
        const dx = a.pos.x - b.pos.x;
        const dz = a.pos.z - b.pos.z;
        const distSq = dx * dx + dz * dz;
        const minD = 0.9;
        if (distSq < minD * minD) {
          const dist = Math.sqrt(distSq);
          const nx = dist > 1e-4 ? dx / dist : 1;
          const nz = dist > 1e-4 ? dz / dist : 0;
          const halfPush = (minD - dist) * 0.5;
          a.pos.x += nx * halfPush;
          a.pos.z += nz * halfPush;
          b.pos.x -= nx * halfPush;
          b.pos.z -= nz * halfPush;
          resolveCharacterCollision(a.pos, a.pos.y, 0.45, 1.8, null, ctx);
          resolveCharacterCollision(b.pos, b.pos.y, 0.45, 1.8, null, ctx);
          a.mesh.position.copy(a.pos);
          b.mesh.position.copy(b.pos);
        }
      }
    }
  }

  private castWitchSpell(bot: typeof this.bots[0], element: 'fire' | 'water') {
    const spawnOrigin = bot.pos.clone().add(new THREE.Vector3(0, 1.45, 0));
    const targetPoint = this.playerPos.clone().add(new THREE.Vector3(0, -0.15, 0));
    // Slight predictive spread so player can dodge or extinguish spells
    const dir = targetPoint.sub(spawnOrigin).normalize();
    dir.x += (Math.random() - 0.5) * 0.06;
    dir.y += (Math.random() - 0.5) * 0.04;
    dir.z += (Math.random() - 0.5) * 0.06;
    dir.normalize();

    const spellGroup = new THREE.Group();
    if (element === 'fire') {
      const core = new THREE.Mesh(
        new THREE.SphereGeometry(0.24, 12, 12),
        new THREE.MeshBasicMaterial({ color: '#fef08a' })
      );
      const flameShell = new THREE.Mesh(
        new THREE.SphereGeometry(0.42, 12, 12),
        new THREE.MeshBasicMaterial({
          color: '#f97316',
          transparent: true,
          opacity: 0.78,
          blending: THREE.AdditiveBlending,
          depthWrite: false,
        })
      );
      const flareRing = new THREE.Mesh(
        new THREE.TorusGeometry(0.48, 0.05, 8, 18),
        new THREE.MeshBasicMaterial({
          color: '#ef4444',
          transparent: true,
          opacity: 0.8,
        })
      );
      spellGroup.add(core, flameShell, flareRing);
    } else {
      const hydroCore = new THREE.Mesh(
        new THREE.SphereGeometry(0.26, 12, 12),
        new THREE.MeshBasicMaterial({ color: '#e0f2fe' })
      );
      const waterShell = new THREE.Mesh(
        new THREE.SphereGeometry(0.44, 12, 12),
        new THREE.MeshBasicMaterial({
          color: '#06b6d4',
          transparent: true,
          opacity: 0.75,
          blending: THREE.AdditiveBlending,
          depthWrite: false,
        })
      );
      const waveRing = new THREE.Mesh(
        new THREE.TorusGeometry(0.52, 0.06, 8, 20),
        new THREE.MeshBasicMaterial({
          color: '#38bdf8',
          transparent: true,
          opacity: 0.85,
        })
      );
      spellGroup.add(hydroCore, waterShell, waveRing);
    }

    spellGroup.position.copy(spawnOrigin);
    this.scene.add(spellGroup);
    soundEngine.playWitchMagic(element);

    const speed = element === 'fire' ? 26 : 24;
    this.witchSpells.push({
      mesh: spellGroup,
      element,
      pos: spawnOrigin,
      vel: dir.multiplyScalar(speed),
      life: 3.2,
      attackerName: bot.name,
    });
  }

  private disposeSpellObject(group: THREE.Group) {
    this.scene.remove(group);
    group.traverse(obj => {
      if (obj instanceof THREE.Mesh) {
        obj.geometry.dispose();
        if (Array.isArray(obj.material)) obj.material.forEach(m => m.dispose());
        else obj.material.dispose();
      }
    });
  }

  private updateWitchSpells(delta: number) {
    for (let i = this.witchSpells.length - 1; i >= 0; i--) {
      const spell = this.witchSpells[i];
      spell.life -= delta;
      spell.pos.addScaledVector(spell.vel, delta);
      spell.mesh.position.copy(spell.pos);
      spell.mesh.rotation.x += delta * 6.5;
      spell.mesh.rotation.y += delta * 8.0;

      let removeSpell = spell.life <= 0;

      // Ground impact
      const groundY = this.worldSimulator
        ? this.worldSimulator.getGroundHeightAt(spell.pos.x, spell.pos.z)
        : 0;
      if (!removeSpell && spell.pos.y <= groundY + 0.25) {
        this.worldSimulator?.spawnFootstepDust(spell.pos, 1.3);
        removeSpell = true;
      }

      // Arena cover collision
      if (!removeSpell && this.builtMap) {
        for (const obs of this.builtMap.obstacles) {
          if (obs.box.containsPoint(spell.pos)) {
            this.worldSimulator?.spawnFootstepDust(spell.pos, 1.2);
            removeSpell = true;
            break;
          }
        }
      }

      // Player hit detection
      if (!removeSpell && this.health > 0) {
        const playerCenter = this.playerPos.clone().add(new THREE.Vector3(0, -0.3, 0));
        if (spell.pos.distanceTo(playerCenter) < 1.35) {
          removeSpell = true;
          if (spell.element === 'fire') {
            const isFireImmune =
              this.operator.id === 'maxwell_shodron' && this.currentMagicElement === 'fire';
            if (isFireImmune) {
              this.playerBurnTimer = 0;
              this.callbacks.onPowerUpActive('PYRO FORM — FIRE RESISTED', 1.4);
              this.damagePlayer(4, spell.attackerName, 'Fire Magic (Resisted)', 'normal');
            } else {
              this.playerBurnTimer = 2.2;
              this.burnTickAccum = 0;
              this.playerBurnAttacker = spell.attackerName;
              this.screenShake = Math.max(this.screenShake, 0.45);
              this.callbacks.onPowerUpActive('BURNING — FIRE MAGIC', 2.2);
              this.damagePlayer(18, spell.attackerName, 'Fire Magic', 'skill');
            }
          } else {
            const isFrostImmune =
              this.operator.id === 'maxwell_shodron' && this.currentMagicElement === 'frost';
            if (isFrostImmune) {
              this.playerWaterSlowTimer = 0;
              this.callbacks.onPowerUpActive('FROST FORM — CHILL IMMUNE', 1.4);
              this.damagePlayer(4, spell.attackerName, 'Water Magic (Resisted)', 'normal');
            } else {
              this.playerWaterSlowTimer = 1.8;
              // Hydro surge knockback
              const push = spell.vel.clone().setY(0).normalize();
              this.playerVelocity.addScaledVector(push, 7.5);
              this.screenShake = Math.max(this.screenShake, 0.35);
              this.callbacks.onPowerUpActive('CHILLED — WATER MAGIC', 1.8);
              this.damagePlayer(15, spell.attackerName, 'Water Magic', 'skill');
            }
          }
        }
      }

      if (removeSpell) {
        this.disposeSpellObject(spell.mesh);
        this.witchSpells.splice(i, 1);
      }
    }
  }

  private disposeTracerObject(obj: THREE.Object3D) {
    this.scene.remove(obj);
    obj.traverse(child => {
      if (child instanceof THREE.Mesh || child instanceof THREE.Line) {
        child.geometry?.dispose();
        if (Array.isArray(child.material)) child.material.forEach(m => m.dispose());
        else child.material?.dispose();
      }
    });
  }

  private updateBulletTracers(delta: number) {
    const cinemaEnabled = this.settings.cinemaPunchVfx !== false;
    const cinemaStyle: CinemaPunchStyle = this.settings.cinemaPunchStyle ?? 'realistic_3d';
    const useMist = cinemaEnabled && (cinemaStyle === 'cinema_mist' || cinemaStyle === 'both');
    const useRealistic = cinemaEnabled && (cinemaStyle === 'realistic_3d' || cinemaStyle === 'both');

    for (let i = this.bulletTracers.length - 1; i >= 0; i--) {
      const tracer = this.bulletTracers[i];
      const speed = tracer.speed ?? 110;
      tracer.age = (tracer.age ?? 0) + delta;

      // Animate Mach shock-cones, hit-wave rings, helix coils & bullet rifling spin on 3D projectiles
      if (cinemaEnabled) {
        if (tracer.spinBullet && tracer.line.children[0]) {
          tracer.line.children[0].rotation.z += delta * 28;
        }
        tracer.line.traverse(child => {
          if (child.userData?.isWaveRing) {
            child.rotation.z += delta * 18;
            const pulse = 1 + Math.sin((tracer.age ?? 0) * 34 + (child.userData.ringIndex || 0)) * 0.16;
            child.scale.setScalar(pulse);
          } else if (child.userData?.isHitWave) {
            child.rotation.z -= delta * 12;
          }
        });

        tracer.mistAccum = (tracer.mistAccum ?? 0) + delta;
        if (tracer.mistAccum >= 0.028 && this.cinemaMistManager) {
          tracer.mistAccum = 0;
          if (useMist) {
            this.cinemaMistManager.spawnWakeMist(
              tracer.line.position,
              tracer.direction,
              tracer.mistColor || '#f8fafc',
              tracer.smokeColor || '#cbd5e1',
              tracer.cinemaScale ?? 1.0
            );
          }
          if (useRealistic && tracer.lightningTrail) {
            this.cinemaMistManager.spawnLightningTrailSegment(
              tracer.line.position,
              tracer.direction,
              tracer.lightningColor || tracer.waveColor || '#fde047',
              '#ffffff',
              Math.min(1.45, Math.max(0.75, (tracer.cinemaScale ?? 1.0) * 0.85)),
              Math.random() < 0.35
            );
          }
        }
      }

      const stepDist = speed * delta;
      tracer.progress += stepDist;

      let removeTracer = (tracer.age ?? 0) >= (tracer.maxAge ?? 1.4);

      if (!removeTracer && tracer.homingActive && !tracer.homingBroken) {
        if (tracer.isBotAttack) {
          // Bot attack tracks player UNLESS player slides/dashes or moves >= 2.0m from lock point
          const evadeRadius = tracer.evadeRadius ?? 2.0;
          const playerEvaded =
            this.slideTimer > 0 ||
            this.superDashTimer > 0 ||
            (tracer.targetLockPos ? this.playerPos.distanceTo(tracer.targetLockPos) >= evadeRadius : false);

          if (playerEvaded) {
            tracer.homingBroken = true;
          } else {
            const desiredPos = this.playerPos.clone().add(new THREE.Vector3(0, -0.2, 0));
            const toTarget = desiredPos.clone().sub(tracer.line.position);
            const distToTarget = toTarget.length();
            if (distToTarget > 0.05) {
              tracer.direction.lerp(toTarget.normalize(), 1 - Math.exp(-16 * delta)).normalize();
            }
            tracer.line.position.addScaledVector(tracer.direction, stepDist);
            tracer.line.lookAt(tracer.line.position.clone().add(tracer.direction));

            if (tracer.line.position.distanceTo(desiredPos) <= Math.max(1.05, stepDist * 0.65)) {
              if (this.health > 0) {
                this.damagePlayer(
                  tracer.pendingDamage ?? 16,
                  tracer.attackerName || 'Vanguard',
                  tracer.weaponName || 'Tracked Strike',
                  tracer.damageKind ?? 'normal'
                );
              }
              if (cinemaEnabled && this.cinemaMistManager) {
                this.cinemaMistManager.spawnImpactBurst(
                  desiredPos,
                  tracer.waveColor || '#fb7185',
                  tracer.mistColor || '#fecdd3',
                  0.95,
                  true,
                  {
                    useMist,
                    useShards: useRealistic,
                    useLightning: useRealistic && Boolean(tracer.lightningTrail),
                    secondaryColor: tracer.secondaryColor,
                  }
                );
              }
              removeTracer = true;
            }
          }
        } else if (tracer.targetBotId) {
          // Player attack tracks enemy bot UNLESS bot moves >= 2.0m away from initial lock
          const bot = this.bots.find(b => b.id === tracer.targetBotId && b.isAlive);
          if (!bot) {
            tracer.homingBroken = true;
          } else {
            const evadeRadius = tracer.evadeRadius ?? 2.0;
            if (tracer.targetLockPos && bot.pos.distanceTo(tracer.targetLockPos) >= evadeRadius) {
              tracer.homingBroken = true;
            } else {
              const targetY = tracer.isHeadshot ? 1.56 : 1.08;
              const desiredPos = bot.pos.clone().add(new THREE.Vector3(0, targetY, 0));
              const toTarget = desiredPos.clone().sub(tracer.line.position);
              const distToTarget = toTarget.length();
              if (distToTarget > 0.05) {
                tracer.direction.lerp(toTarget.normalize(), 1 - Math.exp(-20 * delta)).normalize();
              }
              tracer.line.position.addScaledVector(tracer.direction, stepDist);
              tracer.line.lookAt(tracer.line.position.clone().add(tracer.direction));

              if (tracer.line.position.distanceTo(desiredPos) <= Math.max(1.25, stepDist * 0.72)) {
                const dmg = tracer.pendingDamage ?? 55;
                const isHead = !!tracer.isHeadshot;
                if (tracer.applyFrost) {
                  bot.frozenTimer = Math.max(bot.frozenTimer, 1.4);
                } else if (tracer.applyVoidHeal && this.health < 100) {
                  this.health = Math.min(100, this.health + 8);
                  this.callbacks.onHealthChanged(this.health, this.armor);
                }

                this.shotsHit += 1;
                const applied = this.damageBot(bot, dmg, isHead, tracer.damageKind ?? 'normal');
                this.totalDamage += applied;
                soundEngine.playHitmarker(isHead);
                this.callbacks.onHitmarker(isHead, applied);

                if (cinemaEnabled && this.cinemaMistManager) {
                  this.cinemaMistManager.spawnImpactBurst(
                    desiredPos,
                    tracer.waveColor || '#ffffff',
                    tracer.mistColor || '#f8fafc',
                    Math.min(1.8, (tracer.cinemaScale ?? 1.0) * 1.1),
                    true,
                    {
                      useMist,
                      useShards: useRealistic,
                      useLightning: useRealistic && Boolean(tracer.lightningTrail),
                      secondaryColor: tracer.secondaryColor,
                    }
                  );
                }

                if (this.operator.id === 'saitama' && this.worldSimulator) {
                  const sTier = tracer.saitamaTier ?? 0;
                  this.worldSimulator.onHeavyPunchThrown(
                    desiredPos,
                    tracer.direction.clone().multiplyScalar(85 * (1 + sTier * 0.2)),
                    2.9 + sTier * 0.45
                  );
                }
                removeTracer = true;
              }
            }
          }
        }
      }

      // Linear flight for non-homing or evaded projectiles
      if (!removeTracer && (!tracer.homingActive || tracer.homingBroken)) {
        tracer.line.position.addScaledVector(tracer.direction, stepDist);
        tracer.line.lookAt(tracer.line.position.clone().add(tracer.direction));

        if (tracer.isBotAttack && tracer.homingBroken && this.health > 0) {
          const playerCenter = this.playerPos.clone().add(new THREE.Vector3(0, -0.25, 0));
          if (this.slideTimer <= 0 && tracer.line.position.distanceTo(playerCenter) < 0.72) {
            this.damagePlayer(
              tracer.pendingDamage ?? 16,
              tracer.attackerName || 'Vanguard',
              tracer.weaponName || 'Strike',
              tracer.damageKind ?? 'normal'
            );
            removeTracer = true;
          }
        }

        if (!removeTracer && tracer.progress >= tracer.distance) {
          if (cinemaEnabled && this.cinemaMistManager && tracer.progress < 72) {
            this.cinemaMistManager.spawnImpactBurst(
              tracer.line.position,
              tracer.waveColor || '#fef08a',
              tracer.mistColor || '#e2e8f0',
              0.65,
              false,
              {
                useMist,
                useShards: useRealistic,
                useLightning: useRealistic && Boolean(tracer.lightningTrail),
                secondaryColor: tracer.secondaryColor,
              }
            );
          }
          removeTracer = true;
        }
      }

      if (removeTracer) {
        this.disposeTracerObject(tracer.line);
        this.bulletTracers.splice(i, 1);
      }
    }
  }

  public triggerKamehameha() {
    if (!this.isMatchRunning) return;
    this.punchAnimTimer = 0.38;
    this.abilitiesUsed += 1;
    this.kiEnergy = Math.max(0, this.kiEnergy - 20);
    this.callbacks.onKiChanged?.(Math.round(this.kiEnergy));

    const forward = new THREE.Vector3();
    this.camera.getWorldDirection(forward);
    const horizontalAim = forward.clone().setY(Math.max(-0.25, Math.min(0.45, forward.y))).normalize();

    const startedCinematic = this.tryPlayHeroUltimateCinematic({
      title: 'KAMEHAMEHA',
      subtitle: 'Ka... Me... Ha... Me... HAAAAAAAA!!',
      accentColor: '#38bdf8',
      secondaryColor: '#e0f2fe',
      regenColor: '#34d399',
      voiceKey: 'kamehameha',
      useFist: false,
      style: 'kamehameha',
      duration: 3.85,
      aimDir: horizontalAim,
    });

    if (startedCinematic) {
      return;
    }

    // Fallback instant release if another cinematic is already playing
    soundEngine.playUltimatePhaseSfx(this.operator.id, 'release', 'kamehameha');
    soundEngine.playUltimatePhaseSfx(this.operator.id, 'explosion', 'kamehameha');
    soundEngine.playUltimateScreamVoice(this.operator.id, 'kamehameha');
    this.screenShake = Math.max(this.screenShake, 1.35);

    this.worldSimulator?.onHeavyPunchThrown(
      this.playerPos.clone().addScaledVector(forward, 4.5),
      forward.clone().multiplyScalar(115),
      4.4
    );
    this.triggerHeroOmniClip(this.findOmniClipTargetCenter(forward, 26), {
      strikeCount: 10,
      radius: 6.0,
      customWaveColor: '#38bdf8',
    });

    const dmg = this.quadDamageTimer > 0 ? 480 : 240;
    this.bots.filter(b => b.isAlive).forEach(bot => {
      const toBot = bot.pos.clone().sub(this.playerPos);
      if (toBot.length() < 36 && forward.angleTo(toBot) < 0.44) {
        const applied = this.damageBot(bot, dmg, true, 'ultimate');
        this.callbacks.onHitmarker(true, applied);
        this.totalDamage += applied;
        this.shotsHit += 1;
      }
    });
  }

  public triggerSpiritBomb() {
    if (!this.isMatchRunning) return;
    this.punchAnimTimer = 0.35;
    this.abilitiesUsed += 1;
    this.kiEnergy = Math.max(0, this.kiEnergy - 30);
    const startedCinematic = this.tryPlayHeroUltimateCinematic({
      title: 'SPIRIT BOMB',
      subtitle: 'Lend me your energy! Spirit Bomb!',
      accentColor: '#38bdf8',
      secondaryColor: '#fde047',
      voiceKey: 'spirit_bomb',
      useFist: false,
    });
    this.callbacks.onKiChanged?.(Math.round(this.kiEnergy));
    if (startedCinematic) return;

    soundEngine.playKamehameha();
    soundEngine.playUltimateExplosion(1.15, 'plasma');
    soundEngine.playCharacterUltimateVoice(this.operator.id, 'spirit_bomb');
    this.screenShake = Math.max(this.screenShake, 1.2);
    const forward = new THREE.Vector3();
    this.camera.getWorldDirection(forward);
    const impactCenter = this.playerPos.clone().addScaledVector(forward, 12);

    this.worldSimulator?.onHeavyPunchThrown(
      impactCenter,
      forward.clone().multiplyScalar(115),
      4.5
    );
    this.triggerHeroOmniClip(impactCenter, {
      strikeCount: 12,
      radius: 6.8,
      isSerious: true,
      customWaveColor: '#67e8f9',
    });

    const orbGeo = new THREE.SphereGeometry(1.5, 18, 18);
    const orbMat = new THREE.MeshBasicMaterial({
      color: '#67e8f9',
      transparent: true,
      opacity: 0.92,
    });
    const orb = new THREE.Mesh(orbGeo, orbMat);
    orb.position.copy(this.playerPos).add(new THREE.Vector3(0, 2.2, 0));
    this.scene.add(orb);

    const startTime = performance.now();
    const animateOrb = () => {
      const t = Math.min(1, (performance.now() - startTime) / 420);
      orb.position.lerpVectors(
        this.playerPos.clone().add(new THREE.Vector3(0, 2.2, 0)),
        impactCenter,
        t
      );
      orb.scale.setScalar(1 + t * 1.3);
      if (t < 1 && !this.isDisposed) {
        requestAnimationFrame(animateOrb);
      } else {
        this.scene.remove(orb);
        orbGeo.dispose();
        orbMat.dispose();
      }
    };
    requestAnimationFrame(animateOrb);

    const dmg = this.quadDamageTimer > 0 ? 640 : 320;
    this.bots.filter(b => b.isAlive).forEach(bot => {
      if (bot.pos.distanceTo(impactCenter) < 16) {
        const applied = this.damageBot(bot, dmg, true, 'ultimate');
        this.callbacks.onHitmarker(true, applied);
        this.totalDamage += applied;
        this.shotsHit += 1;
      }
    });
  }

  // --- Superman Flight, Sonic Boom, Super-Speed Dash, Super-Breath, Thermal Overload & Cape Cloth ---

  private spawnSeriousFartCloud(isMajorBlast: boolean = true) {
    const tier = this.getSaitamaTerraTier();
    const cloud = new THREE.Group();
    const forward = new THREE.Vector3();
    this.camera.getWorldDirection(forward);
    const backDir = forward.clone().negate().normalize();

    const coreColor = tier >= 4 ? '#bbf7d0' : tier >= 2 ? '#a3e635' : '#fef08a';
    const rimColor = tier >= 3 ? '#38bdf8' : '#84cc16';

    const puffCount = isMajorBlast ? 5 : 2;
    for (let i = 0; i < puffCount; i++) {
      const r = (isMajorBlast ? 0.42 : 0.24) + Math.random() * 0.22;
      const mesh = new THREE.Mesh(
        new THREE.SphereGeometry(r, 10, 10),
        new THREE.MeshBasicMaterial({
          color: i % 2 === 0 ? coreColor : rimColor,
          transparent: true,
          opacity: isMajorBlast ? 0.72 : 0.55,
          depthWrite: false,
        })
      );
      mesh.position.set(
        (Math.random() - 0.5) * 0.55,
        (Math.random() - 0.5) * 0.45,
        (Math.random() - 0.5) * 0.55
      );
      cloud.add(mesh);
    }

    if (isMajorBlast) {
      const shock = new THREE.Mesh(
        new THREE.RingGeometry(0.45, 0.95, 20),
        new THREE.MeshBasicMaterial({
          color: '#bef264',
          side: THREE.DoubleSide,
          transparent: true,
          opacity: 0.78,
          depthWrite: false,
        })
      );
      shock.lookAt(forward);
      cloud.add(shock);
    }

    cloud.position
      .copy(this.playerPos)
      .add(new THREE.Vector3(0, -0.7, 0))
      .addScaledVector(backDir, 0.75);
    this.scene.add(cloud);

    const vel = backDir.multiplyScalar(isMajorBlast ? 14 : 7.5);
    vel.y -= isMajorBlast ? 1.5 : 0.5;
    const maxLife = isMajorBlast ? 0.65 : 0.42;
    this.fartClouds.push({ mesh: cloud, vel, life: maxLife, maxLife });
  }

  private updateFartClouds(delta: number) {
    for (let i = this.fartClouds.length - 1; i >= 0; i--) {
      const c = this.fartClouds[i];
      c.life -= delta;
      c.mesh.position.addScaledVector(c.vel, delta);
      const t = 1 - Math.max(0, c.life) / c.maxLife;
      c.mesh.scale.setScalar(1 + t * 2.1);
      c.mesh.traverse(obj => {
        if (obj instanceof THREE.Mesh) {
          const mat = obj.material as THREE.MeshBasicMaterial;
          mat.opacity = Math.max(0, (1 - t) * 0.7);
        }
      });
      if (c.life <= 0) {
        this.disposeSpellObject(c.mesh);
        this.fartClouds.splice(i, 1);
      }
    }
  }

  public toggleFlight() {
    if (!this.isMatchRunning) return;
    const isSaitama = this.operator.id === 'saitama';
    const nextFlying = !this.isFlying;

    if (this.operator.id === 'silvester_jais' && nextFlying) {
      this.transformJaisIntoPower('skin_jais_omni_flight', '1. Omni-Flight Sovereign', '#38bdf8');
    }

    if (isSaitama && nextFlying) {
      this.callbacks.onPowerUpActive('SERIOUS FART SPACE PROPULSION!', 2.2);
      this.isFlying = true;
      this.callbacks.onFlightChanged?.(true);
      this.abilitiesUsed += 1;
      this.fartPropulsionTimer = 1.2;

      const forward = new THREE.Vector3();
      this.camera.getWorldDirection(forward);
      if (forward.lengthSq() < 1e-4) forward.set(0, 0, -1);
      forward.normalize();

      if (this.isGrounded) {
        this.playerPos.y += 1.5;
        this.isGrounded = false;
      }
      this.playerVelocity.y = 9.5;
      this.playerVelocity.addScaledVector(forward, 8.5);
      this.screenShake = Math.max(this.screenShake, 0.72);
      soundEngine.playSeriousFartPropulsion(true);
      this.spawnSeriousFartCloud(true);
      this.spawnSonicBoomRing();

      // Sonic propulsion blast pushes & damages nearby enemies behind Saitama
      const blastBack = forward.clone().negate();
      this.worldSimulator?.onHeavyPunchThrown(
        this.playerPos.clone().addScaledVector(blastBack, 1.5),
        blastBack.multiplyScalar(75),
        2.6
      );
      this.bots.filter(b => b.isAlive).forEach(bot => {
        const d = bot.pos.distanceTo(this.playerPos);
        if (d < 8.5) {
          const push = bot.pos.clone().sub(this.playerPos).setY(0).normalize();
          bot.pos.addScaledVector(push, 4.5);
          this.damageBot(bot, 140, false);
        }
      });
      return;
    }

    this.isFlying = nextFlying;
    this.callbacks.onFlightChanged?.(this.isFlying);
    soundEngine.playUIClick('tab');

    if (this.isFlying) {
      if (this.isGrounded) {
        this.playerPos.y += 1.1;
        this.playerVelocity.y = 5.5;
        this.isGrounded = false;
      }
      soundEngine.playSonicBoom();
      this.spawnSonicBoomRing();
    }
  }

  public triggerSuperSpeedDash() {
    if (!this.isMatchRunning || this.superDashTimer > 0.05) return;
    this.abilitiesUsed += 1;
    const forward = new THREE.Vector3();
    this.camera.getWorldDirection(forward);
    if (!this.isFlying) forward.y = 0;
    if (forward.lengthSq() < 0.001) forward.set(0, 0, -1);
    forward.normalize();

    this.superDashDir.copy(forward);
    this.superDashTimer = 0.28;
    soundEngine.playSonicBoom();
    this.spawnSonicBoomRing();
    this.triggerHeroOmniClip(this.findOmniClipTargetCenter(forward, 16), {
      strikeCount: 7,
      radius: 5.0,
      useFists: true,
    });
    this.screenShake = Math.max(this.screenShake, 0.5);
  }

  public triggerSuperBreath() {
    if (!this.isMatchRunning) return;
    this.abilitiesUsed += 1;
    this.punchAnimTimer = 0.28;
    this.kiEnergy = Math.max(0, this.kiEnergy - 15);
    this.callbacks.onKiChanged?.(Math.round(this.kiEnergy));
    soundEngine.playSuperBreath();
    this.screenShake = Math.max(this.screenShake, 0.35);

    const forward = new THREE.Vector3();
    this.camera.getWorldDirection(forward);
    const origin = this.playerPos.clone().addScaledVector(forward, 1.2);
    this.triggerHeroOmniClip(this.findOmniClipTargetCenter(forward, 18), {
      strikeCount: 8,
      radius: 5.2,
      customWaveColor: '#a5f3fc',
      customFistColor: '#38bdf8',
    });

    // Swirling translucent icy Arctic Breath cone
    const coneGeo = new THREE.ConeGeometry(3.4, 15, 20, 1, true);
    const coneMat = new THREE.MeshBasicMaterial({
      color: '#a5f3fc',
      transparent: true,
      opacity: 0.42,
      side: THREE.DoubleSide,
      depthWrite: false,
    });
    const cone = new THREE.Mesh(coneGeo, coneMat);
    cone.position.copy(origin).addScaledVector(forward, 7.5);
    cone.quaternion.setFromUnitVectors(new THREE.Vector3(0, -1, 0), forward);
    this.scene.add(cone);

    const start = performance.now();
    const fadeCone = () => {
      const p = Math.min(1, (performance.now() - start) / 550);
      cone.scale.set(1 + p * 0.45, 1, 1 + p * 0.45);
      coneMat.opacity = 0.45 * (1 - p);
      if (p < 1 && !this.isDisposed) {
        requestAnimationFrame(fadeCone);
      } else {
        this.scene.remove(cone);
        coneGeo.dispose();
        coneMat.dispose();
      }
    };
    requestAnimationFrame(fadeCone);

    // Extinguish incoming enemy projectiles & Witch Fire/Water spells inside the breath cone
    for (let i = this.bulletTracers.length - 1; i >= 0; i--) {
      const tPos = this.bulletTracers[i].line.position;
      const toTracer = tPos.clone().sub(this.playerPos);
      if (toTracer.length() < 16 && forward.angleTo(toTracer) < 0.6) {
        this.scene.remove(this.bulletTracers[i].line);
        this.bulletTracers.splice(i, 1);
      }
    }
    for (let i = this.witchSpells.length - 1; i >= 0; i--) {
      const toSpell = this.witchSpells[i].pos.clone().sub(this.playerPos);
      if (toSpell.length() < 18 && forward.angleTo(toSpell) < 0.68) {
        this.disposeSpellObject(this.witchSpells[i].mesh);
        this.witchSpells.splice(i, 1);
      }
    }

    // Freeze & knock back hostiles in cone
    const dmg = this.quadDamageTimer > 0 ? 360 : 110;
    this.bots.filter(b => b.isAlive).forEach(bot => {
      const toBot = bot.pos.clone().sub(this.playerPos);
      const dist = toBot.length();
      if (dist < 16 && forward.angleTo(toBot) < 0.56) {
        bot.frozenTimer = 3.5;
        bot.pos.addScaledVector(forward, 4.2);
        this.damageBot(bot, dmg, false);
        this.callbacks.onHitmarker(false, dmg);
        this.totalDamage += dmg;
        this.shotsHit += 1;
      }
    });
  }

  public triggerThermalOverload() {
    if (!this.isMatchRunning) return;
    if (this.isThermalOverload) {
      this.stopThermalOverload();
      return;
    }
    if (this.kiEnergy < 45) return;

    if (this.tryTriggerDuelClashOnUlt('#ef4444')) {
      this.abilitiesUsed += 1;
      this.kiEnergy = Math.max(0, this.kiEnergy - 45);
      this.callbacks.onKiChanged?.(Math.round(this.kiEnergy));
      return;
    }

    const startedCinematic = this.tryPlayHeroUltimateCinematic({
      title: 'ORBITAL HEAT VISION & SOLAR FLARE',
      subtitle: 'Skybound laser sweep into solar detonation!',
      accentColor: '#fef08a',
      secondaryColor: '#ef4444',
      useFist: false,
    });

    this.abilitiesUsed += 1;
    this.kiEnergy = Math.max(0, this.kiEnergy - 45);
    this.callbacks.onKiChanged?.(Math.round(this.kiEnergy));

    this.thermalDuelDamageCap = 15;
    this.isThermalOverload = true;
    this.thermalOverloadTimer = startedCinematic ? 7.8 : 4.5;
    this.thermalTickAccum = 0;
    this.thermalScorchAccum = 0;

    // Elevate slightly to lock mid-air hover
    if (this.isGrounded) {
      this.playerPos.y += 1.4;
      this.isGrounded = false;
    }
    this.playerVelocity.set(0, 0, 0);

    // Ignite Superman's eye glow materials
    const eyeMat = this.playerMesh?.userData?.eyeGlowMat as THREE.MeshStandardMaterial | undefined;
    if (eyeMat) {
      eyeMat.color.set('#fffbeb');
      eyeMat.emissive.set('#ef4444');
      eyeMat.emissiveIntensity = 5.5;
      eyeMat.opacity = 1.0;
    }

    this.createThermalBeamRig();
    soundEngine.playThermalOverload(true);
    if (!startedCinematic) {
      soundEngine.playCharacterUltimateVoice(this.operator.id, 'super');
    }
    const forward = new THREE.Vector3();
    this.camera.getWorldDirection(forward);
    this.triggerHeroOmniClip(this.findOmniClipTargetCenter(forward, 22), {
      strikeCount: 12,
      radius: 6.5,
      isSerious: true,
      customWaveColor: '#ef4444',
      customFistColor: '#fbbf24',
    });
    this.callbacks.onThermalOverloadChanged?.(true);
    this.callbacks.onPowerUpActive('THERMAL OVERLOAD (SWEEP TO BURN)', 4.5);
  }

  private createThermalBeamRig() {
    this.disposeThermalBeamRig();
    const group = new THREE.Group();

    const sheathMat = new THREE.MeshBasicMaterial({
      color: '#ef4444',
      transparent: true,
      opacity: 0.72,
      blending: THREE.AdditiveBlending,
      depthWrite: false,
    });
    const coreMat = new THREE.MeshBasicMaterial({
      color: '#fffbeb',
      transparent: true,
      opacity: 0.98,
      blending: THREE.AdditiveBlending,
      depthWrite: false,
    });

    const sheathGeo = new THREE.CylinderGeometry(0.065, 0.14, 1, 10);
    sheathGeo.translate(0, 0.5, 0);
    sheathGeo.rotateX(Math.PI / 2);

    const coreGeo = new THREE.CylinderGeometry(0.024, 0.045, 1, 8);
    coreGeo.translate(0, 0.5, 0);
    coreGeo.rotateX(Math.PI / 2);

    this.thermalLeftSheath = new THREE.Mesh(sheathGeo, sheathMat);
    this.thermalRightSheath = new THREE.Mesh(sheathGeo, sheathMat);
    this.thermalLeftCore = new THREE.Mesh(coreGeo, coreMat);
    this.thermalRightCore = new THREE.Mesh(coreGeo, coreMat);

    this.thermalImpactLight = new THREE.PointLight('#fb7185', 6, 16);

    group.add(
      this.thermalLeftSheath,
      this.thermalRightSheath,
      this.thermalLeftCore,
      this.thermalRightCore,
      this.thermalImpactLight
    );
    this.scene.add(group);
    this.thermalBeamsGroup = group;
  }

  private disposeThermalBeamRig() {
    if (!this.thermalBeamsGroup) return;
    this.scene.remove(this.thermalBeamsGroup);
    this.thermalBeamsGroup.traverse(obj => {
      if (obj instanceof THREE.Mesh) {
        obj.geometry.dispose();
        if (Array.isArray(obj.material)) obj.material.forEach(m => m.dispose());
        else obj.material.dispose();
      }
    });
    this.thermalBeamsGroup = null;
    this.thermalLeftSheath = null;
    this.thermalRightSheath = null;
    this.thermalLeftCore = null;
    this.thermalRightCore = null;
    this.thermalImpactLight = null;
  }

  private stopThermalOverload() {
    this.isThermalOverload = false;
    this.thermalOverloadTimer = 0;
    soundEngine.playThermalOverload(false);
    this.disposeThermalBeamRig();

    const eyeMat = this.playerMesh?.userData?.eyeGlowMat as THREE.MeshStandardMaterial | undefined;
    if (eyeMat) {
      eyeMat.emissiveIntensity = 0;
      eyeMat.opacity = 0;
    }
    this.callbacks.onThermalOverloadChanged?.(false);
  }

  private updateThermalOverload(delta: number) {
    this.thermalOverloadTimer -= delta;
    if (this.thermalOverloadTimer <= 0) {
      this.stopThermalOverload();
      return;
    }

    this.screenShake = Math.max(this.screenShake, 0.22);

    // Raycast from camera aim for sweeping 180-degree target point
    const raycaster = new THREE.Raycaster();
    raycaster.setFromCamera(new THREE.Vector2(0, 0), this.camera);
    if (this.isThirdPerson) {
      const camToPlayer = this.camera.position.distanceTo(this.playerPos);
      raycaster.ray.origin.addScaledVector(raycaster.ray.direction, Math.max(0.5, camToPlayer * 0.82));
    }

    let hitDist = 60;
    if (this.builtMap) {
      const obsHit = new THREE.Vector3();
      for (const obs of this.builtMap.obstacles) {
        if (raycaster.ray.intersectBox(obs.box, obsHit)) {
          const d = raycaster.ray.origin.distanceTo(obsHit);
          if (d < hitDist) hitDist = d;
        }
      }
    }
    const impactPoint = raycaster.ray.origin.clone().addScaledVector(raycaster.ray.direction, hitDist);
    const groundAtHit = this.worldSimulator
      ? this.worldSimulator.getGroundHeightAt(impactPoint.x, impactPoint.z)
      : 0;
    if (impactPoint.y < groundAtHit) {
      impactPoint.y = groundAtHit;
    }

    // Read Superman's eye world coordinates directly from his 3D head sockets
    const leftEyeObj = this.playerMesh?.userData?.leftEyeGlow as THREE.Object3D | undefined;
    const rightEyeObj = this.playerMesh?.userData?.rightEyeGlow as THREE.Object3D | undefined;
    const leftOrigin = new THREE.Vector3();
    const rightOrigin = new THREE.Vector3();

    if (this.isThirdPerson && leftEyeObj && rightEyeObj) {
      leftEyeObj.getWorldPosition(leftOrigin);
      rightEyeObj.getWorldPosition(rightOrigin);
    } else {
      const rightVec = new THREE.Vector3(Math.cos(this.playerYaw), 0, -Math.sin(this.playerYaw));
      leftOrigin.copy(this.playerPos).addScaledVector(rightVec, -0.07).add(new THREE.Vector3(0, -0.03, 0));
      rightOrigin.copy(this.playerPos).addScaledVector(rightVec, 0.07).add(new THREE.Vector3(0, -0.03, 0));
    }

    if (this.thermalLeftSheath && this.thermalRightSheath && this.thermalLeftCore && this.thermalRightCore) {
      const pulse = 1 + Math.sin(this.clock.getElapsedTime() * 48) * 0.14;
      const leftLen = Math.max(0.5, leftOrigin.distanceTo(impactPoint));
      const rightLen = Math.max(0.5, rightOrigin.distanceTo(impactPoint));

      this.thermalLeftSheath.position.copy(leftOrigin);
      this.thermalLeftSheath.lookAt(impactPoint);
      this.thermalLeftSheath.scale.set(pulse, pulse, leftLen);

      this.thermalLeftCore.position.copy(leftOrigin);
      this.thermalLeftCore.lookAt(impactPoint);
      this.thermalLeftCore.scale.set(pulse, pulse, leftLen);

      this.thermalRightSheath.position.copy(rightOrigin);
      this.thermalRightSheath.lookAt(impactPoint);
      this.thermalRightSheath.scale.set(pulse, pulse, rightLen);

      this.thermalRightCore.position.copy(rightOrigin);
      this.thermalRightCore.lookAt(impactPoint);
      this.thermalRightCore.scale.set(pulse, pulse, rightLen);

      if (this.thermalImpactLight) {
        this.thermalImpactLight.position.copy(impactPoint).add(new THREE.Vector3(0, 0.5, 0));
      }
    }

    // Continuous armor stripping, melt damage & scorched-earth craters along sweep
    this.thermalTickAccum += delta;
    this.thermalScorchAccum += delta;

    if (this.thermalScorchAccum >= 0.34) {
      this.thermalScorchAccum = 0;
      this.worldSimulator?.onHeavyPunchThrown(
        impactPoint,
        raycaster.ray.direction.clone().multiplyScalar(68),
        2.2
      );
    }

    if (this.thermalTickAccum >= 0.14) {
      this.thermalTickAccum = 0;
      const dmg = this.quadDamageTimer > 0 ? 190 : 58;
      this.bots.filter(b => b.isAlive).forEach(bot => {
        const botBox = new THREE.Box3().setFromObject(bot.mesh).expandByScalar(0.8);
        const beamHit = new THREE.Vector3();
        const nearImpact = bot.pos.distanceTo(impactPoint) < 3.5;
        if (nearImpact || raycaster.ray.intersectBox(botBox, beamHit)) {
          if (this.gameMode === 'duel_1v1') {
            if (this.thermalDuelDamageCap <= 0) return;
            bot.pos.addScaledVector(raycaster.ray.direction, 0.45);
            const tickDmg = Math.min(3, this.thermalDuelDamageCap);
            const applied = this.damageBot(bot, tickDmg, false, 'normal');
            this.thermalDuelDamageCap = Math.max(0, this.thermalDuelDamageCap - applied);
            this.callbacks.onHitmarker(false, applied);
            this.totalDamage += applied;
            this.shotsHit += 1;
            soundEngine.playHitmarker(false);
          } else {
            bot.armor = 0; // Strip armor cleanly
            bot.pos.addScaledVector(raycaster.ray.direction, 0.45);
            const applied = this.damageBot(bot, dmg, true, 'skill');
            this.callbacks.onHitmarker(true, applied);
            this.totalDamage += applied;
            this.shotsHit += 1;
            soundEngine.playHitmarker(true);
          }
        }
      });
    }
  }

  private spawnSonicBoomRing() {
    const forward = new THREE.Vector3();
    this.camera.getWorldDirection(forward);
    const ringGeo = new THREE.RingGeometry(0.45, 0.72, 24);
    const ringMat = new THREE.MeshBasicMaterial({
      color: '#e0f2fe',
      transparent: true,
      opacity: 0.88,
      side: THREE.DoubleSide,
      depthWrite: false,
    });
    const ring = new THREE.Mesh(ringGeo, ringMat);
    ring.position.copy(this.playerPos).addScaledVector(forward, 0.5);
    ring.lookAt(this.playerPos.clone().addScaledVector(forward, 5));
    this.scene.add(ring);

    const start = performance.now();
    const anim = () => {
      const p = Math.min(1, (performance.now() - start) / 280);
      ring.scale.setScalar(1 + p * 5.2);
      ringMat.opacity = 0.88 * (1 - p);
      if (p < 1 && !this.isDisposed) {
        requestAnimationFrame(anim);
      } else {
        this.scene.remove(ring);
        ringGeo.dispose();
        ringMat.dispose();
      }
    };
    requestAnimationFrame(anim);
  }

  private spawnDashTrailOrb(customColor?: string) {
    const geo = new THREE.SphereGeometry(0.28, 8, 8);
    const mat = new THREE.MeshBasicMaterial({
      color: customColor ?? (Math.random() > 0.35 ? '#38bdf8' : '#ffffff'),
      transparent: true,
      opacity: 0.75,
      blending: THREE.AdditiveBlending,
      depthWrite: false,
    });
    const orb = new THREE.Mesh(geo, mat);
    orb.position.copy(this.playerPos).add(
      new THREE.Vector3((Math.random() - 0.5) * 0.4, -0.45 + (Math.random() - 0.5) * 0.4, (Math.random() - 0.5) * 0.4)
    );
    this.scene.add(orb);
    this.dashTrails.push({ mesh: orb, life: 0.32 });
  }

  private updateDashTrails(delta: number) {
    for (let i = this.dashTrails.length - 1; i >= 0; i--) {
      const t = this.dashTrails[i];
      t.life -= delta;
      const mat = t.mesh.material as THREE.MeshBasicMaterial;
      mat.opacity = Math.max(0, t.life / 0.32) * 0.75;
      t.mesh.scale.setScalar(0.6 + (1 - t.life / 0.32) * 1.1);
      if (t.life <= 0) {
        this.scene.remove(t.mesh);
        t.mesh.geometry.dispose();
        mat.dispose();
        this.dashTrails.splice(i, 1);
      }
    }
  }

  private updateCapeClothPhysics(delta: number) {
    if (!this.playerMesh) return;
    const cape = this.playerMesh.userData?.capeMesh as THREE.Mesh | undefined;
    const basePos = this.playerMesh.userData?.capeBasePos as Float32Array | undefined;
    if (!cape || !basePos) return;

    const isSaitamaV2 = Boolean(this.playerMesh.userData?.isSaitamaV2);
    const posAttr = cape.geometry.attributes.position as THREE.BufferAttribute;
    const time = this.clock.getElapsedTime();
    const speed = this.playerVelocity.length();
    const flightBoost = this.isFlying ? 1.85 : 1.0;
    const waveFreq = 3.8 + Math.min(10.0, speed * 0.55);
    const waveAmp = (0.025 + Math.min(0.18, speed * 0.012)) * flightBoost;
    const billowBack = Math.min(0.42, speed * 0.025) * flightBoost;

    for (let i = 0; i < posAttr.count; i++) {
      const bx = basePos[i * 3];
      const by = basePos[i * 3 + 1];
      const bz = basePos[i * 3 + 2];

      if (isSaitamaV2) {
        // Rightward wind sweep (-X in back view) + subtle flutter, locked behind analytic torso/shoulder clearance shell
        const hang = THREE.MathUtils.clamp((0.59 - by) / 1.18, 0, 1);
        const flutter = Math.sin(time * waveFreq + by * 3.2 - bx * 2.5) * (waveAmp * 0.9) * hang;
        const edgeRipple = Math.cos(time * (waveFreq * 0.65) + bx * 3.8) * (waveAmp * 0.32) * hang;
        const rightGust = -0.055 * (0.55 + 0.45 * Math.sin(time * 2.3 + by * 1.9)) * Math.pow(hang, 1.1);
        const nx = bx + rightGust - billowBack * 0.22 * hang + edgeRipple * 0.25;
        const ny = by + Math.max(0, -edgeRipple * 0.2) * hang;
        const nz = enforceSaitamaCapeClearance(nx, ny, bz - billowBack * 0.85 * hang + flutter);
        posAttr.setXYZ(i, nx, ny, nz);
      } else {
        // Top collar stays fastened; hem billows while preserving sculptural deep pleats
        const pinWeight = THREE.MathUtils.clamp((0.55 - by) / 1.12, 0, 1);
        const flutter = Math.sin(time * waveFreq + by * 3.4 + bx * 2.8) * waveAmp * pinWeight;
        const edgeRipple = Math.cos(time * (waveFreq * 0.68) + bx * 4.2) * (waveAmp * 0.3) * pinWeight;

        posAttr.setXYZ(
          i,
          bx + edgeRipple * 0.22 - billowBack * 0.14 * pinWeight,
          by,
          bz - billowBack * pinWeight + flutter
        );
      }
    }
    posAttr.needsUpdate = true;
    cape.geometry.computeVertexNormals();
  }

  private spawnSigilRing(origin: THREE.Vector3, colorHex: string, maxScale: number, durationMs: number) {
    const ringGeo = new THREE.TorusGeometry(0.65, 0.07, 8, 28);
    const ringMat = new THREE.MeshBasicMaterial({
      color: colorHex,
      transparent: true,
      opacity: 0.9,
      blending: THREE.AdditiveBlending,
      depthWrite: false,
    });
    const ring = new THREE.Mesh(ringGeo, ringMat);
    ring.rotation.x = Math.PI / 2;
    ring.position.copy(origin);
    this.scene.add(ring);

    const start = performance.now();
    const anim = () => {
      const p = Math.min(1, (performance.now() - start) / durationMs);
      ring.scale.setScalar(1 + p * maxScale);
      ring.rotation.z += 0.14;
      ringMat.opacity = 0.9 * (1 - p);
      if (p < 1 && !this.isDisposed) {
        requestAnimationFrame(anim);
      } else {
        this.scene.remove(ring);
        ringGeo.dispose();
        ringMat.dispose();
      }
    };
    requestAnimationFrame(anim);
  }

  public triggerArcaneBlink() {
    if (!this.isMatchRunning) return;
    this.abilitiesUsed += 1;
    soundEngine.playArcaneBlink();

    const elProfile = MAXWELL_ELEMENT_PROFILES[this.currentMagicElement];
    const originPos = this.playerPos.clone().add(new THREE.Vector3(0, -1.1, 0));
    this.spawnSigilRing(originPos, elProfile.tracerHex, 3.6, 340);

    const forward = new THREE.Vector3();
    this.camera.getWorldDirection(forward);
    if (forward.lengthSq() > 0.001) forward.normalize();

    const blinkDist = this.currentMagicElement === 'lightning' ? 19 : 13;
    this.movePlayerBySweptStep(forward, blinkDist);

    this.screenShake = Math.max(this.screenShake, 0.25);
    this.spawnSigilRing(this.playerPos.clone().add(new THREE.Vector3(0, -1.1, 0)), elProfile.runeHex, 3.8, 360);
    this.callbacks.onPowerUpActive(
      this.currentMagicElement === 'lightning' ? 'LIGHTNING STEP SURGE' : 'ELEMENTAL PHASE BLINK',
      1.4
    );
  }

  public triggerChronoStasis() {
    const manaCost = this.currentMagicElement === 'arcane' ? Math.round(25 * 0.7) : 25;
    if (!this.isMatchRunning || this.kiEnergy < manaCost) return;
    this.kiEnergy = Math.max(0, this.kiEnergy - manaCost);
    this.abilitiesUsed += 1;
    this.callbacks.onKiChanged?.(Math.round(this.kiEnergy));
    soundEngine.playChronoStasis();
    this.screenShake = Math.max(this.screenShake, 0.55);

    const elProfile = MAXWELL_ELEMENT_PROFILES[this.currentMagicElement];
    const surgeRadius = this.currentMagicElement === 'lightning' ? 22 : 18;

    const forward = new THREE.Vector3();
    this.camera.getWorldDirection(forward);
    this.worldSimulator?.onHeavyPunchThrown(
      this.playerPos.clone().addScaledVector(forward, 3.0),
      forward.clone().multiplyScalar(82),
      3.0
    );
    this.triggerHeroOmniClip(this.findOmniClipTargetCenter(forward, 20), {
      strikeCount: 8,
      radius: 5.6,
      customWaveColor: elProfile.tracerHex,
    });

    // Vaporize incoming enemy spells & tracers within 20m
    for (let i = this.witchSpells.length - 1; i >= 0; i--) {
      if (this.witchSpells[i].pos.distanceTo(this.playerPos) <= 20) {
        this.disposeSpellObject(this.witchSpells[i].mesh);
        this.witchSpells.splice(i, 1);
      }
    }
    for (let i = this.bulletTracers.length - 1; i >= 0; i--) {
      const tr = this.bulletTracers[i];
      if (tr.line.position.distanceTo(this.playerPos) <= 20) {
        this.scene.remove(tr.line);
        this.bulletTracers.splice(i, 1);
      }
    }

    // Elemental Surge effect on nearby hostiles
    const baseDmg =
      this.currentMagicElement === 'fire' || this.currentMagicElement === 'void' ? 165 : 125;
    const dmg = this.quadDamageTimer > 0 ? baseDmg * 2 : baseDmg;
    const freezeTime = this.currentMagicElement === 'frost' ? 6.0 : 4.5;
    this.bots.filter(b => b.isAlive).forEach(bot => {
      if (bot.pos.distanceTo(this.playerPos) <= surgeRadius) {
        bot.frozenTimer = Math.max(bot.frozenTimer, freezeTime);
        this.damageBot(bot, dmg, false);
        this.callbacks.onHitmarker(false, dmg);
        this.totalDamage += dmg;
        this.shotsHit += 1;
      }
    });

    // Translucent elemental surge pulse
    const sphereGeo = new THREE.SphereGeometry(1.0, 24, 18);
    const sphereMat = new THREE.MeshBasicMaterial({
      color: elProfile.tracerHex,
      transparent: true,
      opacity: 0.42,
      wireframe: true,
      blending: THREE.AdditiveBlending,
      depthWrite: false,
    });
    const stasisSphere = new THREE.Mesh(sphereGeo, sphereMat);
    stasisSphere.position.copy(this.playerPos);
    this.scene.add(stasisSphere);

    const start = performance.now();
    const anim = () => {
      const p = Math.min(1, (performance.now() - start) / 480);
      stasisSphere.scale.setScalar(1 + p * 15);
      stasisSphere.rotation.y += 0.08;
      sphereMat.opacity = 0.42 * (1 - p);
      if (p < 1 && !this.isDisposed) {
        requestAnimationFrame(anim);
      } else {
        this.scene.remove(stasisSphere);
        sphereGeo.dispose();
        sphereMat.dispose();
      }
    };
    requestAnimationFrame(anim);

    const surgeTitle =
      this.currentMagicElement === 'fire'
        ? 'INFERNO SURGE WAVE'
        : this.currentMagicElement === 'lightning'
        ? 'THUNDER SURGE FIELD'
        : this.currentMagicElement === 'frost'
        ? 'GLACIAL FREEZE SURGE'
        : this.currentMagicElement === 'void'
        ? 'VOID COLLAPSE FIELD'
        : 'CHRONOS STASIS FIELD';
    this.callbacks.onPowerUpActive(surgeTitle, 3.0);
  }

  public triggerAetherBarrier() {
    const manaCost = this.currentMagicElement === 'arcane' ? Math.round(20 * 0.7) : 20;
    if (!this.isMatchRunning || this.kiEnergy < manaCost) return;
    this.kiEnergy = Math.max(0, this.kiEnergy - manaCost);
    this.abilitiesUsed += 1;
    this.callbacks.onKiChanged?.(Math.round(this.kiEnergy));
    soundEngine.playAetherBarrier();

    const shieldGain = this.currentMagicElement === 'frost' ? 60 : 45;
    if (this.gameMode !== 'duel_1v1') {
      this.armor = Math.min(100, this.armor + shieldGain);
    }
    this.health = Math.min(100, this.health + 15);
    this.playerBurnTimer = 0;
    this.playerWaterSlowTimer = 0;
    this.callbacks.onHealthChanged(this.health, this.armor);
    this.callbacks.onPowerUpActive(
      this.gameMode === 'duel_1v1' ? 'ELEMENTAL WARD (+15 HP)' : `ELEMENTAL WARD (+${shieldGain} SHIELD)`,
      3.0
    );

    const elProfile = MAXWELL_ELEMENT_PROFILES[this.currentMagicElement];
    const domeGeo = new THREE.IcosahedronGeometry(1.55, 1);
    const domeMat = new THREE.MeshBasicMaterial({
      color: elProfile.tracerHex,
      transparent: true,
      opacity: 0.38,
      wireframe: true,
      blending: THREE.AdditiveBlending,
      depthWrite: false,
    });
    const dome = new THREE.Mesh(domeGeo, domeMat);
    dome.position.copy(this.playerPos).add(new THREE.Vector3(0, -0.4, 0));
    this.scene.add(dome);

    const start = performance.now();
    const anim = () => {
      const p = Math.min(1, (performance.now() - start) / 650);
      dome.position.copy(this.playerPos).add(new THREE.Vector3(0, -0.4, 0));
      dome.rotation.y += 0.06;
      domeMat.opacity = 0.38 * (1 - p);
      if (p < 1 && !this.isDisposed) {
        requestAnimationFrame(anim);
      } else {
        this.scene.remove(dome);
        domeGeo.dispose();
        domeMat.dispose();
      }
    };
    requestAnimationFrame(anim);
  }

  public triggerArcaneNova() {
    const manaCost = this.currentMagicElement === 'arcane' ? Math.round(55 * 0.7) : 55;
    if (!this.isMatchRunning || this.kiEnergy < manaCost) return;
    this.kiEnergy = Math.max(0, this.kiEnergy - manaCost);
    this.abilitiesUsed += 1;
    const startedCinematic = this.tryPlayHeroUltimateCinematic({
      title: 'THE AETHER — ARCANE NOVA',
      subtitle: 'Reality bends to the Astral Veil!',
      accentColor: '#a855f7',
      secondaryColor: '#fde047',
      useFist: false,
    });
    this.callbacks.onKiChanged?.(Math.round(this.kiEnergy));
    if (startedCinematic) {
      this.callbacks.onPowerUpActive('ARCANE NOVA: FIVE ELEMENTS!', 3.2);
      return;
    }
    soundEngine.playArcaneNova();
    soundEngine.playUltimateExplosion(1.1, 'void');
    soundEngine.playCharacterUltimateVoice(this.operator.id, 'super');
    this.screenShake = Math.max(this.screenShake, 1.35);

    const elProfile = MAXWELL_ELEMENT_PROFILES[this.currentMagicElement];
    const forward = new THREE.Vector3();
    this.camera.getWorldDirection(forward);
    this.worldSimulator?.onHeavyPunchThrown(
      this.playerPos.clone().addScaledVector(forward, 3.5),
      forward.clone().multiplyScalar(125),
      4.8
    );
    this.triggerHeroOmniClip(this.findOmniClipTargetCenter(forward, 24), {
      strikeCount: 12,
      radius: 6.8,
      isSerious: true,
      customWaveColor: elProfile.tracerHex,
    });

    const novaMult =
      this.currentMagicElement === 'fire' || this.currentMagicElement === 'void' ? 1.25 : 1.0;
    const baseDmg = Math.round(420 * novaMult);
    const dmg = this.quadDamageTimer > 0 ? baseDmg * 2 : baseDmg;
    this.bots.filter(b => b.isAlive).forEach(bot => {
      const toBot = bot.pos.clone().sub(this.playerPos);
      const dist = toBot.length();
      if (dist <= 24) {
        if (dist > 0.01) {
          bot.pos.addScaledVector(toBot.normalize(), 4.5);
        }
        if (this.currentMagicElement === 'frost') {
          bot.frozenTimer = Math.max(bot.frozenTimer, 4.5);
        }
        const applied = this.damageBot(bot, dmg, true, 'ultimate');
        this.callbacks.onHitmarker(true, applied);
        this.totalDamage += applied;
        this.shotsHit += 1;
      }
    });

    const ringOrigin = this.playerPos.clone().add(new THREE.Vector3(0, -0.85, 0));
    this.spawnSigilRing(ringOrigin, elProfile.tracerHex, 18, 620);
    this.spawnSigilRing(ringOrigin.clone().add(new THREE.Vector3(0, 0.25, 0)), elProfile.runeHex, 14, 520);
    this.callbacks.onPowerUpActive(`ELEMENTAL CATACLYSM (${this.currentMagicElement.toUpperCase()})`, 3.5);
  }

  // =========================================================================
  // KING (OPM) ABILITIES — Engine Roar, Saitama Assist & Hellfire Cannon
  // =========================================================================

  public triggerKingEngine() {
    if (!this.isMatchRunning || this.kiEnergy < 20) return;
    this.kiEnergy = Math.max(0, this.kiEnergy - 20);
    this.abilitiesUsed += 1;
    this.callbacks.onKiChanged?.(Math.round(this.kiEnergy));
    soundEngine.playKingEngine(true);
    this.screenShake = Math.max(this.screenShake, 0.75);

    const origin = this.playerPos.clone().add(new THREE.Vector3(0, -0.9, 0));
    this.spawnSigilRing(origin, '#fbbf24', 14, 520);
    this.spawnSigilRing(origin.clone().add(new THREE.Vector3(0, 0.35, 0)), '#ef4444', 10, 440);
    const forward = new THREE.Vector3();
    this.camera.getWorldDirection(forward);
    this.triggerHeroOmniClip(this.findOmniClipTargetCenter(forward, 18), {
      strikeCount: 8,
      radius: 5.5,
      useFists: true,
    });

    for (let i = this.witchSpells.length - 1; i >= 0; i--) {
      if (this.witchSpells[i].pos.distanceTo(this.playerPos) <= 18) {
        this.disposeSpellObject(this.witchSpells[i].mesh);
        this.witchSpells.splice(i, 1);
      }
    }

    const dmg = this.quadDamageTimer > 0 ? 190 : 95;
    this.bots.filter(b => b.isAlive).forEach(bot => {
      if (bot.pos.distanceTo(this.playerPos) <= 18) {
        bot.frozenTimer = Math.max(bot.frozenTimer, 4.0);
        this.damageBot(bot, dmg, false);
        this.callbacks.onHitmarker(false, dmg);
        this.totalDamage += dmg;
        this.shotsHit += 1;
      }
    });
    this.callbacks.onPowerUpActive('KING ENGINE — HOSTILES TERRIFIED!', 3.2);
  }

  public triggerKingSaitamaAssist() {
    if (!this.isMatchRunning || this.kiEnergy < 30) return;
    this.kiEnergy = Math.max(0, this.kiEnergy - 30);
    this.abilitiesUsed += 1;
    this.punchAnimTimer = 0.25;
    this.callbacks.onKiChanged?.(Math.round(this.kiEnergy));
    soundEngine.playSeriousPunch();
    this.screenShake = Math.max(this.screenShake, 1.1);

    const forward = new THREE.Vector3();
    this.camera.getWorldDirection(forward);
    const impactCenter = this.playerPos.clone().addScaledVector(forward, 11);

    this.worldSimulator?.onHeavyPunchThrown(impactCenter, forward.clone().multiplyScalar(110), 4.2);
    this.spawnSigilRing(impactCenter.clone().setY(impactCenter.y - 0.6), '#fde047', 12, 460);
    this.triggerHeroOmniClip(this.findOmniClipTargetCenter(forward, 24), {
      strikeCount: 10,
      radius: 5.8,
      isSerious: true,
      useFists: true,
      customFistColor: '#dc2626',
    });

    const dmg = this.quadDamageTimer > 0 ? 520 : 260;
    this.bots.filter(b => b.isAlive).forEach(bot => {
      const toBot = bot.pos.clone().sub(this.playerPos);
      if (toBot.length() < 24 && forward.angleTo(toBot) < 0.6) {
        this.damageBot(bot, dmg, true);
        this.callbacks.onHitmarker(true, dmg);
        this.totalDamage += dmg;
        this.shotsHit += 1;
      }
    });
    this.callbacks.onPowerUpActive('SAITAMA ASSIST: SERIOUS STRIKE!', 2.4);
  }

  public triggerKingHellfire() {
    if (!this.isMatchRunning || this.kiEnergy < 50) return;
    this.kiEnergy = Math.max(0, this.kiEnergy - 50);
    this.abilitiesUsed += 1;
    this.punchAnimTimer = 0.35;
    const startedCinematic = this.tryPlayHeroUltimateCinematic({
      title: 'HELLFIRE WAVE-MOTION CANNON',
      subtitle: 'King Engine at maximum roar!',
      accentColor: '#f97316',
      secondaryColor: '#fde047',
      useFist: false,
    });
    this.callbacks.onKiChanged?.(Math.round(this.kiEnergy));
    if (startedCinematic) {
      this.callbacks.onPowerUpActive('HELLFIRE WAVE-MOTION CANNON!', 3.2);
      return;
    }
    soundEngine.playKingEngine(true);
    soundEngine.playKamehameha();
    soundEngine.playCharacterUltimateVoice(this.operator.id, 'super');
    this.screenShake = Math.max(this.screenShake, 1.35);

    const forward = new THREE.Vector3();
    this.camera.getWorldDirection(forward);
    this.worldSimulator?.onHeavyPunchThrown(
      this.playerPos.clone().addScaledVector(forward, 4.5),
      forward.clone().multiplyScalar(130),
      4.8
    );
    this.triggerHeroOmniClip(this.findOmniClipTargetCenter(forward, 28), {
      strikeCount: 12,
      radius: 6.8,
      isSerious: true,
      customWaveColor: '#ef4444',
    });

    const beamGeo = new THREE.CylinderGeometry(0.95, 1.2, 34, 16);
    const beamMat = new THREE.MeshBasicMaterial({
      color: '#ef4444',
      transparent: true,
      opacity: 0.92,
    });
    const beam = new THREE.Mesh(beamGeo, beamMat);
    beam.position.copy(this.playerPos).addScaledVector(forward, 17);
    beam.quaternion.setFromUnitVectors(new THREE.Vector3(0, 1, 0), forward);
    this.scene.add(beam);
    setTimeout(() => {
      this.scene.remove(beam);
      beamGeo.dispose();
      beamMat.dispose();
    }, 620);

    this.spawnSigilRing(this.playerPos.clone().add(new THREE.Vector3(0, -0.8, 0)), '#fbbf24', 15, 550);

    const dmg = this.quadDamageTimer > 0 ? 920 : 460;
    this.bots.filter(b => b.isAlive).forEach(bot => {
      const toBot = bot.pos.clone().sub(this.playerPos);
      if (toBot.length() < 34 && forward.angleTo(toBot) < 0.5) {
        const applied = this.damageBot(bot, dmg, true, 'ultimate');
        this.callbacks.onHitmarker(true, applied);
        this.totalDamage += applied;
        this.shotsHit += 1;
      }
    });
    this.callbacks.onPowerUpActive('HELLFIRE WAVE-MOTION CANNON!', 3.2);
  }

  // =========================================================================
  // THE FLASH ABILITIES — Phase Warp, Speed Vortex & Infinite Mass Detonation
  // =========================================================================

  public triggerFlashPhase() {
    if (!this.isMatchRunning) return;
    this.abilitiesUsed += 1;
    soundEngine.playFlashSpeed();

    const forward = new THREE.Vector3();
    this.camera.getWorldDirection(forward);
    forward.y *= 0.25;
    if (forward.lengthSq() < 0.001) forward.set(0, 0, -1);
    forward.normalize();

    this.superDashDir.copy(forward);
    this.superDashTimer = 0.34;
    this.speedBoostTimer = Math.max(this.speedBoostTimer, 3.5);
    this.spawnSigilRing(this.playerPos.clone().add(new THREE.Vector3(0, -0.9, 0)), '#facc15', 6.5, 380);
    this.callbacks.onPowerUpActive('SPEED FORCE PHASE SURGE', 3.5);
  }

  public triggerFlashVortex() {
    if (!this.isMatchRunning || this.kiEnergy < 25) return;
    this.kiEnergy = Math.max(0, this.kiEnergy - 25);
    this.abilitiesUsed += 1;
    this.callbacks.onKiChanged?.(Math.round(this.kiEnergy));
    soundEngine.playFlashSpeed();
    this.screenShake = Math.max(this.screenShake, 0.65);

    for (let i = this.witchSpells.length - 1; i >= 0; i--) {
      if (this.witchSpells[i].pos.distanceTo(this.playerPos) <= 18) {
        this.disposeSpellObject(this.witchSpells[i].mesh);
        this.witchSpells.splice(i, 1);
      }
    }

    const origin = this.playerPos.clone().add(new THREE.Vector3(0, -0.8, 0));
    this.spawnSigilRing(origin, '#facc15', 14, 480);
    this.spawnSigilRing(origin.clone().add(new THREE.Vector3(0, 0.9, 0)), '#ef4444', 11, 440);
    const forward = new THREE.Vector3();
    this.camera.getWorldDirection(forward);
    this.triggerHeroOmniClip(this.findOmniClipTargetCenter(forward, 18), {
      strikeCount: 9,
      radius: 5.4,
      useFists: true,
    });

    const dmg = this.quadDamageTimer > 0 ? 400 : 200;
    this.bots.filter(b => b.isAlive).forEach(bot => {
      const toBot = bot.pos.clone().sub(this.playerPos);
      const dist = toBot.length();
      if (dist <= 16) {
        if (dist > 0.01) bot.pos.addScaledVector(toBot.normalize(), 4.2);
        bot.frozenTimer = Math.max(bot.frozenTimer, 2.5);
        this.damageBot(bot, dmg, false);
        this.callbacks.onHitmarker(false, dmg);
        this.totalDamage += dmg;
        this.shotsHit += 1;
      }
    });
    this.callbacks.onPowerUpActive('SPEED VORTEX CYCLONE!', 2.6);
  }

  public triggerFlashUltimate() {
    if (!this.isMatchRunning || this.kiEnergy < 50) return;
    this.kiEnergy = Math.max(0, this.kiEnergy - 50);
    this.abilitiesUsed += 1;
    this.punchAnimTimer = 0.35;
    const startedCinematic = this.tryPlayHeroUltimateCinematic({
      title: 'SPEED FORCE TORNADO',
      subtitle: 'Mach vortex lifting foes into the sky!',
      accentColor: '#facc15',
      secondaryColor: '#38bdf8',
      useFist: false,
    });
    this.callbacks.onKiChanged?.(Math.round(this.kiEnergy));
    if (startedCinematic) {
      this.callbacks.onPowerUpActive('SPEED FORCE TORNADO!', 3.2);
      return;
    }
    soundEngine.playFlashSpeed();
    soundEngine.playShazamThunder();
    soundEngine.playCharacterUltimateVoice(this.operator.id, 'super');
    this.screenShake = Math.max(this.screenShake, 1.3);

    const forward = new THREE.Vector3();
    this.camera.getWorldDirection(forward);
    this.worldSimulator?.onHeavyPunchThrown(
      this.playerPos.clone().addScaledVector(forward, 3.5),
      forward.clone().multiplyScalar(130),
      4.6
    );
    this.spawnSigilRing(this.playerPos.clone().add(new THREE.Vector3(0, -0.8, 0)), '#fde047', 18, 560);
    this.triggerHeroOmniClip(this.findOmniClipTargetCenter(forward, 24), {
      strikeCount: 13,
      radius: 6.5,
      isSerious: true,
      useFists: true,
    });

    const dmg = this.quadDamageTimer > 0 ? 880 : 440;
    this.bots.filter(b => b.isAlive).forEach(bot => {
      if (bot.pos.distanceTo(this.playerPos) <= 22) {
        const applied = this.damageBot(bot, dmg, true, 'ultimate');
        this.callbacks.onHitmarker(true, applied);
        this.totalDamage += applied;
        this.shotsHit += 1;
      }
    });
    this.callbacks.onPowerUpActive('INFINITE MASS NOVA!', 3.2);
  }

  // =========================================================================
  // GREEN LANTERN ABILITIES — Emerald Ward, Meteor Construct & Oan Willpower Beam
  // =========================================================================

  public triggerLanternShield() {
    if (!this.isMatchRunning || this.kiEnergy < 20) return;
    this.kiEnergy = Math.max(0, this.kiEnergy - 20);
    this.abilitiesUsed += 1;
    this.callbacks.onKiChanged?.(Math.round(this.kiEnergy));
    soundEngine.playLanternConstruct();

    if (this.gameMode !== 'duel_1v1') {
      this.armor = Math.min(100, this.armor + 55);
    }
    this.health = Math.min(100, this.health + 20);
    this.playerBurnTimer = 0;
    this.playerWaterSlowTimer = 0;
    this.callbacks.onHealthChanged(this.health, this.armor);

    const domeGeo = new THREE.IcosahedronGeometry(1.6, 1);
    const domeMat = new THREE.MeshBasicMaterial({
      color: '#4ade80',
      transparent: true,
      opacity: 0.45,
      wireframe: true,
      blending: THREE.AdditiveBlending,
      depthWrite: false,
    });
    const dome = new THREE.Mesh(domeGeo, domeMat);
    dome.position.copy(this.playerPos).add(new THREE.Vector3(0, -0.35, 0));
    this.scene.add(dome);
    const start = performance.now();
    const anim = () => {
      const p = Math.min(1, (performance.now() - start) / 650);
      dome.position.copy(this.playerPos).add(new THREE.Vector3(0, -0.35, 0));
      dome.rotation.y += 0.08;
      domeMat.opacity = 0.45 * (1 - p);
      if (p < 1 && !this.isDisposed) requestAnimationFrame(anim);
      else {
        this.scene.remove(dome);
        domeGeo.dispose();
        domeMat.dispose();
      }
    };
    requestAnimationFrame(anim);
    this.callbacks.onPowerUpActive('EMERALD RING WARD (+55 ARMOR)', 2.8);
  }

  public triggerLanternConstruct() {
    if (!this.isMatchRunning || this.kiEnergy < 25) return;
    this.kiEnergy = Math.max(0, this.kiEnergy - 25);
    this.abilitiesUsed += 1;
    this.punchAnimTimer = 0.3;
    this.callbacks.onKiChanged?.(Math.round(this.kiEnergy));
    soundEngine.playLanternConstruct();
    this.screenShake = Math.max(this.screenShake, 0.9);

    const forward = new THREE.Vector3();
    this.camera.getWorldDirection(forward);
    const impactCenter = this.playerPos.clone().addScaledVector(forward, 9);
    const groundY = this.worldSimulator ? this.worldSimulator.getGroundHeightAt(impactCenter.x, impactCenter.z) : 0;
    impactCenter.y = Math.max(groundY + 0.5, impactCenter.y);

    this.worldSimulator?.onHeavyPunchThrown(impactCenter, forward.clone().multiplyScalar(105), 4.0);
    this.triggerHeroOmniClip(this.findOmniClipTargetCenter(forward, 20), {
      strikeCount: 9,
      radius: 5.5,
      useFists: true,
    });

    const meteorGeo = new THREE.DodecahedronGeometry(1.4, 0);
    const meteorMat = new THREE.MeshBasicMaterial({
      color: '#22c55e',
      transparent: true,
      opacity: 0.88,
      wireframe: false,
    });
    const meteor = new THREE.Mesh(meteorGeo, meteorMat);
    meteor.position.copy(impactCenter).add(new THREE.Vector3(0, 7, 0));
    this.scene.add(meteor);

    const start = performance.now();
    const anim = () => {
      const p = Math.min(1, (performance.now() - start) / 360);
      meteor.position.y = THREE.MathUtils.lerp(impactCenter.y + 7, impactCenter.y, p);
      meteor.rotation.y += 0.14;
      meteorMat.opacity = 0.9 * (1 - p * 0.4);
      if (p < 1 && !this.isDisposed) requestAnimationFrame(anim);
      else {
        this.scene.remove(meteor);
        meteorGeo.dispose();
        meteorMat.dispose();
      }
    };
    requestAnimationFrame(anim);
    this.spawnSigilRing(impactCenter.clone().setY(groundY + 0.15), '#4ade80', 12, 480);

    const dmg = this.quadDamageTimer > 0 ? 480 : 240;
    this.bots.filter(b => b.isAlive).forEach(bot => {
      if (bot.pos.distanceTo(impactCenter) <= 13) {
        this.damageBot(bot, dmg, true);
        this.callbacks.onHitmarker(true, dmg);
        this.totalDamage += dmg;
        this.shotsHit += 1;
      }
    });
    this.callbacks.onPowerUpActive('EMERALD METEOR CONSTRUCT!', 2.4);
  }

  public triggerLanternBeam() {
    if (!this.isMatchRunning || this.kiEnergy < 50) return;
    this.kiEnergy = Math.max(0, this.kiEnergy - 50);
    this.abilitiesUsed += 1;
    this.punchAnimTimer = 0.35;
    const startedCinematic = this.tryPlayHeroUltimateCinematic({
      title: 'EMERALD DEEP-SPACE PRISON',
      subtitle: 'Power-ring cages & central battery implosion!',
      accentColor: '#22c55e',
      secondaryColor: '#86efac',
      useFist: false,
    });
    this.callbacks.onKiChanged?.(Math.round(this.kiEnergy));
    if (startedCinematic) {
      this.callbacks.onPowerUpActive('EMERALD PRISON!', 3.2);
      return;
    }
    soundEngine.playLanternConstruct();
    soundEngine.playKamehameha();
    soundEngine.playCharacterUltimateVoice(this.operator.id, 'super');
    this.screenShake = Math.max(this.screenShake, 1.15);

    const forward = new THREE.Vector3();
    this.camera.getWorldDirection(forward);
    this.worldSimulator?.onHeavyPunchThrown(
      this.playerPos.clone().addScaledVector(forward, 4.0),
      forward.clone().multiplyScalar(118),
      4.4
    );
    this.triggerHeroOmniClip(this.findOmniClipTargetCenter(forward, 26), {
      strikeCount: 12,
      radius: 6.4,
      isSerious: true,
      customWaveColor: '#4ade80',
    });

    const beamGeo = new THREE.CylinderGeometry(0.6, 0.8, 32, 16);
    const beamMat = new THREE.MeshBasicMaterial({
      color: '#4ade80',
      transparent: true,
      opacity: 0.94,
    });
    const beam = new THREE.Mesh(beamGeo, beamMat);
    beam.position.copy(this.playerPos).addScaledVector(forward, 16);
    beam.quaternion.setFromUnitVectors(new THREE.Vector3(0, 1, 0), forward);
    this.scene.add(beam);
    setTimeout(() => {
      this.scene.remove(beam);
      beamGeo.dispose();
      beamMat.dispose();
    }, 580);

    const dmg = this.quadDamageTimer > 0 ? 880 : 440;
    this.bots.filter(b => b.isAlive).forEach(bot => {
      const toBot = bot.pos.clone().sub(this.playerPos);
      if (toBot.length() < 34 && forward.angleTo(toBot) < 0.45) {
        const applied = this.damageBot(bot, dmg, true, 'ultimate');
        this.callbacks.onHitmarker(true, applied);
        this.totalDamage += applied;
        this.shotsHit += 1;
      }
    });
    this.callbacks.onPowerUpActive('OAN WILLPOWER BEAM!', 3.0);
  }

  // =========================================================================
  // SHAZAM ABILITIES — Bolt of Zeus & SHAZAM! Sky Thunder
  // =========================================================================

  private spawnSkyLightningPillar(center: THREE.Vector3, colorHex: string, radius = 0.75, durationMs = 460) {
    const pillarGeo = new THREE.CylinderGeometry(radius, radius * 1.35, 36, 12);
    const pillarMat = new THREE.MeshBasicMaterial({
      color: colorHex,
      transparent: true,
      opacity: 0.94,
      blending: THREE.AdditiveBlending,
      depthWrite: false,
    });
    const pillar = new THREE.Mesh(pillarGeo, pillarMat);
    pillar.position.set(center.x, center.y + 18, center.z);
    this.scene.add(pillar);

    const start = performance.now();
    const anim = () => {
      const p = Math.min(1, (performance.now() - start) / durationMs);
      pillar.scale.set(1 - p * 0.4, 1, 1 - p * 0.4);
      pillarMat.opacity = 0.94 * (1 - p);
      if (p < 1 && !this.isDisposed) requestAnimationFrame(anim);
      else {
        this.scene.remove(pillar);
        pillarGeo.dispose();
        pillarMat.dispose();
      }
    };
    requestAnimationFrame(anim);
  }

  public triggerShazamBolt() {
    if (!this.isMatchRunning || this.kiEnergy < 25) return;
    this.kiEnergy = Math.max(0, this.kiEnergy - 25);
    this.abilitiesUsed += 1;
    this.punchAnimTimer = 0.28;
    this.callbacks.onKiChanged?.(Math.round(this.kiEnergy));
    soundEngine.playShazamThunder();
    this.screenShake = Math.max(this.screenShake, 0.95);

    const forward = new THREE.Vector3();
    this.camera.getWorldDirection(forward);
    const strikeCenter = this.playerPos.clone().addScaledVector(forward, 9);
    const groundY = this.worldSimulator ? this.worldSimulator.getGroundHeightAt(strikeCenter.x, strikeCenter.z) : 0;
    strikeCenter.y = groundY;

    this.worldSimulator?.onHeavyPunchThrown(strikeCenter, forward.clone().multiplyScalar(100), 3.8);
    this.triggerHeroOmniClip(this.findOmniClipTargetCenter(forward, 20), {
      strikeCount: 8,
      radius: 5.2,
      customWaveColor: '#fde047',
    });
    this.spawnSkyLightningPillar(strikeCenter, '#fde047', 0.85, 480);
    this.spawnSigilRing(strikeCenter.clone().add(new THREE.Vector3(0, 0.2, 0)), '#fef08a', 11, 460);

    const dmg = this.quadDamageTimer > 0 ? 640 : 320;
    this.bots.filter(b => b.isAlive).forEach(bot => {
      if (bot.pos.distanceTo(strikeCenter) <= 13) {
        this.damageBot(bot, dmg, true);
        this.callbacks.onHitmarker(true, dmg);
        this.totalDamage += dmg;
        this.shotsHit += 1;
      }
    });
    this.callbacks.onPowerUpActive('BOLT OF ZEUS!', 2.4);
  }

  public triggerShazamUltimate() {
    if (!this.isMatchRunning || this.kiEnergy < 50) return;
    this.kiEnergy = Math.max(0, this.kiEnergy - 50);
    this.abilitiesUsed += 1;
    this.punchAnimTimer = 0.35;
    const startedCinematic = this.tryPlayHeroUltimateCinematic({
      title: 'THE POWER OF SHAZAM',
      subtitle: 'The living lightning strikes!',
      accentColor: '#facc15',
      secondaryColor: '#38bdf8',
      useFist: false,
    });
    this.callbacks.onKiChanged?.(Math.round(this.kiEnergy));
    if (startedCinematic) {
      this.callbacks.onPowerUpActive('SHAZAM!!', 3.2);
      return;
    }
    soundEngine.playShazamThunder();
    soundEngine.playCharacterUltimateVoice(this.operator.id, 'super');
    this.screenShake = Math.max(this.screenShake, 1.45);

    if (this.gameMode !== 'duel_1v1') {
      this.armor = Math.min(100, this.armor + 25);
    }
    this.callbacks.onHealthChanged(this.health, this.armor);

    const forward = new THREE.Vector3();
    this.camera.getWorldDirection(forward);
    this.worldSimulator?.onHeavyPunchThrown(
      this.playerPos.clone().addScaledVector(forward, 3.0),
      forward.clone().multiplyScalar(130),
      4.9
    );
    this.triggerHeroOmniClip(this.findOmniClipTargetCenter(forward, 24), {
      strikeCount: 12,
      radius: 6.4,
      isSerious: true,
      useFists: true,
    });

    const groundY = this.worldSimulator ? this.worldSimulator.getGroundHeightAt(this.playerPos.x, this.playerPos.z) : 0;
    const baseStrike = new THREE.Vector3(this.playerPos.x, groundY, this.playerPos.z);
    this.spawnSkyLightningPillar(baseStrike, '#fef08a', 1.25, 560);
    for (let i = 0; i < 4; i++) {
      const ang = (i / 4) * Math.PI * 2;
      this.spawnSkyLightningPillar(
        new THREE.Vector3(baseStrike.x + Math.cos(ang) * 6.5, groundY, baseStrike.z + Math.sin(ang) * 6.5),
        '#facc15',
        0.65,
        520
      );
    }
    this.spawnSigilRing(baseStrike.clone().add(new THREE.Vector3(0, 0.25, 0)), '#ef4444', 16, 560);

    const dmg = this.quadDamageTimer > 0 ? 900 : 450;
    this.bots.filter(b => b.isAlive).forEach(bot => {
      if (bot.pos.distanceTo(this.playerPos) <= 22) {
        const applied = this.damageBot(bot, dmg, true, 'ultimate');
        this.callbacks.onHitmarker(true, applied);
        this.totalDamage += applied;
        this.shotsHit += 1;
      }
    });
    this.callbacks.onPowerUpActive('SHAZAM! THUNDERFALL!', 3.2);
  }

  // =========================================================================
  // THOR ODINSON ABILITIES — Mjolnir Throw, Thunder Slam & Bifrost Pillar
  // =========================================================================

  public triggerThorHammerThrow() {
    if (!this.isMatchRunning) return;
    this.abilitiesUsed += 1;
    this.punchAnimTimer = 0.28;
    soundEngine.playThorMjolnir();
    this.screenShake = Math.max(this.screenShake, 0.7);

    const forward = new THREE.Vector3();
    this.camera.getWorldDirection(forward);
    const origin = this.playerPos.clone().addScaledVector(forward, 1.4);
    const target = this.playerPos.clone().addScaledVector(forward, 22);

    this.worldSimulator?.onHeavyPunchThrown(
      this.playerPos.clone().addScaledVector(forward, 4.0),
      forward.clone().multiplyScalar(92),
      3.5
    );
    this.triggerHeroOmniClip(this.findOmniClipTargetCenter(forward, 22), {
      strikeCount: 8,
      radius: 5.0,
      useFists: true,
    });

    const hammerGeo = new THREE.BoxGeometry(0.55, 0.36, 0.8);
    const hammerMat = new THREE.MeshBasicMaterial({ color: '#7dd3fc' });
    const proj = new THREE.Mesh(hammerGeo, hammerMat);
    proj.position.copy(origin);
    this.scene.add(proj);
    const start = performance.now();
    const anim = () => {
      const p = Math.min(1, (performance.now() - start) / 360);
      const pingPong = p < 0.5 ? p * 2 : (1 - p) * 2;
      proj.position.lerpVectors(origin, target, pingPong);
      proj.rotation.y += 0.45;
      proj.rotation.x += 0.35;
      if (p < 1 && !this.isDisposed) requestAnimationFrame(anim);
      else {
        this.scene.remove(proj);
        hammerGeo.dispose();
        hammerMat.dispose();
      }
    };
    requestAnimationFrame(anim);

    const dmg = this.quadDamageTimer > 0 ? 520 : 260;
    this.bots.filter(b => b.isAlive).forEach(bot => {
      const toBot = bot.pos.clone().sub(this.playerPos);
      if (toBot.length() <= 24 && forward.angleTo(toBot) < 0.48) {
        bot.pos.addScaledVector(forward, 3.8);
        this.damageBot(bot, dmg, true);
        this.callbacks.onHitmarker(true, dmg);
        this.totalDamage += dmg;
        this.shotsHit += 1;
      }
    });
    this.callbacks.onPowerUpActive('MJOLNIR THUNDER TOSS!', 2.0);
  }

  public triggerThorThunderSlam() {
    if (!this.isMatchRunning || this.kiEnergy < 25) return;
    this.kiEnergy = Math.max(0, this.kiEnergy - 25);
    this.abilitiesUsed += 1;
    this.punchAnimTimer = 0.3;
    this.callbacks.onKiChanged?.(Math.round(this.kiEnergy));
    soundEngine.playThorMjolnir();
    soundEngine.playShazamThunder();
    this.screenShake = Math.max(this.screenShake, 1.0);

    const groundY = this.worldSimulator ? this.worldSimulator.getGroundHeightAt(this.playerPos.x, this.playerPos.z) : 0;
    const slamPos = new THREE.Vector3(this.playerPos.x, groundY + 0.15, this.playerPos.z);
    this.worldSimulator?.onHeavyPunchThrown(slamPos, new THREE.Vector3(0, -110, 0), 4.2);
    this.triggerHeroOmniClip(this.playerPos.clone(), {
      strikeCount: 9,
      radius: 6.0,
      useFists: true,
    });
    this.spawnSigilRing(slamPos, '#38bdf8', 15, 520);
    this.spawnSigilRing(slamPos.clone().add(new THREE.Vector3(0, 0.3, 0)), '#e0f2fe', 11, 440);

    const dmg = this.quadDamageTimer > 0 ? 440 : 220;
    this.bots.filter(b => b.isAlive).forEach(bot => {
      if (bot.pos.distanceTo(this.playerPos) <= 18) {
        bot.frozenTimer = Math.max(bot.frozenTimer, 3.5);
        this.damageBot(bot, dmg, false);
        this.callbacks.onHitmarker(false, dmg);
        this.totalDamage += dmg;
        this.shotsHit += 1;
      }
    });
    this.callbacks.onPowerUpActive('ASGARDIAN THUNDER SLAM!', 2.8);
  }

  public triggerThorBifrost() {
    if (!this.isMatchRunning || this.kiEnergy < 50) return;
    this.kiEnergy = Math.max(0, this.kiEnergy - 50);
    this.abilitiesUsed += 1;
    this.punchAnimTimer = 0.35;
    const startedCinematic = this.tryPlayHeroUltimateCinematic({
      title: 'BIFROST ODINFORCE STORM',
      subtitle: 'Feel the wrath of Asgard!',
      accentColor: '#38bdf8',
      secondaryColor: '#fef08a',
      useFist: false,
    });
    this.callbacks.onKiChanged?.(Math.round(this.kiEnergy));
    if (startedCinematic) {
      this.callbacks.onPowerUpActive('BIFROST ODINFORCE STORM!', 3.4);
      return;
    }
    soundEngine.playShazamThunder();
    soundEngine.playThorMjolnir();
    soundEngine.playUltimateExplosion(1.2, 'thunder');
    soundEngine.playCharacterUltimateVoice(this.operator.id, 'super');
    this.screenShake = Math.max(this.screenShake, 1.55);

    if (this.gameMode !== 'duel_1v1') {
      this.armor = Math.min(100, this.armor + 25);
    }
    this.health = Math.min(100, this.health + 25);
    this.callbacks.onHealthChanged(this.health, this.armor);

    const forward = new THREE.Vector3();
    this.camera.getWorldDirection(forward);
    const groundY = this.worldSimulator ? this.worldSimulator.getGroundHeightAt(this.playerPos.x, this.playerPos.z) : 0;
    const center = new THREE.Vector3(this.playerPos.x, groundY, this.playerPos.z);

    this.worldSimulator?.onHeavyPunchThrown(center, forward.clone().multiplyScalar(135), 5.0);
    this.triggerHeroOmniClip(this.findOmniClipTargetCenter(forward, 24), {
      strikeCount: 12,
      radius: 7.0,
      isSerious: true,
      useFists: true,
    });
    this.spawnSkyLightningPillar(center, '#38bdf8', 2.4, 620);
    this.spawnSkyLightningPillar(center, '#fef08a', 1.0, 560);
    this.spawnSigilRing(center.clone().add(new THREE.Vector3(0, 0.2, 0)), '#38bdf8', 20, 620);

    const dmg = this.quadDamageTimer > 0 ? 960 : 480;
    this.bots.filter(b => b.isAlive).forEach(bot => {
      if (bot.pos.distanceTo(this.playerPos) <= 24) {
        const applied = this.damageBot(bot, dmg, true, 'ultimate');
        this.callbacks.onHitmarker(true, applied);
        this.totalDamage += applied;
        this.shotsHit += 1;
      }
    });
    this.callbacks.onPowerUpActive('BIFROST ODINFORCE STORM!', 3.4);
  }

  // =========================================================================
  // SILVESTER A.JAIS — 15 OMEGA SOVEREIGN POWERS (+ OMNI-FLIGHT = 15 POWERS)
  // =========================================================================

  // Power #2: Chronos Time-Freeze
  public triggerSilvesterTimeFreeze() {
    if (!this.isMatchRunning || this.kiEnergy < 15) return;
    this.transformJaisIntoPower('skin_jais_time_freeze', '2. Chronos Time-Freeze', '#a855f7');
    this.kiEnergy = Math.max(0, this.kiEnergy - 15);
    this.abilitiesUsed += 1;
    this.callbacks.onKiChanged?.(Math.round(this.kiEnergy));
    soundEngine.playSilvesterOmega('time');
    this.screenShake = Math.max(this.screenShake, 0.75);

    this.witchSpells.forEach(s => this.disposeSpellObject(s.mesh));
    this.witchSpells = [];

    const groundY = this.worldSimulator ? this.worldSimulator.getGroundHeightAt(this.playerPos.x, this.playerPos.z) : 0;
    this.spawnSigilRing(new THREE.Vector3(this.playerPos.x, groundY + 0.25, this.playerPos.z), '#38bdf8', 24, 580);
    this.spawnSigilRing(new THREE.Vector3(this.playerPos.x, groundY + 1.2, this.playerPos.z), '#fbbf24', 18, 520);

    const dmg = this.quadDamageTimer > 0 ? 280 : 140;
    this.bots.filter(b => b.isAlive).forEach(bot => {
      if (bot.pos.distanceTo(this.playerPos) <= 26) {
        bot.frozenTimer = Math.max(bot.frozenTimer, 5.5);
        this.damageBot(bot, dmg, false);
        this.callbacks.onHitmarker(false, dmg);
        this.totalDamage += dmg;
        this.shotsHit += 1;
      }
    });
    this.callbacks.onPowerUpActive('2. CHRONOS TIME-FREEZE (5.5s)!', 2.8);
  }

  // Power #3: Black Hole Singularity
  public triggerSilvesterSingularity() {
    if (!this.isMatchRunning || this.kiEnergy < 20) return;
    this.transformJaisIntoPower('skin_jais_singularity', '3. Black Hole Singularity', '#d946ef');
    this.kiEnergy = Math.max(0, this.kiEnergy - 20);
    this.abilitiesUsed += 1;
    this.callbacks.onKiChanged?.(Math.round(this.kiEnergy));
    soundEngine.playSilvesterOmega('singularity');
    this.screenShake = Math.max(this.screenShake, 1.15);

    const forward = new THREE.Vector3();
    this.camera.getWorldDirection(forward);
    const center = this.playerPos.clone().addScaledVector(forward, 11);
    const groundY = this.worldSimulator ? this.worldSimulator.getGroundHeightAt(center.x, center.z) : 0;
    center.y = groundY + 2.0;

    const coreGeo = new THREE.SphereGeometry(1.6, 18, 16);
    const coreMat = new THREE.MeshBasicMaterial({ color: '#09090b' });
    const core = new THREE.Mesh(coreGeo, coreMat);
    core.position.copy(center);
    this.scene.add(core);

    const ringGeo = new THREE.TorusGeometry(2.6, 0.22, 10, 28);
    const ringMat = new THREE.MeshBasicMaterial({ color: '#c084fc', transparent: true, opacity: 0.92 });
    const ring = new THREE.Mesh(ringGeo, ringMat);
    ring.position.copy(center);
    ring.rotation.x = Math.PI / 2.6;
    this.scene.add(ring);

    const start = performance.now();
    const anim = () => {
      const p = Math.min(1, (performance.now() - start) / 760);
      const scale = p < 0.7 ? 1 + p * 0.9 : Math.max(0.05, (1 - p) * 5.2);
      core.scale.setScalar(scale);
      ring.scale.setScalar(scale * 1.15);
      ring.rotation.z += 0.25;
      ringMat.opacity = 0.92 * (1 - p * 0.65);
      if (p < 1 && !this.isDisposed) requestAnimationFrame(anim);
      else {
        this.scene.remove(core);
        this.scene.remove(ring);
        coreGeo.dispose();
        coreMat.dispose();
        ringGeo.dispose();
        ringMat.dispose();
      }
    };
    requestAnimationFrame(anim);

    this.worldSimulator?.onHeavyPunchThrown(center, new THREE.Vector3(0, -125, 0), 4.6);

    const dmg = this.quadDamageTimer > 0 ? 760 : 380;
    this.bots.filter(b => b.isAlive).forEach(bot => {
      if (bot.pos.distanceTo(center) <= 20) {
        const pull = center.clone().sub(bot.pos).setY(0).multiplyScalar(0.65);
        bot.pos.add(pull);
        bot.frozenTimer = Math.max(bot.frozenTimer, 2.5);
        this.damageBot(bot, dmg, true);
        this.callbacks.onHitmarker(true, dmg);
        this.totalDamage += dmg;
        this.shotsHit += 1;
      }
    });
    this.callbacks.onPowerUpActive('3. BLACK HOLE SINGULARITY!', 2.6);
  }

  // Power #4: Celestial Meteor Rain
  public triggerSilvesterMeteorRain() {
    if (!this.isMatchRunning || this.kiEnergy < 20) return;
    this.transformJaisIntoPower('skin_jais_meteor_rain', '4. Celestial Meteor Rain', '#f97316');
    this.kiEnergy = Math.max(0, this.kiEnergy - 20);
    this.abilitiesUsed += 1;
    this.callbacks.onKiChanged?.(Math.round(this.kiEnergy));
    soundEngine.playSilvesterOmega('nova');
    this.screenShake = Math.max(this.screenShake, 1.25);

    const forward = new THREE.Vector3();
    this.camera.getWorldDirection(forward);
    const focus = this.playerPos.clone().addScaledVector(forward, 12);
    const groundY = this.worldSimulator ? this.worldSimulator.getGroundHeightAt(focus.x, focus.z) : 0;

    for (let i = 0; i < 5; i++) {
      const ang = (i / 5) * Math.PI * 2;
      const dist = i === 0 ? 0 : 5.5;
      const targetPos = new THREE.Vector3(
        focus.x + Math.cos(ang) * dist,
        groundY + 0.3,
        focus.z + Math.sin(ang) * dist
      );
      const metGeo = new THREE.DodecahedronGeometry(1.0, 0);
      const metMat = new THREE.MeshBasicMaterial({ color: i % 2 === 0 ? '#fb923c' : '#fde047' });
      const meteor = new THREE.Mesh(metGeo, metMat);
      meteor.position.set(targetPos.x + (i - 2) * 1.4, groundY + 19, targetPos.z);
      this.scene.add(meteor);

      const startPos = meteor.position.clone();
      const start = performance.now() + i * 70;
      const anim = () => {
        const elapsed = performance.now() - start;
        if (elapsed < 0) {
          if (!this.isDisposed) requestAnimationFrame(anim);
          return;
        }
        const p = Math.min(1, elapsed / 320);
        meteor.position.lerpVectors(startPos, targetPos, p);
        meteor.rotation.x += 0.25;
        meteor.rotation.y += 0.2;
        if (p < 1 && !this.isDisposed) requestAnimationFrame(anim);
        else {
          this.scene.remove(meteor);
          metGeo.dispose();
          metMat.dispose();
          this.spawnSigilRing(targetPos, '#fb923c', 7.5, 360);
        }
      };
      requestAnimationFrame(anim);
    }

    this.worldSimulator?.onHeavyPunchThrown(
      new THREE.Vector3(focus.x, groundY + 0.5, focus.z),
      forward.clone().multiplyScalar(130),
      4.8
    );

    const dmg = this.quadDamageTimer > 0 ? 840 : 420;
    this.bots.filter(b => b.isAlive).forEach(bot => {
      if (bot.pos.distanceTo(focus) <= 18) {
        this.damageBot(bot, dmg, true);
        this.callbacks.onHitmarker(true, dmg);
        this.totalDamage += dmg;
        this.shotsHit += 1;
      }
    });
    this.callbacks.onPowerUpActive('4. CELESTIAL METEOR RAIN!', 2.8);
  }

  // Power #5: Divine Overdrive (4x DMG + Hyper-Speed + Full Restore)
  public triggerSilvesterDivineOverdrive() {
    if (!this.isMatchRunning || this.kiEnergy < 25) return;
    this.transformJaisIntoPower('skin_jais_divine_overdrive', '5. Divine Overdrive (4x)', '#facc15');
    this.kiEnergy = Math.max(0, this.kiEnergy - 25);
    this.abilitiesUsed += 1;
    this.callbacks.onKiChanged?.(Math.round(this.kiEnergy));
    soundEngine.playSilvesterOmega('omega');
    this.screenShake = Math.max(this.screenShake, 0.9);

    this.quadDamageTimer = 14;
    this.speedBoostTimer = 14;
    this.health = 100;
    if (this.gameMode !== 'duel_1v1') {
      this.armor = 100;
    }
    this.playerBurnTimer = 0;
    this.playerWaterSlowTimer = 0;
    this.callbacks.onHealthChanged(100, this.armor);

    const groundY = this.worldSimulator ? this.worldSimulator.getGroundHeightAt(this.playerPos.x, this.playerPos.z) : 0;
    this.spawnSigilRing(new THREE.Vector3(this.playerPos.x, groundY + 0.3, this.playerPos.z), '#fde047', 14, 520);
    this.spawnSigilRing(new THREE.Vector3(this.playerPos.x, groundY + 1.0, this.playerPos.z), '#38bdf8', 11, 520);
    this.callbacks.onPowerUpActive('5. DIVINE OVERDRIVE (4X DMG + MAX HP)!', 3.4);
  }

  // Power #6: Astral Mirror Cloak (+75 Armor, +35 HP, Projectiles Cleared)
  public triggerSilvesterMirrorCloak() {
    if (!this.isMatchRunning || this.kiEnergy < 15) return;
    this.transformJaisIntoPower('skin_jais_mirror_cloak', '6. Astral Mirror Cloak', '#10b981');
    this.kiEnergy = Math.max(0, this.kiEnergy - 15);
    this.abilitiesUsed += 1;
    this.callbacks.onKiChanged?.(Math.round(this.kiEnergy));
    soundEngine.playSilvesterOmega('cloak');

    if (this.gameMode !== 'duel_1v1') {
      this.armor = Math.min(100, this.armor + 75);
    }
    this.health = Math.min(100, this.health + 35);
    this.playerBurnTimer = 0;
    this.playerWaterSlowTimer = 0;
    this.callbacks.onHealthChanged(Math.round(this.health), Math.round(this.armor));

    this.witchSpells.forEach(s => {
      if (s.pos.distanceTo(this.playerPos) < 16) this.disposeSpellObject(s.mesh);
    });
    this.witchSpells = this.witchSpells.filter(s => s.pos.distanceTo(this.playerPos) >= 16);

    const shieldGeo = new THREE.IcosahedronGeometry(2.3, 1);
    const shieldMat = new THREE.MeshBasicMaterial({
      color: '#34d399',
      wireframe: true,
      transparent: true,
      opacity: 0.78,
    });
    const shield = new THREE.Mesh(shieldGeo, shieldMat);
    shield.position.copy(this.playerPos);
    this.scene.add(shield);
    const start = performance.now();
    const anim = () => {
      const p = Math.min(1, (performance.now() - start) / 720);
      shield.position.copy(this.playerPos);
      shield.rotation.y += 0.14;
      shieldMat.opacity = 0.78 * (1 - p);
      if (p < 1 && !this.isDisposed) requestAnimationFrame(anim);
      else {
        this.scene.remove(shield);
        shieldGeo.dispose();
        shieldMat.dispose();
      }
    };
    requestAnimationFrame(anim);
    this.callbacks.onPowerUpActive('6. ASTRAL MIRROR CLOAK (+75 ARMOR/+35 HP)', 2.8);
  }

  // Power #7: Tachyon Flash Step (24m Quantum Warp)
  public triggerSilvesterTachyonStep() {
    if (!this.isMatchRunning) return;
    this.transformJaisIntoPower('skin_jais_tachyon_step', '7. Tachyon Flash Step', '#38bdf8');
    this.abilitiesUsed += 1;
    soundEngine.playSilvesterOmega('warp');
    this.screenShake = Math.max(this.screenShake, 0.45);

    const startPos = this.playerPos.clone();
    this.spawnSigilRing(startPos.clone().setY(startPos.y - 1.1), '#38bdf8', 4.5, 360);

    const forward = new THREE.Vector3();
    this.camera.getWorldDirection(forward);
    this.movePlayerBySweptStep(forward, 24);

    this.spawnSigilRing(this.playerPos.clone().setY(this.playerPos.y - 1.1), '#fde047', 6.5, 400);
    const dmg = this.quadDamageTimer > 0 ? 240 : 120;
    this.bots.filter(b => b.isAlive).forEach(bot => {
      if (bot.pos.distanceTo(this.playerPos) <= 8) {
        this.damageBot(bot, dmg, false);
        this.callbacks.onHitmarker(false, dmg);
        this.totalDamage += dmg;
        this.shotsHit += 1;
      }
    });
    this.callbacks.onPowerUpActive('7. TACHYON FLASH STEP (24m WARP)!', 1.8);
  }

  // Power #8: Solar Supernova
  public triggerSilvesterSolarNova() {
    if (!this.isMatchRunning || this.kiEnergy < 20) return;
    this.transformJaisIntoPower('skin_jais_solar_nova', '8. Solar Supernova', '#fde047');
    this.kiEnergy = Math.max(0, this.kiEnergy - 20);
    this.abilitiesUsed += 1;
    this.callbacks.onKiChanged?.(Math.round(this.kiEnergy));
    soundEngine.playSilvesterOmega('nova');
    this.screenShake = Math.max(this.screenShake, 1.35);

    const groundY = this.worldSimulator ? this.worldSimulator.getGroundHeightAt(this.playerPos.x, this.playerPos.z) : 0;
    const center = new THREE.Vector3(this.playerPos.x, groundY + 0.3, this.playerPos.z);
    this.worldSimulator?.onHeavyPunchThrown(center, new THREE.Vector3(0, -140, 0), 5.2);
    this.spawnSigilRing(center, '#fde047', 22, 580);
    this.spawnSigilRing(center.clone().add(new THREE.Vector3(0, 0.8, 0)), '#fb923c', 16, 480);

    const dmg = this.quadDamageTimer > 0 ? 920 : 460;
    this.bots.filter(b => b.isAlive).forEach(bot => {
      const dist = bot.pos.distanceTo(this.playerPos);
      if (dist <= 24) {
        const push = bot.pos.clone().sub(this.playerPos).setY(0).normalize().multiplyScalar(8);
        bot.pos.add(push);
        this.damageBot(bot, dmg, true);
        this.callbacks.onHitmarker(true, dmg);
        this.totalDamage += dmg;
        this.shotsHit += 1;
      }
    });
    this.callbacks.onPowerUpActive('8. SOLAR SUPERNOVA DETONATION!', 2.8);
  }

  // Power #9: Absolute Zero Blizzard
  public triggerSilvesterZeroBlizzard() {
    if (!this.isMatchRunning || this.kiEnergy < 15) return;
    this.transformJaisIntoPower('skin_jais_zero_blizzard', '9. Absolute Zero Blizzard', '#67e8f9');
    this.kiEnergy = Math.max(0, this.kiEnergy - 15);
    this.abilitiesUsed += 1;
    this.callbacks.onKiChanged?.(Math.round(this.kiEnergy));
    soundEngine.playSilvesterOmega('ice');
    this.screenShake = Math.max(this.screenShake, 0.75);

    const sphereGeo = new THREE.SphereGeometry(14, 18, 12);
    const sphereMat = new THREE.MeshBasicMaterial({
      color: '#67e8f9',
      wireframe: true,
      transparent: true,
      opacity: 0.68,
    });
    const sphere = new THREE.Mesh(sphereGeo, sphereMat);
    sphere.position.copy(this.playerPos);
    this.scene.add(sphere);
    const start = performance.now();
    const anim = () => {
      const p = Math.min(1, (performance.now() - start) / 600);
      sphere.scale.setScalar(0.5 + p * 0.9);
      sphere.rotation.y += 0.12;
      sphereMat.opacity = 0.68 * (1 - p);
      if (p < 1 && !this.isDisposed) requestAnimationFrame(anim);
      else {
        this.scene.remove(sphere);
        sphereGeo.dispose();
        sphereMat.dispose();
      }
    };
    requestAnimationFrame(anim);

    const dmg = this.quadDamageTimer > 0 ? 620 : 310;
    this.bots.filter(b => b.isAlive).forEach(bot => {
      if (bot.pos.distanceTo(this.playerPos) <= 22) {
        bot.frozenTimer = Math.max(bot.frozenTimer, 5.0);
        this.damageBot(bot, dmg, false);
        this.callbacks.onHitmarker(false, dmg);
        this.totalDamage += dmg;
        this.shotsHit += 1;
      }
    });
    this.callbacks.onPowerUpActive('9. ABSOLUTE ZERO BLIZZARD (5s FREEZE)!', 2.8);
  }

  // Power #10: Hellfire Judgment
  public triggerSilvesterHellfire() {
    if (!this.isMatchRunning || this.kiEnergy < 20) return;
    this.transformJaisIntoPower('skin_jais_hellfire', '10. Hellfire Judgment', '#ef4444');
    this.kiEnergy = Math.max(0, this.kiEnergy - 20);
    this.abilitiesUsed += 1;
    this.callbacks.onKiChanged?.(Math.round(this.kiEnergy));
    soundEngine.playSilvesterOmega('fire');
    this.screenShake = Math.max(this.screenShake, 1.0);

    const alive = this.bots.filter(b => b.isAlive && b.pos.distanceTo(this.playerPos) <= 24);
    alive.forEach(bot => this.spawnSkyLightningPillar(bot.pos, '#f97316', 1.15, 480));
    if (alive.length === 0) {
      const forward = new THREE.Vector3();
      this.camera.getWorldDirection(forward);
      this.spawnSkyLightningPillar(this.playerPos.clone().addScaledVector(forward, 10), '#f97316', 1.5, 480);
    }

    const dmg = this.quadDamageTimer > 0 ? 780 : 390;
    alive.forEach(bot => {
      this.damageBot(bot, dmg, true);
      this.callbacks.onHitmarker(true, dmg);
      this.totalDamage += dmg;
      this.shotsHit += 1;
    });
    this.callbacks.onPowerUpActive('10. HELLFIRE JUDGMENT PILLARS!', 2.6);
  }

  // Power #11: Thunder God Chain
  public triggerSilvesterThunderChain() {
    if (!this.isMatchRunning || this.kiEnergy < 15) return;
    this.transformJaisIntoPower('skin_jais_thunder_chain', '11. Thunder God Chain', '#3b82f6');
    this.kiEnergy = Math.max(0, this.kiEnergy - 15);
    this.abilitiesUsed += 1;
    this.callbacks.onKiChanged?.(Math.round(this.kiEnergy));
    soundEngine.playSilvesterOmega('thunder');
    this.screenShake = Math.max(this.screenShake, 0.9);

    const targets = this.bots
      .filter(b => b.isAlive && b.pos.distanceTo(this.playerPos) <= 24)
      .slice(0, 6);
    const dmg = this.quadDamageTimer > 0 ? 720 : 360;
    targets.forEach((bot, idx) => {
      this.spawnSkyLightningPillar(bot.pos, idx % 2 === 0 ? '#38bdf8' : '#fef08a', 0.85, 440);
      this.damageBot(bot, dmg, true);
      this.callbacks.onHitmarker(true, dmg);
      this.totalDamage += dmg;
      this.shotsHit += 1;
    });
    if (targets.length === 0) {
      const forward = new THREE.Vector3();
      this.camera.getWorldDirection(forward);
      this.spawnSkyLightningPillar(this.playerPos.clone().addScaledVector(forward, 9), '#38bdf8', 0.9, 440);
    }
    this.callbacks.onPowerUpActive('11. THUNDER GOD CHAIN!', 2.4);
  }

  // Power #12: Soul Drain Eclipse
  public triggerSilvesterSoulDrain() {
    if (!this.isMatchRunning || this.kiEnergy < 15) return;
    this.transformJaisIntoPower('skin_jais_soul_drain', '12. Soul Drain Eclipse', '#f43f5e');
    this.kiEnergy = Math.max(0, this.kiEnergy - 15);
    this.abilitiesUsed += 1;
    this.callbacks.onKiChanged?.(Math.round(this.kiEnergy));
    soundEngine.playSilvesterOmega('drain');
    this.screenShake = Math.max(this.screenShake, 0.65);

    const groundY = this.worldSimulator ? this.worldSimulator.getGroundHeightAt(this.playerPos.x, this.playerPos.z) : 0;
    this.spawnSigilRing(new THREE.Vector3(this.playerPos.x, groundY + 0.3, this.playerPos.z), '#f43f5e', 18, 520);

    let drained = 0;
    const dmg = this.quadDamageTimer > 0 ? 560 : 280;
    this.bots.filter(b => b.isAlive).forEach(bot => {
      if (bot.pos.distanceTo(this.playerPos) <= 20) {
        drained += 1;
        this.damageBot(bot, dmg, false);
        this.callbacks.onHitmarker(false, dmg);
        this.totalDamage += dmg;
        this.shotsHit += 1;
      }
    });

    const healBonus = drained > 0 ? 45 : 25;
    this.health = Math.min(100, this.health + healBonus);
    if (this.gameMode !== 'duel_1v1') {
      this.armor = Math.min(100, this.armor + healBonus);
    }
    this.callbacks.onHealthChanged(Math.round(this.health), Math.round(this.armor));
    this.callbacks.onPowerUpActive(`12. SOUL DRAIN ECLIPSE (+${healBonus} HP)!`, 2.6);
  }

  // Power #13: Reality Dimensional Slash
  public triggerSilvesterRealitySlash() {
    if (!this.isMatchRunning || this.kiEnergy < 20) return;
    this.transformJaisIntoPower('skin_jais_reality_slash', '13. Reality Slash', '#6366f1');
    this.kiEnergy = Math.max(0, this.kiEnergy - 20);
    this.abilitiesUsed += 1;
    this.punchAnimTimer = 0.32;
    this.callbacks.onKiChanged?.(Math.round(this.kiEnergy));
    soundEngine.playSilvesterOmega('slash');
    this.screenShake = Math.max(this.screenShake, 1.15);

    const forward = new THREE.Vector3();
    this.camera.getWorldDirection(forward);
    this.worldSimulator?.onHeavyPunchThrown(
      this.playerPos.clone().addScaledVector(forward, 4.0),
      forward.clone().multiplyScalar(135),
      4.6
    );

    const arcGeo = new THREE.TorusGeometry(4.2, 0.35, 10, 28, Math.PI * 1.15);
    const arcMat = new THREE.MeshBasicMaterial({ color: '#c084fc', transparent: true, opacity: 0.95 });
    const slash = new THREE.Mesh(arcGeo, arcMat);
    slash.position.copy(this.playerPos).addScaledVector(forward, 3.0);
    slash.lookAt(this.playerPos.clone().addScaledVector(forward, 20));
    slash.rotateZ(-Math.PI * 0.55);
    this.scene.add(slash);

    const startPos = slash.position.clone();
    const endPos = this.playerPos.clone().addScaledVector(forward, 28);
    const start = performance.now();
    const anim = () => {
      const p = Math.min(1, (performance.now() - start) / 420);
      slash.position.lerpVectors(startPos, endPos, p);
      slash.scale.setScalar(1 + p * 0.8);
      arcMat.opacity = 0.95 * (1 - p);
      if (p < 1 && !this.isDisposed) requestAnimationFrame(anim);
      else {
        this.scene.remove(slash);
        arcGeo.dispose();
        arcMat.dispose();
      }
    };
    requestAnimationFrame(anim);

    const dmg = this.quadDamageTimer > 0 ? 1040 : 520;
    this.bots.filter(b => b.isAlive).forEach(bot => {
      const toBot = bot.pos.clone().sub(this.playerPos);
      if (toBot.length() <= 30 && forward.angleTo(toBot) < 0.72) {
        this.damageBot(bot, dmg, true);
        this.callbacks.onHitmarker(true, dmg);
        this.totalDamage += dmg;
        this.shotsHit += 1;
      }
    });
    this.callbacks.onPowerUpActive('13. REALITY DIMENSIONAL SLASH!', 2.6);
  }

  // Power #14: Sovereign Conqueror's Roar (Strips Enemy Armor + Stuns + +35 Energy)
  public triggerSilvesterSovereignRoar() {
    if (!this.isMatchRunning) return;
    this.transformJaisIntoPower('skin_jais_sovereign_roar', '14. Sovereign Roar', '#fbbf24');
    this.abilitiesUsed += 1;
    this.kiEnergy = Math.min(100, this.kiEnergy + 35);
    this.callbacks.onKiChanged?.(Math.round(this.kiEnergy));
    soundEngine.playSilvesterOmega('roar');
    this.screenShake = Math.max(this.screenShake, 1.0);

    const groundY = this.worldSimulator ? this.worldSimulator.getGroundHeightAt(this.playerPos.x, this.playerPos.z) : 0;
    this.spawnSigilRing(new THREE.Vector3(this.playerPos.x, groundY + 0.3, this.playerPos.z), '#fbbf24', 20, 520);

    const dmg = this.quadDamageTimer > 0 ? 360 : 180;
    this.bots.filter(b => b.isAlive).forEach(bot => {
      if (bot.pos.distanceTo(this.playerPos) <= 22) {
        bot.armor = 0;
        bot.frozenTimer = Math.max(bot.frozenTimer, 3.0);
        this.damageBot(bot, dmg, false);
        this.callbacks.onHitmarker(false, dmg);
        this.totalDamage += dmg;
        this.shotsHit += 1;
      }
    });
    this.callbacks.onPowerUpActive('14. SOVEREIGN ROAR (+35 ENERGY & ARMOR SHATTER)!', 2.8);
  }

  // Power #15: OMEGA APOCALYPSE (Ultimate Signature)
  public triggerSilvesterOmegaApocalypse() {
    if (!this.isMatchRunning || this.kiEnergy < 40) return;
    this.transformJaisIntoPower('skin_jais_omega_apocalypse', '15. Omega Apocalypse', '#c084fc');
    this.kiEnergy = Math.max(0, this.kiEnergy - 40);
    this.abilitiesUsed += 1;
    this.punchAnimTimer = 0.4;
    const startedCinematic = this.tryPlayHeroUltimateCinematic({
      title: 'JAIS ABSOLUTELY — OMEGA APOCALYPSE',
      subtitle: 'Fifteen forms converge into one sky-breaking strike!',
      accentColor: '#c084fc',
      secondaryColor: '#fde047',
      useFist: true,
    });
    this.callbacks.onKiChanged?.(Math.round(this.kiEnergy));
    if (startedCinematic) {
      this.callbacks.onPowerUpActive('15. OMEGA APOCALYPSE UNLEASHED!', 3.6);
      return;
    }
    soundEngine.playSilvesterOmega('omega');
    soundEngine.playUltimateExplosion(1.3, 'void');
    soundEngine.playCharacterUltimateVoice(this.operator.id, 'super');
    this.screenShake = Math.max(this.screenShake, 1.85);

    this.health = Math.min(100, this.health + 35);
    if (this.gameMode !== 'duel_1v1') {
      this.armor = Math.min(100, this.armor + 35);
    }
    this.callbacks.onHealthChanged(Math.round(this.health), Math.round(this.armor));

    const forward = new THREE.Vector3();
    this.camera.getWorldDirection(forward);
    const groundY = this.worldSimulator ? this.worldSimulator.getGroundHeightAt(this.playerPos.x, this.playerPos.z) : 0;
    const center = new THREE.Vector3(this.playerPos.x, groundY, this.playerPos.z);

    this.worldSimulator?.onHeavyPunchThrown(center, forward.clone().multiplyScalar(155), 5.8);
    this.triggerHeroOmniClip(this.findOmniClipTargetCenter(forward, 28), {
      strikeCount: 14,
      radius: 7.5,
      isSerious: true,
      useFists: true,
    });
    this.spawnSkyLightningPillar(center, '#38bdf8', 2.6, 680);
    this.spawnSkyLightningPillar(center, '#fde047', 1.2, 620);
    for (let i = 0; i < 6; i++) {
      const ang = (i / 6) * Math.PI * 2;
      this.spawnSkyLightningPillar(
        new THREE.Vector3(center.x + Math.cos(ang) * 9.5, groundY, center.z + Math.sin(ang) * 9.5),
        i % 2 === 0 ? '#c084fc' : '#fde047',
        0.95,
        620
      );
    }
    this.spawnSigilRing(center.clone().add(new THREE.Vector3(0, 0.3, 0)), '#fde047', 26, 660);
    this.spawnSigilRing(center.clone().add(new THREE.Vector3(0, 0.8, 0)), '#38bdf8', 20, 620);

    const dmg = this.quadDamageTimer > 0 ? 1998 : 999;
    this.bots.filter(b => b.isAlive).forEach(bot => {
      if (bot.pos.distanceTo(this.playerPos) <= 32) {
        const applied = this.damageBot(bot, dmg, true, 'ultimate');
        this.callbacks.onHitmarker(true, applied);
        this.totalDamage += applied;
        this.shotsHit += 1;
      }
    });
    this.callbacks.onPowerUpActive('15. OMEGA APOCALYPSE UNLEASHED!', 3.6);
  }

  // =========================================================================
  // DRE — 808 Sonic Bass Blaster & Equalizer Abilities
  // =========================================================================

  public triggerDreBassDrop() {
    if (!this.isMatchRunning || this.kiEnergy < 20) return;
    this.kiEnergy = Math.max(0, this.kiEnergy - 20);
    this.abilitiesUsed += 1;
    this.punchAnimTimer = 0.28;
    this.callbacks.onKiChanged?.(Math.round(this.kiEnergy));
    soundEngine.playDreBass(true);
    this.screenShake = Math.max(this.screenShake, 0.95);

    const groundY = this.worldSimulator ? this.worldSimulator.getGroundHeightAt(this.playerPos.x, this.playerPos.z) : 0;
    const center = new THREE.Vector3(this.playerPos.x, groundY + 0.2, this.playerPos.z);
    this.worldSimulator?.onHeavyPunchThrown(center, new THREE.Vector3(0, -100, 0), 3.6);
    this.spawnSigilRing(center, '#f97316', 16, 480);
    this.spawnSigilRing(center.clone().add(new THREE.Vector3(0, 0.5, 0)), '#fbbf24', 11, 420);

    const dmg = this.quadDamageTimer > 0 ? 520 : 260;
    this.bots.filter(b => b.isAlive).forEach(bot => {
      if (bot.pos.distanceTo(this.playerPos) <= 18) {
        const push = bot.pos.clone().sub(this.playerPos).setY(0).normalize().multiplyScalar(6.5);
        bot.pos.add(push);
        bot.frozenTimer = Math.max(bot.frozenTimer, 3.0);
        this.damageBot(bot, dmg, false);
        this.callbacks.onHitmarker(false, dmg);
        this.totalDamage += dmg;
        this.shotsHit += 1;
      }
    });
    this.callbacks.onPowerUpActive('360° 808 BASS DROP!', 2.4);
  }

  public triggerDreSubStep() {
    if (!this.isMatchRunning) return;
    this.abilitiesUsed += 1;
    soundEngine.playDreBass(false);
    this.screenShake = Math.max(this.screenShake, 0.45);

    const forward = new THREE.Vector3();
    this.camera.getWorldDirection(forward);
    forward.y = 0;
    if (forward.lengthSq() < 0.001) forward.set(0, 0, -1);
    forward.normalize();

    this.spawnSigilRing(this.playerPos.clone().setY(this.playerPos.y - 1.0), '#f97316', 5, 340);
    this.movePlayerBySweptStep(forward, 18);

    this.spawnSigilRing(this.playerPos.clone().setY(this.playerPos.y - 1.0), '#fbbf24', 6.5, 380);
    this.callbacks.onPowerUpActive('SUB-STEP WARP!', 1.8);
  }

  public triggerDreAmplify() {
    if (!this.isMatchRunning || this.kiEnergy < 20) return;
    this.kiEnergy = Math.max(0, this.kiEnergy - 20);
    this.abilitiesUsed += 1;
    this.callbacks.onKiChanged?.(Math.round(this.kiEnergy));
    soundEngine.playDreBass(true);
    if (this.gameMode !== 'duel_1v1') {
      this.armor = Math.min(100, this.armor + 50);
    }
    this.quadDamageTimer = Math.max(this.quadDamageTimer, 8);
    this.callbacks.onHealthChanged(Math.round(this.health), Math.round(this.armor));
    this.spawnSigilRing(this.playerPos.clone().setY(this.playerPos.y - 1.0), '#fbbf24', 9, 440);
    this.callbacks.onPowerUpActive(
      this.gameMode === 'duel_1v1' ? 'AMPLIFY! (808 OVERDRIVE)' : 'AMPLIFY! (+50 ARMOR & 4X BASS)',
      2.8
    );
  }

  public triggerDreOmegaMixtape() {
    if (!this.isMatchRunning || this.kiEnergy < 45) return;
    this.kiEnergy = Math.max(0, this.kiEnergy - 45);
    this.abilitiesUsed += 1;
    this.punchAnimTimer = 0.35;
    const startedCinematic = this.tryPlayHeroUltimateCinematic({
      title: 'DRE — OMEGA MIXTAPE FINALE',
      subtitle: 'Twin studio subwoofers turning the arena into a bass drop!',
      accentColor: '#f97316',
      secondaryColor: '#fde047',
      useFist: false,
    });
    this.callbacks.onKiChanged?.(Math.round(this.kiEnergy));
    if (startedCinematic) {
      this.callbacks.onPowerUpActive('OMEGA MIXTAPE FINALE!', 3.2);
      return;
    }
    soundEngine.playDreBass(true);
    soundEngine.playShockwaveImpact(4.2);
    soundEngine.playCharacterUltimateVoice(this.operator.id, 'super');
    this.screenShake = Math.max(this.screenShake, 1.45);

    this.witchSpells.forEach(s => this.disposeSpellObject(s.mesh));
    this.witchSpells = [];

    const groundY = this.worldSimulator ? this.worldSimulator.getGroundHeightAt(this.playerPos.x, this.playerPos.z) : 0;
    const center = new THREE.Vector3(this.playerPos.x, groundY, this.playerPos.z);
    this.worldSimulator?.onHeavyPunchThrown(center, new THREE.Vector3(0, -130, 0), 4.8);
    const forward = new THREE.Vector3();
    this.camera.getWorldDirection(forward);
    this.triggerHeroOmniClip(this.findOmniClipTargetCenter(forward, 24), {
      strikeCount: 11,
      radius: 6.2,
      isSerious: true,
      customWaveColor: '#fbbf24',
    });
    this.spawnSkyLightningPillar(center, '#f97316', 1.4, 520);
    this.spawnSigilRing(center.clone().add(new THREE.Vector3(0, 0.25, 0)), '#fbbf24', 22, 580);

    const dmg = this.quadDamageTimer > 0 ? 1040 : 520;
    this.bots.filter(b => b.isAlive).forEach(bot => {
      if (bot.pos.distanceTo(this.playerPos) <= 26) {
        const applied = this.damageBot(bot, dmg, true, 'ultimate');
        this.callbacks.onHitmarker(true, applied);
        this.totalDamage += applied;
        this.shotsHit += 1;
      }
    });
    this.callbacks.onPowerUpActive('OMEGA MIXTAPE FINALE!', 3.2);
  }

  // =========================================================================
  // THE TRUTH — Veritas All-Seeing Eye Abilities (Flier)
  // =========================================================================

  public triggerTruthSeal() {
    if (!this.isMatchRunning || this.kiEnergy < 20) return;
    this.kiEnergy = Math.max(0, this.kiEnergy - 20);
    this.abilitiesUsed += 1;
    this.callbacks.onKiChanged?.(Math.round(this.kiEnergy));
    soundEngine.playTruthChime();
    this.screenShake = Math.max(this.screenShake, 0.7);

    this.witchSpells.forEach(s => this.disposeSpellObject(s.mesh));
    this.witchSpells = [];

    const groundY = this.worldSimulator ? this.worldSimulator.getGroundHeightAt(this.playerPos.x, this.playerPos.z) : 0;
    this.spawnSigilRing(new THREE.Vector3(this.playerPos.x, groundY + 0.25, this.playerPos.z), '#fbbf24', 22, 540);

    const dmg = this.quadDamageTimer > 0 ? 480 : 240;
    this.bots.filter(b => b.isAlive).forEach(bot => {
      if (bot.pos.distanceTo(this.playerPos) <= 22) {
        bot.frozenTimer = Math.max(bot.frozenTimer, 4.5);
        this.damageBot(bot, dmg, false);
        this.callbacks.onHitmarker(false, dmg);
        this.totalDamage += dmg;
        this.shotsHit += 1;
      }
    });
    this.callbacks.onPowerUpActive('JUDGMENT SEAL (4.5s FREEZE)!', 2.6);
  }

  public triggerTruthVeilShift() {
    if (!this.isMatchRunning) return;
    this.abilitiesUsed += 1;
    soundEngine.playTruthChime();
    this.screenShake = Math.max(this.screenShake, 0.35);

    const forward = new THREE.Vector3();
    this.camera.getWorldDirection(forward);
    this.spawnSigilRing(this.playerPos.clone().setY(this.playerPos.y - 1.0), '#fef08a', 4.5, 340);
    this.movePlayerBySweptStep(forward, 20);
    this.spawnSigilRing(this.playerPos.clone().setY(this.playerPos.y - 1.0), '#fbbf24', 6, 380);
    this.callbacks.onPowerUpActive('VEIL SHIFT (20m BLINK)!', 1.8);
  }

  public triggerTruthTrueSight() {
    if (!this.isMatchRunning) return;
    this.abilitiesUsed += 1;
    this.kiEnergy = Math.min(100, this.kiEnergy + 35);
    this.callbacks.onKiChanged?.(Math.round(this.kiEnergy));
    soundEngine.playTruthChime();
    this.spawnSigilRing(this.playerPos.clone().setY(this.playerPos.y - 0.8), '#38bdf8', 18, 460);

    const dmg = this.quadDamageTimer > 0 ? 320 : 160;
    this.bots.filter(b => b.isAlive).forEach(bot => {
      if (bot.pos.distanceTo(this.playerPos) <= 20) {
        bot.armor = 0;
        this.damageBot(bot, dmg, false);
        this.callbacks.onHitmarker(false, dmg);
        this.totalDamage += dmg;
        this.shotsHit += 1;
      }
    });
    this.callbacks.onPowerUpActive('TRUE SIGHT (ARMOR STRIPPED +35 VERITAS)!', 2.6);
  }

  public triggerTruthAbsolute() {
    if (!this.isMatchRunning || this.kiEnergy < 45) return;
    this.kiEnergy = Math.max(0, this.kiEnergy - 45);
    this.abilitiesUsed += 1;
    this.punchAnimTimer = 0.35;
    const startedCinematic = this.tryPlayHeroUltimateCinematic({
      title: 'THE TRUTH — OMNISCIENT VERDICT',
      subtitle: 'No illusion survives the light of the Astrolabe!',
      accentColor: '#fde047',
      secondaryColor: '#38bdf8',
      useFist: false,
    });
    this.callbacks.onKiChanged?.(Math.round(this.kiEnergy));
    if (startedCinematic) {
      this.callbacks.onPowerUpActive('OMNISCIENT VERDICT!', 3.2);
      return;
    }
    soundEngine.playTruthChime();
    soundEngine.playShazamThunder();
    soundEngine.playCharacterUltimateVoice(this.operator.id, 'super');
    this.screenShake = Math.max(this.screenShake, 1.35);

    const forward = new THREE.Vector3();
    this.camera.getWorldDirection(forward);
    const groundY = this.worldSimulator ? this.worldSimulator.getGroundHeightAt(this.playerPos.x, this.playerPos.z) : 0;
    const center = new THREE.Vector3(this.playerPos.x, groundY, this.playerPos.z);
    this.worldSimulator?.onHeavyPunchThrown(center, forward.clone().multiplyScalar(135), 4.8);
    this.triggerHeroOmniClip(this.findOmniClipTargetCenter(forward, 26), {
      strikeCount: 12,
      radius: 6.5,
      isSerious: true,
      customWaveColor: '#fde047',
    });
    this.spawnSkyLightningPillar(center, '#fde047', 1.9, 600);
    this.spawnSigilRing(center.clone().add(new THREE.Vector3(0, 0.3, 0)), '#fbbf24', 24, 580);

    const dmg = this.quadDamageTimer > 0 ? 1120 : 560;
    this.bots.filter(b => b.isAlive).forEach(bot => {
      if (bot.pos.distanceTo(this.playerPos) <= 26) {
        const applied = this.damageBot(bot, dmg, true, 'ultimate');
        this.callbacks.onHitmarker(true, applied);
        this.totalDamage += applied;
        this.shotsHit += 1;
      }
    });
    this.callbacks.onPowerUpActive('ABSOLUTE TRUTH UNLEASHED!', 3.2);
  }

  // =========================================================================
  // HEILIEA — Starlight Valkyrie Abilities (Flier)
  // =========================================================================

  public triggerHeilieaSeraphHeal() {
    if (!this.isMatchRunning || this.kiEnergy < 20) return;
    this.kiEnergy = Math.max(0, this.kiEnergy - 20);
    this.abilitiesUsed += 1;
    this.callbacks.onKiChanged?.(Math.round(this.kiEnergy));
    soundEngine.playHeilieaChord();

    this.health = Math.min(100, this.health + (this.gameMode === 'duel_1v1' ? 20 : 60));
    if (this.gameMode !== 'duel_1v1') {
      this.armor = Math.min(100, this.armor + 45);
    }
    this.playerBurnTimer = 0;
    this.playerWaterSlowTimer = 0;
    this.callbacks.onHealthChanged(Math.round(this.health), Math.round(this.armor));

    this.witchSpells.forEach(s => {
      if (s.pos.distanceTo(this.playerPos) < 16) this.disposeSpellObject(s.mesh);
    });
    this.witchSpells = this.witchSpells.filter(s => s.pos.distanceTo(this.playerPos) >= 16);
    this.spawnSigilRing(this.playerPos.clone().setY(this.playerPos.y - 0.8), '#f472b6', 12, 480);
    this.callbacks.onPowerUpActive(
      this.gameMode === 'duel_1v1' ? 'SERAPH HEAL (+20 HP)!' : 'SERAPH HEAL (+60 HP / +45 ARMOR)!',
      2.6
    );
  }

  public triggerHeilieaStarfall() {
    if (!this.isMatchRunning || this.kiEnergy < 25) return;
    this.kiEnergy = Math.max(0, this.kiEnergy - 25);
    this.abilitiesUsed += 1;
    this.punchAnimTimer = 0.28;
    this.callbacks.onKiChanged?.(Math.round(this.kiEnergy));
    soundEngine.playHeilieaChord();
    this.screenShake = Math.max(this.screenShake, 0.95);

    const forward = new THREE.Vector3();
    this.camera.getWorldDirection(forward);
    const focus = this.playerPos.clone().addScaledVector(forward, 11);
    const groundY = this.worldSimulator ? this.worldSimulator.getGroundHeightAt(focus.x, focus.z) : 0;

    for (let i = 0; i < 5; i++) {
      const ang = (i / 5) * Math.PI * 2;
      const targetPos = new THREE.Vector3(
        focus.x + Math.cos(ang) * (i === 0 ? 0 : 4.5),
        groundY + 0.3,
        focus.z + Math.sin(ang) * (i === 0 ? 0 : 4.5)
      );
      const starGeo = new THREE.OctahedronGeometry(0.85, 0);
      const starMat = new THREE.MeshBasicMaterial({ color: i % 2 === 0 ? '#f472b6' : '#fde047' });
      const star = new THREE.Mesh(starGeo, starMat);
      star.position.set(targetPos.x, groundY + 18, targetPos.z);
      this.scene.add(star);

      const startPos = star.position.clone();
      const start = performance.now() + i * 60;
      const anim = () => {
        const elapsed = performance.now() - start;
        if (elapsed < 0) {
          if (!this.isDisposed) requestAnimationFrame(anim);
          return;
        }
        const p = Math.min(1, elapsed / 300);
        star.position.lerpVectors(startPos, targetPos, p);
        star.rotation.y += 0.25;
        if (p < 1 && !this.isDisposed) requestAnimationFrame(anim);
        else {
          this.scene.remove(star);
          starGeo.dispose();
          starMat.dispose();
          this.spawnSigilRing(targetPos, '#f472b6', 6.5, 340);
        }
      };
      requestAnimationFrame(anim);
    }

    const dmg = this.quadDamageTimer > 0 ? 680 : 340;
    this.bots.filter(b => b.isAlive).forEach(bot => {
      if (bot.pos.distanceTo(focus) <= 16) {
        this.damageBot(bot, dmg, true);
        this.callbacks.onHitmarker(true, dmg);
        this.totalDamage += dmg;
        this.shotsHit += 1;
      }
    });
    this.callbacks.onPowerUpActive('STARFALL BARRAGE!', 2.6);
  }

  public triggerHeilieaCelestialNova() {
    if (!this.isMatchRunning || this.kiEnergy < 45) return;
    this.kiEnergy = Math.max(0, this.kiEnergy - 45);
    this.abilitiesUsed += 1;
    this.punchAnimTimer = 0.35;
    const startedCinematic = this.tryPlayHeroUltimateCinematic({
      title: 'HEILIEA — SERAPHIC STARFALL',
      subtitle: 'Rise on wings of starlight — judgment descends!',
      accentColor: '#f472b6',
      secondaryColor: '#fde047',
      useFist: false,
    });
    this.callbacks.onKiChanged?.(Math.round(this.kiEnergy));
    if (startedCinematic) {
      this.callbacks.onPowerUpActive('SERAPHIC STARFALL!', 3.2);
      return;
    }
    if (this.gameMode !== 'duel_1v1') {
      this.health = 100;
      this.armor = Math.min(100, this.armor + 50);
      this.callbacks.onHealthChanged(100, Math.round(this.armor));
    }
    soundEngine.playHeilieaChord();
    soundEngine.playShockwaveImpact(4.0);
    soundEngine.playCharacterUltimateVoice(this.operator.id, 'super');
    this.screenShake = Math.max(this.screenShake, 1.3);

    const groundY = this.worldSimulator ? this.worldSimulator.getGroundHeightAt(this.playerPos.x, this.playerPos.z) : 0;
    const center = new THREE.Vector3(this.playerPos.x, groundY, this.playerPos.z);
    this.worldSimulator?.onHeavyPunchThrown(center, new THREE.Vector3(0, -130, 0), 4.8);
    const forward = new THREE.Vector3();
    this.camera.getWorldDirection(forward);
    this.triggerHeroOmniClip(this.findOmniClipTargetCenter(forward, 24), {
      strikeCount: 12,
      radius: 6.4,
      isSerious: true,
      customWaveColor: '#f472b6',
    });
    this.spawnSkyLightningPillar(center, '#f472b6', 1.6, 560);
    this.spawnSigilRing(center.clone().add(new THREE.Vector3(0, 0.3, 0)), '#fbcfe8', 24, 580);

    const dmg = this.quadDamageTimer > 0 ? 1000 : 500;
    this.bots.filter(b => b.isAlive).forEach(bot => {
      if (bot.pos.distanceTo(this.playerPos) <= 26) {
        const applied = this.damageBot(bot, dmg, true, 'ultimate');
        this.callbacks.onHitmarker(true, applied);
        this.totalDamage += applied;
        this.shotsHit += 1;
      }
    });
    this.callbacks.onPowerUpActive('CELESTIAL NOVA!', 3.2);
  }

  // =========================================================================
  // THE BABY — Cosmic Toddler Titan Abilities
  // =========================================================================

  public triggerBabyTantrum() {
    if (!this.isMatchRunning || this.kiEnergy < 20) return;
    this.kiEnergy = Math.max(0, this.kiEnergy - 20);
    this.abilitiesUsed += 1;
    this.punchAnimTimer = 0.28;
    this.callbacks.onKiChanged?.(Math.round(this.kiEnergy));
    soundEngine.playBabyTantrum(true);
    this.screenShake = Math.max(this.screenShake, 1.0);

    const groundY = this.worldSimulator ? this.worldSimulator.getGroundHeightAt(this.playerPos.x, this.playerPos.z) : 0;
    const center = new THREE.Vector3(this.playerPos.x, groundY + 0.2, this.playerPos.z);
    this.worldSimulator?.onHeavyPunchThrown(center, new THREE.Vector3(0, -105, 0), 4.0);
    this.spawnSigilRing(center, '#38bdf8', 17, 480);

    const dmg = this.quadDamageTimer > 0 ? 580 : 290;
    this.bots.filter(b => b.isAlive).forEach(bot => {
      if (bot.pos.distanceTo(this.playerPos) <= 18) {
        bot.frozenTimer = Math.max(bot.frozenTimer, 3.0);
        this.damageBot(bot, dmg, false);
        this.callbacks.onHitmarker(false, dmg);
        this.totalDamage += dmg;
        this.shotsHit += 1;
      }
    });
    this.callbacks.onPowerUpActive('TANTRUM STOMP!', 2.4);
  }

  public triggerBabyCrawlZoom() {
    if (!this.isMatchRunning || this.superDashTimer > 0.05) return;
    this.abilitiesUsed += 1;
    soundEngine.playBabyTantrum(false);
    const forward = new THREE.Vector3();
    this.camera.getWorldDirection(forward);
    forward.y = 0;
    if (forward.lengthSq() < 0.001) forward.set(0, 0, -1);
    forward.normalize();
    this.superDashDir.copy(forward);
    this.superDashTimer = 0.34;
    this.speedBoostTimer = Math.max(this.speedBoostTimer, 3.5);
    this.callbacks.onPowerUpActive('CRAWL ZOOM (SUPERSONIC)!', 2.0);
  }

  public triggerBabyNapShield() {
    if (!this.isMatchRunning || this.kiEnergy < 20) return;
    this.kiEnergy = Math.max(0, this.kiEnergy - 20);
    this.abilitiesUsed += 1;
    this.callbacks.onKiChanged?.(Math.round(this.kiEnergy));
    soundEngine.playPowerUp('armor');
    if (this.gameMode !== 'duel_1v1') {
      this.armor = Math.min(100, this.armor + 55);
    }
    this.health = Math.min(100, this.health + (this.gameMode === 'duel_1v1' ? 15 : 30));
    this.callbacks.onHealthChanged(Math.round(this.health), Math.round(this.armor));
    this.spawnSigilRing(this.playerPos.clone().setY(this.playerPos.y - 0.8), '#38bdf8', 9, 440);
    this.callbacks.onPowerUpActive(
      this.gameMode === 'duel_1v1' ? 'NAP TIME (+15 HP)!' : 'NAP TIME SHIELD (+55 ARMOR / +30 HP)!',
      2.6
    );
  }

  public triggerBabyCryingWave() {
    if (!this.isMatchRunning || this.kiEnergy < 45) return;
    this.kiEnergy = Math.max(0, this.kiEnergy - 45);
    this.abilitiesUsed += 1;
    this.punchAnimTimer = 0.36;
    const startedCinematic = this.tryPlayHeroUltimateCinematic({
      title: 'THE BABY — COSMIC TANTRUM',
      subtitle: 'WAAAAAH! Giant cosmic rattle & sonic shockwave!',
      accentColor: '#38bdf8',
      secondaryColor: '#fde047',
      useFist: false,
    });
    this.callbacks.onKiChanged?.(Math.round(this.kiEnergy));
    if (startedCinematic) {
      this.callbacks.onPowerUpActive('COSMIC TANTRUM SHOCKWAVE!', 3.2);
      return;
    }
    soundEngine.playBabyTantrum(true);
    soundEngine.playShockwaveImpact(4.6);
    soundEngine.playCharacterUltimateVoice(this.operator.id, 'super');
    this.screenShake = Math.max(this.screenShake, 1.55);

    this.witchSpells.forEach(s => this.disposeSpellObject(s.mesh));
    this.witchSpells = [];

    const groundY = this.worldSimulator ? this.worldSimulator.getGroundHeightAt(this.playerPos.x, this.playerPos.z) : 0;
    const center = new THREE.Vector3(this.playerPos.x, groundY + 0.25, this.playerPos.z);
    this.worldSimulator?.onHeavyPunchThrown(center, new THREE.Vector3(0, -145, 0), 5.2);
    const forward = new THREE.Vector3();
    this.camera.getWorldDirection(forward);
    this.triggerHeroOmniClip(this.findOmniClipTargetCenter(forward, 24), {
      strikeCount: 12,
      radius: 6.5,
      isSerious: true,
      useFists: true,
    });
    this.spawnSigilRing(center, '#38bdf8', 26, 620);
    this.spawnSigilRing(center.clone().add(new THREE.Vector3(0, 0.8, 0)), '#fde047', 19, 540);

    const dmg = this.quadDamageTimer > 0 ? 1160 : 580;
    this.bots.filter(b => b.isAlive).forEach(bot => {
      if (bot.pos.distanceTo(this.playerPos) <= 28) {
        const push = bot.pos.clone().sub(this.playerPos).setY(0).normalize().multiplyScalar(9);
        bot.pos.add(push);
        const applied = this.damageBot(bot, dmg, true, 'ultimate');
        this.callbacks.onHitmarker(true, applied);
        this.totalDamage += applied;
        this.shotsHit += 1;
      }
    });
    this.callbacks.onPowerUpActive('MEGA CRYING WAVE!', 3.2);
  }

  // =========================================================================
  // ZENITSU AGATSUMA — Thunder Breathing Abilities
  // =========================================================================

  public triggerZenitsuThunderclap() {
    if (!this.isMatchRunning || this.kiEnergy < 20) return;
    this.kiEnergy = Math.max(0, this.kiEnergy - 20);
    this.abilitiesUsed += 1;
    this.punchAnimTimer = 0.3;
    this.callbacks.onKiChanged?.(Math.round(this.kiEnergy));
    soundEngine.playZenitsuThunder(true);
    this.screenShake = Math.max(this.screenShake, 0.95);

    const forward = new THREE.Vector3();
    this.camera.getWorldDirection(forward);
    forward.y = 0;
    if (forward.lengthSq() < 0.001) forward.set(0, 0, -1);
    forward.normalize();

    const startPos = this.playerPos.clone();
    this.movePlayerBySweptStep(forward, 22);

    this.spawnSigilRing(startPos.clone().setY(startPos.y - 1.0), '#facc15', 7, 380);
    this.spawnSigilRing(this.playerPos.clone().setY(this.playerPos.y - 1.0), '#fde047', 12, 440);
    this.worldSimulator?.onHeavyPunchThrown(this.playerPos, forward.clone().multiplyScalar(115), 4.0);

    const dmg = this.quadDamageTimer > 0 ? 680 : 340;
    this.bots.filter(b => b.isAlive).forEach(bot => {
      if (bot.pos.distanceTo(this.playerPos) <= 14 || bot.pos.distanceTo(startPos) <= 12) {
        this.damageBot(bot, dmg, true);
        this.callbacks.onHitmarker(true, dmg);
        this.totalDamage += dmg;
        this.shotsHit += 1;
      }
    });
    this.callbacks.onPowerUpActive('FIRST FORM: THUNDERCLAP & FLASH!', 2.4);
  }

  public triggerZenitsuSixfold() {
    if (!this.isMatchRunning) return;
    this.abilitiesUsed += 1;
    this.punchAnimTimer = 0.28;
    soundEngine.playZenitsuThunder(true);
    this.screenShake = Math.max(this.screenShake, 0.8);

    this.witchSpells.forEach(s => this.disposeSpellObject(s.mesh));
    this.witchSpells = [];

    const dmg = this.quadDamageTimer > 0 ? 540 : 270;
    const targets = this.bots.filter(b => b.isAlive && b.pos.distanceTo(this.playerPos) <= 22).slice(0, 6);
    targets.forEach(bot => {
      this.spawnSkyLightningPillar(bot.pos, '#facc15', 0.75, 420);
      bot.frozenTimer = Math.max(bot.frozenTimer, 2.5);
      this.damageBot(bot, dmg, true);
      this.callbacks.onHitmarker(true, dmg);
      this.totalDamage += dmg;
      this.shotsHit += 1;
    });
    if (targets.length === 0) {
      this.spawnSigilRing(this.playerPos.clone().setY(this.playerPos.y - 0.8), '#facc15', 14, 420);
    }
    this.callbacks.onPowerUpActive('THUNDERCLAP & FLASH: SIXFOLD!', 2.2);
  }

  public triggerZenitsuFlamingDragon() {
    if (!this.isMatchRunning || this.kiEnergy < 45) return;
    this.kiEnergy = Math.max(0, this.kiEnergy - 45);
    this.abilitiesUsed += 1;
    this.punchAnimTimer = 0.36;
    const startedCinematic = this.tryPlayHeroUltimateCinematic({
      title: 'FLAMING THUNDER GOD',
      subtitle: 'Thunder Breathing — Seventh Form!',
      accentColor: '#facc15',
      secondaryColor: '#38bdf8',
      useFist: false,
    });
    this.callbacks.onKiChanged?.(Math.round(this.kiEnergy));
    if (startedCinematic) {
      this.callbacks.onPowerUpActive('SEVENTH FORM: FLAMING THUNDER GOD!', 3.2);
      return;
    }
    soundEngine.playZenitsuThunder(true);
    soundEngine.playShazamThunder();
    soundEngine.playCharacterUltimateVoice(this.operator.id, 'super');
    this.screenShake = Math.max(this.screenShake, 1.5);

    const groundY = this.worldSimulator ? this.worldSimulator.getGroundHeightAt(this.playerPos.x, this.playerPos.z) : 0;
    const center = new THREE.Vector3(this.playerPos.x, groundY, this.playerPos.z);
    this.worldSimulator?.onHeavyPunchThrown(center, new THREE.Vector3(0, -140, 0), 5.0);
    const forward = new THREE.Vector3();
    this.camera.getWorldDirection(forward);
    this.triggerHeroOmniClip(this.findOmniClipTargetCenter(forward, 25), {
      strikeCount: 12,
      radius: 6.5,
      isSerious: true,
      customWaveColor: '#fde047',
    });
    this.spawnSkyLightningPillar(center, '#fde047', 1.8, 600);
    this.spawnSkyLightningPillar(center, '#f97316', 0.9, 540);
    this.spawnSigilRing(center.clone().add(new THREE.Vector3(0, 0.3, 0)), '#facc15', 24, 580);

    const dmg = this.quadDamageTimer > 0 ? 1240 : 620;
    this.bots.filter(b => b.isAlive).forEach(bot => {
      if (bot.pos.distanceTo(this.playerPos) <= 26) {
        const applied = this.damageBot(bot, dmg, true, 'ultimate');
        this.callbacks.onHitmarker(true, applied);
        this.totalDamage += applied;
        this.shotsHit += 1;
      }
    });
    this.callbacks.onPowerUpActive('SEVENTH FORM: FLAMING THUNDER GOD!', 3.2);
  }

  // =========================================================================
  // TANJIRO KAMADO — Water Breathing & Hinokami Kagura Abilities
  // =========================================================================

  public triggerTanjiroWaterWheel() {
    if (!this.isMatchRunning || this.kiEnergy < 20) return;
    this.kiEnergy = Math.max(0, this.kiEnergy - 20);
    this.abilitiesUsed += 1;
    this.punchAnimTimer = 0.28;
    this.callbacks.onKiChanged?.(Math.round(this.kiEnergy));
    soundEngine.playTanjiroBreath(false);
    this.screenShake = Math.max(this.screenShake, 0.8);

    if (this.gameMode !== 'duel_1v1') {
      this.armor = Math.min(100, this.armor + 25);
    }
    this.playerBurnTimer = 0;
    this.callbacks.onHealthChanged(Math.round(this.health), Math.round(this.armor));
    this.witchSpells.forEach(s => this.disposeSpellObject(s.mesh));
    this.witchSpells = [];

    const groundY = this.worldSimulator ? this.worldSimulator.getGroundHeightAt(this.playerPos.x, this.playerPos.z) : 0;
    this.spawnSigilRing(new THREE.Vector3(this.playerPos.x, groundY + 0.3, this.playerPos.z), '#38bdf8', 18, 520);

    const dmg = this.quadDamageTimer > 0 ? 560 : 280;
    this.bots.filter(b => b.isAlive).forEach(bot => {
      if (bot.pos.distanceTo(this.playerPos) <= 18) {
        const applied = this.damageBot(bot, dmg, false, 'skill');
        this.callbacks.onHitmarker(false, applied);
        this.totalDamage += applied;
        this.shotsHit += 1;
      }
    });
    this.callbacks.onPowerUpActive('WATER BREATHING: CONSTANT FLUX!', 2.4);
  }

  public triggerTanjiroHinokamiDash() {
    if (!this.isMatchRunning) return;
    this.abilitiesUsed += 1;
    this.punchAnimTimer = 0.28;
    soundEngine.playTanjiroBreath(true);
    this.screenShake = Math.max(this.screenShake, 0.75);

    const forward = new THREE.Vector3();
    this.camera.getWorldDirection(forward);
    forward.y = 0;
    if (forward.lengthSq() < 0.001) forward.set(0, 0, -1);
    forward.normalize();

    this.spawnSigilRing(this.playerPos.clone().setY(this.playerPos.y - 0.9), '#ef4444', 6, 360);
    this.movePlayerBySweptStep(forward, 16);

    this.spawnSigilRing(this.playerPos.clone().setY(this.playerPos.y - 0.9), '#f97316', 11, 440);
    this.worldSimulator?.onHeavyPunchThrown(this.playerPos, forward.clone().multiplyScalar(105), 3.8);

    const dmg = this.quadDamageTimer > 0 ? 660 : 330;
    this.bots.filter(b => b.isAlive).forEach(bot => {
      if (bot.pos.distanceTo(this.playerPos) <= 14) {
        this.damageBot(bot, dmg, true);
        this.callbacks.onHitmarker(true, dmg);
        this.totalDamage += dmg;
        this.shotsHit += 1;
      }
    });
    this.callbacks.onPowerUpActive('HINOKAMI KAGURA: DANCE!', 2.4);
  }

  public triggerTanjiroSunDragon() {
    if (!this.isMatchRunning || this.kiEnergy < 45) return;
    this.kiEnergy = Math.max(0, this.kiEnergy - 45);
    this.abilitiesUsed += 1;
    this.punchAnimTimer = 0.36;
    this.health = Math.min(100, this.health + 35);
    this.callbacks.onHealthChanged(Math.round(this.health), Math.round(this.armor));
    const startedCinematic = this.tryPlayHeroUltimateCinematic({
      title: 'HINOKAMI KAGURA — SUN DRAGON',
      subtitle: 'Sun Breathing — Dragon Halo Head Dance!',
      accentColor: '#ef4444',
      secondaryColor: '#fbbf24',
      regenColor: '#fbbf24',
      useFist: false,
    });
    this.callbacks.onKiChanged?.(Math.round(this.kiEnergy));
    if (startedCinematic) {
      this.callbacks.onPowerUpActive('SUN HALO DRAGON HEAD DANCE (+35 HP)!', 3.2);
      return;
    }
    soundEngine.playTanjiroBreath(true);
    soundEngine.playShockwaveImpact(4.4);
    soundEngine.playCharacterUltimateVoice(this.operator.id, 'super');
    this.screenShake = Math.max(this.screenShake, 1.4);

    const groundY = this.worldSimulator ? this.worldSimulator.getGroundHeightAt(this.playerPos.x, this.playerPos.z) : 0;
    const center = new THREE.Vector3(this.playerPos.x, groundY, this.playerPos.z);
    this.worldSimulator?.onHeavyPunchThrown(center, new THREE.Vector3(0, -135, 0), 5.0);
    const forward = new THREE.Vector3();
    this.camera.getWorldDirection(forward);
    this.triggerHeroOmniClip(this.findOmniClipTargetCenter(forward, 25), {
      strikeCount: 12,
      radius: 6.4,
      isSerious: true,
      customWaveColor: '#f97316',
    });
    this.spawnSkyLightningPillar(center, '#ef4444', 1.5, 580);
    this.spawnSkyLightningPillar(center, '#f97316', 0.9, 540);
    this.spawnSigilRing(center.clone().add(new THREE.Vector3(0, 0.3, 0)), '#fde047', 23, 560);

    const dmg = this.quadDamageTimer > 0 ? 1200 : 600;
    this.bots.filter(b => b.isAlive).forEach(bot => {
      if (bot.pos.distanceTo(this.playerPos) <= 25) {
        const applied = this.damageBot(bot, dmg, true, 'ultimate');
        this.callbacks.onHitmarker(true, applied);
        this.totalDamage += applied;
        this.shotsHit += 1;
      }
    });
    this.callbacks.onPowerUpActive('SUN HALO DRAGON HEAD DANCE (+35 HP)!', 3.2);
  }

  // =========================================================================
  // MUZAN KIBUTSUJI — Demon King Biokinesis Abilities
  // =========================================================================

  public triggerMuzanWhipStorm() {
    if (!this.isMatchRunning || this.kiEnergy < 20) return;
    this.kiEnergy = Math.max(0, this.kiEnergy - 20);
    this.abilitiesUsed += 1;
    this.punchAnimTimer = 0.3;
    this.callbacks.onKiChanged?.(Math.round(this.kiEnergy));
    soundEngine.playMuzanBlood(true);
    this.screenShake = Math.max(this.screenShake, 0.95);

    const groundY = this.worldSimulator ? this.worldSimulator.getGroundHeightAt(this.playerPos.x, this.playerPos.z) : 0;
    this.spawnSigilRing(new THREE.Vector3(this.playerPos.x, groundY + 0.3, this.playerPos.z), '#f43f5e', 17, 500);

    let hitCount = 0;
    const dmg = this.quadDamageTimer > 0 ? 620 : 310;
    this.bots.filter(b => b.isAlive).forEach(bot => {
      if (bot.pos.distanceTo(this.playerPos) <= 17) {
        hitCount += 1;
        const applied = this.damageBot(bot, dmg, true, 'skill');
        this.callbacks.onHitmarker(true, applied);
        this.totalDamage += applied;
        this.shotsHit += 1;
      }
    });

    const drainHeal = hitCount > 0 ? 30 : 15;
    this.health = Math.min(100, this.health + drainHeal);
    this.callbacks.onHealthChanged(Math.round(this.health), Math.round(this.armor));
    this.callbacks.onPowerUpActive(`BIOKINESIS WHIP STORM (+${drainHeal} HP)!`, 2.6);
  }

  public triggerMuzanBloodStep() {
    if (!this.isMatchRunning) return;
    this.abilitiesUsed += 1;
    soundEngine.playMuzanBlood(false);
    this.screenShake = Math.max(this.screenShake, 0.45);

    const forward = new THREE.Vector3();
    this.camera.getWorldDirection(forward);
    forward.y = 0;
    if (forward.lengthSq() < 0.001) forward.set(0, 0, -1);
    forward.normalize();

    this.spawnSigilRing(this.playerPos.clone().setY(this.playerPos.y - 0.9), '#be123c', 5.5, 340);
    this.movePlayerBySweptStep(forward, 18);

    if (this.gameMode !== 'duel_1v1') {
      this.armor = Math.min(100, this.armor + 35);
    }
    this.callbacks.onHealthChanged(Math.round(this.health), Math.round(this.armor));
    this.spawnSigilRing(this.playerPos.clone().setY(this.playerPos.y - 0.9), '#f43f5e', 7, 380);
    this.callbacks.onPowerUpActive('CRIMSON MIST STEP!', 2.0);
  }

  public triggerMuzanShockwave() {
    if (!this.isMatchRunning || this.kiEnergy < 45) return;
    this.kiEnergy = Math.max(0, this.kiEnergy - 45);
    this.abilitiesUsed += 1;
    this.punchAnimTimer = 0.36;
    const startedCinematic = this.tryPlayHeroUltimateCinematic({
      title: 'DEMON KING BLOOD SHOCKWAVE',
      subtitle: 'Cower before absolute perfection!',
      accentColor: '#dc2626',
      secondaryColor: '#a855f7',
      regenColor: '#f43f5e',
      useFist: false,
    });
    this.callbacks.onKiChanged?.(Math.round(this.kiEnergy));
    if (startedCinematic) {
      this.callbacks.onPowerUpActive('BLACK BLOOD SHOCKWAVE!', 3.4);
      return;
    }
    this.health = Math.min(100, this.health + (this.gameMode === 'duel_1v1' ? 15 : 45));
    if (this.gameMode !== 'duel_1v1') {
      this.armor = Math.min(100, this.armor + 35);
    }
    this.callbacks.onHealthChanged(Math.round(this.health), Math.round(this.armor));
    soundEngine.playMuzanBlood(true);
    soundEngine.playShockwaveImpact(4.5);
    soundEngine.playCharacterUltimateVoice(this.operator.id, 'super');
    this.screenShake = Math.max(this.screenShake, 1.55);

    const groundY = this.worldSimulator ? this.worldSimulator.getGroundHeightAt(this.playerPos.x, this.playerPos.z) : 0;
    const center = new THREE.Vector3(this.playerPos.x, groundY, this.playerPos.z);
    this.worldSimulator?.onHeavyPunchThrown(center, new THREE.Vector3(0, -145, 0), 5.2);
    const forward = new THREE.Vector3();
    this.camera.getWorldDirection(forward);
    this.triggerHeroOmniClip(this.findOmniClipTargetCenter(forward, 26), {
      strikeCount: 12,
      radius: 6.6,
      isSerious: true,
      customWaveColor: '#f43f5e',
    });
    this.spawnSkyLightningPillar(center, '#be123c', 1.7, 580);
    this.spawnSigilRing(center.clone().add(new THREE.Vector3(0, 0.3, 0)), '#f43f5e', 26, 620);

    const dmg = this.quadDamageTimer > 0 ? 1280 : 640;
    this.bots.filter(b => b.isAlive).forEach(bot => {
      if (bot.pos.distanceTo(this.playerPos) <= 27) {
        bot.frozenTimer = Math.max(bot.frozenTimer, 3.0);
        const applied = this.damageBot(bot, dmg, true, 'ultimate');
        this.callbacks.onHitmarker(true, applied);
        this.totalDamage += applied;
        this.shotsHit += 1;
      }
    });
    this.callbacks.onPowerUpActive('BLACK BLOOD SHOCKWAVE!', 3.4);
  }

  // =========================================================================
  // PARAMETERIZED MARVEL / DC / ANIME HERO SIGNATURE SKILL ENGINE (17x3 SKILLS)
  // =========================================================================

  private executeHeroSealAoE(
    cost: number,
    radius: number,
    dmg: number,
    freezeSec: number,
    wipeSpells: boolean,
    healHp: number,
    addArmor: number,
    colorHex: string,
    banner: string,
    audioStyle: 'tech' | 'magic' | 'water' | 'flame' | 'lightning' | 'shadow' | 'impact'
  ) {
    if (!this.isMatchRunning || this.kiEnergy < cost) return;
    this.kiEnergy = Math.max(0, this.kiEnergy - cost);
    this.abilitiesUsed += 1;
    this.punchAnimTimer = 0.3;
    this.callbacks.onKiChanged?.(Math.round(this.kiEnergy));
    const sndStyle =
      audioStyle === 'magic' ? 'cosmic' : audioStyle === 'lightning' ? 'energy' : audioStyle === 'impact' ? 'slash' : audioStyle;
    soundEngine.playHeroSignature(sndStyle, false);
    this.screenShake = Math.max(this.screenShake, 0.9);

    if (wipeSpells) {
      this.witchSpells.forEach(s => this.disposeSpellObject(s.mesh));
      this.witchSpells = [];
    }
    if (healHp > 0 || addArmor > 0) {
      this.health = Math.min(100, this.health + (this.gameMode === 'duel_1v1' ? Math.min(15, healHp) : healHp));
      if (this.gameMode !== 'duel_1v1') {
        this.armor = Math.min(100, this.armor + addArmor);
      }
      this.callbacks.onHealthChanged(Math.round(this.health), Math.round(this.armor));
    }

    const groundY = this.worldSimulator ? this.worldSimulator.getGroundHeightAt(this.playerPos.x, this.playerPos.z) : 0;
    this.spawnSigilRing(new THREE.Vector3(this.playerPos.x, groundY + 0.3, this.playerPos.z), colorHex, radius, 520);
    const forward = new THREE.Vector3();
    this.camera.getWorldDirection(forward);
    if (dmg >= 150) {
      this.triggerHeroOmniClip(this.findOmniClipTargetCenter(forward, radius + 4), {
        strikeCount: 9,
        radius: 5.5,
        customWaveColor: colorHex,
      });
    }

    const finalDmg = Math.round(dmg * (this.quadDamageTimer > 0 ? 2 : 1));
    this.bots.filter(b => b.isAlive).forEach(bot => {
      if (bot.pos.distanceTo(this.playerPos) <= radius) {
        if (freezeSec > 0) bot.frozenTimer = Math.max(bot.frozenTimer, freezeSec);
        if (finalDmg > 0) {
          const applied = this.damageBot(bot, finalDmg, freezeSec > 0, 'skill');
          this.callbacks.onHitmarker(freezeSec > 0, applied);
          this.totalDamage += applied;
          this.shotsHit += 1;
        }
      }
    });
    this.callbacks.onPowerUpActive(banner, 2.5);
  }

  private executeHeroDash(
    dist: number,
    dmg: number,
    addArmor: number,
    healHp: number,
    colorHex: string,
    banner: string,
    audioStyle: 'tech' | 'magic' | 'water' | 'flame' | 'lightning' | 'shadow' | 'impact'
  ) {
    if (!this.isMatchRunning) return;
    this.abilitiesUsed += 1;
    this.punchAnimTimer = 0.28;
    const sndStyle =
      audioStyle === 'magic' ? 'cosmic' : audioStyle === 'lightning' ? 'energy' : audioStyle === 'impact' ? 'slash' : audioStyle;
    soundEngine.playHeroSignature(sndStyle, false);
    this.screenShake = Math.max(this.screenShake, 0.72);

    const forward = new THREE.Vector3();
    this.camera.getWorldDirection(forward);
    forward.y = 0;
    if (forward.lengthSq() < 0.001) forward.set(0, 0, -1);
    forward.normalize();

    this.spawnSigilRing(this.playerPos.clone().setY(this.playerPos.y - 0.9), colorHex, 6, 360);
    this.movePlayerBySweptStep(forward, dist);

    this.speedBoostTimer = Math.max(this.speedBoostTimer, 2.4);
    if (addArmor > 0 || healHp > 0) {
      this.health = Math.min(100, this.health + (this.gameMode === 'duel_1v1' ? Math.min(15, healHp) : healHp));
      if (this.gameMode !== 'duel_1v1') {
        this.armor = Math.min(100, this.armor + addArmor);
      }
      this.callbacks.onHealthChanged(Math.round(this.health), Math.round(this.armor));
    }

    this.spawnSigilRing(this.playerPos.clone().setY(this.playerPos.y - 0.9), colorHex, 11, 440);
    this.worldSimulator?.onHeavyPunchThrown(this.playerPos, forward.clone().multiplyScalar(105), 3.6);
    this.triggerHeroOmniClip(this.findOmniClipTargetCenter(forward, 18), {
      strikeCount: 8,
      radius: 5.2,
      customWaveColor: colorHex,
    });

    if (dmg > 0) {
      const finalDmg = Math.round(dmg * (this.quadDamageTimer > 0 ? 2 : 1));
      this.bots.filter(b => b.isAlive).forEach(bot => {
        if (bot.pos.distanceTo(this.playerPos) <= 14) {
          const applied = this.damageBot(bot, finalDmg, true, 'skill');
          this.callbacks.onHitmarker(true, applied);
          this.totalDamage += applied;
          this.shotsHit += 1;
        }
      });
    }
    this.callbacks.onPowerUpActive(banner, 2.3);
  }

  private executeHeroNova(
    cost: number,
    radius: number,
    dmg: number,
    freezeSec: number,
    healHp: number,
    addArmor: number,
    pillarHex: string,
    ringHex: string,
    banner: string,
    audioStyle: 'tech' | 'magic' | 'water' | 'flame' | 'lightning' | 'shadow' | 'impact'
  ) {
    if (!this.isMatchRunning || this.kiEnergy < cost) return;
    this.kiEnergy = Math.max(0, this.kiEnergy - cost);
    this.abilitiesUsed += 1;
    this.punchAnimTimer = 0.36;
    this.callbacks.onKiChanged?.(Math.round(this.kiEnergy));

    let startedCinematic = false;
    if (
      this.operator.id === 'satoru_gojo' ||
      this.operator.id === 'yuji_itadori' ||
      this.operator.id === 'iron_man' ||
      this.operator.id === 'doctor_strange' ||
      this.operator.id === 'batman' ||
      this.operator.id === 'wonder_woman' ||
      this.operator.id === 'aquaman' ||
      this.operator.id === 'spider_man' ||
      this.operator.id === 'scarlet_witch' ||
      this.operator.id === 'rimuru_tempest' ||
      this.operator.id === 'sung_jinwoo' ||
      this.operator.id === 'naruto_uzumaki' ||
      this.operator.id === 'monkey_d_luffy' ||
      this.operator.id === 'garou_opm' ||
      this.operator.id === 'sasuke_uchiha' ||
      this.operator.id === 'anos_voldigoad' ||
      this.operator.id === 'itachi_uchiha'
    ) {
      const heroMeta: Record<string, { title: string; subtitle: string }> = {
        satoru_gojo: {
          title: banner,
          subtitle: 'Nine ropes... Polarized light... Hollow Purple!',
        },
        yuji_itadori: {
          title: 'BLACK FLASH: SHRINE',
          subtitle: 'Divergent Fist • Malevolent Shrine • Black Flash!',
        },
        iron_man: {
          title: 'PROTON CANNON & UNIBEAM',
          subtitle: 'Maximum Arc Reactor overdrive — firing!',
        },
        doctor_strange: {
          title: 'MIRROR DIMENSION',
          subtitle: 'Crimson Bands of Cyttorak & Eye of Agamotto!',
        },
        batman: {
          title: 'BAT SWARM & BATMOBILE',
          subtitle: 'Pitch-black shadow void & sequential takedown!',
        },
        wonder_woman: {
          title: 'BRACELETS OF SUBMISSION',
          subtitle: 'Lasso of Truth & Zeus-forged shockwave!',
        },
        aquaman: {
          title: 'ATLANTEAN RAGE',
          subtitle: 'Rising maelstrom and tsunami wall!',
        },
        spider_man: {
          title: 'MAXIMUM SPIDER',
          subtitle: 'Iron Spider waldoes & web-storm blitz!',
        },
        scarlet_witch: {
          title: 'REALITY ERASURE',
          subtitle: 'Pure Chaos Hex Dome & prismatic reality wave!',
        },
        rimuru_tempest: {
          title: 'VOID GOD AZATHOTH',
          subtitle: 'Megiddo • Ciel • Beelzebuth • Imaginary Collapse!',
        },
        sung_jinwoo: {
          title: 'SHADOW MONARCH: ARISE',
          subtitle: 'System Extraction • Igris • Beru • 15s Shadow Legion!',
        },
        naruto_uzumaki:
          (this.activeSkinOverrideId || this.operator.selectedSkinId) === 'skin_naruto_shippuden'
            ? {
                title: 'SHADOW CLONE JUTSU',
                subtitle: '8 Clones • Rasengan Barrage • Twin Rasenshuriken!',
              }
            : {
                title: 'KURAMA: NINE-TAILS BIJUU',
                subtitle:
                  (this.activeSkinOverrideId || this.operator.selectedSkinId) === 'skin_naruto_baryon'
                    ? 'Baryon Mode • Nine-Tails Avatar • Tailed Beast Bomb!'
                    : 'Kurama Link • Truth-Seeking Orbs • Bijuu Dama!',
              },
        monkey_d_luffy: {
          title: 'GEAR 5: BAJRANG GUN',
          subtitle: 'Base → Gear 2 → Gear 4 → Drums of Liberation!',
        },
        garou_opm: {
          title: 'COSMIC FEAR: GAMMA RAY BURST',
          subtitle: 'Water Stream Fist • Nuclear Fission • Gamma Ray Burst!',
        },
        sasuke_uchiha: {
          title: "SIX PATHS: INDRA'S ARROW",
          subtitle: "Rinnegan • Complete Susanoo • Kirin • Indra's Arrow!",
        },
        anos_voldigoad: {
          title: 'EGIL GRONE ANGDROA',
          subtitle: 'Demon Circles • Chaotic Eyes • Venuzdonoa • Black Sun!',
        },
        itachi_uchiha: {
          title: 'TSUKUYOMI + TOTSUKA BLADE',
          subtitle: 'Mangekyo Sharingan • Crow Swarm • Amaterasu • Totsuka Seal!',
        },
      };
      const meta = heroMeta[this.operator.id];
      startedCinematic = this.tryPlayHeroUltimateCinematic({
        title: meta.title,
        subtitle: meta.subtitle,
        accentColor: ringHex,
        secondaryColor: pillarHex,
        voiceKey: 'super',
        useFist: false,
      });
    }

    if (startedCinematic) {
      this.callbacks.onPowerUpActive(banner, 3.2);
      return;
    }

    const sndStyle =
      audioStyle === 'magic' ? 'cosmic' : audioStyle === 'lightning' ? 'energy' : audioStyle === 'impact' ? 'slash' : audioStyle;
    soundEngine.playHeroSignature(sndStyle, true);
    soundEngine.playShockwaveImpact(4.6);
    soundEngine.playCharacterUltimateVoice(this.operator.id, 'super');
    this.screenShake = Math.max(this.screenShake, 1.55);

    if (healHp > 0 || addArmor > 0) {
      this.health = Math.min(100, this.health + (this.gameMode === 'duel_1v1' ? Math.min(15, healHp) : healHp));
      if (this.gameMode !== 'duel_1v1') {
        this.armor = Math.min(100, this.armor + addArmor);
      }
      this.callbacks.onHealthChanged(Math.round(this.health), Math.round(this.armor));
    }
    this.witchSpells.forEach(s => this.disposeSpellObject(s.mesh));
    this.witchSpells = [];

    const groundY = this.worldSimulator ? this.worldSimulator.getGroundHeightAt(this.playerPos.x, this.playerPos.z) : 0;
    const center = new THREE.Vector3(this.playerPos.x, groundY, this.playerPos.z);
    this.worldSimulator?.onHeavyPunchThrown(center, new THREE.Vector3(0, -145, 0), 5.2);
    this.spawnSkyLightningPillar(center, pillarHex, 1.6, 580);
    this.spawnSigilRing(center.clone().add(new THREE.Vector3(0, 0.3, 0)), ringHex, radius, 620);
    const forward = new THREE.Vector3();
    this.camera.getWorldDirection(forward);
    this.triggerHeroOmniClip(this.findOmniClipTargetCenter(forward, radius + 4), {
      strikeCount: 13,
      radius: 6.8,
      isSerious: true,
      customWaveColor: ringHex,
      customFistColor: pillarHex,
    });

    const finalDmg = Math.round(dmg * (this.quadDamageTimer > 0 ? 2 : 1));
    this.bots.filter(b => b.isAlive).forEach(bot => {
      if (bot.pos.distanceTo(this.playerPos) <= radius) {
        if (freezeSec > 0) bot.frozenTimer = Math.max(bot.frozenTimer, freezeSec);
        const applied = this.damageBot(bot, finalDmg, true, 'ultimate');
        this.callbacks.onHitmarker(true, applied);
        this.totalDamage += applied;
        this.shotsHit += 1;
      }
    });
    this.callbacks.onPowerUpActive(banner, 3.2);
  }

  // Marvel Heroes
  public triggerIronMissiles() { this.executeHeroSealAoE(20, 20, 320, 0, true, 0, 15, '#ef4444', 'JERICHO MICRO-MISSILE SALVO!', 'tech'); }
  public triggerIronNanoShield() { this.executeHeroSealAoE(0, 10, 80, 0, true, 20, 50, '#38bdf8', 'BLEEDING EDGE NANO SHIELD (+50 ARMOR)!', 'tech'); }
  public triggerIronUnibeam() { this.executeHeroNova(45, 26, 620, 0, 0, 25, '#38bdf8', '#ef4444', 'MARK 85 ARC UNIBEAM!', 'tech'); }

  public triggerSpiderWebBomb() { this.executeHeroSealAoE(20, 18, 220, 3.8, true, 0, 15, '#f8fafc', 'WEB SNARE BOMB (LOCKED 3.8S)!', 'impact'); }
  public triggerSpiderZip() { this.executeHeroDash(20, 260, 20, 0, '#ef4444', 'IRON SPIDER WEB ZIP!', 'tech'); }
  public triggerSpiderOverload() { this.executeHeroNova(45, 24, 580, 2.5, 25, 30, '#ef4444', '#fbbf24', 'INSTANT KILL: ARACHNID SURGE!', 'impact'); }

  public triggerStrangeMirrorSeal() { this.executeHeroSealAoE(20, 20, 240, 4.0, true, 0, 20, '#f97316', 'MIRROR DIMENSION SEAL!', 'magic'); }
  public triggerStrangePortal() { this.executeHeroDash(20, 240, 25, 15, '#fb923c', 'SLING RING PORTAL WARP!', 'magic'); }
  public triggerStrangeVishanti() { this.executeHeroNova(45, 27, 640, 2.0, 25, 25, '#f97316', '#10b981', 'BOLTS OF BALTHAKK & VISHANTI!', 'magic'); }

  public triggerWandaRealityWarp() { this.executeHeroSealAoE(20, 20, 290, 3.5, true, 0, 15, '#f43f5e', 'CHAOS REALITY HEX WARP!', 'magic'); }
  public triggerWandaTelekinesis() { this.executeHeroDash(18, 300, 25, 15, '#e11d48', 'SCARLET TELEKINETIC BLINK!', 'magic'); }
  public triggerWandaChaosNova() { this.executeHeroNova(45, 28, 660, 2.5, 30, 25, '#be123c', '#f43f5e', 'SCARLET WITCH CHAOS NOVA!', 'magic'); }

  // DC Heroes
  public triggerBatmanSmoke() { this.executeHeroSealAoE(15, 18, 210, 3.2, true, 0, 35, '#94a3b8', 'CRYO-SMOKE PELLET (+35 ARMOR)!', 'tech'); }
  public triggerBatmanGrapnel() { this.executeHeroDash(18, 260, 20, 0, '#fbbf24', 'BAT-GRAPNEL ZIP STRIKE!', 'tech'); }
  public triggerBatmanHellbat() { this.executeHeroNova(45, 24, 600, 1.5, 25, 45, '#ef4444', '#fbbf24', 'HELLBAT APOKOLIPS OVERDRIVE!', 'impact'); }

  public triggerWwBracelets() { this.executeHeroSealAoE(20, 19, 310, 1.5, true, 0, 45, '#fde047', 'AEGIS BRACELET CLASH (+45 ARMOR)!', 'impact'); }
  public triggerWwLasso() { this.executeHeroDash(18, 290, 20, 10, '#facc15', 'LASSO OF TRUTH CHARGE!', 'impact'); }
  public triggerWwGodstrike() { this.executeHeroNova(45, 26, 630, 2.0, 30, 30, '#fde047', '#ef4444', 'GODKILLER THUNDERWAVE!', 'lightning'); }

  public triggerAquamanTidal() { this.executeHeroSealAoE(20, 20, 280, 2.5, true, 20, 20, '#06b6d4', 'POSEIDON TIDAL VORTEX!', 'water'); }
  public triggerAquamanSurge() { this.executeHeroDash(18, 280, 25, 10, '#38bdf8', 'ATLANTEAN HYDRO SURGE!', 'water'); }
  public triggerAquamanKraken() { this.executeHeroNova(45, 26, 620, 2.5, 25, 30, '#06b6d4', '#fbbf24', 'KARATHEN OCEAN TEMPEST!', 'water'); }

  // Anime Legends
  public triggerRimuruBeelzebuth() { this.executeHeroSealAoE(20, 22, 320, 2.5, true, 35, 30, '#38bdf8', 'GLUTTONOUS KING BEELZEBUTH (+35 HP)!', 'magic'); }
  public triggerRimuruStorm() { this.executeHeroDash(20, 300, 25, 15, '#7dd3fc', 'SPATIAL MOTION + STORM!', 'magic'); }
  public triggerRimuruAzathoth() { this.executeHeroNova(45, 29, 690, 3.0, 40, 35, '#a855f7', '#38bdf8', 'VOID GOD AZATHOTH (+40 HP)!', 'magic'); }

  public triggerJinwooRulers() { this.executeHeroSealAoE(20, 20, 310, 3.0, true, 0, 25, '#a855f7', "RULER'S AUTHORITY TELEKINESIS!", 'shadow'); }
  public triggerJinwooExchange() { this.executeHeroDash(22, 330, 25, 15, '#9333ea', 'SHADOW EXCHANGE BLITZ!', 'shadow'); }
  public triggerJinwooArise() { this.executeHeroNova(45, 28, 670, 2.5, 35, 35, '#9333ea', '#c084fc', 'ARISE: SHADOW MONARCH LEGION!', 'shadow'); }

  public triggerNarutoRasenshuriken() { this.executeHeroSealAoE(20, 21, 340, 1.5, true, 0, 20, '#f97316', 'SAGE ART: LAVA RASENSHURIKEN!', 'flame'); }
  public triggerNarutoBlitz() { this.executeHeroDash(20, 320, 25, 20, '#facc15', 'KURAMA CHAKRA BLITZ!', 'lightning'); }
  public triggerNarutoBijuu() { this.executeHeroNova(45, 29, 680, 2.0, 40, 35, '#f97316', '#fde047', 'SIX PATHS: ULTRA-BIG BALL BIJUU!', 'flame'); }

  public triggerLuffyRedRoc() { this.executeHeroSealAoE(20, 19, 350, 1.5, true, 0, 25, '#ef4444', 'GUM-GUM RED ROC!', 'flame'); }
  public triggerLuffyCulverin() { this.executeHeroDash(20, 310, 25, 15, '#f8fafc', 'SNAKEMAN JET CULVERIN!', 'impact'); }
  public triggerLuffyBajrang() { this.executeHeroNova(45, 28, 700, 2.5, 35, 35, '#f8fafc', '#fbbf24', 'GEAR 5: BAJRANG GUN!', 'impact'); }

  public triggerGojoRed() { this.executeHeroSealAoE(20, 21, 340, 2.0, true, 0, 25, '#ef4444', 'CURSED TECHNIQUE REVERSAL: RED!', 'magic'); }
  public triggerGojoInfinity() {
    if (this.gameMode === 'duel_1v1') {
      this.callbacks.onPowerUpActive('INFINITY DOES NOT WORK IN 1v1 DUEL!', 2.2);
      return;
    }
    this.executeHeroSealAoE(0, 12, 120, 2.5, true, 25, 65, '#38bdf8', 'LIMITLESS INFINITY BARRIER (+65 ARMOR)!', 'magic');
  }
  public triggerGojoPurple() { this.executeHeroNova(45, 30, 740, 3.0, 25, 30, '#a855f7', '#38bdf8', 'HOLLOW TECHNIQUE: PURPLE!', 'magic'); }

  public triggerYujiBlackFlash() {
    this.executeHeroSealAoE(20, 18, 360, 2.0, true, 20, 20, '#f43f5e', 'AWAKENED BLACK FLASH (SPARK OF BLACK)!', 'impact');
    soundEngine.playUltimateExplosion(0.95, 'thunder', 0.9);
    const groundY = this.worldSimulator ? this.worldSimulator.getGroundHeightAt(this.playerPos.x, this.playerPos.z) : 0;
    this.worldSimulator?.triggerCinematicCraterStomp(new THREE.Vector3(this.playerPos.x, groundY, this.playerPos.z), 9.0, 1.15, '#f43f5e');
  }
  public triggerYujiStep() { this.executeHeroDash(20, 310, 25, 15, '#38bdf8', 'CURSED FLASH STEP!', 'impact'); }
  public triggerYujiShrine() { this.executeHeroNova(45, 27, 660, 2.5, 30, 30, '#be123c', '#f43f5e', 'DOMAIN EXPANSION: MALEVOLENT SHRINE!', 'shadow'); }

  public triggerGarouFajin() { this.executeHeroSealAoE(20, 21, 340, 1.8, true, 0, 25, '#38bdf8', 'EXTREME FA JIN SHOCKWAVE!', 'impact'); }
  public triggerGarouDash() { this.executeHeroDash(22, 330, 25, 15, '#a855f7', 'AWAKENED CONSTELLATION DASH!', 'shadow'); }
  public triggerGarouGamma() { this.executeHeroNova(45, 29, 710, 2.5, 30, 35, '#a855f7', '#38bdf8', 'COSMIC FEAR: GAMMA RAY BURST!', 'magic'); }

  public triggerAnosEyes() { this.executeHeroSealAoE(20, 22, 350, 4.0, true, 30, 30, '#9333ea', 'CHAOTIC EYES OF DESTRUCTION (WIPED SPELLS)!', 'shadow'); }
  public triggerAnosVenuzdonoa() { this.executeHeroDash(22, 360, 30, 20, '#dc2626', 'ABOLISHER OF REASON: VENUZDONOA!', 'shadow'); }
  public triggerAnosEgil() { this.executeHeroNova(45, 30, 750, 3.0, 40, 40, '#9333ea', '#ef4444', 'EGIL GRONE ANGDROA (+40 HP)!', 'flame'); }

  public triggerItachiAmaterasu() { this.executeHeroSealAoE(20, 20, 330, 2.5, true, 20, 20, '#ef4444', 'AMATERASU: INEXTINGUISHABLE BLACK FLAME!', 'flame'); }
  public triggerItachiCrows() { this.executeHeroDash(20, 280, 30, 20, '#be123c', 'EPHEMERAL CROW CLONE WARP!', 'shadow'); }
  public triggerItachiTsukuyomi() { this.executeHeroNova(45, 28, 670, 4.2, 35, 35, '#dc2626', '#fb923c', 'TSUKUYOMI + TOTSUKA BLADE!', 'shadow'); }

  public triggerSasukeKirin() { this.executeHeroSealAoE(20, 21, 340, 2.5, true, 0, 20, '#38bdf8', 'LIGHTNING RELEASE: KIRIN!', 'lightning'); }
  public triggerSasukeWarp() { this.executeHeroDash(22, 320, 30, 15, '#818cf8', 'RINNEGAN AMENOTEJIKARA!', 'shadow'); }
  public triggerSasukeIndra() { this.executeHeroNova(45, 29, 700, 2.5, 30, 35, '#818cf8', '#38bdf8', "SIX PATHS: INDRA'S ARROW!", 'lightning'); }

  public triggerAbility(type: 'special' | 'super' | 'charge' | 'teleport') {
    if (!this.isMatchRunning) return;
    const isSaitama = this.operator.id === 'saitama';
    const isGoku = this.operator.id === 'son_goku';
    const isSuperman = this.operator.id === 'superman';
    const isMaxwell = this.operator.id === 'maxwell_shodron';
    const isKing = this.operator.id === 'king_opm';
    const isFlash = this.operator.id === 'the_flash';
    const isLantern = this.operator.id === 'green_lantern';
    const isShazam = this.operator.id === 'shazam_champion';
    const isThor = this.operator.id === 'thor_odinson';
    const isSilvester = this.operator.id === 'silvester_jais';
    const isDre = this.operator.id === 'dre_titan';
    const isTruth = this.operator.id === 'the_truth';
    const isHeiliea = this.operator.id === 'heiliea_valkyrie';
    const isBaby = this.operator.id === 'the_baby';
    const isZenitsu = this.operator.id === 'zenitsu_agatsuma';
    const isTanjiro = this.operator.id === 'tanjiro_kamado';
    const isMuzan = this.operator.id === 'muzan_kibutsuji';

    if (type === 'charge') {
      this.isKiCharging = true;
      soundEngine.playKiCharge(true);
      return;
    }

    const heroSkillRouter: Record<string, { teleport: () => void; special: () => void; super: () => void }> = {
      iron_man: { teleport: () => this.triggerIronNanoShield(), special: () => this.triggerIronMissiles(), super: () => this.triggerIronUnibeam() },
      spider_man: { teleport: () => this.triggerSpiderZip(), special: () => this.triggerSpiderWebBomb(), super: () => this.triggerSpiderOverload() },
      doctor_strange: { teleport: () => this.triggerStrangePortal(), special: () => this.triggerStrangeMirrorSeal(), super: () => this.triggerStrangeVishanti() },
      scarlet_witch: { teleport: () => this.triggerWandaTelekinesis(), special: () => this.triggerWandaRealityWarp(), super: () => this.triggerWandaChaosNova() },
      batman: { teleport: () => this.triggerBatmanGrapnel(), special: () => this.triggerBatmanSmoke(), super: () => this.triggerBatmanHellbat() },
      wonder_woman: { teleport: () => this.triggerWwLasso(), special: () => this.triggerWwBracelets(), super: () => this.triggerWwGodstrike() },
      aquaman: { teleport: () => this.triggerAquamanSurge(), special: () => this.triggerAquamanTidal(), super: () => this.triggerAquamanKraken() },
      rimuru_tempest: { teleport: () => this.triggerRimuruStorm(), special: () => this.triggerRimuruBeelzebuth(), super: () => this.triggerRimuruAzathoth() },
      sung_jinwoo: { teleport: () => this.triggerJinwooExchange(), special: () => this.triggerJinwooRulers(), super: () => this.triggerJinwooArise() },
      naruto_uzumaki: { teleport: () => this.triggerNarutoBlitz(), special: () => this.triggerNarutoRasenshuriken(), super: () => this.triggerNarutoBijuu() },
      monkey_d_luffy: { teleport: () => this.triggerLuffyCulverin(), special: () => this.triggerLuffyRedRoc(), super: () => this.triggerLuffyBajrang() },
      satoru_gojo: { teleport: () => this.triggerGojoInfinity(), special: () => this.triggerGojoRed(), super: () => this.triggerGojoPurple() },
      yuji_itadori: { teleport: () => this.triggerYujiStep(), special: () => this.triggerYujiBlackFlash(), super: () => this.triggerYujiShrine() },
      garou_opm: { teleport: () => this.triggerGarouDash(), special: () => this.triggerGarouFajin(), super: () => this.triggerGarouGamma() },
      anos_voldigoad: { teleport: () => this.triggerAnosVenuzdonoa(), special: () => this.triggerAnosEyes(), super: () => this.triggerAnosEgil() },
      itachi_uchiha: { teleport: () => this.triggerItachiCrows(), special: () => this.triggerItachiAmaterasu(), super: () => this.triggerItachiTsukuyomi() },
      sasuke_uchiha: { teleport: () => this.triggerSasukeWarp(), special: () => this.triggerSasukeKirin(), super: () => this.triggerSasukeIndra() },
    };
    const routedHero = heroSkillRouter[this.operator.id];
    if (routedHero) {
      routedHero[type]();
      return;
    }

    if (type === 'teleport') {
      if (isSuperman) {
        this.triggerSuperSpeedDash();
        return;
      }
      if (isMaxwell) {
        this.triggerArcaneBlink();
        return;
      }
      if (isKing) {
        this.triggerKingSaitamaAssist();
        return;
      }
      if (isFlash) {
        this.triggerFlashPhase();
        return;
      }
      if (isLantern) {
        this.triggerLanternShield();
        return;
      }
      if (isShazam) {
        this.triggerSuperSpeedDash();
        return;
      }
      if (isThor) {
        this.triggerThorHammerThrow();
        return;
      }
      if (isSilvester) {
        this.triggerSilvesterTachyonStep();
        return;
      }
      if (isDre) {
        this.triggerDreSubStep();
        return;
      }
      if (isTruth) {
        this.triggerTruthVeilShift();
        return;
      }
      if (isHeiliea) {
        this.triggerHeilieaSeraphHeal();
        return;
      }
      if (isBaby) {
        this.triggerBabyCrawlZoom();
        return;
      }
      if (isZenitsu) {
        this.triggerZenitsuSixfold();
        return;
      }
      if (isTanjiro) {
        this.triggerTanjiroHinokamiDash();
        return;
      }
      if (isMuzan) {
        this.triggerMuzanBloodStep();
        return;
      }
      this.abilitiesUsed += 1;
      if (isGoku) {
        soundEngine.playQuickComms('Instant Transmission!');
        const dir = new THREE.Vector3();
        this.camera.getWorldDirection(dir);
        this.movePlayerBySweptStep(dir, 12);
        this.screenShake = 0.35;
      } else if (isSaitama) {
        soundEngine.playQuickComms('Sidestep.');
        const dir = new THREE.Vector3();
        this.camera.getWorldDirection(dir);
        this.movePlayerBySweptStep(dir, 14);
        this.screenShake = 0.4;
      } else {
        const dir = new THREE.Vector3();
        this.camera.getWorldDirection(dir);
        this.movePlayerBySweptStep(dir, 8);
        this.screenShake = 0.25;
      }
      return;
    }

    if (type === 'special') {
      if (isSuperman) {
        this.triggerSuperBreath();
        return;
      }
      if (isMaxwell) {
        this.triggerChronoStasis();
        return;
      }
      if (isKing) {
        this.triggerKingEngine();
        return;
      }
      if (isFlash) {
        this.triggerFlashVortex();
        return;
      }
      if (isLantern) {
        this.triggerLanternConstruct();
        return;
      }
      if (isShazam) {
        this.triggerShazamBolt();
        return;
      }
      if (isThor) {
        this.triggerThorThunderSlam();
        return;
      }
      if (isSilvester) {
        this.triggerSilvesterTimeFreeze();
        return;
      }
      if (isDre) {
        this.triggerDreBassDrop();
        return;
      }
      if (isTruth) {
        this.triggerTruthSeal();
        return;
      }
      if (isHeiliea) {
        this.triggerHeilieaStarfall();
        return;
      }
      if (isBaby) {
        this.triggerBabyTantrum();
        return;
      }
      if (isZenitsu) {
        this.triggerZenitsuThunderclap();
        return;
      }
      if (isTanjiro) {
        this.triggerTanjiroWaterWheel();
        return;
      }
      if (isMuzan) {
        this.triggerMuzanWhipStorm();
        return;
      }
      if (isGoku) {
        this.triggerKamehameha();
        return;
      }
      if (this.kiEnergy < 30) return;
      this.kiEnergy -= 30;
      this.abilitiesUsed += 1;
      this.callbacks.onKiChanged?.(Math.round(this.kiEnergy));

      if (isSaitama) {
        // Terra 1–5 Distinct Consecutive / Special Strike Combos
        const tier = this.getSaitamaTerraTier();
        this.screenShake = 1.0 + tier * 0.18;
        soundEngine.playGunshot('fist', true);
        const forward = new THREE.Vector3();
        this.camera.getWorldDirection(forward);

        this.worldSimulator?.onHeavyPunchThrown(
          this.playerPos.clone().addScaledVector(forward, 3.5),
          forward.clone().multiplyScalar(88 * (1 + tier * 0.25)),
          3.4 * (1 + tier * 0.22)
        );

        soundEngine.playCharacterUltimateVoice('saitama', 'special');
        const hits = 4 + tier;
        for (let i = 0; i < hits; i++) {
          setTimeout(() => {
            soundEngine.playGunshot('fist', true);
          }, i * 65);
        }

        const terraSpecialLabels = [
          'CONSECUTIVE NORMAL PUNCHES',
          'TERRA 1: GRAVITY PALM BARRAGE',
          'TERRA 2: COSMIC VORTEX FLURRY',
          'TERRA 3: ORBITAL CRUST LAUNCH',
          'TERRA 4: TWIN STAR-SPLITTER COMBO',
          'TERRA 5 NOVA: LIMITLESS BARRAGE',
        ];
        const specialColors = ['#f59e0b', '#fbbf24', '#38bdf8', '#a855f7', '#ef4444', '#ffffff'];
        this.spawnSigilRing(
          this.playerPos.clone().addScaledVector(forward, 2.2),
          specialColors[tier],
          9 + tier * 2.2,
          420
        );
        // Omni-Directional Consecutive Punches Clip around target!
        this.triggerHeroOmniClip(this.findOmniClipTargetCenter(forward, 24), {
          strikeCount: 10 + Math.min(4, tier),
          radius: 5.8 + tier * 0.45,
          isSerious: tier >= 2,
          useFists: true,
        });
        this.callbacks.onPowerUpActive(terraSpecialLabels[tier], 2.0);

        const dmg = [260, 380, 540, 760, 1080, 1650][tier];
        const range = 20 + tier * 3.5;
        this.bots.filter(b => b.isAlive).forEach(bot => {
          const toBot = bot.pos.clone().sub(this.playerPos);
          if (toBot.length() < range && forward.angleTo(toBot) < 0.78) {
            if (tier === 3) {
              // Terra 3 Orbital Crust Flip launches rivals high into low gravity
              bot.pos.y += 6.5;
            }
            this.damageBot(bot, dmg, tier >= 3);
            this.callbacks.onHitmarker(true, dmg);
            this.totalDamage += dmg;
            this.shotsHit += 1;
          }
        });
      } else {
        // Tactical Frag / Drone
        soundEngine.playAnnouncer('quad_damage');
        const forward = new THREE.Vector3();
        this.camera.getWorldDirection(forward);
        this.worldSimulator?.onHeavyPunchThrown(
          this.playerPos.clone().addScaledVector(forward, 5.0),
          forward.clone().multiplyScalar(92),
          3.2
        );
        this.bots.filter(b => b.isAlive).forEach(bot => {
          if (bot.pos.distanceTo(this.playerPos) < 20) {
            this.damageBot(bot, 180, false);
            this.totalDamage += 180;
            this.shotsHit += 1;
          }
        });
      }
      return;
    }

    if (type === 'super') {
      if (isSuperman) {
        this.triggerThermalOverload();
        return;
      }
      if (isMaxwell) {
        this.triggerArcaneNova();
        return;
      }
      if (isKing) {
        this.triggerKingHellfire();
        return;
      }
      if (isFlash) {
        this.triggerFlashUltimate();
        return;
      }
      if (isLantern) {
        this.triggerLanternBeam();
        return;
      }
      if (isShazam) {
        this.triggerShazamUltimate();
        return;
      }
      if (isThor) {
        this.triggerThorBifrost();
        return;
      }
      if (isSilvester) {
        this.triggerSilvesterOmegaApocalypse();
        return;
      }
      if (isDre) {
        this.triggerDreOmegaMixtape();
        return;
      }
      if (isTruth) {
        this.triggerTruthAbsolute();
        return;
      }
      if (isHeiliea) {
        this.triggerHeilieaCelestialNova();
        return;
      }
      if (isBaby) {
        this.triggerBabyCryingWave();
        return;
      }
      if (isZenitsu) {
        this.triggerZenitsuFlamingDragon();
        return;
      }
      if (isTanjiro) {
        this.triggerTanjiroSunDragon();
        return;
      }
      if (isMuzan) {
        this.triggerMuzanShockwave();
        return;
      }
      if (this.kiEnergy < 70) return;
      this.kiEnergy -= 70;
      this.abilitiesUsed += 1;
      this.callbacks.onKiChanged?.(Math.round(this.kiEnergy));

      if (isGoku) {
        if (this.tryTriggerDuelClashOnUlt('#facc15')) return;
        // Super Saiyan Awakening — launch 10s cinematic destroying 3-4 surrounding enemies!
        this.quadDamageTimer = 20;
        this.speedBoostTimer = 20;
        this.startUltimateCinematic({
          title: 'SUPER SAIYAN AWAKENING',
          subtitle: 'Aaaah! This is... Super Saiyan Awakening!',
          accentColor: '#facc15',
          secondaryColor: '#38bdf8',
          regenColor: '#34d399',
          voiceKey: 'super',
          tier: 0,
          useFist: true,
        });
      } else if (isSaitama) {
        // Serious Punch / Terra 1-5 Nova Signature 10-Second Cinematic Sequence!
        const tier = this.getSaitamaTerraTier();
        const terraSuperLabels = [
          'SERIOUS SERIES: SERIOUS PUNCH',
          'TERRA 1: GRAVITY SHOCKWAVE',
          'TERRA 2: SERIOUS SNEEZE OBLITERATION',
          'TERRA 3: SERIOUS TABLE FLIP',
          'TERRA 4: OMNI-DIRECTIONAL SERIOUS PUNCH',
          'TERRA 5 NOVA: SUPERNOVA ERASURE',
        ];
        const terraSubtitles = [
          'Killer Move: Serious Series... Serious Punch!',
          'Limiter Broken! Terra... Serious Punch!',
          'Serious Propellant... Serious Blast!',
          'Serious Series... Serious Table Flip!',
          'Omni-Directional... Serious Punch!',
          'Supernova Erasure... Serious Punch!',
        ];
        const superColors = ['#ef4444', '#fbbf24', '#38bdf8', '#a855f7', '#fb7185', '#fde047'];
        if (this.tryTriggerDuelClashOnUlt(superColors[tier])) return;

        if (tier >= 5) {
          for (let i = this.witchSpells.length - 1; i >= 0; i--) {
            if (this.witchSpells[i].pos.distanceTo(this.playerPos) < 30) {
              this.disposeSpellObject(this.witchSpells[i].mesh);
              this.witchSpells.splice(i, 1);
            }
          }
        }

        this.saitamaUltimateFaceTimer = Math.max(this.saitamaUltimateFaceTimer, 10.5);
        this.startUltimateCinematic({
          title: terraSuperLabels[tier],
          subtitle: terraSubtitles[tier],
          accentColor: superColors[tier],
          secondaryColor: '#fde047',
          regenColor: '#34d399',
          voiceKey: `tier${tier}`,
          tier,
          useFist: true,
        });
      } else if (
        this.operator.id === 'spectre_neon' ||
        this.operator.id === 'vanguard_recon' ||
        this.operator.id === 'reaper_apex'
      ) {
        const batch5Meta: Record<string, { title: string; subtitle: string; accent: string; secondary: string }> = {
          spectre_neon: {
            title: 'SPECTRE — ZERO TRACE OVERDRIVE',
            subtitle: 'Digital ghost clones & neon EMP collapse!',
            accent: '#ec4899',
            secondary: '#06b6d4',
          },
          vanguard_recon: {
            title: 'VANGUARD — ARCTIC WHITEOUT',
            subtitle: 'Sonar radar lock & glacial ice-spike vortex!',
            accent: '#0ea5e9',
            secondary: '#e0f2fe',
          },
          reaper_apex: {
            title: 'REAPER-T7 — EXTERMINATION PROTOCOL',
            subtitle: 'Twin rail-turrets & orbital plasma barrage!',
            accent: '#ef4444',
            secondary: '#f97316',
          },
        };
        const meta = batch5Meta[this.operator.id];
        if (this.tryTriggerDuelClashOnUlt(meta.accent)) return;
        this.quadDamageTimer = 20;
        if (this.gameMode !== 'duel_1v1') {
          this.armor = 100;
          this.health = 100;
          this.callbacks.onHealthChanged(this.health, this.armor);
        }
        this.startUltimateCinematic({
          title: meta.title,
          subtitle: meta.subtitle,
          accentColor: meta.accent,
          secondaryColor: meta.secondary,
          regenColor: '#34d399',
          voiceKey: 'super',
          tier: 0,
          useFist: false,
        });
      } else {
        const accentHex =
          this.operator.skins[0]?.auraColor || this.operator.skins[0]?.visorColor || '#38bdf8';
        if (this.tryTriggerDuelClashOnUlt(accentHex)) return;
        // Unfinished heroes outside Batch 1 run a clean instant overdrive attack (no Saitama cutscene clone)
        this.quadDamageTimer = 20;
        if (this.gameMode !== 'duel_1v1') {
          this.armor = 100;
          this.health = 100;
          this.callbacks.onHealthChanged(this.health, this.armor);
        }
        soundEngine.playShockwaveImpact(4.2);
        soundEngine.playUltimateExplosion(1.05, 'plasma');
        this.screenShake = Math.max(this.screenShake, 1.15);
        const groundY = this.worldSimulator
          ? this.worldSimulator.getGroundHeightAt(this.playerPos.x, this.playerPos.z)
          : 0;
        const center = new THREE.Vector3(this.playerPos.x, groundY, this.playerPos.z);
        this.spawnSigilRing(center.clone().add(new THREE.Vector3(0, 0.3, 0)), accentHex, 16, 560);
        this.triggerFlowingAura(this.activeSkinOverrideId || this.operator.selectedSkinId, accentHex, 3.2);
        const dmg = 260;
        this.bots.filter(b => b.isAlive).forEach(bot => {
          if (bot.pos.distanceTo(this.playerPos) <= 18) {
            const applied = this.damageBot(bot, dmg, true, 'ultimate');
            this.callbacks.onHitmarker(true, applied);
            this.totalDamage += applied;
            this.shotsHit += 1;
          }
        });
        this.callbacks.onPowerUpActive(
          `${this.operator.name.toUpperCase()} — OVERDRIVE!`,
          2.6
        );
      }
    }
  }

  public stopKiCharging() {
    this.isKiCharging = false;
    soundEngine.playKiCharge(false);
  }

  public buildEndOfMatchStats(isPlayerWinner: boolean): EndOfMatchStats {
    const matchDuration = Math.round((Date.now() - this.matchStartTime) / 1000);
    const accuracy = this.shotsFired > 0 ? Math.round((this.shotsHit / this.shotsFired) * 100) : (this.kills > 0 ? 74 : 0);
    const headshotPct = this.kills > 0 ? Math.round((this.headshots / this.kills) * 100) : 0;
    const kd = this.deaths > 0 ? (this.kills / this.deaths).toFixed(2) : this.kills.toFixed(2);
    const playerScore = this.kills * 125 + this.headshots * 50 + Math.floor(this.totalDamage * 0.25);

    const isSaitama = this.operator.id === 'saitama';
    const isGoku = this.operator.id === 'son_goku';
    const isSuperman = this.operator.id === 'superman';
    const isMaxwell = this.operator.id === 'maxwell_shodron';
    const isKing = this.operator.id === 'king_opm';
    const isFlash = this.operator.id === 'the_flash';
    const isLantern = this.operator.id === 'green_lantern';
    const isShazam = this.operator.id === 'shazam_champion';
    const isThor = this.operator.id === 'thor_odinson';
    const isSilvester = this.operator.id === 'silvester_jais';
    const isDre = this.operator.id === 'dre_titan';
    const isTruth = this.operator.id === 'the_truth';
    const isHeiliea = this.operator.id === 'heiliea_valkyrie';
    const isBaby = this.operator.id === 'the_baby';
    const isZenitsu = this.operator.id === 'zenitsu_agatsuma';
    const isTanjiro = this.operator.id === 'tanjiro_kamado';
    const isMuzan = this.operator.id === 'muzan_kibutsuji';

    const list: CombatantScore[] = [
      {
        id: 'player',
        name: this.operatorName,
        isPlayer: true,
        team: 'blue',
        kills: this.kills,
        deaths: this.deaths,
        score: playerScore,
        ping: 24,
      },
      ...this.bots.map(b => ({
        id: b.id,
        name: b.name,
        isPlayer: false,
        team: b.team,
        kills: b.kills,
        deaths: b.deaths,
        score: b.kills * 100,
        ping: Math.floor(Math.random() * 20 + 25),
      }))
    ];
    list.sort((a, b) => b.score - a.score);

    const topCombatant = list[0] || list[0];
    const isPlayerMvp = topCombatant.isPlayer;

    const NEW_MVP_META: Record<string, { title: string; quote: string; awardTitle: string; awardCat: string; awardDesc: string }> = {
      iron_man: { title: 'GENIUS ARMORER', quote: '"I am Iron Man. Jarvis, log another clean victory."', awardTitle: 'ARC REACTOR UNIBEAM', awardCat: 'MARVEL', awardDesc: 'Dominated with Nano Shields and Mark 85 Unibeams.' },
      spider_man: { title: 'FRIENDLY NEIGHBORHOOD', quote: '"My Spider-Sense never misses! Anyone else sticky?"', awardTitle: 'INSTANT KILL', awardCat: 'MARVEL', awardDesc: 'Outmaneuvered the arena with Iron Spider Web Zips.' },
      doctor_strange: { title: 'SORCERER SUPREME', quote: '"In every universe, the Sorcerer Supreme prevails."', awardTitle: 'VISHANTI MYSTIC', awardCat: 'MARVEL', awardDesc: 'Locked targets inside the Mirror Dimension.' },
      scarlet_witch: { title: 'SCARLET WITCH', quote: '"Chaos bends to my will—no more threats."', awardTitle: 'CHAOS HEX', awardCat: 'MARVEL', awardDesc: 'Unleashed Darkhold Reality Warps across the lobby.' },
      batman: { title: 'DARK KNIGHT', quote: '"I am vengeance. I am the night. I had prep time."', awardTitle: 'HELLBAT FURY', awardCat: 'DC COMICS', awardDesc: 'Neutralized every target with stealth and Hellbat strikes.' },
      wonder_woman: { title: 'GODDESS OF WAR', quote: '"Peace is won through courage and truth."', awardTitle: 'GODKILLER', awardCat: 'DC COMICS', awardDesc: 'Deflected enemy magic with the Bracelets of Submission.' },
      aquaman: { title: 'KING OF ATLANTIS', quote: '"The seven seas bow—and so does this arena."', awardTitle: 'TRIDENT OF POSEIDON', awardCat: 'DC COMICS', awardDesc: 'Swept the battlefield with Karathen Tidal Storms.' },
      rimuru_tempest: { title: 'DEMON LORD SLIME', quote: '"Wait, Ciel already solved the entire fight? Nice!"', awardTitle: 'VOID GOD AZATHOTH', awardCat: 'ANIME LEGENDS', awardDesc: 'Absorbed all spells with Beelzebuth and unleashed Azathoth.' },
      sung_jinwoo: { title: 'SHADOW MONARCH', quote: '"Arise. Every defeated rival belongs to my shadow army."', awardTitle: 'ARISE', awardCat: 'ANIME LEGENDS', awardDesc: 'Eliminated the lobby with Shadow Exchange and Kamish Wrath.' },
      naruto_uzumaki: { title: 'SEVENTH HOKAGE', quote: '"Believe it! With Kurama by my side, I never go back on my word!"', awardTitle: 'BARYON RASENGAN', awardCat: 'ANIME LEGENDS', awardDesc: 'Overwhelmed rivals with Rasenshuriken and Six Paths Bijuu.' },
      monkey_d_luffy: { title: 'SUN GOD NIKA', quote: '"Shishishi! Now THIS is freedom! I am gonna be King of the Pirates!"', awardTitle: 'DRUMS OF LIBERATION', awardCat: 'ANIME LEGENDS', awardDesc: 'Crushed every opponent under Gear 5 Bajrang Gun.' },
      satoru_gojo: { title: 'THE HONORED ONE', quote: '"Throughout Heaven and Earth, I alone am the Honored One."', awardTitle: 'HOLLOW PURPLE', awardCat: 'ANIME LEGENDS', awardDesc: 'Stood untouched behind Infinity and erased enemies with Purple.' },
      yuji_itadori: { title: 'BLACK FLASH VESSEL', quote: '"I will keep punching through curses until everyone is saved!"', awardTitle: 'SPARK OF BLACK', awardCat: 'ANIME LEGENDS', awardDesc: 'Delivered devastating Black Flashes and Domain slashes.' },
      garou_opm: { title: 'COSMIC HERO HUNTER', quote: '"Watch closely—this is Mode: Cosmic Fear perfected."', awardTitle: 'GAMMA RAY BURST', awardCat: 'ANIME LEGENDS', awardDesc: 'Evolved mid-match to obliterate targets with Gamma Ray Burst.' },
      anos_voldigoad: { title: 'TYRANT DEMON KING', quote: '"Did you think killing me would be enough to make me die?"', awardTitle: 'VENUZDONOA', awardCat: 'ANIME LEGENDS', awardDesc: 'Erased every spell in sight with the Abolisher of Reason.' },
      itachi_uchiha: { title: 'UCHIHA PRODIGY', quote: '"You are already under my genjutsu—Tsukuyomi is complete."', awardTitle: 'TSUKUYOMI', awardCat: 'ANIME LEGENDS', awardDesc: 'Sealed the lobby with Amaterasu and the Blade of Totsuka.' },
      sasuke_uchiha: { title: 'SHADOW HOKAGE', quote: '"With the Rinnegan and Indra’s Arrow, nothing escapes."', awardTitle: "INDRA'S ARROW", awardCat: 'ANIME LEGENDS', awardDesc: 'Struck from across the arena with Kirin and Amenotejikara.' },
    };
    const newHeroMeta = NEW_MVP_META[this.operator.id];

    const mvpTitle = newHeroMeta
      ? newHeroMeta.title
      : isSaitama
      ? 'ONE-PUNCH APEX' 
      : isGoku 
        ? 'ULTRA WARRIOR'
        : isSuperman
          ? 'MAN OF STEEL'
          : isMaxwell
            ? 'ARCANE SOVEREIGN'
            : isKing
              ? 'STRONGEST MAN ON EARTH'
              : isFlash
                ? 'SCARLET SPEEDSTER'
                : isLantern
                  ? 'EMERALD KNIGHT'
                  : isShazam
                    ? 'CHAMPION OF ETERNITY'
                    : isThor
                      ? 'GOD OF THUNDER'
                      : isSilvester
                        ? 'OMEGA SOVEREIGN'
                        : isDre
                          ? '808 SONIC STRIKER'
                          : isTruth
                            ? 'ALL-SEEING VERITAS'
                            : isHeiliea
                              ? 'STARLIGHT VALKYRIE'
                              : isBaby
                                ? 'TINY COSMIC TITAN'
                                : isZenitsu
                                  ? 'THUNDER GODSPEED'
                                  : isTanjiro
                                    ? 'SUN BREATHING SLAYER'
                                    : isMuzan
                                      ? 'IMMORTAL DEMON KING'
                                      : 'TACTICAL RECON MASTER';

    const mvpQuote = newHeroMeta
      ? newHeroMeta.quote
      : isSaitama
      ? '"Is that it? What a bore... Wait, what time is it?! Did I miss the Saturday supermarket discount sale?!"'
      : isGoku
        ? '"Haha! That was awesome! You guys were really tough! Let\'s fight again!"'
        : isSuperman
          ? '"I never fight to destroy. I fight to protect the light of a better tomorrow."'
          : isMaxwell
            ? '"Every rune obeys the Sovereign. Time itself bends to my spellwork."'
            : isKing
              ? '"Thump-thump... Thump-thump... Honestly, I just wanted to finish my RPG tonight."'
              : isFlash
                ? '"You blinked! By the time you looked up, the match was already over."'
                : isLantern
                  ? '"In brightest day, in blackest night—willpower conquers every fight."'
                  : isShazam
                    ? '"SHAZAM! Guess the wisdom of Solomon and power of Zeus did the trick!"'
                    : isThor
                      ? '"Whosoever holds Mjolnir proved worthy upon the battlefield this day!"'
                      : isSilvester
                        ? '"Fifteen powers. One Sovereign. Even eternity kneels when Omega awakens."'
                        : isDre
                          ? '"Turn the sub up—when the 808 drops, the whole battlefield bows to the beat."'
                          : isTruth
                            ? '"No illusion can hide from the All-Seeing Eye. Truth always prevails."'
                            : isHeiliea
                              ? '"Rise on wings of starlight—every ally under my shield stands unbroken!"'
                              : isBaby
                                ? '"Goo-goo ga-ga! ...And you seriously thought a rattle couldn\'t solo the lobby?!"'
                                : isZenitsu
                                  ? '"Thunderclap and Flash... I only needed one form to clear the room!"'
                                  : isTanjiro
                                    ? '"Hinokami Kagura burns eternal—we will protect everyone until dawn!"'
                                    : isMuzan
                                      ? '"Perfection incarnate. Not a single slayer could touch the Demon King."'
                                      : '"Target neutralized with absolute surgical efficiency."';

    const awards: MatchAward[] = [];
    if (isPlayerWinner || isPlayerMvp) {
      awards.push({
        id: 'mvp',
        title: 'MATCH MVP',
        category: 'SUPREMACY',
        description: 'Awarded to the highest performing tactical combatant on the battlefield.',
        rarity: 'mythic',
        xpBonus: 500,
      });
    }
    if (this.headshots >= 3) {
      awards.push({
        id: 'headhunter',
        title: 'CRITICAL HEADHUNTER',
        category: 'PRECISION',
        description: `Landed ${this.headshots} lethal critical hits with surgical precision.`,
        rarity: 'legendary',
        xpBonus: 350,
      });
    }
    if (this.highestStreak >= 3) {
      awards.push({
        id: 'unstoppable',
        title: 'UNSTOPPABLE STREAK',
        category: 'COMBAT',
        description: `Executed a ${this.highestStreak}-kill streak without taking lethal damage.`,
        rarity: 'epic',
        xpBonus: 300,
      });
    }
    if (isSaitama && this.abilitiesUsed >= 1) {
      awards.push({
        id: 'serious_strike',
        title: 'LIMITLESS PUNCH',
        category: 'SIGNATURE',
        description: 'Unleashed the terrifying shockwave of serious physical power.',
        rarity: 'mythic',
        xpBonus: 450,
      });
    } else if (isGoku && this.abilitiesUsed >= 1) {
      awards.push({
        id: 'saiyan_awakening',
        title: 'SUPER SAIYAN WILL',
        category: 'AWAKENING',
        description: 'Channeled raw cosmic ki to disintegrate hostile formations.',
        rarity: 'mythic',
        xpBonus: 450,
      });
    } else if (isSuperman && this.abilitiesUsed >= 1) {
      awards.push({
        id: 'solar_overload',
        title: 'SOLAR THERMAL OVERLOAD',
        category: 'KRYPTONIAN',
        description: 'Absorbed Yellow Sun radiation and swept the battlefield with white-hot laser vision.',
        rarity: 'mythic',
        xpBonus: 450,
      });
    } else if (isMaxwell && this.abilitiesUsed >= 1) {
      awards.push({
        id: 'arcane_cataclysm',
        title: 'ARCANE CATACLYSM',
        category: 'SORCERY',
        description: 'Wove Chronos Stasis, Phase Blink, and Arcane Nova to dominate the arena.',
        rarity: 'mythic',
        xpBonus: 450,
      });
    } else if (isKing && this.abilitiesUsed >= 1) {
      awards.push({
        id: 'king_engine_apex',
        title: 'KING ENGINE RESONANCE',
        category: 'S-CLASS RANK 7',
        description: 'Terrified hostiles with the King Engine and unleashed Hellfire Wave-Motion Cannon.',
        rarity: 'mythic',
        xpBonus: 450,
      });
    } else if (isFlash && this.abilitiesUsed >= 1) {
      awards.push({
        id: 'speed_force_avatar',
        title: 'SPEED FORCE AVATAR',
        category: 'RELATIVISTIC',
        description: 'Outran incoming spells and shattered lines with Infinite Mass Nova.',
        rarity: 'mythic',
        xpBonus: 450,
      });
    } else if (isLantern && this.abilitiesUsed >= 1) {
      awards.push({
        id: 'emerald_willpower',
        title: 'UNBREAKABLE WILLPOWER',
        category: 'GREEN LANTERN CORPS',
        description: 'Forged Emerald Meteors and Oan Willpower Beams to crush hostile waves.',
        rarity: 'mythic',
        xpBonus: 450,
      });
    } else if (isShazam && this.abilitiesUsed >= 1) {
      awards.push({
        id: 'living_thunder',
        title: 'MAGIC WORD: SHAZAM!',
        category: 'CHAMPION OF ETERNITY',
        description: 'Called down the Lightning of Zeus and shattered armor with Hercules strength.',
        rarity: 'mythic',
        xpBonus: 450,
      });
    } else if (isThor && this.abilitiesUsed >= 1) {
      awards.push({
        id: 'odinforce_thunder',
        title: 'WORTHY OF MJOLNIR',
        category: 'ASGARDIAN',
        description: 'Summoned the Bifrost Pillar and hurled Uru thunder across the arena.',
        rarity: 'mythic',
        xpBonus: 450,
      });
    } else if (isSilvester && this.abilitiesUsed >= 1) {
      awards.push({
        id: 'omega_ascendancy',
        title: '15-POWER ASCENDANCY',
        category: 'OMEGA SOVEREIGN',
        description: 'Commanded all 15 Sovereign powers—from Chronos Time-Freeze to Omega Apocalypse.',
        rarity: 'mythic',
        xpBonus: 650,
      });
    } else if (isDre && this.abilitiesUsed >= 1) {
      awards.push({
        id: 'dre_bass_master',
        title: '808 BASS DOMINANCE',
        category: 'SONIC DIVISION',
        description: 'Dropped seismic studio shockwaves and detonated Omega Mixtape Finale.',
        rarity: 'legendary',
        xpBonus: 420,
      });
    } else if (isTruth && this.abilitiesUsed >= 1) {
      awards.push({
        id: 'truth_veritas_eye',
        title: 'VERITAS REVELATION',
        category: 'LEGENDARY SEER',
        description: 'Sealed hostiles in golden stasis and unleashed Absolute Truth.',
        rarity: 'mythic',
        xpBonus: 480,
      });
    } else if (isHeiliea && this.abilitiesUsed >= 1) {
      awards.push({
        id: 'heiliea_starlight',
        title: 'STARLIGHT SANCTUARY',
        category: 'VALKYRIE ORDER',
        description: 'Rained Starfall meteors and restored allies with Celestial Nova.',
        rarity: 'mythic',
        xpBonus: 480,
      });
    } else if (isBaby && this.abilitiesUsed >= 1) {
      awards.push({
        id: 'baby_cosmic_tantrum',
        title: 'COSMIC NAPTIME TITAN',
        category: 'LEGENDARY NURSERY',
        description: 'Zoomed past spells and shook the arena with Mega Crying Wave.',
        rarity: 'mythic',
        xpBonus: 480,
      });
    } else if (isZenitsu && this.abilitiesUsed >= 1) {
      awards.push({
        id: 'zenitsu_godspeed',
        title: 'FLAMING THUNDER GOD',
        category: 'DEMON SLAYER CORPS',
        description: 'Perfected First & Seventh Forms of Thunder Breathing at blinding speed.',
        rarity: 'mythic',
        xpBonus: 480,
      });
    } else if (isTanjiro && this.abilitiesUsed >= 1) {
      awards.push({
        id: 'tanjiro_hinokami',
        title: 'HINOKAMI KAGURA',
        category: 'DEMON SLAYER CORPS',
        description: 'United Water Breathing flow with the blazing Sun Halo Dragon.',
        rarity: 'mythic',
        xpBonus: 480,
      });
    } else if (isMuzan && this.abilitiesUsed >= 1) {
      awards.push({
        id: 'muzan_demon_king',
        title: 'IMMORTAL PROGENITOR',
        category: 'TWELVE KIZUKI',
        description: 'Outlasted the arena with cellular regeneration and Black Blood Shockwaves.',
        rarity: 'mythic',
        xpBonus: 480,
      });
    } else if (newHeroMeta && this.abilitiesUsed >= 1) {
      awards.push({
        id: `${this.operator.id}_signature`,
        title: newHeroMeta.awardTitle,
        category: newHeroMeta.awardCat,
        description: newHeroMeta.awardDesc,
        rarity: 'mythic',
        xpBonus: 500,
      });
    }
    if (this.totalDamage >= 1200) {
      awards.push({
        id: 'heavy_destroyer',
        title: 'HEAVY DESTROYER',
        category: 'DEVASTATION',
        description: `Inflicted over ${this.totalDamage} points of destructive damage.`,
        rarity: 'epic',
        xpBonus: 250,
      });
    }
    if (awards.length === 0) {
      awards.push({
        id: 'combatant',
        title: 'VALIANT COMBATANT',
        category: 'HONOR',
        description: 'Fought bravely in competitive arena deathmatch.',
        rarity: 'common',
        xpBonus: 150,
      });
    }

    const awardsXP = awards.reduce((acc, a) => acc + a.xpBonus, 0);
    const totalXPGained = this.isTraining
      ? 0
      : calculateMatchXpEarned({
          kills: this.kills,
          headshots: this.headshots,
          damage: this.totalDamage,
          isWinner: isPlayerWinner,
          awardsXp: awardsXP,
        });
    const prevLevelInfo = computeLevelFromXp(this.startingXp);
    const nextLevelInfo = computeLevelFromXp(this.startingXp + totalXPGained);
    const computedRankTier =
      nextLevelInfo.level >= 30
        ? 'APEX LEGEND'
        : nextLevelInfo.level >= 20
        ? 'MASTER'
        : nextLevelInfo.level >= 12
        ? 'DIAMOND'
        : nextLevelInfo.level >= 6
        ? 'GOLD'
        : nextLevelInfo.level >= 2
        ? 'SILVER'
        : 'BRONZE';

    return {
      winner: isPlayerWinner ? this.operatorName : topCombatant.name,
      isPlayerWinner,
      mvp: {
        name: topCombatant.name,
        isPlayer: topCombatant.isPlayer,
        operatorId: this.operator.id,
        operatorName: this.operatorName,
        score: topCombatant.score,
        kills: topCombatant.kills,
        deaths: topCombatant.deaths,
        kd: topCombatant.deaths > 0 ? (topCombatant.kills / topCombatant.deaths).toFixed(2) : topCombatant.kills.toFixed(2),
        title: mvpTitle,
        quote: mvpQuote,
      },
      playerStats: {
        kills: this.kills,
        deaths: this.deaths,
        kdRatio: parseFloat(kd),
        score: playerScore,
        totalDamage: this.totalDamage,
        headshots: this.headshots,
        headshotPercentage: headshotPct,
        accuracyPercentage: accuracy,
        highestStreak: this.highestStreak,
        powerUpsCollected: this.powerUpsCollected,
        abilitiesUsed: this.abilitiesUsed,
        matchDurationSeconds: matchDuration,
      },
      awards,
      rewards: {
        creditsEarned: this.isTraining ? 0 : 850 + this.kills * 45,
        codPoints: this.isTraining ? 0 : isPlayerWinner ? 60 : 25,
        xpGained: totalXPGained,
        previousLevel: prevLevelInfo.level,
        currentLevel: nextLevelInfo.level,
        levelProgressPercent: nextLevelInfo.progressPercent,
        battlePassTier: nextLevelInfo.battlePassTier,
        rankTier: computedRankTier,
        rankPointsGained: this.isTraining ? 0 : isPlayerWinner ? 48 : -12,
      },
      scoreboard: list,
    };
  }

  public handleResize() {
    if (!this.container) return;
    const w = this.container.clientWidth;
    const h = this.container.clientHeight;
    this.camera.aspect = w / h;
    this.camera.updateProjectionMatrix();
    this.renderer.setSize(w, h);
  }

  public dispose() {
    this.isDisposed = true;
    this.unsubClashNet?.();
    this.unsubClashNet = null;
    cancelAnimationFrame(this.animFrameId);
    if (this.swFrameTimeout !== null) {
      clearTimeout(this.swFrameTimeout);
      this.swFrameTimeout = null;
    }
    soundEngine.playThermalOverload(false);
    this.disposeThermalBeamRig();
    this.witchSpells.forEach(s => this.disposeSpellObject(s.mesh));
    this.witchSpells = [];
    this.fartClouds.forEach(c => this.disposeSpellObject(c.mesh));
    this.fartClouds = [];
    this.bulletTracers.forEach(tracer => {
      this.scene.remove(tracer.line);
      tracer.line.traverse(obj => {
        if (obj instanceof THREE.Mesh || obj instanceof THREE.Line) {
          obj.geometry?.dispose();
          if (Array.isArray(obj.material)) obj.material.forEach(m => m.dispose());
          else obj.material?.dispose();
        }
      });
    });
    this.bulletTracers = [];
    this.skipUltimateCinematic();
    this.disposeShadowArmy();
    if (this.activeFlowingAura) {
      disposeFlowingAura(this.activeFlowingAura);
      this.activeFlowingAura = null;
    }
    this.cinemaMistManager?.dispose();
    this.cinemaMistManager = null;
    this.worldSimulator?.dispose();
    this.renderer.dispose();
    soundEngine.stopAllHeroVoices();
    soundEngine.stopMatchMusic();
    soundEngine.stopAmbientLoop();
    if (this.weaponMesh) this.camera.remove(this.weaponMesh);
  }

  public skipUltimateCinematic() {
    const s = this.ultimateCinematic;
    if (!s) return;
    if (this.ultimateActionLight) {
      this.ultimateActionLight.intensity = 0;
    }
    soundEngine.stopAllHeroVoices();
    // Ensure any un-hit targeted enemies still take the ultimate impact cleanly (skipped for interactive dual clash)
    if (s.style !== 'dual_ult_clash') {
      for (const tg of s.targets) {
        if (!tg.destroyed) {
          const bot = this.bots.find(b => b.id === tg.botId);
          if (bot && bot.isAlive) {
            const applied = this.damageBot(bot, 9999, true, 'ultimate');
            this.totalDamage += applied;
            this.shotsHit += 1;
          }
          tg.destroyed = true;
        }
      }
    }
    if (!s.regenFired && s.style !== 'kamehameha' && s.style !== 'dual_ult_clash') {
      this.worldSimulator?.triggerCinematicWorldRegen(s.origin, s.regenColor);
      s.regenFired = true;
    }
    if (s.finisherMesh) {
      this.scene.remove(s.finisherMesh);
      s.finisherMesh.traverse(obj => {
        if (obj instanceof THREE.Mesh || obj instanceof THREE.Line) {
          obj.geometry?.dispose();
          if (Array.isArray(obj.material)) obj.material.forEach(m => m.dispose());
          else obj.material?.dispose();
        }
      });
      s.finisherMesh = null;
    }
    if (s.auraRing) {
      this.scene.remove(s.auraRing);
      s.auraRing.geometry.dispose();
      (s.auraRing.material as THREE.Material).dispose();
      s.auraRing = null;
    }
    if (s.chargePillar) {
      this.scene.remove(s.chargePillar);
      s.chargePillar.geometry.dispose();
      (s.chargePillar.material as THREE.Material).dispose();
      s.chargePillar = null;
    }
    if (s.kameChargeOrb) {
      this.scene.remove(s.kameChargeOrb);
      s.kameChargeOrb.geometry.dispose();
      (s.kameChargeOrb.material as THREE.Material).dispose();
      s.kameChargeOrb = null;
    }
    if (s.kameBeamGroup) {
      this.scene.remove(s.kameBeamGroup);
      s.kameBeamGroup.traverse(obj => {
        if (obj instanceof THREE.Mesh) {
          obj.geometry?.dispose();
          if (Array.isArray(obj.material)) obj.material.forEach(m => m.dispose());
          else obj.material?.dispose();
        }
      });
      s.kameBeamGroup = null;
    }
    if (s.kameExplosionMesh) {
      this.scene.remove(s.kameExplosionMesh);
      s.kameExplosionMesh.geometry.dispose();
      (s.kameExplosionMesh.material as THREE.Material).dispose();
      s.kameExplosionMesh = null;
    }
    if (s.dualOrbBlue) {
      this.scene.remove(s.dualOrbBlue);
      s.dualOrbBlue.geometry.dispose();
      (s.dualOrbBlue.material as THREE.Material).dispose();
      s.dualOrbBlue = null;
    }
    if (s.dualOrbRed) {
      this.scene.remove(s.dualOrbRed);
      s.dualOrbRed.geometry.dispose();
      (s.dualOrbRed.material as THREE.Material).dispose();
      s.dualOrbRed = null;
    }
    if (s.batch1PropRig) {
      this.scene.remove(s.batch1PropRig.group);
      s.batch1PropRig.dispose();
      s.batch1PropRig = null;
    }
    if (s.batch2PropRig) {
      this.scene.remove(s.batch2PropRig.group);
      s.batch2PropRig.dispose();
      s.batch2PropRig = null;
    }
    if (s.batch3PropRig) {
      this.scene.remove(s.batch3PropRig.group);
      s.batch3PropRig.dispose();
      s.batch3PropRig = null;
    }
    if (s.batch4PropRig) {
      this.scene.remove(s.batch4PropRig.group);
      s.batch4PropRig.dispose();
      s.batch4PropRig = null;
    }
    if (s.batch5PropRig) {
      this.scene.remove(s.batch5PropRig.group);
      s.batch5PropRig.dispose();
      s.batch5PropRig = null;
    }
    if (s.batch6PropRig) {
      this.scene.remove(s.batch6PropRig.group);
      s.batch6PropRig.dispose();
      s.batch6PropRig = null;
    }
    if (s.batch7PropRig) {
      this.scene.remove(s.batch7PropRig.group);
      s.batch7PropRig.dispose();
      s.batch7PropRig = null;
    }
    if (s.batch8PropRig) {
      this.scene.remove(s.batch8PropRig.group);
      s.batch8PropRig.dispose();
      s.batch8PropRig = null;
    }
    if (s.clashRivalMesh) {
      this.scene.remove(s.clashRivalMesh);
      s.clashRivalMesh.traverse(obj => {
        if (obj instanceof THREE.Mesh || obj instanceof THREE.Line) {
          obj.geometry?.dispose();
          if (Array.isArray(obj.material)) obj.material.forEach(m => m.dispose());
          else obj.material?.dispose();
        }
      });
      s.clashRivalMesh = null;
    }
    const disposeClashObj = (root: THREE.Object3D | null | undefined) => {
      if (!root) return;
      this.scene.remove(root);
      root.traverse(obj => {
        if (obj instanceof THREE.Mesh || obj instanceof THREE.Line) {
          obj.geometry?.dispose();
          if (Array.isArray(obj.material)) obj.material.forEach(m => m.dispose());
          else obj.material?.dispose();
        }
      });
    };
    disposeClashObj(s.clashGoldBeam);
    s.clashGoldBeam = null;
    disposeClashObj(s.clashRedBeam);
    s.clashRedBeam = null;
    disposeClashObj(s.clashOrb);
    s.clashOrb = null;
    disposeClashObj(s.clashGoldAuraRing);
    s.clashGoldAuraRing = null;
    disposeClashObj(s.clashRedAuraRing);
    s.clashRedAuraRing = null;
    disposeClashObj(s.clashLightningGroup);
    s.clashLightningGroup = null;
    for (const b of this.bots) {
      b.mesh.visible = b.isAlive;
    }
    if (this.playerMesh) {
      this.playerMesh.visible = this.isThirdPerson;
      this.playerMesh.traverse(obj => {
        if (typeof obj.name === 'string' && obj.name.startsWith('Weapon_')) {
          obj.visible = true;
        }
      });
      const lLeg = this.playerMesh.userData?.leftLegGroup as THREE.Object3D | undefined;
      const rLeg = this.playerMesh.userData?.rightLegGroup as THREE.Object3D | undefined;
      const lArm = this.playerMesh.userData?.leftArmGroup as THREE.Object3D | undefined;
      const rArm = this.playerMesh.userData?.rightArmGroup as THREE.Object3D | undefined;
      if (lLeg) lLeg.rotation.x = 0;
      if (rLeg) rLeg.rotation.x = 0;
      if (lArm) {
        lArm.rotation.x = -0.08;
        lArm.rotation.z = 0;
      }
      if (rArm) {
        rArm.rotation.x = -0.08;
        rArm.rotation.z = 0;
      }
    }
    if (this.weaponMesh) {
      this.weaponMesh.visible = !this.isThirdPerson;
    }
    const finishedStyle = s.style;
    this.ultimateCinematic = null;
    this.callbacks.onDualUltimateClashChanged?.(null);
    this.callbacks.onUltimateCinematicChanged?.(null);

    if (finishedStyle === 'jinwoo_shadow_monarch' && !this.isDisposed && this.isMatchRunning && !this.deferredVictoryPending) {
      this.spawnPersistentShadowArmy(15.0);
    }

    if (this.deferredVictoryPending && this.isMatchRunning) {
      this.deferredVictoryPending = false;
      this.flushAbilityTelemetry();
      this.isMatchRunning = false;
      soundEngine.playAnnouncer('victory');
      this.callbacks.onMatchOver(this.operatorName, true);
      const stats = this.buildEndOfMatchStats(true);
      this.callbacks.onMatchOverWithStats?.(stats);
    }
  }

  private handleNetworkClashEvent(ev: ClashNetworkEvent) {
    if (!this.isMatchRunning || this.isDisposed) return;
    if (ev.type === 'clash:start') {
      const localId = multiplayerClient.getClientId();
      const localIsP1 = Boolean(localId && ev.p1Id === localId);
      const opponentName = localIsP1 ? ev.p2Name : ev.p1Name;
      const opponentColor = localIsP1 ? ev.p2Color : ev.p1Color;
      this.startDualUltimateClash({
        clashId: ev.clashId,
        isNetworked: true,
        localIsP1,
        opponentName,
        opponentColor,
      });
    } else if (ev.type === 'clash:progress') {
      const s = this.ultimateCinematic;
      if (!s || !s.active || s.style !== 'dual_ult_clash' || s.clashId !== ev.clashId) return;
      s.clashGoldPct = (s.clashLocalIsP1 ? ev.p1Ratio : 1 - ev.p1Ratio) * 100;
      s.clashTapCount = s.clashLocalIsP1 ? ev.p1Taps : ev.p2Taps;
      s.clashRivalTapCount = s.clashLocalIsP1 ? ev.p2Taps : ev.p1Taps;
      s.clashRivalFaster = (s.clashRivalTapCount ?? 0) > (s.clashTapCount ?? 0);
    } else if (ev.type === 'clash:resolve') {
      const s = this.ultimateCinematic;
      if (!s || !s.active || s.style !== 'dual_ult_clash' || s.clashId !== ev.clashId) return;
      const localId = multiplayerClient.getClientId();
      s.clashOutcome = ev.winnerId === localId ? 'player_win' : 'rival_win';
      s.clashGoldPct = (s.clashLocalIsP1 ? ev.p1Ratio : 1 - ev.p1Ratio) * 100;
    }
  }

  private tryTriggerDuelClashOnUlt(accentColor: string): boolean {
    if (!this.isMatchRunning || this.ultimateCinematic?.active) return false;
    if (this.roomCode) {
      multiplayerClient.activateUltimateClash(this.operatorName, accentColor);
    }
    const duelBot = this.bots.find(b => b.isAlive);
    if (this.gameMode === 'duel_1v1' && duelBot && (duelBot.ultWindowTimer > 0 || duelBot.ultCharge >= 55)) {
      duelBot.ultCharge = 0;
      duelBot.ultWindowTimer = 0;
      this.emitDuelOpponentStatus();
      this.startDualUltimateClash({
        clashId: `duel_${Date.now()}`,
        isNetworked: false,
        localIsP1: true,
        opponentBotId: duelBot.id,
        opponentName: duelBot.name,
        opponentColor: '#ef4444',
      });
      return true;
    }
    return false;
  }

  private startDualUltimateClash(opts: {
    clashId: string;
    isNetworked: boolean;
    localIsP1: boolean;
    opponentBotId?: string;
    opponentName: string;
    opponentColor: string;
  }) {
    if (this.ultimateCinematic) this.skipUltimateCinematic();

    const groundY = this.worldSimulator
      ? this.worldSimulator.getGroundHeightAt(this.playerPos.x, this.playerPos.z)
      : 0;
    const origin = new THREE.Vector3(this.playerPos.x, groundY, this.playerPos.z);
    const fwd = new THREE.Vector3(-Math.sin(this.playerYaw), 0, -Math.cos(this.playerYaw)).normalize();

    this.bots.forEach(b => {
      b.mesh.visible = false;
    });

    const botRef = (opts.opponentBotId ? this.bots.find(b => b.id === opts.opponentBotId) : null) || this.bots[0];
    const rivalSkin = this.operator.skins[1 % this.operator.skins.length] || this.operator.skins[0];
    const clashRivalMesh = botRef?.isWitch
      ? createWitchMesh(0)
      : createOperatorMesh(rivalSkin, this.weapons[0]);
    clashRivalMesh.position.copy(origin).addScaledVector(fwd, 4.7);
    clashRivalMesh.rotation.set(0, this.playerYaw, 0);
    clashRivalMesh.traverse(obj => {
      if (typeof obj.name === 'string' && obj.name.startsWith('Weapon_')) {
        obj.visible = false;
      }
    });
    this.scene.add(clashRivalMesh);

    const buildClashBeamGroup = (outerHex: string, coneHex: string): THREE.Group => {
      const grp = new THREE.Group();
      const coreGeo = new THREE.CylinderGeometry(0.14, 0.2, 1, 16, 1, true);
      coreGeo.rotateX(Math.PI / 2);
      coreGeo.translate(0, 0, 0.5);
      const core = new THREE.Mesh(
        coreGeo,
        new THREE.MeshBasicMaterial({
          color: '#ffffff',
          transparent: true,
          opacity: 0.96,
          side: THREE.DoubleSide,
          depthWrite: false,
        })
      );
      const outerGeo = new THREE.CylinderGeometry(0.32, 0.44, 1, 18, 1, true);
      outerGeo.rotateX(Math.PI / 2);
      outerGeo.translate(0, 0, 0.5);
      const outer = new THREE.Mesh(
        outerGeo,
        new THREE.MeshBasicMaterial({
          color: outerHex,
          transparent: true,
          opacity: 0.78,
          side: THREE.DoubleSide,
          depthWrite: false,
        })
      );
      const auraGeo = new THREE.CylinderGeometry(0.52, 0.68, 1, 16, 1, true);
      auraGeo.rotateX(Math.PI / 2);
      auraGeo.translate(0, 0, 0.5);
      const aura = new THREE.Mesh(
        auraGeo,
        new THREE.MeshBasicMaterial({
          color: coneHex,
          transparent: true,
          opacity: 0.34,
          blending: THREE.AdditiveBlending,
          side: THREE.DoubleSide,
          depthWrite: false,
        })
      );
      grp.add(outer, core, aura);
      grp.visible = false;
      this.scene.add(grp);
      return grp;
    };

    const clashGoldBeam = buildClashBeamGroup('#facc15', '#f97316');
    const clashRedBeam = buildClashBeamGroup('#ef4444', '#b91c1c');

    const clashOrb = new THREE.Mesh(
      new THREE.SphereGeometry(0.65, 22, 18),
      new THREE.MeshBasicMaterial({
        color: '#fef08a',
        transparent: true,
        opacity: 0.96,
        depthWrite: false,
      })
    );
    clashOrb.visible = false;
    this.scene.add(clashOrb);

    const buildAuraRing = (hex: string): THREE.Mesh => {
      const m = new THREE.Mesh(
        new THREE.RingGeometry(0.75, 1.25, 32),
        new THREE.MeshBasicMaterial({
          color: hex,
          transparent: true,
          opacity: 0.85,
          side: THREE.DoubleSide,
          depthWrite: false,
        })
      );
      m.rotation.x = -Math.PI / 2;
      this.scene.add(m);
      return m;
    };
    const clashGoldAuraRing = buildAuraRing('#facc15');
    const clashRedAuraRing = buildAuraRing('#ef4444');

    const clashLightningGroup = new THREE.Group();
    for (let i = 0; i < 6; i++) {
      const pts: THREE.Vector3[] = [];
      for (let k = 0; k <= 6; k++) {
        pts.push(new THREE.Vector3((Math.random() - 0.5) * 0.4, (k / 6) * 1.4, (Math.random() - 0.5) * 0.4));
      }
      const lineGeo = new THREE.BufferGeometry().setFromPoints(pts);
      const line = new THREE.Line(
        lineGeo,
        new THREE.LineBasicMaterial({
          color: i % 2 === 0 ? '#fde047' : '#fb7185',
          transparent: true,
          opacity: 0.92,
        })
      );
      clashLightningGroup.add(line);
    }
    this.scene.add(clashLightningGroup);

    const palette = getHeroCinemaPalette(this.operator.id, this.getCurrentWeapon(), 0, this.quadDamageTimer > 0);
    palette.waveColor = '#facc15';
    palette.secondaryWaveColor = '#ef4444';

    const sessionObj: UltimateCinematicSession = {
      active: true,
      operatorId: this.operator.id,
      style: 'dual_ult_clash',
      title: 'SIMULTANEOUS ULTIMATE CLASH!!',
      subtitle: `${this.operatorName} vs ${opts.opponentName} — TAP [HIT] TO OVERPOWER!`,
      accentColor: '#facc15',
      secondaryColor: '#ef4444',
      regenColor: '#facc15',
      duration: 6.5,
      elapsed: 0,
      origin,
      baseYaw: this.playerYaw,
      aimDir: fwd.clone(),
      targets: [],
      chargeSfxFired: false,
      calloutFired: false,
      vacuumFired: false,
      stompFired: false,
      voiceFired: false,
      punchFired: false,
      explosionFired: false,
      regenFired: false,
      finisherMesh: null,
      finisherStart: origin.clone(),
      finisherEnd: origin.clone(),
      auraRing: null,
      chargePillar: null,
      kameChargeOrb: null,
      kameBeamGroup: null,
      kameExplosionMesh: null,
      dualOrbBlue: null,
      dualOrbRed: null,
      palette,
      voiceKey: 'super',
      tier: 0,
      clashId: opts.clashId,
      clashIsNetworked: opts.isNetworked,
      clashLocalIsP1: opts.localIsP1,
      clashOpponentBotId: opts.opponentBotId,
      clashOpponentName: opts.opponentName,
      clashOpponentColor: opts.opponentColor,
      clashGoldPct: 50,
      clashTapCount: 0,
      clashRivalTapCount: 0,
      clashBotTapAccum: 0,
      clashBotTapRate: 5.8 + Math.random() * 2.2,
      clashRivalFaster: false,
      clashOutcome: 'fighting',
      clashResolved: false,
      clashLastPunchBeat: -1,
      clashLastKickBeat: -1,
      clashRivalMesh,
      clashGoldBeam,
      clashRedBeam,
      clashOrb,
      clashGoldAuraRing,
      clashRedAuraRing,
      clashLightningGroup,
    };
    this.ultimateCinematic = sessionObj;

    if (this.playerMesh) {
      this.playerMesh.visible = true;
      this.playerMesh.traverse(obj => {
        if (typeof obj.name === 'string' && obj.name.startsWith('Weapon_')) {
          obj.visible = false;
        }
      });
    }
    if (this.weaponMesh) {
      this.weaponMesh.visible = false;
    }
    this.triggerFlowingAura(this.activeSkinOverrideId || this.operator.selectedSkinId, '#facc15', 5.2);
    soundEngine.playCharacterUltimateVoice(this.operator.id, 'super');
    soundEngine.playShockwaveImpact(3.4);

    const initialFrame = evaluateUltimateCinematicFrame(sessionObj);
    this.callbacks.onPowerUpActive('SIMULTANEOUS ULTIMATE CLASH — TAP HIT!', 3.0);
    this.callbacks.onDualUltimateClashChanged?.({
      active: true,
      clashId: opts.clashId,
      playerName: this.operatorName,
      rivalName: opts.opponentName,
      goldPct: 50,
      playerTaps: 0,
      rivalTaps: 0,
      rivalFaster: false,
      phase: 'punches',
      remainingSec: 6.5,
      outcome: 'fighting',
    });
    this.callbacks.onUltimateCinematicChanged?.({
      active: true,
      title: sessionObj.title,
      subtitle: sessionObj.subtitle,
      phaseLabel: initialFrame.phaseLabel,
      accentColor: '#facc15',
      progress: 0,
    });
  }

  public triggerClashHit() {
    const s = this.ultimateCinematic;
    if (!s || !s.active || s.style !== 'dual_ult_clash' || s.elapsed >= 5.85) return;
    s.clashTapCount = (s.clashTapCount ?? 0) + 1;
    soundEngine.playGunshot('fist', true);
    this.screenShake = Math.max(this.screenShake, 0.35);
    if (s.clashIsNetworked && s.clashId) {
      multiplayerClient.sendClashTap(s.clashId);
    } else {
      s.clashGoldPct = THREE.MathUtils.clamp((s.clashGoldPct ?? 50) + 3.6, 5, 95);
      s.clashRivalFaster = (s.clashRivalTapCount ?? 0) > s.clashTapCount;
    }
  }

  private startUltimateCinematic(cfg: {
    title: string;
    subtitle: string;
    accentColor: string;
    secondaryColor: string;
    regenColor: string;
    voiceKey: string;
    tier: number;
    useFist: boolean;
    style?: UltimateCinematicStyle;
    duration?: number;
    aimDir?: THREE.Vector3;
  }) {
    if (this.ultimateCinematic) this.skipUltimateCinematic();

    const groundY = this.worldSimulator
      ? this.worldSimulator.getGroundHeightAt(this.playerPos.x, this.playerPos.z)
      : 0;
    const origin = new THREE.Vector3(this.playerPos.x, groundY, this.playerPos.z);

    // Select 3 to 4 nearest surrounding living enemies!
    const nearest = this.bots
      .filter(b => b.isAlive)
      .sort((a, b) => a.pos.distanceTo(origin) - b.pos.distanceTo(origin))
      .slice(0, 4);

    const activeSkinId = this.activeSkinOverrideId || this.operator.selectedSkinId;
    const resolvedStyle = cfg.style || resolveHeroCinematicStyle(this.operator.id, cfg.voiceKey, activeSkinId);
    if (!resolvedStyle) return;
    const style = resolvedStyle;
    const isKame = style === 'kamehameha';
    const isSeriousPunch = style === 'serious_punch';
    const duration = cfg.duration ?? getCinematicDefaultDuration(style);

    const fwd = new THREE.Vector3(-Math.sin(this.playerYaw), 0, -Math.cos(this.playerYaw)).normalize();
    const right = new THREE.Vector3(Math.cos(this.playerYaw), 0, -Math.sin(this.playerYaw)).normalize();
    const aimDir = (cfg.aimDir ? cfg.aimDir.clone() : fwd.clone()).normalize();

    const targets = isSeriousPunch
      ? nearest.map((bot, idx) => {
          const spreadAngle = (idx - (nearest.length - 1) * 0.5) * 0.34;
          const launchDir = fwd
            .clone()
            .multiplyScalar(Math.cos(spreadAngle))
            .addScaledVector(right, Math.sin(spreadAngle));
          const peakPos = new THREE.Vector3(
            origin.x + launchDir.x * (7.2 + idx * 1.15),
            origin.y + 1.8 + (idx % 2) * 0.85,
            origin.z + launchDir.z * (7.2 + idx * 1.15)
          );
          return {
            botId: bot.id,
            startPos: bot.pos.clone(),
            peakPos,
            destroyed: false,
            spinAxis: new THREE.Vector3(Math.random() - 0.5, Math.random() - 0.5, Math.random() - 0.5).normalize(),
          };
        })
      : nearest.map((bot, idx) => ({
          botId: bot.id,
          startPos: bot.pos.clone(),
          peakPos: bot.pos.clone().add(new THREE.Vector3(0, idx * 0.01, 0)),
          destroyed: false,
          spinAxis: new THREE.Vector3(0, 1, 0),
        }));

    const palette = getHeroCinemaPalette(
      this.operator.id,
      this.getCurrentWeapon(),
      cfg.tier,
      this.quadDamageTimer > 0
    );
    palette.waveColor = cfg.accentColor;
    palette.secondaryWaveColor = cfg.secondaryColor;

    // Ground charge aura ring
    const auraRing = new THREE.Mesh(
      new THREE.RingGeometry(0.9, 1.35, 36),
      new THREE.MeshBasicMaterial({
        color: cfg.accentColor,
        side: THREE.DoubleSide,
        transparent: true,
        opacity: 0.85,
        blending: THREE.AdditiveBlending,
        depthWrite: false,
      })
    );
    auraRing.rotation.x = -Math.PI / 2;
    auraRing.position.set(origin.x, groundY + 0.14, origin.z);
    this.scene.add(auraRing);

    // Rising vertical energy pillar for buildup
    const chargePillar = new THREE.Mesh(
      new THREE.CylinderGeometry(1.1, 1.6, 16, 20, 1, true),
      new THREE.MeshBasicMaterial({
        color: cfg.secondaryColor,
        side: THREE.DoubleSide,
        transparent: true,
        opacity: isKame ? 0.16 : 0.22,
        blending: THREE.AdditiveBlending,
        depthWrite: false,
      })
    );
    chargePillar.position.set(origin.x, groundY + 8, origin.z);
    this.scene.add(chargePillar);

    // Colossal finisher fist mesh is EXCLUSIVELY Saitama's Serious Punch (never reused for other heroes!)
    let finisherMesh: THREE.Group | null = null;
    if (isSeriousPunch) {
      finisherMesh = buildCinemaFistGroup(palette, {
        userScale: (this.settings.cinemaPunchScale ?? 1.25) * 1.85,
        isSerious: true,
        showVapor: (this.settings.cinemaPunchStyle ?? 'realistic_3d') !== 'realistic_3d',
      });
      finisherMesh.visible = false;
      this.scene.add(finisherMesh);
    }

    // Bespoke 3D prop rig unique to each enabled hero (Batch 1 & Batch 2)
    const batch1PropRig = buildBatch1PropRig(style);
    if (batch1PropRig) {
      batch1PropRig.group.position.copy(origin);
      this.scene.add(batch1PropRig.group);
    }
    const batch2PropRig = buildBatch2PropRig(style);
    if (batch2PropRig) {
      batch2PropRig.group.position.copy(origin);
      this.scene.add(batch2PropRig.group);
    }
    const batch3PropRig = buildBatch3PropRig(style);
    if (batch3PropRig) {
      batch3PropRig.group.position.copy(origin);
      this.scene.add(batch3PropRig.group);
    }
    const batch4PropRig = buildBatch4PropRig(style);
    if (batch4PropRig) {
      batch4PropRig.group.position.copy(origin);
      this.scene.add(batch4PropRig.group);
    }
    const batch5PropRig = buildBatch5PropRig(style);
    if (batch5PropRig) {
      batch5PropRig.group.position.copy(origin);
      this.scene.add(batch5PropRig.group);
    }
    const batch6PropRig = buildBatch6PropRig(style);
    if (batch6PropRig) {
      batch6PropRig.group.position.copy(origin);
      this.scene.add(batch6PropRig.group);
    }
    const batch7PropRig = buildBatch7PropRig(style, activeSkinId);
    if (batch7PropRig) {
      batch7PropRig.group.position.copy(origin);
      this.scene.add(batch7PropRig.group);
    }
    const batch8PropRig = buildBatch8PropRig(style);
    if (batch8PropRig) {
      batch8PropRig.group.position.copy(origin);
      this.scene.add(batch8PropRig.group);
    }

    // Kamehameha multi-layered volumetric beam + Ki charge orb + detonation sphere
    let kameChargeOrb: THREE.Mesh | null = null;
    let kameBeamGroup: THREE.Group | null = null;
    let kameExplosionMesh: THREE.Mesh | null = null;
    if (isKame) {
      kameChargeOrb = new THREE.Mesh(
        new THREE.SphereGeometry(0.36, 20, 16),
        new THREE.MeshBasicMaterial({
          color: cfg.secondaryColor,
          transparent: true,
          opacity: 0.92,
          blending: THREE.AdditiveBlending,
          depthWrite: false,
        })
      );
      kameChargeOrb.visible = false;
      this.scene.add(kameChargeOrb);
    }

    if (isKame) {
      kameBeamGroup = new THREE.Group();
      const beamLen = 36;
      const coreGeo = new THREE.CylinderGeometry(0.28, 0.38, beamLen, 18, 1, true);
      coreGeo.rotateX(Math.PI / 2);
      coreGeo.translate(0, 0, beamLen * 0.5);
      const coreMesh = new THREE.Mesh(
        coreGeo,
        new THREE.MeshBasicMaterial({
          color: '#ffffff',
          transparent: true,
          opacity: 0.98,
          blending: THREE.AdditiveBlending,
          side: THREE.DoubleSide,
          depthWrite: false,
        })
      );

      const outerGeo = new THREE.CylinderGeometry(0.76, 1.08, beamLen, 20, 1, true);
      outerGeo.rotateX(Math.PI / 2);
      outerGeo.translate(0, 0, beamLen * 0.5);
      const outerMesh = new THREE.Mesh(
        outerGeo,
        new THREE.MeshBasicMaterial({
          color: '#38bdf8',
          transparent: true,
          opacity: 0.48,
          blending: THREE.AdditiveBlending,
          side: THREE.DoubleSide,
          depthWrite: false,
        })
      );

      const coneAGeo = new THREE.ConeGeometry(2.15, 4.8, 22, 1, true);
      coneAGeo.rotateX(-Math.PI / 2);
      coneAGeo.translate(0, 0, 2.4);
      const coneAMesh = new THREE.Mesh(
        coneAGeo,
        new THREE.MeshBasicMaterial({
          color: '#bae6fd',
          transparent: true,
          opacity: 0.42,
          blending: THREE.AdditiveBlending,
          side: THREE.DoubleSide,
          depthWrite: false,
        })
      );

      const coneBGeo = new THREE.ConeGeometry(3.1, 7.2, 22, 1, true);
      coneBGeo.rotateX(Math.PI / 2);
      coneBGeo.translate(0, 0, 4.2);
      const coneBMesh = new THREE.Mesh(
        coneBGeo,
        new THREE.MeshBasicMaterial({
          color: '#0284c7',
          transparent: true,
          opacity: 0.28,
          blending: THREE.AdditiveBlending,
          side: THREE.DoubleSide,
          depthWrite: false,
        })
      );

      kameBeamGroup.add(coreMesh, outerMesh, coneAMesh, coneBMesh);
      kameBeamGroup.visible = false;
      this.scene.add(kameBeamGroup);

      kameExplosionMesh = new THREE.Mesh(
        new THREE.SphereGeometry(2.6, 22, 16),
        new THREE.MeshBasicMaterial({
          color: '#7dd3fc',
          transparent: true,
          opacity: 0.0,
          blending: THREE.AdditiveBlending,
          depthWrite: false,
        })
      );
      kameExplosionMesh.visible = false;
      this.scene.add(kameExplosionMesh);
    }

    // Legacy dual orbs replaced by Hollow Purple bespoke prop rig
    const dualOrbBlue: THREE.Mesh | null = null;
    const dualOrbRed: THREE.Mesh | null = null;

    const finisherStart = new THREE.Vector3(origin.x, origin.y + 1.45, origin.z);
    const finisherEnd = targets.length > 0
      ? targets.reduce((acc, tg) => acc.add(tg.peakPos), new THREE.Vector3()).divideScalar(targets.length)
      : origin.clone().addScaledVector(fwd, 18).add(new THREE.Vector3(0, 12, 0));

    const sessionObj: UltimateCinematicSession = {
      active: true,
      operatorId: this.operator.id,
      style,
      title: cfg.title,
      subtitle: cfg.subtitle,
      accentColor: cfg.accentColor,
      secondaryColor: cfg.secondaryColor,
      regenColor: cfg.regenColor,
      duration,
      elapsed: 0,
      origin,
      baseYaw: this.playerYaw,
      aimDir,
      targets,
      chargeSfxFired: false,
      calloutFired: false,
      vacuumFired: false,
      stompFired: false,
      voiceFired: false,
      punchFired: false,
      explosionFired: false,
      regenFired: false,
      finisherMesh,
      finisherStart,
      finisherEnd,
      auraRing,
      chargePillar,
      kameChargeOrb,
      kameBeamGroup,
      kameExplosionMesh,
      dualOrbBlue,
      dualOrbRed,
      batch1PropRig,
      batch2PropRig,
      batch3PropRig,
      batch4PropRig,
      batch5PropRig,
      batch6PropRig,
      batch7PropRig,
      batch8PropRig,
      palette,
      voiceKey: cfg.voiceKey,
      tier: cfg.tier,
    };
    this.ultimateCinematic = sessionObj;

    // ALWAYS show hero mesh & hide first-person weapon during the full cinematic!
    if (this.playerMesh) {
      this.playerMesh.visible = true;
    }
    if (this.weaponMesh) {
      this.weaponMesh.visible = false;
    }
    this.triggerFlowingAura(this.activeSkinOverrideId || this.operator.selectedSkinId, cfg.accentColor, isKame ? 3.8 : 5.2);

    if (this.operator.id === 'saitama' && this.playerMesh?.userData?.isSaitamaV2) {
      setSaitamaExpression(this.playerMesh, 'ultimate');
    }

    const initialFrame = evaluateUltimateCinematicFrame(sessionObj);
    this.callbacks.onPowerUpActive(cfg.title, 3.0);
    this.callbacks.onUltimateCinematicChanged?.({
      active: true,
      title: cfg.title,
      subtitle: cfg.subtitle,
      phaseLabel: initialFrame.phaseLabel,
      accentColor: cfg.accentColor,
      progress: 0,
    });
  }

  private updateUltimateCinematic(delta: number) {
    const s = this.ultimateCinematic;
    if (!s) return;

    s.elapsed += delta;
    const style = s.style;
    const isKame = style === 'kamehameha';
    const isSeriousPunch = style === 'serious_punch';
    const cues = getCinematicCueTimes(style);
    const frame = evaluateUltimateCinematicFrame(s);
    const beamDir = (s.aimDir ? s.aimDir.clone() : new THREE.Vector3(-Math.sin(s.baseYaw), 0, -Math.cos(s.baseYaw))).normalize();
    const horizFwd = beamDir.clone().setY(0);
    if (horizFwd.lengthSq() < 0.001) horizFwd.set(-Math.sin(s.baseYaw), 0, -Math.cos(s.baseYaw));
    horizFwd.normalize();
    const rightVec = new THREE.Vector3(horizFwd.z, 0, -horizFwd.x).normalize();

    if (style === 'dual_ult_clash') {
      const t = s.elapsed;
      const o = s.origin;
      if (!s.clashIsNetworked && t < 5.85) {
        s.clashBotTapAccum = (s.clashBotTapAccum ?? 0) + delta * (s.clashBotTapRate ?? 6.2);
        while (s.clashBotTapAccum >= 1) {
          s.clashBotTapAccum -= 1;
          s.clashRivalTapCount = (s.clashRivalTapCount ?? 0) + 1;
          s.clashGoldPct = THREE.MathUtils.clamp((s.clashGoldPct ?? 50) - 2.9, 5, 95);
        }
        s.clashRivalFaster = (s.clashRivalTapCount ?? 0) > (s.clashTapCount ?? 0);
      }

      let pFwdDist = 0.3;
      let rFwdDist = 4.7;
      let pLatOffset = 0;
      let rLatOffset = 0;
      let pYOffset = frame.heroPosOffsetY;
      let rYOffset = frame.heroPosOffsetY;
      let pPitch = frame.heroPitch;
      let rPitch = frame.heroPitch;
      let pYaw = s.baseYaw + Math.PI + frame.heroYawOffset;
      let rYaw = s.baseYaw - frame.heroYawOffset;
      let hudPhase: 'punches' | 'kicks' | 'beams' | 'resolve' = 'punches';

      if (t < 1.8) {
        hudPhase = 'punches';
        const punchBeat = Math.floor(t / 0.3);
        const beatF = (t % 0.3) / 0.3;
        const snap = Math.sin(beatF * Math.PI);
        const drift = Math.sin(t * 2.2) * 0.45;
        const isPlayerPush = punchBeat % 2 === 0;
        const lunge = snap * 0.38;
        pFwdDist = 1.72 + drift + (isPlayerPush ? lunge : -lunge * 0.35);
        rFwdDist = 2.68 + drift + (isPlayerPush ? lunge * 0.35 : -lunge);
        pLatOffset = Math.sin(t * 6.5) * 0.22;
        rLatOffset = -pLatOffset;
        pYOffset = 0.08 + 0.22 * snap;
        rYOffset = 0.08 + 0.22 * (1 - snap * 0.5);

        if (punchBeat !== s.clashLastPunchBeat) {
          s.clashLastPunchBeat = punchBeat;
          soundEngine.playGunshot('fist', true);
          const hitMid = o
            .clone()
            .addScaledVector(horizFwd, (pFwdDist + rFwdDist) * 0.5)
            .add(new THREE.Vector3(0, 1.32 + pYOffset, 0));
          this.spawnSigilRing(hitMid, punchBeat % 2 === 0 ? '#facc15' : '#ef4444', 4.5, 220);
          this.cinemaMistManager?.spawnImpactBurst(
            hitMid,
            punchBeat % 2 === 0 ? '#facc15' : '#ef4444',
            '#ffffff',
            1.85,
            true,
            { useMist: true, useLightning: true, useShards: true, secondaryColor: '#fde047' }
          );
          this.worldSimulator?.triggerCameraShake(1.25, 0.18);
        }
      } else if (t < 3.8) {
        hudPhase = 'kicks';
        const kt = t - 1.8;
        const kickBeat = Math.floor(kt / 0.5);
        const beatF = (kt % 0.5) / 0.5;
        const snap = Math.sin(beatF * Math.PI);
        const isEven = kickBeat % 2 === 0;
        pFwdDist = 1.65 + (isEven ? snap * 0.42 : -snap * 0.22);
        rFwdDist = 2.95 + (isEven ? snap * 0.22 : -snap * 0.42);
        pLatOffset = Math.cos(kt * 4.4) * 0.34;
        rLatOffset = -pLatOffset;
        pYOffset = 0.42 + (isEven ? 1.05 * snap : 0.45 * snap);
        rYOffset = 0.42 + (isEven ? 0.45 * snap : 1.05 * snap);
        pYaw = s.baseYaw + Math.PI + (isEven ? beatF * Math.PI * 1.4 : -frame.heroYawOffset);
        rYaw = s.baseYaw + (isEven ? frame.heroYawOffset : -beatF * Math.PI * 1.4);

        if (kickBeat !== s.clashLastKickBeat) {
          s.clashLastKickBeat = kickBeat;
          soundEngine.playShockwaveImpact(2.9);
          const hitMid = o
            .clone()
            .addScaledVector(horizFwd, (pFwdDist + rFwdDist) * 0.5)
            .add(new THREE.Vector3(0, 1.45 + (pYOffset + rYOffset) * 0.5, 0));
          this.spawnSigilRing(hitMid, kickBeat % 2 === 0 ? '#facc15' : '#ef4444', 8.0, 380);
          this.cinemaMistManager?.spawnImpactBurst(
            hitMid,
            '#fde047',
            '#ef4444',
            2.65,
            true,
            { useMist: true, useLightning: true, useShards: true, secondaryColor: '#ffffff' }
          );
          this.worldSimulator?.triggerCameraShake(1.85, 0.26);
        }
      } else if (t < 5.85) {
        hudPhase = 'beams';
        pFwdDist = 0.3;
        rFwdDist = 4.7;
        const goldRatio = THREE.MathUtils.clamp((s.clashGoldPct ?? 50) / 100, 0.08, 0.92);
        const pPalm = o.clone().addScaledVector(horizFwd, 0.92).add(new THREE.Vector3(0, 1.24 + pYOffset, 0));
        const rPalm = o.clone().addScaledVector(horizFwd, 4.08).add(new THREE.Vector3(0, 1.24 + rYOffset, 0));
        const midPt = new THREE.Vector3().lerpVectors(pPalm, rPalm, goldRatio);
        const pulse = 1 + Math.sin(t * 36) * 0.16;
        if (s.clashGoldBeam) {
          s.clashGoldBeam.visible = true;
          s.clashGoldBeam.position.copy(pPalm);
          s.clashGoldBeam.lookAt(midPt);
          s.clashGoldBeam.scale.set(pulse, pulse, Math.max(0.25, pPalm.distanceTo(midPt)));
        }
        if (s.clashRedBeam) {
          s.clashRedBeam.visible = true;
          s.clashRedBeam.position.copy(rPalm);
          s.clashRedBeam.lookAt(midPt);
          s.clashRedBeam.scale.set(pulse, pulse, Math.max(0.25, rPalm.distanceTo(midPt)));
        }
        if (s.clashOrb) {
          s.clashOrb.visible = true;
          s.clashOrb.position.copy(midPt);
          s.clashOrb.scale.setScalar(1.25 + Math.sin(t * 30) * 0.32);
        }
        if (s.clashLightningGroup) {
          s.clashLightningGroup.visible = true;
          s.clashLightningGroup.position.copy(midPt);
          s.clashLightningGroup.rotation.set(t * 7, t * 11, t * 5);
          s.clashLightningGroup.scale.setScalar(1.1 + Math.sin(t * 26) * 0.35);
        }
      } else {
        hudPhase = 'resolve';
        const goldPct = s.clashGoldPct ?? 50;
        const playerWon =
          s.clashOutcome === 'player_win'
            ? true
            : s.clashOutcome === 'rival_win'
            ? false
            : goldPct >= 50;
        const ep = (t - 5.85) / Math.max(0.01, s.duration - 5.85);
        const knock = Math.min(1, ep * 1.6);
        pFwdDist = playerWon ? 0.3 + knock * 0.9 : 0.3 - knock * 2.4;
        rFwdDist = playerWon ? 4.7 + knock * 2.4 : 4.7 - knock * 0.9;
        pYOffset = playerWon ? Math.sin(ep * Math.PI) * 0.35 : Math.sin(knock * Math.PI) * 0.85;
        rYOffset = playerWon ? Math.sin(knock * Math.PI) * 0.85 : Math.sin(ep * Math.PI) * 0.35;
        pPitch = playerWon ? -0.18 : 0.45 * knock;
        rPitch = playerWon ? 0.45 * knock : -0.18;

        if (s.clashGoldBeam) s.clashGoldBeam.visible = false;
        if (s.clashRedBeam) s.clashRedBeam.visible = false;
        if (s.clashLightningGroup) s.clashLightningGroup.visible = ep < 0.6;
        if (s.clashOrb) {
          s.clashOrb.visible = true;
          s.clashOrb.scale.setScalar(1.8 + ep * 4.5);
          (s.clashOrb.material as THREE.MeshBasicMaterial).opacity = Math.max(0, 1 - ep);
        }
        if (!s.clashResolved) {
          s.clashResolved = true;
          s.clashOutcome = playerWon ? 'player_win' : 'rival_win';
          soundEngine.playUltimateExplosion(1.35, 'plasma');
          soundEngine.playShockwaveImpact(4.8);
          this.worldSimulator?.triggerCameraShake(3.2, 0.9);
          const dominance = Math.abs(goldPct - 50) / 50;
          const clashDmg = Math.min(20, Math.max(15, Math.round(15 + dominance * 5)));
          const blastPt = o.clone().addScaledVector(horizFwd, playerWon ? 4.4 : 0.8).add(new THREE.Vector3(0, 1.4, 0));
          this.cinemaMistManager?.spawnImpactBurst(
            blastPt,
            playerWon ? '#facc15' : '#ef4444',
            '#ffffff',
            3.5,
            true,
            { useMist: true, useLightning: true, useShards: true, secondaryColor: '#ffffff' }
          );
          const targetBot =
            (s.clashOpponentBotId ? this.bots.find(b => b.id === s.clashOpponentBotId && b.isAlive) : null) ||
            this.bots.find(b => b.isAlive);
          if (playerWon && targetBot) {
            const applied = this.damageBot(targetBot, clashDmg, true, 'clash_win');
            this.totalDamage += applied;
            this.shotsHit += 1;
            this.callbacks.onHitmarker(true, applied);
            this.callbacks.onPowerUpActive(`CLASH VICTORY! -${applied}% HP!`, 2.6);
          } else if (!playerWon) {
            const rivalName = s.clashOpponentName || targetBot?.name || 'Rival';
            this.damagePlayer(clashDmg, rivalName, 'Ultimate Clash', 'clash_win', true);
            this.callbacks.onPowerUpActive(`CLASH OVERPOWERED! -${clashDmg}% HP`, 2.6);
          }
        }
      }

      if (t < 3.8 && s.clashLightningGroup) {
        s.clashLightningGroup.visible = true;
        s.clashLightningGroup.position.set(
          o.x + horizFwd.x * ((pFwdDist + rFwdDist) * 0.5),
          o.y + 0.85 + (pYOffset + rYOffset) * 0.5,
          o.z + horizFwd.z * ((pFwdDist + rFwdDist) * 0.5)
        );
        s.clashLightningGroup.rotation.set(t * 9, t * 13, t * 7);
        s.clashLightningGroup.scale.setScalar(0.85 + Math.sin(t * 28) * 0.25);
      }

      if (this.playerMesh) {
        this.playerMesh.visible = true;
        this.playerMesh.position.set(
          o.x + horizFwd.x * pFwdDist + rightVec.x * pLatOffset,
          o.y + pYOffset,
          o.z + horizFwd.z * pFwdDist + rightVec.z * pLatOffset
        );
        this.playerMesh.rotation.set(pPitch, pYaw, 0);
        const lLeg = this.playerMesh.userData?.leftLegGroup as THREE.Object3D | undefined;
        const rLeg = this.playerMesh.userData?.rightLegGroup as THREE.Object3D | undefined;
        const lArm = this.playerMesh.userData?.leftArmGroup as THREE.Object3D | undefined;
        const rArm = this.playerMesh.userData?.rightArmGroup as THREE.Object3D | undefined;
        if (lLeg) lLeg.rotation.x = frame.leftLegRotX;
        if (rLeg) rLeg.rotation.x = frame.rightLegRotX;
        if (lArm) {
          lArm.rotation.x = frame.leftArmRotX;
          lArm.rotation.z = frame.leftArmRotZ;
        }
        if (rArm) {
          rArm.rotation.x = frame.rightArmRotX;
          rArm.rotation.z = frame.rightArmRotZ;
        }
        if (s.clashGoldAuraRing) {
          s.clashGoldAuraRing.position.set(this.playerMesh.position.x, o.y + 0.08, this.playerMesh.position.z);
          s.clashGoldAuraRing.scale.setScalar(1.0 + Math.sin(t * 20) * 0.16);
        }
      }
      if (s.clashRivalMesh) {
        s.clashRivalMesh.visible = true;
        s.clashRivalMesh.position.set(
          o.x + horizFwd.x * rFwdDist + rightVec.x * rLatOffset,
          o.y + rYOffset,
          o.z + horizFwd.z * rFwdDist + rightVec.z * rLatOffset
        );
        s.clashRivalMesh.rotation.set(rPitch, rYaw, 0);
        const lLeg = s.clashRivalMesh.userData?.leftLegGroup as THREE.Object3D | undefined;
        const rLeg = s.clashRivalMesh.userData?.rightLegGroup as THREE.Object3D | undefined;
        const lArm = s.clashRivalMesh.userData?.leftArmGroup as THREE.Object3D | undefined;
        const rArm = s.clashRivalMesh.userData?.rightArmGroup as THREE.Object3D | undefined;
        if (lLeg) lLeg.rotation.x = frame.rightLegRotX;
        if (rLeg) rLeg.rotation.x = frame.leftLegRotX;
        if (lArm) {
          lArm.rotation.x = frame.rightArmRotX;
          lArm.rotation.z = -frame.rightArmRotZ;
        }
        if (rArm) {
          rArm.rotation.x = frame.leftArmRotX;
          rArm.rotation.z = -frame.leftArmRotZ;
        }
        if (s.clashRedAuraRing) {
          s.clashRedAuraRing.position.set(s.clashRivalMesh.position.x, o.y + 0.08, s.clashRivalMesh.position.z);
          s.clashRedAuraRing.scale.setScalar(1.0 + Math.cos(t * 20) * 0.16);
        }
      }

      if (this.ultimateActionLight) {
        this.ultimateActionLight.color.set(t >= 3.8 && (s.clashGoldPct ?? 50) < 50 ? '#ef4444' : '#facc15');
        this.ultimateActionLight.position.set(o.x + horizFwd.x * 2.5, o.y + 2.6, o.z + horizFwd.z * 2.5);
        this.ultimateActionLight.intensity = 38 + Math.sin(t * 28) * 12;
      }

      const simShake = this.worldSimulator?.sampleCameraShake() ?? { pitchOffset: 0, yawOffset: 0, rollOffset: 0 };
      const camRay = frame.camPos.clone().sub(frame.camLookAt);
      const fullDist = camRay.length();
      const safeCamPos = frame.camPos.clone();
      if (fullDist > 0.01 && this.builtMap) {
        const clippedDist = clipCameraRayAgainstObstacles(
          frame.camLookAt,
          frame.camPos,
          this.builtMap.obstacles,
          this.snappedFloraIds
        );
        if (clippedDist < fullDist) {
          safeCamPos.copy(frame.camLookAt).addScaledVector(camRay.divideScalar(fullDist), Math.max(1.25, clippedDist));
        }
      }
      const groundAtCam = this.worldSimulator
        ? this.worldSimulator.getGroundHeightAt(safeCamPos.x, safeCamPos.z)
        : 0;
      safeCamPos.y = Math.max(groundAtCam + 0.52, safeCamPos.y + simShake.pitchOffset * 1.4);
      this.camera.position.copy(safeCamPos);
      this.camera.fov = THREE.MathUtils.damp(this.camera.fov, frame.camFov, 10, delta);
      this.camera.updateProjectionMatrix();
      this.camera.lookAt(frame.camLookAt);

      this.callbacks.onDualUltimateClashChanged?.({
        active: true,
        clashId: s.clashId || 'duel_clash',
        playerName: this.operatorName,
        rivalName: s.clashOpponentName || 'Rival',
        goldPct: Math.round(s.clashGoldPct ?? 50),
        playerTaps: s.clashTapCount ?? 0,
        rivalTaps: s.clashRivalTapCount ?? 0,
        rivalFaster: Boolean(s.clashRivalFaster),
        phase: hudPhase,
        remainingSec: Math.max(0, Number((5.85 - t).toFixed(1))),
        outcome: s.clashOutcome || 'fighting',
      });
      this.callbacks.onUltimateCinematicChanged?.({
        active: true,
        title: s.title,
        subtitle: s.subtitle,
        phaseLabel: frame.phaseLabel,
        accentColor: '#facc15',
        progress: Math.min(1, s.elapsed / s.duration),
      });
      if (s.elapsed >= s.duration) {
        this.skipUltimateCinematic();
      }
      return;
    }

    // 0. Trigger Ground Rumble + Ascending Charge Riser right at t=0.05s
    if (!s.chargeSfxFired && s.elapsed >= 0.05) {
      s.chargeSfxFired = true;
      if (style === 'zenitsu_flaming_thunder') {
        soundEngine.playZenitsuBreathInhale();
        soundEngine.playZenitsuOverdriveCharge();
        soundEngine.duckMusic(0.04, 2.7, 0.03, 0.4);
      } else if (style === 'tanjiro_sun_halo_dragon') {
        soundEngine.playTanjiroWaterFlux();
        soundEngine.duckMusic(0.08, 3.0, 0.04, 0.5);
      } else if (style === 'muzan_black_blood') {
        soundEngine.playMuzanEclipseIntro();
        soundEngine.duckMusic(0.05, 3.4, 0.04, 0.6);
      } else if (style === 'rimuru_void_azathoth') {
        soundEngine.playRimuruMegiddoIntro();
        soundEngine.duckMusic(0.08, 3.6, 0.04, 0.55);
      } else if (style === 'jinwoo_shadow_monarch') {
        soundEngine.playJinwooSystemAlert();
        soundEngine.duckMusic(0.06, 3.8, 0.04, 0.55);
      } else {
        soundEngine.playUltimatePhaseSfx(s.operatorId, 'charge', s.voiceKey);
      }
      this.worldSimulator?.triggerCameraShake(style === 'black_flash' ? 0.9 : 1.2, 0.85);
      this.spawnSigilRing(s.origin.clone().add(new THREE.Vector3(0, 0.25, 0)), s.accentColor, isKame ? 10 : 14, 520);
    }

    // 0b. Stage 1 Callout Voice locked to each hero's unique timing
    if (!s.calloutFired && s.elapsed >= cues.calloutAt) {
      s.calloutFired = true;
      soundEngine.playUltimateCalloutVoice(s.operatorId, s.voiceKey);
    }

    // 1. Saitama-only Seismic Foot Stomp Crater
    if (cues.stompAt !== null && !s.stompFired && s.elapsed >= cues.stompAt) {
      s.stompFired = true;
      soundEngine.playShockwaveImpact(6.0);
      soundEngine.playGroundRumble(1.4, 1.25);
      this.worldSimulator?.triggerCinematicCraterStomp(s.origin, 14.5, 1.65, s.accentColor);
      this.spawnSigilRing(s.origin.clone().add(new THREE.Vector3(0, 0.3, 0)), s.accentColor, 18, 620);
      this.cinemaMistManager?.spawnImpactBurst(
        s.origin.clone().add(new THREE.Vector3(0, 0.6, 0)),
        s.accentColor,
        s.palette.mistColor,
        2.8,
        true,
        { useMist: true, useLightning: true, useShards: true, secondaryColor: s.secondaryColor }
      );
      if (s.chargePillar) {
        (s.chargePillar.material as THREE.MeshBasicMaterial).opacity = 0.45;
      }
    }

    // 2. Pre-Climax Vacuum Compression + deep music duck
    if (!s.vacuumFired && s.elapsed >= cues.vacuumAt) {
      s.vacuumFired = true;
      soundEngine.playUltimatePhaseSfx(s.operatorId, 'vacuum', s.voiceKey);
      soundEngine.duckMusic(0.08, 2.8, 0.03, 0.5);
    }

    // 2b. Zenitsu Katana Thumb Click (Right thumb flicks tsuba guard up — click!)
    if (style === 'zenitsu_flaming_thunder' && !s.zenitsuClickFired && s.elapsed >= 2.72) {
      s.zenitsuClickFired = true;
      soundEngine.playKatanaThumbClick();
      this.worldSimulator?.triggerCameraShake(0.85, 0.2);
    }

    // 2c. Tanjiro Water -> Hinokami Kagura Sun Ignition Steam Flash!
    if (style === 'tanjiro_sun_halo_dragon' && !s.tanjiroIgniteFired && s.elapsed >= 1.75) {
      s.tanjiroIgniteFired = true;
      soundEngine.playTanjiroSunIgnition();
      this.worldSimulator?.triggerCameraShake(1.65, 0.48);
      this.cinemaMistManager?.spawnImpactBurst(
        s.origin.clone().add(new THREE.Vector3(0, 1.4, 0)),
        '#fbbf24',
        '#fff7ed',
        2.6,
        true,
        { useMist: true, useLightning: false, useShards: true, secondaryColor: '#ef4444' }
      );
    }

    // 2d. Rimuru Ciel Sacred Geometry Lock-On & Beelzebuth Vortex Ignition
    if (style === 'rimuru_void_azathoth' && !s.rimuruCielFired && s.elapsed >= 1.75) {
      s.rimuruCielFired = true;
      soundEngine.playRimuruCielAnalysis();
      this.worldSimulator?.triggerCameraShake(0.95, 0.35);
      this.spawnSigilRing(s.origin.clone().add(new THREE.Vector3(0, 0.28, 0)), '#fde047', 16, 620);
    }
    if (style === 'rimuru_void_azathoth' && !s.rimuruVortexFired && s.elapsed >= 3.05) {
      s.rimuruVortexFired = true;
      soundEngine.playRimuruBeelzebuthVortex();
      this.worldSimulator?.triggerCameraShake(1.45, 0.72);
    }

    // 2e. Sung Jin-Woo ARISE Rumble (7 Shadow Soldiers emerge)
    if (style === 'jinwoo_shadow_monarch' && !s.jinwooAriseFired && s.elapsed >= 1.75) {
      s.jinwooAriseFired = true;
      soundEngine.playJinwooAriseRumble();
      this.worldSimulator?.triggerCameraShake(1.75, 0.65);
      this.spawnSigilRing(s.origin.clone().add(new THREE.Vector3(0, 0.24, 0)), '#9333ea', 16, 620);
    }

    // 2f. Gojo Unlimited Void Domain Chime
    if (style === 'hollow_purple' && !s.gojoDomainFired && s.elapsed >= 0.35) {
      s.gojoDomainFired = true;
      soundEngine.playGojoDomainExpand();
      this.worldSimulator?.triggerCameraShake(1.1, 0.4);
    }

    // 2g. Naruto Base Shadow Clone Poof & Rasenshuriken Spin
    if (style === 'naruto_shadow_clone' && !s.narutoPoofFired && s.elapsed >= 0.7) {
      s.narutoPoofFired = true;
      soundEngine.playNarutoSmokePoof();
      this.worldSimulator?.triggerCameraShake(1.1, 0.35);
    }
    if (style === 'naruto_shadow_clone' && !s.narutoRasenshurikenFired && s.elapsed >= 3.25) {
      s.narutoRasenshurikenFired = true;
      soundEngine.playNarutoRasenshurikenSpin();
    }

    // 2h. Naruto Kurama Awakening Roar
    if (style === 'naruto_kurama_bijuu' && !s.narutoKuramaRoarFired && s.elapsed >= 0.75) {
      s.narutoKuramaRoarFired = true;
      soundEngine.playKuramaRoar();
      this.worldSimulator?.triggerCameraShake(1.85, 0.75);
    }

    // 2i. Luffy Gear 4 Haki Coil & Gear 5 Drums of Liberation
    if (style === 'luffy_gear_evolution' && !s.luffyGear4Fired && s.elapsed >= 1.55) {
      s.luffyGear4Fired = true;
      soundEngine.playLuffyHakiCoil();
      this.worldSimulator?.triggerCameraShake(1.3, 0.45);
    }
    if (style === 'luffy_gear_evolution' && !s.luffyDrumsFired && s.elapsed >= 3.35) {
      s.luffyDrumsFired = true;
      soundEngine.playLuffyDrumsOfLiberation();
      this.worldSimulator?.triggerCameraShake(1.9, 0.85);
      this.spawnSigilRing(s.origin.clone().add(new THREE.Vector3(0, 0.22, 0)), '#f8fafc', 18, 650);
    }

    // 2j. Batch 8 & Yuji Shrine Phase SFX
    if (style === 'black_flash' && !s.yujiShrineFired && s.elapsed >= 2.2) {
      s.yujiShrineFired = true;
      soundEngine.playGroundRumble(1.1, 0.85);
      this.worldSimulator?.triggerCameraShake(1.3, 0.55);
    }
    if (style === 'garou_cosmic_fear' && !s.garouCosmicFired && s.elapsed >= 1.7) {
      s.garouCosmicFired = true;
      soundEngine.playGarouWaterFlow();
      this.worldSimulator?.triggerCameraShake(1.4, 0.55);
    }
    if (style === 'sasuke_indras_arrow' && !s.sasukeSusanooFired && s.elapsed >= 1.55) {
      s.sasukeSusanooFired = true;
      soundEngine.playSasukeRinneganChime();
      this.worldSimulator?.triggerCameraShake(1.6, 0.65);
    }
    if (style === 'sasuke_indras_arrow' && !s.sasukeKirinFired && s.elapsed >= 3.25) {
      s.sasukeKirinFired = true;
      soundEngine.playShazamThunder();
    }
    if (style === 'anos_venuzdonoa_egil' && !s.anosEyesFired && s.elapsed >= 1.3) {
      s.anosEyesFired = true;
      soundEngine.playAnosDemonCircle();
      this.worldSimulator?.triggerCameraShake(1.35, 0.55);
    }
    if (style === 'anos_venuzdonoa_egil' && !s.anosSlashFired && s.elapsed >= 2.4) {
      s.anosSlashFired = true;
      soundEngine.playShockwaveImpact(4.4);
    }
    if (style === 'itachi_tsukuyomi' && !s.itachiCrowFired && s.elapsed >= 0.45) {
      s.itachiCrowFired = true;
      soundEngine.playItachiCrows();
      this.worldSimulator?.triggerCameraShake(1.15, 0.45);
    }
    if (style === 'itachi_tsukuyomi' && !s.itachiAmaterasuFired && s.elapsed >= 3.1) {
      s.itachiAmaterasuFired = true;
      soundEngine.playHeroSignature('flame', true);
      this.worldSimulator?.triggerCameraShake(1.5, 0.55);
    }

    // 3. Stage 2 Climax Scream + Bespoke Release Effects
    if (!s.punchFired && s.elapsed >= cues.releaseAt) {
      s.punchFired = true;
      s.voiceFired = true;
      soundEngine.playUltimateScreamVoice(s.operatorId, s.voiceKey);
      soundEngine.playUltimatePhaseSfx(s.operatorId, 'release', s.voiceKey);
      this.triggerFlowingAura(this.activeSkinOverrideId || this.operator.selectedSkinId, s.accentColor, 4.2);
      this.worldSimulator?.triggerCameraShake(isKame ? 3.5 : style === 'black_flash' ? 3.4 : 3.0, isKame ? 1.35 : 1.05);

      if (isKame) {
        const craterPos = s.origin.clone().addScaledVector(horizFwd, 4.2);
        this.worldSimulator?.onHeavyPunchThrown(craterPos, beamDir.clone().multiplyScalar(135), 4.8);
        this.worldSimulator?.triggerCinematicCraterStomp(craterPos, 13.5, 1.55, '#38bdf8');
        this.triggerHeroOmniClip(this.findOmniClipTargetCenter(beamDir, 26), {
          strikeCount: 12,
          radius: 6.4,
          isSerious: true,
          customWaveColor: '#38bdf8',
        });
        const dmg = this.quadDamageTimer > 0 ? 520 : 260;
        this.bots.filter(b => b.isAlive).forEach(bot => {
          const toBot = bot.pos.clone().sub(s.origin);
          if (toBot.length() < 38 && beamDir.angleTo(toBot) < 0.48) {
            const applied = this.damageBot(bot, dmg, true, 'ultimate');
            this.callbacks.onHitmarker(true, applied);
            this.totalDamage += applied;
            this.shotsHit += 1;
          }
        });
      } else if (style === 'saiyan_awakening') {
        this.cinemaMistManager?.spawnImpactBurst(
          s.origin.clone().add(new THREE.Vector3(0, 1.4, 0)),
          '#facc15',
          '#fde047',
          3.1,
          true,
          { useMist: true, useLightning: true, useShards: true, secondaryColor: '#38bdf8' }
        );
      } else if (style === 'hollow_purple') {
        const pathMid = s.origin.clone().addScaledVector(horizFwd, 12).add(new THREE.Vector3(0, 1.8, 0));
        this.cinemaMistManager?.spawnImpactBurst(
          pathMid,
          '#a855f7',
          '#c084fc',
          3.0,
          true,
          { useMist: true, useLightning: true, useShards: true, secondaryColor: '#38bdf8' }
        );
      } else if (style === 'black_flash') {
        const hitPos = s.origin.clone().addScaledVector(horizFwd, 2.4).add(new THREE.Vector3(0, 1.35, 0));
        this.cinemaMistManager?.spawnImpactBurst(
          hitPos,
          '#dc2626',
          '#09090b',
          3.2,
          true,
          { useMist: true, useLightning: true, useShards: true, secondaryColor: '#09090b' }
        );
        this.worldSimulator?.onHeavyPunchThrown(hitPos, horizFwd.clone().multiplyScalar(145), 4.6);
      } else if (style === 'omega_sovereign') {
        this.cinemaMistManager?.spawnImpactBurst(
          s.origin.clone().add(new THREE.Vector3(0, 2.4, 0)),
          '#c084fc',
          '#fbbf24',
          3.3,
          true,
          { useMist: true, useLightning: true, useShards: true, secondaryColor: '#38bdf8' }
        );
      } else if (style === 'solar_flare') {
        // Aerial Solar Flare high in the sky — NO ground crater stomp!
        this.cinemaMistManager?.spawnImpactBurst(
          s.origin.clone().add(new THREE.Vector3(0, 11.8, 0)),
          '#fef08a',
          '#fb923c',
          3.8,
          true,
          { useMist: true, useLightning: true, useShards: true, secondaryColor: '#ef4444' }
        );
      } else if (style === 'infinite_mass_punch') {
        // Speed Force Tornado climax — wind & lightning vortex burst, NO ground kick/stomp!
        this.cinemaMistManager?.spawnImpactBurst(
          s.origin.clone().addScaledVector(horizFwd, 8.0).add(new THREE.Vector3(0, 3.2, 0)),
          '#38bdf8',
          '#facc15',
          3.4,
          true,
          { useMist: true, useLightning: true, useShards: true, secondaryColor: '#facc15' }
        );
      } else if (style === 'bifrost_god_blast') {
        this.worldSimulator?.triggerCinematicCraterStomp(s.origin, 20.0, 1.9, '#38bdf8');
        soundEngine.playShazamThunder();
      } else if (style === 'proton_cannon') {
        const cannonTip = s.origin.clone().addScaledVector(horizFwd, 4.0).add(new THREE.Vector3(0, 1.4, 0));
        this.cinemaMistManager?.spawnImpactBurst(
          cannonTip,
          '#38bdf8',
          '#fde047',
          2.8,
          true,
          { useMist: true, useLightning: true, useShards: true, secondaryColor: '#ffffff' }
        );
      } else if (style === 'mirror_dimension') {
        const cagePos = s.origin.clone().addScaledVector(horizFwd, 6.5).add(new THREE.Vector3(0, 2.2, 0));
        this.cinemaMistManager?.spawnImpactBurst(
          cagePos,
          '#22c55e',
          '#f59e0b',
          3.1,
          true,
          { useMist: true, useLightning: false, useShards: true, secondaryColor: '#38bdf8' }
        );
      } else if (style === 'lantern_construct_assault') {
        // Aerial deep-space emerald cage implosion — NO ground stomp, NO hammer punch!
        this.cinemaMistManager?.spawnImpactBurst(
          s.origin.clone().addScaledVector(horizFwd, 8.0).add(new THREE.Vector3(0, 5.5, 0)),
          '#22c55e',
          '#bbf7d0',
          3.4,
          true,
          { useMist: true, useLightning: false, useShards: true, secondaryColor: '#4ade80' }
        );
      } else if (style === 'shazam_living_lightning') {
        this.worldSimulator?.triggerCinematicCraterStomp(s.origin, 19.0, 1.8, '#facc15');
        soundEngine.playShazamThunder();
      } else if (style === 'batwing_orbital_strike') {
        // Bat Swarm & Batmobile chase begins — dramatic shadow pulse, NO ground stomp!
        soundEngine.playShockwaveImpact(2.6);
      } else if (style === 'amazonian_shockwave') {
        this.worldSimulator?.triggerCinematicCraterStomp(s.origin, 22.0, 1.65, '#f59e0b');
        this.cinemaMistManager?.spawnImpactBurst(
          s.origin.clone().add(new THREE.Vector3(0, 1.4, 0)),
          '#fde047',
          '#ffffff',
          3.2,
          true,
          { useMist: true, useLightning: true, useShards: true, secondaryColor: '#38bdf8' }
        );
      } else if (style === 'atlantean_tsunami') {
        const wavePos = s.origin.clone().addScaledVector(horizFwd, 8.0).add(new THREE.Vector3(0, 2.2, 0));
        this.cinemaMistManager?.spawnImpactBurst(
          wavePos,
          '#06b6d4',
          '#e0f2fe',
          3.2,
          true,
          { useMist: true, useLightning: false, useShards: true, secondaryColor: '#38bdf8' }
        );
      } else if (style === 'maximum_spider_web') {
        this.cinemaMistManager?.spawnImpactBurst(
          s.origin.clone().add(new THREE.Vector3(0, 1.1, 0)),
          '#38bdf8',
          '#f8fafc',
          2.9,
          true,
          { useMist: true, useLightning: true, useShards: true, secondaryColor: '#ef4444' }
        );
      } else if (style === 'chaos_reality_erasure') {
        this.cinemaMistManager?.spawnImpactBurst(
          s.origin.clone().add(new THREE.Vector3(0, 2.0, 0)),
          '#fb7185',
          '#ffe4e6',
          3.3,
          true,
          { useMist: true, useLightning: false, useShards: true, secondaryColor: '#e11d48' }
        );
        soundEngine.playUltimateExplosion(1.1, 'void');
      } else if (style === 'aether_five_elements') {
        this.cinemaMistManager?.spawnImpactBurst(
          s.origin.clone().add(new THREE.Vector3(0, 2.6, 0)),
          '#a855f7',
          '#fde047',
          3.3,
          true,
          { useMist: true, useLightning: true, useShards: true, secondaryColor: '#38bdf8' }
        );
        soundEngine.playArcaneNova();
      } else if (style === 'truth_omniscient_verdict') {
        this.cinemaMistManager?.spawnImpactBurst(
          s.origin.clone().add(new THREE.Vector3(0, 2.2, 0)),
          '#fde047',
          '#38bdf8',
          3.2,
          true,
          { useMist: true, useLightning: true, useShards: true, secondaryColor: '#ffffff' }
        );
        soundEngine.playTruthChime();
      } else if (style === 'heiliea_seraphic_starfall') {
        this.cinemaMistManager?.spawnImpactBurst(
          s.origin.clone().add(new THREE.Vector3(0, 2.4, 0)),
          '#f472b6',
          '#fde047',
          3.1,
          true,
          { useMist: true, useLightning: false, useShards: true, secondaryColor: '#fbcfe8' }
        );
        soundEngine.playHeilieaChord();
      } else if (style === 'the_baby_cosmic_tantrum') {
        this.worldSimulator?.triggerCinematicCraterStomp(s.origin, 22.0, 1.8, '#38bdf8');
        soundEngine.playBabyTantrum(true);
      } else if (style === 'dre_omega_mixtape') {
        this.worldSimulator?.triggerCinematicCraterStomp(s.origin, 22.0, 1.85, '#f97316');
        soundEngine.playDreBass(true);
      } else if (style === 'spectre_neon_overdrive') {
        this.cinemaMistManager?.spawnImpactBurst(
          s.origin.clone().add(new THREE.Vector3(0, 1.5, 0)),
          '#ec4899',
          '#06b6d4',
          2.9,
          true,
          { useMist: true, useLightning: true, useShards: true, secondaryColor: '#22d3ee' }
        );
      } else if (style === 'vanguard_arctic_blizzard') {
        this.cinemaMistManager?.spawnImpactBurst(
          s.origin.clone().add(new THREE.Vector3(0, 1.8, 0)),
          '#0ea5e9',
          '#e0f2fe',
          3.0,
          true,
          { useMist: true, useLightning: false, useShards: true, secondaryColor: '#38bdf8' }
        );
      } else if (style === 'reaper_orbital_extermination') {
        const targetPos = s.origin.clone().addScaledVector(horizFwd, 10.5).add(new THREE.Vector3(0, 1.5, 0));
        this.cinemaMistManager?.spawnImpactBurst(
          targetPos,
          '#ef4444',
          '#f97316',
          3.1,
          true,
          { useMist: true, useLightning: true, useShards: true, secondaryColor: '#fde047' }
        );
      } else if (style === 'king_hellfire_cannon') {
        const beamTip = s.origin.clone().addScaledVector(horizFwd, 8.5).add(new THREE.Vector3(0, 1.5, 0));
        this.cinemaMistManager?.spawnImpactBurst(
          beamTip,
          '#fbbf24',
          '#ef4444',
          3.4,
          true,
          { useMist: true, useLightning: true, useShards: true, secondaryColor: '#fef08a' }
        );
      } else if (style === 'zenitsu_flaming_thunder') {
        const dragonCenter =
          s.targets.length > 0
            ? s.targets.reduce((acc, tg) => acc.add(tg.startPos), new THREE.Vector3()).divideScalar(s.targets.length)
            : s.origin.clone().addScaledVector(horizFwd, 9.5);
        this.cinemaMistManager?.spawnImpactBurst(
          dragonCenter.clone().add(new THREE.Vector3(0, 1.8, 0)),
          '#facc15',
          '#38bdf8',
          3.5,
          true,
          { useMist: true, useLightning: true, useShards: true, secondaryColor: '#fef08a' }
        );
        soundEngine.playGodspeedSonicBoom();
        soundEngine.playZenitsuThunder(true);
      } else if (style === 'tanjiro_sun_halo_dragon') {
        const sunCenter =
          s.targets.length > 0
            ? s.targets.reduce((acc, tg) => acc.add(tg.startPos), new THREE.Vector3()).divideScalar(s.targets.length)
            : s.origin.clone().addScaledVector(horizFwd, 9.5);
        this.cinemaMistManager?.spawnImpactBurst(
          sunCenter.clone().add(new THREE.Vector3(0, 1.6, 0)),
          '#ef4444',
          '#fbbf24',
          3.4,
          true,
          { useMist: true, useLightning: false, useShards: true, secondaryColor: '#fef08a' }
        );
        soundEngine.playTanjiroSolarSlash(0);
      } else if (style === 'muzan_black_blood') {
        this.worldSimulator?.triggerCinematicCraterStomp(s.origin, 19.0, 1.75, '#dc2626');
        this.cinemaMistManager?.spawnImpactBurst(
          s.origin.clone().add(new THREE.Vector3(0, 1.4, 0)),
          '#e11d48',
          '#3b0764',
          3.4,
          true,
          { useMist: true, useLightning: false, useShards: true, secondaryColor: '#fda4af' }
        );
        soundEngine.playMuzanBlackBloodShockwave();
      } else if (style === 'rimuru_void_azathoth') {
        const voidCenter =
          s.targets.length > 0
            ? s.targets.reduce((acc, tg) => acc.add(tg.startPos), new THREE.Vector3()).divideScalar(s.targets.length)
            : s.origin.clone().addScaledVector(horizFwd, 8.5);
        this.worldSimulator?.triggerCinematicCraterStomp(voidCenter, 18.0, 1.65, '#38bdf8');
        this.cinemaMistManager?.spawnImpactBurst(
          voidCenter.clone().add(new THREE.Vector3(0, 2.0, 0)),
          '#38bdf8',
          '#e0e7ff',
          3.8,
          true,
          { useMist: true, useLightning: true, useShards: true, secondaryColor: '#a855f7' }
        );
        soundEngine.playRimuruAzathothCollapse();
      } else if (style === 'jinwoo_shadow_monarch') {
        const domainCenter =
          s.targets.length > 0
            ? s.targets.reduce((acc, tg) => acc.add(tg.startPos), new THREE.Vector3()).divideScalar(s.targets.length)
            : s.origin.clone().addScaledVector(horizFwd, 8.8);
        this.worldSimulator?.triggerCinematicCraterStomp(domainCenter, 17.5, 1.7, '#9333ea');
        this.cinemaMistManager?.spawnImpactBurst(
          domainCenter.clone().add(new THREE.Vector3(0, 1.8, 0)),
          '#9333ea',
          '#090316',
          3.7,
          true,
          { useMist: true, useLightning: true, useShards: true, secondaryColor: '#38bdf8' }
        );
        soundEngine.playJinwooDomainDetonation();
      } else {
        // Saitama Serious Punch forward compression shockwave
        const wavePos = s.origin.clone().addScaledVector(horizFwd, 10);
        this.worldSimulator?.onHeavyPunchThrown(wavePos, horizFwd.clone().multiplyScalar(160), 5.6);
        this.triggerHeroOmniClip(wavePos, {
          strikeCount: 14,
          radius: 8.2,
          isSerious: true,
          useFists: true,
        });
      }
    }

    // 4. Heavy Sub-Bass Earthquake Explosion & Target Wipe (bespoke per hero!)
    if (!s.explosionFired && s.elapsed >= cues.explosionAt) {
      s.explosionFired = true;
      if (style === 'zenitsu_flaming_thunder') {
        soundEngine.playKatanaResheath();
        soundEngine.playUltimateExplosion(1.2, 'thunder');
      } else {
        soundEngine.playUltimatePhaseSfx(s.operatorId, 'explosion', s.voiceKey);
      }
      this.worldSimulator?.triggerCameraShake(3.5, 1.05);
      const isGroundSlamHero =
        isSeriousPunch ||
        style === 'dre_omega_mixtape' ||
        style === 'shazam_living_lightning' ||
        style === 'bifrost_god_blast' ||
        style === 'amazonian_shockwave' ||
        style === 'the_baby_cosmic_tantrum' ||
        style === 'muzan_black_blood';
      const targetAvg =
        s.targets.length > 0
          ? s.targets.reduce((acc, tg) => acc.add(tg.startPos), new THREE.Vector3()).divideScalar(s.targets.length)
          : s.origin.clone().addScaledVector(horizFwd, 9.5);
      const blastCenter =
        isKame || style === 'hollow_purple' || style === 'proton_cannon'
          ? s.origin.clone().addScaledVector(horizFwd, 18)
          : style === 'batwing_orbital_strike' || style === 'atlantean_tsunami' || style === 'reaper_orbital_extermination'
          ? s.origin.clone().addScaledVector(horizFwd, 11.5)
          : style === 'king_hellfire_cannon' || style === 'zenitsu_flaming_thunder' || style === 'tanjiro_sun_halo_dragon' || style === 'muzan_black_blood' || style === 'rimuru_void_azathoth' || style === 'jinwoo_shadow_monarch' || style === 'naruto_shadow_clone' || style === 'naruto_kurama_bijuu' || style === 'luffy_gear_evolution' || style === 'garou_cosmic_fear' || style === 'sasuke_indras_arrow' || style === 'anos_venuzdonoa_egil' || style === 'itachi_tsukuyomi'
          ? targetAvg
          : style === 'solar_flare'
          ? s.origin.clone().add(new THREE.Vector3(0, 11.2, 0))
          : style === 'lantern_construct_assault'
          ? s.origin.clone().addScaledVector(horizFwd, 8.0).add(new THREE.Vector3(0, 5.5, 0))
          : style === 'mirror_dimension'
          ? s.origin.clone().addScaledVector(horizFwd, 6.5)
          : isSeriousPunch
          ? s.finisherEnd.clone()
          : s.origin.clone();
      if (isGroundSlamHero) {
        this.worldSimulator?.triggerCinematicCraterStomp(blastCenter, 16.0, 1.75, s.accentColor);
      }
      this.cinemaMistManager?.spawnImpactBurst(
        blastCenter,
        s.accentColor,
        s.palette.mistColor,
        3.15,
        true,
        { useMist: true, useLightning: true, useShards: true, secondaryColor: s.secondaryColor }
      );
      if (!isSeriousPunch && !isKame) {
        for (const tg of s.targets) {
          if (!tg.destroyed) {
            const bot = this.bots.find(b => b.id === tg.botId);
            if (bot && bot.isAlive) {
              const applied = this.damageBot(bot, 9999, true, 'ultimate');
              this.totalDamage += applied;
              this.shotsHit += 1;
            }
            tg.destroyed = true;
          }
        }
      }
    }

    // 4b. Zenitsu Overdrive Aftermath Braking & Scalding Steam Hiss
    if (style === 'zenitsu_flaming_thunder' && !s.zenitsuSteamFired && s.elapsed >= 4.80) {
      s.zenitsuSteamFired = true;
      soundEngine.playSteamHiss();
      this.worldSimulator?.triggerCameraShake(1.5, 0.45);
    }

    // 4c. Tanjiro Dawn Resolution Warmth Chime (+35 HP)
    if (style === 'tanjiro_sun_halo_dragon' && !s.tanjiroDawnFired && s.elapsed >= 5.20) {
      s.tanjiroDawnFired = true;
      soundEngine.playTanjiroDawnResolve();
    }

    // 4d. Muzan Cellular Regeneration Pulse (+45 HP)
    if (style === 'muzan_black_blood' && !s.muzanRegenSfxFired && s.elapsed >= 5.15) {
      s.muzanRegenSfxFired = true;
      soundEngine.playMuzanRegenPulse();
    }

    // 4e. Rimuru Companion Slime Pop & Mana Restore (+40 HP)
    if (style === 'rimuru_void_azathoth' && !s.rimuruSlimeFired && s.elapsed >= 5.85) {
      s.rimuruSlimeFired = true;
      soundEngine.playRimuruSlimeRestore();
    }

    // 5. Optional World Regeneration Wave
    if (cues.regenAt !== null && !s.regenFired && s.elapsed >= cues.regenAt) {
      s.regenFired = true;
      this.worldSimulator?.triggerCinematicWorldRegen(s.origin, s.regenColor);
    }

    // Update bespoke 3D prop rigs (Batch 1 & Batch 2)
    if (s.batch1PropRig) {
      updateBatch1PropRig(
        s.batch1PropRig,
        s.elapsed,
        s.duration,
        s.origin,
        horizFwd,
        rightVec,
        frame.heroPosOffsetY
      );
    }
    const targetWorldPts = s.targets.map(tg => tg.startPos);
    if (s.batch2PropRig) {
      updateBatch2PropRig(
        s.batch2PropRig,
        s.elapsed,
        s.duration,
        s.origin,
        horizFwd,
        rightVec,
        frame.heroPosOffsetY,
        targetWorldPts
      );
    }
    if (s.batch3PropRig) {
      updateBatch3PropRig(
        s.batch3PropRig,
        s.elapsed,
        s.duration,
        s.origin,
        horizFwd,
        rightVec,
        frame.heroPosOffsetY,
        targetWorldPts
      );
    }
    if (s.batch4PropRig) {
      updateBatch4PropRig(
        s.batch4PropRig,
        s.elapsed,
        s.duration,
        s.origin,
        horizFwd,
        rightVec,
        frame.heroPosOffsetY
      );
    }
    if (s.batch5PropRig) {
      updateBatch5PropRig(
        s.batch5PropRig,
        s.elapsed,
        s.duration,
        s.origin,
        horizFwd,
        rightVec,
        frame.heroPosOffsetY
      );
    }
    if (s.batch6PropRig) {
      updateBatch6PropRig(
        s.batch6PropRig,
        s.elapsed,
        s.duration,
        s.origin,
        horizFwd,
        rightVec,
        frame.heroPosOffsetY,
        targetWorldPts,
        frame.heroPosOffsetX ?? 0,
        frame.heroPosOffsetZ ?? 0
      );
    }
    if (s.batch7PropRig) {
      updateBatch7PropRig(
        s.batch7PropRig,
        s.elapsed,
        s.duration,
        s.origin,
        horizFwd,
        rightVec,
        frame.heroPosOffsetY,
        targetWorldPts,
        frame.heroPosOffsetX ?? 0,
        frame.heroPosOffsetZ ?? 0
      );
    }
    if (s.batch8PropRig) {
      updateBatch8PropRig(
        s.batch8PropRig,
        s.elapsed,
        s.duration,
        s.origin,
        horizFwd,
        rightVec,
        frame.heroPosOffsetY,
        targetWorldPts,
        frame.heroPosOffsetX ?? 0,
        frame.heroPosOffsetZ ?? 0
      );
    }

    // Dynamic world PointLight illumination synchronized with each hero's VFX climax
    if (this.ultimateActionLight) {
      const e = s.elapsed;
      const ul = this.ultimateActionLight;
      if (style === 'solar_flare') {
        const flaring = e >= 4.6;
        ul.color.set(flaring ? '#fde047' : '#ef4444');
        const idx = targetWorldPts.length > 0
          ? Math.min(targetWorldPts.length - 1, Math.floor(Math.max(0, e - 0.95) / (3.3 / targetWorldPts.length)))
          : 0;
        const focus = !flaring && targetWorldPts[idx] ? targetWorldPts[idx] : s.origin;
        ul.position.set(focus.x, flaring ? s.origin.y + frame.heroPosOffsetY + 1.0 : focus.y + 2.2, focus.z);
        ul.intensity = e >= 0.95 && e < 4.25
          ? 24 + Math.sin(e * 48) * 8
          : flaring
          ? Math.max(0, 62 * (1 - (e - 4.6) / 1.9))
          : 6;
      } else if (style === 'infinite_mass_punch') {
        ul.color.set(Math.sin(e * 36) > 0 ? '#facc15' : '#38bdf8');
        ul.position.set(
          s.origin.x + horizFwd.x * 6.5,
          s.origin.y + 3.8,
          s.origin.z + horizFwd.z * 6.5
        );
        const fade = e >= 4.55 ? Math.max(0, 1 - (e - 4.55) / 1.0) : Math.min(1, e / 1.0);
        ul.intensity = (22 + Math.abs(Math.sin(e * 32)) * 18) * fade;
      } else if (style === 'lantern_construct_assault') {
        const imploding = e >= 4.55;
        ul.color.set(imploding ? '#bbf7d0' : '#22c55e');
        ul.position.set(
          s.origin.x + horizFwd.x * 7.5,
          s.origin.y + (imploding ? 5.5 : 7.5),
          s.origin.z + horizFwd.z * 7.5
        );
        ul.intensity = imploding
          ? Math.max(0, 56 * (1 - (e - 4.55) / 1.6))
          : 22 * Math.min(1, Math.max(0, (e - 0.5) / 1.0));
      } else if (style === 'batwing_orbital_strike') {
        const carOn = e >= 2.4 && e <= 6.2;
        if (carOn && s.batch3PropRig?.batmobile) {
          ul.color.set('#fef3c7');
          ul.position.set(
            s.origin.x + s.batch3PropRig.batmobile.position.x,
            s.origin.y + 2.1,
            s.origin.z + s.batch3PropRig.batmobile.position.z
          );
          ul.intensity = 28 + Math.sin(e * 44) * 6;
        } else {
          ul.intensity = 0;
        }
      } else if (style === 'shazam_living_lightning') {
        const boltAt = 1.95;
        const slamAt = 3.2;
        if (e >= boltAt && e <= slamAt + 1.8) {
          const strobe = Math.abs(Math.sin(e * 46));
          ul.color.set(strobe > 0.55 ? '#ffffff' : strobe > 0.25 ? '#fde047' : '#38bdf8');
          ul.position.set(s.origin.x, s.origin.y + (e >= slamAt ? 4.5 : 8.5), s.origin.z);
          const fade = e > slamAt + 0.55 ? Math.max(0, 1 - (e - (slamAt + 0.55)) / 1.25) : 1;
          ul.intensity = (e >= slamAt ? 58 : 34) * (0.65 + 0.35 * strobe) * fade;
        } else {
          ul.color.set('#facc15');
          ul.position.set(s.origin.x, s.origin.y + 12.0, s.origin.z);
          ul.intensity = e >= 0.4 ? 10 + Math.sin(e * 18) * 6 : 0;
        }
      } else if (style === 'bifrost_god_blast') {
        const slamAt = 3.5;
        const strobe = Math.abs(Math.sin(e * 42));
        ul.color.set(strobe > 0.55 ? '#7dd3fc' : strobe > 0.25 ? '#fde047' : '#c084fc');
        ul.position.set(s.origin.x, s.origin.y + (e >= slamAt ? 4.5 : 9.0), s.origin.z);
        const fade = e > slamAt + 1.4 ? Math.max(0, 1 - (e - (slamAt + 1.4)) / 1.35) : 1;
        ul.intensity = e >= 1.8 ? (e >= slamAt ? 54 : 32) * (0.7 + 0.3 * strobe) * fade : 8;
      } else if (style === 'proton_cannon') {
        const firing = e >= 2.35 && e <= 4.35;
        ul.color.set(e >= 3.25 ? '#bae6fd' : '#38bdf8');
        ul.position.set(s.origin.x + horizFwd.x * (firing ? 9.5 : 2.5), s.origin.y + 2.1 + frame.heroPosOffsetY, s.origin.z + horizFwd.z * (firing ? 9.5 : 2.5));
        ul.intensity = firing ? 42 + Math.sin(e * 40) * 10 : e >= 3.25 ? Math.max(0, 48 * (1 - (e - 3.25) / 1.9)) : 10;
      } else if (style === 'amazonian_shockwave') {
        const clashAt = 2.85;
        const strobe = Math.abs(Math.sin(e * 44));
        ul.color.set(e >= clashAt ? (strobe > 0.5 ? '#fde047' : '#38bdf8') : '#fbbf24');
        ul.position.set(s.origin.x, s.origin.y + 2.4 + frame.heroPosOffsetY, s.origin.z);
        ul.intensity = e >= clashAt ? Math.max(0, 56 * (1 - (e - clashAt) / 2.1)) : 14;
      } else if (style === 'atlantean_tsunami') {
        const waveAt = 2.85;
        const wp = THREE.MathUtils.clamp((e - waveAt) / 2.6, 0, 1);
        const travel = e >= waveAt ? THREE.MathUtils.lerp(-2, 24, wp) : 1.5;
        ul.color.set('#38bdf8');
        ul.position.set(s.origin.x + horizFwd.x * travel, s.origin.y + 4.2, s.origin.z + horizFwd.z * travel);
        ul.intensity = e >= waveAt ? 30 * (wp < 0.7 ? 1 : Math.max(0, (1 - wp) / 0.3)) : 12;
      } else if (style === 'king_hellfire_cannon') {
        const firing = e >= 2.9 && e <= 5.05;
        ul.color.set(firing ? '#fde047' : '#ef4444');
        ul.position.set(
          s.origin.x + horizFwd.x * (firing ? 9.5 : 2.0),
          s.origin.y + 2.2 + frame.heroPosOffsetY,
          s.origin.z + horizFwd.z * (firing ? 9.5 : 2.0)
        );
        ul.intensity = firing
          ? 52 + Math.sin(e * 40) * 12
          : e > 5.05
          ? Math.max(0, 48 * (1 - (e - 5.05) / 1.25))
          : 12 + Math.abs(Math.sin(e * 9.5)) * 12;
      } else if (style === 'zenitsu_flaming_thunder') {
        const strobe = Math.abs(Math.sin(e * 42));
        ul.color.set(strobe > 0.5 ? '#fde047' : '#38bdf8');
        ul.position.set(
          s.origin.x + (frame.heroPosOffsetX ?? 0),
          s.origin.y + 2.4 + frame.heroPosOffsetY,
          s.origin.z + (frame.heroPosOffsetZ ?? 0)
        );
        const lockBurst = e >= 5.8 && e <= 6.3 ? 62 * Math.max(0, 1 - (e - 5.8) / 0.5) : 0;
        const flashBurst = e >= 2.84 && e <= 3.0 ? 74 : 0;
        const fade = e > 6.2 ? Math.max(0, 1 - (e - 6.2) / 0.6) : 1;
        const base = e >= 3.0 ? 54 : e >= 1.5 ? 34 : 12;
        ul.intensity = (base * (0.65 + 0.35 * strobe) * fade) + flashBurst + lockBurst;
      } else if (style === 'tanjiro_sun_halo_dragon') {
        const sunOn = e >= 1.75;
        const dawn = e >= 5.20;
        ul.color.set(dawn ? '#fef08a' : sunOn ? (Math.sin(e * 22) > 0 ? '#f97316' : '#fde047') : '#38bdf8');
        ul.position.set(
          s.origin.x + (frame.heroPosOffsetX ?? 0),
          s.origin.y + 2.6 + frame.heroPosOffsetY,
          s.origin.z + (frame.heroPosOffsetZ ?? 0)
        );
        const fade = e > 5.4 ? Math.max(0, 1 - (e - 5.4) / 1.3) : 1;
        ul.intensity = (dawn ? 38 : sunOn ? 52 : 24) * fade;
      } else if (style === 'muzan_black_blood') {
        const shockOn = e >= 3.55;
        const regen = e >= 5.15;
        const heartbeat = 0.72 + 0.28 * Math.abs(Math.sin(e * 6.5));
        ul.color.set(shockOn ? '#e11d48' : regen ? '#be123c' : '#881337');
        ul.position.set(s.origin.x, s.origin.y + 2.4 + frame.heroPosOffsetY, s.origin.z);
        const fade = e > 5.4 ? Math.max(0, 1 - (e - 5.4) / 1.3) : 1;
        ul.intensity = (shockOn ? 58 : 26) * heartbeat * fade;
      } else if (style === 'rimuru_void_azathoth') {
        const cielOn = e >= 1.75 && e < 3.05;
        const vortexOn = e >= 3.05 && e < 4.55;
        const collapseOn = e >= 4.55 && e < 5.85;
        const restoreOn = e >= 5.85;
        ul.color.set(
          restoreOn
            ? '#7dd3fc'
            : collapseOn
            ? Math.sin(e * 30) > 0
              ? '#ffffff'
              : '#c084fc'
            : vortexOn
            ? '#7c3aed'
            : cielOn
            ? '#fde047'
            : '#38bdf8'
        );
        ul.position.set(s.origin.x, s.origin.y + 2.8 + frame.heroPosOffsetY, s.origin.z);
        const fade = e > 6.1 ? Math.max(0, 1 - (e - 6.1) / 0.9) : 1;
        ul.intensity = (collapseOn ? 68 : vortexOn ? 38 : cielOn ? 44 : 28) * fade;
      } else if (style === 'jinwoo_shadow_monarch') {
        const ariseOn = e >= 1.75 && e < 3.45;
        const blitzOn = e >= 3.45 && e < 5.25;
        const domainOn = e >= 5.25 && e < 6.25;
        ul.color.set(
          domainOn
            ? Math.sin(e * 28) > 0
              ? '#e0e7ff'
              : '#9333ea'
            : blitzOn
            ? '#7c3aed'
            : ariseOn
            ? '#a855f7'
            : '#38bdf8'
        );
        ul.position.set(s.origin.x, s.origin.y + 2.6 + frame.heroPosOffsetY, s.origin.z);
        const fade = e > 6.25 ? Math.max(0, 1 - (e - 6.25) / 0.95) : 1;
        ul.intensity = (domainOn ? 66 : blitzOn ? 48 : ariseOn ? 42 : 28) * fade;
      } else if (style === 'naruto_shadow_clone') {
        ul.color.set(e >= 4.9 ? '#e0f2fe' : e >= 3.8 ? '#38bdf8' : '#facc15');
        ul.position.set(s.origin.x, s.origin.y + 2.4 + frame.heroPosOffsetY, s.origin.z);
        ul.intensity = (e >= 4.9 ? 54 : 30) * (e > 5.8 ? Math.max(0, 1 - (e - 5.8) / 1.0) : 1);
      } else if (style === 'naruto_kurama_bijuu') {
        ul.color.set(e >= 5.35 ? '#fef08a' : '#f97316');
        ul.position.set(s.origin.x, s.origin.y + 3.8 + frame.heroPosOffsetY, s.origin.z);
        ul.intensity = (e >= 5.35 ? 68 : 42) * (e > 6.2 ? Math.max(0, 1 - (e - 6.2) / 1.0) : 1);
      } else if (style === 'luffy_gear_evolution') {
        ul.color.set(e >= 6.25 ? '#ffffff' : e >= 3.35 ? '#f8fafc' : e >= 1.55 ? '#ef4444' : '#fb7185');
        ul.position.set(s.origin.x, s.origin.y + 2.8 + frame.heroPosOffsetY, s.origin.z);
        ul.intensity = (e >= 6.25 ? 72 : e >= 3.35 ? 44 : 28) * (e > 7.0 ? Math.max(0, 1 - (e - 7.0) / 1.0) : 1);
      } else if (style === 'black_flash') {
        ul.color.set(e >= 3.35 ? '#ff1e42' : e >= 2.2 ? '#991b1b' : '#38bdf8');
        ul.position.set(s.origin.x, s.origin.y + 2.4 + frame.heroPosOffsetY, s.origin.z);
        ul.intensity = (e >= 3.35 ? 64 : 32) * (e > 5.1 ? Math.max(0, 1 - (e - 5.1) / 1.2) : 1);
      } else if (style === 'garou_cosmic_fear') {
        ul.color.set(e >= 4.6 ? '#f5d0fe' : e >= 1.7 ? '#818cf8' : '#38bdf8');
        ul.position.set(s.origin.x, s.origin.y + 3.0 + frame.heroPosOffsetY, s.origin.z);
        ul.intensity = (e >= 4.6 ? 70 : 38) * (e > 6.0 ? Math.max(0, 1 - (e - 6.0) / 1.2) : 1);
      } else if (style === 'sasuke_indras_arrow') {
        ul.color.set(e >= 5.25 ? '#bae6fd' : '#a855f7');
        ul.position.set(s.origin.x, s.origin.y + 4.4 + frame.heroPosOffsetY, s.origin.z);
        ul.intensity = (e >= 5.25 ? 68 : 42) * (e > 6.1 ? Math.max(0, 1 - (e - 6.1) / 1.1) : 1);
      } else if (style === 'anos_venuzdonoa_egil') {
        ul.color.set(e >= 5.2 ? '#fbbf24' : e >= 3.25 ? '#ef4444' : '#c084fc');
        ul.position.set(s.origin.x, s.origin.y + 3.2 + frame.heroPosOffsetY, s.origin.z);
        ul.intensity = (e >= 5.2 ? 72 : 40) * (e > 6.25 ? Math.max(0, 1 - (e - 6.25) / 1.15) : 1);
      } else if (style === 'itachi_tsukuyomi') {
        ul.color.set(e >= 4.8 ? '#fb923c' : '#dc2626');
        ul.position.set(s.origin.x, s.origin.y + 3.2 + frame.heroPosOffsetY, s.origin.z);
        ul.intensity = (e >= 4.8 ? 68 : 42) * (e > 6.1 ? Math.max(0, 1 - (e - 6.1) / 1.1) : 1);
      } else {
        ul.color.set(s.accentColor);
        ul.position.set(s.origin.x, s.origin.y + 3.2 + frame.heroPosOffsetY, s.origin.z);
        ul.intensity = 14 * Math.max(0, 1 - Math.max(0, e - (s.duration - 1.2)) / 1.2);
      }
    }

    // Animate player hero mesh (stomp, cupped hands, twin-palm Kamehameha, hammer slam, punch!)
    if (this.playerMesh) {
      const dissolveIntoLight =
        style === 'zenitsu_flaming_thunder' && s.elapsed >= 2.94 && s.elapsed < 4.80;
      this.playerMesh.visible = !dissolveIntoLight;
      this.playerMesh.position.set(
        s.origin.x + (frame.heroPosOffsetX ?? 0),
        s.origin.y + frame.heroPosOffsetY,
        s.origin.z + (frame.heroPosOffsetZ ?? 0)
      );
      this.playerMesh.rotation.set(frame.heroPitch, s.baseYaw + Math.PI + frame.heroYawOffset, 0);
      const lLeg = this.playerMesh.userData?.leftLegGroup as THREE.Object3D | undefined;
      const rLeg = this.playerMesh.userData?.rightLegGroup as THREE.Object3D | undefined;
      const lArm = this.playerMesh.userData?.leftArmGroup as THREE.Object3D | undefined;
      const rArm = this.playerMesh.userData?.rightArmGroup as THREE.Object3D | undefined;
      if (lLeg) lLeg.rotation.x = frame.leftLegRotX;
      if (rLeg) rLeg.rotation.x = frame.rightLegRotX;
      if (lArm) {
        lArm.rotation.x = frame.leftArmRotX;
        lArm.rotation.z = frame.leftArmRotZ;
      }
      if (rArm) {
        rArm.rotation.x = frame.rightArmRotX;
        rArm.rotation.z = frame.rightArmRotZ;
      }
    }

    // Animate charge ring & pillar
    if (s.auraRing) {
      const endFade = isKame ? 3.12 : 7.8;
      const pulse = 1.1 + Math.sin(s.elapsed * 14) * 0.25 + Math.min(3.5, s.elapsed * 0.85);
      s.auraRing.scale.setScalar(s.elapsed < endFade ? pulse : Math.max(0.01, pulse * (1 - (s.elapsed - endFade) / 1.8)));
      (s.auraRing.material as THREE.MeshBasicMaterial).opacity =
        s.elapsed < endFade ? 0.82 : Math.max(0, 0.82 * (1 - (s.elapsed - endFade) / 1.8));
    }
    if (s.chargePillar) {
      const pillarCutoff = isKame ? 1.55 : 5.85;
      const showPillar = (isKame || isSeriousPunch) && s.elapsed < pillarCutoff;
      s.chargePillar.visible = showPillar;
      if (showPillar) {
        const sc = 0.75 + Math.sin(s.elapsed * 18) * 0.14 + (s.stompFired ? 0.65 : 0);
        s.chargePillar.scale.set(sc, 1, sc);
        (s.chargePillar.material as THREE.MeshBasicMaterial).opacity =
          s.stompFired ? Math.max(0, 0.36 - (s.elapsed - 1.9) * 0.09) : 0.22;
      }
    }

    // Animate Ki / Energy Charge Orb & Kamehameha Volumetric Beam + Explosion!
    const palmOrigin = isKame && s.elapsed < 1.48
      ? s.origin.clone().addScaledVector(rightVec, 0.42).addScaledVector(horizFwd, -0.18).add(new THREE.Vector3(0, 0.96 + frame.heroPosOffsetY, 0))
      : s.origin.clone().addScaledVector(beamDir, 0.92).add(new THREE.Vector3(0, 1.16 + frame.heroPosOffsetY, 0));

    if (s.kameChargeOrb) {
      if (frame.chargeOrbScale > 0.05) {
        s.kameChargeOrb.visible = true;
        s.kameChargeOrb.position.copy(palmOrigin);
        s.kameChargeOrb.scale.setScalar(frame.chargeOrbScale);
        if (Math.random() < 0.48) {
          this.cinemaMistManager?.spawnLightningTrailSegment(
            palmOrigin.clone(),
            new THREE.Vector3(Math.random() - 0.5, Math.random() - 0.5, Math.random() - 0.5).normalize(),
            s.accentColor,
            '#ffffff',
            0.75,
            true
          );
        }
      } else {
        s.kameChargeOrb.visible = false;
      }
    }

    if (s.kameBeamGroup) {
      if (frame.beamScaleLen > 0.01 && frame.beamOpacity > 0.02) {
        s.kameBeamGroup.visible = true;
        s.kameBeamGroup.position.copy(palmOrigin);
        s.kameBeamGroup.quaternion.setFromUnitVectors(new THREE.Vector3(0, 0, 1), beamDir);
        const radPulse = 1.0 + Math.sin(s.elapsed * 34) * 0.14;
        s.kameBeamGroup.scale.set(radPulse, radPulse, frame.beamScaleLen);
        s.kameBeamGroup.children.forEach((child, idx) => {
          const mat = (child as THREE.Mesh).material as THREE.MeshBasicMaterial;
          const baseOp = idx === 0 ? 0.98 : idx === 1 ? 0.48 : idx === 2 ? 0.42 : 0.28;
          mat.opacity = baseOp * frame.beamOpacity;
        });
        if (Math.random() < 0.78) {
          const along = palmOrigin.clone().addScaledVector(beamDir, Math.random() * 26 * frame.beamScaleLen);
          this.cinemaMistManager?.spawnLightningTrailSegment(
            along,
            beamDir,
            '#38bdf8',
            '#ffffff',
            1.15,
            true
          );
        }
      } else {
        s.kameBeamGroup.visible = false;
      }
    }

    if (s.kameExplosionMesh) {
      if (s.elapsed >= 2.52 && s.elapsed <= 3.72) {
        const ep = (s.elapsed - 2.52) / 1.2;
        s.kameExplosionMesh.visible = true;
        s.kameExplosionMesh.position.copy(s.origin).addScaledVector(horizFwd, 19).add(new THREE.Vector3(0, 1.5, 0));
        const exScale = 0.4 + Math.sin(Math.min(1, ep * 1.4) * Math.PI * 0.5) * 3.8;
        s.kameExplosionMesh.scale.setScalar(exScale);
        (s.kameExplosionMesh.material as THREE.MeshBasicMaterial).opacity = Math.max(0, (1 - ep) * 0.65);
      } else {
        s.kameExplosionMesh.visible = false;
      }
    }

    // Hollow Purple Dual Blue + Red spiraling orbs merging before release
    if (s.dualOrbBlue && s.dualOrbRed) {
      if (s.elapsed < 5.6) {
        const center = s.origin.clone().addScaledVector(horizFwd, 1.55).add(new THREE.Vector3(0, 1.35 + frame.heroPosOffsetY, 0));
        const mergeP = THREE.MathUtils.clamp((s.elapsed - 3.6) / 2.0, 0, 1);
        const radius = THREE.MathUtils.lerp(1.45, 0.08, mergeP);
        const spin = s.elapsed * 5.2 + mergeP * Math.PI * 4;
        s.dualOrbBlue.visible = true;
        s.dualOrbRed.visible = true;
        s.dualOrbBlue.position.copy(center).addScaledVector(rightVec, Math.cos(spin) * radius).add(new THREE.Vector3(0, Math.sin(spin) * radius * 0.55, 0));
        s.dualOrbRed.position.copy(center).addScaledVector(rightVec, -Math.cos(spin) * radius).add(new THREE.Vector3(0, -Math.sin(spin) * radius * 0.55, 0));
        const orbS = 0.75 + mergeP * 0.65;
        s.dualOrbBlue.scale.setScalar(orbS);
        s.dualOrbRed.scale.setScalar(orbS);
      } else {
        s.dualOrbBlue.visible = false;
        s.dualOrbRed.visible = false;
      }
    }

    // Only Saitama's Serious Punch shifts targets along the horizontal shock-cone corridor
    if (isSeriousPunch && s.elapsed >= 1.85) {
      const slideT = s.elapsed - 1.85;
      for (let i = 0; i < s.targets.length; i++) {
        const tg = s.targets[i];
        const bot = this.bots.find(b => b.id === tg.botId);
        if (!bot || !bot.isAlive) continue;
        const slideP = Math.min(1, slideT / 0.85);
        bot.pos.lerpVectors(tg.startPos, tg.peakPos, slideP);
        bot.mesh.position.copy(bot.pos);
      }
    }

    // Flash's Speed Force Tornado lifts & spins the 3–4 enemies upward inside the funnel!
    if (style === 'infinite_mass_punch' && s.targets.length > 0 && s.elapsed >= 0.45 && s.elapsed < cues.explosionAt) {
      const center = new THREE.Vector3();
      s.targets.forEach(tg => center.add(tg.startPos));
      center.divideScalar(s.targets.length);
      const liftP = THREE.MathUtils.clamp((s.elapsed - 0.45) / (cues.explosionAt - 0.65), 0, 1);
      for (let i = 0; i < s.targets.length; i++) {
        const tg = s.targets[i];
        const bot = this.bots.find(b => b.id === tg.botId);
        if (!bot || !bot.isAlive) continue;
        const ang = s.elapsed * (4.8 + i * 0.4) + (i / s.targets.length) * Math.PI * 2;
        const rad = THREE.MathUtils.lerp(2.2, 3.8, liftP);
        bot.pos.set(center.x + Math.cos(ang) * rad, s.origin.y + 0.4 + liftP * (6.2 + (i % 2) * 1.4), center.z + Math.sin(ang) * rad);
        bot.mesh.position.copy(bot.pos);
        bot.mesh.rotation.y = ang * 2.0;
      }
    }

    // Green Lantern's Deep-Space Emerald Cages lift & suspend each enemy around the Power Battery!
    if (style === 'lantern_construct_assault' && s.targets.length > 0 && s.elapsed >= 1.05 && s.elapsed < cues.explosionAt) {
      const center = new THREE.Vector3();
      s.targets.forEach(tg => center.add(tg.startPos));
      center.divideScalar(s.targets.length);
      const liftP = THREE.MathUtils.clamp((s.elapsed - 1.05) / 2.6, 0, 1);
      const liftSmooth = liftP * liftP * (3 - 2 * liftP);
      for (let i = 0; i < s.targets.length; i++) {
        const tg = s.targets[i];
        const bot = this.bots.find(b => b.id === tg.botId);
        if (!bot || !bot.isAlive) continue;
        const ang = (i / Math.max(1, s.targets.length)) * Math.PI * 2 + s.elapsed * 0.65;
        const tx = THREE.MathUtils.lerp(tg.startPos.x, center.x + Math.cos(ang) * 4.1, liftSmooth);
        const tz = THREE.MathUtils.lerp(tg.startPos.z, center.z + Math.sin(ang) * 4.1, liftSmooth);
        const ty = THREE.MathUtils.lerp(s.origin.y + 0.8, s.origin.y + 4.8 + (i % 2) * 1.15, liftSmooth);
        bot.pos.set(tx, ty, tz);
        bot.mesh.position.copy(bot.pos);
        bot.mesh.rotation.y = s.elapsed * 2.0 + i;
      }
    }

    // Superman's skybound twin heat-vision lasers eliminate enemies ONE BY ONE!
    if (style === 'solar_flare' && s.targets.length > 0 && s.elapsed >= 0.95 && s.elapsed < 4.25) {
      const segDur = (4.25 - 0.95) / s.targets.length;
      for (let i = 0; i < s.targets.length; i++) {
        const tg = s.targets[i];
        const killAt = 0.95 + (i + 0.72) * segDur;
        if (!tg.destroyed && s.elapsed >= killAt) {
          const bot = this.bots.find(b => b.id === tg.botId);
          this.cinemaMistManager?.spawnImpactBurst(
            tg.startPos.clone().add(new THREE.Vector3(0, 1.0, 0)),
            '#ef4444',
            '#fde047',
            2.4,
            true,
            { useMist: true, useLightning: false, useShards: true, secondaryColor: '#fb923c' }
          );
          this.worldSimulator?.triggerCameraShake(1.6, 0.35);
          soundEngine.playShockwaveImpact(2.4);
          if (bot && bot.isAlive) {
            const applied = this.damageBot(bot, 9999, true, 'ultimate');
            this.totalDamage += applied;
            this.shotsHit += 1;
          }
          tg.destroyed = true;
        }
      }
    }

    // Batman's 3D Batmobile rams & eliminates enemies ONE BY ONE inside the pitch-black void!
    if (style === 'batwing_orbital_strike' && s.targets.length > 0 && s.elapsed >= 2.4 && s.elapsed < 5.8) {
      const segDur = (5.8 - 2.4) / s.targets.length;
      for (let i = 0; i < s.targets.length; i++) {
        const tg = s.targets[i];
        const hitAt = 2.4 + (i + 0.8) * segDur;
        if (!tg.destroyed && s.elapsed >= hitAt) {
          const bot = this.bots.find(b => b.id === tg.botId);
          this.cinemaMistManager?.spawnImpactBurst(
            tg.startPos.clone().add(new THREE.Vector3(0, 1.1, 0)),
            '#f59e0b',
            '#fef08a',
            2.6,
            true,
            { useMist: true, useLightning: true, useShards: true, secondaryColor: '#38bdf8' }
          );
          this.worldSimulator?.triggerCameraShake(2.2, 0.42);
          soundEngine.playShockwaveImpact(3.1);
          if (bot && bot.isAlive) {
            const applied = this.damageBot(bot, 9999, true, 'ultimate');
            this.totalDamage += applied;
            this.shotsHit += 1;
          }
          tg.destroyed = true;
        }
      }
    }

    // Zenitsu's Thunderclap & Flash: Sixfold dashes across enemies ONE BY ONE during Phase 4 (3.00s - 4.80s)
    if (style === 'zenitsu_flaming_thunder' && s.targets.length > 0 && s.elapsed >= 3.00 && s.elapsed < 4.80) {
      const segDur = (4.80 - 3.00) / s.targets.length;
      for (let i = 0; i < s.targets.length; i++) {
        const tg = s.targets[i];
        const slashAt = 3.00 + (i + 0.45) * segDur;
        if (!tg.staggeredHitFired && s.elapsed >= slashAt) {
          tg.staggeredHitFired = true;
          const bot = this.bots.find(b => b.id === tg.botId);
          if (bot) bot.frozenTimer = Math.max(bot.frozenTimer, 3.0);
          this.cinemaMistManager?.spawnImpactBurst(
            tg.startPos.clone().add(new THREE.Vector3(0, 1.15, 0)),
            '#fde047',
            '#f97316',
            2.65,
            true,
            { useMist: true, useLightning: true, useShards: true, secondaryColor: '#ffffff' }
          );
          this.worldSimulator?.triggerCameraShake(2.1, 0.38);
          soundEngine.playZenitsuThunder(false);
        }
      }
    }
    if (style === 'zenitsu_flaming_thunder' && !s.zenitsuFlashFired && s.elapsed >= 5.12) {
      s.zenitsuFlashFired = true;
      this.worldSimulator?.triggerCameraShake(2.4, 0.42);
      soundEngine.playShockwaveImpact(2.6);
      soundEngine.playZenitsuThunder(false);
    }

    // Tanjiro's Sun Halo Dragon Head Dance sweeps flaming crescent slashes through enemies ONE BY ONE!
    if (style === 'tanjiro_sun_halo_dragon' && s.targets.length > 0 && s.elapsed >= 3.15 && s.elapsed < 5.2) {
      const segDur = (5.2 - 3.15) / s.targets.length;
      for (let i = 0; i < s.targets.length; i++) {
        const tg = s.targets[i];
        const slashAt = 3.15 + (i + 0.4) * segDur;
        if (!tg.staggeredHitFired && s.elapsed >= slashAt) {
          tg.staggeredHitFired = true;
          const bot = this.bots.find(b => b.id === tg.botId);
          if (bot) bot.frozenTimer = Math.max(bot.frozenTimer, 2.5);
          this.cinemaMistManager?.spawnImpactBurst(
            tg.startPos.clone().add(new THREE.Vector3(0, 1.2, 0)),
            '#f97316',
            '#fef08a',
            2.65,
            true,
            { useMist: true, useLightning: false, useShards: true, secondaryColor: '#dc2626' }
          );
          this.worldSimulator?.triggerCameraShake(1.75, 0.32);
          soundEngine.playTanjiroSolarSlash(i);
        }
      }
    }

    // Muzan's 9 Bone-Barbed Biokinesis Spine Whips lash & pin enemies ONE BY ONE before Black Blood Shockwave!
    if (style === 'muzan_black_blood' && s.targets.length > 0 && s.elapsed >= 1.45 && s.elapsed < 3.55) {
      const segDur = (3.55 - 1.45) / s.targets.length;
      for (let i = 0; i < s.targets.length; i++) {
        const tg = s.targets[i];
        const lashAt = 1.45 + (i + 0.45) * segDur;
        if (!tg.staggeredHitFired && s.elapsed >= lashAt) {
          tg.staggeredHitFired = true;
          const bot = this.bots.find(b => b.id === tg.botId);
          if (bot) bot.frozenTimer = Math.max(bot.frozenTimer, 3.0);
          this.cinemaMistManager?.spawnImpactBurst(
            tg.startPos.clone().add(new THREE.Vector3(0, 1.15, 0)),
            '#e11d48',
            '#3b0764',
            2.5,
            true,
            { useMist: true, useLightning: false, useShards: true, secondaryColor: '#fda4af' }
          );
          this.worldSimulator?.triggerCameraShake(1.85, 0.34);
          soundEngine.playMuzanWhipCrack(i);
        }
      }
    }

    // Rimuru's Megiddo refracted droplet-lasers zap enemies ONE BY ONE in Phase 1, then Beelzebuth pulls them inward in Phase 3!
    if (style === 'rimuru_void_azathoth' && s.targets.length > 0) {
      if (s.elapsed >= 0.45 && s.elapsed < 1.75) {
        const segDur = (1.75 - 0.45) / s.targets.length;
        for (let i = 0; i < s.targets.length; i++) {
          const tg = s.targets[i];
          const zapAt = 0.45 + (i + 0.4) * segDur;
          if (!tg.staggeredHitFired && s.elapsed >= zapAt) {
            tg.staggeredHitFired = true;
            const bot = this.bots.find(b => b.id === tg.botId);
            if (bot) bot.frozenTimer = Math.max(bot.frozenTimer, 4.2);
            this.cinemaMistManager?.spawnImpactBurst(
              tg.startPos.clone().add(new THREE.Vector3(0, 1.15, 0)),
              '#38bdf8',
              '#ffffff',
              2.2,
              true,
              { useMist: true, useLightning: false, useShards: true, secondaryColor: '#bae6fd' }
            );
            this.worldSimulator?.triggerCameraShake(1.1, 0.2);
            soundEngine.playRimuruMegiddoZap(i);
          }
        }
      } else if (s.elapsed >= 3.05 && s.elapsed < 4.55) {
        const center = new THREE.Vector3();
        s.targets.forEach(tg => center.add(tg.startPos));
        center.divideScalar(s.targets.length);
        const pullCenter = s.origin.clone().lerp(center, 0.58);
        pullCenter.y = s.origin.y + 2.4;
        const pp = THREE.MathUtils.clamp((s.elapsed - 3.05) / 1.45, 0, 1);
        for (let i = 0; i < s.targets.length; i++) {
          const tg = s.targets[i];
          const bot = this.bots.find(b => b.id === tg.botId);
          if (!bot || !bot.isAlive) continue;
          const ang = s.elapsed * 3.8 + (i / Math.max(1, s.targets.length)) * Math.PI * 2;
          const orbitRad = THREE.MathUtils.lerp(2.6, 0.55, pp);
          bot.pos.lerpVectors(
            tg.startPos,
            new THREE.Vector3(
              pullCenter.x + Math.cos(ang) * orbitRad,
              pullCenter.y + Math.sin(s.elapsed * 4 + i) * 0.45,
              pullCenter.z + Math.sin(ang) * orbitRad
            ),
            Math.pow(pp, 0.75)
          );
          bot.mesh.position.copy(bot.pos);
          bot.mesh.rotation.y = ang * 1.6;
        }
      }
    }

    // Sung Jin-Woo's Shadow Legion blitz slashes targets sequentially during Phase 3 (3.45s - 5.25s)
    if (style === 'jinwoo_shadow_monarch' && s.targets.length > 0 && s.elapsed >= 3.45 && s.elapsed < 5.25) {
      const segDur = (5.25 - 3.45) / s.targets.length;
      for (let i = 0; i < s.targets.length; i++) {
        const tg = s.targets[i];
        const slashAt = 3.45 + (i + 0.35) * segDur;
        if (!tg.staggeredHitFired && s.elapsed >= slashAt) {
          tg.staggeredHitFired = true;
          const bot = this.bots.find(b => b.id === tg.botId);
          if (bot) bot.frozenTimer = Math.max(bot.frozenTimer, 4.0);
          this.cinemaMistManager?.spawnImpactBurst(
            tg.startPos.clone().add(new THREE.Vector3(0, 1.2, 0)),
            '#9333ea',
            '#090316',
            2.45,
            true,
            { useMist: true, useLightning: true, useShards: true, secondaryColor: '#38bdf8' }
          );
          this.worldSimulator?.triggerCameraShake(1.45, 0.24);
          soundEngine.playJinwooShadowSlash(i);
        }
      }
    }

    // Animate colossal 3D fist/beam streaking up through the airborne enemies with STAGGERED explosions!
    if (s.finisherMesh) {
      if (frame.finisherProgress >= 0 && frame.finisherProgress < 1) {
        s.finisherMesh.visible = true;
        s.finisherMesh.position.lerpVectors(s.finisherStart, s.finisherEnd, frame.finisherProgress);
        s.finisherMesh.lookAt(s.finisherEnd);

        // Spawn trailing jagged lightning along finisher path
        if (Math.random() < 0.72) {
          const travelDir = s.finisherEnd.clone().sub(s.finisherStart).normalize();
          this.cinemaMistManager?.spawnLightningTrailSegment(
            s.finisherMesh.position.clone(),
            travelDir,
            s.secondaryColor,
            '#ffffff',
            1.05,
            true
          );
        }

        // Destroy each targeted enemy in a visible staggered chain as the strike tears through!
        for (let i = 0; i < s.targets.length; i++) {
          const tg = s.targets[i];
          const threshold = 0.36 + i * 0.14;
          if (!tg.destroyed && frame.finisherProgress >= threshold) {
            const bot = this.bots.find(b => b.id === tg.botId);
            this.cinemaMistManager?.spawnImpactBurst(
              tg.peakPos.clone(),
              s.accentColor,
              s.palette.mistColor,
              2.65,
              true,
              { useMist: true, useLightning: true, useShards: true, secondaryColor: s.secondaryColor }
            );
            this.spawnSigilRing(tg.peakPos.clone(), s.secondaryColor, 10, 420);
            if (bot && bot.isAlive) {
              const applied = this.damageBot(bot, 9999, true, 'ultimate');
              this.totalDamage += applied;
              this.shotsHit += 1;
            }
            tg.destroyed = true;
          }
        }
      } else {
        s.finisherMesh.visible = false;
      }
    }

    // Apply orbiting / switching cinematic camera clipped safely clear of arena walls/obstacles!
    const simShake = this.worldSimulator?.sampleCameraShake() ?? { pitchOffset: 0, yawOffset: 0, rollOffset: 0 };
    const camRay = frame.camPos.clone().sub(frame.camLookAt);
    const fullDist = camRay.length();
    const safeCamPos = frame.camPos.clone();
    if (fullDist > 0.01 && this.builtMap) {
      const clippedDist = clipCameraRayAgainstObstacles(
        frame.camLookAt,
        frame.camPos,
        this.builtMap.obstacles,
        this.snappedFloraIds
      );
      if (clippedDist < fullDist) {
        safeCamPos.copy(frame.camLookAt).addScaledVector(camRay.divideScalar(fullDist), Math.max(1.25, clippedDist));
      }
    }
    const groundAtCam = this.worldSimulator
      ? this.worldSimulator.getGroundHeightAt(safeCamPos.x, safeCamPos.z)
      : 0;
    safeCamPos.y = Math.max(groundAtCam + 0.52, safeCamPos.y + simShake.pitchOffset * 1.4);

    this.camera.position.copy(safeCamPos);
    this.camera.fov = THREE.MathUtils.damp(this.camera.fov, frame.camFov, 10, delta);
    this.camera.updateProjectionMatrix();
    this.camera.lookAt(frame.camLookAt);

    // Push live banner progress to React HUD
    this.callbacks.onUltimateCinematicChanged?.({
      active: true,
      title: s.title,
      subtitle: s.subtitle,
      phaseLabel: frame.phaseLabel,
      accentColor: s.accentColor,
      progress: Math.min(1, s.elapsed / s.duration),
      invertFlash: style === 'zenitsu_flaming_thunder' && s.elapsed >= 2.84 && s.elapsed <= 2.95,
    });

    if (s.elapsed >= s.duration) {
      this.skipUltimateCinematic();
    }
  }

  private spawnPersistentShadowArmy(durationSec: number = 15.0) {
    this.disposeShadowArmy();
    const soldiers = buildShadowArmySquad();
    const fwd = new THREE.Vector3(-Math.sin(this.playerYaw), 0, -Math.cos(this.playerYaw)).normalize();
    const right = new THREE.Vector3().crossVectors(fwd, new THREE.Vector3(0, 1, 0)).normalize();

    for (const s of soldiers) {
      const x = this.playerPos.x + right.x * s.formationOffset.x + fwd.x * s.formationOffset.z;
      const z = this.playerPos.z + right.z * s.formationOffset.x + fwd.z * s.formationOffset.z;
      const gy = this.worldSimulator ? this.worldSimulator.getGroundHeightAt(x, z) : 0;
      s.group.position.set(x, gy, z);
      s.group.rotation.y = Math.atan2(fwd.x, fwd.z);
      animateShadowSoldier(s, 0, 1, 1, 0, 0);
      this.scene.add(s.group);
    }

    this.shadowArmy = {
      soldiers,
      remainingSec: durationSec,
      durationSec,
      elapsedSec: 0,
    };
    soundEngine.playJinwooAriseRumble();
    this.callbacks.onPowerUpActive?.(`SHADOW LEGION ACTIVE (${Math.round(durationSec)}s)!`, 2.6);
  }

  private updateShadowArmy(delta: number) {
    const army = this.shadowArmy;
    if (!army) return;

    army.remainingSec -= delta;
    army.elapsedSec += delta;

    if (army.remainingSec <= 0) {
      soundEngine.playJinwooShadowDismiss();
      this.disposeShadowArmy();
      return;
    }

    const fadeWindow = 1.8;
    const isFadingOut = army.remainingSec < fadeWindow;
    const dissolveT = isFadingOut ? THREE.MathUtils.clamp(army.remainingSec / fadeWindow, 0, 1) : 1.0;

    const fwd = new THREE.Vector3(-Math.sin(this.playerYaw), 0, -Math.cos(this.playerYaw)).normalize();
    const right = new THREE.Vector3().crossVectors(fwd, new THREE.Vector3(0, 1, 0)).normalize();
    const aliveBots = this.bots.filter(b => b.isAlive);

    for (let i = 0; i < army.soldiers.length; i++) {
      const s = army.soldiers[i];
      s.attackCooldown = Math.max(0, s.attackCooldown - delta);
      if (s.attackAnimTimer > 0) {
        s.attackAnimTimer = Math.max(0, s.attackAnimTimer - delta);
      }

      // Find nearest alive bot within 24m of player
      let targetBot: (typeof aliveBots)[number] | null = null;
      let bestDistSq = 24 * 24;
      for (const b of aliveBots) {
        const dx = b.pos.x - this.playerPos.x;
        const dz = b.pos.z - this.playerPos.z;
        const dSq = dx * dx + dz * dz;
        if (dSq < bestDistSq) {
          bestDistSq = dSq;
          targetBot = b;
        }
      }

      // Determine desired destination (combat charge vs V-formation escort)
      let goalX = this.playerPos.x + right.x * s.formationOffset.x + fwd.x * s.formationOffset.z;
      let goalZ = this.playerPos.z + right.z * s.formationOffset.x + fwd.z * s.formationOffset.z;
      let lookX = goalX + fwd.x * 6;
      let lookZ = goalZ + fwd.z * 6;

      if (targetBot && !isFadingOut) {
        const flankAng = i * ((Math.PI * 2) / 7) + army.elapsedSec * 0.45;
        const standOff = s.role === 'tusk' ? 6.8 : 2.1;
        goalX = targetBot.pos.x + Math.cos(flankAng) * standOff;
        goalZ = targetBot.pos.z + Math.sin(flankAng) * standOff;
        lookX = targetBot.pos.x;
        lookZ = targetBot.pos.z;
      }

      const dx = goalX - s.group.position.x;
      const dz = goalZ - s.group.position.z;
      const dist = Math.hypot(dx, dz);
      let moveFactor = 0;

      if (dist > 0.35 && !isFadingOut) {
        const step = Math.min(dist, s.speed * delta);
        s.group.position.x += (dx / dist) * step;
        s.group.position.z += (dz / dist) * step;
        moveFactor = THREE.MathUtils.clamp(dist / 3.0, 0.25, 1.0);
      }

      const gy = this.worldSimulator
        ? this.worldSimulator.getGroundHeightAt(s.group.position.x, s.group.position.z)
        : 0;
      s.group.position.y = gy;
      s.group.rotation.y = Math.atan2(lookX - s.group.position.x, lookZ - s.group.position.z);

      // Periodic real damage attack on target bot
      if (targetBot && !isFadingOut && s.attackCooldown <= 0) {
        const bd = Math.hypot(
          targetBot.pos.x - s.group.position.x,
          targetBot.pos.z - s.group.position.z
        );
        if (bd <= s.attackRange + (s.role === 'tusk' ? 0 : 1.0)) {
          s.attackCooldown = s.role === 'beru' ? 1.05 : s.role === 'iron' ? 1.55 : 1.25;
          s.attackAnimTimer = 0.42;
          const dealt = this.quadDamageTimer > 0 ? Math.round(s.damage * 1.6) : s.damage;
          this.damageBot(targetBot, dealt, false);
          this.totalDamage += dealt;
          this.shotsHit += 1;
          this.cinemaMistManager?.spawnImpactBurst(
            targetBot.pos.clone().add(new THREE.Vector3(0, 1.2, 0)),
            s.role === 'beru' ? '#22d3ee' : s.role === 'tusk' ? '#e11d48' : '#a855f7',
            '#090316',
            1.35,
            false,
            { useMist: true, useLightning: s.role === 'igris', useShards: true, secondaryColor: '#38bdf8' }
          );
          if (i < 2 || Math.random() < 0.35) {
            soundEngine.playJinwooShadowSlash(i);
          }
        }
      }

      const atkPulse = s.attackAnimTimer > 0 ? 1 - s.attackAnimTimer / 0.42 : 0;
      animateShadowSoldier(s, army.elapsedSec, dissolveT, dissolveT, moveFactor, atkPulse);
    }
  }

  private disposeShadowArmy() {
    if (!this.shadowArmy) return;
    for (const s of this.shadowArmy.soldiers) {
      this.scene.remove(s.group);
      disposeShadowSoldierRig(s);
    }
    this.shadowArmy = null;
  }
}
