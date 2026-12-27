// Veículos pesados: Scania L 111, Scania R 113 H e FNM D-11000. Usa as ferramentas de cars.js (import circular: só dentro de funções).
import * as THREE from 'three';
import { B, fin, S, mats, toGeo, pf, rpoly, circ, grow, rbox, plate2, arch, windowS, windowX, bumper, seats, wheelSt, wiper, handle, plate, roundLamp, lerp } from './cars.js';
export const INFO1 = {
  jacare: { nome: 'Scania L 111 (1979)', L: 6.35, W: 2.46, H: 2.85, WB: 3.85, massa: 6900, cx: .80, area: 6.2, R: .52, motor: 'sc111', engineAt: 'frente', cores: [{ n: 'Laranja Scania', c: '#d63a1c' }, { n: 'Vermelho', c: '#a31c1a' }, { n: 'Azul', c: '#234a7d' }, { n: 'Branco', c: '#eceadf' }, { n: 'Amarelo', c: '#dba820' }, { n: 'Verde', c: '#2f5d43' }] },
  s113: { nome: 'Scania T 113 H 360 (1995)', L: 6.6, W: 2.50, H: 3.52, WB: 4.2, massa: 7100, cx: .70, area: 8.0, R: .51, motor: 'sc113', engineAt: 'frente', cores: [{ n: 'Azul-claro', c: '#3b94be' }, { n: 'Branco', c: '#eeeeea' }, { n: 'Vermelho', c: '#a8181b' }, { n: 'Amarelo', c: '#dcab20' }, { n: 'Azul', c: '#1f4684' }, { n: 'Verde', c: '#1f5744' }, { n: 'Prata', c: '#b0b4b8' }] },
  fnm: { nome: 'FNM D-11000 (1968)', L: 5.95, W: 2.45, H: 2.75, WB: 3.4, massa: 6300, cx: .85, area: 6.4, R: .53, motor: 'fnm', engineAt: 'frente', cores: [{ n: 'Verde', c: '#3f6650' }, { n: 'Vermelho', c: '#9c211c' }, { n: 'Azul', c: '#2c5a86' }, { n: 'Bege', c: '#cdbd94' }, { n: 'Cinza', c: '#7b8285' }, { n: 'Laranja', c: '#cc5a20' }] },
};
const { sin, cos, PI, abs, min, max, hypot, sqrt, sign } = Math;
const V = (...a) => new THREE.Vector3(...a);

// materiais próprios, somados à tabela comum
function matP() { const m = mats(); if (!m.chassi) Object.assign(m, { chassi: S('#1b1c1e', .62, .25), plas: S('#2f3134', .72, 0), cinza: S('#6d7174', .55, .1), alum: S('#c4c8cb', .36, .85), aro: S('#8e8f8b', .55, .2), graxa: S('#1c1916', .72, .1), azulE: S('#17305c', .3, .1), verm: S('#9d1712', .4, 0), creme: S('#d9d0ae', .42, .1), prata: S('#a9adb0', .38, .45), cromo2: S('#c3c7ca', .22, .9), borr: S('#121213', .8, 0, { side: 2 }) }); }

// construtor econômico: caixa miúda sai com cantos vivos
function novo() { const b = new B(), cx = b.box; b.box = function (m, pos, s, r = .01, dir, roll) { if (r < .0125) this.geo(m, new THREE.BoxGeometry(...s), pos, dir, roll); else cx.call(this, m, pos, s, r, dir, roll); }; return b; }
function farol(b, s, z, y, r, o = {}) { // farol redondo saltado, com copo na cor do carro e aro cromado
  const h = b.at('x', 1, s * z, y), x = h.p[0] + (o.d ?? .035), rim = o.rim ?? .02, D = [1, 0, s * (o.v ?? .06)]; b.lathe('paint2t', [[r + rim + .012, -.12], [r + rim + .012, -.01], [r + rim * .6, -.002]], [x, y, s * z], D, 32); roundLamp(b, [x, y, s * z], r, D, { nocut: 1, rim }); b.lathe('dk2', [[0, -.062], [r + rim, -.061]], [x, y, s * z], D, 24);
}
/* ---------- ferramentas de casca ---------- */
function folha(b, P, zone, ref, us, vs, proj = true) { // grade virada para longe de ref (ponto ou função do ponto)
  const R = typeof ref === 'function' ? ref : () => ref;
  b.voteFn = T => T.reduce((s, t) => { const p = t.v[0].p, r = R(p); return s + t.n[0] * (p[0] - r[0]) + t.n[1] * (p[1] - r[1]) + t.n[2] * (p[2] - r[2]); }, 0);
  b.grid(P, zone, us, vs, proj); b.voteFn = null;
}
// meia planta da cabine (z >= 0), do meio da traseira ao meio da frente
function planta(q, ins = 0) {
  const xf = q.xf - ins, xr = q.xr + ins, w = q.w - ins, rf = max(.012, q.rf - ins * .75), rr = max(.012, q.rr - ins * .75), bow = q.bow, o = [], bx = z => bow * (z / w) ** 2;
  for (let i = 0; i <= 5; i++) o.push([xr, (w - rr) * i / 5]);
  for (let i = 1; i <= 6; i++) { const a = i / 6 * PI / 2; o.push([xr + rr * (1 - cos(a)), w - rr + rr * sin(a)]); }
  const a0 = xr + rr, a1 = xf - rf - bx(w); for (let i = 1; i < 7; i++) o.push([lerp(a0, a1, i / 7), w]);
  for (let i = 0; i <= 9; i++) { const a = i / 9 * PI / 2, z = w - rf + rf * cos(a); o.push([xf - rf + rf * sin(a) - bx(z), z]); }
  for (let i = 1; i <= 8; i++) { const z = (w - rf) * (1 - i / 8); o.push([xf - bx(z), z]); }
  return o;
}
// cabine: c = {y0,y1 (alto do teto), xf,xr,w,rf,rr,bow: número ou [[y,v]], ro raio do teto, crown, ys}
function cabine(b, c) {
  const f = {}; for (const k of ['xf', 'xr', 'w', 'rf', 'rr', 'bow']) f[k] = pf(c[k]); const at = y => { const o = {}; for (const k in f) o[k] = f[k](y); return o; };
  const yt = c.y1 - c.crown, ye = yt - c.ro, ys = [c.y0]; const n = c.n ?? 9; for (let i = 1; i <= n; i++) ys.push(lerp(c.y0, ye, i / n));
  const rows = ys.map(y => planta(at(y)).map(p => [p[0], y, p[1]])); const top = at(ye);
  for (let k = 1; k <= 6; k++) { const a = k / 6 * PI / 2, ins = (c.rx ?? c.ro) * (1 - cos(a)), y = ye + c.ro * sin(a); rows.push(planta(top, ins).map(p => [p[0], y, p[1]])); }
  const cx = (f.xf(c.y0) + f.xr(c.y0)) / 2, ref = p => [cx, p[1] > ye ? ye - .3 : p[1], 0];
  for (const s of [1, -1]) folha(b, rows.map(r => r.map(p => [p[0], p[1], p[2] * s])), 'side', ref);
  // teto
  const L = rows[rows.length - 1], x0 = L[0][0], x1 = L[L.length - 1][0], N = 8, W = top.w, T = [], us = [0], vs = [];
  L.forEach((p, i) => { const r = []; for (let j = 0; j <= N; j++) { const t = 1 - 2 * j / N, u = (p[0] - x0) / (x1 - x0); r.push([p[0], p[1] + c.crown * (1 - t * t) * sqrt(max(0, 1 - (2 * u - 1) ** 4)) * min(1, p[2] / .3), p[2] * t]); } T.push(r); if (i) us.push(us[i - 1] + max(1e-4, abs(p[0] - L[i - 1][0]))); });
  for (let j = 0; j <= N; j++) vs.push(2 * W * j / N); folha(b, T, 'teto', p => [p[0], p[1] - 1, 0], us, vs);
  // assoalho e forro escuros
  const F = rows[0], q = p => ({ p: [p[0], c.y0 + .012, p[2]], n: [0, -1, 0] }), m = p => ({ p: [p[0], c.y0 + .012, -p[2]], n: [0, -1, 0] }); for (let i = 0; i < F.length - 1; i++) b.quad('dark', q(F[i]), q(F[i + 1]), m(F[i + 1]), m(F[i]));
  b.cf = f; b.c = { R: c.R };
}
// para-lama: caminho no plano x,y (de trás para a frente) e perfil [z, afundamento]; forro escuro por dentro
function paralama(b, path, prof, ref, o = {}) {
  const n = path.length, N = path.map((p, i) => { const a = path[max(0, i - 1)], c = path[min(n - 1, i + 1)], l = hypot(c[0] - a[0], c[1] - a[1]); let q = [-(c[1] - a[1]) / l, (c[0] - a[0]) / l]; if (q[0] * (p[0] - ref[0]) + q[1] * (p[1] - ref[1]) < 0) q = [-q[0], -q[1]]; return q; });
  b.both(s => {
    const mk = d => path.map((p, i) => prof.map(([z, h, zz]) => [p[0] - N[i][0] * (h + d), p[1] - N[i][1] * (h + d), s * z]));
    if (o.mat) { const R = mk(0); for (let i = 0; i < n - 1; i++) for (let j = 0; j < prof.length - 1; j++) { const q = (a, c) => ({ p: R[a][c], n: [N[a][0], N[a][1], 0] }); b.quad(o.mat, q(i, j), q(i + 1, j), q(i + 1, j + 1), q(i, j + 1)); } }
    else folha(b, mk(0), o.zone ?? 'para', [ref[0], ref[1], s * prof[0][0]]);
    const I = mk(.012); for (let i = 0; i < n - 1; i++) for (let j = 0; j < prof.length - 1; j++) { const q = (a, c) => ({ p: I[a][c], n: [-N[a][0], -N[a][1], 0] }); b.quad('dark', q(i, j), q(i + 1, j), q(i + 1, j + 1), q(i, j + 1)); }
  });
}
const arco = (x, y, rx, ry, a0, a1, n) => Array.from({ length: n + 1 }, (_, i) => { const a = lerp(a0, a1, i / n) * PI / 180; return [x + rx * cos(a), y + ry * sin(a)]; });
function tubo(b, m, a, c, r = .015, seg = 10) { const A = V(...a), C = V(...c), d = C.clone().sub(A), l = d.length(); b.geo(m, new THREE.CylinderGeometry(r, r, l, seg).rotateX(PI / 2), A.add(C).multiplyScalar(.5).toArray(), d.toArray()); }
function cano(b, m, pts, r, seg = 10, k = 24) { b.geo(m, new THREE.TubeGeometry(new THREE.CatmullRomCurve3(pts.map(p => V(...p)), false, 'catmullrom', .4), k, r, seg)); }
const gap = (b, path, closed = true, w = .009) => b.both(s => b.strip('gap', 'z', s, path, w, 0, { closed, step: .035 }));
// letras de traço reto
const F = { S: [[[1, .82], [.8, 1], [.2, 1], [0, .82], [0, .64], [.2, .52], [.8, .48], [1, .36], [1, .18], [.8, 0], [.2, 0], [0, .18]]], C: [[[1, .8], [.8, 1], [.2, 1], [0, .8], [0, .2], [.2, 0], [.8, 0], [1, .2]]], A: [[[0, 0], [.5, 1], [1, 0]], [[.22, .34], [.78, .34]]], N: [[[0, 0], [0, 1], [1, 0], [1, 1]]], I: [[[.5, 0], [.5, 1]]], F: [[[0, 0], [0, 1], [1, 1]], [[0, .52], [.8, .52]]], M: [[[0, 0], [0, 1], [.5, .3], [1, 1], [1, 0]]], R: [[[0, 0], [0, 1], [.8, 1], [1, .85], [1, .62], [.8, .5], [0, .5]], [[.5, .5], [1, 0]]], H: [[[0, 0], [0, 1]], [[1, 0], [1, 1]], [[0, .5], [1, .5]]], L: [[[0, 1], [0, 0], [1, 0]]], D: [[[0, 0], [0, 1], [.7, 1], [1, .75], [1, .25], [.7, 0], [0, 0]]], '-': [[[.1, .5], [.9, .5]]], 1: [[[.2, .78], [.6, 1], [.6, 0]]], 3: [[[0, .85], [.2, 1], [.8, 1], [1, .85], [1, .65], [.8, .52], [.4, .52]], [[.8, .52], [1, .38], [1, .15], [.8, 0], [.2, 0], [0, .15]]], 6: [[[1, .85], [.8, 1], [.2, 1], [0, .8], [0, .2], [.2, 0], [.8, 0], [1, .15], [1, .4], [.8, .55], [0, .55]]], 0: [[[.2, 0], [0, .2], [0, .8], [.2, 1], [.8, 1], [1, .8], [1, .2], [.8, 0], [.2, 0]]] };
function letras(b, m, str, o) { // o: ax ('x'), sg, c (centro no plano), y (meio), h, w, gap, t (traço), d (relevo), fixo (x)
  const st = o.w + o.gap, wd = c => c === 'I' ? .35 : c === ' ' ? .6 : c === '1' ? .7 : 1; let L = 0; for (const c of str) L += o.w * wd(c) + o.gap; let u = -(L - o.gap) / 2;
  for (const c of str) {
    const w = o.w * wd(c); if (c !== ' ') {
      const q = o.c + (o.ax === 'z' ? 1 : -1) * o.sg * (u + w / 2), s = b.at(o.ax, o.sg, q, o.y) ?? { p: [0, 0, 0], n: [0, 0, 0] }, p = o.ax === 'x' ? [o.fixo ?? s.p[0], o.y, q] : [q, o.y, o.fixo ?? s.p[2]], n = o.fixo !== undefined ? (o.ax === 'x' ? [o.sg, 0, 0] : [0, 0, o.sg]) : s.n;
      for (const T of F[c]) for (let i = 0; i < T.length - 1; i++) { const a = T[i], e = T[i + 1], ax = (c === 'I' ? 0 : (a[0] - .5) * (w - o.t)), ay = (a[1] - .5) * (o.h - o.t), bx = (c === 'I' ? 0 : (e[0] - .5) * (w - o.t)), by = (e[1] - .5) * (o.h - o.t), g = new THREE.BoxGeometry(hypot(bx - ax, by - ay) + o.t * .8, o.t, o.d); g.rotateZ(Math.atan2(by - ay, bx - ax)); g.translate((ax + bx) / 2, (ay + by) / 2, o.d / 2 + (o.e ?? 0)); b.geo(m, g, p, n); }
    } u += w + o.gap;
  }
}
const barra = (b, m, z0, z1, y, h, d, o) => b.strip(m, 'x', 1, [[z0, y], [z1, y]], h, d, { step: .06, ...o });

