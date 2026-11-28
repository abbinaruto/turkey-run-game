// The three screens — title, the run with its HUD, and the end — drawn from the
// world's state. Each draw returns the clickable buttons on that screen, so main.js
// can turn a mouse click into the same action as a key press.
import { VIEW, GROUND_Y, GOAL_DISTANCE, TURKEY, PALETTE } from './config.js';
import { drawBackground, drawTurkey, drawFarmer, drawObstacle, drawKnife, drawPickup } from './art.js';

export const SCREEN_TITLE = 'title';
export const SCREEN_PLAY = 'play';
export const SCREEN_OVER = 'over';

function button(ctx, id, x, y, width, height, label, sublabel) {
  ctx.save();
  ctx.fillStyle = '#a03d16';
  ctx.fillRect(x + 3, y + 4, width, height);
  ctx.fillStyle = '#e8722a';
  ctx.fillRect(x, y, width, height);
  ctx.strokeStyle = '#fff3d6';
  ctx.lineWidth = 3;
  ctx.strokeRect(x + 2, y + 2, width - 4, height - 4);
  ctx.fillStyle = '#fff3d6';
  ctx.textAlign = 'center';
  ctx.font = 'bold 24px sans-serif';
  ctx.fillText(label, x + width / 2, y + height / 2 + (sublabel ? -2 : 8));
  if (sublabel) {
    ctx.font = '15px sans-serif';
    ctx.fillText(sublabel, x + width / 2, y + height / 2 + 20);
  }
  ctx.restore();
  return { id, x, y, width, height };
}

function drawLives(ctx, lives, x, y) {
  ctx.save();
  ctx.font = '22px sans-serif';
  ctx.textAlign = 'left';
  for (let index = 0; index < 3; index += 1) {
    ctx.fillStyle = index < lives ? '#ff4d2e' : 'rgba(255, 243, 214, 0.3)';
    ctx.fillText('♥', x + index * 28, y);
  }
  ctx.restore();
}

function drawHud(ctx, world, ui) {
  const distance = Math.floor(world.distance);
  ctx.save();
  // Top bar.
  ctx.fillStyle = PALETTE.hudBg;
  ctx.fillRect(0, 0, VIEW.width, 64);
  ctx.fillStyle = PALETTE.hudText;
  ctx.textAlign = 'left';
  ctx.font = 'bold 22px sans-serif';
  ctx.fillText(`SCORE ${String(world.score).padStart(5, '0')}`, 16, 28);
  ctx.font = '18px sans-serif';
  ctx.fillText(`DISTANCE ${distance}m / ${GOAL_DISTANCE}m`, 16, 52);
  ctx.textAlign = 'center';
  ctx.font = 'bold 18px sans-serif';
  ctx.fillText(world.stage.name, VIEW.width / 2, 26);
  // Farmer closeness meter: the redder and fuller, the nearer he is.
  const closeness = 1 - world.farmer.gap / 420;
  ctx.fillStyle = 'rgba(255, 243, 214, 0.25)';
  ctx.fillRect(VIEW.width / 2 - 90, 36, 180, 12);
  ctx.fillStyle = closeness > 0.75 ? PALETTE.danger : closeness > 0.45 ? '#e8a13a' : PALETTE.safe;
  ctx.fillRect(VIEW.width / 2 - 90, 36, 180 * closeness, 12);
  ctx.strokeStyle = '#fff3d6';
  ctx.lineWidth = 2;
  ctx.strokeRect(VIEW.width / 2 - 90, 36, 180, 12);
  ctx.fillStyle = PALETTE.hudText;
  ctx.font = 'bold 12px sans-serif';
  ctx.fillText(world.farmer.mode === 'search' ? 'FARMER IS SEARCHING…' : 'FARMER', VIEW.width / 2, 60);
  ctx.textAlign = 'right';
  drawLives(ctx, world.lives, VIEW.width - 108, 28);
  ctx.fillStyle = PALETTE.hudText;
  ctx.font = '15px sans-serif';
  ctx.fillText(`BEST ${ui.best}`, VIEW.width - 16, 52);
  // Dash readiness, bottom right.
  const ready = world.dashCooldown <= 0;
  ctx.textAlign = 'right';
  ctx.font = 'bold 15px sans-serif';
  ctx.fillStyle = ready ? '#7ec850' : 'rgba(255, 243, 214, 0.55)';
  ctx.fillText(ready ? 'DASH READY  [SHIFT]' : 'DASH…', VIEW.width - 16, VIEW.height - 16);
  // Controls hint, bottom left.
  ctx.textAlign = 'left';
  ctx.fillStyle = 'rgba(255, 243, 214, 0.85)';
  ctx.font = '14px sans-serif';
  ctx.fillText('SPACE jump · ↓ hide behind hay · SHIFT dash · P pause · M sound', 16, VIEW.height - 16);
  ctx.restore();
}

