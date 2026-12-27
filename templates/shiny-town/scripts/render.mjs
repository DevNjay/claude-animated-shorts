// node scripts/render.mjs stills 0,150,300 [scale]   -> out/stills/f<frame>.jpg
// node scripts/render.mjs video [scale]              -> out/shiny-town.mp4 (muxes out/mix.wav if present)
// Frames are rendered one by one and encoded with the ffmpeg that ships with Remotion, which also works on
// Linux systems too old for Remotion's own video renderer. CHROME_PATH overrides the browser.
import { bundle } from "@remotion/bundler";
import { openBrowser, renderStill, selectComposition } from "@remotion/renderer";
import { execFileSync } from "node:child_process";
import fs from "node:fs";
import path from "node:path";

const [mode = "video", a, b] = process.argv.slice(2);
const stills = mode === "stills";
const scale = Number((stills ? b : a) ?? (stills ? 0.5 : 1));
let browserExecutable = process.env.CHROME_PATH ?? null;
let gl = process.env.REMOTION_GL ?? "angle";
if (!browserExecutable && process.platform === "linux") {
  const chromium = (await import("@sparticuz/chromium")).default;
  browserExecutable = await chromium.executablePath();
  gl = process.env.REMOTION_GL ?? "swangle";
}
const chromiumOptions = { gl };
const serveUrl = await bundle({ entryPoint: path.resolve("src/index.tsx"), publicDir: path.resolve("public") });
const composition = await selectComposition({ serveUrl, id: "ShinyTown", browserExecutable, chromiumOptions });
const dir = stills ? "out/stills" : "out/frames";
fs.mkdirSync(dir, { recursive: true });
const frames = stills ? a.split(",").map(Number) : [...Array(composition.durationInFrames).keys()];
const name = (f) => path.join(dir, `f${String(f).padStart(4, "0")}.jpg`);
const workers = Math.min(Number(process.env.WORKERS ?? 4), frames.length);
let next = 0, done = 0;
const t0 = Date.now();
await Promise.all(Array.from({ length: workers }, async () => {
  const puppeteerInstance = await openBrowser("chrome", { browserExecutable, chromiumOptions });
  while (next < frames.length) {
    const frame = frames[next++];
    await renderStill({ composition, serveUrl, frame, output: name(frame), imageFormat: "jpeg", jpegQuality: 94, scale,
      puppeteerInstance, browserExecutable, chromiumOptions, timeoutInMilliseconds: 180000,
      onBrowserLog: (l) => { if (l.type === "error") console.log(l.text.slice(0, 400)); } });
    if (++done % 50 === 0 || done === frames.length) console.log(`${done}/${frames.length} frames, ${((Date.now() - t0) / 1000).toFixed(0)} s`);
  }
  await puppeteerInstance.close({ silent: true });
}));

if (!stills) {
  const bin = fs.readdirSync("node_modules/@remotion").find((d) => d.startsWith("compositor-"));
  const lib = path.resolve("node_modules/@remotion", bin);
  const ffmpeg = path.join(lib, process.platform === "win32" ? "ffmpeg.exe" : "ffmpeg");
  const audio = fs.existsSync("out/mix.wav");
  execFileSync(ffmpeg, ["-v", "error", "-y", "-framerate", "30", "-i", `${dir}/f%04d.jpg`,
    ...(audio ? ["-i", "out/mix.wav", "-map", "0:v:0", "-map", "1:a:0", "-c:a", "aac", "-b:a", "256k"] : []),
    "-c:v", "libx264", "-crf", "18", "-pix_fmt", "yuv420p", "-movflags", "+faststart", "-shortest", "out/shiny-town.mp4"],
    { stdio: "inherit", env: { ...process.env, LD_LIBRARY_PATH: lib, DYLD_LIBRARY_PATH: lib } });
  console.log("out/shiny-town.mp4");
}
process.exit(0);
