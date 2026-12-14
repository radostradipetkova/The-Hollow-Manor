"""The heroine, sculpted once for every frame: four directions, a twelve-frame walk and an eight-frame breath.
Run:  blender -b --factory-startup -P art-source/heroine.py -- [sheet|look]

She is seen by the same camera as the rooms. Each frame is rendered twice: by the dim light of the
house, and by her own lantern. The game adds the second to the first."""
import sys, os
sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
from lib import *

args = sys.argv[sys.argv.index('--') + 1:] if '--' in sys.argv else ['sheet']
STEP = float(os.environ.get('HM_STEP', .011))
CW, CH, FX, FY = 48, 76, 24, 64  # cell size in game units, and where her feet are inside it
sc = reset()
camera(320 + CW / 2 - FX, 192 + CH / 2 - FY, CW, CH)
sc.render.film_transparent = True

COAT = mat('coat', '#3d3b40', .88, var=.16, scale=7, spec=.14, bump=.1, bscale=90)
CAPE = mat('cape', '#37353a', .9, var=.16, scale=7, spec=.12, bump=.1, bscale=90)
SCARF = mat('scarf', '#5a2a25', .95, var=.2, scale=14, spec=.04)
SKIN = mat('skin', '#b08d74', .55, var=.06, scale=12)
HAIR = mat('hair', '#3a2417', .72, var=.35, scale=9, stretch=(8, 8, 1.5), spec=.12)
BOOT = mat('boot', '#15100d', .42, var=.2, scale=8, spec=.5)
GLOVE = mat('glove', '#33261c', .6, var=.15, scale=12)
BRASS = mat('brass', '#8a6a35', .4, 1, var=.3, scale=14)
FLAME = glow('flame', '#ffbe6e', 26)
GLASS = glow('glass', '#ff9d48', 1.5)
MOVE = []


def keep(o):
    MOVE.append(o)
    return o


def clear():
    for o in MOVE:
        d = o.data
        bpy.data.objects.remove(o)
        if d and d.users == 0:
            (bpy.data.curves if isinstance(d, bpy.types.Curve) else bpy.data.meshes if isinstance(d, bpy.types.Mesh) else bpy.data.lights).remove(d)
    MOVE.clear()


LO, HI = (-.5, -.5, -.01), (.5, .5, 1.78)
G = grid(LO, HI, STEP)


def leg(ph, m, b):
    """foot position and lift for a leg at this moment of the stride. she walks towards -y"""
    t = (ph / math.tau) % 1
    if t < .58:  # on the ground, sliding back under her
        k = t / .58
        y, z, pitch = -.24 + .46 * k, 0, max(0, (k - .72) / .28) * .7 - max(0, (.14 - k) / .14) * .3
        z = max(0, (k - .72) / .28) * .06
    else:  # swinging forward
        k = (t - .58) / .42
        e = k * k * (3 - 2 * k)
        y, z, pitch = .22 - .46 * e, .06 + .07 * math.sin(math.pi * min(1, k * 1.15)) - .06 * k, .7 * (1 - k) ** 1.5 - .3 * k ** 3
    return y * m, z * m, pitch * m


