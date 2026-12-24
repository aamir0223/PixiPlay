// Ghost Maze rules. No phone code here, so it can be tested with plain Node.
//
// The hero runs the way you point until a wall stops them. Ghosts roam the maze
// and sometimes head your way. Collect dots and reach the star exit. Touching a
// ghost costs a heart and sends everyone back to where they began.
// Squares are numbered row by row.
import { makeRandom } from '../logic.js';

export const MAZES = [
  [
    '###########',
    '#S.......G#',
    '#.##.#.##.#',
    '#....#....#',
    '##.#.#.#.##',
    '#..#.G.#..#',
    '#.##.#.##.#',
    '#....#....#',
    '#.##.#.##.#',
    '#G...#...E#',
    '###########',
  ],
  [
    '###########',
    '#S...#...G#',
    '#.##.#.##.#',
    '#.#.....#.#',
    '#...###...#',
    '###..G..###',
    '#...###...#',
    '#.#.....#.#',
    '#.##.#.##.#',
    '#G...#...E#',
    '###########',
  ],
  [
    '###########',
    '#S.......G#',
    '#.###.###.#',
    '#.#.....#.#',
    '#...#.#...#',
    '##.##.##.##',
    '#....G....#',
    '#.##.#.##.#',
    '#.#..#..#.#',
    '#G..###..E#',
    '###########',
  ],
  [
    '###########',
    '#S..#....G#',
    '#.#.#.###.#',
    '#.#...#...#',
    '#.###.#.#.#',
    '#.....#.#.#',
    '###.#...#.#',
    '#G..#.#...#',
    '#.###.###.#',
    '#.....#G.E#',
    '###########',
  ],
];

export const DIRS = { U: [-1, 0], D: [1, 0], L: [0, -1], R: [0, 1] };
const BACK = { U: 'D', D: 'U', L: 'R', R: 'L' };
export const LIVES = 3;
export const HERO_SECONDS = 0.24; // for one square

export const levelSettings = n => ({
  ghosts: n === 1 ? 1 : n < 5 ? 2 : 3,
  ghostSeconds: Math.max(0.3, 0.6 - (n - 1) * 0.02), // for one square
  chase: Math.min(0.75, 0.2 + n * 0.05), // how often a ghost heads for you
});

// Level n: the mazes in turn, then again mirrored, upside down and turned.
export function makeLevel(n) {
  const flip = Math.floor((n - 1) / MAZES.length) % 4;
  let rows = MAZES[(n - 1) % MAZES.length];
  if (flip === 1 || flip === 3) rows = rows.map(r => [...r].reverse().join(''));
  if (flip === 2 || flip === 3) rows = [...rows].reverse();
  const w = rows[0].length;
  const cells = rows.join('');
  const homes = [];
  for (let i = 0; i < cells.length; i++) if (cells[i] === 'G') homes.push(i);
  const start = cells.indexOf('S');
  // The first ghosts are the ones farthest from the start.
  const far = i =>
    Math.abs((i % w) - (start % w)) +
    Math.abs(Math.floor(i / w) - Math.floor(start / w));
  homes.sort((a, b) => far(b) - far(a));
  return {
    w,
    h: rows.length,
    cells,
    start,
    exit: cells.indexOf('E'),
    homes: homes.slice(0, levelSettings(n).ghosts),
  };
}

// The square next to `from` that way, or -1 when it is a wall.
export function next(puzzle, from, dir) {
  const [dr, dc] = DIRS[dir];
  const to = from + dr * puzzle.w + dc;
  return to >= 0 && to < puzzle.cells.length && puzzle.cells[to] !== '#'
    ? to
    : -1;
}

// Steps from every square to `goal`, around the walls.
export function distances(puzzle, goal) {
  const dist = Array(puzzle.cells.length).fill(Infinity);
  dist[goal] = 0;
  const todo = [goal];
  for (let k = 0; k < todo.length; k++) {
    for (const dir of Object.keys(DIRS)) {
      const to = next(puzzle, todo[k], dir);
      if (to >= 0 && dist[to] === Infinity) {
        dist[to] = dist[todo[k]] + 1;
        todo.push(to);
      }
    }
  }
  return dist;
}

