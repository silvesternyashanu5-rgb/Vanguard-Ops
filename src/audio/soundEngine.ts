/**
 * Procedural Web Audio Sound Engine for Vanguard Ops
 * High-fidelity, zero-404 military tactical audio synthesized entirely in browser.
 */

import { resolveCharacterVoice, VocalSyllableCue, VoiceGenderHint } from './ultimateVoices';
import {
  getFallbackTextForLine,
  hasAiVoicePersona,
  listPrefetchKeysForHero,
  resolveHeroTwoStageKeys,
  resolveHeroUltimateKey,
} from './heroVoiceCatalog';
import { getCustomVoiceOverride, listCustomVoiceOverrides } from './customVoiceStore';

export type MusicTrackStyle = 'heroic_clash' | 'cyber_rush' | 'cosmic_overture';
export type MusicTrackPreference = 'auto' | MusicTrackStyle;

export interface MusicBeatSnapshot {
  bpm: number;
  isLiveAudio: boolean;
  step: number;
  bar: number;
  stepInBar: number;
  beatPhase: number;
  kickPulse: number;
  chordIndex: number;
  bass: number;
  mid: number;
  treble: number;
  bins: number[];
}

class SoundEngine {
  private ctx: AudioContext | null = null;
  private masterGain: GainNode | null = null;
  private sfxGain: GainNode | null = null;
  private musicGain: GainNode | null = null;
  private musicDucker: GainNode | null = null;
  private musicAnalyser: AnalyserNode | null = null;
  private musicFreqBins: Uint8Array<ArrayBuffer> | null = null;
  private isMuted: boolean = false;
  private isInitialized: boolean = false;

  private pendingMaster: number = 0.85;
  private pendingSfx: number = 0.9;
  private pendingMusic: number = 0.45;
  private ultimateVoicesEnabled: boolean = true;
  private lobbyShowcaseAudioEnabled: boolean =
    typeof window !== 'undefined' ? window.localStorage.getItem('vanguard_lobby_showcase_audio') !== 'false' : true;
  private ultimateVoiceLockUntil: number = 0;
  private heroVoiceBuffers: Map<string, AudioBuffer> = new Map();
  private heroVoiceInflight: Map<string, Promise<AudioBuffer | null>> = new Map();
  private heroVoiceCooldownUntil: Map<string, number> = new Map();
  private aiVoiceGlobalBlockedUntil: number = 0;
  private activeAiVoiceSource: AudioBufferSourceNode | null = null;
  private voiceActivePriority: number = 0;
  private lastTransformVoiceAt: number = 0;
  private lastKillQuipAt: number = 0;
  private transformToggle: number = 0;
  private killQuipToggle: number = 0;

  private cachedVoices: SpeechSynthesisVoice[] = [];
  private speechQueueTimer: number | null = null;
  private speechListenerAttached: boolean = false;

  private desiredMusicMode: 'none' | 'lobby' | 'match' = 'none';
  private currentMusicMode: 'none' | 'lobby' | 'match' = 'none';
  private currentMatchTrack: MusicTrackStyle = 'heroic_clash';
  private musicTrackPreference: MusicTrackPreference = 'auto';
  private lastMapTheme: string = 'city_z';
  private musicTimerId: number | null = null;
  private musicStep: number = 0;
  private nextNoteTime: number = 0;
  private musicEpochMs: number = 0;
  private noiseDrumBuffer: AudioBuffer | null = null;

  constructor() {
    this.loadSpeechVoices();
  }

  private loadSpeechVoices() {
    if (typeof window === 'undefined' || !('speechSynthesis' in window)) return;
    try {
      const update = () => {
        const list = window.speechSynthesis.getVoices();
        if (list && list.length > 0) {
          this.cachedVoices = list;
        }
      };
      update();
      if (!this.speechListenerAttached && typeof window.speechSynthesis.addEventListener === 'function') {
        window.speechSynthesis.addEventListener('voiceschanged', update);
        this.speechListenerAttached = true;
      }
    } catch {
      // Ignore if speechSynthesis is restricted
    }
  }

  public init() {
    if (this.isInitialized && this.ctx) {
      if (this.ctx.state === 'suspended') {
        void this.ctx.resume().then(() => {
          this.syncMusicPlaybackState();
        });
      } else {
        this.syncMusicPlaybackState();
      }
      return;
    }

    try {
      const AudioCtx =
        window.AudioContext ||
        (window as unknown as { webkitAudioContext: typeof AudioContext }).webkitAudioContext;
      this.ctx = new AudioCtx();

      this.masterGain = this.ctx.createGain();
      this.masterGain.gain.value = this.isMuted ? 0 : this.pendingMaster;
      this.masterGain.connect(this.ctx.destination);

      this.sfxGain = this.ctx.createGain();
      this.sfxGain.gain.value = this.pendingSfx;
      this.sfxGain.connect(this.masterGain);

      this.musicGain = this.ctx.createGain();
      this.musicGain.gain.value = this.pendingMusic;

      this.musicDucker = this.ctx.createGain();
      this.musicDucker.gain.value = 1.0;

      this.musicGain.connect(this.musicDucker);
      this.musicDucker.connect(this.masterGain);

      // Zero-latency music frequency analyser for beat-synced 3D lobby backdrop
      this.musicAnalyser = this.ctx.createAnalyser();
      this.musicAnalyser.fftSize = 128;
      this.musicAnalyser.smoothingTimeConstant = 0.72;
      this.musicFreqBins = new Uint8Array(new ArrayBuffer(this.musicAnalyser.frequencyBinCount));
      this.musicDucker.connect(this.musicAnalyser);

      // Pre-build a crisp noise buffer for procedural snare/hat/air transients
      const len = Math.floor(this.ctx.sampleRate * 0.4);
      this.noiseDrumBuffer = this.ctx.createBuffer(1, len, this.ctx.sampleRate);
      const ch = this.noiseDrumBuffer.getChannelData(0);
      for (let i = 0; i < len; i++) {
        ch[i] = Math.random() * 2 - 1;
      }

      this.isInitialized = true;
      this.loadSpeechVoices();
      if (this.ctx.state === 'suspended') {
        void this.ctx.resume().then(() => this.syncMusicPlaybackState());
      } else {
        this.syncMusicPlaybackState();
      }
    } catch (e) {
      console.warn('AudioContext not supported or blocked:', e);
    }
  }

  public setVolumes(master: number, sfx: number, music: number) {
    this.pendingMaster = Math.max(0, Math.min(1, master));
    this.pendingSfx = Math.max(0, Math.min(1, sfx));
    this.pendingMusic = Math.max(0, Math.min(1, music));
    if (!this.ctx) return;
    const now = this.ctx.currentTime;
    if (this.masterGain) {
      this.masterGain.gain.setTargetAtTime(this.isMuted ? 0 : this.pendingMaster, now, 0.03);
    }
    if (this.sfxGain) {
      this.sfxGain.gain.setTargetAtTime(this.pendingSfx, now, 0.03);
    }
    if (this.musicGain) {
      this.musicGain.gain.setTargetAtTime(this.pendingMusic, now, 0.03);
    }
  }

  public setUltimateVoicesEnabled(enabled: boolean) {
    this.ultimateVoicesEnabled = enabled;
    if (!enabled) {
      this.stopAllHeroVoices();
    }
  }

  public getLobbyShowcaseAudioEnabled(): boolean {
    return this.lobbyShowcaseAudioEnabled;
  }

  public setLobbyShowcaseAudioEnabled(enabled: boolean) {
    this.lobbyShowcaseAudioEnabled = enabled;
    if (typeof window !== 'undefined') {
      try {
        window.localStorage.setItem('vanguard_lobby_showcase_audio', String(enabled));
      } catch {
        // Ignore storage errors
      }
    }
    if (!enabled && this.currentMusicMode === 'lobby') {
      this.stopAllHeroVoices();
    }
  }

  public setMusicTrackPreference(pref: MusicTrackPreference, mapTheme?: string) {
    this.musicTrackPreference = pref;
    if (mapTheme) this.lastMapTheme = mapTheme;
    const resolved = this.resolveTrackStyle(this.lastMapTheme, pref);
    if (resolved !== this.currentMatchTrack) {
      this.currentMatchTrack = resolved;
    }
  }

  private resolveTrackStyle(mapTheme: string = 'city_z', pref: MusicTrackPreference = this.musicTrackPreference): MusicTrackStyle {
    if (pref !== 'auto') return pref;
    if (
      mapTheme === 'cyber_neon' ||
      mapTheme === 'dust_district' ||
      mapTheme === 'midnight_warehouse'
    ) {
      return 'cyber_rush';
    }
    if (mapTheme === 'the_moon' || mapTheme === 'planet_namek') {
      return 'cosmic_overture';
    }
    return 'heroic_clash';
  }

  // --- Attack & Gunshot SFX ---
  public playGunshot(type: string, isQuadDamage: boolean = false) {
    this.init();
    if (!this.ctx || !this.sfxGain) return;
    const now = this.ctx.currentTime;

    if (type === 'fist') {
      // Thunderous Heroic Punch / Kinetic Shockwave
      const osc = this.ctx.createOscillator();
      const gain = this.ctx.createGain();
      osc.type = 'sine';
      osc.frequency.setValueAtTime(isQuadDamage ? 140 : 110, now);
      osc.frequency.exponentialRampToValueAtTime(28, now + 0.22);

      gain.gain.setValueAtTime(isQuadDamage ? 0.9 : 0.7, now);
      gain.gain.exponentialRampToValueAtTime(0.001, now + 0.26);

      osc.connect(gain);
      gain.connect(this.sfxGain);
      osc.start(now);
      osc.stop(now + 0.28);

      // Concussive air whoosh
      const whoosh = this.ctx.createOscillator();
      const wGain = this.ctx.createGain();
      whoosh.type = 'sawtooth';
      whoosh.frequency.setValueAtTime(450, now);
      whoosh.frequency.exponentialRampToValueAtTime(60, now + 0.16);
      wGain.gain.setValueAtTime(0.4, now);
      wGain.gain.exponentialRampToValueAtTime(0.001, now + 0.18);
      whoosh.connect(wGain);
      wGain.connect(this.sfxGain);
      whoosh.start(now);
      whoosh.stop(now + 0.19);
      return;
    }

    if (type === 'ki_blast') {
      // Iconic Dragon Ball Ki Blast Chirp
      const osc = this.ctx.createOscillator();
      const gain = this.ctx.createGain();
      osc.type = 'triangle';
      osc.frequency.setValueAtTime(980, now);
      osc.frequency.exponentialRampToValueAtTime(240, now + 0.12);

      gain.gain.setValueAtTime(0.65, now);
      gain.gain.exponentialRampToValueAtTime(0.001, now + 0.15);

      osc.connect(gain);
      gain.connect(this.sfxGain);
      osc.start(now);
      osc.stop(now + 0.16);
      return;
    }

    if (type === 'beam') {
      // Kamehameha Continuous Beam Blast
      const osc = this.ctx.createOscillator();
      const gain = this.ctx.createGain();
      const filter = this.ctx.createBiquadFilter();

      osc.type = 'sawtooth';
      osc.frequency.setValueAtTime(160, now);
      osc.frequency.linearRampToValueAtTime(220, now + 0.3);

      filter.type = 'lowpass';
      filter.frequency.setValueAtTime(1400, now);

      gain.gain.setValueAtTime(0.85, now);
      gain.gain.exponentialRampToValueAtTime(0.001, now + 0.42);

      osc.connect(filter);
      filter.connect(gain);
      gain.connect(this.sfxGain);
      osc.start(now);
      osc.stop(now + 0.45);
      return;
    }

    if (type === 'energy_ball') {
      // Spirit Bomb Celestial Detonation
      const osc = this.ctx.createOscillator();
      const gain = this.ctx.createGain();
      osc.type = 'sine';
      osc.frequency.setValueAtTime(80, now);
      osc.frequency.exponentialRampToValueAtTime(20, now + 0.6);

      gain.gain.setValueAtTime(0.95, now);
      gain.gain.exponentialRampToValueAtTime(0.001, now + 0.75);

      osc.connect(gain);
      gain.connect(this.sfxGain);
      osc.start(now);
      osc.stop(now + 0.8);
      return;
    }

    if (type === 'kryptonian_strike') {
      // Heavy Kryptonian impact shockwave
      const sub = this.ctx.createOscillator();
      const sGain = this.ctx.createGain();
      sub.type = 'sine';
      sub.frequency.setValueAtTime(125, now);
      sub.frequency.exponentialRampToValueAtTime(22, now + 0.34);
      sGain.gain.setValueAtTime(0.95, now);
      sGain.gain.exponentialRampToValueAtTime(0.001, now + 0.36);
      sub.connect(sGain);
      sGain.connect(this.sfxGain);
      sub.start(now);
      sub.stop(now + 0.38);

      const crack = this.ctx.createOscillator();
      const cGain = this.ctx.createGain();
      crack.type = 'sawtooth';
      crack.frequency.setValueAtTime(720, now);
      crack.frequency.exponentialRampToValueAtTime(55, now + 0.18);
      cGain.gain.setValueAtTime(0.45, now);
      cGain.gain.exponentialRampToValueAtTime(0.001, now + 0.2);
      crack.connect(cGain);
      cGain.connect(this.sfxGain);
      crack.start(now);
      crack.stop(now + 0.21);
      return;
    }

    if (type === 'heat_vision') {
      // Focused crimson optical laser pulse
      const osc = this.ctx.createOscillator();
      const gain = this.ctx.createGain();
      osc.type = 'sawtooth';
      osc.frequency.setValueAtTime(340, now);
      osc.frequency.exponentialRampToValueAtTime(185, now + 0.14);
      gain.gain.setValueAtTime(0.42, now);
      gain.gain.exponentialRampToValueAtTime(0.001, now + 0.15);
      osc.connect(gain);
      gain.connect(this.sfxGain);
      osc.start(now);
      osc.stop(now + 0.16);
      return;
    }

    if (type === 'super_breath') {
      this.playSuperBreath();
      return;
    }

    if (type === 'arcane_bolt') {
      const osc = this.ctx.createOscillator();
      const gain = this.ctx.createGain();
      osc.type = 'triangle';
      osc.frequency.setValueAtTime(1180, now);
      osc.frequency.exponentialRampToValueAtTime(340, now + 0.14);
      gain.gain.setValueAtTime(0.45, now);
      gain.gain.exponentialRampToValueAtTime(0.001, now + 0.15);
      osc.connect(gain);
      gain.connect(this.sfxGain);
      osc.start(now);
      osc.stop(now + 0.16);
      return;
    }

    if (type === 'rune_beam') {
      const osc = this.ctx.createOscillator();
      const chime = this.ctx.createOscillator();
      const gain = this.ctx.createGain();
      osc.type = 'sawtooth';
      osc.frequency.setValueAtTime(240, now);
      osc.frequency.linearRampToValueAtTime(420, now + 0.25);
      chime.type = 'sine';
      chime.frequency.setValueAtTime(1046, now);
      chime.frequency.exponentialRampToValueAtTime(523, now + 0.35);
      gain.gain.setValueAtTime(0.55, now);
      gain.gain.exponentialRampToValueAtTime(0.001, now + 0.38);
      osc.connect(gain);
      chime.connect(gain);
      gain.connect(this.sfxGain);
      osc.start(now);
      chime.start(now);
      osc.stop(now + 0.4);
      chime.stop(now + 0.4);
      return;
    }

    if (type === 'chronos_orb') {
      this.playChronoStasis();
      return;
    }

    if (type === 'void_nova') {
      const osc = this.ctx.createOscillator();
      const gain = this.ctx.createGain();
      osc.type = 'sine';
      osc.frequency.setValueAtTime(150, now);
      osc.frequency.exponentialRampToValueAtTime(32, now + 0.35);
      gain.gain.setValueAtTime(0.75, now);
      gain.gain.exponentialRampToValueAtTime(0.001, now + 0.38);
      osc.connect(gain);
      gain.connect(this.sfxGain);
      osc.start(now);
      osc.stop(now + 0.4);
      return;
    }

    if (type === 'king_engine' || type === 'king_wave') {
      this.playKingEngine(type === 'king_wave');
      return;
    }

    if (type === 'speed_lightning' || type === 'lightning_arc') {
      const osc = this.ctx.createOscillator();
      const gain = this.ctx.createGain();
      osc.type = 'square';
      osc.frequency.setValueAtTime(1480, now);
      osc.frequency.exponentialRampToValueAtTime(360, now + 0.11);
      gain.gain.setValueAtTime(0.28, now);
      gain.gain.exponentialRampToValueAtTime(0.001, now + 0.12);
      osc.connect(gain);
      gain.connect(this.sfxGain);
      osc.start(now);
      osc.stop(now + 0.13);
      return;
    }

    if (type === 'speed_punch' || type === 'lantern_hammer' || type === 'mjolnir_strike') {
      this.playThorMjolnir();
      return;
    }

    if (type === 'silvester_gauntlet') {
      const osc = this.ctx.createOscillator();
      const gain = this.ctx.createGain();
      osc.type = 'triangle';
      osc.frequency.setValueAtTime(1280, now);
      osc.frequency.exponentialRampToValueAtTime(320, now + 0.12);
      gain.gain.setValueAtTime(0.38, now);
      gain.gain.exponentialRampToValueAtTime(0.001, now + 0.13);
      osc.connect(gain);
      gain.connect(this.sfxGain);
      osc.start(now);
      osc.stop(now + 0.14);
      return;
    }

    if (type === 'silvester_blade' || type === 'silvester_cannon') {
      this.playSilvesterOmega(type === 'silvester_blade' ? 'roar' : 'apocalypse');
      return;
    }

    if (type === 'sonic_bass' || type === 'sonic_boom') {
      this.playDreBass(type === 'sonic_boom');
      return;
    }

    if (type === 'truth_ray' || type === 'truth_prism') {
      const osc = this.ctx.createOscillator();
      const gain = this.ctx.createGain();
      osc.type = 'sine';
      osc.frequency.setValueAtTime(type === 'truth_ray' ? 1420 : 1850, now);
      osc.frequency.exponentialRampToValueAtTime(420, now + 0.13);
      gain.gain.setValueAtTime(0.32, now);
      gain.gain.exponentialRampToValueAtTime(0.001, now + 0.14);
      osc.connect(gain);
      gain.connect(this.sfxGain);
      osc.start(now);
      osc.stop(now + 0.15);
      return;
    }

    if (type === 'star_lance' || type === 'petal_storm') {
      const osc = this.ctx.createOscillator();
      const gain = this.ctx.createGain();
      osc.type = 'triangle';
      osc.frequency.setValueAtTime(type === 'star_lance' ? 1680 : 1120, now);
      osc.frequency.exponentialRampToValueAtTime(640, now + 0.12);
      gain.gain.setValueAtTime(0.3, now);
      gain.gain.exponentialRampToValueAtTime(0.001, now + 0.13);
      osc.connect(gain);
      gain.connect(this.sfxGain);
      osc.start(now);
      osc.stop(now + 0.14);
      return;
    }

    if (type === 'bottle_blaster' || type === 'tantrum_smash') {
      this.playBabyTantrum(type === 'tantrum_smash');
      return;
    }

    if (type === 'nichirin_thunder' || type === 'thunder_flash') {
      this.playZenitsuThunder(type === 'thunder_flash');
      return;
    }

    if (type === 'water_slash' || type === 'sun_flame') {
      this.playTanjiroBreath(type === 'sun_flame');
      return;
    }

    if (type === 'demon_whip' || type === 'blood_thorn') {
      this.playMuzanBlood(type === 'blood_thorn');
      return;
    }

    if (type === 'lantern_beam') {
      const osc = this.ctx.createOscillator();
      const gain = this.ctx.createGain();
      osc.type = 'triangle';
      osc.frequency.setValueAtTime(760, now);
      osc.frequency.exponentialRampToValueAtTime(290, now + 0.13);
      gain.gain.setValueAtTime(0.36, now);
      gain.gain.exponentialRampToValueAtTime(0.001, now + 0.14);
      osc.connect(gain);
      gain.connect(this.sfxGain);
      osc.start(now);
      osc.stop(now + 0.15);
      return;
    }

    if (
      type === 'repulsor_beam' ||
      type === 'unibeam' ||
      type === 'eldritch_bolt' ||
      type === 'eldritch_whip' ||
      type === 'chaos_hex' ||
      type === 'chaos_rift' ||
      type === 'limitless_blue' ||
      type === 'hollow_purple' ||
      type === 'jio_graze'
    ) {
      const isHeavy = type === 'unibeam' || type === 'hollow_purple' || type === 'chaos_rift';
      this.playHeroSignature(type === 'repulsor_beam' || type === 'unibeam' ? 'tech' : type === 'jio_graze' ? 'flame' : 'cosmic', isHeavy);
      return;
    }

    if (
      type === 'web_shooter' ||
      type === 'web_gauntlet' ||
      type === 'batarang' ||
      type === 'bat_gauntlet' ||
      type === 'shinobi_kunai' ||
      type === 'uchiha_kunai'
    ) {
      const isHeavy = type === 'web_gauntlet' || type === 'bat_gauntlet';
      this.playHeroSignature('tech', isHeavy);
      return;
    }

    if (
      type === 'amazon_sword' ||
      type === 'lasso_truth' ||
      type === 'tempest_katana' ||
      type === 'monarch_daggers' ||
      type === 'kamish_wrath' ||
      type === 'venuzdonoa_blade' ||
      type === 'totsuka_blade' ||
      type === 'chidori_blade' ||
      type === 'indra_arrow'
    ) {
      const style = type === 'monarch_daggers' || type === 'kamish_wrath' || type === 'venuzdonoa_blade' ? 'shadow' : type === 'chidori_blade' || type === 'indra_arrow' ? 'energy' : 'slash';
      this.playHeroSignature(style, type === 'indra_arrow' || type === 'kamish_wrath' || type === 'venuzdonoa_blade' || type === 'totsuka_blade');
      return;
    }

    if (
      type === 'trident_bolt' ||
      type === 'hydro_lance' ||
      type === 'megiddo_ray' ||
      type === 'rasengan_orb' ||
      type === 'gum_pistol' ||
      type === 'haki_fist' ||
      type === 'divergent_fist' ||
      type === 'blood_pierce' ||
      type === 'water_stream_fist' ||
      type === 'cosmic_fist'
    ) {
      const style = type === 'trident_bolt' || type === 'hydro_lance' || type === 'megiddo_ray' || type === 'water_stream_fist' ? 'water' : type === 'cosmic_fist' ? 'cosmic' : type === 'blood_pierce' ? 'flame' : 'energy';
      this.playHeroSignature(style, type === 'haki_fist' || type === 'cosmic_fist' || type === 'megiddo_ray');
      return;
    }

    if (type === 'knife') {
      // Swish sound
      const osc = this.ctx.createOscillator();
      const gain = this.ctx.createGain();
      const filter = this.ctx.createBiquadFilter();

      osc.type = 'sawtooth';
      osc.frequency.setValueAtTime(600, now);
      osc.frequency.exponentialRampToValueAtTime(120, now + 0.12);

      filter.type = 'bandpass';
      filter.frequency.setValueAtTime(800, now);
      filter.Q.setValueAtTime(3, now);

      gain.gain.setValueAtTime(0.5, now);
      gain.gain.exponentialRampToValueAtTime(0.001, now + 0.15);

      osc.connect(filter);
      filter.connect(gain);
      gain.connect(this.sfxGain);

      osc.start(now);
      osc.stop(now + 0.16);
      return;
    }

    // Realistic multi-stage acoustic gunfire:
    // 1. Transient noise snap (crack of powder discharge)
    // 2. Sub punch oscillator (barrel resonance)
    // 3. Body decay / tail echo

    const bufferSize = this.ctx.sampleRate * (type === 'sniper' ? 0.45 : type === 'shotgun' ? 0.35 : 0.18);
    const noiseBuffer = this.ctx.createBuffer(1, bufferSize, this.ctx.sampleRate);
    const output = noiseBuffer.getChannelData(0);
    for (let i = 0; i < bufferSize; i++) {
      output[i] = Math.random() * 2 - 1;
    }

    const whiteNoise = this.ctx.createBufferSource();
    whiteNoise.buffer = noiseBuffer;

    const noiseFilter = this.ctx.createBiquadFilter();
    noiseFilter.type = 'lowpass';
    noiseFilter.frequency.setValueAtTime(type === 'sniper' ? 4500 : type === 'smg' ? 3200 : 3800, now);
    noiseFilter.frequency.exponentialRampToValueAtTime(300, now + (type === 'sniper' ? 0.35 : 0.15));

    const noiseGain = this.ctx.createGain();
    const peakGain = (type === 'sniper' ? 1.0 : type === 'shotgun' ? 0.95 : 0.7) * (isQuadDamage ? 1.4 : 1.0);
    noiseGain.gain.setValueAtTime(peakGain, now);
    noiseGain.gain.exponentialRampToValueAtTime(0.001, now + (type === 'sniper' ? 0.4 : 0.18));

    whiteNoise.connect(noiseFilter);
    noiseFilter.connect(noiseGain);
    noiseGain.connect(this.sfxGain);

    whiteNoise.start(now);
    whiteNoise.stop(now + (type === 'sniper' ? 0.45 : 0.2));

    // Low-end Thud/Punch
    const subOsc = this.ctx.createOscillator();
    const subGain = this.ctx.createGain();

    subOsc.type = isQuadDamage ? 'sawtooth' : 'triangle';
    const startFreq = type === 'sniper' ? 180 : type === 'shotgun' ? 150 : 220;
    subOsc.frequency.setValueAtTime(startFreq, now);
    subOsc.frequency.exponentialRampToValueAtTime(type === 'sniper' ? 35 : 45, now + 0.12);

    subGain.gain.setValueAtTime(isQuadDamage ? 0.8 : 0.6, now);
    subGain.gain.exponentialRampToValueAtTime(0.001, now + 0.14);

    subOsc.connect(subGain);
    subGain.connect(this.sfxGain);

    subOsc.start(now);
    subOsc.stop(now + 0.15);
  }

  // Tactical Hitmarker tick
  public playHitmarker(isHeadshot: boolean = false) {
    this.init();
    if (!this.ctx || !this.sfxGain) return;
    const now = this.ctx.currentTime;

    const osc = this.ctx.createOscillator();
    const gain = this.ctx.createGain();

    if (isHeadshot) {
      // High metallic chime + secondary ring
      osc.type = 'triangle';
      osc.frequency.setValueAtTime(2400, now);
      osc.frequency.exponentialRampToValueAtTime(1800, now + 0.18);

      gain.gain.setValueAtTime(0.65, now);
      gain.gain.exponentialRampToValueAtTime(0.001, now + 0.2);

      // Extra bell harmonic
      const harm = this.ctx.createOscillator();
      const harmGain = this.ctx.createGain();
      harm.type = 'sine';
      harm.frequency.setValueAtTime(3600, now);
      harmGain.gain.setValueAtTime(0.4, now);
      harmGain.gain.exponentialRampToValueAtTime(0.001, now + 0.22);
      harm.connect(harmGain);
      harmGain.connect(this.sfxGain);
      harm.start(now);
      harm.stop(now + 0.23);
    } else {
      // Crisp "tik" hit indicator
      osc.type = 'square';
      osc.frequency.setValueAtTime(1200, now);
      osc.frequency.exponentialRampToValueAtTime(400, now + 0.04);

      gain.gain.setValueAtTime(0.35, now);
      gain.gain.exponentialRampToValueAtTime(0.001, now + 0.05);
    }

    osc.connect(gain);
    gain.connect(this.sfxGain);
    osc.start(now);
    osc.stop(now + (isHeadshot ? 0.22 : 0.06));
  }

