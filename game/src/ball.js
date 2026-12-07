// ball.js — the match ball: position, velocity, height (shots rise and fall),
// spin trail, dribbling possession and the three ways a player strikes it.

import { BALL_RADIUS, PITCH, SPEED } from './config.js';
import { clamp } from './rng.js';

export class Ball {
  constructor() {
    this.trail = [];
    this.resetToCentre();
  }

  resetToCentre() {
    this.x = PITCH.cx;
    this.y = PITCH.cy;
    this.vx = 0;
    this.vy = 0;
    this.z = 0; // height above the grass, for rising shots
    this.vz = 0;
    this.owner = null; // player currently dribbling, if any
    this.freeTimer = 0; // time before anyone may pick it up again
    this.lastTouch = null; // team index of the last player to touch it
    this.trail.length = 0;
  }

  placeAt(x, y) {
    this.x = x;
    this.y = y;
    this.vx = 0;
    this.vy = 0;
    this.z = 0;
    this.vz = 0;
    this.owner = null;
    this.trail.length = 0;
  }

  get speed() {
    return Math.sqrt(this.vx * this.vx + this.vy * this.vy);
  }

  get loose() {
    return this.owner === null;
  }

  strike(angle, power, lift = 0) {
    this.vx = Math.cos(angle) * power;
    this.vy = Math.sin(angle) * power;
    this.vz = lift;
    this.owner = null;
    this.freeTimer = 0.22;
  }

  passTowards(targetX, targetY, leadSeconds = 0.25) {
    const dx = targetX - this.x;
    const dy = targetY - this.y;
    const dist = Math.max(24, Math.sqrt(dx * dx + dy * dy));
    const speed = clamp(dist / 0.55, 240, SPEED.pass + 90);
    this.vx = (dx / dist) * speed;
    this.vy = (dy / dist) * speed;
    this.vz = 0;
    this.owner = null;
    this.freeTimer = 0.18 + leadSeconds * 0.2;
  }

  shootTowards(goalX, goalY, powerScale = 1) {
    const dx = goalX - this.x;
    const dy = goalY - this.y;
    const dist = Math.max(30, Math.sqrt(dx * dx + dy * dy));
    const angle = Math.atan2(dy, dx);
    const power = SPEED.shoot * powerScale;
    this.vx = Math.cos(angle) * power;
    this.vy = Math.sin(angle) * power;
    // Longer shots climb higher and dip back onto the goal mouth.
    this.vz = clamp(dist * 0.55, 60, 210);
    this.owner = null;
    this.freeTimer = 0.3;
  }

  update(dt) {
    if (this.freeTimer > 0) this.freeTimer -= dt;

    if (this.owner) {
      // Dribble: the ball sits just ahead of the owner's boots.
      const o = this.owner;
      this.x = o.x + Math.cos(o.facing) * (o.radius + BALL_RADIUS - 2);
      this.y = o.y + Math.sin(o.facing) * (o.radius + BALL_RADIUS - 2);
      this.vx = o.vx;
      this.vy = o.vy;
      this.z = 0;
      this.vz = 0;
      this.pushTrail();
      return;
    }

    this.x += this.vx * dt;
    this.y += this.vy * dt;
    const keep = Math.exp(-SPEED.ballFriction * 2.2 * dt);
    this.vx *= keep;
    this.vy *= keep;
    if (this.speed < 6) {
      this.vx = 0;
      this.vy = 0;
    }

    if (this.z > 0 || this.vz > 0) {
      this.z += this.vz * dt;
      this.vz -= 620 * dt;
      if (this.z <= 0) {
        this.z = 0;
        this.vz = this.vz < -90 ? -this.vz * 0.35 : 0;
      }
    }
    this.pushTrail();
  }

  pushTrail() {
    if (this.speed > 260) {
      this.trail.push({ x: this.x, y: this.y, z: this.z, life: 0.22 });
      if (this.trail.length > 14) this.trail.shift();
    }
    for (const t of this.trail) t.life -= 1 / 60;
    this.trail = this.trail.filter((t) => t.life > 0);
  }

  outOfBounds() {
    if (this.x < PITCH.left || this.x > PITCH.right) return 'goal-line';
    if (this.y < PITCH.top || this.y > PITCH.bottom) return 'touchline';
    return null;
  }
}
