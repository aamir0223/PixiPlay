// The first screen: one card per game, plus coins and settings.
import React, { useState } from 'react';
import {
  Pressable,
  ScrollView,
  StatusBar,
  StyleSheet,
  View,
  useWindowDimensions,
} from 'react-native';
import { Text } from './text';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import {
  Background,
  Button,
  CoinPill,
  SettingsPanel,
  THEMES,
  shared,
} from './ui';
import { totalStars } from './themes';
import { Character } from './dressup/art';
import { LogoMark } from './brand';
import { FreeCoinsButton, HomeBanner } from './ads';
import Svg, {
  ClipPath,
  Defs,
  Ellipse,
  LinearGradient,
  Rect,
  Stop,
} from 'react-native-svg';

const TILE = 86;

// The app-icon style tile behind each game's picture: a rounded square with
// a two-color gradient, a soft shine at the top and a thin light edge.
function IconTile({ colors, id, children }) {
  return (
    <View style={[styles.tile, { backgroundColor: colors[1] }]}>
      <Svg width={TILE} height={TILE} style={styles.tileArt}>
        <Defs>
          <LinearGradient id={`bg${id}`} x1="0" y1="0" x2="0.4" y2="1">
            <Stop offset="0" stopColor={colors[0]} />
            <Stop offset="1" stopColor={colors[1]} />
          </LinearGradient>
          <LinearGradient id={`sh${id}`} x1="0" y1="0" x2="0" y2="1">
            <Stop offset="0" stopColor="#ffffff" stopOpacity="0.38" />
            <Stop offset="1" stopColor="#ffffff" stopOpacity="0" />
          </LinearGradient>
          <ClipPath id={`cl${id}`}>
            <Rect x={0} y={0} width={TILE} height={TILE} rx={24} />
          </ClipPath>
        </Defs>
        <Rect
          x={0}
          y={0}
          width={TILE}
          height={TILE}
          rx={24}
          fill={`url(#bg${id})`}
        />
        <Ellipse
          cx={TILE / 2}
          cy={TILE * 0.12}
          rx={TILE * 0.62}
          ry={TILE * 0.36}
          fill={`url(#sh${id})`}
          clipPath={`url(#cl${id})`}
        />
        <Rect
          x={1}
          y={1}
          width={TILE - 2}
          height={TILE - 2}
          rx={23}
          fill="none"
          stroke="#ffffff"
          strokeOpacity={0.35}
          strokeWidth={1.5}
        />
      </Svg>
      {children}
    </View>
  );
}

const TILES = {
  'Board Race': ['#ffffff', '#d8d0ea'],
  'Bubble Shooter': ['#3446a8', '#18205e'],
  'Color Sort': ['#8a5cff', '#4a23c9'],
  'Block Fit': ['#2c3a66', '#121a38'],
  Snake: ['#8fdcff', '#2f8fe0'],
  'Merge Numbers': ['#ffd77a', '#f59a2a'],
  'Space Dodge': ['#3a1f80', '#0b0626'],
  'Memory Match': ['#ff9cbc', '#e04d7c'],
  Sudoku: ['#ffffff', '#d5dcef'],
  'Dots & Boxes': ['#fff6dc', '#efd396'],
  'Tile Slide': ['#46dcb9', '#14937a'],
  'Pixel Logic': ['#ffffff', '#e0d6f5'],
  Crossword: ['#5d78ff', '#2a3bcc'],
  'Word Search': ['#ffe27a', '#f0a21f'],
  'Time Twin': ['#c4f59a', '#3b9f4f'],
  'Seesaw Balance': ['#8fe3ff', '#7a5cff'],
  'Number Pop': ['#b3ecff', '#4fb2ee'],
  'Dress Up': ['#ffe0ee', '#ff95c2'],
};

