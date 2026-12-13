"""Builds one painted room. Run:  blender -b --factory-startup -P art-source/room.py -- <room> [look|all]"""
import sys, os, glob, importlib
sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
import kit

rid, mode = (sys.argv[sys.argv.index('--') + 1:] + ['look'])[:2]
for f in sorted(glob.glob(os.path.join(kit.HERE, 'rooms_*.py'))):
    mod = importlib.import_module(os.path.basename(f)[:-3])
    if rid in mod.ROOMS:
        kit.start()
        mod.ROOMS[rid]()
        kit.output(rid, mode)
        break
else:
    raise SystemExit('no such room: ' + rid)
