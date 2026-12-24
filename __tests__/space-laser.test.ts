import {
  LASER_WAIT,
  fireLaser,
  laserTarget,
  newWorld,
} from '../src/space/logic';

const rock = (id: number, x: number, y: number) => ({
  id,
  x,
  y,
  r: 0.08,
  vx: 0,
  vy: 0,
});
const world = (rocks: object[]) => ({ ...newWorld(1, 2), rocks });

test('the laser breaks only the lowest rock straight above the ship', () => {
  const w = world([rock(1, 0.5, 0.4), rock(2, 0.5, 1), rock(3, 0.9, 1.2)]);
  expect(laserTarget(w)!.id).toBe(2);
  const res = fireLaser(w);
  expect(res.events).toEqual(['laser', 'zap']);
  expect(res.world.rocks.map((r: any) => r.id)).toEqual([1, 3]);
});

test('the laser has to recharge, even after a miss', () => {
  const miss = fireLaser(world([rock(1, 0.9, 1)]));
  expect(miss.events).toEqual(['laser']);
  expect(miss.world.rocks).toHaveLength(1);
  expect(fireLaser(miss.world).events).toEqual([]);
  expect(fireLaser({ ...miss.world, t: LASER_WAIT }).events).toContain('laser');
});
