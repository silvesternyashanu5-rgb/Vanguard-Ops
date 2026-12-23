import React, { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import {
  CheckCircle2,
  Download,
  FolderUp,
  HardDrive,
  Loader2,
  Mic,
  Package,
  Play,
  RotateCcw,
  Sparkles,
  Upload,
} from 'lucide-react';
import {
  getFallbackTextForLine,
  TOP_8_HERO_VOICES,
} from '../audio/heroVoiceCatalog';
import {
  buildVoiceSlotKey,
  CustomVoiceOverrideRecord,
  deleteCustomVoiceOverride,
  listCustomVoiceOverrides,
  saveCustomVoiceOverride,
} from '../audio/customVoiceStore';
import { soundEngine } from '../audio/soundEngine';
import { OPERATORS } from '../data/gameData';
import { isCinematicHeroEnabled } from '../game/ultimateCinematic';

type SlotFilterCategory = 'all' | 'callout' | 'scream' | 'transform' | 'kill_quip';

interface ManifestSlotInfo {
  operatorId: string;
  lineKey: string;
  available: boolean;
  source: 'shared' | 'cache' | 'none';
  ext: string | null;
  sizeBytes: number;
  downloadUrl: string | null;
}

interface ManifestResponse {
  canWriteShared: boolean;
  ttsConfigured: boolean;
  slots: ManifestSlotInfo[];
}

function classifySlotCategory(
  lineKey: string,
  specCategory: 'ultimate' | 'transform' | 'kill_quip'
): Exclude<SlotFilterCategory, 'all'> {
  if (specCategory === 'transform') return 'transform';
  if (specCategory === 'kill_quip') return 'kill_quip';
  return lineKey.endsWith('_callout') ? 'callout' : 'scream';
}

function formatSlotLabel(lineKey: string): string {
  return lineKey
    .replace(/_/g, ' ')
    .replace(/\b\w/g, ch => ch.toUpperCase());
}

function formatCategoryLabel(cat: Exclude<SlotFilterCategory, 'all'>): string {
  switch (cat) {
    case 'callout':
      return 'Ultimate Callout';
    case 'scream':
      return 'Climax Scream';
    case 'transform':
      return 'Transform';
    case 'kill_quip':
      return 'Kill Quip';
  }
}

function formatBytes(bytes: number): string {
  if (bytes <= 0) return '0 KB';
  if (bytes < 1024 * 1024) return `${Math.max(1, Math.round(bytes / 1024))} KB`;
  return `${(bytes / (1024 * 1024)).toFixed(2)} MB`;
}

export const HeroVoiceStudio: React.FC = () => {
  const heroIds = useMemo(() => Object.keys(TOP_8_HERO_VOICES), []);
  const [selectedHeroId, setSelectedHeroId] = useState<string>(heroIds[0] || 'saitama');
  const [categoryFilter, setCategoryFilter] = useState<SlotFilterCategory>('all');
  const [manifest, setManifest] = useState<ManifestResponse | null>(null);
  const [overrides, setOverrides] = useState<Map<string, CustomVoiceOverrideRecord>>(new Map());
  const [busySlotKey, setBusySlotKey] = useState<string | null>(null);
  const [statusMessage, setStatusMessage] = useState<{ type: 'info' | 'error'; text: string } | null>(
    null
  );
  const uploadInputRef = useRef<HTMLInputElement>(null);
  const uploadTargetRef = useRef<{ operatorId: string; lineKey: string } | null>(null);

  const heroNameMap = useMemo(() => {
    const map = new Map<string, string>();
    OPERATORS.forEach(op => map.set(op.id, op.name));
    return map;
  }, []);

  const refreshData = useCallback(async () => {
    try {
      const [manifestRes, localList] = await Promise.all([
        fetch('/api/voices/manifest', { cache: 'no-store' }),
        listCustomVoiceOverrides(),
      ]);
      if (manifestRes.ok) {
        const data = (await manifestRes.json()) as ManifestResponse;
        setManifest(data);
      }
      const nextMap = new Map<string, CustomVoiceOverrideRecord>();
      localList.forEach(rec => nextMap.set(rec.key, rec));
      setOverrides(nextMap);
    } catch {
      // Keep current state if offline
    }
  }, []);

  useEffect(() => {
    void refreshData();
  }, [refreshData]);

  const manifestMap = useMemo(() => {
    const map = new Map<string, ManifestSlotInfo>();
    manifest?.slots.forEach(s => {
      map.set(buildVoiceSlotKey(s.operatorId, s.lineKey), s);
    });
    return map;
  }, [manifest]);

  const totalSharedCount = useMemo(() => {
    if (!manifest) return 0;
    return manifest.slots.filter(s => s.available).length;
  }, [manifest]);

  const totalSlotsCount = useMemo(() => {
    if (manifest) return manifest.slots.length;
    return Object.values(TOP_8_HERO_VOICES).reduce(
      (sum, p) => sum + Object.keys(p.lines).length,
      0
    );
  }, [manifest]);

  const activePersona = TOP_8_HERO_VOICES[selectedHeroId];
  const visibleSlots = useMemo(() => {
    if (!activePersona) return [];
    return Object.entries(activePersona.lines)
      .map(([lineKey, spec]) => ({
        operatorId: selectedHeroId,
        lineKey,
        slotKey: buildVoiceSlotKey(selectedHeroId, lineKey),
        slotCategory: classifySlotCategory(lineKey, spec.category),
        spokenText: getFallbackTextForLine(selectedHeroId, lineKey) || spec.text,
      }))
      .filter(row => categoryFilter === 'all' || row.slotCategory === categoryFilter);
  }, [activePersona, selectedHeroId, categoryFilter]);

  const handlePlaySlot = async (operatorId: string, lineKey: string) => {
    const slotKey = buildVoiceSlotKey(operatorId, lineKey);
    setBusySlotKey(slotKey);
    setStatusMessage(null);
    try {
      const outcome = await soundEngine.playHeroVoiceSlotPreview(operatorId, lineKey);
      if (outcome === 'missing_clip') {
        setStatusMessage({
          type: 'info',
          text: 'No bundled audio file in this slot yet. Generate a clip manually or upload a WAV/MP3 so it plays offline with no wrong voice.',
        });
      }
    } finally {
      setBusySlotKey(null);
    }
  };

  const handleGenerateAiSlot = async (operatorId: string, lineKey: string) => {
    const slotKey = buildVoiceSlotKey(operatorId, lineKey);
    setBusySlotKey(slotKey);
    setStatusMessage(null);
    try {
      const outcome = await soundEngine.playHeroVoiceSlotPreview(operatorId, lineKey, {
        generateAiIfMissing: true,
      });
      await refreshData();
      if (outcome === 'rate_limited') {
        setStatusMessage({
          type: 'error',
          text: 'Gemini TTS free daily quota is currently full. Upload a custom audio file or try again after quota resets (or upgrade your key in Settings > Secrets).',
        });
      } else if (outcome === 'played_audio') {
        setStatusMessage({
          type: 'info',
          text: 'AI voice clip generated, cached, and ready to download.',
        });
      }
    } finally {
      setBusySlotKey(null);
    }
  };

  const triggerUploadPicker = (operatorId: string, lineKey: string) => {
    uploadTargetRef.current = { operatorId, lineKey };
    if (uploadInputRef.current) {
      uploadInputRef.current.value = '';
      uploadInputRef.current.click();
    }
  };

  const handleFileChosen = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    const target = uploadTargetRef.current;
    if (!file || !target) return;

    const slotKey = buildVoiceSlotKey(target.operatorId, target.lineKey);
    setBusySlotKey(slotKey);
    setStatusMessage(null);

    try {
      if (file.size > 6 * 1024 * 1024) {
        setStatusMessage({
          type: 'error',
          text: 'Audio file exceeds the 6 MB limit. Please trim or compress the clip first.',
        });
        return;
      }

      const rawBuffer = await file.arrayBuffer();
      if (rawBuffer.byteLength < 64) {
        setStatusMessage({
          type: 'error',
          text: 'The selected file is empty or unreadable.',
        });
        return;
      }

      // Verify the browser can decode the uploaded file as real audio before saving
      const AudioCtx =
        window.AudioContext ||
        (window as unknown as { webkitAudioContext: typeof AudioContext }).webkitAudioContext;
      const probeCtx = new AudioCtx();
      try {
        await probeCtx.decodeAudioData(rawBuffer.slice(0));
      } finally {
        void probeCtx.close().catch(() => {});
      }

      await saveCustomVoiceOverride(
        target.operatorId,
        target.lineKey,
        rawBuffer,
        file.type || 'audio/mpeg',
        file.name
      );
      soundEngine.invalidateHeroVoiceBuffer(target.operatorId, target.lineKey);
      await refreshData();
      setStatusMessage({
        type: 'info',
        text: `Saved "${file.name}" locally for ${formatSlotLabel(target.lineKey)}.`,
      });
    } catch {
      setStatusMessage({
        type: 'error',
        text: 'Could not decode that audio file. Try a standard WAV, MP3, OGG, or M4A recording.',
      });
    } finally {
      setBusySlotKey(null);
    }
  };

  const handleDownloadLocalOverride = (rec: CustomVoiceOverrideRecord) => {
    const blob = new Blob([rec.data], { type: rec.mimeType || 'audio/mpeg' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = rec.fileName || `${rec.operatorId}_${rec.lineKey}.wav`;
    document.body.appendChild(a);
    a.click();
    document.body.removeChild(a);
    window.setTimeout(() => URL.revokeObjectURL(url), 1500);
  };

  const handleSaveToSharedFolder = async (operatorId: string, lineKey: string) => {
    const slotKey = buildVoiceSlotKey(operatorId, lineKey);
    const localRec = overrides.get(slotKey);
    if (!localRec) return;

    setBusySlotKey(slotKey);
    setStatusMessage(null);
    try {
      const res = await fetch(
        `/api/voices/shared/${encodeURIComponent(operatorId)}/${encodeURIComponent(lineKey)}`,
        {
          method: 'POST',
          headers: {
            'Content-Type': localRec.mimeType || 'application/octet-stream',
          },
          body: localRec.data,
        }
      );
      const body = (await res.json().catch(() => ({}))) as { error?: string };
      if (!res.ok) {
        setStatusMessage({
          type: 'error',
          text: body.error || 'Unable to place audio in the shared folder.',
        });
        return;
      }
      soundEngine.invalidateHeroVoiceBuffer(operatorId, lineKey);
      await refreshData();
      setStatusMessage({
        type: 'info',
        text: `Placed ${formatSlotLabel(lineKey)} into the shared app audio folder for future updates.`,
      });
    } catch {
      setStatusMessage({
        type: 'error',
        text: 'Network error while saving clip to the shared audio folder.',
      });
    } finally {
      setBusySlotKey(null);
    }
  };

  const handleResetSlot = async (operatorId: string, lineKey: string) => {
    const slotKey = buildVoiceSlotKey(operatorId, lineKey);
    setBusySlotKey(slotKey);
    setStatusMessage(null);
    try {
      await deleteCustomVoiceOverride(operatorId, lineKey);
      soundEngine.invalidateHeroVoiceBuffer(operatorId, lineKey);
      await refreshData();
      setStatusMessage({
        type: 'info',
        text: `Restored ${formatSlotLabel(lineKey)} to default shared/offline voice.`,
      });
    } finally {
      setBusySlotKey(null);
    }
  };

  return (
    <div className="space-y-4 p-4 rounded bg-zinc-950/70 border border-zinc-800">
      <input
        ref={uploadInputRef}
        type="file"
        accept="audio/*,.wav,.mp3,.ogg,.m4a"
        onChange={handleFileChosen}
        className="hidden"
      />

      {/* Studio Header & Pack Export */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 pb-3 border-b border-zinc-800/80">
        <div className="space-y-1 min-w-0">
          <div className="flex items-center gap-2">
            <Mic className="w-4 h-4 text-amber-400 shrink-0" />
            <h4 className="font-heading font-bold text-sm text-white">
              Hero Voice Pack Studio
            </h4>
          </div>
          <p className="text-xs text-zinc-400">
            Download generated AI voices, upload custom WAV/MP3 overrides locally, or place clips into the shared app folder.
          </p>
          <div className="flex flex-wrap items-center gap-2 text-[11px] font-mono-tactical text-zinc-400 tabular-nums pt-0.5">
            <span>{totalSharedCount} / {totalSlotsCount} Shared Clips</span>
            <span aria-hidden="true">·</span>
            <span>{overrides.size} Local Uploads</span>
          </div>
        </div>

        <div className="flex items-center gap-2 shrink-0">
          <a
            href="/api/voices/pack.zip"
            download="vanguard_hero_voices.zip"
            className="inline-flex items-center gap-1.5 px-3 py-2 rounded bg-amber-500 hover:bg-amber-400 text-black text-xs font-mono-tactical font-bold transition-colors whitespace-nowrap shrink-0"
          >
            <Package className="w-3.5 h-3.5" />
            <span>Download Pack (.zip)</span>
          </a>
        </div>
      </div>

      {/* Inline Feedback Banner */}
      {statusMessage && (
        <div
          className={`px-3 py-2 rounded border text-xs ${
            statusMessage.type === 'error'
              ? 'bg-red-950/50 border-red-700/60 text-red-200'
              : 'bg-zinc-900 border-zinc-700 text-zinc-200'
          }`}
        >
          {statusMessage.text}
        </div>
      )}

      {/* Hero Selector Tabs (Batch 1 marked with offline WAV count) */}
      <div className="flex items-center gap-1.5 overflow-x-auto pb-1">
        {heroIds.map(heroId => {
          const isActive = heroId === selectedHeroId;
          const isEnabled = isCinematicHeroEnabled(heroId);
          const displayName = heroNameMap.get(heroId) || heroId;
          const totalForHero = Object.keys(TOP_8_HERO_VOICES[heroId]?.lines || {}).length;
          const readyForHero = Object.keys(TOP_8_HERO_VOICES[heroId]?.lines || {}).filter(lk => {
            const sk = buildVoiceSlotKey(heroId, lk);
            return overrides.has(sk) || manifestMap.get(sk)?.available;
          }).length;
          return (
            <button
              key={heroId}
              type="button"
              onClick={() => {
                soundEngine.playUIClick('tab');
                setSelectedHeroId(heroId);
              }}
              className={`px-3 py-1.5 rounded text-xs font-mono-tactical border transition-colors whitespace-nowrap shrink-0 flex items-center gap-1.5 ${
                isActive
                  ? 'bg-amber-500 text-black border-amber-400 font-bold'
                  : 'bg-zinc-900 text-zinc-300 border-zinc-800 hover:border-zinc-600'
              }`}
            >
              <span>{displayName}</span>
              <span
                className={`text-[10px] tabular-nums ${
                  isActive
                    ? 'text-black/75'
                    : readyForHero === totalForHero
                    ? 'text-emerald-400'
                    : isEnabled
                    ? 'text-amber-300'
                    : 'text-zinc-500'
                }`}
              >
                {readyForHero}/{totalForHero}
              </span>
            </button>
          );
        })}
      </div>

      {/* Category Filter Tabs */}
      <div className="flex flex-wrap items-center gap-1.5">
        {(
          [
            { id: 'all', label: 'All Lines' },
            { id: 'callout', label: 'Ultimate Callouts' },
            { id: 'scream', label: 'Climax Screams' },
            { id: 'transform', label: 'Transforms' },
            { id: 'kill_quip', label: 'Kill Quips' },
          ] as const
        ).map(cat => {
          const active = categoryFilter === cat.id;
          return (
            <button
              key={cat.id}
              type="button"
              onClick={() => {
                soundEngine.playUIClick('tab');
                setCategoryFilter(cat.id);
              }}
              className={`px-2.5 py-1 rounded text-[11px] font-mono-tactical border transition-colors whitespace-nowrap shrink-0 ${
                active
                  ? 'bg-zinc-100 text-black border-zinc-100 font-bold'
                  : 'bg-zinc-900/80 text-zinc-400 border-zinc-800 hover:text-white'
              }`}
            >
              {cat.label}
            </button>
          );
        })}
      </div>

      {/* Voice Slot Rows */}
      <div className="space-y-2 max-h-96 overflow-y-auto pr-1">
        {visibleSlots.map(slot => {
          const localRec = overrides.get(slot.slotKey);
          const serverInfo = manifestMap.get(slot.slotKey);
          const isBusy = busySlotKey === slot.slotKey;

          const sourceLabel = localRec
            ? 'Custom Upload'
            : serverInfo?.available
            ? 'Ready Offline'
            : 'Needs Audio (SFX Only)';

          const sizeLabel = localRec
            ? formatBytes(localRec.sizeBytes)
            : serverInfo?.available
            ? formatBytes(serverInfo.sizeBytes)
            : null;

          const formatExt = localRec
            ? localRec.fileName.split('.').pop()?.toUpperCase() || 'AUDIO'
            : serverInfo?.ext
            ? serverInfo.ext.replace('.', '').toUpperCase()
            : null;

          return (
            <div
              key={slot.slotKey}
              className="p-3 rounded bg-zinc-900/75 border border-zinc-800 flex flex-col gap-2.5"
            >
              <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2">
                <div className="min-w-0 space-y-0.5">
                  <div className="flex flex-wrap items-center gap-2">
                    <span className="text-xs font-heading font-bold text-white">
                      {formatSlotLabel(slot.lineKey)}
                    </span>
                    <span className="text-[11px] font-mono-tactical text-zinc-400 tabular-nums">
                      {formatCategoryLabel(slot.slotCategory)}
                      {formatExt ? ` · ${formatExt}` : ''}
                      {sizeLabel ? ` · ${sizeLabel}` : ''}
                    </span>
                  </div>
                  <p className="text-xs text-zinc-300 truncate" title={slot.spokenText}>
                    &ldquo;{slot.spokenText}&rdquo;
                  </p>
                </div>

                {/* Explicit Text + Icon Status */}
                <div className="flex items-center gap-1.5 text-[11px] font-mono-tactical shrink-0">
                  {localRec ? (
                    <>
                      <HardDrive className="w-3.5 h-3.5 text-amber-400" />
                      <span className="text-amber-300">{sourceLabel}</span>
                    </>
                  ) : serverInfo?.available ? (
                    <>
                      <CheckCircle2 className="w-3.5 h-3.5 text-emerald-400" />
                      <span className="text-emerald-300">{sourceLabel}</span>
                    </>
                  ) : (
                    <>
                      <Mic className="w-3.5 h-3.5 text-zinc-400" />
                      <span className="text-zinc-400">{sourceLabel}</span>
                    </>
                  )}
                </div>
              </div>

              {/* Controls Row */}
              <div className="flex flex-wrap items-center gap-1.5">
                <button
                  type="button"
                  disabled={isBusy}
                  onClick={() => void handlePlaySlot(slot.operatorId, slot.lineKey)}
                  className="inline-flex items-center gap-1.5 px-2.5 py-1.5 rounded bg-zinc-950 hover:bg-zinc-800 border border-zinc-700 text-xs font-mono-tactical text-white transition-colors whitespace-nowrap disabled:opacity-50"
                >
                  {isBusy ? (
                    <Loader2 className="w-3.5 h-3.5 animate-spin text-amber-400" />
                  ) : (
                    <Play className="w-3.5 h-3.5 text-amber-400" />
                  )}
                  <span>Play</span>
                </button>

                {localRec ? (
                  <button
                    type="button"
                    onClick={() => handleDownloadLocalOverride(localRec)}
                    className="inline-flex items-center gap-1.5 px-2.5 py-1.5 rounded bg-amber-500 hover:bg-amber-400 text-black text-xs font-mono-tactical font-bold transition-colors whitespace-nowrap"
                  >
                    <Download className="w-3.5 h-3.5" />
                    <span>Download</span>
                  </button>
                ) : serverInfo?.available && serverInfo.downloadUrl ? (
                  <a
                    href={serverInfo.downloadUrl}
                    download={`${slot.operatorId}_${slot.lineKey}${serverInfo.ext || '.wav'}`}
                    className="inline-flex items-center gap-1.5 px-2.5 py-1.5 rounded bg-amber-500 hover:bg-amber-400 text-black text-xs font-mono-tactical font-bold transition-colors whitespace-nowrap"
                  >
                    <Download className="w-3.5 h-3.5" />
                    <span>Download</span>
                  </a>
                ) : null}

                {!localRec && !serverInfo?.available && !manifest?.ttsConfigured && (
                  <span className="text-[10px] font-mono-tactical text-amber-300/80 px-1.5 py-0.5 rounded bg-amber-950/40 border border-amber-800/50">
                    Upload WAV/MP3 to enable voice
                  </span>
                )}

                {!localRec && !serverInfo?.available && manifest?.ttsConfigured && (
                  <button
                    type="button"
                    disabled={isBusy}
                    onClick={() => void handleGenerateAiSlot(slot.operatorId, slot.lineKey)}
                    className="inline-flex items-center gap-1.5 px-2.5 py-1.5 rounded bg-zinc-950 hover:border-amber-400 border border-zinc-700 text-xs font-mono-tactical text-amber-300 transition-colors whitespace-nowrap disabled:opacity-50"
                  >
                    <Sparkles className="w-3.5 h-3.5" />
                    <span>Generate AI Clip</span>
                  </button>
                )}

                <button
                  type="button"
                  disabled={isBusy}
                  onClick={() => triggerUploadPicker(slot.operatorId, slot.lineKey)}
                  className="inline-flex items-center gap-1.5 px-2.5 py-1.5 rounded bg-zinc-950 hover:border-zinc-500 border border-zinc-700 text-xs font-mono-tactical text-zinc-200 transition-colors whitespace-nowrap disabled:opacity-50"
                >
                  <Upload className="w-3.5 h-3.5" />
                  <span>Upload Audio</span>
                </button>

                {localRec && manifest?.canWriteShared && (
                  <button
                    type="button"
                    disabled={isBusy}
                    onClick={() => void handleSaveToSharedFolder(slot.operatorId, slot.lineKey)}
                    className="inline-flex items-center gap-1.5 px-2.5 py-1.5 rounded bg-zinc-950 hover:border-emerald-400 border border-emerald-700/70 text-xs font-mono-tactical text-emerald-300 transition-colors whitespace-nowrap disabled:opacity-50"
                  >
                    <FolderUp className="w-3.5 h-3.5" />
                    <span>Save to Shared Folder</span>
                  </button>
                )}

                {localRec && (
                  <button
                    type="button"
                    disabled={isBusy}
                    onClick={() => void handleResetSlot(slot.operatorId, slot.lineKey)}
                    className="inline-flex items-center gap-1.5 px-2.5 py-1.5 rounded bg-zinc-950 hover:border-red-500 border border-zinc-700 text-xs font-mono-tactical text-zinc-300 hover:text-red-300 transition-colors whitespace-nowrap disabled:opacity-50"
                  >
                    <RotateCcw className="w-3.5 h-3.5" />
                    <span>Reset</span>
                  </button>
                )}
              </div>
            </div>
          );
        })}
      </div>
    </div>
  );
};
