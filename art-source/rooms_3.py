"""Stage 3: the laboratory, the patient records, the observation chamber, the pressure room and containment."""
from rooms_2 import *


def pipe(pts, r=.045, m='steel', joints=True):
    """a run of pipe with proper elbows and flanges. points in world metres"""
    cu = [Vector(p) for p in pts]
    for a, b in zip(cu, cu[1:]):
        d = (b - a).normalized()
        turned(a, b, [(0, r), (1, r)], M[m], 16)
        if joints:
            for q in (a + d * r * 1.6, b - d * r * 1.6):
                turned(q - d * .02, q + d * .02, [(0, r * 1.45), (1, r * 1.45)], M[m], 16)
    for p in cu[1:-1]:
        lathe(p, [(r * 1.06 * math.sin(i * math.pi / 8), -r * 1.06 * math.cos(i * math.pi / 8)) for i in range(9)], M[m], 16)


def wall_pipe(x0, x1, z, r=.045, m='steel', off=.12, clips=70):
    a, b = P(x0, 64).x, P(x1, 64).x
    pipe([(a, -off, z), (b, -off, z)], r, m)
    n = max(1, int((x1 - x0) / clips))
    for i in range(n):
        X = a + (b - a) * (i + .5) / n
        box((X, -off / 2, z), (.04, off + r, r * 2.4), M['iron'], .005)


def lamp(x, y, z=2.5, col='#cfe0dc', power=60, on=True, r=.2):
    """an enamel shade on a cord. x, y game units; stands above the room, seen only where it shows"""
    light(lambda: area(P(x, y, z), r * 2, col, power, P(x, y, 0)))


def bottle(x, y, z, r, h, m, neck=.4):
    lathe((x, y, z), [(0, 0), (r, 0), (r, h * .6), (r * neck, h * .78), (r * neck, h * .94), (r * neck * 1.4, h * .95), (r * neck * 1.4, h), (0, h)], m, 18)


def flask(x, y, z, s, m):
    lathe((x, y, z), [(0, 0), (.07 * s, 0), (.075 * s, .01 * s), (.02 * s, .12 * s), (.02 * s, .17 * s), (.026 * s, .175 * s), (0, .175 * s)], m, 20)


def steel_desk(x, y, w, h, H=.78):
    q = desk(x, y, w, h, 'steel', None, H, 2)
    box((q[0], q[1], H + .002), (w / PX - .1, .5, .004), M['rubber'], .001)
    return q


