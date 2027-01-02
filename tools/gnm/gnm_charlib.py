# GNM character builder library for GOLDFINCH.
#
# Generates game-ready skinned character meshes from Google's GNM Body model
# (https://github.com/google/GNM) plus procedural, rounded gear (helmets,
# goggles, balaclavas, coats, vests, pouches...) that covers the bare GNM skin.
# Bodies are posed on the 49-bone Google swing-twist rig built in rig25.py
# (rig v2's 25 game bones + 24 twist helper bones); clothing gear is authored on
# the simpler 20-bone skeleton (BONES) and remapped at export.
#
# Output format ("GFCH" binary, see rig25.export_gfch_rig):
#   magic  'GFCH'
#   u32    json length
#   json   { name, height, bones:[{name,parent,pos}], groups:[{mat,start,count}], v, t, twist }
#   f32    positions  [v*3]
#   i8     normals    [v*3]   (unit * 127)
#   u8     colors     [v*3]   (sRGB)
#   u8     skin index [v*4]   (bone indices)
#   u8     skin weight[v*4]   (normalised * 255)
#   u16    indices    [t*3]   (triangles sorted by material group)
import os
import tempfile
import numpy as np
import fast_simplification
from scipy.spatial import cKDTree
import rig25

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

def authoring_weights_from_rig(rig_weights: np.ndarray, rig_names) -> np.ndarray:
    """(88, V) GNM rig weights -> (V, 20) authoring-skeleton weights: rig v2's game bone names
    mapped back onto BONES, twist helpers folded onto the limb bone they follow, fingers onto
    the hand and toes onto the foot. These 20-bone views feed Fits, paint and the gear builders."""
    names = [str(x) for x in rig_names]
    helpers = [n for n in names if '_twist_' in n]
    W49 = rig25.map_weights(names, np.asarray(rig_weights, dtype=np.float32).T, helpers)
    new_to_old = {rig25.B25[new]: BONE_INDEX[old] for old, new in rig25.OLD_TO_NEW.items()}
    W = np.zeros((W49.shape[0], NB), dtype=np.float32)
    for new_i, old_i in new_to_old.items():
        W[:, old_i] += W49[:, new_i]
    for new, old in (('fingersL', 'hand_L'), ('fingersR', 'hand_R'), ('toeL', 'foot_L'), ('toeR', 'foot_R')):
        W[:, BONE_INDEX[old]] += W49[:, rig25.B25[new]]
    for k, h in enumerate(helpers):
        W[:, new_to_old[rig25.B25[rig25.helper_spec(h)[0]]]] += W49[:, rig25.NB25 + k]
    return W / np.maximum(W.sum(1, keepdims=True), 1e-8)


# ----------------------------------------------------------------------------
# Small math helpers
# ----------------------------------------------------------------------------
def rot_xyz(rx, ry, rz):
    cx, sx, cy, sy, cz, sz = np.cos(rx), np.sin(rx), np.cos(ry), np.sin(ry), np.cos(rz), np.sin(rz)
    Rx = np.array([[1, 0, 0], [0, cx, -sx], [0, sx, cx]])
    Ry = np.array([[cy, 0, sy], [0, 1, 0], [-sy, 0, cy]])
    Rz = np.array([[cz, -sz, 0], [sz, cz, 0], [0, 0, 1]])
    return Rx @ Ry @ Rz


def smoothstep(e0, e1, x):
    t = np.clip((x - e0) / (e1 - e0 + 1e-12), 0, 1)
    return t * t * (3 - 2 * t)


def hex_rgb(h):
    return np.array([(h >> 16) & 255, (h >> 8) & 255, h & 255], dtype=np.float32)


def shade(c, f):
    return np.clip(np.asarray(c, dtype=np.float32) * f, 0, 255)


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
# GNM body model (v4 body) read from an npz cache
# ----------------------------------------------------------------------------
GNM_NPZ_DEFAULT = os.path.join(tempfile.gettempdir(), 'gnm_body.npz')
GNM_REGIONS = ('skel', 'body', 'face', 'hand', 'teeth', 'eyes')


