// The settings page, shown over the whole screen: sound, vibration, theme and
// hints. The back arrow (or the phone's back button) closes it.
import React, { useEffect, useState } from 'react';
import {
  Alert,
  BackHandler,
  Image,
  Pressable,
  ScrollView,
  StyleSheet,
  Switch,
  View,
  useWindowDimensions,
} from 'react-native';
import { allowReminders } from './reminders';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { Text } from './text';
import { Icon } from './icons';
import { Background, THEMES } from './ui';
import { LogoMark } from './brand';
import { THEME_UNLOCKS } from './themes';
import { PRICES, buy, owns } from './shop';
import { APP_VERSION } from './version';
import { NAVY } from './premium';
import { skinned } from './skin';

const PICTURE = {
  space: require('./art/themeSpace.png'),
  ocean: require('./art/themeOcean.png'),
  forest: require('./art/themeForest.png'),
  candy: require('./art/themeCandy.png'),
  sunset: require('./art/themeSunset.png'),
  winter: require('./art/themeWinter.png'),
  galaxy: require('./art/themeGalaxy.png'),
  neon: require('./art/themeNeon.png'),
  desert: require('./art/themeDesert.png'),
  volcano: require('./art/themeVolcano.png'),
  jungle: require('./art/themeJungle.png'),
  aurora: require('./art/themeAurora.png'),
};
const HERO = require('./art/settingsHeroBadge.png');
const COINS = require('./art/setCoins.png');

function Heading({ picture, title, line, side }) {
  return (
    <View style={styles.heading}>
      <Image source={picture} style={styles.headingPicture} />
      <View style={styles.flex}>
        <Text style={styles.headingTitle}>{title}</Text>
        {line && <Text style={styles.headingLine}>{line}</Text>}
      </View>
      {side && <Text style={styles.side}>{side}</Text>}
    </View>
  );
}

function Row({ picture, label, line, value, onChange }) {
  return (
    <View style={styles.row}>
      {picture ? (
        <Image source={picture} style={styles.rowPicture} />
      ) : (
        <Text style={styles.rowEmoji}>🔔</Text>
      )}
      <View style={styles.flex}>
        <Text style={styles.rowLabel}>{label}</Text>
        <Text style={styles.rowLine}>{line}</Text>
      </View>
      <Switch
        value={value}
        onValueChange={onChange}
        accessibilityLabel={label}
        trackColor={{ false: '#453a7a', true: NAVY.gold }}
        thumbColor="#ffffff"
        style={styles.switch}
      />
    </View>
  );
}

