"""The maze under the house: ten rooms, ten parts, the stair down, and the machine at the bottom."""
import random
import kit
from rooms_6 import *


def maze(top=False, left=False, right=False, front=False, skirt='stone', jamb='pine'):
    if top:
        door_back(320, 72, 1.93, 'plank')
    cutaway(left=left, right=right, front=320 if front else None, skirt=skirt, jamb=jamb)


def wall_sheet(x0, x1, y0, y1, m='paper', off=.1):
    """paper pinned to the back wall; the game writes on it. screen units"""
    a, b, z1, z0 = P(x0, 64).x, P(x1, 64).x, wallz(y0), wallz(y1)
    n, vs = 10, []
    for j in range(n + 1):
        for i in range(n + 1):
            u, v = i / n, j / n
            vs.append((a + (b - a) * u, -off - .02 * (abs(u * 2 - 1) ** 5) * (1 - v) - .006 * math.sin(v * 7 + u * 3), z0 + (z1 - z0) * v))
    obj('sheet', vs, grid_faces(n, n), M[m], True)
    for x in (a + .05, b - .05):
        lathe((x, -off - .015, z1 - .05), [(0, 0), (.02, 0), (.016, .012), (0, .018)], M['iron'], 10, UP)


def soft(col, rough=1, spec=.05):
    """a stain with no edge: thick in the middle, gone at the rim, broken up by noise"""
    key = 'soft' + col
    if key in M:
        return M[key]
    m = mat(key, col, rough, var=.3, scale=9, spec=spec)
    n, l = m.node_tree.nodes, m.node_tree.links
    at, no, g, mr, tr, mx = [n.new(t) for t in ('ShaderNodeAttribute', 'ShaderNodeTexNoise', 'ShaderNodeNewGeometry', 'ShaderNodeMapRange', 'ShaderNodeBsdfTransparent', 'ShaderNodeMixShader')]
    at.attribute_name = 'v'
    no.inputs['Scale'].default_value, no.inputs['Detail'].default_value = 3.5, 8
    l.new(g.outputs['Position'], no.inputs['Vector'])
    ma = n.new('ShaderNodeMath')
    ma.operation = 'MULTIPLY'
    l.new(at.outputs['Fac'], ma.inputs[0])
    l.new(no.outputs['Fac'], ma.inputs[1])
    mr.inputs[1].default_value, mr.inputs[2].default_value, mr.inputs[4].default_value = .1, .5, .85
    l.new(ma.outputs[0], mr.inputs[0])
    out = [q for q in n if q.type == 'OUTPUT_MATERIAL'][0]
    l.new(mr.outputs[0], mx.inputs[0])
    l.new(tr.outputs[0], mx.inputs[1])
    l.new(n['Principled BSDF'].outputs[0], mx.inputs[2])
    l.new(mx.outputs[0], out.inputs['Surface'])
    M[key] = m
    return m


def stain_(p, a, b, m):
    n, k, vs, cs = 28, 6, [(p.x, p.y, p.z)], [1]
    for j in range(1, k + 1):
        for i in range(n):
            t = i * math.tau / n
            vs.append((p.x + a * j / k * math.cos(t), p.y + b * j / k * math.sin(t), p.z))
            cs.append(1 - j / k)
    fs = [(0, 1 + i, 1 + (i + 1) % n) for i in range(n)]
    fs += [(1 + (j - 1) * n + i, 1 + j * n + i, 1 + j * n + (i + 1) % n, 1 + (j - 1) * n + (i + 1) % n) for j in range(1, k) for i in range(n)]
    o = obj('stain', vs, fs, m)
    at = o.data.color_attributes.new('v', 'FLOAT_COLOR', 'POINT')
    for i, c in enumerate(cs):
        at.data[i].color = (c, c, c, 1)
    o.visible_shadow = False


def mould(n, box_=(40, 600, 70, 346), col='#1c2415', s=(.1, .5), **k):
    """damp that has got into the floor"""
    for i in range(n):
        p = P(R.uniform(*box_[:2]), R.uniform(*box_[2:]), .003 + i * .00005)
        stain_(p, R.uniform(*s) * 1.7, R.uniform(*s) * 1.5, soft(col, **k))


def grate(x0, x1, y0, y1, m='iron'):
    """iron grating let into the floor"""
    a, b = P(x0, y1), P(x1, y0)
    W, D_, cx, cy = b.x - a.x, b.y - a.y, (a.x + b.x) / 2, (a.y + b.y) / 2
    box((cx, cy, .006), (W, D_, .014), M['dark'], 0)
    for s in (-1, 1):
        box((cx + s * W / 2, cy, .018), (.06, D_, .03), M[m], .006)
        box((cx, cy + s * D_ / 2, .018), (W, .06, .03), M[m], .006)
    if W < D_:
        for i in range(int(D_ / .13)):
            box((cx, a.y + .065 + i * .13, .02), (W, .035, .022), M[m], .003)
        for q in (-.2, .2):
            box((cx + q * W, cy, .025), (.03, D_, .016), M[m], .003)
    else:
        for i in range(int(W / .13)):
            box((a.x + .065 + i * .13, cy, .02), (.035, D_, .022), M[m], .003)
        for q in (-.2, .2):
            box((cx, cy + q * D_, .025), (W, .03, .016), M[m], .003)


def m0():
    floor('flags', '#4a4946')
    wall('stone', '#4a4843')
    maze(True, True, True, True)
    a, b, z0, z1 = P(296, 64).x, P(344, 64).x, wallz(47), wallz(17)  # the notice is nailed to the door itself
    box(((a + b) / 2, -.07, (z0 + z1) / 2), (b - a, .008, z1 - z0), M['paper'], .002, (0, .02, 0))
    for x in (a + .06, b - .06):
        lathe((x, -.08, z1 - .06), [(0, 0), (.02, 0), (.014, .014), (0, .02)], M['iron'], 8, UP)
    c = P(320, 214)
    D = mat('groove', '#12100e', 1, spec=.02)
    for i in range(1, 8):  # a labyrinth cut in the stones, worn by people walking it
        r, g = i * .425, i * 1.3
        n = 60
        pts = [(c.x + r * math.cos(g + 5.6 * k / n), c.y + r * .93 * math.sin(g + 5.6 * k / n)) for k in range(n + 1)]
        vs = []
        for k, (x, y) in enumerate(pts):
            t = g + 5.6 * k / n
            w = .028 * R.uniform(.7, 1.2)
            vs += [(x - w * math.cos(t), y - w * math.sin(t), .004), (x + w * math.cos(t), y + w * math.sin(t), .004)]
        obj('groove', vs, [(2 * k, 2 * k + 1, 2 * k + 3, 2 * k + 2) for k in range(n)], D)
    for x in (110, 530):  # two lamps that have been out a long while
        X = P(x, 64).x
        tube([(X, -.02, 1.5), (X, -.16, 1.42), (X, -.2, 1.5)], .018, M['iron'])
        candle(X, -.2, 1.5, .05, False, holder='iron')
    papers((470, 300, .4), (482, 312, 1.5), (120, 250, .2))
    night('#42433f', 1.8)
    light(lambda: area(P(320, 200, 2.9), 1.4, '#a3a596', 58, P(320, 214)))


def m1():
    floor('tiles', '#3f4445', col2='#2b2f31', s=.6)
    wall('steel', '#3d4343')
    maze(False, False, True, True, 'steel', 'steel')
    for x0 in (44, 140, 388, 486):  # exchange boards: row on row of sockets, and a few cords still in them
        a, b = P(x0, 64).x, P(x0 + 84, 64).x
        c = (a + b) / 2
        box((c, -.1, 1.12), (b - a, .2, 1.9), M['walnut'], .014)
        box((c, -.21, 1.3), (b - a - .12, .02, 1.3), M['dark'], .006)
        for j in range(8):
            for i in range(15):
                if R.random() < .95:
                    lathe((a + .14 + i * (b - a - .28) / 14, -.222, .78 + j * .15), [(.022, 0), (.02, .01), (.01, .01), (.01, 0)], M['brass'], 10, UP)
        box((c, -.28, .52), (b - a, .34, .06), M['walnuth'], .01)
        for i in range(5):
            x, z, t = a + .2 + R.random() * (b - a - .4), .78 + R.randrange(8) * .15, R.uniform(-.5, .5)
            tube([(x, -.23, z), (x + t * .2, -.36, z - .12), (x + t * .6, -.34, .62), (x + t, -.3, .56)], .012, M[('red', 'rubber', 'cloth')[i % 3]])
    X = P(320, 64).x  # the dead panel
    z = wallz(33)
    box((X, -.09, z), (2.5, .18, 1.62), M['steel'], .02)
    box((X, -.19, z), (2.2, .02, 1.36), M['iron'], .01)
    for i, q in enumerate(('#7d2a22', '#2c4a7c', '#2c5a3a', '#8f7a2c')):
        x = X + (i - 1.5) * .55
        box((x, -.215, z - .05), (.36, .04, .62), M['dark'], .012)
        lathe((x, -.235, z - .1), [(.11, 0), (.1, .03), (.05, .03), (.045, 0)], M['brass'], 24, UP)
        lathe((x, -.215, z + .42), [(0, 0), (.06, 0), (.05, .05), (0, .065)], mat('bul%d' % i, q, .15, var=.05, spec=.8), 16, UP)
        state('lit%d' % i, lambda: lathe((x, -.222, z + .42), [(0, 0), (.062, 0), (.052, .05), (0, .067)], glow('bulon%d' % i, ('#ff6a50', '#7aa6ff', '#7fe0a0', '#ffd870')[i], 4), 16, UP), pad=4)
    box((X, -.205, z - .58), (.7, .01, .1), M['brass'], .003)
    for y in (128, 228):  # the live rails
        slab(34, 606, y, y + 30, -.02, .004, M['dark'], 0)
        for yy in (y + 8, y + 22):
            slab(42, 598, yy - 1.4, yy + 1.4, 0, .05, M['brass'], .006)
        for yy in (y - 1.5, y + 30):
            for i in range(24):
                slab(34 + i * 24, 34 + i * 24 + 13, yy, yy + 2, 0, .005, M.setdefault('hazard', mat('hazard', '#7a6426', .85, var=.4, scale=14)), 0)
        for i in range(9):
            for yy in (y + 8, y + 22):
                p = P(60 + i * 65, yy)
                lathe(p, [(.06, 0), (.07, .02), (.05, .035), (.06, .05), (0, .05)], M['ceramic'], 16)
        for x in (40, 600):
            p = P(x, y + 26)
            box((p.x, p.y + .4, .22), (.3, .8, .44), M['teal'], .012)
            for j in range(3):
                lathe((p.x, p.y - .012, .12 + j * .1), [(0, 0), (.03, 0), (.02, .02), (0, .026)], M['brass'], 10, UP)
    # small live plates let into the floor: an iron frame, a black pit, two copper strips on porcelain
    for x, y in ((176, 84), (436, 92), (106, 184), (296, 180), (496, 190), (206, 290), (426, 300)):
        slab(x, x + 40, y, y + 32, -.02, .004, M['dark'], 0)
        for a, b, c, d in ((x, x + 40, y - 1.5, y + 1), (x, x + 40, y + 31, y + 33.5), (x - 1.5, x + 1, y, y + 32), (x + 39, x + 41.5, y, y + 32)):
            slab(a, b, c, d, 0, .03, M['iron'], .004)
        for yy in (y + 10, y + 22):
            slab(x + 5, x + 35, yy - 1.2, yy + 1.2, .0, .035, M['brass'], .004)
            for xx in (x + 8, x + 32):
                lathe(P(xx, yy), [(.035, 0), (.04, .012), (.03, .022), (.035, .03), (0, .03)], M['ceramic'], 12)

    def compartment(open_, full):  # a steel locker let into the wall under the master panel
        box((X, -.13, .3), (.66, .26, .54), M['steel'], .015)
        box((X, -.2, .3), (.54, .14, .42), M['dark'], .006)
        if not open_:
            box((X, -.265, .3), (.58, .03, .46), M['steel'], .01)
            for sx in (-1, 1):
                box((X + sx * .2, -.285, .3), (.05, .012, .12), M['brass'], .004)
            lathe((X, -.28, .3), [(0, 0), (.04, 0), (.035, .02), (0, .024)], M['iron'], 12, (0, -1, 0))
            return
        box((X + .58, -.42, .3), (.03, .3, .46), M['steel'], .01)  # the door swung wide
        if full:
            turned((X - .18, -.2, .2), (X + .18, -.2, .2), [(0, .05), (.08, .07), (.15, .06), (.85, .06), (.92, .07), (1, .05)], M['brass'], 24)
    shut = group(lambda: compartment(False, False))
    state('mopen', lambda: compartment(True, True), hide=shut)
    state('mempty', lambda: compartment(True, False), hide=shut)
    night('#384246', 1.7)
    light(lambda: area(P(320, 318, 2.9), 1.6, '#8fa9ac', 46, P(320, 160)))


