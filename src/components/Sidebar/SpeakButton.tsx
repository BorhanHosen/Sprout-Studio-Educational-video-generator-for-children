'use client';

import React, { useEffect, useState } from 'react';

export function SpeakButton({ text, label = '▶ Preview' }: { text: string; label?: string }) {
  // Gate on mount so the server (which has no `window`) and the client's
  // first render both produce nothing — avoids a hydration mismatch. The
  // button only appears after mounting, on the client's next render pass.
  const [mounted, setMounted] = useState(false);
  const [speaking, setSpeaking] = useState(false);

  useEffect(() => {
    setMounted(true);
  }, []);

  const supported = mounted && typeof window !== 'undefined' && 'speechSynthesis' in window;

  function handleClick() {
    if (!supported || !text.trim()) return;
    window.speechSynthesis.cancel();
    const utterance = new SpeechSynthesisUtterance(text);
    utterance.rate = 1.0;
    utterance.onstart = () => setSpeaking(true);
    utterance.onend = () => setSpeaking(false);
    utterance.onerror = () => setSpeaking(false);
    window.speechSynthesis.speak(utterance);
  }

  if (!supported) return null;

  return (
    <button
      type="button"
      onClick={handleClick}
      className="inline-flex items-center gap-1 text-[10.5px] font-semibold rounded-full px-2.5 py-1"
      style={{ background: speaking ? 'var(--teal-wash)' : 'var(--panel)', color: 'var(--teal)', border: '1px solid var(--line)' }}
      title="Instant browser preview (no setup, not saved in the video)"
    >
      {speaking ? '🔊 Speaking…' : label}
    </button>
  );
}
