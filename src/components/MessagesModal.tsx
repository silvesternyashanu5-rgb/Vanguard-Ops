import React, { useEffect, useMemo, useState } from 'react';
import {
  Award,
  CheckCheck,
  Mail,
  MessageSquare,
  Send,
  ShieldAlert,
  Sparkles,
  Target,
  User,
  Volume2,
  X,
} from 'lucide-react';
import {
  ActiveScreenLayer,
  MultiplayerRoomState,
  OperatorData,
  PlayerDbProfile,
} from '../types/game';
import { OPERATORS } from '../data/gameData';
import { computeLevelFromXp } from '../utils/leveling';
import { soundEngine } from '../audio/soundEngine';
import { multiplayerClient } from '../services/multiplayerClient';

export interface InboxNoticeItem {
  id: string;
  category: 'reward' | 'progression' | 'account' | 'system';
  title: string;
  body: string;
  actionLabel?: string;
  targetLayer?: ActiveScreenLayer;
  isTrainingAction?: boolean;
}

export function buildInboxNotices(params: {
  profile: PlayerDbProfile;
  claimableMissionsCount: number;
  accountEmail: string | null;
}): InboxNoticeItem[] {
  const { profile, claimableMissionsCount, accountEmail } = params;
  const levelInfo = computeLevelFromXp(profile.xp);
  const notices: InboxNoticeItem[] = [];

  if (claimableMissionsCount > 0) {
    notices.push({
      id: `missions_ready_${claimableMissionsCount}`,
      category: 'reward',
      title: `${claimableMissionsCount} Daily Mission Reward${claimableMissionsCount > 1 ? 's' : ''} Ready`,
      body: 'Completed tactical contracts are waiting to be claimed for Credits, CP, and bonus XP.',
      actionLabel: 'Claim Rewards',
      targetLayer: 'daily_missions',
    });
  }

  if (!accountEmail) {
    notices.push({
      id: 'guest_room_saved_info',
      category: 'account',
      title: `Guest Room Saved: ${profile.displayName}`,
      body: 'Your Guest Room info, unlocks, rank, and event history are saved in this game. Open Profile to rename your room or review events.',
      actionLabel: 'Guest Room',
      targetLayer: 'profile',
    });
  }

  const activeTrials = Object.entries(profile.adSkinTrials || {}).filter(([, games]) => games > 0);
  if (activeTrials.length > 0) {
    const trialLabels = activeTrials
      .map(([skinId, games]) => {
        const owner = OPERATORS.find(op => op.skins.some(s => s.id === skinId));
        const skin = owner?.skins.find(s => s.id === skinId);
        return `${skin?.name || skinId} (${games} left)`;
      })
      .join(', ');
    notices.push({
      id: `trials_${activeTrials.map(([k, v]) => `${k}:${v}`).join('_')}`,
      category: 'reward',
      title: 'Active Transformation Trial',
      body: `You have temporary ad-unlock matches active for: ${trialLabels}.`,
      actionLabel: 'Operators',
      targetLayer: 'operators',
    });
  }

  if (!profile.hasCompletedTraining) {
    notices.push({
      id: 'training_prompt',
      category: 'system',
      title: 'Training Center Available',
      body: 'Practice movement, camera viewpoints, and ultimate combos in Safe Mode before ranked deployment.',
      actionLabel: 'Start Training',
      isTrainingAction: true,
    });
  }

  notices.push({
    id: `level_status_${levelInfo.level}_${levelInfo.battlePassTier}`,
    category: 'progression',
    title: `Operator Rank: Level ${levelInfo.level} · Battle Pass Tier ${levelInfo.battlePassTier}`,
    body: `${levelInfo.xpIntoLevel.toLocaleString()} / ${levelInfo.currentLevelXp.toLocaleString()} XP toward Level ${levelInfo.level + 1} (${levelInfo.xpNeededForNext.toLocaleString()} XP remaining).`,
    actionLabel: 'View Profile',
    targetLayer: 'profile',
  });

  notices.push({
    id: 'audio_upgrade_notice',
    category: 'system',
    title: 'Soundtrack & Character Voices Active',
    body: 'Customize battle music tracks, MP3 downloads, and character ultimate voice cues anytime in Audio Settings.',
    actionLabel: 'Audio Settings',
    targetLayer: 'settings',
  });

  return notices;
}

