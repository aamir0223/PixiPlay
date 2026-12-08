// The first screen of a level game: title, coins, settings and the level grid.
import React, { useCallback, useEffect, useState } from 'react';
import {
  BackHandler,
  Modal,
  Pressable,
  ScrollView,
  StatusBar,
  StyleSheet,
  View,
  useWindowDimensions,
} from 'react-native';
import { Text } from './text';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { totalStars } from './themes';
import {
  FreeCoinsButton,
  prepareInterstitial,
  showInterstitialThen,
} from './ads';
import {
  Background,
  Button,
  CoinPill,
  LevelGrid,
  SettingsPanel,
  THEMES,
  shared,
} from './ui';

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
        style={({ pressed }) => [
          styles.howToButton,
          { backgroundColor: theme.button, opacity: pressed ? 0.7 : 1 },
        ]}
      >
        <Text style={[styles.howToTitle, { color: theme.text }]}>
          How to play
        </Text>
      </Pressable>
      <Modal
        visible={open}
        transparent
        animationType="fade"
        onRequestClose={close}
        statusBarTranslucent
      >
        <View style={shared.overlay}>
          <View
            style={[
              shared.card,
              styles.rulesCard,
              { backgroundColor: theme.button },
            ]}
          >
            <Text style={[styles.rulesTitle, { color: theme.text }]}>
              How to play
            </Text>
            <Text style={[styles.rulesGame, { color: theme.muted }]}>
              {title}
            </Text>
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
                  <View key={i} style={styles.example}>
                    {rule}
                  </View>
                ),
              )}
            </ScrollView>
            <Pressable
              onPress={close}
              accessibilityRole="button"
              accessibilityLabel="Got it"
              style={[
                shared.button,
                styles.gotIt,
                { backgroundColor: theme.colors[0] },
              ]}
            >
              <Text style={[shared.buttonText, styles.darkText]}>Got it!</Text>
            </Pressable>
          </View>
        </View>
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
  const { width, height } = useWindowDimensions();
  const insets = useSafeAreaInsets();
  const theme = THEMES[progress.themeKey];
  const [showSettings, setShowSettings] = useState(false);
  return (
    <View
      style={[
        shared.root,
        { paddingTop: insets.top, paddingBottom: insets.bottom },
      ]}
    >
      <StatusBar
        barStyle="light-content"
        translucent
        backgroundColor="transparent"
      />
      <Background themeKey={progress.themeKey} width={width} height={height} />
      <View style={shared.header}>
        <View style={styles.headerText}>
          <Pressable
            onPress={onHome}
            accessibilityRole="button"
            accessibilityLabel="Home"
            hitSlop={8}
          >
            <Text
              numberOfLines={1}
              adjustsFontSizeToFit
              style={[shared.title, { color: theme.text }]}
            >
              ‹ {title}
            </Text>
          </Pressable>
          <Text style={[shared.sub, { color: theme.muted }]}>{subtitle}</Text>
        </View>
        <View style={shared.headerButtons}>
          <CoinPill coins={progress.coins} theme={theme} />
          <Button
            icon="settings"
            accessibilityLabel="Settings"
            theme={theme}
            onPress={() => setShowSettings(true)}
            small
          />
        </View>
      </View>
      <ScrollView style={styles.scroll}>
        <FreeCoinsButton setProgress={setProgress} theme={theme} />
        {rules && (
          <HowToPlay
            gameKey={gameKey}
            title={title}
            rules={rules}
            progress={progress}
            setProgress={setProgress}
          />
        )}
        <Text style={[styles.levelsTitle, { color: theme.text }]}>
          Levels{'  ·  '}★ {totalStars(levels.stars)}
        </Text>
        <LevelGrid
          stars={levels.stars}
          unlocked={levels.unlocked}
          current={current}
          theme={theme}
          onPick={onPlay}
        />
      </ScrollView>
      {showSettings && (
        <SettingsPanel
          progress={progress}
          onChange={change => setProgress(p => ({ ...p, ...change }))}
          onClose={() => setShowSettings(false)}
        />
      )}
    </View>
  );
}

// Which level is being played (null = the menu), and Android's back button
// going from a level back to the menu.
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
      setPlayingNow(null);
      return true;
    });
    return () => sub.remove();
  }, [playing]);
  return [playing, setPlaying];
}

const styles = StyleSheet.create({
  howToButton: {
    marginHorizontal: 20,
    marginBottom: 16,
    borderRadius: 14,
    paddingVertical: 12,
    alignItems: 'center',
  },
  howToTitle: { fontSize: 16, fontWeight: '800' },
  rulesCard: {
    width: '88%',
    maxWidth: 380,
    maxHeight: '80%',
    alignItems: 'stretch',
    padding: 22,
  },
  rulesTitle: { fontSize: 26, fontWeight: '800', textAlign: 'center' },
  rulesGame: { fontSize: 14, textAlign: 'center', marginBottom: 14 },
  rulesScroll: { flexGrow: 0 },
  rule: { flexDirection: 'row', gap: 10, paddingBottom: 12 },
  ruleIcon: { fontSize: 17, width: 26, textAlign: 'center' },
  ruleText: { flex: 1, fontSize: 15, lineHeight: 21 },
  gotIt: { marginTop: 8 },
  example: { alignItems: 'center', paddingBottom: 14 },
  darkText: { color: '#1a1030' },
  headerText: { flexShrink: 1 },
  scroll: { width: '100%', maxWidth: 420, marginTop: 20 },
  levelsTitle: {
    fontSize: 18,
    fontWeight: '800',
    marginTop: 4,
    marginBottom: 12,
    marginHorizontal: 20,
  },
});
