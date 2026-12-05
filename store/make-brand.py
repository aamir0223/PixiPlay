# Builds the PixiPlay brand files from the icon's shape list (make-icon.py).
import re, json
src = open('/Users/aamirkhan/Documents/Work2/game/ColorSortGame/store/make-icon.py').read()
ns = {}
exec(src.split('VC=')[0], ns)          # defines rr, ell, shapes
shapes = ns['shapes']
FONT = '/Users/aamirkhan/Documents/Work2/game/ColorSortGame/android/app/src/main/res/font/poppins_black.ttf'
FONT_B = FONT.replace('black', 'bold')
STYLE = f"<style>@font-face{{font-family:PB;src:url('file://{FONT}');}}@font-face{{font-family:PBo;src:url('file://{FONT_B}');}}</style>"
BOX = (206, 186, 818, 800)               # the mark's bounding box in icon units
GRAD = '''<linearGradient id="bg" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stop-color="#8a3cff"/><stop offset="0.55" stop-color="#c13bdc"/><stop offset="1" stop-color="#ff5d8f"/></linearGradient>
<radialGradient id="glow" cx="0.22" cy="0.2" r="0.7"><stop offset="0" stop-color="#ffffff" stop-opacity="0.35"/><stop offset="1" stop-color="#ffffff" stop-opacity="0"/></radialGradient>'''

# Colors swapped for light backgrounds: a purple controller with a white D-pad.
ON_LIGHT = {'#FFFFFF': '#6a2bd9', '#7B3CFF': '#ffffff', '#D6CCF0': '#b9a3f2', '#3d0f86': '#ff5d8f'}

def mark(x, y, h, light=False):
    """The controller mark with its top-left at (x, y), h pixels tall."""
    s = h / (BOX[3] - BOX[1])
    col = (lambda c: ON_LIGHT.get(c, c)) if light else (lambda c: c)
    g = ''.join(f'<path d="{d}" fill="{col(c)}" fill-opacity="{a}"/>' for d, c, a in shapes)
    return f'<g transform="translate({x - BOX[0]*s:.1f} {y - BOX[1]*s:.1f}) scale({s:.4f})">{g}</g>'

def logo(dark):
    pixi, play = ('#ffffff', '#ffd23f') if dark else ('#6a2bd9', '#ff4f8b')
    return (f'<svg xmlns="http://www.w3.org/2000/svg" width="1200" height="360" viewBox="0 0 1200 360">{STYLE}'
            + mark(40, 40, 280, light=not dark)
            + f'<text x="400" y="232" font-family="PB" font-size="170" letter-spacing="-4">'
              f'<tspan fill="{pixi}">Pixi</tspan><tspan fill="{play}">Play</tspan></text></svg>')

open('pixiplay-logo-white.svg', 'w').write(logo(True))
open('pixiplay-logo-color.svg', 'w').write(logo(False))
# A preview of the white logo on the brand gradient.
open('logo-preview.svg', 'w').write(
    f'<svg xmlns="http://www.w3.org/2000/svg" width="1200" height="1200" viewBox="0 0 1200 1200"><defs>{GRAD}</defs>'
    '<rect width="1200" height="420" fill="url(#bg)"/><rect width="1200" height="420" fill="url(#glow)"/>'
    + logo(True).replace('<svg ', '<svg y="30" ', 1)
    + '<rect y="420" width="1200" height="420" fill="#ffffff"/>'
    + logo(False).replace('<svg ', '<svg y="450" ', 1) + '</svg>')

# Google Play feature graphic: 1024 x 500.
pix = [(70,60,46,'#ffd23f'),(150,410,34,'#3fdcff'),(930,70,40,'#5ce08a'),(880,400,56,'#ffd23f'),
       (980,250,28,'#ff9cbc'),(40,300,26,'#5ce08a'),(560,40,30,'#3fdcff'),(620,440,24,'#ff9cbc')]
pix_svg = ''.join(f'<rect x="{x}" y="{y}" width="{s}" height="{s}" rx="{s*0.24:.0f}" fill="{c}" opacity="0.92"/>' for x,y,s,c in pix)
open('feature-graphic.svg', 'w').write(
    f'<svg xmlns="http://www.w3.org/2000/svg" width="1024" height="1024" viewBox="0 0 1024 1024">{STYLE}<defs>{GRAD}</defs>'
    '<rect width="1024" height="500" fill="url(#bg)"/><rect width="1024" height="500" fill="url(#glow)"/>'
    + pix_svg + mark(80, 105, 290)
    + '<text x="440" y="235" font-family="PB" font-size="112" letter-spacing="-3"><tspan fill="#ffffff">Pixi</tspan><tspan fill="#ffd23f">Play</tspan></text>'
    + '<text x="446" y="300" font-family="PBo" font-size="38" fill="#ffffff">15 fun games in one app</text>'
    + '<text x="446" y="352" font-family="PBo" font-size="25" fill="#ffffff" fill-opacity="0.85">Puzzles · Arcade · Board games · Kids</text>'
    + '</svg>')

# The mark for the app itself (react-native-svg), so the Home header matches.
js = ['// The PixiPlay logo mark (the game controller from the app icon).',
      '// Generated from store/make-icon.py by store/make-brand.py; do not edit by hand.',
      "import React from 'react';",
      "import Svg, { G, Path } from 'react-native-svg';",
      '',
      f'const BOX = {json.dumps(list(BOX))};',
      'const SHAPES = [']
for d, c, a in shapes:
    js.append(f"  [{json.dumps(d)}, '{c}', {a}],")
js += ['];', '',
       '// `size` is the height in pixels; the width follows the logo shape.',
       'export function LogoMark({ size = 40 }) {',
       '  const w = BOX[2] - BOX[0];',
       '  const h = BOX[3] - BOX[1];',
       '  return (',
       '    <Svg width={(size * w) / h} height={size} viewBox={`${BOX[0]} ${BOX[1]} ${w} ${h}`}>',
       '      <G>',
       '        {SHAPES.map(([d, fill, opacity], i) => (',
       '          <Path key={i} d={d} fill={fill} fillOpacity={opacity} />',
       '        ))}',
       '      </G>',
       '    </Svg>',
       '  );',
       '}', '']
open('/Users/aamirkhan/Documents/Work2/game/ColorSortGame/src/brand.js', 'w').write('\n'.join(js))
