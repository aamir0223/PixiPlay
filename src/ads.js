// Ads: one small banner at the bottom of the home screen, never during a game.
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
import { REWARD_COINS, shouldShowInterstitial } from './adsLogic';

// These are Google's TEST ad unit ids: they show clearly marked test ads and
// earn nothing. Before the release that carries real ads, make an AdMob
// account, create a banner ad unit, and put its id here (and put your AdMob
// app id in app.json).
export const BANNER_UNIT_ID = 'ca-app-pub-3940256099942544/9214589741';
export const INTERSTITIAL_UNIT_ID = 'ca-app-pub-3940256099942544/1033173712';
export const REWARDED_UNIT_ID = 'ca-app-pub-3940256099942544/5224354917';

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
        size={BannerAdSize.ANCHORED_ADAPTIVE_BANNER}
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

// A button: "Watch an ad · +20 coins". Only shows when an ad is ready.
export function FreeCoinsButton({ setProgress, theme }) {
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
  if (!ready) return null;
  const watch = () => {
    const ad = rewarded;
    const offEarned = ad.addAdEventListener(
      RewardedAdEventType.EARNED_REWARD,
      () => {
        setProgress(p => ({ ...p, coins: p.coins + REWARD_COINS }));
      },
    );
    const offClosed = ad.addAdEventListener(AdEventType.CLOSED, () => {
      offEarned();
      offClosed();
      loadRewarded();
    });
    try {
      ad.show();
    } catch (e) {
      offEarned();
      offClosed();
      loadRewarded();
    }
  };
  return (
    <Pressable
      onPress={watch}
      accessibilityRole="button"
      accessibilityLabel="Watch an ad for coins"
      style={{
        alignSelf: 'center',
        marginTop: 14,
        paddingVertical: 10,
        paddingHorizontal: 18,
        borderRadius: 16,
        backgroundColor: theme.colors[0],
      }}
    >
      <Text style={{ color: '#1a1030', fontSize: 15, fontWeight: '800' }}>
        ▶ Watch an ad · +{REWARD_COINS} coins
      </Text>
    </Pressable>
  );
}
