import React from "react";
import { Composition } from "remotion";
import { UniversityScene } from "./UniversityScene";

export const RemotionRoot: React.FC = () => {
  return (
    <Composition
      id="UniversityComedy"
      component={UniversityScene}
      durationInFrames={2160}
      fps={30}
      width={1080}
      height={1920}
    />
  );
};
