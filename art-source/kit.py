"""Shared building blocks for every painted room: floors, walls, doors, joinery, lights and output.

A room is a function in rooms_*.py. It calls shell(...) once, adds furniture, and names:
  solid(y, fn)        furniture she can walk behind: the game redraws it over her when she is further back than y
  state(name, fn)     something that appears during play (an open safe); hide=[...] removes what it replaces
Positions are the game's own 640 x 384 units, heights are metres. See lib.py."""
import json
from lib import *

TEX = os.path.join(HERE, 'textures')
R = random.Random(1890)
SOLID, STATE, NIGHT, FLAMES, VARIANT, SPRITE = [], [], [], [], [], []
M = {}


def group(fn):
    before = set(bpy.data.objects)
    fn()
    bpy.context.view_layer.update()
    return [o for o in bpy.data.objects if o not in before]


def solid(y, fn):
    g = group(fn)
    SOLID.append((y, g, None))
    return g


def state(name, fn=None, hide=(), y=None, pad=6, rect=None, light=None):
    n = len(FLAMES)
    g = group(fn) if fn else []
    del FLAMES[n:]
    for o in g:
        o.hide_render = True
    STATE.append((name, g, list(hide), pad, rect, light))
    if y:
        SOLID.append((y, g, name))
    return g


# ---------- materials ----------
def tinted(m, stain=.35, scale=.5):
    """multiply by the mesh's own colours, and by slow uneven staining"""
    n, l = m.node_tree.nodes, m.node_tree.links
    b = n['Principled BSDF']
    at = n.new('ShaderNodeAttribute')
    at.attribute_name = 'v'
    g = n.new('ShaderNodeNewGeometry')
    no = n.new('ShaderNodeTexNoise')
    no.inputs['Scale'].default_value, no.inputs['Detail'].default_value, no.inputs['Roughness'].default_value = scale * .6, 9, .62
    l.new(g.outputs['Position'], no.inputs['Vector'])
    r = n.new('ShaderNodeMapRange')
    r.inputs[1].default_value, r.inputs[2].default_value = .22, .72
    r.inputs[3].default_value, r.inputs[4].default_value = 1 - stain * 1.1, 1 + stain * .3
    l.new(no.outputs['Fac'], r.inputs[0])
    last = b.inputs['Base Color'].links[0].from_socket
    for src in (at.outputs['Color'], r.outputs[0]):
        mx = n.new('ShaderNodeMix')
        mx.data_type, mx.blend_type = 'RGBA', 'MULTIPLY'
        mx.inputs['Factor'].default_value = 1
        l.new(last, mx.inputs[6])
        l.new(src, mx.inputs[7])
        last = mx.outputs[2]
    l.new(last, b.inputs['Base Color'])
    return m


def pic(name, tint='#ffffff', rough=.92, bump=0):
    m = picture(name, os.path.join(TEX, name + '.png'), rough, bump, .06)
    n, l = m.node_tree.nodes, m.node_tree.links
    b = n['Principled BSDF']
    mx = n.new('ShaderNodeMix')
    mx.data_type, mx.blend_type = 'RGBA', 'MULTIPLY'
    mx.inputs['Factor'].default_value = 1
    l.new(b.inputs['Base Color'].links[0].from_socket, mx.inputs[6])
    mx.inputs[7].default_value = (*[c * 1.0 for c in lin(tint)], 1)
    l.new(mx.outputs[2], b.inputs['Base Color'])
    return m


def wood(name, col, **k):
    """grain along z (posts) and along x (rails)"""
    a = dict(rough=.42, var=.2, scale=2.2, bump=.12, bscale=30, dirt='#0b0806', coat=.12)
    a.update(k)
    M[name] = mat(name, col, stretch=(9, 9, .9), **a)
    M[name + 'h'] = mat(name + 'h', col, stretch=(.9, 9, 9), **a)


