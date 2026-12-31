# Builds the player character ("Crow", asset id crow.bin) from the rigged mesh
# tools/gnm/gnm_body_me_rigged.glb (exported by kitsune-rig-exporter, 25-joint skin:
# root, hips, spine, chest, upperChest, neck, head, clavicle/upperArm/forearm/hand/fingers L+R,
# thigh/shin/foot/toe L+R; world-aligned rest pose, A-pose arms).
#
# Steps: pose the A-pose arms down to the game rest pose with linear blend skinning on the
# mesh's own weights, decimate to a game budget, transfer weights, paint clothing and
# material classes (0 cloth, 1 gear, 2 metal, 3 skin) and export a GFCH v2 binary.
#
# Usage: python tools/gnm/build_crow.py [--tris 9000]
import argparse
import json
import os
import struct
import sys

import numpy as np
import fast_simplification
from scipy.spatial import cKDTree

sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
import rig25
from rig25 import B25, NB25, NB25_NAMES

ROOT = os.path.dirname(os.path.dirname(os.path.dirname(os.path.abspath(__file__))))
GLB = os.path.join(ROOT, 'tools', 'gnm', 'gnm_body_me_rigged.glb')
OUT_DIR = os.path.join(ROOT, 'public', 'models', 'chars')

# arm rest-pose angles (radians about +Z). The rigged mesh is in an A-pose with the arms at
# ~51 deg below horizontal; the game rest pose hangs the arms at the sides (~79 deg), with a
# slight elbow bend, matching the enemy rigs so one animation system drives every character.
TH_UPPER = 0.50   # upper arm rotation (left arm uses -TH_UPPER, right arm +TH_UPPER)
TH_FORE = 0.14    # extra forearm bend on the same side


def _acc(j, d, bo, ai, dtype=None):
    a = j['accessors'][ai]; bv = j['bufferViews'][a['bufferView']]
    off = bo + bv.get('byteOffset', 0) + a.get('byteOffset', 0)
    ct = dtype or {5126: '<f4', 5123: '<u2', 5121: 'u1', 5125: '<u4'}[a['componentType']]
    nc = {'SCALAR': 1, 'VEC2': 2, 'VEC3': 3, 'VEC4': 4, 'MAT4': 16}[a['type']]
    arr = np.frombuffer(d, ct, a['count'] * nc, off)
    return arr.reshape(a['count'], nc) if nc > 1 else arr


def read_rigged_glb(path):
    d = open(path, 'rb').read()
    cl, _ = struct.unpack('<II', d[12:20]); j = json.loads(d[20:20 + cl]); bo = 20 + cl + 8
    nodes, sk = j['nodes'], j['skins'][0]
    ibm = _acc(j, d, bo, sk['inverseBindMatrices']).reshape(-1, 4, 4).astype(np.float64)
    jw = np.zeros((25, 3))
    jidx = {}
    for k, ni in enumerate(sk['joints']):
        nm = nodes[ni]['name']; M = ibm[k].T
        jw[rig25.B25[nm]] = np.linalg.inv(M)[:3, 3]; jidx[nm] = k
    pr = j['meshes'][0]['primitives'][0]
    P = _acc(j, d, bo, pr['attributes']['POSITION']).astype(np.float64)
    JI = _acc(j, d, bo, pr['attributes']['JOINTS_0']).astype(np.int64)
    JW = _acc(j, d, bo, pr['attributes']['WEIGHTS_0']).astype(np.float64)
    F = _acc(j, d, bo, pr['indices']).astype(np.int64).reshape(-1, 3)
    W = np.zeros((len(P), NB25))
    for k in range(4):
        np.add.at(W, (np.arange(len(P)), JI[:, k]), JW[:, k])
    W /= np.maximum(W.sum(1, keepdims=True), 1e-9)
    return P, F, W, jw


def rotz(a):
    c, s = np.cos(a), np.sin(a)
    return np.array([[c, -s, 0.0], [s, c, 0.0], [0.0, 0.0, 1.0]])


