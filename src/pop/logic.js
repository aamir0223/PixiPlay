// Number Pop rules: a sum is shown and balloons with answers float up.
// Pop the balloon with the right answer before it flies away.
// No phone code here, so it can be tested with plain Node.
//
// Places are in screen widths: x goes from 0 (left) to 1 (right), y from 0
// (top) to H (bottom), where H = play area height / width. Time is in seconds.
import { makeRandom, seedFromKey } from '../logic.js';

export const BALLOON_COLORS = [
  '#ff5c7a',
  '#ffb02e',
  '#4fc3f7',
  '#7bd88f',
  '#b388ff',
  '#ff8a65',
];

// What kind of sums level n asks, how many, and how fast the balloons rise.
export function levelSettings(n) {
  let kind;
  if (n <= 5) kind = { label: 'Adding up to 10', ops: ['+'], max: 10 };
  else if (n <= 10)
    kind = { label: 'Taking away within 10', ops: ['-'], max: 10 };
  else if (n <= 15)
    kind = { label: 'Adding and taking away to 20', ops: ['+', '-'], max: 20 };
  else if (n <= 20)
    kind = { label: 'Adding and taking away to 50', ops: ['+', '-'], max: 50 };
  else if (n <= 25)
    kind = {
      label: 'Times tables 2, 5 and 10',
      ops: ['×'],
      tables: [2, 5, 10],
    };
  else if (n <= 30)
    kind = { label: 'Times tables 2 to 5', ops: ['×'], tables: [2, 3, 4, 5] };
  else if (n <= 35)
    kind = {
      label: 'Times tables 2 to 10',
      ops: ['×'],
      tables: [2, 3, 4, 5, 6, 7, 8, 9, 10],
    };
  else if (n <= 40)
    kind = {
      label: 'Sharing (dividing)',
      ops: ['÷'],
      tables: [2, 3, 4, 5, 6, 7, 8, 9, 10],
    };
  else
    kind = {
      label: 'Mixed sums',
      ops: ['+', '-', '×', '÷'],
      max: 100,
      tables: [2, 3, 4, 5, 6, 7, 8, 9, 10, 11, 12],
    };
  // Inside each group of 5 levels the balloons get a little faster.
  const k = Math.min(n, 45) - 1;
  return {
    ...kind,
    questions: n <= 5 ? 6 : n <= 20 ? 8 : 10,
    choices: n <= 3 ? 3 : 4,
    speed: Math.min(0.36 + ((n - 1) % 5) * 0.022 + k * 0.005, 0.65), // screen widths per second
  };
}

const int = (rand, lo, hi) => lo + Math.floor(rand() * (hi - lo + 1));

// One sum for level n: { text, answer }.
export function makeQuestion(n, rand) {
  const s = levelSettings(n);
  const op = s.ops[Math.floor(rand() * s.ops.length)];
  if (op === '+') {
    const max = s.max === 10 && n <= 2 ? 6 : s.max;
    const a = int(rand, 0, max - 1);
    const b = int(rand, 1, max - a);
    return { text: `${a} + ${b}`, answer: a + b };
  }
  if (op === '-') {
    const a = int(rand, 2, s.max);
    const b = int(rand, 1, a);
    return { text: `${a} − ${b}`, answer: a - b };
  }
  const t = s.tables[Math.floor(rand() * s.tables.length)];
  const m = int(rand, 1, n > 40 ? 12 : 10);
  if (op === '×')
    return rand() < 0.5
      ? { text: `${t} × ${m}`, answer: t * m }
      : { text: `${m} × ${t}`, answer: t * m };
  return { text: `${t * m} ÷ ${t}`, answer: m };
}

// `count` different answers: the right one and near misses, shuffled.
export function makeChoices(answer, count, rand) {
  const set = new Set([answer]);
  const near = [1, -1, 2, -2, 10, -10, 3, -3, 5, -5];
  let tries = 0;
  while (set.size < count && tries < 200) {
    tries++;
    const d =
      tries < 60 ? near[Math.floor(rand() * near.length)] : int(rand, -20, 20);
    const v = answer + d;
    if (v >= 0) set.add(v);
  }
  const list = [...set];
  for (let i = list.length - 1; i > 0; i--) {
    const j = Math.floor(rand() * (i + 1));
    [list[i], list[j]] = [list[j], list[i]];
  }
  return list;
}

export const radiusFor = count => (count <= 3 ? 0.12 : 0.1);

