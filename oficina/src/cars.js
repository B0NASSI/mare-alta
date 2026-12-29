// Carros do Mecânica Real. Tudo procedural: casca por seções, recortes por polígono, frisos projetados na lataria.
import * as THREE from 'three';
import { mergeVertices } from 'three/addons/utils/BufferGeometryUtils.js';
import { VEIC1, INFO1 } from './pesados1.js';
import { VEIC3, INFO3 } from './fiats.js';
import { VEIC4, INFO4 } from './gms.js';
import { VEIC2, INFO2 } from './pesados2.js';
import { VEIC5, INFO5 } from './fnms.js';
import { VEIC6, INFO6 } from './scanias.js';

const V3 = THREE.Vector3, { sin, cos, PI, abs, min, max, hypot, sqrt } = Math;
const clamp = (x, a, b) => x < a ? a : x > b ? b : x;
const lerp = (a, b, t) => a + (b - a) * t;
const smooth = (a, b, x) => { const t = clamp((x - a) / (b - a), 0, 1); return t * t * (3 - 2 * t); };

// Interpolação cúbica monotônica
function pf(pts) {
  if (typeof pts === 'number') return () => pts;
  const p = pts.slice().sort((a, b) => a[0] - b[0]), n = p.length, d = [], m = [];
  for (let i = 0; i < n - 1; i++) d[i] = (p[i + 1][1] - p[i][1]) / (p[i + 1][0] - p[i][0]);
  m[0] = d[0]; m[n - 1] = d[n - 2];
  for (let i = 1; i < n - 1; i++) {
    if (d[i - 1] * d[i] <= 0) m[i] = 0;
    else { const h0 = p[i][0] - p[i - 1][0], h1 = p[i + 1][0] - p[i][0], w1 = 2 * h1 + h0, w2 = h1 + 2 * h0; m[i] = (w1 + w2) / (w1 / d[i - 1] + w2 / d[i]); }
  }
  const f = x => {
    if (x <= p[0][0]) return p[0][1]; if (x >= p[n - 1][0]) return p[n - 1][1];
    let i = 0; while (x > p[i + 1][0]) i++;
    const h = p[i + 1][0] - p[i][0], t = (x - p[i][0]) / h, t2 = t * t, t3 = t2 * t;
    return (2 * t3 - 3 * t2 + 1) * p[i][1] + (t3 - 2 * t2 + t) * h * m[i] + (-2 * t3 + 3 * t2) * p[i + 1][1] + (t3 - t2) * h * m[i + 1];
  };
  f.k = p.map(q => q[0]); return f;
}
// Polígono com cantos arredondados. pts: [a,b,raio?]
function rpoly(pts, r0 = .03, seg = 4) {
  const o = [], n = pts.length;
  for (let i = 0; i < n; i++) {
    const p = pts[i], a = pts[(i + n - 1) % n], b = pts[(i + 1) % n], r = p[2] ?? r0;
    const la = hypot(a[0] - p[0], a[1] - p[1]), lb = hypot(b[0] - p[0], b[1] - p[1]);
    const ra = min(r, la * .49), rb = min(r, lb * .49);
    if (r < .001) { o.push([p[0], p[1]]); continue; }
    const A = [p[0] + (a[0] - p[0]) * ra / la, p[1] + (a[1] - p[1]) * ra / la], B = [p[0] + (b[0] - p[0]) * rb / lb, p[1] + (b[1] - p[1]) * rb / lb];
    for (let k = 0; k <= seg; k++) { const t = k / seg, u = 1 - t; o.push([u * u * A[0] + 2 * u * t * p[0] + t * t * B[0], u * u * A[1] + 2 * u * t * p[1] + t * t * B[1]]); }
  }
  return o;
}
const circ = (a, b, r, n = 24, ry = r) => Array.from({ length: n }, (_, i) => [a + r * cos(i / n * 2 * PI), b + ry * sin(i / n * 2 * PI)]);
function crv(p, k = 4) { const o = []; for (let i = 0; i < p.length - 1; i++) { const a = p[max(0, i - 1)], b = p[i], c = p[i + 1], d = p[min(p.length - 1, i + 2)]; for (let j = 0; j < k; j++) { const t = j / k, t2 = t * t, t3 = t2 * t; o.push([0, 1].map(q => .5 * (2 * b[q] + (c[q] - a[q]) * t + (2 * a[q] - 5 * b[q] + 4 * c[q] - d[q]) * t2 + (3 * b[q] - a[q] - 3 * c[q] + d[q]) * t3))); } } o.push(p[p.length - 1]); return o; }
const openS = p => [...mz(p).reverse(), ...p.slice(1)]; // meio traçado que começa no eixo -> traçado aberto inteiro
const mz = p => p.map(q => [-q[0], q[1], q[2]]);
function area2(p) { let s = 0; for (let i = 0; i < p.length; i++) { const a = p[i], b = p[(i + 1) % p.length]; s += a[0] * b[1] - a[1] * b[0]; } return s; }
function grow(poly, d) { // desloca polígono convexo para fora
  const s = area2(poly) > 0 ? 1 : -1, n = poly.length, q = poly.filter((p, i) => { const b = poly[(i + 1) % n]; return hypot(p[0] - b[0], p[1] - b[1]) > 1e-4; }), m = q.length;
  return q.map((p, i) => {
    const a = q[(i + m - 1) % m], b = q[(i + 1) % m];
    let n1 = [p[1] - a[1], a[0] - p[0]], n2 = [b[1] - p[1], p[0] - b[0]]; const l1 = hypot(...n1), l2 = hypot(...n2);
    n1 = [n1[0] / l1, n1[1] / l1]; n2 = [n2[0] / l2, n2[1] / l2];
    const k = d * s / max(.5, 1 + n1[0] * n2[0] + n1[1] * n2[1]); return [p[0] + (n1[0] + n2[0]) * k, p[1] + (n1[1] + n2[1]) * k];
  });
}

/* ---------- Construtor ---------- */
const AX = { x: [2, 1, 0], z: [0, 1, 2], y: [0, 2, 1] }; // plano (a,b) e eixo de projeção
class B {
  constructor() { this.tri = []; this.charts = []; this.bk = {}; this.bins = {}; this.dec = []; this.solid = []; }
  // Malha em grade na lataria, com carta uv própria (em metros)
  grid(P, zone, us, vs, proj = true) {
    const nu = P.length, nv = P[0].length;
    if (!us) { us = [0]; for (let i = 1; i < nu; i++) { let s = 0; for (let j = 0; j < nv; j++) s += dist(P[i][j], P[i - 1][j]); us.push(us[i - 1] + max(1e-4, s / nv)); } }
    if (!vs) { vs = [0]; for (let j = 1; j < nv; j++) { let s = 0; for (let i = 0; i < nu; i++) s += dist(P[i][j], P[i][j - 1]); vs.push(vs[j - 1] + max(1e-4, s / nu)); } }
    const ch = { w: us[nu - 1], h: vs[nv - 1] }; this.charts.push(ch);
    let vote = 0; const T = [];
    let c = [0, 0, 0]; for (const r of P) for (const p of r) for (let k = 0; k < 3; k++) c[k] += p[k] / (nu * nv);
    const add = (a, b, d) => {
      const pa = P[a[0]][a[1]], pb = P[b[0]][b[1]], pd = P[d[0]][d[1]], n = cross(pa, pb, pd), l = hypot(...n);
      if (l < 1e-9) return;
      T.push({ v: [a, b, d].map(q => ({ p: P[q[0]][q[1]], uv: [us[q[0]], vs[q[1]]] })), n, l, ch, mat: 'paint', zone, proj });
    };
    for (let i = 0; i < nu - 1; i++) for (let j = 0; j < nv - 1; j++) {
      if ((i + j) & 1 && zone !== 'side') { add([i, j], [i + 1, j], [i + 1, j + 1]); add([i, j], [i + 1, j + 1], [i, j + 1]); }
      else { add([i, j], [i + 1, j], [i, j + 1]); add([i + 1, j], [i + 1, j + 1], [i, j + 1]); }
    }
    for (const t of T) vote += (t.n[0] * (t.v[0].p[0] - c[0] * .9) + t.n[1] * (t.v[0].p[1] - c[1] * .92) + t.n[2] * t.v[0].p[2]);
    if (this.voteFn) vote = this.voteFn(T, zone) ?? vote;
    if (vote < 0) for (const t of T) { t.v.reverse(); t.n = t.n.map(q => -q); }
    this.tri.push(...T);
  }
  normals(deg = 38) {
    const M = new Map(), key = p => ((p[0] * 5000 | 0) + 20000) * 1e9 + ((p[1] * 5000 | 0) + 100) * 3e4 + ((p[2] * 5000 + 9000) | 0), c = cos(deg * PI / 180);
    for (const t of this.tri) if (!t.done) for (let i = 0; i < 3; i++) { const v = t.v[i], p = nrm(sub(t.v[(i + 1) % 3].p, v.p)), q = nrm(sub(t.v[(i + 2) % 3].p, v.p)), k = key(v.p); let a = M.get(k); if (!a) M.set(k, a = []); a.push([t, Math.acos(clamp(p[0] * q[0] + p[1] * q[1] + p[2] * q[2], -1, 1)) / t.l]); }
    for (const t of this.tri) if (!t.done) {
      for (const v of t.v) {
        let x = 0, y = 0, z = 0; for (const [o, w] of M.get(key(v.p))) if ((o.n[0] * t.n[0] + o.n[1] * t.n[1] + o.n[2] * t.n[2]) / (o.l * t.l) > c) { x += o.n[0] * w; y += o.n[1] * w; z += o.n[2] * w; }
        const l = hypot(x, y, z) || 1; v.n = [x / l, y / l, z / l];
      }
    }
    for (const t of this.tri) t.done = 1;
    this.base = this.tri.filter(t => t.proj); this.bins = {};
  }
  // Recorta triângulos por polígono convexo projetado
  cut(ax, sg, poly, to, o = {}) {
    const [A, Bb, N] = AX[ax]; if (area2(poly) < 0) poly = poly.slice().reverse();
    const from = o.from ?? 'paint'; let x0 = 9, x1 = -9, y0 = 9, y1 = -9;
    for (const p of poly) { x0 = min(x0, p[0]); x1 = max(x1, p[0]); y0 = min(y0, p[1]); y1 = max(y1, p[1]); }
    const out = [];
    for (const t of this.tri) {
      const v = t.v;
      if (t.mat !== from || (o.zone && !o.zone.includes(t.zone)) || t.n[N] * sg / t.l < (o.nmin ?? .12) || (o.min !== undefined && v[0].p[N] * sg < o.min)
        || max(v[0].p[A], v[1].p[A], v[2].p[A]) <= x0 || min(v[0].p[A], v[1].p[A], v[2].p[A]) >= x1 || max(v[0].p[Bb], v[1].p[Bb], v[2].p[Bb]) <= y0 || min(v[0].p[Bb], v[1].p[Bb], v[2].p[Bb]) >= y1) { out.push(t); continue; }
      let cur = v; const rest = [];
      if (o.deep !== undefined) { const d = v.map(q => q.p[N] * sg - o.deep); if (d.every(q => q <= 0)) { out.push(t); continue; } if (d.some(q => q < 0)) { const ins = [], ou = []; for (let k = 0; k < 3; k++) { const k2 = (k + 1) % 3; if (d[k] >= 0) ins.push(v[k]); if (d[k] <= 0) ou.push(v[k]); if (d[k] * d[k2] < 0) { const m = mix(v[k], v[k2], d[k] / (d[k] - d[k2])); ins.push(m); ou.push(m); } } rest.push(ou); cur = ins; } }
      for (let i = 0; i < poly.length && cur.length > 2; i++) {
        const a = poly[i], b = poly[(i + 1) % poly.length], dx = b[0] - a[0], dy = b[1] - a[1], L = hypot(dx, dy); if (L < 1e-6) continue;
        const d = cur.map(q => (dx * (q.p[Bb] - a[1]) - dy * (q.p[A] - a[0])) / L), ins = [], ou = [];
        if (d.every(q => q > -1e-6)) continue;
        for (let k = 0; k < cur.length; k++) {
          const k2 = (k + 1) % cur.length, p = cur[k], q = cur[k2], dp = d[k], dq = d[k2];
          if (dp >= -1e-6) ins.push(p); if (dp <= 1e-6) ou.push(p);
          if ((dp > 1e-6 && dq < -1e-6) || (dp < -1e-6 && dq > 1e-6)) { const m = mix(p, q, dp / (dp - dq)); ins.push(m); ou.push(m); }
        }
        if (ou.length > 2) rest.push(ou); cur = ins;
      }
      if (cur.length < 3) { out.push(t); continue; }
      const em = (pl, mat) => { for (let k = 1; k < pl.length - 1; k++) { const vv = [pl[0], pl[k], pl[k + 1]], n = cross(vv[0].p, vv[1].p, vv[2].p), l = hypot(...n); if (l > 1e-9) out.push({ ...t, v: vv, n: t.n, l: t.l, mat }); } };
      for (const r of rest) em(r, from);
      if (to) em(cur, to);
      if (o.push) for (let k = 1; k < cur.length - 1; k++) this.raw(o.back ?? 'silver', [cur[0], cur[k], cur[k + 1]].map(q => ({ p: q.p.map((c, i) => i === N ? c - sg * o.push : c), n: q.n })));
    }
    this.tri = out;
  }
  raw(m, vs) { const b = this.bk[m] ??= { p: [], n: [] }; for (const v of vs) { b.p.push(...v.p); b.n.push(...v.n); } }
  // Ponto da lataria visto do eixo
  at(ax, sg, a, b) {
    const [A, Bb, N] = AX[ax], k = ax + sg, S = .08; let g = this.bins[k];
    if (!g) {
      g = this.bins[k] = new Map();
      for (const t of this.base) if (t.n[N] * sg / t.l > .03) {
        const p = t.v.map(v => v.p), i0 = Math.floor(min(p[0][A], p[1][A], p[2][A]) / S), i1 = Math.floor(max(p[0][A], p[1][A], p[2][A]) / S), j0 = Math.floor(min(p[0][Bb], p[1][Bb], p[2][Bb]) / S), j1 = Math.floor(max(p[0][Bb], p[1][Bb], p[2][Bb]) / S);
        for (let i = i0; i <= i1; i++) for (let j = j0; j <= j1; j++) { const q = i * 1000 + j; let l = g.get(q); if (!l) g.set(q, l = []); l.push(t); }
      }
    }
    let best = null, bd = -9;
    for (const t of g.get(Math.floor(a / S) * 1000 + Math.floor(b / S)) ?? []) {
      const [p, q, r] = t.v.map(v => v.p), d = (q[A] - p[A]) * (r[Bb] - p[Bb]) - (r[A] - p[A]) * (q[Bb] - p[Bb]); if (abs(d) < 1e-12) continue;
      const u = ((a - p[A]) * (r[Bb] - p[Bb]) - (r[A] - p[A]) * (b - p[Bb])) / d, w = ((q[A] - p[A]) * (b - p[Bb]) - (a - p[A]) * (q[Bb] - p[Bb])) / d;
      if (u < -1e-3 || w < -1e-3 || u + w > 1.001) continue;
      const h = (p[N] + u * (q[N] - p[N]) + w * (r[N] - p[N])) * sg;
      if (h > bd) { bd = h; best = [t, u, w]; }
    }
    if (!best) return null;
    const [t, u, w] = best, P = [0, 0, 0], n = [0, 0, 0]; P[A] = a; P[Bb] = b; P[N] = bd * sg;
    for (let i = 0; i < 3; i++) n[i] = t.v[0].n[i] * (1 - u - w) + t.v[1].n[i] * u + t.v[2].n[i] * w;
    const l = hypot(...n); return { p: P, n: n.map(q => q / l) };
  }
  // Friso/borracha/vão que acompanha a lataria. prof: [[lado,altura]...]
  strip(m, ax, sg, path, w, h, o = {}) {
    const pts = resample(path, o.step ?? .05, o.closed), S = [];
    for (const q of pts) { const s = this.at(ax, sg, q[0], q[1]); if (s && !(o.deep && abs(s.p[AX[ax][2]]) < o.deep)) S.push(s); else if (!o.closed && S.length) break; }
    if (S.length < 2) return;
    this.sweep(m, S, h ? w < .02 ? [[-w / 2, -.002], [-w * .3, h], [w * .3, h], [w / 2, -.002]] : [[-w / 2, -.002], [-w / 2, h * .55], [-w * .28, h], [w * .28, h], [w / 2, h * .55], [w / 2, -.002]] : [[-w / 2, .0012], [w / 2, .0012]], o.closed, !h);
  }
  sweep(m, S, prof, closed, flat) {
    const n = S.length, R = [], N = [];
    for (let i = 0; i < n; i++) {
      const a = S[closed ? (i + n - 1) % n : max(0, i - 1)].p, b = S[closed ? (i + 1) % n : min(n - 1, i + 1)].p, s = S[i];
      let t = nrm([b[0] - a[0], b[1] - a[1], b[2] - a[2]]); const bn = nrm(cr(t, s.n)), nn = nrm(cr(bn, t));
      R.push(prof.map(q => s.p.map((c, k) => c + bn[k] * q[0] + nn[k] * q[1])));
      N.push(prof.map((q, j) => { if (flat) return nn; const p0 = prof[max(0, j - 1)], p1 = prof[min(prof.length - 1, j + 1)], dx = p1[0] - p0[0], dy = p1[1] - p0[1]; return nrm(bn.map((c, k) => -c * dy + nn[k] * dx)); }));
    }
    const F = (i, j) => ({ p: R[i][j], n: N[i][j] });
    for (let i = 0; i < (closed ? n : n - 1); i++) { const i2 = (i + 1) % n; for (let j = 0; j < prof.length - 1; j++) this.quad(m, F(i, j), F(i2, j), F(i2, j + 1), F(i, j + 1)); }
    if (!closed && !flat) for (const [i, s] of [[0, -1], [n - 1, 1]]) { const t = nrm(sub(S[min(n - 1, i + 1)].p, S[max(0, i - 1)].p)).map(c => c * s); for (let j = 1; j < prof.length - 1; j++) this.tri3(m, R[i][0], R[i][j], R[i][j + 1], t); }
  }
  tri3(m, a, b, c, n) { const k = cross(a, b, c), d = k[0] * n[0] + k[1] * n[1] + k[2] * n[2]; this.raw(m, (d > 0 ? [a, b, c] : [a, c, b]).map(p => ({ p, n }))); }
  quad(m, a, b, c, d) { for (const t of [[a, b, c], [a, c, d]]) { const k = cross(t[0].p, t[1].p, t[2].p), s = k[0] * t[0].n[0] + k[1] * t[0].n[1] + k[2] * t[0].n[2]; this.raw(m, s >= 0 ? t : [t[0], t[2], t[1]]); } }
  geo(m, g, pos, dir, roll) { // coloca geometria: eixo Z local vai para dir
    if (dir) { const q = new THREE.Quaternion(), z = new V3(...dir).normalize(), up = abs(z.y) > .95 ? new V3(1, 0, 0) : new V3(0, 1, 0), x = up.clone().cross(z).normalize(), y = z.clone().cross(x); q.setFromRotationMatrix(new THREE.Matrix4().makeBasis(x, y, z)); if (roll) g.rotateZ(roll); g.applyQuaternion(q); }
    if (pos) g.translate(...pos);
    if (g.index) g = g.toNonIndexed(); const b = this.bk[m] ??= { p: [], n: [] }, P = g.attributes.position.array, N = g.attributes.normal.array;
    for (let i = 0; i < P.length; i++) { b.p.push(P[i]); b.n.push(N[i]); }
  }
  box(m, pos, s, r = .01, dir, roll) { this.geo(m, rbox(...s, r), pos, dir, roll); }
  lathe(m, prof, pos, dir, seg = 24) { if (prof[0][0] > prof[prof.length - 1][0] + 1e-6 && !prof.keep) prof = prof.slice().reverse(); this.geo(m, latheZ(prof, seg), pos, dir); }
  both(f) { f(1); f(-1); }
}
const sub = (a, b) => [a[0] - b[0], a[1] - b[1], a[2] - b[2]], cr = (a, b) => [a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]];
const cross = (a, b, c) => cr(sub(b, a), sub(c, a)), nrm = a => { const l = hypot(...a) || 1; return [a[0] / l, a[1] / l, a[2] / l]; }, dist = (a, b) => hypot(a[0] - b[0], a[1] - b[1], a[2] - b[2]);
const mix = (p, q, t) => ({ p: p.p.map((c, i) => lerp(c, q.p[i], t)), n: nrm(p.n.map((c, i) => lerp(c, q.n[i], t))), uv: [lerp(p.uv[0], q.uv[0], t), lerp(p.uv[1], q.uv[1], t)] });
function resample(p, s, closed) { const o = [], n = p.length; for (let i = 0; i < (closed ? n : n - 1); i++) { const a = p[i], b = p[(i + 1) % n], l = hypot(b[0] - a[0], b[1] - a[1]); if (l < 1e-4) continue; const k = max(1, Math.ceil(l / s)); for (let j = 0; j < k; j++) o.push([lerp(a[0], b[0], j / k), lerp(a[1], b[1], j / k)]); } if (!closed) o.push(p[n - 1].slice(0, 2)); return o; }
function rbox(w, h, d, r) { // caixa com cantos vivos chanfrados e normais suaves
  r = min(r, w / 2.01, h / 2.01, d / 2.01); const g = new THREE.BoxGeometry(1, 1, 1, 3, 3, 3), P = g.attributes.position, N = g.attributes.normal, v = new V3(), H = [w / 2, h / 2, d / 2];
  for (let i = 0; i < P.count; i++) { v.fromBufferAttribute(P, i); const c = v.toArray().map((q, k) => { const s = Math.sign(q), a = abs(q); return a > .4 ? [s * (H[k] - r), s] : [s * (H[k] - r), 0]; }); const n = new V3(...c.map(q => q[1])).normalize(); P.setXYZ(i, c[0][0] + n.x * r, c[1][0] + n.y * r, c[2][0] + n.z * r); N.setXYZ(i, n.x, n.y, n.z); }
  return g;
}
function latheZ(prof, seg) { // prof [r,z] com quebra por null
  const P = [], N = [], runs = [[]]; for (const q of prof) q ? runs[runs.length - 1].push(q) : runs.push([]);
  for (const r of runs) {
    const nn = r.map((q, i) => { const a = r[max(0, i - 1)], b = r[min(r.length - 1, i + 1)], dr = b[0] - a[0], dz = b[1] - a[1], l = hypot(dr, dz) || 1; return [-dz / l, dr / l]; });
    for (let i = 0; i < r.length - 1; i++) for (let k = 0; k < seg; k++) {
      const a = k / seg * 2 * PI, b = (k + 1) / seg * 2 * PI, V = (i, t) => [[r[i][0] * cos(t), r[i][0] * sin(t), r[i][1]], [nn[i][0] * cos(t), nn[i][0] * sin(t), nn[i][1]]];
      const A = V(i, a), Bq = V(i, b), C = V(i + 1, b), D = V(i + 1, a);
      for (const t of [[A, Bq, C], [A, C, D]]) { const c = cross(t[0][0], t[1][0], t[2][0]); if (hypot(...c) < 1e-10) continue; const s = c[0] * t[0][1][0] + c[1] * t[0][1][1] + c[2] * t[0][1][2] + c[0] * t[2][1][0] + c[1] * t[2][1][1] + c[2] * t[2][1][2]; for (const q of s >= 0 ? t : [t[0], t[2], t[1]]) { P.push(...q[0]); N.push(...q[1]); } }
    }
  }
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(P, 3)); g.setAttribute('normal', new THREE.Float32BufferAttribute(N, 3)); return g;
}
function plate2(shape, d, bev = .003) { const s = new THREE.Shape(shape.map(p => new THREE.Vector2(p[0], p[1]))); return new THREE.ExtrudeGeometry(s, { depth: d, bevelEnabled: bev > 0, bevelSize: bev, bevelThickness: bev, bevelSegments: 1 }); }

