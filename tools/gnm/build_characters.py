# Builds every GOLDFINCH character mesh from Google's GNM Body model.
#
#   python tools/gnm/build_characters.py            # build all -> public/models/chars
#   python tools/gnm/build_characters.py --list     # list variants
#   python tools/gnm/build_characters.py --preview  # also write preview sheets to tools/out/chars
#
# Requirements: pip install google-gnm (with numpy backend), fast-simplification,
# scipy, trimesh, pillow. Weights are downloaded once by GNM into ~/.cache/gnm.
import os, sys, json, struct, argparse, time
import numpy as np

HERE = os.path.dirname(os.path.abspath(__file__))
ROOT = os.path.abspath(os.path.join(HERE, '..', '..'))
sys.path.insert(0, HERE)
import gnm_charlib as gc
import charkit as ck
from gnm_charlib import hex_rgb as H, shade, BONE_INDEX

OUT_DIR = os.path.join(ROOT, 'public', 'models', 'chars')
PREVIEW_DIR = os.path.join(ROOT, 'tools', 'out', 'chars')

M = {  # metric indices
    'h': 0, 'sh': 1, 'chest': 2, 'waist': 3, 'hip': 4, 'thigh': 5, 'arm': 6, 'torso': 7, 'vol': 8,
}


def load_gnm():
    from gnm.shape import gnm_numpy
    return gnm_numpy.GNM.from_remote(version=gnm_numpy.GNMMajorVersion.V4, variant=gnm_numpy.GNMVariant.BODY)


def read_glb(path):
    """Returns (positions, indices) of the first mesh in a GLB file."""
    f = open(path, 'rb').read()
    clen, _ = struct.unpack('<II', f[12:20])
    j = json.loads(f[20:20 + clen])
    bin_off = 20 + clen + 8
    prim = j['meshes'][0]['primitives'][0]
    bv = j['bufferViews']

    def read(acc_i, dtype, ncomp):
        a = j['accessors'][acc_i]; v = bv[a['bufferView']]
        off = bin_off + v.get('byteOffset', 0) + a.get('byteOffset', 0)
        return np.frombuffer(f, dtype=dtype, count=a['count'] * ncomp, offset=off).reshape(-1, ncomp)
    ct = {5121: np.uint8, 5123: np.uint16, 5125: np.uint32, 5126: np.float32}
    ia = j['accessors'][prim['indices']]
    idx = read(prim['indices'], ct[ia['componentType']], 1).ravel().astype(np.int64).reshape(-1, 3)
    P = read(prim['attributes']['POSITION'], np.float32, 3).astype(np.float64)
    return P, idx


def paint_colors(coat, pants, boots, gloves, knit):
    return {'coat': H(coat), 'pants': H(pants), 'boots': H(boots), 'gloves': H(gloves), 'knit': H(knit)}


def assemble(gnm, Z, Mx, target, paint, gear_fn, tris=2200, rest=None, seed=0, source=None, exclude=None):
    i = gc.pick_identity(gnm, Z, Mx, target, exclude=exclude)
    if source is not None:
        body = gc.Body(gnm, Z[i], rest=rest, triangles=tris, source_verts=source[0], source_faces=source[1])
    else:
        body = gc.Body(gnm, Z[i], rest=rest, triangles=tris)
    body.pick = i
    fit = ck.Fits(body)
    kit = ck.CharMesh()
    cols = ck.paint_body(fit, body.nn, paint)
    kit.add(body.Vd, body.Fd, None, mat=ck.CLOTH, weights=body.Wd, colors=cols)
    gear_fn(kit, fit)
    V, C, W, F, FM = kit.finish()
    return V, C, W, F, FM, body


# ----------------------------------------------------------------------------
# Faction gear
# ----------------------------------------------------------------------------
def gear_soldier(kit, fit, tunic=True, pack=True, seed=1):
    coat = H(0x5b6242); deep = H(0x3f452e); knit = H(0x33372a); accent = H(0x99291f)
    belt_c = H(0x2a2418); leather = H(0x241c15); steel = H(0x4b5338)
    ck.add_boots(kit, fit, H(0x18181a), sole_color=H(0x0c0c0e), thick=0.018)
    ck.add_trousers(kit, fit, H(0x353a2b), thick=0.015)
    ck.add_knee_pads(kit, fit, H(0x2a2e23), thick=0.018)
    if tunic:
        ck.add_coat_lathe(kit, fit, coat, length=0.2, flare=0.032, top_y=fit.sp1[1] + 0.05, flare_pow=1.1)
    ck.add_armband(kit, fit, accent, side='L')
    ck.add_vest(kit, fit, deep, thick=0.022, plates=False, plate_color=shade(deep, 0.8), collar=True, target_tris=800)
    ck.add_straps(kit, fit, H(0x2c2a22), style='single', thick=0.012)
    ck.add_belt(kit, fit, belt_c, buckle_color=H(0xb59a4a), height=0.062, girth=0.036)
    ck.add_pouches(kit, fit, H(0x4c4a36), mat=ck.CLOTH, count=3, flap_color=H(0x3e3c2c), seed=seed)
    ck.add_canteen(kit, fit, H(0x3d4634), side='L')
    if pack:
        ck.add_backpack(kit, fit, H(0x474d35), w=0.135, h=0.165, d=0.075, bedroll_color=H(0x6c6a58), radio=True, antenna=True)
    ck.add_pauldrons(kit, fit, shade(coat, 0.9), mat=ck.CLOTH, thick=0.02, reach=0.115, drop=0.085, target_tris=360)
    ck.add_gloves(kit, fit, leather, cuff_color=knit)
    ck.add_helmet(kit, fit, steel, mat=ck.CLOTH, rim_color=H(0x3a3f2c), thickness=0.024, cut_dy=0.03, brim=True, flaps=False)
    ck.add_gaiter(kit, fit, knit, thick=0.03)
    ck.add_goggles(kit, fit, style='tactical', lens_color=H(0x3c3420), frame_color=H(0x22251d), strap_color=H(0x2a2c22), lens_mat=ck.METAL)
    ck.add_badge(kit, fit, accent, mat=ck.CLOTH, side='L', y=fit.chestMidY + 0.06, size=(0.03, 0.02, 0.01), z_off=0.03)


