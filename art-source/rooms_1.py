"""Stage 1: the library, the dining room and the cellar."""
from kit import *


def placed(fn, x, y, z=0, a=0, s=1):
    """build something around the origin, then stand it in the room. x, y in world metres"""
    g = group(fn)
    piv = bpy.data.objects.new('p', None)
    bpy.context.scene.collection.objects.link(piv)
    for o in g:
        if o.parent is None:
            o.parent = piv
    piv.location, piv.rotation_euler, piv.scale = (x, y, z), (0, 0, a), (s,) * 3
    return piv


def bookcase(x0, x1, d=.3, h=2.5, shelves=(.12, .5, .86, 1.2, 1.52, 1.84), gaps=.1, skip=()):
    a, b = P(x0, 64).x, P(x1, 64).x
    V, H = M['oak'], M['oakh']
    n = max(1, round((b - a) / 1.1))
    box(((a + b) / 2, -.01, h / 2), (b - a, .02, h), M['soot'], 0)
    for i in range(n + 1):
        box((a + (b - a) * i / n, -d / 2, h / 2), (.055, d, h), V, .006)
        box((a + (b - a) * i / n, -d - .008, h / 2), (.03, .02, h), V, .006)
    for z in shelves:
        for i in range(n):
            p, q = a + (b - a) * i / n, a + (b - a) * (i + 1) / n
            box(((p + q) / 2, -d / 2, z), (q - p - .03, d - .01, .026), H, .004, (0, R.uniform(-.006, .006), 0))
    moulding(x0 - 2, x1 + 2, 64, [(0, 0), (d + .02, 0), (d + .03, .06), (d + .01, .1), (0, .1)], H)
    for j, z in enumerate(shelves):
        for i in range(n):
            p, q = a + (b - a) * i / n + .035, a + (b - a) * (i + 1) / n - .035
            for s0, s1, sj in skip:  # leave room for the books that matter
                if j in sj and p < s1 and q > s0:
                    shelf_of_books(p, max(p, s0), -.03, z + .014, .2, .25, gaps)
                    p = s1
            shelf_of_books(p, q, -.03, z + .014, .2, .25 if j else .28, gaps)


def big_book(x, w, col, z0, h, d=.3):
    """one of the four tall ledgers the puzzle asks for"""
    X = P(x + w / 2, 64).x
    key = 'ledger' + col
    m = M.get(key) or M.setdefault(key, mat(key, col, .5, var=.2, scale=8, spec=.4, dirt='#060403', bump=.1, bscale=60))
    W = w / PX * .74
    box((X, -d, z0 + h / 2), (W, .2, h), m, .02)
    for q in (.1, .24, .74, .88):
        box((X, -d - .1, z0 + h * q), (W + .006, .012, .028), M['brass'], .004)
    box((X, -d - .102, z0 + h * .5), (W * .6, .006, h * .2), M['brass'], .004)
    box((X, -d - .105, z0 + h * .5), (W * .5, .006, h * .16), m, .003)


