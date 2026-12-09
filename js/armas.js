// Paraíso dos Mortos — VIDA ÚTIL DAS ARMAS (Carlos 09/12): vale pra toda arma que tiver 'usos' em ARMAS (zumbis.js).
// Cada golpe gasta 1 (no ar ou no zumbi). Barrinha no quadradinho do inventário: verde, vermelha dos 20% pra baixo.
// Acabou: no fim do golpe a arma some da mão e do inventário e fica quebrada no chão (cano: assets/objetos/cano-quebrado).
// Usa raf, inv, ARMAS, desenharMochila, telaDe, ctx, C, popups, tocarSom (jogo.js / zumbis.js).
'use strict';

const USO = { vermelho: 0.2 };   // parte da vida útil em que a barrinha fica vermelha
const usoArma = {};              // golpes que ainda restam de cada arma do inventário (só tem uma de cada)
for (const n in ARMAS) if (ARMAS[n].usos) usoArma[n] = ARMAS[n].usos;
const quebradas = [];            // armas quebradas no chão: { x, y, arma, quebrada: true }
const FOLQ = {};                 // desenho de cada arma quebrada: { spr, img }
const carregarQuebradas = () => Promise.all(Object.keys(usoArma).map(async n => {
  try { const [spr, img] = await Promise.all([buscar(`assets/objetos/${n}-quebrado.json`, 'json'), carregar(`assets/objetos/${n}-quebrado.${EXT_DESENHO}`)]); FOLQ[n] = { spr, img }; } catch (e) {}
}));
const novaArma = n => { if (ARMAS[n] && ARMAS[n].usos) usoArma[n] = ARMAS[n].usos; };   // achou uma arma: vem inteira

// barrinha do quadradinho (HTML), só pra arma que gasta
function barraUso(item) {
  if (!item || !ARMAS[item] || !ARMAS[item].usos) return '';
  const p = Math.max(0, usoArma[item]) / ARMAS[item].usos;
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
  if (n === 'cano') raf.comCano = false;
  quebradas.push({ x: raf.x, y: raf.y, arma: n, quebrada: true, ang: Math.random() < 0.5 });
  popups.push({ x: raf.x, y: raf.y, txt: `o ${n} quebrou!`, t: -0.4, cor: '#ff8a6a' });
  tocarSom(ARMAS[n].som, 1, null, 0.7); desenharMochila();
}
function desenharQuebrada(q) {
  const F = FOLQ[q.arma]; if (!F) return;
  const S = F.spr, k = S.largura * C.px_por_metro / S.quadro[0], [x, y] = telaDe(q.x, q.y);
  ctx.drawImage(F.img, x - S.pe[0] * k, y - S.pe[1] * k, S.quadro[0] * k, S.quadro[1] * k);
}
