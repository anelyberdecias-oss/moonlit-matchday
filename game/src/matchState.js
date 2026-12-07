// matchState.js — the referee and the story of the game: phases (kickoff,
// play, goal celebration, restarts, full time), the clock, the score, human
// control with automatic player switching, and every restart rule.

import { Ball } from './ball.js';
import { CROSSBAR_HEIGHT, GOAL_WIDTH, MATCH_CLOCK_MINUTES, MATCH_REAL_SECONDS, PHASE_TIME, PITCH, TEAMS } from './config.js';
import { buildSquads, resetToFormation, separatePlayers } from './players.js';
import { goalMouthFor, ownGoalFor, updateAiPlayers, updateKeepers } from './opponentAi.js';
import { angleTo, clamp, distance } from './rng.js';

export class Match {
  constructor(sound) {
    this.sound = sound;
    this.squads = buildSquads();
    this.allPlayers = [...this.squads[0], ...this.squads[1]];
    this.ball = new Ball();
    this.time = 0;
    this.resetMatch();
  }

  resetMatch() {
    this.scores = [0, 0];
    this.elapsed = 0; // real seconds of playing time
    this.excitement = 0;
    this.lastScorer = null;
    this.lastEvent = 'kickoff';
    this.switchTimer = 0;
    this.restart = null;
    this.startKickoff(0);
  }

  get clockMinutes() {
    return Math.min(MATCH_CLOCK_MINUTES, (this.elapsed / MATCH_REAL_SECONDS) * MATCH_CLOCK_MINUTES);
  }

  get clockText() {
    const totalSeconds = Math.floor(this.clockMinutes * 60);
    const mm = String(Math.floor(totalSeconds / 60)).padStart(2, '0');
    const ss = String(totalSeconds % 60).padStart(2, '0');
    return `${mm}:${ss}`;
  }

  startKickoff(team) {
    resetToFormation(this.squads, team);
    this.ball.resetToCentre();
    this.kickoffTeam = team;
    this.phase = 'kickoff';
    this.phaseTimer = PHASE_TIME.kickoff;
    this.controlled = this.squads[0].find((p) => p.role === 'fwd');
  }

  beginPlay() {
    this.phase = 'play';
    const taker = this.squads[this.kickoffTeam].reduce((best, p) =>
      !p.isKeeper && distance(p.x, p.y, PITCH.cx, PITCH.cy) < distance(best.x, best.y, PITCH.cx, PITCH.cy) ? p : best,
    this.squads[this.kickoffTeam][1]);
    this.ball.owner = taker;
    this.ball.lastTouch = this.kickoffTeam;
    this.sound.whistle(1);
  }

  onStrike(player, kind) {
    this.ball.lastTouch = player.team;
    this.sound.kick(kind === 'shoot' ? 0.9 : 0.5);
  }

  onTackle(player) {
    this.sound.kick(0.4);
    void player;
  }

  onSave(keeper) {
    this.sound.kick(0.7);
    this.lastEvent = 'save';
    void keeper;
  }

  update(dt, input) {
    this.time += dt;
    if (this.excitement > 0) this.excitement = Math.max(0, this.excitement - dt * 0.25);
    for (const p of this.allPlayers) p.updateTimers(dt);

    if (this.phase === 'kickoff') {
      this.phaseTimer -= dt;
      if (this.phaseTimer <= 0) this.beginPlay();
      return;
    }
    if (this.phase === 'fulltime') {
      if (input.restartPressed) this.resetMatch();
      return;
    }
    if (this.phase === 'goal') {
      this.phaseTimer -= dt;
      this.ball.update(dt);
      if (this.phaseTimer <= 0) {
        if (this.clockMinutes >= MATCH_CLOCK_MINUTES) this.finishMatch();
        else this.startKickoff(1 - this.scoringTeam);
      }
      return;
    }
    if (this.phase === 'restart') {
      this.phaseTimer -= dt;
      this.updateRestart(dt);
      if (this.phaseTimer <= 0 && this.phase === 'restart') {
        this.phase = 'play';
        if (this.restart) {
          this.ball.owner = this.restart.taker;
          this.ball.lastTouch = this.restart.taker.team;
          if (this.restart.kind === 'goalkick') {
            const goal = goalMouthFor(this.restart.taker.team);
            this.ball.shootTowards(goal.x, goal.y + (Math.random() * 90 - 45), 0.62);
            this.ball.vz = 160;
          }
          this.restart = null;
        }
      }
      return;
    }

    // phase === 'play'
    this.elapsed += dt;
    if (this.clockMinutes >= MATCH_CLOCK_MINUTES) {
      this.finishMatch();
      return;
    }
    this.updateHuman(dt, input);
    updateAiPlayers(this, dt);
    updateKeepers(this, dt);
    this.ball.update(dt);
    this.tryPickup();
    separatePlayers(this.allPlayers);
    this.checkGoalOrOut();
  }

