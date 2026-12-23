import React, { useEffect, useRef, useState } from 'react';
import {
  ArrowLeft,
  ShoppingBag,
  Zap,
  Sparkles,
  Check,
  Lock,
  Users,
  Target,
  Play,
  Tv,
  Gift,
  X,
  CheckCircle2,
  ExternalLink,
} from 'lucide-react';
import { soundEngine } from '../../audio/soundEngine';
import {
  AD_UNLOCK_HERO_REQUIREMENTS,
  ADSTERRA_SMARTLINK_META,
  ADSTERRA_SMARTLINK_URL,
  WATCH_AD_REWARD_TIERS,
  getRequiredPreviousSkin,
  getWatchAdRewardTier,
} from '../../data/gameData';
import { AdRewardTarget, OperatorCategory, OperatorData } from '../../types/game';

interface WatchAdCompletionResult {
  rewardKind: AdRewardTarget['kind'];
  rewardCredits: number;
  rewardCP: number;
  unlockedOperatorNames: string[];
  heroProgressLabel?: string;
  unlockedTrialSkinName?: string;
}

interface StoreLayerProps {
  operators: OperatorData[];
  credits: number;
  cashPoints: number;
  unlockedSkinIds: string[];
  adSkinTrials?: Record<string, number>;
  heroAdProgress?: Record<string, number>;
  dailyAdsWatched: number;
  totalAdsWatched: number;
  onPurchaseOperator: (op: OperatorData, currency: 'credits' | 'cp') => boolean;
  onPurchaseSkin: (skinId: string, currency: 'credits' | 'cp') => { ok: boolean; reason?: string };
  onPurchaseCrate: (costCP: number) => boolean;
  onCompleteWatchAd: (target?: AdRewardTarget) => WatchAdCompletionResult;
  onOpenMissions?: () => void;
  onBack: () => void;
}

const STORE_CATEGORIES: Array<{ id: 'all' | OperatorCategory; label: string }> = [
  { id: 'all', label: 'ALL' },
  { id: 'dc', label: 'DC' },
  { id: 'marvel', label: 'MARVEL' },
  { id: 'anime', label: 'ANIME' },
  { id: 'legendary', label: 'LEGENDARY' },
  { id: 'normal', label: 'NORMAL' },
];

const AD_COUNTDOWN_SECONDS = 30;
const AD_REWARD_UNLOCK_SECONDS = 10;
const AD_AUTO_STOP_SECONDS = 20;
const FUN_MIN_MINUTES = 2;
const FUN_MAX_MINUTES = 30;
const FUN_RETURN_SECONDS = 2;
const FUN_PRESET_MINUTES = [2, 3, 5, 10, 15];

const formatMmSs = (totalSeconds: number): string => {
  const clamped = Math.max(0, Math.ceil(totalSeconds));
  const mins = Math.floor(clamped / 60);
  const secs = clamped % 60;
  return `${String(mins).padStart(2, '0')}:${String(secs).padStart(2, '0')}`;
};

const AD_SHOWCASE_SLIDES = [
  {
    title: 'STARK NANOTECH MARK 85',
    hero: 'Iron Man',
    subtitle: 'Flight Thrusters · Jericho Micro-Missiles · Maximum RT Unibeam',
    accent: 'from-red-700 via-rose-800 to-amber-500',
  },
  {
    title: 'IRON SPIDER & SYMBIOTE',
    hero: 'Spider-Man',
    subtitle: '4 Golden Waldoes · Electric Web Snare · Spider-Sense Agility',
    accent: 'from-blue-700 via-red-700 to-amber-400',
  },
  {
    title: 'TSUKUYOMI & SUSANOO',
    hero: 'Itachi Uchiha',
    subtitle: 'Amaterasu Black Flames · Crow Genjutsu · Yata Spirit Shield',
    accent: 'from-zinc-900 via-red-800 to-orange-500',
  },
  {
    title: 'GEAR 5 SUN GOD NIKA',
    hero: 'Monkey D. Luffy',
    subtitle: 'Drums of Liberation · Bajrang Gun · Conqueror Haki Overdrive',
    accent: 'from-red-600 via-amber-500 to-zinc-200',
  },
];

