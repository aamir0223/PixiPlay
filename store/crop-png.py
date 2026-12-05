# Usage: python3 crop.py in.png out.png x y w h   (keeps the alpha channel)
import sys, zlib, struct
src, dst = sys.argv[1:3]; X, Y, W, H = map(int, sys.argv[3:7])
d = open(src, 'rb').read(); i = 8; idat = b''
while i < len(d):
    n = struct.unpack('>I', d[i:i+4])[0]; t = d[i+4:i+8]; c = d[i+8:i+8+n]
    if t == b'IHDR': w, h = struct.unpack('>II', c[:8])
    if t == b'IDAT': idat += c
    i += 12 + n
raw = zlib.decompress(idat); bpp = 4; stride = w * bpp
prev = bytearray(stride); p = 0; out = b''
for y in range(h):
    f = raw[p]; line = bytearray(raw[p+1:p+1+stride]); p += 1 + stride
    for x in range(stride):
        a = line[x-bpp] if x >= bpp else 0; b = prev[x]; cc = prev[x-bpp] if x >= bpp else 0
        if f == 1: line[x] = (line[x] + a) & 255
        elif f == 2: line[x] = (line[x] + b) & 255
        elif f == 3: line[x] = (line[x] + ((a + b) >> 1)) & 255
        elif f == 4:
            pa, pb, pc = abs(b-cc), abs(a-cc), abs(a+b-2*cc)
            pr = a if pa <= pb and pa <= pc else (b if pb <= pc else cc)
            line[x] = (line[x] + pr) & 255
    prev = line
    if Y <= y < Y + H: out += b'\x00' + bytes(line[X*4:(X+W)*4])
def chunk(t, c): return struct.pack('>I', len(c)) + t + c + struct.pack('>I', zlib.crc32(t + c) & 0xffffffff)
open(dst, 'wb').write(b'\x89PNG\r\n\x1a\n' + chunk(b'IHDR', struct.pack('>IIBBBBB', W, H, 8, 6, 0, 0, 0)) + chunk(b'IDAT', zlib.compress(out, 9)) + chunk(b'IEND', b''))
