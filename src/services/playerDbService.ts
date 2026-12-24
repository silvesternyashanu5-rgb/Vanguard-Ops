import {
  collection,
  doc,
  getDoc,
  getDocs,
  limit,
  query,
  setDoc,
  updateDoc,
  where,
  onSnapshot,
  serverTimestamp,
  Unsubscribe,
} from 'firebase/firestore';
import { updateProfile } from 'firebase/auth';
import { auth, db, handleFirestoreError, isFirestoreOfflineError, OperationType } from './firebase';
import { PlayerDbProfile, PlayerEventRecord, PlayerEventType } from '../types/game';
import {
  ARENA_MAPS,
  STARTER_UNLOCKED_OPERATOR_IDS,
  STARTER_UNLOCKED_SKIN_IDS,
} from '../data/gameData';

const LEGACY_GUEST_STORAGE_KEY = 'vanguard_ops_player_db_v2';
const GUEST_ROOM_STORAGE_KEY = 'vanguard_ops_guest_room_v1';
const GUEST_EVENTS_STORAGE_KEY = 'vanguard_ops_guest_events_v1';
const CLOUD_CACHE_STORAGE_KEY = 'vanguard_ops_cloud_cache_v1';
const GUEST_ENTRY_SEQ_KEY = 'vanguard_ops_guest_entry_seq_v1';
const MAX_LOCAL_EVENTS = 100;
const ID_PATTERN = /^[a-zA-Z0-9_-]+$/;
const VALID_EVENT_TYPES: PlayerEventType[] = [
  'match',
  'mission',
  'purchase',
  'ad_reward',
  'training',
  'room_rename',
  'room_created',
];

let fallbackGuestEntrySeq = 0;

export function getTodayUtcDate(): string {
  return new Date().toISOString().slice(0, 10);
}

/**
 * Private background guest entry-number allocator.
 * Issues a sequential entry number silently in the background without storing
 * any guest player profile, history, or public guest list.
 */
export function issuePrivateGuestEntryNumber(): number {
  try {
    const prev = Number(localStorage.getItem(GUEST_ENTRY_SEQ_KEY) || '0');
    const next = (Number.isFinite(prev) && prev >= 0 ? Math.floor(prev) : fallbackGuestEntrySeq) + 1;
    fallbackGuestEntrySeq = next;
    localStorage.setItem(GUEST_ENTRY_SEQ_KEY, String(next));
    return next;
  } catch {
    fallbackGuestEntrySeq += 1;
    return fallbackGuestEntrySeq;
  }
}

export function clearGuestVisitData(): void {
  try {
    // Only remove deprecated legacy key; saved Guest Room data stays persisted!
    localStorage.removeItem(LEGACY_GUEST_STORAGE_KEY);
    sessionStorage.removeItem(LEGACY_GUEST_STORAGE_KEY);
  } catch {
    // Ignore storage access errors
  }
}

export function sanitizeId(raw: string, fallback: string, maxLen = 64): string {
  const cleaned = String(raw || '').trim().slice(0, maxLen);
  return ID_PATTERN.test(cleaned) ? cleaned : fallback;
}

export function sanitizeDisplayName(raw: string): string {
  const cleaned = String(raw || '').trim().slice(0, 64);
  return cleaned.length > 0 ? cleaned : 'Player';
}

function sanitizeEventRecord(raw: unknown): PlayerEventRecord | null {
  if (!raw || typeof raw !== 'object' || Array.isArray(raw)) return null;
  const r = raw as Record<string, unknown>;
  const type = VALID_EVENT_TYPES.includes(r.type as PlayerEventType)
    ? (r.type as PlayerEventType)
    : 'match';
  const title = String(r.title || '').trim().slice(0, 80);
  const detail = String(r.detail || '').trim().slice(0, 240);
  const timestamp = Math.max(0, Math.floor(Number(r.timestamp) || Date.now()));
  const id = sanitizeId(String(r.id || `evt_${timestamp}`), `evt_${timestamp}`, 64);
  if (!title || !detail) return null;
  const rec: PlayerEventRecord = { id, type, title, detail, timestamp };
  if (typeof r.creditsDelta === 'number' && Number.isFinite(r.creditsDelta)) {
    rec.creditsDelta = Math.max(-1000000, Math.min(100000, Math.floor(r.creditsDelta)));
  }
  if (typeof r.cpDelta === 'number' && Number.isFinite(r.cpDelta)) {
    rec.cpDelta = Math.max(-1000000, Math.min(100000, Math.floor(r.cpDelta)));
  }
  if (typeof r.xpDelta === 'number' && Number.isFinite(r.xpDelta)) {
    rec.xpDelta = Math.max(0, Math.min(50000, Math.floor(r.xpDelta)));
  }
  return rec;
}

