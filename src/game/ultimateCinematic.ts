import * as THREE from 'three';
import { CinemaHeroPalette } from './cinemaAttackVfx';
import { Batch1PropRig } from './batch1UltimateProps';
import { Batch2PropRig } from './batch2UltimateProps';
import { Batch3PropRig } from './batch3UltimateProps';
import { Batch4PropRig } from './batch4UltimateProps';
import { Batch5PropRig } from './batch5UltimateProps';
import { Batch6PropRig } from './batch6UltimateProps';
import { Batch7PropRig } from './batch7UltimateProps';
import { Batch8PropRig } from './batch8UltimateProps';

export type UltimateCinematicStyle =
  | 'serious_punch'
  | 'kamehameha'
  | 'saiyan_awakening'
  | 'hollow_purple'
  | 'black_flash'
  | 'omega_sovereign'
  | 'solar_flare'
  | 'infinite_mass_punch'
  | 'bifrost_god_blast'
  | 'proton_cannon'
  | 'mirror_dimension'
  | 'lantern_construct_assault'
  | 'shazam_living_lightning'
  | 'batwing_orbital_strike'
  | 'amazonian_shockwave'
  | 'atlantean_tsunami'
  | 'maximum_spider_web'
  | 'chaos_reality_erasure'
  | 'aether_five_elements'
  | 'truth_omniscient_verdict'
  | 'heiliea_seraphic_starfall'
  | 'the_baby_cosmic_tantrum'
  | 'dre_omega_mixtape'
  | 'spectre_neon_overdrive'
  | 'vanguard_arctic_blizzard'
  | 'reaper_orbital_extermination'
  | 'king_hellfire_cannon'
  | 'zenitsu_flaming_thunder'
  | 'tanjiro_sun_halo_dragon'
  | 'muzan_black_blood'
  | 'rimuru_void_azathoth'
  | 'jinwoo_shadow_monarch'
  | 'naruto_shadow_clone'
  | 'naruto_kurama_bijuu'
  | 'luffy_gear_evolution'
  | 'garou_cosmic_fear'
  | 'sasuke_indras_arrow'
  | 'anos_venuzdonoa_egil'
  | 'itachi_tsukuyomi'
  | 'dual_ult_clash';

/**
 * Completed cinematic heroes across Batch 1 (anime + Jais) and Batch 2 (non-anime DC/Marvel).
 * All other heroes run clean instant combat attacks until their dedicated batch is built.
 */
export const BATCH_1_CINEMATIC_HEROES = new Set<string>([
  'saitama',
  'son_goku',
  'satoru_gojo',
  'yuji_itadori',
  'silvester_jais',
]);

export const BATCH_2_CINEMATIC_HEROES = new Set<string>([
  'superman',
  'the_flash',
  'thor_odinson',
  'iron_man',
  'doctor_strange',
]);

export const BATCH_3_CINEMATIC_HEROES = new Set<string>([
  'green_lantern',
  'shazam_champion',
  'batman',
  'wonder_woman',
  'aquaman',
]);

export const BATCH_4_CINEMATIC_HEROES = new Set<string>([
  'spider_man',
  'scarlet_witch',
  'maxwell_shodron',
  'the_truth',
  'heiliea_valkyrie',
]);

export const BATCH_5_CINEMATIC_HEROES = new Set<string>([
  'the_baby',
  'dre_titan',
  'spectre_neon',
  'vanguard_recon',
  'reaper_apex',
]);

export const BATCH_6_CINEMATIC_HEROES = new Set<string>([
  'king_opm',
  'zenitsu_agatsuma',
  'tanjiro_kamado',
  'muzan_kibutsuji',
  'rimuru_tempest',
  'sung_jinwoo',
]);

export const BATCH_7_CINEMATIC_HEROES = new Set<string>([
  'naruto_uzumaki',
  'monkey_d_luffy',
]);

export const BATCH_8_CINEMATIC_HEROES = new Set<string>([
  'garou_opm',
  'sasuke_uchiha',
  'anos_voldigoad',
  'itachi_uchiha',
]);

export const ENABLED_CINEMATIC_HEROES = new Set<string>([
  ...BATCH_1_CINEMATIC_HEROES,
  ...BATCH_2_CINEMATIC_HEROES,
  ...BATCH_3_CINEMATIC_HEROES,
  ...BATCH_4_CINEMATIC_HEROES,
  ...BATCH_5_CINEMATIC_HEROES,
  ...BATCH_6_CINEMATIC_HEROES,
  ...BATCH_7_CINEMATIC_HEROES,
  ...BATCH_8_CINEMATIC_HEROES,
]);

export function isCinematicHeroEnabled(operatorId: string): boolean {
  return ENABLED_CINEMATIC_HEROES.has(operatorId);
}

export interface CinematicUltimateBannerState {
  active: boolean;
  title: string;
  subtitle: string;
  phaseLabel: string;
  accentColor: string;
  progress: number; // 0..1
  invertFlash?: boolean;
}

export interface CinematicTargetSnapshot {
  botId: string;
  startPos: THREE.Vector3;
  peakPos: THREE.Vector3;
  destroyed: boolean;
  staggeredHitFired?: boolean;
  spinAxis: THREE.Vector3;
}

export interface UltimateCinematicSession {
  active: boolean;
  operatorId: string;
  style: UltimateCinematicStyle;
  title: string;
  subtitle: string;
  accentColor: string;
  secondaryColor: string;
  regenColor: string;
  duration: number;
  elapsed: number;
  origin: THREE.Vector3;
  baseYaw: number;
  aimDir?: THREE.Vector3;
  targets: CinematicTargetSnapshot[];
  chargeSfxFired?: boolean;
  calloutFired?: boolean;
  vacuumFired?: boolean;
  stompFired: boolean;
  voiceFired: boolean;
  punchFired: boolean;
  explosionFired?: boolean;
  zenitsuClickFired?: boolean;
  zenitsuFlashFired?: boolean;
  zenitsuSheathFired?: boolean;
  zenitsuSteamFired?: boolean;
  zenitsuOverdriveChargeFired?: boolean;
  tanjiroIgniteFired?: boolean;
  tanjiroDawnFired?: boolean;
  tanjiroSlashCount?: number;
  muzanRegenSfxFired?: boolean;
  rimuruCielFired?: boolean;
  rimuruVortexFired?: boolean;
  rimuruSlimeFired?: boolean;
  jinwooAriseFired?: boolean;
  jinwooDomainFired?: boolean;
  narutoPoofFired?: boolean;
  narutoRasenshurikenFired?: boolean;
  narutoKuramaRoarFired?: boolean;
  luffyGear4Fired?: boolean;
  luffyDrumsFired?: boolean;
  gojoDomainFired?: boolean;
  yujiShrineFired?: boolean;
  garouCosmicFired?: boolean;
  sasukeSusanooFired?: boolean;
  sasukeKirinFired?: boolean;
  anosEyesFired?: boolean;
  anosSlashFired?: boolean;
  itachiCrowFired?: boolean;
  itachiAmaterasuFired?: boolean;
  regenFired: boolean;
  finisherMesh: THREE.Group | null;
  finisherStart: THREE.Vector3;
  finisherEnd: THREE.Vector3;
  auraRing: THREE.Mesh | null;
  chargePillar: THREE.Mesh | null;
  kameChargeOrb?: THREE.Mesh | null;
  kameBeamGroup?: THREE.Group | null;
  kameExplosionMesh?: THREE.Mesh | null;
  dualOrbBlue?: THREE.Mesh | null;
  dualOrbRed?: THREE.Mesh | null;
  batch1PropRig?: Batch1PropRig | null;
  batch2PropRig?: Batch2PropRig | null;
  batch3PropRig?: Batch3PropRig | null;
  batch4PropRig?: Batch4PropRig | null;
  batch5PropRig?: Batch5PropRig | null;
  batch6PropRig?: Batch6PropRig | null;
  batch7PropRig?: Batch7PropRig | null;
  batch8PropRig?: Batch8PropRig | null;
  palette: CinemaHeroPalette;
  voiceKey: string;
  tier: number;
  // Simultaneous Dual Ultimate Clash state
  clashId?: string;
  clashIsNetworked?: boolean;
  clashLocalIsP1?: boolean;
  clashOpponentBotId?: string;
  clashOpponentName?: string;
  clashOpponentColor?: string;
  clashGoldPct?: number; // 0..100
  clashTapCount?: number;
  clashRivalTapCount?: number;
  clashBotTapAccum?: number;
  clashBotTapRate?: number;
  clashRivalFaster?: boolean;
  clashOutcome?: 'fighting' | 'player_win' | 'rival_win';
  clashResolved?: boolean;
  clashLastPunchBeat?: number;
  clashLastKickBeat?: number;
  clashPlayerMesh?: THREE.Group | null;
  clashRivalMesh?: THREE.Group | null;
  clashGoldBeam?: THREE.Group | THREE.Mesh | null;
  clashRedBeam?: THREE.Group | THREE.Mesh | null;
  clashOrb?: THREE.Mesh | null;
  clashGoldAuraRing?: THREE.Mesh | null;
  clashRedAuraRing?: THREE.Mesh | null;
  clashLightningGroup?: THREE.Group | null;
}

export function resolveHeroCinematicStyle(
  operatorId: string,
  moveKey: string = 'super',
  skinId?: string
): UltimateCinematicStyle | null {
  if (!ENABLED_CINEMATIC_HEROES.has(operatorId)) return null;
  if (operatorId === 'saitama') return 'serious_punch';
  if (operatorId === 'son_goku' && moveKey === 'kamehameha') return 'kamehameha';
  if (operatorId === 'son_goku') return 'saiyan_awakening';
  if (operatorId === 'satoru_gojo') return 'hollow_purple';
  if (operatorId === 'yuji_itadori') return 'black_flash';
  if (operatorId === 'silvester_jais') return 'omega_sovereign';
  if (operatorId === 'superman') return 'solar_flare';
  if (operatorId === 'the_flash') return 'infinite_mass_punch';
  if (operatorId === 'thor_odinson') return 'bifrost_god_blast';
  if (operatorId === 'iron_man') return 'proton_cannon';
  if (operatorId === 'doctor_strange') return 'mirror_dimension';
  if (operatorId === 'green_lantern') return 'lantern_construct_assault';
  if (operatorId === 'shazam_champion') return 'shazam_living_lightning';
  if (operatorId === 'batman') return 'batwing_orbital_strike';
  if (operatorId === 'wonder_woman') return 'amazonian_shockwave';
  if (operatorId === 'aquaman') return 'atlantean_tsunami';
  if (operatorId === 'spider_man') return 'maximum_spider_web';
  if (operatorId === 'scarlet_witch') return 'chaos_reality_erasure';
  if (operatorId === 'maxwell_shodron') return 'aether_five_elements';
  if (operatorId === 'the_truth') return 'truth_omniscient_verdict';
  if (operatorId === 'heiliea_valkyrie') return 'heiliea_seraphic_starfall';
  if (operatorId === 'the_baby') return 'the_baby_cosmic_tantrum';
  if (operatorId === 'dre_titan') return 'dre_omega_mixtape';
  if (operatorId === 'spectre_neon') return 'spectre_neon_overdrive';
  if (operatorId === 'vanguard_recon') return 'vanguard_arctic_blizzard';
  if (operatorId === 'reaper_apex') return 'reaper_orbital_extermination';
  if (operatorId === 'king_opm') return 'king_hellfire_cannon';
  if (operatorId === 'zenitsu_agatsuma') return 'zenitsu_flaming_thunder';
  if (operatorId === 'tanjiro_kamado') return 'tanjiro_sun_halo_dragon';
  if (operatorId === 'muzan_kibutsuji') return 'muzan_black_blood';
  if (operatorId === 'rimuru_tempest') return 'rimuru_void_azathoth';
  if (operatorId === 'sung_jinwoo') return 'jinwoo_shadow_monarch';
  if (operatorId === 'naruto_uzumaki') {
    return skinId === 'skin_naruto_shippuden' ? 'naruto_shadow_clone' : 'naruto_kurama_bijuu';
  }
  if (operatorId === 'monkey_d_luffy') return 'luffy_gear_evolution';
  if (operatorId === 'garou_opm') return 'garou_cosmic_fear';
  if (operatorId === 'sasuke_uchiha') return 'sasuke_indras_arrow';
  if (operatorId === 'anos_voldigoad') return 'anos_venuzdonoa_egil';
  if (operatorId === 'itachi_uchiha') return 'itachi_tsukuyomi';
  return null;
}

export function getCinematicDefaultDuration(style: UltimateCinematicStyle): number {
  switch (style) {
    case 'kamehameha':
      return 3.9;
    case 'black_flash':
      return 6.4;
    case 'proton_cannon':
    case 'maximum_spider_web':
      return 5.6;
    case 'infinite_mass_punch':
    case 'shazam_living_lightning':
    case 'spectre_neon_overdrive':
      return 5.8;
    case 'amazonian_shockwave':
    case 'the_baby_cosmic_tantrum':
      return 6.0;
    case 'saiyan_awakening':
    case 'dre_omega_mixtape':
    case 'vanguard_arctic_blizzard':
      return 6.2;
    case 'chaos_reality_erasure':
    case 'heiliea_seraphic_starfall':
    case 'reaper_orbital_extermination':
    case 'king_hellfire_cannon':
      return 6.4;
    case 'truth_omniscient_verdict':
      return 6.5;
    case 'solar_flare':
    case 'lantern_construct_assault':
    case 'bifrost_god_blast':
    case 'atlantean_tsunami':
      return 6.6;
    case 'hollow_purple':
    case 'mirror_dimension':
    case 'aether_five_elements':
    case 'zenitsu_flaming_thunder':
    case 'tanjiro_sun_halo_dragon':
    case 'muzan_black_blood':
    case 'naruto_shadow_clone':
      return 6.8;
    case 'rimuru_void_azathoth':
      return 7.0;
    case 'batwing_orbital_strike':
    case 'jinwoo_shadow_monarch':
    case 'naruto_kurama_bijuu':
    case 'garou_cosmic_fear':
    case 'sasuke_indras_arrow':
    case 'itachi_tsukuyomi':
      return 7.2;
    case 'anos_venuzdonoa_egil':
      return 7.4;
    case 'omega_sovereign':
      return 7.5;
    case 'luffy_gear_evolution':
      return 8.0;
    case 'serious_punch':
      return 8.8;
    case 'dual_ult_clash':
      return 6.5;
  }
}

export function getCinematicCueTimes(style: UltimateCinematicStyle): {
  calloutAt: number;
  vacuumAt: number;
  releaseAt: number;
  explosionAt: number;
  stompAt: number | null;
  regenAt: number | null;
} {
  switch (style) {
    case 'kamehameha':
      return { calloutAt: 0.16, vacuumAt: 1.22, releaseAt: 1.48, explosionAt: 2.55, stompAt: null, regenAt: null };
    case 'saiyan_awakening':
      return { calloutAt: 0.35, vacuumAt: 2.35, releaseAt: 2.68, explosionAt: 3.85, stompAt: null, regenAt: null };
    case 'hollow_purple':
      return { calloutAt: 0.45, vacuumAt: 3.65, releaseAt: 4.0, explosionAt: 5.15, stompAt: null, regenAt: null };
    case 'black_flash':
      return { calloutAt: 0.25, vacuumAt: 2.95, releaseAt: 3.35, explosionAt: 3.85, stompAt: null, regenAt: null };
    case 'omega_sovereign':
      return { calloutAt: 0.45, vacuumAt: 4.05, releaseAt: 4.4, explosionAt: 5.3, stompAt: null, regenAt: 6.1 };
    case 'solar_flare':
      return { calloutAt: 0.28, vacuumAt: 4.25, releaseAt: 4.6, explosionAt: 5.15, stompAt: null, regenAt: 5.9 };
    case 'infinite_mass_punch':
      return { calloutAt: 0.2, vacuumAt: 2.0, releaseAt: 2.35, explosionAt: 4.55, stompAt: null, regenAt: null };
    case 'bifrost_god_blast':
      return { calloutAt: 0.35, vacuumAt: 3.15, releaseAt: 3.5, explosionAt: 4.1, stompAt: null, regenAt: 5.45 };
    case 'proton_cannon':
      return { calloutAt: 0.3, vacuumAt: 2.02, releaseAt: 2.35, explosionAt: 3.25, stompAt: null, regenAt: null };
    case 'mirror_dimension':
      return { calloutAt: 0.38, vacuumAt: 3.72, releaseAt: 4.1, explosionAt: 4.95, stompAt: null, regenAt: 5.75 };
    case 'lantern_construct_assault':
      return { calloutAt: 0.28, vacuumAt: 4.15, releaseAt: 4.55, explosionAt: 5.0, stompAt: null, regenAt: null };
    case 'shazam_living_lightning':
      return { calloutAt: 0.35, vacuumAt: 2.85, releaseAt: 3.2, explosionAt: 3.85, stompAt: null, regenAt: 4.9 };
    case 'batwing_orbital_strike':
      return { calloutAt: 0.25, vacuumAt: 2.2, releaseAt: 2.55, explosionAt: 6.0, stompAt: null, regenAt: null };
    case 'amazonian_shockwave':
      return { calloutAt: 0.35, vacuumAt: 2.48, releaseAt: 2.85, explosionAt: 3.45, stompAt: null, regenAt: 5.0 };
    case 'atlantean_tsunami':
      return { calloutAt: 0.35, vacuumAt: 2.48, releaseAt: 2.85, explosionAt: 3.95, stompAt: null, regenAt: 5.4 };
    case 'maximum_spider_web':
      return { calloutAt: 0.28, vacuumAt: 2.68, releaseAt: 3.05, explosionAt: 3.55, stompAt: null, regenAt: null };
    case 'chaos_reality_erasure':
      return { calloutAt: 0.38, vacuumAt: 3.48, releaseAt: 3.85, explosionAt: 4.55, stompAt: null, regenAt: 5.55 };
    case 'aether_five_elements':
      return { calloutAt: 0.36, vacuumAt: 3.52, releaseAt: 3.9, explosionAt: 4.75, stompAt: null, regenAt: 5.85 };
    case 'truth_omniscient_verdict':
      return { calloutAt: 0.38, vacuumAt: 3.32, releaseAt: 3.7, explosionAt: 4.45, stompAt: null, regenAt: 5.55 };
    case 'heiliea_seraphic_starfall':
      return { calloutAt: 0.32, vacuumAt: 3.18, releaseAt: 3.55, explosionAt: 4.35, stompAt: null, regenAt: 5.35 };
    case 'the_baby_cosmic_tantrum':
      return { calloutAt: 0.32, vacuumAt: 2.75, releaseAt: 3.1, explosionAt: 3.85, stompAt: null, regenAt: null };
    case 'dre_omega_mixtape':
      return { calloutAt: 0.35, vacuumAt: 2.88, releaseAt: 3.25, explosionAt: 4.05, stompAt: null, regenAt: null };
    case 'spectre_neon_overdrive':
      return { calloutAt: 0.3, vacuumAt: 2.82, releaseAt: 3.2, explosionAt: 3.85, stompAt: null, regenAt: null };
    case 'vanguard_arctic_blizzard':
      return { calloutAt: 0.35, vacuumAt: 2.78, releaseAt: 3.15, explosionAt: 3.95, stompAt: null, regenAt: 5.15 };
    case 'reaper_orbital_extermination':
      return { calloutAt: 0.32, vacuumAt: 2.85, releaseAt: 3.2, explosionAt: 4.15, stompAt: null, regenAt: null };
    case 'king_hellfire_cannon':
      return { calloutAt: 0.32, vacuumAt: 2.55, releaseAt: 2.9, explosionAt: 4.15, stompAt: null, regenAt: null };
    case 'zenitsu_flaming_thunder':
      return { calloutAt: 0.15, vacuumAt: 2.65, releaseAt: 2.85, explosionAt: 5.8, stompAt: null, regenAt: null };
    case 'tanjiro_sun_halo_dragon':
      return { calloutAt: 0.25, vacuumAt: 2.85, releaseAt: 3.15, explosionAt: 4.65, stompAt: null, regenAt: 5.2 };
    case 'muzan_black_blood':
      return { calloutAt: 0.22, vacuumAt: 3.2, releaseAt: 3.55, explosionAt: 4.5, stompAt: null, regenAt: 5.15 };
    case 'rimuru_void_azathoth':
      return { calloutAt: 0.18, vacuumAt: 4.35, releaseAt: 4.55, explosionAt: 5.2, stompAt: null, regenAt: 5.85 };
    case 'jinwoo_shadow_monarch':
      return { calloutAt: 0.22, vacuumAt: 5.0, releaseAt: 5.25, explosionAt: 6.0, stompAt: null, regenAt: 6.25 };
    case 'naruto_shadow_clone':
      return { calloutAt: 0.22, vacuumAt: 3.6, releaseAt: 3.8, explosionAt: 4.9, stompAt: null, regenAt: 5.6 };
    case 'naruto_kurama_bijuu':
      return { calloutAt: 0.25, vacuumAt: 4.1, releaseAt: 4.35, explosionAt: 5.35, stompAt: null, regenAt: 6.1 };
    case 'luffy_gear_evolution':
      return { calloutAt: 0.25, vacuumAt: 5.0, releaseAt: 5.25, explosionAt: 6.25, stompAt: null, regenAt: 7.0 };
    case 'garou_cosmic_fear':
      return { calloutAt: 0.25, vacuumAt: 4.35, releaseAt: 4.6, explosionAt: 5.15, stompAt: null, regenAt: 6.1 };
    case 'sasuke_indras_arrow':
      return { calloutAt: 0.25, vacuumAt: 4.55, releaseAt: 4.8, explosionAt: 5.25, stompAt: null, regenAt: 6.1 };
    case 'anos_venuzdonoa_egil':
      return { calloutAt: 0.25, vacuumAt: 4.65, releaseAt: 4.9, explosionAt: 5.2, stompAt: null, regenAt: 6.25 };
    case 'itachi_tsukuyomi':
      return { calloutAt: 0.25, vacuumAt: 4.55, releaseAt: 4.8, explosionAt: 5.35, stompAt: null, regenAt: 6.2 };
    case 'serious_punch':
      return { calloutAt: 2.35, vacuumAt: 4.78, releaseAt: 5.1, explosionAt: 6.05, stompAt: 1.85, regenAt: 7.05 };
    case 'dual_ult_clash':
      return { calloutAt: 0.12, vacuumAt: 3.7, releaseAt: 3.85, explosionAt: 5.85, stompAt: null, regenAt: null };
  }
}

export interface UltimateCinematicFrame {
  phase: 1 | 2 | 3 | 4 | 5;
  phaseLabel: string;
  camPos: THREE.Vector3;
  camLookAt: THREE.Vector3;
  camFov: number;
  heroPosOffsetX?: number;
  heroPosOffsetY: number;
  heroPosOffsetZ?: number;
  heroPitch: number;
  heroYawOffset: number;
  leftLegRotX: number;
  rightLegRotX: number;
  leftArmRotX: number;
  rightArmRotX: number;
  leftArmRotZ: number;
  rightArmRotZ: number;
  finisherProgress: number; // -1 if hidden, 0..1 while streaking
  beamScaleLen: number; // 0..1 for Kamehameha
  beamOpacity: number;
  chargeOrbScale: number;
}

// -----------------------------------------------------------------------------
// 1. SAITAMA — Serious Series: Serious Punch (8.8s grounded shock-cone)
// -----------------------------------------------------------------------------
function evaluateSaitamaFrame(s: UltimateCinematicSession): UltimateCinematicFrame {
  const t = THREE.MathUtils.clamp(s.elapsed, 0, s.duration);
  const o = s.origin;
  const fwd = new THREE.Vector3(-Math.sin(s.baseYaw), 0, -Math.cos(s.baseYaw)).normalize();
  const right = new THREE.Vector3(Math.cos(s.baseYaw), 0, -Math.sin(s.baseYaw)).normalize();

  let phase: 1 | 2 | 3 | 4 | 5 = 1;
  let phaseLabel = 'SERIOUS STANCE';
  const camPos = new THREE.Vector3();
  const camLookAt = new THREE.Vector3();
  let camFov = 46;
  let heroPosOffsetY = 0;
  let heroPitch = 0;
  let heroYawOffset = 0;
  let leftLegRotX = 0;
  let rightLegRotX = 0;
  let leftArmRotX = -0.15;
  let rightArmRotX = -0.15;
  let leftArmRotZ = 0;
  let rightArmRotZ = 0;
  let finisherProgress = -1;

  if (t < 1.85) {
    phase = 1;
    phaseLabel = 'SERIOUS STANCE';
    const p = t / 1.85;
    const ease = 1 - Math.pow(1 - p, 2.4);
    rightLegRotX = -1.35 * ease;
    leftLegRotX = 0.24 * ease;
    heroPitch = -0.1 * ease;
    leftArmRotX = -0.68 * ease;
    rightArmRotX = 0.52 * ease;

    camPos.copy(o).addScaledVector(fwd, 3.1).addScaledVector(right, THREE.MathUtils.lerp(2.2, -1.9, p));
    camPos.y = o.y + 0.65 + p * 0.45;
    camLookAt.set(o.x, o.y + 0.95, o.z);
    camFov = 46 - p * 4;
  } else if (t < 3.2) {
    phase = 2;
    phaseLabel = 'SEISMIC FOOT STOMP';
    const p = (t - 1.85) / 1.35;
    const slam = Math.min(1, p * 4.5);
    rightLegRotX = THREE.MathUtils.lerp(-1.35, 0.34, slam);
    leftLegRotX = THREE.MathUtils.lerp(0.24, -0.44, slam);
    heroPosOffsetY = -0.18 * slam;
    heroPitch = -0.16 * slam;
    leftArmRotX = -0.82;
    rightArmRotX = 0.62;

    camPos.copy(o).addScaledVector(fwd, 3.6 + p * 0.9).addScaledVector(right, 2.9);
    camPos.y = o.y + 0.52 + p * 0.4;
    camLookAt.set(o.x, o.y + 0.45 + p * 0.4, o.z);
    camFov = 54 + p * 5;
  } else if (t < 5.1) {
    phase = 3;
    phaseLabel = 'KILLER MOVE: SERIOUS SERIES';
    const p = (t - 3.2) / 1.9;
    const charge = 1 - Math.pow(1 - p, 2.1);
    heroPosOffsetY = -0.14;
    heroPitch = -0.08 - charge * 0.14;
    heroYawOffset = -0.52 * charge;
    leftLegRotX = -0.34;
    rightLegRotX = 0.38;
    leftArmRotX = -1.25 * charge;
    rightArmRotX = 1.05 * charge;
    rightArmRotZ = -0.22 * charge;

    camPos.copy(o).addScaledVector(fwd, THREE.MathUtils.lerp(2.6, 2.15, charge)).addScaledVector(right, THREE.MathUtils.lerp(1.2, -1.35, p));
    camPos.y = o.y + 1.38;
    camLookAt.set(o.x, o.y + 1.42, o.z);
    camFov = THREE.MathUtils.lerp(40, 34, charge);
  } else if (t < 7.05) {
    phase = 4;
    phaseLabel = 'SERIOUS PUNCH!!';
    const p = (t - 5.1) / 1.95;
    const snap = Math.min(1, p * 6.5);
    heroPosOffsetY = -0.16;
    heroPitch = -0.36 * snap;
    heroYawOffset = THREE.MathUtils.lerp(-0.52, 0.35, snap);
    leftLegRotX = -0.45;
    rightLegRotX = 0.45;
    leftArmRotX = 0.55 * snap;
    rightArmRotX = -1.82 * snap;
    finisherProgress = Math.min(1, p / 0.85);

    camPos.copy(o).addScaledVector(fwd, -3.4 - p * 2.2).addScaledVector(right, THREE.MathUtils.lerp(2.35, -2.15, p));
    camPos.y = o.y + 1.15 + p * 0.95;
    camLookAt.copy(o).addScaledVector(fwd, 9.0 + p * 8.0).add(new THREE.Vector3(0, 1.35, 0));
    camFov = 58 + Math.sin(Math.min(1, p * 1.8) * Math.PI) * 11;
  } else {
    phase = 5;
    phaseLabel = 'AFTERSHOCK CLEARING';
    const p = (t - 7.05) / Math.max(0.01, s.duration - 7.05);
    const smooth = p * p * (3 - 2 * p);
    heroPitch = THREE.MathUtils.lerp(-0.34, 0, smooth);
    rightArmRotX = THREE.MathUtils.lerp(-1.6, -0.08, smooth);
    leftArmRotX = THREE.MathUtils.lerp(0.45, -0.08, smooth);
    leftLegRotX = THREE.MathUtils.lerp(-0.35, 0, smooth);
    rightLegRotX = THREE.MathUtils.lerp(0.35, 0, smooth);

    const endCam = o.clone().addScaledVector(fwd, -3.0).add(new THREE.Vector3(0, 2.25, 0));
    const wideCam = o.clone().addScaledVector(fwd, -5.8).addScaledVector(right, -2.4).add(new THREE.Vector3(0, 3.1, 0));
    camPos.copy(wideCam).lerp(endCam, smooth);
    camLookAt.copy(o).addScaledVector(fwd, THREE.MathUtils.lerp(11, 4.2, smooth)).add(new THREE.Vector3(0, 1.35, 0));
    camFov = THREE.MathUtils.lerp(60, 54, smooth);
  }

  return {
    phase,
    phaseLabel,
    camPos,
    camLookAt,
    camFov,
    heroPosOffsetY,
    heroPitch,
    heroYawOffset,
    leftLegRotX,
    rightLegRotX,
    leftArmRotX,
    rightArmRotX,
    leftArmRotZ,
    rightArmRotZ,
    finisherProgress,
    beamScaleLen: 0,
    beamOpacity: 0,
    chargeOrbScale: 0,
  };
}

