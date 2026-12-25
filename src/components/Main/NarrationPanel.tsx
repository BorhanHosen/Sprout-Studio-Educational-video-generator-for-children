'use client';

import React, { useRef, useState } from 'react';
import { useVoiceover } from '../../lib/voiceoverStore';
import { useAssetLibrary } from '../../lib/assetLibraryStore';
import { useStudioStore } from '../../lib/store';
import { measureAudioDuration } from '../../lib/audioDuration';
import { VideoScript } from '../../types/scene';

const selectStyle: React.CSSProperties = { border: '1.5px solid var(--line)', background: 'var(--panel-soft)', width: '100%' };
const labelStyle: React.CSSProperties = { fontSize: 12, fontWeight: 600, color: 'var(--ink-soft)', marginBottom: 6, display: 'block' };

// Small breathing room after the voice track ends, so the video doesn't end
// the exact instant the recording stops — mirrors the per-line padding in
// lib/store.ts's adjustSceneDurationForVoice.
const VOICE_TRACK_PAD_SECONDS = 1.0;

export function NarrationPanel({
  script,
  voiceVolume,
  onSetVoiceVolume,
  voiceTrack,
  onSetVoiceTrack,
}: {
  script: VideoScript;
  voiceVolume: number;
  onSetVoiceVolume: (v: number) => void;
  voiceTrack: string;
  onSetVoiceTrack: (key: string) => void;
}) {
  const fileInputRef = useRef<HTMLInputElement>(null);
  const [uploading, setUploading] = useState(false);
  const { library, uploadAsset } = useAssetLibrary();

  // Whole-video voice track is one continuous recording meant to span the
  // entire video, not any single scene — so instead of adjustSceneDurationForVoice
  // (which sizes one scene around one line), this scales every scene's
  // duration proportionally to fit the video's total length to the track.
  function applyVoiceTrackDuration(seconds: number) {
    useStudioStore.getState().scaleScenesToDuration(seconds + VOICE_TRACK_PAD_SECONDS);
  }

  async function handleTrackUpload(e: React.ChangeEvent<HTMLInputElement>) {
    const file = e.target.files?.[0];
    e.target.value = '';
    if (!file) return;
    if (!file.type.includes('audio') && !/\.(mp3|wav|ogg|m4a)$/i.test(file.name)) {
      alert('Please upload an MP3, WAV, OGG, or M4A file.');
      return;
    }
    setUploading(true);
    const label = file.name.replace(/\.[a-z0-9]+$/i, '');
    const objectUrl = URL.createObjectURL(file);
    const [result, measuredSeconds] = await Promise.all([
      uploadAsset({ category: 'voiceTracks', file, label, tags: label.toLowerCase() }),
      measureAudioDuration(objectUrl).catch(() => null),
    ]);
    URL.revokeObjectURL(objectUrl);
    setUploading(false);
    if (result) {
      onSetVoiceTrack(result.key);
      if (measuredSeconds) applyVoiceTrackDuration(measuredSeconds);
    }
  }

  function handleTrackSelect(key: string) {
    onSetVoiceTrack(key);
    if (key === 'none') return;
    const entry = library.voiceTracks.find((v) => v.key === key);
    if (!entry) return;
    measureAudioDuration(entry.file)
      .then(applyVoiceTrackDuration)
      .catch(() => {
        // Best-effort — if we can't measure it (e.g. a stale/missing file), just leave durations as they are.
      });
  }

  const {
    providers,
    hasApiKey,
    providerId,
    voice,
    speed,
    setProvider,
    setVoice,
    setSpeed,
    generate,
    generating,
    error,
    lastSummary,
    voiceover,
    clear,
  } = useVoiceover();

  const provider = providers.find((p) => p.id === providerId);
  const lineCount = Object.keys(voiceover).length;
  const blockedByMissingKey = Boolean(provider?.requiresApiKey && !hasApiKey);

  return (
    <div className="side-section" style={{ padding: '20px 22px', borderBottom: '1px solid var(--line)' }}>
      <div className="flex items-baseline justify-between mb-3.5">
        <h2 className="display font-semibold text-[14.5px] m-0">Narration</h2>
        {lineCount > 0 && (
          <span className="text-[10.5px] font-bold rounded-full px-2 py-[3px]" style={{ color: 'var(--teal)', background: 'var(--teal-wash)' }}>
            {lineCount} line{lineCount === 1 ? '' : 's'}
          </span>
        )}
      </div>

      {blockedByMissingKey && (
        <div className="text-[11px] rounded-[9px] px-2.5 py-2 mb-3 leading-[1.5]" style={{ background: 'var(--amber-wash)', color: 'var(--amber)' }}>
          No <code className="mono px-1 rounded" style={{ background: 'var(--panel)' }}>OPENAI_API_KEY</code> found (or out of
          quota). Switch to <strong>Free (offline, system voice)</strong> below — no key needed.
        </div>
      )}

      <label style={labelStyle}>Provider</label>
      <select value={providerId} onChange={(e) => setProvider(e.target.value)} className="px-3 py-[7px] rounded-lg text-[12.5px] outline-none mb-3" style={selectStyle}>
        {providers.map((p) => (
          <option key={p.id} value={p.id}>
            {p.label}
          </option>
        ))}
      </select>

      <label style={labelStyle}>Voice</label>
      <select
        value={voice}
        onChange={(e) => setVoice(e.target.value)}
        disabled={(provider?.voices.length ?? 0) <= 1}
        className="px-3 py-[7px] rounded-lg text-[12.5px] outline-none mb-3"
        style={selectStyle}
      >
        {(provider?.voices ?? []).map((v) => (
          <option key={v.id} value={v.id}>
            {v.label}
          </option>
        ))}
      </select>

      <div className="flex gap-3 mb-3">
        <div className="flex-1">
          <label style={labelStyle}>Speed</label>
          <div className="flex items-center gap-2">
            <input type="range" min={0.75} max={1.25} step={0.05} value={speed} onChange={(e) => setSpeed(parseFloat(e.target.value))} className="flex-1" />
            <span className="text-[11px] font-semibold mono min-w-[32px] text-right" style={{ color: 'var(--ink-soft)' }}>
              {speed.toFixed(2)}×
            </span>
          </div>
        </div>
      </div>

      <label style={labelStyle}>🔊 Voice volume</label>
      <div className="flex items-center gap-2 mb-3.5">
        <input
          type="range"
          min={0}
          max={1.5}
          step={0.05}
          value={voiceVolume}
          onChange={(e) => onSetVoiceVolume(parseFloat(e.target.value))}
          className="flex-1"
          title="Mix level for all narration — TTS lines, per-line uploads, and the whole-video voice track"
        />
        <span className="text-[11px] font-semibold mono min-w-[32px] text-right" style={{ color: 'var(--ink-soft)' }}>
          {Math.round(voiceVolume * 100)}%
        </span>
      </div>

      <div className="pt-3.5" style={{ borderTop: '1px dashed var(--line-strong)' }}>
        <label style={labelStyle}>Whole-video voice track</label>
        <select value={voiceTrack} onChange={(e) => handleTrackSelect(e.target.value)} className="px-3 py-[7px] rounded-lg text-[12.5px] outline-none mb-2.5" style={selectStyle}>
          <option value="none">None</option>
          {library.voiceTracks.map((v) => (
            <option key={v.key} value={v.key}>
              {v.label}
            </option>
          ))}
        </select>
        <button
          onClick={() => fileInputRef.current?.click()}
          disabled={uploading}
          className="w-full rounded-[9px] px-3 py-2 text-[12.5px] font-semibold mb-2"
          style={{ background: 'var(--violet-wash)', color: 'var(--violet)', opacity: uploading ? 0.6 : 1 }}
        >
          {uploading ? '⏳ Uploading…' : '⬆ Upload recording'}
        </button>
        <input ref={fileInputRef} type="file" accept="audio/mpeg,audio/wav,audio/ogg,audio/mp4,.mp3,.wav,.ogg,.m4a" onChange={handleTrackUpload} className="hidden" />
        <p className="text-[10.5px] leading-[1.4]" style={{ color: 'var(--ink-faint)' }}>
          One recording, plays once from the start — separate from the per-line narration above.
          Picking or uploading one here scales every scene's duration to fit the whole video to
          its length (each scene keeps its relative pacing). Edit individual scene durations
          afterward if any need more room.
        </p>
      </div>

      {error && (
        <div className="text-[11px] rounded-[8px] px-2.5 py-2 mt-3.5" style={{ background: 'var(--coral-wash)', color: 'var(--coral)' }}>
          {error}
        </div>
      )}

      <div className="mt-3.5 pt-3.5" style={{ borderTop: '1px dashed var(--line-strong)' }}>
        <p className="text-[11px] mb-2.5" style={{ color: 'var(--ink-soft)' }}>
          {generating ? 'Generating…' : lastSummary ?? 'Not generated yet — the video plays silently until you do.'}
        </p>
        <div className="flex items-center gap-2">
          <button
            onClick={() => generate(script)}
            disabled={blockedByMissingKey || generating}
            className="flex-1 rounded-[9px] px-4 py-[9px] text-[13px] font-semibold text-white"
            style={{ background: blockedByMissingKey || generating ? 'var(--ink-faint)' : 'var(--violet)' }}
          >
            {generating ? '⏳ Generating…' : '🎙️ Generate voiceover'}
          </button>
          {lineCount > 0 && (
            <button onClick={clear} className="text-[11.5px] font-semibold flex-shrink-0" style={{ color: 'var(--ink-faint)' }}>
              Clear
            </button>
          )}
        </div>
      </div>
    </div>
  );
}