export function loadSavedGuestRoomProfile(): PlayerDbProfile | null {
  try {
    const raw = localStorage.getItem(GUEST_ROOM_STORAGE_KEY);
    if (!raw) return null;
    const parsed = JSON.parse(raw) as PlayerDbProfile;
    if (!parsed || typeof parsed !== 'object') return null;
    const safeUid = sanitizeId(parsed.uid, '', 128);
    if (!safeUid || !safeUid.startsWith('guest_')) return null;
    return normalizeProfileForToday({ ...parsed, uid: safeUid });
  } catch {
    return null;
  }
}

export function saveGuestRoomProfile(profile: PlayerDbProfile): void {
  if (!profile.uid || !profile.uid.startsWith('guest_') || profile.uid === 'guest_pending') return;
  try {
    localStorage.setItem(GUEST_ROOM_STORAGE_KEY, JSON.stringify(normalizeProfileForToday(profile)));
  } catch {
    // Ignore storage quota errors
  }
}

export function loadGuestRoomEvents(): PlayerEventRecord[] {
  try {
    const raw = localStorage.getItem(GUEST_EVENTS_STORAGE_KEY);
    if (!raw) return [];
    const parsed = JSON.parse(raw);
    if (!Array.isArray(parsed)) return [];
    return parsed
      .map(sanitizeEventRecord)
      .filter((e): e is PlayerEventRecord => Boolean(e))
      .sort((a, b) => b.timestamp - a.timestamp)
      .slice(0, MAX_LOCAL_EVENTS);
  } catch {
    return [];
  }
}

export function saveGuestRoomEvent(event: PlayerEventRecord): PlayerEventRecord[] {
  const clean = sanitizeEventRecord(event);
  if (!clean) return loadGuestRoomEvents();
  const prev = loadGuestRoomEvents().filter(e => e.id !== clean.id);
  const next = [clean, ...prev].slice(0, MAX_LOCAL_EVENTS);
  try {
    localStorage.setItem(GUEST_EVENTS_STORAGE_KEY, JSON.stringify(next));
  } catch {
    // Ignore storage quota errors
  }
  return next;
}

export function clearGuestRoomEvents(): void {
  try {
    localStorage.removeItem(GUEST_EVENTS_STORAGE_KEY);
  } catch {
    // Ignore storage access errors
  }
}

export function createEventRecord(
  type: PlayerEventType,
  title: string,
  detail: string,
  deltas?: { creditsDelta?: number; cpDelta?: number; xpDelta?: number }
): PlayerEventRecord {
  const ts = Date.now();
  const rand = Math.random().toString(36).slice(2, 7);
  const rec: PlayerEventRecord = {
    id: `evt_${ts}_${rand}`,
    type,
    title: String(title || '').trim().slice(0, 80) || 'Game Event',
    detail: String(detail || '').trim().slice(0, 240) || 'Event recorded.',
    timestamp: ts,
  };
  if (typeof deltas?.creditsDelta === 'number' && deltas.creditsDelta !== 0) {
    rec.creditsDelta = Math.max(-1000000, Math.min(100000, Math.floor(deltas.creditsDelta)));
  }
  if (typeof deltas?.cpDelta === 'number' && deltas.cpDelta !== 0) {
    rec.cpDelta = Math.max(-1000000, Math.min(100000, Math.floor(deltas.cpDelta)));
  }
  if (typeof deltas?.xpDelta === 'number' && deltas.xpDelta > 0) {
    rec.xpDelta = Math.max(0, Math.min(50000, Math.floor(deltas.xpDelta)));
  }
  return rec;
}

