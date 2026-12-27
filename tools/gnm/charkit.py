# Rounded, body-fitted gear builders for GNM characters (helmets, goggles,
# balaclavas, coats, vests, pouches, masks...). Everything is built from the
# posed GNM body's own surface ("fitted shells") or from rounded primitives.
import numpy as np
import fast_simplification
from scipy.spatial import cKDTree
from gnm_charlib import (
    CharMesh, Body, BONES, BONE_INDEX, NB, ellipsoid, shell_ellipsoid, superellipsoid, capsule,
    torus, lathe, tube, rot_xyz, smoothstep, vertex_normals, hex_rgb, shade,
)

CLOTH, GEAR, METAL = 0, 1, 2


def wget(W, names):
    s = np.zeros(len(W), dtype=np.float32)
    for n in names:
        s = s + W[:, BONE_INDEX[n]]
    return s


class Fits:
    """Body measurements in the posed rest pose, used to fit gear to each identity."""

    def __init__(self, body: Body):
        self.body = body
        V, N, W, J = body.V, body.normals_full, body.W, body.joints
        self.V, self.N, self.W, self.J = V, N, W, J
        j = lambda n: J[BONE_INDEX[n]]
        self.hips = j('hips'); self.sp1 = j('spine_1'); self.sp2 = j('spine_2'); self.sp3 = j('spine_3')
        self.neck = j('neck'); self.head = j('head')
        self.armL, self.armR = j('arm_L'), j('arm_R')
        self.elbL, self.elbR = j('elbow_L'), j('elbow_R')
        self.handL, self.handR = j('hand_L'), j('hand_R')
        self.legL, self.legR = j('leg_L'), j('leg_R')
        self.kneeL, self.kneeR = j('knee_L'), j('knee_R')
        self.footL, self.footR = j('foot_L'), j('foot_R')
        self.eyes = body.eyes
        self.eyeC = self.eyes.mean(0)
        self.eyeY = float(self.eyeC[1]); self.eyeZ = float(self.eyeC[2])
        self.height = float(V[:, 1].max())
        # --- head ---
        hm = (W[:, 5] > 0.55)
        HV = V[hm]
        self.headTop = float(HV[:, 1].max())
        band = HV[np.abs(HV[:, 1] - self.eyeY) < 0.03]
        self.headRX = float(np.percentile(np.abs(band[:, 0]), 99)) + 0.003
        self.headFZ = float(np.percentile(band[:, 2], 99))
        self.headBZ = float(np.percentile(band[:, 2], 1))
        self.headCZ = 0.5 * (self.headFZ + self.headBZ)
        self.headRZ = 0.5 * (self.headFZ - self.headBZ) + 0.004
        hs = (self.headTop - self.eyeY) / 0.108  # head scale (template = 1)
        self.hs = hs
        self.chinY = self.eyeY - 0.095 * hs
        self.browY = self.eyeY + 0.022 * hs
        self.mouthY = self.eyeY - 0.062 * hs
        self.headRZtop = self.headRZ
        # --- torso (exclude arms/hands) ---
        armw = wget(W, ['arm_L', 'elbow_L', 'hand_L', 'arm_R', 'elbow_R', 'hand_R'])
        legw = wget(W, ['leg_L', 'knee_L', 'foot_L', 'leg_R', 'knee_R', 'foot_R'])
        torsow = wget(W, ['spine_1', 'spine_2', 'spine_3']) + 0.35 * wget(W, ['shoulder_L', 'shoulder_R'])
        self.noarm = armw < 0.22
        self.torso_sel = (torsow > 0.5) & self.noarm & (legw < 0.35)

        def band_stats(y0, y1, sel=None):
            m = (V[:, 1] >= y0) & (V[:, 1] <= y1) & (sel if sel is not None else self.torso_sel)
            P = V[m]
            if len(P) < 8:
                return 0.15, 0.0, 0.0
            return float(np.percentile(P[:, 0], 99)), float(np.percentile(P[:, 2], 99)), float(np.percentile(P[:, 2], 1))
        self.chestY0 = float(self.sp2[1] + 0.035); self.chestY1 = float(self.sp3[1] + 0.045)
        self.chestRX, self.chestFZ, self.chestBZ = band_stats(self.chestY0, self.chestY1)
        self.chestMidY = 0.5 * (self.chestY0 + self.chestY1)
        self.waistY = float(self.sp1[1] + 0.02)
        self.waistRX, self.waistFZ, self.waistBZ = band_stats(self.waistY - 0.045, self.waistY + 0.045)
        self.hipY = float(self.hips[1] + 0.03)
        self.hipRX, self.hipFZ, self.hipBZ = band_stats(self.hipY - 0.05, self.hipY + 0.05)
        self.shoulderTopY = float(self.armL[1] + 0.062)
        self.shoulderX = float(self.armL[0])
        self.chestFZ_top, self.chestBZ_top = None, None
        # neck
        nm = (np.abs(V[:, 1] - (self.neck[1] + 0.015)) < 0.03) & (np.abs(V[:, 0]) < 0.14)
        NP = V[nm]
        self.neckRX = float(np.percentile(np.abs(NP[:, 0]), 97)) + 0.004 if len(NP) else 0.06
        self.neckFZ = float(np.percentile(NP[:, 2], 97)) if len(NP) else 0.05
        self.neckBZ = float(np.percentile(NP[:, 2], 3)) if len(NP) else -0.05
        self.neckCZ = 0.5 * (self.neckFZ + self.neckBZ)

    def w(self, names, idx=None):
        return wget(self.W if idx is None else self.W[idx], names)


# ----------------------------------------------------------------------------
# Fitted shells: duplicate a region of the full-res body and inflate it
# ----------------------------------------------------------------------------
def add_shell(kit: CharMesh, fit: Fits, sel, thick, color, mat=CLOTH, rigid=None, target_tris=900,
              color_fn=None, weights=None):
    """sel: bool mask over full-res body verts (V,) or callable(fit)->mask.
    thick: float or array(V,) displacement along vertex normals (metres)."""
    body = fit.body
    if callable(sel):
        sel = sel(fit)
    sel = np.asarray(sel, dtype=bool)
    F = body.F_full
    fm = sel[F].all(1)
    if not fm.any():
        return None
    Fs = F[fm]
    used = np.unique(Fs)
    remap = -np.ones(len(body.V), dtype=np.int64); remap[used] = np.arange(len(used))
    Fs = remap[Fs]
    Vs = body.V[used]; Ns = body.normals_full[used]
    th = np.asarray(thick, dtype=np.float64)
    if th.ndim == 1:
        th = th[used]
    Vs2 = Vs + Ns * th[:, None]
    if target_tris and len(Fs) > target_tris * 1.15:
        red = 1.0 - target_tris / len(Fs)
        Vd, Fd = fast_simplification.simplify(Vs2.astype(np.float32), Fs.astype(np.int32), target_reduction=min(0.97, red), agg=6)
        Vd = np.asarray(Vd, dtype=np.float64); Fd = np.asarray(Fd, dtype=np.int64)
        _, nn = cKDTree(Vs2).query(Vd, k=1)
        src = used[nn]
        Vout, Fout = Vd, Fd
    else:
        src = used
        Vout, Fout = Vs2, Fs
    if rigid is not None:
        wts = None; bone = rigid
    else:
        wts = (body.W if weights is None else weights)[src]
        bone = None
    cols = None
    if color_fn is not None:
        cols = np.asarray(color_fn(Vout, src), dtype=np.float32)
    kit.add(Vout, Fout, color, mat=mat, weights=wts, bone=bone, colors=cols)
    return Vout


