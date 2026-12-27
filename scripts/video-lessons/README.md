# Lesson video tools

These make the explainer videos in the Knobology course (and the Registry Prep samples). Nothing here ships with the app.

1. **Script:** `<lesson>-script.js` lists the scenes: an id and the words to say. The approved text lives in `docs/video-scripts.md`.
2. **Voice:** `python say.py <lesson> af_heart 0.95` uses Kokoro v1.0 (free, Apache 2.0). It needs `pip install kokoro-onnx`, plus `kokoro-v1.0.onnx` and `voices-v1.0.bin` in this folder. It writes `au-<lesson>/`. Pronunciation fixes go in `fixes.json`.
3. **Check the words:** `python hear.py o.wav` writes down what was said (needs `sherpa-onnx` and its Whisper base.en model in `w/`).
4. **Pictures:** the scenes are in `course.js`. The six newer Knobology lessons are edited in `knob.js`, then `python ins.py` copies them in. `node lesson.js <lesson> sheet` makes a page of stills to review.
5. **Video:** `bash one.sh <lesson> <file-name> <poster second>` writes the full video, the smaller app copy and its poster to `v2/`. The app copy goes in `public/social/course`, the poster in `public/images/course`.

Lesson ids: `why` is Gain vs TGC, `color` is Color Doppler, `tardus` is the Registry Prep sample.

`eng-bundle.js` and `sim-bundle.js` are built from the app's own image simulator, so the pictures match the trainer. Rebuild them if the simulator changes.

## Registry Prep: RVT Module 1

Scenes are in `rvt1.js` (inserted into `course.js` by `ins.py`). Lessons: `canat`, `cprot`, `csten`, `cplaq`, `steal`, `tcd`. Scripts and sources: `docs/video-scripts-rvt.md`.
Study path part 1 (Doppler basics) is in `rvt2.js`: `dop`, `alias`, `broad`, `cpow`, `index`, in that order. Each ends by leading into the next.

Study path part 2 starts in `rvt3.js`: `arch`, `abdo`, `legs` (Arterial Anatomy), in that order.

## Music (marketing videos only)

The sound is ticking and plucky, "something's about to happen", not emotional. It's "Puzzle Pieces" by Lee Rosevere (Music for Podcasts 2, archive.org, CC BY 3.0: commercial use is fine with a credit). `music/clock.py out.wav` makes the version used on most videos: 10% quicker, two semitones up, with a clock ticking in time, looped on the bar line.

`music/song.sh <original video> <picture source> <song> <out> [start second] [loudness]` puts it under the voice, dips it during speech and fades it out. Use -26 for loudness, start each video on a different 8-bar section (every 16.16 s), and use a picture source that holds the last frame 2 seconds longer. The credit line and the list of videos are in `lib/social/music.ts`. App lesson videos stay voice only.