def gear_officer(kit, fit, variant=0):
    coat = H(0x3f4d60); deep = H(0x2c3646); knit = H(0x1c2129); gold = H(0xd6a83c); accent = H(0xb33024)
    belt_c = H(0x14161a); leather = H(0x1f1b18)
    ck.add_boots(kit, fit, H(0x131416), sole_color=H(0x09090b), thick=0.014)
    ck.add_trousers(kit, fit, H(0x252b35), thick=0.012)
    ck.add_coat_lathe(kit, fit, coat, length=0.42, flare=0.06, back_flare=0.025, top_y=fit.sp1[1] + 0.05)
    ck.add_vest(kit, fit, deep, thick=0.016, plates=False, collar=False, y0=fit.waistY - 0.02, y1=fit.shoulderTopY - 0.02, target_tris=700)
    ck.add_high_collar(kit, fit, coat, height=0.06)
    ck.add_belt(kit, fit, belt_c, buckle_color=gold, height=0.058, girth=0.036)
    ck.add_straps(kit, fit, H(0x1a1c20), style='single', thick=0.012)
    ck.add_pouches(kit, fit, H(0x2a2f3a), mat=ck.GEAR, count=2, flap_color=H(0x1f232c))
    ck.add_thigh_rig(kit, fit, H(0x1a1c20), side='R')
    ck.add_epaulettes(kit, fit, gold, gold=gold, fringe=False, size=(0.066, 0.013, 0.044))
    ck.add_medals(kit, fit, gold=gold, ribbons=[H(0xb33024), H(0xd6a83c), H(0x8f2222)], count=3)
    ck.add_badge(kit, fit, accent, mat=ck.CLOTH, side='R', y=fit.chestMidY + 0.055, size=(0.032, 0.03, 0.01), z_off=0.03)
    ck.add_buttons(kit, fit, gold, count=5, y0=fit.chestMidY + 0.04, y1=fit.waistY - 0.05, x=-0.035)
    ck.add_buttons(kit, fit, gold, count=5, y0=fit.chestMidY + 0.04, y1=fit.waistY - 0.05, x=0.035)
    ck.add_gloves(kit, fit, leather, cuff_color=H(0x2a3242))
    ck.add_cap(kit, fit, coat, band_color=accent, visor_color=H(0x0c0d10), badge_color=gold, gold=gold, crown_h=0.078)
    ck.add_gaiter(kit, fit, knit, thick=0.026)
    ck.add_goggles(kit, fit, style='round', lens_color=H(0x2c2416), frame_color=gold, strap_color=H(0x14161b), frame_mat=ck.METAL, lens_mat=ck.METAL, dy=0.004)


def gear_heavy(kit, fit, variant=0):
    coat = H(0x2b3035); armor = H(0x3f474e); dark = H(0x1d2125); accent = H(0x8f2c24); steel = H(0x4d565e)
    ck.add_boots(kit, fit, H(0x111213), sole_color=H(0x08080a), thick=0.026)
    ck.add_trousers(kit, fit, H(0x22262a), thick=0.02)
    ck.add_coat_lathe(kit, fit, armor, mat=ck.GEAR, length=0.27, flare=0.075, back_flare=0.02, top_y=fit.sp1[1] + 0.04)
    # heavy cuirass
    ck.add_vest(kit, fit, armor, mat=ck.GEAR, thick=0.042, plates=True, plate_color=steel, collar=True, target_tris=900)
    ck.add_straps(kit, fit, dark, style='cross', thick=0.016)
    ck.add_belt(kit, fit, dark, buckle_color=steel, height=0.075, girth=0.052)
    ck.add_pouches(kit, fit, H(0x33393e), mat=ck.GEAR, count=3, size=(0.05, 0.06, 0.03), flap_color=H(0x282d31))
    ck.add_pauldrons(kit, fit, armor, mat=ck.GEAR, thick=0.042, reach=0.155, drop=0.125, target_tris=520)
    ck.add_gloves(kit, fit, H(0x1a1c1e), thick=0.014, cuff_color=steel)
    ck.add_knee_pads(kit, fit, steel, thick=0.03, r=0.095)
    ck.add_helmet(kit, fit, armor, mat=ck.GEAR, rim_color=steel, rim_mat=ck.METAL, thickness=0.032, cut_dy=0.02, brim=False, flaps=True)
    ck.add_gaiter(kit, fit, dark, thick=0.036)
    ck.add_goggles(kit, fit, style='tactical', lens_color=H(0x5a1d12), frame_color=H(0x1a1c1e), strap_color=H(0x15171a), scale=1.08, with_respirator=True, resp_color=H(0x262b2f))
    ck.add_badge(kit, fit, accent, mat=ck.CLOTH, side='L', y=fit.chestMidY + 0.074, size=(0.04, 0.022, 0.012), z_off=0.052)


