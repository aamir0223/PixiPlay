/**
 * @format
 */

import { achievements, payRewards, playerProgress } from '../src/achievements';
import { decodeProgress, encodeProgress } from '../src/progress';
import { afterDailyWin } from '../src/daily';

const fresh = () =>
  decodeProgress(encodeProgress({ levelNumber: 1 } as never))!;
const goal = (p: object, id: string) => achievements(p).find(g => g.id === id)!;

test('a new player has nothing finished and nothing to collect', () => {
  const p = fresh();
  expect(achievements(p).every(g => !g.done)).toBe(true);
  expect(payRewards(p)).toBe(p);
});

test("a finished goal's coins are paid once", () => {
  const p = { ...fresh(), stars: { 1: 3 } };
  const paid = payRewards(p);
  expect(paid.coins).toBe(p.coins + 10);
  expect(paid.claimed).toEqual(['first']);
  expect(payRewards(paid)).toBe(paid);
});

test('paid goals survive saving and loading', () => {
  const paid = payRewards({ ...fresh(), stars: { 1: 3 } });
  expect(decodeProgress(encodeProgress(paid))!.claimed).toEqual(['first']);
});

test('reaching level 5 finishes Rising Player', () => {
  expect(goal({ ...fresh(), levelNumber: 4 }, 'level5').done).toBe(false);
  expect(goal({ ...fresh(), levelNumber: 5 }, 'level5').done).toBe(true);
});

test('each day solved counts towards Challenge Master once', () => {
  let daily = afterDailyWin(fresh().daily, '2026-03-01');
  daily = afterDailyWin(daily, '2026-03-01');
  daily = afterDailyWin(daily, '2026-03-05');
  expect(goal({ ...fresh(), daily }, 'daily10').value).toBe(2);
});

test('the player level rises with every ten stars', () => {
  expect(playerProgress(0)).toEqual({ level: 1, xp: 0, goal: 1000 });
  expect(playerProgress(12)).toEqual({ level: 2, xp: 1200, goal: 2000 });
});

test('the player name is saved and kept short', () => {
  const named = { ...fresh(), playerName: 'A very long nickname indeed' };
  expect(decodeProgress(encodeProgress(named))!.playerName).toBe(
    'A very long ni',
  );
  expect(fresh().playerName).toBe('');
});