  // Reload sound effects
  public playReload(phase: 'mag_out' | 'mag_in' | 'bolt') {
    this.init();
    if (!this.ctx || !this.sfxGain) return;
    const now = this.ctx.currentTime;

    const osc = this.ctx.createOscillator();
    const gain = this.ctx.createGain();

    if (phase === 'mag_out') {
      osc.type = 'sawtooth';
      osc.frequency.setValueAtTime(450, now);
      osc.frequency.exponentialRampToValueAtTime(180, now + 0.08);
      gain.gain.setValueAtTime(0.3, now);
      gain.gain.exponentialRampToValueAtTime(0.001, now + 0.09);
    } else if (phase === 'mag_in') {
      osc.type = 'square';
      osc.frequency.setValueAtTime(200, now);
      osc.frequency.exponentialRampToValueAtTime(650, now + 0.07);
      gain.gain.setValueAtTime(0.4, now);
      gain.gain.exponentialRampToValueAtTime(0.001, now + 0.08);
    } else {
      // Bolt rack clank
      osc.type = 'sawtooth';
      osc.frequency.setValueAtTime(700, now);
      osc.frequency.exponentialRampToValueAtTime(250, now + 0.12);
      gain.gain.setValueAtTime(0.45, now);
      gain.gain.exponentialRampToValueAtTime(0.001, now + 0.13);
    }

    osc.connect(gain);
    gain.connect(this.sfxGain);
    osc.start(now);
    osc.stop(now + 0.14);
  }

  // Power-up pickup chime
  public playPowerUp(type: 'quad_damage' | 'speed' | 'health' | 'armor' | 'ammo') {
    this.init();
    if (!this.ctx || !this.sfxGain) return;
    const now = this.ctx.currentTime;

    const freqs = type === 'quad_damage' ? [220, 330, 440, 660, 880] :
                  type === 'speed' ? [440, 554, 659, 880] :
                  type === 'health' ? [330, 440, 550, 660] :
                  type === 'armor' ? [200, 300, 450, 600] :
                  [300, 450, 600];

    freqs.forEach((freq, idx) => {
      if (!this.ctx || !this.sfxGain) return;
      const osc = this.ctx.createOscillator();
      const gain = this.ctx.createGain();

      osc.type = 'sine';
      osc.frequency.setValueAtTime(freq, now + idx * 0.04);

      gain.gain.setValueAtTime(0.25, now + idx * 0.04);
      gain.gain.exponentialRampToValueAtTime(0.001, now + idx * 0.04 + 0.2);

      osc.connect(gain);
      gain.connect(this.sfxGain);

      osc.start(now + idx * 0.04);
      osc.stop(now + idx * 0.04 + 0.22);
    });
  }


  // Tactical UI Click
  public playUIClick(type: 'select' | 'back' | 'deploy' | 'tab' = 'select') {
    this.init();
    if (!this.ctx || !this.sfxGain) return;
    const now = this.ctx.currentTime;

    if (type === 'deploy') {
      // Big dramatic war horn / heavy cinematic bass hit
      const osc1 = this.ctx.createOscillator();
      const osc2 = this.ctx.createOscillator();
      const gain = this.ctx.createGain();

      osc1.type = 'sawtooth';
      osc2.type = 'triangle';

      osc1.frequency.setValueAtTime(110, now);
      osc1.frequency.exponentialRampToValueAtTime(45, now + 0.6);

      osc2.frequency.setValueAtTime(112, now);
      osc2.frequency.exponentialRampToValueAtTime(45, now + 0.6);

      gain.gain.setValueAtTime(0.6, now);
      gain.gain.exponentialRampToValueAtTime(0.001, now + 0.7);

      osc1.connect(gain);
      osc2.connect(gain);
      gain.connect(this.sfxGain);

      osc1.start(now);
      osc2.start(now);
      osc1.stop(now + 0.75);
      osc2.stop(now + 0.75);
      return;
    }

    const osc = this.ctx.createOscillator();
    const gain = this.ctx.createGain();

    if (type === 'back') {
      osc.type = 'sine';
      osc.frequency.setValueAtTime(400, now);
      osc.frequency.exponentialRampToValueAtTime(220, now + 0.06);
      gain.gain.setValueAtTime(0.2, now);
      gain.gain.exponentialRampToValueAtTime(0.001, now + 0.07);
    } else if (type === 'tab') {
      osc.type = 'triangle';
      osc.frequency.setValueAtTime(520, now);
      gain.gain.setValueAtTime(0.18, now);
      gain.gain.exponentialRampToValueAtTime(0.001, now + 0.04);
    } else {
      osc.type = 'square';
      osc.frequency.setValueAtTime(880, now);
      gain.gain.setValueAtTime(0.15, now);
      gain.gain.exponentialRampToValueAtTime(0.001, now + 0.035);
    }

    osc.connect(gain);
    gain.connect(this.sfxGain);
    osc.start(now);
    osc.stop(now + 0.08);
  }

  // Tactical Announcer / Voice Lines using Web Speech API or modulated synth tones
  public playAnnouncer(event: 'match_start' | 'double_kill' | 'triple_kill' | 'rampage' | 'quad_damage' | 'victory' | 'defeat') {
    // 1. Play tactical radio beep burst
    this.playRadioChirp();

    // Do not interrupt a character's signature ultimate shout
    if (performance.now() < this.ultimateVoiceLockUntil) return;

    const textMap: Record<string, string> = {
      match_start: 'Mission active. Eliminate all hostiles.',
      double_kill: 'Double Kill!',
      triple_kill: 'Triple Kill!',
      rampage: 'Unstoppable Rampage!',
      quad_damage: 'Quad Damage activated.',
      victory: 'Tactical Victory. Well done operator.',
      defeat: 'Mission Failed. Regroup and redeploy.',
    };

    const text = textMap[event] || event;
    this.speakLineSafely(text, {
      rate: 1.05,
      pitch: 0.85,
      volume: Math.min(1, Math.max(0.25, this.pendingMaster * Math.max(0.5, this.pendingSfx))),
      gender: 'male',
    });
  }

  private pickSpeechVoice(gender: VoiceGenderHint): SpeechSynthesisVoice | undefined {
    if (typeof window === 'undefined' || !('speechSynthesis' in window)) return undefined;
    const liveVoices = window.speechSynthesis.getVoices();
    const voices = liveVoices && liveVoices.length > 0 ? liveVoices : this.cachedVoices;
    if (voices.length === 0) return undefined;

    const enVoices = voices.filter(v => v.lang.toLowerCase().startsWith('en'));
    const pool = enVoices.length > 0 ? enVoices : voices;

    const scoreVoice = (v: SpeechSynthesisVoice): number => {
      const name = v.name.toLowerCase();
      let score = 0;
      if (/natural|neural|google|enhanced|premium/.test(name)) score += 3;
      if (v.localService) score += 1;
      if (gender === 'female' || gender === 'child') {
        if (/female|samantha|victoria|karen|zira|aria|jenny|sonia|libby|emma|ava|sara|google us english/.test(name)) {
          score += 5;
        }
      } else {
        if (/male|daniel|david|guy|ryan|george|mark|christopher|alex|andrew|brian|google uk english male/.test(name)) {
          score += 5;
        }
      }
      return score;
    };

    return [...pool].sort((a, b) => scoreVoice(b) - scoreVoice(a))[0];
  }

  private speakLineSafely(
    line: string,
    opts: { pitch: number; rate: number; volume: number; gender: VoiceGenderHint }
  ) {
    if (typeof window === 'undefined' || !('speechSynthesis' in window)) return;
    const cleanLine = line.replace(/<[^>]+>/g, ' ').replace(/\s+/g, ' ').trim();
    if (!cleanLine) return;
    try {
      this.loadSpeechVoices();
      if (this.speechQueueTimer !== null) {
        window.clearTimeout(this.speechQueueTimer);
        this.speechQueueTimer = null;
      }

      if (window.speechSynthesis.paused) {
        window.speechSynthesis.resume();
      }
      window.speechSynthesis.cancel();

      // Defer speak slightly after cancel() so Chromium/mobile WebViews do not swallow the utterance
      this.speechQueueTimer = window.setTimeout(() => {
        this.speechQueueTimer = null;
        try {
          const utterance = new SpeechSynthesisUtterance(cleanLine);
          utterance.pitch = Math.max(0.5, Math.min(1.8, opts.pitch));
          utterance.rate = Math.max(0.75, Math.min(1.45, opts.rate));
          utterance.volume = Math.max(0.1, Math.min(1, opts.volume));
          const voice = this.pickSpeechVoice(opts.gender);
          if (voice) utterance.voice = voice;
          window.speechSynthesis.speak(utterance);
        } catch {
          // Ignore blocked TTS
        }
      }, 35);
    } catch {
      // Ignore speech errors
    }
  }

  private playVocalFormantSting(
    formantHz: [number, number],
    timbre: string,
    gender: VoiceGenderHint = 'male',
    customCadence?: VocalSyllableCue[]
  ) {
    if (!this.ctx || !this.sfxGain) return;
    const now = this.ctx.currentTime;

    const baseFreq =
      gender === 'child'
        ? 245
        : gender === 'female'
        ? 198
        : timbre === 'dark'
        ? 102
        : timbre === 'royal'
        ? 122
        : timbre === 'playful'
        ? 186
        : 140;

    const syllables: VocalSyllableCue[] =
      customCadence && customCadence.length > 0
        ? customCadence
        : [
            { formants: [formantHz[0] * 0.9, formantHz[1] * 0.95], pitchMul: 0.96, dur: 0.14, offset: 0.0 },
            { formants: [formantHz[0] * 1.18, formantHz[1] * 1.06], pitchMul: 1.24, dur: 0.42, offset: 0.17 },
          ];

    for (const syl of syllables) {
      const t0 = now + syl.offset;
      const carrier = this.ctx.createOscillator();
      const sub = this.ctx.createOscillator();
      const vibrato = this.ctx.createOscillator();
      const vibGain = this.ctx.createGain();
      const f1 = this.ctx.createBiquadFilter();
      const f2 = this.ctx.createBiquadFilter();
      const gain = this.ctx.createGain();

      carrier.type = 'sawtooth';
      sub.type = 'triangle';
      const fStart = baseFreq * syl.pitchMul;
      carrier.frequency.setValueAtTime(fStart, t0);
      carrier.frequency.linearRampToValueAtTime(fStart * 1.14, t0 + syl.dur * 0.35);
      carrier.frequency.exponentialRampToValueAtTime(fStart * 0.86, t0 + syl.dur);

      sub.frequency.setValueAtTime(fStart * 0.5, t0);
      sub.frequency.exponentialRampToValueAtTime(fStart * 0.44, t0 + syl.dur);

      vibrato.type = 'sine';
      vibrato.frequency.setValueAtTime(5.6, t0);
      vibGain.gain.setValueAtTime(fStart * 0.025, t0);
      vibrato.connect(vibGain);
      vibGain.connect(carrier.frequency);

      f1.type = 'bandpass';
      f1.frequency.setValueAtTime(syl.formants[0], t0);
      f1.frequency.linearRampToValueAtTime(syl.formants[0] * 1.14, t0 + syl.dur * 0.5);
      f1.Q.value = 3.8;

      f2.type = 'bandpass';
      f2.frequency.setValueAtTime(syl.formants[1], t0);
      f2.Q.value = 4.2;

      gain.gain.setValueAtTime(0.01, t0);
      gain.gain.linearRampToValueAtTime(0.24, t0 + 0.035);
      gain.gain.exponentialRampToValueAtTime(0.001, t0 + syl.dur);

      carrier.connect(f1);
      carrier.connect(f2);
      f1.connect(gain);
      f2.connect(gain);
      sub.connect(gain);
      gain.connect(this.sfxGain);

      carrier.start(t0);
      sub.start(t0);
      vibrato.start(t0);
      carrier.stop(t0 + syl.dur + 0.03);
      sub.stop(t0 + syl.dur + 0.03);
      vibrato.stop(t0 + syl.dur + 0.03);
    }

    // Crisp vocal breath transient on peak shout
    if (this.noiseDrumBuffer) {
      const lastSyl = syllables[syllables.length - 1];
      const breathStart = now + lastSyl.offset;
      const breath = this.ctx.createBufferSource();
      breath.buffer = this.noiseDrumBuffer;
      const bp = this.ctx.createBiquadFilter();
      bp.type = 'bandpass';
      bp.frequency.setValueAtTime(formantHz[1] * 1.15, breathStart);
      bp.Q.value = 1.8;
      const bGain = this.ctx.createGain();
      bGain.gain.setValueAtTime(0.11, breathStart);
      bGain.gain.exponentialRampToValueAtTime(0.001, breathStart + 0.22);
      breath.connect(bp);
      bp.connect(bGain);
      bGain.connect(this.sfxGain);
      breath.start(breathStart);
      breath.stop(breathStart + 0.24);
    }
  }

  private getVoiceCacheKey(operatorId: string, lineKey: string): string {
    return `${operatorId}__${lineKey}`;
  }

  public invalidateHeroVoiceBuffer(operatorId: string, lineKey: string) {
    const key = this.getVoiceCacheKey(operatorId, lineKey);
    this.heroVoiceBuffers.delete(key);
    this.heroVoiceCooldownUntil.delete(key);
    this.heroVoiceInflight.delete(key);
  }

  private async fetchAndDecodeHeroVoice(
    operatorId: string,
    lineKey: string,
    opts?: { cacheOnly?: boolean; forceBypassCooldown?: boolean }
  ): Promise<AudioBuffer | null> {
    if (typeof window === 'undefined') return null;
    if (!hasAiVoicePersona(operatorId)) return null;

    const key = this.getVoiceCacheKey(operatorId, lineKey);
    const cached = this.heroVoiceBuffers.get(key);
    if (cached) return cached;

    // 1. Check local browser IndexedDB custom override first (works completely offline)
    const customOverride = await getCustomVoiceOverride(operatorId, lineKey);
    if (customOverride && customOverride.data.byteLength > 44) {
      try {
        if (!this.ctx) this.init();
        if (this.ctx) {
          const decodedCustom = await this.ctx.decodeAudioData(customOverride.data.slice(0));
          this.heroVoiceBuffers.set(key, decodedCustom);
          return decodedCustom;
        }
      } catch {
        // Fall through to shared/server audio if custom override fails decoding
      }
    }

    // 2. Always check bundled static WAV files FIRST (works online & offline, zero API credits!)
    if (!opts?.forceBypassCooldown) {
      try {
        const staticUrl = `${import.meta.env.BASE_URL}audio/voices/${encodeURIComponent(operatorId)}/${encodeURIComponent(lineKey)}.wav`;
        const res = await fetch(staticUrl);
        if (res.ok) {
          const contentType = res.headers.get('content-type') || '';
          if (!contentType.includes('text/html')) {
            const arrayBuf = await res.arrayBuffer();
            if (!this.ctx) this.init();
            if (this.ctx && arrayBuf.byteLength > 44) {
              const decoded = await this.ctx.decodeAudioData(arrayBuf.slice(0));
              this.heroVoiceBuffers.set(key, decoded);
              return decoded;
            }
          }
        }
      } catch {
        // Fall through to offline/server check cleanly
      }
    }

    if (!navigator.onLine) {
      return null;
    }

    // 3. Only contact server TTS when explicitly requested (manual Studio button) or cacheOnly check (never spends credits)
    const useCacheOnly =
      Boolean(opts?.cacheOnly) ||
      (!opts?.forceBypassCooldown && performance.now() < this.aiVoiceGlobalBlockedUntil);

    const nowMs = performance.now();
    if (!opts?.forceBypassCooldown) {
      const cooldownUntil = this.heroVoiceCooldownUntil.get(key) || 0;
      if (nowMs < cooldownUntil) return null;
    }

    const inflight = this.heroVoiceInflight.get(key);
    if (inflight) return inflight;

    const promise = (async (): Promise<AudioBuffer | null> => {
      try {
        const controller = new AbortController();
        const timer = window.setTimeout(() => controller.abort(), 14000);
        const baseUrl = `/api/voice/${encodeURIComponent(operatorId)}/${encodeURIComponent(lineKey)}`;
        const url = useCacheOnly ? `${baseUrl}?cacheOnly=1` : baseUrl;
        const res = await fetch(url, { signal: controller.signal });
        window.clearTimeout(timer);

        if (res.status === 204) {
          this.heroVoiceCooldownUntil.set(key, performance.now() + 300_000);
          return null;
        }
        if (res.status === 429 || res.status === 403 || res.status === 503) {
          const retrySec = Number(res.headers.get('Retry-After') || '900');
          const blockMs = Math.max(60_000, (Number.isFinite(retrySec) ? retrySec : 900) * 1000);
          const until = performance.now() + blockMs;
          this.aiVoiceGlobalBlockedUntil = Math.max(this.aiVoiceGlobalBlockedUntil, until);
          this.heroVoiceCooldownUntil.set(key, until);
          return null;
        }
        if (!res.ok) {
          this.heroVoiceCooldownUntil.set(key, performance.now() + 60_000);
          return null;
        }
        const arrayBuf = await res.arrayBuffer();
        if (!this.ctx) this.init();
        if (!this.ctx || arrayBuf.byteLength <= 44) return null;
        const decoded = await this.ctx.decodeAudioData(arrayBuf.slice(0));
        this.heroVoiceBuffers.set(key, decoded);
        return decoded;
      } catch {
        this.heroVoiceCooldownUntil.set(key, performance.now() + 45_000);
        return null;
      } finally {
        this.heroVoiceInflight.delete(key);
      }
    })();

    this.heroVoiceInflight.set(key, promise);
    return promise;
  }

  /**
   * Pre-warms only local overrides and bundled static WAV clips (never triggers paid/quota TTS).
   */
  public prefetchHeroVoices(operatorId: string) {
    if (!this.ultimateVoicesEnabled || !hasAiVoicePersona(operatorId)) return;
    if (typeof window === 'undefined') return;
    void listCustomVoiceOverrides().then(records => {
      records
        .filter(r => r.operatorId === operatorId)
        .forEach(r => {
          void this.fetchAndDecodeHeroVoice(r.operatorId, r.lineKey, { cacheOnly: true });
        });
    });
    const keys = Array.from(
      new Set([
        ...listPrefetchKeysForHero(operatorId),
        'transform_1',
        'kill_1',
        'kill_2',
      ])
    );
    keys.forEach((lineKey, idx) => {
      window.setTimeout(() => {
        void this.fetchAndDecodeHeroVoice(operatorId, lineKey, { cacheOnly: true });
      }, idx * 180);
    });
  }

  /**
   * Plays a specific Hero Voice Studio slot directly (Local Override -> Bundled Shared WAV -> Manual AI Generation only).
   * Never plays a mismatched robotic browser speechSynthesis voice.
   */
  public async playHeroVoiceSlotPreview(
    operatorId: string,
    lineKey: string,
    opts?: { generateAiIfMissing?: boolean }
  ): Promise<'played_audio' | 'rate_limited' | 'missing_clip'> {
    this.init();
    if (this.isMuted) {
      this.isMuted = false;
      if (this.masterGain && this.ctx) {
        this.masterGain.gain.setValueAtTime(this.pendingMaster, this.ctx.currentTime);
      }
    }

    const buf = await this.fetchAndDecodeHeroVoice(operatorId, lineKey, {
      cacheOnly: !opts?.generateAiIfMissing,
      forceBypassCooldown: Boolean(opts?.generateAiIfMissing),
    });

    if (buf) {
      this.playDecodedAiVoice(buf, 4, 0.25, 1.15);
      return 'played_audio';
    }

    if (opts?.generateAiIfMissing && performance.now() < this.aiVoiceGlobalBlockedUntil) {
      return 'rate_limited';
    }

    return 'missing_clip';
  }

  private stopActiveAiVoice() {
    if (this.activeAiVoiceSource) {
      try {
        this.activeAiVoiceSource.stop();
        this.activeAiVoiceSource.disconnect();
      } catch {
        // Already ended
      }
      this.activeAiVoiceSource = null;
    }
  }

  public duckMusic(
    targetGain: number,
    holdSec: number = 2.0,
    attackSec: number = 0.04,
    releaseSec: number = 0.42
  ) {
    if (!this.ctx || !this.musicDucker) return;
    const now = this.ctx.currentTime;
    const clampedTarget = Math.max(0.05, Math.min(1.0, targetGain));
    this.musicDucker.gain.cancelScheduledValues(now);
    this.musicDucker.gain.setTargetAtTime(clampedTarget, now, attackSec);
    this.musicDucker.gain.setTargetAtTime(1.0, now + Math.max(0.2, holdSec), releaseSec);
  }

  public stopAllHeroVoices() {
    this.stopActiveAiVoice();
    this.voiceActivePriority = 0;
    this.ultimateVoiceLockUntil = 0;
    if (this.speechQueueTimer !== null) {
      window.clearTimeout(this.speechQueueTimer);
      this.speechQueueTimer = null;
    }
    if (typeof window !== 'undefined' && 'speechSynthesis' in window) {
      try {
        window.speechSynthesis.cancel();
      } catch {
        // Ignore
      }
    }
    if (this.ctx && this.musicDucker) {
      const now = this.ctx.currentTime;
      this.musicDucker.gain.cancelScheduledValues(now);
      this.musicDucker.gain.setTargetAtTime(1.0, now, 0.15);
    }
  }

  private playDecodedAiVoice(buffer: AudioBuffer, priority: number, duckLevel: number, volumeBoost = 1.0) {
    if (!this.ctx || !this.sfxGain) return;
    this.stopActiveAiVoice();
    if (typeof window !== 'undefined' && 'speechSynthesis' in window) {
      try {
        window.speechSynthesis.cancel();
      } catch {
        // Ignore
      }
    }

    const src = this.ctx.createBufferSource();
    src.buffer = buffer;

    const gain = this.ctx.createGain();
    gain.gain.value = Math.min(1.45, Math.max(0.55, volumeBoost));

    src.connect(gain);
    gain.connect(this.sfxGain);

    const dur = Math.max(1.1, Math.min(7.5, buffer.duration || 2.3));
    this.duckMusic(duckLevel, dur, 0.04, 0.45);

    this.voiceActivePriority = priority;
    this.ultimateVoiceLockUntil = performance.now() + dur * 1000;
    this.activeAiVoiceSource = src;
    src.onended = () => {
      if (this.activeAiVoiceSource === src) {
        this.activeAiVoiceSource = null;
        this.voiceActivePriority = 0;
      }
    };
    src.start(0);
  }

  private playHeroVoiceEvent(
    operatorId: string,
    lineKey: string | null,
    priority: 1 | 2 | 3 | 4,
    fallbackText: string,
    duckLevel: number,
    withFormantSting: boolean,
    opts?: {
      useScreamCadence?: boolean;
      volumeScale?: number;
      lockMs?: number;
      fallbackLineKeys?: string[];
    }
  ) {
    this.init();
    if (!this.ultimateVoicesEnabled || this.isMuted) return;

    const nowMs = performance.now();
    if (nowMs < this.ultimateVoiceLockUntil && priority < this.voiceActivePriority) {
      return;
    }

    const volumeScale = opts?.volumeScale ?? 1.0;
    const { profile } = resolveCharacterVoice(operatorId, lineKey || 'super');
    const candidateKeys = Array.from(
      new Set([lineKey, ...(opts?.fallbackLineKeys || [])].filter((k): k is string => Boolean(k)))
    );

    if (hasAiVoicePersona(operatorId)) {
      for (const ck of candidateKeys) {
        const cached = this.heroVoiceBuffers.get(this.getVoiceCacheKey(operatorId, ck));
        if (cached) {
          const aiBoost = (priority >= 4 ? 1.32 : priority === 3 ? 1.15 : 1.0) * volumeScale;
          this.playDecodedAiVoice(cached, priority, duckLevel, aiBoost);
          return;
        }
      }
    }

    const lockMs = opts?.lockMs ?? (priority >= 4 ? 1800 : priority === 3 ? 1400 : 1000);
    if (candidateKeys.length > 0 && hasAiVoicePersona(operatorId)) {
      // Strictly preload local/bundled WAV only — never fire unprompted TTS calls during matches
      const pending = (async (): Promise<AudioBuffer | null> => {
        for (const ck of candidateKeys) {
          const buf = await this.fetchAndDecodeHeroVoice(operatorId, ck, { cacheOnly: true });
          if (buf) return buf;
        }
        return null;
      })();
      this.duckMusic(duckLevel, lockMs / 1000, 0.04, 0.42);
      this.voiceActivePriority = priority;
      this.ultimateVoiceLockUntil = nowMs + lockMs;
      void pending.then(buf => {
        if (!this.ultimateVoicesEnabled || this.isMuted) return;
        const stillRelevant =
          performance.now() - nowMs < 2400 && priority >= this.voiceActivePriority;
        if (buf) {
          if (stillRelevant) {
            const aiBoost = (priority >= 4 ? 1.32 : priority === 3 ? 1.15 : 1.0) * volumeScale;
            this.playDecodedAiVoice(buf, priority, duckLevel, aiBoost);
          }
          return;
        }
        if (stillRelevant) {
          const speechVol = Math.min(
            1,
            Math.max(0.35, this.pendingMaster * Math.max(0.68, this.pendingSfx) * volumeScale)
          );
          this.speakLineSafely(fallbackText, {
            pitch: profile.pitch,
            rate: profile.rate,
            volume: speechVol,
            gender: profile.gender,
          });
          if (withFormantSting || priority >= 3) {
            const cadence =
              opts?.useScreamCadence && profile.screamCadence ? profile.screamCadence : profile.cadence;
            this.playVocalFormantSting(profile.formantHz, profile.timbre, profile.gender, cadence);
          }
        }
      });
      return;
    }

    const speechVol = Math.min(
      1,
      Math.max(0.35, this.pendingMaster * Math.max(0.68, this.pendingSfx) * volumeScale)
    );
    this.speakLineSafely(fallbackText, {
      pitch: profile.pitch,
      rate: profile.rate,
      volume: speechVol,
      gender: profile.gender,
    });
    if (withFormantSting || priority >= 3) {
      const cadence = opts?.useScreamCadence && profile.screamCadence ? profile.screamCadence : profile.cadence;
      this.playVocalFormantSting(profile.formantHz, profile.timbre, profile.gender, cadence);
    }

    this.duckMusic(duckLevel, lockMs / 1000, 0.04, 0.42);
    this.voiceActivePriority = priority;
    this.ultimateVoiceLockUntil = nowMs + lockMs;
  }

  /**
   * Stage 1 of Two-Stage Ultimate Voice: Wind-up callout during stance/charge (ducks BGM smoothly).
   */
  public playUltimateCalloutVoice(
    operatorId: string,
    moveKey: string = 'super',
    opts?: { volumeScale?: number }
  ) {
    const { calloutKey } = resolveHeroTwoStageKeys(operatorId, moveKey);
    const { line } = resolveCharacterVoice(operatorId, moveKey);
    const fallback = (calloutKey && getFallbackTextForLine(operatorId, calloutKey)) || line;
    this.playHeroVoiceEvent(operatorId, calloutKey, 3, fallback, 0.24, false, {
      volumeScale: opts?.volumeScale ?? 1.0,
      lockMs: 1750,
    });
  }

