---
inclusion: always
---

# Cartoon 3D shorts

Vertical 55-70 s story shorts: 2D cartoon characters in a painted 3D world, three.js inside Remotion.
`SKILL.md` is the source of truth. Read it (gotchas and readability traps included) before building or changing a short.
`references/STYLE_BIBLE.md` and `references/reports/` hold the measurements. Where they differ from `SKILL.md`, follow `SKILL.md`.

## Hard rules
- Story, characters, shots and voice are original. Never copy the reference channel's, or name it in voice-over or description.
- `references/` is private study material. Never upload, publish or send it.
- No captions or on-screen labels unless the user asks. English only.
- Once the script is approved, proceed without further check-ins. Save after every step.
- Ask before deleting temp bundle folders.

## Pipeline
This repo holds templates. Videos are built in a separate Remotion project.
1. **Topic:** one surprising true story with visible cause and effect, plus an everyday analogy. Put facts and sources at the top of `SCRIPT.md`. Jokes are researched real facts.
2. **Script** (~3.7 words/s): hook (absurd fact, one line) → setting → 3-4 escalations → snap → "Luckily / Unluckily" → explanation by analogy → consequence → callback twist. Don't narrate what's already visible.
3. **Voice:** `voice.wav`, one steady tone, then `words.json` (word timings, hand-fixed).
4. **Shots:** copy `templates/bridge/` to `src/videos/<name>/`, register the composition in `src/Root.tsx`. Edit `story.ts` (`SHOTS`, `XFADE`, `FLASH_AT`, `CAMS`, `KICKS`, `DOF`/`dofAt`, `FOREGROUND`). Reactions land 0-3 frames before their word.
5. **World and characters:** adapt layout in `build.ts` and roles in `cast.ts`; keep the look values.
6. **Sound**, after picture timing is locked.
7. **Look checks, render, QA, deliver.** An Opus max agent verifies every check.

## Visual rules
- 1080x1920, 30 fps. Start from the template's look values (`SKILL.md`, "Final look values").
- **World:** painted textures, two-tone shading, fog = horizon colour. Day is muted warm masonry with cool tint only in shade. Golden is backlit, peach horizon, violet-blue shadows (never brown).
- **Ink:** near-black world lines on silhouettes, depth jumps and creases. Characters go on the `NOINK` layer with their own plum ink.
- **Characters:** billboards lit by scene light, ~3.5 head-heights, bean heads, stick limbs, no blush or eye highlights, blinks, planted walk, contact shadows.
- **Post order:** ink → lens pre → lens main → bloom (threshold 1.0) → NEUTRAL tone map → grade, MSAA 4. Film grain off. Pixel-sized parameters scale with height / 1920.
- **DOF:** close-ups and mediums only, focus on the eyes. Wides stay sharp.

## Camera (`story.ts`)
- Hard cuts only on big jumps. Otherwise smootherstep glides of 18-40 frames, or crossfades on place/time changes.
- Every hold creeps in (no static hold ≥ 4 frames).
- White flash after the hook. Impact shakes flip sign each frame and decay over 7 frames. Rolls 4-5°. No hand-held float.
- Foreground props in ~1/3 of shots. Keep props ≥ 2 m from the lens and check sight lines after moving a camera.

## Audio and captions
- **Captions:** none. `words.json` drives timing and music ducking only.
- **Audio code:** start from `templates/audio/` (`timeline.py`, `sfx_gen.py`, `sfx.py`, `music.py`, `mix.py`). It goes in `<project>/audio/`, with voice files in `<project>/voice/`.
- `timeline.py` mirrors `story.ts`/`cast.ts` by hand. Any picture timing change means updating it, deleting `audio/_cache/` and re-mixing.
- Synthesized SFX and an original march score ducked under the voice. Voice gets gain only.
- Standard mix (music +3 dB, SFX -6 dB, voice unchanged) is already built into the template levels. Don't apply it twice.
- Output: 48 kHz `mix.wav` at exact video length, stems, `cues.md`. Template master: -15 LUFS, true peak ≤ -1 dBTP.

## Commands (run in the Remotion project)
Copy `templates/scripts/` to `scripts/`. Set `REMOTION_TMP` (stills) and `TEMP`/`TMP` (renders) to a folder on a big drive; each bundle is ~1.3 GB.

```bash
# stills at half scale
node scripts/bridge-stills.mjs out/<name>/x_ 100,400 0.5
# sandbox copy
BRIDGE_ENTRY=src/sandboxes/<n>/index.tsx node scripts/bridge-stills.mjs out/<name>/<n>/x_ 100 0.5
# side-by-side against reference frames
python scripts/sbs_sheet.py out.jpg --ours a.jpg b.jpg --ref r1.jpg r2.jpg
# typecheck
npx tsc --noEmit
# mix audio
python <project>/audio/mix.py
# final render, 1440x2560
npx remotion render src/index.ts <Comp> out/<name>/video.mp4 --codec h264 --crf 16 --scale 1.3333
# mux (Remotion writes a silent audio track)
ffmpeg -i out/<name>/video.mp4 -i <project>/audio/mix.wav -map 0:v:0 -map 1:a:0 -c:v copy -c:a aac -b:a 320k -shortest out/<name>/final.mp4
# QA every frame, plus loudness
python scripts/short_qa.py out/<name>/final.mp4 out/<name>/qa shots.json
```

Fix what QA reports, run a deep Opus audit, then send the final mp4 and write notes.

## Template hardcodes to change for a new video or machine
- `bridge-stills.mjs`: composition id `BridgeShort` and a Windows Chrome path.
- `bridge_merge.py`: `ROOT` placeholder and `bridge` folder names.
- `timeline.py`, `mix.py`, `music.py`, `sfx.py`: bridge-specific timings, sections and cues.