def lab():
    floor('tiles', '#59645e', col2='#262d2b')
    wall('tile', '#5d6c62')
    cutaway(left=True, right=True, front=320, skirt='green', jamb='steel')
    wall_pipe(-10, 650, 2.02, .05)
    wall_pipe(-10, 650, 1.88, .028, 'brass')
    for x in (58, 206, 590):
        X = P(x, 64).x
        pipe([(X, -.12, 0), (X, -.12, 2.02)], .04, 'steel')
    for i in range(4):  # knife switches on slate, one for each breaker
        X = P(246 + i * 44, 64).x

        def board():
            box((X, -.03, 1.1), (.78, .06, 1.1), M['teal'], .012)
            box((X, -.07, 1.16), (.56, .03, .8), M.setdefault('slate', mat('slate', '#1b1d1e', .5, var=.2)), .006)
            for z in (.94, 1.36):
                for s in (-1, 1):
                    box((X + s * .12, -.1, z), (.06, .05, .09), M['brass'], .004)
        group(board)

        def knife(on):
            d = 1 if on else -1
            for s in (-1, 1):
                box((X + s * .12, -.14, 1.15 + d * .16), (.03, .025, .4), M['brass'], .003, (d * .12, 0, 0))
            turned((X - .17, -.17, 1.15 + d * .34), (X + .17, -.17, 1.15 + d * .34), [(0, .03), (.5, .036), (1, .03)], M['red' if not on else 'green'], 12)
        off = group(lambda: knife(False))
        state('k%d' % i, lambda: knife(True), hide=off)
        lathe((X + .27, -.06, 1.56), [(0, 0), (.035, 0), (.03, .03), (0, .04)], M['red'], 12, (math.radians(90), 0, 0))
    X = P(470, 64).x  # blackboard
    box((X, -.04, 1.2), (2.5, .06, 1.36), M['oakh'], .015)
    box((X, -.07, 1.2), (2.3, .03, 1.16), mat('board', '#16201d', .8, var=.35, scale=2.5, spec=.1), .003)
    box((X, -.12, .5), (2.4, .12, .03), M['oakh'], .004)
    for a, c in ((-.5, '#b9b5a8'), (-.2, '#b9b5a8'), (.3, '#8c5a4a')):
        turned((X + a, -.13, .53), (X + a + .1, -.13, .53), [(0, .012), (1, .012)], mat('chk', c, 1), 8)
    GL = glass('glass', '#a9bfb8')
    GA = [mat('liq%d' % i, c, .1, var=.05, spec=.6) for i, c in enumerate(('#52705f', '#7a4a22', '#48606e', '#5f6a30'))]

    def bench():
        x, y, z = desk(290, 170, 110, 50, 'steel', None, .86, 2)
        box((x + .62, y + .12, z + .06), (.62, .1, .03), M['pineh'], .004)
        box((x + .62, y + .12, z + .18), (.62, .1, .03), M['pineh'], .004)
        for i in range(5):
            turned((x + .38 + i * .12, y + .12, z + .02), (x + .38 + i * .12, y + .12, z + .3), [(0, .02), (.6, .022), (1, .022)], GA[i % 4], 12)
        lathe((x - .2, y - .04, z), [(0, 0), (.15, 0), (.155, .02), (.155, .34), (.17, .35), (.16, .35), (.145, .33), (.145, .02), (0, .02)], GL, 30)  # the beaker
        turned((x - .55, y + .16, z), (x - .55, y + .16, z + .7), [(0, .012), (1, .01)], M['iron'], 10)  # retort stand
        box((x - .5, y + .12, z + .01), (.26, .2, .02), M['iron'], .004)
        tube([(x - .55, y + .16, z + .5), (x - .4, y + .06, z + .5)], .01, M['iron'])
        flask(x - .36, y + .04, z + .36, 1.3, GA[0])
        papers_at(x - .95, y - .06, z, .2)
    solid(220, bench)

    def sink():
        x0, x1, y0, y1 = fit(410, 176, 36, 40, .84)
        cx, cy = (x0 + x1) / 2, (y0 + y1) / 2
        W, D_ = x1 - x0, y1 - y0
        box((cx, cy, .4), (W - .1, D_ - .1, .8), M['enamel'], .02)
        for a, b, c, d in ((cx, y0 + .05, W, .1), (cx, y1 - .05, W, .1), (x0 + .05, cy, .1, D_), (x1 - .05, cy, .1, D_)):
            box((a, b, .78), (c, d, .2), M['enamel'], .02)
        box((cx, cy, .815), (W - .18, D_ - .18, .01), mat('rustring', '#4a3a2a', .5, var=.5, scale=5), 0)
        lathe((cx, cy, .82), [(0, 0), (.04, 0), (.04, .004), (0, .004)], M['soot'], 14)
        pipe([(cx, y1 - .02, .6), (cx, y1 - .02, 1.16), (cx, y1 - .22, 1.16), (cx, y1 - .22, 1.06)], .02, 'brass')
        for s in (-1, 1):
            box((cx + s * .14, y1 - .04, 1.0), (.1, .03, .03), M['brass'], .006)
    solid(216, sink)

    def logdesk():
        x, y, z = steel_desk(96, 200, 100, 44)
        book(x, y - .02, z + .006, .05, '#223038', .23, .31, open_=True)
        lathe((x + .7, y + .08, z), [(0, 0), (.05, 0), (.05, .12), (.04, .12), (0, .02)], M['ceramic'], 16)
        lathe((x - .75, y + .1, z), [(0, 0), (.12, 0), (.12, .02), (.02, .03), (.02, .28), (0, .28)], M['green'], 20)
        lathe((x - .75, y + .0, z + .3), [(.14, -.05), (.1, .03), (0, .05)], M['green'], 20, (.5, 0, 0))
    solid(244, logdesk)
    for n, c, (x, y) in (('A', '#8f2c26', (78, 54)), ('B', '#7d93a6', (508, 326)), ('C', '#94802a', (208, 54))):  # the three reagents; the game moves them
        p, z0 = P(x, max(y, 64)), 0
        if y < 64:
            p.y, z0 = -.16, wallz(y) + .16
            box((p.x, -.16, z0 - .02), (.62, .32, .04), M['oakh'], .006)
            for s in (-.22, .22):
                box((p.x + s, -.1, z0 - .11), (.03, .2, .14), M['iron'], .004)
        g = mat('reag' + n, c, .12, var=.12, scale=5, spec=.8, coat=.5)

        def one():
            z = z0
            lathe((p.x, p.y, z), [(0, 0), (.17, 0), (.18, .02), (.18, .4), (.14, .5), (.055, .56), (.05, .7), (.075, .71), (.075, .75), (0, .75)], g, 26)
            lathe((p.x, p.y, z + .74), [(0, 0), (.05, 0), (.06, .09), (0, .1)], M['pine'], 14)
            vs = [(p.x + .183 * math.sin(a), p.y - .183 * math.cos(a), z + h) for h in (.12, .36) for a in [(i / 10 - .5) * 1.7 for i in range(11)]]
            obj('label', vs, grid_faces(10, 1), M['paper'], True)
        sprite('b' + n, one)
    skein([(320, 66), (322, 90), (300, 118), (298, 146), (312, 172)])
    drain(472, 250)
    papers((152, 258, .3), (212, 290, .9), (98, 310, -.3), (172, 308, .1))
    p = P(440, 268, .003)
    obj('spill', [p + Vector((.4 * math.cos(a) * (1 + .25 * math.sin(a * 3)), .24 * math.sin(a) * (1 + .2 * math.cos(a * 5)), 0)) for a in [i * math.tau / 40 for i in range(40)]], [tuple(range(40))], mat('spill', '#232c16', .1, var=.2, spec=.7))
    night('#3a4644', 1.4)
    lamp(320, 150, 2.7, '#c6dcd2', 44)
    light(lambda: area(P(634, 200, .8), .7, '#8f9ca6', 12, P(540, 214)))


