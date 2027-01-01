"""Shapes people from the CC0 MakeHuman body (MPFB2 data): one shared mesh, a small file per person.
   python3 body.py <mpfb data folder> <out folder>"""
import bpy, sys, gzip, json, itertools, numpy as np
D, OUT = sys.argv[1], sys.argv[2]
V, F, FT, VT, grp = [], [], [], [], []
g = ''
for l in open(f'{D}/3dobjs/base.obj'):
    p = l.split()
    if not p: continue
    if p[0] == 'v': V.append([float(x) for x in p[1:4]])
    elif p[0] == 'vt': VT.append([float(x) for x in p[1:3]])
    elif p[0] == 'g': g = p[1]
    elif p[0] == 'f':
        q = [x.split('/') for x in p[1:]]; F.append([int(x[0]) - 1 for x in q]); FT.append([int(x[1]) - 1 for x in q]); grp.append(g)
V, VT = np.array(V), np.array(VT)
cache = {}
def target(name):
    if name not in cache:
        d = np.zeros_like(V)
        for l in gzip.open(f'{D}/targets/{name}.target.gz', 'rt'):
            p = l.split()
            if len(p) == 4 and p[0][0] != '#': d[int(p[0])] = [float(x) for x in p[1:]]
        cache[name] = d
    return cache[name]
def both(folder, name, w): return [(f'{folder}/l-{name}', w), (f'{folder}/r-{name}', w)]
def macro(sex, age, weight, muscle, race):
    """age 0 baby, .1875 child, .5 young, 1 old"""
    def two(v, a, b, lo, hi): t = np.clip((v - lo) / (hi - lo), 0, 1); return [(a, 1 - t), (b, t)]
    ages = two(age, 'baby', 'child', 0, .1875) if age < .1875 else two(age, 'child', 'young', .1875, .5) if age < .5 else two(age, 'young', 'old', .5, 1)
    ws = two(weight, 'minweight', 'averageweight', 0, .5) if weight < .5 else two(weight, 'averageweight', 'maxweight', .5, 1)
    ms = two(muscle, 'minmuscle', 'averagemuscle', 0, .5) if muscle < .5 else two(muscle, 'averagemuscle', 'maxmuscle', .5, 1)
    ss = [('female', 1 - sex), ('male', sex)]; out = []
    for (s, a), (y, b), (w, c), (m, d) in itertools.product(ss, ages, ws, ms):
        if a*b*c*d > 1e-4: out.append((f'macrodetails/universal-{s}-{y}-{m}-{w}', a*b*c*d))
    for (s, a), (y, b), (r, c) in itertools.product(ss, ages, race.items()):
        if a*b*c > 1e-4: out.append((f'macrodetails/{r}-{s}-{y}', a*b*c))
    return out
def shape(targets):
    P = V.copy()
    for n, w in targets: P += w * target(n)
    return P
U = 'expression/units/'
# the face's own muscles, as plain names
MOVES = {
 'shutL': [('eye-left-closure', 1)], 'shutR': [('eye-right-closure', 1)],
 'wideL': [('eye-left-opened-up', 1)], 'wideR': [('eye-right-opened-up', 1)],
 'slitL': [('eye-left-slit', 1)], 'slitR': [('eye-right-slit', 1)],
 'frownL': [('eyebrows-left-down', 2.1)], 'frownR': [('eyebrows-right-down', 2.1)],
 'browL': [('eyebrows-left-up', 1.9)], 'browR': [('eyebrows-right-up', 1.9)],
 'inner': [('eyebrows-left-inner-up', 2.2), ('eyebrows-right-inner-up', 2.2)],
 'smile': [('mouth-corner-puller', 1)], 'open': [('mouth-open', 1)], 'part': [('mouth-part-later', 1)],
 'oo': [('mouth-pursing', 1)], 'out': [('mouth-protusion', 1)], 'wide': [('mouth-retraction', 1)],
 'press': [('mouth-compression', 1)], 'lift': [('mouth-elevation', 1)], 'low': [('mouth-depression', 1)],
 'sad': [('mouth-depression-retraction', 1)], 'teeth': [('mouth-parling', 1)], 'up': [('mouth-upward-retraction', 1)], 'roll': [('mouth-eversion', 1)],
 'cheek': [],
 'sniff': [('nose-left-elevation', 1), ('nose-right-elevation', 1)], 'flare': [('nose-left-dilatation', 1), ('nose-right-dilatation', 1)],
}
gr = json.load(open(f'{D}/mesh_metadata/basemesh_vertex_groups.json'))
def rng(n): return np.concatenate([np.arange(a, b + 1) for a, b in gr[n]])
def mid(P, n): return P[rng(n)].mean(0)
def keep():
    """body above the waist, and the whole of both arms (they hang below it)"""
    cut = mid(V, 'joint-spine-2')[1]; out = []
    for i, f in enumerate(F):
        if grp[i] == 'body' and (V[f][:, 1].mean() > cut or np.abs(V[f][:, 0]).mean() > 2.3): out.append(i)
    return out
K = keep()
used = np.unique(np.concatenate([F[i] for i in K])); idx = -np.ones(len(V), int); idx[used] = np.arange(len(used))
def sub(P, uv=False, extra=None, level=1):
    me = bpy.data.meshes.new('m'); me.from_pydata(P[used].tolist(), [], [[int(idx[v]) for v in F[i]] for i in K]); me.update()
    if uv:
        l = me.uv_layers.new(name='uv'); k = 0
        for i in K:
            for t in FT[i]: l.data[k].uv = VT[t]; k += 1
    if extra:
        for n, a in extra.items():
            at = me.attributes.new(n, 'FLOAT', 'POINT'); at.data.foreach_set('value', a[used].astype('f4'))
    o = bpy.data.objects.new('o', me); bpy.context.scene.collection.objects.link(o)
    m = o.modifiers.new('s', 'SUBSURF'); m.levels = level; m.boundary_smooth = 'PRESERVE_CORNERS'; m.uv_smooth = 'NONE'
    e = o.evaluated_get(bpy.context.evaluated_depsgraph_get()).to_mesh()
    co = np.zeros(len(e.vertices) * 3, 'f4'); e.vertices.foreach_get('co', co); r = dict(P=co.reshape(-1, 3))
    if uv:
        e.calc_loop_triangles(); t = np.zeros(len(e.loop_triangles) * 3, 'i4'); e.loop_triangles.foreach_get('vertices', t); r['T'] = t.reshape(-1, 3)
        l = np.zeros(len(e.loop_triangles) * 3, 'i4'); e.loop_triangles.foreach_get('loops', l); u = np.zeros(len(e.loops) * 2, 'f4'); e.uv_layers[0].data.foreach_get('uv', u); r['UV'] = u.reshape(-1, 2)[l]
    if extra:
        for n in extra: a = np.zeros(len(e.vertices), 'f4'); e.attributes[n].data.foreach_get('value', a); r[n] = a
    bpy.data.objects.remove(o); bpy.data.meshes.remove(me); return r