def fireplace():
    S = M['pale']
    for s in (-1, 1):
        box((s * .98, -.12, .62), (.42, .3, 1.24), S, .02)
        box((s * .98, -.28, .66), (.28, .04, .86), S, .02)
        box((s * .98, -.16, .07), (.5, .42, .14), S, .02)
    box((0, -.1, 1.15), (1.6, .26, .34), S, .015)
    box((0, -.24, 1.17), (.5, .05, .2), S, .02)
    moulding(268, 372, 64, [(0, 0), (.3, 0), (.36, .04), (.4, .07), (.42, .1), (0, .1)], S, 1.3)
    box((0, -.02, .5), (1.6, .04, 1.1), M['soot'], 0)
    for s in (-1, 1):
        box((s * .74, -.1, .5), (.06, .26, 1.0), M['soot'], 0, (0, 0, s * .3))
    slab(278, 362, 64, 78, 0, .03, M['stone'], .01)
    for i in range(7):
        box((-.48 + i * .16, -.2, .18), (.018, .018, .16), M['iron'], .003)
    for z in (.12, .25):
        box((0, -.2, z), (1.1, .02, .02), M['iron'], .003)
    for s in (-1, 1):
        lathe((s * .58, -.22, 0), [(.05, 0), (.05, .02), (.018, .05), (.018, .34), (.035, .36), (.035, .4), (0, .44)], M['iron'], 14)
    ash = mat('charred', '#0d0a08', .9, var=.4, scale=20, bump=.8, bscale=40)
    for x, y, z, a, r in ((-.18, -.1, .2, .2, .06), (.2, -.12, .2, -.25, .055), (.02, -.1, .3, .1, .05)):
        turned((x - .3 * math.cos(a), y, z - .09 * math.sin(a)), (x + .3 * math.cos(a), y, z + .09 * math.sin(a)), [(0, r * .8), (.1, r), (.9, r * .9), (1, r * .7)], ash, 9)
    EM = glow('ember', '#ff6a26', 7)
    for i in range(34):
        box((R.uniform(-.46, .46), R.uniform(-.16, -.06), R.uniform(.1, .17)), (.045, .04, .03), EM if R.random() < .55 else ash, .006, (R.random(), R.random(), R.random()))
    for X in (-.7, .72):  # candlesticks nobody has lit this year
        candle(X, -.26, 1.4, .07, False)
    lathe((.1, -.24, 1.4), [(0, 0), (.07, 0), (.07, .02), (.05, .05), (.06, .16), (.05, .2), (0, .22)], M['brass'], 20)
    for s in (-1, 1):
        turned((1.28, -.2, .02), (1.24 + s * .02, -.05, .75), [(0, .01), (.9, .008), (.95, .02), (1, .01)], M['iron'], 8)


def armchair(x, y, w, h):
    """a button-backed leather chair, the cushion still dented, turned to the fire"""
    L = M['oxblood']

    def fn():
        lo = (-.66, -.66, 0)
        X, Y, Z = grid(lo, (.66, .66, 1.2), .018)
        ax = np.abs(X)
        lean = Y - .3 - (Z - .4) * .22
        back = np.sqrt(np.maximum(ax - .36, 0) ** 2 + np.maximum(np.abs(lean) - .04, 0) ** 2 + np.maximum(np.abs(Z - .66) - .34 + .12 * (X / .4) ** 2, 0) ** 2) - .09
        tuft = sum(.028 * np.exp(-(((X - a) / .05) ** 2 + ((Z - b) / .05) ** 2)) for a, b in [(i * .17 - .255 + (j % 2) * .085, .56 + j * .12) for j in range(4) for i in range(4)])
        back = back + tuft * (lean < 0)
        arm = np.sqrt(np.maximum(np.abs(Y + .08) - .34, 0) ** 2 + (ax - .48) ** 2 + np.maximum(np.abs(Z - .42) - .14, 0) ** 2) - .105
        seat = np.sqrt(np.maximum(ax - .3, 0) ** 2 + np.maximum(np.abs(Y + .1) - .28, 0) ** 2 + np.maximum(np.abs(Z - .36) - .03, 0) ** 2) - .09 + .05 * np.exp(-((X - .03) ** 2 + (Y + .08) ** 2) / .03) * (Z > .36)
        base = np.sqrt(np.maximum(ax - .44, 0) ** 2 + np.maximum(np.abs(Y + .03) - .34, 0) ** 2 + np.maximum(np.abs(Z - .22) - .06, 0) ** 2) - .05
        sculpt('chair', smin(np.minimum(smin(back, arm, .03), seat), base, .02), lo, .018, L)
        for sx in (-1, 1):
            for yy in (-.38, .34):
                turned((sx * .42, yy, 0), (sx * .42, yy, .16), [(0, .015), (.2, .03), (.5, .022), (1, .035)], M['walnut'], 10)
        for i in range(22):
            lathe((-.44 + i * .042, -.43, .19), [(.009, 0), (.006, .006), (0, .008)], M['brass'], 6, (math.radians(90), 0, 0))
    c = P(x + w / 2, y + h * .62)
    placed(fn, c.x, c.y, 0, math.radians(-24), 1.04)


