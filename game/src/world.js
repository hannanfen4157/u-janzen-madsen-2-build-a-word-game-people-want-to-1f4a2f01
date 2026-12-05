// The game's rules and state, with no drawing and no browser in it: the cauldron of tiles,
// the brew being built, brewing a word, spending its letters, the refill, the score and
// the round timer. step() advances one fixed step and reports what happened, so the caller
// can react without the world knowing about screens or sound. Nothing here allocates after
// createWorld returns, except the short brewed-words list.

import {
  CAULDRON_SIZE,
  FEEDBACK_SECONDS,
  LENGTH_POINTS,
  MIN_WORD,
  PERFECT_MULTIPLIER,
  REFILL_COST,
  ROUND_SECONDS,
  STREAK_CAP,
  STREAK_STEP,
} from './config.js';
import { BAG, BASE_WORDS, LETTER_BONUS, WORDS } from './words.js';
import { pick } from './random.js';

export const EVENT_BREWED = 1;
export const EVENT_MISS = 2;
export const EVENT_OVER = 4;

/** Points a word earns, before the perfect-brew doubling. */
export function scoreWord(word, streak) {
  let points = LENGTH_POINTS[word.length] ?? 10;
  for (const letter of word) points += LETTER_BONUS[letter] ?? 0;
  points += Math.min(STREAK_CAP, STREAK_STEP * streak);
  return points;
}

/** True when `word` can be spelled from `tiles` (each tile spent once). */
export function canForm(word, tiles) {
  const pool = {};
  for (const tile of tiles) pool[tile.letter] = (pool[tile.letter] || 0) + 1;
  for (const letter of word) {
    if (!pool[letter]) return false;
    pool[letter] -= 1;
  }
  return true;
}

/** The best-scoring word the cauldron can brew right now (longest, then most points). */
export function bestBrewableWord(tiles) {
  let best = null;
  let bestScore = -1;
  for (const word of WORDS) {
    if (word.length < MIN_WORD || !canForm(word, tiles)) continue;
    const points = scoreWord(word, 0);
    if (best === null || word.length > best.length || (word.length === best.length && points > bestScore)) {
      best = word;
      bestScore = points;
    }
  }
  return best;
}

