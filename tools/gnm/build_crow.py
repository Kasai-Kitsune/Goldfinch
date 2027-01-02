# Builds the player character ("Crow", asset id crow.bin) from the Google-rigged GNM body mesh
# tools/gnm/gnm_body_me_google_rigged.glb ("gnm_body_me (Google rigged).glb" from the asset bank:
# the same 37,105-vertex body with Google's 88-joint swing-twist deformation rig and weights).
#
# Every character asset uses this rig: rig v2's 25 bones plus the 24 limb twist helper bones of
# the Google rig (49 bones, see rig25.py). Finger joints fold into the single finger bone per hand
# and the eye joints into the head. The Google weights carry four influences per vertex plus a
# small overflow (<= 0.02, on 454 of the 37,105 source vertices), which top4() packs into the
# GFCH 4-influence layout by dropping that overflow. The helper bones are driven in the game by
# Character._applyTwist (src/game/character.js): the upper arms and thighs give up their
# self-twist and the helpers carry 25/50/75 % of it along the limb, exactly as in GNM.
#
# The other 21 variants are built by build_characters.py on the same rig (rig25.build_rig /
# map_weights / pose_arms_down, gnm_charlib.Body) from GNM identities, with gear from charkit.py.
# This script differs in its source (the uploaded GLB shape) and paints clothing directly instead
# of adding gear meshes.
#
# Steps: read the GLB (geometry, 88-joint skin, weights), map the weights onto the 49-bone rig,
# pose the A-pose arms down to the game rest pose with the Google swing-twist deformation,
# decimate to a game budget, transfer weights, paint clothing and material classes (0 cloth,
# 1 gear, 2 metal, 3 skin) and export a GFCH v2 binary.
#
# Usage: python tools/gnm/build_crow.py [--tris 11000]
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
from rig25 import B25, NB25, build_rig, map_weights, pose_arms_down

ROOT = os.path.dirname(os.path.dirname(os.path.dirname(os.path.abspath(__file__))))
GLB = os.path.join(ROOT, 'tools', 'gnm', 'gnm_body_me_google_rigged.glb')
OUT_DIR = os.path.join(ROOT, 'public', 'models', 'chars')

# ---------------- GLB input ----------------
def _acc(j, d, bo, ai):
    a = j['accessors'][ai]
    bv = j['bufferViews'][a['bufferView']]
    off = bo + bv.get('byteOffset', 0) + a.get('byteOffset', 0)
    ct = {5126: '<f4', 5123: '<u2', 5121: 'u1', 5125: '<u4'}[a['componentType']]
    nc = {'SCALAR': 1, 'VEC2': 2, 'VEC3': 3, 'VEC4': 4, 'MAT4': 16}[a['type']]
    arr = np.frombuffer(d, ct, a['count'] * nc, off)
    return arr.reshape(a['count'], nc) if nc > 1 else arr


def read_google_glb(path):
    """Reads the Google-rigged GNM body: positions, triangles, the 88 joint names + rest positions
    and the (V, 88) skin weights in skin-joint order (0..63 control joints, 64..87 twist helpers)."""
    d = open(path, 'rb').read()
    cl, _ = struct.unpack('<II', d[12:20])
    j = json.loads(d[20:20 + cl])
    bo = 20 + cl + 8
    sk = j['skins'][0]
    names = [j['nodes'][ni]['name'] for ni in sk['joints']]
    ibm = _acc(j, d, bo, sk['inverseBindMatrices']).reshape(-1, 4, 4).astype(np.float64)
    jp = {n: np.linalg.inv(ibm[k].T)[:3, 3] for k, n in enumerate(names)}
    pr = j['meshes'][0]['primitives'][0]
    P = _acc(j, d, bo, pr['attributes']['POSITION']).astype(np.float64)
    F = _acc(j, d, bo, pr['indices']).astype(np.int64).reshape(-1, 3)
    W = np.zeros((len(P), len(names)))
    k = 0
    while f'JOINTS_{k}' in pr['attributes']:
        JI = _acc(j, d, bo, pr['attributes'][f'JOINTS_{k}']).astype(np.int64)
        JW = _acc(j, d, bo, pr['attributes'][f'WEIGHTS_{k}']).astype(np.float64)
        for s in range(JI.shape[1]):
            np.add.at(W, (np.arange(len(P)), JI[:, s]), JW[:, s])
        k += 1
    W /= np.maximum(W.sum(1, keepdims=True), 1e-12)
    return P, F, names, jp, W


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


def build(tris=11000):
    P, F, names, jp, W88 = read_google_glb(GLB)
    bones, J, helpers, twist = build_rig(names, jp)
    W = map_weights(names, W88, helpers)
    # 25-bone weights for the region paint (twist helper weights collapsed onto the bone they follow)
    bindex = {n: i for i, (n, _) in enumerate(bones)}
    W25 = W[:, :NB25].copy()
    for h in twist:
        W25[:, B25[h['follow']]] += W[:, bindex[h['bone']]]
    W25 /= np.maximum(W25.sum(1, keepdims=True), 1e-12)
    Vp, Jp = pose_arms_down(P, W, J, bones, twist)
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
    Cfull, Kfull = paint(Vp, W25, Jp)
    Cd = Cfull[nn]; Kd = Kfull[nn]
    # material class per triangle = majority of its vertices
    Kt = Kd[Fd]
    FM = np.where(Kt.sum(1) >= 2, Kt.max(1), np.median(Kt, axis=1).astype(np.int64))
    # keep the skin group from borrowing the metal slot: map 2 -> 1 for everything except the buckle
    FM = np.where(FM == M_METAL, M_GEAR, FM)
    # snap the soles to y = 0
    y0 = Vd[:, 1].min()
    Vd[:, 1] -= y0; Jp[:, 1] -= y0
    os.makedirs(OUT_DIR, exist_ok=True)
    out = os.path.join(OUT_DIR, 'crow.bin')
    extra = {'source': os.path.basename(GLB), 'twist': rig25.twist_block(twist)}
    hdr = rig25.export_gfch_rig(out, 'crow', Vd, Cd, Wd, Fd, FM, Jp, bones, height=float(Vd[:, 1].max()),
                                extra=extra, fallback_bone=B25['hips'])
    print(f'crow: v={hdr["v"]} t={hdr["t"]} groups={hdr["groups"]} bones={len(bones)} height={hdr["height"]:.3f} size={os.path.getsize(out)}')
    print(f'  weights per vertex: sum {Wd.sum(1).min():.4f}..{Wd.sum(1).max():.4f}, 4-influence kept of {(W.sum(1) > 0).sum()} verts; '
          f'helpers used: {sum(1 for i in range(NB25, len(bones)) if W[:, i].max() > 0.01)}/{len(helpers)}')
    return hdr


if __name__ == '__main__':
    ap = argparse.ArgumentParser(); ap.add_argument('--tris', type=int, default=11000)
    a = ap.parse_args(); build(a.tris)