def library():
    floor('boards', '#3f2d20', across=True)
    wall('paper', '#c9a99a')
    cutaway(right=True)
    X = [P(70 + i * 42, 64).x for i in range(4)]
    bookcase(46, 264, skip=[(X[0] - .02, X[3] + .65, (2, 3))])
    bookcase(376, 606, skip=[(P(494, 64).x, P(518, 64).x, (2, 3))])
    for i, c in enumerate(('#17171a', '#1d3350', '#23402b', '#5e1c1a')):
        rest = group(lambda: big_book(70 + i * 42, 26, c, .874, .6, .24))
        state('b%d' % i, lambda: big_book(70 + i * 42, 26, c, .874, .6, .12), hide=rest)  # pushed home
    quiet = group(lambda: big_book(496, 20, '#2a1712', .874, .56, .1))  # you would not look twice
    state('out', lambda: big_book(496, 20, '#471019', .874, .56, .27), hide=quiet)
    state('gap', hide=quiet)
    fireplace()
    rug(116, 520, 160, 296, 'rug_lib', rot=-.5)
    D = []

    def d():
        x, y, z = desk(96, 170, 120, 54)
        book(x - .06, y - .02, z + .004, .06, '#3a1a18', .2, .28, open_=True)
        for i, a in enumerate((-.75, -1.0)):
            book(x + a, y + .06 * i, z, a * 2, SPINES[4 + i], .18, .25, .05)
        lathe((x + .62, y + .14, z), [(0, 0), (.05, 0), (.055, .03), (.03, .055), (.03, .07), (0, .07)], M['ceramic'], 18)
        turned((x + .62, y + .14, z + .04), (x + .75, y + .2, z + .28), [(0, .003), (.4, .006), (.8, .02), (1, .002)], M['linen'], 6)
        D.append(candle(x + 1.05, y + .16, z, .11))
    solid(224, d)
    solid(252, lambda: armchair(440, 196, 56, 56))
    for x, y, a, c in ((540, 118, .5, 5), (552, 126, -.4, 2), (74, 318, .9, 1), (92, 326, .2, 3), (458, 334, .3, 0), (518, 318, 1.2, 7)):
        p = P(x, y)
        book(p.x, p.y, 0, a, SPINES[c], .2, .28, .05)
    papers((121, 122, .2), (238, 140, 1.1), (400, 122, -.4), (474, 126, .6))
    night('#3c4248', 2.2)
    light(lambda: area((0, -.3, .42), .7, '#ff8a42', 95, P(320, 230)))
    light(lambda: point((0, -.22, .4), .1, '#ff9a4c', 22))
    light(lambda: point(D[0], .012, '#ffb26c', 20))
    light(lambda: area(P(634, 200, .8), .7, '#8f9ca6', 14, P(540, 214)))


def dining_chair(x, y, f):
    """f = 1 faces us, -1 shows its back"""
    W = M['walnut']

    def fn():
        for sx in (-1, 1):
            turned((sx * .2, f * -.2, 0), (sx * .2, f * -.2, .45), [(0, .014), (.1, .02), (.7, .018), (.8, .028), (1, .026)], W, 10)
            tube([(sx * .19, f * .2, 0), (sx * .19, f * .19, .45), (sx * .185, f * .22, .8), (sx * .17, f * .28, 1.12)], .02, W, [.9, 1.1, 1, .8])
        box((0, 0, .44), (.46, .46, .05), W, .01)
        box((0, 0, .48), (.42, .42, .05), M['velvet'], .022)
        box((0, f * .275, 1.07), (.4, .03, .12), W, .012, (f * -.2, 0, 0))
        box((0, f * .235, .8), (.28, .035, .4), M['velvet'], .016, (f * -.14, 0, 0))
    c = P(x + 16, y + 20)
    placed(fn, c.x, c.y, 0, R.uniform(-.12, .12), 1.05)