def materials():
    wood('oak', '#2f2118')
    wood('door', '#3a281c', coat=.2)
    wood('walnut', '#33231a', coat=.25)
    wood('pine', '#4d3a28', coat=0, rough=.75, per=.14)
    wood('grey', '#4a443b', coat=0, rough=.85, per=.16)
    wood('black', '#17120f', coat=.35)
    wood('painted', '#5b5f56', coat=.05, rough=.6, per=.06)
    q = dict(
        cut=('#15110e', .95, 0, dict(var=.3, scale=5, bump=.5, bscale=18, spec=.05)),
        stone=('#5b564c', .85, 0, dict(var=.22, scale=4, bump=.35, bscale=30, spec=.15, dirt='#14110d')),
        pale=('#7d776a', .8, 0, dict(var=.18, scale=5, bump=.3, bscale=36, spec=.2, dirt='#1b1813')),
        marble=('#8f8b82', .4, 0, dict(var=.2, scale=3, spec=.5, dirt='#2a2620')),
        brass=('#8a6a35', .36, 1, dict(var=.3, scale=14, dirt='#1a120a')),
        dull=('#5d4a2c', .55, 1, dict(var=.35, scale=9, dirt='#120c07')),
        gilt=('#7c5f31', .46, .85, dict(var=.4, scale=16, dirt='#140d07', bump=.3, bscale=60)),
        iron=('#25231f', .55, .9, dict(var=.3, scale=20)),
        steel=('#5f6664', .42, .85, dict(var=.25, scale=6, dirt='#14120f', bump=.08, bscale=50)),
        rust=('#4a2e1f', .85, .3, dict(var=.5, scale=9, bump=.3, bscale=50)),
        enamel=('#8b8f86', .32, 0, dict(var=.14, scale=5, spec=.5, dirt='#2b2219')),
        green=('#39463d', .4, .1, dict(var=.18, scale=5, spec=.4, dirt='#100e0b')),
        red=('#6a2a22', .45, .1, dict(var=.25, scale=8, dirt='#170b08')),
        wax=('#b9a27a', .45, 0, dict(var=.08)),
        leather=('#2a1a13', .4, 0, dict(var=.25, scale=9, spec=.5, dirt='#080504')),
        oxblood=('#4a1f1b', .42, 0, dict(var=.28, scale=7, spec=.45, dirt='#0d0504', bump=.15, bscale=70)),
        cloth=('#3c2420', .95, 0, dict(var=.2, scale=20, spec=.05, bump=.2, bscale=160)),
        linen=('#5e5747', .95, 0, dict(var=.14, scale=10, spec=.04, bump=.2, bscale=150, dirt='#2d281f')),
        velvet=('#3b1a20', .95, 0, dict(var=.3, scale=6, spec=.03, dirt='#0c0506')),
        ceramic=('#8d9089', .22, 0, dict(var=.1, scale=4, spec=.6, dirt='#2a2620')),
        paper=('#a3957a', .9, 0, dict(var=.12, scale=14, spec=.05, per=.12)),
        ink=('#1d1712', .9, 0, dict(var=.1)),
        rubber=('#0e0e0e', .5, 0, dict(var=.2)),
        soot=('#0a0807', 1, 0, dict(var=.3, spec=0)),
        dark=('#050403', 1, 0, dict(spec=0, var=0)),
        coal=('#0c0c0d', .4, 0, dict(var=.4, scale=30, spec=.5, bump=.6, bscale=40)),
        bone=('#a09479', .6, 0, dict(var=.2, scale=12, dirt='#2a2015')),
        soil=('#1a130d', 1, 0, dict(var=.4, scale=40, bump=1, bscale=80, spec=.02)),
        leaf=('#2f3b22', .7, 0, dict(var=.35, scale=12, per=.35)),
        clay=('#6b3d28', .8, 0, dict(var=.2, scale=8, dirt='#1c0f09')),
        teal=('#24383a', .4, .5, dict(var=.2, scale=6, dirt='#0b0d0c')),
        sand=('#6d6047', .95, 0, dict(var=.2, scale=12, bump=.3, bscale=90, dirt='#17130c')),
    )
    for k, (c, r, mt, a) in q.items():
        M[k] = M[k + 'h'] = mat(k, c, r, mt, **a)


def glass(name, col, rough=.06, k=.0):
    m = bpy.data.materials.new(name)
    m.use_nodes = True
    b = m.node_tree.nodes['Principled BSDF']
    b.inputs['Base Color'].default_value = (*lin(col), 1)
    b.inputs['Roughness'].default_value = rough
    b.inputs['Transmission Weight'].default_value = .92
    b.inputs['IOR'].default_value = 1.2
    if k:
        b.inputs['Emission Color'].default_value = (*lin(col), 1)
        b.inputs['Emission Strength'].default_value = k
    return m


# ---------- masonry, tiles and boards as real pieces ----------
def grid_faces(nx, ny):
    return [(j * (nx + 1) + i, j * (nx + 1) + i + 1, (j + 1) * (nx + 1) + i + 1, (j + 1) * (nx + 1) + i) for j in range(ny) for i in range(nx)]


def cells(name, rects, to, m, rise=.012, inset=.012, dome=0):
    """rects = [(u0, u1, v0, v1, (r, g, b))]; each becomes a worn block. `to` maps (u, v, height) to the world"""
    vs, fs, cs = [], [], []
    for u0, u1, v0, v1, c in rects:
        h = rise * R.uniform(.55, 1.2)
        k = len(vs)
        if dome:
            n = 6
            for j in range(n + 1):
                for i in range(n + 1):
                    a, b = i / n, j / n
                    vs.append(to(u0 + (u1 - u0) * a, v0 + (v1 - v0) * b, dome * (math.sin(math.pi * a) * math.sin(math.pi * b)) ** .55))
            q = [tuple(k + t for t in f) for f in grid_faces(n, n)]
        else:
            i_ = min(inset, (u1 - u0) * .3, abs(v1 - v0) * .3)
            for a, b, t in ((u0, v0, 0), (u1, v0, 0), (u1, v1, 0), (u0, v1, 0)):
                vs.append(to(a, b, 0))
            for a, b in ((u0 + i_, v0 + i_), (u1 - i_, v0 + i_), (u1 - i_, v1 - i_), (u0 + i_, v1 - i_)):
                vs.append(to(a + R.uniform(-.3, .3) * i_, b + R.uniform(-.3, .3) * i_, h + R.uniform(-.12, .12) * rise))
            q = [(k + 4, k + 5, k + 6, k + 7)] + [(k + t, k + (t + 1) % 4, k + 4 + (t + 1) % 4, k + 4 + t) for t in range(4)]
        fs += q
        cs += [c] * len(q)
    o = obj(name, vs, fs, m, bool(dome))
    at = o.data.color_attributes.new('v', 'FLOAT_COLOR', 'CORNER')
    for p in o.data.polygons:
        for li in p.loop_indices:
            at.data[li].color = (*cs[p.index], 1)
    return o


def grey(lo=.7, hi=1.2):
    v = R.uniform(lo, hi)
    return (v, v * R.uniform(.97, 1.02), v * R.uniform(.94, 1.03))


def fpos(u, v, h):
    return Vector((u, v, h))


def wpos(u, v, h):
    return Vector((u, -h, v))


FX0, FX1 = (26 - 320) / PX, (614 - 320) / PX
FY0, FY1 = P(0, 358).y, P(0, 60).y


def courses(u0, u1, v0, v1, w, h, gap, stagger=.5, jw=.1, jh=.0, col=grey, skip=0):
    out, v, k = [], v0, 0
    while v < v1 - .001:
        hh = h * R.uniform(1 - jh, 1 + jh)
        u = u0 - w * (stagger * (k % 2) + R.uniform(0, jw))
        while u < u1:
            ww = w * R.uniform(1 - jw, 1 + jw)
            a, b = max(u, u0), min(u + ww, u1)
            if b - a > gap * 3 and R.random() >= skip:
                out.append((a + gap / 2, b - gap / 2, v + gap / 2, min(v + hh, v1) - gap / 2, col()))
            u += ww
        v += hh
        k += 1
    return out