def papers_at(x, y, z, a):
    c, T = Vector((x, y, z + .004)), Matrix.Rotation(a, 3, 'Z')
    obj('p', [T @ Vector((u, v, 0)) + c for u, v in ((-.1, -.14), (.1, -.14), (.1, .14), (-.1, .14))], [(0, 1, 2, 3)], M['paper'])
    for k in range(6):
        tube([T @ Vector((t, .1 - k * .035, .003)) + c for t in (-.07, .06)], .002, M['ink'], res=1)


def cabinet(x, y, a=0, w=.5, h=1.3, n=4, open_=None, m='green'):
    """a filing cabinet. x, y world metres (middle of its back)"""
    def fn():
        box((0, -.3, h / 2), (w, .6, h), M[m], .01)
        for i in range(n):
            z, out = (i + .5) * (h - .06) / n + .03, .34 if i == open_ else 0
            box((0, -.61 - out, z), (w - .05, .02, (h - .06) / n - .025), M[m], .006)
            if out:
                box((0, -.45 - out / 2 - .1, z - .02), (w - .08, out + .1, (h - .06) / n - .08), M['soot'], .002)
                for k in range(9):
                    box((0, -.6 - out + .03 + k * .034, z + .03), (w - .1, .006, (h - .06) / n - .06), M['paper'], 0, (R.uniform(-.12, .12), 0, 0))
            box((0, -.63 - out, z + .02), (.12, .02, .05), M['brass'], .003)
            box((0, -.65 - out, z - .05), (.12, .03, .016), M['brass'], .004)
    return placed(fn, x, y, 0, a)


