'use client';

import React, { useEffect, useRef, useState } from 'react';
import { Scene } from '../../types/scene';
import { templateOf } from '../../types/template';
import { itemVoiceLine } from '../../lib/sceneBuilders';
import { useAssetLibrary } from '../../lib/assetLibraryStore';

import { SpeakButton } from './SpeakButton';
import { VoiceUploadButton } from './VoiceUploadButton';
import { AssetLibrary, backgroundDesignGroups } from '../../lib/assets';
import { introBeats, outroBeats, subscribeBeats } from '../../lib/tts/scriptText';
import { resolveAnswerElement, resolveItemElement, resolveQuizElement, resolveReviewElement } from '../../lib/resolveAssets';
import {
  AnswerElementKey,
  AnswerScene as AnswerSceneData,
  ItemElementKey,
  ItemScene as ItemSceneData,
  QuizElementKey,
  QuizScene as QuizSceneData,
  ReviewElementKey,
  ReviewScene as ReviewSceneData,
} from '../../types/scene';

const SWATCHES = ['#F0616B', '#F2A93B', '#17A398', '#3AA0E8', '#6C5CE7', '#5FB85A', '#5B6480'];

function humanizeFilename(name: string): string {
  const base = name.replace(/\.[a-z0-9]+$/i, '').replace(/[-_]+/g, ' ');
  return base.replace(/\b\w/g, (c) => c.toUpperCase());
}

function ChannelLogoUploader({ value, onChange }: { value?: string; onChange: (patch: Record<string, unknown>) => void }) {
  const { library, uploadAsset } = useAssetLibrary();
  const fileInputRef = useRef<HTMLInputElement>(null);
  const [uploading, setUploading] = useState(false);
  const current = value && value !== 'none' ? library.channelLogos.find((l) => l.key === value) : undefined;

  async function handleFile(e: React.ChangeEvent<HTMLInputElement>) {
    const file = e.target.files?.[0];
    e.target.value = '';
    if (!file) return;
    if (!file.type.includes('png')) {
      alert('Please upload a PNG file (ideally square, transparent background).');
      return;
    }
    setUploading(true);
    const label = humanizeFilename(file.name);
    const result = await uploadAsset({ category: 'channelLogos', file, label, tags: label.toLowerCase() });
    setUploading(false);
    if (result) onChange({ channelLogo: result.key });
  }

  return (
    <div className="flex items-center gap-2 mt-2">
      {current ? (
        <>
          {/* eslint-disable-next-line @next/next/no-img-element */}
          <img
            src={current.file}
            alt={current.label}
            className="w-9 h-9 rounded-full object-cover flex-shrink-0"
            style={{ border: '1.5px solid var(--line)', background: '#fff' }}
          />
          <span className="text-[11.5px] font-semibold flex-1 truncate" style={{ color: 'var(--ink-soft)' }}>
            {current.label}
          </span>
          <button
            onClick={() => fileInputRef.current?.click()}
            disabled={uploading}
            className="text-[11px] font-semibold px-2.5 py-1.5 rounded-[7px] flex-shrink-0"
            style={{ border: '1.5px solid var(--line)', color: 'var(--ink-soft)' }}
          >
            {uploading ? 'Uploading…' : 'Change'}
          </button>
          <button
            onClick={() => onChange({ channelLogo: 'none' })}
            className="text-[11px] font-semibold px-2.5 py-1.5 rounded-[7px] flex-shrink-0"
            style={{ border: '1.5px solid var(--line)', color: 'var(--coral)' }}
          >
            Remove
          </button>
        </>
      ) : (
        <button
          onClick={() => fileInputRef.current?.click()}
          disabled={uploading}
          className="text-[11.5px] font-semibold px-3 py-2 rounded-[8px] flex items-center gap-1.5 w-full justify-center"
          style={{ border: '1.5px dashed var(--line)', color: 'var(--ink-faint)' }}
        >
          <span>⬆️</span> {uploading ? 'Uploading…' : 'Upload channel logo (PNG)'}
        </button>
      )}
      <input ref={fileInputRef} type="file" accept="image/png" onChange={handleFile} className="hidden" />
    </div>
  );
}

const VISUALS_CLIPBOARD_KEY = 'sprout-studio:visualsClipboard';

type VisualsClipboardData = {
  mascotPose?: string;
  mascotScale?: number;
  mascotSide?: string;
  mascotX?: number;
  mascotY?: number;
  background?: string;
  objectAsset?: string;
  contentX?: number;
  contentY?: number;
  contentScale?: number;
  accentX?: number;
  accentY?: number;
  accentScale?: number;
  elements?: Record<string, { x?: number; y?: number; scale?: number }>;
};

function readVisualsClipboard(): VisualsClipboardData | null {
  if (typeof window === 'undefined') return null;
  try {
    const raw = window.localStorage.getItem(VISUALS_CLIPBOARD_KEY);
    return raw ? (JSON.parse(raw) as VisualsClipboardData) : null;
  } catch {
    return null;
  }
}

function writeVisualsClipboard(data: VisualsClipboardData) {
  if (typeof window === 'undefined') return;
  try {
    window.localStorage.setItem(VISUALS_CLIPBOARD_KEY, JSON.stringify(data));
  } catch {
    // ignore — clipboard is a convenience, not critical
  }
}

/** Copy/paste for the entire Visuals panel — mascot pose/size/position,
 * content position/size, accent position/size, background, and (for item
 * scenes) the object image — so a look nudged just right on one scene can
 * be dropped onto every other scene instead of redoing every slider one by
 * one. Positions/scales are plain numbers with the same meaning everywhere,
 * so they carry over between different scene types even though each has
 * its own default; asset choices (mascot pose, background, object image)
 * only apply where the target scene actually has a matching option.
 * Persisted in localStorage (not the video JSON) so it survives switching
 * scenes and even reloading the page, but never gets exported with the
 * project. */
function VisualsClipboardButtons({
  mascotPose,
  mascotScale,
  mascotSide,
  mascotX,
  mascotY,
  background,
  objectAsset,
  showObject,
  contentX,
  contentY,
  contentScale,
  accentX,
  accentY,
  accentScale,
  elements,
  hasElements,
  onChange,
}: {
  mascotPose?: string;
  mascotScale: number;
  mascotSide: string;
  mascotX: number;
  mascotY: number;
  background?: string;
  objectAsset?: string;
  showObject: boolean;
  contentX: number;
  contentY: number;
  contentScale: number;
  accentX?: number;
  accentY?: number;
  accentScale?: number;
  elements?: Record<string, { x?: number; y?: number; scale?: number }>;
  hasElements: boolean;
  onChange: (patch: Record<string, unknown>) => void;
}) {
  const [hasClipboard, setHasClipboard] = useState(false);
  const [flash, setFlash] = useState<'copied' | 'pasted' | null>(null);

  useEffect(() => {
    setHasClipboard(readVisualsClipboard() !== null);
  }, []);

  useEffect(() => {
    if (!flash) return;
    const timer = setTimeout(() => setFlash(null), 1400);
    return () => clearTimeout(timer);
  }, [flash]);

  function handleCopy() {
    writeVisualsClipboard({
      mascotPose,
      mascotScale,
      mascotSide,
      mascotX,
      mascotY,
      background,
      objectAsset: showObject ? objectAsset : undefined,
      contentX,
      contentY,
      contentScale,
      accentX,
      accentY,
      accentScale,
      elements,
    });
    setHasClipboard(true);
    setFlash('copied');
  }

  function handlePaste() {
    const data = readVisualsClipboard();
    if (!data) return;
    onChange({
      mascotPose: data.mascotPose,
      mascotScale: data.mascotScale,
      mascotSide: data.mascotSide,
      mascotX: data.mascotX,
      mascotY: data.mascotY,
      background: data.background,
      contentX: data.contentX,
      contentY: data.contentY,
      contentScale: data.contentScale,
      // Only overwrite fields the target scene actually has, so pasting
      // onto a scene type without an object/accent/elements (or from one)
      // just leaves that part alone instead of writing stray fields.
      ...(showObject && data.objectAsset != null ? { objectAsset: data.objectAsset } : {}),
      ...(hasElements && data.elements != null ? { elements: data.elements } : {}),
      ...(accentX != null && data.accentX != null ? { accentX: data.accentX } : {}),
      ...(accentY != null && data.accentY != null ? { accentY: data.accentY } : {}),
      ...(accentScale != null && data.accentScale != null ? { accentScale: data.accentScale } : {}),
    });
    setFlash('pasted');
  }

  return (
    <div className="flex items-center gap-2 mb-3">
      <button
        onClick={handleCopy}
        className="flex-1 py-2 rounded-[9px] text-[12px] font-semibold"
        style={{ border: '1.5px solid var(--line)', background: 'var(--panel-soft)', color: 'var(--ink-soft)' }}
      >
        📋 Copy visuals
      </button>
      <button
        onClick={handlePaste}
        disabled={!hasClipboard}
        className="flex-1 py-2 rounded-[9px] text-[12px] font-semibold"
        style={{
          border: '1.5px solid var(--line)',
          background: hasClipboard ? 'var(--violet)' : 'var(--panel-soft)',
          color: hasClipboard ? '#fff' : 'var(--ink-faint)',
          cursor: hasClipboard ? 'pointer' : 'not-allowed',
        }}
      >
        📥 Paste visuals
      </button>
      {flash && (
        <span className="text-[10.5px] font-semibold flex-shrink-0" style={{ color: 'var(--violet)' }}>
          {flash === 'copied' ? 'Copied!' : 'Pasted!'}
        </span>
      )}
    </div>
  );
}

