# Contact sheet: python contact.py out.png name1 name2 ... (front + 3/4 views)
import sys, os, numpy as np
sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
from preview import render_mesh
from PIL import Image
def load(name):
    f = open(os.path.join(os.path.dirname(__file__), '..', '..', 'public', 'models', 'chars', name + '.bin'), 'rb').read()
    assert f[:4] == b'GFCH'
    import struct, json
    jl = struct.unpack('<I', f[4:8])[0]; h = json.loads(f[8:8 + jl]); o = 8 + jl
    v, t = h['v'], h['t']
    P = np.frombuffer(f, dtype='<f4', count=v * 3, offset=o).reshape(-1, 3); o += v * 12
    o += v * 3  # normals
    C = np.frombuffer(f, dtype=np.uint8, count=v * 3, offset=o).reshape(-1, 3); o += v * 3
    o += v * 4 + v * 4
    I = np.frombuffer(f, dtype='<u2', count=t * 3, offset=o).reshape(-1, 3) if v < 65535 else np.frombuffer(f, dtype='<u4', count=t * 3, offset=o).reshape(-1, 3)
    return P, I, C
if __name__ == '__main__':
    out = sys.argv[1]; names = sys.argv[2:]
    W, H = 250, 470
    ims = []
    for n in names:
        P, I, C = load(n)
        ims.append(render_mesh(P, I, C, W=W, H=H, yaw=0.0, zoom=0.95))
        ims.append(render_mesh(P, I, C, W=W, H=H, yaw=0.7, zoom=0.95))
    sheet = Image.new('RGB', (W * 4, H * ((len(ims) + 3) // 4)), (24, 28, 34))
    for i, im in enumerate(ims): sheet.paste(im, ((i % 4) * W, (i // 4) * H))
    os.makedirs(os.path.dirname(out), exist_ok=True); sheet.save(out)
