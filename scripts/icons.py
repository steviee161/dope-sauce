"""Flat lime green icons: one solid color, no symbol."""
import struct, zlib
RGB = bytes((0xA3, 0xE6, 0x35))
def chunk(t, d): return struct.pack('>I', len(d)) + t + d + struct.pack('>I', zlib.crc32(t + d))
for n in (180, 192, 512):
    raw = (b'\0' + RGB * n) * n
    open(f'public/icon-{n}.png', 'wb').write(b'\x89PNG\r\n\x1a\n' + chunk(b'IHDR', struct.pack('>IIBBBBB', n, n, 8, 2, 0, 0, 0)) + chunk(b'IDAT', zlib.compress(raw, 9)) + chunk(b'IEND', b''))