def lump(c, s, m):
    n = 7
    vs = [(0, 0, s * R.uniform(.6, .9))] + [(s * R.uniform(.7, 1.1) * math.cos(a), s * R.uniform(.7, 1.1) * math.sin(a), s * R.uniform(-.2, .3)) for a in [i * math.tau / n for i in range(n)]] + [(0, 0, -s * .6)]
    o = obj('lump', vs, [(0, 1 + i, 1 + (i + 1) % n) for i in range(n)] + [(n + 1, 1 + (i + 1) % n, 1 + i) for i in range(n)], m)
    o.location, o.rotation_euler = c, (R.uniform(-.6, .6), R.uniform(-.6, .6), R.uniform(0, 6))


def m2():
    floor('flags', '#443a33')
    wall('brick', '#43291f')
    maze(False, True, True, True, 'iron', 'iron')
    I = M['iron']
    for x, z in ((330, 2.3), (330, 2.08)):
        wall_pipe(-10, 660, z, .06, 'rust')
    for x in (60, 110, 160, 480, 540, 596):
        X = P(x, 64).x
        pipe([(X, -.14, 0), (X, -.14, 2.3)], .055, 'rust')
        lathe((X, -.2, 1.3), [(0, 0), (.13, 0), (.14, .02), (.13, .05), (0, .04)], M['brass'], 24, UP)
        lathe((X, -.246, 1.3), [(0, 0), (.11, 0), (0, .004)], M['enamel'], 24, UP)
        tube([(X, -.256, 1.3), (X + .07, -.256, 1.36)], .006, M['red'], res=1)
    X, r, n = P(320, 64).x, 1.22, 30  # the furnace mouth
    turned((X, .2, 1.15), (X, -.28, 1.15), [(0, r), (.9, r), (.92, r - .05), (1, r - .05)], I, 48)
    box((X, -.04, .5), (r * 2, .46, 1.0), I, .02)
    for i in range(14):
        a = math.pi * i / 13
        lathe((X + (r - .1) * math.cos(a), -.29, 1.15 + (r - .1) * math.sin(a)), [(.04, 0), (.03, .03), (0, .04)], M['dull'], 10, UP)
    arc = [(.68 * math.cos(math.pi * i / n), .95 + .68 * math.sin(math.pi * i / n)) for i in range(n + 1)]
    pts = [(.68, .22)] + arc + [(-.68, .22)]
    obj('mouth', [(X + a, -.286, b) for a, b in pts], [tuple(range(len(pts)))], M['dark'])
    tube([(X + a, -.3, b) for a, b in pts], .06, M['steel'], res=4, cyclic=True)
    E = mat('ember0', '#200a05', .9, var=.5, scale=16)
    for i in range(40):
        a = R.uniform(-.56, .56)
        lump((X + a, -.31 - R.uniform(0, .04), .3 + R.uniform(0, .22) * (1 - abs(a))), R.uniform(.05, .09), E)
    for i in range(6):
        turned((X - .5 + i * .2, -.36, .2), (X - .5 + i * .2, -.36, 1.5 - abs(i - 2.5) * .06), [(0, .022), (1, .022)], I, 8)
    for k in range(4):
        def fire():
            h = (.12, .34, .62, .95)[k]
            G = [glow('fl%d%d' % (k, q), c, s) for q, (c, s) in enumerate((('#ff5a1c', 2.2), ('#ff8a30', 3.2), ('#ffc46a', 4.5)))]
            for q in range(3):
                for i in range(7):
                    x = -.5 + i / 6 + R.uniform(-.05, .05)
                    H = h * (1 - .7 * abs(x) ** 1.5) * R.uniform(.7, 1.15) * (1 - q * .3)
                    w = .12 * (1 - q * .28)
                    s = R.uniform(-.05, .05)
                    obj('flame', [(X + x * .98 + a, -.318 - q * .004, .3 + b * H) for a, b in ((-w, 0), (-w * .9, .3), (-w * .4 + s, .65), (s * 2, 1), (w * .5 + s, .6), (w, .28), (w, 0))], [tuple(range(7))], G[q])
        state('fire%d' % k, fire, rect=(230, 6, 180, 150), light=lambda: area((X, -.5, .8), .9, '#ff8236', 14 + k * 34, P(320, 150)))
    for x in (176, 298, 420):
        grate(x, x + 44, 68, 350)

    def coal():
        p = P(95, 306)
        C = [mat('coalx%d' % i, c, .35, var=.3, scale=12, spec=.6) for i, c in enumerate(('#0b0b0d', '#141417', '#08080a'))]
        for i in range(330):
            a, d = R.uniform(0, math.tau), math.sqrt(R.random())
            lump((p.x + .86 * d * math.cos(a), p.y + .46 * d * math.sin(a), max(.03, .95 * (1 - d) ** .85 + R.uniform(-.03, .03))), R.uniform(.05, .11), C[i % 3])
        tube([(p.x + .5, p.y - .1, .3), (p.x + .95, p.y + .1, 1.2)], .022, M['pine'])
        tube([(p.x + .87, p.y + .06, 1.2), (p.x + 1.03, p.y + .14, 1.2)], .02, M['iron'])
        box((p.x + .42, p.y - .16, .18), (.3, .05, .36), M['steel'], .01, (-.3, .42, 0))
    solid(320, coal)
    mould(26, (40, 200, 262, 345), '#0b0a0a', (.04, .22))
    night('#43382f', 1.6)
    light(lambda: area(P(320, 200, 2.9), 1.6, '#b08f74', 40, P(320, 210)))


def m3():
    floor('concrete', '#454a4c')
    wall('stone', '#474b4c')
    maze(False, True, False, True, 'stone', 'steel')
    wall_pipe(-10, 660, 2.36, .05, 'iron', .2)  # the rail the lamps run along
    for i, x in enumerate((70, 170, 270, 370, 470, 570)):  # high barred windows, nothing behind them
        X = P(x, 64).x
        box((X, -.02, 1.45), (.8, .04, .62), M['stone'], .02)
        box((X, -.045, 1.45), (.64, .01, .48), M['dark'], 0)
        for q in range(5):
            turned((X - .26 + q * .13, -.06, 1.2), (X - .26 + q * .13, -.06, 1.7), [(0, .014), (1, .014)], M['iron'], 8)

    def lamp_():
        X = P(320, 64).x
        box((X, -.22, 2.36), (.2, .2, .16), M['iron'], .01)
        turned((X, -.22, 2.2), (X, -.42, 1.98), [(0, .09), (.2, .16), (.9, .24), (1, .24)], M['teal'], 26)
        turned((X, -.42, 1.98), (X, -.425, 1.975), [(0, .21), (1, .21)], glow('spot', '#f4f2dc', 9), 26)
    sprite('lamp', lamp_)
    locker(548, 110)
    L = mat('worn', '#807c68', .9, var=.45, scale=14)
    for i in range(16):
        if i != 6:
            slab(44 + i * 36, 44 + i * 36 + 22, 208, 211.5, 0, .004, L, 0)
    p = P(430, 290, .003)
    st = mat('old', '#1c0d0a', .6, var=.5, scale=5)
    obj('stain', [p + Vector((.5 * math.cos(a) * (1 + .25 * math.sin(a * 4)), .26 * math.sin(a) * (1 + .25 * math.cos(a * 3)), 0)) for a in [i * math.tau / 40 for i in range(40)]], [tuple(range(40))], st)
    lathe(P(250, 300), [(0, 0), (.1, 0), (.1, .03), (.085, .03), (.085, .01), (0, .01)], M['steel'], 20)
    night('#3a4246', 1.5)
    light(lambda: area(P(320, 200, 2.9), 1.5, '#93a3a8', 40, P(320, 210)))


def weight(x, y, z, k):
    h, r = .2 + k * .06, .13 + k * .025
    lathe((x, y, z), [(0, 0), (r * 1.15, 0), (r * 1.2, .03), (r * .85, h * .8), (r * .6, h), (0, h)], M['stone'], 26)
    tube([(x + .07 * math.cos(a), y, z + h + .05 + .06 * math.sin(a)) for a in [i * math.tau / 16 for i in range(16)]], .014, M['iron'], cyclic=True, res=3)


