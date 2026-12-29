// The Turbo Ridge shop. It draws what products.js lists and changes progress
// only through logic.js, using the app's own coins and owned cars.
import React, { useContext, useEffect, useState } from 'react';
import { Pressable, ScrollView, useWindowDimensions, View } from 'react-native';
import { SafeAreaInsetsContext } from 'react-native-safe-area-context';
import { Text } from '../../text';
import { PRICES, owns } from '../../shop';
import { REWARD_COINS } from '../../adsLogic';
import { Button, Card, Pic, Stat } from './parts';
import { styles } from './styles';
import { BILLING_READY, CARS, DAILY, MONEY_PACKS } from './products';
import { buyCar, carProblem, claimDaily, dailyWait, timeLeft } from './logic';

const TABS = ['Offers', 'Coins', 'Gems', 'Cars'];
const CAR_ART = {
  falcon: require('../../art/turbo/car-red.webp'),
  bolt: require('../../art/turbo/car-yellow.webp'),
  viper: require('../../art/turbo/car-green.webp'),
  comet: require('../../art/turbo/car-blue.webp'),
};
const ART = {
  coin: require('../../art/turbo/coin.webp'),
  coins: require('../../art/turbo/coins.webp'),
  gem: require('../../art/turbo/gem.webp'),
  gems: require('../../art/turbo/gems.webp'),
  gift: require('../../art/turbo/gift.webp'),
  clapper: require('../../art/turbo/clapper.webp'),
  starter: require('../../art/turbo/starter.webp'),
  packart: require('../../art/turbo/packart.webp'),
};
const TAB_ART = {
  Offers: require('../../art/turbo/tab-offers.webp'),
  Coins: require('../../art/turbo/tab-coins.webp'),
  Gems: require('../../art/turbo/tab-gems.webp'),
  Cars: require('../../art/turbo/tab-cars.webp'),
};

const NO_EDGE = { top: 0, bottom: 0, left: 0, right: 0 };

const amounts = pack =>
  [pack.coins && `${pack.coins} coins`, pack.gems && `${pack.gems} gems`]
    .filter(Boolean)
    .join(' + ');

// A real-money pack. There is deliberately no way to "buy" one yet.
function ComingSoon({ pack }) {
  return (
    <Button
      label={BILLING_READY ? pack.price : 'Coming soon'}
      name={`${pack.name}, coming soon`}
      kind="plain"
      disabled
    />
  );
}

function MoneyPack({ pack, image, tone, style }) {
  return (
    <Card title={pack.name} image={image} tone={tone} style={style} compact>
      <Text style={styles.sub}>{amounts(pack)}</Text>
      {!!pack.bonus && <Text style={styles.text}>+{pack.bonus} bonus</Text>}
      <ComingSoon pack={pack} />
    </Card>
  );
}

function Purse({ image, value, label }) {
  return (
    <View style={styles.purse} accessibilityLabel={`${value} ${label}`}>
      <Pic source={image} style={styles.purseIcon} />
      <Text style={styles.purseText}>{value}</Text>
    </View>
  );
}

