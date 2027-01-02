# Game rig v2 for GFCH character assets: 25 bones, world-aligned rest rotations (identity).
#
# The layout matches the player body mesh (tools/gnm/gnm_body_me_google_rigged.glb, "gnm_body_me
# (Google rigged).glb" from the asset bank) so the same skeleton and animation code drives every
# character. Every character GFCH appends Google's 24 twist helper bones after these 25 (49 bones
# in total; header block "twist", driven by Character._applyTwist):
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


def top4(W, fallback=None):
    """Keeps the 4 largest weights per vertex, normalised. Returns (idx u8, w u8)."""
    if fallback is None:
        fallback = B25['hips']
    W = np.asarray(W, dtype=np.float64)
    idx = np.argsort(-W, axis=1)[:, :4]
    w = np.clip(np.take_along_axis(W, idx, axis=1), 0, None)
    s = w.sum(1, keepdims=True)
    w = np.where(s > 1e-9, w / np.maximum(s, 1e-9), 0.0)
    empty = s[:, 0] <= 1e-9
    if empty.any():
        idx[empty, 0] = fallback; w[empty, 0] = 1.0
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


# ----------------------------------------------------------------------------
# Google GNM swing-twist rig: the 25 game bones + the 24 twist helper bones of the GNM
# deformation rig (49 bones). Shared by build_crow.py (player body from the rigged GLB) and
# gnm_charlib.Body (all other variants from the GNM identity model).
# ----------------------------------------------------------------------------
NB49 = NB25 + 24
# arm rest-pose angles (radians about +Z). The rigged mesh is in an A-pose with the arms at
# ~51 deg below horizontal; the game rest pose hangs the arms at the sides (~79 deg), with a
# slight elbow bend.
TH_UPPER = 0.50   # upper arm rotation (left arm uses -TH_UPPER, right arm +TH_UPPER)
TH_FORE = 0.14    # extra forearm bend on the same side

# the 25 game bones of rig v2 -> the Google control joint they follow
GAME_TO_GOOGLE = {
    'hips': 'hips', 'spine': 'spine_1', 'chest': 'spine_2', 'upperChest': 'spine_3', 'neck': 'neck', 'head': 'head',
    'clavicleL': 'left_shoulder', 'upperArmL': 'left_arm', 'forearmL': 'left_elbow', 'handL': 'left_hand', 'fingersL': 'left_hand_middle_1',
    'clavicleR': 'right_shoulder', 'upperArmR': 'right_arm', 'forearmR': 'right_elbow', 'handR': 'right_hand', 'fingersR': 'right_hand_middle_1',
    'thighL': 'left_leg', 'shinL': 'left_knee', 'footL': 'left_foot', 'toeL': 'left_toe_base',
    'thighR': 'right_leg', 'shinR': 'right_knee', 'footR': 'right_foot', 'toeR': 'right_toe_base',
}
# bone axes of the limbs: the axis of a bone points at its child joint (same as GNM's bone frames)
TWIST_AXIS_CHILD = {'upperArmL': 'forearmL', 'upperArmR': 'forearmR', 'forearmL': 'handL', 'forearmR': 'handR',
                    'thighL': 'shinL', 'thighR': 'shinR', 'shinL': 'footL', 'shinR': 'footR'}
SELF_TWIST = ['upperArmL', 'upperArmR', 'thighL', 'thighR']   # GNM removes the proximal self-twist on these
HELPER_FRACTION = {'1': 0.25, '2': 0.50, '3': 0.75}
IDENT = np.array([0.0, 0.0, 0.0, 1.0])


# ---------------- quaternions (x, y, z, w) ----------------
def qmul(a, b):
    ax, ay, az, aw = a
    bx, by, bz, bw = b
    return np.array([aw * bx + ax * bw + ay * bz - az * by,
                     aw * by - ax * bz + ay * bw + az * bx,
                     aw * bz + ax * by - ay * bx + az * bw,
                     aw * bw - ax * bx - ay * by - az * bz])


