"""Stage 4: the nursery, the attic, the seance room and the playroom."""
from rooms_3 import *


def gap_wall(kind, col, x0, x1, y, **k):
    """a wall with a window opening from row y up"""
    z = wallz(y)
    wall(kind, col, -20, x0, **k)
    wall(kind, col, x1, 660, **k)
    wall(kind, col, x0, x1, 0, z, **k)


def low_shelf(x0, x1, h=1.5, w='painted', n=3, d=.3):
    a, b = P(x0, 64).x, P(x1, 64).x
    V, H = M[w], M[w + 'h']
    box(((a + b) / 2, -.01, h / 2), (b - a, .02, h), M['soot'], 0)
    for i in range(n + 1):
        box((a + (b - a) * i / n, -d / 2, h / 2), (.05, d, h), V, .008)
    zs = [.06 + (h - .1) * i / 3 for i in range(3)]
    for z in zs + [h]:
        box(((a + b) / 2, -d / 2, z), (b - a + (.08 if z == h else 0), d + (.05 if z == h else 0), .035), H, .006)
    return [(a + (b - a) * i / n + .04, a + (b - a) * (i + 1) / n - .04, z + .018) for z in zs for i in range(n)]


def blocks(x, y, z=0, s=.09, n=4):
    for i in range(n):
        box((x + (i % 3) * s * 1.15 + R.uniform(-.01, .01), y + R.uniform(-.03, .03), z + s / 2 + (s if i >= 3 else 0)), (s, s, s), M[('pine', 'painted', 'oxblood', 'teal', 'sand')[(i * 3 + n) % 5]], .008, (0, 0, R.uniform(-.4, .4)))


def teddy(x, y, z=0, s=1, a=0):
    """a worn bear. one eye is a button, the other a cross of thread"""
    F = M.setdefault('fur', mat('fur', '#6d4a2b', .98, var=.3, scale=26, spec=.02, dirt='#1d1108', bump=.7, bscale=150))
    PD = M.setdefault('pad', mat('pad', '#a08058', .95, var=.2, scale=14, spec=.02, dirt='#3a2614'))

    def fn():
        lo, st = (-.24, -.3, -.02), .0075
        g = grid(lo, (.24, .2, .56), st)
        X, Y, Z = g
        m = [np.abs(X), Y, Z]
        b = ellipsoid(g, (0, 0, .15), (.115, .1, .15))
        b = smin(b, ellipsoid(g, (0, -.02, .37), (.105, .095, .095)), .03)
        b = smin(b, ellipsoid(m, (.085, -.0, .455), (.04, .022, .04)), .01)
        b = smin(b, capsule(m, (.1, -.02, .25), (.165, -.07, .13), .038, .04), .015)
        b = smin(b, capsule(m, (.07, -.06, .05), (.13, -.2, .05), .05, .05), .02)
        b = np.maximum(b + .0035 * np.sin(X * 170) * np.sin(Y * 150 + 1) * np.sin(Z * 160), -(Z - .002))
        sculpt('bear', b, lo, st, F)
        sculpt('muzzle', np.minimum(ellipsoid(g, (0, -.105, .345), (.045, .035, .037)), ellipsoid(m, (.135, -.246, .05), (.036, .01, .038))), lo, st, PD)
        sculpt('nose', ellipsoid(g, (0, -.14, .358), (.015, .009, .01)), lo, st, M['ink'])
        lathe((-.04, -.108, .395), [(0, -.006), (.013, -.002), (.013, .004), (0, .008)], M['ink'], 12, (math.radians(90), 0, 0))
        for q in (-1, 1):
            tube([(.026, -.112, .395 - .014 * q), (.054, -.112, .395 + .014 * q)], .003, M['ink'], res=1)
        tube([(0, -.101, .06), (0, -.11, .15), (0, -.09, .24)], .0025, M['ink'], res=2)
        tube([(-.06, -.06, .285), (0, -.09, .28), (.06, -.06, .285)], .012, M['oxblood'])
    return placed(fn, x, y, z, a, s)


