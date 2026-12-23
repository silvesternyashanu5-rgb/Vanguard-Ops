import {
  GameMode,
  MultiplayerRoomState,
  RankedPlayerEntry,
  RoomParticipant,
} from '../types/game';

type RoomListener = (room: MultiplayerRoomState) => void;
type LeaderboardListener = (leaderboard: RankedPlayerEntry[]) => void;
type ErrorListener = (message: string) => void;
type LaunchListener = (room: MultiplayerRoomState) => void;

export type ClashNetworkEvent =
  | {
      type: 'clash:start';
      clashId: string;
      p1Id: string;
      p1Name: string;
      p1Color: string;
      p2Id: string;
      p2Name: string;
      p2Color: string;
      durationMs: number;
      p1Ratio: number;
    }
  | {
      type: 'clash:progress';
      clashId: string;
      p1Id: string;
      p2Id: string;
      p1Ratio: number;
      p1Taps: number;
      p2Taps: number;
      timeRemainingMs: number;
    }
  | {
      type: 'clash:resolve';
      clashId: string;
      winnerId: string;
      loserId: string;
      p1Ratio: number;
      p1Taps: number;
      p2Taps: number;
    };

type ClashListener = (event: ClashNetworkEvent) => void;

const OFFLINE_RANKED_STORAGE_KEY = 'vanguard_offline_ranked_v2';
const RANKED_BY_UID_STORAGE_KEY = 'vanguard_ranked_by_uid_v1';

interface StoredPlayerRankRecord {
  uid: string;
  name: string;
  operatorId: string;
  level: number;
  rp: number;
  wins: number;
  losses: number;
  totalKills: number;
  totalDeaths: number;
}

const DEFAULT_OFFLINE_LEADERBOARD: RankedPlayerEntry[] = [
  { id: 'rk_01', name: 'KAL_EL_PRIME', operatorId: 'superman', level: 120, rankTier: 'APEX LEGEND', rp: 4820, wins: 142, losses: 11, kd: 4.85, status: 'offline' },
  { id: 'rk_02', name: 'KAKAROT_ULTRA', operatorId: 'son_goku', level: 118, rankTier: 'APEX LEGEND', rp: 4590, wins: 129, losses: 14, kd: 4.41, status: 'offline' },
  { id: 'rk_03', name: 'BALD_CAPE_Z', operatorId: 'saitama', level: 115, rankTier: 'APEX LEGEND', rp: 4310, wins: 118, losses: 16, kd: 4.12, status: 'offline' },
  { id: 'rk_04', name: 'NOVA_SPECTRE', operatorId: 'spectre_neon', level: 109, rankTier: 'GRANDMASTER', rp: 3980, wins: 96, losses: 21, kd: 3.45, status: 'offline' },
  { id: 'rk_05', name: 'SOLAR_KNIGHT', operatorId: 'superman', level: 104, rankTier: 'GRANDMASTER', rp: 3740, wins: 88, losses: 24, kd: 3.18, status: 'offline' },
  { id: 'rk_06', name: 'VEGETA_PRIDE', operatorId: 'son_goku', level: 101, rankTier: 'GRANDMASTER', rp: 3560, wins: 82, losses: 25, kd: 2.94, status: 'offline' },
  { id: 'rk_07', name: 'GHOST_RECON_07', operatorId: 'vanguard_recon', level: 97, rankTier: 'MASTER', rp: 3290, wins: 74, losses: 29, kd: 2.65, status: 'offline' },
  { id: 'rk_08', name: 'APEX_IRON', operatorId: 'reaper_apex', level: 92, rankTier: 'MASTER', rp: 3040, wins: 65, losses: 31, kd: 2.38, status: 'offline' },
  { id: 'rk_09', name: 'CIPHER_BLADE', operatorId: 'spectre_neon', level: 88, rankTier: 'DIAMOND', rp: 2680, wins: 56, losses: 33, kd: 2.09, status: 'offline' },
  { id: 'rk_11', name: 'VIPER_K9', operatorId: 'vanguard_recon', level: 79, rankTier: 'PLATINUM', rp: 2140, wins: 44, losses: 34, kd: 1.76, status: 'offline' },
  { id: 'rk_12', name: 'NIGHT_STALKER', operatorId: 'reaper_apex', level: 74, rankTier: 'PLATINUM', rp: 1890, wins: 39, losses: 36, kd: 1.54, status: 'offline' },
  { id: 'rk_13', name: 'COBRA_09', operatorId: 'spectre_neon', level: 68, rankTier: 'GOLD', rp: 1580, wins: 31, losses: 35, kd: 1.28, status: 'offline' },
  { id: 'rk_14', name: 'SMALLVILLE_77', operatorId: 'superman', level: 61, rankTier: 'GOLD', rp: 1360, wins: 25, losses: 32, kd: 1.12, status: 'offline' },
  { id: 'rk_15', name: 'ROOKIE_Z', operatorId: 'vanguard_recon', level: 45, rankTier: 'SILVER', rp: 980, wins: 16, losses: 29, kd: 0.89, status: 'offline' },
  { id: 'rk_16', name: 'CADET_ZERO', operatorId: 'reaper_apex', level: 28, rankTier: 'BRONZE', rp: 540, wins: 7, losses: 24, kd: 0.64, status: 'offline' },
];

