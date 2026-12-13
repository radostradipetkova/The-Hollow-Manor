"""The Vanes (0-4), the visitor (5) and four patients (6-9), sculpted, lit from the upper left and painted.
The three in the hall are rendered three times, looking left, ahead and right.
Run:  blender -b --factory-startup -P art-source/portraits.py -- [0 1 2 ... 9]"""
import sys, os
sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
from lib import *

ids = [int(a) for a in (sys.argv[sys.argv.index('--') + 1:] if '--' in sys.argv else [])] or [0, 1, 2]
STEP = float(os.environ.get('HM_STEP', .0035))
GAZE = (-.42, 0, .42) if not os.environ.get('HM_QUICK') else (0,)


def rotz(p, a, c=(0, 0)):
    """turns the coordinates, so the thing sculpted in them turns the other way"""
    x, y = p[0] - c[0], p[1] - c[1]
    return [x * math.cos(a) + y * math.sin(a) + c[0], -x * math.sin(a) + y * math.cos(a) + c[1], p[2]]


def skin(name, col, flush):
    m = mat(name, col, .5, var=.06, scale=16, spec=.35)
    b = m.node_tree.nodes['Principled BSDF']
    b.inputs['Subsurface Weight'].default_value = .18
    b.inputs['Subsurface Radius'].default_value = (.02, .008, .004)
    return m


def head(q, s):
    """face looks along -y; origin at the middle of the skull. units are metres"""
    x, y, z = q
    ax = np.abs(x)
    m = [ax, y, z]
    w, j = s.get('w', 1), s.get('jaw', 1)
    f = ellipsoid(q, (0, .012, .03), (.074 * w, .094, .09))
    f = smin(f, ellipsoid(q, (0, -.03, -.035), (.054 * w * (.5 + .5 * j), .062, .078 - s.get('chin', 0) * .9)), .03)
    f = smin(f, ellipsoid(q, (0, -.072, -.1 + s.get('chin', 0)), (.02 * w * j, .02, .018)), .03)  # chin
    if s.get('full'):  # softer cheeks
        f = smin(f, ellipsoid(m, (.037 * w, -.035, -.032), (.028, .036, .046)), .03)
    f = smin(f, capsule(m, (.052 * w * j, .0, -.045), (.016 * j, -.06, -.098 + s.get('chin', 0)), .014 * j, .011), .035)  # jaw
    f = smin(f, ellipsoid(m, (.044 * w * (.4 + .6 * j), -.06, -.018), (.019, .018, .016)), .026)  # cheekbone
    f = smin(f, capsule(m, (.012, -.088, .026), (.046 * w, -.07, .024), .009, .007), .014)  # brow
    f = -smin(-f, ellipsoid(m, (.031 * w, -.1, .006), (.019, .02, .013)), .012)  # eye socket
    f = smin(f, capsule(q, (0, -.092, .018), (0, -.114 - s.get('nose', 0), -.028), .0055, .0085), .011)  # nose
    f = smin(f, ellipsoid(m, (.0095, -.1, -.032), (.0075, .009, .006)), .006)
    f = -smin(-f, ellipsoid(m, (.034 * w, -.085, -.062), (.014, .014, .022)), .02 * s.get('gaunt', 1)) if s.get('gaunt') else f
    f = smin(f, ellipsoid(q, (0, -.088, -.0585), (.02, .012, .0052)), .006)  # upper lip
    f = smin(f, ellipsoid(q, (0, -.087, -.0685), (.016, .012, .0058)), .006)  # lower lip
    f = np.maximum(f, -ellipsoid(q, (0, -.101, -.0635), (.021, .012, .0017)))
    f = np.maximum(f, -ellipsoid(q, (0, -.099, -.079), (.013, .01, .0045)) - .0)
    lid = ellipsoid(m, (.031 * w, -.0735, .0065), (.0165, .0155, .0125))  # lids close over the eyeball
    open_ = ellipsoid(m, (.0305 * w, -.092, .0045 - s.get('tired', 0)), (.0125, .02, .0048 * s.get('open', 1)))
    f = np.minimum(f, np.maximum(lid, -open_))
    f = smin(f, ellipsoid(m, (.078 * w, .012, -.008), (.008, .016, .026)), .008)  # ear
    f = smin(f, capsule(q, (0, .02, -.07), (0, .035, -.22), .046 * s.get('neck', 1), .05 * s.get('neck', 1)), .03)
    return f


