import React from 'react';
import { AbsoluteFill, Img } from 'remotion';

export const SceneContainer: React.FC<{ children: React.ReactNode; backgroundSrc?: string }> = ({
  children,
  backgroundSrc,
}) => {
  return (
    <AbsoluteFill
      style={{
        background: 'linear-gradient(160deg,#EDE9FB,#FDEFD9 60%,#E4F5EE)',
        fontFamily: 'Fredoka, sans-serif',
      }}
    >
      {backgroundSrc && (
        <Img src={backgroundSrc} style={{ position: 'absolute', inset: 0, width: '100%', height: '100%', objectFit: 'cover' }} />
      )}
      <AbsoluteFill style={{ justifyContent: 'center', alignItems: 'center' }}>{children}</AbsoluteFill>
    </AbsoluteFill>
  );
};
