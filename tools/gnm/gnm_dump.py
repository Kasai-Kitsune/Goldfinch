# Dumps the GNM v4 body model to the npz cache read by gnm_charlib.GNMModel (character builds
# read only the cache: $GNM_NPZ or /tmp/gnm_body.npz). Run this once on a machine that has the
# google-gnm package and network access:
#   pip install google-gnm && python tools/gnm/gnm_dump.py [out.npz]
import sys
import numpy as np

OUT = sys.argv[1] if len(sys.argv) > 1 else '/tmp/gnm_body.npz'
from gnm.shape import gnm_numpy, gnm_utils

g = gnm_numpy.GNM.from_remote(version=gnm_numpy.GNMMajorVersion.V4, variant=gnm_numpy.GNMVariant.BODY)
dim = int(g.identity_dim)
z0 = np.zeros(dim, dtype=np.float32)
e = np.eye(dim, dtype=np.float32)
template = np.asarray(g(identity=z0), dtype=np.float32)                   # (V, 3)
v_basis = np.asarray(g(identity=e), dtype=np.float32) - template           # (352, V, 3)
t_joints = np.asarray(g.joint_positions_bind_pose(z0), dtype=np.float32)   # (64, 3)
j_basis = np.array([g.joint_positions_bind_pose(e[k]) for k in range(dim)], dtype=np.float32) - t_joints
# identity columns per component region, named "<region>_<index>" (gnm_charlib.GNMModel.region_indices)
idx = gnm_utils.region_to_component_indices_map(gnm_utils.BasisType.IDENTITY, g)
names = np.empty(dim, dtype=object)
for region, cols in idx.items():
    for k in cols:
        names[k] = f'{region}_{k:03d}'
rig = g.deformation_rig
rig_names = [str(x) for x in rig.joint_names]
j_names = [str(x) for x in g.joint_names]
j_index = {n: i for i, n in enumerate(j_names)}
# rows 0..63 of the deformation rig are the control joints; a twist helper follows its "{side}_{part}" joint
control = [j_index[n] if i < 64 else j_index[n.rsplit('_twist_', 1)[0]] for i, n in enumerate(rig_names)]
np.savez_compressed(
    OUT,
    template_vertex_positions=template, template_joint_positions=t_joints,
    vertex_identity_basis=v_basis, joint_identity_basis=j_basis,
    identity_names=np.array(names, dtype=str), joint_names=np.array(j_names),
    triangles=np.asarray(g.triangles), skeletal_pca_mapping=np.asarray(g.skeletal_pca_mapping),
    vertex_groups=np.asarray([g.vertex_group('skin')], dtype=np.float32), vertex_group_names=np.array(['skin']),
    **{'deformation_rig/joint_names': np.array(rig_names),
       'deformation_rig/skinning_weights': np.asarray(rig.skinning_weights),
       'deformation_rig/control_joint_indices': np.array(control, dtype=np.int32)},
)
print('wrote', OUT)
