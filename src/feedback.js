// Sounds and vibration for game events. Every call is safe: if sound or
// vibration is unavailable, the game just carries on silently.
import { Vibration } from 'react-native';

// Files live in android/app/src/main/res/raw (made by tools/make_sounds.py).
const NAMES = ['pour', 'pop', 'win', 'wrong', 'dice', 'hop', 'caught', 'laser'];
const sounds = {};

// Player settings; changed from the Settings panel.
const options = { sound: true, vibration: true };
export function setFeedbackOptions({ sound, vibration }) {
  options.sound = sound !== false;
  options.vibration = vibration !== false;
}

try {
  // Loaded here, not with import, so a missing sound module can't stop the game.
  const Sound = require('react-native-sound').default;
  // 'Playback' uses the media volume on Android ('Ambient' would use the
  // notification volume and go quiet in silent mode). `true` = play alongside
  // the player's music instead of pausing it.
  Sound.setCategory('Playback', true);
  for (const name of NAMES) {
    const s = new Sound(`${name}.wav`, Sound.MAIN_BUNDLE, error => {
      if (!error) sounds[name] = s;
    });
  }
} catch {
  // No sound support (for example in tests): stay silent.
}

function play(name, volume = 1) {
  const s = sounds[name];
  if (!s || !options.sound) return;
  try {
    s.stop(() => {
      s.setVolume(volume);
      s.play();
    });
  } catch {}
}

function buzz(pattern) {
  if (!options.vibration) return;
  try {
    Vibration.vibrate(pattern);
  } catch {}
}

// Patterns are [wait, buzz, wait, buzz, ...] in milliseconds.
export const feedback = {
  pour: () => {
    play('pour', 0.7);
    buzz(12);
  },
  bottleDone: () => {
    play('pop');
    buzz([0, 25, 50, 25]);
  },
  wrong: () => {
    play('wrong', 0.6);
    buzz([0, 40, 60, 40]);
  },
  laser: () => {
    play('laser', 0.6);
    buzz(10);
  },
  dice: () => {
    play('dice');
    buzz([0, 15, 60, 15, 80, 15]);
  },
  hop: () => {
    play('hop');
    buzz(8);
  },
  caught: () => {
    play('caught');
    buzz([0, 50, 60, 90]);
  },
  win: () => {
    play('win');
    buzz([0, 60, 90, 60, 90, 140]);
  },
};