// A tiny picture of each game for its card.
function ColorSortIcon({ theme }) {
  const tubes = [
    [0, 1, 0],
    [1, 2, 1],
    [2, 0],
  ];
  return (
    <View style={styles.icon}>
      {tubes.map((t, i) => (
        <View key={i} style={styles.miniTube}>
          {t.map((c, j) => (
            <View
              key={j}
              style={[styles.miniLayer, { backgroundColor: theme.colors[c] }]}
            />
          ))}
        </View>
      ))}
    </View>
  );
}

function BlockFitIcon({ theme }) {
  const cells = [
    [0, 0, 1],
    [0, 1, 1],
    [1, 0, 2],
    [2, 0, 2],
    [2, 1, 2],
    [1, 2, 3],
    [2, 2, 3],
  ];
  return (
    <View style={[styles.icon, styles.miniGrid]}>
      {cells.map(([r, c, color]) => (
        <View
          key={`${r}-${c}`}
          style={[
            styles.miniCell,
            { left: c * 17, top: r * 17, backgroundColor: theme.colors[color] },
          ]}
        />
      ))}
    </View>
  );
}

function TileSlideIcon({ theme }) {
  const nums = [1, 2, 3, 4, 5, 6, 7, 0, 8];
  return (
    <View style={[styles.icon, styles.miniGrid]}>
      {nums.map((v, i) =>
        v ? (
          <View
            key={v}
            style={[
              styles.miniCell,
              styles.miniTile,
              {
                left: (i % 3) * 17,
                top: Math.floor(i / 3) * 17,
                backgroundColor: theme.colors[Math.floor((v - 1) / 3)],
              },
            ]}
          >
            <Text style={styles.miniNum}>{v}</Text>
          </View>
        ) : null,
      )}
    </View>
  );
}

function MergeIcon({ theme }) {
  const tiles = [
    [0, 0, 2],
    [0, 1, 4],
    [1, 0, 8],
    [1, 1, 16],
  ];
  return (
    <View style={[styles.icon, styles.mergeIcon]}>
      {tiles.map(([r, c, v]) => (
        <View
          key={v}
          style={[
            styles.mergeTile,
            {
              left: c * 26,
              top: r * 26,
              backgroundColor:
                theme.colors[(Math.log2(v) - 1) % theme.colors.length],
            },
          ]}
        >
          <Text style={styles.mergeNum}>{v}</Text>
        </View>
      ))}
    </View>
  );
}

function PixelIcon({ theme }) {
  // A little heart, as in the first level.
  const rows = ['.#.#.', '#####', '#####', '.###.', '..#..'];
  return (
    <View style={[styles.icon, styles.miniGrid]}>
      {rows
        .join('')
        .split('')
        .map((ch, i) => (
          <View
            key={i}
            style={[
              styles.pixelCell,
              { left: (i % 5) * 10.2, top: Math.floor(i / 5) * 10.2 },
              ch === '#'
                ? { backgroundColor: theme.colors[0] }
                : styles.pixelEmpty,
            ]}
          />
        ))}
    </View>
  );
}

function SudokuIcon({ theme }) {
  const nums = ['1', '', '3', '', '2', '', '4', '', '5'];
  return (
    <View style={[styles.icon, styles.sudokuIcon, { borderColor: theme.text }]}>
      {nums.map((v, i) => (
        <View
          key={i}
          style={[
            styles.sudokuCell,
            { left: (i % 3) * 16, top: Math.floor(i / 3) * 16 },
          ]}
        >
          <Text
            style={[
              styles.sudokuNum,
              { color: i === 4 ? theme.colors[0] : theme.text },
            ]}
          >
            {v}
          </Text>
        </View>
      ))}
    </View>
  );
}

function CrosswordIcon() {
  // CAT across, COW down.
  const rows = ['CAT', 'O..', 'W..'];
  return (
    <View style={[styles.icon, styles.miniGrid]}>
      {rows
        .join('')
        .split('')
        .map((ch, i) =>
          ch === '.' ? null : (
            <View
              key={i}
              style={[
                styles.miniCell,
                styles.miniTile,
                styles.crossCell,
                { left: (i % 3) * 17, top: Math.floor(i / 3) * 17 },
              ]}
            >
              <Text style={styles.miniNum}>{ch}</Text>
            </View>
          ),
        )}
    </View>
  );
}

