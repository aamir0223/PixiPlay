// Daily streak rules. Pure functions, so they can be tested with plain Node.
// Dates are "YYYY-MM-DD" keys in the phone's local time (see dateKey).

// The day before a date key, e.g. "2026-03-01" -> "2026-02-28".
export function previousDay(key) {
  const [y, m, d] = key.split('-').map(Number);
  const date = new Date(y, m - 1, d - 1);
  const mm = String(date.getMonth() + 1).padStart(2, '0');
  const dd = String(date.getDate()).padStart(2, '0');
  return `${date.getFullYear()}-${mm}-${dd}`;
}

// daily = { streak, best, lastWonDate }
// The streak still counts if the last daily win was today or yesterday;
// after a missed day it shows 0 until the next win.
export function currentStreak(daily, today) {
  if (!daily || !daily.lastWonDate) return 0;
  if (daily.lastWonDate === today || daily.lastWonDate === previousDay(today))
    return daily.streak;
  return 0;
}

export function wonToday(daily, today) {
  return !!daily && daily.lastWonDate === today;
}

// The streak after winning today's puzzle. Winning it again changes nothing.
export function afterDailyWin(daily, today) {
  if (wonToday(daily, today)) return daily;
  const streak = currentStreak(daily, today) + 1;
  return {
    ...daily,
    streak,
    best: Math.max(daily?.best || 0, streak),
    lastWonDate: today,
    solved: (daily?.solved || 0) + 1,
  };
}

// The app streak: one more for each day PixiPlay is opened in a row.
// visit = { streak, best, lastDate }
export function afterVisit(visit, today) {
  if (visit?.lastDate === today) return visit;
  const streak = visit?.lastDate === previousDay(today) ? visit.streak + 1 : 1;
  return { streak, best: Math.max(visit?.best || 0, streak), lastDate: today };
}
