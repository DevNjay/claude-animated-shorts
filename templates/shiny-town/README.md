# The Shiny Town

A 30 s "In this town" short: 1080x1920, 30 fps, centred pop-in captions synced to `public/words.json`.
Script and sources: `SCRIPT.md`.

## Build
Needs Node 20+ and Python 3.10+.

```bash
npm ci
python3 -m venv .venv && . .venv/bin/activate && pip install -r requirements.txt
npm run voice     # optional: regenerates the temporary voice (downloads ~350 MB of models once)
npm run mix       # out/mix.wav
npm run render    # out/shiny-town.mp4 (about 30 min on 8 CPU cores without a GPU)
npm run stills -- 0,150,450   # out/stills/
```

`CHROME_PATH` and `REMOTION_GL` override the browser and GL backend.

## Using your own voice
Save it as `public/voice.wav` (48 kHz mono, under 30 s, same words as `SCRIPT.md`), then run
`npm run voice -- --align`, `npm run mix` and `npm run render`. Picture, captions and sound cues follow the new timings.
A new word that the aligner doesn't know needs an `add_word` line in `audio/voice.py`.

## Layout
- `src/story.ts` shot timing from the words; `direct.ts` camera and acting; `world.ts` sets; `cast.ts` characters and effects
- `src/Captions.tsx` captions
- `src/toon.ts`, `ink.ts`, `lensblur.ts` and `audio/dsp.py`, `instruments.py` are copied from the bridge template
