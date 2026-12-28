// Veículos pesados. Usa as ferramentas de cars.js (import circular: só use dentro de funções).
import * as THREE from 'three';
import { B, fin, S, mats, toGeo, pf, rpoly, circ, crv, grow, plate2, arch, windowS, windowX, bumper, blade, wheelSt, wiper, handle, plate, roundLamp, lerp, clamp, smooth } from './cars.js';
export const INFO2 = {
  m1113: { nome: 'Mercedes-Benz L 1113 (1977)', L: 7.0, W: 2.35, H: 2.5, WB: 4.2, massa: 4300, cx: .80, area: 5.2, R: .51, motor: 'om352', engineAt: 'frente', cores: [{ n: 'Azul esverdeado', c: '#4d8f9b' }, { n: 'Azul', c: '#35618f' }, { n: 'Vermelho', c: '#a3201c' }, { n: 'Amarelo', c: '#dba722' }, { n: 'Verde', c: '#3d6a4c' }, { n: 'Branco', c: '#eceadf' }, { n: 'Laranja', c: '#cf5b1e' }, { n: 'Bege', c: '#ccbc93' }] },
  m1113b: { nome: 'Mercedes 1113 Baú Sadia (1980)', L: 9.35, W: 2.45, H: 3.52, WB: 4.52, massa: 7200, cx: .95, area: 7.9, R: .51, motor: 'om352', engineAt: 'frente', cores: [{ n: 'Azul Sadia', c: '#5fa3a8' }] },
  f4000: { nome: 'Ford F-4000 (1982)', L: 6.32, W: 2.12, H: 2.05, WB: 4.18, massa: 2550, cx: .65, area: 3.7, R: .39, motor: 'mwm4', engineAt: 'frente', cores: [{ n: 'Vermelho', c: '#a01d1b' }, { n: 'Branco', c: '#eceadf' }, { n: 'Azul', c: '#2b5486' }, { n: 'Verde', c: '#38624a' }, { n: 'Bege', c: '#c9b88f' }, { n: 'Prata', c: '#a9adb0' }, { n: 'Amarelo', c: '#d8a828' }] },
  valmet: { nome: 'Valmet 65 id (1978)', L: 3.35, W: 1.85, H: 2.1, WB: 1.95, massa: 2700, cx: .95, area: 2.6, R: .70, motor: 'mwm3', engineAt: 'frente', cores: [{ n: 'Amarelo Valmet', c: '#dca21a' }, { n: 'Vermelho', c: '#a8231c' }, { n: 'Azul', c: '#2a5688' }, { n: 'Verde', c: '#336245' }] },
};
const { sin, cos, PI, abs, min, max, hypot, sqrt, sign } = Math, V3 = THREE.Vector3;
const mz = p => p.map(q => [-q[0], q[1], q[2]]), sym = p => [...p, ...mz(p).reverse()];
const mat = () => { // materiais extras
  const M = mats(); if (M.mad1) return;
  M.mad1 = S('#8a5a30', .72, 0); M.mad2 = S('#7a4c27', .75, 0); M.mad3 = S('#98683a', .7, 0); M.mad4 = S('#4d3019', .8, 0); M.ferro = S('#1c1d1f', .6, .3); M.aro = S('#d4d3cb', .42, .1); M.bloco = S('#5b5e5e', .62, .25); M.bloco2 = S('#77797a', .5, .4); M.grade = S('#dcdedd', .28, .55); M.ferrug = S('#4a3a30', .8, .3); M.fren = S('#26272a', .7, .4);
  M.preto = S('#0e0e0f', .8, 0, { side: 2 }); M.plast = S('#3a3c3e', .5, .1);
};
// grade pintada com orientação certa: para fora do ponto (ou eixo) c
function pele(b, P, zone, c) { b.voteFn = T => { let s = 0; for (const t of T) { const p = t.v[0].p; s += t.n[0] * (p[0] - c[0]) + t.n[1] * (p[1] - c[1]) + t.n[2] * (p[2] - c[2]); } return s; }; b.grid(P, zone, null, null); b.voteFn = null; }
/* Cabine em anéis: cada nível é a planta (retângulo de cantos redondos) numa altura. */
function anel(l, nc, ns, nl) {
  const { xf, xr, w } = l, rf = l.rf, rr = l.rr, F = [], D = [], T = [], a = (cx, cz, r, g) => [cx + r * cos(g), cz + r * sin(g)], Q = PI / 4;
  for (let k = 0; k <= nc; k++) F.push(a(xf - rf, -(w - rf), rf, -Q + Q * k / nc)); for (let k = 1; k < ns; k++) F.push([xf, lerp(-(w - rf), w - rf, k / ns)]); for (let k = 0; k <= nc; k++) F.push(a(xf - rf, w - rf, rf, Q * k / nc));
  for (let k = 0; k <= nc; k++) D.push(a(xf - rf, w - rf, rf, Q + Q * k / nc)); for (let k = 1; k < nl; k++) D.push([lerp(xf - rf, xr + rr, k / nl), w]); for (let k = 0; k <= nc; k++) D.push(a(xr + rr, w - rr, rr, 2 * Q + Q * k / nc));
  for (let k = 0; k <= nc; k++) T.push(a(xr + rr, -(w - rr), rr, -3 * Q - Q * k / nc)); for (let k = 1; k < ns; k++) T.push([xr, lerp(-(w - rr), w - rr, k / ns)]); for (let k = 0; k <= nc; k++) T.push(a(xr + rr, w - rr, rr, 4 * Q - Q * k / nc));
  const xm = (xf + xr) / 2, g = q => { const v = clamp((q[0] - xm) / (xf - xm), 0, 1), z = q[1] * (1 - (l.taf ?? 0) * v * v); return [q[0] - (l.bow ?? 0) * v * v * (z / w) ** 2, l.y + (l.ty ?? 0) * v * v * v, z]; };
  return { F: F.map(g), D: D.map(g), T: T.map(g) };
}
function cabine(b, ls, dome, o = {}) {
  const A = ls.map(l => anel(l, 4, o.ns ?? 10, o.nl ?? 9)), my = (ls[0].y + ls[ls.length - 1].y) / 2, xm = (ls[0].xf + ls[0].xr) / 2, c = [xm, my, 0], esp = p => p.map(q => [q[0], q[1], -q[2]]);
  pele(b, A.map(a => a.F), 'front', c); pele(b, A.map(a => a.T), 'rear', c); pele(b, A.map(a => a.D), 'side', c); pele(b, A.map(a => esp(a.D)), 'side', c);
  const { F, D, T } = A[A.length - 1], E = esp(D), n = F.length - 1, m = D.length - 1, G = [];
  for (let j = 0; j <= m; j++) { const v = j / m, r = []; for (let i = 0; i <= n; i++) { const u = i / n, p = [0, 1, 2].map(k => (1 - v) * F[i][k] + v * T[i][k] + (1 - u) * E[j][k] + u * D[j][k] - (1 - u) * (1 - v) * F[0][k] - u * (1 - v) * F[n][k] - (1 - u) * v * T[0][k] - u * v * T[n][k]); p[1] += dome * Math.pow(16 * u * (1 - u) * v * (1 - v), .8); r.push(p); } G.push(r); }
  pele(b, G, 'roof', [xm, my, 0]);
}
// Casco por seções ao longo de x; pts [z,y] de baixo/fora até o centro/topo. cap: tampa da frente
function casco(b, secs, zone, c, cap, capz = 'front') {
  for (const s of [1, -1]) pele(b, secs.map(q => q.pts.map(p => [q.x - (q.dx ? q.dx(p[0], p[1]) : 0), p[1], p[0] * s])), zone, c);
  if (cap) { const q = secs[secs.length - 1], n = 8; for (const s of [1, -1]) { const G = q.pts.map((p, j) => Array.from({ length: n + 1 }, (_, k) => { const a = 1 - k / n, z = p[0] * a, yt = cap.y ? cap.y(z, p[1], j) : p[1]; return [q.x - (q.dx ? q.dx(z, yt) : 0) + (cap.f?.(z, yt) ?? 0) * (1 - a * a), yt, z * s]; })); pele(b, G, capz, [q.x - 1, q.pts[0][1], 0]); } }
}
// reamostra um traçado em n+1 pontos por comprimento
function rs(p, n) { const L = [0]; for (let i = 1; i < p.length; i++) L.push(L[i - 1] + hypot(p[i][0] - p[i - 1][0], p[i][1] - p[i - 1][1])); const o = []; let i = 0; for (let k = 0; k <= n; k++) { const t = L[L.length - 1] * k / n; while (i < p.length - 2 && L[i + 1] < t) i++; const u = (t - L[i]) / (L[i + 1] - L[i] || 1); o.push([lerp(p[i][0], p[i + 1][0], u), lerp(p[i][1], p[i + 1][1], u)]); } return o; }
const cil = (b, m, p, d, r, L, n = 16, r2 = r) => b.geo(m, new THREE.CylinderGeometry(r2, r, L, n).rotateX(PI / 2), p, d); // eixo ao longo de d, centro em p
function tubo(b, m, pts, r, n = 8, seg) { const c = new THREE.CatmullRomCurve3(pts.map(p => new V3(...p)), false, 'catmullrom', .15); b.geo(m, new THREE.TubeGeometry(c, seg ?? pts.length * 6, r, n)); }
const cx = (b, m, x, y, z, a, h, l, r = .008) => b.geo(m, r ? cv(a, h, l, r) : new THREE.BoxGeometry(a, h, l), [x, y, z]);
function cv(w, h, d, r) { r = min(r, w / 2.1, h / 2.1, d / 2.1); const s = new THREE.Shape([[-w / 2 + r, -h / 2], [w / 2 - r, -h / 2], [w / 2, -h / 2 + r], [w / 2, h / 2 - r], [w / 2 - r, h / 2], [-w / 2 + r, h / 2], [-w / 2, h / 2 - r], [-w / 2, -h / 2 + r]].map(p => new THREE.Vector2(...p))); const g = new THREE.ExtrudeGeometry(s, { depth: d, bevelEnabled: false }); g.translate(0, 0, -d / 2); return g; }
const barra = (b, m, p, q, w, h) => { const d = [q[0] - p[0], q[1] - p[1], q[2] - p[2]], L = hypot(...d); b.geo(m, new THREE.BoxGeometry(w, h, L), p.map((c, i) => c + d[i] / 2), d); };
// letras de traço, sem arquivo de fonte
const LET = { F: [[[1, 1], [0, 1], [0, 0]], [[0, .52], [.8, .52]]], O: [[[.2, 0], [0, .2], [0, .8], [.2, 1], [.8, 1], [1, .8], [1, .2], [.8, 0], [.2, 0]]], R: [[[0, 0], [0, 1], [.8, 1], [1, .85], [1, .6], [.8, .46], [0, .46]], [[.5, .46], [1, 0]]], D: [[[0, 0], [0, 1], [.7, 1], [1, .75], [1, .25], [.7, 0], [0, 0]]] };
function letra(b, m, c, x, y, z, w, h, e, prof) { for (const t of LET[c]) for (let i = 0; i < t.length - 1; i++) { const f = q => [x, y + (q[1] - .5) * (h - e), z - (q[0] - .5) * (w - e)], p = f(t[i]), q = f(t[i + 1]), d = [0, q[1] - p[1], q[2] - p[2]], L = hypot(...d); b.geo(m, new THREE.BoxGeometry(d[2] ? e : e, prof, L + e * .8).rotateZ(PI / 2 * (abs(d[1]) > 1e-6 && abs(d[2]) < 1e-6 ? 0 : 0)), [x, (p[1] + q[1]) / 2, (p[2] + q[2]) / 2], d, abs(d[1]) / L > .95 ? PI / 2 : 0); } }
function dizer(G, txt, w, h, p, ry, cor, font, fundo) { if (typeof document === 'undefined') return; const c = document.createElement('canvas'); c.width = 512; c.height = Math.round(512 * h / w); const x = c.getContext('2d'); if (fundo) { x.fillStyle = fundo; x.fillRect(0, 0, 512, c.height); } x.fillStyle = cor; x.textAlign = 'center'; x.textBaseline = 'middle'; x.font = font.replace('#', Math.round(c.height * .8)); x.fillText(txt, 256, c.height * .54, 500); const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 4; const m = new THREE.Mesh(new THREE.PlaneGeometry(w, h), S('#ffffff', .4, .1, { map: t, transparent: !fundo, alphaTest: fundo ? 0 : .3 })); m.position.set(...p); if (Array.isArray(ry)) m.lookAt(p[0] + ry[0], p[1] + ry[1], p[2] + ry[2]); else m.rotation.y = ry; m.name = 'nome'; m.raycast = () => {}; G.add(m); }
function pintaRodas(G) { G.traverse(o => { if (o.isMesh && o.name === 'roda_tinta') G.userData.paint2.push(o); }); return G; }

