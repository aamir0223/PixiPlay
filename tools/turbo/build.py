# Builds the Turbo Ridge page that ships inside the app: game.html with
# Three.js put inside it, so it needs no internet.
import pathlib
import shutil
here = pathlib.Path(__file__).parent
lib = (here / 'vendor/three.min.js').read_text()
assert '</script' not in lib
page = (here / 'game.html').read_text().replace('/*THREE_JS*/', '/* Three.js r149, MIT licence, (c) three.js authors */\n' + lib)
# the 3D car, made by make-car3d.py
page = page.replace('/*CAR3D*/null', (here / 'car3d.json').read_text())
# the far mountains and city, painted; inside the page so WebGL may use it
import base64
page = page.replace('/*PANO*/', 'data:image/webp;base64,' + base64.b64encode((here / 'pano.webp').read_bytes()).decode())
out = here.parent.parent / 'android/app/src/main/assets/turbo/index.html'
out.parent.mkdir(parents=True, exist_ok=True)
out.write_text(page)
# the two painted places behind the Garage and Career screens
shutil.rmtree(out.parent / 'art', ignore_errors=True)
shutil.copytree(here / 'art', out.parent / 'art')
print(out.name, len(page) // 1024, 'KB')