def band_shell_sel(fit: Fits, y0, y1, sel=None, grow=None):
    V = fit.V
    m = (V[:, 1] >= y0) & (V[:, 1] <= y1)
    m &= fit.torso_sel if sel is None else sel
    return m


# ----------------------------------------------------------------------------
# Head gear
# ----------------------------------------------------------------------------
def add_helmet(kit, fit, color, mat=CLOTH, rim_color=None, rim_mat=GEAR, thickness=0.024, cut_dy=0.035,
               brim=False, flaps=False, camo=False, cover_dark=None):
    """Fitted steel-style helmet shell over the cranium with a rolled rim."""
    cutY = fit.eyeY + cut_dy * fit.hs
    V = fit.V
    sel = (fit.W[:, 5] > 0.55) & (V[:, 1] > cutY)
    # taper thickness so the shell sits on the head at the edge
    def thick(f):
        return thickness * (0.35 + 0.65 * smoothstep(cutY, cutY + 0.06 * fit.hs, f.V[sel, 1]))
    th = np.zeros(len(V)); th[sel] = thick(fit)

    def color_fn(Vo, src):
        c = np.tile(np.asarray(color, dtype=np.float32), (len(Vo), 1))
        if camo and cover_dark is not None:
            d = (np.sin(Vo[:, 0] * 55 + Vo[:, 1] * 30) + np.sin(Vo[:, 2] * 48 - Vo[:, 0] * 21 + 1.3)) * 0.5
            k = smoothstep(-0.15, 0.25, d)[:, None]
            c = c * (1 - k) + np.asarray(cover_dark, dtype=np.float32) * k
        return c
    add_shell(kit, fit, sel, th, color, mat=mat, target_tris=460, color_fn=color_fn)
    # rolled rim around the helmet edge
    rx = fit.headRX + thickness * 0.72; rz = fit.headRZ + thickness * 0.72
    pts = []
    for th_ in np.linspace(0, 2 * np.pi, 22, endpoint=False):
        pts.append([rx * np.cos(th_), cutY + 0.004, fit.headCZ + 0.008 - rz * np.sin(th_)])
    v, f = tube(pts, 0.009, seg=6, closed=True)
    kit.add(v, f, rim_color if rim_color is not None else shade(color, 0.8), mat=rim_mat, bone='head')
    if brim:
        # short front peak
        v, f = superellipsoid((0, cutY + 0.008, fit.headFZ + 0.012), (fit.headRX * 0.7, 0.011, 0.04), e=0.6,
                              rot=(0.2, 0, 0), su=12, sv=6)
        kit.add(v, f, rim_color if rim_color is not None else shade(color, 0.75), mat=rim_mat, bone='head')
    if flaps:
        for sx in (-1, 1):
            cx = sx * (fit.headRX + 0.004)
            v, f = superellipsoid((cx, cutY - 0.045 * fit.hs, fit.headCZ - 0.005), (0.026, 0.062 * fit.hs, 0.058 * fit.hs), e=0.75,
                                  rot=(0, 0, sx * -0.12), su=10, sv=7)
            kit.add(v, f, shade(color, 0.88), mat=mat, bone='head')


def add_cap(kit, fit, crown_color, band_color=None, visor_color=None, badge_color=None, mat=CLOTH,
            crown_h=0.085, badge=True, visor=True, band_mat=GEAR, gold=None):
    """Fitted peaked officer cap: flared crown, band, visor, badge."""
    band_color = crown_color if band_color is None else band_color
    visor_color = (hex_rgb(0x0c0d10) if visor_color is None else visor_color)
    topY = fit.headTop
    hs = fit.hs
    # band ring hugging the head just above the brow
    bandY = fit.browY + 0.022 * hs
    rx = fit.headRX + 0.006; rz = fit.headRZ + 0.006
    v, f = lathe([(1.0, -0.026 * hs), (1.03, 0.0), (1.0, 0.024 * hs)], center=(0, bandY, fit.headCZ),
                 seg=18, scale=(rx, 1.0, rz))
    kit.add(v, f, band_color, mat=band_mat, bone='head')
    # crown: lathe flaring gently outwards and tilting up to the front
    prof = [(rx * 1.02, 0.0), (rx * 1.07, 0.4 * crown_h), (rx * 1.17, 0.86 * crown_h), (rx * 1.2, crown_h), (rx * 0.9, crown_h * 1.0), (0.001, crown_h * 1.005)]
    v, f = lathe(prof, center=(0, bandY + 0.02 * hs, fit.headCZ), seg=18, scale=(1.0, 1.0, (rz + 0.006) / rx))
    # tilt the crown up toward the front and push it slightly forward
    tilt = rot_xyz(-0.13, 0, 0)  # raises +Z side
    c0 = np.array([0, bandY + 0.02 * hs, fit.headCZ])
    v = (v - c0) @ tilt.T + c0 + np.array([0, 0, 0.014])
    kit.add(v, f, crown_color, mat=mat, bone='head')
    # top piping ring
    v, f = torus((0, bandY + 0.02 * hs + crown_h * 0.97, fit.headCZ + 0.014), rx * 1.185, 0.007, rot=(-0.13, 0, 0), seg=18, sides=6, scale=(1, 1, (rz + 0.006) / rx))
    kit.add(v, f, crown_color, mat=mat, bone='head')
    if visor:
        # glossy peak
        v, f = superellipsoid((0, bandY - 0.03 * hs, fit.headFZ + 0.055), (rx * 0.84, 0.012, 0.075), e=0.62, rot=(0.34, 0, 0), su=14, sv=6)
        kit.add(v, f, visor_color, mat=GEAR, bone='head')
        # gold chinstrap braid above the visor
        if gold is not None:
            v, f = torus((0, bandY - 0.012 * hs, fit.headCZ), rx * 1.035, 0.006, seg=20, sides=6, scale=(1, 1, rz / rx))
            kit.add(v, f, gold, mat=METAL, bone='head')
    if badge and badge_color is not None:
        v, f = ellipsoid((0, bandY + 0.03 * hs, fit.headFZ + 0.016), (0.026, 0.03, 0.012), su=10, sv=7)
        kit.add(v, f, badge_color, mat=METAL, bone='head')
        if gold is not None:
            for sx in (-1, 1):
                v, f = capsule((sx * 0.03, bandY + 0.034 * hs, fit.headFZ + 0.008), (sx * 0.065, bandY + 0.04 * hs, fit.headFZ - 0.012), 0.007, 0.004, seg=6, rings=2)
                kit.add(v, f, gold, mat=METAL, bone='head')


