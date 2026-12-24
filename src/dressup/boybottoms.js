// The boy's shorts and trousers, cut from the artist's sheets. Each style comes
// in six colors: [name, places, [x, y, width, height, waist], [[swatch, wish
// color, picture], …]]. A waist is given for overalls: everything above it is
// drawn again over the shirt.
import React from 'react';
import Fade from './Fade';
import { shade } from './boytops';

const LIST = [
  [
    'Cargo shorts',
    ['beach', 'school'],
    [61.0, 190, 78, 59.6],
    [
      ['#334c73', '#4aa3ff', require('../art/boybottoms/bb01_1.webp')],
      ['#ae272a', '#e5484d', require('../art/boybottoms/bb01_2.webp')],
      ['#6d743d', '#5fbf4a', require('../art/boybottoms/bb01_3.webp')],
      ['#a78d61', '#d8b98a', require('../art/boybottoms/bb01_4.webp')],
      ['#cc6929', '#ff9f43', require('../art/boybottoms/bb01_5.webp')],
      ['#3f3d40', '#2d2340', require('../art/boybottoms/bb01_6.webp')],
    ],
  ],
  [
    'Rolled denim shorts',
    ['beach', 'school'],
    [61.0, 190, 78, 75.1],
    [
      ['#416288', '#4aa3ff', require('../art/boybottoms/bb02_1.webp')],
      ['#384969', '#e5484d', require('../art/boybottoms/bb02_2.webp')],
      ['#656b3c', '#5fbf4a', require('../art/boybottoms/bb02_3.webp')],
      ['#a98e65', '#d8b98a', require('../art/boybottoms/bb02_4.webp')],
      ['#ab532a', '#ff9f43', require('../art/boybottoms/bb02_5.webp')],
      ['#3e3d3d', '#2d2340', require('../art/boybottoms/bb02_6.webp')],
    ],
  ],
  [
    'Striped joggers',
    ['sport', 'winter'],
    [61.0, 190, 78, 76],
    [
      ['#304263', '#4aa3ff', require('../art/boybottoms/bb03_1.webp')],
      ['#b02b2f', '#e5484d', require('../art/boybottoms/bb03_2.webp')],
      ['#348b59', '#5fbf4a', require('../art/boybottoms/bb03_3.webp')],
      ['#d3a039', '#ffcf3f', require('../art/boybottoms/bb03_4.webp')],
      ['#d76c26', '#ff9f43', require('../art/boybottoms/bb03_5.webp')],
      ['#5e3a7a', '#8b5cf6', require('../art/boybottoms/bb03_6.webp')],
    ],
  ],
  [
    'Turn-up shorts',
    ['beach', 'party'],
    [61.0, 190, 78, 54.7],
    [
      ['#344b6e', '#4aa3ff', require('../art/boybottoms/bb04_1.webp')],
      ['#d2514c', '#e5484d', require('../art/boybottoms/bb04_2.webp')],
      ['#6f7541', '#5fbf4a', require('../art/boybottoms/bb04_3.webp')],
      ['#b49970', '#d8b98a', require('../art/boybottoms/bb04_4.webp')],
      ['#b15729', '#ff9f43', require('../art/boybottoms/bb04_5.webp')],
      ['#533e5e', '#8b5cf6', require('../art/boybottoms/bb04_6.webp')],
    ],
  ],
  [
    'Camo shorts',
    ['beach', 'sport'],
    [61.0, 190, 78, 71.4],
    [
      ['#31537e', '#4aa3ff', require('../art/boybottoms/bb05_1.webp')],
      ['#9d332e', '#e5484d', require('../art/boybottoms/bb05_2.webp')],
      ['#757c47', '#5fbf4a', require('../art/boybottoms/bb05_3.webp')],
      ['#a98b5e', '#d8b98a', require('../art/boybottoms/bb05_4.webp')],
      ['#b45923', '#ff9f43', require('../art/boybottoms/bb05_5.webp')],
      ['#454546', '#2d2340', require('../art/boybottoms/bb05_6.webp')],
    ],
  ],
  [
    'Short overalls',
    ['beach', 'school'],
    [61.0, 154, 78, 87.8, 208],
    [
      ['#43658d', '#4aa3ff', require('../art/boybottoms/bb06_1.webp')],
      ['#c03937', '#e5484d', require('../art/boybottoms/bb06_2.webp')],
      ['#4c7144', '#5fbf4a', require('../art/boybottoms/bb06_3.webp')],
      ['#c89e58', '#d8b98a', require('../art/boybottoms/bb06_4.webp')],
      ['#ab5429', '#ff9f43', require('../art/boybottoms/bb06_5.webp')],
      ['#59416c', '#8b5cf6', require('../art/boybottoms/bb06_6.webp')],
    ],
  ],
  [
    'Running shorts',
    ['sport'],
    [61.0, 190, 78, 57.4],
    [
      ['#2c4268', '#4aa3ff', require('../art/boybottoms/bb07_1.webp')],
      ['#ad2c30', '#e5484d', require('../art/boybottoms/bb07_2.webp')],
      ['#31854a', '#5fbf4a', require('../art/boybottoms/bb07_3.webp')],
      ['#d2a23a', '#ffcf3f', require('../art/boybottoms/bb07_4.webp')],
      ['#cf6828', '#ff9f43', require('../art/boybottoms/bb07_5.webp')],
      ['#6d3c91', '#8b5cf6', require('../art/boybottoms/bb07_6.webp')],
    ],
  ],
  [
    'Surf shorts',
    ['beach'],
    [61.0, 190, 78, 56.6],
    [
      ['#3f87bb', '#4aa3ff', require('../art/boybottoms/bb08_1.webp')],
      ['#b12c30', '#e5484d', require('../art/boybottoms/bb08_2.webp')],
      ['#45924e', '#5fbf4a', require('../art/boybottoms/bb08_3.webp')],
      ['#d4a33d', '#ffcf3f', require('../art/boybottoms/bb08_4.webp')],
      ['#d46b2b', '#ff9f43', require('../art/boybottoms/bb08_5.webp')],
      ['#77459a', '#8b5cf6', require('../art/boybottoms/bb08_6.webp')],
    ],
  ],
  [
    'Dungarees',
    ['school', 'winter'],
    [61.5, 152, 77, 142, 208],
    [
      ['#3c6393', '#4aa3ff', require('../art/boybottoms/bb09_1.webp')],
      ['#a3262a', '#e5484d', require('../art/boybottoms/bb09_2.webp')],
      ['#417147', '#5fbf4a', require('../art/boybottoms/bb09_3.webp')],
      ['#b99b71', '#d8b98a', require('../art/boybottoms/bb09_4.webp')],
      ['#ab562d', '#ff9f43', require('../art/boybottoms/bb09_5.webp')],
      ['#544163', '#8b5cf6', require('../art/boybottoms/bb09_6.webp')],
    ],
  ],
  [
    'Long cargo shorts',
    ['school', 'sport'],
    [61.0, 190, 78, 72.9],
    [
      ['#30466f', '#4aa3ff', require('../art/boybottoms/bb10_1.webp')],
      ['#892327', '#e5484d', require('../art/boybottoms/bb10_2.webp')],
      ['#696f3d', '#5fbf4a', require('../art/boybottoms/bb10_3.webp')],
      ['#ae926a', '#d8b98a', require('../art/boybottoms/bb10_4.webp')],
      ['#824e2c', '#ff9f43', require('../art/boybottoms/bb10_5.webp')],
      ['#383639', '#2d2340', require('../art/boybottoms/bb10_6.webp')],
    ],
  ],
  [
    'Track joggers',
    ['sport', 'winter'],
    [61.0, 190, 78, 74.9],
    [
      ['#2d436c', '#4aa3ff', require('../art/boybottoms/bb11_1.webp')],
      ['#aa292d', '#e5484d', require('../art/boybottoms/bb11_2.webp')],
      ['#43854b', '#5fbf4a', require('../art/boybottoms/bb11_3.webp')],
      ['#dbaa3e', '#ffcf3f', require('../art/boybottoms/bb11_4.webp')],
      ['#d56d2f', '#ff9f43', require('../art/boybottoms/bb11_5.webp')],
      ['#734297', '#8b5cf6', require('../art/boybottoms/bb11_6.webp')],
    ],
  ],
  [
    'Check shorts',
    ['school', 'party'],
    [61.0, 190, 78, 57.1],
    [
      ['#2f588e', '#4aa3ff', require('../art/boybottoms/bb12_1.webp')],
      ['#972025', '#e5484d', require('../art/boybottoms/bb12_2.webp')],
      ['#407e48', '#5fbf4a', require('../art/boybottoms/bb12_3.webp')],
      ['#a47937', '#d8b98a', require('../art/boybottoms/bb12_4.webp')],
      ['#c9632b', '#ff9f43', require('../art/boybottoms/bb12_5.webp')],
      ['#714292', '#8b5cf6', require('../art/boybottoms/bb12_6.webp')],
    ],
  ],
  [
    'Button shorts',
    ['party', 'beach'],
    [61.0, 190, 78, 58.3],
    [
      ['#2b416b', '#4aa3ff', require('../art/boybottoms/bb13_1.webp')],
      ['#aa2a2e', '#e5484d', require('../art/boybottoms/bb13_2.webp')],
      ['#417f49', '#5fbf4a', require('../art/boybottoms/bb13_3.webp')],
      ['#d7a63c', '#ffcf3f', require('../art/boybottoms/bb13_4.webp')],
      ['#d2672a', '#ff9f43', require('../art/boybottoms/bb13_5.webp')],
      ['#463c53', '#2d2340', require('../art/boybottoms/bb13_6.webp')],
    ],
  ],
  [
    'Starry pajama shorts',
    [],
    [61.0, 190, 78, 74.0],
    [
      ['#335c90', '#4aa3ff', require('../art/boybottoms/bb14_1.webp')],
      ['#c33b32', '#e5484d', require('../art/boybottoms/bb14_2.webp')],
      ['#408249', '#5fbf4a', require('../art/boybottoms/bb14_3.webp')],
      ['#d9a840', '#ffcf3f', require('../art/boybottoms/bb14_4.webp')],
      ['#d26828', '#ff9f43', require('../art/boybottoms/bb14_5.webp')],
      ['#78479c', '#8b5cf6', require('../art/boybottoms/bb14_6.webp')],
    ],
  ],
  [
    'Karate pants',
    ['sport'],
    [61.0, 190, 78, 69.3],
    [
      ['#316097', '#4aa3ff', require('../art/boybottoms/bb15_1.webp')],
      ['#a32328', '#e5484d', require('../art/boybottoms/bb15_2.webp')],
      ['#408047', '#5fbf4a', require('../art/boybottoms/bb15_3.webp')],
      ['#d5a439', '#ffcf3f', require('../art/boybottoms/bb15_4.webp')],
      ['#d76724', '#ff9f43', require('../art/boybottoms/bb15_5.webp')],
      ['#453a54', '#2d2340', require('../art/boybottoms/bb15_6.webp')],
    ],
  ],
  [
    'Brace shorts',
    ['party', 'school'],
    [61.0, 163, 78, 72.9, 208],
    [
      ['#314872', '#4aa3ff', require('../art/boybottoms/bb16_1.webp')],
      ['#9a222a', '#e5484d', require('../art/boybottoms/bb16_2.webp')],
      ['#6b743f', '#5fbf4a', require('../art/boybottoms/bb16_3.webp')],
      ['#b8986c', '#d8b98a', require('../art/boybottoms/bb16_4.webp')],
      ['#864e2d', '#ff9f43', require('../art/boybottoms/bb16_5.webp')],
      ['#593c6e', '#8b5cf6', require('../art/boybottoms/bb16_6.webp')],
    ],
  ],
  [
    'Belted cargo shorts',
    ['sport', 'beach'],
    [61.0, 190, 78, 58.5],
    [
      ['#3e5879', '#4aa3ff', require('../art/boybottoms/bb17_1.webp')],
      ['#a42e2b', '#e5484d', require('../art/boybottoms/bb17_2.webp')],
      ['#6c713a', '#5fbf4a', require('../art/boybottoms/bb17_3.webp')],
      ['#a5875c', '#d8b98a', require('../art/boybottoms/bb17_4.webp')],
      ['#82512e', '#ff9f43', require('../art/boybottoms/bb17_5.webp')],
      ['#503f5b', '#2d2340', require('../art/boybottoms/bb17_6.webp')],
    ],
  ],
  [
    'Sport shorts',
    ['sport', 'beach'],
    [61.0, 190, 78, 52.0],
    [
      ['#326097', '#4aa3ff', require('../art/boybottoms/bb18_1.webp')],
      ['#ba3432', '#e5484d', require('../art/boybottoms/bb18_2.webp')],
      ['#4e9049', '#5fbf4a', require('../art/boybottoms/bb18_3.webp')],
      ['#d7a438', '#ffcf3f', require('../art/boybottoms/bb18_4.webp')],
      ['#d26a2b', '#ff9f43', require('../art/boybottoms/bb18_5.webp')],
      ['#764697', '#8b5cf6', require('../art/boybottoms/bb18_6.webp')],
    ],
  ],
  [
    'Patched breeches',
    ['party', 'winter'],
    [61.0, 190, 78, 71.0],
    [
      ['#3a597f', '#4aa3ff', require('../art/boybottoms/bb19_1.webp')],
      ['#8e2b26', '#e5484d', require('../art/boybottoms/bb19_2.webp')],
      ['#42613d', '#5fbf4a', require('../art/boybottoms/bb19_3.webp')],
      ['#b3956d', '#d8b98a', require('../art/boybottoms/bb19_4.webp')],
      ['#784c2f', '#ff9f43', require('../art/boybottoms/bb19_5.webp')],
      ['#544063', '#8b5cf6', require('../art/boybottoms/bb19_6.webp')],
    ],
  ],
  [
    'Chain shorts',
    ['party'],
    [61.0, 190, 78, 57.8],
    [
      ['#354869', '#4aa3ff', require('../art/boybottoms/bb20_1.webp')],
      ['#ae312d', '#e5484d', require('../art/boybottoms/bb20_2.webp')],
      ['#4f8146', '#5fbf4a', require('../art/boybottoms/bb20_3.webp')],
      ['#ca9834', '#ffcf3f', require('../art/boybottoms/bb20_4.webp')],
      ['#c86127', '#ff9f43', require('../art/boybottoms/bb20_5.webp')],
      ['#614573', '#8b5cf6', require('../art/boybottoms/bb20_6.webp')],
    ],
  ],
  [
    'Firefighter pants',
    ['winter'],
    [61.0, 190, 78, 73.5],
    [
      ['#2e4061', '#4aa3ff', require('../art/boybottoms/bb21_1.webp')],
      ['#b4302c', '#e5484d', require('../art/boybottoms/bb21_2.webp')],
      ['#4d7f45', '#5fbf4a', require('../art/boybottoms/bb21_3.webp')],
      ['#ce9a30', '#ffcf3f', require('../art/boybottoms/bb21_4.webp')],
      ['#d16224', '#ff9f43', require('../art/boybottoms/bb21_5.webp')],
      ['#4e4b45', '#2d2340', require('../art/boybottoms/bb21_6.webp')],
    ],
  ],
  [
    'Fleece joggers',
    ['winter'],
    [61.0, 190, 78, 76],
    [
      ['#3a608f', '#4aa3ff', require('../art/boybottoms/bb22_1.webp')],
      ['#af2d2a', '#e5484d', require('../art/boybottoms/bb22_2.webp')],
      ['#656f38', '#5fbf4a', require('../art/boybottoms/bb22_3.webp')],
      ['#c48f30', '#d8b98a', require('../art/boybottoms/bb22_4.webp')],
      ['#d05e22', '#ff9f43', require('../art/boybottoms/bb22_5.webp')],
      ['#553a6a', '#8b5cf6', require('../art/boybottoms/bb22_6.webp')],
    ],
  ],
  [
    'Pirate shorts',
    ['party', 'beach'],
    [61.0, 190, 78, 61.2],
    [
      ['#2c4061', '#4aa3ff', require('../art/boybottoms/bb23_1.webp')],
      ['#882125', '#e5484d', require('../art/boybottoms/bb23_2.webp')],
      ['#266e50', '#5fbf4a', require('../art/boybottoms/bb23_3.webp')],
      ['#a87e3e', '#d8b98a', require('../art/boybottoms/bb23_4.webp')],
      ['#b75620', '#ff9f43', require('../art/boybottoms/bb23_5.webp')],
      ['#463841', '#2d2340', require('../art/boybottoms/bb23_6.webp')],
    ],
  ],
  [
    'Shark swim shorts',
    ['beach'],
    [61.0, 190, 78, 57.2],
    [
      ['#3a85b6', '#4aa3ff', require('../art/boybottoms/bb24_1.webp')],
      ['#c63934', '#e5484d', require('../art/boybottoms/bb24_2.webp')],
      ['#63a756', '#5fbf4a', require('../art/boybottoms/bb24_3.webp')],
      ['#c29236', '#d8b98a', require('../art/boybottoms/bb24_4.webp')],
      ['#d06b2b', '#ff9f43', require('../art/boybottoms/bb24_5.webp')],
      ['#79479d', '#8b5cf6', require('../art/boybottoms/bb24_6.webp')],
    ],
  ],
  [
    'Cuffed trousers',
    ['party', 'school'],
    [61.0, 190, 78, 104],
    [
      ['#385274', '#4aa3ff', require('../art/boybottoms/bb25_1.webp')],
      ['#8a2f33', '#e5484d', require('../art/boybottoms/bb25_2.webp')],
      ['#5d6d43', '#5fbf4a', require('../art/boybottoms/bb25_3.webp')],
      ['#b59e7e', '#d8b98a', require('../art/boybottoms/bb25_4.webp')],
      ['#8d5932', '#ff9f43', require('../art/boybottoms/bb25_5.webp')],
      ['#403740', '#2d2340', require('../art/boybottoms/bb25_6.webp')],
    ],
  ],
  [
    'Smart trousers',
    ['school', 'party'],
    [61.0, 190, 78, 104],
    [
      ['#385275', '#4aa3ff', require('../art/boybottoms/bb26_1.webp')],
      ['#8b2e33', '#e5484d', require('../art/boybottoms/bb26_2.webp')],
      ['#5d6c43', '#5fbf4a', require('../art/boybottoms/bb26_3.webp')],
      ['#b59d7e', '#d8b98a', require('../art/boybottoms/bb26_4.webp')],
      ['#8c5832', '#ff9f43', require('../art/boybottoms/bb26_5.webp')],
      ['#3e3740', '#2d2340', require('../art/boybottoms/bb26_6.webp')],
    ],
  ],
  [
    'Suit trousers',
    ['party', 'school'],
    [61.0, 190, 78, 104],
    [
      ['#2c3b52', '#4aa3ff', require('../art/boybottoms/bb27_1.webp')],
      ['#792a2f', '#e5484d', require('../art/boybottoms/bb27_2.webp')],
      ['#526040', '#5fbf4a', require('../art/boybottoms/bb27_3.webp')],
      ['#b69e80', '#d8b98a', require('../art/boybottoms/bb27_4.webp')],
      ['#6f482e', '#ff9f43', require('../art/boybottoms/bb27_5.webp')],
      ['#3c363f', '#2d2340', require('../art/boybottoms/bb27_6.webp')],
    ],
  ],
  [
    'Chinos',
    ['school', 'winter'],
    [61.0, 190, 78, 104],
    [
      ['#405e83', '#4aa3ff', require('../art/boybottoms/bb28_1.webp')],
      ['#8c2f32', '#e5484d', require('../art/boybottoms/bb28_2.webp')],
      ['#607044', '#5fbf4a', require('../art/boybottoms/bb28_3.webp')],
      ['#b79f7f', '#d8b98a', require('../art/boybottoms/bb28_4.webp')],
      ['#9e683a', '#ff9f43', require('../art/boybottoms/bb28_5.webp')],
      ['#3f3b41', '#2d2340', require('../art/boybottoms/bb28_6.webp')],
    ],
  ],
  [
    'Jeans',
    ['school', 'winter'],
    [61.0, 190, 78, 104],
    [
      ['#3f5875', '#4aa3ff', require('../art/boybottoms/bb29_1.webp')],
      ['#374b63', '#e5484d', require('../art/boybottoms/bb29_2.webp')],
      ['#515f3d', '#5fbf4a', require('../art/boybottoms/bb29_3.webp')],
      ['#475f7a', '#d8b98a', require('../art/boybottoms/bb29_4.webp')],
      ['#7f5130', '#ff9f43', require('../art/boybottoms/bb29_5.webp')],
      ['#3e3742', '#2d2340', require('../art/boybottoms/bb29_6.webp')],
    ],
  ],
  [
    'Cargo trousers',
    ['winter', 'sport'],
    [61.0, 190, 78, 104],
    [
      ['#3c597d', '#4aa3ff', require('../art/boybottoms/bb30_1.webp')],
      ['#892d31', '#e5484d', require('../art/boybottoms/bb30_2.webp')],
      ['#6b7446', '#5fbf4a', require('../art/boybottoms/bb30_3.webp')],
      ['#af9777', '#d8b98a', require('../art/boybottoms/bb30_4.webp')],
      ['#976135', '#ff9f43', require('../art/boybottoms/bb30_5.webp')],
      ['#3f3a40', '#2d2340', require('../art/boybottoms/bb30_6.webp')],
    ],
  ],
  [
    'Jogger pants',
    ['sport', 'winter'],
    [61.0, 190, 78, 104],
    [
      ['#3e5b80', '#4aa3ff', require('../art/boybottoms/bb31_1.webp')],
      ['#8a2f33', '#e5484d', require('../art/boybottoms/bb31_2.webp')],
      ['#5f6f44', '#5fbf4a', require('../art/boybottoms/bb31_3.webp')],
      ['#b39c7d', '#d8b98a', require('../art/boybottoms/bb31_4.webp')],
      ['#976035', '#ff9f43', require('../art/boybottoms/bb31_5.webp')],
      ['#403b41', '#2d2340', require('../art/boybottoms/bb31_6.webp')],
    ],
  ],
  [
    'Pinstripe trousers',
    ['party'],
    [61.0, 190, 78, 104],
    [
      ['#354a68', '#4aa3ff', require('../art/boybottoms/bb32_1.webp')],
      ['#7d2d32', '#e5484d', require('../art/boybottoms/bb32_2.webp')],
      ['#525f3f', '#5fbf4a', require('../art/boybottoms/bb32_3.webp')],
      ['#ad9577', '#d8b98a', require('../art/boybottoms/bb32_4.webp')],
      ['#744c30', '#ff9f43', require('../art/boybottoms/bb32_5.webp')],
      ['#403a3f', '#2d2340', require('../art/boybottoms/bb32_6.webp')],
    ],
  ],
  [
    'Trousers with braces',
    ['party'],
    [61.0, 190, 78, 104],
    [
      ['#385374', '#4aa3ff', require('../art/boybottoms/bb33_1.webp')],
      ['#872c31', '#e5484d', require('../art/boybottoms/bb33_2.webp')],
      ['#5a6a40', '#5fbf4a', require('../art/boybottoms/bb33_3.webp')],
      ['#b1997a', '#d8b98a', require('../art/boybottoms/bb33_4.webp')],
      ['#875731', '#ff9f43', require('../art/boybottoms/bb33_5.webp')],
      ['#3d373e', '#2d2340', require('../art/boybottoms/bb33_6.webp')],
    ],
  ],
  [
    'Wide trousers',
    ['school'],
    [61.0, 190, 78, 104],
    [
      ['#375276', '#4aa3ff', require('../art/boybottoms/bb34_1.webp')],
      ['#8a2e32', '#e5484d', require('../art/boybottoms/bb34_2.webp')],
      ['#5c6b40', '#5fbf4a', require('../art/boybottoms/bb34_3.webp')],
      ['#b49b7c', '#d8b98a', require('../art/boybottoms/bb34_4.webp')],
      ['#8a5830', '#ff9f43', require('../art/boybottoms/bb34_5.webp')],
      ['#3e383f', '#2d2340', require('../art/boybottoms/bb34_6.webp')],
    ],
  ],
  [
    'Check trousers',
    ['party', 'winter'],
    [61.0, 190, 78, 104],
    [
      ['#324967', '#4aa3ff', require('../art/boybottoms/bb35_1.webp')],
      ['#7a272d', '#e5484d', require('../art/boybottoms/bb35_2.webp')],
      ['#505d3a', '#5fbf4a', require('../art/boybottoms/bb35_3.webp')],
      ['#a88e6f', '#d8b98a', require('../art/boybottoms/bb35_4.webp')],
      ['#724728', '#ff9f43', require('../art/boybottoms/bb35_5.webp')],
      ['#3c373d', '#2d2340', require('../art/boybottoms/bb35_6.webp')],
    ],
  ],
  [
    'Belted trousers',
    ['school', 'party'],
    [61.0, 190, 78, 104],
    [
      ['#3f5d82', '#4aa3ff', require('../art/boybottoms/bb36_1.webp')],
      ['#8d2e33', '#e5484d', require('../art/boybottoms/bb36_2.webp')],
      ['#5f6f43', '#5fbf4a', require('../art/boybottoms/bb36_3.webp')],
      ['#b6a081', '#d8b98a', require('../art/boybottoms/bb36_4.webp')],
      ['#986439', '#ff9f43', require('../art/boybottoms/bb36_5.webp')],
      ['#3d393f', '#2d2340', require('../art/boybottoms/bb36_6.webp')],
    ],
  ],
  [
    'Work jeans',
    ['school', 'winter'],
    [61.0, 190, 78, 104],
    [
      ['#405a79', '#4aa3ff', require('../art/boybottoms/bb37_1.webp')],
      ['#862b30', '#e5484d', require('../art/boybottoms/bb37_2.webp')],
      ['#55623d', '#5fbf4a', require('../art/boybottoms/bb37_3.webp')],
      ['#ad9575', '#d8b98a', require('../art/boybottoms/bb37_4.webp')],
      ['#8a562f', '#ff9f43', require('../art/boybottoms/bb37_5.webp')],
      ['#3e3a41', '#2d2340', require('../art/boybottoms/bb37_6.webp')],
    ],
  ],
  [
    'Cargo joggers',
    ['winter', 'sport'],
    [61.0, 190, 78, 104],
    [
      ['#3c587d', '#4aa3ff', require('../art/boybottoms/bb38_1.webp')],
      ['#872b30', '#e5484d', require('../art/boybottoms/bb38_2.webp')],
      ['#616e42', '#5fbf4a', require('../art/boybottoms/bb38_3.webp')],
      ['#aa9273', '#d8b98a', require('../art/boybottoms/bb38_4.webp')],
      ['#915d33', '#ff9f43', require('../art/boybottoms/bb38_5.webp')],
      ['#3e393f', '#2d2340', require('../art/boybottoms/bb38_6.webp')],
    ],
  ],
  [
    'Track pants',
    ['sport'],
    [61.0, 190, 78, 104],
    [
      ['#435d82', '#4aa3ff', require('../art/boybottoms/bb39_1.webp')],
      ['#8d3439', '#e5484d', require('../art/boybottoms/bb39_2.webp')],
      ['#5e6d42', '#5fbf4a', require('../art/boybottoms/bb39_3.webp')],
      ['#ad9678', '#d8b98a', require('../art/boybottoms/bb39_4.webp')],
      ['#966239', '#ff9f43', require('../art/boybottoms/bb39_5.webp')],
      ['#474349', '#2d2340', require('../art/boybottoms/bb39_6.webp')],
    ],
  ],
  [
    'Ripped jeans',
    ['school', 'party'],
    [61.0, 190, 78, 104],
    [
      ['#456082', '#4aa3ff', require('../art/boybottoms/bb40_1.webp')],
      ['#8c3137', '#e5484d', require('../art/boybottoms/bb40_2.webp')],
      ['#5c6b43', '#5fbf4a', require('../art/boybottoms/bb40_3.webp')],
      ['#b09a7b', '#d8b98a', require('../art/boybottoms/bb40_4.webp')],
      ['#8b5731', '#ff9f43', require('../art/boybottoms/bb40_5.webp')],
      ['#453f46', '#2d2340', require('../art/boybottoms/bb40_6.webp')],
    ],
  ],
];

export const BOY_BOTTOMS = Object.fromEntries(
  LIST.map(([name, tags, [x, y, width, height, bib], list], i) => {
    const id = `bb${i + 1}`;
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