  updateRestart(dt) {
    // Everyone drifts back to shape while the taker walks to the ball.
    updateAiPlayers(this, dt);
    if (this.restart) {
      const taker = this.restart.taker;
      taker.moveTowards(this.ball.x, this.ball.y, dt, 0.9);
    }
    this.ball.update(dt);
  }

  updateHuman(dt, input) {
    // Auto-switch: control the Owl with the ball, else the Owl nearest it.
    this.switchTimer -= dt;
    if (this.ball.owner && this.ball.owner.team === 0) this.controlled = this.ball.owner;
    else if (this.switchTimer <= 0) {
      this.switchTimer = 0.18;
      let best = null;
      let bestDist = Infinity;
      for (const p of this.squads[0]) {
        if (p.isKeeper) continue;
        const d = distance(p.x, p.y, this.ball.x, this.ball.y);
        if (d < bestDist) {
          bestDist = d;
          best = p;
        }
      }
      if (best) this.controlled = best;
    }

    const me = this.controlled;
    if (!me) return;
    const move = input.moveVector();
    this.lastMoveY = move.y; // the shoot aim leans on the current vertical input
    const hasBall = this.ball.owner === me;
    if (move.x !== 0 || move.y !== 0) {
      const sprint = input.sprinting;
      const cap = me.speedCap(sprint);
      me.vx = move.x * cap * (hasBall ? 0.92 : 1);
      me.vy = move.y * cap * (hasBall ? 0.92 : 1);
      me.facing = Math.atan2(move.y, move.x);
      me.applyMove(dt, sprint);
    } else {
      me.vx = 0;
      me.vy = 0;
      me.applyMove(dt, false);
    }

    if (hasBall && input.passPressed) this.humanPass(me);
    else if (hasBall && input.shootPressed) this.humanShoot(me);
    else if (!hasBall && input.passPressed) this.humanTackle(me);
  }

  humanPass(me) {
    // Pick the team-mate best aligned with the carrier's facing.
    let target = null;
    let bestScore = -Infinity;
    for (const mate of this.squads[0]) {
      if (mate === me || mate.isKeeper) continue;
      const ang = angleTo(me.x, me.y, mate.x, mate.y);
      let diff = Math.abs(ang - me.facing);
      if (diff > Math.PI) diff = Math.PI * 2 - diff;
      const d = distance(me.x, me.y, mate.x, mate.y);
      const score = (1.6 - diff) * 100 - d * 0.25;
      if (score > bestScore) {
        bestScore = score;
        target = mate;
      }
    }
    if (target) {
      this.ball.passTowards(target.x + target.vx * 0.3, target.y + target.vy * 0.3);
      this.onStrike(me, 'pass');
    }
  }

  humanShoot(me) {
    const goal = goalMouthFor(0);
    const move = this.lastMoveY ?? 0;
    const aimY = goal.y + clamp(move * 90, -GOAL_WIDTH / 2 + 10, GOAL_WIDTH / 2 - 10) + (Math.random() * 16 - 8);
    this.ball.shootTowards(goal.x, aimY, 1);
    this.onStrike(me, 'shoot');
  }

  humanTackle(me) {
    const foe = this.ball.owner;
    if (!foe || foe.team === 0 || me.tackleCooldown > 0) return;
    const d = distance(me.x, me.y, foe.x, foe.y);
    me.tackleCooldown = 0.9;
    if (d < 36) {
      // Lunge in and poke the ball loose toward the Owl's facing.
      this.ball.owner = null;
      this.ball.strike(me.facing, 210);
      this.ball.lastTouch = 0;
      this.onTackle(me);
    }
  }

