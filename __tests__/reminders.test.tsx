import { plan } from '../src/reminders';

const morning = new Date(2026, 2, 10, 9);
const hours = (list: { at: number }[]) =>
  list.map(r => new Date(r.at).getHours());

test('one reminder a day, at five, for a week', () => {
  const list = plan({ streak: 0, lastWonDate: null }, morning);
  expect(list).toHaveLength(7);
  expect(hours(list)).toEqual(Array(7).fill(17));
  expect(new Set(list.map(r => new Date(r.at).getDate())).size).toBe(7);
});

test('nothing today once the puzzle is solved, or after five', () => {
  expect(plan({ streak: 1, lastWonDate: '2026-03-10' }, morning)).toHaveLength(
    6,
  );
  const evening = new Date(2026, 2, 10, 18);
  expect(plan({ streak: 0, lastWonDate: null }, evening)).toHaveLength(6);
});

test('the streak message only while there is a streak to keep', () => {
  const list = plan({ streak: 3, lastWonDate: '2026-03-09' }, morning);
  expect(list[0].title).toContain('streak');
  expect(list[1].title).toContain('puzzle');
});
