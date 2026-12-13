"""Turns the renders into the files the game loads. Run after foyer.py and heroine.py:
blender -b --factory-startup -P art-source/pack.py"""
import sys, os, json
sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
from lib import *

DST = os.path.join(os.path.dirname(HERE), 'assets')
os.makedirs(DST, exist_ok=True)


def grade(a, sat=.9, lift=0.0):
    """one restrained grade for everything: a little less colour, shadows towards varnish brown"""
    c = a[..., :3]
    l = (c @ np.array([.3, .59, .11]))[..., None]
    c = l + (c - l) * sat
    c = c + np.array([.011, .0075, .005]) * (1 - np.clip(l * 4, 0, 1)) * lift
    b = a.copy()
    b[..., :3] = np.clip(c, 0, 1)
    return b


for tag in ('night', 'lit'):
    a = load(os.path.join(OUT, 'foyer_%s.png' % tag))
    full = grade(paint(a, 2, .5), .88, 1 if tag == 'night' else 0)
    save(full[..., :3], os.path.join(DST, 'foyer-%s.webp' % tag), 86)
    rows = [grade(paint(load(os.path.join(OUT, 'eyes%d_%s.png' % (k, tag))), 2, .5), .88, 1 if tag == 'night' else 0) for k in (0, 2)]
    save(np.vstack(rows)[..., :3], os.path.join(DST, 'foyer-eyes-%s.webp' % tag), 86)
    ro = load(os.path.join(OUT, 'roses_%s.png' % tag))
    rk = [load(os.path.join(OUT, 'rock%d_%s.png' % (k, tag))) for k in range(6)]
    h = max(ro.shape[0], rk[0].shape[0])
    cells = [np.pad(q, ((0, h - q.shape[0]), (0, 0), (0, 0))) for q in [ro] + rk]
    print('PROPS', tag, [q.shape for q in cells])
    save(grade(np.hstack(cells), .88), os.path.join(DST, 'foyer-props-%s.webp' % tag), 88)

for tag in ('amb', 'lamp'):
    rows = [np.hstack([load(os.path.join(OUT, 'h_%s_%s_%s.png' % (d, f, tag))) for f in ['w%d' % i for i in range(12)] + ['s%d' % i for i in range(6)]]) for d in ('down', 'right', 'up', 'left')]
    save(grade(np.vstack(rows), .86), os.path.join(DST, 'heroine-%s.webp' % tag), 90)
print('LAMPS', json.dumps(json.load(open(os.path.join(OUT, 'lamps.json')))))
