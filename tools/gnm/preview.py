# Software preview renderer for generated GNM characters (dev tool).
# Usage: python preview.py soldiersoldier ...   -> tools/out/chars/<name>.png
import sys, os
import numpy as np
from PIL import Image

ROOT = os.path.abspath(os.path.join(os.path.dirname(__file__), '..', '..'))


def render_mesh(V, F, C, W=340, H=600, yaw=0.0, pitch=0.04, bg=(24, 28, 34), zoom=0.92):
    V = np.asarray(V, dtype=np.float64); F = np.asarray(F, dtype=np.int64); C = np.asarray(C, dtype=np.float64) / 255.0
    lo = V.min(0); hi = V.max(0)
    center = np.array([0.5 * (lo[0] + hi[0]), 0.5 * (lo[1] + hi[1]), 0.5 * (lo[2] + hi[2]) - 0.0])
    hgt = (hi[1] - lo[1]) * 1.06
    P = V - center
    cy, sy = np.cos(yaw), np.sin(yaw)
    Rz = np.array([[cy, 0, sy], [0, 1, 0], [-sy, 0, cy]])
    cx, sx = np.cos(pitch), np.sin(pitch)
    Rx = np.array([[1, 0, 0], [0, cx, -sx], [0, sx, cx]])
    P = P @ Rz.T @ Rx.T
    a = P[F[:, 0]]; b = P[F[:, 1]]; c = P[F[:, 2]]
    n = np.cross(b - a, c - a); ln = np.linalg.norm(n, axis=1, keepdims=True); n = n / np.maximum(ln, 1e-12)
    # two-sided lambert + fill
    L1 = np.array([0.35, 0.8, 0.5]); L1 /= np.linalg.norm(L1)
    L2 = np.array([-0.6, 0.25, 0.6]); L2 /= np.linalg.norm(L2)
    ndv = n[:, 2]
    nn = np.where((ndv < 0)[:, None], -n, n)
    shade = 0.34 + 0.5 * np.clip(nn @ L1, 0, 1) + 0.22 * np.clip(nn @ L2, 0, 1)
    # face colours: average of vertex colours (gamma-correct blend)
    fcol = np.clip(C[F].mean(1) * shade[:, None], 0, 1)
    sc = H * zoom / hgt
    X = P[:, 0] * sc + W / 2; Y = H / 2 - P[:, 1] * sc; Z = P[:, 2]
    img = np.zeros((H, W, 3)); img[:] = np.array(bg) / 255.0
    zb = np.full((H, W), -1e9)
    order = np.argsort(Z[F].mean(1))
    for fi in order:
        i0, i1, i2 = F[fi]
        x0, y0, z0 = X[i0], Y[i0], Z[i0]; x1, y1, z1 = X[i1], Y[i1], Z[i1]; x2, y2, z2 = X[i2], Y[i2], Z[i2]
        minx = max(int(np.floor(min(x0, x1, x2))), 0); maxx = min(int(np.ceil(max(x0, x1, x2))), W - 1)
        miny = max(int(np.floor(min(y0, y1, y2))), 0); maxy = min(int(np.ceil(max(y0, y1, y2))), H - 1)
        if minx > maxx or miny > maxy:
            continue
        den = (y1 - y2) * (x0 - x2) + (x2 - x1) * (y0 - y2)
        if abs(den) < 1e-12:
            continue
        xs = np.arange(minx, maxx + 1) + 0.5; ys = np.arange(miny, maxy + 1) + 0.5
        gx, gy = np.meshgrid(xs, ys)
        w0 = ((y1 - y2) * (gx - x2) + (x2 - x1) * (gy - y2)) / den
        w1 = ((y2 - y0) * (gx - x2) + (x0 - x2) * (gy - y2)) / den
        w2 = 1 - w0 - w1
        mask = (w0 >= -1e-6) & (w1 >= -1e-6) & (w2 >= -1e-6)
        if not mask.any():
            continue
        zz = w0 * z0 + w1 * z1 + w2 * z2
        sub = zb[miny:maxy + 1, minx:maxx + 1]
        upd = mask & (zz > sub)
        sub[upd] = zz[upd]
        img[miny:maxy + 1, minx:maxx + 1][upd] = fcol[fi]
        zb[miny:maxy + 1, minx:maxx + 1] = sub
        img[miny:maxy + 1, minx:maxx + 1] = img[miny:maxy + 1, minx:maxx + 1]
    return Image.fromarray((np.clip(img, 0, 1) * 255).astype(np.uint8))


def render_sheet(V, F, C, path=None, W=340, H=600, views=(0.0, 0.62, 1.57, 3.14)):
    ims = [render_mesh(V, F, C, W=W, H=H, yaw=y) for y in views]
    out = Image.new('RGB', (W * len(ims), H), (24, 28, 34))
    for i, im in enumerate(ims):
        out.paste(im, (i * W, 0))
    if path:
        os.makedirs(os.path.dirname(path), exist_ok=True)
        out.save(path)
    return out
