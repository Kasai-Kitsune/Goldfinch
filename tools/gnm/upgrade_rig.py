# Upgrades the GFCH character binaries in public/models/chars/ from the old 20-bone rig to
# rig v2 (25 bones, see rig25.py) without touching geometry, colours or materials.
# Usage: python tools/gnm/upgrade_rig.py [names...]
import os
import sys
import rig25

ROOT = os.path.dirname(os.path.dirname(os.path.dirname(os.path.abspath(__file__))))
OUT = os.path.join(ROOT, 'public', 'models', 'chars')


def main(names):
    files = sorted(f for f in os.listdir(OUT) if f.endswith('.bin'))
    for f in files:
        name = f[:-4]
        if names and name not in names:
            continue
        if name == 'wren':
            continue  # replaced by crow.bin (built from the rigged mesh)
        p = os.path.join(OUT, f)
        changed = rig25.upgrade_v1(p)
        a = rig25.read_gfch(p)
        W = a['W']
        print(f'{name:16s} {"upgraded" if changed else "already v2":10s} bones={len(a["header"]["bones"])} v={len(a["V"])} t={len(a["F"])} toeL={W[:, rig25.B25["toeL"]].max():.2f} fingersL={W[:, rig25.B25["fingersL"]].max():.2f}')


if __name__ == '__main__':
    main(set(sys.argv[1:]))