interface MessagesModalProps {
  isOpen: boolean;
  initialTab?: 'inbox' | 'squad';
  onClose: () => void;
  notices: InboxNoticeItem[];
  readNoticeIds: string[];
  onMarkRead: (id: string) => void;
  onMarkAllRead: () => void;
  playerOperator: OperatorData;
  playerLevel: number;
  activeMapId: string;
  onNavigateLayer: (layer: ActiveScreenLayer) => void;
  onOpenTraining?: () => void;
}

interface LocalSquadMessage {
  id: string;
  sender: string;
  text: string;
  time: string;
}

export const MessagesModal: React.FC<MessagesModalProps> = ({
  isOpen,
  initialTab = 'inbox',
  onClose,
  notices,
  readNoticeIds,
  onMarkRead,
  onMarkAllRead,
  playerOperator,
  playerLevel,
  activeMapId,
  onNavigateLayer,
  onOpenTraining,
}) => {
  const [activeTab, setActiveTab] = useState<'inbox' | 'squad'>(initialTab);
  const [roomState, setRoomState] = useState<MultiplayerRoomState | null>(null);
  const [localFallbackMessages, setLocalFallbackMessages] = useState<LocalSquadMessage[]>([
    {
      id: 'squad_welcome_1',
      sender: 'COMMAND',
      text: 'Squad Comms channel online. Coordinate loadouts or send a message below.',
      time: 'Now',
    },
  ]);
  const [chatInput, setChatInput] = useState('');

  useEffect(() => {
    setActiveTab(initialTab);
  }, [initialTab, isOpen]);

  useEffect(() => {
    if (!isOpen) return;
    const unsub = multiplayerClient.subscribeRoom(nextRoom => {
      setRoomState(nextRoom);
    });
    if (activeTab === 'squad') {
      multiplayerClient.joinRoom({
        roomCode: 'MP-7821',
        mode: 'ffa',
        mapId: activeMapId,
        playerName: playerOperator.name,
        operatorId: playerOperator.id,
        operatorName: playerOperator.name,
        level: playerLevel,
        isRanked: false,
      });
    }
    return () => {
      unsub();
    };
  }, [isOpen, activeTab, activeMapId, playerOperator.id, playerOperator.name, playerLevel]);

  const unreadCount = useMemo(
    () => notices.filter(n => !readNoticeIds.includes(n.id)).length,
    [notices, readNoticeIds]
  );

  const combinedMessages = useMemo(() => {
    const serverMsgs = roomState?.chatMessages || [];
    const merged = [...localFallbackMessages];
    for (const msg of serverMsgs) {
      if (!merged.some(m => m.id === msg.id || (m.sender === msg.sender && m.text === msg.text))) {
        merged.push(msg);
      }
    }
    return merged.slice(-40);
  }, [roomState?.chatMessages, localFallbackMessages]);

  if (!isOpen) return null;

  const handleSendSquadMessage = () => {
    const trimmed = chatInput.trim();
    if (!trimmed) return;
    soundEngine.playUIClick('tab');
    const nowTime = new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' });
    setLocalFallbackMessages(prev => [
      ...prev.slice(-29),
      {
        id: `local_${Date.now()}_${Math.random().toString(36).slice(2, 6)}`,
        sender: playerOperator.name,
        text: trimmed,
        time: nowTime,
      },
    ]);
    multiplayerClient.sendChat(playerOperator.name, trimmed);
    setChatInput('');
  };

  const getCategoryIcon = (category: InboxNoticeItem['category']) => {
    switch (category) {
      case 'reward':
        return <Target className="w-4 h-4 text-emerald-400 shrink-0" />;
      case 'progression':
        return <Award className="w-4 h-4 text-amber-400 shrink-0" />;
      case 'account':
        return <ShieldAlert className="w-4 h-4 text-rose-400 shrink-0" />;
      default:
        return <Volume2 className="w-4 h-4 text-cyan-400 shrink-0" />;
    }
  };

  return (
    <div
      className="fixed inset-0 z-50 bg-black/80 backdrop-blur-sm flex items-center justify-center p-3 sm:p-6"
      onClick={onClose}
    >
      <div
        className="w-full max-w-2xl max-h-[86dvh] bg-zinc-950 border border-amber-500/50 rounded-xl shadow-2xl flex flex-col overflow-hidden"
        onClick={e => e.stopPropagation()}
      >
        {/* Header */}
        <div className="px-4 py-3 border-b border-zinc-800 bg-zinc-900/90 flex items-center justify-between gap-3 shrink-0">
          <div className="flex items-center space-x-2.5">
            <Mail className="w-5 h-5 text-amber-400" />
            <div>
              <h2 className="font-heading font-black text-sm sm:text-base uppercase tracking-wider text-white">
                COMMAND MESSAGES &amp; INBOX
              </h2>
              <p className="text-[10px] font-mono-tactical text-zinc-400">
                {unreadCount > 0 ? `${unreadCount} unread notice${unreadCount > 1 ? 's' : ''}` : 'All notices read'}
              </p>
            </div>
          </div>

          <button
            onClick={() => {
              soundEngine.playUIClick('back');
              onClose();
            }}
            className="w-8 h-8 rounded bg-zinc-900 border border-zinc-700 hover:border-amber-400 flex items-center justify-center text-zinc-300 hover:text-white transition-colors"
            aria-label="Close messages"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        {/* Tabs */}
        <div className="px-4 py-2 bg-zinc-900/50 border-b border-zinc-800 flex items-center justify-between gap-2 shrink-0">
          <div className="flex items-center space-x-1.5">
            <button
              onClick={() => {
                soundEngine.playUIClick('tab');
                setActiveTab('inbox');
              }}
              className={`px-3 py-1.5 rounded text-xs font-mono-tactical font-bold uppercase flex items-center space-x-1.5 transition-all ${
                activeTab === 'inbox'
                  ? 'bg-amber-500 text-black'
                  : 'bg-zinc-900 text-zinc-400 hover:text-white border border-zinc-800'
              }`}
            >
              <Mail className="w-3.5 h-3.5" />
              <span>INBOX</span>
              {unreadCount > 0 && (
                <span className={`px-1.5 py-0.2 rounded-full text-[10px] font-black ${activeTab === 'inbox' ? 'bg-black text-amber-400' : 'bg-amber-500 text-black'}`}>
                  {unreadCount}
                </span>
              )}
            </button>

            <button
              onClick={() => {
                soundEngine.playUIClick('tab');
                setActiveTab('squad');
              }}
              className={`px-3 py-1.5 rounded text-xs font-mono-tactical font-bold uppercase flex items-center space-x-1.5 transition-all ${
                activeTab === 'squad'
                  ? 'bg-amber-500 text-black'
                  : 'bg-zinc-900 text-zinc-400 hover:text-white border border-zinc-800'
              }`}
            >
              <MessageSquare className="w-3.5 h-3.5" />
              <span>SQUAD CHAT</span>
            </button>
          </div>

          {activeTab === 'inbox' && unreadCount > 0 && (
            <button
              onClick={() => {
                soundEngine.playUIClick('tab');
                onMarkAllRead();
              }}
              className="px-2.5 py-1 rounded bg-zinc-900 hover:bg-zinc-800 border border-zinc-700 text-[10px] font-mono-tactical text-zinc-300 hover:text-amber-300 flex items-center space-x-1 transition-colors"
            >
              <CheckCheck className="w-3.5 h-3.5 text-emerald-400" />
              <span>MARK ALL READ</span>
            </button>
          )}
        </div>

        {/* Body */}
        {activeTab === 'inbox' ? (
          <div className="flex-1 min-h-0 overflow-y-auto p-3 sm:p-4 space-y-2.5">
            {notices.map(item => {
              const isRead = readNoticeIds.includes(item.id);
              return (
                <div
                  key={item.id}
                  onClick={() => onMarkRead(item.id)}
                  className={`p-3 rounded-lg border transition-all cursor-pointer ${
                    isRead
                      ? 'bg-zinc-900/45 border-zinc-800/80 opacity-85'
                      : 'bg-zinc-900/95 border-amber-500/45 shadow-md'
                  }`}
                >
                  <div className="flex items-start justify-between gap-2">
                    <div className="flex items-start space-x-2.5 min-w-0">
                      <div className="mt-0.5">{getCategoryIcon(item.category)}</div>
                      <div className="min-w-0">
                        <div className="flex items-center space-x-2">
                          <h3 className="font-heading font-bold text-xs sm:text-sm text-white uppercase">
                            {item.title}
                          </h3>
                          {!isRead && (
                            <span className="px-1.5 py-0.2 rounded bg-amber-500 text-black text-[9px] font-mono-tactical font-black uppercase">
                              NEW
                            </span>
                          )}
                        </div>
                        <p className="text-xs text-zinc-300 mt-1 leading-relaxed">{item.body}</p>
                      </div>
                    </div>
                  </div>

                  {(item.targetLayer || item.isTrainingAction) && (
                    <div className="mt-2.5 flex justify-end">
                      <button
                        onClick={e => {
                          e.stopPropagation();
                          soundEngine.playUIClick('select');
                          onMarkRead(item.id);
                          onClose();
                          if (item.isTrainingAction && onOpenTraining) {
                            onOpenTraining();
                          } else if (item.targetLayer) {
                            onNavigateLayer(item.targetLayer);
                          }
                        }}
                        className="px-3 py-1 rounded bg-amber-500/20 hover:bg-amber-500 text-amber-300 hover:text-black border border-amber-500/50 text-[10px] sm:text-xs font-mono-tactical font-bold uppercase transition-colors flex items-center space-x-1"
                      >
                        <Sparkles className="w-3 h-3" />
                        <span>{item.actionLabel || 'Open'}</span>
                      </button>
                    </div>
                  )}
                </div>
              );
            })}
          </div>
        ) : (
          <div className="flex-1 min-h-0 flex flex-col p-3 sm:p-4 space-y-3">
            <div className="flex items-center justify-between text-[11px] font-mono-tactical text-zinc-400">
              <span className="flex items-center space-x-1.5">
                <User className="w-3.5 h-3.5 text-amber-400" />
                <span>Sending as <strong className="text-white">{playerOperator.name}</strong> (LV.{playerLevel})</span>
              </span>
              <button
                onClick={() => {
                  soundEngine.playUIClick('select');
                  onClose();
                  onNavigateLayer('room_lobby');
                }}
                className="text-cyan-400 hover:text-cyan-300 underline"
              >
                Open Full Room Lobby
              </button>
            </div>

            <div className="flex-1 min-h-[200px] max-h-[48dvh] overflow-y-auto space-y-2 pr-1">
              {combinedMessages.map(msg => (
                <div
                  key={msg.id}
                  className="p-2.5 rounded-lg bg-zinc-900/80 border border-zinc-800 text-xs font-mono-tactical"
                >
                  <div className="flex items-center justify-between text-[10px] mb-0.5">
                    <span className={msg.sender === 'SYSTEM' || msg.sender === 'COMMAND' ? 'text-amber-400 font-bold' : 'text-cyan-400 font-bold'}>
                      {msg.sender}
                    </span>
                    <span className="text-zinc-500">{msg.time}</span>
                  </div>
                  <p className="text-zinc-200 break-words">{msg.text}</p>
                </div>
              ))}
            </div>

            <div className="flex items-center space-x-2 pt-2 border-t border-zinc-800 shrink-0">
              <input
                type="text"
                placeholder="Type a message to squad..."
                value={chatInput}
                onChange={e => setChatInput(e.target.value)}
                onKeyDown={e => e.key === 'Enter' && handleSendSquadMessage()}
                className="flex-1 min-w-0 bg-zinc-900 border border-zinc-700 rounded-lg px-3 py-2 text-xs sm:text-sm text-white placeholder-zinc-500 outline-none focus:border-amber-400 select-text"
              />
              <button
                onClick={handleSendSquadMessage}
                className="px-3.5 py-2 rounded-lg bg-amber-500 hover:bg-amber-400 text-black font-heading font-bold text-xs uppercase flex items-center space-x-1 active:scale-95 transition-all shrink-0"
              >
                <Send className="w-3.5 h-3.5" />
                <span>Send</span>
              </button>
            </div>
          </div>
        )}
      </div>
    </div>
  );
};