// -----------------------------------------------------------------------------
// 2A. SON GOKU — Kamehameha (3.9s twin-palm beam sweep)
// -----------------------------------------------------------------------------
function evaluateKamehamehaFrame(session: UltimateCinematicSession): UltimateCinematicFrame {
  const t = THREE.MathUtils.clamp(session.elapsed, 0, session.duration);
  const o = session.origin;
  const fwd = (session.aimDir ? session.aimDir.clone().setY(0) : new THREE.Vector3(-Math.sin(session.baseYaw), 0, -Math.cos(session.baseYaw))).normalize();
  const right = new THREE.Vector3(fwd.z, 0, -fwd.x).normalize();

  let phase: 1 | 2 | 3 | 4 | 5 = 1;
  let phaseLabel = 'KAMEHAMEHA CHARGE';
  const camPos = new THREE.Vector3();
  const camLookAt = new THREE.Vector3();
  let camFov = 46;
  let heroPosOffsetY = -0.14;
  let heroPitch = 0.08;
  let heroYawOffset = -0.82;
  let leftLegRotX = -0.35;
  let rightLegRotX = 0.42;
  let leftArmRotX = 0.65;
  let rightArmRotX = 0.78;
  let leftArmRotZ = -0.38;
  let rightArmRotZ = -0.32;
  let beamScaleLen = 0;
  let beamOpacity = 0;
  let chargeOrbScale = 0;

  if (t < 1.25) {
    phase = 1;
    phaseLabel = 'KA... ME... HA... ME...';
    const p = t / 1.25;
    const ease = 1 - Math.pow(1 - p, 2.2);
    heroPosOffsetY = -0.18 * ease;
    heroPitch = 0.1 * ease;
    heroYawOffset = -0.85 * ease;
    leftLegRotX = -0.38 * ease;
    rightLegRotX = 0.44 * ease;
    leftArmRotX = 0.62 * ease;
    rightArmRotX = 0.82 * ease;
    leftArmRotZ = -0.45 * ease;
    rightArmRotZ = -0.28 * ease;
    chargeOrbScale = 0.35 + ease * 1.15;

    const frontSide = THREE.MathUtils.lerp(1.9, 1.35, p);
    camPos.copy(o).addScaledVector(fwd, 2.85 - p * 0.45).addScaledVector(right, frontSide);
    camPos.y = o.y + 0.92 + Math.sin(p * Math.PI) * 0.16;
    camLookAt.set(o.x + right.x * 0.25, o.y + 1.08, o.z + right.z * 0.25);
    camFov = 46 - p * 6;
  } else if (t < 1.48) {
    phase = 2;
    phaseLabel = 'MAX KI COMPRESSION';
    const p = (t - 1.25) / 0.23;
    heroPosOffsetY = -0.22;
    heroPitch = 0.14;
    heroYawOffset = -0.88 + p * 0.18;
    leftLegRotX = -0.42;
    rightLegRotX = 0.48;
    leftArmRotX = 0.52;
    rightArmRotX = 0.72;
    leftArmRotZ = -0.42;
    rightArmRotZ = -0.24;
    chargeOrbScale = 1.5 - p * 0.55;

    camPos.copy(o).addScaledVector(fwd, 2.55).addScaledVector(right, 1.25);
    camPos.y = o.y + 1.12;
    camLookAt.set(o.x, o.y + 1.14, o.z);
    camFov = 39;
  } else if (t < 3.12) {
    phase = 3;
    phaseLabel = 'HAAAAAAAA!!';
    const p = (t - 1.48) / 1.64;
    const snap = Math.min(1, p * 7.0);
    heroPosOffsetY = -0.14;
    heroPitch = -0.2 * snap;
    heroYawOffset = THREE.MathUtils.lerp(-0.7, 0.0, snap);
    leftLegRotX = -0.36;
    rightLegRotX = 0.4;
    leftArmRotX = THREE.MathUtils.lerp(0.5, -1.52, snap);
    rightArmRotX = THREE.MathUtils.lerp(0.7, -1.52, snap);
    leftArmRotZ = 0.16 * snap;
    rightArmRotZ = -0.16 * snap;
    chargeOrbScale = 1.35 + Math.sin(p * 32) * 0.25;
    beamScaleLen = Math.min(1, p * 4.5);
    beamOpacity = p < 0.85 ? 0.96 : Math.max(0, (1 - p) / 0.15);

    const pullBack = THREE.MathUtils.lerp(-2.5, -4.1, Math.min(1, p * 1.4));
    const sideShift = THREE.MathUtils.lerp(2.45, -2.15, p);
    camPos.copy(o).addScaledVector(fwd, pullBack).addScaledVector(right, sideShift);
    camPos.y = o.y + 1.35 + p * 0.85;
    camLookAt.copy(o).addScaledVector(fwd, 7.5 + p * 8.0).add(new THREE.Vector3(0, 1.25, 0));
    camFov = 58 + Math.sin(Math.min(1, p * 2.2) * Math.PI) * 8;
  } else {
    phase = 4;
    phaseLabel = 'BLAST DETONATION';
    const p = (t - 3.12) / Math.max(0.01, session.duration - 3.12);
    const smooth = p * p * (3 - 2 * p);
    heroPosOffsetY = THREE.MathUtils.lerp(-0.14, 0, smooth);
    heroPitch = THREE.MathUtils.lerp(-0.18, 0, smooth);
    heroYawOffset = 0;
    leftLegRotX = THREE.MathUtils.lerp(-0.36, 0, smooth);
    rightLegRotX = THREE.MathUtils.lerp(0.4, 0, smooth);
    leftArmRotX = THREE.MathUtils.lerp(-1.45, -0.08, smooth);
    rightArmRotX = THREE.MathUtils.lerp(-1.45, -0.08, smooth);
    leftArmRotZ = THREE.MathUtils.lerp(0.16, 0, smooth);
    rightArmRotZ = THREE.MathUtils.lerp(-0.16, 0, smooth);
    chargeOrbScale = Math.max(0, (1 - p * 2.2) * 1.1);
    beamScaleLen = 1;
    beamOpacity = 0;

    const endCam = o.clone().addScaledVector(fwd, -3.0).add(new THREE.Vector3(0, 2.25, 0));
    const shockCam = o.clone().addScaledVector(fwd, -4.4).addScaledVector(right, -2.0).add(new THREE.Vector3(0, 2.5, 0));
    camPos.copy(shockCam).lerp(endCam, smooth);
    camLookAt.copy(o).addScaledVector(fwd, THREE.MathUtils.lerp(10, 4.5, smooth)).add(new THREE.Vector3(0, 1.35, 0));
    camFov = THREE.MathUtils.lerp(58, 54, smooth);
  }

  return {
    phase,
    phaseLabel,
    camPos,
    camLookAt,
    camFov,
    heroPosOffsetY,
    heroPitch,
    heroYawOffset,
    leftLegRotX,
    rightLegRotX,
    leftArmRotX,
    rightArmRotX,
    leftArmRotZ,
    rightArmRotZ,
    finisherProgress: -1,
    beamScaleLen,
    beamOpacity,
    chargeOrbScale,
  };
}

// -----------------------------------------------------------------------------
// 2B. SON GOKU — Super Saiyan Awakening (6.2s golden pillar + floating boulders)
// -----------------------------------------------------------------------------
function evaluateSaiyanAwakeningFrame(s: UltimateCinematicSession): UltimateCinematicFrame {
  const t = THREE.MathUtils.clamp(s.elapsed, 0, s.duration);
  const o = s.origin;
  const fwd = new THREE.Vector3(-Math.sin(s.baseYaw), 0, -Math.cos(s.baseYaw)).normalize();
  const right = new THREE.Vector3(Math.cos(s.baseYaw), 0, -Math.sin(s.baseYaw)).normalize();

  let phase: 1 | 2 | 3 | 4 | 5 = 1;
  let phaseLabel = 'GATHERING GOLDEN KI';
  const camPos = new THREE.Vector3();
  const camLookAt = new THREE.Vector3();
  let camFov = 50;
  let heroPosOffsetY = 0;
  let heroPitch = 0;
  let leftLegRotX = -0.22;
  let rightLegRotX = 0.25;
  let leftArmRotX = 0.35;
  let rightArmRotX = 0.35;
  let leftArmRotZ = 0.42;
  let rightArmRotZ = -0.42;

  if (t < 2.68) {
    phase = 1;
    phaseLabel = t < 1.35 ? 'GRAVITY TREMOR' : 'BREAKING THE LIMITER';
    const p = t / 2.68;
    const ease = 1 - Math.pow(1 - p, 2);
    heroPosOffsetY = ease * 0.25;
    heroPitch = 0.14 * ease; // Tense clenched posture before roaring skyward
    leftArmRotX = 0.42 + p * 0.22;
    rightArmRotX = 0.42 + p * 0.22;
    leftArmRotZ = 0.55;
    rightArmRotZ = -0.55;

    const orbitAng = s.baseYaw + Math.PI + p * Math.PI * 1.15;
    const rad = THREE.MathUtils.lerp(4.4, 2.75, p);
    camPos.set(o.x + Math.sin(orbitAng) * rad, o.y + 0.55 + p * 0.9, o.z + Math.cos(orbitAng) * rad);
    camLookAt.set(o.x, o.y + 1.05 + heroPosOffsetY, o.z);
    camFov = THREE.MathUtils.lerp(52, 40, p);
  } else if (t < 4.7) {
    phase = 3;
    phaseLabel = 'SUPER SAIYAN AWAKENING!!';
    const p = (t - 2.68) / 2.02;
    const snap = Math.min(1, p * 5.2);
    heroPosOffsetY = 0.25 + snap * 1.15 + Math.sin(t * 18) * 0.05;
    heroPitch = -0.28 * snap; // Chest puffed, screaming skyward!
    leftLegRotX = -0.15;
    rightLegRotX = 0.22;
    leftArmRotX = 0.28;
    rightArmRotX = 0.28;
    leftArmRotZ = 0.92 * snap;
    rightArmRotZ = -0.92 * snap;

    // Dramatic rapid pull-back & low crane shot revealing the towering golden pillar!
    const dist = THREE.MathUtils.lerp(3.0, 6.8, Math.min(1, p * 1.5));
    camPos.copy(o).addScaledVector(fwd, dist).addScaledVector(right, Math.sin(p * Math.PI) * 2.4);
    camPos.y = o.y + 0.85 + p * 1.45;
    camLookAt.set(o.x, o.y + 1.55 + heroPosOffsetY * 0.65, o.z);
    camFov = 62 + Math.sin(p * Math.PI) * 8;
  } else {
    phase = 5;
    phaseLabel = 'GOLDEN AURA LOCKED';
    const p = (t - 4.7) / Math.max(0.01, s.duration - 4.7);
    const smooth = p * p * (3 - 2 * p);
    heroPosOffsetY = THREE.MathUtils.lerp(1.4, 0, smooth);
    heroPitch = THREE.MathUtils.lerp(-0.24, 0, smooth);
    leftArmRotX = THREE.MathUtils.lerp(0.28, -0.08, smooth);
    rightArmRotX = THREE.MathUtils.lerp(0.28, -0.08, smooth);
    leftArmRotZ = THREE.MathUtils.lerp(0.85, 0, smooth);
    rightArmRotZ = THREE.MathUtils.lerp(-0.85, 0, smooth);

    const endCam = o.clone().addScaledVector(fwd, -3.0).add(new THREE.Vector3(0, 2.25, 0));
    const wideCam = o.clone().addScaledVector(fwd, 5.2).addScaledVector(right, 2.2).add(new THREE.Vector3(0, 2.1, 0));
    camPos.copy(wideCam).lerp(endCam, smooth);
    camLookAt.set(o.x, o.y + THREE.MathUtils.lerp(1.85, 1.35, smooth), o.z);
    camFov = THREE.MathUtils.lerp(60, 54, smooth);
  }

  return {
    phase,
    phaseLabel,
    camPos,
    camLookAt,
    camFov,
    heroPosOffsetY,
    heroPitch,
    heroYawOffset: 0,
    leftLegRotX,
    rightLegRotX,
    leftArmRotX,
    rightArmRotX,
    leftArmRotZ,
    rightArmRotZ,
    finisherProgress: -1,
    beamScaleLen: 0,
    beamOpacity: 0,
    chargeOrbScale: 0,
  };
}

// -----------------------------------------------------------------------------
// 3. SATORU GOJO — Hollow Purple (6.8s floating Blue + Red -> Violet Sphere)
// -----------------------------------------------------------------------------
function evaluateHollowPurpleFrame(s: UltimateCinematicSession): UltimateCinematicFrame {
  const t = THREE.MathUtils.clamp(s.elapsed, 0, s.duration);
  const o = s.origin;
  const fwd = new THREE.Vector3(-Math.sin(s.baseYaw), 0, -Math.cos(s.baseYaw)).normalize();
  const right = new THREE.Vector3(Math.cos(s.baseYaw), 0, -Math.sin(s.baseYaw)).normalize();

  let phase: 1 | 2 | 3 | 4 | 5 = 1;
  let phaseLabel = 'LAPSE BLUE & REVERSAL RED';
  const camPos = new THREE.Vector3();
  const camLookAt = new THREE.Vector3();
  let camFov = 48;
  let heroPosOffsetY = 0;
  let heroPitch = 0;
  let leftLegRotX = 0.16;
  let rightLegRotX = -0.18;
  let leftArmRotX = -1.25;
  let rightArmRotX = -1.25;
  let leftArmRotZ = 0.45;
  let rightArmRotZ = -0.45;

  if (t < 2.6) {
    phase = 1;
    phaseLabel = 'LAPSE BLUE & REVERSAL RED';
    const p = t / 2.6;
    const ease = 1 - Math.pow(1 - p, 2);
    heroPosOffsetY = ease * 1.15 + Math.sin(t * 3.8) * 0.08;
    leftArmRotX = -1.25 * ease;
    rightArmRotX = -1.25 * ease;
    leftArmRotZ = 0.72 * ease;
    rightArmRotZ = -0.72 * ease;

    const ang = s.baseYaw + Math.PI + THREE.MathUtils.lerp(-0.9, 0.9, p);
    camPos.set(o.x + Math.sin(ang) * 4.5, o.y + 1.55 + heroPosOffsetY * 0.65, o.z + Math.cos(ang) * 4.5);
    camLookAt.set(o.x, o.y + 1.25 + heroPosOffsetY * 0.75, o.z);
    camFov = 50;
  } else if (t < 4.0) {
    phase = 3;
    phaseLabel = 'IMAGINARY MASS CONVERGING';
    const p = (t - 2.6) / 1.4;
    const merge = p * p * (3 - 2 * p);
    heroPosOffsetY = 1.15 + Math.sin(t * 5) * 0.05;
    leftArmRotX = -1.48;
    rightArmRotX = -1.48;
    leftArmRotZ = THREE.MathUtils.lerp(0.72, 0.08, merge);
    rightArmRotZ = THREE.MathUtils.lerp(-0.72, -0.08, merge);

    camPos.copy(o).addScaledVector(fwd, THREE.MathUtils.lerp(3.2, 2.35, merge)).addScaledVector(right, THREE.MathUtils.lerp(1.4, -0.8, merge));
    camPos.y = o.y + 1.35 + heroPosOffsetY * 0.85;
    camLookAt.copy(o).addScaledVector(fwd, 1.4).add(new THREE.Vector3(0, 1.4 + heroPosOffsetY * 0.75, 0));
    camFov = THREE.MathUtils.lerp(42, 34, merge);
  } else if (t < 5.7) {
    phase = 4;
    phaseLabel = 'HOLLOW PURPLE!!';
    const p = (t - 4.0) / 1.7;
    const snap = Math.min(1, p * 6.0);
    heroPosOffsetY = 1.15;
    heroPitch = -0.14 * snap;
    leftArmRotX = -1.62;
    rightArmRotX = -0.25; // Iconic single-hand forward flick pose!
    leftArmRotZ = 0.08;
    rightArmRotZ = 0.18;

    const trackDist = 2.5 + p * 22;
    camPos.copy(o).addScaledVector(fwd, -3.5 + p * 3.5).addScaledVector(right, 3.8 - p * 1.4);
    camPos.y = o.y + 2.35 + p * 0.75;
    camLookAt.copy(o).addScaledVector(fwd, trackDist).add(new THREE.Vector3(0, 1.75, 0));
    camFov = 60;
  } else {
    phase = 5;
    phaseLabel = 'VOID CLEARED';
    const p = (t - 5.7) / Math.max(0.01, s.duration - 5.7);
    const smooth = p * p * (3 - 2 * p);
    heroPosOffsetY = THREE.MathUtils.lerp(1.15, 0, smooth);
    heroPitch = THREE.MathUtils.lerp(-0.14, 0, smooth);
    leftArmRotX = THREE.MathUtils.lerp(-1.5, -0.08, smooth);
    rightArmRotX = THREE.MathUtils.lerp(-0.25, -0.08, smooth);
    leftLegRotX = THREE.MathUtils.lerp(0.16, 0, smooth);
    rightLegRotX = THREE.MathUtils.lerp(-0.18, 0, smooth);

    const endCam = o.clone().addScaledVector(fwd, -3.0).add(new THREE.Vector3(0, 2.25, 0));
    const sideCam = o.clone().addScaledVector(fwd, 0.5).addScaledVector(right, 2.6).add(new THREE.Vector3(0, 2.9, 0));
    camPos.copy(sideCam).lerp(endCam, smooth);
    camLookAt.copy(o).addScaledVector(fwd, THREE.MathUtils.lerp(12, 4.2, smooth)).add(new THREE.Vector3(0, 1.35, 0));
    camFov = THREE.MathUtils.lerp(58, 54, smooth);
  }

  return {
    phase,
    phaseLabel,
    camPos,
    camLookAt,
    camFov,
    heroPosOffsetY,
    heroPitch,
    heroYawOffset: 0,
    leftLegRotX,
    rightLegRotX,
    leftArmRotX,
    rightArmRotX,
    leftArmRotZ,
    rightArmRotZ,
    finisherProgress: -1,
    beamScaleLen: 0,
    beamOpacity: 0,
    chargeOrbScale: 0,
  };
}

// -----------------------------------------------------------------------------
// 4. YUJI ITADORI — Black Flash & Malevolent Shrine (6.4s blitz + shrine + lightning)
// -----------------------------------------------------------------------------
function evaluateBlackFlashFrame(s: UltimateCinematicSession): UltimateCinematicFrame {
  const t = THREE.MathUtils.clamp(s.elapsed, 0, s.duration);
  const o = s.origin;
  const fwd = new THREE.Vector3(-Math.sin(s.baseYaw), 0, -Math.cos(s.baseYaw)).normalize();
  const right = new THREE.Vector3(Math.cos(s.baseYaw), 0, -Math.sin(s.baseYaw)).normalize();

  let phase: 1 | 2 | 3 | 4 | 5 = 1;
  let phaseLabel = 'CURSED ENERGY LOCK';
  const camPos = new THREE.Vector3();
  const camLookAt = new THREE.Vector3();
  let camFov = 54;
  let heroPosOffsetY = -0.2;
  let heroPitch = 0.22;
  let heroYawOffset = 0;
  let leftLegRotX = -0.5;
  let rightLegRotX = 0.52;
  let leftArmRotX = -0.65;
  let rightArmRotX = 0.9;
  let rightArmRotZ = -0.2;

  if (t < 0.9) {
    phase = 1;
    phaseLabel = 'DIVERGENT FIST COIL';
    const p = t / 0.9;
    heroPosOffsetY = -0.28 * p;
    heroPitch = 0.28 * p;
    camPos.copy(o).addScaledVector(fwd, 2.85).addScaledVector(right, 1.4);
    camPos.y = o.y + 0.65;
    camLookAt.set(o.x, o.y + 0.95, o.z);
    camFov = 48;
  } else if (t < 2.85) {
    phase = 2;
    phaseLabel = 'FLASH BLITZ — MALEVOLENT SHRINE!';
    const cut = Math.floor(((t - 0.9) / 1.95) * 3);
    const localP = (((t - 0.9) / 1.95) * 3) % 1;
    heroPosOffsetY = -0.18;
    heroPitch = 0.24;
    heroYawOffset = cut % 2 === 0 ? -0.4 : 0.45;
    rightArmRotX = cut === 1 ? -1.4 : 0.95;
    leftArmRotX = cut === 1 ? 0.65 : -1.35;

    const angles = [2.4, -2.1, 0.45];
    const side = angles[Math.min(2, cut)];
    camPos.copy(o).addScaledVector(fwd, cut === 2 ? -2.9 : 2.6 - localP * 0.4).addScaledVector(right, side);
    camPos.y = o.y + (cut === 1 ? 2.15 : 1.05);
    camLookAt.set(o.x, o.y + 1.35, o.z);
    camFov = cut === 1 ? 66 : 54;
  } else if (t < 3.35) {
    phase = 3;
    phaseLabel = 'SPARKS OF BLACK...';
    const p = (t - 2.85) / 0.5;
    heroPosOffsetY = -0.22;
    heroPitch = 0.12;
    heroYawOffset = -0.68;
    leftArmRotX = -1.35;
    rightArmRotX = 1.25;
    rightArmRotZ = -0.28;

    camPos.copy(o).addScaledVector(fwd, 2.2 - p * 0.3).addScaledVector(right, 0.98);
    camPos.y = o.y + 1.18;
    camLookAt.set(o.x, o.y + 1.24, o.z);
    camFov = 36;
  } else if (t < 5.1) {
    phase = 4;
    phaseLabel = 'BLACK FLAAASH!!';
    const p = (t - 3.35) / 1.75;
    const snap = Math.min(1, p * 9.0);
    heroPosOffsetY = -0.14;
    heroPitch = -0.34 * snap;
    heroYawOffset = THREE.MathUtils.lerp(-0.68, 0.42, snap);
    leftArmRotX = 0.58 * snap;
    rightArmRotX = -1.92 * snap;

    camPos.copy(o).addScaledVector(fwd, -3.4 - p * 2.8).addScaledVector(right, THREE.MathUtils.lerp(3.2, -2.8, p));
    camPos.y = o.y + 1.15 + p * 1.4;
    camLookAt.copy(o).addScaledVector(fwd, 2.4).add(new THREE.Vector3(0, 1.55, 0));
    camFov = 68 - p * 6;
  } else {
    phase = 5;
    phaseLabel = 'CURSED DOMAIN RECOVERY';
    const p = (t - 5.1) / Math.max(0.01, s.duration - 5.1);
    const smooth = p * p * (3 - 2 * p);
    heroPosOffsetY = THREE.MathUtils.lerp(-0.14, 0, smooth);
    heroPitch = THREE.MathUtils.lerp(-0.34, 0, smooth);
    leftLegRotX = THREE.MathUtils.lerp(-0.5, 0, smooth);
    rightLegRotX = THREE.MathUtils.lerp(0.52, 0, smooth);
    leftArmRotX = THREE.MathUtils.lerp(0.5, -0.08, smooth);
    rightArmRotX = THREE.MathUtils.lerp(-1.8, -0.08, smooth);

    const endCam = o.clone().addScaledVector(fwd, -3.4).add(new THREE.Vector3(0, 2.3, 0));
    const impactCam = o.clone().addScaledVector(fwd, -5.8).addScaledVector(right, -2.4).add(new THREE.Vector3(0, 2.2, 0));
    camPos.copy(impactCam).lerp(endCam, smooth);
    camLookAt.copy(o).addScaledVector(fwd, THREE.MathUtils.lerp(3.0, 4.0, smooth)).add(new THREE.Vector3(0, 1.4, 0));
    camFov = THREE.MathUtils.lerp(60, 52, smooth);
  }

  return {
    phase,
    phaseLabel,
    camPos,
    camLookAt,
    camFov,
    heroPosOffsetY,
    heroPitch,
    heroYawOffset,
    leftLegRotX,
    rightLegRotX,
    leftArmRotX,
    rightArmRotX,
    leftArmRotZ: 0,
    rightArmRotZ,
    finisherProgress: -1,
    beamScaleLen: 0,
    beamOpacity: 0,
    chargeOrbScale: 0,
  };
}

// -----------------------------------------------------------------------------
// 5. JAIS ABSOLUTELY — Omega Apocalypse (7.5s 15-Sigil Halo + Orbital Pillars)
// -----------------------------------------------------------------------------
function evaluateOmegaApocalypseFrame(s: UltimateCinematicSession): UltimateCinematicFrame {
  const t = THREE.MathUtils.clamp(s.elapsed, 0, s.duration);
  const o = s.origin;
  const fwd = new THREE.Vector3(-Math.sin(s.baseYaw), 0, -Math.cos(s.baseYaw)).normalize();
  const right = new THREE.Vector3(Math.cos(s.baseYaw), 0, -Math.sin(s.baseYaw)).normalize();

  let phase: 1 | 2 | 3 | 4 | 5 = 1;
  let phaseLabel = 'FIFTEEN FORMS CONVERGE';
  const camPos = new THREE.Vector3();
  const camLookAt = new THREE.Vector3();
  let camFov = 54;
  let heroPosOffsetY = 0;
  let heroPitch = 0;
  let leftArmRotX = 0;
  let rightArmRotX = 0;
  let leftArmRotZ = 0;
  let rightArmRotZ = 0;

  if (t < 2.2) {
    phase = 1;
    phaseLabel = 'SOVEREIGN ASCENSION';
    const p = t / 2.2;
    const ease = 1 - Math.pow(1 - p, 2.2);
    heroPosOffsetY = ease * 2.2 + Math.sin(t * 2.5) * 0.08;
    heroPitch = -0.1 * ease;
    leftArmRotZ = 0.85 * ease;
    rightArmRotZ = -0.85 * ease;

    // Sweeping low worm's-eye orbit looking up at Jais ascending inside his 15-sigil halo
    const ang = s.baseYaw + Math.PI + p * Math.PI * 0.85;
    camPos.set(o.x + Math.sin(ang) * 5.2, o.y + 0.85 + p * 0.65, o.z + Math.cos(ang) * 5.2);
    camLookAt.set(o.x, o.y + 1.45 + heroPosOffsetY * 0.85, o.z);
    camFov = 56;
  } else if (t < 4.4) {
    phase = 3;
    phaseLabel = 'OMEGA SINGULARITY FORMING';
    const p = (t - 2.2) / 2.2;
    heroPosOffsetY = 2.2 + Math.sin(t * 3.2) * 0.08;
    leftArmRotX = -2.45;
    rightArmRotX = -2.45;
    leftArmRotZ = 0.35;
    rightArmRotZ = -0.35;

    camPos.copy(o).addScaledVector(fwd, 5.8 + p * 1.4).addScaledVector(right, THREE.MathUtils.lerp(2.6, -2.6, p));
    camPos.y = o.y + 2.4 + p * 1.8;
    camLookAt.set(o.x, o.y + 4.8 + p * 2.2, o.z);
    camFov = 62;
  } else if (t < 6.1) {
    phase = 4;
    phaseLabel = 'OMEGA APOCALYPSE!!';
    const p = (t - 4.4) / 1.7;
    const snap = Math.min(1, p * 5.0);
    heroPosOffsetY = THREE.MathUtils.lerp(2.2, 1.35, snap);
    heroPitch = -0.22 * snap;
    leftArmRotX = THREE.MathUtils.lerp(-2.45, -1.1, snap);
    rightArmRotX = THREE.MathUtils.lerp(-2.45, -1.1, snap);
    leftArmRotZ = 0.95;
    rightArmRotZ = -0.95;

    // High sweeping orbital crane framing ALL 6 cosmic strike pillars slamming the arena!
    const ang = s.baseYaw + Math.PI + 0.85 + p * 1.1;
    camPos.set(o.x + Math.sin(ang) * 14.5, o.y + 9.2 - p * 1.6, o.z + Math.cos(ang) * 14.5);
    camLookAt.set(o.x, o.y + 1.8, o.z);
    camFov = 64;
  } else {
    phase = 5;
    phaseLabel = 'REALITY RESTORED';
    const p = (t - 6.1) / Math.max(0.01, s.duration - 6.1);
    const smooth = p * p * (3 - 2 * p);
    heroPosOffsetY = THREE.MathUtils.lerp(1.35, 0, smooth);
    heroPitch = THREE.MathUtils.lerp(-0.22, 0, smooth);
    leftArmRotX = THREE.MathUtils.lerp(-1.1, -0.08, smooth);
    rightArmRotX = THREE.MathUtils.lerp(-1.1, -0.08, smooth);
    leftArmRotZ = THREE.MathUtils.lerp(0.95, 0, smooth);
    rightArmRotZ = THREE.MathUtils.lerp(-0.95, 0, smooth);

    const endCam = o.clone().addScaledVector(fwd, -3.0).add(new THREE.Vector3(0, 2.25, 0));
    const highCam = o.clone().addScaledVector(fwd, -11.0).addScaledVector(right, 4.5).add(new THREE.Vector3(0, 7.6, 0));
    camPos.copy(highCam).lerp(endCam, smooth);
    camLookAt.set(o.x, o.y + THREE.MathUtils.lerp(1.8, 1.35, smooth), o.z);
    camFov = THREE.MathUtils.lerp(62, 54, smooth);
  }

  return {
    phase,
    phaseLabel,
    camPos,
    camLookAt,
    camFov,
    heroPosOffsetY,
    heroPitch,
    heroYawOffset: 0,
    leftLegRotX: 0,
    rightLegRotX: 0,
    leftArmRotX,
    rightArmRotX,
    leftArmRotZ,
    rightArmRotZ,
    finisherProgress: -1,
    beamScaleLen: 0,
    beamOpacity: 0,
    chargeOrbScale: 0,
  };
}

function getTargetClusterWorld(s: UltimateCinematicSession, fwd: THREE.Vector3, right: THREE.Vector3): { center: THREE.Vector3; pts: THREE.Vector3[] } {
  if (s.targets.length > 0) {
    const center = new THREE.Vector3();
    const pts = s.targets.slice(0, 4).map(tg => {
      center.add(tg.startPos);
      return tg.startPos.clone();
    });
    center.divideScalar(pts.length);
    return { center, pts };
  }
  const center = s.origin.clone().addScaledVector(fwd, 8.5);
  const pts = [0, 1, 2, 3].map(i => {
    const ang = (i / 4) * Math.PI * 2 + 0.4;
    return center.clone().addScaledVector(right, Math.cos(ang) * 4.0).addScaledVector(fwd, Math.sin(ang) * 4.0);
  });
  return { center, pts };
}

