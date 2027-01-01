"""Writes the shared parts (parts.bin: triangles, bones, moves, masks) and one small file per person.
   python3 cast.py <mpfb data> <out>"""
import sys, os; exec(open(os.path.join(os.path.dirname(os.path.abspath(__file__)), 'body.py')).read())
from PIL import Image
from scipy.spatial import cKDTree
from people import PEOPLE
S = .1                                              # decimetres to metres
def bake(name):
    a = np.asarray(Image.open(f'{D}/textures/mpfb_{name}.jpg').convert('L')).astype(float) / 255; h, w = a.shape; o = np.zeros(len(V)); n = np.zeros(len(V))
    for f, t in zip(F, FT):
        for v, u in zip(f, t): x, y = VT[u]; o[v] += a[min(h-1, max(0, int((1-y)*h))), min(w-1, max(0, int(x*w)))]; n[v] += 1
    return o / np.maximum(n, 1)
ss = lambda a, b, x: (lambda t: t*t*(3-2*t))(np.clip((x-a)/(b-a), 0, 1))
R0 = shape(macro(.5, .5, .5, .5, {'african': .34, 'asian': .33, 'caucasian': .33}))      # everyone's average, in which the masks are drawn
eyeL, headC, neckJ, jaw, mouthJ = [mid(R0, 'joint-' + n) for n in ('l-eye', 'head', 'neck', 'jaw', 'mouth')]; top = R0[rng('body')][:, 1].max()
wt = json.load(open(f'{D}/rigs/standard/weights.game_engine.json'))['weights']
BONES = ['spine_03', 'neck_01', 'head', 'clavicle_l', 'upperarm_l', 'lowerarm_l', 'hand_l', 'clavicle_r', 'upperarm_r', 'lowerarm_r', 'hand_r'] + [f'{f}_0{i}_{s}' for s in 'lr' for f in ('thumb', 'index', 'middle', 'ring', 'pinky') for i in (1, 2, 3)]
JOINT = {'spine_03': 'joint-spine-1', 'neck_01': 'joint-neck', 'head': 'joint-head'}
for s in 'lr':
    JOINT |= {f'clavicle_{s}': f'joint-{s}-clavicle', f'upperarm_{s}': f'joint-{s}-shoulder', f'lowerarm_{s}': f'joint-{s}-elbow', f'hand_{s}': f'joint-{s}-hand'}
    for k, f in enumerate(('thumb', 'index', 'middle', 'ring', 'pinky')):
        for i in (1, 2, 3): JOINT[f'{f}_0{i}_{s}'] = f'joint-{s}-finger-{k+1}-{i}'
PARENT = {b: -1 if b == 'spine_03' else BONES.index('spine_03') if b[:4] in ('neck', 'clav') else BONES.index('neck_01') if b == 'head' else BONES.index('clavicle_' + b[-1]) if b[:5] == 'upper' else BONES.index('upperarm_' + b[-1]) if b[:5] == 'lower' else BONES.index('lowerarm_' + b[-1]) if b[:4] == 'hand' else BONES.index('hand_' + b[-1]) if '_01_' in b else BONES.index(b.replace('_02_', '_01_').replace('_03_', '_02_')) for b in BONES}
W = np.zeros((len(V), len(BONES)))
for b, l in wt.items():
    k = BONES.index(b) if b in BONES else 0
    for v, w in l: W[int(v), k] += w
