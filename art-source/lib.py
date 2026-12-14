"""Shared modelling and rendering helpers for The Hollow Manor's artwork.

Everything is placed in the game's own 640 x 384 coordinates. One metre is 40 units wide.
The camera is parallel and looks down at 45 degrees, so one metre of height covers 28.3 units."""
import bpy, math, random, os, sys
import numpy as np
from mathutils import Vector, Matrix

HERE = os.path.dirname(os.path.abspath(__file__))
PX = 40.0
K = math.sin(math.radians(45))
OUT = os.environ.get('HM_OUT', os.path.join(HERE, 'out'))
os.makedirs(OUT, exist_ok=True)


def P(x, y, z=0.0):
    """game position on the floor (and a height in metres) -> world"""
    return Vector(((x - 320) / PX, -(y - 64) / (PX * K), z))


def wallz(y):
    """height on the back wall that appears at screen row y"""
    return (64 - y) / (PX * K)


def reset():
    bpy.ops.wm.read_factory_settings(use_empty=True)
    sc = bpy.context.scene
    sc.render.engine = 'CYCLES'
    pr = bpy.context.preferences.addons['cycles'].preferences
    for t in ('OPTIX', 'CUDA'):
        try:
            pr.compute_device_type = t
            pr.get_devices()
            for d in pr.devices:
                d.use = d.type == t
            sc.cycles.device = 'GPU'
            break
        except Exception:
            pass
    sc.cycles.samples = int(os.environ.get('HM_SPP', 384))
    sc.cycles.use_denoising = True
    sc.cycles.max_bounces = 8
    sc.cycles.caustics_reflective = sc.cycles.caustics_refractive = False
    sc.view_settings.view_transform = 'AgX'
    sc.render.image_settings.file_format = 'PNG'
    sc.render.image_settings.color_mode = 'RGBA'
    sc.render.image_settings.color_depth = '16'
    w = bpy.data.worlds.new('w')
    sc.world = w
    w.use_nodes = True
    return sc


def world(col, k):
    bg = bpy.context.scene.world.node_tree.nodes['Background']
    bg.inputs[0].default_value = (*lin(col), 1)
    bg.inputs[1].default_value = k


def camera(cx=320, cy=192, w=640, h=384, scale=2):
    sc = bpy.context.scene
    cam = bpy.data.cameras.new('cam')
    cam.type = 'ORTHO'
    cam.ortho_scale = max(w, h) / PX
    cam.clip_end = 200
    ob = bpy.data.objects.new('cam', cam)
    sc.collection.objects.link(ob)
    d = Vector((0, math.cos(math.radians(45)), -math.sin(math.radians(45))))
    ob.location = P(cx, cy) - d * 40
    ob.rotation_euler = (math.radians(45), 0, 0)
    sc.camera = ob
    sc.render.resolution_x, sc.render.resolution_y = int(w * scale), int(h * scale)
    return ob


def lin(h):
    if isinstance(h, str):
        h = h.lstrip('#')
        h = [int(h[i:i + 2], 16) / 255 for i in (0, 2, 4)]
    return tuple(c / 12.92 if c <= .04045 else ((c + .055) / 1.055) ** 2.4 for c in h)