/* ---------- rodas ---------- */
function rodaP(R, tipo, dupla, dianteira, seg = 30) {
  const w = novo(), W = .28, h = W / 2, r = R - .235, off = dupla ? .168 : 0; // r: talão do aro 20/22"
  const pneu = z => { const k = [[r - .004, -h * .66], [r + .012, -h * .86], [r + .06, -h * 1.0], [r + .13, -h * 1.05], [R - .05, -h * .98], [R - .016, -h * .88], null, [R - .016, -h * .88], [R - .001, -h * .8], [R, -h * .44], [R - .012, -h * .40], [R, -h * .34], [R, h * .34], [R - .012, h * .40], [R, h * .44], [R - .001, h * .8], [R - .016, h * .88], null, [R - .016, h * .88], [R - .05, h * .98], [r + .13, h * 1.05], [r + .06, h * 1.0], [r + .012, h * .86], [r - .004, h * .66]].map(q => q && [q[0], q[1] + z]); k.keep = 1; w.lathe('tire', k.reverse(), null, null, seg); };
  // o perfil invertido precisa da normal para fora
  pneu(off); if (dupla) pneu(-off);
  const f = off + h * .74, sup = (m, p, s = seg) => w.lathe(m, p, null, null, s), fc = dupla ? off - .06 : h * .45;
  const aro = z => { const e = z + h * .74; sup('aro', [[r + .014, e - .004], [r + .012, e + .008], [r - .002, e + .008], [r - .012, e - .002], [r - .016, e - .03], [r - .02, e - .07]]); };
  aro(off); { const k = [[r - .018, -off - h * .7], [r - .02, f - .06]]; k.keep = 1; sup('dark', k, 28); }
  sup('drum', [[.205, -off - h * .5], [.205, dupla ? off - .12 : -.03], [.19, dupla ? off - .1 : -.01], [0, dupla ? off - .1 : -.01]], 24);
  if (tipo === 'raio') { // cubo raiado fundido com castanhas (Trilex)
    const n = 6; for (let i = 0; i < n; i++) {
      const a = i / n * 2 * PI + PI / 6, z0 = fc - .035, g = plate2(rpoly([[.05, -.046], [.05, .046], [r - .07, .026], [r - .012, .034], [r - .012, -.034], [r - .07, -.026]], .012, 1), .045, .010), P = g.attributes.position; for (let k = 0; k < P.count; k++) { const q = hypot(P.getX(k), P.getY(k)); P.setZ(k, P.getZ(k) + z0 + (dianteira ? .035 : -.02) * (1 - (q / r) ** 2) + max(0, q - r * .72) * .35); } g.computeVertexNormals(); g.rotateZ(a); w.geo('aro', g);
      const e = [cos(a) * (r - .034), sin(a) * (r - .034)]; w.box('chassi', [e[0], e[1], fc + .045], [.05, .06, .022], .008, [0, 0, 1], a); w.lathe('steel', [[0, .026], [.012, .025], [.015, .018], [.015, 0]], [e[0], e[1], fc + .052], [0, 0, 1], 6);
    }
    const z = fc + (dianteira ? .03 : 0); sup('aro', dianteira ? [[0, z + .085], [.05, z + .082], [.062, z + .07], null, [.062, z + .06], [.088, z + .055], [.1, z + .035], [.115, z - .02]] : [[0, z + .15], [.055, z + .148], [.068, z + .135], [.072, z + .06], null, [.072, z + .05], [.1, z + .045], [.112, z + .02], [.118, z - .03]], 26);
    for (let i = 0; i < 8; i++) { const a = i / 8 * 2 * PI, q = dianteira ? .076 : .087; w.lathe('steel', [[0, .012], [.008, .011], [.01, 0]], [q * cos(a), q * sin(a), z + (dianteira ? .056 : .045)], [0, 0, 1], 6); }
  } else { // disco de aço com dez porcas e janelas
    const cv = dianteira ? 1 : -1, zc = dianteira ? h * .62 : off - .09, zb = dianteira ? h * .1 : off + .01;
    sup('aro', dianteira ? [[.1, zc], [.165, zc - .002], [.18, zc - .012], [r - .05, zb + .012], [r - .016, zb]] : [[.09, zc], [.17, zc], [.19, zc + .012], [r - .05, zb], [r - .018, zb + .004]]);
    for (let i = 0; i < 10; i++) { const a = i / 10 * 2 * PI, g = new THREE.CircleGeometry(1, 12); g.scale(.017, .024, 1); const q = r - .05, m = lerp(.185, r - .05, .55); g.rotateY(dianteira ? .55 : -.55); g.translate(m, 0, lerp(zc - (dianteira ? .012 : -.012), zb + (dianteira ? .012 : 0), .55) + .005); g.rotateZ(a); w.geo('dark', g); const c = i / 10 * 2 * PI + .3; w.lathe('steel', [[0, .034], [.01, .033], [.0155, .022], [.0165, 0]], [.142 * cos(c), .142 * sin(c), zc], [0, 0, 1], 6); }
    sup('aro', dianteira ? [[0, zc + .062], [.05, zc + .06], [.066, zc + .05], [.07, zc + .02], [.1, zc + .012], [.104, zc]] : [[0, zc + .17], [.07, zc + .168], [.088, zc + .15], [.092, zc + .02], [.112, zc]], 24);
  }
  return Object.entries(w.bk).map(([k, v]) => [k, toGeo(v)]);
}
function rodas(o) { const d = rodaP(o.R, o.tipo, false, true, o.seg), t = rodaP(o.R, o.tipo, true, false, o.seg); return [[o.FX, 1], [o.FX, -1], [o.RX, 1], [o.RX, -1]].map(([x, s], i) => ({ x, z: s * (i < 2 ? o.zf : o.zr), R: o.R, geos: i < 2 ? d : t })); }

