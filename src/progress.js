// Turns the player's progress into text for storage and back.
// No phone code here, so it can be tested with plain Node.
import { CAPACITY } from './logic.js';
import { START_COINS } from './coins.js';
import { THEME_UNLOCKS, totalStars } from './themes.js';
import { owns, validOwned } from './shop.js';
import { validGame } from './blockfit/logic.js';
import { validRound } from './tileslide/logic.js';
import { validRound as validMergeRound } from './merge/logic.js';
import { validRound as validPixelRound } from './pixel/logic.js';
import { validRound as validSudokuRound } from './sudoku/logic.js';
import { validRound as validCrosswordRound } from './crossword/logic.js';
import { validRound as validWordSearchRound } from './wordsearch/logic.js';
import { validRound as validTimeTwinRound } from './timetwin/logic.js';
import { validRound as validScaleRound } from './scale/logic.js';
import { validGame as validDots } from './dots/logic.js';
import { validGame as validChess } from './chess/logic.js';
import { validRound as validMemoryRound } from './memory/logic.js';
import { validGame as validLudo } from './ludo/logic.js';

export const PROGRESS_VERSION = 1;

// Block Fit rules. 1 gave a point per block placed; 2 scores only cleared
// lines; 3 adds the 2-minute timer (same scoring). Best scores from rules 1
// are reset to 0; a saved game from before the timer is dropped.
export const BLOCKFIT_RULES = 3;

const isInt = (v, min = 0) => Number.isInteger(v) && v >= min;

// A list of bottles is valid when every bottle is a list of color numbers
// below `colors` and no bottle holds more than CAPACITY layers.
function validTubes(tubes, colors) {
  return (
    Array.isArray(tubes) &&
    tubes.every(
      t =>
        Array.isArray(t) &&
        t.length <= CAPACITY &&
        t.every(c => isInt(c) && c < colors),
    )
  );
}

function validBoard(board) {
  if (!board || typeof board !== 'object') return false;
  const { level, tubes, history } = board;
  // Numbered levels start at 1; the daily puzzle uses 0.
  if (
    !level ||
    !isInt(level.levelNumber, 0) ||
    !isInt(level.colors, 1) ||
    !isInt(level.par, 1)
  )
    return false;
  if (
    !validTubes(level.tubes, level.colors) ||
    !validTubes(tubes, level.colors)
  )
    return false;
  if (tubes.length !== level.tubes.length) return false;
  // The same amount of liquid must be on the board as at the start.
  const layers = ts => ts.reduce((n, t) => n + t.length, 0);
  if (layers(tubes) !== level.colors * CAPACITY) return false;
  if (
    !Array.isArray(history) ||
    !history.every(
      h => validTubes(h, level.colors) && h.length === tubes.length,
    )
  ) {
    return false;
  }
  return true;
}

