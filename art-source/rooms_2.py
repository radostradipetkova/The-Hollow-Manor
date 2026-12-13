"""Stage 2: the corridor, the gallery and the whispering room. Also things other rooms borrow: frames, dolls, beds."""
from rooms_1 import *


def portrait(x, y0, w, h, i, gold='gilt', flat=None):
    """a framed portrait filling the game rectangle x,y0,w,h on the back wall. flat=(y, z): lying on its back instead"""
    W_, H_ = w / PX, wallz(y0) - wallz(y0 + h)
    iw, ih = W_ / 2 - .115, H_ / 2 - .115

    def fn():
        prof = [(0, .0), (.035, .004), (.045, .018), (.03, .03), (.024, .05), (.036, .07), (.05, .088), (.046, .108), (.0, .115)]
        vs = [(sx * (iw + d), -o - .02, sz * (ih + d)) for o, d in prof for sx, sz in ((-1, -1), (1, -1), (1, 1), (-1, 1))]
        obj('frame', vs, [(k * 4 + j, k * 4 + (j + 1) % 4, k * 4 + (j + 1) % 4 + 4, k * 4 + j + 4) for k in range(len(prof) - 1) for j in range(4)], M[gold])
        for sx in (-1, 1):
            for sz in (-1, 1):
                for k in range(5):
                    if R.random() > .12:
                        a = math.atan2(sz, sx) + (k - 2) * .62
                        lathe((sx * (iw + .06) + math.cos(a) * .05, -.062, sz * (ih + .06) + math.sin(a) * .05), [(0, -.012), (.018, -.006), (.02, .004), (0, .012)], M[gold], 10, (math.radians(90), 0, 0)).scale = (1.3, .8, 1)
        if i is None:
            pm = mat('blank', '#17120e', .6, var=.4, scale=6)
        else:
            pm = picture('face%d' % i, os.path.join(TEX, 'portrait%d_1.png' % i), .5, .04, .35)
        e = .01
        obj('canvas', [(-iw - e, -.03, -ih - e), (iw + e, -.03, -ih - e), (iw + e, -.03, ih + e), (-iw - e, -.03, ih + e)], [(0, 1, 2, 3)], pm, uvs=[(0, 0), (1, 0), (1, 1), (0, 1)])
    p = placed(fn, P(x + w / 2, 64).x, 0, wallz(y0 + h / 2))
    if flat:
        p.location = P(x + w / 2, flat[0], flat[1])
        p.rotation_euler = (math.radians(-90 + flat[2]), 0, 0)
    return p


