"""Stages 5 and 6: the two halls, the observer's study, the heart of the manor and the machine.
Also what Cycle 02 and the maze borrow: mourners, lockers, noisemakers, the engine."""
from rooms_4 import *

UP = (math.radians(90), 0, 0)


def mourner(x, y, z=0, s=1, a=0, m='pale', pose=0):
    """a veiled stone woman. pose 0: her hands cover her face. 1: they do not"""
    def fn():
        st = .016
        lo = (-.55, -.75, 0)
        g = grid(lo, (.55, .5, 1.95), st)
        X, Y, Z = g
        A = [np.abs(X), Y, Z]
        ang = np.arctan2(Y, X)
        b = capsule(g, (0, .02, .02), (0, .02, 1.0), .3, .15)
        b = smin(b, ellipsoid(g, (0, .02, 1.16), (.2, .12, .13)), .08)
        b = smin(b, ellipsoid(g, (0, -.02, 1.45), (.1, .115, .135)), .05)
        veil = np.abs(capsule(g, (0, .05, 1.47), (0, .1, .85), .135, .25)) - .012
        veil = np.maximum(veil, -(Y + .03 - (1.5 - Z) * .04))
        b = smin(b, veil, .03)
        fold = .014 * np.sin(ang * 13 + Z * 2.5) + .008 * np.sin(ang * 29 + 1 + Z * 1.2)
        b = b + fold * np.clip(1.25 - Z, 0, 1)
        if pose:  # reaching
            arm = smin(capsule(A, (.18, 0, 1.16), (.27, -.26, 1.3), .065, .05), capsule(A, (.27, -.26, 1.3), (.2, -.55, 1.46), .05, .032), .02)
            for k in range(4):
                arm = smin(arm, capsule(A, (.2, -.55, 1.46), (.145 + k * .034, -.68, 1.52 - abs(k - 1.5) * .012), .017, .009), .01)
            b = smin(b, arm, .025)
            b = np.maximum(b, -ellipsoid(g, (0, -.13, 1.395), (.028, .05, .045)))
            b = np.maximum(b, -ellipsoid(A, (.04, -.13, 1.475), (.02, .03, .016)))
        else:
            arm = smin(capsule(A, (.18, 0, 1.15), (.21, -.17, .98), .066, .054), capsule(A, (.21, -.17, .98), (.06, -.15, 1.36), .05, .034), .02)
            b = smin(b, arm, .025)
            b = smin(b, ellipsoid(A, (.043, -.135, 1.43), (.036, .02, .075)), .012)
            for k in range(3):
                b = np.maximum(b, -capsule(A, (.026 + k * .019, -.165, 1.44), (.024 + k * .017, -.16, 1.5), .0035, .0035))
        sculpt('mourner', np.maximum(b, -(Z - .004)), lo, st, M[m])
    return placed(fn, x, y, z, a, s)


def plinth(x, y, w, h, H, m='stone'):
    x0, x1, y0, y1 = fit(x, y, w, h, H)
    y1 = min(y1, y0 + (x1 - x0))
    cx, cy = (x0 + x1) / 2, (y0 + y1) / 2
    box((cx, cy, .07), (x1 - x0, y1 - y0, .14), M[m], .02)
    box((cx, cy, H / 2), (x1 - x0 - .14, y1 - y0 - .14, H), M[m], .02)
    box((cx, cy, H - .05), (x1 - x0 - .02, y1 - y0 - .02, .1), M[m], .025)
    return cx, cy, H


def wall_mirror(x=270, y=4, w=100, h=56):
    """the big hall mirror. the game draws what it shows"""
    X, z, W, H = P(x + w / 2, 64).x, wallz(y + h / 2), w / PX, wallz(y) - wallz(y + h)
    G = M['gilt']
    for k, (o, d) in enumerate(((0, .06), (.05, .09), (.11, .06))):
        for s in (-1, 1):
            box((X + s * (W / 2 - .05 - o), -d / 2, z), (.07, d, H - o * 2), G, .016)
            box((X, -d / 2, z + s * (H / 2 - .05 - o)), (W - o * 2, d, .07), G, .016)
    for sx in (-1, 1):
        for sz in (-1, 1):
            for k in range(6):
                a = math.atan2(sz, sx) + (k - 2.5) * .5
                lathe((X + sx * (W / 2 - .09) + math.cos(a) * .07, -.1, z + sz * (H / 2 - .09) + math.sin(a) * .06), [(0, -.016), (.024, -.006), (.026, .006), (0, .016)], G, 10, UP)
    box((X, -.02, z), (W - .28, .01, H - .28), mat('mirw', '#10191b', .06, var=.1, spec=.9), 0)


