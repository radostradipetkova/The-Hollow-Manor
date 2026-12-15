"""The floors under the elevator shaft (m9): B1 to B3 here, and B4, which is the top landing built again,
somewhere it cannot be (rooms_7.m9 with fake=True). Each floor keeps one inspection seal."""
import kit
from rooms_7 import *


def lift(x0=280, x1=360):
    """the shaft mouth and the cage, standing open: you have just stepped out of it"""
    a, b, T = P(x0, 64).x, P(x1, 64).x, M['teal']
    cx, w, h = (a + b) / 2, b - a, 2.0
    for s in (-1, 1):
        box((cx + s * (w / 2 - .06), -.1, h / 2), (.12, .2, h), T, .012)
    box((cx, -.1, h), (w, .22, .14), T, .012)
    box((cx, -.02, h / 2), (w - .2, .02, h), M['dark'], 0)
    for x in (-.14, .14):
        tube([(cx + x, -.05, h), (cx + x, -.05, 2.9)], .018, M['steel'], res=1)
    box((cx, -.04, .98), (w - .24, .02, 1.84), M['walnut'], .004)
    for i in range(4):
        fielded(cx + (i - 1.5) * (w - .3) / 4, -.052, .95, (w - .5) / 4, 1.5, M['walnut'], M['walnuth'])
    lathe((cx, -.1, 1.78), [(0, 0), (.1, 0), (.1, .03), (0, .05)], M['enamel'], 18)
    n, span = 11, (w - .32) * .16
    for i in range(n):
        x = cx - w / 2 + .16 + span * i / (n - 1)
        box((x, -.14, .95), (.016, .016, 1.8), M['brass'], .002)
    box((cx, -.22, h + .02), (.46, .02, .16), M['brass'], .004)  # the floor plate; the game letters it


def bulkhead(x0, x1, y0, y1, z=.72):
    slab(x0, x1, y0, y1, 0, z, M['iron'], .012)
    slab(x0 - 1, x1 + 1, y0 - 1, y1 + 1, z, z + .04, mat('bulktop', '#2c2b28', .55, .6, var=.3, scale=8), .006)
    for xx in range(int(x0) + 6, int(x1) - 2, 13):
        for zz in (.12, z - .12):
            lathe(P(xx, y1 + .5, zz), [(0, 0), (.022, 0), (.02, .008), (0, .012)], M['steel'], 8, (0, -1, 0))


def shutter_frame(x0, x1, y0, y1):
    """the posts and the housing an iron shutter drops from; the shutter itself is the game's"""
    for a, b in ((x0 - 5, x0), (x1, x1 + 5)):
        slab(a, b, y0, y1, 0, 1.7, M['iron'], .01)
    slab(x0 - 6, x1 + 6, y0 - 2, y1 + 2, 1.42, 1.78, M['iron'], .012)
    slab(x0, x1, (y0 + y1) / 2 - 2, (y0 + y1) / 2 + 2, 0, .008, M['dark'], 0)  # the slot it lands in
    for xx in (x0 + 8, x1 - 8):
        tube([P(xx, (y0 + y1) / 2, 1.78), P(xx, (y0 + y1) / 2, 2.9)], .012, M['dull'], res=1)


def e1():
    floor('plates', '#3c4240')
    wall('brick', '#38362f')
    maze(False, False, False, False, 'steel', 'steel')
    lift()
    wall_pipe(36, 270, 2.25, .06, 'iron')
    wall_pipe(370, 604, 2.25, .06, 'iron')
    wall_pipe(36, 604, 1.62, .035, 'steel', .1)
    solid(196, lambda: (bulkhead(32, 418, 176, 196), bulkhead(470, 608, 176, 196), shutter_frame(418, 470, 172, 200)))
    solid(282, lambda: (bulkhead(32, 148, 262, 282), bulkhead(200, 608, 262, 282), shutter_frame(148, 200, 258, 286)))
    X0, X1, Y0, Y1 = 56, 108, 300, 342  # the inspection cabinet

    def cabinet(open_, full):
        slab(X0, X1, Y0, Y1 - 6, 0, 1.25, M['iron'], .014)
        slab(X0 + 4, X1 - 4, Y1 - 8, Y1 - 5, .1, 1.15, M['dark'], .004)
        if not open_:
            slab(X0 + 2, X1 - 2, Y1 - 6, Y1 - 3, .06, 1.19, M['iron'], .008)
            lathe(P(X1 - 10, Y1 - 2, .66), [(0, 0), (.03, 0), (.025, .02), (0, .024)], M['brass'], 12, (0, -1, 0))
            return
        slab(X1 - 1, X1 + 2, Y1 - 6, Y1 + 34, .06, 1.19, M['iron'], .008)  # the door, hanging open
        slab(X0 + 4, X1 - 4, Y1 - 12, Y1 - 6, .55, .58, M['steel'], .004)
        if full:
            lathe(P((X0 + X1) / 2, Y1 - 9, .66), [(0, 0), (.09, 0), (.09, .015), (.07, .022), (0, .022)], M['brass'], 24, (0, -1, 0))
    shut = group(lambda: cabinet(False, False))
    state('copen', lambda: solid(342, lambda: cabinet(True, True)), hide=shut)
    state('cempty', lambda: solid(342, lambda: cabinet(True, False)), hide=shut)
    for x, y in ((540, 320), (566, 330)):
        p = P(x, y)
        turned((p.x, p.y, 0), (p.x, p.y, .86), [(0, .26), (.05, .27), (.5, .26), (.95, .27), (1, .26)], mat('drum', '#3a3226', .5, .4, var=.3), 20)
    skein([(36, 120), (90, 126), (140, 150), (160, 170)], .025)
    mould(9, (40, 600, 70, 346), '#1c1d17', (.15, .45))
    night('#383d3b', 1.6)
    light(lambda: area(P(320, 140, 2.8), 1.2, '#a6aca0', 36, P(320, 170)))
    light(lambda: area(P(96, 268, 2.3), .4, '#ffc587', 9, P(96, 320)))