export function SettingsPanel({ progress, onChange, onClose }) {
  const { width, height } = useWindowDimensions();
  const insets = useSafeAreaInsets();
  const { settings } = progress;
  const set = change => onChange({ settings: { ...settings, ...change } });
  const setReminders = async on => {
    if (on && !(await allowReminders())) {
      Alert.alert(
        'Notifications are off',
        "Allow notifications for PixiPlay in your phone's settings first.",
      );
      return;
    }
    set({ reminders: on });
  };
  // a locked theme asks for a second tap before coins are spent
  const [asking, setAsking] = useState(null);
  const pickTheme = key => {
    if (owns(progress.owned, 'theme', key)) return onChange({ themeKey: key });
    if (progress.coins < PRICES.theme[key] || asking !== key) {
      return setAsking(key);
    }
    const bought = buy(progress, 'theme', key);
    setAsking(null);
    onChange({ coins: bought.coins, owned: bought.owned, themeKey: key });
  };
  useEffect(() => {
    const sub = BackHandler.addEventListener('hardwareBackPress', () => {
      onClose();
      return true;
    });
    return () => sub.remove();
  }, [onClose]);

  const column = Math.min(width, 420);
  const card = Math.floor((column - 24 - 2 * 8) / 3);
  const themes = Object.keys(THEME_UNLOCKS);

  return (
    <View
      style={[
        styles.page,
        { paddingTop: insets.top, paddingBottom: insets.bottom },
      ]}
    >
      <Background themeKey={progress.themeKey} width={width} height={height} />
      <ScrollView style={styles.scroll} contentContainerStyle={styles.content}>
        <View style={[styles.column, { width: column }]}>
          <View style={styles.head}>
            <Image source={HERO} style={styles.hero} />
            <Pressable
              onPress={onClose}
              accessibilityRole="button"
              accessibilityLabel="Close settings"
              hitSlop={10}
              style={({ pressed }) => [styles.back, pressed && styles.pressed]}
            >
              <Icon name="back" size={20} />
            </Pressable>
            <View style={styles.flex}>
              <Text style={styles.title}>Settings</Text>
              <Text style={styles.subtitle}>
                Customize your game experience
              </Text>
            </View>
          </View>

          <Heading
            picture={require('./art/headSound.png')}
            title="Sound & Feel"
          />
          <View style={styles.box}>
            <Row
              picture={require('./art/setSound.png')}
              label="Sound"
              line="Game audio and effects"
              value={settings.sound}
              onChange={v => set({ sound: v })}
            />
            <View style={styles.divider} />
            <Row
              picture={require('./art/setVibrate.png')}
              label="Vibration"
              line="Vibration for actions and events"
              value={settings.vibration}
              onChange={v => set({ vibration: v })}
            />
          </View>

          <Heading
            picture={require('./art/headTheme.png')}
            title="Theme"
            line="Choose a theme for your game world"
            side={`${themes.length} themes`}
          />
          <View style={styles.grid}>
            {themes.map(key => {
              const t = THEMES[key];
              const open = owns(progress.owned, 'theme', key);
              const on = progress.themeKey === key;
              return (
                <Pressable
                  key={key}
                  onPress={() => pickTheme(key)}
                  accessibilityRole="button"
                  accessibilityLabel={
                    open
                      ? t.name
                      : `${t.name}, locked, costs ${PRICES.theme[key]} coins`
                  }
                  accessibilityState={{ selected: on }}
                  style={({ pressed }) => [
                    styles.card,
                    { width: card, backgroundColor: t.bgBottom },
                    on && styles.cardOn,
                    pressed && styles.pressed,
                  ]}
                >
                  <View>
                    <Image source={PICTURE[key]} style={styles.picture} />
                    {!open && (
                      <View style={styles.price}>
                        <Text style={styles.priceText}>
                          🔒 {PRICES.theme[key]} 🪙
                        </Text>
                      </View>
                    )}
                  </View>
                  <View style={styles.cardFoot}>
                    <Text style={styles.cardName} numberOfLines={1}>
                      {t.name}
                    </Text>
                    <View style={styles.dots}>
                      {t.colors.slice(0, 4).map(c => (
                        <View
                          key={c}
                          style={[styles.dot, { backgroundColor: c }]}
                        />
                      ))}
                    </View>
                  </View>
                  {on && (
                    <View style={styles.tick}>
                      <Icon name="check" size={12} color="#ffffff" />
                    </View>
                  )}
                </Pressable>
              );
            })}
          </View>

          <View style={[styles.box, styles.coinBar]}>
            <Image source={COINS} style={styles.coins} />
            <Text style={styles.have}>You have {progress.coins} 🪙</Text>
            <View style={styles.rule} />
            <Text style={styles.hint}>
              {!asking
                ? 'Tap a locked theme to buy it.'
                : progress.coins < PRICES.theme[asking]
                ? `You need ${PRICES.theme[asking]} 🪙 for ${THEMES[asking].name}. You have ${progress.coins}.`
                : `Tap ${THEMES[asking].name} again to buy it for ${PRICES.theme[asking]} 🪙.`}
            </Text>
          </View>

          <Heading
            picture={require('./art/headGames.png')}
            title="Game Preferences"
          />
          <View style={styles.box}>
            <Row
              picture={require('./art/setHints.png')}
              label="Show Hints"
              line="Hint buttons and tips during gameplay"
              value={settings.hints !== false}
              onChange={v => set({ hints: v })}
            />
            <View style={styles.divider} />
            <Row
              label="Daily Reminder"
              line="One friendly reminder at 5 pm"
              value={settings.reminders !== false}
              onChange={setReminders}
            />
          </View>

          <Heading picture={require('./art/headAbout.png')} title="About" />
          <View style={[styles.box, styles.about]}>
            <View style={styles.aboutRow}>
              <LogoMark size={34} />
              <Text style={styles.brand}>
                Pixi<Text style={styles.brandGold}>Play</Text>
              </Text>
              <Text style={styles.version}>Version {APP_VERSION}</Text>
            </View>
            <Text style={styles.rowLine}>
              Your progress is saved only on this device.
            </Text>
          </View>
        </View>
      </ScrollView>
    </View>
  );
}

