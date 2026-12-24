// The Achievements tab, built to the design: progress card, filters and one
// card per goal with its badge and coin reward.
import React, { useState } from 'react';
import { Image, Pressable, ScrollView, StyleSheet, View } from 'react-native';
import { Text } from './text';
import { Icon } from './designIcons';
import { Icon as AppIcon } from './icons';
import { achievements, playerProgress, stats } from './achievements';
import { NAVY } from './premium';
import { skinned } from './skin';

const ASTRONAUT = require('./art/trophyHeroBadge.png');
const TROPHY = require('./art/trophy.png');
const LEVEL_BADGE = require('./art/levelBadge.png');
const BADGES = {
  trophy: require('./art/badgeTrophy.png'),
  games: require('./art/badgeGames.png'),
  target: require('./art/badgeTarget.png'),
  crown: require('./art/badgeCrown.png'),
  star: require('./art/badgeStar.png'),
};

// Filter name and its icon.
const GROUPS = [
  ['All', 'all'],
  ['Games', 'racing'],
  ['Challenges', 'target'],
  ['Milestones', 'crown'],
];

function Bar({ part, style }) {
  return (
    <View style={[styles.track, style]}>
      <View style={[styles.fill, { width: `${part * 100}%` }]} />
    </View>
  );
}

function Goal({ goal }) {
  return (
    <View style={[styles.goal, goal.done && styles.goalDone]}>
      <Image source={BADGES[goal.badge]} style={styles.badge} />
      <View style={styles.flex}>
        <Text style={styles.goalTitle}>{goal.title}</Text>
        <Text style={styles.line}>{goal.line}</Text>
        <View style={styles.barRow}>
          <Bar part={goal.value / goal.goal} style={styles.flex} />
          <Text style={styles.count}>
            {goal.value} / {goal.goal}
          </Text>
        </View>
      </View>
      <View style={styles.reward}>
        <AppIcon name="coin" size={22} />
        <Text style={styles.rewardText}>+{goal.reward}</Text>
      </View>
      {goal.done && (
        <View style={styles.tick} accessibilityLabel={`${goal.title} done`}>
          <AppIcon name="check" size={14} />
        </View>
      )}
    </View>
  );
}

export default function AchievementsPage({ progress }) {
  const [group, setGroup] = useState('All');
  const goals = achievements(progress);
  const done = goals.filter(g => g.done).length;
  return (
    <>
      <View style={styles.head}>
        <View style={styles.flex}>
          <View style={styles.titleRow}>
            <Image source={TROPHY} style={styles.trophy} />
            <Text
              style={[styles.title, styles.flex]}
              numberOfLines={1}
              adjustsFontSizeToFit
            >
              Achievements
            </Text>
          </View>
          <Text style={styles.line}>
            Complete goals, earn rewards and unlock badges!
          </Text>
        </View>
        <Image source={ASTRONAUT} style={styles.astronaut} />
      </View>

      <View style={styles.progress}>
        <View style={styles.level}>
          <Image source={LEVEL_BADGE} style={styles.levelArt} />
          <Text style={styles.levelText}>
            Level {playerProgress(stats(progress).stars).level}
          </Text>
        </View>
        <View style={styles.flex}>
          <Text style={styles.goalTitle}>Achievement Progress</Text>
          <Text style={styles.line}>
            {done} / {goals.length} Completed
          </Text>
          <View style={styles.barRow}>
            <Bar part={done / goals.length} style={styles.flex} />
            <Text style={styles.percent}>
              {Math.round((done / goals.length) * 100)}%
            </Text>
          </View>
        </View>
      </View>

      <ScrollView
        horizontal
        showsHorizontalScrollIndicator={false}
        style={styles.chipRow}
        contentContainerStyle={styles.chips}
      >
        {GROUPS.map(([name, icon]) => (
          <Pressable
            key={name}
            onPress={() => setGroup(name)}
            accessibilityRole="button"
            accessibilityLabel={`Show ${name}`}
            accessibilityState={{ selected: name === group }}
            style={[styles.chip, name === group && styles.chipOn]}
          >
            <Icon name={icon} size={18} />
            <Text style={styles.chipText}>{name}</Text>
          </Pressable>
        ))}
      </ScrollView>

      {goals
        .filter(g => group === 'All' || g.group === group)
        .map(g => (
          <Goal key={g.id} goal={g} />
        ))}
    </>
  );
}