function MascotPositionPad({
  x,
  y,
  onChange,
}: {
  x: number;
  y: number;
  onChange: (x: number, y: number) => void;
}) {
  const padRef = useRef<HTMLDivElement>(null);
  const [dragging, setDragging] = useState(false);

  function setFromPointer(clientX: number, clientY: number) {
    const el = padRef.current;
    if (!el) return;
    const rect = el.getBoundingClientRect();
    const nx = ((clientX - rect.left) / rect.width) * 100;
    const ny = ((clientY - rect.top) / rect.height) * 100;
    onChange(Math.round(Math.min(100, Math.max(0, nx))), Math.round(Math.min(100, Math.max(0, ny))));
  }

  return (
    <div
      ref={padRef}
      onPointerDown={(e) => {
        setDragging(true);
        (e.target as Element).setPointerCapture?.(e.pointerId);
        setFromPointer(e.clientX, e.clientY);
      }}
      onPointerMove={(e) => {
        if (dragging) setFromPointer(e.clientX, e.clientY);
      }}
      onPointerUp={() => setDragging(false)}
      className="relative w-full mb-2.5 rounded-[10px] cursor-crosshair select-none"
      style={{
        aspectRatio: '9 / 16',
        maxHeight: 160,
        margin: '0 auto 10px',
        background: 'linear-gradient(180deg, var(--panel-soft), var(--line))',
        border: '1.5px solid var(--line)',
      }}
    >
      <div
        className="absolute rounded-full"
        style={{
          left: `${x}%`,
          top: `${y}%`,
          width: 16,
          height: 16,
          transform: 'translate(-50%, -50%)',
          background: 'var(--violet)',
          border: '2px solid #fff',
          boxShadow: '0 2px 6px rgba(33,31,54,0.35)',
        }}
      />
    </div>
  );
}

function BeatOverrideRow({
  beatKey,
  currentSeconds,
  beatDurations,
  beatMascotPoses,
  onChange,
  library,
  selectStyle,
}: {
  beatKey: string;
  currentSeconds: number;
  beatDurations?: Partial<Record<string, number>>;
  beatMascotPoses?: Partial<Record<string, string>>;
  onChange: (patch: Record<string, unknown>) => void;
  library: AssetLibrary;
  selectStyle: React.CSSProperties;
}) {
  const pinnedValue = beatDurations?.[beatKey];
  const isPinned = typeof pinnedValue === 'number' && pinnedValue > 0;
  const mascotOverride = beatMascotPoses?.[beatKey] ?? 'auto';

  function setDuration(v: number | undefined) {
    const next = { ...(beatDurations ?? {}) };
    if (v == null) delete next[beatKey];
    else next[beatKey] = v;
    onChange({ beatDurations: next });
  }

  function setMascot(v: string) {
    const next = { ...(beatMascotPoses ?? {}) };
    if (v === 'auto') delete next[beatKey];
    else next[beatKey] = v;
    onChange({ beatMascotPoses: next });
  }

  return (
    <div className="flex items-center gap-2 mt-1.5">
      <label
        className="flex items-center gap-1 flex-shrink-0 text-[10.5px] font-semibold cursor-pointer"
        style={{ color: isPinned ? 'var(--ink-soft)' : 'var(--ink-faint)' }}
        title="Pin this beat's exact on-screen time instead of splitting it automatically by word count"
      >
        <input
          type="checkbox"
          checked={isPinned}
          onChange={(e) => setDuration(e.target.checked ? Math.round(currentSeconds * 10) / 10 : undefined)}
        />
        Pin
      </label>
      <input
        type="number"
        min={0.2}
        step={0.1}
        disabled={!isPinned}
        value={isPinned ? (pinnedValue as number) : Math.round(currentSeconds * 10) / 10}
        onChange={(e) => {
          const v = parseFloat(e.target.value);
          if (Number.isFinite(v) && v > 0) setDuration(v);
        }}
        className="text-[11px] font-semibold mono text-right flex-shrink-0"
        style={{
          width: 48,
          border: '1.5px solid var(--line)',
          borderRadius: 6,
          padding: '3px 4px',
          background: isPinned ? 'var(--panel-soft)' : 'var(--line)',
          color: 'var(--ink-soft)',
        }}
      />
      <span className="text-[10.5px] font-semibold flex-shrink-0" style={{ color: 'var(--ink-faint)' }}>
        s
      </span>
      <select
        style={{ ...selectStyle, flex: 1, padding: '5px 8px', fontSize: 11.5 }}
        value={mascotOverride}
        onChange={(e) => setMascot(e.target.value)}
      >
        <option value="auto">Mascot: auto</option>
        <option value="none">Mascot: none</option>
        {library.mascot.map((m) => (
          <option key={m.key} value={m.key}>
            Mascot: {m.label}
          </option>
        ))}
      </select>
    </div>
  );
}