def add_goggles(kit, fit, style='tactical', lens_color=None, frame_color=None, strap_color=None,
                lens_mat=METAL, frame_mat=GEAR, scale=1.0, dy=0.0, with_respirator=False, resp_color=None):
    """Goggles over the eyes with a strap that wraps the whole head."""
    lens_color = hex_rgb(0x16222b) if lens_color is None else lens_color
    frame_color = hex_rgb(0x16181b) if frame_color is None else frame_color
    strap_color = frame_color if strap_color is None else strap_color
    y = fit.eyeY + dy; hs = fit.hs
    rx = fit.headRX + 0.012; rz = fit.headRZ + 0.012
    # strap around the head at eye height
    pts = []
    for a in np.linspace(0, 2 * np.pi, 20, endpoint=False):
        pts.append([rx * np.cos(a), y + 0.006, fit.headCZ + rz * np.sin(a) + 0.008])
    v, f = tube(pts, 0.011, seg=6, closed=True)
    kit.add(v, f, strap_color, mat=GEAR, bone='head')
    fz = fit.headFZ + 0.012
    if style == 'round':
        for sx in (-1, 1):
            cx = sx * 0.032 * hs * scale
            v, f = ellipsoid((cx, y, fz + 0.006), (0.027 * hs * scale, 0.024 * hs * scale, 0.016), su=12, sv=8)
            kit.add(v, f, frame_color, mat=frame_mat, bone='head')
            v, f = ellipsoid((cx, y, fz + 0.014), (0.022 * hs * scale, 0.0195 * hs * scale, 0.012), su=12, sv=8)
            kit.add(v, f, lens_color, mat=lens_mat, bone='head')
        v, f = capsule((-0.01, y + 0.008, fz + 0.008), (0.01, y + 0.008, fz + 0.008), 0.005, 0.005, seg=6, rings=2)
        kit.add(v, f, frame_color, mat=frame_mat, bone='head')
    else:
        # single wide tactical goggle body + lens + nose bridge
        w = 0.092 * hs * scale
        v, f = superellipsoid((0, y, fz + 0.004), (w * 1.06, 0.038 * hs * scale, 0.03), e=0.72, su=12, sv=6)
        kit.add(v, f, frame_color, mat=frame_mat, bone='head')
        v, f = superellipsoid((0, y + 0.002, fz + 0.022), (w * 0.92, 0.03 * hs * scale, 0.021), e=0.8, su=12, sv=6)
        kit.add(v, f, lens_color, mat=lens_mat, bone='head')
        v, f = superellipsoid((0, y + 0.036 * hs, fz + 0.008), (w * 0.45, 0.009, 0.02), e=0.7, su=10, sv=6)
        kit.add(v, f, frame_color, mat=frame_mat, bone='head')
    if with_respirator:
        rc = hex_rgb(0x1b1d20) if resp_color is None else resp_color
        my = fit.mouthY
        v, f = superellipsoid((0, my, fit.headFZ + 0.004), (0.052 * hs, 0.04 * hs, 0.032 * hs), e=0.7, su=14, sv=8)
        kit.add(v, f, rc, mat=frame_mat, bone='head')
        for sx in (-1, 1):
            v, f = capsule((sx * 0.035 * hs, my - 0.012, fit.headFZ + 0.022), (sx * 0.062 * hs, my - 0.028, fit.headFZ - 0.008), 0.021 * hs, 0.019 * hs, seg=10, rings=2)
            kit.add(v, f, frame_color, mat=frame_mat, bone='head')


def add_face_plate(kit, fit, color, mat=METAL, slit_color=None, thickness=0.007, style='plate'):
    """A fitted mask over the lower face / whole face (metal or cloth)."""
    V = fit.V
    if style == 'full':
        sel = (fit.W[:, 5] > 0.6) & (V[:, 2] > fit.headCZ + 0.005) & (V[:, 1] > fit.chinY - 0.01) & (V[:, 1] < fit.browY + 0.02)
    else:
        sel = (fit.W[:, 5] > 0.6) & (V[:, 2] > fit.headCZ + 0.01) & (V[:, 1] > fit.chinY - 0.015) & (V[:, 1] < fit.mouthY + 0.022 * fit.hs)
    th = np.zeros(len(V)); th[sel] = thickness
    add_shell(kit, fit, sel, th, color, mat=mat, target_tris=320, rigid='head')
    if slit_color is not None:
        v, f = superellipsoid((0, fit.eyeY + 0.006, fit.headFZ + 0.024), (0.08 * fit.hs, 0.013, 0.02), e=0.72, su=12, sv=6)
        kit.add(v, f, slit_color, mat=METAL, bone='head')


def add_gaiter(kit, fit, color, mat=CLOTH, lift=0.0, thick=0.028):
    """Thick rolled balaclava / scarf around the neck and chin."""
    c = np.array([0, fit.neck[1] + 0.02 + lift, fit.neckCZ + 0.004])
    v, f = torus(c, max(fit.neckRX + 0.012, 0.062), thick, rot=(0.1, 0, 0), seg=14, sides=6, scale=(1.0, 1.0, (abs(fit.neckFZ - fit.neckBZ) * 0.5 + 0.03) / max(fit.neckRX + 0.012, 0.062)))
    kit.add(v, f, color, mat=mat, bone='neck')
    # scarf drape on the chest front
    v, f = superellipsoid((0.012, fit.neck[1] - 0.035, fit.neckFZ + 0.012), (0.075, 0.06, 0.035), e=0.8, rot=(0.25, 0, 0.12), su=12, sv=8)
    kit.add(v, f, shade(color, 0.92), mat=mat, bone='spine_3')


def add_high_collar(kit, fit, color, mat=CLOTH, height=0.075, open_front=True):
    """Tall coat / mantle collar standing around the back and sides of the neck."""
    rx = fit.neckRX + 0.028; rz = (abs(fit.neckFZ - fit.neckBZ) * 0.5) + 0.035
    c = np.array([0, fit.neck[1] - 0.03, fit.neckCZ])
    arc = 1.45 * np.pi
    pts = []
    n = 14
    for i in range(n + 1):
        a = (np.pi - arc / 2) + arc * i / n + np.pi / 2  # centred on the back (+Y of ring is z+; back is z-)
        pts.append(a)
    # build as a flared open band via two rings
    verts = []; faces = []
    for i, a in enumerate(pts):
        # angle measured from -Z (back): a in [-arc/2, arc/2]
        aa = -arc / 2 + arc * i / n
        for (rr, hh) in ((1.0, 0.0), (1.0, height * 0.55), (1.12, height)):
            x = np.sin(aa) * rx * rr
            z = fit.neckCZ - np.cos(aa) * rz * rr
            verts.append([x, c[1] + hh, z])
    verts = np.array(verts)
    for i in range(n):
        for k in range(1):
            a = i * 3 + k; b = (i + 1) * 3 + k; c2 = (i + 1) * 3 + k + 1; d = i * 3 + k + 1
            faces.append((a, b, c2)); faces.append((a, c2, d))
    faces2 = []
    # outer side also (double-sided thickness ~ 1cm using back-face pair)
    for (a, b, c2) in faces:
        faces2.append((a, c2, b))
    kit.add(verts, np.array(faces), color, mat=mat, bone='spine_3')
    kit.add(verts - 0.0, np.array(faces2), shade(color, 0.82), mat=mat, bone='spine_3')
    # rolled top edge
    edge = [[np.sin(-arc / 2 + arc * i / n) * rx * 1.12, c[1] + height, fit.neckCZ - np.cos(-arc / 2 + arc * i / n) * rz * 1.12] for i in range(n + 1)]
    v, f = tube(edge, 0.011, seg=6)
    kit.add(v, f, shade(color, 0.85), mat=mat, bone='spine_3')


