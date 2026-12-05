// The screenshot scenes behind ?shot=start|play|end. Each one plays the real rules forward
// from a fresh world, steered by a simple autopilot (always brew the longest word the
// cauldron can make, then let the clock run), so the frame is what a short game really
// looks like and the same seed always gives the same frame.
import { FEEDBACK_SECONDS, STEP } from './config.js';
import { bestBrewableWord } from './world.js';
import { SCREEN_OVER, SCREEN_PLAY, SCREEN_TITLE } from './render.js';

const PLAY_SECONDS = 45;
const END_LIMIT_SECONDS = 600;

/** Advance the world `seconds` in fixed steps, brewing whenever the pilot can. */
function playForward(world, seconds, brewEverySeconds) {
  let sinceBrew = 0;
  for (let index = 0; index < seconds / STEP; index += 1) {
    if (world.state.over) break;
    sinceBrew += STEP;
    if (sinceBrew >= brewEverySeconds) {
      sinceBrew = 0;
      const word = bestBrewableWord(world.state.tiles);
      if (word !== null) {
        for (const letter of word) world.addLetter(letter);
        world.brewWord();
      } else if (world.state.score >= 25) {
        // The pot has gone stale: stir it, the way a player would.
        world.stirPot();
      }
    }
    world.step(STEP);
  }
}

/**
 * Set `world` to the named scene (start, play or end; any other name is start) and return the
 * screen to draw over it and the best score to show.
 */
export function stageShot(name, world) {
  world.reset();
  if (name !== 'play' && name !== 'end') {
    // The title screen shows the fresh cauldron and the full 90 seconds on the clock.
    return { screen: SCREEN_TITLE, best: 0 };
  }
  if (name === 'play') {
    playForward(world, PLAY_SECONDS, 2.5);
    // Leave a word half-typed in the brew line, so the frame shows a round in progress,
    // and put the last brew's feedback back up so the frame shows the game's reaction.
    const word = bestBrewableWord(world.state.tiles);
    if (word !== null) {
      for (const letter of word.slice(0, 3)) world.addLetter(letter);
    }
    const last = world.state.brewed[0];
    if (last) {
      world.state.feedback = last.perfect ? `PERFECT BREW! ${last.word} +${last.points}` : `Brewed ${last.word} +${last.points}`;
      world.state.feedbackKind = last.perfect ? 'perfect' : 'good';
      world.state.feedbackLeft = FEEDBACK_SECONDS;
    }
    return { screen: SCREEN_PLAY, best: world.state.score };
  }
  playForward(world, END_LIMIT_SECONDS, 2.0);
  return { screen: SCREEN_OVER, best: world.state.score };
}