def rabbit(x, y, z=0, s=1, a=0):
    F = M.setdefault('wool', mat('wool', '#a39781', .98, var=.2, scale=20, spec=.02, dirt='#4a3d2c', bump=.6, bscale=150))

    def fn():
        lo, st = (-.2, -.26, -.02), .0075
        g = grid(lo, (.2, .22, .68), st)
        X, Y, Z = g
        m = [np.abs(X), Y, Z]
        b = smin(ellipsoid(g, (0, .02, .14), (.105, .11, .14)), ellipsoid(g, (0, -.02, .33), (.08, .085, .08)), .03)
        b = smin(b, capsule(g, (.04, .01, .4), (.075, .05, .6), .028, .022), .012)
        b = smin(b, capsule(g, (-.04, .01, .4), (-.1, .08, .55), .028, .022), .012)
        b = smin(b, capsule(g, (-.1, .08, .55), (-.15, .03, .47), .022, .018), .012)
        b = smin(b, capsule(m, (.07, -.05, .05), (.09, -.19, .035), .045, .035), .02)
        b = smin(b, capsule(m, (.08, -.03, .22), (.075, -.12, .13), .03, .027), .012)
        b = smin(b, ellipsoid(g, (0, .14, .1), (.045, .04, .045)), .01)
        sculpt('rabbit', np.maximum(b, -(Z - .002)), lo, st, F)
        for q in (-.035, .035):
            lathe((q, -.092, .35), [(0, -.006), (.011, 0), (0, .006)], M['ink'], 10, (math.radians(90), 0, 0))
        box((0, -.104, .325), (.016, .008, .008), M['oxblood'], .003)
        tube([(-.06, -.05, .258), (0, -.085, .25), (.06, -.05, .258)], .011, M['teal'])
    return placed(fn, x, y, z, a, s)


def toy_horse(x, y, z=0, s=1, a=0):
    def fn():
        W = M.setdefault('dapple', mat('dapple', '#7d5a38', .45, var=.35, scale=9, spec=.35, dirt='#2a180c'))
        lo, st = (-.14, -.4, 0), .0075
        g = grid(lo, (.14, .34, .6), st)
        X, Y, Z = g
        m = [np.abs(X), Y, Z]
        b = capsule(g, (0, .16, .28), (0, -.1, .29), .085, .08)
        b = smin(b, capsule(g, (0, -.13, .32), (0, -.22, .46), .062, .045), .04)
        b = smin(b, capsule(g, (0, -.22, .47), (0, -.32, .41), .043, .03), .02)
        b = smin(b, ellipsoid(m, (.022, -.2, .52), (.01, .014, .03)), .008)
        for yy, ty in ((-.12, -.15), (.18, .2)):
            b = smin(b, capsule(m, (.05, yy, .25), (.06, ty, .06), .03, .018), .02)
        sculpt('horse', b, lo, st, W)
        sculpt('mane', np.minimum(capsule(g, (0, -.17, .55), (0, -.06, .37), .022, .02), capsule(g, (0, .24, .33), (0, .3, .14), .022, .014)), lo, st, M['ink'])
        sculpt('saddle', np.maximum(capsule(g, (0, .07, .285), (0, -.04, .29), .098, .096), np.maximum(np.abs(Y - .015) - .07, -(Z - .27))), lo, st, M['oxblood'])
        for q in (-1, 1):
            tube([(q * .062, -.3, .03), (q * .062, -.1, .015), (q * .062, .1, .015), (q * .062, .3, .03)], .014, M['green'])
            lathe((q * .038, -.25, .485), [(0, -.006), (.009, 0), (0, .006)], M['ink'], 10, (0, math.radians(90), 0))
        for yy in (-.15, .2):
            box((0, yy, .04), (.15, .03, .02), M['green'], .004)
    return placed(fn, x, y, z, a, s)


def chest(x, y, w, h, col='oak', H=.56, iron='iron'):
    x0, x1, y0, y1 = fit(x, y, w, h, H + .14)
    V, HH, I, cx, cy = M[col], M[col + 'h'], M[iron], (x0 + x1) / 2, (y0 + y1) / 2
    W, D_ = x1 - x0, y1 - y0
    for i in range(3):
        box((cx, y0 + .012, H * (i + .5) / 3), (W, .03, H / 3 - .008), HH, .006)
    box((cx, cy + .02, H / 2), (W - .02, D_ - .04, H - .01), V, .006)
    n, vs = 12, []
    for X in (x0 - .02, x1 + .02):
        for i in range(n + 1):
            a = math.pi * i / n
            vs.append((X, cy - math.cos(a) * (D_ / 2 + .02), H + .02 + .15 * math.sin(a)))
    obj('lid', vs, [(i, i + 1, n + 2 + i, n + 1 + i) for i in range(n)] + [tuple(range(n + 1))[::-1], tuple(range(n + 1, 2 * n + 2))], HH, False)
    for s in (-.72, 0, .72):
        X = cx + s * W / 2
        box((X, y0 - .008, H / 2), (.07, .014, H - .02), I, .003)
        vs = []
        for d in (-.035, .035):
            for i in range(n + 1):
                a = math.pi * i / n
                vs.append((X + d, cy - math.cos(a) * (D_ / 2 + .03), H + .022 + .16 * math.sin(a)))
        obj('band', vs, [(i, i + 1, n + 2 + i, n + 1 + i) for i in range(n)], I, True)
    box((cx, y0 - .02, H - .06), (.15, .03, .19), M['brass'], .008)
    box((cx, y0 - .038, H - .08), (.018, .006, .05), M['ink'], 0)
    return cx, cy, H