def floor(kind, col=None, **k):
    slab(-20, 660, 40, 404, -.4, -.05, M['dark'] if kind == 'boards' else mat('bed', '#1a1714', .95, var=.3, spec=.05), 0)
    if kind == 'boards':
        m = tinted(mat('boards', col or '#4a3525', .5, var=.17, scale=1.6, stretch=(11, .8, 1) if not k.get('across') else (.8, 11, 1), bump=.1, bscale=22), k.get('stain', .4))
        w = k.get('w', .27)
        if k.get('across'):
            rc = courses(FX0, FX1, FY0, FY1, 3.2, w, .004, .37, .3, .12)
        else:
            rc = [(c, d, a, b, q) for a, b, c, d, q in courses(FY0, FY1, FX0, FX1, 3.4, w, .004, .41, .3, .14)]
        return cells('boards', rc, lambda u, v, h: Vector((u, v, h - .012)), m, .012, .004)
    if kind == 'parquet':  # squares of four blocks, laid by turns along and across
        s, n, a, b = .56, 4, [], []
        for j in range(int((FY1 - FY0) / s) + 1):
            for i in range(int((FX1 - FX0) / s) + 1):
                u, v = FX0 + i * s, FY0 + j * s
                for q in range(n):
                    c, e = u + s * q / n, v + s * q / n
                    if (i + j) % 2:
                        a.append((u + .002, u + s - .002, e + .002, e + s / n - .002, grey(.7, 1.15)))
                    else:
                        b.append((c + .002, c + s / n - .002, v + .002, v + s - .002, grey(.6, 1.0)))
        for rc, st in ((a, (.8, 11, 1)), (b, (11, .8, 1))):
            cells('parquet', rc, lambda u, v, h: Vector((u, v, h - .01)), tinted(mat('parq', col or '#4a3020', .42, var=.17, scale=1.8, stretch=st, bump=.08, bscale=22), k.get('stain', .4)), .009, .004)
        return
    if kind == 'flags':
        m = tinted(mat('flags', col or '#514d45', .7, var=.2, scale=3, bump=.35, bscale=26, spec=.25, dirt='#0d0b09'), .5)
        return cells('flags', courses(FX0, FX1, FY0, FY1, k.get('w', 1.25), k.get('h', .8), .02, .45, .28, .2, lambda: grey(.65, 1.2)), lambda u, v, h: Vector((u, v, h - .03)), m, .03, .02)
    if kind == 'tiles':
        s = k.get('s', .6)
        m = tinted(mat('tiles', '#ffffff', .32, var=.08, scale=6, spec=.45, dirt='#0d0c0a', bump=.06, bscale=14), .5)
        c1, c2 = np.array(lin(col or '#5d625c')), np.array(lin(k.get('col2', '#2b302e')))
        rc, j, v = [], 0, FY0
        while v < FY1:
            i, u = 0, FX0
            while u < FX1:
                c = (c1 if (i + j) % 2 else c2) * R.uniform(.82, 1.12)
                if R.random() < k.get('lost', .012):
                    c = c * 0 + .02
                rc.append((u + .003, u + s - .003, v + .003, v + s - .003, tuple(c)))
                u += s
                i += 1
            v += s
            j += 1
        return cells('tiles', rc, lambda u, v, h: Vector((u, v, h - .01)), m, .01, .006)
    if kind == 'concrete':
        m = tinted(mat('concrete', col or '#4c4b46', .82, var=.16, scale=2, bump=.25, bscale=34, spec=.2), .6, .45)
        return cells('concrete', courses(FX0, FX1, FY0, FY1, k.get('w', 2.4), k.get('h', 2.4), .016, 0, 0, 0, lambda: grey(.86, 1.08)), lambda u, v, h: Vector((u, v, h - .012)), m, .012, .01)
    if kind == 'plates':
        m = tinted(mat('plates', col or '#454a4a', .46, .75, var=.2, scale=3, bump=.1, bscale=60, dirt='#0d0b08'), .6)
        rc = courses(FX0, FX1, FY0, FY1, 2.0, 1.5, .02, .5, 0, 0, lambda: grey(.8, 1.1))
        cells('plates', rc, lambda u, v, h: Vector((u, v, h - .016)), m, .014, .008)
        rv = []
        for a, b, c, d, q in rc:
            n = max(2, round((b - a) / .24))
            for i in range(n):
                u = a + .06 + (b - a - .12) * i / (n - 1)
                rv += [(u - .016, u + .016, t - .016, t + .016, q) for t in (c + .06, d - .06)]
        return cells('rivets', rv, lambda u, v, h: Vector((u, v, h)), m, .008, .009)


ZT = 2.9


