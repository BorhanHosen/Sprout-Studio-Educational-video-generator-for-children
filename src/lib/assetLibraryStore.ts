import { create } from 'zustand';
import { AssetLibrary, mergeLibrary } from './assets';

interface AssetLibraryState {
  custom: AssetLibrary | null;
  library: AssetLibrary;
  loading: boolean;
  error: string | null;
  fetchLibrary: () => Promise<void>;
  uploadAsset: (params: {
    category: 'mascot' | 'objects' | 'backgrounds' | 'music' | 'watermarks' | 'voiceTracks' | 'channelLogos';
    file: File;
    label?: string;
    tags?: string;
    orientation?: 'portrait' | 'landscape' | 'square';
    width?: number;
    height?: number;
  }) => Promise<{ key: string } | null>;
  deleteAsset: (category: 'mascot' | 'objects' | 'backgrounds' | 'music' | 'watermarks' | 'voiceTracks' | 'channelLogos', key: string) => Promise<void>;
}

export const useAssetLibrary = create<AssetLibraryState>((set, get) => ({
  custom: null,
  library: mergeLibrary(null),
  loading: false,
  error: null,

  fetchLibrary: async () => {
    set({ loading: true, error: null });
    try {
      const res = await fetch('/api/assets');
      if (!res.ok) throw new Error('Failed to load assets');
      const custom = (await res.json()) as AssetLibrary;
      set({ custom, library: mergeLibrary(custom), loading: false });
    } catch (e) {
      set({ loading: false, error: e instanceof Error ? e.message : 'Failed to load assets' });
    }
  },

  uploadAsset: async ({ category, file, label, tags, orientation, width, height }) => {
    set({ error: null });
    try {
      const form = new FormData();
      form.append('category', category);
      form.append('file', file);
      if (label) form.append('label', label);
      if (tags) form.append('tags', tags);
      if (orientation) form.append('orientation', orientation);
      if (width) form.append('width', String(width));
      if (height) form.append('height', String(height));

      const res = await fetch('/api/assets/upload', { method: 'POST', body: form });
      const data = await res.json();
      if (!res.ok) throw new Error(data?.error ?? 'Upload failed');
      set({ custom: data.manifest, library: mergeLibrary(data.manifest) });
      return { key: data.entry.key as string };
    } catch (e) {
      set({ error: e instanceof Error ? e.message : 'Upload failed' });
      return null;
    }
  },

  deleteAsset: async (category, key) => {
    try {
      const res = await fetch(`/api/assets?category=${category}&key=${encodeURIComponent(key)}`, { method: 'DELETE' });
      const data = await res.json();
      if (!res.ok) throw new Error(data?.error ?? 'Delete failed');
      set({ custom: data.manifest, library: mergeLibrary(data.manifest) });
    } catch (e) {
      set({ error: e instanceof Error ? e.message : 'Delete failed' });
    }
  },
}));