/* ---------- Casca por seções ---------- */
// Seção: lateral (soleira->linha de cintura), ombro, base da cabine, lateral da cabine, canto do teto, teto.
function shell(b, c) {
  const f = {}; for (const k of ['top', 'belt', 'hw', 'sill', 'gw', 'bow', 'crown', 'rs', 'rr', 'tum', 'rc']) f[k] = pf(c[k]);
  for (const k of ['hw', 'belt', 'gw', 'sill', 'bow', 'crown']) if (f[k].k) { const g = f[k], w = .055; f[k] = x => { let s = 0; for (let i = -3; i <= 3; i++) s += g(x + i * w) * (4 - abs(i)); return s / 16; }; f[k].k = null; }
  const x0 = c.xr, x1 = c.xf, R = c.er, zn = c.zn ?? .8; // er: raio da quina das pontas
  let xs = []; const st = c.step ?? .075;
  for (let x = x0; x < x1; x += st) xs.push(x);
  for (const k of ['top', 'belt', 'gw', 'sill']) if (f[k].k) xs.push(...f[k].k);
  for (const x of c.xs ?? []) xs.push(x);
  xs = xs.filter(x => x > x0 + R[1] * 1.01 && x < x1 - R[0] * 1.01).sort((a, q) => a - q);
  xs = xs.filter((x, i) => !i || x - xs[i - 1] > .03);
  const K = 5; for (let i = 0; i <= K; i++) { const a = i / K * PI / 2; xs.push(x0 + R[1] * (1 - sin(a))); xs.push(x1 - R[0] * (1 - sin(a))); }
  xs.sort((a, q) => a - q); xs = xs.filter((x, i) => !i || x - xs[i - 1] > 1e-5);
  const nA = c.nA ?? 12, nS = 4, nD = c.nD ?? 6, nE = 5, nF = c.nF ?? 9;
  const tr = c.rows ?? Array.from({ length: nA }, (_, i) => i / (nA - 1));
  const warp = (x, y, z) => {
    let d = 0; const w = clamp(z / zn, 0, 1.3);
    if (x > c.wf[0]) { const s = smooth(c.wf[0], x1, x); d += s * (c.lf(y) - c.wf[1] * Math.pow(w, c.wf[2] ?? 2)); }
    if (x < c.wr[0]) { const s = smooth(-c.wr[0], -x0, -x); d -= s * (c.lr(y) - c.wr[1] * Math.pow(w, c.wr[2] ?? 2)); }
    return [x + d, y, z];
  };
  let nSide;
  const sect = x => {
    let i = 0, xc = x; // recuo da quina
    if (x > x1 - R[0]) { const t = (x - (x1 - R[0])) / R[0]; i = R[0] * (1 - sqrt(max(0, 1 - t * t))); }
    if (x < x0 + R[1]) { const t = (x0 + R[1] - x) / R[1]; i = R[1] * (1 - sqrt(max(0, 1 - t * t))); }
    const ic = x > 0 ? min(i, R[2] ?? 9) : min(i, R[3] ?? 9);
    const hw = f.hw(x) - i, sill = f.sill(x) + ic * .8, topY = z => { const w = z / zn, w2 = w * w; return f.top(clamp(xc + f.bow(x) * w2, x0, x1)) - f.crown(x) * w2 - ic; };
    const rs = f.rs(x), tum = f.tum(x), o = [], gw = min(f.gw(x) - i, hw - rs * .55);
    let belt = min(f.belt(x) - ic, topY(gw) - .004);
    const yb = belt - rs, zAt = t => hw + c.side(t, x) ;
    for (const t of tr) o.push([zAt(t), lerp(sill, yb, t)]);
    const zc = zAt(1) - rs * .12, g0 = [min(gw, zc - rs * .5), belt];
    for (let k = 1; k <= nS; k++) { const t = k / nS, u = 1 - t; o.push([u * u * zAt(1) + 2 * u * t * zc + t * t * g0[0], u * u * yb + 2 * u * t * (belt - rs * .04) + t * t * belt]); }
    const H = topY(g0[0]) - belt, zg = y => g0[0] - tum * (y - belt) - (c.gc ?? .1) * Math.pow(max(0, y - belt), 2);
    let ye = belt + H; for (let k = 0; k < 6; k++) ye = topY(zg(ye));
    const rr = min(f.rr(x), (ye - belt) * .75);
    for (let k = 1; k <= nD; k++) { const y = lerp(belt, ye - rr, k / nD); o.push([zg(y), y]); }
    const P0 = o[o.length - 1], z2 = zg(ye) - max(f.rc ? f.rc(x) : 0, rr * 1.15), P2 = [z2, topY(z2)], P1 = [zg(ye), ye - .0 * rr];
    for (let k = 1; k <= nE; k++) { const t = k / nE, u = 1 - t; o.push([u * u * P0[0] + 2 * u * t * P1[0] + t * t * P2[0], u * u * P0[1] + 2 * u * t * P1[1] + t * t * P2[1]]); }
    nSide = o.length;
    for (let k = 1; k <= nF; k++) { const z = z2 * (1 - k / nF); o.push([z, topY(z)]); }
    return { o, topY };
  };
  const Q = xs.map(x => { const s = sect(x); s.P = s.o.map(q => warp(x, q[1], q[0])); s.x = x; return s; });
  // v fixo por linha (maior comprimento típico), u pelo arco médio
  const nv = Q[0].P.length, vs = [0], us = [0];
  for (let j = 1; j < nv; j++) { const l = Q.map(q => dist(q.P[j], q.P[j - 1])).sort((a, q) => a - q); vs.push(vs[j - 1] + max(.0015, l[l.length * .8 | 0])); }
  for (let i = 1; i < Q.length; i++) { let s = 0, m = 0; for (let j = 0; j < nv; j++) { const d = dist(Q[i].P[j], Q[i - 1].P[j]); s += d; m = max(m, d); } us.push(us[i - 1] + (s / nv * .6 + m * .4)); }
  for (const s of [1, -1]) {
    b.grid(Q.map(q => q.P.map(p => [p[0], p[1], p[2] * s])), 'side', us, vs);
    for (const [q, nm] of [[Q[Q.length - 1], 'front'], [Q[0], 'rear']]) {
      const G = []; const y0 = q.o[0][1], y9 = q.o[nSide - 1][1], z9 = q.o[nSide - 1][0];
      for (let j = 0; j < nSide; j++) { const [z, y] = q.o[j], w = clamp((y - y0) / (y9 - y0), 0, 1), r = []; for (let k = 0; k <= nF; k++) { const a = k / nF; r.push(warp(q.x, k === nF ? y : y + (q.topY(z9 * a) - y9) * w, z * a)); } G.push(r.map(p => [p[0], p[1], p[2] * s])); }
      b.grid(G, nm);
    }
  }
  b.normals(c.crease ?? 34); b.c = c; b.f = f; b.Q = Q; b.xs = xs;
  // assoalho escuro
  for (let i = 0; i < Q.length - 1; i++) {
    const a = Q[i].P[0], d = Q[i + 1].P[0], lim = x => c.ax.some(w => abs(x - w) < c.ar + .07) ? .5 : 9;
    const za = min(a[2] - .01, max(lim(a[0]), 0)), zd = min(d[2] - .01, lim(d[0])), n = [0, 1, 0], y = q => q[1] + .015;
    b.quad('dark', { p: [a[0], y(a), -za], n }, { p: [d[0], y(d), -zd], n }, { p: [d[0], y(d), zd], n }, { p: [a[0], y(a), za], n });
  }
}
// Caixa de roda + recorte + borda do para-lama
function arch(b, x, r, o = {}) {
  const y = o.y ?? b.c.R, ry = o.ry ?? r, zi = .5, n = 30, a0 = -1.05, P = [];
  for (let i = 0; i <= n; i++) { const a = lerp(a0, PI - a0, i / n), e = o.sq ?? 1, cs = cos(a), sn = sin(a); P.push([x + r * Math.sign(cs) * Math.pow(abs(cs), e), y + ry * Math.sign(sn) * Math.pow(abs(sn), e)]); }
  b.both(s => {
    b.cut('z', s, P, null, { nmin: .1, min: .3, zone: o.zone });
    const S = []; for (const q of P) if (q[1] > (o.y0 ?? .2)) { const h = b.at('z', s, q[0], q[1]); if (h) { h.a = q; S.push(h); } }
    // borda pintada (carta própria) virada para dentro
    const lw = o.lip ?? .018, G = S.map(h => { const d = nrm([h.a[0] - x, h.a[1] - y, 0]), z = h.p[2]; return [[h.p[0] + d[0] * lw, h.p[1] + d[1] * lw, null], [h.p[0] + d[0] * lw * .6, h.p[1] + d[1] * lw * .6, z + s * .006], [h.p[0] - d[0] * .001, h.p[1] - d[1] * .001, z + s * .008], [h.p[0] - d[0] * .006, h.p[1] - d[1] * .006, z + s * .002], [h.p[0] - d[0] * .004, h.p[1] - d[1] * .004, z - s * .03]]; });
    for (const g of G) { const h = b.at('z', s, g[0][0], g[0][1]); g[0][2] = (h ? h.p[2] : g[1][2]) + s * .0004; const h2 = b.at('z', s, g[1][0], g[1][1]); if (h2) g[1][2] = h2.p[2] + s * .005; }
    b.voteFn = T => T.reduce((q, t) => q + t.n[2] * s, 0); b.grid(G, 'lip', null, null, false); b.voteFn = null;
    const rr = max(r, ry) + .012; // caixa de roda
    for (let i = 0; i < n; i++) {
      const V = (i, z) => { const q = P[i], d = nrm([q[0] - x, q[1] - y, 0]); return { p: [q[0] + d[0] * .012, max(.235, q[1] + d[1] * .012), z * s], n: [-d[0], -d[1], 0] }; };
      const q = i / n, z1 = k => { const h = b.at('z', s, P[k][0] + (P[k][0] - x) * .03, P[k][1] + (P[k][1] - y) * .03); return h ? abs(h.p[2]) - .012 : .6; };
      b.quad('dark', V(i, zi), V(i + 1, zi), V(i + 1, z1(i + 1)), V(i, z1(i)));
      b.tri3('dark', [x, max(y, .3), zi * s], V(i, zi).p, V(i + 1, zi).p, [0, 0, s]);
    }
  });
}
/* ---------- Peças comuns ---------- */
function windowS(b, poly, o = {}) { // janela lateral (dois lados)
  const p = o.raw ? poly : rpoly(poly, o.r ?? .03);
  b.both(s => {
    b.cut('z', s, p, 'glass', { from: o.from ?? 'paint', zone: ['side'] });
    if (o.rub) b.strip('rubs', 'z', s, grow(p, o.rub * .35), o.rub * 1.5, .004, { closed: true, step: .13 });
    if (o.trim) b.strip(o.tm ?? 'chrome', 'z', s, grow(p, (o.rub ?? 0) + o.trim * .3), o.trim, o.th ?? .008, { closed: true, step: .13 });
  });
}
// vigia inclinada, recortada por cima em duas metades convexas
function windowY(b, half, r, rub, tm) {
  const P = rpoly(sym(half), r).map(p => [p[1], p[0]]);
  b.both(s => b.cut('y', 1, rpoly([[0, half[0][1], .001], ...half.slice(1, -1), [0, half[half.length - 1][1], .001]], r).map(p => [p[1], p[0] * s]), 'glass', { zone: ['side'], nmin: .2 }));
  b.strip('rubs', 'y', 1, P, rub * 1.7, .004, { closed: true, step: .08 }); if (tm) b.strip('chrome', 'y', 1, P, tm, .008, { closed: true, step: .07 });
}
function windowX(b, sg, poly, o = {}) { // para-brisa / vigia
  const p = o.raw ? poly : rpoly(poly, o.r ?? .06), zn = { zone: ['side', 'front', 'rear'], nmin: .15 };
  b.cut('x', sg, p, 'glass', { ...zn, min: o.min });
  if (o.rub) b.strip('rubs', 'x', sg, grow(p, o.rub * .35), o.rub * 1.5, .004, { closed: true, step: .13 });
  if (o.trim) b.strip(o.tm ?? 'chrome', 'x', sg, grow(p, (o.rub ?? 0) * .6), o.trim, o.th ?? .008, { closed: true, step: .13 });
}
const gapS = (b, path, closed, w = .006) => b.both(s => b.strip('gap', 'z', s, path, w, 0, { closed, step: .035 }));
const sym = p => [...p, ...mz(p).reverse()]; // meio polígono (a>0) -> inteiro
// Para-choque: caminho em planta com varredura de perfil
function bumper(b, m, sg, o) { // o: x, w (meia largura), r canto, ret (retorno), bow, y, prof [[fora, altura]]
  const pts = []; const N = 9;
  pts.push([o.x - o.r - o.ret, o.w - (o.tuck ?? 0)]); pts.push([o.x - o.r - o.ret * .5, o.w]); pts.push([o.x - o.r - .001 - o.bow, o.w]);
  for (let i = 1; i <= N; i++) { const a = i / N * PI / 2; pts.push([o.x - o.r + o.r * sin(a) - o.bow * Math.pow((o.w - o.r + o.r * cos(a)) / o.w, 2), o.w - o.r + o.r * cos(a)]); }
  const M = 6, zE = o.w - o.r; for (let i = 1; i <= M; i++) { const z = zE * (1 - i / M); pts.push([o.x - o.bow * (z / o.w) ** 2, z]); }
  const all = [...pts, ...pts.slice(0, -1).reverse().map(p => [p[0], -p[1]])];
  const S = all.map((p, i) => { const a = all[max(0, i - 1)], c = all[min(all.length - 1, i + 1)], t = nrm([c[0] - a[0], 0, c[1] - a[1]]); return { p: [p[0] * sg, o.y, p[1]], n: [-t[2] * sg, 0, t[0]] }; });
  const R = S.map(s => o.prof.map(q => [s.p[0] + s.n[0] * q[0], s.p[1] + q[1], s.p[2] + s.n[2] * q[0]]));
  if (m === 'paint') { b.voteFn = T => T.reduce((q, t) => q + t.n[0] * sg, 0); b.grid(R, sg > 0 ? 'bumpf' : 'bumpr', null, null, true); b.voteFn = null; return; }
  const cl = o.prof.length;
  const Nn = S.map(s => o.prof.map((q, j) => { const p0 = o.prof[max(0, j - 1)], p1 = o.prof[min(cl - 1, j + 1)], dx = p1[0] - p0[0], dy = p1[1] - p0[1]; return nrm([s.n[0] * dy, -dx, s.n[2] * dy]); }));
  const F = (i, j) => ({ p: R[i][j], n: Nn[i][j] });
  for (let i = 0; i < R.length - 1; i++) for (let j = 0; j < cl - 1; j++) b.quad(m, F(i, j), F(i + 1, j), F(i + 1, j + 1), F(i, j + 1));
  for (const i of [0, R.length - 1]) for (let j = 1; j < cl - 1; j++) b.tri3(m, R[i][0], R[i][j], R[i][j + 1], [-sg, 0, 0]);
}
const blade = (h, d = .035) => [[-.02, -h / 2], [d * .6, -h / 2], [d, -h * .36], [d * 1.12, 0], [d, h * .36], [d * .6, h / 2], [-.02, h / 2]];
function seats(b, list, y, w = .5, m = 'seat', hb = .55) { for (const [x, z, ww] of list) { b.box(m, [x, y, z], [.5, .16, ww ?? w], .05); b.box(m, [x - .27, y + hb / 2 + .02, z], [.13, hb, ww ?? w], .05, nrm([.2, 0, 1]).map((q, i) => [0, 0, 1][i])); } }
function wheelSt(b, x, y, z, r = .19, tilt = .45) { const g = new THREE.TorusGeometry(r, .011, 6, 28); b.geo('dk2', g, [x, y, z], [-1, tilt, 0]); b.geo('dk2', new THREE.BoxGeometry(r * 1.9, .025, .012), [x, y, z], [-1, tilt, 0]); b.geo('dk2', new THREE.CylinderGeometry(.018, .018, .3, 8).rotateX(PI / 2), [x + .13, y - .06, z], [-1, tilt, 0]); }
function wiper(b, sg, z0, y0, z1, y1) { b.strip('dk2', 'x', sg, [[z0, y0], [z1, y1]], .012, .012); const h = b.at('x', sg, z0, y0); if (h) b.geo('dk2', new THREE.CylinderGeometry(.013, .016, .02, 10), [h.p[0], h.p[1], h.p[2]]); }
function handle(b, x, y, m = 'chrome', L = .13) { b.both(s => { const h = b.at('z', s, x, y); if (!h) return; b.box(m, [x, y, h.p[2] + s * .024], [L, .02, .014], .006); b.box(m, [x + L * .4, y, h.p[2] + s * .01], [.022, .026, .03], .006); b.box(m, [x - L * .4, y, h.p[2] + s * .01], [.03, .03, .03], .008); }); }
function mirror(b, x, y, m, o = {}) { b.both(s => { const h = b.at('z', s, x, y); if (!h) return; const z = h.p[2]; if (o.round) { b.geo('chrome', new THREE.CylinderGeometry(.006, .008, .13, 8).rotateX(s * .9), [x, y + .035, z + s * .05]); b.lathe('chrome', [[0, .03], [.03, .024], [.055, .008], [.06, 0], [.056, -.004]], [x, y + .09, z + s * .115], [1, 0, 0]); b.lathe('mir', [[.055, 0], [0, 0]].reverse(), [x - .004, y + .09, z + s * .115], [-1, 0, 0]); } else { const S = o.s ?? [.07, .1, .17]; b.box(m, [x, y + .05, z + s * (.045 + S[2] / 2)], S, .03); b.box(m === 'paint' ? 'blk' : m, [x + .01, y + .025, z + s * .035], [.05, .035, .1], .012); b.box('mir', [x - S[0] / 2 - .001, y + .05, z + s * (.045 + S[2] / 2)], [.006, S[1] * .8, S[2] * .84], .003); } }); }
function plate(b, x, y, sg, tilt = 0) { b.dec.push({ k: 'plate', x, y, z: 0, w: .40, h: .13, sg, tilt }); b.box('blk', [x - sg * .006, y, 0], [.008, .142, .412], .003, tilt ? undefined : undefined); }
function roundLamp(b, p, r, dir, o = {}) { // farol redondo com aro
  const rim = o.rim ?? .018; if (!o.nocut) for (const from of ['paint', 'blk', 'blusa']) b.cut('x', 1, circ(p[2], p[1], r + rim * .6, 20), null, { from, nmin: .02, deep: p[0] - .2, zone: ['front', 'side'] });
  b.lathe(o.m ?? 'chrome', [[r + rim, -.05], [r + rim, -.004], [r + rim * .7, .008], [r + rim * .25, .01], [r, .002], [r - .004, -.02]], p, dir, 36);
  b.lathe('silver', [[r, -.008], [r * .8, -.035], [r * .4, -.055], [0, -.06]].reverse(), p, dir, 28);
  b.lathe('lamp', [[0, .02], [r * .4, .0175], [r * .75, .009], [r * .99, -.006]], p, dir, 32);
  for (let i = -3; i <= 3; i++) { const w = sqrt(max(0, 1 - (i / 4) ** 2)) * r * 1.7; const g = new THREE.BoxGeometry(.0025, w, .002); g.translate(i * r / 4, 0, .0195 - (i / 4) ** 2 * .016 - .003); b.geo('lens', g, p, dir); }
}
function interior(b, o) {
  b.box('dk2', [o.dx, o.dy - .07, 0], [.3, .17, o.dw * 2], .05); b.box('dk2', [o.dx - .03, o.dy + .03, o.sz], [.16, .05, .38], .02);
  wheelSt(b, o.dx - .3, o.dy + .01, o.sz, o.sr, o.st); seats(b, o.seats, o.sy, .5, 'seat', o.hb);
  b.box('dark', [(o.fx + o.rx) / 2, o.fy, 0], [o.fx - o.rx, .03, o.dw * 2], .01);
}
/* ---------- Rodas ---------- */
function wheelGeo(id, R, wid) {
  const w = new B(), h = wid / 2, sW = R > .33 ? .13 : .115, r = R - (id === 'omega' ? .115 : id === 'kadett' ? .106 : id === 'marea' ? .112 : R < .295 ? .112 : sW); // aro
  const tp = [[r - .004, -h * .72], [r + .02, -h * .92], [r + (R - r) * .5, -h * 1.03], [R - .022, -h * .93], [R - .006, -h * .78], [R, -h * .4], [R, h * .4], [R - .006, h * .78], [R - .022, h * .93], [r + (R - r) * .5, h * 1.03], [r + .02, h * .92], [r - .004, h * .72]].reverse(); w.lathe('tire', tp, null, null, 30);
  const ring = (m, p) => w.lathe(m, p, null, null, 30), f = h * .72;
  { const k = [[r - .01, -f], [r - .015, f * .2]]; k.keep = 1; w.lathe('dark', k, null, null, 24); } w.lathe('drum', [[.13, -f * .5], [.13, f * .05], [.12, f * .1], [0, f * .12]], null, null, 24);
  const holes = (n, rr, sx, sy, z, m = 'dark') => { for (let i = 0; i < n; i++) { const a = i / n * 2 * PI, g = new THREE.CircleGeometry(1, 12); g.scale(sx, sy, 1); g.translate(rr, 0, z); g.rotateZ(a); w.geo(m, g); } };
  if (id === 'omega') { // liga leve de cinco raios largos
    ring('alloy', [[r + .006, f], [r + .004, f + .006], [r - .008, f + .004], [r - .02, f - .012], [r - .022, -f]]);
    for (let i = 0; i < 5; i++) {
      const sh = rpoly([[.028, -.034], [.028, .034], [r - .06, .03], [r - .012, .062], [r - .012, -.062], [r - .06, -.03]], .012, 3).map(q => q), g = plate2(sh, .022, .005); g.translate(0, 0, f - .034);
      const P = g.attributes.position; for (let k = 0; k < P.count; k++) { const q = hypot(P.getX(k), P.getY(k)); P.setZ(k, P.getZ(k) + .012 * (1 - (q / r) ** 2) - .004); } g.computeVertexNormals(); g.rotateZ(i / 5 * 2 * PI + PI / 2); w.geo('alloy', g);
      w.lathe('dk2', [[0, .004], [.007, .003], [.008, 0]], [.05 * cos(i / 5 * 2 * PI + .63 + PI / 2), .05 * sin(i / 5 * 2 * PI + .63 + PI / 2), f + .003], [0, 0, 1], 8);
    }
    ring('alloy', [[0, f + .012], [.028, f + .011], [.034, f + .005], null, [.034, f + .005], [.066, f + .001], [.07, f - .02]]);
  } else if (id === 'marea') { // liga leve de sete raios
    ring('alloy', [[r + .006, f], [r + .004, f + .006], [r - .007, f + .005], [r - .016, f - .008], [r - .02, f - .02], [r - .022, -f]]);
    for (let i = 0; i < 7; i++) { const g = plate2(rpoly([[.034, -.016], [.034, .016], [r - .05, .013], [r - .012, .024], [r - .012, -.024], [r - .05, -.013]], .006, 2), .020, .005); g.translate(0, 0, f - .032);
      const P = g.attributes.position; for (let k = 0; k < P.count; k++) { const q = hypot(P.getX(k), P.getY(k)); P.setZ(k, P.getZ(k) + .012 * (1 - (q / r) ** 2) - .004); } g.computeVertexNormals(); g.rotateZ(i / 7 * 2 * PI + PI / 2); w.geo('alloy', g); }
    ring('alloy', [[0, f + .010], [.026, f + .009], [.031, f + .004], null, [.031, f + .003], [.060, f], [.066, f - .022]]);
  } else if (id === 'palio') { // calota plástica de seis janelas
    ring('alloy', [[r + .008, f + .001], [r + .004, f + .008], [r - .008, f + .008], [r * .55, f + .013], [.030, f + .015], [0, f + .015]].reverse());
    for (let i = 0; i < 10; i++) { const g = new THREE.ShapeGeometry(new THREE.Shape(rpoly([[r * .50, -.002], [r * .70, .024], [r - .012, .025], [r - .008, -.016], [r * .76, -.012]], .006, 3).map(q => new THREE.Vector2(...q)))); g.rotateZ(i / 10 * 2 * PI); const P = g.attributes.position; for (let k = 0; k < P.count; k++) { const q = hypot(P.getX(k), P.getY(k)); P.setZ(k, f + .0090 + .005 * (r - .008 - q) / (r * .45)); } w.geo('dark', g); }
    for (let i = 0; i < 4; i++) { const a = i / 4 * 2 * PI; w.lathe('dk2', [[0, .003], [.0085, .0025], [.0095, 0]], [.052 * cos(a), .052 * sin(a), f + .013], [0, 0, 1], 10); } w.lathe('dk2', [[0, .004], [.020, .003], [.022, 0]], [0, 0, f + .0145], [0, 0, 1], 16);
  } else if (id === 'delrey') { // liga leve: coroa de janelas em volta do miolo liso, quatro porcas
    ring('alloy', [[r + .006, f], [r + .004, f + .006], [r - .007, f + .005], [r - .016, f - .006], [r - .02, f - .02], [r - .022, -f]]); ring('alloy', [[.084, f + .006], [.090, f], [r - .012, f - .004], [r - .012, f - .02]]);
    for (let i = 0; i < 16; i++) { const g = new THREE.ShapeGeometry(new THREE.Shape(rpoly([[.096, -.0095], [.096, .0095], [r - .022, .0155], [r - .022, -.0155]], .004, 3).map(q => new THREE.Vector2(...q)))); g.translate(0, 0, f + .0015); g.rotateZ(i / 16 * 2 * PI); w.geo('dark', g); }
    ring('alloy', [[0, f + .010], [.030, f + .010], [.076, f + .008], [.086, f + .003], [.088, f - .01]]); for (let i = 0; i < 4; i++) { const a = i / 4 * 2 * PI + PI / 4; w.lathe('dk2', [[0, .004], [.010, .003], [.011, 0]], [.054 * cos(a), .054 * sin(a), f + .008], [0, 0, 1], 10); }
  } else if (id === 'belina') { // aço esportivo com oito janelas e calotinha preta
    ring('alloy', [[r + .006, f], [r + .004, f + .007], [r - .008, f + .006], [r - .016, f - .006], null, [r - .016, f - .006], [r - .05, f + .002], [.055, f + .010], [.050, f + .004]]); ring('steel', [[r - .014, f - .01], [r - .02, -f]]);
    for (let i = 0; i < 8; i++) { const g = new THREE.ShapeGeometry(new THREE.Shape(rpoly([[r * .60, -.012], [r * .60, .012], [r - .020, .026], [r - .020, -.026]], .006, 3).map(q => new THREE.Vector2(...q)))); const P = g.attributes.position; g.rotateZ(i / 8 * 2 * PI); for (let k = 0; k < P.count; k++) P.setZ(k, f + .012 - .010 * (hypot(P.getX(k), P.getY(k)) / r)); w.geo('dark', g); }
    ring('dk2', [[0, f + .024], [.026, f + .023], [.034, f + .016], [.036, f + .004]]);
  } else if (id === 'kadett') { // liga leve de época: cinco pares de raios chatos
    ring('alloy', [[r + .006, f], [r + .004, f + .006], [r - .007, f + .005], [r - .016, f - .008], [r - .02, f - .02], [r - .022, -f]]);
    for (let i = 0; i < 5; i++) for (const s of [-1, 1]) {
      const g = plate2(rpoly([[.040, s * .004], [.040, s * .026], [r - .05, s * .042], [r - .012, s * .056], [r - .012, s * .012], [r - .05, s * .009]], .005, 1), .020, .004); g.translate(0, 0, f - .030);
      const P = g.attributes.position; for (let k = 0; k < P.count; k++) { const q = hypot(P.getX(k), P.getY(k)); P.setZ(k, P.getZ(k) + .010 * (1 - (q / r) ** 2) - .003); } g.computeVertexNormals(); g.rotateZ(i / 5 * 2 * PI + PI / 2); w.geo('alloy', g);
    }
    for (let i = 0; i < 4; i++) { const a = i / 4 * 2 * PI + PI / 4; w.lathe('dk2', [[0, .005], [.007, .004], [.008, 0]], [.048 * cos(a), .048 * sin(a), f + .002], [0, 0, 1], 8); }
    ring('alloy', [[0, f + .010], [.026, f + .009], [.031, f + .004], null, [.031, f + .003], [.060, f + .0005], [.068, f - .004], [.072, f - .024]]);
  } else {
    const steel = id === 'opala' ? 'steel' : id === 'kombi' ? 'white' : 'steel';
    ring(steel, [[r + .006, f], [r + .004, f + .007], [r - .006, f + .006], [r - .012, f - .004], [r - .02, f - .03], [r - .03, f - .036], [r - .045, f - .032], [r - .06, f - .02], [r - .085, f - .016], [.05, f - .02]]);
    if (id === 'opala') { // roda esportiva com calota central e sobrearo cromado
      ring('chrome', [[r + .01, f + .002], [r + .006, f + .012], [r - .008, f + .011], [r - .017, f - .002], [r - .02, f - .02]]);
      holes(10, r - .045, .012, .017, f - .0275);
      ring('chrome', [[0, f + .024], [.03, f + .022], [.05, f + .014], [.062, f + .004], [.07, f - .018]]); ring('dk2', [[0, f + .0255], [.018, f + .025], [.02, f + .023]]);
      for (let i = 0; i < 5; i++) { const a = i / 5 * 2 * PI; w.lathe('chrome', [[0, .012], [.008, .01], [.01, 0]], [.086 * cos(a), .086 * sin(a), f - .017], [0, 0, 1], 8); }
    } else { // aço com frestas e calota cromada
      holes(8, r - .032, .0075, .022, f - .0335);
      ring('chrome', id === 'kombi' ? [[0, f + .04], [.05, f + .037], [.085, f + .026], [.112, f + .006], [.122, f - .012], [.125, f - .02]] : [[0, f + .026], [.07, f + .024], [.1, f + .017], [.115, f + .004], [.121, f - .018]]);
    }
  }
  for (const k of ['dark', 'dk2', 'drum']) if (w.bk[k]) { w.bk.tire.p.push(...w.bk[k].p); w.bk.tire.n.push(...w.bk[k].n); delete w.bk[k]; }
  return w;
}
// Emblema próprio e neutro: engrenagem de oito dentes com miolo liso
function gear(b, m, p, dir, R, h = .008) {
  const q = []; for (let i = 0; i < 8; i++) for (const [d, k] of [[-.30, .80], [-.19, 1], [.19, 1], [.30, .80]]) { const a = (i + d) / 8 * 2 * PI; q.push([R * k * cos(a), R * k * sin(a)]); }
  const s = new THREE.Shape(q.map(k => new THREE.Vector2(...k))); s.holes.push(new THREE.Path(circ(0, 0, R * .55, 20).map(k => new THREE.Vector2(...k))));
  b.geo(m, new THREE.ExtrudeGeometry(s, { depth: h, bevelEnabled: true, bevelSize: R * .03, bevelThickness: R * .03, bevelSegments: 1 }), p, dir);
  b.lathe(m, [[0, h + R * .10], [R * .18, h + R * .08], [R * .27, h * .5], [R * .29, 0]], p, dir, 20);
}

