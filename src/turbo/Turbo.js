// Turbo Ridge: a 3D racing game. It is one offline web page (built from
// tools/turbo) shown full screen inside the app; it keeps its own career and best
// times, and tells the app when a race ends so coins can be paid.
import React, { useEffect, useRef, useState } from 'react';
import {
  AppState,
  BackHandler,
  NativeModules,
  StatusBar,
  StyleSheet,
  View,
} from 'react-native';
import { WebView } from 'react-native-webview';
import { useRewardedAd } from '../ads';
import { REWARD_COINS } from '../adsLogic';
import { PRICES, buy } from '../shop';
import ShopScreen from './shop/ShopScreen';

const PAGE = { uri: 'file:///android_asset/turbo/index.html' };
// coins for finishing 1st, 2nd and 3rd
export const RACE_COINS = [15, 10, 5];

export default function Turbo({ progress, setProgress, onHome }) {
  const web = useRef(null);
  // the shop lies over the game; `car` is the one the game has selected
  const [shopCar, setShopCar] = useState(null);
  const [shopTab, setShopTab] = useState('Offers');
  const shopOpen = useRef(false);
  const run = code => web.current?.injectJavaScript(`${code};true;`);

  // the screens are drawn wide, so the phone is held sideways here only
  useEffect(() => {
    NativeModules.Reminders?.landscape?.(true);
    return () => NativeModules.Reminders?.landscape?.(false);
  }, []);

  // coins and what has been bought, so the game can lock and sell cars and maps
  const shop = JSON.stringify({
    coins: progress.coins,
    owned: progress.owned ?? [],
    prices: PRICES,
  });
  const sendShop = () => run(`window.appShop && window.appShop(${shop})`);
  useEffect(sendShop, [shop]);

  // the game shows its "watch an ad" buttons only while an ad is ready
  const ad = useRewardedAd();
  const offerAd = () =>
    run(`window.appAdReady && window.appAdReady(${ad.ready}, ${REWARD_COINS})`);
  useEffect(offerAd, [ad.ready]);

  const watchAd = () => {
    run('window.appActive && window.appActive(false)');
    ad.watch(
      () => {
        setProgress(p => ({ ...p, coins: p.coins + REWARD_COINS }));
        run(`window.appRewarded && window.appRewarded(${REWARD_COINS})`);
      },
      () => run('window.appActive && window.appActive(true)'),
    );
  };

  const openShop = (car, tab) => {
    setShopTab(tab || 'Offers');
    shopOpen.current = true;
    setShopCar(car);
    run('window.appActive && window.appActive(false)');
  };
  const closeShop = () => {
    shopOpen.current = false;
    setShopCar(null);
    run('window.appActive && window.appActive(true)');
  };
  const pickCar = car => {
    setShopCar(car);
    run(`window.appPickCar && window.appPickCar(${JSON.stringify(car)})`);
  };

  useEffect(() => {
    const back = BackHandler.addEventListener('hardwareBackPress', () => {
      if (shopOpen.current) closeShop();
      else run('window.appBack && window.appBack()');
      return true;
    });
    const state = AppState.addEventListener('change', next =>
      run(`window.appActive && window.appActive(${next === 'active'})`),
    );
    return () => {
      back.remove();
      state.remove();
    };
    // set up once: it only reads refs
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  const onMessage = event => {
    let message;
    try {
      message = JSON.parse(event.nativeEvent.data);
    } catch (e) {
      return;
    }
    if (message.type === 'exit') onHome();
    if (message.type === 'shop') openShop(message.car || 'falcon', message.tab);
    if (message.type === 'ad') watchAd();
    if (message.type === 'adState') offerAd();
    if (message.type === 'buy') {
      setProgress(p => buy(p, message.kind, message.id));
    }
    const coins = RACE_COINS[message.place - 1];
    if (message.type === 'finish' && coins) {
      setProgress(p => ({ ...p, coins: p.coins + coins }));
    }
  };

  return (
    <View style={styles.root}>
      <StatusBar hidden />
      <WebView
        ref={web}
        source={PAGE}
        originWhitelist={['file://*']}
        onMessage={onMessage}
        onLoadEnd={() => {
          sendShop();
          offerAd();
        }}
        injectedJavaScriptBeforeContentLoaded={`window.APP_MUTED=${!progress
          .settings.sound};window.APP_SHOP=${shop};true;`}
        javaScriptEnabled
        domStorageEnabled
        allowFileAccess
        mediaPlaybackRequiresUserAction={false}
        setSupportMultipleWindows={false}
        overScrollMode="never"
        style={styles.web}
      />
      {!!shopCar && (
        <ShopScreen
          progress={progress}
          setProgress={setProgress}
          ad={ad}
          selected={shopCar}
          onSelect={pickCar}
          onClose={closeShop}
          startTab={shopTab}
        />
      )}
    </View>
  );
}

const styles = StyleSheet.create({
  root: { flex: 1, backgroundColor: '#0b0e1a' },
  web: { flex: 1, backgroundColor: '#0b0e1a' },
});
