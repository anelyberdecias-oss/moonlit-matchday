// players.js — the footballers themselves: squad building from formations,
// per-player movement with stamina, and gentle separation so kits never stack.

import { FORMATION, PITCH, PLAYER_RADIUS, SPEED, STAMINA, TEAMS } from './config.js';
import { clamp } from './rng.js';

export class Player {
  constructor(teamIndex, spot, indexInTeam) {
    this.team = teamIndex;
    this.role = spot.role;
    this.number = spot.number;
    this.radius = PLAYER_RADIUS;
    this.home = spotToPitch(teamIndex, spot);
    this.x = this.home.x;
    this.y = this.home.y;
    this.vx = 0;
    this.vy = 0;
    this.facing = TEAMS[teamIndex].attacksRight ? 0 : Math.PI;
    this.stamina = 1;
    this.sprinting = false;
    this.tackleCooldown = 0;
    this.celebrate = 0; // seconds of arms-up celebration left
    this.dive = 0; // goalkeeper dive timer
    this.runPhase = Math.random() * Math.PI * 2;
    this.indexInTeam = indexInTeam;
  }

  get isKeeper() {
    return this.role === 'gk';
  }

  get isTired() {
    return this.stamina <= STAMINA.tiredBelow;
  }

  get kit() {
    return TEAMS[this.team];
  }

  speedCap(sprinting) {
    const base = TEAMS[this.team].human ? SPEED.jog : SPEED.aiJog;
    const sprintCap = TEAMS[this.team].human ? SPEED.sprint : SPEED.aiSprint;
    let cap = sprinting && this.stamina > STAMINA.tiredBelow ? sprintCap : base;
    if (this.stamina <= STAMINA.tiredBelow) cap *= 0.82;
    if (this.isKeeper) cap = SPEED.gk;
    return cap;
  }

  moveTowards(targetX, targetY, dt, effort = 1) {
    const dx = targetX - this.x;
    const dy = targetY - this.y;
    const dist = Math.sqrt(dx * dx + dy * dy);
    const wantSprint = effort > 0.85 && dist > 60;
    const cap = this.speedCap(wantSprint) * Math.min(1, effort + 0.25);
    if (dist < 3) {
      this.vx = 0;
      this.vy = 0;
      return;
    }
    const speed = Math.min(cap, dist / Math.max(dt, 0.001));
    this.vx = (dx / dist) * speed;
    this.vy = (dy / dist) * speed;
    this.facing = Math.atan2(this.vy, this.vx);
    this.applyMove(dt, wantSprint);
  }

  applyMove(dt, sprinting) {
    this.x += this.vx * dt;
    this.y += this.vy * dt;
    this.x = clamp(this.x, PITCH.left + this.radius, PITCH.right - this.radius);
    this.y = clamp(this.y, PITCH.top + this.radius, PITCH.bottom - this.radius);
    this.sprinting = sprinting && (this.vx !== 0 || this.vy !== 0);
    if (this.sprinting) this.stamina = Math.max(0, this.stamina - STAMINA.drainPerSecond * dt);
    else this.stamina = Math.min(1, this.stamina + STAMINA.regenPerSecond * dt);
    const speed = Math.sqrt(this.vx * this.vx + this.vy * this.vy);
    this.runPhase += dt * (4 + speed * 0.055);
  }

  updateTimers(dt) {
    if (this.tackleCooldown > 0) this.tackleCooldown -= dt;
    if (this.celebrate > 0) this.celebrate -= dt;
    if (this.dive > 0) this.dive -= dt;
  }
}

export function spotToPitch(teamIndex, spot) {
  const flip = TEAMS[teamIndex].attacksRight ? 0 : 1;
  const fx = flip ? 1 - spot.x : spot.x;
  const fy = flip ? 1 - spot.y : spot.y;
  return {
    x: PITCH.left + fx * PITCH.width,
    y: PITCH.top + fy * PITCH.height,
  };
}

export function buildSquads() {
  const squads = TEAMS.map((_, teamIndex) =>
    FORMATION.map((spot, i) => new Player(teamIndex, spot, i)),
  );
  return squads;
}

export function resetToFormation(squads, kickoffTeam) {
  for (const squad of squads) {
    for (const p of squad) {
      p.x = p.home.x;
      p.y = p.home.y;
      p.vx = 0;
      p.vy = 0;
      p.stamina = Math.min(1, p.stamina + 0.4);
      p.facing = TEAMS[p.team].attacksRight ? 0 : Math.PI;
    }
  }
  // The kickoff side crowds the centre spot; the other side holds its half.
  const taker = squads[kickoffTeam].find((p) => p.role === 'fwd');
  const partner = squads[kickoffTeam].find((p) => p.role === 'mid' && p.number === 10);
  if (taker) {
    taker.x = PITCH.cx - (TEAMS[kickoffTeam].attacksRight ? 16 : -16);
    taker.y = PITCH.cy;
    taker.facing = TEAMS[kickoffTeam].attacksRight ? 0 : Math.PI;
  }
  if (partner) {
    partner.x = PITCH.cx - (TEAMS[kickoffTeam].attacksRight ? 44 : -44);
    partner.y = PITCH.cy + 26;
  }
}

export function separatePlayers(allPlayers) {
  for (let i = 0; i < allPlayers.length; i++) {
    for (let j = i + 1; j < allPlayers.length; j++) {
      const a = allPlayers[i];
      const b = allPlayers[j];
      const dx = b.x - a.x;
      const dy = b.y - a.y;
      const dist = Math.sqrt(dx * dx + dy * dy);
      const minDist = a.radius + b.radius - 2;
      if (dist > 0.01 && dist < minDist) {
        const push = ((minDist - dist) / 2) * 0.7;
        const nx = dx / dist;
        const ny = dy / dist;
        a.x -= nx * push;
        a.y -= ny * push;
        b.x += nx * push;
        b.y += ny * push;
      }
    }
  }
}