  /**
   * Stage 2 of Two-Stage Ultimate Voice: Climax battle scream locked to release frame (BGM ducked ~10%).
   */
  public playUltimateScreamVoice(
    operatorId: string,
    moveKey: string = 'super',
    opts?: { volumeScale?: number }
  ) {
    const { screamKey } = resolveHeroTwoStageKeys(operatorId, moveKey);
    const { line } = resolveCharacterVoice(operatorId, moveKey);
    const fallback = (screamKey && getFallbackTextForLine(operatorId, screamKey)) || line;
    this.playHeroVoiceEvent(operatorId, screamKey, 4, fallback, 0.09, true, {
      useScreamCadence: true,
      volumeScale: opts?.volumeScale ?? 1.0,
      lockMs: 2400,
    });
  }

  /**
   * Plays character's iconic ultimate power voice line + formant power surge + deep music ducking.
   */
  public playCharacterUltimateVoice(operatorId: string, moveKey: string = 'super') {
    const { line } = resolveCharacterVoice(operatorId, moveKey);
    const aiKey = resolveHeroUltimateKey(operatorId, moveKey);
    const { calloutKey, screamKey } = resolveHeroTwoStageKeys(operatorId, moveKey);
    const fallback =
      (aiKey && getFallbackTextForLine(operatorId, aiKey)) ||
      (screamKey && getFallbackTextForLine(operatorId, screamKey)) ||
      line;
    this.playHeroVoiceEvent(operatorId, aiKey, 3, fallback, 0.14, true, {
      useScreamCadence: true,
      fallbackLineKeys: [screamKey, calloutKey].filter((k): k is string => Boolean(k)),
    });
  }

  /**
   * Plays a punchy transformation or power-up voice line (Priority 2 — never cuts off an ultimate).
   */
  public playHeroTransformVoice(operatorId: string) {
    if (!hasAiVoicePersona(operatorId)) return;
    const nowMs = performance.now();
    if (nowMs - this.lastTransformVoiceAt < 3800) return;
    this.lastTransformVoiceAt = nowMs;
    const lineKey = this.transformToggle++ % 2 === 0 ? 'transform_1' : 'transform_2';
    const fallback = getFallbackTextForLine(operatorId, lineKey) || 'Power rising!';
    this.playHeroVoiceEvent(operatorId, lineKey, 2, fallback, 0.45, false);
  }

  /**
   * Plays a short battle quip on big kills / headshots / streaks (Priority 1 — cooldown gated).
   */
  public playHeroKillQuip(operatorId: string) {
    if (!hasAiVoicePersona(operatorId)) return;
    const nowMs = performance.now();
    if (nowMs - this.lastKillQuipAt < 6500) return;
    this.lastKillQuipAt = nowMs;
    const lineKey = this.killQuipToggle++ % 2 === 0 ? 'kill_1' : 'kill_2';
    const fallback = getFallbackTextForLine(operatorId, lineKey) || 'Target eliminated!';
    this.playHeroVoiceEvent(operatorId, lineKey, 1, fallback, 0.55, false);
  }

  private playRadioChirp() {
    this.init();
    if (!this.ctx || !this.sfxGain) return;
    const now = this.ctx.currentTime;

    const osc = this.ctx.createOscillator();
    const gain = this.ctx.createGain();

    osc.type = 'sine';
    osc.frequency.setValueAtTime(1400, now);
    osc.frequency.setValueAtTime(1800, now + 0.03);

    gain.gain.setValueAtTime(0.15, now);
    gain.gain.exponentialRampToValueAtTime(0.001, now + 0.07);

    osc.connect(gain);
    gain.connect(this.sfxGain);
    osc.start(now);
    osc.stop(now + 0.08);
  }

  // Damage taken groan/grunt
  public playDamageTaken() {
    this.init();
    if (!this.ctx || !this.sfxGain) return;
    const now = this.ctx.currentTime;

    const osc = this.ctx.createOscillator();
    const gain = this.ctx.createGain();

    osc.type = 'sawtooth';
    osc.frequency.setValueAtTime(120, now);
    osc.frequency.exponentialRampToValueAtTime(60, now + 0.15);

    gain.gain.setValueAtTime(0.4, now);
    gain.gain.exponentialRampToValueAtTime(0.001, now + 0.16);

    osc.connect(gain);
    gain.connect(this.sfxGain);
    osc.start(now);
    osc.stop(now + 0.18);
  }

  // Realistic Tactical Footsteps
  public playFootstep(surface: 'concrete' | 'dirt' | 'metal' | 'sand' = 'concrete', pan: number = 0) {
    this.init();
    if (!this.ctx || !this.sfxGain) return;
    const now = this.ctx.currentTime;

    const bufferSize = this.ctx.sampleRate * 0.06;
    const noiseBuffer = this.ctx.createBuffer(1, bufferSize, this.ctx.sampleRate);
    const output = noiseBuffer.getChannelData(0);
    for (let i = 0; i < bufferSize; i++) {
      output[i] = Math.random() * 2 - 1;
    }

    const noise = this.ctx.createBufferSource();
    noise.buffer = noiseBuffer;

    const filter = this.ctx.createBiquadFilter();
    filter.type = surface === 'metal' ? 'bandpass' : 'lowpass';
    filter.frequency.setValueAtTime(surface === 'metal' ? 1200 : surface === 'dirt' ? 450 : 650, now);

    const gain = this.ctx.createGain();
    gain.gain.setValueAtTime(0.18, now);
    gain.gain.exponentialRampToValueAtTime(0.001, now + 0.055);

    noise.connect(filter);
    filter.connect(gain);

    // Stereo Panning for Left/Right Foot
    if ('createStereoPanner' in this.ctx) {
      const panner = this.ctx.createStereoPanner();
      panner.pan.setValueAtTime(Math.max(-0.6, Math.min(0.6, pan)), now);
      gain.connect(panner);
      panner.connect(this.sfxGain);
    } else {
      gain.connect(this.sfxGain);
    }

    noise.start(now);
    noise.stop(now + 0.06);
  }

  // Low Health Tension Heartbeat (Lub-Dub pulse)
  public playHeartbeat() {
    this.init();
    if (!this.ctx || !this.sfxGain) return;
    const now = this.ctx.currentTime;

    // First thump (Lub)
    const osc1 = this.ctx.createOscillator();
    const gain1 = this.ctx.createGain();
    osc1.type = 'sine';
    osc1.frequency.setValueAtTime(75, now);
    osc1.frequency.exponentialRampToValueAtTime(35, now + 0.12);
    gain1.gain.setValueAtTime(0.5, now);
    gain1.gain.exponentialRampToValueAtTime(0.001, now + 0.14);
    osc1.connect(gain1);
    gain1.connect(this.sfxGain);
    osc1.start(now);
    osc1.stop(now + 0.15);

    // Second thump (Dub) 120ms later
    const osc2 = this.ctx.createOscillator();
    const gain2 = this.ctx.createGain();
    osc2.type = 'sine';
    osc2.frequency.setValueAtTime(65, now + 0.12);
    osc2.frequency.exponentialRampToValueAtTime(30, now + 0.26);
    gain2.gain.setValueAtTime(0.42, now + 0.12);
    gain2.gain.exponentialRampToValueAtTime(0.001, now + 0.28);
    osc2.connect(gain2);
    gain2.connect(this.sfxGain);
    osc2.start(now + 0.12);
    osc2.stop(now + 0.3);
  }

  // Shell Casing metallic tink
  public playShellCasing() {
    this.init();
    if (!this.ctx || !this.sfxGain) return;
    const now = this.ctx.currentTime;

    const osc = this.ctx.createOscillator();
    const gain = this.ctx.createGain();
    osc.type = 'sine';
    osc.frequency.setValueAtTime(2800 + Math.random() * 400, now);
    osc.frequency.exponentialRampToValueAtTime(1400, now + 0.08);

    gain.gain.setValueAtTime(0.12, now);
    gain.gain.exponentialRampToValueAtTime(0.001, now + 0.08);

    osc.connect(gain);
    gain.connect(this.sfxGain);
    osc.start(now);
    osc.stop(now + 0.09);
  }

  // Jump landing heavy body thud
  public playJumpLand() {
    this.init();
    if (!this.ctx || !this.sfxGain) return;
    const now = this.ctx.currentTime;

    const osc = this.ctx.createOscillator();
    const gain = this.ctx.createGain();
    osc.type = 'triangle';
    osc.frequency.setValueAtTime(95, now);
    osc.frequency.exponentialRampToValueAtTime(30, now + 0.18);

    gain.gain.setValueAtTime(0.45, now);
    gain.gain.exponentialRampToValueAtTime(0.001, now + 0.2);

    osc.connect(gain);
    gain.connect(this.sfxGain);
    osc.start(now);
    osc.stop(now + 0.22);
  }

  // =========================================================================
  // SPECIAL CUSTOM GAME SOUNDTRACK ENGINE (LOBBY PULSE & 136 BPM BATTLE THEME)
  // =========================================================================
  public startAmbientLoop() {
    this.desiredMusicMode = 'lobby';
    this.init();
    this.syncMusicPlaybackState();
  }

  public stopAmbientLoop() {
    if (this.desiredMusicMode === 'lobby') {
      this.desiredMusicMode = 'none';
    }
    if (this.currentMusicMode === 'lobby') {
      this.haltSequencer();
    }
  }

  public startMatchMusic(mapTheme: string = 'city_z') {
    this.lastMapTheme = mapTheme;
    this.currentMatchTrack = this.resolveTrackStyle(mapTheme, this.musicTrackPreference);
    this.desiredMusicMode = 'match';
    this.init();
    this.syncMusicPlaybackState();
  }

  public stopMatchMusic() {
    if (this.desiredMusicMode === 'match') {
      this.desiredMusicMode = 'none';
    }
    if (this.currentMusicMode === 'match') {
      this.haltSequencer();
    }
  }

  private syncMusicPlaybackState() {
    if (!this.ctx || !this.musicGain || this.ctx.state !== 'running') return;
    if (this.desiredMusicMode === 'none') {
      this.haltSequencer();
      return;
    }
    if (this.currentMusicMode !== this.desiredMusicMode || this.musicTimerId === null) {
      this.beginSequencer(this.desiredMusicMode);
    }
  }

  private haltSequencer() {
    if (this.musicTimerId !== null) {
      window.clearInterval(this.musicTimerId);
      this.musicTimerId = null;
    }
    this.currentMusicMode = 'none';
  }

  private beginSequencer(mode: 'lobby' | 'match') {
    if (!this.ctx || !this.musicGain) return;
    this.haltSequencer();
    this.currentMusicMode = mode;
    this.musicStep = 0;
    this.nextNoteTime = this.ctx.currentTime + 0.06;
    this.musicEpochMs = performance.now();

    const scheduleAheadSec = 0.18;
    const tickMs = 45;

    this.musicTimerId = window.setInterval(() => {
      if (!this.ctx || this.ctx.state !== 'running' || !this.musicGain) return;
      const bpm = mode === 'match' ? (this.currentMatchTrack === 'cosmic_overture' ? 128 : 136) : 96;
      const stepDuration = 60 / bpm / 4; // 16th note

      while (this.nextNoteTime < this.ctx.currentTime + scheduleAheadSec) {
        if (mode === 'match') {
          this.scheduleMatchStep(this.musicStep, this.nextNoteTime, stepDuration);
        } else {
          this.scheduleLobbyStep(this.musicStep, this.nextNoteTime, stepDuration);
        }
        this.nextNoteTime += stepDuration;
        this.musicStep = (this.musicStep + 1) % 128;
      }
    }, tickMs);
  }

  public getMusicBeatSnapshot(nowMs: number = performance.now()): MusicBeatSnapshot {
    const mode = this.currentMusicMode === 'match' ? 'match' : 'lobby';
    const bpm = mode === 'match' ? (this.currentMatchTrack === 'cosmic_overture' ? 128 : 136) : 96;
    const stepDurationSec = 60 / bpm / 4;
    const elapsedSec = Math.max(0, (nowMs - (this.musicEpochMs || nowMs)) / 1000);
    const totalStepsFloat = this.musicEpochMs > 0 ? elapsedSec / stepDurationSec : (nowMs / 1000) / stepDurationSec;
    const stepFloat = totalStepsFloat % 128;
    const step = Math.floor(stepFloat);
    const bar = Math.floor(step / 16) % 4;
    const chordIndex = bar;
    const stepInBarFloat = stepFloat % 16;
    const stepInBar = Math.floor(stepInBarFloat);
    const beatFloat = (totalStepsFloat / 4);
    const beatPhase = beatFloat - Math.floor(beatFloat);

    // Kick lands on stepInBar 0 and 8 in the 96 BPM lobby theme
    const distFromKick = Math.min(
      stepInBarFloat < 8 ? stepInBarFloat : stepInBarFloat - 8,
      stepInBarFloat < 8 ? 8 - stepInBarFloat : 16 - stepInBarFloat
    );
    const synthKick = Math.exp(-Math.max(0, distFromKick) * 1.15);

    const bins = new Array<number>(32).fill(0);
    let isLiveAudio = false;
    let bass = synthKick * 0.85;
    let mid = 0.25 + 0.35 * Math.pow(Math.max(0, Math.sin(stepInBarFloat * Math.PI * 0.5)), 2);
    let treble = 0.18 + 0.42 * Math.exp(-((stepInBarFloat % 4) - 2) * ((stepInBarFloat % 4) - 2) * 3.5);

    if (
      this.ctx &&
      this.ctx.state === 'running' &&
      !this.isMuted &&
      this.musicAnalyser &&
      this.musicFreqBins
    ) {
      this.musicAnalyser.getByteFrequencyData(this.musicFreqBins);
      let energySum = 0;
      for (let i = 0; i < 32; i++) {
        const val = (this.musicFreqBins[i] || 0) / 255;
        energySum += val;
        bins[i] = val;
      }
      if (energySum > 0.4) {
        isLiveAudio = true;
        bass = Math.min(1, ((bins[0] + bins[1] + bins[2] + bins[3]) / 4) * 1.35);
        mid = Math.min(1, ((bins[4] + bins[5] + bins[6] + bins[7] + bins[8] + bins[9]) / 6) * 1.45);
        treble = Math.min(1, ((bins[12] + bins[14] + bins[16] + bins[18] + bins[20]) / 5) * 1.75);
      }
    }

    if (!isLiveAudio) {
      // Smooth musical equalizer curve driven by the exact 96 BPM Dm9-Bbmaj7-Gm7-A7sus4 groove
      for (let i = 0; i < 32; i++) {
        const norm = i / 31;
        const lowPart = (1 - norm) * synthKick * 0.88;
        const arpWave = Math.sin(stepInBarFloat * 0.785398 + i * 0.45 + bar * 1.1);
        const midPart = Math.sin(norm * Math.PI) * (0.28 + 0.36 * Math.max(0, arpWave));
        const highPart = norm * treble * 0.65;
        bins[i] = Math.min(1, Math.max(0.08, lowPart + midPart + highPart));
      }
    }

    const kickPulse = isLiveAudio ? Math.max(synthKick * 0.65, bass) : synthKick;

    return {
      bpm,
      isLiveAudio,
      step,
      bar,
      stepInBar,
      beatPhase,
      kickPulse,
      chordIndex,
      bass,
      mid,
      treble,
      bins,
    };
  }

  private triggerMusicKick(time: number, accent: number = 1.0) {
    if (!this.ctx || !this.musicGain) return;
    const osc = this.ctx.createOscillator();
    const gain = this.ctx.createGain();
    osc.type = 'sine';
    osc.frequency.setValueAtTime(126, time);
    osc.frequency.exponentialRampToValueAtTime(42, time + 0.14);
    gain.gain.setValueAtTime(0.46 * accent, time);
    gain.gain.exponentialRampToValueAtTime(0.001, time + 0.22);
    osc.connect(gain);
    gain.connect(this.musicGain);
    osc.start(time);
    osc.stop(time + 0.24);
  }

  private triggerMusicSnare(time: number, intensity: number = 1.0) {
    if (!this.ctx || !this.musicGain || !this.noiseDrumBuffer) return;
    const noise = this.ctx.createBufferSource();
    noise.buffer = this.noiseDrumBuffer;
    const filter = this.ctx.createBiquadFilter();
    filter.type = 'bandpass';
    filter.frequency.setValueAtTime(1650, time);
    filter.Q.value = 0.9;
    const nGain = this.ctx.createGain();
    nGain.gain.setValueAtTime(0.24 * intensity, time);
    nGain.gain.exponentialRampToValueAtTime(0.001, time + 0.14);
    noise.connect(filter);
    filter.connect(nGain);
    nGain.connect(this.musicGain);
    noise.start(time);
    noise.stop(time + 0.16);

    const body = this.ctx.createOscillator();
    const bGain = this.ctx.createGain();
    body.type = 'triangle';
    body.frequency.setValueAtTime(195, time);
    body.frequency.exponentialRampToValueAtTime(98, time + 0.08);
    bGain.gain.setValueAtTime(0.18 * intensity, time);
    bGain.gain.exponentialRampToValueAtTime(0.001, time + 0.09);
    body.connect(bGain);
    bGain.connect(this.musicGain);
    body.start(time);
    body.stop(time + 0.11);
  }

  private triggerMusicHat(time: number, open: boolean = false, level: number = 0.12) {
    if (!this.ctx || !this.musicGain || !this.noiseDrumBuffer) return;
    const src = this.ctx.createBufferSource();
    src.buffer = this.noiseDrumBuffer;
    const hp = this.ctx.createBiquadFilter();
    hp.type = 'highpass';
    hp.frequency.setValueAtTime(6800, time);
    const gain = this.ctx.createGain();
    const dur = open ? 0.14 : 0.045;
    gain.gain.setValueAtTime(level, time);
    gain.gain.exponentialRampToValueAtTime(0.001, time + dur);
    src.connect(hp);
    hp.connect(gain);
    gain.connect(this.musicGain);
    src.start(time);
    src.stop(time + dur + 0.01);
  }

  private triggerSynthNote(
    time: number,
    freq: number,
    dur: number,
    wave: OscillatorType,
    volume: number,
    cutoffHz: number,
    attack: number = 0.012
  ) {
    if (!this.ctx || !this.musicGain) return;
    const osc = this.ctx.createOscillator();
    const filter = this.ctx.createBiquadFilter();
    const gain = this.ctx.createGain();

    osc.type = wave;
    osc.frequency.setValueAtTime(freq, time);
    filter.type = 'lowpass';
    filter.frequency.setValueAtTime(cutoffHz, time);
    filter.frequency.exponentialRampToValueAtTime(Math.max(220, cutoffHz * 0.42), time + dur);

    gain.gain.setValueAtTime(0.0005, time);
    gain.gain.linearRampToValueAtTime(volume, time + attack);
    gain.gain.exponentialRampToValueAtTime(0.0005, time + dur);

    osc.connect(filter);
    filter.connect(gain);
    gain.connect(this.musicGain);
    osc.start(time);
    osc.stop(time + dur + 0.02);
  }

  private scheduleLobbyStep(step: number, time: number, stepDur: number) {
    // Warm D minor tactical lobby theme (Dm9 - Bbmaj7 - Gm7 - A7sus4)
    const bar = Math.floor(step / 16) % 4;
    const stepInBar = step % 16;

    const roots = [73.42, 58.27, 49.0, 55.0]; // D2, Bb1, G1, A1
    const pads = [
      [146.83, 220.0, 261.63, 329.63], // Dm9
      [116.54, 174.61, 220.0, 293.66], // Bbmaj7
      [98.0, 146.83, 174.61, 233.08], // Gm7
      [110.0, 164.81, 196.0, 293.66], // A7sus4
    ];
    const arpNotes = [
      [293.66, 349.23, 440.0, 523.25],
      [233.08, 293.66, 349.23, 440.0],
      [196.0, 293.66, 349.23, 466.16],
      [220.0, 293.66, 329.63, 440.0],
    ];

    if (stepInBar === 0) {
      pads[bar].forEach((freq, idx) => {
        this.triggerSynthNote(
          time,
          freq,
          stepDur * 15.5,
          idx === 0 ? 'triangle' : 'sine',
          0.075,
          900,
          0.18
        );
      });
    }

    if (stepInBar === 0 || stepInBar === 6 || stepInBar === 10) {
      this.triggerSynthNote(time, roots[bar], stepDur * 3.2, 'triangle', 0.22, 260, 0.015);
    }
    if (stepInBar === 0 || stepInBar === 8) {
      this.triggerMusicKick(time, 0.45);
    }
    if (stepInBar % 4 === 2) {
      this.triggerMusicHat(time, false, 0.055);
    }
    if (stepInBar % 2 === 0) {
      const n = arpNotes[bar][(stepInBar / 2) % 4];
      this.triggerSynthNote(time, n, stepDur * 1.4, 'sine', 0.075, 1600, 0.01);
    }
  }

  private scheduleMatchStep(step: number, time: number, stepDur: number) {
    // 8-bar (128-step) Vanguard Omni-Arena Hero Combat Theme
    const bar = Math.floor(step / 16) % 8;
    const stepInBar = step % 16;
    const chordIdx = bar % 4;

    // Progression: Dm -> Bb -> Gm -> A (Phrase A) / Dm -> Bb -> C -> A (Phrase B)
    const bassRoots =
      bar < 4
        ? [73.42, 58.27, 49.0, 55.0] // D2, Bb1, G1, A1
        : [73.42, 58.27, 65.41, 55.0]; // D2, Bb1, C2, A1
    const root = bassRoots[chordIdx];

    const chords =
      bar < 4
        ? [
            [146.83, 220.0, 261.63, 349.23], // Dm7
            [116.54, 174.61, 233.08, 293.66], // Bbmaj
            [98.0, 146.83, 196.0, 233.08], // Gm
            [110.0, 164.81, 220.0, 277.18], // A
          ]
        : [
            [146.83, 220.0, 261.63, 349.23],
            [116.54, 174.61, 233.08, 293.66],
            [130.81, 196.0, 261.63, 329.63], // Cmaj
            [110.0, 164.81, 220.0, 277.18],
          ];

    // 1. Drums (Punchy Battle Groove)
    if (this.currentMatchTrack === 'cosmic_overture') {
      if (stepInBar === 0 || stepInBar === 6 || stepInBar === 8 || stepInBar === 14) {
        this.triggerMusicKick(time, 0.92);
      }
      if (stepInBar === 4 || stepInBar === 12) {
        this.triggerMusicSnare(time, 0.85);
      }
      if (stepInBar % 2 === 0) {
        this.triggerMusicHat(time, stepInBar === 10, 0.08);
      }
    } else {
      // Heroic Clash & Cyber Rush driving beat
      if (stepInBar === 0 || stepInBar === 3 || stepInBar === 8 || stepInBar === 10) {
        this.triggerMusicKick(time, stepInBar === 0 || stepInBar === 8 ? 1.0 : 0.78);
      }
      if (stepInBar === 4 || stepInBar === 12 || (bar % 4 === 3 && stepInBar >= 14)) {
        this.triggerMusicSnare(time, stepInBar >= 14 ? 0.72 : 0.95);
      }
      this.triggerMusicHat(
        time,
        stepInBar === 6 || stepInBar === 14,
        stepInBar % 2 === 0 ? 0.11 : 0.055
      );
    }

    // 2. Driving Bassline (octave bounce)
    if (stepInBar % 2 === 0) {
      const isOctave = stepInBar === 2 || stepInBar === 6 || stepInBar === 10 || stepInBar === 14;
      const bassWave: OscillatorType =
        this.currentMatchTrack === 'cyber_rush' ? 'sawtooth' : 'triangle';
      this.triggerSynthNote(
        time,
        isOctave ? root * 2 : root,
        stepDur * 1.45,
        bassWave,
        this.currentMatchTrack === 'cyber_rush' ? 0.24 : 0.30,
        this.currentMatchTrack === 'cyber_rush' ? 680 : 420,
        0.008
      );
    }

    // 3. Heroic Power Chords / Pads
    if (stepInBar === 0 || (this.currentMatchTrack === 'heroic_clash' && stepInBar === 10)) {
      const chordDur = stepInBar === 0 ? stepDur * 9.5 : stepDur * 5.0;
      const wave: OscillatorType =
        this.currentMatchTrack === 'cosmic_overture' ? 'sine' : 'sawtooth';
      const cutoff =
        this.currentMatchTrack === 'cosmic_overture'
          ? 1250
          : this.currentMatchTrack === 'cyber_rush'
          ? 1450
          : 1650;
      chords[chordIdx].forEach(freq => {
        this.triggerSynthNote(time, freq, chordDur, wave, 0.075, cutoff, 0.04);
      });
    }

    // 4. Custom Signature Vanguard Melody Motif (Bar-varying anime/superhero lead)
    // 0 = rest, frequency in Hz
    const melodyPhraseA: number[][] = [
      // Bar 0 (Dm): Heroic call D5 - F5 - A5 - G5 - F5
      [587.33, 0, 698.46, 0, 880.0, 0, 0, 783.99, 698.46, 0, 659.25, 0, 587.33, 0, 659.25, 0],
      // Bar 1 (Bb): Bb5 - A5 - F5 - D5 - F5
      [932.33, 0, 880.0, 0, 698.46, 0, 587.33, 0, 698.46, 0, 880.0, 0, 783.99, 0, 698.46, 0],
      // Bar 2 (Gm): G5 - Bb5 - D6 - C6 - Bb5
      [783.99, 0, 932.33, 0, 1174.66, 0, 0, 1046.5, 932.33, 0, 880.0, 0, 783.99, 0, 698.46, 0],
      // Bar 3 (A): E5 - A5 - C#6 - A5 -> resolve
      [659.25, 0, 880.0, 0, 1108.73, 0, 0, 880.0, 1046.5, 0, 987.77, 0, 880.0, 0, 659.25, 0],
    ];
    const melodyPhraseB: number[][] = [
      // Bar 4: Soaring octave A5 - C6 - D6
      [880.0, 0, 1046.5, 0, 1174.66, 0, 0, 1046.5, 880.0, 0, 783.99, 0, 698.46, 0, 880.0, 0],
      // Bar 5: Bb5 - D6 - F6 - D6
      [932.33, 0, 1174.66, 0, 1396.91, 0, 1174.66, 0, 932.33, 0, 880.0, 0, 783.99, 0, 698.46, 0],
      // Bar 6 (C): G5 - C6 - E6 - D6 - C6
      [783.99, 0, 1046.5, 0, 1318.51, 0, 1174.66, 0, 1046.5, 0, 880.0, 0, 783.99, 0, 880.0, 0],
      // Bar 7 (A climax): A5 -> C#6 -> E6 -> A5
      [880.0, 0, 1108.73, 0, 1318.51, 0, 0, 1108.73, 880.0, 0, 783.99, 0, 659.25, 0, 587.33, 0],
    ];

    const noteFreq =
      bar < 4 ? melodyPhraseA[chordIdx][stepInBar] : melodyPhraseB[chordIdx][stepInBar];
    if (noteFreq > 0) {
      const leadWave: OscillatorType =
        this.currentMatchTrack === 'cosmic_overture'
          ? 'sine'
          : this.currentMatchTrack === 'cyber_rush'
          ? 'square'
          : 'triangle';
      const leadVol = this.currentMatchTrack === 'cyber_rush' ? 0.11 : 0.16;
      const leadCutoff = this.currentMatchTrack === 'cosmic_overture' ? 3200 : 2500;
      this.triggerSynthNote(time, noteFreq, stepDur * 2.1, leadWave, leadVol, leadCutoff, 0.01);
      // Soft octave shimmer on Heroic & Cosmic tracks
      if (this.currentMatchTrack !== 'cyber_rush') {
        this.triggerSynthNote(time + 0.015, noteFreq * 0.5, stepDur * 2.0, 'sine', 0.07, 1600, 0.015);
      }
    }

    // 5. Cyber/Cosmic background 16th pulse arpeggio on alternating bars
    if (this.currentMatchTrack !== 'heroic_clash' || bar >= 4) {
      const arpNote = chords[chordIdx][stepInBar % 4] * (stepInBar % 8 >= 4 ? 2 : 1);
      this.triggerSynthNote(time, arpNote, stepDur * 0.85, 'triangle', 0.055, 2200, 0.006);
    }
  }