def wall(kind, col=None, x0=-20, x1=660, z0=0, z1=ZT, **k):
    a, b = P(x0, 64).x, P(x1, 64).x
    rc = None
    if kind == 'paper':
        m = M.get('paperwall') or pic('paper', col or '#ffffff')
        M['paperwall'] = m
        return obj('wall', [(a, 0, z0), (b, 0, z0), (b, 0, z1), (a, 0, z1)], [(0, 1, 2, 3)], m, uvs=[((q - 32) / 576, h / 2.263) for q, h in ((x0, z0), (x1, z0), (x1, z1), (x0, z1))])
    box(((a + b) / 2, .015, (z0 + z1) / 2), (b - a, .02, z1 - z0), M.get('mortar') or M.setdefault('mortar', mat('mortar', k.get('mortar', '#1f1b17'), .95, var=.3, spec=.03)), 0)
    if kind == 'brick':
        m = tinted(mat('brick', col or '#4b2f26', .88, var=.22, scale=9, bump=.4, bscale=50, spec=.12, dirt='#0c0907'), .55, .8)
        return cells('brick', courses(a, b, z0, z1, .25, .088, .012, .5, .05, .05, lambda: grey(.6, 1.25), k.get('skip', .004)), wpos, m, .016, .008)
    if kind == 'stone':
        m = tinted(mat('ashlar', col or '#4a463e', .88, var=.2, scale=4, bump=.45, bscale=28, spec=.12, dirt='#0c0a08'), .55, .8)
        return cells('stone', courses(a, b, z0, z1, .62, .31, .02, .5, .25, .14, lambda: grey(.65, 1.2)), wpos, m, .03, .02)
    if kind == 'tile':
        m = tinted(mat('wtile', col or '#6c756c', .22, var=.1, scale=8, spec=.55, dirt='#100e0b'), .5, .9)
        top = k.get('top', 1.5)
        cells('tile', courses(a, b, z0, min(top, z1), .155, .155, .008, 0, 0, 0, lambda: grey(.82, 1.08), .02), wpos, m, .006, .004)
        if z1 > top:
            wall('plaster', k.get('plaster', '#57564b'), x0, x1, top, z1)
            moulding(x0, x1, 64, [(0, 0), (.02, 0), (.026, .02), (.02, .045), (0, .05)], M['green'], top)
        return
    if kind == 'plaster':
        m = M.get('plaster') or tinted(mat('plaster', col or '#565045', .95, var=.14, scale=2, bump=.2, bscale=20, spec=.05), .7, .7)
        M['plaster'] = m
        return cells('plaster', [(a, b, z0, z1, (1, 1, 1))], wpos, m, .004, .001)
    if kind == 'planks':
        m = tinted(mat('planks', col or '#3d2f23', .8, var=.24, scale=2, stretch=(9, 9, .8), bump=.2, bscale=26, dirt='#0a0705'), .5, .7)
        return cells('planks', [(c, d, a_, b_, q) for a_, b_, c, d, q in courses(z0, z1, a, b, 3.1, .2, .006, 0, .02, .2, lambda: grey(.65, 1.15))], wpos, m, .014, .006)
    if kind == 'steel':
        m = tinted(mat('wsteel', col or '#434947', .5, .7, var=.22, scale=3, bump=.1, bscale=40, dirt='#0c0a08'), .6, .9)
        rc = courses(a, b, z0, z1, 1.3, 1.16, .014, .5, 0, 0, lambda: grey(.78, 1.1))
        cells('steel', rc, wpos, m, .014, .008)
        rv = []
        for p, q, c, d, g in rc:
            n = max(2, round((q - p) / .2))
            rv += [(p + .05 + (q - p - .1) * i / (n - 1) - .015, p + .05 + (q - p - .1) * i / (n - 1) + .015, t - .015, t + .015, g) for i in range(n) for t in (c + .05, d - .05)]
        return cells('rivets', rv, lambda u, v, h: Vector((u, -.012 - h, v)), m, .01, .008)
    if kind == 'padded':
        m = tinted(mat('padded', col or '#6a6350', .9, var=.14, scale=7, bump=.15, bscale=120, spec=.08, dirt='#120f0a'), .55, .8)
        return cells('padded', courses(a, b, z0, z1, .36, .36, .0, .5, 0, 0, lambda: grey(.85, 1.08)), wpos, m, dome=.075)
    if kind == 'drapes':
        m = mat('drapes', col or '#2c1a2a', .96, var=.22, scale=5, spec=.03, dirt='#060306')
        n, vs = round((b - a) / .02), []
        for z in (z0, z0 + .6, 1.6, z1):
            for i in range(n + 1):
                u = a + (b - a) * i / n
                f = .05 + .045 * math.sin(u * 19 + math.sin(u * 2.3) * 2 + z * .4) + .018 * math.sin(u * 47 + z)
                vs.append((u, -f * (1.2 - z * .12), z))
        return obj('drapes', vs, grid_faces(n, 3), m, True)


def dado(x0, x1, h=.6, w='oak', panels=True):
    a, b = P(x0, 64).x, P(x1, 64).x
    V, H = M[w], M[w + 'h']
    box(((a + b) / 2, -.012, h / 2), (b - a, .024, h), H, 0)
    moulding(x0, x1, 64, [(0, 0), (.045, 0), (.045, .1), (.036, .115), (.03, .135), (.02, .145), (0, .145)], H)
    moulding(x0, x1, 64, [(0, -.05), (.03, -.045), (.04, -.02), (.062, -.008), (.066, .012), (.05, .022), (0, .026)], H, h)
    if not panels:
        return
    n = max(1, round((x1 - x0) / 35))
    xs = [x0 + (x1 - x0) * i / n + (R.uniform(-1.2, 1.2) if 0 < i < n else 0) for i in range(n + 1)]
    for i in range(n):
        l_, r_ = P(xs[i] + 4, 64).x, P(xs[i + 1] - 4, 64).x
        fielded((l_ + r_) / 2, -.03, (h + .09) / 2, r_ - l_, h - .27, V, H)


def fielded(x, y, z, w, h, V, H, d=.018):
    for dx, dz, sx, sz in ((0, h / 2, w, .022), (0, -h / 2, w, .022), (-w / 2, 0, .022, h), (w / 2, 0, .022, h)):
        box((x + dx, y, z + dz), (sx + .012, d, sz + .012), H if sx > sz else V, .006)
    box((x, y + .002, z), (w - .1, d * .9, h - .1), V, .012)


def skirting(x0=-20, x1=660, h=.14, w='oakh'):
    moulding(x0, x1, 64, [(0, 0), (.03, 0), (.03, h * .75), (.018, h), (0, h)], M[w])


