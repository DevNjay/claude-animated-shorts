// The town and its sets, built from primitives with painted canvas textures. Three sets share one scene, far apart:
// the square (x = 0), the jail wall (x = 60) and the bakery (x = -60).
import * as THREE from "three";
import { NOINK } from "./ink";

const ramp3 = (() => {
  const t = new THREE.DataTexture(new Uint8Array([150, 150, 150, 255, 205, 205, 205, 255, 255, 255, 255, 255]), 3, 1);
  t.minFilter = t.magFilter = THREE.NearestFilter; t.needsUpdate = true;
  return t;
})();
export const toonMat = (color: THREE.ColorRepresentation, map?: THREE.Texture) =>
  new THREE.MeshToonMaterial({ color, map: map ?? null, gradientMap: ramp3 });

const rnd = (i: number) => { const v = Math.sin(i * 127.1 + 11.3) * 43758.5453; return v - Math.floor(v); };

export const canvasTex = (w: number, h: number, draw: (g: CanvasRenderingContext2D) => void, repeat?: [number, number]) => {
  const c = document.createElement("canvas"); c.width = w; c.height = h;
  draw(c.getContext("2d")!);
  const t = new THREE.CanvasTexture(c);
  t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 8;
  if (repeat) { t.wrapS = t.wrapT = THREE.RepeatWrapping; t.repeat.set(...repeat); }
  return t;
};
/** painted masonry: flat base, tinted blocks, darker seams */
const masonry = (base: string, seam: string, repeat: [number, number], cols = 4, rows = 8) => canvasTex(512, 512, (g) => {
  g.fillStyle = seam; g.fillRect(0, 0, 512, 512);
  const bw = 512 / cols, bh = 512 / rows;
  for (let r = 0; r < rows; r++) for (let c = -1; c < cols; c++) {
    const x = c * bw + (r % 2 ? bw / 2 : 0);
    g.fillStyle = base; g.fillRect(x + 3, r * bh + 3, bw - 6, bh - 6);
    const k = rnd(r * 17 + ((c + cols) % cols) * 3);
    g.fillStyle = k > 0.5 ? `rgba(255,255,255,${(k - 0.5) * 0.25})` : `rgba(60,30,20,${k * 0.25})`;
    g.fillRect(x + 3, r * bh + 3, bw - 6, bh - 6);
  }
}, repeat);
const glassTex = canvasTex(128, 192, (g) => {
  const gr = g.createLinearGradient(0, 0, 128, 192);
  gr.addColorStop(0, "#d9f4ff"); gr.addColorStop(0.45, "#77bfe8"); gr.addColorStop(1, "#3f7fb8");
  g.fillStyle = gr; g.fillRect(0, 0, 128, 192);
  g.strokeStyle = "rgba(255,255,255,.85)"; g.lineWidth = 14;
  g.beginPath(); g.moveTo(18, 110); g.lineTo(90, 20); g.stroke();
  g.lineWidth = 6; g.beginPath(); g.moveTo(48, 130); g.lineTo(104, 62); g.stroke();
});

const box = (p: THREE.Object3D, w: number, h: number, d: number, m: THREE.Material, x: number, y: number, z: number) => {
  const o = new THREE.Mesh(new THREE.BoxGeometry(w, h, d), m);
  o.position.set(x, y, z); o.castShadow = o.receiveShadow = true; p.add(o);
  return o;
};
const cyl = (p: THREE.Object3D, rt: number, rb: number, h: number, m: THREE.Material, x: number, y: number, z: number, n = 20) => {
  const o = new THREE.Mesh(new THREE.CylinderGeometry(rt, rb, h, n), m);
  o.position.set(x, y, z); o.castShadow = o.receiveShadow = true; p.add(o);
  return o;
};
const ball = (p: THREE.Object3D, r: number, m: THREE.Material, x: number, y: number, z: number) => {
  const o = new THREE.Mesh(new THREE.SphereGeometry(r, 24, 18), m);
  o.position.set(x, y, z); o.castShadow = true; p.add(o);
  return o;
};

const cream = () => toonMat("#fff3df"), wood = () => toonMat("#8a5636"), stone = () => toonMat("#b9b2a8");
const glass = new THREE.MeshBasicMaterial({ map: glassTex });