/* ---------- Rodas de caminhão e trator ---------- */
function pneu(w, z, R, wid, r, liso) { const h = wid / 2, p = [[r - .004, h * .70], [r + .015, h * .86], [r + (R - r) * .40, h * 1.01], [R - .045, h * .95], [R - .012, h * .84], [R, h * .62]], g = liso ? [] : [.38, 0, -.38].flatMap(k => [[R + .001, h * k + .009], [R - .014, h * k], [R + .001, h * k - .009]]);
  w.lathe('tire', [...p, ...g, ...p.slice().reverse().map(q => [q[0], -q[1]])].map(q => [q[0], q[1] + z]), null, null, 30); }
function rodaCam(R, wid, r, o) { // r: aro; o.dupla: afastamento; o.nut porcas; o.pc raio das porcas
  const w = new B(), m = o.m ?? 'aro', h = wid * .36, L = (k, p, n = 26) => w.lathe(k, p, null, null, n);
  const aro = z => { const f = z + h; L(m, [[r + .012, f], [r + .010, f + .010], [r - .002, f + .011], [r - .010, f + .002], [r - .014, f - .018], [r - .030, f - .030], [r - .034, z - h + .03], [r - .014, z - h + .018], [r + .010, z - h - .008]]); };
  const furos = (n, rr, sx, sy, z) => { for (let i = 0; i < n; i++) { const a = (i + .5) / n * 2 * PI, g = new THREE.CircleGeometry(1, 14); g.scale(sx, sy, 1); g.translate(rr, 0, z); g.rotateZ(a); w.geo('preto', g); } };
  const porcas = z => { for (let i = 0; i < o.nut; i++) { const a = i / o.nut * 2 * PI; w.geo('fren', new THREE.CylinderGeometry(.013, .015, .026, 6).rotateX(PI / 2), [o.pc * cos(a), o.pc * sin(a), z + .012]); } };
  const rd = r - .034;
  if (!o.dupla) { // disco saltado para fora
    pneu(w, 0, R, wid, r); aro(0); const f = h - .035; L(m, [[rd, f - .035], [rd - .02, f - .012], [rd - .055, f + .006], [o.pc + .045, f + .022], [o.pc + .032, f + .030], [o.cu, f + .030]]); furos(o.fur, rd - .032, .016, .027, f + .0045); porcas(f + .030);
    L('fren', [[o.cu, f + .02], [o.cu, f + .055], [o.cu - .02, f + .068], null, [o.cu - .02, f + .068], [o.cu - .035, f + .085], [0, f + .092]].reverse(), 20); L('preto', [[rd, -h], [.14, -h * .8], [0, -h * .8]], 20);
  } else { const d = o.dupla; pneu(w, d, R, wid, r); pneu(w, -d, R, wid, r); aro(d); aro(-d);
    const f = d - h * .55; L(m, [[rd, f + .035], [rd - .02, f + .016], [rd - .055, f + .002], [o.pc + .045, f - .016], [o.pc + .032, f - .022], [o.cu, f - .022]]); furos(o.fur, rd - .032, .016, .027, f + .0125); porcas(f - .022);
    L('fren', [[0, d + h * .55], [o.cu - .035, d + h * .55], [o.cu - .02, d + h * .45], null, [o.cu - .02, d + h * .45], [o.cu - .02, f + .02], null, [o.cu, f + .02], [o.cu, f - .03]], 20); for (let i = 0; i < 8; i++) { const a = i / 8 * 2 * PI; w.geo('aro', new THREE.CylinderGeometry(.007, .007, .012, 6).rotateX(PI / 2), [(o.cu - .038) * cos(a), (o.cu - .038) * sin(a), d + h * .55 + .003]); }
    L('preto', [[r - .02, -d - h * .3], [0, -d - h * .3]], 20); L('fren', [[r - .06, f - .03], [r - .06, -d]], 20);
  }
  return fecha(w);
}
const fecha = w => Object.entries(w.bk).filter(([, v]) => v.p.length).map(([k, v]) => [k, toGeo(v)]);

/* ---------- Chassi e carroceria de madeira ---------- */
function feixe(b, x, z, L, y, n = 6, wd = .065) { for (let k = 0; k < n; k++) { const l = L * (1 - k * .13), N = 6; for (let i = 0; i < N; i++) { const u = q => [x + l * (q / N - .5), y + .10 * (2 * q / N - 1) ** 2 * (l / L) ** 2 - k * .013, z]; barra(b, 'ferro', u(i), u(i + 1), wd, .011); } } for (const s of [1, -1]) { cx(b, 'ferro', x + s * L / 2, y + .13, z, .06, .12, wd + .02); tubo(b, 'fren', [[x + s * .05, y + .02, z], [x + s * .05, y - .11, z]], .010, 6, 2); } }
function chassi(b, o) { const { x0, x1, y, h, z } = o;
  for (const s of [1, -1]) { cx(b, 'ferro', (x0 + x1) / 2, y, s * z, x1 - x0, h, .010, 0); for (const k of [1, -1]) cx(b, 'ferro', (x0 + x1) / 2, y + k * h / 2, s * (z - .03), x1 - x0, .010, .07, 0); }
  for (const x of o.tr) cx(b, 'ferro', x, y, 0, .07, h * .8, z * 2, 0);
  // eixo dianteiro
  cx(b, 'fren', o.FX, o.R - .06, 0, .07, .09, o.tf * 2 - .3, .015); for (const s of [1, -1]) { cil(b, 'fren', [o.FX, o.R, s * (o.tf - .10)], [0, 1, 0], .035, .24, 10); cil(b, 'fren', [o.FX, o.R, s * (o.tf - .05)], [0, 0, 1], .16, .10, 20); feixe(b, o.FX, s * z, o.Lf, o.R + .06, 6); } tubo(b, 'fren', [[o.FX - .17, o.R - .02, -o.tf + .14], [o.FX - .17, o.R - .02, o.tf - .14]], .016, 8, 2);
  // eixo traseiro, diferencial, cardã
  cil(b, 'fren', [o.RX, o.R, 0], [0, 0, 1], .075, o.tt * 2, 14); b.lathe('fren', [[0, -.18], [.10, -.17], [.19, -.10], [.215, 0], [.19, .10], [.12, .19], [.07, .27], [0, .28]].map(q => [q[0] * o.kd, q[1] * o.kd]), [o.RX, o.R, 0], [1, 0, 0], 20); for (const s of [1, -1]) feixe(b, o.RX, s * (z + .02), o.Lt, o.R + .13, 7, .075);
  barra(b, 'fren', [o.RX + .25, o.R + .02, 0], [o.xc, y - .05, 0], .08, .08); tubo(b, 'fren', [[o.RX + .2, o.R + .02, 0], [o.xc, y - .05, 0]], .05, 12, 2);
  cx(b, 'bloco', o.xc + .30, y - .04, 0, .55, .34, .36, .05); cx(b, 'bloco', o.xc + .98, y + .02, 0, .85, .50, .5, .06); }
function carroceria(b, o) { const { x0, x1, y, w, tab, nt } = o, W = ['mad1', 'mad3', 'mad2'], L = x1 - x0, xm = (x0 + x1) / 2, e = .028; let q = 0; const M = () => W[(q = q * 5 + 1 | 0, (q % 7 + q % 3)) % 3];
  for (const s of [1, -1]) cx(b, 'mad4', xm, o.yc + (y - .10 - o.yc) / 2, s * o.zc, L - .1, y - .10 - o.yc, .075, .01); // longarinas
  const nx = Math.round(L / .55); for (let i = 0; i <= nx; i++) cx(b, 'mad4', lerp(x0 + .06, x1 - .06, i / nx), y - .06, 0, .075, .085, w * 2 - .06, .01);
  const np = 9, lw = (w * 2 - .04) / np; for (let i = 0; i < np; i++) cx(b, W[i * 2 % 3], xm, y, (i - (np - 1) / 2) * lw, L, .03, lw - .008, .004);
  for (const s of [1, -1]) { cx(b, 'mad4', xm, y - .035, s * w, L + .03, .10, .035, .01); cx(b, 'ferro', xm, y - .035, s * (w + .02), L + .03, .035, .006, 0); }
  // guardas laterais: duas folhas por lado, tábuas com frestas, fueiros e ferragens
  const hT = (tab + .022), alt = nt * hT; const nf = o.fue ?? 6;
  for (const s of [1, -1]) { const g = o.folhas ?? 2; for (let f = 0; f < g; f++) { const a = lerp(x0, x1, f / g) + .012, c = lerp(x0, x1, (f + 1) / g) - .012; for (let k = 0; k < nt; k++) cx(b, W[(k + f + (s > 0 ? 1 : 0)) % 3], (a + c) / 2, y + .03 + hT * (k + .5), s * (w - .005), c - a, tab, e, .005);
      for (let i = 0; i < nf / g; i++) { const x = lerp(a + .10, c - .10, i / (nf / g - 1)); cx(b, 'mad4', x, y + .03 + alt / 2, s * (w + e / 2 + .012), .065, alt + .02, .035, .008); cx(b, 'ferro', x, y - .035, s * (w + .034), .035, .13, .012, 0); for (let k = 0; k < nt; k++) cil(b, 'aro', [x, y + .03 + hT * (k + .5), s * (w + .046)], [0, 0, s], .009, .008, 6); }
      for (const x of [a + .02, c - .02]) { cx(b, 'ferro', x, y + .05 + alt * .62, s * (w + .014), .05, .03, .018, 0); } } }
  // malhal da frente, mais alto, e tampa traseira
  const zs = [-1, -.5, 0, .5, 1].map(k => k * (w - .05)); for (const z of zs) cx(b, 'mad4', x1 + .012, y + (o.malhal) / 2 - .06, z, .055, o.malhal + .10, .07, .008);
  for (let k = 0, h = y + .03; h + tab < y + o.malhal; k++, h += hT) if (k < nt || k % 2 === (nt & 1)) cx(b, W[k % 3], x1 - .02, h + tab / 2, 0, e, tab, w * 2 - .04, .005); cx(b, 'mad4', x1 + .005, y + o.malhal, 0, .08, .07, w * 2 + .02, .012);
  for (let k = 0; k < nt; k++) cx(b, W[(k + 1) % 3], x0, y + .03 + hT * (k + .5), 0, e, tab, w * 2 - .04, .005); for (const z of [-.8, -.27, .27, .8]) cx(b, 'mad4', x0 - .03, y + .03 + alt / 2, z * w, .035, alt + .02, .065, .008); cx(b, 'mad4', x0 - .015, y - .035, 0, .035, .10, w * 2 + .03, .01); }
