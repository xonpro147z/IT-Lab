#!/usr/bin/env python3
"""Dựng bộ mẫu âm của đảo từ các bản ghi CC0 và nhạc cụ FluidR3 (CC BY 3.0).
python3 build_bank.py <thư mục nguồn> <src/ic3/world/audio>
Nguồn cần có: raw/<mã Freesound>.mp3, sf/<nhạc cụ>-<nốt>.mp3, gse/ (thư mục sounds của gói npm game-sound-effects 0.2).
Mỗi tệp: cắt lặng, lọc trầm nếu cần, cân độ to, nối vòng không vấp (vòng lặp), ghi OGG Vorbis và audio-list.js."""
import sys, os, json, glob, subprocess, numpy as np
from scipy.signal import butter, sosfiltfilt
SR = 44100
SRC, OUT = sys.argv[1], sys.argv[2]; os.makedirs(OUT, exist_ok=True)
K = 'gse/'
def load(f, ch=1):
    b = subprocess.run(['ffmpeg', '-v', 'error', '-i', os.path.join(SRC, f), '-ac', str(ch), '-ar', str(SR), '-f', 'f32le', '-'], capture_output=True).stdout
    x = np.frombuffer(b, np.float32).reshape(-1, ch).astype(np.float64)
    assert len(x), f
    return x
def filt(x, hp=0, lp=0):
    if hp: x = sosfiltfilt(butter(2, hp, 'hp', fs=SR, output='sos'), x, axis=0)
    if lp: x = sosfiltfilt(butter(2, lp, 'lp', fs=SR, output='sos'), x, axis=0)
    return x
