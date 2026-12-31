# Game rig v2 for GFCH character assets: 25 bones, world-aligned rest rotations (identity).
#
# The layout matches the rigged player mesh (tools/gnm/gnm_body_me_rigged.glb, exported by
# "kitsune-rig-exporter") so the same skeleton and animation code drives every character:
#   root, hips, spine, chest, upperChest, neck, head,
#   clavicleL/R, upperArmL/R, forearmL/R, handL/R, fingersL/R,
#   thighL/R, shinL/R, footL/R, toeL/R
#
# Vertex layout is unchanged from GFCH v1 (positions, normals i8, colours u8, 4 skin
# indices, 4 skin weights, u16/u32 triangle indices sorted by material group). The header
# carries "rig": 2, the new bone list and optional material groups 0 cloth, 1 gear, 2 metal,
# 3 skin (used by the player body).
import json
import struct
import numpy as np

RIG_VERSION = 2
BONES25 = [
    ('root', -1), ('hips', 0), ('spine', 1), ('chest', 2), ('upperChest', 3), ('neck', 4), ('head', 5),
    ('clavicleL', 3), ('upperArmL', 7), ('forearmL', 8), ('handL', 9), ('fingersL', 10),
    ('clavicleR', 3), ('upperArmR', 12), ('forearmR', 13), ('handR', 14), ('fingersR', 15),
    ('thighL', 1), ('shinL', 17), ('footL', 18), ('toeL', 19),
    ('thighR', 1), ('shinR', 21), ('footR', 22), ('toeR', 23),
]
B25 = {n: i for i, (n, _) in enumerate(BONES25)}
NB25 = len(BONES25)
NB25_NAMES = [n for n, _ in BONES25]
MATERIAL_COUNT = 4  # 0 cloth, 1 gear, 2 metal, 3 skin

# GFCH v1 (authoring skeleton, 20 bones) -> rig v2 names
OLD_TO_NEW = {
    'hips': 'hips', 'spine_1': 'spine', 'spine_2': 'chest', 'spine_3': 'upperChest', 'neck': 'neck', 'head': 'head',
    'shoulder_L': 'clavicleL', 'arm_L': 'upperArmL', 'elbow_L': 'forearmL', 'hand_L': 'handL',
    'shoulder_R': 'clavicleR', 'arm_R': 'upperArmR', 'elbow_R': 'forearmR', 'hand_R': 'handR',
    'leg_L': 'thighL', 'knee_L': 'shinL', 'foot_L': 'footL',
    'leg_R': 'thighR', 'knee_R': 'shinR', 'foot_R': 'footR',
}


def vertex_normals(V, F):
    V = np.asarray(V, dtype=np.float64); F = np.asarray(F, dtype=np.int64)
    fn = np.cross(V[F[:, 1]] - V[F[:, 0]], V[F[:, 2]] - V[F[:, 0]])
    N = np.zeros_like(V)
    for k in range(3):
        np.add.at(N, F[:, k], fn)
    l = np.linalg.norm(N, axis=1, keepdims=True)
    return N / np.maximum(l, 1e-12)


def top4(W):
    """Keeps the 4 largest weights per vertex, normalised. Returns (idx u8, w u8)."""
    W = np.asarray(W, dtype=np.float64)
    idx = np.argsort(-W, axis=1)[:, :4]
    w = np.clip(np.take_along_axis(W, idx, axis=1), 0, None)
    s = w.sum(1, keepdims=True)
    w = np.where(s > 1e-9, w / np.maximum(s, 1e-9), 0.0)
    empty = s[:, 0] <= 1e-9
    if empty.any():
        idx[empty, 0] = B25['hips']; w[empty, 0] = 1.0
    wq = np.clip(np.round(w * 255.0), 0, 255).astype(np.int32)
    rest = 255 - wq[:, 1:].sum(1)
    # scale the remaining weights if rounding overflowed the 4th slot
    over = rest < 0
    if over.any():
        wq[over] = np.clip(np.round(w[over] * 255.0), 0, 255).astype(np.int32)
    wq[:, 0] = np.clip(255 - wq[:, 1:].sum(1), 0, 255)
    return idx.astype(np.uint8), wq.astype(np.uint8)