/* ---------- Informações ---------- */
export const CAR_INFO = {
  besouro: { nome: 'Fusca 1300 (1975)', L: 4.03, W: 1.54, H: 1.50, WB: 2.40, massa: 780, cx: .48, area: 1.80, R: .318, motor: 'boxer', engineAt: 'tras', cores: [{ n: 'Azul Niágara', c: '#6f9cb8' }, { n: 'Vermelho Montana', c: '#a11d1a' }, { n: 'Branco Lótus', c: '#eceadd' }, { n: 'Bege Alabastro', c: '#d3c6a5' }, { n: 'Verde Hippie', c: '#7d9a3c' }, { n: 'Amarelo Safári', c: '#d9a634' }, { n: 'Azul Pavão', c: '#1b5a7a' }, { n: 'Preto', c: '#0d0d0e' }] },
  kombi: { nome: 'Kombi Corujinha (1974)', L: 4.28, W: 1.75, H: 1.94, WB: 2.40, massa: 1070, cx: .45, area: 2.9, R: .335, motor: 'boxer', engineAt: 'tras', blusa: '#efece0', cores: [{ n: 'Verde Velvet', c: '#5f7f6b' }, { n: 'Azul Pastel', c: '#7ea3b0' }, { n: 'Vermelho Calipso', c: '#a3301f' }, { n: 'Azul Diamante', c: '#23507d' }, { n: 'Bege Nilo', c: '#c9b88f' }, { n: 'Branco Lótus', c: '#eceadd' }, { n: 'Verde Caribe', c: '#3f8f86' }] },
  opala: { nome: 'Opala Cupê (1976)', L: 4.67, W: 1.76, H: 1.37, WB: 2.67, massa: 1140, cx: .45, area: 1.98, R: .318, motor: 'seis', engineAt: 'frente', cores: [{ n: 'Vermelho Cádmium', c: '#a3181a' }, { n: 'Amarelo Sideral', c: '#dba51f' }, { n: 'Branco Everest', c: '#edebe2' }, { n: 'Azul Danúbio', c: '#1f4a86' }, { n: 'Verde Angra', c: '#1f5a48' }, { n: 'Prata Lunar', c: '#a9adb0' }, { n: 'Marrom Caravela', c: '#5a3322' }, { n: 'Preto Formal', c: '#0c0c0d' }] },
  caravan: { nome: 'Caravan (1976)', L: 4.63, W: 1.76, H: 1.39, WB: 2.67, massa: 1210, cx: .46, area: 2.0, R: .318, motor: 'seis', engineAt: 'frente', cores: [{ n: 'Bege Alabastro', c: '#cdbb94' }, { n: 'Azul Danúbio', c: '#1f4a86' }, { n: 'Branco Everest', c: '#edebe2' }, { n: 'Vermelho Cádmium', c: '#a3181a' }, { n: 'Verde Angra', c: '#1f5a48' }, { n: 'Prata Lunar', c: '#a9adb0' }, { n: 'Marrom Caravela', c: '#5a3322' }] },
  omega: { nome: 'Omega CD 4.1 (1995)', L: 4.74, W: 1.76, H: 1.45, WB: 2.73, massa: 1410, cx: .30, area: 2.05, R: .318, motor: 'injet', engineAt: 'frente', cores: [{ n: 'Azul Strauss', c: '#1b2f55' }, { n: 'Vermelho Goya', c: '#6e1220' }, { n: 'Prata Argenta', c: '#b4b8bb' }, { n: 'Preto Liszt', c: '#0d0e10' }, { n: 'Verde Mozart', c: '#1c4038' }, { n: 'Branco Mahler', c: '#eeeeea' }, { n: 'Cinza Bartok', c: '#5b6066' }] },
  suprema: { nome: 'Omega Suprema CD (1995)', L: 4.77, W: 1.76, H: 1.48, WB: 2.73, massa: 1480, cx: .33, area: 2.08, R: .318, motor: 'injet', engineAt: 'frente', cores: [{ n: 'Verde Mozart', c: '#1c4038' }, { n: 'Azul Strauss', c: '#1b2f55' }, { n: 'Prata Argenta', c: '#b4b8bb' }, { n: 'Vermelho Goya', c: '#6e1220' }, { n: 'Preto Liszt', c: '#0d0e10' }, { n: 'Branco Mahler', c: '#eeeeea' }] },
  kadett: { nome: 'Kadetão GSi 2.0 (1993)', L: 4.07, W: 1.66, H: 1.39, WB: 2.52, massa: 1065, cx: .32, area: 1.90, R: .298, motor: 'quatro', engineAt: 'frente', cores: [{ n: 'Vermelho', c: '#b3131a' }, { n: 'Branco', c: '#eeeeea' }, { n: 'Preto', c: '#0d0e10' }, { n: 'Prata metálico', c: '#b0b4b8' }, { n: 'Azul metálico', c: '#1d3f78' }, { n: 'Verde metálico', c: '#1f4a42' }, { n: 'Cinza metálico', c: '#565b61' }] },
  f147: { nome: 'Fiat 147 L 1.3 (1979)', L: 3.63, W: 1.54, H: 1.35, WB: 2.225, massa: 790, cx: .47, area: 1.78, R: .281, motor: 'ohc', engineAt: 'frente', cores: [{ n: 'Laranja', c: '#cf5a1c' }, { n: 'Amarelo', c: '#dcb02a' }, { n: 'Branco', c: '#eceadf' }, { n: 'Vermelho', c: '#a51c1a' }, { n: 'Azul', c: '#2f6390' }, { n: 'Verde', c: '#3f6d46' }, { n: 'Bege', c: '#c9b88e' }] },
  corcel: { nome: 'Corcel II L 1.6 (1982)', L: 4.47, W: 1.66, H: 1.35, WB: 2.44, massa: 960, cx: .44, area: 1.90, R: .290, motor: 'ohv', engineAt: 'frente', cores: [{ n: 'Verde metálico', c: '#4a6a52' }, { n: 'Dourado', c: '#a98a4e' }, { n: 'Branco', c: '#eceadf' }, { n: 'Azul metálico', c: '#35587f' }, { n: 'Vermelho', c: '#8f1f1d' }, { n: 'Prata', c: '#aeb1b2' }, { n: 'Preto', c: '#0d0d0e' }] },
  delrey: { nome: 'Del Rey Ghia 1.6 (1984)', L: 4.50, W: 1.67, H: 1.35, WB: 2.44, massa: 1040, cx: .43, area: 1.90, R: .290, motor: 'ohv', engineAt: 'frente', cores: [{ n: 'Dourado metálico', c: '#94844a' }, { n: 'Prata', c: '#a8acae' }, { n: 'Azul metálico', c: '#27425f' }, { n: 'Dourado', c: '#9b8152' }, { n: 'Marrom metálico', c: '#4e3427' }, { n: 'Cinza metálico', c: '#575b5e' }, { n: 'Branco', c: '#eceadf' }, { n: 'Preto', c: '#0d0d0e' }] },
  belina: { nome: 'Del Rey Belina 1.6 (1987)', L: 4.50, W: 1.67, H: 1.35, WB: 2.44, massa: 1040, cx: .43, area: 1.90, R: .290, motor: 'ohv', engineAt: 'frente', cores: [{ n: 'Champanhe metálico', c: '#a08a6c' }, { n: 'Prata', c: '#a8acae' }, { n: 'Azul metálico', c: '#27425f' }, { n: 'Dourado', c: '#9b8152' }, { n: 'Marrom metálico', c: '#4e3427' }, { n: 'Cinza metálico', c: '#575b5e' }, { n: 'Branco', c: '#eceadf' }, { n: 'Preto', c: '#0d0d0e' }] },
  palio: { nome: 'Palio EDX 1.0 (1997)', L: 3.73, W: 1.61, H: 1.44, WB: 2.361, massa: 900, cx: .33, area: 2.0, R: .290, motor: 'mpi', engineAt: 'frente', cores: [{ n: 'Azul claro metálico', c: '#2d8fb8' }, { n: 'Vermelho', c: '#b0141b' }, { n: 'Branco', c: '#eeeeea' }, { n: 'Verde metálico', c: '#1d5a52' }, { n: 'Azul metálico', c: '#23468a' }, { n: 'Prata metálico', c: '#b2b6ba' }, { n: 'Cinza metálico', c: '#5a5f64' }, { n: 'Preto', c: '#0d0e10' }] },
  marea: { nome: 'Marea HLX 2.0 20V (1999)', L: 4.39, W: 1.74, H: 1.42, WB: 2.54, massa: 1290, cx: .32, area: 2.05, R: .305, motor: 'cinco', engineAt: 'frente', cores: [{ n: 'Azul metálico', c: '#1b3358' }, { n: 'Prata metálico', c: '#b3b7ba' }, { n: 'Vermelho metálico', c: '#7a1219' }, { n: 'Verde metálico', c: '#1e4640' }, { n: 'Preto', c: '#0d0e10' }, { n: 'Cinza metálico', c: '#565b61' }, { n: 'Branco', c: '#eeeeea' }] },
};

Object.assign(CAR_INFO, INFO1, INFO2, INFO3, INFO4, INFO5, INFO6);
const CARS = {
  /* ===== FUSCA ===== */
  besouro() {
    const b = new B(), R = .318, FX = 1.225, RX = -1.175;
    const side = pf([[0, -.075], [.12, -.045], [.4, -.008], [.7, 0], [.88, -.012], [1, -.03]]);
    shell(b, {
      R, ax: [FX, RX], ar: .37, xf: 1.80, xr: -1.80, step: .07, er: [.10, .10], zn: .62, crease: 40,
      top: [[-1.80, .42], [-1.765, .56], [-1.70, .70], [-1.60, .845], [-1.45, .995], [-1.25, 1.14], [-1.05, 1.255], [-.80, 1.37], [-.5, 1.455], [-.15, 1.497], [.05, 1.49], [.22, 1.455], [.33, 1.405], [.40, 1.35], [.62, 1.06], [.67, 1.012], [.75, 1.0], [1.0, .975], [1.25, .93], [1.45, .865], [1.60, .78], [1.70, .68], [1.765, .56], [1.80, .44]],
      belt: [[-1.8, .36], [-1.7, .54], [-1.5, .74], [-1.3, .86], [-1.05, .945], [-.7, .985], [.3, .985], [.66, .965], [.9, .89], [1.2, .82], [1.5, .71], [1.7, .54], [1.8, .37]],
      hw: [[-1.8, .30], [-1.6, .43], [-1.3, .555], [-1.0, .645], [-.6, .685], [0, .69], [.45, .675], [.75, .635], [1.1, .55], [1.45, .44], [1.7, .33], [1.8, .27]],
      gw: [[-1.8, .24], [-1.6, .37], [-1.3, .51], [-1.0, .60], [-.6, .635], [0, .64], [.5, .63], [.75, .55], [1.1, .47], [1.45, .36], [1.7, .25], [1.8, .19]],
      sill: [[-1.8, .37], [-1.5, .35], [-.9, .24], [.9, .24], [1.45, .34], [1.8, .37]],
      bow: [[-1.8, .05], [-1.2, -.11], [-.8, -.10], [-.4, 0], [.1, .03], [.4, .11], [.8, .08], [1.8, .05]], crown: [[-1.8, .03], [-1.3, .05], [-.8, .045], [.2, .04], [.7, .05], [1.2, .06], [1.8, .03]],
      rs: [[-1.8, .05], [-1.2, .06], [-.6, .035], [.6, .035], [1.0, .05], [1.8, .05]], rr: [[-1.8, .2], [-.8, .13], [.3, .10], [.7, .08], [1.2, .25], [1.8, .2]], tum: [[-1.8, .5], [-1.0, .36], [-.5, .24], [.4, .22], [.7, .3], [1.8, .4]], rc: [[-1.8, .1], [-1.2, .16], [-.6, .12], [.3, .09], [.8, .14], [1.8, .1]],
      side: (t, x) => side(t) + (x > 0 ? smooth(1.45, 1.70, x) * .24 : smooth(1.45, 1.70, -x) * .20) * (1 - smooth(.12, .85, t)), gc: .25, wf: [1.3, .05], lf: () => 0, wr: [-1.3, .05], lr: () => 0,
    });
    // para-lamas
    const fender = (T, Zo, Zi, Yb, x0, x1, nm) => {
      const nx = 30, xs = Array.from({ length: nx + 1 }, (_, i) => { const t = i / nx, e = .5 - .5 * cos(PI * t); return lerp(x0, x1, lerp(t, e, .75)); }), t = pf(T), zo = pf(Zo), zi = pf(Zi), yb = pf(Yb);
      for (const s of [1, -1]) b.grid(xs.map(x => { const r = [], n = 16, Y = t(x), bb = yb(x), o = zo(x), zn = zi(x); for (let k = 0; k <= n; k++) { const a = k / n * PI / 2, sx = Math.pow(sin(a), .82), sy = Math.pow(cos(a), .78); r.push([x, bb + (Y - bb) * sy, s * (zn + (o - zn) * sx)]); } for (let k = 1; k <= 3; k++) r.push([x, bb - k * .006, s * (o - k * k * .0016)]); return r; }), nm);
    };
    fender([[.60, .31], [.66, .36], [.76, .50], [.88, .655], [1.0, .765], [1.15, .835], [1.28, .853], [1.42, .835], [1.56, .775], [1.68, .685], [1.77, .57], [1.825, .45], [1.84, .37]],
      [[.60, .725], [.8, .752], [1.0, .765], [1.25, .77], [1.5, .757], [1.66, .725], [1.77, .675], [1.825, .60], [1.84, .53]], [[.6, .60], [.9, .55], [1.25, .40], [1.5, .26], [1.84, .12]], [[.6, .30], [1.2, .36], [1.7, .38], [1.84, .355]], .60, 1.84, 'fenf');
    fender([[-.60, .31], [-.65, .39], [-.74, .56], [-.86, .70], [-1.0, .80], [-1.17, .843], [-1.35, .815], [-1.52, .72], [-1.67, .60], [-1.78, .46], [-1.82, .37]],
      [[-.60, .725], [-.8, .762], [-1.0, .77], [-1.25, .77], [-1.5, .75], [-1.68, .70], [-1.78, .63], [-1.82, .56]], [[-.6, .62], [-.9, .58], [-1.25, .50], [-1.5, .40], [-1.82, .28]], [[-.6, .30], [-1.2, .37], [-1.7, .38], [-1.82, .355]], -.60, -1.82, 'fenr');
    // farol em pé: caneco pintado mesclado ao para-lama
    const LP = [1.755, .665, .535], LD = nrm([1, .03, .05]);
    b.both(s => { const g = [], q = new THREE.Quaternion().setFromUnitVectors(new V3(0, 0, 1), new V3(LD[0], LD[1], LD[2] * s)); for (const [r, z] of [[.128, -.30], [.126, -.2], [.121, -.11], [.114, -.045], [.108, -.012]]) { const l = []; for (let k = 0; k <= 24; k++) { const a = -k / 24 * 2 * PI, v = new V3(r * cos(a), r * sin(a), z).applyQuaternion(q); l.push([LP[0] + v.x, LP[1] + v.y, LP[2] * s + v.z]); } g.push(l); } b.voteFn = T => T.reduce((h, t) => h + t.n[1] * (t.v[0].p[1] - LP[1]) + t.n[2] * (t.v[0].p[2] - LP[2] * s), 0); b.grid(g, 'can'); b.voteFn = null; });
    b.normals(40);
    arch(b, FX, .372, { y: .315, ry: .365, y0: .3, zone: ['fenf'] }); arch(b, RX, .37, { y: .30, ry: .34, y0: .3, zone: ['fenr'] });
    b.both(s => roundLamp(b, [LP[0], LP[1], LP[2] * s], .092, [LD[0], LD[1], LD[2] * s], { rim: .017, nocut: 1 }));
    // cordão entre para-lama e carroceria
    // janelas
    windowS(b, [[.375, 1.018, .05], [.225, 1.335, .06], [-.02, 1.392, .12], [-.262, 1.392, .04], [-.262, 1.018, .035]], { rub: .012, trim: .012 });
    windowS(b, [[-.345, 1.018, .035], [-.345, 1.388, .04], [-.62, 1.352, .10], [-.86, 1.215, .12], [-.98, 1.045, .07], [-.93, 1.018, .05]], { rub: .012, trim: .012 });
    b.both(s => b.strip('chrome', 'z', s, [[.245, 1.02], [.185, 1.335]], .012, .008));
    windowX(b, 1, sym([[.03, 1.378, .001], [.40, 1.362, .07], [.50, 1.065, .07], [.03, 1.045, .001]]), { rub: .014, trim: .014, raw: false });
    windowX(b, -1, sym([[.02, 1.372, .001], [.355, 1.350, .08], [.415, 1.165, .08], [.02, 1.145, .001]]), { rub: .014, trim: .012, min: .3 });
    // calha
    b.both(s => b.strip('paint2t', 'z', s, [[.44, 1.10], [.33, 1.30], [.19, 1.408], [-.1, 1.435], [-.4, 1.432], [-.68, 1.372], [-.92, 1.235], [-1.07, 1.06]], .014, .012, { step: .04 }));
    // portas
    gapS(b, [[.475, .33], [.475, .96], [.45, 1.03], [.30, 1.33], [.19, 1.38], [-.05, 1.422], [-.30, 1.422], [-.305, .72], [-.33, .33]]);
    gapS(b, [[.475, .335], [-.33, .335]]);
    handle(b, -.235, .905); b.both(s => b.strip('chrome', 'z', s, [[.74, .845], [.3, .875], [-.4, .882], [-.80, .872]], .019, .009));
    // capô dianteiro e tampa do motor
    b.strip('gap', 'y', 1, openS(crv([[0, .685], [.25, .70], [.43, .735], [.475, .80], [.455, 1.0], [.40, 1.25], [.33, 1.45], [.265, 1.60]])).map(p => [p[1], p[0]]), .008, 0, { step: .03 });
    b.strip('gap', 'x', 1, openS(crv([[0, .475], [.10, .485], [.175, .53], [.225, .62], [.262, .775]])), .008, 0, { step: .03 });
    b.strip('chrome', 'x', 1, [[0, .99], [0, .93], [0, .84], [0, .74], [0, .62], [0, .54]], .016, .009, { step: .03 });
    b.strip('gap', 'x', -1, openS(crv([[0, .985], [.20, .975], [.31, .92], [.36, .80], [.355, .66], [.31, .54], [.22, .475], [0, .455]])), .009, 0, { closed: false, step: .03 });
    b.strip('gap', 'x', -1, [[-.22, .475], [0, .455], [.22, .475]], .009, 0);
    for (let i = 0; i < 5; i++) for (const s of [1, -1]) b.strip('dk2', 'x', -1, [[s * .06, 1.105 - i * .018], [s * .27, 1.103 - i * .018]], .008, .004);
    for (const s of [1, -1]) for (let i = 0; i < 5; i++) b.strip('dk2', 'x', -1, [[s * (.085 + i * .026), .80], [s * (.085 + i * .026), .90]], .010, .003, { step: .03 });
    // maçaneta do capô e emblema
    { const q = b.at('x', 1, 0, .83); gear(b, 'chrome', q.p.map((c, i) => c + q.n[i] * .006), q.n, .036, .006); const k = b.at('x', 1, 0, .53); b.box('chrome', [k.p[0] + .02, .53, 0], [.03, .022, .10], .01); }
    { const h = b.at('x', -1, 0, .515); b.box('chrome', [h.p[0] - .02, .515, 0], [.03, .022, .09], .01); b.box('paint2t', [h.p[0] - .02 + .02, .60, 0], [.05, .0, .0], .0); const k = b.at('x', -1, 0, .655); b.box('chrome', [k.p[0] - .01, .705, 0], [.05, .03, .18], .012); }
    plate(b, -1.835, .59, -1); plate(b, 1.968, .405, 1);
    // estribo
    b.both(s => { b.box('blk', [.0, .285, s * .70], [1.24, .035, .135], .012); for (let i = 0; i < 6; i++) b.box('dk2', [0, .304, s * (.655 + i * .019)], [1.18, .006, .008], .002); b.box('chrome', [0, .287, s * .769], [1.24, .018, .008], .003); });
    // piscas sobre os para-lamas dianteiros
    b.both(s => { const h = b.at('y', 1, 1.40, s * .60); const g = new THREE.SphereGeometry(1, 16, 10); g.scale(.085, .028, .034); b.geo('chrome', g, [1.40, h.p[1] + .004, s * .60]); const g2 = new THREE.SphereGeometry(1, 14, 10); g2.scale(.05, .025, .029); b.geo('amber', g2, [1.438, h.p[1] + .010, s * .60]); });
    // lanternas "ferro de passar"
    b.both(s => { const p = [-1.685, .655, s * .575], d = nrm([-1, .32, s * .18]); const sh = rpoly([[-.052, -.085], [-.052, .05], [-.03, .088], [.03, .088], [.052, .05], [.052, -.085]], .04, 4); const o = [.0, 0, 0]; b.geo('chrome', plate2(grow(sh, .009), .05, .006), sub(p, d.map(q => q * .03)), d); b.geo('red', plate2(sh, .030, .008), p, d); const am = rpoly([[-.046, .028], [-.046, .05], [-.028, .083], [.028, .083], [.046, .05], [.046, .028]], .02, 3); b.geo('amber', plate2(am, .036, .006), p, d); const wh = rpoly([[-.046, -.078], [-.046, -.045], [.046, -.045], [.046, -.078]], .012, 3); b.geo('white', plate2(wh, .034, .006), p, d); });
    // para-choques de lâmina
    bumper(b, 'chrome', 1, { x: 1.93, w: .775, r: .17, ret: .06, bow: .07, y: .455, prof: blade(.10, .03) }); bumper(b, 'chrome', -1, { x: 1.93, w: .775, r: .17, ret: .06, bow: .07, y: .455, prof: blade(.10, .03) });
    for (const g of [1, -1]) b.both(s => { b.box('dk2', [g * 1.80, .44, s * .36], [.22, .05, .02], .005); b.box('blk', [g * 1.927, .455, 0], [.012, .016, 1.02], .004); });
    // escapes
    b.both(s => { b.geo('chrome', new THREE.CylinderGeometry(.017, .017, .20, 14, 1, true).rotateZ(PI / 2), [-1.86, .325, s * .17]); b.geo('dark', new THREE.CylinderGeometry(.0165, .0165, .19, 12).rotateZ(PI / 2), [-1.86, .325, s * .17]); });
    b.geo('dk2', new THREE.CylinderGeometry(.07, .07, .62, 14).rotateX(PI / 2), [-1.68, .325, 0]);
    wiper(b, 1, .06, 1.040, .40, 1.085); wiper(b, 1, -.36, 1.045, -.03, 1.085); mirror(b, .40, 1.0, 'chrome', { round: 1 });
    b.geo('chrome', new THREE.CylinderGeometry(.0025, .003, .62, 6).rotateZ(.35), [.50, 1.30, .655]);
    interior(b, { dx: .54, dy: .99, dw: .52, sz: -.33, sr: .19, st: .5, sy: .56, hb: .52, seats: [[-.02, .33], [-.02, -.33], [-.72, 0, 1.02]], fx: .8, rx: -1.0, fy: .30 });
    return fin(b, 'besouro', { R, wid: .155, FX, RX, tf: .655, tail: new V3(-1.96, .325, .17), plate: 'ABC-1975', black: 1, forro: [-1.3, .8, .7] });
  },
  /* ===== KOMBI CORUJINHA ===== */
  kombi() {
    const b = new B(), R = .335, FX = 1.13, RX = -1.27, BY = 1.135;
    const side = pf([[0, -.055], [.06, -.03], [.2, -.012], [.5, 0], [.80, -.004], [.965, -.010], [.985, .006], [1, .006]]);
    const lf = pf([[.3, -.02], [.5, 0], [.8, .0], [1.05, -.028], [1.15, -.055], [1.65, -.27], [1.8, -.36], [1.95, -.46]]), lr = pf([[.3, -.03], [.5, 0], [1.1, -.012], [1.6, -.07], [1.94, -.15]]);
    shell(b, {
      R, ax: [FX, RX], ar: .40, xf: 2.12, xr: -2.09, step: .10, er: [.13, .15, .13, .15], zn: .84, nF: 11, nD: 9, crease: 40, xs: [1.5, 1.6, 1.7, 1.78, 1.85, 1.9, 1.95],
      top: [[-2.09, 1.875], [-1.8, 1.915], [-1.2, 1.94], [0, 1.945], [1.2, 1.935], [1.7, 1.905], [2.0, 1.86], [2.12, 1.83]], belt: [[-2.09, BY], [2.12, BY]],
      hw: [[-2.09, .60], [-2.05, .665], [-1.97, .745], [-1.85, .81], [-1.65, .855], [-1.3, .872], [0, .875], [1.2, .872], [1.55, .85], [1.75, .81], [1.90, .75], [2.0, .685], [2.07, .62], [2.12, .55]],
      gw: [[-2.09, .575], [-2.05, .64], [-1.97, .72], [-1.85, .785], [-1.65, .83], [-1.3, .847], [0, .85], [1.2, .847], [1.55, .825], [1.75, .785], [1.90, .725], [2.0, .66], [2.07, .595], [2.12, .525]],
      sill: [[-2.09, .36], [-1.6, .31], [1.5, .27], [2.12, .30]], bow: 0, crown: [[-2.09, .07], [0, .075], [2.12, .07]], rs: [[-2.09, .02], [2.12, .02]], rr: [[-2.09, .16], [2.12, .16]], tum: [[-2.09, .09], [2.12, .09]], rc: [[-2.09, .15], [2.12, .15]],
      side: t => side(t), gc: .06, wf: [1.35, .17, 2.4], lf, wr: [-1.6, .06], lr,
    });
    arch(b, FX, .385, { y: .33, ry: .375, y0: .27 }); arch(b, RX, .385, { y: .33, ry: .375, y0: .30 });
    // vidros laterais: porta (com quebra-vento) + três
    const wy0 = 1.215, wy1 = 1.625;
    windowS(b, [[1.50, wy0, .05], [1.40, wy1, .07], [.80, wy1, .06], [.80, wy0, .05]], { rub: .014 });
    b.both(s => b.strip('blk', 'z', s, [[1.20, wy0], [1.20, wy1]], .022, .008));
    for (const x of [.36, -.36, -1.08]) windowS(b, [[x + .27, wy0, .055], [x + .27, wy1, .055], [x - .27, wy1, .055], [x - .27, wy0, .055]], { rub: .016 });
    // para-brisa bipartido
    for (const s of [1, -1]) { let p = [[s * .048, 1.225, .05], [s * .048, 1.655, .05], [s * .56, 1.625, .09], [s * .615, 1.245, .09]]; windowX(b, 1, p, { rub: .016 }); }
    windowX(b, -1, sym([[.02, 1.62, .001], [.47, 1.60, .09], [.50, 1.235, .09], [.02, 1.235, .001]]), { rub: .016 });
    // calha de chuva em volta do teto
    b.both(s => b.strip('paint2t', 'z', s, [[1.63, 1.715], [1.4, 1.74], [.8, 1.752], [-1.5, 1.752], [-1.90, 1.738]], .022, .022, { step: .09 }));
    b.strip('paint2t', 'x', 1, sym([[.0, 1.735], [.3, 1.732], [.55, 1.722], [.68, 1.708]]), .02, .02); b.strip('paint2t', 'x', -1, sym([[.0, 1.752], [.35, 1.748], [.6, 1.738]]), .018, .018);
    // vinco em V da frente e linha de cintura
    const V = [[0, .60], [.06, .612], [.12, .66], [.21, .78], [.33, .93], [.46, 1.045], [.58, 1.10], [.67, 1.125], [.74, BY]], Vf = sym(V);
    b.strip('paint2t', 'x', 1, Vf, .026, .012, { step: .035 }); b.both(s => b.strip('chrome', 'z', s, [[1.80, BY - .012], [-1.86, BY - .012]], .016, .008, { step: .12 }));
    b.strip('chrome', 'x', 1, Vf, .014, .021, { step: .035 }); b.strip('chrome', 'x', -1, [[-.68, BY - .012], [.68, BY - .012]], .016, .008);
    // emblema grande
    { const Y = .905, r = .15, q = b.at('x', 1, 0, Y); b.strip('chrome', 'x', 1, circ(0, Y, r, 40), .020, .016, { closed: true, step: .03 }); gear(b, 'paint2t', [q.p[0] - .004, Y, 0], [1, 0, 0], .118, .016); }
    // faróis e piscas
    b.both(s => { const h = b.at('x', 1, s * .56, .80), d = nrm([1, .0, s * .16]); b.lathe('paint2t', [[.132, -.09], [.124, .0], [.108, .016]], [h.p[0] + .012, .80, s * .56], d, 32); roundLamp(b, [h.p[0] + .030, .80, s * .56], .09, d, { rim: .018 }); const h2 = b.at('x', 1, s * .565, .99); if (h2) { const g = new THREE.SphereGeometry(1, 16, 10); g.scale(.058, .036, .028); b.geo('amber', g, h2.p, h2.n); const c = new THREE.TorusGeometry(1, .13, 6, 24); c.scale(.06, .038, .05); b.geo('chrome', c, h2.p, h2.n); } });
    // portas: dianteira, duplas do lado direito, tampas traseiras
    gapS(b, [[1.565, .33], [1.60, .6], [1.605, 1.1], [1.585, 1.20], [1.46, 1.68], [.735, 1.685], [.735, .33]], false, .008);
    for (const s of [1]) { b.strip('gap', 'z', s, [[.66, .36], [.66, 1.69], [-.70, 1.69], [-.70, 1.12], [-.70, .36], [.66, .36]], .008, 0, { step: .05 }); b.strip('gap', 'z', s, [[0, .36], [0, 1.69]], .008, 0); b.box('chrome', [-.05, 1.02, b.at('z', s, -.05, 1.02).p[2] + .02], [.16, .02, .014], .006); for (const y of [.5, 1.05, 1.5]) for (const x of [.67, -.71]) b.box('paint2t', [x, y, b.at('z', s, x, y).p[2] + .006], [.02, .06, .016], .006); }
    b.both(s => { for (const y of [.62, 1.02]) b.box('paint2t', [1.615, y, b.at('z', s, 1.6, y).p[2] + s * .008], [.03, .05, .02], .007); });
    b.both(s => { const h = b.at('z', s, .82, 1.02); b.box('chrome', [.86, 1.03, h.p[2] + s * .022], [.13, .02, .014], .006); b.box('chrome', [.82, 1.03, h.p[2] + s * .01], [.024, .024, .03], .006); });
    b.strip('gap', 'x', -1, rpoly(sym([[.01, 1.66, .001], [.56, 1.64, .1], [.60, 1.0, .05], [.01, 1.0, .001]]), .05), .008, 0, { closed: true }); b.strip('gap', 'x', -1, rpoly(sym([[.01, .955, .001], [.48, .955, .06], [.48, .52, .06], [.01, .52, .001]]), .05), .008, 0, { closed: true });
    { const h = b.at('x', -1, 0, .90), k = b.at('x', -1, 0, 1.05); b.box('chrome', [h.p[0] - .02, .90, 0], [.03, .03, .1], .012); b.box('chrome', [k.p[0] - .02, 1.05, 0], [.03, .024, .11], .01); b.box('chrome', [h.p[0] - .03, .80, 0], [.06, .028, .15], .012); }
    // respiros do motor na lateral traseira
    b.both(s => { for (let i = 0; i < 9; i++) { const x = -1.50 - i * .042; b.strip('dk2', 'z', s, [[x, .93], [x, 1.065]], .018, .003, { step: .05 }); b.strip('paint2t', 'z', s, [[x + .013, .925], [x + .013, 1.07]], .010, .012, { step: .05 }); } });
    // lanternas ovais
    b.both(s => { const h = b.at('x', -1, s * .67, .81), d = nrm([-1, 0, s * .35]); if (!h) return; const p = [h.p[0] - .0, .81, s * .67]; const sh = (k) => rpoly([[-.045 * k, -.085 * k], [.045 * k, -.085 * k], [.045 * k, .085 * k], [-.045 * k, .085 * k]], .045, 5); b.geo('chrome', plate2(sh(1.12), .02, .005), p.map((q, i) => q - d[i] * .012), d); b.geo('red', plate2(sh(.98), .022, .009), p, d); b.geo('amber', plate2(rpoly([[-.040, .03], [.040, .03], [.036, .078], [-.036, .078]], .03, 4), .030, .004), p, d); });
    // para-choques brancos
    const bp = [[-.02, -.075], [.012, -.075], [.03, -.055], [.036, -.03], [.03, -.012], [.022, 0], [.03, .012], [.036, .03], [.03, .055], [.012, .075], [-.02, .075]];
    bumper(b, 'white', 1, { x: 2.165, w: .83, r: .32, ret: .12, bow: .10, y: .43, prof: bp }); bumper(b, 'white', -1, { x: 2.165, w: .83, r: .24, ret: .10, bow: .05, y: .45, prof: bp });
    b.both(s => { b.box('white', [2.168, .46, s * .42], [.05, .19, .05], .018); b.box('white', [-2.18, .47, s * .42], [.05, .19, .05], .018); b.box('dk2', [2.05, .42, s * .42], [.2, .05, .03], .005); b.box('dk2', [-2.08, .44, s * .42], [.2, .05, .03], .005); });
    plate(b, 2.212, .43, 1); plate(b, -2.118, .69, -1);
    b.geo('dk2', new THREE.CylinderGeometry(.075, .075, .55, 14).rotateX(PI / 2), [-1.98, .31, 0]); b.geo('steel', new THREE.CylinderGeometry(.019, .019, .22, 14, 1, true).rotateZ(PI / 2), [-2.12, .30, .32]); b.geo('dark', new THREE.CylinderGeometry(.018, .018, .20, 12).rotateZ(PI / 2), [-2.12, .30, .32]);
    wiper(b, 1, .30, 1.205, .10, 1.42); wiper(b, 1, -.30, 1.205, -.50, 1.42);
    b.both(s => { const h = b.at('z', s, 1.56, 1.2); b.geo('chrome', new THREE.CylinderGeometry(.007, .007, .26, 8).rotateX(s * .75), [1.60, 1.29, h.p[2] + s * .085]); b.lathe('chrome', [[0, .03], [.05, .022], [.08, .006], [.084, 0], [.08, -.004]], [1.60, 1.40, h.p[2] + s * .18], [1, 0, 0]); b.lathe('mir', [[0, 0], [.08, 0]], [1.595, 1.40, h.p[2] + s * .18], [-1, 0, 0]); });
    b.box('dk2', [1.70, 1.13, 0], [.24, .14, 1.36], .05); wheelSt(b, 1.42, 1.13, -.42, .21, 1.5);
    const sy = .80; for (const [x, z, w] of [[.98, .42, .55], [.98, -.30, .85], [.0, -.05, 1.35], [-.75, 0, 1.45]]) { b.box('seat', [x, sy, z], [.5, .15, w], .05); b.box('seat', [x - .28, sy + .30, z], [.12, .52, w], .05); b.box('dark', [x, sy - .2, z], [.42, .3, w - .06], .02); }
    b.box('dark', [-1.6, .86, 0], [.72, .05, 1.5], .01); b.box('dark', [0, .50, 0], [3.2, .04, .98], .01);
    // blusa (parte de cima) em malha própria do mesmo material: recorta para mapear a máscara
    b.cut('z', 1, [[2.4, BY - .012], [2.4, 2.2], [-2.4, 2.2], [-2.4, BY - .012]], 'blusa', { zone: ['side', 'bumpf'], nmin: -.02 }); b.cut('z', -1, [[2.4, BY - .012], [2.4, 2.2], [-2.4, 2.2], [-2.4, BY - .012]], 'blusa', { zone: ['side'], nmin: -.02 });
    b.cut('x', -1, [[-1, BY - .012], [1, BY - .012], [1, 2.2], [-1, 2.2]], 'blusa', { zone: ['rear'], nmin: -1 });
    for (let i = 0; i < Vf.length - 1; i++) { const a = Vf[i], c = Vf[i + 1]; b.cut('x', 1, [[a[0], a[1]], [a[0], 2.2], [c[0], 2.2], [c[0], c[1]]], 'blusa', { zone: ['front', 'side'], nmin: .02, min: 1.6 }); }
    b.cut('x', 1, [[-1, BY], [1, BY], [1, 2.2], [-1, 2.2]], 'blusa', { zone: ['front'], nmin: -1 });
    return fin(b, 'kombi', { R, wid: .165, FX, RX, tf: .69, tail: new V3(-2.24, .30, .32), plate: 'ABC-1974', black: 1, forro: [-2.3, 2.3, .85] });
  },
  opala() { return opalao(false); },
  caravan() { return opalao(true); },
  omega() { return omegao(false); },
  suprema() { return omegao(true); },
  kadett() { return kadett(); },
  f147() { return f147(); }, corcel() { return corcelao(false); }, delrey() { return corcelao(true); }, belina() { return corcelao(true, true); }, palio() { return palio(); }, marea() { return marea(); },
};