export const StoreLayer: React.FC<StoreLayerProps> = ({
  operators,
  credits,
  cashPoints,
  unlockedSkinIds,
  adSkinTrials = {},
  heroAdProgress = {},
  dailyAdsWatched,
  totalAdsWatched,
  onPurchaseOperator,
  onPurchaseSkin,
  onPurchaseCrate,
  onCompleteWatchAd,
  onOpenMissions,
  onBack,
}) => {
  const [activeTab, setActiveTab] = useState<'heroes' | 'watch_ads' | 'characters' | 'crates'>('heroes');
  const [heroFilter, setHeroFilter] = useState<'all' | OperatorCategory>('all');
  const [transformOpFilter, setTransformOpFilter] = useState<string>('all');
  const [storeToast, setStoreToast] = useState<string | null>(null);

  // Rewarded Ad Player modal state:
  // - Standard rewards: 30s window, 10s reward unlock, 20s automatic ad stop & exit
  // - Watch For Fun: user-chosen timer (starts at 2 mins), continuous 20s play -> 5s rest stop loop until timer finishes or user exits early
  const [adModalOpen, setAdModalOpen] = useState(false);
  const [adSponsorLaunched, setAdSponsorLaunched] = useState(false);
  const [adElapsedSeconds, setAdElapsedSeconds] = useState(0);
  const [adTarget, setAdTarget] = useState<AdRewardTarget>({ kind: 'currency' });
  const [adFocusLabel, setAdFocusLabel] = useState<string | null>(null);
  const [adResult, setAdResult] = useState<WatchAdCompletionResult | null>(null);

  // Watch For Fun timer state (starts at 2 minutes)
  const [funMinutes, setFunMinutes] = useState<number>(FUN_MIN_MINUTES);
  const [funTotalElapsed, setFunTotalElapsed] = useState(0);
  const [funPhase, setFunPhase] = useState<'play' | 'rest'>('play');
  const [funPhaseElapsed, setFunPhaseElapsed] = useState(0);
  const [funRoundsCompleted, setFunRoundsCompleted] = useState(0);

  const adStartTimestampRef = useRef<number | null>(null);
  const adRewardClaimedRef = useRef(false);
  const adResultRef = useRef<WatchAdCompletionResult | null>(null);
  const funCompletedRoundsRef = useRef(0);
  const onCompleteWatchAdRef = useRef(onCompleteWatchAd);
  onCompleteWatchAdRef.current = onCompleteWatchAd;

  const showToast = (msg: string) => {
    setStoreToast(msg);
    setTimeout(() => setStoreToast(null), 3600);
  };

  const nextAdTier = getWatchAdRewardTier(dailyAdsWatched);

  useEffect(() => {
    if (!adSponsorLaunched || (!adModalOpen && adTarget.kind !== 'fun')) return;

    const evaluateAdProgress = () => {
      const startTs = adStartTimestampRef.current;
      if (!startTs) return;
      const elapsed = Math.max(0, (Date.now() - startTs) / 1000);

      // Mode 1: Watch For Fun — plays 20s ad -> returns to game -> auto-launches next 20s ad until chosen timer hits 00:00
      // Every 20 seconds watched removes 20 seconds directly from the user's chosen timer.
      if (adTarget.kind === 'fun') {
        const totalDuration = funMinutes * 60;
        const totalRoundsTarget = Math.floor(totalDuration / AD_AUTO_STOP_SECONDS);
        const cycleLength = AD_AUTO_STOP_SECONDS + FUN_RETURN_SECONDS;
        const cycleIdx = Math.floor(elapsed / cycleLength);
        const posInCycle = elapsed - cycleIdx * cycleLength;
        const inGameReturn = posInCycle >= AD_AUTO_STOP_SECONDS;
        const watchedInCycle = Math.min(AD_AUTO_STOP_SECONDS, posInCycle);
        const totalWatched = Math.min(
          totalDuration,
          cycleIdx * AD_AUTO_STOP_SECONDS + watchedInCycle
        );
        const finishedRounds = Math.min(
          totalRoundsTarget,
          inGameReturn ? cycleIdx + 1 : cycleIdx
        );

        // Log each completed 20s ad round cleanly
        while (funCompletedRoundsRef.current < finishedRounds) {
          funCompletedRoundsRef.current += 1;
          onCompleteWatchAdRef.current({ kind: 'fun' });
        }

        if (totalWatched >= totalDuration) {
          while (funCompletedRoundsRef.current < totalRoundsTarget) {
            funCompletedRoundsRef.current += 1;
            onCompleteWatchAdRef.current({ kind: 'fun' });
          }
          const completedCount = funCompletedRoundsRef.current;
          adStartTimestampRef.current = null;
          setAdSponsorLaunched(false);
          setAdModalOpen(false);
          setFunTotalElapsed(0);
          setFunPhaseElapsed(0);
          setFunPhase('play');
          setFunRoundsCompleted(0);
          setAdFocusLabel(null);
          soundEngine.startAmbientLoop();
          soundEngine.playUIClick('deploy');
          showToast(
            `Watch For Fun timer finished (${formatMmSs(totalDuration)} watched · ${completedCount} ${completedCount === 1 ? 'ad' : 'ads'}) — stopped!`
          );
          return;
        }

        setFunTotalElapsed(totalWatched);
        setFunPhase(inGameReturn ? 'rest' : 'play');
        setFunPhaseElapsed(inGameReturn ? posInCycle - AD_AUTO_STOP_SECONDS : posInCycle);
        setFunRoundsCompleted(funCompletedRoundsRef.current);
        setAdElapsedSeconds(inGameReturn ? AD_AUTO_STOP_SECONDS : posInCycle);
        // Hide the ad modal while briefly returned to the game, then auto-reopen for the next 20s ad
        setAdModalOpen(!inGameReturn);
        return;
      }

      // Mode 2: Standard individual rewards (10s unlock, 20s automatic ad stop & exit)
      setAdElapsedSeconds(Math.min(AD_COUNTDOWN_SECONDS, elapsed));

      if (elapsed >= AD_REWARD_UNLOCK_SECONDS && !adRewardClaimedRef.current) {
        adRewardClaimedRef.current = true;
        const result = onCompleteWatchAdRef.current(adTarget);
        adResultRef.current = result;
        setAdResult(result);
        soundEngine.playUIClick('deploy');
        soundEngine.playPowerUp('quad_damage');
      }

      if (elapsed >= AD_AUTO_STOP_SECONDS) {
        const result = adRewardClaimedRef.current ? adResultRef.current : null;
        adStartTimestampRef.current = null;
        adResultRef.current = null;
        setAdSponsorLaunched(false);
        setAdModalOpen(false);
        setAdElapsedSeconds(0);
        setAdFocusLabel(null);
        setAdResult(null);
        soundEngine.startAmbientLoop();
        soundEngine.playUIClick('deploy');

        if (result?.rewardKind === 'currency') {
          showToast(
            `Ad auto-stopped at 20s! Reward added: +${result.rewardCredits.toLocaleString()} C & +${result.rewardCP.toLocaleString()} CP.`
          );
        } else if (result?.rewardKind === 'hero') {
          showToast(
            result.unlockedOperatorNames.length > 0
              ? `Ad auto-stopped at 20s! Hero unlocked: ${result.unlockedOperatorNames.join(', ')}!`
              : `Ad auto-stopped at 20s! ${result.heroProgressLabel || 'Hero progress updated!'}`
          );
        } else if (result?.rewardKind === 'trial') {
          showToast(
            result.unlockedTrialSkinName
              ? `Ad auto-stopped at 20s! 2-Game Trial active: ${result.unlockedTrialSkinName}.`
              : 'Ad auto-stopped at 20s! Individual trial updated.'
          );
        } else {
          showToast('Ad auto-stopped at 20s! Individual reward added.');
        }
      }
    };

    evaluateAdProgress();
    const interval = window.setInterval(evaluateAdProgress, 250);
    const onResume = () => evaluateAdProgress();
    window.addEventListener('focus', onResume);
    document.addEventListener('visibilitychange', onResume);

    return () => {
      window.clearInterval(interval);
      window.removeEventListener('focus', onResume);
      document.removeEventListener('visibilitychange', onResume);
    };
  }, [adModalOpen, adSponsorLaunched, adTarget, funMinutes]);

  const startWatchAd = (target: AdRewardTarget, focusLabel?: string) => {
    soundEngine.playUIClick('select');
    adRewardClaimedRef.current = false;
    adResultRef.current = null;
    funCompletedRoundsRef.current = 0;
    adStartTimestampRef.current = null;
    setAdTarget(target);
    setAdFocusLabel(focusLabel || null);
    setAdResult(null);
    setAdSponsorLaunched(false);
    setAdElapsedSeconds(0);
    setFunTotalElapsed(0);
    setFunPhase('play');
    setFunPhaseElapsed(0);
    setFunRoundsCompleted(0);
    setAdModalOpen(true);
  };

  const handleLaunchSponsorAd = () => {
    soundEngine.playUIClick('select');
    soundEngine.stopAmbientLoop();
    adRewardClaimedRef.current = false;
    adResultRef.current = null;
    funCompletedRoundsRef.current = 0;
    adStartTimestampRef.current = Date.now();
    setAdResult(null);
    setAdElapsedSeconds(0);
    setFunTotalElapsed(0);
    setFunPhase('play');
    setFunPhaseElapsed(0);
    setFunRoundsCompleted(0);
    setAdSponsorLaunched(true);
  };

  const closeAdModal = () => {
    if (adTarget.kind === 'fun') {
      if (adSponsorLaunched) {
        const remainingLeft = Math.max(0, funMinutes * 60 - funTotalElapsed);
        soundEngine.startAmbientLoop();
        showToast(
          `Exited Watch For Fun early (${formatMmSs(remainingLeft)} left · ${funRoundsCompleted} ${funRoundsCompleted === 1 ? 'round' : 'rounds'} watched) — timer stopped.`
        );
      }
    } else if (!adRewardClaimedRef.current) {
      soundEngine.startAmbientLoop();
      if (adSponsorLaunched && adElapsedSeconds < AD_REWARD_UNLOCK_SECONDS) {
        showToast(
          `Ad closed before ${AD_REWARD_UNLOCK_SECONDS}s (${Math.floor(adElapsedSeconds)}s watched) — no reward earned.`
        );
      }
    } else {
      soundEngine.startAmbientLoop();
    }
    soundEngine.playUIClick('back');
    adStartTimestampRef.current = null;
    adResultRef.current = null;
    setAdModalOpen(false);
    setAdSponsorLaunched(false);
    setAdElapsedSeconds(0);
    setFunTotalElapsed(0);
    setFunPhase('play');
    setFunPhaseElapsed(0);
    setFunRoundsCompleted(0);
    setAdResult(null);
    setAdFocusLabel(null);
  };

  const multiSkinOperators = operators.filter(op => op.skins.length > 1);
  const visibleTransformOperators = (
    transformOpFilter === 'all'
      ? [...multiSkinOperators].sort((a, b) => Number(b.unlocked) - Number(a.unlocked))
      : transformOpFilter === 'owned'
      ? multiSkinOperators.filter(o => o.unlocked)
      : multiSkinOperators.filter(o => o.id === transformOpFilter)
  );

  const filteredHeroes = operators.filter(
    op => heroFilter === 'all' || (op.category || 'normal') === heroFilter
  );

  // Sort locked for-sale heroes first, owned starters at end
  const sortedHeroes = [...filteredHeroes].sort((a, b) => Number(a.unlocked) - Number(b.unlocked));

  const handleBuyHero = (op: OperatorData, currency: 'credits' | 'cp') => {
    const ok = onPurchaseOperator(op, currency);
    if (ok) {
      soundEngine.playUIClick('deploy');
      soundEngine.playPowerUp('quad_damage');
      showToast(`Recruited ${op.name} (Base Look)! Transformations are sold individually.`);
    } else {
      soundEngine.playUIClick('select');
      const needed =
        currency === 'credits'
          ? `${(op.priceCredits || 2000).toLocaleString()} Credits`
          : `${(op.priceCP || 400).toLocaleString()} CP`;
      showToast(`Insufficient balance (Need ${needed}). Try Watch Ads or Daily Missions!`);
    }
  };

  const handlePurchaseForm = (skinId: string, currency: 'credits' | 'cp', name: string) => {
    const res = onPurchaseSkin(skinId, currency);
    if (res.ok) {
      soundEngine.playUIClick('deploy');
      soundEngine.playPowerUp('quad_damage');
      showToast(`Permanently Unlocked ${name}!`);
    } else {
      soundEngine.playUIClick('select');
      showToast(res.reason || 'Unable to unlock transformation.');
    }
  };

  const storeCrates = [
    {
      id: 'item_samurai',
      title: "Samurai's Soul Mythic Series",
      subtitle: 'Legendary Damascus & Katana Blueprint',
      cost: 450,
      badge: 'MYTHIC DRAW',
      color: 'from-amber-600 to-red-600',
    },
    {
      id: 'item_cyber_crate',
      title: 'Neon Overclock Crate',
      subtitle: '5 Epic Cyber Glitch Camouflages',
      cost: 160,
      badge: 'FEATURED',
      color: 'from-cyan-600 to-blue-600',
    },
    {
      id: 'item_apex_pack',
      title: 'Titan Exosuit Bundle',
      subtitle: 'Includes Reaper Heavy Exoskeleton Skin',
      cost: 320,
      badge: 'LIMITED TIME',
      color: 'from-purple-600 to-indigo-600',
    },
  ];

  const adCountdownLeft = Math.max(0, Math.ceil(AD_COUNTDOWN_SECONDS - adElapsedSeconds));
  const adSecondsRemainingToUnlock = Math.max(
    0,
    Math.ceil(AD_REWARD_UNLOCK_SECONDS - adElapsedSeconds)
  );
  const adSecondsRemainingToAutoStop = Math.max(
    0,
    Math.ceil(AD_AUTO_STOP_SECONDS - adElapsedSeconds)
  );
  const elapsedPct = Math.min(
    100,
    Math.round((adElapsedSeconds / AD_AUTO_STOP_SECONDS) * 100)
  );
  const funTotalDurationSeconds = funMinutes * 60;
  const funMasterRemaining = Math.max(0, funTotalDurationSeconds - funTotalElapsed);
  const funCyclePct =
    funPhase === 'play'
      ? Math.min(100, Math.round((funPhaseElapsed / AD_AUTO_STOP_SECONDS) * 100))
      : Math.min(100, Math.round((funPhaseElapsed / FUN_RETURN_SECONDS) * 100));
  const funSlideIndex =
    adTarget.kind === 'fun'
      ? funRoundsCompleted % AD_SHOWCASE_SLIDES.length
      : Math.floor(adElapsedSeconds) % AD_SHOWCASE_SLIDES.length;
  const currentSlide = AD_SHOWCASE_SLIDES[funSlideIndex];
  const isFunReturnedToGame =
    adTarget.kind === 'fun' && adSponsorLaunched && !adModalOpen && funPhase === 'rest';

  return (
    <div className="absolute inset-0 z-40 h-dvh bg-[#080a0f] text-white flex flex-col overflow-hidden select-none">
      {storeToast && (
        <div className="absolute top-14 left-1/2 -translate-x-1/2 z-50 px-4 py-1.5 rounded bg-zinc-950/95 border border-amber-400 text-amber-300 text-xs font-mono-tactical font-bold shadow-xl text-center max-w-[92vw]">
          {storeToast}
        </div>
      )}

      {/* RETURNED TO GAME BANNER BETWEEN 20s WATCH FOR FUN ADS */}
      {isFunReturnedToGame && (
        <div className="px-3 lg:px-6 py-2 bg-cyan-950/95 border-b border-cyan-400/70 flex flex-wrap items-center justify-between gap-2 z-50 shrink-0">
          <div className="flex items-center space-x-2 text-xs font-mono-tactical text-cyan-200">
            <Tv className="w-4 h-4 text-cyan-400 animate-pulse shrink-0" />
            <span>
              <strong>RETURNED TO GAME (-20s)</strong> · Round #{funRoundsCompleted} complete ·{' '}
              <strong className="text-white">{formatMmSs(funMasterRemaining)}</strong> left · Next 20s ad in{' '}
              <strong>{Math.max(1, Math.ceil(FUN_RETURN_SECONDS - funPhaseElapsed))}s</strong>...
            </span>
          </div>
          <div className="flex items-center space-x-2 shrink-0">
            <a
              href={ADSTERRA_SMARTLINK_URL}
              target="_blank"
              rel="noopener noreferrer"
              referrerPolicy="no-referrer-when-downgrade"
              className="px-2.5 py-1 rounded bg-zinc-900 hover:bg-zinc-800 border border-zinc-700 text-[10px] font-mono-tactical font-bold text-cyan-300 flex items-center space-x-1"
            >
              <ExternalLink className="w-3 h-3" />
              <span>Open Ad Tab</span>
            </a>
            <button
              onClick={closeAdModal}
              className="px-3 py-1 rounded bg-red-500/25 hover:bg-red-500/40 border border-red-400 text-red-200 text-[10px] font-mono-tactical font-black uppercase flex items-center space-x-1"
            >
              <X className="w-3 h-3" />
              <span>Exit Ads &amp; Stop Timer</span>
            </button>
          </div>
        </div>
      )}

      {/* FULL-SCREEN IN-APP AD VIEWER (ADAPTS TO PORTRAIT & LANDSCAPE ROTATION) */}
      {adModalOpen && adSponsorLaunched && (
        <div
          className="fixed inset-0 z-[80] w-full h-dvh bg-black flex flex-col overflow-hidden"
          style={{
            paddingTop: 'env(safe-area-inset-top)',
            paddingBottom: 'env(safe-area-inset-bottom)',
            paddingLeft: 'env(safe-area-inset-left)',
            paddingRight: 'env(safe-area-inset-right)',
          }}
        >
          {/* Slim Top Bar — Maximizes ad viewport in both sideways landscape and upright portrait */}
          <div className="relative shrink-0 bg-zinc-950/95 border-b border-zinc-800 px-2.5 sm:px-4 h-11 sm:h-12 flex items-center justify-between gap-2">
            <div className="flex items-center gap-2 min-w-0">
              <Tv
                className={`w-4 h-4 shrink-0 ${
                  adTarget.kind === 'fun' ? 'text-cyan-400' : 'text-emerald-400'
                }`}
              />
              <div className="min-w-0 leading-tight">
                <p
                  className={`text-[10px] sm:text-xs font-mono-tactical font-black uppercase tracking-wide truncate ${
                    adTarget.kind === 'fun'
                      ? 'text-cyan-300'
                      : adResult
                      ? 'text-emerald-300'
                      : 'text-amber-300'
                  }`}
                >
                  {adTarget.kind === 'fun'
                    ? `WATCH FOR FUN · ROUND #${funRoundsCompleted + 1}`
                    : adResult
                    ? `10s REWARD UNLOCKED · STOP IN ${adSecondsRemainingToAutoStop}s`
                    : `ADSTERRA AD · ${adSecondsRemainingToUnlock}s TO REWARD`}
                </p>
                <p className="text-[9px] sm:text-[10px] font-mono-tactical text-zinc-400 truncate">
                  {adTarget.kind === 'fun'
                    ? `TIMER LEFT ${formatMmSs(funMasterRemaining)} · NEXT RETURN IN ${Math.max(
                        0,
                        Math.ceil(AD_AUTO_STOP_SECONDS - funPhaseElapsed)
                      )}s`
                    : `${adFocusLabel || 'Currency Reward'} · AUTO-STOP IN ${adSecondsRemainingToAutoStop}s`}
                </p>
              </div>
            </div>

            <div className="flex items-center gap-1.5 sm:gap-2 shrink-0">
              <a
                href={ADSTERRA_SMARTLINK_URL}
                target="_blank"
                rel="noopener noreferrer"
                referrerPolicy="no-referrer-when-downgrade"
                className="px-2 sm:px-2.5 py-1.5 rounded bg-zinc-900 hover:bg-zinc-800 border border-zinc-700 text-[10px] font-mono-tactical font-bold text-cyan-300 flex items-center gap-1"
              >
                <ExternalLink className="w-3 h-3 shrink-0" />
                <span className="hidden sm:inline">Open Tab</span>
              </a>
              <button
                type="button"
                onClick={closeAdModal}
                className={`px-2.5 sm:px-3 py-1.5 rounded text-[10px] font-mono-tactical font-black uppercase flex items-center gap-1 border active:scale-95 transition-all ${
                  adTarget.kind === 'fun'
                    ? 'bg-red-500/25 hover:bg-red-500/40 border-red-400 text-red-100'
                    : adResult
                    ? 'bg-emerald-500/25 hover:bg-emerald-500/40 border-emerald-400 text-emerald-100'
                    : 'bg-red-500/20 hover:bg-red-500/35 border-red-400/80 text-red-200'
                }`}
              >
                <X className="w-3.5 h-3.5 shrink-0" />
                <span>
                  {adTarget.kind === 'fun'
                    ? 'Stop'
                    : adResult
                    ? 'Done'
                    : 'Close'}
                </span>
              </button>
            </div>

            {/* Integrated progress bar along the bottom edge of the top bar */}
            <div className="absolute bottom-0 left-0 right-0 h-1 bg-zinc-900 overflow-hidden">
              <div
                className={`h-full transition-all duration-200 ${
                  adTarget.kind === 'fun'
                    ? 'bg-gradient-to-r from-cyan-400 to-emerald-400'
                    : 'bg-gradient-to-r from-emerald-500 to-amber-400'
                }`}
                style={{ width: `${adTarget.kind === 'fun' ? funCyclePct : elapsedPct}%` }}
              />
              {adTarget.kind !== 'fun' && (
                <div
                  className="absolute top-0 bottom-0 left-1/2 w-0.5 bg-white/90"
                  title="10s Reward Unlock"
                />
              )}
            </div>
          </div>

          {/* Full-Bleed Ad Viewport (fills remaining screen in portrait & landscape) */}
          <div className="relative flex-1 min-h-0 w-full bg-black overflow-hidden">
            {/* Fallback layer shown behind the iframe if an advertiser blocks framing */}
            <div
              className={`absolute inset-0 z-0 bg-gradient-to-br ${currentSlide.accent} flex flex-col items-center justify-center p-4 sm:p-6 text-center`}
            >
              <div className="max-w-sm w-full rounded-xl bg-black/75 border border-white/20 backdrop-blur-sm p-4 sm:p-5 space-y-3 shadow-2xl">
                <p className="text-[10px] font-mono-tactical uppercase tracking-widest text-amber-300 font-bold">
                  {ADSTERRA_SMARTLINK_META.placementName} · #{ADSTERRA_SMARTLINK_META.placementId}
                </p>
                <h3 className="text-lg sm:text-xl font-heading font-black uppercase text-white">
                  {adFocusLabel || currentSlide.hero}
                </h3>
                <p className="text-xs text-zinc-200 leading-relaxed">
                  Loading sponsor offer full-screen. If this page stays blank because the advertiser blocks in-app frames, open it directly below.
                </p>
                <a
                  href={ADSTERRA_SMARTLINK_URL}
                  target="_blank"
                  rel="noopener noreferrer"
                  referrerPolicy="no-referrer-when-downgrade"
                  className="inline-flex items-center justify-center gap-2 w-full py-2.5 px-4 rounded-lg bg-emerald-500 hover:bg-emerald-400 text-black text-xs font-mono-tactical font-black uppercase tracking-wider shadow-lg active:scale-95 transition-all"
                >
                  <ExternalLink className="w-4 h-4" />
                  <span>Open Ad Directly</span>
                </a>
              </div>
            </div>

            <iframe
              key={
                adTarget.kind === 'fun'
                  ? `fun-ad-smartlink-${funRoundsCompleted}`
                  : `reward-ad-smartlink-${adTarget.kind}-${adFocusLabel || 'std'}`
              }
              src={ADSTERRA_SMARTLINK_URL}
              title={
                adTarget.kind === 'fun'
                  ? `Adsterra Smartlink Round ${funRoundsCompleted + 1}`
                  : 'Adsterra Smartlink Rewarded Ad'
              }
              allow="autoplay; fullscreen; encrypted-media; picture-in-picture"
              allowFullScreen
              sandbox="allow-scripts allow-forms allow-same-origin allow-presentation allow-popups allow-popups-to-escape-sandbox"
              referrerPolicy="no-referrer-when-downgrade"
              className="relative z-10 w-full h-full border-0 bg-transparent"
            />
          </div>

          {/* Slim Footer Bar — Live reward confirmation without eating vertical space */}
          <div className="shrink-0 bg-zinc-950/95 border-t border-zinc-800 px-3 sm:px-4 py-1.5 flex flex-wrap items-center justify-between gap-2 text-[10px] font-mono-tactical">
            {adTarget.kind === 'fun' ? (
              <>
                <span className="text-zinc-300">
                  20s ADS FINISHED:{' '}
                  <strong className="text-cyan-300">{funRoundsCompleted}</strong> (-
                  {funRoundsCompleted * 20}s)
                </span>
                <span className="text-zinc-400">
                  ROUND: {Math.min(AD_AUTO_STOP_SECONDS, Math.floor(funPhaseElapsed))}s / 20s ·
                  LEFT: {formatMmSs(funMasterRemaining)}
                </span>
              </>
            ) : adResult ? (
              <>
                <span className="text-emerald-300 font-black flex items-center gap-1.5">
                  <CheckCircle2 className="w-3.5 h-3.5 text-emerald-400 shrink-0" />
                  <span>
                    {adResult.rewardKind === 'currency'
                      ? `Reward Added: +${adResult.rewardCredits.toLocaleString()} C & +${adResult.rewardCP.toLocaleString()} CP`
                      : adResult.rewardKind === 'hero'
                      ? adResult.unlockedOperatorNames.length > 0
                        ? `Unlocked ${adResult.unlockedOperatorNames.join(', ')}!`
                        : adResult.heroProgressLabel || 'Hero +1 Ad'
                      : adResult.unlockedTrialSkinName
                      ? `2-Game Trial Active: ${adResult.unlockedTrialSkinName}`
                      : 'Reward Added!'}
                  </span>
                </span>
                <span className="text-emerald-400 font-bold">
                  AUTO-STOP IN {adSecondsRemainingToAutoStop}s
                </span>
              </>
            ) : (
              <>
                <span className="text-amber-300 font-bold">
                  Wait {adSecondsRemainingToUnlock}s to unlock reward (closing early gives 0)
                </span>
                <span className="text-zinc-400">
                  {elapsedPct}% · {Math.min(AD_AUTO_STOP_SECONDS, Math.floor(adElapsedSeconds))}s / 20s
                </span>
              </>
            )}
          </div>
        </div>
      )}

      {/* PRE-LAUNCH AD SETUP MODAL (BEFORE FULL-SCREEN VIEW OPENS) */}
      {adModalOpen && !adSponsorLaunched && (
        <div className="fixed inset-0 z-[70] bg-black/90 backdrop-blur-md flex items-center justify-center p-2 sm:p-4 overflow-y-auto">
          <div className="w-full max-w-xl max-h-[94dvh] flex flex-col bg-zinc-950 border border-emerald-500/50 rounded-xl overflow-hidden shadow-2xl">
            <div className="px-4 py-3 bg-zinc-900 border-b border-zinc-800 flex items-center justify-between gap-2 shrink-0">
              <div className="flex items-center space-x-2 min-w-0">
                <Tv className="w-4 h-4 text-emerald-400 shrink-0" />
                <span className="text-xs font-mono-tactical font-black uppercase tracking-wider text-emerald-300 truncate">
                  {adTarget.kind === 'fun'
                    ? `WATCH FOR FUN TIMER (${funMinutes} MIN DEFAULT)`
                    : adFocusLabel
                    ? `INDIVIDUAL AD · ${adFocusLabel.toUpperCase()}`
                    : 'INDIVIDUAL CURRENCY AD'}
                </span>
              </div>
              <button
                onClick={closeAdModal}
                className="px-2.5 py-1 rounded text-[10px] font-mono-tactical font-bold flex items-center space-x-1 shrink-0 bg-zinc-800 hover:bg-zinc-700 text-zinc-300"
              >
                <X className="w-3.5 h-3.5" />
                <span>Cancel</span>
              </button>
            </div>

            {adTarget.kind === 'fun' ? (
              <div className="p-4 sm:p-5 space-y-3 sm:space-y-4 overflow-y-auto min-h-0">
                <div
                  className={`min-h-[132px] sm:min-h-[164px] rounded-lg bg-gradient-to-br ${currentSlide.accent} p-4 sm:p-5 flex flex-col justify-between gap-3 relative overflow-hidden border border-white/15 transition-all duration-300`}
                >
                  <div className="flex items-center justify-between gap-2 relative z-10">
                    <span className="px-2.5 py-0.5 rounded bg-black/65 border border-white/20 text-[10px] font-mono-tactical font-bold text-amber-300 uppercase">
                      ADSTERRA SMARTLINK · {ADSTERRA_SMARTLINK_META.placementName.toUpperCase()}
                    </span>
                    <span className="px-3 py-1 rounded bg-black/75 border border-cyan-400/60 text-xs font-mono-tactical font-black text-cyan-300 shrink-0">
                      TIMER: {formatMmSs(funTotalDurationSeconds)}
                    </span>
                  </div>

                  <div className="relative z-10">
                    <p className="text-[11px] font-mono-tactical uppercase tracking-widest text-white/80">
                      FULL-SCREEN IN-APP VIEW (PORTRAIT &amp; LANDSCAPE)
                    </p>
                    <h3 className="text-xl sm:text-2xl font-heading font-black uppercase text-white drop-shadow">
                      {currentSlide.hero}
                    </h3>
                    <p className="text-xs text-white/90 mt-1">
                      Each 20s ad opens full-screen inside the app for both upright and rotated screens, returns briefly, then launches the next round.
                    </p>
                  </div>
                </div>

                <div className="space-y-3">
                  <div className="p-3 rounded-lg bg-zinc-900/90 border border-zinc-800 space-y-2.5">
                    <div className="flex items-center justify-between gap-2 text-xs font-mono-tactical">
                      <span className="text-zinc-300 font-bold uppercase">
                        Choose Watch Duration:
                      </span>
                      <span className="text-cyan-300 font-black">
                        {funMinutes} {funMinutes === 1 ? 'MIN' : 'MINS'} ({formatMmSs(funTotalDurationSeconds)} · {Math.floor(funTotalDurationSeconds / 20)} × 20s)
                      </span>
                    </div>

                    <div className="flex flex-wrap items-center gap-1.5">
                      {FUN_PRESET_MINUTES.map(mins => (
                        <button
                          key={mins}
                          type="button"
                          onClick={() => {
                            soundEngine.playUIClick('tab');
                            setFunMinutes(mins);
                          }}
                          className={`px-2.5 py-1 rounded text-[11px] font-mono-tactical font-bold border transition-all ${
                            funMinutes === mins
                              ? 'bg-cyan-400 text-black border-cyan-200'
                              : 'bg-zinc-950 text-zinc-300 border-zinc-700 hover:border-cyan-400/60'
                          }`}
                        >
                          {mins}m
                        </button>
                      ))}
                      <div className="ml-auto flex items-center space-x-1">
                        <button
                          type="button"
                          onClick={() => {
                            soundEngine.playUIClick('tab');
                            setFunMinutes(m => Math.max(FUN_MIN_MINUTES, m - 1));
                          }}
                          className="px-2.5 py-1 rounded bg-zinc-800 hover:bg-zinc-700 border border-zinc-600 text-xs font-mono-tactical font-black"
                        >
                          -1m
                        </button>
                        <button
                          type="button"
                          onClick={() => {
                            soundEngine.playUIClick('tab');
                            setFunMinutes(m => Math.min(FUN_MAX_MINUTES, m + 1));
                          }}
                          className="px-2.5 py-1 rounded bg-zinc-800 hover:bg-zinc-700 border border-zinc-600 text-xs font-mono-tactical font-black"
                        >
                          +1m
                        </button>
                      </div>
                    </div>
                  </div>

                  <button
                    type="button"
                    onClick={handleLaunchSponsorAd}
                    className="w-full py-3.5 px-4 rounded-lg bg-cyan-400 hover:bg-cyan-300 text-black text-xs lg:text-sm font-mono-tactical font-black uppercase tracking-wider flex items-center justify-center space-x-2 shadow-lg shadow-cyan-500/25 active:scale-95 transition-all"
                  >
                    <Play className="w-4 h-4 fill-current" />
                    <span>
                      START FULL-SCREEN {funMinutes}m WATCH ({Math.floor(funTotalDurationSeconds / 20)} × 20s)
                    </span>
                  </button>

                  <div className="flex items-center justify-center">
                    <a
                      href={ADSTERRA_SMARTLINK_URL}
                      target="_blank"
                      rel="noopener noreferrer"
                      referrerPolicy="no-referrer-when-downgrade"
                      className="text-[11px] font-mono-tactical text-cyan-300 hover:text-cyan-200 underline underline-offset-2 flex items-center space-x-1"
                    >
                      <ExternalLink className="w-3 h-3" />
                      <span>Open Smartlink in Browser Tab Instead</span>
                    </a>
                  </div>
                </div>
              </div>
            ) : (
              <div className="p-4 sm:p-5 space-y-3 sm:space-y-4 overflow-y-auto min-h-0">
                <div
                  className={`min-h-[132px] sm:min-h-[164px] rounded-lg bg-gradient-to-br ${currentSlide.accent} p-4 sm:p-5 flex flex-col justify-between gap-3 relative overflow-hidden border border-white/15`}
                >
                  <div className="flex items-center justify-between gap-2 relative z-10">
                    <span className="px-2.5 py-0.5 rounded bg-black/65 border border-white/20 text-[10px] font-mono-tactical font-bold text-amber-300 uppercase">
                      ADSTERRA SMARTLINK · {ADSTERRA_SMARTLINK_META.placementName.toUpperCase()}
                    </span>
                    <span className="px-3 py-1 rounded bg-black/75 border border-emerald-400/60 text-xs font-mono-tactical font-black text-emerald-300 shrink-0">
                      10s REWARD · 20s STOP
                    </span>
                  </div>

                  <div className="relative z-10">
                    <p className="text-[11px] font-mono-tactical uppercase tracking-widest text-white/80">
                      {adTarget.kind === 'trial'
                        ? 'INDIVIDUAL 2-GAME TRANSFORMATION TRIAL'
                        : adTarget.kind === 'hero'
                        ? 'INDIVIDUAL HERO AD UNLOCK'
                        : 'INDIVIDUAL C & CP CURRENCY REWARD'}
                    </p>
                    <h3 className="text-xl sm:text-2xl font-heading font-black uppercase text-white drop-shadow">
                      {adFocusLabel || currentSlide.hero}
                    </h3>
                    <p className="text-xs text-white/90 mt-1">
                      Opens full-screen inside the app for both portrait and landscape rotation. Unlocks at 10s and auto-closes at 20s.
                    </p>
                  </div>
                </div>

                <div className="space-y-3">
                  <p className="text-xs text-zinc-300 font-mono-tactical text-center">
                    {adTarget.kind === 'trial' ? (
                      <>
                        Watch the full-screen ad (<strong className="text-white">10s</strong> unlock ·{' '}
                        <strong className="text-emerald-300">20s</strong> auto-stop) to unlock ONLY{' '}
                        <strong className="text-cyan-300">{adFocusLabel}</strong> for{' '}
                        <strong className="text-white">2 Games</strong>.
                      </>
                    ) : adTarget.kind === 'hero' ? (
                      <>
                        Watch the full-screen ad (<strong className="text-white">10s</strong> unlock ·{' '}
                        <strong className="text-emerald-300">20s</strong> auto-stop) to advance ONLY{' '}
                        <strong className="text-emerald-300">{adFocusLabel}</strong> by +1 Ad.
                      </>
                    ) : (
                      <>
                        Watch the full-screen ad (<strong className="text-white">10s</strong> unlock ·{' '}
                        <strong className="text-emerald-300">20s</strong> auto-stop) to earn ONLY{' '}
                        <strong className="text-white">
                          +{nextAdTier.rewardCredits.toLocaleString()} C
                        </strong>{' '}
                        &amp;{' '}
                        <strong className="text-amber-400">
                          +{nextAdTier.rewardCP.toLocaleString()} CP
                        </strong>
                        .
                      </>
                    )}
                  </p>
                  <button
                    type="button"
                    onClick={handleLaunchSponsorAd}
                    className="w-full py-3.5 px-4 rounded-lg bg-emerald-500 hover:bg-emerald-400 text-black text-xs lg:text-sm font-mono-tactical font-black uppercase tracking-wider flex items-center justify-center space-x-2 shadow-lg shadow-emerald-500/25 active:scale-95 transition-all"
                  >
                    <Play className="w-4 h-4 fill-current" />
                    <span>
                      {adTarget.kind === 'trial'
                        ? 'PLAY FULL-SCREEN AD (10s REWARD · 20s STOP)'
                        : adTarget.kind === 'hero'
                        ? `PLAY FULL-SCREEN AD (+1 FOR ${adFocusLabel?.toUpperCase() || 'HERO'})`
                        : `PLAY FULL-SCREEN AD (+${nextAdTier.rewardCredits.toLocaleString()} C / +${nextAdTier.rewardCP} CP)`}
                    </span>
                  </button>

                  <div className="flex items-center justify-center">
                    <a
                      href={ADSTERRA_SMARTLINK_URL}
                      target="_blank"
                      rel="noopener noreferrer"
                      referrerPolicy="no-referrer-when-downgrade"
                      className="text-[11px] font-mono-tactical text-emerald-300 hover:text-emerald-200 underline underline-offset-2 flex items-center space-x-1"
                    >
                      <ExternalLink className="w-3 h-3" />
                      <span>Open Smartlink in Browser Tab Instead</span>
                    </a>
                  </div>
                </div>
              </div>
            )}
          </div>
        </div>
      )}

      {/* Header */}
      <div className="h-11 lg:h-14 px-3 lg:px-6 flex items-center justify-between gap-2 border-b border-zinc-800/80 bg-zinc-950/80 z-10 backdrop-blur-sm shrink-0">
        <div className="flex items-center space-x-2 lg:space-x-4 min-w-0">
          <button
            onClick={() => {
              if (adSponsorLaunched) {
                adStartTimestampRef.current = null;
                setAdSponsorLaunched(false);
                setAdModalOpen(false);
                soundEngine.startAmbientLoop();
              }
              soundEngine.playUIClick('back');
              onBack();
            }}
            className="flex items-center space-x-1.5 text-zinc-300 hover:text-amber-400 font-heading uppercase text-xs lg:text-sm tracking-widest px-2.5 py-1 lg:px-3 lg:py-1.5 rounded bg-zinc-900 border border-zinc-700/60 active:scale-95 transition-all shrink-0"
          >
            <ArrowLeft className="w-3.5 h-3.5 lg:w-4 lg:h-4" />
            <span>Back</span>
          </button>
          <div className="h-4 w-px bg-zinc-700 shrink-0" />
          <h1 className="text-sm lg:text-xl font-bold font-heading uppercase tracking-wider text-white flex items-center space-x-2 min-w-0">
            <span className="text-amber-400 whitespace-nowrap">STORE</span>
            <span className="hidden sm:inline-block text-xs px-2 py-0.5 rounded bg-amber-500/10 text-amber-300 font-mono-tactical border border-amber-500/30 whitespace-nowrap">
              HEROES · WATCH ADS · TRANSFORMATIONS
            </span>
          </h1>
        </div>

        {/* Live Currency Display */}
        <div className="flex items-center space-x-2 shrink-0">
          <button
            onClick={() => {
              soundEngine.playUIClick('tab');
              setActiveTab('watch_ads');
            }}
            className="hidden md:flex items-center space-x-1 px-2.5 py-1 rounded bg-emerald-500/20 border border-emerald-400/60 hover:bg-emerald-500/30 text-[10px] font-mono-tactical font-black text-emerald-300"
          >
            <Tv className="w-3 h-3" />
            <span>FREE C &amp; CP ADS</span>
          </button>
          {onOpenMissions && (
            <button
              onClick={() => {
                soundEngine.playUIClick('tab');
                onOpenMissions();
              }}
              className="hidden sm:flex items-center space-x-1 px-2.5 py-1 rounded bg-zinc-900 border border-zinc-700 hover:border-amber-400 text-[10px] font-mono-tactical font-bold text-zinc-300"
            >
              <Target className="w-3 h-3 text-emerald-400" />
              <span>MISSIONS</span>
            </button>
          )}
          <div className="flex items-center space-x-1.5 px-2.5 py-1 rounded bg-zinc-900 border border-zinc-800 text-[11px] lg:text-xs font-mono-tactical">
            <span className="w-3.5 h-3.5 lg:w-4 lg:h-4 rounded-full bg-zinc-700 text-[9px] flex items-center justify-center font-bold text-zinc-300">C</span>
            <span className="font-bold text-zinc-200">{credits.toLocaleString()}</span>
          </div>
          <div className="flex items-center space-x-1.5 px-2.5 py-1 rounded bg-zinc-900 border border-amber-500/40 text-[11px] lg:text-xs font-mono-tactical">
            <span className="w-3.5 h-3.5 lg:w-4 lg:h-4 rounded-full bg-amber-500 text-[9px] flex items-center justify-center font-bold text-black">CP</span>
            <span className="font-bold text-amber-400">{cashPoints.toLocaleString()}</span>
          </div>
        </div>
      </div>

      {/* Navigation Sub-Tabs */}
      <div className="px-3 lg:px-6 py-1.5 lg:py-2.5 bg-zinc-950/90 border-b border-zinc-800 flex items-center space-x-2 overflow-x-auto shrink-0">
        <button
          onClick={() => {
            setActiveTab('heroes');
            soundEngine.playUIClick('tab');
          }}
          className={`flex items-center space-x-1.5 px-3 py-1 lg:px-4 lg:py-1.5 rounded text-[10px] lg:text-xs font-mono-tactical font-black uppercase tracking-wider transition-all border whitespace-nowrap shrink-0 ${
            activeTab === 'heroes'
              ? 'bg-amber-500 text-black border-amber-400 shadow-md shadow-amber-500/20'
              : 'bg-zinc-900 text-zinc-400 border-zinc-800 hover:text-white'
          }`}
        >
          <Users className="w-3.5 h-3.5" />
          <span>HERO SHOP ({operators.filter(o => !o.unlocked).length} FOR SALE)</span>
        </button>

        <button
          onClick={() => {
            setActiveTab('watch_ads');
            soundEngine.playUIClick('tab');
          }}
          className={`flex items-center space-x-1.5 px-3 py-1 lg:px-4 lg:py-1.5 rounded text-[10px] lg:text-xs font-mono-tactical font-black uppercase tracking-wider transition-all border whitespace-nowrap shrink-0 ${
            activeTab === 'watch_ads'
              ? 'bg-emerald-500 text-black border-emerald-300 shadow-md shadow-emerald-500/25'
              : 'bg-emerald-950/50 text-emerald-300 border-emerald-500/40 hover:bg-emerald-900/60'
          }`}
        >
          <Tv className="w-3.5 h-3.5" />
          <span>WATCH ADS (FREE C · CP · HEROES)</span>
        </button>

        <button
          onClick={() => {
            setActiveTab('characters');
            soundEngine.playUIClick('tab');
          }}
          className={`flex items-center space-x-1.5 px-3 py-1 lg:px-4 lg:py-1.5 rounded text-[10px] lg:text-xs font-mono-tactical font-black uppercase tracking-wider transition-all border whitespace-nowrap shrink-0 ${
            activeTab === 'characters'
              ? 'bg-amber-500 text-black border-amber-400 shadow-md shadow-amber-500/20'
              : 'bg-zinc-900 text-zinc-400 border-zinc-800 hover:text-white'
          }`}
        >
          <Zap className="w-3.5 h-3.5" />
          <span>TRANSFORMATIONS</span>
        </button>

        <button
          onClick={() => {
            setActiveTab('crates');
            soundEngine.playUIClick('tab');
          }}
          className={`flex items-center space-x-1.5 px-3 py-1 lg:px-4 lg:py-1.5 rounded text-[10px] lg:text-xs font-mono-tactical font-bold uppercase tracking-wider transition-all border whitespace-nowrap shrink-0 ${
            activeTab === 'crates'
              ? 'bg-amber-500 text-black border-amber-400 shadow-md shadow-amber-500/20'
              : 'bg-zinc-900 text-zinc-400 border-zinc-800 hover:text-white'
          }`}
        >
          <ShoppingBag className="w-3.5 h-3.5" />
          <span>SUPPLY CRATES</span>
        </button>
      </div>

      {/* Main Grid Content */}
      <div className="flex-1 min-h-0 overflow-y-auto p-3 lg:p-6 max-w-6xl mx-auto w-full space-y-4 lg:space-y-6">
        {/* WATCH ADS TAB */}
        {activeTab === 'watch_ads' && (
          <div className="space-y-6">
            {/* Hero Callout + Individual Currency Ad + Watch For Fun Timer */}
            <div className="p-4 lg:p-6 rounded-xl bg-gradient-to-br from-emerald-950/80 via-zinc-900 to-zinc-950 border border-emerald-500/40 flex flex-col lg:flex-row lg:items-center lg:justify-between gap-4">
              <div className="space-y-1.5">
                <span className="text-[10px] font-mono-tactical font-black uppercase tracking-widest text-emerald-400 block">
                  // 30s COUNTDOWN · 10s REWARD · 20s AUTO-STOP · WATCH FOR FUN TIMER (2m+)
                </span>
                <h2 className="font-heading font-black text-xl lg:text-3xl text-white uppercase tracking-wide">
                  Watch Ads For Individual Rewards Or Set A Watch For Fun Timer
                </h2>
                <p className="text-xs text-zinc-300 max-w-2xl">
                  Standard rewarded ads unlock at <strong className="text-white">10 seconds</strong> and{' '}
                  <strong className="text-emerald-300">auto-stop at 20 seconds</strong> (closing before 10s gives 0 reward). Or set a{' '}
                  <strong className="text-cyan-300">Watch For Fun Timer</strong> (starts at 2 mins): each 20s ad returns you to the game and immediately sends you into the next 20s ad, removing 20s each round until the timer runs out—or exit early anytime to stop the timer!
                </p>
                <div className="flex flex-wrap items-center gap-3 pt-1 text-[11px] font-mono-tactical">
                  <span className="px-2.5 py-0.5 rounded bg-black/50 border border-emerald-500/30 text-emerald-300">
                    TODAY CURRENCY ADS: {dailyAdsWatched}
                  </span>
                  <span className="px-2.5 py-0.5 rounded bg-black/50 border border-amber-500/30 text-amber-300">
                    LIFETIME TOTAL: {totalAdsWatched} {totalAdsWatched === 1 ? 'AD' : 'ADS'}
                  </span>
                  <a
                    href={ADSTERRA_SMARTLINK_URL}
                    target="_blank"
                    rel="noopener noreferrer"
                    referrerPolicy="no-referrer-when-downgrade"
                    className="px-2.5 py-0.5 rounded bg-black/50 hover:bg-zinc-900 border border-cyan-500/40 text-cyan-300 flex items-center space-x-1 transition-colors"
                  >
                    <ExternalLink className="w-3 h-3" />
                    <span>SPONSOR SMARTLINK</span>
                  </a>
                </div>
              </div>

              <div className="flex flex-col gap-2.5 shrink-0 lg:min-w-[290px]">
                <button
                  onClick={() =>
                    startWatchAd(
                      { kind: 'currency' },
                      `+${nextAdTier.rewardCredits.toLocaleString()} C & +${nextAdTier.rewardCP} CP`
                    )
                  }
                  className="px-5 py-3 rounded-lg bg-emerald-500 hover:bg-emerald-400 text-black font-mono-tactical font-black text-xs lg:text-sm uppercase tracking-wider flex items-center justify-center space-x-2 shadow-lg shadow-emerald-500/25 active:scale-95 transition-all"
                >
                  <Play className="w-4 h-4 fill-current" />
                  <span>
                    EARN CURRENCY (+{nextAdTier.rewardCredits.toLocaleString()} C · +{nextAdTier.rewardCP} CP)
                  </span>
                </button>

                <div className="p-2.5 rounded-lg bg-black/45 border border-cyan-500/40 space-y-2">
                  <div className="flex items-center justify-between text-[10px] font-mono-tactical">
                    <span className="text-cyan-300 font-bold uppercase">WATCH FOR FUN TIMER</span>
                    <div className="flex items-center space-x-1">
                      {FUN_PRESET_MINUTES.map(mins => (
                        <button
                          key={mins}
                          type="button"
                          onClick={() => {
                            soundEngine.playUIClick('tab');
                            setFunMinutes(mins);
                          }}
                          className={`px-1.5 py-0.5 rounded text-[10px] font-bold border transition-all ${
                            funMinutes === mins
                              ? 'bg-cyan-400 text-black border-cyan-200'
                              : 'bg-zinc-900 text-zinc-300 border-zinc-700 hover:border-cyan-400/60'
                          }`}
                        >
                          {mins}m
                        </button>
                      ))}
                    </div>
                  </div>
                  <button
                    onClick={() => startWatchAd({ kind: 'fun' }, `Watch For Fun (${funMinutes}m Timer)`)}
                    className="w-full px-4 py-2 rounded-lg bg-cyan-500/20 hover:bg-cyan-500/30 border border-cyan-400/70 text-cyan-200 font-mono-tactical font-black text-xs uppercase tracking-wider flex items-center justify-center space-x-2 active:scale-95 transition-all"
                  >
                    <Tv className="w-4 h-4" />
                    <span>WATCH FOR FUN ({funMinutes}m · 20s AUTO-RETURN)</span>
                  </button>
                </div>
              </div>
            </div>

            {/* Progressive C & CP Reward Tiers */}
            <div className="space-y-3">
              <div className="flex items-center justify-between">
                <h3 className="font-heading font-black text-sm lg:text-base uppercase tracking-wider text-zinc-200 flex items-center space-x-2">
                  <Gift className="w-4 h-4 text-amber-400" />
                  <span>Daily Currency Ad Reward Progression (Individual)</span>
                </h3>
                <span className="text-[10px] font-mono-tactical text-zinc-400 uppercase">
                  RESETS DAILY AT UTC MIDNIGHT · CURRENCY ONLY
                </span>
              </div>

              <div className="grid grid-cols-2 lg:grid-cols-4 gap-3">
                {WATCH_AD_REWARD_TIERS.map((tier, idx) => {
                  const isCompleted =
                    idx < 3
                      ? dailyAdsWatched >= tier.adNumber
                      : dailyAdsWatched >= 4;
                  const isCurrent =
                    idx < 3
                      ? dailyAdsWatched === idx
                      : dailyAdsWatched >= 3;

                  return (
                    <div
                      key={tier.adNumber}
                      className={`p-3.5 rounded-lg border flex flex-col justify-between space-y-3 transition-all ${
                        isCurrent
                          ? 'bg-emerald-950/40 border-emerald-400 shadow-lg shadow-emerald-500/10'
                          : isCompleted
                          ? 'bg-zinc-900/70 border-emerald-500/35'
                          : 'bg-zinc-900/60 border-zinc-800'
                      }`}
                    >
                      <div className="flex items-center justify-between">
                        <span className="text-[10px] font-mono-tactical font-black uppercase text-zinc-400">
                          {tier.label}
                        </span>
                        <span
                          className={`text-[9px] font-mono-tactical font-bold px-2 py-0.5 rounded uppercase ${
                            isCurrent
                              ? 'bg-emerald-500 text-black'
                              : isCompleted
                              ? 'bg-emerald-500/20 text-emerald-300 border border-emerald-500/40'
                              : 'bg-zinc-800 text-zinc-400'
                          }`}
                        >
                          {isCurrent ? 'NEXT' : isCompleted ? 'DONE' : 'LOCKED'}
                        </span>
                      </div>

                      <div className="space-y-1">
                        <div className="text-lg font-heading font-black text-white">
                          +{tier.rewardCredits.toLocaleString()} C
                        </div>
                        <div className="text-sm font-mono-tactical font-black text-amber-400">
                          +{tier.rewardCP.toLocaleString()} CP
                        </div>
                      </div>

                      {isCurrent && (
                        <button
                          onClick={() =>
                            startWatchAd(
                              { kind: 'currency' },
                              `+${tier.rewardCredits.toLocaleString()} C & +${tier.rewardCP} CP`
                            )
                          }
                          className="w-full py-1.5 rounded bg-emerald-500 hover:bg-emerald-400 text-black text-[11px] font-mono-tactical font-black uppercase flex items-center justify-center space-x-1 active:scale-95"
                        >
                          <Play className="w-3 h-3 fill-current" />
                          <span>Watch Ad Now</span>
                        </button>
                      )}
                    </div>
                  );
                })}
              </div>
            </div>

            {/* Watch Ads Exclusive Hero Unlocks (Strictly Individual Per Hero) */}
            <div className="space-y-3">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <h3 className="font-heading font-black text-sm lg:text-base uppercase tracking-wider text-zinc-200 flex items-center space-x-2">
                  <Sparkles className="w-4 h-4 text-emerald-400" />
                  <span>Unlock Each Featured Hero Individually By Ads</span>
                </h3>
                <span className="text-[10px] font-mono-tactical text-emerald-300 uppercase">
                  EACH HERO TRACKS ITS OWN SEPARATE AD COUNT
                </span>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
                {AD_UNLOCK_HERO_REQUIREMENTS.map(req => {
                  const op = operators.find(o => o.id === req.operatorId);
                  if (!op) return null;
                  const isOwned = op.unlocked;
                  const heroCount = heroAdProgress[req.operatorId] || 0;
                  const progress = Math.min(heroCount, req.requiredAds);
                  const remaining = Math.max(0, req.requiredAds - heroCount);
                  const pct = Math.min(100, Math.round((progress / req.requiredAds) * 100));

                  return (
                    <div
                      key={req.operatorId}
                      className={`p-4 rounded-lg border flex flex-col justify-between space-y-3 ${
                        isOwned
                          ? 'bg-zinc-900/85 border-emerald-500/50'
                          : 'bg-zinc-900/85 border-zinc-700 hover:border-emerald-400/70'
                      }`}
                    >
                      <div className="space-y-2">
                        <div className="flex items-center justify-between">
                          <span className="text-[10px] font-mono-tactical font-bold px-2 py-0.5 rounded uppercase bg-zinc-950 border border-zinc-700 text-amber-300">
                            {(op.category || 'normal').toUpperCase()}
                          </span>
                          <span
                            className={`text-[10px] font-mono-tactical font-bold px-2 py-0.5 rounded uppercase ${
                              isOwned
                                ? 'bg-emerald-500/20 text-emerald-300 border border-emerald-500/40'
                                : 'bg-emerald-950/70 text-emerald-300 border border-emerald-500/40'
                            }`}
                          >
                            {isOwned ? 'UNLOCKED' : `${req.requiredAds} ADS`}
                          </span>
                        </div>

                        <div>
                          <h4 className="font-heading font-black text-lg text-white uppercase">
                            {op.name}
                          </h4>
                          <p className="text-[11px] font-mono-tactical text-amber-400">
                            {op.callsign} · HP {op.health} · SPD {op.speed.toFixed(2)}x
                          </p>
                          <p className="text-xs text-zinc-400 mt-1">{req.tagline}</p>
                        </div>
                      </div>

                      <div className="space-y-2 pt-1">
                        <div className="flex items-center justify-between text-[10px] font-mono-tactical">
                          <span className="text-zinc-400">HERO AD PROGRESS</span>
                          <span className="text-emerald-300 font-bold">
                            {isOwned ? 'COMPLETE' : `${progress} / ${req.requiredAds} ADS`}
                          </span>
                        </div>
                        <div className="w-full h-2 rounded-full bg-zinc-950 border border-zinc-800 overflow-hidden">
                          <div
                            className="h-full bg-gradient-to-r from-emerald-500 to-amber-400 transition-all"
                            style={{ width: `${isOwned ? 100 : pct}%` }}
                          />
                        </div>

                        {isOwned ? (
                          <div className="w-full py-2 rounded bg-emerald-500/15 border border-emerald-500/40 text-emerald-300 text-[11px] font-mono-tactical font-bold flex items-center justify-center space-x-1">
                            <Check className="w-3.5 h-3.5 stroke-[3]" />
                            <span>OWNED IN ROSTER</span>
                          </div>
                        ) : (
                          <button
                            onClick={() => startWatchAd({ kind: 'hero', operatorId: op.id }, op.name)}
                            className="w-full py-2 px-3 rounded bg-emerald-500 hover:bg-emerald-400 text-black text-[11px] font-mono-tactical font-black uppercase flex items-center justify-center space-x-1.5 active:scale-95 transition-all"
                          >
                            <Play className="w-3.5 h-3.5 fill-current" />
                            <span>Watch Ad ({remaining} Left)</span>
                          </button>
                        )}
                      </div>
                    </div>
                  );
                })}
              </div>
            </div>
          </div>
        )}

        {/* HERO SHOP TAB */}
        {activeTab === 'heroes' && (
          <div className="space-y-4">
            <div className="flex flex-wrap items-center justify-between gap-2 pb-2 border-b border-zinc-800">
              <div>
                <span className="text-[10px] font-mono-tactical text-amber-400 uppercase font-black tracking-widest block">
                  // CHARACTER MARKETPLACE · UNLOCK WITH C, CP OR WATCH ADS
                </span>
                <h2 className="font-heading font-black text-lg lg:text-2xl text-white uppercase tracking-wider">
                  Unlock DC, Marvel, Anime &amp; Legendary Heroes
                </h2>
              </div>

              <div className="flex flex-wrap gap-1">
                {STORE_CATEGORIES.map(cat => (
                  <button
                    key={cat.id}
                    onClick={() => {
                      soundEngine.playUIClick('tab');
                      setHeroFilter(cat.id);
                    }}
                    className={`px-2.5 py-1 rounded text-[10px] font-mono-tactical font-bold uppercase border transition-all ${
                      heroFilter === cat.id
                        ? 'bg-amber-500 text-black border-amber-300'
                        : 'bg-zinc-900 text-zinc-400 border-zinc-800 hover:text-white'
                    }`}
                  >
                    {cat.label}
                  </button>
                ))}
              </div>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
              {sortedHeroes.map(op => {
                const isOwned = op.unlocked;
                const priceC = op.priceCredits || 2000;
                const priceCP = op.priceCP || 400;
                const adReq = AD_UNLOCK_HERO_REQUIREMENTS.find(r => r.operatorId === op.id);

                return (
                  <div
                    key={op.id}
                    className={`bg-zinc-900/85 border rounded-lg overflow-hidden flex flex-col justify-between clip-tactical-sm transition-all ${
                      isOwned ? 'border-emerald-500/45' : 'border-zinc-800 hover:border-amber-400/80'
                    }`}
                  >
                    <div className="p-4 space-y-2">
                      <div className="flex items-center justify-between">
                        <span className="text-[10px] font-mono-tactical font-bold px-2 py-0.5 rounded uppercase bg-zinc-950 border border-zinc-700 text-amber-300">
                          {(op.category || 'normal').toUpperCase()}
                        </span>
                        <span
                          className={`text-[10px] font-mono-tactical font-bold px-2 py-0.5 rounded uppercase ${
                            isOwned
                              ? 'bg-emerald-500/20 text-emerald-300 border border-emerald-500/40'
                              : adReq
                              ? 'bg-emerald-950/70 text-emerald-300 border border-emerald-500/40'
                              : 'bg-red-500/15 text-amber-300 border border-amber-500/40'
                          }`}
                        >
                          {isOwned
                            ? 'OWNED'
                            : adReq
                            ? `FREE VIA ${adReq.requiredAds} ADS`
                            : 'FOR SALE'}
                        </span>
                      </div>

                      <div>
                        <h3 className="font-heading font-black text-lg text-white uppercase">
                          {op.name}
                        </h3>
                        <p className="text-[11px] font-mono-tactical text-amber-400">
                          {op.callsign} · HP {op.health} · SPD {op.speed.toFixed(2)}x
                        </p>
                        <p className="text-xs text-zinc-400 mt-1 line-clamp-2">
                          {op.activeSkill.name}: {op.activeSkill.description}
                        </p>
                      </div>
                    </div>

                    <div className="p-3 bg-zinc-950/90 border-t border-zinc-800 space-y-2">
                      {isOwned ? (
                        <div className="w-full py-2 rounded bg-emerald-500/15 border border-emerald-500/40 text-emerald-300 text-xs font-mono-tactical font-bold flex items-center justify-center space-x-1.5">
                          <Check className="w-3.5 h-3.5 stroke-[3]" />
                          <span>UNLOCKED IN ROSTER</span>
                        </div>
                      ) : (
                        <>
                          <div className="grid grid-cols-2 gap-2">
                            <button
                              onClick={() => handleBuyHero(op, 'credits')}
                              className="py-2 px-2 rounded bg-zinc-800 hover:bg-zinc-700 border border-zinc-600 text-white text-[11px] font-mono-tactical font-bold flex items-center justify-center space-x-1 active:scale-95 transition-all"
                            >
                              <Lock className="w-3 h-3 text-zinc-300" />
                              <span>{priceC.toLocaleString()} C</span>
                            </button>
                            <button
                              onClick={() => handleBuyHero(op, 'cp')}
                              className="py-2 px-2 rounded bg-amber-500 hover:bg-amber-400 text-black text-[11px] font-mono-tactical font-black flex items-center justify-center space-x-1 active:scale-95 transition-all"
                            >
                              <Sparkles className="w-3 h-3" />
                              <span>{priceCP.toLocaleString()} CP</span>
                            </button>
                          </div>
                          {adReq && (
                            <button
                              onClick={() => startWatchAd({ kind: 'hero', operatorId: op.id }, op.name)}
                              className="w-full py-1.5 px-2 rounded bg-emerald-500/20 hover:bg-emerald-500/30 border border-emerald-400/60 text-emerald-300 text-[10px] font-mono-tactical font-black uppercase flex items-center justify-center space-x-1.5 active:scale-95 transition-all"
                            >
                              <Tv className="w-3 h-3" />
                              <span>
                                Watch Ads ({Math.min(heroAdProgress[op.id] || 0, adReq.requiredAds)}/{adReq.requiredAds})
                              </span>
                            </button>
                          )}
                        </>
                      )}
                    </div>
                  </div>
                );
              })}
            </div>
          </div>
        )}

        {/* ALL CHARACTER TRANSFORMATIONS MARKETPLACE */}
        {activeTab === 'characters' && (
          <div className="space-y-5">
            <div className="flex flex-wrap items-center justify-between gap-2 pb-2 border-b border-zinc-800">
              <div>
                <span className="text-[10px] font-mono-tactical text-amber-400 uppercase font-black tracking-widest block">
                  // SEQUENTIAL EVOLUTION STORE · PERMANENT BUY OR 2-GAME AD TRIAL
                </span>
                <h2 className="font-heading font-black text-lg lg:text-2xl text-white uppercase tracking-wider">
                  All Character Transformations
                </h2>
                <p className="text-[11px] text-zinc-400 font-mono-tactical mt-0.5">
                  Buying a hero unlocks only their base form. Unlock Tier 1 before Tier 2+ (2.2x–4x base price), or watch an Adsterra ad to try any form for 2 Games!
                </p>
              </div>
            </div>

            {/* Hero Filter Chips */}
            <div className="flex items-center space-x-1.5 overflow-x-auto pb-1">
              {[
                { id: 'all', label: `ALL HEROES (${multiSkinOperators.length})` },
                { id: 'owned', label: `OWNED HEROES (${multiSkinOperators.filter(o => o.unlocked).length})` },
                ...multiSkinOperators.map(o => ({ id: o.id, label: o.name })),
              ].map(chip => (
                <button
                  key={chip.id}
                  onClick={() => {
                    soundEngine.playUIClick('tab');
                    setTransformOpFilter(chip.id);
                  }}
                  className={`px-2.5 py-1 rounded text-[10px] font-mono-tactical uppercase border transition-all whitespace-nowrap shrink-0 ${
                    transformOpFilter === chip.id
                      ? 'bg-amber-500 text-black border-amber-300 font-black'
                      : 'bg-zinc-900 text-zinc-400 border-zinc-800 hover:text-white'
                  }`}
                >
                  {chip.label}
                </button>
              ))}
            </div>

            <div className="space-y-6">
              {visibleTransformOperators.map(op => {
                const paidForms = op.skins.slice(1);
                return (
                  <div key={op.id} className="space-y-3 bg-zinc-950/60 border border-zinc-800/90 rounded-xl p-4">
                    <div className="flex flex-wrap items-center justify-between gap-2 border-b border-zinc-800/80 pb-2">
                      <div className="flex items-center space-x-2">
                        <span className="font-heading font-black text-base lg:text-lg text-white uppercase">
                          {op.name}
                        </span>
                        <span className="text-[10px] font-mono-tactical px-2 py-0.5 rounded bg-zinc-900 border border-zinc-700 text-amber-300 uppercase">
                          {op.skins[0].name} (BASE FREE)
                        </span>
                      </div>
                      <span
                        className={`text-[10px] font-mono-tactical font-bold px-2 py-0.5 rounded uppercase ${
                          op.unlocked
                            ? 'bg-emerald-500/20 text-emerald-300 border border-emerald-500/40'
                            : 'bg-zinc-800 text-zinc-300 border border-zinc-700'
                        }`}
                      >
                        {op.unlocked ? 'HERO OWNED' : 'RECRUIT HERO IN HERO SHOP FIRST'}
                      </span>
                    </div>

                    <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
                      {paidForms.map((form, offsetIdx) => {
                        const formIndex = offsetIdx + 1;
                        const isOwned = unlockedSkinIds.includes(form.id);
                        const trialGamesLeft = adSkinTrials[form.id] || 0;
                        const prevReq = getRequiredPreviousSkin(op, form.id);
                        const missingPrev = Boolean(
                          prevReq && !unlockedSkinIds.includes(prevReq.id)
                        );
                        const isCostlyTier = formIndex >= 2;
                        const priceC = form.priceCredits || 1600;
                        const priceCP = form.priceCP || 350;

                        return (
                          <div
                            key={form.id}
                            className={`bg-zinc-900/85 border rounded-lg overflow-hidden flex flex-col justify-between clip-tactical-sm transition-all shadow-lg ${
                              isOwned
                                ? 'border-emerald-500/55'
                                : trialGamesLeft > 0
                                ? 'border-cyan-400/70'
                                : 'border-zinc-800 hover:border-amber-400/80'
                            }`}
                          >
                            <div
                              className="p-3.5 relative flex flex-col justify-between min-h-[126px] bg-gradient-to-b from-black/50 via-zinc-900 to-zinc-950"
                              style={{
                                borderTop: `4px solid ${form.hairColor || form.primaryColor || '#facc15'}`,
                              }}
                            >
                              <div className="flex justify-between items-start gap-2">
                                <div className="flex items-center space-x-2">
                                  <div
                                    className="w-3.5 h-3.5 rounded-full border border-white/60 shrink-0"
                                    style={{ backgroundColor: form.hairColor || form.primaryColor }}
                                  />
                                  <span className="text-[10px] font-mono-tactical font-black text-amber-400 uppercase tracking-wider">
                                    FORM {formIndex} · {form.multiplier || (isCostlyTier ? 'UPPER TIER' : 'TIER 1')}
                                  </span>
                                </div>
                                <span
                                  className={`text-[9px] font-mono-tactical font-bold px-2 py-0.5 rounded uppercase shrink-0 ${
                                    isOwned
                                      ? 'bg-emerald-500/20 text-emerald-300 border border-emerald-500/40'
                                      : trialGamesLeft > 0
                                      ? 'bg-cyan-500/20 text-cyan-200 border border-cyan-400/60'
                                      : form.rarity === 'Mythic'
                                      ? 'bg-red-500/20 text-red-300 border border-red-500/40'
                                      : 'bg-amber-500/20 text-amber-300 border border-amber-500/40'
                                  }`}
                                >
                                  {isOwned
                                    ? 'OWNED'
                                    : trialGamesLeft > 0
                                    ? `${trialGamesLeft}G TRIAL`
                                    : form.rarity}
                                </span>
                              </div>

                              <div className="mt-2">
                                <h3 className="font-heading font-black text-base text-white uppercase drop-shadow leading-tight">
                                  {form.name}
                                </h3>
                                <p className="text-[11px] text-zinc-300 font-sans leading-snug mt-0.5 line-clamp-2">
                                  {form.transformationLore || `${op.name} awakened combat transformation.`}
                                </p>
                              </div>
                            </div>

                            <div className="p-3 bg-zinc-950/90 border-t border-zinc-800 space-y-2">
                              {isOwned ? (
                                <div className="w-full py-2 rounded bg-emerald-500/15 border border-emerald-500/40 text-emerald-300 text-xs font-mono-tactical font-bold flex items-center justify-center space-x-1.5">
                                  <Check className="w-3.5 h-3.5 stroke-[3]" />
                                  <span>PERMANENTLY UNLOCKED</span>
                                </div>
                              ) : (
                                <>
                                  {!op.unlocked ? (
                                    <button
                                      onClick={() => {
                                        soundEngine.playUIClick('tab');
                                        setActiveTab('heroes');
                                        showToast(`Recruit ${op.name} in Hero Shop first to permanently buy transformations.`);
                                      }}
                                      className="w-full py-2 px-2 rounded bg-zinc-800 hover:bg-zinc-700 border border-zinc-700 text-zinc-300 text-[10px] font-mono-tactical font-bold uppercase flex items-center justify-center space-x-1"
                                    >
                                      <Lock className="w-3 h-3 text-amber-400" />
                                      <span>UNLOCK {op.name.toUpperCase()} FIRST</span>
                                    </button>
                                  ) : missingPrev && prevReq ? (
                                    <button
                                      onClick={() => handlePurchaseForm(form.id, 'cp', form.name)}
                                      className="w-full py-2 px-2 rounded bg-zinc-900 border border-red-500/40 text-red-300 text-[10px] font-mono-tactical font-bold uppercase flex items-center justify-center space-x-1"
                                    >
                                      <Lock className="w-3 h-3 shrink-0" />
                                      <span className="truncate">REQUIRES: {prevReq.name}</span>
                                    </button>
                                  ) : (
                                    <div className="grid grid-cols-2 gap-1.5">
                                      <button
                                        onClick={() => handlePurchaseForm(form.id, 'credits', form.name)}
                                        className="py-1.5 px-2 rounded bg-zinc-800 hover:bg-zinc-700 border border-zinc-600 text-white text-[10px] font-mono-tactical font-bold flex items-center justify-center space-x-1 active:scale-95 transition-all"
                                      >
                                        <span>{priceC.toLocaleString()} C</span>
                                      </button>
                                      <button
                                        onClick={() => handlePurchaseForm(form.id, 'cp', form.name)}
                                        className="py-1.5 px-2 rounded bg-amber-500 hover:bg-amber-400 text-black text-[10px] font-mono-tactical font-black flex items-center justify-center space-x-1 active:scale-95 transition-all"
                                      >
                                        <Sparkles className="w-3 h-3" />
                                        <span>{priceCP.toLocaleString()} CP</span>
                                      </button>
                                    </div>
                                  )}

                                  <button
                                    onClick={() => {
                                      if (!op.unlocked) {
                                        showToast(`Recruit ${op.name} first before using ad trial transformations in matches.`);
                                        return;
                                      }
                                      const hasPrevTrial =
                                        prevReq && (adSkinTrials[prevReq.id] || 0) > 0;
                                      if (missingPrev && prevReq && !hasPrevTrial) {
                                        showToast(
                                          `Unlock "${prevReq.name}" first before unlocking upper transformation "${form.name}".`
                                        );
                                        return;
                                      }
                                      startWatchAd(
                                        { kind: 'trial', skinId: form.id },
                                        `${op.name} — ${form.name}`
                                      );
                                    }}
                                    className={`w-full py-1.5 px-2 rounded border text-[10px] font-mono-tactical font-black uppercase flex items-center justify-center space-x-1.5 active:scale-95 transition-all ${
                                      op.unlocked && missingPrev && prevReq && !(adSkinTrials[prevReq.id] || 0)
                                        ? 'bg-zinc-900 border-red-500/40 text-red-300'
                                        : 'bg-emerald-500/20 hover:bg-emerald-500/30 border-emerald-400/60 text-emerald-300'
                                    }`}
                                  >
                                    <Tv className="w-3 h-3" />
                                    <span className="truncate">
                                      {op.unlocked && missingPrev && prevReq && !(adSkinTrials[prevReq.id] || 0)
                                        ? `REQUIRES ${prevReq.name.toUpperCase()} FIRST`
                                        : trialGamesLeft > 0
                                        ? `TRIAL ACTIVE (${trialGamesLeft} GAMES LEFT) · REFRESH AD`
                                        : 'WATCH AD · UNLOCK FOR 2 GAMES'}
                                    </span>
                                  </button>
                                </>
                              )}
                            </div>
                          </div>
                        );
                      })}
                    </div>
                  </div>
                );
              })}
            </div>
          </div>
        )}

        {/* SUPPLY CRATES TAB */}
        {activeTab === 'crates' && (
          <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
            {storeCrates.map(item => (
              <div
                key={item.id}
                className="bg-zinc-900/60 border border-zinc-800 rounded-lg overflow-hidden flex flex-col justify-between clip-tactical-sm hover:border-zinc-700 transition-all"
              >
                <div className={`h-48 p-5 bg-gradient-to-br ${item.color} flex flex-col justify-between relative`}>
                  <div className="flex justify-between items-start">
                    <span className="px-2 py-0.5 rounded bg-black/60 text-[10px] font-mono-tactical font-bold text-amber-400 border border-amber-500/30">
                      {item.badge}
                    </span>
                    <Sparkles className="w-5 h-5 text-white/70" />
                  </div>

                  <div>
                    <h3 className="font-heading font-black text-xl text-white uppercase drop-shadow">
                      {item.title}
                    </h3>
                    <p className="text-xs text-white/80 font-sans mt-0.5">
                      {item.subtitle}
                    </p>
                  </div>
                </div>

                <div className="p-4 flex items-center justify-between border-t border-zinc-800/80 bg-zinc-950/40">
                  <div className="flex items-center space-x-1.5 text-sm font-mono-tactical">
                    <span className="w-4 h-4 rounded-full bg-amber-500 text-[10px] flex items-center justify-center font-bold text-black">CP</span>
                    <span className="font-bold text-amber-400">{item.cost}</span>
                  </div>

                  <button
                    onClick={() => {
                      if (onPurchaseCrate(item.cost)) {
                        soundEngine.playUIClick('deploy');
                        soundEngine.playPowerUp('quad_damage');
                        showToast(`Unlocked ${item.title}!`);
                      } else {
                        showToast('Insufficient Cash Points (CP)! Watch Ads or complete Missions.');
                      }
                    }}
                    className="px-4 py-2 text-xs font-mono-tactical font-bold uppercase tracking-wider rounded clip-tactical-sm bg-amber-500 text-black hover:bg-amber-400 active:scale-95"
                  >
                    UNLOCK CRATE
                  </button>
                </div>
              </div>
            ))}
          </div>
        )}
      </div>
    </div>
  );
};
