// Shared prefab builders and weather effects for level construction.
import * as THREE from 'three';
import { getMat, rng } from '../engine/textures.js';
import { chamferBoxGeo } from '../game/world.js';

export function pine(w, x, z, y = 0, h = 6.5, snowy = false) {
  const g = new THREE.Group(); g.position.set(x, y, z);
  const trunk = new THREE.Mesh(new THREE.CylinderGeometry(0.16, 0.26, h * 0.36, 6), getMat('woodDark')); trunk.position.y = h * 0.18; trunk.castShadow = true; g.add(trunk);
  const mats = snowy ? ['darkGreen', 'olive', 'darkGreen'] : ['darkGreen', 'olive', 'darkGreen'];
  for (let k = 0; k < 3; k++) {
    const cone = new THREE.Mesh(new THREE.ConeGeometry(h * 0.34 - k * h * 0.075, h * 0.46, 7), getMat(mats[k]));
    cone.position.y = h * 0.3 + k * h * 0.19 + h * 0.16; cone.castShadow = true; g.add(cone);
    if (snowy) { const cap = new THREE.Mesh(new THREE.ConeGeometry(h * 0.2 - k * h * 0.05, h * 0.2, 7), getMat('snow')); cap.position.y = h * 0.5 + k * h * 0.19 + k * 0.01; g.add(cap); }
  }
  w.root.add(g); return g;
}

export function palm(w, x, z, y = 0, h = 5.5) {
  const g = new THREE.Group(); g.position.set(x, y, z);
  const trunk = new THREE.Mesh(new THREE.CylinderGeometry(0.12, 0.22, h, 6), getMat('wood')); trunk.position.y = h / 2; trunk.rotation.z = (Math.random() - 0.5) * 0.25; trunk.castShadow = true; g.add(trunk);
  for (let i = 0; i < 6; i++) {
    const leaf = new THREE.Mesh(new THREE.BoxGeometry(2.4, 0.06, 0.55), getMat(i % 2 ? 'green' : 'olive'));
    leaf.position.set(Math.cos(i * 1.047) * 1.05, h + 0.05, Math.sin(i * 1.047) * 1.05);
    leaf.rotation.y = -i * 1.047; leaf.rotation.z = -0.42; leaf.castShadow = true; g.add(leaf);
  }
  w.root.add(g); return g;
}

export function rock(w, x, z, y = 0, r = 1.6, opts = {}) {
  // Seeded by position so the rock looks the same on every load and the collider below can match it.
  const hs = (n) => { const v = Math.sin(x * 12.9898 + z * 78.233 + r * 37.719 + n * 91.7) * 43758.5453; return v - Math.floor(v); };
  const geo = new THREE.DodecahedronGeometry(r, 0);
  const m = new THREE.Mesh(geo, getMat(opts.mat || 'rock'));
  m.position.set(x, y + r * (opts.flat ? 0.35 : 0.62), z);
  m.scale.set(1 + hs(1) * 0.5, (opts.flat ? 0.55 : 0.8) + hs(2) * 0.4, 1 + hs(3) * 0.5);
  m.rotation.set(hs(4) * 3, hs(5) * 3, hs(6) * 3); m.castShadow = true; m.receiveShadow = true;
  w.root.add(m);
  if (opts.solid !== false) {
    // World-space bounds of the mesh itself: bullets, line of sight and walking stop at the visible rock.
    m.updateMatrix();
    const v = new THREE.Vector3(), pos = geo.attributes.position;
    let minX = Infinity, maxX = -Infinity, maxY = -Infinity, minZ = Infinity, maxZ = -Infinity;
    for (let i = 0; i < pos.count; i++) {
      v.fromBufferAttribute(pos, i).applyMatrix4(m.matrix);
      if (v.x < minX) minX = v.x; if (v.x > maxX) maxX = v.x;
      if (v.y > maxY) maxY = v.y;
      if (v.z < minZ) minZ = v.z; if (v.z > maxZ) maxZ = v.z;
    }
    w.solids.push({ minX, maxX, minY: y, maxY: Math.max(y + 0.35, maxY), minZ, maxZ, tag: 'world', enabled: true, mat: 'rock' });
  }
  return m;
}