function sanitizeAdSkinTrials(raw: unknown): Record<string, number> {
  if (!raw || typeof raw !== 'object' || Array.isArray(raw)) return {};
  const result: Record<string, number> = {};
  for (const [k, v] of Object.entries(raw as Record<string, unknown>)) {
    if (Object.keys(result).length >= 30) break;
    const cleanKey = sanitizeId(k, '', 64);
    if (!cleanKey) continue;
    const n = Math.floor(Number(v) || 0);
    if (n >= 1) {
      result[cleanKey] = Math.min(2, n);
    }
  }
  return result;
}

function sanitizeHeroAdProgress(raw: unknown): Record<string, number> {
  if (!raw || typeof raw !== 'object' || Array.isArray(raw)) return {};
  const result: Record<string, number> = {};
  for (const [k, v] of Object.entries(raw as Record<string, unknown>)) {
    if (Object.keys(result).length >= 10) break;
    const cleanKey = sanitizeId(k, '', 64);
    if (!cleanKey) continue;
    const n = Math.floor(Number(v) || 0);
    if (n >= 1) {
      result[cleanKey] = Math.min(20, n);
    }
  }
  return result;
}

export function createInitialPlayerProfile(
  uid = 'guest_visit',
  displayName = 'Vanguard_Player'
): PlayerDbProfile {
  return {
    uid: sanitizeId(uid, 'guest_visit', 128),
    displayName: sanitizeDisplayName(displayName),
    credits: 0,
    cashPoints: 0,
    xp: 0,
    unlockedOperatorIds: [...STARTER_UNLOCKED_OPERATOR_IDS],
    unlockedSkinIds: [...STARTER_UNLOCKED_SKIN_IDS],
    adSkinTrials: {},
    heroAdProgress: {},
    selectedOperatorId: STARTER_UNLOCKED_OPERATOR_IDS[0],
    selectedMapId: ARENA_MAPS[0]?.id || 'city_z_wasteland',
    dailyDate: getTodayUtcDate(),
    dailyKills: 0,
    dailyMatches: 0,
    dailyWins: 0,
    dailyAbilities: 0,
    dailyDamage: 0,
    dailyAdsWatched: 0,
    totalAdsWatched: 0,
    claimedMissionIds: [],
    totalKills: 0,
    totalDeaths: 0,
    totalWins: 0,
    totalMatches: 0,
    hasCompletedTraining: false,
  };
}

export function createEphemeralGuestVisitProfile(preferredName?: string): PlayerDbProfile {
  return getOrCreateGuestRoomProfile(preferredName).profile;
}

export function getOrCreateGuestRoomProfile(preferredName?: string): {
  profile: PlayerDbProfile;
  isNew: boolean;
} {
  clearGuestVisitData();
  const existing = loadSavedGuestRoomProfile();
  const trimmedName = preferredName?.trim().slice(0, 64) || '';
  if (existing) {
    const next = trimmedName && trimmedName !== existing.displayName
      ? normalizeProfileForToday({ ...existing, displayName: sanitizeDisplayName(trimmedName) })
      : existing;
    saveGuestRoomProfile(next);
    return { profile: next, isNew: false };
  }

  const entryNumber = issuePrivateGuestEntryNumber();
  const roomName = trimmedName ? sanitizeDisplayName(trimmedName) : `Guest Room #${entryNumber}`;
  const created = createInitialPlayerProfile(`guest_room_${entryNumber}`, roomName);
  saveGuestRoomProfile(created);
  return { profile: created, isNew: true };
}

export function resetSavedGuestRoomProfile(preferredName?: string): PlayerDbProfile {
  clearGuestRoomEvents();
  const entryNumber = issuePrivateGuestEntryNumber();
  const trimmedName = preferredName?.trim().slice(0, 64) || '';
  const roomName = trimmedName ? sanitizeDisplayName(trimmedName) : `Guest Room #${entryNumber}`;
  const fresh = createInitialPlayerProfile(`guest_room_${entryNumber}`, roomName);
  saveGuestRoomProfile(fresh);
  return fresh;
}