class GNMModel:
    """Linear GNM v4 body model: the vertices and joints of an identity z are template + z . basis.
    Reads the npz cache written by tools/gnm/gnm_dump.py (path from $GNM_NPZ, else
    /tmp/gnm_body.npz) so character builds run without the google-gnm package installed."""

    def __init__(self, data):
        self.identity_dim = int(data['vertex_identity_basis'].shape[0])
        self.identity_names = [str(x) for x in data['identity_names']]
        self.triangles = np.asarray(data['triangles'], dtype=np.int64)
        self.skeletal_pca_mapping = np.asarray(data['skeletal_pca_mapping'], dtype=np.float32)
        self.template_vertex_positions = np.asarray(data['template_vertex_positions'], dtype=np.float32)
        self.joint_names = [str(x) for x in data['joint_names']]
        self._v_basis = np.asarray(data['vertex_identity_basis'], dtype=np.float32)
        self._j_basis = np.asarray(data['joint_identity_basis'], dtype=np.float32)
        self._t_joints = np.asarray(data['template_joint_positions'], dtype=np.float32)
        self._rig_names = [str(x) for x in data['deformation_rig/joint_names']]
        self._rig_weights = np.asarray(data['deformation_rig/skinning_weights'], dtype=np.float32)
        self._rig_control = np.asarray(data['deformation_rig/control_joint_indices'], dtype=np.int64)
        self._vertex_groups = np.asarray(data['vertex_groups'], dtype=np.float32)
        self._vertex_group_names = [str(x) for x in data['vertex_group_names']]

    @classmethod
    def load(cls, path=None):
        path = path or os.environ.get('GNM_NPZ') or GNM_NPZ_DEFAULT
        if not os.path.exists(path):
            raise FileNotFoundError(f'GNM body cache not found: {path} (run tools/gnm/gnm_dump.py with google-gnm installed, or set GNM_NPZ)')
        return cls(np.load(path, allow_pickle=True))

    def region_indices(self):
        """Identity column indices per GNM component region."""
        out = {}
        for k, n in enumerate(self.identity_names):
            out.setdefault(n.split('_')[0], []).append(k)
        return {r: np.array(out[r]) for r in GNM_REGIONS}

    def vertices(self, identity):
        """(V, 3) for one identity (352,) or (N, V, 3) for a batch (N, 352)."""
        z = np.asarray(identity, dtype=np.float32)
        assert z.shape[-1] == self.identity_dim, z.shape
        return self.template_vertex_positions + np.tensordot(z, self._v_basis, axes=([-1], [0]))

    def joint_positions(self, identity):
        """Bind-pose positions of the 64 GNM control joints."""
        z = np.asarray(identity, dtype=np.float32)
        return self._t_joints + np.tensordot(z, self._j_basis, axes=([0], [0]))

    def rig(self):
        """The 88-joint deformation rig: (joint names, (88, V) skin weights, control joint per row)."""
        return self._rig_names, self._rig_weights, self._rig_control

    def vertex_group(self, name):
        return self._vertex_groups[self._vertex_group_names.index(name)]


def load_gnm(path=None):
    return GNMModel.load(path)