def pose(ph, m, br):
    """m: 0 standing, 1 walking; br: breath -1..1"""
    clear()
    x, y, z = G
    # two dips in each stride, and a slight roll towards the standing leg
    bob = (-.022 * math.cos(ph * 2 + .5) - .012) * m + .004 * br
    roll, twist, lean = .016 * math.sin(ph) * m, .1 * math.sin(ph) * m, .035 * m
    zz = z - bob

    def at(h):  # how far her body leans forward at a height
        return -lean * max(0, h - .9) / .7 - .012 * m, roll * (h - .2)

    # boots and stockings
    f = None
    for s_, off in ((-1, 0), (1, math.pi)):
        fy, fz, pt = leg(ph + off, m, br)
        cx = s_ * .075
        toe, heel = (cx + s_ * .012, fy - .12 * math.cos(pt), fz + .035 + .0 - .12 * math.sin(pt) * -.25), (cx, fy + .06, fz + .04 + .09 * max(0, pt))
        ank = (cx, fy + .04, fz + .1 + .07 * max(0, pt))
        knee = (s_ * .07, (fy * .45 - .05 * m * (fz > .02)) - .02, .48 + fz * .5)
        g = smin(capsule(G, toe, heel, .04, .043), capsule(G, ank, knee, .048, .062), .04)
        f = g if f is None else np.minimum(f, g)
    boots = np.maximum(f, -z + .002)

    # the coat: fitted above the waist, heavy below, its hem arriving late
    lag = math.sin(ph - .9) * m
    hh = np.clip((1.02 - zz) / .86, 0, 1)  # 0 at the waist, 1 at the hem
    cxx, cyy = roll * 2 * hh + .018 * lag * hh ** 2, (.03 * m + .012) * hh ** 1.5
    ang = np.arctan2(y - cyy, x - cxx)
    folds = .016 * np.sin(ang * 7 + .6 + .5 * lag) + .009 * np.sin(ang * 12 + 2.1) + .006 * np.sin(ang * 19)
    stride = .05 * m * np.abs(np.sin(ph)) * hh ** 2  # the legs push the cloth fore and aft
    rx, ry = .15 + .15 * hh ** 1.25 + .0 * stride, .112 + .135 * hh ** 1.25 + stride
    d = (np.sqrt(((x - cxx) / rx) ** 2 + ((y - cyy) / ry) ** 2) - 1) * np.minimum(rx, ry) + folds * hh ** .8
    hem = .17 + .012 * np.sin(ang * 3 + 1) + .02 * lag * np.sin(ang)
    keep(sculpt('boots', np.maximum(boots, np.minimum(d + .03, zz - hem - .01)), LO, STEP, BOOT))  # never through the cloth
    skirt = np.maximum(np.maximum(d, hem - zz), zz - 1.06)
    skirt = np.maximum(skirt, -np.maximum(d + .022, zz - .5))  # hollow, so the boots show
    oy, ox = at(1.25)
    q = rotz3((x - ox, y - oy, zz), twist)
    chest = smin(ellipsoid(q, (0, .0, 1.2), (.158 + .003 * br, .108 + .004 * br, .23)), capsule([np.abs(q[0]), q[1], q[2]], (.05, .008, 1.39), (.115, .012, 1.35), .054, .056), .06)
    body = smin(skirt, chest, .045)
    sash = np.maximum(np.abs(zz - 1.045) - .02, np.abs(np.sqrt((x / .147) ** 2 + (y / .112) ** 2) - 1) * .12 - .016)
    # arms: the left swings against the legs, the right carries the light
    R = Matrix.Rotation(twist, 3, 'Z')
    sw = math.sin(ph) * m
    shL = R @ Vector((.148, .012, 1.345)) + Vector((ox, oy, bob))
    elL = shL + Vector((.045, .05 + .1 * sw, -.265))
    haL = elL + Vector((-.01, -.07 + .15 * sw - .03 * m, -.225))
    shR = R @ Vector((-.148, .012, 1.345)) + Vector((ox, oy, bob))
    ls = math.sin(ph - .6) * m
    elR = shR + Vector((-.075, -.0 + .02 * ls, -.25))
    haR = elR + Vector((-.075, -.2 + .02 * ls, .035 + .01 * math.sin(ph * 2) * m + .004 * br))
    for a, b, c in ((shL, elL, haL), (shR, elR, haR)):
        wr = b.lerp(c, .84)
        sl = smin(capsule(G, a, b, .052, .045), capsule(G, b, wr, .045, .038), .03)
        body = smin(body, sl, .022)
        cuff = capsule(G, b.lerp(c, .72), b.lerp(c, .8), .05, .05)
        body = np.minimum(body, cuff)
    keep(sculpt('coat', body, LO, STEP, COAT))
    keep(sculpt('sash', sash, LO, STEP, GLOVE))
    keep(sculpt('gloves', np.minimum(*[smin(ellipsoid(G, tuple(b.lerp(c, .97)), (.03, .035, .035)), capsule(G, b.lerp(c, .9), c, .027, .02), .02) for b, c in ((elL, haL), (elR, haR))]), LO, STEP, GLOVE))
    # short travelling cape, with the weight of wet wool
    h2 = np.clip((1.44 - zz) / .32, 0, 1)
    a2 = np.arctan2(q[1] - .012, q[0])
    crx, cry = .072 + .128 * h2 ** .7, .07 + .105 * h2 ** .65
    cp = (np.sqrt((q[0] / crx) ** 2 + ((q[1] - .012) / cry) ** 2) - 1) * np.minimum(crx, cry) + (.011 * np.sin(a2 * 6 + 1.2 + .5 * ls) + .006 * np.sin(a2 * 11)) * h2
    edge = 1.135 + .018 * np.sin(a2 * 2 + .5) + .012 * ls * np.cos(a2)
    cp = np.maximum(np.maximum(cp, edge - zz), zz - 1.45)
    front = np.abs(q[0]) - (.012 + .07 * h2)  # it parts at the throat
    cp = np.maximum(cp, -np.maximum(front, q[1] + .02))
    keep(sculpt('cape', cp, LO, STEP, CAPE))
    oy2, ox2 = at(1.5)
    n = [x - ox2, y - oy2, zz]
    keep(sculpt('scarf', np.minimum(smin(capsule(n, (-.02, .012, 1.43), (.02, .0, 1.435), .07, .072), capsule(n, (0, -.045, 1.425), (.0, -.05, 1.42), .04, .04), .03), capsule(n, (.035, -.085, 1.4), (.06 + .01 * lag, -.135, 1.25), .024, .03)), LO, STEP, SCARF))
    # head: turned a little towards the light
    H = rotz3((x - ox2, y - oy2 + .012, zz), -.16 + twist * -.3)
    hx = [np.abs(H[0]), H[1], H[2]]
    sk = smin(ellipsoid(H, (0, .01, 1.58), (.07, .086, .084)), ellipsoid(H, (0, -.03, 1.525), (.046, .052, .06)), .03)
    sk = smin(sk, capsule(H, (0, -.086, 1.56), (0, -.098, 1.538), .008, .011), .012)
    sk = -smin(-sk, ellipsoid(hx, (.028, -.092, 1.567), (.018, .016, .012)), .01)
    keep(sculpt('head', sk, LO, STEP, SKIN))
    hair = ellipsoid(H, (0, .024, 1.588), (.077, .09, .087)) + .0028 * np.sin(np.abs(H[0]) * 190 + H[1] * 50) + .005 * np.exp(-(H[0] / .006) ** 2)
    hair = np.maximum(hair, -ellipsoid(H, (0, -.092, 1.575), (.062, .07, .078)))
    hair = smin(hair, ellipsoid(hx, (.068, .012, 1.545), (.014, .03, .036)), .02)
    knot = smin(ellipsoid(H, (0, .112, 1.565), (.05, .045, .046)), capsule(H, (0, .11, 1.53), (.015 + .012 * lag, .12, 1.4), .03, .012), .03)
    keep(sculpt('hair', smin(hair, knot, .018), LO, STEP, HAIR))
    # the lantern hangs from her hand and swings a beat behind
    s1, s2 = .16 * math.sin(ph - 1.2) * m + .015 * br, .05 * math.sin(ph * 2 - 1) * m
    piv = keep2(bpy.data.objects.new('lamp', None))
    piv.location = haR + Vector((0, -.005, -.03))
    piv.rotation_euler = (s1, s2, 0)
    L = []
    L.append(tube([(-.045, 0, -.075), (-.04, 0, -.02), (0, 0, 0), (.04, 0, -.02), (.045, 0, -.075)], .005, BRASS))
    L.append(lathe((0, 0, 0), [(0, -.052), (.016, -.056), (.02, -.07), (.05, -.088), (.053, -.096), (0, -.097)], BRASS, 16))
    L.append(lathe((0, 0, 0), [(0, -.222), (.05, -.222), (.056, -.21), (.05, -.196), (0, -.196)], BRASS, 16))
    for i in range(4):
        a = math.pi / 4 + i * math.pi / 2
        L.append(tube([(.045 * math.cos(a), .045 * math.sin(a), -.094), (.045 * math.cos(a), .045 * math.sin(a), -.2)], .0045, BRASS))
    L.append(lathe((0, 0, 0), [(0, -.186), (.012, -.18), (.016, -.165), (.009, -.142), (0, -.12)], FLAME, 12))
    L.append(lathe((0, 0, 0), [(.018, -.196), (.034, -.17), (.032, -.13), (.018, -.1)], GLASS, 14))
    for o in L:
        o.parent = piv
        keep(o)
    bpy.context.view_layer.update()
    return piv.matrix_world @ Vector((0, 0, -.16)), L


