// The run itself: the turkey's physics, the farmer's chase, the obstacles, the corn,
// the stages from farmyard to kitchen, and what ends a run. Pure state and numbers —
// it knows nothing about the canvas, so the screenshot scenes can drive it step by step.
import {
  VIEW, GROUND_Y, GOAL_DISTANCE, PX_PER_M, TURKEY, FARMER, STAGES, SCORE, LIVES_START,
  KIND_FENCE, KIND_HAY, KIND_PUMPKIN, KIND_OVEN, KIND_KNIFE, KIND_CORN, KIND_GOLDEN_CORN,
} from './config.js';
import { makeRandom, range, pick } from './random.js';

export { KIND_FENCE, KIND_HAY, KIND_PUMPKIN, KIND_OVEN, KIND_KNIFE, KIND_CORN, KIND_GOLDEN_CORN };

export const EVENT_NONE = 0;
export const EVENT_HIT = 1;
export const EVENT_CAUGHT = 2;
export const EVENT_ESCAPED = 4;
export const EVENT_STAGE = 8;
export const EVENT_PICKUP = 16;
export const EVENT_HIDE = 32;

const OBSTACLE_SIZE = {
  [KIND_FENCE]: { width: 46, height: 56 },
  [KIND_HAY]: { width: 66, height: 60 },
  [KIND_PUMPKIN]: { width: 46, height: 38 },
  [KIND_OVEN]: { width: 96, height: 80 },
};
const STEP = 1 / 60;

function boxesOverlap(a, b) {
  return a.x < b.x + b.width && a.x + a.width > b.x && a.y < b.y + b.height && a.y + a.height > b.y;
}

export class World {
  constructor() {
    this.reset(20261128);
  }

  reset(seed) {
    this.random = makeRandom(seed);
    this.seed = seed;
    this.time = 0;
    this.distance = 0;
    this.score = 0;
    this.lives = LIVES_START;
    this.stageIndex = 0;
    this.overReason = null; // 'caught' | 'escaped' | null
    this.turkey = {
      y: GROUND_Y, // feet
      vy: 0,
      xOffset: 0, // sideways movement from the run line, -100 to +370
      onGround: true,
      sliding: false,
      slideTimer: 0,
      hidden: false,
      hiddenTimer: 0,
      invuln: 0,
      runCycle: 0,
    };
    this.farmer = { gap: FARMER.startGap, mode: 'chase', searchTimer: 0, yellAt: 0 };
    this.obstacles = [];
    this.knives = [];
    this.pickups = [];
    this.spawnIn = 420; // pixels of travel until the next obstacle
    this.knifeIn = 2.0;
    this.slowed = 0;
    this.dashTimer = 0;
    this.dashCooldown = 0;
    this.shake = 0;
    this.flash = 0;
    this.banner = '';
    this.bannerTimer = 0;
    this.cornEaten = 0;
    this.hides = 0;
    this.hits = 0;
  }

  get stage() {
    return STAGES[this.stageIndex];
  }

  get speedPx() {
    if (this.turkey.hidden) return 0;
    let speed = this.stage.cruise;
    if (this.slowed > 0) speed *= 0.55;
    if (this.dashTimer > 0) speed *= 1.7;
    return speed;
  }

  /** The turkey's screen x: its run line plus how far it has stepped sideways. */
  turkeyX() {
    return TURKEY.x + this.turkey.xOffset;
  }

  turkeyBox() {
    const height = this.turkey.sliding ? 34 : TURKEY.height;
    return {
      x: this.turkeyX() + 4,
      y: this.turkey.y - height,
      width: TURKEY.width - 8,
      height,
    };
  }