const atHome = puzzle => puzzle.homes.map(at => ({ at, dir: null }));

export function newWorld(level) {
  const puzzle = makeLevel(level);
  const dots = [...puzzle.cells].map(ch => (ch === '.' ? '1' : '0')).join('');
  return {
    level,
    hero: puzzle.start,
    dir: null,
    want: null,
    ghosts: atHome(puzzle),
    dots,
    total: [...dots].filter(d => d === '1').length,
    taken: 0,
    lives: LIVES,
    heroClock: 0,
    ghostClock: 0,
    seed: level * 7919,
    over: null, // 'won' or 'lost'
  };
}

// Points the hero. They turn as soon as that way is open.
export const turn = (world, dir) => ({ ...world, want: dir });

const caught = w => w.ghosts.some(g => g.at === w.hero);

function hit(puzzle, w, events) {
  w.lives -= 1;
  if (w.lives <= 0) {
    w.over = 'lost';
    events.push('lost');
    return;
  }
  w.hero = puzzle.start;
  w.dir = null;
  w.want = null;
  w.ghosts = atHome(puzzle);
  w.heroClock = 0;
  w.ghostClock = 0;
  events.push('hit');
}

function moveHero(puzzle, w, events) {
  if (w.want && next(puzzle, w.hero, w.want) >= 0) w.dir = w.want;
  if (!w.dir) return;
  const to = next(puzzle, w.hero, w.dir);
  if (to < 0) return;
  w.hero = to;
  if (w.dots[to] === '1') {
    w.dots = w.dots.slice(0, to) + '0' + w.dots.slice(to + 1);
    w.taken += 1;
    events.push('dot');
  }
  if (caught(w)) hit(puzzle, w, events);
  else if (to === puzzle.exit) {
    w.over = 'won';
    events.push('won');
  }
}

// A ghost does not turn back unless it has to, and never enters the exit.
function moveGhosts(puzzle, w, events) {
  const { chase } = levelSettings(w.level);
  const dist = distances(puzzle, w.hero);
  w.ghosts = w.ghosts.map(g => {
    let ways = Object.keys(DIRS).filter(d => {
      const to = next(puzzle, g.at, d);
      return to >= 0 && to !== puzzle.exit;
    });
    if (ways.length > 1) ways = ways.filter(d => d !== BACK[g.dir]);
    if (!ways.length) return g;
    const random = makeRandom(w.seed++);
    let dir = ways[Math.floor(random() * ways.length)];
    if (random() < chase) {
      const near = d => dist[next(puzzle, g.at, d)];
      dir = ways.reduce((best, d) => (near(d) < near(best) ? d : best));
    }
    return { at: next(puzzle, g.at, dir), dir };
  });
  if (caught(w)) hit(puzzle, w, events);
}

// Moves the world on by `dt` seconds.
export function step(world, dt) {
  if (world.over) return { world, events: [] };
  const puzzle = makeLevel(world.level);
  const { ghostSeconds } = levelSettings(world.level);
  const w = { ...world };
  const events = [];
  w.heroClock += dt;
  w.ghostClock += dt;
  if (w.heroClock >= HERO_SECONDS) {
    w.heroClock -= HERO_SECONDS;
    moveHero(puzzle, w, events);
  }
  // After a hit both clocks are back at zero, so nobody moves straight away.
  if (!w.over && w.ghostClock >= ghostSeconds) {
    w.ghostClock -= ghostSeconds;
    moveGhosts(puzzle, w, events);
  }
  return { world: w, events };
}

// 3 stars for almost every dot, 2 for half of them, else 1.
export const starsFor = (taken, total) =>
  taken >= total * 0.9 ? 3 : taken >= total * 0.5 ? 2 : 1;
