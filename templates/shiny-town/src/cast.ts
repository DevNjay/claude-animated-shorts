// Flat cartoon characters (drawn with the bridge template's Pen) and 2D effects as camera-facing cards.
import * as THREE from "three";
import { Pen, bodyFront, fxContact, Outfit, FrontOpts, INK } from "./toon";
import { NOINK } from "./ink";

export const MAYOR: Outfit = { jacket: "#8c2f55", pants: "#33303f", boots: INK, hat: "tophat", sash: "#e8c45a", moustache: "#6b4a2a", build: "stout", buttons: "#e8c45a" };
export const GUS: Outfit = { jacket: "#8a8a4a", pants: "#5a4636", boots: "#4a3426", hat: "hair", hair: "#a85a22", skin: "#f5c9a0" };
export const FOLK: Outfit[] = [
  { jacket: "#3f6fb5", pants: "#3b3f52", boots: "#4a3426", hat: "bonnet", dress: "#d9a441" },
  { jacket: "#5d7a3a", pants: "#3b3f52", boots: "#4a3426", hat: "cap", cap: "#e2453c", skin: "#c99067" },
  { jacket: "#b5653f", pants: "#2f3b52", boots: "#4a3426", hat: "hair", hair: "#3a2a20" },
];

/** `soles` = height of the anchor point above the bottom edge */
const card = (w: number, h: number, soles: number) => {
  const cv = document.createElement("canvas"); cv.width = w; cv.height = h;
  const tex = new THREE.CanvasTexture(cv); tex.colorSpace = THREE.SRGBColorSpace; tex.anisotropy = 8;
  const geo = new THREE.PlaneGeometry(w, h); geo.translate(0, h / 2 - soles, 0);
  const mat = new THREE.MeshBasicMaterial({ map: tex, alphaTest: 0.5, side: THREE.DoubleSide, color: "#f4efea" });
  const mesh = new THREE.Mesh(geo, mat); mesh.layers.set(NOINK); mesh.visible = false;
  return { cv, tex, mesh, g: cv.getContext("2d")! };
};
const SU = 0.00216; // metres per design unit: 1000 units = 2.16 m

export class Stage {
  root = new THREE.Group();
  private chars = new Map<string, ReturnType<typeof card>>();
  private fx = new Map<string, ReturnType<typeof card>>();
  private shadows = new Map<string, ReturnType<typeof card>>();
  hideAll() { this.root.children.forEach((c) => (c.visible = false)); }

  private get(map: Map<string, ReturnType<typeof card>>, key: string, make: () => ReturnType<typeof card>) {
    let c = map.get(key);
    if (!c) { c = make(); map.set(key, c); this.root.add(c.mesh); }
    c.mesh.visible = true;
    return c;
  }

  /** turn the cards to the camera; call once the camera is placed for this frame */
  face(cam: THREE.Camera) {
    for (const m of this.root.children) {
      if (m.userData.turn) m.rotation.y = Math.atan2(cam.position.x - m.position.x, cam.position.z - m.position.z);
      else if (m.userData.roll !== undefined) { m.quaternion.copy(cam.quaternion); m.rotateZ(m.userData.roll); }
    }
  }

  /** character standing with its soles at (x, y, z), turned to the camera */
  actor(key: string, o: Outfit, opts: FrontOpts, x: number, y: number, z: number, scale = 1, extra?: (p: Pen) => void) {
    // 150 units of head room above the 600 x 1000 design for tall hats
    const c = this.get(this.chars, key, () => card(600, 1150, 25));
    c.mesh.scale.setScalar(SU * scale);
    c.g.setTransform(1, 0, 0, 1, 0, 0); c.g.clearRect(0, 0, 600, 1150); c.g.setTransform(1, 0, 0, 1, 0, 150);
    const p = new Pen(c.g);
    bodyFront(p, o, opts);
    extra?.(p);
    c.tex.needsUpdate = true;
    c.mesh.position.set(x, y, z);
    c.mesh.userData.turn = true;
    const s = this.get(this.shadows, key, () => {
      const k = card(600, 200, 100);
      fxContact(new Pen(k.g), "#7a6a86");
      const m = k.mesh.material; m.alphaTest = 0; m.transparent = true; m.blending = THREE.MultiplyBlending; m.premultipliedAlpha = true; m.depthWrite = false;
      k.mesh.rotation.x = -Math.PI / 2;
      return k;
    });
    s.mesh.scale.setScalar(SU * scale * 0.9); s.mesh.position.set(x, y + 0.015, z);
  }