# ---------- materials ----------
def mat(name, col, rough=.6, metal=0.0, var=.12, scale=3.0, stretch=(1, 1, 1), bump=.0, bscale=40, spec=.4, dirt=None, coat=0.0, per=0.0):
    """a plain painted material: one colour, slow variation, soft wear. `per` varies it by object"""
    m = bpy.data.materials.new(name)
    m.use_nodes = True
    n, l = m.node_tree.nodes, m.node_tree.links
    b = n['Principled BSDF']
    b.inputs['Roughness'].default_value = rough
    b.inputs['Metallic'].default_value = metal
    b.inputs['Specular IOR Level'].default_value = spec
    b.inputs['Coat Weight'].default_value = coat
    b.inputs['Coat Roughness'].default_value = .25
    tc = n.new('ShaderNodeTexCoord')
    mp = n.new('ShaderNodeMapping')
    mp.inputs['Scale'].default_value = stretch
    l.new(tc.outputs['Object'], mp.inputs['Vector'])
    oi = n.new('ShaderNodeObjectInfo')
    ad = n.new('ShaderNodeVectorMath')
    ad.operation = 'ADD'
    ml = n.new('ShaderNodeVectorMath')
    ml.operation = 'SCALE'
    ml.inputs['Scale'].default_value = 37
    cx = n.new('ShaderNodeCombineXYZ')
    for i in range(3):
        l.new(oi.outputs['Random'], cx.inputs[i])
    l.new(cx.outputs[0], ml.inputs[0])
    l.new(mp.outputs[0], ad.inputs[0])
    l.new(ml.outputs[0], ad.inputs[1])
    no = n.new('ShaderNodeTexNoise')
    no.inputs['Scale'].default_value = scale
    no.inputs['Detail'].default_value = 5
    no.inputs['Roughness'].default_value = .55
    l.new(ad.outputs[0], no.inputs['Vector'])
    rp = n.new('ShaderNodeValToRGB')
    c = np.array(lin(col))
    rp.color_ramp.elements[0].position, rp.color_ramp.elements[1].position = .3, .72
    rp.color_ramp.elements[0].color = (*(c * (1 - var * 2.2)).clip(0), 1)
    rp.color_ramp.elements[1].color = (*(c * (1 + var * 1.6)), 1)
    l.new(no.outputs['Fac'], rp.inputs[0])
    last = rp.outputs[0]
    if per:
        hs = n.new('ShaderNodeHueSaturation')
        mr = n.new('ShaderNodeMapRange')
        mr.inputs['To Min'].default_value, mr.inputs['To Max'].default_value = 1 - per, 1 + per
        l.new(oi.outputs['Random'], mr.inputs[0])
        l.new(mr.outputs[0], hs.inputs['Value'])
        l.new(last, hs.inputs['Color'])
        last = hs.outputs[0]
    if dirt:  # grime gathers in corners and under mouldings
        ao = n.new('ShaderNodeAmbientOcclusion')
        ao.inputs['Distance'].default_value = .18
        ao.samples = 8
        mx = n.new('ShaderNodeMix')
        mx.data_type = 'RGBA'
        cr = n.new('ShaderNodeValToRGB')
        cr.color_ramp.elements[0].position, cr.color_ramp.elements[1].position = .35, .85
        l.new(ao.outputs['AO'], cr.inputs[0])
        l.new(cr.outputs[0], mx.inputs['Factor'])
        mx.inputs[6].default_value = (*lin(dirt), 1)
        l.new(last, mx.inputs[7])
        last = mx.outputs[2]
    l.new(last, b.inputs['Base Color'])
    if bump:
        n2 = n.new('ShaderNodeTexNoise')
        n2.inputs['Scale'].default_value = bscale
        n2.inputs['Detail'].default_value = 4
        l.new(ad.outputs[0], n2.inputs['Vector'])
        bp = n.new('ShaderNodeBump')
        bp.inputs['Strength'].default_value = bump
        bp.inputs['Distance'].default_value = .01
        l.new(n2.outputs['Fac'], bp.inputs['Height'])
        l.new(bp.outputs[0], b.inputs['Normal'])
    return m


def picture(name, path, rough=.8, bump=0.0, spec=.2, tint=None):
    """a material that shows an image through the mesh's UVs"""
    m = bpy.data.materials.new(name)
    m.use_nodes = True
    n, l = m.node_tree.nodes, m.node_tree.links
    b = n['Principled BSDF']
    b.inputs['Roughness'].default_value = rough
    b.inputs['Specular IOR Level'].default_value = spec
    t = n.new('ShaderNodeTexImage')
    t.image = bpy.data.images.load(path)
    t.extension = 'EXTEND'
    l.new(t.outputs[0], b.inputs['Base Color'])
    if bump:
        bp = n.new('ShaderNodeBump')
        bp.inputs['Strength'].default_value = bump
        bp.inputs['Distance'].default_value = .01
        l.new(t.outputs[0], bp.inputs['Height'])
        l.new(bp.outputs[0], b.inputs['Normal'])
    return m


def glow(name, col, k):
    m = bpy.data.materials.new(name)
    m.use_nodes = True
    n = m.node_tree.nodes
    b = n['Principled BSDF']
    b.inputs['Base Color'].default_value = (0, 0, 0, 1)
    b.inputs['Emission Color'].default_value = (*lin(col), 1)
    b.inputs['Emission Strength'].default_value = k
    return m


# ---------- geometry ----------
def obj(name, verts, faces, m=None, smooth=False, uvs=None):
    me = bpy.data.meshes.new(name)
    me.from_pydata([tuple(v) for v in verts], [], faces)
    if uvs is not None:
        lay = me.uv_layers.new()
        for lp in me.loops:
            lay.data[lp.index].uv = uvs[lp.vertex_index]
    me.validate()
    me.update()
    ob = bpy.data.objects.new(name, me)
    bpy.context.scene.collection.objects.link(ob)
    if m:
        me.materials.append(m)
    if smooth:
        me.shade_smooth()
    return ob


def bevel(ob, w=.006, seg=2):
    b = ob.modifiers.new('b', 'BEVEL')
    b.width, b.segments, b.limit_method = w, seg, 'ANGLE'
    return ob


