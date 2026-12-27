# GNM character builder library for GOLDFINCH.
#
# Generates game-ready skinned character meshes from Google's GNM Body model
# (https://github.com/google/GNM) plus procedural, rounded gear (helmets,
# goggles, balaclavas, coats, vests, pouches...) that covers the bare GNM skin.
#
# Output format ("GFCH" binary):
#   magic  'GFCH'
#   u32    json length
#   json   { name, height, bones:[{name,parent,pos}], groups:[{mat,start,count}], v, t }
#   f32    positions  [v*3]
#   i8     normals    [v*3]   (unit * 127)
#   u8     colors     [v*3]   (sRGB)
#   u8     skin index [v*4]   (bone indices)
#   u8     skin weight[v*4]   (normalised * 255)
#   u16    indices    [t*3]   (triangles sorted by material group)
import struct
import numpy as np
import fast_simplification
from scipy.spatial import cKDTree

# ----------------------------------------------------------------------------
# Game skeleton (20 bones, world-aligned rest rotations = identity)
# ----------------------------------------------------------------------------
BONES = [
    ('hips', -1), ('spine_1', 0), ('spine_2', 1), ('spine_3', 2), ('neck', 3), ('head', 4),
    ('shoulder_L', 3), ('arm_L', 6), ('elbow_L', 7), ('hand_L', 8),
    ('shoulder_R', 3), ('arm_R', 10), ('elbow_R', 11), ('hand_R', 12),
    ('leg_L', 0), ('knee_L', 14), ('foot_L', 15),
    ('leg_R', 0), ('knee_R', 17), ('foot_R', 18),
]
BONE_INDEX = {n: i for i, (n, _) in enumerate(BONES)}
NB = len(BONES)

_GNM_TO_GAME = {
    'hips': 'hips', 'spine_1': 'spine_1', 'spine_2': 'spine_2', 'spine_3': 'spine_3',
    'neck': 'neck', 'head': 'head', 'left_eye': 'head', 'right_eye': 'head',
    'left_shoulder': 'shoulder_L', 'left_arm': 'arm_L', 'left_elbow': 'elbow_L', 'left_hand': 'hand_L',
    'right_shoulder': 'shoulder_R', 'right_arm': 'arm_R', 'right_elbow': 'elbow_R', 'right_hand': 'hand_R',
    'left_leg': 'leg_L', 'left_knee': 'knee_L', 'left_foot': 'foot_L', 'left_toe_base': 'foot_L',
    'right_leg': 'leg_R', 'right_knee': 'knee_R', 'right_foot': 'foot_R', 'right_toe_base': 'foot_R',
}


def gnm_rig_joint_to_game(name: str) -> str:
    """Maps a GNM deformation-rig joint name (88 joints) to a game bone name."""
    if name in _GNM_TO_GAME:
        return _GNM_TO_GAME[name]
    for pre in ('left_hand_', 'right_hand_'):
        if name.startswith(pre):
            return 'hand_L' if pre.startswith('left') else 'hand_R'
    for side, s in (('left', 'L'), ('right', 'R')):
        for part, bone in (('arm_twist_', f'arm_{s}'), ('elbow_twist_', f'elbow_{s}'),
                           ('leg_twist_', f'leg_{s}'), ('knee_twist_', f'knee_{s}')):
            if name.startswith(f'{side}_{part}'):
                return bone
    raise KeyError(f'unmapped GNM joint {name}')


def game_bone_weights_from_rig(rig_weights: np.ndarray, rig_names) -> np.ndarray:
    """(88, V) GNM rig weights -> (V, 20) game-bone weights (normalised)."""
    W = np.zeros((rig_weights.shape[1], NB), dtype=np.float32)
    for j, n in enumerate(rig_names):
        W[:, BONE_INDEX[gnm_rig_joint_to_game(str(n))]] += rig_weights[j]
    s = W.sum(1, keepdims=True)
    return W / np.maximum(s, 1e-8)


