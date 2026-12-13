"""The Entrance Hall. Run:  blender -b --factory-startup -P art-source/foyer.py -- [look|bg|eyes|props|all]"""
import sys, os
sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
from lib import *

TEX = os.path.join(HERE, 'textures')
args = sys.argv[sys.argv.index('--') + 1:] if '--' in sys.argv else ['all']
what = args[0]
rnd = random.Random(1890)
sc = reset()
camera()

# ---------- materials ----------
OAK = mat('oak', '#2f2118', .42, var=.2, scale=2.2, stretch=(9, 9, .9), bump=.12, bscale=30, dirt='#0b0806', coat=.12)
OAKH = mat('oakh', '#2f2118', .42, var=.2, scale=2.2, stretch=(.9, 9, 9), bump=.12, bscale=30, dirt='#0b0806', coat=.12)
DOOR = mat('door', '#3a281c', .38, var=.22, scale=2.4, stretch=(10, 10, .8), bump=.14, bscale=26, dirt='#0b0806', coat=.2)
CHAIR = mat('chair', '#33231a', .4, var=.2, scale=5, stretch=(3, 3, 3), dirt='#0a0706', coat=.2)
CUT = mat('cut', '#15110e', .95, var=.3, scale=5, bump=.5, bscale=18, spec=.05)
STONE = mat('stone', '#5b564c', .85, var=.22, scale=4, bump=.35, bscale=30, spec=.15, dirt='#14110d')
BRASS = mat('brass', '#8a6a35', .36, 1, var=.3, scale=14, dirt='#1a120a')
DULL = mat('dull', '#5d4a2c', .55, 1, var=.35, scale=9, dirt='#120c07')
IRON = mat('iron', '#25231f', .55, .9, var=.3, scale=20)
WAX = mat('wax', '#b9a27a', .45, var=.08)
LEATHER = mat('leather', '#1f1610', .4, var=.25, scale=9, spec=.5)
COIR = mat('coir', '#3b2f20', .98, var=.35, scale=60, bump=1, bscale=160, spec=.02)
CLOTH = mat('cloth', '#3c2420', .95, var=.2, scale=20, spec=.05)
CERAMIC = mat('ceramic', '#8d9089', .22, var=.1, scale=4, spec=.6, dirt='#2a2620')
STEM = mat('stem', '#2d2a1b', .9, var=.2)
PETAL = mat('petal', '#4a1c1b', .85, var=.35, scale=20, per=.3)
DARK = mat('dark', '#050403', 1, spec=0, var=0)
GILT = mat('gilt', '#7c5f31', .46, .85, var=.4, scale=16, dirt='#140d07', bump=.3, bscale=60)
CLEAN = mat('gilt_clean', '#93713a', .36, .9, var=.2, scale=16, dirt='#1c130a', bump=.2, bscale=60)
FRINGE = mat('fringe', '#6f6044', .95, var=.3, scale=30, spec=.03)


def grid_faces(nx, ny):
    return [(j * (nx + 1) + i, j * (nx + 1) + i + 1, (j + 1) * (nx + 1) + i + 1, (j + 1) * (nx + 1) + i) for j in range(ny) for i in range(nx)]


# ---------- floor: oak boards of uneven width, polished by feet ----------
def floor_mat():
    m = mat('boards', '#4a3525', .5, var=.17, scale=1.6, stretch=(11, .8, 1), bump=.1, bscale=22, per=.17)
    n, l = m.node_tree.nodes, m.node_tree.links
    b = n['Principled BSDF']
    g = n.new('ShaderNodeNewGeometry')
    sp = n.new('ShaderNodeSeparateXYZ')
    l.new(g.outputs['Position'], sp.inputs[0])
    cb = n.new('ShaderNodeCombineXYZ')
    a, z = P(32, 64), P(608, 352)
    for i, (lo, hi) in enumerate(((a.x, z.x), (z.y, a.y))):
        mr = n.new('ShaderNodeMapRange')
        mr.inputs[1].default_value, mr.inputs[2].default_value = lo, hi
        l.new(sp.outputs[i], mr.inputs[0])
        l.new(mr.outputs[0], cb.inputs[i])
    t = n.new('ShaderNodeTexImage')
    t.image = bpy.data.images.load(os.path.join(TEX, 'wear.png'))
    t.image.colorspace_settings.name = 'Non-Color'
    l.new(cb.outputs[0], t.inputs[0])
    old = b.inputs['Base Color'].links[0].from_socket
    mx = n.new('ShaderNodeMix')
    mx.data_type, mx.blend_type = 'RGBA', 'MULTIPLY'
    mx.inputs['Factor'].default_value = 1
    cr = n.new('ShaderNodeValToRGB')
    cr.color_ramp.elements[0].color = (.16, .14, .12, 1)
    cr.color_ramp.elements[1].color = (1.7, 1.6, 1.45, 1)
    l.new(t.outputs[0], cr.inputs[0])
    l.new(old, mx.inputs[6])
    l.new(cr.outputs[0], mx.inputs[7])
    l.new(mx.outputs[2], b.inputs['Base Color'])
    rr = n.new('ShaderNodeMapRange')
    rr.inputs[3].default_value, rr.inputs[4].default_value = .74, .3
    l.new(t.outputs[0], rr.inputs[0])
    l.new(rr.outputs[0], b.inputs['Roughness'])
    return m