function WordSearchIcon() {
  // FOX hidden in a tiny grid, circled.
  const rows = ['SUN', 'FOX', 'PIG'];
  return (
    <View style={[styles.icon, styles.miniGrid, styles.wsPanel]}>
      <View style={styles.wsPill} />
      {rows
        .join('')
        .split('')
        .map((ch, i) => (
          <View
            key={i}
            style={[
              styles.miniCell,
              styles.miniTile,
              styles.wsCell,
              { left: (i % 3) * 17, top: Math.floor(i / 3) * 17 },
            ]}
          >
            <Text style={styles.miniNum}>{ch}</Text>
          </View>
        ))}
    </View>
  );
}

function TimeTwinIcon() {
  // You, your ghost, a plate and a door.
  return (
    <View style={[styles.icon, styles.miniGrid, styles.wsPanel]}>
      <View style={styles.ttDoor} />
      <View style={styles.ttPlate} />
      <View style={styles.ttGhost} />
      <View style={styles.ttPlayer} />
    </View>
  );
}

function SeesawIcon() {
  // A tilted beam on a post, with two weights.
  return (
    <View style={[styles.icon, styles.miniGrid, styles.seesawIcon]}>
      <View style={styles.seesawPost} />
      <View style={styles.seesawBeam}>
        <View style={[styles.seesawBlock, styles.seesawLeft]}>
          <Text style={styles.miniNum}>3</Text>
        </View>
        <View style={[styles.seesawBlock, styles.seesawRight]}>
          <Text style={styles.miniNum}>2</Text>
        </View>
      </View>
    </View>
  );
}

function SpaceIcon() {
  return (
    <View style={[styles.icon, styles.spaceIcon]}>
      <View
        style={[styles.spaceRock, { left: 4, top: 2, width: 16, height: 16 }]}
      />
      <View
        style={[styles.spaceRock, { left: 34, top: 10, width: 12, height: 12 }]}
      />
      <Text style={styles.spaceShip}>🚀</Text>
    </View>
  );
}

const ICON_OUTFIT = {
  hair: { id: 'ponytail', color: '#6b3e26' },
  top: { id: 'gown', color: '#ff8fb1' },
  bottom: { id: 'skirt', color: '#ff8fb1' },
  shoes: { id: 'partyshoes', color: '#8b5cf6' },
  extra: { id: 'tiara', color: '#ffcf3f' },
};

function DressIcon() {
  return (
    <View style={styles.icon}>
      <Character girl outfit={ICON_OUTFIT} size={60} />
    </View>
  );
}

function PopIcon() {
  return (
    <View style={[styles.icon, styles.popIcon]}>
      {[
        ['#ff5c7a', 0, 8, '7'],
        ['#4fc3f7', 20, 0, '5'],
        ['#7bd88f', 40, 10, '9'],
      ].map(([color, left, top, n]) => (
        <View
          key={n}
          style={[styles.popBalloon, { backgroundColor: color, left, top }]}
        >
          <Text style={styles.popNum}>{n}</Text>
        </View>
      ))}
    </View>
  );
}

function DotsIcon() {
  const at = [0, 22, 44];
  return (
    <View style={[styles.icon, styles.dotsIcon]}>
      <View
        style={[
          styles.dotsBox,
          { left: 3, top: 3, backgroundColor: '#ff5c7a' },
        ]}
      />
      <View
        style={[
          styles.dotsBox,
          { left: 25, top: 25, backgroundColor: '#4fc3f7' },
        ]}
      />
      {at.map(y =>
        at.map(x => (
          <View
            key={`${x}-${y}`}
            style={[styles.dotsDot, { left: x, top: y }]}
          />
        )),
      )}
    </View>
  );
}

