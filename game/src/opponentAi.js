// opponentAi.js — brains for everyone the human is not steering: the Frost
// Wolves' paired pressing and dribbling, Amber Owls support runs, and both
// goalkeepers' positioning and diving.

import { GOAL_WIDTH, PITCH, TEAMS } from './config.js';
import { angleTo, clamp, distance } from './rng.js';

export function goalMouthFor(teamIndex) {
  // The goal this team attacks.
  const attacksRight = TEAMS[teamIndex].attacksRight;
  return { x: attacksRight ? PITCH.right : PITCH.left, y: PITCH.cy };
}

export function ownGoalFor(teamIndex) {
  const attacksRight = TEAMS[teamIndex].attacksRight;
  return { x: attacksRight ? PITCH.left : PITCH.right, y: PITCH.cy };
}

function nearestOf(squad, x, y, skipKeepers = true) {
  let best = null;
  let bestDist = Infinity;
  for (const p of squad) {
    if (skipKeepers && p.isKeeper) continue;
    const d = distance(p.x, p.y, x, y);
    if (d < bestDist) {
      bestDist = d;
      best = p;
    }
  }
  return best;
}

function secondNearestOf(squad, x, y, first) {
  let best = null;
  let bestDist = Infinity;
  for (const p of squad) {
    if (p.isKeeper || p === first) continue;
    const d = distance(p.x, p.y, x, y);
    if (d < bestDist) {
      bestDist = d;
      best = p;
    }
  }
  return best;
}

// One AI outfield player with the ball: carry it at the goal, swerve away
// from the closest challenger, and choose between shooting and passing.
function runCarrier(match, player, dt) {
  const ball = match.ball;
  const goal = goalMouthFor(player.team);
  const distGoal = distance(player.x, player.y, goal.x, goal.y);
  const foe = nearestOf(match.squads[1 - player.team], player.x, player.y);
  const foeDist = foe ? distance(foe.x, foe.y, player.x, player.y) : Infinity;

  player.think = (player.think ?? 0) - dt;
  if (player.think <= 0) {
    player.think = 0.28 + Math.random() * 0.3;
    if (distGoal < 250 && ball.z === 0) {
      const aimY = goal.y + (Math.random() * 0.7 - 0.35) * GOAL_WIDTH;
      ball.shootTowards(goal.x, aimY, 0.92 + Math.random() * 0.15);
      match.onStrike(player, 'shoot');
      return;
    }
    if (foeDist < 64 || Math.random() < 0.3) {
      // Find the team-mate most open, furthest up the pitch.
      const mates = match.squads[player.team].filter((m) => m !== player && !m.isKeeper);
      let target = null;
      let bestScore = -Infinity;
      for (const m of mates) {
        const progress = TEAMS[player.team].attacksRight ? m.x : -m.x;
        const marked = nearestOf(match.squads[1 - player.team], m.x, m.y);
        const space = marked ? distance(marked.x, marked.y, m.x, m.y) : 120;
        const score = progress * 0.4 + space - distance(m.x, m.y, player.x, player.y) * 0.35;
        if (score > bestScore) {
          bestScore = score;
          target = m;
        }
      }
      if (target && distance(target.x, target.y, player.x, player.y) > 46) {
        ball.passTowards(target.x + target.vx * 0.25, target.y + target.vy * 0.25);
        match.onStrike(player, 'pass');
        return;
      }
    }
  }

  let tx = goal.x;
  let ty = goal.y + Math.sin(match.time * 0.7 + player.number) * 26;
  if (foe && foeDist < 78) {
    // Swerve perpendicular to the challenger to keep the ball.
    const away = angleTo(foe.x, foe.y, player.x, player.y);
    tx = player.x + Math.cos(away) * 60 + (goal.x - player.x) * 0.4;
    ty = player.y + Math.sin(away) * 60 + (goal.y - player.y) * 0.4;
  }
  player.moveTowards(tx, ty, dt, distGoal > 320 ? 1 : 0.8);
}

