// Word lists for Word Search, in friendly themes. Every word is 3 to 8
// capital letters, A to Z only, and appears once in the whole list.
export const THEMES = [
  {
    name: 'Animals',
    words:
      'DOG CAT COW PIG HEN FOX OWL BEE BAT ANT RAT DUCK GOAT LION BEAR FROG FISH SHEEP HORSE TIGER ZEBRA MONKEY RABBIT PARROT',
  },
  {
    name: 'Fruits',
    words:
      'FIG PEAR PLUM LIME KIWI DATE MANGO APPLE GRAPE LEMON PEACH BERRY MELON ORANGE BANANA CHERRY PAPAYA',
  },
  {
    name: 'Colors',
    words:
      'RED TAN BLUE PINK GOLD GRAY GREEN BROWN WHITE BLACK PURPLE YELLOW SILVER',
  },
  {
    name: 'Nature',
    words:
      'SUN SEA MUD ICE SKY TREE RAIN LEAF MOON STAR WIND SNOW LAKE HILL ROCK RIVER CLOUD OCEAN BEACH FOREST FLOWER',
  },
  {
    name: 'Food',
    words:
      'PIE JAM EGG TEA RICE CAKE MILK SOUP BREAD PIZZA PASTA HONEY CANDY BURGER COOKIE CHEESE',
  },
  {
    name: 'At school',
    words:
      'PEN BAG MAP BOOK DESK RULER PAPER CLASS PENCIL TEACHER ERASER MARKER LESSON',
  },
  {
    name: 'Toys and fun',
    words:
      'KITE BALL DOLL GAME ROBOT PUZZLE BLOCKS DRUM CARDS SKATE SWING SLIDE BALLOON',
  },
  {
    name: 'Around town',
    words:
      'BUS CAR VAN SHOP PARK ROAD TRAIN BRIDGE SCHOOL STREET MARKET LIBRARY TAXI TRUCK',
  },
].map(t => ({ name: t.name, words: t.words.split(' ') }));
