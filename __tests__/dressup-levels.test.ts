import { PIECES, WARDROBE } from '../src/dressup/art';
import {
  SLOTS,
  judge,
  levelTask,
  startOutfit,
  COLOR_NAMES,
  fits,
  isKind,
} from '../src/dressup/logic';

// The best outfit the wardrobe can offer for a level.
function best(gender: 'girl' | 'boy', level: number) {
  const task = levelTask(level);
  const ward: any = (WARDROBE as any)[gender];
  const outfit: any = startOutfit(gender === 'girl');
  const missing: string[] = [];
  for (const slot of SLOTS) {
    const wish = task.wishes.find(w => w.slot === slot);
    let choice: any;
    for (const id of ward[slot]) {
      const piece = (PIECES as any)[id];
      if (!fits(id, task.place)) continue;
      const want = task.wants.find(w => w.slot === slot);
      if (want && !isKind(id, want.kind)) continue;
      if (!wish) choice = { id, color: piece.color };
      else if (piece.shades) {
        const shade = piece.shades.find((s: any) => s.like === wish.color);
        if (shade) choice = { id, color: shade.hex };
      } else if (piece.color === wish.color) choice = { id, color: wish.color };
      if (choice) break;
    }
    if (choice) outfit[slot] = choice;
    else {
      const name = wish ? (COLOR_NAMES as any)[wish.color] + ' ' : '';
      missing.push(`${gender} ${task.place} ${name}${slot}`);
    }
  }
  return { result: judge(outfit, task), missing };
}

test('later levels ask for items, on every place', () => {
  const asked = new Set<string>();
  for (let level = 6; level <= 300; level++) {
    const task = levelTask(level);
    expect(task.wants.length).toBeGreaterThan(0);
    task.wants.forEach(w => asked.add(w.kind));
  }
  expect(levelTask(5).wants).toHaveLength(0);
  expect(asked.size).toBeGreaterThan(6);
});

test('every level can earn 3 stars with either character', () => {
  const missing = new Set<string>();
  for (let level = 1; level <= 300; level++) {
    for (const gender of ['girl', 'boy'] as const) {
      const found = best(gender, level);
      found.missing.forEach(m => missing.add(m));
      if (!found.missing.length) expect(found.result.stars).toBe(3);
    }
  }
  expect([...missing]).toEqual([]);
});