function traseira(b, x, y, w, sinal) { // travessa com lanternas e placa
  cx(b, 'ferro', x, y, 0, .05, .11, w * 2, .01); b.both(s => { cx(b, 'preto', x - .03, y, s * (w - .15), .03, .12, .27, .01); for (const [z, m] of [[w - .235, 'red'], [w - .145, 'red'], [w - .065, 'amber']]) b.lathe(m, [[0, .018], [.02, .016], [.034, .008], [.037, 0]], [x - .045, y, s * z], [-1, 0, 0], 18); }); plate(b, x - .035, y - .005, -1); }
function espelho(b, x, y, z, s) { tubo(b, 'ferro', [[x, y - .26, s * z], [x + .02, y - .27, s * (z + .20)], [x + .02, y + .17, s * (z + .20)], [x, y + .14, s * (z - .07)]], .008, 6); b.box('blk', [x + .015, y - .05, s * (z + .20)], [.025, .30, .17], .01); b.box('mir', [x + .001, y - .05, s * (z + .20)], [.004, .27, .145], .002); }

/* ================= Mercedes-Benz L 1113 ================= */
function mb(bau) {
  mat(); const b = new B(), R = .51, FX = 2.22, RX = bau ? -2.30 : -1.98, E = bau ? .55 : 0; b.c = { R, ax: [FX, RX], ar: .6 };
  // cabine arredondada
  const N = (y, xf, xr, w, rf, rr, bow, o) => ({ y, xf, xr: xr - E, w, rf: rf * (y > 1.6 ? 1.28 : 1), rr, bow: bow * 1.15, ...o });
  cabine(b, [N(.80, 2.32, 1.08, .94, .12, .10, .02), N(.84, 2.34, 1.06, .97, .14, .11, .02), N(1.0, 2.36, 1.05, 1.0, .16, .12, .03), N(1.25, 2.38, 1.05, 1.02, .18, .13, .04), N(1.45, 2.39, 1.05, 1.02, .20, .14, .05), N(1.56, 2.40, 1.05, 1.01, .22, .14, .07), N(1.62, 2.40, 1.05, .995, .24, .15, .09), N(1.66, 2.385, 1.055, .985, .26, .15, .10), N(1.70, 2.37, 1.058, .978, .27, .15, .11), N(1.85, 2.315, 1.07, .96, .28, .16, .12), N(2.0, 2.26, 1.085, .94, .28, .17, .12), N(2.15, 2.20, 1.105, .917, .28, .18, .12), N(2.24, 2.16, 1.12, .90, .28, .19, .12), N(2.30, 2.13, 1.135, .882, .28, .20, .11), N(2.355, 2.08, 1.17, .845, .27, .21, .10), N(2.395, 2.01, 1.23, .785, .26, .22, .08), N(2.415, 1.94, 1.29, .72, .25, .22, .07)], .075, { ns: 12 });
  // painel da frente: largo, baixo, de cantos bem redondos
  const P = (y, xf, w, rf, bow) => ({ y, xf, xr: 2.80, w, rf, rr: .05, bow });
  cabine(b, [P(.76, 3.27, 1.03, .24, .05), P(.80, 3.31, 1.055, .27, .05), P(.95, 3.345, 1.075, .30, .055), P(1.12, 3.35, 1.08, .31, .06), P(1.24, 3.33, 1.07, .31, .06), P(1.31, 3.295, 1.045, .31, .06), P(1.355, 3.24, 1.0, .30, .055), P(1.385, 3.17, .94, .28, .05)], .03, { ns: 14, nl: 6 });
  // capô estreito e quase plano, caindo para a frente
  const se = (w, yb, yt, e, n = 15) => Array.from({ length: n + 1 }, (_, i) => { const a = i / n * PI / 2; return [w * Math.pow(cos(a), e), yb + (yt - yb) * Math.pow(sin(a), e)]; }).map((p, i) => i === n ? [0, p[1]] : p);
  const cs = [], wc = pf([[2.30, .86], [2.55, .79], [2.8, .735], [3.05, .69], [3.20, .665]]), tc = pf([[2.30, 1.735], [2.6, 1.705], [2.9, 1.655], [3.1, 1.610], [3.25, 1.565]]);
  for (const x of [2.28, 2.4, 2.5, 2.6, 2.7, 2.8, 2.9, 3.0, 3.08, 3.14]) cs.push({ x, pts: se(wc(x), 1.18, tc(x), .42) });
  for (let i = 1; i <= 6; i++) { const a = i / 6 * PI / 2, x = 3.14 + .11 * sin(a), k = 1 - cos(a); cs.push({ x, pts: se(wc(x) - .10 * k, 1.18, tc(x) - .085 * k, .44) }); }
  const dxn = (z, y) => .10 * (z / .7) ** 2 + .05 * Math.max(0, y - 1.35) / .2; for (const q of cs) { const k = smooth(2.75, 3.2, q.x); q.dx = (z, y) => k * dxn(z, y); }
  casco(b, cs, 'side', [2.7, 1.2, 0], { y: (z, y, j) => y }, 'front');
  // para-lama: arco saltado, separado do painel, descendo até o estribo
  const cont = crv([[3.02, .74], [3.04, .98], [3.0, 1.18], [2.88, 1.305], [2.66, 1.372], [2.40, 1.395], [2.14, 1.390], [1.90, 1.340], [1.70, 1.215], [1.56, 1.03], [1.475, .82], [1.44, .62]], 5), arco = Array.from({ length: 41 }, (_, i) => { const a = lerp(.32, PI - .16, i / 40); return [FX + .655 * cos(a), .53 + .695 * sin(a)]; }); const n = 36, C = rs(cont, n), Ar = rs(arco, n);
  for (const s of [1, -1]) { const G = []; for (let i = 0; i <= n; i++) { const p = C[max(0, i - 1)], q = C[min(n, i + 1)], l = hypot(q[0] - p[0], q[1] - p[1]), nx = (q[1] - p[1]) / l, ny = -(q[0] - p[0]) / l, r = .07, zo = 1.155 - .015 * smooth(.6, 1, i / n) - .05 * (1 - smooth(0, .28, i / n)), row = [];
      const crn = z => -.045 * clamp((z - .7) / .45, 0, 1) ** 2 * smooth(.2, .45, i / n) * (1 - smooth(.75, 1, i / n));
      for (let k = 0; k <= 6; k++) { const z = lerp(.58, zo - r, k / 6); row.push([C[i][0], C[i][1] + crn(z), z * s]); }
      for (let k = 1; k <= 5; k++) { const a = k / 5 * PI / 2, d = r * (1 - cos(a)), z = zo - r + r * sin(a); row.push([C[i][0] - nx * d, C[i][1] - ny * d + crn(z), z * s]); }
      const e = row[row.length - 1], a = Ar[i]; for (let k = 1; k <= 4; k++) { const t = k / 4; row.push([lerp(e[0], a[0], t), lerp(e[1], a[1], t), (zo + .010 * sin(t * PI)) * s]); }
      row.push([a[0] + (a[0] - FX) * -.02, a[1] - (a[1] - .52) * .02, (zo - .004) * s]); row.push([a[0] + (a[0] - FX) * -.01, a[1] - (a[1] - .52) * .01, (zo - .05) * s]); G.push(row); }
    pele(b, G, 'front', [FX, .7, .6 * s]); }
  b.normals(42);
  // forro escuro da caixa de roda
  b.both(s => { for (let i = 0; i < 24; i++) { const f = k => { const a = lerp(.25, PI - .22, k / 24); return [cos(a), sin(a)]; }, V = (k, z) => { const [c, q] = f(k); return { p: [FX + .645 * c, .53 + .685 * q, z * s], n: [-c, -q, 0] }; }; b.quad('dark', V(i, .56), V(i + 1, .56), V(i + 1, 1.10), V(i, 1.10)); b.tri3('dark', [FX, .53, .56 * s], V(i, .56).p, V(i + 1, .56).p, [0, 0, s]); } }); cx(b, 'dark', 2.72, .98, 0, .9, .5, 1.1, 0);
  // grade baixa e larga, com barras e a estrela
  const gy0 = .905, gy1 = 1.235, gp = rpoly(sym([[.555, gy1, .10], [.610, 1.08, .10], [.555, gy0, .10]]), .10, 7), gw = y => { let m = 0; for (let i = 0; i < gp.length; i++) { const a = gp[i], c = gp[(i + 1) % gp.length]; if ((a[1] - y) * (c[1] - y) <= 0 && abs(a[1] - c[1]) > 1e-6) m = max(m, abs(lerp(a[0], c[0], (y - a[1]) / (c[1] - a[1])))); } return m; };
  b.cut('x', 1, gp, 'preto', { zone: ['front', 'side'], nmin: .05, min: 2.95 });
  b.strip('paint2t', 'x', 1, grow(gp, .012), .030, .026, { closed: true, step: .04 }); b.strip('grade', 'x', 1, grow(gp, -.006), .010, .030, { closed: true, step: .04 });
  for (let i = 0; i < 6; i++) { const y = lerp(gy0 + .035, gy1 - .035, i / 5), w = gw(y) - .012; b.strip('grade', 'x', 1, [[-w, y], [w, y]], .022, .020, { step: .10 }); }
  { const y = 1.075, x = b.at('x', 1, 0, y).p[0] + .030; b.geo('chrome', new THREE.TorusGeometry(.128, .012, 6, 34), [x, y, 0], [1, 0, 0]); for (let k = 0; k < 3; k++) { const a = PI / 2 + k * 2 * PI / 3, u = [cos(a), sin(a)], v = [-u[1], u[0]], Q = (r, t, h) => [x + h, y + u[1] * r + v[1] * t, -(u[0] * r + v[0] * t)]; for (const s of [1, -1]) { const A = Q(0, 0, .016), T = Q(.127, 0, .003), M = Q(.030, s * .026, 0), nn = (p, q, r) => { const e = [q[0] - p[0], q[1] - p[1], q[2] - p[2]], f = [r[0] - p[0], r[1] - p[1], r[2] - p[2]], c = [e[1] * f[2] - e[2] * f[1], e[2] * f[0] - e[0] * f[2], e[0] * f[1] - e[1] * f[0]], l = hypot(...c) * (c[0] < 0 ? -1 : 1); return c.map(q => q / l); }; b.tri3('chrome', A, T, M, nn(A, T, M)); } } }
  // capô: vinco, recorte e as duas entradas de ar da frente
  b.strip(bau ? 'aro' : 'paint2t', 'y', 1, [[2.42, 0], [3.10, 0]], .030, .008);
  b.both(s => { const e = rpoly([[s * .13, 1.525], [s * .50, 1.510], [s * .50, 1.425], [s * .13, 1.435]], .02, 3); b.cut('x', 1, e, 'preto', { zone: ['front', 'side', 'roof'], nmin: .02, min: 3.0 }); for (let i = 0; i < 3; i++) b.strip(bau ? 'aro' : 'paint2t', 'x', 1, [[s * .125, 1.443 + i * .037], [s * .505, 1.436 + i * .037]].sort((a, c) => a[0] - c[0]), .016, .020, { step: .08 });
    b.strip('gap', 'z', s, [[2.62, 1.68], [2.60, 1.55], [2.60, 1.40]], .008, 0, { step: .05 }); b.box('chrome', [2.60, 1.42, b.at('z', s, 2.60, 1.45).p[2] + s * .010], [.03, .09, .016], .006); });
  // faróis redondos no painel, ao lado da grade; piscas no para-lama
  b.both(s => { const h = b.at('x', 1, s * .800, 1.075), d = [1, 0, s * .20]; b.lathe('paint2t', [[.128, -.08], [.124, -.004], [.112, .012]], [h.p[0] - .004, 1.075, s * .800], d, 32); roundLamp(b, [h.p[0] + .012, 1.075, s * .800], .092, d, { rim: .018 });
    const t = b.at('y', 1, 2.72, s * 1.02); b.lathe('paint2t', [[.034, 0], [.028, .03], [.024, .035]], [2.72, t.p[1] - .005, s * 1.02], [0, 1, 0], 14); b.geo('amber', new THREE.SphereGeometry(1, 14, 10).scale(.050, .030, .032), [2.725, t.p[1] + .048, s * 1.02]); });
  // vidros
  windowX(b, 1, rpoly(sym([[.745, 2.215, .12], [.885, 1.77, .12]]), .1, 6), { raw: 1, rub: .024, min: 1.75 }); windowX(b, -1, sym([[.46, 2.13, .07], [.46, 1.78, .07]]), { rub: .018 });
  if (bau) windowS(b, [[1.03, 1.68, .05], [1.03, 2.15, .06], [.66, 2.13, .07], [.66, 1.68, .06]], { rub: .016 });
  windowS(b, [[2.12, 1.63, .05], [1.985, 2.17, .08], [1.31, 2.17, .08], [1.30, 1.63, .06]], { rub: .016 }); b.both(s => b.strip('blk', 'z', s, [[1.875, 1.64], [1.875, 2.16]], .020, .008));
  if (bau) { b.both(s => b.cut('z', s, [[2.20, .80], [2.20, 1.545], [1.225, 1.545], [1.225, .80]], 'aro', { zone: ['side'], deep: .90 })); b.cut('y', 1, [[2.41, -1], [2.41, 1], [3.4, 1], [3.4, -1]], 'aro', { nmin: .02, deep: 1.535, zone: ['side', 'front', 'roof'] }); }
  // porta, dobradiças, maçaneta, calha
  b.both(s => { b.strip('gap', 'z', s, [[2.21, 1.27], [2.20, 1.60], [2.045, 2.235], [1.24, 2.235], [1.215, 1.55], [1.215, .86], [1.60, .86]], .009, 0, { step: .035 }); for (const y of [1.30, 1.53]) { const h = b.at('z', s, 2.225, y); if (y < 1.4) continue; b.box('paint2t', [2.225, y, h.p[2] + s * .010], [.035, .06, .024], .007); } b.strip('paint2t', 'z', s, [[2.19, 2.20], [2.09, 2.285], [1.9, 2.292], [1.3 - E, 2.292], [1.17 - E, 2.26]], .018, .022, { step: .06 }); b.strip('paint2t', 'z', s, [[2.18, 1.555], [1.09 - E, 1.555]], .020, .007, { step: .08 }); }); handle(b, 1.33, 1.47, 'chrome', .14);
  b.strip('paint2t', 'x', 1, sym([[.02, 2.30], [.35, 2.297], [.62, 2.28]]).sort((a, c) => a[0] - c[0]), .016, .014);
  b.box('dk2', [2.33, 1.745, 0], [.05, .025, 1.0], .01); wiper(b, 1, .30, 1.755, -.02, 1.99); wiper(b, 1, -.34, 1.755, -.64, 1.96);
  b.both(s => espelho(b, 2.17, 1.92, .975, s));
  // estribo e para-choque reto
  b.both(s => { tubo(b, 'aro', [[1.42, .66, s * 1.0], [1.40, .46, s * 1.04], [1.06, .46, s * 1.04], [1.04, .66, s * 1.0]], .014, 8); cx(b, 'ferro', 1.23, .465, s * .97, .32, .02, .14, .004); cx(b, 'ferro', 1.22, .70, s * .80, .46, .16, .012, 0); });
  bumper(b, 'aro', 1, { x: 3.47, w: 1.15, r: .20, ret: .42, bow: .05, y: .680, prof: [[-.03, -.105], [.0, -.115], [.012, -.105], [.018, -.06], [.018, .06], [.012, .105], [.0, .115], [-.03, .105]] }); b.both(s => { cx(b, 'ferro', 3.30, .66, s * .43, .22, .12, .03, 0); b.lathe('ferro', [[0, .02], [.03, .018], [.034, 0]], [3.484, .68, s * .43], [1, 0, 0], 12); }); plate(b, 3.500, .680, 1);
  cx(b, 'preto', 3.05, .77, 0, .34, .03, 1.7, 0);
  // interior
  b.box('dk2', [2.22, 1.56, 0], [.24, .20, 1.72], .05); wheelSt(b, 2.02, 1.60, .46, .235, 1.35); for (const [z, w] of [[.46, .52], [-.30, .85]]) { b.box('seat', [1.50, 1.24, z], [.48, .16, w], .05); b.box('seat', [1.24, 1.53, z], [.13, .50, w], .05); } cx(b, 'dark', 1.55, 1.02, 0, 1.15, .04, 1.1, 0); if (bau) b.box('seat', [.82, 1.22, 0], [.50, .22, 1.8], .05);
  // chassi, tanque, escape
  chassi(b, { x0: bau ? -5.80 : -3.42, x1: 3.17, y: .80, h: .20, z: .42, tr: [3.05, 2.2, 1.2, .3, -.7, -1.5, -2.4, -3.35, ...(bau ? [-4.2, -5.1, -5.7] : [])], FX, RX, R, tf: .95, tt: .92, Lf: .92, Lt: 1.40, kd: 1, xc: 1.15 });
  b.lathe('aro', [[0, 0], [.20, .004], [.215, .02], [.215, .68], [.20, .696], [0, .70]], [.05, .72, .72], [1, 0, 0], 26); for (const x of [.20, .60]) b.geo('ferro', new THREE.CylinderGeometry(.219, .219, .035, 26, 1, true).rotateZ(PI / 2), [x, .72, .72]); cil(b, 'ferro', [.62, .94, .72], [0, 1, 0], .035, .04, 12);
  cil(b, 'ferrug', [.45, .66, -.60], [1, 0, 0], .11, .75, 18); tubo(b, 'ferrug', [[1.4, .70, -.35], [.95, .66, -.52], [.8, .66, -.60]], .035, 10); tubo(b, 'ferrug', [[.1, .66, -.60], [-.25, .66, -.62], [-.42, .62, -.80], [-.45, .60, -1.02]], .035, 10); cx(b, 'blk', .02 - .55, .78, .60, .34, .26, .30, .015);
  // carroceria
  if (bau) { bauFrio(b); for (const q of [-3.38, -4.46]) { cil(b, 'fren', [q, R, 0], [0, 0, 1], .07, 1.84, 14); for (const s of [1, -1]) feixe(b, q, s * .44, .95, R + .13, 6, .075); } } else {
  carroceria(b, { x0: -3.44, x1: .93, y: 1.20, w: 1.14, yc: .90, zc: .42, tab: .145, nt: 3, malhal: .88, folhas: 2, fue: 8 }); traseira(b, -3.40, .93, .95); }
  if (bau) traseira(b, -5.78, .93, .95);
  b.both(s => { cx(b, 'blk', (bau ? -5.70 : RX - .72), .78, s * .87, .012, .62, .56, 0); cx(b, 'ferro', (bau ? -5.68 : RX - .70), 1.09, s * .87, .04, .04, .56, 0); });
  const fr = rodaCam(R, .235, .272, { m: bau ? 'bloco' : 'aro', nut: 10, pc: .150, cu: .105, fur: 8 }), tr = rodaCam(R, .235, .272, { m: bau ? 'bloco2' : 'aro', nut: 10, pc: .150, cu: .105, fur: 8, dupla: .155 });
  const G = fin(b, bau ? 'm1113b' : 'm1113', { R, FX, RX, tail: new V3(-.45, .60, -1.04), plate: bau ? 'ABC-1980' : 'ABC-1977', black: 0, forro: [1.0 - E, 2.38, 1.40], rodas: [[FX, .94, fr], [FX, -.94, fr], ...(bau ? [RX, -3.38, -4.46] : [RX]).flatMap(x => [[x, .87, tr], [x, -.87, tr]])].map(([x, z, geos]) => ({ x, z, R, geos })) });
  for (const s of [1, -1]) { const h = b.at('z', s, 2.84, 1.52); dizer(G, 'L-1113', .24, .058, h.p.map((c, i) => c + h.n[i] * .010), h.n, '#eeeeea', 'bold #px Arial,sans-serif'); }
  if (bau) { // letreiro da transportadora
    for (const s of [1, -1]) { const ry = s > 0 ? 0 : PI; quadro(G, 2.30, 1.55, [-3.35, 2.74, s * 1.236], ry, 1024, 690, x => { x.translate(60, -60); x.scale(1.14, 1.14); sadia(x, '#b3322c', '#241d20', 1); x.fillStyle = '#2a2224'; x.font = 'bold 36px Arial,sans-serif'; x.textAlign = 'left'; x.fillText('PADRÃO DE QUALIDADE', 350, 642, 415); });
      quadro(G, 1.45, .36, [-3.45, 1.60, s * 1.256], ry, 1024, 254, x => { x.fillStyle = '#eceadf'; x.fillRect(0, 0, 1024, 254); x.fillStyle = '#2b3338'; x.textAlign = 'center'; x.font = 'bold 84px Arial,sans-serif'; x.fillText('TRANS RODO PANORAMA', 512, 118, 960); x.font = 'bold 56px Arial,sans-serif'; x.fillText('CONCÓRDIA - SC', 512, 200, 700); });
      const h = b.at('z', s, 1.62, 1.33) ?? { p: [1.62, 1.33, s * 1.02] }; quadro(G, .35, .38, [1.45, 1.345, h.p[2] + s * .012], ry, 512, 568, brasao); } }
  return G;
}
// logotipo pintado: S de pincel e "adia" em listras
function quadro(G, w, h, p, ry, W, H, f) { if (typeof document === 'undefined') return; const c = document.createElement('canvas'); c.width = W; c.height = H; const x = c.getContext('2d'); f(x); const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 4; const m = new THREE.Mesh(new THREE.PlaneGeometry(w, h), S('#ffffff', .45, 0, { map: t, transparent: true, depthWrite: false })); m.position.set(...p); m.rotation.y = ry; m.name = 'nome'; m.raycast = () => {}; G.add(m); }
const brasao = x => { x.fillStyle = '#c4604f'; x.fillRect(30, 10, 452, 118); x.fillStyle = '#9c2a1c'; for (let i = 0; i < 4; i++) { x.beginPath(); x.arc(87 + i * 113, 69, 46, 0, 7); x.fill(); } x.beginPath(); x.moveTo(30, 146); x.lineTo(482, 146); x.lineTo(482, 330); x.quadraticCurveTo(476, 470, 256, 545); x.quadraticCurveTo(36, 470, 30, 330); x.fill(); x.translate(62, 150); x.scale(.52, .42); sadia(x, '#f2efe6', '#f2efe6', 0); }; // escudo com o nome, em 512x568
function sadia(x, cor, corS, listra) {
  x.strokeStyle = cor; x.lineWidth = 66; x.lineCap = 'butt'; x.lineJoin = 'round'; const q = (...p) => { x.beginPath(); x.moveTo(p[0], p[1]); for (let i = 2; i < p.length; i += 4) x.quadraticCurveTo(p[i], p[i + 1], p[i + 2], p[i + 3]); x.stroke(); }, l = (a, b, c, d) => { x.beginPath(); x.moveTo(a, b); x.lineTo(c, d); x.stroke(); };
  for (const o of [0, 372]) { q(284 + o, 356, 280 + o, 284, 322 + o, 284, 364 + o, 284, 364 + o, 340); l(364 + o, 335, 364 + o, 586); q(360 + o, 412, 288 + o, 425, 288 + o, 484, 288 + o, 556, 322 + o, 552, 350 + o, 548, 364 + o, 505); }
  l(512, 155, 512, 586); q(512, 320, 505, 284, 478, 284, 442, 284, 442, 350); l(442, 345, 442, 495); q(442, 490, 442, 554, 478, 554, 505, 554, 512, 515); l(590, 270, 590, 586);
  if (listra) { x.globalCompositeOperation = 'destination-out'; x.fillStyle = '#000'; for (let y = 150; y < 600; y += 20) x.fillRect(225, y, 600, 6.5); x.globalCompositeOperation = 'source-over'; }
  x.fillStyle = corS; x.beginPath(); x.ellipse(588, 206, 25, 42, 0, 0, 7); x.fill();
  const c = new THREE.CatmullRomCurve3([[276, 122, 3], [244, 104, 20], [190, 100, 20], [140, 132, 17], [110, 190, 9], [105, 250, 8], [126, 312, 12], [175, 364, 18], [230, 410, 17], [268, 465, 12], [281, 525, 10], [262, 588, 16], [212, 614, 18], [158, 586, 13], [118, 526, 2]].map(p => new V3(...p))).getPoints(90), A = [], B2 = [];
  c.forEach((p, i) => { const a = c[max(0, i - 1)], d = c[min(90, i + 1)], L = hypot(d.x - a.x, d.y - a.y) || 1, nx = -(d.y - a.y) / L, ny = (d.x - a.x) / L; A.push([p.x + nx * p.z, p.y + ny * p.z]); B2.unshift([p.x - nx * p.z, p.y - ny * p.z]); }); x.beginPath(); [...A, ...B2].forEach((p, i) => i ? x.lineTo(...p) : x.moveTo(...p)); x.fill();
}
const m1113 = () => mb(false), m1113b = () => mb(true);
// baú frigorífico: chapa branca, saia nervurada na cor e o aparelho de frio sobre a cabine
function bauFrio(b, o = {}) { // o: x0,x1 (cauda e testa), y0,y1, ys (alto da parte na cor), nerv (chapa toda nervurada), a,y2,y3,z (aparelho de frio), tp (faixa do letreiro), yl (longarina; 0 = sem)
  mat(); const { x0 = -5.80, x1 = .36, y0 = 1.24, y1 = 3.52, w = 1.215, ys = 1.92, nerv, a = 1.92, y2 = 2.72, y3 = 3.44, z = 1.02, tp = .12, yl = 1.07 } = o, M = mats(), xm = (x0 + x1) / 2, L = x1 - x0; M.bauB ??= S('#d4d3cb', .42, .1); M.bauC ??= S('#e9e1c4', .45, .05); const bc = nerv ? 'bauC' : 'bauB';
  cx(b, bc, xm, (y0 + y1) / 2, 0, L, y1 - y0, w * 2, .03);
  if (nerv) for (const s of [1, -1]) { // chapa toda em nervuras deitadas: creme em cima, na cor embaixo
    const n = Math.round((y1 - y0 - .10) / .078), h = (y1 - y0 - .10) / n; for (let i = 0; i < n; i++) { const Y = y0 + .04 + i * h, m = Y + h / 2 < ys ? 'paint2t' : bc, P = [[0, .002], [.30, .002], [.42, .018], [.86, .018], [1, .002]]; for (let k = 0; k < 4; k++) { const [u, d] = P[k], [v, e] = P[k + 1], l = hypot((v - u) * h, e - d), N = [0, (d - e) / l, s * (v - u) * h / l], q = (x, t, g) => ({ p: [x, Y + t * h, s * (w + g)], n: N }); b.quad(m, q(x0 + .03, u, d), q(x1 - .03, u, d), q(x1 - .03, v, e), q(x0 + .03, v, e)); } }
    for (const y of [y0 + .01, y1 - .03]) cx(b, y > ys ? bc : 'steel', xm, y, s * (w + .010), L + .01, .07, .04, .006); for (const x of [x0 + .015, x1 - .015]) cx(b, bc, x, (y0 + y1) / 2, s * (w + .004), .05, y1 - y0, .045, .006);
  } else for (const s of [1, -1]) { cx(b, 'paint2t', xm, (y0 + ys) / 2, s * (w + .004), L - .02, ys - y0, .012, 0); for (let i = 0; i < 9; i++) cx(b, 'paint2t', xm, y0 + .04 + i * .076, s * (w + .012), L - .03, .034, .020, .006); for (const y of [y0, y1 - .02]) cx(b, 'steel', xm, y, s * (w + .006), L + .01, .05, .03, .006); for (const x of [x0 + .01, x1 - .01]) cx(b, 'steel', x, (y0 + y1) / 2, s * (w - .004), .05, y1 - y0, .035, .006); for (let i = 1; i < 6; i++) cx(b, 'gap', lerp(x0, x1, i / 6), (ys + y1) / 2, s * (w + .001), .006, y1 - ys - .05, .003, 0); }
  // portas de trás
  cx(b, 'gap', x0 - .002, (y0 + y1) / 2, 0, .004, y1 - y0 - .1, .012, 0); cx(b, 'paint2t', x0 - .004, (y0 + ys) / 2, 0, .010, ys - y0 - .06, w * 2 - .10, 0); b.both(s => { for (const z of [.16, .30]) cil(b, 'steel', [x0 - .035, (y0 + y1) / 2, s * z], [0, 1, 0], .012, y1 - y0 - .16, 10); for (const y of [y0 + .25, y0 + (y1 - y0) * .42, y0 + (y1 - y0) * .73, y1 - .25]) { cx(b, 'steel', x0 - .015, y, s * (w - .13), .025, .07, .26, .006); cx(b, 'ferro', x0 - .03, y, s * .23, .03, .05, .22, .006); } });
  // longarinas e travessas
  if (yl) b.both(s => cx(b, 'ferro', xm, yl, s * .42, L - .1, .28, .07, 0)); for (let i = 0; i <= 10; i++) cx(b, 'ferro', lerp(x0 + .1, x1 - .1, i / 10), y0 - .05, 0, .06, .09, w * 2 - .08, 0);
  // aparelho de frio
  const yb = (y2 + .12 + y3 - tp) / 2, hb = y3 - tp - y2 - .12, nb = Math.round((hb - .08) / .05); cx(b, bc, (x1 + a) / 2, (y2 + y3) / 2, 0, a - x1, y3 - y2, z * 2, .04); cx(b, 'preto', a + .002, yb, 0, .006, hb, z * 2 - .34, 0); cx(b, bc, a + .008, yb, 0, .02, hb + .04, .06, 0); for (let i = 0; i < nb; i++) cx(b, 'steel', a + .006, yb - hb / 2 + .04 + i * .05, 0, .006, .010, z * 2 - .36, 0);
  b.both(s => { cx(b, 'preto', a - .36, (y2 + y3) / 2 + .02, s * (z + .001), .42, .40, .006, 0); for (let i = 0; i < 7; i++) cx(b, 'steel', a - .36, y2 + .22 + i * .052, s * (z + .004), .40, .010, .006, 0); }); tubo(b, 'steel', [[x1 + .02, y2 + .1, -1.0], [x1 + .06, y2 - .52, -1.05], [x1 + .04, 1.3, -1.0]], .025, 8);
}