function drawTitle(ctx, world, ui) {
  drawBackground(ctx, 0, ui.time * 20, ui.time);
  // The stars of the show, waiting on the start line.
  drawFarmer(ctx, 250, GROUND_Y, ui.time, 'chase', false, ui.time);
  drawTurkey(ctx, 720, GROUND_Y, ui.time, false, false, 0, ui.time);
  ctx.save();
  ctx.textAlign = 'center';
  ctx.fillStyle = 'rgba(40, 20, 8, 0.55)';
  ctx.fillRect(0, 66, VIEW.width, 150);
  ctx.fillStyle = '#fff3d6';
  ctx.font = 'bold 76px sans-serif';
  ctx.fillText('TURKEY RUN', VIEW.width / 2, 138);
  ctx.fillStyle = '#ffd23a';
  ctx.font = 'bold 26px sans-serif';
  ctx.fillText('ESCAPE THE THANKSGIVING TABLE!', VIEW.width / 2, 178);
  ctx.fillStyle = '#fff3d6';
  ctx.font = '18px sans-serif';
  ctx.fillText('The farmer is coming for dinner — and you are dinner. Run 1000m to the forest.', VIEW.width / 2, 206);
  ctx.font = '16px sans-serif';
  ctx.fillStyle = '#6b421e';
  ctx.fillText('↑ / SPACE jump the fences · ↓ hide behind hay bales · SHIFT dash away · grab the corn', VIEW.width / 2, 268);
  ctx.fillText('Dodge the oven and the falling carving knives in the kitchen. Three lives. No second dinner.', VIEW.width / 2, 292);
  if (ui.best > 0) {
    ctx.fillStyle = '#a03d16';
    ctx.font = 'bold 18px sans-serif';
    ctx.fillText(`BEST ESCAPE SO FAR: ${ui.best} points`, VIEW.width / 2, 326);
  }
  ctx.restore();
  const start = button(ctx, 'start', VIEW.width / 2 - 170, 352, 340, 62, '▶  START THE RUN', 'or press SPACE');
  const mute = button(ctx, 'mute', VIEW.width - 130, VIEW.height - 58, 110, 40, ui.muted ? '🔇 MUTED' : '🔊 SOUND', '');
  return [start, mute];
}

