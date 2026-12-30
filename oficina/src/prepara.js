/* Preparação a sério: combustível, turbo montado, mapa por giro, embreagem e câmbio que aguentam (ou não) */
import { DIESEL, INJ, VARIANTE } from './dados.js';
import { DADOS } from './motor.js';
const cl = (v, a, b) => (v < a ? a : v > b ? b : v);
const sm = (a, b, x) => ((x = cl((x - a) / (b - a), 0, 1)), x * x * (3 - 2 * x));
export const base = c => DADOS[VARIANTE[c.mod]];
/* [nome, preço, texto] */
export const TM = {
  tam: ['Tamanho da turbina', [['Pequena', 0], ['Média', 900], ['Grande', 2200], ['Gigante', 4200]]],
  col: ['Coletor de escape', [['Fundido', 0], ['Tubular', 900], ['Pulsativo', 1700]]],
  wg: ['Wastegate', [['Interna', 0], ['Externa', 1100]]],
};
const TAM = [
  { ini: 1500, cheio: 2600, bar: 0.9, alto: -0.15 },
  { ini: 2100, cheio: 3300, bar: 1.4, alto: -0.05 },
  { ini: 2800, cheio: 4200, bar: 1.8, alto: 0.03 },
  { ini: 3500, cheio: 5000, bar: 2.3, alto: 0.08 },
];
export const novoTm = () => ({ tam: 0, col: 0, wg: 0 });
/* turbina que está no carro: giro em que acorda, giro cheio, pressão máxima e fôlego em alta */
export function turboDe(c) {
  const T = c.tn,
    i = (T && T.i) || {},
    rm = base(c).rpmMax;
  if (i.turbo1) return DIESEL(c.t) ? { k: 'turbo1', bar: 0.8, ini: rm * 0.4, cheio: rm * 0.62, alto: 0 } : { k: 'turbo1', bar: 0.8, ini: 1500, cheio: 2700, alto: 0 };
  if (i.turbo2) return { k: 'turbo2', bar: 1.4, ini: 2500, cheio: 3900, alto: 0 };
  if (!i.turbom) return null;
  const m = T.tm || novoTm(),
    a = TAM[m.tam],
    e = rm / 6000,
    g = [0, 220, 450][m.col];
  return {
    k: 'turbom',
    bar: Math.min(a.bar, m.wg ? 9 : 1.1),
    ini: (a.ini - g) * e,
    cheio: (a.cheio - g) * e,
    alto: a.alto + 0.015 * m.col,
  };
}
/* o que a mistura e o ponto pedem naquela pressão */
export const pede = (c, bar) => {
  const i = c.tn.i;
  return DIESEL(c.t)
    ? { mist: (i.bomba ? 0.42 : 0.1) + 0.2 * bar, pont: 1 - 3 * bar }
    : { mist: 0.12 + 0.35 * bar, pont: 1 - (i.intercooler ? 6 : 9) * bar + (i.comando ? 2 : 0) + (i.alcool ? 4 : 0) };
};
/* quanto combustível passa, em vezes a força original */
export const vazao = c => {
  const i = c.tn.i,
    b = i.bicos2 ? 6 : i.bicos ? 2.5 : 1.55,
    p = i.bombac ? 6 : 1.65;
  return { b, p, m: Math.min(b, p), falta: b <= p ? 'bicos' : 'bomba' };
};
/* quanto a embreagem e o câmbio seguram, em vezes o torque original */
export const segura = c => {
  const i = (c.tn && c.tn.i) || {};
  return { emb: i.emb2 ? 7 : i.emb1 ? 2.7 : 1.8, cx: i.cambioR ? 7 : 2 };
};
export const torqueOrig = c => base(c).torqueMax.kgfm * 9.81;
export const limiteBar = c => {
  const i = c.tn.i;
  return (i.forjado ? (i.prisio ? 2.4 : 1.45) : 0.65) + (i.alcool ? 0.1 : 0);
};
/* 5 faixas de giro do mapa da FullTech */
export const FX = [0.27, 0.44, 0.61, 0.79, 0.96];
export const giroFx = rm => FX.map(f => Math.round((f * rm) / 100) * 100);
const noMapa = (a, u) => {
  if (u <= FX[0]) return a[0];
  for (let i = 1; i < 5; i++) if (u <= FX[i]) return a[i - 1] + ((a[i] - a[i - 1]) * (u - FX[i - 1])) / (FX[i] - FX[i - 1]);
  return a[4];
};
export const temMapa = c => !!(c.tn && c.tn.i.fulltech && !DIESEL(c.t));
export function mapa(c) {
  const T = c.tn;
  return T.mp || (T.mp = { c: Array(5).fill(T.mist), p: Array(5).fill(T.pont) });
}
const press = (tb, bar, r) => (tb ? bar * sm(tb.ini, tb.cheio, r) : 0);
/* mapa perfeito (folga = 0) ou mapa base, rico e atrasado (folga = 1) */
export function mapaBom(c, rm, folga = 0) {
  const tb = turboDe(c),
    bar = tb ? Math.min(c.tn.bar, tb.bar) : 0,
    m = { c: [], p: [] };
  for (const f of FX) {
    const o = pede(c, press(tb, bar, f * rm));
    (m.c.push(Math.round((o.mist + 0.15 * folga) * 40) / 40), m.p.push(Math.round((o.pont - 4 * folga) * 2) / 2));
  }
  return m;
}
/* acerto giro a giro: rendimento, detonação, sonda e temperatura do escape */
export function acerto(c, tor, rm) {
  const T = c.tn,
    i = T.i,
    di = DIESEL(c.t),
    tb = turboDe(c),
    bar = tb ? Math.min(T.bar, tb.bar) : 0,
    lib = di ? !!i.bomba : !INJ(c.t) || i.remap || i.fulltech,
    mp = temMapa(c) ? mapa(c) : null,
    lim = di ? 0.95 : limiteBar(c),
    alc = i.alcool ? 1 : 0,
    V = vazao(c),
    B = base(c),
    fp = [],
    kn = [],
    la = [],
    eg = [];
  let pot0 = 1,
    prot = 0,
    seco = 0;
  for (const [r, q] of B.torque) pot0 = Math.max(pot0, q * Math.min(r, B.rpmMax));
  for (const [r, q] of tor) {
    const b = press(tb, bar, r),
      o = pede(c, mp ? b : bar),
      mist = mp ? noMapa(mp.c, r / rm) : lib ? T.mist : 0,
      pont = mp ? noMapa(mp.p, r / rm) : lib ? T.pont : 0,
      dp = pont - o.pont;
    let dm = mist - o.mist,
      lam = 0.92 - 0.32 * mist,
      f,
      k;
    if (di) {
      ((f = 1 - 0.55 * dm * dm * (lib ? 1 : 0.3) - (lib ? 35e-4 * dp * dp : 0)),
        (k = lib ? Math.max(0, dp - 4) / 7 + Math.max(0, bar - lim) * 1.5 : 0));
    } else {
      const u = (Math.max(0, q) * r * (1 + 0.72 * b) * (alc ? 1.4 : 1) * (1 + 0.25 * (mist - 0.12))) / pot0 / V.m;
      u > 1 && r <= rm && ((lam *= u), (dm -= (lam - lam / u) / 0.32), seco || (seco = r));
      ((f = 1 - 0.55 * dm * dm - 35e-4 * dp * dp),
        (k =
          (Math.max(0, dp - 2.5 - 2 * alc) / 6 + Math.max(0, -dm - 0.18) * 1.6) * (tb ? 1 : 0.6) +
          Math.max(0, b - lim) * 2.2 +
          (i.intercooler ? 0 : Math.max(0, b - 0.85) * 0.9)));
      if (i.fulltech && k > 0.22) ((k = 0.15), (f *= 0.8), r <= rm && (prot = 1));
    }
    (fp.push([r, cl(f, 0.45, 1)]), kn.push([r, cl(k, 0, 1)]), la.push([r, lam]));
    eg.push([
      r,
      600 + 180 * Math.min(1.1, r / rm) + 130 * Math.min(1.5, b) + (dm < 0 ? -dm * 480 : -dm * 120) + (dp < 0 ? -dp * 11 : -dp * 4) - 90 * alc - (i.intercooler ? 25 * b : 0),
    ]);
  }
  const ate = kn.filter(a => a[0] <= rm);
  return { fpr: fp, knr: kn, lar: la, egr: eg, prot, seco, kn: Math.max(...ate.map(a => a[1])), fp: Math.min(...fp.filter(a => a[0] <= rm && a[0] > rm * 0.4).map(a => a[1])) };
}
export const em = (a, r) => {
  for (let k = 1; k < a.length; k++) if (r <= a[k][0]) return a[k - 1][1] + ((a[k][1] - a[k - 1][1]) * (r - a[k - 1][0])) / (a[k][0] - a[k - 1][0]);
  return a[a.length - 1][1];
};
/* câmbio original com força demais vai cansando até quebrar uma engrenagem */
export const esforco = c => (h, x, diz) => {
  const T = c.tn,
    s = segura(c).cx;
  if (T.cxq || x <= s) return;
  T.cxd = (T.cxd || 0) + h * (x / s - 1) * 0.2;
  if (T.cxd > 0.5 && !T.cxa) ((T.cxa = 1), diz('O câmbio está gemendo: é força demais para as engrenagens originais.', 5));
  if (T.cxd >= 1) ((T.cxq = 1), (T.cxd = 0), (T.cxa = 0), diz('Quebrou uma engrenagem do câmbio! Dá para voltar devagar. Conserte em Tuning, Câmbio.', 7));
};
export const CXFRACO = 0.75;
/* jogo salvo antes disto: quem já tinha o carro bravo ganha as peças que passaram a ser necessárias */
export function migraPrep(c, ganho) {
  const T = c && c.tn;
  if (!T || T.v2) return;
  T.v2 = 1;
  const i = T.i || (T.i = {}),
    da = k => ((T.o[k] = 1), (i[k] = 1));
  T.o = T.o || {};
  if (!DIESEL(c.t) && (i.turbo1 || i.turbo2) && T.bar > 0.5) (da('bicos'), da('bombac'), da('intercooler'), (T.pont = Math.min(8, T.pont + 3 * T.bar)));
  const g = ganho(c).t;
  g > 1.75 && da(g > 2.6 ? 'emb2' : 'emb1');
  g > 1.9 && da('cambioR');
}
/* ---- projetos de cliente ---- */
export const PROJ = {
  rua: {
    n: 'Projeto de rua',
    p: ['turbom', 'forjado', 'fulltech', 'intercooler', 'bicos', 'bombac', 'escape', 'emb1'],
    tm: { tam: 0, col: 1, wg: 0 },
    bar: 0.8,
    mao: 2600,
    f: ['Quero {N} cavalos na roda, mas é meu carro de ir trabalhar. Tem que acordar cedo e não quebrar.', 'Faz ele virar um foguete manso: {N} na roda e lenta lisinha.'],
  },
  pista: {
    n: 'Projeto de arrancada',
    p: ['turbom', 'forjado', 'fulltech', 'intercooler', 'bicos2', 'bombac', 'direto', 'cabecote', 'emb2', 'cambioR', 'slick', 'bloq'],
    tm: { tam: 1, col: 1, wg: 1 },
    bar: 1.3,
    mao: 4200,
    f: ['É para os 400 metros. Quero {N} na roda e um câmbio que não me deixe na mão.', 'Perdi a última por quebra. Quero {N} cavalos na roda e tudo reforçado.'],
  },
  aspirado: {
    n: 'Projeto aspirado',
    p: ['comando', 'admissao', 'cabecote', 'direto', 'fulltech', 'bicos', 'bombac'],
    bar: 0,
    mao: 1900,
    f: ['Nada de turbo. Quero {N} na roda só no giro.', 'Aspirado de verdade, com {N} cavalos na roda. Turbo é trapaça.'],
  },
  alcool: {
    n: 'Projeto no álcool',
    p: ['alcool', 'turbo1', 'forjado', 'fulltech', 'intercooler', 'bicos2', 'bombac', 'emb1'],
    bar: 0.7,
    mao: 2600,
    f: ['Passa ele para o álcool com turbo. {N} na roda e escape frio.', 'Quero no álcool: {N} cavalos na roda e sem derreter nada.'],
  },
};
export const RODA = 0.85;