def records():
    floor('boards', '#423a2c', w=.24, across=True, stain=.6)
    wall('plaster', '#5c5847')
    dado(32, 608, .5, 'painted')
    cutaway(left=True, skirt='painted')
    for k in range(4):  # the four photographs the files describe
        X = P(138 + k * 100, 64).x
        box((X, -.014, 1.1), (1.36, .012, 1.84), M['linen'], .003)
        pm = picture('ph%d' % k, os.path.join(TEX, 'portrait%d_1.png' % (6 + k)), .35, .0, .4)
        obj('photo', [(X + a, -.0215, b) for a, b in ((-.6, .42), (.6, .42), (.6, 1.94), (-.6, 1.94))], [(0, 1, 2, 3)], pm, uvs=[(0, 0), (1, 0), (1, 1), (0, 1)])
        lathe((X, -.02, 1.98), [(0, 0), (.02, 0), (.02, .01), (0, .016)], M['brass'], 10, (math.radians(90), 0, 0))
    for i, x in enumerate((524, 546, 568, 590)):
        cabinet(P(x, 64).x, -.02, 0, .52, 1.3, 4, 1 if i == 2 else None)
    for i, y in enumerate((118, 138, 250, 270)):
        p = P(606, y)
        cabinet(p.x, p.y, math.radians(-90), .6, .95, 3, 2 if i == 2 else None)

    def d():
        x, y, z = desk(96, 200, 100, 44, 'oak', None)
        for i, a in enumerate((-.1, .06, .12)):
            X = x - .75 + i * .7
            box((X, y - .02, z + .012), (.44, .32, .014), M.setdefault('manila', mat('manila', '#75603c', .9, var=.15)), .002, (0, 0, a))
            papers_at(X + .02, y - .03, z + .022, a + math.radians(90))
    solid(244, d)
    for i in range(22):  # somebody went through all of it
        papers((R.uniform(250, 570), R.choice((R.uniform(90, 130), R.uniform(220, 330))), R.uniform(0, 6)))
    p = P(400, 268)
    for i in range(5):
        box((p.x + R.uniform(-.5, .5), p.y + R.uniform(-.2, .2), .012 + i * .01), (.44, .32, .012), M['manila'], .002, (0, 0, R.uniform(0, 3)))

    def label():
        q = P(515, 309)
        box((q.x, q.y, .016), (.56, .24, .014), M['linen'], .003, (0, 0, -.06))
        box((q.x, q.y + .07, .025), (.54, .06, .004), M['red'], 0, (0, 0, -.06))
    state('tape', label)
    night('#45443a', 1.9)
    lamp(300, 120, 2.8, '#d8cfa8', 60)


def patient():
    S = M['linen']
    lo, st = (-1.1, -.32, -.1), .02
    g = grid(lo, (1.1, .32, .42), st)
    X, Y, Z = g
    b = smin(capsule(g, (-.62, 0, .1), (.1, 0, .1), .16, .15), capsule([X, np.abs(Y), Z], (.1, .08, .09), (.92, .07, .09), .09, .06), .08)
    b = smin(b, ellipsoid(g, (.97, 0, .16), (.06, .12, .1)), .04) + .006 * np.sin(X * 26 + Y * 9) * (Z > .05)
    o = sculpt('sheeted', b, lo, st, S)
    hd = sculpt('head', smin(ellipsoid(g, (-.9, 0, .12), (.12, .085, .09)), ellipsoid(g, (-.88, 0, .21), (.02, .016, .02)), .02), lo, st, mat('pallor', '#8f8474', .5, var=.08))
    hr = sculpt('hair', np.maximum(ellipsoid(g, (-.93, 0, .11), (.125, .1, .1)), X + .93), lo, st, mat('dkhair', '#17100c', .7, var=.3))
    arm = tube([(-.45, -.17, .08), (-.3, -.3, -.02), (-.22, -.33, -.22)], .035, bpy.data.materials['pallor'], [1.2, .9, .7])
    for q in (o, hd, hr, arm):
        q.location = Vector(q.location) + Vector((0, .62, .62))