const OFFLINE_BOT_POOL = [
  { name: 'Ignis_Witch', operatorId: 'witch_fire', operatorName: 'Fire & Water Witch', level: 97, rp: 3290 },
  { name: 'Aqua_Sorceress', operatorId: 'witch_water', operatorName: 'Fire & Water Witch', level: 88, rp: 2680 },
  { name: 'Pyro_Hex', operatorId: 'witch_fire', operatorName: 'Fire & Water Witch', level: 112, rp: 4120 },
  { name: 'Tide_Siren', operatorId: 'witch_water', operatorName: 'Fire & Water Witch', level: 105, rp: 3890 },
  { name: 'Ember_Coven', operatorId: 'witch_fire', operatorName: 'Fire & Water Witch', level: 92, rp: 3040 },
  { name: 'Frost_Witch', operatorId: 'witch_water', operatorName: 'Fire & Water Witch', level: 84, rp: 2450 },
  { name: 'Cinder_Mage', operatorId: 'witch_fire', operatorName: 'Fire & Water Witch', level: 79, rp: 2140 },
];

function computeRankTier(rp: number): string {
  if (rp >= 4200) return 'APEX LEGEND';
  if (rp >= 3500) return 'GRANDMASTER';
  if (rp >= 2900) return 'MASTER';
  if (rp >= 2300) return 'DIAMOND';
  if (rp >= 1800) return 'PLATINUM';
  if (rp >= 1300) return 'GOLD';
  if (rp >= 800) return 'SILVER';
  if (rp <= 0) return 'UNRANKED';
  return 'BRONZE';
}

function loadRankedByUidMap(): Record<string, StoredPlayerRankRecord> {
  try {
    const raw = localStorage.getItem(RANKED_BY_UID_STORAGE_KEY);
    if (raw) {
      const parsed = JSON.parse(raw) as Record<string, StoredPlayerRankRecord>;
      if (parsed && typeof parsed === 'object' && !Array.isArray(parsed)) {
        return parsed;
      }
    }
  } catch {
    // Ignore storage errors
  }
  return {};
}

function saveRankedByUidMap(map: Record<string, StoredPlayerRankRecord>): void {
  try {
    localStorage.setItem(RANKED_BY_UID_STORAGE_KEY, JSON.stringify(map));
  } catch {
    // Ignore storage quota errors
  }
}

function createEmptyRankRecord(uid: string, name = 'Player', level = 0): StoredPlayerRankRecord {
  return {
    uid,
    name: name.trim().slice(0, 64) || 'Player',
    operatorId: 'saitama',
    level: Math.max(0, Math.floor(level)),
    rp: 0,
    wins: 0,
    losses: 0,
    totalKills: 0,
    totalDeaths: 0,
  };
}

function computeExactKd(kills: number, deaths: number): number {
  if (kills <= 0) return 0;
  return Number((kills / Math.max(1, deaths)).toFixed(2));
}