def balance(s):
    """the chapel scales, with s on the empty side against six"""
    cx, y0 = P(450, 0).x, P(0, 146).y
    y, B = y0 + .3, M['brass']
    box((cx, y, .08), (1.5, .56, .16), M['stone'], .025)
    box((cx, y, .22), (.8, .4, .14), M['pale'], .02)
    turned((cx, y, .28), (cx, y, 2.06), [(0, .12), (.06, .06), (.12, .09), (.18, .045), (.8, .035), (.86, .07), (.9, .04), (1, .03)], B, 20)
    lathe((cx, y, 2.06), [(0, 0), (.05, .02), (.06, .06), (.03, .1), (0, .16)], B, 16)
    a = max(-1, min(1, (s - 6) * .25)) * .2
    q = [Vector((cx + t * 1.02, y, 1.98 - math.sin(a) * t * 1.02 + .05 * (1 - abs(t)) ** 2)) for t in (-1, -.6, -.2, 0, .2, .6, 1)]
    tube(q, .03, B, [.6, .9, 1.2, 1.4, 1.2, .9, .6])
    for s_, e in ((-1, q[0]), (1, q[-1])):
        for k in range(3):
            t = k * math.tau / 3 + .5
            tube([e, e + Vector((.3 * math.cos(t), .3 * math.sin(t), -.86))], .006, B, res=1)
        c = e + Vector((0, 0, -.9))
        lathe(c, [(0, 0), (.2, .01), (.33, .05), (.34, .06), (.31, .055), (.19, .025), (0, .02)], B, 34)
        if s_ < 0:
            weight(c.x, c.y, c.z + .02, 3)
        else:
            on = [k for k in range(3) if s >> k & 1]
            for i, k in enumerate(on):
                weight(c.x + (i - (len(on) - 1) / 2) * .22, c.y - .02, c.z + .02, k * .8)


def stone4(x, y, z, v, a=0.0):
    """one of the chapel's four weights. 2, 3, 5 and 7: the heavier, the bigger"""
    k = {2: 0, 3: 1, 5: 2, 7: 3}[v]
    w, h = .2 + k * .05, .14 + k * .045
    R2 = random.Random(v)
    o = box((x, y, z + h / 2), (w, w * .8, h), mat('wstone%d' % v, ('#6b6760', '#5e5a55', '#57534f', '#4b4844')[k], .9, var=.3, scale=12, bump=.5, bscale=50, dirt='#1a1814'), .03, rot=(0, 0, a + R2.uniform(-.1, .1)))
    tube([(x + .05 * math.cos(t), y, z + h + .04 + .05 * math.sin(t)) for t in [i * math.tau / 16 for i in range(16)]], .012, M['iron'], cyclic=True, res=3)
    return o


def balance4(tilt=0, hang=None):
    """the four-hook beam: outer hooks twice as far from the knife edge as the inner ones"""
    cx, y0 = P(450, 0).x, P(0, 146).y
    y, B = y0 + .3, M['brass']
    box((cx, y, .08), (1.5, .56, .16), M['stone'], .025)
    box((cx, y, .22), (.8, .4, .14), M['pale'], .02)
    turned((cx, y, .28), (cx, y, 1.98), [(0, .12), (.06, .06), (.12, .09), (.18, .045), (.8, .035), (.86, .07), (.9, .04), (1, .03)], B, 20)
    for s in (-1, 1):  # the knife-edge saddle
        box((cx + s * .05, y, 2.0), (.02, .12, .1), M['iron'], .004)
    a = tilt * .17
    L = 1.02
    q = [Vector((cx + t * L * math.cos(a), y, 2.02 - math.sin(a) * t * L)) for t in (-1, -.5, 0, .5, 1)]
    tube(q, .028, B, [.7, 1, 1.3, 1, .7])
    for t in (-.75, -.25, .25, .75):  # engraved distance marks
        p = Vector((cx + t * L * math.cos(a), y - .03, 2.02 - math.sin(a) * t * L + .03))
        box(p, (.012, .01, .04), M['soot'], 0)
    for i, e in enumerate((q[0], q[1], q[3], q[4])):
        hook = [e, e + Vector((0, 0, -.06)), e + Vector((.03, 0, -.1)), e + Vector((0, 0, -.13))]
        tube(hook, .008, M['iron'], res=2)
        n = .38 if not hang else .3
        tube([e + Vector((0, 0, -.12)), e + Vector((0, 0, -.12 - n))], .005, M['iron'], res=1)
        if hang:
            stone4(e.x, e.y, e.z - .12 - n - .2, hang[i])


def m4():
    floor('tiles', '#5a5654', col2='#35313a', s=.7)
    wall('stone', '#4c4852')
    maze(True, False, True, True, 'stone')
    for x in (60, 140, 220, 420, 500, 580):  # blind arches
        X, n = P(x, 64).x, 22
        arc = [(.62 * math.cos(math.pi * i / n), 1.3 + .72 * math.sin(math.pi * i / n)) for i in range(n + 1)]
        tube([(X + a, -.07, b) for a, b in [(.62, 0)] + arc + [(-.62, 0)]], .07, M['pale'], res=3)
        pts = [(.56, 0)] + [(a * .9, b) for a, b in arc] + [(-.56, 0)]
        obj('arch', [(X + a, -.052, b) for a, b in pts], [tuple(range(len(pts)))], M['soot'])
    for x0, x1 in ((166, 274), (366, 396)):  # candles for somebody
        a, b = P(x0, 64).x, P(x1, 64).x
        box(((a + b) / 2, -.2, .6), (b - a, .24, .03), M['iron'], .004)
        n = int((b - a) / .2)
        for i in range(n):
            lit = (i * 7 + n) % 5 == 0
            f = candle(a + .1 + i * .2, -.2, .615, R.uniform(.06, .2), lit, holder=None)
            if lit:
                light(lambda f=f: point(f, .012, '#ffb26c', 9))
    o = cloth_plane(290, 350, 70, 350, 20, 90, lambda u, v, p: Vector((p.x, p.y, .012 + .005 * math.sin(u * 6 + v * 21) * math.sin(v * 9))), pic('runner', '#a58fa0', .97, .25) if 'runner' not in M else M['runner'])
    for q in o.data.uv_layers.active.data:
        q.uv = (1 - q.uv[1], q.uv[0])

    def altar_():
        x, y, z = plinth(80, 90, 60, 70, .72, 'pale')
        mourner(x, y, z, .9)
        B = M['brass']
        tube([(x - .34, y - .24, z + 1.02), (x, y - .26, z + 1.06), (x + .34, y - .24, z + 1.02)], .014, B)
        for s in (-1, 1):
            for q in (-.07, .07):
                tube([(x + s * .34, y - .24, z + 1.02), (x + s * .34 + q, y - .24, z + .76)], .004, B, res=1)
            lathe((x + s * .34, y - .24, z + .74), [(0, 0), (.1, .02), (.11, .03), (0, .02)], B, 20)
        box((x, P(0, 160).y + .02, .4), (.62, .03, .26), B, .006)
    alt = solid(160, altar_)

    def altar_open(full, x0=80):
        x, y, z = plinth(80, 90, 60, 70, .72, 'pale')
        mourner(x, y, z, .9, pose=1)
        fy = P(0, 160).y
        box((x, fy + .1, .36), (.44, .2, .4), M['soot'], 0)  # the hollow behind the panels
        for s_ in (-1, 1):  # the two front panels, slid apart
            box((x + s_ * .42, fy - .02, .36), (.3, .06, .44), M['pale'], .02)
        if full:  # the spring, coiled tight
            tube([(x + .09 * math.cos(t), fy + .08 + .05 * math.sin(t), .2 + t * .012) for t in [i * .45 for i in range(28)]], .012, M['brass'], res=3)
    state('aH', lambda: mourner(*plinth(80, 90, 60, 70, .72, 'pale'), .9, pose=1), hide=alt, y=160)
    state('a1', lambda: altar_open(True), hide=alt, y=160)
    state('a2', lambda: altar_open(False), hide=alt, y=160)
    rest = solid(146, lambda: balance4(0))
    state('tl', lambda: balance4(1), hide=rest, y=146)
    state('tr', lambda: balance4(-1), hide=rest, y=146)
    state('dA', lambda: balance4(0, (2, 7, 5, 3)), hide=rest, y=146)
    state('dB', lambda: balance4(0, (3, 5, 7, 2)), hide=rest, y=146)
    for k, (x, v) in enumerate(((150, 5), (230, 2), (410, 7), (490, 3))):  # four pedestals, out of order
        def ped(x=x):
            x0, x1, y0, y1 = fit(x, 200, 36, 30, .5)
            cx, cy = (x0 + x1) / 2, y0 + .28
            box((cx, cy, .05), (x1 - x0, .56, .1), M['stone'], .02)
            box((cx, cy, .24), (x1 - x0 - .16, .42, .34), M['pale'], .02)
            box((cx, cy, .45), (x1 - x0 - .02, .54, .09), M['pale'], .02)
            box((cx, y0 - .005, .27), (.36, .01, .12), M['brass'], .004)  # the numeral plate
            return cx, cy
        c = []
        solid(230, lambda: c.append(ped()))
        state('w%d' % k, lambda c=c, v=v: stone4(*c[0], .496, v), y=230)
    # a slate tablet in the arch beside the scales: the teaching drawing
    X, z = P(500, 64).x, wallz(34)
    box((X, -.04, z), (.9, .05, .8), mat('slate', '#2a2b2e', .7, var=.2, scale=8, dirt='#0c0c0d'), .02)
    box((X, -.02, z), (.98, .03, .88), M['pale'], .02)
    night('#403c48', 1.8)
    light(lambda: area(P(320, 318, 2.9), 1.5, '#9a94ac', 50, P(320, 170)))


