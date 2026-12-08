# PixiPlay

Fun games in one Android app: puzzles, arcade, board games and games for kids.
Free, no accounts, works offline. Child-safe ads: a home-screen banner, a full-screen ad after levels, and optional watch-an-ad-for-coins. Never during play.

**Games:** Board Race, Bubble Shooter, Color Sort, Block Fit, Snake, Merge Numbers, Space Dodge,
Memory Match, Sudoku, Dots & Boxes, Tile Slide, Pixel Logic, Crossword, Word Search, Time Twin, Seesaw Balance, Number Pop, Dress Up.
Coins, sound settings and themes are shared by every game.

Built with React Native (no Expo).

## Run it

```bash
npm install
npx react-native start
npx react-native run-android
```

## Test

```bash
npx jest
npx tsc --noEmit
npx eslint .
```

## Release

See [store/PLAY-STORE-GUIDE.md](store/PLAY-STORE-GUIDE.md) for the signing key, building the
`.aab` and every Google Play Console step. Store graphics and the privacy policy are in `store/`.

The upload keystore and its passwords live only on the developer's computer
(`~/.gradle/gradle.properties`) and are never committed.

## Licences

Poppins font: SIL Open Font License, see `licenses/Poppins-OFL.txt`.
