'use client';

import React, { useState } from 'react';

const selectStyle: React.CSSProperties = { border: '1.5px solid var(--line)', background: 'var(--panel-soft)', width: '100%' };
const labelStyle: React.CSSProperties = { fontSize: 12, fontWeight: 600, color: 'var(--ink-soft)', marginBottom: 6, display: 'block' };

export function SettingsRow({
  fps,
  onFpsChange,
  onExport,
  exporting,
  onExportAudio,
  exportingAudio,
}: {
  fps: number;
  onFpsChange: (fps: number) => void;
  onExport: () => void;
  exporting: boolean;
  onExportAudio: (format: 'mp3' | 'wav') => void;
  exportingAudio: 'mp3' | 'wav' | null;
}) {
  const [quality, setQuality] = useState('High');

  return (
    <div className="side-section" style={{ padding: '20px 22px' }}>
      <h2 className="display font-semibold text-[14.5px] m-0 mb-3.5">Export</h2>

      <div className="flex gap-3 mb-3.5">
        <div className="flex-1">
          <label style={labelStyle}>FPS</label>
          <select value={fps} onChange={(e) => onFpsChange(parseInt(e.target.value))} className="px-3 py-[7px] rounded-lg text-[12.5px] outline-none" style={selectStyle}>
            <option value={24}>24</option>
            <option value={30}>30</option>
            <option value={60}>60</option>
          </select>
        </div>
        <div className="flex-1">
          <label style={labelStyle}>Quality</label>
          <select value={quality} onChange={(e) => setQuality(e.target.value)} className="px-3 py-[7px] rounded-lg text-[12.5px] outline-none" style={selectStyle}>
            <option>Draft</option>
            <option>High</option>
            <option>Max</option>
          </select>
        </div>
      </div>

      <button
        onClick={onExport}
        disabled={exporting}
        className="w-full rounded-[9px] px-4 py-[10px] text-[13.5px] font-semibold text-white flex items-center justify-center gap-1.5"
        style={{ background: exporting ? 'var(--ink-faint)' : 'var(--violet)' }}
      >
        {exporting ? '⏳ Rendering…' : '⬇ Export MP4'}
      </button>

      <div className="mt-2.5 pt-2.5" style={{ borderTop: '1px dashed var(--line-strong)' }}>
        <label style={labelStyle}>Export audio only</label>
        <p className="text-[10.5px] mb-2 leading-[1.4]" style={{ color: 'var(--ink-faint)' }}>
          Just the mixed narration + music track — no video — as a standalone file.
        </p>
        <div className="flex gap-2">
          <button
            onClick={() => onExportAudio('mp3')}
            disabled={exportingAudio !== null}
            className="flex-1 rounded-[9px] px-3 py-2 text-[12.5px] font-semibold"
            style={{
              background: exportingAudio ? 'var(--panel-soft)' : 'var(--violet-wash)',
              color: exportingAudio ? 'var(--ink-faint)' : 'var(--violet)',
            }}
          >
            {exportingAudio === 'mp3' ? '⏳ Rendering…' : '⬇ MP3'}
          </button>
          <button
            onClick={() => onExportAudio('wav')}
            disabled={exportingAudio !== null}
            className="flex-1 rounded-[9px] px-3 py-2 text-[12.5px] font-semibold"
            style={{
              background: exportingAudio ? 'var(--panel-soft)' : 'var(--violet-wash)',
              color: exportingAudio ? 'var(--ink-faint)' : 'var(--violet)',
            }}
          >
            {exportingAudio === 'wav' ? '⏳ Rendering…' : '⬇ WAV'}
          </button>
        </div>
      </div>
    </div>
  );
}