export function normalizeProfileForToday(profile: PlayerDbProfile): PlayerDbProfile {
  const today = getTodayUtcDate();
  const safeOps = Array.from(
    new Set([
      ...STARTER_UNLOCKED_OPERATOR_IDS,
      ...(Array.isArray(profile.unlockedOperatorIds) ? profile.unlockedOperatorIds : []),
    ])
  )
    .map(id => sanitizeId(id, '', 64))
    .filter(Boolean)
    .slice(0, 60);

  const safeSkins = Array.from(
    new Set([
      ...STARTER_UNLOCKED_SKIN_IDS,
      ...(Array.isArray(profile.unlockedSkinIds) ? profile.unlockedSkinIds : []),
    ])
  )
    .map(id => sanitizeId(id, '', 64))
    .filter(Boolean)
    .slice(0, 200);

  const selectedOp = safeOps.includes(profile.selectedOperatorId)
    ? profile.selectedOperatorId
    : safeOps[0] || STARTER_UNLOCKED_OPERATOR_IDS[0];

  const isSameDay = profile.dailyDate === today;

  return {
    uid: sanitizeId(profile.uid, 'guest_visit', 128),
    displayName: sanitizeDisplayName(profile.displayName),
    credits: Math.max(0, Math.floor(Number(profile.credits) || 0)),
    cashPoints: Math.max(0, Math.floor(Number(profile.cashPoints) || 0)),
    xp: Math.max(0, Math.floor(Number(profile.xp) || 0)),
    unlockedOperatorIds: safeOps,
    unlockedSkinIds: safeSkins,
    adSkinTrials: sanitizeAdSkinTrials(profile.adSkinTrials),
    heroAdProgress: sanitizeHeroAdProgress(profile.heroAdProgress),
    selectedOperatorId: selectedOp,
    selectedMapId: sanitizeId(profile.selectedMapId, ARENA_MAPS[0]?.id || 'city_z_wasteland', 64),
    dailyDate: today,
    dailyKills: isSameDay ? Math.max(0, Math.floor(Number(profile.dailyKills) || 0)) : 0,
    dailyMatches: isSameDay ? Math.max(0, Math.floor(Number(profile.dailyMatches) || 0)) : 0,
    dailyWins: isSameDay ? Math.max(0, Math.floor(Number(profile.dailyWins) || 0)) : 0,
    dailyAbilities: isSameDay ? Math.max(0, Math.floor(Number(profile.dailyAbilities) || 0)) : 0,
    dailyDamage: isSameDay ? Math.max(0, Math.floor(Number(profile.dailyDamage) || 0)) : 0,
    dailyAdsWatched: isSameDay ? Math.max(0, Math.floor(Number(profile.dailyAdsWatched) || 0)) : 0,
    totalAdsWatched: Math.max(0, Math.floor(Number(profile.totalAdsWatched) || 0)),
    claimedMissionIds: isSameDay && Array.isArray(profile.claimedMissionIds)
      ? Array.from(new Set(profile.claimedMissionIds)).slice(0, 20)
      : [],
    totalKills: Math.max(0, Math.floor(Number(profile.totalKills) || 0)),
    totalDeaths: Math.max(0, Math.floor(Number(profile.totalDeaths) || 0)),
    totalWins: Math.max(0, Math.floor(Number(profile.totalWins) || 0)),
    totalMatches: Math.max(0, Math.floor(Number(profile.totalMatches) || 0)),
    hasCompletedTraining: Boolean(profile.hasCompletedTraining),
  };
}

export function loadLastCloudCacheProfile(): PlayerDbProfile | null {
  try {
    const raw = localStorage.getItem(CLOUD_CACHE_STORAGE_KEY);
    if (raw) {
      const parsed = JSON.parse(raw) as PlayerDbProfile;
      if (parsed && parsed.uid && !parsed.uid.startsWith('guest_')) {
        return normalizeProfileForToday(parsed);
      }
    }
  } catch {
    // Ignore local storage errors
  }
  return null;
}