BOARDS = floor_mat()
slab(0, 640, 40, 400, -.4, -.06, DARK, 0)
x = 26.0
while x < 614:
    w = rnd.uniform(8.6, 13.4)
    if abs(x - 195) < 14:
        w = 11.5
    hole = x < 196 < x + w
    y = 60 - rnd.uniform(0, 70)
    while y < 356:
        L = rnd.uniform(90, 190)
        a, b = max(y, 60), min(y + L, 358)
        if b > a:
            # the loose board is a puzzle object at 180,290: never move it
            parts = [p for p in ((a, min(b, 289)), (max(a, 309), b)) if p[1] - p[0] > 2] if hole else [(a, b)]
            for p, q in parts:
                o = slab(x + .1, x + w - .1, p + .08, q - .08, -.05, 0, BOARDS, .004)
                o.location.z += rnd.uniform(-.0025, .0025)
                o.rotation_euler = (0, rnd.uniform(-.004, .004), 0)
        y += L
    if hole:
        hx, hw = x, w
    x += w
# the board itself has been lifted and put back badly
box(P(hx + hw / 2 - .4, 299, .034), (hw / PX - .012, 19.5 / (PX * K), .03), BOARDS, .004, (math.radians(-5.5), math.radians(2), math.radians(6)), 'loose')

# ---------- walls, cut through like a doll's house ----------
wallm = picture('paper', os.path.join(TEX, 'paper.png'), .92)
ZT = 2.9


def wallpiece(x0, x1, z0, z1):
    a, b = P(x0, 64), P(x1, 64)
    obj('wall', [(a.x, a.y, z0), (b.x, b.y, z0), (b.x, b.y, z1), (a.x, a.y, z1)], [(0, 1, 2, 3)], wallm,
        uvs=[((q - 32) / 576, h / 2.263) for q, h in ((x0, z0), (x1, z0), (x1, z1), (x0, z1))])


wx0, wx1, sill = 427, 473, wallz(50)
wallpiece(32, wx0, 0, ZT)
wallpiece(wx1, 608, 0, ZT)
wallpiece(wx0, wx1, 0, sill)
for a_, b_, h_ in ((-20, wx0, ZT), (wx1, 660, ZT), (wx0, wx1, sill)):  # mass of the wall
    p, q = P(a_, 64), P(b_, 64)
    box(((p.x + q.x) / 2, .26, h_ / 2), (q.x - p.x, .5, h_), CUT, 0)
for X in (P(wx0, 64).x - .004, P(wx1, 64).x + .004):  # plaster reveals
    box((X, .25, 1.5), (.012, .5, 3), STONE, 0)

# the house goes on above the picture: this only blocks the moon, the camera never sees it
HOOD = [box((X, .3, z), (w_, .3, h_), CUT, 0) for X, z, w_, h_ in ((0, 9.9, 30, 14), (-9.2, 1.5, 4, 3), (9.2, 1.5, 4, 3))]
for o in HOOD:
    o.visible_camera = o.visible_diffuse = o.visible_glossy = False

LOW = .2
D0, D1 = 166, 234
for side in (0, 1):
    x0, x1 = (-4, 32) if not side else (608, 644)
    for a_, b_ in ((44, D0), (D1, 400)):
        slab(x0, x1, a_, b_, -.1, LOW, CUT, .012)
        e = (x1 - 1.5, x1) if not side else (x0, x0 + 1.5)  # what remains of the skirting
        slab(e[0], e[1], a_, b_, 0, LOW + .004, OAK, .004)
    slab(x0, x1, D0, D1, -.1, -.012, DARK, 0)
    slab(x0 if side else 8, x1 if not side else 632, D0 + 2, D1 - 2, -.05, .006, OAKH, .004)  # worn threshold
    for yy in (D0, D1):  # jambs stand proud of the cut
        slab(22 if not side else 606, 34 if not side else 618, yy - 3, yy + 3, 0, LOW + .05, DOOR, .01)
for a_, b_ in ((-4, 286), (354, 644)):
    slab(a_, b_, 352, 400, -.1, .05, CUT, .012)
    slab(max(a_, 32), min(b_, 608), 351, 352.6, 0, .055, OAKH, .004)