def gear_crew(kit, fit, variant=0):
    coat = H(0x27384c); deep = H(0x1b2838); knit = H(0x141a22); accent = H(0x9a8a3a); belt_c = H(0x121418); leather = H(0x1d1a17)
    ck.add_boots(kit, fit, H(0x141416), sole_color=H(0x0a0a0c), thick=0.02)
    ck.add_trousers(kit, fit, H(0x1f2a38), thick=0.015)
    ck.add_coat_lathe(kit, fit, coat, length=0.26, flare=0.045, back_flare=0.02, top_y=fit.sp1[1] + 0.05)
    # life jacket / foul weather vest in hi-vis accent
    ck.add_vest(kit, fit, accent, mat=ck.GEAR, thick=0.03, plates=True, plate_color=shade(accent, 0.82), collar=True, target_tris=800)
    ck.add_belt(kit, fit, belt_c, buckle_color=H(0x8c8c84), height=0.06, girth=0.042)
    ck.add_pouches(kit, fit, H(0x2a3546), mat=ck.GEAR, count=2, flap_color=H(0x1f2938))
    ck.add_canteen(kit, fit, H(0x39485c), side='R')
    ck.add_pauldrons(kit, fit, coat, mat=ck.CLOTH, thick=0.022, reach=0.12, drop=0.09, target_tris=360)
    ck.add_gloves(kit, fit, leather, cuff_color=deep)
    # sou'wester style rain hood/helmet
    ck.add_helmet(kit, fit, deep, mat=ck.GEAR, rim_color=H(0x16202d), thickness=0.026, cut_dy=0.024, brim=True, flaps=True)
    ck.add_gaiter(kit, fit, knit, thick=0.032)
    ck.add_goggles(kit, fit, style='tactical', lens_color=H(0x3d3a22), frame_color=H(0x15181d), strap_color=H(0x11161d))
    ck.add_badge(kit, fit, coat, mat=ck.CLOTH, side='L', y=fit.chestMidY + 0.05, size=(0.03, 0.03, 0.008), z_off=0.03)


def gear_merc(kit, fit, variant=0, seed=3):
    coat = H(0x7a6c4c); deep = H(0x5e5339); knit = H(0x3a3324); accent = H(0x8c2a22); belt_c = H(0x2c2418); leather = H(0x231d16)
    ck.add_boots(kit, fit, H(0x1b1814), sole_color=H(0x0d0c0a), thick=0.02)
    ck.add_trousers(kit, fit, H(0x4c5038), thick=0.016)
    ck.add_knee_pads(kit, fit, H(0x33362a), thick=0.02)
    ck.add_coat_lathe(kit, fit, coat, length=0.2, flare=0.03, top_y=fit.sp1[1] + 0.05, flare_pow=1.1)
    ck.add_vest(kit, fit, deep, mat=ck.GEAR, thick=0.03, plates=True, plate_color=H(0x3c4030), collar=True, target_tris=900)
    ck.add_straps(kit, fit, H(0x2a2a1e), style='cross', thick=0.013)
    ck.add_belt(kit, fit, belt_c, buckle_color=H(0x9a8a5a), height=0.062, girth=0.042)
    ck.add_pouches(kit, fit, H(0x6b6046), mat=ck.CLOTH, count=3, flap_color=H(0x564c37), seed=seed)
    ck.add_thigh_rig(kit, fit, H(0x33291c), holster_color=H(0x241c14), side='R')
    ck.add_backpack(kit, fit, H(0x5f563d), w=0.125, h=0.15, d=0.07, radio=True, antenna=True)
    ck.add_pauldrons(kit, fit, H(0x6a6a4e), mat=ck.GEAR, thick=0.022, reach=0.115, drop=0.085, target_tris=360)
    ck.add_gloves(kit, fit, leather, cuff_color=deep)
    ck.add_helmet(kit, fit, H(0x565b41), mat=ck.CLOTH, rim_color=H(0x3a3d2c), thickness=0.024, cut_dy=0.028, camo=True, cover_dark=H(0x393d2b))
    ck.add_gaiter(kit, fit, accent, thick=0.03)
    ck.add_goggles(kit, fit, style='tactical', lens_color=H(0x1c2828), frame_color=H(0x1c1e18), strap_color=H(0x26261c))
    ck.add_badge(kit, fit, accent, mat=ck.CLOTH, side='L', y=fit.chestMidY + 0.07, size=(0.03, 0.022, 0.01), z_off=0.042)


def gear_scientist(kit, fit, variant=0):
    coat = H(0xdfe3e5); shadow = H(0xb9c2c8); accents = H(0x6e7a86); knit = H(0xc7d0d6); glove = H(0x3d6d92); boot = H(0x23262a)
    ck.add_boots(kit, fit, boot, sole_color=H(0x121316), thick=0.014)
    ck.add_trousers(kit, fit, H(0x5c636b), thick=0.012)
    ck.add_coat_lathe(kit, fit, coat, length=0.46, flare=0.065, back_flare=0.03, top_y=fit.sp1[1] + 0.05)
    ck.add_vest(kit, fit, coat, thick=0.014, plates=False, collar=False, y0=fit.waistY - 0.01, y1=fit.shoulderTopY - 0.04, target_tris=650)
    # lapel V + buttons
    ck.add_buttons(kit, fit, accents, mat=ck.METAL, count=4, y0=fit.chestMidY + 0.01, y1=fit.waistY - 0.06, x=-0.012, r=0.009)
    ck.add_badge(kit, fit, accents, mat=ck.CLOTH, side='L', y=fit.chestMidY + 0.075, size=(0.034, 0.012, 0.008), z_off=0.024)
    # pocket squares / pens
    ck.add_badge(kit, fit, H(0x2b2f36), mat=ck.CLOTH, side='R', y=fit.chestMidY + 0.03, size=(0.036, 0.03, 0.008), z_off=0.024)
    ck.add_gloves(kit, fit, glove, mat=ck.GEAR, thick=0.006, cuff_color=glove)
    # surgical cap + face mask + goggles
    V = fit.V
    sel = (fit.W[:, 5] > 0.55) & (V[:, 1] > fit.eyeY + 0.012 * fit.hs)
    th = np.zeros(len(V)); th[sel] = 0.016
    ck.add_shell(kit, fit, sel, th, knit, mat=ck.CLOTH, target_tris=560)
    v, f = ck.torus((0, fit.eyeY + 0.006, fit.headCZ), fit.headRX + 0.018, 0.01, seg=20, sides=6, scale=(1, 1, fit.headRZ / fit.headRX))
    kit.add(v, f, knit, mat=ck.CLOTH, bone='head')
    ck.add_gaiter(kit, fit, shadow, thick=0.024)
    ck.add_goggles(kit, fit, style='round', lens_color=H(0x7fa8bd), frame_color=H(0xdfe3e5), strap_color=H(0xb9c2c8), frame_mat=ck.GEAR, lens_mat=ck.METAL, dy=0.002)
    # face mask covering mouth and nose
    V = fit.V
    sel2 = (fit.W[:, 5] > 0.6) & (V[:, 2] > fit.headCZ + 0.01) & (V[:, 1] > fit.chinY - 0.02) & (V[:, 1] < fit.mouthY + 0.032 * fit.hs)
    th2 = np.zeros(len(V)); th2[sel2] = 0.009
    ck.add_shell(kit, fit, sel2, th2, H(0xe9eef0), mat=ck.CLOTH, target_tris=420, rigid='head')