def doll(x, y, z, s=1, hair='#1a110c', dress='#6b5f4e', a=0, sit=True, tilt=0, key=''):
    """a bisque doll with black glass eyes. x, y in world metres; about 45 cm tall at s=1"""
    k = 'doll' + key
    if k not in M:
        M[k] = (mat(k + 's', '#b09c84', .22, var=.1, spec=.55, dirt='#3a2c20'), mat(k + 'h', hair, .6, var=.4, scale=12, stretch=(6, 6, 1)), mat(k + 'd', dress, .95, var=.2, scale=14, dirt='#140e0a'))
    SK, HA, DR = M[k]

    def fn():
        st = .006
        lo = (-.2, -.26, -.02)
        g = grid(lo, (.2, .2, .5), st)
        X, Y, Z = g
        m = [np.abs(X), Y, Z]
        hd = smin(ellipsoid(g, (0, 0, .375), (.062, .06, .07)), ellipsoid(m, (.026, -.03, .35), (.022, .02, .022)), .015)
        hd = smin(hd, ellipsoid(g, (0, -.062, .36), (.007, .008, .007)), .006)
        hd = np.maximum(hd, -ellipsoid(m, (.023, -.066, .378), (.013, .016, .01)))
        hd = smin(hd, capsule(g, (0, .005, .33), (0, .005, .28), .02), .01)
        sculpt('dhead', hd, lo, st, SK)
        ha = np.maximum(ellipsoid(g, (0, .008, .382), (.072, .07, .076)), -ellipsoid(g, (0, -.07, .345), (.052, .05, .06)))
        ha = smin(ha, capsule(m, (.062, .01, .37), (.075, .01, .28), .022, .014), .012) + .0016 * np.sin(X * 260 + Z * 60)
        sculpt('dhair', ha, lo, st, HA)
        if sit:
            bd = smin(capsule(g, (0, .01, .27), (0, .01, .12), .05, .075), capsule(g, (0, -.02, .1), (0, -.13, .085), .085, .09), .05)
            arm = capsule(m, (.055, 0, .265), (.1, -.05, .15), .022, .02)
            legs = capsule(m, (.04, -.15, .08), (.045, -.23, .03), .022, .018)
        else:
            bd = smin(capsule(g, (0, .01, .27), (0, .01, .2), .05, .05), capsule(g, (0, 0, .18), (0, 0, .05), .06, .11), .05)
            arm = capsule(m, (.055, 0, .265), (.12, -.01, .15), .022, .02)
            legs = capsule(m, (.035, 0, .08), (.035, 0, .0), .02, .018)
        bd = np.maximum(smin(bd, arm, .02) + .0022 * np.sin(np.arctan2(Y, X) * 18) * (Z < .2), -(Z - .0))
        sculpt('ddress', bd, lo, st, DR)
        sculpt('dlegs', np.minimum(legs, ellipsoid(m, (.11, -.06 if sit else -.01, .135), (.016, .016, .02))), lo, st, SK)
        for sx in (-1, 1):
            lathe((sx * .023, -.0525, .378), [(0, -.009), (.007, -.005), (.009, 0), (.007, .005), (0, .009)], M.setdefault('eye', mat('eye', '#030303', .06, var=0, spec=1)), 12)
        box((0, -.061, .338), (.016, .004, .004), M.setdefault('lip', mat('lip', '#5c201c', .4)), 0)
        tube([(-.05, -.04, .285), (0, -.058, .28), (.05, -.04, .285)], .006, M['linen'])
    p = placed(fn, x, y, z, a, s)
    p.rotation_euler = (0, tilt, a)
    return p


def child_chair(x, y, a=0, w='walnut', s=1):
    def fn():
        W = M[w]
        for sx in (-1, 1):
            turned((sx * .15, -.14, 0), (sx * .14, -.12, .26), [(0, .01), (.3, .016), (1, .014)], W, 9)
            tube([(sx * .15, .15, 0), (sx * .14, .13, .27), (sx * .13, .2, .66)], .014, W, [.9, 1.1, .8])
        box((0, 0, .27), (.34, .32, .03), W, .008)
        for z in (.42, .52, .62):
            box((0, .16 + (z - .27) * .12, z), (.26, .014, .045), W, .006, (-.14, 0, 0))
    return placed(fn, x, y, 0, a, s)