def rocking(sway, w='walnut', s=.95):
    """a child's rocking chair, tipped by sway"""
    def fn():
        W = M[w]
        for q in (-1, 1):
            tube([(q * .22, yy, .02 + .16 * (yy / .42) ** 2) for yy in (-.42, -.22, 0, .22, .44)], .018, W, [.7, 1, 1.1, 1, .7])
            turned((q * .22, -.2, .06), (q * .19, -.17, .36), [(0, .013), (.5, .02), (1, .014)], W, 9)
            turned((q * .22, .2, .06), (q * .18, .17, .36), [(0, .013), (.5, .02), (1, .014)], W, 9)
            turned((q * .18, .17, .38), (q * .2, .3, .95), [(0, .016), (.5, .017), (.94, .013), (.97, .02), (1, .004)], W, 9)
            tube([(q * .2, .22, .58), (q * .23, 0, .56), (q * .24, -.2, .55)], .017, W, [.9, 1, 1.1])
            turned((q * .21, -.18, .37), (q * .235, -.18, .55), [(0, .012), (.5, .018), (1, .012)], W, 9)
        box((0, 0, .37), (.46, .42, .035), W, .012)
        for i in range(4):
            turned(((i - 1.5) * .09, .18, .39), ((i - 1.5) * .1, .28, .86), [(0, .007), (.3, .011), (1, .007)], W, 8)
        box((0, .285, .88), (.38, .025, .11), W, .012, (-.22, 0, 0))
        box((0, 0, .4), (.38, .34, .04), M['velvet'], .018)
    q = P(92, 318)
    p = placed(fn, q.x, q.y, 0, 0, s)
    p.rotation_euler = (sway, 0, 0)
    return p


def dollhouse():
    """an open-fronted house; a small girl's map of this one"""
    x0, x1, y0, _ = fit(470, 150, 76, 70, 1.5)
    y1 = y0 + .62
    cx, cy, W, D_, H = (x0 + x1) / 2, (y0 + y1) / 2, x1 - x0 - .1, .6, .98
    A, B, RF = M['painted'], M['paintedh'], M['oxblood']
    box((cx, cy, .05), (W + .1, D_ + .06, .1), M['oakh'], .01)
    for X in (cx - W / 2, cx, cx + W / 2):
        box((X, cy, .1 + H / 2), (.04, D_, H), A, .004)
    for z in (.1, .1 + H / 2, .1 + H):
        box((cx, cy, z), (W + .04, D_, .035), B, .004)
    box((cx, y1, .1 + H / 2), (W, .02, H), A, 0)
    for (i, j), c in {(0, 1): '#4d5a5c', (1, 1): '#5a3d3c', (0, 0): '#55513c', (1, 0): '#4a3f52'}.items():
        box((cx + (i - .5) * W / 2, y1 - .016, .1 + (j + .5) * H / 2), (W / 2 - .05, .008, H / 2 - .04), mat('room%d%d' % (i, j), c, .95, var=.2, scale=8), 0)
    zt, l, r = .12 + H / 2, cx - W / 4, cx + W / 4
    box((l, cy, zt + .06), (.4, .22, .07), M['linen'], .02)  # upstairs a bed, and somebody small in a chair
    box((l - .2, cy, zt + .12), (.02, .24, .22), M['walnut'], .004)
    box((r - .1, cy, zt + .07), (.14, .14, .13), M['walnut'], .006)
    lathe((r - .1, cy - .02, zt + .13), [(0, 0), (.05, 0), (.03, .09), (.025, .11), (.034, .14), (.03, .18), (0, .195)], M['ceramic'], 12)
    box((l, cy, .28), (.34, .22, .016), M['walnut'], .003)  # below a table, and a tiny door left ajar
    for q in (-.14, .14):
        box((l + q, cy, .2), (.02, .16, .16), M['walnut'], 0)
    box((r + .13, y1 - .03, .3), (.17, .01, .34), M['soot'], 0)
    box((r + .19, y1 - .08, .3), (.02, .13, .34), M['door'], .003)
    box((r - .22, y1 - .024, .34), (.13, .006, .15), glow('tiny', '#ffb868', 1.4), 0)
    zr = .1 + H + .02
    for s in (-1, 1):  # roof, in slates
        for k in range(6):
            t = (k + .5) / 6
            for i in range(9):
                yy = y0 - .04 + (D_ + .08) * (i + .5) / 9
                box((cx + s * (W / 2 + .08) * (1 - t), yy, zr + .44 * t + .012), ((W / 2 + .08) / 6 * 1.35, (D_ + .08) / 9 - .006, .014), RF, .002, (0, s * .44, R.uniform(-.02, .02)))
    obj('gable', [(cx - W / 2, y0 + .02, zr), (cx + W / 2, y0 + .02, zr), (cx, y0 + .02, zr + .42)], [(0, 1, 2)], A)
    lathe((cx, y0 + .012, zr + .17), [(0, 0), (.07, 0), (.07, .014), (0, .014)], M['soot'], 20, (math.radians(90), 0, 0))
    box((cx + .46, cy + .1, zr + .36), (.14, .14, .4), M['stone'], .01)


