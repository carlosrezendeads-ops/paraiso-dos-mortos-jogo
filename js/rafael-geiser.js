// Paraíso dos Mortos — ESPECIAL 2 DO RAFAEL: ESTOURO DO ENCANAMENTO (Carlos 28/12). Ele crava o cano no chão, torce como um registro e a tubulação
// da cidade estoura: GEISER.n gêiseres GRANDES nascem espalhados num raio de GEISER.raio m em volta dele (Carlos: "uns 12 gêiseres grandes num raio de 30 m"),
// primeiro onde tem mais zumbi junto, o resto espalhado. Ficam jorrando GEISER.dura s: todo zumbi que estiver ou entrar num gêiser é jogado
// lá no alto, girando, até sumir da tela (o voo do Léo gigante, leo-gigante.js), e não volta. O CHEFÃO não voa: dentro do gêiser leva
// GEISER.chefe.vezes x o golpe de cano a cada GEISER.chefe.cada s e é empurrado pra fora. Depois de cravar, o Rafael anda e luta normal; do começo ao fim ninguém o atinge.
// Folhas: rafael-especial2 (0 parado, 1 ergue o cano, 2 crava, 3-4 torce, 5 olha, 6 puxa, 7-8 grita, 9 parado), rafael-especial2-geiser (o gêiser: 0 buraco borbulhando,
// 1-2 estoura, 3-6 jorrando, 7-8 baixando, 9 poça). Recorte: ferramentas/recortar_finalizacao.py rafael-geiser e ferramentas/recortar_geiser.py.
'use strict';

const GEISER = {
  n: 37, raio: 30, dura: 12,   // n: Carlos 29/12, 70% a mais (era 22)
    // dura: Carlos 29/12, 12 s (era 8)
  entre: 0.03, alterna: 0.6,   // Carlos 29/12: tudo mais rápido (era 0,06 e 0,8)
    // gêiseres (Carlos 28/12: 22, era 12); m; s jorrando; s entre um nascer e o próximo
  ciclo: { sobe: 0.2, alto: 0.9, baixa: 0.3, baixo: 0.4 },   // Carlos 29/12: mais rápido (era 0,3 / 1,1 / 0,45 / 0,55)
    // Carlos 28/12: a água SOBE E DESCE, alternando (metade no alto enquanto a outra está baixa); só pega no alto
  largura: 1.4, alto: 18, grosso: 3.8,   // Carlos 29/12: mais FINOS (era 2 e 5,5)
        // m de raio que pega; m de altura da coluna (Carlos 28/12: muito mais altos, era 9); grosso = a largura do desenho como se a coluna tivesse esse tanto de altura (estica só pra cima)
  aviso: 0.3, baixa: 0.9, poca: 4,   // aviso: Carlos 29/12, mais rápido (era 0,45)
    // s borbulhando antes de estourar; s baixando no fim; s da poça
  jorra: 0.09,                               // s de cada quadro jorrando (3-6, em vaivém)
  intro: [[0, 0.06], [1, 0.16], [2, 0.1, 'crava'], [3, 0.16], [4, 0.16, 'estoura'], [5, 0.16], [6, 0.12], [7, 0.18], [8, 0.18], [9, 0.06]],   // Carlos 29/12: crava e torce mais rápido
  chefe: { cada: 0.6, vezes: 5, empurra: 1.4 },
  voo: { sobe: [24, 30], vel: [1.5, 3.5], gira: 10, dura: 2.6 },   // m/s pra cima; m/s pro lado (pra fora do gêiser); rad/s; s até sumir (sai da tela)
};
const ge = { ativo: null, jatos: [], gotas: [] };
const geiser = () => !!ge.ativo;
const geiserTravado = () => !!ge.ativo && ge.ativo.fase === 'intro';

