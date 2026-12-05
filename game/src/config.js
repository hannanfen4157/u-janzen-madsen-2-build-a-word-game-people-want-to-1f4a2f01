// Every tuning number, colour and layout rect in one place. The playfield is a fixed
// 1280x720 logical area; the renderer scales it to the window, so no rule below depends
// on the screen size. Layout rects live here so the renderer and the click hit-test agree.

export const FIELD = { width: 1280, height: 720 };

/** The simulation's fixed step, in seconds: 60 updates a second whatever the display's rate. */
export const STEP = 1 / 60;

/** localStorage key for the best score on this machine. */
export const BEST_KEY = 'brew-words-best';

/** One round lasts this long, in seconds. */
export const ROUND_SECONDS = 90;

/** Tiles in the cauldron at any moment. */
export const CAULDRON_SIZE = 7;

/** Shortest brew the book accepts. */
export const MIN_WORD = 3;

/** Points to stir the pot (discard all tiles and draw fresh ones). */
export const REFILL_COST = 25;

/** Base points by brew length; rare letters and the streak add on top. */
export const LENGTH_POINTS = { 3: 10, 4: 20, 5: 40, 6: 70, 7: 120 };

/** A brew that spends every tile in the cauldron pays double. */
export const PERFECT_MULTIPLIER = 2;

/** Streak bonus: 5 points per brew already in the streak, capped. */
export const STREAK_STEP = 5;
export const STREAK_CAP = 25;

/** How long a feedback banner stays up, in seconds. */
export const FEEDBACK_SECONDS = 2.2;

/** Brewer ranks, by final score. */
export const RANKS = [
  [600, 'Legend of the Cauldron'],
  [400, 'Grand Alchemist'],
  [250, 'Master Brewer'],
  [120, 'Journeyman Brewer'],
  [0, 'Apprentice Brewer'],
];

export const PALETTE = {
  backdrop: '#1c1219',
  felt: '#241722',
  panel: '#2f2133',
  panelEdge: '#4a3550',
  brass: '#e8b64c',
  brassDim: '#a8873a',
  parchment: '#f5e6c8',
  parchmentDim: '#d9c9a3',
  ink: '#2b1d16',
  inkSoft: '#5c4a3a',
  text: '#f2e7d0',
  muted: '#b9a68e',
  green: '#7ec850',
  greenDark: '#4d8a2f',
  red: '#e05d4d',
  gold: '#ffd76a',
  cauldron: '#171019',
  cauldronRim: '#6e5636',
  bubble: '#8a6fa8',
};

export const FONT_TITLE = "Georgia, 'Times New Roman', serif";
export const FONT_UI = "system-ui, -apple-system, 'Segoe UI', sans-serif";

/** The cauldron: the pot the tiles sit in, and each tile's rect. */
export const CAULDRON = { x: 290, y: 150, width: 700, height: 210 };
export const TILE = { size: 82, gap: 12 };
export function tileRect(index) {
  const total = CAULDRON_SIZE * TILE.size + (CAULDRON_SIZE - 1) * TILE.gap;
  const x0 = CAULDRON.x + (CAULDRON.width - total) / 2;
  return { x: x0 + index * (TILE.size + TILE.gap), y: CAULDRON.y + 62, size: TILE.size };
}

/** The brew line: the word being built, and the buttons beside it. */
export const BREW = { x: 290, y: 420, width: 700, height: 76 };
export const BUTTON_BREW = { x: 730, y: 520, width: 150, height: 56 };
export const BUTTON_CLEAR = { x: 890, y: 520, width: 100, height: 56 };
export const BUTTON_REFILL = { x: 290, y: 520, width: 190, height: 56 };

/** Side panels: brewed words on the left, the pot's story on the right. */
export const PANEL_LEFT = { x: 24, y: 150, width: 242, height: 426 };
export const PANEL_RIGHT = { x: 1014, y: 150, width: 242, height: 426 };
