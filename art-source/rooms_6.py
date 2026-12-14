"""Cycle 02. The same house, entered again: the manor's rooms with the laboratory coming through the walls."""
import kit
from rooms_5 import *


def again():
    """keep a room's furniture, drop its puzzle pieces and its light"""
    for q in (kit.STATE, kit.NIGHT, kit.FLAMES):
        q.clear()


def loose_board(x, y):
    """a floorboard somebody has had up, and not put back"""
    slab(x - 1, x + 31, y + 3, y + 14, -.004, .004, M['dark'], 0)
    a, b = P(x + 1, y + 13), P(x + 30, y + 4)
    box(((a.x + b.x) / 2 + .06, (a.y + b.y) / 2, .075), (b.x - a.x, .25, .035), M['oakh'], .006, (math.radians(4), math.radians(-5), .16))
    for s in (-1, 1):
        lathe(((a.x + b.x) / 2 + .06 + s * .3, (a.y + b.y) / 2 + s * .05, .1), [(0, 0), (.014, 0), (.01, .012), (0, .014)], M['iron'], 8)


def wall_cables(xs, y1=110, spread=1.6, w=.035):
    """the laboratory's cables, come through the plaster and down on to the floor"""
    for i, x in enumerate(xs):
        X, s = P(x, 64).x, 1 if i % 2 else -1
        y = P(0, y1 + R.uniform(-10, 14)).y
        tube([(X, .05, 2.5 - i * .05), (X + .02, -.07, 2.35 - i * .05), (X + s * .07, -.06, 1.2), (X + s * .03, -.1, .25), (X + s * .1, -.35, .04)] + [(X + s * (.1 + spread * .6 * t) + .16 * math.sin(t * 5 + i * 2), -.35 + (y + .35) * t, .035) for t in (.2, .4, .6, .8, 1)], w * R.uniform(.7, 1.2), M['rubber'], [1] * 9 + [.7])


def small_key(x, y):
    p, S = P(x + 15, y + 9, .02), M['brass']
    tube([(p.x - .13 + .05 * math.cos(a), p.y + .045 * math.sin(a), .02) for a in [i * math.tau / 18 for i in range(18)]], .012, S, cyclic=True)
    tube([(p.x - .08, p.y, .02), (p.x + .15, p.y + .02, .02)], .012, S)
    for d in (.08, .13):
        box((p.x + d, p.y - .03, .02), (.02, .06, .014), S, .002)


def clock_hand(x, y, l, w, a):
    c, T = P(x + 15, y + 9, .02), Matrix.Rotation(a, 3, 'Z')
    q = [(-l * .3, w * .3), (l * .1, w * .5), (l * .34, w), (l * .5, w * .25), (l * .7, 0), (l * .5, -w * .25), (l * .34, -w), (l * .1, -w * .5), (-l * .3, -w * .3)]
    obj('hand', [c + T @ Vector((u, v, 0)) for u, v in q], [tuple(range(9))[::-1]], M['brass']).modifiers.new('s', 'SOLIDIFY').thickness = .02
    lathe(c, [(0, 0), (w * .9, 0), (w * .9, .02), (0, .024)], M['brass'], 18)