// Pressing without the ball: the closest Wolf leads, the second cuts off the
// passing lane, and a lead presser may lunge in for a tackle.
function runPresser(match, player, dt, isLead, isSecond) {
  const ball = match.ball;
  const carrier = ball.owner;
  if (isLead) {
    const tx = carrier ? carrier.x : ball.x;
    const ty = carrier ? carrier.y : ball.y;
    player.moveTowards(tx, ty, dt, 0.95);
    if (carrier && carrier.team !== player.team && player.tackleCooldown <= 0) {
      const d = distance(player.x, player.y, carrier.x, carrier.y);
      if (d < 30) {
        player.tackleCooldown = 1.1;
        if (Math.random() < 0.55) {
          ball.owner = null;
          ball.strike(angleTo(carrier.x, carrier.y, player.x, player.y), 190);
          ball.lastTouch = player.team;
          match.onTackle(player);
        }
      }
    }
  } else if (isSecond && carrier) {
    // Stand between the carrier and its most dangerous team-mate.
    const tx = (carrier.x + ball.x) / 2 + (PITCH.cx - carrier.x) * 0.12;
    const ty = (carrier.y + ball.y) / 2;
    player.moveTowards(tx, ty, dt, 0.7);
  } else {
    holdShape(match, player, dt, 0.55);
  }
}

function holdShape(match, player, dt, effort) {
  const ball = match.ball;
  const shiftY = (ball.y - PITCH.cy) * 0.22;
  const shiftX = (ball.x - PITCH.cx) * 0.14 * (TEAMS[player.team].attacksRight ? 1 : 1);
  player.moveTowards(player.home.x + shiftX, player.home.y + shiftY, dt, effort);
}

function runSupport(match, player, dt) {
  // Owls team-mates of the carrier: one makes a forward run, others hold a
  // passing triangle a little behind the ball.
  const ball = match.ball;
  const dir = TEAMS[player.team].attacksRight ? 1 : -1;
  const ahead = player.role === 'fwd' ? 120 : 56;
  const tx = clamp(ball.x + dir * ahead - (player.role === 'def' ? dir * 160 : 0), PITCH.left + 20, PITCH.right - 20);
  const ty = clamp(player.home.y + (ball.y - PITCH.cy) * 0.3, PITCH.top + 24, PITCH.bottom - 24);
  player.moveTowards(tx, ty, dt, 0.62);
}

export function updateAiPlayers(match, dt) {
  const ball = match.ball;
  for (let team = 0; team < 2; team++) {
    const squad = match.squads[team];
    const isHumanTeam = TEAMS[team].human;
    const lead = nearestOf(squad, ball.x, ball.y);
    const second = secondNearestOf(squad, ball.x, ball.y, lead);
    for (const player of squad) {
      if (player.isKeeper) continue;
      if (isHumanTeam && player === match.controlled) continue;
      if (ball.owner === player) runCarrier(match, player, dt);
      else if (ball.owner && ball.owner.team === team) {
        if (isHumanTeam) runSupport(match, player, dt);
        else holdShape(match, player, dt, 0.5);
      } else if (!isHumanTeam || !ball.owner || ball.owner.team !== team) {
        if (isHumanTeam) {
          // Owls without the ball fall back into shape; the nearest helps press gently.
          if (player === lead && (!ball.owner || ball.owner.team !== team)) runPresser(match, player, dt, true, false);
          else holdShape(match, player, dt, 0.6);
        } else {
          runPresser(match, player, dt, player === lead, player === second);
        }
      }
    }
  }
}

export function updateKeepers(match, dt) {
  const ball = match.ball;
  for (let team = 0; team < 2; team++) {
    const keeper = match.squads[team][0];
    const goal = ownGoalFor(team);
    // Stand a step in front of the defended line: right of a left-hand goal,
    // left of a right-hand goal.
    const standX = goal.x + (goal.x === PITCH.left ? 16 : -16);
    const ballComing = (goal.x === PITCH.left && ball.vx < -160) || (goal.x === PITCH.right && ball.vx > 160);
    const distBall = distance(keeper.x, keeper.y, ball.x, ball.y);

    if (ballComing && distBall < 210 && ball.z < 60) {
      // Dive: throw the keeper sideways toward the ball's line.
      keeper.dive = 0.45;
      keeper.moveTowards(keeper.x, clamp(ball.y, goal.y - GOAL_WIDTH / 2, goal.y + GOAL_WIDTH / 2), dt, 1.6);
      if (distBall < 30) {
        const away = angleTo(goal.x, goal.y, ball.x + 40 * (goal.x === PITCH.left ? 1 : -1), ball.y);
        ball.strike(away, 330);
        ball.lastTouch = team;
        match.onSave(keeper);
      }
    } else {
      const targetY = clamp(ball.y, goal.y - GOAL_WIDTH / 2 + 8, goal.y + GOAL_WIDTH / 2 - 8);
      keeper.moveTowards(standX, targetY, dt, 0.8);
    }
  }
}