# ---------- doors ----------
def door_back(xc, w=72, h=1.93, style='wood', col='door', gap=False):
    cx, W2 = P(xc, 64).x, w / PX / 2
    if style == 'wood':
        V, H = M['oak'], M['oakh']
        for s in (-1, 1):
            box((cx + s * (W2 - .1), -.05, h / 2), (.2, .1, h), V, .012)
            box((cx + s * (W2 - .1), -.105, h / 2 + .06), (.09, .02, h - .3), V, .008)
            box((cx + s * (W2 - .1), -.065, .11), (.23, .13, .22), V, .012)
        moulding(xc - w / 2 - 1.5, xc + w / 2 + 1.5, 64, [(0, 0), (.11, 0), (.12, .05), (.12, .12), (.17, .16), (.2, .2), (.2, .24), (0, .25)], H, h - .06)
        lw = W2 * 2 - .4
        box((cx, .0, h / 2 - .03), (lw, .05, h - .06), M[col], .004)
        pw = (lw - .34) / 2
        for s in (-1, 1):
            for zc, hh in ((.47, .62), (1.02, .24), (1.5, .5)):
                fielded(cx + s * (pw / 2 + .055), -.03, zc, pw, hh, M[col], M[col + 'h'])
        knob(cx + lw / 2 - .075, -.04, 1.02)
    elif style == 'plank':
        for s in (-1, 1):
            box((cx + s * (W2 - .12), -.05, h / 2), (.24, .1, h), M['stone'], .03)
        box((cx, -.06, h + .1), (W2 * 2 + .1, .12, .24), M['stone'], .03)
        lw = W2 * 2 - .48
        n = 5
        for i in range(n):
            box((cx - lw / 2 + lw * (i + .5) / n, -.01, h / 2), (lw / n - .008, .05, h - .02), M['pine'], .006)
        for z in (.4, h - .42):
            box((cx - .02, -.045, z), (lw * .94, .014, .07), M['iron'], .004)
            for i in range(4):
                lathe((cx - lw * .4 + lw * .25 * i, -.052, z), [(.016, 0), (.012, .01), (0, .014)], M['iron'], 8, (math.radians(90), 0, 0))
        tube([(cx + lw * .36, -.05, 1.06), (cx + lw * .36, -.1, 1.0), (cx + lw * .36, -.05, .94)], .011, M['iron'], cyclic=False)
    else:  # steel
        for s in (-1, 1):
            box((cx + s * (W2 - .06), -.04, h / 2), (.12, .1, h), M['teal'], .01)
        box((cx, -.04, h), (W2 * 2, .1, .12), M['teal'], .01)
        lw = W2 * 2 - .24
        box((cx, .0, h / 2), (lw, .05, h), M['steel'], .01)
        box((cx, -.03, h / 2), (lw - .14, .02, h - .2), M['steel'], .02)
        box((cx, -.045, h * .78), (lw * .46, .02, .16), M['iron'], .01)
        box((cx, -.052, h * .78), (lw * .36, .02, .08), M['dark'], .004)
        box((cx + lw * .34, -.07, h * .48), (.05, .05, .24), M['iron'], .01)
        for z in (.2, h * .5, h - .25):
            box((cx - lw * .48, -.05, z), (.06, .04, .16), M['iron'], .01)


def knob(x, y, z):
    box((x, y + .01, z - .02), (.055, .012, .2), M['brass'], .006)
    lathe((x, y, z + .02), [(.012, 0), (.012, .03), (.03, .04), (.034, .058), (.026, .076), (0, .08)], M['brass'], 18, (math.radians(90), 0, 0))


LOW = .2


def cutaway(left=None, right=None, front=None, skirt='oak', jamb='door'):
    """the other three walls, sawn off low like a doll's house. left/right: True for a door at y 166-234; front: door centre x"""
    for side, dr in ((0, left), (1, right)):
        x0, x1 = (-4, 32) if not side else (608, 644)
        for a, b in (((44, 166), (234, 404)) if dr else ((44, 404),)):
            slab(x0, x1, a, b, -.1, LOW, M['cut'], .012)
            e = (x1 - 1.5, x1) if not side else (x0, x0 + 1.5)
            slab(e[0], e[1], a, b, 0, LOW + .004, M[skirt], .004)
        if dr:
            slab(x0, x1, 166, 234, -.1, -.012, M['dark'], 0)
            slab(x0 if side else 8, x1 if not side else 632, 168, 232, -.05, .006, M[jamb + 'h'] if jamb + 'h' in M else M[jamb], .004)
            for y in (166, 234):
                slab(22 if not side else 606, 34 if not side else 618, y - 3, y + 3, 0, LOW + .05, M[jamb], .01)
    for a, b in (((-4, front - 34), (front + 34, 644)) if front else ((-4, 644),)):
        slab(a, b, 352, 404, -.1, .05, M['cut'], .012)
        slab(max(a, 32), min(b, 608), 351, 352.6, 0, .055, M[skirt], .004)
    if front:
        slab(front - 34, front + 34, 352, 372, -.1, -.01, M['stone'], .01)
        slab(front - 33, front + 33, 361, 366.5, .01, .06, M[jamb], .006)
        for x in (front - 36, front + 36):
            slab(x - 3.5, x + 3.5, 350, 372, 0, .075, M[jamb], .01)
    # the mass of the house above and beside: stops outside light, never seen
    for X, z, w, h in ((0, 9.9, 30, 14), (-9.2, 1.5, 4, 3), (9.2, 1.5, 4, 3)):
        o = box((X, .3, z), (w, .3, h), M['cut'], 0)
        o.visible_camera = o.visible_diffuse = o.visible_glossy = False
        o['hood'] = 1