def gear_hostage_volkov(kit, fit):
    coat = H(0xb9bec2); shirt = H(0x6b6658); pants = H(0x454b55); knit = H(0x4a4034); rope = H(0xb9a377); boot = H(0x1f1c19)
    ck.add_boots(kit, fit, boot, sole_color=H(0x101012), thick=0.014)
    ck.add_trousers(kit, fit, H(0x454b55), thick=0.012)
    ck.add_coat_lathe(kit, fit, coat, length=0.42, flare=0.055, back_flare=0.025, top_y=fit.sp1[1] + 0.05)
    ck.add_vest(kit, fit, coat, thick=0.014, plates=False, collar=False, y0=fit.waistY - 0.02, y1=fit.shoulderTopY - 0.04, target_tris=650)
    ck.add_rope(kit, fit, rope, turns=2, y=fit.waistY + 0.06)
    ck.add_rope(kit, fit, rope, turns=1, y=fit.chestMidY + 0.02)
    ck.add_gloves(kit, fit, H(0x9a8f80), mat=ck.GEAR, thick=0.007, cuff_color=shirt)
    # knit beanie + gaiter
    V = fit.V
    sel = (fit.W[:, 5] > 0.55) & (V[:, 1] > fit.eyeY + 0.03 * fit.hs)
    th = np.zeros(len(V)); th[sel] = 0.02
    ck.add_shell(kit, fit, sel, th, knit, mat=ck.CLOTH, target_tris=560)
    v, f = ck.torus((0, fit.eyeY + 0.036 * fit.hs, fit.headCZ), fit.headRX + 0.016, 0.014, rot=(0.06, 0, 0), seg=20, sides=5, scale=(1, 1, fit.headRZ / fit.headRX))
    kit.add(v, f, shade(knit, 0.9), mat=ck.CLOTH, bone='head')
    ck.add_gaiter(kit, fit, H(0x8d8577), thick=0.032)
    # scarf across the lower face
    V = fit.V
    sel2 = (fit.W[:, 5] > 0.6) & (V[:, 2] > fit.headCZ - 0.005) & (V[:, 1] > fit.chinY - 0.02) & (V[:, 1] < fit.mouthY + 0.026 * fit.hs)
    th2 = np.zeros(len(V)); th2[sel2] = 0.012
    ck.add_shell(kit, fit, sel2, th2, H(0x8d8577), mat=ck.CLOTH, target_tris=420, rigid='head')
    ck.add_goggles(kit, fit, style='round', lens_color=H(0x6f5a3a), frame_color=H(0x3a352c), strap_color=H(0x3a352c), frame_mat=ck.GEAR, lens_mat=ck.METAL, dy=0.002, scale=1.04)


def gear_hostage_nadia(kit, fit):
    jacket = H(0x8a6a4a); pants = H(0x3f4b5a); knit = H(0x6e3b2a); scarf = H(0x9a4a3a); rope = H(0xb9a377); boot = H(0x241f1b)
    ck.add_boots(kit, fit, boot, sole_color=H(0x121012), thick=0.018)
    ck.add_trousers(kit, fit, H(0x3f4b5a), thick=0.016)
    ck.add_coat_lathe(kit, fit, jacket, length=0.26, flare=0.055, back_flare=0.02, top_y=fit.sp1[1] + 0.05)
    ck.add_vest(kit, fit, jacket, thick=0.02, plates=False, collar=True, target_tris=800)
    ck.add_straps(kit, fit, H(0x4a3d2f), style='single', thick=0.011)
    ck.add_belt(kit, fit, H(0x2a241e), buckle_color=H(0x9a8f6a), height=0.05, girth=0.042)
    ck.add_rope(kit, fit, rope, turns=2, y=fit.waistY + 0.1)
    ck.add_rope(kit, fit, rope, turns=1, y=fit.chestMidY - 0.02)
    ck.add_gloves(kit, fit, H(0x3a3029), mat=ck.GEAR, thick=0.007, cuff_color=jacket)
    # knit winter hat + hood shape
    V = fit.V
    sel = (fit.W[:, 5] > 0.55) & (V[:, 1] > fit.eyeY + 0.018 * fit.hs)
    th = np.zeros(len(V)); th[sel] = 0.022
    ck.add_shell(kit, fit, sel, th, knit, mat=ck.CLOTH, target_tris=560)
    v, f = ck.torus((0, fit.eyeY + 0.024 * fit.hs, fit.headCZ), fit.headRX + 0.016, 0.015, rot=(0.05, 0, 0), seg=20, sides=5, scale=(1, 1, fit.headRZ / fit.headRX))
    kit.add(v, f, shade(knit, 0.88), mat=ck.CLOTH, bone='head')
    # pom on top
    v, f = ck.ellipsoid((0, fit.headTop + 0.036, fit.headCZ), (0.024, 0.022, 0.024), su=10, sv=6)
    kit.add(v, f, scarf, mat=ck.CLOTH, bone='head')
    ck.add_gaiter(kit, fit, scarf, thick=0.03)
    sel2 = (fit.W[:, 5] > 0.6) & (V[:, 2] > fit.headCZ - 0.002) & (V[:, 1] > fit.chinY - 0.02) & (V[:, 1] < fit.mouthY + 0.03 * fit.hs)
    th2 = np.zeros(len(V)); th2[sel2] = 0.013
    ck.add_shell(kit, fit, sel2, th2, shade(scarf, 1.05), mat=ck.CLOTH, target_tris=420, rigid='head')
    ck.add_goggles(kit, fit, style='round', lens_color=H(0x5a4a32), frame_color=H(0x9a8f7a), strap_color=scarf, frame_mat=ck.GEAR, lens_mat=ck.METAL, dy=0.002, scale=1.0)


