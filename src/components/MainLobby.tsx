import React, { useEffect, useMemo, useRef, useState } from 'react';
import { 
  Settings, 
  Mail, 
  Users, 
  ShoppingBag, 
  Award, 
  Crosshair, 
  Play, 
  MessageSquare, 
  Plus, 
  BatteryMedium, 
  Wifi, 
  Sparkles, 
  Backpack, 
  ArrowLeftRight, 
  Maximize2,
  MapPin,
  Target,
  User
} from 'lucide-react';
import { ActiveScreenLayer, ArenaMap, GameMode, OperatorData, PlayerDbProfile, WeaponData } from '../types/game';
import { LobbyViewer } from '../game/lobbyViewer';
import { soundEngine } from '../audio/soundEngine';
import { PWAInstallButton } from './PWAInstallButton';
import { VanguardLogo } from './VanguardLogo';
import { computeLevelFromXp } from '../utils/leveling';
import { buildInboxNotices, MessagesModal } from './MessagesModal';

interface MainLobbyProps {
  playerOperator: OperatorData;
  equippedWeapon: WeaponData;
  activeMap: ArenaMap;
  selectedMode: GameMode;
  profile: PlayerDbProfile;
  accountEmail: string | null;
  claimableMissionsCount: number;
  onOpenLayer: (layer: ActiveScreenLayer) => void;
  onOpenTraining?: () => void;
  onStartGame: () => void;
}