def box(c, s, m, bev=.006, rot=(0, 0, 0), name='box'):
    """centre, full size in metres"""
    x, y, z = [v / 2 for v in s]
    vs = [(i * x, j * y, k * z) for i in (-1, 1) for j in (-1, 1) for k in (-1, 1)]
    ob = obj(name, vs, [(0, 1, 3, 2), (4, 6, 7, 5), (0, 4, 5, 1), (2, 3, 7, 6), (0, 2, 6, 4), (1, 5, 7, 3)], m)
    ob.location = c
    ob.rotation_euler = rot
    if bev:
        bevel(ob, bev)
    return ob


def slab(x0, x1, y0, y1, z0, z1, m, bev=.006):
    """a block given by its footprint in game units and its heights in metres"""
    a, b = P(x0, y0, z0), P(x1, y1, z1)
    return box((a + b) / 2, (abs(b.x - a.x), abs(b.y - a.y), z1 - z0), m, bev)


def lathe(c, prof, m, seg=28, rot=(0, 0, 0), name='lathe'):
    """profile = [(radius, height)...] turned about the vertical"""
    vs, fs, n = [], [], len(prof)
    for r, z in prof:
        for i in range(seg):
            a = i * math.tau / seg
            vs.append((r * math.cos(a), r * math.sin(a), z))
    for j in range(n - 1):
        for i in range(seg):
            k = (i + 1) % seg
            fs.append((j * seg + i, j * seg + k, (j + 1) * seg + k, (j + 1) * seg + i))
    fs += [tuple(range(seg))[::-1], tuple((n - 1) * seg + i for i in range(seg))]
    ob = obj(name, vs, fs, m, True)
    ob.location = c
    ob.rotation_euler = rot
    es = ob.modifiers.new('e', 'EDGE_SPLIT')
    es.split_angle = math.radians(40)
    return ob


def turned(a, b, prof, m, seg=14):
    """a turned rod from a to b. profile = [(t 0..1, radius)...]"""
    a, b = Vector(a), Vector(b)
    d = b - a
    ob = lathe(a, [(r, t * d.length) for t, r in prof], m, seg)
    ob.rotation_mode = 'QUATERNION'
    ob.rotation_quaternion = d.to_track_quat('Z', 'Y')
    return ob


def tube(pts, r, m, taper=None, res=10, cyclic=False):
    cu = bpy.data.curves.new('t', 'CURVE')
    cu.dimensions = '3D'
    cu.bevel_depth, cu.bevel_resolution, cu.resolution_u, cu.use_fill_caps = r, 4, res, True
    sp = cu.splines.new('BEZIER')
    sp.bezier_points.add(len(pts) - 1)
    sp.use_cyclic_u = cyclic
    for i, p in enumerate(pts):
        q = sp.bezier_points[i]
        q.co = p
        q.handle_left_type = q.handle_right_type = 'AUTO'
        if taper:
            q.radius = taper[i]
    ob = bpy.data.objects.new('t', cu)
    bpy.context.scene.collection.objects.link(ob)
    cu.materials.append(m)
    return ob


def moulding(x0, x1, y, prof, m, z=0.0):
    """a moulding run along the back wall. profile = [(out from wall, height)...] in metres"""
    a, b = P(x0, y), P(x1, y)
    n = len(prof)
    vs = [(a.x, a.y - o, z + h) for o, h in prof] + [(b.x, b.y - o, z + h) for o, h in prof]
    fs = [(i, i + 1, n + i + 1, n + i) for i in range(n - 1)] + [tuple(range(n)), tuple(range(2 * n - 1, n - 1, -1))]
    return bevel(obj('mould', vs, fs, m), .003, 2)


def area(loc, size, col, power, look=None, shape='DISK'):
    li = bpy.data.lights.new('a', 'AREA')
    li.shape, li.size, li.energy, li.color = shape, size, power, lin(col)
    ob = bpy.data.objects.new('a', li)
    ob.location = loc
    ob.rotation_mode = 'QUATERNION'
    ob.rotation_quaternion = (Vector(look if look is not None else (loc[0], loc[1], 0)) - Vector(loc)).to_track_quat('-Z', 'Y')
    bpy.context.scene.collection.objects.link(ob)
    return ob


def point(loc, r, col, power):
    li = bpy.data.lights.new('p', 'POINT')
    li.shadow_soft_size, li.energy, li.color = r, power, lin(col)
    ob = bpy.data.objects.new('p', li)
    ob.location = loc
    bpy.context.scene.collection.objects.link(ob)
    return ob