def gear_ally(kit, fit):
    coat = H(0x2c3239); deep = H(0x1f242a); knit = H(0x1a1d21); accent = H(0x3d5a7a); belt_c = H(0x121417); leather = H(0x1b1816); armor = H(0x3a434c)
    ck.add_boots(kit, fit, H(0x111214), sole_color=H(0x08080a), thick=0.02)
    ck.add_trousers(kit, fit, H(0x1e2329), thick=0.015)
    ck.add_knee_pads(kit, fit, H(0x262b30), thick=0.02)
    ck.add_coat_lathe(kit, fit, coat, length=0.2, flare=0.03, top_y=fit.sp1[1] + 0.05, flare_pow=1.1)
    ck.add_vest(kit, fit, armor, mat=ck.GEAR, thick=0.028, plates=True, plate_color=deep, collar=True, target_tris=900)
    ck.add_straps(kit, fit, H(0x17191c), style='cross', thick=0.012)
    ck.add_belt(kit, fit, belt_c, buckle_color=H(0x8f9498), height=0.06, girth=0.038)
    ck.add_pouches(kit, fit, H(0x2e353c), mat=ck.GEAR, count=3, flap_color=H(0x23282e))
    ck.add_thigh_rig(kit, fit, H(0x1a1c1f), side='R')
    ck.add_backpack(kit, fit, H(0x2a3036), w=0.12, h=0.15, d=0.07, radio=True, antenna=True)
    ck.add_pauldrons(kit, fit, coat, mat=ck.CLOTH, thick=0.02, reach=0.115, drop=0.085, target_tris=360)
    ck.add_gloves(kit, fit, leather, cuff_color=deep)
    ck.add_helmet(kit, fit, H(0x262c31), mat=ck.GEAR, rim_color=H(0x1c2126), thickness=0.024, cut_dy=0.026, flaps=False)
    ck.add_gaiter(kit, fit, knit, thick=0.03)
    ck.add_goggles(kit, fit, style='tactical', lens_color=H(0x21303a), frame_color=H(0x14171a), strap_color=H(0x16191c))
    ck.add_badge(kit, fit, accent, mat=ck.CLOTH, side='L', y=fit.chestMidY + 0.066, size=(0.032, 0.022, 0.01), z_off=0.036)


def gear_voss(kit, fit):
    coat = H(0x2b2f35); deep = H(0x1c1f24); accent = H(0x2f6a6a); gold = H(0xb9a15a); knit = H(0x15171a); belt_c = H(0x0f1114); leather = H(0x1a1816)
    ck.add_boots(kit, fit, H(0x0f1012), sole_color=H(0x070709), thick=0.016)
    ck.add_trousers(kit, fit, H(0x1d2025), thick=0.013)
    ck.add_coat_lathe(kit, fit, coat, length=0.48, flare=0.07, back_flare=0.035, top_y=fit.sp1[1] + 0.05)
    ck.add_vest(kit, fit, deep, thick=0.018, plates=False, collar=False, y0=fit.waistY - 0.02, y1=fit.shoulderTopY - 0.02, target_tris=750)
    ck.add_high_collar(kit, fit, coat, height=0.075)
    ck.add_mantle(kit, fit, deep, drop=0.15, trim_color=accent)
    ck.add_belt(kit, fit, belt_c, buckle_color=gold, height=0.058, girth=0.034)
    ck.add_straps(kit, fit, H(0x15171a), style='single', thick=0.012)
    ck.add_buttons(kit, fit, gold, count=4, y0=fit.chestMidY + 0.0, y1=fit.waistY - 0.06, x=0.0)
    ck.add_badge(kit, fit, accent, mat=ck.CLOTH, side='L', y=fit.chestMidY + 0.04, size=(0.03, 0.022, 0.008), z_off=0.03)
    ck.add_thigh_rig(kit, fit, H(0x14161a), holster_color=H(0x101214), side='R')
    ck.add_gloves(kit, fit, leather, cuff_color=accent)
    # dark hair cap (balaclava dome) + round tinted glasses + gaiter
    ck.add_gaiter(kit, fit, accent, thick=0.028)
    ck.add_goggles(kit, fit, style='round', lens_color=H(0x1e2c2e), frame_color=gold, strap_color=H(0x111316), frame_mat=ck.METAL, lens_mat=ck.METAL, dy=0.004)