function recordToEntry(rec: StoredPlayerRankRecord): RankedPlayerEntry {
  return {
    id: `player_${rec.uid}`,
    name: rec.name,
    operatorId: rec.operatorId,
    level: rec.level,
    rankTier: computeRankTier(rec.rp),
    rp: rec.rp,
    wins: rec.wins,
    losses: rec.losses,
    kd: computeExactKd(rec.totalKills, rec.totalDeaths),
    isPlayer: true,
    status: 'online',
  };
}

function buildLeaderboardWithPlayer(
  baseEntries: RankedPlayerEntry[],
  playerRec: StoredPlayerRankRecord
): RankedPlayerEntry[] {
  const rivals = baseEntries.filter(e => !e.isPlayer);
  return [...rivals, recordToEntry(playerRec)].sort((a, b) => b.rp - a.rp);
}

function loadOfflineLeaderboard(): RankedPlayerEntry[] {
  const byUid = loadRankedByUidMap();
  const keys = Object.keys(byUid);
  if (keys.length > 0) {
    const first = byUid[keys[0]];
    if (first) {
      return buildLeaderboardWithPlayer(DEFAULT_OFFLINE_LEADERBOARD, first);
    }
  }
  return buildLeaderboardWithPlayer(
    DEFAULT_OFFLINE_LEADERBOARD,
    createEmptyRankRecord('default', 'Player', 0)
  );
}

function saveOfflineLeaderboard(entries: RankedPlayerEntry[]): void {
  try {
    localStorage.setItem(OFFLINE_RANKED_STORAGE_KEY, JSON.stringify(entries));
  } catch {
    // Ignore storage quota errors
  }
}

class MultiplayerClient {
  private ws: WebSocket | null = null;
  private reconnectTimer: number | null = null;
  private offlineFallbackTimer: number | null = null;
  private clientId: string | null = null;
  private pendingQueue: string[] = [];

  private roomListeners = new Set<RoomListener>();
  private leaderboardListeners = new Set<LeaderboardListener>();
  private errorListeners = new Set<ErrorListener>();
  private launchListeners = new Set<LaunchListener>();
  private clashListeners = new Set<ClashListener>();

  private latestLeaderboard: RankedPlayerEntry[] = loadOfflineLeaderboard();
  private latestRoom: MultiplayerRoomState | null = null;
  private isOfflineRoomActive: boolean = false;

  constructor() {
    if (typeof window !== 'undefined') {
      window.addEventListener('online', () => {
        this.connect();
      });
    }
  }

  private isOnline(): boolean {
    return typeof navigator === 'undefined' || navigator.onLine !== false;
  }

  private createBotParticipant(index: number, usedNames: Set<string>): RoomParticipant {
    const candidate =
      OFFLINE_BOT_POOL.find(b => !usedNames.has(b.name)) || {
        name: `Challenger_${index + 1}`,
        operatorId: 'vanguard_recon',
        operatorName: 'Vanguard',
        level: 80,
        rp: 2050,
      };
    return {
      id: `offline_bot_${index + 1}_${candidate.name}`,
      name: candidate.name,
      operatorId: candidate.operatorId,
      operatorName: candidate.operatorName,
      level: candidate.level,
      rp: candidate.rp,
      isBot: true,
      isReady: true,
      isHost: false,
    };
  }

