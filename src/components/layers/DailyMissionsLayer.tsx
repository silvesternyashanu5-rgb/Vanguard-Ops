import React, { useEffect, useState } from 'react';
import {
  ArrowLeft,
  Check,
  Clock,
  Crosshair,
  Flame,
  Sparkles,
  Target,
  Trophy,
  Zap,
} from 'lucide-react';
import { DailyMissionItem, PlayerDbProfile } from '../../types/game';
import { DAILY_MISSIONS } from '../../data/gameData';
import { soundEngine } from '../../audio/soundEngine';

interface DailyMissionsLayerProps {
  profile: PlayerDbProfile;
  onClaimMission: (mission: DailyMissionItem) => void;
  onDeployQuickMatch?: () => void;
  onBack: () => void;
}

function getMetricValue(profile: PlayerDbProfile, metric: DailyMissionItem['metric']): number {
  switch (metric) {
    case 'checkin':
      return 1;
    case 'kills':
      return profile.dailyKills;
    case 'matches':
      return profile.dailyMatches;
    case 'wins':
      return profile.dailyWins;
    case 'abilities':
      return profile.dailyAbilities;
    case 'damage':
      return profile.dailyDamage;
    default:
      return 0;
  }
}

function getTimeUntilUtcMidnight(): string {
  const now = new Date();
  const midnight = Date.UTC(
    now.getUTCFullYear(),
    now.getUTCMonth(),
    now.getUTCDate() + 1,
    0,
    0,
    0
  );
  const diffSec = Math.max(0, Math.floor((midnight - now.getTime()) / 1000));
  const hrs = Math.floor(diffSec / 3600);
  const mins = Math.floor((diffSec % 3600) / 60);
  const secs = diffSec % 60;
  return `${String(hrs).padStart(2, '0')}:${String(mins).padStart(2, '0')}:${String(secs).padStart(2, '0')}`;
}

