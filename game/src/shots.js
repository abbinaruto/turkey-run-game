// The screenshot scenes behind ?shot=title|play|kitchen|end. Each one plays the real
// rules forward from a fresh seeded world for a fixed number of steps, steered by a
// simple autopilot (jump the obstacle ahead, step away from a falling knife, hide
// behind hay when the farmer closes in, dash when he is nearly on the turkey), so the
// frame is what a short game really looks like and the same seed always gives the
// same frame. The end scene's pilot is careless on purpose, so it gets caught.
import { KIND_HAY } from './world.js';
import { SCREEN_OVER, SCREEN_PLAY, SCREEN_TITLE } from './render.js';

const STEP = 1 / 60;
const PLAY_SECONDS = 24;
const KITCHEN_DISTANCE = 680;
const END_LIMIT_SECONDS = 240;

/** The autopilot's actions for one step. `careless` jumps late and never hides or dashes. */
function autopilot(world, careless) {
  const actions = { jump: false, down: false, dash: false, left: false, right: false };
  const turkey = world.turkey;
  if (careless) {
    for (const obstacle of world.obstacles) {
      if (obstacle.spent) continue;
      const ahead = obstacle.x - world.turkeyX();
      if (ahead > 0 && ahead < 55 && turkey.onGround) actions.jump = true;
    }
    return actions;
  }
  // Step away from a knife that is about to land on the turkey: the knife is 16 wide
  // and the turkey's box reaches 50 from its centre, so 80 leaves a real margin.
  for (const knife of world.knives) {
    if (Math.abs(knife.x - world.turkeyX()) < 80) {
      if (knife.x >= world.turkeyX()) actions.left = true;
      else actions.right = true;
    }
  }
  // The nearest obstacle ahead.
  let nearest = null;
  for (const obstacle of world.obstacles) {
    if (obstacle.spent) continue;
    const ahead = obstacle.x - world.turkeyX();
    if (ahead > -20 && (nearest === null || ahead < nearest.x - world.turkeyX())) nearest = obstacle;
  }
  if (nearest) {
    const ahead = nearest.x - world.turkeyX();
    if (nearest.kind === KIND_HAY && world.farmer.gap < 300) {
      // A bale is a hiding place when the farmer is close: run up to it on the
      // ground instead of jumping it, and duck behind it. Last resort, jump it.
      if (ahead < 90 && turkey.onGround) actions.down = true;
      else if (ahead < 40 && turkey.onGround) actions.jump = true;
    } else if (ahead < 190 && turkey.onGround) {
      actions.jump = true; // jump early: the airtime must clear the whole obstacle
    }
  }
  if (world.farmer.gap < 200 && world.dashCooldown <= 0 && turkey.onGround) actions.dash = true;
  return actions;
}

/**
 * Set `world` to the named scene (title, play, kitchen or end; any other name is
 * title) and return the screen to draw over it and the best score to show.
 */
export function stageShot(name, world) {
  if (name === 'play') {
    world.reset(11);
    for (let index = 0; index < PLAY_SECONDS / STEP; index += 1) {
      if (world.step(STEP, autopilot(world, false)) !== 0 && world.overReason) break;
    }
    // Settle the frame: the turkey on the ground with the next obstacle in sight,
    // so the shot reads as a run in play rather than a mid-air pause.
    for (let index = 0; index < 2 / STEP && !world.overReason; index += 1) {
      const turkey = world.turkey;
      let nearestAhead = Infinity;
      for (const obstacle of world.obstacles) {
        if (obstacle.spent) continue;
        const ahead = obstacle.x - world.turkeyX();
        if (ahead > 0 && ahead < nearestAhead) nearestAhead = ahead;
      }
      if (turkey.onGround && world.turkey.invuln <= 0 && world.flash <= 0 && nearestAhead > 100 && nearestAhead < 420) break;
      world.step(STEP, autopilot(world, false));
    }
    const over = world.overReason !== null;
    return { screen: over ? SCREEN_OVER : SCREEN_PLAY, best: world.score };
  }
  if (name === 'kitchen') {
    world.reset(23);
    let steps = 0;
    while (world.distance < KITCHEN_DISTANCE && steps < 90 / STEP) {
      world.step(STEP, autopilot(world, false));
      steps += 1;
      if (world.overReason) break;
    }
    for (let index = 0; index < 90 && !world.overReason; index += 1) {
      world.step(STEP, autopilot(world, false));
    }
    // Settle the frame like the play scene, but wait for the kitchen's own dangers:
    // an oven ahead or a knife in the air, turkey on the ground and unhurt.
    for (let index = 0; index < 4 / STEP && !world.overReason; index += 1) {
      const turkey = world.turkey;
      let nearestOvenAhead = Infinity;
      for (const obstacle of world.obstacles) {
        if (obstacle.spent || obstacle.kind !== 'oven') continue;
        const ahead = obstacle.x - world.turkeyX();
        if (ahead > 0 && ahead < nearestOvenAhead) nearestOvenAhead = ahead;
      }
      const knifeNear = world.knives.length > 0;
      if (turkey.onGround && world.turkey.invuln <= 0 && world.flash <= 0
        && ((nearestOvenAhead > 120 && nearestOvenAhead < 450) || knifeNear)) break;
      world.step(STEP, autopilot(world, false));
    }
    const over = world.overReason !== null;
    return { screen: over ? SCREEN_OVER : SCREEN_PLAY, best: world.score };
  }
  if (name === 'end') {
    world.reset(31);
    for (let index = 0; index < END_LIMIT_SECONDS / STEP; index += 1) {
      if (world.step(STEP, autopilot(world, true)) !== 0 && world.overReason) break;
    }
    return { screen: SCREEN_OVER, best: world.score };
  }
  world.reset(7);
  world.idle(5);
  return { screen: SCREEN_TITLE, best: 0 };
}