def observe():
    floor('concrete', '#474c4e')
    a, b, z0, z1 = 200, 440, wallz(56), wallz(9)
    for x0, x1, p, q in ((-20, a, 0, ZT), (b, 660, 0, ZT), (a, b, 0, z0), (a, b, z1, ZT)):
        wall('tile', '#55646a', x0, x1, p, q) if p == 0 and q == ZT else wall('plaster', '#50585a', x0, x1, p, q)
    cutaway(right=True, skirt='teal', jamb='steel')
    xa, xb = P(a, 64).x, P(b, 64).x
    for x, w in ((xa, .1), (xb, .1)):
        box((x, -.03, (z0 + z1) / 2), (w, .14, z1 - z0 + .1), M['steel'], .015)
    for z in (z0, z1):
        box((0, -.03, z), (xb - xa + .1, .14, .1), M['steel'], .015)
    for i in range(1, 4):
        x = xa + (xb - xa) * i / 4
        box((x, -.0, (z0 + z1) / 2), (.03, .04, z1 - z0), M['steel'], .004)
    # the room behind the glass
    T_ = tinted(mat('wt2', '#6d7b7d', .3, var=.1, spec=.5, dirt='#10120f'), .4, .9)
    cells('bwall', courses(xa - .6, xb + .6, -.1, 3, .2, .2, .01, 0, 0, 0, lambda: grey(.8, 1.1)), lambda u, v, h: Vector((u, 1.9 - h, v)), T_, .006, .004)
    slab(a - 30, b + 30, 9, 64, -.1, .0, M['concrete'] if 'concrete' in M else M['stone'], 0)
    for x in (xa - .02, xb + .02):
        box((x, 1.0, 1.4), (.06, 1.9, 3), M['stone'], 0)
    F = M['steel']
    box((0, .62, .5), (2.5, .72, .05), F, .01)
    box((0, .62, .57), (2.4, .66, .1), M['linen'], .03)
    for x in (-1.2, 1.2):
        for y in (.3, .94):
            tube([(x, y, 0), (x, y, .95 if x < 0 else .72)], .02, F)
        tube([(x, .3, .9 if x < 0 else .7), (x, .94, .9 if x < 0 else .7)], .02, F)
    for x in (-.5, .3):
        box((x, .62, .625), (.09, .78, .012), M['leather'], .003)
    tube([(1.7, 1.2, 0), (1.7, 1.2, 1.9)], .016, F)  # a drip stand
    lathe((1.7, 1.12, 1.5), [(0, 0), (.06, .02), (.06, .26), (.02, .3), (0, .3)], mat('drip', '#6a7c74', .1, spec=.7), 14)
    who = group(patient)
    state('empty', hide=who, rect=(206, 8, 228, 50))

    def locker():
        x0, x1, y0, y1 = fit(70, 150, 60, 56, 1.15)
        cx, cy = (x0 + x1) / 2, (y0 + y1) / 2
        box((cx, cy, .57), (x1 - x0, y1 - y0, 1.14), M['teal'], .016)
        box((cx, y0 - .012, .56), (x1 - x0 - .12, .03, .98), M['steel'], .012)
        for i in range(3):
            lathe((cx - .42 + i * .42, y0 + .42, 1.14), [(0, 0), (.18, 0), (.18, .03), (.05, .035), (.05, .05), (0, .05)], M['rubber'], 26)
            lathe((cx - .42 + i * .42, y0 + .42, 1.175), [(.06, 0), (.15, 0), (.15, .006), (.06, .006)], M['leather'], 26)
        box((cx, y0 - .04, .66), (.44, .04, .3), M['iron'], .01)
        box((cx, y0 - .064, .73), (.32, .01, .09), M['brass'], .004)
        for i in range(4):
            lathe((cx - .12 + i * .08, y0 - .06, .59), [(.022, 0), (.02, .014), (0, .016)], M['enamel'], 10, (math.radians(90), 0, 0))
    solid(206, locker)
    c = P(320, 62)
    Y = mat('tape', '#77602a', .9, var=.35, scale=14)
    for i in range(15):  # worn tape: do not stand closer
        t = math.pi * (1.04 + .92 * (i + .5) / 15)
        if i in (4, 11):
            continue
        o = box((c.x + 4.3 * math.cos(t), c.y + 4.2 * math.sin(t), .004), (.62, .07, .003), Y, 0, (0, 0, t + math.pi / 2))
    skein([(172, 66), (178, 78), (200, 84), (232, 76), (240, 66)])
    p = P(330, 120)
    box((p.x + .02, p.y, .45), (.42, .4, .04), M['walnut'], .01)
    for x in (-.17, .2):
        for y in (-.16, .16):
            box((p.x + x, p.y + y, .22), (.035, .035, .44), M['walnut'], .004)
    papers((502, 218, .3), (512, 226, 1.4), (444, 308, -.4), (500, 324, .1), (516, 322, .8))
    drain(300, 300)
    night('#39444a', 1.5)
    light(lambda: area((0, 1.0, 2.6), 1.3, '#bfe0e0', 85, (0, .7, .4)))
    light(lambda: area((0, .2, 1.3), 1.6, '#9cc6cc', 34, P(320, 190)))


