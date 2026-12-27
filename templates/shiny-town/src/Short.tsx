import React, { useEffect, useMemo, useState } from "react";
import * as THREE from "three";
import { AbsoluteFill, continueRender, delayRender, useCurrentFrame } from "remotion";
import { ThreeCanvas } from "@remotion/three";
import { useThree } from "@react-three/fiber";
import { EffectComposer } from "@react-three/postprocessing";
import { BlendFunction, BloomEffect, ToneMappingEffect, ToneMappingMode } from "postprocessing";
import { buildWorld } from "./world";
import { Stage } from "./cast";
import { direct } from "./direct";
import { InkPass } from "./ink";
import { LensBlur } from "./lensblur";
import { Captions } from "./Captions";
import { at } from "./story";

const Scene: React.FC = () => {
  const f = useCurrentFrame();
  const camera = useThree((s) => s.camera) as THREE.PerspectiveCamera;
  const scene = useThree((s) => s.scene);
  const set = useMemo(() => {
    const world = buildWorld(), stage = new Stage();
    const sun = new THREE.DirectionalLight("#fff1d8", 2.3);
    sun.castShadow = true; sun.shadow.mapSize.set(2048, 2048); sun.shadow.bias = -0.0005; sun.shadow.normalBias = 0.04;
    Object.assign(sun.shadow.camera, { left: -22, right: 22, top: 22, bottom: -22, near: 1, far: 70 });
    const hemi = new THREE.HemisphereLight("#cfe0ff", "#8a6a74", 1.25);
    return { world, stage, sun, hemi };
  }, []);
  const fx = useMemo(() => ({
    ink: new InkPass(scene, camera),
    lens: new LensBlur({ maxCoC: 24, nearScale: 1.2 }),
    bloom: new BloomEffect({ blendFunction: BlendFunction.ADD, intensity: 0.6, luminanceThreshold: 1.0, mipmapBlur: true, radius: 0.6 }),
    tone: new ToneMappingEffect({ mode: ToneMappingMode.NEUTRAL }),
  }), [camera, scene]);
  if (!scene.fog) scene.fog = new THREE.Fog("#bcd4ea", 35, 220);
  const look = direct(f, set.world, set.stage, camera, set.sun);
  fx.lens.focus = Math.max(0.3, look.focus);
  fx.lens.cInf = look.cInf;
  return (
    <>
      <primitive object={set.world.root} />
      <primitive object={set.stage.root} />
      <primitive object={set.sun} />
      <primitive object={set.sun.target} />
      <primitive object={set.hemi} />
      <EffectComposer multisampling={4}>
        <primitive object={fx.ink} dispose={null} />
        <primitive object={fx.lens.pre} dispose={null} />
        <primitive object={fx.lens.main} dispose={null} />
        <primitive object={fx.bloom} dispose={null} />
        <primitive object={fx.tone} dispose={null} />
      </EffectComposer>
    </>
  );
};

/** block the frame until the caption font is ready */
const useFont = () => {
  const [handle] = useState(() => delayRender("font"));
  useEffect(() => { document.fonts.load("900 92px Montserrat").then(() => continueRender(handle)); }, [handle]);
};

export const Short: React.FC = () => {
  const f = useCurrentFrame();
  useFont();
  const flashAt = at("just") - 2; // white flash after the hook
  const flash = [1, 0.7, 0.4, 0.15][f - flashAt] ?? 0;
  return (
    <AbsoluteFill style={{ background: "#bcd4ea" }}>
      <ThreeCanvas width={1080} height={1920} shadows={{ type: THREE.PCFShadowMap }} gl={{ antialias: false, stencil: false }} camera={{ fov: 45, near: 0.2, far: 700 }}>
        <Scene />
      </ThreeCanvas>
      {flash > 0 && <AbsoluteFill style={{ background: "#fff", opacity: flash }} />}
      <Captions />
    </AbsoluteFill>
  );
};