  // --- Tactical Comms Audio & Radio ---
  public playQuickComms(text: string) {
    this.init();
    this.playRadioChirp();
    if (performance.now() < this.ultimateVoiceLockUntil) return;
    this.speakLineSafely(text, {
      rate: 1.12,
      pitch: 0.95,
      volume: Math.min(1, Math.max(0.35, this.pendingMaster * Math.max(0.6, this.pendingSfx))),
      gender: 'male',
    });
  }

  // --- Powers & Ability Audio ---
  private kiOsc: OscillatorNode | null = null;
  private kiGain: GainNode | null = null;

  public playKiCharge(active: boolean) {
    this.init();
    if (!this.ctx || !this.sfxGain) return;

    if (active) {
      if (this.kiOsc) return; // already charging
      const now = this.ctx.currentTime;
      this.kiOsc = this.ctx.createOscillator();
      this.kiGain = this.ctx.createGain();

      this.kiOsc.type = 'sawtooth';
      this.kiOsc.frequency.setValueAtTime(130, now);
      this.kiOsc.frequency.exponentialRampToValueAtTime(520, now + 1.5);

      this.kiGain.gain.setValueAtTime(0.01, now);
      this.kiGain.gain.linearRampToValueAtTime(0.35, now + 0.3);

      this.kiOsc.connect(this.kiGain);
      this.kiGain.connect(this.sfxGain);
      this.kiOsc.start(now);
    } else {
      if (this.kiOsc && this.kiGain && this.ctx) {
        const now = this.ctx.currentTime;
        this.kiGain.gain.exponentialRampToValueAtTime(0.001, now + 0.1);
        try {
          this.kiOsc.stop(now + 0.12);
        } catch {
          // Ignored
        }
        this.kiOsc = null;
        this.kiGain = null;
      }
    }
  }

  public playSeriousPunch() {
    this.init();
    if (!this.ctx || !this.sfxGain) return;
    const now = this.ctx.currentTime;

    // Immense subsonic planetary shockwave
    const subOsc = this.ctx.createOscillator();
    const subGain = this.ctx.createGain();
    subOsc.type = 'sine';
    subOsc.frequency.setValueAtTime(80, now);
    subOsc.frequency.exponentialRampToValueAtTime(15, now + 1.2);

    subGain.gain.setValueAtTime(1.0, now);
    subGain.gain.exponentialRampToValueAtTime(0.001, now + 1.4);

    subOsc.connect(subGain);
    subGain.connect(this.sfxGain);
    subOsc.start(now);
    subOsc.stop(now + 1.4);

    // Sonic boom cracking air
    const crackOsc = this.ctx.createOscillator();
    const crackGain = this.ctx.createGain();
    crackOsc.type = 'sawtooth';
    crackOsc.frequency.setValueAtTime(1600, now);
    crackOsc.frequency.exponentialRampToValueAtTime(90, now + 0.4);

    crackGain.gain.setValueAtTime(0.8, now);
    crackGain.gain.exponentialRampToValueAtTime(0.001, now + 0.45);

    crackOsc.connect(crackGain);
    crackGain.connect(this.sfxGain);
    crackOsc.start(now);
    crackOsc.stop(now + 0.45);
  }

  public playKamehameha(durationSec: number = 1.9, volumeScale: number = 1.0) {
    this.init();
    if (!this.ctx || !this.sfxGain) return;
    const now = this.ctx.currentTime;
    const dur = Math.max(0.8, Math.min(3.5, durationSec));
    const v = Math.max(0.25, Math.min(1.2, volumeScale));

    // 1. Supersonic plasma ignition snap
    const flash = this.ctx.createOscillator();
    const fGain = this.ctx.createGain();
    flash.type = 'sawtooth';
    flash.frequency.setValueAtTime(1650, now);
    flash.frequency.exponentialRampToValueAtTime(140, now + 0.34);
    fGain.gain.setValueAtTime(0.65 * v, now);
    fGain.gain.exponentialRampToValueAtTime(0.001, now + 0.36);
    flash.connect(fGain);
    fGain.connect(this.sfxGain);
    flash.start(now);
    flash.stop(now + 0.38);

    // 2. Dual detuned beam roar + sub-bass floor + 18Hz plasma flutter
    const coreA = this.ctx.createOscillator();
    const coreB = this.ctx.createOscillator();
    const sub = this.ctx.createOscillator();
    const lfo = this.ctx.createOscillator();
    const lfoGain = this.ctx.createGain();
    const filter = this.ctx.createBiquadFilter();
    const beamGain = this.ctx.createGain();

    coreA.type = 'sawtooth';
    coreB.type = 'triangle';
    sub.type = 'sine';
    coreA.frequency.setValueAtTime(195, now);
    coreA.frequency.linearRampToValueAtTime(245, now + 0.25);
    coreA.frequency.exponentialRampToValueAtTime(118, now + dur);

    coreB.frequency.setValueAtTime(392, now);
    coreB.frequency.exponentialRampToValueAtTime(190, now + dur);

    sub.frequency.setValueAtTime(86, now);
    sub.frequency.exponentialRampToValueAtTime(32, now + dur);

    lfo.type = 'sine';
    lfo.frequency.setValueAtTime(18, now);
    lfoGain.gain.setValueAtTime(22, now);
    lfo.connect(lfoGain);
    lfoGain.connect(coreA.frequency);

    filter.type = 'lowpass';
    filter.frequency.setValueAtTime(2400, now);
    filter.frequency.exponentialRampToValueAtTime(780, now + dur);

    beamGain.gain.setValueAtTime(0.01, now);
    beamGain.gain.linearRampToValueAtTime(0.55 * v, now + 0.06);
    beamGain.gain.setValueAtTime(0.48 * v, now + dur * 0.65);
    beamGain.gain.exponentialRampToValueAtTime(0.001, now + dur);

    coreA.connect(filter);
    coreB.connect(filter);
    filter.connect(beamGain);
    sub.connect(beamGain);
    beamGain.connect(this.sfxGain);

    coreA.start(now);
    coreB.start(now);
    sub.start(now);
    lfo.start(now);
    coreA.stop(now + dur + 0.04);
    coreB.stop(now + dur + 0.04);
    sub.stop(now + dur + 0.04);
    lfo.stop(now + dur + 0.04);

    // 3. Turbulent plasma wind hiss
    if (this.noiseDrumBuffer) {
      const air = this.ctx.createBufferSource();
      air.buffer = this.noiseDrumBuffer;
      air.loop = true;
      const bp = this.ctx.createBiquadFilter();
      bp.type = 'bandpass';
      bp.frequency.setValueAtTime(1250, now);
      bp.Q.value = 1.1;
      const aGain = this.ctx.createGain();
      aGain.gain.setValueAtTime(0.26 * v, now);
      aGain.gain.exponentialRampToValueAtTime(0.001, now + dur);
      air.connect(bp);
      bp.connect(aGain);
      aGain.connect(this.sfxGain);
      air.start(now);
      air.stop(now + dur + 0.03);
    }
  }

  // --- Phased Ultimate SFX: Ground Rumble, Charge Riser, Vacuum Drop & Multi-Layer Explosion ---
  public playGroundRumble(durationSec: number = 1.6, intensity: number = 1.0, volumeScale: number = 1.0) {
    this.init();
    if (!this.ctx || !this.sfxGain) return;
    const now = this.ctx.currentTime;
    const dur = Math.max(0.5, Math.min(3.5, durationSec));
    const v = Math.max(0.2, Math.min(1.25, volumeScale * intensity));

    // Seismic twin sub-bass oscillators + irregular ground tremor LFO
    const subA = this.ctx.createOscillator();
    const subB = this.ctx.createOscillator();
    const tremorLfo = this.ctx.createOscillator();
    const tremorGain = this.ctx.createGain();
    const rumbleGain = this.ctx.createGain();

    subA.type = 'sine';
    subB.type = 'triangle';
    subA.frequency.setValueAtTime(44, now);
    subA.frequency.linearRampToValueAtTime(28, now + dur);
    subB.frequency.setValueAtTime(61, now);
    subB.frequency.linearRampToValueAtTime(36, now + dur);

    tremorLfo.type = 'sine';
    tremorLfo.frequency.setValueAtTime(8.5, now);
    tremorGain.gain.setValueAtTime(0.16 * v, now);
    tremorLfo.connect(tremorGain);
    tremorGain.connect(rumbleGain.gain);

    rumbleGain.gain.setValueAtTime(0.02, now);
    rumbleGain.gain.linearRampToValueAtTime(0.42 * v, now + 0.18);
    rumbleGain.gain.setValueAtTime(0.42 * v, now + dur * 0.72);
    rumbleGain.gain.exponentialRampToValueAtTime(0.001, now + dur);

    subA.connect(rumbleGain);
    subB.connect(rumbleGain);
    rumbleGain.connect(this.sfxGain);

    subA.start(now);
    subB.start(now);
    tremorLfo.start(now);
    subA.stop(now + dur + 0.04);
    subB.stop(now + dur + 0.04);
    tremorLfo.stop(now + dur + 0.04);

    // Filtered rock-rumble noise + staggered stone fissure snaps
    if (this.noiseDrumBuffer) {
      const rumbleNoise = this.ctx.createBufferSource();
      rumbleNoise.buffer = this.noiseDrumBuffer;
      rumbleNoise.loop = true;
      const lp = this.ctx.createBiquadFilter();
      lp.type = 'lowpass';
      lp.frequency.setValueAtTime(190, now);
      lp.frequency.linearRampToValueAtTime(115, now + dur);
      const nGain = this.ctx.createGain();
      nGain.gain.setValueAtTime(0.01, now);
      nGain.gain.linearRampToValueAtTime(0.26 * v, now + 0.15);
      nGain.gain.exponentialRampToValueAtTime(0.001, now + dur);
      rumbleNoise.connect(lp);
      lp.connect(nGain);
      nGain.connect(this.sfxGain);
      rumbleNoise.start(now);
      rumbleNoise.stop(now + dur + 0.03);

      const crackTimes = [0.12, 0.48, 0.86, 1.24].filter(t => t < dur - 0.1);
      crackTimes.forEach((offset, idx) => {
        if (!this.ctx || !this.sfxGain || !this.noiseDrumBuffer) return;
        const t0 = now + offset;
        const crack = this.ctx.createBufferSource();
        crack.buffer = this.noiseDrumBuffer;
        const bp = this.ctx.createBiquadFilter();
        bp.type = 'bandpass';
        bp.frequency.setValueAtTime(480 + idx * 140, t0);
        bp.Q.value = 1.6;
        const cGain = this.ctx.createGain();
        cGain.gain.setValueAtTime(0.24 * v, t0);
        cGain.gain.exponentialRampToValueAtTime(0.001, t0 + 0.14);
        crack.connect(bp);
        bp.connect(cGain);
        cGain.connect(this.sfxGain);
        crack.start(t0);
        crack.stop(t0 + 0.16);
      });
    }
  }

  public playUltimateChargeRiser(
    style: 'ki' | 'void' | 'lightning' | 'solar' | 'arcane' | 'fist' = 'ki',
    durationSec: number = 1.4,
    volumeScale: number = 1.0
  ) {
    this.init();
    if (!this.ctx || !this.sfxGain) return;
    const now = this.ctx.currentTime;
    const dur = Math.max(0.4, Math.min(3.0, durationSec));
    const v = Math.max(0.2, Math.min(1.2, volumeScale));

    const startHz =
      style === 'void' ? 110 : style === 'fist' ? 88 : style === 'lightning' ? 240 : style === 'solar' ? 160 : 190;
    const endHz =
      style === 'void' ? 680 : style === 'fist' ? 460 : style === 'lightning' ? 1480 : style === 'arcane' ? 980 : 920;

    const riser = this.ctx.createOscillator();
    const harm = this.ctx.createOscillator();
    const filter = this.ctx.createBiquadFilter();
    const gain = this.ctx.createGain();

    riser.type = style === 'void' || style === 'arcane' ? 'triangle' : 'sawtooth';
    harm.type = 'sine';
    riser.frequency.setValueAtTime(startHz, now);
    riser.frequency.exponentialRampToValueAtTime(endHz, now + dur);
    harm.frequency.setValueAtTime(startHz * 1.5, now);
    harm.frequency.exponentialRampToValueAtTime(endHz * 1.5, now + dur);

    filter.type = 'bandpass';
    filter.frequency.setValueAtTime(startHz * 2, now);
    filter.frequency.exponentialRampToValueAtTime(endHz * 2, now + dur);
    filter.Q.value = 1.4;

    gain.gain.setValueAtTime(0.015, now);
    gain.gain.linearRampToValueAtTime(0.32 * v, now + dur * 0.85);
    gain.gain.exponentialRampToValueAtTime(0.001, now + dur + 0.05);

    riser.connect(filter);
    harm.connect(filter);
    filter.connect(gain);
    gain.connect(this.sfxGain);

    riser.start(now);
    harm.start(now);
    riser.stop(now + dur + 0.06);
    harm.stop(now + dur + 0.06);
  }

  public playVacuumDrop(volumeScale: number = 1.0) {
    this.init();
    if (!this.ctx || !this.sfxGain) return;
    const now = this.ctx.currentTime;
    const v = Math.max(0.2, Math.min(1.2, volumeScale));

    // Anime time-stop pressure inhale right before climax scream
    this.duckMusic(0.08, 2.2, 0.03, 0.45);

    const drop = this.ctx.createOscillator();
    const gain = this.ctx.createGain();
    drop.type = 'sine';
    drop.frequency.setValueAtTime(420, now);
    drop.frequency.exponentialRampToValueAtTime(24, now + 0.22);
    gain.gain.setValueAtTime(0.45 * v, now);
    gain.gain.exponentialRampToValueAtTime(0.001, now + 0.24);
    drop.connect(gain);
    gain.connect(this.sfxGain);
    drop.start(now);
    drop.stop(now + 0.25);
  }

  public playUltimateExplosion(
    intensity: number = 1.35,
    style: 'seismic' | 'plasma' | 'thunder' | 'void' = 'seismic',
    volumeScale: number = 1.0
  ) {
    this.init();
    if (!this.ctx || !this.sfxGain) return;
    const now = this.ctx.currentTime;
    const v = Math.max(0.25, Math.min(1.3, volumeScale * Math.min(1.35, intensity)));

    // 1. Chest-rattling earthquake sub-bass drop
    const sub = this.ctx.createOscillator();
    const subGain = this.ctx.createGain();
    sub.type = 'sine';
    sub.frequency.setValueAtTime(style === 'thunder' ? 135 : 108, now);
    sub.frequency.exponentialRampToValueAtTime(16, now + 1.55);
    subGain.gain.setValueAtTime(0.95 * v, now);
    subGain.gain.exponentialRampToValueAtTime(0.001, now + 1.75);
    sub.connect(subGain);
    subGain.connect(this.sfxGain);
    sub.start(now);
    sub.stop(now + 1.8);

    // 2. Concussive shockwave blast + debris shatter bursts
    const blastLen = Math.floor(this.ctx.sampleRate * 1.45);
    const blastBuf = this.ctx.createBuffer(1, blastLen, this.ctx.sampleRate);
    const ch = blastBuf.getChannelData(0);
    for (let i = 0; i < blastLen; i++) {
      const env = Math.exp(-i / (this.ctx.sampleRate * 0.38));
      ch[i] = (Math.random() * 2 - 1) * env;
    }

    const blast = this.ctx.createBufferSource();
    blast.buffer = blastBuf;
    const blastFilter = this.ctx.createBiquadFilter();
    blastFilter.type = 'lowpass';
    blastFilter.frequency.setValueAtTime(style === 'plasma' ? 3600 : 2800, now);
    blastFilter.frequency.exponentialRampToValueAtTime(110, now + 1.35);
    const blastGain = this.ctx.createGain();
    blastGain.gain.setValueAtTime(0.88 * v, now);
    blastGain.gain.exponentialRampToValueAtTime(0.001, now + 1.42);
    blast.connect(blastFilter);
    blastFilter.connect(blastGain);
    blastGain.connect(this.sfxGain);
    blast.start(now);

    // 3. Staggered ground-crack & stone debris pops + open-air arena echo
    const debrisOffsets = [0.05, 0.16, 0.31, 0.54];
    debrisOffsets.forEach((delay, idx) => {
      if (!this.ctx || !this.sfxGain || !this.noiseDrumBuffer) return;
      const t0 = now + delay;
      const deb = this.ctx.createBufferSource();
      deb.buffer = this.noiseDrumBuffer;
      const bp = this.ctx.createBiquadFilter();
      bp.type = 'bandpass';
      bp.frequency.setValueAtTime(style === 'void' ? 420 - idx * 60 : 900 - idx * 140, t0);
      bp.Q.value = 1.1;
      const dGain = this.ctx.createGain();
      dGain.gain.setValueAtTime((0.42 * v) / (idx * 0.65 + 1), t0);
      dGain.gain.exponentialRampToValueAtTime(0.001, t0 + 0.38);
      deb.connect(bp);
      bp.connect(dGain);
      dGain.connect(this.sfxGain);
      deb.start(t0);
      deb.stop(t0 + 0.4);
    });
  }

  public playUltimatePhaseSfx(
    operatorId: string,
    phase: 'charge' | 'vacuum' | 'release' | 'explosion',
    moveKey: string = 'super',
    volumeScale: number = 1.0
  ) {
    if (this.isMuted) return;
    if (phase === 'charge') {
      const style =
        operatorId === 'son_goku' || operatorId === 'naruto_uzumaki' || operatorId === 'monkey_d_luffy'
          ? 'ki'
          : operatorId === 'satoru_gojo' ||
            operatorId === 'silvester_jais' ||
            operatorId === 'muzan_kibutsuji' ||
            operatorId === 'rimuru_tempest' ||
            operatorId === 'sung_jinwoo' ||
            operatorId === 'itachi_uchiha' ||
            operatorId === 'sasuke_uchiha' ||
            operatorId === 'anos_voldigoad' ||
            operatorId === 'reaper_apex'
          ? 'void'
          : operatorId === 'thor_odinson' ||
            operatorId === 'yuji_itadori' ||
            operatorId === 'zenitsu_agatsuma' ||
            operatorId === 'the_flash' ||
            operatorId === 'shazam_champion' ||
            operatorId === 'garou_opm'
          ? 'lightning'
          : operatorId === 'superman' ||
            operatorId === 'tanjiro_kamado' ||
            operatorId === 'king_opm' ||
            operatorId === 'wonder_woman' ||
            operatorId === 'iron_man' ||
            operatorId === 'saitama'
          ? 'solar'
          : operatorId === 'maxwell_shodron' ||
            operatorId === 'doctor_strange' ||
            operatorId === 'scarlet_witch' ||
            operatorId === 'the_truth' ||
            operatorId === 'heiliea_valkyrie' ||
            operatorId === 'green_lantern' ||
            operatorId === 'spectre_neon' ||
            operatorId === 'aquaman'
          ? 'arcane'
          : 'fist';
      this.playGroundRumble(1.65, 1.05, volumeScale);
      this.playUltimateChargeRiser(style, 1.45, volumeScale);
      if (operatorId === 'king_opm') this.playKingEngine(true);
      if (operatorId === 'tanjiro_kamado') this.playTanjiroBreath(false);
      if (operatorId === 'rimuru_tempest') this.playRimuruMegiddoIntro();
      if (operatorId === 'sung_jinwoo') this.playJinwooSystemAlert();
      if (operatorId === 'satoru_gojo') this.playGojoDomainExpand();
      if (operatorId === 'naruto_uzumaki') this.playNarutoSmokePoof();
      if (operatorId === 'monkey_d_luffy') this.playLuffyGear2Steam();
      if (operatorId === 'garou_opm') this.playGarouWaterFlow();
      if (operatorId === 'sasuke_uchiha') this.playSasukeRinneganChime();
      if (operatorId === 'anos_voldigoad') this.playAnosDemonCircle();
      if (operatorId === 'itachi_uchiha') this.playItachiCrows();
      if (operatorId === 'the_flash') this.playFlashSpeed();
      if (operatorId === 'green_lantern') this.playLanternConstruct();
      if (operatorId === 'shazam_champion') this.playShazamThunder();
      if (operatorId === 'dre_titan') this.playDreBass(false);
      if (operatorId === 'the_truth') this.playTruthChime();
      if (operatorId === 'heiliea_valkyrie') this.playHeilieaChord();
      if (operatorId === 'the_baby') this.playBabyTantrum(false);
      if (operatorId === 'doctor_strange' || operatorId === 'scarlet_witch') this.playArcaneBlink();
      if (
        operatorId === 'iron_man' ||
        operatorId === 'spectre_neon' ||
        operatorId === 'vanguard_recon' ||
        operatorId === 'reaper_apex'
      ) {
        this.playHeroSignature('tech', false);
      }
      if (
        operatorId === 'spider_man' ||
        operatorId === 'batman' ||
        operatorId === 'wonder_woman' ||
        operatorId === 'aquaman'
      ) {
        this.playHeroSignature(
          operatorId === 'aquaman' ? 'water' : operatorId === 'wonder_woman' ? 'energy' : 'slash',
          false
        );
      }
      return;
    }

    if (phase === 'vacuum') {
      this.playVacuumDrop(volumeScale);
      return;
    }

    if (phase === 'release') {
      if (operatorId === 'son_goku' && moveKey === 'kamehameha') {
        this.playKamehameha(2.1, volumeScale);
        this.playGroundRumble(1.3, 0.9, volumeScale);
      } else if (operatorId === 'son_goku') {
        this.playKamehameha(1.85, volumeScale);
        this.playShockwaveImpact(5.5);
      } else if (operatorId === 'saitama') {
        this.playSeriousPunch();
      } else if (operatorId === 'thor_odinson') {
        this.playShazamThunder();
        this.playThorMjolnir();
      } else if (operatorId === 'satoru_gojo') {
        this.playHeroSignature('cosmic', true);
        this.playShockwaveImpact(5.2);
      } else if (operatorId === 'yuji_itadori') {
        this.playZenitsuThunder(true);
        this.playShockwaveImpact(5.4);
      } else if (operatorId === 'silvester_jais') {
        this.playSilvesterOmega('omega');
        this.playShockwaveImpact(5.6);
      } else if (operatorId === 'maxwell_shodron') {
        this.playArcaneNova();
      } else if (operatorId === 'superman') {
        this.playGunshot('kryptonian_strike', true);
        this.playShockwaveImpact(5.0);
      } else if (operatorId === 'king_opm') {
        this.playKingEngine(true);
        this.playKamehameha(1.9, volumeScale);
      } else if (operatorId === 'zenitsu_agatsuma') {
        this.playZenitsuThunder(true);
        this.playShazamThunder();
      } else if (operatorId === 'tanjiro_kamado') {
        this.playTanjiroBreath(true);
        this.playHeroSignature('flame', true);
      } else if (operatorId === 'muzan_kibutsuji') {
        this.playMuzanBlood(true);
        this.playShockwaveImpact(5.4);
      } else if (operatorId === 'rimuru_tempest') {
        this.playRimuruAzathothCollapse();
      } else if (operatorId === 'sung_jinwoo') {
        this.playJinwooDomainDetonation();
      } else if (operatorId === 'naruto_uzumaki') {
        this.playBijuuBombBlast();
      } else if (operatorId === 'monkey_d_luffy') {
        this.playLuffyBajrangImpact();
      } else if (operatorId === 'garou_opm') {
        this.playGarouGammaBlast();
      } else if (operatorId === 'sasuke_uchiha') {
        this.playSasukeIndraArrow();
      } else if (operatorId === 'anos_voldigoad') {
        this.playAnosEgilBlast();
      } else if (operatorId === 'itachi_uchiha') {
        this.playItachiTsukuyomiSeal();
        this.playItachiCrows();
      } else if (operatorId === 'the_flash') {
        this.playFlashSpeed();
        this.playSonicBoom();
      } else if (operatorId === 'green_lantern') {
        this.playLanternConstruct();
        this.playHeroSignature('energy', true);
      } else if (operatorId === 'shazam_champion') {
        this.playShazamThunder();
        this.playShockwaveImpact(5.1);
      } else if (operatorId === 'dre_titan') {
        this.playDreBass(true);
        this.playShockwaveImpact(5.3);
      } else if (operatorId === 'the_truth') {
        this.playTruthChime();
        this.playChronoStasis();
      } else if (operatorId === 'heiliea_valkyrie') {
        this.playHeilieaChord();
        this.playHeroSignature('energy', true);
      } else if (operatorId === 'the_baby') {
        this.playBabyTantrum(true);
        this.playShockwaveImpact(5.2);
      } else if (operatorId === 'spectre_neon') {
        this.playHeroSignature('tech', true);
        this.playShockwaveImpact(4.9);
      } else if (operatorId === 'vanguard_recon') {
        this.playGunshot('orbital_strike', true);
        this.playShockwaveImpact(5.0);
      } else if (operatorId === 'reaper_apex') {
        this.playHeroSignature('shadow', true);
        this.playShockwaveImpact(5.1);
      } else if (operatorId === 'iron_man') {
        this.playThermalOverload(true);
        this.playHeroSignature('tech', true);
      } else if (operatorId === 'spider_man') {
        this.playHeroSignature('energy', true);
        this.playShockwaveImpact(4.8);
      } else if (operatorId === 'doctor_strange') {
        this.playArcaneNova();
        this.playChronoStasis();
      } else if (operatorId === 'scarlet_witch') {
        this.playWitchMagic('fire');
        this.playHeroSignature('cosmic', true);
      } else if (operatorId === 'batman') {
        this.playHeroSignature('shadow', true);
        this.playSonicBoom();
      } else if (operatorId === 'wonder_woman') {
        this.playHeroSignature('energy', true);
        this.playShockwaveImpact(5.2);
      } else if (operatorId === 'aquaman') {
        this.playHeroSignature('water', true);
        this.playShockwaveImpact(5.2);
      } else {
        this.playShockwaveImpact(4.8);
      }
      return;
    }

    if (phase === 'explosion') {
      const expStyle =
        operatorId === 'son_goku' ||
        operatorId === 'superman' ||
        operatorId === 'king_opm' ||
        operatorId === 'tanjiro_kamado' ||
        operatorId === 'naruto_uzumaki' ||
        operatorId === 'iron_man' ||
        operatorId === 'green_lantern' ||
        operatorId === 'spectre_neon' ||
        operatorId === 'wonder_woman'
          ? 'plasma'
          : operatorId === 'thor_odinson' ||
            operatorId === 'yuji_itadori' ||
            operatorId === 'zenitsu_agatsuma' ||
            operatorId === 'the_flash' ||
            operatorId === 'shazam_champion' ||
            operatorId === 'sasuke_uchiha' ||
            operatorId === 'garou_opm'
          ? 'thunder'
          : operatorId === 'satoru_gojo' ||
            operatorId === 'silvester_jais' ||
            operatorId === 'muzan_kibutsuji' ||
            operatorId === 'rimuru_tempest' ||
            operatorId === 'sung_jinwoo' ||
            operatorId === 'itachi_uchiha' ||
            operatorId === 'anos_voldigoad' ||
            operatorId === 'doctor_strange' ||
            operatorId === 'scarlet_witch' ||
            operatorId === 'the_truth' ||
            operatorId === 'reaper_apex'
          ? 'void'
          : 'seismic';
      this.playUltimateExplosion(1.35, expStyle, volumeScale);
    }
  }

