// pitchRender.js — the stadium itself: floodlit stands with a living crowd,
// the striped pitch with every marking, and both netted goals.

import { GOAL_DEPTH, GOAL_WIDTH, PITCH, VIEW_HEIGHT, VIEW_WIDTH } from './config.js';
import { mulberry32 } from './rng.js';

const CROWD_COLOURS = ['#e8b04b', '#7fd4e8', '#e86a5e', '#f2ead8', '#5e8ae8', '#9be15d', '#d98ae8'];

export class Stadium {
  constructor() {
    this.crowd = [];
    const rng = mulberry32(20261207);
    const addBand = (x0, y0, x1, y1, step) => {
      for (let y = y0; y <= y1; y += step) {
        for (let x = x0; x <= x1; x += step) {
          this.crowd.push({
            x: x + rng() * 4,
            y: y + rng() * 3,
            colour: CROWD_COLOURS[Math.floor(rng() * CROWD_COLOURS.length)],
            phase: rng() * Math.PI * 2,
            size: 2.4 + rng() * 1.6,
          });
        }
      }
    };
    addBand(26, 76, VIEW_WIDTH - 26, 104, 11); // north stand
    addBand(26, 682, VIEW_WIDTH - 26, 710, 11); // south stand
    addBand(14, 130, 66, 656, 11); // west end
    addBand(1214, 130, 1266, 656, 11); // east end
  }

  draw(ctx, time, excitement) {
    // Night sky apron around the bowl.
    ctx.fillStyle = '#10182b';
    ctx.fillRect(0, 0, VIEW_WIDTH, VIEW_HEIGHT);

    // Stands.
    ctx.fillStyle = '#1d2a47';
    ctx.fillRect(8, 68, VIEW_WIDTH - 16, 44);
    ctx.fillRect(8, 676, VIEW_WIDTH - 16, 40);
    ctx.fillRect(8, 112, 66, 564);
    ctx.fillRect(1206, 112, 66, 564);
    ctx.fillStyle = '#26355a';
    ctx.fillRect(8, 68, VIEW_WIDTH - 16, 6);
    ctx.fillRect(8, 676, VIEW_WIDTH - 16, 6);

    // Stadium name board along the north stand.
    ctx.fillStyle = 'rgba(245,240,225,0.85)';
    ctx.font = 'bold 13px system-ui, sans-serif';
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillText('★  M O O N L I T   M A T C H D A Y  ★', VIEW_WIDTH / 2, 76);

    // Crowd: dots that bob gently, and leap when excitement runs high.
    const bounce = 1 + excitement * 5;
    const speed = 2.2 + excitement * 7;
    for (const fan of this.crowd) {
      const lift = Math.abs(Math.sin(time * speed + fan.phase)) * bounce;
      ctx.fillStyle = fan.colour;
      ctx.fillRect(fan.x, fan.y - lift, fan.size, fan.size + 1.5);
    }

    this.drawPitch(ctx);
    this.drawGoal(ctx, PITCH.left, -1);
    this.drawGoal(ctx, PITCH.right, 1);
  }

  drawPitch(ctx) {
    const { left, top, right, bottom, width, height } = PITCH;
    // Mowing stripes along the length of the pitch.
    const stripes = 12;
    for (let i = 0; i < stripes; i++) {
      ctx.fillStyle = i % 2 === 0 ? '#3f9e4d' : '#359544';
      ctx.fillRect(left + (width / stripes) * i, top, width / stripes + 1, height);
    }
    // Floodlight sheen.
    const glow = ctx.createRadialGradient(PITCH.cx, PITCH.cy, 120, PITCH.cx, PITCH.cy, 720);
    glow.addColorStop(0, 'rgba(255,255,220,0.10)');
    glow.addColorStop(1, 'rgba(0,0,40,0.16)');
    ctx.fillStyle = glow;
    ctx.fillRect(left, top, width, height);

    ctx.strokeStyle = 'rgba(255,255,255,0.92)';
    ctx.lineWidth = 3;
    ctx.strokeRect(left, top, width, height);

    // Halfway line and centre circle.
    ctx.beginPath();
    ctx.moveTo(PITCH.cx, top);
    ctx.lineTo(PITCH.cx, bottom);
    ctx.stroke();
    ctx.beginPath();
    ctx.arc(PITCH.cx, PITCH.cy, 62, 0, Math.PI * 2);
    ctx.stroke();
    ctx.fillStyle = '#ffffff';
    ctx.beginPath();
    ctx.arc(PITCH.cx, PITCH.cy, 4, 0, Math.PI * 2);
    ctx.fill();

    this.drawBox(ctx, left, 1);
    this.drawBox(ctx, right, -1);

    // Corner arcs.
    ctx.lineWidth = 2.5;
    const corners = [
      [left, top, 0],
      [right, top, Math.PI / 2],
      [right, bottom, Math.PI],
      [left, bottom, -Math.PI / 2],
    ];
    for (const [x, y, start] of corners) {
      ctx.beginPath();
      ctx.arc(x, y, 12, start, start + Math.PI / 2);
      ctx.stroke();
    }
  }

  drawBox(ctx, edgeX, dir) {
    // Penalty box, six-yard box and penalty spot for one end. dir=+1 means
    // the box grows rightward from a left-hand goal line.
    const top = PITCH.cy - 138;
    const height = 276;
    ctx.strokeStyle = 'rgba(255,255,255,0.92)';
    ctx.lineWidth = 3;
    ctx.strokeRect(dir === 1 ? edgeX : edgeX - 128, top, 128, height);
    ctx.strokeRect(dir === 1 ? edgeX : edgeX - 52, PITCH.cy - 62, 52, 124);
    ctx.fillStyle = '#ffffff';
    ctx.beginPath();
    ctx.arc(edgeX + dir * 88, PITCH.cy, 4, 0, Math.PI * 2);
    ctx.fill();
    // Penalty arc.
    ctx.beginPath();
    ctx.arc(edgeX + dir * 88, PITCH.cy, 46, dir === 1 ? -0.96 : Math.PI - 0.96, dir === 1 ? 0.96 : Math.PI + 0.96);
    ctx.stroke();
  }

  drawGoal(ctx, edgeX, outward) {
    // outward=-1 for the left goal (net extends left), +1 for the right.
    const y0 = PITCH.cy - GOAL_WIDTH / 2;
    const x0 = outward < 0 ? edgeX - GOAL_DEPTH : edgeX;
    ctx.fillStyle = 'rgba(240,248,255,0.30)';
    ctx.fillRect(x0, y0, GOAL_DEPTH, GOAL_WIDTH);
    ctx.strokeStyle = 'rgba(255,255,255,0.55)';
    ctx.lineWidth = 1;
    for (let i = 1; i < 5; i++) {
      ctx.beginPath();
      ctx.moveTo(x0, y0 + (GOAL_WIDTH / 5) * i);
      ctx.lineTo(x0 + GOAL_DEPTH, y0 + (GOAL_WIDTH / 5) * i);
      ctx.stroke();
    }
    for (let i = 1; i < 3; i++) {
      ctx.beginPath();
      ctx.moveTo(x0 + (GOAL_DEPTH / 3) * i, y0);
      ctx.lineTo(x0 + (GOAL_DEPTH / 3) * i, y0 + GOAL_WIDTH);
      ctx.stroke();
    }
    ctx.strokeStyle = '#ffffff';
    ctx.lineWidth = 4;
    ctx.strokeRect(x0, y0, GOAL_DEPTH, GOAL_WIDTH);
  }
}