def env(x, w=0.05):
    h = int(SR * w); m = (x ** 2).mean(1); n = max(1, len(m) // h); m = np.pad(m, (0, max(0, h - len(m)))); n = len(m) // h
    return np.sqrt(m[:n * h].reshape(n, h).mean(1) + 1e-14)
def level(x, rms=None, short=None, top=0.8):
    g = 10 ** (rms / 20) / np.sqrt((x ** 2).mean()) if rms is not None else 10 ** (short / 20) / env(x).max()
    x = x * g; over = np.abs(x).max()
    return x * min(1, top / over)
def save(name, x, q=3):
    p = subprocess.run(['ffmpeg', '-y', '-v', 'error', '-f', 'f32le', '-ar', str(SR), '-ac', str(x.shape[1]), '-i', '-', '-map_metadata', '-1', '-c:a', 'libvorbis', '-q:a', str(q), f'{OUT}/{name}.ogg'], input=x.astype(np.float32).tobytes(), capture_output=True)
    assert p.returncode == 0, p.stderr
def loop(name, f, sec, hp=0, lp=0, ch=2, rms=-26, at=None, q=2, xf=1.5):
    """chọn đoạn đều nhất rồi trộn chéo đuôi vào đầu: điểm nối liền mạch đúng từng mẫu"""
    x = filt(load(f, ch), hp, lp); xf = min(xf, sec / 4); need = int((sec + xf) * SR)
    if at is None:
        db = 20 * np.log10(env(x)); W = min(len(db) - 1, int(need / SR * 20)); best = (1e9, 0)
        for s in range(2, max(3, len(db) - W), 4):
            w = db[s:s + W]; best = min(best, (w.std() + 0.15 * (w.max() - np.median(w)), s))
        at = best[1] / 20
    x = x[int(at * SR):][:need]; n = int(sec * SR); assert len(x) >= n + 100, (name, len(x) / SR)
    m = len(x) - n; k = np.linspace(0, 1, m)[:, None]; y = x[:n].copy(); y[:m] = x[:m] * np.sin(k * np.pi / 2) + x[n:] * np.cos(k * np.pi / 2)
    save(name, level(y, rms=rms), q); return dict(at=round(at, 1), jump=float(np.abs(y[0] - y[-1]).max()))
def shot(name, f, hp=0, lp=0, short=-17, cap=1.2, start=0, rate=1.0):
    x = filt(load(f), hp, lp)[int(start * SR):]; e = np.abs(x[:, 0]); t = e.max() * 0.02; a = np.argmax(e > t); b = len(e) - np.argmax(e[::-1] > t * 0.6)
    x = x[max(0, a - 60):min(b, a + int(cap * SR))]
    if rate != 1: i = np.arange(0, len(x) - 1, rate); x = np.interp(i, np.arange(len(x)), x[:, 0])[:, None]
    o = min(len(x) // 3, int(0.06 * SR)); x[-o:] *= np.linspace(1, 0, o)[:, None] ** 1.5; x[:40] *= np.linspace(0, 1, 40)[:, None]
    save(name, level(x, short=short))
LOOPS, SHOTS, NOTES = {}, {}, {}
for n, a in {
    'sea': ('raw/459813.mp3', 13, 70), 'birds': ('raw/274175.mp3', 13, 900), 'leaves': ('raw/751473.mp3', 13, 160), 'stream': ('raw/442478.mp3', 9, 120), 'fall': ('raw/569457.mp3', 9, 150),
    'cricket': ('raw/175020.mp3', 10, 900), 'rain': ('raw/341846.mp3', 11, 260), 'fire': (K + 'opengameart/campfire-1.mp3', None, 120),
}.items():
    f, sec, hp = a
    if sec is None: sec = round(len(load(f)) / SR * 0.78, 1)
    LOOPS[n] = [sec, 2]; print(n, loop(n, f, sec, hp))
for n, f, sec, hp, lp in [('pcfan', 'raw/475334.mp3', 5, 60, 6000), ('engine', 'raw/154758.mp3', 3, 40, 5000), ('moped', 'raw/222804.mp3', 2.6, 50, 6000), ('wheel', 'raw/274481.mp3', 1.6, 500, 9000), ('skate', 'raw/243765.mp3', 2.2, 120, 7000)]:
    LOOPS[n] = [sec, 1]; print(n, loop(n, f, sec, hp, lp, ch=1, rms=-24, xf=0.35))
def many(n, L, **k):
    for i, f in enumerate(L): shot(f'{n}{i}', f, **k)
    SHOTS[n] = len(L)
imp = K + 'impact-sounds/'; rpg = K + 'rpg-audio/'; cas = K + 'casino-audio/'; oga = K + 'opengameart/'; ui = K + 'interface-sounds/'
many('grass', [f'{imp}footstep_grass_00{i}.mp3' for i in range(5)], hp=90, lp=7000)
many('sand', [f'{imp}footstep_snow_00{i}.mp3' for i in range(5)], hp=120, lp=5200)
many('wood', [f'{imp}footstep_wood_00{i}.mp3' for i in range(5)], hp=60, lp=6500)
many('stone', [f'{imp}footstep_concrete_00{i}.mp3' for i in range(5)], hp=90, lp=7500)
many('floor', [f'{imp}footstep_carpet_00{i}.mp3' for i in range(5)], hp=70, lp=6000)
many('dirt', [f'{rpg}footstep0{i}.mp3' for i in (0, 2, 4, 6, 8)], hp=70, lp=5000)
many('wade', [f'{oga}splash-{i}.mp3' for i in (1, 2, 3)], hp=200, lp=5000, cap=0.45)
many('splash', [f'{oga}splash-{i}.mp3' for i in (4, 5)], hp=100, cap=1.4)
many('knock', [f'{imp}impactWood_light_00{i}.mp3' for i in range(3)], hp=150, cap=0.25)
many('plank', [f'{imp}impactPlank_medium_00{i}.mp3' for i in range(3)], hp=80, cap=0.5)
many('soft', [f'{imp}impactSoft_medium_00{i}.mp3' for i in range(3)], hp=60, cap=0.4)
many('kickball', [f'{imp}impactSoft_heavy_00{i}.mp3' for i in range(3)], hp=60, cap=0.4)
many('metal', [f'{imp}impactMetal_light_00{i}.mp3' for i in range(3)], hp=200, lp=8000, cap=0.5)
many('bump', [f'{imp}impactPlate_light_00{i}.mp3' for i in range(3)], hp=80, lp=6000, cap=0.4)
many('door', [rpg + 'doorOpen_1.mp3', rpg + 'doorClose_2.mp3'], hp=60, cap=1.0)
many('page', [rpg + f'bookFlip{i}.mp3' for i in (1, 2, 3)], hp=150, cap=0.6)
many('coins', [rpg + 'handleCoins.mp3', rpg + 'handleCoins2.mp3'], hp=300, cap=0.6)
many('cloth', [rpg + f'cloth{i}.mp3' for i in (1, 3)], hp=120, cap=0.5)
many('creak', [rpg + 'creak2.mp3', rpg + 'creak3.mp3'], hp=100, lp=5000, cap=0.9)
many('card', [cas + f'card-slide-{i}.mp3' for i in (1, 3, 5)] , hp=200, cap=0.4)
many('chip', [cas + f'chip-lay-{i}.mp3' for i in (1, 2, 3)], hp=200, cap=0.3)
many('dice', [cas + 'dice-throw-1.mp3', cas + 'dice-throw-2.mp3'], hp=150, cap=1.0)
many('gull', [oga + f'seagull-{i}.mp3' for i in (1, 2, 3)], hp=500, cap=2.2)
many('bubble', [oga + f'bubbles-{i}.mp3' for i in (1, 3)], hp=150, cap=0.8)
many('thunder', [oga + 'thunder-1.mp3'], hp=35, cap=5, short=-15)
many('typing', [oga + 'typing-1.mp3'], hp=250, cap=1.6)
many('applause', [oga + 'applause-1.mp3'], hp=200, cap=3)
many('bell', [oga + 'bicycle_bell-1.mp3'], hp=400, cap=1.0)
many('carstart', [oga + 'car_start-1.mp3'], hp=60, lp=6000, cap=1.6)
many('skid', [K + f'freesound/tire_skid-{i}.mp3' for i in (1, 2)], hp=250, lp=5000, cap=0.7)
many('frog', [oga + 'frog-1.mp3', oga + 'frog-2.mp3'], hp=200, cap=1.0)
many('leaf', [oga + f'leaves-{i}.mp3' for i in (1, 2, 3)], hp=200, cap=0.6)
many('whoosh', [oga + f'whoosh-{i}.mp3' for i in (1, 2, 3)], hp=150, cap=0.8)
SHORT = dict(acoustic_guitar_nylon='guitar', electric_piano_1='epiano', acoustic_bass='bass', string_ensemble_1='strings', glockenspiel='glock', orchestral_harp='harp', acoustic_grand_piano='piano', steel_drums='steel', music_box='musicbox', xylophone='xylo')
N = dict(C=0, D=2, E=4, F=5, G=7, A=9, B=11)
for f in sorted(glob.glob(os.path.join(SRC, 'sf', '*.mp3'))):
    i, k = os.path.basename(f)[:-4].rsplit('-', 1); i = SHORT.get(i, i); m = N[k[0]] + 12 * (int(k[1]) + 1); x = load('sf/' + os.path.basename(f))
    hold = i in ('strings', 'ocarina'); cap = 3.0 if hold else {'marimba': 1.3, 'xylo': 0.9, 'bass': 1.8, 'guitar': 2.2, 'kalimba': 1.8, 'steel': 1.8}.get(i, 2.4)
    a = np.argmax(np.abs(x[:, 0]) > np.abs(x).max() * 0.02); x = x[max(0, a - 40):a + int(cap * SR)]; o = int(0.35 * SR); x[-o:] *= np.linspace(1, 0, o)[:, None] ** 2
    save(f'i-{i}-{m}', level(x, short=-14, top=0.75), 2); NOTES.setdefault(i, []).append(m)
for v in NOTES.values(): v.sort()
with open(os.path.join(os.path.dirname(os.path.abspath(OUT)), 'audio-list.js'), 'w') as o:
    o.write('// Tự sinh bởi tools/audio/build_bank.py. Nguồn và giấy phép từng tệp: docs/AUDIO_CREDITS.md\n')
    o.write(f'export const LOOPS = {json.dumps(LOOPS)}; // tên: [giây, số kênh]\nexport const SHOTS = {json.dumps(SHOTS)}; // tên: số biến thể\nexport const NOTES = {json.dumps(NOTES)}; // nhạc cụ: các nốt MIDI có mẫu\n')
