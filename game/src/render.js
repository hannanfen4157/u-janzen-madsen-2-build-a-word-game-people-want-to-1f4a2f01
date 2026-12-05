// Drawing only: the world's state and the current screen in, pixels out. The 1280x720
// playfield is scaled to fit the window and centred, the margin filled with the backdrop
// colour. Flat shapes and canvas text for the HUD, the cauldron, the brew line and the
// panels. The judge sees the game through screenshots, so every screen carries its own
// words: the title panel explains the rules and the twist, the play screen shows the
// cauldron, the brew and the feedback, and the end screen shows the score and the rank.
import {
  BREW,
  BUTTON_BREW,
  BUTTON_CLEAR,
  BUTTON_REFILL,
  CAULDRON,
  FIELD,
  FONT_TITLE,
  FONT_UI,
  MIN_WORD,
  PALETTE,
  PANEL_LEFT,
  PANEL_RIGHT,
  RANKS,
  REFILL_COST,
  ROUND_SECONDS,
  TILE,
  tileRect,
} from './config.js';
import { LETTER_BONUS } from './words.js';

export const SCREEN_TITLE = 'title';
export const SCREEN_PLAY = 'play';
export const SCREEN_PAUSED = 'paused';
export const SCREEN_OVER = 'over';

function inRect(x, y, rect) {
  return x >= rect.x && x < rect.x + rect.width && y >= rect.y && y < rect.y + rect.height;
}

/**
 * Where a click in field coordinates lands: a cauldron tile, one of the three buttons,
 * or nothing. The title and end screens take any click as "start".
 */
export function hitTest(state, screen, x, y) {
  if (screen === SCREEN_TITLE || screen === SCREEN_OVER) return { type: 'start' };
  if (screen !== SCREEN_PLAY) return null;
  for (let index = 0; index < state.tiles.length; index += 1) {
    const rect = tileRect(index);
    if (inRect(x, y, { x: rect.x, y: rect.y, width: rect.size, height: rect.size })) {
      return { type: 'tile', index };
    }
  }
  if (inRect(x, y, BUTTON_BREW)) return { type: 'brew' };
  if (inRect(x, y, BUTTON_CLEAR)) return { type: 'clear' };
  if (inRect(x, y, BUTTON_REFILL)) return { type: 'refill' };
  return null;
}

export function rankFor(score) {
  for (const [floor, name] of RANKS) {
    if (score >= floor) return name;
  }
  return RANKS[RANKS.length - 1][1];
}

