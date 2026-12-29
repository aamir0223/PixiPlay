// Small pieces the shop screen is made of.
import React from 'react';
import { Image, Pressable, StyleSheet, View } from 'react-native';
import { Text } from '../../text';
import { styles } from './styles';

export function Button({ label, onPress, kind = 'gold', disabled, name }) {
  return (
    <Pressable
      onPress={onPress}
      disabled={disabled}
      accessibilityRole="button"
      accessibilityLabel={name ?? label}
      accessibilityState={{ disabled: !!disabled }}
      style={({ pressed }) => [
        styles.button,
        styles[kind],
        disabled && styles.off,
        pressed && styles.pressed,
      ]}
    >
      <Text style={[styles.buttonText, kind === 'gold' && styles.darkText]}>
        {label}
      </Text>
    </Pressable>
  );
}

// A sign for a thing: an emoji drawn by the phone, or for the cars a snapshot
// of the 3D model.
export function Pic({ source, style }) {
  if (typeof source !== 'string') {
    return <Image source={source} style={style} resizeMode="contain" />;
  }
  const box = StyleSheet.flatten(style) ?? {};
  const size = [box.width, box.height].filter(n => typeof n === 'number');
  const fontSize = Math.round((size.length ? Math.min(...size) : 48) * 0.75);
  return (
    <View style={[style, styles.sign]} importantForAccessibility="no">
      <Text style={{ fontSize, lineHeight: Math.round(fontSize * 1.25) }}>
        {source}
      </Text>
    </View>
  );
}

export function ImageButton({ source, name, onPress, style }) {
  return (
    <Pressable
      onPress={onPress}
      accessibilityRole="button"
      accessibilityLabel={name}
      style={({ pressed }) => [
        style ?? styles.imageButton,
        pressed && styles.pressed,
      ]}
    >
      <Pic source={source} style={styles.fill} />
    </Pressable>
  );
}

export function Card({
  title,
  tone = 'blue',
  image,
  children,
  style,
  compact,
}) {
  return (
    <View
      style={[
        styles.card,
        compact && styles.compact,
        styles[`edge_${tone}`],
        style,
      ]}
    >
      {!!title && (
        <Text style={[styles.cardTitle, compact && styles.compactTitle]}>
          {title}
        </Text>
      )}
      {!!image && (
        <Pic
          source={image}
          style={compact ? styles.smallPicture : styles.picture}
        />
      )}
      {children}
    </View>
  );
}

export function Stat({ label, value }) {
  return (
    <View style={styles.statRow}>
      <Text style={styles.statLabel}>{label}</Text>
      <View style={styles.statTrack}>
        <View
          style={[styles.statFill, { width: `${Math.round(value * 100)}%` }]}
        />
      </View>
    </View>
  );
}