  /**
   * Triggers synchronized phased SFX & optional callout/scream voices for the Main Lobby 3D showcase.
   * Safe against browser autoplay locks and obeys mute & lobby showcase audio toggle.
   */
  public playLobbyShowcasePhase(
    operatorId: string,
    phase: 'charge' | 'callout' | 'vacuum' | 'scream_release' | 'explosion',
    moveKey: string = 'super'
  ) {
    if (
      this.isMuted ||
      !this.lobbyShowcaseAudioEnabled ||
      !this.ctx ||
      this.ctx.state !== 'running' ||
      this.currentMusicMode !== 'lobby'
    ) {
      return;
    }
    const scale = 0.65;
    if (phase === 'charge') {
      this.playUltimatePhaseSfx(operatorId, 'charge', moveKey, scale);
    } else if (phase === 'callout') {
      this.playUltimateCalloutVoice(operatorId, moveKey, { volumeScale: 0.78 });
    } else if (phase === 'vacuum') {
      this.playUltimatePhaseSfx(operatorId, 'vacuum', moveKey, scale);
    } else if (phase === 'scream_release') {
      this.playUltimateScreamVoice(operatorId, moveKey, { volumeScale: 0.85 });
      this.playUltimatePhaseSfx(operatorId, 'release', moveKey, scale);
    } else if (phase === 'explosion') {
      this.playUltimatePhaseSfx(operatorId, 'explosion', moveKey, scale);
    }
  }

  public playAwardUnlock() {
    this.init();
    if (!this.ctx || !this.sfxGain) return;
    const now = this.ctx.currentTime;

    const chords = [523.25, 659.25, 783.99, 1046.50]; // C Major arpeggio
    chords.forEach((freq, i) => {
      if (!this.ctx || !this.sfxGain) return;
      const osc = this.ctx.createOscillator();
      const gain = this.ctx.createGain();
      osc.type = 'triangle';
      osc.frequency.setValueAtTime(freq, now + i * 0.08);

      gain.gain.setValueAtTime(0.3, now + i * 0.08);
      gain.gain.exponentialRampToValueAtTime(0.001, now + i * 0.08 + 0.4);

      osc.connect(gain);
      gain.connect(this.sfxGain);
      osc.start(now + i * 0.08);
      osc.stop(now + i * 0.08 + 0.45);
    });
  }

  public playLevelUp() {
    this.init();
    if (!this.ctx || !this.sfxGain) return;
    const now = this.ctx.currentTime;

    const notes = [440, 554.37, 659.25, 880, 1108.73]; // A Major fanfare
    notes.forEach((freq, idx) => {
      if (!this.ctx || !this.sfxGain) return;
      const osc = this.ctx.createOscillator();
      const gain = this.ctx.createGain();
      osc.type = 'square';
      osc.frequency.setValueAtTime(freq, now + idx * 0.07);

      gain.gain.setValueAtTime(0.25, now + idx * 0.07);
      gain.gain.exponentialRampToValueAtTime(0.001, now + idx * 0.07 + 0.35);

      osc.connect(gain);
      gain.connect(this.sfxGain);
      osc.start(now + idx * 0.07);
      osc.stop(now + idx * 0.07 + 0.38);
    });
  }

  // --- Open-Air Environmental Echo Matrix & Kinetic Shockwave SFX ---
  public playShockwaveImpact(magnitude: number = 3.0) {
    this.init();
    if (!this.ctx || !this.sfxGain) return;
    const now = this.ctx.currentTime;
    const clampedMag = Math.max(0.8, Math.min(6.0, magnitude));
    const gainScale = Math.min(1.0, 0.38 + clampedMag * 0.12);

    // 1. Sub-bass atmospheric pressure thump
    const subOsc = this.ctx.createOscillator();
    const subGain = this.ctx.createGain();
    subOsc.type = 'sine';
    subOsc.frequency.setValueAtTime(95 + clampedMag * 8, now);
    subOsc.frequency.exponentialRampToValueAtTime(20, now + 0.55);
    subGain.gain.setValueAtTime(gainScale, now);
    subGain.gain.exponentialRampToValueAtTime(0.001, now + 0.65);
    subOsc.connect(subGain);
    subGain.connect(this.sfxGain);
    subOsc.start(now);
    subOsc.stop(now + 0.68);

    // 2. Open-Air Echo Delay Taps (Environmental Echo Matrix)
    const bufferSize = Math.floor(this.ctx.sampleRate * 0.45);
    const noiseBuf = this.ctx.createBuffer(1, bufferSize, this.ctx.sampleRate);
    const data = noiseBuf.getChannelData(0);
    for (let i = 0; i < bufferSize; i++) {
      data[i] = (Math.random() * 2 - 1) * Math.exp(-i / (this.ctx.sampleRate * 0.16));
    }

    const echoDelays = [0, 0.14, 0.31];
    echoDelays.forEach((delaySec, idx) => {
      if (!this.ctx || !this.sfxGain) return;
      const src = this.ctx.createBufferSource();
      src.buffer = noiseBuf;

      const filter = this.ctx.createBiquadFilter();
      filter.type = 'bandpass';
      filter.frequency.setValueAtTime(620 - idx * 140, now + delaySec);
      filter.Q.value = 1.2;

      const echoGain = this.ctx.createGain();
      echoGain.gain.setValueAtTime((gainScale * 0.55) / (idx + 1), now + delaySec);
      echoGain.gain.exponentialRampToValueAtTime(0.001, now + delaySec + 0.42);

      src.connect(filter);
      filter.connect(echoGain);
      echoGain.connect(this.sfxGain);
      src.start(now + delaySec);
    });
  }

  public playTreeSnap() {
    this.init();
    if (!this.ctx || !this.sfxGain) return;
    const now = this.ctx.currentTime;

    // Sharp timber crack & splintering crunch
    const bufLen = Math.floor(this.ctx.sampleRate * 0.25);
    const buf = this.ctx.createBuffer(1, bufLen, this.ctx.sampleRate);
    const ch = buf.getChannelData(0);
    for (let i = 0; i < bufLen; i++) {
      const env = Math.exp(-i / (this.ctx.sampleRate * 0.05));
      ch[i] = (Math.random() * 2 - 1) * env;
    }

    const noise = this.ctx.createBufferSource();
    noise.buffer = buf;

    const filter = this.ctx.createBiquadFilter();
    filter.type = 'highpass';
    filter.frequency.setValueAtTime(420, now);

    const gain = this.ctx.createGain();
    gain.gain.setValueAtTime(0.55, now);
    gain.gain.exponentialRampToValueAtTime(0.001, now + 0.24);

    noise.connect(filter);
    filter.connect(gain);
    gain.connect(this.sfxGain);
    noise.start(now);
  }

  // --- Superman Signature SFX: Sonic Boom, Super-Breath, Stagger Deflect & Thermal Overload ---
  private thermalHumOsc: OscillatorNode | null = null;
  private thermalScorchOsc: OscillatorNode | null = null;
  private thermalGain: GainNode | null = null;

  public playSonicBoom() {
    this.init();
    if (!this.ctx || !this.sfxGain) return;
    const now = this.ctx.currentTime;

    const sub = this.ctx.createOscillator();
    const sGain = this.ctx.createGain();
    sub.type = 'sine';
    sub.frequency.setValueAtTime(135, now);
    sub.frequency.exponentialRampToValueAtTime(24, now + 0.45);
    sGain.gain.setValueAtTime(0.85, now);
    sGain.gain.exponentialRampToValueAtTime(0.001, now + 0.48);
    sub.connect(sGain);
    sGain.connect(this.sfxGain);
    sub.start(now);
    sub.stop(now + 0.5);

    const bufLen = Math.floor(this.ctx.sampleRate * 0.25);
    const buf = this.ctx.createBuffer(1, bufLen, this.ctx.sampleRate);
    const ch = buf.getChannelData(0);
    for (let i = 0; i < bufLen; i++) {
      ch[i] = (Math.random() * 2 - 1) * Math.exp(-i / (this.ctx.sampleRate * 0.08));
    }
    const noise = this.ctx.createBufferSource();
    noise.buffer = buf;
    const filter = this.ctx.createBiquadFilter();
    filter.type = 'bandpass';
    filter.frequency.setValueAtTime(1600, now);
    filter.frequency.exponentialRampToValueAtTime(280, now + 0.22);
    const nGain = this.ctx.createGain();
    nGain.gain.setValueAtTime(0.65, now);
    nGain.gain.exponentialRampToValueAtTime(0.001, now + 0.24);
    noise.connect(filter);
    filter.connect(nGain);
    nGain.connect(this.sfxGain);
    noise.start(now);
  }

  public playSuperBreath() {
    this.init();
    if (!this.ctx || !this.sfxGain) return;
    const now = this.ctx.currentTime;

    const bufLen = Math.floor(this.ctx.sampleRate * 0.65);
    const buf = this.ctx.createBuffer(1, bufLen, this.ctx.sampleRate);
    const ch = buf.getChannelData(0);
    for (let i = 0; i < bufLen; i++) {
      ch[i] = Math.random() * 2 - 1;
    }
    const noise = this.ctx.createBufferSource();
    noise.buffer = buf;

    const filter = this.ctx.createBiquadFilter();
    filter.type = 'bandpass';
    filter.frequency.setValueAtTime(2200, now);
    filter.frequency.exponentialRampToValueAtTime(520, now + 0.6);
    filter.Q.value = 1.6;

    const gain = this.ctx.createGain();
    gain.gain.setValueAtTime(0.05, now);
    gain.gain.linearRampToValueAtTime(0.75, now + 0.08);
    gain.gain.exponentialRampToValueAtTime(0.001, now + 0.64);

    noise.connect(filter);
    filter.connect(gain);
    gain.connect(this.sfxGain);
    noise.start(now);
    noise.stop(now + 0.65);

    // Sub-zero crystalline harmonic
    const ice = this.ctx.createOscillator();
    const iceGain = this.ctx.createGain();
    ice.type = 'sine';
    ice.frequency.setValueAtTime(1480, now);
    ice.frequency.exponentialRampToValueAtTime(880, now + 0.45);
    iceGain.gain.setValueAtTime(0.22, now);
    iceGain.gain.exponentialRampToValueAtTime(0.001, now + 0.48);
    ice.connect(iceGain);
    iceGain.connect(this.sfxGain);
    ice.start(now);
    ice.stop(now + 0.5);
  }

  public playStaggerDeflect() {
    this.init();
    if (!this.ctx || !this.sfxGain) return;
    const now = this.ctx.currentTime;

    const osc = this.ctx.createOscillator();
    const gain = this.ctx.createGain();
    osc.type = 'triangle';
    osc.frequency.setValueAtTime(1650 + Math.random() * 250, now);
    osc.frequency.exponentialRampToValueAtTime(720, now + 0.09);
    gain.gain.setValueAtTime(0.22, now);
    gain.gain.exponentialRampToValueAtTime(0.001, now + 0.1);
    osc.connect(gain);
    gain.connect(this.sfxGain);
    osc.start(now);
    osc.stop(now + 0.11);
  }

  public playThermalOverload(active: boolean) {
    this.init();
    if (!this.ctx || !this.sfxGain) return;
    const now = this.ctx.currentTime;

    if (active) {
      if (this.thermalHumOsc) return;
      this.thermalGain = this.ctx.createGain();
      this.thermalGain.gain.setValueAtTime(0.02, now);
      this.thermalGain.gain.linearRampToValueAtTime(0.55, now + 0.28);
      this.thermalGain.connect(this.sfxGain);

      // Deep low-frequency sub hum
      this.thermalHumOsc = this.ctx.createOscillator();
      this.thermalHumOsc.type = 'sine';
      this.thermalHumOsc.frequency.setValueAtTime(68, now);
      this.thermalHumOsc.frequency.linearRampToValueAtTime(92, now + 0.45);
      this.thermalHumOsc.connect(this.thermalGain);
      this.thermalHumOsc.start(now);

      // Roaring plasma scorch harmonic
      this.thermalScorchOsc = this.ctx.createOscillator();
      this.thermalScorchOsc.type = 'sawtooth';
      const lp = this.ctx.createBiquadFilter();
      lp.type = 'lowpass';
      lp.frequency.setValueAtTime(420, now);
      lp.frequency.linearRampToValueAtTime(1850, now + 0.5);
      this.thermalScorchOsc.frequency.setValueAtTime(140, now);
      this.thermalScorchOsc.frequency.linearRampToValueAtTime(215, now + 0.45);
      this.thermalScorchOsc.connect(lp);
      lp.connect(this.thermalGain);
      this.thermalScorchOsc.start(now);
    } else {
      if (this.thermalGain && this.ctx) {
        this.thermalGain.gain.exponentialRampToValueAtTime(0.001, now + 0.18);
      }
      try {
        this.thermalHumOsc?.stop(now + 0.2);
        this.thermalScorchOsc?.stop(now + 0.2);
      } catch {
        // Ignored
      }
      this.thermalHumOsc = null;
      this.thermalScorchOsc = null;
      this.thermalGain = null;
    }
  }

  public playWitchMagic(element: 'fire' | 'water') {
    this.init();
    if (!this.ctx || !this.sfxGain) return;
    const now = this.ctx.currentTime;

    if (element === 'fire') {
      // Crackling flame blast + deep fireball whoosh
      const dur = 0.42;
      const buf = this.ctx.createBuffer(1, Math.floor(this.ctx.sampleRate * dur), this.ctx.sampleRate);
      const data = buf.getChannelData(0);
      for (let i = 0; i < data.length; i++) {
        data[i] = (Math.random() * 2 - 1) * (Math.random() > 0.85 ? 1.4 : 0.7);
      }
      const noise = this.ctx.createBufferSource();
      noise.buffer = buf;
      const bp = this.ctx.createBiquadFilter();
      bp.type = 'bandpass';
      bp.frequency.setValueAtTime(920, now);
      bp.frequency.exponentialRampToValueAtTime(240, now + dur);
      bp.Q.value = 1.6;
      const gain = this.ctx.createGain();
      gain.gain.setValueAtTime(0.65, now);
      gain.gain.exponentialRampToValueAtTime(0.001, now + dur);
      noise.connect(bp);
      bp.connect(gain);
      gain.connect(this.sfxGain);
      noise.start(now);
      noise.stop(now + dur);

      const core = this.ctx.createOscillator();
      const cGain = this.ctx.createGain();
      core.type = 'sawtooth';
      core.frequency.setValueAtTime(280, now);
      core.frequency.exponentialRampToValueAtTime(70, now + 0.32);
      cGain.gain.setValueAtTime(0.32, now);
      cGain.gain.exponentialRampToValueAtTime(0.001, now + 0.34);
      core.connect(cGain);
      cGain.connect(this.sfxGain);
      core.start(now);
      core.stop(now + 0.35);
    } else {
      // Bubbling tidal surge + shimmering water rush
      const dur = 0.46;
      const buf = this.ctx.createBuffer(1, Math.floor(this.ctx.sampleRate * dur), this.ctx.sampleRate);
      const data = buf.getChannelData(0);
      for (let i = 0; i < data.length; i++) {
        data[i] = Math.random() * 2 - 1;
      }
      const noise = this.ctx.createBufferSource();
      noise.buffer = buf;
      const lp = this.ctx.createBiquadFilter();
      lp.type = 'bandpass';
      lp.frequency.setValueAtTime(480, now);
      lp.frequency.linearRampToValueAtTime(1600, now + 0.2);
      lp.frequency.exponentialRampToValueAtTime(420, now + dur);
      lp.Q.value = 2.4;
      const gain = this.ctx.createGain();
      gain.gain.setValueAtTime(0.08, now);
      gain.gain.linearRampToValueAtTime(0.62, now + 0.08);
      gain.gain.exponentialRampToValueAtTime(0.001, now + dur);
      noise.connect(lp);
      lp.connect(gain);
      gain.connect(this.sfxGain);
      noise.start(now);
      noise.stop(now + dur);

      const chime = this.ctx.createOscillator();
      const chGain = this.ctx.createGain();
      chime.type = 'sine';
      chime.frequency.setValueAtTime(620, now);
      chime.frequency.exponentialRampToValueAtTime(1180, now + 0.25);
      chGain.gain.setValueAtTime(0.24, now);
      chGain.gain.exponentialRampToValueAtTime(0.001, now + 0.28);
      chime.connect(chGain);
      chGain.connect(this.sfxGain);
      chime.start(now);
      chime.stop(now + 0.3);
    }
  }

  // --- Maxwell Shodron Arcane Magic SFX ---
  public playArcaneBlink() {
    this.init();
    if (!this.ctx || !this.sfxGain) return;
    const now = this.ctx.currentTime;

    [523.25, 783.99, 1318.5].forEach((freq, idx) => {
      if (!this.ctx || !this.sfxGain) return;
      const osc = this.ctx.createOscillator();
      const gain = this.ctx.createGain();
      osc.type = 'sine';
      osc.frequency.setValueAtTime(freq, now + idx * 0.03);
      osc.frequency.exponentialRampToValueAtTime(freq * 1.45, now + idx * 0.03 + 0.16);
      gain.gain.setValueAtTime(0.28, now + idx * 0.03);
      gain.gain.exponentialRampToValueAtTime(0.001, now + idx * 0.03 + 0.18);
      osc.connect(gain);
      gain.connect(this.sfxGain);
      osc.start(now + idx * 0.03);
      osc.stop(now + idx * 0.03 + 0.2);
    });
  }

  public playChronoStasis() {
    this.init();
    if (!this.ctx || !this.sfxGain) return;
    const now = this.ctx.currentTime;

    const sub = this.ctx.createOscillator();
    const sGain = this.ctx.createGain();
    sub.type = 'sine';
    sub.frequency.setValueAtTime(220, now);
    sub.frequency.exponentialRampToValueAtTime(36, now + 0.55);
    sGain.gain.setValueAtTime(0.75, now);
    sGain.gain.exponentialRampToValueAtTime(0.001, now + 0.6);
    sub.connect(sGain);
    sGain.connect(this.sfxGain);
    sub.start(now);
    sub.stop(now + 0.62);

    [1568, 1175, 880].forEach((freq, i) => {
      if (!this.ctx || !this.sfxGain) return;
      const chime = this.ctx.createOscillator();
      const cGain = this.ctx.createGain();
      chime.type = 'triangle';
      chime.frequency.setValueAtTime(freq, now + i * 0.05);
      cGain.gain.setValueAtTime(0.22, now + i * 0.05);
      cGain.gain.exponentialRampToValueAtTime(0.001, now + i * 0.05 + 0.35);
      chime.connect(cGain);
      cGain.connect(this.sfxGain);
      chime.start(now + i * 0.05);
      chime.stop(now + i * 0.05 + 0.38);
    });
  }

  public playAetherBarrier() {
    this.init();
    if (!this.ctx || !this.sfxGain) return;
    const now = this.ctx.currentTime;

    [392, 587.33, 783.99].forEach((freq, i) => {
      if (!this.ctx || !this.sfxGain) return;
      const osc = this.ctx.createOscillator();
      const gain = this.ctx.createGain();
      osc.type = 'sine';
      osc.frequency.setValueAtTime(freq, now + i * 0.04);
      gain.gain.setValueAtTime(0.26, now + i * 0.04);
      gain.gain.exponentialRampToValueAtTime(0.001, now + i * 0.04 + 0.32);
      osc.connect(gain);
      gain.connect(this.sfxGain);
      osc.start(now + i * 0.04);
      osc.stop(now + i * 0.04 + 0.34);
    });
  }

  public playArcaneNova() {
    this.init();
    if (!this.ctx || !this.sfxGain) return;
    const now = this.ctx.currentTime;

    const sub = this.ctx.createOscillator();
    const sGain = this.ctx.createGain();
    sub.type = 'sine';
    sub.frequency.setValueAtTime(110, now);
    sub.frequency.exponentialRampToValueAtTime(18, now + 1.1);
    sGain.gain.setValueAtTime(0.95, now);
    sGain.gain.exponentialRampToValueAtTime(0.001, now + 1.25);
    sub.connect(sGain);
    sGain.connect(this.sfxGain);
    sub.start(now);
    sub.stop(now + 1.3);

    const chord = [440, 659.25, 880, 1318.5];
    chord.forEach((freq, i) => {
      if (!this.ctx || !this.sfxGain) return;
      const osc = this.ctx.createOscillator();
      const gain = this.ctx.createGain();
      osc.type = 'sawtooth';
      osc.frequency.setValueAtTime(freq * 0.5, now);
      osc.frequency.exponentialRampToValueAtTime(freq, now + 0.35);
      gain.gain.setValueAtTime(0.18, now + i * 0.03);
      gain.gain.exponentialRampToValueAtTime(0.001, now + 0.85);
      osc.connect(gain);
      gain.connect(this.sfxGain);
      osc.start(now);
      osc.stop(now + 0.9);
    });
  }

  public playElementTransmission(element: 'arcane' | 'fire' | 'lightning' | 'frost' | 'void') {
    this.init();
    if (!this.ctx || !this.sfxGain) return;
    const now = this.ctx.currentTime;

    if (element === 'fire') {
      // Blazing ignition roar + ascending ember flare
      const osc = this.ctx.createOscillator();
      const gain = this.ctx.createGain();
      osc.type = 'sawtooth';
      osc.frequency.setValueAtTime(140, now);
      osc.frequency.exponentialRampToValueAtTime(420, now + 0.25);
      osc.frequency.exponentialRampToValueAtTime(95, now + 0.55);
      gain.gain.setValueAtTime(0.45, now);
      gain.gain.exponentialRampToValueAtTime(0.001, now + 0.58);
      osc.connect(gain);
      gain.connect(this.sfxGain);
      osc.start(now);
      osc.stop(now + 0.6);
      this.playWitchMagic('fire');
    } else if (element === 'lightning') {
      // High-voltage electric snap & rapid storm surge
      [980, 1480, 2120, 3100].forEach((freq, idx) => {
        if (!this.ctx || !this.sfxGain) return;
        const osc = this.ctx.createOscillator();
        const gain = this.ctx.createGain();
        osc.type = 'square';
        osc.frequency.setValueAtTime(freq, now + idx * 0.035);
        osc.frequency.exponentialRampToValueAtTime(freq * 0.45, now + idx * 0.035 + 0.14);
        gain.gain.setValueAtTime(0.24, now + idx * 0.035);
        gain.gain.exponentialRampToValueAtTime(0.001, now + idx * 0.035 + 0.16);
        osc.connect(gain);
        gain.connect(this.sfxGain);
        osc.start(now + idx * 0.035);
        osc.stop(now + idx * 0.035 + 0.18);
      });
    } else if (element === 'frost') {
      // Crystalline ice shimmer chime
      [1046.5, 1318.5, 1567.98, 2093].forEach((freq, idx) => {
        if (!this.ctx || !this.sfxGain) return;
        const osc = this.ctx.createOscillator();
        const gain = this.ctx.createGain();
        osc.type = 'sine';
        osc.frequency.setValueAtTime(freq, now + idx * 0.045);
        gain.gain.setValueAtTime(0.24, now + idx * 0.045);
        gain.gain.exponentialRampToValueAtTime(0.001, now + idx * 0.045 + 0.42);
        osc.connect(gain);
        gain.connect(this.sfxGain);
        osc.start(now + idx * 0.045);
        osc.stop(now + idx * 0.045 + 0.45);
      });
    } else if (element === 'void') {
      // Deep gravitational eclipse pulse
      const sub = this.ctx.createOscillator();
      const sGain = this.ctx.createGain();
      sub.type = 'triangle';
      sub.frequency.setValueAtTime(160, now);
      sub.frequency.exponentialRampToValueAtTime(34, now + 0.65);
      sGain.gain.setValueAtTime(0.75, now);
      sGain.gain.exponentialRampToValueAtTime(0.001, now + 0.68);
      sub.connect(sGain);
      sGain.connect(this.sfxGain);
      sub.start(now);
      sub.stop(now + 0.7);
    } else {
      // Arcane celestial chime arpeggio
      [523.25, 659.25, 783.99, 1046.5].forEach((freq, idx) => {
        if (!this.ctx || !this.sfxGain) return;
        const osc = this.ctx.createOscillator();
        const gain = this.ctx.createGain();
        osc.type = 'triangle';
        osc.frequency.setValueAtTime(freq, now + idx * 0.04);
        gain.gain.setValueAtTime(0.25, now + idx * 0.04);
        gain.gain.exponentialRampToValueAtTime(0.001, now + idx * 0.04 + 0.35);
        osc.connect(gain);
        gain.connect(this.sfxGain);
        osc.start(now + idx * 0.04);
        osc.stop(now + idx * 0.04 + 0.38);
      });
    }
  }

  public playKingEngine(heavy = false) {
    this.init();
    if (!this.ctx || !this.sfxGain) return;
    const now = this.ctx.currentTime;
    // Double low-frequency intimidating heartbeat thump ("DO-THUMP DO-THUMP")
    [0, 0.18].forEach(offset => {
      if (!this.ctx || !this.sfxGain) return;
      const sub = this.ctx.createOscillator();
      const gain = this.ctx.createGain();
      sub.type = 'sine';
      sub.frequency.setValueAtTime(heavy ? 115 : 88, now + offset);
      sub.frequency.exponentialRampToValueAtTime(28, now + offset + 0.16);
      gain.gain.setValueAtTime(heavy ? 0.95 : 0.78, now + offset);
      gain.gain.exponentialRampToValueAtTime(0.001, now + offset + 0.17);
      sub.connect(gain);
      gain.connect(this.sfxGain);
      sub.start(now + offset);
      sub.stop(now + offset + 0.18);
    });
  }

  public playFlashSpeed() {
    this.init();
    if (!this.ctx || !this.sfxGain) return;
    const now = this.ctx.currentTime;
    const osc = this.ctx.createOscillator();
    const gain = this.ctx.createGain();
    osc.type = 'sawtooth';
    osc.frequency.setValueAtTime(380, now);
    osc.frequency.exponentialRampToValueAtTime(2400, now + 0.16);
    osc.frequency.exponentialRampToValueAtTime(160, now + 0.38);
    gain.gain.setValueAtTime(0.45, now);
    gain.gain.exponentialRampToValueAtTime(0.001, now + 0.4);
    osc.connect(gain);
    gain.connect(this.sfxGain);
    osc.start(now);
    osc.stop(now + 0.42);
  }