# the front door from above: thick, bolted, with a line of cold night under it
slab(286, 354, 352, 372, -.1, -.01, STONE, .01)
slab(287, 353, 361, 366.5, .01, .06, DOOR, .006)
for xx in (284, 356):
    slab(xx - 3.5, xx + 3.5, 350, 372, 0, .075, DOOR, .01)
for xx in (296, 344):
    slab(xx - 2, xx + 2, 359.5, 367, .058, .07, IRON, .003)
tube([P(312, 359.8, .05), P(338, 359.8, .05)], .016, IRON)
slab(318, 326, 357.6, 361.5, .03, .085, IRON, .006)

# ---------- joinery along the back wall ----------
DADO = wallz(47)
for a_, b_ in ((32, 283), (357, 420), (480, 608)):
    p, q = P(a_, 64), P(b_, 64)
    box(((p.x + q.x) / 2, -.012, DADO / 2), (q.x - p.x, .024, DADO), OAKH, 0)
    moulding(a_, b_, 64, [(0, 0), (.045, 0), (.045, .1), (.036, .115), (.03, .135), (.02, .145), (0, .145)], OAKH)
    moulding(a_, b_, 64, [(0, -.05), (.03, -.045), (.04, -.02), (.062, -.008), (.066, .012), (.05, .022), (0, .026)], OAKH, DADO)
    n = max(1, round((b_ - a_) / 35))
    xs = [a_ + (b_ - a_) * i / n + (rnd.uniform(-1.2, 1.2) if 0 < i < n else 0) for i in range(n + 1)]
    for i in range(n):  # fielded panels between stiles
        l_, r_ = P(xs[i] + 4, 64).x, P(xs[i + 1] - 4, 64).x
        zc, hh, fr = (DADO + .09) / 2, DADO - .27, .022
        for dx, dz, sx, sz in ((0, hh / 2, r_ - l_, fr), (0, -hh / 2, r_ - l_, fr), ((l_ - r_) / 2, 0, fr, hh), ((r_ - l_) / 2, 0, fr, hh)):
            box(((l_ + r_) / 2 + dx, -.03, zc + dz), (sx, .018, sz), OAKH if sx > sz else OAK, .006)
        box(((l_ + r_) / 2, -.028, zc), (r_ - l_ - .1, .016, hh - .1), OAK, .012)
moulding(32, 608, 64, [(0, 0), (.03, 0), (.05, .03), (.05, .05), (0, .06)], OAKH, 2.16)  # picture rail


# ---------- the cellar door ----------
def door(xc, w, h):
    cx = P(xc, 64).x
    W2 = w / PX / 2
    for s_ in (-1, 1):
        box((cx + s_ * (W2 - .1), -.05, h / 2), (.2, .1, h), OAK, .012)
        box((cx + s_ * (W2 - .1), -.105, h / 2 + .06), (.09, .02, h - .3), OAK, .008)
        box((cx + s_ * (W2 - .1), -.065, .11), (.23, .13, .22), OAK, .012)
    moulding(xc - w / 2 - 1.5, xc + w / 2 + 1.5, 64, [(0, 0), (.11, 0), (.12, .05), (.12, .12), (.17, .16), (.2, .2), (.2, .24), (0, .25)], OAKH, h - .06)
    lw = W2 * 2 - .4
    box((cx, .0, h / 2 - .03), (lw, .05, h - .06), DOOR, .004)
    box((cx, -.03, .006), (lw, .12, .02), STONE, .004)
    pw = (lw - .34) / 2
    for s_ in (-1, 1):
        for zc, hh in ((.47, .62), (1.02, .24), (1.5, .5)):
            X = cx + s_ * (pw / 2 + .055)
            for dx, dz, sx, sz in ((0, hh / 2, pw, .024), (0, -hh / 2, pw, .024), (-pw / 2, 0, .024, hh), (pw / 2, 0, .024, hh)):
                box((X + dx, -.03, zc + dz), (sx + .02, .022, sz + .02), DOOR, .008)
            box((X, -.028, zc), (pw - .12, .016, hh - .12), DOOR, .014)
    kx = cx + lw / 2 - .075
    box((kx, -.03, 1.0), (.055, .012, .21), BRASS, .006)
    lathe((kx, -.04, 1.04), [(.012, 0), (.012, .03), (.03, .04), (.034, .058), (.026, .076), (0, .08)], BRASS, 18, (math.radians(90), 0, 0))
    box((kx, -.037, .95), (.012, .004, .03), DARK, 0)


door(320, 72, 1.93)

# ---------- the window ----------
xa, xb = P(wx0, 64).x, P(wx1, 64).x
xm, GY = (xa + xb) / 2, .3
LEAD = mat('lead', '#17181a', .6, .6)
for s_, X in ((-1, xa), (1, xb)):
    box((X + s_ * .02, -.03, (3 + sill) / 2), (.13, .1, 3 - sill), OAK, .014)
