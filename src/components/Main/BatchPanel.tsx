'use client';

import React, { useState } from 'react';
import { Scene, VideoScript } from '../../types/scene';
import { buildDefaultScenes } from '../../lib/sceneBuilders';

export interface BatchRecord {
  template?: string;
  item?: string;
  duration?: number;
  scenes?: Scene[]; // present when this record is already a full VideoScript
  [key: string]: unknown;
}

type RowStatus = 'queued' | 'rendering' | 'done' | 'error';

/** A batch record is either already a full VideoScript (has a `scenes` array —
 * this is how "generate multiple full videos from one JSON file" works) or a
 * shorthand `{ template, item, duration }` record that gets expanded into a
 * small 3-item default script. */
export function recordToScript(rec: BatchRecord): VideoScript {
  if (Array.isArray(rec.scenes) && rec.scenes.length > 0) {
    return {
      template: rec.template ?? 'More',
      scenes: rec.scenes,
      fps: typeof rec.fps === 'number' ? rec.fps : undefined,
      width: typeof rec.width === 'number' ? rec.width : undefined,
      height: typeof rec.height === 'number' ? rec.height : undefined,
      music: typeof rec.music === 'string' ? rec.music : undefined,
      musicVolume: typeof rec.musicVolume === 'number' ? rec.musicVolume : undefined,
      background: typeof rec.background === 'string' ? rec.background : undefined,
      voiceTrack: typeof rec.voiceTrack === 'string' ? rec.voiceTrack : undefined,
      voiceVolume: typeof rec.voiceVolume === 'number' ? rec.voiceVolume : undefined,
      watermark: typeof rec.watermark === 'string' ? rec.watermark : undefined,
    };
  }

  const template = rec.template ?? 'Fruits';
  const scenes = buildDefaultScenes(template, 3);
  // If the shorthand record names a single item, swap it into the first item scene.
  if (rec.item) {
    const firstItemIdx = scenes.findIndex((s) => s.type === 'item');
    if (firstItemIdx !== -1) {
      const s = scenes[firstItemIdx];
      if (s && s.type === 'item') s.name = String(rec.item);
    }
  }
  return { template, scenes };
}

function recordLabel(rec: BatchRecord, index: number): string {
  if (typeof rec.item === 'string') return rec.item;
  if (Array.isArray(rec.scenes)) {
    const firstItem = rec.scenes.find((s) => s.type === 'item');
    if (firstItem && firstItem.type === 'item') return firstItem.name;
    return `${rec.template ?? 'Video'} ${index + 1}`;
  }
  return `Untitled ${index + 1}`;
}

function filenameFor(rec: BatchRecord, index: number): string {
  return `${recordLabel(rec, index).replace(/\s+/g, '-').toLowerCase()}.mp4`;
}

