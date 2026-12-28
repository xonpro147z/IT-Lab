#!/usr/bin/env python3
"""Kết xuất các đoạn nghe thử và ghép tiếng vào video quay từng khung hình.
python3 samples.py mau <thư mục ra>          – 7 đoạn mẫu .mp3
python3 samples.py ghep log.json video.mp4 ra.mp4 – phát lại nhật ký âm thanh của đảo (tick 50 ms) rồi ghép"""
import sys, os, json, base64, subprocess
from playwright.sync_api import sync_playwright
ALL = "const W=await import('/src/ic3/world/audio-list.js'),warm=[...Object.keys(W.LOOPS),...Object.keys(W.SHOTS)],inst=Object.keys(W.NOTES);"
OUT = "const v=new Uint8Array(O.wav(q.buf));let s='';for(let i=0;i<v.length;i+=32768)s+=String.fromCharCode(...v.subarray(i,i+32768));return [btoa(s),q.peakDb,q.rmsDb,q.clip];"
V = "{on:true,master:1,music:.6,amb:.75,chr:.8,veh:.8,ui:.9,mini:1,note:1}"
at = lambda L: "const Q=" + json.dumps(L) + ";for(const [w,n,p] of Q)if(t>=w&&t-d<w)a.sfx(n,p||null,34);"
S = {
  'island-ambience': (28, "e.want='main';e.duck=.0001;const k=t<9?0:t<18?1:2;Object.assign(e,k===0?{park:1,wind:.5,fall:.35}:k===1?{shore:1,park:.2,wind:.45}:{shore:.1,day:0,night:1,stream:.8});" + at([[11, 'gull', {'x': 9, 'z': 6}], [15, 'gull', {'x': -12, 'z': 9}], [21, 'frog', {'x': 5, 'z': 4}], [24.5, 'frog', {'x': -6, 'z': 5}]])),
  'island-music': (64, "e.force=true;e.park=.4;e.day=.5;e.wind=.1;e.step=1;e.onGround=false;e.want=t<26?'main':t<45?'beach':'library';"),
  'ui-sounds': (20, "e.want='main';e.duck=.0001;e.day=0;e.wind=0;e.park=0;" + at([[.4, 'hover'], [1, 'click'], [1.8, 'confirm'], [3, 'back'], [4, 'open'], [5, 'close'], [6, 'toggle'], [6.8, 'toggleOff'], [7.6, 'slider'], [7.8, 'slider'], [8, 'slider'], [9, 'page'], [10, 'equip'], [11.2, 'notify'], [12.6, 'success'], [14, 'error'], [15.4, 'coin'], [16.6, 'unlock']])),
  'racing-audio': (28, "e.want='race';e.force=true;e.game=true;e.ride='kart';e.day=0;e.wind=0;e.park=0;e.mps=t<3.2?0:t<9?Math.min(17,(t-3.2)*3.4):t<12?17-(t-9)*3:t<20?Math.min(21,8+(t-12)*3):t<24?21:Math.max(0,21-(t-24)*9);" + at([[.2, 'count'], [1.2, 'count'], [2.2, 'count'], [3.2, 'go'], [7, 'coin'], [9.3, 'drift'], [10.2, 'drift'], [12.4, 'boost'], [16, 'bump'], [19, 'hurry'], [23.8, 'crowd'], [24.6, 'victory']])),
  'fishing-audio': (18, "e.want='beach';e.shore=.9;e.park=.2;e.duck=.5;" + at([[1, 'cast'], [1.8, 'plop'], [5, 'gull', {'x': 10, 'z': 8}], [7, 'bite'], [7.5, 'tension'], [8, 'tension'], [8.4, 'splash'], [8.5, 'reel'], [10, 'success'], [10.2, 'splash'], [11.6, 'star']])),
  'reward-sounds': (20, "e.want='plaza';e.fall=.3;" + at([[1, 'xp'], [3, 'achieve'], [7, 'level'], [11.5, 'unlock'], [15, 'victory']])),
  'weather-audio': (30, "e.want=t<14?'main':'rain';e.force=true;e.rain=Math.max(0,Math.min(1,(t-4)/5));e.wind=.3+e.rain*.6;e.day=1-e.rain*.4;e.inside=t>21;e.step=t>19&&t<22?1:0;e.surf=t>21?'floor':'grass';" + at([[11, 'thunder'], [21, 'door'], [25, 'thunder']])),
}
def run(js):
    with sync_playwright() as p:
        b = p.chromium.launch(executable_path=os.environ.get('CHROME', '/usr/bin/google-chrome')); pg = b.new_page(); pg.on('pageerror', lambda e: print('LỖI', e)); pg.goto('http://localhost:8765/tools/audio/render.html'); pg.wait_for_function('window.ok'); r = [pg.evaluate(*j) if isinstance(j, tuple) else pg.evaluate(j) for j in js]; b.close(); return r
if sys.argv[1] == 'mau':
    out = sys.argv[2]; os.makedirs(out, exist_ok=True); R = run(["async()=>{" + ALL + "const q=await O.render({sec:%s,cfg:%s,warm,inst,frame:(t,d,a,e)=>{%s}});" % (sec, V, f) + OUT + "}" for sec, f in S.values()])
    for (n, (sec, _)), (b64, pk, rms, clip) in zip(S.items(), R):
        subprocess.run(['ffmpeg', '-y', '-v', 'error', '-i', '-', '-af', f'afade=t=out:st={sec - 1.2}:d=1.2', '-c:a', 'libmp3lame', '-q:a', '4', f'{out}/{n}.mp3'], input=base64.b64decode(b64), check=True); print(n, sec, 'giây, đỉnh', pk, 'dB, trung bình', rms, 'dB, chạm trần', clip)
else:
    log = json.load(open(sys.argv[2])); f = "async(L)=>{" + ALL + "const q=await O.render({sec:L.length*.05,dt:.05,replay:true,cfg:{on:true,master:1,music:.5,amb:.7,chr:.9,veh:.8,ui:.9,mini:1,note:1},warm,inst,frame:(t,d,a,e)=>{const F=L[Math.min(L.length-1,Math.round(t/.05))];if(!F||F.x)return;F.x=1;a.setListener(...F.l);Object.assign(e,F.e);for(const [k,...x] of F.q)a[k](...x);}});" + OUT + "}"
    b64, pk, rms, clip = run([(f, log)])[0]; subprocess.run(['ffmpeg', '-y', '-v', 'error', '-i', sys.argv[3], '-i', '-', '-map', '0:v', '-map', '1:a', '-c:v', 'copy', '-c:a', 'aac', '-b:a', '128k', '-shortest', '-movflags', '+faststart', sys.argv[4]], input=base64.b64decode(b64), check=True); print(sys.argv[4], len(log), 'khung, đỉnh', pk, 'dB, chạm trần', clip)
