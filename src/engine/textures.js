// Procedural texture + material library. No external art: everything is painted on canvases.
import * as THREE from 'three';

export function rng(seed) {
  let a = seed >>> 0;
  return function () {
    a |= 0; a = (a + 0x6D2B79F5) | 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

function fbmField(S, seed, octaves = 4, base = 4) {
  const out = new Float32Array(S * S);
  let amp = 1, tot = 0;
  for (let o = 0; o < octaves; o++) {
    const n = base << o;
    const g = new Float32Array(n * n);
    const r = rng(seed + o * 131);
    for (let i = 0; i < n * n; i++) g[i] = r();
    for (let y = 0; y < S; y++) {
      const fy = (y / S) * n, y0 = Math.floor(fy) % n, y1 = (y0 + 1) % n, ty = fy - Math.floor(fy);
      const sy = ty * ty * (3 - 2 * ty);
      for (let x = 0; x < S; x++) {
        const fx = (x / S) * n, x0 = Math.floor(fx) % n, x1 = (x0 + 1) % n, tx = fx - Math.floor(fx);
        const sx = tx * tx * (3 - 2 * tx);
        const v = (g[y0 * n + x0] * (1 - sx) + g[y0 * n + x1] * sx) * (1 - sy) +
                  (g[y1 * n + x0] * (1 - sx) + g[y1 * n + x1] * sx) * sy;
        out[y * S + x] += v * amp;
      }
    }
    tot += amp; amp *= 0.5;
  }
  for (let i = 0; i < out.length; i++) out[i] /= tot;
  return out;
}

function overlayField(ctx, S, field, strength = 1) {
  const tmp = document.createElement('canvas'); tmp.width = tmp.height = S;
  const tctx = tmp.getContext('2d');
  const id = tctx.createImageData(S, S);
  for (let i = 0; i < S * S; i++) {
    const v = Math.max(0, Math.min(255, 128 + (field[i] - 0.5) * 255 * strength));
    id.data[i * 4] = id.data[i * 4 + 1] = id.data[i * 4 + 2] = v;
    id.data[i * 4 + 3] = 255;
  }
  tctx.putImageData(id, 0, 0);
  ctx.save(); ctx.globalCompositeOperation = 'overlay'; ctx.drawImage(tmp, 0, 0); ctx.restore();
}

function grainField(S, seed, amt = 0.5) {
  const r = rng(seed), f = new Float32Array(S * S);
  for (let i = 0; i < f.length; i++) f[i] = 0.5 + (r() - 0.5) * amt;
  return f;
}

function speckle(ctx, S, seed, n, colors, minR = 0.5, maxR = 1.6) {
  const r = rng(seed);
  for (let i = 0; i < n; i++) {
    ctx.fillStyle = colors[Math.floor(r() * colors.length)];
    const rad = minR + r() * (maxR - minR);
    ctx.globalAlpha = 0.15 + r() * 0.45;
    ctx.beginPath(); ctx.arc(r() * S, r() * S, rad, 0, 6.283); ctx.fill();
  }
  ctx.globalAlpha = 1;
}

function cracks(ctx, S, seed, n, color = 'rgba(0,0,0,0.35)', width = 1) {
  const r = rng(seed);
  ctx.strokeStyle = color; ctx.lineWidth = width;
  for (let i = 0; i < n; i++) {
    let x = r() * S, y = r() * S, a = r() * 6.283;
    ctx.beginPath(); ctx.moveTo(x, y);
    const steps = 4 + Math.floor(r() * 7);
    for (let k = 0; k < steps; k++) {
      a += (r() - 0.5) * 1.3; const len = 4 + r() * 14;
      x += Math.cos(a) * len; y += Math.sin(a) * len; ctx.lineTo(x, y);
    }
    ctx.stroke();
  }
}

function streaks(ctx, S, seed, n, color, alpha = 0.18, wMax = 10) {
  const r = rng(seed);
  for (let i = 0; i < n; i++) {
    const x = r() * S, w = 1 + r() * wMax, h = S * (0.15 + r() * 0.6), y = r() * S * 0.25;
    const g = ctx.createLinearGradient(0, y, 0, y + h);
    g.addColorStop(0, color); g.addColorStop(1, 'rgba(0,0,0,0)');
    ctx.globalAlpha = alpha * (0.4 + r() * 0.8);
    ctx.fillStyle = g; ctx.fillRect(x, y, w, h);
  }
  ctx.globalAlpha = 1;
}

function panels(ctx, S, seed, n = 2, line = 'rgba(0,0,0,0.4)', hi = 'rgba(255,255,255,0.12)', jitter = 0) {
  const r = rng(seed);
  for (let i = 0; i < n; i++) {
    const p = Math.round((S * i) / n + (jitter ? (r() - 0.5) * jitter : 0)) + 0.5;
    ctx.fillStyle = line; ctx.fillRect(0, p, S, 1.5); ctx.fillRect(p, 0, 1.5, S);
    ctx.fillStyle = hi; ctx.fillRect(0, p + 1.5, S, 1); ctx.fillRect(p + 1.5, 0, 1, S);
  }
}

function rivets(ctx, S, step = 32, color = 'rgba(0,0,0,0.35)', hi = 'rgba(255,255,255,0.18)') {
  for (let y = step / 2; y < S; y += step) {
    for (let x = step / 2; x < S; x += step) {
      ctx.fillStyle = color; ctx.beginPath(); ctx.arc(x, y, 1.8, 0, 6.283); ctx.fill();
      ctx.fillStyle = hi; ctx.beginPath(); ctx.arc(x - 0.5, y - 0.5, 0.9, 0, 6.283); ctx.fill();
    }
  }
}

// ---------- draw functions ----------
const S = 256;
const D = {
  concrete(ctx, f) {
    ctx.fillStyle = '#8b9094'; ctx.fillRect(0, 0, S, S);
    overlayField(ctx, S, fbmField(S, 11, 4, 4), 0.55);
    overlayField(ctx, S, fbmField(S, 12, 3, 16), 0.35);
    streaks(ctx, S, 13, 7, 'rgba(40,45,48,0.85)', 0.3, 12);
    panels(ctx, S, 14, 2);
    cracks(ctx, S, 15, 4, 'rgba(20,22,25,0.35)', 1);
    speckle(ctx, S, 16, 260, ['#6c7276', '#9aa0a4', '#5b6064'], 0.4, 1.4);
  },
  concreteDark(ctx) {
    ctx.fillStyle = '#5d6368'; ctx.fillRect(0, 0, S, S);
    overlayField(ctx, S, fbmField(S, 21, 4, 4), 0.6);
    streaks(ctx, S, 22, 9, 'rgba(20,24,26,0.9)', 0.35, 10);
    panels(ctx, S, 23, 2);
    cracks(ctx, S, 24, 3);
    speckle(ctx, S, 25, 200, ['#464c50', '#727a80'], 0.4, 1.2);
  },
  concreteWhite(ctx) {
    ctx.fillStyle = '#c9ced2'; ctx.fillRect(0, 0, S, S);
    overlayField(ctx, S, fbmField(S, 31, 4, 4), 0.4);
    streaks(ctx, S, 32, 5, 'rgba(90,100,105,0.8)', 0.25, 8);
    panels(ctx, S, 33, 2, 'rgba(60,70,75,0.35)', 'rgba(255,255,255,0.3)');
    speckle(ctx, S, 34, 160, ['#b4bbc0', '#dde2e6'], 0.4, 1.2);
  },
  snow(ctx) {
    ctx.fillStyle = '#e9f0f8'; ctx.fillRect(0, 0, S, S);
    const f = fbmField(S, 41, 4, 4);
    const tmp = document.createElement('canvas'); tmp.width = tmp.height = S; const tc = tmp.getContext('2d');
    const id = tc.createImageData(S, S);
    for (let i = 0; i < S * S; i++) { const v = f[i]; id.data[i * 4] = 225 + v * 22; id.data[i * 4 + 1] = 233 + v * 20; id.data[i * 4 + 2] = 246; id.data[i * 4 + 3] = 255; }
    tc.putImageData(id, 0, 0); ctx.drawImage(tmp, 0, 0);
    const r = rng(42);
    for (let i = 0; i < 420; i++) { ctx.fillStyle = r() > 0.5 ? 'rgba(255,255,255,0.9)' : 'rgba(165,190,220,0.35)'; ctx.fillRect(r() * S, r() * S, 1.3, 1.3); }
    cracks(ctx, S, 43, 3, 'rgba(150,175,205,0.35)', 1);
  },
  ice(ctx) {
    ctx.fillStyle = '#a9d0e4'; ctx.fillRect(0, 0, S, S);
    overlayField(ctx, S, fbmField(S, 51, 4, 3), 0.5);
    cracks(ctx, S, 52, 12, 'rgba(255,255,255,0.45)', 1.2);
    cracks(ctx, S, 53, 8, 'rgba(40,90,120,0.35)', 1);
  },
  asphalt(ctx) {
    ctx.fillStyle = '#3c4045'; ctx.fillRect(0, 0, S, S);
    overlayField(ctx, S, fbmField(S, 61, 3, 4), 0.45);
    speckle(ctx, S, 62, 900, ['#2a2d31', '#565b61', '#494e53'], 0.4, 1.2);
    cracks(ctx, S, 63, 3, 'rgba(10,10,12,0.45)', 1);
  },
  runway(ctx) {
    ctx.fillStyle = '#3e4348'; ctx.fillRect(0, 0, S, S);
    overlayField(ctx, S, fbmField(S, 71, 3, 4), 0.5);
    speckle(ctx, S, 72, 700, ['#2c3034', '#565c62'], 0.4, 1.3);
    streaks(ctx, S, 73, 5, 'rgba(15,18,20,0.8)', 0.35, 22);
  },
  metal(ctx) {
    ctx.fillStyle = '#808990'; ctx.fillRect(0, 0, S, S);
    const r = rng(81); ctx.globalAlpha = 0.12;
    for (let i = 0; i < 160; i++) { ctx.fillStyle = r() > 0.5 ? '#ffffff' : '#30373c'; ctx.fillRect(0, r() * S, S, 1 + r() * 1.5); }
    ctx.globalAlpha = 1;
    overlayField(ctx, S, fbmField(S, 82, 3, 4), 0.3);
    panels(ctx, S, 83, 2, 'rgba(20,25,28,0.45)', 'rgba(255,255,255,0.2)');
    rivets(ctx, S, 32);
    streaks(ctx, S, 84, 3, 'rgba(70,45,25,0.6)', 0.22, 5);
  },
  metalDark(ctx) {
    ctx.fillStyle = '#3a4147'; ctx.fillRect(0, 0, S, S);
    const r = rng(91); ctx.globalAlpha = 0.13;
    for (let i = 0; i < 140; i++) { ctx.fillStyle = r() > 0.5 ? '#9fb0bb' : '#101417'; ctx.fillRect(0, r() * S, S, 1 + r() * 1.5); }
    ctx.globalAlpha = 1;
    overlayField(ctx, S, fbmField(S, 92, 3, 4), 0.35);
    panels(ctx, S, 93, 2, 'rgba(5,8,10,0.55)', 'rgba(160,180,190,0.12)');
    rivets(ctx, S, 32, 'rgba(0,0,0,0.5)', 'rgba(160,180,190,0.22)');
  },
  rust(ctx) {
    ctx.fillStyle = '#6f4a2c'; ctx.fillRect(0, 0, S, S);
    overlayField(ctx, S, fbmField(S, 101, 4, 4), 0.8);
    speckle(ctx, S, 102, 300, ['#3b2a1c', '#9a5e2c', '#5a3a22', '#b0723a'], 0.6, 3);
    rivets(ctx, S, 32, 'rgba(20,10,5,0.5)', 'rgba(230,170,110,0.2)');
  },
  redMetal(ctx) {
    ctx.fillStyle = '#9a2a22'; ctx.fillRect(0, 0, S, S);
    overlayField(ctx, S, fbmField(S, 111, 4, 4), 0.45);
    panels(ctx, S, 112, 2, 'rgba(40,8,6,0.5)', 'rgba(255,190,170,0.16)');
    speckle(ctx, S, 113, 90, ['#5b3928', '#c8c2b8', '#6d1c17'], 0.6, 2.2);
    streaks(ctx, S, 114, 4, 'rgba(60,25,10,0.8)', 0.3, 6);
  },
  wood(ctx) {
    const r = rng(121);
    ctx.fillStyle = '#8a5d36'; ctx.fillRect(0, 0, S, S);
    for (let x = 0; x < S; x += 32) {
      ctx.fillStyle = `rgba(${60 + r() * 40},${36 + r() * 24},${16 + r() * 12},0.35)`; ctx.fillRect(x, 0, 32, S);
      ctx.fillStyle = 'rgba(25,14,6,0.75)'; ctx.fillRect(x, 0, 2, S);
      ctx.fillStyle = 'rgba(255,220,170,0.14)'; ctx.fillRect(x + 2, 0, 1.5, S);
    }
    ctx.globalAlpha = 0.25;
    for (let i = 0; i < 90; i++) { ctx.strokeStyle = r() > 0.5 ? '#4a2c14' : '#b07c48'; ctx.lineWidth = 1; const x = r() * S; ctx.beginPath(); ctx.moveTo(x, 0); ctx.bezierCurveTo(x + (r() - 0.5) * 14, S * 0.3, x + (r() - 0.5) * 14, S * 0.6, x + (r() - 0.5) * 10, S); ctx.stroke(); }
    ctx.globalAlpha = 1;
    overlayField(ctx, S, fbmField(S, 122, 3, 8), 0.3);
  },
  woodDark(ctx) {
    D.wood(ctx); ctx.fillStyle = 'rgba(20,12,8,0.35)'; ctx.fillRect(0, 0, S, S);
  },
  crate(ctx) {
    D.wood(ctx);
    ctx.strokeStyle = 'rgba(40,24,10,0.85)'; ctx.lineWidth = 14; ctx.strokeRect(7, 7, S - 14, S - 14);
    ctx.strokeStyle = 'rgba(190,140,85,0.35)'; ctx.lineWidth = 3; ctx.strokeRect(16, 16, S - 32, S - 32);
    ctx.strokeStyle = 'rgba(40,24,10,0.55)'; ctx.lineWidth = 12; ctx.beginPath(); ctx.moveTo(18, 18); ctx.lineTo(S - 18, S - 18); ctx.stroke();
    ctx.fillStyle = 'rgba(28,20,12,0.75)'; ctx.font = 'bold 30px sans-serif'; ctx.textAlign = 'center'; ctx.fillText('FRAGILE', S / 2 + 22, S / 2 - 22);
    ctx.font = 'bold 18px sans-serif'; ctx.fillText('↑ THIS WAY ↑', S / 2 - 30, S / 2 + 40);
    rivets(ctx, S, 30, 'rgba(25,15,8,0.5)', 'rgba(255,220,170,0.2)');
  },
  sand(ctx) {
    ctx.fillStyle = '#cdb98c'; ctx.fillRect(0, 0, S, S);
    overlayField(ctx, S, fbmField(S, 136, 4, 5), 0.4);
    speckle(ctx, S, 137, 900, ['#b7a172', '#e0d0a8', '#a48e62', '#d8c69a'], 0.45, 1.3);
    const r = rng(138); ctx.globalAlpha = 0.16;
    for (let i = 0; i < 10; i++) { ctx.fillStyle = r() > 0.5 ? '#f0e4c2' : '#8f7a52'; ctx.fillRect(0, r() * S, S, 2 + r() * 4); }
    ctx.globalAlpha = 1;
  },
  stone(ctx) {
    ctx.fillStyle = '#7f8378'; ctx.fillRect(0, 0, S, S);
    overlayField(ctx, S, fbmField(S, 139, 4, 4), 0.55);
    const rows = 6, rh = S / rows;
    for (let ry = 0; ry < rows; ry++) {
      ctx.fillStyle = 'rgba(20,24,18,0.55)'; ctx.fillRect(0, ry * rh, S, 3);
      const off = (ry % 2) * (S / 6);
      for (let cx = 0; cx < 3; cx++) ctx.fillRect(off + cx * (S / 3) - 2, ry * rh, 3, rh);
    }
    speckle(ctx, S, 140, 220, ['#5f6a58', '#6f8058', '#8d9184', '#4c5747'], 0.5, 2.6);
    cracks(ctx, S, 141, 5, 'rgba(18,22,16,0.4)', 1.1);
  },
  rock(ctx) {
    ctx.fillStyle = '#6a6e71'; ctx.fillRect(0, 0, S, S);
    overlayField(ctx, S, fbmField(S, 131, 5, 3), 0.75);
    cracks(ctx, S, 132, 10, 'rgba(20,22,24,0.45)', 1.4);
    speckle(ctx, S, 133, 200, ['#53575a', '#878b8e', '#3e4245'], 0.6, 2.4);
    const r = rng(134); ctx.globalAlpha = 0.18;
    for (let i = 0; i < 8; i++) { ctx.fillStyle = r() > 0.5 ? '#a0a4a8' : '#3a3e41'; ctx.fillRect(0, r() * S, S, 2 + r() * 5); }
    ctx.globalAlpha = 1;
  },
  grass(ctx) {
    ctx.fillStyle = '#4b5638'; ctx.fillRect(0, 0, S, S);
    overlayField(ctx, S, fbmField(S, 141, 4, 4), 0.6);
    speckle(ctx, S, 142, 900, ['#39452a', '#61704a', '#7c7f52', '#2c3622'], 0.5, 1.6);
  },
  jungle(ctx) {
    ctx.fillStyle = '#2e4630'; ctx.fillRect(0, 0, S, S);
    overlayField(ctx, S, fbmField(S, 151, 5, 4), 0.75);
    speckle(ctx, S, 152, 700, ['#1f3322', '#45683e', '#587a48', '#6b8a52', '#243b27'], 0.6, 2.6);
    streaks(ctx, S, 153, 5, 'rgba(10,20,10,0.8)', 0.3, 12);
  },
  tile(ctx) {
    for (let y = 0; y < 4; y++) for (let x = 0; x < 4; x++) { ctx.fillStyle = (x + y) % 2 ? '#cfd6d4' : '#7d918f'; ctx.fillRect(x * S / 4, y * S / 4, S / 4, S / 4); }
    overlayField(ctx, S, fbmField(S, 161, 4, 4), 0.35);
    ctx.strokeStyle = 'rgba(40,50,50,0.55)'; ctx.lineWidth = 2;
    for (let i = 0; i <= 4; i++) { ctx.beginPath(); ctx.moveTo(i * S / 4, 0); ctx.lineTo(i * S / 4, S); ctx.stroke(); ctx.beginPath(); ctx.moveTo(0, i * S / 4); ctx.lineTo(S, i * S / 4); ctx.stroke(); }
    cracks(ctx, S, 162, 3, 'rgba(30,40,40,0.3)');
  },
  labFloor(ctx) {
    ctx.fillStyle = '#9aa7a4'; ctx.fillRect(0, 0, S, S);
    overlayField(ctx, S, fbmField(S, 171, 4, 4), 0.35);
    panels(ctx, S, 172, 2, 'rgba(45,60,58,0.45)', 'rgba(255,255,255,0.25)');
    const r = rng(173); ctx.globalAlpha = 0.12;
    for (let i = 0; i < 40; i++) { ctx.fillStyle = '#ffffff'; ctx.fillRect(r() * S, r() * S, 10 + r() * 30, 1.2); }
    ctx.globalAlpha = 1;
  },
  carpet(ctx) {
    ctx.fillStyle = '#5b2428'; ctx.fillRect(0, 0, S, S);
    overlayField(ctx, S, fbmField(S, 181, 3, 16), 0.5);
    overlayField(ctx, S, fbmField(S, 182, 3, 4), 0.25);
  },
  brick(ctx) {
    ctx.fillStyle = '#4a4038'; ctx.fillRect(0, 0, S, S);
    const r = rng(191);
    for (let y = 0; y < 8; y++) for (let x = -1; x < 5; x++) {
      const ox = (y % 2) * 32; const shade = 0.8 + r() * 0.4;
      ctx.fillStyle = `rgb(${Math.round(120 * shade)},${Math.round(72 * shade)},${Math.round(58 * shade)})`;
      ctx.fillRect(x * 64 + ox + 2, y * 32 + 2, 60, 28);
    }
    overlayField(ctx, S, fbmField(S, 192, 4, 4), 0.4);
  },
  hazard(ctx) {
    ctx.fillStyle = '#d9a51f'; ctx.fillRect(0, 0, S, S);
    ctx.fillStyle = '#1b1b1d';
    for (let i = -S; i < S * 2; i += 64) { ctx.beginPath(); ctx.moveTo(i, 0); ctx.lineTo(i + 32, 0); ctx.lineTo(i + 32 + S, S); ctx.lineTo(i + S, S); ctx.closePath(); ctx.fill(); }
    overlayField(ctx, S, fbmField(S, 201, 3, 8), 0.45);
    streaks(ctx, S, 202, 6, 'rgba(30,25,15,0.85)', 0.35, 8);
  },
  fence(ctx) {
    ctx.clearRect(0, 0, S, S);
    ctx.strokeStyle = 'rgba(150,160,165,0.95)'; ctx.lineWidth = 2.2;
    const step = 32;
    for (let i = -S; i < S * 2; i += step) {
      ctx.beginPath(); ctx.moveTo(i, 0); ctx.lineTo(i + S, S); ctx.stroke();
      ctx.beginPath(); ctx.moveTo(i, 0); ctx.lineTo(i - S, S); ctx.stroke();
    }
    ctx.strokeStyle = 'rgba(60,68,72,0.9)'; ctx.lineWidth = 5; ctx.beginPath(); ctx.moveTo(0, 3); ctx.lineTo(S, 3); ctx.stroke();
  },
  hull(ctx) {
    ctx.fillStyle = '#5e6f7d'; ctx.fillRect(0, 0, S, S);
    overlayField(ctx, S, fbmField(S, 211, 4, 4), 0.42);
    panels(ctx, S, 212, 2, 'rgba(18,26,32,0.6)', 'rgba(210,230,240,0.18)');
    rivets(ctx, S, 32, 'rgba(8,14,18,0.55)', 'rgba(200,225,235,0.2)');
    streaks(ctx, S, 213, 9, 'rgba(85,45,22,0.9)', 0.32, 7);
  },
  deck(ctx) {
    ctx.fillStyle = '#3f4a52'; ctx.fillRect(0, 0, S, S);
    overlayField(ctx, S, fbmField(S, 221, 3, 8), 0.4);
    ctx.strokeStyle = 'rgba(15,20,24,0.45)'; ctx.lineWidth = 2;
    for (let i = -S; i < S * 2; i += 16) { ctx.beginPath(); ctx.moveTo(i, 0); ctx.lineTo(i + S, S); ctx.stroke(); ctx.beginPath(); ctx.moveTo(i + S, 0); ctx.lineTo(i, S); ctx.stroke(); }
    panels(ctx, S, 222, 1, 'rgba(8,12,14,0.7)', 'rgba(200,220,230,0.14)');
    streaks(ctx, S, 223, 5, 'rgba(80,45,25,0.8)', 0.3, 6);
  },
  panel(ctx) {
    ctx.fillStyle = '#2c3a47'; ctx.fillRect(0, 0, S, S);
    overlayField(ctx, S, fbmField(S, 231, 4, 4), 0.3);
    ctx.strokeStyle = 'rgba(10,16,22,0.8)'; ctx.lineWidth = 3;
    ctx.strokeRect(6, 6, S - 12, S - 12); ctx.strokeRect(6, S / 2 - 2, S - 12, 1);
    ctx.fillStyle = 'rgba(120,200,230,0.55)';
    const r = rng(232);
    for (let i = 0; i < 5; i++) { ctx.fillStyle = r() > 0.4 ? 'rgba(120,210,235,0.7)' : 'rgba(240,170,60,0.75)'; ctx.fillRect(24 + i * 22, S / 2 + 24, 10, 6); }
    ctx.fillStyle = 'rgba(230,240,245,0.55)'; ctx.fillRect(24, 30, 70, 5); ctx.fillRect(24, 44, 44, 4);
  },
  screen(ctx) {
    ctx.fillStyle = '#06180f'; ctx.fillRect(0, 0, S, S);
    const r = rng(241);
    ctx.fillStyle = 'rgba(70,255,150,0.85)';
    for (let y = 18; y < S - 10; y += 14) { const w = 30 + r() * (S - 80); ctx.fillRect(14, y, w, 5); }
    ctx.fillStyle = 'rgba(70,255,150,0.25)';
    for (let y = 0; y < S; y += 4) ctx.fillRect(0, y, S, 1.5);
    ctx.strokeStyle = 'rgba(70,255,150,0.9)'; ctx.lineWidth = 4; ctx.strokeRect(4, 4, S - 8, S - 8);
  },
  lamp(ctx) { ctx.fillStyle = '#fff6dc'; ctx.fillRect(0, 0, S, S); },
};

const DEFS = {
  concrete: { draw: D.concrete, scale: 2.4 },
  concreteDark: { draw: D.concreteDark, scale: 2.4 },
  concreteWhite: { draw: D.concreteWhite, scale: 2.4 },
  snow: { draw: D.snow, scale: 3.2 },
  ice: { draw: D.ice, scale: 3.5, rough: 0.25, metal: 0.1 },
  asphalt: { draw: D.asphalt, scale: 2.2 },
  runway: { draw: D.runway, scale: 4 },
  metal: { draw: D.metal, scale: 1.8, rough: 0.45, metal: 0.65 },
  metalDark: { draw: D.metalDark, scale: 1.8, rough: 0.5, metal: 0.6 },
  rust: { draw: D.rust, scale: 2, rough: 0.8, metal: 0.3 },
  redMetal: { draw: D.redMetal, scale: 1.8, rough: 0.45, metal: 0.4 },
  wood: { draw: D.wood, scale: 1.6 },
  woodDark: { draw: D.woodDark, scale: 1.6 },
  crate: { draw: D.crate, scale: 1.2 },
  rock: { draw: D.rock, scale: 4.5 },
  grass: { draw: D.grass, scale: 3 },
  jungle: { draw: D.jungle, scale: 3.2 },
  tile: { draw: D.tile, scale: 2.4, rough: 0.35, metal: 0.05 },
  labFloor: { draw: D.labFloor, scale: 2.4, rough: 0.4, metal: 0.05 },
  carpet: { draw: D.carpet, scale: 1.6 },
  brick: { draw: D.brick, scale: 2.4 },
  sand: { draw: D.sand, scale: 3.2, rough: 0.9 },
  stone: { draw: D.stone, scale: 2.8, rough: 0.82 },
  hazard: { draw: D.hazard, scale: 1.2 },
  fence: { draw: D.fence, scale: 1.6, alpha: true, side: 2, rough: 0.6, metal: 0.4 },
  hull: { draw: D.hull, scale: 2.4, rough: 0.5, metal: 0.5 },
  deck: { draw: D.deck, scale: 2.4, rough: 0.55, metal: 0.5 },
  panel: { draw: D.panel, scale: 2, rough: 0.5, metal: 0.35 },
  screen: { draw: D.screen, scale: 1, emissive: 0x2ad67a, emissiveIntensity: 0.9, rough: 0.4 },
  lamp: { draw: D.lamp, scale: 1, emissive: 0xfff0cc, emissiveIntensity: 1.6, rough: 0.5 },
  glass: { flat: 0xbfe4f2, rough: 0.05, metal: 0.1, transparent: true, opacity: 0.24, side: 2 },
  water: { flat: 0x16394a, rough: 0.08, metal: 0.35, transparent: true, opacity: 0.93 },
  black: { flat: 0x101214, rough: 0.9 },
  white: { flat: 0xe8ebee, rough: 0.8 },
  olive: { flat: 0x4e5638, rough: 0.85 },
  navy: { flat: 0x1c2738, rough: 0.8 },
  skin: { flat: 0xc79a7a, rough: 0.8 },
  glove: { flat: 0x191c20, rough: 0.8 },
  gold: { flat: 0xd6a83c, rough: 0.28, metal: 0.9 },
  alarmRed: { flat: 0xb51f18, rough: 0.4, emissive: 0xa0120c, emissiveIntensity: 0.7 },
  green: { flat: 0x2d6b3c, rough: 0.7, metal: 0.2 },
  blue: { flat: 0x274a7a, rough: 0.7, metal: 0.2 },
  yellow: { flat: 0xd7a624, rough: 0.55 },
  darkGreen: { flat: 0x1e2a24, rough: 0.9 },
  rubber: { flat: 0x15171a, rough: 0.95 },
};

const texCache = new Map();
const matCache = new Map();

export function getTexture(name) {
  if (texCache.has(name)) return texCache.get(name);
  const def = DEFS[name];
  if (!def || def.flat !== undefined) return null;
  const c = document.createElement('canvas'); c.width = c.height = S;
  const ctx = c.getContext('2d');
  def.draw(ctx, S);
  const tex = new THREE.CanvasTexture(c);
  tex.wrapS = tex.wrapT = THREE.RepeatWrapping;
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.anisotropy = 4;
  texCache.set(name, tex);
  return tex;
}

export function getMat(name) {
  if (matCache.has(name)) return matCache.get(name);
  const def = DEFS[name] || DEFS.concrete;
  let mat;
  if (def.flat !== undefined) {
    mat = new THREE.MeshStandardMaterial({
      color: def.flat, roughness: def.rough ?? 0.8, metalness: def.metal ?? 0.05,
      transparent: !!def.transparent, opacity: def.opacity ?? 1,
      emissive: def.emissive ?? 0x000000, emissiveIntensity: def.emissiveIntensity ?? 0,
      side: def.side === 2 ? THREE.DoubleSide : THREE.FrontSide,
    });
  } else {
    const tex = getTexture(name);
    mat = new THREE.MeshStandardMaterial({
      map: tex, color: 0xffffff, roughness: def.rough ?? 0.86, metalness: def.metal ?? 0.02,
      transparent: !!def.transparent, opacity: def.opacity ?? 1,
      emissive: def.emissive ?? 0x000000, emissiveIntensity: def.emissiveIntensity ?? 0,
      alphaTest: def.alpha ? 0.35 : 0,
      side: def.side === 2 ? THREE.DoubleSide : THREE.FrontSide,
    });
  }
  mat.name = name;
  mat.userData.shared = true;
  matCache.set(name, mat);
  return mat;
}

export function matColor(color, opts = {}) {
  return new THREE.MeshStandardMaterial({ color, roughness: opts.rough ?? 0.85, metalness: opts.metal ?? 0.05, ...opts });
}

export function texScale(name) { return DEFS[name]?.scale ?? 2; }

// Canvas texture with custom text / artwork (signs, decals, objective markers)
export function textTexture(text, opts = {}) {
  const w = opts.w || 512, h = opts.h || 160;
  const c = document.createElement('canvas'); c.width = w; c.height = h;
  const ctx = c.getContext('2d');
  ctx.fillStyle = opts.bg || '#d8d2c0'; ctx.fillRect(0, 0, w, h);
  if (opts.border) { ctx.strokeStyle = opts.border; ctx.lineWidth = opts.borderW || 8; ctx.strokeRect(6, 6, w - 12, h - 12); }
  if (opts.stripe) { ctx.fillStyle = opts.stripe; ctx.fillRect(0, 0, w, h * (opts.stripeH || 0.18)); }
  ctx.fillStyle = opts.fg || '#181818';
  const fontOf = (sz) => `${opts.weight || 700} ${sz}px ${opts.font || '"Barlow Semi Condensed", "Arial Narrow", sans-serif'}`;
  const lines = String(text).split('\n');
  let size = opts.size || Math.floor(h * 0.5);
  ctx.font = fontOf(size);
  const maxW = Math.max(1, ...lines.map((ln) => ctx.measureText(ln).width));
  if (maxW > w * 0.9) { size = Math.max(10, Math.floor(size * (w * 0.9) / maxW)); ctx.font = fontOf(size); }
  ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
  const lh = size * 1.05;
  lines.forEach((ln, i) => ctx.fillText(ln, w / 2, h / 2 + (i - (lines.length - 1) / 2) * lh + (opts.dy || 0)));
  // weathering
  overlayField(ctx, S, grainField(S, 7, 0.5), 0.35);
  const tex = new THREE.CanvasTexture(c);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.anisotropy = 4;
  return tex;
}

export function hazardTapeTexture() { return getTexture('hazard'); }
