'use client';

import React from 'react';
import { AspectPreset } from '../../lib/store';
import { AssetLibrary, backgroundDesignGroups } from '../../lib/assets';

const RATIOS: { w: number; h: number; label: string; shape: [number, number] }[] = [
  { w: 1080, h: 1920, label: '9:16', shape: [10, 17] },
  { w: 1080, h: 1080, label: '1:1', shape: [14, 14] },
  { w: 1080, h: 1350, label: '4:5', shape: [13, 16] },
  { w: 1920, h: 1080, label: '16:9', shape: [17, 10] },
];

const PRESETS: { value: AspectPreset; label: string }[] = [
  { value: '1080x1920', label: 'Reels / TikTok / Shorts' },
  { value: '1080x1080', label: 'Instagram Square' },
  { value: '1080x1350', label: 'Instagram Portrait' },
  { value: '1920x1080', label: 'YouTube Landscape' },
  { value: 'custom', label: 'Custom…' },
];

const selectStyle: React.CSSProperties = {
  border: '1.5px solid var(--line)',
  background: 'var(--panel-soft)',
  width: '100%',
};
const labelStyle: React.CSSProperties = { fontSize: 12, fontWeight: 600, color: 'var(--ink-soft)', marginBottom: 6, display: 'block' };

export function CanvasToolbar({
  width,
  height,
  onSetSize,
  background,
  onSetBackground,
  backgroundLibrary,
  music,
  onSetMusic,
  musicVolume,
  onSetMusicVolume,
  musicLibrary,
  iconStyle,
  onSetIconStyle,
}: {
  width: number;
  height: number;
  onSetSize: (w: number, h: number, preset?: AspectPreset) => void;
  background: string;
  onSetBackground: (key: string) => void;
  backgroundLibrary: AssetLibrary['backgrounds'];
  music: string;
  onSetMusic: (key: string) => void;
  musicVolume: number;
  onSetMusicVolume: (v: number) => void;
  musicLibrary: AssetLibrary['music'];
  iconStyle: 'auto' | 'emoji' | 'image';
  onSetIconStyle: (style: 'auto' | 'emoji' | 'image') => void;
}) {
  const presetValue = (`${width}x${height}` as AspectPreset) in Object.fromEntries(PRESETS.map((p) => [p.value, true]))
    ? (`${width}x${height}` as AspectPreset)
    : 'custom';

  return (
    <>
      <div className="side-section" style={{ padding: '20px 22px', borderBottom: '1px solid var(--line)' }}>
        <h2 className="display font-semibold text-[14.5px] m-0 mb-3.5">Canvas</h2>

        <label style={labelStyle}>Aspect ratio</label>
        <div className="grid grid-cols-4 gap-1.5 rounded-[9px] p-1 mb-3.5" style={{ background: 'var(--panel-soft)', border: '1px solid var(--line)' }}>
          {RATIOS.map((r) => {
            const active = width === r.w && height === r.h;
            return (
              <button
                key={r.label}
                onClick={() => onSetSize(r.w, r.h, `${r.w}x${r.h}` as AspectPreset)}
                className="flex flex-col items-center gap-1 py-1.5 rounded-[7px]"
                style={active ? { background: '#fff', color: 'var(--violet)', boxShadow: '0 1px 2px rgba(33,31,54,0.06)' } : { color: 'var(--ink-soft)' }}
              >
                <div style={{ width: r.shape[0], height: r.shape[1], border: '1.8px solid currentColor', borderRadius: 2 }} />
                <span className="text-[10px] font-bold">{r.label}</span>
              </button>
            );
          })}
        </div>

        <label style={labelStyle}>Size</label>
        <div className="flex items-center gap-1.5 mb-3.5">
          <input
            value={width}
            onChange={(e) => onSetSize(parseInt(e.target.value) || width, height)}
            className="w-0 flex-1 px-2 py-[7px] rounded-lg text-[12.5px] font-semibold mono text-center outline-none"
            style={{ border: '1.5px solid var(--line)', background: 'var(--panel-soft)' }}
          />
          <span className="text-[12px] font-semibold" style={{ color: 'var(--ink-faint)' }}>×</span>
          <input
            value={height}
            onChange={(e) => onSetSize(width, parseInt(e.target.value) || height)}
            className="w-0 flex-1 px-2 py-[7px] rounded-lg text-[12.5px] font-semibold mono text-center outline-none"
            style={{ border: '1.5px solid var(--line)', background: 'var(--panel-soft)' }}
          />
          <span className="text-xs font-semibold flex-shrink-0" style={{ color: 'var(--ink-faint)' }}>px</span>
        </div>

        <label style={labelStyle}>Preset</label>
        <select
          value={presetValue}
          onChange={(e) => {
            const v = e.target.value as AspectPreset;
            if (v === 'custom') return;
            const [wStr, hStr] = v.split('x');
            const w = Number(wStr);
            const h = Number(hStr);
            if (!w || !h) return;
            onSetSize(w, h, v);
          }}
          className="px-3 py-[7px] rounded-lg text-[12.5px] outline-none"
          style={selectStyle}
        >
          {PRESETS.map((p) => (
            <option key={p.value} value={p.value}>
              {p.label}
            </option>
          ))}
        </select>
      </div>

      <div className="side-section" style={{ padding: '20px 22px', borderBottom: '1px solid var(--line)' }}>
        <div className="flex items-baseline justify-between mb-3.5">
          <h2 className="display font-semibold text-[14.5px] m-0">Background</h2>
          <span className="text-[10.5px]" style={{ color: 'var(--ink-faint)' }}>
            whole video
          </span>
        </div>
        <select value={background} onChange={(e) => onSetBackground(e.target.value)} className="px-3 py-[7px] rounded-lg text-[12.5px] outline-none" style={selectStyle}>
          <option value="auto">Auto (best size match)</option>
          <option value="none">None — gradient only</option>
          {backgroundDesignGroups(backgroundLibrary).map((g) => (
            <option key={g.id} value={g.id}>
              {g.label}
            </option>
          ))}
        </select>
        <p className="text-[10.5px] mt-2 leading-[1.4]" style={{ color: 'var(--ink-faint)' }}>
          Auto picks the active template's own placeholder design (right-sized for your aspect
          ratio) if one exists, otherwise the best size match from the whole library. All
          backgrounds here — including the generic ones — are placeholders; swap the files in
          <code className="mono" style={{ fontSize: '10px' }}>
            {' '}
            public/backgrounds/
          </code>{' '}
          for real art whenever you're ready (same filenames, nothing else to change).
        </p>
      </div>

      <div className="side-section" style={{ padding: '20px 22px', borderBottom: '1px solid var(--line)' }}>
        <div className="flex items-baseline justify-between mb-3.5">
          <h2 className="display font-semibold text-[14.5px] m-0">Icon style</h2>
          <span className="text-[10.5px]" style={{ color: 'var(--ink-faint)' }}>
            whole video
          </span>
        </div>
        <div className="flex rounded-[9px] overflow-hidden" style={{ border: '1.5px solid var(--line)' }}>
          {(
            [
              { value: 'auto', label: 'Auto' },
              { value: 'emoji', label: 'Emoji' },
              { value: 'image', label: 'Image' },
            ] as const
          ).map((opt) => (
            <button
              key={opt.value}
              onClick={() => onSetIconStyle(opt.value)}
              className="flex-1 py-2 text-[12.5px] font-semibold"
              style={{
                background: iconStyle === opt.value ? 'var(--violet)' : 'var(--panel-soft)',
                color: iconStyle === opt.value ? '#fff' : 'var(--ink-soft)',
                borderRight: opt.value === 'image' ? 'none' : '1.5px solid var(--line)',
              }}
            >
              {opt.label}
            </button>
          ))}
        </div>
        <p className="text-[10.5px] mt-2 leading-[1.4]" style={{ color: 'var(--ink-faint)' }}>
          Controls every item's emoji across the whole video — quiz options, review recap,
          intro/outro emoji strips, and the item scenes themselves. <b>Auto</b> keeps each
          scene's usual look (item scenes already prefer a matching image; everywhere else
          shows the plain emoji). <b>Image</b> substitutes a PNG everywhere one matches,
          falling back to the emoji only if there's truly no match. <b>Emoji</b> always shows
          the plain glyph, everywhere, even in item scenes.
        </p>
      </div>

      <div className="side-section" style={{ padding: '20px 22px', borderBottom: '1px solid var(--line)' }}>
        <div className="flex items-baseline justify-between mb-3.5">
          <h2 className="display font-semibold text-[14.5px] m-0">Music</h2>
          <span className="text-[10.5px]" style={{ color: 'var(--ink-faint)' }}>
            whole video
          </span>
        </div>
        <select value={music} onChange={(e) => onSetMusic(e.target.value)} className="px-3 py-[7px] rounded-lg text-[12.5px] outline-none mb-3" style={selectStyle}>
          <option value="none">None</option>
          {musicLibrary.map((m) => (
            <option key={m.key} value={m.key}>
              {m.label}
            </option>
          ))}
        </select>
        {music !== 'none' && (
          <>
            <label style={labelStyle}>🔊 Volume</label>
            <div className="flex items-center gap-2.5">
              <input
                type="range"
                min={0}
                max={1}
                step={0.05}
                value={musicVolume}
                onChange={(e) => onSetMusicVolume(parseFloat(e.target.value))}
                className="flex-1"
              />
              <span className="text-xs font-semibold mono min-w-[36px] text-right" style={{ color: 'var(--ink-soft)' }}>
                {Math.round(musicVolume * 100)}%
              </span>
            </div>
          </>
        )}
      </div>
    </>
  );
}
