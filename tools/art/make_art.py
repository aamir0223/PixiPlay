# Draws the home screen artwork (our own vector art) and renders it to src/art.
# Usage: python3 tools/art/make_art.py
# Needs Google Chrome (headless) and macOS `sips`.
import os, subprocess, tempfile

HERE = os.path.dirname(os.path.abspath(__file__))
OUT = os.path.join(HERE, '..', '..', 'src', 'art')
CHROME = '/Applications/Google Chrome.app/Contents/MacOS/Google Chrome'
os.makedirs(OUT, exist_ok=True)

RED, BLUE, YEL, GRN, PINK, PUR, ORG = '#ff4d6d', '#35c4ff', '#ffd23f', '#4ade80', '#ff5fc8', '#9b6bff', '#ff9438'


def rect(x, y, w, h, fill, r=0, extra=''):
    return f'<rect x="{x}" y="{y}" width="{w}" height="{h}" rx="{r}" fill="{fill}" {extra}/>'


def circ(x, y, r, fill, extra=''):
    return f'<circle cx="{x}" cy="{y}" r="{r}" fill="{fill}" {extra}/>'


def path(d, fill='none', extra=''):
    return f'<path d="{d}" fill="{fill}" {extra}/>'


def text(x, y, s, size, fill='#fff', extra=''):
    return (f'<text x="{x}" y="{y}" font-family="Arial Rounded MT Bold,Arial" font-weight="900" '
            f'font-size="{size}" fill="{fill}" text-anchor="middle" {extra}>{s}</text>')


def ball(x, y, r, c):
    return (circ(x, y + r * .12, r, 'rgba(0,0,0,.25)') + circ(x, y, r, c) + circ(x, y, r, 'url(#shade)')
            + circ(x - r * .35, y - r * .38, r * .24, '#fff', 'opacity=".75"'))


def block(x, y, s, c, label='', size=None):
    return (rect(x, y + 5, s, s, 'rgba(0,0,0,.3)', s * .2) + rect(x, y, s, s, c, s * .2)
            + rect(x, y, s, s, 'url(#gloss)', s * .2)
            + (text(x + s / 2, y + s * .5 + (size or s * .55) * .36, label, size or s * .55) if label else ''))


def star(x, y, r, fill=YEL):
    pts = []
    import math
    for i in range(10):
        a = -math.pi / 2 + i * math.pi / 5
        k = r if i % 2 == 0 else r * .45
        pts.append(f'{x + k * math.cos(a):.1f},{y + k * math.sin(a):.1f}')
    return f'<polygon points="{" ".join(pts)}" fill="{fill}" stroke="#ffb300" stroke-width="2" stroke-linejoin="round"/>'


def pawn(x, y, c):
    return (f'<ellipse cx="{x}" cy="{y+44}" rx="30" ry="9" fill="rgba(0,0,0,.25)"/>'
            + path(f'M{x-26} {y+42} Q{x-24} {y+30} {x-12} {y+4} L{x+12} {y+4} Q{x+24} {y+30} {x+26} {y+42} Z', c)
            + ball(x, y - 8, 19, c))


def scene(top, bottom, body):
    return f'''<svg xmlns="http://www.w3.org/2000/svg" width="480" height="240" viewBox="0 0 480 240">
<defs><linearGradient id="bg" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="{top}"/><stop offset="1" stop-color="{bottom}"/></linearGradient>
<radialGradient id="shade" cx=".4" cy=".35" r=".7"><stop offset=".5" stop-color="#000" stop-opacity="0"/><stop offset="1" stop-color="#000" stop-opacity=".35"/></radialGradient>
<linearGradient id="gloss" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#fff" stop-opacity=".4"/><stop offset=".5" stop-color="#fff" stop-opacity="0"/><stop offset="1" stop-color="#000" stop-opacity=".18"/></linearGradient></defs>
{rect(0,0,480,240,"url(#bg)")}{circ(400,30,110,"#fff",'opacity=".08"')}{circ(60,220,120,"#fff",'opacity=".06"')}{body}</svg>'''






def blockfit():
    b = ''
    cells = {(0, 2): RED, (1, 2): RED, (2, 2): RED, (3, 2): YEL, (4, 2): YEL, (0, 3): BLUE, (1, 3): GRN, (2, 3): GRN, (4, 3): PUR, (5, 3): PUR, (6, 3): PUR}
    for x in range(8):
        for y in range(4):
            b += block(48 + x * 49, 34 + y * 49, 44, cells[(x, y)]) if (x, y) in cells else rect(48 + x * 49, 34 + y * 49, 44, 44, 'rgba(255,255,255,.1)', 9)
    b += block(293, 25, 44, BLUE) + block(342, 25, 44, BLUE) + block(342, 74, 44, BLUE)
    return scene('#1d1466', '#3d2796', b)


