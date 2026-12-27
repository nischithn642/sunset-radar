# The launch film

29 seconds, 1920 × 1080, made in code with [HyperFrames](https://github.com/heygen-com/hyperframes) and GSAP. No image or video generator was used.

- `launch.mp4` is the film with sound. `launch.webp` is the silent, smaller version shown in the main README. A click on it opens the film on the live site, because GitHub does not play a video file of this size.
- `index.html` holds the scenes, `assets/film.js` the timing, and `assets/sun.js` the light, which is drawn by the graphics card.
- `make-data.mjs` copies the numbers and code lines from `data/leads.json`, so the film shows real results only.
- The website panels are photographs of the real site.

## Render it again

```
node make-data.mjs
npx hyperframes render --output renders/raw.mp4
```

The sound files are not in this repository, so a new render is silent until you add them to `assets/audio/`:

- **Music:** "Floating Cities" Kevin MacLeod (incompetech.com). Licensed under Creative Commons: By Attribution 4.0, https://creativecommons.org/licenses/by/4.0/. Used from 58.48 seconds, shortened and faded.
- **Effects:** short sounds that come with HyperFrames, under the [Pixabay Content License](https://pixabay.com/service/license-summary/). That license allows use inside a film but not sharing the files on their own.
