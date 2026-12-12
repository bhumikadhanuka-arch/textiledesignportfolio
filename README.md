# Folio Man: Bhumika Dhanuka's cross-stitch portfolio

A playable Pac-Man-style maze, drawn entirely in cross-stitch. Folio Man walks the maze, each red target opens a project deck.

- **Run it:** open `index.html` in a browser (no build step), or `python3 -m http.server` in this folder and visit http://localhost:8000
- **Figma file:** https://www.figma.com/design/Zue9cpMTgVuzUDeMgj5Veg

## File map

| File | What it holds |
|---|---|
| `src/config.js` | **Everything editable:** colour/spacing/type tokens, all text, maze grid, spawn, zones, target positions, game feel |
| `src/projects.js` | Projects and their slides (data only) |
| `src/font.js` | Pixel fonts and sprites as text grids (`#` = stitch) |
| `src/stitch.js` | Procedural cross-stitch engine (grid in, X-stitches out) |
| `src/game.js`, `slides.js`, `main.js`, `styles.css` | Game, decks, wiring, layout |
| `tools/generate-maze.js` | Optional: generates a new maze that keeps the Resume > Embroidery > Print > Weaving order |
| `figma-map.json` | Which Figma layer controls which config value (used for re-sync) |
| `projects/<id>/` | Drop each project's images here |

## Guided order (no locks)

Nothing is locked. The order comes from maze distance from the spawn point (checked by breadth-first search on the shipped maze):
Resume 2 steps, Embroidery 18-22, Print 34, Weaving 58-60. The stitched dot trail follows the shortest route to each zone and gets bolder toward the next one. Targets are permanent: they never disappear, grey out or lock, a small checkmark only marks the ones you've visited, and re-entering always opens at slide 1.

## How to add slides to a project (step by step)

1. Put images in `projects/<project-id>/` (e.g. `projects/chikankari/01.jpg`). Use web-sized JPG/PNG/WebP.
2. Open `src/projects.js` and find the project.
3. Replace the placeholder `slides` array with your own list. Each slide is one object:
   ```js
   slides: [
     { layout: 'hero',  title: 'Chikankari', body: 'Hand embroidery on cotton...', image: 'projects/embroidery-chikankari/01.jpg', alt: 'Close-up of shadow-work stitches' },
     { layout: 'grid',  title: 'Process', images: ['projects/embroidery-chikankari/02.jpg', 'projects/embroidery-chikankari/03.jpg'], altList: ['Sketch', 'Tracing'] },
     { layout: 'full',  image: 'projects/embroidery-chikankari/04.jpg', alt: 'Finished kurta', caption: 'Finished piece' },
     { layout: 'text',  title: 'Notes', body: ['First paragraph.', 'Second paragraph.'] }
   ]
   ```
4. Save and refresh. There is no cap: the counter ("3 / 14"), dots, progress bar and thumbnail strip adapt automatically (decks over 8 slides show a thumbnail strip, over 24 slides the dots give way to the strip).
5. To remove a slide, delete its object. To reorder, move it.

Layouts: `hero` (image + title + text), `title`, `text`, `full` (full-width image + caption), `grid` (2 to 6 images). A missing `image` shows a stitched placeholder. New layouts go in `LAYOUTS` in `src/slides.js`.

## How to add a new project

1. In `src/projects.js` add `{ id: 'my-project', category: 'print', title: 'My project', folder: 'projects/my-project', slides: [...] }`. `category` is one of `resume`, `embroidery`, `print`, `weaving`.
2. In `src/config.js` add a matching entry to `targets` with the same `id`/`project`, its `zone`, and a free `col,row` on a `.` tile of the maze (keep it a dead end near the other targets of that zone).
3. Create the folder `projects/my-project/`. The legend, plain project list and "skip the game" page update by themselves.

## Controls (click to travel)

Click or tap a red target and Folio Man walks there on the shortest route (breadth-first search over the maze), eating the stitched dots on the way. Clicking another target mid-walk re-routes him from where he is (no teleporting). Clicking the target he stands on opens it at once. On arrival he pauses ~300 ms with a stitched highlight ring, then the project opens. "Back to maze" returns him to the target he left; visited checkmarks stay. There are no arrow/WASD/swipe/D-pad controls.