  public playLanternConstruct() {
    this.init();
    if (!this.ctx || !this.sfxGain) return;
    const now = this.ctx.currentTime;
    [523.25, 783.99, 1046.5].forEach((freq, idx) => {
      if (!this.ctx || !this.sfxGain) return;
      const osc = this.ctx.createOscillator();
      const gain = this.ctx.createGain();
      osc.type = 'triangle';
      osc.frequency.setValueAtTime(freq, now + idx * 0.03);
      gain.gain.setValueAtTime(0.28, now + idx * 0.03);
      gain.gain.exponentialRampToValueAtTime(0.001, now + idx * 0.03 + 0.34);
      osc.connect(gain);
      gain.connect(this.sfxGain);
      osc.start(now + idx * 0.03);
      osc.stop(now + idx * 0.03 + 0.36);
    });
  }

  public playShazamThunder() {
    this.init();
    if (!this.ctx || !this.sfxGain) return;
    const now = this.ctx.currentTime;
    const sub = this.ctx.createOscillator();
    const sGain = this.ctx.createGain();
    sub.type = 'sine';
    sub.frequency.setValueAtTime(150, now);
    sub.frequency.exponentialRampToValueAtTime(22, now + 0.72);
    sGain.gain.setValueAtTime(0.95, now);
    sGain.gain.exponentialRampToValueAtTime(0.001, now + 0.78);
    sub.connect(sGain);
    sGain.connect(this.sfxGain);
    sub.start(now);
    sub.stop(now + 0.8);

    const crack = this.ctx.createOscillator();
    const cGain = this.ctx.createGain();
    crack.type = 'sawtooth';
    crack.frequency.setValueAtTime(2200, now);
    crack.frequency.exponentialRampToValueAtTime(120, now + 0.32);
    cGain.gain.setValueAtTime(0.5, now);
    cGain.gain.exponentialRampToValueAtTime(0.001, now + 0.35);
    crack.connect(cGain);
    cGain.connect(this.sfxGain);
    crack.start(now);
    crack.stop(now + 0.36);
  }

  public playThorMjolnir() {
    this.init();
    if (!this.ctx || !this.sfxGain) return;
    const now = this.ctx.currentTime;
    const bell = this.ctx.createOscillator();
    const bGain = this.ctx.createGain();
    bell.type = 'triangle';
    bell.frequency.setValueAtTime(420, now);
    bell.frequency.exponentialRampToValueAtTime(185, now + 0.25);
    bGain.gain.setValueAtTime(0.55, now);
    bGain.gain.exponentialRampToValueAtTime(0.001, now + 0.28);
    bell.connect(bGain);
    bGain.connect(this.sfxGain);
    bell.start(now);
    bell.stop(now + 0.3);

    const boom = this.ctx.createOscillator();
    const g2 = this.ctx.createGain();
    boom.type = 'sine';
    boom.frequency.setValueAtTime(110, now);
    boom.frequency.exponentialRampToValueAtTime(24, now + 0.42);
    g2.gain.setValueAtTime(0.85, now);
    g2.gain.exponentialRampToValueAtTime(0.001, now + 0.45);
    boom.connect(g2);
    g2.connect(this.sfxGain);
    boom.start(now);
    boom.stop(now + 0.47);
  }

  public playSilvesterOmega(kind: string = 'apocalypse') {
    this.init();
    if (!this.ctx || !this.sfxGain) return;
    const now = this.ctx.currentTime;

    if (kind === 'singularity' || kind === 'time') {
      const sub = this.ctx.createOscillator();
      const gain = this.ctx.createGain();
      sub.type = 'sine';
      sub.frequency.setValueAtTime(kind === 'time' ? 420 : 220, now);
      sub.frequency.exponentialRampToValueAtTime(26, now + 0.65);
      gain.gain.setValueAtTime(0.9, now);
      gain.gain.exponentialRampToValueAtTime(0.001, now + 0.68);
      sub.connect(gain);
      gain.connect(this.sfxGain);
      sub.start(now);
      sub.stop(now + 0.7);
      return;
    }

    if (kind === 'drain' || kind === 'cloak' || kind === 'warp') {
      [392, 523.25, 659.25, 987.77].forEach((freq, idx) => {
        if (!this.ctx || !this.sfxGain) return;
        const osc = this.ctx.createOscillator();
        const gain = this.ctx.createGain();
        osc.type = 'sine';
        osc.frequency.setValueAtTime(freq, now + idx * 0.04);
        gain.gain.setValueAtTime(0.28, now + idx * 0.04);
        gain.gain.exponentialRampToValueAtTime(0.001, now + idx * 0.04 + 0.35);
        osc.connect(gain);
        gain.connect(this.sfxGain);
        osc.start(now + idx * 0.04);
        osc.stop(now + idx * 0.04 + 0.38);
      });
      return;
    }

    const chord =
      kind === 'roar'
        ? [261.63, 392.0, 523.25]
        : kind === 'ice'
        ? [587.33, 880.0, 1174.66]
        : kind === 'fire' || kind === 'thunder'
        ? [196.0, 293.66, 587.33]
        : [130.81, 261.63, 392.0, 523.25, 783.99];
    chord.forEach((freq, idx) => {
      if (!this.ctx || !this.sfxGain) return;
      const osc = this.ctx.createOscillator();
      const gain = this.ctx.createGain();
      osc.type = idx === 0 ? 'sawtooth' : 'triangle';
      osc.frequency.setValueAtTime(freq, now);
      osc.frequency.exponentialRampToValueAtTime(freq * 0.75, now + 0.6);
      gain.gain.setValueAtTime(0.32, now);
      gain.gain.exponentialRampToValueAtTime(0.001, now + 0.65);
      osc.connect(gain);
      gain.connect(this.sfxGain);
      osc.start(now);
      osc.stop(now + 0.68);
    });
  }

  public playDreBass(heavy = false) {
    this.init();
    if (!this.ctx || !this.sfxGain) return;
    const now = this.ctx.currentTime;
    const osc = this.ctx.createOscillator();
    const gain = this.ctx.createGain();
    osc.type = 'sine';
    osc.frequency.setValueAtTime(heavy ? 125 : 165, now);
    osc.frequency.exponentialRampToValueAtTime(28, now + (heavy ? 0.45 : 0.16));
    gain.gain.setValueAtTime(heavy ? 0.95 : 0.62, now);
    gain.gain.exponentialRampToValueAtTime(0.001, now + (heavy ? 0.48 : 0.18));
    osc.connect(gain);
    gain.connect(this.sfxGain);
    osc.start(now);
    osc.stop(now + (heavy ? 0.5 : 0.19));
  }

  public playTruthChime() {
    this.init();
    if (!this.ctx || !this.sfxGain) return;
    const now = this.ctx.currentTime;
    [440, 659.25, 880, 1318.5].forEach((freq, idx) => {
      if (!this.ctx || !this.sfxGain) return;
      const osc = this.ctx.createOscillator();
      const gain = this.ctx.createGain();
      osc.type = 'sine';
      osc.frequency.setValueAtTime(freq, now + idx * 0.035);
      gain.gain.setValueAtTime(0.28, now + idx * 0.035);
      gain.gain.exponentialRampToValueAtTime(0.001, now + idx * 0.035 + 0.45);
      osc.connect(gain);
      gain.connect(this.sfxGain);
      osc.start(now + idx * 0.035);
      osc.stop(now + idx * 0.035 + 0.48);
    });
  }

  public playHeilieaChord() {
    this.init();
    if (!this.ctx || !this.sfxGain) return;
    const now = this.ctx.currentTime;
    [523.25, 659.25, 783.99, 1046.5, 1318.5].forEach((freq, idx) => {
      if (!this.ctx || !this.sfxGain) return;
      const osc = this.ctx.createOscillator();
      const gain = this.ctx.createGain();
      osc.type = 'triangle';
      osc.frequency.setValueAtTime(freq, now + idx * 0.03);
      gain.gain.setValueAtTime(0.26, now + idx * 0.03);
      gain.gain.exponentialRampToValueAtTime(0.001, now + idx * 0.03 + 0.42);
      osc.connect(gain);
      gain.connect(this.sfxGain);
      osc.start(now + idx * 0.03);
      osc.stop(now + idx * 0.03 + 0.45);
    });
  }

  public playBabyTantrum(heavy = false) {
    this.init();
    if (!this.ctx || !this.sfxGain) return;
    const now = this.ctx.currentTime;
    const osc = this.ctx.createOscillator();
    const gain = this.ctx.createGain();
    osc.type = heavy ? 'sawtooth' : 'triangle';
    osc.frequency.setValueAtTime(heavy ? 680 : 920, now);
    osc.frequency.exponentialRampToValueAtTime(heavy ? 140 : 420, now + (heavy ? 0.42 : 0.12));
    gain.gain.setValueAtTime(heavy ? 0.65 : 0.35, now);
    gain.gain.exponentialRampToValueAtTime(0.001, now + (heavy ? 0.46 : 0.13));
    osc.connect(gain);
    gain.connect(this.sfxGain);
    osc.start(now);
    osc.stop(now + (heavy ? 0.48 : 0.14));
  }

  public playZenitsuThunder(heavy = false) {
    this.init();
    if (!this.ctx || !this.sfxGain) return;
    const now = this.ctx.currentTime;
    const snap = this.ctx.createOscillator();
    const sGain = this.ctx.createGain();
    snap.type = 'sawtooth';
    snap.frequency.setValueAtTime(heavy ? 2600 : 1750, now);
    snap.frequency.exponentialRampToValueAtTime(140, now + (heavy ? 0.32 : 0.12));
    sGain.gain.setValueAtTime(heavy ? 0.88 : 0.45, now);
    sGain.gain.exponentialRampToValueAtTime(0.001, now + (heavy ? 0.35 : 0.13));
    snap.connect(sGain);
    sGain.connect(this.sfxGain);
    snap.start(now);
    snap.stop(now + (heavy ? 0.36 : 0.14));

    if (heavy) {
      // Metallic katana draw shimmer resonance
      const ring = this.ctx.createOscillator();
      const rGain = this.ctx.createGain();
      ring.type = 'sine';
      ring.frequency.setValueAtTime(3200, now);
      ring.frequency.exponentialRampToValueAtTime(1800, now + 0.45);
      rGain.gain.setValueAtTime(0.38, now);
      rGain.gain.exponentialRampToValueAtTime(0.001, now + 0.5);
      ring.connect(rGain);
      rGain.connect(this.sfxGain);
      ring.start(now);
      ring.stop(now + 0.52);

      const rumble = this.ctx.createOscillator();
      const mGain = this.ctx.createGain();
      rumble.type = 'sine';
      rumble.frequency.setValueAtTime(140, now + 0.03);
      rumble.frequency.exponentialRampToValueAtTime(24, now + 0.65);
      mGain.gain.setValueAtTime(0.95, now + 0.03);
      mGain.gain.exponentialRampToValueAtTime(0.001, now + 0.68);
      rumble.connect(mGain);
      mGain.connect(this.sfxGain);
      rumble.start(now + 0.03);
      rumble.stop(now + 0.7);
    }
  }

  /**
   * Zenitsu Setup Audio: Low rising static hum + sharp inhale ("Tsu...")
   */
  public playZenitsuBreathInhale() {
    this.init();
    if (!this.ctx || !this.sfxGain) return;
    const now = this.ctx.currentTime;

    // 1. Low rising static hum
    const hum = this.ctx.createOscillator();
    const humGain = this.ctx.createGain();
    hum.type = 'sawtooth';
    hum.frequency.setValueAtTime(75, now);
    hum.frequency.exponentialRampToValueAtTime(260, now + 1.25);
    const filter = this.ctx.createBiquadFilter();
    filter.type = 'lowpass';
    filter.frequency.setValueAtTime(350, now);
    filter.frequency.exponentialRampToValueAtTime(1400, now + 1.25);
    humGain.gain.setValueAtTime(0.01, now);
    humGain.gain.linearRampToValueAtTime(0.24, now + 0.9);
    humGain.gain.exponentialRampToValueAtTime(0.001, now + 1.35);
    hum.connect(filter);
    filter.connect(humGain);
    humGain.connect(this.sfxGain);
    hum.start(now);
    hum.stop(now + 1.4);

    // 2. Faint sharp inhale breath sound ("Tsu...")
    const noise = this.ctx.createBufferSource();
    if (this.noiseDrumBuffer) {
      noise.buffer = this.noiseDrumBuffer;
      const bp = this.ctx.createBiquadFilter();
      bp.type = 'bandpass';
      bp.frequency.setValueAtTime(2200, now + 0.25);
      bp.frequency.exponentialRampToValueAtTime(3600, now + 0.95);
      bp.Q.value = 3.5;
      const nGain = this.ctx.createGain();
      nGain.gain.setValueAtTime(0.001, now + 0.25);
      nGain.gain.linearRampToValueAtTime(0.32, now + 0.85);
      nGain.gain.exponentialRampToValueAtTime(0.001, now + 1.15);
      noise.connect(bp);
      bp.connect(nGain);
      nGain.connect(this.sfxGain);
      noise.start(now + 0.25);
      noise.stop(now + 1.2);
    }
  }

  /**
   * Zenitsu Trigger: Right thumb flicks the sword guard (tsuba) up — sharp metallic "click!"
   */
  public playKatanaThumbClick() {
    this.init();
    if (!this.ctx || !this.sfxGain) return;
    const now = this.ctx.currentTime;

    const osc = this.ctx.createOscillator();
    const gain = this.ctx.createGain();
    osc.type = 'triangle';
    osc.frequency.setValueAtTime(4200, now);
    osc.frequency.exponentialRampToValueAtTime(1900, now + 0.05);
    gain.gain.setValueAtTime(0.75, now);
    gain.gain.exponentialRampToValueAtTime(0.001, now + 0.06);
    osc.connect(gain);
    gain.connect(this.sfxGain);
    osc.start(now);
    osc.stop(now + 0.07);

    // Subtle wooden/metallic scabbard notch transient
    const transient = this.ctx.createOscillator();
    const tGain = this.ctx.createGain();
    transient.type = 'square';
    transient.frequency.setValueAtTime(1250, now);
    transient.frequency.exponentialRampToValueAtTime(450, now + 0.035);
    tGain.gain.setValueAtTime(0.48, now);
    tGain.gain.exponentialRampToValueAtTime(0.001, now + 0.04);
    transient.connect(tGain);
    tGain.connect(this.sfxGain);
    transient.start(now);
    transient.stop(now + 0.045);
  }

  /**
   * Zenitsu Aftermath: Katana smoothly slides back into scabbard ("shiiing... clack!")
   */
  public playKatanaResheath() {
    this.init();
    if (!this.ctx || !this.sfxGain) return;
    const now = this.ctx.currentTime;

    // 1. Sliding friction ring ("shiiing")
    const slide = this.ctx.createOscillator();
    const sGain = this.ctx.createGain();
    slide.type = 'sine';
    slide.frequency.setValueAtTime(2600, now);
    slide.frequency.exponentialRampToValueAtTime(1800, now + 0.28);
    sGain.gain.setValueAtTime(0.01, now);
    sGain.gain.linearRampToValueAtTime(0.28, now + 0.14);
    sGain.gain.exponentialRampToValueAtTime(0.001, now + 0.32);
    slide.connect(sGain);
    sGain.connect(this.sfxGain);
    slide.start(now);
    slide.stop(now + 0.35);

    // 2. Lock click ("clack!") when hilt hits the scabbard mouth at +0.28s
    const lock = this.ctx.createOscillator();
    const lGain = this.ctx.createGain();
    lock.type = 'sawtooth';
    lock.frequency.setValueAtTime(2800, now + 0.28);
    lock.frequency.exponentialRampToValueAtTime(650, now + 0.34);
    lGain.gain.setValueAtTime(0.82, now + 0.28);
    lGain.gain.exponentialRampToValueAtTime(0.001, now + 0.35);
    lock.connect(lGain);
    lGain.connect(this.sfxGain);
    lock.start(now + 0.28);
    lock.stop(now + 0.36);

    const sub = this.ctx.createOscillator();
    const subGain = this.ctx.createGain();
    sub.type = 'triangle';
    sub.frequency.setValueAtTime(420, now + 0.28);
    sub.frequency.exponentialRampToValueAtTime(95, now + 0.36);
    subGain.gain.setValueAtTime(0.65, now + 0.28);
    subGain.gain.exponentialRampToValueAtTime(0.001, now + 0.38);
    sub.connect(subGain);
    subGain.connect(this.sfxGain);
    sub.start(now + 0.28);
    sub.stop(now + 0.39);
  }

  /**
   * Zenitsu Overdrive Charge: Deep booming heartbeat synced with a rising metallic screech of electricity overloading.
   */
  public playZenitsuOverdriveCharge() {
    this.init();
    if (!this.ctx || !this.sfxGain) return;
    const now = this.ctx.currentTime;

    // 1. Deep booming heartbeat (double thump: lub-dub pulse at t=0 and t=0.38)
    [0, 0.38].forEach((offset, idx) => {
      if (!this.ctx || !this.sfxGain) return;
      const t = now + offset;
      const sub = this.ctx.createOscillator();
      const sGain = this.ctx.createGain();
      sub.type = 'sine';
      sub.frequency.setValueAtTime(idx === 0 ? 64 : 54, t);
      sub.frequency.exponentialRampToValueAtTime(26, t + 0.32);
      sGain.gain.setValueAtTime(0.01, t);
      sGain.gain.linearRampToValueAtTime(0.85, t + 0.04);
      sGain.gain.exponentialRampToValueAtTime(0.001, t + 0.35);
      sub.connect(sGain);
      sGain.connect(this.sfxGain);
      sub.start(t);
      sub.stop(t + 0.38);
    });

    // 2. Rising metallic screech of electricity overloading (FM Synthesis climbing from 480Hz to 3400Hz)
    const carrier = this.ctx.createOscillator();
    const modulator = this.ctx.createOscillator();
    const modGain = this.ctx.createGain();
    const carGain = this.ctx.createGain();
    const bandpass = this.ctx.createBiquadFilter();

    carrier.type = 'sawtooth';
    carrier.frequency.setValueAtTime(480, now + 0.2);
    carrier.frequency.exponentialRampToValueAtTime(3400, now + 2.5);

    modulator.type = 'sine';
    modulator.frequency.setValueAtTime(115, now + 0.2);
    modulator.frequency.linearRampToValueAtTime(240, now + 2.5);

    modGain.gain.setValueAtTime(160, now + 0.2);
    modGain.gain.linearRampToValueAtTime(850, now + 2.5);

    modulator.connect(carrier.frequency);

    bandpass.type = 'bandpass';
    bandpass.frequency.setValueAtTime(800, now + 0.2);
    bandpass.frequency.exponentialRampToValueAtTime(3600, now + 2.5);
    bandpass.Q.value = 4.2;

    carGain.gain.setValueAtTime(0.01, now + 0.2);
    carGain.gain.linearRampToValueAtTime(0.42, now + 1.6);
    carGain.gain.linearRampToValueAtTime(0.72, now + 2.45);
    carGain.gain.exponentialRampToValueAtTime(0.001, now + 2.68);

    carrier.connect(bandpass);
    bandpass.connect(carGain);
    carGain.connect(this.sfxGain);

    modulator.start(now + 0.2);
    carrier.start(now + 0.2);
    modulator.stop(now + 2.7);
    carrier.stop(now + 2.7);
  }

  /**
   * Zenitsu Godspeed Detonation: Bass-heavy sonic boom + thunderclap + tinnitus ringing silence.
   */
  public playGodspeedSonicBoom() {
    this.init();
    if (!this.ctx || !this.sfxGain) return;
    const now = this.ctx.currentTime;

    // 1. Bass-heavy sonic boom (sub-bass drop 56Hz -> 16Hz)
    const sub = this.ctx.createOscillator();
    const sGain = this.ctx.createGain();
    sub.type = 'sine';
    sub.frequency.setValueAtTime(56, now);
    sub.frequency.exponentialRampToValueAtTime(16, now + 0.65);
    sGain.gain.setValueAtTime(0.98, now);
    sGain.gain.exponentialRampToValueAtTime(0.001, now + 0.72);
    sub.connect(sGain);
    sGain.connect(this.sfxGain);
    sub.start(now);
    sub.stop(now + 0.75);

    // 2. Thunderclap crack
    const crack = this.ctx.createOscillator();
    const cGain = this.ctx.createGain();
    crack.type = 'sawtooth';
    crack.frequency.setValueAtTime(2800, now);
    crack.frequency.exponentialRampToValueAtTime(90, now + 0.22);
    cGain.gain.setValueAtTime(0.95, now);
    cGain.gain.exponentialRampToValueAtTime(0.001, now + 0.25);
    crack.connect(cGain);
    cGain.connect(this.sfxGain);
    crack.start(now);
    crack.stop(now + 0.26);

    // 3. Tinnitus ear-ringing tone (3600Hz sine wave softly fading over 1.6s)
    const ring = this.ctx.createOscillator();
    const rGain = this.ctx.createGain();
    ring.type = 'sine';
    ring.frequency.setValueAtTime(3600, now + 0.05);
    rGain.gain.setValueAtTime(0.01, now + 0.05);
    rGain.gain.linearRampToValueAtTime(0.22, now + 0.14);
    rGain.gain.exponentialRampToValueAtTime(0.001, now + 1.65);
    ring.connect(rGain);
    rGain.connect(this.sfxGain);
    ring.start(now + 0.05);
    ring.stop(now + 1.7);

    // 4. Momentary audio ducking to create the stunned ringing silence
    this.duckMusic(0.04, 0.6, 0.02, 0.85);
  }

  /**
   * Zenitsu Aftermath: Thick scalding steam hissing off overheated legs and uniform.
   */
  public playSteamHiss() {
    this.init();
    if (!this.ctx || !this.sfxGain || !this.noiseDrumBuffer) return;
    const now = this.ctx.currentTime;

    const noise = this.ctx.createBufferSource();
    noise.buffer = this.noiseDrumBuffer;
    noise.loop = true;

    const filter = this.ctx.createBiquadFilter();
    filter.type = 'bandpass';
    filter.frequency.setValueAtTime(2400, now);
    filter.frequency.exponentialRampToValueAtTime(1700, now + 1.5);
    filter.Q.value = 2.4;

    const gain = this.ctx.createGain();
    gain.gain.setValueAtTime(0.01, now);
    gain.gain.linearRampToValueAtTime(0.38, now + 0.12);
    gain.gain.exponentialRampToValueAtTime(0.001, now + 1.6);

    noise.connect(filter);
    filter.connect(gain);
    gain.connect(this.sfxGain);

    noise.start(now);
    noise.stop(now + 1.65);
  }

  public playTanjiroBreath(isSun = false) {
    this.init();
    if (!this.ctx || !this.sfxGain) return;
    const now = this.ctx.currentTime;
    const osc = this.ctx.createOscillator();
    const gain = this.ctx.createGain();
    osc.type = isSun ? 'sawtooth' : 'sine';
    osc.frequency.setValueAtTime(isSun ? 640 : 480, now);
    osc.frequency.exponentialRampToValueAtTime(isSun ? 1280 : 960, now + 0.08);
    osc.frequency.exponentialRampToValueAtTime(isSun ? 220 : 320, now + 0.26);
    gain.gain.setValueAtTime(isSun ? 0.52 : 0.42, now);
    gain.gain.exponentialRampToValueAtTime(0.001, now + 0.28);
    osc.connect(gain);
    gain.connect(this.sfxGain);
    osc.start(now);
    osc.stop(now + 0.3);
  }

  public playMuzanBlood(heavy = false) {
    this.init();
    if (!this.ctx || !this.sfxGain) return;
    const now = this.ctx.currentTime;
    const osc = this.ctx.createOscillator();
    const gain = this.ctx.createGain();
    osc.type = 'sawtooth';
    osc.frequency.setValueAtTime(heavy ? 180 : 380, now);
    osc.frequency.exponentialRampToValueAtTime(heavy ? 32 : 95, now + (heavy ? 0.48 : 0.16));
    gain.gain.setValueAtTime(heavy ? 0.85 : 0.48, now);
    gain.gain.exponentialRampToValueAtTime(0.001, now + (heavy ? 0.5 : 0.17));
    osc.connect(gain);
    gain.connect(this.sfxGain);
    osc.start(now);
    osc.stop(now + (heavy ? 0.52 : 0.18));
  }

  /**
   * Tanjiro Phase 1: Flowing Constant Flux water current + crystalline pentatonic shimmer.
   */
  public playTanjiroWaterFlux() {
    this.init();
    if (!this.ctx || !this.sfxGain) return;
    const now = this.ctx.currentTime;

    if (this.noiseDrumBuffer) {
      const rush = this.ctx.createBufferSource();
      rush.buffer = this.noiseDrumBuffer;
      rush.loop = true;
      const bp = this.ctx.createBiquadFilter();
      bp.type = 'bandpass';
      bp.frequency.setValueAtTime(340, now);
      bp.frequency.exponentialRampToValueAtTime(1180, now + 1.0);
      bp.frequency.exponentialRampToValueAtTime(620, now + 1.7);
      bp.Q.value = 1.6;
      const rGain = this.ctx.createGain();
      rGain.gain.setValueAtTime(0.01, now);
      rGain.gain.linearRampToValueAtTime(0.36, now + 0.55);
      rGain.gain.exponentialRampToValueAtTime(0.001, now + 1.78);
      rush.connect(bp);
      bp.connect(rGain);
      rGain.connect(this.sfxGain);
      rush.start(now);
      rush.stop(now + 1.82);
    }

    // Graceful Japanese pentatonic harmonic sweep (D5, E5, G5, A5)
    const notes = [587.33, 659.25, 783.99, 880.0];
    notes.forEach((freq, i) => {
      if (!this.ctx || !this.sfxGain) return;
      const t = now + 0.18 + i * 0.24;
      const osc = this.ctx.createOscillator();
      const gain = this.ctx.createGain();
      osc.type = 'sine';
      osc.frequency.setValueAtTime(freq, t);
      gain.gain.setValueAtTime(0.001, t);
      gain.gain.linearRampToValueAtTime(0.14, t + 0.05);
      gain.gain.exponentialRampToValueAtTime(0.001, t + 0.72);
      osc.connect(gain);
      gain.connect(this.sfxGain);
      osc.start(t);
      osc.stop(t + 0.76);
    });
  }