export default function ShopScreen({
  progress,
  setProgress,
  ad,
  selected,
  onSelect,
  onClose,
  startTab = 'Offers',
}) {
  const { width, height } = useWindowDimensions();
  const wide = width > height;
  const edge = useContext(SafeAreaInsetsContext) ?? NO_EDGE;
  const side = wide ? Math.max(edge.left, edge.right, 18) : 0;
  // four cards in a row, so no page has a card cut off at the side
  const four = wide
    ? { width: Math.floor((width - side * 2 - 92 - 20 - 30) / 4) }
    : null;
  const [tab, setTab] = useState(startTab);
  const [ask, setAsk] = useState(null); // { title, price, yes }
  const [message, setMessage] = useState(null); // { text, bad }
  const [now, setNow] = useState(() => Date.now());

  useEffect(() => {
    const tick = setInterval(() => setNow(Date.now()), 30000);
    return () => clearInterval(tick);
  }, []);
  useEffect(() => {
    if (!message) return undefined;
    const hide = setTimeout(() => setMessage(null), 3000);
    return () => clearTimeout(hide);
  }, [message]);

  const gems = progress.gems ?? 0;
  const wait = dailyWait(progress, now);
  const say = (text, bad) => setMessage({ text, bad });

  const claim = () => {
    const time = Date.now();
    setNow(time);
    if (dailyWait(progress, time) > 0) return;
    setProgress(p => claimDaily(p, time));
    say(`You got ${DAILY.coins} coins and ${DAILY.gems} gems!`);
  };

  // Nothing is paid before the player says yes.
  const offer = (problem, title, price, apply) => {
    if (problem) return say(problem, true);
    setAsk({
      title,
      price,
      yes: () => {
        setProgress(apply);
        say(`${title} is yours!`);
      },
    });
  };

  // Coins are added only from the ad's "reward earned" callback.
  const watch = () =>
    ad.watch(
      () => {
        setProgress(p => ({ ...p, coins: p.coins + REWARD_COINS }));
        say(`You got ${REWARD_COINS} coins!`);
      },
      () => {},
    );

  const dailyCard = style => (
    <Card
      title="Daily Free Reward"
      image={ART.gift}
      tone="purple"
      style={style}
      compact
    >
      <Text style={styles.sub}>
        {DAILY.coins} coins + {DAILY.gems} gems
      </Text>
      {wait > 0 ? (
        <Button
          label={`Again in ${timeLeft(wait)}`}
          name="Claim daily reward"
          kind="green"
          disabled
        />
      ) : (
        <Button
          label="Claim"
          name="Claim daily reward"
          kind="green"
          onPress={claim}
        />
      )}
    </Card>
  );
  const earnCard = style => (
    <Card
      title="Watch & Earn"
      image={ART.clapper}
      tone="orange"
      style={style}
      compact
    >
      <Text style={styles.sub}>Get {REWARD_COINS} coins!</Text>
      {ad.ready ? (
        <Button
          label="▶ Watch"
          name="Watch a video for coins"
          onPress={watch}
        />
      ) : (
        <Button
          label="No video ready yet"
          name="Watch a video for coins"
          kind="plain"
          disabled
        />
      )}
    </Card>
  );

  const starter = MONEY_PACKS.starter;
  const deals = [
    { pack: MONEY_PACKS.coins[2], image: ART.coins, tone: 'orange' },
    { pack: MONEY_PACKS.gems[2], image: ART.gems, tone: 'purple' },
  ];

  const pages = {
    Offers: (
      <View style={styles.stack}>
        <View style={wide ? styles.offers : styles.tallOffers}>
          <View style={[styles.hero, styles.edge_orange, wide && styles.grow]}>
            <Pic source={ART.starter} style={styles.banner} />
            <View style={styles.heroRow}>
              <Pic source={ART.packart} style={styles.heroArt} />
              <Pic source={CAR_ART.falcon} style={styles.heroArt} />
            </View>
            <Text style={styles.sub}>{amounts(starter)}</Text>
            <ComingSoon pack={starter} />
          </View>
          <View style={wide ? styles.offersSide : styles.grid}>
            {dailyCard(wide ? styles.sideCard : four)}
            {earnCard(wide ? styles.sideCard : four)}
          </View>
        </View>
        <Text style={styles.heading}>🏁 Popular Deals</Text>
        <View style={styles.grid}>
          {deals.map(({ pack, image, tone }) => (
            <View
              key={pack.productId}
              style={[styles.deal, styles[`edge_${tone}`]]}
            >
              <Pic source={image} style={styles.dealArt} />
              <View style={styles.grow}>
                <Text style={styles.dealName}>{pack.name}</Text>
                <Text style={styles.sub}>{amounts(pack)}</Text>
              </View>
              <ComingSoon pack={pack} />
            </View>
          ))}
        </View>
      </View>
    ),
    Coins: (
      <View style={styles.grid}>
        {earnCard(four)}
        {MONEY_PACKS.coins.map(pack => (
          <MoneyPack
            key={pack.productId}
            pack={pack}
            image={ART.coins}
            tone="orange"
            style={four}
          />
        ))}
      </View>
    ),
    Gems: (
      <View style={styles.grid}>
        {dailyCard(four)}
        {MONEY_PACKS.gems.map(pack => (
          <MoneyPack
            key={pack.productId}
            pack={pack}
            image={ART.gems}
            tone="purple"
            style={four}
          />
        ))}
      </View>
    ),
    Cars: (
      <View style={styles.grid}>
        {CARS.map(car => {
          const have = owns(progress.owned, 'car', car.id);
          const price = PRICES.car[car.id];
          const inUse = have && selected === car.id;
          return (
            <Card
              key={car.id}
              title={car.name}
              image={CAR_ART[car.id]}
              tone={have ? 'blue' : 'purple'}
              style={four}
              compact
            >
              <Text style={styles.sub}>
                {car.rarity} · {car.note}
              </Text>
              <Stat label="Speed" value={car.top / 70} />
              <Stat label="Pick-up" value={car.acc / 33} />
              <Stat label="Turning" value={car.turn / 2.2} />
              {have ? (
                <Button
                  label={inUse ? '✓ Selected' : 'Select'}
                  name={`Select ${car.name}`}
                  kind="green"
                  disabled={inUse}
                  onPress={() => onSelect(car.id)}
                />
              ) : (
                <Button
                  label={`🔒 Buy · ${price} coins`}
                  name={`Buy ${car.name}`}
                  onPress={() =>
                    offer(
                      carProblem(progress, car.id),
                      car.name,
                      `${price} coins`,
                      p => buyCar(p, car.id),
                    )
                  }
                />
              )}
            </Card>
          );
        })}
      </View>
    ),
  };

  return (
    <View
      style={[
        styles.root,
        {
          paddingTop: edge.top,
          paddingBottom: edge.bottom,
          paddingLeft: side,
          paddingRight: side,
        },
      ]}
    >
      <View style={styles.header}>
        <Pressable
          onPress={onClose}
          accessibilityRole="button"
          accessibilityLabel="Back"
          style={styles.back}
        >
          <Text style={styles.backText}>←</Text>
        </Pressable>
        <Text style={styles.title}>🛒 Shop</Text>
        <Pic
          source={CAR_ART[selected] ?? CAR_ART.falcon}
          style={styles.myCar}
        />
        <Purse image={ART.coin} value={progress.coins} label="coins" />
        <Purse image={ART.gem} value={gems} label="gems" />
      </View>
      <View style={wide ? styles.wide : styles.tall}>
        <View style={wide ? styles.tabsSide : styles.tabsTop}>
          {TABS.map(name => (
            <Pressable
              key={name}
              onPress={() => setTab(name)}
              accessibilityRole="tab"
              accessibilityLabel={name}
              accessibilityState={{ selected: tab === name }}
              style={[styles.tab, tab === name && styles.tabOn]}
            >
              <Pic
                source={TAB_ART[name]}
                style={wide ? styles.tabArt : styles.tabArtSmall}
              />
            </Pressable>
          ))}
        </View>
        <ScrollView
          key={tab}
          style={styles.tall}
          contentContainerStyle={styles.body}
        >
          {pages[tab]}
        </ScrollView>
      </View>
      {!!message && (
        <View
          style={[styles.message, message.bad && styles.messageBad]}
          accessibilityLiveRegion="polite"
        >
          <Text style={styles.messageText}>{message.text}</Text>
        </View>
      )}
      {!!ask && (
        <View style={styles.shade}>
          <Card title={`Buy ${ask.title}?`} style={styles.dialog}>
            <Text style={styles.sub}>It costs {ask.price}.</Text>
            <Button
              label="Buy"
              name="Confirm purchase"
              onPress={() => {
                ask.yes();
                setAsk(null);
              }}
            />
            <Button label="Cancel" kind="plain" onPress={() => setAsk(null)} />
          </Card>
        </View>
      )}
    </View>
  );
}
