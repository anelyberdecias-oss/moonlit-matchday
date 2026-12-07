// main.js — boots Moonlit Matchday: canvas, fixed-step match loop, sound
// unlock on first interaction, click-to-restart, and the frozen screenshot
// poses selected with ?shot=<name>.

import { VIEW_HEIGHT, VIEW_WIDTH } from './config.js';
import { Input } from './input.js';
import { Match } from './matchState.js';
import { Stadium } from './pitchRender.js';
import { drawActors } from './spritesRender.js';
import { drawPhaseOverlay, drawScoreboard, drawStaminaAndHints } from './hudRender.js';
import { SoundBox } from './sound.js';
import { applyShotPose } from './shotPoses.js';

const canvas = document.getElementById('game');
const ctx = canvas.getContext('2d');
canvas.width = VIEW_WIDTH;
canvas.height = VIEW_HEIGHT;

const sound = new SoundBox();
const input = new Input();
const stadium = new Stadium();
const match = new Match(sound);

const params = new URLSearchParams(window.location.search);
const shotName = params.get('shot');
const frozen = shotName !== null && applyShotPose(match, shotName);

// A handle for automated play-tests and curious consoles.
window.__moonlit = { match, stadium };

function render() {
  stadium.draw(ctx, match.time, match.excitement);
  drawActors(ctx, match);
  drawScoreboard(ctx, match);
  drawStaminaAndHints(ctx, match);
  drawPhaseOverlay(ctx, match);
}

function frame() {
  render();
  const status = document.getElementById('status');
  if (status) {
    status.textContent =
      `Amber Owls ${match.scores[0]}, Frost Wolves ${match.scores[1]}, ` +
      `clock ${match.clockText}, phase ${match.phase}.`;
  }
}

if (frozen) {
  // Screenshot mode: pose once, keep re-rendering the same still scene so a
  // headless browser can capture it at any moment.
  match.time = 2.4;
  frame();
  setInterval(frame, 250);
  window.__moonlitReady = true;
} else {
  window.addEventListener('pointerdown', () => {
    sound.unlock();
    if (match.phase === 'fulltime') match.resetMatch();
  });
  window.addEventListener('keydown', () => sound.unlock());

  let last = performance.now();
  let accumulator = 0;
  const STEP = 1 / 120;
  function loop(now) {
    const elapsed = Math.min(0.1, (now - last) / 1000);
    last = now;
    accumulator += elapsed;
    while (accumulator >= STEP) {
      const move = input.moveVector();
      match.lastMoveY = move.y;
      match.update(STEP, input);
      accumulator -= STEP;
    }
    input.endFrame();
    frame();
    requestAnimationFrame(loop);
  }
  requestAnimationFrame(loop);
}