def m5():
    floor('tiles', '#4a3836', col2='#2c201f', s=.5)
    wall('tile', '#6b5049', plaster='#3d2723')
    maze(True, True, False, True, 'painted', 'steel')
    wall_sheet(200, 280, 8, 58)
    X, z = P(460, 64).x, wallz(33)
    lathe((X, -.02, z), [(0, 0), (.84, 0), (.88, .03), (.86, .08), (.8, .1), (.78, .06), (0, .06)], M['black'], 56, UP)
    lathe((X, -.085, z), [(0, 0), (.77, 0), (.77, .004), (0, .004)], M['enamel'], 56, UP)
    for i in range(60):
        a = i * math.tau / 60
        box((X + .69 * math.sin(a), -.092, z + .69 * math.cos(a)), (.03 if i % 5 == 0 else .012, .004, .12 if i % 5 == 0 else .06), M['ink'], 0, (0, a, 0))
    for a0, b0, z0 in ((44, 190, 1.86), (376, 420, 1.86), (502, 600, 1.86)):  # prints hung up to dry: every one is the same face
        a, b = P(a0, 64).x, P(b0, 64).x
        tube([(a, -.12, z0), ((a + b) / 2, -.12, z0 - .07), (b, -.12, z0)], .006, M['linen'])
        n = max(1, int((b - a) / .46))
        for i in range(n):
            x, t = a + (b - a) * (i + .5) / n, R.uniform(-.08, .08)

            def sheet():
                box((0, 0, -.28), (.36, .004, .5), M['linen'], .001)
                k = (6, 1, 9, 6, 2, 8, 9)[(i + a0) % 7]
                pm = picture('dp%d%d' % (i, a0), os.path.join(TEX, 'portrait%d_1.png' % k), .35, 0, .3, '#8d7f78')
                obj('ph', [(-.15, -.004, -.49), (.15, -.004, -.49), (.15, -.004, -.08), (-.15, -.004, -.08)], [(0, 1, 2, 3)], pm, uvs=[(0, 0), (1, 0), (1, 1), (0, 1)])
                box((0, -.01, -.02), (.04, .03, .08), M['pine'], .004)
            placed(sheet, x, -.12, z0 - .03).rotation_euler = (0, t, 0)
    T = []
    for k in range(3):
        def table():
            x, y, zz = desk(110 + k * 190, 170, 70, 40, 'grey', None, .7, 1)
            T.append((x, y, zz))
            for a, b, c, d in ((0, .25, 1.3, .03), (0, -.25, 1.3, .03), (.65, 0, .03, .53), (-.65, 0, .03, .53)):
                box((x + a, y + b, zz + .05), (c, d, .1), M['enamel'], .008)
            box((x, y, zz + .01), (1.3, .5, .01), M['enamel'], 0)
            box((x, y, zz + .06), (1.26, .48, .006), mat('devel', '#1d1012', .03, var=.05, spec=.9), 0)
            box((x, P(0, 210).y + .01, .42), (.24, .02, .22), M['brass'], .004)
        solid(210, table)

    def print_():
        x, y, zz = T[0]
        box((x, y, zz + .067), (.6, .4, .004), M['linen'], .001, (0, 0, .05))
        pm = picture('devp', os.path.join(TEX, 'portrait6_1.png'), .2, 0, .5, '#9a8d86')
        c, R_ = Vector((x, y, zz + .071)), Matrix.Rotation(.05, 3, 'Z')
        obj('ph', [c + R_ @ Vector(v) for v in ((-.24, -.17, 0), (.24, -.17, 0), (.24, .17, 0), (-.24, .17, 0))], [(0, 1, 2, 3)], pm, uvs=[(0, .15), (1, .15), (1, .85), (0, .85)])
    sprite('print', print_)

    def blank():
        x, y, zz = T[0]
        box((x, y, zz + .067), (.6, .4, .004), M['linen'], .001, (0, 0, .05))
    sprite('blank', blank)
    X = P(560, 100)
    for x, y, r, h in ((560, 92, .2, .5), (580, 96, .16, .62), (574, 112, .14, .36)):
        bottle(P(x, y).x, P(x, y).y, 0, r, h, mat('brownglass%d' % x, '#2a130b', .1, var=.1, spec=.8))
    mould(9, col='#1b0c0b', s=(.15, .5))
    papers((250, 290, .4), (412, 300, 1.3), m='linen')
    night('#46302e', 1.2)
    light(lambda: area(P(320, 306, 2.8), .9, '#c9432e', 62, P(320, 160)))
    light(lambda: point(P(400, 70, 2.1), .05, '#e04a30', 9))


LEAF = ['#33402a', '#2b3a22', '#414a2c', '#26331f']
# name, x, pot, petal colour, centre colour. The order of the pots is not the order of the clues
GARDEN = [('purple', 100, 'footed', '#5d4677', '#2a1c33'), ('white', 172, 'classic', '#c9c4b4', '#8a7a4a'),
          ('blue', 412, 'bowl', '#4b6488', '#2a3448'), ('red', 488, 'urn', '#7a2a2a', '#3a1414'), ('yellow', 564, 'box', '#b89a3a', '#3b2a14')]


def leaf(p, d, l, m, w=.34):
    d = d.normalized()
    s = d.cross(Vector((0, -.6, 1))).normalized() * l * w
    n = Vector((0, 0, l * .12))
    obj('leaf', [p, p + d * l * .35 + s + n, p + d * l * .75 + s * .7 + n * .6, p + d * l - n, p + d * l * .75 - s * .7 + n * .6, p + d * l * .35 - s + n, p + d * l * .5 + n * .2], [(0, 1, 6), (1, 2, 6), (2, 3, 6), (3, 4, 6), (4, 5, 6), (5, 0, 6)], m)


