"""The last scene, seen closer: the glass, and the one who steps out of it wearing the heroine's coat.
blender -b --factory-startup -P art-source/reveal.py -- reveal [look|all]   writes assets/reveal-*.webp"""
import sys, os
sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
import heroine as H  # empties the scene and brings her materials, so it goes first
import kit
from rooms_7 import *

MODE = (sys.argv[sys.argv.index('--') + 1:] + ['', ''])[1]
FR = (320, 114, 300, 180)  # the part of the basement we look at: centre and size, in game units
KX = 1280 / FR[2]
YOU, HER, CELL = (250, 178), (300, 178), (27, 60, 54, 68)
sc = bpy.context.scene
for o in [o for o in bpy.data.objects]:
    bpy.data.objects.remove(o)
camera(*FR, scale=KX)
sc.cycles.max_bounces = 6
materials()


def crop_(q):
    r = sc.render
    r.use_border = r.use_crop_to_border = q is not None
    if q:
        x, y, w, h = q
        X0, Y0 = FR[0] - FR[2] / 2, FR[1] - FR[3] / 2
        r.border_min_x, r.border_max_x = (x - X0) / FR[2], (x + w - X0) / FR[2]
        r.border_min_y, r.border_max_y = 1 - (y + h - Y0) / FR[3], 1 - (y - Y0) / FR[3]


def shift(g, x, y):
    for o in g:
        if o.parent is None:
            o.matrix_world = Matrix.Translation((x / 40, -y / 28.284, 0)) @ o.matrix_world
    bpy.context.view_layer.update()
    return g


def her(x, y, d, ph, m, br=0, lamp=True):
    """the heroine herself, in this scene. returns her pieces and where her flame is"""
    w, L = H.pose(ph, m, br)
    T = Matrix.Translation(P(x, y)) @ Matrix.Rotation(H.DIRS[d], 4, 'Z')
    for o in H.MOVE + H.PIV:
        if o.parent is None:
            o.matrix_world = T @ o.matrix_world
    if not lamp:
        for o in L:
            o.hide_render = True
    bpy.context.view_layer.update()
    return T @ w


floor('flags', '#3b4041')
wall('brick', '#383029')
for x in (196, 448):
    X = P(x, 64).x
    box((X, -.2, 1.45), (.56, .4, 2.9), M['stone'], .03)
    box((X, -.24, .12), (.7, .5, .24), M['stone'], .03)
wall_pipe(-10, 660, 1.1, .06, 'steel', .3)
wall_pipe(-10, 660, .86, .03, 'brass', .2)
for s, e in ((-1, (212, 150)), (-1, (236, 196)), (1, (420, 140)), (1, (398, 200)), (1, (440, 176))):
    skein([(320 + s * 22, 128), (320 + s * 40, 132), ((320 + e[0]) / 2 + s * 12, (132 + e[1]) / 2), e, (e[0] + s * 60, e[1] + 8)], .045, 'rubber')
papers((414, 186, .4), (222, 200, 1.4))

CX, Y0 = P(320, 0).x, P(0, 150).y
C, RR, ZT = Vector((CX, Y0 + .72, 0)), .66, 2.62


def frame():
    S = M['steel']
    lathe(C, [(0, 0), (RR + .14, 0), (RR + .14, .1), (RR + .08, .14), (RR + .08, .26), (RR + .03, .3), (0, .3)], S, 64)
    lathe(C + Vector((0, 0, ZT)), [(0, 0), (RR + .03, 0), (RR + .08, .04), (RR + .08, .18), (RR - .1, .26), (0, .26)], S, 64)
    for a in (-.5, .62, math.pi - .62, math.pi + .5):
        p = C + Vector(((RR + .04) * math.cos(a), -(RR + .04) * math.sin(a), 0))
        turned(p + Vector((0, 0, .28)), p + Vector((0, 0, ZT + .02)), [(0, .03), (.02, .02), (.98, .02), (1, .03)], M['brass'], 12)
    for i in range(10):
        a = math.pi + math.pi * (i + .5) / 10
        lathe((C.x + (RR + .08) * math.cos(a), C.y + (RR + .08) * math.sin(a), .2), [(0, -.02), (.02, 0), (0, .02)], M['brass'], 10)
    box((CX, Y0 - .11, .2), (.44, .02, .09), M['brass'], .004)
    for s in (-1, 1):
        tube([(CX + s * .3, C.y, ZT + .2), (CX + s * .36, C.y + .2, ZT + .5), (CX + s * .5, C.y + 1.2, 3.4)], .05, M['rubber'])


def whole():
    back = [(C.x + RR * .98 * math.cos(a), C.y + RR * .98 * math.sin(a), z) for z in (.3, ZT) for a in [math.pi * i / 32 for i in range(33)]]
    obj('water', back, grid_faces(32, 1), glow('tankwater', '#2f6d6c', .5), True)
    lathe(C + Vector((0, 0, .302)), [(0, 0), (RR - .02, 0)], glow('tankfloor', '#24504f', .35), 48)