export function BatchPanel({
  records,
  onClose,
  onPreview,
  previewingIndex,
}: {
  records: BatchRecord[];
  onClose: () => void;
  onPreview: (script: VideoScript, index: number) => void;
  previewingIndex: number | null;
}) {
  const [statuses, setStatuses] = useState<RowStatus[]>(records.map(() => 'queued'));
  const [blobUrls, setBlobUrls] = useState<Record<number, string>>({});
  const [rendering, setRendering] = useState(false);
  const [summary, setSummary] = useState('Ready to render');
  const doneCount = statuses.filter((s) => s === 'done').length;

  function downloadRow(i: number) {
    const url = blobUrls[i];
    if (!url) return;
    const rec = records[i];
    const a = document.createElement('a');
    a.href = url;
    a.download = filenameFor(rec ?? {}, i);
    a.click();
  }

  async function handleRenderAll() {
    if (rendering) return;
    setRendering(true);
    for (let i = 0; i < records.length; i++) {
      const rec = records[i];
      if (!rec) continue;
      setStatuses((prev) => {
        const next = prev.slice();
        next[i] = 'rendering';
        return next;
      });
      setSummary(`Rendering ${recordLabel(rec, i)} (${i + 1}/${records.length})…`);
      try {
        const res = await fetch('/api/render', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({ script: recordToScript(rec) }),
        });
        if (!res.ok) throw new Error('render failed');
        const blob = await res.blob();
        const url = URL.createObjectURL(blob);
        setBlobUrls((prev) => ({ ...prev, [i]: url }));
        setStatuses((prev) => {
          const next = prev.slice();
          next[i] = 'done';
          return next;
        });
      } catch {
        setStatuses((prev) => {
          const next = prev.slice();
          next[i] = 'error';
          return next;
        });
      }
    }
    setSummary(`${records.length} of ${records.length} videos processed`);
    setRendering(false);
  }

  function downloadAll() {
    Object.keys(blobUrls)
      .map(Number)
      .sort((a, b) => a - b)
      .forEach((i, idx) => setTimeout(() => downloadRow(i), idx * 400));
  }

  return (
    <div className="side-section" style={{ padding: '20px 22px', borderBottom: '1px solid var(--line)' }}>
      <div className="flex items-center justify-between mb-3">
        <h2 className="display font-semibold text-[14.5px] m-0">Batch queue</h2>
        <div className="flex items-center gap-2">
          <span className="text-[10.5px] font-bold rounded-full px-2 py-[3px]" style={{ color: 'var(--violet)', background: 'var(--violet-wash)' }}>
            {records.length}
          </span>
          <button onClick={onClose} className="text-[11px]" style={{ color: 'var(--ink-faint)' }}>
            ✕
          </button>
        </div>
      </div>

      <p className="text-[10.5px] mb-2.5 leading-[1.4]" style={{ color: 'var(--ink-faint)' }}>
        Click 👁 to load a video into the main preview before rendering it.
      </p>

      <div className="flex flex-col gap-2 max-h-[280px] overflow-y-auto mb-3.5">
        {records.map((rec, i) => {
          const isPreviewing = previewingIndex === i;
          return (
            <div
              key={i}
              className="flex items-center gap-2 px-2.5 py-2 rounded-[10px]"
              style={{ border: isPreviewing ? '1.5px solid var(--violet)' : '1px solid var(--line)', background: isPreviewing ? 'var(--violet-wash)' : 'var(--panel-soft)' }}
            >
              <button
                onClick={() => onPreview(recordToScript(rec), i)}
                className="w-[26px] h-[26px] rounded-lg flex items-center justify-center text-[13px] flex-shrink-0"
                style={{ background: isPreviewing ? 'var(--violet)' : '#fff', color: isPreviewing ? '#fff' : 'var(--ink-soft)', border: '1px solid var(--line)' }}
                title="Preview this video"
              >
                👁
              </button>
              <div className="flex-1 min-w-0">
                <div className="text-[12px] font-semibold truncate">{recordLabel(rec, i)}</div>
                <div className="text-[10px] mono" style={{ color: 'var(--ink-faint)' }}>
                  {rec.template ?? 'Fruits'} · {Array.isArray(rec.scenes) ? `${rec.scenes.length} scenes` : `${rec.duration ?? 5}s`}
                </div>
              </div>
              {statuses[i] === 'done' ? (
                <button
                  onClick={() => downloadRow(i)}
                  className="text-[10px] font-bold rounded-full px-2 py-1 flex-shrink-0"
                  style={{ background: 'var(--teal-wash)', color: 'var(--teal)' }}
                >
                  ⬇
                </button>
              ) : (
                <StatusPill status={statuses[i] ?? 'queued'} />
              )}
            </div>
          );
        })}
      </div>

      <div className="h-[5px] rounded-full overflow-hidden mb-3" style={{ background: 'var(--line)' }}>
        <div
          className="h-full rounded-full transition-all duration-300"
          style={{ width: `${(doneCount / records.length) * 100}%`, background: 'linear-gradient(90deg,var(--violet),var(--sky))' }}
        />
      </div>

      <p className="text-[11px] mb-2.5" style={{ color: 'var(--ink-soft)' }}>
        {summary}
      </p>

      <div className="flex flex-col gap-2">
        <button
          onClick={handleRenderAll}
          disabled={rendering}
          className="rounded-[9px] px-4 py-[9px] text-[13px] font-semibold text-white"
          style={{ background: 'var(--violet)', opacity: rendering ? 0.6 : 1 }}
        >
          {rendering ? '⏳ Rendering…' : `🎬 Render ${records.length} video${records.length === 1 ? '' : 's'}`}
        </button>
        {doneCount > 0 && (
          <button
            onClick={downloadAll}
            className="rounded-[9px] px-3.5 py-2 text-[12.5px] font-semibold"
            style={{ background: 'var(--teal-wash)', color: 'var(--teal)' }}
          >
            ⬇ Download all ({doneCount})
          </button>
        )}
      </div>
    </div>
  );
}

function StatusPill({ status }: { status: RowStatus }) {
  const map: Record<RowStatus, { label: string; bg: string; color: string }> = {
    queued: { label: 'Queued', bg: 'var(--slate-wash)', color: 'var(--slate)' },
    rendering: { label: 'Rendering', bg: 'var(--amber-wash)', color: 'var(--amber)' },
    done: { label: 'Done', bg: 'var(--teal-wash)', color: 'var(--teal)' },
    error: { label: 'Error', bg: 'var(--coral-wash)', color: 'var(--coral)' },
  };
  const m = map[status];
  return (
    <span className="text-[9.5px] font-bold uppercase tracking-wide px-2 py-1 rounded-full flex-shrink-0" style={{ background: m.bg, color: m.color }}>
      {m.label}
    </span>
  );
}
