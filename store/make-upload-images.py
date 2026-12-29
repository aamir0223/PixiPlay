# Makes the Play Store pictures in upload/: the icon, the feature graphic and
# framed phone screenshots (1080x1920) from emulator captures (1080x2400).
# Usage: python3 make-upload-images.py RAW_DIR
import os, shutil, subprocess, sys

raw = sys.argv[1]
here = os.path.dirname(os.path.abspath(__file__))
app = os.path.dirname(here)
out = os.path.join(here, 'upload')
fonts = os.path.join(app, 'android/app/src/main/res/font')
CHROME = '/Applications/Google Chrome.app/Contents/MacOS/Google Chrome'

# name, capture, last pixel row to keep (cuts off ads), headline, line under it
SINGLE = {
    'home': ('after', 1900, 'Lots of fun games', 'all in one app'),
    'dressup': ('g5', 2330, 'Dress up', 'for every adventure'),
    'mathballoons': ('p5', 2330, 'Math balloons', 'pop the right answer'),
    'sudoku': ('su2', 2330, 'Sudoku', 'start small, grow smart'),
}
# four games to a picture: capture and last pixel row
GRIDS = {
    'play-together': ('Play and pop', 'roll, shoot, fit and merge',
                      [('r1', 2260), ('b3', 2330), ('f4', 2330), ('mg1', 2330)]),
    'think': ('Think it out', 'memory, balance, words and mazes',
              [('me2', 2330), ('k4', 2330), ('h3', 2330), ('Crossword_b', 2150)]),
}
CARDS = [('turbo', 'Turbo Ridge'), ('ludo', 'Board Race'), ('bubble', 'Bubble Shooter'),
         ('colorsort', 'Color Sort'), ('ghostmaze', 'Ghost Maze'), ('blockfit', 'Block Fit'),
         ('snake', 'Snake'), ('merge', 'Merge Numbers'), ('space', 'Space Dodge'),
         ('memory', 'Memory Match'), ('sudoku', 'Sudoku'), ('dots', 'Dots & Boxes'),
         ('tileslide', 'Tile Slide'), ('pixel', 'Pixel Logic'), ('crossword', 'Crossword'),
         ('wordsearch', 'Word Search'), ('timetwin', 'Time Twin'), ('scale', 'Balance Scale'),
         ('pop', 'Math Balloons'), ('dressup', 'Dress Up')]
ORDER = ['home', 'all-games', 'dressup', 'play-together', 'think', 'mathballoons', 'sudoku', 'racing']
TOP = 92  # rows of status bar to cut off
FONT = ("@font-face{font-family:PB;src:url('file://%s/poppins_black.ttf')}"
        "@font-face{font-family:PBo;src:url('file://%s/poppins_bold.ttf')}"
        "*{margin:0;box-sizing:border-box}" % (fonts, fonts))


def render(name, width, height, body, zoom=1, folder=out):
    page = os.path.join(raw, 'upload-' + name + '.html')
    open(page, 'w').write('<meta charset="utf-8"><style>%s body{width:%dpx;height:%dpx;'
                          'overflow:hidden;position:relative;font-family:PB}</style><body>%s'
                          % (FONT, width, height, body))
    subprocess.run([CHROME, '--headless=new', '--disable-gpu', '--hide-scrollbars',
                    '--allow-file-access-from-files', '--force-device-scale-factor=%f' % zoom,
                    '--window-size=%d,%d' % (width, height), '--virtual-time-budget=3000',
                    '--screenshot=%s/%s.png' % (folder, name), 'file://' + page],
                   check=True, capture_output=True)


def screen(capture, keep, scale, style):
    # the capture without the status bar, cut at row `keep`
    return ("<div style='position:absolute;overflow:hidden;width:%dpx;height:%dpx;%s'>"
            "<img src='file://%s/%s.png' style='width:%dpx;margin-top:-%dpx;display:block'></div>"
            % (1080 * scale, (keep - TOP) * scale, style, raw, capture,
               1080 * scale, TOP * scale))


BACK = "<div style='position:absolute;inset:0;background:linear-gradient(165deg,#2a1470,#1565c0 60%,#0aa3d8)'></div>"
FRAME = 'border:8px solid #fff;box-sizing:content-box;box-shadow:0 18px 44px #0007;'