export function loadCloudCacheProfile(uid: string): PlayerDbProfile {
  try {
    const raw = localStorage.getItem(CLOUD_CACHE_STORAGE_KEY);
    if (raw) {
      const parsed = JSON.parse(raw) as PlayerDbProfile;
      if (parsed && parsed.uid === uid) {
        return normalizeProfileForToday(parsed);
      }
    }
  } catch {
    // Ignore local storage errors
  }
  return createInitialPlayerProfile(uid);
}

export function saveCloudCacheProfile(profile: PlayerDbProfile): void {
  if (!profile.uid || profile.uid.startsWith('guest_')) return;
  try {
    localStorage.setItem(CLOUD_CACHE_STORAGE_KEY, JSON.stringify(normalizeProfileForToday(profile)));
  } catch {
    // Ignore local storage quota errors
  }
}

export function clearCloudCacheProfile(): void {
  try {
    localStorage.removeItem(CLOUD_CACHE_STORAGE_KEY);
  } catch {
    // Ignore storage access errors
  }
}

export async function ensureCloudUserProfile(
  uid: string,
  displayName?: string | null
): Promise<PlayerDbProfile> {
  if (!db) {
    const cached = loadCloudCacheProfile(uid);
    return normalizeProfileForToday({
      ...cached,
      uid,
      displayName: displayName || cached.displayName,
    });
  }
  const path = `users/${uid}`;
  const ref = doc(db, 'users', uid);

  try {
    const snap = await getDoc(ref);
    if (snap.exists()) {
      const rawData = snap.data() as Record<string, unknown>;
      if (
        typeof rawData.xp !== 'number' ||
        typeof rawData.dailyAdsWatched !== 'number' ||
        typeof rawData.totalAdsWatched !== 'number' ||
        !rawData.adSkinTrials ||
        typeof rawData.adSkinTrials !== 'object' ||
        Array.isArray(rawData.adSkinTrials) ||
        !rawData.heroAdProgress ||
        typeof rawData.heroAdProgress !== 'object' ||
        Array.isArray(rawData.heroAdProgress) ||
        typeof rawData.hasCompletedTraining !== 'boolean'
      ) {
        const preservedXp =
          typeof rawData.xp === 'number'
            ? Math.max(0, Math.floor(rawData.xp))
            : 0;
        const preservedDailyAds =
          typeof rawData.dailyAdsWatched === 'number'
            ? Math.max(0, Math.floor(rawData.dailyAdsWatched))
            : 0;
        const preservedTotalAds =
          typeof rawData.totalAdsWatched === 'number'
            ? Math.max(0, Math.floor(rawData.totalAdsWatched))
            : 0;
        const preservedTrials = sanitizeAdSkinTrials(rawData.adSkinTrials);
        const preservedHeroAdProgress = sanitizeHeroAdProgress(rawData.heroAdProgress);
        const preservedTraining =
          typeof rawData.hasCompletedTraining === 'boolean'
            ? rawData.hasCompletedTraining
            : false;

        await updateDoc(ref, {
          xp: preservedXp,
          dailyAdsWatched: preservedDailyAds,
          totalAdsWatched: preservedTotalAds,
          adSkinTrials: preservedTrials,
          heroAdProgress: preservedHeroAdProgress,
          hasCompletedTraining: preservedTraining,
          updatedAt: serverTimestamp(),
        }).catch(() => {});
      }
      return normalizeProfileForToday(rawData as unknown as PlayerDbProfile);
    }

    const initial = createInitialPlayerProfile(uid, displayName || 'Vanguard_Player');
    await setDoc(ref, {
      ...initial,
      createdAt: serverTimestamp(),
      updatedAt: serverTimestamp(),
    });
    return initial;
  } catch (error) {
    if (isFirestoreOfflineError(error)) {
      console.warn('Cloud profile sync deferred while offline — using local cloud cache.');
      const cached = loadCloudCacheProfile(uid);
      return normalizeProfileForToday({
        ...cached,
        uid,
        displayName: displayName || cached.displayName,
      });
    }
    handleFirestoreError(error, OperationType.WRITE, path);
  }
}