def top4(W: np.ndarray):
    """Keeps the 4 largest weights per vertex, normalised. Returns (idx u8, w u8)."""
    W = np.asarray(W, dtype=np.float32)
    idx = np.argsort(-W, axis=1)[:, :4]
    w = np.take_along_axis(W, idx, axis=1)
    w = np.clip(w, 0, None)
    s = w.sum(1, keepdims=True)
    w = np.where(s > 1e-8, w / np.maximum(s, 1e-8), 0)
    w[:, 0] = np.where(s[:, 0] > 1e-8, w[:, 0], 1.0)
    wq = np.clip(np.round(w * 255.0), 0, 255).astype(np.uint8)
    # make rows sum to exactly 255 after rounding
    wq[:, 0] = np.clip(255 - wq[:, 1:].astype(np.int32).sum(1), 0, 255).astype(np.uint8)
    return idx.astype(np.uint8), wq


# ----------------------------------------------------------------------------
# Small math helpers
# ----------------------------------------------------------------------------
def rot_xyz(rx, ry, rz):
    cx, sx, cy, sy, cz, sz = np.cos(rx), np.sin(rx), np.cos(ry), np.sin(ry), np.cos(rz), np.sin(rz)
    Rx = np.array([[1, 0, 0], [0, cx, -sx], [0, sx, cx]])
    Ry = np.array([[cy, 0, sy], [0, 1, 0], [-sy, 0, cy]])
    Rz = np.array([[cz, -sz, 0], [sz, cz, 0], [0, 0, 1]])
    return Rx @ Ry @ Rz


def angle_axis_rot(rotvec):
    a = np.asarray(rotvec, dtype=np.float64)
    th = np.linalg.norm(a)
    if th < 1e-12:
        return np.eye(3)
    k = a / th
    K = np.array([[0, -k[2], k[1]], [k[2], 0, -k[0]], [-k[1], k[0], 0]])
    return np.eye(3) + np.sin(th) * K + (1 - np.cos(th)) * (K @ K)


def smoothstep(e0, e1, x):
    t = np.clip((x - e0) / (e1 - e0 + 1e-12), 0, 1)
    return t * t * (3 - 2 * t)


def hex_rgb(h):
    return np.array([(h >> 16) & 255, (h >> 8) & 255, h & 255], dtype=np.float32)


def shade(c, f):
    return np.clip(np.asarray(c, dtype=np.float32) * f, 0, 255)


# ----------------------------------------------------------------------------
# FK + linear blend skinning with the 20-bone game skeleton
# ----------------------------------------------------------------------------
def fk(rest_joints, rots):
    """World transforms (20,4,4) for local world-aligned rotations {bone_idx: axis-angle}."""
    M = np.zeros((NB, 4, 4))
    for i, (_, parent) in enumerate(BONES):
        R = angle_axis_rot(rots.get(i, (0, 0, 0)))
        L = np.eye(4)
        L[:3, 3] = rest_joints[i] if parent < 0 else rest_joints[i] - rest_joints[parent]
        L[:3, :3] = R
        M[i] = L if parent < 0 else M[parent] @ L
    return M


def pose_lbs(V, W, rest_joints, rots):
    """Applies FK + LBS. Returns (posed vertices, posed joint positions)."""
    M = fk(rest_joints, rots)
    out = np.zeros_like(V, dtype=np.float64)
    for b in range(NB):
        R = M[b, :3, :3]; t = M[b, :3, 3]
        out += W[:, b:b + 1] * ((V - rest_joints[b]) @ R.T + t)
    return out, M[:, :3, 3].copy()


def vertex_normals(V, F):
    n = np.zeros_like(V, dtype=np.float64)
    a = V[F[:, 0]]; b = V[F[:, 1]]; c = V[F[:, 2]]
    fn = np.cross(b - a, c - a)
    for k in range(3):
        np.add.at(n, F[:, k], fn)
    ln = np.linalg.norm(n, axis=1, keepdims=True)
    return n / np.maximum(ln, 1e-12)