# ----------------------------------------------------------------------------
# Body builder: GNM identity -> posed, decimated, weighted body on the 49-bone Google rig
# ----------------------------------------------------------------------------
def body_metrics(gnm, Z):
    """Metrics for a batch of identities Z (N,352) evaluated in the A-pose bind state.
    Columns: height, shoulderW, chestD, waistW, hipW, thighW, armD, torsoD, volume."""
    out = []
    tris = np.asarray(gnm.triangles)
    Vb = np.asarray(gnm.vertices(Z))  # (N,V,3)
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
    idx = gnm.region_indices()
    Z = np.zeros((n, gnm.identity_dim), dtype=np.float32)
    z_skel = rng.standard_normal((n, len(idx['skel']))).astype(np.float32)
    Z[:, idx['skel']] = z_skel @ np.asarray(gnm.skeletal_pca_mapping)
    for region, scale in (('body', 0.85), ('face', 0.6), ('hand', 0.5), ('teeth', 0.3), ('eyes', 0.3)):
        Z[:, idx[region]] = rng.standard_normal((n, len(idx[region]))).astype(np.float32) * scale
    return Z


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
    """Posed, decimated GNM body on the 49-bone Google swing-twist rig.
    Export data: Vd/Fd/Wd49 and the posed joints J49 of self.bones (rig25.build_rig), with the
    twist helper descriptors in self.twist. Fits, paint and the gear builders use the 20-bone
    authoring views self.W (weights) and self.joints (posed joints)."""

    def __init__(self, gnm, identity, triangles=2200):
        z = np.asarray(identity, dtype=np.float32)
        rig_names, W_rig, control = gnm.rig()
        V_bind_full = np.asarray(gnm.vertices(z), dtype=np.float64)
        J_ctrl = np.asarray(gnm.joint_positions(z), dtype=np.float64)
        F_bind = np.asarray(gnm.triangles, dtype=np.int64)
        # 49-bone bind rig of this identity (helpers sit on the control joint they follow)
        J_rig = J_ctrl[control]
        bones, J_bind49, helpers, twist = rig25.build_rig(rig_names, {n: J_rig[k] for k, n in enumerate(rig_names)})
        W49_full = rig25.map_weights(rig_names, W_rig.T, helpers)
        W20_full = authoring_weights_from_rig(W_rig, rig_names)
        # keep the skin component only (drops eyeballs/teeth/tongue geometry)
        skin = np.asarray(gnm.vertex_group('skin')) > 0.5
        keep = skin[F_bind].all(1)
        F_bind = F_bind[keep]
        keepv = np.zeros(len(V_bind_full), bool); keepv[F_bind.ravel()] = True
        remap = -np.ones(len(V_bind_full), dtype=np.int64); remap[keepv] = np.arange(keepv.sum())
        V_bind = V_bind_full[keepv]; F_bind = remap[F_bind]
        W49_full = W49_full[keepv]
        W20_full = W20_full[keepv].astype(np.float64)
        W20_full /= np.maximum(W20_full.sum(1, keepdims=True), 1e-8)
        self.bones = bones; self.twist = twist
        # arms-down game rest pose with the Google swing-twist deformation
        self.V, self.J49, fw, wp = rig25.pose_arms_down(V_bind, W49_full, J_bind49, bones, twist, frames=True)
        self.W49 = W49_full
        # 20-bone authoring views (Fits, paint, gear weights)
        jn = gnm.joint_names
        self.joints = np.array([self.J49[rig25.B25[rig25.OLD_TO_NEW[n]]] for n, _ in BONES])
        self.W = W20_full
        # posed eye landmarks: rigid with the head joint of the pose
        hd = rig25.B25['head']
        self.eyes = np.array([rig25.qrotv(fw['head'], J_ctrl[jn.index(en)] - J_bind49[hd]) + wp['head']
                              for en in ('left_eye', 'right_eye')])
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
        self.Wd49 = self.W49[nn]


# ----------------------------------------------------------------------------
# Export
# ----------------------------------------------------------------------------
def export_character(path, name, V, C, W, F, FM, joints, bones, twist, height=None):
    """Writes a GFCH binary on the 49-bone Google swing-twist rig (rig v2's 25 game bones plus 24
    twist helper bones, see rig25.py). W is (V, 49); gear rows carry zero helper weights.
    Triangles are sorted by material class (0 cloth, 1 gear, 2 metal)."""
    extra = {'twist': rig25.twist_block(twist)}
    return rig25.export_gfch_rig(path, name, V, C, W, F, FM, joints, bones, height=height, extra=extra,
                                 nmat=3, fallback_bone=rig25.B25['hips'])
