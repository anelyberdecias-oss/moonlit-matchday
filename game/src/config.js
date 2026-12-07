// config.js — every shared tuning number and team identity for Moonlit Matchday.
// Nothing in here draws or updates; it is the single place to balance the game.

export const VIEW_WIDTH = 1280;
export const VIEW_HEIGHT = 720;

// The pitch rectangle inside the stadium bowl. Goals sit on its left/right edges.
export const PITCH = {
  left: 92,
  top: 118,
  right: 1188,
  bottom: 668,
};
PITCH.width = PITCH.right - PITCH.left;
PITCH.height = PITCH.bottom - PITCH.top;
PITCH.cx = (PITCH.left + PITCH.right) / 2;
PITCH.cy = (PITCH.top + PITCH.bottom) / 2;

export const GOAL_WIDTH = 118; // mouth opening along the goal line
export const GOAL_DEPTH = 26; // how far the net box sticks out of the pitch

// A match lasts 150 real seconds and the stadium clock maps that onto 90:00.
export const MATCH_REAL_SECONDS = 150;
export const MATCH_CLOCK_MINUTES = 90;

export const PLAYER_RADIUS = 13;
export const BALL_RADIUS = 8;
export const CROSSBAR_HEIGHT = 52; // ball must be under this height to count as a goal

export const SPEED = {
  jog: 148,
  sprint: 232,
  aiJog: 138,
  aiSprint: 205,
  gk: 205,
  ballFriction: 0.42, // fraction of velocity kept per second is exp-based in ball.js
  pass: 430,
  shoot: 660,
};

export const STAMINA = {
  drainPerSecond: 0.34,
  regenPerSecond: 0.16,
  tiredBelow: 0.25, // sprint stops helping under this
};

export const TEAMS = [
  {
    id: 'owls',
    name: 'Amber Owls',
    short: 'OWL',
    kit: '#f5a623',
    kitDark: '#c47b12',
    shorts: '#3a2a18',
    socks: '#f5a623',
    skin: ['#f2c79b', '#c68850', '#8a5a2b', '#f2c79b', '#6e4520', '#c68850', '#f2c79b'],
    attacksRight: true,
    human: true,
  },
  {
    id: 'wolves',
    name: 'Frost Wolves',
    short: 'WOL',
    kit: '#7fd4e8',
    kitDark: '#3f96ad',
    shorts: '#eef7fa',
    socks: '#7fd4e8',
    skin: ['#c68850', '#f2c79b', '#6e4520', '#f2c79b', '#8a5a2b', '#f2c79b', '#c68850'],
    attacksRight: false,
    human: false,
  },
];

// Formation spots as fractions of pitch width/height, listed for a team that
// attacks to the right; players.js mirrors them for the other side.
// Order: GK, two defenders, two midfielders, two forwards.
export const FORMATION = [
  { x: 0.045, y: 0.50, role: 'gk', number: 1 },
  { x: 0.22, y: 0.28, role: 'def', number: 4 },
  { x: 0.22, y: 0.72, role: 'def', number: 5 },
  { x: 0.44, y: 0.36, role: 'mid', number: 8 },
  { x: 0.44, y: 0.64, role: 'mid', number: 10 },
  { x: 0.66, y: 0.30, role: 'fwd', number: 9 },
  { x: 0.66, y: 0.70, role: 'fwd', number: 7 },
];

export const PHASE_TIME = {
  kickoff: 1.4,
  goal: 2.8,
  restart: 0.9,
};