def crib():
    bed(80, 66, 70, 44, 'painted', 'velvet', .5, rail=True)
    y = P(0, 110).y + .03
    for i in range(11):
        x = P(84 + i * 6.2, 0).x
        turned((x, y, .06), (x, y, .74), [(0, .011), (.5, .016), (1, .011)], M['painted'], 8)
    box((P(115, 0).x, y, .75), (1.72, .045, .035), M['paintedh'], .01)


def music_box():
    x0, x1, y0, y1 = fit(300, 100, 56, 34, .62)
    cx, cy, W = (x0 + x1) / 2, (y0 + y1) / 2, .74
    legs4(x0 + .1, x1 - .1, y0 + .06, y1 - .06, .6, M['walnut'], .03, True)
    box((cx, cy, .61), (x1 - x0, y1 - y0, .04), M['walnuth'], .012)
    box((cx, cy, .72), (W, .3, .18), M['oakh'], .012)
    box((cx, cy, .812), (W - .08, .24, .006), M['velvet'], 0)
    turned((cx - .24, cy, .83), (cx + .12, cy, .83), [(0, .045), (1, .045)], M['brass'], 20)
    box((cx, cy + .17, .98), (W, .03, .34), M['oakh'], .01, (-.22, 0, 0))
    box((cx, cy + .148, .98), (W - .12, .008, .24), M['teal'], .002, (-.22, 0, 0))
    tube([(cx + W / 2, cy, .74), (cx + W / 2 + .08, cy, .74), (cx + W / 2 + .08, cy, .82), (cx + W / 2 + .14, cy, .82)], .012, M['brass'])
    g = M['ceramic']  # a dancer on one leg
    lathe((cx + .25, cy, .815), [(.035, 0), (.035, .01), (.006, .014), (.006, .12), (.07, .13), (.02, .18), (.018, .22), (.01, .235), (.022, .255), (.02, .285), (0, .3)], g, 18)
    for q in (-1, 1):
        tube([(cx + .25 + q * .015, cy, 1.03), (cx + .25 + q * .06, cy, 1.08), (cx + .25 + q * .01, cy, 1.14)], .006, g)


