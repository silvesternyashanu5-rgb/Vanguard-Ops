import 'dotenv/config';
import express from 'express';
import fs from 'node:fs';
import http from 'node:http';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { GoogleGenAI } from '@google/genai';
import { WebSocketServer, WebSocket } from 'ws';
import { getHeroVoiceSpec, TOP_8_HERO_VOICES } from './src/audio/heroVoiceCatalog.ts';

// Dedicated module-scope v1beta client required for Gemini 3.8 TTS models
const audioAi = process.env.GEMINI_API_KEY
  ? new GoogleGenAI({
      apiKey: process.env.GEMINI_API_KEY,
      apiVersion: 'v1beta',
      httpOptions: {
        headers: {
          'User-Agent': 'aistudio-build',
        },
      },
    })
  : null;

const voiceMemoryCache = new Map<string, Buffer>();
const voiceInflight = new Map<string, Promise<Buffer>>();
let ttsBlockedUntilMs = 0;
let lastTtsCooldownLogMs = 0;

function stripExpressiveTags(text: string): string {
  return text.replace(/<[^>]+>/g, '').replace(/\s+/g, ' ').trim();
}

if (!process.env.DISABLE_HMR) {
  process.env.DISABLE_HMR = 'true';
}

type GameMode = 'ffa' | 'duel_1v1';

interface RankedPlayerEntry {
  id: string;
  name: string;
  operatorId: string;
  level: number;
  rankTier: string;
  rp: number;
  wins: number;
  losses: number;
  kd: number;
  isPlayer?: boolean;
  status: 'online' | 'in_duel' | 'offline';
}

interface RoomParticipant {
  id: string;
  name: string;
  operatorId: string;
  operatorName: string;
  level: number;
  rp: number;
  isBot: boolean;
  isReady: boolean;
  isHost: boolean;
}

interface MultiplayerRoomState {
  roomCode: string;
  mode: GameMode;
  isRanked: boolean;
  mapId: string;
  players: RoomParticipant[];
  minPlayers: number;
  maxPlayers: number;
  countdownSeconds: number | null;
  status: 'waiting' | 'countdown' | 'launching' | 'in_match';
  chatMessages: Array<{ id: string; sender: string; text: string; time: string }>;
}

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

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

const rankedRivals: RankedPlayerEntry[] = [
  { id: 'rk_01', name: 'KAL_EL_PRIME', operatorId: 'superman', level: 120, rankTier: 'APEX LEGEND', rp: 4820, wins: 142, losses: 11, kd: 4.85, status: 'online' },
  { id: 'rk_02', name: 'KAKAROT_ULTRA', operatorId: 'son_goku', level: 118, rankTier: 'APEX LEGEND', rp: 4590, wins: 129, losses: 14, kd: 4.41, status: 'in_duel' },
  { id: 'rk_03', name: 'BALD_CAPE_Z', operatorId: 'saitama', level: 115, rankTier: 'APEX LEGEND', rp: 4310, wins: 118, losses: 16, kd: 4.12, status: 'online' },
  { id: 'rk_04', name: 'NOVA_SPECTRE', operatorId: 'spectre_neon', level: 109, rankTier: 'GRANDMASTER', rp: 3980, wins: 96, losses: 21, kd: 3.45, status: 'online' },
  { id: 'rk_05', name: 'SOLAR_KNIGHT', operatorId: 'superman', level: 104, rankTier: 'GRANDMASTER', rp: 3740, wins: 88, losses: 24, kd: 3.18, status: 'online' },
  { id: 'rk_06', name: 'VEGETA_PRIDE', operatorId: 'son_goku', level: 101, rankTier: 'GRANDMASTER', rp: 3560, wins: 82, losses: 25, kd: 2.94, status: 'in_duel' },
  { id: 'rk_07', name: 'GHOST_RECON_07', operatorId: 'vanguard_recon', level: 97, rankTier: 'MASTER', rp: 3290, wins: 74, losses: 29, kd: 2.65, status: 'online' },
  { id: 'rk_08', name: 'APEX_IRON', operatorId: 'reaper_apex', level: 92, rankTier: 'MASTER', rp: 3040, wins: 65, losses: 31, kd: 2.38, status: 'offline' },
  { id: 'rk_09', name: 'CIPHER_BLADE', operatorId: 'spectre_neon', level: 88, rankTier: 'DIAMOND', rp: 2680, wins: 56, losses: 33, kd: 2.09, status: 'online' },
  { id: 'rk_11', name: 'VIPER_K9', operatorId: 'vanguard_recon', level: 79, rankTier: 'PLATINUM', rp: 2140, wins: 44, losses: 34, kd: 1.76, status: 'online' },
  { id: 'rk_12', name: 'NIGHT_STALKER', operatorId: 'reaper_apex', level: 74, rankTier: 'PLATINUM', rp: 1890, wins: 39, losses: 36, kd: 1.54, status: 'online' },
  { id: 'rk_13', name: 'COBRA_09', operatorId: 'spectre_neon', level: 68, rankTier: 'GOLD', rp: 1580, wins: 31, losses: 35, kd: 1.28, status: 'offline' },
  { id: 'rk_14', name: 'SMALLVILLE_77', operatorId: 'superman', level: 61, rankTier: 'GOLD', rp: 1360, wins: 25, losses: 32, kd: 1.12, status: 'online' },
  { id: 'rk_15', name: 'ROOKIE_Z', operatorId: 'vanguard_recon', level: 45, rankTier: 'SILVER', rp: 980, wins: 16, losses: 29, kd: 0.89, status: 'online' },
  { id: 'rk_16', name: 'CADET_ZERO', operatorId: 'reaper_apex', level: 28, rankTier: 'BRONZE', rp: 540, wins: 7, losses: 24, kd: 0.64, status: 'offline' },
];