  tryPickup() {
    const ball = this.ball;
    if (!ball.loose || ball.freeTimer > 0 || ball.z > 26) return;
    let best = null;
    let bestDist = Infinity;
    for (const p of this.allPlayers) {
      const d = distance(p.x, p.y, ball.x, ball.y);
      const reach = p.radius + 10;
      if (d < reach && d < bestDist) {
        bestDist = d;
        best = p;
      }
    }
    if (best) {
      ball.owner = best;
      ball.lastTouch = best.team;
      if (best.team === 0) this.controlled = best.isKeeper ? this.controlled : best;
    }
  }

  checkGoalOrOut() {
    const ball = this.ball;
    const inMouth = Math.abs(ball.y - PITCH.cy) < GOAL_WIDTH / 2;
    if ((ball.x <= PITCH.left - 4 || ball.x >= PITCH.right + 4) && inMouth && ball.z < CROSSBAR_HEIGHT) {
      const scorer = ball.x > PITCH.cx ? 0 : 1; // right goal belongs to the Wolves' net
      this.registerGoal(scorer);
      return;
    }
    const out = ball.outOfBounds();
    if (!out) return;
    if (out === 'touchline') {
      const team = 1 - (ball.lastTouch ?? 0);
      const spotY = clamp(ball.y, PITCH.top + 4, PITCH.bottom - 4);
      const spotX = clamp(ball.x, PITCH.left + 8, PITCH.right - 8);
      ball.placeAt(spotX, spotY < PITCH.cy ? PITCH.top + 10 : PITCH.bottom - 10);
      this.beginRestart('throwin', team);
    } else {
      // Goal line but not a goal: corner if an attacker touched it last
      // toward that end, otherwise a goal kick for the defending keeper.
      const rightEnd = ball.x > PITCH.cx;
      const attackingTeam = rightEnd ? 0 : 1;
      const defendingTeam = 1 - attackingTeam;
      const goal = ownGoalFor(defendingTeam);
      if (ball.lastTouch === attackingTeam) {
        const cornerY = ball.y < PITCH.cy ? PITCH.top + 12 : PITCH.bottom - 12;
        ball.placeAt(goal.x + (rightEnd ? -14 : 14), cornerY);
        this.beginRestart('corner', attackingTeam);
      } else {
        ball.placeAt(goal.x + (rightEnd ? -34 : 34), goal.y + 30);
        this.beginRestart('goalkick', defendingTeam);
      }
    }
  }

  beginRestart(kind, team) {
    let taker = null;
    if (kind === 'goalkick') taker = this.squads[team][0];
    else {
      let bestDist = Infinity;
      for (const p of this.squads[team]) {
        if (p.isKeeper) continue;
        const d = distance(p.x, p.y, this.ball.x, this.ball.y);
        if (d < bestDist) {
          bestDist = d;
          taker = p;
        }
      }
    }
    this.restart = { kind, team, taker };
    this.phase = 'restart';
    this.phaseTimer = PHASE_TIME.restart + 0.5;
    this.lastEvent = kind;
  }

  registerGoal(scorer) {
    this.scores[scorer] += 1;
    this.scoringTeam = scorer;
    this.phase = 'goal';
    this.phaseTimer = PHASE_TIME.goal;
    this.excitement = 1;
    this.lastEvent = 'goal';
    const scorerPlayer = this.ball.lastTouch === scorer ? this.findLastTouchPlayer(scorer) : null;
    for (const p of this.squads[scorer]) p.celebrate = PHASE_TIME.goal;
    this.lastScorer = scorerPlayer;
    this.ball.owner = null;
    this.sound.goalJingle();
  }

  findLastTouchPlayer(team) {
    // The carrier who most recently had the ball is the likeliest scorer;
    // celebration is applied to the whole team anyway.
    let best = null;
    let bestDist = Infinity;
    for (const p of this.squads[team]) {
      const d = distance(p.x, p.y, this.ball.x, this.ball.y);
      if (d < bestDist) {
        bestDist = d;
        best = p;
      }
    }
    return best;
  }

  finishMatch() {
    this.phase = 'fulltime';
    this.sound.whistle(3);
    this.sound.cheer(2.4, 0.14);
  }

  winnerText() {
    if (this.scores[0] > this.scores[1]) return `${TEAMS[0].name} win the night!`;
    if (this.scores[1] > this.scores[0]) return `${TEAMS[1].name} take the trophy!`;
    return 'Honours shared — a draw under the lights.';
  }
}