export const DailyMissionsLayer: React.FC<DailyMissionsLayerProps> = ({
  profile,
  onClaimMission,
  onDeployQuickMatch,
  onBack,
}) => {
  const [countdown, setCountdown] = useState<string>(() => getTimeUntilUtcMidnight());
  const [toast, setToast] = useState<string | null>(null);

  useEffect(() => {
    const timer = setInterval(() => setCountdown(getTimeUntilUtcMidnight()), 1000);
    return () => clearInterval(timer);
  }, []);

  const claimableCount = DAILY_MISSIONS.filter(m => {
    const progress = getMetricValue(profile, m.metric);
    const claimed = profile.claimedMissionIds.includes(m.id);
    return !claimed && progress >= m.target;
  }).length;

  const completedCount = DAILY_MISSIONS.filter(m =>
    profile.claimedMissionIds.includes(m.id)
  ).length;

  const handleClaim = (mission: DailyMissionItem) => {
    soundEngine.playUIClick('deploy');
    soundEngine.playPowerUp('quad_damage');
    onClaimMission(mission);
    setToast(
      `Claimed +${mission.rewardCredits} Credits & +${mission.rewardCP} Cash Points!`
    );
    setTimeout(() => setToast(null), 2800);
  };

  return (
    <div className="absolute inset-0 z-40 h-dvh bg-[#080a0f] text-white flex flex-col overflow-hidden select-none">
      {toast && (
        <div className="absolute top-14 left-1/2 -translate-x-1/2 z-50 px-4 py-1.5 rounded bg-zinc-950/95 border border-emerald-400 text-emerald-300 text-xs font-mono-tactical font-bold shadow-xl">
          {toast}
        </div>
      )}

      {/* Top Header */}
      <div className="h-11 lg:h-14 px-3 lg:px-6 flex items-center justify-between gap-2 border-b border-zinc-800/80 bg-zinc-950/85 z-10 backdrop-blur-sm shrink-0">
        <div className="flex items-center space-x-2 lg:space-x-4 min-w-0">
          <button
            onClick={() => {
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
            <Target className="w-4 h-4 lg:w-5 lg:h-5 text-amber-400 shrink-0" />
            <span className="text-amber-400 whitespace-nowrap">DAILY MISSIONS</span>
            <span className="hidden sm:inline-block text-[10px] lg:text-xs px-2 py-0.5 rounded bg-amber-500/10 text-amber-300 font-mono-tactical border border-amber-500/30 whitespace-nowrap">
              {completedCount}/{DAILY_MISSIONS.length} COMPLETED
            </span>
          </h1>
        </div>

        {/* Right: Reset Timer & Player Balances */}
        <div className="flex items-center space-x-2 shrink-0">
          <div className="hidden md:flex items-center space-x-1.5 px-2.5 py-1 rounded bg-zinc-900 border border-zinc-800 text-[10px] lg:text-xs font-mono-tactical text-cyan-300">
            <Clock className="w-3.5 h-3.5 text-cyan-400" />
            <span>RESET {countdown}</span>
          </div>
          <div className="flex items-center space-x-1.5 px-2.5 py-1 rounded bg-zinc-900 border border-zinc-800 text-[11px] lg:text-xs font-mono-tactical">
            <span className="w-3.5 h-3.5 lg:w-4 lg:h-4 rounded-full bg-zinc-700 text-[9px] flex items-center justify-center font-bold text-zinc-300">
              C
            </span>
            <span className="font-bold text-zinc-200">{profile.credits.toLocaleString()}</span>
          </div>
          <div className="flex items-center space-x-1.5 px-2.5 py-1 rounded bg-zinc-900 border border-amber-500/40 text-[11px] lg:text-xs font-mono-tactical">
            <span className="w-3.5 h-3.5 lg:w-4 lg:h-4 rounded-full bg-amber-500 text-[9px] flex items-center justify-center font-bold text-black">
              CP
            </span>
            <span className="font-bold text-amber-400">{profile.cashPoints.toLocaleString()}</span>
          </div>
        </div>
      </div>

      {/* Main Content */}
      <div className="flex-1 min-h-0 overflow-y-auto p-3 lg:p-6 max-w-6xl mx-auto w-full space-y-4">
        {/* Daily Operations Summary Banner */}
        <div className="grid grid-cols-2 sm:grid-cols-5 gap-2 lg:gap-3">
          <div className="p-2.5 lg:p-3 rounded bg-zinc-950/90 border border-zinc-800">
            <span className="text-[9px] font-mono-tactical text-zinc-500 uppercase block">
              TODAY ELIMINATIONS
            </span>
            <span className="text-lg lg:text-2xl font-heading font-black text-amber-400">
              {profile.dailyKills}
            </span>
          </div>
          <div className="p-2.5 lg:p-3 rounded bg-zinc-950/90 border border-zinc-800">
            <span className="text-[9px] font-mono-tactical text-zinc-500 uppercase block">
              MATCHES PLAYED
            </span>
            <span className="text-lg lg:text-2xl font-heading font-black text-cyan-400">
              {profile.dailyMatches}
            </span>
          </div>
          <div className="p-2.5 lg:p-3 rounded bg-zinc-950/90 border border-zinc-800">
            <span className="text-[9px] font-mono-tactical text-zinc-500 uppercase block">
              TODAY VICTORIES
            </span>
            <span className="text-lg lg:text-2xl font-heading font-black text-emerald-400">
              {profile.dailyWins}
            </span>
          </div>
          <div className="p-2.5 lg:p-3 rounded bg-zinc-950/90 border border-zinc-800">
            <span className="text-[9px] font-mono-tactical text-zinc-500 uppercase block">
              SKILLS USED
            </span>
            <span className="text-lg lg:text-2xl font-heading font-black text-violet-400">
              {profile.dailyAbilities}
            </span>
          </div>
          <div className="col-span-2 sm:col-span-1 p-2.5 lg:p-3 rounded bg-zinc-950/90 border border-zinc-800">
            <span className="text-[9px] font-mono-tactical text-zinc-500 uppercase block">
              TODAY DAMAGE
            </span>
            <span className="text-lg lg:text-2xl font-heading font-black text-rose-400">
              {profile.dailyDamage.toLocaleString()}
            </span>
          </div>
        </div>

        {/* Section Title + Quick Deploy */}
        <div className="flex flex-wrap items-center justify-between gap-2 pb-2 border-b border-zinc-800">
          <div>
            <span className="text-[10px] font-mono-tactical text-amber-400 uppercase font-bold tracking-widest block">
              // ACTIVE CONTRACT BOARD · {profile.dailyDate}
            </span>
            <h2 className="font-heading font-black text-lg lg:text-2xl text-white uppercase tracking-wider">
              Complete Tasks to Earn Credits &amp; Cash Points
            </h2>
          </div>

          <div className="flex items-center space-x-2">
            {claimableCount > 0 && (
              <span className="px-2.5 py-1 rounded bg-emerald-500/20 border border-emerald-400/50 text-emerald-300 text-[10px] lg:text-xs font-mono-tactical font-bold">
                {claimableCount} READY TO CLAIM
              </span>
            )}
            {onDeployQuickMatch && (
              <button
                onClick={() => {
                  soundEngine.playUIClick('deploy');
                  onDeployQuickMatch();
                }}
                className="px-3 py-1.5 rounded bg-amber-500 hover:bg-amber-400 text-black font-heading font-black text-xs uppercase tracking-wider active:scale-95 transition-all"
              >
                DEPLOY TO ARENA
              </button>
            )}
          </div>
        </div>

        {/* Missions Grid */}
        <div className="grid grid-cols-1 md:grid-cols-2 gap-3 lg:gap-4">
          {DAILY_MISSIONS.map(mission => {
            const rawVal = getMetricValue(profile, mission.metric);
            const current = Math.min(mission.target, rawVal);
            const pct = Math.min(100, Math.round((current / mission.target) * 100));
            const isClaimed = profile.claimedMissionIds.includes(mission.id);
            const isReady = !isClaimed && rawVal >= mission.target;

            return (
              <div
                key={mission.id}
                className={`p-3.5 lg:p-4 rounded-lg border transition-all flex flex-col justify-between space-y-3 clip-tactical-sm ${
                  isClaimed
                    ? 'bg-zinc-950/60 border-emerald-500/35 opacity-80'
                    : isReady
                    ? 'bg-zinc-900/90 border-amber-400 shadow-lg shadow-amber-500/10'
                    : 'bg-zinc-900/75 border-zinc-800'
                }`}
              >
                <div className="flex items-start justify-between gap-2">
                  <div className="min-w-0">
                    <div className="flex items-center space-x-2 mb-1">
                      <span
                        className={`text-[9px] font-mono-tactical font-bold px-1.5 py-0.5 rounded uppercase border ${
                          mission.category === 'victory'
                            ? 'bg-amber-500/15 text-amber-300 border-amber-500/40'
                            : mission.category === 'mastery'
                            ? 'bg-violet-500/15 text-violet-300 border-violet-500/40'
                            : mission.category === 'combat'
                            ? 'bg-red-500/15 text-red-300 border-red-500/40'
                            : 'bg-cyan-500/15 text-cyan-300 border-cyan-500/40'
                        }`}
                      >
                        {mission.category}
                      </span>
                      <span className="text-[10px] font-mono-tactical text-zinc-400">
                        {current} / {mission.target}
                      </span>
                    </div>
                    <h3 className="font-heading font-black text-sm lg:text-base text-white uppercase tracking-wide flex items-center space-x-1.5">
                      {mission.category === 'victory' ? (
                        <Trophy className="w-4 h-4 text-amber-400 shrink-0" />
                      ) : mission.category === 'mastery' ? (
                        <Zap className="w-4 h-4 text-violet-400 shrink-0" />
                      ) : mission.category === 'combat' ? (
                        <Crosshair className="w-4 h-4 text-red-400 shrink-0" />
                      ) : (
                        <Flame className="w-4 h-4 text-cyan-400 shrink-0" />
                      )}
                      <span className="truncate">{mission.title}</span>
                    </h3>
                    <p className="text-xs text-zinc-400 font-sans mt-0.5">
                      {mission.description}
                    </p>
                  </div>

                  {/* Reward Chips */}
                  <div className="flex flex-col items-end space-y-1 shrink-0 text-[10px] font-mono-tactical">
                    <span className="px-2 py-0.5 rounded bg-zinc-950 border border-zinc-700 text-zinc-200 font-bold">
                      +{mission.rewardCredits} C
                    </span>
                    <span className="px-2 py-0.5 rounded bg-amber-500/15 border border-amber-500/40 text-amber-300 font-bold">
                      +{mission.rewardCP} CP
                    </span>
                  </div>
                </div>

                {/* Progress Bar + Action */}
                <div className="space-y-2">
                  <div className="w-full h-2 rounded-full bg-zinc-950 border border-zinc-800 overflow-hidden">
                    <div
                      className={`h-full transition-all duration-300 ${
                        isClaimed
                          ? 'bg-emerald-500'
                          : isReady
                          ? 'bg-gradient-to-r from-amber-400 to-yellow-300'
                          : 'bg-gradient-to-r from-cyan-500 to-sky-400'
                      }`}
                      style={{ width: `${pct}%` }}
                    />
                  </div>

                  <div className="flex items-center justify-between">
                    <span className="text-[10px] font-mono-tactical text-zinc-400">
                      {pct}% COMPLETE
                    </span>

                    <button
                      onClick={() => handleClaim(mission)}
                      disabled={!isReady}
                      className={`px-3.5 py-1.5 rounded text-[11px] font-mono-tactical font-black uppercase tracking-wider flex items-center space-x-1.5 transition-all ${
                        isClaimed
                          ? 'bg-emerald-500/20 text-emerald-400 border border-emerald-500/40 cursor-default'
                          : isReady
                          ? 'bg-amber-500 hover:bg-amber-400 text-black shadow-md shadow-amber-500/25 active:scale-95'
                          : 'bg-zinc-800 text-zinc-500 border border-zinc-700 cursor-not-allowed'
                      }`}
                    >
                      {isClaimed ? (
                        <>
                          <Check className="w-3.5 h-3.5 stroke-[3]" />
                          <span>CLAIMED</span>
                        </>
                      ) : isReady ? (
                        <>
                          <Sparkles className="w-3.5 h-3.5" />
                          <span>CLAIM REWARD</span>
                        </>
                      ) : (
                        <span>IN PROGRESS</span>
                      )}
                    </button>
                  </div>
                </div>
              </div>
            );
          })}
        </div>
      </div>
    </div>
  );
};
