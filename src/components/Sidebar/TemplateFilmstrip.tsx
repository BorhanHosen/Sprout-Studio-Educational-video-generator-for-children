'use client';

import React from 'react';
import { TEMPLATE_NAMES, templateOf } from '../../types/template';

const CHIP_COLORS: Record<string, string> = {
  Fruits: '#F0616B',
  Shapes: '#3AA0E8',
  Numbers: '#F2A93B',
  Animals: '#F0616B',
  Alphabet: '#6C5CE7',
  Colors: '#5FB85A',
  Vehicles: '#5B6480',
  Words: '#17A398',
  More: '#A5A2BC',
};

export function TemplateFilmstrip({
  active,
  onSelect,
}: {
  active: string;
  onSelect: (name: string) => void;
}) {
  return (
    <div className="side-section" style={{ padding: '20px 22px', borderBottom: '1px solid var(--line)' }}>
      <div className="flex items-baseline justify-between mb-[13px]">
        <h2 className="display font-semibold text-[14.5px] m-0">Template</h2>
        <span className="text-[11.5px]" style={{ color: 'var(--ink-faint)' }}>
          {TEMPLATE_NAMES.length} categories
        </span>
      </div>
      <div className="relative rounded-[14px] py-2.5 px-1.5" style={{ background: 'var(--ink)' }}>
        <div className="flex gap-2 overflow-x-auto px-1 py-2">
          {TEMPLATE_NAMES.map((name) => {
            const isActive = name === active;
            const color = CHIP_COLORS[name] ?? '#A5A2BC';
            const item = templateOf(name).items[0] ?? { emoji: '✨' };
            return (
              <button
                key={name}
                onClick={() => onSelect(name)}
                className="flex-shrink-0 w-[78px] rounded-[10px] px-1.5 pt-2.5 pb-2 flex flex-col items-center gap-1.5"
                style={{
                  background: isActive ? 'rgba(255,255,255,0.1)' : 'rgba(255,255,255,0.06)',
                  border: `1.5px solid ${isActive ? color : 'transparent'}`,
                  color: isActive ? '#fff' : 'rgba(255,255,255,0.72)',
                }}
              >
                <div
                  className="w-[34px] h-[34px] rounded-[9px] flex items-center justify-center text-[17px]"
                  style={{ background: `${color}33` }}
                >
                  {item.emoji}
                </div>
                <div className="text-[11px] font-semibold whitespace-nowrap">{name}</div>
              </button>
            );
          })}
        </div>
      </div>
    </div>
  );
}