  private createOfflineRoom(params: {
    roomCode: string;
    mode: GameMode;
    mapId: string;
    playerName: string;
    operatorId: string;
    operatorName: string;
    level?: number;
    isRanked?: boolean;
  }): MultiplayerRoomState {
    const minPlayers = params.mode === 'ffa' ? 3 : 2;
    const maxPlayers = params.mode === 'ffa' ? 8 : 2;
    const players: RoomParticipant[] = [
      {
        id: 'local_offline_player',
        name: params.playerName,
        operatorId: params.operatorId,
        operatorName: params.operatorName,
        level: params.level ?? 1,
        rp: this.latestLeaderboard.find(e => e.isPlayer)?.rp ?? 0,
        isBot: false,
        isReady: true,
        isHost: true,
      },
    ];

    const targetBotCount = params.mode === 'ffa' ? 4 : 1;
    const usedNames = new Set(players.map(p => p.name));
    for (let i = 0; i < targetBotCount; i++) {
      const bot = this.createBotParticipant(i, usedNames);
      usedNames.add(bot.name);
      players.push(bot);
    }

    return {
      roomCode: params.roomCode || 'OFFLINE-BOT',
      mode: params.mode,
      isRanked: Boolean(params.isRanked),
      mapId: params.mapId,
      players,
      minPlayers,
      maxPlayers,
      countdownSeconds: null,
      status: 'waiting',
      chatMessages: [
        {
          id: `sys_offline_${Date.now()}`,
          sender: 'SYSTEM',
          text:
            params.mode === 'ffa'
              ? 'Offline Arena Skirmish ready! Add/remove AI challengers and click START MATCH anytime.'
              : 'Offline 1v1 Bot Match ready! Click START MATCH anytime to deploy.',
          time: new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' }),
        },
      ],
    };
  }

  private emitOfflineRoom(room: MultiplayerRoomState) {
    this.isOfflineRoomActive = true;
    this.latestRoom = room;
    this.roomListeners.forEach(cb => cb(room));
  }

  public connect() {
    if (!this.isOnline()) return;
    if (this.ws && (this.ws.readyState === WebSocket.OPEN || this.ws.readyState === WebSocket.CONNECTING)) {
      return;
    }
    const protocol = window.location.protocol === 'https:' ? 'wss:' : 'ws:';
    const wsUrl = `${protocol}//${window.location.host}/ws`;

    try {
      const ws = new WebSocket(wsUrl);
      this.ws = ws;

      ws.onopen = () => {
        this.isOfflineRoomActive = false;
        while (this.pendingQueue.length > 0) {
          const payload = this.pendingQueue.shift();
          if (payload) ws.send(payload);
        }
      };

      ws.onmessage = event => {
        try {
          const data = JSON.parse(String(event.data));
          if (data.type === 'welcome') {
            this.clientId = data.clientId || null;
            if (Array.isArray(data.leaderboard)) {
              this.latestLeaderboard = data.leaderboard;
              saveOfflineLeaderboard(data.leaderboard);
              this.leaderboardListeners.forEach(cb => cb(data.leaderboard));
            }
          } else if (data.type === 'leaderboard:update' && Array.isArray(data.leaderboard)) {
            this.latestLeaderboard = data.leaderboard;
            saveOfflineLeaderboard(data.leaderboard);
            this.leaderboardListeners.forEach(cb => cb(data.leaderboard));
          } else if (data.type === 'room:state' && data.room) {
            this.isOfflineRoomActive = false;
            this.latestRoom = data.room;
            this.roomListeners.forEach(cb => cb(data.room));
          } else if (data.type === 'room:error' && data.message) {
            this.errorListeners.forEach(cb => cb(String(data.message)));
          } else if (data.type === 'room:launch' && data.room) {
            this.latestRoom = data.room;
            this.launchListeners.forEach(cb => cb(data.room));
          } else if (
            data.type === 'clash:start' ||
            data.type === 'clash:progress' ||
            data.type === 'clash:resolve'
          ) {
            this.clashListeners.forEach(cb => cb(data as ClashNetworkEvent));
          }
        } catch {
          // Ignore malformed frame
        }
      };

      ws.onclose = () => {
        this.ws = null;
        if (this.isOnline() && this.reconnectTimer === null) {
          this.reconnectTimer = window.setTimeout(() => {
            this.reconnectTimer = null;
            this.connect();
          }, 3000);
        }
      };
    } catch {
      // Safe fallback
    }
  }

  private send(payload: Record<string, unknown>) {
    if (!this.isOnline()) return;
    this.connect();
    const encoded = JSON.stringify(payload);
    if (this.ws && this.ws.readyState === WebSocket.OPEN) {
      this.ws.send(encoded);
    } else {
      this.pendingQueue.push(encoded);
    }
  }

  public getClientId(): string | null {
    return this.clientId;
  }