/* ---------- chassi, quinta roda, lanternas ---------- */
function chassi(b, o) { // o: x0 (cauda), x1, FX, RX, R, y (alto da longarina), zr, zf
  const y = o.y, L = o.x1 - o.x0, xm = (o.x0 + o.x1) / 2, H = .25;
  b.both(s => {
    b.box('chassi', [xm, y - H / 2, s * .40], [L, H, .01], .003); for (const k of [0, 1]) b.box('chassi', [xm, y - k * H + (k ? .005 : -.005), s * .435], [L, .012, .08], .003);
    for (let x = o.x0 + .12; x < o.x0 + 2.4; x += .24) for (const q of [.06, .19]) b.lathe('steel', [[0, .01], [.008, .009], [.01, 0]], [x, y - q, s * .405], [0, 0, s], 6);
    // feixes de molas
    for (const [X, lm, n, ya] of [[o.FX, 1.35, 6, o.R + .09], [o.RX, 1.45, 8, o.R + .11]]) { for (let i = 0; i < n; i++) { const l = lm * (1 - i / n * .75), g = new THREE.BoxGeometry(l, .013, .08, 6, 1, 1), P = g.attributes.position; for (let k = 0; k < P.count; k++) P.setY(k, P.getY(k) + .13 * (P.getX(k) / (lm / 2)) ** 2 - i * .015); g.computeVertexNormals(); g.translate(X, ya + .03, s * .47); b.geo('chassi', g); } for (const q of [-1, 1]) b.box('chassi', [X + q * lm / 2, ya + .19, s * .47], [.07, .16, .09], .015); for (const q of [-.06, .06]) b.box('chassi', [X + q, ya, s * .47], [.02, .2, .1], .006); }
    // cuícas de freio
    b.lathe('chassi', [[.075, 0], [.085, .02], [.085, .1], [.07, .13], [0, .14]], [o.RX + .2, o.R + .03, s * .36], [1, .2, 0], 14);
    // paralama traseiro curto e parabarro
    if (o.para !== 0) { const P = arco(o.RX, o.R, o.R + .1, o.R + .1, o.a0 ?? 38, o.a1 ?? 142, 14), z0 = o.zr - .32, z1 = o.zr + .32; for (let i = 0; i < 14; i++) { const q = (k, z, d) => { const n = nz(P[k], [o.RX, o.R]); return { p: [P[k][0] + n[0] * d, P[k][1] + n[1] * d, s * z], n: [n[0], n[1], 0] }; }; b.quad(o.mp ?? 'plas', q(i, z0, 0), q(i + 1, z0, 0), q(i + 1, z1, 0), q(i, z1, 0)); const D = k => { const e = q(k, z0, -.006), g = q(k, z1, -.006); e.n = g.n = e.n.map(c => -c); return [e, g]; }, [a, c] = D(i), [e, g] = D(i + 1); b.quad('dark', a, e, g, c); const l = (k, d) => { const e = q(k, z1, d); e.n = [0, 0, s]; return e; }; b.quad(o.mp ?? 'plas', l(i, 0), l(i + 1, 0), l(i + 1, -.035), l(i, -.035)); } tubo(b, 'chassi', [o.RX, o.R + .57, s * .44], [o.RX, o.R + .57, s * (o.zr + .2)], .018); }
    const xb = o.RX - o.R - .13; b.box('borr', [xb, .5, s * o.zr], [.012, .56, .56], .004); tubo(b, 'chassi', [xb, .8, s * .43], [xb, .8, s * (o.zr + .27)], .016);
  });
  for (const x of [o.x0 + .03, o.RX - .55, o.RX + .55, (o.FX + o.RX) / 2, o.x1 - .04]) b.box('chassi', [x, y - H / 2, 0], [.1, .18, .8], .012);
  // eixos, diferencial e cardã
  tubo(b, 'chassi', [o.RX, o.R, -o.zr], [o.RX, o.R, o.zr], .075, 14); b.lathe('chassi', [[0, .2], [.12, .19], [.2, .13], [.225, 0], [.2, -.12], [.1, -.18], [0, -.19]], [o.RX, o.R + .01, 0], [1, 0, 0], 20); tubo(b, 'graxa', [o.RX + .2, o.R + .04, 0], [o.FX - 1.0, y - .2, 0], .05, 12);
  b.box('chassi', [o.FX, o.R - .03, 0], [.09, .1, o.zf * 2 - .3], .02); b.both(s => b.box('chassi', [o.FX, o.R, s * (o.zf - .16)], [.12, .2, .1], .03)); tubo(b, 'chassi', [o.FX - .2, o.R + .02, -o.zf + .2], [o.FX - .2, o.R + .02, o.zf - .2], .02);
  // quinta roda
  const q = o.RX + (o.q5 ?? .12), t = y + .2; b.box('chassi', [q, y + .035, 0], [.95, .035, .98], .008); b.both(s => { b.box('chassi', [q, y + .1, s * .36], [.3, .12, .07], .02); b.lathe('steel', [[0, .03], [.03, .028], [.035, 0]], [q, y + .13, s * .395], [0, 0, s], 12); });
  const pr = []; for (let i = 0; i <= 22; i++) { const a = lerp(118, -118, i / 22) * PI / 180; pr.push([cos(a) * .46, sin(a) * .46]); } // prato aberto para trás
  const pl = [...pr, [-.44, -.30], [-.44, -.16], [-.12, -.045], [0, -.05], [.04, 0], [0, .05], [-.12, .045], [-.44, .16], [-.44, .30]]; const g = plate2(pl.map(p => [p[0], -p[1]]), .035, .005); g.rotateX(-PI / 2); g.rotateZ(-.05 * -1); g.translate(q, t - .02, 0); b.geo('graxa', g);
  // travessa traseira com lanternas e placa
  const x = o.x0; b.box('chassi', [x - .01, y - .13, 0], [.06, .2, 1.9], .012); b.both(s => { if (o.redondas) for (const [z, m, r] of [[.62, 'red', .055], [.78, 'amber', .045]]) { b.lathe('chrome', [[r + .01, 0], [r + .01, .02], [r, .026]], [x - .038, y - .13, s * z], [-1, 0, 0], 20); b.lathe(m, [[0, .04], [r * .6, .036], [r, .022]], [x - .038, y - .13, s * z], [-1, 0, 0], 18); } else { b.box('blk', [x - .05, y - .13, s * .74], [.04, .15, .40], .01); for (const [z, m, w] of [[.86, 'amber', .11], [.735, 'red', .12], [.61, 'red', .10]]) b.box(m, [x - .072, y - .13, s * z], [.02, .12, w], .006); } });
  b.dec.push({ k: 'plate', x: x - .048, y: y - .13, z: 0, w: .40, h: .13, sg: -1 }); b.both(s => b.lathe('chrome', [[0, .02], [.02, .018], [.022, 0]], [x - .04, y - .05, s * .26], [-1, 0, 0], 10));
  // mangueiras espirais de ar
  if (o.xm) b.box('chassi', [o.xm - .56, y + .08, 0], [.05, .20, .36], .01); if (o.xm) for (const [z, m] of [[-.12, 'verm'], [0, 'azulE'], [.12, 'blk']]) { const P = []; for (let i = 0; i <= 72; i++) { const u = i / 72; P.push(V(lerp(o.xm - .05, o.xm - .55, u) + .035 * cos(u * 10 * 2 * PI), y + .75 - .60 * sin(u * PI / 2) ** 1 - .22 * sin(u * PI) + .035 * sin(u * 10 * 2 * PI), z + u * .02)); } b.geo(m, new THREE.TubeGeometry(new THREE.CatmullRomCurve3(P), 72, .008, 3)); }
}
const nz = (p, c) => { const l = hypot(p[0] - c[0], p[1] - c[1]); return [(p[0] - c[0]) / l, (p[1] - c[1]) / l]; };
function tanque(b, m, x0, x1, y, z, h, w, o = {}) { // tanque de cantos redondos deitado em x
  const sh = rpoly([[-w / 2, -h / 2], [w / 2, -h / 2], [w / 2, h / 2], [-w / 2, h / 2]], o.r ?? min(w, h) * .42, 6); b.geo(m, plate2(sh, x1 - x0 - .02, .01), [x0 + .01, y, z], [1, 0, 0]);
  for (const k of [.22, .78]) b.geo('steel', plate2(grow(sh, .004), .045, .001), [lerp(x0, x1, k) - .022, y, z], [1, 0, 0]);
  if (!o.liso) { for (const x of [x0 - .004, x1 - .008]) b.geo(m, plate2(grow(sh, .008), .012, .002), [x, y, z], [1, 0, 0]); b.lathe('chrome', [[0, .055], [.045, .052], [.05, .04], [.05, 0]], [x1 - .14, y + h / 2 - .02, z + sign(z) * w * .12], [0, 1, sign(z) * .25], 16); }
  for (const k of [.22, .78]) b.box('chassi', [lerp(x0, x1, k), y, sign(z) * .52], [.06, h * .8, .2], .01);
}
function retrovisor(b, p0, p1, c, h, w, m = 'blk') { // p0,p1: pontos de fixação; c: centro do espelho (lado +z)
  b.both(s => { const Z = p => [p[0], p[1], p[2] * s]; const a = [c[0], c[1] + h / 2 + .03, c[2]], d = [c[0], c[1] - h / 2 - .03, c[2]]; tubo(b, m, Z(p0), Z(a), .010); tubo(b, m, Z(p1), Z(d), .010); tubo(b, m, Z(a), Z(d), .010); b.box(m, [c[0], c[1], s * c[2]], [.045, h, w], .02); b.box('mir', [c[0] - .0235, c[1], s * c[2]], [.004, h * .92, w * .88], .002); });
}
function interiorP(b, o) { b.box('dk2', [o.dx, o.dy, 0], [.34, .3, o.w * 2], .06); wheelSt(b, o.dx - .32, o.dy + .16, .52, .245, .95 + (o.t ?? 0)); seats(b, [[o.sx, .55, .55], [o.sx, -.55, .55]], o.sy, .5, 'seat', .6); if (o.cama) b.box('seat', [o.cama, o.sy + .1, 0], [.5, .18, o.w * 1.9], .06); }