# ----------------------------------------------------------------------------
# Torso gear
# ----------------------------------------------------------------------------
def add_belt(kit, fit, color, buckle_color=None, buckle_mat=METAL, mat=GEAR, height=0.06, y=None, girth=0.034, seg=22):
    """Thick rounded belt wrapped around the waist (sits over coat/vest shells)."""
    y = fit.waistY - 0.02 if y is None else y
    rx = fit.waistRX + girth
    rz = (fit.waistFZ - fit.waistBZ) * 0.5 + girth * 0.85
    zc = (fit.waistFZ + fit.waistBZ) * 0.5
    h = height
    prof = [(rx - 0.02, -h * 0.46), (rx + 0.012, -h * 0.4), (rx + 0.02, 0.0), (rx + 0.012, h * 0.4), (rx - 0.02, h * 0.46)]
    v, f = lathe(prof, center=(0, y, zc), seg=seg, scale=(1.0, 1.0, rz / rx))
    kit.add(v, f, color, mat=mat, bone='hips')
    if buckle_color is not None:
        zf = zc + rz + 0.012
        v, f = superellipsoid((0, y, zf), (0.034, h * 0.52, 0.014), e=0.5, su=10, sv=6)
        kit.add(v, f, buckle_color, mat=buckle_mat, bone='hips')


def add_pouches(kit, fit, color, mat=GEAR, count=3, y=None, size=(0.045, 0.055, 0.026), flap_color=None, buckle_color=None, seed=1):
    """Ammo / utility pouches around the belt."""
    y = (fit.waistY - 0.055) if y is None else y
    flip = shade(color, 0.82) if flap_color is None else flap_color
    rx = fit.waistRX + 0.022; rz = fit.waistFZ + 0.028
    rng = np.random.default_rng(seed)
    slots = [(-0.62, 0.86), (0.0, 1.0), (0.62, 0.86), (-1.25, 0.78), (1.25, 0.78)]
    for i in range(count):
        ang, k = slots[i % len(slots)]
        x = np.sin(ang) * rx; z = fit.neckCZ * 0 + (np.cos(ang) * rz) + 0.01
        sx, sy, sz = size
        v, f = superellipsoid((x, y - 0.01, z), (sx * k, sy, sz), e=0.5, rot=(0, ang, 0), su=12, sv=7)
        kit.add(v, f, shade(color, 0.95 + 0.1 * rng.random()), mat=mat, bone='hips')
        # flap
        v, f = superellipsoid((x + 0.004 * np.sin(ang), y + sy * 0.62, z + 0.008 * np.cos(ang)), (sx * k * 1.04, sy * 0.34, sz * 1.12), e=0.55, rot=(0, ang, 0), su=12, sv=6)
        kit.add(v, f, flip, mat=mat, bone='hips')
        if buckle_color is not None:
            v, f = superellipsoid((x + 0.025 * np.sin(ang), y + sy * 0.5, z + 0.025 * np.cos(ang)), (0.011, 0.011, 0.008), e=0.6, su=8, sv=5)
            kit.add(v, f, buckle_color, mat=METAL, bone='hips')


def add_vest(kit, fit, color, mat=CLOTH, thick=0.022, y0=None, y1=None, color_fn=None, plates=True, plate_color=None,
             collar=True, target_tris=560):
    """Fitted plate carrier / flak vest over chest and abdomen."""
    V = fit.V
    y0 = fit.waistY - 0.06 if y0 is None else y0
    y1 = fit.shoulderTopY - 0.03 if y1 is None else y1
    sel = (V[:, 1] > y0) & (V[:, 1] < y1) & fit.noarm & (fit.w(['spine_1', 'spine_2', 'spine_3', 'shoulder_L', 'shoulder_R']) > 0.55)
    th = np.zeros(len(V))
    th[sel] = thick * (0.5 + 0.5 * smoothstep(y0, y0 + 0.08, V[sel, 1])) * (1 - 0.35 * smoothstep(y1 - 0.05, y1, V[sel, 1]))
    add_shell(kit, fit, sel, th, color, mat=mat, target_tris=target_tris, color_fn=color_fn)
    if plates:
        pc = shade(color, 0.88) if plate_color is None else plate_color
        # front chest plate (rounded), follows the chest curve roughly
        zf = fit.chestFZ + thick
        v, f = superellipsoid((0, fit.chestMidY - 0.01, zf - 0.008), (fit.chestRX * 0.6, 0.1, 0.028), e=0.68, rot=(-0.06, 0, 0), su=12, sv=6)
        kit.add(v, f, pc, mat=GEAR, bone='spine_3')
        # back plate
        zb = fit.chestBZ - thick
        v, f = superellipsoid((0, fit.chestMidY - 0.01, zb + 0.008), (fit.chestRX * 0.62, 0.105, 0.028), e=0.68, rot=(0.06, 0, 0), su=12, sv=6)
        kit.add(v, f, pc, mat=GEAR, bone='spine_3')
    if collar:
        # padded collar ring around the neck base
        c = (0, fit.neck[1] - 0.035, fit.neckCZ)
        v, f = torus(c, fit.neckRX + 0.035, 0.026, rot=(0.08, 0, 0), seg=14, sides=6, scale=(1, 0.85, (abs(fit.neckFZ - fit.neckBZ) * 0.5 + 0.05) / (fit.neckRX + 0.035)))
        kit.add(v, f, shade(color, 0.92), mat=mat, bone='spine_3')


def add_coat_skirt(kit, fit, color, mat=CLOTH, length=0.38, flare=0.045, back_flare=0.02, front_gap=0.0, thick=0.016,
                   target_tris=1000, plate_color=None, trim_color=None):
    """Long coat / greatcoat skirt from the waist to mid-thigh, weighted to the hips."""
    V, W = fit.V, fit.W
    sel = (V[:, 1] > fit.hipY - length) & (V[:, 1] < fit.sp1[1] + 0.045) & fit.noarm
    sel &= (fit.w(['hips', 'spine_1']) > 0.3) & (fit.w(['head', 'neck', 'spine_3']) < 0.25)
    t = np.clip((fit.sp1[1] + 0.045 - V[:, 1]) / (length + 0.045), 0, 1)
    # flare grows towards the hem; back hem flares more; front closed unless front_gap
    zrel = np.where(V[:, 2] < fit.hipCZ if hasattr(fit, 'hipCZ') else V[:, 2] < 0, -1.0, 1.0)
    th = np.zeros(len(V))
    th[sel] = thick + flare * t[sel] ** 1.4 + np.where(V[sel, 2] < (fit.hipBZ + fit.hipFZ) * 0.5, back_flare, 0.0) * t[sel] ** 1.4
    if front_gap > 0:
        gap = (V[:, 2] > fit.hipFZ - 0.03) & (np.abs(V[:, 0]) < front_gap * t * 1.6 + 0.004)
        sel &= ~gap
    add_shell(kit, fit, sel, th, color, mat=mat, target_tris=target_tris, rigid='hips')