  public updatePlayerIdentity(playerUid: string, playerName: string, level?: number): void {
    const uid = (playerUid || 'default').trim().slice(0, 128);
    const cleanName = (playerName || 'Player').trim().slice(0, 64) || 'Player';
    const map = loadRankedByUidMap();
    const existing = map[uid] || createEmptyRankRecord(uid, cleanName, level ?? 0);
    const updated: StoredPlayerRankRecord = {
      ...existing,
      uid,
      name: cleanName,
      level: typeof level === 'number' && Number.isFinite(level) ? Math.max(0, Math.floor(level)) : existing.level,
    };
    map[uid] = updated;
    saveRankedByUidMap(map);

    const merged = buildLeaderboardWithPlayer(this.latestLeaderboard, updated);
    this.latestLeaderboard = merged;
    this.leaderboardListeners.forEach(cb => cb(merged));

    if (this.isOnline()) {
      this.send({ type: 'ranked:identity', playerUid: uid, playerName: cleanName, level: updated.level });
    }
  }

  public async fetchLeaderboard(
    playerUid?: string,
    playerName?: string,
    level?: number
  ): Promise<RankedPlayerEntry[]> {
    const uid = (playerUid || 'default').trim().slice(0, 128);
    const map = loadRankedByUidMap();
    const localRec = map[uid] || createEmptyRankRecord(uid, playerName || 'Player', level ?? 0);
    if (playerName && playerName.trim()) {
      localRec.name = playerName.trim().slice(0, 64);
    }
    if (typeof level === 'number' && Number.isFinite(level)) {
      localRec.level = Math.max(0, Math.floor(level));
    }
    if (playerUid) {
      map[uid] = localRec;
      saveRankedByUidMap(map);
    }

    if (this.isOnline()) {
      try {
        const qs = new URLSearchParams();
        if (playerUid) qs.set('uid', uid);
        if (localRec.name) qs.set('name', localRec.name);
        qs.set('level', String(localRec.level));
        const res = await fetch(`/api/ranked?${qs.toString()}`);
        if (res.ok) {
          const json = await res.json();
          if (Array.isArray(json.leaderboard)) {
            const serverList = json.leaderboard as RankedPlayerEntry[];
            const serverPlayer = serverList.find(e => e.isPlayer);
            // Never let a brand-new server reset overwrite earned local per-uid rating
            const chosenRec: StoredPlayerRankRecord =
              serverPlayer && serverPlayer.wins + serverPlayer.losses > localRec.wins + localRec.losses
                ? {
                    uid,
                    name: localRec.name || serverPlayer.name,
                    operatorId: serverPlayer.operatorId,
                    level: localRec.level,
                    rp: serverPlayer.rp,
                    wins: serverPlayer.wins,
                    losses: serverPlayer.losses,
                    totalKills: Math.round(serverPlayer.kd * Math.max(1, serverPlayer.losses || 1)),
                    totalDeaths: Math.max(0, serverPlayer.losses),
                  }
                : localRec;
            if (playerUid) {
              map[uid] = chosenRec;
              saveRankedByUidMap(map);
            }
            const merged = buildLeaderboardWithPlayer(serverList, chosenRec);
            this.latestLeaderboard = merged;
            saveOfflineLeaderboard(merged);
            this.leaderboardListeners.forEach(cb => cb(merged));
            return merged;
          }
        }
      } catch {
        // Ignore network fallback error
      }
      this.send({ type: 'ranked:get', playerUid: uid, playerName: localRec.name, level: localRec.level });
    }

    const fallback = buildLeaderboardWithPlayer(this.latestLeaderboard.length > 0 ? this.latestLeaderboard : DEFAULT_OFFLINE_LEADERBOARD, localRec);
    this.latestLeaderboard = fallback;
    this.leaderboardListeners.forEach(cb => cb(fallback));
    return fallback;
  }