/* ---------- 1. Scania L 111 ---------- */
function jacare() {
  matP(); const b = novo(), R = .52, FX = 1.86, RX = -1.99, w = 1.06;
  cabine(b, { R, y0: .98, y1: 2.80, ro: .15, rx: .17, crown: .07, xf: [[.98, 1.36], [1.72, 1.36], [1.80, 1.35], [2.65, 1.17]], xr: [[.98, -.42], [2.65, -.38]], w: [[.98, w - .02], [1.6, w], [1.8, w - .005], [2.65, w - .085]], rf: .20, rr: .12, bow: .07 });
  // capô: seções de trás para a frente, com o nariz arredondado e fechado
  const top = pf([[1.2, 1.82], [1.6, 1.81], [2.3, 1.775], [2.92, 1.715]]), hw = pf([[1.2, .82], [1.6, .77], [2.3, .665], [2.92, .575]]), xs = [1.2, 1.4, 1.6, 1.8, 2.0, 2.2, 2.4, 2.6, 2.75, 2.85], xn = 3.02, rn = .13, yb = .74, H = [];
  const sec = (x, i) => { const t = top(x) - i * .9, W = hw(x) - i * .7, o = [], r = .11, c = .035; for (let k = 0; k <= 5; k++) o.push([x, lerp(yb, t - c - r, k / 5), W + .02 * (1 - k / 5)]); for (let k = 1; k <= 7; k++) { const a = k / 7 * PI / 2; o.push([x, t - c - r + r * sin(a), W - r + r * cos(a)]); } for (let k = 1; k <= 5; k++) { const z = (W - r) * (1 - k / 5); o.push([x, t - c * (z / (W - r)) ** 2, z]); } return [...o, ...o.slice(0, -1).reverse().map(p => [p[0], p[1], -p[2]])]; };
  for (const x of xs) H.push(sec(x, 0)); for (let k = 0; k <= 6; k++) { const a = k / 6 * PI / 2; H.push(sec(xn - rn + rn * sin(a), rn * (1 - cos(a)))); }
  folha(b, H, 'capo', p => [p[0] - .05, 1.1, 0]);
  { const q = H[H.length - 1], m = (q.length - 1) / 2, G = []; for (let j = 0; j <= m; j++) { const r = []; for (let k = 0; k <= 8; k++) r.push([q[j][0], q[j][1], lerp(q[j][2], -q[j][2], k / 8)]); G.push(r); } const us = [0]; for (let j = 1; j <= m; j++) us.push(us[j - 1] + max(1e-4, G[j][0][1] - G[j - 1][0][1])); folha(b, G, 'nariz', [0, 1, 0], us, Array.from({ length: 9 }, (_, k) => k * 1.3 / 8)); }
  // para-lamas abaulados
  const pt = [[.95, .60], [.985, .74], [1.05, .92], ...arco(1.80, .80, .72, .50, 158, 92, 7), ...arco(2.24, .92, .45, .378, 84, 4, 7), [2.695, .82], [2.69, .70], [2.68, .60]], pr = [[.60, .0], [.75, .0], [.92, .003], [1.02, .016], [1.10, .045], [1.165, .092], [1.205, .15], [1.222, .21], [1.225, .25]];
  paralama(b, pt, pr, [1.86, .55]);
  b.normals(34);
  b.both(s => { const X = [1.06, 1.4, 1.8, 2.2, 2.52]; for (let i = 0; i < 4; i++) { const q = (x, y) => ({ p: [x, y, s * (hw(x) + .034)], n: [0, 0, s] }), t = x => x < 1.3 ? 1.0 : x > 2.45 ? 1.16 : 1.262; b.quad('dark', q(X[i], .72), q(X[i + 1], .72), q(X[i + 1], t(X[i + 1])), q(X[i], t(X[i]))); } });
  // grade: dois grupos de barras em pé
  b.both(s => { b.cut('x', 1, rpoly([[s * .055, .86], [s * .385, .86], [s * .385, 1.575], [s * .055, 1.575]], .02), 'blk', { zone: ['nariz', 'capo'], nmin: .3 }); for (let i = 0; i < 7; i++) b.box('creme', [xn + .010, 1.2175, s * (.075 + i * .0485)], [.034, .745, .026], .008); for (const y of [.875, 1.56]) b.box('creme', [xn - .004, y, s * .22], [.016, .022, .33], .004); });
  b.lathe('chrome', [[0, .012], [.026, .010], [.032, 0]], [xn + .002, 1.635, 0], [1, 0, 0], 20); b.lathe('dk2', [[0, .015], [.018, .013]], [xn + .002, 1.635, 0], [1, 0, 0], 16);
  // faróis redondos no para-lama, com moldura
  b.both(s => { farol(b, s, .895, .965, .098, { rim: .022, v: .10, d: .052 }); for (let i = 0; i < 7; i++) b.strip('dark', 'x', 1, [[s * (.80 + i * .032), 1.105], [s * (.80 + i * .032), 1.165]], .017, .003, { step: .02 }); });
  // borracha preta na junção do para-lama com o capô
  b.both(s => cano(b, 'borr', pt.slice(2, -1).map(q => [q[0] + .006, q[1] + .008, s * max(.632, hw(q[0]) + .016)]), .015, 8, 40));
  // vincos e fechos do capô
  b.both(s => { const L = [[1.40, 1.665], [2.0, 1.648], [2.5, 1.612], [2.90, 1.580]]; b.strip('gap', 'z', s, L, .011, 0, { step: .05 }); b.strip('gap', 'z', s, [[2.70, 1.595], [2.70, .78]], .008, 0, { step: .05 }); b.strip('chrome', 'z', s, [[1.72, 1.548], [2.40, 1.512]], .016, .008, { step: .05 }); });
  b.strip('gap', 'x', 1, [[-.54, 1.592], [.54, 1.592]], .011, 0, { step: .05 });
  // borracha entre capô e cabine
  // para-brisa inteiro
  windowX(b, 1, rpoly([[-.90, 1.93], [.90, 1.93], [.845, 2.47], [-.845, 2.47]], .10, 5), { raw: 1, rub: .024 });
  b.both(s => { wiper(b, 1, s * .50, 1.915, s * .10, 2.03); });
  // portas, vidros e quebra-vento
  const porta = rpoly([[.14, 1.03], [.90, 1.03], [.98, 1.20], [1.13, 1.34], [1.15, 1.84], [1.02, 2.54], [.14, 2.54]], .07); gap(b, porta);
  windowS(b, [[.21, 1.90], [.79, 1.90], [.79, 2.46], [.21, 2.46]], { r: .05, rub: .016 }); windowS(b, [[.835, 1.90], [1.075, 1.90], [.975, 2.46], [.835, 2.46]], { r: .03, rub: .016 });
  windowS(b, [[-.27, 1.95], [.05, 1.95], [.05, 2.42], [-.27, 2.42]], { r: .06, rub: .016 });
  windowX(b, -1, [[-.42, 1.98], [.42, 1.98], [.40, 2.38], [-.40, 2.38]], { r: .06, rub: .018 });
  handle(b, .26, 1.74, 'chrome', .15); b.both(s => { for (const y of [1.2, 1.7]) b.box('blk', [1.142, y, s * (w + .006)], [.03, .08, .018], .005); b.box('chrome', [.075, 1.78, s * (w + .045)], [.018, .62, .018], .008); for (const y of [1.5, 2.06]) b.box('chrome', [.075, y, s * (w + .02)], [.018, .02, .06], .005); });
  b.both(s => letras(b, 'chrome', 'SCANIA', { ax: 'z', sg: s, c: 1.56, y: 1.555, h: .036, w: .034, gap: .012, t: .009, d: .008 }));
  b.both(s => letras(b, 'chrome', '111', { ax: 'z', sg: s, c: 2.53, y: 1.505, h: .058, w: .038, gap: .014, t: .013, d: .010 }));
  // pala externa, luzes de teto e buzinas a ar
  { const M = 14, q = (z, k) => { const x0 = 1.20 - .07 * (z / .9) ** 2; return [[x0 + .0, 2.575 - .02 * (z / .9) ** 2, z], [x0 + .27, 2.52 - .03 * (z / .9) ** 2, z]][k]; }; for (let i = 0; i < M; i++) { const z0 = lerp(-.93, .93, i / M), z1 = lerp(-.93, .93, (i + 1) / M), n = [.3, .95, 0], u = [-.3, -.95, 0]; const e = (z, k, d, n) => ({ p: q(z, k).map((c, j) => c + d * [.3, .95, 0][j]), n }); b.quad('plas', e(z0, 0, .012, n), e(z1, 0, .012, n), e(z1, 1, .012, n), e(z0, 1, .012, n)); b.quad('plas', e(z0, 0, 0, u), e(z1, 0, 0, u), e(z1, 1, 0, u), e(z0, 1, 0, u)); b.quad('plas', e(z0, 1, 0, [1, 0, 0]), e(z1, 1, 0, [1, 0, 0]), e(z1, 1, .012, [1, 0, 0]), e(z0, 1, .012, [1, 0, 0])); } }
  for (const z of [-.72, -.16, 0, .16, .72]) { b.box('amber', [1.045, 2.765 - .05 * (z / .8) ** 2 , z], [.05, .035, .08], .014); }
  for (const [z, l] of [[.36, .50], [.47, .40]]) { b.lathe('chrome', [[.0, 0], [.022, .005], [.022, .05], [.012, .06], [.014, l * .6], [.024, l * .85], [.055, l], [.050, l], [.01, l * .75]].map(q => q), [.45, 2.865, z], [1, 0, 0], 16); b.box('chrome', [.62, 2.83, z], [.02, .06, .02], .004); }
  // para-choque, ganchos
  const la = (h, f) => [[-.02, -h], [.0, -h - .004], [f, -h + .012], [f + .008, 0], [f, h - .012], [0, h + .004], [-.02, h]];
  bumper(b, 'prata', 1, { x: 3.20, w: 1.20, r: .20, ret: .34, bow: .10, y: .715, prof: la(.088, .014) }); bumper(b, 'cromo2', 1, { x: 3.17, w: 1.17, r: .20, ret: .30, bow: .10, y: .405, prof: la(.062, .012) });
  for (const y of [.575, .525]) bumper(b, 'chrome', 1, { x: 3.15, w: 1.15, r: .20, ret: .26, bow: .10, y, prof: [[0, -.012], [.012, -.006], [.012, .006], [0, .012]] });
  b.box('blk', [3.02, .55, 0], [.05, .22, 1.7], .02); b.both(s => { for (const z of [.30, .80]) b.box('chassi', [3.09 - z * .06, .55, s * z], [.10, .30, .05], .01); b.box('chassi', [2.90, .60, s * .42], [.4, .16, .09], .01); b.box('blk', [2.78, .55, s * .92], [.40, .20, .04], .01); });
  b.box('dk2', [3.219, .722, 0], [.014, .070, .34], .012); b.dec.push({ k: 'plate', x: 3.193, y: .545, z: 0, w: .40, h: .13, sg: 1 }); b.box('blk', [3.176, .545, 0], [.02, .145, .415], .004);
  // piso xadrez sobre o para-choque e faróis auxiliares
  b.both(s => { const P = [[2.62, .60], [3.00, .60], [3.10, .55], [3.13, .75], [3.09, .98], [2.96, 1.13], [2.62, 1.15]]; b.geo('alum', plate2(rpoly(P.map(q => [q[0], -q[1]]), .01, 1), .012, .002).rotateX(-PI / 2).scale(1, 1, s), [0, .795, 0], undefined); });
  b.box('alum', [3.08, .795, 0], [.12, .012, 1.12], .004);
  b.both(s => { const q = [3.03, .905, s * .665]; b.lathe('chrome', [[0, -.085], [.05, -.075], [.085, -.03], [.092, 0], [.092, .012], [.080, .016]], q, [1, 0, s * .08], 28); b.lathe('lens2', [[0, .022], [.05, .018], [.080, .008]], q, [1, 0, s * .08], 24); b.box('chassi', [3.02, .81, s * .665], [.03, .05, .03], .006); });
  // estribo, degraus e saias
  b.both(s => { b.box('chassi', [.42, .575, s * .99], [.92, .035, .42], .01); for (let i = 0; i < 6; i++) b.box('alum', [.42, .596, s * (.84 + i * .06)], [.86, .008, .02], .003); b.box('chassi', [.42, .78, s * .80], [.94, .40, .02], .006); b.box('chassi', [.42, .36, s * 1.03], [.5, .03, .3], .008); for (const q of [-.22, .22]) b.box('chassi', [.42 + q, .47, s * 1.03], [.025, .22, .28], .006); });
  tanque(b, 'alum', -1.02, .06, .66, .88, .56, .56); // diesel
  b.box('chassi', [-.18, .70, -.86], [.46, .42, .50], .02); b.box('blk', [-.18, .925, -.86], [.48, .03, .52], .01); tanque(b, 'chassi', -1.02, -.50, .62, -.78, .29, .29, { r: .145, liso: 1 }); b.lathe('chassi', [[0, .62], [.12, .60], [.13, .58], [.13, .03], [.11, 0], [0, 0]].reverse(), [-1.05, .92, -.78], [1, 0, 0], 18);
  // filtro de ar e escape vertical atrás da cabine
  b.lathe('chassi', [[.0, 0], [.15, .01], [.16, .04], [.16, .55], [.14, .60], [.07, .62], [.07, .74]], [-.62, 1.05, .78], [0, 1, 0], 20); b.lathe('blk', [[.0, .10], [.09, .09], [.11, .05], [.11, 0]], [-.62, 1.79, .78], [0, 1, 0], 18);
  cano(b, 'graxa', [[.9, .62, -.35], [.2, .55, -.45], [-.5, .74, -.50], [-.62, 1.0, -.74]], .055); b.lathe('steel', [[.06, 0], [.095, .03], [.095, .80], [.055, .84], [.05, .9], [.05, 1.78], [.044, 1.78], [.044, 1.6]], [-.62, 1.0, -.76], [0, 1, 0], 20); { const k = [[.112, .1], [.112, .78]]; b.lathe('alum', k, [-.62, 1.0, -.76], [0, 1, 0], 14); }
  retrovisor(b, [1.10, 2.42, .98], [1.17, 1.92, 1.03], [1.22, 2.17, 1.24], .36, .18); b.both(s => { tubo(b, 'blk', [1.10, 2.42, .98 * s], [1.22, 1.98, 1.24 * s], .007, 8); tubo(b, 'blk', [1.17, 1.92, 1.03 * s], [1.22, 2.36, 1.24 * s], .007, 8); b.lathe('blk', [[0, -.05], [.045, -.035], [.062, 0], [.058, .012]], [1.22, 1.90, 1.24 * s], [-1, 0, 0], 18); b.lathe('mir', [[0, .024], [.03, .020], [.056, .010]], [1.22, 1.90, 1.24 * s], [-1, 0, 0], 16); });
  interiorP(b, { dx: 1.10, dy: 1.70, w: .92, sx: .28, sy: 1.42 });
  chassi(b, { x0: -3.12, x1: 2.90, FX, RX, R, y: .98, zf: .985, zr: .915, xm: -.40, redondas: 1, mp: 'chassi', a0: 45, a1: 135 });
  return fin(b, 'jacare', { R, FX, RX, rodas: rodas({ R, FX, RX, tipo: 'disco', seg: 26, zf: .985, zr: .915 }), tail: V(-.62, 2.78, -.76), plate: 'ABC-1979', black: 0, forro: [-.6, 1.37, 1.4] });
}