function SnakeIcon() {
  const body = [
    [0, 30],
    [12, 30],
    [24, 30],
    [24, 18],
    [36, 18],
  ];
  return (
    <View style={[styles.icon, styles.snakeIcon]}>
      {body.map(([x, y], i) => (
        <View
          key={i}
          style={[
            styles.snakeSeg,
            { left: x, top: y },
            i === body.length - 1 && styles.snakeHead,
          ]}
        />
      ))}
      <Text style={styles.snakeApple}>🍎</Text>
    </View>
  );
}

function MemoryIcon() {
  return (
    <View style={[styles.icon, styles.memoryIcon]}>
      {['🐶', '?', '?', '🐶'].map((c, i) => (
        <View
          key={i}
          style={[
            styles.memoryCard,
            c === '?' ? styles.memoryBack : styles.memoryFace,
          ]}
        >
          <Text style={c === '?' ? styles.memoryQ : styles.memoryEmoji}>
            {c}
          </Text>
        </View>
      ))}
    </View>
  );
}

function BubbleIcon() {
  const balls = [
    ['#ff5c7a', 0, 0],
    ['#ff5c7a', 16, 0],
    ['#4fc3f7', 32, 0],
    ['#ffd84d', 8, 14],
    ['#4fc3f7', 24, 14],
    ['#ff5c7a', 16, 40],
  ];
  return (
    <View style={[styles.icon, styles.bubbleIcon]}>
      {balls.map(([color, left, top], i) => (
        <View
          key={i}
          style={[styles.bubbleBall, { backgroundColor: color, left, top }]}
        />
      ))}
    </View>
  );
}

function LudoIcon() {
  const colors = ['#ef4b5a', '#3fbf5a', '#3d8ef0', '#f3c021'];
  return (
    <View style={[styles.icon, styles.ludoIcon]}>
      {colors.map(c => (
        <View key={c} style={[styles.ludoCorner, { backgroundColor: c }]}>
          <View style={styles.ludoToken} />
        </View>
      ))}
      <View style={styles.ludoDice}>
        {[
          [0.25, 0.25],
          [0.75, 0.25],
          [0.5, 0.5],
          [0.25, 0.75],
          [0.75, 0.75],
        ].map(([x, y], i) => (
          <View
            key={i}
            style={[styles.ludoPip, { left: x * 24 - 2.5, top: y * 24 - 2.5 }]}
          />
        ))}
      </View>
    </View>
  );
}

function GameCard({ title, line, info, theme, onPress, children }) {
  return (
    <Pressable
      onPress={onPress}
      accessibilityRole="button"
      accessibilityLabel={title}
      style={({ pressed }) => [
        styles.card,
        { backgroundColor: theme.button, opacity: pressed ? 0.8 : 1 },
      ]}
    >
      <IconTile
        colors={TILES[title] ?? ['#ffffff', '#dddddd']}
        id={title.replace(/[^A-Za-z]/g, '')}
      >
        {children}
      </IconTile>
      <View style={styles.cardText}>
        <Text
          style={[styles.cardTitle, { color: theme.text }]}
          numberOfLines={1}
          adjustsFontSizeToFit
        >
          {title}
        </Text>
        <Text style={[styles.cardLine, { color: theme.muted }]}>{line}</Text>
        <Text style={[styles.cardInfo, { color: theme.text }]}>{info}</Text>
      </View>
    </Pressable>
  );
}