PIV = []


def keep2(o):
    for p in PIV:
        bpy.data.objects.remove(p)
    PIV[:] = [o]
    sc.collection.objects.link(o)
    return o


def rotz3(p, a):
    return [p[0] * math.cos(a) + p[1] * math.sin(a), -p[0] * math.sin(a) + p[1] * math.cos(a), p[2]]


# she is modelled facing the camera; turning the stage turns her
DIRS = dict(down=0, right=math.pi / 2, up=math.pi, left=-math.pi / 2)
LAMPS = {}


def shoot(d, ph, m, br, name):
    lampw, L = pose(ph, m, br)
    a = DIRS[d]
    R = Matrix.Rotation(a, 4, 'Z')
    base = Matrix.Translation(P(320, 192))
    for o in MOVE + PIV:
        if o.parent is None:
            o.matrix_world = base @ R @ o.matrix_world
    lw = base @ R @ lampw
    bpy.context.view_layer.update()
    scr = (320 + lw.x * PX, 64 - lw.y * PX * K - lw.z * PX * K)
    LAMPS[name] = (round(scr[0] - 320, 1), round(scr[1] - 192, 1))
    for tag in ('amb', 'lamp'):
        for o in [o for o in bpy.data.objects if o.type == 'LIGHT']:
            bpy.data.objects.remove(o)
        if tag == 'amb':
            for o in L:
                o.hide_render = False
            FLAME.node_tree.nodes['Principled BSDF'].inputs['Emission Strength'].default_value = 0
            GLASS.node_tree.nodes['Principled BSDF'].inputs['Emission Strength'].default_value = 0
            world('#98a0a6', .95)
            area(P(380, 60, 5), 2.5, '#b9c3cc', 520, P(320, 192, .9))
        else:
            FLAME.node_tree.nodes['Principled BSDF'].inputs['Emission Strength'].default_value = 26
            GLASS.node_tree.nodes['Principled BSDF'].inputs['Emission Strength'].default_value = 1.5
            world('#000000', 0)
            point(lw, .03, '#ffbd7e', 62)
            # what comes back off the floor and the near walls
            area(P(320 + (scr[0] - 320) * 1.5, 300, .4), 1.6, '#d9a46c', 120, P(320, 192, .8))
        render(name + '_' + tag)


if args[0] == 'look':
    for d in DIRS:
        shoot(d, 0, 0, 0, 'h_%s_s0' % d)
        shoot(d, 1.1, 1, 0, 'h_%s_w0' % d)
elif args[0] == 'sheet':
    import json
    for d in DIRS:
        for i in range(12):
            shoot(d, i * math.tau / 12, 1, 0, 'h_%s_w%d' % (d, i))
        for i in range(6):
            shoot(d, .0, 0, math.sin(i * math.tau / 6), 'h_%s_s%d' % (d, i))
    json.dump(LAMPS, open(os.path.join(OUT, 'lamps.json'), 'w'))