def joints_v2_from_v1(V, j20_names, j20_pos, W20=None):
    """Builds the 25-bone rest joint table (world positions) from a 20-bone GFCH v1 asset."""
    j = {n: np.asarray(p, dtype=np.float64) for n, p in zip(j20_names, j20_pos)}
    J = np.zeros((NB25, 3), dtype=np.float64)
    for old, new in OLD_TO_NEW.items():
        if old in j:
            J[B25[new]] = j[old]
    # root sits on the ground below the hips (matches the rigged player mesh: root = origin)
    J[B25['root']] = [0.0, 0.0, 0.0]
    for side, s in (('L', 1.0), ('R', -1.0)):
        elbow, hand, knee, foot = j[f'elbow_{side}'], j[f'hand_{side}'], j[f'knee_{side}'], j[f'foot_{side}']
        arm_dir = hand - elbow
        arm_len = float(np.linalg.norm(arm_dir)) or 0.246
        J[B25[f'fingers{side}']] = hand + arm_dir / arm_len * (0.07 * arm_len / 0.246)
        leg_s = float(np.linalg.norm(foot - knee)) / 0.39
        J[B25[f'toe{side}']] = foot + np.array([0.0, -0.045 * leg_s, 0.11 * leg_s])
    return J


def weights_v2_from_v1(W20, j20_names, j20_pos, V):
    """20-bone weights -> 25-bone weights: name remap plus finger and toe splits."""
    V = np.asarray(V, dtype=np.float64)
    W20 = np.asarray(W20, dtype=np.float64)
    W = np.zeros((len(V), NB25), dtype=np.float64)
    for k, n in enumerate(j20_names):
        new = OLD_TO_NEW.get(n)
        if new is not None:
            W[:, B25[new]] += W20[:, k]
    J = joints_v2_from_v1(V, j20_names, j20_pos, W20)
    for side in ('L', 'R'):
        # fingers: the part of the hand beyond the knuckles follows fingers{side}
        elbow, hand = J[B25[f'forearm{side}']], J[B25[f'hand{side}']]
        axis = hand - elbow
        al = float(np.linalg.norm(axis)) or 1.0
        axis = axis / al
        proj = (V - hand) @ axis
        fr = np.clip((proj - 0.06) / 0.035, 0.0, 1.0)
        hw = W[:, B25[f'hand{side}']]
        W[:, B25[f'fingers{side}']] += hw * fr
        W[:, B25[f'hand{side}']] = hw * (1.0 - fr)
        # toes: the front of the boot bends at the ball of the foot
        foot = J[B25[f'foot{side}']]
        dz = V[:, 2] - foot[2]
        low = np.clip((foot[1] + 0.07 - V[:, 1]) / 0.04, 0.0, 1.0)
        tf = np.clip((dz - 0.095) / 0.05, 0.0, 1.0) * low
        fw = W[:, B25[f'foot{side}']]
        W[:, B25[f'toe{side}']] += fw * tf
        W[:, B25[f'foot{side}']] = fw * (1.0 - tf)
    s = W.sum(1, keepdims=True)
    W = np.where(s > 1e-9, W / np.maximum(s, 1e-9), 0.0)
    empty = s[:, 0] <= 1e-9
    if empty.any():
        W[empty, B25['hips']] = 1.0
    return W, J