def add_trousers(kit, fit, color, mat=CLOTH, thick=0.013, y_top=None, y_bottom=0.12, target_tris=760, color_fn=None):
    """Fitted trouser shells over the legs (so legs read as cloth, not body paint)."""
    V = fit.V
    y_top = (fit.hipY - 0.10) if y_top is None else y_top
    legw = fit.w(['leg_L', 'knee_L', 'leg_R', 'knee_R'])
    sel = (V[:, 1] > y_bottom) & (V[:, 1] < y_top) & (legw > 0.45) & (fit.w(['foot_L', 'foot_R']) < 0.45)
    th = np.zeros(len(V))
    th[sel] = thick * (0.55 + 0.45 * smoothstep(y_top - 0.1, y_top - 0.25, V[sel, 1]))
    add_shell(kit, fit, sel, th, color, mat=mat, target_tris=target_tris, color_fn=color_fn)


def add_armband(kit, fit, color, mat=CLOTH, side='L', thick=0.009, width=0.07):
    """Fitted armband around the upper arm."""
    s = side
    sh = fit.armL if s == 'L' else fit.armR
    el = fit.elbL if s == 'L' else fit.elbR
    c = sh + (el - sh) * 0.42
    V, W = fit.V, fit.W
    sel = (W[:, BONE_INDEX[f'arm_{s}']] > 0.4) & (np.abs(V[:, 1] - c[1]) < width * 0.5)
    if not sel.any():
        return
    th = np.zeros(len(V)); th[sel] = thick
    add_shell(kit, fit, sel, th, color, mat=CLOTH if mat is None else mat, target_tris=180)


def add_coat_lathe(kit, fit, color, mat=CLOTH, length=0.4, flare=0.055, back_flare=0.02, thick_off=0.026, depth_off=0.032,
                   seg=22, hem_roll=True, color_fn=None, rigid='hips', top_y=None, front_open=0.0, flare_pow=1.25):
    """Smooth A-line coat skirt (lathe with elliptical section) from the waist down."""
    yTop = (fit.sp1[1] + 0.035) if top_y is None else top_y
    yHem = fit.hipY - length
    zc = (fit.waistFZ + fit.waistBZ) * 0.5
    rxTop = fit.waistRX + thick_off; rzTop = (fit.waistFZ - fit.waistBZ) * 0.5 + depth_off
    rxHem = fit.waistRX + thick_off + flare; rzHem = (fit.waistFZ - fit.waistBZ) * 0.5 + depth_off + flare * 0.7
    rings = 9 if color_fn is not None else 6
    if color_fn is not None:
        seg = max(seg, 34)
    ang = np.linspace(0, 2 * np.pi, seg, endpoint=False)
    verts = []
    for r in range(rings):
        t = r / (rings - 1)
        y = yTop + (yHem - yTop) * t
        f = t ** flare_pow
        rx = rxTop + (rxHem - rxTop) * f; rz = rzTop + (rzHem - rzTop) * f
        z = zc - back_flare * t
        for a in ang:
            verts.append([rx * np.cos(a), y, z + rz * np.sin(a)])
    verts = np.array(verts)
    faces = []
    for r in range(rings - 1):
        for i in range(seg):
            a = r * seg + i; b = (r + 1) * seg + i; c = (r + 1) * seg + (i + 1) % seg; d = r * seg + (i + 1) % seg
            faces.append((a, d, c)); faces.append((a, c, b))
    cols = None
    if color_fn is not None:
        cols = color_fn(verts)
    kit.add(verts, np.array(faces, dtype=np.int64), color, mat=mat, bone=rigid, colors=cols)
    if hem_roll:
        pts = [[(rxHem) * np.cos(a), yHem + 0.004, zc - back_flare + (rzHem) * np.sin(a)] for a in np.linspace(0, 2 * np.pi, 26, endpoint=False)]
        v, f = tube(pts, 0.014, seg=6, closed=True)
        kit.add(v, f, shade(color, 0.8), mat=mat, bone=rigid)


def add_mantle(kit, fit, color, mat=CLOTH, drop=0.17, trim_color=None, seg=20, trim_r=0.012):
    """Shoulder mantle / short cape draping from the collar over the shoulders."""
    top = fit.shoulderTopY
    zc = (fit.chestFZ + fit.chestBZ) * 0.5 + 0.004
    rx1 = fit.shoulderX + 0.075
    rzf = min(0.72, (abs(fit.chestFZ - fit.chestBZ) * 0.5 + 0.075) / rx1)
    prof = [
        (fit.neckRX + 0.03, top + 0.03), (fit.neckRX + 0.09, top + 0.012),
        (fit.shoulderX * 0.74, top - 0.028), (rx1, top - 0.085),
        (rx1 + 0.016, top - 0.085 - drop * 0.5), (rx1 + 0.026, top - 0.085 - drop),
    ]
    v, f = lathe(prof, center=(0, 0, zc), seg=seg, scale=(1.0, 1.0, rzf))
    kit.add(v, f, color, mat=mat, bone='spine_3')
    if trim_color is not None:
        pts = [[(rx1 + 0.026) * np.cos(a), top - 0.078 - drop, zc + (rx1 + 0.026) * rzf * np.sin(a)] for a in np.linspace(0, 2 * np.pi, 20, endpoint=False)]
        v, f = tube(pts, trim_r, seg=6, closed=True)
        kit.add(v, f, trim_color, mat=GEAR, bone='spine_3')


def add_straps(kit, fit, color, mat=GEAR, width=0.022, thick=0.012, style='cross'):
    """Chest straps / bandolier via thin diagonal (or crossed) shells."""
    V = fit.V
    base = fit.torso_sel & (V[:, 1] > fit.waistY - 0.03) & (V[:, 1] < fit.shoulderTopY - 0.005)
    yspan = max(1e-6, (fit.shoulderTopY - fit.waistY))
    ty = (V[:, 1] - fit.waistY) / yspan
    tx = V[:, 0] / max(1e-6, fit.chestRX)
    if style in ('cross', 'x'):
        d = np.minimum(np.abs(ty - (0.5 + 0.5 * tx * 0.9)), np.abs(ty - (0.5 - 0.5 * tx * 0.9)))
    elif style == 'single':
        d = np.abs(ty - (0.5 + 0.5 * tx * 0.9))
    else:  # vertical suspenders
        d = np.minimum(np.abs(tx - 0.45), np.abs(tx + 0.45))
    sel = base & (d < width / yspan * (1.0 if style != 'vertical' else 1.0))
    if not sel.any():
        return
    th = np.zeros(len(V)); th[sel] = thick
    add_shell(kit, fit, sel, th, color, mat=mat, target_tris=300)