# --- masks
P = R0; ax = np.abs(P[:, 0]); head = W[:, 2]
lip = bake('lips'); inside = bake('inside-mouth')
def ball(c, r, soft=1.): d = np.linalg.norm((np.stack([ax, P[:, 1], P[:, 2]], 1) - c) / r, axis=1); return np.exp(-d**2 * soft)
eh = eyeL[1]; my = mouthJ[1]; nose = P[(ax < .02) & (P[:, 1] < eh) & (P[:, 1] > my)]; nose = nose[nose[:, 2].argmax()]
cheek = ball(np.array([.42, (eh + my) / 2 + .02, nose[2] - .55]), np.array([.3, .24, .5])); ntip = ball(nose, np.array([.2, .2, .25])); ear = bake('ears')
blood = np.clip(cheek * .8 + ntip * .7 + ear * .12 + ball(np.array([.0, my - .42, nose[2] - .3]), np.array([.2, .15, .3])) * .35, 0, 1)
bone = np.clip(ss(eh + .15, eh + .5, P[:, 1]) + ss(-.1, .5, headC[2] - P[:, 2]) * (1 - ear), 0, 1)
softy = head * np.clip((1 - bone) * (.35 + .75 * ball(np.array([.42, my + .1, nose[2] - .55]), np.array([.35, .4, .6]))) + ear * .7 + lip * .3, 0, 1.1); softy += (1 - head) * .25
# hairline, by angle round the head: forehead, temple, before the ear, behind it, nape
c = np.array([0, eh, headC[2] - .1]); az = np.degrees(np.arctan2(ax, P[:, 2] - c[2])); hl = np.interp(az, [0, 25, 42, 55, 70, 82, 96, 110, 125, 150, 180], [eh + .70, eh + .69, eh + .60, eh + .30, eh + .20, eh - .02, eh + .22, eh - .05, eh - .42, eh - .62, eh - .66])
scalp = np.where(head > .3, P[:, 1] - hl, -1) * np.where(ear > .3, 0, 1) - (ear > .3) * .3
lid = ball(eyeL, np.array([.24, .14, .5])); under = ball(eyeL - np.array([0, .17, 0]), np.array([.22, .09, .5]))
ex = dict(lip=lip, inside=inside, blood=blood, soft=softy, scalp=np.clip(scalp, -1, 1), ear=ear, under=under)
base = sub(R0, True, {**ex, **{f'w{k}': W[:, k] for k in range(len(BONES))}})
w = np.stack([base[f'w{k}'] for k in range(len(BONES))], 1); i4 = np.argsort(-w, 1)[:, :4]; w4 = np.take_along_axis(w, i4, 1); w4 /= np.maximum(w4.sum(1, keepdims=True), 1e-6)
T = base['T']; N = len(base['P'])
def normals(p, t):
    n = np.zeros_like(p); f = np.cross(p[t[:, 1]] - p[t[:, 0]], p[t[:, 2]] - p[t[:, 0]])
    for k in range(3): np.add.at(n, t[:, k], f)
    return n / np.maximum(np.linalg.norm(n, axis=1, keepdims=True), 1e-9)