def clock_case(hands=False):
    """the hands are left to the game: they tell the time the player sets"""
    W, V, H = .84, M['walnut'], M['walnuth']
    cx, y = P(560, 0).x, -.3
    box((cx, y, .26), (W, .5, .52), V, .012)
    fielded(cx, y - .255, .28, W - .18, .32, V, H)
    box((cx, y, .04), (W + .08, .56, .08), H, .012)
    box((cx, y, .9), (W * .74, .4, .8), V, .01)
    box((cx, y - .202, .9), (W * .5, .01, .62), M['soot'], .004)
    tube([(cx, y - .22, 1.2), (cx + .03, y - .22, .74)], .007, M['brass'])
    lathe((cx + .034, y - .23, .7), [(0, -.01), (.07, -.006), (.076, 0), (.07, .006), (0, .01)], M['brass'], 24, (math.radians(90), 0, 0))
    for s in (-1, 1):
        box((cx + s * W * .3, y - .21, .9), (.05, .014, .72), V, .006)
        turned((cx + s * W * .45, y - .23, 1.28), (cx + s * W * .45, y - .23, 1.94), [(0, .03), (.06, .02), (.5, .026), (.94, .02), (1, .03)], V, 12)
    box((cx, y, 1.61), (W, .46, .7), V, .012)
    lathe((cx, y - .235, 1.61), [(0, 0), (.32, 0), (.33, .01), (.31, .02), (0, .02)], M['brass'], 48, (math.radians(90), 0, 0))
    lathe((cx, y - .257, 1.61), [(0, 0), (.285, 0), (.285, .004), (0, .004)], M['enamel'], 48, (math.radians(90), 0, 0))
    for i in range(12):
        a = i * math.tau / 12
        box((cx + .235 * math.sin(a), y - .264, 1.61 + .235 * math.cos(a)), (.012 if i % 3 else .022, .004, .06), M['ink'], 0, (0, a, 0))
    moulding(539, 581, 64, [(0, 0), (.56, 0), (.6, .05), (.6, .09), (0, .1)], H, 1.96)


def sideboard():
    V, H = M['walnut'], M['walnuth']
    a, b = P(58, 0).x, P(150, 0).x
    cx, W, D_ = (a + b) / 2, b - a, .62
    box((cx, -D_ / 2, .44), (W, D_, .82), V, .01)
    box((cx, -D_ / 2, .88), (W + .06, D_ + .05, .05), H, .012)
    box((cx, -D_ / 2, .05), (W + .03, D_ + .03, .1), H, .012)
    for i in range(3):
        X = cx + (i - 1) * W / 3
        fielded(X, -D_ - .01, .35, W / 3 - .1, .4, V, H)
        box((X, -D_ - .012, .72), (W / 3 - .08, .02, .14), H, .01)
        for q in (-.12, .12):
            lathe((X + q, -D_ - .02, .72), [(.006, 0), (.016, .014), (0, .022)], M['brass'], 10, (math.radians(90), 0, 0))
    for s in (-1, 1):
        box((cx + s * (W / 2 - .03), -.13, 1.6), (.06, .26, 1.4), V, .008)
    box((cx, -.01, 1.6), (W - .06, .02, 1.4), V, 0)
    for z in (1.3, 1.72, 2.12):
        box((cx, -.13, z), (W - .1, .24, .03), H, .005)
    moulding(56, 152, 64, [(0, 0), (.3, 0), (.36, .06), (.36, .1), (0, .12)], H, 2.26)
    clean = mat('clean', '#c3c4ba', .12, var=.03, spec=.7)  # somebody ate from this one tonight
    for j, z in enumerate((1.33, 1.75)):
        for i in range(5):
            if (i, j) != (1, 1):
                lathe((cx - W / 2 + .3 + i * (W - .6) / 4, -.05, z + .16), [(0, 0), (.09, 0), (.15, .016), (.158, .02), (.14, .022), (.09, .01), (0, .01)], clean if (i, j) == (3, 0) else M['ceramic'], 26, (math.radians(76), 0, R.uniform(-.1, .1)))
    for k in range(5):
        lathe((cx - .62 + R.uniform(-.01, .01), -.28, .91 + k * .016), [(0, 0), (.09, 0), (.15, .014), (.14, .018), (0, .006)], M['ceramic'], 24)
    lathe((cx + .7, -.28, .91), [(0, 0), (.06, 0), (.085, .08), (.07, .16), (.035, .21), (.04, .27), (.032, .27), (.02, .2), (0, .2)], M['ceramic'], 22)
    candle(cx + .25, -.3, .91, .05, False)