def sun(direction, col, power, angle=.6):
    li = bpy.data.lights.new('s', 'SUN')
    li.energy, li.color, li.angle = power, lin(col), math.radians(angle)
    ob = bpy.data.objects.new('s', li)
    ob.rotation_mode = 'QUATERNION'
    ob.rotation_quaternion = Vector(direction).to_track_quat('-Z', 'Y')
    bpy.context.scene.collection.objects.link(ob)
    return ob


# ---------- sculpting with distance fields ----------
def smin(a, b, k):
    h = np.clip(.5 + .5 * (b - a) / k, 0, 1)
    return b * (1 - h) + a * h - k * h * (1 - h)


def grid(lo, hi, step):
    ax = [np.arange(lo[i], hi[i] + step, step, dtype=np.float32) for i in range(3)]
    return np.meshgrid(*ax, indexing='ij')


def ellipsoid(p, c, r):
    q = [(p[i] - c[i]) / r[i] for i in range(3)]
    k = np.sqrt(q[0] ** 2 + q[1] ** 2 + q[2] ** 2)
    return (k - 1) * min(r)


def capsule(p, a, b, ra, rb=None):
    rb = ra if rb is None else rb
    ba = [b[i] - a[i] for i in range(3)]
    pa = [p[i] - a[i] for i in range(3)]
    h = np.clip(sum(pa[i] * ba[i] for i in range(3)) / max(1e-9, sum(v * v for v in ba)), 0, 1)
    return np.sqrt(sum((pa[i] - ba[i] * h) ** 2 for i in range(3))) - (ra + (rb - ra) * h)


def sculpt(name, f, lo, step, m, smooth=True):
    import openvdb
    g = openvdb.FloatGrid()
    g.background = .2
    g.copyFromArray(np.clip(f, -.2, .2).astype(np.float32))
    v, q = g.convertToQuads(0.0)
    v = v * step + np.array(lo)
    return obj(name, v, [tuple(int(i) for i in r) for r in q], m, smooth)


# ---------- output ----------
def render(name):
    sc = bpy.context.scene
    sc.render.filepath = os.path.join(OUT, name + '.png')
    bpy.ops.render.render(write_still=True)
    return sc.render.filepath


def load(path):
    im = bpy.data.images.load(path, check_existing=False)
    im.colorspace_settings.name = 'Non-Color'
    w, h = im.size
    a = np.empty(w * h * 4, np.float32)
    im.pixels.foreach_get(a)
    bpy.data.images.remove(im)
    return a.reshape(h, w, 4)[::-1].copy()


def save(a, path, quality=88):
    h, w = a.shape[:2]
    if a.shape[2] == 3:
        a = np.dstack([a, np.ones((h, w), np.float32)])
    im = bpy.data.images.new('o', w, h, alpha=True, float_buffer=False)
    im.colorspace_settings.name = 'Non-Color'
    im.alpha_mode = 'CHANNEL_PACKED'
    im.pixels.foreach_set(np.clip(a, 0, 1)[::-1].astype(np.float32).ravel())
    sc = bpy.data.scenes.new('save')
    s = sc.render.image_settings
    s.file_format = 'WEBP' if path.endswith('webp') else 'PNG'
    s.color_mode, s.quality = 'RGBA', quality
    sc.view_settings.view_transform = 'Raw'
    im.save_render(path, scene=sc)
    bpy.data.images.remove(im)
    bpy.data.scenes.remove(sc)


def boxsum(a, r):
    p = np.pad(a, [(r + 1, r), (r + 1, r)] + [(0, 0)] * (a.ndim - 2), mode='edge').astype(np.float64)
    c = p.cumsum(0).cumsum(1)
    n = 2 * r + 1
    return (c[n:, n:] - c[:-n, n:] - c[n:, :-n] + c[:-n, :-n]) / (n * n)


def paint(a, r=2, k=.6):
    """gathers detail into small dabs, the way a brush would, and keeps edges. k mixes it with the original"""
    rgb = a[..., :3]
    lum = rgb @ np.array([.3, .59, .11])
    m = boxsum(rgb, r // 2 if r > 1 else 1)
    mean = boxsum(lum[..., None], r // 2 if r > 1 else 1)[..., 0]
    var = boxsum((lum ** 2)[..., None], r // 2 if r > 1 else 1)[..., 0] - mean ** 2
    best, out = None, None
    for dy, dx in ((-r, -r), (-r, r), (r, -r), (r, r), (0, 0)):
        d = (dy // 2, dx // 2)
        v, c = np.roll(var, d, (0, 1)), np.roll(m, d, (0, 1))
        if best is None:
            best, out = v, c.copy()
        else:
            w = v < best
            best = np.where(w, v, best)
            out[w] = c[w]
    b = a.copy()
    b[..., :3] = rgb * (1 - k) + out * k
    return b
