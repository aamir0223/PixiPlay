// The app: loads the player's progress, saves every change, and shows the
// home screen or one of the games. Coins, settings and themes are shared.
import React, { useEffect, useState } from 'react';
import { AppState, BackHandler, View } from 'react-native';
import {
  SafeAreaInsetsContext,
  useSafeAreaInsets,
} from 'react-native-safe-area-context';
import { HomeBanner } from './ads';
import { AD_STRIP, AdSpace } from './screen';
import { NAVY } from './premium';
import { allowReminders, syncReminders } from './reminders';
import { afterVisit } from './daily';
import { dateKey } from './logic';
import { loadProgress, saveProgress } from './storage';
import { setFeedbackOptions } from './feedback';
import { START_COINS } from './coins';
import { BLOCKFIT_RULES } from './progress';
import { THEMES } from './ui';
import { HintsContext } from './hints';
import { setSkin } from './skin';
import Home from './Home';
import ColorSort from './ColorSort';
import BlockFit from './blockfit/BlockFit';
import TileSlide from './tileslide/TileSlide';
import Merge from './merge/Merge';
import Pixel from './pixel/Pixel';
import Sudoku from './sudoku/Sudoku';
import Crossword from './crossword/Crossword';
import WordSearch from './wordsearch/WordSearch';
import TimeTwin from './timetwin/TimeTwin';
import Scale from './scale/Scale';
import Space from './space/Space';
import GhostMaze from './ghostmaze/GhostMaze';
import Pop from './pop/Pop';
import Dressup from './dressup/Dressup';
import Dots from './dots/Dots';
import Chess from './chess/Chess';
import Snake from './snake/Snake';
import Memory from './memory/Memory';
import Bubble from './bubble/Bubble';
import Ludo from './ludo/Ludo';
import Turbo from './turbo/Turbo';

const NEW_PLAYER = {
  levelNumber: 1,
  themeKey: 'ocean',
  owned: [],
  board: null,
  stars: {},
  unlocked: 1,
  settings: { sound: true, vibration: true, hints: true, reminders: true },
  coins: START_COINS,
  daily: { streak: 0, best: 0, lastWonDate: null, board: null, stars: 0 },
  visit: { streak: 0, best: 0, lastDate: null }, // days opened in a row
  blockfit: {
    best: 0,
    game: null,
    levels: { stars: {}, unlocked: 1 },
    levelGame: null,
    rules: BLOCKFIT_RULES,
  },
  tileslide: { levels: { stars: {}, unlocked: 1 }, round: null },
  merge: { levels: { stars: {}, unlocked: 1 }, round: null },
  pixel: { levels: { stars: {}, unlocked: 1 }, round: null },
  sudoku: { levels: { stars: {}, unlocked: 1 }, round: null },
  crossword: { levels: { stars: {}, unlocked: 1 }, round: null },
  wordsearch: { levels: { stars: {}, unlocked: 1 }, round: null },
  timetwin: { levels: { stars: {}, unlocked: 1 }, round: null },
  scale: { levels: { stars: {}, unlocked: 1 }, round: null },
  space: { levels: { stars: {}, unlocked: 1 } },
  ghostmaze: { levels: { stars: {}, unlocked: 1 } },
  dressup: { levels: { stars: {}, unlocked: 1 }, gender: 'girl' },
  pop: { levels: { stars: {}, unlocked: 1 } },
  snake: { levels: { stars: {}, unlocked: 1 } },
  memory: { levels: { stars: {}, unlocked: 1 }, round: null },
  bubble: { levels: { stars: {}, unlocked: 1 } },
  ludo: { seats: ['human', null, 'cpu', null], game: null, played: 0, won: 0 },
  dots: {
    size: 4,
    game: null,
    wins: [0, 0],
    draws: 0,
    mode: '2p',
    level: 'easy',
    vsCpu: { easy: [0, 0, 0], medium: [0, 0, 0], hard: [0, 0, 0] },
  },
  chess: {
    game: null,
    mode: 'cpu',
    level: 'easy',
    wins: [0, 0],
    draws: 0,
    vsCpu: { easy: [0, 0, 0], medium: [0, 0, 0], hard: [0, 0, 0] },
  },
  rulesSeen: [], // games whose How to play popup was closed
  askedReminders: false, // Android's notification question has been asked
};