def snake():
    b = path('M70 190 C70 100 190 200 200 120 S300 40 345 105', extra='stroke="#1f9d4c" stroke-width="52" stroke-linecap="round"')
    b += path('M70 183 C70 93 190 193 200 113 S300 33 345 98', extra='stroke="#4ade80" stroke-width="40" stroke-linecap="round"')
    b += ball(350, 108, 38, '#4ade80') + circ(340, 95, 11, '#fff') + circ(369, 99, 11, '#fff') + circ(343, 96, 5, '#111') + circ(372, 100, 5, '#111')
    b += path('M353 135 v20 l-8 9 M353 155 l9 9', extra='stroke="#ff4d6d" stroke-width="5" stroke-linecap="round"')
    b += ball(420, 180, 30, RED) + path('M420 152 q4 -18 22 -20 q-4 18 -22 20', GRN)
    return scene('#0f5f56', '#1ea77c', b)


def merge():
    b = block(40, 100, 90, '#ff9438', '2') + block(140, 70, 100, '#ff5fc8', '8', 56) + block(252, 100, 90, '#9b6bff', '4')
    b += block(352, 50, 100, '#ffc21a', '64', 48) + star(120, 45, 24) + star(300, 50, 15) + star(425, 195, 20)
    return scene('#3a1878', '#7b3fc4', b)


def space():
    b = ''.join(circ((i * 97) % 470 + 5, (i * 53) % 230 + 5, 2 + i % 3, '#fff', 'opacity=".7"') for i in range(30))
    for x, y, r in ((90, 60, 38), (385, 75, 46), (345, 190, 24)):
        b += ball(x, y, r, '#a98f7a') + circ(x - r * .2, y + r * .1, r * .2, 'rgba(0,0,0,.2)') + circ(x + r * .3, y - r * .3, r * .14, 'rgba(0,0,0,.2)')
    b += '<g transform="rotate(20 230 125)">' + path('M215 180 Q230 240 245 180Z', ORG) + path('M222 180 Q230 215 238 180Z', YEL)
    b += path('M205 140 L175 188 L208 178Z M255 140 L285 188 L252 178Z', RED)
    b += path('M230 40 C275 80 268 140 255 182 H205 C192 140 185 80 230 40Z', '#f2f4ff') + path('M230 40 C248 56 256 68 260 82 H200 C204 68 212 56 230 40Z', RED)
    b += circ(230, 112, 19, '#35c4ff', 'stroke="#5a3fb5" stroke-width="6"') + '</g>'
    return scene('#0b0a35', '#33207a', b)


def heart(x, y, s, c):
    return path(f'M{x} {y+s*.9} C{x-s*1.6} {y-s*.1} {x-s*.7} {y-s} {x} {y-s*.25} C{x+s*.7} {y-s} {x+s*1.6} {y-s*.1} {x} {y+s*.9}Z', c)


def memory():
    b = ''
    for x, ang, face in ((60, -10, 'back'), (150, -3, 'star'), (240, 3, 'star'), (330, 10, 'back')):
        b += f'<g transform="rotate({ang} {x+45} 120)">' + rect(x, 56, 92, 138, 'rgba(0,0,0,.3)', 14) + rect(x, 48, 92, 138, '#fff' if face == 'star' else PUR, 14)
        b += star(x + 46, 118, 32) if face == 'star' else rect(x + 10, 58, 72, 118, 'none', 10, 'stroke="#fff" stroke-width="4" opacity=".6"') + text(x + 46, 137, '?', 58)
        b += '</g>'
    return scene('#a0246e', '#ff6fa8', b + heart(440, 45, 18, '#fff') + heart(35, 35, 13, '#fff'))


def grid(x, y, n, s, fill='#fff', line='#9a86e0'):
    b = rect(x, y, n * s, n * s, fill, 12)
    for i in range(1, n):
        b += path(f'M{x+i*s} {y} V{y+n*s} M{x} {y+i*s} H{x+n*s}', extra=f'stroke="{line}" stroke-width="{4 if i == n // 2 else 2}"')
    return b