def roses(x=520, y=290):
    """dead roses in a cracked vase on a wine table"""
    def fn():
        p = P(x + 20, y + 32)
        X, Y, W = p.x, p.y, M['walnut']
        lathe((X, Y, .58), [(0, 0), (.36, 0), (.38, .015), (.36, .03), (0, .03)], W, 36)
        turned((X, Y, .1), (X, Y, .58), [(0, .06), (.2, .03), (.5, .05), (.8, .03), (1, .1)], W, 14)
        for k in range(3):
            a = k * math.tau / 3 - math.pi / 2
            tube([(X, Y, .2), (X + .16 * math.cos(a), Y + .16 * math.sin(a), .13), (X + .3 * math.cos(a), Y + .3 * math.sin(a), .02)], .025, W, [1.2, 1, .8])
        lathe((X, Y, .61), [(0, 0), (.07, 0), (.12, .1), (.1, .22), (.05, .3), (.065, .34), (.055, .34), (.04, .3), (0, .28)], M['ceramic'], 28)
        tube([(X - .03, Y - .112, .85), (X + .01, Y - .125, .77), (X - .02, Y - .12, .7), (X + .03, Y - .1, .64)], .004, M['ink'], res=1)
        dry = mat('dryrose', '#4a1c1b', .85, var=.35, scale=20)
        for i in range(7):
            a, l = i * 2.4, R.uniform(.25, .42)
            e = Vector((X + l * .75 * math.cos(a), Y + l * .5 * math.sin(a), .93 + l * (.5 if i % 2 else .12)))
            tube([(X, Y, .9), (X + l * .3 * math.cos(a), Y + l * .2 * math.sin(a), 1.08 + l * .4), e], .007, M['soil'], res=8)
            for k in range(5):
                b = k * math.tau / 5 + i
                lathe(e + Vector((.02 * math.cos(b), .02 * math.sin(b), 0)), [(0, -.035), (.03, -.015), (.034, .01), (.018, .03), (0, .03)], dry, 8, (.4 * math.sin(b), .4 * math.cos(b), 0))
        for i in range(6):
            q = P(x + R.uniform(-6, 44), y + R.uniform(34, 46), .006)
            lathe(q, [(0, 0), (.035, 0), (.03, .006), (0, .008)], dry, 7)
    solid(y + 40, fn)


def bricked(xc=320):
    """the cellar door: the casing is still there. The way is not"""
    door_back(xc)
    cx = P(xc, 64).x
    box((cx, -.05, .88), (1.42, .05, 1.76), mat('mort', '#2b2621', .95, var=.3, bump=.3, bscale=40), 0)
    B = [mat('nb%d' % i, c, .9, var=.25, scale=9, bump=.4, bscale=50, dirt='#0c0907') for i, c in enumerate(('#50332a', '#452b24', '#5a3b2e'))]
    for j in range(19):
        n = 6
        for i in range(n + 1):
            X = cx - .71 + (i + (0 if j % 2 else -.5)) * .25 + .125
            a, b = max(X - .118, cx - .7), min(X + .118, cx + .7)
            if b - a > .03:
                box(((a + b) / 2, -.075 - R.uniform(0, .012), .05 + j * .092), (b - a, .06, .08), B[R.randrange(3)], .008, (0, 0, R.uniform(-.02, .02)))


def foyer2():
    hall(second=True)
    cutaway(left=True, right=True, front=320)
    for q in (296, 344):  # the bolts of the front door
        slab(q - 2, q + 2, 359.5, 367, .058, .07, M['iron'], .003)
    bricked()
    shut = group(lambda: door_back(514, 72, 1.93, 'steel'))
    state('hall', lambda: door_open(514), hide=shut)
    wall_cables((484, 496, 536, 548), 118, 1.2)
    skein([(552, 110), (566, 130), (578, 150), (606, 158)], .035)
    skein([(548, 122), (560, 142), (584, 156), (606, 152)], .025)
    loose = group(lambda: None)
    state('b1', lambda: loose_board(180, 290), hide=loose)
    state('b2', lambda: loose_board(400, 320))
    roses()
    for i, a in enumerate((-.09, -.045, 0, .045, .09)):
        sprite('rock%d' % i, lambda: rocking(a))
    papers((512, 150, .4), (500, 172, 1.2), (470, 196, -.3), (120, 110, .8))
    night('#344248', 1.9)
    moon(450, 420)
    light(lambda: area(P(514, 120, 2.2), .8, '#7fc4c4', 16, P(514, 110)))