def locker(x, y, w=36, h=56):
    """a steel cupboard, tall enough to stand in"""
    def fn():
        x0, x1, y0 = P(x + 1, 0).x, P(x + w - 1, 0).x, P(0, y + h).y
        cx, W, D_, H = (x0 + x1) / 2, x1 - x0, .5, 1.95
        T = M['teal']
        box((cx, y0 + D_ / 2, H / 2 + .03), (W, D_, H - .06), T, .012)
        box((cx, y0 + D_ / 2, .03), (W - .06, D_ - .06, .06), M['iron'], 0)
        box((cx, y0 - .008, H / 2 + .03), (W - .08, .02, H - .16), T, .008)
        for i in range(6):
            box((cx, y0 - .022, 1.72 - i * .055), (W * .58, .018, .022), M['dark'], 0, (.5, 0, 0))
            box((cx, y0 - .024, 1.744 - i * .055), (W * .6, .014, .01), T, 0, (.5, 0, 0))
        box((cx + W * .34, y0 - .04, 1.06), (.05, .05, .2), M['steel'], .008)
        box((cx - W * .08, y0 - .022, 1.3), (.26, .008, .1), M['paper'], 0, (0, .03, 0))
        for z in (.4, 1.55):
            box((cx - W * .46, y0 - .02, z), (.04, .04, .14), M['steel'], .006)
    solid(y + h, fn)


def lure(kind, x, y):
    """the things that make a noise, 36 x 32"""
    def fn():
        x0, x1, y0, y1 = fit(x, y, 36, 32, .5)
        cx, cy, W, B = (x0 + x1) / 2, (y0 + y1) / 2, M['walnut'], M['brass']
        if kind in ('radio', 'bell', 'tea'):
            lathe((cx, cy, .48), [(0, 0), (.36, 0), (.38, .015), (.36, .03), (0, .03)], W, 36)
            turned((cx, cy, .1), (cx, cy, .48), [(0, .06), (.2, .03), (.5, .05), (.8, .03), (1, .1)], W, 14)
            for k in range(3):
                a = k * math.tau / 3 - math.pi / 2
                tube([(cx, cy, .2), (cx + .16 * math.cos(a), cy + .16 * math.sin(a), .13), (cx + .3 * math.cos(a), cy + .3 * math.sin(a), .02)], .025, W, [1.2, 1, .8])
        if kind == 'radio':
            radio_set(cx, cy + .05, .51, .5, .62)
        elif kind == 'bell':
            lathe((cx, cy, .51), [(0, 0), (.15, 0), (.16, .02), (0, .02)], W, 28)
            lathe((cx, cy, .54), [(.13, 0), (.135, .01), (.1, .09), (.05, .13), (0, .14)], B, 30)
            lathe((cx, cy, .67), [(0, 0), (.02, 0), (.02, .03), (0, .04)], B, 12)
        elif kind == 'tea':
            lathe((cx - .02, cy + .05, .51), [(0, 0), (.07, 0), (.12, .07), (.11, .14), (.05, .19), (.052, .2), (.018, .22), (.024, .245), (0, .26)], M['ceramic'], 26)
            tube([(cx + .09, cy + .05, .57), (cx + .17, cy + .05, .64), (cx + .19, cy + .05, .7)], .015, M['ceramic'], [1.2, .9, .7])
            for s in (-.22, .2):
                lathe((cx + s, cy - .14, .51), [(0, 0), (.08, .004), (.085, .01), (.04, .01), (.03, .02), (.045, .07), (.04, .07), (0, .02)], M['ceramic'], 18)
        elif kind == 'valve':
            for s, t in ((-.22, 'rust'), (.05, 'steel')):
                turned((cx + s, cy + .1, 0), (cx + s, cy + .1, 1.35), [(0, .08), (1, .08)], M[t], 18)
                for z in (.06, .7, 1.3):
                    turned((cx + s, cy + .1, z - .03), (cx + s, cy + .1, z + .03), [(0, .12), (1, .12)], M[t], 18)
            pipe([(cx + .05, cy + .1, .7), (cx + .05, cy - .16, .7)], .05, 'steel')
            wheel(cx + .05, cy - .24, .7, .26, 'red', -.2)
        elif kind == 'bars':
            for i in range(6):
                turned((cx - .38 + i * .15, cy, 0), (cx - .38 + i * .15, cy, 1.1), [(0, .022), (1, .022)], M['iron'], 10)
            for z in (.06, .55, 1.08):
                box((cx, cy, z), (.88, .05, .05), M['iron'], .006)
        elif kind == 'pipes':
            for s, t, h_ in ((-.26, 'rust', 1.2), (-.02, 'steel', 1.45), (.22, 'rust', 1.05)):
                turned((cx + s, cy + .08, 0), (cx + s, cy + .08, h_), [(0, .08), (1, .08)], M[t], 18)
                for z in (.05, h_ * .6, h_ - .04):
                    turned((cx + s, cy + .08, z - .03), (cx + s, cy + .08, z + .03), [(0, .115), (1, .115)], M[t], 18)
            turned((cx + .34, cy - .12, .02), (cx + .06, cy - .2, .03), [(0, .02), (.8, .02), (.82, .04), (1, .04)], M['iron'], 8)
        elif kind == 'bucket':
            lathe((cx, cy, 0), [(0, .01), (.2, .01), (.27, .4), (.285, .41), (.255, .41), (.19, .04), (0, .04)], M['steel'], 32)
            for z in (.1, .33):
                lathe((cx, cy, z), [(.2 + z * .165, 0), (.215 + z * .165, 0), (.215 + z * .165, .02), (.2 + z * .165, .02)], M['iron'], 32)
            tube([(cx - .27, cy, .39), (cx - .22, cy - .2, .46), (cx, cy - .29, .44), (cx + .22, cy - .2, .46), (cx + .27, cy, .39)], .01, M['iron'])
    solid(y + 32, fn)