def nursery():
    floor('boards', '#5a4634', w=.24, across=True, stain=.5)
    wall('paper', '#c8a09c')
    dado(32, 608, .5, 'painted')
    moulding(32, 608, 64, [(0, 0), (.03, 0), (.05, .03), (.05, .05), (0, .06)], M['paintedh'], 2.2)
    cutaway(left=True, right=True, front=320, skirt='painted', jamb='painted')

    def shut_l():
        slab(-4, 32, 166, 234, -.1, LOW, M['cut'], .012)
        slab(30.5, 32, 166, 234, 0, LOW + .004, M['painted'], .004)

    def shut_r():
        slab(606, 616, 170, 230, 0, LOW + .16, M['paintedh'], .008)
        p = P(605, 218)
        lathe((p.x, p.y, LOW + .06), [(0, 0), (.03, 0), (.035, .02), (0, .05)], M['brass'], 14, (0, math.radians(-90), 0))
    state('west', hide=group(shut_l))
    state('east', hide=group(shut_r))
    for i in range(4):  # four sheets of paper: the game draws on them
        def sheet():
            box((0, -.012, 0), (.72, .004, 1.44), M['paper'], .001)
            for s in (-1, 1):
                lathe((s * .32, -.016, .68), [(0, 0), (.014, 0), (0, .012)], M['brass'], 8, (math.radians(90), 0, 0))
        placed(sheet, P(218 + i * 31, 64).x, 0, 1.13).rotation_euler = (0, (.05, -.03, .04, -.05)[i], 0)
    for p, q, z in low_shelf(400, 520, 1.5):
        if R.random() < .72:
            shelf_of_books(p, p + (q - p) * R.uniform(.5, .95), -.03, z, .2, .34, .12)
    X = P(400, 64).x
    blocks(X + 1.2, -.16, 1.52, .1, 4)
    teddy(X + 2.4, -.12, 1.52, .62, -.2)
    lathe((X + .5, -.16, 1.52), [(0, 0), (.09, 0), (.1, .02), (.02, .05), (.12, .17), (.13, .2), (0, .3)], M['green'], 24)
    solid(110, crib)
    solid(330, lambda: chest(480, 290, 70, 40, 'pine', .5))
    blocks(P(462, 326).x, P(462, 326).y, 0, .12, 3)
    lathe((P(566, 300).x, P(566, 300).y, .12), [(.12 * math.sin(i * math.pi / 12), -.12 * math.cos(i * math.pi / 12)) for i in range(13)], M['oxblood'], 24)
    rug(224, 436, 142, 262, 'rug_nur', rot=0)
    obj('hole', [P(225, 245, .04), P(259, 264.5, .04), P(224, 264.5, .04)], [(2, 1, 0)], M['soot'])  # the corner somebody keeps turning back
    n, vs = 10, []
    for i in range(n + 1):
        t = i / n
        p = P(225 + 34 * t, 245 + 19 * t, .035)
        for j in range(5):
            d = j / 4
            w = math.sin(math.pi * min(1, t * .9 + .06)) * .52
            vs.append((p.x + d * w * .55, p.y + d * w * .75, .045 + .07 * math.sin(d * 2.6)))
    obj('flap', vs, [(i * 5 + j, i * 5 + j + 1, i * 5 + j + 6, i * 5 + j + 5) for i in range(n) for j in range(4)], mat('rugback', '#57482f', .98, var=.3, scale=20, spec=.02), True).modifiers.new('s', 'SOLIDIFY').thickness = .012
    solid(134, music_box)
    solid(220, dollhouse)
    D = []

    def dsk():
        x, y, z = desk(96, 230, 84, 44, 'pine', None, .58, 1)
        papers_at(x - .55, y, z, .15)
        lathe((x + .62, y + .06, z), [(0, 0), (.06, 0), (.065, .13), (.058, .13), (.05, .01), (0, .01)], M['teal'], 16)
        for i, c in enumerate(('oxblood', 'green', 'brass', 'teal', 'sand')):
            a = i * 1.25
            turned((x + .62, y + .06, z + .02), (x + .62 + .05 * math.cos(a), y + .06 + .05 * math.sin(a), z + .22), [(0, .008), (.9, .008), (1, .002)], M[c], 6)
        D.append((x, y, z))
    solid(274, dsk)

    def sixth():
        x, y, z = D[0]
        box((x + .08, y - .01, z + .006), (.6, .36, .004), M['paper'], 0, (0, 0, -.08))
        for i in range(6):
            X, m, s = x - .13 + i * .085, M['ink'] if i == 5 else M['oxblood'], 1.5 if i == 5 else 1
            lathe((X, y + .04 * s, z + .011), [(0, 0), (.018, 0), (0, .002)], m, 10)
            tube([(X, y + .03, z + .011), (X, y - .06 * s, z + .011)], .006 * s, m, res=1)
    state('six', sixth)
    sprite('teddy', lambda: teddy(P(442, 274).x, P(442, 274).y, 0, 1.3, .12))
    for i, a in enumerate((-.16, -.08, 0, .08, .16)):
        sprite('rock%d' % i, lambda: rocking(a))
    night('#464552', 2.4)
    light(lambda: area(P(320, 150, 2.8), 1.6, '#b5a4ae', 85, P(320, 200)))
    light(lambda: area(P(300, 366, .8), .7, '#a3906c', 9, P(320, 290)))


def moon(x, power=620):
    """moonlight through a window at x, falling into the room"""
    light(lambda: area((P(x, 0).x - .5, 3.2, 5.0), .5, '#a9bcd8', power, (P(x, 0).x + .4, -3.2, 0)))


def sheeted(x, y, w, d, h, bumps=((0, 0, 1),)):
    """furniture under a dust sheet. x, y world metres"""
    nx, ny, vs = 44, 34, []
    for j in range(ny + 1):
        for i in range(nx + 1):
            u, v = (i / nx * 2 - 1) * 1.16, (j / ny * 2 - 1) * 1.16
            ox, oy = max(0, abs(u) - 1), max(0, abs(v) - 1)
            o = min(1, max(ox, oy) / .16)
            top = max(h * k * math.exp(-((u - a) ** 2 + (v - b) ** 2) * 1.5) for a, b, k in bumps)
            top = max(top, h * .62) + .012 * math.sin(u * 7 + v * 3)
            f = .03 * math.sin(math.atan2(v, u) * 15) * o
            U, V = max(-1, min(1, u)) + (ox > 0) * math.copysign(.04 + f, u), max(-1, min(1, v)) + (oy > 0) * math.copysign(.04 + f, v)
            vs.append((x + U * w / 2, y + V * d / 2, max(.01, top * (1 - o))))
    return obj('sheet', vs, grid_faces(nx, ny), M['linen'], True)