E2ROW, E2STONE, E2X = [148, 192, 236, 280], [1, 2, 1, 0], [200, 260, 320, 380]


def e2():
    floor('plates', '#323a38')
    wall('brick', '#353d3b')
    maze(False, False, False, False, 'stone', 'steel')
    lift()
    water = mat('water', '#0c1414', .03, var=.05, spec=.9)
    deep = mat('deepwater', '#020506', .02, var=.04, spec=1)
    for x0, x1 in ((32, 200), (440, 608)):  # the deep cut either side: you would go under
        slab(x0, x1, 140, 320, 0, .015, deep, 0)
        for i in range(5):  # rings where the pipes drip into it
            p = P(R.uniform(x0 + 30, x1 - 30), R.uniform(170, 300), .018)
            for k in range(3):
                q = .08 + k * .09
                tube([p + Vector((q * math.cos(t), q * .7 * math.sin(t), 0)) for t in [j * math.tau / 20 for j in range(21)]], .004, mat('ripple', '#58625e', .2, spec=.9), res=1)
        for a, b, c, d in ((x0, x1, 137, 141), (x0, x1, 319, 323), (x1 - 3 if x0 < 320 else x0, x1 if x0 < 320 else x0 + 3, 137, 323)):
            slab(a, b, c, d, 0, .06, M['stone'], .006)
    for r, y in enumerate(E2ROW):
        for c, x in enumerate(E2X):
            if c == E2STONE[r]:  # the one dry plate in each row
                slab(x + 6, x + 54, y + 5, y + 39, 0, .07, mat('dry', '#4b483f', .85, var=.25, scale=6), .012)
            else:
                grate(x + 4, x + 56, y + 4, y + 40)
    for i in range(14):  # an inch of standing water on the plates
        p = P(R.uniform(205, 435), R.uniform(100, 345), .004)
        obj('puddle', [p + Vector((R.uniform(.2, .5) * math.cos(t), R.uniform(.12, .3) * math.sin(t), 0)) for t in [k * math.tau / 24 for k in range(24)]], [tuple(range(24))], water)
    X0, X1, Y0, Y1 = 300, 340, 328, 350  # the valve housing

    def housing(open_, full):
        slab(X0, X1, Y0, Y1 - 3, 0, .62, M['iron'], .012)
        for x in (X0 + 6, X1 - 6):
            turned(P(x, Y0 + 4, .62), P(x, Y0 + 4, 1.0), [(0, .03), (1, .03)], M['steel'], 10)
        slab(X0 + 4, X1 - 4, Y1 - 4, Y1 - 2, .08, .54, M['dark'], .004)
        if not open_:
            slab(X0 + 2, X1 - 2, Y1 - 3, Y1, .04, .58, M['iron'], .008)
            lathe(P(X1 - 7, Y1 + 1, .32), [(0, 0), (.025, 0), (.02, .016), (0, .02)], M['brass'], 10, (0, -1, 0))
            return
        slab(X1 - 1, X1 + 2, Y1 - 3, Y1 + 22, .04, .58, M['iron'], .008)
        if full:
            lathe(P((X0 + X1) / 2, Y1 - 3, .3), [(0, 0), (.08, 0), (.08, .014), (.06, .02), (0, .02)], M['brass'], 24, (0, -1, 0))
    shut = group(lambda: housing(False, False))
    state('hopen', lambda: solid(350, lambda: housing(True, True)), hide=shut)
    state('hempty', lambda: solid(350, lambda: housing(True, False)), hide=shut)
    for x in (110, 210, 430, 530):  # the pipes that keep on dripping
        pipe([(P(x, 64).x, -.15, 2.6), (P(x, 64).x, -.15, 1.2), (P(x, 64).x, -.45, .9)], .05, 'iron')
    wall_pipe(36, 604, 2.4, .07, 'iron')
    mould(12, (40, 600, 70, 346), '#1a2420', (.2, .6))
    night('#33403f', 1.7)
    light(lambda: area(P(320, 150, 2.8), 1.3, '#93b3b4', 40, P(320, 230)))