def window(x0, x1, y=50, lead='#17181a', bars=3, tree=True, col='#79858e', k=.9):
    """leaded window in the back wall; leave the wall open between x0 and x1 above wallz(y)"""
    sill, xa, xb = wallz(y), P(x0, 64).x, P(x1, 64).x
    xm, G = (xa + xb) / 2, .3
    L = mat('lead', lead, .6, .6)
    for s, X in ((-1, xa), (1, xb)):
        box((X + s * .02, -.03, (3 + sill) / 2), (.13, .1, 3 - sill), M['oak'], .014)
        box((X - s * .004, .25, 1.5), (.012, .5, 3), M['stone'], 0)
    box((xm, -.07, sill - .03), (xb - xa + .34, .26, .06), M['oakh'], .014)
    box((xm, .15, sill - .02), (xb - xa, .3, .04), M['stone'], .01)
    for X, w in ((xm, .075), (xa, .07), (xb, .07)):
        box((X, G, 1.6), (w, .09, 2.6), M['stone'], .015)
    box((xm, G, 1.5), (xb - xa, .06, .05), M['stone'], .01)
    for a, b in ((xa, xm), (xm, xb)):
        for i in range(1, bars + 1):
            X = a + (b - a) * i / (bars + 1)
            tube([(X, G, sill), (X + R.uniform(-.004, .004), G, 2.4)], .0055, L)
        z = sill
        while z < 2.4:
            z += .172
            tube([(a, G, z), (b, G, z + R.uniform(-.004, .004))], .0055, L)
    s = glow('sky', col, k)
    o = box((xm, 5, 2), (14, .05, 9), s, 0)
    o.visible_diffuse = o.visible_glossy = o.visible_shadow = False
    if tree:
        B = mat('bark', '#050505', 1, spec=0)
        for pts, r, tp in (([(xm - .7, 2, -1), (xm - .4, 2, .9), (xm - .2, 2, 1.5), (xm - .24, 2, 2.6)], .045, [1, .8, .55, .2]), ([(xm - .34, 2, 1.05), (xm, 2, 1.3), (xm + .6, 2, 1.7)], .02, [1, .7, .2]), ([(xm - .2, 2, 1.5), (xm + .2, 2, 2.3)], .014, [1, .2])):
            tube(pts, r, B, tp)
    return xm


# ---------- things ----------
def cloth_plane(x0, x1, y0, y1, nx, ny, f, m, thick=.012):
    vs, uv = [], []
    for j in range(ny + 1):
        for i in range(nx + 1):
            u, v = i / nx, j / ny
            vs.append(f(u, v, P(x0 + (x1 - x0) * u, y0 + (y1 - y0) * v)))
            uv.append((u, 1 - v))
    o = obj('cloth', vs, [q[::-1] for q in grid_faces(nx, ny)], m, True, uv)
    if thick:
        o.modifiers.new('s', 'SOLIDIFY').thickness = thick
    return o


def rug(x0, x1, y0, y1, name, tint='#ffffff', rot=.6, fringe=True):
    """a woven carpet: never quite flat, never quite square to the room"""
    c, T = P((x0 + x1) / 2, (y0 + y1) / 2), Matrix.Rotation(math.radians(rot), 3, 'Z')
    s = R.uniform(0, 9)

    def f(u, v, p):
        z = .014 + .005 * (math.sin(u * 9 + s) * math.sin(v * 6.3 + s * 2) + .5 * math.sin(u * 23 + v * 17 + s))
        z += .022 * math.exp(-((u - .63 - .2 * (v - .5)) / .016) ** 2) * max(0, 1 - v * 1.7)
        return T @ (p + Vector((0, 0, z)) - c) + c
    cloth_plane(x0, x1, y0, y1, 160, 100, f, pic(name, tint, .97, .25))
    if fringe:
        F = mat('fringe', '#6f6044', .95, var=.3, scale=30, spec=.03)
        for side in (0, 1):
            for i in range(int((y1 - y0) * .62)):
                if R.random() < .13:
                    continue
                y, x, s_ = y0 + (y1 - y0) * (i + .5) / int((y1 - y0) * .62), x1 if side else x0, 1 if side else -1
                a, b = P(x, y, .012), P(x + s_ * R.uniform(3.2, 5.4), y + R.uniform(-1.2, 1.2), .006)
                tube([T @ (a - c) + c, T @ (b - c) + c], .0042, F, res=2)


def papers(*at, m='paper'):
    for x, y, a in at:
        w, h, s = .2, .28, R.uniform(0, 9)
        c, T = P(x, y), Matrix.Rotation(a, 3, 'Z')
        n = 8
        vs = [T @ Vector((w * (i / n - .5), h * (j / n - .5), .006 + .022 * max(0, math.sin(i * .5 + j * .37 + s)) ** 3 + .03 * ((i / n) ** 6))) + c for j in range(n + 1) for i in range(n + 1)]
        obj('paper', vs, grid_faces(n, n), M[m], True).modifiers.new('s', 'SOLIDIFY').thickness = .002
        for k in range(5):
            q = [T @ Vector((-.07 + t * (.14 if k < 4 else .08), .09 - k * .035, .0)) + c for t in (0, 1)]
            o = tube([v + Vector((0, 0, .03)) for v in q], .0022, M['ink'], res=1)
            o.location.z = -.018