box((xm, -.07, sill - .03), (xb - xa + .34, .26, .06), OAKH, .014)
box((xm, -.03, sill - .12), (xb - xa + .22, .05, .12), OAKH, .01)
for X, w_ in ((xm, .075), (xa, .07), (xb, .07)):
    box((X, GY, 1.6), (w_, .09, 2.6), STONE, .015)
box((xm, GY, 1.5), (xb - xa, .06, .05), STONE, .01)
for x0, x1 in ((xa, xm), (xm, xb)):
    tube([(x0 + .02 + (x1 - x0 - .04) * i / 12, GY, 1.72 + .36 * (1 - abs(i / 6 - 1) ** 1.7)) for i in range(13)], .026, STONE)
    for i in range(1, 4):
        X = x0 + (x1 - x0) * i / 4
        tube([(X, GY, sill), (X + rnd.uniform(-.004, .004), GY, 2.2)], .0055, LEAD)
    z = sill
    while z < 2.3:
        z += .172
        tube([(x0, GY, z), (x1, GY, z + rnd.uniform(-.004, .004))], .0055, LEAD)
# the night outside: low cloud, and a bare elm close to the glass
SKY = glow('sky', '#79858e', .9)
box((xm, 5, 2), (14, .05, 9), SKY, 0)
BARK = mat('bark', '#050505', 1, spec=0)
for pts, r, tp in (([(xm - .9, 2, -1), (xm - .55, 2, .9), (xm - .36, 2, 1.5), (xm - .3, 2, 2.6)], .05, [1, .8, .55, .2]),
                   ([(xm - .5, 2, 1.05), (xm - .12, 2, 1.36), (xm + .26, 2, 1.46), (xm + .58, 2, 1.8)], .022, [1, .8, .55, .2]),
                   ([(xm - .36, 2, 1.5), (xm - .02, 2, 1.86), (xm + .12, 2, 2.4)], .017, [1, .6, .2]),
                   ([(xm - .02, 2, 1.4), (xm + .16, 2, 1.2), (xm + .4, 2, 1.16)], .01, [1, .6, .2]),
                   ([(xm + .3, 2, 1.5), (xm + .44, 2, 1.44), (xm + .62, 2, 1.5)], .008, [1, .6, .2])):
    tube(pts, r, BARK, tp)


# ---------- candle brackets: one lit, one long dead ----------
def bracket(xc, z, lit):
    X = P(xc, 64).x
    lathe((X, -.012, z), [(0, -.012), (.05, -.01), (.058, 0), (.05, .01)], DULL, 20, (math.radians(90), 0, 0))
    tube([(X, -.02, z), (X, -.09, z - .07), (X, -.16, z - .045), (X, -.165, z + .03)], .0095, DULL)
    lathe((X, -.165, z + .03), [(.008, 0), (.05, .012), (.056, .02), (.02, .022), (.02, .05), (.024, .055), (0, .055)], DULL, 20)
    h = .15 if lit else .045
    lathe((X, -.165, z + .08), [(.0155, 0), (.0155, h * .8), (.0145, h), (.009, h - .006), (0, h - .008)], WAX, 14)
    if lit:
        for a_ in (.4, 2.6, 4):
            ca, sa = math.cos(a_), math.sin(a_)
            tube([(X + .015 * ca, -.165 + .015 * sa, z + .08 + h * .95), (X + .018 * ca, -.165 + .018 * sa, z + .08 + h * .4)], .004, WAX)
    else:  # it ran down over the brass and set
        tube([(X + .03, -.175, z + .05), (X + .046, -.18, z), (X + .047, -.18, z - .07)], .008, WAX, [1, 1, .5])
        tube([(X - .02, -.2, z + .05), (X - .022, -.212, z - .03)], .007, WAX)
    return X, -.165, z + .08 + h


cand = bracket(272, 1.17, True)
bracket(369, 1.17, False)


# ---------- carpet, mat, and things left by the front door ----------
def cloth_plane(x0, x1, y0, y1, nx, ny, f, m):
    vs, uv = [], []
    for j in range(ny + 1):
        for i in range(nx + 1):
            u, v = i / nx, j / ny
            vs.append(f(u, v, P(x0 + (x1 - x0) * u, y0 + (y1 - y0) * v)))
            uv.append((u, 1 - v))
    return obj('cloth', vs, [q[::-1] for q in grid_faces(nx, ny)], m, True, uv)


def wob(u, v, s=0):
    return math.sin(u * 9 + s) * math.sin(v * 6.3 + s * 2) * .5 + math.sin(u * 23 + v * 17 + s) * .22


TURN = Matrix.Rotation(math.radians(-.9), 3, 'Z')