// -----------------------------------------------------------------------------
// 6. SUPERMAN — Skybound Orbital Heat-Vision Sweep & Aerial Solar Flare (6.6s)
// -----------------------------------------------------------------------------
function evaluateSolarFlareFrame(s: UltimateCinematicSession): UltimateCinematicFrame {
  const t = THREE.MathUtils.clamp(s.elapsed, 0, s.duration);
  const o = s.origin;
  const fwd = new THREE.Vector3(-Math.sin(s.baseYaw), 0, -Math.cos(s.baseYaw)).normalize();
  const right = new THREE.Vector3(Math.cos(s.baseYaw), 0, -Math.sin(s.baseYaw)).normalize();
  const { center, pts } = getTargetClusterWorld(s, fwd, right);
  const count = Math.max(1, pts.length);

  let phase: 1 | 2 | 3 | 4 | 5 = 1;
  let phaseLabel = 'LAUNCHING SKYWARD';
  const camPos = new THREE.Vector3();
  const camLookAt = new THREE.Vector3();
  let camFov = 54;
  let heroPosOffsetY = 0;
  let heroPitch = 0;
  let heroYawOffset = 0;
  let leftArmRotX = 0;
  let rightArmRotX = 0;
  let leftArmRotZ = 0;
  let rightArmRotZ = 0;

  if (t < 0.95) {
    phase = 1;
    phaseLabel = 'ASCENDING TO THE SKY';
    const p = t / 0.95;
    const ease = 1 - Math.pow(1 - p, 2);
    heroPosOffsetY = ease * 11.8;
    heroPitch = -0.35 * (1 - p * 0.5);
    leftArmRotZ = 0.25;
    rightArmRotZ = -0.25;
    rightArmRotX = -2.4;
    camPos.copy(o).addScaledVector(fwd, -5.2).addScaledVector(right, 3.8);
    camPos.y = o.y + 1.8 + heroPosOffsetY * 0.3;
    camLookAt.set(o.x, o.y + 1.6 + heroPosOffsetY * 0.95, o.z);
    camFov = THREE.MathUtils.lerp(56, 62, p);
  } else if (t < 4.25) {
    phase = 3;
    const segDur = (4.25 - 0.95) / count;
    const idx = Math.min(count - 1, Math.floor((t - 0.95) / segDur));
    const sp = ((t - 0.95) - idx * segDur) / segDur;
    const target = pts[idx];
    phaseLabel = `ORBITAL HEAT VISION [${idx + 1}/${count}]`;
    heroPosOffsetY = 11.8 + Math.sin(t * 4) * 0.16;
    heroPitch = 0.42;
    heroYawOffset = Math.atan2(target.x - o.x, target.z - o.z) - (s.baseYaw + Math.PI);
    leftArmRotZ = 0.42;
    rightArmRotZ = -0.42;
    // Dynamic camera cuts right beside each struck enemy looking up into the descending laser beams!
    const sideDir = idx % 2 === 0 ? 1 : -1;
    camPos.copy(target).addScaledVector(right, sideDir * 5.2).addScaledVector(fwd, -4.8);
    camPos.y = o.y + 2.2 + sp * 1.4;
    camLookAt.copy(target).lerp(new THREE.Vector3(o.x, o.y + heroPosOffsetY * 0.85, o.z), 0.32);
    camFov = 54 - Math.sin(sp * Math.PI) * 5;
  } else if (t < 5.65) {
    phase = 4;
    phaseLabel = 'AERIAL SOLAR FLARE!!';
    const p = (t - 4.25) / 1.4;
    heroPosOffsetY = 11.8 + Math.sin(t * 14) * 0.08;
    heroPitch = -0.24;
    leftArmRotZ = 1.42;
    rightArmRotZ = -1.42;
    const dist = THREE.MathUtils.lerp(12.5, 18.5, p);
    camPos.copy(o).addScaledVector(fwd, -dist).addScaledVector(right, Math.sin(p * Math.PI) * 6.5);
    camPos.y = o.y + 10.5 + p * 3.8;
    camLookAt.copy(center).lerp(new THREE.Vector3(o.x, o.y + 10.8, o.z), 0.65);
    camFov = 68;
  } else {
    phase = 5;
    phaseLabel = 'DESCENDING';
    const p = (t - 5.65) / Math.max(0.01, s.duration - 5.65);
    const smooth = p * p * (3 - 2 * p);
    heroPosOffsetY = THREE.MathUtils.lerp(11.8, 0, smooth);
    heroPitch = THREE.MathUtils.lerp(-0.24, 0, smooth);
    leftArmRotZ = THREE.MathUtils.lerp(1.42, 0, smooth);
    rightArmRotZ = THREE.MathUtils.lerp(-1.42, 0, smooth);
    const skyCam = o.clone().addScaledVector(fwd, -14.0).addScaledVector(right, 3.2).add(new THREE.Vector3(0, 11.2, 0));
    const endCam = o.clone().addScaledVector(fwd, -3.0).add(new THREE.Vector3(0, 2.25, 0));
    camPos.copy(skyCam).lerp(endCam, smooth);
    camLookAt.set(o.x, o.y + THREE.MathUtils.lerp(8.5, 1.35, smooth), o.z);
    camFov = THREE.MathUtils.lerp(62, 54, smooth);
  }

  return {
    phase,
    phaseLabel,
    camPos,
    camLookAt,
    camFov,
    heroPosOffsetY,
    heroPitch,
    heroYawOffset,
    leftLegRotX: heroPosOffsetY > 0.35 ? 0.16 : 0,
    rightLegRotX: heroPosOffsetY > 0.35 ? -0.14 : 0,
    leftArmRotX,
    rightArmRotX,
    leftArmRotZ,
    rightArmRotZ,
    finisherProgress: -1,
    beamScaleLen: 0,
    beamOpacity: 0,
    chargeOrbScale: 0,
  };
}

// -----------------------------------------------------------------------------
// 7. THE FLASH — Speed Force Tornado (5.8s high-speed orbit -> funnel lift -> drop)
// -----------------------------------------------------------------------------
function evaluateInfiniteMassPunchFrame(s: UltimateCinematicSession): UltimateCinematicFrame {
  const t = THREE.MathUtils.clamp(s.elapsed, 0, s.duration);
  const o = s.origin;
  const fwd = new THREE.Vector3(-Math.sin(s.baseYaw), 0, -Math.cos(s.baseYaw)).normalize();
  const right = new THREE.Vector3(Math.cos(s.baseYaw), 0, -Math.sin(s.baseYaw)).normalize();
  const { center } = getTargetClusterWorld(s, fwd, right);
  const collapseAt = 4.55;

  let phase: 1 | 2 | 3 | 4 | 5 = 1;
  let phaseLabel = 'SPEED FORCE TORNADO';
  const camPos = new THREE.Vector3();
  const camLookAt = new THREE.Vector3();
  let camFov = 62;
  let heroPosOffsetX = 0;
  let heroPosOffsetY = 0;
  let heroPosOffsetZ = 0;
  let heroPitch = 0.28;
  let heroYawOffset = 0;
  let leftLegRotX = 0;
  let rightLegRotX = 0;
  let leftArmRotX = 0;
  let rightArmRotX = 0;

  if (t < collapseAt) {
    const p = t / collapseAt;
    phase = p < 0.38 ? 1 : 4;
    phaseLabel = p < 0.38 ? 'RUNNING THE VORTEX' : 'SPEED FORCE TORNADO!!';
    const spin = t * (10 + p * 12);
    const orbitR = THREE.MathUtils.lerp(6.4, 4.9, Math.min(1, p * 2.0));
    const hx = center.x + Math.cos(spin) * orbitR;
    const hz = center.z + Math.sin(spin) * orbitR;
    heroPosOffsetX = hx - o.x;
    heroPosOffsetZ = hz - o.z;
    heroPosOffsetY = 0.08 + Math.abs(Math.sin(t * 26)) * 0.14;
    heroYawOffset = Math.atan2(-Math.sin(spin), Math.cos(spin)) - (s.baseYaw + Math.PI);
    leftLegRotX = Math.sin(t * 36) * 0.78;
    rightLegRotX = -leftLegRotX;
    leftArmRotX = -leftLegRotX;
    rightArmRotX = leftLegRotX;

    // Sweeping dramatic camera circling up to show Flash racing & enemies lifted into the funnel!
    const camAng = s.baseYaw + Math.PI + p * Math.PI * 1.45;
    const camRad = THREE.MathUtils.lerp(11.5, 14.5, p);
    camPos.set(center.x + Math.sin(camAng) * camRad, o.y + 1.8 + p * 7.2, center.z + Math.cos(camAng) * camRad);
    camLookAt.set(center.x, o.y + 2.2 + p * 3.8, center.z);
    camFov = THREE.MathUtils.lerp(62, 68, p);
  } else {
    phase = 5;
    phaseLabel = 'VORTEX COLLAPSE';
    const p = (t - collapseAt) / Math.max(0.01, s.duration - collapseAt);
    const smooth = p * p * (3 - 2 * p);
    heroPosOffsetX = THREE.MathUtils.lerp(center.x - o.x + 4.9, 0, smooth);
    heroPosOffsetZ = THREE.MathUtils.lerp(center.z - o.z, 0, smooth);
    heroPitch = THREE.MathUtils.lerp(0.28, 0, smooth);
    const wideCam = center.clone().addScaledVector(fwd, -12.0).addScaledVector(right, 4.5).add(new THREE.Vector3(0, 6.2, 0));
    const endCam = o.clone().addScaledVector(fwd, -3.0).add(new THREE.Vector3(0, 2.25, 0));
    camPos.copy(wideCam).lerp(endCam, smooth);
    camLookAt.copy(center).lerp(o.clone().add(new THREE.Vector3(0, 1.35, 0)), smooth);
    camFov = THREE.MathUtils.lerp(66, 54, smooth);
  }

  return {
    phase,
    phaseLabel,
    camPos,
    camLookAt,
    camFov,
    heroPosOffsetX,
    heroPosOffsetY,
    heroPosOffsetZ,
    heroPitch,
    heroYawOffset,
    leftLegRotX,
    rightLegRotX,
    leftArmRotX,
    rightArmRotX,
    leftArmRotZ: 0,
    rightArmRotZ: 0,
    finisherProgress: -1,
    beamScaleLen: 0,
    beamOpacity: 0,
    chargeOrbScale: 0,
  };
}

// -----------------------------------------------------------------------------
// 8. THOR — Bifrost God Blast (6.6s sky ascent -> Rainbow Bridge slam)
// -----------------------------------------------------------------------------
function evaluateBifrostGodBlastFrame(s: UltimateCinematicSession): UltimateCinematicFrame {
  const t = THREE.MathUtils.clamp(s.elapsed, 0, s.duration);
  const o = s.origin;
  const fwd = new THREE.Vector3(-Math.sin(s.baseYaw), 0, -Math.cos(s.baseYaw)).normalize();
  const right = new THREE.Vector3(Math.cos(s.baseYaw), 0, -Math.sin(s.baseYaw)).normalize();

  let phase: 1 | 2 | 3 | 4 | 5 = 1;
  let phaseLabel = 'SUMMONING ASGARDIAN STORM';
  const camPos = new THREE.Vector3();
  const camLookAt = new THREE.Vector3();
  let camFov = 54;
  let heroPosOffsetY = 0;
  let heroPitch = 0;
  let leftArmRotX = 0;
  let rightArmRotX = -2.4;
  let leftArmRotZ = 0.25;
  let rightArmRotZ = -0.25;

  if (t < 1.8) {
    phase = 1;
    phaseLabel = 'SKIES OF ASGARD ANSWER';
    const p = t / 1.8;
    heroPosOffsetY = Math.pow(p, 1.8) * 1.1;
    rightArmRotX = -2.65 * Math.min(1, p * 1.5);
    camPos.copy(o).addScaledVector(fwd, 4.4).addScaledVector(right, THREE.MathUtils.lerp(2.6, -2.1, p));
    camPos.y = o.y + 0.65 + p * 0.7;
    camLookAt.set(o.x, o.y + 1.8 + heroPosOffsetY * 0.8, o.z);
    camFov = 52;
  } else if (t < 3.5) {
    phase = 3;
    phaseLabel = 'CHANNELING THE BIFROST';
    const p = (t - 1.8) / 1.7;
    heroPosOffsetY = 1.1 + Math.sin(p * Math.PI * 0.5) * 4.4;
    heroPitch = -0.18;
    rightArmRotX = -2.75;
    leftArmRotZ = 0.65;
    camPos.copy(o).addScaledVector(fwd, 7.2 + p * 2.5).addScaledVector(right, -2.5 + p * 4.2);
    camPos.y = o.y + 1.8 + p * 2.6;
    camLookAt.set(o.x, o.y + 1.4 + heroPosOffsetY * 0.7, o.z);
    camFov = 62;
  } else if (t < 5.35) {
    phase = 4;
    phaseLabel = 'BIFROST GOD BLAST!!';
    const p = (t - 3.5) / 1.85;
    const drop = Math.min(1, p * 7.5);
    heroPosOffsetY = THREE.MathUtils.lerp(5.5, -0.15, drop);
    heroPitch = 0.35 * drop;
    rightArmRotX = THREE.MathUtils.lerp(-2.75, -0.95, drop);
    leftArmRotX = 0.55 * drop;
    camPos.copy(o).addScaledVector(fwd, -4.8 - p * 4.5).addScaledVector(right, Math.cos(p * Math.PI) * 3.8);
    camPos.y = o.y + 2.4 + p * 3.2;
    camLookAt.set(o.x, o.y + 1.6, o.z);
    camFov = 66;
  } else {
    phase = 5;
    phaseLabel = 'TEMPEST CLEARING';
    const p = (t - 5.35) / Math.max(0.01, s.duration - 5.35);
    const smooth = p * p * (3 - 2 * p);
    heroPosOffsetY = THREE.MathUtils.lerp(-0.15, 0, smooth);
    heroPitch = THREE.MathUtils.lerp(0.35, 0, smooth);
    rightArmRotX = THREE.MathUtils.lerp(-0.95, -0.08, smooth);
    leftArmRotX = THREE.MathUtils.lerp(0.55, -0.08, smooth);
    const endCam = o.clone().addScaledVector(fwd, -3.0).add(new THREE.Vector3(0, 2.25, 0));
    const wideCam = o.clone().addScaledVector(fwd, -8.8).addScaledVector(right, -3.4).add(new THREE.Vector3(0, 5.1, 0));
    camPos.copy(wideCam).lerp(endCam, smooth);
    camLookAt.set(o.x, o.y + 1.35, o.z);
    camFov = THREE.MathUtils.lerp(62, 54, smooth);
  }

  return {
    phase,
    phaseLabel,
    camPos,
    camLookAt,
    camFov,
    heroPosOffsetY,
    heroPitch,
    heroYawOffset: 0,
    leftLegRotX: heroPosOffsetY > 0.4 ? -0.25 : 0,
    rightLegRotX: heroPosOffsetY > 0.4 ? 0.3 : 0,
    leftArmRotX,
    rightArmRotX,
    leftArmRotZ,
    rightArmRotZ,
    finisherProgress: -1,
    beamScaleLen: 0,
    beamOpacity: 0,
    chargeOrbScale: 0,
  };
}

// -----------------------------------------------------------------------------
// 9. IRON MAN — Proton Cannon & Unibeam (5.6s ordnance deploy -> spiral beam)
// -----------------------------------------------------------------------------
function evaluateProtonCannonFrame(s: UltimateCinematicSession): UltimateCinematicFrame {
  const t = THREE.MathUtils.clamp(s.elapsed, 0, s.duration);
  const o = s.origin;
  const fwd = new THREE.Vector3(-Math.sin(s.baseYaw), 0, -Math.cos(s.baseYaw)).normalize();
  const right = new THREE.Vector3(Math.cos(s.baseYaw), 0, -Math.sin(s.baseYaw)).normalize();

  let phase: 1 | 2 | 3 | 4 | 5 = 1;
  let phaseLabel = 'DEPLOYING PROTON CANNON';
  const camPos = new THREE.Vector3();
  const camLookAt = new THREE.Vector3();
  let camFov = 48;
  let heroPosOffsetY = 0;
  let heroPitch = 0;
  let leftArmRotX = -0.5;
  let rightArmRotX = -1.2;

  if (t < 2.02) {
    phase = 1;
    phaseLabel = 'ARC REACTOR OVERDRIVE';
    const p = t / 2.02;
    heroPosOffsetY = Math.sin(p * Math.PI * 0.5) * 0.32;
    heroPitch = 0.08 * p;
    rightArmRotX = THREE.MathUtils.lerp(-0.4, -1.45, p);
    leftArmRotX = THREE.MathUtils.lerp(-0.3, -1.15, p);
    camPos.copy(o).addScaledVector(fwd, THREE.MathUtils.lerp(3.2, 4.1, p)).addScaledVector(right, THREE.MathUtils.lerp(2.4, 2.9, p));
    camPos.y = o.y + 1.45;
    camLookAt.copy(o).addScaledVector(right, 0.55).add(new THREE.Vector3(0, 1.38, 0));
    camFov = THREE.MathUtils.lerp(46, 40, p);
  } else if (t < 2.35) {
    phase = 2;
    phaseLabel = 'TARGET LOCKED';
    heroPosOffsetY = 0.32;
    rightArmRotX = -1.48;
    leftArmRotX = -1.2;
    camPos.copy(o).addScaledVector(fwd, 3.3).addScaledVector(right, 2.1);
    camPos.y = o.y + 1.5;
    camLookAt.copy(o).addScaledVector(fwd, 2.5).add(new THREE.Vector3(0, 1.45, 0));
    camFov = 36;
  } else if (t < 4.35) {
    phase = 4;
    phaseLabel = 'PROTON CANNON — FIRE!!';
    const p = (t - 2.35) / 2.0;
    heroPosOffsetY = 0.25;
    heroPitch = 0.14; // Braced backward against massive recoil!
    rightArmRotX = -1.52;
    leftArmRotX = -1.3;
    camPos.copy(o).addScaledVector(fwd, -3.5 - p * 1.4).addScaledVector(right, THREE.MathUtils.lerp(3.4, -2.1, p));
    camPos.y = o.y + 1.65 + p * 0.65;
    camLookAt.copy(o).addScaledVector(fwd, 10 + p * 8).add(new THREE.Vector3(0, 1.45, 0));
    camFov = 58 + Math.sin(p * Math.PI) * 7;
  } else {
    phase = 5;
    phaseLabel = 'DISENGAGING ORDNANCE';
    const p = (t - 4.35) / Math.max(0.01, s.duration - 4.35);
    const smooth = p * p * (3 - 2 * p);
    heroPosOffsetY = THREE.MathUtils.lerp(0.25, 0, smooth);
    heroPitch = THREE.MathUtils.lerp(0.14, 0, smooth);
    rightArmRotX = THREE.MathUtils.lerp(-1.5, -0.08, smooth);
    leftArmRotX = THREE.MathUtils.lerp(-1.3, -0.08, smooth);
    const endCam = o.clone().addScaledVector(fwd, -3.0).add(new THREE.Vector3(0, 2.25, 0));
    const sideCam = o.clone().addScaledVector(fwd, -4.5).addScaledVector(right, -2.0).add(new THREE.Vector3(0, 2.3, 0));
    camPos.copy(sideCam).lerp(endCam, smooth);
    camLookAt.copy(o).addScaledVector(fwd, THREE.MathUtils.lerp(10, 4.2, smooth)).add(new THREE.Vector3(0, 1.35, 0));
    camFov = THREE.MathUtils.lerp(58, 54, smooth);
  }

  return {
    phase,
    phaseLabel,
    camPos,
    camLookAt,
    camFov,
    heroPosOffsetY,
    heroPitch,
    heroYawOffset: 0,
    leftLegRotX: heroPosOffsetY > 0.1 ? -0.22 : 0,
    rightLegRotX: heroPosOffsetY > 0.1 ? 0.25 : 0,
    leftArmRotX,
    rightArmRotX,
    leftArmRotZ: 0,
    rightArmRotZ: -0.18,
    finisherProgress: -1,
    beamScaleLen: 0,
    beamOpacity: 0,
    chargeOrbScale: 0,
  };
}

// -----------------------------------------------------------------------------
// 10. DOCTOR STRANGE — Mirror Dimension & Crimson Bands (6.8s mystic cage)
// -----------------------------------------------------------------------------
function evaluateMirrorDimensionFrame(s: UltimateCinematicSession): UltimateCinematicFrame {
  const t = THREE.MathUtils.clamp(s.elapsed, 0, s.duration);
  const o = s.origin;
  const fwd = new THREE.Vector3(-Math.sin(s.baseYaw), 0, -Math.cos(s.baseYaw)).normalize();
  const right = new THREE.Vector3(Math.cos(s.baseYaw), 0, -Math.sin(s.baseYaw)).normalize();

  let phase: 1 | 2 | 3 | 4 | 5 = 1;
  let phaseLabel = 'OPENING MIRROR DIMENSION';
  const camPos = new THREE.Vector3();
  const camLookAt = new THREE.Vector3();
  let camFov = 50;
  let heroPosOffsetY = 0;
  let leftArmRotX = -1.1;
  let rightArmRotX = -1.1;
  let leftArmRotZ = 0.65;
  let rightArmRotZ = -0.65;

  if (t < 2.4) {
    phase = 1;
    phaseLabel = 'ELDRITCH MANDALAS ACTIVE';
    const p = t / 2.4;
    heroPosOffsetY = Math.sin(p * Math.PI * 0.5) * 0.95 + Math.sin(t * 2.8) * 0.08;
    const ang = s.baseYaw + Math.PI + THREE.MathUtils.lerp(-1.1, 1.1, p);
    camPos.set(o.x + Math.sin(ang) * 4.8, o.y + 1.45 + p * 0.85, o.z + Math.cos(ang) * 4.8);
    camLookAt.set(o.x, o.y + 1.4 + heroPosOffsetY * 0.6, o.z);
    camFov = 52;
  } else if (t < 4.1) {
    phase = 3;
    phaseLabel = 'CRIMSON BANDS OF CYTTORAK';
    const p = (t - 2.4) / 1.7;
    heroPosOffsetY = 0.95 + Math.sin(t * 3.5) * 0.06;
    leftArmRotX = -1.48;
    rightArmRotX = -1.48;
    leftArmRotZ = THREE.MathUtils.lerp(0.65, 0.25, p);
    rightArmRotZ = THREE.MathUtils.lerp(-0.65, -0.25, p);
    camPos.copy(o).addScaledVector(fwd, -3.4).addScaledVector(right, THREE.MathUtils.lerp(3.2, -3.2, p));
    camPos.y = o.y + 2.4 + Math.sin(p * Math.PI) * 0.9;
    camLookAt.copy(o).addScaledVector(fwd, 5.8).add(new THREE.Vector3(0, 1.55, 0));
    camFov = 56;
  } else if (t < 5.75) {
    phase = 4;
    phaseLabel = 'EYE OF AGAMOTTO UNLEASHED!!';
    const p = (t - 4.1) / 1.65;
    heroPosOffsetY = 1.0;
    leftArmRotX = -1.62;
    rightArmRotX = -1.62;
    leftArmRotZ = 0.14;
    rightArmRotZ = -0.14;
    camPos.copy(o).addScaledVector(fwd, -4.6).addScaledVector(right, -3.4 + p * 1.4);
    camPos.y = o.y + 3.2 + p * 1.2;
    camLookAt.copy(o).addScaledVector(fwd, 8.5).add(new THREE.Vector3(0, 1.6, 0));
    camFov = 62;
  } else {
    phase = 5;
    phaseLabel = 'REALITY FOLDING BACK';
    const p = (t - 5.75) / Math.max(0.01, s.duration - 5.75);
    const smooth = p * p * (3 - 2 * p);
    heroPosOffsetY = THREE.MathUtils.lerp(1.0, 0, smooth);
    leftArmRotX = THREE.MathUtils.lerp(-1.55, -0.08, smooth);
    rightArmRotX = THREE.MathUtils.lerp(-1.55, -0.08, smooth);
    leftArmRotZ = THREE.MathUtils.lerp(0.14, 0, smooth);
    rightArmRotZ = THREE.MathUtils.lerp(-0.14, 0, smooth);
    const endCam = o.clone().addScaledVector(fwd, -3.0).add(new THREE.Vector3(0, 2.25, 0));
    const wideCam = o.clone().addScaledVector(fwd, -4.2).addScaledVector(right, -2.0).add(new THREE.Vector3(0, 3.6, 0));
    camPos.copy(wideCam).lerp(endCam, smooth);
    camLookAt.copy(o).addScaledVector(fwd, THREE.MathUtils.lerp(7.5, 4.2, smooth)).add(new THREE.Vector3(0, 1.35, 0));
    camFov = THREE.MathUtils.lerp(60, 54, smooth);
  }

  return {
    phase,
    phaseLabel,
    camPos,
    camLookAt,
    camFov,
    heroPosOffsetY,
    heroPitch: 0,
    heroYawOffset: 0,
    leftLegRotX: heroPosOffsetY > 0.2 ? 0.14 : 0,
    rightLegRotX: heroPosOffsetY > 0.2 ? -0.14 : 0,
    leftArmRotX,
    rightArmRotX,
    leftArmRotZ,
    rightArmRotZ,
    finisherProgress: -1,
    beamScaleLen: 0,
    beamOpacity: 0,
    chargeOrbScale: 0,
  };
}

// -----------------------------------------------------------------------------
// 11. GREEN LANTERN — Deep-Space Emerald Prison & Power Battery Implosion (6.6s)
// -----------------------------------------------------------------------------
function evaluateLanternConstructFrame(s: UltimateCinematicSession): UltimateCinematicFrame {
  const t = THREE.MathUtils.clamp(s.elapsed, 0, s.duration);
  const o = s.origin;
  const fwd = new THREE.Vector3(-Math.sin(s.baseYaw), 0, -Math.cos(s.baseYaw)).normalize();
  const right = new THREE.Vector3(Math.cos(s.baseYaw), 0, -Math.sin(s.baseYaw)).normalize();
  const { center } = getTargetClusterWorld(s, fwd, right);
  const implodeAt = 4.55;

  let phase: 1 | 2 | 3 | 4 | 5 = 1;
  let phaseLabel = 'IN BRIGHTEST DAY...';
  const camPos = new THREE.Vector3();
  const camLookAt = new THREE.Vector3();
  let camFov = 54;
  let heroPosOffsetY = 0;
  let leftArmRotX = -0.3;
  let rightArmRotX = -1.6;
  let leftArmRotZ = 0.2;
  let rightArmRotZ = -0.2;

  if (t < 1.2) {
    phase = 1;
    phaseLabel = 'SECTOR LOCKED — CONSTRUCTING PRISON';
    const p = t / 1.2;
    heroPosOffsetY = Math.sin(p * Math.PI * 0.5) * 1.4;
    rightArmRotX = THREE.MathUtils.lerp(-0.4, -1.85, p);
    camPos.copy(o).addScaledVector(fwd, -4.2).addScaledVector(right, 3.0);
    camPos.y = o.y + 1.6 + heroPosOffsetY * 0.5;
    camLookAt.copy(center).add(new THREE.Vector3(0, 2.2, 0));
    camFov = 54;
  } else if (t < implodeAt) {
    phase = 3;
    phaseLabel = 'DEEP-SPACE EMERALD CONTAINMENT';
    const p = (t - 1.2) / (implodeAt - 1.2);
    heroPosOffsetY = 1.4 + p * 0.9;
    rightArmRotX = -1.85;
    leftArmRotX = -0.5;
    const ang = s.baseYaw + Math.PI + THREE.MathUtils.lerp(-0.7, 1.35, p);
    camPos.set(center.x + Math.sin(ang) * 12.2, o.y + 2.8 + p * 4.2, center.z + Math.cos(ang) * 12.2);
    camLookAt.set(center.x, o.y + THREE.MathUtils.lerp(2.6, 5.8, p), center.z);
    camFov = THREE.MathUtils.lerp(56, 64, p);
  } else if (t < 5.55) {
    phase = 4;
    phaseLabel = 'BEWARE MY POWER — IMPLOSION!!';
    const p = (t - implodeAt) / 1.0;
    heroPosOffsetY = 2.3;
    rightArmRotX = -0.8;
    leftArmRotX = -0.8;
    rightArmRotZ = -0.9;
    leftArmRotZ = 0.9;
    camPos.copy(center).addScaledVector(fwd, -13.5).addScaledVector(right, THREE.MathUtils.lerp(3.5, -2.5, p));
    camPos.y = o.y + 7.0;
    camLookAt.set(center.x, o.y + 5.5, center.z);
    camFov = 66;
  } else {
    phase = 5;
    phaseLabel = 'SECTOR SECURED';
    const p = (t - 5.55) / Math.max(0.01, s.duration - 5.55);
    const smooth = p * p * (3 - 2 * p);
    heroPosOffsetY = THREE.MathUtils.lerp(2.3, 0, smooth);
    rightArmRotX = THREE.MathUtils.lerp(-0.8, -0.08, smooth);
    leftArmRotX = THREE.MathUtils.lerp(-0.8, -0.08, smooth);
    rightArmRotZ = THREE.MathUtils.lerp(-0.9, 0, smooth);
    leftArmRotZ = THREE.MathUtils.lerp(0.9, 0, smooth);
    const highCam = center.clone().addScaledVector(fwd, -11.5).add(new THREE.Vector3(0, 6.2, 0));
    const endCam = o.clone().addScaledVector(fwd, -3.0).add(new THREE.Vector3(0, 2.25, 0));
    camPos.copy(highCam).lerp(endCam, smooth);
    camLookAt.copy(center).lerp(o.clone().add(new THREE.Vector3(0, 1.35, 0)), smooth);
    camFov = THREE.MathUtils.lerp(62, 54, smooth);
  }

  return {
    phase,
    phaseLabel,
    camPos,
    camLookAt,
    camFov,
    heroPosOffsetY,
    heroPitch: 0,
    heroYawOffset: 0,
    leftLegRotX: heroPosOffsetY > 0.2 ? 0.14 : 0,
    rightLegRotX: heroPosOffsetY > 0.2 ? -0.14 : 0,
    leftArmRotX,
    rightArmRotX,
    leftArmRotZ,
    rightArmRotZ,
    finisherProgress: -1,
    beamScaleLen: 0,
    beamOpacity: 0,
    chargeOrbScale: 0,
  };
}