def book(x, y, z, a, col, w=.15, h=.21, t=.035, open_=False):
    """lying book. x, y in world metres"""
    m = mat('bk', col, .6, var=.2, scale=9, spec=.3, dirt='#080504')
    g = []
    if open_:
        for s in (-1, 1):
            n = 8
            vs = [(s * w * i / n, j * h - h / 2, .012 + .022 * math.sin(math.pi * min(1, i / n * 1.15)) ** .7) for j in (0, 1) for i in range(n + 1)]
            o = obj('leafs', vs, grid_faces(n, 1) if s > 0 else [f[::-1] for f in grid_faces(n, 1)], M['paper'], True)
            o.modifiers.new('s', 'SOLIDIFY').thickness = .01
            g.append(o)
            g.append(box((s * w / 2, 0, .004), (w + .012, h + .014, .008), m, .002))
            for k in range(7):
                g.append(tube([(s * (.022), h * .36 - k * .022, .037), (s * (w - .03 - R.random() * .02), h * .36 - k * .022, .034)], .0014, M['ink'], res=1))
    else:
        g += [box((0, 0, t / 2), (w, h, t * .8), M['paper'], .002), box((-.004, 0, t), (w + .012, h + .012, .006), m, .002), box((-.004, 0, .003), (w + .012, h + .012, .006), m, .002), box((-w / 2 - .004, 0, t / 2), (.008, h + .012, t), m, .003)]
    piv = bpy.data.objects.new('pb', None)
    bpy.context.scene.collection.objects.link(piv)
    for o in g:
        o.parent = piv
    piv.location, piv.rotation_euler = (x, y, z), (0, 0, a)
    return piv


SPINES = ['#2b1a14', '#3a2219', '#1f241f', '#231d2b', '#4a3322', '#3b1c1b', '#2a2a24', '#51412c', '#1c2226', '#402c1c']


def shelf_of_books(x0, x1, y, z, d=.17, h=.26, gap=.1, lean=True):
    """books upright on a shelf; x in world metres, y = the wall side of the shelf"""
    ms = M.setdefault('spines', [mat('sp%d' % i, c, .55, var=.25, scale=12, spec=.3, dirt='#060403') for i, c in enumerate(SPINES)])
    x = x0
    while x < x1 - .02:
        if R.random() < gap:
            x += R.uniform(.03, .12)
            continue
        t, hh, dd = R.uniform(.018, .05), h * R.uniform(.68, 1), d * R.uniform(.75, 1)
        if x + t > x1:
            break
        a = R.uniform(.12, .26) if lean and R.random() < .06 else R.uniform(-.015, .015)
        m = R.choice(ms)
        o = box((x + t / 2 + math.sin(a) * hh / 2, y - d + dd / 2 + R.uniform(0, .02), z + hh / 2), (t * .94, dd, hh), m, .004, (0, a, 0))
        if R.random() < .4:
            for q in (.2, .78):
                box((x + t / 2 + math.sin(a) * hh * q, y - d + .002 + R.uniform(0, .002), z + hh * q), (t * .96, dd * .1, .008), M['dull'], 0, (0, a, 0))
        x += t + (abs(math.sin(a)) * hh if abs(a) > .05 else 0)


def legs4(x0, x1, y0, y1, h, m, r=.028, t=False):
    for x in (x0, x1):
        for y in (y0, y1):
            if t:
                turned((x, y, 0), (x, y, h), [(0, .6 * r), (.04, r), (.1, .7 * r), (.5, r * 1.15), (.78, .8 * r), (.82, 1.5 * r), (1, 1.5 * r)], m)
            else:
                box((x, y, h / 2), (r * 2, r * 2, h), m, .004)


def fit(x, y, w, h, H):
    """world box of furniture whose picture fills the game's w x h object when it is H metres tall"""
    a, b = P(x, y + h), P(x + w, y + H * PX * K)
    return a.x, b.x, a.y, max(b.y, a.y + .34)


def desk(x, y, w, h, wd='walnut', top='leather', H=.76, drawers=2):
    x0, x1, y0, y1 = fit(x, y, w, h, H)
    V, HH, cx, cy = M[wd], M[wd + 'h'], (x0 + x1) / 2, (y0 + y1) / 2
    box((cx, cy, H - .02), (x1 - x0, y1 - y0, .04), HH, .01)
    if top:
        box((cx, cy, H + .001), ((x1 - x0) * .8, (y1 - y0) * .72, .004), M[top], .001)
    pw = (x1 - x0) * .29
    for s in (-1, 1):
        X = cx + s * ((x1 - x0) / 2 - .04 - pw / 2)
        box((X, cy, (H - .04) / 2 + .03), (pw, y1 - y0 - .08, H - .1), V, .006)
        box((X, cy, .04), (pw + .03, y1 - y0 - .05, .08), HH, .01)
        n = drawers + 1
        for i in range(n):
            z = .1 + (H - .18) * (i + .5) / n
            box((X, y0 + .036, z), (pw - .06, .02, (H - .2) / n - .02), HH, .008)
            for q in (-.07, .07):
                lathe((X + q, y0 + .024, z), [(.007, 0), (.013, .012), (0, .02)], M['brass'], 10, (math.radians(90), 0, 0))
    box((cx, y0 + .06, H - .1), (x1 - x0 - pw * 2 - .1, .02, .1), HH, .006)
    box((cx, y1 - .05, H / 2), (x1 - x0 - .2, .02, H - .1), V, .004)
    return cx, cy, H


def candle(x, y, z, h=.12, lit=True, m='wax', holder='dull', r=.0155):
    """x, y world. returns where the flame is"""
    if holder:
        lathe((x, y, z), [(0, 0), (.055, 0), (.06, .01), (.05, .014), (.018, .016), (.018, .05), (.024, .054), (0, .054)], M[holder], 20)
        z += .05
    lathe((x, y, z), [(r, 0), (r, h * .85), (r * .92, h), (r * .5, h - .006), (0, h - .008)], M[m], 14)
    for a in (.4, 2.6, 4.2):
        tube([(x + r * .95 * math.cos(a), y + r * .95 * math.sin(a), z + h * .95), (x + r * 1.15 * math.cos(a), y + r * 1.15 * math.sin(a), z + h * R.uniform(.2, .6))], .004, M[m], res=2)
    top = (x, y, z + h + .03)
    if lit:
        flame(*top)
    else:
        tube([(x, y, z + h - .01), (x + .003, y, z + h + .012)], .002, M['soot'], res=1)
    return top