const styles = skinned(
  StyleSheet.create({
    page: { ...StyleSheet.absoluteFill, zIndex: 20, elevation: 20 },
    flex: { flex: 1 },
    pressed: { opacity: 0.75 },
    scroll: { flex: 1 },
    content: { alignItems: 'center', paddingBottom: 20 },
    column: { paddingHorizontal: 12 },
    head: {
      flexDirection: 'row',
      alignItems: 'center',
      gap: 12,
      minHeight: 82,
    },
    hero: {
      position: 'absolute',
      right: 0,
      bottom: -2,
      width: 80,
      height: 80,
    },
    back: {
      width: 40,
      height: 40,
      borderRadius: 20,
      borderWidth: 2,
      borderColor: NAVY.secondary,
      backgroundColor: NAVY.card,
      alignItems: 'center',
      justifyContent: 'center',
    },
    title: { color: '#ffffff', fontSize: 28, fontWeight: '800' },
    subtitle: { color: NAVY.soft, fontSize: 11 },
    heading: {
      flexDirection: 'row',
      alignItems: 'center',
      gap: 10,
      marginTop: 12,
      marginBottom: 6,
    },
    headingPicture: { width: 26, height: 24, resizeMode: 'contain' },
    headingTitle: { color: '#ffffff', fontSize: 17, fontWeight: '800' },
    headingLine: { color: NAVY.soft, fontSize: 11 },
    side: { color: NAVY.lilac, fontSize: 12, fontWeight: '800' },
    box: {
      borderRadius: 18,
      borderWidth: 2,
      borderColor: '#5b2fd0',
      backgroundColor: 'rgba(36,20,96,0.95)',
      paddingHorizontal: 14,
    },
    divider: { height: 1.5, backgroundColor: '#4b34a6' },
    row: {
      flexDirection: 'row',
      alignItems: 'center',
      gap: 12,
      paddingVertical: 8,
    },
    rowEmoji: { width: 40, fontSize: 28, textAlign: 'center' },
    rowPicture: { width: 42, height: 34, resizeMode: 'contain' },
    rowLabel: { color: '#ffffff', fontSize: 14, fontWeight: '800' },
    rowLine: { color: NAVY.soft, fontSize: 11 },
    switch: { transform: [{ scale: 1.15 }] },
    grid: { flexDirection: 'row', flexWrap: 'wrap', gap: 8 },
    card: {
      borderRadius: 14,
      borderWidth: 2,
      borderColor: 'rgba(200,180,255,0.35)',
      overflow: 'hidden',
    },
    cardOn: { borderColor: '#ffffff', borderWidth: 3 },
    picture: { width: '100%', height: undefined, aspectRatio: 244 / 100 },
    price: {
      position: 'absolute',
      right: 3,
      bottom: 3,
      paddingHorizontal: 6,
      borderRadius: 10,
      borderWidth: 1,
      borderColor: '#ffffff',
      backgroundColor: 'rgba(24,12,70,0.95)',
    },
    priceText: { color: '#ffffff', fontSize: 10, fontWeight: '800' },
    cardFoot: {
      flexDirection: 'row',
      alignItems: 'center',
      justifyContent: 'space-between',
      paddingHorizontal: 6,
      paddingVertical: 3,
    },
    cardName: {
      flexShrink: 1,
      color: '#ffffff',
      fontSize: 11.5,
      fontWeight: '800',
    },
    dots: { flexDirection: 'row', gap: 2 },
    dot: { width: 8, height: 8, borderRadius: 4 },
    tick: {
      position: 'absolute',
      top: 3,
      right: 3,
      width: 22,
      height: 22,
      borderRadius: 11,
      borderWidth: 2,
      borderColor: '#ffffff',
      backgroundColor: NAVY.accent,
      alignItems: 'center',
      justifyContent: 'center',
    },
    coinBar: {
      flexDirection: 'row',
      alignItems: 'center',
      gap: 8,
      marginTop: 10,
      paddingVertical: 8,
    },
    coins: { width: 34, height: 25 },
    have: { color: '#ffffff', fontSize: 12.5, fontWeight: '800' },
    rule: { width: 1.5, height: 22, backgroundColor: '#6f4fd0' },
    hint: { flex: 1, color: NAVY.soft, fontSize: 11 },
    about: { paddingVertical: 10, gap: 4 },
    aboutRow: { flexDirection: 'row', alignItems: 'center', gap: 8 },
    brand: { flex: 1, color: '#ffffff', fontSize: 20, fontWeight: '800' },
    brandGold: { color: NAVY.gold },
    version: { color: NAVY.soft, fontSize: 12 },
  }),
);
