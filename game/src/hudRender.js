// hudRender.js — everything that is not the match itself: the scoreboard bar
// with the stadium clock, the controlled player's stamina gauge, phase
// banners (KICK OFF / GOAL! / restart calls) and the full-time panel.

import { TEAMS, VIEW_WIDTH } from './config.js';

const BAR_HEIGHT = 62;

export function drawScoreboard(ctx, match) {
  ctx.fillStyle = '#0b1220';
  ctx.fillRect(0, 0, VIEW_WIDTH, BAR_HEIGHT);
  ctx.fillStyle = '#ffd83d';
  ctx.fillRect(0, BAR_HEIGHT - 3, VIEW_WIDTH, 3);

  // Game title, left.
  ctx.textAlign = 'left';
  ctx.textBaseline = 'middle';
  ctx.fillStyle = '#f5f0e1';
  ctx.font = 'bold 21px system-ui, sans-serif';
  ctx.fillText('MOONLIT MATCHDAY', 18, 24);
  ctx.font = '12.5px system-ui, sans-serif';
  ctx.fillStyle = '#9fb4d8';
  ctx.fillText('Amber Owls v Frost Wolves — one night, one trophy', 18, 46);

  // Centre scoreboard.
  const cx = VIEW_WIDTH / 2;
  ctx.fillStyle = '#16233d';
  ctx.beginPath();
  ctx.roundRect(cx - 168, 8, 336, 46, 9);
  ctx.fill();
  ctx.strokeStyle = '#3d5a8a';
  ctx.lineWidth = 1.5;
  ctx.stroke();

  drawTeamChip(ctx, cx - 156, 31, TEAMS[0], true);
  drawTeamChip(ctx, cx + 156, 31, TEAMS[1], false);

  ctx.textAlign = 'center';
  ctx.fillStyle = '#ffffff';
  ctx.font = 'bold 30px system-ui, sans-serif';
  ctx.fillText(`${match.scores[0]} — ${match.scores[1]}`, cx, 32);

  // Clock, right of the scoreboard.
  ctx.fillStyle = '#16233d';
  ctx.beginPath();
  ctx.roundRect(cx + 182, 8, 104, 46, 9);
  ctx.fill();
  ctx.strokeStyle = '#3d5a8a';
  ctx.stroke();
  ctx.fillStyle = '#ffd83d';
  ctx.font = 'bold 24px "Courier New", monospace';
  ctx.fillText(match.clockText, cx + 234, 32);

  // Phase tag, far right.
  ctx.textAlign = 'right';
  ctx.font = 'bold 14px system-ui, sans-serif';
  ctx.fillStyle = '#9fb4d8';
  const tag = {
    kickoff: 'KICK OFF',
    play: match.clockMinutes >= 45 ? 'SECOND HALF' : 'FIRST HALF',
    goal: 'GOAL!',
    restart: 'RESTART',
    fulltime: 'FULL TIME',
  }[match.phase];
  ctx.fillText(tag, VIEW_WIDTH - 18, 24);
  ctx.font = '12px system-ui, sans-serif';
  ctx.fillText('150 seconds = 90 minutes', VIEW_WIDTH - 18, 44);
}

function drawTeamChip(ctx, x, y, team, alignLeft) {
  ctx.fillStyle = team.kit;
  ctx.beginPath();
  ctx.arc(x, y, 11, 0, Math.PI * 2);
  ctx.fill();
  ctx.strokeStyle = 'rgba(0,0,0,0.4)';
  ctx.lineWidth = 1.5;
  ctx.stroke();
  ctx.fillStyle = team.human ? '#40280a' : '#0d3742';
  ctx.font = 'bold 10px system-ui, sans-serif';
  ctx.textAlign = 'center';
  ctx.fillText(team.short[0], x, y + 0.5);
  ctx.fillStyle = '#f5f0e1';
  ctx.font = 'bold 17px system-ui, sans-serif';
  ctx.textAlign = alignLeft ? 'left' : 'right';
  ctx.fillText(team.short, x + (alignLeft ? 17 : -17), y);
}