// -----------------------------------------------------------------------------
// 12. SHAZAM — The Power of Shazam (5.8s sky lightning bolt -> dive slam)
// -----------------------------------------------------------------------------
function evaluateShazamLightningFrame(s: UltimateCinematicSession): UltimateCinematicFrame {
  const t = THREE.MathUtils.clamp(s.elapsed, 0, s.duration);
  const o = s.origin;
  const fwd = new THREE.Vector3(-Math.sin(s.baseYaw), 0, -Math.cos(s.baseYaw)).normalize();
  const right = new THREE.Vector3(Math.cos(s.baseYaw), 0, -Math.sin(s.baseYaw)).normalize();

  let phase: 1 | 2 | 3 | 4 | 5 = 1;
  let phaseLabel = 'CALLING THE LIVING LIGHTNING';
  const camPos = new THREE.Vector3();
  const camLookAt = new THREE.Vector3();
  let camFov = 52;
  let heroPosOffsetY = 0;
  let heroPitch = 0;
  let leftArmRotX = 0;
  let rightArmRotX = -2.2;

  if (t < 1.95) {
    phase = 1;
    phaseLabel = 'SHAZAM!!';
    const p = t / 1.95;
    heroPosOffsetY = Math.pow(p, 1.5) * 0.45;
    rightArmRotX = THREE.MathUtils.lerp(-0.4, -2.65, p);
    leftArmRotX = THREE.MathUtils.lerp(-0.4, -2.4, p);
    camPos.copy(o).addScaledVector(fwd, 3.8).addScaledVector(right, THREE.MathUtils.lerp(2.2, -1.9, p));
    camPos.y = o.y + 0.55 + p * 0.55;
    camLookAt.set(o.x, o.y + 1.55, o.z);
    camFov = 48;
  } else if (t < 3.2) {
    phase = 3;
    phaseLabel = 'POWER OF ZEUS CHARGING';
    const p = (t - 1.95) / 1.25;
    heroPosOffsetY = 0.45 + Math.sin(p * Math.PI * 0.5) * 3.8;
    heroPitch = -0.22;
    camPos.copy(o).addScaledVector(fwd, 6.2).addScaledVector(right, -2.0 + p * 3.8);
    camPos.y = o.y + 1.5 + p * 2.2;
    camLookAt.set(o.x, o.y + 1.5 + heroPosOffsetY * 0.65, o.z);
    camFov = 60;
  } else if (t < 4.7) {
    phase = 4;
    phaseLabel = 'LIVING LIGHTNING STRIKE!!';
    const p = (t - 3.2) / 1.5;
    const drop = Math.min(1, p * 8.0);
    heroPosOffsetY = THREE.MathUtils.lerp(4.25, -0.18, drop);
    heroPitch = 0.36 * drop;
    rightArmRotX = THREE.MathUtils.lerp(-2.65, -0.95, drop);
    leftArmRotX = THREE.MathUtils.lerp(-2.4, 0.55, drop);
    camPos.copy(o).addScaledVector(fwd, -4.6 - p * 4.2).addScaledVector(right, Math.sin(p * Math.PI) * 3.2);
    camPos.y = o.y + 2.0 + p * 2.4;
    camLookAt.set(o.x, o.y + 1.4, o.z);
    camFov = 66;
  } else {
    phase = 5;
    phaseLabel = 'THUNDER SUBSIDES';
    const p = (t - 4.7) / Math.max(0.01, s.duration - 4.7);
    const smooth = p * p * (3 - 2 * p);
    heroPosOffsetY = THREE.MathUtils.lerp(-0.18, 0, smooth);
    heroPitch = THREE.MathUtils.lerp(0.36, 0, smooth);
    rightArmRotX = THREE.MathUtils.lerp(-0.95, -0.08, smooth);
    leftArmRotX = THREE.MathUtils.lerp(0.55, -0.08, smooth);
    const endCam = o.clone().addScaledVector(fwd, -3.0).add(new THREE.Vector3(0, 2.25, 0));
    const midCam = o.clone().addScaledVector(fwd, -8.2).addScaledVector(right, 1.5).add(new THREE.Vector3(0, 4.1, 0));
    camPos.copy(midCam).lerp(endCam, smooth);
    camLookAt.set(o.x, o.y + 1.35, o.z);
    camFov = THREE.MathUtils.lerp(62, 54, smooth);
  }

  return {
    phase,
    phaseLabel,
    camPos,
    camLookAt,
    camFov,
    heroPosOffsetY,
    heroPitch,
    heroYawOffset: 0,
    leftLegRotX: heroPosOffsetY > 0.3 ? -0.25 : 0,
    rightLegRotX: heroPosOffsetY > 0.3 ? 0.25 : 0,
    leftArmRotX,
    rightArmRotX,
    leftArmRotZ: 0.32,
    rightArmRotZ: -0.32,
    finisherProgress: -1,
    beamScaleLen: 0,
    beamOpacity: 0,
    chargeOrbScale: 0,
  };
}

// -----------------------------------------------------------------------------
// 13. BATMAN — Bat Swarm Blackout & Batmobile Multi-Takedown (7.2s)
// -----------------------------------------------------------------------------
function evaluateBatwingOrbitalFrame(s: UltimateCinematicSession): UltimateCinematicFrame {
  const t = THREE.MathUtils.clamp(s.elapsed, 0, s.duration);
  const o = s.origin;
  const fwd = new THREE.Vector3(-Math.sin(s.baseYaw), 0, -Math.cos(s.baseYaw)).normalize();
  const right = new THREE.Vector3(Math.cos(s.baseYaw), 0, -Math.sin(s.baseYaw)).normalize();
  const { center, pts } = getTargetClusterWorld(s, fwd, right);
  const count = Math.max(1, pts.length);
  const carStart = 2.4;
  const carEnd = 5.8;

  let phase: 1 | 2 | 3 | 4 | 5 = 1;
  let phaseLabel = 'SUMMONING BAT SWARM';
  const camPos = new THREE.Vector3();
  const camLookAt = new THREE.Vector3();
  let camFov = 54;
  let heroPitch = 0.08;
  let leftArmRotX = -0.5;
  let rightArmRotX = -1.45;

  if (t < carStart) {
    phase = 1;
    phaseLabel = t < 1.25 ? 'UNLEASHING BAT SWARM' : 'PITCH-BLACK VOID ENGULFED';
    const p = t / carStart;
    rightArmRotX = THREE.MathUtils.lerp(-1.45, -0.55, p);
    leftArmRotX = THREE.MathUtils.lerp(-0.4, -1.25, p);
    camPos.copy(o).addScaledVector(fwd, -4.4).addScaledVector(right, THREE.MathUtils.lerp(3.2, -2.6, p));
    camPos.y = o.y + 1.8 + p * 1.6;
    camLookAt.copy(o).lerp(center, Math.min(1, p * 1.2)).add(new THREE.Vector3(0, 1.5, 0));
    camFov = THREE.MathUtils.lerp(54, 62, p);
  } else if (t < carEnd) {
    phase = 4;
    const segDur = (carEnd - carStart) / count;
    const localT = t - carStart;
    const idx = Math.min(count - 1, Math.floor(localT / segDur));
    const sp = (localT - idx * segDur) / segDur;
    const tgt = pts[idx];
    phaseLabel = `BATMOBILE TAKEDOWN [${idx + 1}/${count}]`;
    heroPitch = 0.0;
    rightArmRotX = -0.25;
    leftArmRotX = -0.25;

    // Camera dynamically WHIPS from one enemy to the next right inside the pitch-black void!
    const side = idx % 2 === 0 ? 1 : -1;
    camPos.copy(tgt).addScaledVector(right, side * 5.8).addScaledVector(fwd, -4.2);
    camPos.y = o.y + 1.65 + (1 - sp) * 0.7;
    camLookAt.copy(tgt).add(new THREE.Vector3(0, 1.0, 0));
    camFov = 58 - Math.sin(sp * Math.PI) * 5;
  } else {
    phase = 5;
    phaseLabel = 'I AM THE NIGHT';
    const p = (t - carEnd) / Math.max(0.01, s.duration - carEnd);
    const smooth = p * p * (3 - 2 * p);
    const wideCam = center.clone().addScaledVector(fwd, -9.0).addScaledVector(right, -3.5).add(new THREE.Vector3(0, 4.8, 0));
    const endCam = o.clone().addScaledVector(fwd, -3.0).add(new THREE.Vector3(0, 2.25, 0));
    camPos.copy(wideCam).lerp(endCam, smooth);
    camLookAt.copy(center).lerp(o.clone().add(new THREE.Vector3(0, 1.35, 0)), smooth);
    camFov = THREE.MathUtils.lerp(62, 54, smooth);
  }

  return {
    phase,
    phaseLabel,
    camPos,
    camLookAt,
    camFov,
    heroPosOffsetY: 0,
    heroPitch,
    heroYawOffset: 0,
    leftLegRotX: 0,
    rightLegRotX: 0,
    leftArmRotX,
    rightArmRotX,
    leftArmRotZ: 0,
    rightArmRotZ: 0,
    finisherProgress: -1,
    beamScaleLen: 0,
    beamOpacity: 0,
    chargeOrbScale: 0,
  };
}

// -----------------------------------------------------------------------------
// 14. WONDER WOMAN — Bracelets of Submission & Lasso of Truth (6.0s dive clash)
// -----------------------------------------------------------------------------
function evaluateAmazonianShockwaveFrame(s: UltimateCinematicSession): UltimateCinematicFrame {
  const t = THREE.MathUtils.clamp(s.elapsed, 0, s.duration);
  const o = s.origin;
  const fwd = new THREE.Vector3(-Math.sin(s.baseYaw), 0, -Math.cos(s.baseYaw)).normalize();
  const right = new THREE.Vector3(Math.cos(s.baseYaw), 0, -Math.sin(s.baseYaw)).normalize();

  let phase: 1 | 2 | 3 | 4 | 5 = 1;
  let phaseLabel = 'LASSO OF TRUTH SNARE';
  const camPos = new THREE.Vector3();
  const camLookAt = new THREE.Vector3();
  let camFov = 50;
  let heroPosOffsetY = 0;
  let heroPitch = 0;
  let leftArmRotX = -0.8;
  let rightArmRotX = -0.8;
  let leftArmRotZ = 0.7;
  let rightArmRotZ = -0.7;

  if (t < 1.8) {
    phase = 1;
    phaseLabel = 'LASSO OF TRUTH ACTIVE';
    const p = t / 1.8;
    heroPosOffsetY = Math.sin(p * Math.PI * 0.5) * 2.2;
    const ang = s.baseYaw + Math.PI + p * Math.PI * 1.1;
    camPos.set(o.x + Math.sin(ang) * 4.4, o.y + 1.3 + p * 0.8, o.z + Math.cos(ang) * 4.4);
    camLookAt.set(o.x, o.y + 1.3 + heroPosOffsetY * 0.55, o.z);
    camFov = 52;
  } else if (t < 2.85) {
    phase = 3;
    phaseLabel = 'AMAZONIAN DIVE...';
    const p = (t - 1.8) / 1.05;
    heroPosOffsetY = THREE.MathUtils.lerp(2.2, 0.25, p * p);
    leftArmRotX = -1.55;
    rightArmRotX = -1.55;
    leftArmRotZ = THREE.MathUtils.lerp(0.95, 0.08, p);
    rightArmRotZ = THREE.MathUtils.lerp(-0.95, -0.08, p);
    camPos.copy(o).addScaledVector(fwd, 3.0).addScaledVector(right, 1.45);
    camPos.y = o.y + 1.3;
    camLookAt.set(o.x, o.y + 1.2 + heroPosOffsetY * 0.4, o.z);
    camFov = THREE.MathUtils.lerp(48, 36, p);
  } else if (t < 4.85) {
    phase = 4;
    phaseLabel = 'BRACELETS OF SUBMISSION!!';
    const p = (t - 2.85) / 2.0;
    heroPosOffsetY = 0;
    heroPitch = 0.18;
    leftArmRotX = -1.45;
    rightArmRotX = -1.45;
    leftArmRotZ = 0.05;
    rightArmRotZ = -0.05;
    const dist = THREE.MathUtils.lerp(4.2, 11.4, Math.min(1, p * 1.45));
    camPos.copy(o).addScaledVector(fwd, dist).addScaledVector(right, Math.cos(p * Math.PI) * 3.4);
    camPos.y = o.y + 2.2 + p * 3.2;
    camLookAt.set(o.x, o.y + 1.3, o.z);
    camFov = 66;
  } else {
    phase = 5;
    phaseLabel = 'DIVINE CALM RESTORED';
    const p = (t - 4.85) / Math.max(0.01, s.duration - 4.85);
    const smooth = p * p * (3 - 2 * p);
    heroPitch = THREE.MathUtils.lerp(0.18, 0, smooth);
    leftArmRotX = THREE.MathUtils.lerp(-1.45, -0.08, smooth);
    rightArmRotX = THREE.MathUtils.lerp(-1.45, -0.08, smooth);
    const endCam = o.clone().addScaledVector(fwd, -3.0).add(new THREE.Vector3(0, 2.25, 0));
    const wideCam = o.clone().addScaledVector(fwd, 9.0).addScaledVector(right, -2.5).add(new THREE.Vector3(0, 4.4, 0));
    camPos.copy(wideCam).lerp(endCam, smooth);
    camLookAt.set(o.x, o.y + 1.35, o.z);
    camFov = THREE.MathUtils.lerp(62, 54, smooth);
  }

  return {
    phase,
    phaseLabel,
    camPos,
    camLookAt,
    camFov,
    heroPosOffsetY,
    heroPitch,
    heroYawOffset: 0,
    leftLegRotX: heroPosOffsetY > 0.3 ? -0.22 : 0,
    rightLegRotX: heroPosOffsetY > 0.3 ? 0.25 : 0,
    leftArmRotX,
    rightArmRotX,
    leftArmRotZ,
    rightArmRotZ,
    finisherProgress: -1,
    beamScaleLen: 0,
    beamOpacity: 0,
    chargeOrbScale: 0,
  };
}

// -----------------------------------------------------------------------------
// 15. AQUAMAN — Atlantean Rage (6.6s maelstrom whirlpool -> tsunami wall)
// -----------------------------------------------------------------------------
function evaluateAtlanteanTsunamiFrame(s: UltimateCinematicSession): UltimateCinematicFrame {
  const t = THREE.MathUtils.clamp(s.elapsed, 0, s.duration);
  const o = s.origin;
  const fwd = new THREE.Vector3(-Math.sin(s.baseYaw), 0, -Math.cos(s.baseYaw)).normalize();
  const right = new THREE.Vector3(Math.cos(s.baseYaw), 0, -Math.sin(s.baseYaw)).normalize();

  let phase: 1 | 2 | 3 | 4 | 5 = 1;
  let phaseLabel = 'SUMMONING THE SEVEN SEAS';
  const camPos = new THREE.Vector3();
  const camLookAt = new THREE.Vector3();
  let camFov = 54;
  let heroPosOffsetY = 0;
  let leftArmRotX = -0.5;
  let rightArmRotX = -2.35;

  if (t < 2.85) {
    phase = 1;
    phaseLabel = 'TRIDENT OF ATLAN RISING';
    const p = t / 2.85;
    heroPosOffsetY = Math.sin(p * Math.PI * 0.5) * 1.15;
    rightArmRotX = -2.55;
    leftArmRotX = -1.1;
    const ang = s.baseYaw + Math.PI + THREE.MathUtils.lerp(-0.9, 1.3, p);
    camPos.set(o.x + Math.sin(ang) * 6.0, o.y + 1.5 + p * 1.6, o.z + Math.cos(ang) * 6.0);
    camLookAt.set(o.x, o.y + 1.8, o.z);
    camFov = 56;
  } else if (t < 5.35) {
    phase = 4;
    phaseLabel = 'ATLANTEAN RAGE — TSUNAMI!!';
    const p = (t - 2.85) / 2.5;
    heroPosOffsetY = 1.15;
    rightArmRotX = -1.45;
    leftArmRotX = -1.25;
    camPos.copy(o).addScaledVector(fwd, -4.6).addScaledVector(right, THREE.MathUtils.lerp(4.8, -4.2, p));
    camPos.y = o.y + 3.4 + p * 2.2;
    camLookAt.copy(o).addScaledVector(fwd, 9.5 + p * 8.5).add(new THREE.Vector3(0, 2.2, 0));
    camFov = 66;
  } else {
    phase = 5;
    phaseLabel = 'TIDES RECEDING';
    const p = (t - 5.35) / Math.max(0.01, s.duration - 5.35);
    const smooth = p * p * (3 - 2 * p);
    heroPosOffsetY = THREE.MathUtils.lerp(1.15, 0, smooth);
    rightArmRotX = THREE.MathUtils.lerp(-1.45, -0.08, smooth);
    leftArmRotX = THREE.MathUtils.lerp(-1.25, -0.08, smooth);
    const endCam = o.clone().addScaledVector(fwd, -3.0).add(new THREE.Vector3(0, 2.25, 0));
    const highCam = o.clone().addScaledVector(fwd, -4.6).addScaledVector(right, -3.8).add(new THREE.Vector3(0, 5.2, 0));
    camPos.copy(highCam).lerp(endCam, smooth);
    camLookAt.copy(o).addScaledVector(fwd, THREE.MathUtils.lerp(9.0, 4.2, smooth)).add(new THREE.Vector3(0, 1.35, 0));
    camFov = THREE.MathUtils.lerp(62, 54, smooth);
  }

  return {
    phase,
    phaseLabel,
    camPos,
    camLookAt,
    camFov,
    heroPosOffsetY,
    heroPitch: 0,
    heroYawOffset: 0,
    leftLegRotX: heroPosOffsetY > 0.2 ? 0.14 : 0,
    rightLegRotX: heroPosOffsetY > 0.2 ? -0.14 : 0,
    leftArmRotX,
    rightArmRotX,
    leftArmRotZ: 0.2,
    rightArmRotZ: -0.2,
    finisherProgress: -1,
    beamScaleLen: 0,
    beamOpacity: 0,
    chargeOrbScale: 0,
  };
}

// -----------------------------------------------------------------------------
// 16. SPIDER-MAN — Maximum Spider (5.6s web-zip blitz -> Venom slam)
// -----------------------------------------------------------------------------
function evaluateMaximumSpiderFrame(s: UltimateCinematicSession): UltimateCinematicFrame {
  const t = THREE.MathUtils.clamp(s.elapsed, 0, s.duration);
  const o = s.origin;
  const fwd = new THREE.Vector3(-Math.sin(s.baseYaw), 0, -Math.cos(s.baseYaw)).normalize();
  const right = new THREE.Vector3(Math.cos(s.baseYaw), 0, -Math.sin(s.baseYaw)).normalize();

  let phase: 1 | 2 | 3 | 4 | 5 = 1;
  let phaseLabel = 'IRON SPIDER DEPLOYED';
  const camPos = new THREE.Vector3();
  const camLookAt = new THREE.Vector3();
  let camFov = 54;
  let heroPosOffsetY = 0;
  let heroPitch = 0.16;
  let heroYawOffset = 0;
  let leftLegRotX = -0.35;
  let rightLegRotX = 0.35;
  let leftArmRotX = -0.9;
  let rightArmRotX = -0.9;

  if (t < 1.15) {
    phase = 1;
    phaseLabel = 'WEB-STORM DOME LOCKED';
    const p = t / 1.15;
    heroPosOffsetY = Math.sin(p * Math.PI * 0.5) * 1.4;
    heroPitch = 0.24;
    camPos.copy(o).addScaledVector(fwd, 3.6).addScaledVector(right, THREE.MathUtils.lerp(2.4, -2.0, p));
    camPos.y = o.y + 0.8 + p * 0.7;
    camLookAt.set(o.x, o.y + 1.2 + heroPosOffsetY * 0.5, o.z);
    camFov = 52;
  } else if (t < 3.05) {
    // High-energy orbiting blitz cuts mirroring Maximum Spider
    phase = 2;
    phaseLabel = 'MAXIMUM SPIDER BLITZ!';
    const cut = Math.floor(((t - 1.15) / 1.9) * 3);
    const localP = (((t - 1.15) / 1.9) * 3) % 1;
    heroPosOffsetY = 1.4 + Math.sin(t * 14) * 0.45;
    heroPitch = 0.35;
    heroYawOffset = cut === 1 ? 0.55 : -0.5;
    leftArmRotX = cut % 2 === 0 ? -1.45 : 0.7;
    rightArmRotX = cut % 2 === 0 ? 0.7 : -1.45;
    const sides = [2.9, -2.7, 0.8];
    camPos.copy(o).addScaledVector(fwd, cut === 2 ? -3.2 : 3.1 - localP * 0.6).addScaledVector(right, sides[Math.min(2, cut)]);
    camPos.y = o.y + 1.6 + (cut === 1 ? 1.1 : 0.3);
    camLookAt.set(o.x, o.y + 1.4 + heroPosOffsetY * 0.35, o.z);
    camFov = cut === 1 ? 66 : 58;
  } else if (t < 4.55) {
    phase = 4;
    phaseLabel = 'VENOM SHOCKWAVE SLAM!!';
    const p = (t - 3.05) / 1.5;
    const drop = Math.min(1, p * 6.5);
    heroPosOffsetY = THREE.MathUtils.lerp(1.4, -0.18, drop);
    heroPitch = 0.32 * drop;
    leftArmRotX = -1.5;
    rightArmRotX = -1.5;
    leftLegRotX = -0.55 * drop;
    rightLegRotX = 0.45 * drop;
    camPos.copy(o).addScaledVector(fwd, -4.4 - p * 3.4).addScaledVector(right, Math.cos(p * Math.PI) * 3.1);
    camPos.y = o.y + 1.8 + p * 2.4;
    camLookAt.set(o.x, o.y + 1.2, o.z);
    camFov = 66;
  } else {
    phase = 5;
    phaseLabel = 'FRIENDLY NEIGHBORHOOD CLEAR';
    const p = (t - 4.55) / Math.max(0.01, s.duration - 4.55);
    const smooth = p * p * (3 - 2 * p);
    heroPosOffsetY = THREE.MathUtils.lerp(-0.18, 0, smooth);
    heroPitch = THREE.MathUtils.lerp(0.32, 0, smooth);
    leftLegRotX = THREE.MathUtils.lerp(-0.55, 0, smooth);
    rightLegRotX = THREE.MathUtils.lerp(0.45, 0, smooth);
    leftArmRotX = THREE.MathUtils.lerp(-1.5, -0.08, smooth);
    rightArmRotX = THREE.MathUtils.lerp(-1.5, -0.08, smooth);
    const endCam = o.clone().addScaledVector(fwd, -3.0).add(new THREE.Vector3(0, 2.25, 0));
    const midCam = o.clone().addScaledVector(fwd, -7.2).addScaledVector(right, -2.5).add(new THREE.Vector3(0, 3.8, 0));
    camPos.copy(midCam).lerp(endCam, smooth);
    camLookAt.set(o.x, o.y + 1.35, o.z);
    camFov = THREE.MathUtils.lerp(62, 54, smooth);
  }

  return {
    phase,
    phaseLabel,
    camPos,
    camLookAt,
    camFov,
    heroPosOffsetY,
    heroPitch,
    heroYawOffset,
    leftLegRotX,
    rightLegRotX,
    leftArmRotX,
    rightArmRotX,
    leftArmRotZ: 0.25,
    rightArmRotZ: -0.25,
    finisherProgress: -1,
    beamScaleLen: 0,
    beamOpacity: 0,
    chargeOrbScale: 0,
  };
}

// -----------------------------------------------------------------------------
// 17. SCARLET WITCH — Reality Erasure (6.4s Hex Dome -> Chaos detonation)
// -----------------------------------------------------------------------------
function evaluateChaosRealityErasureFrame(s: UltimateCinematicSession): UltimateCinematicFrame {
  const t = THREE.MathUtils.clamp(s.elapsed, 0, s.duration);
  const o = s.origin;
  const fwd = new THREE.Vector3(-Math.sin(s.baseYaw), 0, -Math.cos(s.baseYaw)).normalize();
  const right = new THREE.Vector3(Math.cos(s.baseYaw), 0, -Math.sin(s.baseYaw)).normalize();

  let phase: 1 | 2 | 3 | 4 | 5 = 1;
  let phaseLabel = 'HEX DOME EXPANDING';
  const camPos = new THREE.Vector3();
  const camLookAt = new THREE.Vector3();
  let camFov = 50;
  let heroPosOffsetY = 0;
  let heroPitch = 0;
  let leftArmRotX = -1.2;
  let rightArmRotX = -1.2;
  let leftArmRotZ = 0.55;
  let rightArmRotZ = -0.55;

  if (t < 2.2) {
    phase = 1;
    phaseLabel = 'WOVEN IN CHAOS MAGIC';
    const p = t / 2.2;
    heroPosOffsetY = Math.sin(p * Math.PI * 0.5) * 1.9 + Math.sin(t * 3.0) * 0.08;
    leftArmRotZ = 0.85 * p;
    rightArmRotZ = -0.85 * p;
    const ang = s.baseYaw + Math.PI + THREE.MathUtils.lerp(-0.9, 1.0, p);
    camPos.set(o.x + Math.sin(ang) * 5.0, o.y + 1.2 + p * 0.9, o.z + Math.cos(ang) * 5.0);
    camLookAt.set(o.x, o.y + 1.35 + heroPosOffsetY * 0.7, o.z);
    camFov = 52;
  } else if (t < 3.85) {
    phase = 3;
    phaseLabel = 'CHAOS WAVE CONVERGING...';
    const p = (t - 2.2) / 1.65;
    heroPosOffsetY = 1.9 + Math.sin(t * 4.5) * 0.1;
    heroPitch = -0.14;
    leftArmRotX = -2.35;
    rightArmRotX = -2.35;
    leftArmRotZ = 0.25;
    rightArmRotZ = -0.25;
    camPos.copy(o).addScaledVector(fwd, THREE.MathUtils.lerp(3.6, 2.5, p)).addScaledVector(right, THREE.MathUtils.lerp(1.8, -1.2, p));
    camPos.y = o.y + 1.55 + heroPosOffsetY * 0.75;
    camLookAt.set(o.x, o.y + 1.6 + heroPosOffsetY * 0.7, o.z);
    camFov = THREE.MathUtils.lerp(44, 34, p);
  } else if (t < 5.45) {
    phase = 4;
    phaseLabel = 'PURE CHAOS — REALITY ERASURE!!';
    const p = (t - 3.85) / 1.6;
    heroPosOffsetY = 1.9;
    heroPitch = -0.24;
    leftArmRotX = -1.45;
    rightArmRotX = -1.45;
    leftArmRotZ = 1.25;
    rightArmRotZ = -1.25;
    const dist = THREE.MathUtils.lerp(4.4, 12.6, Math.min(1, p * 1.45));
    camPos.copy(o).addScaledVector(fwd, dist).addScaledVector(right, Math.sin(p * Math.PI) * 3.8);
    camPos.y = o.y + 2.4 + p * 3.6;
    camLookAt.set(o.x, o.y + 1.7, o.z);
    camFov = 66;
  } else {
    phase = 5;
    phaseLabel = 'REALITY REWRITTEN';
    const p = (t - 5.45) / Math.max(0.01, s.duration - 5.45);
    const smooth = p * p * (3 - 2 * p);
    heroPosOffsetY = THREE.MathUtils.lerp(1.9, 0, smooth);
    heroPitch = THREE.MathUtils.lerp(-0.24, 0, smooth);
    leftArmRotX = THREE.MathUtils.lerp(-1.45, -0.08, smooth);
    rightArmRotX = THREE.MathUtils.lerp(-1.45, -0.08, smooth);
    leftArmRotZ = THREE.MathUtils.lerp(1.25, 0, smooth);
    rightArmRotZ = THREE.MathUtils.lerp(-1.25, 0, smooth);
    const endCam = o.clone().addScaledVector(fwd, -3.0).add(new THREE.Vector3(0, 2.25, 0));
    const wideCam = o.clone().addScaledVector(fwd, 9.6).addScaledVector(right, 2.8).add(new THREE.Vector3(0, 4.8, 0));
    camPos.copy(wideCam).lerp(endCam, smooth);
    camLookAt.set(o.x, o.y + 1.35, o.z);
    camFov = THREE.MathUtils.lerp(62, 54, smooth);
  }

  return {
    phase,
    phaseLabel,
    camPos,
    camLookAt,
    camFov,
    heroPosOffsetY,
    heroPitch,
    heroYawOffset: 0,
    leftLegRotX: heroPosOffsetY > 0.25 ? 0.16 : 0,
    rightLegRotX: heroPosOffsetY > 0.25 ? -0.18 : 0,
    leftArmRotX,
    rightArmRotX,
    leftArmRotZ,
    rightArmRotZ,
    finisherProgress: -1,
    beamScaleLen: 0,
    beamOpacity: 0,
    chargeOrbScale: 0,
  };
}

// -----------------------------------------------------------------------------
// 18. THE AETHER (Maxwell) — Five-Element Arcane Nova (6.8s celestial prism cataclysm)
// -----------------------------------------------------------------------------
function evaluateAetherFiveElementsFrame(s: UltimateCinematicSession): UltimateCinematicFrame {
  const t = THREE.MathUtils.clamp(s.elapsed, 0, s.duration);
  const o = s.origin;
  const fwd = new THREE.Vector3(-Math.sin(s.baseYaw), 0, -Math.cos(s.baseYaw)).normalize();
  const right = new THREE.Vector3(Math.cos(s.baseYaw), 0, -Math.sin(s.baseYaw)).normalize();

  let phase: 1 | 2 | 3 | 4 | 5 = 1;
  let phaseLabel = 'FIVE ELEMENTS ALIGNING';
  const camPos = new THREE.Vector3();
  const camLookAt = new THREE.Vector3();
  let camFov = 52;
  let heroPosOffsetY = 0;
  let heroPitch = 0;
  let leftArmRotX = -0.8;
  let rightArmRotX = -0.8;
  let leftArmRotZ = 0.6;
  let rightArmRotZ = -0.6;

  if (t < 2.65) {
    phase = 1;
    phaseLabel = 'ARCANE • FIRE • LIGHTNING • FROST • VOID';
    const p = t / 2.65;
    heroPosOffsetY = Math.sin(p * Math.PI * 0.5) * 1.55;
    const ang = s.baseYaw + Math.PI + p * Math.PI * 1.2;
    camPos.set(o.x + Math.sin(ang) * 5.8, o.y + 1.35 + p * 1.1, o.z + Math.cos(ang) * 5.8);
    camLookAt.set(o.x, o.y + 1.85 + heroPosOffsetY * 0.5, o.z);
    camFov = 56;
  } else if (t < 3.9) {
    phase = 3;
    phaseLabel = 'QUILL OF THE AETHER DESCENDS';
    const p = (t - 2.65) / 1.25;
    heroPosOffsetY = 1.55 + Math.sin(t * 4) * 0.08;
    rightArmRotX = -2.6;
    leftArmRotX = -1.6;
    leftArmRotZ = 0.35;
    rightArmRotZ = -0.35;
    camPos.copy(o).addScaledVector(fwd, 5.4).addScaledVector(right, THREE.MathUtils.lerp(2.4, -2.0, p));
    camPos.y = o.y + 2.1 + p * 2.2;
    camLookAt.set(o.x, o.y + 3.4, o.z);
    camFov = 60;
  } else if (t < 5.75) {
    phase = 4;
    phaseLabel = 'ARCANE NOVA: CATACLYSM!!';
    const p = (t - 3.9) / 1.85;
    heroPosOffsetY = 1.55;
    heroPitch = -0.22;
    leftArmRotX = -1.2;
    rightArmRotX = -1.2;
    leftArmRotZ = 1.15;
    rightArmRotZ = -1.15;
    const ang = s.baseYaw + Math.PI + 1.2 + p * 1.05;
    camPos.set(o.x + Math.sin(ang) * 12.6, o.y + 6.4 - p * 0.8, o.z + Math.cos(ang) * 12.6);
    camLookAt.set(o.x, o.y + 1.6, o.z);
    camFov = 64;
  } else {
    phase = 5;
    phaseLabel = 'ASTRAL VEIL SEALED';
    const p = (t - 5.75) / Math.max(0.01, s.duration - 5.75);
    const smooth = p * p * (3 - 2 * p);
    heroPosOffsetY = THREE.MathUtils.lerp(1.55, 0, smooth);
    heroPitch = THREE.MathUtils.lerp(-0.22, 0, smooth);
    leftArmRotX = THREE.MathUtils.lerp(-1.2, -0.08, smooth);
    rightArmRotX = THREE.MathUtils.lerp(-1.2, -0.08, smooth);
    leftArmRotZ = THREE.MathUtils.lerp(1.15, 0, smooth);
    rightArmRotZ = THREE.MathUtils.lerp(-1.15, 0, smooth);
    const endCam = o.clone().addScaledVector(fwd, -3.0).add(new THREE.Vector3(0, 2.25, 0));
    const wideCam = o.clone().addScaledVector(fwd, -9.8).addScaledVector(right, 3.8).add(new THREE.Vector3(0, 5.6, 0));
    camPos.copy(wideCam).lerp(endCam, smooth);
    camLookAt.set(o.x, o.y + 1.35, o.z);
    camFov = THREE.MathUtils.lerp(62, 54, smooth);
  }

  return {
    phase,
    phaseLabel,
    camPos,
    camLookAt,
    camFov,
    heroPosOffsetY,
    heroPitch,
    heroYawOffset: 0,
    leftLegRotX: heroPosOffsetY > 0.25 ? 0.14 : 0,
    rightLegRotX: heroPosOffsetY > 0.25 ? -0.14 : 0,
    leftArmRotX,
    rightArmRotX,
    leftArmRotZ,
    rightArmRotZ,
    finisherProgress: -1,
    beamScaleLen: 0,
    beamOpacity: 0,
    chargeOrbScale: 0,
  };
}

