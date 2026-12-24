// The first screen of a level game: title, coins, settings and the level grid.
import React, { useCallback, useEffect, useState, useRef } from 'react';
import {
  BackHandler,
  Image,
  Modal,
  Pressable,
  ScrollView,
  StyleSheet,
  View,
} from 'react-native';
import { Text } from './text';
import { NAVY } from './premium';
import { prepareInterstitial, showInterstitialThen } from './ads';
import { THEMES, Popup } from './ui';
import LevelScreen from './LevelScreen';
import { Icon } from './designIcons';
import { PICTURE_FOR } from './pictures';
import { skinned } from './skin';

// Cut from the popup's design.
const RIBBON = require('./art/howRibbon.png');

// "How to play": a button that opens the rules in a popup, one short line
// each. The popup opens by itself the first time a game is opened; after it
// is closed the game's key is saved in progress.rulesSeen.
export function HowToPlay({ gameKey, title, rules, progress, setProgress }) {
  const theme = THEMES[progress.themeKey];
  const [open, setOpen] = useState(
    () => !(progress.rulesSeen ?? []).includes(gameKey),
  );
  const close = () => {
    setOpen(false);
    setProgress(p =>
      (p.rulesSeen ?? []).includes(gameKey)
        ? p
        : { ...p, rulesSeen: [...(p.rulesSeen ?? []), gameKey] },
    );
  };
  return (
    <>
      <Pressable
        onPress={() => setOpen(true)}
        accessibilityRole="button"
        accessibilityLabel="How to play"
        style={({ pressed }) => [styles.howToButton, pressed && styles.pressed]}
      >
        <Icon name="games" size={24} />
        <Text style={styles.howToTitle}>How to Play</Text>
        <Text style={styles.howToArrow}>›</Text>
      </Pressable>
      <Modal
        visible={open}
        transparent
        animationType="fade"
        onRequestClose={close}
        statusBarTranslucent
      >
        <Popup>
          <View style={styles.rulesWrap}>
            <View style={styles.rulesCard}>
              <View style={styles.rulesHead}>
                <Image source={PICTURE_FOR[gameKey]} style={styles.rulesArt} />
                <View style={styles.flex}>
                  <Text
                    style={styles.rulesGame}
                    numberOfLines={1}
                    adjustsFontSizeToFit
                  >
                    {title}
                  </Text>
                  <Text style={styles.rulesHint}>
                    Learn the rules and start playing!
                  </Text>
                </View>
              </View>
              <ScrollView style={styles.rulesScroll}>
                {rules.map((rule, i) =>
                  // A rule is [icon, text], or a picture (any element) showing an example.
                  Array.isArray(rule) ? (
                    <View key={i} style={styles.rule}>
                      <Text style={styles.ruleIcon}>{rule[0]}</Text>
                      <Text style={[styles.ruleText, { color: theme.text }]}>
                        {rule[1]}
                      </Text>
                    </View>
                  ) : (
                    <View key={i} style={[styles.rule, styles.example]}>
                      {rule}
                    </View>
                  ),
                )}
              </ScrollView>
              <Pressable
                onPress={close}
                accessibilityRole="button"
                accessibilityLabel="Got it"
                style={({ pressed }) => [
                  styles.gotIt,
                  pressed && styles.pressed,
                ]}
              >
                <Text style={styles.gotItText}>▶ Got it!</Text>
              </Pressable>
            </View>
            <Image
              source={RIBBON}
              style={styles.ribbon}
              accessibilityLabel="How to Play"
            />
            <Pressable
              onPress={close}
              accessibilityRole="button"
              accessibilityLabel="Close"
              hitSlop={10}
              style={({ pressed }) => [styles.close, pressed && styles.pressed]}
            >
              <Text style={styles.closeText}>✕</Text>
            </Pressable>
          </View>
        </Popup>
      </Modal>
    </>
  );
}

export function GameMenu({
  gameKey,
  title,
  subtitle,
  rules,
  levels,
  current,
  progress,
  setProgress,
  onHome,
  onPlay,
}) {
  return (
    <LevelScreen
      gameKey={gameKey}
      title={title}
      subtitle={subtitle}
      howTo={
        rules && (
          <HowToPlay
            gameKey={gameKey}
            title={title}
            rules={rules}
            progress={progress}
            setProgress={setProgress}
          />
        )
      }
      stars={levels.stars}
      unlocked={levels.unlocked}
      current={current}
      progress={progress}
      setProgress={setProgress}
      backLabel="Home"
      onBack={onHome}
      onPick={onPlay}
    />
  );
}

// Which level is being played (null = the menu), and Android's back button
// going from a level back to the menu.
// Set while a level asks before quitting; the Back button goes there first.
let backGuard = null;
export const guardedBack = leave => (backGuard ? backGuard() : leave());