def add_backpack(kit, fit, color, mat=GEAR, w=0.15, h=0.18, d=0.085, bedroll_color=None, radio=False, antenna=True, y=None):
    y = (fit.chestMidY + 0.01) if y is None else y
    zb = fit.chestBZ - d - 0.012
    v, f = superellipsoid((0, y, zb), (w, h, d), e=0.6, su=12, sv=8)
    kit.add(v, f, color, mat=mat, bone='spine_3')
    # top flap
    v, f = superellipsoid((0, y + h * 0.62, zb + 0.006), (w * 1.04, h * 0.36, d * 1.06), e=0.6, su=14, sv=7)
    kit.add(v, f, shade(color, 0.84), mat=mat, bone='spine_3')
    # pocket
    v, f = superellipsoid((0, y - h * 0.25, zb - d * 0.86), (w * 0.62, h * 0.36, d * 0.36), e=0.55, su=12, sv=7)
    kit.add(v, f, shade(color, 0.9), mat=mat, bone='spine_3')
    if bedroll_color is not None:
        v, f = capsule((-w * 1.08, y + h + 0.03, zb), (w * 1.08, y + h + 0.03, zb), 0.042, 0.042, seg=10, rings=2)
        kit.add(v, f, bedroll_color, mat=CLOTH, bone='spine_3')
        for sx in (-0.07, 0.07):
            v, f = torus((sx, y + h + 0.03, zb), 0.046, 0.007, rot=(0, 0, np.pi / 2), seg=12, sides=6)
            kit.add(v, f, shade(bedroll_color, 0.6), mat=GEAR, bone='spine_3')
    if radio:
        v, f = superellipsoid((w * 0.55, y + h * 0.25, zb - d * 0.6), (0.032, 0.055, 0.026), e=0.5, su=10, sv=6)
        kit.add(v, f, hex_rgb(0x1d2124), mat=GEAR, bone='spine_3')
        if antenna:
            v, f = capsule((w * 0.62, y + h * 0.42, zb - d * 0.62), (w * 0.72, y + h + 0.26, zb - d * 0.62), 0.006, 0.003, seg=6, rings=2)
            kit.add(v, f, hex_rgb(0x101214), mat=GEAR, bone='spine_3')


def add_pauldrons(kit, fit, color, mat=GEAR, thick=0.024, reach=0.13, drop=0.1, target_tris=240, side='both'):
    """Fitted shoulder armour / padded caps over the deltoids."""
    V, W = fit.V, fit.W
    for s, sx in (('L', 1), ('R', -1)):
        if side != 'both' and side != s:
            continue
        sh = fit.armL if sx > 0 else fit.armR
        other = fit.elbL if sx > 0 else fit.elbR
        ax = sh[0] + sx * 0.0
        sel = (W[:, BONE_INDEX[f'arm_{s}']] + W[:, BONE_INDEX[f'shoulder_{s}']] * 0.6 > 0.45) & fit.noarm == False
        sel &= (V[:, 1] > sh[1] - drop) & (V[:, 1] < fit.shoulderTopY + 0.02)
        # only the outer/top cap of the shoulder
        d = np.linalg.norm(V - sh, axis=1)
        sel &= d < reach
        sel &= ((V[:, 0] - sh[0]) * sx > -0.055) & (V[:, 1] > sh[1] - drop * 0.35 + 0.02)
        if not sel.any():
            continue
        th = np.zeros(len(V)); th[sel] = thick * (0.55 + 0.45 * np.clip(1 - d[sel] / reach, 0, 1))
        add_shell(kit, fit, sel, th, color, mat=mat, target_tris=target_tris)


def add_knee_pads(kit, fit, color, mat=GEAR, thick=0.02, r=0.085, target_tris=200, strap_color=None):
    """Rounded knee caps with a strap around each knee."""
    V = fit.V
    for kn, sx, bn in ((fit.kneeL, 1, 'knee_L'), (fit.kneeR, -1, 'knee_R')):
        sel = (np.abs(V[:, 1] - kn[1]) < 0.09) & (np.abs(V[:, 0] - kn[0]) < 0.12)
        if not sel.any():
            continue
        P = V[sel]
        zf = float(np.percentile(P[:, 2], 98))
        cz = zf + 0.012
        v, f = superellipsoid((kn[0], kn[1] - 0.005, cz), (r * 0.82, r * 1.08, thick), e=0.72, rot=(-0.06, 0, 0), su=10, sv=6)
        kit.add(v, f, color, mat=mat, bone=bn)
        if strap_color is not None:
            v, f = torus((kn[0], kn[1] + 0.004, kn[2] + 0.012), 0.088, 0.011, seg=14, sides=5, scale=(1.0, 1.0, 1.12))
            kit.add(v, f, strap_color, mat=GEAR, bone=bn)


def add_gloves(kit, fit, color, mat=GEAR, thick=0.008, cuff=True, cuff_color=None, target_tris=380):
    """Fitted glove shells over the hands (+ rolled cuff rings at the wrists)."""
    V, W = fit.V, fit.W
    sel = fit.w(['hand_L', 'hand_R']) > 0.35
    th = np.zeros(len(V)); th[sel] = thick
    add_shell(kit, fit, sel, th, color, mat=mat, target_tris=target_tris)
    if cuff:
        cc = shade(color, 0.85) if cuff_color is None else cuff_color
        for bone, sgn in (('L', 1), ('R', -1)):
            el = fit.elbL if sgn > 0 else fit.elbR; ha = fit.handL if sgn > 0 else fit.handR
            d = ha - el; L = np.linalg.norm(d); w = d / L
            c = ha - w * 0.03
            v, f = torus((0, 0, 0), 0.034, 0.011, seg=14, sides=5)
            R = rot_from_y_to(w)
            v = v @ R.T + c
            kit.add(v, f, cc, mat=mat, bone=f'hand_{bone}')


