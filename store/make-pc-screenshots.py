# Makes landscape 1920x1080 screenshots for Google Play Games on PC.
# Usage: python3 make-pc-screenshots.py RAW_DIR OUT_DIR
# RAW_DIR holds 1080x2400 emulator captures named like Color_Sort.png.
# Each slide shows three real game screens beside a short headline.
# Needs Google Chrome (headless) for rendering.
import os, subprocess, sys, base64
raw, out = sys.argv[1:3]
here = os.path.dirname(os.path.abspath(__file__))
font = os.path.join(here, '..', 'android/app/src/main/res/font')
SLIDES = [
    ('pc-1', 'Puzzles, racing<br>and more', 'free to play · no sign-up', ['Color_Sort', 'Bubble_Shooter', 'Board_Race']),
    ('pc-2', 'Think, match<br>and solve', 'brain games for every mood', ['Sudoku', 'Memory_Match', 'Block_Fit']),
    ('pc-3', 'Dodge, steer<br>and survive', 'quick games, big fun', ['Space_Dodge', 'Snake', 'Pixel_Logic']),
    ('pc-4', 'Team up<br>with your past', 'new kinds of puzzles', ['Time_Twin', 'Seesaw_Balance', 'Dress_Up']),
]
# Wide slides: one landscape capture (2400x1080) with a headline under it.
WIDE = [
    ('pc-5', 'Race, drift and boost in 3D', 'Turbo_Race'),
    ('pc-6', 'Pick your car and your track', 'Turbo_Menu'),
]
CSS = """
@font-face{font-family:PB;src:url('file://%s/poppins_black.ttf');}
@font-face{font-family:PBo;src:url('file://%s/poppins_bold.ttf');}
*{margin:0;box-sizing:border-box}
body{width:1920px;height:1080px;overflow:hidden;position:relative;font-family:PB;
 background:linear-gradient(160deg,#8b3dff 0%%,#b43fe0 45%%,#ff5c8a 100%%)}
.c1{position:absolute;right:-200px;top:-320px;width:760px;height:760px;border-radius:50%%;background:rgba(255,255,255,.1)}
.c2{position:absolute;left:-260px;bottom:-380px;width:760px;height:760px;border-radius:50%%;background:rgba(255,255,255,.08)}
h1{position:absolute;top:340px;left:70px;width:580px;color:#fff;font-weight:400;font-size:66px;letter-spacing:-2px;line-height:1.08}
h2{position:absolute;top:620px;left:70px;width:580px;color:#ffd23f;font-family:PBo;font-size:32px}
.shot{position:absolute;top:137px;width:400px;height:805px;border-radius:40px;overflow:hidden;border:8px solid #14102e;background:#14102e;
 box-shadow:0 24px 60px rgba(20,10,60,.45)}
.shot img{display:block;width:384px;height:auto;margin-top:-39px}
.wide{position:absolute;left:80px;top:50px;width:1760px;height:786px;border-radius:36px;overflow:hidden;border:8px solid #14102e;background:#14102e;
 box-shadow:0 24px 60px rgba(20,10,60,.45)}
.wide img{display:block;width:1744px;height:auto}
h3{position:absolute;top:870px;left:0;width:1920px;text-align:center;color:#fff;font-weight:400;font-size:76px;letter-spacing:-2px}
""" % (font, font)
for key, a, b, shots in SLIDES:
    boxes = ''
    for i, name in enumerate(shots):
        img = base64.b64encode(open(os.path.join(raw, name + '.png'), 'rb').read()).decode()
        boxes += '<div class="shot" style="left:%dpx"><img src="data:image/png;base64,%s"></div>' % (650 + i * 420, img)
    html = ('<html><head><meta charset="utf-8"><style>' + CSS + '</style></head><body><div class="c1"></div><div class="c2"></div>'
            '<h1>%s</h1><h2>%s</h2>%s</body></html>' % (a, b, boxes))
    hp = os.path.join(out, 'frame-' + key + '.html')
    open(hp, 'w').write(html)
    subprocess.run(['/Applications/Google Chrome.app/Contents/MacOS/Google Chrome', '--headless=new',
                    '--disable-gpu', '--hide-scrollbars', '--force-device-scale-factor=1',
                    '--window-size=1920,1080', '--screenshot=' + os.path.join(out, key + '.png'),
                    'file://' + hp], check=True, capture_output=True)
    print('made', key)

for key, a, name in WIDE:
    img = base64.b64encode(open(os.path.join(raw, name + '.png'), 'rb').read()).decode()
    html = ('<html><head><meta charset="utf-8"><style>' + CSS + '</style></head><body><div class="c1"></div><div class="c2"></div>'
            '<div class="wide"><img src="data:image/png;base64,%s"></div><h3>%s</h3></body></html>' % (img, a))
    hp = os.path.join(out, 'frame-' + key + '.html')
    open(hp, 'w').write(html)
    subprocess.run(['/Applications/Google Chrome.app/Contents/MacOS/Google Chrome', '--headless=new',
                    '--disable-gpu', '--hide-scrollbars', '--force-device-scale-factor=1',
                    '--window-size=1920,1080', '--screenshot=' + os.path.join(out, key + '.png'),
                    'file://' + hp], check=True, capture_output=True)
    print('made', key)