def bed(x, y, w, h, frame='iron', cover='cloth', H=.5, rail=True, straps=False, sheet='linen'):
    """a narrow bed lying along the room, its head to the left"""
    x0, x1, y0, y1 = fit(x, y, w, h, H)
    F, cy = M[frame], (y0 + y1) / 2
    for X, top in ((x0 + .04, H + .38), (x1 - .04, H + .2)):
        for Y in (y0 + .05, y1 - .05):
            turned((X, Y, 0), (X, Y, top), [(0, .018), (.05, .022), (.9, .02), (.96, .034), (1, .006)], F, 12)
        for z in (top - .06, H - .1):
            tube([(X, y0 + .05, z), (X, y1 - .05, z)], .014, F)
        if rail:
            for k in range(1, 5):
                Y = y0 + .05 + (y1 - y0 - .1) * k / 5
                tube([(X, Y, H - .1), (X, Y, top - .06)], .009, F)
    box(((x0 + x1) / 2, cy, H - .16), (x1 - x0 - .1, y1 - y0 - .04, .05), F, .008)
    for Y in (y0 + .03,):
        box(((x0 + x1) / 2, Y, .28), (x1 - x0 - .1, .03, .06), F, .006)
    nx, ny, vs = 60, 26, []
    for j in range(ny + 1):  # mattress with a hollow where somebody lay
        for i in range(nx + 1):
            u, v = i / nx, j / ny * 2 - 1
            e = min(1, min(u, 1 - u) * 14) * min(1, (1 - abs(v)) * 6)
            vs.append((x0 + .08 + (x1 - x0 - .16) * u, cy + v * (y1 - y0 - .06) / 2, H - .13 + .15 * e ** .5 - .03 * math.exp(-v * v * 4) * e))
    obj('mattress', vs, grid_faces(nx, ny), M[sheet], True)
    px = x0 + .34
    lo = (-.26, -.34, -.1)
    g = grid(lo, (.26, .34, .14), .014)
    pl = np.sqrt(np.maximum(np.abs(g[0]) - .13, 0) ** 2 + np.maximum(np.abs(g[1]) - .2, 0) ** 2 + (g[2] * 1.5) ** 2) - .09 + .05 * np.exp(-(g[0] ** 2 + g[1] ** 2) / .02) * (g[2] > 0)
    o = sculpt('pillow', pl, lo, .014, M['linen'])
    o.location = (px, cy, H + .06)
    vs, n, k = [], 70, 34  # the cover, thrown back
    X0 = x0 + (x1 - x0) * .36
    for j in range(k + 1):
        for i in range(n + 1):
            u, v = i / n, j / k * 2 - 1
            X = X0 + (x1 - .12 - X0) * u + .05 * math.sin(v * 3 + 1) * (1 - u)
            half = (y1 - y0) / 2 + .02
            q = v * (half + .16)
            over = max(0, abs(q) - half)
            z = H + .045 + .014 * math.sin(u * 19 + v * 4) * math.sin(v * 5 + 2) + .04 * math.exp(-(u / .05) ** 2) - over * .95
            vs.append((X, cy + math.copysign(min(abs(q), half) + over * .14, q), z))
    obj('cover', vs, grid_faces(n, k), M[cover], True)
    if straps:
        for u in (.42, .74):
            X = x0 + (x1 - x0) * u
            tube([(X, y0 - .03, H - .14), (X, y0 - .02, H + .05), (X, cy, H + .085), (X, y1 + .02, H + .04)], .03, M['leather'], res=6).scale.z = 1
            box((X, cy - .12, H + .12), (.09, .07, .012), M['brass'], .003)
    return x0, x1, y0, y1


def skein(pts, r=.02, m='rubber'):
    """a cable left on the floor. points in game units"""
    tube([P(x, y, r + .002) for x, y in pts], r, M[m], res=14)