def add_boots(kit, fit, color, mat=GEAR, thick=0.016, sole_color=None, target_tris=440, cuff=True):
    """Fitted boot shells (feet + ankles) with a sole slab and ankle cuff."""
    V = fit.V
    sel = ((fit.W[:, BONE_INDEX['foot_L']] + fit.W[:, BONE_INDEX['foot_R']]) > 0.25) | (V[:, 1] < 0.085)
    th = np.zeros(len(V)); th[sel] = thick * (0.7 + 0.3 * smoothstep(0.12, 0.03, V[sel, 1]))
    add_shell(kit, fit, sel, th, color, mat=mat, target_tris=target_tris, rigid=None)
    if cuff:
        for sx, foot in ((1, fit.footL), (-1, fit.footR)):
            # boot shaft up the lower shin
            selC = (V[:, 1] > 0.10) & (V[:, 1] < 0.24) & (np.sign(V[:, 0]) == sx) & (fit.w(['knee_L', 'knee_R']) > 0.3)
            if selC.any():
                thc = np.zeros(len(V)); thc[selC] = 0.018 * (0.5 + 0.5 * smoothstep(0.24, 0.12, V[selC, 1]))
                add_shell(kit, fit, selC, thc, shade(color, 0.92), mat=mat, target_tris=180)
    if sole_color is not None:
        for sx, foot in ((1, fit.footL), (-1, fit.footR)):
            selF = (V[:, 1] < 0.035) & ((V[:, 0] * sx > 0))
            if not selF.any():
                continue
            P = V[selF]
            x0, x1 = P[:, 0].min() - 0.004, P[:, 0].max() + 0.004
            z0, z1 = P[:, 2].min() + 0.003, P[:, 2].max() + 0.012
            cx, cz = 0.5 * (x0 + x1), 0.5 * (z0 + z1)
            v, f = superellipsoid((cx, 0.013, cz), (0.5 * (x1 - x0), 0.013, 0.5 * (z1 - z0)), e=0.5, su=14, sv=6)
            kit.add(v, f, sole_color, mat=GEAR, bone=('foot_L' if sx > 0 else 'foot_R'))


def add_thigh_rig(kit, fit, color, mat=GEAR, holster_color=None, side='R', straps=True):
    """Drop-leg holster / utility rig on one thigh."""
    sx = 1 if side == 'L' else -1
    leg = fit.legL if sx > 0 else fit.legR
    knee = fit.kneeL if sx > 0 else fit.kneeR
    d = knee - leg; L = np.linalg.norm(d); w = d / L
    c = leg + d * 0.45
    # thigh radius estimate from body verts near c
    V = fit.V
    near = (np.abs(V[:, 1] - c[1]) < 0.05) & (np.sign(V[:, 0]) == sx) & (np.abs(V[:, 0] - c[0]) < 0.16)
    rx = float(np.percentile(V[near, 0], 99)) if near.sum() > 10 else c[0] + 0.085
    zc = float(np.median(V[near, 2])) if near.sum() > 10 else c[2]
    outer_x = rx + 0.02 if sx > 0 else rx - 0.02
    outer_x = (np.percentile(V[near, 0], 99) + 0.02) if sx > 0 else (np.percentile(V[near, 0], 1) - 0.02)
    hc = holster_color if holster_color is not None else shade(color, 0.7)
    v, f = superellipsoid((outer_x, c[1] - 0.01, zc + 0.01), (0.03, 0.085, 0.05), e=0.5, rot=(0.05, 0, 0), su=12, sv=8)
    kit.add(v, f, hc, mat=mat, bone=f'leg_{side}')
    # pistol grip
    v, f = superellipsoid((outer_x + sx * 0.008, c[1] + 0.085, zc - 0.02), (0.016, 0.04, 0.022), e=0.6, rot=(-0.25, 0, sx * 0.2), su=8, sv=6)
    kit.add(v, f, hex_rgb(0x1a1c1e), mat=GEAR, bone=f'leg_{side}')
    if straps:
        for t in (0.3, 0.62):
            cc = leg + d * t
            v, f = torus((cc[0], cc[1], zc), 0.094, 0.011, rot=(L * 0.04, 0, 0), seg=16, sides=6, scale=(1.0, 1.0, 1.12))
            kit.add(v, f, shade(color, 0.8), mat=GEAR, bone=f'leg_{side}')


def add_epaulettes(kit, fit, color, gold=None, mat=GEAR, size=(0.062, 0.012, 0.042), fringe=True):
    """Shoulder boards (officer / commander)."""
    for sx in (-1, 1):
        cx = sx * (fit.shoulderX + 0.035)
        cy = fit.shoulderTopY + 0.012
        v, f = superellipsoid((cx, cy, fit.sp3[2] + 0.005), size, e=0.55, rot=(0, 0, sx * -0.22), su=12, sv=6)
        kit.add(v, f, color, mat=mat, bone='spine_3')
        if gold is not None:
            v, f = superellipsoid((cx + sx * 0.012, cy + 0.006, fit.sp3[2] + 0.005), (size[0] * 0.82, 0.007, size[2] * 0.72), e=0.6, rot=(0, 0, sx * -0.22), su=10, sv=5)
            kit.add(v, f, gold, mat=METAL, bone='spine_3')
            if fringe:
                # bullion fringe hanging from the outer end
                fx = sx * (fit.shoulderX + 0.098)
                v, f = lathe([(0.026, 0.0), (0.03, 0.02), (0.02, 0.05), (0.004, 0.062)], center=(fx, fit.shoulderTopY - 0.055, fit.sp3[2] + 0.005), rot=(0, 0, sx * -0.18), seg=10)
                kit.add(v, f, gold, mat=METAL, bone='spine_3')


def add_medals(kit, fit, gold=None, ribbons=None, y=None, count=3):
    """Medal row on the left chest."""
    y = (fit.chestMidY + 0.055) if y is None else y
    ribbons = ribbons or [hex_rgb(0xa8261e), hex_rgb(0x2a4f8a), hex_rgb(0xe6e2d6), hex_rgb(0x2f6a3a)]
    zf = fit.chestFZ + 0.026
    for i in range(count):
        x = 0.045 + i * 0.036
        rc = ribbons[i % len(ribbons)]
        v, f = superellipsoid((x, y, zf), (0.014, 0.02, 0.008), e=0.5, su=8, sv=5)
        kit.add(v, f, rc, mat=CLOTH, bone='spine_3')
        if gold is not None:
            v, f = ellipsoid((x, y - 0.024, zf + 0.006), (0.014, 0.015, 0.007), su=10, sv=6)
            kit.add(v, f, gold, mat=METAL, bone='spine_3')