function VisualsBlock({
  mascotPose,
  mascotScale,
  mascotSide,
  mascotX,
  mascotY,
  background,
  objectAsset,
  showObject,
  showContentSection = true,
  contentX,
  contentY,
  contentDefaultX,
  contentDefaultY,
  contentLabel,
  contentHint,
  contentScale,
  contentScaleLabel,
  accentX,
  accentY,
  accentDefaultX,
  accentDefaultY,
  accentLabel,
  accentHint,
  accentScale,
  accentScaleLabel,
  elements,
  hasElements = false,
  onChange,
  selectStyle,
  labelStyle,
  library,
}: {
  mascotPose?: string;
  mascotScale?: number;
  mascotSide?: string;
  mascotX?: number;
  mascotY?: number;
  background?: string;
  objectAsset?: string;
  showObject: boolean;
  // Item scenes now control their pieces individually via
  // ItemElementsSection instead of one shared content block — set this to
  // false to hide the (otherwise dead) generic content position/size
  // controls for those scenes.
  showContentSection?: boolean;
  contentX?: number;
  contentY?: number;
  contentDefaultX: number;
  contentDefaultY: number;
  contentLabel: string;
  contentHint: string;
  contentScale?: number;
  contentScaleLabel: string;
  // Per-element overrides (item/quiz/answer/review each have their own
  // element set) — included here only so the copy/paste clipboard can
  // capture them too. VisualsBlock itself doesn't render controls for
  // these; the *ElementsSection components do. hasElements is the signal
  // for whether the *current* scene type supports elements at all (needed
  // separately from `elements`, since a scene with no overrides yet still
  // has `elements` undefined but should still be eligible to paste onto).
  elements?: Record<string, { x?: number; y?: number; scale?: number }>;
  hasElements?: boolean;
  // Accent position is optional — only intro/outro/subscribe scenes have a
  // top accent graphic (logo/emoji/subscribe button), so accentLabel is the
  // signal for whether to render that section at all.
  accentX?: number;
  accentY?: number;
  accentDefaultX?: number;
  accentDefaultY?: number;
  accentLabel?: string;
  accentHint?: string;
  accentScale?: number;
  accentScaleLabel?: string;
  onChange: (patch: Record<string, unknown>) => void;
  selectStyle: React.CSSProperties;
  labelStyle: React.CSSProperties;
  library: AssetLibrary;
}) {
  const isCustom = mascotSide === 'custom';
  const x = mascotX ?? 50;
  const y = mascotY ?? 80;
  const cx = contentX ?? contentDefaultX;
  const cy = contentY ?? contentDefaultY;
  const cScale = contentScale ?? 1.0;
  const hasAccent = accentLabel != null;
  const ax = accentX ?? accentDefaultX ?? 50;
  const ay = accentY ?? accentDefaultY ?? 14;
  const aScale = accentScale ?? 1.0;
  return (
    <div className="mt-1 pt-3.5" style={{ borderTop: '1px dashed var(--line-strong)' }}>
      <span className="block text-[10px] font-bold uppercase tracking-wide mb-2.5" style={{ color: 'var(--ink-faint)' }}>
        Visuals
      </span>
      <VisualsClipboardButtons
        mascotPose={mascotPose}
        mascotScale={mascotScale ?? 1.0}
        mascotSide={mascotSide ?? 'auto'}
        mascotX={x}
        mascotY={y}
        background={background}
        objectAsset={objectAsset}
        showObject={showObject}
        contentX={cx}
        contentY={cy}
        contentScale={cScale}
        accentX={hasAccent ? ax : undefined}
        accentY={hasAccent ? ay : undefined}
        accentScale={hasAccent ? aScale : undefined}
        elements={elements}
        hasElements={hasElements}
        onChange={onChange}
      />
      <div className="mb-[15px]">
        <label style={labelStyle}>Mascot pose</label>
        <select style={selectStyle} value={mascotPose ?? 'auto'} onChange={(e) => onChange({ mascotPose: e.target.value })}>
          <option value="auto">Auto (best match)</option>
          <option value="none">None</option>
          {library.mascot.map((m) => (
            <option key={m.key} value={m.key}>
              {m.label}
            </option>
          ))}
        </select>
      </div>
      <div className="mb-[15px]">
        <label style={labelStyle}>Mascot position</label>
        <div className="flex rounded-[9px] overflow-hidden" style={{ border: '1.5px solid var(--line)' }}>
          {(['auto', 'left', 'center', 'right', 'custom'] as const).map((opt) => (
            <button
              key={opt}
              onClick={() =>
                onChange(
                  opt === 'custom' && (mascotX == null || mascotY == null)
                    ? { mascotSide: opt, mascotX: x, mascotY: y }
                    : { mascotSide: opt }
                )
              }
              className="flex-1 py-2 text-[12.5px] font-semibold capitalize"
              style={{
                background: (mascotSide ?? 'auto') === opt ? 'var(--violet)' : 'var(--panel-soft)',
                color: (mascotSide ?? 'auto') === opt ? '#fff' : 'var(--ink-soft)',
                borderRight: opt === 'custom' ? 'none' : '1.5px solid var(--line)',
              }}
            >
              {opt}
            </button>
          ))}
        </div>
        {isCustom && (
          <div className="mt-2.5">
            <MascotPositionPad x={x} y={y} onChange={(nx, ny) => onChange({ mascotX: nx, mascotY: ny })} />
            <div className="flex items-center gap-2.5 mb-2">
              <span className="text-[11px] font-semibold w-14 flex-shrink-0" style={{ color: 'var(--ink-faint)' }}>
                Horizontal
              </span>
              <input
                type="range"
                min={0}
                max={100}
                step={1}
                value={x}
                onChange={(e) => onChange({ mascotX: parseFloat(e.target.value) })}
                className="flex-1"
              />
              <span className="text-xs font-semibold mono min-w-[32px] text-right" style={{ color: 'var(--ink-soft)' }}>
                {Math.round(x)}%
              </span>
            </div>
            <div className="flex items-center gap-2.5">
              <span className="text-[11px] font-semibold w-14 flex-shrink-0" style={{ color: 'var(--ink-faint)' }}>
                Vertical
              </span>
              <input
                type="range"
                min={0}
                max={100}
                step={1}
                value={y}
                onChange={(e) => onChange({ mascotY: parseFloat(e.target.value) })}
                className="flex-1"
              />
              <span className="text-xs font-semibold mono min-w-[32px] text-right" style={{ color: 'var(--ink-soft)' }}>
                {Math.round(y)}%
              </span>
            </div>
            <p className="text-[10.5px] mt-1.5 leading-[1.4]" style={{ color: 'var(--ink-faint)' }}>
              Drag the dot above or use the sliders — 0% is the left/top edge, 100% is the right/bottom edge.
            </p>
          </div>
        )}
      </div>
      <div className="mb-[15px]">
        <label style={labelStyle}>Mascot size</label>
        <div className="flex items-center gap-2.5">
          <input
            type="range"
            min={0.4}
            max={3.0}
            step={0.05}
            value={mascotScale ?? 2.0}
            onChange={(e) => onChange({ mascotScale: parseFloat(e.target.value) })}
            className="flex-1"
          />
          <span className="text-xs font-semibold mono min-w-[36px] text-right" style={{ color: 'var(--ink-soft)' }}>
            {(mascotScale ?? 1.0).toFixed(2)}×
          </span>
        </div>
        <p className="text-[10.5px] mt-1 leading-[1.4]" style={{ color: 'var(--ink-faint)' }}>
          The base size already adapts to the canvas's aspect ratio — this is a manual multiplier on top of that.
        </p>
      </div>
      {showObject && (
        <div className="mb-[15px]">
          <label style={labelStyle}>Object image</label>
          <select style={selectStyle} value={objectAsset ?? 'auto'} onChange={(e) => onChange({ objectAsset: e.target.value })}>
            <option value="auto">Auto (best match)</option>
            <option value="none">None — use emoji</option>
            {library.objects.map((o) => (
              <option key={o.key} value={o.key}>
                {o.label}
              </option>
            ))}
          </select>
        </div>
      )}
      {showContentSection && (
        <div className="mb-[15px]">
          <div className="flex items-center justify-between mb-1.5">
            <label style={{ ...labelStyle, marginBottom: 0 }}>{contentLabel}</label>
            {(contentX != null || contentY != null) && (
              <button
                onClick={() => onChange({ contentX: undefined, contentY: undefined })}
                className="text-[10.5px] font-semibold"
                style={{ color: 'var(--violet)' }}
              >
                Reset to default
              </button>
            )}
          </div>
          <p className="text-[10.5px] mb-2 leading-[1.4]" style={{ color: 'var(--ink-faint)' }}>
            {contentHint}
          </p>
          <MascotPositionPad x={cx} y={cy} onChange={(nx, ny) => onChange({ contentX: nx, contentY: ny })} />
          <div className="flex items-center gap-2.5 mb-2">
            <span className="text-[11px] font-semibold w-14 flex-shrink-0" style={{ color: 'var(--ink-faint)' }}>
              Horizontal
            </span>
            <input
              type="range"
              min={0}
              max={100}
              step={1}
              value={cx}
              onChange={(e) => onChange({ contentX: parseFloat(e.target.value) })}
              className="flex-1"
            />
            <span className="text-xs font-semibold mono min-w-[32px] text-right" style={{ color: 'var(--ink-soft)' }}>
              {Math.round(cx)}%
            </span>
          </div>
          <div className="flex items-center gap-2.5">
            <span className="text-[11px] font-semibold w-14 flex-shrink-0" style={{ color: 'var(--ink-faint)' }}>
              Vertical
            </span>
            <input
              type="range"
              min={0}
              max={100}
              step={1}
              value={cy}
              onChange={(e) => onChange({ contentY: parseFloat(e.target.value) })}
              className="flex-1"
            />
            <span className="text-xs font-semibold mono min-w-[32px] text-right" style={{ color: 'var(--ink-soft)' }}>
              {Math.round(cy)}%
            </span>
          </div>
        </div>
      )}
      {showContentSection && (
        <div className="mb-[15px]">
          <label style={labelStyle}>{contentScaleLabel}</label>
          <div className="flex items-center gap-2.5">
            <input
              type="range"
              min={0.4}
              max={2.0}
              step={0.05}
              value={contentScale ?? 1.0}
              onChange={(e) => onChange({ contentScale: parseFloat(e.target.value) })}
              className="flex-1"
            />
            <span className="text-xs font-semibold mono min-w-[36px] text-right" style={{ color: 'var(--ink-soft)' }}>
              {(contentScale ?? 1.0).toFixed(2)}×
            </span>
          </div>
        </div>
      )}
      {hasAccent && (
        <div className="mb-[15px]">
          <div className="flex items-center justify-between mb-1.5">
            <label style={{ ...labelStyle, marginBottom: 0 }}>{accentLabel}</label>
            {(accentX != null || accentY != null) && (
              <button
                onClick={() => onChange({ accentX: undefined, accentY: undefined })}
                className="text-[10.5px] font-semibold"
                style={{ color: 'var(--violet)' }}
              >
                Reset to default
              </button>
            )}
          </div>
          {accentHint && (
            <p className="text-[10.5px] mb-2 leading-[1.4]" style={{ color: 'var(--ink-faint)' }}>
              {accentHint}
            </p>
          )}
          <MascotPositionPad x={ax} y={ay} onChange={(nx, ny) => onChange({ accentX: nx, accentY: ny })} />
          <div className="flex items-center gap-2.5 mb-2">
            <span className="text-[11px] font-semibold w-14 flex-shrink-0" style={{ color: 'var(--ink-faint)' }}>
              Horizontal
            </span>
            <input
              type="range"
              min={0}
              max={100}
              step={1}
              value={ax}
              onChange={(e) => onChange({ accentX: parseFloat(e.target.value) })}
              className="flex-1"
            />
            <span className="text-xs font-semibold mono min-w-[32px] text-right" style={{ color: 'var(--ink-soft)' }}>
              {Math.round(ax)}%
            </span>
          </div>
          <div className="flex items-center gap-2.5">
            <span className="text-[11px] font-semibold w-14 flex-shrink-0" style={{ color: 'var(--ink-faint)' }}>
              Vertical
            </span>
            <input
              type="range"
              min={0}
              max={100}
              step={1}
              value={ay}
              onChange={(e) => onChange({ accentY: parseFloat(e.target.value) })}
              className="flex-1"
            />
            <span className="text-xs font-semibold mono min-w-[32px] text-right" style={{ color: 'var(--ink-soft)' }}>
              {Math.round(ay)}%
            </span>
          </div>
        </div>
      )}
      {hasAccent && (
        <div className="mb-[15px]">
          <label style={labelStyle}>{accentScaleLabel}</label>
          <div className="flex items-center gap-2.5">
            <input
              type="range"
              min={0.4}
              max={2.0}
              step={0.05}
              value={accentScale ?? 1.0}
              onChange={(e) => onChange({ accentScale: parseFloat(e.target.value) })}
              className="flex-1"
            />
            <span className="text-xs font-semibold mono min-w-[36px] text-right" style={{ color: 'var(--ink-soft)' }}>
              {(accentScale ?? 1.0).toFixed(2)}×
            </span>
          </div>
        </div>
      )}
      <div>
        <label style={labelStyle}>Background</label>
        <select style={selectStyle} value={background ?? 'auto'} onChange={(e) => onChange({ background: e.target.value })}>
          <option value="auto">Auto (use whole-video background)</option>
          <option value="none">None — gradient only, this scene only</option>
          {backgroundDesignGroups(library.backgrounds).map((g) => (
            <option key={g.id} value={g.id}>
              {g.label}
            </option>
          ))}
        </select>
      </div>
    </div>
  );
}

