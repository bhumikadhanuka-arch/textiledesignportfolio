// ONE config file: tokens, text, maze and target positions.
// Names here are identical to the Figma variable names (see README), so they sync 1:1.
window.FOLIO = {
  tokens: {
    color: {
      background: '#F7F1E3',
      mazeOutline: '#2F4A7A',
      target: '#C8553D',
      pathDots: '#E3CFA3',
      character: '#E8A317',
    },
    // type scale: stitch-cell size (px) for each text style; body uses a normal font
    type: {
      titleCell: 10,      // FOLIO MAN title cell
      menuCell: 5,        // contact block + PRESS START (one size, same font)
      slideTitleCell: 5,
      labelScale: 0.5,    // target label stitch size, as a fraction of a maze stitch
      bodySize: 18,       // px, slide body copy
      captionSize: 14,
      bodyFont: 'Georgia, "Times New Roman", serif',
      uiFont: 'ui-monospace, "SFMono-Regular", Menlo, Consolas, monospace',
    },
    spacing: { xs: 4, s: 8, m: 16, l: 24, xl: 40, xxl: 64 },
    stitch: {
      thickness: 0.2,     // thread width as a fraction of one cell
      jitter: 0.07,       // hand-made imperfection, fraction of a cell
      sheen: 0.32,        // thread highlight strength
    },
    menu: { letterSpacing: 1, lineGap: 3, arrowGap: 2 },   // in stitch cells
    figmaFrames: { desktop: [1440, 900], mobile: [390, 844] },
  },

  text: {
    title: 'FOLIO MAN',
    studentName: 'Bhumika Dhanuka',
    email: 'bhumikadhanuka@gmail.com',
    phone: '+91 9820957728',
    pressStart: 'PRESS START',
    skipLink: 'Skip the game: list all projects',
    skipHeading: 'All projects',
    backToMaze: 'Back to maze',
    resumeWhereLeftOff: 'Resume where you left off',
    legendHeading: 'Targets',
    howToPlayHeading: 'How to play',
    startGame: 'START GAME',
    helpText: 'Click or tap a red target and Folio Man walks there by himself. Keyboard: Tab to a target, then Enter. Come back any time.',
    clickHint: 'CLICK A TARGET',
    homeHint: 'A cross-stitched portfolio',
  },

  game: {
    speed: 6.2,               // tiles per second while walking
    arrivalPauseMs: 300,      // pause on arrival, with a stitched highlight, before the project opens
    reducedMotionStepMs: 140, // prefers-reduced-motion: one discrete step per this many ms
    hitRadiusTiles: 1.3,      // clickable radius around each target, in tiles (min 44px on screen)
    labelRadius: 3.2,         // tiles: label also shows when Folio Man is this close
    tileCells: 5,             // stitch cells per maze tile (character is 5x5 so it fits a corridor)
    eatDots: true,            // Folio Man eats the stitched dots he walks over (this session only)
  },

  // Maze: 21 x 25 tiles. '#' wall, '.' path, 'H' ghost house interior, 'D' ghost house door.
  // Folio Man starts at `spawn`, 2 tiles from the Resume target.
  // Re-generate a new layout with: node tools/generate-maze.js
  maze: {
    spawn: [3, 1],
    rows: [
      '#####################',
      '#.....#.......#.....#',
      '#####.###.###.#.###.#',
      '#.....#...#...#.#...#',
      '#.#####.###.###.#####',
      '#.#.........#...#...#',
      '#.###.###.#####.#.#.#',
      '#.....#.#.........#.#',
      '#.#####.#####.###.#.#',
      '#...........#...#.#.#',
      '#.###.#.##D##.#.###.#',
      '#...#.#.#HHH#...#...#',
      '#####.#.#HHH#.###.#.#',
      '#.....#.#HHH#.#...#.#',
      '#.#####.#####.###.#.#',
      '#.#.....#...#.#...#.#',
      '#.#.#####.#.#.#.#.#.#',
      '#.#.#...#.#...#...#.#',
      '#.#.#.#.#.#####.#.###',
      '#.#...#.#...#.#.#...#',
      '#.###.#####.#.#.###.#',
      '#...#.#.....#...#...#',
      '#.#.###.#.#.###.#.#.#',
      '#.#.....#.........#.#',
      '#####################',
    ],
  },

  // Zones = the four stages along the path. `order` is the intended discovery order,
  // it comes from maze distance only (no locking).
  zones: [
    { id: 'resume',     order: 1, label: 'RESUME',       legend: 'Resume (About me)' },
    { id: 'embroidery', order: 2, label: 'EMBROIDERY',   legend: 'Embroidery' },
    { id: 'print',      order: 3, label: 'PRINT DESIGN', legend: 'Print design' },
    { id: 'weaving',    order: 4, label: 'WEAVING',      legend: 'Weaving' },
  ],

  // Target positions: grid coordinates (col,row) + zone. Move them here, or in Figma
  // (Target/<name> layers) and mirror the change here. Targets must sit on a '.' tile.
  targets: [
    { id: 'resume',              project: 'resume',              zone: 'resume',     order: 1, col: 1,  row: 1,  label: 'ABOUT ME' },
    { id: 'embroidery-catan',    project: 'embroidery-catan',    zone: 'embroidery', order: 2, col: 3,  row: 11, label: 'THREADS OF CATAN' },
    { id: 'embroidery-chikankari', project: 'embroidery-chikankari', zone: 'embroidery', order: 2, col: 3, row: 5, label: 'NAZAQAT' },
    { id: 'print-elephant',      project: 'print-elephant',      zone: 'print',      order: 3, col: 13, row: 5,  label: 'RETRO - 1950S FIRST LADY PINK' },
    { id: 'weaving-beaches',     project: 'weaving-beaches',     zone: 'weaving',    order: 4, col: 13, row: 19, label: 'AT THE BEACH HOUSE' },
  ],
};