def add_buttons(kit, fit, color, mat=METAL, count=4, y0=None, y1=None, x=0.0, r=0.012):
    """Button row down the front of a coat."""
    y0 = (fit.chestMidY - 0.05) if y0 is None else y0
    y1 = (fit.waistY - 0.02) if y1 is None else y1
    V = fit.V
    for i in range(count):
        y = y0 + (y1 - y0) * (i / max(1, count - 1))
        sel = fit.torso_sel & (np.abs(V[:, 1] - y) < 0.05) & (np.abs(V[:, 0] - x) < 0.08)
        zf = float(np.percentile(V[sel, 2], 97)) if sel.sum() > 4 else fit.chestFZ
        v, f = ellipsoid((x, y, zf + 0.022), (r, r, r * 0.5), su=8, sv=5)
        kit.add(v, f, color, mat=mat, bone='spine_2' if i < count // 2 else 'spine_3')


def add_button_grid(kit, fit, color, mat=METAL, cols=(-0.055, 0.055), count=4, y0=None, y1=None, r=0.012, z_off=0.03):
    """Buttons placed on the front surface of the torso/coat (double-breasted rows)."""
    y0 = (fit.chestMidY + 0.0) if y0 is None else y0
    y1 = (fit.waistY - 0.07) if y1 is None else y1
    V = fit.V
    for x in cols:
        for i in range(count):
            y = y0 + (y1 - y0) * (i / max(1, count - 1))
            sel = fit.torso_sel & (np.abs(V[:, 1] - y) < 0.055) & (np.abs(V[:, 0] - x) < 0.07)
            zf = float(np.percentile(V[sel, 2], 97)) if sel.sum() > 4 else fit.chestFZ
            v, f = ellipsoid((x, y, zf + z_off), (r, r, r * 0.55), su=8, sv=5)
            kit.add(v, f, color, mat=mat, bone='spine_2' if i < count // 2 else 'spine_3')


def add_badge(kit, fit, color, mat=METAL, side='L', y=None, z_off=0.026, size=(0.028, 0.032, 0.01)):
    """Chest insignia / patch (left chest by default)."""
    y = (fit.chestMidY + 0.055) if y is None else y
    sx = 1 if side == 'L' else -1
    x = sx * (fit.chestRX * 0.48)
    V = fit.V
    sel = fit.torso_sel & (np.abs(V[:, 1] - y) < 0.06) & (np.abs(V[:, 0] - x) < 0.08)
    zf = float(np.percentile(V[sel, 2], 97)) if sel.sum() > 4 else fit.chestFZ
    v, f = superellipsoid((x, y, zf + z_off - 0.012), size, e=0.55, su=10, sv=6)
    kit.add(v, f, color, mat=mat, bone='spine_3')


def add_canteen(kit, fit, color, strap_color=None, mat=GEAR, side='L'):
    sx = 1 if side == 'L' else -1
    x = sx * (fit.hipRX + 0.035); y = fit.hipY - 0.055; z = (fit.hipBZ + fit.hipFZ) * 0.5 - 0.02
    v, f = superellipsoid((x, y, z), (0.036, 0.075, 0.052), e=0.72, su=12, sv=8)
    kit.add(v, f, color, mat=mat, bone='hips')
    v, f = capsule((x, y + 0.08, z), (x, y + 0.105, z), 0.017, 0.017, seg=8, rings=2)
    kit.add(v, f, shade(color, 0.6), mat=mat, bone='hips')


def add_rope(kit, fit, color, turns=2, y=None, mat=CLOTH):
    """Rope binding around the torso (bound hostages)."""
    y = (fit.waistY + 0.03) if y is None else y
    for k in range(turns):
        yy = y + k * 0.045
        v, f = torus((0, yy, fit.neckCZ + 0.005), 0.0, 0.0, seg=4) if False else (None, None)
        # elliptical rope loop hugging the torso: build as tube along ellipse
        rx = fit.waistRX + 0.03; rz = (fit.waistFZ - fit.waistBZ) * 0.5 + 0.035; zc = (fit.waistFZ + fit.waistBZ) * 0.5
        pts = [[rx * np.cos(a), yy + 0.012 * np.sin(a * 3), zc + rz * np.sin(a)] for a in np.linspace(0, 2 * np.pi, 22, endpoint=False)]
        v, f = tube(pts, 0.013, seg=6, closed=True)
        kit.add(v, f, color, mat=mat, bone='spine_1' if k == 0 else 'hips')


def add_watch(kit, fit, color, face_color=None, mat=METAL, side='L'):
    """Q-Watch on the wrist."""
    sx = 1 if side == 'L' else -1
    el = fit.elbL if sx > 0 else fit.elbR; ha = fit.handL if sx > 0 else fit.handR
    d = ha - el; L = np.linalg.norm(d); w = d / L
    c = ha - w * 0.052
    # wrist band
    v, f = torus(c, 0.038, 0.008, rot=(np.arctan2(w[0], -w[1]) * 0 + 0.0, 0, 0), seg=14, sides=6)
    # orient ring axis along arm: build in local XZ then rotate
    R = rot_from_y_to(w)
    v = (v - c) @ R.T + c
    kit.add(v, f, shade(color, 0.5), mat=GEAR, bone=f'hand_{"L" if sx > 0 else "R"}')
    fc = color if face_color is None else face_color
    out = np.array([sx * 0.036, 0.0, 0.012])
    v, f = superellipsoid(c + out + w * 0.004, (0.022, 0.026, 0.012), e=0.5, su=12, sv=6)
    kit.add(v, f, color, mat=mat, bone=f'hand_{"L" if sx > 0 else "R"}')
    v, f = superellipsoid(c + out * 1.25 + w * 0.004, (0.015, 0.018, 0.006), e=0.5, su=10, sv=5)
    kit.add(v, f, fc, mat=METAL, bone=f'hand_{"L" if sx > 0 else "R"}')


def rot_from_y_to(w):
    """Rotation matrix mapping +Y onto unit vector w."""
    w = np.asarray(w, float); y = np.array([0.0, 1.0, 0.0])
    c = float(np.dot(y, w))
    if c > 0.9999:
        return np.eye(3)
    if c < -0.9999:
        return rot_xyz(np.pi, 0, 0)
    ax = np.cross(y, w); s = np.linalg.norm(ax); ax /= s
    K = np.array([[0, -ax[2], ax[1]], [ax[2], 0, -ax[0]], [-ax[1], ax[0], 0]])
    return np.eye(3) + s * K + (1 - c) * (K @ K)


# ----------------------------------------------------------------------------
# Painting helpers for the base body
# ----------------------------------------------------------------------------
def paint_body(fit: Fits, src, colors):
    """colors: dict with keys coat, pants, boots, gloves, knit, sole -> sRGB arrays.
    src: index array mapping decimated verts -> full-res verts."""
    W = fit.W[src]; V = fit.V[src]
    out = np.zeros((len(src), 3), dtype=np.float32)
    coat = np.asarray(colors['coat'], np.float32); pants = np.asarray(colors['pants'], np.float32)
    boots = np.asarray(colors['boots'], np.float32); gloves = np.asarray(colors['gloves'], np.float32)
    knit = np.asarray(colors['knit'], np.float32)
    w_head = wget(W, ['head']); w_neck = wget(W, ['neck'])
    w_hand = wget(W, ['hand_L', 'hand_R']); w_foot = wget(W, ['foot_L', 'foot_R'])
    w_leg = wget(W, ['leg_L', 'leg_R', 'knee_L', 'knee_R'])
    # start with coat everywhere, then override by region
    out[:] = coat
    out = np.where(((w_head + 0.6 * w_neck) > 0.45)[:, None], knit, out)                 # balaclava head + neck
    out = np.where((w_hand > 0.25)[:, None], gloves, out)                                # gloves
    out = np.where((w_leg > 0.55)[:, None], pants, out)                                  # trousers
    out = np.where(((w_foot > 0.3) | (V[:, 1] < 0.11))[:, None], boots, out)            # boots
    # subtle fabric variation
    n = 0.94 + 0.08 * (0.5 + 0.5 * np.sin(V[:, 0] * 41.0 + V[:, 1] * 37.0) * np.sin(V[:, 2] * 29.0 + V[:, 1] * 23.0))
    out *= n[:, None]
    return np.clip(out, 0, 255)