def gear_barros(kit, fit):
    coat = H(0x262b25); deep = H(0x1a1e1a); crimson = H(0x8f1f1c); gold = H(0xd9ad45); armor = H(0x3a3f39); steel = H(0x59605a)
    knit = H(0x191b18); belt_c = H(0x0e0f10); leather = H(0x17130f)
    ck.add_boots(kit, fit, H(0x0d0d0f), sole_color=H(0x070708), thick=0.022)
    ck.add_trousers(kit, fit, H(0x1c211c), thick=0.016)
    ck.add_knee_pads(kit, fit, steel, thick=0.028, r=0.095)
    # greatcoat skirt with a crimson front panel and gold edge stripe
    def barros_skirt(Vo):
        c = np.tile(coat.astype(np.float32), (len(Vo), 1))
        rx = fit.waistRX + 0.03
        front = (Vo[:, 2] > 0.02) & (np.abs(Vo[:, 0]) < rx * 0.58)
        edge = (Vo[:, 2] > 0.02) & (np.abs(Vo[:, 0]) >= rx * 0.58) & (np.abs(Vo[:, 0]) < rx * 0.66)
        c[front] = crimson
        c[edge] = gold
        return c
    ck.add_coat_lathe(kit, fit, coat, length=0.47, flare=0.085, back_flare=0.03, top_y=fit.sp1[1] + 0.04, color_fn=barros_skirt)
    # ornate cuirass
    ck.add_vest(kit, fit, armor, mat=ck.GEAR, thick=0.038, plates=True, plate_color=steel, collar=False, target_tris=900, y0=fit.waistY - 0.03)
    # gold pectoral trim plate on the chest
    ck.add_medals(kit, fit, gold=gold, ribbons=[crimson, gold, crimson, gold, crimson], count=5, y=fit.chestMidY + 0.062)
    ck.add_badge(kit, fit, gold, mat=ck.METAL, side='R', y=fit.chestMidY + 0.055, size=(0.04, 0.05, 0.012), z_off=0.06)
    # sash from right shoulder to left hip
    V = fit.V
    base = fit.torso_sel & (V[:, 1] > fit.waistY - 0.035) & (V[:, 1] < fit.shoulderTopY - 0.008)
    yspan = max(1e-6, (fit.shoulderTopY - fit.waistY)); ty = (V[:, 1] - fit.waistY) / yspan; tx = -V[:, 0] / max(1e-6, fit.chestRX)
    dsash = np.abs(ty - (0.5 + 0.46 * tx))
    sels = base & (dsash < 0.085 / yspan)
    ths = np.zeros(len(V)); ths[sels] = 0.034
    ck.add_shell(kit, fit, sels, ths, crimson, mat=ck.CLOTH, target_tris=480)
    # crimson half-mantle with gold trim
    ck.add_mantle(kit, fit, crimson, drop=0.17, trim_color=gold)
    ck.add_high_collar(kit, fit, coat, height=0.07)
    # huge fringed gold epaulettes
    ck.add_epaulettes(kit, fit, crimson, gold=gold, fringe=True, size=(0.072, 0.016, 0.05))
    # pauldrons under the mantle edge
    ck.add_pauldrons(kit, fit, armor, mat=ck.GEAR, thick=0.03, reach=0.14, drop=0.1, target_tris=420)
    ck.add_belt(kit, fit, belt_c, buckle_color=gold, height=0.072, girth=0.06)
    ck.add_gloves(kit, fit, H(0xe6e0cf), mat=ck.GEAR, thick=0.01, cuff_color=gold)
    ck.add_thigh_rig(kit, fit, H(0x14161a), holster_color=H(0x0f1012), side='R')
    # peaked commander cap
    ck.add_cap(kit, fit, coat, band_color=crimson, visor_color=H(0x0b0b0d), badge_color=gold, gold=gold, crown_h=0.074)
    ck.add_gaiter(kit, fit, crimson, thick=0.036)
    ck.add_goggles(kit, fit, style='round', lens_color=H(0x1c1510), frame_color=gold, strap_color=H(0x101112), frame_mat=ck.METAL, lens_mat=ck.METAL, dy=0.004, scale=1.06, with_respirator=False)


def gear_kane(kit, fit):
    coat = H(0x1c1e23); deep = H(0x13151a); gold = H(0xe9c45c); cream = H(0xe3dcc8); crimson = H(0x7a1d1f); leather = H(0x111214); hair = H(0x8b8782)
    ck.add_boots(kit, fit, H(0x0b0b0d), sole_color=H(0x060607), thick=0.014)
    ck.add_trousers(kit, fit, H(0x14161a), thick=0.012)
    ck.add_coat_lathe(kit, fit, coat, length=0.52, flare=0.095, back_flare=0.04, top_y=fit.sp1[1] + 0.055)
    # fitted double-breasted coat
    ck.add_vest(kit, fit, coat, thick=0.02, plates=False, collar=False, y0=fit.waistY - 0.03, y1=fit.shoulderTopY - 0.015, target_tris=800)
    ck.add_high_collar(kit, fit, coat, height=0.085)
    # shoulder mantle with gold trim
    ck.add_mantle(kit, fit, deep, drop=0.2, trim_color=gold)
    # gold double-breasted button rows
    ck.add_button_grid(kit, fit, gold, cols=(-0.056, 0.056), count=4, y0=fit.waistY + 0.10, y1=fit.waistY - 0.085, r=0.013, z_off=0.036)
    ck.add_belt(kit, fit, leather, buckle_color=gold, height=0.05, girth=0.032)
    ck.add_gloves(kit, fit, leather, thick=0.008, cuff_color=gold)
    ck.add_watch(kit, fit, gold, face_color=H(0x0f2a33), side='R')
    # ragged silver-fox hair on top of the balaclava
    V = fit.V
    selh = (fit.W[:, 5] > 0.5) & (V[:, 1] > fit.eyeY + 0.068 * fit.hs)
    thh = np.zeros(len(V)); thh[selh] = 0.024 * (0.55 + 0.45 * np.clip((V[selh, 1] - (fit.eyeY + 0.068 * fit.hs)) / (0.06 * fit.hs), 0, 1))
    ck.add_shell(kit, fit, selh, thh, hair, mat=ck.CLOTH, target_tris=520, rigid='head')
    # gilded face mask + dark visor slit
    ck.add_face_plate(kit, fit, gold, mat=ck.METAL, slit_color=H(0x10161a), thickness=0.011, style='full')
    # forehead crest
    v, f = ck.ellipsoid((0, fit.eyeY + 0.085 * fit.hs, fit.headFZ + 0.014), (0.014, 0.02, 0.009), su=8, sv=5)
    kit.add(v, f, gold, mat=ck.METAL, bone='head')
    # gold collar ring + crimson cravat under the mask
    v, f = ck.torus((0, fit.neck[1] - 0.005, fit.neckCZ + 0.004), fit.neckRX + 0.022, 0.012, rot=(0.08, 0, 0), seg=14, sides=5, scale=(1, 1, 1.15))
    kit.add(v, f, gold, mat=ck.METAL, bone='neck')
    ck.add_gaiter(kit, fit, crimson, thick=0.026)


