# Makes the framed Play Store screenshots (1080x1920) from raw emulator captures.
# Usage: python3 make-screenshots.py RAW_DIR OUT_DIR
# RAW_DIR holds home.png, word.png, twin.png, seesaw.png (1080x2400 captures).
# The mask hides the USB-debugging bug icon in the emulator's status bar.
# Needs Google Chrome (headless) for rendering.
import os, subprocess, sys, base64
raw, out = sys.argv[1:3]
here = os.path.dirname(os.path.abspath(__file__))
font = os.path.join(here, '..', 'android/app/src/main/res/font')
FRAMES = {
    'home':   ('Lots of fun games',     'in one app · free to play'),
    'word':   ('Find hidden words',       'slide over the letters'),
    'twin':   ('Team up with your past',  'record a ghost, then walk again'),
    'seesaw': ('Balance the seesaw',      'weight × distance puzzles'),
}
CSS = """
@font-face{font-family:PB;src:url('file://%s/poppins_black.ttf');}
@font-face{font-family:PBo;src:url('file://%s/poppins_bold.ttf');}
*{margin:0;box-sizing:border-box}
body{width:1080px;height:1920px;overflow:hidden;position:relative;font-family:PB;
 background:linear-gradient(160deg,#8b3dff 0%%,#b43fe0 45%%,#ff5c8a 100%%)}
.c1{position:absolute;right:-260px;top:-300px;width:680px;height:680px;border-radius:50%%;background:rgba(255,255,255,.1)}
.c2{position:absolute;left:-380px;top:1420px;width:700px;height:700px;border-radius:50%%;background:rgba(255,255,255,.08)}
h1{position:absolute;top:96px;left:0;width:1080px;text-align:center;color:#fff;font-weight:400;font-size:%dpx;letter-spacing:-2px;line-height:1.1}
h2{position:absolute;top:226px;left:0;width:1080px;text-align:center;color:#ffd23f;font-family:PBo;font-size:54px}
.phone{position:absolute;left:189px;top:367px;width:702px;height:1526px;border-radius:72px;background:#14102e;padding:14px}
.mask{position:absolute;left:305px;top:406px;width:25px;height:30px;background-size:674px 1498px;background-position:-103px -64px;border-radius:0}
.phone img{width:674px;height:1498px;border-radius:60px;display:block}
""" % (font, font, 0)
for key, (a, b) in FRAMES.items():
    size = 118 if len(a) <= 13 else 86 if len(a) <= 20 else 74
    img = base64.b64encode(open(os.path.join(raw, key + '.png'), 'rb').read()).decode()
    html = ('<html><head><meta charset="utf-8"><style>' + CSS.replace('font-size:0px', 'font-size:%dpx' % size) +
            '</style></head><body><div class="c1"></div><div class="c2"></div>'
            '<h1>%s</h1><h2>%s</h2><div class="phone"><img src="data:image/png;base64,%s"></div>'
            '<div class="mask" style="background-image:url(data:image/png;base64,%s)"></div></body></html>' % (a, b, img, img))
    hp = os.path.join(out, 'frame-' + key + '.html')
    open(hp, 'w').write(html)
    subprocess.run(['/Applications/Google Chrome.app/Contents/MacOS/Google Chrome', '--headless=new',
                    '--disable-gpu', '--hide-scrollbars', '--force-device-scale-factor=1',
                    '--window-size=1080,1920', '--virtual-time-budget=3000',
                    '--screenshot=' + os.path.join(out, 'frame-' + key + '.png'), 'file://' + hp],
                   check=True, capture_output=True)
