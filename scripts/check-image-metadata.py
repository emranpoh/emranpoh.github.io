#!/usr/bin/env python3
"""Block commits that add images carrying GPS location data.

Run by .git/hooks/pre-commit on the staged images. Also usable by hand:
  scripts/check-image-metadata.py            check staged images
  scripts/check-image-metadata.py --fix      strip EXIF/XMP from staged images (pixels unchanged), then re-stage them
"""
import io, subprocess, sys, shutil, struct

EXTS = ('.jpg', '.jpeg', '.png', '.webp', '.heic', '.tif', '.tiff')
try:
    from PIL import Image
except ImportError:
    print("check-image-metadata: Pillow not installed, skipping GPS check (pip3 install pillow).", file=sys.stderr)
    sys.exit(0)

def staged():
    out = subprocess.run(['git', 'diff', '--cached', '--name-only', '--diff-filter=ACMR', '-z'],
                         capture_output=True).stdout.decode().split('\0')
    return [f for f in out if f.lower().endswith(EXTS)]

def has_gps(data):
    try:
        im = Image.open(io.BytesIO(data))
        ex = im.getexif()
        if ex and ex.get_ifd(0x8825):
            return True
        xmp = im.info.get('xmp') or im.info.get('XML:com.adobe.xmp') or b''
        if isinstance(xmp, str): xmp = xmp.encode()
        return b'exif:GPSLatitude' in xmp
    except Exception:
        return b'GPSLatitude' in data

def strip(f):
    low = f.lower()
    if low.endswith('.webp') and shutil.which('webpmux'):
        for chunk in ('exif', 'xmp'):
            if subprocess.run(['webpmux', '-strip', chunk, f, '-o', f + '.tmp'], capture_output=True).returncode == 0:
                shutil.move(f + '.tmp', f)
        return
    d = open(f, 'rb').read()
    if d[:2] == b'\xff\xd8':      # JPEG: drop APP1 (EXIF/XMP) and APP13
        out, i = d[:2], 2
        while i < len(d):
            if d[i] != 0xFF: out += d[i:]; break
            m = d[i + 1]
            if m == 0xDA: out += d[i:]; break
            n = struct.unpack('>H', d[i + 2:i + 4])[0]
            if m not in (0xE1, 0xED): out += d[i:i + 2 + n]
            i += 2 + n
    elif d[:8] == b'\x89PNG\r\n\x1a\n':   # PNG: drop eXIf and text chunks
        out, i = d[:8], 8
        while i < len(d):
            n = struct.unpack('>I', d[i:i + 4])[0]
            if d[i + 4:i + 8] not in (b'eXIf', b'tEXt', b'iTXt', b'zTXt'): out += d[i:i + 12 + n]
            i += 12 + n
    else:
        print(f"  cannot strip {f} automatically (convert it to .webp or .jpg first)", file=sys.stderr); return
    open(f, 'wb').write(out)

files = staged()
bad = [f for f in files if has_gps(subprocess.run(['git', 'show', ':' + f], capture_output=True).stdout)]
if not bad:
    sys.exit(0)
if '--fix' in sys.argv:
    for f in bad:
        strip(f)
    subprocess.run(['git', 'add', '--'] + bad)
    still = [f for f in bad if has_gps(open(f, 'rb').read())]
    print(f"Stripped metadata from {len(bad) - len(still)} image(s).")
    sys.exit(1 if still else 0)
print("Commit blocked: these images contain GPS location data:", file=sys.stderr)
for f in bad: print("  " + f, file=sys.stderr)
print("Fix with: scripts/check-image-metadata.py --fix   (then commit again)", file=sys.stderr)
sys.exit(1)
