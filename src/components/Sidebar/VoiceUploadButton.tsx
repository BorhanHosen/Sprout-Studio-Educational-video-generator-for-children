'use client';

import React, { useRef, useState } from 'react';
import { useVoiceover } from '../../lib/voiceoverStore';

export function VoiceUploadButton({ sceneIndex, lineKey }: { sceneIndex: number; lineKey: string }) {
  const fileInputRef = useRef<HTMLInputElement>(null);
  const [uploading, setUploading] = useState(false);
  const uploadLine = useVoiceover((s) => s.uploadLine);
  const clearLine = useVoiceover((s) => s.clearLine);
  const hasCustom = useVoiceover((s) => Boolean(s.voiceover[`${sceneIndex}:${lineKey}`]));
  const measuredSeconds = useVoiceover((s) => s.lineDurations[`${sceneIndex}:${lineKey}`]);

  async function handleFile(e: React.ChangeEvent<HTMLInputElement>) {
    const file = e.target.files?.[0];
    e.target.value = '';
    if (!file) return;
    setUploading(true);
    await uploadLine(sceneIndex, lineKey, file); // also measures duration + auto-sizes the scene, see voiceoverStore.uploadLine
    setUploading(false);
  }

  return (
    <span className="inline-flex items-center gap-1">
      <button
        type="button"
        onClick={() => fileInputRef.current?.click()}
        disabled={uploading}
        className="inline-flex items-center gap-1 text-[10.5px] font-semibold rounded-full px-2.5 py-1"
        style={{
          background: hasCustom ? 'var(--violet-wash)' : 'var(--panel)',
          color: 'var(--violet)',
          border: '1px solid var(--line)',
          opacity: uploading ? 0.6 : 1,
        }}
        title="Upload your own recorded voice for this line (used instead of generated narration). Scene duration adjusts automatically to fit it."
      >
        {uploading ? '⏳ Uploading…' : hasCustom ? '🎙️ Replace voice' : '⬆ Upload voice'}
      </button>
      {hasCustom && measuredSeconds != null && (
        <span className="text-[10px] mono" style={{ color: 'var(--ink-faint)' }} title="Measured length of this uploaded audio — scene duration was auto-adjusted to fit it">
          {measuredSeconds.toFixed(1)}s
        </span>
      )}
      {hasCustom && (
        <button
          type="button"
          onClick={() => clearLine(sceneIndex, lineKey)}
          className="text-[10.5px]"
          style={{ color: 'var(--ink-faint)' }}
          title="Remove uploaded voice for this line"
        >
          ✕
        </button>
      )}
      <input ref={fileInputRef} type="file" accept="audio/mpeg,audio/wav,audio/ogg,audio/mp4,.mp3,.wav,.ogg,.m4a" onChange={handleFile} className="hidden" />
    </span>
  );
}