def heading(title, line):
    return ("<div style='position:absolute;top:70px;width:100%%;text-align:center;color:#fff;font-size:%dpx;line-height:1.2'>%s</div>"
            "<div style='position:absolute;top:210px;width:100%%;text-align:center;color:#ffd23f;font:52px PBo'>%s</div>"
            % (96 if len(title) <= 14 else 80, title, line))


for i, key in enumerate(ORDER, 1):
    name = 'screenshot-%d-%s' % (i, key)
    if key in SINGLE:
        capture, keep, title, line = SINGLE[key]
        scale = min(920 / 1080, 1520 / (keep - TOP))
        left = (1080 - 1080 * scale) / 2
        top = 340 + (1540 - (keep - TOP) * scale) / 2
        body = screen(capture, keep, scale, FRAME + 'left:%dpx;top:%dpx;border-radius:44px' % (left - 8, top - 8))
    elif key == 'all-games':
        title, line = 'All the games', 'puzzles, racing and more'
        body = ''
        for n, (art, label) in enumerate(CARDS):
            ext = 'png' if os.path.exists('%s/src/art/%s.png' % (app, art)) else 'jpg'
            body += ("<div style='position:absolute;left:%dpx;top:%dpx;width:238px'>"
                     "<img src='file://%s/src/art/%s.%s' style='width:238px;height:200px;object-fit:cover;border-radius:28px;border:6px solid #fff;display:block'>"
                     "<div style='color:#fff;font:25px PBo;text-align:center;margin-top:8px;white-space:nowrap'>%s</div></div>"
                     % (40 + 254 * (n % 4), 340 + 306 * (n // 5 * 0 + n // 4), app, art, ext, label))
    elif key == 'racing':
        # race0-2 are landscape shots of Turbo Ridge (2220x1080)
        title, line = 'Turbo racing', 'race, drift and boost in 3D'
        body = ''.join("<img src='file://%s/%s.png' style='position:absolute;left:32px;top:%dpx;width:1000px;border-radius:36px;%s'>"
                       % (raw, shot, top, FRAME) for shot, top in (('race0', 330), ('race1', 850), ('race2', 1370)))
    else:
        title, line, four = GRIDS[key]
        body = ''
        for n, (capture, keep) in enumerate(four):
            scale = min(470 / 1080, 760 / (keep - TOP))
            left = 40 + 520 * (n % 2) + (480 - 1080 * scale) / 2
            top = 320 + 790 * (n // 2) + (760 - (keep - TOP) * scale) / 2
            body += screen(capture, keep, scale, FRAME + 'left:%dpx;top:%dpx;border-radius:28px' % (left - 8, top - 8))
    render(name, 1080, 1920, BACK + heading(title, line) + body)
    # the same picture at 1440x2560, for the 7-inch and 10-inch tablet boxes
    os.makedirs(os.path.join(out, 'tablet'), exist_ok=True)
    render(name.replace('screenshot', 'tablet'), 1080, 1920, BACK + heading(title, line) + body,
           4 / 3, os.path.join(out, 'tablet'))

render('feature-graphic-1024x500', 1024, 500,
       "<img src='file://%s/src/art/bg/space.webp' style='position:absolute;width:1024px;top:-700px'>"
       "<div style='position:absolute;inset:0;background:#1a0f5a55'></div>"
       "<img src='file://%s/src/art/logo.png' style='position:absolute;left:40px;top:40px;height:300px;width:380px;object-fit:contain'>"
       "<div style='position:absolute;left:40px;top:360px;width:380px;text-align:center;color:#fff;font-size:34px;line-height:1.25;text-shadow:0 3px 8px #000a'>Play, think<br><span style='color:#ffd23f'>and have fun!</span></div>"
       % (app, app)
       + screen('g5', 2330, 0.17, 'left:470px;top:64px;border-radius:18px;border:5px solid #fff;transform:rotate(-6deg)')
       + screen('after', 1900, 0.2, 'left:645px;top:66px;border-radius:20px;border:5px solid #fff;z-index:2')
       + screen('su2', 2330, 0.17, 'left:835px;top:64px;border-radius:18px;border:5px solid #fff;transform:rotate(6deg)'))

shutil.copy(os.path.join(here, 'play-store-icon-pixiplay-512.png'), os.path.join(out, 'icon-512.png'))
