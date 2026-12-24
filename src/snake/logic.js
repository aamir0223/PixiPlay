// Snake rules. No phone code here, so it can be tested with plain Node.
//
// The board is COLS × ROWS squares; (x, y) with x to the right and y down.
// The snake moves one square every `tick` seconds, a little quicker after
// each apple. Eat apples to grow; eat
// enough to finish the level. The edges are open: go out one side and come
// back in on the other. Hitting a wall, a ladybug or yourself costs a life;
// the snake starts again at the bottom left. Stars = lives left.
// Ladybugs (from level 8) walk back and forth along a line and bounce off
// walls and the snake's body; only touching the snake's head hurts.
import { makeRandom, seedFromKey } from '../logic.js';

export const COLS = 15;
export const ROWS = 21;
export const LIVES = 3;
export const START_LEN = 3;
const START_Y = ROWS - 3;
export const CRASH_PAUSE = 1; // seconds before the snake starts again

export const DIRS = { up: [0, -1], down: [0, 1], left: [-1, 0], right: [1, 0] };
const OPPOSITE = { up: 'down', down: 'up', left: 'right', right: 'left' };

const key = (x, y) => y * COLS + x;

// Wall layouts. Each is a list of [x, y] squares; the snake's starting row
// is always kept clear.
const bar = (x0, y0, x1, y1) => {
  const out = [];
  for (let x = Math.min(x0, x1); x <= Math.max(x0, x1); x++)
    for (let y = Math.min(y0, y1); y <= Math.max(y0, y1); y++) out.push([x, y]);
  return out;
};
export const LAYOUTS = [
  [], // open field
  [...bar(4, 7, 5, 8), ...bar(9, 12, 10, 13)], // two blocks
  [
    ...bar(3, 5, 5, 5),
    ...bar(9, 5, 11, 5),
    ...bar(3, 13, 5, 13),
    ...bar(9, 13, 11, 13),
  ], // four short bars
  [
    ...bar(7, 4, 7, 8),
    ...bar(7, 12, 7, 15),
    ...bar(2, 10, 5, 10),
    ...bar(9, 10, 12, 10),
  ], // a cross with gaps
  [...bar(2, 6, 12, 6), ...bar(2, 14, 12, 14)], // two long bars
  [
    ...bar(2, 3, 2, 8),
    ...bar(12, 3, 12, 8),
    ...bar(2, 11, 2, 15),
    ...bar(12, 11, 12, 15),
    ...bar(5, 9, 9, 9),
  ], // rooms
  [
    ...bar(3, 6, 6, 6),
    ...bar(8, 6, 11, 6),
    ...bar(3, 14, 6, 14),
    ...bar(8, 14, 11, 14),
    ...bar(3, 7, 3, 9),
    ...bar(3, 11, 3, 13),
    ...bar(11, 7, 11, 9),
    ...bar(11, 11, 11, 13),
  ], // a ring with 4 doors
  [
    ...bar(1, 3, 2, 3),
    ...bar(3, 5, 4, 5),
    ...bar(5, 7, 6, 7),
    ...bar(7, 9, 8, 9),
    ...bar(9, 11, 10, 11),
    ...bar(11, 13, 12, 13),
  ], // stairs
  [
    [2, 2],
    [7, 3],
    [12, 4],
    [4, 6],
    [10, 7],
    [1, 9],
    [6, 10],
    [13, 11],
    [3, 13],
    [9, 14],
    [11, 16],
    [5, 16],
    [8, 1],
    [13, 19],
    [1, 20],
  ], // scattered rocks
  [
    ...bar(0, 0, 5, 0),
    ...bar(9, 0, 14, 0),
    ...bar(0, 20, 5, 20),
    ...bar(9, 20, 14, 20),
    ...bar(0, 1, 0, 8),
    ...bar(0, 12, 0, 19),
    ...bar(14, 1, 14, 8),
    ...bar(14, 12, 14, 19),
  ], // a frame with gaps in the middle of each side
];

export const LAYOUT_NAMES = [
  'Open field',
  'Two blocks',
  'Four bars',
  'The cross',
  'Long bars',
  'Rooms',
  'The ring',
  'Stairs',
  'Rocks',
  'The frame',
];

