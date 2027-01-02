// GNM-generated character assets ("GFCH" binaries on rig v2: 25 game bones plus Google's 24
// twist helper bones, 49 in total; built by tools/gnm/build_characters.py and build_crow.py).
// Loads shared geometry + skeletons and selects a variant per enemy kind / name / tag.
import * as THREE from 'three';

const BASE = (import.meta.env && import.meta.env.BASE_URL) || '/';
const assets = new Map();   // id -> { id, geo, bones, height }
const pending = new Map();  // id -> Promise
let manifest = null;
let preloadP = null;

// material classes used by the character builder: 0 cloth, 1 gear, 2 metal, 3 skin
export const CHAR_MATERIALS = [
  new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.92, metalness: 0.0 }),
  new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.58, metalness: 0.18 }),
  new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.34, metalness: 0.72 }),
  new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.62, metalness: 0.0 }),
];

function srgbToLinear(c) { return c <= 0.04045 ? c / 12.92 : Math.pow((c + 0.055) / 1.055, 2.4); }

export function parseGFCH(buf, id = '?') {
  const dv = new DataView(buf);
  if (dv.getUint32(0, true) !== 0x48434647) throw new Error('bad GFCH magic: ' + id);
  const jl = dv.getUint32(4, true);
  const header = JSON.parse(new TextDecoder().decode(new Uint8Array(buf, 8, jl)));
  let o = 8 + jl;
  const v = header.v, t = header.t;
  const pos = new Float32Array(buf.slice(o, o + v * 12)); o += v * 12;
  const nrm = new Int8Array(buf.slice(o, o + v * 3)); o += v * 3;
  const col8 = new Uint8Array(buf.slice(o, o + v * 3)); o += v * 3;
  const sIdx = new Uint8Array(buf.slice(o, o + v * 4)); o += v * 4;
  const sWt = new Uint8Array(buf.slice(o, o + v * 4)); o += v * 4;
  const wide = v >= 65535;
  const idx = wide ? new Uint32Array(buf.slice(o, o + t * 12)) : new Uint16Array(buf.slice(o, o + t * 6));
  // colours were authored in sRGB; convert to linear for the renderer's working colour space
  const col = new Float32Array(v * 3);
  for (let i = 0; i < v * 3; i++) col[i] = srgbToLinear(col8[i] / 255);
  // make sure weights sum to 1 (u8 quantisation)
  for (let i = 0; i < v; i++) {
    const a = sIdx[i * 4], b = sIdx[i * 4 + 1], c = sIdx[i * 4 + 2], d = sIdx[i * 4 + 3];
    let w0 = sWt[i * 4] / 255, w1 = sWt[i * 4 + 1] / 255, w2 = sWt[i * 4 + 2] / 255, w3 = sWt[i * 4 + 3] / 255;
    const s = w0 + w1 + w2 + w3;
    if (s > 1e-4 && Math.abs(s - 1) > 1e-3) { w0 /= s; w1 /= s; w2 /= s; w3 /= s; }
    sIdx[i * 4] = a; sIdx[i * 4 + 1] = b; sIdx[i * 4 + 2] = c; sIdx[i * 4 + 3] = d;
    sWt[i * 4] = Math.round(w0 * 255); sWt[i * 4 + 1] = Math.round(w1 * 255); sWt[i * 4 + 2] = Math.round(w2 * 255); sWt[i * 4 + 3] = Math.round(w3 * 255);
  }
  const geo = new THREE.BufferGeometry();
  geo.setAttribute('position', new THREE.BufferAttribute(pos, 3));
  geo.setAttribute('normal', new THREE.BufferAttribute(nrm, 3, true));
  geo.setAttribute('color', new THREE.BufferAttribute(col, 3));
  geo.setAttribute('skinIndex', new THREE.BufferAttribute(sIdx, 4, false));
  geo.setAttribute('skinWeight', new THREE.BufferAttribute(sWt, 4, true));
  geo.setIndex(new THREE.BufferAttribute(idx, 1));
  for (const g of header.groups) geo.addGroup(g.start, g.count, g.mat);
  geo.computeBoundingBox(); geo.computeBoundingSphere();
  return { id: header.name, geo, bones: header.bones, height: header.height, verts: v, tris: t, twist: header.twist || null };
}

export function getCharAsset(id) {
  const a = assets.get(id);
  return a && a.geo ? a : null;
}

export function loadChar(id) {
  const a = assets.get(id);
  if (a && a.geo) return Promise.resolve(a);
  if (pending.has(id)) return pending.get(id);
  const p = fetch(`${BASE}models/chars/${id}.bin`)
    .then((r) => { if (!r.ok) throw new Error(`HTTP ${r.status} for ${id}`); return r.arrayBuffer(); })
    .then((buf) => { const a = parseGFCH(buf, id); assets.set(id, a); pending.delete(id); return a; })
    .catch((e) => { pending.delete(id); throw e; });
  pending.set(id, p);
  return p;
}

export async function preloadCharacters() {
  if (preloadP) return preloadP;
  preloadP = (async () => {
    try {
      const res = await fetch(`${BASE}models/chars/manifest.json`);
      manifest = await res.json();
      const ids = [];
      for (const [kind, list] of Object.entries(manifest.variants || {})) {
        if (kind === 'player') continue; // Crow is loaded on demand by the Ops Watch avatar
        for (const v of list) ids.push(v.id);
      }
      const results = await Promise.all(ids.map((id) => loadChar(id).then(() => true).catch((e) => { console.warn('[chars] failed to load', id, e); return false; })));
      const ok = results.filter(Boolean).length;
      if (ok < ids.length) console.warn(`[chars] ${ids.length - ok} character variants failed to load`);
    } catch (e) { console.warn('[chars] manifest failed to load', e); }
    return manifest;
  })();
  return preloadP;
}

function hashStr(s) {
  let h = 2166136261;
  for (let i = 0; i < s.length; i++) { h ^= s.charCodeAt(i); h = Math.imul(h, 16777619) >>> 0; }
  return h >>> 0;
}

// Choose a mesh variant: named bosses / hostages get their own, squads cycle through kind variants.
export function variantFor(kind, opts = {}) {
  if (opts.variant && getCharAsset(opts.variant)) return opts.variant;
  const tag = String(opts.tag || '').toLowerCase();
  const name = String(opts.name || '').toLowerCase();
  if (tag === 'barros' || name.includes('barros')) return 'boss_barros';
  if (tag === 'kane' || name.includes('kane')) return 'boss_kane';
  if (kind === 'hostage') {
    if (name.includes('nadia')) return 'hostage_nadia';
    if (name.includes('volkov')) return 'hostage_volkov';
  }
  const V = (manifest && manifest.variants) || {};
  const list = (V[kind] && V[kind].length ? V[kind] : (V.soldier || [])).map((x) => x.id).filter((id) => getCharAsset(id));
  if (!list.length) return getCharAsset('soldier_a') ? 'soldier_a' : null;
  const key = opts.name || opts.id || opts.tag || '';
  const r = key ? hashStr(key + '|' + kind) : (Math.random() * 0xffffffff) >>> 0;
  return list[r % list.length];
}
