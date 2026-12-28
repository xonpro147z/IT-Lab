"""Phồng bộ biểu tượng phẳng (src/ic3/world/ci.js) thành khối đất nặn, một hướng sáng, gộp vào src/ui/icons.webp.
Chạy: python3 tools/icons-clay.py  (cần cairosvg, opencv-python-headless, numpy). In ra thứ tự ô để dán vào CLAY trong ci.js."""
import re, os, io, json, numpy as np, cv2, cairosvg
R = os.path.join(os.path.dirname(__file__), '..'); src = open(R + '/src/ic3/world/ci.js').read(); CELL, S, M = 112, 448, 26
ICONS = re.findall(r"^\s+(\w+): '(<.*>)',$", src, re.M); NAVY = (0x24, 0x33, 0x5c)
def ras(el):  # một hình → RGBA float
    svg = f'<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 48 48" width="{S-2*M}" height="{S-2*M}" stroke-linecap="round" stroke-linejoin="round">{el}</svg>'
    a = cv2.imdecode(np.frombuffer(cairosvg.svg2png(bytestring=svg.encode()), np.uint8), cv2.IMREAD_UNCHANGED)[:, :, [2, 1, 0, 3]].astype(np.float32) / 255
    return cv2.copyMakeBorder(a, M, M, M, M, cv2.BORDER_CONSTANT)
L = np.array([-.5, -.72, .62], np.float32); L /= np.linalg.norm(L); H = L + [0, 0, 1]; H /= np.linalg.norm(H)
def clay(rgb, a, r):  # bo tròn mép theo khoảng cách tới viền, chiếu một nguồn sáng trên trái
    d = np.minimum(cv2.distanceTransform((a > .5).astype(np.uint8), cv2.DIST_L2, 5) / r, 1); h = cv2.GaussianBlur(np.sqrt(np.maximum(0, 1 - (1 - d) ** 2)) * r, (0, 0), 5)
    gx, gy = cv2.Sobel(h, cv2.CV_32F, 1, 0, scale=.125), cv2.Sobel(h, cv2.CV_32F, 0, 1, scale=.125); n = np.dstack([-gx, -gy, np.ones_like(h)]); n /= np.linalg.norm(n, axis=2, keepdims=True)
    k = np.clip(n @ L, 0, 1)[..., None]; sp = np.clip(n @ H, 0, 1)[..., None] ** 38; y = np.linspace(1.05, .93, S, dtype=np.float32)[:, None, None]
    return np.clip(rgb * (.56 + .72 * k) * y + sp * .42, 0, 1)
def over(dst, rgb, a): a = a[..., None]; o = a + dst[..., 3:] * (1 - a); dst[..., :3] = (rgb * a + dst[..., :3] * dst[..., 3:] * (1 - a)) / np.maximum(o, 1e-5); dst[..., 3:] = o
def icon(body):
    out = np.zeros((S, S, 4), np.float32)
    for el in re.findall(r'<[^>]+/>', body):
        line = 'fill="none"' in el; own = re.search(r'stroke="(#\w+)"', el); sw = float((re.search(r'stroke-width="([\d.]+)"', el) or [0, 2.4])[1])
        if line and own and own[1] == '#fff' and sw < 3: continue  # vệt bóng vẽ tay: đã có bóng thật
        if line:
            e = el if own else el.replace('/>', ' stroke="#24335c"/>'); e = e if 'stroke-width' in e else e.replace('/>', f' stroke-width="{sw}"/>'); p = ras(e); a = p[..., 3]; under = out[..., 3] > .5
            if not own: # nét khắc trên khối: chỉ làm sẫm chỗ dưới nó
                m = (a * under)[..., None]; out[..., :3] *= 1 - .52 * m; a = a * ~under
                if a.max() < .1: continue
            over(out, clay(p[..., :3], a, 14), a); continue
        p = ras(re.sub(r' stroke="none"', '', el)); a = p[..., 3]; sh = cv2.warpAffine(cv2.GaussianBlur(a, (0, 0), 9), np.float32([[1, 0, 4], [0, 1, 10]]), (S, S)); m = (sh * (1 - a) * .42)[..., None]; out[..., :3] *= 1 - m * [.9, .75, .6]
        over(out, clay(p[..., :3], a, 34 if (a > .5).sum() > 9000 else 15), a)
    a = out[..., 3]; rim = cv2.GaussianBlur(cv2.dilate(a, cv2.getStructuringElement(cv2.MORPH_ELLIPSE, (15, 15))), (0, 0), 1.6); base = np.zeros_like(out); gs = cv2.warpAffine(cv2.GaussianBlur(rim, (0, 0), 7), np.float32([[1, 0, 0], [0, 1, 11]]), (S, S)); over(base, np.float32([.03, .16, .18]), gs * .28)
    over(base, np.float32([.055, .25, .27]), np.clip(rim, 0, 1)); over(base, out[..., :3], a); q = base.copy(); q[..., :3] *= q[..., 3:]; q = cv2.resize(q, (CELL, CELL), interpolation=cv2.INTER_AREA); q[..., :3] /= np.maximum(q[..., 3:], 1e-5); return (np.clip(q, 0, 1) * 255).round().astype(np.uint8)
if __name__ == '__main__':
    from PIL import Image
    N = 10; rows = -(-len(ICONS) // N); sheet = np.zeros((rows * CELL, N * CELL, 4), np.uint8)
    for i, (k, b) in enumerate(ICONS): sheet[i // N * CELL:(i // N + 1) * CELL, i % N * CELL:(i % N + 1) * CELL] = icon(b)
    Image.fromarray(sheet).save(R + '/src/ui/icons.webp', quality=90, method=6, exact=False); print(len(ICONS), sheet.shape, os.path.getsize(R + '/src/ui/icons.webp'))
    s = re.sub(r"const CLAY = '[^']*'", "const CLAY = '" + ' '.join(k for k, _ in ICONS) + "'", src); open(R + '/src/ic3/world/ci.js', 'w').write(s)