// jagged rock wall / cliff mass along a rectangle footprint
export function cliff(w, x1, z1, x2, z2, y0, h, opts = {}) {
  const mat = opts.mat || 'rock';
  const r = rng(opts.seed || Math.floor(x1 * 13 + z1 * 7 + x2 * 3 + z2 * 5 + 99));
  const sx = Math.abs(x2 - x1), sz = Math.abs(z2 - z1);
  const xa = Math.min(x1, x2), xb = Math.max(x1, x2), za = Math.min(z1, z2), zb = Math.max(z1, z2);
  const wall = w.ext(x1, z1, x2, z2, y0, y0 + h, mat, { receive: true });
  const n = Math.max(2, Math.floor(Math.max(sx, sz) / 5));
  const v = new THREE.Vector3();
  let top = y0 + h;
  for (let i = 0; i < n; i++) {
    const t = (i + 0.5) / n; let px = x1 + sx * (t + (r() - 0.5) * 0.08), pz = z1 + sz * (t + (r() - 0.5) * 0.08);
    const geo = new THREE.DodecahedronGeometry(Math.min(sx, sz) * 0.55 + r() * 1.4, 0);
    const m = new THREE.Mesh(geo, getMat(mat));
    const py = y0 + h * (0.35 + r() * 0.75);
    let scX = 1 + r(), scY = 0.7 + r() * 0.8, scZ = 1 + r();
    m.rotation.set(r() * 3, r() * 3, r() * 3);
    // Keep every boulder inside the cliff's solid footprint so nothing visible sticks out to shoot through;
    // only the rocky crest may rise above the wall top, and the solid is extended up to that crest.
    m.scale.set(scX, scY, scZ); m.updateMatrix();
    const pos = geo.attributes.position; let ex = 0, ey = 0, ez = 0;
    for (let j = 0; j < pos.count; j++) {
      v.fromBufferAttribute(pos, j).applyMatrix4(m.matrix);
      ex = Math.max(ex, Math.abs(v.x)); ey = Math.max(ey, Math.abs(v.y)); ez = Math.max(ez, Math.abs(v.z));
    }
    const fit = Math.min(1, (sx / 2 - 0.05) / ex, (sz / 2 - 0.05) / ez);
    m.scale.set(scX * fit, scY * fit, scZ * fit); ex *= fit; ey *= fit; ez *= fit;
    px = Math.min(Math.max(px, xa + ex + 0.02), xb - ex - 0.02);
    pz = Math.min(Math.max(pz, za + ez + 0.02), zb - ez - 0.02);
    m.position.set(px, py, pz); m.castShadow = false; m.receiveShadow = true;
    w.root.add(m);
    top = Math.max(top, py + ey);
  }
  if (wall.userData.solid) wall.userData.solid.maxY = top;
}

export function mountains(w, list, mat = 'rock') {
  for (const [x, z, r, h] of list) {
    const m = new THREE.Mesh(new THREE.ConeGeometry(r, h, 7, 1), getMat(mat));
    m.position.set(x, h * 0.42 - 6, z); m.rotation.y = Math.random() * 3; m.receiveShadow = false; m.castShadow = false;
    w.root.add(m);
  }
}

// open wooden railing: top rail + mid rail + end posts (non-solid visual)
export function railing(w, x1, z1, x2, z2, y, mat = 'woodDark', h = 1.0) {
  const t = 0.07;
  w.ext(x1, z1, x2, z2, y + h - t, y + h, mat, { solid: false });
  w.ext(x1, z1, x2, z2, y + h * 0.5 - t / 2, y + h * 0.5 + t / 2, mat, { solid: false });
  w.ext(x1, z1, x1 + 0.1, z2, y, y + h, mat, { solid: false });
  w.ext(x2 - 0.1, z1, x2, z2, y, y + h, mat, { solid: false });
}

export function watchtower(w, x, z, y = 0, opts = {}) {
  const hgt = opts.h ?? 3.4, sz = opts.size ?? 3.2;
  const legMat = opts.mat || 'woodDark';
  for (const [dx, dz] of [[-1, -1], [1, -1], [-1, 1], [1, 1]]) {
    w.box(x + dx * (sz / 2 - 0.14), y, z + dz * (sz / 2 - 0.14), 0.26, hgt, 0.26, legMat, { tag: 'world' });
  }
  // cross braces (visual)
  w.ext(x - sz / 2, z - 0.05, x + sz / 2, z + 0.05, y + hgt * 0.45, y + hgt * 0.45 + 0.16, legMat, { solid: false, cast: false });
  // platform
  w.box(x, y + hgt, z, sz + 0.3, 0.24, sz + 0.3, opts.floorMat || 'woodDark');
  const py = y + hgt + 0.24;
  // railings
  const rh = 1.0;
  if (opts.rails !== false) {
    railing(w, x - sz / 2, z - sz / 2, x + sz / 2, z - sz / 2 + 0.1, py, legMat, rh);
    railing(w, x - sz / 2, z + sz / 2 - 0.1, x + sz / 2, z + sz / 2, py, legMat, rh);
    railing(w, x - sz / 2, z - sz / 2, x - sz / 2 + 0.1, z + sz / 2, py, legMat, rh);
    railing(w, x + sz / 2 - 0.1, z - sz / 2, x + sz / 2, z + sz / 2, py, legMat, rh);
  }
  // roof on posts
  for (const [dx, dz] of [[-1, -1], [1, -1], [-1, 1], [1, 1]]) w.box(x + dx * (sz / 2), py, z + dz * (sz / 2), 0.14, 2.1, 0.14, legMat, { solid: false });
  w.box(x, py + 2.1, z, sz + 0.7, 0.16, sz + 0.7, opts.roofMat || 'metalDark', { solid: false });
  if (opts.sandbags !== false) {
    w.box(x - sz / 2 + 0.35, py, z - sz / 2 + 0.35, 0.7, 0.6, 0.7, 'olive', { solid: false, receive: true });
    w.box(x + sz / 2 - 0.35, py, z + sz / 2 - 0.35, 0.7, 0.55, 0.7, 'olive', { solid: false, receive: true });
  }
  return py;
}