def radio_set(x, y, z, w, h, on=False, m='walnut', deep=.62):
    """a cathedral wireless; x, y is the middle of its foot"""
    D_, n = w * deep, 20
    pr = [(w / 2 * c, h * .5 + h * .5 * s) for c, s in [(math.cos(math.pi * i / n), math.sin(math.pi * i / n)) for i in range(n + 1)]]
    pr = [(w / 2, 0)] + pr + [(-w / 2, 0)]
    vs = [(x + a, y + q * D_ / 2, z + b) for q in (-1, 1) for a, b in pr]
    N = len(pr)
    bevel(obj('case', vs, [tuple(range(N)), tuple(range(N, 2 * N))[::-1]] + [(i, N + i, N + (i + 1) % N, (i + 1) % N) for i in range(N)], M[m]), .008, 2)
    f = y - D_ / 2 - .004
    r = w * .31
    lathe((x, f, z + h * .62), [(0, 0), (r, 0), (r, .006), (0, .006)], M['cloth'], 34, UP)
    lathe((x, f - .004, z + h * .62), [(r, 0), (r * 1.1, 0), (r * 1.1, .012), (r, .012)], M['brass'], 34, UP)
    for i in range(-2, 3):
        hh = math.sqrt(max(0, r * r - (i * r * .36) ** 2))
        box((x + i * r * .36, f - .008, z + h * .62), (r * .1, .012, hh * 2), M[m], .002)
    box((x, f - .003, z + h * .2), (w * .6, .006, h * .13), glow('dial' + str(on), '#ffc070', 3.2 if on else .35), 0)
    for i in range(9):
        box((x - w * .26 + i * w * .065, f - .008, z + h * .2), (.004, .002, h * (.09 if i % 4 == 0 else .05)), M['ink'], 0)
    for s in (-1, 1):
        lathe((x + s * w * .3, f - .004, z + h * .07), [(w * .05, 0), (w * .05, .03), (w * .035, .04), (0, .04)], M['brass'], 16, UP)
    box((x, y, z + .012), (w + .03, D_ + .03, .024), M[m], .005)


def inlay(x, y, r, m='dull', hands=(7.6, 1.2)):
    """a clock face let into the floor"""
    c = P(x, y, .004)
    k = .86
    for a, b in ((r, r - .05), (r * .72, r * .72 - .025), (r * .3, r * .3 - .025)):
        n = 96
        vs = [(c.x + q * math.cos(t), c.y + k * q * math.sin(t), .004) for q in (a, b) for t in [i * math.tau / n for i in range(n)]]
        obj('ring', vs, [(i, (i + 1) % n, n + (i + 1) % n, n + i) for i in range(n)], M[m])
    for i in range(12):
        t = i * math.tau / 12
        n = 1 if i % 3 else 2
        for j in range(n):
            off = (j - (n - 1) / 2) * .13
            d = Vector((math.sin(t), math.cos(t), 0))
            e = Vector((math.cos(t), -math.sin(t), 0))
            q = [d * (r * .77) + e * (off - .04), d * (r * .93) + e * (off - .04), d * (r * .93) + e * (off + .04), d * (r * .77) + e * (off + .04)]
            obj('num', [(c.x + v.x, c.y + v.y * k, .004) for v in q], [(3, 2, 1, 0)], M[m])
    for h_, l, w in ((hands[0] / 12 * math.tau, .5, .13), (hands[1] / 12 * math.tau, .68, .09)):
        d, e = Vector((math.sin(h_), math.cos(h_), 0)), Vector((math.cos(h_), -math.sin(h_), 0))
        q = [d * -.2 * r * .4 + e * w * .4, d * r * l * .5 + e * w, d * r * l, d * r * l * .5 - e * w, d * -.2 * r * .4 - e * w * .4]
        obj('hand', [(c.x + v.x, c.y + v.y * k, .006) for v in q], [(0, 1, 2, 3, 4)], M['iron'])