// -----------------------------------------------------------------------------
// 19. THE TRUTH — Omniscient Verdict (6.5s Astrolabe Obelisks -> Supernova)
// -----------------------------------------------------------------------------
function evaluateTruthOmniscientFrame(s: UltimateCinematicSession): UltimateCinematicFrame {
  const t = THREE.MathUtils.clamp(s.elapsed, 0, s.duration);
  const o = s.origin;
  const fwd = new THREE.Vector3(-Math.sin(s.baseYaw), 0, -Math.cos(s.baseYaw)).normalize();
  const right = new THREE.Vector3(Math.cos(s.baseYaw), 0, -Math.sin(s.baseYaw)).normalize();

  let phase: 1 | 2 | 3 | 4 | 5 = 1;
  let phaseLabel = 'OBELISK MIRRORS RISING';
  const camPos = new THREE.Vector3();
  const camLookAt = new THREE.Vector3();
  let camFov = 52;
  let heroPosOffsetY = 0;
  let heroPitch = 0;
  let leftArmRotX = -0.35;
  let rightArmRotX = -0.35;
  let leftArmRotZ = 0.7;
  let rightArmRotZ = -0.7;

  if (t < 1.85) {
    phase = 1;
    phaseLabel = 'ALL-SEEING ASTROLABE AWAKENS';
    const p = t / 1.85;
    heroPosOffsetY = Math.sin(p * Math.PI * 0.5) * 1.45;
    camPos.copy(o).addScaledVector(fwd, 5.2).addScaledVector(right, THREE.MathUtils.lerp(3.0, -2.6, p));
    camPos.y = o.y + 1.4 + p * 0.9;
    camLookAt.set(o.x, o.y + 1.8, o.z);
    camFov = 54;
  } else if (t < 3.7) {
    phase = 3;
    phaseLabel = 'JUDGMENT SEAL LOCKED';
    const p = (t - 1.85) / 1.85;
    heroPosOffsetY = 1.45;
    leftArmRotX = -1.55;
    rightArmRotX = -1.55;
    leftArmRotZ = 0.15;
    rightArmRotZ = -0.15;
    const ang = s.baseYaw + Math.PI + p * Math.PI * 0.95;
    camPos.set(o.x + Math.sin(ang) * 9.8, o.y + 4.8 + p * 1.6, o.z + Math.cos(ang) * 9.8);
    camLookAt.set(o.x, o.y + 2.1, o.z);
    camFov = 60;
  } else if (t < 5.45) {
    phase = 4;
    phaseLabel = 'OMNISCIENT VERDICT!!';
    const p = (t - 3.7) / 1.75;
    heroPosOffsetY = 1.45;
    heroPitch = -0.2;
    leftArmRotX = -1.2;
    rightArmRotX = -1.2;
    leftArmRotZ = 1.25;
    rightArmRotZ = -1.25;
    const dist = THREE.MathUtils.lerp(5.8, 12.8, Math.min(1, p * 1.4));
    camPos.copy(o).addScaledVector(fwd, dist).addScaledVector(right, Math.cos(p * Math.PI) * 3.4);
    camPos.y = o.y + 3.2 + p * 3.4;
    camLookAt.set(o.x, o.y + 1.8, o.z);
    camFov = 66;
  } else {
    phase = 5;
    phaseLabel = 'NO ILLUSION REMAINS';
    const p = (t - 5.45) / Math.max(0.01, s.duration - 5.45);
    const smooth = p * p * (3 - 2 * p);
    heroPosOffsetY = THREE.MathUtils.lerp(1.45, 0, smooth);
    heroPitch = THREE.MathUtils.lerp(-0.2, 0, smooth);
    leftArmRotX = THREE.MathUtils.lerp(-1.2, -0.08, smooth);
    rightArmRotX = THREE.MathUtils.lerp(-1.2, -0.08, smooth);
    leftArmRotZ = THREE.MathUtils.lerp(1.25, 0, smooth);
    rightArmRotZ = THREE.MathUtils.lerp(-1.25, 0, smooth);
    const endCam = o.clone().addScaledVector(fwd, -3.0).add(new THREE.Vector3(0, 2.25, 0));
    const wideCam = o.clone().addScaledVector(fwd, 9.6).addScaledVector(right, -3.0).add(new THREE.Vector3(0, 5.2, 0));
    camPos.copy(wideCam).lerp(endCam, smooth);
    camLookAt.set(o.x, o.y + 1.35, o.z);
    camFov = THREE.MathUtils.lerp(62, 54, smooth);
  }

  return {
    phase,
    phaseLabel,
    camPos,
    camLookAt,
    camFov,
    heroPosOffsetY,
    heroPitch,
    heroYawOffset: 0,
    leftLegRotX: heroPosOffsetY > 0.25 ? 0.14 : 0,
    rightLegRotX: heroPosOffsetY > 0.25 ? -0.14 : 0,
    leftArmRotX,
    rightArmRotX,
    leftArmRotZ,
    rightArmRotZ,
    finisherProgress: -1,
    beamScaleLen: 0,
    beamOpacity: 0,
    chargeOrbScale: 0,
  };
}

// -----------------------------------------------------------------------------
// 20. HEILIEA — Seraphic Starfall (6.4s Valkyrie wings -> Starlight spear rain)
// -----------------------------------------------------------------------------
function evaluateHeilieaSeraphicFrame(s: UltimateCinematicSession): UltimateCinematicFrame {
  const t = THREE.MathUtils.clamp(s.elapsed, 0, s.duration);
  const o = s.origin;
  const fwd = new THREE.Vector3(-Math.sin(s.baseYaw), 0, -Math.cos(s.baseYaw)).normalize();
  const right = new THREE.Vector3(Math.cos(s.baseYaw), 0, -Math.sin(s.baseYaw)).normalize();

  let phase: 1 | 2 | 3 | 4 | 5 = 1;
  let phaseLabel = 'VALKYRIE WINGS UNFURLING';
  const camPos = new THREE.Vector3();
  const camLookAt = new THREE.Vector3();
  let camFov = 50;
  let heroPosOffsetY = 0;
  let heroPitch = 0;
  let leftArmRotX = -0.35;
  let rightArmRotX = -0.35;
  let leftArmRotZ = 0.75;
  let rightArmRotZ = -0.75;

  if (t < 1.95) {
    phase = 1;
    phaseLabel = 'WINGS OF STARLIGHT ASCENDING';
    const p = t / 1.95;
    heroPosOffsetY = Math.sin(p * Math.PI * 0.5) * 2.8;
    heroPitch = -0.12 * p;
    const ang = s.baseYaw + Math.PI + THREE.MathUtils.lerp(-0.85, 0.85, p);
    camPos.set(o.x + Math.sin(ang) * 5.6, o.y + 1.4 + p * 1.4, o.z + Math.cos(ang) * 5.6);
    camLookAt.set(o.x, o.y + 1.8 + heroPosOffsetY * 0.65, o.z);
    camFov = 56;
  } else if (t < 3.55) {
    phase = 3;
    phaseLabel = 'SHOOTING STARLIGHT BARRAGE';
    const p = (t - 1.95) / 1.6;
    heroPosOffsetY = 2.8 + Math.sin(t * 3.5) * 0.14;
    heroPitch = -0.06;
    leftArmRotX = -1.85;
    rightArmRotX = -1.85;
    leftArmRotZ = 0.9;
    rightArmRotZ = -0.9;
    camPos.copy(o).addScaledVector(fwd, -5.8).addScaledVector(right, THREE.MathUtils.lerp(4.6, -4.4, p));
    camPos.y = o.y + 4.8 + p * 1.6;
    camLookAt.set(o.x, o.y + 1.8, o.z);
    camFov = 64;
  } else if (t < 5.3) {
    phase = 4;
    phaseLabel = 'SERAPHIC STARFALL!!';
    const p = (t - 3.55) / 1.75;
    heroPosOffsetY = THREE.MathUtils.lerp(2.8, 0.4, Math.min(1, p * 2.2));
    heroPitch = -0.16;
    leftArmRotX = -1.1;
    rightArmRotX = -1.1;
    leftArmRotZ = 1.25;
    rightArmRotZ = -1.25;
    const dist = THREE.MathUtils.lerp(6.4, 12.2, Math.min(1, p * 1.4));
    camPos.copy(o).addScaledVector(fwd, dist).addScaledVector(right, Math.sin(p * Math.PI) * 3.2);
    camPos.y = o.y + 3.0 + p * 3.0;
    camLookAt.set(o.x, o.y + 1.6, o.z);
    camFov = 66;
  } else {
    phase = 5;
    phaseLabel = 'SANCTUARY BLESSING RESTORED';
    const p = (t - 5.3) / Math.max(0.01, s.duration - 5.3);
    const smooth = p * p * (3 - 2 * p);
    heroPosOffsetY = THREE.MathUtils.lerp(0.4, 0, smooth);
    heroPitch = THREE.MathUtils.lerp(-0.16, 0, smooth);
    leftArmRotX = THREE.MathUtils.lerp(-1.1, -0.08, smooth);
    rightArmRotX = THREE.MathUtils.lerp(-1.1, -0.08, smooth);
    leftArmRotZ = THREE.MathUtils.lerp(1.25, 0, smooth);
    rightArmRotZ = THREE.MathUtils.lerp(-1.25, 0, smooth);
    const endCam = o.clone().addScaledVector(fwd, -3.0).add(new THREE.Vector3(0, 2.25, 0));
    const wideCam = o.clone().addScaledVector(fwd, 9.2).addScaledVector(right, 2.6).add(new THREE.Vector3(0, 4.8, 0));
    camPos.copy(wideCam).lerp(endCam, smooth);
    camLookAt.set(o.x, o.y + 1.35, o.z);
    camFov = THREE.MathUtils.lerp(62, 54, smooth);
  }

  return {
    phase,
    phaseLabel,
    camPos,
    camLookAt,
    camFov,
    heroPosOffsetY,
    heroPitch,
    heroYawOffset: 0,
    leftLegRotX: heroPosOffsetY > 0.25 ? 0.14 : 0,
    rightLegRotX: heroPosOffsetY > 0.25 ? -0.14 : 0,
    leftArmRotX,
    rightArmRotX,
    leftArmRotZ,
    rightArmRotZ,
    finisherProgress: -1,
    beamScaleLen: 0,
    beamOpacity: 0,
    chargeOrbScale: 0,
  };
}

// -----------------------------------------------------------------------------
// 21. THE BABY — Cosmic Tantrum Shockwave (6.0s rattle bounce -> sonic wave)
// -----------------------------------------------------------------------------
function evaluateTheBabyFrame(s: UltimateCinematicSession): UltimateCinematicFrame {
  const t = THREE.MathUtils.clamp(s.elapsed, 0, s.duration);
  const o = s.origin;
  const fwd = new THREE.Vector3(-Math.sin(s.baseYaw), 0, -Math.cos(s.baseYaw)).normalize();
  const right = new THREE.Vector3(Math.cos(s.baseYaw), 0, -Math.sin(s.baseYaw)).normalize();

  let phase: 1 | 2 | 3 | 4 | 5 = 1;
  let phaseLabel = 'SHAKING COSMIC RATTLE';
  const camPos = new THREE.Vector3();
  const camLookAt = new THREE.Vector3();
  let camFov = 52;
  let heroPosOffsetY = 0;
  let heroPitch = 0;
  let leftArmRotX = -1.2;
  let rightArmRotX = -1.2;

  if (t < 3.1) {
    phase = 1;
    phaseLabel = 'LOWER LIP TREMBLING...';
    const p = t / 3.1;
    heroPosOffsetY = Math.abs(Math.sin(t * 7.5)) * 0.65;
    leftArmRotX = -1.4 + Math.sin(t * 16) * 0.45;
    rightArmRotX = -1.4 - Math.sin(t * 16) * 0.45;
    const ang = s.baseYaw + Math.PI + p * Math.PI * 1.1;
    camPos.set(o.x + Math.sin(ang) * 4.4, o.y + 0.9 + p * 0.6, o.z + Math.cos(ang) * 4.4);
    camLookAt.set(o.x, o.y + 1.0, o.z);
    camFov = 50;
  } else if (t < 4.9) {
    phase = 4;
    phaseLabel = 'WAAAAAH!! COSMIC TANTRUM!!';
    const p = (t - 3.1) / 1.8;
    heroPosOffsetY = 0.35 + Math.abs(Math.sin(t * 18)) * 0.2;
    heroPitch = -0.3;
    leftArmRotX = -1.8;
    rightArmRotX = -1.8;
    const dist = THREE.MathUtils.lerp(4.6, 11.8, Math.min(1, p * 1.45));
    camPos.copy(o).addScaledVector(fwd, dist).addScaledVector(right, Math.sin(p * Math.PI) * 3.2);
    camPos.y = o.y + 2.0 + p * 3.0;
    camLookAt.set(o.x, o.y + 1.2, o.z);
    camFov = 66;
  } else {
    phase = 5;
    phaseLabel = 'NAP TIME CALM';
    const p = (t - 4.9) / Math.max(0.01, s.duration - 4.9);
    const smooth = p * p * (3 - 2 * p);
    heroPitch = THREE.MathUtils.lerp(-0.3, 0, smooth);
    leftArmRotX = THREE.MathUtils.lerp(-1.8, -0.08, smooth);
    rightArmRotX = THREE.MathUtils.lerp(-1.8, -0.08, smooth);
    const endCam = o.clone().addScaledVector(fwd, -3.0).add(new THREE.Vector3(0, 2.25, 0));
    const wideCam = o.clone().addScaledVector(fwd, 9.0).addScaledVector(right, 2.4).add(new THREE.Vector3(0, 4.4, 0));
    camPos.copy(wideCam).lerp(endCam, smooth);
    camLookAt.set(o.x, o.y + 1.25, o.z);
    camFov = THREE.MathUtils.lerp(62, 54, smooth);
  }

  return {
    phase,
    phaseLabel,
    camPos,
    camLookAt,
    camFov,
    heroPosOffsetY,
    heroPitch,
    heroYawOffset: 0,
    leftLegRotX: heroPosOffsetY > 0.25 ? 0.35 : 0,
    rightLegRotX: heroPosOffsetY > 0.25 ? -0.35 : 0,
    leftArmRotX,
    rightArmRotX,
    leftArmRotZ: 0.45,
    rightArmRotZ: -0.45,
    finisherProgress: -1,
    beamScaleLen: 0,
    beamOpacity: 0,
    chargeOrbScale: 0,
  };
}

// -----------------------------------------------------------------------------
// 22. DRE — Omega Mixtape Finale (6.2s studio subwoofers -> bass drop slam)
// -----------------------------------------------------------------------------
function evaluateDreMixtapeFrame(s: UltimateCinematicSession): UltimateCinematicFrame {
  const t = THREE.MathUtils.clamp(s.elapsed, 0, s.duration);
  const o = s.origin;
  const fwd = new THREE.Vector3(-Math.sin(s.baseYaw), 0, -Math.cos(s.baseYaw)).normalize();
  const right = new THREE.Vector3(Math.cos(s.baseYaw), 0, -Math.sin(s.baseYaw)).normalize();

  let phase: 1 | 2 | 3 | 4 | 5 = 1;
  let phaseLabel = 'SUBWOOFERS RISING';
  const camPos = new THREE.Vector3();
  const camLookAt = new THREE.Vector3();
  let camFov = 54;
  let heroPosOffsetY = 0;
  let heroPitch = 0;
  let leftArmRotX = -0.8;
  let rightArmRotX = -0.8;

  if (t < 3.25) {
    phase = 1;
    phaseLabel = 'EQUALIZER OVERDRIVE';
    const p = t / 3.25;
    heroPosOffsetY = Math.abs(Math.sin(t * 6.5)) * 0.25;
    leftArmRotX = -0.9 + Math.sin(t * 10) * 0.35;
    rightArmRotX = -0.9 - Math.sin(t * 10) * 0.35;
    const ang = s.baseYaw + Math.PI + THREE.MathUtils.lerp(-0.9, 1.0, p);
    camPos.set(o.x + Math.sin(ang) * 7.4, o.y + 1.8 + p * 1.1, o.z + Math.cos(ang) * 7.4);
    camLookAt.set(o.x, o.y + 1.8, o.z);
    camFov = 58;
  } else if (t < 5.1) {
    phase = 4;
    phaseLabel = 'OMEGA BASS DROP!!';
    const p = (t - 3.25) / 1.85;
    heroPitch = 0.26;
    leftArmRotX = -1.75;
    rightArmRotX = -1.75;
    const dist = THREE.MathUtils.lerp(6.8, 12.6, Math.min(1, p * 1.4));
    camPos.copy(o).addScaledVector(fwd, dist).addScaledVector(right, Math.cos(p * Math.PI) * 3.8);
    camPos.y = o.y + 2.8 + p * 3.4;
    camLookAt.set(o.x, o.y + 1.6, o.z);
    camFov = 66;
  } else {
    phase = 5;
    phaseLabel = 'TRACK COMPLETE';
    const p = (t - 5.1) / Math.max(0.01, s.duration - 5.1);
    const smooth = p * p * (3 - 2 * p);
    heroPitch = THREE.MathUtils.lerp(0.26, 0, smooth);
    leftArmRotX = THREE.MathUtils.lerp(-1.75, -0.08, smooth);
    rightArmRotX = THREE.MathUtils.lerp(-1.75, -0.08, smooth);
    const endCam = o.clone().addScaledVector(fwd, -3.0).add(new THREE.Vector3(0, 2.25, 0));
    const wideCam = o.clone().addScaledVector(fwd, 9.8).addScaledVector(right, -3.0).add(new THREE.Vector3(0, 5.0, 0));
    camPos.copy(wideCam).lerp(endCam, smooth);
    camLookAt.set(o.x, o.y + 1.35, o.z);
    camFov = THREE.MathUtils.lerp(62, 54, smooth);
  }

  return {
    phase,
    phaseLabel,
    camPos,
    camLookAt,
    camFov,
    heroPosOffsetY,
    heroPitch,
    heroYawOffset: 0,
    leftLegRotX: 0,
    rightLegRotX: 0,
    leftArmRotX,
    rightArmRotX,
    leftArmRotZ: 0.35,
    rightArmRotZ: -0.35,
    finisherProgress: -1,
    beamScaleLen: 0,
    beamOpacity: 0,
    chargeOrbScale: 0,
  };
}

// -----------------------------------------------------------------------------
// 23. SPECTRE — Neon Phantom Zero Trace (5.8s ghost clones -> EMP collapse)
// -----------------------------------------------------------------------------
function evaluateSpectreFrame(s: UltimateCinematicSession): UltimateCinematicFrame {
  const t = THREE.MathUtils.clamp(s.elapsed, 0, s.duration);
  const o = s.origin;
  const fwd = new THREE.Vector3(-Math.sin(s.baseYaw), 0, -Math.cos(s.baseYaw)).normalize();
  const right = new THREE.Vector3(Math.cos(s.baseYaw), 0, -Math.sin(s.baseYaw)).normalize();

  let phase: 1 | 2 | 3 | 4 | 5 = 1;
  let phaseLabel = 'CYBER CLOAK ENGAGED';
  const camPos = new THREE.Vector3();
  const camLookAt = new THREE.Vector3();
  let camFov = 54;
  let heroPitch = 0.2;
  let heroYawOffset = 0;
  let leftArmRotX = -0.8;
  let rightArmRotX = -0.8;

  if (t < 3.2) {
    phase = 2;
    phaseLabel = 'ZERO TRACE SLASH BLITZ';
    const cut = Math.floor((t / 3.2) * 3);
    heroYawOffset = cut === 1 ? 0.65 : -0.55;
    leftArmRotX = cut % 2 === 0 ? -1.45 : 0.6;
    rightArmRotX = cut % 2 === 0 ? 0.6 : -1.45;
    const sides = [3.6, -3.4, 1.2];
    camPos.copy(o).addScaledVector(fwd, cut === 2 ? -4.2 : 4.2).addScaledVector(right, sides[Math.min(2, cut)]);
    camPos.y = o.y + 1.6 + (cut === 1 ? 1.4 : 0.4);
    camLookAt.set(o.x, o.y + 1.25, o.z);
    camFov = cut === 1 ? 64 : 56;
  } else if (t < 4.7) {
    phase = 4;
    phaseLabel = 'EMP COLLAPSE!!';
    const p = (t - 3.2) / 1.5;
    heroPitch = 0.08;
    leftArmRotX = -1.4;
    rightArmRotX = -1.4;
    const dist = THREE.MathUtils.lerp(4.8, 11.4, Math.min(1, p * 1.4));
    camPos.copy(o).addScaledVector(fwd, -dist).addScaledVector(right, Math.sin(p * Math.PI) * 3.0);
    camPos.y = o.y + 2.4 + p * 3.0;
    camLookAt.set(o.x, o.y + 1.3, o.z);
    camFov = 64;
  } else {
    phase = 5;
    phaseLabel = 'NO TRACES REMAIN';
    const p = (t - 4.7) / Math.max(0.01, s.duration - 4.7);
    const smooth = p * p * (3 - 2 * p);
    heroPitch = THREE.MathUtils.lerp(0.08, 0, smooth);
    leftArmRotX = THREE.MathUtils.lerp(-1.4, -0.08, smooth);
    rightArmRotX = THREE.MathUtils.lerp(-1.4, -0.08, smooth);
    const endCam = o.clone().addScaledVector(fwd, -3.0).add(new THREE.Vector3(0, 2.25, 0));
    const wideCam = o.clone().addScaledVector(fwd, -8.8).addScaledVector(right, 2.2).add(new THREE.Vector3(0, 4.4, 0));
    camPos.copy(wideCam).lerp(endCam, smooth);
    camLookAt.set(o.x, o.y + 1.35, o.z);
    camFov = THREE.MathUtils.lerp(60, 54, smooth);
  }

  return {
    phase,
    phaseLabel,
    camPos,
    camLookAt,
    camFov,
    heroPosOffsetY: 0,
    heroPitch,
    heroYawOffset,
    leftLegRotX: 0,
    rightLegRotX: 0,
    leftArmRotX,
    rightArmRotX,
    leftArmRotZ: 0.25,
    rightArmRotZ: -0.25,
    finisherProgress: -1,
    beamScaleLen: 0,
    beamOpacity: 0,
    chargeOrbScale: 0,
  };
}

// -----------------------------------------------------------------------------
// 24. VANGUARD — Arctic Predator Whiteout (6.2s sonar sweep -> ice spikes)
// -----------------------------------------------------------------------------
function evaluateVanguardFrame(s: UltimateCinematicSession): UltimateCinematicFrame {
  const t = THREE.MathUtils.clamp(s.elapsed, 0, s.duration);
  const o = s.origin;
  const fwd = new THREE.Vector3(-Math.sin(s.baseYaw), 0, -Math.cos(s.baseYaw)).normalize();
  const right = new THREE.Vector3(Math.cos(s.baseYaw), 0, -Math.sin(s.baseYaw)).normalize();

  let phase: 1 | 2 | 3 | 4 | 5 = 1;
  let phaseLabel = 'SONAR RADAR SWEEPING';
  const camPos = new THREE.Vector3();
  const camLookAt = new THREE.Vector3();
  let camFov = 54;
  let heroPitch = 0;
  let leftArmRotX = -0.9;
  let rightArmRotX = -1.2;

  if (t < 3.15) {
    phase = 1;
    phaseLabel = 'GLACIAL LOCK ESTABLISHED';
    const p = t / 3.15;
    const ang = s.baseYaw + Math.PI + p * Math.PI * 1.15;
    camPos.set(o.x + Math.sin(ang) * 7.8, o.y + 3.2 + p * 1.8, o.z + Math.cos(ang) * 7.8);
    camLookAt.set(o.x, o.y + 1.2, o.z);
    camFov = 58;
  } else if (t < 5.1) {
    phase = 4;
    phaseLabel = 'ARCTIC WHITEOUT!!';
    const p = (t - 3.15) / 1.95;
    heroPitch = 0.14;
    leftArmRotX = -1.35;
    rightArmRotX = -1.35;
    const dist = THREE.MathUtils.lerp(6.4, 12.2, Math.min(1, p * 1.4));
    camPos.copy(o).addScaledVector(fwd, dist).addScaledVector(right, Math.sin(p * Math.PI) * 3.4);
    camPos.y = o.y + 3.2 + p * 3.2;
    camLookAt.set(o.x, o.y + 1.5, o.z);
    camFov = 64;
  } else {
    phase = 5;
    phaseLabel = 'PERMAFROST SETTLED';
    const p = (t - 5.1) / Math.max(0.01, s.duration - 5.1);
    const smooth = p * p * (3 - 2 * p);
    heroPitch = THREE.MathUtils.lerp(0.14, 0, smooth);
    leftArmRotX = THREE.MathUtils.lerp(-1.35, -0.08, smooth);
    rightArmRotX = THREE.MathUtils.lerp(-1.35, -0.08, smooth);
    const endCam = o.clone().addScaledVector(fwd, -3.0).add(new THREE.Vector3(0, 2.25, 0));
    const wideCam = o.clone().addScaledVector(fwd, 9.4).addScaledVector(right, 2.6).add(new THREE.Vector3(0, 4.8, 0));
    camPos.copy(wideCam).lerp(endCam, smooth);
    camLookAt.set(o.x, o.y + 1.35, o.z);
    camFov = THREE.MathUtils.lerp(62, 54, smooth);
  }

  return {
    phase,
    phaseLabel,
    camPos,
    camLookAt,
    camFov,
    heroPosOffsetY: 0,
    heroPitch,
    heroYawOffset: 0,
    leftLegRotX: 0,
    rightLegRotX: 0,
    leftArmRotX,
    rightArmRotX,
    leftArmRotZ: 0.2,
    rightArmRotZ: -0.2,
    finisherProgress: -1,
    beamScaleLen: 0,
    beamOpacity: 0,
    chargeOrbScale: 0,
  };
}

// -----------------------------------------------------------------------------
// 25. REAPER-T7 — Extermination Protocol (6.4s rail turrets -> orbital barrage)
// -----------------------------------------------------------------------------
function evaluateReaperFrame(s: UltimateCinematicSession): UltimateCinematicFrame {
  const t = THREE.MathUtils.clamp(s.elapsed, 0, s.duration);
  const o = s.origin;
  const fwd = new THREE.Vector3(-Math.sin(s.baseYaw), 0, -Math.cos(s.baseYaw)).normalize();
  const right = new THREE.Vector3(Math.cos(s.baseYaw), 0, -Math.sin(s.baseYaw)).normalize();

  let phase: 1 | 2 | 3 | 4 | 5 = 1;
  let phaseLabel = 'DEPLOYING RAIL TURRETS';
  const camPos = new THREE.Vector3();
  const camLookAt = new THREE.Vector3();
  let camFov = 50;
  let leftArmRotX = -1.1;
  let rightArmRotX = -1.1;

  if (t < 1.65) {
    phase = 1;
    phaseLabel = 'WEAPONS SYSTEMS ONLINE';
    const p = t / 1.65;
    camPos.copy(o).addScaledVector(fwd, 3.8).addScaledVector(right, THREE.MathUtils.lerp(2.6, -2.4, p));
    camPos.y = o.y + 1.2 + p * 0.6;
    camLookAt.set(o.x, o.y + 1.5, o.z);
    camFov = 50;
  } else if (t < 3.2) {
    phase = 3;
    phaseLabel = 'EXTERMINATION TARGET LOCKED';
    const p = (t - 1.65) / 1.55;
    camPos.copy(o).addScaledVector(fwd, -4.6).addScaledVector(right, 4.2);
    camPos.y = o.y + 3.2 + p * 2.4;
    camLookAt.copy(o).addScaledVector(fwd, 7.5).add(new THREE.Vector3(0, 1.5, 0));
    camFov = 60;
  } else if (t < 5.2) {
    phase = 4;
    phaseLabel = 'EXTERMINATION PROTOCOL!!';
    const p = (t - 3.2) / 2.0;
    leftArmRotX = -1.55;
    rightArmRotX = -1.55;
    camPos.copy(o).addScaledVector(fwd, -6.2).addScaledVector(right, THREE.MathUtils.lerp(5.2, -4.8, p));
    camPos.y = o.y + 5.4 + p * 1.6;
    camLookAt.copy(o).addScaledVector(fwd, 10.5).add(new THREE.Vector3(0, 1.6, 0));
    camFov = 66;
  } else {
    phase = 5;
    phaseLabel = 'SECTOR CLEARED';
    const p = (t - 5.2) / Math.max(0.01, s.duration - 5.2);
    const smooth = p * p * (3 - 2 * p);
    leftArmRotX = THREE.MathUtils.lerp(-1.55, -0.08, smooth);
    rightArmRotX = THREE.MathUtils.lerp(-1.55, -0.08, smooth);
    const endCam = o.clone().addScaledVector(fwd, -3.0).add(new THREE.Vector3(0, 2.25, 0));
    const highCam = o.clone().addScaledVector(fwd, -6.2).addScaledVector(right, -3.8).add(new THREE.Vector3(0, 5.8, 0));
    camPos.copy(highCam).lerp(endCam, smooth);
    camLookAt.copy(o).addScaledVector(fwd, THREE.MathUtils.lerp(9.5, 4.2, smooth)).add(new THREE.Vector3(0, 1.35, 0));
    camFov = THREE.MathUtils.lerp(62, 54, smooth);
  }

  return {
    phase,
    phaseLabel,
    camPos,
    camLookAt,
    camFov,
    heroPosOffsetY: 0,
    heroPitch: 0,
    heroYawOffset: 0,
    leftLegRotX: 0,
    rightLegRotX: 0,
    leftArmRotX,
    rightArmRotX,
    leftArmRotZ: 0.15,
    rightArmRotZ: -0.15,
    finisherProgress: -1,
    beamScaleLen: 0,
    beamOpacity: 0,
    chargeOrbScale: 0,
  };
}

