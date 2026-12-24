# Builds the Turbo Ridge page that ships inside the app: game.html with
# Three.js put inside it, so it needs no internet.
import pathlib
here = pathlib.Path(__file__).parent
lib = (here / 'vendor/three.min.js').read_text()
assert '</script' not in lib
page = (here / 'game.html').read_text().replace('/*THREE_JS*/', '/* Three.js r149, MIT licence, (c) three.js authors */\n' + lib)
out = here.parent.parent / 'android/app/src/main/assets/turbo/index.html'
out.parent.mkdir(parents=True, exist_ok=True)
out.write_text(page)
print(out.name, len(page) // 1024, 'KB')