// progress = {
//   levelNumber,                       the level being played
//   themeKey,                          see themes.js
//   board: { level, tubes, history },  the level in progress, or null
//   stars: { [levelNumber]: 1..3 },    best stars won per level
//   unlocked,                          highest level the player may pick
//   settings: { sound, vibration, hints, reminders },  true = on
//   coins,                             see coins.js
//   owned: ['car:bolt', …],            extras bought with coins (shop.js)
//   blockfit: {
//     best, game,                      endless mode: best score; round in progress or null
//     levels: { stars, unlocked },     level mode: best stars per level; highest open level
//     levelGame,                       the level round in progress, or null
//     rules,                           the scoring rules these were made with
//   }
//   tileslide: {
//     levels: { stars, unlocked },     best stars per level; highest open level
//     round: { level, tiles, moves },  the level in progress, or null
//   }
//   merge: {
//     levels: { stars, unlocked },     best stars per level; highest open level
//     round: { level, grid, moves },   the level in progress, or null
//   }
//   sudoku: {
//     levels: { stars, unlocked },     best stars per level; highest open level
//     round: { level, cells, notes, mistakes }, the level in progress, or null
//   }
//   crossword: {
//     levels: { stars, unlocked },     best stars per level; highest open level
//     round: { level, cells, mistakes }, the level in progress, or null
//   }
//   wordsearch: {
//     levels: { stars, unlocked },     best stars per level; highest open level
//     round: { level, found, mistakes, hints }, the level in progress, or null
//   }
//   timetwin: {
//     levels: { stars, unlocked },     best stars per level; highest open level
//     round: { level, ghosts, path },  the level in progress, or null
//   }
//   scale: {
//     levels: { stars, unlocked },     best stars per level; highest open level
//     round: { level, placed, tries }, the level in progress, or null
//   }
//   space: { levels: { stars, unlocked } }  (an action game: no level is saved halfway)
//   ghostmaze: { levels: { stars, unlocked } }  (the same)
//   dots: { size, game, wins: [p1, p2, p3], draws,   (2 or 3 on one phone)
//           mode: '2p' | '3p' | 'cpu', level, vsCpu: { easy: [won, lost, draws], … } }
//   ludo: { seats: ['human'|'cpu'|null ×4], game, played, won }  (Board Race)
//   bubble: { levels: { stars, unlocked } }  (no level is saved halfway)
//   memory: { levels, round: { level, deck, matched, open, mistakes } | null }
//   snake: { levels: { stars, unlocked } }  (an action game)
//   pop: { levels: { stars, unlocked } }  (Number Pop: an action game too)
//   dressup: { levels: { stars, unlocked }, gender: 'girl' | 'boy' }
//   rulesSeen: ['pixel', …],         games whose How to play popup was closed
//   pixel: {
//     levels: { stars, unlocked },     best stars per level; highest open level
//     round: { level, cells, mistakes }, the level in progress, or null
//   }
//   daily: {
//     streak, best, lastWonDate,       see daily.js
//     board,                           today's puzzle in progress, or null
//     stars,                           best stars on today's puzzle (0 = not won)
//     solved,                          how many days' puzzles have been won
//   }
// }
export function encodeProgress(progress) {
  return JSON.stringify({ version: PROGRESS_VERSION, ...progress });
}

const DATE_KEY = /^\d{4}-\d{2}-\d{2}$/;

function decodeVisit(v) {
  if (!DATE_KEY.test(v?.lastDate) || !isInt(v.streak, 1))
    return { streak: 0, best: 0, lastDate: null };
  return {
    streak: v.streak,
    best: Math.max(v.streak, isInt(v.best, 0) ? v.best : 0),
    lastDate: v.lastDate,
  };
}

function decodeDaily(d) {
  const daily = {
    streak: 0,
    best: 0,
    lastWonDate: null,
    board: null,
    stars: 0,
    solved: 0,
  };
  if (!d || typeof d !== 'object') return daily;
  if (typeof d.lastWonDate === 'string' && DATE_KEY.test(d.lastWonDate))
    daily.lastWonDate = d.lastWonDate;
  if (daily.lastWonDate && isInt(d.streak, 1)) daily.streak = d.streak;
  daily.best = Math.max(daily.streak, isInt(d.best, 0) ? d.best : 0);
  if (
    validBoard(d.board) &&
    d.board.level.daily &&
    DATE_KEY.test(d.board.level.key)
  )
    daily.board = d.board;
  if (isInt(d.stars, 0) && d.stars <= 3) daily.stars = d.stars;
  if (isInt(d.solved, 0)) daily.solved = d.solved;
  return daily;
}

// Block Fit level stars ({ [level]: 1..3 }) and the highest open level.
function decodeLevels(l) {
  const stars = {};
  if (l?.stars && typeof l.stars === 'object') {
    for (const [k, v] of Object.entries(l.stars))
      if (isInt(Number(k), 1) && isInt(v, 1) && v <= 3) stars[Number(k)] = v;
  }
  const unlocked = Math.max(
    isInt(l?.unlocked, 1) ? l.unlocked : 1,
    ...Object.keys(stars).map(n => Number(n) + 1),
  );
  return { stars, unlocked };
}

// Returns the saved progress, or null if there is none or it is damaged.
// A damaged board alone is dropped and the level number is kept.
// Board Race: who plays each color, the game in progress and results.
function decodeLudo(d) {
  const count = x => (Number.isInteger(x) && x >= 0 ? x : 0);
  const seatsOk =
    Array.isArray(d?.seats) &&
    d.seats.length === 4 &&
    d.seats.every(s => s === null || s === 'human' || s === 'cpu') &&
    d.seats.filter(Boolean).length >= 2;
  return {
    seats: seatsOk ? d.seats : ['human', null, 'cpu', null],
    game: validLudo(d?.game) ? d.game : null,
    played: count(d?.played),
    won: count(d?.won),
  };
}