// How hard level n is.
export function levelSettings(n) {
  const k = Math.min(n, 40) - 1; // stops getting harder after level 40
  // Level 1 is open; 2–3 have two blocks; then a new shape every 3 levels,
  // and after level 27 the shapes come round again.
  const layout =
    n <= 1
      ? 0
      : n <= 3
      ? 1
      : n <= 27
      ? 2 + Math.floor((n - 4) / 3)
      : 2 + ((n - 28) % 8);
  return {
    goal: Math.min(6 + Math.floor(n * 0.6), 30), // apples to eat
    tick: Math.max(0.1, 0.24 - k * 0.0036), // seconds per square
    layout,
    bugs: n < 8 ? 0 : n < 15 ? 1 : n < 25 ? 2 : 3, // ladybugs
  };
}

// Each apple makes the snake 3% quicker, up to 30% quicker than it started.
export const tickFor = (n, eaten) =>
  levelSettings(n).tick * (1 - Math.min(eaten * 0.03, 0.3));

export function wallsFor(n) {
  const set = new Set();
  for (const [x, y] of LAYOUTS[levelSettings(n).layout])
    if (y !== START_Y) set.add(key(x, y));
  return set;
}

// Ladybug tracks: across rows 4, 10 and 15 or down columns, never reaching
// the snake's starting row. Each bug starts on the free square of its track
// nearest the middle.
const TRACKS = [
  { axis: 'x', line: 4, min: 0, max: COLS - 1 },
  { axis: 'y', line: 7, min: 1, max: 15 },
  { axis: 'x', line: 15, min: 0, max: COLS - 1 },
  { axis: 'y', line: 3, min: 1, max: 15 },
  { axis: 'x', line: 10, min: 0, max: COLS - 1 },
];
export function bugsFor(n, walls = wallsFor(n)) {
  const bugs = [];
  for (const t of TRACKS) {
    if (bugs.length >= levelSettings(n).bugs) break;
    const mid = Math.floor((t.min + t.max) / 2);
    for (let d = 0; d <= t.max - t.min; d++) {
      const p = mid + (d % 2 ? -1 : 1) * Math.ceil(d / 2);
      if (p < t.min || p > t.max) continue;
      const x = t.axis === 'x' ? p : t.line;
      const y = t.axis === 'x' ? t.line : p;
      if (!walls.has(key(x, y))) {
        bugs.push({ x, y, axis: t.axis, step: 1, min: t.min, max: t.max });
        break;
      }
    }
  }
  return bugs;
}

export const makeRand = n =>
  makeRandom(seedFromKey(`snake:${n}:${Date.now()}`));

function startSnake() {
  return Array.from({ length: START_LEN }, (_, i) => ({
    x: START_LEN - i,
    y: START_Y,
  }));
}

// A free square for the next apple.
function placeFood(snake, walls, rand, bugs = []) {
  const used = new Set([...snake, ...bugs].map(s => key(s.x, s.y)));
  const free = [];
  for (let y = 0; y < ROWS; y++)
    for (let x = 0; x < COLS; x++)
      if (!used.has(key(x, y)) && !walls.has(key(x, y))) free.push({ x, y });
  return free[Math.floor(rand() * free.length)];
}

export function newWorld(n, rand) {
  const walls = wallsFor(n);
  const snake = startSnake();
  const bugs = bugsFor(n, walls);
  return {
    level: n,
    walls,
    bugs,
    moves: 0, // moves made, so ladybugs walk every other move
    snake,
    dir: 'right',
    queue: [], // turns asked for but not made yet (at most 2)
    food: placeFood(snake, walls, rand, bugs),
    eaten: 0,
    lives: LIVES,
    wait: 0, // seconds paused after a crash
    clock: 0, // time since the last move
    crash: null, // { x, y } where the snake crashed, while paused
    over: null, // 'won' or 'lost'
  };
}

// Asks the snake to turn. Turning straight back is ignored.
export function turn(world, dir) {
  if (world.over || !DIRS[dir]) return world;
  const last = world.queue.length
    ? world.queue[world.queue.length - 1]
    : world.dir;
  if (dir === last || dir === OPPOSITE[last] || world.queue.length >= 2)
    return world;
  return { ...world, queue: [...world.queue, dir] };
}