/* ---------- 2. Scania T 113 H (bicudo) ---------- */
function matT() { const m = mats(), f = c => S(c, .4, .02, { polygonOffset: true, polygonOffsetFactor: -1, polygonOffsetUnits: -1 }); if (!m.fume) Object.assign(m, { fume: S('#2b0f22', .16, .1, { side: 2 }), tanqueC: S('#6f7376', .5, .15), polido: S('#d3d6d8', .24, .9), faixa1: f('#ef6b66'), faixa2: f('#c48fc4'), faixa3: f('#7b2553') }); }
// cores das faixas conforme a pintura: [clara, meio, escura]
function coresFaixa(c) { const h = {}; new THREE.Color(c).getHSL(h, THREE.SRGBColorSpace); if (h.s < .25 && h.l > .5) return ['#2c62ba', '#86a8de', '#1c2f70']; if (h.s < .25) return ['#e9e6de', '#9aa0a6', '#b3202a']; if (h.h < .05 || h.h > .92) return ['#f3efe6', '#e2a08c', '#4a0d14']; if (h.h < .2) return ['#c9281e', '#e8843a', '#5a1722']; return ['#ef6b66', '#c48fc4', '#7b2553']; }
const desloca = (p, d) => p.map((q, i) => { const a = p[max(0, i - 1)], c = p[min(p.length - 1, i + 1)], l = hypot(c[0] - a[0], c[1] - a[1]) || 1; return [q[0] - (c[1] - a[1]) / l * d, q[1] + (c[0] - a[0]) / l * d]; });
function rodaAlu(R, dupla, dianteira, seg = 30) { // alumínio polido, dez furos redondos, cubo saliente
  const w = novo(), h = .14, r = R - .235, off = dupla ? .168 : 0, f = off + h * .74, fc = dupla ? off - .055 : h * .55, L = (m, p, s = seg) => w.lathe(m, p, null, null, s);
  for (const z of dupla ? [off, -off] : [0]) { const k = [[r - .004, -h * .66], [r + .012, -h * .86], [r + .06, -h], [r + .13, -h * 1.05], [R - .05, -h * .98], [R - .016, -h * .88], null, [R - .016, -h * .88], [R - .001, -h * .8], [R, -h * .44], [R - .012, -h * .40], [R, -h * .34], [R, h * .34], [R - .012, h * .40], [R, h * .44], [R - .001, h * .8], [R - .016, h * .88], null, [R - .016, h * .88], [R - .05, h * .98], [r + .13, h * 1.05], [r + .06, h], [r + .012, h * .86], [r - .004, h * .66]].map(q => q && [q[0], q[1] + z]); k.keep = 1; L('tire', k.reverse()); }
  L('polido', [[r + .014, f - .004], [r + .012, f + .009], [r - .002, f + .010], [r - .012, f], [r - .018, f - .03], [r - .024, dupla ? fc - .03 : fc - .05]]);
  { const k = [[r - .018, -off - h * .7], [r - .02, f - .06]]; k.keep = 1; L('dark', k, 26); } L('drum', [[.205, -off - h * .5], [.205, fc - .09], [0, fc - .08]], 20);
  const zr = fc - (dupla ? .03 : .05); L('polido', [[.10, fc + .012], [.150, fc + .010], [.165, fc], [r - .085, fc - .012], [r - .045, zr + .012], [r - .022, zr]]);
  const u = r - .064; for (let i = 0; i < 10; i++) { const a = i / 10 * 2 * PI, g = new THREE.CircleGeometry(.024, 14), k = new THREE.RingGeometry(.024, .030, 14); for (const [q, m, e] of [[g, 'dark', .0085], [k, 'steel', .0075]]) { q.rotateY(dupla ? .28 : .5); q.translate(u, 0, lerp(fc - .012, zr + .012, .48) + e); q.rotateZ(a); w.geo(m, q); } const c = a + PI / 10; w.lathe('steel', [[0, .034], [.010, .033], [.0155, .022], [.0165, 0]], [.135 * cos(c), .135 * sin(c), fc + .010], [0, 0, 1], 6); }
  L('polido', dianteira ? [[0, fc + .145], [.030, fc + .143], [.040, fc + .13], [.046, fc + .09], [.075, fc + .08], [.086, fc + .065], [.092, fc + .02], [.104, fc + .01]] : [[0, fc + .19], [.045, fc + .188], [.058, fc + .172], [.062, fc + .10], [.085, fc + .09], [.095, fc + .07], [.099, fc + .015], [.108, fc + .008]], 24);
  return Object.entries(w.bk).map(([k, v]) => [k, toGeo(v)]);
}
function s113() {
  matP(); matT(); const b = novo(), R = .51, FX = 2.0, RX = -2.2, w = 1.15;
  // cabine leito
  cabine(b, { R, y0: 1.20, y1: 2.90, ro: .15, rx: .20, crown: .05, n: 10, xf: [[1.20, 2.06], [1.80, 2.06], [1.88, 2.04], [2.60, 1.80], [2.75, 1.74]], xr: [[1.20, .42], [2.75, .45]], w: [[1.20, w - .01], [1.6, w], [1.9, w - .004], [2.75, w - .085]], rf: .15, rr: .08, bow: .06 });
  // capô: reto, quadrado, abrindo para trás; nariz em bloco
  const xn = 3.12, rn = .035, topo = pf([[1.88, 1.845], [2.15, 1.835], [xn, 1.725]]), hw = pf([[1.88, 1.153], [1.98, 1.13], [2.15, 1.02], [2.6, .815], [xn, .585]]), fundo = x => x > 2.86 ? .93 : 1.24, H = [];
  const sec = (x, i) => { const T = topo(x) - i, W = hw(x) - i, yb = fundo(x), r = .045, c = .03, o = []; for (let k = 0; k <= 4; k++) o.push([x, lerp(yb, T - c - r, k / 4), W + .012 * (1 - k / 4)]); for (let k = 1; k <= 4; k++) { const a = k / 4 * 1.42; o.push([x, T - c - r + r * sin(a), W - r + r * cos(a)]); } for (const q of [.80, .78, .4, 0]) { const z = (W - r) * q; o.push([x, T - c * .55 * q * q - (q > .79 ? .012 : 0), z]); } return [...o, ...o.slice(0, -1).reverse().map(p => [p[0], p[1], -p[2]])]; };
  for (const x of [1.88, 1.98, 2.08, 2.15, 2.4, 2.6, 2.8, 2.86, 2.861, 3.0]) H.push(sec(x, 0)); for (let k = 0; k <= 4; k++) { const a = k / 4 * PI / 2; H.push(sec(xn - rn + rn * sin(a), rn * (1 - cos(a)))); }
  folha(b, H, 'capo', p => [p[0] - .02, 1.3, 0]);
  { const q = H[H.length - 1], m = (q.length - 1) / 2, G = [], us = [0]; for (let j = 0; j <= m; j++) { const r = []; for (let k = 0; k <= 6; k++) r.push([q[j][0], q[j][1], lerp(q[j][2], -q[j][2], k / 6)]); G.push(r); if (j) us.push(us[j - 1] + max(1e-4, abs(q[j][1] - q[j - 1][1]))); } folha(b, G, 'nariz', [0, 1.3, 0], us, Array.from({ length: 7 }, (_, k) => k * 1.17 / 6)); }
  // para-lama angular, separado do capô
  const pT = pf([[1.28, 1.17], [1.70, 1.185], [1.95, 1.28], [2.2, 1.30], [2.93, 1.245]]), pZ = pf([[1.28, 1.165], [1.8, 1.19], [2.05, 1.225], [2.7, 1.225], [2.93, 1.205]]);
  b.both(s => { const xf = 2.95, rr = .04, sc = (x, i) => { const T = pT(x) - i, Z = pZ(x) - i, o = [[x, T, .42 * s], [x, T, .8 * s], [x, T - .004, (Z - .085) * s]]; for (let k = 1; k <= 5; k++) { const a = k / 5 * PI / 2; o.push([x, T - .06 + .056 * cos(a), s * (Z - .085 + .085 * sin(a))]); } for (const y of [1.05, .9, .7, .42]) o.push([x, min(y, T - .07), s * (Z - (y < .8 ? .006 : 0))]); return o; }, P = []; for (const x of [1.28, 1.4, 1.6, 1.75, 1.87, 1.97, 2.1, 2.3, 2.5, 2.7, 2.85, xf - rr]) P.push(sc(x, 0)); for (let k = 1; k <= 4; k++) { const a = k / 4 * PI / 2; P.push(sc(xf - rr + rr * sin(a), rr * (1 - cos(a)))); }
    folha(b, P, 'para', p => [p[0], 1.0, s * .4]); const q = P[P.length - 1].slice(2), G = q.map(p => Array.from({ length: 5 }, (_, k) => [p[0], p[1], lerp(.42 * s, p[2], k / 4)])), us = [0]; for (let j = 1; j < q.length; j++) us.push(us[j - 1] + max(1e-4, abs(q[j][1] - q[j - 1][1]))); folha(b, G, 'farol', [2, 1, 0], us, [0, .2, .4, .6, .8]); });
  // para-choque grosso na cor do carro
  const PB = [[-.16, -.265], [-.05, -.26], [-.018, -.235], [.0, -.09], [.006, -.07], [.0, .20], [-.012, .235], [-.045, .255], [-.20, .262]]; bumper(b, 'paint', 1, { x: 3.30, w: 1.245, r: .17, ret: .38, bow: .11, y: .635, prof: PB });
  b.normals(32);
  arch(b, FX, .645, { y: R, y0: .43, lip: .022, zone: ['para'] });
  // grade: cinco barras largas na cor, vãos pretos
  const gd = rpoly([[-.525, .955], [.525, .955], [.525, 1.585], [-.525, 1.585]], .02, 2); b.cut('x', 1, gd, 'blk', { zone: ['nariz', 'capo'], nmin: .3 });
  for (let i = 0; i < 5; i++) { const y = 1.462 - i * .112; b.box('paint2t', [xn + .006, y, 0], [.050, .056, 1.05], .016); b.box('dark', [xn + .001, y - .053, 0], [.004, .05, 1.03], .001); } for (let i = 0; i < 26; i++) b.box('dk2', [xn + .004, 1.537, lerp(-.5, .5, i / 25)], [.008, .075, .008], .001);
  b.lathe('chrome', [[0, .014], [.022, .013], [.030, .008], [.031, 0]], [xn + .006, 1.537, -.44], [1, 0, 0], 20); b.lathe('cinza', [[0, .0155], [.021, .0145]], [xn + .006, 1.537, -.44], [1, 0, 0], 18);
  b.box('blk', [xn + .003, 1.642, 0], [.014, .092, .60], .005); letras(b, 'white', 'SCANIA', { ax: 'x', sg: 1, c: 0, y: 1.642, h: .070, w: .084, gap: .007, t: .0165, d: .005, fixo: xn + .010 }); b.box('paint2t', [xn - .006, .945, 0], [.055, .052, 1.12], .014); b.box('dk2', [xn - .06, .90, 0], [.05, .10, 1.2], .01);
  letras(b, 'blk', '360', { ax: 'x', sg: 1, c: -.40, y: 1.126, h: .050, w: .050, gap: .010, t: .011, d: .004, fixo: xn + .031 });
  // vincos do capô e emblemas laterais
  b.both(s => {
    b.strip('gap', 'z', s, [[2.13, 1.29], [2.13, 1.78]], .008, 0); b.strip('gap', 'z', s, [[1.90, 1.28], [1.90, 1.80]], .008, 0); b.strip('gap', 'z', s, [[2.13, 1.375], [3.10, 1.335]], .006, 0, { step: .1 }); b.strip('gap', 'y', 1, [[2.0, s * .60], [2.16, s * .58], [3.06, s * .40]], .012, 0, { step: .1 });
    const em = (m, x, y, d, t, r, e = 0) => { const h = b.at('z', s, x, y); if (h) b.box(m, h.p.map((c, i) => c + h.n[i] * e), [d[0], d[1], t], r, h.n); return h; };
    em('blk', 2.40, 1.530, [.38, .138], .016, .005, .004); const e2 = { ax: 'z', sg: s, y: 1.530, t: .021, d: .006, e: .020 }; letras(b, 'white', '113', { ...e2, c: 2.40 + s * -.050, h: .096, w: .074, gap: .008 }); letras(b, 'white', 'H', { ...e2, c: 2.40 + s * .102, y: 1.514, h: .064, w: .060, gap: 0, t: .017 });
    em('blk', 2.82, 1.545, [.27, .022], .022, .006, .035); for (const x of [2.70, 2.94]) em('blk', x, 1.545, [.045, .042], .045, .012, .016);
    const p = b.at('z', s, 2.20, 1.63), q = b.at('z', s, 2.03, 1.42); const pr = (h, d) => h.p.map((c, i) => c + h.n[i] * d); tubo(b, 'blk', pr(p, .03), pr(q, .03), .016, 8); b.lathe('blk', [[0, .05], [.024, .045], [.028, 0]], p.p, p.n, 12); b.box('blk', pr(q, .02), [.055, .09, .04], .014, q.n);
    b.strip('gap', 'z', s, [[2.10, 1.255], [2.93, 1.205]], .006, 0, { step: .1 });
  });
  // para-brisa quase plano
  windowX(b, 1, [[-1.0, 1.90], [1.0, 1.90], [.945, 2.62], [-.945, 2.62]], { r: .11, rub: .034 }); for (const z of [.86, .16]) wiper(b, 1, z, 1.875, z - .56, 1.99);
  // portas, vidro, vinco do leito
  gap(b, rpoly([[1.03, 1.235], [1.86, 1.235], [1.86, 1.86], [1.60, 2.60], [1.03, 2.60]], .04), true, .010);
  windowS(b, [[1.10, 1.89], [1.79, 1.89], [1.555, 2.535], [1.10, 2.535]], { r: .045, rub: .030 }); b.both(s => { b.strip('blk', 'z', s, [[1.08, 2.565], [1.56, 2.565], [1.80, 1.91]], .034, .022, { step: .1 }); });
  b.both(s => { const v = rpoly([[.60, 1.93], [.94, 1.93], [.94, 2.50], [.60, 2.50]], .055); b.strip('paint2t', 'z', s, v, .026, .010, { closed: true, step: .1 }); b.strip('gap', 'z', s, grow(v, -.016), .005, 0, { closed: true, step: .1 }); for (const y of [1.315, 1.60]) b.strip('gap', 'z', s, [[.46, y], [1.85, y]], .005, 0, { step: .1 }); const h = b.at('z', s, 1.13, 1.52); b.box('blk', [1.14, 1.52, h.p[2] + s * .014], [.15, .030, .022], .008); b.lathe('chrome', [[0, .008], [.012, .007], [.014, 0]], [1.23, 1.52, h.p[2]], [0, 0, s], 10); });
  // faixas: sobem atrás da porta, e a dupla embaixo
  { const p = [[2.66, 1.655], [1.9, 1.685], [.86, 1.735]]; for (let k = 0; k <= 8; k++) { const a = k / 8 * PI / 2 * .95; p.push([.70 - .17 * sin(a), 1.915 - .17 * cos(a)]); } p.push([.525, 2.2], [.54, 2.62]); b.both(s => { for (const [m, d, l] of [['faixa1', -.024, .042], ['faixa2', .008, .020], ['faixa3', .036, .034]]) { b.strip(m, 'z', s, desloca(p, d), l, 0, { step: .05 }); } for (const [m, y, l] of [['faixa1', 1.455, .036], ['faixa2', 1.424, .022], ['faixa3', 1.396, .030]]) b.strip(m, 'z', s, [[.47, y], [1.85, y]], l, 0, { step: .1 }); }); }
  // faróis e piscas no canto
  b.both(s => {
    b.box('blk', [2.957, 1.055, s * .925], [.05, .285, .56], .02); b.box('silver', [2.975, 1.042, s * .845], [.03, .185, .27], .03); b.box('lamp', [2.990, 1.042, s * .845], [.022, .195, .28], .03); b.lathe('mir', [[0, -.022], [.045, -.016], [.07, 0]], [2.995, 1.042, s * .845], [1, 0, 0], 20); for (let i = -3; i <= 3; i++) b.box('lens', [3.002, 1.042, s * (.845 + i * .036)], [.003, .17, .003], .001);
    b.box('blk', [2.86, 1.055, s * 1.19], [.21, .285, .05], .012); b.box('amber', [2.905, 1.042, s * 1.168], [.17, .185, .112], .02); b.box('blk', [2.80, 1.235, s * 1.12], [.05, .02, .05], .006); tubo(b, 'blk', [2.88, 1.22, s * 1.10], [2.88, 1.86, s * 1.12], .005, 6);
  });
  // recorte central, placa e neblina no para-choque
  const zc = { zone: ['bumpf'], nmin: .3 }; b.cut('x', 1, rpoly([[-.155, .735], [.155, .735], [.155, .815], [-.155, .815]], .035, 3), 'dark', zc); b.both(s => { b.cut('x', 1, rpoly([[s * .58, .415], [s * .99, .415], [s * 1.04, .525], [s * .58, .525]], .015, 2), 'dk2', zc); for (const z of [.685, .87]) { const h = b.at('x', 1, s * z, .47); b.box('silver', [h.p[0] - .006, .472, s * z], [.15, .080, .014], .006, [1, 0, s * .15]); b.box('lamp2', [h.p[0] + .004, .472, s * z], [.155, .085, .016], .008, [1, 0, s * .15]); } for (const [z, y] of [[.13, .86], [.42, .70]]) { const h = b.at('x', 1, s * z, y); b.lathe('dk2', [[0, .004], [.012, .003], [.013, 0]], h.p, h.n, 10); } });
  b.dec.push({ k: 'plate', x: 3.312, y: .625, z: 0, w: .40, h: .13, sg: 1 }); b.box('blk', [3.303, .625, 0], [.016, .145, .415], .004); b.box('chassi', [2.98, .55, 0], [.30, .26, 2.0], .02);
  // guarda-sol fumê
  { const pr = [[1.74, 2.835], [1.92, 2.805], [2.055, 2.70], [2.105, 2.545], [2.155, 2.515]], N = 16, q = (i, j) => { const z = lerp(-1.13, 1.13, j / N), u = abs(z) / 1.13, p = pr[i]; return [p[0] - .20 * u ** 5 * (i ? 1 : .3) - .05 * u * u, p[1] - .035 * u ** 4, z]; }; for (let i = 0; i < 4; i++) for (let j = 0; j < N; j++) { const n = [[.15, 1, 0], [.5, .85, 0], [.85, .5, 0], [.6, .8, 0]][i], n2 = [[.3, .95, 0], [.7, .7, 0], [.97, .2, 0], [.6, .8, 0]][i]; const e = (a, c, m) => ({ p: q(a, c), n: m }); b.quad('fume', e(i, j, n), e(i, j + 1, n), e(i + 1, j + 1, n2), e(i + 1, j, n2)); }
    b.both(s => { { const a = q(1, s > 0 ? N - 2 : 2), c = q(2, s > 0 ? N - 2 : 2); b.box('white', [(a[0] + c[0]) / 2, (a[1] + c[1]) / 2, a[2]], [.13, .085, .012], .004, [.62, .78, 0]); } const j = s > 0 ? N : 0; for (let i = 0; i < 3; i++) b.quad('fume', { p: q(i, j), n: [0, 0, s] }, { p: q(i + 1, j), n: [0, 0, s] }, { p: [1.72, 2.60, s * 1.075], n: [0, 0, s] }, { p: [1.70, 2.66, s * 1.07], n: [0, 0, s] }); }); }
  // defletor alto de ombros redondos
  { const M = 12, N = 20, x0 = 1.50, x1 = .30, hd = t => .035 + .60 * (1 - (1 - t) ** 2.1), G = []; for (let i = 0; i <= M; i++) { const t = i / M, W = lerp(.93, .97, t), r = []; for (let j = 0; j <= N; j++) { const a = j / N * PI, c = cos(a), n = sin(a); r.push([lerp(x0, x1, t) - .10 * abs(c) ** 3 * (1 - t), 2.875 + hd(t) * n ** .25, -sign(c) * abs(c) ** .38 * W]); } G.push(r); }
    const nn = (i, j) => { const a = G[max(0, i - 1)][j], c = G[min(M, i + 1)][j], d = G[i][max(0, j - 1)], e = G[i][min(N, j + 1)], u = V(c[0] - a[0], c[1] - a[1], c[2] - a[2]), v = V(e[0] - d[0], e[1] - d[1], e[2] - d[2]), n = u.cross(v).normalize(); if (n.y * 1.0 + n.z * G[i][j][2] < 0) n.negate(); return n.toArray(); };
    for (let i = 0; i < M; i++) for (let j = 0; j < N; j++) { const q = (a, c) => ({ p: G[a][c], n: nn(a, c) }); b.quad('paint2t', q(i, j), q(i + 1, j), q(i + 1, j + 1), q(i, j + 1)); }
    for (let j = 1; j < N; j++) b.tri3('dark', G[M][0], G[M][j], G[M][j + 1], [-1, 0, 0]);
    b.box('paint2t', [1.40, 3.005, 0], [.20, .10, .66], .035, [0, 0, 1]); b.box('lens2', [1.506, 3.02, 0], [.012, .036, .48], .004); b.both(s => { const L = []; for (let i = 1; i <= M; i++) { const g = G[i][s > 0 ? N - 6 : 6]; L.push({ p: g, n: nn(i, s > 0 ? N - 6 : 6) }); } b.sweep('paint2t', L, [[-.03, -.002], [-.016, .012], [.016, .012], [.03, -.002]]); }); }
  // aletas laterais atrás da cabine
  b.both(s => { const zy = y => (y < 1.9 ? 1.176 : 1.176 - .095 * (y - 1.9)), P = [[.425, 1.26], [.08, 1.26], [.08, 1.9], [.08, 3.20], [.40, 3.205], [.58, 3.17], [.72, 3.09], [.82, 2.98], [.87, 2.86], [.72, 2.80], [.56, 2.72], [.45, 2.60], [.43, 1.9]], g = plate2(P, .022, .004), A = g.attributes.position; for (let i = 0; i < A.count; i++) A.setZ(i, s * (zy(A.getY(i)) - .022 + A.getZ(i))); if (s < 0) { const q = A.array; for (let i = 0; i < q.length; i += 9) for (let k = 0; k < 3; k++) { const t = q[i + 3 + k]; q[i + 3 + k] = q[i + 6 + k]; q[i + 6 + k] = t; } } g.computeVertexNormals(); b.geo('paint2t', g); for (const y of [2.38]) b.box('gap', [.255, y, s * (zy(y) + .0045)], [.34, .008, .003], .001); for (const [x, y] of [[.16, 2.42], [.16, 3.08], [.16, 1.36]]) b.box('dk2', [x, y, s * (zy(y) + .005)], [.04, .06, .003], .001); });
  // buzinas e antenas no teto
  for (const [z, l] of [[.62, .30], [.76, .26], [-.62, .30]]) { b.lathe('blk', [[0, 0], [.022, .005], [.022, .06], [.014, .07], [.018, l * .6], [.050, l], [.045, l], [0, l * .7]], [1.40, 2.985, z], [1, 0, 0], 12); b.box('blk', [1.50, 2.94, z], [.04, .09, .03], .006); } b.both(s => { tubo(b, 'blk', [1.42, 2.84, s * .97], [1.36, 3.32, s * .99], .005, 6); b.lathe('blk', [[0, .03], [.02, .02], [.022, 0]], [1.42, 2.82, s * .97], [0, 1, 0], 10); });
  // degraus na cor, com pisos claros e SCANIA em relevo
  b.both(s => { b.box('paint2t', [1.20, .80, s * .99], [.52, .80, .03], .008); b.box('paint2t', [1.10, 1.10, s * 1.145], [.50, .22, .03], .012); for (const x of [1.295, .93]) b.box('paint2t', [x, .72, s * 1.075], [.030, .66, .17], .008); for (const y of [.44, .70, .95]) { b.box('alum', [1.11, y, s * 1.065], [.34, .022, .17], .006); b.box('dk2', [1.11, y + .012, s * 1.065], [.30, .004, .11], .001); } letras(b, 'paint2t', 'SCANIA', { ax: 'z', sg: s, c: 1.07, y: 1.10, h: .055, w: .046, gap: .012, t: .012, d: .008, fixo: s * 1.160 }); });
  retrovisor(b, [1.76, 2.44, 1.07], [1.86, 1.88, 1.13], [1.95, 2.10, 1.36], .48, .23);
  // baterias, tanques cinza com cintas, reservatórios
  b.both(s => { b.box('blk', [.64, .80, s * .92], [.50, .34, .46], .03); b.box('dk2', [.64, .98, s * .92], [.52, .03, .48], .01); b.box('blk', [.62, .50, s * .86], [.40, .20, .34], .03); for (const x of [.52, .76]) b.box('dk2', [x, .82, s * 1.155], [.14, .22, .014], .005); b.lathe('cinza', [[0, .03], [.06, .028], [.085, .01], [.088, 0]], [.43, .92, s * 1.10], [.35, 0, s], 18);
    tanque(b, 'tanqueC', -.80, .36, .76, s * .90, .60, .58, { r: .13 }); for (const x of [-.56, .10]) { const y0 = .76, H2 = .315, W2 = .305, z = d => s * (.90 + d); cano(b, 'aro', [[x, y0 + H2, z(-.2)], [x, y0 + H2 + .008, z(W2 - .1)], [x, y0 + H2 - .06, z(W2 + .01)], [x, y0, z(W2 + .014)], [x, y0 - H2 + .06, z(W2 + .01)], [x, y0 - H2, z(W2 - .1)]], .013, 6, 14); } });
  tanque(b, 'chassi', -1.36, -.92, .70, .78, .28, .28, { r: .14, liso: 1 }); cano(b, 'graxa', [[.9, .52, -.5], [.55, .36, -.62], [.52, .34, -1.02]], .05);
  interiorP(b, { dx: 1.84, dy: 1.74, w: 1.0, sx: 1.22, sy: 1.52, cama: .70, t: .15 });
  chassi(b, { x0: -3.24, x1: 2.98, FX, RX, R, y: .99, zf: 1.02, zr: .93, xm: .42, a0: 14, a1: 172, mp: 'tanqueC' });
  const d = rodaAlu(R, false, true), t = rodaAlu(R, true, false), RO = [[FX, 1.02, d], [FX, -1.02, d], [RX, .93, t], [RX, -.93, t]].map(([x, z, geos]) => ({ x, z, R, geos }));
  const G = fin(b, 's113', { R, FX, RX, rodas: RO, tail: V(.52, .34, -1.06), plate: 'ABC-1995', forro: [.3, 2.0, 1.5] });
  // faixas com material próprio, trocadas junto com a cor
  const U = G.userData, fx = {}; G.traverse(o => { if (/^faixa/.test(o.name)) o.material = fx[o.name] = o.material.clone(); }); let base; const pinta = c => { const k = coresFaixa(c); for (let i = 0; i < 3; i++) fx['faixa' + (i + 1)]?.color.set(k[i]); };
  Object.defineProperty(U, 'setCor', { configurable: true, enumerable: true, set(f) { base = f; }, get() { return c => { base?.(c); pinta(c); }; } });
  return G;
}