const house = (p: THREE.Object3D, side: -1 | 1, z: number, i: number) => {
  const g = new THREE.Group();
  const h = [6, 7.4, 6.6, 8][i % 4], col = ["#c9664a", "#e8c385", "#d9914f", "#b8735f"][i % 4];
  box(g, 3.6, h, 3, toonMat("#ffffff", masonry(col, "#8a5a48", [1.6, 2.6])), 0, h / 2, 0);
  box(g, 3.8, 0.4, 3.2, stone(), 0, 0.2, 0);
  box(g, 3.9, 0.28, 3.3, cream(), 0, h, 0);
  const roof = new THREE.Mesh(new THREE.ConeGeometry(2.75, 1.9, 4), toonMat(["#5d6b8a", "#8a4b4b", "#4f7a6a"][i % 3]));
  roof.position.y = h + 1.05; roof.rotation.y = Math.PI / 4; roof.castShadow = true; g.add(roof);
  box(g, 0.4, 1.2, 0.4, toonMat("#a85a48"), 0.9, h + 1.3, 0);
  for (let fl = 0; fl < 2; fl++) for (const x of [-0.85, 0.85]) {
    const y = 2.9 + fl * 2.1;
    box(g, 1, 1.35, 0.12, cream(), x, y, 1.52);
    const w = new THREE.Mesh(new THREE.PlaneGeometry(0.82, 1.15), glass); w.position.set(x, y, 1.59); g.add(w);
    box(g, 0.05, 1.15, 0.03, cream(), x, y, 1.61);
    box(g, 1.15, 0.12, 0.3, cream(), x, y - 0.74, 1.6);
  }
  box(g, 1.1, 2, 0.12, wood(), 0, 1.2, 1.52);
  g.position.set(side * 6.4, 0, z); g.rotation.y = -side * Math.PI / 2 * 0.82;
  p.add(g);
};

export const HALL = { cz: -13, r: 9.5, cols: 9, rows: 6, span: 1.95, floor: 1.7 };
export const FOCUS = new THREE.Vector3(0, 2.6, -17);
const panelAngle = (c: number) => -HALL.span / 2 + (HALL.span * (c + 0.5)) / HALL.cols;
export const panelPos = (c: number, r: number, inset = 0) => {
  const a = panelAngle(c), R = HALL.r - inset;
  return new THREE.Vector3(R * Math.sin(a), 1.3 + r * HALL.floor, HALL.cz - R * Math.cos(a));
};