export function drawStaminaAndHints(ctx, match) {
  const me = match.controlled;
  // Stamina gauge for the controlled Owl, bottom-left above the stand.
  const x = 16;
  const y = 640;
  ctx.fillStyle = 'rgba(8,14,26,0.78)';
  ctx.beginPath();
  ctx.roundRect(x - 6, y - 16, 216, 46, 8);
  ctx.fill();
  ctx.textAlign = 'left';
  ctx.textBaseline = 'middle';
  ctx.fillStyle = '#f5f0e1';
  ctx.font = 'bold 11.5px system-ui, sans-serif';
  ctx.fillText(me ? `YOU · No.${me.number} ${me.role.toUpperCase()}` : 'YOU', x, y - 5);
  ctx.fillStyle = '#31435f';
  ctx.fillRect(x, y + 6, 196, 9);
  if (me) {
    const s = me.stamina;
    ctx.fillStyle = s > 0.45 ? '#7be382' : s > 0.22 ? '#ffd83d' : '#e86a5e';
    ctx.fillRect(x, y + 6, 196 * s, 9);
  }
  ctx.fillStyle = '#9fb4d8';
  ctx.font = '10.5px system-ui, sans-serif';
  ctx.fillText('STAMINA — hold SHIFT to sprint', x + 104, y - 5);

  // Controls, bottom-right.
  ctx.textAlign = 'right';
  ctx.fillStyle = 'rgba(8,14,26,0.78)';
  const hint = 'Move WASD / Arrows · Pass J · Shoot K / Space · Tackle J (no ball)';
  ctx.font = '12px system-ui, sans-serif';
  const w = ctx.measureText(hint).width + 18;
  ctx.beginPath();
  ctx.roundRect(VIEW_WIDTH - w - 10, y - 16, w, 30, 8);
  ctx.fill();
  ctx.fillStyle = '#dbe6f7';
  ctx.fillText(hint, VIEW_WIDTH - 19, y);
}

function banner(ctx, title, subtitle, colour) {
  const cx = VIEW_WIDTH / 2;
  const cy = 330;
  ctx.fillStyle = 'rgba(6,10,20,0.66)';
  ctx.beginPath();
  ctx.roundRect(cx - 250, cy - 56, 500, 112, 16);
  ctx.fill();
  ctx.strokeStyle = colour;
  ctx.lineWidth = 2.5;
  ctx.stroke();
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.fillStyle = colour;
  ctx.font = 'bold 52px system-ui, sans-serif';
  ctx.fillText(title, cx, cy - 14);
  ctx.fillStyle = '#f5f0e1';
  ctx.font = '17px system-ui, sans-serif';
  ctx.fillText(subtitle, cx, cy + 32);
}

export function drawPhaseOverlay(ctx, match) {
  if (match.phase === 'kickoff') {
    banner(ctx, 'KICK OFF', `${TEAMS[match.kickoffTeam].name} get the night started`, '#ffd83d');
  } else if (match.phase === 'goal') {
    const scorer = match.scoringTeam;
    const who = match.lastScorer ? `No.${match.lastScorer.number} for the ` : '';
    banner(ctx, 'GOAL!', `${who}${TEAMS[scorer].name} score — ${match.scores[0]}–${match.scores[1]} under the lights`, TEAMS[scorer].kit);
  } else if (match.phase === 'restart') {
    const labels = { throwin: 'THROW-IN', corner: 'CORNER KICK', goalkick: 'GOAL KICK' };
    const label = labels[match.lastEvent] || 'RESTART';
    ctx.textAlign = 'center';
    ctx.fillStyle = 'rgba(6,10,20,0.6)';
    ctx.beginPath();
    ctx.roundRect(VIEW_WIDTH / 2 - 110, 128, 220, 38, 9);
    ctx.fill();
    ctx.fillStyle = '#ffd83d';
    ctx.font = 'bold 19px system-ui, sans-serif';
    ctx.textBaseline = 'middle';
    ctx.fillText(label, VIEW_WIDTH / 2, 148);
  } else if (match.phase === 'fulltime') {
    drawFulltimePanel(ctx, match);
  }
}

function drawFulltimePanel(ctx, match) {
  ctx.fillStyle = 'rgba(4,8,16,0.55)';
  ctx.fillRect(0, 62, VIEW_WIDTH, 658);
  const cx = VIEW_WIDTH / 2;
  const cy = 360;
  ctx.fillStyle = '#0e1830';
  ctx.beginPath();
  ctx.roundRect(cx - 300, cy - 140, 600, 280, 20);
  ctx.fill();
  ctx.strokeStyle = '#ffd83d';
  ctx.lineWidth = 3;
  ctx.stroke();

  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.fillStyle = '#ffd83d';
  ctx.font = 'bold 44px system-ui, sans-serif';
  ctx.fillText('FULL TIME', cx, cy - 96);

  ctx.fillStyle = '#ffffff';
  ctx.font = 'bold 64px system-ui, sans-serif';
  ctx.fillText(`${match.scores[0]} — ${match.scores[1]}`, cx, cy - 22);

  ctx.font = 'bold 19px system-ui, sans-serif';
  ctx.fillStyle = TEAMS[0].kit;
  ctx.textAlign = 'right';
  ctx.fillText(TEAMS[0].name.toUpperCase(), cx - 92, cy - 22);
  ctx.fillStyle = TEAMS[1].kit;
  ctx.textAlign = 'left';
  ctx.fillText(TEAMS[1].name.toUpperCase(), cx + 92, cy - 22);

  ctx.textAlign = 'center';
  ctx.fillStyle = '#f5f0e1';
  ctx.font = '20px system-ui, sans-serif';
  ctx.fillText(match.winnerText(), cx, cy + 44);
  ctx.fillStyle = '#9fb4d8';
  ctx.font = '15px system-ui, sans-serif';
  ctx.fillText('Press ENTER or click the pitch to play again', cx, cy + 84);
}