Tune it in `FOLIO.game` and `FOLIO.text` (`src/config.js`): `speed` (tiles/second), `arrivalPauseMs`, `reducedMotionStepMs`, `hitRadiusTiles` (click area, min 44px), `eatDots`, and the hint text `clickHint` ("CLICK A TARGET", stitched, hidden after the first click).

## Editing in Figma and re-syncing

The Figma file has 3 pages (the free plan allows 3): **Components**, **Screens** (Home and Game, desktop 1440x900 and mobile 390x844) and **Slides**.

- **Variables** `color/*`, `spacing/*`, `type/*` use the same names as `FOLIO.tokens`.
- **Components:** `Title/Folio-Man`, `Menu/Item`, `Target` (variants `Zone=...`, `Visited=False|True`), `FolioMan`, `Stitch/Checkmark`, `Stitch/Cherry`, `Button/Back-To-Maze`, `Button/Stitch`, `Slide/Resume-Button`, `Hint/Click-A-Target`, `Slide/Thumbnail`, `Slide/Thumbnail-Strip`, and the `Slide` set (variants `Viewport=Desktop|Mobile`, `Layout=Hero|Title|Text|Full|Grid`; text properties Deck title / Counter / Title / Body / Caption).
- **Slides page:** `Layouts / Desktop 1440x900` and `Layouts / Mobile 390x844` show each layout once. Each project is a section `Category / Project` holding frames named `Category / Project / Slide 01`, `Slide 02`, ... (plus `(Mobile)` twins). `Controls and states` holds buttons, hint, thumbnail strip and target states.

**Add a slide in Figma and have it appear on the site**
1. In the project's section, duplicate the last `Category / Project / Slide NN` frame and rename it with the next number.
2. Pick the Layout variant and edit the text properties (Title, Body, Caption); fill the dashed image frames with your photos.
3. Ask Claude: "sync the code from the Figma file" with the Figma link. It reads each slide frame (in numeric order), updates the `slides` array in `src/projects.js` (layout, title, body, caption), exports replaced image fills to `projects/<id>/NN.jpg` and wires the paths. Refresh the site.

**To re-sync (Figma to code)**, same request. Claude reads the file with Figma's design-context tools and `figma-map.json` and updates only matching values: variables to `FOLIO.tokens`, text layers to `FOLIO.text`, target positions to `col,row`, slides to `src/projects.js`.

Figma holds layout and content; the stitching is always drawn by code. Text in Figma is normal editable text (Silkscreen pixel font, matching the stitched site text size at 8 x stitch cell); the website re-draws it as stitches.

## Accessibility and controls

Targets are real buttons: Tab to one (its label shows), press Enter or Space. Each has an accessible name ("Open project: ..."). Slides: arrow keys, swipe, buttons, Escape for "Back to maze". "Skip the game" (first tab stop, also on the game screen) opens `#/list`, a plain list of every project; `#/project/<id>/<slide>` opens any deck directly. Visited checkmarks are kept in memory and optionally in localStorage; the site works without it. With `prefers-reduced-motion` Folio Man moves in discrete steps and nothing pulses or blinks.

## What you still need to supply

- [ ] Email address (`FOLIO.text.email`)
- [ ] Phone number (`FOLIO.text.phone`)
- [ ] Project images for all 8 projects (into `projects/<id>/`)
- [ ] Project descriptions and slide titles (and alt text for each image)
- [ ] Your resume / About me content
- [ ] Optional: confirm display names for the projects
- [ ] Fonts for the Figma file: Silkscreen, Azeret Mono, IBM Plex Serif (all free Google Fonts; the site uses stitches plus system Georgia / monospace)


## Final scope (synced from the final Canva design)
- Projects: Resume (2 slides), Threads of Catan, Nazaqat, RETRO - 1950s First Lady Pink, At the Beach House (7 slides each). Poem inspired, APD / lilies and Exploratory weaves were removed.
- Screens: Home, **How to play** (legend, shown before the game), Game, project decks.
- Slides are the exported Canva pages (content area only, chrome cropped) stored in `projects/<id>/NN.jpg` and rendered with the `shot` layout. To update a slide, re-export it from Canva and overwrite the matching JPG. Slide thumbnails and the slide menu come from the slide list in `src/projects.js`.
- Project ids keep their original names (`embroidery-chikankari` is Nazaqat, `print-elephant` is RETRO, `weaving-beaches` is At the Beach House).