def wheel(x, y, z, r, m='red', tilt=.35):
    """a hand wheel facing us"""
    def fn():
        n = 40
        tube([(r * math.cos(i * math.tau / n), 0, r * math.sin(i * math.tau / n)) for i in range(n)], .026, M[m], cyclic=True, res=2)
        for i in range(5):
            a = i * math.tau / 5 + .3
            tube([(0, 0, 0), (r * math.cos(a), 0, r * math.sin(a))], .016, M[m], res=1)
        lathe((0, .02, 0), [(0, 0), (.05, 0), (.04, .05), (0, .06)], M['brass'], 14, (math.radians(90), 0, 0))
    p = placed(fn, x, y, z)
    p.rotation_euler = (tilt, 0, 0)


def tanks():
    floor('plates')
    wall('brick', '#42302a')
    cutaway(right=True, front=320, skirt='iron', jamb='steel')
    wall_pipe(-10, 650, 2.14, .07, 'rust')
    GT = mat('gtube', '#0a1012', .08, var=.1, spec=.8)
    for k in range(4):
        x = P(140 + k * 100, 64).x
        box((x, -.06, 1.06), (1.46, .12, 1.78), M['dull'], .02)
        box((x, -.12, 1.06), (1.24, .04, 1.56), M['iron'], .012)
        for a in (-.64, .64):
            for b in (.26, 1.86):
                lathe((x + a, -.12, b), [(.03, 0), (.02, .02), (0, .024)], M['brass'], 8, (math.radians(90), 0, 0))
        turned((x, -.17, .36), (x, -.17, 1.8), [(0, .2), (.02, .24), (.98, .24), (1, .2)], GT, 26)
        for z in (.34, 1.8):
            turned((x, -.17, z - .05), (x, -.17, z + .05), [(0, .27), (1, .27)], M['brass'], 26)
        for i in range(11):
            box((x + .4, -.145, .42 + i * .131), (.2 if i % 5 == 0 else .1, .01, .014), M['enamel'], 0)
        box((x - .42, -.15, .42 + 5 * .131), (.16, .02, .05), M['red'], .004)
        pipe([(x, -.17, 1.86), (x, -.17, 2.14)], .05, 'rust')
    X = P(552, 64).x
    box((X, -.02, 1.1), (1.56, .025, 1.5), M['enamel'], .02)
    for a, b, c, d in ((0, .7, 1.46, .05), (0, -.7, 1.46, .05), (-.71, 0, .05, 1.44), (.71, 0, .05, 1.44)):
        box((X + a, -.035, 1.1 + b), (c, .01, d), M['red'], .002)
    for i in range(4):
        def valve():
            p = P(142 + i * 100, 178)
            pipe([(p.x, p.y, 0), (p.x, p.y, .5)], .07, 'rust')
            box((p.x, p.y, .04), (.4, .34, .08), M['iron'], .01)
            turned((p.x, p.y, .46), (p.x, p.y, .62), [(0, .1), (.5, .12), (1, .08)], M['dull'], 16)
            tube([(p.x, p.y, .55), (p.x, p.y - .14, .64)], .025, M['iron'])
            wheel(p.x, p.y - .15, .65, .3, 'red', -.5)
            box((p.x, p.y - .17, .12), (.44, .02, .32), M['enamel'], .004, (-.3, 0, 0))
        solid(184, valve)
        a = P(142 + i * 100, 170)
        slab(142 + i * 100 - 4, 142 + i * 100 + 4, 64, 170, -.01, .012, M['iron'], .003)

    def lever(up):
        p = P(320, 270)
        box((p.x, p.y + .1, .2), (.96, .5, .4), M['teal'], .016)
        box((p.x, p.y + .1, .405), (.5, .12, .012), M['soot'], 0)
        box((p.x, p.y - .155, .18), (.5, .014, .16), M['enamel'], .003)
        s = .34 if up else -.34
        tube([(p.x, p.y + .1, .38), (p.x + s, p.y + .1, .86)], .022, M['steel'])
        lathe((p.x + s, p.y + .1, .86), [(0, -.05), (.05, -.03), (.06, .01), (.04, .045), (0, .055)], M['red'], 16)
    down = solid(280, lambda: lever(False))
    state('vent', lambda: lever(True), hide=down)
    W_ = mat('wet', '#0f1413', .04, var=.1, spec=.9)
    for x, y, a, b in ((232, 246, .7, .3), (430, 262, .9, .34), (520, 136, .5, .2), (120, 304, .6, .26)):
        p = P(x, y, .004)
        obj('puddle', [p + Vector((a * math.cos(t) * (1 + .2 * math.sin(t * 3 + x)), b * math.sin(t) * (1 + .2 * math.cos(t * 4 + y)), 0)) for t in [i * math.tau / 44 for i in range(44)]], [tuple(range(44))], W_)
    for x, y in ((70, 96), (70, 128)):
        p = P(x, y)
        lathe((p.x - .2, p.y, 0), [(0, 0), (.2, 0), (.2, 1.1), (.15, 1.24), (.06, 1.3), (.06, 1.42), (0, 1.42)], M['teal' if y < 100 else 'rust'], 26)
    night('#40413c', 1.7)
    lamp(320, 130, 2.8, '#d8cfae', 66)
    light(lambda: area(P(634, 200, .8), .7, '#8f9ca6', 12, P(540, 214)))