def m6():
    floor('flags', '#46463d')
    wz = wallz(54)
    a, b = 384, 600
    gap_wall('brick', '#42443a', a, b, 54)
    xa, xb = P(a, 64).x, P(b, 64).x  # the glass wall
    for i in range(9):
        x = xa + (xb - xa) * i / 8
        box((x, -.0, (wz + 3) / 2), (.07 if i % 4 else .12, .12, 3 - wz), M['green'], .008)
    for z in (wz, 1.15, 1.98):
        box(((xa + xb) / 2, 0, z), (xb - xa, .1, .06), M['green'], .006)
    s = box(((xa + xb) / 2, 5, 2), (16, .05, 9), glow('sky', '#79858e', .55), 0)
    s.visible_diffuse = s.visible_glossy = s.visible_shadow = False
    B = mat('bark', '#050505', 1, spec=0)
    for q in (1.9, 3.4, 5.4):
        tube([(q, 2, -1), (q + .2, 2, 1.0), (q + .1, 2, 1.8), (q + .5, 2, 3)], .05, B, [1, .8, .5, .2])
        tube([(q + .2, 2, 1.0), (q + .6, 2, 1.5), (q + 1.1, 2, 1.8)], .025, B, [1, .6, .2])
    maze(True, False, True, True, 'stone')
    wall_sheet(200, 280, 8, 58)
    L = [mat('leaf%d' % i, c, .6, var=.25, scale=12, spec=.25) for i, c in enumerate(LEAF)]
    DL = [mat('dleaf%d' % i, c, .8, var=.3, scale=12) for i, c in enumerate(('#4a3a22', '#3a2f1c', '#54452a'))]
    for x in list(range(40, 196, 13)) + [372, 380, 460, 530, 596]:  # ivy has come in
        X, z, pts = P(x, 64).x, 2.9, []
        end = R.uniform(.1, 1.7)
        while z > end:
            pts.append(Vector((X, -.05 - R.uniform(0, .04), z)))
            X += R.uniform(-.12, .12)
            z -= .18
        if len(pts) < 2:
            continue
        tube(pts, .013, M['soil'], [1.3 - i / len(pts) for i in range(len(pts))], 5)
        for p in pts:
            for k in range(4):
                leaf(p + Vector((0, -.02, R.uniform(-.08, .08))), Vector((R.uniform(-1, 1), -.5, R.uniform(-.9, .3))), R.uniform(.08, .17), L[R.randrange(4)])
    for i in range(90):
        p = P(R.uniform(38, 602), R.uniform(68, 346), .006)
        leaf(p, Vector((R.uniform(-1, 1), R.uniform(-1, 1), 0)), R.uniform(.08, .15), DL[i % 3])
    grate(34, 606, 178, 208, 'rust')

    def pump():
        x0, x1, y0, y1 = fit(60, 290, 44, 44, .5)
        cx, cy = (x0 + x1) / 2, y0 + .48
        lathe((cx, cy, 0), [(0, 0), (.5, 0), (.53, .05), (.5, .4), (.54, .46), (.53, .52), (.44, .52), (.42, .4), (0, .4)], M['stone'], 40)
        lathe((cx, cy, .42), [(0, 0), (.42, 0)], mat('water', '#0c1414', .03, var=.05, spec=.9), 36)
        G = M['green']
        turned((cx + .2, cy + .3, .3), (cx + .2, cy + .3, 1.5), [(0, .09), (.1, .07), (.7, .07), (.75, .1), (.95, .1), (1, .03)], G, 18)
        tube([(cx + .2, cy + .26, 1.1), (cx + .1, cy + .02, 1.1), (cx + .08, cy - .04, .98)], .04, G)
        tube([(cx + .2, cy + .3, 1.46), (cx + .36, cy + .28, 1.62), (cx + .62, cy + .2, 1.4), (cx + .66, cy + .18, 1.1)], .02, M['iron'])
    solid(334, pump)

    def can():
        p = P(96, 337)
        Z = M['steel']
        lathe((p.x, p.y, 0), [(0, 0), (.15, 0), (.16, .28), (.12, .31), (.12, .28), (0, .28)], Z, 24)
        tube([(p.x + .13, p.y, .08), (p.x + .28, p.y - .02, .24), (p.x + .36, p.y - .03, .34)], .022, Z)
        lathe((p.x + .37, p.y - .03, .35), [(.02, -.02), (.06, .03), (0, .035)], Z, 14, (0, .8, 0))
        tube([(p.x - .13, p.y, .26), (p.x - .1, p.y, .44), (p.x + .05, p.y, .42), (p.x + .1, p.y, .3)], .014, Z)
    sprite('can', can)
    # The Wilted Garden: five plants, each with its own pot, stem habit and flower.
    LG, DLm = L, DL

    def scaled(fn, pivot, k, lift=0.0):
        """build fn, then grow it k times about pivot and raise it"""
        for o in group(fn):
            o.location = pivot + (o.location - pivot) * k + Vector((0, 0, lift))
            o.scale = o.scale * k
    PS, GS = 1.5, 1.9  # pots and plants read too small from above at true size
    # stages: 0 wilted (painted), 1-2 recovering, 3 in bloom, 4 drowned
    water = mat('water', '#0c1414', .03, var=.05, spec=.9)
    DRY = mat('drystem', '#3b3020', .85, var=.3, scale=10)
    BLK = mat('blackleaf', '#16170f', .7, var=.3, scale=12)
    WET = mat('wetsoil', '#070504', .15, var=.2, scale=30, spec=.8)
    stem_c = mat('stem', '#3d4a26', .6, var=.2, scale=8)
    for spec in GARDEN:
        name, cx, pot_kind, petal, centre = spec
        c = P(cx, 140)
        top_z = {'classic': .4, 'urn': .58, 'bowl': .27, 'box': .42, 'footed': .43}[pot_kind]

        def plaque(cx=cx):
            q = P(cx, 172)
            box((q.x, q.y + .03, .05), (.05, .05, .1), M['iron'], .004)  # a stake, and the plate leaning back on it
            box((q.x, q.y, .13), (.95, .3, .035), M['brass'], .008, rot=(.785, 0, 0))

        def pot(c=c, kind=pot_kind):
            if kind == 'classic':
                lathe(c, [(0, 0), (.2, 0), (.27, .36), (.3, .37), (.3, .43), (.26, .43), (.25, .4), (0, .4)], M['clay'], 34)
            elif kind == 'urn':
                lathe(c, [(0, 0), (.13, 0), (.14, .05), (.09, .1), (.19, .3), (.23, .5), (.2, .55), (.25, .6), (.21, .6), (0, .58)], M['stone'], 34)
            elif kind == 'bowl':
                lathe(c, [(0, 0), (.13, 0), (.14, .04), (.31, .14), (.37, .26), (.38, .3), (.34, .3), (0, .27)], mat('glaze', '#2d3b36', .3, var=.25, scale=6, spec=.5, dirt='#0d0c09'), 36)
            elif kind == 'box':
                box((c.x, c.y, .21), (.56, .44, .42), M['oak'], .01)
                for sx in (-1, 1):
                    box((c.x + sx * .27, c.y, .21), (.05, .46, .44), M['iron'], .004)
                box((c.x, c.y, .44), (.6, .48, .04), M['oak'], .006)
            else:
                lathe(c, [(0, 0), (.17, 0), (.17, .04), (.08, .08), (.1, .14), (.26, .2), (.31, .42), (.34, .44), (.3, .44), (0, .42)], M['clay'], 34)
                for i in range(3):
                    lathe(c + Vector((0, 0, .26 + i * .05)), [(.285 + i * .009, 0), (.29 + i * .009, .012)], M['dull'], 34)
            lathe(c + Vector((0, 0, top_z - .02)), [(0, .02), (.26 if kind != 'urn' else .2, 0)], M['soil'], 30)
            # a little brass plaque on the floor in front, for the engraving
        solid(150, lambda: (scaled(pot, c, PS), plaque()))

        def plant(st, c=c, petal=petal, centre=centre, name=name, tz=top_z):
            R.seed(sum(map(ord, name)) * 7 + st)
            lift = (-.55, -.15, .3, .55, -.75)[st]
            green = st in (1, 2, 3)
            P1 = mat('pt_' + name, petal, .6, var=.18, scale=16)
            P2 = mat('pd_' + name, petal, .9, var=.4, scale=16)
            base = c + Vector((0, 0, tz))
            n = {'white': 4, 'red': 5, 'yellow': 4, 'blue': 5, 'purple': 3}[name]
            tops = []
            for i in range(n):
                t = i * math.tau / n + R.uniform(-.3, .3)
                spread = .05 + .06 * (1 - lift)
                h = (.42 if name == 'purple' else .32) * (1 + lift) + .05
                mid = base + Vector((spread * math.cos(t), spread * math.sin(t) * .6, max(.08, h * .6)))
                top = mid + Vector(((.12 + .2 * max(0, -lift)) * math.cos(t), (.1 + .14 * max(0, -lift)) * math.sin(t) * .6, h * .5 + lift * .25))
                if lift < 0:
                    top.z = max(base.z - .12, top.z)
                sm = stem_c if green else (BLK if st == 4 else DRY)
                tube([base, mid, top], .011 if name != 'purple' else .014, sm, [1.2, 1, .6], 6)
                tops.append((top, t))
                nl = 3 + (2 if green else 0)
                for j in range(nl):
                    q = base.lerp(mid, .3 + .7 * j / nl) if j < nl - 1 else mid.lerp(top, .5)
                    d = Vector((math.cos(t + j * 2.3), math.sin(t + j * 2.3) * .8 - .3, (lift - .2) if st != 3 else .25))
                    if green:
                        lm = LG[(i + j) % len(LG)] if st == 3 or (st == 2 and j % 3) or (st == 1 and j % 2) else DLm[(i + j) % 3]
                    else:
                        lm = BLK if st == 4 else DLm[(i + j) % 3]
                    leaf(q, d, (.1 + .05 * (st == 3)) * R.uniform(.8, 1.2), lm, .38 if st in (2, 3) else .22)
            if st == 2:  # closed buds, a hint of their colour
                for top, t in tops[:3]:
                    lathe(top, [(0, 0), (.025, .015), (.03, .045), (.015, .07), (0, .08)], P2, 12)
            if st == 4:  # drowned: water standing at the rim, spilled petals
                lathe(base + Vector((0, 0, .005)), [(0, .01), (.25, 0)], water, 30)
                lathe(c + Vector((0, 0, .002)), [(0, .004), (.5, 0)], water, 30)
                for k in range(7):
                    a2 = R.uniform(0, math.tau)
                    leaf(c + Vector((.38 * math.cos(a2) * R.uniform(.8, 1.3), .25 * math.sin(a2), .006)), Vector((math.cos(a2 * 3), math.sin(a2 * 3), 0)), .06, P2, .5)
            if st != 3:
                return
            for top, t in tops[:{'white': 2, 'red': 3, 'yellow': 2, 'blue': 2, 'purple': 3}[name]]:
                if name == 'white':  # broad pale petals
                    for e in range(5):
                        a2 = e * math.tau / 5 + t
                        leaf(top, Vector((math.cos(a2), math.sin(a2) * .8 - .2, .35)), .13, P1, .62)
                    lathe(top, [(0, 0), (.03, .01), (0, .03)], M['wax'], 10)
                elif name == 'red':  # layered, cupped
                    for ring in range(3):
                        for e in range(5 + ring):
                            a2 = e * math.tau / (5 + ring) + ring * .5
                            leaf(top + Vector((0, 0, .03 - ring * .012)), Vector((math.cos(a2), math.sin(a2) * .8 - .2, 1.4 - ring * .45)), .04 + ring * .025, P1, .7)
                elif name == 'yellow':  # radial
                    for e in range(16):
                        a2 = e * math.tau / 16
                        leaf(top, Vector((math.cos(a2), math.sin(a2) * .8 - .25, .15)), .11, P1, .2)
                    lathe(top, [(0, 0), (.045, .01), (.04, .025), (0, .03)], mat('disk', centre, .9, var=.3, scale=40, bump=.5, bscale=200), 16)
                elif name == 'blue':  # clustered florets
                    for e in range(34):
                        u, v = R.uniform(0, math.tau), math.acos(R.uniform(-.3, 1))
                        q = top + Vector((.085 * math.sin(v) * math.cos(u), .085 * math.sin(v) * math.sin(u) * .8, .06 + .07 * math.cos(v)))
                        dn = (q - top - Vector((0, 0, .06))).normalized()
                        for f4 in range(4):
                            leaf(q, dn + Vector((math.cos(f4 * 1.57 + u), math.sin(f4 * 1.57 + u), 0)) * .9, .026, P1, .7)
                else:  # long spike of hanging bells
                    sp = [top + Vector((0, 0, .02 * i)) for i in range(16)]
                    tube(sp, .007, stem_c, None, 5)
                    for i in range(1, 15):
                        a2 = i * 2.4 + t
                        q = sp[i] + Vector((.025 * math.cos(a2), .02 * math.sin(a2), 0))
                        s2 = .5 + .5 * (1 - i / 15)
                        turned(q, q + Vector((.03 * math.cos(a2), .02 * math.sin(a2) - .01, -.05 * s2)), [(0, .006), (.4, .014 * s2 + .004), (1, .02 * s2 + .004)], P1, 10)
        plant0 = lambda pl=plant: pl(0)
        bp = c + Vector((0, 0, top_z))
        dry = solid(150, lambda: scaled(plant0, bp, GS, top_z * (PS - 1)))
        for st in (1, 2, 3, 4):
            state('%s%d' % (name, st), lambda st=st, bp=bp, pl=plant, tz=top_z: scaled(lambda: pl(st), bp, GS, tz * (PS - 1)), hide=dry, y=150)

    # the root-bound compartment: an old stone potting chest against the back wall
    def chest(open_=False):
        x0, x1, y0, y1 = fit(214, 70, 54, 36, .46)
        cx, cy, w, d, H = (x0 + x1) / 2, (y0 + y1) / 2, x1 - x0, y1 - y0, .4
        box((cx, cy, .03), (w, d, .06), M['stone'], .01)
        box((cx, cy, .07), (w - .1, d - .1, .02), M['soil'], 0)
        for sx in (-1, 1):
            box((cx + sx * (w / 2 - .04), cy, H / 2), (.08, d, H), M['stone'], .015)
        for sy in (-1, 1):
            box((cx, cy + sy * (d / 2 - .04), H / 2), (w, .08, H), M['stone'], .015)
        if open_:  # the lid stands up against the back wall
            box((cx, y1 + .03, H + d / 2 - .06), (w + .02, .07, d), M['stone'], .02)
        else:
            box((cx, cy, H + .03), (w + .03, d + .03, .06), M['stone'], .02)
        return cx, cy, w, d

    def roots(k):
        x0, x1, y0, y1 = fit(214, 70, 54, 36, .46)
        cx, cy, w, d = (x0 + x1) / 2, (y0 + y1) / 2, x1 - x0, y1 - y0
        R.seed(77)
        RT = mat('root', '#2a1c11', .8, var=.35, scale=9, bump=.4, bscale=60)
        for i in range(int(16 * k)):  # over the lid and down the front to the floor
            u = R.uniform(-.45, .45) * w
            pts = [Vector((cx + u * .6 + R.uniform(-.1, .1), y1 + .05, .47)), Vector((cx + u * .8, cy, .5 + R.uniform(0, .04))),
                   Vector((cx + u, y0 - .03, .44)), Vector((cx + u * 1.05 + R.uniform(-.06, .06), y0 - .05, .2)),
                   Vector((cx + u * 1.1 + R.uniform(-.15, .15), y0 - .14 - R.uniform(0, .12), .01))]
            tube(pts, .03 * R.uniform(.6, 1.3), RT, [1.2, 1.1, 1, .8, .4], 7)
        for i in range(int(8 * k)):  # around the corners
            sx = R.choice((-1, 1))
            pts = [Vector((cx + sx * w * .3, cy + R.uniform(-.2, .2), .5)), Vector((cx + sx * (w / 2 + .03), cy + R.uniform(-.3, .3), .42)),
                   Vector((cx + sx * (w / 2 + .05), cy + R.uniform(-.3, .3), .15)), Vector((cx + sx * (w / 2 + .2), cy + R.uniform(-.4, .4), .01))]
            tube(pts, .026 * R.uniform(.6, 1.2), RT, [1.1, 1, .8, .4], 7)

    def part():
        q = P(241, 86, .09)
        box((q.x, q.y, q.z), (.18, .13, .01), M['paper'], .002, rot=(0, 0, .3))
        lathe(q + Vector((.05, 0, .01)), [(0, .0), (.035, .0), (.03, .03), (.018, .055), (0, .06)], mat('silver', '#a8acb0', .25, 1, var=.1), 18)
        lathe(q + Vector((-.03, -.01, .012)), [(0, 0), (.012, 0), (0, .01)], M['wax'], 8)
    shut = solid(100, lambda: (chest(), roots(1)))
    state('cmp1', lambda: (chest(), roots(.4)), hide=shut, y=100)
    state('cmp2', lambda: (chest(True), part()), hide=shut, y=100)
    state('cmp3', lambda: chest(True), hide=shut, y=100)
    mould(20, col='#1b2413', s=(.1, .6))
    night('#3a453c', 1.8)
    moon(490, 360)
    light(lambda: area(P(320, 190, 2.9), 1.5, '#97a896', 44, P(320, 200)))