def attic():
    floor('boards', '#46362a', w=.34, across=True, stain=.65)
    gap_wall('planks', '#453428', 172, 220, 52)
    cutaway(left=True, skirt='pine', jamb='pine')
    window(172, 220, 52, bars=2)
    for x in (70, 296, 452, 586):  # the bones of the roof
        X = P(x, 64).x
        box((X, -.1, 1.5), (.2, .2, 3), M['pine'], .02)
        tube([(X, -.1, 1.7), (X, -.75, 2.45)], .07, M['pine'])
    for x, y, w, d, h, b in ((100, 84, 1.5, .8, 1.15, ((0, .5, 1), (0, -.4, .6))), (560, 92, 1.7, .9, .9, ((-.5, 0, 1), (.5, .2, .8)))):
        p = P(x, y)
        sheeted(p.x, p.y, w, d, h, b)
    p = P(504, 84)
    for i in range(2):
        crate(p.x - .2 + .03 * i, p.y + .1, i * .36, .36, .1 * i - .1)
    for i in range(3):
        box((P(262, 64).x + i * .1, -.2 - i * .05, .5), (.7, .03, .95), M['gilt' if i == 1 else 'walnut'], .012, (-.16, 0, .02 * i))
    p = P(384, 78)  # a dressmaker's dummy, without a head
    lathe((p.x, p.y, 0), [(0, 0), (.16, 0), (.16, .03), (.03, .05), (.03, .7), (.1, .74), (.15, .86), (.14, 1.05), (.12, 1.16), (.05, 1.25), (0, 1.26)], M['cloth'], 20)
    solid(144, lambda: chest(400, 100, 60, 44, 'oak', .56))
    for i, (x, f) in enumerate(((250, teddy), (310, rabbit), (370, toy_horse))):
        q = P(x + 22, 222)

        def table():
            lathe((q.x, q.y, 0), [(0, 0), (.3, 0), (.3, .05), (.1, .08), (.1, .13), (.5, .14), (.53, .16), (.53, .19), (.5, .205), (0, .205)], M['walnut'], 44)
            for k in range(4):
                a = k * math.pi / 2
                box((q.x + .45 * math.cos(a), q.y + .45 * math.sin(a), .207), (.07, .02, .006), M['brass'], 0, (0, 0, a))
        solid(240, table)
        for d in range(4):  # 0 away from us, 1 right, 2 towards us, 3 left
            def toy():
                a = (math.pi, math.pi / 2, 0, -math.pi / 2)[d]
                f(q.x, q.y, .205, 1.18 if i < 2 else 1.05, a)
                v = Vector((math.sin(a), -math.cos(a), 0))
                b, t = Vector((q.x, q.y, .212)) + v * .4, Vector((-v.y, v.x, 0))
                obj('arrow', [b + v * .1, b + t * .05, b - t * .05], [(0, 1, 2)], M['brass'])
            sprite('t%d%d' % (i, d), toy)

    def scrap():
        c = P(214, 308)
        box((c.x - .06, c.y, .014), (.4, .28, .006), M['paper'], 0, (.04, -.04, .25))
        turned((c.x + .2, c.y - .02, .02), (c.x + .4, c.y + .06, .02), [(0, .006), (.1, .02), (1, .02)], M['teal'], 10)
    state('crayon', scrap)
    papers((98, 250, .6), (498, 190, -.3), (558, 300, 1.1), (150, 150, .2))
    skein([(540, 330), (520, 318), (508, 326), (516, 336), (534, 328)], .014, 'linen')
    night('#3d434c', 1.5)
    moon(196)
    light(lambda: area(P(320, 180, 2.8), 1.2, '#a58f70', 30, P(320, 222)))


SQ = [(310, 160), (372, 190), (352, 246), (268, 246), (248, 190)]


def stool(x, y, cover='velvet'):
    """a low-backed chair drawn up to the table"""
    W, c = M['walnut'], P(x, y + 8)
    a = math.atan2(P(320, 214).y - c.y, P(320, 214).x - c.x) + math.pi / 2

    def fn():
        for q in (-1, 1):
            turned((q * .15, -.15, 0), (q * .14, -.14, .4), [(0, .012), (.2, .02), (1, .022)], W, 9)
            tube([(q * .15, .16, 0), (q * .14, .15, .42), (q * .13, .2, .8)], .016, W)
        box((0, 0, .41), (.38, .36, .04), W, .012)
        lathe((0, 0, .43), [(0, .05), (.1, .048), (.16, .03), (.17, 0)], M[cover], 24)
        box((0, .19, .72), (.28, .02, .16), W, .01, (-.14, 0, 0))
    return placed(fn, c.x, c.y, 0, a, 1.2)


def seance_table():
    W, c = M['walnut'], P(320, 214)
    for m, n, prof in ((W, 60, [(0, .62), (1.28, .62), (1.32, .64), (1.32, .67), (1.28, .69), (0, .69)]), (M['velvet'], 60, [(0, .7), (1.0, .7), (1.02, .692)]), 
                       (W, 30, [(0, 0), (.42, 0), (.44, .05), (.2, .1), (.1, .2), (.13, .4), (.1, .55), (.3, .62)])):
        lathe((c.x, c.y, 0), prof, m, n).scale.y = .74
    lathe((c.x, c.y, .7), [(0, 0), (.11, 0), (.1, .03), (.07, .05), (.07, .07), (0, .07)], M['brass'], 24)
    lathe((c.x, c.y, .89), [(.14 * math.sin(i * math.pi / 18), -.14 * math.cos(i * math.pi / 18)) for i in range(19)], mat('orb', '#15191f', .02, var=.1, spec=1, coat=1), 40)