def engine(y=132, cables=True):
    """Mnemos: a Victorian cabinet built around something that still beats"""
    y0, S, T = P(0, y).y, M['steel'], M['teal']
    W, D_, H = 3.7, 1.15, 1.72
    box((0, y0 + D_ / 2, .06), (W + .16, D_ + .1, .12), M['iron'], .02)
    for s in (-1, 1):
        box((s * (W / 2 - .56), y0 + D_ / 2, H / 2), (1.12, D_, H), T, .02)
        box((s * (W / 2 - .56), y0 - .008, H / 2 + .02), (.92, .03, H - .3), S, .012)
        for i in range(8):
            box((s * (W / 2 - .56), y0 - .03, .34 + i * .105), (.7, .02, .045), M['dark'], 0, (.5, 0, 0))
        for i in range(4):
            X = s * (W / 2 - .3 - i * .17)
            lathe((X, y0 - .025, H - .28), [(0, 0), (.045, 0), (.045, .015), (.03, .03), (0, .034)], M['brass'], 16, UP)
        for a in (.06, 1.06):
            for z in (.2, .6, 1.0, 1.4):
                lathe((s * (W / 2 - a), y0 - .012, z), [(.026, 0), (.02, .014), (0, .02)], M['dull'], 8, UP)
        turned((s * (W / 2 + .2), y0 + .5, 0), (s * (W / 2 + .2), y0 + .5, 3), [(0, .13), (1, .13)], M['steel'], 22)
        for z in (.3, 1.2, 2.1):
            turned((s * (W / 2 + .2), y0 + .5, z - .05), (s * (W / 2 + .2), y0 + .5, z + .05), [(0, .18), (1, .18)], M['dull'], 22)
    r, zc, n = .62, .98, 28  # the arched window
    arc = [(r * math.cos(math.pi * i / n), zc + r * math.sin(math.pi * i / n)) for i in range(n + 1)]
    out = [(r, .16)] + arc + [(-r, .16)]
    box((0, y0 + .55, H / 2), (1.5, .04, H), M['dark'], 0)
    sp = [(x, z) for x, z in arc]
    vs = [(x, y0, z) for x, z in sp] + [(x, y0, H) for x, z in sp]  # the plate around the arch
    obj('spandrel', vs, [(i, i + 1, n + 2 + i, n + 1 + i) for i in range(n)], T).modifiers.new('s', 'SOLIDIFY').thickness = .05
    for s in (-1, 1):
        box((s * (r + .075), y0 + .02, H / 2), (.16, .06, H), T, .004)
    box((0, y0 + .02, .1), (1.4, .06, .14), T, .004)
    tube([(x, y0 - .02, z) for x, z in out], .045, M['brass'], res=4)
    box((0, y0 + D_ / 2, H - .01), (1.5, D_, .06), T, .01)
    box((0, y0 + .5, .8), (1.3, .02, 1.5), glow('tankglow', '#2f6f6c', .5), 0)  # dim green water
    lo, st = (-.42, -.3, -.5), .014
    g = grid(lo, (.42, .3, .5), st)
    X, Y, Z = g
    b = smin(ellipsoid(g, (.02, 0, -.04), (.25, .19, .25)), ellipsoid(g, (-.06, 0, -.2), (.13, .13, .16)), .08)
    b = smin(b, ellipsoid(g, (-.14, 0, .12), (.13, .13, .12)), .06)
    b = smin(b, ellipsoid(g, (.15, 0, .13), (.12, .12, .11)), .06)
    for p, q, w in (((.04, 0, .1), (.1, 0, .44), .06), ((-.05, .02, .1), (-.18, 0, .42), .05), ((.1, 0, .36), (.3, 0, .4), .035), ((-.2, 0, .05), (-.38, 0, .16), .035), ((.2, 0, -.05), (.4, 0, -.16), .03)):
        b = smin(b, capsule(g, p, q, w, w * .7), .04)
    b = b + .006 * np.sin(X * 34 + Z * 20) * np.sin(Z * 30 - X * 12)
    o = sculpt('heart', b, lo, st, mat('heart', '#4d1512', .3, var=.4, scale=6, spec=.6, coat=.3))
    o.location = (0, y0 + .26, .84)
    V = mat('vein', '#2a0b0c', .35, var=.2)
    for pts in ([(-.2, -.18, .06), (-.05, -.2, -.06), (.04, -.19, -.2)], [(.2, -.16, .08), (.1, -.2, -.04), (.03, -.2, -.16)], [(-.12, -.19, -.0), (-.16, -.17, -.14)]):
        tube([(a, y0 + .26 + b_ * 1.02, .84 + c) for a, b_, c in pts], .013, V, [1, .8, .4])
    box((0, y0 - .03, .12), (.9, .03, .13), M['brass'], .006)
    up = y0 + D_ - .6  # the tower behind
    box((0, up + .3, 2.3), (W - .3, .6, 1.5), T, .02)
    box((0, up - .01, 2.22), (W - .5, .03, .72), S, .012)
    for i in range(6):
        X = (i - 2.5) * .55
        lathe((X, up - .02, 2.22), [(0, 0), (.23, 0), (.24, .03), (.22, .05), (.2, .03), (0, .03)], M['brass'], 34, UP)
        lathe((X, up - .05, 2.22), [(0, 0), (.195, 0), (.195, .004), (0, .004)], M['enamel'], 34, UP)
        for k in range(9):
            a = (k / 8 - .5) * 4.2
            box((X + .155 * math.sin(a), up - .056, 2.22 + .155 * math.cos(a)), (.008, .002, .035), M['ink'], 0, (0, a, 0))
        a = (.9, -1.2, .3, -.5, 1.4, -1.7)[i]
        tube([(X, up - .06, 2.22), (X + .14 * math.sin(a), up - .06, 2.22 + .14 * math.cos(a))], .007, M['red'], [1, .5], 1)
    for x, w in ((-2.9, .06), (-2.6, .045), (2.6, .05), (2.95, .06)):
        tube([(x, -.1, 2.9), (x, -.1, 1.5), (x * .9, -.5, 1.0), (math.copysign(W / 2 + .1, x), y0 + .9, .9)], w, M['rubber'])
    if cables:
        for s in (-1, 1):
            for k in range(4):
                a = s * (.5 + k * .42)
                x1, yy = a * 2.1 + s * .3, y0 - 1.2 - (3 - k) * .62 + R.uniform(-.1, .1)
                tube([(a, y0 + .05, .22), (a * 1.15, y0 - .3, .05), (a * 1.5, (y0 + yy) / 2 - .1, .04), (x1, yy, .04), (x1 + s * .3, yy - .12, .03)], .042 + .012 * (k % 2), M['rubber'], [1, 1, 1, .9, .5])