  public async reportRankedResult(
    won: boolean,
    kills: number,
    deaths: number,
    operatorId: string,
    level?: number,
    playerName?: string,
    playerUid?: string
  ): Promise<void> {
    const uid = (playerUid || 'default').trim().slice(0, 128);
    const map = loadRankedByUidMap();
    const prev = map[uid] || createEmptyRankRecord(uid, playerName || 'Player', level ?? 0);
    const rpDelta = won ? 35 : -15;
    const updatedRec: StoredPlayerRankRecord = {
      uid,
      name: playerName?.trim() ? playerName.trim().slice(0, 64) : prev.name,
      operatorId,
      level: typeof level === 'number' && Number.isFinite(level) ? Math.max(0, Math.floor(level)) : prev.level,
      rp: Math.max(0, prev.rp + rpDelta),
      wins: prev.wins + (won ? 1 : 0),
      losses: prev.losses + (won ? 0 : 1),
      totalKills: prev.totalKills + Math.max(0, Math.floor(kills)),
      totalDeaths: prev.totalDeaths + Math.max(0, Math.floor(deaths)),
    };
    map[uid] = updatedRec;
    saveRankedByUidMap(map);

    if (this.isOnline()) {
      try {
        const res = await fetch('/api/ranked/result', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({
            won,
            kills,
            deaths,
            operatorId,
            level: updatedRec.level,
            playerName: updatedRec.name,
            playerUid: uid,
          }),
        });
        if (res.ok) {
          const json = await res.json();
          if (Array.isArray(json.leaderboard)) {
            const merged = buildLeaderboardWithPlayer(json.leaderboard as RankedPlayerEntry[], updatedRec);
            this.latestLeaderboard = merged;
            saveOfflineLeaderboard(merged);
            this.leaderboardListeners.forEach(cb => cb(merged));
            return;
          }
        }
      } catch {
        // Fall through to local update
      }
    }