export default function Home({ progress, setProgress, onOpen }) {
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
        <View style={styles.brand}>
          <LogoMark size={50} />
          <View>
            <Text
              style={[shared.title, { color: theme.text }]}
              accessibilityLabel="PixiPlay"
            >
              Pixi<Text style={styles.brandPlay}>Play</Text>
            </Text>
            <Text style={[shared.sub, { color: theme.muted }]}>
              Pick a game
            </Text>
          </View>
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

      <ScrollView
        style={styles.scroll}
        contentContainerStyle={styles.scrollContent}
      >
        <FreeCoinsButton setProgress={setProgress} theme={theme} />
        <View style={styles.list}>
          <GameCard
            title="Board Race"
            line="Roll the dice and race your tokens home"
            info="2–4 players"
            theme={theme}
            onPress={() => onOpen('ludo')}
          >
            <LudoIcon />
          </GameCard>
          <GameCard
            title="Bubble Shooter"
            line="Aim, shoot and pop 3 of a color"
            info={`Level ${progress.bubble.levels.unlocked}  ·  ★ ${totalStars(
              progress.bubble.levels.stars,
            )}`}
            theme={theme}
            onPress={() => onOpen('bubble')}
          >
            <BubbleIcon />
          </GameCard>
          <GameCard
            title="Color Sort"
            line="Pour the colors until every bottle holds one"
            info={`Level ${progress.levelNumber}  ·  ★ ${totalStars(
              progress.stars,
            )}`}
            theme={theme}
            onPress={() => onOpen('colorsort')}
          >
            <ColorSortIcon theme={theme} />
          </GameCard>
          <GameCard
            title="Block Fit"
            line="Fit the shapes, clear full rows and columns"
            info={`Level ${
              progress.blockfit.levels.unlocked
            }  ·  ★ ${totalStars(progress.blockfit.levels.stars)}`}
            theme={theme}
            onPress={() => onOpen('blockfit')}
          >
            <BlockFitIcon theme={theme} />
          </GameCard>
          <GameCard
            title="Snake"
            line="Eat apples, grow long and don't crash"
            info={`Level ${progress.snake.levels.unlocked}  ·  ★ ${totalStars(
              progress.snake.levels.stars,
            )}`}
            theme={theme}
            onPress={() => onOpen('snake')}
          >
            <SnakeIcon />
          </GameCard>
          <GameCard
            title="Merge Numbers"
            line="Swipe and merge equal tiles to reach the goal"
            info={`Level ${progress.merge.levels.unlocked}  ·  ★ ${totalStars(
              progress.merge.levels.stars,
            )}`}
            theme={theme}
            onPress={() => onOpen('merge')}
          >
            <MergeIcon theme={theme} />
          </GameCard>
          <GameCard
            title="Space Dodge"
            line="Drag the spaceship and dodge the falling rocks"
            info={`Level ${progress.space.levels.unlocked}  ·  ★ ${totalStars(
              progress.space.levels.stars,
            )}`}
            theme={theme}
            onPress={() => onOpen('space')}
          >
            <SpaceIcon />
          </GameCard>
          <GameCard
            title="Memory Match"
            line="Turn over cards and find the pairs"
            info={`Level ${progress.memory.levels.unlocked}  ·  ★ ${totalStars(
              progress.memory.levels.stars,
            )}`}
            theme={theme}
            onPress={() => onOpen('memory')}
          >
            <MemoryIcon />
          </GameCard>
          <GameCard
            title="Sudoku"
            line="Each number once in every row, column and box"
            info={`Level ${progress.sudoku.levels.unlocked}  ·  ★ ${totalStars(
              progress.sudoku.levels.stars,
            )}`}
            theme={theme}
            onPress={() => onOpen('sudoku')}
          >
            <SudokuIcon theme={theme} />
          </GameCard>
          <GameCard
            title="Dots & Boxes"
            line="Draw lines and claim the most boxes: 2 players or vs computer"
            info={`2 players  ·  ${
              progress.dots.wins[0] +
              progress.dots.wins[1] +
              progress.dots.draws
            } played`}
            theme={theme}
            onPress={() => onOpen('dots')}
          >
            <DotsIcon />
          </GameCard>
          <GameCard
            title="Tile Slide"
            line="Slide the numbered tiles back into order"
            info={`Level ${
              progress.tileslide.levels.unlocked
            }  ·  ★ ${totalStars(progress.tileslide.levels.stars)}`}
            theme={theme}
            onPress={() => onOpen('tileslide')}
          >
            <TileSlideIcon theme={theme} />
          </GameCard>
          <GameCard
            title="Pixel Logic"
            line="Use the number clues to reveal a picture"
            info={`Level ${progress.pixel.levels.unlocked}  ·  ★ ${totalStars(
              progress.pixel.levels.stars,
            )}`}
            theme={theme}
            onPress={() => onOpen('pixel')}
          >
            <PixelIcon theme={theme} />
          </GameCard>
          <GameCard
            title="Crossword"
            line="Read the clues and fill in the words"
            info={`Level ${
              progress.crossword.levels.unlocked
            }  ·  ★ ${totalStars(progress.crossword.levels.stars)}`}
            theme={theme}
            onPress={() => onOpen('crossword')}
          >
            <CrosswordIcon />
          </GameCard>
          <GameCard
            title="Word Search"
            line="Slide over the letters to find hidden words"
            info={`Level ${
              progress.wordsearch.levels.unlocked
            }  ·  ★ ${totalStars(progress.wordsearch.levels.stars)}`}
            theme={theme}
            onPress={() => onOpen('wordsearch')}
          >
            <WordSearchIcon />
          </GameCard>
          <GameCard
            title="Time Twin"
            line="Team up with your past self to reach the exit"
            info={`Level ${
              progress.timetwin.levels.unlocked
            }  ·  ★ ${totalStars(progress.timetwin.levels.stars)}`}
            theme={theme}
            onPress={() => onOpen('timetwin')}
          >
            <TimeTwinIcon />
          </GameCard>
          <GameCard
            title="Seesaw Balance"
            line="Place the weights to balance the seesaw"
            info={`Level ${progress.seesaw.levels.unlocked}  ·  ★ ${totalStars(
              progress.seesaw.levels.stars,
            )}`}
            theme={theme}
            onPress={() => onOpen('seesaw')}
          >
            <SeesawIcon />
          </GameCard>
          <GameCard
            title="Number Pop"
            line="Pop the balloon with the right answer"
            info={`Level ${progress.pop.levels.unlocked}  ·  ★ ${totalStars(
              progress.pop.levels.stars,
            )}`}
            theme={theme}
            onPress={() => onOpen('pop')}
          >
            <PopIcon />
          </GameCard>
          <GameCard
            title="Dress Up"
            line="Pick the right clothes for every place"
            info={`Level ${progress.dressup.levels.unlocked}  ·  ★ ${totalStars(
              progress.dressup.levels.stars,
            )}`}
            theme={theme}
            onPress={() => onOpen('dressup')}
          >
            <DressIcon />
          </GameCard>
        </View>

        <Text style={[styles.footnote, { color: theme.muted }]}>
          Coins, sound and themes are shared by every game.
        </Text>
      </ScrollView>

      <HomeBanner />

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

const styles = StyleSheet.create({
  brand: { flexDirection: 'row', alignItems: 'center', gap: 10 },
  brandPlay: { color: '#ffd23f' },
  // Two cards per row.
  list: {
    width: '100%',
    maxWidth: 420,
    paddingHorizontal: 20,
    marginTop: 28,
    flexDirection: 'row',
    flexWrap: 'wrap',
    justifyContent: 'space-between',
    rowGap: 14,
  },
  card: {
    width: '48%',
    alignItems: 'center',
    padding: 14,
    paddingTop: 18,
    borderRadius: 20,
    gap: 12,
  },
  tile: {
    width: TILE,
    height: TILE,
    borderRadius: 24,
    alignItems: 'center',
    justifyContent: 'center',
    elevation: 6,
  },
  tileArt: { position: 'absolute', left: 0, top: 0 },
  cardText: { alignItems: 'center' },
  cardTitle: { fontSize: 18, fontWeight: '800', textAlign: 'center' },
  cardLine: { fontSize: 12, marginTop: 4, textAlign: 'center' },
  cardInfo: {
    fontSize: 13,
    fontWeight: '700',
    marginTop: 8,
    textAlign: 'center',
  },
  icon: {
    width: 60,
    height: 60,
    flexDirection: 'row',
    alignItems: 'flex-end',
    justifyContent: 'center',
    gap: 5,
  },
  miniTube: {
    width: 15,
    height: 52,
    borderWidth: 2,
    borderColor: 'rgba(255,255,255,0.6)',
    borderTopWidth: 0,
    borderBottomLeftRadius: 8,
    borderBottomRightRadius: 8,
    overflow: 'hidden',
    flexDirection: 'column-reverse',
  },
  miniLayer: { height: 12 },
  miniGrid: { width: 51, height: 51 },
  miniCell: { position: 'absolute', width: 15, height: 15, borderRadius: 3 },
  miniTile: { alignItems: 'center', justifyContent: 'center' },
  ludoIcon: {
    width: 52,
    height: 52,
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 4,
  },
  ludoCorner: {
    width: 24,
    height: 24,
    borderRadius: 5,
    alignItems: 'center',
    justifyContent: 'center',
  },
  ludoToken: {
    width: 10,
    height: 10,
    borderRadius: 5,
    backgroundColor: '#fff',
  },
  ludoDice: {
    position: 'absolute',
    left: 14,
    top: 14,
    width: 24,
    height: 24,
    borderRadius: 6,
    backgroundColor: '#ffffff',
    borderBottomWidth: 2,
    borderColor: '#cfc8dc',
    elevation: 4,
  },
  ludoPip: {
    position: 'absolute',
    width: 5,
    height: 5,
    borderRadius: 3,
    backgroundColor: '#2a1f45',
  },
  bubbleIcon: { width: 48, height: 56 },
  bubbleBall: { position: 'absolute', width: 16, height: 16, borderRadius: 8 },
  memoryIcon: { width: 56, flexDirection: 'row', flexWrap: 'wrap', gap: 4 },
  memoryCard: {
    width: 26,
    height: 26,
    borderRadius: 6,
    alignItems: 'center',
    justifyContent: 'center',
  },
  memoryFace: { backgroundColor: '#fffaf0' },
  memoryBack: { backgroundColor: '#ff8fb1' },
  memoryEmoji: { fontSize: 15 },
  memoryQ: { fontSize: 14, fontWeight: '900', color: 'rgba(26,16,48,0.55)' },
  snakeIcon: { width: 60, height: 46 },
  snakeSeg: {
    position: 'absolute',
    width: 12,
    height: 12,
    borderRadius: 4,
    backgroundColor: '#5fd36b',
  },
  snakeHead: { backgroundColor: '#3fae4c', borderRadius: 6 },
  snakeApple: { position: 'absolute', left: 40, top: -2, fontSize: 16 },
  dotsIcon: { width: 52, height: 52 },
  dotsBox: {
    position: 'absolute',
    width: 20,
    height: 20,
    borderRadius: 3,
    opacity: 0.8,
  },
  dotsDot: {
    position: 'absolute',
    width: 8,
    height: 8,
    borderRadius: 4,
    marginLeft: -2,
    marginTop: -2,
    backgroundColor: '#fff',
  },
  popIcon: { width: 62, height: 56 },
  popBalloon: {
    position: 'absolute',
    width: 22,
    height: 26,
    borderRadius: 11,
    alignItems: 'center',
    justifyContent: 'center',
  },
  popNum: { color: '#fff', fontSize: 13, fontWeight: '900' },
  spaceIcon: { width: 52, height: 56 },
  spaceRock: {
    position: 'absolute',
    borderRadius: 10,
    backgroundColor: '#8b7d6b',
    borderWidth: 1.5,
    borderColor: '#5e5346',
  },
  spaceShip: {
    position: 'absolute',
    left: 12,
    top: 24,
    fontSize: 26,
    transform: [{ rotate: '-45deg' }],
  },
  crossCell: { backgroundColor: '#f3f0ff' },
  wsPanel: { backgroundColor: '#f3f0ff', borderRadius: 8, overflow: 'hidden' },
  wsCell: { backgroundColor: 'transparent' },
  seesawIcon: { backgroundColor: '#f3f0ff', borderRadius: 8, overflow: 'hidden' },
  seesawPost: {
    position: 'absolute',
    left: 19,
    top: 33,
    width: 0,
    height: 0,
    borderLeftWidth: 7,
    borderRightWidth: 7,
    borderBottomWidth: 14,
    borderLeftColor: 'transparent',
    borderRightColor: 'transparent',
    borderBottomColor: '#8d86b0',
  },
  seesawBeam: {
    position: 'absolute',
    left: 4,
    top: 31,
    width: 43,
    height: 5,
    borderRadius: 3,
    backgroundColor: '#f2b400',
    transform: [{ rotate: '-9deg' }],
  },
  seesawBlock: {
    position: 'absolute',
    bottom: 5,
    alignItems: 'center',
    justifyContent: 'center',
    borderRadius: 4,
  },
  seesawLeft: { left: 2, width: 17, height: 17, backgroundColor: '#ff6b8b' },
  seesawRight: { right: 2, width: 13, height: 13, backgroundColor: '#2fc4f0' },
  ttDoor: {
    position: 'absolute',
    right: 5,
    top: 6,
    width: 9,
    height: 39,
    borderRadius: 4,
    backgroundColor: '#ff5d8f',
  },
  ttPlate: {
    position: 'absolute',
    left: 6,
    bottom: 6,
    width: 15,
    height: 15,
    borderRadius: 8,
    borderWidth: 3,
    borderColor: '#2fc4f0',
  },
  ttGhost: {
    position: 'absolute',
    left: 4,
    bottom: 4,
    width: 19,
    height: 19,
    borderRadius: 10,
    backgroundColor: '#4f8dff',
    opacity: 0.55,
  },
  ttPlayer: {
    position: 'absolute',
    left: 22,
    top: 9,
    width: 20,
    height: 20,
    borderRadius: 10,
    backgroundColor: '#6a3df0',
    borderWidth: 2,
    borderColor: '#ffffff',
  },
  wsPill: {
    position: 'absolute',
    left: 1,
    top: 19,
    width: 49,
    height: 14,
    borderRadius: 7,
    backgroundColor: '#ff9fbf',
  },
  sudokuIcon: { width: 52, height: 52, borderWidth: 2, borderRadius: 4 },
  sudokuCell: {
    position: 'absolute',
    width: 16,
    height: 16,
    borderWidth: 0.5,
    borderColor: 'rgba(255,255,255,0.3)',
    alignItems: 'center',
    justifyContent: 'center',
  },
  sudokuNum: { fontSize: 11, fontWeight: '900' },
  pixelCell: { position: 'absolute', width: 9, height: 9, borderRadius: 2 },
  pixelEmpty: { backgroundColor: 'rgba(255,255,255,0.12)' },
  mergeIcon: { width: 50, height: 50 },
  mergeTile: {
    position: 'absolute',
    width: 24,
    height: 24,
    borderRadius: 5,
    alignItems: 'center',
    justifyContent: 'center',
  },
  mergeNum: { fontSize: 11, fontWeight: '900', color: '#1a1030' },
  miniNum: { fontSize: 9, fontWeight: '900', color: '#1a1030' },
  scroll: { alignSelf: 'stretch' },
  scrollContent: { alignItems: 'center', flexGrow: 1 },
  footnote: {
    fontSize: 13,
    marginTop: 'auto',
    paddingTop: 20,
    marginBottom: 24,
    textAlign: 'center',
    paddingHorizontal: 24,
  },
});