def contain():
    floor('concrete', '#4a463e')
    wall('padded')
    cutaway(left=True, skirt='steel', jamb='steel')
    solid(140, lambda: bed(80, 100, 90, 40, 'steel', 'cloth', .5, straps=True))

    def d():
        x, y, z = steel_desk(250, 190, 100, 44)
        book(x - .05, y - .02, z + .006, .0, '#4a1c18', .23, .31, open_=True)
        lathe((x + .62, y + .06, z), [(0, 0), (.14, 0), (.14, .04), (.1, .06), (0, .06)], M['rubber'], 24)
        lathe((x + .62, y + .06, z + .06), [(0, 0), (.08, 0), (.08, .004), (0, .004)], M['enamel'], 24)
    solid(234, d)
    X = P(352, 64).x  # something counted the days
    for i in range(14):
        a = X + (i % 7) * .09 + (i // 7) * .02
        z = 1.5 - (i // 7) * .5
        tube([(a, -.085, z), (a + R.uniform(-.02, .02), -.085, z - .3)], .007, M['soot'], res=1)
    skein([(392, 152), (402, 146), (420, 160), (436, 170), (448, 168)], .016)
    skein([(462, 262), (474, 258), (488, 274), (500, 286), (512, 286)], .016)
    st = mat('old', '#1c0d0a', .6, var=.5, scale=5)
    p = P(304, 290, .004)
    obj('stain', [p + Vector((.4 * math.cos(a) * (1 + .3 * math.sin(a * 4)), .22 * math.sin(a) * (1 + .3 * math.cos(a * 3)), 0)) for a in [i * math.tau / 40 for i in range(40)]], [tuple(range(40))], st)
    for x, y in ((200, 262), (218, 250)):  # a tray on the floor
        pass
    p = P(540, 110)
    lathe(p, [(0, 0), (.16, 0), (.2, .3), (.21, .31), (.19, .31), (.15, .02), (0, .02)], M['enamel'], 24)
    p = P(150, 290)
    lathe(p, [(0, .004), (.2, .004), (.24, .03), (.22, .03), (.19, .012), (0, .012)], M['steel'], 26)
    papers((426, 240, .1), (390, 266, 1.1))
    drain(480, 210)
    night('#423f38', 1.8)
    lamp(320, 170, 2.8, '#d9cba0', 70)


ROOMS = dict(lab=lab, records=records, observe=observe, tanks=tanks, contain=contain)