// Dots and Boxes: board size, the game in progress, and games won.
function decodeDots(d) {
  const count = x => (Number.isInteger(x) && x >= 0 ? x : 0);
  return {
    size: [3, 4, 5].includes(d?.size) ? d.size : 4,
    game: validDots(d?.game) ? d.game : null,
    wins: [0, 1, 2].map(i => count(d?.wins?.[i])),
    draws: count(d?.draws),
    mode: ['3p', 'cpu'].includes(d?.mode) ? d.mode : '2p',
    level: ['easy', 'medium', 'hard'].includes(d?.level) ? d.level : 'easy',
    vsCpu: Object.fromEntries(
      ['easy', 'medium', 'hard'].map(k => [
        k,
        [0, 1, 2].map(i => count(d?.vsCpu?.[k]?.[i])),
      ]),
    ),
  };
}

// Chess: who plays, the game in progress and results.
function decodeChess(d) {
  const count = x => (Number.isInteger(x) && x >= 0 ? x : 0);
  return {
    game: validChess(d?.game) ? d.game : null,
    mode: d?.mode === '2p' ? '2p' : 'cpu',
    level: ['easy', 'medium', 'hard'].includes(d?.level) ? d.level : 'easy',
    wins: [0, 1].map(i => count(d?.wins?.[i])),
    draws: count(d?.draws),
    vsCpu: Object.fromEntries(
      ['easy', 'medium', 'hard'].map(k => [
        k,
        [0, 1, 2].map(i => count(d?.vsCpu?.[k]?.[i])),
      ]),
    ),
  };
}