function ItemElementPanel({
  title,
  hint,
  x,
  y,
  scale,
  isOverridden,
  onChangePosition,
  onChangeScale,
  onReset,
}: {
  title: string;
  hint?: string;
  x: number;
  y: number;
  scale: number;
  isOverridden: boolean;
  onChangePosition: (x: number, y: number) => void;
  onChangeScale: (scale: number) => void;
  onReset: () => void;
}) {
  const [expanded, setExpanded] = useState(false);
  return (
    <div className="mb-2 rounded-[10px] overflow-hidden" style={{ border: '1.5px solid var(--line)' }}>
      <button
        onClick={() => setExpanded((e) => !e)}
        className="w-full flex items-center justify-between px-3 py-2.5"
        style={{ background: 'var(--panel-soft)' }}
      >
        <span className="text-[12.5px] font-semibold" style={{ color: 'var(--ink)' }}>
          {title}
        </span>
        <div className="flex items-center gap-2">
          {isOverridden && (
            <span className="text-[10px] font-bold uppercase tracking-wide" style={{ color: 'var(--violet)' }}>
              Custom
            </span>
          )}
          <span className="text-[11px]" style={{ color: 'var(--ink-faint)' }}>
            {expanded ? '▲' : '▼'}
          </span>
        </div>
      </button>
      {expanded && (
        <div className="px-3 pt-3 pb-3">
          {hint && (
            <p className="text-[10.5px] mb-2 leading-[1.4]" style={{ color: 'var(--ink-faint)' }}>
              {hint}
            </p>
          )}
          <MascotPositionPad x={x} y={y} onChange={onChangePosition} />
          <div className="flex items-center gap-2.5 mb-2">
            <span className="text-[11px] font-semibold w-14 flex-shrink-0" style={{ color: 'var(--ink-faint)' }}>
              Horizontal
            </span>
            <input
              type="range"
              min={0}
              max={100}
              step={1}
              value={x}
              onChange={(e) => onChangePosition(parseFloat(e.target.value), y)}
              className="flex-1"
            />
            <span className="text-xs font-semibold mono min-w-[32px] text-right" style={{ color: 'var(--ink-soft)' }}>
              {Math.round(x)}%
            </span>
          </div>
          <div className="flex items-center gap-2.5 mb-3">
            <span className="text-[11px] font-semibold w-14 flex-shrink-0" style={{ color: 'var(--ink-faint)' }}>
              Vertical
            </span>
            <input
              type="range"
              min={0}
              max={100}
              step={1}
              value={y}
              onChange={(e) => onChangePosition(x, parseFloat(e.target.value))}
              className="flex-1"
            />
            <span className="text-xs font-semibold mono min-w-[32px] text-right" style={{ color: 'var(--ink-soft)' }}>
              {Math.round(y)}%
            </span>
          </div>
          <div className="flex items-center gap-2.5 mb-2.5">
            <span className="text-[11px] font-semibold w-14 flex-shrink-0" style={{ color: 'var(--ink-faint)' }}>
              Size
            </span>
            <input
              type="range"
              min={0.3}
              max={2.5}
              step={0.05}
              value={scale}
              onChange={(e) => onChangeScale(parseFloat(e.target.value))}
              className="flex-1"
            />
            <span className="text-xs font-semibold mono min-w-[36px] text-right" style={{ color: 'var(--ink-soft)' }}>
              {scale.toFixed(2)}×
            </span>
          </div>
          {isOverridden && (
            <button onClick={onReset} className="text-[10.5px] font-semibold" style={{ color: 'var(--violet)' }}>
              Reset to default
            </button>
          )}
        </div>
      )}
    </div>
  );
}

/** Generic per-element position + size editor, shared by every scene type
 * that has independently movable/resizable pieces (item/quiz/answer/
 * review). Each piece gets its own collapsible ItemElementPanel; moving or
 * resizing one never touches the others, so the "gap" between any two is
 * just the distance the user puts between them. */
function ElementsSection<K extends string>({
  elements,
  resolve,
  defs,
  onChange,
  labelStyle,
  sectionLabel,
  sectionHint,
}: {
  elements: Partial<Record<K, { x?: number; y?: number; scale?: number }>> | undefined;
  resolve: (key: K) => { x: number; y: number; scale: number };
  defs: Array<{ key: K; title: string; hint?: string }>;
  onChange: (patch: Record<string, unknown>) => void;
  labelStyle: React.CSSProperties;
  sectionLabel: string;
  sectionHint: string;
}) {
  const els: Partial<Record<K, { x?: number; y?: number; scale?: number }>> = elements ?? {};

  function updateElement(key: K, patch: { x?: number; y?: number; scale?: number }) {
    onChange({ elements: { ...els, [key]: { ...els[key], ...patch } } });
  }

  function resetElement(key: K) {
    const next = { ...els };
    delete next[key];
    onChange({ elements: next });
  }

  function isOverridden(key: K): boolean {
    const o = els[key];
    return !!o && (o.x != null || o.y != null || o.scale != null);
  }

  return (
    <div className="mb-[15px]">
      <label style={labelStyle}>{sectionLabel}</label>
      <p className="text-[10.5px] mb-2.5 leading-[1.4]" style={{ color: 'var(--ink-faint)' }}>
        {sectionHint}
      </p>
      {defs.map((d) => {
        const resolved = resolve(d.key);
        return (
          <ItemElementPanel
            key={d.key}
            title={d.title}
            hint={d.hint}
            x={resolved.x}
            y={resolved.y}
            scale={resolved.scale}
            isOverridden={isOverridden(d.key)}
            onChangePosition={(nx, ny) => updateElement(d.key, { x: nx, y: ny })}
            onChangeScale={(s) => updateElement(d.key, { scale: s })}
            onReset={() => resetElement(d.key)}
          />
        );
      })}
    </div>
  );
}

/** Per-element position + size for the item scene — the object, label,
 * extra line, prompt, and praise each move and resize independently now,
 * instead of sharing one block. Solves "resizing the object also resizes
 * the text" and "can't control the gap between them": since every piece has
 * its own x/y, the gap between any two is just the distance the user puts
 * between them. */
function ItemElementsSection({
  scene,
  onChange,
  labelStyle,
}: {
  scene: ItemSceneData;
  onChange: (patch: Record<string, unknown>) => void;
  labelStyle: React.CSSProperties;
}) {
  const defs: Array<{ key: ItemElementKey; title: string; hint?: string }> = [
    { key: 'object', title: 'Object' },
    { key: 'label', title: 'Label (the name pill)' },
    {
      key: 'extra',
      title: 'Extra line',
      hint: scene.extra ? undefined : 'Empty right now — add an extra line above to see it move.',
    },
    { key: 'prompt', title: 'Prompt' },
    { key: 'praise', title: 'Praise' },
  ];

  return (
    <ElementsSection
      elements={scene.elements}
      resolve={(key) => resolveItemElement(scene, key)}
      defs={defs}
      onChange={onChange}
      labelStyle={labelStyle}
      sectionLabel="Elements — position &amp; size"
      sectionHint="Each piece below moves and resizes on its own — shrink the object without shrinking the text, and set the gap between any two pieces just by dragging them apart."
    />
  );
}

/** Same per-element system as ItemElementsSection, for the quiz scene: the
 * intro line, the question, the whole options grid (as one group, since the
 * cards are a uniform grid), and the prompt. */
function QuizElementsSection({
  scene,
  onChange,
  labelStyle,
}: {
  scene: QuizSceneData;
  onChange: (patch: Record<string, unknown>) => void;
  labelStyle: React.CSSProperties;
}) {
  const defs: Array<{ key: QuizElementKey; title: string; hint?: string }> = [
    { key: 'intro', title: 'Intro line' },
    { key: 'question', title: 'Question' },
    { key: 'options', title: 'Options grid', hint: 'Moves and resizes all the answer cards together, as one group.' },
    { key: 'prompt', title: 'Prompt' },
  ];

  return (
    <ElementsSection
      elements={scene.elements}
      resolve={(key) => resolveQuizElement(scene, key)}
      defs={defs}
      onChange={onChange}
      labelStyle={labelStyle}
      sectionLabel="Elements — position &amp; size"
      sectionHint="Each piece below moves and resizes on its own — set the gap between any two just by dragging them apart."
    />
  );
}