def dining_table(F):
    y0, y1, H, L = P(0, 240).y, P(0, 198).y, .77, .3
    cy, W, D_ = (y0 + y1) / 2, 6.0, y1 - y0
    for s in (-1, 0, 1):
        for yy in (y0 + .16, y1 - .16):
            turned((s * 2.7, yy, 0), (s * 2.7, yy, H - .05), [(0, .03), (.08, .05), (.2, .03), (.5, .07), (.8, .04), (1, .06)], M['walnut'], 14)
    n, k, vs = 160, 60, []  # the cloth: flat on top, hanging in folds
    for j in range(k + 1):
        for i in range(n + 1):
            u, v = (i / n * 2 - 1) * (W / 2 + L), (j / k * 2 - 1) * (D_ / 2 + L)
            ox, oy = max(0, abs(u) - W / 2), max(0, abs(v) - D_ / 2)
            o_ = max(ox, oy)
            X, Y = max(-W / 2, min(W / 2, u)), max(-D_ / 2, min(D_ / 2, v))
            t = u if oy > ox else v
            f = min(1, o_ / L) * (.024 * math.sin(t * 17 + 1) + .014 * math.sin(t * 31))
            if ox:
                X += math.copysign(ox * .16 + (f if ox >= oy else 0), u)
            if oy:
                Y += math.copysign(oy * .16 + (f if oy > ox else 0), v)
            vs.append((X, cy + Y, H + .004 + .003 * math.sin(u * 5) * math.sin(v * 7) - o_ * .97))
    obj('cloth', vs, grid_faces(n, k), M['linen'], True)
    obj('runner', [((i / 60 * 2 - 1) * W * .47, cy + (j / 4 * 2 - 1) * .16, H + .012 + .003 * math.sin(i * .9 + j)) for j in range(5) for i in range(61)], grid_faces(60, 4), M['velvet'], True)
    for i in range(7):  # seven candles burn: a puzzle counts them
        X = (i - 3) * .78
        F.append(candle(X, cy + .02 * (-1) ** i, H + .014, (.13, .17, .09, .2, .11, .15, .1)[i], True, 'wax', 'brass'))
        lathe((X + .05, cy - .04, H + .016), [(0, .003), (.035, .004), (.05, 0)], M['wax'], 12).scale.y = .6
    for i, x in enumerate((228, 304, 380)):
        for s in (-1, 1):
            px, py = P(x + 16, 0).x, cy + s * (D_ / 2 - .22)
            lathe((px, py, H + .006), [(0, 0), (.09, 0), (.15, .014), (.142, .018), (.09, .006), (0, .006)], M['ceramic'], 28)
            for q in (-.2, .2):
                box((px + q, py, H + .01), (.014, .19, .005), M['steel'], .002, (0, 0, R.uniform(-.06, .06)))
            lathe((px + .27, py - s * .1, H + (.03 if (i, s) == (2, -1) else .006)), [(0, 0), (.035, 0), (.004, .01), (.004, .07), (.03, .1), (.036, .15), (.03, .15), (.025, .105), (0, .09)], M['steel'] if i == 1 else M['ceramic'], 18, (0, 1.5, .4) if (i, s) == (2, -1) else (0, 0, 0))


def picture_frame(x, z, w, h, seed):
    c = P(x, 64).x
    box((c, -.03, z), (w, .05, h), M['gilt'], .02)
    box((c, -.05, z), (w - .12, .03, h - .12), M['gilt'], .01)
    box((c, -.058, z), (w - .17, .02, h - .17), mat('pict%d' % seed, ('#1d211c', '#17110d', '#20201d')[seed % 3], .4, var=.5, scale=2.5, stretch=(1, 1, 4)), .004)


def dining():
    floor('boards', '#3b2a1e', w=.2, stain=.5)
    wall('paper', '#d8c79b')
    for a, b in ((32, 56), (152, 540), (580, 608)):
        dado(a, b)
    moulding(32, 608, 64, [(0, 0), (.03, 0), (.05, .03), (.05, .05), (0, .06)], M['oakh'], 2.16)
    cutaway(left=True)
    for i, x in enumerate((216, 322, 440)):
        picture_frame(x, 1.42, .95, .66, i)
    for x in (269, 381, 494):  # sconces without a light
        X = P(x, 64).x
        tube([(X, -.02, 1.25), (X, -.1, 1.18), (X, -.16, 1.24)], .01, M['dull'])
        candle(X, -.16, 1.25, .06, False)
    rug(168, 472, 130, 300, 'rug_din', rot=.4)
    F = []
    for x in (228, 304, 380):
        solid(172, lambda: dining_chair(x, 140, 1))
    solid(240, lambda: dining_table(F))
    for x in (228, 304, 380):
        solid(276, lambda: dining_chair(x, 244, -1))
    solid(108, clock_case)
    solid(104, sideboard)
    for i, (x, y) in enumerate(((382, 304), (394, 316), (388, 310), (404, 322), (376, 318))):  # a plate that was thrown
        p = P(x, y, .01)
        o = obj('shard', [p + Vector((.07 * math.cos(i + a) * R.uniform(.5, 1), .07 * math.sin(i + a) * R.uniform(.5, 1), .012 * R.random())) for a in (0, 1.9, 3.6)], [(0, 1, 2)], M['ceramic'])
        o.modifiers.new('s', 'SOLIDIFY').thickness = .007
    night('#3c4248', 2)
    for f in F:
        light(lambda f=f: point(f, .012, '#ffb26c', 11))
    light(lambda: area(P(6, 200, .8), .7, '#8f9ca6', 14, P(110, 214)))


