import {
  HERO_SECONDS,
  LIVES,
  MAZES,
  distances,
  makeLevel,
  newWorld,
  next,
  starsFor,
  step,
  turn,
} from '../src/ghostmaze/logic';

test('every level is closed in, and every open square can be reached', () => {
  for (let n = 1; n <= MAZES.length * 4; n++) {
    const p = makeLevel(n);
    const dist = distances(p, p.start);
    [...p.cells].forEach((ch, i) => {
      const edge =
        i < p.w ||
        i >= p.cells.length - p.w ||
        i % p.w === 0 ||
        i % p.w === p.w - 1;
      if (edge) expect(ch).toBe('#');
      if (ch !== '#') expect(dist[i]).toBeLessThan(Infinity);
    });
    // No ghost starts close to the hero.
    for (const g of p.homes) expect(dist[g]).toBeGreaterThan(5);
  }
});

test('the hero runs the way pointed, collects dots and stops at a wall', () => {
  let w = turn(newWorld(1), 'R');
  for (let i = 0; i < 3; i++) w = step(w, HERO_SECONDS).world;
  const p = makeLevel(1);
  expect(w.hero).toBe(p.start + 3);
  expect(w.taken).toBe(3);
  w = turn({ ...w, ghosts: [] }, 'U');
  w = step(w, HERO_SECONDS).world;
  expect(w.hero).toBe(p.start + 4); // a wall above, so straight on
});

test('a ghost costs a heart and the last one ends the game', () => {
  const p = makeLevel(1);
  const beside = next(p, p.start, 'R');
  const meet = (lives: number) =>
    step(
      { ...turn(newWorld(1), 'R'), lives, ghosts: [{ at: beside, dir: null }] },
      HERO_SECONDS,
    );
  const first = meet(LIVES);
  expect(first.events).toContain('hit');
  expect(first.world.lives).toBe(LIVES - 1);
  expect(first.world.hero).toBe(p.start);
  const last = meet(1);
  expect(last.world.over).toBe('lost');
});

test('reaching the exit wins, and dots decide the stars', () => {
  const p = makeLevel(1);
  const w = step(
    { ...turn(newWorld(1), 'R'), hero: p.exit - 1, ghosts: [] },
    HERO_SECONDS,
  ).world;
  expect(w.over).toBe('won');
  expect([starsFor(9, 10), starsFor(5, 10), starsFor(1, 10)]).toEqual([
    3, 2, 1,
  ]);
});

test('pointing a way waits until that way is open', () => {
  const w = step(turn({ ...newWorld(1), ghosts: [] }, 'U'), HERO_SECONDS).world;
  expect(w.hero).toBe(makeLevel(1).start); // walled above at the start
  expect(w.want).toBe('U');
});
