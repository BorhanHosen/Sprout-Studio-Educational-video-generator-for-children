'use client';

import React from 'react';
import { Scene } from '../../types/scene';

function chipMeta(scene: Scene) {
  if (scene.type === 'intro') return { icon: '👋', typeLabel: 'Intro', name: 'Intro', bg: 'var(--slate-wash)' };
  if (scene.type === 'item') return { icon: scene.emoji, typeLabel: 'Item', name: scene.name, bg: `${scene.color}22` };
  if (scene.type === 'quiz') return { icon: '❓', typeLabel: 'Quiz', name: 'Quiz', bg: 'var(--coral-wash)' };
  if (scene.type === 'answer') return { icon: scene.correctEmoji || '⭐', typeLabel: 'Answer', name: scene.correctText || 'Answer', bg: 'var(--teal-wash)' };
  if (scene.type === 'review') return { icon: '🔁', typeLabel: 'Review', name: 'Review', bg: 'var(--violet-wash)' };
  if (scene.type === 'subscribe') return { icon: '🔔', typeLabel: 'Subscribe', name: 'Subscribe', bg: 'var(--coral-wash)' };
  return { icon: '🏁', typeLabel: 'Outro', name: 'Outro', bg: 'var(--slate-wash)' };
}

export function SceneRail({
  scenes,
  selectedIndex,
  itemCount,
  onSelect,
  onAddItem,
  onRemoveItem,
  onItemCountDelta,
}: {
  scenes: Scene[];
  selectedIndex: number;
  itemCount: number;
  onSelect: (i: number) => void;
  onAddItem: () => void;
  onRemoveItem: (i: number) => void;
  onItemCountDelta: (delta: number) => void;
}) {
  return (
    <div className="side-section" style={{ padding: '20px 22px', borderBottom: '1px solid var(--line)' }}>
      <div className="flex items-center justify-between mb-2.5">
        <h2 className="display font-semibold text-[14.5px] m-0">Scenes</h2>
        <div className="flex items-center gap-1.5">
          <span className="text-[11px] font-semibold" style={{ color: 'var(--ink-soft)' }}>
            Items
          </span>
          <button
            onClick={() => onItemCountDelta(-1)}
            className="w-[22px] h-[22px] rounded-[6px] text-[13px] flex items-center justify-center"
            style={{ border: '1.5px solid var(--line)', background: 'var(--panel-soft)', color: 'var(--ink-soft)' }}
          >
            –
          </button>
          <span className="text-[11.5px] font-bold mono min-w-[14px] text-center">{itemCount}</span>
          <button
            onClick={() => onItemCountDelta(1)}
            className="w-[22px] h-[22px] rounded-[6px] text-[13px] flex items-center justify-center"
            style={{ border: '1.5px solid var(--line)', background: 'var(--panel-soft)', color: 'var(--ink-soft)' }}
          >
            +
          </button>
        </div>
      </div>

      <div className="flex gap-[7px] overflow-x-auto py-1 pb-2">
        {scenes.map((scene, i) => {
          const meta = chipMeta(scene);
          const isActive = i === selectedIndex;
          return (
            <button
              key={i}
              onClick={() => onSelect(i)}
              className="group relative flex-shrink-0 w-[60px] flex flex-col items-center gap-1 py-1.5 px-1 rounded-[11px]"
              style={{
                border: `1.5px solid ${isActive ? 'var(--violet)' : 'var(--line)'}`,
                background: isActive ? 'var(--violet-wash)' : 'var(--panel-soft)',
              }}
            >
              <div
                className="w-[26px] h-[26px] rounded-[8px] flex items-center justify-center text-[13px] flex-shrink-0"
                style={{ background: meta.bg }}
              >
                {meta.icon}
              </div>
              <div
                className="text-[8px] font-bold uppercase tracking-wide"
                style={{ color: 'var(--ink-faint)' }}
              >
                {meta.typeLabel}
              </div>
              <div className="text-[9.5px] font-semibold truncate max-w-[52px]">{meta.name}</div>
              {scene.type === 'item' && (
                <span
                  onClick={(e) => {
                    e.stopPropagation();
                    onRemoveItem(i);
                  }}
                  className="hidden group-hover:flex absolute -top-1.5 -right-1.5 w-4 h-4 rounded-full text-white text-[10px] items-center justify-center"
                  style={{ background: 'var(--coral)', border: '2px solid var(--panel)' }}
                >
                  ×
                </span>
              )}
            </button>
          );
        })}
        <button
          onClick={onAddItem}
          className="flex-shrink-0 w-[60px] min-h-[62px] rounded-[11px] flex flex-col items-center justify-center gap-1"
          style={{ border: '1.5px dashed var(--line)', color: 'var(--ink-faint)' }}
        >
          <div className="text-[15px]">＋</div>
          <div className="text-[9.5px] font-semibold">Item</div>
        </button>
      </div>
    </div>
  );
}