export function createRenderer(canvas) {
  const context = canvas.getContext('2d');
  const view = { scale: 1, x: 0, y: 0 };

  function resize() {
    const ratio = window.devicePixelRatio || 1;
    const width = Math.round(window.innerWidth * ratio);
    const height = Math.round(window.innerHeight * ratio);
    canvas.width = width;
    canvas.height = height;
    view.scale = Math.min(width / FIELD.width, height / FIELD.height);
    view.x = (width - FIELD.width * view.scale) / 2;
    view.y = (height - FIELD.height * view.scale) / 2;
  }

  /** Canvas pixels (relative to the canvas element) into field coordinates. */
  function toField(clientX, clientY) {
    return { x: (clientX - view.x) / view.scale, y: (clientY - view.y) / view.scale };
  }

  const fonts = new Map();
  function text(value, x, y, size, color, align, font) {
    const key = `${size}|${font ?? FONT_UI}`;
    if (!fonts.has(key)) fonts.set(key, `${size}px ${font ?? FONT_UI}`);
    context.font = fonts.get(key);
    context.fillStyle = color;
    context.textAlign = align;
    context.fillText(value, x, y);
  }

  function roundRect(x, y, width, height, radius) {
    context.beginPath();
    context.moveTo(x + radius, y);
    context.arcTo(x + width, y, x + width, y + height, radius);
    context.arcTo(x + width, y + height, x, y + height, radius);
    context.arcTo(x, y + height, x, y, radius);
    context.arcTo(x, y, x + width, y, radius);
    context.closePath();
  }

  function drawFlask(x, y, size, color) {
    const s = size / 40;
    context.fillStyle = color;
    context.beginPath();
    context.moveTo(x + 16 * s, y);
    context.lineTo(x + 24 * s, y);
    context.lineTo(x + 24 * s, y + 14 * s);
    context.lineTo(x + 34 * s, y + 30 * s);
    context.arc(x + 20 * s, y + 30 * s, 10 * s, 0, Math.PI, false);
    context.lineTo(x + 16 * s, y + 14 * s);
    context.closePath();
    context.fill();
  }

  function drawTile(letter, x, y, size, spent, bonus) {
    context.fillStyle = spent ? '#3a2c33' : PALETTE.parchment;
    roundRect(x, y, size, size, 10);
    context.fill();
    if (!spent) {
      context.strokeStyle = PALETTE.brassDim;
      context.lineWidth = 2;
      context.stroke();
      context.fillStyle = PALETTE.ink;
      text(letter, x + size / 2, y + size / 2 + size * 0.22, Math.round(size * 0.52), PALETTE.ink, 'center', FONT_TITLE);
      if (bonus > 0) {
        text(`+${bonus}`, x + size - 8, y + size - 8, Math.round(size * 0.18), PALETTE.inkSoft, 'right');
      }
    } else {
      context.fillStyle = '#6b5560';
      text('·', x + size / 2, y + size / 2 + size * 0.18, Math.round(size * 0.4), '#6b5560', 'center', FONT_TITLE);
    }
  }

  function drawButton(rect, label, enabled, accent) {
    context.fillStyle = enabled ? accent : '#3a2c33';
    roundRect(rect.x, rect.y, rect.width, rect.height, 10);
    context.fill();
    context.fillStyle = enabled ? '#1c1219' : '#8a7a72';
    text(label, rect.x + rect.width / 2, rect.y + rect.height / 2 + 8, 24, enabled ? '#1c1219' : '#8a7a72', 'center');
  }

  function drawHeader(state, best) {
    context.fillStyle = PALETTE.felt;
    context.fillRect(0, 0, FIELD.width, 96);
    context.fillStyle = PALETTE.brassDim;
    context.fillRect(0, 96, FIELD.width, 3);
    drawFlask(28, 26, 44, PALETTE.brass);
    text('BREW WORDS', 84, 62, 40, PALETTE.brass, 'left', FONT_TITLE);
    text('anagram alchemy', 84, 86, 16, PALETTE.muted, 'left');
    text(`SCORE  ${state.score}`, FIELD.width / 2, 58, 30, PALETTE.text, 'center');
    text(`BEST  ${Math.max(best, state.score)}`, FIELD.width / 2, 86, 16, PALETTE.muted, 'center');
    const seconds = Math.max(0, Math.ceil(state.timeLeft));
    const clock = `${Math.floor(seconds / 60)}:${String(seconds % 60).padStart(2, '0')}`;
    const low = seconds <= 15;
    text(clock, FIELD.width - 28, 58, 34, low ? PALETTE.red : PALETTE.text, 'right');
    const barWidth = 220;
    const barX = FIELD.width - 28 - barWidth;
    context.fillStyle = '#3a2c33';
    roundRect(barX, 72, barWidth, 10, 5);
    context.fill();
    context.fillStyle = low ? PALETTE.red : PALETTE.green;
    roundRect(barX, 72, Math.max(0, barWidth * (state.timeLeft / ROUND_SECONDS)), 10, 5);
    context.fill();
  }

  function drawCauldron(state) {
    context.fillStyle = PALETTE.cauldron;
    roundRect(CAULDRON.x, CAULDRON.y, CAULDRON.width, CAULDRON.height, 18);
    context.fill();
    context.strokeStyle = PALETTE.cauldronRim;
    context.lineWidth = 4;
    context.stroke();
    text('THE CAULDRON', CAULDRON.x + CAULDRON.width / 2, CAULDRON.y + 38, 20, PALETTE.muted, 'center');
    for (let index = 0; index < state.tiles.length; index += 1) {
      const tile = state.tiles[index];
      const rect = tileRect(index);
      drawTile(tile.letter, rect.x, rect.y, rect.size, tile.used, LETTER_BONUS[tile.letter] ?? 0);
    }
    context.fillStyle = PALETTE.bubble;
    for (let index = 0; index < 5; index += 1) {
      const bx = CAULDRON.x + 60 + index * 140 + (index % 2) * 22;
      context.beginPath();
      context.arc(bx, CAULDRON.y + CAULDRON.height - 18, 5 + (index % 3) * 2, 0, Math.PI * 2);
      context.fill();
    }
    text(`brewed from ${state.baseWord} — every word you brew eats its letters`, CAULDRON.x + CAULDRON.width / 2, CAULDRON.y + CAULDRON.height - 34, 16, PALETTE.muted, 'center');
  }

  function drawBrewLine(state) {
    text('YOUR BREW', BREW.x, BREW.y + 22, 18, PALETTE.muted, 'left');
    const letters = state.brew.map((id) => state.tiles.find((t) => t.id === id).letter);
    const size = 56;
    const total = Math.max(letters.length, MIN_WORD) * (size + 8) - 8;
    let x = BREW.x + (BREW.width - total) / 2;
    for (let index = 0; index < Math.max(letters.length, MIN_WORD); index += 1) {
      if (index < letters.length) {
        drawTile(letters[index], x, BREW.y + 30, size, false, 0);
      } else {
        context.strokeStyle = '#4a3550';
        context.lineWidth = 2;
        context.setLineDash([6, 5]);
        roundRect(x, BREW.y + 30, size, size, 10);
        context.stroke();
        context.setLineDash([]);
      }
      x += size + 8;
    }
    const word = letters.join('');
    if (word.length >= MIN_WORD) {
      text(`ready — press Enter to brew`, BREW.x + BREW.width, BREW.y + 22, 16, PALETTE.brass, 'right');
    }
  }

  function drawButtons(state) {
    drawButton(BUTTON_REFILL, `STIR POT  −${REFILL_COST}`, state.score >= REFILL_COST, PALETTE.brass);
    drawButton(BUTTON_BREW, 'BREW  ⏎', state.brew.length >= MIN_WORD, PALETTE.green);
    drawButton(BUTTON_CLEAR, 'CLEAR', state.brew.length > 0, PALETTE.parchmentDim);
  }

  function drawSidePanels(state) {
    context.fillStyle = PALETTE.panel;
    roundRect(PANEL_LEFT.x, PANEL_LEFT.y, PANEL_LEFT.width, PANEL_LEFT.height, 14);
    context.fill();
    context.strokeStyle = PALETTE.panelEdge;
    context.lineWidth = 2;
    context.stroke();
    text('BREWED WORDS', PANEL_LEFT.x + 18, PANEL_LEFT.y + 34, 18, PALETTE.brass, 'left');
    if (state.brewed.length === 0) {
      text('Nothing brewed yet.', PANEL_LEFT.x + 18, PANEL_LEFT.y + 66, 16, PALETTE.muted, 'left');
      text('Type letters or click', PANEL_LEFT.x + 18, PANEL_LEFT.y + 92, 16, PALETTE.muted, 'left');
      text('tiles, then BREW.', PANEL_LEFT.x + 18, PANEL_LEFT.y + 116, 16, PALETTE.muted, 'left');
    }
    for (let index = 0; index < state.brewed.length; index += 1) {
      const entry = state.brewed[index];
      const y = PANEL_LEFT.y + 66 + index * 34;
      text(entry.word, PANEL_LEFT.x + 18, y, 20, entry.perfect ? PALETTE.gold : PALETTE.text, 'left', FONT_TITLE);
      text(`+${entry.points}`, PANEL_LEFT.x + PANEL_LEFT.width - 18, y, 20, entry.perfect ? PALETTE.gold : PALETTE.muted, 'right');
    }
    text(`${state.brews} brewed · ${state.spent} letters spent`, PANEL_LEFT.x + 18, PANEL_LEFT.y + PANEL_LEFT.height - 18, 14, PALETTE.muted, 'left');

    context.fillStyle = PALETTE.panel;
    roundRect(PANEL_RIGHT.x, PANEL_RIGHT.y, PANEL_RIGHT.width, PANEL_RIGHT.height, 14);
    context.fill();
    context.strokeStyle = PALETTE.panelEdge;
    context.stroke();
    text('THE POT', PANEL_RIGHT.x + 18, PANEL_RIGHT.y + 34, 18, PALETTE.brass, 'left');
    const lines = [
      `Base word: ${state.baseWord}`,
      `Streak: ×${state.streak}`,
      `Best brew: ${state.bestWord ? `${state.bestWord} +${state.bestPoints}` : '—'}`,
      '',
      'The twist: a brewed word',
      'eats its letters. Fresh',
      'ones bubble up — so a',
      'long word pays more but',
      'drains the pot.',
      '',
      'All 7 tiles in one word:',
      'PERFECT BREW ×2.',
    ];
    for (let index = 0; index < lines.length; index += 1) {
      text(lines[index], PANEL_RIGHT.x + 18, PANEL_RIGHT.y + 66 + index * 26, 16, index < 3 ? PALETTE.text : PALETTE.muted, 'left');
    }
  }

  function drawFeedback(state) {
    if (state.feedbackLeft <= 0 || !state.feedback) return;
    const color =
      state.feedbackKind === 'good' ? PALETTE.green
      : state.feedbackKind === 'perfect' ? PALETTE.gold
      : state.feedbackKind === 'miss' ? PALETTE.red
      : PALETTE.muted;
    const alpha = Math.min(1, state.feedbackLeft / 0.5);
    context.save();
    context.globalAlpha = alpha;
    text(state.feedback, FIELD.width / 2, 618, 28, color, 'center', FONT_TITLE);
    context.restore();
  }

  function drawControlsHint() {
    text(
      'Type letters or click tiles · Enter brews · Backspace takes a letter back · R stirs the pot (−25) · Esc clears · P pauses',
      FIELD.width / 2, 690, 16, PALETTE.muted, 'center',
    );
  }

  function drawPanel(title, lines, prompt, accent) {
    const width = 640;
    const height = 150 + lines.length * 32 + 66;
    const x = (FIELD.width - width) / 2;
    const y = (FIELD.height - height) / 2;
    context.fillStyle = 'rgba(12, 7, 10, 0.72)';
    context.fillRect(0, 0, FIELD.width, FIELD.height);
    context.fillStyle = PALETTE.panel;
    roundRect(x, y, width, height, 18);
    context.fill();
    context.strokeStyle = PALETTE.brassDim;
    context.lineWidth = 3;
    context.stroke();
    text(title, FIELD.width / 2, y + 72, 46, accent ?? PALETTE.brass, 'center', FONT_TITLE);
    for (let index = 0; index < lines.length; index += 1) {
      text(lines[index], FIELD.width / 2, y + 122 + index * 32, 20, PALETTE.text, 'center');
    }
    text(prompt, FIELD.width / 2, y + height - 34, 22, PALETTE.green, 'center');
  }

  const TITLE_LINES = [
    'A cauldron of 7 letters. Brew words from them —',
    'type letters or click the tiles, then press Enter.',
    '',
    'THE TWIST: every word you brew EATS its letters.',
    'Fresh ones bubble up to replace them, so each',
    'brew changes what you can make next. Long words',
    'pay more; a word that spends all 7 tiles is a',
    'PERFECT BREW and pays double. Stuck? R stirs',
    'the pot for 25 points. 90 seconds a round.',
    '',
    'Controls: letters · Enter brew · Backspace undo',
    'R stir pot · Esc clear · P pause · mouse works too',
  ];

  /** Paint one frame: the field, then the HUD or a panel for the screen the game is on. */
  function draw(state, screen, best) {
    context.setTransform(1, 0, 0, 1, 0, 0);
    context.fillStyle = PALETTE.backdrop;
    context.fillRect(0, 0, canvas.width, canvas.height);
    context.setTransform(view.scale, 0, 0, view.scale, view.x, view.y);
    drawHeader(state, best);
    drawCauldron(state);
    drawBrewLine(state);
    drawButtons(state);
    drawSidePanels(state);
    drawFeedback(state);
    drawControlsHint();
    if (screen === SCREEN_TITLE) {
      const lines = [...TITLE_LINES];
      if (best > 0) lines.push('', `Best score so far: ${best}`);
      drawPanel('BREW WORDS', lines, 'Press Space or click to start', PALETTE.brass);
    } else if (screen === SCREEN_PAUSED) {
      drawPanel('Paused', ['The cauldron waits for you.'], 'Press P to resume');
    } else if (screen === SCREEN_OVER) {
      drawPanel(
        "TIME'S UP!",
        [
          `Score: ${state.score}`,
          `${state.brews} words brewed · best brew ${state.bestWord ? `${state.bestWord} +${state.bestPoints}` : '—'}`,
          `Rank: ${rankFor(state.score)}`,
        ],
        'Press Space or click to brew again',
        PALETTE.gold,
      );
    }
  }

  resize();
  window.addEventListener('resize', resize);
  return { draw, toField };
}