/* ---------- 3. FNM D-11000 ---------- */
function fnm() {
  matP(); const b = novo(), R = .53, FX = 1.70, RX = -1.70, w = 1.175, D = 2.86;
  cabine(b, { R, y0: .74, y1: 2.72, ro: .20, rx: .25, crown: .07, n: 11, xf: [[.74, D - .035], [1.1, D], [1.6, D - .005], [1.8, D - .025], [2.45, D - .17]], xr: [[.74, .78], [2.45, .82]], w: [[.74, w - .02], [1.2, w], [1.7, w - .01], [2.45, w - .085]], rf: .36, rr: .22, bow: .10 });
  b.normals(34);
  arch(b, FX, .67, { y: R, y0: .7, lip: .03 });
  // boca com barras cromadas e escudo central
  b.both(s => { const P = rpoly([[s * .0, 1.02], [s * .70, 1.02], [s * .84, 1.23], [s * .72, 1.44], [s * .0, 1.44]], .09, 5); b.cut('x', 1, rpoly([[0, 1.02, 0], [s * .70, 1.02], [s * .84, 1.23], [s * .72, 1.44], [0, 1.44, 0]], .09, 5), 'blk', { nmin: .2 }); });
  const boca = rpoly([[-.70, 1.02], [.70, 1.02], [.84, 1.23], [.72, 1.44], [-.72, 1.44], [-.84, 1.23]], .09, 5); b.strip('chrome', 'x', 1, grow(boca, .008), .032, .018, { closed: true, step: .06 });
  for (let i = 0; i < 6; i++) { const y = 1.066 + i * .066, l = lerp(.66, .84, 1 - abs(y - 1.23) / .21) - .045; b.both(s => barra(b, 'chrome', s * .19, s * l, y, .024, .022)); }
  const esc = rpoly([[-.20, 1.575], [0, 1.60], [.20, 1.575], [.245, 1.40], [.16, 1.12], [0, .93], [-.16, 1.12], [-.245, 1.40]], .075, 3); b.cut('x', 1, esc, 'blk', { nmin: .2 }); b.cut('x', 1, esc, 'blk', { nmin: .2, from: 'blk' }); { const g = plate2(esc.map(p => [-p[0], p[1]]), .022, .004); b.geo('blk', g, [D - .006, 0, 0], [1, 0, 0]); b.geo('chrome', plate2(grow(esc, .022).map(p => [-p[0], p[1]]), .012, .008), [D - .006, 0, 0], [1, 0, 0]); }
  for (let i = 0; i < 7; i++) { const y = 1.03 + i * .046, l = min(.19, (y - .93) * .66); b.box('chrome', [D + .026, y, 0], [.012, .014, l * 2], .004); }
  { const p = [D + .02, 1.445, 0]; b.lathe('chrome', [[0, .018], [.105, .018], [.118, .012], [.12, 0]], p, [1, 0, 0], 28); b.lathe('verm', [[0, .0205], [.104, .0195]], p, [1, 0, 0], 26); letras(b, 'white', 'FNM', { ax: 'x', sg: 1, c: 0, y: 1.445, h: .078, w: .046, gap: .014, t: .013, d: .009, fixo: D + .040 }); }
  letras(b, 'chrome', 'D-11000', { ax: 'x', sg: 1, c: .62, y: 1.60, h: .062, w: .048, gap: .016, t: .0135, d: .010 });
  // faróis baixos e piscas
  b.both(s => { const h = b.at('x', 1, s * .86, .885); roundLamp(b, [h.p[0] + .005, .885, s * .86], .095, [1, 0, s * .28], { rim: .026 }); const q = b.at('x', 1, s * .97, 1.21); b.lathe('chrome', [[.052, 0], [.052, .012], [.044, .018]], q.p, q.n, 18); b.lathe('amber', [[0, .035], [.028, .03], [.044, .012]], q.p, q.n, 18); });
  // para-brisa bipartido
  b.both(s => windowX(b, 1, [[s * .045, 1.76], [s * .86, 1.77], [s * .82, 2.33], [s * .045, 2.345]], { r: .09, rub: .022 })); b.both(s => wiper(b, 1, s * .42, 2.37, s * .30, 1.95));
  b.both(s => { b.strip('gap', 'x', 1, [[s * .1, 1.665], [s * .5, 1.665]], .03, 0); }); // tomadas de ar
  // portas curtas, terminando em cima da roda
  gap(b, rpoly([[2.28, .98], [2.44, .98], [2.45, 1.70], [2.33, 2.40], [1.60, 2.40], [1.60, 1.29], [2.02, 1.29, .02]], .05), true, .011);
  windowS(b, [[1.68, 1.78], [2.06, 1.78], [2.06, 2.31], [1.68, 2.31]], { r: .06, rub: .016 }); windowS(b, [[2.10, 1.78], [2.36, 1.78], [2.275, 2.31], [2.10, 2.31]], { r: .035, rub: .016 }); windowS(b, [[1.06, 1.84], [1.42, 1.84], [1.42, 2.25], [1.06, 2.25]], { r: .08, rub: .016 });
  windowX(b, -1, [[-.42, 1.84], [.42, 1.84], [.40, 2.22], [-.40, 2.22]], { r: .07, rub: .018 }); handle(b, 1.72, 1.62, 'chrome', .15);
  b.both(s => { b.strip('chrome', 'z', s, [[.98, 1.50], [2.40, 1.50]], .026, .010, { step: .08 }); for (const y of [1.42, 2.1]) { const h = b.at('z', s, 2.445, y); if (h) b.box('paint2t', [2.44, y, h.p[2] + s * .008], [.035, .08, .02], .006); } b.box('chrome', [1.52, 1.82, s * (w + .035)], [.018, .55, .018], .008); for (const y of [1.57, 2.06]) b.box('chrome', [1.52, y, s * (w + .005)], [.018, .02, .07], .005); });
  // pingadeira
  b.both(s => b.strip('paint2t', 'z', s, [[.98, 2.44], [2.36, 2.44], [2.50, 2.40]], .018, .014, { step: .06 }));
  for (const z of [-.60, 0, .60]) b.box('amber', [2.42 - .1 * z * z, 2.625 - .02 * z * z, z], [.055, .035, .085], .014);
  // para-choque reto
  b.box('cinza', [2.935, .60, 0], [.05, .24, 2.40], .012); for (const y of [.495, .705]) b.box('cinza', [2.90, y, 0], [.12, .03, 2.40], .008); b.both(s => { b.box('chassi', [2.75, .60, s * .42], [.35, .15, .09], .01); b.lathe('dark', [[0, .001], [.05, .001]], [2.961, .60, s * .42], [1, 0, 0], 16); b.lathe('chrome', [[0, .015], [.018, .012], [.022, 0]], [2.96, .60, s * .75], [1, 0, 0], 10); }); b.dec.push({ k: 'plate', x: 2.972, y: .60, z: 0, w: .40, h: .13, sg: 1 }); b.box('blk', [2.958, .60, 0], [.022, .145, .415], .004);
  // degraus
  b.both(s => { b.box('chassi', [2.45, .50, s * 1.05], [.30, .03, .24], .008); for (const q of [-.13, .13]) b.box('chassi', [2.45 + q, .63, s * .96], [.025, .28, .03], .006); });
  retrovisor(b, [2.36, 2.34, 1.05], [2.47, 1.85, 1.09], [2.56, 2.08, 1.27], .32, .17);
  // tanque cilíndrico, baterias, reservatórios, estepe e escape vertical
  tanque(b, 'chassi', -.86, .36, .66, .88, .58, .58, { r: .29 }); b.box('chassi', [.18, .70, -.84], [.46, .42, .50], .02); b.box('blk', [.18, .925, -.84], [.48, .03, .52], .01); tanque(b, 'chassi', -.88, -.16, .62, -.80, .30, .30, { r: .15, liso: 1 });
  cano(b, 'graxa', [[1.6, .60, -.30], [1.0, .56, -.42], [.66, .72, -.62], [.62, 1.0, -.78]], .05); b.lathe('steel', [[.055, 0], [.09, .03], [.09, .75], [.05, .79], [.048, .85], [.048, 1.72], [.042, 1.72], [.042, 1.55]], [.62, 1.0, -.80], [0, 1, 0], 20); b.lathe('alum', [[.106, .08], [.106, .72]], [.62, 1.0, -.80], [0, 1, 0], 14);
  b.lathe('chassi', [[.0, 0], [.14, .01], [.15, .04], [.15, .50], [.13, .55], [.06, .57], [.06, .72]], [.60, 1.05, .80], [0, 1, 0], 20); b.lathe('blk', [[.0, .10], [.08, .09], [.10, .05], [.10, 0]], [.60, 1.77, .80], [0, 1, 0], 18);
  interiorP(b, { dx: 2.52, dy: 1.60, w: .98, sx: 1.80, sy: 1.34, cama: 1.10, t: .2 });
  chassi(b, { x0: -2.88, x1: 2.76, FX, RX, R, y: .99, zf: 1.0, zr: .915, xm: .78, redondas: 1, mp: 'chassi', a0: 45, a1: 135 });
  return fin(b, 'fnm', { R, FX, RX, rodas: rodas({ R, FX, RX, tipo: 'raio', zf: 1.0, zr: .915 }), tail: V(.62, 2.72, -.80), plate: 'ABC-1968', black: 1, forro: [.6, 2.9, 1.4] });
}
export const VEIC1 = { jacare, s113, fnm };