def corr():
    floor('boards', '#37271d', w=.24, across=True, stain=.5)
    wall('paper', '#8d7484')
    dado(32, 608)
    moulding(32, 608, 64, [(0, 0), (.03, 0), (.05, .03), (.05, .05), (0, .06)], M['oakh'], 2.16)
    cutaway()
    rug(66, 584, 180, 238, 'runner', rot=.25)
    sprite('door', lambda: door_back(160))
    for x in (96, 232, 400, 552):  # gas brackets, long dead
        X = P(x, 64).x
        tube([(X, -.02, 1.5), (X, -.14, 1.46), (X, -.16, 1.56)], .012, M['dull'])
        lathe((X, -.16, 1.56), [(.02, 0), (.05, .03), (.045, .1), (.03, .14), (.028, .14), (.04, .1), (0, .03)], M['ceramic'], 16)
    papers((548, 177, .5), (552, 222, -.5), (500, 316, 1.0))

    def shelf():  # the candle stands on a bracket by the wall
        p = P(43, 262)
        turned((p.x, p.y, 0), (p.x, p.y, .58), [(0, .12), (.04, .12), (.07, .03), (.4, .04), (.5, .025), (.94, .03), (1, .05)], M['oak'], 16)
        lathe((p.x, p.y, .58), [(0, 0), (.16, 0), (.165, .02), (0, .025)], M['oak'], 26)
        return p
    p = shelf()
    F = []
    state('cand', lambda: F.append(candle(p.x, p.y, .605, .16, True, 'wax', 'brass', .024)), rect=(0, 110, 250, 260), light=lambda: point(Vector(F[0]) + Vector((.02, -.05, .2)), .04, '#ffac62', 60))
    q = P(41, 190)

    def pinned(m):
        def fn():
            g = [(-.16 + .32 * u + .02 * math.sin(v * 4), -.2 + .4 * v, LOW + .012 + .03 * math.sin(u * 3 + 1) * u + .004 * math.sin(v * 9)) for v in [j / 8 for j in range(9)] for u in [i / 8 for i in range(9)]]
            obj('note', [(q.x - .14 + a, q.y + b, c) for a, b, c in g], grid_faces(8, 8), M[m], True)
            for k in range(6):
                tube([(q.x - .24, q.y + .12 - k * .045, LOW + .05), (q.x - .06, q.y + .12 - k * .045, LOW + .06)], .003, M['ink'], res=1)
        return fn
    state('n1', pinned('paper'))
    state('n3', pinned('linen'))

    def sib():
        for k in range(4):
            x = 106 + k * 128
            portrait(x, 10, 44, 34, (3, 0, 0, 3)[k], 'dull', flat=(358, .13, 38))
    state('sib', sib, pad=4)

    def scratches():
        C = mat('scr', '#8a7355', .9, spec=.05)
        for j in range(3):
            for i in range(9):
                a = P(317 + i * 3.2, 322 + j * 4.6, .004)
                tube([a, a + Vector((R.uniform(-.02, .05), -.1, 0))], .006, C, res=1)
    state('scr', scratches)
    night('#39404a', 1.5)
    light(lambda: area(P(320, 340, 2.2), 1.6, '#707c92', 14, P(320, 200)))


def lockbox(x, y, z):
    box((x, y, z), (.1, .62, .34), M['brass'], .014)
    for i in (-1, 0, 1):
        lathe((x - .05, y + i * .18, z), [(0, 0), (.075, 0), (.075, .02), (.05, .03), (.045, .06), (0, .065)], M['dull'], 22, (0, math.radians(-90), 0))