/** Same per-element system as ItemElementsSection, for the answer scene:
 * the lead-in line, the whole answer card (badge + icon + text move
 * together as one bordered unit), and the praise line. */
function AnswerElementsSection({
  scene,
  onChange,
  labelStyle,
}: {
  scene: AnswerSceneData;
  onChange: (patch: Record<string, unknown>) => void;
  labelStyle: React.CSSProperties;
}) {
  const defs: Array<{ key: AnswerElementKey; title: string; hint?: string }> = [
    { key: 'leadIn', title: 'Lead-in line' },
    { key: 'card', title: 'Answer card', hint: 'Moves and resizes the badge, icon, and answer text together, as one bordered unit.' },
    { key: 'praise', title: 'Praise' },
  ];

  return (
    <ElementsSection
      elements={scene.elements}
      resolve={(key) => resolveAnswerElement(scene, key)}
      defs={defs}
      onChange={onChange}
      labelStyle={labelStyle}
      sectionLabel="Elements — position &amp; size"
      sectionHint="Each piece below moves and resizes on its own — set the gap between any two just by dragging them apart."
    />
  );
}

/** Same per-element system as ItemElementsSection, for the review scene:
 * the intro line, and the cycling item/closing slot (icon+name and the
 * closing message share one slot, since they're never shown at once). The
 * bottom "collected items" strip always stays anchored — it's not part of
 * this. */
function ReviewElementsSection({
  scene,
  onChange,
  labelStyle,
}: {
  scene: ReviewSceneData;
  onChange: (patch: Record<string, unknown>) => void;
  labelStyle: React.CSSProperties;
}) {
  const defs: Array<{ key: ReviewElementKey; title: string; hint?: string }> = [
    { key: 'intro', title: 'Intro line' },
    { key: 'item', title: 'Item', hint: 'The revealed icon+name and the closing message share this slot, since only one shows at a time.' },
    { key: 'name', title: 'Name' },
  ];

  return (
    <ElementsSection
      elements={scene.elements}
      resolve={(key) => resolveReviewElement(scene, key)}
      defs={defs}
      onChange={onChange}
      labelStyle={labelStyle}
      sectionLabel="Elements — position &amp; size"
      sectionHint="Each piece below moves and resizes on its own — set the gap between any two just by dragging them apart. The collected-items strip along the bottom always stays put."
    />
  );
}