function drawPlay(ctx, world, ui) {
  ctx.save();
  if (world.shake > 0) {
    const magnitude = world.shake * 9;
    ctx.translate((Math.random() - 0.5) * magnitude, (Math.random() - 0.5) * magnitude);
  }
  drawBackground(ctx, world.stageIndex, world.distance * 48, ui.time);
  for (const pickup of world.pickups) drawPickup(ctx, pickup, ui.time);
  for (const obstacle of world.obstacles) drawObstacle(ctx, obstacle);
  for (const knife of world.knives) drawKnife(ctx, knife);
  const turkeyX = world.turkeyX();
  // The farmer is always at least partly on screen while chasing, so the chase
  // reads at a glance; while searching he stands by the bale, looking for the turkey.
  let farmerX = turkeyX - world.farmer.gap;
  if (world.farmer.mode === 'search') farmerX = turkeyX - 130;
  else farmerX = Math.max(farmerX, 10);
  drawFarmer(ctx, farmerX, GROUND_Y, world.turkey.runCycle, world.farmer.mode, world.stageIndex === 2, ui.time);
  drawTurkey(ctx, turkeyX, world.turkey.y, world.turkey.runCycle, world.turkey.sliding, world.turkey.hidden, world.turkey.invuln, ui.time);
  if (world.turkey.hidden) {
    // Only a tail feather pokes out of the hay while the turkey hides.
    ctx.save();
    ctx.fillStyle = PALETTE.featherFan[0];
    ctx.beginPath();
    ctx.ellipse(turkeyX - 6, GROUND_Y - 66, 7, 14, -0.4, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = '#fff3d6';
    ctx.font = 'bold 15px sans-serif';
    ctx.textAlign = 'center';
    ctx.fillText('shhh…', turkeyX, GROUND_Y - 84);
    ctx.restore();
  }
  ctx.restore();
  if (world.flash > 0) {
    ctx.fillStyle = `rgba(255, 40, 20, ${world.flash * 0.3})`;
    ctx.fillRect(0, 0, VIEW.width, VIEW.height);
  }
  drawHud(ctx, world, ui);
  if (world.bannerTimer > 0 && world.banner) {
    ctx.save();
    ctx.globalAlpha = Math.min(1, world.bannerTimer);
    ctx.textAlign = 'center';
    ctx.fillStyle = 'rgba(40, 20, 8, 0.7)';
    ctx.fillRect(0, 96, VIEW.width, 56);
    ctx.fillStyle = '#ffd23a';
    ctx.font = 'bold 34px sans-serif';
    ctx.fillText(world.banner, VIEW.width / 2, 134);
    ctx.restore();
  }
  if (ui.paused) {
    ctx.save();
    ctx.fillStyle = 'rgba(20, 10, 4, 0.6)';
    ctx.fillRect(0, 0, VIEW.width, VIEW.height);
    ctx.fillStyle = '#fff3d6';
    ctx.textAlign = 'center';
    ctx.font = 'bold 44px sans-serif';
    ctx.fillText('PAUSED', VIEW.width / 2, 250);
    ctx.font = '18px sans-serif';
    ctx.fillText('Press P to keep running', VIEW.width / 2, 288);
    ctx.restore();
  }
  return [];
}

function drawOver(ctx, world, ui) {
  const escaped = world.overReason === 'escaped';
  drawBackground(ctx, world.stageIndex, world.distance * 48, ui.time);
  ctx.save();
  ctx.fillStyle = 'rgba(20, 10, 4, 0.55)';
  ctx.fillRect(0, 0, VIEW.width, VIEW.height);
  ctx.textAlign = 'center';
  if (escaped) {
    drawTurkey(ctx, VIEW.width / 2 - 120, 300, ui.time, false, false, 0, ui.time);
    ctx.fillStyle = '#7ec850';
    ctx.font = 'bold 72px sans-serif';
    ctx.fillText('ESCAPED!', VIEW.width / 2, 150);
    ctx.fillStyle = '#fff3d6';
    ctx.font = '22px sans-serif';
    ctx.fillText('You made it to the forest — no Thanksgiving dinner for you!', VIEW.width / 2, 196);
    ctx.font = '18px sans-serif';
    ctx.fillText('The farmer is still searching the barn. Probably forever.', VIEW.width / 2, 226);
  } else {
    drawFarmer(ctx, VIEW.width / 2 + 60, 300, ui.time, 'chase', false, ui.time);
    drawTurkey(ctx, VIEW.width / 2 - 60, 300, ui.time, false, false, 0, ui.time);
    ctx.fillStyle = PALETTE.danger;
    ctx.font = 'bold 72px sans-serif';
    ctx.fillText('CAUGHT!', VIEW.width / 2, 150);
    ctx.fillStyle = '#fff3d6';
    ctx.font = '22px sans-serif';
    ctx.fillText(`The farmer got you at ${Math.floor(world.distance)}m — dinner is almost served.`, VIEW.width / 2, 196);
    ctx.font = '18px sans-serif';
    ctx.fillText('Tip: hide behind hay bales when he closes in, and dash in the kitchen.', VIEW.width / 2, 226);
  }
  ctx.fillStyle = '#ffd23a';
  ctx.font = 'bold 26px sans-serif';
  ctx.fillText(`SCORE ${world.score}   ·   DISTANCE ${Math.floor(world.distance)}m   ·   CORN ${world.cornEaten}`, VIEW.width / 2, 350);
  ctx.fillStyle = '#fff3d6';
  ctx.font = '18px sans-serif';
  const bestLine = world.score >= ui.best && world.score > 0 ? '★ NEW BEST! ★' : `BEST ${ui.best}`;
  ctx.fillText(bestLine, VIEW.width / 2, 382);
  ctx.restore();
  const again = button(ctx, 'restart', VIEW.width / 2 - 170, 412, 340, 62, '↻  RUN AGAIN', 'or press R');
  return [again];
}

/** Draw the current screen; returns the buttons a click can hit. */
export function drawScreen(ctx, screen, world, ui) {
  ctx.clearRect(0, 0, VIEW.width, VIEW.height);
  if (screen === SCREEN_TITLE) return drawTitle(ctx, world, ui);
  if (screen === SCREEN_OVER) return drawOver(ctx, world, ui);
  return drawPlay(ctx, world, ui);
}