export const MainLobby: React.FC<MainLobbyProps> = ({
  playerOperator,
  equippedWeapon,
  activeMap,
  selectedMode,
  profile,
  accountEmail,
  claimableMissionsCount,
  onOpenLayer,
  onOpenTraining,
  onStartGame,
}) => {
  const mountRef = useRef<HTMLDivElement>(null);
  const viewerRef = useRef<LobbyViewer | null>(null);
  const [isFullscreen, setIsFullscreen] = useState(false);
  const [showMessagesModal, setShowMessagesModal] = useState(false);
  const [messagesTab, setMessagesTab] = useState<'inbox' | 'squad'>('inbox');
  const [readNoticeIds, setReadNoticeIds] = useState<string[]>([]);

  const credits = profile.credits;
  const cashPoints = profile.cashPoints;
  const levelInfo = useMemo(() => computeLevelFromXp(profile.xp), [profile.xp]);
  const inboxNotices = useMemo(
    () =>
      buildInboxNotices({
        profile,
        claimableMissionsCount,
        accountEmail,
      }),
    [profile, claimableMissionsCount, accountEmail]
  );
  const unreadInboxCount = useMemo(
    () => inboxNotices.filter(n => !readNoticeIds.includes(n.id)).length,
    [inboxNotices, readNoticeIds]
  );

  // Initialize 3D Turntable in Background Center
  useEffect(() => {
    if (mountRef.current && !viewerRef.current) {
      let viewer: LobbyViewer | null = null;
      const handleResize = () => viewer?.handleResize();
      try {
        viewer = new LobbyViewer(mountRef.current, playerOperator, equippedWeapon, {
          showUltimateBackdrop: true,
        });
        viewerRef.current = viewer;
        window.addEventListener('resize', handleResize);
      } catch (err) {
        console.warn('3D lobby preview fallback active:', err);
      }

      // Start atmospheric menu ambient music
      soundEngine.startAmbientLoop();

      return () => {
        window.removeEventListener('resize', handleResize);
        viewer?.dispose();
        viewerRef.current = null;
      };
    }
  }, []);

  // Update 3D operator when changed
  useEffect(() => {
    if (viewerRef.current) {
      viewerRef.current.updateOperator(playerOperator, equippedWeapon);
    }
  }, [playerOperator, equippedWeapon]);

  const toggleFullscreen = () => {
    if (!document.fullscreenElement) {
      document.documentElement.requestFullscreen().catch(() => {});
      setIsFullscreen(true);
    } else {
      document.exitFullscreen().catch(() => {});
      setIsFullscreen(false);
    }
  };

  const handleMailboxClick = () => {
    soundEngine.playUIClick('tab');
    setMessagesTab('inbox');
    setShowMessagesModal(true);
  };

  return (
    <div className="relative w-full h-dvh bg-[#06080c] text-white select-none overflow-hidden flex flex-col justify-between">
      {/* 3D ATMOSPHERIC OPERATOR STAGE (Canvas in Background) */}
      <div 
        ref={mountRef} 
        className="absolute inset-0 w-full h-full cursor-grab active:cursor-grabbing z-0" 
      />

      {/* Subtle Edge Vignette Framing the Realistic 3D Combat Terrace & HUD */}
      <div className="absolute inset-0 bg-gradient-to-t from-black/55 via-transparent to-black/35 pointer-events-none z-1" />

      <MessagesModal
        isOpen={showMessagesModal}
        initialTab={messagesTab}
        onClose={() => setShowMessagesModal(false)}
        notices={inboxNotices}
        readNoticeIds={readNoticeIds}
        onMarkRead={id =>
          setReadNoticeIds(prev => (prev.includes(id) ? prev : [...prev, id]))
        }
        onMarkAllRead={() => setReadNoticeIds(inboxNotices.map(n => n.id))}
        playerOperator={playerOperator}
        playerLevel={levelInfo.level}
        activeMapId={activeMap.id}
        onNavigateLayer={onOpenLayer}
        onOpenTraining={onOpenTraining}
      />

      {/* ========================================================================= */}
      {/* TOP HEADER CLUSTER (Profile, Currencies, Social, Settings, Battery)       */}
      {/* ========================================================================= */}
      <div className="relative z-10 px-3 pt-1.5 pb-1 lg:px-5 lg:pt-3 flex items-center justify-between gap-2 shrink-0">
        {/* Top-Left: Game Logo, Player Profile Card & Currencies */}
        <div className="flex items-center space-x-2 min-w-0">
          <div
            className="flex items-center space-x-1.5 bg-black/70 border border-amber-500/40 px-1.5 py-1 sm:px-2 rounded-sm clip-tactical-sm backdrop-blur-xs shrink-0"
            title="Vanguard Ops"
          >
            <VanguardLogo size={30} className="w-6 h-6 sm:w-7 sm:h-7 lg:w-8 lg:h-8 shrink-0" />
            <span className="hidden xl:inline font-heading font-black text-xs tracking-wider text-amber-400 uppercase">
              VANGUARD
            </span>
          </div>
          <div 
            onClick={() => onOpenLayer('profile')}
            title="View Account Profile"
            className="flex items-center space-x-2 bg-black/65 border border-zinc-700/80 p-1 pr-2.5 lg:p-1.5 lg:pr-4 rounded-sm clip-tactical-sm cursor-pointer hover:border-amber-400 transition-all backdrop-blur-xs group shrink-0"
          >
            {/* Avatar Emblem */}
            <div className={`w-8 h-8 lg:w-10 lg:h-10 rounded border flex items-center justify-center font-heading font-black text-xs lg:text-lg shadow-md group-hover:scale-105 transition-transform ${
              playerOperator.id === 'saitama'
                ? 'bg-gradient-to-tr from-amber-400 to-yellow-300 border-amber-300 text-black'
                : playerOperator.id === 'son_goku'
                ? 'bg-gradient-to-tr from-orange-500 to-amber-400 border-orange-400 text-black'
                : playerOperator.id === 'superman'
                ? 'bg-gradient-to-tr from-red-600 via-blue-700 to-amber-400 border-red-400 text-yellow-200'
                : playerOperator.id === 'maxwell_shodron'
                ? 'bg-gradient-to-tr from-violet-600 via-purple-700 to-amber-400 border-violet-400 text-amber-200'
                : 'bg-gradient-to-br from-amber-500 to-amber-700 border-amber-300 text-black'
            }`}>
              {playerOperator.id === 'saitama' ? 'OPM' : playerOperator.id === 'son_goku' ? 'DBZ' : playerOperator.id === 'superman' ? 'SM' : playerOperator.id === 'maxwell_shodron' ? 'MS' : playerOperator.name.slice(0, 2).toUpperCase()}
            </div>
            {/* Room / Callsign & Level */}
            <div className="min-w-0">
              <div className="flex items-center space-x-1.5">
                <span className="font-heading font-bold text-xs lg:text-sm tracking-wide text-white uppercase group-hover:text-amber-400 truncate max-w-[110px] sm:max-w-[150px]">
                  {profile.displayName}
                </span>
                <span
                  className="text-[9px] lg:text-[10px] font-mono-tactical text-amber-400 font-bold px-1 bg-amber-500/20 rounded border border-amber-500/40 whitespace-nowrap"
                  title={`${levelInfo.xpIntoLevel} / ${levelInfo.currentLevelXp} XP`}
                >
                  LV. {levelInfo.level}
                </span>
              </div>
              <div className="text-[9px] font-mono-tactical text-zinc-400 truncate leading-none mt-0.5">
                {playerOperator.name}
              </div>
              {/* XP Bar */}
              <div
                className="w-20 lg:w-28 h-1 lg:h-1.5 bg-zinc-800 rounded-full mt-0.5 lg:mt-1 overflow-hidden border border-zinc-700"
                title={`${levelInfo.progressPercent}% to LV. ${levelInfo.level + 1}`}
              >
                <div
                  className="h-full bg-amber-400 transition-all duration-500"
                  style={{ width: `${levelInfo.progressPercent}%` }}
                />
              </div>
            </div>
          </div>

          {/* Currencies: Credits & Cash Points (CP) */}
          <div className="flex items-center space-x-1.5 shrink-0">
            {/* Credits (C) */}
            <div
              onClick={() => onOpenLayer('daily_missions')}
              className="flex items-center space-x-1 px-2 py-0.5 lg:px-3 lg:py-1 bg-black/65 border border-zinc-700/80 hover:border-amber-400 rounded-sm clip-tactical-sm text-[11px] lg:text-xs font-mono-tactical backdrop-blur-xs cursor-pointer transition-all"
              title="Credits — Earn from Daily Missions & Matches"
            >
              <span className="w-3.5 h-3.5 lg:w-4 lg:h-4 rounded-full bg-zinc-700 text-[9px] flex items-center justify-center font-bold text-zinc-300">C</span>
              <span className="font-bold text-zinc-200">{credits.toLocaleString()}</span>
            </div>

            {/* Cash Points (CP) with + button */}
            <div 
              onClick={() => onOpenLayer('store')}
              className="flex items-center space-x-1 px-2 py-0.5 lg:px-2.5 lg:py-1 bg-black/65 border border-amber-500/40 rounded-sm clip-tactical-sm text-[11px] lg:text-xs font-mono-tactical cursor-pointer hover:border-amber-400 transition-all backdrop-blur-xs group"
              title="Cash Points (CP) — Unlock Heroes & Forms in Store"
            >
              <span className="w-3.5 h-3.5 lg:w-4 lg:h-4 rounded-full bg-amber-500 text-[9px] flex items-center justify-center font-bold text-black">CP</span>
              <span className="font-bold text-amber-400">{cashPoints.toLocaleString()}</span>
              <span className="w-3.5 h-3.5 lg:w-4 lg:h-4 rounded bg-amber-500/20 text-amber-400 flex items-center justify-center text-xs group-hover:bg-amber-500 group-hover:text-black transition-colors">
                <Plus className="w-2.5 h-2.5 lg:w-3 lg:h-3" />
              </span>
            </div>
          </div>
        </div>

        {/* Top-Right: Install App, Battle Pass, Mailbox, Friends, Settings, Fullscreen */}
        <div className="flex items-center space-x-1.5 shrink-0">
          <PWAInstallButton />
          <button 
            onClick={() => onOpenLayer('profile')}
            className="w-7 h-7 lg:w-8 lg:h-8 rounded bg-black/65 border border-zinc-700 hover:border-amber-400 flex items-center justify-center text-zinc-300 hover:text-amber-400 transition-colors backdrop-blur-xs"
            title="Account Profile"
          >
            <User className="w-3.5 h-3.5 lg:w-4 lg:h-4 text-amber-400" />
          </button>

          <button 
            onClick={() => onOpenLayer('battlepass')}
            className="w-7 h-7 lg:w-8 lg:h-8 rounded bg-black/65 border border-zinc-700 hover:border-amber-400 flex items-center justify-center text-zinc-300 hover:text-amber-400 transition-colors backdrop-blur-xs"
            title="Battle Pass"
          >
            <Award className="w-3.5 h-3.5 lg:w-4 lg:h-4 text-amber-400" />
          </button>

          <button 
            onClick={handleMailboxClick}
            className="relative w-7 h-7 lg:w-8 lg:h-8 rounded bg-black/65 border border-zinc-700 hover:border-amber-400 flex items-center justify-center text-zinc-300 hover:text-white transition-colors backdrop-blur-xs"
            title="Messages & Command Inbox"
          >
            <Mail className="w-3.5 h-3.5 lg:w-4 lg:h-4" />
            {unreadInboxCount > 0 && (
              <span className="absolute -top-1 -right-1 min-w-[14px] h-3.5 lg:min-w-[16px] lg:h-4 px-0.5 bg-amber-500 text-black rounded-full text-[8px] lg:text-[9px] font-mono-tactical font-black flex items-center justify-center">
                {unreadInboxCount}
              </span>
            )}
          </button>

          <button 
            onClick={() => onOpenLayer('room_lobby')}
            className="w-7 h-7 lg:w-8 lg:h-8 rounded bg-black/65 border border-zinc-700 hover:border-amber-400 flex items-center justify-center text-zinc-300 hover:text-white transition-colors backdrop-blur-xs"
            title="Squad Friends"
          >
            <Users className="w-3.5 h-3.5 lg:w-4 lg:h-4" />
          </button>

          <button 
            onClick={() => onOpenLayer('settings')}
            className="w-7 h-7 lg:w-8 lg:h-8 rounded bg-black/65 border border-zinc-700 hover:border-amber-400 flex items-center justify-center text-zinc-300 hover:text-amber-400 transition-colors backdrop-blur-xs"
            title="Settings"
          >
            <Settings className="w-3.5 h-3.5 lg:w-4 lg:h-4" />
          </button>

          <button 
            onClick={toggleFullscreen}
            className="w-7 h-7 lg:w-8 lg:h-8 rounded bg-black/65 border border-zinc-700 hover:border-cyan-400 flex items-center justify-center text-zinc-300 hover:text-white transition-colors backdrop-blur-xs"
            title={isFullscreen ? 'Exit Fullscreen' : 'Fullscreen Mode'}
          >
            <Maximize2 className="w-3.5 h-3.5 lg:w-4 lg:h-4" />
          </button>

          <div className="hidden sm:flex items-center space-x-1 pl-1 text-zinc-400 font-mono-tactical text-[10px] lg:text-[11px]">
            <BatteryMedium className="w-3.5 h-3.5 lg:w-4 lg:h-4 text-emerald-400" />
            <Wifi className="w-3 h-3 lg:w-3.5 lg:h-3.5 text-cyan-400" />
            <span>24ms</span>
          </div>
        </div>
      </div>

      {/* ========================================================================= */}
      {/* MIDDLE SECTION: Left Promotional Cards & Right Game Mode Selector         */}
      {/* ========================================================================= */}
      <div className="relative z-10 flex-1 min-h-0 px-3 lg:px-5 py-1 flex items-center justify-between gap-2 pointer-events-none">
        {/* Left Side: Seasonal Cards & Store Banners */}
        <div className="w-44 sm:w-52 lg:w-56 max-h-full overflow-y-auto flex flex-col justify-center space-y-1.5 lg:space-y-2.5 pointer-events-auto pr-0.5">
          {/* Featured Card 1: Samurai's Soul Series */}
          <div 
            onClick={() => onOpenLayer('store')}
            className="relative p-1.5 lg:p-2.5 rounded bg-zinc-950/75 border border-zinc-800 hover:border-amber-400 cursor-pointer clip-tactical-sm transition-all group backdrop-blur-xs shrink-0"
          >
            <div className="text-[8px] lg:text-[9px] font-mono-tactical text-amber-400 font-bold uppercase tracking-wider flex items-center space-x-1">
              <Sparkles className="w-2.5 h-2.5 lg:w-3 lg:h-3 text-amber-400" />
              <span>MYTHIC DROP</span>
            </div>
            <h4 className="font-heading font-black text-[11px] lg:text-xs text-white uppercase mt-0.5 group-hover:text-amber-400 leading-tight">
              Samurai's Soul Series
            </h4>
            <div className="py-1 lg:h-9 mt-1 rounded bg-gradient-to-r from-red-950 via-zinc-900 to-amber-950 border border-zinc-800 flex items-center justify-center text-[9px] lg:text-[10px] font-mono-tactical text-zinc-300">
              [ ︻╦╤─ BLUEPRINTS ]
            </div>
          </div>

          {/* Featured Card 2: Vampires vs Werewolves / Tier 15 */}
          <div 
            onClick={() => onOpenLayer('battlepass')}
            className="relative p-1.5 lg:p-2.5 rounded bg-zinc-950/75 border border-zinc-800 hover:border-amber-400 cursor-pointer clip-tactical-sm transition-all group backdrop-blur-xs flex items-center justify-between gap-1.5 shrink-0"
          >
            <div className="min-w-0">
              <span className="text-[8px] lg:text-[9px] font-mono-tactical text-cyan-400 uppercase block leading-none">
                BATTLE PASS S3
              </span>
              <h4 className="font-heading font-black text-[11px] lg:text-xs text-white uppercase group-hover:text-amber-400 leading-tight mt-0.5 truncate">
                Vampires vs Werewolves
              </h4>
            </div>
            <div className="px-1.5 py-0.5 lg:px-2 lg:py-1 rounded bg-amber-500/20 border border-amber-500/50 text-[8px] lg:text-[10px] font-mono-tactical font-black text-amber-400 flex flex-col items-center shrink-0">
              <span>TIER</span>
              <span className="text-[10px] lg:text-xs leading-none">{levelInfo.battlePassTier}</span>
            </div>
          </div>

          {/* Featured Card: Daily Missions Contract Board */}
          <div 
            onClick={() => onOpenLayer('daily_missions')}
            className="relative p-1.5 lg:p-2.5 rounded bg-zinc-950/85 border border-emerald-500/50 hover:border-emerald-400 cursor-pointer clip-tactical-sm transition-all group backdrop-blur-xs flex items-center justify-between gap-1.5 shrink-0 shadow-md"
          >
            <div className="min-w-0">
              <span className="text-[8px] lg:text-[9px] font-mono-tactical text-emerald-400 uppercase font-bold flex items-center space-x-1 leading-none">
                <Target className="w-2.5 h-2.5 lg:w-3 lg:h-3 text-emerald-400" />
                <span>EARN CREDITS &amp; CP</span>
              </span>
              <h4 className="font-heading font-black text-[11px] lg:text-xs text-white uppercase group-hover:text-emerald-300 leading-tight mt-0.5 truncate">
                DAILY MISSIONS
              </h4>
            </div>
            <div className={`px-1.5 py-0.5 lg:px-2 lg:py-1 rounded text-[8px] lg:text-[10px] font-mono-tactical font-black flex flex-col items-center shrink-0 border ${
              claimableMissionsCount > 0
                ? 'bg-emerald-500/25 border-emerald-400 text-emerald-300 animate-pulse'
                : 'bg-zinc-900 border-zinc-700 text-zinc-400'
            }`}>
              <span>{claimableMissionsCount > 0 ? 'CLAIM' : 'TASKS'}</span>
              <span className="text-[10px] lg:text-xs leading-none">
                {claimableMissionsCount > 0 ? claimableMissionsCount : 'OPEN'}
              </span>
            </div>
          </div>

          {/* Store, Arenas & Training Quick Buttons */}
          <div className="grid grid-cols-2 gap-1.5 shrink-0">
            <button 
              onClick={() => onOpenLayer('store')}
              className="py-1.5 lg:py-2 px-2 rounded bg-gradient-to-r from-amber-500/20 to-amber-600/30 border border-amber-500/60 hover:brightness-125 flex items-center justify-center space-x-1 transition-all"
            >
              <ShoppingBag className="w-3 h-3 lg:w-3.5 lg:h-3.5 text-amber-400" />
              <span className="font-heading font-black text-[10px] lg:text-xs text-amber-300 uppercase">
                STORE
              </span>
            </button>
            <button 
              onClick={() => onOpenLayer('maps')}
              className="py-1.5 lg:py-2 px-2 rounded bg-zinc-950/80 border border-zinc-800 hover:border-zinc-700 flex items-center justify-center space-x-1 transition-all text-zinc-300"
            >
              <MapPin className="w-3 h-3 lg:w-3.5 lg:h-3.5 text-cyan-400" />
              <span className="font-heading font-bold text-[10px] lg:text-xs uppercase">
                ARENAS
              </span>
            </button>
          </div>

          {onOpenTraining && (
            <button
              onClick={onOpenTraining}
              className="w-full py-1.5 lg:py-2 px-2.5 rounded bg-cyan-950/75 border border-cyan-500/50 hover:border-cyan-300 flex items-center justify-between transition-all text-cyan-200 shrink-0"
            >
              <span className="font-heading font-black text-[10px] lg:text-xs uppercase tracking-wider">
                TRAINING CENTER
              </span>
              <span className="text-[9px] font-mono-tactical text-emerald-300 font-bold">
                SAFE MODE
              </span>
            </button>
          )}
        </div>

        {/* Right Side: Ranked Match (1v1 Ladder) & Multiplayer (FFA 3+ / 1v1) */}
        <div className="w-44 sm:w-52 lg:w-60 max-h-full overflow-y-auto flex flex-col justify-center space-y-2 pointer-events-auto pl-0.5">
          {/* RANKED MATCH — 1v1 & Top-to-Bottom Player Ladder */}
          <div 
            onClick={() => onOpenLayer('ranked')}
            className="px-2.5 py-2 lg:p-3 rounded bg-zinc-950/85 border border-amber-500/40 hover:border-amber-400 cursor-pointer clip-tactical-sm transition-all group backdrop-blur-xs flex items-center justify-between shrink-0 shadow-md"
          >
            <div className="min-w-0">
              <span className="text-[8px] lg:text-[9px] font-mono-tactical text-amber-400 uppercase font-bold block leading-none">
                1V1 LADDER · TOP TO BOTTOM
              </span>
              <h4 className="font-heading font-black text-xs lg:text-base text-white uppercase group-hover:text-amber-400 leading-tight mt-0.5">
                RANKED MATCH
              </h4>
              <span className="text-[9px] lg:text-[10px] text-zinc-400 font-mono-tactical block truncate">
                2 Players · Climb Rank #1
              </span>
            </div>
            <div className="w-6 h-6 lg:w-7 lg:h-7 rounded bg-amber-500/20 border border-amber-500/50 flex items-center justify-center font-heading font-bold text-[10px] lg:text-xs text-amber-400 shrink-0">
              1v1
            </div>
          </div>

          {/* MULTIPLAYER — Free-For-All (3+ w/ 2m countdown) & 1v1 Match (2P max) */}
          <div 
            onClick={() => onOpenLayer('room_lobby')}
            className="px-2.5 py-2 lg:p-3 rounded bg-zinc-900/90 border-2 border-amber-400 cursor-pointer clip-tactical-sm transition-all shadow-lg shadow-amber-500/15 flex flex-col space-y-1.5 shrink-0"
          >
            <div className="flex items-center justify-between">
              <div className="min-w-0">
                <span className="text-[8px] lg:text-[9px] font-mono-tactical text-cyan-400 uppercase font-bold block leading-none">
                  {selectedMode === 'duel_1v1' ? '1V1 MATCH · 2P MAX' : 'FREE-FOR-ALL · 3+ PLAYERS'}
                </span>
                <h4 className="font-heading font-black text-xs lg:text-base text-white uppercase leading-tight mt-0.5">
                  MULTIPLAYER
                </h4>
              </div>
              <Crosshair className="w-4 h-4 lg:w-6 lg:h-6 text-amber-400 shrink-0 ml-1" />
            </div>

            <div className="text-[9px] lg:text-[10px] text-zinc-300 font-mono-tactical space-y-0.5 border-t border-zinc-800 pt-1">
              <div className="flex justify-between">
                <span className="text-zinc-400">FREE-FOR-ALL</span>
                <span className="text-emerald-400 font-bold">3+ · 2m TIMER</span>
              </div>
              <div className="flex justify-between">
                <span className="text-zinc-400">1V1 MATCH</span>
                <span className="text-amber-300 font-bold">2 PLAYERS MAX</span>
              </div>
              <span className="text-[9px] text-zinc-400 block truncate pt-0.5">
                Map: {activeMap.name}
              </span>
            </div>
          </div>
        </div>
      </div>

      {/* ========================================================================= */}
      {/* BOTTOM FOOTER CLUSTER (Comms Chat, MP Room, Loadout, Operators, START)    */}
      {/* ========================================================================= */}
      <div className="relative z-10 px-3 pb-2 pt-1 lg:px-5 lg:pb-3 flex items-center justify-between gap-2 shrink-0">
        {/* Bottom-Left: Comms Chat & (1/4) MP - ROOM Button */}
        <div className="flex items-center space-x-1.5 lg:space-x-2">
          {/* Chat Icon Button */}
          <button 
            onClick={() => {
              soundEngine.playUIClick('tab');
              setMessagesTab('squad');
              setShowMessagesModal(true);
            }}
            className="w-8 h-8 lg:w-10 lg:h-10 rounded bg-black/75 border border-zinc-700 hover:border-amber-400 flex items-center justify-center text-zinc-300 hover:text-white transition-colors backdrop-blur-xs shrink-0"
            title="Squad Messages & Chat"
          >
            <MessageSquare className="w-4 h-4 lg:w-5 lg:h-5" />
          </button>

          {/* MP - ROOM Button */}
          <div 
            onClick={() => onOpenLayer('room_lobby')}
            className="flex items-center space-x-1.5 lg:space-x-2 px-2.5 py-1.5 lg:px-3 lg:py-2 bg-black/75 border border-zinc-700/80 rounded clip-tactical-sm cursor-pointer hover:border-amber-400 transition-all backdrop-blur-xs group shrink-0"
          >
            <div className="w-2 h-2 rounded-full bg-emerald-400 animate-pulse" />
            <span className="font-mono-tactical text-[10px] lg:text-xs font-bold text-zinc-200 group-hover:text-white whitespace-nowrap">
              MP - LOBBY
            </span>
            <span className="px-1.5 py-0.5 rounded bg-amber-500 text-black text-[9px] lg:text-[10px] font-mono-tactical font-black">
              JOIN
            </span>
          </div>
        </div>

        {/* Bottom-Right: LOADOUT, OPERATORS, and GLOWING START / DEPLOY BUTTON */}
        <div className="flex items-center space-x-1.5 lg:space-x-3">
          {/* LOADOUT (Inventory Layer) */}
          <button 
            onClick={() => onOpenLayer('loadout')}
            className="flex items-center space-x-1.5 px-2.5 py-1.5 lg:px-4 lg:py-2.5 rounded bg-black/75 border border-zinc-700/80 hover:border-amber-400 text-zinc-200 hover:text-white transition-all clip-tactical-sm backdrop-blur-xs group"
          >
            <Backpack className="w-3.5 h-3.5 lg:w-4 lg:h-4 text-amber-400 group-hover:scale-110 transition-transform" />
            <span className="font-heading font-black text-[10px] lg:text-xs uppercase tracking-wider">
              LOADOUT
            </span>
          </button>

          {/* OPERATORS (Characters Layer) */}
          <button 
            onClick={() => onOpenLayer('operators')}
            className="flex items-center space-x-1.5 px-2.5 py-1.5 lg:px-4 lg:py-2.5 rounded bg-black/75 border border-zinc-700/80 hover:border-amber-400 text-zinc-200 hover:text-white transition-all clip-tactical-sm backdrop-blur-xs group"
          >
            <ArrowLeftRight className="w-3.5 h-3.5 lg:w-4 lg:h-4 text-cyan-400 group-hover:scale-110 transition-transform" />
            <span className="font-heading font-black text-[10px] lg:text-xs uppercase tracking-wider">
              OPERATORS
            </span>
          </button>

          {/* MASSIVE GLOWING TACTICAL START BUTTON */}
          <button 
            onClick={onStartGame}
            className="relative px-4 py-1.5 lg:px-8 lg:py-3 bg-gradient-to-r from-amber-400 via-amber-500 to-amber-600 text-black font-heading font-black uppercase text-xs lg:text-base tracking-widest clip-tactical-sm hover:brightness-110 active:scale-95 transition-all shadow-[0_0_25px_rgba(234,179,8,0.45)] flex items-center space-x-1.5 lg:space-x-2 group"
          >
            <Play className="w-3.5 h-3.5 lg:w-5 lg:h-5 fill-black stroke-black group-hover:scale-110 transition-transform" />
            <span>START</span>
          </button>
        </div>
      </div>
    </div>
  );
};
