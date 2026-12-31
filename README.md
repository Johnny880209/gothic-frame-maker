# Gothic frame maker

Put engraved gothic frames and blackletter lettering on your photos. It runs entirely in the browser: photos are never uploaded.

Free, non-commercial project by [@johnny_dragon__](https://www.instagram.com/johnny_dragon__/).

## Run

Open `index.html`. There is no build step and no server code.

- `index.html`: page and editor
- `frames.js`: the frames, drawn by code so they fit any aspect ratio
- `fonts/`: web fonts under the SIL Open Font License (see `fonts/OFL.txt`)

## Makeup filter

`makeup/` is the goth makeup filter (https://gothicframemaker.com/makeup/). It runs in the browser with WebGL 2.

- `app.js` finds the face, fits a face chart to it and paints the makeup
- `designs.js` draws the eight built-in designs; `thumbs/` holds their previews
- `doll.js` holds the sample face
- `engine/` is MediaPipe Face Mesh (Apache License 2.0, see `engine/NOTICE.txt`), loaded only when a face has to be found

## Font generator

`font/` turns typed text into gothic Unicode letters to copy and paste (https://gothicframemaker.com/font/).

## Shared

- `menu.js`, `menu.css`: page links and the phone menu
- `dock.js`, `dock.css`: the two-level phone toolbar on the frame and makeup pages