def carpet(u, v, p):
    # somebody pulled the corner by the loose board aside, and it stayed folded over itself
    z = .016 + .006 * wob(u, v)
    d, n = (p - P(236, 300)).to_2d(), Vector((-.76, -.65))
    t, r = d.dot(n) - .06, .055
    if t > 0:
        a, base = t / r, p.to_2d() - n * t
        if a < math.pi:
            q = base + n * (math.sin(a) * r)
            return TURN @ Vector((q.x, q.y, z + r - math.cos(a) * r))
        q = base - n * (t - math.pi * r)
        return TURN @ Vector((q.x, q.y, z + r * 2 - min(.055, (t - math.pi * r) * .12)))
    z += .03 * math.exp(-((t + .33) / .07) ** 2) * max(0, 1 - abs(d.dot(Vector((.65, -.76)))) / .9)
    return TURN @ Vector((p.x, p.y, z))


cloth_plane(210, 430, 150, 300, 220, 150, carpet, picture('rug', os.path.join(TEX, 'rug.png'), .97, .25, .04)).modifiers.new('s', 'SOLIDIFY').thickness = .012
for side in (0, 1):
    for i in range(96):
        u = i / 95
        if rnd.random() < .13 or (side == 0 and u > .72):
            continue
        x0, s_, y0 = (430, 1, 150 + 150 * u) if side else (210, -1, 150 + 150 * u)
        a, b = P(x0, y0, .012), P(x0 + s_ * rnd.uniform(3.4, 5.6), y0 + rnd.uniform(-1.2, 1.2), .006)
        tube([TURN @ a, TURN @ ((a + b) / 2 + Vector((0, rnd.uniform(-.01, .01), .003))), TURN @ b], .0042, FRINGE, res=3)
cloth_plane(293, 347, 326, 348, 30, 12, lambda u, v, p: Vector((p.x + (v - .5) * .05, p.y, .018 + .003 * wob(u, v, 2))), COIR).modifiers.new('s', 'SOLIDIFY').thickness = .02


def boot(x_, y_, s_, rot, m):
    lo = (-.09, -.2, -.02)
    g = grid(lo, (.09, .16, .36), .006)
    f = smin(capsule(g, (0, .07, .05), (0, -.1, .04), .05, .042), capsule(g, (0, .08, .06), (.006, .085, .25), .05, .058), .05)
    f = np.maximum(f, -capsule(g, (.006, .085, .22), (.012, .09, .5), .046, .05))
    f = np.maximum(f, -g[2])
    f = np.minimum(f, np.maximum(np.maximum(np.abs(g[2] - .006) - .012, capsule(g, (0, .07, .02), (0, -.1, .02), .056, .05)), -g[2] - .01))
    o = sculpt('boot', f, lo, .006, m)
    o.scale, o.location, o.rotation_euler = (s_,) * 3, P(x_, y_, .002), (0, 0, rot)


boot(367, 341, 1, .12, LEATHER)
boot(375, 342.5, 1, -.05, LEATHER)
boot(386, 343, .58, .5, mat('little', '#4a2b22', .5, var=.2, spec=.4))  # one small shoe beside them


# ---------- a rocking chair, turned to the wall ----------
def group(fn):
    before = set(bpy.data.objects)
    fn()
    return [o for o in bpy.data.objects if o not in before]