  /** One fixed step. `actions` is {jump, down, dash, left, right} booleans for this step. */
  step(dt, actions) {
    if (this.overReason) return EVENT_NONE;
    let events = EVENT_NONE;
    this.time += dt;
    const turkey = this.turkey;

    // Timers tick down.
    if (turkey.invuln > 0) turkey.invuln -= dt;
    if (turkey.slideTimer > 0) turkey.slideTimer -= dt;
    if (this.slowed > 0) this.slowed -= dt;
    if (this.dashTimer > 0) this.dashTimer -= dt;
    if (this.dashCooldown > 0) this.dashCooldown -= dt;
    if (this.shake > 0) this.shake = Math.max(0, this.shake - dt * 3);
    if (this.flash > 0) this.flash = Math.max(0, this.flash - dt * 2.5);
    if (this.bannerTimer > 0) this.bannerTimer -= dt;

    // Hiding: crouch behind a hay bale while the farmer searches and loses the trail.
    if (turkey.hidden) {
      turkey.hiddenTimer -= dt;
      if (this.farmer.mode === 'search') {
        this.farmer.searchTimer -= dt;
        if (this.farmer.searchTimer <= 0) {
          this.farmer.mode = 'chase';
          this.farmer.gap = FARMER.hideResetGap;
        }
      }
      if (turkey.hiddenTimer <= 0) {
        turkey.hidden = false;
        this.dashTimer = Math.max(this.dashTimer, 0.35); // burst out from behind the bale
      }
      return events; // the world holds its breath while the turkey hides
    }

    // Step sideways to dodge a falling knife or line up a jump.
    if (actions.left) turkey.xOffset = Math.max(-100, turkey.xOffset - 420 * dt);
    if (actions.right) turkey.xOffset = Math.min(370, turkey.xOffset + 420 * dt);

    // Jump, slide and dash.
    if (actions.jump && turkey.onGround) {
      turkey.vy = TURKEY.jumpVelocity;
      turkey.onGround = false;
      turkey.sliding = false;
    }
    if (actions.down && turkey.onGround && !turkey.sliding) {
      const bale = this.nearestHayBale();
      if (bale) {
        turkey.hidden = true;
        turkey.hiddenTimer = 1.6;
        bale.spent = true; // this bale is used up as cover: the turkey bursts past it
        this.farmer.mode = 'search';
        this.farmer.searchTimer = 2.2;
        this.hides += 1;
        return events | EVENT_HIDE;
      }
      turkey.sliding = true;
      turkey.slideTimer = TURKEY.slideSeconds;
    }
    if (turkey.slideTimer <= 0) turkey.sliding = false;
    if (actions.dash && this.dashCooldown <= 0 && turkey.onGround) {
      this.dashTimer = TURKEY.dashSeconds;
      this.dashCooldown = TURKEY.dashCooldownSeconds;
      this.farmer.gap = Math.min(420, this.farmer.gap + 90);
    }

    // Vertical physics.
    if (!turkey.onGround) {
      turkey.vy += TURKEY.gravity * dt;
      turkey.y += turkey.vy * dt;
      if (turkey.y >= GROUND_Y) {
        turkey.y = GROUND_Y;
        turkey.vy = 0;
        turkey.onGround = true;
      }
    }

    // Forward motion.
    let cruise = this.stage.cruise;
    if (this.slowed > 0) cruise *= 0.55;
    if (this.dashTimer > 0) cruise *= 1.7;
    const speedPx = cruise;
    this.distance += (speedPx * dt) / PX_PER_M;
    this.score = Math.floor(this.distance) * SCORE.perMetre
      + this.cornEaten * SCORE.corn + this.goldenEaten() * (SCORE.goldenCorn - SCORE.corn);
    turkey.runCycle += dt * (speedPx / 40);

    // The farmer: he gains when the turkey is slow, loses ground when it sprints.
    if (this.farmer.mode === 'chase') {
      this.farmer.gap += (speedPx - this.stage.farmer) * dt;
      this.farmer.gap = Math.max(0, Math.min(420, this.farmer.gap));
      if (this.farmer.gap <= FARMER.caughtGap) {
        this.overReason = 'caught';
        return events | EVENT_CAUGHT;
      }
    }

    // Stages grow harder as the turkey runs from the farmyard to the kitchen.
    const nextStage = STAGES.findIndex((s) => this.distance >= s.from && this.distance < s.to);
    if (nextStage !== -1 && nextStage !== this.stageIndex) {
      this.stageIndex = nextStage;
      this.banner = this.stage.name;
      this.bannerTimer = 2.2;
      events |= EVENT_STAGE;
    }

    this.spawnObstacles(speedPx, dt);
    this.spawnKnives(dt);
    this.moveEntities(speedPx, dt);
    events |= this.checkCollisions();

    if (this.distance >= GOAL_DISTANCE && !this.overReason) {
      this.overReason = 'escaped';
      this.score += this.lives * SCORE.escapeLifeBonus;
      events |= EVENT_ESCAPED;
    }
    return events;
  }

  goldenEaten() {
    return this._goldenEaten || 0;
  }

  nearestHayBale() {
    for (const obstacle of this.obstacles) {
      if (obstacle.kind !== KIND_HAY || obstacle.spent) continue;
      const ahead = obstacle.x - this.turkeyX();
      if (ahead > -10 && ahead < 120) return obstacle;
    }
    return null;
  }