/* ===== OPALA / CARAVAN 1976 ===== */
function opalao(wag) {
  const b = new B(), R = .318, FX = 1.475, RX = -1.195, xr = wag ? -2.255 : -2.285;
  const side = pf([[0, -.075], [.08, -.045], [.22, -.018], [.45, -.002], [.62, 0], [.765, -.002], [.80, -.004], [.83, -.013], [.92, -.022], [1, -.034]]);
  const topF = [[.70, .955], [.80, .945], [1.0, .933], [1.5, .90], [1.9, .862], [2.12, .828], [2.285, .79]];
  const top = wag ? [[-2.255, .93], [-2.215, .975], [-2.02, 1.29], [-1.97, 1.335], [-1.9, 1.352], [-1.5, 1.378], [-.8, 1.392], [-.2, 1.388], [.0, 1.372], [.12, 1.342], [.19, 1.305], [.64, .985], ...topF]
    : [[-2.285, .908], [-2.2, .925], [-2.0, .928], [-1.75, .940], [-1.66, .957], [-1.58, .985], [-1.02, 1.262], [-.93, 1.297], [-.75, 1.338], [-.45, 1.368], [-.18, 1.372], [.0, 1.358], [.12, 1.33], [.19, 1.297], [.64, .985], ...topF];
  const bow = wag ? [[-2.3, 0], [-2.1, -.05], [-1.8, 0], [-.1, 0], [.15, .13], [.7, .16], [1.2, .08], [2.0, .02], [2.3, 0]] : [[-2.3, 0], [-1.9, 0], [-1.6, -.10], [-1.0, -.10], [-.6, 0], [-.1, 0], [.15, .13], [.7, .16], [1.2, .08], [2.0, .02], [2.3, 0]];
  shell(b, {
    R, ax: [FX, RX], ar: .36, xf: 2.285, xr, step: .11, er: [.045, .05], zn: .8, top, bow,
    belt: wag ? [[-2.26, .885], [-1.9, .90], [-1.3, .905], [-.3, .893], [.6, .89], [1.0, .888], [1.6, .862], [2.05, .82], [2.285, .765]] : [[-2.285, .885], [-1.9, .905], [-1.45, .925], [-1.05, .927], [-.7, .905], [-.3, .89], [.6, .888], [1.0, .888], [1.6, .862], [2.05, .82], [2.285, .765]],
    hw: wag ? [[-2.26, .80], [-2.15, .835], [-1.9, .858], [-1.2, .876], [-.3, .872], [.6, .872], [1.4, .878], [1.9, .862], [2.2, .838], [2.285, .82]] : [[-2.285, .79], [-2.15, .83], [-1.9, .855], [-1.2, .880], [-.5, .868], [.4, .868], [1.4, .878], [1.9, .862], [2.2, .838], [2.285, .82]],
    gw: wag ? [[-2.26, .72], [-2.0, .765], [-1.0, .785], [.5, .785], [1.0, .78], [2.0, .745], [2.285, .70]] : [[-2.285, .70], [-1.9, .745], [-1.5, .765], [-.8, .785], [.5, .785], [1.0, .78], [2.0, .745], [2.285, .70]],
    sill: [[-2.29, .36], [-1.7, .30], [-1.1, .225], [1.1, .22], [1.8, .28], [2.285, .33]], crown: [[-2.3, .018], [-1.2, .025], [0, .03], [.8, .022], [2.285, .018]],
    rs: [[-2.3, .045], [0, .035], [1.0, .035], [2.285, .05]], rr: [[-2.3, .05], [-1, .07], [.5, .07], [2.285, .05]], rc: wag ? [[-2.3, .07], [0, .09], [2.3, .06]] : [[-2.3, .05], [-1.6, .06], [-1, .09], [.3, .08], [2.3, .06]], tum: wag ? [[-2.3, .34], [0, .43], [.5, .45], [2.3, .45]] : [[-2.3, .5], [-1.2, .54], [0, .46], [.5, .45], [2.3, .45]],
    side: t => side(t), gc: .12, wf: [1.95, .035], lf: pf([[.3, -.05], [.5, -.02], [.62, 0], [.76, 0], [.82, -.012]]), wr: [-1.95, .03], lr: wag ? pf([[.3, -.03], [.5, 0], [.9, -.01], [.95, -.02]]) : pf([[.3, -.03], [.55, -.02], [.75, -.012], [.88, .012], [.93, .012]]),
  });
  arch(b, FX, .355, { y: .325, ry: .35, y0: .24 }); arch(b, RX, .355, { y: .325, ry: .345, y0: .26 });
  // vidros
  const wy = .925;
  if (wag) {
    windowS(b, [[.565, wy, .03], [.12, 1.262, .05], [-.10, 1.288, .1], [-.485, 1.298, .03], [-.485, wy, .03]], { trim: .014, rub: .006 });
    b.both(s => b.strip('chrome', 'z', s, [[.335, wy], [.215, 1.19]], .013, .01));
    windowS(b, [[-.565, wy, .03], [-.565, 1.298, .03], [-1.235, 1.295, .03], [-1.235, wy, .03]], { trim: .014, rub: .006 });
    windowS(b, [[-1.285, wy, .03], [-1.285, 1.295, .03], [-1.83, 1.278, .06], [-1.985, wy, .05]], { trim: .014, rub: .006 });
  } else { // sem coluna central
    windowS(b, [[.565, wy, .03], [.12, 1.252, .05], [-.10, 1.278, .1], [-.468, 1.280, .012], [-.468, wy, .012]], { rub: .006 });
    windowS(b, [[-.482, wy, .012], [-.482, 1.280, .012], [-.70, 1.268, .10], [-1.015, 1.118, .12], [-1.10, .985, .07], [-1.02, .955, .09]], { rub: .006 });
    const O = rpoly([[.58, wy - .008, .03], [.115, 1.266, .05], [-.10, 1.294, .1], [-.47, 1.296, .1], [-.71, 1.284, .10], [-1.03, 1.128, .12], [-1.118, .975, .06], [-1.02, .942, .09], [-.6, wy - .008, .1]], .03);
    b.both(s => b.strip('chrome', 'z', s, O, .015, .010, { closed: true, step: .06 })); b.both(s => b.strip('chrome', 'z', s, [[.335, wy], [.215, 1.19]], .012, .01));
  }
  windowX(b, 1, sym([[.03, 1.312, .001], [.525, 1.288, .07], [.665, .985, .05], [.03, .972, .001]]), { rub: .010, trim: .017 });
  if (wag) windowX(b, -1, sym([[.03, 1.268, .001], [.52, 1.252, .07], [.60, .985, .06], [.03, .985, .001]]), { rub: .010, trim: .014 });
  else windowY(b, [[.02, -1.055, .001], [.50, -.985, .07], [.625, -1.475, .09], [.02, -1.565, .001]], .06, .012, .017);
  // calha
  b.both(s => b.strip('chrome', 'z', s, wag ? [[.60, .945], [.12, 1.296], [-.1, 1.322], [-.8, 1.332], [-1.6, 1.322], [-1.86, 1.305]] : [[.60, .945], [.10, 1.298], [-.1, 1.316], [-.5, 1.318], [-.74, 1.300], [-.95, 1.21]], .010, .009, { step: .07 }));
  // porta, capô, tampa
  gapS(b, [[.70, .27], [.70, .80], [.685, .885]]); gapS(b, [[-.52, .89], [-.52, .60], [-.55, .27]]); gapS(b, [[.70, .272], [-.55, .272]]);
  b.strip('gap', 'y', 1, sym([[0, 2.235], [.55, 2.225], [.665, 2.19], [.70, 1.6], [.715, .86], [.6, .80], [0, .875]].map(p => [p[0], p[1]])).map(p => [p[1], p[0]]), .008, 0, { step: .05 });
  // vinco central do capô
  b.both(s => b.strip('paint2t', 'y', 1, [[2.20, s * .10], [1.4, s * .125], [.98, s * .14]], .016, .006, { step: .08 }));
  if (wag) { b.strip('gap', 'x', -1, sym([[0, .545], [.655, .545], [.665, .60], [.672, .90], [.585, 1.255], [.55, 1.29], [0, 1.31]]), .008, 0, { step: .04 }); }
  else { b.strip('gap', 'y', 1, openS([[0, -1.655], [.60, -1.60], [.655, -1.68], [.655, -2.24]]).map(p => [p[1], p[0]]), .008, 0, { step: .05 }); b.strip('gap', 'x', -1, openS([[0, .555], [.60, .555], [.655, .60], [.655, .86]]), .008, 0, { step: .04 }); }
  handle(b, -.40, .80); b.both(s => { const h = b.at('z', s, -.34, .725); b.geo('chrome', new THREE.CylinderGeometry(.011, .011, .012, 12).rotateX(PI / 2), h.p); });
  // frisos laterais
  b.both(s => { b.strip('chrome', 'z', s, [[2.17, .565], [1.86, .565]], .022, .010); b.strip('chrome', 'z', s, [[1.085, .565], [-.80, .565]], .022, .010, { step: .1 }); b.strip('chrome', 'z', s, [[-1.58, .565], [xr + .10, .565]], .022, .010); b.strip('chrome', 'z', s, [[1.10, .252], [-.82, .252]], .035, .006, { step: .1 }); });
  // frente: grade bipartida, faróis redondos em molduras quadradas
  const FA = (z, y) => b.at('x', 1, z, y)?.p[0] ?? 2.27;
  b.cut('x', 1, rpoly(sym([[.01, .745, .001], [.80, .738, .03], [.80, .572, .03], [.01, .572, .001]]), .02), 'blk', { zone: ['front', 'side'], nmin: .3 });
  b.strip('chrome', 'x', 1, rpoly(sym([[.01, .752, .001], [.807, .745, .03], [.807, .565, .03], [.01, .565, .001]]), .02), .016, .014, { closed: true, step: .06 });
  for (let i = 0; i < 9; i++) { const y = .590 + i * .0175; b.both(s => b.strip(i % 4 === 0 ? 'chrome' : 'steel', 'x', 1, [[s * .06, y], [s * .52, y]], i % 4 === 0 ? .008 : .0055, .012, { step: .12 })); }
  for (let i = 1; i < 8; i++) b.both(s => b.strip('steel', 'x', 1, [[s * (.06 + i * .058), .58], [s * (.06 + i * .058), .735]], .004, .010, { step: .08 }));
  b.box('paint2t', [FA(0, .66) + .004, .66, 0], [.03, .175, .085], .01); gear(b, 'steel', [FA(0, .66) + .02, .66, 0], [1, 0, 0], .030, .006);
  b.both(s => {
    const z = s * .655, x = FA(z, .658); const sh = new THREE.Shape(rpoly([[-.128, -.083], [.128, -.083], [.128, .083], [-.128, .083]], .022, 4).map(p => new THREE.Vector2(...p))); sh.holes.push(new THREE.Path(circ(0, 0, .080, 32).map(p => new THREE.Vector2(...p)))); const g = new THREE.ExtrudeGeometry(sh, { depth: .012, bevelEnabled: true, bevelSize: .003, bevelThickness: .003, bevelSegments: 1 });
    b.geo('steel', g, [x + .006, .658, z], nrm([1, 0, s * .06])); roundLamp(b, [x + .016, .658, z], .078, nrm([1, 0, s * .06]), { rim: .009 });
    // pisca na ponta do para-lama
    b.cut('x', 1, rpoly([[s * .818, .575], [s * .818, .735], [s * .90, .735], [s * .90, .575]], .012), 'amber', { zone: ['front', 'side'], nmin: .05, deep: 2.205 });
    b.cut('z', s, rpoly([[2.30, .578], [2.30, .735], [2.205, .735], [2.205, .578]], .012), 'amber', { zone: ['front', 'side'], nmin: .05, deep: .81 });
    b.strip('chrome', 'z', s, [[2.262, .572], [2.20, .572], [2.20, .74], [2.255, .74]], .009, .006, { step: .03 });
  });
  bumper(b, 'chrome', 1, { x: 2.335, w: .868, r: .10, ret: .20, bow: .035, y: .475, prof: blade(.125, .03) }); b.both(s => { b.box('chrome', [2.352, .475, s * .40], [.045, .16, .045], .016); b.box('blk', [2.377, .475, s * .40], [.012, .12, .022], .005); });
  bumper(b, 'chrome', -1, { x: wag ? 2.305 : 2.335, w: .862, r: .10, ret: .22, bow: .03, y: .475, prof: blade(.125, .03) }); const xb = wag ? -2.322 : -2.352; b.both(s => { b.box('chrome', [xb, .475, s * .40], [.045, .16, .045], .016); b.box('blk', [xb - .025, .475, s * .40], [.012, .12, .022], .005); });
  plate(b, 2.385, .455, 1);
  // traseira
  const RA = (z, y) => b.at('x', -1, z, y)?.p[0] ?? xr;
  if (wag) {
    b.both(s => { const P = rpoly([[s * .70, .60], [s * .70, .80], [s * .90, .80], [s * .90, .60]], .014), Pz = rpoly([[xr - .1, .60], [xr - .1, .80], [xr + .075, .80], [xr + .075, .60]], .014), z = { zone: ['rear', 'side'], nmin: .05 }, zs = { ...z, deep: .70 }, zx = { ...z, deep: -xr - .075 };
      b.cut('x', -1, [[s * .69, .725], [s * .69, .79], [s * .9, .79], [s * .9, .725]].map(p => [p[0], p[1]]), 'amber', zx); b.cut('x', -1, P, 'red', zx); b.cut('z', s, [[xr - .1, .725], [xr - .1, .79], [xr + .075, .79], [xr + .075, .725]], 'amber', zs); b.cut('z', s, Pz, 'red', zs);
      b.cut('x', -1, [[s * .705, .605], [s * .705, .645], [s * .78, .645], [s * .78, .605]], 'white', { ...zx, from: 'red' });
      b.strip('chrome', 'x', -1, [[s * .775, .803], [s * .695, .803], [s * .695, .597], [s * .775, .597]], .010, .010, { step: .03 }); b.strip('chrome', 'z', s, [[xr + .02, .803], [xr + .08, .803], [xr + .08, .597], [xr + .02, .597]], .010, .010, { step: .03, deep: .74 }); });
    b.box('chrome', [RA(0, .845) - .012, .845, 0], [.03, .03, .42], .01); plate(b, RA(0, .70) - .012, .72, -1);
  } else {
    b.cut('x', -1, rpoly(sym([[.01, .815, .001], [.745, .81, .02], [.745, .605, .02], [.01, .605, .001]]), .02), 'blk', { zone: ['rear'], nmin: .3 }); b.strip('chrome', 'x', -1, rpoly(sym([[.01, .82, .001], [.752, .815, .02], [.752, .60, .02], [.01, .60, .001]]), .02), .012, .009, { closed: true, step: .06 });
    b.both(s => [.375, .605].forEach((z, i) => { const p = [RA(s * z, .71) + .004, .71, s * z], d = [-1, 0, 0]; b.lathe('chrome', [[.096, 0], [.096, .018], [.090, .028], [.083, .024], [.080, .014]], p, d, 36); b.lathe('red', [[0, .032], [.03, .031], [.06, .027], [.080, .018]], p, d, 32); if (i === 0) { b.lathe('white', [[0, .042], [.02, .0415], [.036, .037], [.040, .028]], p, d, 24); b.lathe('chrome', [[.038, .03], [.042, .036], [.046, .028]], p, d, 24); } else b.lathe('chrome', [[.036, .030], [.039, .034], [.042, .030]], p, d, 24); }));
    plate(b, RA(0, .70) - .012, .70, -1);
  }
  b.geo('steel', new THREE.CylinderGeometry(.022, .022, .40, 14, 1, true).rotateZ(PI / 2), [xr + .11, .315, .50]); b.geo('dark', new THREE.CylinderGeometry(.021, .021, .39, 12).rotateZ(PI / 2), [xr + .11, .315, .50]);
  wiper(b, 1, .10, .965, .52, 1.02); wiper(b, 1, -.46, .968, -.04, 1.02); mirror(b, .50, .90, 'chrome', { round: 1 });
  b.geo('chrome', new THREE.CylinderGeometry(.002, .003, .7, 6).rotateZ(.15), [1.02, 1.24, -.74]);
  interior(b, { dx: .62, dy: .915, dw: .68, sz: -.36, sr: .195, st: .5, sy: .47, hb: .50, seats: [[-.12, .36, .55], [-.12, -.36, .55], [-.90, 0, 1.25]], fx: .9, rx: wag ? -2.1 : -1.4, fy: .28 });
  if (wag) b.box('dark', [-1.68, .60, 0], [1.0, .03, 1.35], .01); else b.box('dark', [-1.32, .915, 0], [.42, .02, 1.3], .005);
  return fin(b, wag ? 'caravan' : 'opala', { R, wid: .185, FX, RX, tf: .72, tail: new V3(xr - .10, .315, .50), plate: 'ABC-1976', black: 1, forro: [wag ? -2.4 : -1.7, .95, .75] });
}