def rocker():
    m = CHAIR
    leg = [(0, .012), (.08, .015), (.2, .021), (.34, .013), (.5, .019), (.72, .022), (.8, .014), (1, .017)]
    spin = [(0, .006), (.25, .0105), (.4, .008), (.75, .006), (1, .006)]
    rung = [(0, .009), (.5, .015), (1, .009)]
    f, b, w = -.21, .21, .225
    for s_ in (-1, 1):
        tube([(s_ * (w + .02), y_, .03 + .176 * ((y_ + .02) / .5) ** 2) for y_ in (-.44, -.25, 0, .25, .42, .56)], .019, m, [.7, 1, 1.15, 1.1, .9, .6])
        turned((s_ * (w + .02), f - .02, .06), (s_ * (w - .03), f + .02, .4), leg, m)
        turned((s_ * (w + .02), b + .06, .07), (s_ * (w - .05), b - .02, .4), leg, m)
        turned((s_ * (w + .005), f, .2), (s_ * w, b + .03, .2), rung, m)
        turned((s_ * (w - .025), b - .01, .42), (s_ * (w + .01), b + .2, 1.05), [(0, .017), (.1, .021), (.3, .014), (.6, .017), (.93, .013), (.96, .02), (1, .004)], m)
        turned((s_ * w, f + .05, .42), (s_ * (w + .035), f + .03, .63), leg, m)
        tube([(s_ * (w + .015), b + .07, .665), (s_ * (w + .045), .02, .655), (s_ * (w + .05), f - .03, .645), (s_ * (w + .045), f - .08, .615)], .019, m, [.8, 1, 1.3, .9])
    turned((-w, f, .24), (w, f, .24), rung, m)
    nx, ny, vs = 20, 16, []  # a seat hollowed by use
    for top in (1, 0):
        for j in range(ny + 1):
            for i in range(nx + 1):
                u, v = i / nx * 2 - 1, j / ny * 2 - 1
                vs.append((u * (.265 - .03 * v) * (1 - .06 * v * v), v * .235 * (1 - .05 * u * u), .435 - (.018 * math.exp(-(u * u + (v - .1) ** 2) * 2.4) if top else .034)))
    N = (nx + 1) * (ny + 1)
    fs = grid_faces(nx, ny) + [tuple(N + k for k in q[::-1]) for q in grid_faces(nx, ny)]
    for i in range(nx):
        a, c = i, ny * (nx + 1) + i
        fs += [(a, N + a, N + a + 1, a + 1), (c, c + 1, N + c + 1, N + c)]
    for j in range(ny):
        a, c = j * (nx + 1), j * (nx + 1) + nx
        fs += [(a, a + nx + 1, N + a + nx + 1, N + a), (c, N + c, N + c + nx + 1, c + nx + 1)]
    obj('seat', vs, fs, m, True)
    for i in range(6):  # six spindles; the fifth is missing
        u = (i - 2.5) / 2.5
        if i != 4:
            turned((u * .165, b - .015, .42), (u * .19, b + .155 - .03 * abs(u), .9), spin, m)
    n, vs, fs = 24, [], []  # shaped top rail
    for i in range(n + 1):
        u = i / n * 2 - 1
        zc, Y, hi = .955 + .035 * math.cos(u * math.pi * .5) + .012 * math.cos(u * math.pi * 2.5), b + .145 + .05 * (1 - u * u), .05 * (1 - .35 * u * u)
        for dy, dz in ((-.012, -.065), (.012, -.065), (.012, hi), (-.012, hi)):
            vs.append((u * .235, Y + dy + dz * .28, zc + dz))
    for i in range(n):
        for k in range(4):
            a, c = i * 4 + k, i * 4 + (k + 1) % 4
            fs.append((a, c, c + 4, a + 4))
    bevel(obj('rail', vs, fs + [(0, 3, 2, 1), tuple(n * 4 + k for k in range(4))], m, True), .006, 2)
    nx, ny, vs = 26, 22, []  # a child's shawl left over one arm
    for j in range(ny + 1):
        for i in range(nx + 1):
            u, v = i / nx, j / ny
            t, x0 = (v - .42) * .52, w + .045
            if abs(t) < .024:
                X, Z = x0 + t, .682 - abs(t) * .2
            elif t < 0:
                X, Z = x0 - .022 - .02 * min(1, -t * 9) + .03 * u * t, .672 + t * .9
            else:
                X, Z = x0 + .024 + .03 * t + .012 * math.sin(u * 17) * min(1, t * 7), .672 - t
            vs.append((X, -.16 + u * .25 + .02 * math.sin(v * 5), Z + .018 * math.sin(u * 7 + 1) * (t > .1)))
    obj('shawl', vs, grid_faces(nx, ny), CLOTH, True).modifiers.new('s', 'SOLIDIFY').thickness = .008


ROCK = group(rocker)
piv = bpy.data.objects.new('rock', None)
sc.collection.objects.link(piv)
for o in ROCK:
    o.parent = piv


def rock(a):
    piv.rotation_euler = (a, 0, math.radians(148))  # its back is to the room
    piv.location = P(79, 318, .02 + abs(a) * .03)
    piv.scale = (1.28,) * 3


rock(0)