def safe_body(open_):
    S, B, cx, y = M['green'], M['brass'], P(84, 0).x, P(0, 112).y
    W, D_, H = 1.36, .7, 1.06
    yc, up = y + D_ / 2, (math.radians(90), 0, 0)
    if open_:
        for s in (-1, 1):
            box((cx + s * (W / 2 - .05), yc, H / 2), (.1, D_, H), S, .012)
            box((cx + s * (W / 2 - .102), yc, H / 2), (.006, D_ - .04, H - .2), M['soot'], 0)
        for z in (.05, H - .05):
            box((cx, yc, z), (W, D_, .1), S, .012)
        box((cx, y + D_ - .04, H / 2), (W, .08, H), S, .01)
        box((cx, yc, H / 2), (W - .2, D_ - .1, .02), M['iron'], .003)
        box((cx, y + D_ - .084, H / 2), (W - .2, .006, H - .2), M['soot'], 0)
        box((cx - .1, yc - .12, .12), (.26, .2, .004), M['paper'], 0, (0, 0, .3))
        box((cx + W / 2 + .1, y - .42, H / 2), (.11, .9, H - .16), S, .012, (0, 0, .2))
    else:
        box((cx, yc, H / 2), (W, D_, H), S, .014)
        box((cx, y - .02, H / 2), (W - .14, .06, H - .14), S, .012)
        for z in (.13, H - .13):
            box((cx, y - .054, z), (1.06, .008, .014), M['dull'], .002)
        for s in (-1, 1):
            box((cx + s * .53, y - .054, H / 2), (.014, .008, H - .25), M['dull'], .002)
        lathe((cx - .14, y - .05, .56), [(0, 0), (.15, 0), (.15, .02), (.1, .03), (.09, .07), (0, .075)], B, 30, up)
        for i in range(12):
            a = i * math.tau / 12
            box((cx - .14 + .127 * math.sin(a), y - .073, .56 + .127 * math.cos(a)), (.007, .004, .022), M['ink'], 0, (0, a, 0))
        for a in (0, 2.094, 4.189):
            tube([(cx + .3, y - .09, .56), (cx + .3 + .14 * math.sin(a), y - .1, .56 + .14 * math.cos(a))], .013, B)
        lathe((cx + .3, y - .05, .56), [(0, 0), (.04, 0), (.03, .05), (0, .06)], B, 16, up)