def export_gfch(path, name, V, C, W, F, FM, J, height=None, extra=None, nmat=MATERIAL_COUNT):
    """Writes a GFCH v2 binary (25-bone rig). Triangles are sorted by material class."""
    V = np.asarray(V, dtype=np.float32); C = np.asarray(C, dtype=np.float32)
    F = np.asarray(F, dtype=np.int64); FM = np.asarray(FM, dtype=np.int64)
    J = np.asarray(J, dtype=np.float64)
    assert J.shape == (NB25, 3), J.shape
    N = vertex_normals(V.astype(np.float64), F)
    order = np.argsort(FM, kind='stable')
    F = F[order]; FM = FM[order]
    groups = []; start = 0
    for mat in range(nmat):
        cnt = int((FM == mat).sum())
        if cnt:
            groups.append({'mat': mat, 'start': start, 'count': cnt * 3})
        start += cnt * 3
    assert start == len(F) * 3
    try:
        F.astype(np.uint16); wide = False
    except Exception:
        wide = True
    if len(V) >= 65535:
        wide = True
    idx, wq = top4(W)
    header = {
        'name': name, 'rig': RIG_VERSION, 'height': float(height if height is not None else V[:, 1].max()),
        'bones': [{'name': n, 'parent': p, 'pos': [round(float(x), 5) for x in J[i]]} for i, (n, p) in enumerate(BONES25)],
        'groups': groups, 'v': int(len(V)), 't': int(len(F)),
    }
    if extra:
        header.update(extra)
    jb = json.dumps(header, separators=(',', ':')).encode('utf8')
    idx_arr = F.astype(np.uint32) if wide else F.astype(np.uint16)
    with open(path, 'wb') as f:
        f.write(b'GFCH')
        f.write(struct.pack('<I', len(jb)))
        f.write(jb)
        f.write(V.astype('<f4').tobytes())
        f.write(np.clip(np.round(N * 127), -127, 127).astype(np.int8).tobytes())
        f.write(np.clip(np.round(C), 0, 255).astype(np.uint8).tobytes())
        f.write(idx.astype(np.uint8).tobytes())
        f.write(wq.astype(np.uint8).tobytes())
        f.write(idx_arr.astype('<u4' if wide else '<u2').tobytes())
    return header


def read_gfch(path):
    """Reads a GFCH v1 or v2 file into dict(name, header, V, N, C, W, F)."""
    buf = open(path, 'rb').read()
    assert buf[:4] == b'GFCH', path
    jl = struct.unpack('<I', buf[4:8])[0]
    h = json.loads(buf[8:8 + jl].decode('utf8'))
    o = 8 + jl
    v, t = h['v'], h['t']
    V = np.frombuffer(buf, '<f4', v * 3, o).reshape(-1, 3).astype(np.float64); o += v * 12
    N = np.frombuffer(buf, np.int8, v * 3, o).reshape(-1, 3).astype(np.float64) / 127.0; o += v * 3
    C = np.frombuffer(buf, np.uint8, v * 3, o).reshape(-1, 3).astype(np.float64); o += v * 3
    si = np.frombuffer(buf, np.uint8, v * 4, o).reshape(-1, 4).astype(np.int64); o += v * 4
    sw = np.frombuffer(buf, np.uint8, v * 4, o).reshape(-1, 4).astype(np.float64) / 255.0; o += v * 4
    nb = len(h['bones'])
    if v >= 65535:
        F = np.frombuffer(buf, '<u4', t * 3, o).reshape(-1, 3).astype(np.int64)
    else:
        F = np.frombuffer(buf, '<u2', t * 3, o).reshape(-1, 3).astype(np.int64)
    W = np.zeros((v, nb), dtype=np.float64)
    np.add.at(W, (np.repeat(np.arange(v), 4), si.ravel()), sw.ravel())
    s = W.sum(1, keepdims=True)
    W = np.where(s > 1e-9, W / np.maximum(s, 1e-9), 0.0)
    FM = np.zeros(t, dtype=np.int64)
    for g in h['groups']:
        FM[g['start'] // 3:(g['start'] + g['count']) // 3] = g['mat']
    return {'name': h.get('name', ''), 'header': h, 'V': V, 'N': N, 'C': C, 'W': W, 'F': F, 'FM': FM}


def upgrade_v1(path):
    """Converts a GFCH v1 (20-bone) file in place to rig v2 (25 bones)."""
    a = read_gfch(path)
    h = a['header']
    if h.get('rig') == RIG_VERSION:
        return False
    names = [b['name'] for b in h['bones']]
    pos = [b['pos'] for b in h['bones']]
    W, J = weights_v2_from_v1(a['W'], names, pos, a['V'])
    export_gfch(path, a['name'], a['V'], a['C'], W, a['F'], a['FM'], J, height=h.get('height'))
    return True