/* ===== OMEGA / SUPREMA ===== */
function omegao(wag) {
  const b = new B(), R = .318, FX = 1.475, RX = -1.255, xr = wag ? -2.31 : -2.29, xf = 2.285;
  const side = pf([[0, -.075], [.08, -.045], [.2, -.022], [.45, -.002], [.6, 0], [.8, -.010], [.9, -.020], [1, -.036]]);
  const topF = [[.88, .952], [.98, .94], [1.2, .915], [1.6, .862], [1.95, .795], [2.15, .738], [2.285, .685]];
  const top = wag ? [[-2.31, .98], [-2.27, 1.03], [-2.08, 1.33], [-2.03, 1.378], [-1.95, 1.40], [-1.5, 1.437], [-.9, 1.462], [-.4, 1.465], [-.1, 1.448], [.05, 1.41], [.14, 1.365], [.80, .985], ...topF]
    : [[-2.29, 1.028], [-2.2, 1.043], [-1.95, 1.043], [-1.80, 1.050], [-1.70, 1.075], [-1.20, 1.342], [-1.10, 1.382], [-.9, 1.42], [-.6, 1.446], [-.35, 1.449], [-.1, 1.435], [.05, 1.40], [.14, 1.355], [.80, .985], ...topF];
  shell(b, {
    R, ax: [FX, RX], ar: .36, xf, xr, step: .11, er: [.09, .07], zn: .8, top,
    bow: wag ? [[-2.3, 0], [-2.1, -.06], [-1.8, 0], [-.2, 0], [.1, .16], [.85, .22], [1.3, .16], [1.8, .10], [2.285, 0]] : [[-2.3, 0], [-2, -.02], [-1.7, -.13], [-1.15, -.13], [-.7, 0], [-.2, 0], [.1, .16], [.85, .22], [1.3, .16], [1.8, .10], [2.285, 0]],
    belt: [[-2.3, .985], [-1.9, 1.0], [-1.2, .985], [-.4, .962], [.4, .932], [.9, .905], [1.3, .865], [1.7, .808], [2.05, .725], [2.285, .64]],
    hw: [[xr, .74], [-2.2, .79], [-2.05, .832], [-1.8, .860], [-1.2, .878], [0, .879], [1.2, .877], [1.7, .860], [1.95, .832], [2.12, .79], [2.22, .745], [2.285, .70]],
    gw: [[xr, .66], [-2.2, .70], [-2.0, .745], [-1.6, .785], [-.8, .80], [.4, .80], [1.0, .79], [1.7, .76], [2.0, .72], [2.285, .60]],
    sill: [[-2.3, .30], [-1.7, .24], [-1.1, .19], [1.1, .185], [1.8, .205], [2.285, .22]], crown: [[-2.3, .02], [-1.2, .03], [0, .035], [.8, .03], [2.285, .03]],
    rs: [[-2.3, .05], [0, .035], [1.0, .04], [2.285, .07]], rr: [[-2.3, .06], [-1, .07], [.5, .07], [2.285, .05]], rc: [[-2.3, .06], [-1, .09], [.3, .09], [2.285, .08]], tum: wag ? [[-2.3, .30], [-1, .40], [.5, .42], [2.3, .42]] : [[-2.3, .5], [-1.2, .46], [0, .41], [.5, .42], [2.3, .42]],
    side: t => side(t), gc: .16, wf: [1.8, .10, 2.2], lf: pf([[.2, -.06], [.32, -.01], [.42, 0], [.50, -.012], [.60, -.055], [.70, -.10], [.74, -.115]]), wr: [-1.85, .07, 2.4], lr: wag ? pf([[.25, -.04], [.4, 0], [.55, -.005], [.8, -.035], [1.05, -.065]]) : pf([[.25, -.05], [.4, 0], [.55, -.005], [.75, -.03], [.95, -.02], [1.04, -.005]]),
  });
  arch(b, FX, .352, { y: .322, ry: .35, y0: .2 }); arch(b, RX, .352, { y: .322, ry: .345, y0: .22 });
  // área envidraçada nivelada: moldura preta contínua e vidros dentro
  const wy = [[.76, .955], [.0, .982], [-.5, .998], [-1.1, 1.014], [-1.6, 1.022], [-2.15, 1.03]], W = pf(wy), top1 = wag ? pf([[.05, 1.316], [-.15, 1.358], [-.5, 1.374], [-1.2, 1.370], [-1.9, 1.335]]) : pf([[.05, 1.312], [-.15, 1.348], [-.5, 1.360], [-.85, 1.348], [-1.15, 1.30]]);
  const O = wag ? rpoly([[.76, W(.76), .03], [.05, top1(.05), .08], [-.15, top1(-.15), .05], [-.5, top1(-.5), .2], [-1.2, top1(-1.2), .2], [-1.90, top1(-1.90), .06], [-2.09, W(-2.09), .05], [-1.1, W(-1.1), .2], [0, W(0), .2]], .03) : rpoly([[.76, W(.76), .03], [.05, top1(.05), .08], [-.15, top1(-.15), .05], [-.5, top1(-.5), .2], [-.88, top1(-.88), .12], [-1.15, 1.268, .15], [-1.47, 1.045, .06], [-1.44, W(-1.44), .03], [-.5, W(-.5), .2]], .03);
  b.both(s => { b.cut('z', s, O, 'rub', { zone: ['side'] }); b.strip('blk', 'z', s, O, .012, .005, { closed: true, step: .07 }); });
  const g = (p, r) => windowS(b, p, { from: 'rub', r: r ?? .025 }), ins = .022;
  g([[.665, W(.66) + ins], [.05, 1.288, .06], [-.15, top1(-.15) - ins, .06], [-.335, top1(-.335) - ins], [-.335, W(-.335) + ins]]);
  g([[-.425, W(-.425) + ins], [-.425, top1(-.425) - ins], [-.80, top1(-.80) - ins, .06], [wag ? -1.10 : -1.02, top1(-1.02) - (wag ? ins : .022)], [wag ? -1.14 : -1.07, W(-1.1) + ins]]);
  if (wag) g([[-1.21, W(-1.21) + ins], [-1.18, top1(-1.18) - ins], [-1.865, top1(-1.865) - ins, .05], [-2.035, W(-2.03) + ins, .04]]); else g([[-1.12, W(-1.12) + ins], [-1.085, 1.262], [-1.17, 1.222, .04], [-1.405, 1.050, .03], [-1.39, W(-1.39) + ins, .015]], .015);
  b.both(s => b.strip('blk', 'z', s, [[.50, W(.5) + .015], [.43, 1.055]], .02, .004));
  windowX(b, 1, sym([[.03, 1.375, .001], [.555, 1.342, .08], [.715, 1.0, .06], [.03, .962, .001]]), { rub: .016 });
  if (wag) windowX(b, -1, sym([[.03, 1.335, .001], [.545, 1.310, .08], [.635, 1.055, .07], [.03, 1.055, .001]]), { rub: .022 });
  else { windowY(b, [[.02, -1.245, .001], [.535, -1.13, .08], [.665, -1.555, .09], [.02, -1.725, .001]], .06, .018); for (let i = 1; i < 9; i++) { const x = lerp(-1.27, -1.66, i / 9); b.strip('dk2', 'y', 1, [[x + .045, -.50], [x + .0, -.25], [x - .015, 0], [x, .25], [x + .045, .50]], .0025, 0, { step: .12 }); } }
  // vãos: 4 portas
  gapS(b, [[.80, .26], [.80, .80], [.785, .915]]); gapS(b, [[-.38, W(-.38) - .01], [-.38, .26]]); gapS(b, [[.80, .262], [-.98, .262]]);
  gapS(b, [[-1.12, W(-1.12) - .01], [-1.09, .85], [-.985, .70], [-.93, .55]], false);
  gapS(b, [[-.93, .55], [-.93, .262]]);
  b.strip('gap', 'y', 1, openS(crv([[0, 2.185], [.40, 2.155], [.60, 2.07], [.685, 1.85], [.725, 1.3], [.735, .95]])).map(p => [p[1], p[0]]), .008, 0, { step: .05 });
  if (wag) b.strip('gap', 'x', -1, sym([[0, .60], [.60, .60], [.64, .63], [.66, 1.0], [.60, 1.30], [.56, 1.335], [0, 1.365]]), .008, 0, { step: .04 });
  else { b.strip('gap', 'y', 1, openS([[0, -1.80], [.62, -1.68], [.655, -1.75], [.64, -2.22]]).map(p => [p[1], p[0]]), .008, 0, { step: .05 }); }
  // friso lateral largo
  const pm = [[-.022, 0], [-.02, .006], [.0, .010], [.02, .006], [.022, 0]];
  b.both(s => { for (const [x0, x1] of [[1.08, .815], [.785, -.37], [-.39, -.86], [-1.65, -2.06]]) { b.strip('blk', 'z', s, [[x0, .545], [x1, .545]], .062, .010, { step: .1 }); b.strip('chrome', 'z', s, [[x0, .572], [x1, .572]], .008, .013, { step: .1 }); } b.strip('blk', 'z', s, [[1.90, .545], [1.85, .545]], .062, .010); b.strip('blk', 'z', s, [[1.10, .225], [-.88, .225]], .05, .008, { step: .1 }); });
  // maçanetas embutidas na cor do carro
  b.both(s => { for (const [x, y] of [[-.265, .855], [-.985, .875]]) { const h = b.at('z', s, x, y); b.cut('z', s, rpoly([[x - .075, y - .022], [x + .075, y - .022], [x + .075, y + .022], [x - .075, y + .022]], .015), 'blk', { zone: ['side'] }); b.box('paint2t', [x + .005, y + .004, h.p[2] + s * .004], [.125, .022, .016], .007); } });
  mirror(b, .635, .955, 'paint2t', { s: [.10, .115, .19] });
  // frente
  const zf = { zone: ['front', 'side'], nmin: .02, min: 1.8 }, z1 = .33, z2 = .80;
  b.both(s => {
    const H = rpoly([[s * z1, .570], [s * z1, .672], [s * .60, .685], [s * z2, .690], [s * z2, .582]], .012);
    b.cut('x', 1, grow(H, .008), 'blk', zf);
    b.cut('x', 1, [[s * .71, .5], [s * .73, .8], [s * .95, .8], [s * .95, .5]], 'tmpA', { ...zf, from: 'blk' });
    b.cut('x', 1, H, 'amber', { ...zf, from: 'tmpA' });
    b.cut('x', 1, H, 'lamp2', { ...zf, from: 'blk', push: .045 });
    for (const t of b.tri) if (t.mat === 'tmpA') t.mat = 'blk';
    b.strip('dk2', 'x', 1, [[s * .505, .578], [s * .505, .675]], .006, .003); for (const [z, r] of [[.415, .038], [.58, .044]]) { const h = b.at('x', 1, s * z, .625); b.lathe('silver', [[r, 0], [r * .8, -.02], [r * .3, -.034], [0, -.036]].reverse(), h.p.map((q, i) => q - h.n[i] * .006), [1, 0, s * .08], 20); }
  });
  const GR = rpoly(sym([[.01, .690, .001], [.305, .678, .02], [.285, .580, .02], [.01, .572, .001]]), .02); b.cut('x', 1, GR, 'blk', zf); b.strip('chrome', 'x', 1, grow(GR, .004), .014, .010, { closed: true, step: .05 });
  for (let i = 0; i < 4; i++) b.strip('steel', 'x', 1, [[-.285, .592 + i * .0235], [0, .590 + i * .0245], [.285, .592 + i * .0235]], .009, .008, { step: .06 });
  { const p = b.at('x', 1, 0, .632); gear(b, 'steel', [p.p[0] + .010, .632, 0], [1, 0, 0], .034, .006); }
  // para-choque envolvente: vão superior, friso preto, tomada de ar e neblinas
  b.strip('gap', 'x', 1, openS([[0, .545], [.35, .546], [.65, .556], [.80, .562]]), .008, 0, { step: .05 }); b.both(s => b.strip('gap', 'z', s, [[2.17, .562], [1.845, .565], [1.81, .45]], .008, 0));
  b.strip('blk', 'x', 1, [[-.80, .485], [-.6, .483], [0, .480], [.6, .483], [.80, .485]], .055, .012, { step: .05 }); b.both(s => b.strip('blk', 'z', s, [[2.15, .485], [1.80, .485]], .055, .012, { step: .04 }));
  b.cut('x', 1, rpoly(sym([[.01, .405, .001], [.36, .405, .02], [.33, .285, .02], [.01, .285, .001]]), .02), 'blk', zf); for (let i = 0; i < 3; i++) b.strip('dk2', 'x', 1, [[-.33, .31 + i * .032], [.33, .31 + i * .032]], .008, .006);
  b.both(s => { const F = rpoly([[s * .43, .305], [s * .43, .395], [s * .64, .395], [s * .62, .305]], .02); b.cut('x', 1, grow(F, .012), 'blk', zf); b.cut('x', 1, F, 'lens2', { ...zf, from: 'blk', push: .03 }); });
  plate(b, (b.at('x', 1, 0, .45)?.p[0] ?? 2.29) + .030, .455, 1);
  // traseira
  const zr = { zone: ['rear', 'side'], nmin: .02, min: 1.7 }, zr0 = { zone: ['rear', 'side'], nmin: .02, deep: .69 }, X = (z, y) => b.at('x', -1, z, y)?.p[0] ?? xr;
  const yB = .515; b.strip('blk', 'x', -1, [[-.80, yB], [-.5, yB], [.5, yB], [.80, yB]], .055, .012, { step: .05 }); b.both(s => b.strip('blk', 'z', s, [[-2.17, yB], [-1.62, yB]], .055, .012, { step: .04 }));
  b.strip('gap', 'x', -1, openS([[0, .60], [.5, .60], [.80, .60]]), .008, 0, { step: .05 }); b.both(s => b.strip('gap', 'z', s, [[-2.2, .60], [-1.66, .60], [-1.62, .5]], .008, 0));
  if (wag) {
    b.both(s => {
      const P = rpoly([[s * .672, .635], [s * .678, .955], [s * .92, .955], [s * .92, .635]], .015), Pz = rpoly([[-2.4, .635], [-2.4, .955], [-2.08, .950], [-2.08, .640]], .02);
      for (const [ax, sg, Q, lo] of [['x', -1, P, 0], ['z', s, Pz, 1]]) { const zq = lo ? zr0 : { ...zr, deep: 2.08 }; b.cut(ax, sg, Q, 'red', zq); b.strip('blk', ax, sg, Q, .010, .004, { closed: !lo, step: .05, deep: lo ? .72 : 0 }); const h = (a, c, m) => { const q = lo ? [[-2.5, a], [-2.5, c], [-2.0, c], [-2.0, a]] : [[s * .6, a], [s * .6, c], [s * .95, c], [s * .95, a]]; b.cut(ax, sg, q, m, { ...zq, from: 'red' }); }; h(.862, .945, 'smoke'); h(.775, .850, 'white'); }
    });
    const px = X(0, .75); b.cut('x', -1, rpoly(sym([[.01, .85, .001], [.40, .85, .02], [.40, .665, .02], [.01, .665, .001]]), .02), 'blk', zr); b.box('chrome', [px - .012, .868, 0], [.03, .022, .62], .008); plate(b, px - .012, .755, -1);
    b.both(s => { b.strip('blk', 'y', 1, [[.0, s * .565], [-1.80, s * .562]], .024, .030, { step: .12 }); for (const x of [.0, -.9, -1.8]) b.box('blk', [x, b.at('y', 1, x, s * .563).p[1] + .015, s * .563], [.10, .036, .034], .01); }); wiper(b, -1, 0, 1.045, .34, 1.09);
  } else {
    // lanternas largas com painel central
    b.both(s => {
      const P = rpoly([[s * .36, .705], [s * .36, .905], [s * .92, .915], [s * .92, .700]], .014), Pz = rpoly([[-2.4, .700], [-2.4, .915], [-2.08, .900], [-2.08, .705]], .02);
      for (const [ax, sg, Q, lo] of [['x', -1, P, 0], ['z', s, Pz, 1]]) { const zq = lo ? zr0 : { ...zr, deep: 2.08 }; b.cut(ax, sg, Q, 'red', zq); b.strip('blk', ax, sg, Q, .010, .004, { closed: !lo, step: .05, deep: lo ? .72 : 0 }); if (!lo) { b.cut(ax, sg, [[s * .37, .815], [s * .37, .895], [s * .60, .897], [s * .60, .815]], 'white', { ...zq, from: 'red' }); b.cut(ax, sg, [[s * .61, .815], [s * .61, .897], [s * .92, .905], [s * .92, .815]], 'smoke', { ...zq, from: 'red' }); } else b.cut(ax, sg, [[-2.4, .815], [-2.4, .905], [-2.0, .905], [-2.0, .815]], 'smoke', { ...zq, from: 'red' }); }
      for (let i = 0; i < 6; i++) b.strip('dk2', 'x', -1, [[s * .37, .725 + i * .032], [s * .78, .725 + i * .032]], .0025, .001, { step: .06 });
    });
    b.cut('x', -1, rpoly(sym([[.01, .905, .001], [.348, .905, .01], [.348, .705, .01], [.01, .705, .001]]), .01), 'blk', zr); const px = X(0, .80); plate(b, px - .012, .79, -1); b.box('chrome', [X(0, .915) - .010, .918, 0], [.022, .018, .70], .007);
   
  }
  b.box('steel', [xr + .14, .285, .52], [.40, .045, .085], .02); b.box('dark', [xr - .058, .285, .52], [.008, .032, .07], .003);
  wiper(b, 1, .12, .963, .60, 1.02); wiper(b, 1, -.50, .968, 0, .995);
  interior(b, { dx: .72, dy: .945, dw: .68, sz: -.37, sr: .19, st: .45, sy: .50, hb: .56, seats: [[-.02, .37, .52], [-.02, -.37, .52], [-.88, 0, 1.3]], fx: 1.0, rx: wag ? -2.1 : -1.5, fy: .26 });
  b.both(s => { b.box('seat', [-.33, 1.18, s * .37], [.09, .15, .26], .04); b.box('seat', [-1.18, 1.14, s * .36], [.09, .12, .24], .04); });
  if (wag) b.box('dark', [-1.68, .66, 0], [1.0, .03, 1.35], .01); else b.box('dark', [-1.42, 1.0, 0], [.50, .02, 1.3], .005);
  return fin(b, wag ? 'suprema' : 'omega', { R, wid: .20, FX, RX, tf: .745, tail: new V3(xr - .10, .285, .52), plate: 'ABC-1995', forro: [wag ? -2.4 : -1.85, 1.05, .8] });
}