export function subscribeToCloudProfile(
  uid: string,
  onProfile: (profile: PlayerDbProfile) => void
): Unsubscribe {
  if (!db) {
    return () => {};
  }
  const path = `users/${uid}`;
  const ref = doc(db, 'users', uid);

  return onSnapshot(
    ref,
    snapshot => {
      if (snapshot.exists()) {
        onProfile(normalizeProfileForToday(snapshot.data() as PlayerDbProfile));
      }
    },
    error => {
      if (isFirestoreOfflineError(error)) {
        console.warn('Cloud profile live listener paused while offline.');
        return;
      }
      handleFirestoreError(error, OperationType.GET, path);
    }
  );
}

export async function saveEquipOrMapToDb(
  uid: string | null,
  selectedOperatorId: string,
  selectedMapId: string
): Promise<void> {
  if (!uid || !db) return;
  const path = `users/${uid}`;
  try {
    await updateDoc(doc(db, 'users', uid), {
      selectedOperatorId: sanitizeId(selectedOperatorId, STARTER_UNLOCKED_OPERATOR_IDS[0], 64),
      selectedMapId: sanitizeId(selectedMapId, 'city_z_wasteland', 64),
      updatedAt: serverTimestamp(),
    });
  } catch (error) {
    if (isFirestoreOfflineError(error)) {
      console.warn('Equip/map change saved locally while offline.');
      return;
    }
    handleFirestoreError(error, OperationType.UPDATE, path);
  }
}

export async function saveShopPurchaseToDb(
  uid: string | null,
  nextProfile: PlayerDbProfile
): Promise<void> {
  if (!uid || !db) return;
  const clean = normalizeProfileForToday(nextProfile);
  const path = `users/${uid}`;
  try {
    await updateDoc(doc(db, 'users', uid), {
      credits: clean.credits,
      cashPoints: clean.cashPoints,
      unlockedOperatorIds: clean.unlockedOperatorIds,
      unlockedSkinIds: clean.unlockedSkinIds,
      selectedOperatorId: clean.selectedOperatorId,
      updatedAt: serverTimestamp(),
    });
  } catch (error) {
    if (isFirestoreOfflineError(error)) {
      console.warn('Store purchase saved locally while offline.');
      return;
    }
    handleFirestoreError(error, OperationType.UPDATE, path);
  }
}

export async function saveMissionOrMatchToDb(
  uid: string | null,
  nextProfile: PlayerDbProfile
): Promise<void> {
  if (!uid || !db) return;
  const clean = normalizeProfileForToday(nextProfile);
  const path = `users/${uid}`;
  try {
    await updateDoc(doc(db, 'users', uid), {
      dailyDate: clean.dailyDate,
      dailyKills: clean.dailyKills,
      dailyMatches: clean.dailyMatches,
      dailyWins: clean.dailyWins,
      dailyAbilities: clean.dailyAbilities,
      dailyDamage: clean.dailyDamage,
      claimedMissionIds: clean.claimedMissionIds,
      totalKills: clean.totalKills,
      totalDeaths: clean.totalDeaths,
      totalWins: clean.totalWins,
      totalMatches: clean.totalMatches,
      credits: clean.credits,
      cashPoints: clean.cashPoints,
      xp: clean.xp,
      adSkinTrials: clean.adSkinTrials,
      updatedAt: serverTimestamp(),
    });
  } catch (error) {
    if (isFirestoreOfflineError(error)) {
      console.warn('Mission/match progress saved locally while offline.');
      return;
    }
    handleFirestoreError(error, OperationType.UPDATE, path);
  }
}