def qaxis(axis, ang):
    axis = np.asarray(axis, dtype=np.float64)
    axis = axis / max(1e-12, float(np.linalg.norm(axis)))
    s = np.sin(ang * 0.5)
    return np.array([axis[0] * s, axis[1] * s, axis[2] * s, np.cos(ang * 0.5)])


def qrotv(q, v):
    x, y, z, w = q
    u = np.array([x, y, z])
    t = 2.0 * np.cross(u, v)
    return v + w * t + np.cross(u, t)


def twist_angle(q, axis):
    """Twist of a rotation about a unit axis: 2 * atan2(v . axis, w) on the canonical quaternion."""
    q = np.asarray(q, dtype=np.float64)
    if q[3] < 0:
        q = -q
    return 2.0 * float(np.arctan2(float(np.dot(q[:3], axis)), q[3]))


def helper_spec(name):
    """Google twist helper joint name -> (follow game bone, driver game bone, fraction)."""
    side = 'L' if name.startswith('left_') else 'R'
    part = name.split('_')[1]
    follow = {'leg': f'thigh{side}', 'knee': f'shin{side}', 'arm': f'upperArm{side}', 'elbow': f'forearm{side}'}[part]
    driver = {'leg': f'thigh{side}', 'knee': f'foot{side}', 'arm': f'upperArm{side}', 'elbow': f'hand{side}'}[part]
    return follow, driver, HELPER_FRACTION[name[-1]]


def build_rig(names, jp):
    """Returns (bones, J, helpers, twist): 49 bone entries (name, parent index), their rest joint
    world positions, the helper joint names and the header descriptors for the twist rig."""
    helpers = [n for n in names if '_twist_' in n]
    assert len(helpers) == 24, len(helpers)
    # Google/GNM parent the shoulders to spine_3, and so does the game rig (character.js): attach
    # clavicleL/R to upperChest instead of the chest entry in BONES25
    bones = [(n, B25['upperChest'] if n in ('clavicleL', 'clavicleR') else p) for n, p in BONES25]
    J = np.zeros((NB25 + len(helpers), 3))
    for n in NB25_NAMES:
        if n != 'root':
            J[B25[n]] = jp[GAME_TO_GOOGLE[n]]
    twist = []
    for i, h in enumerate(helpers):
        follow, driver, frac = helper_spec(h)
        bones.append((h, B25[follow]))
        J[NB25 + i] = J[B25[follow]]          # a helper sits on the joint it follows
        twist.append({'bone': h, 'follow': follow, 'driver': driver, 'fraction': frac})
    return bones, J, helpers, twist


def map_weights(names, W, helpers):
    """(V, 88) Google weights -> (V, 25 + 24) game weights: fingers fold into fingersL/R, eyes into
    the head, the 24 helper rows stay separate."""
    google_to_bone = {gn: B25[bn] for bn, gn in GAME_TO_GOOGLE.items()}
    for k, h in enumerate(helpers):
        google_to_bone[h] = NB25 + k
    for n in names:
        if n in google_to_bone:
            continue
        if n in ('left_eye', 'right_eye'):
            google_to_bone[n] = B25['head']
        elif n.startswith('left_hand_'):
            google_to_bone[n] = B25['fingersL']
        elif n.startswith('right_hand_'):
            google_to_bone[n] = B25['fingersR']
        else:
            raise KeyError(f'no game bone for Google joint {n}')
    M = np.zeros((len(names), NB25 + len(helpers)))
    M[np.arange(len(names)), [google_to_bone[n] for n in names]] = 1.0
    W49 = W @ M
    W49 /= np.maximum(W49.sum(1, keepdims=True), 1e-12)
    return W49


# ---------------- arm-down pose with the Google swing-twist deformation ----------------
def fk_control(J, qloc):
    """World rotations (dict name->quat) and joint positions (dict name->vec) of the 25 game bones."""
    fw = {}
    wp = {}
    for n, p in BONES25:
        q = qloc.get(n, IDENT)
        if p < 0:
            fw[n] = q
            wp[n] = J[B25[n]].copy()
        else:
            pn = NB25_NAMES[p]
            fw[n] = qmul(fw[pn], q)
            wp[n] = wp[pn] + qrotv(fw[pn], J[B25[n]] - J[B25[pn]])
    return fw, wp