/* ================= Ford F-4000 ================= */
function f4000() {
  mat(); const b = new B(), R = .39, FX = 2.30, RX = -1.88; b.c = { R, ax: [FX, RX], ar: .5 };
  const lat = pf([[.56, .945], [.62, .972], [.80, .984], [1.00, .990], [1.075, 1.000], [1.105, .998], [1.135, .978], [1.20, .962], [1.26, .938]]);
  const N = (y, xf, xr, w, rf, rr, bow, o) => ({ y, xf, xr, w, rf, rr, bow, ...o });
  cabine(b, [...[.56, .58, .62, .80, .95, 1.04, 1.075, 1.105, 1.135, 1.20, 1.24].map(y => N(y, 1.62, .27, lat(y), .02, .07, 0)), N(1.262, 1.66, .27, .93, .06, .08, .03), N(1.285, 1.72, .275, .905, .14, .08, .06), N(1.30, 1.735, .278, .897, .17, .085, .07), N(1.45, 1.625, .29, .873, .16, .09, .065), N(1.60, 1.515, .302, .848, .15, .095, .06), N(1.75, 1.405, .315, .822, .14, .10, .055), N(1.835, 1.34, .325, .806, .14, .105, .05), N(1.87, 1.325, .33, .797, .14, .11, .05), N(1.90, 1.29, .35, .775, .14, .12, .045), N(1.925, 1.235, .39, .735, .14, .13, .04), N(1.937, 1.18, .43, .69, .14, .14, .035)], .035);
  // frente reta: para-lamas e capô num só casco
  const top = x => lerp(1.300, 1.262, smooth(1.6, 3.0, x)), sec = (x, k = 0) => { const T = top(x) - 1.262, q = 1 - k * .05; return [...[.56, .58, .62, .72, .82, .92, 1.0, 1.04, 1.075, 1.105, 1.135, 1.17].map(y => [lat(y) * (1 - .012 * smooth(1.8, 3, x)) - k * .022, y]), [.952 - k * .025, 1.200 + T * .6], [.925 - k * .02, 1.228 + T - k * .008], [.88, 1.243 + T - k * .018], [.80, 1.246 + T - k * .022], [.745, 1.243 + T - k * .022], [.738, 1.238 + T - k * .022], [.728, 1.256 + T - k * .024], [.69, 1.275 + T - k * .028], [.60, 1.285 + T - k * .03], [.42, 1.292 + T - k * .03], [.36, 1.293 + T - k * .03], [.33, 1.305 + T - k * .03], [.18, 1.312 + T - k * .03], [0, 1.314 + T - k * .03]]; };
  const cs = []; for (let x = 1.60; x < 2.95; x += .075) cs.push({ x, pts: sec(x) }); for (const [x, k] of [[2.97, 0], [3.00, .15], [3.022, .5], [3.032, 1]]) cs.push({ x, pts: sec(x, k) }); for (const q of cs) q.dx = z => .03 * smooth(2.4, 3.0, q.x) * (z / .95) ** 2;
  casco(b, cs, 'side', [2.3, .8, 0], {}, 'front');
  b.normals(32);
  { const q = b.bk.dark?.p.length ?? 0; arch(b, FX, .475, { y: .43, ry: .475, y0: .555, lip: .03 }); const p = b.bk.dark.p; for (let i = q + 1; i < p.length; i += 3) p[i] = max(p[i], .55); }
  cx(b, 'dark', 2.35, .85, 0, 1.2, .62, .95, 0); cx(b, 'dark', 1.60, .9, 0, .02, .6, 1.8, 0);
  // rosto: moldura, grade retangular com FORD, dois faróis redondos em molduras quadradas
  const X = z => 3.032 - .03 * (z / .95) ** 2, ga = [.795, 1.165]; b.cut('x', 1, rpoly(sym([[.915, ga[1], .02], [.915, ga[0], .02]]), .02), 'preto', { zone: ['front'], nmin: .05 });
  const quad = (z0, z1, y0, y1, m, e, pr) => { for (const y of [y0, y1]) cx(b, m, X((z0 + z1) / 2) + pr / 2 - .004, y, (z0 + z1) / 2, pr, e, abs(z1 - z0) + e, .003); for (const z of [z0, z1]) cx(b, m, X(z) + pr / 2 - .004, (y0 + y1) / 2, z, pr, y1 - y0, e, .003); };
  quad(-.915, .915, ga[0], ga[1], 'grade', .022, .034);
  for (let i = 1; i < 9; i++) { if (i === 4 || i === 5) continue; const y = lerp(ga[0], ga[1], i / 9); cx(b, 'plast', X(0) + .004, y, 0, .020, .016, 1.17, .003); } for (let i = -7; i <= 7; i++) for (const s of [1, -1]) cx(b, 'plast', X(0) - .002, .98 + s * .114, i * .078, .014, .118, .008, 0);
  cx(b, 'plast', X(0) + .006, .98, 0, .020, .098, 1.17, .004); [...'FORD'].forEach((c, i) => letra(b, 'grade', c, X(0) + .021, .98, .36 - i * .24, .125, .074, .017, .014));
  b.both(s => { const z = s * .755; { const f = new THREE.Shape([[-.145, -.165], [.145, -.165], [.145, .165], [-.145, .165]].map(q => new THREE.Vector2(...q))); f.holes.push(new THREE.Path(circ(0, .015, .099, 24).map(q => new THREE.Vector2(...q)))); b.geo('plast', new THREE.ExtrudeGeometry(f, { depth: .02, bevelEnabled: false }), [X(.755) - .016, .98, z], [1, 0, 0]); b.cut('x', 1, circ(z, .995, .098, 20), null, { from: 'preto', zone: ['front'], nmin: .05 }); b.geo('preto', new THREE.CylinderGeometry(.102, .102, .09, 20, 1, true).rotateZ(PI / 2), [X(.755) - .05, .995, z]); } quad(z - .145, z + .145, .82, 1.14, 'grade', .014, .040); roundLamp(b, [X(.755) + .012, .995, z], .088, [1, 0, 0], { rim: .016, nocut: 1 }); });
  // piscas retangulares sob a grade e FORD do capô
  b.both(s => { const z = s * .74; b.box('grade', [X(.74) + .004, .715, z], [.02, .080, .23], .008); b.box('amber', [X(.74) + .012, .715, z], [.02, .060, .208], .008); });
  b.strip('gap', 'x', 1, [[-.93, 1.190], [.93, 1.190]], .008, 0);
  // vincos e recortes
  b.both(s => { b.strip('gap', 'y', 1, [[1.66, s * .742], [3.0, s * .742]], .009, 0, { step: .08 }); });
  b.both(s => { b.strip('gap', 'z', s, [[1.655, 1.235], [1.625, 1.225], [1.60, 1.12], [1.60, .60]], .009, 0, { step: .035 }); b.strip('gap', 'z', s, [[1.545, .61], [1.545, 1.24], [1.56, 1.30], [1.335, 1.855], [.60, 1.855], [.565, 1.72], [.565, .61], [1.545, .61]], .008, 0, { step: .035 }); b.strip('grade', 'z', s, [[2.97, 1.088], [.29, 1.088]], .016, .008, { step: .1 }); b.strip('paint2t', 'z', s, [[1.66, 1.42], [1.34, 1.878], [1.2, 1.89], [.5, 1.888], [.36, 1.87]], .014, .018, { step: .06 }); });
  windowX(b, 1, rpoly(sym([[.655, 1.815, .06], [.757, 1.372, .07]]), .06, 6), { raw: 1, rub: .020, min: 1.2 }); windowX(b, -1, sym([[.60, 1.78, .05], [.62, 1.40, .05]]), { rub: .018 });
  windowS(b, [[1.500, 1.325, .03], [1.325, 1.805, .05], [.635, 1.805, .05], [.625, 1.325, .04]], { rub: .014 }); b.both(s => b.strip('blk', 'z', s, [[1.255, 1.33], [1.255, 1.80]], .020, .009));
  handle(b, .68, 1.18, 'chrome', .13); b.both(s => espelho(b, 1.45, 1.52, .885, s)); wiper(b, 1, .30, 1.362, -.02, 1.54); wiper(b, 1, -.32, 1.362, -.60, 1.52); b.box('dk2', [1.755, 1.300, 0], [.10, .012, .9], .005);
  // para-choque reto, estribos
  bumper(b, 'aro', 1, { x: 3.150, w: .985, r: .06, ret: .13, bow: .01, y: .585, prof: [[-.02, -.085], [.0, -.090], [.010, -.08], [.010, .08], [.0, .090], [-.02, .085]] }); b.both(s => cx(b, 'ferro', 3.01, .58, s * .40, .22, .09, .05, 0)); plate(b, 3.168, .585, 1); cx(b, 'preto', 3.0, .61, 0, .04, .12, 1.7, 0);
  b.both(s => { cx(b, 'ferro', 1.05, .47, s * .87, .85, .025, .20, .006); for (const x of [.75, 1.35]) cx(b, 'ferro', x, .50, s * .70, .04, .06, .3, 0); });
  b.box('dk2', [1.52, 1.22, 0], [.25, .16, 1.62], .04); wheelSt(b, 1.32, 1.27, .40, .205, 1.0); b.box('seat', [.82, .93, 0], [.50, .16, 1.5], .05); b.box('seat', [.55, 1.22, 0], [.14, .52, 1.5], .05); cx(b, 'dark', .95, .64, 0, 1.3, .03, 1.75, 0);
  chassi(b, { x0: -3.08, x1: 3.0, y: .60, h: .16, z: .40, tr: [2.9, 1.9, 1.0, .2, -.7, -1.6, -2.4, -3.0], FX, RX, R, tf: .82, tt: .80, Lf: 1.05, Lt: 1.30, kd: .85, xc: 1.0 });
  b.box('blk', [-.30, .55, .66], [.85, .30, .38], .04); cil(b, 'ferro', [-.10, .72, .78], [0, 1, 0], .03, .04, 12); cil(b, 'ferrug', [-.1, .50, -.58], [1, 0, 0], .085, .65, 16); tubo(b, 'ferrug', [[1.2, .52, -.30], [.6, .50, -.5], [.2, .50, -.58]], .028, 10); tubo(b, 'ferrug', [[-.4, .50, -.58], [-.75, .50, -.6], [-.98, .46, -.76], [-1.02, .44, -.98]], .028, 10);
  carroceria(b, { x0: -3.12, x1: .14, y: .95, w: 1.025, yc: .68, zc: .40, tab: .130, nt: 3, malhal: .74, folhas: 1, fue: 5 }); traseira(b, -3.08, .74, .85);
  b.both(s => { cx(b, 'blk', RX - .56, .60, s * .77, .010, .46, .46, 0); cx(b, 'ferro', RX - .54, .835, s * .77, .03, .03, .46, 0); });
  const o = { nut: 6, pc: .110, cu: .076, fur: 6 }, fr = rodaCam(R, .195, .215, o), tr = rodaCam(R, .195, .215, { ...o, dupla: .122 });
  const G = fin(b, 'f4000', { R, FX, RX, tail: new V3(-1.02, .44, -1.0), plate: 'ABC-1982', black: 0, forro: [.2, 1.7, .72], rodas: [[FX, .83, fr], [FX, -.83, fr], [RX, .77, tr], [RX, -.77, tr]].map(([x, z, geos]) => ({ x, z, R, geos })) });
  for (const s of [1, -1]) dizer(G, 'F-4000', .30, .07, [1.86, 1.015, s * 1.0], s > 0 ? 0 : PI, '#e6e6e2', 'bold #px Arial,sans-serif');
  return G;
}

