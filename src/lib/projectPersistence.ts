import { VideoScript, videoScriptSchema } from '../types/scene';

// Manual "Save project" persistence to the browser's localStorage — lets
// the person close the tab and pick up exactly where they left off next
// time, without needing an account or a backend database. Cleared/replaced
// only by an explicit Save or Reset action, never automatically.
//
// Caveat: localStorage is scoped per browser *origin* (protocol + host +
// port). Running the dev server with `npm run dev` and landing on a
// different port than last time (e.g. Next.js falling back to :3001
// because :3000 was busy) — or a browser set to clear site data on close,
// or a private/incognito window — will all make a previously-saved project
// look like it "vanished", even though nothing in this file did anything
// wrong. See exportProject()/importProject() below for a storage-independent
// backup that isn't affected by any of that.

const STORAGE_KEY = 'sprout-studio:project:v1';

export interface PersistedProject {
  version: 1;
  projectName: string;
  script: VideoScript;
  voiceover: Record<string, string>;
  savedAt: string; // ISO timestamp, for display only
}

function storageAvailable(): boolean {
  return typeof window !== 'undefined' && typeof window.localStorage !== 'undefined';
}

/** Shared by loadProject() (reads localStorage) and importProject() (reads
 * an uploaded file) — same shape, same validation either way. Logs *why*
 * something failed to console instead of swallowing it, so a "my project
 * disappeared" report is diagnosable instead of a total black box. */
function parsePersistedProject(raw: string, source: string): PersistedProject | null {
  let parsed: any;
  try {
    parsed = JSON.parse(raw);
  } catch (err) {
    console.warn(`[sprout-studio] ${source}: not valid JSON.`, err);
    return null;
  }
  if (parsed?.version !== 1) {
    console.warn(`[sprout-studio] ${source}: missing/unrecognized version field (got ${JSON.stringify(parsed?.version)}).`);
    return null;
  }
  const result = videoScriptSchema.safeParse(parsed.script);
  if (!result.success) {
    console.warn(`[sprout-studio] ${source}: script failed schema validation — falling back to defaults.`, result.error.issues);
    return null;
  }
  return {
    version: 1,
    projectName: typeof parsed.projectName === 'string' ? parsed.projectName : 'My Project',
    script: result.data,
    voiceover: parsed.voiceover && typeof parsed.voiceover === 'object' ? parsed.voiceover : {},
    savedAt: typeof parsed.savedAt === 'string' ? parsed.savedAt : new Date().toISOString(),
  };
}

function serializeProject(projectName: string, script: VideoScript, voiceover: Record<string, string>): string {
  const payload: PersistedProject = { version: 1, projectName, script, voiceover, savedAt: new Date().toISOString() };
  return JSON.stringify(payload, null, 2);
}

export function saveProject(projectName: string, script: VideoScript, voiceover: Record<string, string>): boolean {
  if (!storageAvailable()) {
    console.warn('[sprout-studio] Save: localStorage is unavailable in this context.');
    return false;
  }
  try {
    window.localStorage.setItem(STORAGE_KEY, serializeProject(projectName, script, voiceover));
    return true;
  } catch (err) {
    // Storage full, disabled (private browsing), or a serialization error.
    console.warn('[sprout-studio] Save failed — localStorage threw.', err);
    return false;
  }
}

/** Returns the saved project if present and still valid against the current
 * schema, otherwise null (nothing saved yet, an incompatible older shape, or
 * this origin/port never had it saved to begin with — see the file-level
 * comment above). Check the browser console for why, if unexpected. */
export function loadProject(): PersistedProject | null {
  if (!storageAvailable()) return null;
  try {
    const raw = window.localStorage.getItem(STORAGE_KEY);
    if (!raw) return null;
    return parsePersistedProject(raw, 'Load from localStorage');
  } catch (err) {
    console.warn('[sprout-studio] Load failed — localStorage threw.', err);
    return null;
  }
}

export function clearSavedProject(): void {
  if (!storageAvailable()) return;
  try {
    window.localStorage.removeItem(STORAGE_KEY);
  } catch {
    // Non-fatal.
  }
}

export function hasSavedProject(): boolean {
  return loadProject() !== null;
}

/** Downloads the current project as a standalone .json file — a backup
 * that's completely independent of localStorage, browser, port, or
 * private-mode quirks. Re-load it any time with importProject(). */
export function exportProject(projectName: string, script: VideoScript, voiceover: Record<string, string>): void {
  if (typeof window === 'undefined' || typeof document === 'undefined') return;
  const json = serializeProject(projectName, script, voiceover);
  const blob = new Blob([json], { type: 'application/json' });
  const url = URL.createObjectURL(blob);
  const safeName = (projectName || 'sprout-studio-project').trim().replace(/[^a-z0-9-_]+/gi, '-').replace(/^-+|-+$/g, '') || 'sprout-studio-project';
  const a = document.createElement('a');
  a.href = url;
  a.download = `${safeName}.json`;
  document.body.appendChild(a);
  a.click();
  document.body.removeChild(a);
  URL.revokeObjectURL(url);
}

/** Reads a project from an uploaded .json file (e.g. one saved by
 * exportProject()). Returns null — and logs why to console — if the file
 * isn't a valid project. */
export async function importProject(file: File): Promise<PersistedProject | null> {
  const text = await file.text();
  return parsePersistedProject(text, `Import from "${file.name}"`);
}