export type World = ReturnType<typeof buildWorld>;
export const buildWorld = () => {
  const root = new THREE.Group();

  // ---- square ----
  const ground = new THREE.Mesh(new THREE.PlaneGeometry(400, 400), toonMat("#ffffff", masonry("#cbb89c", "#8d7c68", [90, 90], 4, 4)));
  ground.rotation.x = -Math.PI / 2; ground.receiveShadow = true; root.add(ground);
  [2, -2.4, -6.8, -11.2].forEach((z, i) => { house(root, -1, z, i); house(root, 1, z - 0.8, i + 2); });

  // the curved glass town hall: one column group per facet so it can rise out of the ground
  const hall = new THREE.Group(); root.add(hall);
  const w = (HALL.r * HALL.span) / HALL.cols;
  for (let c = 0; c < HALL.cols; c++) {
    const a = panelAngle(c), col = new THREE.Group();
    col.position.set(HALL.r * Math.sin(a), 0, HALL.cz - HALL.r * Math.cos(a));
    col.rotation.y = -a;
    const H = HALL.rows * HALL.floor + 0.45;
    box(col, w + 0.06, H, 0.3, cream(), 0, H / 2, -0.2);
    for (let r = 0; r < HALL.rows; r++) {
      const pane = new THREE.Mesh(new THREE.PlaneGeometry(w - 0.18, HALL.floor - 0.18), glass);
      pane.position.set(0, 1.3 + r * HALL.floor, 0); col.add(pane);
    }
    box(col, w + 0.2, 0.35, 0.6, toonMat("#d9a441"), 0, H + 0.15, -0.1);
    hall.add(col);
  }

  // the mayor's statue (melts)
  const statue = new THREE.Group(); statue.position.set(0, 0, FOCUS.z); root.add(statue);
  box(statue, 1.7, 1, 1.7, stone(), 0, 0.5, 0);
  const bronze = toonMat("#e0b04a");
  const figure = new THREE.Group(); figure.position.y = 1; statue.add(figure);
  cyl(figure, 0.34, 0.55, 1.25, bronze, 0, 0.62, 0);
  const head = new THREE.Group(); head.position.y = 1.65; figure.add(head);
  ball(head, 0.46, bronze, 0, 0, 0); cyl(head, 0.3, 0.3, 0.55, bronze, 0, 0.62, 0); cyl(head, 0.52, 0.52, 0.08, bronze, 0, 0.38, 0);
  for (const s of [-1, 1]) { const arm = cyl(figure, 0.09, 0.09, 0.85, bronze, s * 0.55, 0.95, 0); arm.rotation.z = s * 0.7; }
  const puddle = cyl(statue, 1.3, 1.3, 0.05, bronze, 0, 1.03, 0, 40);

  // sun beams: sun -> pane -> focus
  const beamMat = new THREE.MeshBasicMaterial({ color: "#ffe14a", transparent: true, opacity: 0.75, depthWrite: false });
  const beams = new THREE.Group(); root.add(beams);
  const SUN_DIR = new THREE.Vector3(0.05, 0.75, 0.66).normalize();
  const segs: { m: THREE.Mesh; from: THREE.Vector3; to: THREE.Vector3; order: number }[] = [];
  for (const c of [0, 2, 4, 6, 8]) {
    const hit = panelPos(c, 3 + (c % 4 === 0 ? 0 : 1), 0.15);
    for (const [from, to, order] of [[hit.clone().addScaledVector(SUN_DIR, 16), hit, 0], [hit, FOCUS, 1]] as const) {
      const m = new THREE.Mesh(new THREE.CylinderGeometry(0.07, 0.07, 1, 8), beamMat);
      m.layers.set(NOINK); beams.add(m); segs.push({ m, from, to, order });
    }
  }
  const spot = ball(root, 0.55, new THREE.MeshBasicMaterial({ color: new THREE.Color(5, 3.4, 0.9), transparent: true, opacity: 0.95 }), FOCUS.x, FOCUS.y, FOCUS.z);
  spot.castShadow = false; spot.layers.set(NOINK);
  /** grow = 0..1 along the path (first half incoming, second half reflected) */
  const setBeams = (grow: number, alpha = 1) => {
    beams.visible = grow > 0 && alpha > 0.01; beamMat.opacity = 0.75 * alpha;
    for (const s of segs) {
      const k = Math.max(0, Math.min(1, grow * 2 - s.order));
      s.m.visible = k > 0;
      const end = s.from.clone().lerp(s.to, k), d = end.clone().sub(s.from);
      s.m.position.copy(s.from).addScaledVector(d, 0.5);
      s.m.scale.set(1, Math.max(0.001, d.length()), 1);
      s.m.quaternion.setFromUnitVectors(new THREE.Vector3(0, 1, 0), d.normalize());
    }
    spot.visible = grow >= 1 && alpha > 0.01; spot.scale.setScalar(Math.max(0.01, alpha));
  };

  // mud splats on the panes
  const mudMat = toonMat("#6b4226");
  const muds: THREE.Mesh[] = [];
  for (let i = 0; i < 46; i++) {
    const c = (i * 4) % HALL.cols, r = (i * 5 + Math.floor(i / 9)) % HALL.rows;
    const sh = new THREE.Shape();
    for (let k = 0; k <= 20; k++) {
      const t = (k / 20) * Math.PI * 2, R = 0.85 + 0.35 * rnd(i * 31 + (k % 20));
      const x = R * Math.cos(t), y = R * Math.sin(t);
      if (k) sh.lineTo(x, y); else sh.moveTo(x, y);
    }
    const m = new THREE.Mesh(new THREE.ShapeGeometry(sh), mudMat);
    m.position.copy(panelPos(c, r, 0.2 + (i % 7) * 0.012)); m.rotation.y = -panelAngle(c);
    m.userData.size = 0.75 + 0.3 * rnd(i);
    root.add(m); muds.push(m);
  }

  // ---- jail wall ----
  const jail = new THREE.Group(); jail.position.x = 60; root.add(jail);
  const jw = () => toonMat("#ffffff", masonry("#a9a49c", "#66605a", [1, 1.6], 3, 6));
  box(jail, 3, 6, 0.5, jw(), -2.3, 3, 0); box(jail, 3, 6, 0.5, jw(), 2.3, 3, 0);
  box(jail, 1.6, 0.7, 0.5, jw(), 0, 0.35, 0); box(jail, 1.6, 3.4, 0.5, jw(), 0, 4.3, 0);
  box(jail, 1.9, 0.16, 0.8, stone(), 0, 0.72, 0.05); box(jail, 1.9, 0.2, 0.7, stone(), 0, 2.68, 0.05);
  box(jail, 1.6, 2, 0.1, new THREE.MeshBasicMaterial({ color: "#2b2a3d" }), 0, 1.7, -1.1);
  const iron = toonMat("#4a4e5a");
  for (const x of [-0.62, -0.31, 0.31, 0.62]) cyl(jail, 0.035, 0.035, 1.95, iron, x, 1.68, 0.18, 10);
  box(jail, 1.6, 0.07, 0.07, iron, 0, 1.12, 0.18);

  // ---- bakery ----
  const bakery = new THREE.Group(); bakery.position.x = -60; root.add(bakery);
  box(bakery, 8, 6, 0.4, toonMat("#ffffff", masonry("#d9914f", "#8a5a48", [3, 2.4])), 0, 3, -1.6);
  for (let i = 0; i < 9; i++) {
    const a = box(bakery, 0.45, 0.1, 1.3, toonMat(i % 2 ? "#fff3df" : "#c9453c"), -1.8 + i * 0.45, 2.75, -0.85);
    a.rotation.x = 0.35;
  }
  box(bakery, 3.4, 1.55, 0.12, cream(), 0, 1.75, -1.4);
  const win = new THREE.Mesh(new THREE.PlaneGeometry(3.2, 1.35), glass); win.position.set(0, 1.75, -1.33); bakery.add(win);
  box(bakery, 3.2, 0.14, 0.9, wood(), 0, 0.93, -0.3); box(bakery, 3, 0.9, 0.6, toonMat("#a96b42"), 0, 0.45, -0.4);
  const crust = toonMat("#b5702f"), crumb = toonMat("#f4cf86");
  for (const x of [-1.05, 1.05]) for (let k = 0; k < 3; k++) { const b = ball(bakery, 0.2, crust, x + (k - 1) * 0.22, 1.12, -0.3); b.scale.set(1, 0.7, 1.3); }
  const toasts = [-0.38, 0, 0.38].map((x) => {
    const t = new THREE.Group(); t.position.set(x, 1.15, -0.1); bakery.add(t);
    box(t, 0.3, 0.3, 0.08, crust, 0, 0, 0); box(t, 0.23, 0.23, 0.02, crumb, 0, 0, 0.05);
    const top = cyl(t, 0.17, 0.17, 0.08, crust, 0, 0.14, 0); top.rotation.x = Math.PI / 2; top.scale.set(1, 1, 0.6);
    return t;
  });
  box(bakery, 1.3, 0.3, 0.4, wood(), 0, 1.13, -0.1);

  // ---- sky ----
  const sky = new THREE.Mesh(new THREE.SphereGeometry(300, 32, 16), new THREE.ShaderMaterial({
    side: THREE.BackSide, depthWrite: false,
    vertexShader: "varying vec3 d; void main(){ d = normalize(position); gl_Position = projectionMatrix*modelViewMatrix*vec4(position,1.); }",
    fragmentShader: "varying vec3 d; void main(){ float k = pow(clamp(d.y*2.2,0.,1.),.7); vec3 c = mix(vec3(.50,.66,.82), vec3(.05,.21,.62), k); gl_FragColor = vec4(c,1.); }",
  }));
  sky.layers.set(NOINK); root.add(sky);
  const clouds: THREE.Group[] = [];
  const cloudMat = new THREE.MeshBasicMaterial({ color: "#ffffff", fog: false });
  for (let i = 0; i < 7; i++) {
    const c = new THREE.Group();
    for (let k = 0; k < 5; k++) { const b = ball(c, 3 + 2 * rnd(i * 9 + k), cloudMat, k * 3.4 - 7, rnd(k + i) * 1.5, 0); b.scale.y = 0.55; b.castShadow = false; b.layers.set(NOINK); }
    c.position.set(-90 + i * 30, 36 + 22 * rnd(i + 3), -140); root.add(c); clouds.push(c);
  }

  return { root, sky, clouds, hall, statue, figure, head, puddle, setBeams, spot, muds, toasts };
};