export function fence(w, x1, z1, x2, z2, y = 0, h = 2.6, opts = {}) {
  const alongX = Math.abs(x2 - x1) > Math.abs(z2 - z1);
  const cx = (x1 + x2) / 2, cz = (z1 + z2) / 2;
  const m = w.ext(Math.min(x1, x2), Math.min(z1, z2) - (alongX ? 0.03 : 0), Math.max(x1, x2) + (alongX ? 0 : 0.03), Math.max(z1, z2), y + 0.15, y + h, 'fence', { solid: false, cast: false, receive: false, tile: 1.5 });
  if (m.material) m.material = getMat('fence');
  // posts
  const len = alongX ? Math.abs(x2 - x1) : Math.abs(z2 - z1); const n = Math.max(1, Math.round(len / 3.2));
  for (let i = 0; i <= n; i++) {
    const t = i / n; const px = alongX ? Math.min(x1, x2) + len * t : cx, pz = alongX ? cz : Math.min(z1, z2) + len * t;
    w.box(px, y, pz, 0.09, h + 0.15, 0.09, getMat('metal'), { solid: false });
  }
  return m;
}

export function crateStack(w, x, z, y = 0, list = [[0, 0, 0], [1.15, 0, 0], [0.55, 1.1, 0]], opts = {}) {
  const out = [];
  list.forEach(([dx, dy, dz], i) => {
    if (list.length === 1) out.push(w.crate(x, z, y, opts));
    else out.push(w.crate(x + dx, z + dz, y + dy, opts));
  });
  return out;
}

export function lampPost(w, x, z, y = 0, opts = {}) {
  const h = opts.h ?? 4.2;
  w.box(x, y, z, 0.14, h, 0.14, 'metalDark', { solid: false });
  w.box(x, y + h, z, 0.55, 0.1, 0.32, 'metalDark', { solid: false });
  const l = w.lamp(x, y + h - 0.08, z, { intensity: opts.intensity ?? 14, dist: opts.dist ?? 13, color: opts.color ?? 0xffd9a0, fixture: 'none', lightY: y + h - 0.3 });
  return l;
}

export function snowFX(w, { count = 900, area = [64, 26, 64], center = [0, 0, 0], speed = 1.7, size = 0.17, wind = 0.7, color = 0xffffff, opacity = 0.85 } = {}) {
  const pos = new Float32Array(count * 3), sp = new Float32Array(count), ph = new Float32Array(count);
  const baseY = center[1] - 2;
  for (let i = 0; i < count; i++) {
    pos[i * 3] = center[0] + (Math.random() - 0.5) * area[0]; pos[i * 3 + 1] = baseY + Math.random() * area[1]; pos[i * 3 + 2] = center[2] + (Math.random() - 0.5) * area[2];
    sp[i] = speed * (0.6 + Math.random() * 0.9); ph[i] = Math.random() * 6.28;
  }
  const geo = new THREE.BufferGeometry(); geo.setAttribute('position', new THREE.BufferAttribute(pos, 3));
  const pts = new THREE.Points(geo, new THREE.PointsMaterial({ color, size, transparent: true, opacity, depthWrite: false, sizeAttenuation: true }));
  pts.frustumCulled = false; w.root.add(pts);
  w.onUpdate((dt, t) => {
    for (let i = 0; i < count; i++) {
      pos[i * 3 + 1] -= sp[i] * dt; pos[i * 3] += Math.sin(t * 0.8 + ph[i]) * wind * dt;
      if (pos[i * 3 + 1] < baseY) { pos[i * 3 + 1] = baseY + area[1]; pos[i * 3] = center[0] + (Math.random() - 0.5) * area[0]; pos[i * 3 + 2] = center[2] + (Math.random() - 0.5) * area[2]; }
    }
    geo.attributes.position.needsUpdate = true;
  });
  return pts;
}

