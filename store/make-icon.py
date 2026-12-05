# One shape list -> SVG (for PNG renders) and Android VectorDrawable.
import sys
def rr(x,y,w,h,r):
    return (f"M{x+r},{y} H{x+w-r} A{r},{r} 0 0 1 {x+w},{y+r} V{y+h-r} "
            f"A{r},{r} 0 0 1 {x+w-r},{y+h} H{x+r} A{r},{r} 0 0 1 {x},{y+h-r} "
            f"V{y+r} A{r},{r} 0 0 1 {x+r},{y} Z")
def ell(cx,cy,rx,ry):
    return f"M{cx-rx},{cy} A{rx},{ry} 0 1 0 {cx+rx},{cy} A{rx},{ry} 0 1 0 {cx-rx},{cy} Z"
def body(dy=0):
    return [rr(206,372+dy,612,236,118), ell(318,600+dy,112,132), ell(706,600+dy,112,132)]
SH='#3d0f86'
shapes=[]
for p in body(26): shapes.append((p,SH,0.32))          # shadow
for p in body(0): shapes.append((p,'#FFFFFF',1))       # controller
# D-pad
shapes += [(rr(287,463,150,50,16),'#7B3CFF',1),(rr(337,413,50,150,16),'#7B3CFF',1)]
# face buttons
for cx,cy,c in [(705,430,'#FFC83D'),(760,488,'#FF5D8F'),(705,546,'#4CD787'),(650,488,'#3FB8FF')]:
    shapes.append((ell(cx,cy,32,32),c,1))
# little center buttons
shapes += [(rr(470,470,36,22,11),'#D6CCF0',1),(rr(518,470,36,22,11),'#D6CCF0',1)]
# pixels popping out above
for x,y,w,r,c in [(330,232,92,22,'#FFD23F'),(446,186,64,16,'#3FDCFF'),(254,300,54,14,'#5CE08A')]:
    shapes.append((rr(x,y,w,w,r),c,1))
VC=(512,493)   # visual centre of the picture
BG='''<defs><linearGradient id="bg" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stop-color="#8a3cff"/><stop offset="0.55" stop-color="#c13bdc"/><stop offset="1" stop-color="#ff5d8f"/></linearGradient>
<radialGradient id="glow" cx="0.28" cy="0.22" r="0.65"><stop offset="0" stop-color="#ffffff" stop-opacity="0.38"/><stop offset="1" stop-color="#ffffff" stop-opacity="0"/></radialGradient></defs>
<rect width="1024" height="1024" fill="url(#bg)"/><rect width="1024" height="1024" fill="url(#glow)"/>'''
def svg(scale):
    tx=512-VC[0]*scale; ty=512-VC[1]*scale
    g=''.join(f'<path d="{d}" fill="{c}" fill-opacity="{a}"/>' for d,c,a in shapes)
    return f'<svg xmlns="http://www.w3.org/2000/svg" width="1024" height="1024" viewBox="0 0 1024 1024">{BG}<g transform="translate({tx} {ty}) scale({scale})">{g}</g></svg>'
def vector(scale):
    tx=512-VC[0]*scale; ty=512-VC[1]*scale
    paths=''.join(f'        <path android:pathData="{d}" android:fillColor="{c}"'+(f' android:fillAlpha="{a}"' if a!=1 else '')+' />\n' for d,c,a in shapes)
    return f'''<?xml version="1.0" encoding="utf-8"?>
<!-- PixiPlay launcher icon picture: a game controller with colored pixel
     buttons and pixels popping out. Drawn inside the adaptive icon's safe zone.
     Generated from store/pixiplay-icon.svg's shapes. -->
<vector xmlns:android="http://schemas.android.com/apk/res/android"
    android:width="108dp"
    android:height="108dp"
    android:viewportWidth="1024"
    android:viewportHeight="1024">
    <group android:scaleX="{scale}" android:scaleY="{scale}" android:translateX="{tx:.1f}" android:translateY="{ty:.1f}">
{paths}    </group>
</vector>
'''
open('full.svg','w').write(svg(1.0))
open('legacy_sq.svg','w').write(svg(0.92))
open('legacy_rd.svg','w').write(svg(0.84))
open('ic_launcher_foreground.xml','w').write(vector(0.74))
