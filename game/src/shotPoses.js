// shotPoses.js — deterministic frozen scenes for the maker's screenshots.
// Each pose arranges a real match (same squads, ball and renderer as live
// play) at one story beat: kickoff, a mid-match attack, a goal celebration
// and the full-time panel. Nothing here is drawn — it only sets state.

import { PITCH } from './config.js';
import { resetToFormation } from './players.js';

function place(match, team, number, x, y, facing) {
  const p = match.squads[team].find((pl) => pl.number === number);
  if (!p) return null;
  p.x = x;
  p.y = y;
  p.vx = 0;
  p.vy = 0;
  if (facing !== undefined) p.facing = facing;
  return p;
}

function setClock(match, minutes) {
  match.elapsed = (minutes / 90) * 150;
}

const POSES = {
  kickoff(match) {
    match.scores = [0, 0];
    setClock(match, 0);
    match.startKickoff(0);
    match.phaseTimer = 99;
  },

  attack(match) {
    match.scores = [1, 0];
    setClock(match, 41.5);
    match.phase = 'play';
    resetToFormation(match.squads, 0);
    const nine = place(match, 0, 9, 872, PITCH.cy - 66, 0.15);
    place(match, 0, 7, 986, PITCH.cy + 88, 0.5);
    place(match, 0, 10, 742, PITCH.cy + 30, 0.1);
    place(match, 0, 8, 668, PITCH.cy - 130, 0);
    place(match, 0, 4, 420, PITCH.cy - 120, 0);
    place(match, 0, 5, 430, PITCH.cy + 130, 0);
    place(match, 1, 4, 952, PITCH.cy - 118, Math.PI);
    place(match, 1, 5, 990, PITCH.cy + 6, Math.PI);
    place(match, 1, 8, 812, PITCH.cy - 30, Math.PI);
    place(match, 1, 10, 720, PITCH.cy + 120, Math.PI);
    place(match, 1, 9, 640, PITCH.cy - 60, Math.PI);
    place(match, 1, 7, 560, PITCH.cy + 60, Math.PI);
    const gk = place(match, 1, 1, PITCH.right - 26, PITCH.cy - 26, Math.PI);
    if (gk) gk.dive = 0.4;
    match.ball.owner = nine;
    match.ball.lastTouch = 0;
    if (nine) {
      // Frozen scenes never run ball physics, so park the ball at his boots.
      match.ball.x = nine.x + 19;
      match.ball.y = nine.y + 5;
    }
    match.controlled = nine;
  },

  goal(match) {
    match.scores = [2, 1];
    setClock(match, 67.75);
    match.phase = 'goal';
    match.phaseTimer = 99;
    match.scoringTeam = 0;
    match.excitement = 1;
    resetToFormation(match.squads, 1);
    const nine = place(match, 0, 9, 1006, PITCH.cy - 30, 0);
    place(match, 0, 7, 934, PITCH.cy + 62, -0.5);
    place(match, 0, 10, 856, PITCH.cy - 96, 0.2);
    place(match, 0, 8, 790, PITCH.cy + 110, 0);
    place(match, 1, 5, 1042, PITCH.cy + 92, Math.PI);
    place(match, 1, 4, 980, PITCH.cy - 138, Math.PI);
    const gk = place(match, 1, 1, PITCH.right - 18, PITCH.cy + 38, Math.PI);
    if (gk) gk.dive = 0.5;
    for (const p of match.squads[0]) p.celebrate = 99;
    if (nine) nine.celebrate = 99;
    match.ball.placeAt(PITCH.right + 13, PITCH.cy - 16);
    match.ball.owner = null;
  },

  fulltime(match) {
    match.scores = [2, 1];
    setClock(match, 90);
    match.phase = 'fulltime';
    match.excitement = 0.55;
    resetToFormation(match.squads, 0);
    // Keep the story beats below the panel so the ball and players still show.
    place(match, 0, 9, PITCH.cx - 120, PITCH.cy + 168, 0);
    place(match, 0, 7, PITCH.cx - 30, PITCH.cy + 205, 0.4);
    place(match, 1, 9, PITCH.cx + 130, PITCH.cy + 172, Math.PI);
    place(match, 1, 7, PITCH.cx + 210, PITCH.cy + 120, Math.PI);
    for (const p of match.squads[0]) p.celebrate = 99;
    match.ball.placeAt(PITCH.cx + 62, PITCH.cy + 198);
  },
};

export function applyShotPose(match, name) {
  const pose = POSES[name];
  if (!pose) return false;
  pose(match);
  return true;
}

export const SHOT_NAMES = Object.keys(POSES);
