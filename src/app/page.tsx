'use client';

import React, { useEffect, useState } from 'react';
import { useStudioStore, DEFAULT_PROJECT_NAME } from '../lib/store';
import { useAssetLibrary } from '../lib/assetLibraryStore';
import { useVoiceover } from '../lib/voiceoverStore';
import { VideoScript } from '../types/scene';
import { TopBar } from '../components/TopBar';
import { TemplateFilmstrip } from '../components/Sidebar/TemplateFilmstrip';
import { JsonPanel } from '../components/Sidebar/JsonPanel';
import { SceneRail } from '../components/Sidebar/SceneRail';
import { SceneFields } from '../components/Sidebar/SceneFields';
import { AssetsPanel } from '../components/Sidebar/AssetsPanel';
import { CanvasToolbar } from '../components/Main/CanvasToolbar';
import { PreviewStage } from '../components/Main/PreviewStage';
import { BatchPanel, BatchRecord } from '../components/Main/BatchPanel';
import { NarrationPanel } from '../components/Main/NarrationPanel';
import { SettingsRow } from '../components/Main/SettingsRow';
import { saveProject, loadProject, clearSavedProject, exportProject, importProject } from '../lib/projectPersistence';

export default function StudioPage() {
  const store = useStudioStore();
  const customAssets = useAssetLibrary((s) => s.custom);
  const assetLibrary = useAssetLibrary((s) => s.library);
  const fetchAssetLibrary = useAssetLibrary((s) => s.fetchLibrary);
  const voiceover = useVoiceover((s) => s.voiceover);
  const fetchProviders = useVoiceover((s) => s.fetchProviders);
  const hydrateVoiceover = useVoiceover((s) => s.hydrate);
  const clearVoiceover = useVoiceover((s) => s.clear);
  const [theme, setTheme] = useState<'light' | 'dark'>('light');
  const [projectName, setProjectName] = useState(DEFAULT_PROJECT_NAME);
  const [batchRecords, setBatchRecords] = useState<BatchRecord[] | null>(null);
  const [exporting, setExporting] = useState(false);
  const [exportingAudio, setExportingAudio] = useState<'mp3' | 'wav' | null>(null);
  const [saveStatus, setSaveStatus] = useState<'idle' | 'saved' | 'error'>('idle');
  // Collapsible sidebars — more room for the preview on smaller windows.
  // Persisted as a plain UI preference (not part of the project itself).
  const [leftSidebarOpen, setLeftSidebarOpen] = useState(true);
  const [rightSidebarOpen, setRightSidebarOpen] = useState(true);

  // Previewing a batch item shows it in the main player without touching the
  // scenes/settings you're actively editing — "back to my video" clears it.
  const [previewScript, setPreviewScript] = useState<VideoScript | null>(null);
  const [previewingBatchIndex, setPreviewingBatchIndex] = useState<number | null>(null);

  useEffect(() => {
    document.body.setAttribute('data-theme', theme);
  }, [theme]);

  useEffect(() => {
    fetchAssetLibrary();
    fetchProviders();
  }, [fetchAssetLibrary, fetchProviders]);

  // Continue where you left off: on first load, restore whatever was last
  // saved via the "Save project" button, if anything. Runs once.
  useEffect(() => {
    const saved = loadProject();
    if (saved) {
      store.loadScript(saved.script);
      setProjectName(saved.projectName);
      hydrateVoiceover(saved.voiceover);
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  // Sidebar open/closed is a small UI preference, not part of the project
  // data — kept separate from Save/Export project on purpose. Restored on
  // load so the layout doesn't jump around when you reopen the app.
  useEffect(() => {
    try {
      const left = window.localStorage.getItem('sprout-studio:leftSidebarOpen');
      const right = window.localStorage.getItem('sprout-studio:rightSidebarOpen');
      if (left != null) setLeftSidebarOpen(left === '1');
      if (right != null) setRightSidebarOpen(right === '1');
    } catch {
      // Non-fatal — just keep both sidebars open.
    }
  }, []);

  function toggleLeftSidebar() {
    setLeftSidebarOpen((prev) => {
      const next = !prev;
      try {
        window.localStorage.setItem('sprout-studio:leftSidebarOpen', next ? '1' : '0');
      } catch {
        // Non-fatal.
      }
      return next;
    });
  }

  function toggleRightSidebar() {
    setRightSidebarOpen((prev) => {
      const next = !prev;
      try {
        window.localStorage.setItem('sprout-studio:rightSidebarOpen', next ? '1' : '0');
      } catch {
        // Non-fatal.
      }
      return next;
    });
  }

  function handleSave() {
    const ok = saveProject(projectName, store.toScript(), voiceover);
    setSaveStatus(ok ? 'saved' : 'error');
    window.setTimeout(() => setSaveStatus('idle'), 2200);
  }

  function handleReset() {
    const confirmed = window.confirm(
      'Reset project? This discards your current changes and restores the default starter video. This cannot be undone.'
    );
    if (!confirmed) return;
    clearSavedProject();
    store.resetToDefault();
    setProjectName(DEFAULT_PROJECT_NAME);
    clearVoiceover();
    setBatchRecords(null);
    clearBatchPreview();
    setSaveStatus('idle');
  }

  function handleExportProject() {
    exportProject(projectName, store.toScript(), voiceover);
  }

  async function handleImportProject(file: File) {
    const imported = await importProject(file);
    if (!imported) {
      window.alert(
        `Couldn't read "${file.name}" as a Sprout Studio project. Check the browser console for details, or make sure it's a .json file exported from Sprout Studio.`
      );
      return;
    }
    store.loadScript(imported.script);
    setProjectName(imported.projectName);
    hydrateVoiceover(imported.voiceover);
    // Imported project becomes the one that auto-restores next time, too.
    saveProject(imported.projectName, imported.script, imported.voiceover);
    setBatchRecords(null);
    clearBatchPreview();
    setSaveStatus('idle');
  }

  const selectedScene = store.scenes[store.selectedSceneIndex];
  const itemCount = store.itemCount();
  const itemIndexOf =
    selectedScene?.type === 'item'
      ? store.scenes.filter((s) => s.type === 'item').indexOf(selectedScene) + 1
      : 0;

  const compBase = store.activeTemplate.replace(/\s+/g, '');
  let compLabel = `src/compositions/${compBase}/Scene.tsx`;
  if (selectedScene) {
    if (selectedScene.type === 'intro') compLabel = `src/compositions/${compBase}/Scene_Intro.tsx`;
    else if (selectedScene.type === 'item')
      compLabel = `src/compositions/${compBase}/Scene_${String(itemIndexOf).padStart(2, '0')}_${selectedScene.name.replace(/\s+/g, '')}.tsx`;
    else if (selectedScene.type === 'quiz') compLabel = `src/compositions/${compBase}/Scene_Quiz.tsx`;
    else compLabel = `src/compositions/${compBase}/Scene_Outro.tsx`;
  }
  if (previewingBatchIndex !== null) {
    compLabel = `batch queue — item ${previewingBatchIndex + 1}`;
  }

  function handleBatchPreview(script: VideoScript, index: number) {
    setPreviewScript(script);
    setPreviewingBatchIndex(index);
  }

  function clearBatchPreview() {
    setPreviewScript(null);
    setPreviewingBatchIndex(null);
  }

  async function handleExport() {
    setExporting(true);
    try {
      const res = await fetch('/api/render', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ script: store.toScript(), customAssets, voiceover }),
      });
      if (!res.ok) throw new Error('Render failed');
      const blob = await res.blob();
      const url = URL.createObjectURL(blob);
      const a = document.createElement('a');
      a.href = url;
      a.download = `${projectName.replace(/\s+/g, '-').toLowerCase()}.mp4`;
      a.click();
      URL.revokeObjectURL(url);
    } catch (e) {
      alert('Export failed. Check the server logs — Remotion server-side rendering needs Chrome headless installed (see README).');
    } finally {
      setExporting(false);
    }
  }

  async function handleExportAudio(format: 'mp3' | 'wav') {
    setExportingAudio(format);
    try {
      const res = await fetch('/api/render-audio', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ script: store.toScript(), customAssets, voiceover, format }),
      });
      if (!res.ok) throw new Error('Audio render failed');
      const blob = await res.blob();
      const url = URL.createObjectURL(blob);
      const a = document.createElement('a');
      a.href = url;
      a.download = `${projectName.replace(/\s+/g, '-').toLowerCase()}.${format}`;
      a.click();
      URL.revokeObjectURL(url);
    } catch (e) {
      alert('Audio export failed. Check the server logs — Remotion server-side rendering needs Chrome headless installed (see README).');
    } finally {
      setExportingAudio(null);
    }
  }

  const displayScript = previewScript ?? store.toScript();

  return (
    <div className="h-screen flex flex-col" style={{ background: 'var(--paper)', color: 'var(--ink)' }}>
      <TopBar
        theme={theme}
        onToggleTheme={() => setTheme((t) => (t === 'light' ? 'dark' : 'light'))}
        projectName={projectName}
        onProjectNameChange={setProjectName}
        onSave={handleSave}
        onReset={handleReset}
        onExportProject={handleExportProject}
        onImportProject={handleImportProject}
        saveStatus={saveStatus}
      />

      <div className="flex-1 flex min-h-0">
        {/* LEFT SIDEBAR — template, JSON, scenes, scene details, per-scene assets */}
        <div className="flex-shrink-0 flex min-h-0" style={{ background: 'var(--panel)' }}>
          <div
            className="flex flex-col transition-all duration-200 ease-in-out"
            style={{
              width: leftSidebarOpen ? 392 : 0,
              opacity: leftSidebarOpen ? 1 : 0,
              overflowX: 'hidden',
              overflowY: leftSidebarOpen ? 'auto' : 'hidden',
              borderRight: leftSidebarOpen ? '1px solid var(--line)' : 'none',
            }}
          >
            <div style={{ width: 392 }}>
              <TemplateFilmstrip active={store.activeTemplate} onSelect={store.selectTemplate} />

              <JsonPanel
                onLoadScript={(script) => {
                  store.loadScript(script);
                  setBatchRecords(null);
                  clearBatchPreview();
                }}
                onLoadBatch={(records) => {
                  setBatchRecords(records as BatchRecord[]);
                  clearBatchPreview();
                }}
              />

              <SceneRail
                scenes={store.scenes}
                selectedIndex={store.selectedSceneIndex}
                itemCount={itemCount}
                onSelect={store.selectScene}
                onAddItem={store.addItem}
                onRemoveItem={store.removeItem}
                onItemCountDelta={(d) => store.setItemCount(Math.max(1, Math.min(10, itemCount + d)))}
              />

              <div className="side-section" style={{ padding: '20px 22px', borderBottom: '1px solid var(--line)' }}>
                <div className="flex items-baseline justify-between mb-[13px]">
                  <h2 className="display font-semibold text-[14.5px] m-0">Scene details</h2>
                  <span className="text-[11.5px]" style={{ color: 'var(--ink-faint)' }}>
                    {store.selectedSceneIndex + 1} of {store.scenes.length}
                  </span>
                </div>
                {selectedScene && (
                  <SceneFields
                    scene={selectedScene}
                    activeTemplate={store.activeTemplate}
                    itemCount={itemCount}
                    itemIndex={itemIndexOf}
                    onChange={(patch) => store.updateScene(store.selectedSceneIndex, patch)}
                    library={assetLibrary}
                    sceneIndex={store.selectedSceneIndex}
                  />
                )}
              </div>

              <AssetsPanel
                sceneType={selectedScene?.type}
                currentMascot={selectedScene?.mascotPose}
                currentObject={selectedScene?.type === 'item' ? selectedScene.objectAsset : undefined}
                currentBackground={store.background}
                currentMusic={store.music}
                currentWatermark={store.watermark}
                watermarkPosition={store.watermarkPosition}
                watermarkOpacity={store.watermarkOpacity}
                watermarkScale={store.watermarkScale}
                onAssignMascot={(key) => store.updateScene(store.selectedSceneIndex, { mascotPose: key })}
                onAssignObject={(key) => store.updateScene(store.selectedSceneIndex, { objectAsset: key })}
                onAssignBackground={store.setBackground}
                onAssignMusic={store.setMusic}
                onAssignWatermark={store.setWatermark}
                onSetWatermarkPosition={store.setWatermarkPosition}
                onSetWatermarkOpacity={store.setWatermarkOpacity}
                onSetWatermarkScale={store.setWatermarkScale}
              />
            </div>
          </div>

          <button
            onClick={toggleLeftSidebar}
            title={leftSidebarOpen ? 'Hide left sidebar' : 'Show left sidebar'}
            aria-label={leftSidebarOpen ? 'Hide left sidebar' : 'Show left sidebar'}
            className="flex-shrink-0 flex items-center justify-center w-[18px] text-[11px]"
            style={{ background: 'var(--panel-soft)', borderRight: '1px solid var(--line)', color: 'var(--ink-faint)' }}
          >
            {leftSidebarOpen ? '◀' : '▶'}
          </button>
        </div>

        {/* CENTER — just the live preview */}
        <div className="flex-1 flex flex-col min-w-0 overflow-y-auto">
          {previewingBatchIndex !== null && (
            <div className="flex items-center justify-center gap-2.5 px-4 py-2" style={{ background: 'var(--violet-wash)', borderBottom: '1px solid var(--line)' }}>
              <span className="text-[12px] font-semibold" style={{ color: 'var(--violet)' }}>
                👁 Previewing batch item {previewingBatchIndex + 1} — this isn't your current project
              </span>
              <button
                onClick={clearBatchPreview}
                className="text-[11.5px] font-bold rounded-full px-3 py-1"
                style={{ background: 'var(--violet)', color: '#fff' }}
              >
                ◀ Back to my video
              </button>
            </div>
          )}
          <PreviewStage
            script={displayScript}
            compLabel={compLabel}
            customAssets={customAssets}
            voiceover={previewingBatchIndex !== null ? undefined : voiceover}
          />
        </div>

        {/* RIGHT SIDEBAR — canvas/media settings, narration, batch queue, export */}
        <div className="flex-shrink-0 flex min-h-0" style={{ background: 'var(--panel)' }}>
          <button
            onClick={toggleRightSidebar}
            title={rightSidebarOpen ? 'Hide right sidebar' : 'Show right sidebar'}
            aria-label={rightSidebarOpen ? 'Hide right sidebar' : 'Show right sidebar'}
            className="flex-shrink-0 flex items-center justify-center w-[18px] text-[11px]"
            style={{ background: 'var(--panel-soft)', borderLeft: '1px solid var(--line)', color: 'var(--ink-faint)' }}
          >
            {rightSidebarOpen ? '▶' : '◀'}
          </button>

          <div
            className="flex flex-col transition-all duration-200 ease-in-out"
            style={{
              width: rightSidebarOpen ? 360 : 0,
              opacity: rightSidebarOpen ? 1 : 0,
              overflowX: 'hidden',
              overflowY: rightSidebarOpen ? 'auto' : 'hidden',
              borderLeft: rightSidebarOpen ? '1px solid var(--line)' : 'none',
            }}
          >
            <div style={{ width: 360 }}>
              <CanvasToolbar
                width={store.width}
                height={store.height}
                onSetSize={store.setSize}
                background={store.background}
                onSetBackground={store.setBackground}
                backgroundLibrary={assetLibrary.backgrounds}
                music={store.music}
                onSetMusic={store.setMusic}
                musicVolume={store.musicVolume}
                onSetMusicVolume={store.setMusicVolume}
                musicLibrary={assetLibrary.music}
                iconStyle={store.iconStyle}
                onSetIconStyle={store.setIconStyle}
              />

              <NarrationPanel
                script={store.toScript()}
                voiceVolume={store.voiceVolume}
                onSetVoiceVolume={store.setVoiceVolume}
                voiceTrack={store.voiceTrack}
                onSetVoiceTrack={store.setVoiceTrack}
              />

              {batchRecords && (
                <BatchPanel
                  records={batchRecords}
                  onClose={() => {
                    setBatchRecords(null);
                    clearBatchPreview();
                  }}
                  onPreview={handleBatchPreview}
                  previewingIndex={previewingBatchIndex}
                />
              )}

              <SettingsRow
                fps={store.fps}
                onFpsChange={store.setFps}
                onExport={handleExport}
                exporting={exporting}
                onExportAudio={handleExportAudio}
                exportingAudio={exportingAudio}
              />
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