def altar(open_):
    S, y0, cx = M['pale'], P(0, 124).y, 0
    W, D_, H = 4.1, .7, .82
    yc = y0 + D_ / 2
    box((cx, yc, .06), (W + .12, D_ + .12, .12), M['stone'], .03)
    box((cx, yc + .03, H / 2), (W - .3, D_ - .1, H), S, .02)
    box((cx, yc, H + .04), (W + .06, D_ + .08, .13), S, .03)
    for i in range(5):
        X, n = cx + (i - 2) * .72, 14
        arc = [(X + .17 * math.cos(math.pi * t / n), .5 + .17 * math.sin(math.pi * t / n)) for t in range(n + 1)]
        pts = [(X - .17, .16), (X + .17, .16)] + arc
        obj('niche', [(a, y0 + .076, b) for a, b in pts], [tuple(range(len(pts)))], M['soot'])
        tube([(a, y0 + .07, b) for a, b in [(X + .18, .16)] + arc + [(X - .18, .16)]], .018, S, res=2)
        if open_ and i == 2:  # a drawer of stone
            box((X, y0 - .08, .32), (.36, .34, .28), M['stone'], .012)
            box((X, y0 - .08, .462), (.28, .26, .004), M['soot'], 0)
        else:  # a mourner in every niche
            box((X, y0 + .07, .34), (.15, .06, .34), S, .03)
            lathe((X, y0 + .05, .56), [(0, -.07), (.045, -.05), (.056, 0), (.04, .05), (0, .065)], S, 12)
    st = mat('old', '#1c0b09', .55, var=.5, scale=6)
    obj('stain', [(cx - .5 + .42 * math.cos(a) * (1 + .3 * math.sin(a * 3 + 1)), yc + .2 * math.sin(a) * (1 + .3 * math.cos(a * 5)), H + .107) for a in [i * math.tau / 40 for i in range(40)]], [tuple(range(40))], st)
    lathe((cx, yc + .04, H + .106), [(0, 0), (.07, 0), (.02, .02), (.02, .12), (.07, .18), (.085, .24), (.075, .24), (.06, .19), (0, .17)], M['dull'], 24)
    for X in (-1.7, 1.75):
        candle(cx + X, yc, H + .105, .06, False)


CC = ['#5f5d58', '#6e241d', '#28415e', '#a9a291']


def stand(i, on, F=None):
    I, p = M['iron'], P(224 + i * 64, 206)
    for k in range(3):
        a = k * math.tau / 3 + .5
        d = Vector((math.cos(a), math.sin(a), 0))
        tube([Vector((p.x, p.y, z)) + d * q for q, z in ((.015, .3), (.07, .2), (.16, .1), (.19, .015))], .013, I)
    turned((p.x, p.y, .2), (p.x, p.y, .74), [(0, .02), (.3, .02), (.36, .04), (.42, .02), (.9, .02), (1, .04)], I, 12)
    lathe((p.x, p.y, .74), [(0, 0), (.07, 0), (.12, .02), (.125, .04), (.11, .035), (0, .015)], I, 22)
    k = 'cw%d' % i
    if k not in M:
        M[k] = mat(k, CC[i], .45, var=.08)
    t = candle(p.x, p.y, .75, .3, on, k, None, .062)
    if F is not None:
        F.append(t)


def crate(x, y, z, s, a):
    V, H = M['pine'], M['pineh']

    def fn():
        box((0, 0, s / 2), (s - .04, s - .04, s - .04), V, 0)
        for zz in (.11, .37, .63, .89):
            for q in (-1, 1):
                box((0, q * (s / 2 - .012), s * zz), (s, .025, s * .22), H, .005)
                box((q * (s / 2 - .012), 0, s * zz), (.025, s, s * .22), V, .005)
        for q in (-1, 1):
            box((q * (s / 2 - .05), -s / 2 - .012, s / 2), (.08, .025, s), V, .005)
        for i in range(4):
            box((0, (i - 1.5) * s / 4, s), (s, s / 4 - .012, .025), H, .005)
    placed(fn, x, y, z, a)


def barrel(x, y, r=.42, h=.86, m='pine'):
    c, n = P(x, y), 16
    rad = lambda t: r * (.84 + .16 * math.sin(math.pi * t))
    for i in range(n):
        a, b, vs = i * math.tau / n + .012, (i + 1) * math.tau / n - .012, []
        for j in range(9):
            q = rad(j / 8)
            vs += [(q * math.cos(a), q * math.sin(a), h * j / 8), (q * math.cos(b), q * math.sin(b), h * j / 8)]
        o = obj('stave', vs, [(2 * j, 2 * j + 1, 2 * j + 3, 2 * j + 2) for j in range(8)], M[m], True)
        o.location = c
        o.modifiers.new('s', 'SOLIDIFY').thickness = .02
    lathe(c, [(0, h - .05), (r * .84, h - .05)], M[m + 'h'], 24)
    for t in (.08, .3, .7, .92):
        q = rad(t) + .004
        lathe((c.x, c.y, h * t - .025), [(q, 0), (q + .006, 0), (q + .006, .05), (q, .05)], M['rust'], 32)
    return c