def gear_wren(kit, fit):
    coat = H(0x22282f); deep = H(0x161a1f); knit = H(0x12161a); accent = H(0xd9a93f); belt_c = H(0x0e1013); leather = H(0x161514); armor = H(0x2e363e)
    ck.add_boots(kit, fit, H(0x0f1012), sole_color=H(0x070709), thick=0.02)
    ck.add_trousers(kit, fit, H(0x1b2026), thick=0.015)
    ck.add_knee_pads(kit, fit, H(0x20262b), thick=0.02)
    ck.add_coat_lathe(kit, fit, coat, length=0.18, flare=0.026, top_y=fit.sp1[1] + 0.05, flare_pow=1.1)
    ck.add_vest(kit, fit, armor, mat=ck.GEAR, thick=0.026, plates=True, plate_color=deep, collar=True, target_tris=900)
    ck.add_straps(kit, fit, H(0x121417), style='cross', thick=0.012)
    ck.add_belt(kit, fit, belt_c, buckle_color=accent, height=0.06, girth=0.04)
    ck.add_pouches(kit, fit, H(0x262d34), mat=ck.GEAR, count=3, flap_color=H(0x1c2228))
    ck.add_thigh_rig(kit, fit, H(0x15171a), holster_color=H(0x101214), side='R')
    ck.add_pauldrons(kit, fit, coat, mat=ck.CLOTH, thick=0.018, reach=0.11, drop=0.08, target_tris=340)
    ck.add_gloves(kit, fit, leather, cuff_color=deep)
    ck.add_badge(kit, fit, accent, mat=ck.CLOTH, side='L', y=fit.chestMidY + 0.066, size=(0.03, 0.02, 0.01), z_off=0.034)
    ck.add_helmet(kit, fit, deep, mat=ck.CLOTH, rim_color=H(0x101317), thickness=0.022, cut_dy=0.026, flaps=False)
    ck.add_gaiter(kit, fit, knit, thick=0.028)
    ck.add_goggles(kit, fit, style='tactical', lens_color=H(0x2a3a36), frame_color=H(0x121417), strap_color=H(0x13161a))
    ck.add_watch(kit, fit, accent, face_color=H(0x0d2b30), side='L')


# ----------------------------------------------------------------------------
# Catalog
# ----------------------------------------------------------------------------
def T(h=None, sh=None, chest=None, waist=None, hip=None, thigh=None, arm=None, torso=None, vol=None):
    d = {}
    for k, v in (('h', h), ('sh', sh), ('chest', chest), ('waist', waist), ('hip', hip), ('thigh', thigh), ('arm', arm), ('torso', torso), ('vol', vol)):
        if v is not None:
            d[M[k]] = v
    return d


# name -> (kind, identity target, paint colors (coat, pants, boots, gloves, knit), gear builder, options)
CATALOG = {
    'soldier_a': dict(kind='soldier', target=T(h=0.0, vol=0.1), paint=(0x59603f, 0x3d442f, 0x1b1b1d, 0x241f1a, 0x3b3f2c),
                      gear=lambda k, f: gear_soldier(k, f, seed=1)),
    'soldier_b': dict(kind='soldier', target=T(h=1.35, waist=-0.8, vol=-0.7), paint=(0x566040, 0x3f452f, 0x1b1b1d, 0x241f1a, 0x3b3f2c),
                      gear=lambda k, f: gear_soldier(k, f, seed=2)),
    'soldier_c': dict(kind='soldier', target=T(h=-1.0, sh=0.6, waist=1.1, vol=1.0), paint=(0x5d6142, 0x3a412c, 0x1b1b1d, 0x241f1a, 0x3b3f2c),
                      gear=lambda k, f: gear_soldier(k, f, seed=3)),
    'officer_a': dict(kind='officer', target=T(h=0.15, waist=-0.2, vol=0.0), paint=(0x3f4d60, 0x252b35, 0x141518, 0x1f1b18, 0x1c2129),
                      gear=lambda k, f: gear_officer(k, f, 0), scale=1.0),
    'officer_b': dict(kind='officer', target=T(h=0.7, waist=-0.7, vol=-0.4), paint=(0x3b495c, 0x232934, 0x141518, 0x1f1b18, 0x1c2129),
                      gear=lambda k, f: gear_officer(k, f, 1), scale=1.0),
    'heavy_a': dict(kind='heavy', target=T(h=1.1, sh=1.1, chest=1.0, waist=1.3, torso=1.1, vol=1.5), paint=(0x2b3035, 0x22262a, 0x121314, 0x1a1c1e, 0x1a1c1e),
                    gear=lambda k, f: gear_heavy(k, f, 0), scale=1.05),
    'heavy_b': dict(kind='heavy', target=T(h=1.6, sh=1.5, chest=1.3, waist=1.5, torso=1.4, vol=1.9), paint=(0x2d3237, 0x202428, 0x121314, 0x1a1c1e, 0x1a1c1e),
                    gear=lambda k, f: gear_heavy(k, f, 1), scale=1.04),
    'crew_a': dict(kind='crew', target=T(h=0.0, vol=0.15), paint=(0x27384c, 0x1f2a38, 0x151517, 0x1d1a17, 0x141a22),
                   gear=lambda k, f: gear_crew(k, f, 0)),
    'crew_b': dict(kind='crew', target=T(h=-0.9, waist=0.7, vol=0.8), paint=(0x243447, 0x1d2836, 0x151517, 0x1d1a17, 0x141a22),
                   gear=lambda k, f: gear_crew(k, f, 1)),
    'crew_c': dict(kind='crew', target=T(h=1.1, waist=-0.7, vol=-0.5), paint=(0x293b50, 0x212d3c, 0x151517, 0x1d1a17, 0x141a22),
                   gear=lambda k, f: gear_crew(k, f, 2)),
    'merc_a': dict(kind='merc', target=T(h=0.35, waist=-0.5, vol=0.1), paint=(0x7a6c4c, 0x4c5038, 0x1d1a15, 0x231d16, 0x3a3324),
                   gear=lambda k, f: gear_merc(k, f, 0, seed=3)),
    'merc_b': dict(kind='merc', target=T(h=0.2, waist=-0.8, vol=-0.8), paint=(0x76684a, 0x4a4e37, 0x1d1a15, 0x231d16, 0x3a3324),
                   gear=lambda k, f: gear_merc(k, f, 1, seed=4)),
    'merc_c': dict(kind='merc', target=T(h=-0.4, sh=0.7, waist=0.9, vol=0.9), paint=(0x7d6f50, 0x50543b, 0x1d1a15, 0x231d16, 0x3a3324),
                   gear=lambda k, f: gear_merc(k, f, 2, seed=5)),
    'scientist_a': dict(kind='scientist', target=T(h=-0.1, waist=-0.3, vol=-0.5), paint=(0xdfe3e5, 0x5c636b, 0x23262a, 0x3d6d92, 0xc7d0d6),
                        gear=lambda k, f: gear_scientist(k, f, 0)),
    'scientist_b': dict(kind='scientist', target=T(h=-0.85, sh=-1.0, waist=-0.4, hip=0.7, thigh=-0.6, vol=-0.9), paint=(0xdfe3e5, 0x5a626b, 0x23262a, 0x3d6d92, 0xc7d0d6),
                        gear=lambda k, f: gear_scientist(k, f, 1), scale=0.98),
    'hostage_volkov': dict(kind='hostage', target=T(h=-0.5, waist=0.3, vol=0.0), paint=(0xb9bec2, 0x454b55, 0x1f1c19, 0x9a8f80, 0x4a4034),
                           gear=gear_hostage_volkov),
    'hostage_nadia': dict(kind='hostage', target=T(h=-1.0, sh=-1.1, waist=-0.5, hip=0.9, thigh=-0.6, vol=-1.0), paint=(0x8a6a4a, 0x3f4b5a, 0x241f1b, 0x3a3029, 0x6e3b2a),
                          gear=gear_hostage_nadia, scale=0.98),
    'ally_a': dict(kind='ally', target=T(h=0.45, waist=-0.5, vol=0.1), paint=(0x2c3239, 0x1e2329, 0x121315, 0x1b1816, 0x1a1d21),
                   gear=gear_ally),
    'voss': dict(kind='voss', target=T(h=0.95, waist=-0.7, vol=-0.3), paint=(0x2b2f35, 0x1d2025, 0x101113, 0x1a1816, 0x15171a),
                 gear=gear_voss),
    'boss_barros': dict(kind='boss', target=T(h=1.35, sh=1.5, chest=1.1, waist=0.9, torso=1.2, vol=1.4), paint=(0x262b25, 0x1c211c, 0x0e0e10, 0xe6e0cf, 0x191b18),
                        gear=gear_barros, scale=1.045),
    'boss_kane': dict(kind='boss', target=T(h=1.3, sh=-0.2, waist=-1.0, hip=-0.2, torso=-0.4, vol=-0.7), paint=(0x1c1e23, 0x14161a, 0x0c0c0e, 0x111214, 0x2a2a2c),
                      gear=gear_kane, scale=1.04),
}