def console(x, y, w, h, m='teal'):
    """a sloping desk with a screen the game draws on"""
    x0, x1, y0, y1 = fit(x, y, w, h, .82)
    cx, W, D_ = (x0 + x1) / 2, x1 - x0, .62
    box((cx, y0 + D_ / 2, .36), (W - .08, D_ - .06, .72), M[m], .014)
    for s in (-.5, .5):
        box((cx + s * W * .46, y0 + .02, .34), (W * .42, .02, .5), M['steel'], .01)
    ob = obj('top', [(x0, y0 - .03, .7), (x1, y0 - .03, .7), (x1, y0 + D_, 1.0), (x0, y0 + D_, 1.0), (x0, y0 - .03, .64), (x1, y0 - .03, .64), (x1, y0 + D_, .64), (x0, y0 + D_, .64)], [(0, 1, 2, 3), (0, 4, 5, 1), (1, 5, 6, 2), (2, 6, 7, 3), (3, 7, 4, 0)], M['steel'])
    bevel(ob, .012, 2)
    sl = math.atan2(.3, D_ + .03)
    for i in range(9):
        for j in range(2):
            t = .12 + j * .15
            lathe((x0 + .2 + i * (W - .4) / 8, y0 - .03 + t * D_, .7 + t * .3), [(0, 0), (.035, 0), (.03, .02), (0, .024)], M['enamel' if (i + j) % 4 else 'red'], 12, (sl, 0, 0))
    box((cx, y0 + .4, .905), (W - .34, .34, .03), M['iron'], .008, (sl, 0, 0))
    box((cx, y0 + .4, .918), (W - .42, .27, .02), mat('scr_', '#050b0a', .1, var=.1, spec=.8), .006, (sl, 0, 0))


def hall(mir=False, second=False):
    """the entrance hall once more. mir: as the mirror has it, left for right and cold"""
    X = (lambda x: 640 - x) if mir else (lambda x: x)
    floor('boards', '#33433f' if mir else '#4a3525')
    a, b = sorted((X(430), X(470)))
    gap_wall('paper', '#7fb9b6' if mir else '#ffffff', a, b, 50)
    for p, q in ((32, a), (b, 608)):
        dado(p, q, w='grey' if mir else 'oak')
    moulding(32, 608, 64, [(0, 0), (.03, 0), (.05, .03), (.05, .05), (0, .06)], M['greyh' if mir else 'oakh'], 2.2)
    window(a, b, 50)
    for i, x in enumerate((48, 120, 192)):
        portrait(X(x + 56) if mir else x, 4, 56, 56, None if mir else i, 'dull' if mir else 'gilt')
    rug(210, 430, 150, 300, 'rug', '#7fa3a4' if mir else '#ffffff', rot=-.4 if mir else .4)
    if not second:
        wall_mirror()


SCRAPS = ((240, 330), (560, 290), (60, 320))


def scraps(m='paper'):
    for i, (x, y) in enumerate(SCRAPS):
        state('p%d' % i, lambda: papers((x + 15, y + 9, (.5, -.3, .9)[i]), m=m))


def hallR():
    hall()
    cutaway()

    def st(a):
        x, y, z = plinth(150, 150, 44, 56, .5)
        mourner(x, y - .02, z, .95, a)
    fr = solid(206, lambda: st(0))
    state('aside', lambda: st(math.radians(90)), hide=fr)
    scraps()
    night('#3c4248', 2.2)
    moon(450)
    light(lambda: area(P(320, 110, 2.6), 1.5, '#8e98a0', 34, P(320, 130)))