def drain(x, y, r=.3):
    q = P(x, y, .004)
    lathe(q, [(0, 0), (r, 0), (r, .006), (r * .87, .012), (0, .012)], M['iron'], 30)
    for i in range(6):
        box((q.x + (i - 2.5) * r * .27, q.y, .019), (.03, r * (1.5 - .16 * abs(i - 2.5) ** 1.6), .006), M['soot'], 0)


def cellar():
    floor('flags')
    wall('stone')
    cutaway(front=320, skirt='stone', jamb='pine')
    for x, L_ in ((150, 1.4), (178, 1.0), (448, 1.2), (472, 1.5)):  # chains
        X = P(x, 64).x
        for i in range(int(L_ / .07)):
            lathe((X + .01 * math.sin(i), -.06, 2.5 - i * .07), [(.018, -.006), (.026, 0), (.018, .006)], M['iron'], 10, (math.radians(90), 0, math.radians(90 * (i % 2)))).scale = (1, 1.5, 1)
    cx = P(543, 64).x  # wine rack
    for i in range(8):
        box((cx - 1.1 + i * .314, -.14, 1.3), (.03, .28, 1.15), M['pine'], .004)
    for j in range(4):
        box((cx, -.14, .74 + j * .37), (2.24, .28, .03), M['pineh'], .004)
    G = mat('bottle', '#2a3a26', .2, var=.2, spec=.8, dirt='#2a241a')
    for i in range(7):
        for j in range(3):
            if R.random() < .72:
                lathe((cx - .943 + i * .314, -.2, .84 + j * .37), [(0, -.08), (.075, -.08), (.08, 0), (.08, .04), (.03, .1), (.028, .16), (0, .16)], G, 16, (math.radians(90), 0, 0))
    C = mat('chalk', '#8b867a', 1, var=.3, scale=30, spec=0)
    c = P(320, 214)
    for r in (3.7, 3.45):  # the circle somebody drew
        pts = [(c.x + r * math.cos(a), c.y + r * .86 * math.sin(a), .004) for a in [i * math.tau / 48 + R.uniform(-.004, .004) for i in range(49)]]
        tube(pts, .011, C, [R.uniform(.3, 1.2) for _ in pts], 3)
    shut = solid(112, lambda: safe_body(False))
    state('safe', lambda: safe_body(True), hide=shut)
    al = solid(124, lambda: altar(False))
    state('altar', lambda: altar(True), hide=al)
    for i in range(4):
        off, F = solid(210, lambda: stand(i, False)), []
        state('c%d' % i, lambda: stand(i, True, F), hide=off, light=lambda F=F: point(Vector(F[0]) + Vector((0, -.1, .3)), .04, '#ffac62', 70), rect=(134 + i * 64, 90, 180, 160))
    p = P(540, 152)

    def crates():
        crate(p.x - .5, p.y + .5, 0, .92, .04)
        crate(p.x + .52, p.y + .42, 0, .74, -.14)
        crate(p.x - .4, p.y + .5, .93, .56, .3)
    solid(152, crates)

    def cask():
        q = barrel(538, 298)
        lathe((q.x + .1, q.y + .1, .81), [(0, 0), (.05, 0), (.05, .2), (.02, .27), (.02, .34), (0, .34)], G, 14)
    solid(310, cask)
    b = P(84, 318)  # somebody's dog, perhaps
    lathe((b.x - .16, b.y + .05, .09), [(0, -.09), (.06, -.08), (.1, -.02), (.11, .04), (.08, .1), (0, .125)], M['bone'], 20)
    for s in (-.04, .04):
        lathe((b.x - .16 + s, b.y - .045, .1), [(0, -.026), (.024, -.01), (.026, .01), (0, .024)], M['soot'], 10)
    for u, v in (((.1, .0), (.42, -.12)), ((.12, -.14), (.4, .04))):
        turned((b.x + u[0], b.y + u[1], .025), (b.x + v[0], b.y + v[1], .02), [(0, .012), (.05, .03), (.12, .016), (.88, .015), (.95, .028), (1, .01)], M['bone'], 10)
    drain(450, 330)
    night('#39434a', 1.5)
    light(lambda: area(P(320, 366, .5), 1.0, '#9fb0b8', 16, P(320, 300)))
    light(lambda: area(P(320, 100, 2.2), 1.6, '#8fa0a4', 24, P(320, 110)))


ROOMS = dict(library=library, dining=dining, cellar=cellar)