def m7():
    floor('tiles', '#6a6965', col2='#3c3c40', s=.9)
    wall('stone', '#55555a')
    maze(True, True, True, True, 'pale')
    for i, x in enumerate((54, 134, 214, 426, 506, 586)):  # six niches. Four are empty
        X, n = P(x, 64).x, 22
        arc = [(.44 * math.cos(math.pi * t / n), 1.42 + .44 * math.sin(math.pi * t / n)) for t in range(n + 1)]
        pts = [(.44, .2)] + arc + [(-.44, .2)]
        obj('niche', [(X + a, -.052, b) for a, b in pts], [tuple(range(len(pts)))], M['soot'])
        tube([(X + a, -.07, b) for a, b in pts], .05, M['pale'], res=3)
        box((X, -.1, .16), (1.1, .2, .1), M['pale'], .02)
        if i in (0, 5):
            mourner(X, -.16, .2, .78)
    sprite('st0', lambda: mourner(P(144, 0).x, P(0, 190).y + .2, 0, .95))
    sprite('st1', lambda: mourner(P(144, 0).x, P(0, 190).y + .2, 0, .95, 0, 'pale', 1))

    def crank(at=None, z=.04):
        p = at or P(574, 312)
        tube([(p.x - .3, p.y - .02, z), (p.x + .02, p.y, z), (p.x + .04, p.y + .2, z)], .028, M['steel'], res=2)
        turned((p.x + .04, p.y + .2, z + .01), (p.x + .34, p.y + .24, z + .01), [(0, .03), (.2, .05), (.8, .045), (1, .03)], M['oak'], 14)
    state('crank', crank)

    # the iron-bound box the crank is locked in, until four statues are back in their niches
    def ironbox(open_, full):
        c, w, d, h = P(570, 304), 1.0, .62, .42
        box((c.x, c.y, h / 2), (w, d, h), M['oak'], .012)
        box((c.x, c.y, h / 2 + .02), (w - .08, d - .08, h), M['soot'], 0)
        for bx in (-.36, 0, .36):
            box((c.x + bx, c.y, h / 2), (.06, d + .02, h + .02), M['iron'], .006)
        box((c.x, c.y, .05), (w + .03, d + .03, .06), M['iron'], .006)
        for sx in (-1, 1):
            box((c.x + sx * (w / 2 + .01), c.y, h * .62), (.03, .1, .14), M['iron'], .004)
        if open_:
            # the lid thrown back against its hinges, the stone catch broken off
            box((c.x, c.y + d / 2 + .03, h + d / 2 - .04), (w + .02, .07, d), M['oak'], .012)
            for bx in (-.36, 0, .36):
                box((c.x + bx, c.y + d / 2 + .07, h + d / 2 - .04), (.065, .02, d + .02), M['iron'], .004)
            box((c.x + .28, c.y - d / 2 - .12, .05), (.16, .12, .1), M['pale'], .02, rot=(0, 0, .6))
            if full:
                crank(Vector((c.x - .12, c.y + .1, 0)), h * .55)
        else:
            box((c.x, c.y, h + .04), (w + .04, d + .04, .08), M['oak'], .012)
            for bx in (-.36, 0, .36):
                box((c.x + bx, c.y, h + .045), (.065, d + .06, .09), M['iron'], .004)
            # a carved stone catch pinning the lid to the front
            box((c.x, c.y - d / 2 - .05, h * .72), (.18, .1, .26), M['pale'], .02)
            box((c.x, c.y - d / 2 - .11, h * .72), (.08, .02, .08), M['soot'], 0)
    state('box0', lambda: ironbox(False, False), y=318)
    state('box1', lambda: ironbox(True, True), y=318)
    state('box2', lambda: ironbox(True, False), y=318)
    for x, y in ((150, 214), (272, 300), (430, 180), (508, 270), (320, 150)):
        stain_(P(x, y, .003), .6, .4, soft('#15181b', rough=.08, spec=.9))
    night('#40444c', 2.0)
    light(lambda: area(P(320, 318, 2.9), 1.6, '#a9b1bf', 64, P(320, 170)))