# drop the eye sockets' and mouth's far insides? kept: they hold the dark
# --- a T-shirt: the body under a neckline, let out and smoothed
p = base['P']; nb = neckJ[1]; side = np.abs(p[:, 0]); y0 = nb + .17; slope = .25; line = y0 - slope * (p[:, 2] - neckJ[2]) + .55; sleeve = w[:, [BONES.index('lowerarm_l'), BONES.index('lowerarm_r')]].sum(1); upper = w[:, [BONES.index('upperarm_l'), BONES.index('upperarm_r')]].sum(1)
sh, el = mid(R0, 'joint-l-shoulder'), mid(R0, 'joint-l-elbow'); along = ((np.stack([side, p[:, 1], p[:, 2]], 1) - sh) @ (el - sh)) / ((el - sh) @ (el - sh))
incl = (p[:, 1] < line) & ~((along > .62) & (upper + sleeve > .4)) & (w[:, 2] < .97) & (sleeve < .3) & (w[:, 11:].sum(1) + w[:, 6] + w[:, 10] < .1)
ct = T[incl[T].all(1)]; cu = np.unique(ct); ci = -np.ones(N, int); ci[cu] = np.arange(len(cu)); CT = ci[ct]
E = np.unique(np.sort(np.concatenate([CT[:, [0, 1]], CT[:, [1, 2]], CT[:, [2, 0]]]), 1), axis=0); ec = {}
for a, b in np.concatenate([CT[:, [0, 1]], CT[:, [1, 2]], CT[:, [2, 0]]]): k = (min(a, b), max(a, b)); ec[k] = ec.get(k, 0) + 1
rim = np.array(sorted({v for k, n in ec.items() if n == 1 for v in k})); rimE = np.array([k for k, n in ec.items() if n == 1])
isrim = np.zeros(len(cu), bool); isrim[rim] = True
def cloth(body):
    # cotton doesn't follow every dip of the body: average the surface over a few centimetres
    sb = body.copy(); calm = np.maximum(ss(-.5, -1.1, sb[:, 1] - y0), .6)[cu] * (1 - ss(.55, 1.25, side) * ss(-1.5, -.7, sb[:, 1] - y0))[cu]; tri = np.cross(sb[ct[:, 1]] - sb[ct[:, 0]], sb[ct[:, 2]] - sb[ct[:, 0]]); ar = np.zeros(len(cu))
    for k in range(3): np.add.at(ar, CT[:, k], np.linalg.norm(tri, axis=1))
    for _ in range(3):
        z = sb[cu]; nn = normals(sb, T)[cu]; near = cKDTree(z).query(z, 90, distance_upper_bound=.75); d, i = near; ok = np.isfinite(d); i = np.where(ok, i, 0); wt = np.where(ok, np.exp(-np.where(ok, d, 0) ** 2 / (2 * .27 ** 2)), 0) * ar[i] * np.clip((nn[i] * nn[:, None]).sum(2), 0, 1); m = (z[i] * wt[..., None]).sum(1) / wt.sum(1, keepdims=True); sb[cu] = z + (m - z) * calm[:, None]
    sb[cu] += normals(sb, T)[cu] * (.09 * calm)[:, None]; body = sb; q = body[cu] + normals(body, T)[cu] * .06
    for it in range(40):
        for _ in range(4):
            r = np.zeros_like(q); k = np.zeros(len(q))
            for a, b in ((0, 1), (1, 0)): np.add.at(r, rimE[:, a], q[rimE[:, b]]); np.add.at(k, rimE[:, a], 1)
            q[rim] = q[rim] * .5 + .5 * r[rim] / k[rim, None]
        s = np.zeros_like(q); n = np.zeros(len(q)); 
        for a, b in ((0, 1), (1, 0)): np.add.at(s, E[:, a], q[E[:, b]]); np.add.at(n, E[:, a], 1)
        m = s / n[:, None]; r = np.zeros_like(q); k = np.zeros(len(q))
        for a, b in ((0, 1), (1, 0)): np.add.at(r, rimE[:, a], q[rimE[:, b]]); np.add.at(k, rimE[:, a], 1)
        m[rim] = r[rim] / k[rim, None]; q = q * .45 + m * .55
        if it % 3 == 2: d = ((q - body[cu]) * normals(body, T)[cu]).sum(1); q += normals(body, T)[cu] * np.maximum(0, (.035) - d)[:, None]
    return q
# --- helper pieces that move with the face: tongue and the places teeth hang from
def collar(q, c):
    # a ribbed band sewn on the neck: two smooth rings on the shirt, with the band swept between them
    y, k, z0 = c; e = (y - k * (q[:, 2] - z0) - q[:, 1]) / np.sqrt(1 + k * k); th = np.arctan2(q[:, 0], q[:, 2] - z0); r = np.hypot(q[:, 0], q[:, 2] - z0); a = np.linspace(-np.pi, np.pi, 97)[:-1]
    H = lambda t: np.stack([np.ones_like(t), np.cos(t), np.cos(2 * t), np.cos(3 * t), np.cos(4 * t)], 1)
    def ring(at):
        m = (np.abs(e - at) < .07) & (r < 1.3); x = np.linalg.lstsq(H(th[m]), r[m], rcond=None)[0]; R = H(a) @ x; zz = R * np.cos(a); return np.stack([R * np.sin(a), y - k * zz - at * np.sqrt(1 + k * k), z0 + zz], 1)
    A, B = ring(.02), ring(.17); d = B - A; along = np.roll(A, -1, 0) - np.roll(A, 1, 0); n = np.cross(d, along); n /= np.linalg.norm(n, axis=1, keepdims=True); n *= np.sign((n * [[0, 1, 0]] + n * (A - [0, 0, z0]) * [1, 0, 1]).sum(1).mean())
    prof = [(.42, -.02), (.2, -.012), (.03, 0), (-.05, .016), (-.02, .032), (.1, .041), (.35, .045), (.65, .045), (.9, .04), (1.0, .028), (1.03, .0)]; V0 = np.concatenate([A + d * u + n * h for u, h in prof]); L = len(a); t = []
    for p0 in range(len(prof) - 1):
        for i in range(L): j = (i + 1) % L; a0, b0, c0, d0 = p0 * L + i, p0 * L + j, (p0 + 1) * L + i, (p0 + 1) * L + j; t += [[a0, c0, b0], [b0, c0, d0]]
    return V0, np.array(t)
