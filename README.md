# IntellectGrid.si

The website of IntellectGrid, a small interactive web studio. The site is its own portfolio piece: one hand-written WebGL sculpture travels down the page, docking into each section and changing shape, while the page re-tones from paper to ink to orange as you scroll.

## Preview

Run `python3 preview.py`, then open http://127.0.0.1:4311. No installation or build step is needed. The preview serves only `public/` and applies the production security headers from `vercel.json`.

## What's on the page

- **Hero.** "Interfaces worth touching." The headline letters thin out under the pointer (variable font, per character). The sculpture draws itself in after a short loader, ribbon by ribbon, with an orange tip. Drag it, hold it to unravel, tap to burst, or switch between Entangle, Orbit and Lattice.
- **Studio.** A manifesto that lights up word by word as it scrolls past, with the sculpture docked beside it as an orbit.
- **Lab.** A pinned track that vertical scroll moves sideways (stacked on phones): Study 001 IntellectGrid, Study 002 WorldLayer, Study 003 Signal Field (a live canvas of needles on springs that turn to face the pointer; click to pulse), and a call to action.
- **Services.** Three fixed-scope offers in an accordion. Hovering or opening one reshapes the sculpture.
- **Craft.** "This page is the proof": frame rate, triangle count, page weight, third-party requests, build time and motion setting, all measured live in the visitor's browser.
- **Process and Contact.** A scroll-drawn timeline, then an orange contact section where the sculpture bursts open on arrival.
- **Footer.** A full-width wordmark that also reacts to the pointer.

The sculpture eases toward any `[data-anchor]` box. To dock it somewhere new, add an anchor element to a section; to hide it, leave the section without one.

## Motion, access and robustness

- `prefers-reduced-motion` skips the loader and intro, snaps the sculpture between sections instead of flying it, stops the marquee and the type effects, and starts paused. The pause button stops all ambient motion at any time.
- Space and the arrow keys only act while the sculpture has focus, so they never take over page scrolling. 1, 2 and 3 change form, P pauses and R resets anywhere outside form fields.
- The custom cursor appears only for mouse users and hands back the native cursor whenever a dialog is open.
- WebGL context loss is recoverable; browsers without WebGL get a Canvas 2D fallback. Rendering stops when the sculpture is fully faded or the tab is hidden.
- Failsafes: the loader and headline reveal always clear within a few seconds, even if a script fails.
- `?form=orbit` (or `lattice`) opens the sculpture in that form. `?still` skips the loader and intro for screenshots; the social card and lab image were made with it.

## Files

- `public/index.html`: page structure, metadata, the phone menu and the project inquiry dialog.
- `public/styles.css`: tokens, tones, responsive layouts (laptop, tablet, phone, short screens).
- `public/scene.js`: ribbon geometry, shaders, docking, intro and pointer physics.
- `public/site.js`: choreography, loader, lab track, cursor, magnetic buttons, live readouts, inquiry draft.
- `public/lab.js`: Study 003, Signal Field.
- `public/boot.js`: a two-line script that runs before first paint.
- `public/work/`: lab images. Fonts and their SIL Open Font Licenses are in `public/fonts/`.

## Inquiries

The public contact email is `batcontact.help@gmail.com`, configured in `public/config.js`. The project form asks what is being made, an optional budget and deadline, then prepares an email draft locally with email app, Gmail and copy options. Nothing is sent or stored by the site.

## Deployment

`vercel.json` deploys `public/` as a static site, with no build or install step and a strict Content Security Policy. No external fonts, scripts, analytics or runtime dependencies are used.