export function rainFX(w, { count = 1100, area = [60, 24, 60], center = [0, 0, 0], speed = 24, size = 0.075, lightning = true, slant = 2.2 } = {}) {
  const pos = new Float32Array(count * 3), sp = new Float32Array(count);
  const baseY = center[1] - 2;
  for (let i = 0; i < count; i++) { pos[i * 3] = center[0] + (Math.random() - 0.5) * area[0]; pos[i * 3 + 1] = baseY + Math.random() * area[1]; pos[i * 3 + 2] = center[2] + (Math.random() - 0.5) * area[2]; sp[i] = speed * (0.75 + Math.random() * 0.5); }
  const geo = new THREE.BufferGeometry(); geo.setAttribute('position', new THREE.BufferAttribute(pos, 3));
  const pts = new THREE.Points(geo, new THREE.PointsMaterial({ color: 0xb9d2ea, size, transparent: true, opacity: 0.55, depthWrite: false, sizeAttenuation: true }));
  pts.frustumCulled = false; w.root.add(pts);
  let lt = 3 + Math.random() * 5, flash = 0;
  const hemi = w.hemi, sun = w.sun; const hi = hemi ? hemi.intensity : 1, si = sun ? sun.intensity : 2;
  w.onUpdate((dt, t) => {
    for (let i = 0; i < count; i++) {
      pos[i * 3 + 1] -= sp[i] * dt; pos[i * 3] += slant * dt;
      if (pos[i * 3 + 1] < baseY) { pos[i * 3 + 1] = baseY + area[1]; pos[i * 3] = center[0] + (Math.random() - 0.5) * area[0]; pos[i * 3 + 2] = center[2] + (Math.random() - 0.5) * area[2]; }
    }
    geo.attributes.position.needsUpdate = true;
    if (lightning) {
      lt -= dt;
      if (lt <= 0) { lt = 6 + Math.random() * 9; flash = 0.26; w.game.audio.sfx('explosion', { vol: 0.22, size: 1.6, delay: 0.7 + Math.random() * 0.5 }); }
      if (flash > 0) { flash -= dt; const k = Math.max(0, flash / 0.26) * (Math.random() > 0.35 ? 1 : 0.3); if (hemi) hemi.intensity = hi + k * 2.6; if (sun) sun.intensity = si + k * 1.5; }
      else { if (hemi) hemi.intensity = hi; if (sun) sun.intensity = si; }
    }
  });
  return pts;
}

// simple cargo truck; front faces +Z by default (ry rotates visual only)
export function truck(w, x, z, y = 0, opts = {}) {
  const len = opts.len ?? 6.4, wid = opts.wid ?? 2.4, bodyMat = opts.mat || 'green';
  const g = new THREE.Group(); g.position.set(x, y, z); if (opts.ry) g.rotation.y = opts.ry; w.root.add(g);
  // chamfered panels: pressed steel body (soft), slab roof lips (crisp), glass (sharp)
  const bx = (cx, cy, cz, sx, sy, sz, mat, ch = 0.04) => {
    const m = new THREE.Mesh(chamferBoxGeo(sx, sy, sz, Math.min(ch, Math.min(sx, sy, sz) * 0.3), Math.max(sx, sy, sz)), getMat(mat));
    m.position.set(cx, cy, cz); m.castShadow = true; m.receiveShadow = true; g.add(m); return m;
  };
  // cargo bed (rear half) and cab (front = +z)
  bx(0, 1.85, -len * 0.16, wid, 2.2, len * 0.62, bodyMat, 0.06);
  bx(0, 2.98, -len * 0.16, wid + 0.06, 0.14, len * 0.62 + 0.06, 'olive', 0.03);
  bx(0, 1.45, len * 0.3, wid - 0.2, 1.6, len * 0.26, bodyMat, 0.07);
  bx(0, 2.3, len * 0.3, wid - 0.18, 0.12, len * 0.26, bodyMat, 0.03);
  bx(0, 1.95, len * 0.44, wid - 0.36, 0.62, 0.06, 'ice', 0.012);
  bx(0, 0.72, 0, wid - 0.4, 0.3, len * 0.9, 'metalDark', 0.03);
  for (const zz of [-len * 0.34, -len * 0.06, len * 0.3]) for (const xx of [-wid / 2 + 0.08, wid / 2 - 0.08]) {
    const wh = new THREE.Mesh(new THREE.CylinderGeometry(0.52, 0.52, 0.34, 12), getMat('rubber')); wh.rotation.z = Math.PI / 2; wh.position.set(xx, 0.52, zz); wh.castShadow = true; g.add(wh);
  }
  bx(wid - 0.4, 0.18, len * 0.46, wid - 0.5, 0.26, 0.1, 'yellow', 0.03);
  if (opts.solid !== false) {
    const alongZ = !opts.ry || Math.abs(Math.sin(opts.ry)) < 0.5;
    const sx = alongZ ? wid : len, sz = alongZ ? len : wid;
    const s = { minX: x - sx / 2, maxX: x + sx / 2, minY: y, maxY: y + 3.0, minZ: z - sz / 2, maxZ: z + sz / 2, tag: 'world', enabled: true, mat: 'metal' };
    w.solids.push(s);
  }
  return g;
}