  spawnObstacles(speedPx, dt) {
    this.spawnIn -= speedPx * dt;
    if (this.spawnIn > 0) return;
    const stage = this.stage;
    const [minGap, maxGap] = stage.spawnEvery;
    this.spawnIn = range(this.random, minGap, maxGap);
    const table = this.stageIndex === 0
      ? [KIND_FENCE, KIND_FENCE, KIND_PUMPKIN, KIND_HAY, KIND_CORN]
      : this.stageIndex === 1
        ? [KIND_FENCE, KIND_PUMPKIN, KIND_HAY, KIND_HAY, KIND_FENCE, KIND_CORN]
        : [KIND_OVEN, KIND_FENCE, KIND_HAY, KIND_OVEN, KIND_PUMPKIN, KIND_CORN];
    const kind = pick(this.random, table);
    const x = VIEW.width + 60;
    if (kind === KIND_CORN) {
      this.spawnCornArc(x, this.random() < 0.12);
      return;
    }
    const size = OBSTACLE_SIZE[kind];
    this.obstacles.push({ kind, x, width: size.width, height: size.height, spent: false, wobble: this.random() * Math.PI * 2 });
    if (this.random() < 0.45) this.spawnCornArc(x + 170, this.random() < 0.1);
  }

  spawnCornArc(x, golden) {
    const kind = golden ? KIND_GOLDEN_CORN : KIND_CORN;
    for (let index = 0; index < 3; index += 1) {
      this.pickups.push({
        kind,
        x: x + index * 44,
        y: GROUND_Y - 46 - Math.sin((index / 2) * Math.PI) * 74,
        taken: false,
        bob: this.random() * Math.PI * 2,
      });
    }
  }

  spawnKnives(dt) {
    const every = this.stage.knifeEverySeconds;
    if (!every) return;
    this.knifeIn -= dt;
    if (this.knifeIn > 0) return;
    this.knifeIn = range(this.random, every * 0.8, every * 1.3);
    const targetX = this.turkeyX() + range(this.random, -40, 80);
    this.knives.push({ kind: KIND_KNIFE, x: targetX, y: -30, vy: 0, state: 'warn', warnTimer: 0.55 });
  }

  moveEntities(speedPx, dt) {
    for (const obstacle of this.obstacles) obstacle.x -= speedPx * dt;
    this.obstacles = this.obstacles.filter((o) => o.x > -180);
    for (const pickup of this.pickups) {
      pickup.x -= speedPx * dt;
      pickup.bob += dt * 4;
    }
    this.pickups = this.pickups.filter((p) => !p.taken && p.x > -60);
    for (const knife of this.knives) {
      if (knife.state === 'warn') {
        knife.warnTimer -= dt;
        if (knife.warnTimer <= 0) knife.state = 'fall';
      } else {
        knife.vy += 3200 * dt;
        knife.y += knife.vy * dt;
      }
    }
    this.knives = this.knives.filter((k) => k.y < GROUND_Y + 30);
  }

  checkCollisions() {
    let events = EVENT_NONE;
    if (this.turkey.invuln > 0) return events;
    const box = this.turkeyBox();
    for (const obstacle of this.obstacles) {
      if (obstacle.spent) continue;
      const obstacleBox = { x: obstacle.x, y: GROUND_Y - obstacle.height, width: obstacle.width, height: obstacle.height };
      if (boxesOverlap(box, obstacleBox)) {
        obstacle.spent = true;
        events |= this.takeHit();
        if (this.overReason) return events;
      }
    }
    for (const knife of this.knives) {
      if (knife.state !== 'fall') continue;
      const knifeBox = { x: knife.x - 8, y: knife.y, width: 16, height: 74 };
      if (boxesOverlap(box, knifeBox)) {
        knife.y = GROUND_Y + 100; // it sticks in the ground, spent
        events |= this.takeHit();
        if (this.overReason) return events;
      }
    }
    for (const pickup of this.pickups) {
      if (pickup.taken) continue;
      const pickupBox = { x: pickup.x - 16, y: pickup.y - 16, width: 32, height: 32 };
      if (boxesOverlap(box, pickupBox)) {
        pickup.taken = true;
        if (pickup.kind === KIND_GOLDEN_CORN) {
          this._goldenEaten = (this._goldenEaten || 0) + 1;
        } else {
          this.cornEaten += 1;
        }
        events |= EVENT_PICKUP;
      }
    }
    return events;
  }

  takeHit() {
    this.lives -= 1;
    this.hits += 1;
    this.turkey.invuln = 1.5;
    this.slowed = 1.1;
    this.farmer.gap = Math.max(0, this.farmer.gap - 70);
    this.shake = 1;
    this.flash = 1;
    if (this.lives <= 0) {
      this.overReason = 'caught';
      return EVENT_HIT | EVENT_CAUGHT;
    }
    return EVENT_HIT;
  }

  /** Advance the world by `seconds` of fixed steps with no input (title-screen idle). */
  idle(seconds) {
    for (let t = 0; t < seconds; t += STEP) {
      this.time += STEP;
      this.turkey.runCycle += STEP * 4;
    }
  }
}
