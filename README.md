# Overtone

[Play Overtone](https://www.scotthuston.com/overtone/) · [Project notes](https://www.scotthuston.com/projects/overtone/) · [Sound credits](CREDITS.md)

Overtone turns a webcam into a musical instrument. Move a fingertip sideways to change pitch, raise it for volume, and reach toward the lens for vibrato. On piano and guitar, that same forward motion strikes the note again.

[![Overtone playing a D minor chord over Blue hour](preview.jpg)](https://www.scotthuston.com/overtone/)

## Play your first solo

1. Allow camera access or choose **Keyboard** for touch and keys. If you see **Tap for sound**, tap it to enable audio.
2. Open **Jams**, choose **Blue hour**, and select **Take the lead** to mute the sax.
3. Try **H J L** on your keyboard or drag across the glowing notes. The suggested notes change with the chords.
4. To play with your hands, choose **Camera** and **Split hands**. Point with your left hand to play piano chords and your right to play a violin melody. Close either hand to mute it.
5. Choose **Add layer** and play your first note to start a four-bar recording. In the mixer, let it repeat throughout the song or limit it to a verse, chorus, or bridge.

Each of the four arrangements runs for 24 bars. Queue sections while playing or loop one for practice. The download button renders the whole arrangement as a stereo WAV, or the current four bars when **Loop section** is on.

## Play a chord under a melody

In Free play, press **1** or select **Hold chord**, play **A D G** together and release them. Now try **P O I U Y T**. Press **1** again to release the chord. This works with the camera on or off and avoids relying on the keyboard to register four simultaneous keys. Piano and guitar notes decay naturally. Use **Space** to strike them again.

## Run locally

Open `index.html` in a modern browser, or serve this directory with `python3 -m http.server 8000 --bind 127.0.0.1` and visit [localhost](http://localhost:8000/). No build or package installation is required. The first load uses a compact set of recorded samples. Each instrument loads its full recordings in the background as you play.

Overtone requests camera access when the page opens. Decline or select Keyboard to play without a camera. Camera mode needs a secure context such as HTTPS or localhost and an internet connection for the tracking libraries and models. Hand and head tracking run in the browser. Overtone never requests microphone access. It saves note events and settings in browser storage when available.

## Source

- `index.html` loads the scripts in dependency order. `src/styles.css` and `src/field.js` handle the layout and animated playing surface.
- `src/input.js` and `src/camera.js` turn keys, pointers and hand gestures into note events.
- `src/audio.js` and `src/sampler.js` handle synthesis, multisample playback and effects with Web Audio.
- `src/jam.js`, `src/arrangement.js`, `src/drums.js` and `src/form.js` contain the arrangements and section changes.
- `src/loop.js` and `src/mixer.js` schedule layers, save sessions and render WAVs.
- `sounds/` contains the original instrument data. `tools/pack_sounds.py` generates the small starter set and the lossless FLAC files in `audio/`. See [credits and licenses](CREDITS.md) before reusing recordings.

GitHub Pages serves the root of the main branch. The site uses relative asset paths so it can live under a project URL.