# ----------------------------------------------------------------------------
# Rounded primitives (all return verts Nx3, faces Mx3, CCW outwards)
# ----------------------------------------------------------------------------
def _apply(verts, center, rot):
    R = rot_xyz(*rot) if rot is not None else np.eye(3)
    return verts @ R.T + np.asarray(center, dtype=np.float64)


def ellipsoid(center, radii, rot=(0, 0, 0), su=12, sv=7):
    su = min(int(su), 10); sv = min(int(sv), 6)
    u = np.linspace(0, 2 * np.pi, su, endpoint=False)
    v = np.linspace(0, np.pi, sv + 1)
    U, Vv = np.meshgrid(u, v)
    x = np.sin(Vv) * np.cos(U); y = np.cos(Vv); z = np.sin(Vv) * np.sin(U)
    verts = np.stack([x.ravel() * radii[0], y.ravel() * radii[1], z.ravel() * radii[2]], 1)
    faces = []
    for j in range(sv):
        for i in range(su):
            a = j * su + i; b = j * su + (i + 1) % su; c = (j + 1) * su + (i + 1) % su; d = (j + 1) * su + i
            if j > 0:
                faces.append((a, d, b))
            if j < sv - 1:
                faces.append((b, d, c))
    return _apply(verts, center, rot), np.array(faces, dtype=np.int64)


def shell_ellipsoid(center, radii, cut, rot=(0, 0, 0), su=18, sv=8):
    """Open dome: top part of an ellipsoid where local y >= cut (-1..1). Returns thick-free surface."""
    # polar angle range from 0 (top) to vmax where cos(vmax) = cut
    vmax = np.arccos(np.clip(cut, -0.999, 0.999))
    u = np.linspace(0, 2 * np.pi, su, endpoint=False)
    v = np.linspace(0, vmax, sv + 1)
    U, Vv = np.meshgrid(u, v)
    x = np.sin(Vv) * np.cos(U); y = np.cos(Vv); z = np.sin(Vv) * np.sin(U)
    verts = np.stack([x.ravel() * radii[0], y.ravel() * radii[1], z.ravel() * radii[2]], 1)
    faces = []
    for j in range(sv):
        for i in range(su):
            a = j * su + i; b = j * su + (i + 1) % su; c = (j + 1) * su + (i + 1) % su; d = (j + 1) * su + i
            if j > 0:
                faces.append((a, d, b))
            faces.append((b, d, c))
    return _apply(verts, center, rot), np.array(faces, dtype=np.int64)


def superellipsoid(center, half, e=0.45, rot=(0, 0, 0), su=12, sv=7):
    """Rounded box (superquadric). e -> 0 is boxy, e = 1 is an ellipsoid."""
    su = min(int(su), 10); sv = min(int(sv), 6)
    u = np.linspace(0, 2 * np.pi, su, endpoint=False)
    v = np.linspace(-np.pi / 2, np.pi / 2, sv + 1)

    def sp(x, p):
        return np.sign(x) * np.abs(x) ** p
    U, Vv = np.meshgrid(u, v)
    x = sp(np.cos(Vv), e) * sp(np.cos(U), e)
    y = sp(np.sin(Vv), e)
    z = sp(np.cos(Vv), e) * sp(np.sin(U), e)
    verts = np.stack([x.ravel() * half[0], y.ravel() * half[1], z.ravel() * half[2]], 1)
    faces = []
    for j in range(sv):
        for i in range(su):
            a = j * su + i; b = j * su + (i + 1) % su; c = (j + 1) * su + (i + 1) % su; d = (j + 1) * su + i
            if j > 0:
                faces.append((a, d, b))
            if j < sv - 1:
                faces.append((b, d, c))
    return _apply(verts, center, rot), np.array(faces, dtype=np.int64)