def flame(x, y, z, s=1):
    FLAMES.append([round(320 + x * PX, 1), round(64 - (y + z) * PX * K, 1)])
    F = M.setdefault('flame', glow('flame', '#ffc27a', 30))
    o = lathe((x, y, z - .02 * s), [(0, -.012 * s), (.0075 * s, 0), (.009 * s, .012 * s), (.005 * s, .032 * s), (0, .05 * s)], F, 10)
    o.visible_shadow = o.visible_diffuse = False
    return o


def light(fn):
    """a light of the night painting: light(lambda: point(...))"""
    NIGHT.append(fn)


def sprite(name, fn, at=None):
    """a piece the game places itself: painted here, cut out along its own outline"""
    n = len(FLAMES)
    g = group(fn)
    del FLAMES[n:]
    for o in g:
        o.hide_render = True
    SPRITE.append((name, g))
    return g


def variant(name, *fns):
    """the same room under other lights, used in place of the night painting"""
    VARIANT.append((name, fns))


def night(col='#3c4248', k=3):
    NIGHT.insert(0, lambda: world(col, k))


# ---------- output ----------
def bounds(objs, pad=3):
    """the rectangle of the picture these objects cover, in game units"""
    dg = bpy.context.evaluated_depsgraph_get()
    xs, ys = [], []
    for o in objs:
        if o.type not in ('MESH', 'CURVE'):
            continue
        e = o.evaluated_get(dg)
        for c in e.bound_box:
            w = e.matrix_world @ Vector(c)
            xs.append(320 + w.x * PX)
            ys.append(64 - (w.y + w.z) * PX * K)
    x0, y0 = max(0, math.floor((min(xs) - pad) / 2) * 2), max(0, math.floor((min(ys) - pad) / 2) * 2)
    x1, y1 = min(640, math.ceil((max(xs) + pad) / 2) * 2), min(384, math.ceil((max(ys) + pad) / 2) * 2)
    return x0, y0, x1 - x0, y1 - y0


def crop(q):
    r = bpy.context.scene.render
    r.use_border = r.use_crop_to_border = q is not None
    if q:
        x, y, w, h = q
        r.border_min_x, r.border_max_x = x / 640, (x + w) / 640
        r.border_min_y, r.border_max_y = 1 - (y + h) / 384, 1 - y / 384


def lantern():
    world('#e8c9a0', .42)
    area(P(320, 300, 7), 5.5, '#ffd9ab', 1080, P(320, 190))


def lights(tag):
    for o in [o for o in bpy.data.objects if o.type == 'LIGHT']:
        bpy.data.objects.remove(o)
    if tag == 'lit':
        lantern()
    else:
        for f in dict(VARIANT).get(tag, NIGHT):
            f()


def output(rid, mode):
    sc = bpy.context.scene
    spp = sc.cycles.samples
    if mode == 'look':  # every state shown at once
        for n, g in SPRITE:
            for o in g:
                o.hide_render = False
        for n, g, hide, *_ in STATE:
            if os.environ.get('HM_STATES'):
                for o in g:
                    o.hide_render = False
                for o in hide:
                    o.hide_render = True
        for tag in ['night', 'lit'] + [v[0] for v in VARIANT]:
            lights(tag)
            render('look_%s_%s' % (rid, tag))
        return
    meta = dict(s=[], m=[], l=FLAMES, v=[v[0] for v in VARIANT])
    rects = [tuple(r) if r else bounds(g + h, p) for n, g, h, p, r, l in STATE]
    for tag in ('night', 'lit'):
        lights(tag)
        crop(None)
        render('r_%s_%s' % (rid, tag))
        for (n, g, hide, p, r_, lt), q in zip(STATE, rects):
            for o in g:
                o.hide_render = False
            for o in hide:
                o.hide_render = True
            extra = group(lt) if lt and tag == 'night' else []
            crop(q)
            render('r_%s_s_%s_%s' % (rid, n, tag))
            for o in extra:
                bpy.data.objects.remove(o)
            for o in g:
                o.hide_render = True
            for o in hide:
                o.hide_render = False
    bits = [(n, g, bounds(g, 2)) for n, g in SPRITE]
    for tag in ('night', 'lit'):
        lights(tag)
        for n, g, q in bits:
            for o in g:
                o.hide_render = False
            crop(q)
            render('r_%s_s_%s_%s' % (rid, n, tag))
            for o in g:
                o.hide_render = True
    for v, _ in VARIANT:
        lights(v)
        crop(None)
        render('r_%s_%s' % (rid, v))
    lights('night')
    meta['s'] = [[s[0], *q, 1 if s[5] else 0] for s, q in zip(STATE, rects)] + [[n, *q, 2] for n, g, q in bits]
    # depth masks: the outline of each piece she can stand behind
    sc.render.film_transparent = True
    sc.cycles.samples, sc.cycles.use_denoising = 24, False
    every = [o for o in bpy.data.objects if o.type in ('MESH', 'CURVE')]
    for i, (y, g, st) in enumerate(SOLID + [(0, g, n) for n, g in SPRITE]):
        keep = set(g)
        for o in every:
            o.visible_camera = o in keep
        if st:
            for o in g:
                o.hide_render = False
        cut = i >= len(SOLID)
        q = bounds(g, 2 if cut else 1)
        crop(q)
        render('r_%s_a_%s' % (rid, st) if cut else 'r_%s_m%d' % (rid, i))
        if st:
            for o in g:
                o.hide_render = True
        if not cut:
            meta['m'].append([y, *q] + ([st] if st else []))
    sc.render.film_transparent = False
    sc.cycles.samples, sc.cycles.use_denoising = spp, True
    json.dump(meta, open(os.path.join(OUT, 'r_%s.json' % rid), 'w'))


def start():
    sc = reset()
    camera()
    materials()
    sc.cycles.max_bounces = 6
    return sc
