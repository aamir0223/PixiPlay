# Publishing PixiPlay on Google Play

Everything Google Play asks for, in the order Play Console asks for it.
Files mentioned here are in this `store` folder.

---

## 1. Make your upload key (once, ever)

Run this in Terminal. It asks you to choose a password and for your name — **only you know the password**.

```bash
keytool -genkeypair -v -storetype PKCS12 -keystore ~/pixiplay-upload.keystore -alias pixiplay-upload -keyalg RSA -keysize 2048 -validity 10000
```

Then open (or create) the file `~/.gradle/gradle.properties` and add these four lines, with your password:

```
PIXIPLAY_UPLOAD_STORE_FILE=/Users/YOUR-MAC-USER/pixiplay-upload.keystore
PIXIPLAY_UPLOAD_KEY_ALIAS=pixiplay-upload
PIXIPLAY_UPLOAD_STORE_PASSWORD=your-password
PIXIPLAY_UPLOAD_KEY_PASSWORD=your-password
```

**Back up `~/pixiplay-upload.keystore` and the password** somewhere safe (password manager, USB drive).
If you lose it, Google can reset it, but it takes days. Never put it in the project folder or share it.

## 2. Build the file you upload

```bash
cd android && ./gradlew bundleRelease
```

The file to upload is `android/app/build/outputs/bundle/release/app-release.aab`.

For every new version: raise `versionCode` by 1 (and `versionName`, e.g. 1.0.1) in
`android/app/build.gradle`, and `APP_VERSION` in `src/version.js`.

## 3. Create the app in Play Console

- **App name:** PixiPlay: Fun Games
- **Default language:** English (United States)
- **App or game:** Game
- **Free or paid:** Free
- Turn on **Play App Signing** when asked (recommended; Google keeps the final key safe).

## 4. Store listing

**App name** (max 30): `PixiPlay: Fun Games`

**Short description** (max 80):
`Puzzles, arcade, board games & kids' fun, all in one. Free, no accounts!`

**Full description** (max 4000):

```
PixiPlay is a colorful collection of fun games – puzzles, arcade classics, board games and games for kids. Free to play, no accounts. Just pick a game and play!

🧩 PUZZLES
• Color Sort – pour the colors until every bottle holds one
• Block Fit – fit the shapes and clear full rows and columns
• Merge Numbers – swipe and merge equal tiles to reach the goal
• Tile Slide – slide the numbered tiles back into order
• Pixel Logic – use the number clues to reveal a hidden picture
• Sudoku – from easy 4×4 boards to classic 9×9
• Crossword – read the clues and fill in the words
• Word Search – slide over the letters to find the hidden words
• Seesaw Balance – place the weights so both sides pull the same
• Time Twin – your past walks come back as ghosts: team up with yourself to reach the exit
• Memory Match – turn over cards and find the pairs

🕹️ ARCADE
• Bubble Shooter – aim, shoot and pop 3 or more of a color
• Snake – eat apples, grow long and dodge walls and ladybugs
• Space Dodge – steer your ship past the falling rocks

🎲 BOARD GAMES – PLAY WITH FRIENDS
• Board Race – roll the dice and race your tokens home, 2–4 players or against the computer
• Dots & Boxes – 2 players on one phone, or challenge the computer

🎈 FOR KIDS
• Number Pop – pop the balloon with the right answer and practise adding, taking away, times tables and more
• Dress Up – pick the right clothes for the beach, school, a party and more

⭐ WHY YOU'LL LOVE IT
• Hundreds of levels that get harder as you go
• Win stars and coins in every game – one shared coin wallet
• Unlock beautiful themes: Space, Ocean, Forest, Candy and Sunset
• Daily Color Sort puzzle to keep your streak going
• Games work offline – perfect for travel
• Family-friendly: child-safe ads only (a home banner, a short ad between levels, and optional watch-an-ad-for-coins); no in-app purchases

Download PixiPlay and find your new favourite game!
```

**Graphics**
- App icon: `play-store-icon-512.png`
- Feature graphic: `play-feature-graphic-1024x500.png`
- Phone screenshots: everything in `screenshots/` (8 files, 1080 × 1920; Play allows at most 8). `make-screenshots.py` rebuilds the frames from raw emulator captures

**Category:** Games › Puzzle   **Tags:** Puzzle, Casual, Board, Arcade, Educational

**Contact details:** your support email (required). Website optional.

**Privacy policy URL:** the web address where you put `privacy-policy.html`
(before uploading, replace `[DEVELOPER NAME]` and `[SUPPORT EMAIL]` in it).
Free hosting: GitHub Pages or Google Sites.

## 5. App content (Policy › App content)

| Section | Answer |
|---|---|
| Privacy policy | Your hosted `privacy-policy.html` link |
| Ads | **Yes**, my app contains ads (banner, between-level and rewarded) |
| App access | All functionality is available without special access |
| Content rating | Fill in the questionnaire as below |
| Target audience | Ages **6–8, 9–12, 13–15, 16–17, 18+** |
| News app | No |
| COVID-19 apps | No |
| Data safety | See below |
| Government app | No |
| Financial features | None |
| Health | None |

**Content rating questionnaire** (category: Game). Answer **No** to every question:
violence, blood, fear/horror, sexual content, bad language, drugs/alcohol/tobacco,
gambling or simulated gambling, users can interact or chat, shares location,
digital purchases, unrestricted internet. Expected rating: **Everyone / PEGI 3**.
(Board Race uses dice, but there's no betting or money, so it isn't gambling.)

**Target audience:** because the ages include under 13, the app follows Google's
**Families policy**. PixiPlay meets it: the ads are child-directed, non-personalised AdMob
banner, between-level and rewarded ads (the app sets the child-directed and under-age flags), no links out of the app, no chat. When asked "Could your app unintentionally
appeal to children?" this no longer applies because you chose child age groups.

**Data safety form**
The app now uses Google AdMob, so "nothing collected" is no longer true. Follow Google's
page **"Data disclosure for AdMob"** (search that title) and tick what it lists for the
Google Mobile Ads SDK. Typically:
- Collects or shares data? **Yes**
- **Device or other IDs** (collected and shared, purpose **Advertising or marketing**; not optional)
- **App activity / App info and performance** (diagnostics) if that page lists them
- Everything is encrypted in transit: **Yes**
- Users can ask for deletion: no personal data is stored by us, so answer per the form's wording
- Because the audience includes children, also complete the **Families** questions honestly:
  ads are child-directed and non-personalised.

**Before the release with ads:** replace the Google TEST ad ids with your own: three ad units (banner, interstitial,
rewarded) in `src/ads.js`, and your AdMob app id in `app.json`. Test ads earn nothing and Play may reject a release that ships test ids.
Raise `versionCode` first.

## 6. Testing before going live

- New **personal** developer accounts must run a **closed test with at least 12 testers for
  14 days in a row** before they can publish to everyone. Add friends' Gmail addresses as
  testers, share the opt-in link, and keep them installed for 14 days.
- Organisation accounts can go straight to production (an internal test first is still wise).

Upload the `.aab` to **Testing › Internal testing** first, install it from the Play link on your
phone, check every game once, then promote it to closed testing / production.

## 7. Release checklist

- [ ] Upload key made and backed up
- [ ] `privacy-policy.html` filled in and online
- [ ] `bundleRelease` built with `versionCode` raised
- [ ] Store listing text, icon, feature graphic and screenshots added
- [ ] App content forms done (ads, rating, audience, data safety)
- [ ] Internal test installed and checked on a real phone
- [ ] Closed test with 12+ testers for 14 days (personal accounts)
- [ ] Production release