/* ===== HATCH ESPORTIVO 2.0 1993 ===== */
function kadett() {
  const b = new B(), R = .298, FX = 1.25, RX = -1.27, xr = -2.035, xf = 2.035;
  // lateral: saia, vinco baixo, porta quase reta e ombro curto; alargamento em volta das rodas
  const base = pf([[0, -.050], [.03, -.022], [.075, -.012], [.13, -.012], [.165, -.034], [.23, -.032], [.36, -.012], [.52, 0], [.66, 0], [.80, -.008], [.90, -.020], [1, -.038]]);
  const pch = pf([[0, -.060], [.06, -.030], [.16, -.010], [.30, -.002], [.50, 0], [.66, 0], [.80, -.008], [.90, -.020], [1, -.038]]);
  const side = (t, x) => { const y = .19 + .69 * t; let a = 0; for (const w of [FX, RX]) a = max(a, 1 - smooth(.345, .455, hypot(x - w, y - .30))); a *= smooth(.20, .31, y); const k = max(smooth(1.50, 1.62, x), smooth(1.52, 1.64, -x)), q = lerp(max(base(t), lerp(base(t), -.004, a)), pch(t), k); return q + .012 * a * (1 - .75 * k); };
  shell(b, {
    R, ax: [FX, RX], ar: .34, xf, xr, step: .092, er: [.085, .06], zn: .8, nF: 9,
    rows: [0, .03, .075, .13, .165, .23, .33, .44, .54, .64, .74, .84, .92, 1],
    top: [[-2.035, .885], [-1.93, .918], [-1.84, .945], [-1.78, .975], [-1.32, 1.283], [-1.26, 1.314], [-1.15, 1.334], [-.9, 1.362], [-.6, 1.383], [-.35, 1.389], [-.12, 1.378], [-.02, 1.360], [.07, 1.322], [.76, .958], [.84, .936], [1.0, .918], [1.3, .872], [1.6, .812], [1.85, .748], [2.035, .690]],
    bow: [[-2.03, 0], [-1.8, -.03], [-1.3, -.05], [-1.0, 0], [-.25, 0], [.05, .13], [.8, .19], [1.2, .13], [1.6, .07], [2.035, 0]],
    belt: [[-2.035, .86], [-1.8, .905], [-1.2, .915], [-.4, .902], [.4, .878], [.85, .852], [1.2, .815], [1.55, .760], [1.8, .708], [2.035, .640]],
    hw: [[xr, .735], [-1.93, .775], [-1.8, .800], [-1.5, .818], [-1.0, .826], [0, .829], [1.0, .825], [1.45, .812], [1.7, .790], [1.88, .755], [1.98, .715], [2.035, .68]],
    gw: [[xr, .66], [-1.9, .70], [-1.6, .735], [-.8, .757], [.4, .757], [.9, .745], [1.4, .72], [1.75, .68], [2.035, .57]],
    sill: [[-2.035, .285], [-1.6, .235], [-1.0, .19], [1.0, .185], [1.55, .195], [2.035, .205]], crown: [[-2.03, .015], [-1.2, .03], [0, .034], [.8, .028], [2.035, .026]],
    rs: [[-2.03, .05], [0, .034], [1.0, .038], [2.035, .06]], rr: [[-2.03, .05], [-1, .06], [.5, .06], [2.035, .05]], rc: [[-2.03, .05], [-1, .08], [.3, .08], [2.035, .07]], tum: [[-2.03, .42], [-1.2, .44], [0, .42], [2.03, .42]],
    side, gc: .14, wf: [1.62, .085, 2.3], lf: pf([[.2, -.05], [.29, -.008], [.40, 0], [.50, -.006], [.548, -.016], [.57, -.030], [.66, -.066], [.70, -.085]]),
    wr: [-1.72, .06, 2.4], lr: pf([[.25, -.05], [.36, -.006], [.48, 0], [.575, -.012], [.61, -.035], [.75, -.060], [.88, -.095], [.95, -.10]]),
  });
  arch(b, FX, .334, { y: .305, ry: .335, y0: .272, lip: .026 }); arch(b, RX, .334, { y: .305, ry: .318, y0: .272, lip: .026, sq: .94 });
  for (const w of [FX, RX]) for (const d of [-1, 1]) b.both(s => b.cut('z', s, [[w + d * .336, .274], [w + d * .362, .14], [w + d * .2, .14], [w + d * .2, .274]], null, { nmin: -1, min: .5, zone: ['side'] })); // corta a ponta da saia rente ao pneu
  // vidros laterais nivelados: porta longa e vidro traseiro grande, coluna traseira larga na cor do carro
  const W = pf([[.80, .892], [.3, .908], [-.5, .926], [-1.4, .944]]), T1 = pf([[.05, 1.262], [-.12, 1.300], [-.4, 1.316], [-.8, 1.304], [-1.15, 1.268]]), ins = .020;
  const O = rpoly([[.735, W(.735), .03], [.055, T1(.05), .07], [-.12, T1(-.12), .06], [-.45, T1(-.45), .2], [-.8, T1(-.8), .2], [-1.10, T1(-1.10), .06], [-1.375, W(-1.375), .05], [-.5, W(-.5), .2]], .03);
  b.both(s => { b.cut('z', s, O, 'rub', { zone: ['side'] }); b.strip('blk', 'z', s, O, .012, .005, { closed: true, step: .07 }); });
  const g = (p, r) => windowS(b, p, { from: 'rub', r: r ?? .025 });
  g([[.645, W(.64) + ins], [.055, 1.242, .06], [-.12, T1(-.12) - ins, .06], [-.405, T1(-.405) - ins], [-.420, W(-.42) + ins]]);
  g([[-.495, W(-.495) + ins], [-.48, T1(-.48) - ins], [-.8, T1(-.8) - ins, .1], [-1.085, T1(-1.085) - ins, .05], [-1.33, W(-1.33) + ins, .045]]);
  windowX(b, 1, sym([[.03, 1.327, .001], [.24, 1.322, .15], [.42, 1.306, .1], [.525, 1.285, .06], [.675, .948, .06], [.03, .944, .001]]), { rub: .016 });
  windowX(b, -1, sym([[.03, 1.268, .001], [.27, 1.264, .15], [.50, 1.250, .07], [.585, 1.0, .07], [.03, .988, .001]]), { rub: .020 });
  for (let i = 1; i < 11; i++) { const y = lerp(1.0, 1.26, i / 11); b.strip('dk2', 'x', -1, [[-.52, y], [.52, y]], .0025, 0, { step: .12 }); }
  // vãos: porta, capô e tampa
  gapS(b, [[.735, W(.735) - .005], [.742, .80], [.742, .40], [.725, .318]]); gapS(b, [[-.452, W(-.452) - .005], [-.452, .40], [-.44, .318]]); gapS(b, [[.725, .318], [-.44, .318]]);
  b.strip('gap', 'y', 1, openS(crv([[0, 1.955], [.36, 1.93], [.56, 1.86], [.635, 1.68], [.675, 1.2], [.69, .87]])).map(p => [p[1], p[0]]), .008, 0, { step: .05 });
  b.strip('gap', 'x', -1, openS([[0, .600], [.335, .600], [.345, .872], [.605, .905], [.632, .98], [.555, 1.27], [.53, 1.288], [0, 1.303]].map(p => p)), .008, 0, { step: .035 });
  { const c = circ(-1.50, .775, .062, 22).map(p => p); b.strip('gap', 'z', 1, c, .005, 0, { closed: true, step: .03 }); } // bocal do tanque
  // borrachão lateral com filete, na altura do vinco dos para-choques
  b.both(s => { for (const [x0, x1] of [[.895, .755], [.728, -.438], [-.466, -.905]]) { b.strip('blk', 'z', s, [[x0, .500], [x1, .500]], .058, .012, { step: .1 }); b.strip('dk2', 'z', s, [[x0, .500], [x1, .500]], .022, .015, { step: .1 }); } });
  b.both(s => { for (const [x, y] of [[-.335, .812]]) { const h = b.at('z', s, x, y); b.cut('z', s, rpoly([[x - .082, y - .024], [x + .082, y - .024], [x + .082, y + .024], [x - .082, y + .024]], .015), 'blk', { zone: ['side'] }); b.box('blk', [x + .005, y + .005, h.p[2] + s * .005], [.132, .022, .016], .007); const k = b.at('z', s, x + .02, y - .05); b.lathe('steel', [[0, .003], [.009, .002], [.0105, 0]], k.p, [0, 0, s], 12); } });
  mirror(b, .605, .905, 'paint2t', { s: [.10, .105, .175] });
  // capô: duas grelhas de ar
  b.both(s => {
    const V = rpoly([[1.215, s * .205], [1.215, s * .475], [1.375, s * .455], [1.375, s * .205]], .018); b.cut('y', 1, V, 'dk2', { zone: ['side'], nmin: .3 }); b.strip('blk', 'y', 1, V, .012, .005, { closed: true, step: .05 });
    for (let i = 0; i < 4; i++) { const x = 1.240 + i * .0365; b.strip('blk', 'y', 1, [[x, s * .218], [x, s * (.462 - i * .004)]], .019, .007, { step: .08 }); }
  });
  // frente: faróis largos de lente lisa, pisca na ponta
  const zf = { zone: ['front', 'side'], nmin: .02, min: 1.6 }, z1 = .305, z2 = .758;
  b.both(s => {
    const H = rpoly([[s * z1, .568], [s * z1, .662], [s * .52, .672], [s * z2, .670], [s * z2, .574]], .010);
    b.cut('x', 1, grow(H, .008), 'blk', zf);
    b.cut('x', 1, [[s * .628, .5], [s * .638, .8], [s * .95, .8], [s * .95, .5]], 'tmpA', { ...zf, from: 'blk' });
    b.cut('x', 1, H, 'amber', { ...zf, from: 'tmpA' });
    b.cut('x', 1, H, 'lamp2', { ...zf, from: 'blk', push: .042 });
    for (const t of b.tri) if (t.mat === 'tmpA') t.mat = 'blk';
    b.strip('blk', 'x', 1, [[s * .628, .568], [s * .636, .668]], .008, .003);
    for (const [z, r] of [[.385, .038], [.52, .042]]) { const h = b.at('x', 1, s * z, .616); b.lathe('silver', [[r, 0], [r * .8, -.02], [r * .3, -.034], [0, -.036]].reverse(), h.p.map((q, i) => q - h.n[i] * .006), [1, 0, s * .08], 20); }
  });
  const GR = rpoly(sym([[.01, .664, .001], [.282, .658, .012], [.282, .574, .012], [.01, .572, .001]]), .012); b.cut('x', 1, GR, 'blk', zf);
  for (const y of [.592, .640]) b.strip('dk2', 'x', 1, [[-.275, y], [0, y], [.275, y]], .010, .007, { step: .06 });
  b.strip('paint2t', 'x', 1, [[-.282, .616], [0, .616], [.282, .616]], .020, .010, { step: .05 });
  // para-choque envolvente na cor do carro
  b.strip('gap', 'x', 1, openS([[0, .543], [.35, .543], [.62, .544], [.755, .546]]), .008, 0, { step: .05 }); b.both(s => b.strip('gap', 'z', s, [[1.98, .546], [1.655, .548], [1.63, .47]], .008, 0));
  b.strip('blk', 'x', 1, [[-.745, .492], [-.5, .490], [0, .488], [.5, .490], [.745, .492]], .052, .013, { step: .05 }); b.both(s => b.strip('blk', 'z', s, [[1.93, .492], [1.60, .497]], .052, .013, { step: .04 }));
  b.cut('x', 1, rpoly(sym([[.01, .432, .001], [.70, .432, .02], [.68, .408, .012], [.01, .408, .001]]), .01), 'blk', zf);
  b.cut('x', 1, rpoly(sym([[.01, .375, .001], [.335, .375, .02], [.305, .262, .02], [.01, .262, .001]]), .02), 'blk', zf); for (let i = 0; i < 3; i++) b.strip('dk2', 'x', 1, [[-.31, .29 + i * .030], [.31, .29 + i * .030]], .008, .006);
  b.both(s => { const F = rpoly([[s * .425, .285], [s * .43, .368], [s * .625, .368], [s * .605, .285]], .015); b.cut('x', 1, grow(F, .012), 'blk', zf); b.cut('x', 1, F, 'lens2', { ...zf, from: 'blk', push: .03 }); });
  b.strip('blk', 'x', 1, [[-.60, .232], [-.3, .228], [.3, .228], [.60, .232]], .034, .020, { step: .06 });
  plate(b, (b.at('x', 1, 0, .43)?.p[0] ?? 2.035) + .028, .435, 1);
  // traseira
  const zr = { zone: ['rear', 'side'], nmin: .02, min: 1.55 }, zr0 = { zone: ['rear', 'side'], nmin: .02, deep: .655 }, X = (z, y) => b.at('x', -1, z, y)?.p[0] ?? xr;
  b.strip('gap', 'x', -1, openS([[0, .592], [.5, .592], [.755, .592]]), .008, 0, { step: .05 }); b.both(s => b.strip('gap', 'z', s, [[-1.99, .592], [-1.66, .590], [-1.635, .50]], .008, 0));
  b.strip('blk', 'x', -1, [[-.765, .500], [-.5, .500], [.5, .500], [.765, .500]], .052, .013, { step: .05 }); b.both(s => b.strip('blk', 'z', s, [[-1.95, .500], [-1.615, .500]], .052, .013, { step: .04 }));
  b.both(s => {
    const y0 = .655, y1 = .842, P = rpoly([[s * .365, y0], [s * .365, y1], [s * .92, y1 + .004], [s * .92, y0]], .014), Pz = rpoly([[-2.3, y0], [-2.3, y1 + .004], [-1.845, y1 - .004], [-1.835, y0]], .016);
    for (const [ax, sg, Q, lo] of [['x', -1, P, 0], ['z', s, Pz, 1]]) {
      const zq = lo ? zr0 : { ...zr, deep: 1.85 }; b.cut(ax, sg, Q, 'red', zq); b.strip('blk', ax, sg, lo ? Q : rpoly([[s * .738, y1 + .002, 0], [s * .365, y1], [s * .365, y0], [s * .738, y0, 0]], .014), .010, .004, { step: .04, deep: lo ? .725 : 0 });
      const h = (a, c, m, z0, z9) => b.cut(ax, sg, lo ? [[-2.5, a], [-2.5, c], [-1.7, c], [-1.7, a]] : [[s * z0, a], [s * z0, c], [s * z9, c], [s * z9, a]], m, { ...zq, from: 'red' });
      h(.782, .9, 'amber', .505, .95); if (!lo) h(.782, .9, 'white', .3, .50);
    }
    for (let i = 0; i < 4; i++) b.strip('dk2', 'x', -1, [[s * .375, .682 + i * .034], [s * .72, .682 + i * .034]], .0025, .001, { step: .06 });
    b.strip('dk2', 'x', -1, [[s * .502, .664], [s * .502, .834]], .004, .001);
  });
  b.cut('x', -1, rpoly(sym([[.01, .842, .001], [.322, .842, .02], [.322, .655, .02], [.01, .655, .001]]), .02), 'blk', zr); const px = X(0, .745); b.box('blk', [X(0, .835) - .006, .838, 0], [.03, .022, .50], .008); plate(b, px - .012, .742, -1);
  // aerofólio pequeno no topo da tampa
  { const rows = [], n = 14; for (let i = 0; i <= n; i++) { const q = -1 + 2 * i / n, z = q * .540, e = Math.pow(abs(q), 6), hA = b.at('y', 1, -1.235, z * .97), y = (hA ? hA.p[1] : 1.3) - .012 * e, k = 1 - .35 * e; const o = -.03 * q * q, L = .150 * k;
      rows.push([[-1.215 - o, y - .012], [-1.235 - o, y + .008], [-1.29 - o, y + .013], [-1.235 - L * .85 - o, y + .009], [-1.235 - L - o, y + .001], [-1.235 - L * 1.02 - o, y - .008], [-1.235 - L * .9 - o, y - .016], [-1.30 - o, y - .022 - .01 * e], [-1.25 - o, y - .035]].map(p => [p[0], p[1], z])); }
    loft(b, 'paint2t', rows); b.box('red', [-1.405, rows[7][5][1] - .013, 0], [.012, .010, .26], .003); }
  // escape, limpadores, interior
  b.lathe('steel', [[.021, 0], [.024, .002], [.0255, .006], [.0255, .34]], [xr - .045, .255, .44], [1, 0, 0], 18); b.lathe('dark', [[.0215, 0], [0, .001]], [xr - .038, .255, .44], [-1, 0, 0], 14); b.lathe('dark', [[.021, 0], [.021, .08]], [xr - .044, .255, .44], [1, 0, 0], 14);
  wiper(b, 1, -.10, .955, -.55, .995); wiper(b, 1, .46, .955, .03, .985); wiper(b, -1, .0, .995, .36, 1.045);
  b.strip('blk', 'y', 1, [[.02, -.02], [.02, .02]], .02, .003);
  interior(b, { dx: .60, dy: .885, dw: .66, sz: -.35, sr: .185, st: .45, sy: .47, hb: .56, seats: [[-.12, .35, .50], [-.12, -.35, .50], [-.92, 0, 1.2]], fx: .9, rx: -1.45, fy: .25 });
  b.both(s => { b.box('seat', [-.42, 1.13, s * .35], [.09, .15, .25], .04); b.box('seat', [-.14, .565, s * .35 + .215], [.46, .10, .07], .03); b.box('seat', [-.14, .565, s * .35 - .215], [.46, .10, .07], .03); });
  b.box('dark', [-1.52, .885, 0], [.60, .02, 1.18], .005);
  return fin(b, 'kadett', { R, wid: .185, FX, RX, tf: .720, tail: new V3(xr - .05, .255, .44), plate: 'ABC-1993', forro: [-1.80, 1.0, .72] });
}
/* ===== 147, CORCEL II, DEL REY, PALIO E MAREA ===== */
// peças comuns destes cinco
const EXT = { zone: ['front', 'side'], nmin: .02 }, EXR = { zone: ['rear', 'side'], nmin: .02 };
const FXd = (b, z, y, d) => b.at('x', 1, z, y)?.p[0] ?? d, RXd = (b, z, y, d) => b.at('x', -1, z, y)?.p[0] ?? d;
// farol de lente lisa: contorno H (z,y), refletores redondos [z,y,r]
function farolP(b, H, refl, o = {}) {
  b.both(s => { const P = rpoly(H.map(p => [p[0] * s, p[1], p[2]]), o.r ?? .012), z = { ...EXT, min: o.min };
    b.cut('x', 1, grow(P, o.aba ?? .008), 'blk', z); b.cut('x', 1, P, 'lamp2', { ...z, from: 'blk', push: .030 });
    if (o.aro) b.strip(o.aro, 'x', 1, grow(P, .010), .012, .010, { closed: true, step: .05 });
    for (const [zz, y, r] of refl) { const h = b.at('x', 1, s * zz, y); if (h) { b.lathe('silver', [[r, 0], [r * .8, -.02], [r * .3, -.034], [0, -.036]].reverse(), h.p.map((q, i) => q - h.n[i] * .004), [1, 0, s * .06], 22); b.lathe('lamp', [[0, .004], [r * .3, .003], [r * .32, 0]], h.p.map((q, i) => q - h.n[i] * .022), [1, 0, s * .06], 14); } } });
}
const recX = (b, sg, z0, y0, z1, y1, m, o = {}) => b.both(s => b.cut('x', sg, rpoly([[s * z0, y0], [s * z0, y1], [s * z1, y1], [s * z1, y0]], o.r ?? .01), m, { ...(sg > 0 ? EXT : EXR), ...o }));
const recZ = (b, x0, y0, x1, y1, m, o = {}) => b.both(s => b.cut('z', s, rpoly([[x0, y0], [x0, y1], [x1, y1], [x1, y0]], o.r ?? .01), m, { zone: ['front', 'rear', 'side'], nmin: .02, ...o }));
function escapeT(b, xr, y, z) { b.lathe('steel', [[.019, 0], [.0215, .002], [.023, .006], [.023, .30]], [xr - .03, y, z], [1, 0, 0], 18); b.lathe('dark', [[.0195, 0], [0, .001]], [xr - .023, y, z], [-1, 0, 0], 14); }
function desemb(b, y0, y1, w0, w1) { for (let i = 1; i < 10; i++) { const y = lerp(y0, y1, i / 10), w = lerp(w0, w1, i / 10); b.strip('dk2', 'x', -1, [[-w, y], [w, y]], .0025, 0, { step: .12 }); } }
function macaneta(b, x, y) { b.both(s => { const h = b.at('z', s, x, y); if (!h) return; b.cut('z', s, rpoly([[x - .075, y - .022], [x + .075, y - .022], [x + .075, y + .022], [x - .075, y + .022]], .014), 'blk', { zone: ['side'] }); b.box('blk', [x + .004, y + .004, h.p[2] + s * .005], [.122, .021, .016], .007); }); }
const cabeca = (b, x, y, z = .34) => b.both(s => b.box('seat', [x, y, s * z], [.08, .14, .24], .04));

function f147() {
  const b = new B(), R = .281, FX = 1.13, RX = -1.095, xr = -1.80, xf = 1.755;
  const side = pf([[0, -.055], [.10, -.028], [.25, -.010], [.42, 0], [.60, 0], [.635, -.010], [.80, -.016], [.92, -.024], [1, -.036]]);
  shell(b, {
    R, ax: [FX, RX], ar: .32, xf, xr, step: .092, er: [.05, .05], zn: .74,
    top: [[xr, .860], [-1.775, .895], [-1.73, .935], [-1.44, 1.268], [-1.39, 1.300], [-1.30, 1.318], [-.9, 1.341], [-.5, 1.350], [-.2, 1.342], [-.08, 1.322], [.0, 1.286], [.54, .938], [.63, .914], [1.0, .888], [1.4, .848], [1.62, .815], [xf, .785]],
    bow: [[xr, 0], [-1.7, -.02], [-1.3, -.04], [-1.0, 0], [-.25, 0], [0, .08], [.6, .10], [1.1, .05], [xf, 0]],
    belt: [[xr, .835], [-1.5, .872], [-.5, .878], [.4, .868], [.8, .852], [1.3, .815], [1.6, .780], [xf, .750]],
    hw: [[xr, .705], [-1.68, .738], [-1.3, .762], [0, .770], [1.1, .766], [1.45, .752], [1.65, .730], [xf, .712]],
    gw: [[xr, .64], [-1.5, .675], [-.8, .695], [.4, .695], [1.0, .680], [xf, .63]],
    sill: [[xr, .34], [-1.45, .28], [-1.0, .215], [1.0, .21], [1.45, .27], [xf, .32]], crown: [[xr, .012], [-1, .026], [0, .03], [.7, .024], [xf, .018]],
    rs: [[xr, .04], [0, .030], [xf, .04]], rr: [[xr, .045], [-1, .055], [.5, .055], [xf, .04]], rc: [[xr, .05], [-1, .07], [.3, .07], [xf, .05]], tum: [[xr, .33], [0, .36], [xf, .38]],
    side: t => side(t), gc: .12, wf: [1.5, .030], lf: pf([[.3, -.03], [.45, 0], [.70, 0], [.78, -.012]]), wr: [-1.55, .025], lr: pf([[.3, -.02], [.45, 0], [.80, 0], [.90, -.01]]),
  });
  arch(b, FX, .322, { y: .292, ry: .318, y0: .25 }); arch(b, RX, .322, { y: .292, ry: .300, y0: .25 });
  const wy = .905;
  windowS(b, [[.475, wy, .03], [.02, 1.222, .04], [-.12, 1.262, .06], [-.50, 1.268, .02], [-.50, wy, .02]], { rub: .010, r: .02 });
  windowS(b, [[-.585, wy, .02], [-.585, 1.268, .02], [-1.17, 1.250, .05], [-1.36, wy + .015, .05]], { rub: .012, r: .03 });
  b.both(s => b.strip('blk', 'z', s, [[.285, wy], [.245, 1.055]], .016, .005));
  windowX(b, 1, sym([[.03, 1.278, .001], [.50, 1.260, .06], [.60, .965, .05], [.03, .952, .001]]), { rub: .016 });
  windowX(b, -1, sym([[.03, 1.236, .001], [.50, 1.226, .06], [.565, .985, .06], [.03, .975, .001]]), { rub: .016 }); desemb(b, .985, 1.23, .52, .46);
  gapS(b, [[.60, .285], [.60, .78], [.575, .885]]); gapS(b, [[-.545, .885], [-.545, .285]]); gapS(b, [[.60, .285], [-.545, .285]]);
  b.strip('gap', 'y', 1, openS([[0, 1.725], [.52, 1.715], [.60, 1.66], [.625, 1.1], [.615, .70]]).map(p => [p[1], p[0]]), .008, 0, { step: .05 });
  b.strip('gap', 'x', -1, openS([[0, .520], [.565, .520], [.585, .56], [.600, .93], [.535, 1.250], [0, 1.255]]), .008, 0, { step: .04 });
  macaneta(b, -.445, .80); mirror(b, .47, .895, 'blk', { s: [.07, .095, .15] });
  // friso fino e saia preta
  b.both(s => { for (const [a, c] of [[1.72, 1.475], [.775, .612], [.588, -.533], [-.557, -.745], [-1.445, -1.74]]) b.strip('blk', 'z', s, [[a, .545], [c, .545]], .034, .010, { step: .1 }); b.strip('blk', 'z', s, [[.77, .232], [-.73, .232]], .04, .005, { step: .1 }); });
  // frente: máscara preta com faróis quase quadrados
  b.cut('x', 1, rpoly(sym([[.01, .728, .001], [.695, .722, .02], [.695, .540, .02], [.01, .540, .001]]), .02), 'blk', { ...EXT, min: 1.4 });
  farolP(b, [[.430, .553], [.430, .712], [.640, .710], [.640, .553]], [[.535, .632, .070]], { min: 1.4, r: .022, aro: 'steel' });
  for (let i = 0; i < 8; i++) b.strip('dk2', 'x', 1, [[-.405, .558 + i * .0205], [0, .558 + i * .0205], [.405, .558 + i * .0205]], .009, .012, { step: .1 });
  gear(b, 'steel', [FXd(b, 0, .635, 1.74) + .008, .635, 0], [1, 0, 0], .026, .006);
  bumper(b, 'blk', 1, { x: 1.815, w: .775, r: .09, ret: .20, bow: .030, y: .432, prof: blade(.120, .032) }); bumper(b, 'steel', 1, { x: 1.822, w: .778, r: .09, ret: .16, bow: .030, y: .452, prof: blade(.026, .034) });
  b.both(s => { b.box('amber', [1.845, .418, s * .52], [.022, .038, .15], .006); });
  plate(b, 1.862, .425, 1);
  // traseira
  bumper(b, 'blk', -1, { x: 1.862, w: .775, r: .09, ret: .22, bow: .025, y: .445, prof: blade(.120, .032) }); bumper(b, 'steel', -1, { x: 1.869, w: .778, r: .09, ret: .18, bow: .025, y: .465, prof: blade(.026, .034) });
  recX(b, -1, .455, .560, .672, .700, 'blk', { r: .014 }); recX(b, -1, .465, .570, .662, .690, 'red', { from: 'blk' }); recX(b, -1, .465, .640, .575, .690, 'amber', { from: 'red' }); recX(b, -1, .465, .570, .530, .628, 'white', { from: 'red' });
  b.both(s => { b.strip('dk2', 'x', -1, [[s * .465, .634], [s * .662, .634]], .006, .003); b.strip('dk2', 'x', -1, [[s * .580, .572], [s * .580, .688]], .006, .003); });
  plate(b, RXd(b, 0, .635, xr) - .012, .640, -1); b.box('blk', [RXd(b, 0, .72, xr) - .008, .722, 0], [.03, .022, .34], .006);
  escapeT(b, xr, .275, .36); wiper(b, 1, -.08, .965, -.50, 1.00); wiper(b, 1, .44, .965, .02, .995);
  b.geo('dk2', new THREE.CylinderGeometry(.002, .003, .62, 6).rotateZ(.35), [.52, 1.16, -.64]);
  interior(b, { dx: .50, dy: .865, dw: .60, sz: -.32, sr: .185, st: .5, sy: .46, hb: .50, seats: [[-.16, .32, .48], [-.16, -.32, .48], [-.90, 0, 1.12]], fx: .8, rx: -1.35, fy: .26 }); cabeca(b, -.45, 1.06, .32);
  b.box('dark', [-1.42, .84, 0], [.44, .02, 1.1], .005);
  return fin(b, 'f147', { R, wid: .150, FX, RX, tf: .676, tail: new V3(xr - .04, .275, .36), plate: 'ABC-1979', black: 1, forro: [-1.66, .85, .70] });
}

