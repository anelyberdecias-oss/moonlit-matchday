// input.js — keyboard state for the human player: held keys for movement and
// one-shot "pressed" edges for pass / shoot / tackle / restart actions.

const tracked = new Set([
  'arrowup', 'arrowdown', 'arrowleft', 'arrowright',
  'w', 'a', 's', 'd', 'shift', ' ', 'j', 'x', 'k', 'enter',
]);

export class Input {
  constructor() {
    this.held = new Set();
    this.edges = new Set();
    this.anyKey = false;
    window.addEventListener('keydown', (event) => this.onKeyDown(event));
    window.addEventListener('keyup', (event) => this.onKeyUp(event));
    window.addEventListener('blur', () => {
      this.held.clear();
      this.edges.clear();
    });
  }

  normalise(event) {
    let key = event.key.toLowerCase();
    if (key === ' ') key = ' ';
    return key;
  }

  onKeyDown(event) {
    const key = this.normalise(event);
    if (tracked.has(key)) event.preventDefault();
    if (!this.held.has(key)) this.edges.add(key);
    this.held.add(key);
    this.anyKey = true;
  }

  onKeyUp(event) {
    this.held.delete(this.normalise(event));
  }

  // Called once at the end of each frame so edges live for exactly one update.
  endFrame() {
    this.edges.clear();
  }

  moveVector() {
    let x = 0;
    let y = 0;
    if (this.held.has('arrowleft') || this.held.has('a')) x -= 1;
    if (this.held.has('arrowright') || this.held.has('d')) x += 1;
    if (this.held.has('arrowup') || this.held.has('w')) y -= 1;
    if (this.held.has('arrowdown') || this.held.has('s')) y += 1;
    if (x !== 0 && y !== 0) {
      const inv = Math.SQRT1_2;
      x *= inv;
      y *= inv;
    }
    return { x, y };
  }

  get sprinting() {
    return this.held.has('shift');
  }

  get passPressed() {
    return this.edges.has('j') || this.edges.has('x');
  }

  get shootPressed() {
    return this.edges.has('k') || this.edges.has(' ');
  }

  get restartPressed() {
    return this.edges.has('enter');
  }
}