// A new wave of balloons for one question, starting below the play area.
function wave(world, rand) {
  const s = levelSettings(world.level);
  // A new sum, not the same as the one just asked.
  let q = makeQuestion(world.level, rand);
  for (let k = 0; k < 10 && q.text === world.question?.text; k++)
    q = makeQuestion(world.level, rand);
  const values = makeChoices(q.answer, s.choices, rand);
  const r = radiusFor(s.choices);
  const lane = 1 / values.length;
  const balloons = values.map((value, i) => ({
    id: world.nextId + i,
    value,
    x: lane * (i + 0.5),
    y: world.H + rand() * 0.12, // already peeping in from below
    r,
    sway: rand() * Math.PI * 2,
    color: BALLOON_COLORS[(world.nextId + i) % BALLOON_COLORS.length],
  }));
  return {
    ...world,
    question: q,
    balloons,
    nextId: world.nextId + values.length,
  };
}

export function newWorld(n, H, rand) {
  return wave(
    {
      level: n,
      H,
      t: 0,
      asked: 1, // questions shown so far, this one included
      right: 0,
      mistakes: 0,
      wait: 0, // seconds of rest after an answer, before the next wave
      flash: null, // { ok, text } shown during the rest
      pops: [], // { x, y, t } little bursts where a balloon was popped
      balloons: [],
      nextId: 1,
      over: false,
    },
    rand,
  );
}

export const makeRand = n => makeRandom(seedFromKey(`pop:${n}:${Date.now()}`));

// After an answer (or a miss): the next sum, or the end of the level.
function next(w, rand) {
  const s = levelSettings(w.level);
  if (w.asked >= s.questions) return { ...w, over: true, balloons: [] };
  return wave({ ...w, asked: w.asked + 1 }, rand);
}

// The first sum of a level floats up gently; each next one is faster.
export function balloonSpeed(n, asked) {
  const s = levelSettings(n);
  return s.speed * (0.75 + (0.55 * (asked - 1)) / (s.questions - 1));
}

// Moves the world on by dt seconds. Returns { world, events } with any of
// 'missed' (the right balloon flew away) and 'over'.
export function step(world, dt, rand) {
  if (world.over) return { world, events: [] };
  let w = {
    ...world,
    t: world.t + dt,
    pops: world.pops.filter(p => world.t - p.t < 0.4),
  };
  const events = [];
  if (w.wait > 0) {
    w.wait -= dt;
    if (w.wait <= 0) {
      w = next({ ...w, wait: 0, flash: null }, rand);
      if (w.over) events.push('over');
    }
    return { world: w, events };
  }
  const speed = balloonSpeed(w.level, w.asked);
  w.balloons = w.balloons.map(b => ({ ...b, y: b.y - speed * dt }));
  const right = w.balloons.find(b => b.value === w.question.answer);
  if (!right || right.y < -right.r) {
    events.push('missed');
    w = {
      ...w,
      mistakes: w.mistakes + 1,
      balloons: [],
      wait: 1.2,
      flash: { ok: false, text: `${w.question.text} = ${w.question.answer}` },
    };
  }
  return { world: w, events };
}

// Where a balloon is drawn: it sways a little from side to side.
export const swayX = (b, t) => b.x + Math.sin(t * 1.6 + b.sway) * 0.015;

// A tap at (x, y). Returns { world, event } with event 'right', 'wrong' or null.
export function tap(world, x, y) {
  if (world.over || world.wait > 0) return { world, event: null };
  const hit = world.balloons.find(
    b => (swayX(b, world.t) - x) ** 2 + (b.y - y) ** 2 < (b.r * 1.15) ** 2,
  );
  if (!hit) return { world, event: null };
  const pops = [
    ...world.pops,
    { x: swayX(hit, world.t), y: hit.y, t: world.t, color: hit.color },
  ];
  if (hit.value === world.question.answer) {
    return {
      world: {
        ...world,
        right: world.right + 1,
        pops,
        balloons: [],
        wait: 0.8,
        flash: {
          ok: true,
          text: `${world.question.text} = ${world.question.answer}`,
        },
      },
      event: 'right',
    };
  }
  return {
    world: {
      ...world,
      mistakes: world.mistakes + 1,
      pops,
      balloons: world.balloons.filter(b => b !== hit),
    },
    event: 'wrong',
  };
}

// A level is passed by popping at least half of the right answers.
export const passed = world =>
  world.right * 2 >= levelSettings(world.level).questions;

// Stars by mistakes (wrong pops and missed balloons together).
export const starsFor = mistakes =>
  mistakes === 0 ? 3 : mistakes <= 2 ? 2 : 1;