def hallM():
    hall(True)
    cutaway(left=True, skirt='grey', jamb='grey')

    def block_():
        x, y, z = plinth(40, 165, 50, 70, .55, 'pale')
        mourner(x, y - .02, z, 1.05, math.radians(50))
    state('statue', block_, y=235)

    def table():
        x, y, z = desk(400, 200, 70, 40, 'grey', None, .72, 1)
        lathe((x, y, z), [(0, 0), (.34, 0), (.35, .02), (.32, .035), (0, .035)], M['grey'], 40)
        lathe((x, y, z + .035), [(0, 0), (.27, 0), (.27, .012), (0, .014)], M['velvet'], 34)
        dome = lathe((x, y, z + .035), [(.3, 0), (.3, .2), (.27, .33), (.17, .44), (0, .48)], glass('dome', '#bfd6d6', .03), 44)
        dome.visible_shadow = False
        lathe((x, y, z + .515), [(0, 0), (.025, .01), (.03, .03), (0, .06)], M['steel'], 14)
        return x, y, z
    K = []
    solid(240, lambda: K.append(table()))

    def key():
        x, y, z = K[0]
        S = mat('silver', '#b9bec2', .22, 1, var=.1)
        q = z + .07
        tube([(x - .13 + .05 * math.cos(a), y + .045 * math.sin(a), q) for a in [i * math.tau / 20 for i in range(20)]], .012, S, cyclic=True)
        tube([(x - .08, y, q), (x + .17, y, q)], .012, S)
        for d in (.1, .15):
            box((x + d, y - .035, q), (.022, .06, .014), S, .002)
    state('key', key)
    for i, x in enumerate((152, 432)):
        def plate_(on):
            a, b = P(x, 302), P(x + 56, 268)
            cx, cy, h = (a.x + b.x) / 2, (a.y + b.y) / 2, .02 if on else .075
            box((cx, cy, .004), (b.x - a.x + .1, b.y - a.y + .1, .008), M['dark'], 0)
            box((cx, cy, h / 2), (b.x - a.x, b.y - a.y, h), M['pale'], .012)
            for r in (.42, .28):
                tube([(cx + r * math.cos(t), cy + r * .86 * math.sin(t), h + .002) for t in [k * math.tau / 40 for k in range(40)]], .01, glow('lit_', '#8fd8c0', 1.4) if on else M['dark'], cyclic=True, res=2)
        up = group(lambda: plate_(False))
        state('pl%d' % i, lambda: plate_(True), hide=up)
    scraps('linen')
    night('#34494c', 2.3)
    moon(190)
    light(lambda: area(P(435, 214, 2.4), .6, '#a9d0d0', 34, P(435, 214)))
    light(lambda: area(P(320, 110, 2.6), 1.5, '#7aa0a2', 36, P(320, 130)))


def study():
    floor('boards', '#3b2a22', w=.24, across=True, stain=.5)
    wall('paper', '#8fa3c4')
    bookcase(52, 196)
    for a, b in ((196, 608),):
        dado(a, b)
    moulding(196, 608, 64, [(0, 0), (.03, 0), (.05, .03), (.05, .05), (0, .06)], M['oakh'], 2.2)
    cutaway(right=True)
    a, b = P(326, 64).x, P(552, 64).x  # the board: everyone who ever came here
    z0, z1 = .66, 2.1
    box(((a + b) / 2, -.03, (z0 + z1) / 2), (b - a, .05, z1 - z0), M['oakh'], .012)
    box(((a + b) / 2, -.058, (z0 + z1) / 2), (b - a - .12, .01, z1 - z0 - .12), M['sand'], 0)
    pins = []
    for i in range(10):
        x, z, t = a + .42 + i * (b - a - .84) / 9, (1.62, 1.12, 1.5, 1.24, 1.68, 1.1, 1.56, 1.2, 1.64, 1.28)[i], R.uniform(-.1, .1)

        def photo():
            box((0, 0, 0), (.4, .005, .46), M['linen'], .002)
            pm = picture('bp%d' % i, os.path.join(TEX, 'portrait%d_1.png' % ((6, 1, 7, 0, 8, 3, 9, 2, 4, 5)[i])), .4, 0, .3)
            obj('ph', [(-.17, -.005, -.2), (.17, -.005, -.2), (.17, -.005, .2), (-.17, -.005, .2)], [(0, 1, 2, 3)], pm, uvs=[(0, 0), (1, 0), (1, 1), (0, 1)])
        placed(photo, x, -.068, z).rotation_euler = (0, t, 0)
        pins.append((x, -.085, z + .18))
        lathe(pins[-1], [(0, -.01), (.016, 0), (.016, .012), (0, .02)], M['red'], 10, UP)
    TH = mat('thread', '#7d1f1a', .8, var=.1)
    for i, j in ((0, 1), (1, 2), (2, 3), (3, 4), (4, 5), (5, 6), (6, 7), (7, 8), (8, 9), (2, 9), (0, 6)):
        p, q = Vector(pins[i]), Vector(pins[j])
        tube([p, (p + q) / 2 - Vector((0, 0, .05)), q], .007, TH, res=4)
    rug(110, 330, 170, 296, 'rug_std', rot=-.6)
    F = []

    def d():
        x, y, z = desk(150, 190, 110, 50)
        book(x, y - .02, z + .004, .0, '#1d2a40', .25, .33, open_=True)
        papers_at(x - .9, y - .05, z, .25)
        papers_at(x - .72, y + .04, z + .004, -.1)
        for s in (-1, 1):  # spectacles, folded
            tube([(x + .6 + s * .045 + .036 * math.cos(a), y - .12 + .03 * math.sin(a), z + .012) for a in [i * math.tau / 14 for i in range(14)]], .004, M['brass'], cyclic=True, res=2)
        lathe((x + .75, y + .1, z), [(0, 0), (.1, 0), (.11, .02), (.025, .05), (.02, .22), (.03, .24), (0, .24)], M['brass'], 22)  # the desk lamp
        lathe((x + .75, y + .1, z + .22), [(.17, 0), (.15, .06), (.07, .12), (.03, .13)], M['green'], 28)
        F.append((x + .75, y + .04, z + .2))
        turned((x + .28, y + .1, z + .02), (x + .5, y + .16, z + .02), [(0, .02), (.5, .02), (.52, .026), (1, .03)], M['brass'], 12)
    solid(240, d)
    c = P(205, 262)
    child_chair(c.x, c.y - .1, math.pi + .3, 'walnut', 1.4)
    state('p3', lambda: papers((435, 299, .3), m='linen'))

    def shard():
        p = P(415, 310)
        obj('shard', [(p.x - .2, p.y - .06, .02), (p.x + .14, p.y - .12, .015), (p.x + .22, p.y + .05, .03), (p.x - .02, p.y + .16, .045)], [(0, 1, 2, 3)], mat('sh', '#5d7a80', .04, 1, var=.1)).modifiers.new('s', 'SOLIDIFY').thickness = .012
    state('shard', shard)
    papers((470, 180, .3), (506, 224, -.5), (540, 160, 1.2), (462, 240, .8), (376, 130, .2))
    book(P(566, 280).x, P(566, 280).y, 0, .5, SPINES[8], .2, .28, .05)
    night('#3a4250', 1.8)
    light(lambda: point(F[0], .03, '#ffc587', 30))
    light(lambda: area(P(440, 140, 2.7), 1.6, '#8b97b8', 34, P(440, 60)))
    light(lambda: area(P(634, 200, .8), .7, '#8f9ca6', 12, P(540, 214)))