// light cone-ish glow sprite (cheap volumetric feel for lamps / windows)
export function glowSprite(w, x, y, z, size = 3, color = 'rgba(255,214,150,0.85)', opacity = 0.5) {
  const c = document.createElement('canvas'); c.width = c.height = 128; const ctx = c.getContext('2d');
  const g = ctx.createRadialGradient(64, 64, 2, 64, 64, 64); g.addColorStop(0, color); g.addColorStop(0.45, color.replace(/[\d.]+\)$/, '0.35)')); g.addColorStop(1, 'rgba(0,0,0,0)');
  ctx.fillStyle = g; ctx.fillRect(0, 0, 128, 128);
  const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace;
  const s = new THREE.Sprite(new THREE.SpriteMaterial({ map: t, transparent: true, opacity, depthWrite: false, blending: THREE.AdditiveBlending }));
  s.position.set(x, y, z); s.scale.setScalar(size); w.root.add(s); return s;
}

// mainframe / lab terminal block with glowing screen (faces +Z when ry = 0)
export function computer(w, x, z, y = 0, ry = 0, opts = {}) {
  const wd = opts.w ?? 1.5, h = opts.h ?? 2.0, dp = opts.d ?? 0.8;
  const alongZ = Math.abs(Math.sin(ry)) > 0.7;
  const cx = alongZ ? dp : wd, cz = alongZ ? wd : dp;
  w.box(x, y, z, cx, h, cz, opts.mat || 'panel', { ry: 0 });
  const g = new THREE.Group(); g.position.set(x, y, z); g.rotation.y = ry; w.root.add(g);
  const sc = new THREE.Mesh(new THREE.BoxGeometry(wd * 0.7, h * 0.3, 0.04), getMat('screen')); sc.position.set(0, h * 0.62, dp / 2 + 0.02); g.add(sc);
  const l1 = new THREE.Mesh(new THREE.BoxGeometry(0.12, 0.05, 0.04), getMat('lamp')); l1.position.set(-wd * 0.28, h * 0.34, dp / 2 + 0.02); g.add(l1);
  const l2 = new THREE.Mesh(new THREE.BoxGeometry(0.12, 0.05, 0.04), getMat('screen')); l2.position.set(wd * 0.18, h * 0.34, dp / 2 + 0.02); g.add(l2);
  return g;
}

// bound hostage that player frees with [F]; runs to escape point.
export function hostage(w, x, z, escape, opts = {}) {
  const e = w.game.spawnEnemy({ type: 'hostage', x, z, y: opts.y ?? 0, yaw: opts.yaw ?? 0, group: opts.group || 'none', ...opts });
  e.goal = escape;
  w.interact({
    pos: new THREE.Vector3(x, (opts.y ?? 0) + 1.0, z), radius: 2.3, hold: 0.4, prompt: 'Free hostage',
    enabled: () => e.alive && e.state === 'bound',
    use: (game) => { e.freeHostage(); game.audio.sfx('pickup'); game.hud.toast('Hostage freed — get clear', 'item'); game.onHostageFreed(e); },
  });
  return e;
}

// red blinking beacon for atmosphere
export function beacon(w, x, y, z, color = 0xff3b2a) {
  const m = new THREE.Mesh(chamferBoxGeo(0.22, 0.22, 0.22, 0.03, 0.22), new THREE.MeshBasicMaterial({ color }));
  m.position.set(x, y, z); w.root.add(m);
  const ph = Math.random() * 6; w.onUpdate((dt, t) => { m.visible = Math.sin(t * 2.6 + ph) > 0.15; });
  return m;
}