  /**
   * Tanjiro Phase 2: Water evaporates into steam exploding into Hinokami Kagura solar ignition.
   */
  public playTanjiroSunIgnition() {
    this.init();
    if (!this.ctx || !this.sfxGain) return;
    const now = this.ctx.currentTime;

    // 1. Steam evaporation flash burst
    if (this.noiseDrumBuffer) {
      const steam = this.ctx.createBufferSource();
      steam.buffer = this.noiseDrumBuffer;
      steam.loop = true;
      const hp = this.ctx.createBiquadFilter();
      hp.type = 'bandpass';
      hp.frequency.setValueAtTime(2800, now);
      hp.frequency.exponentialRampToValueAtTime(780, now + 0.95);
      hp.Q.value = 1.4;
      const sGain = this.ctx.createGain();
      sGain.gain.setValueAtTime(0.01, now);
      sGain.gain.linearRampToValueAtTime(0.45, now + 0.08);
      sGain.gain.exponentialRampToValueAtTime(0.001, now + 1.05);
      steam.connect(hp);
      hp.connect(sGain);
      sGain.connect(this.sfxGain);
      steam.start(now);
      steam.stop(now + 1.1);
    }

    // 2. Warm resonant solar gong (fundamental + fifth + bright shimmer overtone)
    [146.83, 220.0, 440.0].forEach((freq, idx) => {
      if (!this.ctx || !this.sfxGain) return;
      const osc = this.ctx.createOscillator();
      const gain = this.ctx.createGain();
      osc.type = idx === 0 ? 'triangle' : 'sine';
      osc.frequency.setValueAtTime(freq * 1.02, now + 0.08);
      osc.frequency.exponentialRampToValueAtTime(freq, now + 0.45);
      gain.gain.setValueAtTime(0.01, now + 0.08);
      gain.gain.linearRampToValueAtTime(idx === 0 ? 0.56 : 0.24 / idx, now + 0.14);
      gain.gain.exponentialRampToValueAtTime(0.001, now + 1.45);
      osc.connect(gain);
      gain.connect(this.sfxGain);
      osc.start(now + 0.08);
      osc.stop(now + 1.5);
    });
  }

  /**
   * Tanjiro Phase 3: Sweeping solar katana slash + fiery harmonic chime.
   */
  public playTanjiroSolarSlash(index = 0) {
    this.init();
    if (!this.ctx || !this.sfxGain) return;
    const now = this.ctx.currentTime;
    const pitchLift = 1 + (index % 4) * 0.12;

    if (this.noiseDrumBuffer) {
      const whoosh = this.ctx.createBufferSource();
      whoosh.buffer = this.noiseDrumBuffer;
      const bp = this.ctx.createBiquadFilter();
      bp.type = 'bandpass';
      bp.frequency.setValueAtTime(950 * pitchLift, now);
      bp.frequency.exponentialRampToValueAtTime(240 * pitchLift, now + 0.34);
      bp.Q.value = 1.9;
      const wGain = this.ctx.createGain();
      wGain.gain.setValueAtTime(0.62, now);
      wGain.gain.exponentialRampToValueAtTime(0.001, now + 0.36);
      whoosh.connect(bp);
      bp.connect(wGain);
      wGain.connect(this.sfxGain);
      whoosh.start(now);
      whoosh.stop(now + 0.38);
    }

    const blade = this.ctx.createOscillator();
    const bGain = this.ctx.createGain();
    blade.type = 'sawtooth';
    blade.frequency.setValueAtTime(520 * pitchLift, now);
    blade.frequency.exponentialRampToValueAtTime(160 * pitchLift, now + 0.26);
    const lp = this.ctx.createBiquadFilter();
    lp.type = 'lowpass';
    lp.frequency.setValueAtTime(2200, now);
    bGain.gain.setValueAtTime(0.32, now);
    bGain.gain.exponentialRampToValueAtTime(0.001, now + 0.28);
    blade.connect(lp);
    lp.connect(bGain);
    bGain.connect(this.sfxGain);
    blade.start(now);
    blade.stop(now + 0.3);

    // Warm golden chime ping on contact
    const bell = this.ctx.createOscillator();
    const bellGain = this.ctx.createGain();
    bell.type = 'sine';
    bell.frequency.setValueAtTime(1046.5 * pitchLift, now + 0.02);
    bellGain.gain.setValueAtTime(0.2, now + 0.02);
    bellGain.gain.exponentialRampToValueAtTime(0.001, now + 0.55);
    bell.connect(bellGain);
    bellGain.connect(this.sfxGain);
    bell.start(now + 0.02);
    bell.stop(now + 0.58);
  }

  /**
   * Tanjiro Phase 4: Warm sunrise healing chord (+35 HP dawn resolve).
   */
  public playTanjiroDawnResolve() {
    this.init();
    if (!this.ctx || !this.sfxGain) return;
    const now = this.ctx.currentTime;
    // Warm D major 9 dawn shimmer
    [293.66, 369.99, 440.0, 554.37, 659.25].forEach((freq, i) => {
      if (!this.ctx || !this.sfxGain) return;
      const t = now + i * 0.06;
      const osc = this.ctx.createOscillator();
      const gain = this.ctx.createGain();
      osc.type = 'sine';
      osc.frequency.setValueAtTime(freq, t);
      gain.gain.setValueAtTime(0.001, t);
      gain.gain.linearRampToValueAtTime(0.16, t + 0.12);
      gain.gain.exponentialRampToValueAtTime(0.001, t + 1.35);
      osc.connect(gain);
      gain.connect(this.sfxGain);
      osc.start(t);
      osc.stop(t + 1.4);
    });
  }

  /**
   * Muzan Phase 1: Abyssal Blood Moon eclipse drone with ominous dissonant tritone.
   */
  public playMuzanEclipseIntro() {
    this.init();
    if (!this.ctx || !this.sfxGain) return;
    const now = this.ctx.currentTime;

    // Dissonant low tritone bowed-cello drone (C2 + F#2 + subtle detuned unison)
    [65.41, 92.5, 66.1].forEach((freq, i) => {
      if (!this.ctx || !this.sfxGain) return;
      const osc = this.ctx.createOscillator();
      const lp = this.ctx.createBiquadFilter();
      const gain = this.ctx.createGain();
      osc.type = 'sawtooth';
      osc.frequency.setValueAtTime(freq, now);
      osc.frequency.linearRampToValueAtTime(freq * 0.94, now + 1.45);
      lp.type = 'lowpass';
      lp.frequency.setValueAtTime(210 + i * 60, now);
      lp.frequency.linearRampToValueAtTime(520, now + 1.15);
      gain.gain.setValueAtTime(0.01, now);
      gain.gain.linearRampToValueAtTime(i === 1 ? 0.22 : 0.34, now + 0.45);
      gain.gain.exponentialRampToValueAtTime(0.001, now + 1.65);
      osc.connect(lp);
      lp.connect(gain);
      gain.connect(this.sfxGain);
      osc.start(now);
      osc.stop(now + 1.7);
    });

    // Cold visceral blood pulse thump
    const thump = this.ctx.createOscillator();
    const tGain = this.ctx.createGain();
    thump.type = 'sine';
    thump.frequency.setValueAtTime(58, now + 0.55);
    thump.frequency.exponentialRampToValueAtTime(22, now + 0.95);
    tGain.gain.setValueAtTime(0.75, now + 0.55);
    tGain.gain.exponentialRampToValueAtTime(0.001, now + 1.0);
    thump.connect(tGain);
    tGain.connect(this.sfxGain);
    thump.start(now + 0.55);
    thump.stop(now + 1.05);
  }

  /**
   * Muzan Phase 2: Supersonic organic spine-whip lash & bone-barbed tear.
   */
  public playMuzanWhipCrack(index = 0) {
    this.init();
    if (!this.ctx || !this.sfxGain) return;
    const now = this.ctx.currentTime;
    const det = 1 - (index % 3) * 0.08;

    // Fast whip snap transient
    if (this.noiseDrumBuffer) {
      const snap = this.ctx.createBufferSource();
      snap.buffer = this.noiseDrumBuffer;
      const bp = this.ctx.createBiquadFilter();
      bp.type = 'bandpass';
      bp.frequency.setValueAtTime(3400 * det, now);
      bp.frequency.exponentialRampToValueAtTime(220 * det, now + 0.14);
      bp.Q.value = 3.2;
      const sGain = this.ctx.createGain();
      sGain.gain.setValueAtTime(0.78, now);
      sGain.gain.exponentialRampToValueAtTime(0.001, now + 0.18);
      snap.connect(bp);
      bp.connect(sGain);
      sGain.connect(this.sfxGain);
      snap.start(now);
      snap.stop(now + 0.2);
    }

    // Wet organic low slap / flesh rip
    const slap = this.ctx.createOscillator();
    const lp = this.ctx.createBiquadFilter();
    const g = this.ctx.createGain();
    slap.type = 'sawtooth';
    slap.frequency.setValueAtTime(310 * det, now + 0.03);
    slap.frequency.exponentialRampToValueAtTime(52 * det, now + 0.26);
    lp.type = 'lowpass';
    lp.frequency.setValueAtTime(780, now + 0.03);
    g.gain.setValueAtTime(0.56, now + 0.03);
    g.gain.exponentialRampToValueAtTime(0.001, now + 0.28);
    slap.connect(lp);
    lp.connect(g);
    g.connect(this.sfxGain);
    slap.start(now + 0.03);
    slap.stop(now + 0.3);
  }

  /**
   * Muzan Phase 3: Black Blood Shockwave — wet abyssal detonation + discordant shrieking choir.
   */
  public playMuzanBlackBloodShockwave() {
    this.init();
    if (!this.ctx || !this.sfxGain) return;
    const now = this.ctx.currentTime;

    // 1. Massive abyssal sub drop
    const sub = this.ctx.createOscillator();
    const sGain = this.ctx.createGain();
    sub.type = 'sine';
    sub.frequency.setValueAtTime(92, now);
    sub.frequency.exponentialRampToValueAtTime(18, now + 0.95);
    sGain.gain.setValueAtTime(0.95, now);
    sGain.gain.exponentialRampToValueAtTime(0.001, now + 1.05);
    sub.connect(sGain);
    sGain.connect(this.sfxGain);
    sub.start(now);
    sub.stop(now + 1.08);

    // 2. Discordant terror chord (minor 2nd + tritone grinding sawtooth)
    [110.0, 116.54, 155.56, 311.13].forEach((freq, i) => {
      if (!this.ctx || !this.sfxGain) return;
      const osc = this.ctx.createOscillator();
      const bp = this.ctx.createBiquadFilter();
      const g = this.ctx.createGain();
      osc.type = i === 3 ? 'triangle' : 'sawtooth';
      osc.frequency.setValueAtTime(freq * 1.15, now);
      osc.frequency.exponentialRampToValueAtTime(freq * 0.85, now + 1.15);
      bp.type = 'lowpass';
      bp.frequency.setValueAtTime(1400, now);
      bp.frequency.exponentialRampToValueAtTime(320, now + 1.1);
      g.gain.setValueAtTime(0.28, now);
      g.gain.exponentialRampToValueAtTime(0.001, now + 1.25);
      osc.connect(bp);
      bp.connect(g);
      g.connect(this.sfxGain);
      osc.start(now);
      osc.stop(now + 1.3);
    });

    // 3. Shattering crimson stalagmites burst
    if (this.noiseDrumBuffer) {
      const burst = this.ctx.createBufferSource();
      burst.buffer = this.noiseDrumBuffer;
      const hp = this.ctx.createBiquadFilter();
      hp.type = 'bandpass';
      hp.frequency.setValueAtTime(1450, now);
      hp.frequency.exponentialRampToValueAtTime(260, now + 0.65);
      hp.Q.value = 1.2;
      const bg = this.ctx.createGain();
      bg.gain.setValueAtTime(0.72, now);
      bg.gain.exponentialRampToValueAtTime(0.001, now + 0.72);
      burst.connect(hp);
      hp.connect(bg);
      bg.connect(this.sfxGain);
      burst.start(now);
      burst.stop(now + 0.75);
    }

    this.duckMusic(0.05, 0.9, 0.02, 0.7);
  }

  /**
   * Muzan Phase 4: Eerie cellular regeneration pulse (+45 HP).
   */
  public playMuzanRegenPulse() {
    this.init();
    if (!this.ctx || !this.sfxGain) return;
    const now = this.ctx.currentTime;
    // Creepy minor-cluster reverse-feel swell
    [196.0, 207.65, 293.66].forEach((freq, i) => {
      if (!this.ctx || !this.sfxGain) return;
      const osc = this.ctx.createOscillator();
      const g = this.ctx.createGain();
      osc.type = 'sine';
      osc.frequency.setValueAtTime(freq * 0.96, now);
      osc.frequency.linearRampToValueAtTime(freq, now + 0.55);
      g.gain.setValueAtTime(0.001, now);
      g.gain.linearRampToValueAtTime(0.16 - i * 0.03, now + 0.52);
      g.gain.exponentialRampToValueAtTime(0.001, now + 1.05);
      osc.connect(g);
      g.connect(this.sfxGain);
      osc.start(now);
      osc.stop(now + 1.1);
    });
  }

  /**
   * Rimuru Phase 1: Megiddo — crystalline singing-bowl harmonics & refracted solar-water laser pings.
   */
  public playRimuruMegiddoIntro() {
    this.init();
    if (!this.ctx || !this.sfxGain) return;
    const now = this.ctx.currentTime;

    // Shimmering crystalline water-prism chord (E5, B5, F#6)
    [659.25, 987.77, 1479.98].forEach((freq, i) => {
      if (!this.ctx || !this.sfxGain) return;
      const osc = this.ctx.createOscillator();
      const g = this.ctx.createGain();
      osc.type = 'sine';
      osc.frequency.setValueAtTime(freq, now + i * 0.06);
      osc.frequency.exponentialRampToValueAtTime(freq * 1.015, now + 1.1 + i * 0.06);
      g.gain.setValueAtTime(0.001, now + i * 0.06);
      g.gain.linearRampToValueAtTime(0.22 - i * 0.04, now + 0.14 + i * 0.06);
      g.gain.exponentialRampToValueAtTime(0.001, now + 1.45 + i * 0.06);
      osc.connect(g);
      g.connect(this.sfxGain);
      osc.start(now + i * 0.06);
      osc.stop(now + 1.5 + i * 0.06);
    });

    // Rapid twinkling solar-water refraction zips
    for (let i = 0; i < 6; i++) {
      const t0 = now + 0.25 + i * 0.17;
      const zip = this.ctx.createOscillator();
      const zg = this.ctx.createGain();
      zip.type = 'triangle';
      zip.frequency.setValueAtTime(2800 - i * 160, t0);
      zip.frequency.exponentialRampToValueAtTime(420, t0 + 0.14);
      zg.gain.setValueAtTime(0.18, t0);
      zg.gain.exponentialRampToValueAtTime(0.001, t0 + 0.16);
      zip.connect(zg);
      zg.connect(this.sfxGain);
      zip.start(t0);
      zip.stop(t0 + 0.18);
    }
  }

  /**
   * Rimuru Phase 1b: Individual Megiddo refracted droplet-laser strike.
   */
  public playRimuruMegiddoZap(index = 0) {
    this.init();
    if (!this.ctx || !this.sfxGain) return;
    const now = this.ctx.currentTime;
    const shift = 1 + (index % 4) * 0.1;

    const osc = this.ctx.createOscillator();
    const g = this.ctx.createGain();
    osc.type = 'sine';
    osc.frequency.setValueAtTime(3200 * shift, now);
    osc.frequency.exponentialRampToValueAtTime(340, now + 0.16);
    g.gain.setValueAtTime(0.32, now);
    g.gain.exponentialRampToValueAtTime(0.001, now + 0.19);
    osc.connect(g);
    g.connect(this.sfxGain);
    osc.start(now);
    osc.stop(now + 0.21);

    if (this.noiseDrumBuffer) {
      const sizzle = this.ctx.createBufferSource();
      sizzle.buffer = this.noiseDrumBuffer;
      const hp = this.ctx.createBiquadFilter();
      hp.type = 'highpass';
      hp.frequency.setValueAtTime(3600, now);
      const sg = this.ctx.createGain();
      sg.gain.setValueAtTime(0.24, now);
      sg.gain.exponentialRampToValueAtTime(0.001, now + 0.14);
      sizzle.connect(hp);
      hp.connect(sg);
      sg.connect(this.sfxGain);
      sizzle.start(now);
      sizzle.stop(now + 0.16);
    }
  }

  /**
   * Rimuru Phase 2: Raphael / Ciel — iconic ascending sacred-geometry glass-harp lock-on chimes.
   */
  public playRimuruCielAnalysis() {
    this.init();
    if (!this.ctx || !this.sfxGain) return;
    const now = this.ctx.currentTime;
    const notes = [587.33, 880.0, 1174.66, 1318.51, 1760.0, 2349.32];
    notes.forEach((freq, i) => {
      if (!this.ctx || !this.sfxGain) return;
      const t0 = now + i * 0.085;
      const osc = this.ctx.createOscillator();
      const overtone = this.ctx.createOscillator();
      const g = this.ctx.createGain();
      osc.type = 'sine';
      overtone.type = 'triangle';
      osc.frequency.setValueAtTime(freq, t0);
      overtone.frequency.setValueAtTime(freq * 2.0, t0);
      g.gain.setValueAtTime(0.001, t0);
      g.gain.linearRampToValueAtTime(0.24, t0 + 0.02);
      g.gain.exponentialRampToValueAtTime(0.001, t0 + 0.65);
      osc.connect(g);
      overtone.connect(g);
      g.connect(this.sfxGain);
      osc.start(t0);
      overtone.start(t0);
      osc.stop(t0 + 0.68);
      overtone.stop(t0 + 0.68);
    });
  }

  /**
   * Rimuru Phase 3: Beelzebuth — gravity-well vortex suction & liquid-obsidian pulse.
   */
  public playRimuruBeelzebuthVortex() {
    this.init();
    if (!this.ctx || !this.sfxGain) return;
    const now = this.ctx.currentTime;

    // Deep resonant downward gravity sweep with wobbling LFO
    const sub = this.ctx.createOscillator();
    const lfo = this.ctx.createOscillator();
    const lfoG = this.ctx.createGain();
    const lp = this.ctx.createBiquadFilter();
    const g = this.ctx.createGain();
    sub.type = 'sawtooth';
    sub.frequency.setValueAtTime(140, now);
    sub.frequency.exponentialRampToValueAtTime(34, now + 1.3);
    lfo.type = 'sine';
    lfo.frequency.setValueAtTime(6.5, now);
    lfo.frequency.linearRampToValueAtTime(18, now + 1.25);
    lfoG.gain.setValueAtTime(16, now);
    lfo.connect(lfoG);
    lfoG.connect(sub.frequency);
    lp.type = 'lowpass';
    lp.frequency.setValueAtTime(380, now);
    lp.frequency.linearRampToValueAtTime(980, now + 1.0);
    lp.frequency.exponentialRampToValueAtTime(140, now + 1.35);
    g.gain.setValueAtTime(0.02, now);
    g.gain.linearRampToValueAtTime(0.62, now + 0.45);
    g.gain.exponentialRampToValueAtTime(0.001, now + 1.42);
    sub.connect(lp);
    lp.connect(g);
    g.connect(this.sfxGain);
    sub.start(now);
    lfo.start(now);
    sub.stop(now + 1.45);
    lfo.stop(now + 1.45);

    // Filtered wind/void vacuum inhale
    if (this.noiseDrumBuffer) {
      const n = this.ctx.createBufferSource();
      n.buffer = this.noiseDrumBuffer;
      const bp = this.ctx.createBiquadFilter();
      bp.type = 'bandpass';
      bp.frequency.setValueAtTime(220, now);
      bp.frequency.exponentialRampToValueAtTime(1900, now + 1.15);
      bp.Q.value = 3.0;
      const ng = this.ctx.createGain();
      ng.gain.setValueAtTime(0.02, now);
      ng.gain.linearRampToValueAtTime(0.45, now + 0.95);
      ng.gain.exponentialRampToValueAtTime(0.001, now + 1.32);
      n.connect(bp);
      bp.connect(ng);
      ng.connect(this.sfxGain);
      n.start(now);
      n.stop(now + 1.35);
    }
  }

  /**
   * Rimuru Phase 4: Void God Azathoth — Turn Zero Imaginary Collapse supernova + Veldora Black Lightning.
   */
  public playRimuruAzathothCollapse() {
    this.init();
    if (!this.ctx || !this.sfxGain) return;
    const now = this.ctx.currentTime;

    // 1. Sub-bass dimensional rupture
    const sub = this.ctx.createOscillator();
    const sGain = this.ctx.createGain();
    sub.type = 'sine';
    sub.frequency.setValueAtTime(125, now);
    sub.frequency.exponentialRampToValueAtTime(20, now + 1.15);
    sGain.gain.setValueAtTime(0.95, now);
    sGain.gain.exponentialRampToValueAtTime(0.001, now + 1.25);
    sub.connect(sGain);
    sGain.connect(this.sfxGain);
    sub.start(now);
    sub.stop(now + 1.3);

    // 2. Radiant cosmic major-9th Nihility chord (bright & awe-inspiring, unlike Muzan's dread!)
    [130.81, 196.0, 246.94, 293.66, 392.0, 587.33].forEach((freq, i) => {
      if (!this.ctx || !this.sfxGain) return;
      const osc = this.ctx.createOscillator();
      const lp = this.ctx.createBiquadFilter();
      const g = this.ctx.createGain();
      osc.type = i < 2 ? 'sawtooth' : 'triangle';
      osc.frequency.setValueAtTime(freq, now + 0.04);
      osc.frequency.linearRampToValueAtTime(freq * 1.008, now + 1.35);
      lp.type = 'lowpass';
      lp.frequency.setValueAtTime(2600, now + 0.04);
      lp.frequency.exponentialRampToValueAtTime(480, now + 1.45);
      g.gain.setValueAtTime(0.22 - i * 0.02, now + 0.04);
      g.gain.exponentialRampToValueAtTime(0.001, now + 1.55);
      osc.connect(lp);
      lp.connect(g);
      g.connect(this.sfxGain);
      osc.start(now + 0.04);
      osc.stop(now + 1.6);
    });

    // 3. Crystalline cathedral shatter + Veldora Black Lightning crack
    if (this.noiseDrumBuffer) {
      const shatter = this.ctx.createBufferSource();
      shatter.buffer = this.noiseDrumBuffer;
      const hp = this.ctx.createBiquadFilter();
      hp.type = 'bandpass';
      hp.frequency.setValueAtTime(2900, now);
      hp.frequency.exponentialRampToValueAtTime(420, now + 0.72);
      hp.Q.value = 1.4;
      const bg = this.ctx.createGain();
      bg.gain.setValueAtTime(0.76, now);
      bg.gain.exponentialRampToValueAtTime(0.001, now + 0.8);
      shatter.connect(hp);
      hp.connect(bg);
      bg.connect(this.sfxGain);
      shatter.start(now);
      shatter.stop(now + 0.82);
    }

    this.duckMusic(0.05, 1.15, 0.02, 0.65);
  }

  /**
   * Rimuru Phase 5: Companion Slime pop & gentle azure mana restoration (+40 HP).
   */
  public playRimuruSlimeRestore() {
    this.init();
    if (!this.ctx || !this.sfxGain) return;
    const now = this.ctx.currentTime;

    // Cute watery slime boing/bloop
    const bloop = this.ctx.createOscillator();
    const bg = this.ctx.createGain();
    bloop.type = 'sine';
    bloop.frequency.setValueAtTime(260, now);
    bloop.frequency.exponentialRampToValueAtTime(620, now + 0.12);
    bloop.frequency.exponentialRampToValueAtTime(480, now + 0.24);
    bg.gain.setValueAtTime(0.32, now);
    bg.gain.exponentialRampToValueAtTime(0.001, now + 0.28);
    bloop.connect(bg);
    bg.connect(this.sfxGain);
    bloop.start(now);
    bloop.stop(now + 0.3);

    // Gentle healing harp resolve
    [523.25, 659.25, 783.99, 1046.5].forEach((freq, i) => {
      if (!this.ctx || !this.sfxGain) return;
      const t0 = now + 0.1 + i * 0.08;
      const osc = this.ctx.createOscillator();
      const g = this.ctx.createGain();
      osc.type = 'sine';
      osc.frequency.setValueAtTime(freq, t0);
      g.gain.setValueAtTime(0.001, t0);
      g.gain.linearRampToValueAtTime(0.18, t0 + 0.03);
      g.gain.exponentialRampToValueAtTime(0.001, t0 + 0.85);
      osc.connect(g);
      g.connect(this.sfxGain);
      osc.start(t0);
      osc.stop(t0 + 0.88);
    });
  }

  /**
   * Sung Jin-Woo Phase 1: Iconic Solo Leveling holographic System notification chime & cold sub-pulse.
   */
  public playJinwooSystemAlert() {
    this.init();
    if (!this.ctx || !this.sfxGain) return;
    const now = this.ctx.currentTime;

    // Sharp double-ping System alert ("DING!")
    [1318.51, 1975.53].forEach((freq, i) => {
      if (!this.ctx || !this.sfxGain) return;
      const t0 = now + i * 0.09;
      const osc = this.ctx.createOscillator();
      const g = this.ctx.createGain();
      osc.type = 'sine';
      osc.frequency.setValueAtTime(freq, t0);
      g.gain.setValueAtTime(0.001, t0);
      g.gain.linearRampToValueAtTime(0.28, t0 + 0.012);
      g.gain.exponentialRampToValueAtTime(0.001, t0 + 0.72);
      osc.connect(g);
      g.connect(this.sfxGain);
      osc.start(t0);
      osc.stop(t0 + 0.75);
    });

    // Dark subterranean monarch presence drop
    const sub = this.ctx.createOscillator();
    const sg = this.ctx.createGain();
    sub.type = 'triangle';
    sub.frequency.setValueAtTime(84, now + 0.08);
    sub.frequency.exponentialRampToValueAtTime(28, now + 1.15);
    sg.gain.setValueAtTime(0.55, now + 0.08);
    sg.gain.exponentialRampToValueAtTime(0.001, now + 1.2);
    sub.connect(sg);
    sg.connect(this.sfxGain);
    sub.start(now + 0.08);
    sub.stop(now + 1.25);
  }

  /**
   * Sung Jin-Woo Phase 2: "ARISE" — graveyard seismic eruption, billowing shadow rush & armor draw.
   */
  public playJinwooAriseRumble() {
    this.init();
    if (!this.ctx || !this.sfxGain) return;
    const now = this.ctx.currentTime;

    // Deep rising shadow-gate quake
    const sub = this.ctx.createOscillator();
    const sg = this.ctx.createGain();
    sub.type = 'sawtooth';
    const lp = this.ctx.createBiquadFilter();
    lp.type = 'lowpass';
    lp.frequency.setValueAtTime(120, now);
    lp.frequency.linearRampToValueAtTime(420, now + 0.7);
    lp.frequency.exponentialRampToValueAtTime(90, now + 1.45);
    sub.frequency.setValueAtTime(42, now);
    sub.frequency.linearRampToValueAtTime(62, now + 0.55);
    sub.frequency.exponentialRampToValueAtTime(24, now + 1.45);
    sg.gain.setValueAtTime(0.05, now);
    sg.gain.linearRampToValueAtTime(0.72, now + 0.35);
    sg.gain.exponentialRampToValueAtTime(0.001, now + 1.5);
    sub.connect(lp);
    lp.connect(sg);
    sg.connect(this.sfxGain);
    sub.start(now);
    sub.stop(now + 1.52);

    // Metallic knight sword unsheathe shimmer
    const ring = this.ctx.createOscillator();
    const rg = this.ctx.createGain();
    ring.type = 'triangle';
    ring.frequency.setValueAtTime(2400, now + 0.25);
    ring.frequency.exponentialRampToValueAtTime(1480, now + 0.78);
    rg.gain.setValueAtTime(0.18, now + 0.25);
    rg.gain.exponentialRampToValueAtTime(0.001, now + 0.8);
    ring.connect(rg);
    rg.connect(this.sfxGain);
    ring.start(now + 0.25);
    ring.stop(now + 0.82);

    // Shadow smoke rush
    if (this.noiseDrumBuffer) {
      const n = this.ctx.createBufferSource();
      n.buffer = this.noiseDrumBuffer;
      const bp = this.ctx.createBiquadFilter();
      bp.type = 'bandpass';
      bp.frequency.setValueAtTime(260, now);
      bp.frequency.linearRampToValueAtTime(980, now + 0.55);
      bp.frequency.exponentialRampToValueAtTime(180, now + 1.25);
      bp.Q.value = 1.6;
      const ng = this.ctx.createGain();
      ng.gain.setValueAtTime(0.04, now);
      ng.gain.linearRampToValueAtTime(0.55, now + 0.3);
      ng.gain.exponentialRampToValueAtTime(0.001, now + 1.3);
      n.connect(bp);
      bp.connect(ng);
      ng.connect(this.sfxGain);
      n.start(now);
      n.stop(now + 1.32);
    }
  }