export function decodeProgress(text) {
  if (!text) return null;
  let data;
  try {
    data = JSON.parse(text);
  } catch {
    return null;
  }
  if (!data || data.version !== PROGRESS_VERSION || !isInt(data.levelNumber, 1))
    return null;
  const board =
    validBoard(data.board) &&
    !data.board.level.daily &&
    data.board.level.levelNumber === data.levelNumber
      ? data.board
      : null;
  const stars = {};
  if (data.stars && typeof data.stars === 'object') {
    for (const [k, v] of Object.entries(data.stars)) {
      if (isInt(Number(k), 1) && isInt(v, 1) && v <= 3) stars[Number(k)] = v;
    }
  }
  // Every won level opens the next one, so `unlocked` can never be lower than that.
  const unlocked = Math.max(
    isInt(data.unlocked, 1) ? data.unlocked : 1,
    data.levelNumber,
    ...Object.keys(stars).map(n => Number(n) + 1),
  );
  // Saves from before the shop keep the themes their stars had opened.
  const owned = Array.isArray(data.owned)
    ? validOwned(data.owned)
    : validOwned(
        Object.keys(THEME_UNLOCKS)
          .filter(k => totalStars(stars) >= THEME_UNLOCKS[k])
          .map(k => `theme:${k}`),
      );
  // A theme the player doesn't own (or that doesn't exist) falls back to Ocean.
  const themeKey =
    Object.prototype.hasOwnProperty.call(THEME_UNLOCKS, data.themeKey) &&
    owns(owned, 'theme', data.themeKey)
      ? data.themeKey
      : 'ocean';
  const settings = {
    sound: data.settings?.sound !== false,
    vibration: data.settings?.vibration !== false,
    hints: data.settings?.hints !== false,
    reminders: data.settings?.reminders !== false,
  };
  // Saves from before coins existed start with the new-player amount.
  const coins = isInt(data.coins, 0) ? data.coins : START_COINS;
  const bf = data.blockfit;
  const current = Number.isInteger(bf?.rules) && bf.rules >= 2;
  const game = validGame(bf?.game) ? bf.game : null;
  const blockfit = {
    best: current && isInt(bf.best, 0) ? bf.best : 0,
    // A game from older rules keeps its board but starts its score again.
    game: game && !current ? { ...game, score: 0 } : game,
    levels: decodeLevels(bf?.levels),
    levelGame: null,
    rules: BLOCKFIT_RULES,
  };
  // A level round is kept only for a level the player has opened.
  const lg = bf?.levelGame;
  if (
    validGame(lg) &&
    isInt(lg.level, 1) &&
    lg.level <= blockfit.levels.unlocked
  )
    blockfit.levelGame = lg;
  if (blockfit.game && blockfit.game.level) blockfit.game = null; // the endless slot holds level 0 only
  // A saved level game is kept only for a level the player has opened; that
  // is checked first, so a damaged save can't make the app build a huge level.
  const ts = data.tileslide;
  const tsLevels = decodeLevels(ts?.levels);
  const tileslide = {
    levels: tsLevels,
    round:
      ts?.round?.level <= tsLevels.unlocked && validRound(ts.round)
        ? ts.round
        : null,
  };
  const mg = data.merge;
  const mergeLevels = decodeLevels(mg?.levels);
  const merge = {
    levels: mergeLevels,
    round:
      mg?.round?.level <= mergeLevels.unlocked && validMergeRound(mg.round)
        ? mg.round
        : null,
  };
  const px = data.pixel;
  const pixelLevels = decodeLevels(px?.levels);
  const pixel = {
    levels: pixelLevels,
    round:
      px?.round?.level <= pixelLevels.unlocked && validPixelRound(px.round)
        ? px.round
        : null,
  };
  const sd = data.sudoku;
  const sudokuLevels = decodeLevels(sd?.levels);
  const sudoku = {
    levels: sudokuLevels,
    round:
      sd?.round?.level <= sudokuLevels.unlocked && validSudokuRound(sd.round)
        ? sd.round
        : null,
  };
  const cw = data.crossword;
  const crosswordLevels = decodeLevels(cw?.levels);
  const crossword = {
    levels: crosswordLevels,
    round:
      cw?.round?.level <= crosswordLevels.unlocked &&
      validCrosswordRound(cw.round)
        ? cw.round
        : null,
  };
  const ws = data.wordsearch;
  const wordsearchLevels = decodeLevels(ws?.levels);
  const wordsearch = {
    levels: wordsearchLevels,
    round:
      ws?.round?.level <= wordsearchLevels.unlocked &&
      validWordSearchRound(ws.round)
        ? ws.round
        : null,
  };
  const tt = data.timetwin;
  const timetwinLevels = decodeLevels(tt?.levels);
  const timetwin = {
    levels: timetwinLevels,
    round:
      tt?.round?.level <= timetwinLevels.unlocked &&
      validTimeTwinRound(tt.round)
        ? tt.round
        : null,
  };
  const sc = data.scale;
  const scaleLevels = decodeLevels(sc?.levels);
  const scale = {
    levels: scaleLevels,
    round:
      sc?.round?.level <= scaleLevels.unlocked && validScaleRound(sc.round)
        ? sc.round
        : null,
  };
  const mm = data.memory;
  const memoryLevels = decodeLevels(mm?.levels);
  const memory = {
    levels: memoryLevels,
    round:
      mm?.round?.level <= memoryLevels.unlocked && validMemoryRound(mm.round)
        ? mm.round
        : null,
  };
  return {
    levelNumber: data.levelNumber,
    themeKey,
    board,
    stars,
    unlocked,
    settings,
    coins,
    gems: isInt(data.gems, 0) ? data.gems : 0,
    turboShop: isInt(data.turboShop?.claimedAt, 1)
      ? { claimedAt: data.turboShop.claimedAt }
      : {},
    owned,
    daily: decodeDaily(data.daily),
    visit: decodeVisit(data.visit),
    playerName:
      typeof data.playerName === 'string' ? data.playerName.slice(0, 14) : '',
    claimed: Array.isArray(data.claimed)
      ? data.claimed.filter(id => typeof id === 'string')
      : [],
    blockfit,
    tileslide,
    merge,
    pixel,
    sudoku,
    crossword,
    wordsearch,
    timetwin,
    scale,
    space: { levels: decodeLevels(data.space?.levels) },
    ghostmaze: { levels: decodeLevels(data.ghostmaze?.levels) },
    pop: { levels: decodeLevels(data.pop?.levels) },
    snake: { levels: decodeLevels(data.snake?.levels) },
    memory,
    bubble: { levels: decodeLevels(data.bubble?.levels) },
    ludo: decodeLudo(data.ludo),
    dots: decodeDots(data.dots),
    chess: decodeChess(data.chess),
    dressup: {
      levels: decodeLevels(data.dressup?.levels),
      gender: data.dressup?.gender === 'boy' ? 'boy' : 'girl',
    },
    rulesSeen: Array.isArray(data.rulesSeen)
      ? data.rulesSeen.filter(k => typeof k === 'string')
      : [],
    askedReminders: data.askedReminders === true,
  };
}