function comecarGeiser() {   // especial.js usarEspecial2
  if (raf.morto) return;
  ge.ativo = { fase: 'intro', t: 0, feito: new Set() }; raf.soco = null; raf.chute = null; raf.andando = false;
  tocarSom('grito', 0.8, null, 0.85);
}
// onde nascem: primeiro em cima dos grupos de zumbis (o lugar que pega mais), depois espalhados pelo resto do círculo
function lugaresDosGeiseres() {
  const G = GEISER, R2 = G.largura * G.largura, vivos = zumbis.filter(z => z.estado !== 'morto' && !z.levado && Math.hypot(z.x - raf.x, z.y - raf.y) < G.raio), usados = new Set(), L = [];
  const longeDosOutros = (x, y) => L.every(p => Math.hypot(p.x - x, p.y - y) > G.largura * 1.2) && Math.hypot(x - raf.x, y - raf.y) > G.largura + 0.8 && !dentroDeSolido(x, y);
  while (L.length < G.n) {
    let melhor = null, pega = 0;
    for (const c of vivos) { if (usados.has(c) || !longeDosOutros(c.x, c.y)) continue; const n = vivos.filter(z => !usados.has(z) && (z.x - c.x) ** 2 + (z.y - c.y) ** 2 < R2).length; if (n > pega) { pega = n; melhor = c; } }
    if (!melhor) break;
    const presos = vivos.filter(z => !usados.has(z) && (z.x - melhor.x) ** 2 + (z.y - melhor.y) ** 2 < R2); L.push({ x: melhor.x, y: melhor.y, presos }); for (const z of presos) usados.add(z);
  }
  for (let tenta = 0; L.length < G.n && tenta < 400; tenta++) {   // o resto: espalhado (raiz: distribui igual pela área)
    const a = Math.random() * 6.283, r = G.raio * Math.sqrt(0.04 + 0.96 * Math.random()), x = raf.x + Math.cos(a) * r, y = raf.y + Math.sin(a) * r;
    if (longeDosOutros(x, y)) L.push({ x, y, presos: [] });
  }
  return L;
}
function estourarEncanamento() {
  const A = ge.ativo, L = lugaresDosGeiseres();
  L.sort((p, q) => Math.hypot(p.x - raf.x, p.y - raf.y) - Math.hypot(q.x - raf.x, q.y - raf.y));   // de perto pra longe: a água vai correndo pela tubulação
  L.forEach((p, i) => { ge.jatos.push({ x: p.x, y: p.y, t: -GEISER.aviso - i * GEISER.entre, fase: (i % 2) * GEISER.alterna, chefeT: 0, estourou: false, presos: p.presos });   // fase: os ímpares adiantados no ciclo: alternam
    for (const z of p.presos) if (!ehChefe(z)) { z.naChuva = true; z.acao = null; } });   // quem está em cima do buraco fica preso até a água subir (zumbis.js naChuva, igual a chuva de mísseis)
  A.fimJorro = GEISER.dura;   // Carlos 29/12: o especial inteiro (cravar + jorrar) dura GEISER.dura s
  tremor = Math.max(tremor, 1); vibrar(220); tocarSom('explosao', 1, null, 0.5);
  popups.push({ x: raf.x, y: raf.y, txt: 'ESTOURO DO ENCANAMENTO!', t: -0.8, cor: ESP_CFG.cor.rafael });
}
function atualizarGeiser(dt) {
  for (let i = ge.gotas.length - 1; i >= 0; i--) { const g = ge.gotas[i]; g.x += g.vx * dt; g.y += g.vy * dt; g.z += g.vz * dt; g.vz -= 14 * dt; if (g.z < 0) ge.gotas.splice(i, 1); }
  const A = ge.ativo;
  for (let i = ge.jatos.length - 1; i >= 0; i--) { const J = ge.jatos[i]; J.t += dt; if (J.fim != null && J.t - J.fim > GEISER.baixa + GEISER.poca) ge.jatos.splice(i, 1); else atualizarJato(J, dt); }
  if (!A) return;
  if (raf.morto) { acabarGeiser(); return; }
  A.t += dt;
  if (A.fase === 'intro') {
    let ini = 0; for (const [, d, m] of GEISER.intro) { if (m && A.t >= ini && !A.feito.has(m)) { A.feito.add(m);
      if (m === 'crava') { tremor = Math.max(tremor, 0.7); tocarSom('soco', 1, null, 0.5); despedacar(raf.x, raf.y, 10, 0.1, [1, 3]); }
      if (m === 'estoura') estourarEncanamento(); } ini += d; }
    if (A.t >= ini) { A.fase = 'jorra'; A.t0 = A.t; }
    return;
  }
  elEspecial2.style.setProperty('--p', Math.max(0, 1 - (A.t - A.t0) / (A.fimJorro - A.t0 + 1e-6)));   // relógio na borda do botão 2
  if (Math.random() < dt * 3) tremor = Math.max(tremor, 0.15);   // o chão roncando
  if (A.t >= A.fimJorro) acabarGeiser();
}
function atualizarJato(J, dt) {
  if (J.t < 0) { if (J.t > -GEISER.aviso && Math.random() < dt * 20) gota(J, 0.4, 2); return; }   // borbulhando
  if (!J.estourou) { J.estourou = true; tremor = Math.max(tremor, 0.45); tocarSom('explosao', 0.55, null, 0.75 + Math.random() * 0.2); tocarSom('vento', 0.7, null, 0.5); despedacar(J.x, J.y, 8, 0.1, [1.5, 4.5]); for (let k = 0; k < 11; k++) gota(J, 3, 9); }
  const alto = noAlto(J); if (alto && !J.alto && Math.random() < 0.3) tocarSom('vento', 0.45, null, 0.45 + Math.random() * 0.15); J.alto = alto;
  if (J.fim != null || !noAlto(J)) return;   // baixo / acabou: não pega
  if (Math.random() < dt * 18) gota(J, 1.6, 8);   // 18/s cada (37 gêiseres: o mesmo total de pingos dos 22 de antes)   // a água caindo em volta
  for (const z of zumbis) {
    if (z.estado === 'morto' || z.levado || z.porta || Math.hypot(z.x - J.x, z.y - J.y) > GEISER.largura) continue;
    if (ehChefe(z)) { if ((J.chefeT -= dt) <= 0) { J.chefeT = GEISER.chefe.cada; aguaNoChefe(z, J); } continue; }
    lancarDoGeiser(z, J);
  }
}
function lancarDoGeiser(z, J) {
  const V = GEISER.voo, a = Math.atan2(z.y - J.y, z.x - J.x) + (Math.random() - 0.5) * 0.8, rnd = ([a0, a1]) => a0 + Math.random() * (a1 - a0);
  z.levado = true; z.solto = true; z.acao = null; z.chao = null; z.choque = null; z.decap = null; z.correndo = false; z.naChuva = false;
  gig.voando.push({ z, t: 0, x: z.x, y: z.y, h: 0.6, ux: Math.cos(a), uy: Math.sin(a), vel: rnd(V.vel), vh: rnd(V.sobe), dura: V.dura, ang: 0, gira: V.gira * (Math.random() < 0.5 ? 1 : -1) });   // leo-gigante.js voarDoGigante
  tocarSom('zmorte', 0.7, z);
}
function aguaNoChefe(z, J) {
  const C = GEISER.chefe; golpearZumbis(0, 0, z, { ...ARMAS.cano, alcance: 999, chance: 0, mult: C.vezes, semCombo: true, doEspecial: true, som: null });
  const dx = z.x - J.x, dy = z.y - J.y, d = Math.hypot(dx, dy) || 1; z.x += dx / d * C.empurra; z.y += dy / d * C.empurra; resolver(z, ZCFG.raio);
  for (let k = 0; k < 10; k++) gota({ x: z.x, y: z.y }, 2, 6);
}
function gota(J, v, vz) { const a = Math.random() * 6.283, s = Math.random() * v; ge.gotas.push({ x: J.x + Math.cos(a) * 0.3, y: J.y + Math.sin(a) * 0.3, z: 0.3 + Math.random() * (vz > 5 ? GEISER.alto * 0.7 : 0.3), vx: Math.cos(a) * s, vy: Math.sin(a) * s, vz: Math.random() * vz, r: 0.025 + Math.random() * 0.04 }); }
function acabarGeiser() {
  const A = ge.ativo; ge.ativo = null; if (!A) return;
  for (const J of ge.jatos) for (const z of J.presos || []) z.naChuva = false;
  for (const J of ge.jatos) if (J.fim == null) J.fim = Math.max(0, J.t);
  if (!A.feito.has('estoura')) ge.jatos.length = 0;
  mostrarEspecial();
}
function zerarGeiser() { for (const J of ge.jatos) for (const z of J.presos || []) z.naChuva = false; ge.ativo = null; ge.jatos.length = 0; ge.gotas.length = 0; }

