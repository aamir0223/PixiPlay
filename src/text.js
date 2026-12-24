// The app's Text: every label uses the Poppins font, and a few emoji used as
// icons in strings (🪙 coin, 🔒 lock, ‹ back) are drawn as vector icons
// instead, so they look the same on every phone.
import React from 'react';
import { Animated, Text as RNText, StyleSheet, View } from 'react-native';
import { Icon } from './icons';
import { NAVY } from './premium';
import { skinned } from './skin';

export const FONT = 'Poppins';

const GLYPHS = { '🪙': 'coin', '🔒': 'lock', '‹': 'back', '⚙': 'settings' };
const SPLIT = /(🪙|🔒|⚙|‹ ?)/u;

function withIcons(children, style) {
  const flat = StyleSheet.flatten(style) || {};
  const size = flat.fontSize ?? 14;
  const color = typeof flat.color === 'string' ? flat.color : '#ffffff';
  let key = 0;
  const conv = c => {
    if (typeof c !== 'string' || !SPLIT.test(c)) return c;
    return c
      .split(SPLIT)
      .filter(Boolean)
      .map(part => {
        const name = GLYPHS[part.trim()];
        if (!name) return part;
        // In a title, "back" is a round button like the ones on the home screen.
        if (name === 'back' && size >= 18) {
          const round = Math.round(size * 1.2);
          // An outer box leaves the gap: Android ignores margins inside text.
          return (
            <View key={`i${key++}`} style={{ width: round + 8, height: round }}>
              <View
                style={[
                  styles.backRound,
                  {
                    width: round,
                    height: round,
                    borderRadius: round / 2,
                    transform: [{ translateY: round * 0.12 }],
                  },
                ]}
              >
                <Icon name={name} size={size * 0.7} color="#4a1fb0" />
              </View>
            </View>
          );
        }
        const s = name === 'back' ? size * 0.85 : size * 0.95;
        return (
          <View
            key={`i${key++}`}
            style={[styles.inline, name === 'back' && styles.back]}
          >
            <Icon name={name} size={s} color={color} />
          </View>
        );
      });
  };
  return Array.isArray(children) ? children.map(conv).flat() : conv(children);
}

export function Text({ style, children, ...rest }) {
  return (
    <RNText {...rest} style={[styles.font, style]}>
      {withIcons(children, style)}
    </RNText>
  );
}

const AnimatedRNText = Animated.Text;
export function AnimatedText({ style, ...rest }) {
  return <AnimatedRNText {...rest} style={[styles.font, style]} />;
}

const styles = skinned(
  StyleSheet.create({
    font: { fontFamily: FONT },
    inline: { paddingHorizontal: 1 },
    back: { marginRight: 4 },
    backRound: {
      alignItems: 'center',
      justifyContent: 'center',
      backgroundColor: NAVY.lilac,
    },
  }),
);
