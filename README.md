# Gingerbread Village

A tiny interactive holiday town square for 12 Days of Guildmas (Stop O). Built with plain HTML, CSS, JavaScript, and inline SVG. No build step, packages, web fonts, or external assets are required.

## Visit locally

Open `index.html` in a browser. Alternatively, serve this directory with any local static server, for example `py -m http.server 8000`, then visit `http://localhost:8000`.

## Explore

- Select a village building to discover its story. Use **Tab** to reach buildings and controls, **Enter** or **Space** to open a story, and **Escape** to close it.
- Toggle between cozy night and daytime. Cycle the snow through **off**, **soft**, and **flurry**.
- Pause or resume the passing train with the motion control. Reduced-motion preferences pause it by default, but you can explicitly resume it.
- Turn sound on with the sound control if you want it. Audio is off until you explicitly opt in; nothing plays automatically.
- Reduced-motion preferences start with snowfall off and the train paused. You can explicitly turn snow on or resume the train with their controls.

## Publish on GitHub Pages

Push the files to the `main` branch. In your repository's **Settings → Pages**, select **Deploy from a branch**, choose `main` and `/(root)`, then save. GitHub Pages can serve `index.html` directly without a build workflow.
