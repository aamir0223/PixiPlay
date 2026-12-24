// Ads: small banners on the home screen and under every game page (not on the
// Turbo Ridge race, where it would sit between the driving buttons).
//
// PixiPlay is for children, so every request is marked child-directed and
// under the age of consent, and only G-rated ads are allowed (Google Play
// Families policy). Do not loosen these settings without changing the target
// audience in Play Console.
import React, { useEffect, useState } from 'react';
import { Pressable, View } from 'react-native';
import mobileAds, {
  AdEventType,
  BannerAd,
  BannerAdSize,
  InterstitialAd,
  MaxAdContentRating,
  RewardedAd,
  RewardedAdEventType,
} from 'react-native-google-mobile-ads';
import { Text } from './text';
import { NAVY } from './premium';
import { REWARD_COINS, shouldShowInterstitial } from './adsLogic';

// PixiPlay's real AdMob ad units. Development builds use Google's TEST units
// instead: tapping your own real ads can get the AdMob account suspended.
// The AdMob app id is in app.json.
const unit = (real, test) => (__DEV__ ? test : real);
export const BANNER_UNIT_ID = unit(
  'ca-app-pub-9188817488048780/4909528274',
  'ca-app-pub-3940256099942544/9214589741',
);
export const INTERSTITIAL_UNIT_ID = unit(
  'ca-app-pub-9188817488048780/3886064521',
  'ca-app-pub-3940256099942544/1033173712',
);
export const REWARDED_UNIT_ID = unit(
  'ca-app-pub-9188817488048780/3081441287',
  'ca-app-pub-3940256099942544/5224354917',
);

const REQUEST = { requestNonPersonalizedAdsOnly: true };

let started = null;
export function startAds() {
  if (!started) {
    started = mobileAds()
      .setRequestConfiguration({
        tagForChildDirectedTreatment: true,
        tagForUnderAgeOfConsent: true,
        maxAdContentRating: MaxAdContentRating.G,
      })
      .then(() => mobileAds().initialize())
      .catch(() => {});
  }
  return started;
}

export function HomeBanner() {
  const [ready, setReady] = useState(false);
  const [failed, setFailed] = useState(false);
  useEffect(() => {
    let alive = true;
    startAds().then(() => alive && setReady(true));
    return () => {
      alive = false;
    };
  }, []);
  if (!ready || failed) return null;
  return (
    <View style={{ alignItems: 'center' }} accessibilityLabel="Advertisement">
      <BannerAd
        unitId={BANNER_UNIT_ID}
        size={BannerAdSize.BANNER} // the smallest: 320×50
        requestOptions={{ requestNonPersonalizedAdsOnly: true }}
        onAdFailedToLoad={error => {
          console.warn('Banner ad did not load:', error && error.message);
          setFailed(true);
        }}
      />
    </View>
  );
}

// ── Full-screen ad after a level ─────────────────────────────────────────────
// Shown when the player taps "Next level", never while playing. If no ad is
// ready the game just carries on: an ad can never block play.
let interstitial = null;
let interstitialReady = false;
let levelsDone = 0;
let lastShown = null;

function loadInterstitial() {
  interstitialReady = false;
  interstitial = InterstitialAd.createForAdRequest(
    INTERSTITIAL_UNIT_ID,
    REQUEST,
  );
  interstitial.addAdEventListener(AdEventType.LOADED, () => {
    interstitialReady = true;
  });
  interstitial.addAdEventListener(AdEventType.ERROR, () => {
    interstitialReady = false;
    setTimeout(loadInterstitial, 30000); // try again in a while
  });
  interstitial.load();
}

export function prepareInterstitial() {
  startAds().then(() => {
    if (!interstitial) loadInterstitial();
  });
}

// Calls `done` once the ad is closed (or straight away if none shows).
export function showInterstitialThen(done) {
  levelsDone += 1;
  const now = Date.now();
  if (
    !interstitial ||
    !shouldShowInterstitial({
      levelsDone,
      ready: interstitialReady,
      now,
      last: lastShown,
    })
  ) {
    done();
    return;
  }
  const ad = interstitial;
  let finished = false;
  const finish = () => {
    if (finished) return;
    finished = true;
    unsubscribe();
    loadInterstitial(); // the next one
    done();
  };
  const unsubscribe = ad.addAdEventListener(AdEventType.CLOSED, finish);
  lastShown = now;
  try {
    ad.show();
  } catch (e) {
    finish();
  }
}

// ── Rewarded ad: watch one, get coins ────────────────────────────────────────
let rewarded = null;
let rewardedReady = false;
const watchers = new Set();
const tell = () => watchers.forEach(f => f(rewardedReady));

function loadRewarded() {
  rewardedReady = false;
  tell();
  rewarded = RewardedAd.createForAdRequest(REWARDED_UNIT_ID, REQUEST);
  rewarded.addAdEventListener(RewardedAdEventType.LOADED, () => {
    rewardedReady = true;
    tell();
  });
  rewarded.addAdEventListener(AdEventType.ERROR, () => {
    rewardedReady = false;
    tell();
    setTimeout(loadRewarded, 30000);
  });
  rewarded.load();
}

// Whether a rewarded ad can be shown now, and a way to show it. `onEarned` runs
// if the player watched enough to get the reward; `onClosed` runs afterwards.
export function useRewardedAd() {
  const [ready, setReady] = useState(rewardedReady);
  useEffect(() => {
    watchers.add(setReady);
    startAds().then(() => {
      if (!rewarded) loadRewarded();
      setReady(rewardedReady);
    });
    return () => {
      watchers.delete(setReady);
    };
  }, []);
  const watch = (onEarned, onClosed = () => {}) => {
    if (!rewardedReady) return;
    const ad = rewarded;
    const offEarned = ad.addAdEventListener(
      RewardedAdEventType.EARNED_REWARD,
      onEarned,
    );
    const done = () => {
      offEarned();
      offClosed();
      loadRewarded();
      onClosed();
    };
    const offClosed = ad.addAdEventListener(AdEventType.CLOSED, done);
    try {
      ad.show();
    } catch (e) {
      done();
    }
  };
  return { ready, watch };
}

// A button: "Watch an ad · +20 coins". Only shows when an ad is ready.
export function FreeCoinsButton({ setProgress, theme }) {
  const { ready, watch: show } = useRewardedAd();
  if (!ready) return null;
  const watch = () =>
    show(() => setProgress(p => ({ ...p, coins: p.coins + REWARD_COINS })));
  return (
    <Pressable
      onPress={watch}
      accessibilityRole="button"
      accessibilityLabel="Watch an ad for coins"
      style={{
        alignSelf: 'center',
        marginTop: 14,
        paddingVertical: 10,
        paddingHorizontal: 20,
        borderRadius: 24,
        borderWidth: 1.5,
        borderColor: NAVY.gold,
        backgroundColor: NAVY.deep,
      }}
    >
      <Text style={{ color: NAVY.gold, fontSize: 15, fontWeight: '800' }}>
        ▶ Watch an ad · +{REWARD_COINS} coins
      </Text>
    </Pressable>
  );
}