// -----------------------------------------------------------------------------
// 26. KING (OPM) — The King Engine & Hellfire Wave-Motion Cannon (6.4s)
// -----------------------------------------------------------------------------
function evaluateKingHellfireFrame(s: UltimateCinematicSession): UltimateCinematicFrame {
  const t = THREE.MathUtils.clamp(s.elapsed, 0, s.duration);
  const o = s.origin;
  const fwd = new THREE.Vector3(-Math.sin(s.baseYaw), 0, -Math.cos(s.baseYaw)).normalize();
  const right = new THREE.Vector3(Math.cos(s.baseYaw), 0, -Math.sin(s.baseYaw)).normalize();
  const { center } = getTargetClusterWorld(s, fwd, right);

  let phase: 1 | 2 | 3 | 4 | 5 = 1;
  let phaseLabel = 'THE KING ENGINE ROARS';
  const camPos = new THREE.Vector3();
  const camLookAt = new THREE.Vector3();
  let camFov = 48;
  let heroPitch = 0;
  let leftArmRotX = -0.12;
  let rightArmRotX = -0.12;
  let leftArmRotZ = 0.08;
  let rightArmRotZ = -0.08;

  if (t < 1.45) {
    phase = 1;
    phaseLabel = 'THE KING ENGINE ROARS';
    const p = t / 1.45;
    camPos.copy(o).addScaledVector(fwd, 3.2).addScaledVector(right, THREE.MathUtils.lerp(2.2, -2.0, p));
    camPos.y = o.y + 1.15 + Math.sin(t * 9.5) * 0.06;
    camLookAt.set(o.x, o.y + 1.45, o.z);
    camFov = THREE.MathUtils.lerp(46, 42, p);
  } else if (t < 2.9) {
    phase = 3;
    phaseLabel = 'HELLFIRE WAVE-MOTION CHARGE';
    const p = (t - 1.45) / 1.45;
    leftArmRotX = THREE.MathUtils.lerp(-0.12, -1.52, Math.min(1, p * 2.2));
    rightArmRotX = THREE.MathUtils.lerp(-0.12, -1.52, Math.min(1, p * 2.2));
    leftArmRotZ = -0.16;
    rightArmRotZ = 0.16;
    heroPitch = -0.06 * p;
    camPos.copy(o).addScaledVector(fwd, -3.4).addScaledVector(right, THREE.MathUtils.lerp(-2.5, 2.6, p));
    camPos.y = o.y + 1.7 + p * 0.6;
    camLookAt.copy(o).lerp(center, 0.55).add(new THREE.Vector3(0, 1.35, 0));
    camFov = THREE.MathUtils.lerp(48, 58, p);
  } else if (t < 5.05) {
    phase = 4;
    phaseLabel = 'WAVE-MOTION CANNON — FIRE!!';
    const p = (t - 2.9) / 2.15;
    leftArmRotX = -1.55;
    rightArmRotX = -1.55;
    leftArmRotZ = -0.18;
    rightArmRotZ = 0.18;
    heroPitch = -0.1;
    camPos.copy(o).addScaledVector(fwd, -5.8).addScaledVector(right, THREE.MathUtils.lerp(4.4, -4.4, p));
    camPos.y = o.y + 3.4 + Math.sin(p * Math.PI) * 1.6;
    camLookAt.copy(center).add(new THREE.Vector3(0, 1.3, 0));
    camFov = 66;
  } else {
    phase = 5;
    phaseLabel = 'STRONGEST MAN ON EARTH';
    const p = (t - 5.05) / Math.max(0.01, s.duration - 5.05);
    const smooth = p * p * (3 - 2 * p);
    leftArmRotX = THREE.MathUtils.lerp(-1.55, -0.12, smooth);
    rightArmRotX = THREE.MathUtils.lerp(-1.55, -0.12, smooth);
    leftArmRotZ = 0;
    rightArmRotZ = 0;
    const wideCam = o.clone().addScaledVector(fwd, 3.8).addScaledVector(right, -2.4).add(new THREE.Vector3(0, 2.2, 0));
    const endCam = o.clone().addScaledVector(fwd, -3.0).add(new THREE.Vector3(0, 2.25, 0));
    camPos.copy(wideCam).lerp(endCam, smooth);
    camLookAt.copy(o).add(new THREE.Vector3(0, 1.35, 0));
    camFov = THREE.MathUtils.lerp(62, 54, smooth);
  }

  return {
    phase,
    phaseLabel,
    camPos,
    camLookAt,
    camFov,
    heroPosOffsetY: 0,
    heroPitch,
    heroYawOffset: 0,
    leftLegRotX: 0,
    rightLegRotX: 0,
    leftArmRotX,
    rightArmRotX,
    leftArmRotZ,
    rightArmRotZ,
    finisherProgress: -1,
    beamScaleLen: 0,
    beamOpacity: 0,
    chargeOrbScale: 0,
  };
}

// -----------------------------------------------------------------------------
// 27. ZENITSU AGATSUMA — Sixfold Blitz -> Seventh Form: Flaming Thunder God (6.0s)
// -----------------------------------------------------------------------------
// -----------------------------------------------------------------------------
// 27. ZENITSU AGATSUMA — 5-Phase Master Sequence (6.8s)
// Phase 1: The Setup (Tension & Silence, 0.0 - 1.5s)
// Phase 2: The Charge (Lightning & Ground Effects, 1.5 - 2.7s)
// Phase 3: The Trigger (The Flash Point, 2.7 - 3.0s)
// Phase 4: The Dash (Thunderclap & Flash Sixfold + Flaming Dragon, 3.0 - 4.8s)
// Phase 5: The Aftermath & Resheath (The Finish, 4.8 - 6.8s)
// -----------------------------------------------------------------------------
function evaluateZenitsuThunderFrame(s: UltimateCinematicSession): UltimateCinematicFrame {
  const t = THREE.MathUtils.clamp(s.elapsed, 0, s.duration);
  const o = s.origin;
  const fwd = new THREE.Vector3(-Math.sin(s.baseYaw), 0, -Math.cos(s.baseYaw)).normalize();
  const right = new THREE.Vector3(Math.cos(s.baseYaw), 0, -Math.sin(s.baseYaw)).normalize();
  const { center, pts } = getTargetClusterWorld(s, fwd, right);
  const count = Math.max(1, pts.length);

  const triggerAt = 2.70;
  const launchAt = 2.85;
  const blitzStart = 3.00;
  const dragonAt = 3.60;
  const aftermathAt = 4.80;
  const lockAt = 5.80;

  let phase: 1 | 2 | 3 | 4 | 5 = 1;
  let phaseLabel = 'THUNDER BREATHING — FIRST FORM';
  const camPos = new THREE.Vector3();
  const camLookAt = new THREE.Vector3();
  let camFov = 48;
  let heroPosOffsetX = 0;
  let heroPosOffsetY = 0;
  let heroPosOffsetZ = 0;
  let heroPitch = 0;
  let heroYawOffset = 0;
  let leftLegRotX = 0;
  let rightLegRotX = 0;
  let leftArmRotX = -0.15;
  let rightArmRotX = -0.15;
  let leftArmRotZ = 0;
  let rightArmRotZ = 0;

  if (t < 1.5) {
    // --- PHASE 1: THE OVERDRIVE SETUP (Physical Strain & Tension, 0.0 - 1.5s) ---
    // Tight low-angle shot pushing straight into Zenitsu's face and lower body.
    // Clenched jaw, veins popping, glowing golden glare. Levitating debris vibrates around feet.
    phase = 1;
    phaseLabel = 'THUNDER BREATHING: OVERDRIVE STRAIN';
    const p = t / 1.5;
    const drop = Math.min(1, p * 2.2);
    heroPosOffsetY = -0.38 * drop;
    heroPitch = 0.42 * drop;
    leftLegRotX = -0.88 * drop;  // coiled back leg
    rightLegRotX = 0.76 * drop;  // grounded front foot
    leftArmRotX = -0.92;         // left hand on scabbard
    leftArmRotZ = 0.28;
    rightArmRotX = -0.74;        // right hand resting lightly on hilt
    rightArmRotZ = -0.22;

    // Tight low-angle shot pushing straight into clenched face/eyes and coiled lower stance
    camPos
      .copy(o)
      .addScaledVector(fwd, THREE.MathUtils.lerp(2.45, 1.42, p))
      .addScaledVector(right, THREE.MathUtils.lerp(1.15, 0.36, p));
    camPos.y = o.y + THREE.MathUtils.lerp(0.24, 0.50, p);
    camLookAt
      .copy(o)
      .addScaledVector(fwd, 0.14)
      .addScaledVector(right, THREE.MathUtils.lerp(0.0, -0.14, p));
    camLookAt.y = o.y + THREE.MathUtils.lerp(0.92, 0.76, p);
    camFov = THREE.MathUtils.lerp(42, 31, p);
  } else if (t < triggerAt) {
    // --- PHASE 2: THE IGNITION (Overloaded Lightning, 1.5 - 2.7s) ---
    // Rapid, jittery zoom-in to capture the sheer instability of the charge!
    // Thick white-hot core lightning snaps outward, front foot chars & glows molten orange.
    phase = 2;
    phaseLabel = 'OVERLOADED LIGHTNING IGNITION';
    const p = (t - 1.5) / (triggerAt - 1.5);
    heroPosOffsetY = -0.40;
    heroPitch = 0.42;
    leftLegRotX = -0.90;
    rightLegRotX = 0.78;
    leftArmRotX = -0.96;
    leftArmRotZ = 0.30;
    rightArmRotX = THREE.MathUtils.lerp(-0.74, -0.82, p); // tightening on hilt
    rightArmRotZ = -0.20;

    // Rapid jittery zoom-in capturing sheer charge instability along player-local fwd/right
    const jitterX = Math.sin(t * 88) * (0.014 + p * 0.024);
    const jitterY = Math.cos(t * 94) * (0.012 + p * 0.020);
    const startCam = o.clone().addScaledVector(fwd, 1.42).addScaledVector(right, 0.36);
    startCam.y = o.y + 0.50;
    const macroCam = o.clone().addScaledVector(fwd, 0.74).addScaledVector(right, 0.14);
    macroCam.y = o.y + 0.68;
    camPos.copy(startCam).lerp(macroCam, Math.pow(p, 1.55));
    camPos.x += jitterX;
    camPos.y += jitterY;
    camLookAt
      .copy(o)
      .addScaledVector(right, THREE.MathUtils.lerp(-0.14, -0.24, p))
      .addScaledVector(fwd, 0.12);
    camLookAt.y = o.y + 0.74;
    // Extreme telephoto macro compression: 31 down to 16.5 FOV!
    camFov = THREE.MathUtils.lerp(31, 16.5, Math.pow(p, 1.45));
  } else if (t < blitzStart) {
    // --- PHASE 3: THE DETONATION (Launch & Impact Frame, 2.7 - 3.0s) ---
    phase = 3;
    if (t < launchAt) {
      // 2.7 - 2.85s: Thumb flicks sword guard up (click!)
      phaseLabel = 'IAI TRIGGER: THE FLASH POINT';
      heroPosOffsetY = -0.40;
      heroPitch = 0.42;
      leftLegRotX = -0.90;
      rightLegRotX = 0.78;
      leftArmRotX = -0.96;
      leftArmRotZ = 0.30;
      rightArmRotX = -0.84; // thumb flicked tsuba
      rightArmRotZ = -0.15;

      // Extreme macro hold locked cleanly on sword hilt & thumb spark
      camPos.copy(o).addScaledVector(fwd, 0.72).addScaledVector(right, 0.14);
      camPos.y = o.y + 0.68;
      camLookAt.copy(o).addScaledVector(right, -0.26).addScaledVector(fwd, 0.14);
      camLookAt.y = o.y + 0.74;
      camFov = 15.5;
    } else {
      // 2.85 - 3.0s: Inverted ink impact frame & Mach cone launch detonation!
      phaseLabel = 'GODSPEED DETONATION: MACH CONE!';
      const lp = (t - launchAt) / (blitzStart - launchAt);
      heroPosOffsetY = -0.18 + lp * 0.25;
      heroPitch = 0.48;
      leftLegRotX = 0.68; // back leg exploded into sprint!
      rightLegRotX = -0.38;
      leftArmRotX = 0.25;
      rightArmRotX = -1.65;

      // Dynamic wide low launch angle framing the Mach cone shockwave eruption & ink flash
      camPos.copy(o).addScaledVector(fwd, -2.6).addScaledVector(right, 4.1);
      camPos.y = o.y + 1.15;
      camLookAt.copy(o).addScaledVector(fwd, 4.8);
      camLookAt.y = o.y + 1.05;
      camFov = 78;
    }
  } else if (t < aftermathAt) {
    // --- PHASE 4: THE GODSPEED DASH (Tearing Through the Frame, 3.0 - 4.8s) ---
    // Body dissolves into raging streak of golden light; Colossal Lightning Dragon pursues right behind him!
    phase = 4;
    const segDur = (aftermathAt - blitzStart) / count;
    const localT = t - blitzStart;
    const idx = Math.min(count - 1, Math.floor(localT / segDur));
    const sp = (localT - idx * segDur) / segDur;
    const prevPos = idx === 0 ? o : pts[idx - 1];
    const target = pts[idx];
    const zip = Math.min(1, sp * 1.95);
    const curX = THREE.MathUtils.lerp(prevPos.x, target.x, zip);
    const curZ = THREE.MathUtils.lerp(prevPos.z, target.z, zip);
    heroPosOffsetX = curX - o.x;
    heroPosOffsetZ = curZ - o.z;
    heroPosOffsetY = Math.sin(zip * Math.PI) * 0.48;
    heroPitch = 0.35;
    heroYawOffset = Math.atan2(target.x - prevPos.x, target.z - prevPos.z) - (s.baseYaw + Math.PI);
    rightArmRotX = -1.75;
    leftArmRotX = 0.45;

    if (t < dragonAt) {
      phaseLabel = `GODSPEED DASH: OVERDRIVE BLITZ [${idx + 1}/${count}]`;
      const side = idx % 2 === 0 ? 1 : -1;
      camPos.copy(target).addScaledVector(right, side * 6.2).addScaledVector(fwd, -4.8);
      camPos.y = o.y + 1.85 + (1 - sp) * 0.65;
      camLookAt.set((prevPos.x + target.x) * 0.5, o.y + 1.1, (prevPos.z + target.z) * 0.5);
      camFov = 68 - Math.sin(sp * Math.PI) * 6;
    } else {
      phaseLabel = 'GODSPEED DASH: FLAMING THUNDER DRAGON PURSUIT';
      const dp = (t - dragonAt) / (aftermathAt - dragonAt);
      const ang = s.baseYaw + Math.PI * 0.78 + dp * 0.92;
      camPos.set(center.x + Math.sin(ang) * 13.2, o.y + 4.9 + dp * 2.1, center.z + Math.cos(ang) * 13.2);
      camLookAt.copy(center).add(new THREE.Vector3(0, 1.8, 0));
      camFov = 70;
    }
  } else {
    // --- PHASE 5: THE BRAKING & AFTERMATH (Pure Exhaustion, 4.8 - 6.8s) ---
    // Violent whip-pan tracking him skidding to a halt far past targets.
    // Boots carve molten glowing trenches; thick steam and yellow sparks hiss off legs and uniform.
    phase = 5;
    const endPos = center.clone().addScaledVector(fwd, 4.4);
    heroPosOffsetX = endPos.x - o.x;
    heroPosOffsetZ = endPos.z - o.z;
    heroPosOffsetY = 0.0;
    heroPitch = 0.0;
    heroYawOffset = Math.PI; // Back turned toward targets!
    leftLegRotX = 0.0;
    rightLegRotX = 0.0;
    leftArmRotX = -0.55;    // Holding scabbard up at hip

    if (t < lockAt) {
      // 4.8 - 5.8s: Mid-motion sliding blade smoothly into scabbard with steam hissing
      const sp = (t - aftermathAt) / (lockAt - aftermathAt);
      phaseLabel = 'GODSPEED AFTERMATH: PHYSICAL EXHAUSTION';
      rightArmRotX = THREE.MathUtils.lerp(-0.75, -0.45, sp);
      rightArmRotZ = -0.15;
    } else {
      // 5.8 - 6.8s: Hilt locks into tsuba ("shing... clack!"), delayed explosions obliterate targets!
      phaseLabel = 'THUNDER SILENCED: IAI LOCK';
      rightArmRotX = -0.35; // resting calmly on locked hilt
      rightArmRotZ = -0.10;
    }

    // Camera: Violent whip-pan tracking him skidding to a halt, then holding heroic low-angle shot
    const whipP = Math.min(1, (t - aftermathAt) / 0.34);
    const endCamPos = endPos.clone().addScaledVector(fwd, 3.15).addScaledVector(right, -1.75);
    endCamPos.y = o.y + 1.12;
    const prevCam = center.clone().addScaledVector(fwd, -10.5).add(new THREE.Vector3(0, 4.4, 0));
    camPos.copy(prevCam).lerp(endCamPos, whipP * whipP * (3 - 2 * whipP));
    camLookAt.copy(endPos).addScaledVector(fwd, -1.2);
    camLookAt.y = o.y + 1.18;
    camFov = THREE.MathUtils.lerp(68, 48, whipP);
  }

  return {
    phase,
    phaseLabel,
    camPos,
    camLookAt,
    camFov,
    heroPosOffsetX,
    heroPosOffsetY,
    heroPosOffsetZ,
    heroPitch,
    heroYawOffset,
    leftLegRotX,
    rightLegRotX,
    leftArmRotX,
    rightArmRotX,
    leftArmRotZ,
    rightArmRotZ,
    finisherProgress: -1,
    beamScaleLen: 0,
    beamOpacity: 0,
    chargeOrbScale: 0,
  };
}

// -----------------------------------------------------------------------------
// 28. TANJIRO KAMADO — Constant Flux Water -> Hinokami Kagura Sun Halo Dragon (6.6s)
// -----------------------------------------------------------------------------
function evaluateTanjiroSunDragonFrame(s: UltimateCinematicSession): UltimateCinematicFrame {
  const t = THREE.MathUtils.clamp(s.elapsed, 0, s.duration);
  const o = s.origin;
  const fwd = new THREE.Vector3(-Math.sin(s.baseYaw), 0, -Math.cos(s.baseYaw)).normalize();
  const right = new THREE.Vector3(Math.cos(s.baseYaw), 0, -Math.sin(s.baseYaw)).normalize();
  const { center, pts } = getTargetClusterWorld(s, fwd, right);
  const count = Math.max(1, pts.length);
  const igniteAt = 1.75;
  const danceAt = 3.15;
  const dawnAt = 5.2;

  let phase: 1 | 2 | 3 | 4 | 5 = 1;
  let phaseLabel = 'WATER BREATHING: CONSTANT FLUX';
  const camPos = new THREE.Vector3();
  const camLookAt = new THREE.Vector3();
  let camFov = 54;
  let heroPosOffsetX = 0;
  let heroPosOffsetY = 0;
  let heroPosOffsetZ = 0;
  let heroPitch = 0;
  let heroYawOffset = 0;
  let leftLegRotX = 0;
  let rightLegRotX = 0;
  let leftArmRotX = -0.5;
  let rightArmRotX = -1.25;
  let leftArmRotZ = 0.38;
  let rightArmRotZ = -0.38;

  if (t < igniteAt) {
    // Phase 1: Graceful circular orbital camera hugging the swirling Constant Flux water current
    phase = 1;
    phaseLabel = 'WATER TENTH FORM: CONSTANT FLUX';
    const p = t / igniteAt;
    heroYawOffset = p * Math.PI * 4.0;
    heroPitch = 0.16;
    leftLegRotX = -0.35;
    rightLegRotX = 0.35;
    leftArmRotX = -0.95;
    rightArmRotX = -1.48;
    const ang = s.baseYaw + Math.PI + p * Math.PI * 1.15;
    camPos.set(o.x + Math.sin(ang) * THREE.MathUtils.lerp(5.8, 4.4, p), o.y + 1.35 + p * 0.9, o.z + Math.cos(ang) * THREE.MathUtils.lerp(5.8, 4.4, p));
    camLookAt.set(o.x, o.y + 1.35, o.z);
    camFov = THREE.MathUtils.lerp(56, 48, p);
  } else if (t < danceAt) {
    // Phase 2: Mid-leap hero reveal through evaporating steam framed inside the 12-ray Sun Halo!
    phase = 2;
    phaseLabel = 'HINOKAMI KAGURA: SUN HALO IGNITION';
    const p = (t - igniteAt) / (danceAt - igniteAt);
    heroPosOffsetY = Math.sin(p * Math.PI * 0.55) * 2.1;
    heroPitch = -0.14;
    heroYawOffset = p * Math.PI * 2.0;
    leftLegRotX = 0.45;
    rightLegRotX = -0.25;
    leftArmRotX = -1.65;
    rightArmRotX = -1.82;
    leftArmRotZ = 0.55;
    rightArmRotZ = -0.55;
    camPos.copy(o).addScaledVector(fwd, THREE.MathUtils.lerp(-4.2, -6.2, p)).addScaledVector(right, THREE.MathUtils.lerp(3.2, -2.6, p));
    camPos.y = o.y + 0.95 + heroPosOffsetY * 0.45;
    camLookAt.copy(o).add(new THREE.Vector3(0, 1.55 + heroPosOffsetY * 0.6, 0));
    camFov = THREE.MathUtils.lerp(52, 60, p);
  } else if (t < dawnAt) {
    // Phase 3: Acrobatic spinning figure-eight leaps slicing alongside the soaring Sun Dragon
    phase = 4;
    const p = (t - danceAt) / (dawnAt - danceAt);
    const idx = Math.min(count - 1, Math.floor(p * count));
    const leap = Math.sin(p * Math.PI);
    phaseLabel = `SUN HALO DRAGON HEAD DANCE [${idx + 1}/${count}]`;
    const curPos = o.clone().lerp(center, Math.min(1, p * 1.25));
    heroPosOffsetX = curPos.x - o.x + Math.sin(p * Math.PI * 2.5) * 1.95;
    heroPosOffsetZ = curPos.z - o.z + Math.cos(p * Math.PI * 2.5) * 1.35;
    heroPosOffsetY = 0.75 + leap * 2.95;
    heroPitch = 0.28;
    heroYawOffset = p * Math.PI * 8.0;
    leftLegRotX = -0.45;
    rightLegRotX = 0.55;
    leftArmRotX = -1.45;
    rightArmRotX = -1.78;
    const ang = s.baseYaw + Math.PI + p * Math.PI * 1.35;
    camPos.set(center.x + Math.sin(ang) * 11.4, o.y + 4.8 + leap * 2.1, center.z + Math.cos(ang) * 11.4);
    camLookAt.copy(center).add(new THREE.Vector3(0, 1.85, 0));
    camFov = 68;
  } else {
    // Phase 4: Calm grounded sword-guard bathed in warm descending sunrise shafts
    phase = 5;
    phaseLabel = 'DAWN RESTORES LIFE (+35 HP)';
    const p = (t - dawnAt) / Math.max(0.01, s.duration - dawnAt);
    const smooth = p * p * (3 - 2 * p);
    heroPosOffsetX = THREE.MathUtils.lerp(center.x - o.x, 0, smooth);
    heroPosOffsetZ = THREE.MathUtils.lerp(center.z - o.z, 0, smooth);
    heroPosOffsetY = THREE.MathUtils.lerp(0.75, 0, smooth);
    heroPitch = THREE.MathUtils.lerp(0.24, 0, smooth);
    leftArmRotX = THREE.MathUtils.lerp(-1.45, -0.68, smooth);
    rightArmRotX = THREE.MathUtils.lerp(-1.78, -0.82, smooth);
    const wideCam = center.clone().addScaledVector(fwd, -10.4).addScaledVector(right, 4.2).add(new THREE.Vector3(0, 5.0, 0));
    const endCam = o.clone().addScaledVector(fwd, -3.4).addScaledVector(right, 0.8).add(new THREE.Vector3(0, 1.85, 0));
    camPos.copy(wideCam).lerp(endCam, smooth);
    camLookAt.copy(center).lerp(o.clone().add(new THREE.Vector3(0, 1.35, 0)), smooth);
    camFov = THREE.MathUtils.lerp(64, 52, smooth);
  }

  return {
    phase,
    phaseLabel,
    camPos,
    camLookAt,
    camFov,
    heroPosOffsetX,
    heroPosOffsetY,
    heroPosOffsetZ,
    heroPitch,
    heroYawOffset,
    leftLegRotX,
    rightLegRotX,
    leftArmRotX,
    rightArmRotX,
    leftArmRotZ,
    rightArmRotZ,
    finisherProgress: -1,
    beamScaleLen: 0,
    beamOpacity: 0,
    chargeOrbScale: 0,
  };
}

// -----------------------------------------------------------------------------
// 29. MUZAN KIBUTSUJI — Blood Moon Eclipse, Scythe Spine-Whips & Black Blood (6.8s)
// -----------------------------------------------------------------------------
function evaluateMuzanBlackBloodFrame(s: UltimateCinematicSession): UltimateCinematicFrame {
  const t = THREE.MathUtils.clamp(s.elapsed, 0, s.duration);
  const o = s.origin;
  const fwd = new THREE.Vector3(-Math.sin(s.baseYaw), 0, -Math.cos(s.baseYaw)).normalize();
  const right = new THREE.Vector3(Math.cos(s.baseYaw), 0, -Math.sin(s.baseYaw)).normalize();
  const { center, pts } = getTargetClusterWorld(s, fwd, right);
  const count = Math.max(1, pts.length);
  const whipsAt = 1.45;
  const shockAt = 3.55;
  const regenAt = 5.15;

  let phase: 1 | 2 | 3 | 4 | 5 = 1;
  let phaseLabel = 'BLOOD MOON ECLIPSE';
  const camPos = new THREE.Vector3();
  const camLookAt = new THREE.Vector3();
  let camFov = 46;
  let heroPosOffsetY = 0;
  let heroPitch = 0;
  let leftArmRotX = -0.05;
  let rightArmRotX = -0.05;
  let leftArmRotZ = 0.08;
  let rightArmRotZ = -0.08;

  if (t < whipsAt) {
    // Phase 1: Completely upright, motionless aristocratic dread silhouetted against the giant Blood Moon
    phase = 1;
    phaseLabel = 'ECLIPSE OF THE DEMON KING';
    const p = t / whipsAt;
    heroPitch = -0.06 * p; // chin slightly raised in cold disdain
    leftArmRotZ = THREE.MathUtils.lerp(0.08, 0.85, p);
    rightArmRotZ = THREE.MathUtils.lerp(-0.08, -0.85, p);
    // Low creeping push-in straight up Muzan's silhouette toward the Blood Moon
    camPos.copy(o).addScaledVector(fwd, THREE.MathUtils.lerp(5.0, 2.8, p)).addScaledVector(right, THREE.MathUtils.lerp(-1.4, 0.85, p));
    camPos.y = o.y + THREE.MathUtils.lerp(0.45, 0.92, p);
    camLookAt.set(o.x, o.y + 1.55, o.z);
    camFov = THREE.MathUtils.lerp(42, 34, p);
  } else if (t < shockAt) {
    // Phase 2: Eerily rigid levitation commanding 9 spine whips; jagged predator angle snaps across victims
    phase = 3;
    const segDur = (shockAt - whipsAt) / count;
    const localT = t - whipsAt;
    const idx = Math.min(count - 1, Math.floor(localT / segDur));
    const sp = (localT - idx * segDur) / segDur;
    const tgt = pts[idx];
    phaseLabel = `NINE-SCOURGE BIOKINESIS [${idx + 1}/${count}]`;
    heroPosOffsetY = 0.48 + Math.sin(t * 2.8) * 0.06;
    heroPitch = -0.08;
    leftArmRotX = -0.95;
    rightArmRotX = -0.95;
    leftArmRotZ = 1.38;
    rightArmRotZ = -1.38;

    const side = idx % 2 === 0 ? 1 : -1;
    camPos.copy(tgt).addScaledVector(right, side * 5.2).addScaledVector(fwd, -3.8);
    camPos.y = o.y + 1.2 + sp * 1.4;
    camLookAt.copy(tgt).lerp(o, 0.35).add(new THREE.Vector3(0, 1.3, 0));
    camFov = 58;
  } else if (t < regenAt) {
    // Phase 3: Violent crane pull-back unveiling the 16-spire gothic blood cathedral exploding outward
    phase = 4;
    phaseLabel = 'BLACK BLOOD SHOCKWAVE!!';
    const p = (t - shockAt) / (regenAt - shockAt);
    heroPosOffsetY = Math.max(0, 0.48 * (1 - p * 2.0));
    heroPitch = 0.1;
    leftArmRotX = -1.42;
    rightArmRotX = -1.42;
    leftArmRotZ = 1.48;
    rightArmRotZ = -1.48;
    const ang = s.baseYaw + Math.PI + p * Math.PI * 0.55;
    camPos.set(center.x + Math.sin(ang) * THREE.MathUtils.lerp(8.5, 14.5, p), o.y + THREE.MathUtils.lerp(2.6, 8.2, p), center.z + Math.cos(ang) * THREE.MathUtils.lerp(8.5, 14.5, p));
    camLookAt.copy(center).lerp(o, 0.38).add(new THREE.Vector3(0, 1.35, 0));
    camFov = THREE.MathUtils.lerp(62, 72, p);
  } else {
    // Phase 4: Spotless aristocratic stillness as cellular motes spiral inward to heal (+45 HP)
    phase = 5;
    phaseLabel = 'ABSOLUTE PERFECTION (+45 HP)';
    const p = (t - regenAt) / Math.max(0.01, s.duration - regenAt);
    const smooth = p * p * (3 - 2 * p);
    leftArmRotX = THREE.MathUtils.lerp(-1.42, -0.05, smooth);
    rightArmRotX = THREE.MathUtils.lerp(-1.42, -0.05, smooth);
    leftArmRotZ = THREE.MathUtils.lerp(1.48, 0.08, smooth);
    rightArmRotZ = THREE.MathUtils.lerp(-1.48, -0.08, smooth);
    const wideCam = center.clone().addScaledVector(fwd, -11.5).addScaledVector(right, -3.8).add(new THREE.Vector3(0, 5.4, 0));
    const endCam = o.clone().addScaledVector(fwd, 3.2).add(new THREE.Vector3(0, 1.15, 0));
    camPos.copy(wideCam).lerp(endCam, smooth);
    camLookAt.copy(center).lerp(o.clone().add(new THREE.Vector3(0, 1.5, 0)), smooth);
    camFov = THREE.MathUtils.lerp(66, 42, smooth);
  }

  return {
    phase,
    phaseLabel,
    camPos,
    camLookAt,
    camFov,
    heroPosOffsetY,
    heroPitch,
    heroYawOffset: 0,
    leftLegRotX: 0,
    rightLegRotX: 0,
    leftArmRotX,
    rightArmRotX,
    leftArmRotZ,
    rightArmRotZ,
    finisherProgress: -1,
    beamScaleLen: 0,
    beamOpacity: 0,
    chargeOrbScale: 0,
  };
}

