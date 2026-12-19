# Overtone

[Play Overtone](https://www.scotthuston.com/overtone/) · [Project notes](https://www.scotthuston.com/projects/overtone/) · [Sound credits](CREDITS.md)

Overtone turns a webcam into a musical instrument. Move a fingertip sideways to change pitch, raise it for volume, and reach toward the lens for vibrato. On piano and guitar, that same forward motion strikes the note again.

[![Overtone playing a D minor chord over Blue hour](preview.jpg)](https://www.scotthuston.com/overtone/)

## Play your first solo

1. Allow camera access or choose **Keyboard** for touch and keys. If you see **Tap for sound**, tap it to enable audio.
2. Open **Jams**, choose **Blue hour**, and select **Take the lead** to mute the sax.
3. Try **H J L** on your keyboard or drag across the glowing notes. The suggested notes change with the chords.
4. To play with your hands, choose **Camera** and **Split**. Point with your left hand to play piano chords and your right to play a violin melody. Close either hand to mute it.
5. Choose **Add layer** and play your first note to start a four-bar recording. In the mixer, let it repeat throughout the song or limit it to a verse, chorus, or bridge.

Each of the four arrangements runs for 24 bars. Queue sections while playing or loop one for practice. The download button renders the whole arrangement as a stereo WAV, or the current four bars when **Loop section** is on.

## Play a chord under a melody

In Free play, press **1** or select **Hold chord**, play **A D G** together and release them. Now try **P O I U Y T**. Press **1** again to release the chord. This works with the camera on or off and avoids relying on the keyboard to register four simultaneous keys. Piano and guitar notes decay naturally. Use **Space** to strike them again.

## Camera modes

In Free play, choose **Notes** for one note per fingertip, **Chords** to play a single chord using the number of fingers raised, or **Split** to choose different sounds and styles for each hand. The keyboard and any running accompaniment keep playing as you switch.

**Play style** offers more ways to play. Choose **Point chords** to pick the root by position or **Finger count** to return to counting fingers.

## Sing over gesture chords

In **Free play**, choose **Camera → Chords**. Raise any combination of fingers on one or both hands. Extend your thumb away from your palm to count it. Each wrist shows the number detected on that hand. The sum picks one chord. Hold the total for about 120 ms or close all visible fingers to mute. You can still use the keyboard.

| Fingers | 1 | 2 | 3 | 4 | 5 | 6 | 7 | 8 | 9 | 10 |
| --- | --- | --- | --- | --- | --- | --- | --- | --- | --- | --- |
| C major | C | Dm | Em | F | G | Am | B° | C↑ | Dm↑ | Em↑ |
| D minor | Dm | E° | F | Gm | A | A♯ | C | Dm↑ | E°↑ | F↑ |

**Chord key** sets the root, scale and starting octave. Chords use all seven scale degrees even with pentatonic melody lanes. Minor, minor pentatonic and blues use a minor key with a major V. Other scales use major harmony. An arrow (↑) means the entire chord is an octave higher. The ° sign marks a diminished chord.

The filled tile shows the active chord. An outlined tile indicates a possible change. **Snap** starts off. Turn it on to wait for the next beat while a beat, loop or jam is running. Zero bypasses Snap. If a hand briefly disappears the current chord can keep playing. Losing tracking entirely for about 170 ms or holding an unclear shape for about 380 ms releases it.

Choose **Guitar** as the camera instrument and hold a count for a repeating down-up strum. **Piano** plays a softer pulse on each beat. Both follow the tempo even with the drums off. Turn **Strum** or **Repeat** off for a single attack. Push a hand toward the camera and pull back to strike again, or use **Space** or **Nod**. A fist mutes the chord when the total reaches zero. Strums are recorded in loops and included in WAV exports.

Run the gesture detector, timing and chord tests with `node --test tests/gestures.test.cjs`.

## Run locally

Open `index.html` in a modern browser, or serve this directory with `python3 -m http.server 8000 --bind 127.0.0.1` and visit [localhost](http://localhost:8000/). No build or package installation is required. The first load uses a compact set of recorded samples. Each instrument loads its full recordings in the background as you play.

Overtone requests camera access when the page opens. Decline or select Keyboard to play without a camera. Camera mode needs a secure context such as HTTPS or localhost and an internet connection for the tracking libraries and models. Hand and head tracking run in the browser. Overtone never requests microphone access. It saves note events and settings in browser storage when available.

## Source

- `index.html` loads the scripts in dependency order. `src/styles.css` and `src/field.js` handle the layout and animated playing surface.
- `src/input.js`, `src/camera.js` and `src/gestures.js` turn keys, pointers and hand gestures into note events.
- `src/audio.js` and `src/sampler.js` handle synthesis, multisample playback and effects with Web Audio.
- `src/jam.js`, `src/arrangement.js`, `src/drums.js` and `src/form.js` contain the arrangements and section changes.
- `src/loop.js` and `src/mixer.js` schedule layers, save sessions and render WAVs.
- `sounds/` contains the original instrument data. `tools/pack_sounds.py` generates the small starter set and the lossless FLAC files in `audio/`. See [credits and licenses](CREDITS.md) before reusing recordings.

GitHub Pages serves the root of the main branch. The site uses relative asset paths so it can live under a project URL.
