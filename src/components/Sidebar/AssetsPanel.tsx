'use client';

import React, { useEffect, useRef, useState } from 'react';
import { useAssetLibrary } from '../../lib/assetLibraryStore';
import { AssetEntry, BackgroundEntry, BUILTIN_MASCOT_POSES, BUILTIN_OBJECTS, BUILTIN_BACKGROUNDS, BUILTIN_MUSIC, BUILTIN_WATERMARKS } from '../../lib/assets';

const TABS = ['Mascot', 'Objects', 'Backgrounds', 'Music', 'Watermark'] as const;
type Tab = (typeof TABS)[number];
const CATEGORY_OF: Record<Tab, 'mascot' | 'objects' | 'backgrounds' | 'music' | 'watermarks'> = {
  Mascot: 'mascot',
  Objects: 'objects',
  Backgrounds: 'backgrounds',
  Music: 'music',
  Watermark: 'watermarks',
};

type WatermarkPosition = 'top-left' | 'top-right' | 'bottom-left' | 'bottom-right' | 'center';
const POSITIONS: { value: WatermarkPosition; label: string }[] = [
  { value: 'top-left', label: '↖ Top left' },
  { value: 'top-right', label: '↗ Top right' },
  { value: 'bottom-left', label: '↙ Bottom left' },
  { value: 'bottom-right', label: '↘ Bottom right' },
  { value: 'center', label: '· Center' },
];

function humanizeFilename(name: string): string {
  const base = name.replace(/\.[a-z0-9]+$/i, '').replace(/[-_]+/g, ' ');
  return base.replace(/\b\w/g, (c) => c.toUpperCase());
}

function probeImageDims(file: File): Promise<{ orientation: 'portrait' | 'landscape' | 'square'; width: number; height: number }> {
  return new Promise((resolve) => {
    const url = URL.createObjectURL(file);
    const img = new Image();
    img.onload = () => {
      URL.revokeObjectURL(url);
      const orientation = img.width === img.height ? 'square' : img.width > img.height ? 'landscape' : 'portrait';
      resolve({ orientation, width: img.width, height: img.height });
    };
    img.onerror = () => {
      URL.revokeObjectURL(url);
      resolve({ orientation: 'portrait', width: 1080, height: 1920 });
    };
    img.src = url;
  });
}