def e3():
    floor('boards', '#2f2a26', w=.24, across=True, stain=.7)
    wall('brick', '#2f2c29')
    maze(False, False, False, False, 'stone', 'pine')
    lift()
    M['pine'], M['pineh'] = mat('oldpine', '#3e3022', .8, var=.3, scale=5), mat('oldpineh', '#33271b', .8, var=.3, scale=5)
    solid(184, lambda: (crate(P(216, 170).x, P(216, 170).y, 0, .7, .1), crate(P(246, 168).x, P(246, 168).y, 0, .62, -.2)))
    solid(280, lambda: (crate(P(440, 262).x, P(440, 262).y, 0, .78, .05), crate(P(472, 262).x, P(472, 262).y, 0, .7, .3), crate(P(452, 258).x, P(452, 258).y, .78, .58, -.1)))

    def alcove():  # a deep niche in the old foundations: one person, pressed flat, would vanish in it
        sm = mat('niche', '#3a3631', .9, var=.35, scale=4, bump=.3)
        for y in (196, 254):
            slab(32, 82, y - 4, y + 4, 0, 1.55, sm, .012)
        slab(32, 82, 192, 258, 1.55, 1.7, sm, .012)
        slab(32, 36, 196, 254, 0, 1.55, M['dark'], 0)
    solid(258, alcove)
    a, b = P(500, 64).x, P(580, 64).x
    pipe([(a, -.12, 1.7), (P(536, 64).x, -.12, 1.7)], .05, 'iron')
    pipe([(P(546, 64).x, -.16, 1.62), (P(566, 64).x, -.4, .95)], .05, 'iron', False)  # the loose length, hanging off its bracket
    tube([(P(538, 64).x, -.1, 1.75), (P(540, 64).x, -.14, 1.6)], .01, M['iron'], res=1)
    X0, X1, Y0, Y1 = 76, 124, 322, 346  # the inspection cover, let into the floor

    def cover(open_, full):
        slab(X0 - 2, X1 + 2, Y0 - 2, Y1 + 2, 0, .02, M['iron'], .004)
        slab(X0 + 3, X1 - 3, Y0 + 3, Y1 - 3, -.01, .005, M['dark'], 0)
        if not open_:
            slab(X0, X1, Y0, Y1, .02, .04, M['steel'], .006)
            return
        slab(X1 + 4, X1 + 52, Y0, Y1, .02, .04, M['steel'], .006)  # slid aside
        if full:
            lathe(P((X0 + X1) / 2, (Y0 + Y1) / 2, .006), [(0, 0), (.09, 0), (.09, .015), (.07, .022), (0, .022)], M['brass'], 24)
    shut = group(lambda: cover(False, False))
    state('copen', lambda: cover(True, True), hide=shut)
    state('cempty', lambda: cover(True, False), hide=shut)
    dust = soft('#0e0c0b')
    for (x0, y0), (x1, y1) in zip([(150, 300), (300, 300), (300, 210), (150, 220)], [(300, 300), (300, 210), (150, 220), (150, 300)]):
        for i in range(3):  # something has worn a loop in the dust
            t = (i + R.uniform(.1, .6)) / 3
            stain_(P(x0 + (x1 - x0) * t, y0 + (y1 - y0) * t, .004), R.uniform(.5, .8), R.uniform(.3, .45), dust)
    for x, y in ((120, 120), (560, 200), (380, 330)):
        p = P(x, y)
        box((p.x, p.y, .015), (.5, .36, .03), M['linen'], .004)
    mould(10, (40, 600, 70, 346), '#191714', (.2, .5))
    night('#302d2c', 1.35)
    light(lambda: area(P(320, 112, 2.5), .6, '#c8b49a', 16, P(320, 150)))


ROOMS = dict(e1=e1, e2=e2, e3=e3, e4=lambda: m9(True))