def deform_google(P, W, J, bones, twist, fw, wp):
    """Linear blend skinning with GNM's deformation transforms: every row follows a control joint
    (helpers sit on the joint they follow) and gets its twist about that joint's bone axis."""
    nb = len(bones)
    axis = {b: (J[B25[TWIST_AXIS_CHILD[b]]] - J[B25[b]]) for b in TWIST_AXIS_CHILD}
    axis = {b: a / float(np.linalg.norm(a)) for b, a in axis.items()}
    Rdef = [None] * nb
    for n in NB25_NAMES:
        Rdef[B25[n]] = fw[n]
    for b in SELF_TWIST:                       # proximal self-twist removed (0.0)
        Rdef[B25[b]] = qmul(fw[b], qaxis(axis[b], -twist_angle(fw[b], axis[b])))
    bindex = {n: i for i, (n, _) in enumerate(bones)}
    for h in twist:
        f, d, fr = h['follow'], h['driver'], h['fraction']
        scale = fr - (1.0 if d == f else 0.0)
        Rdef[bindex[h['bone']]] = qmul(fw[f], qaxis(axis[f], scale * twist_angle(fw[d], axis[f])))
    V = np.zeros_like(P)
    for i, (n, p) in enumerate(bones):
        w = W[:, i]
        if w.max() <= 0:
            continue
        follow = NB25_NAMES[p] if i >= NB25 else n
        V += w[:, None] * (qrotv(Rdef[i], P - J[i]) + wp[follow])
    Jp = np.array([wp[n] for n in NB25_NAMES] + [wp[helper_spec(h['bone'])[0]] for h in twist])
    return V, Jp


def pose_arms_down(P, W, J, bones, twist, frames=False):
    """LBS pose from the A-pose bind mesh to the arms-down game rest pose. Returns (V', J')
    where J' holds the posed rest joints of the 49-bone rig (and fw, wp when frames=True)."""
    qloc = {'upperArmL': qaxis([0, 0, 1], -TH_UPPER), 'forearmL': qaxis([0, 0, 1], -TH_FORE),
            'upperArmR': qaxis([0, 0, 1], TH_UPPER), 'forearmR': qaxis([0, 0, 1], TH_FORE)}
    fw, wp = fk_control(J, qloc)
    V, Jp = deform_google(P, W, J, bones, twist, fw, wp)
    return (V, Jp, fw, wp) if frames else (V, Jp)


def twist_block(twist):
    """GFCH header "twist" block for a 49-bone asset."""
    return {'untwist': SELF_TWIST, 'helpers': twist}


def export_gfch_rig(path, name, V, C, W, F, FM, J, bones, height=None, extra=None, nmat=MATERIAL_COUNT, fallback_bone=1):
    """Writes a GFCH v2 binary for a bone table: bones = [(name, parent index)], J = rest joint positions (nb, 3).
    The 25-bone game rig (BONES25) is the default via export_gfch; 49-bone assets add the 24 twist
    helper bones (build_rig) and the "twist" header block (twist_block)."""
    V = np.asarray(V, dtype=np.float32); C = np.asarray(C, dtype=np.float32)
    F = np.asarray(F, dtype=np.int64); FM = np.asarray(FM, dtype=np.int64)
    J = np.asarray(J, dtype=np.float64)
    assert J.shape == (len(bones), 3), (J.shape, len(bones))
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
    idx, wq = top4(W, fallback=fallback_bone)
    header = {
        'name': name, 'rig': RIG_VERSION, 'height': float(height if height is not None else V[:, 1].max()),
        'bones': [{'name': n, 'parent': int(p), 'pos': [round(float(x), 5) for x in J[i]]} for i, (n, p) in enumerate(bones)],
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


def export_gfch(path, name, V, C, W, F, FM, J, height=None, extra=None, nmat=MATERIAL_COUNT):
    """Writes a GFCH v2 binary on the 25-bone game rig. Triangles are sorted by material class."""
    return export_gfch_rig(path, name, V, C, W, F, FM, J, BONES25, height=height, extra=extra, nmat=nmat, fallback_bone=B25['hips'])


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