export function AssetsPanel({
  sceneType,
  currentMascot,
  currentObject,
  currentBackground,
  currentMusic,
  currentWatermark,
  watermarkPosition,
  watermarkOpacity,
  watermarkScale,
  onAssignMascot,
  onAssignObject,
  onAssignBackground,
  onAssignMusic,
  onAssignWatermark,
  onSetWatermarkPosition,
  onSetWatermarkOpacity,
  onSetWatermarkScale,
}: {
  sceneType?: string;
  currentMascot?: string;
  currentObject?: string;
  currentBackground?: string;
  currentMusic?: string;
  currentWatermark?: string;
  watermarkPosition: WatermarkPosition;
  watermarkOpacity: number;
  watermarkScale: number;
  onAssignMascot: (key: string) => void;
  onAssignObject: (key: string) => void;
  onAssignBackground: (key: string) => void;
  onAssignMusic: (key: string) => void;
  onAssignWatermark: (key: string) => void;
  onSetWatermarkPosition: (pos: WatermarkPosition) => void;
  onSetWatermarkOpacity: (opacity: number) => void;
  onSetWatermarkScale: (scale: number) => void;
}) {
  const [tab, setTab] = useState<Tab>('Mascot');
  const [query, setQuery] = useState('');
  const [uploading, setUploading] = useState(false);
  const [playingKey, setPlayingKey] = useState<string | null>(null);
  const fileInputRef = useRef<HTMLInputElement>(null);
  const audioRef = useRef<HTMLAudioElement | null>(null);

  const { library, fetchLibrary, uploadAsset, deleteAsset, error } = useAssetLibrary();

  useEffect(() => {
    fetchLibrary();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  useEffect(() => {
    return () => {
      audioRef.current?.pause();
    };
  }, []);

  const isMusicTab = tab === 'Music';
  const isWatermarkTab = tab === 'Watermark';

  const list: (AssetEntry | BackgroundEntry)[] =
    tab === 'Mascot'
      ? library.mascot
      : tab === 'Objects'
      ? library.objects
      : tab === 'Backgrounds'
      ? library.backgrounds
      : tab === 'Music'
      ? library.music
      : library.watermarks;
  const filtered = list.filter((a) => a.label.toLowerCase().includes(query.toLowerCase()));

  const objectDisabled = tab === 'Objects' && sceneType !== 'item';

  function assignId(key: string, design?: string) {
    return tab === 'Backgrounds' && design ? design : key;
  }

  function isActive(key: string, design?: string) {
    const id = assignId(key, design);
    if (tab === 'Mascot') return currentMascot === id;
    if (tab === 'Objects') return currentObject === id;
    if (tab === 'Music') return currentMusic === id;
    if (tab === 'Watermark') return currentWatermark === id;
    return currentBackground === id;
  }

  function handleClick(key: string, design?: string) {
    const id = assignId(key, design);
    if (tab === 'Mascot') onAssignMascot(id);
    else if (tab === 'Music') onAssignMusic(id);
    else if (tab === 'Watermark') onAssignWatermark(id);
    else if (tab === 'Objects') {
      if (objectDisabled) return;
      onAssignObject(id);
    } else onAssignBackground(id);
  }

  function togglePlay(key: string, file: string) {
    if (playingKey === key) {
      audioRef.current?.pause();
      setPlayingKey(null);
      return;
    }
    if (!audioRef.current) audioRef.current = new Audio();
    audioRef.current.src = file;
    audioRef.current.volume = 0.6;
    audioRef.current.play().catch(() => {});
    audioRef.current.onended = () => setPlayingKey(null);
    setPlayingKey(key);
  }

  async function handleFilePicked(e: React.ChangeEvent<HTMLInputElement>) {
    const file = e.target.files?.[0];
    e.target.value = '';
    if (!file) return;

    if (isMusicTab) {
      if (!file.type.includes('audio') && !/\.(mp3|wav|ogg)$/i.test(file.name)) {
        alert('Please upload an MP3, WAV, or OGG file.');
        return;
      }
    } else if (!file.type.includes('png')) {
      alert('Please upload a PNG file.');
      return;
    }

    setUploading(true);
    const label = humanizeFilename(file.name);
    const category = CATEGORY_OF[tab];
    const dims = category === 'backgrounds' ? await probeImageDims(file) : undefined;
    const result = await uploadAsset({
      category,
      file,
      label,
      tags: label.toLowerCase(),
      orientation: dims?.orientation,
      width: dims?.width,
      height: dims?.height,
    });
    setUploading(false);
    if (result) handleClick(result.key);
  }

  async function handleDelete(e: React.MouseEvent, key: string) {
    e.stopPropagation();
    if (!confirm('Remove this uploaded asset?')) return;
    if (playingKey === key) {
      audioRef.current?.pause();
      setPlayingKey(null);
    }
    await deleteAsset(CATEGORY_OF[tab], key);
  }

  // Built-ins ship with a fixed set of keys; anything else came from an upload and can be deleted.
  const BUILTIN_BY_TAB: Record<Tab, { key: string }[]> = {
    Mascot: BUILTIN_MASCOT_POSES,
    Objects: BUILTIN_OBJECTS,
    Backgrounds: BUILTIN_BACKGROUNDS,
    Music: BUILTIN_MUSIC,
    Watermark: BUILTIN_WATERMARKS,
  };
  const builtinKeys = new Set(BUILTIN_BY_TAB[tab].map((a) => a.key));

  return (
    <div className="side-section" style={{ padding: '20px 22px' }}>
      <div className="flex items-baseline justify-between mb-[13px]">
        <h2 className="display font-semibold text-[14.5px] m-0">Assets</h2>
        <span className="text-[11.5px]" style={{ color: 'var(--ink-faint)' }}>
          {filtered.length} items
        </span>
      </div>

      <div className="flex gap-1 rounded-[9px] p-[3px] mb-3 flex-wrap" style={{ background: 'var(--panel-soft)', border: '1px solid var(--line)' }}>
        {TABS.map((tb) => (
          <button
            key={tb}
            onClick={() => setTab(tb)}
            className="flex-1 py-[7px] text-[11px] font-semibold rounded-[7px] whitespace-nowrap px-1.5"
            style={tab === tb ? { background: '#fff', color: 'var(--violet)', boxShadow: '0 1px 2px rgba(33,31,54,0.06)' } : { color: 'var(--ink-faint)' }}
          >
            {tb}
          </button>
        ))}
      </div>

      {objectDisabled && (
        <div className="text-[11px] rounded-[8px] px-2.5 py-2 mb-3" style={{ background: 'var(--amber-wash)', color: 'var(--amber)' }}>
          Select an item scene to assign an object.
        </div>
      )}
      {isMusicTab && (
        <div className="text-[11px] rounded-[8px] px-2.5 py-2 mb-3" style={{ background: 'var(--violet-wash)', color: 'var(--violet)' }}>
          Music is one track for the whole video — clicking here sets it the same as the Music picker above the preview.
        </div>
      )}
      {tab === 'Backgrounds' && (
        <div className="text-[11px] rounded-[8px] px-2.5 py-2 mb-3" style={{ background: 'var(--violet-wash)', color: 'var(--violet)' }}>
          Clicking any size of a design (e.g. any "Colorful path" tile) selects that whole design for the video — it
          keeps picking the right-sized image automatically as you change aspect ratio, same as the Background picker
          above the preview.
        </div>
      )}
      {isWatermarkTab && (
        <div className="text-[11px] rounded-[8px] px-2.5 py-2 mb-3" style={{ background: 'var(--violet-wash)', color: 'var(--violet)' }}>
          One watermark for the whole video, staying on screen throughout. Pick "None" below to remove it.
        </div>
      )}
      {error && (
        <div className="text-[11px] rounded-[8px] px-2.5 py-2 mb-3" style={{ background: 'var(--coral-wash)', color: 'var(--coral)' }}>
          {error}
        </div>
      )}

      <div className="flex items-center gap-2 mb-3">
        <div className="flex-1 flex items-center gap-2 rounded-[9px] px-3 py-2" style={{ border: '1.5px solid var(--line)', background: 'var(--panel-soft)' }}>
          <span style={{ color: 'var(--ink-faint)' }}>🔍</span>
          <input
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            placeholder="Search assets…"
            className="border-none bg-transparent outline-none text-[13px] w-full"
          />
        </div>
        <button
          onClick={() => fileInputRef.current?.click()}
          disabled={uploading}
          className="flex-shrink-0 rounded-[9px] px-3 py-2 text-[12.5px] font-semibold"
          style={{ background: 'var(--violet-wash)', color: 'var(--violet)', opacity: uploading ? 0.6 : 1 }}
        >
          {uploading ? '⏳' : '⬆ Upload'}
        </button>
        <input
          ref={fileInputRef}
          type="file"
          accept={isMusicTab ? 'audio/mpeg,audio/wav,audio/ogg,.mp3,.wav,.ogg' : 'image/png'}
          onChange={handleFilePicked}
          className="hidden"
        />
      </div>

      {isWatermarkTab && (
        <button
          onClick={() => onAssignWatermark('none')}
          className="w-full text-left rounded-[9px] px-3 py-2 mb-2.5 text-[12.5px] font-semibold"
          style={{
            border: !currentWatermark || currentWatermark === 'none' ? '1.5px solid var(--violet)' : '1.5px solid var(--line)',
            background: !currentWatermark || currentWatermark === 'none' ? 'var(--violet-wash)' : 'var(--panel-soft)',
            color: !currentWatermark || currentWatermark === 'none' ? 'var(--violet)' : 'var(--ink-soft)',
          }}
        >
          None — no watermark
        </button>
      )}

      {isMusicTab ? (
        <div className="flex flex-col gap-[7px]">
          {filtered.map((tile) => {
            const active = isActive(tile.key);
            const isCustom = !builtinKeys.has(tile.key);
            const isPlaying = playingKey === tile.key;
            return (
              <div
                key={tile.key}
                className="group flex items-center gap-2.5 px-2.5 py-2 rounded-[10px]"
                style={{ border: active ? '1.5px solid var(--violet)' : '1.5px solid var(--line)', background: active ? 'var(--violet-wash)' : 'var(--panel-soft)' }}
              >
                <button
                  onClick={() => togglePlay(tile.key, tile.file)}
                  className="w-[30px] h-[30px] rounded-full flex items-center justify-center text-[13px] flex-shrink-0 text-white"
                  style={{ background: 'var(--violet)' }}
                  title={isPlaying ? 'Pause' : 'Preview'}
                >
                  {isPlaying ? '⏸' : '▶'}
                </button>
                <button onClick={() => handleClick(tile.key)} className="flex-1 min-w-0 text-left">
                  <div className="text-[12.5px] font-semibold truncate">{tile.label}</div>
                </button>
                {active && (
                  <span className="text-[10px] font-bold rounded-full px-2 py-[3px] flex-shrink-0" style={{ background: 'var(--violet)', color: '#fff' }}>
                    Selected
                  </span>
                )}
                {isCustom && (
                  <button
                    onClick={(e) => handleDelete(e, tile.key)}
                    className="hidden group-hover:flex w-5 h-5 rounded-full text-white text-[11px] items-center justify-center flex-shrink-0"
                    style={{ background: 'var(--coral)' }}
                    title="Remove uploaded track"
                  >
                    ×
                  </button>
                )}
              </div>
            );
          })}
          <button
            onClick={() => fileInputRef.current?.click()}
            disabled={uploading}
            className="rounded-[10px] py-3 flex items-center justify-center gap-1.5 text-[12.5px] font-semibold"
            style={{ border: '1.5px dashed var(--line)', color: 'var(--ink-faint)' }}
          >
            <span>⬆️</span> Upload a track (MP3/WAV/OGG)
          </button>
        </div>
      ) : (
        <div className="grid grid-cols-3 gap-[9px]">
          {filtered.map((tile) => {
            const design = 'design' in tile ? tile.design : undefined;
            const active = isActive(tile.key, design);
            const isCustom = !builtinKeys.has(tile.key);
            return (
              <button
                key={tile.key}
                onClick={() => handleClick(tile.key, design)}
                disabled={objectDisabled}
                className="group aspect-square rounded-xl flex flex-col items-center justify-end relative overflow-hidden p-1"
                style={{
                  border: active ? '2px solid var(--violet)' : '1.5px solid var(--line)',
                  background: 'var(--panel-soft)',
                  opacity: objectDisabled ? 0.45 : 1,
                }}
                title={tile.label}
              >
                {/* eslint-disable-next-line @next/next/no-img-element */}
                <img src={tile.file} alt={tile.label} className="max-w-full max-h-[70%] object-contain" />
                <span
                  className="text-[8px] font-semibold uppercase tracking-wide text-center w-full truncate px-1"
                  style={{ color: 'var(--ink-faint)' }}
                >
                  {tile.label}
                </span>
                {active && (
                  <span
                    className="absolute top-1 right-1 w-4 h-4 rounded-full text-white text-[10px] flex items-center justify-center"
                    style={{ background: 'var(--violet)' }}
                  >
                    ✓
                  </span>
                )}
                {isCustom && (
                  <span
                    onClick={(e) => handleDelete(e, tile.key)}
                    className="hidden group-hover:flex absolute top-1 left-1 w-4 h-4 rounded-full text-white text-[10px] items-center justify-center"
                    style={{ background: 'var(--coral)' }}
                    title="Remove uploaded asset"
                  >
                    ×
                  </span>
                )}
              </button>
            );
          })}
          <button
            onClick={() => fileInputRef.current?.click()}
            disabled={uploading}
            className="aspect-square rounded-xl flex flex-col items-center justify-center gap-1 text-[16px]"
            style={{ border: '1.5px dashed var(--line)', color: 'var(--ink-faint)' }}
          >
            <span>⬆️</span>
            <span className="text-[9px] font-semibold">Upload</span>
          </button>
        </div>
      )}

      {isWatermarkTab && currentWatermark && currentWatermark !== 'none' && (
        <div className="mt-3.5 pt-3.5" style={{ borderTop: '1px dashed var(--line-strong)' }}>
          <span className="block text-[10px] font-bold uppercase tracking-wide mb-2.5" style={{ color: 'var(--ink-faint)' }}>
            Placement
          </span>
          <div className="grid grid-cols-2 gap-1.5 mb-3.5">
            {POSITIONS.map((p) => (
              <button
                key={p.value}
                onClick={() => onSetWatermarkPosition(p.value)}
                className="text-[11.5px] font-semibold rounded-[8px] px-2.5 py-1.5 text-left"
                style={{
                  border: watermarkPosition === p.value ? '1.5px solid var(--violet)' : '1.5px solid var(--line)',
                  background: watermarkPosition === p.value ? 'var(--violet-wash)' : 'var(--panel-soft)',
                  color: watermarkPosition === p.value ? 'var(--violet)' : 'var(--ink-soft)',
                }}
              >
                {p.label}
              </button>
            ))}
          </div>
          <div className="mb-3">
            <label className="text-[11.5px] font-semibold block mb-1.5" style={{ color: 'var(--ink-soft)' }}>
              Opacity
            </label>
            <div className="flex items-center gap-2.5">
              <input
                type="range"
                min={0.2}
                max={1}
                step={0.05}
                value={watermarkOpacity}
                onChange={(e) => onSetWatermarkOpacity(parseFloat(e.target.value))}
                className="flex-1"
              />
              <span className="text-xs font-semibold mono min-w-[36px] text-right" style={{ color: 'var(--ink-soft)' }}>
                {Math.round(watermarkOpacity * 100)}%
              </span>
            </div>
          </div>
          <div>
            <label className="text-[11.5px] font-semibold block mb-1.5" style={{ color: 'var(--ink-soft)' }}>
              Size
            </label>
            <div className="flex items-center gap-2.5">
              <input
                type="range"
                min={0.4}
                max={2.0}
                step={0.05}
                value={watermarkScale}
                onChange={(e) => onSetWatermarkScale(parseFloat(e.target.value))}
                className="flex-1"
              />
              <span className="text-xs font-semibold mono min-w-[36px] text-right" style={{ color: 'var(--ink-soft)' }}>
                {watermarkScale.toFixed(2)}×
              </span>
            </div>
          </div>
        </div>
      )}

      <p className="text-[11px] mt-3 leading-[1.5]" style={{ color: 'var(--ink-faint)' }}>
        Uploads are saved to <code className="mono px-1 rounded" style={{ background: 'var(--panel-soft)' }}>public/{CATEGORY_OF[tab]}</code>{' '}
        and become available immediately — in this preview, in exports, and to anyone else running this project. Hover an
        uploaded tile to remove it.
      </p>
    </div>
  );
}
