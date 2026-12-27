import React from "react";
import { Composition, registerRoot } from "remotion";
import "@fontsource/montserrat/latin-900.css";
import { Short } from "./Short";
import { FPS, TOTAL } from "./story";

registerRoot(() => <Composition id="ShinyTown" component={Short} durationInFrames={TOTAL} fps={FPS} width={1080} height={1920} />);