  /**
   * Sung Jin-Woo Phase 3 & Live Shadow Legion: Phantom dagger / Igris greatsword / Beru claw slash.
   */
  public playJinwooShadowSlash(index = 0) {
    this.init();
    if (!this.ctx || !this.sfxGain) return;
    const now = this.ctx.currentTime;
    const shift = 1 + (index % 3) * 0.12;

    if (this.noiseDrumBuffer) {
      const whoosh = this.ctx.createBufferSource();
      whoosh.buffer = this.noiseDrumBuffer;
      const bp = this.ctx.createBiquadFilter();
      bp.type = 'bandpass';
      bp.frequency.setValueAtTime(2600 * shift, now);
      bp.frequency.exponentialRampToValueAtTime(340, now + 0.16);
      bp.Q.value = 2.4;
      const wg = this.ctx.createGain();
      wg.gain.setValueAtTime(0.58, now);
      wg.gain.exponentialRampToValueAtTime(0.001, now + 0.19);
      whoosh.connect(bp);
      bp.connect(wg);
      wg.connect(this.sfxGain);
      whoosh.start(now);
      whoosh.stop(now + 0.21);
    }

    const bite = this.ctx.createOscillator();
    const bg = this.ctx.createGain();
    bite.type = 'sawtooth';
    bite.frequency.setValueAtTime(520 * shift, now);
    bite.frequency.exponentialRampToValueAtTime(75, now + 0.18);
    bg.gain.setValueAtTime(0.28, now);
    bg.gain.exponentialRampToValueAtTime(0.001, now + 0.2);
    bite.connect(bg);
    bg.connect(this.sfxGain);
    bite.start(now);
    bite.stop(now + 0.22);
  }

  /**
   * Sung Jin-Woo Phase 4: Monarch's Domain detonation — titanic void horn + shadow lightning crash.
   */
  public playJinwooDomainDetonation() {
    this.init();
    if (!this.ctx || !this.sfxGain) return;
    const now = this.ctx.currentTime;

    // 1. Massive abyssal bass slam
    const sub = this.ctx.createOscillator();
    const sg = this.ctx.createGain();
    sub.type = 'sine';
    sub.frequency.setValueAtTime(108, now);
    sub.frequency.exponentialRampToValueAtTime(18, now + 1.15);
    sg.gain.setValueAtTime(0.95, now);
    sg.gain.exponentialRampToValueAtTime(0.001, now + 1.2);
    sub.connect(sg);
    sg.connect(this.sfxGain);
    sub.start(now);
    sub.stop(now + 1.25);

    // 2. Dark sovereign minor brass horn chord (A1, E2, C3, G3)
    [55.0, 82.41, 130.81, 196.0].forEach((freq, i) => {
      if (!this.ctx || !this.sfxGain) return;
      const osc = this.ctx.createOscillator();
      const lp = this.ctx.createBiquadFilter();
      const g = this.ctx.createGain();
      osc.type = 'sawtooth';
      osc.frequency.setValueAtTime(freq, now + 0.03);
      osc.frequency.linearRampToValueAtTime(freq * 0.985, now + 1.35);
      lp.type = 'lowpass';
      lp.frequency.setValueAtTime(1600, now + 0.03);
      lp.frequency.exponentialRampToValueAtTime(280, now + 1.4);
      g.gain.setValueAtTime(0.28 - i * 0.04, now + 0.03);
      g.gain.exponentialRampToValueAtTime(0.001, now + 1.48);
      osc.connect(lp);
      lp.connect(g);
      g.connect(this.sfxGain);
      osc.start(now + 0.03);
      osc.stop(now + 1.52);
    });

    this.duckMusic(0.05, 1.05, 0.02, 0.65);
  }

  /**
   * Sung Jin-Woo Post-Cinematic: Soft shadow dissipation sigh after the 15-second army expires.
   */
  public playJinwooShadowDismiss() {
    this.init();
    if (!this.ctx || !this.sfxGain) return;
    const now = this.ctx.currentTime;
    if (this.noiseDrumBuffer) {
      const n = this.ctx.createBufferSource();
      n.buffer = this.noiseDrumBuffer;
      const bp = this.ctx.createBiquadFilter();
      bp.type = 'bandpass';
      bp.frequency.setValueAtTime(920, now);
      bp.frequency.exponentialRampToValueAtTime(180, now + 0.85);
      bp.Q.value = 1.8;
      const g = this.ctx.createGain();
      g.gain.setValueAtTime(0.32, now);
      g.gain.exponentialRampToValueAtTime(0.001, now + 0.9);
      n.connect(bp);
      bp.connect(g);
      g.connect(this.sfxGain);
      n.start(now);
      n.stop(now + 0.95);
    }
  }

  public playGojoDomainExpand() {
    this.init();
    if (!this.ctx || !this.sfxGain) return;
    const now = this.ctx.currentTime;
    [523.25, 659.25, 987.77, 1318.5].forEach((freq, i) => {
      if (!this.ctx || !this.sfxGain) return;
      const osc = this.ctx.createOscillator();
      const g = this.ctx.createGain();
      osc.type = 'sine';
      osc.frequency.setValueAtTime(freq, now + i * 0.06);
      osc.frequency.exponentialRampToValueAtTime(freq * 1.03, now + 1.15);
      g.gain.setValueAtTime(0.001, now + i * 0.06);
      g.gain.linearRampToValueAtTime(0.2 - i * 0.025, now + i * 0.06 + 0.08);
      g.gain.exponentialRampToValueAtTime(0.001, now + 1.35);
      osc.connect(g);
      g.connect(this.sfxGain);
      osc.start(now + i * 0.06);
      osc.stop(now + 1.4);
    });
    const sub = this.ctx.createOscillator();
    const sg = this.ctx.createGain();
    sub.type = 'triangle';
    sub.frequency.setValueAtTime(92, now);
    sub.frequency.exponentialRampToValueAtTime(28, now + 1.0);
    sg.gain.setValueAtTime(0.65, now);
    sg.gain.exponentialRampToValueAtTime(0.001, now + 1.05);
    sub.connect(sg);
    sg.connect(this.sfxGain);
    sub.start(now);
    sub.stop(now + 1.1);
  }

  public playNarutoSmokePoof() {
    this.init();
    if (!this.ctx || !this.sfxGain || !this.noiseDrumBuffer) return;
    const now = this.ctx.currentTime;
    const n = this.ctx.createBufferSource();
    n.buffer = this.noiseDrumBuffer;
    const lp = this.ctx.createBiquadFilter();
    lp.type = 'lowpass';
    lp.frequency.setValueAtTime(1400, now);
    lp.frequency.exponentialRampToValueAtTime(240, now + 0.35);
    const g = this.ctx.createGain();
    g.gain.setValueAtTime(0.75, now);
    g.gain.exponentialRampToValueAtTime(0.001, now + 0.38);
    n.connect(lp);
    lp.connect(g);
    g.connect(this.sfxGain);
    n.start(now);
    n.stop(now + 0.4);
  }

  public playNarutoRasenshurikenSpin() {
    this.init();
    if (!this.ctx || !this.sfxGain) return;
    const now = this.ctx.currentTime;
    const osc = this.ctx.createOscillator();
    const g = this.ctx.createGain();
    osc.type = 'sawtooth';
    osc.frequency.setValueAtTime(640, now);
    osc.frequency.exponentialRampToValueAtTime(2150, now + 0.72);
    const bp = this.ctx.createBiquadFilter();
    bp.type = 'bandpass';
    bp.frequency.setValueAtTime(1350, now);
    bp.Q.value = 3.2;
    g.gain.setValueAtTime(0.32, now);
    g.gain.exponentialRampToValueAtTime(0.001, now + 0.85);
    osc.connect(bp);
    bp.connect(g);
    g.connect(this.sfxGain);
    osc.start(now);
    osc.stop(now + 0.88);
  }

  public playKuramaRoar() {
    this.init();
    if (!this.ctx || !this.sfxGain) return;
    const now = this.ctx.currentTime;
    const osc = this.ctx.createOscillator();
    const lp = this.ctx.createBiquadFilter();
    const g = this.ctx.createGain();
    osc.type = 'sawtooth';
    osc.frequency.setValueAtTime(145, now);
    osc.frequency.linearRampToValueAtTime(92, now + 0.45);
    osc.frequency.exponentialRampToValueAtTime(42, now + 1.15);
    lp.type = 'lowpass';
    lp.frequency.setValueAtTime(980, now);
    lp.frequency.exponentialRampToValueAtTime(220, now + 1.15);
    g.gain.setValueAtTime(0.65, now);
    g.gain.exponentialRampToValueAtTime(0.001, now + 1.2);
    osc.connect(lp);
    lp.connect(g);
    g.connect(this.sfxGain);
    osc.start(now);
    osc.stop(now + 1.25);
  }

  public playBijuuBombBlast() {
    this.init();
    if (!this.ctx || !this.sfxGain) return;
    const now = this.ctx.currentTime;
    const sub = this.ctx.createOscillator();
    const sg = this.ctx.createGain();
    sub.type = 'sine';
    sub.frequency.setValueAtTime(132, now);
    sub.frequency.exponentialRampToValueAtTime(20, now + 1.25);
    sg.gain.setValueAtTime(0.95, now);
    sg.gain.exponentialRampToValueAtTime(0.001, now + 1.3);
    sub.connect(sg);
    sg.connect(this.sfxGain);
    sub.start(now);
    sub.stop(now + 1.35);
    this.duckMusic(0.05, 1.0, 0.03, 0.55);
  }

  public playLuffyGear2Steam() {
    this.init();
    if (!this.ctx || !this.sfxGain || !this.noiseDrumBuffer) return;
    const now = this.ctx.currentTime;
    const n = this.ctx.createBufferSource();
    n.buffer = this.noiseDrumBuffer;
    const hp = this.ctx.createBiquadFilter();
    hp.type = 'bandpass';
    hp.frequency.setValueAtTime(2600, now);
    hp.frequency.exponentialRampToValueAtTime(1100, now + 0.65);
    hp.Q.value = 1.4;
    const g = this.ctx.createGain();
    g.gain.setValueAtTime(0.45, now);
    g.gain.exponentialRampToValueAtTime(0.001, now + 0.72);
    n.connect(hp);
    hp.connect(g);
    g.connect(this.sfxGain);
    n.start(now);
    n.stop(now + 0.76);
  }

  public playLuffyHakiCoil() {
    this.init();
    if (!this.ctx || !this.sfxGain) return;
    const now = this.ctx.currentTime;
    const osc = this.ctx.createOscillator();
    const g = this.ctx.createGain();
    osc.type = 'triangle';
    osc.frequency.setValueAtTime(240, now);
    osc.frequency.exponentialRampToValueAtTime(62, now + 0.35);
    g.gain.setValueAtTime(0.75, now);
    g.gain.exponentialRampToValueAtTime(0.001, now + 0.4);
    osc.connect(g);
    g.connect(this.sfxGain);
    osc.start(now);
    osc.stop(now + 0.44);
  }

  public playLuffyDrumsOfLiberation() {
    this.init();
    if (!this.ctx || !this.sfxGain) return;
    const now = this.ctx.currentTime;
    // Iconic rhythmic heartbeat: DOOM - DUT - DA - DA!
    const hits = [
      { t: 0.0, f: 96, g: 0.85 },
      { t: 0.22, f: 118, g: 0.58 },
      { t: 0.44, f: 96, g: 0.78 },
      { t: 0.64, f: 130, g: 0.65 },
    ];
    hits.forEach(h => {
      if (!this.ctx || !this.sfxGain) return;
      const osc = this.ctx.createOscillator();
      const g = this.ctx.createGain();
      osc.type = 'sine';
      osc.frequency.setValueAtTime(h.f, now + h.t);
      osc.frequency.exponentialRampToValueAtTime(34, now + h.t + 0.24);
      g.gain.setValueAtTime(h.g, now + h.t);
      g.gain.exponentialRampToValueAtTime(0.001, now + h.t + 0.28);
      osc.connect(g);
      g.connect(this.sfxGain);
      osc.start(now + h.t);
      osc.stop(now + h.t + 0.32);
    });
  }

  public playLuffyBajrangImpact() {
    this.init();
    if (!this.ctx || !this.sfxGain) return;
    const now = this.ctx.currentTime;
    const sub = this.ctx.createOscillator();
    const sg = this.ctx.createGain();
    sub.type = 'sine';
    sub.frequency.setValueAtTime(140, now);
    sub.frequency.exponentialRampToValueAtTime(18, now + 1.35);
    sg.gain.setValueAtTime(1.0, now);
    sg.gain.exponentialRampToValueAtTime(0.001, now + 1.4);
    sub.connect(sg);
    sg.connect(this.sfxGain);
    sub.start(now);
    sub.stop(now + 1.45);
    this.duckMusic(0.04, 1.15, 0.03, 0.65);
  }

  public playHeroSignature(
    style: 'energy' | 'tech' | 'cosmic' | 'slash' | 'shadow' | 'water' | 'flame' = 'energy',
    heavy = false
  ) {
    this.init();
    if (!this.ctx || !this.sfxGain) return;
    const now = this.ctx.currentTime;

    const presets = {
      energy: { type: 'triangle' as OscillatorType, f0: 880, f1: 190, g: 0.46 },
      tech: { type: 'sawtooth' as OscillatorType, f0: 1420, f1: 280, g: 0.36 },
      cosmic: { type: 'sine' as OscillatorType, f0: 520, f1: 72, g: 0.56 },
      slash: { type: 'sawtooth' as OscillatorType, f0: 1650, f1: 310, g: 0.38 },
      shadow: { type: 'sawtooth' as OscillatorType, f0: 260, f1: 42, g: 0.62 },
      water: { type: 'sine' as OscillatorType, f0: 680, f1: 240, g: 0.44 },
      flame: { type: 'sawtooth' as OscillatorType, f0: 420, f1: 85, g: 0.52 },
    };
    const p = presets[style];
    const osc = this.ctx.createOscillator();
    const gain = this.ctx.createGain();
    osc.type = p.type;
    osc.frequency.setValueAtTime(heavy ? p.f0 * 1.15 : p.f0, now);
    osc.frequency.exponentialRampToValueAtTime(heavy ? Math.max(24, p.f1 * 0.6) : p.f1, now + (heavy ? 0.36 : 0.14));
    gain.gain.setValueAtTime(heavy ? Math.min(0.85, p.g * 1.35) : p.g, now);
    gain.gain.exponentialRampToValueAtTime(0.001, now + (heavy ? 0.38 : 0.15));
    osc.connect(gain);
    gain.connect(this.sfxGain);
    osc.start(now);
    osc.stop(now + (heavy ? 0.4 : 0.16));

    if (heavy) {
      const sub = this.ctx.createOscillator();
      const sGain = this.ctx.createGain();
      sub.type = 'sine';
      sub.frequency.setValueAtTime(115, now);
      sub.frequency.exponentialRampToValueAtTime(26, now + 0.45);
      sGain.gain.setValueAtTime(0.75, now);
      sGain.gain.exponentialRampToValueAtTime(0.001, now + 0.47);
      sub.connect(sGain);
      sGain.connect(this.sfxGain);
      sub.start(now);
      sub.stop(now + 0.49);
    }
  }

  public playFormTransform() {
    this.init();
    if (!this.ctx || !this.sfxGain) return;
    const now = this.ctx.currentTime;
    [293.66, 440.0, 587.33, 880.0].forEach((freq, idx) => {
      if (!this.ctx || !this.sfxGain) return;
      const osc = this.ctx.createOscillator();
      const gain = this.ctx.createGain();
      osc.type = idx % 2 === 0 ? 'triangle' : 'sine';
      osc.frequency.setValueAtTime(freq, now + idx * 0.04);
      osc.frequency.exponentialRampToValueAtTime(freq * 1.25, now + idx * 0.04 + 0.32);
      gain.gain.setValueAtTime(0.32, now + idx * 0.04);
      gain.gain.exponentialRampToValueAtTime(0.001, now + idx * 0.04 + 0.36);
      osc.connect(gain);
      gain.connect(this.sfxGain);
      osc.start(now + idx * 0.04);
      osc.stop(now + idx * 0.04 + 0.38);
    });
  }

  public playSeriousFartPropulsion(isBurst = true) {
    this.init();
    if (!this.ctx || !this.sfxGain) return;
    const now = this.ctx.currentTime;

    // 1. Low comedic-heroic fluttering brassy bass rip
    const osc = this.ctx.createOscillator();
    const lfo = this.ctx.createOscillator();
    const lfoGain = this.ctx.createGain();
    const filter = this.ctx.createBiquadFilter();
    const gain = this.ctx.createGain();

    osc.type = 'sawtooth';
    osc.frequency.setValueAtTime(isBurst ? 92 : 78, now);
    osc.frequency.exponentialRampToValueAtTime(isBurst ? 44 : 52, now + (isBurst ? 0.38 : 0.22));

    lfo.type = 'sine';
    lfo.frequency.setValueAtTime(34, now);
    lfoGain.gain.setValueAtTime(22, now);
    lfo.connect(lfoGain);
    lfoGain.connect(osc.frequency);

    filter.type = 'lowpass';
    filter.frequency.setValueAtTime(640, now);
    filter.frequency.exponentialRampToValueAtTime(190, now + 0.36);

    gain.gain.setValueAtTime(isBurst ? 0.8 : 0.42, now);
    gain.gain.exponentialRampToValueAtTime(0.001, now + (isBurst ? 0.42 : 0.24));

    osc.connect(filter);
    filter.connect(gain);
    gain.connect(this.sfxGain);
    osc.start(now);
    lfo.start(now);
    osc.stop(now + 0.44);
    lfo.stop(now + 0.44);

    // 2. Supersonic Mach crack on burst launch
    if (isBurst) {
      const boom = this.ctx.createOscillator();
      const bGain = this.ctx.createGain();
      boom.type = 'sine';
      boom.frequency.setValueAtTime(190, now + 0.05);
      boom.frequency.exponentialRampToValueAtTime(28, now + 0.34);
      bGain.gain.setValueAtTime(0.7, now + 0.05);
      bGain.gain.exponentialRampToValueAtTime(0.001, now + 0.36);
      boom.connect(bGain);
      bGain.connect(this.sfxGain);
      boom.start(now + 0.05);
      boom.stop(now + 0.38);
    }
  }

  public playGarouWaterFlow() {
    this.init();
    if (!this.ctx || !this.sfxGain) return;
    const now = this.ctx.currentTime;
    const osc = this.ctx.createOscillator();
    const g = this.ctx.createGain();
    osc.type = 'sine';
    osc.frequency.setValueAtTime(220, now);
    osc.frequency.exponentialRampToValueAtTime(660, now + 0.38);
    osc.frequency.exponentialRampToValueAtTime(180, now + 0.72);
    g.gain.setValueAtTime(0.01, now);
    g.gain.linearRampToValueAtTime(0.32, now + 0.25);
    g.gain.exponentialRampToValueAtTime(0.001, now + 0.78);
    osc.connect(g);
    g.connect(this.sfxGain);
    osc.start(now);
    osc.stop(now + 0.8);
  }

  public playGarouGammaBlast() {
    this.init();
    if (!this.ctx || !this.sfxGain) return;
    const now = this.ctx.currentTime;
    [55, 110, 440, 880].forEach((f, idx) => {
      if (!this.ctx || !this.sfxGain) return;
      const o = this.ctx.createOscillator();
      const g = this.ctx.createGain();
      o.type = idx < 2 ? 'sawtooth' : 'sine';
      o.frequency.setValueAtTime(f * 1.4, now);
      o.frequency.exponentialRampToValueAtTime(Math.max(24, f * 0.25), now + 0.95);
      g.gain.setValueAtTime(idx < 2 ? 0.38 : 0.22, now);
      g.gain.exponentialRampToValueAtTime(0.001, now + 1.0);
      o.connect(g);
      g.connect(this.sfxGain);
      o.start(now);
      o.stop(now + 1.05);
    });
  }

  public playSasukeRinneganChime() {
    this.init();
    if (!this.ctx || !this.sfxGain) return;
    const now = this.ctx.currentTime;
    [587.33, 880, 1174.66].forEach((f, i) => {
      if (!this.ctx || !this.sfxGain) return;
      const o = this.ctx.createOscillator();
      const g = this.ctx.createGain();
      o.type = 'triangle';
      o.frequency.setValueAtTime(f, now + i * 0.05);
      g.gain.setValueAtTime(0.28, now + i * 0.05);
      g.gain.exponentialRampToValueAtTime(0.001, now + i * 0.05 + 0.72);
      o.connect(g);
      g.connect(this.sfxGain);
      o.start(now + i * 0.05);
      o.stop(now + i * 0.05 + 0.75);
    });
  }

  public playSasukeIndraArrow() {
    this.init();
    if (!this.ctx || !this.sfxGain) return;
    this.playShazamThunder();
    const now = this.ctx.currentTime;
    const o = this.ctx.createOscillator();
    const g = this.ctx.createGain();
    o.type = 'sawtooth';
    o.frequency.setValueAtTime(1420, now);
    o.frequency.exponentialRampToValueAtTime(75, now + 0.65);
    g.gain.setValueAtTime(0.45, now);
    g.gain.exponentialRampToValueAtTime(0.001, now + 0.7);
    o.connect(g);
    g.connect(this.sfxGain);
    o.start(now);
    o.stop(now + 0.72);
  }

  public playAnosDemonCircle() {
    this.init();
    if (!this.ctx || !this.sfxGain) return;
    const now = this.ctx.currentTime;
    [110, 164.81, 220].forEach(f => {
      if (!this.ctx || !this.sfxGain) return;
      const o = this.ctx.createOscillator();
      const g = this.ctx.createGain();
      o.type = 'sawtooth';
      o.frequency.setValueAtTime(f, now);
      o.frequency.exponentialRampToValueAtTime(f * 0.75, now + 0.85);
      g.gain.setValueAtTime(0.18, now);
      g.gain.exponentialRampToValueAtTime(0.001, now + 0.9);
      o.connect(g);
      g.connect(this.sfxGain);
      o.start(now);
      o.stop(now + 0.92);
    });
  }

  public playAnosEgilBlast() {
    this.init();
    if (!this.ctx || !this.sfxGain) return;
    const now = this.ctx.currentTime;
    const sub = this.ctx.createOscillator();
    const sg = this.ctx.createGain();
    sub.type = 'sine';
    sub.frequency.setValueAtTime(135, now);
    sub.frequency.exponentialRampToValueAtTime(22, now + 1.1);
    sg.gain.setValueAtTime(0.65, now);
    sg.gain.exponentialRampToValueAtTime(0.001, now + 1.15);
    sub.connect(sg);
    sg.connect(this.sfxGain);
    sub.start(now);
    sub.stop(now + 1.18);
    this.playShockwaveImpact(5.6);
  }

  public playItachiCrows() {
    this.init();
    if (!this.ctx || !this.sfxGain) return;
    const now = this.ctx.currentTime;
    const offsets = [0, 0.14, 0.31];
    offsets.forEach((off, idx) => {
      if (!this.ctx || !this.sfxGain) return;
      const t0 = now + off;
      const osc = this.ctx.createOscillator();
      const bp = this.ctx.createBiquadFilter();
      const g = this.ctx.createGain();
      osc.type = 'sawtooth';
      const base = 740 - idx * 85;
      osc.frequency.setValueAtTime(base, t0);
      osc.frequency.linearRampToValueAtTime(base * 1.12, t0 + 0.06);
      osc.frequency.exponentialRampToValueAtTime(base * 0.58, t0 + 0.24);
      bp.type = 'bandpass';
      bp.frequency.setValueAtTime(1450, t0);
      bp.Q.value = 2.4;
      g.gain.setValueAtTime(0.01, t0);
      g.gain.linearRampToValueAtTime(0.26, t0 + 0.03);
      g.gain.exponentialRampToValueAtTime(0.001, t0 + 0.26);
      osc.connect(bp);
      bp.connect(g);
      g.connect(this.sfxGain);
      osc.start(t0);
      osc.stop(t0 + 0.28);

      if (this.noiseDrumBuffer) {
        const wing = this.ctx.createBufferSource();
        wing.buffer = this.noiseDrumBuffer;
        const wbp = this.ctx.createBiquadFilter();
        wbp.type = 'bandpass';
        wbp.frequency.setValueAtTime(950, t0);
        wbp.Q.value = 1.2;
        const wg = this.ctx.createGain();
        wg.gain.setValueAtTime(0.22, t0);
        wg.gain.exponentialRampToValueAtTime(0.001, t0 + 0.18);
        wing.connect(wbp);
        wbp.connect(wg);
        wg.connect(this.sfxGain);
        wing.start(t0);
        wing.stop(t0 + 0.2);
      }
    });
  }

  public playItachiTsukuyomiSeal() {
    this.init();
    if (!this.ctx || !this.sfxGain) return;
    const now = this.ctx.currentTime;
    // Inverted Tsukuyomi toll + Totsuka sealing resonance
    [329.63, 493.88, 987.77].forEach((freq, idx) => {
      if (!this.ctx || !this.sfxGain) return;
      const o = this.ctx.createOscillator();
      const g = this.ctx.createGain();
      o.type = idx === 0 ? 'sawtooth' : 'triangle';
      o.frequency.setValueAtTime(freq, now);
      o.frequency.exponentialRampToValueAtTime(freq * 0.62, now + 0.92);
      g.gain.setValueAtTime(0.28, now);
      g.gain.exponentialRampToValueAtTime(0.001, now + 0.95);
      o.connect(g);
      g.connect(this.sfxGain);
      o.start(now);
      o.stop(now + 0.98);
    });
    const sub = this.ctx.createOscillator();
    const sg = this.ctx.createGain();
    sub.type = 'sine';
    sub.frequency.setValueAtTime(140, now);
    sub.frequency.exponentialRampToValueAtTime(22, now + 1.05);
    sg.gain.setValueAtTime(0.75, now);
    sg.gain.exponentialRampToValueAtTime(0.001, now + 1.1);
    sub.connect(sg);
    sg.connect(this.sfxGain);
    sub.start(now);
    sub.stop(now + 1.15);
    this.playShockwaveImpact(5.5);
  }
}

export const soundEngine = new SoundEngine();