def pose_arms_down(P, W, J):
    """LBS pose from the A-pose bind mesh to the arms-down game rest pose. Returns (V', J')."""
    b, h, s = B25, lambda n: J[B25[n]], None
    R = {n: np.eye(3) for n in NB25_NAMES}
    Jn = J.copy()
    for side, sgn in (('L', -1.0), ('R', 1.0)):
        piv = J[b[f'upperArm{side}']]
        RU = rotz(sgn * TH_UPPER); RF = rotz(sgn * (TH_UPPER + TH_FORE))
        for nm, Rm in ((f'upperArm{side}', RU), (f'forearm{side}', RF), (f'hand{side}', RF), (f'fingers{side}', RF)):
            R[nm] = Rm
        # FK for the new joint positions
        fore, hand, fing = J[b[f'forearm{side}']], J[b[f'hand{side}']], J[b[f'fingers{side}']]
        Jn[b[f'forearm{side}']] = piv + RU @ (fore - piv)
        Jn[b[f'hand{side}']] = Jn[b[f'forearm{side}']] + RF @ (hand - fore)
        Jn[b[f'fingers{side}']] = Jn[b[f'hand{side}']] + RF @ (fing - hand)
    V = np.zeros_like(P)
    for n in NB25_NAMES:
        k = b[n]; w = W[:, k]
        if w.max() <= 0:
            continue
        Rm = R[n]
        if np.allclose(Rm, np.eye(3)):
            V += w[:, None] * P
        else:
            V += w[:, None] * ((P - J[k]) @ Rm.T + Jn[k])
    return V, Jn


# ---- palette (sRGB) ----
C_SKIN = (212, 166, 134); C_SKIN_D = (184, 138, 110); C_LIP = (152, 98, 88); C_EYE = (22, 18, 16)
C_HAIR = (32, 26, 22); C_BROW = (36, 29, 24)
C_JACKET = (42, 51, 66); C_JACKET_D = (34, 41, 54); C_VEST = (27, 32, 42); C_STRAP = (62, 68, 52)
C_SHIRT = (190, 194, 200); C_TROUSER = (28, 33, 44); C_BELT = (15, 16, 19); C_BOOT = (19, 20, 23)
C_GLOVE = (23, 24, 28); C_BUCKLE = (150, 128, 78)

M_CLOTH, M_GEAR, M_METAL, M_SKIN = 0, 1, 2, 3


def paint(V, W, J):
    """Per-vertex sRGB colour + material class for the arms-down body."""
    n = len(V); col = np.tile(np.array(C_JACKET, float), (n, 1)); cls = np.zeros(n, dtype=np.int64)
    b = B25
    w = W
    whead = w[:, b['head']]; wneck = w[:, b['neck']]; wface = whead + wneck
    whand = w[:, b['handL']] + w[:, b['fingersL']] + w[:, b['handR']] + w[:, b['fingersR']]
    wfore = w[:, b['forearmL']] + w[:, b['forearmR']]
    wuarm = w[:, b['upperArmL']] + w[:, b['upperArmR']]
    wfoot = w[:, b['footL']] + w[:, b['toeL']] + w[:, b['footR']] + w[:, b['toeR']]
    wshin = w[:, b['shinL']] + w[:, b['shinR']]
    wthigh = w[:, b['thighL']] + w[:, b['thighR']]
    whip = w[:, b['hips']]
    x, y, z = V[:, 0], V[:, 1], V[:, 2]
    ax = np.abs(x)

    def put(mask, c, k=None):
        col[mask] = c
        if k is not None:
            cls[mask] = k

    head = wface >= 0.45
    hand = (~head) & (whand >= 0.5)
    arm = (~head) & (~hand) & ((wuarm + wfore) > 0.5) & (wthigh + wshin + wfoot + whip < 0.35)
    leg = (~head) & (~hand) & (~arm) & (((wthigh + wshin + wfoot) > 0.5) & (whip < 0.42) | ((whip >= 0.42) & (y < 0.90)))
    torso = ~(head | hand | arm | leg)

    # ----- suit, gloves, boots -----
    put(arm, C_JACKET, M_CLOTH)
    put(arm & (wfore > 0.55) & (y < 0.99), C_JACKET_D, M_CLOTH)          # lower sleeves: darker cuffs
    put(hand, C_GLOVE, M_GEAR)
    put(leg, C_TROUSER, M_CLOTH)
    put(leg & (whip >= 0.42) & (y > 0.925) & (y < 1.005), C_BELT, M_GEAR)
    put(leg & ((wfoot > 0.45) | ((wshin > 0.5) & (y < 0.30))), C_BOOT, M_GEAR)

    # ----- torso: belt, trousers below it, jacket, chest rig -----
    put(torso & (y < 0.925), C_TROUSER, M_CLOTH)
    put(torso & (y >= 0.925) & (y < 1.005), C_BELT, M_GEAR)
    put(torso & (y >= 1.005), C_JACKET, M_CLOTH)
    put(torso & (ax > 0.125) & (y >= 1.30), C_JACKET_D, M_CLOTH)         # shoulder panels
    # chest rig: front panel from belt to collar bones
    vest = torso & (y >= 1.01) & (y < 1.365) & (z > 0.03) & (ax < 0.16)
    put(vest, C_VEST, M_CLOTH)
    # webbing: one broad cross strap over the rig (kept bold so the paint stays clean after decimation)
    put(vest & (np.abs(y - 1.115) < 0.034), C_STRAP, M_GEAR)
    # pouches on the belt (front left / right)
    put(vest & (y >= 1.01) & (y < 1.075) & (np.abs(ax - 0.085) < 0.05), C_BELT, M_GEAR)
    # buckle
    put(torso & (np.abs(y - 0.965) < 0.026) & (z > 0.065) & (ax < 0.035), C_BUCKLE, M_METAL)
    # collar / undershirt at the neck base
    put(torso & (y >= 1.365) & (ax < 0.085) & (z > -0.01), C_JACKET_D, M_CLOTH)
    put(torso & (y >= 1.40) & (ax < 0.07) & (z > 0.02) & (z < 0.10), C_SHIRT, M_CLOTH)

    # ----- head & neck -----
    put(head, C_HAIR, M_GEAR)
    neck_m = head & (wneck > 0.4)
    face = head & (z > -0.004) & (ax < 0.086) & (y > 1.385) & (y < 1.60)
    ear = head & (ax > 0.066) & (ax < 0.10) & (z > -0.03) & (z < 0.045) & (y > 1.455) & (y < 1.545)
    hairline = 1.562 + np.maximum(0.0, 0.132 - z) * 0.30
    forehead_skin = face & (y < hairline) & (z > 0.02)
    side_hair = head & (ax > 0.058) & (z < 0.028) & (y > 1.50) & (~ear)
    nape = head & (z <= -0.004) & (y < 1.445)
    skin = (forehead_skin & ~side_hair) | ear | nape | (neck_m & (y > 1.32) & (y < 1.47) & (ax < 0.075) & ~side_hair)
    put(skin, C_SKIN, M_SKIN)
    put(skin & (wneck > 0.4), C_SKIN_D, M_SKIN)
    # eyes (narrow), brows, lips
    for sx in (-0.031, 0.031):
        d2 = ((x - sx) / 0.0155) ** 2 + ((y - 1.5135) / 0.0048) ** 2
        put(skin & (d2 < 1.0) & (z > 0.10) & (whead > 0.6), (30, 24, 20), M_GEAR)
    put(skin & (ax > 0.013) & (ax < 0.052) & (y > 1.529) & (y < 1.537 + 0.005 * (ax - 0.03)) & (z > 0.105) & (whead > 0.6), C_BROW, M_GEAR)
    put(skin & (ax < 0.022) & (y > 1.427) & (y < 1.438) & (z > 0.115) & (whead > 0.6), (165, 110, 98), M_SKIN)
    return col, cls