def build_all(names=None, preview=False, verbose=True):
    gnm = load_gnm()
    Z = gc.scan_identities(gnm, 240, 7)
    lastM = os.path.join('/tmp', 'goldfinch_gnm_metrics.npz')
    if os.path.exists(lastM):
        d = np.load(lastM); Mx = d['M']
    else:
        Mx = gc.body_metrics(gnm, Z)
        try:
            np.savez(lastM, M=Mx)
        except Exception:
            pass
    os.makedirs(OUT_DIR, exist_ok=True)
    manifest = {'variants': {}}
    src_cache = None
    built = []
    used = set()
    for name, spec in CATALOG.items():
        if names and name not in names:
            continue
        t0 = time.time()
        source = None
        if spec.get('source'):
            if src_cache is None:
                src_cache = read_glb(os.path.join(ROOT, spec['source']))
            source = src_cache
        V, C, W, F, FM, body = assemble(gnm, Z, Mx, spec['target'], paint_colors(*spec['paint']), spec['gear'],
                                        tris=spec.get('tris', 2200), seed=0, source=source, exclude=(None if source is not None else used))
        if source is None:
            used.add(body.pick)
        hdr = gc.export_character(os.path.join(OUT_DIR, name + '.bin'), name, V, C, W, F, FM, body.joints)
        manifest['variants'].setdefault(spec['kind'], []).append({'id': name, 'file': name + '.bin', 'height': round(hdr['height'], 3), 'scale': spec.get('scale', 1.0), 'tris': hdr['t']})
        built.append((name, V, F, C))
        if verbose:
            print(f'{name:16s} picked={body.pick:3d} h={hdr["height"]:.3f} v={hdr["v"]} t={hdr["t"]} groups={len(hdr["groups"])} {time.time()-t0:.1f}s')
    if not names:
        # the player body (Crow) is built from the rigged mesh by build_crow.py
        crow = os.path.join(OUT_DIR, 'crow.bin')
        if os.path.exists(crow):
            hb = open(crow, 'rb').read(); hl = struct.unpack('<I', hb[4:8])[0]; ch = json.loads(hb[8:8 + hl])
            manifest['variants']['player'] = [{'id': 'crow', 'file': 'crow.bin', 'height': round(ch['height'], 3), 'scale': 1.0, 'tris': ch['t']}]
        with open(os.path.join(OUT_DIR, 'manifest.json'), 'w') as f:
            json.dump(manifest, f, indent=1)
    if preview:
        from preview import render_sheet
        for name, V, F, C in built:
            render_sheet(V, F, C, path=os.path.join(PREVIEW_DIR, name + '.png'))
    return built


if __name__ == '__main__':
    ap = argparse.ArgumentParser()
    ap.add_argument('names', nargs='*')
    ap.add_argument('--list', action='store_true')
    ap.add_argument('--preview', action='store_true')
    a = ap.parse_args()
    if a.list:
        for k, v in CATALOG.items():
            print(k, '->', v['kind'])
    else:
        build_all(set(a.names) if a.names else None, preview=a.preview)