    const sorted = buildLeaderboardWithPlayer(
      this.latestLeaderboard.length > 0 ? this.latestLeaderboard : DEFAULT_OFFLINE_LEADERBOARD,
      updatedRec
    );
    saveOfflineLeaderboard(sorted);
    this.latestLeaderboard = sorted;
    this.leaderboardListeners.forEach(cb => cb(sorted));
  }

  public joinRoom(params: {
    roomCode: string;
    mode: GameMode;
    mapId: string;
    playerName: string;
    operatorId: string;
    operatorName: string;
    level?: number;
    isRanked?: boolean;
  }) {
    if (this.offlineFallbackTimer !== null) {
      window.clearTimeout(this.offlineFallbackTimer);
      this.offlineFallbackTimer = null;
    }

    if (!this.isOnline()) {
      this.emitOfflineRoom(this.createOfflineRoom(params));
      return;
    }

    this.send({ type: 'room:join', ...params });

    // If WebSocket cannot connect quickly (e.g. flaky captive network / APK offline), populate offline bot room
    this.offlineFallbackTimer = window.setTimeout(() => {
      this.offlineFallbackTimer = null;
      if (!this.ws || this.ws.readyState !== WebSocket.OPEN) {
        this.emitOfflineRoom(this.createOfflineRoom(params));
      }
    }, 1100);
  }

  public setMode(mode: GameMode) {
    if (this.isOfflineRoomActive && this.latestRoom) {
      const host = this.latestRoom.players[0];
      const nextPlayers =
        mode === 'duel_1v1'
          ? this.latestRoom.players.slice(0, 2)
          : [...this.latestRoom.players];
      if (mode === 'ffa' && nextPlayers.length < 3) {
        const used = new Set(nextPlayers.map(p => p.name));
        while (nextPlayers.length < 4) {
          const bot = this.createBotParticipant(nextPlayers.length, used);
          used.add(bot.name);
          nextPlayers.push(bot);
        }
      } else if (mode === 'duel_1v1' && nextPlayers.length < 2 && host) {
        nextPlayers.push(this.createBotParticipant(0, new Set([host.name])));
      }
      this.emitOfflineRoom({
        ...this.latestRoom,
        mode,
        minPlayers: mode === 'ffa' ? 3 : 2,
        maxPlayers: mode === 'ffa' ? 8 : 2,
        players: nextPlayers,
        countdownSeconds: null,
        status: 'waiting',
      });
      return;
    }
    this.send({ type: 'room:set_mode', mode });
  }

  public setMap(mapId: string) {
    if (this.isOfflineRoomActive && this.latestRoom) {
      this.emitOfflineRoom({ ...this.latestRoom, mapId });
      return;
    }
    this.send({ type: 'room:set_map', mapId });
  }

  public addChallenger() {
    if (this.isOfflineRoomActive && this.latestRoom) {
      if (this.latestRoom.players.length >= this.latestRoom.maxPlayers) {
        this.errorListeners.forEach(cb => cb('Room is already full!'));
        return;
      }
      const used = new Set(this.latestRoom.players.map(p => p.name));
      const bot = this.createBotParticipant(this.latestRoom.players.length, used);
      this.emitOfflineRoom({
        ...this.latestRoom,
        players: [...this.latestRoom.players, bot],
      });
      return;
    }
    this.send({ type: 'room:add_bot' });
  }

  public removeChallenger() {
    if (this.isOfflineRoomActive && this.latestRoom) {
      const idx = [...this.latestRoom.players].reverse().findIndex(p => p.isBot);
      if (idx !== -1) {
        const actual = this.latestRoom.players.length - 1 - idx;
        const nextPlayers = [...this.latestRoom.players];
        nextPlayers.splice(actual, 1);
        this.emitOfflineRoom({ ...this.latestRoom, players: nextPlayers });
      }
      return;
    }
    this.send({ type: 'room:remove_bot' });
  }

  public sendChat(sender: string, text: string) {
    if (this.isOfflineRoomActive && this.latestRoom) {
      const clean = text.trim().slice(0, 180);
      if (!clean) return;
      this.emitOfflineRoom({
        ...this.latestRoom,
        chatMessages: [
          ...this.latestRoom.chatMessages,
          {
            id: `local_chat_${Date.now()}`,
            sender,
            text: clean,
            time: new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' }),
          },
        ].slice(-40),
      });
      return;
    }
    this.send({ type: 'room:chat', sender, text });
  }

  public startRoomMatch() {
    if (this.isOfflineRoomActive && this.latestRoom) {
      if (this.latestRoom.players.length < this.latestRoom.minPlayers) {
        this.errorListeners.forEach(cb =>
          cb(
            this.latestRoom?.mode === 'ffa'
              ? 'Free-For-All requires at least 3 players!'
              : '1v1 Match requires 2 players!'
          )
        );
        return;
      }
      const launched: MultiplayerRoomState = {
        ...this.latestRoom,
        status: 'launching',
      };
      this.latestRoom = launched;
      this.launchListeners.forEach(cb => cb(launched));
      return;
    }
    this.send({ type: 'room:start' });
  }

  public subscribeRoom(cb: RoomListener): () => void {
    this.connect();
    this.roomListeners.add(cb);
    if (this.latestRoom) cb(this.latestRoom);
    return () => {
      this.roomListeners.delete(cb);
    };
  }

  public subscribeLeaderboard(cb: LeaderboardListener): () => void {
    this.connect();
    this.leaderboardListeners.add(cb);
    if (this.latestLeaderboard.length > 0) cb(this.latestLeaderboard);
    return () => {
      this.leaderboardListeners.delete(cb);
    };
  }

  public subscribeError(cb: ErrorListener): () => void {
    this.errorListeners.add(cb);
    return () => {
      this.errorListeners.delete(cb);
    };
  }

  public subscribeLaunch(cb: LaunchListener): () => void {
    this.launchListeners.add(cb);
    return () => {
      this.launchListeners.delete(cb);
    };
  }

  public getLatestRoom(): MultiplayerRoomState | null {
    return this.latestRoom;
  }

  public activateUltimateClash(playerName: string, accentColor: string) {
    if (this.isOfflineRoomActive || !this.isOnline()) return;
    this.send({ type: 'clash:ult_activate', playerName, accentColor });
  }

  public sendClashTap(clashId: string) {
    if (this.isOfflineRoomActive || !this.isOnline()) return;
    this.send({ type: 'clash:tap', clashId });
  }

  public subscribeClash(cb: ClashListener): () => void {
    this.clashListeners.add(cb);
    return () => {
      this.clashListeners.delete(cb);
    };
  }
}

export const multiplayerClient = new MultiplayerClient();