def capsule(p0, p1, r0, r1=None, seg=8, rings=2):
    """Tapered capsule from p0 to p1 with hemispherical ends."""
    seg = min(int(seg), 7); rings = min(int(rings), 2)
    p0 = np.asarray(p0, float); p1 = np.asarray(p1, float)
    r1 = r0 if r1 is None else r1
    axis = p1 - p0; L = np.linalg.norm(axis)
    if L < 1e-9:
        return ellipsoid(p0, (r0, r0, r0), su=seg, sv=seg // 2)
    w = axis / L
    a = np.array([1.0, 0, 0]) if abs(w[0]) < 0.9 else np.array([0, 1.0, 0])
    u = np.cross(w, a); u /= np.linalg.norm(u); v = np.cross(w, u)
    # profile along axis: bottom hemisphere, cylinder, top hemisphere
    prof = []  # (t along axis, radius)
    for k in range(rings, -1, -1):
        a_ = (k / rings) * (np.pi / 2)
        prof.append((-r0 * np.sin(a_), r0 * np.cos(a_)))
    for k in range(1, rings + 1):
        t = k / rings
        prof.append((L * t, r0 + (r1 - r0) * t))
    for k in range(1, rings + 1):
        a_ = (k / rings) * (np.pi / 2)
        prof.append((L + r1 * np.sin(a_), r1 * np.cos(a_)))
    ang = np.linspace(0, 2 * np.pi, seg, endpoint=False)
    verts = []
    for (t, r) in prof:
        c = p0 + w * t
        for th in ang:
            verts.append(c + (np.cos(th) * u + np.sin(th) * v) * r)
    verts = np.array(verts)
    faces = []
    nr = len(prof)
    for j in range(nr - 1):
        for i in range(seg):
            a = j * seg + i; b = j * seg + (i + 1) % seg; c = (j + 1) * seg + (i + 1) % seg; d = (j + 1) * seg + i
            # winding: axis w, (u,v,w) right-handed -> outward normals with (a,b,c),(a,c,d)
            faces.append((a, b, c)); faces.append((a, c, d))
    return verts, np.array(faces, dtype=np.int64)


def torus(center, R, r, rot=(0, 0, 0), seg=16, sides=6, arc=2 * np.pi, scale=(1, 1, 1)):
    """Torus in the XZ plane (axis +Y) unless rotated; arc < 2pi gives a partial ring."""
    seg = min(int(seg), 14); sides = min(int(sides), 5)
    full = arc >= 2 * np.pi - 1e-6
    nu = seg if full else seg + 1
    U = np.linspace(0, arc, nu, endpoint=not full)
    Vs = np.linspace(0, 2 * np.pi, sides, endpoint=False)
    verts = []
    for u in U:
        cu, su = np.cos(u), np.sin(u)
        for v in Vs:
            rr = R + r * np.cos(v)
            verts.append([rr * cu * scale[0], r * np.sin(v) * scale[1], rr * su * scale[2]])
    verts = np.array(verts)
    faces = []
    nseg = seg if full else seg
    for j in range(nseg):
        j2 = (j + 1) % nu if full else j + 1
        for i in range(sides):
            a = j * sides + i; b = j * sides + (i + 1) % sides
            c = j2 * sides + (i + 1) % sides; d = j2 * sides + i
            faces.append((a, b, c)); faces.append((a, c, d))
    return _apply(verts, center, rot), np.array(faces, dtype=np.int64)


def lathe(profile, center=(0, 0, 0), rot=(0, 0, 0), seg=16, scale=(1, 1, 1)):
    """Surface of revolution around +Y. profile: list of (radius, y), bottom to top."""
    seg = min(int(seg), 16)
    ang = np.linspace(0, 2 * np.pi, seg, endpoint=False)
    verts = []
    for (r, y) in profile:
        for th in ang:
            verts.append([r * np.cos(th) * scale[0], y * scale[1], r * np.sin(th) * scale[2]])
    verts = np.array(verts)
    faces = []
    npf = len(profile)
    for j in range(npf - 1):
        for i in range(seg):
            a = j * seg + i; b = j * seg + (i + 1) % seg; c = (j + 1) * seg + (i + 1) % seg; d = (j + 1) * seg + i
            faces.append((a, b, c)); faces.append((a, c, d))
    return _apply(verts, center, rot), np.array(faces, dtype=np.int64)


def tube(points, radii, seg=6, closed=False):
    """Sweeps a round tube along a polyline (for straps, ropes, hoses)."""
    P = np.asarray(points, float)
    n = len(P)
    if np.isscalar(radii):
        radii = [radii] * n
    tang = np.zeros_like(P)
    for i in range(n):
        if closed:
            t = P[(i + 1) % n] - P[(i - 1) % n]
        else:
            t = P[min(i + 1, n - 1)] - P[max(i - 1, 0)]
        tang[i] = t / max(np.linalg.norm(t), 1e-9)
    # parallel transport frame
    ref = np.array([0, 1.0, 0]) if abs(tang[0][1]) < 0.9 else np.array([1.0, 0, 0])
    u = np.cross(tang[0], ref); u /= np.linalg.norm(u)
    frames = []
    for i in range(n):
        if i > 0:
            u = u - tang[i] * np.dot(u, tang[i]); ln = np.linalg.norm(u)
            u = u / ln if ln > 1e-9 else u
        v = np.cross(tang[i], u)
        frames.append((u.copy(), v))
    ang = np.linspace(0, 2 * np.pi, seg, endpoint=False)
    verts = []
    for i in range(n):
        uu, vv = frames[i]
        for th in ang:
            verts.append(P[i] + (np.cos(th) * uu + np.sin(th) * vv) * radii[i])
    verts = np.array(verts)
    faces = []
    m = n if closed else n - 1
    for j in range(m):
        j2 = (j + 1) % n
        for i in range(seg):
            a = j * seg + i; b = j * seg + (i + 1) % seg; c = j2 * seg + (i + 1) % seg; d = j2 * seg + i
            faces.append((a, b, c)); faces.append((a, c, d))
    return verts, np.array(faces, dtype=np.int64)


# ----------------------------------------------------------------------------
# Mesh collector
# ----------------------------------------------------------------------------
class CharMesh:
    """Accumulates vertices/triangles with colours, material classes and skin weights."""

    def __init__(self):
        self.V = []; self.C = []; self.W = []; self.F = []; self.FM = []  # FM: material class per face
        self.n = 0

    def add(self, verts, faces, color, mat=0, weights=None, bone=None, colors=None):
        verts = np.asarray(verts, dtype=np.float64); faces = np.asarray(faces, dtype=np.int64)
        nv = len(verts)
        if weights is None:
            w = np.zeros((nv, NB), dtype=np.float32)
            w[:, BONE_INDEX[bone] if isinstance(bone, str) else (0 if bone is None else bone)] = 1.0
        else:
            w = np.asarray(weights, dtype=np.float32)
            if w.ndim == 1:
                w = np.tile(w[None, :], (nv, 1))
        if colors is None:
            col = np.tile(np.asarray(color, dtype=np.float32)[None, :], (nv, 1))
        else:
            col = np.asarray(colors, dtype=np.float32)
        self.V.append(verts); self.C.append(col); self.W.append(w)
        self.F.append(faces + self.n); self.FM.append(np.full(len(faces), mat, dtype=np.int32))
        self.n += nv
        return self

    def merge(self, other):
        for V, C, W, F, FM in zip(other.V, other.C, other.W, other.F, other.FM):
            self.V.append(V); self.C.append(C); self.W.append(W); self.F.append(F + self.n); self.FM.append(FM)
            self.n += len(V)
        return self

    def finish(self):
        V = np.vstack(self.V); C = np.vstack(self.C); W = np.vstack(self.W)
        F = np.vstack(self.F); FM = np.concatenate(self.FM)
        return V, C, W, F, FM


# ----------------------------------------------------------------------------
# Body builder: GNM identity -> posed, decimated, weighted, painted body
# ----------------------------------------------------------------------------
# Persona targets in metric space used by `pick_identity`:
#   [height, shoulder, chestD, waist, hip, thigh, height_leg?]  -- filled by scan_bodies()
DEFAULT_REST = {BONE_INDEX['arm_L']: (0, 0, -0.58), BONE_INDEX['arm_R']: (0, 0, 0.58)}


def body_metrics(gnm, Z):
    """Metrics for a batch of identities Z (N,352) evaluated in the A-pose bind state.
    Columns: height, shoulderW, chestD, waistW, hipW, thighW, armD, torsoD, volume."""
    out = []
    tris = np.asarray(gnm.triangles)
    Vb = np.asarray(gnm(identity=Z))  # (N,V,3)
    for k in range(len(Z)):
        V = Vb[k]
        h = V[:, 1].max() - V[:, 1].min()
        s = h / 1.708  # height-normalised bands so short/tall bodies are measured fairly
        Y = V[:, 1] / s
        torso = V[(Y > 1.02) & (Y < 1.34) & (np.abs(V[:, 0]) < 0.30)]
        chest = V[(Y > 1.16) & (Y < 1.32) & (np.abs(V[:, 0]) < 0.30)]
        waist = V[(Y > 1.03) & (Y < 1.13) & (np.abs(V[:, 0]) < 0.30)]
        hip = V[(Y > 0.80) & (Y < 0.95) & (np.abs(V[:, 0]) < 0.40)]
        sh = V[(Y > 1.33) & (Y < 1.41) & (np.abs(V[:, 0]) < 0.34)]
        thigh = V[(Y > 0.55) & (Y < 0.75) & (V[:, 0] > 0.0) & (V[:, 0] < 0.32)]
        arm = V[(V[:, 0] > 0.25) & (V[:, 0] < 0.45) & (Y > 1.15) & (Y < 1.30)]
        a = V[tris[:, 0]]; b = V[tris[:, 1]]; c = V[tris[:, 2]]
        vol = float(np.einsum('ij,ij->i', a, np.cross(b, c)).sum() / 6.0)
        out.append([
            h, sh[:, 0].max() - sh[:, 0].min(), chest[:, 2].max() - chest[:, 2].min(),
            waist[:, 0].max() - waist[:, 0].min(), hip[:, 0].max() - hip[:, 0].min(),
            thigh[:, 0].max() - thigh[:, 0].min() if len(thigh) else 0,
            arm[:, 2].max() - arm[:, 2].min() if len(arm) else 0,
            torso[:, 2].max() - torso[:, 2].min(), abs(vol),
        ])
    return np.array(out)


def scan_identities(gnm, n=220, seed=7):
    """Random pool of natural identities (skeletal PCA + body/face/hand residuals)."""
    rng = np.random.default_rng(seed)
    idx = _component_indices(gnm)
    Z = np.zeros((n, gnm.identity_dim), dtype=np.float32)
    z_skel = rng.standard_normal((n, len(idx['skel']))).astype(np.float32)
    Z[:, idx['skel']] = z_skel @ np.asarray(gnm.skeletal_pca_mapping)
    for region, scale in (('body', 0.85), ('face', 0.6), ('hand', 0.5), ('teeth', 0.3), ('eyes', 0.3)):
        Z[:, idx[region]] = rng.standard_normal((n, len(idx[region]))).astype(np.float32) * scale
    return Z


def _component_indices(gnm):
    from gnm.shape import gnm_utils
    return gnm_utils.region_to_component_indices_map(gnm_utils.BasisType.IDENTITY, gnm)


def pick_identity(gnm, Z, M, target, weights=None, exclude=None):
    """Picks the pool identity closest to a target metric profile (standardised).
    target: dict metric_index -> z-score. weights: dict metric_index -> weight."""
    mu = M.mean(0); sd = M.std(0) + 1e-9
    Ms = (M - mu) / sd
    score = np.zeros(len(Z))
    for k, t in target.items():
        w = 1.0 if weights is None else weights.get(k, 1.0)
        score += w * (Ms[:, k] - t) ** 2
    if exclude:
        for e in exclude:
            score[e] = 1e9
    return int(np.argmin(score))


class Body:
    """Posed, decimated GNM body with game weights + region paint."""

    def __init__(self, gnm, identity, rest=None, triangles=3600, source_verts=None, source_faces=None):
        self.gnm = gnm
        self.rest = dict(DEFAULT_REST if rest is None else rest)
        rig = gnm.deformation_rig
        z0 = np.zeros(gnm.identity_dim, dtype=np.float32)
        jn = list(gnm.joint_names)
        W_game_full = game_bone_weights_from_rig(np.asarray(rig.skinning_weights), rig.joint_names)
        if source_verts is None:
            # bind joints of this identity drive both the pose and the 20 game bones
            bind_joints_full = np.asarray(gnm.joint_positions_bind_pose(np.asarray(identity, dtype=np.float32)), dtype=np.float64)
            V_bind = np.asarray(gnm(identity=np.asarray(identity, dtype=np.float32)), dtype=np.float64)
            F_bind = np.asarray(gnm.triangles, dtype=np.int64)
            # keep the skin component only (drops eyeballs/teeth/tongue geometry)
            skin = np.asarray(gnm.vertex_group('skin')) > 0.5
            keep = skin[F_bind].all(1)
            F_bind = F_bind[keep]
            keepv = np.zeros(len(V_bind), bool); keepv[F_bind.ravel()] = True
            remap = -np.ones(len(V_bind), dtype=np.int64); remap[keepv] = np.arange(keepv.sum())
            V_bind = V_bind[keepv]; F_bind = remap[F_bind]; W_game_full = W_game_full[keepv]
        else:
            # external mesh with GNM topology (e.g. the uploaded player mesh)
            V_bind = np.asarray(source_verts, dtype=np.float64)
            F_bind = np.asarray(source_faces, dtype=np.int64)
            bind_joints_full = np.asarray(gnm.joint_positions_bind_pose(z0), dtype=np.float64)
            # scale template joints to the mesh height
            s = (V_bind[:, 1].max() - V_bind[:, 1].min()) / (np.asarray(gnm.template_vertex_positions)[:, 1].max() - np.asarray(gnm.template_vertex_positions)[:, 1].min())
            bind_joints_full = bind_joints_full * s
        # rest joints for the 20 game bones (bind positions mapped from GNM control joints)
        self.rest_joints = np.array([bind_joints_full[jn.index(gnm_name)] for _, gnm_name in _GAME_TO_GNM_JOINT])
        # remove the non-skin components' weight contributions for the external path
        W_game_full = W_game_full.copy()
        W_game_full /= np.maximum(W_game_full.sum(1, keepdims=True), 1e-8)
        self.V_bind = V_bind; self.W_bind = W_game_full
        self.V, self.joints = pose_lbs(V_bind, W_game_full, self.rest_joints, self.rest)
        self.W = W_game_full
        # posed eye landmarks (bind eyes follow the head bone)
        M = fk(self.rest_joints, self.rest)
        bh = self.rest_joints[BONE_INDEX['head']]
        Rh = M[BONE_INDEX['head'], :3, :3]; th = M[BONE_INDEX['head'], :3, 3]
        eyes = []
        for en in ('left_eye', 'right_eye'):
            e0 = bind_joints_full[jn.index(en)]
            eyes.append(Rh @ (e0 - bh) + th)
        self.eyes = np.array(eyes)
        self.F_full = F_bind
        self.normals_full = vertex_normals(self.V, self.F_full)
        self._decimate(triangles)

    def _decimate(self, triangles):
        target = min(0.985, 1.0 - triangles / max(1, len(self.F_full)))
        V, F = fast_simplification.simplify(self.V.astype(np.float32), self.F_full.astype(np.int32), target_reduction=target, agg=6)
        V = np.asarray(V, dtype=np.float64); F = np.asarray(F, dtype=np.int64)
        tree = cKDTree(self.V)
        _, nn = tree.query(V, k=1)
        self.Vd = V; self.Fd = F; self.nn = nn
        self.Wd = self.W[nn]
        self.normals = vertex_normals(V, F)

    # ----- region helpers (on full-res posed body) -----
    def color(self, fn):
        return fn(self, self.nn)

    def region_weights(self, idx=None):
        return self.W if idx is None else self.W[idx]

    def joint(self, name):
        return self.joints[BONE_INDEX[name]]

    # ----- paint the base body (indexed by decimated vertices through nearest neighbour) -----
    def paint(self, fn):
        """fn(Body, src_index_array) -> (Nd,3) sRGB colors for decimated vertices."""
        return np.asarray(fn(self, self.nn), dtype=np.float32)


_GAME_TO_GNM_JOINT = [
    ('hips', 'hips'), ('spine_1', 'spine_1'), ('spine_2', 'spine_2'), ('spine_3', 'spine_3'),
    ('neck', 'neck'), ('head', 'head'),
    ('shoulder_L', 'left_shoulder'), ('arm_L', 'left_arm'), ('elbow_L', 'left_elbow'), ('hand_L', 'left_hand'),
    ('shoulder_R', 'right_shoulder'), ('arm_R', 'right_arm'), ('elbow_R', 'right_elbow'), ('hand_R', 'right_hand'),
    ('leg_L', 'left_leg'), ('knee_L', 'left_knee'), ('foot_L', 'left_foot'),
    ('leg_R', 'right_leg'), ('knee_R', 'right_knee'), ('foot_R', 'right_foot'),
]


# ----------------------------------------------------------------------------
# Export
# ----------------------------------------------------------------------------
def export_character(path, name, V, C, W, F, FM, joints, height=None):
    """Writes a GFCH binary. Triangles are sorted by material class (0 cloth, 1 gear, 2 metal)."""
    V = np.asarray(V, dtype=np.float32); C = np.asarray(C, dtype=np.float32)
    F = np.asarray(F, dtype=np.int64); FM = np.asarray(FM, dtype=np.int64)
    # normals from the posed mesh
    N = vertex_normals(V.astype(np.float64), F)
    order = np.argsort(FM, kind='stable')
    F = F[order]; FM = FM[order]
    groups = []
    start = 0
    for mat in range(3):
        cnt = int((FM == mat).sum())
        if cnt:
            groups.append({'mat': mat, 'start': start, 'count': cnt * 3})
        start += cnt * 3
    idx, wq = top4(W)
    header = {
        'name': name, 'height': float(height if height is not None else V[:, 1].max()),
        'bones': [{'name': n, 'parent': p, 'pos': [round(float(x), 5) for x in joints[i]]} for i, (n, p) in enumerate(BONES)],
        'groups': groups, 'v': int(len(V)), 't': int(len(F)),
    }
    import json
    jb = json.dumps(header, separators=(',', ':')).encode('utf8')
    idx16 = F.astype(np.uint16) if len(V) < 65535 else F.astype(np.uint32)
    with open(path, 'wb') as f:
        f.write(b'GFCH')
        f.write(struct.pack('<I', len(jb)))
        f.write(jb)
        f.write(V.astype('<f4').tobytes())
        f.write(np.clip(np.round(N * 127), -127, 127).astype(np.int8).tobytes())
        f.write(np.clip(np.round(C), 0, 255).astype(np.uint8).tobytes())
        f.write(idx.tobytes())
        f.write(wq.tobytes())
        f.write(idx16.astype('<u2' if len(V) < 65535 else '<u4').tobytes())
    return header
