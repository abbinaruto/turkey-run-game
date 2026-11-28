// Turkey Run — the game loop. It owns the screen (title, play, over), the clock and
// the wiring between input, world, sound and render. The world owns the rules; this
// file only drives it, one fixed step at a time.
import { VIEW, BEST_KEY } from './config.js';
import { World, EVENT_HIT, EVENT_CAUGHT, EVENT_ESCAPED, EVENT_STAGE, EVENT_PICKUP, EVENT_HIDE } from './world.js';
import { SoundBank } from './audio.js';
import { Input } from './input.js';
import { drawScreen, SCREEN_TITLE, SCREEN_PLAY, SCREEN_OVER } from './render.js';
import { stageShot } from './shots.js';

const STEP = 1 / 60;

const canvas = document.getElementById('game');
const ctx = canvas.getContext('2d');
const statusLine = document.getElementById('status');
canvas.width = VIEW.width;
canvas.height = VIEW.height;

const world = new World();
const sound = new SoundBank();
const input = new Input(canvas);
input.onFirstGesture = () => sound.unlock();

const ui = {
  best: readBest(),
  muted: false,
  paused: false,
  time: 0,
};
let screen = SCREEN_TITLE;
let buttons = [];

function readBest() {
  try {
    return Number(window.localStorage.getItem(BEST_KEY) || 0) || 0;
  } catch (error) {
    return 0;
  }
}

function saveBest(score) {
  if (score <= ui.best) return;
  ui.best = score;
  try {
    window.localStorage.setItem(BEST_KEY, String(score));
  } catch (error) {
    // Private browsing or no storage: the best score just lives for this session.
  }
}

function announce(text) {
  if (statusLine) statusLine.textContent = text;
}

function startRun() {
  world.reset((Date.now() % 2147483647) || 1);
  screen = SCREEN_PLAY;
  ui.paused = false;
  sound.gobble();
  announce('The run begins. Jump the fences, hide behind hay bales, and outrun the farmer.');
}

function endRun() {
  screen = SCREEN_OVER;
  saveBest(world.score);
  if (world.overReason === 'escaped') {
    sound.escaped();
    announce(`Escaped! Score ${world.score}. Press R to run again.`);
  } else {
    sound.caught();
    announce(`Caught at ${Math.floor(world.distance)} metres. Score ${world.score}. Press R to run again.`);
  }
}

function handleEvents(events) {
  if (events & EVENT_HIT) sound.hit();
  if (events & EVENT_PICKUP) sound.pickup(false);
  if (events & EVENT_HIDE) sound.hide();
  if (events & EVENT_STAGE) {
    sound.stage();
    sound.farmerYell();
  }
  if (events & EVENT_CAUGHT) endRun();
  if (events & EVENT_ESCAPED) endRun();
}

function clickHits(button, click) {
  return click.x >= button.x && click.x <= button.x + button.width
    && click.y >= button.y && click.y <= button.y + button.height;
}

function handleClicks() {
  for (const click of input.clicks) {
    let hitButton = null;
    for (const candidate of buttons) {
      if (clickHits(candidate, click)) {
        hitButton = candidate;
        break;
      }
    }
    if (hitButton) {
      sound.click();
      if (hitButton.id === 'start' || hitButton.id === 'restart') startRun();
      if (hitButton.id === 'mute') ui.muted = sound.toggleMute();
      continue;
    }
    // A click on the scene itself: start on the title, jump mid-run, restart at the end.
    if (screen === SCREEN_TITLE) startRun();
    else if (screen === SCREEN_OVER) startRun();
    else if (screen === SCREEN_PLAY && world.turkey.onGround) {
      pendingJump = true;
    }
  }
}

let pendingJump = false;

function frame(now) {
  requestAnimationFrame(frame);
  const dt = Math.min(0.1, (now - lastNow) / 1000 || STEP);
  lastNow = now;
  ui.time += dt;

  if (input.mutePressed) ui.muted = sound.toggleMute();
  handleClicks();

  if (screen === SCREEN_TITLE) {
    world.idle(dt);
    if (input.jumpPressed || input.restartPressed) startRun();
  } else if (screen === SCREEN_PLAY) {
    if (input.pausePressed) {
      ui.paused = !ui.paused;
      announce(ui.paused ? 'Paused.' : 'Running!');
    }
    if (!ui.paused) {
      let accumulated = dt;
      let guard = 0;
      while (accumulated >= STEP && guard < 5) {
        const actions = {
          jump: input.jumpPressed || pendingJump,
          down: input.downPressed,
          dash: input.dashPressed,
          left: input.leftHeld,
          right: input.rightHeld,
        };
        pendingJump = false;
        const events = world.step(STEP, actions);
        handleEvents(events);
        accumulated -= STEP;
        guard += 1;
        if (world.overReason) break;
      }
      sound.updateMusic(dt, true);
    }
  } else if (screen === SCREEN_OVER) {
    if (input.restartPressed) startRun();
  }

  buttons = drawScreen(ctx, screen, world, ui);
  input.endFrame();
}

let lastNow = 0;

// ?shot=title|play|kitchen|end renders one deterministic scene for a screenshot:
// the real game, played forward by its autopilot, drawn once.
const shotName = new URLSearchParams(window.location.search).get('shot');
if (shotName) {
  const staged = stageShot(shotName, world);
  screen = staged.screen;
  ui.best = Math.max(ui.best, staged.best);
  if (screen === SCREEN_OVER && world.overReason) saveBest(world.score);
  buttons = drawScreen(ctx, screen, world, ui);
  window.__shotReady = true;
} else {
  announce('Turkey Run. Press Space or click to start the run.');
  requestAnimationFrame(frame);
}