# ---------- dead roses on a wine table ----------
def roses():
    X, Y, _ = P(540, 324)
    top = .68
    lathe((X, Y, 0), [(0, top - .03), (.2, top - .03), (.222, top - .018), (.222, top - .002), (.21, top + .006), (.2, top), (0, top)], OAK, 40)
    lathe((X, Y, 0), [(0, .2), (.03, .2), (.036, .25), (.02, .3), (.018, .36), (.036, .44), (.028, .52), (.016, .58), (.03, .64), (.07, top - .03), (0, top - .03)], OAK, 22)
    for i in range(3):
        a = i * math.tau / 3 + .5
        d = Vector((math.cos(a), math.sin(a), 0))
        tube([Vector((X, Y, z)) + d * q for q, z in ((.02, .25), (.1, .2), (.17, .07), (.25, .022))], .019, OAK, [1, 1.1, .8, 1])
    vz = top + .004
    lathe((X - .015, Y, vz), [(0, 0), (.05, 0), (.055, .012), (.045, .03), (.07, .075), (.083, .13), (.07, .19), (.04, .235), (.034, .262), (.05, .29), (.045, .292), (.03, .266), (0, .26)], CERAMIC, 36)
    crack = [(-.02, -.083, .23), (.012, -.07, .19), (-.004, -.088, .15), (.026, -.086, .115), (.012, -.084, .07), (.03, -.06, .04)]
    tube([(X - .015 + a * .9, Y + b, vz + z) for a, b, z in crack], .0024, DARK, res=2)
    for a, l, dr in ((-2.7, .21, .02), (-1.9, .3, .0), (-.5, .27, .05), (.4, .3, .16), (1.4, .24, .02), (2.5, .27, .2), (-1.2, .17, .12)):
        d, b0 = Vector((math.cos(a), math.sin(a) * .7, 0)), Vector((X - .015, Y, vz + .26))
        p1, p2, p3 = (b0 + d * q + Vector((0, 0, z)) for q, z in ((.05, l * .6), (.1 + dr * .3, l * .85 - dr * .25), (.15 + dr * .55, l * .82 - dr * .95)))
        tube([b0, p1, p2, p3], .0042, STEM, [1, .9, .8, .7], 6)
        for q in (.3, .8):
            lp = p1.lerp(p2, q)
            obj('leaf', [lp, lp + d * .03 + Vector((.02, .012, -.02)), lp + d * .06 + Vector((.01, 0, -.06)), lp + d * .024 + Vector((-.016, -.01, -.03))], [(0, 1, 2, 3)], STEM)
        ax = (p3 - p2).normalized()
        e1 = ax.orthogonal().normalized()
        e2 = ax.cross(e1)
        for ring, (n, R_, t) in enumerate(((4, .012, .25), (5, .022, .6), (6, .03, 1.0))):
            for j in range(n):
                a2 = j * math.tau / n + ring * .6 + rnd.uniform(-.2, .2)
                o1 = e1 * math.cos(a2) + e2 * math.sin(a2)
                s1, q = ax.cross(o1), R_ * rnd.uniform(.85, 1.15)
                base, mid = p3 - ax * .006, p3 + o1 * q * t + ax * .018
                obj('petal', [base + s1 * q * .3, base - s1 * q * .3, mid - s1 * q * .75, p3 + o1 * q * t * 1.25 + ax * .036, mid + s1 * q * .75], [(0, 1, 2, 3, 4)], PETAL)
    for dx, dy in ((.11, -.08), (.15, .05), (-.12, -.1)):
        lathe((X + dx, Y + dy, top + .006), [(0, .002), (.012, .003), (.018, .008)], PETAL, 7).scale.y = .6


ROSES = group(roses)
big = bpy.data.objects.new('table', None)
sc.collection.objects.link(big)
for o in ROSES:
    o.parent = big
big.scale = (1.3,) * 3
big.location = P(540, 324) * -.3
for x_, y_, r_ in ((512, 333, .4), (527, 339, 2), (567, 336, 1.1), (505, 322, 2.8), (553, 344, .2)):
    o = lathe(P(x_, y_, .002), [(0, .002), (.013, .003), (.02, .009)], PETAL, 7)
    o.scale.y, o.rotation_euler.z = .55, r_

# ---------- three portraits (a puzzle counts them: never three and a half, never four) ----------
CANVAS = []


def frame(xc, tilt, i):
    W_, H_ = 46 / PX, wallz(3) - wallz(47)
    cx, cz = P(xc, 64).x, (wallz(3) + wallz(47)) / 2
    gold = CLEAN if i == 1 else GILT  # dust covers every frame in the hall except hers
    hang = bpy.data.objects.new('fr', None)
    sc.collection.objects.link(hang)
    prof = [(0, .0), (.035, .004), (.045, .018), (.03, .03), (.024, .05), (.036, .07), (.05, .088), (.046, .108), (.0, .115)]  # (stands off the wall, distance from the picture)
    iw, ih = W_ / 2 - .115, H_ / 2 - .115
    vs = [(sx * (iw + d_), -o_ - .02, sz * (ih + d_)) for o_, d_ in prof for sx, sz in ((-1, -1), (1, -1), (1, 1), (-1, 1))]
    fs = [(k * 4 + j, k * 4 + (j + 1) % 4, k * 4 + (j + 1) % 4 + 4, k * 4 + j + 4) for k in range(len(prof) - 1) for j in range(4)]
    parts = [obj('frame', vs, fs, gold)]
    for sx in (-1, 1):  # carved corners, knocked about over the years
        for sz in (-1, 1):
            for k in range(5):
                if rnd.random() < .12:
                    continue
                a, r = math.atan2(sz, sx) + (k - 2) * .62, .05 * rnd.uniform(.8, 1.1)
                q = lathe((sx * (iw + .06) + math.cos(a) * r, -.062, sz * (ih + .06) + math.sin(a) * r), [(0, -.012), (.018, -.006), (.02, .004), (0, .012)], gold, 10, (math.radians(90), 0, 0))
                q.scale = (1.3, .8, 1)
                parts.append(q)
    pic = os.path.join(OUT, 'portrait%d_1.png' % i)
    pm = picture('canvas%d' % i, pic, .5, .04, .35) if os.path.exists(pic) else mat('blank', '#14100c', .5)
    e = .01
    parts.append(obj('canvas', [(-iw - e, -.022, -ih - e), (iw + e, -.022, -ih - e), (iw + e, -.022, ih + e), (-iw - e, -.022, ih + e)], [(0, 1, 2, 3)], pm, uvs=[(0, 0), (1, 0), (1, 1), (0, 1)]))
    CANVAS.append((i, pm, parts[-1]))
    parts.append(box((0, -.074, -ih - .062), (.24, .008, .05), BRASS, .004))
    if i == 2:  # the name has been scraped away
        for k in range(7):
            parts.append(box((-.07 + k * .022 + rnd.uniform(-.006, .006), -.0795, -ih - .062), (.003, .002, .052), DARK, 0, (0, rnd.uniform(.3, .9), 0)))
    for o in parts:
        o.parent = hang
    hang.location = (cx, -.02, cz)
    hang.rotation_euler = (math.radians(3), math.radians(tilt), 0)
    return parts