/* ================= Valmet 65 id ================= */
function valmet() {
  mat(); const b = new B(), R = .70, Rf = .37, FX = 1.05, RX = -.90; b.c = { R, ax: [FX, RX], ar: .8 };
  // capô estreito e comprido
  const pc = (w, y0, y1, r) => { const o = [[w - .004, y0], [w, y0 + .02], [w, lerp(y0, y1 - r, .35)], [w - .002, lerp(y0, y1 - r, .7)], [w - .006, y1 - r]]; for (let i = 1; i <= 6; i++) { const a = i / 6 * PI / 2; o.push([w - .006 - r + r * cos(a), y1 - r + r * sin(a)]); } for (const k of [.66, .33, 0]) o.push([(w - .006 - r) * k, y1 + .012 * (1 - k * k)]); return o; };
  const cs = []; for (const x of [.06, .2, .35, .5, .65, .8, .95, 1.1, 1.25, 1.36]) cs.push({ x, pts: pc(.262 - .010 * smooth(.3, 1.4, x), 1.03, 1.455 - .045 * smooth(.2, 1.45, x), .065) });
  casco(b, cs, 'side', [.7, 1.1, 0], null);
  // nariz: caixa da grade, descendo mais que o capô
  const nz = []; for (const [x, k] of [[1.36, 0], [1.42, 0], [1.47, .1], [1.492, .45], [1.50, 1]]) nz.push({ x, pts: pc(.258 - k * .014, .80, 1.420 - k * .016, .065) }); casco(b, nz, 'side', [1.3, 1.1, 0], {}, 'front');
  // painel/tanque atrás do capô
  const pn = []; for (const [x, k] of [[-.12, 1], [-.105, .2], [-.08, 0], [.05, 0]]) pn.push({ x, pts: pc(.285 - k * .014, 1.0, 1.475 - k * .012, .07) }); casco(b, pn, 'side', [0, 1.2, 0], null);
  for (const s of [1, -1]) { const q = pn[0].pts; pele(b, q.map(p => Array.from({ length: 5 }, (_, k) => [-.12, p[1], p[0] * (1 - k / 4) * s])), 'rear', [.2, 1.2, 0]); const u = pn[3].pts, v = cs[0].pts; pele(b, u.map((p, i) => [[.05, p[1], p[0] * s], [.0601, v[i][1], v[i][0] * s]]), 'side', [-.4, 1.2, 0]); }
  // para-lamas traseiros: chapa interna, topo largo e aba
  const cont = crv([[-.13, .84], [-.155, 1.05], [-.24, 1.26], [-.40, 1.43], [-.62, 1.52], [-.90, 1.545], [-1.18, 1.50], [-1.42, 1.38], [-1.59, 1.19], [-1.66, .99]], 4), n = 30, C = rs(cont, n), base = i => { const t = i / n; return [lerp(-.33, -1.42, t), .80 + .06 * sin(t * PI)]; };
  for (const s of [1, -1]) { const G = [], zi = .455, zo = .945; for (let i = 0; i <= n; i++) { const p = C[max(0, i - 1)], q = C[min(n, i + 1)], l = hypot(q[0] - p[0], q[1] - p[1]), nx = (q[1] - p[1]) / l * -1, ny = (q[0] - p[0]) / l, sg = -1, r = .05, row = [], bs = base(i), P = (d, z) => [C[i][0] + nx * d, C[i][1] + ny * d, z * s]; // d>0: para dentro da roda
      const e = P(r, zi); for (let k = 0; k <= 4; k++) row.push([lerp(bs[0], e[0], k / 4.6), lerp(bs[1], e[1], k / 4.6), zi * s]);
      for (let k = 0; k <= 4; k++) { const a = k / 4 * PI / 2; row.push(P(r * (1 - sin(a)), zi + r * (1 - cos(a)))); } for (let k = 1; k <= 4; k++) row.push(P(0, lerp(zi + r, zo - .03, k / 4))); for (let k = 1; k <= 4; k++) { const a = k / 4 * PI / 2; row.push(P(.03 * (1 - cos(a)), zo - .03 + .03 * sin(a))); } row.push(P(.055, zo)); G.push(row); }
    b.voteFn = T => T.reduce((v, t) => { const p = t.v[0].p; return v + t.n[0] * (p[0] - RX) + t.n[1] * (p[1] - .9); }, 0); b.grid(G, 'side', null, null); b.voteFn = null; }
  b.normals(40);
  // frente: grade vertical preta, dois faróis redondos, filetes
  const gp = rpoly([[-.205, .855], [-.205, 1.355], [.205, 1.355], [.205, .855]], .03); b.cut('x', 1, gp, 'preto', { zone: ['front', 'side'], nmin: .3, min: 1.4 }); b.strip('grade', 'x', 1, gp, .014, .010, { closed: true, step: .05 });
  for (let i = -8; i <= 8; i++) cx(b, 'plast', 1.502, 1.0, i * .0232, .016, .27, .009, .002); cx(b, 'plast', 1.503, 1.143, 0, .018, .014, .40, .002); b.both(s => { b.cut('x', 1, circ(s * .1, 1.248, .076, 20), null, { from: 'preto', zone: ['front', 'side'], nmin: .05, min: 1.4 }); b.lathe('ferro', [[.090, -.03], [.092, .010], [.082, .016]], [1.500, 1.248, s * .100], [1, 0, 0], 28); roundLamp(b, [1.510, 1.248, s * .100], .070, [1, 0, 0], { rim: .011, nocut: 1 }); });
  // laterais do capô: respiros, faixa e recortes
  b.both(s => { for (let i = 0; i < 9; i++) { const x = 1.30 - i * .032; b.strip('preto', 'z', s, [[x, 1.10], [x, 1.255]], .013, .003, { step: .06 }); } b.strip('gap', 'z', s, [[1.36, .83], [1.36, 1.40]], .007, 0, { step: .05 }); b.strip('preto', 'z', s, [[.09, 1.335], [1.34, 1.300]], .062, .0015, { step: .1 }); cx(b, 'chrome', .55, 1.055, s * .262, .05, .022, .012, .003); cx(b, 'chrome', 1.05, 1.055, s * .262, .05, .022, .012, .003); });
  // motor de três cilindros aparente
  cx(b, 'bloco', .66, .80, 0, .80, .36, .28, .03); cx(b, 'bloco', .66, .575, 0, .76, .14, .24, .03); cx(b, 'bloco2', .66, 1.02, 0, .72, .10, .25, .02); cx(b, 'preto', .72, 1.14, 0, 1.2, .16, .44, 0);
  for (let i = 0; i < 3; i++) { const x = .42 + i * .24; cil(b, 'bloco2', [x, 1.0, .135], [0, .2, 1], .022, .08, 10); tubo(b, 'aro', [[x, 1.01, .17], [x + .02, .97, .21], [.60 + i * .035, .86, .225]], .005, 5); cil(b, 'ferrug', [x, .97, -.17], [0, 0, 1], .030, .09, 10); cx(b, 'bloco2', x, .78, -.145, .13, .17, .012, .004); }
  cx(b, 'bloco2', .64, .80, .20, .24, .13, .10, .015); cil(b, 'bloco2', [.80, .80, .20], [1, 0, 0], .055, .07, 14); cil(b, 'ferro', [.28, .90, .20], [0, 1, 0], .042, .16, 16); cil(b, 'bloco2', [.28, .99, .20], [0, 1, 0], .048, .03, 16); cil(b, 'ferro', [.88, .72, -.20], [1, 0, 0], .065, .17, 16); cil(b, 'bloco2', [.30, .66, -.19], [1, 0, 0], .05, .26, 14); cil(b, 'aro', [.52, .66, .19], [0, 1, 0], .045, .15, 16);
  cil(b, 'ferrug', [.66, .97, -.225], [1, 0, 0], .036, .56, 12); for (let i = 0; i < 6; i++) { const g = new THREE.BoxGeometry(.012, .055, .19); g.translate(0, 0, .105); g.rotateX(i / 6 * 2 * PI); b.geo('ferro', g, [1.16, .97, 0]); } cil(b, 'ferro', [1.12, .97, 0], [1, 0, 0], .05, .10, 14); cil(b, 'ferro', [1.10, .66, 0], [1, 0, 0], .08, .05, 18); cx(b, 'preto', 1.27, 1.09, 0, .09, .48, .42, .01); cx(b, 'fren', 1.24, .835, 0, .20, .05, .40, .01);
  // escape vertical ao lado do capô e ciclone do filtro
  tubo(b, 'ferrug', [[.92, .97, -.23], [.98, .99, -.29], [1.0, 1.10, -.315], [1.0, 1.36, -.315]], .026, 12); b.lathe('ferro', [[.026, 0], [.055, .03], [.055, .36], [.027, .40], [.024, .41], [.024, .74], [.021, .74]], [1.0, 1.32, -.315], [0, 1, 0], 18); cil(b, 'preto', [1.0, 2.055, -.315], [0, 1, 0], .021, .004, 14);
  cil(b, 'ferro', [.80, 1.47, .12], [0, 1, 0], .026, .12, 12); b.lathe('ferro', [[.03, 0], [.062, .015], [.066, .08], [.045, .11], [0, .115]], [.80, 1.52, .12], [0, 1, 0], 20); cil(b, 'chrome', [1.22, 1.425, 0], [0, 1, 0], .026, .025, 14); cil(b, 'chrome', [.20, 1.468, 0], [0, 1, 0], .032, .025, 14);
  // transmissão e eixo traseiro
  cx(b, 'bloco', .15, .73, 0, .26, .46, .36, .05); cx(b, 'bloco', -.24, .72, 0, .60, .38, .34, .05); cx(b, 'bloco', -.80, .74, 0, .56, .46, .40, .06); cx(b, 'bloco2', -.84, 1.0, 0, .40, .10, .34, .03); b.both(s => { b.lathe('bloco', [[.17, .18], [.165, .26], [.11, .32], [.095, .46], [.125, .48], [.125, .50]], [RX, R, 0], [0, 0, s], 24); cil(b, 'fren', [RX, R, s * .56], [0, 0, 1], .05, .30, 14); });
  // eixo dianteiro oscilante, mangas, direção
  cx(b, 'bloco', 1.10, .60, 0, .56, .16, .26, .02); cx(b, 'bloco', 1.05, .50, 0, .10, .10, .92, .015); cil(b, 'fren', [1.05, .50, 0], [1, 0, 0], .05, .30, 14); b.both(s => { cx(b, 'bloco2', 1.05, .50, s * .44, .12, .13, .14, .015); cil(b, 'fren', [1.05, .43, s * .535], [0, 1, 0], .032, .26, 12); cil(b, 'fren', [1.05, .37, s * .57], [0, 0, 1], .035, .10, 12); cil(b, 'bloco2', [1.05, .37, s * .605], [0, 0, 1], .07, .05, 18); barra(b, 'fren', [1.05, .56, s * .535], [.89, .555, s * .50], .035, .018); }); tubo(b, 'fren', [[.89, .555, -.50], [.89, .555, .50]], .013, 8, 2); tubo(b, 'fren', [[.92, .57, .47], [.10, .80, .30]], .012, 8, 2); cx(b, 'bloco', 1.42, .69, 0, .10, .20, .34, .02); cx(b, 'fren', 1.50, .69, 0, .07, .12, .40, .015); cil(b, 'ferro', [1.53, .69, 0], [0, 1, 0], .012, .16, 8);
  // posto: coluna, volante, banco, estribos, alavancas
  b.box('blk', [-.128, 1.33, 0], [.02, .20, .42], .02); for (const [z, r] of [[-.12, .042], [0, .052], [.12, .042]]) { b.lathe('grade', [[r, 0], [r, .012], [r - .006, .014], null, [r - .006, .012], [0, .012]], [-.138, 1.345, z], [-1, 0, 0], 22); b.box('red', [-.1535, 1.352, z], [.003, r * 1.1, .005], .001); } cil(b, 'ferro', [-.20, 1.42, 0], [-1, .75, 0], .020, .32, 12); wheelSt(b, -.32, 1.52, 0, .205, .75);
  b.both(s => { cx(b, 'fren', -.20, .60, s * .34, .52, .022, .28, .005); cx(b, 'bloco', -.20, .63, s * .24, .10, .06, .12, 0); for (let i = 0; i < 5; i++) cx(b, 'ferro', -.38 + i * .09, .614, s * .34, .015, .010, .24, 0); barra(b, 'ferro', [.0, .73, s * .15], [-.045, .755, s * .30], .02, .025); barra(b, 'ferro', [-.05, .75, s * .28], [.05, .69, s * .36], .012, .03); b.box('blk', [-.04, .76, s * .32], [.03, .06, .09], .006); });
  b.box('ferro', [-.72, 1.10, 0], [.26, .10, .16], .02); for (let i = 0; i < 4; i++) b.geo('ferro', new THREE.TorusGeometry(.045, .008, 6, 18), [-.76, 1.17 + i * .022, 0], [0, 1, 0]); b.box('blk', [-.70, 1.285, 0], [.42, .09, .46], .04); b.box('blk', [-.925, 1.42, 0], [.09, .26, .44], .04); b.both(s => b.box('blk', [-.80, 1.37, s * .235], [.26, .07, .05], .022));
  for (const [x, z, h, d] of [[-.28, .06, .42, .03], [-.36, -.06, .38, -.02], [-.55, .27, .42, .05], [-.60, -.29, .40, .04]]) { tubo(b, 'ferro', [[x, .88, z], [x - .01, .88 + h * .5, z + d * .4], [x - .06, .88 + h, z + d]], .008, 6); b.geo('blk', new THREE.SphereGeometry(.022, 12, 8), [x - .06, .89 + h, z + d]); }
  // engate de três pontos, tomada de força, barra de tração
  b.both(s => { barra(b, 'fren', [-1.04, .52, s * .20], [-1.72, .47, s * .37], .022, .055); cil(b, 'bloco2', [-1.73, .47, s * .37], [0, 0, 1], .036, .035, 14); barra(b, 'fren', [-1.02, 1.03, s * .19], [-1.36, 1.07, s * .27], .035, .045); tubo(b, 'fren', [[-1.36, 1.07, s * .27], [-1.40, .49, s * .295]], .014, 8, 2); cil(b, 'fren', [-1.385, .80, s * .284], [.04, -.58, .025], .022, .16, 10); b.geo('ferro', new THREE.TorusGeometry(.03, .006, 6, 14), [-1.50, .46, s * .28]); });
  tubo(b, 'fren', [[-1.10, .94, 0], [-1.64, .86, 0]], .015, 8, 2); cil(b, 'fren', [-1.38, .899, 0], [-.54, -.08, 0], .024, .24, 10); cx(b, 'bloco2', -1.10, .95, 0, .08, .12, .10, .01); cx(b, 'fren', -1.12, .40, 0, 1.0, .03, .09, .006); cil(b, 'fren', [-1.13, .66, 0], [1, 0, 0], .022, .16, 10); b.lathe('ferro', [[.07, 0], [.075, .10], [.07, .10]], [-1.08, .66, 0], [-1, 0, 0], 18); cil(b, 'bloco2', [-.98, 1.0, 0], [0, 0, 1], .05, .44, 14);
  // lanternas nos para-lamas e farolete
  b.both(s => { const h = b.at('x', -1, s * .80, 1.18); if (h) { b.lathe('ferro', [[.045, -.01], [.045, .016]], [h.p[0], 1.18, s * .80], [-1, .25, 0], 20); b.lathe('red', [[0, .028], [.025, .025], [.040, .015], [.042, 0]], [h.p[0], 1.18, s * .80], [-1, .25, 0], 20); } }); { const h = b.at('x', -1, -.62, 1.22); if (h) { b.lathe('ferro', [[.02, -.03], [.055, .0], [.058, .025]], [h.p[0] - .035, 1.23, -.62], [-1, 0, 0], 20); b.lathe('lens2', [[0, .03], [.054, .022]], [h.p[0] - .035, 1.23, -.62], [-1, 0, 0], 20); b.lathe('silver', [[0, .01], [.054, .02]], [h.p[0] - .035, 1.23, -.62], [-1, 0, 0], 20); } }
  // rodas
  const rd = tras => { const w = new B(), r = tras ? .362 : .206, wid = tras ? .36 : .165, RR = tras ? R - .040 : Rf, h = wid * .38; if (tras) pneu(w, 0, RR, wid, r, 1); else { const p = [[r, -h], [r + .02, -h * 1.15], [RR - .06, -h * 1.3], [RR - .022, -h * 1.1], [RR - .018, -.045], [RR - .012, -.038], [RR - .016, -.018], [RR, -.010], [RR, .010], [RR - .016, .018], [RR - .012, .038], [RR - .018, .045], [RR - .022, h * 1.1], [RR - .06, h * 1.3], [r + .02, h * 1.15], [r, h]].reverse(); w.lathe('tire', p, null, null, 36); }
    if (tras) { const N = 21; for (let i = 0; i < N; i++) for (const s of [1, -1]) { const a0 = (i + (s > 0 ? .5 : 0)) / N * 2 * PI, L = 4, S2 = []; for (let k = 0; k <= L; k++) { const u = k / L, z = s * lerp(-.014, wid / 2 * 1.0, u), a = a0 - .30 * u + .04 * u * u, rb = RR - .012 - .05 * Math.pow(u, 5), rt = R - .028 * Math.pow(u, 4), hw = .017 + .004 * u, q = (rr, d) => { const g = a + d / R; return [rr * cos(g), rr * sin(g), z]; }; S2.push([q(rb, -hw * 1.35), q(rt, -hw), q(rt, hw), q(rb, hw * 1.35)]); }
          const ct = S2.map(q => [0, 1, 2].map(k => (q[0][k] + q[1][k] + q[2][k] + q[3][k]) / 4)); const F = (A, B2, C2, D, c) => { const e = B2.map((v, i) => v - A[i]), f = D.map((v, i) => v - A[i]); let n = [e[1] * f[2] - e[2] * f[1], e[2] * f[0] - e[0] * f[2], e[0] * f[1] - e[1] * f[0]]; const l = hypot(...n) || 1, m = A.map((v, i) => (v + B2[i] + C2[i] + D[i]) / 4 - c[i]), g = n[0] * m[0] + n[1] * m[1] + n[2] * m[2] < 0 ? -1 : 1; n = n.map(v => v / l * g); w.quad('tire', { p: A, n }, { p: B2, n }, { p: C2, n }, { p: D, n }); };
          for (let k = 0; k < L; k++) for (let j = 0; j < 3; j++) F(S2[k][j], S2[k + 1][j], S2[k + 1][j + 1], S2[k][j + 1], ct[k].map((v, i) => (v + ct[k + 1][i]) / 2)); F(...S2[0], ct[1]); F(...S2[L], ct[L - 1]); }
      const T = k => w.lathe('tinta', k, null, null, 36); T([[r + .014, h], [r + .012, h + .012], [r - .002, h + .013], [r - .012, h], [r - .022, h - .05], [r - .045, h - .07], [r - .045, -h + .05], [r - .012, -h], [r + .012, -h - .012]]); T([[r - .045, .035], [r - .07, .045], [r - .15, .012], [.135, .0], [.125, .008], [.06, .008]]); for (let i = 0; i < 8; i++) { const a = i / 8 * 2 * PI; w.geo('fren', new THREE.CylinderGeometry(.014, .014, .024, 6).rotateX(PI / 2), [.105 * cos(a), .105 * sin(a), .018]); const c = (i + .5) / 8 * 2 * PI; if (i % 2) { const g = new THREE.BoxGeometry(.05, .085, .035); g.translate(r - .055, 0, .055); g.rotateZ(c); w.geo('tinta', g); w.geo('fren', new THREE.CylinderGeometry(.013, .013, .02, 6).rotateX(PI / 2), [(r - .05) * cos(c), (r - .05) * sin(c), .078]); } else { const g = new THREE.CircleGeometry(1, 14).scale(.026, .034, 1); g.translate(r - .115, 0, .0285); g.rotateZ(c); w.geo('preto', g); } } w.lathe('fren', [[0, .075], [.045, .072], [.058, .06], [.062, .0]], null, null, 20); w.lathe('preto', [[r - .04, -.02], [.05, -.02]], null, null, 24);
    } else { const T = k => w.lathe('tinta', k, null, null, 30); T([[r + .012, h], [r + .010, h + .009], [r - .002, h + .009], [r - .012, h - .012], [r - .026, h - .028], [r - .026, -h + .03], [r - .008, -h], [r + .010, -h - .008]]); T([[r - .026, .004], [r - .05, .018], [.10, .010], [.092, .018], [.05, .018]]); for (let i = 0; i < 6; i++) { const a = i / 6 * 2 * PI; w.geo('fren', new THREE.CylinderGeometry(.010, .010, .018, 6).rotateX(PI / 2), [.075 * cos(a), .075 * sin(a), .026]); } w.lathe('fren', [[0, .068], [.03, .066], [.040, .056], [.046, .0]], null, null, 18); w.lathe('preto', [[r - .03, -.01], [.04, -.01]], null, null, 20); }
    return fecha(w); }, ft = rd(false), tt = rd(true);
  const G = fin(b, 'valmet', { R, FX, RX, tail: new V3(1.0, 2.07, -.315), plate: '', black: 0, forro: [-1.8, 1.45, .75], rodas: [[FX, .70, Rf, ft], [FX, -.70, Rf, ft], [RX, .745, R, tt], [RX, -.745, R, tt]].map(([x, z, R, geos]) => ({ x, z, R, geos })) });
  for (const s of [1, -1]) { dizer(G, 'VALMET', .36, .052, [.55, 1.3225, s * .2645], s > 0 ? 0 : PI, '#f2efe4', '900 #px Arial,sans-serif'); dizer(G, '65 id', .16, .048, [.20, 1.332, s * .2665], s > 0 ? 0 : PI, '#e8b32a', 'bold #px Arial,sans-serif'); }
  return pintaRodas(G);
}
export const VEIC2 = { m1113, m1113b, f4000, valmet };
export { bauFrio, quadro, sadia, brasao };