def library2():
    library()
    again()
    locker(44, 250)
    lure('bell', 500, 110)

    def drawer():
        x0, x1, y0, y1 = fit(230, 222, 40, 30, .55)
        y1 = max(y1, y0 + .42)
        cx, cy = (x0 + x1) / 2, (y0 + y1) / 2
        box((cx, cy, .3), (x1 - x0 - .06, y1 - y0 - .04, .46), M['walnut'], .01)
        box((cx, cy, .54), (x1 - x0, y1 - y0, .03), M['walnuth'], .008)
        fielded(cx, y0 + .02, .32, x1 - x0 - .16, .3, M['walnut'], M['walnuth'])
        for s in (-1, 1):
            for t in (y0 + .06, y1 - .06):
                turned((cx + s * ((x1 - x0) / 2 - .07), t, 0), (cx + s * ((x1 - x0) / 2 - .07), t, .1), [(0, .02), (1, .035)], M['walnut'], 10)
        lathe((cx, y0 - .0, .38), [(.008, 0), (.024, .02), (0, .03)], M['brass'], 12, UP)
        box((cx, y0 - .004, .29), (.05, .01, .07), M['brass'], .004)
        box((cx, y0 - .012, .285), (.01, .004, .03), M['ink'], 0)
    solid(252, drawer)
    state('hand', lambda: clock_hand(180, 290, .42, .07, .5))

    def behind():
        p = P(415, 329)
        book(p.x, p.y, 0, .25, '#4c1a20', .22, .3, .06)
        papers((426, 324, .9))
    state('card', behind)
    for i in range(9):  # the books have been going through themselves
        p = P(R.uniform(150, 560), R.choice((R.uniform(84, 100), R.uniform(304, 340))))
        book(p.x, p.y, 0, R.uniform(0, 6), SPINES[i], R.uniform(.16, .21), R.uniform(.24, .3), .05, open_=i % 3 == 0)
    papers((300, 140, .4), (284, 262, 1.2), (338, 244, .2), (548, 236, .8), (466, 98, .1), (200, 128, 2), (360, 112, 1.6))
    skein([(606, 92), (580, 100), (566, 128), (584, 148), (606, 150)], .03)
    wall_cables((592, 602), 90, .5, .03)
    night('#36444a', 2.0)
    light(lambda: area((0, -.3, .36), .6, '#ff7a35', 34, P(320, 200)))
    light(lambda: area(P(320, 120, 2.8), 1.8, '#7d979c', 30, P(320, 180)))
    light(lambda: area(P(634, 200, .8), .7, '#7fa4a6', 14, P(540, 214)))


def dining2():
    dining()
    again()
    locker(44, 240)
    lure('tea', 520, 260)
    state('hand', lambda: clock_hand(120, 290, .58, .05, -.35))
    state('key', lambda: small_key(500, 300))

    def plate_():
        p = P(345, 329)
        lathe(p + Vector((0, 0, .004)), [(0, 0), (.1, 0), (.17, .02), (.175, .026), (.15, .024), (.1, .01), (0, .01)], M['ceramic'], 30, (.06, .04, 0))
        papers((351, 332, .5))
    state('plate', plate_)
    wall_cables((176, 186, 196), 100, .9, .03)
    skein([(204, 100), (190, 118), (156, 128), (110, 124), (70, 140), (36, 150)], .03)
    papers((560, 330, .3), (90, 320, 1))
    night('#36444a', 1.9)
    for i in range(7):
        light(lambda i=i: point(((i - 3) * .78, P(0, 219).y, 1.02), .012, '#ffb26c', 9))
    light(lambda: area(P(6, 200, .8), .7, '#7fa4a6', 14, P(110, 214)))