def sudoku():
    b = grid(140, 20, 4, 50)
    for c, r, v, col in ((0, 0, '3', '#2a1b6b'), (2, 0, '1', '#2a1b6b'), (1, 1, '4', '#ff4d6d'), (3, 1, '2', '#2a1b6b'), (0, 2, '2', '#2a1b6b'), (2, 2, '3', '#2b8de9'), (1, 3, '1', '#2a1b6b'), (3, 3, '4', '#2a1b6b')):
        b += text(165 + c * 50, 58 + r * 50, v, 36, col)
    b += '<g transform="rotate(35 405 130)">' + rect(388, 50, 34, 140, YEL, 6) + rect(388, 40, 34, 22, PINK, 8) + path('M388 190 L405 222 L422 190Z', '#f6d3a8') + path('M399 211 L405 222 L411 211Z', '#333') + '</g>'
    return scene('#0e5a8a', '#2fb3c9', b)


def dots():
    b = rect(118, 45, 80, 75, BLUE, 0) + rect(198, 120, 80, 75, RED, 0)
    for d, c in (('M118 45 H198 V120 H118Z', '#fff'), ('M198 120 H278 V195 H198Z', '#fff'), ('M278 45 H358 M358 45 V120 M118 195 H198', YEL)):
        b += path(d, extra=f'stroke="{c}" stroke-width="10" stroke-linecap="round"')
    for x in (118, 198, 278, 358):
        for y in (45, 120, 195):
            b += ball(x, y, 14, '#fff')
    return scene('#2b1a72', '#6a45c9', b + star(425, 60, 22) + star(55, 185, 18))


