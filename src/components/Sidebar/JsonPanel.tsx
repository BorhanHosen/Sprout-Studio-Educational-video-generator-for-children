'use client';

import React, { useRef, useState } from 'react';
import { VideoScript } from '../../types/scene';
import { TEMPLATES } from '../../types/template';

export function JsonPanel({
  onLoadScript,
  onLoadBatch,
}: {
  onLoadScript: (script: VideoScript) => void;
  onLoadBatch: (records: Record<string, unknown>[]) => void;
}) {
  const [value, setValue] = useState('');
  const [status, setStatus] = useState<{ ok: boolean; msg: string } | null>(null);
  const [loadingExample, setLoadingExample] = useState(false);
  const fileInputRef = useRef<HTMLInputElement>(null);

  async function handleLoadExample() {
    setLoadingExample(true);
    try {
      const res = await fetch('/examples/complete-example.json');
      const text = await res.text();
      setValue(text);
      const data = JSON.parse(text) as VideoScript;
      onLoadScript(data);
      setStatus({ ok: true, msg: `Loaded example — every field is filled in, edit anything` });
    } catch {
      setStatus({ ok: false, msg: 'Could not load the example file' });
    } finally {
      setLoadingExample(false);
    }
  }

  async function handleLoadMultiVideoExample() {
    setLoadingExample(true);
    try {
      const res = await fetch('/examples/multi-video-example.json');
      const text = await res.text();
      setValue(text);
      processParsed(JSON.parse(text));
    } catch {
      setStatus({ ok: false, msg: 'Could not load the multi-video example file' });
    } finally {
      setLoadingExample(false);
    }
  }

  function processParsed(data: unknown) {
    // Wrapper format: { "videos": [ {full script}, {full script}, ... ] }
    if (data && typeof data === 'object' && !Array.isArray(data) && Array.isArray((data as { videos?: unknown }).videos)) {
      const videos = (data as { videos: unknown[] }).videos;
      if (videos.length === 0) {
        setStatus({ ok: false, msg: '"videos" array is empty' });
        return;
      }
      onLoadBatch(videos as Record<string, unknown>[]);
      setStatus({ ok: true, msg: `Queued ${videos.length} videos for batch render` });
      return;
    }

    // Bare array: either full VideoScript objects, or shorthand { template, item, duration } records.
    if (Array.isArray(data)) {
      if (data.length === 0) {
        setStatus({ ok: false, msg: 'Array is empty' });
        return;
      }
      onLoadBatch(data as Record<string, unknown>[]);
      setStatus({ ok: true, msg: `Queued ${data.length} videos for batch render` });
      return;
    }

    // Single full script.
    if (data && typeof data === 'object' && Array.isArray((data as VideoScript).scenes)) {
      const script = data as VideoScript;
      if (script.template && !TEMPLATES[script.template]) {
        setStatus({ ok: false, msg: `Unknown template "${script.template}"` });
        return;
      }
      onLoadScript(script);
      setStatus({ ok: true, msg: `Loaded ${script.scenes.length} scenes` });
      return;
    }

    setStatus({
      ok: false,
      msg: 'Expected a script object ({ template, scenes }), a { "videos": [...] } wrapper, or a bare array',
    });
  }

  function handleFill() {
    let data: unknown;
    try {
      data = JSON.parse(value);
    } catch {
      setStatus({ ok: false, msg: 'Invalid JSON' });
      return;
    }
    processParsed(data);
  }

  async function handleFileUpload(e: React.ChangeEvent<HTMLInputElement>) {
    const file = e.target.files?.[0];
    e.target.value = '';
    if (!file) return;
    try {
      const text = await file.text();
      setValue(text);
      processParsed(JSON.parse(text));
    } catch {
      setStatus({ ok: false, msg: 'Could not read that file as JSON' });
    }
  }

  return (
    <div className="side-section" style={{ padding: '20px 22px', borderBottom: '1px solid var(--line)' }}>
      <div className="flex items-baseline justify-between mb-[13px]">
        <h2 className="display font-semibold text-[14.5px] m-0">Script JSON</h2>
        <span className="text-[11.5px]" style={{ color: 'var(--ink-faint)' }}>
          Paste, upload, or load the example
        </span>
      </div>
      <textarea
        value={value}
        onChange={(e) => setValue(e.target.value)}
        placeholder={`{ "template": "Fruits", "scenes": [...] }\nor\n{ "videos": [ {full script}, {full script} ] }\nor\n[{ "template": "Fruits", "item": "Apple" }, ...]`}
        className="w-full min-h-[108px] rounded-[9px] p-[11px] text-[11.5px] leading-[1.55] outline-none mono"
        style={{ border: '1.5px solid var(--line)', background: 'var(--panel-soft)', color: 'var(--ink)' }}
      />
      <div className="flex items-center gap-2 mt-2.5 flex-wrap">
        <button
          onClick={handleFill}
          className="rounded-[9px] px-3.5 py-2 text-[12.5px] font-semibold"
          style={{ background: 'var(--violet-wash)', color: 'var(--violet)' }}
        >
          ⚡ Fill from JSON
        </button>
        <button
          onClick={() => fileInputRef.current?.click()}
          className="rounded-[9px] px-3.5 py-2 text-[12.5px] font-semibold"
          style={{ background: 'var(--sky-wash)', color: 'var(--sky)' }}
        >
          📁 Upload JSON file
        </button>
        <input ref={fileInputRef} type="file" accept="application/json,.json" onChange={handleFileUpload} className="hidden" />
        <button
          onClick={handleLoadExample}
          disabled={loadingExample}
          className="rounded-[9px] px-3.5 py-2 text-[12.5px] font-semibold"
          style={{ background: 'var(--teal-wash)', color: 'var(--teal)', opacity: loadingExample ? 0.6 : 1 }}
        >
          📋 Load full example
        </button>
        <button
          onClick={handleLoadMultiVideoExample}
          disabled={loadingExample}
          className="rounded-[9px] px-3.5 py-2 text-[12.5px] font-semibold"
          style={{ background: 'var(--amber-wash)', color: 'var(--amber)', opacity: loadingExample ? 0.6 : 1 }}
        >
          🎬 Load multi-video example
        </button>
        {status && (
          <span
            className="text-[11px] font-semibold flex items-center gap-1"
            style={{ color: status.ok ? 'var(--teal)' : 'var(--coral)' }}
          >
            <span className="w-1.5 h-1.5 rounded-full" style={{ background: 'currentColor' }} />
            {status.msg}
          </span>
        )}
      </div>
      <p className="text-[11px] mt-2 leading-[1.5]" style={{ color: 'var(--ink-faint)' }}>
        A single object with a <code className="mono px-1 rounded" style={{ background: 'var(--panel-soft)' }}>scenes</code> array
        loads a full script. A <code className="mono px-1 rounded" style={{ background: 'var(--panel-soft)' }}>{'{ "videos": [...] }'}</code>{' '}
        wrapper (or a bare array of full scripts) queues a batch render of multiple complete videos.{' '}
        <strong>Load full example</strong> fills every field — see{' '}
        <code className="mono px-1 rounded" style={{ background: 'var(--panel-soft)' }}>data/FIELDS.md</code> for what each one does.
      </p>
    </div>
  );
}
