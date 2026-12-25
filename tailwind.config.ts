import type { Config } from 'tailwindcss';

const config: Config = {
  content: [
    './src/app/**/*.{ts,tsx}',
    './src/remotion/**/*.{ts,tsx}',
    './src/components/**/*.{ts,tsx}',
  ],
  theme: {
    extend: {
      fontFamily: {
        display: ['Fredoka', 'sans-serif'],
        body: ['Inter', 'sans-serif'],
        mono: ['IBM Plex Mono', 'monospace'],
      },
      colors: {
        paper: 'var(--paper)',
        panel: 'var(--panel)',
        'panel-soft': 'var(--panel-soft)',
        ink: 'var(--ink)',
        'ink-soft': 'var(--ink-soft)',
        'ink-faint': 'var(--ink-faint)',
        line: 'var(--line)',
        'line-strong': 'var(--line-strong)',
        violet: 'var(--violet)',
        'violet-dark': 'var(--violet-dark)',
        'violet-wash': 'var(--violet-wash)',
        amber: 'var(--amber)',
        'amber-wash': 'var(--amber-wash)',
        teal: 'var(--teal)',
        'teal-wash': 'var(--teal-wash)',
        coral: 'var(--coral)',
        'coral-wash': 'var(--coral-wash)',
        sky: 'var(--sky)',
        'sky-wash': 'var(--sky-wash)',
        grass: 'var(--grass)',
        'grass-wash': 'var(--grass-wash)',
        slate: 'var(--slate)',
        'slate-wash': 'var(--slate-wash)',
      },
      borderRadius: {
        lg2: '20px',
        md2: '14px',
        sm2: '9px',
      },
    },
  },
  plugins: [],
};

export default config;
