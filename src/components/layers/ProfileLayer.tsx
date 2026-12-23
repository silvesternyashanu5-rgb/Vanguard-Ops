import React, { useState } from 'react';
import {
  ArrowLeft,
  User,
  Mail,
  Copy,
  Check,
  LogOut,
  LogIn,
  Shield,
  Award,
  Crosshair,
  Tv,
  Users,
  Sparkles,
  MapPin,
  Pencil,
  History,
  ShoppingBag,
  Target,
  GraduationCap,
  RotateCcw,
} from 'lucide-react';
import { ArenaMap, OperatorData, PlayerDbProfile, PlayerEventRecord } from '../../types/game';
import { soundEngine } from '../../audio/soundEngine';
import { computeLevelFromXp } from '../../utils/leveling';

interface ProfileLayerProps {
  profile: PlayerDbProfile;
  accountEmail: string | null;
  playerOperator: OperatorData;
  activeMap: ArenaMap;
  events: PlayerEventRecord[];
  totalOperatorsCount: number;
  totalSkinsCount: number;
  onRenameRoom: (newName: string) => void;
  onResetGuestRoom?: () => void;
  onOpenOperators: () => void;
  onOpenLoginScreen: () => void;
  onLeaveGuestVisit?: () => void;
  onSignOutAccount: () => Promise<void> | void;
  onBack: () => void;
}

function formatEventTime(ts: number): string {
  try {
    return new Date(ts).toLocaleString([], {
      month: 'short',
      day: 'numeric',
      hour: '2-digit',
      minute: '2-digit',
    });
  } catch {
    return '';
  }
}

