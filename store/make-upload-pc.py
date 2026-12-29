# Makes the Google Play Games on PC pictures in upload/pc/: six 1920x1080
# screenshots, the 1920x1080 feature graphic and the 600x400 logo.
# Usage: python3 make-upload-pc.py RAW_DIR
# RAW_DIR holds the same captures as make-upload-images.py.
import os, subprocess, sys

raw = sys.argv[1]
here = os.path.dirname(os.path.abspath(__file__))
app = os.path.dirname(here)
out = os.path.join(here, 'upload', 'pc')
fonts = os.path.join(app, 'android/app/src/main/res/font')
CHROME = '/Applications/Google Chrome.app/Contents/MacOS/Google Chrome'
TOP = 92  # rows of status bar to cut off
BACK = "<div style='position:absolute;inset:0;background:linear-gradient(165deg,#2a1470,#1565c0 60%,#0aa3d8)'></div>"
FRAME = 'border:8px solid #fff;box-sizing:content-box;box-shadow:0 18px 44px #0007;'


def render(name, width, height, body, clear=False):
    page = os.path.join(raw, name + '.html')
    open(page, 'w').write(
        "<meta charset='utf-8'><style>@font-face{font-family:PB;src:url('file://%s/poppins_black.ttf')}"
        "@font-face{font-family:PBo;src:url('file://%s/poppins_bold.ttf')}*{margin:0;box-sizing:border-box}"
        "body{width:%dpx;height:%dpx;overflow:hidden;position:relative;font-family:PB}</style><body>%s"
        % (fonts, fonts, width, height, body))
    extra = ['--default-background-color=00000000'] if clear else []
    subprocess.run([CHROME, '--headless=new', '--disable-gpu', '--hide-scrollbars',
                    '--allow-file-access-from-files', '--force-device-scale-factor=1',
                    '--window-size=%d,%d' % (width, height), '--virtual-time-budget=3000',
                    '--screenshot=%s/%s.png' % (out, name), 'file://' + page] + extra,
                   check=True, capture_output=True)


def screen(capture, keep, height, style):
    scale = height / (keep - TOP)
    return ("<div style='position:absolute;overflow:hidden;width:%dpx;height:%dpx;%s'>"
            "<img src='file://%s/%s.png' style='width:%dpx;margin-top:-%dpx;display:block'></div>"
            % (1080 * scale, height, style, raw, capture, 1080 * scale, TOP * scale))


SLIDES = [
    ('Puzzles,<br>racing<br>and more', [('after', 1900), ('b3', 2330), ('r1', 2260)]),
    ('Think,<br>match and<br>solve', [('su2', 2330), ('me2', 2330), ('k4', 2330)]),
    ('Pop, fit<br>and dodge', [('f4', 2330), ('sp3', 2330), ('mg1', 2330)]),
    ('Dress up<br>and have<br>fun', [('g5', 2330), ('p5', 2330), ('h3', 2330)]),
]
for i, (title, shots) in enumerate(SLIDES, 1):
    body = BACK + ("<div style='position:absolute;left:80px;top:0;height:1080px;display:flex;"
                   "align-items:center;color:#fff;font-size:88px;line-height:1.15'><div>%s</div></div>" % title)
    for n, (capture, keep) in enumerate(shots):
        height = min(840, 370 * (keep - TOP) / 1080)
        body += screen(capture, keep, height, FRAME + 'border-radius:32px;top:%dpx;left:%dpx'
                       % ((1080 - height) / 2 - 8, 650 + 412 * n))
    render('pc-screenshot-%d' % i, 1920, 1080, body)

for i, (shot, title) in enumerate([('race1', 'Race, drift and boost in 3D'),
                                   ('race2', 'Chase the pack to the line')], 5):
    render('pc-screenshot-%d' % i, 1920, 1080, BACK +
           "<img src='file://%s/%s.png' style='position:absolute;left:112px;top:40px;width:1696px;border-radius:36px;%s'>"
           "<div style='position:absolute;top:905px;width:100%%;text-align:center;color:#fff;font-size:72px'>%s</div>"
           % (raw, shot, FRAME.replace('content-box', 'border-box'), title))

render('pc-feature-graphic-1920x1080', 1920, 1080,
       "<img src='file://%s/src/art/bg/space.webp' style='position:absolute;width:1920px;top:-1200px'>"
       "<div style='position:absolute;inset:0;background:#1a0f5a55'></div>"
       "<img src='file://%s/src/art/logo.png' style='position:absolute;left:90px;top:220px;width:700px;height:640px;object-fit:contain'>"
       % (app, app)
       + screen('g5', 2330, 760, FRAME + 'left:860px;top:170px;border-radius:36px;transform:rotate(-6deg)')
       + screen('su2', 2330, 760, FRAME + 'left:1500px;top:170px;border-radius:36px;transform:rotate(6deg)')
       + screen('after', 1900, 860, FRAME + 'left:1130px;top:110px;border-radius:40px;z-index:2'))

render('pc-logo-600x400', 600, 400,
       "<img src='file://%s/src/art/logo.png' style='position:absolute;left:0;top:0;width:600px;height:400px;object-fit:contain'>" % app,
       clear=True)
