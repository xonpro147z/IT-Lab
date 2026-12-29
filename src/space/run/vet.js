// Hai đoạn Python chạy cùng mã của học sinh trong py-worker.js:
// VET: ghi lại từng bước chạy THẬT (dòng, biến, ngăn xếp lời gọi, điều kiện, vị trí in ra) để xem lại, tua tới tua lui.
// ROBOT: sa bàn cho Robot phiêu lưu; mọi luật nằm ở đây, giao diện chỉ diễn lại nhật ký.
var VET = String.raw`
import sys, ast, json, types, traceback
class _Du(BaseException): pass
def _gt(v, d=0):
    t = type(v)
    if v is None or t is bool: return ['k', str(v)]
    if t in (int, float):
        try: return ['n', repr(v)[:60]]
        except ValueError: return ['e', 'số rất lớn']
    if t is str: return ['s', v[:200], len(v)]
    if d > 3: return ['e', '…']
    if t in (list, tuple): return ['l' if t is list else 't', [_gt(x, d + 1) for x in v[:24]], len(v)]
    if t is dict: return ['d', [[_gt(k, d + 1), _gt(x, d + 1)] for k, x in list(v.items())[:24]], len(v)]
    if t in (set, frozenset): return ['b', [_gt(x, d + 1) for x in list(v)[:24]], len(v)]
    if t in (types.FunctionType, types.BuiltinFunctionType): return ['f', v.__name__]
    if t is type: return ['c', v.__name__]
    if t.__module__ == '__main__': return ['o', t.__name__, [[k, _gt(x, d + 1)] for k, x in list(getattr(v, '__dict__', {}).items())[:12]]]
    return ['e', t.__name__]
class _Ra:
    def __init__(s, f): s.f = f; s.n = 0; s.encoding = 'utf-8'
    def write(s, x): s.n += len(x); return s.f.write(x)
    def flush(s): s.f.flush()
    def __getattr__(s, k): return getattr(s.f, k)
class _Boc(ast.NodeTransformer):
    def __init__(s): s.t = []
    def boc(s, n):
        s.generic_visit(n); s.t.append(ast.unparse(n.test)); e = n.test
        n.test = ast.copy_location(ast.Call(ast.copy_location(ast.Name('__dk', ast.Load()), e), [ast.copy_location(ast.Constant(len(s.t) - 1), e), e], []), e); return n
    visit_If = visit_While = visit_IfExp = boc
def _chay(code, ns, rb, MAX=3000):
    buoc, kho, chi, dk, cut, err, to = [], [], {}, [], '', None, [0]; co = None
    an = set(ns.keys()) if hasattr(ns, 'keys') else set()
    def bien(f):
        L = []
        for k, v in list(f.f_locals.items()):
            if k.startswith('__') or (f.f_code.co_name == '<module>' and (k in an or type(v) is types.ModuleType)): continue
            L.append([k, _gt(v)])
            if len(L) >= 30: break
        s = json.dumps(L, ensure_ascii=False)
        if s not in chi: chi[s] = len(kho); kho.append(L); to[0] += len(s)
        return chi[s]
    def ghi(f, loai, them=None):
        ng, g = [], f
        while g and len(ng) < 20:
            if g.f_code.co_filename == 'main.py' and (g.f_code.co_name == '<module>' or g.f_code.co_name[0] != '<'): ng.append([g.f_code.co_name, g.f_lineno, bien(g)])
            g = g.f_back
        ng.reverse(); buoc.append([f.f_lineno, ng, ra.n, dk[:], len(_so) if rb else 0, loai] + ([them] if them is not None else [])); dk.clear()
        if len(buoc) >= MAX or to[0] > 2500000: raise _Du()
    def vet(f, ev, arg):
        if f.f_code.co_filename != 'main.py' or (f.f_code.co_name[0] == '<' and f.f_code.co_name != '<module>'): return None
        if ev == 'line': ghi(f, 'l')
        elif ev == 'return' and f.f_code.co_name != '<module>' : ghi(f, 'r', _gt(arg))
        return vet
    def _dk(i, v):
        if type(v) in (bool, int, float, str, list, tuple, dict, set, type(None)): dk.append([B.t[i], bool(v)])
        return v
    cu = sys.stdout; ra = sys.stdout = _Ra(cu); B = _Boc()
    try:
        cay = ast.fix_missing_locations(B.visit(ast.parse(code, 'main.py'))); co = compile(cay, 'main.py', 'exec'); g = {'__name__': '__main__', '__dk': _dk}
        for k in an: g[k] = ns[k]
        g['__name__'] = '__main__'; sys.settrace(vet)
        try: exec(co, g)
        finally: sys.settrace(None)
        buoc.append([0, [['<module>', 0, len(kho)]], ra.n, dk[:], len(_so) if rb else 0, 'h'])
        kho.append([[k, _gt(v)] for k, v in g.items() if not k.startswith('__') and k not in an and type(v) is not types.ModuleType][:30])
    except _Du: cut = 'Chỉ ghi lại ' + str(len(buoc)) + ' bước đầu. Chương trình dài hơn thế, hoặc vòng lặp chưa có điểm dừng.'
    except SystemExit: pass
    except BaseException as e:
        tb = e.__traceback__
        while tb and tb.tb_frame.f_code.co_filename != 'main.py': tb = tb.tb_next
        err = ''.join(traceback.format_exception(type(e), e, tb)) if tb or isinstance(e, SyntaxError) else type(e).__name__ + ': ' + str(e)
    finally: sys.stdout = cu
    return json.dumps({'trace': {'s': buoc, 'p': kho}, 'cut': cut, 'err': err}, ensure_ascii=False)
_so = []
`;
var ROBOT = String.raw`
import sys, json
class LoiRobot(Exception): pass
_so = []; _w = {}
_H = [(0, -1), (1, 0), (0, 1), (-1, 0)]
def _nap(j):
    d = json.loads(j); m = [list(r) for r in d['map']]; _so.clear(); _w.clear(); _w.update(m=m, h=d.get('h', 1), da=0, tong=0, may=0, mo=False)
    for y, r in enumerate(m):
        for x, c in enumerate(r):
            if c == 'S': _w['x'], _w['y'] = x, y
            if c == 'o': _w['tong'] += 1
            if c == 'x': _w['may'] += 1
def _dong():
    f = sys._getframe(2)
    while f and f.f_code.co_filename != 'main.py': f = f.f_back
    return f.f_lineno if f else 0
def _ghi(k, n=''):
    _so.append([k, _w['x'], _w['y'], _w['h'], _dong(), n])
    if len(_so) > 1500: raise LoiRobot('Robot đã làm hơn 1500 việc mà chưa xong. Có thể vòng lặp chưa có điểm dừng.')
def _o(x, y): return _w['m'][y][x] if 0 <= y < len(_w['m']) and 0 <= x < len(_w['m'][y]) else '#'
def _trong(h):
    dx, dy = _H[h % 4]; c = _o(_w['x'] + dx, _w['y'] + dy); return not (c in '#~' or (c == 'D' and not _w['mo']))
def di(n=1):
    for _ in range(n):
        dx, dy = _H[_w['h']]; c = _o(_w['x'] + dx, _w['y'] + dy)
        if not _trong(_w['h']): _ghi('dung'); raise LoiRobot('Robot không đi tiếp được: phía trước là ' + {'~': 'hố', 'D': 'cửa đang đóng'}.get(c, 'tường') + '.')
        _w['x'] += dx; _w['y'] += dy; _ghi('di')
def quay_trai(): _w['h'] = (_w['h'] - 1) % 4; _ghi('quay')
def quay_phai(): _w['h'] = (_w['h'] + 1) % 4; _ghi('quay')
def _lam(c, k, loi):
    if _o(_w['x'], _w['y']) != c: _ghi('hut'); raise LoiRobot(loi)
    _w['m'][_w['y']][_w['x']] = '.'; _ghi(k)
def nhat(): _lam('o', 'nhat', 'Ô này không có viên pin nào để nhặt.'); _w['da'] += 1
def sua(): _lam('x', 'sua', 'Ô này không có máy hỏng để sửa.'); _w['may'] -= 1
def bat():
    if _o(_w['x'], _w['y']) != 'n': _ghi('hut'); raise LoiRobot('Ô này không có công tắc.')
    _w['mo'] = not _w['mo']; _ghi('bat', 'mo' if _w['mo'] else 'dong')
def truoc_trong(): return _trong(_w['h'])
def trai_trong(): return _trong(_w['h'] - 1)
def phai_trong(): return _trong(_w['h'] + 1)
def co_pin(): return _o(_w['x'], _w['y']) == 'o'
def co_may_hong(): return _o(_w['x'], _w['y']) == 'x'
def co_cong_tac(): return _o(_w['x'], _w['y']) == 'n'
def tai_dich(): return _o(_w['x'], _w['y']) == 'G'
def so_pin(): return _w['da']
def noi(chu): _ghi('noi', str(chu)[:60])
def _ket():
    G = any('G' in r for r in _w['m']); thieu = []
    if _w['da'] < _w['tong']: thieu.append('còn ' + str(_w['tong'] - _w['da']) + ' viên pin chưa nhặt')
    if _w['may']: thieu.append('còn ' + str(_w['may']) + ' máy chưa sửa')
    if G and not tai_dich(): thieu.append('chưa tới lá cờ')
    return json.dumps({'ops': _so, 'win': not thieu, 'thieu': thieu, 'pin': _w['da']})
`;