def sitter(i):
    sc = reset()
    sc.cycles.samples = int(os.environ.get('HM_SPP', 384))
    S = [dict(skin='#a98a70', hair='#4a4641', coat='#34302f', turn=.44, gaunt=1, nose=.005, open=.78, w=1.03, neck=1.1, tired=.0),
         dict(skin='#c2a48b', hair='#1e1410', coat='#5e3a42', turn=-.42, open=.85, w=.95, neck=.96, tired=.001, jaw=.6, nose=-.006, chin=.012, full=1),
         dict(skin='#c4a68e', hair='#4a3323', coat='#6f6652', turn=.24, open=1.16, w=1.1, neck=.84, jaw=.7, nose=-.009, chin=.01, full=1),
         dict(b=0, skin='#b3947a', hair='#33291f', coat='#4a3c2c', turn=-.36, gaunt=1, nose=.008, open=.9, w=.96, neck=.98, shaven=1, specs='#8a6a35'),  # Gideon
         dict(b=1, skin='#c4a78d', hair='#5a462c', coat='#2c3c4e', turn=.4, open=.9, w=1.02, neck=1.0, jaw=.8, nose=.0, chin=.008, full=1, bun=1),  # Margaret
         dict(b=1, skin='#b8977c', hair='#2a1a12', coat='#3b3d45', turn=.12, open=1.05, w=.97, neck=.95, jaw=.65, nose=-.006, chin=.012, full=1, lace='#7a2a22'),  # you
         dict(b=0, skin='#a99a88', coat='#77736a', turn=.1, gaunt=1, shaven=1, band=1, scar=1, w=1.0),
         dict(b=0, skin='#a39482', coat='#77736a', hair='#1c1815', turn=-.12, band=1, w=1.05, neck=1.1),
         dict(b=0, skin='#a39482', coat='#77736a', hair='#1c1815', turn=.14, specs='#0c0c0c', w=.98),
         dict(b=0, skin='#a99a88', coat='#77736a', hair='#24201c', turn=-.1, shaven=1, specs='#0c0c0c', scar=1, w=.94)][i]
    b = S.get('b', i)  # 0 a man, 1 a woman, 2 a child
    lo, hi = (-.34, -.2, -.5), (.34, .24, .2)
    g = grid(lo, hi, STEP)
    H = rotz(g, S['turn'])
    if b == 2:  # a child: bigger skull, shorter face
        H = [H[0] / .88, H[1] / .88, np.where(H[2] < 0, H[2] / .76, H[2] / .9)]
    f = head(H, S)
    SK = skin('skin', S['skin'], 0)
    body = np.maximum(f, -(g[2] + (.2, .186, .24)[b]))
    sculpt('head', body, lo, STEP, SK)
    # eyes
    eyeW, iris = mat('eyew', '#8d8474', .25, var=.03, spec=.6), mat('iris', ['#2b2a26', '#2d2218', '#26302f'][b], .12, var=.1, spec=.8)
    PUP = mat('pupil', '#020202', .08, var=0, spec=.8)
    eyes = []
    R3 = Matrix.Rotation(S['turn'], 3, 'Z')
    k = .88 if b == 2 else 1
    for s_ in (-1, 1):
        c = R3 @ Vector((s_ * .031 * S['w'] * k, -.0735 * k, .0055 * k))
        piv = bpy.data.objects.new('e', None)
        sc.collection.objects.link(piv)
        piv.location = c
        for r_, m_, d in ((.0142, eyeW, 0), (.0076, iris, -.0079), (.0034, PUP, -.0126)):
            o = lathe((0, d * k, 0), [(r_ * k * math.sin(a * math.pi / 12), -r_ * k * math.cos(a * math.pi / 12)) for a in range(13)], m_, 20)
            o.parent = piv
        eyes.append(piv)
    HAIR = mat('hair', S.get('hair', '#24201c'), .5, var=.45, scale=7, stretch=(14, 14, 1.4), spec=.35, bump=.5, bscale=60)
    COAT = mat('coat', S['coat'], .9, var=.14, scale=8, spec=.12)
    x, y, z = H
    ax = np.abs(x)
    # what a painter would state firmly, because the picture is read from across a room
    m_ = [ax, y, z]
    w_ = S['w']
    inner, outer = [(.031, .0265), (.037, .027), (.033, .031)][b]  # stern, sad, level
    sculpt('brows', smin(capsule(m_, (.013, -.1, inner), (.03 * w_, -.097, .036), .0042, .0048), capsule(m_, (.03 * w_, -.097, .036), (.05 * w_, -.08, outer), .0048, .0026), .004), lo, STEP, mat('brow', ['#3a3530', '#1a100c', '#3a281b'][b], .9, var=.2))
    sculpt('lash', smin(capsule(m_, (.0155 * w_, -.0885, .0085), (.03 * w_, -.0915, .0135), .0026, .003), capsule(m_, (.03 * w_, -.0915, .0135), (.0475 * w_, -.083, .0075), .003, .0024), .003), lo, STEP, mat('lash', '#120b08', .9, var=0))
    if b:
        sculpt('lips', np.maximum(np.minimum(ellipsoid(H, (0, -.0888, -.0585), (.021, .0125, .0054)), ellipsoid(H, (0, -.0878, -.0687), (.0165, .0125, .0058))), -ellipsoid(H, (0, -.103, -.0635), (.022, .012, .0012))), lo, STEP, mat('lips', ['', '#8c4a40', '#a0675a'][b], .5, var=.1))
    skull = ellipsoid(H, (0, .016, .034), (.081, .1, .097))
    strand = .0011 * np.sin(x * 520 + np.sin(z * 40) * 3) + .0009 * np.sin(x * 310 + z * 70)
    shoulders = smin(capsule([np.abs(g[0]), g[1], g[2]], (.0, .04, -.27), (.2, .05, -.345), .055, .07), ellipsoid(g, (0, .04, -.47), (.25, .13, .2)), .07)
    if b == 0:  # Aldric: cropped grey hair, side whiskers and beard, black coat, a little linen
        cap = np.maximum(skull + strand, -(z - .052 - (y + .03) * -.55))
        cap = np.maximum(cap, -(y + .066 - ax * .25))
        wh = smin(capsule([ax, y, z], (.072, -.012, .03), (.05, -.052, -.085), .012, .02), ellipsoid(H, (0, -.066, -.118), (.04, .032, .046)), .03) + strand * 1.6 + .0012 * np.sin(z * 260)
        mo = capsule([ax, y, z], (.004, -.1, -.047), (.03, -.082, -.062), .0065, .004) + strand
        if S.get('shaven'):
            wh = wh + .5
            mo = mo + .5
        if S.get('band'):
            cap = cap + .5
        sculpt('hair', np.minimum(np.minimum(cap, np.maximum(wh, -ellipsoid(H, (0, -.1, -.064), (.02, .02, .008)))), mo), lo, STEP, HAIR)
        coat = np.maximum(smin(shoulders, capsule(g, (0, .03, -.19), (0, .03, -.25), .068, .085), .03), -np.maximum(np.maximum(np.abs(g[0]) - (-.215 - g[2]) * -.0 - .012 - np.clip(-.2 - g[2], 0, 1) * .33, g[1] - .0), -(g[2] + .42)))
        col = np.maximum(np.abs(capsule(g, (0, .038, -.2), (0, .042, -.135), .078, .068)) - .007, np.maximum(-(g[1] - .0) - .012, g[2] + .125))
        sculpt('coat', np.minimum(coat, col), lo, STEP, COAT)
        lin_ = mat('linen', '#9a907c', .9, var=.1, scale=18)
        sh = np.maximum(smin(ellipsoid(g, (0, .035, -.36), (.11, .1, .17)), capsule(g, (0, .03, -.17), (0, .03, -.23), .056, .062), .02), -(g[2] + .42))
        sculpt('shirt', sh, lo, STEP, lin_)
        if i < 6:
            sculpt('tie', np.minimum(capsule([np.abs(g[0]), g[1], g[2]], (.004, -.038, -.205), (.034, -.034, -.212), .009, .013), capsule(g, (0, -.036, -.21), (.006, -.075, -.36), .01, .02)), lo, STEP, mat('tie', '#100e0e', .6, var=.1))
    elif b == 1:  # Elara: centre parting, hair drawn over the ears into a low knot, high collar
        wave = .0022 * np.sin((ax * 120 + (z - .05) * 70))
        cap = np.maximum(skull - .004 + strand + wave, -(z - .058 + np.clip(ax, 0, .08) * .95 + (y + .02) * .35))
        cap = np.maximum(cap, -np.minimum(ax - .0016, .004) * (z > .02) - .0)
        sides = ellipsoid([ax, y, z], (.066, .022, -.004), (.026, .05, .052)) + strand + wave
        kc = (0, .03, .135) if S.get('bun') else (0, .112, -.045)
        knot = ellipsoid(H, kc, (.05, .04, .042)) + .003 * np.sin(np.arctan2(z + .045, x) * 5 + y * 90)
        sculpt('hair', smin(smin(cap, sides, .012), knot, .015), lo, STEP, HAIR)
        pl = .0035 * np.sin(g[0] * 150) * (g[2] < -.25)
        sculpt('dress', np.maximum(smin(shoulders + pl, capsule(g, (0, .03, -.19), (0, .032, -.25), .05, .066), .035), np.maximum(-(g[2] + .48), g[2] + .172)), lo, STEP, COAT)
        lace = capsule(rotz(g, 0), (0, .029, -.17), (0, .029, -.176), .054, .057) + .003 * np.sin(np.arctan2(g[1] - .03, g[0]) * 26)
        sculpt('lace', np.maximum(np.abs(lace) - .0025, np.abs(g[2] + .172) - .013), lo, STEP, mat('lace', S.get('lace', '#a89c84'), .95, var=.1))
        sculpt('brooch', ellipsoid(g, (0, -.036, -.206), (.012, .006, .015)), lo, STEP, mat('jet', '#0a0909', .1, var=0, spec=.9))
    else:  # the youngest: loose hair, pale pinafore, a doll held a little too tightly
        fall = np.maximum(ellipsoid(H, (0, .018, -.06), (.1, .088, .2)), -ellipsoid(H, (0, -.075, -.06), (.064, .09, .13)))
        fringe = np.maximum(skull - .005, -(z - .03 + np.sin(x * 240) * .002 + np.sin(x * 67) * .003))
        sculpt('hair', np.maximum(smin(np.minimum(skull - .003 + (z < .03) * .02, fringe), fall, .012) + strand * 1.8 + .0018 * np.sin(x * 210 + z * 18), -(z + .24)), lo, STEP, HAIR)
        gs = [g[0] / .82, g[1], g[2] / .98 - .0]
        sh = smin(capsule([np.abs(gs[0]), g[1], g[2]], (.0, .04, -.2), (.105, .045, -.265), .042, .05), ellipsoid(gs, (0, .03, -.46), (.145, .11, .21)), .06) + .003 * np.sin(g[0] * 130) * (g[2] < -.26)
        arm = capsule(g, (-.135, .0, -.31), (-.02, -.14, -.37), .04, .03)
        arm = np.minimum(arm, capsule(g, (.135, .0, -.31), (.1, -.13, -.4), .04, .03))
        sculpt('dress', smin(sh, arm, .03), lo, STEP, COAT)
        sculpt('hand', smin(ellipsoid(g, (.0, -.168, -.365), (.026, .018, .018)), capsule(g, (.01, -.178, -.357), (.032, -.182, -.37), .008, .007), .01), lo, STEP, SK)
        D = rotz(g, -.35, (.06, -.15))
        sculpt('dollhead', smin(ellipsoid(D, (.06, -.15, -.285), (.034, .032, .038)), ellipsoid(D, (.06, -.183, -.29), (.004, .005, .004)), .004), lo, STEP, mat('bisque', '#a8947c', .25, var=.12, spec=.5))
        for s_ in (-1, 1):  # two chips of black glass
            q = lathe((.06 + s_ * .0125 + .011, -.1765, -.2805), [(0, -.005), (.005, 0), (0, .005)], PUP, 10)
        sculpt('dollhair', np.maximum(ellipsoid(D, (.06, -.145, -.277), (.039, .035, .042)), -ellipsoid(D, (.06, -.19, -.297), (.029, .03, .036))), lo, STEP, mat('dh', '#15100c', .7, var=.3))
        sculpt('dolldress', np.maximum(smin(capsule(D, (.06, -.145, -.34), (.07, -.145, -.5), .03, .07), capsule([np.abs(D[0] - .06), D[1], D[2]], (.028, -.15, -.335), (.06, -.165, -.39), .013, .011), .012) + .002 * np.sin(D[0] * 260), -(g[2] + .5)), lo, STEP, mat('dd', '#35201f', .95, var=.2))
    if S.get('specs'):
        rr = np.sqrt((ax - .032 * w_) ** 2 + (z - .004) ** 2)
        t_ = .0027 if i == 3 else .0034
        gl = np.sqrt((rr - .0195) ** 2 + (y + .1 - ax * .25) ** 2) - t_
        gl = np.minimum(gl, capsule(m_, (0, -.104, .008), (.013, -.099, .008), t_, t_))
        gl = np.minimum(gl, capsule(m_, (.051 * w_, -.088, .006), (.082 * w_, .0, .004), t_, t_))
        sculpt('specs', gl, lo, STEP, mat('specs', S['specs'], .3, .6 if i == 3 else 0, var=.1, spec=.6))
    if S.get('band'):  # wound linen, not quite clean
        bd = np.maximum(ellipsoid(H, (0, .014, .04), (.088, .108, .1)) + .0016 * np.sin((z + x * .35) * 330), -(z - .045 - x * .12))
        sculpt('band', bd, lo, STEP, mat('band', '#c9c3b2', .95, var=.12, scale=12))
        sculpt('seep', np.maximum(ellipsoid(H, (.035, -.072, .078), (.02, .026, .014)), bd - .0012), lo, STEP, mat('seep', '#3a120e', .9, var=.4, scale=30))
    if S.get('scar'):
        pts = [(.02, -.098, .03), (.028, -.1, -.02), (.04, -.082, -.052), (.046, -.062, -.084)]
        HF = [x, np.zeros_like(y), z]  # drawn on the face from the front
        pts = [(p[0], 0, p[2]) for p in pts]
        sc_ = np.minimum.reduce([capsule(HF, p, q, .0034, .0034) for p, q in zip(pts, pts[1:])] + [capsule(HF, (p[0] + (q[0] - p[0]) * t - .012, 0, p[2] + (q[2] - p[2]) * t - .002), (p[0] + (q[0] - p[0]) * t + .013, 0, p[2] + (q[2] - p[2]) * t + .003), .0016, .0016) for p, q in zip(pts[1:], pts[2:]) for t in (.1, .6)])
        sculpt('scar', np.maximum(np.maximum(sc_, f - .0028), y + .02), lo, STEP, mat('scar', '#2e0c09', .7, var=.3))
    # dark ground and the painter's light
    back = mat('back', ['#4a4236', '#4a3d38', '#434738'][b], 1, var=.5, scale=2.2, spec=0)
    obj('back', [(-1, .5, -1), (1, .5, -1), (1, .5, 1), (-1, .5, 1)], [(0, 1, 2, 3)], back)
    world('#3a342c', .12)
    area((-.62, -1.0, .72), .62, '#ffe8cc', 21, (0, 0, -.1))
    area((-.5, .3, .6), .3, '#8f9aa0', 2.2, (0, .1, -.1))
    area((.5, -.1, .1), .5, '#b89870', 2.6, (.25, .5, -.05))  # the ground is a little lighter behind the dark side of the face
    area((1.1, -.9, -.1), 1.0, '#8f735c', 6.5, (0, 0, -.15))
    cam = bpy.data.cameras.new('c')
    cam.lens, cam.sensor_width = 85, 24
    co = bpy.data.objects.new('c', cam)
    sc.collection.objects.link(co)
    z0 = [-.06, -.06, -.125][b]
    co.location = (0, [-1.3, -1.28, -1.7][b], z0 + .03)
    co.rotation_euler = (math.radians(90 - 1), 0, 0)
    sc.camera = co
    iw, ih = 46 / PX / 2 - .115 + .01, (wallz(3) - wallz(47)) / 2 - .115 + .01
    sc.render.resolution_x, sc.render.resolution_y = 480, round(480 * ih / iw * K)  # the wall leans away from the camera, so the picture is painted to look right from there
    sc.view_settings.look = 'AgX - Medium High Contrast'
    if i > 5:  # a photographer's light: flat and hard
        area((.3, -1.4, .3), .3, '#ffffff', 12, (0, 0, -.05))
    gaze = GAZE if i < 3 else (0,)
    for k_, a in enumerate(gaze):
        base = .0 - S['turn'] * 0
        for e in eyes:  # they look out at the room, whatever way the head is turned
            e.rotation_euler = (.0, 0, a + base)
        p = render('raw%d_%d' % (i, k_ if len(gaze) > 1 else 1))
        a_ = load(p)
        a_[..., :3] = paint(a_, 6, .85 if i < 6 else .3)[..., :3]
        r = np.random.default_rng(i)
        h, w = a_.shape[:2]
        a_[..., :3] *= (1 + (r.random((h, w, 1)) - .5) * .06)  # canvas
        yy, xx = np.mgrid[0:h, 0:w]
        v = np.clip(1.12 - (((xx / w - .42) / .75) ** 2 + ((yy / h - .42) / .8) ** 2) * .75, .2, 1)
        a_[..., :3] = a_[..., :3] * v[..., None] * np.array([1.03, 1.0, .92])  # old varnish
        if i > 5:
            a_[..., :3] = (a_[..., :3] @ np.array([.3, .59, .11]))[..., None] * np.array([1.0, .97, .9])
        a_[..., :3] = np.clip(a_[..., :3], 0, 1) ** .74  # hung in a dark hall: lift the clothes and the ground  # old varnish
        save(a_, os.path.join(OUT, 'portrait%d_%d.png' % (i, k_ if len(gaze) > 1 else 1)))


for i in ids:
    sitter(i)
