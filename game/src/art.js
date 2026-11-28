// Every picture in the game is drawn here with canvas paths: the turkey, the farmer,
// the farmyard, the barn and the kitchen, and all the things to dodge. Nothing is loaded
// from a file, so the art is the game's own.
import { VIEW, GROUND_Y, TURKEY, PALETTE, STAGES, KIND_FENCE, KIND_HAY, KIND_PUMPKIN, KIND_OVEN, KIND_KNIFE, KIND_CORN, KIND_GOLDEN_CORN } from './config.js';

function ellipse(ctx, x, y, rx, ry) {
  ctx.beginPath();
  ctx.ellipse(x, y, rx, ry, 0, 0, Math.PI * 2);
  ctx.fill();
}

function circle(ctx, x, y, r) {
  ctx.beginPath();
  ctx.arc(x, y, r, 0, Math.PI * 2);
  ctx.fill();
}

/** The turkey, mid-stride. `cycle` drives the legs, `sliding` ducks it low. */
export function drawTurkey(ctx, x, feetY, cycle, sliding, hidden, invuln, time) {
  if (hidden) return; // tucked behind the hay bale: only a tail feather pokes out
  ctx.save();
  if (invuln > 0 && Math.floor(time * 12) % 2 === 0) ctx.globalAlpha = 0.35;
  ctx.translate(x, feetY);
  const run = Math.sin(cycle * 6);
  const legSwing = sliding ? 0 : run * 7;
  // Tail fan: five autumn feathers.
  for (let index = 0; index < 5; index += 1) {
    const angle = -0.9 + index * 0.45;
    ctx.save();
    ctx.translate(-14, -34);
    ctx.rotate(angle);
    ctx.fillStyle = PALETTE.featherFan[index];
    ctx.beginPath();
    ctx.ellipse(0, -22, 9, 24, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = '#f7e3b0';
    ctx.beginPath();
    ctx.ellipse(0, -30, 4, 8, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.restore();
  }
  // Legs.
  ctx.strokeStyle = '#e8a13a';
  ctx.lineWidth = 4;
  ctx.lineCap = 'round';
  ctx.beginPath();
  ctx.moveTo(-4, -16);
  ctx.lineTo(-4 + legSwing, 0);
  ctx.moveTo(6, -16);
  ctx.lineTo(6 - legSwing, 0);
  ctx.stroke();
  // Body.
  ctx.fillStyle = PALETTE.turkeyBody;
  ellipse(ctx, 4, sliding ? -22 : -32, 24, sliding ? 15 : 22);
  ctx.fillStyle = PALETTE.turkeyLight;
  ellipse(ctx, 10, sliding ? -20 : -28, 14, sliding ? 10 : 14);
  // Wing.
  ctx.fillStyle = PALETTE.turkeyDark;
  ctx.beginPath();
  ctx.ellipse(0, sliding ? -22 : -30, 13, 8, -0.4, 0, Math.PI * 2);
  ctx.fill();
  // Head, beak, wattle, eye.
  ctx.fillStyle = PALETTE.turkeyBody;
  circle(ctx, 24, sliding ? -34 : -52, 11);
  ctx.fillStyle = PALETTE.beak;
  ctx.beginPath();
  ctx.moveTo(33, -54);
  ctx.lineTo(44, -50);
  ctx.lineTo(33, -47);
  ctx.closePath();
  ctx.fill();
  ctx.fillStyle = PALETTE.wattle;
  ctx.beginPath();
  ctx.ellipse(31, -44, 3.5, 6, 0.3, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = '#1c1410';
  circle(ctx, 27, -55, 2.2);
  ctx.restore();
}

/** The farmer, chasing from behind. `mode` is 'chase' or 'search'; in the kitchen he carries a cleaver. */
export function drawFarmer(ctx, x, feetY, cycle, mode, kitchen, time) {
  ctx.save();
  ctx.translate(x, feetY);
  const run = Math.sin(cycle * 7);
  const searching = mode === 'search';
  // Legs: pounding when chasing, planted and turning when searching.
  ctx.strokeStyle = PALETTE.farmerOveralls;
  ctx.lineWidth = 7;
  ctx.lineCap = 'round';
  ctx.beginPath();
  if (searching) {
    ctx.moveTo(-6, -34);
    ctx.lineTo(-8, 0);
    ctx.moveTo(6, -34);
    ctx.lineTo(10, 0);
  } else {
    ctx.moveTo(-6, -34);
    ctx.lineTo(-6 + run * 9, 0);
    ctx.moveTo(6, -34);
    ctx.lineTo(6 - run * 9, 0);
  }
  ctx.stroke();
  // Overalls body.
  ctx.fillStyle = PALETTE.farmerOveralls;
  ctx.fillRect(-14, -72, 28, 40);
  ctx.fillStyle = PALETTE.farmerShirt;
  ctx.fillRect(-14, -72, 28, 12);
  // Arms: reaching forward when chasing, hand shading eyes when searching.
  ctx.strokeStyle = PALETTE.farmerShirt;
  ctx.lineWidth = 6;
  ctx.beginPath();
  if (searching) {
    ctx.moveTo(10, -66);
    ctx.lineTo(20, -84);
  } else {
    ctx.moveTo(10, -66);
    ctx.lineTo(26, -56 + run * 4);
    ctx.moveTo(-10, -66);
    ctx.lineTo(-24, -56 - run * 4);
  }
  ctx.stroke();
  if (kitchen) {
    // The cleaver, glinting.
    ctx.save();
    ctx.translate(28, -56 + run * 4);
    ctx.rotate(0.5);
    ctx.fillStyle = '#dfe6ee';
    ctx.fillRect(0, -4, 22, 12);
    ctx.fillStyle = '#4a2e1e';
    ctx.fillRect(-8, -2, 9, 8);
    ctx.restore();
  }
  // Head, beard, nose.
  ctx.fillStyle = PALETTE.farmerSkin;
  circle(ctx, 0, -82, 12);
  ctx.fillStyle = '#e8e0d0';
  ctx.beginPath();
  ctx.ellipse(2, -74, 10, 6, 0, 0, Math.PI);
  ctx.fill();
  ctx.fillStyle = PALETTE.farmerSkin;
  circle(ctx, 12, -82, 3);
  ctx.fillStyle = '#1c1410';
  circle(ctx, searching ? -2 : 5, -85, 2);
  // Straw hat.
  ctx.fillStyle = PALETTE.farmerHat;
  ctx.beginPath();
  ctx.ellipse(0, -92, 20, 5, 0, 0, Math.PI * 2);
  ctx.fill();
  ctx.beginPath();
  ctx.ellipse(0, -96, 11, 6, 0, Math.PI, 0);
  ctx.fill();
  if (searching) {
    // "?" of confusion above his hat.
    ctx.fillStyle = '#fff3d6';
    ctx.font = 'bold 22px sans-serif';
    ctx.fillText('?', 14, -108);
  }
  ctx.restore();
}

function drawCloud(ctx, x, y, scale) {
  ctx.fillStyle = 'rgba(255, 250, 235, 0.9)';
  ellipse(ctx, x, y, 34 * scale, 16 * scale);
  ellipse(ctx, x + 22 * scale, y + 4 * scale, 26 * scale, 13 * scale);
  ellipse(ctx, x - 24 * scale, y + 5 * scale, 22 * scale, 11 * scale);
}

function drawBarn(ctx, x, groundY) {
  ctx.fillStyle = '#a03d16';
  ctx.fillRect(x, groundY - 130, 150, 130);
  ctx.fillStyle = '#7d2c0e';
  ctx.beginPath();
  ctx.moveTo(x - 12, groundY - 130);
  ctx.lineTo(x + 75, groundY - 178);
  ctx.lineTo(x + 162, groundY - 130);
  ctx.closePath();
  ctx.fill();
  ctx.strokeStyle = '#f7e3b0';
  ctx.lineWidth = 3;
  ctx.strokeRect(x + 55, groundY - 72, 40, 72);
  ctx.beginPath();
  ctx.moveTo(x + 55, groundY - 72);
  ctx.lineTo(x + 95, groundY);
  ctx.moveTo(x + 95, groundY - 72);
  ctx.lineTo(x + 55, groundY);
  ctx.stroke();
  ctx.fillStyle = '#f7e3b0';
  ctx.fillRect(x + 18, groundY - 112, 24, 24);
  ctx.fillRect(x + 108, groundY - 112, 24, 24);
}

function drawTree(ctx, x, groundY, scale) {
  ctx.fillStyle = '#7a4a22';
  ctx.fillRect(x - 5 * scale, groundY - 46 * scale, 10 * scale, 46 * scale);
  ctx.fillStyle = '#c96a1e';
  circle(ctx, x, groundY - 62 * scale, 26 * scale);
  ctx.fillStyle = '#e8a13a';
  circle(ctx, x - 18 * scale, groundY - 48 * scale, 16 * scale);
  circle(ctx, x + 18 * scale, groundY - 50 * scale, 15 * scale);
}

function drawFenceRun(ctx, y, offset) {
  ctx.strokeStyle = '#8a5a2b';
  ctx.lineWidth = 5;
  ctx.beginPath();
  ctx.moveTo(0, y - 26);
  ctx.lineTo(VIEW.width, y - 26);
  ctx.moveTo(0, y - 12);
  ctx.lineTo(VIEW.width, y - 12);
  ctx.stroke();
  ctx.fillStyle = '#6b421e';
  for (let x = -((offset % 90) + 90); x < VIEW.width + 90; x += 90) {
    ctx.fillRect(x, y - 36, 8, 36);
  }
}

/** The world behind the action: sky, sun, clouds, barn, trees, fence and ground. */
export function drawBackground(ctx, stageIndex, scrollPx, time) {
  const stage = STAGES[stageIndex];
  const gradient = ctx.createLinearGradient(0, 0, 0, GROUND_Y);
  gradient.addColorStop(0, stage.skyTop);
  gradient.addColorStop(1, stage.skyBottom);
  ctx.fillStyle = gradient;
  ctx.fillRect(0, 0, VIEW.width, GROUND_Y + 2);
  // Sun.
  ctx.fillStyle = '#fff3c4';
  circle(ctx, 820, 84, 34);
  ctx.fillStyle = 'rgba(255, 243, 196, 0.5)';
  circle(ctx, 820, 84, 48);
  drawCloud(ctx, 180 - (scrollPx * 0.08) % 1100, 70, 1);
  drawCloud(ctx, 560 - (scrollPx * 0.12) % 1100, 120, 0.8);
  drawCloud(ctx, 900 - (scrollPx * 0.05) % 1100, 50, 1.2);
  if (stageIndex === 2) {
    // The kitchen: a window, tiles and hanging pans instead of open sky.
    ctx.fillStyle = 'rgba(122, 58, 20, 0.25)';
    ctx.fillRect(0, 0, VIEW.width, GROUND_Y);
    ctx.fillStyle = '#f7e3b0';
    ctx.fillRect(60, 60, 130, 110);
    ctx.fillStyle = '#f2c531';
    circle(ctx, 125, 105, 26);
    ctx.strokeStyle = '#5f3618';
    ctx.lineWidth = 4;
    ctx.strokeRect(60, 60, 130, 110);
    ctx.beginPath();
    ctx.moveTo(125, 60);
    ctx.lineTo(125, 170);
    ctx.moveTo(60, 115);
    ctx.lineTo(190, 115);
    ctx.stroke();
    ctx.strokeStyle = '#3a3a44';
    ctx.lineWidth = 3;
    for (let index = 0; index < 4; index += 1) {
      const px = 700 + index * 62;
      circle(ctx, px, 150, 20);
      ctx.beginPath();
      ctx.moveTo(px, 130);
      ctx.lineTo(px, 104);
      ctx.stroke();
    }
  } else {
    const barnX = 640 - (scrollPx * 0.25) % 1200;
    drawBarn(ctx, barnX, GROUND_Y);
    drawTree(ctx, 120 - (scrollPx * 0.4) % 1100, GROUND_Y, 1);
    drawTree(ctx, 420 - (scrollPx * 0.4 + 300) % 1100, GROUND_Y, 0.8);
    drawTree(ctx, 880 - (scrollPx * 0.4 + 600) % 1100, GROUND_Y, 1.1);
  }
  // Ground.
  ctx.fillStyle = stage.ground;
  ctx.fillRect(0, GROUND_Y, VIEW.width, VIEW.height - GROUND_Y);
  ctx.fillStyle = stage.groundDark;
  ctx.fillRect(0, GROUND_Y, VIEW.width, 6);
  if (stageIndex === 2) {
    // The kitchen floor: chequered tiles and a skirting board, no farm fence.
    ctx.fillStyle = '#8a5a3a';
    for (let x = 0; x < VIEW.width; x += 48) {
      ctx.fillRect(x, GROUND_Y + 46, 24, 42);
    }
    ctx.fillStyle = '#5f3618';
    ctx.fillRect(0, GROUND_Y + 88, VIEW.width, 4);
  } else {
    drawFenceRun(ctx, GROUND_Y, scrollPx * 0.6);
  }
  // Scattered leaves drifting by.
  ctx.fillStyle = 'rgba(217, 123, 43, 0.7)';
  for (let index = 0; index < 6; index += 1) {
    const lx = ((index * 173 + 200 - scrollPx * 0.9) % 1100 + 1100) % 1100 - 60;
    const ly = GROUND_Y + 22 + ((index * 37) % 52) + Math.sin(time * 2 + index) * 3;
    ctx.save();
    ctx.translate(lx, ly);
    ctx.rotate(index);
    ctx.fillRect(-5, -2, 10, 4);
    ctx.restore();
  }
}

export function drawObstacle(ctx, obstacle) {
  const x = obstacle.x;
  const top = GROUND_Y - obstacle.height;
  ctx.save();
  if (obstacle.spent) {
    ctx.translate(x + obstacle.width / 2, GROUND_Y);
    ctx.rotate(0.5);
    ctx.translate(-(x + obstacle.width / 2), -GROUND_Y);
    ctx.globalAlpha = 0.75;
  }
  if (obstacle.kind === KIND_FENCE) {
    ctx.fillStyle = '#8a5a2b';
    ctx.fillRect(x, top, obstacle.width, obstacle.height);
    ctx.fillStyle = '#6b421e';
    ctx.fillRect(x - 4, top + 8, obstacle.width + 8, 7);
    ctx.fillRect(x - 4, top + 30, obstacle.width + 8, 7);
    ctx.fillStyle = '#f7e3b0';
    ctx.font = 'bold 13px sans-serif';
    ctx.fillText('KEEP OUT', x - 2, top + 24);
  } else if (obstacle.kind === KIND_HAY) {
    ctx.fillStyle = PALETTE.hay;
    ellipse(ctx, x + 33, top + 30, 34, 30);
    ctx.fillStyle = PALETTE.hayDark;
    ctx.beginPath();
    ctx.ellipse(x + 33, top + 30, 26, 22, 0, 0, Math.PI * 2);
    ctx.stroke();
    ctx.strokeStyle = PALETTE.hayDark;
    ctx.lineWidth = 2;
    for (let index = -2; index <= 2; index += 1) {
      ctx.beginPath();
      ctx.moveTo(x + 33 + index * 10, top + 10);
      ctx.lineTo(x + 33 + index * 12, top + 50);
      ctx.stroke();
    }
  } else if (obstacle.kind === KIND_PUMPKIN) {
    ctx.fillStyle = PALETTE.pumpkin;
    ellipse(ctx, x + 23, top + 22, 23, 18);
    ctx.fillStyle = '#c85a1e';
    ctx.beginPath();
    ctx.ellipse(x + 23, top + 22, 14, 18, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = PALETTE.pumpkin;
    ellipse(ctx, x + 23, top + 22, 8, 18);
    ctx.fillStyle = '#4a7a3f';
    ctx.fillRect(x + 19, top - 6, 8, 10);
    ctx.fillStyle = '#1c1410';
    circle(ctx, x + 16, top + 16, 2.5);
    circle(ctx, x + 30, top + 16, 2.5);
    ctx.strokeStyle = '#1c1410';
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.arc(x + 23, top + 20, 8, 0.15 * Math.PI, 0.85 * Math.PI);
    ctx.stroke();
  } else if (obstacle.kind === KIND_OVEN) {
    ctx.fillStyle = PALETTE.oven;
    ctx.fillRect(x, top, obstacle.width, obstacle.height);
    ctx.fillStyle = '#3a3a44';
    ctx.fillRect(x + 10, top + 12, obstacle.width - 20, 40);
    // The fire inside, licking out of the oven door.
    ctx.fillStyle = PALETTE.ovenHot;
    ctx.beginPath();
    ctx.moveTo(x + 22, top + 48);
    ctx.quadraticCurveTo(x + 30, top + 18, x + 42, top + 48);
    ctx.quadraticCurveTo(x + 52, top + 24, x + 62, top + 48);
    ctx.quadraticCurveTo(x + 74, top + 20, x + 84, top + 48);
    ctx.closePath();
    ctx.fill();
    ctx.fillStyle = '#ffd23a';
    ctx.beginPath();
    ctx.moveTo(x + 36, top + 48);
    ctx.quadraticCurveTo(x + 44, top + 30, x + 52, top + 48);
    ctx.quadraticCurveTo(x + 60, top + 32, x + 70, top + 48);
    ctx.closePath();
    ctx.fill();
    ctx.fillStyle = '#dfe6ee';
    for (let index = 0; index < 3; index += 1) {
      circle(ctx, x + 22 + index * 34, top + 66, 5);
    }
    ctx.fillStyle = '#fff3d6';
    ctx.font = 'bold 15px sans-serif';
    ctx.fillText('HOT!', x + 44, top - 8);
  }
  ctx.restore();
}

export function drawKnife(ctx, knife) {
  if (knife.state === 'warn') {
    // The warning: a flashing target where the knife is about to land.
    const blink = Math.floor(knife.warnTimer * 14) % 2 === 0;
    ctx.fillStyle = blink ? 'rgba(255, 77, 46, 0.55)' : 'rgba(255, 77, 46, 0.2)';
    ellipse(ctx, knife.x, GROUND_Y + 4, 26, 7);
    ctx.fillStyle = PALETTE.danger;
    ctx.font = 'bold 20px sans-serif';
    ctx.fillText('!', knife.x - 4, GROUND_Y - 76);
    return;
  }
  ctx.save();
  ctx.translate(knife.x, knife.y);
  ctx.rotate(0.12);
  ctx.fillStyle = PALETTE.knifeBlade;
  ctx.beginPath();
  ctx.moveTo(-7, -34);
  ctx.lineTo(7, -34);
  ctx.lineTo(0, 22);
  ctx.closePath();
  ctx.fill();
  ctx.fillStyle = PALETTE.knifeHandle;
  ctx.fillRect(-6, -52, 12, 20);
  ctx.restore();
}

export function drawPickup(ctx, pickup, time) {
  const bob = Math.sin(pickup.bob + time) * 3;
  const y = pickup.y + bob;
  ctx.save();
  ctx.translate(pickup.x, y);
  if (pickup.kind === KIND_GOLDEN_CORN) {
    ctx.fillStyle = 'rgba(242, 197, 49, 0.35)';
    circle(ctx, 0, 0, 20 + Math.sin(time * 5) * 3);
  }
  ctx.fillStyle = pickup.kind === KIND_GOLDEN_CORN ? '#ffd23a' : PALETTE.corn;
  ctx.beginPath();
  ctx.ellipse(0, 0, 9, 15, 0.3, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = '#7ec850';
  ctx.beginPath();
  ctx.ellipse(8, -12, 8, 4, -0.6, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = 'rgba(120, 70, 10, 0.5)';
  for (let index = -1; index <= 1; index += 1) {
    circle(ctx, index * 4, -6 + Math.abs(index) * 4, 1.2);
    circle(ctx, index * 4, 2 + Math.abs(index) * 3, 1.2);
  }
  ctx.restore();
}