// One move of one square. Returns { world, event } with event 'eat', 'crash',
// 'won', 'lost' or null.
export function move(world, rand) {
  const dir = world.queue.length ? world.queue[0] : world.dir;
  const [dx, dy] = DIRS[dir];
  const head = world.snake[0];
  // Through the edge and back in on the other side.
  const nx = (head.x + dx + COLS) % COLS;
  const ny = (head.y + dy + ROWS) % ROWS;
  const eats = world.food && world.food.x === nx && world.food.y === ny;
  // The tail moves away this turn unless the snake grows.
  const body = eats ? world.snake : world.snake.slice(0, -1);
  const hit =
    world.walls.has(key(nx, ny)) ||
    body.some(s => s.x === nx && s.y === ny) ||
    world.bugs.some(b => b.x === nx && b.y === ny);
  const w = {
    ...world,
    dir,
    queue: world.queue.slice(1),
    moves: world.moves + 1,
  };
  if (hit) return crashed(w, head);
  const snake = [{ x: nx, y: ny }, ...body];
  // Ladybugs walk one square every other move.
  let bugs = w.bugs;
  if (w.moves % 2 === 0 && bugs.length) {
    bugs = bugs.map(b => walkBug(b, w.walls, snake));
    if (bugs.some(b => b.x === nx && b.y === ny))
      return crashed({ ...w, bugs, snake: world.snake }, head);
  }
  return ate({ ...w, bugs }, snake, eats, rand);
}

// A ladybug's next square; it turns round at the end of its track, at a
// wall or at the snake's body. Walking into the snake's head is a hit.
function walkBug(b, walls, snake) {
  for (const stepDir of [b.step, -b.step]) {
    const p = (b.axis === 'x' ? b.x : b.y) + stepDir;
    const x = b.axis === 'x' ? p : b.x;
    const y = b.axis === 'x' ? b.y : p;
    const blocked =
      p < b.min ||
      p > b.max ||
      walls.has(key(x, y)) ||
      snake.slice(1).some(s => s.x === x && s.y === y);
    if (!blocked) return { ...b, x, y, step: stepDir };
  }
  return b; // stuck for now
}

// A crash: one life less, or the end of the level.
function crashed(w, head) {
  const lives = w.lives - 1;
  const crash = { x: head.x, y: head.y };
  if (lives <= 0)
    return { world: { ...w, lives: 0, crash, over: 'lost' }, event: 'lost' };
  return { world: { ...w, lives, wait: CRASH_PAUSE, crash }, event: 'crash' };
}

// After a safe move: an apple eaten (maybe the last one), or just the move.
function ate(w, snake, eats, rand) {
  if (!eats) return { world: { ...w, snake }, event: null };
  const eaten = w.eaten + 1;
  if (eaten >= levelSettings(w.level).goal)
    return {
      world: { ...w, snake, eaten, food: null, over: 'won' },
      event: 'won',
    };
  return {
    world: {
      ...w,
      snake,
      eaten,
      food: placeFood(snake, w.walls, rand, w.bugs),
    },
    event: 'eat',
  };
}

// Moves time on by dt seconds. Returns { world, events }.
export function step(world, dt, rand) {
  if (world.over) return { world, events: [] };
  let w = world;
  const events = [];
  if (w.wait > 0) {
    const wait = w.wait - dt;
    if (wait > 0) return { world: { ...w, wait }, events };
    // Start again at the bottom left, keeping the apples eaten so far.
    const snake = startSnake();
    const food = snake.some(s => s.x === w.food.x && s.y === w.food.y)
      ? placeFood(snake, w.walls, rand, w.bugs)
      : w.food;
    w = {
      ...w,
      wait: 0,
      crash: null,
      snake,
      dir: 'right',
      queue: [],
      clock: 0,
      food,
    };
    return { world: w, events };
  }
  let tick = tickFor(w.level, w.eaten);
  let clock = w.clock + dt;
  w = { ...w, clock };
  while (clock >= tick && !w.over && !w.wait) {
    clock -= tick;
    const res = move({ ...w, clock }, rand);
    w = res.world;
    if (res.event) events.push(res.event);
    tick = tickFor(w.level, w.eaten);
  }
  return { world: w, events };
}

export const starsFor = lives => Math.max(1, lives);
