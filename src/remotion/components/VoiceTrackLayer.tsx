import React from 'react';
import { Audio, staticFile } from 'remotion';

export const VoiceTrackLayer: React.FC<{ src?: string; volume?: number }> = ({ src, volume = 1.0 }) => {
  if (!src) return null;
  return <Audio src={staticFile(src)} volume={volume} />;
};