// -----------------------------------------------------------------------------
// 30. RIMURU TEMPEST — Megiddo -> Ciel -> Beelzebuth -> Void God Azathoth (7.0s)
// -----------------------------------------------------------------------------
function evaluateRimuruAzathothFrame(s: UltimateCinematicSession): UltimateCinematicFrame {
  const t = THREE.MathUtils.clamp(s.elapsed, 0, s.duration);
  const o = s.origin;
  const fwd = new THREE.Vector3(-Math.sin(s.baseYaw), 0, -Math.cos(s.baseYaw)).normalize();
  const right = new THREE.Vector3(Math.cos(s.baseYaw), 0, -Math.sin(s.baseYaw)).normalize();
  const { center, pts } = getTargetClusterWorld(s, fwd, right);
  const count = Math.max(1, pts.length);
  const cielAt = 1.75;
  const vortexAt = 3.05;
  const collapseAt = 4.55;
  const restoreAt = 5.85;

  let phase: 1 | 2 | 3 | 4 | 5 = 1;
  let phaseLabel = "MEGIDDO: GOD'S WRATH";
  const camPos = new THREE.Vector3();
  const camLookAt = new THREE.Vector3();
  let camFov = 54;
  let heroPosOffsetY = 0;
  let heroPitch = 0;
  let leftArmRotX = -0.2;
  let rightArmRotX = -1.85;
  let leftArmRotZ = 0.25;
  let rightArmRotZ = -0.25;

  if (t < cielAt) {
    // Phase 1: Regal levitation commanding 24 floating Megiddo water-lens halos
    phase = 1;
    phaseLabel = "MEGIDDO: GOD'S WRATH";
    const p = t / cielAt;
    heroPosOffsetY = Math.sin(p * Math.PI * 0.5) * 1.15;
    heroPitch = -0.05;
    rightArmRotX = THREE.MathUtils.lerp(-1.2, -2.15, p);
    leftArmRotX = THREE.MathUtils.lerp(-0.1, -0.45, p);
    const ang = s.baseYaw + Math.PI + THREE.MathUtils.lerp(-0.8, 0.95, p);
    camPos.set(
      o.x + Math.sin(ang) * THREE.MathUtils.lerp(6.4, 5.2, p),
      o.y + THREE.MathUtils.lerp(1.4, 2.55, p),
      o.z + Math.cos(ang) * THREE.MathUtils.lerp(6.4, 5.2, p)
    );
    camLookAt.copy(o).lerp(center, 0.28).add(new THREE.Vector3(0, 1.85, 0));
    camFov = THREE.MathUtils.lerp(56, 48, p);
  } else if (t < vortexAt) {
    // Phase 2: Close luminous hero reveal as Ciel's 5 golden rings & True Dragon wings unfold!
    phase = 2;
    phaseLabel = 'ULTIMATE SKILL: CIEL AWAKENED';
    const p = (t - cielAt) / (vortexAt - cielAt);
    heroPosOffsetY = 1.15 + Math.sin(t * 2.6) * 0.08;
    heroPitch = -0.08;
    leftArmRotX = -1.15;
    rightArmRotX = -1.15;
    leftArmRotZ = THREE.MathUtils.lerp(0.25, 1.15, p);
    rightArmRotZ = THREE.MathUtils.lerp(-0.25, -1.15, p);
    camPos.copy(o).addScaledVector(fwd, THREE.MathUtils.lerp(3.6, 2.75, p)).addScaledVector(right, THREE.MathUtils.lerp(1.9, -1.35, p));
    camPos.y = o.y + 1.45 + heroPosOffsetY * 0.45;
    camLookAt.set(o.x, o.y + 1.48 + heroPosOffsetY * 0.65, o.z);
    camFov = THREE.MathUtils.lerp(46, 38, p);
  } else if (t < collapseAt) {
    // Phase 3: Dramatic over-the-shoulder vortex framing as Beelzebuth devours all targets inward!
    phase = 3;
    const p = (t - vortexAt) / (collapseAt - vortexAt);
    phaseLabel = `BEELZEBUTH: GLUTTONOUS DEVOUR [${count} LOCKED]`;
    heroPosOffsetY = 1.25 + p * 0.35;
    heroPitch = 0.08;
    leftArmRotX = -1.52;
    rightArmRotX = -1.52;
    leftArmRotZ = THREE.MathUtils.lerp(1.05, 0.22, p);
    rightArmRotZ = THREE.MathUtils.lerp(-1.05, -0.22, p);
    camPos.copy(o).addScaledVector(fwd, -4.6 - p * 1.4).addScaledVector(right, THREE.MathUtils.lerp(-2.4, 2.6, p));
    camPos.y = o.y + 2.55 + p * 0.75;
    camLookAt.copy(o).lerp(center, 0.62).add(new THREE.Vector3(0, 2.25, 0));
    camFov = THREE.MathUtils.lerp(56, 62, p);
  } else if (t < restoreAt) {
    // Phase 4: Wide cosmic crane pull-back unveiling Turn-Zero Void God Azathoth Supernova!
    phase = 4;
    phaseLabel = 'VOID GOD AZATHOTH: COLLAPSE!!';
    const p = (t - collapseAt) / (restoreAt - collapseAt);
    heroPosOffsetY = THREE.MathUtils.lerp(1.6, 0.35, Math.min(1, p * 1.25));
    heroPitch = -0.18 * (1 - p * 0.5);
    leftArmRotX = -1.6;
    rightArmRotX = -1.6;
    leftArmRotZ = 1.35;
    rightArmRotZ = -1.35;
    const ang = s.baseYaw + Math.PI + p * Math.PI * 0.58;
    camPos.set(
      center.x + Math.sin(ang) * THREE.MathUtils.lerp(8.8, 14.8, p),
      o.y + THREE.MathUtils.lerp(2.8, 8.6, p),
      center.z + Math.cos(ang) * THREE.MathUtils.lerp(8.8, 14.8, p)
    );
    camLookAt.copy(center).lerp(o, 0.38).add(new THREE.Vector3(0, 2.0, 0));
    camFov = THREE.MathUtils.lerp(62, 72, p);
  } else {
    // Phase 5: Serene grounded hero shot alongside the bouncing translucent Slime companion (+40 HP)
    phase = 5;
    phaseLabel = 'SOVEREIGN SLIME RESTORED (+40 HP)';
    const p = (t - restoreAt) / Math.max(0.01, s.duration - restoreAt);
    const smooth = p * p * (3 - 2 * p);
    heroPosOffsetY = THREE.MathUtils.lerp(0.35, 0, smooth);
    heroPitch = THREE.MathUtils.lerp(-0.08, 0, smooth);
    leftArmRotX = THREE.MathUtils.lerp(-1.6, -0.12, smooth);
    rightArmRotX = THREE.MathUtils.lerp(-1.6, -0.12, smooth);
    leftArmRotZ = THREE.MathUtils.lerp(1.35, 0.08, smooth);
    rightArmRotZ = THREE.MathUtils.lerp(-1.35, -0.08, smooth);
    const wideCam = center.clone().addScaledVector(fwd, -10.8).addScaledVector(right, 3.6).add(new THREE.Vector3(0, 5.2, 0));
    const endCam = o.clone().addScaledVector(fwd, 3.5).addScaledVector(right, 1.35).add(new THREE.Vector3(0, 1.15, 0));
    camPos.copy(wideCam).lerp(endCam, smooth);
    camLookAt.copy(center).lerp(o.clone().addScaledVector(right, 0.35).add(new THREE.Vector3(0, 1.05, 0)), smooth);
    camFov = THREE.MathUtils.lerp(64, 46, smooth);
  }

  return {
    phase,
    phaseLabel,
    camPos,
    camLookAt,
    camFov,
    heroPosOffsetY,
    heroPitch,
    heroYawOffset: 0,
    leftLegRotX: heroPosOffsetY > 0.25 ? 0.14 : 0,
    rightLegRotX: heroPosOffsetY > 0.25 ? -0.18 : 0,
    leftArmRotX,
    rightArmRotX,
    leftArmRotZ,
    rightArmRotZ,
    finisherProgress: -1,
    beamScaleLen: 0,
    beamOpacity: 0,
    chargeOrbScale: 0,
  };
}

function evaluateJinwooShadowMonarchFrame(s: UltimateCinematicSession): UltimateCinematicFrame {
  const t = s.elapsed;
  const o = s.origin;
  const fwd = new THREE.Vector3(-Math.sin(s.baseYaw), 0, -Math.cos(s.baseYaw)).normalize();
  const right = new THREE.Vector3().crossVectors(fwd, new THREE.Vector3(0, 1, 0)).normalize();
  const count = Math.max(1, s.targets.length);
  const center =
    s.targets.length > 0
      ? s.targets.reduce((acc, tg) => acc.add(tg.startPos), new THREE.Vector3()).divideScalar(s.targets.length)
      : o.clone().addScaledVector(fwd, 9.2);

  const ariseAt = 1.75;
  const blitzAt = 3.45;
  const domainAt = 5.25;
  const finishAt = 6.25;

  let phase: 1 | 2 | 3 | 4 | 5 = 1;
  let phaseLabel = '[SYSTEM] SHADOW EXTRACTION';
  let heroPosOffsetY = 0;
  let heroPitch = 0;
  let leftArmRotX = -0.15;
  let rightArmRotX = -0.15;
  let leftArmRotZ = 0.08;
  let rightArmRotZ = -0.08;
  const camPos = new THREE.Vector3();
  const camLookAt = new THREE.Vector3();
  let camFov = 54;

  if (t < ariseAt) {
    // Phase 1: Low-angle System alert push-in as Jin-Woo raises his hand over the darkness
    phase = 1;
    phaseLabel = '[SYSTEM] SHADOW EXTRACTION';
    const p = t / ariseAt;
    heroPitch = 0.04;
    rightArmRotX = THREE.MathUtils.lerp(-0.25, -1.68, Math.min(1, p * 1.4));
    leftArmRotX = -0.12;
    camPos.copy(o).addScaledVector(fwd, THREE.MathUtils.lerp(5.2, 3.6, p)).addScaledVector(right, THREE.MathUtils.lerp(-2.2, 1.4, p));
    camPos.y = o.y + THREE.MathUtils.lerp(1.2, 1.65, p);
    camLookAt.set(o.x, o.y + 1.5, o.z);
    camFov = THREE.MathUtils.lerp(54, 44, p);
  } else if (t < blitzAt) {
    // Phase 2: Wide epic sweep behind the Monarch unveiling 7 rising Shadow Soldiers!
    phase = 2;
    phaseLabel = 'ARISE: SHADOW LEGION AWAKENED [7/7]';
    const p = (t - ariseAt) / (blitzAt - ariseAt);
    heroPosOffsetY = Math.sin(p * Math.PI) * 0.25;
    heroPitch = -0.05;
    rightArmRotX = THREE.MathUtils.lerp(-1.68, -2.05, Math.min(1, p * 1.6));
    leftArmRotX = THREE.MathUtils.lerp(-0.12, -0.75, p);
    leftArmRotZ = 0.45 * p;
    rightArmRotZ = -0.35 * p;
    const ang = s.baseYaw + Math.PI + THREE.MathUtils.lerp(-0.85, 0.85, p);
    camPos.set(
      o.x + Math.sin(ang) * THREE.MathUtils.lerp(7.6, 10.6, p),
      o.y + THREE.MathUtils.lerp(1.6, 4.1, p),
      o.z + Math.cos(ang) * THREE.MathUtils.lerp(7.6, 10.6, p)
    );
    camLookAt.copy(o).add(new THREE.Vector3(0, 1.45, 0));
    camFov = THREE.MathUtils.lerp(50, 62, p);
  } else if (t < domainAt) {
    // Phase 3: Dynamic action tracking shot as Igris, Beru, Iron, Tusk & Knights blitz the targets
    phase = 3;
    const p = (t - blitzAt) / (domainAt - blitzAt);
    phaseLabel = `RULER'S AUTHORITY: LEGION BLITZ [${count} LOCKED]`;
    heroPosOffsetY = 0.35 + Math.sin(t * 3.0) * 0.08;
    heroPitch = 0.06;
    leftArmRotX = -1.35;
    rightArmRotX = -1.45;
    leftArmRotZ = THREE.MathUtils.lerp(0.65, 0.25, p);
    rightArmRotZ = THREE.MathUtils.lerp(-0.65, -0.25, p);
    camPos.copy(o).addScaledVector(fwd, -4.8).addScaledVector(right, THREE.MathUtils.lerp(-3.8, 3.8, p));
    camPos.y = o.y + 3.1 + p * 1.1;
    camLookAt.copy(o).lerp(center, 0.7).add(new THREE.Vector3(0, 1.5, 0));
    camFov = THREE.MathUtils.lerp(58, 66, p);
  } else if (t < finishAt) {
    // Phase 4: High crane pull-back over Monarch's Domain detonation dome
    phase = 4;
    phaseLabel = "MONARCH'S DOMAIN: OBLITERATION!!";
    const p = (t - domainAt) / (finishAt - domainAt);
    heroPosOffsetY = THREE.MathUtils.lerp(0.4, 0, p);
    heroPitch = -0.1;
    leftArmRotX = -1.55;
    rightArmRotX = -1.55;
    leftArmRotZ = 1.15;
    rightArmRotZ = -1.15;
    const ang = s.baseYaw + Math.PI + p * 1.4;
    camPos.set(
      center.x + Math.sin(ang) * THREE.MathUtils.lerp(9.6, 14.5, p),
      o.y + THREE.MathUtils.lerp(3.2, 8.2, p),
      center.z + Math.cos(ang) * THREE.MathUtils.lerp(9.6, 14.5, p)
    );
    camLookAt.copy(center).lerp(o, 0.35).add(new THREE.Vector3(0, 1.8, 0));
    camFov = THREE.MathUtils.lerp(64, 72, p);
  } else {
    // Phase 5: Sovereign V-Formation hero shot — shadows remain active for 15 seconds!
    phase = 5;
    phaseLabel = 'SHADOW LEGION ACTIVE (15s)';
    const p = (t - finishAt) / Math.max(0.01, s.duration - finishAt);
    const smooth = p * p * (3 - 2 * p);
    heroPosOffsetY = 0;
    heroPitch = 0;
    leftArmRotX = THREE.MathUtils.lerp(-1.55, -0.12, smooth);
    rightArmRotX = THREE.MathUtils.lerp(-1.55, -0.12, smooth);
    leftArmRotZ = THREE.MathUtils.lerp(1.15, 0.06, smooth);
    rightArmRotZ = THREE.MathUtils.lerp(-1.15, -0.06, smooth);
    const wideCam = o.clone().addScaledVector(fwd, 9.2).addScaledVector(right, 2.8).add(new THREE.Vector3(0, 3.6, 0));
    const heroCam = o.clone().addScaledVector(fwd, 6.4).addScaledVector(right, 1.2).add(new THREE.Vector3(0, 1.85, 0));
    camPos.copy(wideCam).lerp(heroCam, smooth);
    camLookAt.copy(o).add(new THREE.Vector3(0, 1.35, 0));
    camFov = THREE.MathUtils.lerp(60, 50, smooth);
  }

  return {
    phase,
    phaseLabel,
    camPos,
    camLookAt,
    camFov,
    heroPosOffsetY,
    heroPitch,
    heroYawOffset: 0,
    leftLegRotX: heroPosOffsetY > 0.2 ? 0.12 : 0,
    rightLegRotX: heroPosOffsetY > 0.2 ? -0.14 : 0,
    leftArmRotX,
    rightArmRotX,
    leftArmRotZ,
    rightArmRotZ,
    finisherProgress: -1,
    beamScaleLen: 0,
    beamOpacity: 0,
    chargeOrbScale: 0,
  };
}

function evaluateNarutoShadowCloneFrame(s: UltimateCinematicSession): UltimateCinematicFrame {
  const t = s.elapsed;
  const o = s.origin;
  const fwd = new THREE.Vector3(-Math.sin(s.baseYaw), 0, -Math.cos(s.baseYaw)).normalize();
  const right = new THREE.Vector3().crossVectors(fwd, new THREE.Vector3(0, 1, 0)).normalize();
  const center =
    s.targets.length > 0
      ? s.targets.reduce((acc, tg) => acc.add(tg.startPos), new THREE.Vector3()).divideScalar(s.targets.length)
      : o.clone().addScaledVector(fwd, 9.0);

  let phase: 1 | 2 | 3 | 4 | 5 = 1;
  let phaseLabel = 'SHADOW CLONE JUTSU!!';
  let leftArmRotX = -0.2;
  let rightArmRotX = -0.2;
  const camPos = new THREE.Vector3();
  const camLookAt = new THREE.Vector3();
  let camFov = 54;

  if (t < 2.0) {
    phase = 1;
    phaseLabel = 'KAGE BUNSHIN: 8 CLONES SUMMONED';
    const p = t / 2.0;
    leftArmRotX = -1.25;
    rightArmRotX = -1.25;
    const ang = s.baseYaw + Math.PI + THREE.MathUtils.lerp(-0.9, 0.9, p);
    camPos.set(o.x + Math.sin(ang) * THREE.MathUtils.lerp(4.2, 8.2, p), o.y + THREE.MathUtils.lerp(1.3, 3.2, p), o.z + Math.cos(ang) * THREE.MathUtils.lerp(4.2, 8.2, p));
    camLookAt.copy(o).add(new THREE.Vector3(0, 1.35, 0));
    camFov = THREE.MathUtils.lerp(48, 60, p);
  } else if (t < 3.8) {
    phase = 2;
    phaseLabel = 'SHADOW CLONE RASENGAN BARRAGE!';
    const p = (t - 2.0) / 1.8;
    leftArmRotX = -0.8;
    rightArmRotX = -1.55;
    camPos.copy(o).addScaledVector(fwd, -4.4).addScaledVector(right, THREE.MathUtils.lerp(-3.5, 3.5, p)).add(new THREE.Vector3(0, 2.8, 0));
    camLookAt.copy(o).lerp(center, 0.72).add(new THREE.Vector3(0, 1.35, 0));
    camFov = 62;
  } else if (t < 4.9) {
    phase = 3;
    phaseLabel = 'WIND STYLE: TWIN RASENSHURIKEN!';
    const p = (t - 3.8) / 1.1;
    leftArmRotX = -1.6;
    rightArmRotX = -1.6;
    camPos.copy(o).addScaledVector(fwd, -2.5 + p * 4.5).addScaledVector(right, 3.8 - p * 1.4).add(new THREE.Vector3(0, 2.4, 0));
    camLookAt.copy(o).lerp(center, p * 0.95).add(new THREE.Vector3(0, 1.75, 0));
    camFov = 64;
  } else if (t < 5.8) {
    phase = 4;
    phaseLabel = 'CYCLONE DETONATION!!';
    const p = (t - 4.9) / 0.9;
    const ang = s.baseYaw + Math.PI + p * 1.2;
    camPos.set(center.x + Math.sin(ang) * THREE.MathUtils.lerp(9.2, 13.8, p), o.y + THREE.MathUtils.lerp(3.0, 6.8, p), center.z + Math.cos(ang) * THREE.MathUtils.lerp(9.2, 13.8, p));
    camLookAt.copy(center).add(new THREE.Vector3(0, 1.6, 0));
    camFov = 70;
  } else {
    phase = 5;
    phaseLabel = 'DATTEBAYO!';
    const p = (t - 5.8) / Math.max(0.01, s.duration - 5.8);
    camPos.copy(o).addScaledVector(fwd, THREE.MathUtils.lerp(6.8, 4.4, p)).addScaledVector(right, 1.4).add(new THREE.Vector3(0, 1.8, 0));
    camLookAt.copy(o).add(new THREE.Vector3(0, 1.35, 0));
    camFov = THREE.MathUtils.lerp(56, 48, p);
  }

  return {
    phase,
    phaseLabel,
    camPos,
    camLookAt,
    camFov,
    heroPosOffsetY: 0,
    heroPitch: 0,
    heroYawOffset: 0,
    leftLegRotX: 0,
    rightLegRotX: 0,
    leftArmRotX,
    rightArmRotX,
    leftArmRotZ: 0.1,
    rightArmRotZ: -0.1,
    finisherProgress: -1,
    beamScaleLen: 0,
    beamOpacity: 0,
    chargeOrbScale: 0,
  };
}

function evaluateNarutoKuramaFrame(s: UltimateCinematicSession): UltimateCinematicFrame {
  const t = s.elapsed;
  const o = s.origin;
  const fwd = new THREE.Vector3(-Math.sin(s.baseYaw), 0, -Math.cos(s.baseYaw)).normalize();
  const right = new THREE.Vector3().crossVectors(fwd, new THREE.Vector3(0, 1, 0)).normalize();
  const center =
    s.targets.length > 0
      ? s.targets.reduce((acc, tg) => acc.add(tg.startPos), new THREE.Vector3()).divideScalar(s.targets.length)
      : o.clone().addScaledVector(fwd, 10.0);

  let phase: 1 | 2 | 3 | 4 | 5 = 1;
  let phaseLabel = 'KURAMA CHAKRA LINK';
  let heroPosOffsetY = 0;
  let leftArmRotX = -0.2;
  let rightArmRotX = -0.2;
  const camPos = new THREE.Vector3();
  const camLookAt = new THREE.Vector3();
  let camFov = 54;

  if (t < 2.6) {
    phase = 1;
    phaseLabel = 'NINE-TAILS KURAMA AWAKENED!';
    const p = t / 2.6;
    heroPosOffsetY = Math.sin(p * Math.PI * 0.5) * 0.9;
    leftArmRotX = -1.1;
    rightArmRotX = -1.1;
    const ang = s.baseYaw + Math.PI + THREE.MathUtils.lerp(-0.9, 0.9, p);
    camPos.set(o.x + Math.sin(ang) * THREE.MathUtils.lerp(6.4, 12.6, p), o.y + THREE.MathUtils.lerp(1.4, 4.8, p), o.z + Math.cos(ang) * THREE.MathUtils.lerp(6.4, 12.6, p));
    camLookAt.copy(o).add(new THREE.Vector3(0, 3.0, 0));
    camFov = THREE.MathUtils.lerp(52, 64, p);
  } else if (t < 4.35) {
    phase = 2;
    phaseLabel = 'CONDENSING TAILED BEAST BOMB';
    const p = (t - 2.6) / 1.75;
    heroPosOffsetY = 0.9;
    leftArmRotX = -1.45;
    rightArmRotX = -1.45;
    camPos.copy(o).addScaledVector(fwd, THREE.MathUtils.lerp(7.5, 4.8, p)).addScaledVector(right, THREE.MathUtils.lerp(4.2, -2.5, p)).add(new THREE.Vector3(0, 3.6, 0));
    camLookAt.copy(o).addScaledVector(fwd, 1.5).add(new THREE.Vector3(0, 3.2, 0));
    camFov = THREE.MathUtils.lerp(58, 48, p);
  } else if (t < 5.35) {
    phase = 3;
    phaseLabel = 'BIJUU DAMA: FIRE!!';
    const p = (t - 4.35) / 1.0;
    heroPosOffsetY = 0.9;
    leftArmRotX = -1.62;
    rightArmRotX = -1.62;
    camPos.copy(o).addScaledVector(fwd, -4.5 + p * 3.5).addScaledVector(right, 5.2).add(new THREE.Vector3(0, 4.2, 0));
    camLookAt.copy(o).lerp(center, p * 0.9).add(new THREE.Vector3(0, 2.4, 0));
    camFov = 66;
  } else if (t < 6.2) {
    phase = 4;
    phaseLabel = 'ULTRA-BIG BALL BIJUU DETONATION!!';
    const p = (t - 5.35) / 0.85;
    const ang = s.baseYaw + Math.PI + p * 1.3;
    camPos.set(center.x + Math.sin(ang) * THREE.MathUtils.lerp(11.2, 16.5, p), o.y + THREE.MathUtils.lerp(4.2, 9.2, p), center.z + Math.cos(ang) * THREE.MathUtils.lerp(11.2, 16.5, p));
    camLookAt.copy(center).add(new THREE.Vector3(0, 2.2, 0));
    camFov = 72;
  } else {
    phase = 5;
    phaseLabel = 'SEVENTH HOKAGE VICTORIOUS';
    const p = (t - 6.2) / Math.max(0.01, s.duration - 6.2);
    heroPosOffsetY = THREE.MathUtils.lerp(0.9, 0, p);
    camPos.copy(o).addScaledVector(fwd, THREE.MathUtils.lerp(10.2, 6.8, p)).addScaledVector(right, 1.8).add(new THREE.Vector3(0, 2.6, 0));
    camLookAt.copy(o).add(new THREE.Vector3(0, 2.0, 0));
    camFov = THREE.MathUtils.lerp(60, 50, p);
  }

  return {
    phase,
    phaseLabel,
    camPos,
    camLookAt,
    camFov,
    heroPosOffsetY,
    heroPitch: 0,
    heroYawOffset: 0,
    leftLegRotX: heroPosOffsetY > 0.2 ? 0.14 : 0,
    rightLegRotX: heroPosOffsetY > 0.2 ? -0.14 : 0,
    leftArmRotX,
    rightArmRotX,
    leftArmRotZ: 0.25,
    rightArmRotZ: -0.25,
    finisherProgress: -1,
    beamScaleLen: 0,
    beamOpacity: 0,
    chargeOrbScale: 0,
  };
}

function evaluateLuffyGearFrame(s: UltimateCinematicSession): UltimateCinematicFrame {
  const t = s.elapsed;
  const o = s.origin;
  const fwd = new THREE.Vector3(-Math.sin(s.baseYaw), 0, -Math.cos(s.baseYaw)).normalize();
  const right = new THREE.Vector3().crossVectors(fwd, new THREE.Vector3(0, 1, 0)).normalize();
  const center =
    s.targets.length > 0
      ? s.targets.reduce((acc, tg) => acc.add(tg.startPos), new THREE.Vector3()).divideScalar(s.targets.length)
      : o.clone().addScaledVector(fwd, 9.2);

  let phase: 1 | 2 | 3 | 4 | 5 = 1;
  let phaseLabel = 'GEAR 2ND: JET GATLING';
  let heroPosOffsetY = 0;
  let leftArmRotX = -0.3;
  let rightArmRotX = -0.3;
  const camPos = new THREE.Vector3();
  const camLookAt = new THREE.Vector3();
  let camFov = 54;

  if (t < 1.55) {
    phase = 1;
    phaseLabel = 'BASE → GEAR 2ND: STEAM OVERDRIVE';
    const p = t / 1.55;
    leftArmRotX = -1.4 + Math.sin(t * 28) * 0.45;
    rightArmRotX = -1.4 - Math.sin(t * 28) * 0.45;
    camPos.copy(o).addScaledVector(fwd, THREE.MathUtils.lerp(4.6, 3.8, p)).addScaledVector(right, THREE.MathUtils.lerp(-2.2, 2.2, p)).add(new THREE.Vector3(0, 1.6, 0));
    camLookAt.copy(o).add(new THREE.Vector3(0, 1.35, 0));
    camFov = THREE.MathUtils.lerp(56, 48, p);
  } else if (t < 3.35) {
    phase = 2;
    phaseLabel = 'GEAR 3RD → 4TH: SNAKEMAN HAKI';
    const p = (t - 1.55) / 1.8;
    heroPosOffsetY = 0.4 + Math.sin(t * 10) * 0.14;
    leftArmRotX = -1.25;
    rightArmRotX = -1.55;
    const ang = s.baseYaw + Math.PI + THREE.MathUtils.lerp(-0.9, 0.9, p);
    camPos.set(o.x + Math.sin(ang) * 6.8, o.y + 2.4 + p * 0.8, o.z + Math.cos(ang) * 6.8);
    camLookAt.copy(o).lerp(center, 0.35).add(new THREE.Vector3(0, 1.4, 0));
    camFov = 58;
  } else if (t < 5.25) {
    phase = 3;
    phaseLabel = 'GEAR 5TH: DRUMS OF LIBERATION!!';
    const p = (t - 3.35) / 1.9;
    heroPosOffsetY = THREE.MathUtils.lerp(0.4, 2.1, p) + Math.sin(t * 8) * 0.12;
    leftArmRotX = -2.25;
    rightArmRotX = -2.25;
    camPos.copy(o).addScaledVector(fwd, THREE.MathUtils.lerp(5.2, 8.6, p)).addScaledVector(right, 2.4).add(new THREE.Vector3(0, 1.4, 0));
    camLookAt.copy(o).add(new THREE.Vector3(0, 1.9 + heroPosOffsetY * 0.45, 0));
    camFov = THREE.MathUtils.lerp(54, 66, p);
  } else if (t < 7.0) {
    phase = 4;
    phaseLabel = 'GUM-GUM... BAJRANG GUN!!';
    const p = (t - 5.25) / 1.75;
    heroPosOffsetY = THREE.MathUtils.lerp(2.1, 0.6, Math.min(1, p * 1.4));
    leftArmRotX = -0.3;
    rightArmRotX = 0.65;
    const ang = s.baseYaw + Math.PI + p * 1.1;
    camPos.set(center.x + Math.sin(ang) * THREE.MathUtils.lerp(11.5, 16.5, p), o.y + THREE.MathUtils.lerp(6.5, 4.2, p), center.z + Math.cos(ang) * THREE.MathUtils.lerp(11.5, 16.5, p));
    camLookAt.copy(center).add(new THREE.Vector3(0, THREE.MathUtils.lerp(5.5, 1.8, p), 0));
    camFov = 72;
  } else {
    phase = 5;
    phaseLabel = 'SUN GOD NIKA — SHISHISHI!';
    const p = (t - 7.0) / Math.max(0.01, s.duration - 7.0);
    heroPosOffsetY = THREE.MathUtils.lerp(0.6, 0, p);
    leftArmRotX = -1.9;
    rightArmRotX = -1.9;
    camPos.copy(o).addScaledVector(fwd, THREE.MathUtils.lerp(8.2, 5.2, p)).addScaledVector(right, 1.2).add(new THREE.Vector3(0, 1.7, 0));
    camLookAt.copy(o).add(new THREE.Vector3(0, 1.6, 0));
    camFov = THREE.MathUtils.lerp(58, 48, p);
  }

  return {
    phase,
    phaseLabel,
    camPos,
    camLookAt,
    camFov,
    heroPosOffsetY,
    heroPitch: 0,
    heroYawOffset: 0,
    leftLegRotX: heroPosOffsetY > 0.3 ? 0.16 : 0,
    rightLegRotX: heroPosOffsetY > 0.3 ? -0.16 : 0,
    leftArmRotX,
    rightArmRotX,
    leftArmRotZ: phase === 3 || phase === 5 ? 0.55 : 0.1,
    rightArmRotZ: phase === 3 || phase === 5 ? -0.55 : -0.1,
    finisherProgress: -1,
    beamScaleLen: 0,
    beamOpacity: 0,
    chargeOrbScale: 0,
  };
}