def roots(xs, m='oak'):
    """the house has grown into the stone"""
    for x in xs:
        X, pts, z = P(x, 64).x, [], 2.9
        while z > .1:
            pts.append((X, -.06 - R.uniform(0, .05), z))
            X += R.uniform(-.16, .16)
            z -= R.uniform(.35, .6)
        n = R.uniform(.4, 1.6)
        pts += [(X + R.uniform(-.1, .1), -.3, .05), (X + R.uniform(-.5, .5), -.3 - n, .03)]
        w = R.uniform(.05, .1)
        tube(pts, w, M[m], [1.2 - i * .9 / len(pts) for i in range(len(pts))], 10)
        for k in range(2):
            p = Vector(pts[R.randrange(1, len(pts) - 3)])
            s = R.choice((-1, 1))
            tube([p, p + Vector((s * .2, -.03, -.3)), p + Vector((s * .42, -.02, -.5)), p + Vector((s * .5, 0, -.9))], w * .45, M[m], [1, .8, .5, .2], 8)


def stele(x, k, on):
    """one of the four seals: 0 a clock without hands, 1 an eye, 2 a note, 3 a mirror"""
    cx, y0 = P(x + 18, 0).x, P(0, 110).y
    S, G = M['pale'], glow('sealon', '#93d9b4', 3) if on else M['dark']
    if not on:
        box((cx, y0 + .22, .08), (.9, .5, .16), S, .02)
        box((cx, y0 + .3, .32), (.6, .3, .4), S, .03)
        lathe((cx, y0 + .32, .9), [(0, 0), (.42, 0), (.43, .02), (.43, .2), (.4, .22), (.36, .2), (0, .2)], S, 48, UP)
    f, z, w = y0 + (.085 if on else .11), .9, .022 if on else .018
    def ring_(r, sx=1, sz=1, dz=0, n=36):
        tube([(cx + r * sx * math.cos(a), f, z + dz + r * sz * math.sin(a)) for a in [i * math.tau / n for i in range(n)]], w, G, cyclic=True, res=2)
    if k == 0:
        ring_(.25)
        for i in range(12):
            a = i * math.tau / 12
            lathe((cx + .18 * math.sin(a), f, z + .18 * math.cos(a)), [(0, -.01), (.016, 0), (0, .01)], G, 8, UP)
    elif k == 1:
        for s in (-1, 1):
            tube([(cx - .3, f, z), (cx - .12, f, z + s * .15), (cx + .12, f, z + s * .15), (cx + .3, f, z)], w, G)
        lathe((cx, f + .005, z), [(0, 0), (.08, 0), (.08, .02), (0, .03)], G, 20, UP)
    elif k == 2:
        lathe((cx - .07, f + .005, z - .16), [(0, 0), (.09, 0), (.09, .02), (0, .03)], G, 20, UP)
        tube([(cx + .02, f, z - .15), (cx + .02, f, z + .24)], w, G)
        tube([(cx + .02, f, z + .24), (cx + .1, f, z + .14), (cx + .17, f, z + .1), (cx + .16, f, z + .0)], w * 1.3, G, [1.3, 1, .8, .4])
    else:
        ring_(.2, .78, 1.05, .07)
        tube([(cx, f, z - .14), (cx, f, z - .3)], w * 1.4, G)
        tube([(cx - .06, f, z + .16), (cx + .05, f, z + .02)], w * .6, G)


