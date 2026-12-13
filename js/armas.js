// Paraíso dos Mortos — VIDA ÚTIL DAS ARMAS (Carlos 09/12): vale pra toda arma que tiver 'usos' em ARMAS (zumbis.js).
// Cada golpe gasta 1 (no ar ou no zumbi). Barrinha no quadradinho do inventário: verde, vermelha dos 20% pra baixo.
// Acabou: no fim do golpe a arma some da mão e do inventário e fica quebrada no chão (cano: assets/objetos/cano-quebrado).
// PISTOLA (Carlos 09/12): não tem vida útil, tem MUNIÇÃO que acaba. Com ela na mão aparece a munição e quantas balas sobram (perto do botão de atacar).
// Usa raf, inv, ARMAS, desenharMochila, telaDe, ctx, C, popups, tocarSom, solidos, zumbis, golpearZumbis (jogo.js / zumbis.js).
'use strict';

const USO = { vermelho: 0.2 };   // parte da vida útil em que a barrinha fica vermelha
const usoArma = {};              // golpes que ainda restam de cada arma do inventário (só tem uma de cada)
for (const n in ARMAS) if (ARMAS[n].usos) usoArma[n] = ARMAS[n].usos;   // (a passiva do personagem muda isso: aplicarPassivas, passivas.js)
const quebradas = [];            // armas quebradas no chão: { x, y, arma, quebrada: true }
const FOLQ = {};                 // desenho de cada arma quebrada: { spr, img }
const carregarQuebradas = () => Promise.all(Object.keys(usoArma).map(async n => {
  try { const [spr, img] = await Promise.all([buscar(`assets/objetos/${n}-quebrado.json`, 'json'), carregar(`assets/objetos/${n}-quebrado.${EXT_DESENHO}`)]); FOLQ[n] = { spr, img }; } catch (e) {}
}));
const novaArma = n => {   // achou uma arma: vem inteira (e a pistola, com as balas dela)
  if (ARMAS[n] && ARMAS[n].usos) usoArma[n] = usosDe(n);
  if (ARMAS[n] && ARMAS[n].municao) { municao += quantosAoPegar(ARMAS[n].municao); mostrarMunicao(); }
  if (ARMAS[n] && ARMAS[n].quantidade) { granadas += quantosAoPegar(ARMAS[n].quantidade); mostrarMunicao(); }   // granada (granada.js)
};

// barrinha do quadradinho (HTML), só pra arma que gasta
function barraUso(item) {
  if (!item || !ARMAS[item] || !ARMAS[item].usos) return '';
  const p = Math.min(1, Math.max(0, usoArma[item]) / usosDe(item));
  return `<i class="uso${p <= USO.vermelho ? ' baixo' : ''}" style="width:${(p * 80).toFixed(1)}%"></i>`;
}
// um golpe com a arma n: gasta 1; se acabou, marca o golpe pra quebrar a arma quando terminar
function gastarArma(n, golpe) {
  if (!ARMAS[n] || !ARMAS[n].usos) return;
  usoArma[n]--; desenharMochila();
  if (usoArma[n] <= 0) golpe.quebra = n;
}
function quebrarArma(n) {
  const i = inv.indexOf(n); if (i >= 0) inv[i] = null;
  if (raf.naMao === n) raf.naMao = null;
  quebradas.push({ x: raf.x, y: raf.y, arma: n, quebrada: true, ang: Math.random() < 0.5 });
  popups.push({ x: raf.x, y: raf.y, txt: `o ${n} quebrou!`, t: -0.4, cor: '#ff8a6a' });
  tocarSom(ARMAS[n].som, 1, null, 0.7); desenharMochila();
}
function desenharQuebrada(q) {
  const F = FOLQ[q.arma] || FOLQ[ARMAS[q.arma].como]; if (!F) return;
  const S = F.spr, k = S.largura * C.px_por_metro / S.quadro[0], [x, y] = telaDe(q.x, q.y);
  ctx.drawImage(F.img, x - S.pe[0] * k, y - S.pe[1] * k, S.quadro[0] * k, S.quadro[1] * k);
}

// ---------- COMER (Carlos 12/12) ----------
// Sanduíche na mão: o botão de atacar vira COMER. Parado, em pé (agachado levanta). 3 mordidas rápidas, uma pose de 0,3 s cada, com o som de mordida
// (igual pra todos os personagens, sons.js); cada mordida cura 1/3 dos 25%. O sanduíche some da mochila na 1ª mordida. Levou pancada: para.
function comer() {
  if (raf.comendo || raf.soco || raf.chute || raf.morto || raf.martelo) return;
  if (raf.vida >= CFG.vida - 0.01) return popups.push({ x: raf.x, y: raf.y, txt: 'vida cheia', t: 0, cor: '#ffe28a' });
  if (raf.agachado) alternarAgachar();
  raf.comendo = { t: 0, mordidas: 0 };
}
const QUADROS_COMER = [1, 2, 3];   // levando à boca, mordendo, mastigando (colunas da folha 'comendo')
function atualizarComer(dt) {
  const C0 = raf.comendo, A = ARMAS.sanduiche; C0.t += dt;
  while (C0.mordidas < A.mordidas && C0.t >= C0.mordidas * A.tempoPose) {   // começou a pose: morde, cura e faz barulho
    if (C0.mordidas++ === 0) { const i = inv.indexOf('sanduiche'); if (i >= 0) inv[i] = null; if (!inv.includes('sanduiche')) raf.naMao = null; desenharMochila(); }
    raf.vida = Math.min(CFG.vida, raf.vida + CFG.vida * A.cura / A.mordidas); somDeMordida();
    popups.push({ x: raf.x, y: raf.y, txt: '+' + Math.round(A.cura * 100 / A.mordidas) + '% VIDA', t: 0, cor: '#7dff8a' });
  }
  if (C0.t >= A.tempo) { raf.comendo = null; raf.guarda = 0; desenharMochila(); }
}

