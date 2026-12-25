import React from 'react';
import {Composition} from 'remotion';
import '@fontsource/noto-sans-telugu/500.css';
import '@fontsource/noto-sans-telugu/800.css';
import {UniversityScene} from './UniversityScene';

export const Root: React.FC = () => (
  <Composition id="UniversityComedy" component={UniversityScene} durationInFrames={2160} fps={30} width={1080} height={1920} />
);
