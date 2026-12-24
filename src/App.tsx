import React, { useState, useRef, useEffect, useMemo } from 'react';
import { onAuthStateChanged } from 'firebase/auth';
import {
  ActiveScreenLayer,
  AdRewardTarget,
  ArenaMap,
  DailyMissionItem,
  GameMode,
  GameSettings,
  MatchLaunchConfig,
  OperatorData,
  PlayerDbProfile,
  PlayerEventRecord,
  PlayerEventType,
  TacticalPerk,
  WeaponData,
} from './types/game';
import {
  AD_UNLOCK_HERO_REQUIREMENTS,
  ARENA_MAPS,
  DAILY_MISSIONS,
  DEFAULT_SETTINGS,
  OPERATORS,
  STARTER_UNLOCKED_OPERATOR_IDS,
  getPerksForOperator,
  getRequiredPreviousSkin,
  getWatchAdRewardTier,
  getWeaponsForOperator,
} from './data/gameData';
import { DEFAULT_HUD_LAYOUT } from './data/operatorControls';
import { calculateMatchXpEarned, computeLevelFromXp } from './utils/leveling';
import { CombatEngine } from './game/combatEngine';
import { MainLobby } from './components/MainLobby';
import { OperatorsLayer } from './components/layers/OperatorsLayer';
import { LoadoutLayer } from './components/layers/LoadoutLayer';
import { SettingsLayer } from './components/layers/SettingsLayer';
import { MapSelectLayer } from './components/layers/MapSelectLayer';
import { StoreLayer } from './components/layers/StoreLayer';
import { RoomLobbyLayer } from './components/layers/RoomLobbyLayer';
import { RankedLayer } from './components/layers/RankedLayer';
import { DeploymentPrepLayer } from './components/layers/DeploymentPrepLayer';
import { DailyMissionsLayer } from './components/layers/DailyMissionsLayer';
import { LoginLayer } from './components/layers/LoginLayer';
import { ProfileLayer } from './components/layers/ProfileLayer';
import { GameHUD } from './components/game/GameHUD';
import { OrientationNotice } from './components/OrientationNotice';
import { OfflineIndicator } from './components/OfflineIndicator';
import { soundEngine } from './audio/soundEngine';
import { multiplayerClient } from './services/multiplayerClient';
import { auth, isFirestoreOfflineError, signOutUser } from './services/firebase';
import { applyLiveUpdateNow, subscribeToLiveUpdates } from './services/liveUpdateService';
import {
  clearCloudCacheProfile,
  clearGuestVisitData,
  createEventRecord,
  createInitialPlayerProfile,
  ensureCloudUserProfile,
  getOrCreateGuestRoomProfile,
  loadCloudCacheProfile,
  loadCloudPlayerEvents,
  loadGuestRoomEvents,
  loadLastCloudCacheProfile,
  loadSavedGuestRoomProfile,
  normalizeProfileForToday,
  resetSavedGuestRoomProfile,
  saveCloudCacheProfile,
  saveDisplayNameToDb,
  saveEquipOrMapToDb,
  saveGuestRoomEvent,
  saveGuestRoomProfile,
  saveMissionOrMatchToDb,
  savePlayerEventToDb,
  saveShopPurchaseToDb,
  saveTrainingCompleteToDb,
  saveWatchAdRewardToDb,
  subscribeToCloudProfile,
} from './services/playerDbService';

function getStarterOperator(): OperatorData {
  return (
    OPERATORS.find(o => o.id === STARTER_UNLOCKED_OPERATOR_IDS[0]) ||
    OPERATORS.find(o => o.unlocked) ||
    OPERATORS[0]
  );
}

function hydrateOperators(
  profile: PlayerDbProfile,
  prevOperators?: OperatorData[]
): OperatorData[] {
  return OPERATORS.map(baseOp => {
    const prevOp = prevOperators?.find(p => p.id === baseOp.id);
    const isOpUnlocked =
      profile.unlockedOperatorIds.includes(baseOp.id) ||
      STARTER_UNLOCKED_OPERATOR_IDS.includes(baseOp.id);

    const hydratedSkins = baseOp.skins.map(skin => {
      const hasPermanent = profile.unlockedSkinIds.includes(skin.id);
      const hasAdTrial = (profile.adSkinTrials?.[skin.id] || 0) > 0;
      return {
        ...skin,
        isLocked: skin.isLocked ? !(hasPermanent || hasAdTrial) : false,
      };
    });

    const preferredSkinId = prevOp?.selectedSkinId || baseOp.selectedSkinId;
    const isPreferredValid = hydratedSkins.some(
      s => s.id === preferredSkinId && !s.isLocked
    );
    const resolvedSkinId = isPreferredValid
      ? preferredSkinId
      : hydratedSkins.find(s => !s.isLocked)?.id || hydratedSkins[0].id;

    return {
      ...baseOp,
      unlocked: isOpUnlocked,
      selectedSkinId: resolvedSkinId,
      skins: hydratedSkins,
    };
  });
}