def door_open(xc, w=72, h=1.93, col='#2c6f6c', k=.8):
    """the same steel doorway standing open on something lit"""
    cx, W2 = P(xc, 64).x, w / PX / 2
    for s in (-1, 1):
        box((cx + s * (W2 - .06), -.04, h / 2), (.12, .1, h), M['teal'], .01)
    box((cx, -.04, h), (W2 * 2, .1, .12), M['teal'], .01)
    box((cx, -.04, h / 2), (W2 * 2 - .2, .02, h - .04), M['dark'], 0)
    for i in range(7):  # a passage going away from us, and a light at the end of it
        t = .86 ** (i * 1.35)
        w_, h_, z0 = (W2 * 2 - .28) * t, (h - .12) * t, .02 + .34 * (1 - t)
        g = glow('beyond%d' % i + col, col, k * (.012, .03, .06, .12, .22, .42, .8)[i])
        box((cx, -.052 - i * .002, z0 + h_ / 2), (w_, .002, h_), g, 0)
        if i:  # the edge of each step down
            box((cx, -.053 - i * .002, z0 + .012), (w_, .002, .02), M['dark'], 0)
    for s in (-1, 1):
        box((cx + s * (W2 - .1), -.34, h / 2), (.06, .62, h - .06), M['steel'], .01, (0, 0, s * -.18))


def core():
    floor('flags', '#494a45')
    wall('stone', '#45443e')
    cutaway(skirt='stone')
    roots((48, 78, 150, 176, 250, 374, 448, 536, 566, 596))
    inlay(320, 216, 3.9)
    sh = group(lambda: (door_back(320, 72, 2.0, 'steel'), [lathe((P(302 + i * 12, 0).x, -.09, 1.66), [(0, 0), (.1, 0), (.11, .02), (.07, .03), (0, .02)], M['brass'], 18, UP) for i in range(4)]))
    off = []
    for k, x in enumerate((90, 190, 390, 490)):
        def st():
            stele(x, k, False)
        solid(110, st)
    state('seals', lambda: (door_open(320, 72, 2.0), [stele(x, k, True) for k, x in enumerate((90, 190, 390, 490))]), hide=sh, light=None)
    locker(60, 110)
    locker(544, 270)
    lure('radio', 470, 110)
    skein([(488, 130), (520, 96), (560, 84), (596, 70)], .02)
    papers((210, 300, .3), (430, 320, 1.0))
    night('#3b4646', 1.7)
    light(lambda: area(P(320, 110, 2.8), 1.8, '#8fa9a4', 62, P(320, 130)))


def shard_stand(x, y):
    def fn():
        p = P(x + 15, y + 24)
        lathe((p.x, p.y, 0), [(0, 0), (.3, 0), (.31, .03), (.24, .06), (.2, .2), (.24, .24), (.2, .26), (0, .24)], M['steel'], 30)
        for k in range(3):
            a = k * math.tau / 3 + .5
            tube([(p.x + .2 * math.cos(a), p.y + .2 * math.sin(a), .24), (p.x + .13 * math.cos(a), p.y + .13 * math.sin(a), .36)], .012, M['brass'], [1, .6])
    solid(y + 30, fn)


def machine():
    floor('plates', '#3f4547')
    wall('steel')
    cutaway(front=320, skirt='steel', jamb='steel')
    wall_pipe(-10, 660, 2.2, .06, 'steel')
    wall_pipe(-10, 660, 2.02, .03, 'brass')
    inlay(320, 250, 3.6, hands=(10.3, 5.2))
    solid(132, engine)
    solid(200, lambda: console(280, 160, 80, 40))
    for x, y in ((130, 190), (200, 250), (450, 250), (510, 190)):
        shard_stand(x, y)

    def crystal():
        p = P(145, 214)
        g = mat('crystal', '#4f8f90', .08, var=.2, scale=5, spec=1, coat=.6)
        e = g.node_tree.nodes['Principled BSDF']
        e.inputs['Emission Color'].default_value = (*lin('#3c8f90'), 1)
        e.inputs['Emission Strength'].default_value = .5
        for dx, s, t in ((0, 1, .1), (.09, .55, .4), (-.09, .5, -.35)):
            o = lathe((p.x + dx, p.y, .5 if s == 1 else .4), [(0, -.2 * s), (.09 * s, -.06 * s), (.1 * s, .04 * s), (0, .3 * s)], g, 6, (0, t, 0))
            for q in o.data.polygons:
                q.use_smooth = False
    sprite('crystal', crystal)
    locker(60, 280)
    lure('valve', 520, 110)
    night('#34464a', 1.7)
    light(lambda: area(P(320, 150, .9), 1.1, '#5fc0b8', 26, P(320, 230)))
    light(lambda: area(P(320, 120, 2.9), 2.0, '#86a4a8', 50, P(320, 150)))


ROOMS = dict(hallR=hallR, hallM=hallM, study=study, core=core, machine=machine)