def m8():
    floor('tiles', '#4c4636', col2='#322d24', s=.8)
    wall('steel', '#46402f')
    maze(True, True, False, False, 'steel', 'steel')
    X, z = P(394, 64).x, wallz(34)
    B, T = M['brass'], M['steel']
    box((X, -.07, z), (1.66, .14, 1.66), M['iron'], .02)

    def round_door(open_):
        if open_:
            lathe((X, -.15, z), [(0, 0), (.64, 0), (.64, .003), (0, .003)], M['dark'], 48, UP)
            for i in range(3):
                box((X, -.156, z - .34 + i * .3), (1.0 - abs(i - 1) * .16, .004, .03), T, 0)
            tube([(X + .66 * math.cos(a), -.17, z + .66 * math.sin(a)) for a in [i * math.tau / 48 for i in range(48)]], .05, T, cyclic=True, res=2)
            turned((X + .86, -.24, z), (X + .98, -.86, z), [(0, .5), (0, .64), (1, .64), (1, .5)], T, 44)
        else:
            lathe((X, -.13, z), [(0, 0), (.7, 0), (.72, .03), (.7, .12), (.62, .15), (.5, .13), (0, .13)], T, 56, UP)
            for i in range(12):
                a = i * math.tau / 12
                lathe((X + .6 * math.cos(a), -.27, z + .6 * math.sin(a)), [(.045, 0), (.035, .03), (0, .035)], B, 10, UP)
            tube([(X + .3 * math.cos(a), -.36, z + .3 * math.sin(a)) for a in [i * math.tau / 40 for i in range(40)]], .032, B, cyclic=True, res=2)
            for i in range(5):
                a = i * math.tau / 5 + .4
                turned((X, -.35, z), (X + .42 * math.cos(a), -.36, z + .42 * math.sin(a)), [(0, .03), (.8, .022), (.82, .04), (1, .03)], B, 10)
            lathe((X, -.26, z), [(0, 0), (.1, 0), (.08, .12), (0, .14)], B, 22, UP)
    shut = group(lambda: round_door(False))
    state('open', lambda: round_door(True), hide=shut)

    def axle():  # the steel axle on a worn cloth, inside the open vault
        box((X, -.2, z - .02), (.62, .14, .012), M['linen'], .004)
        turned((X - .27, -.2, z + .02), (X + .27, -.2, z + .02), [(0, .02), (.06, .03), (.1, .022), (.9, .022), (.94, .03), (1, .02)], M['steel'], 20)
    state('axle', lambda: (round_door(True), axle()), hide=shut)
    for x0, x1 in ((40, 88), (262, 280), (440, 604)):  # walls of deposit boxes
        a, b = P(x0, 64).x, P(x1, 64).x
        nx, nz = max(1, round((b - a) / .34)), 8
        for i in range(nx):
            for j in range(nz):
                cx, cz, w, h = a + (b - a) * (i + .5) / nx, .25 + j * .24, (b - a) / nx - .03, .21
                out = R.random() < .05
                box((cx, -.03 - (.16 if out else 0), cz), (w, .06 + (.3 if out else 0), h), M['steel' if R.random() < .85 else 'iron'], .006)
                y = -.065 - (.31 if out else 0)
                lathe((cx - w * .2, y, cz), [(0, 0), (.018, 0), (.014, .006), (0, .008)], B, 8, UP)
                box((cx + w * .18, y, cz + .03), (w * .34, .006, .05), B, .002)
    # three lockboxes, each a different lock: a brass dial, three iron tumblers, eight sliding plates
    LB = (('gilt', 'brass'), ('iron', 'steel'), ('walnut', 'iron'))

    def lgeo(k):
        x0, x1, y0, y1 = fit(90 + k * 60, 70, 44, 30, .52)
        return (x0 + x1) / 2, (y0 + y1) / 2, x1 - x0, y1 - y0, .36

    def lbody(k):
        cx, cy, w, d, H = lgeo(k)
        bm, tm = M[LB[k][0]], M[LB[k][1]]
        box((cx, cy, .02), (w, d, .04), bm, .01)
        for sx in (-1, 1):
            box((cx + sx * (w / 2 - .03), cy, H / 2), (.06, d, H), bm, .012)
        for sy in (-1, 1):
            box((cx, cy + sy * (d / 2 - .03), H / 2), (w, .06, H), bm, .012)
        box((cx, cy, .2), (w - .1, d - .1, .04), M['velvet'], .02)
        if k == 0:  # a hammered brass rim and a keyhole plate
            box((cx, cy, H - .02), (w + .02, d + .02, .04), tm, .01)
            box((cx, cy - d / 2 - .005, H * .6), (.14, .012, .16), tm, .004)
        elif k == 1:  # rivets down the front corners
            for sx in (-1, 1):
                for z in (.08, .18, .28):
                    box((cx + sx * (w / 2 - .04), cy - d / 2 - .006, z), (.03, .012, .03), tm, .006)
        else:  # iron bands round the oak
            for u in (-.3, .3):
                box((cx + u * w, cy, H / 2), (.05, d + .02, H + .01), tm, .005)
            box((cx, cy - d / 2 - .01, H * .55), (.1, .02, .12), M['brass'], .004)

    def lid(k, open_):
        cx, cy, w, d, H = lgeo(k)
        bm, tm = M[LB[k][0]], M[LB[k][1]]
        if open_:  # the lid stands up against the wall, its lined inside towards us
            box((cx, cy + d / 2 + .02, H + d / 2 - .04), (w + .02, .06, d), bm, .015)
            box((cx, cy + d / 2 - .015, H + d / 2 - .04), (w - .08, .012, d - .08), M['velvet'] if k != 1 else tm, .004)
            return
        box((cx, cy, H + .03), (w + .03, d + .03, .06), bm, .015)
        top = H + .06
        if k == 0:  # three concentric brass rings
            for r, zz in ((.15, .012), (.11, .02), (.07, .028), (.035, .036)):
                lathe((cx, cy, top), [(0, 0), (r, 0), (r, zz), (r - .012, zz + .004), (0, zz + .004)], tm, 40, UP)
        elif k == 1:  # three iron wheels behind little windows
            for u in (-1, 0, 1):
                box((cx + u * .17, cy, top + .004), (.13, .13, .008), M['dark'], .004)
                lathe((cx + u * .17, cy, top), [(0, 0), (.05, 0), (.05, .018), (.04, .022), (0, .022)], tm, 18, UP)
        else:  # a three by three frame of bronze plates, one missing
            box((cx, cy, top + .004), (.33, .33, .008), M['dark'], .004)
            for i in range(9):
                if i == 4:
                    continue
                box((cx + (i % 3 - 1) * .105, cy + (1 - i // 3) * .105, top + .014), (.095, .095, .016), M['gilt'], .006)

    def seal(k):
        cx, cy, w, d, H = lgeo(k)
        lathe((cx, cy, .22), [(0, 0), (.08, 0), (.08, .02), (.07, .026), (0, .026)], M[('gilt', 'steel', 'brass')[k]], 28, UP)

    for k in range(3):
        solid(100, lambda k=k: lbody(k))
        state('c%d' % k, lambda k=k: lid(k, False), y=100)
        state('o%d' % k, lambda k=k: (lid(k, True), seal(k)), y=100)
        state('e%d' % k, lambda k=k: lid(k, True), y=100)

    def down():  # the tenth part opens it
        slab(284, 356, 350, 404, .0, .056, M['dark'], 0)
        slab(286, 354, 352, 372, .05, .06, M['steel'], .01)
        for i in range(4):
            slab(290, 350, 356 + i * 4, 358.4 + i * 4, .06, .066, M['iron'], .002)
        slab(287, 353, 373, 378, .05, .1, M['steel'], .006)
        lathe(P(320, 375, .1), [(.13, 0), (.16, .0), (.16, .02), (.13, .02)], B, 30)
        for x in (284, 356):
            slab(x - 3.5, x + 3.5, 350, 380, .05, .13, M['steel'], .01)
    state('down', down)
    for x, y in ((300, 190), (306, 196), (296, 204), (412, 280), (420, 276)):
        p = P(x, y)
        lathe((p.x, p.y, .004), [(0, 0), (.035, 0), (.035, .008), (0, .008)], B, 14)
    papers((330, 240, .3), (190, 300, 1.4))
    night('#403c30', 1.8)
    light(lambda: area(P(320, 318, 2.9), 1.5, '#b3a888', 50, P(320, 160)))


def m9(fake=False):
    """the top landing; with fake, B4: the same landing, somewhere it cannot be"""
    floor('plates', '#414745')
    wall('brick', '#36332d')
    maze(True, False, True, False, 'steel', 'steel')
    a, b, I, T = P(358, 64).x, P(440, 64).x, M['iron'], M['teal']
    cx, w, h = (a + b) / 2, b - a, 2.0
    for s in (-1, 1):
        box((cx + s * (w / 2 - .06), -.1, h / 2), (.12, .2, h), T, .012)
    box((cx, -.1, h), (w, .22, .14), T, .012)
    box((cx, -.02, h / 2), (w - .2, .02, h), M['dark'], 0)
    for x in (-.14, .14):
        tube([(cx + x, -.05, 0), (cx + x, -.05, 2.9)], .018, M['steel'], res=1)

    def car():
        box((cx, -.04, .98), (w - .24, .02, 1.84), M['walnut'], .004)
        for i in range(4):
            fielded(cx + (i - 1.5) * (w - .3) / 4, -.052, .95, (w - .5) / 4, 1.5, M['walnut'], M['walnuth'])
        lathe((cx, -.1, 1.78), [(0, 0), (.1, 0), (.1, .03), (0, .05)], M['enamel'], 18)

    def gate(open_):  # the folding gate: drawn shut, or concertinaed against the left post
        n, span = 11, (w - .32) * (.16 if open_ else 1)
        for i in range(n):
            x = cx - w / 2 + .16 + span * i / (n - 1)
            box((x, -.14, .95), (.016, .016, 1.8), M['brass'], .002)
            if i < n - 1:
                q = span / (n - 1)
                for j in range(4):
                    for s in (-1, 1):
                        tube([(x, -.14, .32 + j * .42 - s * .12), (x + q, -.14, .32 + j * .42 + s * .12)], .008, M['dull'], res=1)
    here = group(car)
    if fake:
        gate(True)
    else:
        shut_gate = group(lambda: gate(False))
        state('gone', hide=here + shut_gate)
        state('gate', lambda: gate(True), hide=shut_gate)
    X = b + .34
    box((X, -.08, 1.06), (.42, .16, .9), I, .012)
    for z in (1.28, .9):
        box((X, -.165, z), (.28, .02, .2), M['dark'], .004)
    tube([(X, -.1, 1.5), (X + .02, -.08, 2.2), (X - .2, -.06, 2.9)], .022, M['rubber'])
    fuse1 = lambda: turned((X - .12, -.19, 1.28), (X + .12, -.19, 1.28), [(0, .03), (.24, .03), (.25, .045), (.75, .045), (.76, .03), (1, .03)], M['ceramic'], 14)
    cw1 = lambda: box((X, -.2, .9), (.22, .07, .16), M['steel'], .012)
    if fake:
        fuse1(), cw1()
    else:
        state('fuse1', fuse1, pad=2)
        state('cw1', cw1, pad=2)

    def keybox(open_, full):  # the secured compartment under the cabinet: it answers only to the four seals
        box((X, -.07, .3), (.5, .14, .46), I, .012)
        box((X, -.12, .3), (.4, .08, .36), M['dark'], .004)
        for i in range(4):
            lathe((X - .15 + i * .1, -.15, .52), [(0, 0), (.028, 0), (.028, .01), (0, .012)], M['brass'] if open_ else M['dark'], 12, (0, -1, 0))
        if not open_:
            box((X, -.155, .3), (.42, .025, .38), I, .008)
            lathe((X + .14, -.17, .3), [(0, 0), (.03, 0), (.025, .02), (0, .024)], M['brass'], 12, (0, -1, 0))
            return
        box((X - .2, -.33, .3), (.025, .38, .38), I, .008)  # the little door, swung out
        if full:
            box((X, -.12, .24), (.3, .04, .02), M['velvet'], .002)
            turned((X - .1, -.13, .27), (X + .06, -.13, .27), [(0, .012), (.7, .012), (.72, .02), (1, .02)], M['brass'], 12)
            lathe((X + .1, -.13, .27), [(0, 0), (.04, 0), (.04, .012), (0, .016)], M['brass'], 16, (0, -1, 0))
    if fake:  # a hatch that was never there upstairs; its screws are new
        hx, hz = P(180, 64).x, .78

        def hatch(open_, full):
            box((hx, -.04, hz), (.92, .08, 1.0), I, .01)
            box((hx, -.07, hz), (.74, .04, .82), M['dark'], .004)
            if not open_:
                box((hx, -.1, hz), (.8, .03, .9), M['steel'], .01)
                for sx in (-1, 1):
                    for sz in (-1, 1):
                        lathe((hx + sx * .34, -.12, hz + sz * .38), [(0, 0), (.025, 0), (.022, .01), (0, .012)], mat('newscrew', '#d8d4c8', .25, .9, spec=.8), 10, (0, -1, 0))
                return
            box((hx, -.3, hz - .52), (.8, .5, .03), M['steel'], .01)  # the panel, set down on the floor
            if full:
                lathe((hx, -.1, hz - .1), [(0, 0), (.13, 0), (.13, .02), (.1, .03), (0, .03)], M['brass'], 24, (0, -1, 0))
        shut_h = group(lambda: hatch(False, False))
        state('hopen', lambda: hatch(True, True), hide=shut_h)
        state('hempty', lambda: hatch(True, False), hide=shut_h)
    else:
        shut_k = group(lambda: keybox(False, False))
        state('kopen', lambda: keybox(True, True), hide=shut_k)
        state('kempty', lambda: keybox(True, False), hide=shut_k)
    for x0 in (116, 290, 464):  # where the roof has been coming down
        p = P(x0 + 25, 208)
        for i in range(80):
            q = P(x0 + R.uniform(0, 50), R.uniform(70, 348))
            s = R.uniform(.015, .06) if i % 9 else R.uniform(.07, .12)
            lump((q.x, q.y, s * .3), s, M['stone'])
        mould(7, (x0 + 8, x0 + 42, 80, 340), '#1d1b18', (.2, .5))
    for i in range(3):
        o = sprite('rub%d' % i, lambda: [lump(P(141, 200) + Vector((R.uniform(-.02, .02), 0, .2)), .12 + .05 * i, M['stone']), lump(P(141, 200) + Vector((.1, 0, .12)), .06, M['stone'])])

    def iron_weight():
        p = P(94, 311)
        box((p.x, p.y, .13), (.42, .26, .26), I, .02)
        tube([(p.x - .1, p.y, .26), (p.x - .08, p.y, .36), (p.x + .08, p.y, .36), (p.x + .1, p.y, .26)], .022, I)
        box((p.x, p.y - .132, .13), (.2, .006, .08), M['brass'], .002)
    if not fake:
        state('cw', iron_weight)

    def fuse():
        p = P(534, 121)
        turned((p.x - .2, p.y, .06), (p.x + .2, p.y + .05, .06), [(0, .045), (.24, .045), (.25, .065), (.75, .065), (.76, .045), (1, .045)], M['ceramic'], 18)
        for s in (-1, 1):
            turned((p.x + s * .15, p.y + .025 + s * .019, .06), (p.x + s * .21, p.y + .025 + s * .027, .06), [(0, .049), (1, .049)], M['brass'], 18)
    if not fake:
        state('fuse', fuse)
    skein([(500, 64), (506, 84), (540, 96), (560, 130), (604, 140)], .03)
    night('#3b403d', 1.6)
    if fake:  # the light comes from the wrong side: every shadow here leans the other way
        light(lambda: area(P(120, 330, 2.6), 1.3, '#a4a89a', 44, P(420, 140)))
    else:
        light(lambda: area(P(320, 190, 2.9), 1.5, '#9aa59f', 44, P(320, 200)))


def m10():
    floor('boards', '#362a2a', w=.24, across=True, stain=.6)
    wall('paper', '#8d7f9c')
    dado(32, 284, w='black')
    dado(356, 608, w='black')
    maze(True, True, False, False, 'black', 'pine')
    for x in (70, 150, 230, 410, 490, 570):  # frames turned to the wall
        c, z = P(x, 64).x, 1.5
        box((c, -.03, z), (.7, .05, .84), M['pine'], .008)
        for s in (-1, 1):
            box((c + s * .3, -.06, z), (.07, .03, .84), M['pineh'], .004)
            box((c, -.06, z + s * .37), (.7, .03, .07), M['pineh'], .004)
        tube([(c - .3, -.07, z + .12), (c, -.07, z + .2), (c + .3, -.07, z + .12)], .005, M['iron'], res=3)
    cloth_plane(58, 602, 160, 250, 150, 30, lambda u, v, p: Vector((p.x, p.y, .014 + .006 * math.sin(u * 40) * math.sin(v * 6 + u * 9))), pic('rug', '#8478a0'))
    F = mat('print', '#0c090a', .5, var=.3, scale=20, spec=.35)
    x, y = 320, 78
    path = [(320, 80), (318, 130), (300, 180), (250, 204), (190, 206), (130, 216), (84, 250), (72, 300)]
    n = 0
    for (x0, y0), (x1, y1) in zip(path, path[1:]):  # bare wet feet, from the door to the locker
        d = math.hypot(x1 - x0, (y1 - y0) / K)
        for i in range(max(1, int(d / 15))):
            t = i / max(1, int(d / 15))
            p, a = P(x0 + (x1 - x0) * t, y0 + (y1 - y0) * t, .03), math.atan2(-(y1 - y0) / K, x1 - x0)
            s = 1 if n % 2 else -1
            n += 1
            T_ = Matrix.Rotation(a - math.pi / 2, 3, 'Z')
            for cx, cy, rx, ry in ((0, -.07, .032, .04), (.006 * s, .04, .042, .058)) + tuple((s * (-.034 + .019 * j), .112 - .006 * abs(j - 1), .0095, .013) for j in range(5)):
                obj('foot', [p + T_ @ Vector((s * .07 + cx + rx * math.cos(q), cy + ry * math.sin(q), 0)) for q in [k * math.tau / 14 for k in range(14)]], [tuple(range(14))], F)
    locker(44, 250)
    locker(560, 110)
    lure('bucket', 180, 100)

    def music():
        p = P(574, 310)
        c, T_ = Vector((p.x, p.y, .006)), Matrix.Rotation(.2, 3, 'Z')
        obj('m', [c + T_ @ Vector(v) for v in ((-.24, -.17, 0), (.24, -.17, .01), (.24, .17, .02), (-.24, .17, 0))], [(0, 1, 2, 3)], M['paper'])
        for j in range(2):
            for i in range(5):
                tube([c + T_ @ Vector((-.2, .1 - j * .16 - i * .018, .02)), c + T_ @ Vector((.2, .1 - j * .16 - i * .018, .024))], .0022, M['ink'], res=1)
            for i in range(4):
                q = c + T_ @ Vector((-.14 + i * .09, .08 - j * .16 - (i * 7 % 4) * .014, .026))
                lathe(q, [(0, 0), (.014, 0), (0, .004)], M['ink'], 10)
                tube([q, q + T_ @ Vector((.012, .05, 0))], .003, M['ink'], res=1)
    state('music', music)
    night('#3a3a48', 1.8)
    light(lambda: area(P(320, 190, 2.9), 1.5, '#8f90ae', 48, P(320, 200)))


def mstairs():
    x0, x1, y0, y1 = 258, 382, 196, 322  # the well
    m = tinted(mat('flags', '#4a4946', .7, var=.2, scale=3, bump=.35, bscale=26, spec=.25, dirt='#0d0b09'), .5)
    a, b, c, d = P(x0, 0).x, P(x1, 0).x, P(0, y1).y, P(0, y0).y
    L, RR, T, B_ = P(-10, 0).x, P(650, 0).x, P(0, 50).y, P(0, 404).y
    for u0, u1, v0, v1 in ((L, a, B_, T), (b, RR, B_, T), (a, b, d, T), (a, b, B_, c)):
        box(((u0 + u1) / 2, (v0 + v1) / 2, -.2), (u1 - u0, v1 - v0, .3), M['dark'], 0)
        cells('flags', courses(u0, u1, v0, v1, 1.25, .8, .02, .45, .28, .2, lambda: grey(.65, 1.2)), lambda u, v, h: Vector((u, v, h - .03)), m, .03, .02)
    wall('stone', '#45443f')
    maze(True, skirt='stone')
    S, n, D_ = M['stone'], 13, d - c
    for i in range(n):  # down, towards us, into the dark
        z = -.19 * (i + 1)
        y = d - D_ * (i + .5) / n
        box(((a + b) / 2, y, z - .1), (b - a, D_ / n + .02, .2), mat('step%d' % i, '#%02x%02x%02x' % tuple(int(v * (1 - .065 * i)) for v in (0x62, 0x5f, 0x57)), .85, var=.35, scale=6, bump=.3, bscale=20), .02)
    for X in (a, b):
        s = -1 if X == a else 1
        box((X + s * .1, (c + d) / 2, -1.5), (.2, D_ + .3, 2.96), S, .02)
        box((X + s * .1, (c + d) / 2, .08), (.3, D_ + .3, .16), M['pale'], .025)
        for k in range(5):
            y = d - .1 - k * (D_ - .2) / 4
            turned((X + s * .1, y, .14), (X + s * .1, y, .92), [(0, .03), (.1, .018), (.9, .018), (1, .036)], M['iron'], 10)
        tube([(X + s * .1, d + .0, .94), (X + s * .1, c - .0, .94)], .028, M['iron'], res=1)
    box(((a + b) / 2, d + .1, -1.5), (b - a + .4, .2, 2.9), S, .02)
    g = glow('belowlight', '#2f7d78', .9)
    box(((a + b) / 2, c + .35, -2.62), (b - a, .9, .02), g, 0)
    for x in (110, 530):
        X = P(x, 64).x
        tube([(X, -.02, 1.5), (X, -.16, 1.42), (X, -.2, 1.5)], .018, M['iron'])
        candle(X, -.2, 1.5, .05, False, holder='iron')
    mould(14, (40, 240, 80, 340))
    night('#3d423f', 1.7)
    light(lambda: area(P(320, 150, 2.9), 1.2, '#9aa49c', 46, P(320, 170)))
    light(lambda: area(((a + b) / 2, c + .6, -2.3), 1.0, '#4fb0a8', 40, ((a + b) / 2, d, .4)))


def base():
    floor('flags', '#3d4142')
    wall('brick', '#39312c')
    cutaway(skirt='stone', jamb='steel')
    for x in (70, 180, 462, 572):  # the house stands on this
        X = P(x, 64).x
        box((X, -.2, 1.45), (.56, .4, 2.9), M['stone'], .03)
        box((X, -.24, .12), (.7, .5, .24), M['stone'], .03)
    wall_pipe(-10, 660, 2.3, .06, 'steel', .5)
    solid(132, engine)
    inlay(320, 256, 3.4, hands=(0, 0))
    B = M['brass']

    def bench():
        x, y, z = desk(80, 200, 100, 50, 'oak', None, .78, 2)
        box((x, y + .28, z + .24), (2.3, .04, .46), M['oakh'], .008)
        for i in range(7):  # tools on the back board
            X = x - .95 + i * .31
            tube([(X, y + .24, z + .4), (X + .02, y + .24, z + .16)], .014, M['steel' if i % 2 else 'pine'], [1, .5])
            box((X, y + .24, z + .4), (.1, .03, .05), M['iron'], .004)
        box((x, y - .03, z + .09), (1.5, .36, .18), M['walnut'], .012)  # the Unwinder: a music box built to unmake
        box((x, y - .03, z + .184), (1.36, .26, .012), M['dark'], 0)
        for s in (-1, 1):
            box((x + s * .66, y - .03, z + .22), (.05, .2, .12), B, .006)
        for i in range(26):
            box((x - .52 + i * .042, y - .13, z + .2), (.03, .1, .006), M['steel'], .001)
        tube([(x + .68, y - .03, z + .23), (x + .84, y - .03, z + .23), (x + .84, y - .03, z + .37)], .014, B, res=1)
        lathe((x + .84, y - .05, z + .4), [(0, -.03), (.03, -.02), (.03, .02), (0, .03)], M['oak'], 12, UP)
        return x, y, z
    C = []
    solid(250, lambda: C.append(bench()))
    x, y, z = C[0]

    def drum():
        turned((x - .6, y - .02, z + .25), (x + .6, y - .02, z + .25), [(0, .085), (.01, .1), (.99, .1), (1, .085)], mat('drum', '#a07c3c', .25, 1, var=.12), 32)
        for i in range(120):
            a, q = R.uniform(-1.2, 1.9), R.uniform(-.55, .55)
            lathe((x + q, y - .02 - .1 * math.cos(a), z + .25 + .1 * math.sin(a)), [(0, -.004), (.007, 0), (0, .006)], M['steel'], 6)
    state('asm', drum)
    for k, (px, py) in enumerate(((190, 300), (214, 314), (240, 296), (120, 316), (430, 300))):
        papers((px, py, k * 1.1))
    for k in range(4):
        tube([(x - 1.0 + k * .12, y - .16, z + .01), (x - .95 + k * .12, y - .02, z + .01)], .012, M['steel'])
    night('#343f42', 1.6)
    light(lambda: area(P(320, 150, .9), 1.1, '#5fc0b8', 26, P(320, 230)))
    light(lambda: area(P(130, 236, 2.2), .5, '#ffc587', 12, P(130, 220, .8)))
    light(lambda: area(P(320, 120, 2.9), 2.0, '#86a4a8', 46, P(320, 150)))


ROOMS = dict(m0=m0, m1=m1, m2=m2, m3=m3, m4=m4, m5=m5, m6=m6, m7=m7, m8=m8, m9=m9, m10=m10, mstairs=mstairs, base=base)