def broken():
    G = mat('shard', '#86a5a6', .08, var=.25, scale=5, spec=1)
    n = 40
    for i in range(n):  # what is left standing in the rim
        a, b = math.tau * i / n, math.tau * (i + R.uniform(.7, 1.1)) / n
        h = R.uniform(.03, .2) + (.42 * R.random() if math.sin(a) > .1 else 0)
        m = (a + b) / 2 + R.uniform(-.05, .05)
        obj('rim', [(C.x + RR * math.cos(q), C.y + RR * math.sin(q), z) for q, z in ((a, .29), (b, .29), (m, .3 + h))], [(0, 1, 2)], G)
        if i % 3 == 0:
            obj('rim', [(C.x + RR * math.cos(q), C.y + RR * math.sin(q), z) for q, z in ((a, ZT + .01), (b, ZT + .01), (m, ZT - h * .8))], [(0, 1, 2)], G)
    for i in range(130):  # and what is not
        a, d = R.uniform(-math.pi, .3), RR + .12 + abs(R.gauss(0, .55))
        p = Vector((C.x + d * math.cos(a) * 1.3, C.y + d * math.sin(a), .04))
        s, t = R.uniform(.015, .07) if i % 8 else R.uniform(.09, .16), R.uniform(0, 6)
        obj('bit', [p + Vector((s * math.cos(t + q) * r, s * math.sin(t + q) * r, z)) for q, r, z in ((0, 1, 0), (2, .6, R.uniform(0, .02)), (3.6, 1.1, 0), (5, .5, R.uniform(0, .03)))], [(0, 1, 2, 3)], G)
    stain_(P(316, 168, .034), 2.3, 1.15, soft('#0b1516', rough=.3, spec=.5))
    stain_(P(296, 182, .035), 1.4, .6, soft('#0b1516', rough=.3, spec=.5))
    lathe(C + Vector((0, 0, .302)), [(0, 0), (RR - .02, 0)], mat('wetfloor', '#10191a', .06, var=.2, spec=1), 48)


def mara():
    o = bpy.data.objects.new('m', None)
    sc.collection.objects.link(o)
    for q in group(floating):
        if q is not o:
            q.parent = o
    o.location, o.scale = (C.x, C.y - .08, .42), (1.22,) * 3


set_ = [o for o in bpy.data.objects if o.type != 'CAMERA'] + group(frame)
A, B, GIRL = group(whole), group(broken), group(mara)
# the one with the lantern stands through it all
lampw = her(*YOU, 'right', 0, 0)
you = list(H.MOVE)
del H.MOVE[:], H.PIV[:]


def lights_(broke):
    for o in [o for o in bpy.data.objects if o.type == 'LIGHT']:
        bpy.data.objects.remove(o)
    world('#2a3338', .22)
    point(lampw, .03, '#ffbd7e', 120)
    area(P(262, 214, 1.5), .5, '#e0a870', 16, P(254, 178, .9))
    area(P(262, 178, 2.4), .7, '#e0a066', 22, P(264, 186))
    if broke:
        area(C + Vector((0, 0, ZT - .05)), .8, '#8fc4c6', 60, C)
        area(P(380, 90, 2.9), 1.4, '#7f9ca4', 60, P(300, 178, .6))
    else:
        point(C + Vector((0, -.1, 2.3)), .2, '#74cfcb', 60)
        point(C + Vector((0, -.2, .5)), .2, '#58b5b2', 26)
        area(C + Vector((0, -.75, 1.4)), 1.1, '#5fb9b6', 70, P(320, 190))


def show(g, on):
    for o in g:
        o.hide_render = not on


def ghosted(g, on):  # still casts and returns light, but is not in the picture
    for o in g:
        o.visible_camera = not on


SPP = sc.cycles.samples
stage = set_ + A + B + you
show(B + GIRL, False)
sc.render.film_transparent = True
lights_(False)
render('rv_a')
Q = (286, 44, 76, 92)
show(GIRL, True)
ghosted(stage, True)
crop_(Q)
area(C + Vector((.5, -1.7, 2.3)), .8, '#a9d6cf', 34, C + Vector((0, 0, 1.75)))
render('rv_mara')
show(GIRL + A, False)
show(B, True)
ghosted(stage, False)
crop_(None)
lights_(True)
render('rv_b')
ghosted(stage, True)
area(P(286, 226, 1.6), .6, '#dba878', 22, P(*HER, 1.1))
area(P(330, 190, 2.2), .6, '#86bcbc', 46, P(*HER, 1.1))
crop_((HER[0] - CELL[0], HER[1] - CELL[1], CELL[2], CELL[3]))
n = 12 if MODE == 'all' else 2
for i in range(n + 1):
    her(*HER, 'left', i * math.tau / 12 if i < n else 0, 1 if i < n else 0, 0, False)
    render('rv_c%d' % i)

if MODE == 'all':
    DST = os.path.join(os.path.dirname(HERE), 'assets')
    ld = lambda n: load(os.path.join(OUT, n + '.png'))

    def grade(a, sat=.84):
        c = a[..., :3]
        l = (c @ np.array([.3, .59, .11]))[..., None]
        a = a.copy()
        a[..., :3] = np.clip(l + (c - l) * sat, 0, 1)
        return a
    for k in 'ab':
        a = grade(ld('rv_' + k))
        save(paint(a, 2, .5)[..., :3], os.path.join(DST, 'reveal-%s.webp' % k), 86)
    save(grade(ld('rv_mara')), os.path.join(DST, 'reveal-mara.webp'), 92)
    save(np.hstack([grade(ld('rv_c%d' % i)) for i in range(n + 1)]), os.path.join(DST, 'reveal-her.webp'), 92)
    print('REVEAL', sum(os.path.getsize(os.path.join(DST, f)) for f in os.listdir(DST) if f.startswith('reveal-')) // 1024, 'KB')