def build(tris=9000):
    P, F, W, J = read_rigged_glb(GLB)
    Vp, Jp = pose_arms_down(P, W, J)
    # decimate the posed mesh
    target = 1.0 - tris / len(F)
    Vd, Fd = fast_simplification.simplify(Vp.astype(np.float32), F.astype(np.int32), target_reduction=target, agg=6)
    Vd = np.asarray(Vd, dtype=np.float64); Fd = np.asarray(Fd, dtype=np.int64)
    # drop degenerate faces
    a = np.linalg.norm(np.cross(Vd[Fd[:, 1]] - Vd[Fd[:, 0]], Vd[Fd[:, 2]] - Vd[Fd[:, 0]]), axis=1)
    Fd = Fd[a > 1e-10]
    # transfer the rig's skin weights from the nearest original vertex
    _, nn = cKDTree(Vp).query(Vd, k=1)
    Wd = W[nn]
    # paint colours on the full-res posed mesh, transfer by nearest neighbour
    Cfull, Kfull = paint(Vp, W, Jp)
    Cd = Cfull[nn]; Kd = Kfull[nn]
    # material class per triangle = majority of its vertices
    Kt = Kd[Fd]
    FM = np.where(Kt.sum(1) >= 2, Kt.max(1), np.median(Kt, axis=1).astype(np.int64))
    # keep the skin group from borrowing the metal slot: map 2 -> 1 unless it is a real buckle
    FM = np.where(FM == M_METAL, M_GEAR, FM)
    # snap the soles to y = 0 and keep the feet under the hips
    Vd[:, 1] -= Vd[:, 1].min()
    os.makedirs(OUT_DIR, exist_ok=True)
    out = os.path.join(OUT_DIR, 'crow.bin')
    hdr = rig25.export_gfch(out, 'crow', Vd, Cd, Wd, Fd, FM, Jp, height=float(Vd[:, 1].max()))
    print(f'crow: v={hdr["v"]} t={hdr["t"]} groups={hdr["groups"]} height={hdr["height"]:.3f} size={os.path.getsize(out)}')
    return hdr


if __name__ == '__main__':
    ap = argparse.ArgumentParser(); ap.add_argument('--tris', type=int, default=11000)
    a = ap.parse_args(); build(a.tris)