def seance():
    floor('boards', '#33251f', w=.24, across=True, stain=.5)
    wall('plaster', '#1d161c')
    wall('drapes', '#3a1f30')
    cutaway(right=True, skirt='black', jamb='black')
    X = P(320, 64).x  # the diagram, pinned over the curtain; the game inks it
    box((X, -.2, 1.05), (4.0, .01, 1.76), M['paper'], .002)
    for s in (-1, 1):
        for z in (.2, 1.9):
            lathe((X + s * 1.93, -.21, z), [(0, 0), (.02, 0), (0, .02)], M['brass'], 8, (math.radians(90), 0, 0))
    for x, y in ((320, 138), (392, 180), (366, 262), (274, 262), (248, 180)):
        solid(y + 10, lambda: stool(x, y))
    state('sixth', lambda: stool(305, 300, 'cloth'), y=316)
    solid(238, seance_table)
    for i, (x, y) in enumerate(SQ):
        q = P(x + 10, y + 24)

        def holder():
            for k in range(3):
                a = k * math.tau / 3 + .5
                tube([(q.x + r * math.cos(a), q.y + r * math.sin(a), z) for r, z in ((.015, .2), (.07, .12), (.13, .015))], .011, M['brass'])
            turned((q.x, q.y, .14), (q.x, q.y, .42), [(0, .02), (.3, .03), (.5, .015), (.9, .02), (1, .05)], M['brass'], 14)
            lathe((q.x, q.y, .42), [(0, 0), (.07, 0), (.13, .02), (.13, .035), (0, .015)], M['brass'], 22)
        solid(y + 26, holder)
        state('f%d' % i, light=lambda q=q: point((q.x, q.y - .08, 1.0), .04, '#ffac62', 60), rect=(x - 70, y - 70, 160, 170))
    for j, c in enumerate(('#7d2018', '#a89e86', '#2b4c7a', '#1f5634', '#141417')):
        q = P(SQ[0][0] + 10, SQ[0][1] + 24)
        M['sc%d' % j] = mat('sc%d' % j, c, .42, var=.08)
        sprite('c%d' % (j + 1), lambda: candle(q.x, q.y, .43, .3, False, 'sc%d' % j, None, .046))
    for i in range(15):  # years of stubs
        a = R.uniform(0, math.tau)
        c = P(320 + 178 * math.cos(a) * R.uniform(.9, 1.05), 218 + 104 * math.sin(a) * R.uniform(.9, 1.05))
        lathe(c, [(0, 0), (.08, 0), (.07, .008), (.035, .014), (.03, R.uniform(.03, .1)), (0, .03)], M['wax'], 14)
    night('#3b3540', 1.7)
    light(lambda: area(P(320, 214, 2.9), 1.0, '#a08c9c', 55, P(320, 214)))


def wardrobe():
    x0, x1, y0 = P(230, 0).x, P(300, 0).x, P(0, 114).y
    cx, W, D_, H = (x0 + x1) / 2, x1 - x0 - .06, .56, 1.56
    V, HH = M['pine'], M['pineh']
    box((cx, y0 + D_ / 2, H / 2), (W, D_, H), V, .012)
    box((cx, y0 + D_ / 2, H), (W + .12, D_ + .1, .07), HH, .02)
    box((cx, y0 + D_ / 2, .05), (W + .06, D_ + .05, .1), HH, .012)
    for s in (-1, 1):
        fielded(cx + s * W / 4, y0 - .01, .82, W / 2 - .1, 1.28, V, HH)
        lathe((cx + s * .06, y0 - .03, .8), [(.01, 0), (.02, .02), (0, .035)], M['brass'], 12, (math.radians(90), 0, 0))
    box((cx, y0 - .004, .8), (.012, .01, 1.4), M['soot'], 0)


def tea_table():
    x0, x1, y0, y1 = fit(100, 250, 80, 40, .5)
    cx, cy = (x0 + x1) / 2, (y0 + y1) / 2
    legs4(x0 + .08, x1 - .08, y0 + .07, y1 - .07, .48, M['painted'], .034)
    box((cx, cy, .49), (x1 - x0, y1 - y0, .04), M['paintedh'], .012)
    for u, v in ((-.7, -.1), (-.3, .14), (.36, .14), (.74, -.08), (.02, -.16)):
        lathe((cx + u, cy + v, .51), [(0, 0), (.08, .004), (.085, .01), (.04, .01), (.03, .02), (.045, .07), (.04, .07), (.02, .02), (0, .02)], M['ceramic'], 20)
    lathe((cx, cy + .06, .51), [(0, 0), (.06, 0), (.1, .06), (.09, .12), (.04, .16), (.045, .17), (.015, .19), (.02, .21), (0, .22)], M['ceramic'], 24)
    tube([(cx + .09, cy + .06, .56), (cx + .16, cy + .06, .62), (cx + .18, cy + .06, .67)], .013, M['ceramic'], [1.2, .9, .7])