// "Quit or resume?" for a level in progress. `ask` is what Back should do;
// once the level is over there is nothing to lose, so it just leaves.
export function useQuitAsk(over, leave) {
  const [asking, setAsking] = useState(false);
  const ask = () => (over ? leave() : setAsking(true));
  const resume = () => setAsking(false);
  const onBack = useRef(ask);
  onBack.current = asking && !over ? resume : ask;
  useEffect(() => {
    const guard = () => onBack.current();
    backGuard = guard;
    return () => {
      if (backGuard === guard) backGuard = null;
    };
  }, []);
  return { asking: asking && !over, ask, resume };
}

export function usePlaying() {
  const [playing, setPlayingNow] = useState(null);
  useEffect(() => {
    prepareInterstitial();
  }, []);
  // Going on to a higher level number (the "Next level" button) first gives
  // the full-screen ad a chance to show.
  const setPlaying = useCallback(
    next => {
      if (
        typeof playing === 'number' &&
        typeof next === 'number' &&
        next > playing
      )
        showInterstitialThen(() => setPlayingNow(next));
      else setPlayingNow(next);
    },
    [playing],
  );
  useEffect(() => {
    if (playing === null) return;
    const sub = BackHandler.addEventListener('hardwareBackPress', () => {
      guardedBack(() => setPlayingNow(null));
      return true;
    });
    return () => sub.remove();
  }, [playing]);
  return [playing, setPlaying];
}

const styles = skinned(
  StyleSheet.create({
    howToButton: {
      alignSelf: 'center',
      flexDirection: 'row',
      alignItems: 'center',
      gap: 10,
      marginTop: 8,
      paddingVertical: 8,
      paddingHorizontal: 26,
      borderRadius: 24,
      borderWidth: 2,
      borderColor: NAVY.secondary,
      backgroundColor: NAVY.accent,
    },
    howToTitle: { color: NAVY.gold, fontSize: 16, fontWeight: '800' },
    howToArrow: { color: NAVY.lilac, fontSize: 24, lineHeight: 26 },
    rulesWrap: {
      width: '92%',
      maxWidth: 400,
      maxHeight: '88%',
      paddingTop: 30,
    },
    rulesCard: {
      flexShrink: 1,
      paddingTop: 42,
      paddingHorizontal: 14,
      paddingBottom: 20,
      borderRadius: 30,
      borderWidth: 3,
      borderColor: NAVY.secondary,
      backgroundColor: NAVY.card,
      overflow: 'hidden',
    },
    ribbon: {
      position: 'absolute',
      top: 0,
      alignSelf: 'center',
      width: 240,
      height: 67,
    },
    close: {
      position: 'absolute',
      top: 14,
      right: -4,
      width: 36,
      height: 36,
      borderRadius: 18,
      borderWidth: 2,
      borderColor: NAVY.secondary,
      backgroundColor: NAVY.card,
      alignItems: 'center',
      justifyContent: 'center',
    },
    closeText: { color: '#ffffff', fontSize: 16, fontWeight: '800' },
    rulesHead: {
      flexDirection: 'row',
      alignItems: 'center',
      gap: 12,
      marginBottom: 12,
      paddingHorizontal: 6,
    },
    rulesArt: {
      width: 68,
      height: 56,
      borderRadius: 14,
      borderWidth: 1.5,
      borderColor: NAVY.secondary,
    },
    rulesGame: { color: '#ffffff', fontSize: 21, fontWeight: '800' },
    rulesHint: { color: NAVY.soft, fontSize: 12 },
    rulesScroll: { flexGrow: 0 },
    rule: {
      flexDirection: 'row',
      alignItems: 'center',
      gap: 10,
      marginBottom: 6,
      paddingVertical: 8,
      paddingHorizontal: 10,
      borderRadius: 14,
      borderWidth: 1,
      borderColor: NAVY.line,
      backgroundColor: 'rgba(139,92,255,0.12)',
    },
    ruleIcon: { fontSize: 22, width: 32, textAlign: 'center' },
    ruleText: { flex: 1, fontSize: 13.5, lineHeight: 18 },
    example: { justifyContent: 'center' },
    gotIt: {
      alignSelf: 'center',
      width: '72%',
      marginTop: 12,
      paddingVertical: 11,
      borderRadius: 26,
      borderBottomWidth: 4,
      borderBottomColor: '#c99a00',
      backgroundColor: NAVY.gold,
      alignItems: 'center',
    },
    gotItText: { color: NAVY.ink, fontSize: 19, fontWeight: '800' },
    flex: { flex: 1 },
    pressed: { opacity: 0.75 },
  }),
);