export const ProfileLayer: React.FC<ProfileLayerProps> = ({
  profile,
  accountEmail,
  playerOperator,
  activeMap,
  events,
  totalOperatorsCount,
  totalSkinsCount,
  onRenameRoom,
  onResetGuestRoom,
  onOpenOperators,
  onOpenLoginScreen,
  onLeaveGuestVisit,
  onSignOutAccount,
  onBack,
}) => {
  const [copiedUid, setCopiedUid] = useState(false);
  const [isEditingName, setIsEditingName] = useState(false);
  const [nameDraft, setNameDraft] = useState(profile.displayName);
  const [savedNameNotice, setSavedNameNotice] = useState(false);
  const [confirmReset, setConfirmReset] = useState(false);

  const isCloudAccount = Boolean(accountEmail);
  const levelInfo = computeLevelFromXp(profile.xp);
  const winRate =
    profile.totalMatches > 0
      ? Math.round((profile.totalWins / profile.totalMatches) * 100)
      : 0;
  const kdRatio =
    profile.totalDeaths > 0
      ? (profile.totalKills / profile.totalDeaths).toFixed(2)
      : profile.totalKills.toFixed(2);
  const activeTrialsCount = Object.values(profile.adSkinTrials || {}).filter(
    v => v > 0
  ).length;

  const handleCopyUid = () => {
    soundEngine.playUIClick('select');
    if (typeof navigator !== 'undefined' && navigator.clipboard) {
      navigator.clipboard.writeText(profile.uid).catch(() => {});
    }
    setCopiedUid(true);
    window.setTimeout(() => setCopiedUid(false), 1800);
  };

  const handleStartRename = () => {
    soundEngine.playUIClick('tab');
    setNameDraft(profile.displayName);
    setIsEditingName(true);
  };

  const handleSaveRename = () => {
    const cleaned = nameDraft.trim().slice(0, 64);
    if (!cleaned) return;
    soundEngine.playUIClick('select');
    onRenameRoom(cleaned);
    setIsEditingName(false);
    setSavedNameNotice(true);
    window.setTimeout(() => setSavedNameNotice(false), 2000);
  };

  const renderEventIcon = (type: PlayerEventRecord['type']) => {
    switch (type) {
      case 'match':
        return <Crosshair className="w-4 h-4 text-amber-400 shrink-0" />;
      case 'mission':
        return <Target className="w-4 h-4 text-emerald-400 shrink-0" />;
      case 'purchase':
        return <ShoppingBag className="w-4 h-4 text-cyan-400 shrink-0" />;
      case 'ad_reward':
        return <Tv className="w-4 h-4 text-violet-400 shrink-0" />;
      case 'training':
        return <GraduationCap className="w-4 h-4 text-emerald-300 shrink-0" />;
      case 'room_rename':
      case 'room_created':
        return <Pencil className="w-4 h-4 text-amber-300 shrink-0" />;
      default:
        return <History className="w-4 h-4 text-zinc-400 shrink-0" />;
    }
  };

  return (
    <div className="absolute inset-0 z-40 h-dvh bg-[#080a0f] text-white flex flex-col overflow-hidden select-none">
      {/* Header */}
      <div className="h-11 lg:h-14 px-3 lg:px-6 flex items-center justify-between gap-2 border-b border-zinc-800/80 bg-zinc-950/90 backdrop-blur-sm shrink-0">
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
          <h1 className="text-sm lg:text-xl font-bold font-heading uppercase tracking-wider text-white flex items-center space-x-2">
            <User className="w-4 h-4 lg:w-5 lg:h-5 text-amber-400 shrink-0" />
            <span className="text-amber-400">{isCloudAccount ? 'PROFILE' : 'GUEST ROOM'}</span>
            <span className="hidden sm:inline-block text-xs px-2 py-0.5 rounded bg-amber-500/10 text-amber-300 font-mono-tactical border border-amber-500/30">
              {isCloudAccount ? 'ACCOUNT INFORMATION' : 'SAVED ROOM & EVENTS'}
            </span>
          </h1>
        </div>

        <div className="flex items-center space-x-2 shrink-0">
          <div className="flex items-center space-x-1.5 px-2.5 py-1 rounded bg-zinc-900 border border-zinc-800 text-[11px] lg:text-xs font-mono-tactical">
            <span className="w-3.5 h-3.5 rounded-full bg-zinc-700 text-[9px] flex items-center justify-center font-bold text-zinc-300">
              C
            </span>
            <span className="font-bold text-zinc-200">
              {profile.credits.toLocaleString()}
            </span>
          </div>
          <div className="flex items-center space-x-1.5 px-2.5 py-1 rounded bg-zinc-900 border border-amber-500/40 text-[11px] lg:text-xs font-mono-tactical">
            <span className="w-3.5 h-3.5 rounded-full bg-amber-500 text-[9px] flex items-center justify-center font-bold text-black">
              CP
            </span>
            <span className="font-bold text-amber-400">
              {profile.cashPoints.toLocaleString()}
            </span>
          </div>
        </div>
      </div>

      {/* Main Content */}
      <div className="flex-1 min-h-0 overflow-y-auto p-4 lg:p-6 max-w-4xl mx-auto w-full space-y-5">
        {/* Account / Guest Room Identity Card */}
        <div className="p-5 lg:p-6 rounded-xl bg-gradient-to-br from-zinc-900 via-zinc-950 to-zinc-900 border border-amber-500/40 shadow-xl flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
          <div className="flex items-center space-x-4 min-w-0 flex-1">
            <div className="w-16 h-16 lg:w-20 lg:h-20 rounded-xl bg-gradient-to-br from-amber-400 to-amber-600 border-2 border-amber-300 flex items-center justify-center font-heading font-black text-2xl lg:text-3xl text-black shrink-0 shadow-lg shadow-amber-500/20">
              {profile.displayName.slice(0, 2).toUpperCase()}
            </div>
            <div className="space-y-1.5 min-w-0 flex-1">
              {isEditingName ? (
                <div className="flex flex-wrap items-center gap-2">
                  <input
                    type="text"
                    maxLength={64}
                    autoFocus
                    value={nameDraft}
                    onChange={e => setNameDraft(e.target.value)}
                    onKeyDown={e => {
                      if (e.key === 'Enter') handleSaveRename();
                      if (e.key === 'Escape') setIsEditingName(false);
                    }}
                    placeholder="Enter new username..."
                    className="flex-1 min-w-[160px] bg-zinc-950 border border-amber-400 rounded-lg px-3 py-1.5 text-sm font-heading font-bold text-white outline-none select-text"
                  />
                  <button
                    onClick={handleSaveRename}
                    className="px-3 py-1.5 rounded-lg bg-amber-500 hover:bg-amber-400 text-black text-xs font-mono-tactical font-black uppercase"
                  >
                    Save
                  </button>
                  <button
                    onClick={() => setIsEditingName(false)}
                    className="px-2.5 py-1.5 rounded-lg bg-zinc-800 hover:bg-zinc-700 text-zinc-200 text-xs font-mono-tactical uppercase"
                  >
                    Cancel
                  </button>
                  <span className="w-full text-[10px] font-mono-tactical text-zinc-400">
                    Only your username changes — your level, unlocks, stats, and rating stay untouched.
                  </span>
                </div>
              ) : (
                <div className="flex flex-wrap items-center gap-2">
                  <h2 className="font-heading font-black text-xl lg:text-2xl text-white uppercase truncate max-w-[260px] sm:max-w-xs">
                    {profile.displayName}
                  </h2>
                  <button
                    onClick={handleStartRename}
                    className="px-2 py-0.5 rounded bg-zinc-800 hover:bg-amber-500 hover:text-black border border-zinc-700 hover:border-amber-300 text-[10px] font-mono-tactical font-bold uppercase text-amber-300 flex items-center space-x-1 transition-colors"
                    title="Change Username"
                  >
                    <Pencil className="w-3 h-3" />
                    <span>Rename</span>
                  </button>
                  {savedNameNotice && (
                    <span className="text-[10px] font-mono-tactical text-emerald-400 font-bold">
                      Saved!
                    </span>
                  )}
                  <span
                    className={`px-2 py-0.5 rounded text-[10px] font-mono-tactical font-black uppercase border ${
                      isCloudAccount
                        ? 'bg-emerald-500/15 border-emerald-400/60 text-emerald-300'
                        : 'bg-emerald-500/15 border-emerald-400/40 text-emerald-200'
                    }`}
                  >
                    {isCloudAccount ? 'CLOUD ACCOUNT' : 'SAVED GUEST ROOM'}
                  </span>
                  <span className="px-2 py-0.5 rounded text-[10px] font-mono-tactical font-black uppercase border bg-amber-500/20 border-amber-400/60 text-amber-300">
                    LV. {levelInfo.level}
                  </span>
                </div>
              )}

              <div className="max-w-xs space-y-1 pt-0.5">
                <div className="flex items-center justify-between text-[10px] font-mono-tactical text-zinc-400">
                  <span>XP: {levelInfo.xpIntoLevel.toLocaleString()} / {levelInfo.currentLevelXp.toLocaleString()}</span>
                  <span className="text-amber-300 font-bold">{levelInfo.progressPercent}%</span>
                </div>
                <div className="w-full h-1.5 bg-zinc-800 rounded-full overflow-hidden border border-zinc-700">
                  <div
                    className="h-full bg-gradient-to-r from-amber-400 to-yellow-300 transition-all duration-500"
                    style={{ width: `${levelInfo.progressPercent}%` }}
                  />
                </div>
              </div>

              <div className="flex items-center space-x-1.5 text-xs font-mono-tactical text-zinc-300 truncate">
                <Mail className="w-3.5 h-3.5 text-amber-400 shrink-0" />
                <span className="truncate">
                  {accountEmail || 'Saved in this game — progress & event history stay persisted'}
                </span>
              </div>

              <div className="flex items-center space-x-2 text-[11px] font-mono-tactical text-zinc-400">
                <span className="truncate max-w-[220px] sm:max-w-xs">
                  {isCloudAccount ? `ACCOUNT ID: ${profile.uid}` : `GUEST ROOM ID: ${profile.uid}`}
                </span>
                <button
                  onClick={handleCopyUid}
                  className="px-1.5 py-0.5 rounded bg-zinc-800 hover:bg-zinc-700 border border-zinc-700 text-zinc-200 flex items-center space-x-1 shrink-0"
                  title="Copy ID"
                >
                  {copiedUid ? (
                    <>
                      <Check className="w-3 h-3 text-emerald-400" />
                      <span className="text-[10px] text-emerald-300">COPIED</span>
                    </>
                  ) : (
                    <>
                      <Copy className="w-3 h-3" />
                      <span className="text-[10px]">COPY</span>
                    </>
                  )}
                </button>
              </div>
            </div>
          </div>

          <div className="flex sm:flex-col gap-2 shrink-0">
            {isCloudAccount ? (
              <button
                onClick={async () => {
                  soundEngine.playUIClick('back');
                  await onSignOutAccount();
                }}
                className="px-4 py-2 rounded-lg bg-red-500/15 hover:bg-red-500/25 border border-red-400/60 text-red-200 text-xs font-mono-tactical font-bold uppercase flex items-center justify-center space-x-1.5 active:scale-95 transition-all"
              >
                <LogOut className="w-3.5 h-3.5" />
                <span>Sign Out</span>
              </button>
            ) : (
              <>
                <button
                  onClick={() => {
                    soundEngine.playUIClick('select');
                    onOpenLoginScreen();
                  }}
                  className="px-4 py-2 rounded-lg bg-amber-500 hover:bg-amber-400 text-black text-xs font-mono-tactical font-black uppercase flex items-center justify-center space-x-1.5 active:scale-95 transition-all"
                >
                  <LogIn className="w-3.5 h-3.5" />
                  <span>Sign In / Cloud Sync</span>
                </button>
                {onLeaveGuestVisit && (
                  <button
                    onClick={() => {
                      soundEngine.playUIClick('back');
                      onLeaveGuestVisit();
                    }}
                    className="px-4 py-2 rounded-lg bg-zinc-800 hover:bg-zinc-700 border border-zinc-600 text-zinc-200 text-xs font-mono-tactical font-bold uppercase flex items-center justify-center space-x-1.5 active:scale-95 transition-all"
                  >
                    <LogOut className="w-3.5 h-3.5" />
                    <span>Switch Account</span>
                  </button>
                )}
              </>
            )}
          </div>
        </div>

        {/* Account Details & Roster Summary */}
        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          <div className="p-4 rounded-xl bg-zinc-900/75 border border-zinc-800 space-y-3">
            <h3 className="font-heading font-black text-sm uppercase tracking-wider text-amber-400 flex items-center space-x-2">
              <Shield className="w-4 h-4" />
              <span>{isCloudAccount ? 'Account Overview' : 'Guest Room Overview'}</span>
            </h3>
            <div className="space-y-2 text-xs font-mono-tactical">
              <div className="flex items-center justify-between py-1.5 border-b border-zinc-800/80">
                <span className="text-zinc-400">USERNAME</span>
                <span className="text-white font-bold">{profile.displayName}</span>
              </div>
              <div className="flex items-center justify-between py-1.5 border-b border-zinc-800/80">
                <span className="text-zinc-400">EQUIPPED CHARACTER</span>
                <button
                  onClick={() => {
                    soundEngine.playUIClick('select');
                    onOpenOperators();
                  }}
                  className="text-amber-300 hover:underline font-bold"
                >
                  {playerOperator.name} →
                </button>
              </div>
              <div className="flex items-center justify-between py-1.5 border-b border-zinc-800/80">
                <span className="text-zinc-400 flex items-center space-x-1">
                  <MapPin className="w-3 h-3 text-cyan-400" />
                  <span>SELECTED ARENA</span>
                </span>
                <span className="text-zinc-200 font-bold">{activeMap.name}</span>
              </div>
              <div className="flex items-center justify-between py-1.5 border-b border-zinc-800/80">
                <span className="text-zinc-400">TRAINING CENTER</span>
                <span
                  className={
                    profile.hasCompletedTraining
                      ? 'text-emerald-400 font-bold'
                      : 'text-zinc-300 font-bold'
                  }
                >
                  {profile.hasCompletedTraining ? 'COMPLETED' : 'NOT COMPLETED'}
                </span>
              </div>
              <div className="flex items-center justify-between py-1">
                <span className="text-zinc-400">DAILY PERIOD</span>
                <span className="text-zinc-300 font-bold">{profile.dailyDate}</span>
              </div>
            </div>
          </div>

          <div className="p-4 rounded-xl bg-zinc-900/75 border border-zinc-800 space-y-3">
            <h3 className="font-heading font-black text-sm uppercase tracking-wider text-cyan-400 flex items-center space-x-2">
              <Users className="w-4 h-4" />
              <span>Wallet &amp; Collection</span>
            </h3>
            <div className="grid grid-cols-2 gap-2.5 text-xs font-mono-tactical">
              <div className="p-3 rounded-lg bg-zinc-950 border border-zinc-800">
                <span className="text-[10px] text-zinc-400 block">CREDITS (C)</span>
                <span className="text-lg font-heading font-black text-white">
                  {profile.credits.toLocaleString()}
                </span>
              </div>
              <div className="p-3 rounded-lg bg-zinc-950 border border-amber-500/30">
                <span className="text-[10px] text-amber-300 block">CASH POINTS (CP)</span>
                <span className="text-lg font-heading font-black text-amber-400">
                  {profile.cashPoints.toLocaleString()}
                </span>
              </div>
              <div className="p-3 rounded-lg bg-zinc-950 border border-zinc-800">
                <span className="text-[10px] text-zinc-400 block">HEROES OWNED</span>
                <span className="text-base font-heading font-black text-emerald-300">
                  {profile.unlockedOperatorIds.length} / {totalOperatorsCount}
                </span>
              </div>
              <div className="p-3 rounded-lg bg-zinc-950 border border-zinc-800">
                <span className="text-[10px] text-zinc-400 flex items-center space-x-1">
                  <Sparkles className="w-3 h-3 text-amber-400" />
                  <span>FORMS OWNED</span>
                </span>
                <span className="text-base font-heading font-black text-cyan-300">
                  {profile.unlockedSkinIds.length} / {totalSkinsCount}
                  {activeTrialsCount > 0 ? ` (+${activeTrialsCount} Trial)` : ''}
                </span>
              </div>
            </div>
          </div>
        </div>

        {/* Career Combat Record */}
        <div className="p-4 rounded-xl bg-zinc-900/75 border border-zinc-800 space-y-3">
          <h3 className="font-heading font-black text-sm uppercase tracking-wider text-emerald-400 flex items-center space-x-2">
            <Award className="w-4 h-4" />
            <span>Career Record</span>
          </h3>
          <div className="grid grid-cols-2 sm:grid-cols-4 gap-3 text-xs font-mono-tactical">
            <div className="p-3 rounded-lg bg-zinc-950 border border-zinc-800">
              <span className="text-[10px] text-zinc-400 flex items-center space-x-1">
                <Crosshair className="w-3 h-3 text-amber-400" />
                <span>MATCHES PLAYED</span>
              </span>
              <span className="text-xl font-heading font-black text-white mt-0.5 block">
                {profile.totalMatches.toLocaleString()}
              </span>
            </div>
            <div className="p-3 rounded-lg bg-zinc-950 border border-zinc-800">
              <span className="text-[10px] text-zinc-400 block">WINS (WIN RATE)</span>
              <span className="text-xl font-heading font-black text-emerald-300 mt-0.5 block">
                {profile.totalWins.toLocaleString()} ({winRate}%)
              </span>
            </div>
            <div className="p-3 rounded-lg bg-zinc-950 border border-zinc-800">
              <span className="text-[10px] text-zinc-400 block">KILLS / K/D</span>
              <span className="text-xl font-heading font-black text-cyan-300 mt-0.5 block">
                {profile.totalKills.toLocaleString()} ({kdRatio})
              </span>
            </div>
            <div className="p-3 rounded-lg bg-zinc-950 border border-zinc-800">
              <span className="text-[10px] text-zinc-400 flex items-center space-x-1">
                <Tv className="w-3 h-3 text-emerald-400" />
                <span>ADS WATCHED</span>
              </span>
              <span className="text-xl font-heading font-black text-amber-300 mt-0.5 block">
                {profile.totalAdsWatched.toLocaleString()}
              </span>
            </div>
          </div>
        </div>

        {/* Saved Events History */}
        <div className="p-4 rounded-xl bg-zinc-900/75 border border-zinc-800 space-y-3">
          <div className="flex items-center justify-between gap-2">
            <h3 className="font-heading font-black text-sm uppercase tracking-wider text-cyan-300 flex items-center space-x-2">
              <History className="w-4 h-4" />
              <span>Saved Events Data</span>
              <span className="text-[10px] font-mono-tactical text-zinc-400 font-normal">
                ({events.length})
              </span>
            </h3>
            {!isCloudAccount && onResetGuestRoom && (
              confirmReset ? (
                <div className="flex items-center gap-1.5">
                  <button
                    onClick={() => {
                      soundEngine.playUIClick('back');
                      setConfirmReset(false);
                      onResetGuestRoom();
                    }}
                    className="px-2.5 py-1 rounded bg-red-600 hover:bg-red-500 text-white text-[10px] font-mono-tactical font-black uppercase"
                  >
                    Confirm Reset
                  </button>
                  <button
                    onClick={() => setConfirmReset(false)}
                    className="px-2 py-1 rounded bg-zinc-800 text-zinc-300 text-[10px] font-mono-tactical uppercase"
                  >
                    Cancel
                  </button>
                </div>
              ) : (
                <button
                  onClick={() => setConfirmReset(true)}
                  className="px-2.5 py-1 rounded bg-zinc-950 hover:bg-red-950/60 border border-zinc-700 hover:border-red-500/60 text-zinc-400 hover:text-red-200 text-[10px] font-mono-tactical uppercase flex items-center space-x-1 transition-colors"
                >
                  <RotateCcw className="w-3 h-3" />
                  <span>Reset Room</span>
                </button>
              )
            )}
          </div>

          {events.length === 0 ? (
            <div className="p-4 rounded-lg bg-zinc-950/70 border border-zinc-800/80 text-xs font-mono-tactical text-zinc-400">
              No saved events yet. Play matches, claim missions, unlock heroes, watch ads, or rename your room — every event will be recorded here.
            </div>
          ) : (
            <div className="space-y-2 max-h-72 overflow-y-auto pr-1">
              {events.map(ev => (
                <div
                  key={ev.id}
                  className="p-3 rounded-lg bg-zinc-950/80 border border-zinc-800 flex items-start justify-between gap-3 text-xs font-mono-tactical"
                >
                  <div className="flex items-start space-x-2.5 min-w-0">
                    <div className="mt-0.5">{renderEventIcon(ev.type)}</div>
                    <div className="min-w-0">
                      <div className="font-heading font-bold text-white uppercase truncate">
                        {ev.title}
                      </div>
                      <div className="text-[11px] text-zinc-400 break-words">
                        {ev.detail}
                      </div>
                    </div>
                  </div>
                  <div className="flex flex-col items-end shrink-0 space-y-1">
                    <span className="text-[10px] text-zinc-500 whitespace-nowrap">
                      {formatEventTime(ev.timestamp)}
                    </span>
                    <div className="flex flex-wrap justify-end gap-1">
                      {typeof ev.xpDelta === 'number' && ev.xpDelta > 0 && (
                        <span className="px-1.5 py-0.5 rounded bg-amber-500/15 text-amber-300 text-[9px] font-bold">
                          +{ev.xpDelta} XP
                        </span>
                      )}
                      {typeof ev.creditsDelta === 'number' && ev.creditsDelta !== 0 && (
                        <span
                          className={`px-1.5 py-0.5 rounded text-[9px] font-bold ${
                            ev.creditsDelta > 0
                              ? 'bg-emerald-500/15 text-emerald-300'
                              : 'bg-red-500/15 text-red-300'
                          }`}
                        >
                          {ev.creditsDelta > 0 ? `+${ev.creditsDelta}` : ev.creditsDelta} C
                        </span>
                      )}
                      {typeof ev.cpDelta === 'number' && ev.cpDelta !== 0 && (
                        <span
                          className={`px-1.5 py-0.5 rounded text-[9px] font-bold ${
                            ev.cpDelta > 0
                              ? 'bg-amber-500/20 text-amber-200'
                              : 'bg-red-500/15 text-red-300'
                          }`}
                        >
                          {ev.cpDelta > 0 ? `+${ev.cpDelta}` : ev.cpDelta} CP
                        </span>
                      )}
                    </div>
                  </div>
                </div>
              ))}
            </div>
          )}
        </div>
      </div>
    </div>
  );
};