export async function saveWatchAdRewardToDb(
  uid: string | null,
  nextProfile: PlayerDbProfile
): Promise<void> {
  if (!uid || !db) return;
  const clean = normalizeProfileForToday(nextProfile);
  const path = `users/${uid}`;
  try {
    await updateDoc(doc(db, 'users', uid), {
      dailyDate: clean.dailyDate,
      dailyAdsWatched: clean.dailyAdsWatched,
      totalAdsWatched: clean.totalAdsWatched,
      credits: clean.credits,
      cashPoints: clean.cashPoints,
      unlockedOperatorIds: clean.unlockedOperatorIds,
      adSkinTrials: clean.adSkinTrials,
      heroAdProgress: clean.heroAdProgress,
      updatedAt: serverTimestamp(),
    });
  } catch (error) {
    if (isFirestoreOfflineError(error)) {
      console.warn('Watch Ad reward saved locally while offline.');
      return;
    }
    handleFirestoreError(error, OperationType.UPDATE, path);
  }
}

export async function saveTrainingCompleteToDb(uid: string | null): Promise<void> {
  if (!uid || !db) return;
  const path = `users/${uid}`;
  try {
    await updateDoc(doc(db, 'users', uid), {
      hasCompletedTraining: true,
      updatedAt: serverTimestamp(),
    });
  } catch (error) {
    if (isFirestoreOfflineError(error)) {
      console.warn('Training completion saved locally while offline.');
      return;
    }
    handleFirestoreError(error, OperationType.UPDATE, path);
  }
}

export async function saveDisplayNameToDb(
  uid: string | null,
  displayName: string
): Promise<string> {
  const cleanName = sanitizeDisplayName(displayName);
  if (!uid || !db) return cleanName;
  if (auth?.currentUser && auth.currentUser.uid === uid) {
    await updateProfile(auth.currentUser, { displayName: cleanName }).catch(() => {});
  }
  const path = `users/${uid}`;
  try {
    await updateDoc(doc(db, 'users', uid), {
      displayName: cleanName,
      updatedAt: serverTimestamp(),
    });
    return cleanName;
  } catch (error) {
    if (isFirestoreOfflineError(error)) {
      console.warn('Username saved locally while offline.');
      return cleanName;
    }
    console.warn('Could not sync username to cloud right now; local profile preserved.', error);
    return cleanName;
  }
}

export async function savePlayerEventToDb(
  uid: string | null,
  event: PlayerEventRecord
): Promise<void> {
  if (!uid || !db) return;
  const clean = sanitizeEventRecord(event);
  if (!clean) return;
  const path = `users/${uid}/events/${clean.id}`;
  try {
    const payload: Record<string, unknown> = {
      id: clean.id,
      uid,
      type: clean.type,
      title: clean.title,
      detail: clean.detail,
      timestamp: clean.timestamp,
      createdAt: serverTimestamp(),
    };
    if (typeof clean.creditsDelta === 'number') payload.creditsDelta = clean.creditsDelta;
    if (typeof clean.cpDelta === 'number') payload.cpDelta = clean.cpDelta;
    if (typeof clean.xpDelta === 'number') payload.xpDelta = clean.xpDelta;
    await setDoc(doc(db, 'users', uid, 'events', clean.id), payload);
  } catch (error) {
    if (isFirestoreOfflineError(error)) {
      console.warn('Event history saved locally while offline.');
      return;
    }
    handleFirestoreError(error, OperationType.CREATE, path);
  }
}

export async function loadCloudPlayerEvents(uid: string): Promise<PlayerEventRecord[]> {
  if (!uid || !db) return [];
  const path = `users/${uid}/events`;
  try {
    const q = query(
      collection(db, 'users', uid, 'events'),
      where('uid', '==', uid),
      limit(40)
    );
    const snap = await getDocs(q);
    return snap.docs
      .map(d => sanitizeEventRecord(d.data()))
      .filter((e): e is PlayerEventRecord => Boolean(e))
      .sort((a, b) => b.timestamp - a.timestamp)
      .slice(0, MAX_LOCAL_EVENTS);
  } catch (error) {
    if (isFirestoreOfflineError(error)) {
      console.warn('Cloud event history unavailable while offline.');
      return [];
    }
    handleFirestoreError(error, OperationType.LIST, path);
  }
}