def ctrl2():
    floor('plates', '#3b4345')
    wall('steel', '#414a4a')
    cutaway(left=True, right=True, skirt='steel', jamb='steel')
    wall_pipe(-10, 660, 2.12, .04, 'steel')
    for k in range(4):  # the four screens
        x, z, w, h = P(140 + k * 110, 64).x, wallz(32), 2.0, wallz(8) - wallz(56)
        box((x, -.1, z), (w, .2, h), M['teal'], .03)
        box((x, -.205, z + .03), (w - .18, .02, h - .3), M['iron'], .02)
        box((x, -.218, z + .05), (w - .3, .012, h - .42), mat('crt_', '#06100e', .08, var=.1, spec=.9), .03)
        for i in range(3):
            lathe((x + .5 + i * .16, -.2, z - h / 2 + .075), [(0, 0), (.035, 0), (.03, .03), (0, .035)], M['enamel' if i else 'red'], 12, UP)
        box((x - .5, -.205, z - h / 2 + .075), (.5, .01, .07), M['brass'], .003)
        tube([(x, -.1, z - h / 2), (x, -.14, .1), (x * .9, -.5, .04), (x * .5, -1.6, .035), (x * .16 + .03 * k, P(0, 148).y, .035)], .035, M['rubber'])
    for x0, x1 in ((34, 92), (520, 606)):  # cabinets of relays
        a, b = P(x0, 64).x, P(x1, 64).x
        for i in range(2):
            c, w = a + (b - a) * (i + .5) / 2, (b - a) / 2 - .03
            box((c, -.14, .95), (w, .28, 1.9), M['teal'], .012)
            for j in range(9):
                box((c, -.29, .26 + j * .18), (w - .1, .02, .14), M['iron'], .004)
                for q in range(4):
                    lathe((c + (q - 1.5) * w * .2, -.3, .26 + j * .18), [(0, 0), (.018, 0), (.012, .012), (0, .014)], M['brass' if (q + j) % 3 else 'enamel'], 8, UP)
    p = P(322, 161)  # the brass plate in the floor
    box((p.x, p.y, .012), (1.1, .54, .024), M['brass'], .006)
    for i in range(3):
        box((p.x - .06 * i, p.y + .13 - i * .13, .0255), (.8 - .12 * i, .035, .002), M['ink'], 0)
    for a in (-.49, .49):
        for b in (-.21, .21):
            lathe((p.x + a, p.y + b, .024), [(.02, 0), (.014, .008), (0, .01)], M['dull'], 8)
    c = P(470, 96)  # whoever watched left in a hurry
    placed(lambda: box((0, 0, 0), (.02, .02, .02), M['iron'], 0), c.x, c.y, 0)
    papers((440, 240, .3), (452, 250, 1.4), (200, 280, .7), (140, 120, .2), (388, 300, 2))
    drain(330, 280)
    night('#33464a', 1.6)
    for k in range(4):
        light(lambda k=k: area((P(140 + k * 110, 64).x, -.3, 1.2), 1.2, '#78c8b4', 13, P(140 + k * 110, 130)))
    light(lambda: area(P(320, 150, 2.8), 1.8, '#86a6a8', 30, P(320, 200)))