def piece(name):
    vs = rng(name); m = {v: k for k, v in enumerate(vs)}; tr = [[m[f[0]], m[f[a]], m[f[a+1]]] for f in F if all(v in m for v in f) for a in range(1, len(f) - 1)]; return vs, np.array(tr)
lashes = [piece(f'helper-{s}-eyelashes-{k}') for s in 'lr' for k in (1, 2)]
def warp(P, eyes, style):
    """game-style proportions: a little more eye, a little less jaw"""
    Q = P.copy()
    for s in (1, -1):
        c = eyes * [s, 1, 1]; d = P - c; r = np.linalg.norm(d / [.44, .40, .6], axis=1); k = np.exp(-r**4) * style['eyes']; Q += d * k[:, None] * [1, 1.12, .55]
    y = P[:, 1]; f = ss(eyes[1] - .25, eyes[1] - 1.2, y) * (P[:, 1] > eyes[1] - 1.75); Q[:, 0] *= 1 - f * style['jaw'] * ss(eyes[1] - 2.1, eyes[1] - 1.5, y)
    h = ss(eyes[1] - 1.7, eyes[1] - .9, y); c = np.array([0, eyes[1] - 1.1, .3]); Q += (Q - c) * (h * style['head'])[:, None]
    return Q
def u8(a): return np.clip(np.round(a * 255), 0, 255).astype('u1')
class Pack:
    def __init__(s): s.b, s.h = b'', {}
    def add(s, n, a, **k): 
        while len(s.b) % 4: s.b += b'\0'
        s.h[n] = dict(at=len(s.b), n=int(a.size), type=a.dtype.str[1:], **k); s.b += a.tobytes()
    def q(s, n, a):
        lo, hi = a.min(0), a.max(0); k = np.maximum(hi - lo, 1e-9); s.add(n, np.round((a - lo) / k * 65535).astype('<u2'), lo=lo.tolist(), k=(k / 65535).tolist())
    def save(s, f, **meta): j = json.dumps({**meta, 'parts': s.h}).encode(); j += b' ' * (-len(j) % 4); open(f, 'wb').write(np.array([len(j)], '<u4').tobytes() + j + s.b); print(f, os.path.getsize(f) // 1024, 'KB')
os.makedirs(OUT, exist_ok=True); K0 = Pack()
hid = incl & (p[:, 1] < line - .82) & (along < .4); K0.add('tri', T[~hid[T].all(1)].astype('<u2')); K0.add('ctri', CT.astype('<u2')); 
cw = w[cu].copy(); ce = (line - .55 - p[:, 1])[cu]      # smooth weights, so cotton bends without a ripple; the collar only follows the chest
for _ in range(40):
    m = np.zeros_like(cw); n = np.zeros(len(cu))
    for a, b in ((0, 1), (1, 0)): np.add.at(m, E[:, a], cw[E[:, b]]); np.add.at(n, E[:, a], 1)
    cw = cw * .4 + .6 * m / n[:, None]
ws = w.copy(); ws[cu[~isrim]] = cw[~isrim]; i4 = np.argsort(-ws, 1)[:, :4]; w4 = np.take_along_axis(ws, i4, 1); w4 /= np.maximum(w4.sum(1, keepdims=True), 1e-6)
one = np.eye(len(BONES))[0]; K0.add('bone', i4.astype('u1')); K0.add('weight', u8(w4)); f = ss(.9, .25, ce)[:, None]; cw = cw * (1 - f) + one * f; c4 = np.argsort(-cw, 1)[:, :4]; cv4 = np.take_along_axis(cw, c4, 1); cv4 /= cv4.sum(1, keepdims=True); K0.add('cbone', c4.astype('u1')); K0.add('cweight', u8(cv4)); 
for n in ex: K0.add(n, u8(base[n] * .5 + .5 if n == 'scalp' else base[n]))
off = 0; ltri = []
for vs, tr in lashes: ltri.append(tr + off); off += len(vs)
K0.add('ltri', np.concatenate(ltri).astype('<u2')); lv = np.concatenate([vs for vs, _ in lashes])
K0.save(f'{OUT}/shared.bin', bones=BONES, parents=[PARENT[b] for b in BONES], moves=list(MOVES), n=N)
# A smile folds the skin beside the mouth into a hard crease. The lips keep their move, and the skin next to them follows more evenly.
_e = np.unique(np.sort(np.array([[f[i], f[(i + 1) % len(f)]] for f in F for i in range(len(f))]), 1), axis=0); _n = np.maximum(np.bincount(_e.ravel(), minlength=len(V)), 1)[:, None]
_w = (np.clip(ball(np.array([.42, my + .02, nose[2] - .45]), np.array([.34, .42, .6])) * 1.5, 0, 1) * (1 - np.clip(lip * 1.6, 0, 1)) * head)[:, None]
def calmer(d, times=14):
    for _ in range(times): a = np.zeros_like(d); np.add.at(a, _e[:, 0], d[_e[:, 1]]); np.add.at(a, _e[:, 1], d[_e[:, 0]]); d = d + (a / _n - d) * _w * .8
    return d
ONLY = [w for w in os.environ.get('ONLY', '').split(',') if w]
for who, q in PEOPLE.items():
    if ONLY and who not in ONLY: continue
    B = shape(macro(*q['macro']) + [t for n, w in q['shape'].items() for t in (both(*n.split('/l-'), w) if '/l-' in n else [(n, w)])]); st = q['style']; e = mid(B, 'joint-l-eye'); A = warp(B, e, st); k = Pack(); full = sub(A)['P']
    cl = cloth(full); tuck = full.copy(); tuck -= normals(full, T) * (ss(.05, .30, line - .55 - p[:, 1]) * incl * .11)[:, None]      # under the shirt the body draws in a little, so skin never shows through it
    k.q('pos', tuck * S); cq = mid(A, 'joint-neck'); cv, ctr = collar(cl, (cq[1] + .17, slope, cq[2])); k.q('cloth', cl * S); k.q('collar', cv * S); k.add('coltri', ctr.astype('<u2')); k.q('lash', A[lv] * S)
    for n, l in MOVES.items():
        d = np.zeros_like(V)
        for r, a in q['macro'][4].items(): d += a * sum(w * target(f'{U}{r}/{t}') for t, w in l)
        if n in ('smile', 'wide', 'part'): d = calmer(d)
        if n == 'cheek':            # a true smile: the cheeks bunch up and push the lower lids
            for s1 in (1, -1):
                c = e * [s1, 1, 1]; b = lambda o, r: np.exp(-(((B - c - np.array(o) * [s1, 1, 1]) / r) ** 2).sum(1))
                d += b((.10, -.52, .02), (.27, .24, .40))[:, None] * [.035 * s1, .10, .075]; lid = b((0, -.13, .12), (.26, .11, .22)) * (B[:, 1] < c[1] - .015); d += lid[:, None] * [0, .075, .012]
            d[rng('helper-l-eye')] = 0; d[rng('helper-r-eye')] = 0
        d = warp(B + d, e, st) - A; D1 = (sub(A + d)['P'] - full) * S; hit = np.where(np.abs(D1).max(1) > 4e-5)[0]; m = np.abs(D1).max(); k.add('m:' + n, np.round(D1[hit] / m * 127).astype('i1'), scale=float(m / 127)); k.add('i:' + n, hit.astype('<u2'))
        for a, vs in (('l:', lv),): x = d[vs] * S; z = max(np.abs(x).max(), 1e-7); k.add(a + n, np.round(x / z * 127).astype('i1'), scale=float(z / 127))
        if n == 'open': low = rng('helper-lower-teeth'); jawmove = (A + d)[low] * S
    eyes = [dict(c=(lambda v: ((v.max(0) + v.min(0)) / 2 * S).round(5).tolist())(A[rng(f'helper-{s}-eye')]), r=float((np.ptp(A[rng(f'helper-{s}-eye')][:, 0]) / 2 * S).round(5))) for s in 'lr']
    k.q('upper', A[rng('helper-upper-teeth')] * S); k.q('lower', A[low] * S); k.q('lowerOpen', jawmove)
    k.save(f'{OUT}/{who}.bin', joints=[(mid(A, JOINT[b]) * S).round(5).tolist() for b in BONES], eyes=eyes, collar=(lambda j: [float((j[1] + .17) * S), slope, float(j[2] * S)])(mid(A, 'joint-neck')), lash=[len(vs) for vs, _ in lashes], look=q['look'])
