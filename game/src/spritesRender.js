// spritesRender.js — drawing the actors: numbered players in two readable
// kits with running legs and celebrations, plus the ball with shadow, height
// and a speed trail so a struck ball reads clearly at a glance.

import { BALL_RADIUS, TEAMS } from './config.js';

function drawShadow(ctx, x, y, r) {
  ctx.fillStyle = 'rgba(10,40,16,0.35)';
  ctx.beginPath();
  ctx.ellipse(x, y + r * 0.85, r * 0.95, r * 0.38, 0, 0, Math.PI * 2);
  ctx.fill();
}

export function drawBall(ctx, ball) {
  // Trail first, oldest ghosts faintest.
  ball.trail.forEach((t, i) => {
    const a = (i + 1) / ball.trail.length;
    ctx.fillStyle = `rgba(255,255,255,${0.10 * a})`;
    ctx.beginPath();
    ctx.arc(t.x, t.y - t.z, BALL_RADIUS * (0.5 + 0.4 * a), 0, Math.PI * 2);
    ctx.fill();
  });

  drawShadow(ctx, ball.x, ball.y + 4, BALL_RADIUS + ball.z * 0.04);
  const y = ball.y - ball.z;
  ctx.fillStyle = '#fdfdf8';
  ctx.beginPath();
  ctx.arc(ball.x, y, BALL_RADIUS, 0, Math.PI * 2);
  ctx.fill();
  ctx.strokeStyle = '#20242c';
  ctx.lineWidth = 1.4;
  ctx.stroke();
  // Pentagon patches.
  ctx.fillStyle = '#20242c';
  const patches = [
    [0, 0],
    [-4.6, -3.4],
    [4.6, -3.4],
    [-2.8, 4.4],
    [2.8, 4.4],
  ];
  for (const [dx, dy] of patches) {
    ctx.beginPath();
    ctx.arc(ball.x + dx, y + dy, 1.9, 0, Math.PI * 2);
    ctx.fill();
  }
  if (ball.z > 6) {
    ctx.strokeStyle = 'rgba(255,255,255,0.5)';
    ctx.beginPath();
    ctx.arc(ball.x, y, BALL_RADIUS + 2.5, 0, Math.PI * 2);
    ctx.stroke();
  }
}

export function drawPlayer(ctx, player, isControlled, time) {
  const team = TEAMS[player.team];
  const { x, y } = player;
  drawShadow(ctx, x, y, player.radius);

  const speed = Math.sqrt(player.vx * player.vx + player.vy * player.vy);
  const running = speed > 24;
  const legSwing = running ? Math.sin(player.runPhase) * 6 : 0;
  const fx = Math.cos(player.facing);
  const fy = Math.sin(player.facing);
  const px = -fy; // perpendicular unit vector
  const py = fx;

  ctx.strokeStyle = team.shorts;
  ctx.lineWidth = 4.5;
  ctx.lineCap = 'round';
  // Legs behind the body.
  for (const side of [-1, 1]) {
    const hipX = x + px * side * 5 - fx * 2;
    const hipY = y + py * side * 5 - fy * 2;
    const footX = hipX + fx * legSwing * side + px * side * 3;
    const footY = hipY + fy * legSwing * side + py * side * 3 + 6;
    ctx.beginPath();
    ctx.moveTo(hipX, hipY);
    ctx.lineTo(footX, footY);
    ctx.stroke();
  }

  // Arms: raised in celebration, out wide for a diving keeper, else low.
  ctx.strokeStyle = team.kitDark;
  ctx.lineWidth = 4;
  if (player.celebrate > 0) {
    // Both arms punched skyward, whichever way the scorer is facing.
    for (const side of [-1, 1]) {
      ctx.beginPath();
      ctx.moveTo(x + side * 8, y - 2);
      ctx.lineTo(x + side * 15, y - 16);
      ctx.stroke();
    }
  } else if (player.dive > 0) {
    for (const side of [-1, 1]) {
      ctx.beginPath();
      ctx.moveTo(x + px * side * 9, y + py * side * 9);
      ctx.lineTo(x + px * side * 19, y + py * side * 19);
      ctx.stroke();
    }
  }

  // Body: keeper kits stand apart — bright green for Owls, magenta for Wolves.
  const bodyColour = player.isKeeper ? (player.team === 0 ? '#37d67a' : '#e85ec9') : team.kit;
  ctx.fillStyle = bodyColour;
  ctx.beginPath();
  ctx.arc(x, y, player.radius, 0, Math.PI * 2);
  ctx.fill();
  ctx.strokeStyle = 'rgba(0,0,0,0.35)';
  ctx.lineWidth = 1.6;
  ctx.stroke();
  // Chest stripe in the darker shade.
  ctx.strokeStyle = team.kitDark;
  ctx.lineWidth = 3;
  ctx.beginPath();
  ctx.arc(x, y, player.radius - 3.5, Math.PI * 0.15, Math.PI * 0.85);
  ctx.stroke();

  // Head.
  ctx.fillStyle = team.skin[player.indexInTeam % team.skin.length];
  ctx.beginPath();
  ctx.arc(x + fx * 3, y + fy * 3, 5.6, 0, Math.PI * 2);
  ctx.fill();
  ctx.strokeStyle = 'rgba(0,0,0,0.3)';
  ctx.lineWidth = 1;
  ctx.stroke();

  // Shirt number, worn low on the back so the head never covers it.
  ctx.fillStyle = player.team === 0 ? '#40280a' : '#0d3742';
  ctx.font = `bold ${player.number >= 10 ? 8.5 : 10}px system-ui, sans-serif`;
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.fillText(String(player.number), x - fx * 6, y - fy * 6 + 2);

  if (isControlled) drawControlMarker(ctx, x, y, player.radius, time);
}

function drawControlMarker(ctx, x, y, r, time) {
  const bob = Math.sin(time * 6) * 3;
  ctx.strokeStyle = '#ffd83d';
  ctx.lineWidth = 3;
  ctx.beginPath();
  ctx.arc(x, y, r + 5, 0, Math.PI * 2);
  ctx.stroke();
  ctx.fillStyle = '#ffd83d';
  ctx.beginPath();
  ctx.moveTo(x - 7, y - r - 18 + bob);
  ctx.lineTo(x + 7, y - r - 18 + bob);
  ctx.lineTo(x, y - r - 9 + bob);
  ctx.closePath();
  ctx.fill();
}

export function drawActors(ctx, match) {
  const sorted = [...match.allPlayers].sort((a, b) => a.y - b.y);
  const ballDrawn = { done: false };
  for (const p of sorted) {
    if (!ballDrawn.done && match.ball.y < p.y && !match.ball.owner) {
      drawBall(ctx, match.ball);
      ballDrawn.done = true;
    }
    drawPlayer(ctx, p, p === match.controlled && match.phase === 'play', match.time);
  }
  if (!ballDrawn.done) drawBall(ctx, match.ball);
}