FRAMES = []
for i, t in enumerate((-.5, 0, 1.5)):
    FRAMES += frame(76 + i * 72, t, i)


# ---------- light ----------
def light_night():
    """moon through the window, one candle, and the library fire beyond the left door"""
    world('#3c4248', 3)
    sun((-.34, -1, -.56), '#aebbc6', 11, 1.6)
    area((xm - .1, -.35, 1.35), .95, '#8f9ca6', 46, P(400, 190))  # sky light that comes in with the moon
    point((cand[0], cand[1] - .01, cand[2] + .035), .012, '#ffb26c', 42)
    area(P(6, 200, .7), .7, '#e8935c', 60, P(120, 214))
    area(P(320, 366, .35), .9, '#a9b6bf', 5, P(320, 326))


def light_lantern():
    """the same room as a lantern would show it: warm, from above and in front"""
    world('#e8c9a0', .42)
    area(P(320, 300, 7), 5.5, '#ffd9ab', 1080, P(320, 190))


for o in bpy.data.objects:
    if o.active_material == SKY:
        o.visible_diffuse = o.visible_glossy = o.visible_shadow = False


def only(objs):
    """show these objects and nothing else, but keep every shadow and bounce"""
    keep = set(objs)
    for o in bpy.data.objects:
        if o.type in ('MESH', 'CURVE'):
            o.visible_camera = o in keep


ALL = [o for o in bpy.data.objects if o.type in ('MESH', 'CURVE')]
ALL = [o for o in ALL if o not in HOOD]
room = [o for o in ALL if o not in set(ROCK) | set(ROSES)]


def crop(x, y, w, h):
    r = sc.render
    r.use_border = r.use_crop_to_border = True
    r.border_min_x, r.border_max_x = x / 640, (x + w) / 640
    r.border_min_y, r.border_max_y = 1 - (y + h) / 384, 1 - y / 384


ROCKS = [-.1, -.06, -.02, .02, .06, .1]
for tag, setup in (('night', light_night), ('lit', light_lantern)):
    if what == 'look' and len(args) > 1 and args[1] != tag:
        continue
    for o in list(bpy.data.objects):
        if o.type == 'LIGHT':
            bpy.data.objects.remove(o)
    setup()
    sc.render.use_border = False
    sc.render.film_transparent = False
    if what == 'look':
        only(ALL)
        render('look_' + tag)
        continue
    if what in ('all', 'bg'):
        rock(0)
        only(room)
        render('foyer_' + tag)
    if what in ('all', 'eyes'):  # the sitters again, looking left and right
        only(room)
        for k in (0, 2):
            for i, m_, o in CANVAS:
                t = [n for n in m_.node_tree.nodes if n.type == 'TEX_IMAGE'][0]
                t.image = bpy.data.images.load(os.path.join(OUT, 'portrait%d_%d.png' % (i, k)))
            crop(48, 2, 200, 48)
            render('eyes%d_%s' % (k, tag))
        for i, m_, o in CANVAS:
            [n for n in m_.node_tree.nodes if n.type == 'TEX_IMAGE'][0].image = bpy.data.images.load(os.path.join(OUT, 'portrait%d_1.png' % i))
    if what in ('all', 'props'):
        sc.render.film_transparent = True
        crop(512, 232, 60, 104)
        only(ROSES)
        render('roses_' + tag)
        crop(36, 250, 84, 84)
        only(ROCK)
        for k, a in enumerate(ROCKS):
            rock(a)
            render('rock%d_%s' % (k, tag))
