// Poses the world, cast and camera for one frame.
import * as THREE from "three";
import { at, ramp, kick, clamp01, shotAt, ShotId } from "./story";
import { World, FOCUS, panelPos } from "./world";
import { Stage, MAYOR, GUS, FOLK, sparkle, flame, smoke, magnifier, mudBall } from "./cast";
import type { Expr } from "./toon";

type V = [number, number, number];
const mix = (a: V, b: V, k: number) => a.map((v, i) => v + (b[i] - v) * k) as V;
export type Look = { cInf: number; focus: number };

export const direct = (f: number, W: World, S: Stage, cam: THREE.PerspectiveCamera, sun: THREE.DirectionalLight): Look => {
  const shot = shotAt(f), id: ShotId = shot.id, t = f - shot.a, p = t / (shot.b - shot.a);
  S.hideAll();

  // ---- world state ----
  const rise = ramp(f, at("builds"), at("glass") + 8);
  const built = !["hook", "jail"].includes(id) && (id !== "build" || rise > 0);
  W.hall.visible = built;
  W.hall.children.forEach((c, i) => (c.position.y = id === "build" ? -12 * (1 - clamp01(rise * 1.6 - Math.abs(i - 4) * 0.12)) : 0));
  const melt = ramp(f, at("melts") - 8, at("melts") + 22);
  W.figure.scale.set(1 + 0.45 * melt, 1 - 0.68 * melt, 1 + 0.45 * melt);
  W.head.position.set(0.25 * melt, 1.65 - 0.45 * melt, 0.2 * melt); W.head.rotation.z = -0.6 * melt;
  W.puddle.visible = melt > 0.02; W.puddle.scale.set(melt, 1, melt);
  W.statue.visible = built;
  const smear = id === "mud" ? ramp(f, at("smears") - 4, at("mud")  + 10) : id === "law" ? 1 : 0;
  W.muds.forEach((m, i) => { const k = clamp01(smear * W.muds.length - i); m.visible = built && k > 0; m.scale.setScalar(m.userData.size * k); });
  if (id === "melt") W.setBeams(1, 1);
  else if (id === "hat") W.setBeams(1, 0.8);
  else if (id === "explain") W.setBeams(ramp(f, at("curved"), at("spot") + 4), 1);
  else if (id === "mud") W.setBeams(1, 1 - smear);
  else W.setBeams(0);
  if (W.spot.visible) W.spot.scale.multiplyScalar(1 + 0.08 * Math.sin(f * 1.7));
  W.clouds.forEach((c, i) => (c.position.x = -90 + i * 30 + f * 0.012));
  W.toasts.forEach((tm, i) => {
    const t0 = at("toast") + i * 5, k = (f - t0) / FPS_;
    const air = k > 0 ? Math.max(0, 3.6 * k - 4.2 * k * k) : 0;
    tm.position.y = 1.15 + (k > 0 ? 0.22 : 0) + air;
    tm.rotation.z = air * (i - 1) * 0.9;
  });

  // ---- camera ----
  let pos: V, look: V, fov = 45, roll = 0, cInf = 0, focus: V | null = null;
  const stand = (expr: Expr, extra: object = {}) => ({ mode: "stand" as const, expr, blink: (f + 13) % 47 < 4, ...extra });
  switch (id) {
    case "hook": {
      pos = mix([0, 3, 10], [0, 2.3, 5.8], ramp(f, 0, shot.b + 6)); look = [0, 2.9, -4]; fov = 52;
      S.actor("a", FOLK[0], stand("smile", { wave: Math.sin(f * 0.7) }), -1.5, 0, 0.6, 1, (pen) => pen.ell(470, 330, 46, 34, "#8fe0ff", 8));
      S.actor("b", FOLK[1], stand("nervous", { wave: Math.sin(f * 0.9 + 2), seed: 4 }), 1.55, 0, -0.8, 1, (pen) => pen.ell(478, 320, 46, 34, "#8fe0ff", 8));
      S.actor("c", MAYOR, stand("grin", { seed: 2 }), 0.2, 0, -3.2, 1.05);
      for (let i = 0; i < 4; i++) {
        const k = ((f + i * 11) % 34) / 34;
        S.effect("s" + i, [-4.6, 4.6, -4.4, 4.4][i], [5, 3, 2.9, 5.1][i], [-2.4, -3.2, -6.8, -7.6][i] + 1.8, 1.5 * Math.sin(Math.PI * k) + 0.01, sparkle, k);
      }
      break;
    }
    case "jail": {
      pos = mix([60, 1.75, 5.4], [60, 1.75, 4.2], p); look = [60, 2.05, 0]; fov = 36; cInf = 8; focus = [60, 1.7, -0.3];
      S.actor("gus", GUS, stand(f >= at("jail") ? "pained" : "neutral", { seed: 3 }), 60, 0, -0.35);
      break;
    }
    case "build": {
      const k = ramp(f, at("builds") - 12, at("glass"));
      pos = mix([0.6, 2, 6], [0, 6.5, 14], k); look = mix([0, 1.9, -3], [0, 4.6, -18], k); fov = 50;
      const big = f >= at("shine", 2) ? "grin" : "smile";
      S.actor("m", MAYOR, stand(f >= at("builds") ? "laugh" : big, { wave: f >= at("builds") ? Math.sin(f * 0.8) : undefined, seed: 2 }), -0.8 * k, 0, -0.5 - 6 * k);
      if (f >= at("builds")) for (let i = 0; i < 6; i++) {
        const q = clamp01((f - at("builds") - i * 4) / 30);
        if (q > 0 && q < 1) S.effect("d" + i, -6 + i * 2.4, 0.6 + q, -20 + Math.abs(i - 2.5) * 1.2, 1.5 + 2.5 * q, smoke);
      }
      break;
    }
    case "sparkle": {
      pos = mix([-1.5, 3, 1], [0.3, 3.4, -1.5], p); look = [0, 5.6, -21]; fov = 46; roll = -0.06;
      [[2, 4], [5, 2], [6, 4], [3, 1]].forEach(([c, r], i) => {
        const v = panelPos(c, r, 0.6), k = clamp01((f - at("sparkles") - i * 3 + 6) / 16);
        if (k > 0 && k < 1) S.effect("s" + i, v.x, v.y, v.z, 3.4 * Math.sin(Math.PI * k), sparkle, k);
      });
      break;
    }
    case "toast": {
      pos = mix([-60, 2, 5.6], [-60, 1.9, 4.6], p); look = [-60, 1.9, -0.5]; fov = 42; cInf = 5; focus = [-60, 1.4, -0.1];
      const pop = f >= at("toast");
      S.actor("baker", FOLK[2], stand(pop ? "shock" : "smile", { seed: 5 }), -60.72, 0.1, -0.75, 1.05);
      S.effect("beam", -60 + 0.95, 2.15, -0.9, 0.5 + 0.12 * Math.sin(f), sparkle, f * 0.1);
      if (pop) S.effect("puff", -59.9, 1.45, -0.2, 0.35, smoke);
      break;
    }
    case "melt": {
      pos = mix([2.2, 2.6, -8], [1, 2.4, -10], p); look = [0, 3, FOCUS.z]; fov = 48; cInf = 7; focus = [0, 2.2, FOCUS.z]; roll = 0.07;
      S.actor("a", FOLK[0], stand(melt > 0.1 ? "shock" : "neutral"), -1.75, 0, -15.6);
      break;
    }
    case "hat": {
      const fire = at("hat"), bad = f >= at("unluckily");
      pos = bad ? mix([0, 2.1, -4.6], [0, 2.2, -5.4], ramp(f, at("unluckily"), shot.b)) : mix([0, 2, -3.6], [0, 2, -4], p);
      look = [0, 2.45, -10]; fov = 40; cInf = 9; focus = [0, 1.9, -10];
      roll = kick(f, fire, 0.07);
      const on = f >= fire, run = on ? Math.sin((f - fire) * 0.55) * 0.35 : 0;
      S.actor("m", MAYOR, stand(on ? "shock" : bad ? "nervous" : "relief_open", { seed: 2, wave: on ? Math.sin(f * 1.5) : undefined, mode: on ? "fall" : "stand" }), run, 0, -10);
      if (!on) {
        S.actor("a", FOLK[0], stand("relief"), -1.3, 0, -10.6);
        S.actor("b", FOLK[1], stand("smile", { seed: 4 }), 1.3, 0, -10.6);
      } else {
        S.effect("fire", run, 2.3, -9.9, 0.85 * clamp01((f - fire + 2) / 5), flame(f));
        S.effect("smk", run + 0.2, 2.8 + ((f % 20) / 60), -10.05, 0.45, smoke);
      }
      break;
    }
    case "explain": {
      const k = ramp(f, shot.a, at("spot"));
      pos = mix([2.5, 8, 5], [0.8, 11, 0], k); look = [0, 3.6, -18]; fov = 52;
      const z = at("blazing");
      if (f >= z) roll = kick(f, z, 0.04);
      if (f >= at("magnifying")) {
        const s = ramp(f, at("magnifying"), at("magnifying") + 7);
        // fixed in front of the lens, below the caption
        cam.position.set(...pos); cam.lookAt(...look); cam.updateMatrixWorld();
        const v = new THREE.Vector3(0.05, -1.15, -4.5).applyMatrix4(cam.matrixWorld);
        S.effect("mag", v.x, v.y, v.z, 1.5 * s + 0.01, magnifier);
      }
      break;
    }
    case "hero": {
      pos = mix([60, 1.7, 4.4], [60, 1.72, 3.2], ramp(f, shot.a, shot.b)); look = [60, 2.05, 0]; fov = 36; cInf = 10; focus = [60, 1.7, -0.3]; roll = 0.05;
      S.actor("gus", GUS, stand(f >= at("save") ? "grin" : "stern", { seed: 3 }), 60, 0, -0.35);
      break;
    }
    case "mud": {
      pos = mix([-1, 3.2, 1], [0, 4, -0.5], p); look = [0, 4, -20]; fov = 50;
      const throwing = Math.sin(f * 0.9);
      S.actor("gus", GUS, stand("laugh", { seed: 3, wave: throwing }), -1.1, 0, -9, 1.15, (pen) => pen.ell(480, 330, 52, 46, "#6b4226", 8));
      for (let i = 0; i < 3; i++) {
        const k = ((f - shot.a + i * 5) % 15) / 15, to = panelPos([1, 6, 4][i], [3, 2, 4][i], 0.5);
        const v = new THREE.Vector3(-0.4, 2.4, -9).lerp(to, k); v.y += 2.5 * Math.sin(Math.PI * k);
        S.effect("b" + i, v.x, v.y, v.z, 0.9, mudBall, k * 7);
      }
      break;
    }
    case "law": {
      const k = ramp(f, shot.a, at("clean") + 10);
      pos = mix([60, 1.75, 4], [60.25, 1.8, 6], k); look = [60.15, 2, 0]; fov = 38; cInf = 6 * (1 - k); focus = [60, 1.7, -0.3];
      const caught = f >= at("illegal", 11);
      S.actor("m", MAYOR, stand(caught ? "pained" : "nervous", { seed: 2 }), 60, 0, -0.35, 0.95);
      S.actor("gus", GUS, stand(f >= at("clean") ? "laugh" : "grin", { seed: 3, facing: -1 }), 60.75, 0, 1.1, 0.85);
      if (f >= at("clean")) S.effect("s", 59.55, 2.25, 0.35, 0.6 * Math.abs(Math.sin((f - at("clean")) * 0.2)) + 0.01, sparkle);
      roll = kick(f, at("illegal", 11), 0.05);
      break;
    }
  }
  cam.position.set(...pos); cam.fov = fov; cam.updateProjectionMatrix();
  cam.lookAt(...look); cam.rotateZ(roll);
  cam.updateMatrixWorld();
  S.face(cam);
  W.sky.position.copy(cam.position);
  sun.target.position.set(...look); sun.position.set(look[0] - 9, look[1] + 18, look[2] + 14); sun.target.updateMatrixWorld();
  const dist = new THREE.Vector3(...(focus ?? look)).distanceTo(cam.position);
  return { cInf, focus: dist };
};
const FPS_ = 30;
