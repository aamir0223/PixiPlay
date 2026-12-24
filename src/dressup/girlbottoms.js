// The girl's skirts, shorts and trousers, cut from the artist's sheets. Each
// style comes in six colors:
// [name, places, [x, y, width, height], [[swatch, wish color, picture], …]]
import React from 'react';
import Fade from './Fade';
import { shade } from './boytops';

const LIST = [
  [
    'Smart belt trousers',
    ['school', 'party'],
    [61.0, 190, 78, 104],
    [
      ['#385276', '#4aa3ff', require('../art/girlbottoms/gb01_1.webp')],
      ['#8a2e33', '#e5484d', require('../art/girlbottoms/gb01_2.webp')],
      ['#5b6c42', '#5fbf4a', require('../art/girlbottoms/gb01_3.webp')],
      ['#b39c7e', '#d8b98a', require('../art/girlbottoms/gb01_4.webp')],
      ['#8b5732', '#ff9f43', require('../art/girlbottoms/gb01_5.webp')],
      ['#3f3740', '#2d2340', require('../art/girlbottoms/gb01_6.webp')],
    ],
  ],
  [
    'Office trousers',
    ['school', 'party'],
    [61.0, 190, 78, 104],
    [
      ['#375275', '#4aa3ff', require('../art/girlbottoms/gb02_1.webp')],
      ['#8b2e33', '#e5484d', require('../art/girlbottoms/gb02_2.webp')],
      ['#5b6c42', '#5fbf4a', require('../art/girlbottoms/gb02_3.webp')],
      ['#b39c7f', '#d8b98a', require('../art/girlbottoms/gb02_4.webp')],
      ['#8b5631', '#ff9f43', require('../art/girlbottoms/gb02_5.webp')],
      ['#3d373f', '#2d2340', require('../art/girlbottoms/gb02_6.webp')],
    ],
  ],
  [
    'Culottes',
    ['party', 'beach'],
    [60.0, 190, 80, 84],
    [
      ['#3b5981', '#4aa3ff', require('../art/girlbottoms/gb03_1.webp')],
      ['#932e34', '#e5484d', require('../art/girlbottoms/gb03_2.webp')],
      ['#617344', '#5fbf4a', require('../art/girlbottoms/gb03_3.webp')],
      ['#dab25c', '#ffcf3f', require('../art/girlbottoms/gb03_4.webp')],
      ['#8c5730', '#ff9f43', require('../art/girlbottoms/gb03_5.webp')],
      ['#403842', '#2d2340', require('../art/girlbottoms/gb03_6.webp')],
    ],
  ],
  [
    'Stripe trousers',
    ['sport', 'party'],
    [61.0, 190, 78, 104],
    [
      ['#2c3b53', '#4aa3ff', require('../art/girlbottoms/gb04_1.webp')],
      ['#78282e', '#e5484d', require('../art/girlbottoms/gb04_2.webp')],
      ['#4e5c3a', '#5fbf4a', require('../art/girlbottoms/gb04_3.webp')],
      ['#b59f81', '#d8b98a', require('../art/girlbottoms/gb04_4.webp')],
      ['#71482c', '#ff9f43', require('../art/girlbottoms/gb04_5.webp')],
      ['#3b363e', '#2d2340', require('../art/girlbottoms/gb04_6.webp')],
    ],
  ],
  [
    'Chino pants',
    ['school', 'winter'],
    [61.0, 190, 78, 104],
    [
      ['#405f85', '#4aa3ff', require('../art/girlbottoms/gb05_1.webp')],
      ['#8e2e33', '#e5484d', require('../art/girlbottoms/gb05_2.webp')],
      ['#5e7042', '#5fbf4a', require('../art/girlbottoms/gb05_3.webp')],
      ['#b8a07f', '#d8b98a', require('../art/girlbottoms/gb05_4.webp')],
      ['#9c6539', '#ff9f43', require('../art/girlbottoms/gb05_5.webp')],
      ['#3e3a40', '#2d2340', require('../art/girlbottoms/gb05_6.webp')],
    ],
  ],
  [
    'Blue jeans',
    ['school', 'winter'],
    [61.0, 190, 78, 104],
    [
      ['#415b79', '#4aa3ff', require('../art/girlbottoms/gb06_1.webp')],
      ['#354a62', '#e5484d', require('../art/girlbottoms/gb06_2.webp')],
      ['#505e3c', '#5fbf4a', require('../art/girlbottoms/gb06_3.webp')],
      ['#49627d', '#d8b98a', require('../art/girlbottoms/gb06_4.webp')],
      ['#7f4f2e', '#ff9f43', require('../art/girlbottoms/gb06_5.webp')],
      ['#3e3843', '#2d2340', require('../art/girlbottoms/gb06_6.webp')],
    ],
  ],
  [
    'Flared jeans',
    ['party', 'school'],
    [58.5, 190, 83, 104],
    [
      ['#3f5e84', '#4aa3ff', require('../art/girlbottoms/gb07_1.webp')],
      ['#8e2e33', '#e5484d', require('../art/girlbottoms/gb07_2.webp')],
      ['#5e7042', '#5fbf4a', require('../art/girlbottoms/gb07_3.webp')],
      ['#b59e7e', '#d8b98a', require('../art/girlbottoms/gb07_4.webp')],
      ['#975f34', '#ff9f43', require('../art/girlbottoms/gb07_5.webp')],
      ['#3f3941', '#2d2340', require('../art/girlbottoms/gb07_6.webp')],
    ],
  ],
  [
    'Jogger pants',
    ['sport', 'winter'],
    [61.0, 190, 78, 104],
    [
      ['#405d83', '#4aa3ff', require('../art/girlbottoms/gb08_1.webp')],
      ['#8e2f34', '#e5484d', require('../art/girlbottoms/gb08_2.webp')],
      ['#5e7043', '#5fbf4a', require('../art/girlbottoms/gb08_3.webp')],
      ['#b39d7d', '#d8b98a', require('../art/girlbottoms/gb08_4.webp')],
      ['#976035', '#ff9f43', require('../art/girlbottoms/gb08_5.webp')],
      ['#403b42', '#2d2340', require('../art/girlbottoms/gb08_6.webp')],
    ],
  ],
  [
    'Pleated skirt',
    ['school', 'party'],
    [57.0, 190, 86, 70],
    [
      ['#3d5d84', '#4aa3ff', require('../art/girlbottoms/gb09_1.webp')],
      ['#8d2930', '#e5484d', require('../art/girlbottoms/gb09_2.webp')],
      ['#5f7644', '#5fbf4a', require('../art/girlbottoms/gb09_3.webp')],
      ['#b89f7c', '#d8b98a', require('../art/girlbottoms/gb09_4.webp')],
      ['#834f2c', '#ff9f43', require('../art/girlbottoms/gb09_5.webp')],
      ['#403944', '#2d2340', require('../art/girlbottoms/gb09_6.webp')],
    ],
  ],
  [
    'Skater skirt',
    ['party', 'beach'],
    [57.0, 190, 86, 70],
    [
      ['#41648e', '#4aa3ff', require('../art/girlbottoms/gb10_1.webp')],
      ['#972d35', '#e5484d', require('../art/girlbottoms/gb10_2.webp')],
      ['#617944', '#5fbf4a', require('../art/girlbottoms/gb10_3.webp')],
      ['#e1b95e', '#ffcf3f', require('../art/girlbottoms/gb10_4.webp')],
      ['#a26537', '#ff9f43', require('../art/girlbottoms/gb10_5.webp')],
      ['#423945', '#2d2340', require('../art/girlbottoms/gb10_6.webp')],
    ],
  ],
  [
    'Pencil skirt',
    ['party', 'school'],
    [63.0, 190, 74, 80],
    [
      ['#43648c', '#4aa3ff', require('../art/girlbottoms/gb11_1.webp')],
      ['#972e35', '#e5484d', require('../art/girlbottoms/gb11_2.webp')],
      ['#607842', '#5fbf4a', require('../art/girlbottoms/gb11_3.webp')],
      ['#e1b95e', '#ffcf3f', require('../art/girlbottoms/gb11_4.webp')],
      ['#8d5530', '#ff9f43', require('../art/girlbottoms/gb11_5.webp')],
      ['#3f3743', '#2d2340', require('../art/girlbottoms/gb11_6.webp')],
    ],
  ],
  [
    'Ruffle skirt',
    ['party', 'beach'],
    [57.0, 190, 86, 70],
    [
      ['#3f6188', '#4aa3ff', require('../art/girlbottoms/gb12_1.webp')],
      ['#902b33', '#e5484d', require('../art/girlbottoms/gb12_2.webp')],
      ['#597442', '#5fbf4a', require('../art/girlbottoms/gb12_3.webp')],
      ['#d6af5a', '#ffcf3f', require('../art/girlbottoms/gb12_4.webp')],
      ['#cc652b', '#ff9f43', require('../art/girlbottoms/gb12_5.webp')],
      ['#3f3743', '#2d2340', require('../art/girlbottoms/gb12_6.webp')],
    ],
  ],
  [
    'Wide shorts',
    ['beach', 'school'],
    [60.0, 190, 80, 84],
    [
      ['#43668e', '#4aa3ff', require('../art/girlbottoms/gb13_1.webp')],
      ['#962e36', '#e5484d', require('../art/girlbottoms/gb13_2.webp')],
      ['#607843', '#5fbf4a', require('../art/girlbottoms/gb13_3.webp')],
      ['#c2aa87', '#d8b98a', require('../art/girlbottoms/gb13_4.webp')],
      ['#a86939', '#ff9f43', require('../art/girlbottoms/gb13_5.webp')],
      ['#403943', '#2d2340', require('../art/girlbottoms/gb13_6.webp')],
    ],
  ],
  [
    'Cargo pants',
    ['winter', 'sport'],
    [61.0, 190, 78, 104],
    [
      ['#3d5e85', '#4aa3ff', require('../art/girlbottoms/gb14_1.webp')],
      ['#8a2a32', '#e5484d', require('../art/girlbottoms/gb14_2.webp')],
      ['#5d7443', '#5fbf4a', require('../art/girlbottoms/gb14_3.webp')],
      ['#b39c7c', '#d8b98a', require('../art/girlbottoms/gb14_4.webp')],
      ['#8d562f', '#ff9f43', require('../art/girlbottoms/gb14_5.webp')],
      ['#403844', '#2d2340', require('../art/girlbottoms/gb14_6.webp')],
    ],
  ],
  [
    'Leggings',
    ['sport'],
    [61.0, 190, 78, 104],
    [
      ['#42638b', '#4aa3ff', require('../art/girlbottoms/gb15_1.webp')],
      ['#933036', '#e5484d', require('../art/girlbottoms/gb15_2.webp')],
      ['#5d7646', '#5fbf4a', require('../art/girlbottoms/gb15_3.webp')],
      ['#c0a98a', '#d8b98a', require('../art/girlbottoms/gb15_4.webp')],
      ['#955c34', '#ff9f43', require('../art/girlbottoms/gb15_5.webp')],
      ['#3f3943', '#2d2340', require('../art/girlbottoms/gb15_6.webp')],
    ],
  ],
  [
    'Ripped jeans',
    ['school', 'party'],
    [61.0, 190, 78, 104],
    [
      ['#4a698e', '#4aa3ff', require('../art/girlbottoms/gb16_1.webp')],
      ['#93323a', '#e5484d', require('../art/girlbottoms/gb16_2.webp')],
      ['#517649', '#5fbf4a', require('../art/girlbottoms/gb16_3.webp')],
      ['#b6a081', '#d8b98a', require('../art/girlbottoms/gb16_4.webp')],
      ['#996137', '#ff9f43', require('../art/girlbottoms/gb16_5.webp')],
      ['#48404d', '#2d2340', require('../art/girlbottoms/gb16_6.webp')],
    ],
  ],
  [
    'Wrap skirt',
    ['beach', 'party'],
    [60.0, 190, 80, 64],
    [
      ['#466890', '#4aa3ff', require('../art/girlbottoms/gb17_1.webp')],
      ['#952c35', '#e5484d', require('../art/girlbottoms/gb17_2.webp')],
      ['#587241', '#5fbf4a', require('../art/girlbottoms/gb17_3.webp')],
      ['#c7aa7f', '#d8b98a', require('../art/girlbottoms/gb17_4.webp')],
      ['#935932', '#ff9f43', require('../art/girlbottoms/gb17_5.webp')],
      ['#433947', '#2d2340', require('../art/girlbottoms/gb17_6.webp')],
    ],
  ],
  [
    'Denim skirt',
    ['beach', 'school'],
    [60.0, 190, 80, 64],
    [
      ['#4a6c94', '#4aa3ff', require('../art/girlbottoms/gb18_1.webp')],
      ['#99313a', '#e5484d', require('../art/girlbottoms/gb18_2.webp')],
      ['#5e7a45', '#5fbf4a', require('../art/girlbottoms/gb18_3.webp')],
      ['#d8b261', '#ffcf3f', require('../art/girlbottoms/gb18_4.webp')],
      ['#945a33', '#ff9f43', require('../art/girlbottoms/gb18_5.webp')],
      ['#483e4d', '#2d2340', require('../art/girlbottoms/gb18_6.webp')],
    ],
  ],
  [
    'Check skirt',
    ['school', 'party'],
    [57.0, 190, 86, 70],
    [
      ['#3e5a7d', '#4aa3ff', require('../art/girlbottoms/gb19_1.webp')],
      ['#892931', '#e5484d', require('../art/girlbottoms/gb19_2.webp')],
      ['#516c3f', '#5fbf4a', require('../art/girlbottoms/gb19_3.webp')],
      ['#bb8b44', '#d8b98a', require('../art/girlbottoms/gb19_4.webp')],
      ['#864f2c', '#ff9f43', require('../art/girlbottoms/gb19_5.webp')],
      ['#483c4b', '#2d2340', require('../art/girlbottoms/gb19_6.webp')],
    ],
  ],
  [
    'Paperbag shorts',
    ['beach', 'party'],
    [60.0, 190, 80, 62],
    [
      ['#45678d', '#4aa3ff', require('../art/girlbottoms/gb20_1.webp')],
      ['#932b34', '#e5484d', require('../art/girlbottoms/gb20_2.webp')],
      ['#5b7c47', '#5fbf4a', require('../art/girlbottoms/gb20_3.webp')],
      ['#c5a87e', '#d8b98a', require('../art/girlbottoms/gb20_4.webp')],
      ['#cd672f', '#ff9f43', require('../art/girlbottoms/gb20_5.webp')],
      ['#423946', '#2d2340', require('../art/girlbottoms/gb20_6.webp')],
    ],
  ],
  [
    'Skort',
    ['sport', 'beach'],
    [60.0, 190, 80, 62],
    [
      ['#476b92', '#4aa3ff', require('../art/girlbottoms/gb21_1.webp')],
      ['#972d36', '#e5484d', require('../art/girlbottoms/gb21_2.webp')],
      ['#5c7844', '#5fbf4a', require('../art/girlbottoms/gb21_3.webp')],
      ['#ccb188', '#d8b98a', require('../art/girlbottoms/gb21_4.webp')],
      ['#a66536', '#ff9f43', require('../art/girlbottoms/gb21_5.webp')],
      ['#433a47', '#2d2340', require('../art/girlbottoms/gb21_6.webp')],
    ],
  ],
  [
    'Capri jeans',
    ['beach', 'school'],
    [61.0, 190, 78, 92],
    [
      ['#44668e', '#4aa3ff', require('../art/girlbottoms/gb22_1.webp')],
      ['#922c35', '#e5484d', require('../art/girlbottoms/gb22_2.webp')],
      ['#577042', '#5fbf4a', require('../art/girlbottoms/gb22_3.webp')],
      ['#c1a886', '#d8b98a', require('../art/girlbottoms/gb22_4.webp')],
      ['#945a32', '#ff9f43', require('../art/girlbottoms/gb22_5.webp')],
      ['#423947', '#2d2340', require('../art/girlbottoms/gb22_6.webp')],
    ],
  ],
  [
    'Palazzo pants',
    ['party', 'school'],
    [60.0, 190, 80, 84],
    [
      ['#496d95', '#4aa3ff', require('../art/girlbottoms/gb23_1.webp')],
      ['#972d36', '#e5484d', require('../art/girlbottoms/gb23_2.webp')],
      ['#5c7843', '#5fbf4a', require('../art/girlbottoms/gb23_3.webp')],
      ['#c8af89', '#d8b98a', require('../art/girlbottoms/gb23_4.webp')],
      ['#9c6034', '#ff9f43', require('../art/girlbottoms/gb23_5.webp')],
      ['#423847', '#2d2340', require('../art/girlbottoms/gb23_6.webp')],
    ],
  ],
  [
    'Track pants',
    ['sport', 'winter'],
    [61.0, 190, 78, 104],
    [
      ['#507094', '#4aa3ff', require('../art/girlbottoms/gb24_1.webp')],
      ['#9c3a41', '#e5484d', require('../art/girlbottoms/gb24_2.webp')],
      ['#4e7e4a', '#5fbf4a', require('../art/girlbottoms/gb24_3.webp')],
      ['#c3a57b', '#d8b98a', require('../art/girlbottoms/gb24_4.webp')],
      ['#a76e45', '#ff9f43', require('../art/girlbottoms/gb24_5.webp')],
      ['#493d4f', '#2d2340', require('../art/girlbottoms/gb24_6.webp')],
    ],
  ],
  [
    'Belted skirt',
    ['party', 'school'],
    [57.0, 190, 86, 70],
    [
      ['#4b6e96', '#4aa3ff', require('../art/girlbottoms/gb25_1.webp')],
      ['#972c36', '#e5484d', require('../art/girlbottoms/gb25_2.webp')],
      ['#577440', '#5fbf4a', require('../art/girlbottoms/gb25_3.webp')],
      ['#cdaf7f', '#d8b98a', require('../art/girlbottoms/gb25_4.webp')],
      ['#9d5d32', '#ff9f43', require('../art/girlbottoms/gb25_5.webp')],
      ['#4a3e50', '#2d2340', require('../art/girlbottoms/gb25_6.webp')],
    ],
  ],
  [
    'Tiered skirt',
    ['party', 'beach'],
    [57.0, 190, 86, 70],
    [
      ['#496c94', '#4aa3ff', require('../art/girlbottoms/gb26_1.webp')],
      ['#952b36', '#e5484d', require('../art/girlbottoms/gb26_2.webp')],
      ['#577441', '#5fbf4a', require('../art/girlbottoms/gb26_3.webp')],
      ['#d6ad58', '#ffcf3f', require('../art/girlbottoms/gb26_4.webp')],
      ['#9b5b30', '#ff9f43', require('../art/girlbottoms/gb26_5.webp')],
      ['#493e4f', '#2d2340', require('../art/girlbottoms/gb26_6.webp')],
    ],
  ],
  [
    'Cord trousers',
    ['winter', 'school'],
    [61.0, 190, 78, 91.8],
    [
      ['#476a91', '#4aa3ff', require('../art/girlbottoms/gb27_1.webp')],
      ['#922a34', '#e5484d', require('../art/girlbottoms/gb27_2.webp')],
      ['#577340', '#5fbf4a', require('../art/girlbottoms/gb27_3.webp')],
      ['#c8a66f', '#d8b98a', require('../art/girlbottoms/gb27_4.webp')],
      ['#995a30', '#ff9f43', require('../art/girlbottoms/gb27_5.webp')],
      ['#4a3e4f', '#2d2340', require('../art/girlbottoms/gb27_6.webp')],
    ],
  ],
  [
    'Cargo joggers',
    ['winter', 'sport'],
    [61.0, 190, 78, 84.6],
    [
      ['#43668e', '#4aa3ff', require('../art/girlbottoms/gb28_1.webp')],
      ['#932733', '#e5484d', require('../art/girlbottoms/gb28_2.webp')],
      ['#57743f', '#5fbf4a', require('../art/girlbottoms/gb28_3.webp')],
      ['#caaa74', '#d8b98a', require('../art/girlbottoms/gb28_4.webp')],
      ['#d06228', '#ff9f43', require('../art/girlbottoms/gb28_5.webp')],
      ['#483c4e', '#2d2340', require('../art/girlbottoms/gb28_6.webp')],
    ],
  ],
  [
    'Bike shorts',
    ['sport', 'beach'],
    [60.0, 190, 80, 62],
    [
      ['#4b719a', '#4aa3ff', require('../art/girlbottoms/gb29_1.webp')],
      ['#9f2e38', '#e5484d', require('../art/girlbottoms/gb29_2.webp')],
      ['#658444', '#5fbf4a', require('../art/girlbottoms/gb29_3.webp')],
      ['#d3b689', '#d8b98a', require('../art/girlbottoms/gb29_4.webp')],
      ['#aa6535', '#ff9f43', require('../art/girlbottoms/gb29_5.webp')],
      ['#483c4d', '#2d2340', require('../art/girlbottoms/gb29_6.webp')],
    ],
  ],
  [
    'Button skirt',
    ['school', 'party'],
    [57.0, 190, 86, 70],
    [
      ['#496d95', '#4aa3ff', require('../art/girlbottoms/gb30_1.webp')],
      ['#962b35', '#e5484d', require('../art/girlbottoms/gb30_2.webp')],
      ['#5a7942', '#5fbf4a', require('../art/girlbottoms/gb30_3.webp')],
      ['#ccaf83', '#d8b98a', require('../art/girlbottoms/gb30_4.webp')],
      ['#a26134', '#ff9f43', require('../art/girlbottoms/gb30_5.webp')],
      ['#493d4e', '#2d2340', require('../art/girlbottoms/gb30_6.webp')],
    ],
  ],
  [
    'Pleated culottes',
    ['party', 'school'],
    [60.0, 190, 80, 78.9],
    [
      ['#4b7098', '#4aa3ff', require('../art/girlbottoms/gb31_1.webp')],
      ['#9a2d37', '#e5484d', require('../art/girlbottoms/gb31_2.webp')],
      ['#597841', '#5fbf4a', require('../art/girlbottoms/gb31_3.webp')],
      ['#ccae81', '#d8b98a', require('../art/girlbottoms/gb31_4.webp')],
      ['#a06033', '#ff9f43', require('../art/girlbottoms/gb31_5.webp')],
      ['#4a3e4f', '#2d2340', require('../art/girlbottoms/gb31_6.webp')],
    ],
  ],
  [
    'Stirrup leggings',
    ['sport'],
    [61.0, 190, 78, 104],
    [
      ['#4b6f96', '#4aa3ff', require('../art/girlbottoms/gb32_1.webp')],
      ['#9a2f38', '#e5484d', require('../art/girlbottoms/gb32_2.webp')],
      ['#457f4b', '#5fbf4a', require('../art/girlbottoms/gb32_3.webp')],
      ['#ceb185', '#d8b98a', require('../art/girlbottoms/gb32_4.webp')],
      ['#a36336', '#ff9f43', require('../art/girlbottoms/gb32_5.webp')],
      ['#493d4f', '#2d2340', require('../art/girlbottoms/gb32_6.webp')],
    ],
  ],
  [
    'Long pleated skirt',
    ['party', 'winter'],
    [57.0, 190, 86, 70],
    [
      ['#4c709a', '#4aa3ff', require('../art/girlbottoms/gb33_1.webp')],
      ['#982a36', '#e5484d', require('../art/girlbottoms/gb33_2.webp')],
      ['#5a7741', '#5fbf4a', require('../art/girlbottoms/gb33_3.webp')],
      ['#d1b282', '#d8b98a', require('../art/girlbottoms/gb33_4.webp')],
      ['#9f5f32', '#ff9f43', require('../art/girlbottoms/gb33_5.webp')],
      ['#4d4153', '#2d2340', require('../art/girlbottoms/gb33_6.webp')],
    ],
  ],
  [
    'Cargo skirt',
    ['school', 'sport'],
    [60.0, 190, 80, 64],
    [
      ['#466b94', '#4aa3ff', require('../art/girlbottoms/gb34_1.webp')],
      ['#962834', '#e5484d', require('../art/girlbottoms/gb34_2.webp')],
      ['#5c7b42', '#5fbf4a', require('../art/girlbottoms/gb34_3.webp')],
      ['#d2b178', '#d8b98a', require('../art/girlbottoms/gb34_4.webp')],
      ['#9c5b2f', '#ff9f43', require('../art/girlbottoms/gb34_5.webp')],
      ['#4c4052', '#2d2340', require('../art/girlbottoms/gb34_6.webp')],
    ],
  ],
  [
    'Swing culottes',
    ['party', 'beach'],
    [60.0, 190, 80, 83.3],
    [
      ['#4e729b', '#4aa3ff', require('../art/girlbottoms/gb35_1.webp')],
      ['#9f2e39', '#e5484d', require('../art/girlbottoms/gb35_2.webp')],
      ['#678546', '#5fbf4a', require('../art/girlbottoms/gb35_3.webp')],
      ['#d7b989', '#d8b98a', require('../art/girlbottoms/gb35_4.webp')],
      ['#a66334', '#ff9f43', require('../art/girlbottoms/gb35_5.webp')],
      ['#4d4053', '#2d2340', require('../art/girlbottoms/gb35_6.webp')],
    ],
  ],
  [
    'Quilted pants',
    ['winter'],
    [61.0, 190, 78, 104],
    [
      ['#476c95', '#4aa3ff', require('../art/girlbottoms/gb36_1.webp')],
      ['#952834', '#e5484d', require('../art/girlbottoms/gb36_2.webp')],
      ['#597841', '#5fbf4a', require('../art/girlbottoms/gb36_3.webp')],
      ['#d1ac67', '#d8b98a', require('../art/girlbottoms/gb36_4.webp')],
      ['#d86225', '#ff9f43', require('../art/girlbottoms/gb36_5.webp')],
      ['#4b3f52', '#2d2340', require('../art/girlbottoms/gb36_6.webp')],
    ],
  ],
  [
    'Sailor shorts',
    ['beach', 'party'],
    [60.0, 190, 80, 62],
    [
      ['#466b94', '#4aa3ff', require('../art/girlbottoms/gb37_1.webp')],
      ['#942934', '#e5484d', require('../art/girlbottoms/gb37_2.webp')],
      ['#5b7843', '#5fbf4a', require('../art/girlbottoms/gb37_3.webp')],
      ['#cbad7e', '#d8b98a', require('../art/girlbottoms/gb37_4.webp')],
      ['#9e5d31', '#ff9f43', require('../art/girlbottoms/gb37_5.webp')],
      ['#4c4052', '#2d2340', require('../art/girlbottoms/gb37_6.webp')],
    ],
  ],
  [
    'Button capris',
    ['beach', 'school'],
    [61.0, 190, 78, 92],
    [
      ['#4e749d', '#4aa3ff', require('../art/girlbottoms/gb38_1.webp')],
      ['#9e2d38', '#e5484d', require('../art/girlbottoms/gb38_2.webp')],
      ['#668444', '#5fbf4a', require('../art/girlbottoms/gb38_3.webp')],
      ['#d6b888', '#d8b98a', require('../art/girlbottoms/gb38_4.webp')],
      ['#a56233', '#ff9f43', require('../art/girlbottoms/gb38_5.webp')],
      ['#4b3f52', '#2d2340', require('../art/girlbottoms/gb38_6.webp')],
    ],
  ],
  [
    'Running shorts',
    ['sport', 'beach'],
    [60.0, 190, 80, 61.7],
    [
      ['#4a6f98', '#4aa3ff', require('../art/girlbottoms/gb39_1.webp')],
      ['#98323e', '#e5484d', require('../art/girlbottoms/gb39_2.webp')],
      ['#488a54', '#5fbf4a', require('../art/girlbottoms/gb39_3.webp')],
      ['#d1aa58', '#ffcf3f', require('../art/girlbottoms/gb39_4.webp')],
      ['#a4663b', '#ff9f43', require('../art/girlbottoms/gb39_5.webp')],
      ['#4f4256', '#2d2340', require('../art/girlbottoms/gb39_6.webp')],
    ],
  ],
  [
    'Flowy shorts',
    ['beach', 'school'],
    [60.0, 190, 80, 82.1],
    [
      ['#4d729b', '#4aa3ff', require('../art/girlbottoms/gb40_1.webp')],
      ['#9f2f3a', '#e5484d', require('../art/girlbottoms/gb40_2.webp')],
      ['#478651', '#5fbf4a', require('../art/girlbottoms/gb40_3.webp')],
      ['#d5b787', '#d8b98a', require('../art/girlbottoms/gb40_4.webp')],
      ['#a76335', '#ff9f43', require('../art/girlbottoms/gb40_5.webp')],
      ['#4e4255', '#2d2340', require('../art/girlbottoms/gb40_6.webp')],
    ],
  ],
];

export const GIRL_BOTTOMS = Object.fromEntries(
  LIST.map(([name, tags, [x, y, width, height, bib], list], i) => {
    const id = `gb${i + 1}`;
    const shades = list.map(([hex, like, image]) => ({ hex, like, image }));
    // The body is not drawn from this piece's waist to its hem, so none of
    // it peeks out beside the cloth. A skirt's hem is often higher on one side.
    const cover = [
      y + 3,
      y + height - (/skirt|skort|culottes/i.test(name) ? 14 : 4),
    ];
    const piece = { name, slot: 'bottom', tags, shades, bib, cover };
    piece.draw = color => (
      <Fade
        key={id}
        href={shade(piece, color).image}
        x={x}
        y={y}
        width={width}
        height={height}
      />
    );
    return [id, piece];
  }),
);