const card = {
  width: '93%',
  maxWidth: 420,
  flexDirection: 'row',
  alignItems: 'center',
  gap: 12,
  borderRadius: 20,
  borderWidth: 2,
  borderColor: '#5b2fd0',
  backgroundColor: NAVY.card,
};

const styles = skinned(
  StyleSheet.create({
    flex: { flex: 1 },
    head: {
      width: '93%',
      maxWidth: 420,
      flexDirection: 'row',
      alignItems: 'flex-end',
      marginTop: 4,
    },
    titleRow: { flexDirection: 'row', alignItems: 'center', gap: 8 },
    trophy: { width: 36, height: 34 },
    title: { color: '#ffffff', fontSize: 24, fontWeight: '800' },
    line: { color: NAVY.soft, fontSize: 12 },
    astronaut: { width: 97, height: 97 },
    progress: { ...card, padding: 12 },
    level: { width: 92, height: 88 },
    levelArt: { width: 92, height: 88 },
    levelText: {
      position: 'absolute',
      left: 0,
      right: 0,
      top: 60,
      textAlign: 'center',
      color: '#ffffff',
      fontSize: 13,
      fontWeight: '800',
    },
    barRow: {
      flexDirection: 'row',
      alignItems: 'center',
      gap: 8,
      marginTop: 6,
    },
    track: {
      height: 10,
      borderRadius: 5,
      borderWidth: 1,
      borderColor: NAVY.line,
      backgroundColor: NAVY.deep,
      overflow: 'hidden',
    },
    fill: { height: '100%', borderRadius: 5, backgroundColor: NAVY.gold },
    percent: { color: '#ffffff', fontSize: 14, fontWeight: '800' },
    chipRow: { alignSelf: 'stretch', flexGrow: 0, marginTop: 12 },
    chips: { paddingHorizontal: 14, gap: 8 },
    chip: {
      flexDirection: 'row',
      alignItems: 'center',
      gap: 6,
      paddingVertical: 8,
      paddingHorizontal: 14,
      borderRadius: 20,
      borderWidth: 1.5,
      borderColor: NAVY.line,
      backgroundColor: NAVY.card,
    },
    chipOn: { backgroundColor: NAVY.accent, borderColor: NAVY.secondary },
    chipText: { color: '#ffffff', fontSize: 12.5, fontWeight: '800' },
    goal: {
      ...card,
      marginTop: 10,
      paddingVertical: 10,
      paddingHorizontal: 10,
    },
    goalDone: { borderColor: NAVY.gold },
    badge: { width: 54, height: 57 },
    goalTitle: { color: '#ffffff', fontSize: 15, fontWeight: '800' },
    count: { color: '#ffffff', fontSize: 11.5, fontWeight: '800' },
    reward: {
      flexDirection: 'row',
      alignItems: 'center',
      gap: 4,
      paddingVertical: 6,
      paddingHorizontal: 8,
      borderRadius: 13,
      borderWidth: 1,
      borderColor: 'rgba(255,210,63,0.45)',
    },
    rewardText: { color: NAVY.gold, fontSize: 14, fontWeight: '800' },
    tick: {
      position: 'absolute',
      top: -7,
      right: -5,
      width: 22,
      height: 22,
      borderRadius: 11,
      alignItems: 'center',
      justifyContent: 'center',
      backgroundColor: '#22c55e',
    },
  }),
);