function getMissionProgress(profile: PlayerDbProfile, mission: DailyMissionItem): number {
  switch (mission.metric) {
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

const AUTH_ENTRY_STORAGE_KEY = 'vanguard_ops_auth_entry_v1';

function getInitialAuthEntry(): 'email' | 'guest' | null {
  try {
    const val = localStorage.getItem(AUTH_ENTRY_STORAGE_KEY);
    if (val === 'guest' && loadSavedGuestRoomProfile()) {
      return 'guest';
    }
    return val === 'email' ? 'email' : null;
  } catch {
    return null;
  }
}

function saveAuthEntryMode(mode: 'email' | 'guest' | null): void {
  try {
    if (mode === 'email' || mode === 'guest') {
      localStorage.setItem(AUTH_ENTRY_STORAGE_KEY, mode);
    } else {
      localStorage.removeItem(AUTH_ENTRY_STORAGE_KEY);
    }
  } catch {
    // Ignore storage access errors
  }
}

export default function App() {
  const [activeLayer, setActiveLayer] = useState<ActiveScreenLayer>(() =>
    getInitialAuthEntry() ? 'lobby' : 'auth'
  );
  const [accountEmail, setAccountEmail] = useState<string | null>(null);

  // Player Profile: Cloud users sync to Firestore; Guest Rooms persist in localStorage across sessions
  const [dbProfile, setDbProfile] = useState<PlayerDbProfile>(() => {
    clearGuestVisitData();
    if (getInitialAuthEntry() === 'email') {
      const cached = loadLastCloudCacheProfile();
      if (cached) return cached;
    }
    return loadSavedGuestRoomProfile() || createInitialPlayerProfile('guest_pending', 'Guest Room');
  });
  const [playerEvents, setPlayerEvents] = useState<PlayerEventRecord[]>(() =>
    loadGuestRoomEvents()
  );
  const dbProfileRef = useRef<PlayerDbProfile>(dbProfile);
  dbProfileRef.current = dbProfile;

  const cloudUidRef = useRef<string | null>(null);

  const [pendingAppUpdate, setPendingAppUpdate] = useState<boolean>(false);
  const activeMatchOperatorRef = useRef<OperatorData | null>(null);

  const [operatorsList, setOperatorsList] = useState<OperatorData[]>(() =>
    hydrateOperators(dbProfile)
  );

  const [operator, setOperator] = useState<OperatorData>(() => {
    const hydrated = hydrateOperators(dbProfile);
    const matched = hydrated.find(
      o => o.id === dbProfile.selectedOperatorId && o.unlocked
    );
    return matched || hydrated.find(o => o.unlocked) || getStarterOperator();
  });

  const [weaponsList, setWeaponsList] = useState<WeaponData[]>(() =>
    getWeaponsForOperator(operator)
  );
  const [weapon, setWeapon] = useState<WeaponData>(() => {
    const weps = getWeaponsForOperator(operator);
    return weps.find(w => w.category === 'primary') || weps[0];
  });
  const [secondaryWeapon, setSecondaryWeapon] = useState<WeaponData>(() => {
    const weps = getWeaponsForOperator(operator);
    return weps.find(w => w.category === 'secondary') || weps[weps.length - 1];
  });
  const [selectedPerk, setSelectedPerk] = useState<TacticalPerk>(
    () => getPerksForOperator(operator)[0]
  );

  const [activeMap, setActiveMap] = useState<ArenaMap>(
    () => ARENA_MAPS.find(m => m.id === dbProfile.selectedMapId) || ARENA_MAPS[0]
  );
  const [selectedMode, setSelectedMode] = useState<GameMode>('ffa');
  const [matchLaunchConfig, setMatchLaunchConfig] = useState<MatchLaunchConfig>({
    mode: 'ffa',
    isRanked: false,
    opponentNames: ['Ignis_Witch', 'Aqua_Sorceress', 'Pyro_Hex', 'Tide_Witch'],
    totalCombatants: 5,
    enemyType: 'witches',
  });

  const [settings, setSettings] = useState<GameSettings>(() => {
    try {
      const saved = localStorage.getItem('vanguard_ops_settings_v1');
      if (saved) {
        const parsed = JSON.parse(saved);
        return {
          ...DEFAULT_SETTINGS,
          ...parsed,
          hudLayout: {
            ...DEFAULT_HUD_LAYOUT,
            ...(parsed.hudLayout || {}),
          },
        };
      }
    } catch {
      // Ignore storage read errors
    }
    return DEFAULT_SETTINGS;
  });

  // Track un-flushed in-match mission telemetry
  const pendingMatchRef = useRef({
    kills: 0,
    abilities: 0,
    damage: 0,
    flushedKills: 0,
    flushedAbilities: 0,
    flushedDamage: 0,
    flushedXp: 0,
    awardedMatch: false,
  });

  const recordPlayerEvent = (
    type: PlayerEventType,
    title: string,
    detail: string,
    deltas?: { creditsDelta?: number; cpDelta?: number; xpDelta?: number }
  ) => {
    const rec = createEventRecord(type, title, detail, deltas);
    if (cloudUidRef.current) {
      setPlayerEvents(prev => [rec, ...prev.filter(e => e.id !== rec.id)].slice(0, 100));
      void savePlayerEventToDb(cloudUidRef.current, rec);
    } else {
      const nextEvents = saveGuestRoomEvent(rec);
      setPlayerEvents(nextEvents);
    }
  };

  const applyProfileUpdate = (
    updater: (prev: PlayerDbProfile) => PlayerDbProfile
  ): PlayerDbProfile => {
    const next = normalizeProfileForToday(updater(dbProfileRef.current));
    dbProfileRef.current = next;
    setDbProfile(next);
    if (cloudUidRef.current) {
      saveCloudCacheProfile(next);
    } else if (next.uid.startsWith('guest_') && next.uid !== 'guest_pending') {
      saveGuestRoomProfile(next);
    }
    return next;
  };

  const resetLocalSessionProfile = (freshProfile: PlayerDbProfile) => {
    dbProfileRef.current = freshProfile;
    setDbProfile(freshProfile);
    const hydrated = hydrateOperators(freshProfile);
    setOperatorsList(hydrated);
    const starterOp =
      hydrated.find(o => o.id === freshProfile.selectedOperatorId && o.unlocked) ||
      hydrated.find(o => o.unlocked) ||
      getStarterOperator();
    setOperator(starterOp);
    const weps = getWeaponsForOperator(starterOp);
    setWeaponsList(weps);
    setWeapon(weps.find(w => w.category === 'primary') || weps[0]);
    setSecondaryWeapon(weps.find(w => w.category === 'secondary') || weps[weps.length - 1]);
    setSelectedPerk(getPerksForOperator(starterOp)[0]);
    setActiveMap(ARENA_MAPS.find(m => m.id === freshProfile.selectedMapId) || ARENA_MAPS[0]);
    setSelectedMode('ffa');
    pendingMatchRef.current = {
      kills: 0,
      abilities: 0,
      damage: 0,
      flushedKills: 0,
      flushedAbilities: 0,
      flushedDamage: 0,
      flushedXp: 0,
      awardedMatch: false,
    };
  };

  const handleLeaveGuestVisit = (targetLayer: ActiveScreenLayer = 'auth') => {
    // Keep the player's saved Guest Room profile & events intact when switching back to the login screen!
    if (dbProfileRef.current.uid.startsWith('guest_') && dbProfileRef.current.uid !== 'guest_pending') {
      saveGuestRoomProfile(dbProfileRef.current);
    }
    saveAuthEntryMode(null);
    setActiveLayer(targetLayer);
  };

  const handleRenameRoom = (newName: string) => {
    const trimmed = newName.trim().slice(0, 64);
    if (!trimmed) return;
    const prevName = dbProfileRef.current.displayName;
    if (trimmed === prevName) return;

    const currentLevel = computeLevelFromXp(dbProfileRef.current.xp).level;

    if (!cloudUidRef.current && dbProfileRef.current.uid === 'guest_pending') {
      const entryNumber = loadSavedGuestRoomProfile()?.uid || `guest_room_${Date.now()}`;
      const preserved: PlayerDbProfile = {
        ...dbProfileRef.current,
        uid: entryNumber,
        displayName: trimmed,
      };
      saveGuestRoomProfile(preserved);
      dbProfileRef.current = preserved;
      setDbProfile(preserved);
      saveAuthEntryMode('guest');
      multiplayerClient.updatePlayerIdentity(preserved.uid, trimmed, currentLevel);
      recordPlayerEvent('room_rename', 'Username Changed', `Changed username from "${prevName}" to "${trimmed}".`);
      return;
    }

    const next = applyProfileUpdate(prev => ({
      ...prev,
      displayName: trimmed,
    }));
    if (cloudUidRef.current) {
      void saveDisplayNameToDb(cloudUidRef.current, trimmed);
    }
    multiplayerClient.updatePlayerIdentity(next.uid, trimmed, currentLevel);
    recordPlayerEvent('room_rename', 'Username Changed', `Changed username from "${prevName}" to "${trimmed}".`);
  };

  const handleResetGuestRoom = () => {
    if (cloudUidRef.current) return;
    const fresh = resetSavedGuestRoomProfile();
    resetLocalSessionProfile(fresh);
    setPlayerEvents([]);
    recordPlayerEvent('room_created', 'Guest Room Reset', `Started fresh saved room "${fresh.displayName}".`);
  };

  // Re-hydrate unlocked rosters/skins (including active 2-game ad trials) whenever dbProfile changes
  useEffect(() => {
    const nextOps = hydrateOperators(dbProfile);
    setOperatorsList(nextOps);
    setOperator(prevOp => {
      const matched = nextOps.find(o => o.id === prevOp.id);
      if (!matched) return prevOp;
      const isSkinValid = matched.skins.some(
        s => s.id === prevOp.selectedSkinId && !s.isLocked
      );
      return {
        ...matched,
        selectedSkinId: isSkinValid
          ? prevOp.selectedSkinId
          : matched.skins.find(s => !s.isLocked)?.id || matched.skins[0].id,
      };
    });
  }, [dbProfile]);

  // Live Auto-Update Watcher: delivers newly published game updates to active players automatically
  useEffect(() => {
    return subscribeToLiveUpdates(() => {
      setPendingAppUpdate(true);
    });
  }, []);

  useEffect(() => {
    if (!pendingAppUpdate || activeLayer === 'game') return;
    const timer = window.setTimeout(() => {
      void applyLiveUpdateNow();
    }, 2200);
    return () => window.clearTimeout(timer);
  }, [pendingAppUpdate, activeLayer]);

  // Silent Background Firebase Auth + Cloud Firestore Player Profile Sync
  useEffect(() => {
    let unsubSnapshot: (() => void) | null = null;
    let isMounted = true;

    const syncSignedInCloudProfile = async (
      uid: string,
      displayName?: string | null
    ) => {
      if (typeof navigator !== 'undefined' && navigator.onLine === false) {
        return;
      }
      try {
        const initialCloud = await ensureCloudUserProfile(uid, displayName);
        if (!isMounted || cloudUidRef.current !== uid) return;

        clearGuestVisitData();
        dbProfileRef.current = initialCloud;
        setDbProfile(initialCloud);
        saveCloudCacheProfile(initialCloud);

        const cloudOps = hydrateOperators(initialCloud);
        const equipped =
          cloudOps.find(o => o.id === initialCloud.selectedOperatorId && o.unlocked) ||
          cloudOps.find(o => o.unlocked) ||
          getStarterOperator();
        setOperator(equipped);
        const weps = getWeaponsForOperator(equipped);
        setWeaponsList(weps);
        setWeapon(weps.find(w => w.category === 'primary') || weps[0]);
        setSecondaryWeapon(weps.find(w => w.category === 'secondary') || weps[weps.length - 1]);
        setSelectedPerk(getPerksForOperator(equipped)[0]);

        const cloudMap = ARENA_MAPS.find(m => m.id === initialCloud.selectedMapId);
        if (cloudMap) setActiveMap(cloudMap);

        if (!unsubSnapshot && (typeof navigator === 'undefined' || navigator.onLine !== false)) {
          unsubSnapshot = subscribeToCloudProfile(uid, cloudProfile => {
            if (!isMounted) return;
            dbProfileRef.current = cloudProfile;
            setDbProfile(cloudProfile);
            saveCloudCacheProfile(cloudProfile);
          });
        }
        const cloudEvents = await loadCloudPlayerEvents(uid);
        if (isMounted && cloudUidRef.current === uid) {
          setPlayerEvents(cloudEvents);
        }
      } catch (err) {
        if (isFirestoreOfflineError(err)) {
          console.warn('Cloud profile sync waiting for network connection.');
        } else {
          console.warn('Background cloud profile sync paused:', err);
        }
      }
    };

    const handleOnlineReconnect = () => {
      if (!auth) return;
      const currentUser = auth.currentUser;
      if (currentUser && cloudUidRef.current === currentUser.uid) {
        void syncSignedInCloudProfile(
          currentUser.uid,
          currentUser.displayName || currentUser.email?.split('@')[0]
        );
      }
    };

    window.addEventListener('online', handleOnlineReconnect);

    if (!auth) {
      cloudUidRef.current = null;
      clearCloudCacheProfile();
      clearGuestVisitData();
      if (isMounted) {
        setAccountEmail(null);
        const savedGuest = loadSavedGuestRoomProfile();
        if (savedGuest) {
          resetLocalSessionProfile(savedGuest);
          setPlayerEvents(loadGuestRoomEvents());
        } else {
          resetLocalSessionProfile(createInitialPlayerProfile('guest_pending', 'Guest Room'));
          setPlayerEvents([]);
        }
      }
      return () => {
        isMounted = false;
        window.removeEventListener('online', handleOnlineReconnect);
      };
    }

    const unsubAuth = onAuthStateChanged(auth, async user => {
      if (unsubSnapshot) {
        unsubSnapshot();
        unsubSnapshot = null;
      }

      if (user) {
        cloudUidRef.current = user.uid;
        clearGuestVisitData();
        saveAuthEntryMode('email');
        const cachedCloud = loadCloudCacheProfile(user.uid);
        if (isMounted) {
          setAccountEmail(user.email || user.displayName || 'Email Account');
          setActiveLayer(prev => (prev === 'auth' ? 'lobby' : prev));
          dbProfileRef.current = cachedCloud;
          setDbProfile(cachedCloud);
          const cachedOps = hydrateOperators(cachedCloud);
          const cachedEq =
            cachedOps.find(o => o.id === cachedCloud.selectedOperatorId && o.unlocked) ||
            cachedOps.find(o => o.unlocked) ||
            getStarterOperator();
          setOperator(cachedEq);
          const cachedWeps = getWeaponsForOperator(cachedEq);
          setWeaponsList(cachedWeps);
          setWeapon(cachedWeps.find(w => w.category === 'primary') || cachedWeps[0]);
          setSecondaryWeapon(cachedWeps.find(w => w.category === 'secondary') || cachedWeps[cachedWeps.length - 1]);
          setSelectedPerk(getPerksForOperator(cachedEq)[0]);
          const cachedMap = ARENA_MAPS.find(m => m.id === cachedCloud.selectedMapId);
          if (cachedMap) setActiveMap(cachedMap);
        }
        await syncSignedInCloudProfile(
          user.uid,
          user.displayName || user.email?.split('@')[0]
        );
      } else {
        cloudUidRef.current = null;
        clearCloudCacheProfile();
        clearGuestVisitData();
        if (isMounted) {
          setAccountEmail(null);
          const savedGuest = loadSavedGuestRoomProfile();
          if (savedGuest) {
            resetLocalSessionProfile(savedGuest);
            setPlayerEvents(loadGuestRoomEvents());
          } else {
            resetLocalSessionProfile(createInitialPlayerProfile('guest_pending', 'Guest Room'));
            setPlayerEvents([]);
          }
        }
      }
    });

    return () => {
      isMounted = false;
      window.removeEventListener('online', handleOnlineReconnect);
      unsubAuth();
      if (unsubSnapshot) unsubSnapshot();
    };
  }, []);

  const claimableMissionsCount = useMemo(() => {
    return DAILY_MISSIONS.filter(mission => {
      const progress = getMissionProgress(dbProfile, mission);
      return progress >= mission.target && !dbProfile.claimedMissionIds.includes(mission.id);
    }).length;
  }, [dbProfile]);

  useEffect(() => {
    soundEngine.setVolumes(settings.masterVolume, settings.sfxVolume, settings.musicVolume);
    soundEngine.setUltimateVoicesEnabled(settings.ultimateVoices ?? true);
    soundEngine.setMusicTrackPreference(settings.musicTrack ?? 'auto', activeMap.theme);
  }, [settings.masterVolume, settings.sfxVolume, settings.musicVolume, settings.ultimateVoices, settings.musicTrack, activeMap.theme]);

  const handlePersistSettings = (next: GameSettings) => {
    setSettings(next);
    soundEngine.setVolumes(next.masterVolume, next.sfxVolume, next.musicVolume);
    soundEngine.setUltimateVoicesEnabled(next.ultimateVoices ?? true);
    soundEngine.setMusicTrackPreference(next.musicTrack ?? 'auto', activeMap.theme);
    combatEngineRef.current?.updateSettings(next);
    try {
      localStorage.setItem('vanguard_ops_settings_v1', JSON.stringify(next));
    } catch {
      // Ignore storage quota errors
    }
  };

  const applyEquippedOperator = (nextOp: OperatorData) => {
    setOperator(nextOp);
    setOperatorsList(prev => prev.map(item => (item.id === nextOp.id ? nextOp : item)));
    const weps = getWeaponsForOperator(nextOp);
    setWeaponsList(weps);
    setWeapon(weps.find(w => w.category === 'primary') || weps[0]);
    setSecondaryWeapon(weps.find(w => w.category === 'secondary') || weps[weps.length - 1]);
    setSelectedPerk(getPerksForOperator(nextOp)[0]);
  };

  const switchOperator = (nextOp: OperatorData) => {
    if (!nextOp.unlocked) {
      setActiveLayer('store');
      return;
    }
    applyEquippedOperator(nextOp);
    applyProfileUpdate(prev => ({
      ...prev,
      selectedOperatorId: nextOp.id,
    }));
    void saveEquipOrMapToDb(cloudUidRef.current, nextOp.id, activeMap.id);
  };

  const handleSelectMap = (nextMap: ArenaMap) => {
    setActiveMap(nextMap);
    applyProfileUpdate(prev => ({
      ...prev,
      selectedMapId: nextMap.id,
    }));
    void saveEquipOrMapToDb(
      cloudUidRef.current,
      dbProfileRef.current.selectedOperatorId,
      nextMap.id
    );
  };

  const handleSelectSkin = (skinId: string) => {
    setOperator(prev => ({ ...prev, selectedSkinId: skinId }));
    setOperatorsList(prev =>
      prev.map(op => (op.id === operator.id ? { ...op, selectedSkinId: skinId } : op))
    );
  };

  const handleToggleAttachment = (weaponId: string, attachmentId: string) => {
    const updateWeaponAttachments = (item: WeaponData): WeaponData => {
      if (item.id !== weaponId) return item;
      return {
        ...item,
        attachments: item.attachments.map(a =>
          a.id === attachmentId ? { ...a, enabled: !a.enabled } : a
        ),
      };
    };

    setWeaponsList(prev => prev.map(updateWeaponAttachments));
    setWeapon(prev => updateWeaponAttachments(prev));
    setSecondaryWeapon(prev => updateWeaponAttachments(prev));
  };

  // Store & Operator Unlock Handlers (Persisted to DB)
  const handlePurchaseOperator = (
    targetOp: OperatorData,
    currency: 'credits' | 'cp'
  ): boolean => {
    const current = dbProfileRef.current;
    if (
      current.unlockedOperatorIds.includes(targetOp.id) ||
      STARTER_UNLOCKED_OPERATOR_IDS.includes(targetOp.id)
    ) {
      return false;
    }

    const cost =
      currency === 'credits' ? targetOp.priceCredits || 2500 : targetOp.priceCP || 450;

    if (currency === 'credits' && current.credits < cost) return false;
    if (currency === 'cp' && current.cashPoints < cost) return false;

    const next = applyProfileUpdate(prev => ({
      ...prev,
      credits: currency === 'credits' ? prev.credits - cost : prev.credits,
      cashPoints: currency === 'cp' ? prev.cashPoints - cost : prev.cashPoints,
      unlockedOperatorIds: [...prev.unlockedOperatorIds, targetOp.id],
      selectedOperatorId: targetOp.id,
    }));

    const hydratedOp: OperatorData = {
      ...targetOp,
      unlocked: true,
      skins: targetOp.skins.map(s => ({
        ...s,
        isLocked: s.isLocked ? !next.unlockedSkinIds.includes(s.id) : false,
      })),
    };
    applyEquippedOperator(hydratedOp);
    void saveShopPurchaseToDb(cloudUidRef.current, next);
    recordPlayerEvent(
      'purchase',
      `Unlocked ${targetOp.name}`,
      `Recruited operator using ${cost.toLocaleString()} ${currency === 'credits' ? 'Credits' : 'CP'}.`,
      currency === 'credits' ? { creditsDelta: -cost } : { cpDelta: -cost }
    );
    return true;
  };

  const handlePurchaseSkin = (
    skinId: string,
    currency: 'credits' | 'cp'
  ): { ok: boolean; reason?: string } => {
    const current = dbProfileRef.current;
    if (current.unlockedSkinIds.includes(skinId)) {
      return { ok: false, reason: 'Already permanently unlocked.' };
    }

    const ownerOp = OPERATORS.find(o => o.skins.some(s => s.id === skinId));
    const targetSkin = ownerOp?.skins.find(s => s.id === skinId);
    if (!ownerOp || !targetSkin) {
      return { ok: false, reason: 'Transformation not found.' };
    }

    const isBaseOwned =
      current.unlockedOperatorIds.includes(ownerOp.id) ||
      STARTER_UNLOCKED_OPERATOR_IDS.includes(ownerOp.id);
    if (!isBaseOwned) {
      return {
        ok: false,
        reason: `Recruit ${ownerOp.name} first before buying transformations.`,
      };
    }

    const prevReq = getRequiredPreviousSkin(ownerOp, skinId);
    if (prevReq && !current.unlockedSkinIds.includes(prevReq.id)) {
      return {
        ok: false,
        reason: `Unlock "${prevReq.name}" permanently first before unlocking "${targetSkin.name}".`,
      };
    }

    const cost =
      currency === 'credits'
        ? targetSkin.priceCredits || 1200
        : targetSkin.priceCP || 250;

    if (currency === 'credits' && current.credits < cost) {
      return {
        ok: false,
        reason: `Need ${cost.toLocaleString()} Credits (C). Earn more in Daily Missions or Watch Ads!`,
      };
    }
    if (currency === 'cp' && current.cashPoints < cost) {
      return {
        ok: false,
        reason: `Need ${cost.toLocaleString()} CP. Watch Ads or complete Missions to earn more!`,
      };
    }

    const next = applyProfileUpdate(prev => {
      const nextTrials = { ...(prev.adSkinTrials || {}) };
      delete nextTrials[skinId];
      return {
        ...prev,
        credits: currency === 'credits' ? prev.credits - cost : prev.credits,
        cashPoints: currency === 'cp' ? prev.cashPoints - cost : prev.cashPoints,
        unlockedSkinIds: [...prev.unlockedSkinIds, skinId],
        adSkinTrials: nextTrials,
      };
    });

    setOperator(prevOp => {
      if (prevOp.id !== ownerOp.id) return prevOp;
      return {
        ...prevOp,
        selectedSkinId: skinId,
        skins: prevOp.skins.map(s => (s.id === skinId ? { ...s, isLocked: false } : s)),
      };
    });

    void saveShopPurchaseToDb(cloudUidRef.current, next);
    recordPlayerEvent(
      'purchase',
      `Unlocked ${targetSkin.name}`,
      `${ownerOp.name} form unlocked permanently.`,
      currency === 'credits' ? { creditsDelta: -cost } : { cpDelta: -cost }
    );
    return { ok: true };
  };

  const handlePurchaseCrate = (costCP: number): boolean => {
    const current = dbProfileRef.current;
    if (current.cashPoints < costCP) {
      return false;
    }

    const lockedPool = OPERATORS.flatMap(op =>
      op.skins.filter((s, idx) => {
        if (!s.isLocked || current.unlockedSkinIds.includes(s.id)) return false;
        if (idx >= 2 && !current.unlockedSkinIds.includes(op.skins[idx - 1].id)) return false;
        return true;
      })
    ).map(s => s.id);

    const bonusSkinId =
      lockedPool.length > 0
        ? lockedPool[Math.floor(Math.random() * lockedPool.length)]
        : null;

    const next = applyProfileUpdate(prev => ({
      ...prev,
      cashPoints: prev.cashPoints - costCP,
      unlockedSkinIds: bonusSkinId
        ? [...prev.unlockedSkinIds, bonusSkinId]
        : prev.unlockedSkinIds,
    }));

    void saveShopPurchaseToDb(cloudUidRef.current, next);
    recordPlayerEvent(
      'purchase',
      'Opened Supply Crate',
      bonusSkinId ? `Unlocked new form: ${bonusSkinId}.` : 'Spent CP on supply crate.',
      { cpDelta: -costCP }
    );
    return true;
  };

  const handleClaimMission = (mission: DailyMissionItem) => {
    const current = dbProfileRef.current;
    if (current.claimedMissionIds.includes(mission.id)) return;
    if (getMissionProgress(current, mission) < mission.target) return;

    const safeCreditsAdd = Math.min(5000, Math.max(0, mission.rewardCredits));
    const safeCpAdd = Math.min(500, Math.max(0, mission.rewardCP));
    const missionXp = Math.min(800, 120 + Math.round(safeCreditsAdd / 10));

    const next = applyProfileUpdate(prev => ({
      ...prev,
      credits: prev.credits + safeCreditsAdd,
      cashPoints: prev.cashPoints + safeCpAdd,
      xp: prev.xp + missionXp,
      claimedMissionIds: [...prev.claimedMissionIds, mission.id],
    }));

    void saveMissionOrMatchToDb(cloudUidRef.current, next);
    recordPlayerEvent(
      'mission',
      `Mission Claimed: ${mission.title}`,
      mission.description,
      { creditsDelta: safeCreditsAdd, cpDelta: safeCpAdd, xpDelta: missionXp }
    );
  };

  const handleCompleteWatchAd = (target: AdRewardTarget = { kind: 'currency' }): {
    rewardKind: AdRewardTarget['kind'];
    rewardCredits: number;
    rewardCP: number;
    unlockedOperatorNames: string[];
    heroProgressLabel?: string;
    unlockedTrialSkinName?: string;
  } => {
    const current = normalizeProfileForToday(dbProfileRef.current);

    if (target.kind === 'fun') {
      const next = applyProfileUpdate(prev => ({
        ...prev,
        totalAdsWatched: prev.totalAdsWatched + 1,
      }));
      void saveWatchAdRewardToDb(cloudUidRef.current, next);
      return {
        rewardKind: 'fun',
        rewardCredits: 0,
        rewardCP: 0,
        unlockedOperatorNames: [],
      };
    }

    if (target.kind === 'hero') {
      const req = AD_UNLOCK_HERO_REQUIREMENTS.find(r => r.operatorId === target.operatorId);
      const targetOp = OPERATORS.find(op => op.id === target.operatorId);
      const prevCount = current.heroAdProgress?.[target.operatorId] || 0;
      const nextCount = prevCount + 1;
      const shouldUnlock = Boolean(
        req && nextCount >= req.requiredAds && !current.unlockedOperatorIds.includes(target.operatorId)
      );

      const next = applyProfileUpdate(prev => ({
        ...prev,
        totalAdsWatched: prev.totalAdsWatched + 1,
        heroAdProgress: {
          ...(prev.heroAdProgress || {}),
          [target.operatorId]: nextCount,
        },
        unlockedOperatorIds:
          shouldUnlock && !prev.unlockedOperatorIds.includes(target.operatorId)
            ? [...prev.unlockedOperatorIds, target.operatorId]
            : prev.unlockedOperatorIds,
      }));

      void saveWatchAdRewardToDb(cloudUidRef.current, next);
      recordPlayerEvent(
        'ad_reward',
        shouldUnlock ? `Ad Unlock: ${targetOp?.name || target.operatorId}` : 'Hero Ad Progress',
        req ? `${targetOp?.name || target.operatorId}: ${Math.min(nextCount, req.requiredAds)} / ${req.requiredAds} ads watched.` : 'Rewarded ad completed.'
      );

      return {
        rewardKind: 'hero',
        rewardCredits: 0,
        rewardCP: 0,
        unlockedOperatorNames: shouldUnlock ? [targetOp?.name || target.operatorId] : [],
        heroProgressLabel: req
          ? `${targetOp?.name || target.operatorId}: ${Math.min(nextCount, req.requiredAds)} / ${req.requiredAds} Ads`
          : undefined,
      };
    }

    if (target.kind === 'trial') {
      const owner = OPERATORS.find(op => op.skins.some(s => s.id === target.skinId));
      const skin = owner?.skins.find(s => s.id === target.skinId);
      const prevReq = owner ? getRequiredPreviousSkin(owner, target.skinId) : null;
      const hasPrevUnlocked =
        !prevReq ||
        current.unlockedSkinIds.includes(prevReq.id) ||
        (current.adSkinTrials?.[prevReq.id] || 0) > 0;
      const trialSkinName =
        owner && skin && hasPrevUnlocked && !current.unlockedSkinIds.includes(target.skinId)
          ? `${owner.name} · ${skin.name}`
          : undefined;

      const next = applyProfileUpdate(prev => ({
        ...prev,
        totalAdsWatched: prev.totalAdsWatched + 1,
        adSkinTrials: trialSkinName
          ? { ...(prev.adSkinTrials || {}), [target.skinId]: 2 }
          : prev.adSkinTrials,
      }));

      if (trialSkinName && owner && operator.id === owner.id) {
        setOperator(prev => ({
          ...prev,
          selectedSkinId: target.skinId,
          skins: prev.skins.map(s => (s.id === target.skinId ? { ...s, isLocked: false } : s)),
        }));
      }

      void saveWatchAdRewardToDb(cloudUidRef.current, next);

      return {
        rewardKind: 'trial',
        rewardCredits: 0,
        rewardCP: 0,
        unlockedOperatorNames: [],
        unlockedTrialSkinName: trialSkinName,
      };
    }

    // Default: 'currency' — awards ONLY Credits & CP for the current daily ad tier
    const tier = getWatchAdRewardTier(current.dailyAdsWatched);
    const next = applyProfileUpdate(prev => ({
      ...prev,
      dailyAdsWatched: prev.dailyAdsWatched + 1,
      totalAdsWatched: prev.totalAdsWatched + 1,
      credits: prev.credits + tier.rewardCredits,
      cashPoints: prev.cashPoints + tier.rewardCP,
    }));

    void saveWatchAdRewardToDb(cloudUidRef.current, next);
    recordPlayerEvent(
      'ad_reward',
      `Ad Reward #${current.dailyAdsWatched + 1}`,
      'Earned daily rewarded ad currency.',
      { creditsDelta: tier.rewardCredits, cpDelta: tier.rewardCP }
    );

    return {
      rewardKind: 'currency',
      rewardCredits: tier.rewardCredits,
      rewardCP: tier.rewardCP,
      unlockedOperatorNames: [],
    };
  };

  const flushMatchStatsToDb = (
    matchResult?: {
      isPlayerWinner: boolean;
      kills: number;
      deaths: number;
      headshots?: number;
      damage?: number;
    }
  ) => {
    const p = pendingMatchRef.current;
    const deltaKills = Math.max(0, p.kills - p.flushedKills);
    const deltaAbilities = Math.max(0, p.abilities - p.flushedAbilities);
    const deltaDamage = Math.max(0, p.damage - p.flushedDamage);

    const shouldAwardMatch = Boolean(matchResult && !p.awardedMatch);
    if (!shouldAwardMatch && deltaKills === 0 && deltaAbilities === 0 && deltaDamage === 0) {
      return;
    }

    p.flushedKills = p.kills;
    p.flushedAbilities = p.abilities;
    p.flushedDamage = p.damage;
    if (shouldAwardMatch) {
      p.awardedMatch = true;
    }

    const matchCredits = shouldAwardMatch
      ? Math.min(5000, 850 + (matchResult?.kills || 0) * 45)
      : 0;
    const matchCP = shouldAwardMatch ? (matchResult?.isPlayerWinner ? 60 : 25) : 0;
    const matchDeaths = shouldAwardMatch ? Math.max(0, matchResult?.deaths || 0) : 0;
    const matchWin = shouldAwardMatch && matchResult?.isPlayerWinner ? 1 : 0;
    const matchCount = shouldAwardMatch ? 1 : 0;

    let deltaXp = 0;
    if (shouldAwardMatch && matchResult) {
      const fullMatchXp = calculateMatchXpEarned({
        kills: matchResult.kills,
        headshots: matchResult.headshots ?? 0,
        damage: matchResult.damage ?? p.damage,
        isWinner: matchResult.isPlayerWinner,
      });
      deltaXp = Math.min(15000, Math.max(0, fullMatchXp - p.flushedXp));
    } else {
      deltaXp = Math.min(2000, deltaKills * 90 + Math.floor(deltaDamage / 50));
    }
    p.flushedXp += deltaXp;

    const next = applyProfileUpdate(prev => ({
      ...prev,
      dailyKills: prev.dailyKills + deltaKills,
      dailyMatches: prev.dailyMatches + matchCount,
      dailyWins: prev.dailyWins + matchWin,
      dailyAbilities: prev.dailyAbilities + deltaAbilities,
      dailyDamage: prev.dailyDamage + deltaDamage,
      totalKills: prev.totalKills + deltaKills,
      totalDeaths: prev.totalDeaths + matchDeaths,
      totalWins: prev.totalWins + matchWin,
      totalMatches: prev.totalMatches + matchCount,
      credits: prev.credits + matchCredits,
      cashPoints: prev.cashPoints + matchCP,
      xp: Math.min(100000000, prev.xp + deltaXp),
    }));

    void saveMissionOrMatchToDb(cloudUidRef.current, next);
    if (shouldAwardMatch && matchResult) {
      recordPlayerEvent(
        'match',
        matchResult.isPlayerWinner ? 'Arena Victory' : 'Match Completed',
        `${matchResult.kills} K / ${matchResult.deaths} D in ${activeMap.name}.`,
        { creditsDelta: matchCredits, cpDelta: matchCP, xpDelta: deltaXp }
      );
    }
  };

  // Ordered loadout so primary equipped slot is always index 0 and secondary is index 1
  const matchWeapons = [
    weapon,
    ...(secondaryWeapon.id !== weapon.id ? [secondaryWeapon] : []),
    ...weaponsList.filter(w => w.id !== weapon.id && w.id !== secondaryWeapon.id),
  ];

  // In-Game 3D Engine ref & reactive instance for HUD mount
  const gameMountRef = useRef<HTMLDivElement>(null);
  const combatEngineRef = useRef<CombatEngine | null>(null);
  const [combatEngineInstance, setCombatEngineInstance] = useState<CombatEngine | null>(null);

  // Handle Match Startup (snapshots active 2-game ad trials for this match & consumes 1 match charge)
  const handleStartGame = (customConfig?: Partial<MatchLaunchConfig>) => {
    const isTraining = Boolean(customConfig?.isTraining);
    const modeToRun = customConfig?.mode || selectedMode;
    const isRanked = customConfig?.isRanked ?? false;
    const resolvedConfig: MatchLaunchConfig = {
      mode: modeToRun,
      isRanked,
      isTraining,
      startingXp: dbProfileRef.current.xp,
      enemyType: customConfig?.enemyType ?? (isRanked ? 'operators' : 'witches'),
      opponentNames:
        customConfig?.opponentNames ||
        (modeToRun === 'duel_1v1'
          ? [isRanked ? 'Ranked_Rival' : 'Ignis_Witch']
          : ['Ignis_Witch', 'Aqua_Sorceress', 'Pyro_Hex', 'Tide_Witch']),
      totalCombatants:
        customConfig?.totalCombatants ?? (modeToRun === 'duel_1v1' ? 2 : 5),
    };

    // Snapshot operator with currently valid skins/trials BEFORE consuming a match charge
    const preMatchHydrated = hydrateOperators(dbProfileRef.current);
    const matched = preMatchHydrated.find(o => o.id === operator.id) || operator;
    const preferredValid = matched.skins.some(
      s => s.id === operator.selectedSkinId && !s.isLocked
    );
    activeMatchOperatorRef.current = {
      ...matched,
      selectedSkinId: preferredValid
        ? operator.selectedSkinId
        : matched.skins.find(s => !s.isLocked)?.id || matched.skins[0].id,
    };

    // Decrement 2-game ad trial counts on real match start (not in Training Center)
    const activeTrials = dbProfileRef.current.adSkinTrials || {};
    pendingExpiredTrialNamesRef.current = [];
    if (!isTraining && Object.keys(activeTrials).length > 0) {
      const decremented: Record<string, number> = {};
      for (const [skinId, remaining] of Object.entries(activeTrials)) {
        const nextVal = Math.floor(remaining) - 1;
        if (nextVal > 0) {
          decremented[skinId] = nextVal;
        } else {
          const owner = OPERATORS.find(o => o.skins.some(s => s.id === skinId));
          const sk = owner?.skins.find(s => s.id === skinId);
          if (owner && sk) {
            pendingExpiredTrialNamesRef.current.push(`${owner.name} · ${sk.name}`);
          }
        }
      }
      const next = applyProfileUpdate(prev => ({
        ...prev,
        adSkinTrials: decremented,
      }));
      void saveMissionOrMatchToDb(cloudUidRef.current, next);
    }

    pendingMatchRef.current = {
      kills: 0,
      abilities: 0,
      damage: 0,
      flushedKills: 0,
      flushedAbilities: 0,
      flushedDamage: 0,
      flushedXp: 0,
      awardedMatch: false,
    };
    setMatchLaunchConfig(resolvedConfig);
    setSelectedMode(modeToRun);
    soundEngine.playUIClick('deploy');
    soundEngine.stopAmbientLoop();
    setActiveLayer('game');
  };

  const handleStartTraining = () => {
    handleStartGame({
      mode: 'ffa',
      isRanked: false,
      isTraining: true,
      enemyType: 'witches',
      opponentNames: ['Target_Witch_Alpha', 'Target_Witch_Beta'],
      totalCombatants: 3,
    });
  };

  const handleCompleteTraining = () => {
    const alreadyDone = dbProfileRef.current.hasCompletedTraining;
    applyProfileUpdate(prev => ({
      ...prev,
      hasCompletedTraining: true,
    }));
    void saveTrainingCompleteToDb(cloudUidRef.current);
    if (!alreadyDone) {
      recordPlayerEvent('training', 'Training Complete', 'Finished Training Center orientation.');
    }
  };

  // Mount 3D Combat Engine when entering 'game' layer
  useEffect(() => {
    if (activeLayer === 'game' && gameMountRef.current && !combatEngineRef.current) {
      const matchOperator = activeMatchOperatorRef.current || operator;
      const engine = new CombatEngine(
        gameMountRef.current,
        activeMap,
        matchOperator,
        matchWeapons,
        selectedMode,
        settings,
        {
          onHealthChanged: () => {},
          onAmmoChanged: () => {},
          onWeaponChanged: () => {},
          onKillFeed: entry => {
            if (entry.killerIsPlayer && !matchLaunchConfig.isTraining) {
              pendingMatchRef.current.kills += 1;
              flushMatchStatsToDb();
            }
          },
          onAbilityUsed: countDelta => {
            if (!matchLaunchConfig.isTraining) {
              pendingMatchRef.current.abilities += countDelta;
            }
          },
          onDamageDealt: amount => {
            if (!matchLaunchConfig.isTraining) {
              pendingMatchRef.current.damage += amount;
            }
          },
          onScoresUpdated: () => {},
          onMatchOver: (_winner, isPlayerWinner) => {
            if (matchLaunchConfig.isTraining) return;
            if (matchLaunchConfig.isRanked) {
              const currentLevel = computeLevelFromXp(dbProfileRef.current.xp).level;
              multiplayerClient.reportRankedResult(
                isPlayerWinner,
                engine.kills,
                engine.deaths,
                matchOperator.id,
                currentLevel,
                dbProfileRef.current.displayName,
                dbProfileRef.current.uid
              );
            }
            flushMatchStatsToDb({
              isPlayerWinner,
              kills: engine.kills,
              deaths: engine.deaths,
              headshots: engine.headshots,
              damage: engine.totalDamage,
            });
          },
          onHitmarker: () => {},
          onPowerUpActive: () => {},
        },
        matchLaunchConfig
      );
      combatEngineRef.current = engine;
      setCombatEngineInstance(engine);

      const handleResize = () => engine.handleResize();
      window.addEventListener('resize', handleResize);

      return () => {
        window.removeEventListener('resize', handleResize);
        engine.dispose();
        combatEngineRef.current = null;
        setCombatEngineInstance(null);
      };
    }
  // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [activeLayer, activeMap, weapon, secondaryWeapon, weaponsList, selectedMode]);

  const [expiredTrialBanner, setExpiredTrialBanner] = useState<string | null>(null);
  const pendingExpiredTrialNamesRef = useRef<string[]>([]);

  const handleExitMatch = () => {
    if (!matchLaunchConfig.isTraining) {
      flushMatchStatsToDb();
    }
    if (combatEngineRef.current) {
      combatEngineRef.current.dispose();
      combatEngineRef.current = null;
    }
    activeMatchOperatorRef.current = null;
    setCombatEngineInstance(null);
    setActiveLayer('lobby');
    soundEngine.startAmbientLoop();
    if (pendingExpiredTrialNamesRef.current.length > 0) {
      const expiredLabel = pendingExpiredTrialNamesRef.current.join(', ');
      pendingExpiredTrialNamesRef.current = [];
      setExpiredTrialBanner(
        `2-Game Ad Trial ended for ${expiredLabel} — transformation reward is over!`
      );
      window.setTimeout(() => setExpiredTrialBanner(null), 4800);
    }
  };

  return (
    <div className="relative w-screen h-dvh bg-[#07090e] overflow-hidden text-white font-tactical select-none">
      {/* Mobile Landscape Guidance Notice */}
      <OrientationNotice />
      <OfflineIndicator />

      {expiredTrialBanner && activeLayer !== 'game' && (
        <div className="fixed top-14 left-1/2 -translate-x-1/2 z-[125] px-4 py-2 rounded border border-amber-400/80 bg-zinc-950/95 text-amber-300 text-xs font-mono-tactical font-bold shadow-xl text-center max-w-[92vw]">
          {expiredTrialBanner}
        </div>
      )}

      {pendingAppUpdate && activeLayer !== 'game' && (
        <div className="fixed top-12 left-1/2 -translate-x-1/2 z-[120] px-4 py-2 rounded border border-cyan-400/70 bg-zinc-950/95 text-cyan-200 text-xs font-mono-tactical shadow-xl flex items-center space-x-3 backdrop-blur-sm">
          <span>NEW GAME UPDATE AVAILABLE — APPLYING LATEST BUILD...</span>
          <button
            onClick={() => void applyLiveUpdateNow()}
            className="px-2 py-0.5 rounded bg-cyan-500 text-black font-bold hover:brightness-110"
          >
            UPDATE NOW
          </button>
        </div>
      )}

      {/* 0. FIRST-TIME ENTRY: EMAIL LOGIN + GUEST ACCESS */}
      {activeLayer === 'auth' && (
        <LoginLayer
          savedGuestRoom={(() => {
            const saved = loadSavedGuestRoomProfile();
            return saved
              ? {
                  displayName: saved.displayName,
                  level: computeLevelFromXp(saved.xp).level,
                  matches: saved.totalMatches,
                }
              : null;
          })()}
          onEmailAuthSuccess={() => {
            clearGuestVisitData();
            saveAuthEntryMode('email');
            setActiveLayer('lobby');
            soundEngine.startAmbientLoop();
          }}
          onContinueAsGuest={preferredName => {
            if (cloudUidRef.current) {
              // Already signed in to a cloud account — keep all playing info intact
              if (preferredName && preferredName.trim() && preferredName.trim() !== dbProfileRef.current.displayName) {
                handleRenameRoom(preferredName);
              }
              saveAuthEntryMode('email');
              setActiveLayer('lobby');
              soundEngine.startAmbientLoop();
              return;
            }
            saveAuthEntryMode('guest');
            const prevSaved = loadSavedGuestRoomProfile();
            const { profile: guestRoom, isNew } = getOrCreateGuestRoomProfile(preferredName);
            if (!prevSaved || dbProfileRef.current.uid !== guestRoom.uid) {
              resetLocalSessionProfile(guestRoom);
            } else {
              dbProfileRef.current = guestRoom;
              setDbProfile(guestRoom);
            }
            multiplayerClient.updatePlayerIdentity(
              guestRoom.uid,
              guestRoom.displayName,
              computeLevelFromXp(guestRoom.xp).level
            );
            const loadedEvents = loadGuestRoomEvents();
            setPlayerEvents(loadedEvents);
            if (isNew) {
              recordPlayerEvent(
                'room_created',
                'Guest Profile Created',
                `Saved profile "${guestRoom.displayName}" initialized.`
              );
            } else if (prevSaved && prevSaved.displayName !== guestRoom.displayName) {
              recordPlayerEvent(
                'room_rename',
                'Username Changed',
                `Changed username from "${prevSaved.displayName}" to "${guestRoom.displayName}".`
              );
            }
            setActiveLayer('lobby');
            soundEngine.startAmbientLoop();
          }}
        />
      )}

      {/* 1. MAIN LOBBY */}
      {activeLayer === 'lobby' && (
        <MainLobby
          playerOperator={operator}
          equippedWeapon={weapon}
          activeMap={activeMap}
          selectedMode={selectedMode}
          profile={dbProfile}
          accountEmail={accountEmail}
          claimableMissionsCount={claimableMissionsCount}
          onOpenLayer={layer => {
            soundEngine.playUIClick('select');
            setActiveLayer(layer);
          }}
          onOpenTraining={handleStartTraining}
          onStartGame={() => handleStartGame()}
        />
      )}

      {/* 1B. DAILY MISSIONS LAYER */}
      {activeLayer === 'daily_missions' && (
        <DailyMissionsLayer
          profile={dbProfile}
          onClaimMission={handleClaimMission}
          onDeployQuickMatch={() => handleStartGame()}
          onBack={() => setActiveLayer('lobby')}
        />
      )}

      {/* 1C. ACCOUNT / GUEST ROOM PROFILE LAYER */}
      {activeLayer === 'profile' && (
        <ProfileLayer
          profile={dbProfile}
          accountEmail={accountEmail}
          playerOperator={operator}
          activeMap={activeMap}
          events={playerEvents}
          totalOperatorsCount={OPERATORS.length}
          totalSkinsCount={OPERATORS.reduce((sum, op) => sum + op.skins.length, 0)}
          onRenameRoom={handleRenameRoom}
          onResetGuestRoom={handleResetGuestRoom}
          onOpenOperators={() => setActiveLayer('operators')}
          onOpenLoginScreen={() => setActiveLayer('auth')}
          onLeaveGuestVisit={() => handleLeaveGuestVisit('auth')}
          onSignOutAccount={async () => {
            await signOutUser();
            clearCloudCacheProfile();
            handleLeaveGuestVisit('auth');
            setAccountEmail(null);
          }}
          onBack={() => setActiveLayer('lobby')}
        />
      )}

      {/* 2. OPERATORS LAYER */}
      {activeLayer === 'operators' && (
        <OperatorsLayer
          operators={operatorsList}
          selectedOperator={operator}
          equippedWeapon={weapon}
          credits={dbProfile.credits}
          cashPoints={dbProfile.cashPoints}
          adSkinTrials={dbProfile.adSkinTrials}
          onSelectOperator={op => {
            switchOperator(op);
          }}
          onPurchaseOperator={handlePurchaseOperator}
          onOpenMissions={() => setActiveLayer('daily_missions')}
          onBack={() => setActiveLayer('lobby')}
          onOpenStore={() => setActiveLayer('store')}
        />
      )}

      {/* 3. LOADOUT LAYER */}
      {activeLayer === 'loadout' && (
        <LoadoutLayer
          weapons={weaponsList}
          equippedWeapon={weapon}
          operator={operator}
          onEquipWeapon={w => {
            if (w.category === 'secondary') {
              setSecondaryWeapon(w);
            } else {
              setWeapon(w);
            }
            setWeaponsList(prev => prev.map(item => (item.id === w.id ? w : item)));
          }}
          onBack={() => setActiveLayer('lobby')}
        />
      )}

      {/* 4. SETTINGS LAYER */}
      {activeLayer === 'settings' && (
        <SettingsLayer
          settings={settings}
          onUpdateSettings={handlePersistSettings}
          onBack={() => setActiveLayer('lobby')}
          onEnterTrainingCenter={handleStartTraining}
          accountEmail={accountEmail}
          displayName={dbProfile.displayName}
          onRenameRoom={handleRenameRoom}
          onOpenLoginScreen={() => setActiveLayer('auth')}
          onLeaveGuestVisit={() => handleLeaveGuestVisit('auth')}
          onSignOutAccount={async () => {
            await signOutUser();
            clearCloudCacheProfile();
            handleLeaveGuestVisit('auth');
            setAccountEmail(null);
          }}
        />
      )}

      {/* 5. MAP SELECTION LAYER */}
      {activeLayer === 'maps' && (
        <MapSelectLayer
          maps={ARENA_MAPS}
          selectedMap={activeMap}
          selectedMode={selectedMode}
          onSelectMap={m => handleSelectMap(m)}
          onSelectMode={m => setSelectedMode(m)}
          onConfirmSelection={(map, mode) => {
            handleSelectMap(map);
            setSelectedMode(mode);
            setActiveLayer('deployment_prep');
          }}
          onBack={() => setActiveLayer('lobby')}
        />
      )}

      {/* 5B. DEPLOYMENT PREP LAYER */}
      {activeLayer === 'deployment_prep' && (
        <DeploymentPrepLayer
          operators={operatorsList}
          selectedOperator={operator}
          primaryWeapon={weapon}
          secondaryWeapon={secondaryWeapon}
          selectedPerk={selectedPerk}
          activeMap={activeMap}
          selectedMode={selectedMode}
          adSkinTrials={dbProfile.adSkinTrials}
          onChangeOperator={op => switchOperator(op)}
          onSelectSkin={handleSelectSkin}
          onEquipPrimary={w => {
            setWeapon(w);
            setWeaponsList(prev => prev.map(item => (item.id === w.id ? w : item)));
          }}
          onEquipSecondary={w => {
            setSecondaryWeapon(w);
            setWeaponsList(prev => prev.map(item => (item.id === w.id ? w : item)));
          }}
          onSelectPerk={perk => setSelectedPerk(perk)}
          onToggleAttachment={handleToggleAttachment}
          onOpenMaps={() => setActiveLayer('maps')}
          onOpenStore={() => setActiveLayer('store')}
          onBack={() => setActiveLayer('maps')}
          onPlayMatch={() => handleStartGame()}
        />
      )}

      {/* 6. STORE / BATTLE PASS LAYER */}
      {(activeLayer === 'store' || activeLayer === 'battlepass') && (
        <StoreLayer
          operators={operatorsList}
          credits={dbProfile.credits}
          cashPoints={dbProfile.cashPoints}
          unlockedSkinIds={dbProfile.unlockedSkinIds}
          adSkinTrials={dbProfile.adSkinTrials}
          heroAdProgress={dbProfile.heroAdProgress}
          dailyAdsWatched={dbProfile.dailyAdsWatched}
          totalAdsWatched={dbProfile.totalAdsWatched}
          onPurchaseOperator={handlePurchaseOperator}
          onPurchaseSkin={handlePurchaseSkin}
          onPurchaseCrate={handlePurchaseCrate}
          onCompleteWatchAd={handleCompleteWatchAd}
          onOpenMissions={() => setActiveLayer('daily_missions')}
          onBack={() => setActiveLayer('lobby')}
        />
      )}

      {/* 7. ROOM LOBBY LAYER */}
      {activeLayer === 'room_lobby' && (
        <RoomLobbyLayer
          maps={ARENA_MAPS}
          playerOperator={operator}
          equippedWeapon={weapon}
          activeMap={activeMap}
          selectedMode={selectedMode}
          playerLevel={computeLevelFromXp(dbProfile.xp).level}
          playerDisplayName={dbProfile.displayName}
          onSelectMap={m => handleSelectMap(m)}
          onSelectMode={m => setSelectedMode(m)}
          onLaunchMatch={room => {
            const myId = multiplayerClient.getClientId();
            const otherPlayers = myId
              ? room.players.filter(p => p.id !== myId)
              : room.players.slice(1);
            handleStartGame({
              mode: room.mode,
              isRanked: room.isRanked,
              enemyType: room.isRanked ? 'operators' : 'witches',
              opponentNames: otherPlayers.map(p => p.name),
              totalCombatants: room.players.length,
              roomCode: room.roomCode,
            });
          }}
          onBack={() => setActiveLayer('lobby')}
        />
      )}

      {/* 7B. RANKED LADDER & 1V1 MATCH LAYER */}
      {activeLayer === 'ranked' && (
        <RankedLayer
          playerOperator={operator}
          playerUid={dbProfile.uid}
          playerDisplayName={dbProfile.displayName}
          playerLevel={computeLevelFromXp(dbProfile.xp).level}
          activeMap={activeMap}
          onStartRanked1v1={opponent => {
            handleStartGame({
              mode: 'duel_1v1',
              isRanked: true,
              opponentNames: [opponent.name],
              totalCombatants: 2,
            });
          }}
          onPrepRanked1v1={opponent => {
            setSelectedMode('duel_1v1');
            setMatchLaunchConfig({
              mode: 'duel_1v1',
              isRanked: true,
              opponentNames: [opponent.name],
              totalCombatants: 2,
            });
            setActiveLayer('deployment_prep');
          }}
          onBack={() => setActiveLayer('lobby')}
        />
      )}

      {/* 8. 3D COMBAT GAME SESSION */}
      {activeLayer === 'game' && (
        <div className="relative w-full h-full">
          <div ref={gameMountRef} className="absolute inset-0 w-full h-full cursor-crosshair" />

          {combatEngineInstance && (
            <GameHUD
              engine={combatEngineInstance}
              operator={activeMatchOperatorRef.current || operator}
              settings={settings}
              onUpdateSettings={handlePersistSettings}
              onExitMatch={handleExitMatch}
              onCompleteTraining={handleCompleteTraining}
              onPlayAgain={() => {
                const replayConfig = { ...matchLaunchConfig };
                handleExitMatch();
                setTimeout(() => handleStartGame(replayConfig), 80);
              }}
              onOpenStore={() => {
                handleExitMatch();
                setActiveLayer('store');
              }}
            />
          )}
        </div>
      )}
    </div>
  );
}
