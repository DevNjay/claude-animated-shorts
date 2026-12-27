// Centred pop-in captions: 1-3 words at a time, grouped from words.json, the spoken word highlighted.
import React from "react";
import { AbsoluteFill, useCurrentFrame } from "remotion";
import { FPS, WORDS, Word } from "./story";

const CHUNKS = (() => {
  const out: Word[][] = [];
  let cur: Word[] = [];
  WORDS.forEach((w, i) => {
    cur.push(w);
    const next = WORDS[i + 1];
    const len = cur.reduce((n, x) => n + x.w.length + 1, 0);
    if (!next || next.line !== w.line || /[.,!?]$/.test(w.w) || cur.length === 3 || len + next.w.length > 16) { out.push(cur); cur = []; }
  });
  return out;
})();

export const Captions: React.FC = () => {
  const f = useCurrentFrame(), t = (f + 0.5) / FPS;
  let i = -1;
  CHUNKS.forEach((c, k) => { if (t >= c[0].s) i = k; });
  if (i < 0) return null;
  const c = CHUNKS[i], end = CHUNKS[i + 1]?.[0].s ?? c[c.length - 1].e + 0.6;
  if (t >= Math.min(end, c[c.length - 1].e + 0.6)) return null;
  const k = f - Math.floor(c[0].s * FPS);
  const scale = [0.62, 0.95, 1.12, 1.07, 1.02][k] ?? 1;
  return (
    <AbsoluteFill style={{ justifyContent: "center", alignItems: "center" }}>
      <div style={{ transform: `scale(${scale})`, fontFamily: "Montserrat", fontWeight: 900, fontSize: 92, lineHeight: 1.1, textAlign: "center",
        maxWidth: 960, textTransform: "uppercase", color: "#fff", WebkitTextStroke: "18px #17101c", paintOrder: "stroke fill",
        textShadow: "0 8px 0 rgba(0,0,0,.35)", display: "flex", flexWrap: "wrap", justifyContent: "center", columnGap: 30 }}>
        {c.map((w, j) => <span key={j} style={{ color: t >= w.s && (t < (c[j + 1]?.s ?? 99)) ? "#ffd93b" : "#fff" }}>{w.w.replace(/[.,]$/, "")}</span>)}
      </div>
    </AbsoluteFill>
  );
};
