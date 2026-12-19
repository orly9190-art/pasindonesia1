#!/usr/bin/env python3
"""Rakit website PAS (folder) menjadi SATU file HTML (untuk Google Apps Script / artifact).
Pakai (dari folder website):  python3 tools/buat-satu-file.py . website-pas.html
Hasilnya diunggah ke folder Google Drive yang dibaca google-apps-script/Website-Lihat.gs."""
import sys, os, re, json, base64, glob
ROOT, OUT = sys.argv[1], sys.argv[2]
SINI = os.path.join(os.path.dirname(os.path.abspath(__file__)), 'satu-file')
HEAD = open(os.path.join(SINI, 'kepala.html'), encoding='utf-8').read()
TAIL = open(os.path.join(SINI, 'ekor.js'), encoding='utf-8').read()
BOOT = open(os.path.join(SINI, 'boot.html'), encoding='utf-8').read()
MIME = {'.jpg': 'image/jpeg', '.jpeg': 'image/jpeg', '.png': 'image/png', '.svg': 'image/svg+xml', '.webp': 'image/webp', '.gif': 'image/gif'}
IMG = {}
for f in sorted(os.listdir(os.path.join(ROOT, 'assets/img'))):
    ext = os.path.splitext(f)[1].lower()
    if ext in MIME:
        IMG[f] = 'data:%s;base64,%s' % (MIME[ext], base64.b64encode(open(os.path.join(ROOT, 'assets/img', f), 'rb').read()).decode())
JS = {os.path.basename(f): open(f, encoding='utf-8').read() for f in sorted(glob.glob(os.path.join(ROOT, 'assets/js/*.js')))}
CSS = {os.path.basename(f): open(f, encoding='utf-8').read() for f in glob.glob(os.path.join(ROOT, 'assets/css/*.css'))}
def ubah(h):
    h = re.sub(r'<head>', '<head>\n' + BOOT.replace('\\', '\\\\'), h, count=1)
    h = re.sub(r'<link rel="icon" href="(?:\.\./)*assets/img/([^"]+)">', lambda m: '<link rel="icon" data-bundle-icon="assets/img/%s" href="__IMG__%s__">' % (m.group(1), m.group(1)), h)
    h = re.sub(r'<link rel="stylesheet" href="(?:\.\./)*assets/css/([^"]+)">', lambda m: '<style data-bundle-href="assets/css/%s">__CSS__%s__</style>' % (m.group(1), m.group(1)), h)
    h = re.sub(r'src="(?:\.\./)*assets/img/([^"]+)"', lambda m: 'src="__IMG__%s__" data-bundle-img="assets/img/%s"' % (m.group(1), m.group(1)) if m.group(1) in IMG else m.group(0), h)
    h = re.sub(r'<script src="(?:\.\./)*assets/js/([^"]+)"([^>]*)></script>', lambda m: '<script data-bundle-src="assets/js/%s"%s>__JS__%s__</script>' % (m.group(1), m.group(2), m.group(1)), h)
    return h
HAL = {}
for f in sorted(glob.glob(os.path.join(ROOT, '*.html'))):
    n = os.path.basename(f)[:-5]
    if n == '404': continue
    HAL['en/' + n] = ubah(open(f, encoding='utf-8').read())
for l in ['id', 'zh']:
    for f in sorted(glob.glob(os.path.join(ROOT, l, '*.html'))):
        HAL[l + '/' + os.path.basename(f)[:-5]] = ubah(open(f, encoding='utf-8').read())
HAL['admin'] = ubah(open(os.path.join(ROOT, 'admin/index.html'), encoding='utf-8').read())
sisa = [(k, re.findall(r'(?<![-\w])(?:src|href)="(?:\.\./)*assets/[^"]*', v)[:3]) for k, v in HAL.items() if re.search(r'(?<![-\w])(?:src|href)="(?:\.\./)*assets/', v)]
if sisa: print('PERINGATAN aset belum dibungkus di:', sisa)
def js(o): return json.dumps(o, ensure_ascii=False).replace('</', '<\\/').replace('\u2028', '\\u2028').replace('\u2029', '\\u2029')
out = HEAD + '  var HALAMAN = ' + js(HAL) + ';\n  var IMG = ' + js(IMG) + ';\n  var JS = ' + js(JS) + ';\n  var CSS = ' + js(CSS) + TAIL
open(OUT, 'w', encoding='utf-8').write(out)
print('OK', OUT, round(len(out.encode()) / 1e6, 2), 'MB', len(HAL), 'halaman', len(IMG), 'gambar')