// ---------- PISTOLA ----------
const TIRO = { clarao: 0.06, altura: 1.3, alturaAgachado: 0.85, frente: 0.6, passo: 0.25 };   // s do fogo; m: altura e distância do cano da arma; m entre as conferidas da linha de tiro
const QTIRO = { pronto: 0, mira: 1, coice: 2, volta: 3 };   // colunas da folha 'atirando'
let municao = 0, clarao = 0, coiceT = 0;
// quanto o corpo anda pra trás (m) no coice: vai e volta suave nos primeiros 0,4 s do tiro
const coiceAgora = () => { if (coiceT <= 0) return 0; coiceT -= 1 / 60; const A = armaNaMao(); return (A.coice || 0) * Math.sin(Math.max(0, coiceT) / (A.tempo * 0.5) * Math.PI); };
const elMunicao = document.getElementById('municao');
function mostrarMunicao() {
  const gr = armaNaMao().granada, n = gr ? granadas : municao, ic = IC[gr ? 'granada' : 'municao'];   // com a granada na mão: quantas granadas sobram
  elMunicao.hidden = !armaNaMao().tiro && !gr;
  elMunicao.querySelector('span').textContent = n; elMunicao.classList.toggle('acabou', n <= 0);
  const im = elMunicao.querySelector('img'); if (ic && im.src !== ic) im.src = ic;
}
// a bala passa daqui até ali sem bater em parede? (só as caixas: prédios, muros; poste e árvore fina não seguram)
function linhaLivre(x0, y0, x1, y1) {
  const d = Math.hypot(x1 - x0, y1 - y0), n = Math.ceil(d / TIRO.passo);
  const dentro = (c, x, y) => x > c[0] && x < c[1] && y > c[2] && y < c[3];
  for (const s of solidos) {
    const c = s.caixa; if (!c || dentro(c, x0, y0)) continue;
    if (Math.max(x0, x1) < c[0] || Math.min(x0, x1) > c[1] || Math.max(y0, y1) < c[2] || Math.min(y0, y1) > c[3]) continue;
    for (let i = 1; i < n; i++) if (dentro(c, x0 + (x1 - x0) * i / n, y0 + (y1 - y0) * i / n)) return false;
  }
  return true;
}
// mira sozinha: o zumbi acordado mais perto que dá pra ver, até o alcance
function alvoDoTiro(alcance) {
  let alvo = null, melhor = alcance;
  for (const z of zumbis) {
    if (!apanhavel(z)) continue;
    const d = Math.hypot(z.x - raf.x, z.y - raf.y);
    if (d < melhor && linhaLivre(raf.x, raf.y, z.x, z.y)) { melhor = d; alvo = z; }
  }
  return alvo;
}
function atirar(A) {
  const z = municao > 0 ? alvoDoTiro(A.alcance) : null; virarPro(z);
  raf.soco = { t: 0, arma: A, alvo: z };
  if (municao <= 0) { tocarSom('vazio', 0.8); popups.push({ x: raf.x, y: raf.y, txt: 'sem munição', t: -0.4, cor: '#ff8a6a' }); return; }
  municao--; mostrarMunicao(); clarao = TIRO.clarao;
  if (A.coice) coiceT = A.tempo * 0.5;
  tocarSom(A.uso, A.coice ? 1 : 1, null, A.coice ? 0.75 : 1); fazerBarulho(raf.x, raf.y, ZCFG.barulho.tiro * (passiva().barulho || 1));   // tiro acorda e chama os zumbis de longe
  if (z) golpearZumbis(0, 0, z, A);
}
// quadro da folha durante o tiro (p = 0 a 1): coice, volta, mira
const quadroDoTiro = p => p < 0.35 ? QTIRO.coice : p < 0.65 ? QTIRO.volta : QTIRO.mira;
// fogo na boca da pistola, por um instante
function desenharClarao() {
  if (clarao <= 0) return; clarao -= 1 / 60;
  const [fx, fy] = frenteDoRafael(), [x, y] = telaDe(raf.x + fx * TIRO.frente, raf.y + fy * TIRO.frente, raf.agachado ? TIRO.alturaAgachado : TIRO.altura);
  const r = 0.35 * C.px_por_metro, g = ctx.createRadialGradient(x, y, 0, x, y, r);
  g.addColorStop(0, '#fffbe0'); g.addColorStop(0.35, '#ffd35aee'); g.addColorStop(1, '#ff7a1a00');
  ctx.fillStyle = g; ctx.beginPath(); ctx.arc(x, y, r, 0, Math.PI * 2); ctx.fill();
}
