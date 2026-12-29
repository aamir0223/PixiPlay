// Daily reminders, on unless the player turns them off. At most one a day, at
// 5 in the evening, and only for the next week: someone who stops playing is
// not chased for ever.
import { NativeModules, PermissionsAndroid, Platform } from 'react-native';
import { previousDay } from './daily';
import { dateKey } from './logic';

export const REMINDER_HOUR = 17;
const DAYS = 7;

export function plan(daily, now = new Date()) {
  const list = [];
  for (let i = 0; i < DAYS; i++) {
    const at = new Date(
      now.getFullYear(),
      now.getMonth(),
      now.getDate() + i,
      REMINDER_HOUR,
    );
    const day = dateKey(at);
    if (at <= now || daily.lastWonDate === day) continue;
    const streak = daily.lastWonDate === previousDay(day) && daily.streak > 0;
    list.push({
      at: at.getTime(),
      title: streak ? '🔥 Keep your streak' : '🧩 New puzzle today',
      text: streak
        ? "Solve today's puzzle to keep your puzzle streak going."
        : 'Your Color Sort daily puzzle is ready!',
    });
  }
  return list;
}

export function syncReminders(on, daily) {
  NativeModules.Reminders?.set(on ? plan(daily) : []);
}

// Android 13 and later ask the player before any notification can show.
export async function allowReminders() {
  if (Platform.OS !== 'android' || Platform.Version < 33) return true;
  const answer = await PermissionsAndroid.request(
    PermissionsAndroid.PERMISSIONS.POST_NOTIFICATIONS,
  );
  return answer === PermissionsAndroid.RESULTS.GRANTED;
}