function corcelao(dr, bel) { // Corcel II (traseira caída), Del Rey duas portas (três volumes) e a perua Belina
  const b = new B(), R = .290, FX = 1.385, RX = -1.055, xr = bel ? -2.24 : dr ? -2.235 : -2.20, xf = 2.165;
  const side = pf([[0, -.060], [.09, -.032], [.22, -.012], [.42, 0], [.60, 0], [.64, -.012], [.80, -.016], [.92, -.024], [1, -.036]]);
  const topF = [[.80, .958], [.90, .938], [1.4, .902], [1.85, .860], [xf, .820]];
  shell(b, {
    R, ax: [FX, RX], ar: .33, xf, xr, step: .11, er: [.045, .045], zn: .8,
    top: bel ? [[xr, .790], [-2.225, .845], [-2.18, .900], [-2.10, .965], [-1.68, 1.262], [-1.60, 1.303], [-1.48, 1.326], [-1.1, 1.342], [-.5, 1.350], [-.1, 1.345], [.08, 1.326], [.17, 1.292], ...topF] : dr ? [[xr, .905], [-2.15, .925], [-1.8, .942], [-1.50, .955], [-1.40, .985], [-1.05, 1.272], [-.97, 1.308], [-.8, 1.328], [-.4, 1.345], [-.1, 1.345], [.08, 1.326], [.17, 1.292], ...topF]
      : [[xr, .880], [-2.12, .900], [-1.9, .915], [-1.76, .932], [-1.67, .962], [-.88, 1.274], [-.76, 1.304], [-.5, 1.330], [-.2, 1.345], [0, 1.338], [.10, 1.318], [.18, 1.284], ...topF],
    bow: [[xr, 0], ...(bel ? [[-2.1, -.05], [-1.6, -.05], [-1.2, 0]] : [[-1.8, 0], [-1.45, -.06], [-.9, -.07]]), [-.5, 0], [-.1, 0], [.18, .10], [.8, .13], [1.3, .06], [xf, 0]],
    belt: [[xr, bel ? .765 : .862], ...(bel ? [[-2.12, .870]] : []), [-1.7, .895], [-1.0, .905], [-.3, .895], [.6, .888], [1.1, .872], [1.7, .838], [xf, .790]],
    hw: [[xr, .755], [-2.08, .795], [-1.7, .820], [-1.0, .832], [.4, .832], [1.4, .828], [1.85, .808], [2.08, .785], [xf, .765]],
    gw: [[xr, .67], [-1.8, .715], [-1.0, .745], [.5, .745], [1.0, .735], [1.8, .70], [xf, .66]],
    sill: [[xr, .35], [-1.6, .28], [-.98, .215], [1.1, .21], [1.75, .27], [xf, .32]], crown: [[xr, bel ? .02 : .014], [-1, .026], [0, .03], [.8, .024], [xf, .016]],
    rs: [[xr, .04], [0, .032], [xf, .042]], rr: [[xr, .045], [-1, .06], [.5, .06], [xf, .045]], rc: [[xr, .05], [-1, .08], [.3, .08], [xf, .055]], tum: [[xr, .42], [-1.0, bel ? .38 : dr ? .36 : .42], [0, .38], [xf, .40]],
    side: t => side(t), gc: .12, wf: [1.85, .035], lf: pf([[.3, -.03], [.48, 0], [.56, 0], [.80, -.040]]), wr: [-1.9, .03], lr: pf([[.3, -.03], [.48, 0], [.80, -.012], [.90, -.005]]),
  });
  arch(b, FX, .335, { y: .300, ry: .328, y0: .25, lip: dr ? .024 : undefined }); arch(b, RX, .335, { y: .300, ry: .305, y0: .25, lip: dr ? .024 : undefined });
  const wy = .930, O = { rub: .008, trim: .012, r: .025 };
  if (dr) {
    windowS(b, [[.61, wy, .03], [.13, 1.235, .05], [.0, 1.268, .08], [-.42, 1.276, .02], [-.42, wy, .02]], O);
    windowS(b, bel ? [[-.490, wy, .02], [-.490, 1.277, .02], [-1.40, 1.262, .07], [-1.70, 1.000, .06], [-1.72, wy, .04]] : [[-.490, wy, .02], [-.490, 1.274, .02], [-.83, 1.262, .05], [-1.10, wy, .035]], O);
    b.both(s => { b.strip('blk', 'z', s, [[-.455, wy], [-.455, 1.274]], .050, .003); if (bel) b.strip('blk', 'z', s, [[-1.02, wy], [-.99, 1.270]], .012, .006); });
  } else {
    windowS(b, [[.61, wy, .03], [.13, 1.232, .05], [.0, 1.265, .08], [-.42, 1.272, .02], [-.42, wy, .02]], O);
    windowS(b, [[-.505, wy, .02], [-.505, 1.270, .02], [-.70, 1.250, .08], [-1.17, 1.030, .06], [-1.24, wy, .04]], O);
  }
  b.both(s => b.strip('blk', 'z', s, [[.39, wy], [.34, 1.08]], .014, .005));
  windowX(b, 1, sym([[.03, 1.290, .001], [.490, 1.270, .06], [.610, .988, .05], [.03, .972, .001]]), { rub: .010, trim: .014 });
  if (bel) { windowX(b, -1, sym([[.03, 1.288, .001], [.50, 1.272, .07], [.625, .985, .07], [.03, .972, .001]]), { rub: .012, trim: .016 }); desemb(b, .99, 1.27, .58, .47); }
  else if (dr) { windowX(b, -1, sym([[.03, 1.245, .001], [.54, 1.226, .06], [.60, 1.000, .05], [.03, .990, .001]]), { rub: .010, trim: .014 }); desemb(b, 1.0, 1.24, .56, .50); }
  else { windowY(b, [[.02, -.885, .001], [.50, -.87, .07], [.60, -1.50, .08], [.32, -1.578, .05], [.02, -1.60, .001]], .06, .012, .013); for (let i = 1; i < 11; i++) { const x = lerp(-.95, -1.52, i / 11); b.strip('dk2', 'y', 1, [[x + .035, -.48], [x, 0], [x + .035, .48]], .0025, 0, { step: .12 }); } }
  b.both(s => b.strip('chrome', 'z', s, dr ? [[.65, .945], [.115, 1.268], [-.02, 1.296], [-.5, 1.302], ...(bel ? [[-1.40, 1.292], [-1.52, 1.262]] : [[-.80, 1.286], [-.93, 1.255]])] : [[.65, .945], [.115, 1.266], [-.02, 1.294], [-.45, 1.298], [-.70, 1.278]], .009, .008, { step: .07 }));
  // vãos
  const saia = .275; gapS(b, [[.815, saia], [.815, .80], [.795, .895]]);
  { gapS(b, [[-.462, .905], [-.462, saia]]); gapS(b, [[.815, saia], [-.462, saia]]); }
  b.strip('gap', 'y', 1, openS([[0, 2.12], [.56, 2.10], [.645, 2.04], [.68, 1.5], [.685, .90]]).map(p => [p[1], p[0]]), .008, 0, { step: .05 });
  if (bel) { b.strip('gap', 'x', -1, openS([[0, .580], [.400, .580], [.410, .830], [.670, .880], [.560, 1.310], [0, 1.322]]), .008, 0, { step: .04 }); b.strip('gap', 'z', -1, circ(-1.50, .770, .062, 22), .006, 0, { closed: true, step: .03 }); }
  else b.strip('gap', 'y', 1, openS(dr ? [[0, -1.52], [.60, -1.48], [.645, -1.55], [.63, -2.18]] : [[0, -1.70], [.32, -1.685], [.60, -1.64], [.645, -1.72], [.62, -2.15]]).map(p => [p[1], p[0]]), .008, 0, { step: .05 });
  b.both(s => b.strip('paint2t', 'y', 1, [[2.05, s * .30], [1.4, s * .32], [1.0, s * .34]], .014, .004, { step: .08 }));
  macaneta(b, -.335, .815);
  if (dr) mirror(b, .60, .905, 'blk', { s: [.08, .10, .165] }); else mirror(b, .60, .905, 'blk', { s: [.07, .09, .15] });
  // friso lateral: borracha com filete cromado
  b.both(s => { const l = dr ? [[1.02, .828], [.802, -.449], [-.475, -.690]] : [[2.02, 1.755], [1.02, .828], [.802, -.449], [-.475, -.690], [-1.42, -2.05]]; for (const [a, c] of l) { b.strip('blk', 'z', s, [[a, .560], [c, .560]], dr ? .050 : .034, .011, { step: .1 }); b.strip('chrome', 'z', s, [[a, .560], [c, .560]], .010, .015, { step: .1 }); } b.strip('blk', 'z', s, [[1.02, .240], [-.69, .240]], .040, .006, { step: .1 }); });
  // frente
  const xg = FXd(b, 0, .66, xf);
  b.cut('x', 1, rpoly(sym([[.01, .752, .001], [.752, .744, .02], [.752, .560, .02], [.01, .560, .001]]), .018), 'blk', { ...EXT, min: 1.8 });
  if (dr) { // grade de filetes em pé com moldura cromada, farol largo e pisca na ponta
    farolP(b, [[.395, .572], [.395, .732], [.650, .730], [.650, .572]], [[.525, .652, .066]], { min: 1.8, r: .012, aro: 'chrome' });
    if (bel) for (let i = 0; i < 4; i++) b.strip('paint2t', 'x', 1, [[-.365, .590 + i * .045], [0, .590 + i * .045], [.365, .590 + i * .045]], .024, .020, { step: .08 });
    else for (let i = -16; i <= 16; i++) b.strip('steel', 'x', 1, [[i * .0218, .575], [i * .0218, .738]], .0065, .014, { step: .08 });
    if (!bel) b.strip('chrome', 'x', 1, rpoly(sym([[.01, .752, .001], [.365, .749, .01], [.365, .563, .01], [.01, .563, .001]]), .012), .014, .018, { closed: true, step: .06 }); b.box(bel ? 'paint2t' : 'chrome', [xg + .010, .768, 0], [.03, .016, .76], .006);
    { const c = bel ? 'amber' : 'lens2'; recX(b, 1, .658, .572, .84, .732, 'silver', { from: 'blk', deep: 2.04, r: .002 }); recX(b, 1, .658, .572, .84, .732, 'silver', { deep: 2.04, r: .002 }); recZ(b, 2.04, .574, 2.30, .732, 'silver', { deep: .70, r: .002 }); b.both(s => { for (let i = 0; i < 6; i++) { const y = .590 + i * .026; b.strip('steel', 'x', 1, [[s * .662, y], [s * .762, y]].sort((a, c) => a[0] - c[0]), .010, .003, { step: .04 }); b.strip('steel', 'z', s, [[2.045, y], [2.150, y]], .010, .003, { step: .05 }); } b.strip('dk2', 'x', 1, [[s * .655, .572], [s * .655, .732]], .007, .010);  }); }
  } else { // Corcel: grade preta de filetes deitados
    farolP(b, [[.440, .574], [.440, .730], [.700, .727], [.700, .574]], [[.570, .652, .066]], { min: 1.8, r: .016, aro: 'steel' });
    for (let i = 0; i < 6; i++) b.strip(i % 5 ? 'dk2' : 'steel', 'x', 1, [[-.415, .582 + i * .030], [0, .582 + i * .030], [.415, .582 + i * .030]], .012, .014, { step: .1 });
    recZ(b, 2.04, .590, 2.30, .715, 'amber', { deep: .70 });
  }
  if (dr) { const g = new THREE.SphereGeometry(1, 20, 12).scale(.052, .026, .010); b.geo('chrome', g, [xg + .020, .658, 0], [1, 0, 0]); b.geo('ovalF', new THREE.SphereGeometry(1, 20, 12).scale(.045, .020, .011), [xg + .0215, .658, 0], [1, 0, 0]); } else gear(b, 'chrome', [xg + .014, .656, 0], [1, 0, 0], .028, .006);
  const lam = blade(dr ? .105 : .128, dr ? .042 : .034), m = dr ? 'blk' : 'chrome'; if (dr) { mats().ovalF ??= S('#1b3f8f', .25, .2); }
  bumper(b, m, 1, { x: 2.225, w: .838, r: .09, ret: .24, bow: .035, y: .452, prof: lam }); bumper(b, dr ? 'dk2' : 'blk', 1, { x: 2.232, w: .842, r: .09, ret: .24, bow: .035, y: .462, prof: blade(.040, dr ? .030 : .036) });
  bumper(b, m, -1, { x: -xr + .055, w: .832, r: .09, ret: .26, bow: .03, y: .462, prof: lam }); bumper(b, dr ? 'steel' : 'blk', -1, { x: -xr + .062, w: .836, r: .09, ret: .26, bow: .03, y: dr ? .500 : .472, prof: blade(dr ? .022 : .040, dr ? .050 : .036) });
  if (!dr) b.both(s => b.box('amber', [2.262, .425, s * .56], [.016, .034, .15], .005));
  plate(b, 2.282, .435, 1);
  // traseira
  if (bel) { // duas filas: vermelho em cima, laranja e branco embaixo
    recX(b, -1, .420, .590, .84, .800, 'blk', { r: .010, deep: -xr - .16 }); recZ(b, xr - .1, .590, xr + .115, .800, 'blk', { deep: .60, r: .006 }); recX(b, -1, .432, .602, .84, .788, 'red', { from: 'blk', deep: -xr - .16, r: .002 }); recZ(b, xr - .1, .602, xr + .105, .788, 'red', { from: 'blk', deep: .60, r: .002 });
    recX(b, -1, .600, .602, .84, .690, 'amber', { from: 'red', deep: -xr - .16, r: .002 }); recZ(b, xr - .1, .602, xr + .105, .690, 'amber', { from: 'red', deep: .72, r: .002 }); recX(b, -1, .432, .602, .590, .705, 'white', { from: 'red', r: .002 }); b.both(s => { b.strip('dk2', 'x', -1, [[s * .595, .602], [s * .595, .788]], .008, .004); b.strip('dk2', 'x', -1, [[s * .432, .705], [s * .74, .698]], .005, .003); });
    wiper(b, -1, .05, .975, .40, 1.05); b.lathe('chrome', [[0, .02], [.014, .016], [.018, 0]], [RXd(b, 0, .845, xr) - .002, .845, 0], [-1, 0, .001], 12);
  } else if (dr) { // lanternas largas divididas em faixas
    recX(b, -1, .400, .585, .76, .815, 'blk', { r: .014, deep: -xr - .06 }); recX(b, -1, .410, .595, .84, .805, 'red', { from: 'blk', r: .002 }); recX(b, -1, .410, .595, .84, .805, 'red', { deep: -xr - .10, r: .002 }); recZ(b, xr - .1, .595, xr + .10, .805, 'red', { deep: .60, r: .002 }); recX(b, -1, .410, .740, .80, .805, 'amber', { from: 'red' }); recZ(b, xr - .1, .740, xr + .095, .805, 'amber', { from: 'red', deep: .66 }); recX(b, -1, .410, .595, .505, .735, 'white', { from: 'red' });
    b.both(s => { for (const y of [.648, .692, .738]) b.strip('chrome', 'x', -1, [[s * .412, y], [s * .755, y]], .005, .004, { step: .06 }); });
    b.cut('x', -1, rpoly(sym([[.01, .805, .001], [.385, .805, .01], [.385, .595, .01], [.01, .595, .001]]), .01), 'blk', { ...EXR, nmin: .3 }); b.strip('chrome', 'x', -1, rpoly(sym([[.01, .808, .001], [.388, .808, .01], [.388, .592, .01], [.01, .592, .001]]), .012), .010, .008, { closed: true, step: .06 });
  } else { // Corcel II: retângulos altos nas pontas
    recX(b, -1, .455, .600, .745, .790, 'blk', { r: .016 }); recX(b, -1, .467, .612, .733, .778, 'red', { from: 'blk' }); recX(b, -1, .600, .612, .733, .778, 'amber', { from: 'red', r: .002 }); recX(b, -1, .467, .612, .600, .665, 'white', { from: 'red', r: .002 });
    b.both(s => { b.strip('chrome', 'x', -1, rpoly([[s * .455, .600], [s * .455, .790], [s * .745, .790], [s * .745, .600]], .016), .010, .009, { closed: true, step: .05 }); for (const y of [.665, .72]) b.strip('dk2', 'x', -1, [[s * .468, y], [s * .732, y]], .004, .003); });
    b.box('blk', [RXd(b, 0, .775, xr) - .008, .778, 0], [.03, .022, .42], .006);
  }
  plate(b, RXd(b, 0, bel ? .74 : .69, xr) - .014, bel ? .725 : .690, -1, 0);
  escapeT(b, xr, .285, .44); wiper(b, 1, -.06, .985, -.50, 1.02); wiper(b, 1, .50, .985, .06, 1.015);
  b.geo('chrome', new THREE.CylinderGeometry(.002, .003, .64, 6).rotateZ(.2), [1.02, 1.22, -.70]);
  interior(b, { dx: .66, dy: .895, dw: .64, sz: -.35, sr: .19, st: .5, sy: .47, hb: .50, seats: [[-.06, .35, .52], [-.06, -.35, .52], [-.80, 0, 1.18]], fx: .95, rx: -1.3, fy: .27 }); cabeca(b, -.35, 1.07, .35);
  b.box('dark', [bel ? -1.55 : dr ? -1.22 : -1.38, bel ? .80 : .895, 0], [bel ? .85 : dr ? .40 : .62, .02, 1.16], .005);
  return fin(b, bel ? 'belina' : dr ? 'delrey' : 'corcel', { R, wid: .170, FX, RX, tf: .722, tail: new V3(xr - .04, .285, .44), plate: bel ? 'ABC-1987' : dr ? 'ABC-1984' : 'ABC-1982', black: 1, forro: [bel ? -2.12 : dr ? -1.45 : -1.60, .93, .74] });
}

function palio() {
  const b = new B(), R = .290, FX = 1.155, RX = -1.206, xr = -1.82, xf = 1.88;
  const base = pf([[0, -.050], [.06, -.020], [.16, -.006], [.30, 0], [.52, .002], [.60, -.006], [.80, -.014], [.92, -.026], [1, -.042]]);
  const side = (t, x) => { const y = .19 + .72 * t; let a = 0; for (const w of [FX, RX]) a = max(a, 1 - smooth(.33, .48, hypot(x - w, y - .29))); return base(t) + .016 * a * smooth(.2, .3, y); };
  shell(b, {
    R, ax: [FX, RX], ar: .33, xf, xr, step: .080, er: [.13, .16], zn: .72,
    top: [[xr, .760], [-1.795, .850], [-1.755, .935], [-1.695, 1.015], [-1.60, 1.108], [-1.48, 1.212], [-1.36, 1.300], [-1.25, 1.356], [-1.12, 1.390], [-.9, 1.416], [-.6, 1.434], [-.3, 1.440], [-.05, 1.432], [.10, 1.408], [.20, 1.368], [.90, 1.000], [.98, .972], [1.15, .938], [1.38, .884], [1.58, .815], [1.74, .735], [1.84, .655], [xf, .600]],
    bow: [[xr, 0], [-1.74, -.07], [-1.5, -.12], [-1.2, -.07], [-.9, 0], [-.3, 0], [.05, .12], [.9, .20], [1.3, .15], [1.6, .08], [xf, 0]],
    belt: [[xr, .740], [-1.74, .870], [-1.6, .960], [-1.4, .965], [-1.0, .930], [-.2, .912], [.5, .893], [.95, .865], [1.3, .815], [1.6, .735], [xf, .560]],
    hw: [[xr, .560], [-1.76, .640], [-1.66, .705], [-1.5, .755], [-1.25, .790], [-.9, .803], [.6, .803], [1.15, .797], [1.42, .765], [1.62, .715], [1.78, .645], [xf, .57]],
    gw: [[xr, .50], [-1.7, .59], [-1.5, .635], [-1.0, .705], [.4, .725], [.95, .705], [1.3, .67], [1.6, .60], [xf, .47]],
    sill: [[xr, .245], [-1.7, .215], [-1.5, .200], [-1.05, .180], [1.0, .175], [1.5, .180], [xf, .21]], crown: [[xr, .03], [-1.3, .040], [-.6, .038], [.2, .036], [.9, .034], [xf, .034]],
    rs: [[xr, .10], [-1.5, .08], [0, .05], [.9, .055], [xf, .08]], rr: [[xr, .10], [-1.5, .11], [-1, .09], [.5, .07], [xf, .06]], rc: [[xr, .09], [-1.5, .13], [-1, .11], [.3, .09], [xf, .08]], tum: [[xr, .36], [-1.3, .40], [0, .43], [xf, .43]],
    side, gc: .18, wf: [1.45, .115, 2.2], lf: pf([[.2, -.045], [.30, -.006], [.42, 0], [.50, -.004], [.56, -.030], [.64, -.055], [.74, -.095]]),
    wr: [-1.45, .100, 2.2], lr: pf([[.25, -.06], [.36, -.006], [.48, 0], [.545, 0], [.575, -.022], [.75, -.030], [.95, -.045]]),
  });
  arch(b, FX, .325, { y: .295, ry: .328, y0: .24, lip: .022 }); arch(b, RX, .325, { y: .295, ry: .322, y0: .25, lip: .022 });
  const W = pf([[.8, .880], [.3, .902], [-.4, .918], [-1.0, .930], [-1.3, .945]]), rb = { rub: .012, r: .03 };
  // duas portas: vidro da porta e o lateral traseiro de ponta redonda
  windowS(b, [[.72, W(.72), .03], [.16, 1.262, .08], [.02, 1.318, .10], [-.375, 1.340, .02], [-.375, W(-.375), .02]], rb);
  windowS(b, [[-.485, W(-.485), .02], [-.485, 1.342, .02], [-.88, 1.326, .10], [-1.09, 1.248, .12], [-1.215, 1.050, .10], [-1.215, W(-1.2), .07]], rb);
  b.both(s => b.strip('blk', 'z', s, [[-.430, W(-.43) + .004], [-.430, 1.338]], .100, .004));
  windowX(b, 1, sym([[.03, 1.372, .001], [.50, 1.342, .08], [.665, 1.005, .07], [.03, .992, .001]]), { rub: .018 });
  windowX(b, -1, sym([[.03, 1.330, .001], [.40, 1.312, .12], [.575, 1.060, .12], [.40, .985, .10], [.03, .965, .001]]), { rub: .030 }); desemb(b, .995, 1.30, .50, .40);
  // vincos das portas, tampa do tanque e saia
  gapS(b, [[.700, .285], [.705, .70], [.690, .870]]); gapS(b, [[-.430, W(-.43) - .01], [-.432, .70], [-.415, .50], [-.365, .32], [-.340, .285]]); gapS(b, [[.700, .285], [-.340, .285]]);
  b.strip('gap', 'y', 1, openS(crv([[.48, 1.600], [.555, 1.45], [.635, 1.05], [.660, .88]])).map(p => [p[1], p[0]]), .008, 0, { step: .05 });
  for (const s of [-1, 1]) b.strip('gap', 'y', 1, openS([[.96, s * .43], [1.30, s * .40], [1.60, s * .33]]), .004, 0, { step: .06 });
  b.strip('gap', 'x', -1, openS([[0, .600], [.44, .602], [.480, .65], [.500, .80], [.545, .935], [.600, 1.060], [.42, 1.345], [0, 1.366]]), .008, 0, { step: .04 });
  { const c = circ(-1.385, .800, .066, 24); b.strip('gap', 'z', -1, c, .006, 0, { closed: true, step: .03 }); b.strip('gap', 'z', -1, circ(-1.385, .800, .030, 16), .004, 0, { closed: true, step: .03 }); }
  b.both(s => { const zz = q => b.at('z', s, q, .795).p[2]; b.strip('dk2', 'z', s, circ(-.310, .795, 1, 18).map(([x, y]) => [-.310 + (x + .310) * .070, .795 + (y - .795) * .026]), .006, .001, { closed: true, step: .03 }); b.box('paint2t', [-.310, .800, zz(-.31) + s * .012], [.125, .026, .022], .010); b.lathe('dk2', [[0, .006], [.010, .005], [.011, 0]], [-.375, .725, b.at('z', s, -.375, .725).p[2]], [0, 0, s], 10); });
  mirror(b, .640, .905, 'paint2t', { s: [.10, .115, .18] });
  b.both(s => { for (const [a, c] of [[.850, .708], [.692, -.405], [-.440, -.830]]) b.strip('blk', 'z', s, [[a, .505], [c, .505]], .036, .012, { step: .1 }); });
  // frente: farol comprido de ponta fina, pisca claro na ponta de fora e fenda fina com barra na cor
  const z = { ...EXT, min: 1.40 };
  farolP(b, [[.270, .652, .012], [.330, .690, .04], [.46, .716, .06], [.655, .738, .035], [.680, .668, .04], [.61, .598, .04], [.42, .592, .05], [.300, .624, .03]], [[.45, .653, .046]], { min: 1.36 });
  b.both(s => { b.cut('x', 1, rpoly([[s * .555, .57], [s * .590, .76], [s * .78, .76], [s * .78, .57]], .01), 'chrome', { ...z, min: 1.25, from: 'lamp2' }); b.strip('dk2', 'x', 1, [[s * .552, .600], [s * .588, .722]], .005, .002, { step: .03 }); });
  b.cut('x', 1, rpoly(sym([[.01, .668, .001], [.235, .660, .02], [.225, .606, .02], [.01, .600, .001]]), .018), 'blk', z);
  b.strip('paint2t', 'x', 1, [[-.215, .632], [0, .636], [.215, .632]], .018, .012, { step: .05 }); gear(b, 'chrome', [FXd(b, 0, .700, 1.82) + .004, .700, 0], [1, 0, .0], .024, .006);
  b.strip('gap', 'x', 1, openS([[0, .572], [.30, .570], [.56, .570], [.70, .580]]), .007, 0, { step: .05 });
  b.cut('x', 1, rpoly(sym([[.01, .372, .001], [.33, .372, .04], [.30, .255, .04], [.01, .250, .001]]), .03), 'blk', z); for (let i = 0; i < 2; i++) b.strip('paint2t', 'x', 1, [[-.30, .290 + i * .042], [0, .290 + i * .042], [.30, .290 + i * .042]], .014, .008, { step: .08 });
  b.both(s => b.cut('x', 1, rpoly([[s * .390, .372], [s * .600, .366], [s * .585, .278], [s * .410, .268]], .03), 'dk2', { ...z, min: 1.3 }));
  b.strip('blk', 'x', 1, [[-.60, .505], [-.3, .502], [0, .502], [.3, .502], [.60, .505]], .042, .012, { step: .05 }); b.both(s => b.strip('blk', 'z', s, [[1.500, .505], [1.72, .505]], .042, .012, { step: .05 }));
  plate(b, FXd(b, 0, .43, xf) + .024, .430, 1);
  // traseira: lanterna em gota que nasce no canto do vidro e abraça a lateral
  const zr = { ...EXR, min: 1.2 };
  b.both(s => {
    b.cut('x', -1, rpoly([[s * .518, .680, .04], [s * .514, .800, .06], [s * .545, .930, .08], [s * .600, 1.045, .012], [s * .655, 1.035, .02], [s * .735, .930, .05], [s * .742, .800, .05], [s * .705, .670, .05], [s * .640, .622, .05], [s * .560, .625, .04]], .035), 'red', { ...EXR, deep: 1.46, nmin: .03 });
    b.cut('x', -1, [[s * .4, .820], [s * .4, .905], [s * .9, .905], [s * .9, .820]], 'amber', { ...EXR, from: 'red', deep: 1.40, nmin: .02 });
    b.cut('x', -1, circ(s * .572, .860, .034, 18).map(q => q), 'white', { ...zr, from: 'amber' });
  });
  b.strip('gap', 'x', -1, openS([[0, .582], [.40, .582], [.66, .590]]), .007, 0, { step: .05 }); b.strip('blk', 'x', -1, [[-.58, .520], [-.3, .518], [.3, .518], [.58, .520]], .042, .012, { step: .05 }); b.both(s => b.strip('blk', 'z', s, [[-1.555, .520], [-1.70, .520]], .042, .012, { step: .05 }));
  b.strip('blk', 'x', -1, [[-.54, .268], [0, .262], [.54, .268]], .034, .010, { step: .06 });
  b.box('paint2t', [RXd(b, 0, .700, xr) - .008, .700, 0], [.030, .030, .34], .010); plate(b, RXd(b, 0, .41, xr) - .020, .415, -1);
  escapeT(b, xr + .13, .205, .36); wiper(b, 1, .04, 1.012, -.50, 1.055); wiper(b, 1, .55, 1.016, .06, 1.045); wiper(b, -1, 0, .992, .32, 1.030);
  { const x = .10, y = b.at('y', 1, x, 0).p[1]; b.lathe('blk', [[0, .02], [.012, .016], [.018, 0]], [x, y - .002, 0], [0, 1, 0], 12); b.geo('blk', new THREE.CylinderGeometry(.0018, .003, .40, 6).rotateZ(.86), [x - .15, y + .14, 0]); }
  interior(b, { dx: .62, dy: .890, dw: .62, sz: -.34, sr: .185, st: .42, sy: .49, hb: .55, seats: [[-.10, .34, .50], [-.10, -.34, .50], [-.82, 0, 1.12]], fx: .9, rx: -1.3, fy: .25 }); cabeca(b, -.40, 1.15, .34); cabeca(b, -1.09, 1.10, .32);
  b.box('dark', [-1.30, .90, 0], [.36, .02, 1.02], .005);
  return fin(b, 'palio', { R, wid: .172, FX, RX, tf: .690, tail: new V3(xr + .08, .205, .36), plate: 'ABC-1997', forro: [-1.62, .95, .85] });
}