interface ServerPlayerRankRecord {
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

const playerRankRecords = new Map<string, ServerPlayerRankRecord>();

function getOrCreatePlayerRank(uidRaw?: unknown, nameRaw?: unknown, levelRaw?: unknown): ServerPlayerRankRecord {
  const uid = String(uidRaw || 'default').trim().slice(0, 128) || 'default';
  let rec = playerRankRecords.get(uid);
  if (!rec) {
    rec = {
      uid,
      name: String(nameRaw || 'NEW_PLAYER').trim().slice(0, 64) || 'NEW_PLAYER',
      operatorId: 'saitama',
      level: typeof levelRaw === 'number' && Number.isFinite(levelRaw) ? Math.max(0, Math.floor(levelRaw)) : 0,
      rp: 0,
      wins: 0,
      losses: 0,
      totalKills: 0,
      totalDeaths: 0,
    };
    playerRankRecords.set(uid, rec);
  } else {
    if (typeof nameRaw === 'string' && nameRaw.trim()) {
      rec.name = nameRaw.trim().slice(0, 64);
    }
    if (typeof levelRaw === 'number' && Number.isFinite(levelRaw)) {
      rec.level = Math.max(0, Math.floor(levelRaw));
    }
  }
  return rec;
}

function getSortedLeaderboard(playerUid?: string, playerName?: string, playerLevel?: number): RankedPlayerEntry[] {
  const rec = getOrCreatePlayerRank(playerUid, playerName, playerLevel);
  const kd = rec.totalKills <= 0 ? 0 : Number((rec.totalKills / Math.max(1, rec.totalDeaths)).toFixed(2));
  const playerEntry: RankedPlayerEntry = {
    id: `player_${rec.uid}`,
    name: rec.name,
    operatorId: rec.operatorId,
    level: rec.level,
    rankTier: computeRankTier(rec.rp),
    rp: rec.rp,
    wins: rec.wins,
    losses: rec.losses,
    kd,
    isPlayer: true,
    status: 'online',
  };
  return [...rankedRivals, playerEntry].sort((a, b) => b.rp - a.rp);
}

const rooms = new Map<string, MultiplayerRoomState>();
const roomClients = new Map<string, Set<WebSocket>>();
const clientInfo = new Map<WebSocket, { clientId: string; roomCode: string | null }>();

interface PendingUltActivation {
  clientId: string;
  playerName: string;
  accentColor: string;
  expiresAt: number;
  timeout: ReturnType<typeof setTimeout>;
}

interface ActiveRoomClash {
  clashId: string;
  p1Id: string;
  p1Name: string;
  p1Color: string;
  p2Id: string;
  p2Name: string;
  p2Color: string;
  goldRatio: number; // 0..1 relative to p1
  p1Taps: number;
  p2Taps: number;
  lastP1TapAt: number;
  lastP2TapAt: number;
  endsAt: number;
  resolveTimer: ReturnType<typeof setTimeout>;
}

const roomPendingUlt = new Map<string, PendingUltActivation>();
const roomActiveClash = new Map<string, ActiveRoomClash>();

const BOT_POOL = [
  { name: 'Ignis_Witch', operatorId: 'witch_fire', operatorName: 'Fire & Water Witch', level: 97, rp: 3290 },
  { name: 'Aqua_Sorceress', operatorId: 'witch_water', operatorName: 'Fire & Water Witch', level: 88, rp: 2680 },
  { name: 'Pyro_Hex', operatorId: 'witch_fire', operatorName: 'Fire & Water Witch', level: 112, rp: 4120 },
  { name: 'Tide_Siren', operatorId: 'witch_water', operatorName: 'Fire & Water Witch', level: 105, rp: 3890 },
  { name: 'Ember_Coven', operatorId: 'witch_fire', operatorName: 'Fire & Water Witch', level: 92, rp: 3040 },
  { name: 'Frost_Witch', operatorId: 'witch_water', operatorName: 'Fire & Water Witch', level: 84, rp: 2450 },
  { name: 'Cinder_Mage', operatorId: 'witch_fire', operatorName: 'Fire & Water Witch', level: 79, rp: 2140 },
];

function getOrCreateRoom(roomCode: string, mode: GameMode = 'ffa', mapId = 'city_z', isRanked = false): MultiplayerRoomState {
  const existing = rooms.get(roomCode);
  if (existing) return existing;

  const minPlayers = mode === 'ffa' ? 3 : 2;
  const maxPlayers = mode === 'ffa' ? 8 : 2;
  const fresh: MultiplayerRoomState = {
    roomCode,
    mode,
    isRanked,
    mapId,
    players: [],
    minPlayers,
    maxPlayers,
    countdownSeconds: null,
    status: 'waiting',
    chatMessages: [
      {
        id: `sys_${Date.now()}`,
        sender: 'SYSTEM',
        text:
          mode === 'ffa'
            ? `Free-For-All lobby #${roomCode} open. Minimum 3 players required to begin the 2:00 launch countdown.`
            : `1v1 Match lobby #${roomCode} open. Strictly 2 players maximum.`,
        time: new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' }),
      },
    ],
  };
  rooms.set(roomCode, fresh);
  return fresh;
}

function broadcastRoom(roomCode: string, payload: unknown) {
  const subs = roomClients.get(roomCode);
  if (!subs) return;
  const encoded = JSON.stringify(payload);
  for (const ws of subs) {
    if (ws.readyState === WebSocket.OPEN) {
      ws.send(encoded);
    }
  }
}

function broadcastAll(payload: unknown) {
  const encoded = JSON.stringify(payload);
  for (const ws of clientInfo.keys()) {
    if (ws.readyState === WebSocket.OPEN) {
      ws.send(encoded);
    }
  }
}

function enforceRoomRules(room: MultiplayerRoomState) {
  room.minPlayers = room.mode === 'ffa' ? 3 : 2;
  room.maxPlayers = room.mode === 'ffa' ? 8 : 2;

  if (room.mode === 'duel_1v1' && room.players.length > 2) {
    room.players = room.players.slice(0, 2);
  }

  if (room.mode === 'ffa') {
    if (room.players.length >= 3) {
      if (room.countdownSeconds === null && room.status !== 'launching' && room.status !== 'in_match') {
        room.countdownSeconds = 120; // 2 minutes countdown starts once 3+ players found
        room.status = 'countdown';
        room.chatMessages.push({
          id: `cd_${Date.now()}`,
          sender: 'SYSTEM',
          text: '3+ players found! 2:00 countdown started — extra challengers can still join before launch.',
          time: new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' }),
        });
      }
    } else {
      room.countdownSeconds = null;
      if (room.status === 'countdown') {
        room.status = 'waiting';
      }
    }
  } else {
    // 1v1 mode: no 2-minute countdown; strictly 2 players
    room.countdownSeconds = null;
    room.status = room.players.length === 2 ? 'countdown' : 'waiting';
  }
}

// Authoritative 1-second server tick for active Free-For-All 2-minute join countdowns
setInterval(() => {
  for (const [roomCode, room] of rooms.entries()) {
    if (room.mode === 'ffa' && room.status === 'countdown' && room.countdownSeconds !== null) {
      if (room.players.length < 3) {
        room.countdownSeconds = null;
        room.status = 'waiting';
        broadcastRoom(roomCode, { type: 'room:state', room });
        continue;
      }

      room.countdownSeconds = Math.max(0, room.countdownSeconds - 1);
      if (room.countdownSeconds === 0) {
        room.status = 'launching';
        broadcastRoom(roomCode, { type: 'room:state', room });
        broadcastRoom(roomCode, { type: 'room:launch', room });
      } else {
        broadcastRoom(roomCode, { type: 'room:state', room });
      }
    }
  }
}, 1000);

async function startServer() {
  const app = express();
  app.use(express.json());

  const serverBootId = `v_${Date.now()}`;
  const getBuildVersion = (): string => {
    try {
      const distIndex = path.resolve(__dirname, 'dist', 'index.html');
      if (fs.existsSync(distIndex)) {
        const stat = fs.statSync(distIndex);
        return `build_${Math.round(stat.mtimeMs)}_${stat.size}`;
      }
    } catch {
      // Fallback to boot id
    }
    return serverBootId;
  };

  // Uncached live version endpoint so active clients automatically detect new deployments
  app.get('/api/version', (_req, res) => {
    res.setHeader('Cache-Control', 'no-store, no-cache, must-revalidate, proxy-revalidate');
    res.setHeader('Pragma', 'no-cache');
    res.setHeader('Expires', '0');
    res.json({ version: getBuildVersion() });
  });

  // Server-side shared voice bundle & cached Gemini 3.8 TTS proxy for top 8 hero voice lines
  const isProdMode = process.env.NODE_ENV === 'production';
  const devSharedVoicesDir = path.resolve(__dirname, 'public', 'audio', 'voices');
  const prodSharedVoicesDir = path.resolve(__dirname, 'dist', 'audio', 'voices');
  const sharedVoicesReadDir =
    isProdMode && fs.existsSync(prodSharedVoicesDir) ? prodSharedVoicesDir : devSharedVoicesDir;
  const voiceCacheDir = path.resolve(__dirname, '.voice-cache');

  try {
    if (!fs.existsSync(voiceCacheDir)) {
      fs.mkdirSync(voiceCacheDir, { recursive: true });
    }
    if (!isProdMode && !fs.existsSync(devSharedVoicesDir)) {
      fs.mkdirSync(devSharedVoicesDir, { recursive: true });
    }
  } catch {
    // Fallback cleanly to memory-only cache if filesystem is read-only
  }

  const VOICE_EXT_MIME: Record<string, string> = {
    '.wav': 'audio/wav',
    '.mp3': 'audio/mpeg',
    '.ogg': 'audio/ogg',
    '.m4a': 'audio/mp4',
  };

  const resolveContainedPath = (baseDir: string, ...parts: string[]): string | null => {
    const baseResolved = path.resolve(baseDir);
    const targetResolved = path.resolve(baseResolved, ...parts);
    if (!targetResolved.startsWith(baseResolved + path.sep)) {
      return null;
    }
    return targetResolved;
  };

  const findBundledVoiceFile = (
    operatorId: string,
    lineKey: string
  ): { filePath: string; ext: string; mimeType: string } | null => {
    if (!getHeroVoiceSpec(operatorId, lineKey)) return null;
    for (const ext of Object.keys(VOICE_EXT_MIME)) {
      const candidate = resolveContainedPath(sharedVoicesReadDir, operatorId, `${lineKey}${ext}`);
      if (candidate && fs.existsSync(candidate)) {
        try {
          const stat = fs.statSync(candidate);
          if (stat.isFile() && stat.size > 44) {
            return { filePath: candidate, ext, mimeType: VOICE_EXT_MIME[ext] };
          }
        } catch {
          // Continue scanning
        }
      }
    }
    return null;
  };

  const findCachedOrBundledVoice = (
    operatorId: string,
    lineKey: string
  ): { buffer: Buffer; ext: string; mimeType: string; source: 'shared' | 'cache' } | null => {
    const bundled = findBundledVoiceFile(operatorId, lineKey);
    if (bundled) {
      try {
        const buf = fs.readFileSync(bundled.filePath);
        if (buf.length > 44) {
          return { buffer: buf, ext: bundled.ext, mimeType: bundled.mimeType, source: 'shared' };
        }
      } catch {
        // Fallback to cache
      }
    }
    const safeKey = `${operatorId.replace(/[^a-z0-9_]/gi, '_')}_${lineKey.replace(/[^a-z0-9_]/gi, '_')}`;
    const memHit = voiceMemoryCache.get(safeKey);
    if (memHit && memHit.length > 44) {
      return { buffer: memHit, ext: '.wav', mimeType: 'audio/wav', source: 'cache' };
    }
    const diskPath = resolveContainedPath(voiceCacheDir, `${safeKey}.wav`);
    if (diskPath && fs.existsSync(diskPath)) {
      try {
        const diskBuf = fs.readFileSync(diskPath);
        if (diskBuf.length > 44) {
          voiceMemoryCache.set(safeKey, diskBuf);
          return { buffer: diskBuf, ext: '.wav', mimeType: 'audio/wav', source: 'cache' };
        }
      } catch {
        // Ignore read failure
      }
    }
    return null;
  };

  const detectAudioFormat = (
    buf: Buffer
  ): { ext: '.wav' | '.mp3' | '.ogg' | '.m4a'; mime: string } | null => {
    if (buf.length < 16) return null;
    if (
      buf.subarray(0, 4).toString('ascii') === 'RIFF' &&
      buf.subarray(8, 12).toString('ascii') === 'WAVE'
    ) {
      return { ext: '.wav', mime: 'audio/wav' };
    }
    if (
      buf.subarray(0, 3).toString('ascii') === 'ID3' ||
      (buf[0] === 0xff && (buf[1] & 0xe0) === 0xe0)
    ) {
      return { ext: '.mp3', mime: 'audio/mpeg' };
    }
    if (buf.subarray(0, 4).toString('ascii') === 'OggS') {
      return { ext: '.ogg', mime: 'audio/ogg' };
    }
    if (buf.subarray(4, 8).toString('ascii') === 'ftyp') {
      return { ext: '.m4a', mime: 'audio/mp4' };
    }
    return null;
  };

  const CRC32_TABLE = (() => {
    const tbl = new Uint32Array(256);
    for (let i = 0; i < 256; i++) {
      let c = i;
      for (let k = 0; k < 8; k++) {
        c = c & 1 ? 0xedb88320 ^ (c >>> 1) : c >>> 1;
      }
      tbl[i] = c >>> 0;
    }
    return tbl;
  })();

  const computeCrc32 = (buf: Buffer): number => {
    let crc = 0xffffffff;
    for (let i = 0; i < buf.length; i++) {
      crc = CRC32_TABLE[(crc ^ buf[i]) & 0xff] ^ (crc >>> 8);
    }
    return (crc ^ 0xffffffff) >>> 0;
  };

  const buildStoreZip = (entries: Array<{ name: string; data: Buffer }>): Buffer => {
    const localParts: Buffer[] = [];
    const centralParts: Buffer[] = [];
    let offset = 0;

    for (const entry of entries) {
      const nameBuf = Buffer.from(entry.name, 'utf8');
      const crc = computeCrc32(entry.data);
      const size = entry.data.length;

      const local = Buffer.alloc(30 + nameBuf.length);
      local.writeUInt32LE(0x04034b50, 0);
      local.writeUInt16LE(20, 4);
      local.writeUInt16LE(0x0800, 6);
      local.writeUInt16LE(0, 8);
      local.writeUInt16LE(0, 10);
      local.writeUInt16LE(0, 12);
      local.writeUInt32LE(crc, 14);
      local.writeUInt32LE(size, 18);
      local.writeUInt32LE(size, 22);
      local.writeUInt16LE(nameBuf.length, 26);
      local.writeUInt16LE(0, 28);
      nameBuf.copy(local, 30);

      localParts.push(local, entry.data);

      const central = Buffer.alloc(46 + nameBuf.length);
      central.writeUInt32LE(0x02014b50, 0);
      central.writeUInt16LE(20, 4);
      central.writeUInt16LE(20, 6);
      central.writeUInt16LE(0x0800, 8);
      central.writeUInt16LE(0, 10);
      central.writeUInt16LE(0, 12);
      central.writeUInt16LE(0, 14);
      central.writeUInt32LE(crc, 16);
      central.writeUInt32LE(size, 20);
      central.writeUInt32LE(size, 24);
      central.writeUInt16LE(nameBuf.length, 28);
      central.writeUInt16LE(0, 30);
      central.writeUInt16LE(0, 32);
      central.writeUInt16LE(0, 34);
      central.writeUInt16LE(0, 36);
      central.writeUInt32LE(0, 38);
      central.writeUInt32LE(offset, 42);
      nameBuf.copy(central, 46);

      centralParts.push(central);
      offset += local.length + size;
    }

    const centralDirSize = centralParts.reduce((acc, b) => acc + b.length, 0);
    const eocd = Buffer.alloc(22);
    eocd.writeUInt32LE(0x06054b50, 0);
    eocd.writeUInt16LE(0, 4);
    eocd.writeUInt16LE(0, 6);
    eocd.writeUInt16LE(entries.length, 8);
    eocd.writeUInt16LE(entries.length, 10);
    eocd.writeUInt32LE(centralDirSize, 12);
    eocd.writeUInt32LE(offset, 16);
    eocd.writeUInt16LE(0, 20);

    return Buffer.concat([...localParts, ...centralParts, eocd]);
  };

  app.get('/api/voices/manifest', (_req, res) => {
    const slots: Array<{
      operatorId: string;
      lineKey: string;
      available: boolean;
      source: 'shared' | 'cache' | 'none';
      ext: string | null;
      sizeBytes: number;
      downloadUrl: string | null;
    }> = [];

    for (const [operatorId, persona] of Object.entries(TOP_8_HERO_VOICES)) {
      for (const lineKey of Object.keys(persona.lines)) {
        const hit = findCachedOrBundledVoice(operatorId, lineKey);
        slots.push({
          operatorId,
          lineKey,
          available: Boolean(hit),
          source: hit ? hit.source : 'none',
          ext: hit ? hit.ext : null,
          sizeBytes: hit ? hit.buffer.length : 0,
          downloadUrl: hit
            ? `/api/voices/download/${encodeURIComponent(operatorId)}/${encodeURIComponent(lineKey)}`
            : null,
        });
      }
    }

    res.setHeader('Cache-Control', 'no-store');
    res.json({
      canWriteShared: !isProdMode,
      ttsConfigured: Boolean(audioAi && process.env.GEMINI_API_KEY),
      slots,
    });
  });

  app.get('/api/voices/download/:operatorId/:lineKey', (req, res) => {
    const { operatorId, lineKey } = req.params;
    if (!getHeroVoiceSpec(operatorId, lineKey)) {
      res.status(404).json({ error: 'Unknown hero voice line key' });
      return;
    }
    const hit = findCachedOrBundledVoice(operatorId, lineKey);
    if (!hit) {
      res.status(404).json({ error: 'Voice clip not yet generated or bundled' });
      return;
    }
    const downloadName = `${operatorId}_${lineKey}${hit.ext}`;
    res.setHeader('Content-Type', hit.mimeType);
    res.setHeader('Content-Disposition', `attachment; filename="${downloadName}"`);
    res.setHeader('Cache-Control', 'no-store');
    res.status(200).send(hit.buffer);
  });

  app.get('/api/voices/pack.zip', (_req, res) => {
    const entries: Array<{ name: string; data: Buffer }> = [];
    for (const [operatorId, persona] of Object.entries(TOP_8_HERO_VOICES)) {
      for (const lineKey of Object.keys(persona.lines)) {
        const hit = findCachedOrBundledVoice(operatorId, lineKey);
        if (hit) {
          entries.push({
            name: `${operatorId}/${lineKey}${hit.ext}`,
            data: hit.buffer,
          });
        }
      }
    }
    if (entries.length === 0) {
      res.status(404).json({ error: 'No generated or bundled voice clips available yet.' });
      return;
    }
    const zipBuffer = buildStoreZip(entries);
    res.setHeader('Content-Type', 'application/zip');
    res.setHeader('Content-Disposition', 'attachment; filename="vanguard_hero_voices.zip"');
    res.setHeader('Cache-Control', 'no-store');
    res.status(200).send(zipBuffer);
  });

  app.post(
    '/api/voices/shared/:operatorId/:lineKey',
    express.raw({ type: ['audio/*', 'application/octet-stream'], limit: '6mb' }),
    (req, res) => {
      if (isProdMode) {
        res.status(403).json({ error: 'Shared audio placement is only enabled in creator studio mode.' });
        return;
      }
      const { operatorId, lineKey } = req.params;
      if (!getHeroVoiceSpec(operatorId, lineKey)) {
        res.status(404).json({ error: 'Unknown hero voice line key' });
        return;
      }
      if (!Buffer.isBuffer(req.body) || req.body.length < 64) {
        res.status(400).json({ error: 'Missing or invalid audio payload.' });
        return;
      }
      const detected = detectAudioFormat(req.body);
      if (!detected) {
        res.status(400).json({ error: 'Unsupported audio format. Please upload WAV, MP3, OGG, or M4A.' });
        return;
      }

      const opDir = resolveContainedPath(devSharedVoicesDir, operatorId);
      if (!opDir) {
        res.status(400).json({ error: 'Invalid operator path' });
        return;
      }
      fs.mkdirSync(opDir, { recursive: true });

      // Clean any prior format extension for this slot before saving the new one
      for (const ext of Object.keys(VOICE_EXT_MIME)) {
        const stale = resolveContainedPath(devSharedVoicesDir, operatorId, `${lineKey}${ext}`);
        if (stale && fs.existsSync(stale)) {
          try {
            fs.unlinkSync(stale);
          } catch {
            // Ignore cleanup failure
          }
        }
      }

      const targetPath = resolveContainedPath(devSharedVoicesDir, operatorId, `${lineKey}${detected.ext}`);
      if (!targetPath) {
        res.status(400).json({ error: 'Invalid target file path' });
        return;
      }
      fs.writeFileSync(targetPath, req.body);

      const safeKey = `${operatorId.replace(/[^a-z0-9_]/gi, '_')}_${lineKey.replace(/[^a-z0-9_]/gi, '_')}`;
      voiceMemoryCache.delete(safeKey);

      res.status(200).json({
        ok: true,
        ext: detected.ext,
        sizeBytes: req.body.length,
        downloadUrl: `/api/voices/download/${encodeURIComponent(operatorId)}/${encodeURIComponent(lineKey)}`,
      });
    }
  );

  app.delete('/api/voices/shared/:operatorId/:lineKey', (req, res) => {
    if (isProdMode) {
      res.status(403).json({ error: 'Shared audio changes are disabled in live production.' });
      return;
    }
    const { operatorId, lineKey } = req.params;
    if (!getHeroVoiceSpec(operatorId, lineKey)) {
      res.status(404).json({ error: 'Unknown hero voice line key' });
      return;
    }
    let removed = false;
    for (const ext of Object.keys(VOICE_EXT_MIME)) {
      const target = resolveContainedPath(devSharedVoicesDir, operatorId, `${lineKey}${ext}`);
      if (target && fs.existsSync(target)) {
        try {
          fs.unlinkSync(target);
          removed = true;
        } catch {
          // Ignore delete failure
        }
      }
    }
    const safeKey = `${operatorId.replace(/[^a-z0-9_]/gi, '_')}_${lineKey.replace(/[^a-z0-9_]/gi, '_')}`;
    voiceMemoryCache.delete(safeKey);
    res.json({ ok: true, removed });
  });

  app.get('/api/voice/:operatorId/:lineKey', async (req, res) => {
    const { operatorId, lineKey } = req.params;
    const spec = getHeroVoiceSpec(operatorId, lineKey);
    if (!spec) {
      res.status(404).json({ error: 'Unknown hero voice line key' });
      return;
    }

    const safeKey = `${operatorId.replace(/[^a-z0-9_]/gi, '_')}_${lineKey.replace(/[^a-z0-9_]/gi, '_')}`;
    const sendAudio = (buf: Buffer, mimeType = 'audio/wav', cacheable = true) => {
      res.setHeader('Content-Type', mimeType);
      res.setHeader(
        'Cache-Control',
        cacheable ? 'public, max-age=3600' : 'no-store'
      );
      res.status(200).send(buf);
    };

    const existingHit = findCachedOrBundledVoice(operatorId, lineKey);
    if (existingHit) {
      sendAudio(existingHit.buffer, existingHit.mimeType, existingHit.source === 'cache');
      return;
    }

    if (req.query.cacheOnly === '1') {
      res.status(204).end();
      return;
    }

    if (!audioAi || !process.env.GEMINI_API_KEY) {
      res.status(503).json({ error: 'Voice synthesis unavailable: GEMINI_API_KEY not configured' });
      return;
    }

    const nowMs = Date.now();
    if (nowMs < ttsBlockedUntilMs) {
      const retryAfterSeconds = Math.max(1, Math.ceil((ttsBlockedUntilMs - nowMs) / 1000));
      res.setHeader('Retry-After', String(retryAfterSeconds));
      res.status(429).json({
        error: 'Gemini TTS rate limit cooldown active. Using offline tactical voices.',
        retryAfterSeconds,
      });
      return;
    }

    const diskPath = resolveContainedPath(voiceCacheDir, `${safeKey}.wav`);
    let pending = voiceInflight.get(safeKey);
    if (!pending) {
      pending = (async () => {
        const interaction = await audioAi.interactions.create({
          model: 'gemini-3.8-flash-tts',
          input: [
            {
              type: 'text',
              text: spec.text,
              annotations: [
                {
                  type: 'speech_metadata',
                  style: spec.style,
                },
              ],
            },
          ],
          response_format: { type: 'audio' },
          generation_config: {
            speech_config: [
              {
                language: 'en-US',
                voice: spec.voice,
              },
            ],
          },
          store: false,
        });

        const base64Audio = interaction.output_audio?.data;
        if (!base64Audio) {
          throw new Error('Gemini TTS returned no audio payload');
        }
        const wavBuffer = Buffer.from(base64Audio, 'base64');
        voiceMemoryCache.set(safeKey, wavBuffer);
        try {
          if (diskPath) fs.writeFileSync(diskPath, wavBuffer);
          if (!isProdMode) {
            const opSharedDir = resolveContainedPath(devSharedVoicesDir, operatorId);
            const opSharedFile = resolveContainedPath(devSharedVoicesDir, operatorId, `${lineKey}.wav`);
            if (opSharedDir && opSharedFile) {
              fs.mkdirSync(opSharedDir, { recursive: true });
              fs.writeFileSync(opSharedFile, wavBuffer);
            }
          }
        } catch {
          // Non-fatal if disk cache write fails
        }
        return wavBuffer;
      })();

      voiceInflight.set(safeKey, pending);
      pending.finally(() => {
        voiceInflight.delete(safeKey);
      }).catch(() => {});
    }

    try {
      const wavBuf = await pending;
      sendAudio(wavBuf, 'audio/wav', true);
    } catch (err) {
      const rawMsg = err instanceof Error ? err.message : 'TTS synthesis failed';
      const lower = rawMsg.toLowerCase();
      const rawStatus =
        typeof (err as { status?: number })?.status === 'number'
          ? (err as { status: number }).status
          : lower.includes('429') || lower.includes('rate limit') || lower.includes('too_many_requests')
          ? 429
          : 502;
      const status = rawStatus >= 400 && rawStatus < 600 ? rawStatus : 502;

      if (status === 429) {
        const cooldownMs = 15 * 60_000;
        ttsBlockedUntilMs = Date.now() + cooldownMs;
        if (Date.now() - lastTtsCooldownLogMs > 60_000) {
          lastTtsCooldownLogMs = Date.now();
          console.warn(
            `[Voice TTS] Rate limit hit on gemini-3.8-flash-lite-tts (429). Cooling down uncached synthesis for ${Math.round(cooldownMs / 60_000)}m; cached WAV clips continue serving.`
          );
        }
        res.setHeader('Retry-After', String(Math.round(cooldownMs / 1000)));
        res.status(429).json({
          error: 'Rate limit exceeded for Gemini TTS. Using offline tactical voices.',
          retryAfterSeconds: Math.round(cooldownMs / 1000),
        });
        return;
      }

      console.warn(`[Voice TTS] ${safeKey} failed (${status}): ${rawMsg.split('\n')[0]}`);
      res.status(status).json({ error: rawMsg.split('\n')[0] });
    }
  });

  // Self-unregistering cleanup worker routes for browsers holding legacy /sw.js or /dev-sw.js
  app.get(['/sw.js', '/dev-sw.js'], (_req, res) => {
    res.setHeader('Content-Type', 'application/javascript; charset=utf-8');
    res.setHeader('Cache-Control', 'no-cache, no-store, must-revalidate');
    const prodSw = path.resolve(__dirname, 'dist', 'sw.js');
    const pubSw = path.resolve(__dirname, 'public', 'sw.js');
    const target =
      process.env.NODE_ENV === 'production' && fs.existsSync(prodSw)
        ? prodSw
        : pubSw;
    res.sendFile(target);
  });

  // REST API: Top-to-Bottom Ranked Leaderboard (per-player uid)
  app.get('/api/ranked', (req, res) => {
    const uid = typeof req.query.uid === 'string' ? req.query.uid : undefined;
    const name = typeof req.query.name === 'string' ? req.query.name : undefined;
    const levelRaw = typeof req.query.level === 'string' ? Number(req.query.level) : undefined;
    const level = typeof levelRaw === 'number' && Number.isFinite(levelRaw) ? levelRaw : undefined;
    res.json({ leaderboard: getSortedLeaderboard(uid, name, level) });
  });

  app.post('/api/ranked/result', (req, res) => {
    const { won, kills, deaths, operatorId, level, playerName, playerUid } = req.body as {
      won?: boolean;
      kills?: number;
      deaths?: number;
      operatorId?: string;
      level?: number;
      playerName?: string;
      playerUid?: string;
    };

    const rec = getOrCreatePlayerRank(playerUid, playerName, level);
    const rpDelta = won ? 35 : -15;
    rec.rp = Math.max(0, rec.rp + rpDelta);
    if (won) rec.wins += 1;
    else rec.losses += 1;
    rec.totalKills += Math.max(0, Math.floor(Number(kills) || 0));
    rec.totalDeaths += Math.max(0, Math.floor(Number(deaths) || 0));
    if (operatorId) rec.operatorId = operatorId;

    const sorted = getSortedLeaderboard(rec.uid, rec.name, rec.level);
    res.json({ leaderboard: sorted });
  });

  const server = http.createServer(app);
  const wss = new WebSocketServer({ noServer: true });

  server.on('upgrade', (request, socket, head) => {
    const reqPath = (request.url || '').split('?')[0];
    if (reqPath === '/ws') {
      wss.handleUpgrade(request, socket, head, (ws) => {
        wss.emit('connection', ws, request);
      });
    }
  });

  wss.on('connection', ws => {
    const clientId = `user_${Math.random().toString(36).slice(2, 8)}`;
    clientInfo.set(ws, { clientId, roomCode: null });

    ws.send(JSON.stringify({ type: 'welcome', clientId, leaderboard: getSortedLeaderboard() }));

    ws.on('message', raw => {
      let msg: Record<string, unknown>;
      try {
        msg = JSON.parse(String(raw));
      } catch {
        return;
      }

      const info = clientInfo.get(ws);
      if (!info) return;

      if (msg.type === 'ranked:get' || msg.type === 'ranked:identity') {
        const uid = typeof msg.playerUid === 'string' ? msg.playerUid : undefined;
        const name = typeof msg.playerName === 'string' ? msg.playerName : undefined;
        const level = typeof msg.level === 'number' && Number.isFinite(msg.level) ? msg.level : undefined;
        ws.send(JSON.stringify({ type: 'leaderboard:update', leaderboard: getSortedLeaderboard(uid, name, level) }));
        return;
      }

      if (msg.type === 'room:join') {
        const roomCode = String(msg.roomCode || 'MP-7821');
        const requestedMode = (msg.mode === 'duel_1v1' ? 'duel_1v1' : 'ffa') as GameMode;
        const mapId = String(msg.mapId || 'city_z');
        const isRanked = Boolean(msg.isRanked);

        if (info.roomCode && info.roomCode !== roomCode) {
          const prevSubs = roomClients.get(info.roomCode);
          prevSubs?.delete(ws);
          const prevRoom = rooms.get(info.roomCode);
          if (prevRoom) {
            prevRoom.players = prevRoom.players.filter(p => p.id !== info.clientId);
            enforceRoomRules(prevRoom);
            broadcastRoom(info.roomCode, { type: 'room:state', room: prevRoom });
          }
        }

        const room = getOrCreateRoom(roomCode, requestedMode, mapId, isRanked);

        if (!roomClients.has(roomCode)) {
          roomClients.set(roomCode, new Set());
        }
        roomClients.get(roomCode)!.add(ws);
        info.roomCode = roomCode;

        const alreadyIn = room.players.some(p => p.id === info.clientId);
        if (!alreadyIn) {
          if (room.players.length >= room.maxPlayers) {
            ws.send(
              JSON.stringify({
                type: 'room:error',
                message:
                  room.mode === 'duel_1v1'
                    ? '1v1 Match room is full — only 2 players can join.'
                    : `Free-For-All room is full (${room.maxPlayers} players max).`,
              })
            );
            ws.send(JSON.stringify({ type: 'room:state', room }));
            return;
          }

          const playerRank = getOrCreatePlayerRank(
            typeof msg.playerUid === 'string' ? msg.playerUid : info.clientId,
            typeof msg.playerName === 'string' ? msg.playerName : undefined,
            typeof msg.level === 'number' ? msg.level : undefined
          );
          const resolvedLevel = playerRank.level;
          room.players.push({
            id: info.clientId,
            name: String(msg.playerName || 'YOU'),
            operatorId: String(msg.operatorId || 'saitama'),
            operatorName: String(msg.operatorName || 'Saitama'),
            level: resolvedLevel,
            rp: playerRank?.rp ?? 0,
            isBot: false,
            isReady: true,
            isHost: room.players.filter(p => !p.isBot).length === 0,
          });
        } else {
          const resolvedLevel =
            typeof msg.level === 'number' && Number.isFinite(msg.level)
              ? Math.max(0, Math.floor(msg.level))
              : undefined;
          room.players = room.players.map(p =>
            p.id === info.clientId
              ? {
                  ...p,
                  operatorId: String(msg.operatorId || p.operatorId),
                  operatorName: String(msg.operatorName || p.operatorName),
                  level: resolvedLevel !== undefined ? resolvedLevel : p.level,
                }
              : p
          );
        }

        enforceRoomRules(room);
        broadcastRoom(roomCode, { type: 'room:state', room });
        return;
      }

      if (!info.roomCode) return;
      const room = rooms.get(info.roomCode);
      if (!room) return;

      if (msg.type === 'room:set_mode') {
        const nextMode = (msg.mode === 'duel_1v1' ? 'duel_1v1' : 'ffa') as GameMode;
        room.mode = nextMode;
        room.countdownSeconds = null;
        room.status = 'waiting';
        if (nextMode === 'duel_1v1' && room.players.length > 2) {
          // Keep host human + 1 challenger max
          const humans = room.players.filter(p => !p.isBot);
          const others = room.players.filter(p => p.isBot);
          room.players = [...humans, ...others].slice(0, 2);
        }
        room.chatMessages.push({
          id: `mode_${Date.now()}`,
          sender: 'SYSTEM',
          text:
            nextMode === 'ffa'
              ? 'Switched to FREE-FOR-ALL (Min 3 players · 2:00 join countdown on 3rd player).'
              : 'Switched to 1v1 MATCH (Strictly 2 players maximum).',
          time: new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' }),
        });
        enforceRoomRules(room);
        broadcastRoom(room.roomCode, { type: 'room:state', room });
        return;
      }

      if (msg.type === 'room:set_map') {
        room.mapId = String(msg.mapId || room.mapId);
        broadcastRoom(room.roomCode, { type: 'room:state', room });
        return;
      }

      if (msg.type === 'room:add_bot') {
        if (room.players.length >= room.maxPlayers) {
          ws.send(
            JSON.stringify({
              type: 'room:error',
              message:
                room.mode === 'duel_1v1'
                  ? '1v1 Match allows strictly 2 players only!'
                  : `Lobby reached maximum capacity (${room.maxPlayers} players).`,
            })
          );
          return;
        }
        const usedNames = new Set(room.players.map(p => p.name));
        const candidate =
          BOT_POOL.find(b => !usedNames.has(b.name)) ||
          {
            name: `Challenger_${room.players.length + 1}`,
            operatorId: 'vanguard_recon',
            operatorName: 'Vanguard',
            level: 80,
            rp: 2050,
          };

        room.players.push({
          id: `bot_${Date.now()}_${Math.random().toString(36).slice(2, 5)}`,
          name: candidate.name,
          operatorId: candidate.operatorId,
          operatorName: candidate.operatorName,
          level: candidate.level,
          rp: candidate.rp,
          isBot: true,
          isReady: true,
          isHost: false,
        });
        room.chatMessages.push({
          id: `join_${Date.now()}`,
          sender: 'SYSTEM',
          text: `${candidate.name} (${candidate.operatorName}) joined the lobby.`,
          time: new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' }),
        });
        enforceRoomRules(room);
        broadcastRoom(room.roomCode, { type: 'room:state', room });
        return;
      }

      if (msg.type === 'room:remove_bot') {
        const lastBotIdx = [...room.players].reverse().findIndex(p => p.isBot);
        if (lastBotIdx !== -1) {
          const actualIdx = room.players.length - 1 - lastBotIdx;
          const [removed] = room.players.splice(actualIdx, 1);
          room.chatMessages.push({
            id: `leave_${Date.now()}`,
            sender: 'SYSTEM',
            text: `${removed.name} left the lobby.`,
            time: new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' }),
          });
          enforceRoomRules(room);
          broadcastRoom(room.roomCode, { type: 'room:state', room });
        }
        return;
      }

      if (msg.type === 'room:chat') {
        const text = String(msg.text || '').trim().slice(0, 180);
        if (!text) return;
        const sender = String(msg.sender || 'Operator');
        room.chatMessages.push({
          id: `msg_${Date.now()}_${Math.random().toString(36).slice(2, 5)}`,
          sender,
          text,
          time: new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' }),
        });
        if (room.chatMessages.length > 40) {
          room.chatMessages = room.chatMessages.slice(-40);
        }
        broadcastRoom(room.roomCode, { type: 'room:state', room });
        return;
      }

      if (msg.type === 'room:start') {
        if (room.players.length < room.minPlayers) {
          ws.send(
            JSON.stringify({
              type: 'room:error',
              message:
                room.mode === 'ffa'
                  ? 'Free-For-All requires at least 3 players before starting!'
                  : '1v1 Match requires 2 players!',
            })
          );
          return;
        }
        room.status = 'launching';
        broadcastRoom(room.roomCode, { type: 'room:state', room });
        broadcastRoom(room.roomCode, { type: 'room:launch', room });
        return;
      }

      if (msg.type === 'clash:ult_activate') {
        const roomCode = room.roomCode;
        if (roomActiveClash.has(roomCode)) return;
        const playerName = String(msg.playerName || 'PLAYER').slice(0, 24);
        const accentColor = String(msg.accentColor || '#facc15').slice(0, 16);
        const pending = roomPendingUlt.get(roomCode);
        const now = Date.now();

        if (pending && pending.clientId !== info.clientId && pending.expiresAt > now) {
          clearTimeout(pending.timeout);
          roomPendingUlt.delete(roomCode);
          const clashId = `clash_${now}_${Math.random().toString(36).slice(2, 6)}`;
          const durationMs = 6500;
          const resolveTimer = setTimeout(() => {
            const active = roomActiveClash.get(roomCode);
            if (!active || active.clashId !== clashId) return;
            roomActiveClash.delete(roomCode);
            const p1Wins = active.goldRatio >= 0.5;
            broadcastRoom(roomCode, {
              type: 'clash:resolve',
              clashId,
              winnerId: p1Wins ? active.p1Id : active.p2Id,
              loserId: p1Wins ? active.p2Id : active.p1Id,
              p1Ratio: active.goldRatio,
              p1Taps: active.p1Taps,
              p2Taps: active.p2Taps,
            });
          }, durationMs);

          const clashState: ActiveRoomClash = {
            clashId,
            p1Id: pending.clientId,
            p1Name: pending.playerName,
            p1Color: pending.accentColor,
            p2Id: info.clientId,
            p2Name: playerName,
            p2Color: accentColor,
            goldRatio: 0.5,
            p1Taps: 0,
            p2Taps: 0,
            lastP1TapAt: 0,
            lastP2TapAt: 0,
            endsAt: now + durationMs,
            resolveTimer,
          };
          roomActiveClash.set(roomCode, clashState);
          broadcastRoom(roomCode, {
            type: 'clash:start',
            clashId,
            p1Id: clashState.p1Id,
            p1Name: clashState.p1Name,
            p1Color: clashState.p1Color,
            p2Id: clashState.p2Id,
            p2Name: clashState.p2Name,
            p2Color: clashState.p2Color,
            durationMs,
            p1Ratio: 0.5,
          });
        } else {
          if (pending) clearTimeout(pending.timeout);
          const timeout = setTimeout(() => {
            const cur = roomPendingUlt.get(roomCode);
            if (cur && cur.clientId === info.clientId) {
              roomPendingUlt.delete(roomCode);
            }
          }, 1800);
          roomPendingUlt.set(roomCode, {
            clientId: info.clientId,
            playerName,
            accentColor,
            expiresAt: now + 1800,
            timeout,
          });
        }
        return;
      }

      if (msg.type === 'clash:tap') {
        const roomCode = room.roomCode;
        const active = roomActiveClash.get(roomCode);
        if (!active || active.clashId !== String(msg.clashId || '')) return;
        const now = Date.now();
        if (info.clientId === active.p1Id) {
          if (now - active.lastP1TapAt < 28) return;
          active.lastP1TapAt = now;
          active.p1Taps += 1;
          active.goldRatio = Math.min(0.94, active.goldRatio + 0.036);
        } else if (info.clientId === active.p2Id) {
          if (now - active.lastP2TapAt < 28) return;
          active.lastP2TapAt = now;
          active.p2Taps += 1;
          active.goldRatio = Math.max(0.06, active.goldRatio - 0.036);
        } else {
          return;
        }
        broadcastRoom(roomCode, {
          type: 'clash:progress',
          clashId: active.clashId,
          p1Id: active.p1Id,
          p2Id: active.p2Id,
          p1Ratio: active.goldRatio,
          p1Taps: active.p1Taps,
          p2Taps: active.p2Taps,
          timeRemainingMs: Math.max(0, active.endsAt - now),
        });
      }
    });

    ws.on('close', () => {
      const info = clientInfo.get(ws);
      clientInfo.delete(ws);
      if (info?.roomCode) {
        const subs = roomClients.get(info.roomCode);
        subs?.delete(ws);
        const pending = roomPendingUlt.get(info.roomCode);
        if (pending && pending.clientId === info.clientId) {
          clearTimeout(pending.timeout);
          roomPendingUlt.delete(info.roomCode);
        }
        const active = roomActiveClash.get(info.roomCode);
        if (active && (active.p1Id === info.clientId || active.p2Id === info.clientId)) {
          clearTimeout(active.resolveTimer);
          roomActiveClash.delete(info.roomCode);
        }
        const room = rooms.get(info.roomCode);
        if (room) {
          room.players = room.players.filter(p => p.id !== info.clientId);
          enforceRoomRules(room);
          broadcastRoom(info.roomCode, { type: 'room:state', room });
        }
      }
    });
  });

  if (process.env.NODE_ENV === 'production') {
    const distPath = path.resolve(__dirname, 'dist');
    app.use(
      express.static(distPath, {
        setHeaders(res, filePath) {
          if (filePath.endsWith('.webmanifest')) {
            res.setHeader('Content-Type', 'application/manifest+json');
          }
          if (
            filePath.endsWith('index.html') ||
            filePath.endsWith('sw.js') ||
            filePath.endsWith('pwa-sw.js') ||
            filePath.endsWith('registerSW.js') ||
            filePath.endsWith('.webmanifest')
          ) {
            res.setHeader('Cache-Control', 'no-cache, no-store, must-revalidate');
          }
        },
      })
    );
    app.get('*', (_req, res) => {
      res.setHeader('Cache-Control', 'no-cache, no-store, must-revalidate');
      res.sendFile(path.join(distPath, 'index.html'));
    });
  } else {
    const { createServer: createViteServer } = await import('vite');
    const vite = await createViteServer({
      server: {
        middlewareMode: true,
        hmr: false,
        ws: {
          server,
          path: '/vite-ws',
        },
      },
      appType: 'spa',
    });
    app.use(vite.middlewares);
  }

  const PORT = 3000;
  server.listen(PORT, '0.0.0.0', () => {
    console.log(`Arena Server & WebSocket Hub listening on http://0.0.0.0:${PORT}`);
  });
}

startServer().catch(err => {
  console.error('Failed to start server:', err);
  process.exit(1);
});
