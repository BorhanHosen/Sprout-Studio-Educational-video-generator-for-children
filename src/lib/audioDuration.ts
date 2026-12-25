// Measures how long an audio file actually plays for, in seconds — used to
// auto-size a scene's duration around its narration (see adjustSceneDurationForVoice
// in lib/store.ts) so a slow voiceover never gets cut off mid-sentence by the
// scene's Sequence boundary in MainComposition.tsx.

export function measureAudioDuration(url: string): Promise<number> {
  return new Promise((resolve, reject) => {
    if (typeof Audio === 'undefined') {
      reject(new Error('Audio API unavailable in this environment'));
      return;
    }

    const audio = new Audio();
    let settled = false;

    function finish(value: number | null, err?: Error) {
      if (settled) return;
      settled = true;
      audio.removeEventListener('loadedmetadata', onLoadedMetadata);
      audio.removeEventListener('error', onError);
      if (value != null && Number.isFinite(value) && value > 0) resolve(value);
      else reject(err ?? new Error('Could not determine audio duration'));
    }

    function onLoadedMetadata() {
      if (Number.isFinite(audio.duration) && audio.duration > 0) {
        finish(audio.duration);
        return;
      }
      // Some MP3 encodings report Infinity/NaN duration until the browser
      // has scanned the whole file. Seeking near the end forces Chrome/
      // Firefox to recompute it — a well-known workaround for this quirk.
      audio.addEventListener(
        'timeupdate',
        () => {
          const seeked = audio.duration;
          audio.currentTime = 0;
          finish(Number.isFinite(seeked) ? seeked : null);
        },
        { once: true }
      );
      audio.currentTime = 1e101;
    }

    function onError() {
      finish(null, new Error(`Failed to load audio metadata for ${url}`));
    }

    audio.addEventListener('loadedmetadata', onLoadedMetadata);
    audio.addEventListener('error', onError);
    audio.preload = 'metadata';
    audio.src = url;
  });
}