function marea() {
  const b = new B(), R = .305, FX = 1.345, RX = -1.195, xr = -2.165, xf = 2.205;
  const base = pf([[0, -.055], [.06, -.022], [.16, -.006], [.30, 0], [.52, .002], [.62, -.006], [.80, -.012], [.92, -.024], [1, -.040]]);
  shell(b, {
    R, ax: [FX, RX], ar: .345, xf, xr, step: .11, er: [.11, .09], zn: .8,
    top: [[xr, .965], [-2.10, 1.000], [-1.85, 1.020], [-1.70, 1.034], [-1.60, 1.066], [-1.12, 1.316], [-1.02, 1.352], [-.8, 1.388], [-.5, 1.412], [-.2, 1.418], [.02, 1.402], [.16, 1.362], [.24, 1.322], [.95, .985], [1.04, .958], [1.3, .925], [1.6, .872], [1.88, .800], [2.08, .728], [xf, .665]],
    bow: [[xr, 0], [-1.95, -.02], [-1.6, -.12], [-1.1, -.12], [-.7, 0], [-.1, 0], [.18, .15], [.95, .22], [1.4, .16], [1.8, .09], [xf, 0]],
    belt: [[xr, .930], [-1.8, .972], [-1.1, .968], [-.3, .945], [.5, .918], [1.0, .888], [1.4, .845], [1.75, .780], [2.0, .705], [xf, .620]],
    hw: [[xr, .715], [-2.05, .775], [-1.85, .825], [-1.5, .855], [-.8, .868], [.6, .868], [1.3, .860], [1.65, .835], [1.88, .795], [2.05, .735], [xf, .655]],
    gw: [[xr, .635], [-1.95, .69], [-1.5, .75], [-.7, .785], [.5, .785], [1.05, .77], [1.5, .735], [1.85, .67], [xf, .55]],
    sill: [[xr, .29], [-1.7, .235], [-1.05, .185], [1.1, .18], [1.75, .195], [xf, .215]], crown: [[xr, .022], [-1, .032], [0, .036], [.9, .030], [xf, .030]],
    rs: [[xr, .06], [0, .042], [1, .05], [xf, .07]], rr: [[xr, .06], [-1, .08], [.5, .075], [xf, .05]], rc: [[xr, .06], [-1, .10], [.3, .10], [xf, .08]], tum: [[xr, .48], [-1.2, .46], [0, .43], [xf, .43]],
    side: t => base(t), gc: .18, wf: [1.75, .125, 2.2], lf: pf([[.2, -.05], [.31, -.008], [.43, 0], [.52, -.010], [.60, -.045], [.68, -.085], [.74, -.110]]),
    wr: [-1.8, .085, 2.3], lr: pf([[.25, -.05], [.40, 0], [.56, 0], [.66, -.022], [.85, -.022], [.97, 0]]),
  });
  arch(b, FX, .345, { y: .312, ry: .342, y0: .24, lip: .022 }); arch(b, RX, .345, { y: .312, ry: .335, y0: .24, lip: .022 });
  const W = pf([[.9, .932], [.4, .952], [-.3, .974], [-1.0, .994], [-1.6, 1.006]]), rb = { rub: .012, r: .03 };
  windowS(b, [[.80, W(.80), .03], [.19, 1.268, .07], [.02, 1.322, .08], [-.235, 1.336, .02], [-.235, W(-.235), .02]], rb);
  windowS(b, [[-.315, W(-.315), .02], [-.315, 1.337, .02], [-.72, 1.322, .08], [-.93, 1.262, .04], [-1.005, W(-1.0), .03]], rb);
  windowS(b, [[-1.065, W(-1.06), .012], [-.99, 1.235, .02], [-1.08, 1.195, .03], [-1.30, W(-1.30) + .010, .03]], { rub: .008, r: .02 });
  b.both(s => { b.strip('blk', 'z', s, [[.58, W(.58)], [.51, 1.085]], .018, .005); b.strip('chrome', 'z', s, [[.86, W(.86) - .012], [.2, W(.2) - .012], [-.5, W(-.5) - .012], [-1.28, W(-1.28) - .012]], .009, .007, { step: .08 }); });
  windowX(b, 1, sym([[.03, 1.340, .001], [.535, 1.310, .08], [.715, 1.000, .07], [.03, .985, .001]]), { rub: .016 });
  windowY(b, [[.02, -1.080, .001], [.52, -1.055, .09], [.650, -1.485, .09], [.35, -1.600, .05], [.02, -1.635, .001]], .06, .016); for (let i = 1; i < 10; i++) { const x = lerp(-1.12, -1.58, i / 10); b.strip('dk2', 'y', 1, [[x + .03, -.48], [x, -.2], [x, .2], [x + .03, .48]], .0025, 0, { step: .12 }); }
  gapS(b, [[.875, .265], [.880, .72], [.835, .915]]); gapS(b, [[-.275, W(-.275) - .012], [-.275, .265]]); gapS(b, [[.875, .265], [-.84, .265]]); gapS(b, [[-1.055, W(-1.05) - .012], [-1.02, .84], [-.92, .66], [-.855, .48], [-.84, .265]]);
  b.strip('gap', 'y', 1, openS(crv([[0, 2.055], [.34, 2.03], [.53, 1.945], [.64, 1.70], [.70, 1.2], [.72, .94]])).map(p => [p[1], p[0]]), .008, 0, { step: .05 });
  b.strip('gap', 'y', 1, openS([[0, -1.71], [.33, -1.680], [.58, -1.60], [.625, -1.67], [.60, -2.08]]).map(p => [p[1], p[0]]), .008, 0, { step: .05 });
  b.both(s => { for (const x of [-.165, -.715]) { const h = b.at('z', s, x, .855); if (h) b.box('paint2t', [x, .855, h.p[2] + s * .010], [.17, .030, .026], .012); } });
  mirror(b, .72, .925, 'paint2t', { s: [.10, .11, .18] });
  b.both(s => { for (const [a, c] of [[.905, .890], [.862, -.262], [-.288, -.825]]) { b.strip('paint2t', 'z', s, [[a, .500], [c, .500]], .058, .012, { step: .1 }); b.strip('chrome', 'z', s, [[a, .522], [c, .522]], .007, .014, { step: .1 }); } });
  // frente: faróis estreitos e baixos, grade fina com barra cromada
  const z = { ...EXT, min: 1.72 };
  farolP(b, [[.270, .602, .02], [.272, .664, .02], [.50, .704, .04], [.690, .728, .03], [.722, .690, .03], [.660, .612, .03]], [[.36, .638, .032], [.47, .650, .036], [.575, .664, .036]], { min: 1.66 });
  b.both(s => b.cut('x', 1, rpoly([[s * .628, .58], [s * .660, .76], [s * .85, .76], [s * .85, .58]], .01), 'amber', { ...z, min: 1.5, from: 'lamp2' }));
  b.cut('x', 1, rpoly(sym([[.01, .672, .001], [.242, .662, .02], [.228, .600, .02], [.01, .596, .001]]), .016), 'blk', z); b.strip('chrome', 'x', 1, [[-.225, .634], [0, .636], [.225, .634]], .014, .010, { step: .05 }); gear(b, 'chrome', [FXd(b, 0, .635, 2.19) + .010, .636, 0], [1, 0, 0], .028, .006);
  b.strip('gap', 'x', 1, openS([[0, .566], [.34, .568], [.62, .580], [.78, .590]]), .007, 0, { step: .05 });
  b.cut('x', 1, rpoly(sym([[.01, .400, .001], [.40, .400, .03], [.36, .280, .03], [.01, .276, .001]]), .03), 'blk', z); for (let i = 0; i < 3; i++) b.strip('dk2', 'x', 1, [[-.35, .308 + i * .032], [0, .308 + i * .032], [.35, .308 + i * .032]], .010, .006, { step: .08 });
  b.both(s => { const F = rpoly([[s * .470, .290], [s * .470, .372], [s * .640, .372], [s * .615, .290]], .025); b.cut('x', 1, grow(F, .010), 'blk', z); b.cut('x', 1, F, 'lens2', { ...z, from: 'blk', push: .025 }); });
  b.strip('paint2t', 'x', 1, [[-.68, .500], [-.3, .498], [0, .498], [.3, .498], [.68, .500]], .050, .012, { step: .05 });
  plate(b, FXd(b, 0, .43, xf) + .028, .445, 1);
  // traseira: lanternas finas e compridas
  const zr = { ...EXR, min: 1.75 };
  b.both(s => { const P = rpoly([[s * .345, .735], [s * .350, .842], [s * .60, .882], [s * .70, .888], [s * .90, .888], [s * .90, .755]], .025); b.cut('x', -1, P, 'red', { ...EXR, deep: 1.965 }); b.strip('blk', 'x', -1, [[s * .72, .748], [s * .345, .735], [s * .350, .842], [s * .60, .882], [s * .72, .888]], .008, .004, { step: .04 }); b.strip('blk', 'z', s, [[-2.19, .755], [-1.965, .755], [-1.965, .888], [-2.19, .888]], .008, .004, { step: .03, deep: .68 });
    b.cut('x', -1, [[s * .3, .800], [s * .3, .845], [s * .95, .915], [s * .95, .840]], 'amber', { ...zr, from: 'red' }); b.cut('x', -1, [[s * .3, .73], [s * .3, .800], [s * .46, .806], [s * .46, .73]], 'white', { ...zr, from: 'red' });
    b.cut('z', s, rpoly([[-2.4, .753], [-2.4, .888], [-1.965, .888], [-1.965, .755]], .002), 'red', { ...EXR, deep: .62 }); b.cut('z', s, [[-2.4, .826], [-2.4, .915], [-1.9, .915], [-1.9, .834]], 'amber', { ...EXR, from: 'red', deep: .6 }); });
  b.strip('gap', 'x', -1, openS([[0, .600], [.45, .600], [.64, .603]]), .007, 0, { step: .05 }); b.both(s => b.strip('gap', 'z', s, [[-2.19, .604], [-1.76, .610]], .007, 0, { step: .03, deep: .66 })); b.strip('paint2t', 'x', -1, [[-.70, .515], [-.3, .513], [.3, .513], [.70, .515]], .050, .012, { step: .05 });
  b.box('chrome', [RXd(b, 0, .862, xr) - .010, .866, 0], [.030, .022, .50], .008); plate(b, RXd(b, 0, .77, xr) - .014, .772, -1);
  escapeT(b, xr, .245, .46); wiper(b, 1, -.04, 1.005, -.56, 1.04); wiper(b, 1, .54, 1.005, .04, 1.035);
  interior(b, { dx: .72, dy: .925, dw: .68, sz: -.36, sr: .19, st: .42, sy: .49, hb: .56, seats: [[-.04, .36, .52], [-.04, -.36, .52], [-.84, 0, 1.22]], fx: 1.0, rx: -1.35, fy: .25 }); cabeca(b, -.34, 1.17, .36);
  b.box('dark', [-1.36, .965, 0], [.50, .02, 1.14], .005);
  return fin(b, 'marea', { R, wid: .195, FX, RX, tf: .745, tail: new V3(xr - .04, .245, .46), plate: 'ABC-1999', forro: [-1.70, 1.02, .90] });
}

// superfície fechada por fileiras de pontos (perfil fechado em j), normais médias
function loft(b, m, R) {
  const n = R.length, k = R[0].length, N = R.map((r, i) => r.map((p, j) => { const u = sub(R[min(n - 1, i + 1)][j], R[max(0, i - 1)][j]), v = sub(r[(j + 1) % k], r[(j + k - 1) % k]); return nrm(cr(v, u)); }));
  let c = [0, 1, 2].map(q => R[n >> 1].reduce((s, p) => s + p[q], 0) / k), M = R[n >> 1], s = 0; M.forEach((p, j) => { const d = sub(p, c), a = N[n >> 1][j]; s += d[0] * a[0] + d[1] * a[1] + d[2] * a[2]; }); if (s < 0) for (const r of N) for (const a of r) for (let q = 0; q < 3; q++) a[q] *= -1;
  const F = (i, j) => ({ p: R[i][j % k], n: N[i][j % k] }); for (let i = 0; i < n - 1; i++) for (let j = 0; j < k; j++) b.quad(m, F(i, j), F(i + 1, j), F(i + 1, j + 1), F(i, j + 1));
  for (const [i, s2] of [[0, -1], [n - 1, 1]]) for (let j = 1; j < k - 1; j++) b.tri3(m, R[i][0], R[i][j], R[i][j + 1], [0, 0, s2 * Math.sign(R[n - 1][0][2] - R[0][0][2])]);
}

/* ---------- Montagem final ---------- */
const S = (color, roughness, metalness, o) => new THREE.MeshStandardMaterial({ color, roughness, metalness, ...o });
let MATS;
function mats() {
  return MATS ??= {
    chrome: S('#e8eaec', .10, 1), steel: S('#b9bcbf', .32, .85), alloy: S('#c9ccd0', .28, .8), silver: S('#f2f4f6', .16, 1, { side: 2 }), mir: S('#cfd6dc', .04, 1), white: S('#ece9de', .35, 0),
    blk: S('#17181a', .55, .05), rub: S('#0c0c0d', .45, 0, { side: 2 }), rubs: S('#0c0c0d', .6, 0), dk2: S('#101112', .6, .1), dark: S('#0b0b0c', .95, 0, { side: 2 }), seat: S('#2b2623', .8, 0), gap: S('#050505', .9, 0, { polygonOffset: true, polygonOffsetFactor: -2, polygonOffsetUnits: -2, side: 2 }),
    tire: S('#161617', .86, 0), drum: S('#3a3a3b', .7, .5), glass: S('#1b2624', .03, .1, { transparent: true, opacity: .42, depthWrite: false, envMapIntensity: 1.6 }), lens: S('#dfe8ee', .1, 0, { transparent: true, opacity: .35, depthWrite: false }),
  };
}
function toGeo(k) { const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(k.p, 3)); g.setAttribute('normal', new THREE.Float32BufferAttribute(k.n, 3)); if (k.u) g.setAttribute('uv', new THREE.Float32BufferAttribute(k.u, 2)); return mergeVertices(g, 1e-5); }
function pack(ch) { // prateleiras: menor quadrado
  const pad = .025, a = ch.slice().sort((p, q) => q.h - p.h); let best = null;
  for (let W = 2; W < 9; W += .05) { let x = pad, y = pad, h = 0, X = 0, ok = 1; const at = []; for (const c of a) { if (c.w + 2 * pad > W) { ok = 0; break; } if (x + c.w + pad > W) { x = pad; y += h + pad; h = 0; } at.push([c, x, y]); x += c.w + pad; X = max(X, x); h = max(h, c.h); } if (!ok) continue; const H = y + h + pad, s = max(W, H); if (!best || s < best.s) best = { s, at }; }
  for (const [c, x, y] of best.at) { c.x = x; c.y = y; } return best.s;
}
const TW = id => id === 'opala' || id === 'caravan' ? 'opala' : id === 'omega' || id === 'suprema' ? 'omega' : id;
function fin(b, id, o) {
  const G = new THREE.Group(), M = { ...mats() }, U = G.userData, info = CAR_INFO[id];
  M.lamp = S('#e9f0f4', .06, 0, { transparent: true, opacity: .38, depthWrite: false, emissive: '#fff1cf', emissiveIntensity: 0 }); M.lamp2 = S('#dce6ec', .06, .1, { transparent: true, opacity: .34, depthWrite: false, emissive: '#fff1cf', emissiveIntensity: 0 }); M.lens2 = S('#e9eef0', .1, .1, { transparent: true, opacity: .4, depthWrite: false });
  M.red = S('#a30d0d', .14, 0, { emissive: '#ff1a0a', emissiveIntensity: .06 }); M.amber = S(/omega|suprema/.test(id) ? '#a84a06' : '#c9650a', .16, 0, { emissive: '#ff7a00', emissiveIntensity: .05 }); M.smoke = S('#4a1512', .12, 0, { emissive: '#ff5a10', emissiveIntensity: .02 });
  b.normals(50); const side = pack(b.charts), body = { p: [], n: [], u: [] }, blusa = [];
  for (const t of b.tri) {
    if (t.mat === 'paint' || t.mat === 'blusa') { const uv = t.v.map(v => [(t.ch.x + v.uv[0]) / side, (t.ch.y + v.uv[1]) / side]); t.v.forEach((v, i) => { body.p.push(...v.p); body.n.push(...v.n); body.u.push(...uv[i]); }); if (t.mat === 'blusa') blusa.push(uv); }
    else b.raw(t.mat, t.v);
  }
  const bg = toGeo(body); bg.computeBoundingSphere(); const mesh = new THREE.Mesh(bg, o.paint); mesh.castShadow = mesh.receiveShadow = true; mesh.name = 'lataria'; G.add(mesh); U.body = mesh;
  const fo = { p: [], n: [] }, [fa, fb, fy] = o.forro; for (let i = 0; i < body.p.length; i += 9) if (body.p[i + 1] > fy && body.p[i] > fa && body.p[i] < fb) for (let k = 0; k < 9; k++) { fo.p.push(body.p[i + k]); fo.n.push(body.n[i + k]); }
  const inn = new THREE.Mesh(toGeo(fo), S('#0d0d0e', .95, 0, { side: THREE.BackSide })); inn.name = 'forro'; inn.raycast = () => {}; G.add(inn);
  const paint2 = [];
  for (const k in b.bk) { if (!b.bk[k].p.length) continue; const m = new THREE.Mesh(toGeo(b.bk[k]), k === 'paint2t' ? null : M[k]); m.name = k; if (k === 'paint2t') paint2.push(m); if (!m.material && k !== 'paint2t') throw Error('material ' + k); if (/glass|lamp|lens/.test(k)) m.renderOrder = k === 'glass' ? 2 : 3; else m.castShadow = !/gap/.test(k); G.add(m); }
  // placa e nome em textura
  if (typeof document !== 'undefined') {
    const c = document.createElement('canvas'); c.width = 512; c.height = 320; const x = c.getContext('2d'); x.fillStyle = o.black ? '#101010' : '#c9cbcc'; x.fillRect(0, 0, 512, 166); x.strokeStyle = o.black ? '#d8d8d4' : '#2a2b2c'; x.lineWidth = 6; x.strokeRect(7, 7, 498, 152);
    x.fillStyle = o.black ? '#eeeeea' : '#131415'; x.textAlign = 'center'; x.textBaseline = 'middle'; x.font = 'bold 26px "Arial Narrow",Arial,sans-serif'; x.fillText('SP - SÃO PAULO', 256, 30); x.font = 'bold 104px "Arial Narrow","Helvetica Neue",Arial,sans-serif'; x.fillText(o.plate, 256, 102, 470);
    const tx = new THREE.CanvasTexture(c); tx.colorSpace = THREE.SRGBColorSpace; tx.anisotropy = 4;
    const p = [], n = [], u = []; for (const d of b.dec) { const [v0, v1] = d.k === 'plate' ? [1 - 166 / 320, 1] : [0.02, 1 - 170 / 320], a = d.w / 2, h = d.h / 2, r = d.sg; const q = (z, y, uu, vv) => { p.push(d.x + r * .0025, d.y + y, d.z + z); n.push(r, 0, 0); u.push(uu, vv); }; const L = r * a, Q = -r * a; q(L, -h, 0, v0); q(Q, -h, 1, v0); q(Q, h, 1, v1); q(L, -h, 0, v0); q(Q, h, 1, v1); q(L, h, 0, v1); }
    const m = new THREE.Mesh(toGeo({ p, n, u }), S('#ffffff', .35, .15, { map: tx, alphaTest: .4 })); m.name = 'placas'; G.add(m); U.plate = m;
  }
  // rodas
  // caminhões e trator: o.rodas = [{x,z,R,geos:[[material,BufferGeometry]],vira?}] (z já com o sinal do lado; geometria modelada para o lado +z)
  if (o.rodas) { U.wheels = []; for (const r of o.rodas) { const g = new THREE.Group(), i = new THREE.Group(); g.position.set(r.x, r.R, r.z); if (r.z < 0) i.rotation.y = PI; for (const [k, q] of r.geos) { const m = new THREE.Mesh(q, typeof k === 'string' ? M[k] : k); m.castShadow = k === 'tire'; m.name = 'roda_' + k; i.add(m); } g.add(i); g.userData.R = r.R; G.add(g); U.wheels.push(g); } }
  const w = o.rodas ? { bk: {} } : wheelGeo(TW(id), o.R, o.wid), geos = Object.entries(w.bk).map(([k, v]) => [k, toGeo(v)]); if (!o.rodas) U.wheels = [];
  if (!o.rodas) for (const [x, z] of [[o.FX, 1], [o.FX, -1], [o.RX, 1], [o.RX, -1]]) { const g = new THREE.Group(), i = new THREE.Group(); g.position.set(x, o.R, z * o.tf); if (z < 0) i.rotation.y = PI; for (const [k, q] of geos) { const m = new THREE.Mesh(q, M[k]); m.castShadow = k === 'tire'; m.name = 'roda_' + k; i.add(m); } g.add(i); G.add(g); U.wheels.push(g); }
  Object.assign(U, { id, wheelR: o.R, length: info.L, width: info.W, height: info.H, engineAt: info.engineAt, tail: o.tail, lamps: [M.lamp, M.lamp2], tails: [M.red], sinais: [M.amber, M.smoke], glass: M.glass, uvMetros: side, paint2, blusaUV: blusa });
  // pinta a "blusa" (só Kombi) num canvas usado como mapa: usa os triângulos uv
  U.pintarBlusa = (ctx, W, H = W, cor = info.blusa) => { if (!blusa.length) return false; ctx.fillStyle = ctx.strokeStyle = cor; ctx.lineWidth = 1.5; ctx.beginPath(); for (const t of blusa) { ctx.moveTo(t[0][0] * W, (1 - t[0][1]) * H); ctx.lineTo(t[1][0] * W, (1 - t[1][1]) * H); ctx.lineTo(t[2][0] * W, (1 - t[2][1]) * H); ctx.closePath(); } ctx.fill(); ctx.stroke(); return true; };
  return G;
}

export { B, fin, S, mats, toGeo, pf, rpoly, circ, crv, openS, mz, grow, rbox, latheZ, plate2, shell, arch, windowS, windowY, windowX, bumper, blade, seats, wheelSt, wiper, handle, mirror, plate, roundLamp, interior, wheelGeo, farolP, escapeT, loft, lerp, clamp, smooth };
export function buildCar(id, opts = {}) {
  if (!CARS.jacare) { Object.assign(CARS, VEIC1, VEIC2, VEIC3, VEIC4, VEIC5, VEIC6); }
  if (!CARS[id]) throw new Error('carro desconhecido: ' + id);
  const g = CARS[id](), U = g.userData, info = CAR_INFO[id], cor = info.cores[0].c;
  let p = opts.paint;
  if (!p) {
    p = new THREE.MeshPhysicalMaterial({ color: cor, roughness: .38, metalness: .05, clearcoat: 1, clearcoatRoughness: .05 });
    if (U.blusaUV.length && typeof document !== 'undefined') { const c = document.createElement('canvas'); c.width = c.height = 1024; const x = c.getContext('2d'); x.fillStyle = cor; x.fillRect(0, 0, 1024, 1024); U.pintarBlusa(x, 1024); const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 4; p.color.set('#fff'); p.map = t; }
  }
  U.body.material = p;
  // frisos e peças pequenas na cor do carro: cor sólida, sem o mapa de pintura
  const q = new THREE.MeshPhysicalMaterial({ color: p.map ? cor : p.color, roughness: .38, metalness: .05, clearcoat: 1, clearcoatRoughness: .05 });
  U.paint2Mat = q; for (const m of U.paint2) m.material = q; U.setCor = c => q.color.set(c);
  return g;
}