def archive():
    floor('parquet')
    wall('paper', '#cf8d84')
    dado(32, 608, .42, panels=False)
    moulding(32, 608, 64, [(0, 0), (.03, 0), (.05, .03), (.05, .05), (0, .06)], M['oakh'], 2.2)
    cutaway(left=True, right=True)

    def shut():
        slab(608, 644, 166, 234, -.1, LOW, M['cut'], .012)
        slab(608, 609.5, 166, 234, 0, LOW + .004, M['oak'], .004)
        p = P(613, 200)
        lockbox(p.x, p.y, LOW + .16)
    plug = group(shut)
    state('open', hide=plug)
    for k, i in enumerate((1, 3, 2, 0, 4)):
        sprite('f%d' % i, lambda: portrait(100, 4, 56, 54, i))
    for k in range(5):  # hooks, and the darker paper the frames have kept
        X = P(128 + k * 88, 64).x
        obj('mark', [(X + a, -.003, b) for a, b in ((-.6, .25), (.6, .25), (.6, 2.0), (-.6, 2.0))], [(0, 1, 2, 3)], M.setdefault('mark', mat('mark', '#1c120f', .95, var=.2, scale=4, spec=.03)))
    X = P(564, 64).x  # a sixth mark, where nothing hangs
    obj('mark', [(X + a, -.003, b) for a, b in ((-.52, .25), (.52, .25), (.52, 2.0), (-.52, 2.0))], [(0, 1, 2, 3)], mat('mark6', '#33211b', .95, var=.2, scale=4, spec=.03))
    state('you', lambda: portrait(540, 4, 48, 54, 5))
    rug(160, 480, 150, 296, 'rug_gal', rot=.5)
    F = []

    def d():
        x, y, z = desk(96, 200, 100, 44)
        book(x, y - .02, z + .004, -.04, '#1f2a22', .24, .32, open_=True)
        lathe((x + .6, y + .08, z), [(0, 0), (.05, 0), (.055, .03), (.03, .055), (0, .06)], M['ceramic'], 18)
        turned((x + .6, y + .08, z + .03), (x + .72, y + .14, z + .26), [(0, .003), (.4, .006), (.8, .02), (1, .002)], M['linen'], 6)
        F.append(candle(x - .85, y + .12, z, .13))
    solid(244, d)
    c = P(515, 298)
    LP = mat('loosep', '#5d4029', .5, var=.2, scale=2, stretch=(11, .8, 1), dirt='#080504')
    box((c.x, c.y, .004), (.6, .6, .004), M['soot'], 0)
    for i in range(4):  # a square of the floor that has been lifted before
        box((c.x - .2 + i * .135, c.y + .02 * i, .02 + .02 * i), (.125, .54, .03), LP, .004, (.02, -.12, .06))
    papers((282, 222, .6),)
    book(P(560, 120).x, P(560, 120).y, 0, .4, SPINES[5], .2, .28, .05)
    night('#453c3c', 2.0)
    light(lambda: point(F[0], .012, '#ffb26c', 26))
    light(lambda: area(P(320, 110, 2.6), 2.4, '#b08a72', 60, P(320, 60)))


def whisper():
    floor('boards', '#4a423a', w=.22, across=True, stain=.6)
    wall('paper', '#8f8aa0')
    moulding(32, 608, 64, [(0, 0), (.04, 0), (.04, .16), (.03, .2), (0, .2)], M['paintedh'])
    cutaway(right=True, skirt='painted')
    C = mat('chalk', '#8f8a80', 1, var=.3, scale=30, spec=0)
    c = P(312, 212)
    for r in (1.0, 1.45, 1.9, 2.35, 2.8):  # rings around the chair, drawn from the inside out
        a0, n = R.uniform(0, 6), 40
        tube([(c.x + r * math.cos(a0 + i * 5.9 / n) + R.uniform(-.012, .012), c.y + r * .9 * math.sin(a0 + i * 5.9 / n), .004) for i in range(n + 1)], .008, C, [R.uniform(.2, 1.1) for _ in range(n + 1)], 3)

    def seat():
        p = P(312, 200)
        child_chair(p.x, p.y + .06, 0, 'walnut', 1.5)
        doll(p.x, p.y - .03, .42, 1.75, key='w')
    solid(214, seat)
    solid(140, lambda: bed(80, 90, 90, 50, 'painted', 'cloth', .46))
    for x, z, r in ((420, 1.4, .13), (452, 1.1, .08), (508, 1.5, .16), (250, 1.5, .1), (566, 1.0, .07)):  # spirals scratched into the paper
        X = P(x, 64).x
        tube([(X + r * (1 - t / 40) * math.cos(t * .5), -.004, z + r * (1 - t / 40) * math.sin(t * .5)) for t in range(40)], .006, M['ink'], res=2)
    papers((520, 300, .4), (110, 290, 1.2))
    night('#3f4452', 1.9)
    light(lambda: area(P(312, 190, 3), 1.2, '#a7b0cc', 46, P(312, 206)))
    light(lambda: area(P(634, 200, .8), .7, '#8f9ca6', 14, P(540, 214)))


ROOMS = dict(corr=corr, archive=archive, whisper=whisper)