function evaluateGarouCosmicFrame(s: UltimateCinematicSession): UltimateCinematicFrame {
  const t = s.elapsed;
  const o = s.origin;
  const fwd = new THREE.Vector3(-Math.sin(s.baseYaw), 0, -Math.cos(s.baseYaw)).normalize();
  const right = new THREE.Vector3().crossVectors(fwd, new THREE.Vector3(0, 1, 0)).normalize();
  let phase: 1 | 2 | 3 | 4 | 5 = 1;
  let phaseLabel = 'WATER STREAM ROCK FIST';
  let heroPosOffsetY = 0;
  let leftArmRotX = -0.3;
  let rightArmRotX = -0.3;
  const camPos = new THREE.Vector3();
  const camLookAt = new THREE.Vector3();
  let camFov = 54;

  if (t < 1.7) {
    phase = 1;
    phaseLabel = 'WATER STREAM ROCK SMASHING FIST';
    const p = t / 1.7;
    leftArmRotX = -1.2 + Math.sin(t * 14) * 0.45;
    rightArmRotX = -1.2 - Math.sin(t * 14) * 0.45;
    const ang = s.baseYaw + Math.PI + THREE.MathUtils.lerp(-0.9, 0.9, p);
    camPos.set(o.x + Math.sin(ang) * 5.4, o.y + 1.5 + p * 0.4, o.z + Math.cos(ang) * 5.4);
    camLookAt.copy(o).add(new THREE.Vector3(0, 1.35, 0));
    camFov = 52;
  } else if (t < 3.25) {
    phase = 2;
    phaseLabel = 'MODE: COSMIC FEAR';
    const p = (t - 1.7) / 1.55;
    heroPosOffsetY = p * 1.1;
    leftArmRotX = -1.45;
    rightArmRotX = -1.45;
    const ang = s.baseYaw + Math.PI + THREE.MathUtils.lerp(0.9, -0.8, p);
    camPos.set(o.x + Math.sin(ang) * THREE.MathUtils.lerp(6.4, 9.6, p), o.y + THREE.MathUtils.lerp(1.8, 3.6, p), o.z + Math.cos(ang) * THREE.MathUtils.lerp(6.4, 9.6, p));
    camLookAt.copy(o).add(new THREE.Vector3(0, 1.9 + heroPosOffsetY * 0.4, 0));
    camFov = THREE.MathUtils.lerp(54, 64, p);
  } else if (t < 4.6) {
    phase = 3;
    phaseLabel = 'NUCLEAR FISSION SINGULARITY';
    const p = (t - 3.25) / 1.35;
    heroPosOffsetY = 1.1;
    leftArmRotX = -1.65;
    rightArmRotX = -1.65;
    camPos.copy(o).addScaledVector(fwd, THREE.MathUtils.lerp(7.5, 4.9, p)).addScaledVector(right, 3.8).add(new THREE.Vector3(0, 3.2, 0));
    camLookAt.copy(o).addScaledVector(fwd, 2.2).add(new THREE.Vector3(0, 2.4, 0));
    camFov = THREE.MathUtils.lerp(58, 46, p);
  } else if (t < 6.0) {
    phase = 4;
    phaseLabel = 'GAMMA RAY BURST!!';
    const p = (t - 4.6) / 1.4;
    heroPosOffsetY = 1.1;
    leftArmRotX = -1.75;
    rightArmRotX = -1.75;
    const ang = s.baseYaw + Math.PI + p * 1.4;
    camPos.set(o.x + Math.sin(ang) * THREE.MathUtils.lerp(10.5, 16.5, p), o.y + THREE.MathUtils.lerp(3.8, 7.6, p), o.z + Math.cos(ang) * THREE.MathUtils.lerp(10.5, 16.5, p));
    camLookAt.copy(o).addScaledVector(fwd, 3.2).add(new THREE.Vector3(0, 2.4, 0));
    camFov = 72;
  } else {
    phase = 5;
    phaseLabel = 'ABSOLUTE EVIL VICTORIOUS';
    const p = (t - 6.0) / Math.max(0.01, s.duration - 6.0);
    heroPosOffsetY = THREE.MathUtils.lerp(1.1, 0, p);
    camPos.copy(o).addScaledVector(fwd, THREE.MathUtils.lerp(9.2, 5.8, p)).addScaledVector(right, 1.4).add(new THREE.Vector3(0, 2.1, 0));
    camLookAt.copy(o).add(new THREE.Vector3(0, 1.7, 0));
    camFov = THREE.MathUtils.lerp(58, 48, p);
  }

  return {
    phase,
    phaseLabel,
    camPos,
    camLookAt,
    camFov,
    heroPosOffsetY,
    heroPitch: 0,
    heroYawOffset: 0,
    leftLegRotX: heroPosOffsetY > 0.2 ? 0.14 : 0,
    rightLegRotX: heroPosOffsetY > 0.2 ? -0.14 : 0,
    leftArmRotX,
    rightArmRotX,
    leftArmRotZ: 0.3,
    rightArmRotZ: -0.3,
    finisherProgress: -1,
    beamScaleLen: 0,
    beamOpacity: 0,
    chargeOrbScale: 0,
  };
}

function evaluateSasukeIndraFrame(s: UltimateCinematicSession): UltimateCinematicFrame {
  const t = s.elapsed;
  const o = s.origin;
  const fwd = new THREE.Vector3(-Math.sin(s.baseYaw), 0, -Math.cos(s.baseYaw)).normalize();
  const right = new THREE.Vector3().crossVectors(fwd, new THREE.Vector3(0, 1, 0)).normalize();
  const center =
    s.targets.length > 0
      ? s.targets.reduce((acc, tg) => acc.add(tg.startPos), new THREE.Vector3()).divideScalar(s.targets.length)
      : o.clone().addScaledVector(fwd, 10.5);

  let phase: 1 | 2 | 3 | 4 | 5 = 1;
  let phaseLabel = 'RINNEGAN AWAKENED';
  let heroPosOffsetY = 0;
  let leftArmRotX = -0.35;
  let rightArmRotX = -0.35;
  const camPos = new THREE.Vector3();
  const camLookAt = new THREE.Vector3();
  let camFov = 54;

  if (t < 1.55) {
    phase = 1;
    phaseLabel = 'SIX PATHS RINNEGAN';
    const p = t / 1.55;
    camPos.copy(o).addScaledVector(fwd, THREE.MathUtils.lerp(4.6, 5.4, p)).addScaledVector(right, 1.8).add(new THREE.Vector3(0, THREE.MathUtils.lerp(1.4, 2.2, p), 0));
    camLookAt.copy(o).add(new THREE.Vector3(0, 2.0 + p * 2.5, 0));
    camFov = 54;
  } else if (t < 3.25) {
    phase = 2;
    phaseLabel = 'COMPLETE BODY SUSANOO';
    const p = (t - 1.55) / 1.7;
    heroPosOffsetY = p * 0.9;
    leftArmRotX = -1.1;
    rightArmRotX = -1.1;
    const ang = s.baseYaw + Math.PI + THREE.MathUtils.lerp(-0.85, 0.85, p);
    camPos.set(o.x + Math.sin(ang) * THREE.MathUtils.lerp(8.2, 13.8, p), o.y + THREE.MathUtils.lerp(2.2, 5.8, p), o.z + Math.cos(ang) * THREE.MathUtils.lerp(8.2, 13.8, p));
    camLookAt.copy(o).add(new THREE.Vector3(0, 4.6, 0));
    camFov = THREE.MathUtils.lerp(56, 66, p);
  } else if (t < 4.8) {
    phase = 3;
    phaseLabel = "FORGING INDRA'S ARROW";
    const p = (t - 3.25) / 1.55;
    heroPosOffsetY = 0.9;
    leftArmRotX = -1.55;
    rightArmRotX = 0.6;
    camPos.copy(o).addScaledVector(fwd, THREE.MathUtils.lerp(9.2, 6.2, p)).addScaledVector(right, -4.4).add(new THREE.Vector3(0, 5.4, 0));
    camLookAt.copy(o).addScaledVector(fwd, 2.2).add(new THREE.Vector3(0, 5.4, 0));
    camFov = THREE.MathUtils.lerp(60, 48, p);
  } else if (t < 6.1) {
    phase = 4;
    phaseLabel = "INDRA'S ARROW!!";
    const p = (t - 4.8) / 1.3;
    heroPosOffsetY = 0.9;
    leftArmRotX = -1.55;
    rightArmRotX = -1.55;
    const ang = s.baseYaw + Math.PI + p * 1.25;
    camPos.set(center.x + Math.sin(ang) * THREE.MathUtils.lerp(11.5, 16.5, p), o.y + THREE.MathUtils.lerp(4.6, 8.8, p), center.z + Math.cos(ang) * THREE.MathUtils.lerp(11.5, 16.5, p));
    camLookAt.copy(center).add(new THREE.Vector3(0, 2.4, 0));
    camFov = 72;
  } else {
    phase = 5;
    phaseLabel = 'SHADOW HOKAGE';
    const p = (t - 6.1) / Math.max(0.01, s.duration - 6.1);
    heroPosOffsetY = THREE.MathUtils.lerp(0.9, 0, p);
    camPos.copy(o).addScaledVector(fwd, THREE.MathUtils.lerp(9.2, 5.8, p)).addScaledVector(right, 1.5).add(new THREE.Vector3(0, 2.1, 0));
    camLookAt.copy(o).add(new THREE.Vector3(0, 1.7, 0));
    camFov = THREE.MathUtils.lerp(58, 48, p);
  }

  return {
    phase,
    phaseLabel,
    camPos,
    camLookAt,
    camFov,
    heroPosOffsetY,
    heroPitch: 0,
    heroYawOffset: 0,
    leftLegRotX: heroPosOffsetY > 0.2 ? 0.14 : 0,
    rightLegRotX: heroPosOffsetY > 0.2 ? -0.14 : 0,
    leftArmRotX,
    rightArmRotX,
    leftArmRotZ: 0.22,
    rightArmRotZ: -0.22,
    finisherProgress: -1,
    beamScaleLen: 0,
    beamOpacity: 0,
    chargeOrbScale: 0,
  };
}

function evaluateAnosEgilFrame(s: UltimateCinematicSession): UltimateCinematicFrame {
  const t = s.elapsed;
  const o = s.origin;
  const fwd = new THREE.Vector3(-Math.sin(s.baseYaw), 0, -Math.cos(s.baseYaw)).normalize();
  const right = new THREE.Vector3().crossVectors(fwd, new THREE.Vector3(0, 1, 0)).normalize();
  const center =
    s.targets.length > 0
      ? s.targets.reduce((acc, tg) => acc.add(tg.startPos), new THREE.Vector3()).divideScalar(s.targets.length)
      : o.clone().addScaledVector(fwd, 10.0);

  let phase: 1 | 2 | 3 | 4 | 5 = 1;
  let phaseLabel = 'DEMON KING MAGIC CIRCLES';
  let heroPosOffsetY = 0;
  let leftArmRotX = -0.2;
  let rightArmRotX = -0.2;
  const camPos = new THREE.Vector3();
  const camLookAt = new THREE.Vector3();
  let camFov = 54;

  if (t < 1.8) {
    phase = 1;
    phaseLabel = 'DEMON KING OF TYRANNY';
    const p = t / 1.8;
    const ang = s.baseYaw + Math.PI + THREE.MathUtils.lerp(-0.9, 0.85, p);
    camPos.set(o.x + Math.sin(ang) * THREE.MathUtils.lerp(5.2, 8.8, p), o.y + THREE.MathUtils.lerp(1.4, 3.2, p), o.z + Math.cos(ang) * THREE.MathUtils.lerp(5.2, 8.8, p));
    camLookAt.copy(o).add(new THREE.Vector3(0, 2.2, 0));
    camFov = 54;
  } else if (t < 3.4) {
    phase = 2;
    phaseLabel = 'CHAOTIC EYES & VENUZDONOA';
    const p = (t - 1.8) / 1.6;
    heroPosOffsetY = p * 0.6;
    rightArmRotX = -1.65 + p * 1.1;
    camPos.copy(o).addScaledVector(fwd, 6.2).addScaledVector(right, THREE.MathUtils.lerp(3.8, -2.8, p)).add(new THREE.Vector3(0, 2.8, 0));
    camLookAt.copy(o).add(new THREE.Vector3(0, 2.6, 0));
    camFov = 58;
  } else if (t < 4.9) {
    phase = 3;
    phaseLabel = 'EGIL GRONE ANGDROA';
    const p = (t - 3.4) / 1.5;
    heroPosOffsetY = 0.6;
    leftArmRotX = -2.1;
    rightArmRotX = -2.1;
    camPos.copy(o).addScaledVector(fwd, THREE.MathUtils.lerp(6.8, 9.8, p)).addScaledVector(right, 2.6).add(new THREE.Vector3(0, 2.8, 0));
    camLookAt.copy(o).add(new THREE.Vector3(0, 4.4, 0));
    camFov = THREE.MathUtils.lerp(56, 66, p);
  } else if (t < 6.25) {
    phase = 4;
    phaseLabel = 'WORLD DESTRUCTION!!';
    const p = (t - 4.9) / 1.35;
    heroPosOffsetY = 0.6;
    rightArmRotX = -1.45;
    const ang = s.baseYaw + Math.PI + p * 1.35;
    camPos.set(center.x + Math.sin(ang) * THREE.MathUtils.lerp(11.5, 16.8, p), o.y + THREE.MathUtils.lerp(4.4, 8.6, p), center.z + Math.cos(ang) * THREE.MathUtils.lerp(11.5, 16.8, p));
    camLookAt.copy(center).add(new THREE.Vector3(0, 2.4, 0));
    camFov = 72;
  } else {
    phase = 5;
    phaseLabel = 'FOUNDER ANOS VICTORIOUS';
    const p = (t - 6.25) / Math.max(0.01, s.duration - 6.25);
    heroPosOffsetY = THREE.MathUtils.lerp(0.6, 0, p);
    camPos.copy(o).addScaledVector(fwd, THREE.MathUtils.lerp(8.8, 5.4, p)).addScaledVector(right, 1.4).add(new THREE.Vector3(0, 2.0, 0));
    camLookAt.copy(o).add(new THREE.Vector3(0, 1.7, 0));
    camFov = THREE.MathUtils.lerp(56, 48, p);
  }

  return {
    phase,
    phaseLabel,
    camPos,
    camLookAt,
    camFov,
    heroPosOffsetY,
    heroPitch: 0,
    heroYawOffset: 0,
    leftLegRotX: heroPosOffsetY > 0.2 ? 0.12 : 0,
    rightLegRotX: heroPosOffsetY > 0.2 ? -0.12 : 0,
    leftArmRotX,
    rightArmRotX,
    leftArmRotZ: 0.25,
    rightArmRotZ: -0.25,
    finisherProgress: -1,
    beamScaleLen: 0,
    beamOpacity: 0,
    chargeOrbScale: 0,
  };
}

function evaluateItachiTsukuyomiFrame(s: UltimateCinematicSession): UltimateCinematicFrame {
  const t = s.elapsed;
  const o = s.origin;
  const fwd = new THREE.Vector3(-Math.sin(s.baseYaw), 0, -Math.cos(s.baseYaw)).normalize();
  const right = new THREE.Vector3().crossVectors(fwd, new THREE.Vector3(0, 1, 0)).normalize();
  const center =
    s.targets.length > 0
      ? s.targets.reduce((acc, tg) => acc.add(tg.startPos), new THREE.Vector3()).divideScalar(s.targets.length)
      : o.clone().addScaledVector(fwd, 9.5);

  let phase: 1 | 2 | 3 | 4 | 5 = 1;
  let phaseLabel = 'MANGEKYO SHARINGAN: TSUKUYOMI';
  let heroPosOffsetY = 0;
  let leftArmRotX = -0.25;
  let rightArmRotX = -0.25;
  const camPos = new THREE.Vector3();
  const camLookAt = new THREE.Vector3();
  let camFov = 54;

  if (t < 1.55) {
    phase = 1;
    phaseLabel = 'MANGEKYO SHARINGAN: CROW SWARM';
    const p = t / 1.55;
    rightArmRotX = -1.15;
    const ang = s.baseYaw + Math.PI + THREE.MathUtils.lerp(-0.95, 0.85, p);
    camPos.set(
      o.x + Math.sin(ang) * THREE.MathUtils.lerp(4.8, 8.2, p),
      o.y + THREE.MathUtils.lerp(1.4, 3.0, p),
      o.z + Math.cos(ang) * THREE.MathUtils.lerp(4.8, 8.2, p)
    );
    camLookAt.copy(o).add(new THREE.Vector3(0, 2.0, 0));
    camFov = 54;
  } else if (t < 3.2) {
    phase = 2;
    phaseLabel = 'CRIMSON SUSANOO: YATA MIRROR';
    const p = (t - 1.55) / 1.65;
    heroPosOffsetY = p * 0.75;
    leftArmRotX = -1.1;
    rightArmRotX = -0.6;
    camPos
      .copy(o)
      .addScaledVector(fwd, THREE.MathUtils.lerp(5.8, 8.6, p))
      .addScaledVector(right, THREE.MathUtils.lerp(3.8, -3.2, p))
      .add(new THREE.Vector3(0, 3.4, 0));
    camLookAt.copy(o).add(new THREE.Vector3(0, 3.6, 0));
    camFov = 58;
  } else if (t < 4.8) {
    phase = 3;
    phaseLabel = 'AMATERASU & SWORD OF TOTSUKA';
    const p = (t - 3.2) / 1.6;
    heroPosOffsetY = 0.75;
    leftArmRotX = -0.8;
    rightArmRotX = -2.05;
    camPos
      .copy(o)
      .addScaledVector(fwd, THREE.MathUtils.lerp(8.6, 6.2, p))
      .addScaledVector(right, -4.0)
      .add(new THREE.Vector3(0, 4.8, 0));
    camLookAt.copy(center).add(new THREE.Vector3(0, 2.6, 0));
    camFov = THREE.MathUtils.lerp(60, 50, p);
  } else if (t < 6.1) {
    phase = 4;
    phaseLabel = 'TOTSUKA BLADE SEAL!!';
    const p = (t - 4.8) / 1.3;
    heroPosOffsetY = 0.75;
    rightArmRotX = -1.25;
    const ang = s.baseYaw + Math.PI + p * 1.2;
    camPos.set(
      center.x + Math.sin(ang) * THREE.MathUtils.lerp(10.8, 16.0, p),
      o.y + THREE.MathUtils.lerp(4.2, 8.4, p),
      center.z + Math.cos(ang) * THREE.MathUtils.lerp(10.8, 16.0, p)
    );
    camLookAt.copy(center).add(new THREE.Vector3(0, 2.2, 0));
    camFov = 70;
  } else {
    phase = 5;
    phaseLabel = 'ETERNAL GENJUTSU';
    const p = (t - 6.1) / Math.max(0.01, s.duration - 6.1);
    heroPosOffsetY = THREE.MathUtils.lerp(0.75, 0, p);
    camPos
      .copy(o)
      .addScaledVector(fwd, THREE.MathUtils.lerp(8.4, 5.2, p))
      .addScaledVector(right, 1.4)
      .add(new THREE.Vector3(0, 2.0, 0));
    camLookAt.copy(o).add(new THREE.Vector3(0, 1.7, 0));
    camFov = THREE.MathUtils.lerp(56, 48, p);
  }

  return {
    phase,
    phaseLabel,
    camPos,
    camLookAt,
    camFov,
    heroPosOffsetY,
    heroPitch: 0,
    heroYawOffset: 0,
    leftLegRotX: heroPosOffsetY > 0.2 ? 0.12 : 0,
    rightLegRotX: heroPosOffsetY > 0.2 ? -0.12 : 0,
    leftArmRotX,
    rightArmRotX,
    leftArmRotZ: 0.22,
    rightArmRotZ: -0.22,
    finisherProgress: -1,
    beamScaleLen: 0,
    beamOpacity: 0,
    chargeOrbScale: 0,
  };
}

function evaluateDualUltClashFrame(s: UltimateCinematicSession): UltimateCinematicFrame {
  const t = THREE.MathUtils.clamp(s.elapsed, 0, s.duration);
  const o = s.origin;
  const fwd = new THREE.Vector3(-Math.sin(s.baseYaw), 0, -Math.cos(s.baseYaw)).normalize();
  const right = new THREE.Vector3().crossVectors(fwd, new THREE.Vector3(0, 1, 0)).normalize();

  let phase: 1 | 2 | 3 | 4 | 5 = 1;
  let phaseLabel = '0.3s HIGH-SPEED PUNCH CLASH!!';
  const camPos = new THREE.Vector3();
  const camLookAt = new THREE.Vector3();
  let camFov = 54;
  let heroPosOffsetY = 0;
  let heroPitch = -0.18;
  let heroYawOffset = 0;
  let leftLegRotX = -0.28;
  let rightLegRotX = 0.28;
  let leftArmRotX = -0.5;
  let rightArmRotX = -1.5;
  let leftArmRotZ = 0.18;
  let rightArmRotZ = -0.18;
  const goldNorm = ((s.clashGoldPct ?? 50) - 50) / 50; // -1..+1

  if (t < 1.8) {
    // Phase 1: 0.3s rapid punch exchange + dash weaving!
    phase = 1;
    phaseLabel = '0.3s HIGH-SPEED PUNCH CLASH!!';
    const beatF = (t % 0.3) / 0.3;
    const isRight = Math.floor(t / 0.3) % 2 === 0;
    const snap = Math.sin(beatF * Math.PI);
    leftArmRotX = isRight ? 0.52 : -2.25 * snap - 0.25;
    rightArmRotX = isRight ? -2.25 * snap - 0.25 : 0.52;
    leftArmRotZ = isRight ? 0.28 : -0.24 * snap;
    rightArmRotZ = isRight ? 0.24 * snap : -0.28;
    leftLegRotX = isRight ? -0.48 * snap : 0.44 * snap;
    rightLegRotX = isRight ? 0.44 * snap : -0.48 * snap;
    heroPitch = -0.26 * snap;
    heroYawOffset = (isRight ? 0.56 : -0.56) * snap;
    heroPosOffsetY = 0.08 + 0.18 * snap;

    const arenaDrift = Math.sin(t * 2.2) * 0.45;
    const orbitAng = s.baseYaw + Math.PI * 0.5 + Math.sin(t * 2.4) * 0.32;
    camPos
      .copy(o)
      .addScaledVector(fwd, 2.2 + arenaDrift)
      .add(new THREE.Vector3(Math.sin(orbitAng) * 4.5, 1.32 + Math.sin(t * 5) * 0.14, Math.cos(orbitAng) * 4.5));
    camLookAt.copy(o).addScaledVector(fwd, 2.2 + arenaDrift).add(new THREE.Vector3(0, 1.12, 0));
    camFov = 54 + snap * 6;
  } else if (t < 3.8) {
    // Phase 2: 0.5s high-speed aerial kicks & spinning counters!
    phase = 2;
    phaseLabel = '0.5s AERIAL KICK & POWER EXCHANGE!!';
    const kt = t - 1.8;
    const beatF = (kt % 0.5) / 0.5;
    const isRightKick = Math.floor(kt / 0.5) % 2 === 0;
    const snap = Math.sin(beatF * Math.PI);
    leftLegRotX = isRightKick ? 0.55 : -1.85 * snap;
    rightLegRotX = isRightKick ? -1.85 * snap : 0.55;
    leftArmRotX = -0.95 - snap * 0.45;
    rightArmRotX = -0.95 - snap * 0.45;
    leftArmRotZ = 0.45;
    rightArmRotZ = -0.45;
    heroPitch = -0.34 * snap;
    heroYawOffset = (isRightKick ? 0.88 : -0.88) * snap;
    heroPosOffsetY = 0.42 + 0.95 * snap;

    const sweepAng = s.baseYaw + Math.PI * 0.5 + kt * 0.58;
    camPos
      .copy(o)
      .addScaledVector(fwd, 2.3)
      .add(new THREE.Vector3(Math.sin(sweepAng) * 5.2, 1.65 + 0.45 * snap, Math.cos(sweepAng) * 5.2));
    camLookAt.copy(o).addScaledVector(fwd, 2.3).add(new THREE.Vector3(0, 1.38 + 0.35 * snap, 0));
    camFov = 58 + snap * 7;
  } else if (t < 5.85) {
    // Phase 3: Gold vs. Red Power Clash Tug-of-War — TAP HIT!
    phase = 3;
    phaseLabel = 'TAP [HIT]!! GOLD VS RED POWER CLASH';
    const bt = t - 3.8;
    const pulse = Math.sin(bt * 24) * 0.12;
    heroPosOffsetY = 0.25 + Math.abs(Math.sin(bt * 9)) * 0.12;
    heroPitch = -0.24;
    leftArmRotX = -1.58 + pulse;
    rightArmRotX = -1.58 - pulse;
    leftArmRotZ = 0.08;
    rightArmRotZ = -0.08;
    leftLegRotX = -0.48;
    rightLegRotX = 0.52;

    const midDist = 2.5 + goldNorm * 0.85;
    camPos
      .copy(o)
      .addScaledVector(fwd, midDist - 0.85)
      .addScaledVector(right, 5.5)
      .add(new THREE.Vector3(0, 1.62 + Math.sin(bt * 3.5) * 0.12, 0));
    camLookAt.copy(o).addScaledVector(fwd, midDist).add(new THREE.Vector3(0, 1.18, 0));
    camFov = 60 + Math.abs(goldNorm) * 4;
  } else {
    // Phase 4: Winner Final Breakthrough Blast!
    phase = 4;
    const playerWon = (s.clashGoldPct ?? 50) >= 50;
    phaseLabel = playerWon ? 'GOLD OVERDRIVE VICTORY BLAST!!' : 'RIVAL RED SURGE BREAKTHROUGH!!';
    const p = (t - 5.85) / Math.max(0.01, s.duration - 5.85);
    heroPosOffsetY = THREE.MathUtils.lerp(0.35, 0, Math.min(1, p * 1.4));
    leftArmRotX = playerWon ? -1.95 : 0.65;
    rightArmRotX = playerWon ? -1.95 : 0.65;
    leftLegRotX = playerWon ? -0.35 : 0.45;
    rightLegRotX = playerWon ? 0.35 : -0.45;
    camPos
      .copy(o)
      .addScaledVector(fwd, -1.6)
      .addScaledVector(right, 4.8)
      .add(new THREE.Vector3(0, 1.9 + p * 0.7, 0));
    camLookAt.copy(o).addScaledVector(fwd, 3.1).add(new THREE.Vector3(0, 1.25, 0));
    camFov = THREE.MathUtils.lerp(64, 54, p);
  }

  return {
    phase,
    phaseLabel,
    camPos,
    camLookAt,
    camFov,
    heroPosOffsetY,
    heroPitch,
    heroYawOffset,
    leftLegRotX,
    rightLegRotX,
    leftArmRotX,
    rightArmRotX,
    leftArmRotZ,
    rightArmRotZ,
    finisherProgress: -1,
    beamScaleLen: 0,
    beamOpacity: 0,
    chargeOrbScale: 0,
  };
}

export function evaluateUltimateCinematicFrame(session: UltimateCinematicSession): UltimateCinematicFrame {
  switch (session.style) {
    case 'kamehameha':
      return evaluateKamehamehaFrame(session);
    case 'saiyan_awakening':
      return evaluateSaiyanAwakeningFrame(session);
    case 'hollow_purple':
      return evaluateHollowPurpleFrame(session);
    case 'black_flash':
      return evaluateBlackFlashFrame(session);
    case 'omega_sovereign':
      return evaluateOmegaApocalypseFrame(session);
    case 'solar_flare':
      return evaluateSolarFlareFrame(session);
    case 'infinite_mass_punch':
      return evaluateInfiniteMassPunchFrame(session);
    case 'bifrost_god_blast':
      return evaluateBifrostGodBlastFrame(session);
    case 'proton_cannon':
      return evaluateProtonCannonFrame(session);
    case 'mirror_dimension':
      return evaluateMirrorDimensionFrame(session);
    case 'lantern_construct_assault':
      return evaluateLanternConstructFrame(session);
    case 'shazam_living_lightning':
      return evaluateShazamLightningFrame(session);
    case 'batwing_orbital_strike':
      return evaluateBatwingOrbitalFrame(session);
    case 'amazonian_shockwave':
      return evaluateAmazonianShockwaveFrame(session);
    case 'atlantean_tsunami':
      return evaluateAtlanteanTsunamiFrame(session);
    case 'maximum_spider_web':
      return evaluateMaximumSpiderFrame(session);
    case 'chaos_reality_erasure':
      return evaluateChaosRealityErasureFrame(session);
    case 'aether_five_elements':
      return evaluateAetherFiveElementsFrame(session);
    case 'truth_omniscient_verdict':
      return evaluateTruthOmniscientFrame(session);
    case 'heiliea_seraphic_starfall':
      return evaluateHeilieaSeraphicFrame(session);
    case 'the_baby_cosmic_tantrum':
      return evaluateTheBabyFrame(session);
    case 'dre_omega_mixtape':
      return evaluateDreMixtapeFrame(session);
    case 'spectre_neon_overdrive':
      return evaluateSpectreFrame(session);
    case 'vanguard_arctic_blizzard':
      return evaluateVanguardFrame(session);
    case 'reaper_orbital_extermination':
      return evaluateReaperFrame(session);
    case 'king_hellfire_cannon':
      return evaluateKingHellfireFrame(session);
    case 'zenitsu_flaming_thunder':
      return evaluateZenitsuThunderFrame(session);
    case 'tanjiro_sun_halo_dragon':
      return evaluateTanjiroSunDragonFrame(session);
    case 'muzan_black_blood':
      return evaluateMuzanBlackBloodFrame(session);
    case 'rimuru_void_azathoth':
      return evaluateRimuruAzathothFrame(session);
    case 'jinwoo_shadow_monarch':
      return evaluateJinwooShadowMonarchFrame(session);
    case 'naruto_shadow_clone':
      return evaluateNarutoShadowCloneFrame(session);
    case 'naruto_kurama_bijuu':
      return evaluateNarutoKuramaFrame(session);
    case 'luffy_gear_evolution':
      return evaluateLuffyGearFrame(session);
    case 'garou_cosmic_fear':
      return evaluateGarouCosmicFrame(session);
    case 'sasuke_indras_arrow':
      return evaluateSasukeIndraFrame(session);
    case 'anos_venuzdonoa_egil':
      return evaluateAnosEgilFrame(session);
    case 'itachi_tsukuyomi':
      return evaluateItachiTsukuyomiFrame(session);
    case 'dual_ult_clash':
      return evaluateDualUltClashFrame(session);
    case 'serious_punch':
    default:
      return evaluateSaitamaFrame(session);
  }
}