export function createWorld(random) {
  const tiles = [];
  for (let index = 0; index < CAULDRON_SIZE; index += 1) {
    tiles.push({ id: index, letter: 'A', used: false });
  }
  const state = {
    tiles,
    brew: [],
    brewed: [],
    score: 0,
    streak: 0,
    bestWord: '',
    bestPoints: 0,
    timeLeft: ROUND_SECONDS,
    feedback: '',
    feedbackKind: '',
    feedbackLeft: 0,
    baseWord: '',
    over: false,
    brews: 0,
    misses: 0,
    spent: 0,
  };
  let nextId = CAULDRON_SIZE;

  function drawLetter() {
    return BAG[Math.floor(random() * BAG.length)];
  }

  function setFeedback(text, kind) {
    state.feedback = text;
    state.feedbackKind = kind;
    state.feedbackLeft = FEEDBACK_SECONDS;
  }

  function refillTiles() {
    for (const tile of state.tiles) {
      if (tile.used) {
        tile.used = false;
        tile.letter = drawLetter();
        tile.id = nextId;
        nextId += 1;
      }
    }
    // The pot never goes dead: if nothing in the word book can be brewed from it,
    // swap out the rarest tile for a fresh draw, a few times at most.
    for (let attempt = 0; attempt < CAULDRON_SIZE; attempt += 1) {
      if (anyBrewable()) return;
      let worst = 0;
      for (let index = 1; index < tiles.length; index += 1) {
        const bonus = LETTER_BONUS[tiles[index].letter] ?? 0;
        const worstBonus = LETTER_BONUS[tiles[worst].letter] ?? 0;
        if (bonus > worstBonus) worst = index;
      }
      tiles[worst].letter = drawLetter();
      tiles[worst].id = nextId;
      nextId += 1;
    }
  }

  /** True when at least one word in the book can be brewed from the cauldron now. */
  function anyBrewable() {
    for (const word of WORDS) {
      if (word.length >= MIN_WORD && canForm(word, state.tiles)) return true;
    }
    return false;
  }

  function reset() {
    state.baseWord = pick(random, BASE_WORDS);
    const letters = state.baseWord.split('');
    for (let index = 0; index < CAULDRON_SIZE; index += 1) {
      // A base word shorter than the cauldron tops its tiles up from the bag.
      tiles[index].letter = letters[index] ?? drawLetter();
      tiles[index].used = false;
      tiles[index].id = index;
    }
    nextId = CAULDRON_SIZE;
    state.brew = [];
    state.brewed = [];
    state.score = 0;
    state.streak = 0;
    state.bestWord = '';
    state.bestPoints = 0;
    state.timeLeft = ROUND_SECONDS;
    state.feedback = `The cauldron holds ${state.baseWord} — brew from its letters!`;
    state.feedbackKind = 'info';
    state.feedbackLeft = FEEDBACK_SECONDS;
    state.over = false;
    state.brews = 0;
    state.misses = 0;
    state.spent = 0;
  }

  /** Add one tile's letter to the brew, by its index in the cauldron. Returns false when spent. */
  function addTile(index) {
    const tile = tiles[index];
    if (!tile || tile.used || state.over) return false;
    tile.used = true;
    state.brew.push(tile.id);
    return true;
  }

  /** Add the first free tile carrying `letter`. */
  function addLetter(letter) {
    for (let index = 0; index < tiles.length; index += 1) {
      if (!tiles[index].used && tiles[index].letter === letter) return addTile(index);
    }
    return false;
  }

  /** Take the last letter back out of the brew. */
  function takeBack() {
    const id = state.brew.pop();
    if (id === undefined) return false;
    const tile = tiles.find((t) => t.id === id);
    if (tile) tile.used = false;
    return true;
  }

  /** Empty the brew, freeing every tile in it. */
  function clearBrew() {
    while (takeBack()) { /* all letters back */ }
  }

  function brewWord() {
    if (state.over) return 0;
    const letters = state.brew.map((id) => tiles.find((t) => t.id === id).letter);
    const word = letters.join('');
    if (word.length < MIN_WORD) {
      setFeedback(`Too short — brew at least ${MIN_WORD} letters.`, 'miss');
      return 0;
    }
    if (!WORDS.has(word)) {
      state.misses += 1;
      state.streak = 0;
      clearBrew();
      setFeedback(`"${word}" is not in the word book.`, 'miss');
      return EVENT_MISS;
    }
    const perfect = state.brew.length === CAULDRON_SIZE;
    let points = scoreWord(word, state.streak);
    if (perfect) points *= PERFECT_MULTIPLIER;
    state.score += points;
    state.streak += 1;
    state.brews += 1;
    state.spent += word.length;
    if (points > state.bestPoints) {
      state.bestPoints = points;
      state.bestWord = word;
    }
    state.brewed.unshift({ word, points, perfect });
    if (state.brewed.length > 9) state.brewed.pop();
    state.brew = [];
    refillTiles();
    setFeedback(
      perfect ? `PERFECT BREW! ${word} +${points}` : `Brewed ${word} +${points}`,
      perfect ? 'perfect' : 'good',
    );
    return EVENT_BREWED;
  }

  /** Discard every tile and draw fresh ones; costs points and breaks the streak. */
  function stirPot() {
    if (state.over) return false;
    if (state.score < REFILL_COST) {
      setFeedback(`Stirring costs ${REFILL_COST} points — brew more first.`, 'miss');
      return false;
    }
    state.score -= REFILL_COST;
    state.streak = 0;
    clearBrew();
    for (const tile of tiles) {
      tile.used = true;
    }
    refillTiles();
    setFeedback('The pot is stirred — fresh letters bubble up!', 'info');
    return true;
  }

  /** One fixed step: the timer runs down and the feedback banner fades. */
  function step(dt) {
    if (state.over) return 0;
    state.timeLeft -= dt;
    if (state.feedbackLeft > 0) state.feedbackLeft = Math.max(0, state.feedbackLeft - dt);
    if (state.timeLeft <= 0) {
      state.timeLeft = 0;
      state.over = true;
      clearBrew();
      return EVENT_OVER;
    }
    return 0;
  }

  reset();
  return { state, reset, addTile, addLetter, takeBack, clearBrew, brewWord, stirPot, step };
}