def cheval():
    """the standing mirror; what it shows is drawn by the game"""
    x0, x1, y0 = P(540, 0).x, P(588, 0).x, P(0, 180).y
    cx, W = (x0 + x1) / 2, x1 - x0 - .12
    for s in (-1, 1):
        X = cx + s * (W / 2 + .05)
        turned((X, y0 + .12, .05), (X, y0 + .12, 1.5), [(0, .02), (.5, .03), (.97, .02), (1, .035)], M['walnut'], 12)
        tube([(X, y0 - .1, .02), (X, y0 + .12, .1), (X, y0 + .36, .02)], .025, M['walnut'])
    box((cx, y0 + .12, 1.02), (W, .05, 1.84), M['gilt'], .02)
    box((cx, y0 + .09, 1.02), (W - .16, .02, 1.68), mat('mirr', '#0c1214', .05, var=.1, spec=.9), .004)


def playroom():
    floor('boards', '#4f4132', w=.24, across=True, stain=.5)
    gap_wall('paper', '#94a3bd', 452, 508, 50)
    for a, b in ((32, 290), (350, 608)):
        dado(a, b, .4, 'painted')
    cutaway(skirt='painted')
    door_back(320, 56, 1.93, 'wood', 'painted')
    window(452, 508, 50, bars=2, tree=False)
    X = P(245, 64).x  # the sign
    box((X, -.04, 1.36), (2.2, .005, 1.34), M['paper'], .002)
    for s in (-1, 1):
        box((X + s * 1.02, -.046, 1.96), (.16, .004, .08), M['sand'], 0, (0, s * .5, 0))
    n = 60
    for side, (a, b) in enumerate(((438, 462), (498, 522))):  # curtains
        a, b, vs = P(a, 0).x, P(b, 0).x, []
        for z in (.1, .8, 1.5, 2.2):
            for i in range(n + 1):
                u = i / n
                vs.append((a + (b - a) * u + .05 * (1 - z / 2.2) * (1 if side else -1), -.1 - .035 * math.sin(u * 38 + z * .6), z))
        obj('curtain', vs, grid_faces(n, 3), M['velvet'], True)
    turned((P(434, 0).x, -.1, 2.22), (P(526, 0).x, -.1, 2.22), [(0, .03), (.01, .03), (.012, .016), (.988, .016), (.99, .03), (1, .03)], M['brass'], 12)
    a, b = P(352, 0).x, P(424, 0).x  # a shelf for five
    box(((a + b) / 2, -.16, 1.0), (b - a, .32, .04), M['paintedh'], .008)
    for q in (a + .2, b - .2):
        box((q, -.1, .9), (.03, .2, .16), M['painted'], .006)
    HAIR, DRESS = ('#1a110c', '#5a3a1c', '#6d5a34', '#2a1a12', '#120d0b'), ('#8a7f68', '#6a3f3f', '#4a5a66', '#5a5a3c', '#7a2a24')
    for i in range(5):
        state('d%d' % i, lambda: doll(a + .2 + i * .31, -.1, 1.02, .9, HAIR[i], DRESS[i], R.uniform(-.1, .1), key='p%d' % i))
    solid(120, lambda: bed(80, 70, 100, 50, 'painted', 'teal', .5))
    solid(114, wardrobe)
    solid(330, lambda: chest(480, 290, 70, 40, 'teal', .5, 'brass'))
    solid(290, tea_table)
    rug(220, 420, 176, 284, 'rug_gal', '#b8c0c8', rot=.8)
    solid(176, cheval)
    C = mat('chalk', '#8f8a80', 1, var=.3, scale=30, spec=0)
    for x, y in ((451, 258), (440, 240), (462, 240), (451, 222), (440, 204), (462, 204)):  # hopscotch
        q = [P(x + a + R.uniform(-.6, .6), y + b + R.uniform(-.6, .6), .004) for a, b in ((0, 0), (21, 0), (21, 17), (0, 17))]
        for j in range(4):
            tube([q[j], (q[j] + q[(j + 1) % 4]) / 2 + Vector((.01, .01, 0)), q[(j + 1) % 4]], .008, C, [R.uniform(.5, 1.1) for _ in range(3)], 2)
    blocks(P(206, 312).x, P(206, 312).y, 0, .12, 5)
    papers((70, 200, .4), (400, 316, -.7))
    night('#3f4757', 1.7)
    moon(480)
    light(lambda: area(P(300, 160, 2.8), 1.6, '#a39b98', 34, P(300, 220)))


ROOMS = dict(nursery=nursery, attic=attic, seance=seance, playroom=playroom)