export function SceneFields({
  scene,
  activeTemplate,
  itemCount,
  itemIndex,
  onChange,
  library,
  sceneIndex,
}: {
  scene: Scene;
  activeTemplate: string;
  itemCount: number;
  itemIndex: number;
  onChange: (patch: Record<string, unknown>) => void;
  library: AssetLibrary;
  sceneIndex: number;
}) {
  const t = templateOf(activeTemplate);

  const labelStyle: React.CSSProperties = { fontSize: 12, fontWeight: 600, color: 'var(--ink-soft)', marginBottom: 6, display: 'block' };
  const inputStyle: React.CSSProperties = {
    width: '100%',
    padding: '9px 12px',
    border: '1.5px solid var(--line)',
    borderRadius: 9,
    fontSize: 13.5,
    color: 'var(--ink)',
    background: 'var(--panel-soft)',
    outline: 'none',
  };

  function Field({ label, children }: { label: string; children: React.ReactNode }) {
    return (
      <div className="mb-[15px]">
        <label style={labelStyle}>{label}</label>
        {children}
      </div>
    );
  }

  function Badge({ color, bg, children }: { color: string; bg: string; children: React.ReactNode }) {
    return (
      <span
        className="inline-flex items-center gap-1.5 text-[11px] font-bold uppercase tracking-wide px-2.5 py-1 rounded-full mb-3.5"
        style={{ background: bg, color }}
      >
        <span className="w-1.5 h-1.5 rounded-full" style={{ background: 'currentColor' }} />
        {children}
      </span>
    );
  }

  function DurationField({ value }: { value: number }) {
    // Slider covers the common range; a small number input next to it
    // handles the long tail (e.g. a slow voice recording auto-sized this
    // scene to 90+ seconds — see adjustSceneDurationForVoice in lib/store.ts)
    // without the slider's max clamping what you can actually set.
    const sliderMax = Math.max(15, Math.ceil(value / 5) * 5);
    return (
      <div className="flex-1">
        <label style={labelStyle}>Duration</label>
        <div className="flex items-center gap-2.5">
          <input
            type="range"
            min={1}
            max={sliderMax}
            step={0.5}
            value={value}
            onChange={(e) => onChange({ duration: parseFloat(e.target.value) })}
            className="flex-1"
          />
          <input
            type="number"
            min={1}
            step={0.5}
            value={value}
            onChange={(e) => {
              const v = parseFloat(e.target.value);
              if (Number.isFinite(v) && v > 0) onChange({ duration: v });
            }}
            className="text-xs font-semibold mono text-right"
            style={{ width: 52, border: '1.5px solid var(--line)', borderRadius: 6, padding: '3px 4px', background: 'var(--panel-soft)', color: 'var(--ink-soft)' }}
          />
          <span className="text-xs font-semibold" style={{ color: 'var(--ink-faint)' }}>
            s
          </span>
        </div>
      </div>
    );
  }

  function VisualsFor(props: {
    showObject?: boolean;
    showContentSection?: boolean;
    objectAsset?: string;
    contentX?: number;
    contentY?: number;
    contentDefaultX: number;
    contentDefaultY: number;
    contentLabel: string;
    contentHint: string;
    contentScaleLabel: string;
    accentX?: number;
    accentY?: number;
    accentDefaultX?: number;
    accentDefaultY?: number;
    accentLabel?: string;
    accentHint?: string;
    accentScaleLabel?: string;
  }) {
    return (
      <VisualsBlock
        mascotPose={scene.mascotPose}
        mascotScale={scene.mascotScale}
        mascotSide={scene.mascotSide}
        mascotX={scene.mascotX}
        mascotY={scene.mascotY}
        background={scene.background}
        objectAsset={props.objectAsset}
        showObject={props.showObject ?? false}
        showContentSection={props.showContentSection ?? true}
        contentX={props.contentX}
        contentY={props.contentY}
        contentDefaultX={props.contentDefaultX}
        contentDefaultY={props.contentDefaultY}
        contentLabel={props.contentLabel}
        contentHint={props.contentHint}
        contentScale={scene.contentScale}
        contentScaleLabel={props.contentScaleLabel}
        accentX={props.accentX}
        accentY={props.accentY}
        accentDefaultX={props.accentDefaultX}
        accentDefaultY={props.accentDefaultY}
        accentLabel={props.accentLabel}
        accentHint={props.accentHint}
        accentScale={scene.accentScale}
        accentScaleLabel={props.accentScaleLabel}
        elements={
          scene.type === 'item' || scene.type === 'quiz' || scene.type === 'answer' || scene.type === 'review'
            ? scene.elements
            : undefined
        }
        hasElements={scene.type === 'item' || scene.type === 'quiz' || scene.type === 'answer' || scene.type === 'review'}
        onChange={onChange}
        selectStyle={inputStyle}
        labelStyle={labelStyle}
        library={library}
      />
    );
  }

  if (scene.type === 'intro') {
    function BeatLabel({ children, lineKey, text }: { children: React.ReactNode; lineKey: string; text: string }) {
      return (
        <div className="flex items-center justify-between mb-1.5">
          <label style={{ ...labelStyle, marginBottom: 0 }}>{children}</label>
          <div className="flex items-center gap-1.5">
            <SpeakButton text={text} />
            <VoiceUploadButton sceneIndex={sceneIndex} lineKey={lineKey} />
          </div>
        </div>
      );
    }
    const introBeatList = introBeats(scene);
    const introSecondsFor = (key: string) => introBeatList.find((b) => b.key === key)?.durationSeconds ?? 0;
    return (
      <div>
        <div className="flex items-center justify-between mb-3.5">
          <Badge color="var(--slate)" bg="var(--slate-wash)">Intro scene</Badge>
        </div>
        <p className="text-[11px] mb-[15px] leading-[1.4]" style={{ color: 'var(--ink-faint)' }}>
          Plays as 4 beats — mascot pose and caption change with each one: greeting, channel welcome, topic, then the
          call to action. Each beat's on-screen time is split by word count by default — pin a beat's own duration or
          mascot below to override that for just this beat.
        </p>
        <div className="mb-[15px]">
          <BeatLabel lineKey="greeting" text={`${scene.greeting} ${scene.hostIntro}`.trim()}>
            Beat 1 · Greeting
          </BeatLabel>
          <div className="flex gap-2">
            <input
              style={inputStyle}
              placeholder="Hello, friends!"
              value={scene.greeting}
              onChange={(e) => onChange({ greeting: e.target.value })}
            />
            <input
              style={inputStyle}
              placeholder="I'm Baby Boo!"
              value={scene.hostIntro}
              onChange={(e) => onChange({ hostIntro: e.target.value })}
            />
          </div>
          <BeatOverrideRow
            beatKey="greeting"
            currentSeconds={introSecondsFor('greeting')}
            beatDurations={scene.beatDurations}
            beatMascotPoses={scene.beatMascotPoses}
            onChange={onChange}
            library={library}
            selectStyle={inputStyle}
          />
        </div>
        <div className="mb-[15px]">
          <BeatLabel lineKey="channelWelcome" text={scene.channelWelcome ?? ''}>
            Beat 2 · Channel welcome
          </BeatLabel>
          <div className="flex gap-2">
            <input
              style={{ ...inputStyle, flex: 2 }}
              placeholder="Welcome to Cute Baby TV!"
              value={scene.channelWelcome ?? ''}
              onChange={(e) => onChange({ channelWelcome: e.target.value })}
            />
            <input
              style={{ ...inputStyle, flex: 1 }}
              placeholder="Cute Baby TV"
              value={scene.channelName ?? ''}
              onChange={(e) => onChange({ channelName: e.target.value })}
            />
          </div>
          <p className="text-[10.5px] mt-1 leading-[1.4]" style={{ color: 'var(--ink-faint)' }}>
            Left: spoken line. Right: short badge label shown next to the mascot. Leave the spoken line blank to skip
            this beat entirely.
          </p>
          <ChannelLogoUploader value={scene.channelLogo} onChange={onChange} />
          <BeatOverrideRow
            beatKey="channelWelcome"
            currentSeconds={introSecondsFor('channelWelcome')}
            beatDurations={scene.beatDurations}
            beatMascotPoses={scene.beatMascotPoses}
            onChange={onChange}
            library={library}
            selectStyle={inputStyle}
          />
        </div>
        <div className="mb-[15px]">
          <BeatLabel lineKey="topic" text={scene.topic}>
            Beat 3 · Topic
          </BeatLabel>
          <input style={inputStyle} value={scene.topic} onChange={(e) => onChange({ topic: e.target.value })} />
          <BeatOverrideRow
            beatKey="topic"
            currentSeconds={introSecondsFor('topic')}
            beatDurations={scene.beatDurations}
            beatMascotPoses={scene.beatMascotPoses}
            onChange={onChange}
            library={library}
            selectStyle={inputStyle}
          />
        </div>
        <div className="mb-[15px]">
          <BeatLabel lineKey="callToAction" text={scene.callToAction}>
            Beat 4 · Call to action
          </BeatLabel>
          <input style={inputStyle} value={scene.callToAction} onChange={(e) => onChange({ callToAction: e.target.value })} />
          <BeatOverrideRow
            beatKey="callToAction"
            currentSeconds={introSecondsFor('callToAction')}
            beatDurations={scene.beatDurations}
            beatMascotPoses={scene.beatMascotPoses}
            onChange={onChange}
            library={library}
            selectStyle={inputStyle}
          />
        </div>
        <div className="flex gap-2.5 mb-[15px]">
          <div className="flex-1">
            <label style={labelStyle}>Emoji above mascot (Beat 3)</label>
            <input style={inputStyle} value={scene.emojis} onChange={(e) => onChange({ emojis: e.target.value })} />
          </div>
          <DurationField value={scene.duration} />
        </div>
        {VisualsFor({
          contentX: scene.contentX,
          contentY: scene.contentY,
          contentDefaultX: 50,
          contentDefaultY: 91,
          contentLabel: 'Caption position',
          contentHint: 'Moves the speech-bubble caption showing the current beat\u2019s line.',
          contentScaleLabel: 'Caption size',
          accentX: scene.accentX,
          accentY: scene.accentY,
          accentDefaultX: scene.mascotSide === 'left' ? 21 : scene.mascotSide === 'right' ? 79 : 50,
          accentDefaultY: 14,
          accentLabel: 'Logo / emoji position',
          accentHint: 'Moves the channel-logo badge (Beat 2) and the topic emoji (Beat 3) — they share one position since only one shows at a time.',
          accentScaleLabel: 'Logo / emoji size',
        })}
      </div>
    );
  }

  if (scene.type === 'item') {
    return (
      <div>
        <Badge color={scene.color} bg={`${scene.color}22`}>
          Item scene · {itemIndex}/{itemCount}
        </Badge>
        <div className="flex gap-2 mb-[15px] items-end">
          <div className="flex-1">
            <label style={labelStyle}>{t.itemLabel}</label>
            <input style={inputStyle} value={scene.name} onChange={(e) => onChange({ name: e.target.value })} />
          </div>
          <div style={{ flex: '0 0 84px' }}>
            <label style={labelStyle}>Article</label>
            <select
              style={inputStyle}
              value={scene.article}
              disabled={scene.plural}
              onChange={(e) => onChange({ article: e.target.value as '' | 'a' | 'an' })}
            >
              <option value="">—</option>
              <option value="a">a</option>
              <option value="an">an</option>
            </select>
          </div>
          <div style={{ flex: '0 0 78px' }}>
            <label style={labelStyle}>Plural</label>
            <label className="flex items-center gap-1.5 text-[11px] font-semibold cursor-pointer h-[38px]" style={{ color: 'var(--ink-soft)' }}>
              <input type="checkbox" checked={scene.plural ?? false} onChange={(e) => onChange({ plural: e.target.checked })} />
              These are
            </label>
          </div>
        </div>

        <Field label={t.extraLabel}>
          <input style={inputStyle} value={scene.extra} placeholder={t.extraPh} onChange={(e) => onChange({ extra: e.target.value })} />
        </Field>

        <div className="flex gap-2.5 mb-[15px]">
          <Field label="Prompt question">
            <input style={inputStyle} value={scene.prompt} onChange={(e) => onChange({ prompt: e.target.value })} />
          </Field>
          <Field label="Praise">
            <input style={inputStyle} value={scene.praise} onChange={(e) => onChange({ praise: e.target.value })} />
          </Field>
        </div>

        <div className="flex gap-2.5 mb-[15px]">
          <div>
            <label style={labelStyle}>Repeat count</label>
            <div className="flex items-center border rounded-[9px] overflow-hidden w-fit" style={{ border: '1.5px solid var(--line)', background: 'var(--panel-soft)' }}>
              <button className="w-[30px] h-[34px] text-[15px]" style={{ color: 'var(--ink-soft)' }} onClick={() => onChange({ repeat: Math.max(1, scene.repeat - 1) })}>
                –
              </button>
              <span className="w-10 text-center text-[13.5px] font-semibold mono">{scene.repeat}</span>
              <button className="w-[30px] h-[34px] text-[15px]" style={{ color: 'var(--ink-soft)' }} onClick={() => onChange({ repeat: Math.min(6, scene.repeat + 1) })}>
                +
              </button>
            </div>
          </div>
          <DurationField value={scene.duration} />
        </div>

        <Field label="Accent color">
          <div className="flex gap-2">
            {SWATCHES.map((c) => (
              <button
                key={c}
                onClick={() => onChange({ color: c })}
                className="w-[26px] h-[26px] rounded-[8px] relative"
                style={{ background: c, border: scene.color === c ? '2px solid var(--ink)' : '2px solid transparent' }}
              >
                {scene.color === c && <span className="absolute inset-0 flex items-center justify-center text-white text-xs font-bold">✓</span>}
              </button>
            ))}
          </div>
        </Field>

        <Field label="Emoji">
          <input style={inputStyle} value={scene.emoji} onChange={(e) => onChange({ emoji: e.target.value })} />
        </Field>

        <div className="text-[11.5px] rounded-[9px] p-2.5 leading-[1.5]" style={{ background: 'var(--panel-soft)', border: '1px dashed var(--line-strong)', color: 'var(--ink-soft)' }}>
          <div className="flex items-center justify-between mb-1">
            <span className="text-[10px] font-bold uppercase tracking-wide" style={{ color: 'var(--ink-faint)' }}>
              Voice line preview
            </span>
            <div className="flex items-center gap-1.5">
              <SpeakButton text={itemVoiceLine(scene)} />
              <VoiceUploadButton sceneIndex={sceneIndex} lineKey="main" />
            </div>
          </div>
          {itemVoiceLine(scene)}
        </div>
        {VisualsFor({
          showObject: true,
          showContentSection: false,
          objectAsset: scene.objectAsset,
          contentDefaultX: 60,
          contentDefaultY: 30,
          contentLabel: 'Object position',
          contentHint: '',
          contentScaleLabel: 'Object size',
        })}
        <ItemElementsSection scene={scene} onChange={onChange} labelStyle={labelStyle} />
      </div>
    );
  }

  if (scene.type === 'quiz') {
    return (
      <div>
        <div className="flex items-center justify-between mb-3.5 flex-wrap gap-y-1.5">
          <Badge color="var(--coral)" bg="var(--coral-wash)">Quiz scene</Badge>
          <div className="flex items-center gap-1.5">
            <SpeakButton text={`${scene.intro} ${scene.question} ${scene.prompt}`} />
            <VoiceUploadButton sceneIndex={sceneIndex} lineKey="main" />
          </div>
        </div>
        <p className="text-[11px] mb-[15px] leading-[1.4]" style={{ color: 'var(--ink-faint)' }}>
          No reveal here — the answer is a separate Answer scene right after this one, so nothing's spoiled.
        </p>
        <Field label="Game intro">
          <input style={inputStyle} value={scene.intro} onChange={(e) => onChange({ intro: e.target.value })} />
        </Field>
        <Field label="Question">
          <input style={inputStyle} value={scene.question} onChange={(e) => onChange({ question: e.target.value })} />
        </Field>
        <label style={labelStyle}>Answer options</label>
        <div className="grid grid-cols-2 gap-2 mb-[15px]">
          {scene.options.map((opt, i) => {
            const isCorrect = opt.label === scene.correct;
            return (
              <div
                key={opt.label}
                className="rounded-[11px] p-2.5"
                style={{ border: `1.5px solid ${isCorrect ? 'var(--teal)' : 'var(--line)'}`, background: isCorrect ? 'var(--teal-wash)' : 'var(--panel-soft)' }}
              >
                <div className="flex items-center gap-1.5 mb-[7px]">
                  <span
                    className="w-[18px] h-[18px] rounded-[5px] text-white text-[10px] font-bold flex items-center justify-center flex-shrink-0"
                    style={{ background: isCorrect ? 'var(--teal)' : 'var(--violet)' }}
                  >
                    {opt.label}
                  </span>
                  <input
                    className="w-8 flex-shrink-0 text-center text-[13px] rounded px-1 py-1"
                    style={{ border: '1px solid var(--line)', background: 'var(--panel)' }}
                    value={opt.emoji}
                    onChange={(e) => {
                      const options = scene.options.slice();
                      options[i] = { ...opt, emoji: e.target.value };
                      onChange({ options });
                    }}
                  />
                  <input
                    className="flex-1 min-w-0 text-[11.5px] rounded px-2 py-1.5"
                    style={{ border: '1px solid var(--line)', background: 'var(--panel)' }}
                    value={opt.text}
                    onChange={(e) => {
                      const options = scene.options.slice();
                      options[i] = { ...opt, text: e.target.value };
                      onChange({ options });
                    }}
                  />
                </div>
                <label className="flex items-center gap-1.5 text-[9.5px] font-semibold cursor-pointer" style={{ color: isCorrect ? 'var(--teal)' : 'var(--ink-faint)' }}>
                  <input type="radio" name="correct" checked={isCorrect} onChange={() => onChange({ correct: opt.label })} />
                  Correct answer
                </label>
              </div>
            );
          })}
        </div>
        <div className="flex gap-2.5 mb-[15px]">
          <Field label="Thinking prompt">
            <input style={inputStyle} value={scene.prompt} onChange={(e) => onChange({ prompt: e.target.value })} />
          </Field>
          <DurationField value={scene.duration} />
        </div>
        {VisualsFor({
          showContentSection: false,
          contentDefaultX: 50,
          contentDefaultY: 50,
          contentLabel: '',
          contentHint: '',
          contentScaleLabel: '',
        })}
        <QuizElementsSection scene={scene} onChange={onChange} labelStyle={labelStyle} />
      </div>
    );
  }

  if (scene.type === 'answer') {
    return (
      <div>
        <div className="flex items-center justify-between mb-3.5">
          <Badge color="var(--teal)" bg="var(--teal-wash)">Answer scene</Badge>
          <div className="flex items-center gap-1.5">
            <SpeakButton text={`${scene.leadIn} ${scene.correctLabel}! ${scene.praise}`} />
            <VoiceUploadButton sceneIndex={sceneIndex} lineKey="main" />
          </div>
        </div>
        <p className="text-[11px] mb-[15px] leading-[1.4]" style={{ color: 'var(--ink-faint)' }}>
          Reveals the answer with a highlight + confetti. Defaults come from the preceding Quiz scene's correct
          option, but you can override any of these independently.
        </p>
        <Field label="Lead-in line">
          <input style={inputStyle} value={scene.leadIn} onChange={(e) => onChange({ leadIn: e.target.value })} />
        </Field>
        <div className="flex gap-2 mb-[15px] items-end">
          <div style={{ flex: '0 0 70px' }}>
            <label style={labelStyle}>Label</label>
            <input style={inputStyle} value={scene.correctLabel} onChange={(e) => onChange({ correctLabel: e.target.value })} />
          </div>
          <div style={{ flex: '0 0 70px' }}>
            <label style={labelStyle}>Emoji</label>
            <input style={inputStyle} value={scene.correctEmoji} onChange={(e) => onChange({ correctEmoji: e.target.value })} />
          </div>
          <div className="flex-1">
            <label style={labelStyle}>Answer text</label>
            <input style={inputStyle} value={scene.correctText} onChange={(e) => onChange({ correctText: e.target.value })} />
          </div>
        </div>
        <div className="flex gap-2.5 mb-[15px]">
          <Field label="Praise">
            <input style={inputStyle} value={scene.praise} onChange={(e) => onChange({ praise: e.target.value })} />
          </Field>
          <DurationField value={scene.duration} />
        </div>
        {VisualsFor({
          showContentSection: false,
          contentDefaultX: 50,
          contentDefaultY: 50,
          contentLabel: '',
          contentHint: '',
          contentScaleLabel: '',
        })}
        <AnswerElementsSection scene={scene} onChange={onChange} labelStyle={labelStyle} />
      </div>
    );
  }

  if (scene.type === 'review') {
    return (
      <div>
        <div className="flex items-center justify-between mb-3.5">
          <Badge color="var(--violet)" bg="var(--violet-wash)">Review scene</Badge>
          <div className="flex items-center gap-1.5">
            <SpeakButton text={`${scene.intro} ${scene.items.map((i) => i.name + '!').join(' ')} ${scene.closing}`} />
            <VoiceUploadButton sceneIndex={sceneIndex} lineKey="main" />
          </div>
        </div>
        <p className="text-[11px] mb-[15px] leading-[1.4]" style={{ color: 'var(--ink-faint)' }}>
          Rapid recap — flashes through each item below in sequence, evenly across the scene's duration.
        </p>
        <Field label="Intro line">
          <input style={inputStyle} value={scene.intro} onChange={(e) => onChange({ intro: e.target.value })} />
        </Field>
        <label style={labelStyle}>Items to flash through ({scene.items.length})</label>
        <div className="flex flex-col gap-1.5 mb-[15px]">
          {scene.items.map((item, i) => (
            <div key={i} className="flex items-center gap-1.5">
              <input
                className="w-11 flex-shrink-0 text-center text-[13px] rounded-[8px] px-1 py-1.5"
                style={{ border: '1.5px solid var(--line)', background: 'var(--panel-soft)' }}
                value={item.emoji}
                onChange={(e) => {
                  const items = scene.items.slice();
                  items[i] = { ...item, emoji: e.target.value };
                  onChange({ items });
                }}
              />
              <input
                className="flex-1 min-w-0 text-[12.5px] rounded-[8px] px-2.5 py-1.5"
                style={{ border: '1.5px solid var(--line)', background: 'var(--panel-soft)' }}
                value={item.name}
                onChange={(e) => {
                  const items = scene.items.slice();
                  items[i] = { ...item, name: e.target.value };
                  onChange({ items });
                }}
              />
              <button
                onClick={() => onChange({ items: scene.items.filter((_, idx) => idx !== i) })}
                className="w-6 h-6 flex-shrink-0 rounded-full text-[11px]"
                style={{ color: 'var(--coral)' }}
              >
                ✕
              </button>
            </div>
          ))}
          <button
            onClick={() => onChange({ items: [...scene.items, { name: 'New item', emoji: '✨' }] })}
            className="text-[11.5px] font-semibold rounded-[8px] py-1.5"
            style={{ border: '1.5px dashed var(--line)', color: 'var(--ink-faint)' }}
          >
            + Add item
          </button>
        </div>
        <div className="flex gap-2.5 mb-[15px]">
          <Field label="Closing line">
            <input style={inputStyle} value={scene.closing} onChange={(e) => onChange({ closing: e.target.value })} />
          </Field>
          <DurationField value={scene.duration} />
        </div>
        {VisualsFor({
          showContentSection: false,
          contentDefaultX: 50,
          contentDefaultY: 50,
          contentLabel: '',
          contentHint: '',
          contentScaleLabel: '',
        })}
        <ReviewElementsSection scene={scene} onChange={onChange} labelStyle={labelStyle} />
      </div>
    );
  }

  // subscribe
  if (scene.type === 'subscribe') {
    function SubscribeBeatLabel({ children, lineKey, text }: { children: React.ReactNode; lineKey: string; text: string }) {
      return (
        <div className="flex items-center justify-between mb-1.5">
          <label style={{ ...labelStyle, marginBottom: 0 }}>{children}</label>
          <div className="flex items-center gap-1.5">
            <SpeakButton text={text} />
            <VoiceUploadButton sceneIndex={sceneIndex} lineKey={lineKey} />
          </div>
        </div>
      );
    }
    const subscribeBeatList = subscribeBeats(scene);
    const subscribeSecondsFor = (key: string) => subscribeBeatList.find((b) => b.key === key)?.durationSeconds ?? 0;
    return (
      <div>
        <div className="flex items-center justify-between mb-3.5">
          <Badge color="var(--coral)" bg="var(--coral-wash)">Subscribe scene</Badge>
        </div>
        <p className="text-[11px] mb-[15px] leading-[1.4]" style={{ color: 'var(--ink-faint)' }}>
          Shown between the review and the outro. Plays as up to 4 beats, mascot pose and caption
          changing with each one. An animated subscribe button appears during the first two beats.
        </p>
        <div className="mb-[15px]">
          <SubscribeBeatLabel lineKey="reminder" text={scene.reminder}>
            Beat 1 · Reminder
          </SubscribeBeatLabel>
          <input style={inputStyle} value={scene.reminder} onChange={(e) => onChange({ reminder: e.target.value })} />
          <BeatOverrideRow
            beatKey="reminder"
            currentSeconds={subscribeSecondsFor('reminder')}
            beatDurations={scene.beatDurations}
            beatMascotPoses={scene.beatMascotPoses}
            onChange={onChange}
            library={library}
            selectStyle={inputStyle}
          />
        </div>
        <div className="mb-[15px]">
          <SubscribeBeatLabel lineKey="tapPrompt" text={scene.tapPrompt}>
            Beat 2 · Tap prompt
          </SubscribeBeatLabel>
          <input style={inputStyle} value={scene.tapPrompt} onChange={(e) => onChange({ tapPrompt: e.target.value })} />
          <BeatOverrideRow
            beatKey="tapPrompt"
            currentSeconds={subscribeSecondsFor('tapPrompt')}
            beatDurations={scene.beatDurations}
            beatMascotPoses={scene.beatMascotPoses}
            onChange={onChange}
            library={library}
            selectStyle={inputStyle}
          />
        </div>
        <div className="mb-[15px]">
          <SubscribeBeatLabel lineKey="joinLine" text={scene.joinLine}>
            Beat 3 · Join line
          </SubscribeBeatLabel>
          <input style={inputStyle} value={scene.joinLine} onChange={(e) => onChange({ joinLine: e.target.value })} />
          <BeatOverrideRow
            beatKey="joinLine"
            currentSeconds={subscribeSecondsFor('joinLine')}
            beatDurations={scene.beatDurations}
            beatMascotPoses={scene.beatMascotPoses}
            onChange={onChange}
            library={library}
            selectStyle={inputStyle}
          />
        </div>
        <div className="mb-[15px]">
          <SubscribeBeatLabel lineKey="seeYouSoon" text={scene.seeYouSoon}>
            Beat 4 · See you soon
          </SubscribeBeatLabel>
          <input style={inputStyle} value={scene.seeYouSoon} onChange={(e) => onChange({ seeYouSoon: e.target.value })} />
          <BeatOverrideRow
            beatKey="seeYouSoon"
            currentSeconds={subscribeSecondsFor('seeYouSoon')}
            beatDurations={scene.beatDurations}
            beatMascotPoses={scene.beatMascotPoses}
            onChange={onChange}
            library={library}
            selectStyle={inputStyle}
          />
        </div>
        <div className="flex gap-2.5 mb-[15px]">
          <div className="flex-1">
            <label style={labelStyle}>Channel name (shown on the subscribe button)</label>
            <input
              style={inputStyle}
              placeholder="Cute Baby TV"
              value={scene.channelName ?? ''}
              onChange={(e) => onChange({ channelName: e.target.value })}
            />
          </div>
          <DurationField value={scene.duration} />
        </div>
        {VisualsFor({
          contentX: scene.contentX,
          contentY: scene.contentY,
          contentDefaultX: 50,
          contentDefaultY: 91,
          contentLabel: 'Caption position',
          contentHint: 'Moves the speech-bubble caption showing the current beat\u2019s line.',
          contentScaleLabel: 'Caption size',
          accentX: scene.accentX,
          accentY: scene.accentY,
          accentDefaultX: scene.mascotSide === 'left' ? 21 : scene.mascotSide === 'right' ? 79 : 50,
          accentDefaultY: 14,
          accentLabel: 'Subscribe button position',
          accentHint: 'Moves the animated subscribe button, shown during Beats 1–2 (reminder, tap prompt).',
          accentScaleLabel: 'Subscribe button size',
        })}
      </div>
    );
  }

  // outro
  function OutroBeatLabel({ children, lineKey, text }: { children: React.ReactNode; lineKey: string; text: string }) {
    return (
      <div className="flex items-center justify-between mb-1.5">
        <label style={{ ...labelStyle, marginBottom: 0 }}>{children}</label>
        <div className="flex items-center gap-1.5">
          <SpeakButton text={text} />
          <VoiceUploadButton sceneIndex={sceneIndex} lineKey={lineKey} />
        </div>
      </div>
    );
  }
  const outroBeatList = outroBeats(scene);
  const outroSecondsFor = (key: string) => outroBeatList.find((b) => b.key === key)?.durationSeconds ?? 0;
  return (
    <div>
      <div className="flex items-center justify-between mb-3.5">
        <Badge color="var(--slate)" bg="var(--slate-wash)">Outro scene</Badge>
      </div>
      <p className="text-[11px] mb-[15px] leading-[1.4]" style={{ color: 'var(--ink-faint)' }}>
        Mirrors the intro — plays as up to 4 beats, mascot pose and caption changing with each
        one: thanks, farewell, encouragement, tagline.
      </p>
      <div className="mb-[15px]">
        <OutroBeatLabel lineKey="thanks" text={scene.thanks}>
          Beat 1 · Thanks
        </OutroBeatLabel>
        <input style={inputStyle} value={scene.thanks} onChange={(e) => onChange({ thanks: e.target.value })} />
        <BeatOverrideRow
          beatKey="thanks"
          currentSeconds={outroSecondsFor('thanks')}
          beatDurations={scene.beatDurations}
          beatMascotPoses={scene.beatMascotPoses}
          onChange={onChange}
          library={library}
          selectStyle={inputStyle}
        />
      </div>
      <div className="mb-[15px]">
        <OutroBeatLabel lineKey="farewell" text={scene.farewell}>
          Beat 2 · Farewell
        </OutroBeatLabel>
        <input style={inputStyle} value={scene.farewell} onChange={(e) => onChange({ farewell: e.target.value })} />
        <BeatOverrideRow
          beatKey="farewell"
          currentSeconds={outroSecondsFor('farewell')}
          beatDurations={scene.beatDurations}
          beatMascotPoses={scene.beatMascotPoses}
          onChange={onChange}
          library={library}
          selectStyle={inputStyle}
        />
      </div>
      <div className="mb-[15px]">
        <OutroBeatLabel lineKey="encouragement" text={scene.encouragement}>
          Beat 3 · Encouragement
        </OutroBeatLabel>
        <input style={inputStyle} value={scene.encouragement} onChange={(e) => onChange({ encouragement: e.target.value })} />
        <BeatOverrideRow
          beatKey="encouragement"
          currentSeconds={outroSecondsFor('encouragement')}
          beatDurations={scene.beatDurations}
          beatMascotPoses={scene.beatMascotPoses}
          onChange={onChange}
          library={library}
          selectStyle={inputStyle}
        />
      </div>
      <div className="mb-[15px]">
        <OutroBeatLabel lineKey="tagline" text={scene.tagline}>
          Beat 4 · Tagline
        </OutroBeatLabel>
        <input style={inputStyle} value={scene.tagline} onChange={(e) => onChange({ tagline: e.target.value })} />
        <BeatOverrideRow
          beatKey="tagline"
          currentSeconds={outroSecondsFor('tagline')}
          beatDurations={scene.beatDurations}
          beatMascotPoses={scene.beatMascotPoses}
          onChange={onChange}
          library={library}
          selectStyle={inputStyle}
        />
      </div>
      <div className="flex gap-2.5 mb-[15px]">
        <div className="flex-1">
          <label style={labelStyle}>Emoji above mascot (Beat 1)</label>
          <input style={inputStyle} value={scene.emojis} onChange={(e) => onChange({ emojis: e.target.value })} />
        </div>
        <DurationField value={scene.duration} />
      </div>
      {VisualsFor({
        contentX: scene.contentX,
        contentY: scene.contentY,
        contentDefaultX: 50,
        contentDefaultY: 91,
        contentLabel: 'Caption position',
        contentHint: 'Moves the speech-bubble caption showing the current beat\u2019s line.',
        contentScaleLabel: 'Caption size',
        accentX: scene.accentX,
        accentY: scene.accentY,
        accentDefaultX: scene.mascotSide === 'left' ? 21 : scene.mascotSide === 'right' ? 79 : 50,
        accentDefaultY: 14,
        accentLabel: 'Emoji position',
        accentHint: 'Moves the emoji accent, shown above the mascot during Beat 1 (thanks).',
        accentScaleLabel: 'Emoji size',
      })}
    </div>
  );
}