def cot(x, k):
    """what is left in each cell: a cot, a coat, and the wall they wrote on"""
    y = 1.0
    F, C = M['iron'], mat('coat%d' % k, ('#262a35', '#120e0c', '#262a35', '#2b303c')[k], .95, var=.12, scale=14, spec=.04)
    for s in (-1, 1):
        for yy in (y - .3, y + .3):
            turned((x + s * .52, yy, 0), (x + s * .52, yy, .55 if s < 0 else .4), [(0, .018), (1, .018)], F, 8)
    box((x, y, .32), (1.1, .64, .04), F, .006)
    if k != 1:
        box((x, y, .39), (1.04, .6, .1), M['linen'], .035)
    g = grid((-.4, -.36, -.06), (.4, .36, .2), .016)
    b = smin(capsule(g, (-.2, 0, .02), (.2, -.02, .02), .12, .16), capsule([g[0], np.abs(g[1]), g[2]], (-.14, .12, .02), (.1, .27, -.0), .05, .04), .06)
    b = np.maximum(b, np.abs(g[2] - .03) - .045) + .008 * np.sin(g[0] * 30 + g[1] * 14)
    o = sculpt('coat', b, (-.4, -.36, -.06), .016, C)
    o.location = (x + .08, y - .04, .45 if k != 1 else .36)
    for i in range(7 + k * 3):
        a = x - .42 + (i % 9) * .1
        z = 1.5 - (i // 9) * .3
        tube([(a, 1.378, z), (a + R.uniform(-.03, .03), 1.378, z - R.uniform(.12, .2))], .008, M['enamel'], res=1)


def cell_door(x, open_):
    W, z1, S = 1.5, wallz(9), M['steel']

    def leaf():
        for i in range(8):
            turned((.05 + i * (W - .1) / 7, 0, .04), (.05 + i * (W - .1) / 7, 0, z1 - .04), [(0, .021), (1, .021)], S, 10)
        for z in (.06, .86, z1 - .05):
            box((W / 2, 0, z), (W, .05, .07), M['iron'], .006)
        box((W - .18, -.03, .96), (.26, .07, .3), M['iron'], .01)
        lathe((W - .18, -.06, .98), [(0, 0), (.03, 0), (.03, .01), (0, .012)], M['brass'], 12, UP)
    placed(leaf, x - W / 2, -.06, 0, math.radians(-62) if open_ else 0)


def cell_block():
    floor('concrete', '#454c4d')
    z1, xs = wallz(8), [132 + k * 110 for k in range(4)]
    edges = [-20] + [v for x in xs for v in (x - 31, x + 31)] + [660]
    for a, b in zip(edges[::2], edges[1::2]):
        wall('stone', '#4b4f4c', a, b)
    for a, b in zip(edges[1::2], edges[2::2]):
        wall('stone', '#4b4f4c', a, b, z1, ZT)
    cutaway(left=True, right=True, skirt='stone', jamb='steel')
    pl = mat('cellwall', '#4f5350', .95, var=.2, scale=2, bump=.3, bscale=20, spec=.05, dirt='#151513')
    box((0, 1.45, 1.2), (16, .1, 2.6), pl, 0)
    slab(-20, 660, 8, 64, -.1, .0, pl, 0)
    for k, x in enumerate(xs):
        X = P(x, 64).x
        for s in (-1, 1):
            box((X + s * .95, .72, 1.2), (.3, 1.4, 2.6), pl, 0)
            box((X + s * .79, -.03, z1 / 2), (.1, .1, z1), M['iron'], .01)
        box((X, -.03, z1), (1.68, .1, .1), M['iron'], .01)
        cot(X, k)
        shut = group(lambda: cell_door(X, False))
        state('c%d' % k, lambda: cell_door(X, True), hide=shut)
        q = P(x, 72)
        box((q.x, q.y, .008), (.5, .34, .016), M['enamel'], .004)
    locker(44, 270)
    lure('bars', 520, 280)
    for y in (196, 216):  # a painted line to walk between
        for i in range(19):
            if R.random() < .85:
                slab(38 + i * 30, 38 + i * 30 + 27, y, y + 1.6, .0, .003, M.setdefault('wornline', mat('wornline', '#6a6138', .9, var=.45, scale=16)), 0)
    wet = mat('wet', '#101414', .05, var=.1, spec=.9)
    drain(320, 262)
    p = P(320, 262, .003)
    obj('puddle', [p + Vector((.6 * math.cos(t) * (1 + .08 * math.sin(t * 3)), .52 * math.sin(t) * (1 + .1 * math.cos(t * 4 + 1)), 0)) for t in [i * math.tau / 44 for i in range(44)]], [tuple(range(44))], wet)
    night('#36464b', 1.6)
    light(lambda: area(P(320, 130, 2.8), 2.2, '#93b4bb', 50, P(320, 160)))
    for x in xs:
        light(lambda x=x: area((P(x, 64).x, .8, 2.5), .4, '#b9d2d0', 5, (P(x, 64).x, .9, .3)))


def radio():
    floor('boards', '#40403a', w=.24, across=True, stain=.6)
    wall('padded', '#565c50')
    cutaway(left=True, right=True, skirt='painted', jamb='steel')
    rug(216, 424, 136, 262, 'rug_lib', '#8d9a90', rot=.5)

    def big():
        p = P(320, 204)
        radio_set(p.x, p.y + .02, 0, 1.75, 1.75, m='oak', deep=.36)
    off = solid(220, big)
    state('tuned', lambda: (lambda p: box((p.x, p.y - .302, .35), (1.04, .006, .225), glow('dialon', '#ffbf6a', 4), 0))(P(320, 204)), rect=(262, 150, 116, 76))
    a, b = P(70, 64).x, P(540, 64).x  # eleven others, all tuned to the same place
    box(((a + b) / 2, -.2, .72), (b - a, .36, .04), M['walnuth'], .008)
    for i in range(7):
        X = a + .1 + i * (b - a - .2) / 6
        box((X, -.18, .36), (.05, .3, .7), M['walnut'], .006)
    x = a + .35
    for i in range(11):
        w = R.uniform(.42, .68)
        radio_set(x + w / 2, -.2, .74, w, w * R.uniform(.95, 1.25), m=('walnut', 'oak', 'pine', 'black')[i % 4])
        if i % 3 == 1:
            tube([(x + w / 2, -.04, .78), (x + w / 2 + .1, -.02, .4), (x + w / 2 + .2, -.4, .04), P(296 + i * 5, 150, .03)], .016, M['rubber'])
        x += w + (b - a - .7 - 11 * .55) / 10
    locker(560, 110)
    lure('pipes', 70, 280)
    papers((452, 250, .5), (470, 262, 1.6), (180, 190, .1))
    night('#414840', 1.7)
    light(lambda: area(P(320, 180, 2.8), 1.3, '#b9b79a', 40, P(320, 210)))
    light(lambda: area(P(320, 300, 1.0), 1.0, '#c9a878', 16, P(320, 200, .6)))
    light(lambda: area(P(634, 200, .8), .7, '#8fa6a6', 12, P(540, 214)))


def seal_altar(x, on):
    """a stone lectern with a brass eye set in it"""
    cx, y0 = P(x + 30, 0).x, P(0, 160).y
    S = M['pale']
    if not on:
        box((cx, y0 + .34, .07), (1.46, .68, .14), S, .025)
        box((cx, y0 + .36, .36), (1.1, .46, .5), S, .03)
        ob = obj('top', [(cx + a, y0 + b, c) for a, b, c in ((-.68, .02, .56), (.68, .02, .56), (.68, .66, .84), (-.68, .66, .84), (-.68, .06, .46), (.68, .06, .46), (.68, .66, .6), (-.68, .66, .6))], [(0, 1, 2, 3), (0, 4, 5, 1), (1, 5, 6, 2), (2, 6, 7, 3), (3, 7, 4, 0), (4, 7, 6, 5)], S)
        bevel(ob, .025, 3)
    sl = math.atan2(.28, .64)
    c = Vector((cx, y0 + .36, .712))
    lathe(c, [(.13, 0), (.2, 0), (.2, .03), (.17, .045), (.13, .02)], M['brass'], 40, (sl, 0, 0))
    lathe(c, [(0, .0), (.13, 0), (.12, .02), (0, .035)], glow('sealw', '#c4f0d2', 3.4) if on else mat('pupil', '#0a0f0f', .08, var=.1, spec=.9), 30, (sl, 0, 0))


def thresh():
    floor('flags', '#434a4a')
    wall('stone', '#434a49')
    cutaway(left=True, skirt='stone', jamb='steel')
    for s in (-1, 1):  # buttresses either side of the door
        X = s * 1.35
        box((X, -.16, 1.45), (.5, .32, 2.9), M['stone'], .03)
        box((X, -.2, .14), (.62, .42, .28), M['stone'], .03)
    sh = group(lambda: (door_back(320, 84, 2.02, 'steel'), [lathe((.36 * (i - 1), -.1, 1.1), [(0, 0), (.13, 0), (.14, .02), (.1, .04), (0, .02)], M['brass'], 22, UP) for i in range(3)]))
    state('seals', lambda: door_open(320, 84, 2.02, '#4a9490', 1.0), hide=sh)
    for k in range(3):  # a vein of copper runs from each seal to the door
        x, e = 160 + k * 160, 320 + (k - 1) * 12
        low = [(x, 162, x, 176), (min(x, e), 176, max(x, e), 176), (e, 170, e, 176)] if k != 1 else []

        def vein(on, parts):
            m = glow('veinon', '#4f9a78', .32) if on else M['dull']
            for a, b, c, d in parts:
                slab(a - 1, c + 1, b - .8, d + .8, 0, .006, m, 0)
        solid(160, lambda: seal_altar(130 + k * 160, False))
        state('s%d' % k, lambda: seal_altar(130 + k * 160, True))
        up = group(lambda: vein(False, [(e, 66, e, 108)]))
        state('u%d' % k, lambda: vein(True, [(e, 66, e, 108)]), hide=up, pad=1)
        if low:
            cold = group(lambda: vein(False, low))
            state('v%d' % k, lambda: vein(True, low), hide=cold, pad=1)
    inlay(320, 262, 2.2, hands=(4.4, 4))
    papers((520, 250, .4), (96, 300, 1.1))
    night('#36484a', 1.7)
    light(lambda: area(P(320, 110, 2.8), 1.8, '#86b4b0', 60, P(320, 140)))


def floating():
    """Mara, asleep in her glass: her hair has not heard that she is not sinking"""
    st = .012
    lo = (-.4, -.22, -.05)
    g = grid(lo, (.4, .22, 1.62), st)
    X, Y, Z = g
    A = [np.abs(X), Y, Z]
    D = mat('shift', '#8f9a94', .85, var=.12, scale=8, spec=.08)
    S = mat('maraskin', '#8d857b', .5, var=.05, spec=.3)
    d = smin(capsule(g, (0, 0, 1.12), (0, .0, .9), .1, .11), capsule(g, (0, 0, .86), (.02, 0, .34), .12, .2), .08)
    d = d + .012 * np.sin(np.arctan2(Y, X) * 9 + Z * 5) * np.clip(1 - Z, 0, 1)
    d = np.maximum(d, -(Z - .34 - .03 * np.sin(X * 14)))
    d = smin(d, capsule(A, (.1, 0, 1.13), (.2, -.02, .96), .05, .05), .03)
    sculpt('shift', d, lo, st, D)
    b = smin(capsule(g, (0, 0, 1.16), (0, -.005, 1.26), .036, .034), ellipsoid(g, (0, -.01, 1.36), (.078, .09, .105)), .02)
    b = np.minimum(b, smin(capsule(A, (.2, -.02, .96), (.27, -.05, .78), .034, .026), capsule(A, (.27, -.05, .78), (.3, -.08, .64), .028, .016), .02))
    b = np.minimum(b, smin(capsule(A, (.06, 0, .42), (.055, .0, .18), .05, .034), capsule(A, (.055, 0, .18), (.05, -.04, .03), .034, .022), .02))
    b = smin(b, ellipsoid(g, (0, -.1, 1.345), (.012, .016, .02)), .012)
    sculpt('mara', b, lo, st, S)
    for s in (-1, 1):
        tube([(s * .05, -.092, 1.372), (s * .032, -.099, 1.367), (s * .016, -.096, 1.371)], .004, M['ink'], res=3)
    tube([(-.02, -.096, 1.305), (0, -.1, 1.303), (.02, -.096, 1.305)], .0035, mat('lip', '#5a3a36', .5), res=3)
    H = mat('marahair', '#22150f', .85, var=.3, scale=20, spec=.12)
    cap = np.maximum(ellipsoid(g, (0, .022, 1.378), (.09, .1, .108)), -ellipsoid(g, (0, -.1, 1.34), (.06, .075, .088)))
    sculpt('marahair', cap + .003 * np.sin(X * 160), lo, st, H)
    for i in range(130):  # it drifts the way the water last moved
        a, e = R.uniform(-.5, math.pi + .5), R.uniform(.3, 1.6)
        n = Vector((math.cos(a) * math.sin(e), .7 * math.sin(a) * math.sin(e), math.cos(e)))
        p = Vector((0, .022, 1.375)) + Vector((n.x * .084, n.y * .1, n.z * .1))
        l, w, t = R.uniform(.16, .38), R.uniform(0, 6), n + Vector((.28, 0, .3))
        t.normalize()
        pts = [p]
        for k in range(1, 7):
            u = k / 6
            pts.append(p + t * l * u + Vector((.06 * math.sin(w + u * 5) * u + .16 * u * u * l * 2, 0, .035 * math.cos(w + u * 4) * u - .1 * u * u)))
        tube(pts, R.uniform(.007, .013), H, [1.1, 1.2, 1.1, .9, .6, .35, .08], 10)


def mara_tank():
    cx, y0 = P(110, 0).x, P(0, 180).y
    r, zt = .66, 2.62
    c = Vector((cx, y0 + .72, 0))
    lathe(c, [(0, 0), (r + .14, 0), (r + .14, .1), (r + .08, .14), (r + .08, .26), (r + .03, .3), (0, .3)], M['steel'], 48)
    lathe(c + Vector((0, 0, zt)), [(0, 0), (r + .03, 0), (r + .08, .04), (r + .08, .18), (r - .1, .26), (0, .26)], M['steel'], 48)
    back = [(c.x + r * .98 * math.cos(a), c.y + r * .98 * math.sin(a), z) for z in (.3, zt) for a in [math.pi * i / 24 for i in range(25)]]
    obj('water', back, grid_faces(24, 1), glow('tankwater', '#2f6d6c', .42), True)
    for a in (-.2, 1.05, 2.1, 3.34):
        turned((c.x + (r + .04) * math.cos(a), c.y - (r + .04) * math.sin(a) * .98, .28), (c.x + (r + .04) * math.cos(a), c.y - (r + .04) * math.sin(a) * .98, zt + .02), [(0, .022), (1, .022)], M['brass'], 10)
    for i in range(8):
        a = math.pi + math.pi * (i + .5) / 8
        lathe((c.x + (r + .08) * math.cos(a), c.y + (r + .08) * math.sin(a), .2), [(0, -.02), (.02, 0), (0, .02)], M['brass'], 8)
    box((cx, y0 - .12, .2), (.4, .02, .09), M['brass'], .004)
    for s in (-1, 1):
        tube([(cx + s * .3, c.y, zt + .2), (cx + s * .36, c.y + .2, zt + .5), (cx + s * .5, c.y + 1.2, 3.0)], .045, M['rubber'])


def heart2():
    floor('plates', '#3d464a')
    wall('steel', '#414a4d')
    cutaway(front=320, skirt='steel', jamb='steel')
    wall_pipe(-10, 660, 2.2, .06, 'steel')
    wall_pipe(-10, 660, 2.02, .03, 'brass')
    inlay(320, 250, 3.6, hands=(0, 6.1))
    solid(132, engine)
    solid(180, mara_tank)

    def there():
        n = len(kit.SPRITE)
        o = bpy.data.objects.new('m', None)
        bpy.context.scene.collection.objects.link(o)
        before = set(bpy.data.objects)
        floating()
        for q in [q for q in bpy.data.objects if q not in before]:
            q.parent = o
        o.location = (P(110, 0).x, P(0, 180).y + .62, .4)
        o.scale = (1.3,) * 3
    sprite('mara', there)
    T = []

    def table():
        x, y, z = desk(280, 230, 80, 40, 'steel', None, .72, 1)
        T.append((x, y, z))
        for i in range(4):
            box((x + (i - 1.5) * .46, y, z + .003), (.38, .34, .008), M['soot'], .002)
            box((x + (i - 1.5) * .46, y, z + .006), (.34, .02, .006), M['iron'], .001)
    solid(270, table)

    def tag(i, on):
        x, y, z = T[0]
        m = glow('tagon', '#a9e8c0', 1.5) if on else M['brass']
        X = x + (i - 1.5) * .46
        box((X, y, z + .014), (.28, .2, .014), m, .006)
        for j in range(2):
            box((X + .02, y + .03 - j * .06, z + .022), (.16, .016, .002), M['ink'], 0)
        tube([(X - .12, y + .02, z + .02), (X - .2, y + .12, z + .02), (X - .12, y + .2, z + .016), (X - .04, y + .12, z + .016)], .005, M['steel'])
    for i in range(4):
        state('t%d' % i, lambda: tag(i, False), pad=1)
    state('placed', lambda: [tag(i, True) for i in range(4)])
    night('#34474d', 1.7)
    light(lambda: area(P(320, 150, .9), 1.1, '#5fc0b8', 26, P(320, 230)))
    light(lambda: area(P(110, 196, 1.0), .9, '#7fc6c4', 14, P(110, 250)))
    light(lambda: area(P(320, 120, 2.9), 2.0, '#86a4a8', 50, P(320, 150)))


ROOMS = dict(foyer2=foyer2, library2=library2, dining2=dining2, ctrl2=ctrl2, cells=cell_block, radio=radio, thresh=thresh, heart2=heart2)
