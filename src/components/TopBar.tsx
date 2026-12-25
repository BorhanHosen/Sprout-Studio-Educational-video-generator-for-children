'use client';

import React, { useRef } from 'react';

export function TopBar({
  theme,
  onToggleTheme,
  projectName,
  onProjectNameChange,
  onSave,
  onReset,
  onExportProject,
  onImportProject,
  saveStatus,
}: {
  theme: 'light' | 'dark';
  onToggleTheme: () => void;
  projectName: string;
  onProjectNameChange: (v: string) => void;
  onSave: () => void;
  onReset: () => void;
  onExportProject: () => void;
  onImportProject: (file: File) => void;
  saveStatus: 'idle' | 'saved' | 'error';
}) {
  const importInputRef = useRef<HTMLInputElement>(null);

  return (
    <div
      className="flex items-center justify-between px-6 py-3.5 flex-shrink-0"
      style={{ background: 'var(--panel)', borderBottom: '1px solid var(--line)' }}
    >
      <div className="flex items-center gap-2.5">
        <div
          className="w-[34px] h-[34px] rounded-[10px] flex items-center justify-center"
          style={{ background: 'linear-gradient(135deg,var(--violet),var(--sky))' }}
        >
          <span style={{ fontSize: 17 }}>🌱</span>
        </div>
        <span className="display font-semibold text-[19px]">Sprout Studio</span>
        <span className="text-[11px] font-medium ml-0.5" style={{ color: 'var(--ink-faint)' }}>
          Video Builder
        </span>
      </div>

      <div className="flex items-center gap-2.5">
        <div
          className="flex items-center gap-2 px-3 py-[7px] rounded-[9px] text-[13px]"
          style={{ border: '1px solid var(--line)', background: 'var(--panel-soft)', color: 'var(--ink-soft)' }}
        >
          <span>📁</span>
          <input
            value={projectName}
            onChange={(e) => onProjectNameChange(e.target.value)}
            className="border-none bg-transparent outline-none text-[13px] font-medium w-[150px]"
            style={{ color: 'var(--ink)' }}
          />
        </div>

        <button
          onClick={onToggleTheme}
          aria-label="Toggle theme"
          className="relative w-[52px] h-[30px] rounded-2xl flex-shrink-0"
          style={{ border: '1.5px solid var(--line)', background: 'var(--panel-soft)' }}
        >
          <span
            className="absolute top-[2px] w-[23px] h-[23px] rounded-full flex items-center justify-center text-white text-[11px] transition-all duration-200"
            style={{
              left: theme === 'dark' ? 23 : 2,
              background: theme === 'dark' ? '#4A4380' : 'var(--violet)',
            }}
          >
            {theme === 'dark' ? '🌙' : '☀️'}
          </span>
        </button>

        <button
          onClick={() => importInputRef.current?.click()}
          title="Import project — load a .json backup previously downloaded with Export project"
          className="rounded-[9px] px-3 py-[9px] text-[13.5px] font-semibold"
          style={{ border: '1.5px solid var(--line)', background: 'var(--panel-soft)', color: 'var(--ink-soft)' }}
        >
          ⬆️ Import project
        </button>
        <input
          ref={importInputRef}
          type="file"
          accept="application/json"
          className="hidden"
          onChange={(e) => {
            const file = e.target.files?.[0];
            e.target.value = '';
            if (file) onImportProject(file);
          }}
        />

        <button
          onClick={onExportProject}
          title="Export project — download a .json backup of your script, independent of browser storage (this is not the rendered video — use Export MP4 for that)"
          className="rounded-[9px] px-3 py-[9px] text-[13.5px] font-semibold"
          style={{ border: '1.5px solid var(--line)', background: 'var(--panel-soft)', color: 'var(--ink-soft)' }}
        >
          ⬇️ Export project
        </button>

        <button
          onClick={onReset}
          title="Reset project — discard your changes and restore the default starter video"
          className="rounded-[9px] px-3.5 py-[9px] text-[13.5px] font-semibold"
          style={{ border: '1.5px solid var(--line)', background: 'var(--panel-soft)', color: 'var(--ink-soft)' }}
        >
          Reset project
        </button>

        <button
          onClick={onSave}
          className="rounded-[9px] px-4 py-[9px] text-[13.5px] font-semibold text-white transition-colors duration-150"
          style={{
            background: saveStatus === 'saved' ? 'var(--teal, #17A398)' : 'var(--violet)',
            boxShadow: '0 6px 16px rgba(108,92,231,0.35)',
          }}
        >
          {saveStatus === 'saved' ? 'Saved ✓' : saveStatus === 'error' ? 'Save failed — retry' : 'Save project'}
        </button>
      </div>
    </div>
  );
}