export default function Main() {
  // null while progress loads from the phone.
  const [progress, setProgress] = useState(null);
  const [screen, setScreen] = useState('home'); // 'home', 'colorsort', 'blockfit', 'tileslide', 'merge', 'pixel', 'sudoku', 'crossword', 'wordsearch', 'timetwin', 'scale', 'space', 'ghostmaze', 'dressup', 'pop', 'dots', 'snake', 'memory', 'bubble', 'ludo' or 'chess'

  const [tab, setTab] = useState('home'); // the tab open on the home screen
  const insets = useSafeAreaInsets();

  useEffect(() => {
    loadProgress().then(saved => setProgress(saved || NEW_PLAYER));
  }, []);

  // Save after every change.
  useEffect(() => {
    if (progress) saveProgress(progress);
  }, [progress]);

  // Opening the app counts for the day streak, also when it was left open
  // overnight and comes back to the front.
  const loaded = !!progress;
  useEffect(() => {
    if (!loaded) return undefined;
    const count = () =>
      setProgress(p => {
        const visit = afterVisit(p.visit, dateKey());
        return visit === p.visit ? p : { ...p, visit };
      });
    count();
    const sub = AppState.addEventListener('change', state => {
      if (state === 'active') count();
    });
    return () => sub.remove();
  }, [loaded]);

  // Sound and vibration follow the player's settings.
  useEffect(() => {
    if (progress) setFeedbackOptions(progress.settings);
  }, [progress]);

  // Reminders are planned again when the daily puzzle or the switch changes,
  // and each time the app comes back to the front.
  const reminders = !!progress && progress.settings.reminders !== false;
  const daily = progress?.daily;
  useEffect(() => {
    if (!daily) return undefined;
    syncReminders(reminders, daily);
    const sub = AppState.addEventListener('change', state => {
      if (state === 'active') syncReminders(reminders, daily);
    });
    return () => sub.remove();
  }, [reminders, daily]);

  // Reminders are on to start with, so ask for permission once. A "no" turns
  // the switch in Settings off too.
  const ask = reminders && progress.askedReminders === false;
  useEffect(() => {
    if (!ask) return;
    setProgress(p => ({ ...p, askedReminders: true }));
    allowReminders().then(ok => {
      if (!ok) {
        setProgress(p => ({
          ...p,
          settings: { ...p.settings, reminders: false },
        }));
      }
    });
  }, [ask]);

  // Android's back button goes from a game to the home screen.
  useEffect(() => {
    const sub = BackHandler.addEventListener('hardwareBackPress', () => {
      if (screen === 'home') {
        if (tab === 'home') return false;
        setTab('home');
        return true;
      }
      if (screen === 'turbo') return false; // the race screen handles it
      setScreen('home');
      return true;
    });
    return () => sub.remove();
  }, [screen, tab]);

  // While developing, a code reload can add a new game while old progress is
  // still in memory: fill in any missing part before drawing.
  const missing =
    progress && Object.keys(NEW_PLAYER).some(k => !(k in progress));
  useEffect(() => {
    if (missing) setProgress(p => ({ ...NEW_PLAYER, ...p }));
  }, [missing]);

  if (!progress || missing)
    return <View style={{ flex: 1, backgroundColor: THEMES.ocean.bgTop }} />;

  setSkin(progress.themeKey);
  const screenNow = () => {
    const goHome = () => setScreen('home');
    if (screen === 'turbo')
      return (
        <Turbo progress={progress} setProgress={setProgress} onHome={goHome} />
      );
    if (screen === 'colorsort')
      return (
        <ColorSort
          progress={progress}
          setProgress={setProgress}
          onHome={goHome}
        />
      );
    if (screen === 'blockfit')
      return (
        <BlockFit
          progress={progress}
          setProgress={setProgress}
          onHome={goHome}
        />
      );
    if (screen === 'tileslide')
      return (
        <TileSlide
          progress={progress}
          setProgress={setProgress}
          onHome={goHome}
        />
      );
    if (screen === 'merge')
      return (
        <Merge progress={progress} setProgress={setProgress} onHome={goHome} />
      );
    if (screen === 'pixel')
      return (
        <Pixel progress={progress} setProgress={setProgress} onHome={goHome} />
      );
    if (screen === 'sudoku')
      return (
        <Sudoku progress={progress} setProgress={setProgress} onHome={goHome} />
      );
    if (screen === 'crossword')
      return (
        <Crossword
          progress={progress}
          setProgress={setProgress}
          onHome={goHome}
        />
      );
    if (screen === 'wordsearch')
      return (
        <WordSearch
          progress={progress}
          setProgress={setProgress}
          onHome={goHome}
        />
      );
    if (screen === 'timetwin')
      return (
        <TimeTwin
          progress={progress}
          setProgress={setProgress}
          onHome={goHome}
        />
      );
    if (screen === 'scale')
      return (
        <Scale progress={progress} setProgress={setProgress} onHome={goHome} />
      );
    if (screen === 'space')
      return (
        <Space progress={progress} setProgress={setProgress} onHome={goHome} />
      );
    if (screen === 'ghostmaze')
      return (
        <GhostMaze
          progress={progress}
          setProgress={setProgress}
          onHome={goHome}
        />
      );
    if (screen === 'ludo')
      return (
        <Ludo progress={progress} setProgress={setProgress} onHome={goHome} />
      );
    if (screen === 'bubble')
      return (
        <Bubble progress={progress} setProgress={setProgress} onHome={goHome} />
      );
    if (screen === 'memory')
      return (
        <Memory progress={progress} setProgress={setProgress} onHome={goHome} />
      );
    if (screen === 'snake')
      return (
        <Snake progress={progress} setProgress={setProgress} onHome={goHome} />
      );
    if (screen === 'dots')
      return (
        <Dots progress={progress} setProgress={setProgress} onHome={goHome} />
      );
    if (screen === 'chess')
      return (
        <Chess progress={progress} setProgress={setProgress} onHome={goHome} />
      );
    if (screen === 'pop')
      return (
        <Pop progress={progress} setProgress={setProgress} onHome={goHome} />
      );
    if (screen === 'dressup')
      return (
        <Dressup
          progress={progress}
          setProgress={setProgress}
          onHome={goHome}
        />
      );
    return (
      <Home
        progress={progress}
        setProgress={setProgress}
        onOpen={setScreen}
        tab={tab}
        onTab={setTab}
      />
    );
  };
  return (
    <HintsContext.Provider value={progress.settings.hints !== false}>
      {screen === 'home' || screen === 'turbo' ? (
        screenNow()
      ) : (
        // Every game page has a banner in its own strip underneath, so it
        // never covers the game. The strip is kept even before an ad loads,
        // so nothing jumps under the player's finger.
        <View style={{ flex: 1, backgroundColor: NAVY.deep }}>
          <AdSpace.Provider value={AD_STRIP + insets.bottom}>
            <SafeAreaInsetsContext.Provider value={{ ...insets, bottom: 0 }}>
              <View style={{ flex: 1, overflow: 'hidden' }}>{screenNow()}</View>
            </SafeAreaInsetsContext.Provider>
          </AdSpace.Provider>
          <View
            style={{
              height: AD_STRIP + insets.bottom,
              paddingBottom: insets.bottom,
              justifyContent: 'center',
            }}
          >
            <HomeBanner />
          </View>
        </View>
      )}
    </HintsContext.Provider>
  );
}
