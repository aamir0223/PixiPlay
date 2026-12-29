// Goals shown on the Achievements tab, worked out from saved progress.
// No phone code here, so it can be tested with plain Node.
import { totalStars } from './themes.js';

const LEVEL_GAMES = [
  'blockfit',
  'tileslide',
  'merge',
  'pixel',
  'sudoku',
  'crossword',
  'wordsearch',
  'timetwin',
  'scale',
  'space',
  'ghostmaze',
  'dressup',
  'pop',
  'snake',
  'memory',
  'bubble',
];

export function stats(progress) {
  const perGame = [
    progress.stars,
    ...LEVEL_GAMES.map(id => progress[id].levels.stars),
  ].map(totalStars);
  return {
    stars: perGame.reduce((a, b) => a + b, 0),
    gamesWithStars: perGame.filter(n => n > 0).length,
    // a streak earned before by winning daily puzzles still counts
    bestStreak: Math.max(progress.visit?.best || 0, progress.daily.best),
    boardWins: progress.ludo.won,
    extras: (progress.owned || []).length,
  };
}

// The furthest level reached in any game.
function topLevel(progress) {
  return Math.max(
    progress.levelNumber,
    ...LEVEL_GAMES.map(id => progress[id].levels.unlocked),
  );
}

// id, group, badge picture, title, what to do, coins, goal, value now
function goals(progress) {
  const s = stats(progress);
  // prettier-ignore
  return [
    ['first', 'Games', 'trophy', 'First Win', 'Win your first level.', 10, 1, s.stars],
    ['explorer', 'Games', 'games', 'Game Explorer', 'Win in 5 different games.', 20, 5, s.gamesWithStars],
    ['daily10', 'Challenges', 'target', 'Challenge Master', 'Solve 10 daily puzzles.', 30, 10, progress.daily.solved || 0],
    ['level5', 'Milestones', 'crown', 'Rising Player', 'Reach Level 5 in any game.', 25, 5, topLevel(progress)],
    ['streak', 'Challenges', 'star', 'Play Streak', 'Open PixiPlay 3 days in a row.', 15, 3, s.bestStreak],
    ['board', 'Games', 'trophy', 'Board Winner', 'Win a Board Race.', 20, 1, s.boardWins],
    ['allround', 'Games', 'games', 'All-rounder', 'Win in 10 different games.', 50, 10, s.gamesWithStars],
    ['stars25', 'Milestones', 'star', 'Star Collector', 'Collect 25 stars.', 25, 25, s.stars],
    ['stars100', 'Milestones', 'star', 'Star Champion', 'Collect 100 stars.', 100, 100, s.stars],
    ['extra', 'Milestones', 'crown', 'Something New', 'Unlock a car, track or theme.', 10, 1, s.extras],
  ];
}

export function achievements(progress) {
  const claimed = progress.claimed || [];
  return goals(progress).map(
    ([id, group, badge, title, line, reward, goal, value]) => ({
      id,
      group,
      badge,
      title,
      line,
      reward,
      goal,
      value: claimed.includes(id) ? goal : Math.min(value, goal),
      // A goal whose coins were paid stays finished.
      done: value >= goal || claimed.includes(id),
    }),
  );
}

// Adds the coins for goals finished since the last look, once each. Returns the
// same object when there is nothing to pay.
export function payRewards(progress) {
  const claimed = progress.claimed || [];
  const due = achievements(progress).filter(
    g => g.done && !claimed.includes(g.id),
  );
  if (due.length === 0) {
    return progress;
  }
  return {
    ...progress,
    coins: progress.coins + due.reduce((sum, g) => sum + g.reward, 0),
    claimed: [...claimed, ...due.map(g => g.id)],
  };
}

// The player's level: each star is 100 XP and each level takes 1,000 XP.
// `goal` is the total XP needed for the next level.
export function playerProgress(stars) {
  const xp = stars * 100;
  const level = 1 + Math.floor(xp / 1000);
  return { level, xp, goal: level * 1000 };
}