// pose do Rafael (jogo.js): só na hora de cravar; depois, as poses normais
function poseDoGeiser() {
  const A = ge.ativo; if (!A || A.fase !== 'intro' || !FOL.especial2) return null;
  let ini = 0; for (const [q, d] of GEISER.intro) { if (A.t < ini + d) return ['especial2', q]; ini += d; }
  return ['especial2', 9];
}
// o ciclo sobe-jorra-baixa-fica baixo; noAlto = coluna alta (pega zumbi)
const cicloDoJato = () => { const c = GEISER.ciclo; return c.sobe + c.alto + c.baixa + c.baixo; };
const noAlto = J => J.t >= 0 && (J.t < 0.25 || (J.t + J.fase) % cicloDoJato() < GEISER.ciclo.sobe + GEISER.ciclo.alto);
// quadro da folha do gêiser
function quadroDoJato(J) {
  const G = GEISER, c = G.ciclo; if (J.t < 0) return 0;
  if (J.fim != null) { const u = (J.t - J.fim) / G.baixa; return u < 0.5 ? 7 : u < 1 ? 8 : 9; }
  const t = J.t < 0.25 ? Math.min(J.t, 0.24) : (J.t + J.fase) % cicloDoJato();   // o 1º estouro sempre aparece
  if (t < c.sobe) return t < c.sobe / 2 ? 1 : 2;
  if (t < c.sobe + c.alto) { const k = Math.floor((t - c.sobe) / G.jorra) % 6; return 3 + (k < 4 ? k : 6 - k); }   // 3 4 5 6 5 4 ...
  if (t < c.sobe + c.alto + c.baixa) return t < c.sobe + c.alto + c.baixa / 2 ? 7 : 8;
  return t > cicloDoJato() - 0.2 ? 0 : 9;   // baixo: a poça, e borbulha antes de subir de novo
}
function desenharUmJato(J, F, alfa) {
  const S = F.spr, q = quadroDoJato(J), m = C.px_por_metro, k = GEISER.alto * m / S.quadro[1], kx = GEISER.grosso * m / S.quadro[1], [x, y] = telaDe(J.x, J.y), ky = q === 0 || q === 9 ? kx : k;   // o buraco e a poça não esticam
  ctx.globalAlpha = alfa; ctx.drawImage(F.img, q * S.quadro[0], 0, S.quadro[0], S.quadro[1], x - S.pe[0] * kx, y - S.pe[1] * ky, S.quadro[0] * kx, S.quadro[1] * ky); ctx.globalAlpha = 1;
}
// no chão (jogo.js): o buraco borbulhando antes e a poça depois
function desenharGeiserChao() {
  const F = FOL['especial2-geiser']; if (!ge.jatos.length) return;
  for (const J of ge.jatos) {
    const q = quadroDoJato(J); if (q !== 0 && q !== 9) continue;
    if (F && F.img) desenharUmJato(J, F, q === 9 ? Math.min(1, (GEISER.baixa + GEISER.poca - (J.t - J.fim)) / 1.2) : 1);
    else { const [x, y] = telaDe(J.x, J.y), m = C.px_por_metro; ctx.fillStyle = 'rgba(40,60,80,.5)'; ctx.beginPath(); ctx.ellipse(x, y, 0.8 * m, 0.4 * m, 0, 0, 7); ctx.fill(); }
  }
}
// por cima das figuras: as colunas de água e os pingos
function desenharGeiser() {
  const F = FOL['especial2-geiser'], m = C.px_por_metro;
  for (const J of ge.jatos) { const q = quadroDoJato(J); if (q === 0 || q === 9) continue;
    if (F && F.img) desenharUmJato(J, F, 0.92);
    else { const [x, y] = telaDe(J.x, J.y); ctx.fillStyle = 'rgba(220,240,255,.8)'; ctx.fillRect(x - 0.5 * m, y - GEISER.alto * m, m, GEISER.alto * m); } }
  if (!ge.gotas.length) return;
  ctx.fillStyle = 'rgba(215,235,255,.85)';
  for (const g of ge.gotas) { const [x, y] = telaDe(g.x, g.y, g.z); ctx.fillRect(x - g.r * m, y - g.r * m * 1.6, g.r * 2 * m, g.r * 3.2 * m); }
}