def tileslide():
    b = rect(135, 15, 210, 210, '#2a1b6b', 20)
    for i, v in enumerate('1 2 3 4 5 6 7 8'.split()):
        b += block(146 + (i % 3) * 65, 24 + (i // 3) * 65, 58, [RED, ORG, YEL, GRN, BLUE, PUR, PINK, '#2ec4b6'][i], v)
    b += path('M410 190 H375 M388 177 L374 190 L388 203', extra='stroke="#fff" stroke-width="10" stroke-linecap="round" stroke-linejoin="round"')
    return scene('#c2571f', '#ffab47', b)


def pixel():
    art = ['.11.11.', '1111111', '1111111', '.11111.', '..111..', '...1...']
    b = rect(125, 12, 230, 216, '#fff', 14)
    for r, row in enumerate(art):
        for c, v in enumerate(row):
            b += rect(135 + c * 30, 30 + r * 30, 28, 28, RED if v == '1' else '#e8e4ff', 5)
    b += block(48, 90, 52, PUR) + block(385, 60, 42, BLUE) + block(395, 160, 52, YEL)
    return scene('#186a6a', '#38c4a4', b)


def letters(x, y, s, rows, mark=()):
    b = ''
    for r, row in enumerate(rows):
        for c, ch in enumerate(row):
            if ch == '.':
                continue
            on = (c, r) in mark
            b += rect(x + c * s, y + r * s, s - 4, s - 4, YEL if on else '#fff', 8) + text(x + c * s + s / 2 - 2, y + r * s + s * .66, ch, s * .58, '#2a1b6b')
    return b


def crossword():
    b = letters(98, 20, 50, ['..S...', 'PLAY..', '..R...', '.....'], {(2, 0), (2, 1), (2, 2)}) + letters(248, 120, 50, ['UN'])
    b += letters(98, 170, 50, ['GAME'])
    b += '<g transform="rotate(30 390 80)">' + rect(376, 25, 30, 115, ORG, 6) + path('M376 140 L391 170 L406 140Z', '#f6d3a8') + '</g>'
    return scene('#5b2496', '#a855d8', b)


def wordsearch():
    b = letters(105, 22, 50, ['KSTARQ', 'MOUXBE', 'FUNZAL', 'DNEPLT'], {(1, 0), (2, 0), (3, 0), (4, 0)})
    b += circ(350, 160, 44, 'rgba(180,230,255,.4)', 'stroke="#ffd23f" stroke-width="12"') + path('M382 193 L425 232', extra='stroke="#ff9438" stroke-width="18" stroke-linecap="round"')
    return scene('#14518f', '#3b9be6', b)


def kid(x, y, c, extra=''):
    return f'<g {extra}>' + rect(x - 28, y, 56, 62, c, 22) + ball(x, y - 18, 30, c) + circ(x - 10, y - 20, 6, '#fff') + circ(x + 12, y - 20, 6, '#fff') + circ(x - 9, y - 19, 3, '#111') + circ(x + 13, y - 19, 3, '#111') + '</g>'


def timetwin():
    b = circ(240, 120, 92, 'none', 'stroke="#fff" stroke-width="10" stroke-dasharray="120 24" opacity=".35"')
    b += kid(150, 135, BLUE, 'opacity=".5"') + kid(245, 135, PUR) + star(380, 120, 46)
    b += rect(60, 200, 360, 14, '#fff', 7, 'opacity=".35"')
    return scene('#1b1259', '#4a32b0', b)


def seesaw():
    b = path('M240 140 L190 225 H290Z', ORG) + '<g transform="rotate(-9 240 140)">' + rect(45, 130, 390, 20, YEL, 10)
    b += block(65, 68, 62, BLUE, '3') + block(130, 82, 48, PINK, '1') + block(350, 62, 68, PUR, '5') + '</g>'
    return scene('#2f9ae0', '#a5e2ff', b + circ(70, 40, 24, '#fff') + circ(100, 45, 30, '#fff') + circ(130, 42, 20, '#fff'))


def pop():
    b = ''
    for x, y, c, v in ((100, 92, RED, '7'), (240, 72, YEL, '12'), (375, 100, GRN, '9')):
        b += path(f'M{x} {y+68} q-20 30 5 55 t-5 55', extra='stroke="#fff" stroke-width="3"')
        b += f'<ellipse cx="{x}" cy="{y}" rx="55" ry="66" fill="{c}"/><ellipse cx="{x}" cy="{y}" rx="55" ry="66" fill="url(#shade)"/>'
        b += f'<ellipse cx="{x-22}" cy="{y-28}" rx="11" ry="18" fill="#fff" opacity=".6"/>' + path(f'M{x-10} {y+74} L{x} {y+62} L{x+10} {y+74}Z', c) + text(x, y + 18, v, 50)
    b += text(240, 215, '3 × 4 = ?', 36)
    return scene('#6a2fd0', '#e65fb0', b)


def shirt(x, y, c):
    return path(f'M{x-25} {y} L{x-70} {y+28} L{x-52} {y+62} L{x-34} {y+52} V{y+130} H{x+34} V{y+52} L{x+52} {y+62} L{x+70} {y+28} L{x+25} {y} Q{x} {y+25} {x-25} {y}Z', c)


def dressup():
    b = shirt(130, 60, BLUE) + star(130, 135, 22)
    b += path('M320 45 L330 100 L280 200 Q340 225 400 200 L350 100 L360 45 L345 45 Q340 65 335 45Z', PINK) + rect(326, 96, 28, 12, YEL, 5)
    b += path('M205 55 Q235 5 265 55Z', ORG) + rect(190, 52, 90, 12, ORG, 6) + rect(211, 38, 48, 8, '#fff', 3)
    b += heart(440, 60, 16, '#fff') + star(40, 45, 16) + star(235, 190, 20)
    return scene('#8e2a9e', '#ff7bbd', b)



def render(svg, png, w, h):
    with tempfile.NamedTemporaryFile('w', suffix='.html', delete=False) as f:
        f.write('<html><body style="margin:0;background:transparent">' + svg + '</body></html>')
    subprocess.run([CHROME, '--headless=new', '--disable-gpu', '--hide-scrollbars', '--force-device-scale-factor=1',
                    '--default-background-color=00000000', f'--window-size={w},{h}', f'--screenshot={png}',
                    'file://' + f.name], check=True, capture_output=True)
    os.remove(f.name)


for fn in (blockfit, snake, merge, space, memory, sudoku, dots,
           tileslide, pixel, crossword, wordsearch, timetwin, seesaw, pop, dressup):
    png = os.path.join(OUT, fn.__name__ + '.png')
    render(fn(), png, 480, 240)
    subprocess.run(['sips', '-s', 'format', 'jpeg', '-s', 'formatOptions', '88', png, '--out', png[:-3] + 'jpg'],
                   check=True, capture_output=True)
    os.remove(png)
# The banner, the first four cards and the leaves in src/art are cut from the
# owner's home page design, so they are not drawn here.

# A sheet of everything, for checking by eye.
if os.environ.get('SHEET'):
    names = sorted(n for n in os.listdir(OUT))
    cells = ''.join(f'<img src="file://{os.path.abspath(OUT)}/{n}" style="width:300px;height:150px;object-fit:contain;margin:4px">' for n in names)
    with open('/tmp/x.html' if False else os.path.join(os.environ['SHEET'], 'sheet.html'), 'w') as f:
        f.write('<html><body style="margin:0;background:#1c1150;width:1240px">' + cells + '</body></html>')
    subprocess.run([CHROME, '--headless=new', '--disable-gpu', '--hide-scrollbars', '--window-size=1240,800',
                    '--screenshot=' + os.path.join(os.environ['SHEET'], 'sheet.png'),
                    'file://' + os.path.join(os.environ['SHEET'], 'sheet.html')], check=True, capture_output=True)
print('done')