  /** square effect card centred at (x, y, z), `size` metres wide, drawn on a 512 canvas */
  effect(key: string, x: number, y: number, z: number, size: number, draw: (g: CanvasRenderingContext2D) => void, roll = 0) {
    const c = this.get(this.fx, key, () => card(512, 512, 256));
    c.g.setTransform(1, 0, 0, 1, 0, 0); c.g.clearRect(0, 0, 512, 512);
    draw(c.g); c.tex.needsUpdate = true;
    c.mesh.scale.setScalar(size / 512); c.mesh.position.set(x, y, z);
    c.mesh.userData.roll = roll;
  }
}

// ---------------- effect drawings (512 canvas) ----------------
const poly = (g: CanvasRenderingContext2D, pts: [number, number][], fill: string, w = 10) => {
  g.beginPath(); pts.forEach(([x, y], i) => (i ? g.lineTo(x, y) : g.moveTo(x, y))); g.closePath();
  g.fillStyle = fill; g.fill();
  if (w) { g.lineWidth = w; g.strokeStyle = INK; g.lineJoin = "round"; g.stroke(); }
};
export const sparkle = (g: CanvasRenderingContext2D) => {
  const pts: [number, number][] = [];
  for (let i = 0; i < 8; i++) { const a = (i * Math.PI) / 4, r = i % 2 ? 45 : 230; pts.push([256 + r * Math.cos(a), 256 + r * Math.sin(a)]); }
  poly(g, pts, "#fffbe0", 7);
};
export const flame = (f: number) => (g: CanvasRenderingContext2D) => {
  const tongue = (k: number, col: string, w: number) => {
    const j = Math.sin(f * 1.9) * 30, j2 = Math.cos(f * 2.7) * 34;
    poly(g, [[256 - 150 * k, 470], [256 - 170 * k, 470 - 180 * k], [256 - 95 * k + j2, 470 - 250 * k], [256 - 70 * k, 470 - 190 * k],
      [256 + j, 470 - 440 * k], [256 + 60 * k, 470 - 230 * k], [256 + 130 * k + j2, 470 - 320 * k], [256 + 170 * k, 470 - 150 * k], [256 + 140 * k, 470]], col, w);
  };
  tongue(1, "#ff7a1f", 12); tongue(0.66, "#ffc228", 0); tongue(0.36, "#fff6a8", 0);
};
export const smoke = (g: CanvasRenderingContext2D) => {
  g.fillStyle = "#8d8790"; g.strokeStyle = INK; g.lineWidth = 12;
  for (const [x, y, r] of [[190, 300, 100], [310, 270, 115], [265, 190, 95]]) { g.beginPath(); g.arc(x, y, r, 0, 7); g.stroke(); }
  for (const [x, y, r] of [[190, 300, 100], [310, 270, 115], [265, 190, 95]]) { g.beginPath(); g.arc(x, y, r, 0, 7); g.fill(); }
};
export const magnifier = (g: CanvasRenderingContext2D) => {
  g.lineCap = "round";
  g.strokeStyle = INK; g.lineWidth = 74; g.beginPath(); g.moveTo(300, 300); g.lineTo(450, 450); g.stroke();
  g.strokeStyle = "#8a5636"; g.lineWidth = 48; g.stroke();
  g.beginPath(); g.arc(210, 210, 160, 0, 7); g.fillStyle = "#bfe8ff"; g.fill();
  g.lineWidth = 52; g.strokeStyle = INK; g.stroke(); g.lineWidth = 28; g.strokeStyle = "#e8c45a"; g.stroke();
  g.beginPath(); g.arc(210, 210, 46, 0, 7); g.fillStyle = "#ffd23a"; g.fill(); g.lineWidth = 10; g.strokeStyle = "#ff7a1f"; g.stroke();
};
export const mudBall = (g: CanvasRenderingContext2D) => {
  const pts: [number, number][] = [];
  for (let i = 0; i < 18; i++) { const a = (i / 18) * Math.PI * 2, r = i % 2 ? 150 : 205; pts.push([256 + r * Math.cos(a), 256 + r * Math.sin(a)]); }
  poly(g, pts, "#6b4226", 14);
};
