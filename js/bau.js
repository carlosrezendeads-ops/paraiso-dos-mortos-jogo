// Paraíso dos Mortos — CAIXA ACHADA NO CENÁRIO (Carlos 09/12): o jogador não começa com o mapa, acha ele numa caixa.
// Chegou perto: aparece o botão ABRIR; apertou: o Rafael chuta a caixa e a tampa abre. Tocou na caixa aberta: abre a tela com
// os quadradinhos (igual à mochila); tocou num item: vai pra mochila. A caixa fica no cenário (aberta) depois.
// Desenho: assets/objetos/caixa.png (2 quadros: fechada, aberta), feito por ferramentas/recortar_caixa.py.
'use strict';

const BAU = { perto: 1.4, chute: 0.7, abreEm: 0.5, solido: 0.42, largura: 1.15, quadradinhos: 16 };   // m; s do chute; parte do chute em que a tampa abre; m; m (largura do desenho); itens
const baus = [{ x: -9.4, y: 3, bau: true, aberto: false, itens: ['mapa', 'pistola', 'granada'] }];   // granada (Carlos 11/12): assumido aqui também, 3 granadas   // pistola (Carlos 09/12): assumido aqui na mesma caixa, com 30 balas
// Caixas dentro das lojas (Carlos 12/12): 'loja' = só aparece com o Rafael dentro dela. Itens que não ocupam lugar na mochila (ESPECIAL) são usados na hora de pegar.
baus.push(
  { x: 2.4, y: -36.2, bau: true, aberto: false, loja: 'bella-casa', itens: ['kit', 'municao', 'granada1'] },
  { x: 23.8, y: -31, bau: true, aberto: false, loja: 'bella-casa', itens: ['cano', 'sanduiche', 'sanduiche'] },
  { x: 2.4, y: -24.4, bau: true, aberto: false, loja: 'paraiso-encanador', itens: ['cano', 'calibre12'] },
  { x: 23.6, y: -15.2, bau: true, aberto: false, loja: 'paraiso-encanador', itens: ['kit', 'taco'] },
  // Carlos 15/12: 3 caixas no mercado GP com itens variados (munição, lanche, primeiros socorros, 2 armas: calibre 12 e taco, 1 granada)
  // e 2 na farmácia, com menos itens
  { x: 49.4, y: 10.0, bau: true, aberto: false, loja: 'gp', itens: ['sanduiche', 'kit', 'municao', 'barricada10'] },   // barricada: só no GP (fora as caixas de onda), de 6 a 12 (Carlos 15/12)
  { x: 40.5, y: 34.9, bau: true, aberto: false, loja: 'gp', itens: ['calibre12', 'sanduiche', 'granada1', 'metralhadora'] },
  { x: 16.0, y: 34.2, bau: true, aberto: false, loja: 'gp', itens: ['taco', 'municao', 'kit', 'barricada12'] },
  { x: -37.4, y: -9.0, bau: true, aberto: false, loja: 'farmacia', itens: ['kit', 'sanduiche'] },
  { x: -25.6, y: -16.6, bau: true, aberto: false, loja: 'farmacia', itens: ['kit'] },
  { x: 4.6, y: -10.1, bau: true, aberto: false, loja: 'cacau-show', itens: ['metralhadora', 'kit', 'kit', 'municao', 'granada1'] });   // Carlos 16/12: 1 caixa na Cacau Show (itens assumidos: a loja mais cara)
const ESPECIAL = {   // pegou: acontece na hora, sem ocupar a mochila
  kit: () => { kitsGuardados++; mostrarKits(); },
  municao: () => { municao += quantosAoPegar(30); mostrarMunicao(); },
  granada1: () => ganharGranadas(1),
};
// granada avulsa (Carlos 15/12): sem a granada na mochila, ela entra num quadradinho; senão não dava pra jogar (só somava o número)
function ganharGranadas(n) {
  granadas += n; mostrarMunicao();
  porNaMochila('granada');
}
// item que vem em quantidade (granada, barricada): sem ele na mochila, entra no 1º quadradinho livre; senão não dava pra usar (só somava o número)
function porNaMochila(nome) {
  if (!inv.includes(nome)) { const k = [...Array(24).keys()].map(k => (k + BARRA) % 24).find(k => !inv[k]); if (k !== undefined) { inv[k] = nome; desenharMochila(); } }
}
const iconeDoItem = it => IC[it] || IC[it.replace(/\d+$/, '')];
let FOLBAU = null;
const carregarBau = async () => { try { const [spr, img] = await Promise.all([buscar('assets/objetos/caixa.json', 'json'), carregar(`assets/objetos/caixa.${EXT_DESENHO}`)]); FOLBAU = { spr, img }; } catch (e) {} };
const elAbrir = document.getElementById('btAbrir'), elPainelBau = document.getElementById('painelBau');
const bauPerto = () => baus.find(b => !b.queda && Math.hypot(b.x - raf.x, b.y - raf.y) < BAU.perto * (b.escala || 1));

function atualizarBau(dt) {
  const b = bauPerto();
  elAbrir.hidden = !(FOLBAU && b && !b.aberto && !raf.chute && !raf.morto);
  if (!raf.chute) return;
  const C2 = raf.chute, antes = C2.t; C2.t += dt; virarPro(C2.bau || C2.zumbi);
  if (C2.zumbi && antes < BAU.chute * BAU.abreEm && C2.t >= BAU.chute * BAU.abreEm) { const [fx, fy] = frenteDoRafael(); if (!golpearZumbis(fx, fy, C2.zumbi, ARMAS.chute)) tocarSom('chute', 0.4); }   // chute no bebê
  else if (C2.bau && antes < BAU.chute * BAU.abreEm && C2.t >= BAU.chute * BAU.abreEm) {   // a bota bateu: a tampa abre
    C2.bau.aberto = true; tocarSom('chute', 1); tremor = Math.max(tremor, 0.15);
    popups.push({ x: C2.bau.x, y: C2.bau.y, txt: 'toque na caixa', t: -0.6, cor: '#ffe28a' });
  }
  if (C2.t >= BAU.chute) raf.chute = null;
}
// chute num zumbi baixinho (bebê, Carlos 14/12): a mesma pose de chutar a caixa
function chutarZumbi(z) {
  if (raf.chute || raf.morto) return;
  if (raf.agachado) alternarAgachar();
  raf.soco = raf.martelo = raf.apanha = null; raf.guarda = 0; raf.chute = { t: 0, zumbi: z }; virarPro(z);
}
function chutarBau() {
  const b = bauPerto(); if (!b || b.aberto || raf.chute || raf.morto) return;
  if (raf.agachado) alternarAgachar();   // pra chutar, levanta
  raf.soco = raf.martelo = raf.apanha = null; raf.guarda = 0; raf.chute = { t: 0, bau: b }; elAbrir.hidden = true;
}
elAbrir.addEventListener('pointerdown', e => { e.preventDefault(); e.stopPropagation(); chutarBau(); });

// tocou na caixa aberta (perto dela): abre a tela da caixa. Vem antes do direcional (que pega o lado esquerdo da tela)
tela.addEventListener('pointerdown', e => {
  const b = bauPerto(); if (!b || !b.aberto || !FOLBAU || raf.chute) return;
  const [px, py] = telaDe(b.x, b.y), sx = ((px - cam.x) * zoom + W / 2) / dpr, sy = ((py - cam.y) * zoom + H / 2) / dpr, r = BAU.largura * C.px_por_metro * zoom / dpr;
  if (Math.abs(e.clientX - sx) > r * 0.7 || e.clientY > sy + r * 0.3 || e.clientY < sy - r * 0.9) return;
  e.stopImmediatePropagation(); e.preventDefault(); abrirPainelBau(b);
}, true);

let bauAberto = null;
function abrirPainelBau(b) {
  bauAberto = b; elPainelBau.classList.toggle('aberto', !!b); if (!b) return;
  // item repetido (3 lanches) = 1 quadradinho só, com o número no canto; tocar pega 1. Cada tipo fica num quadradinho sorteado, longe dos outros
  // (linhas e colunas diferentes quando dá), e não muda de lugar enquanto a caixa existe (Carlos 14/12)
  const grupos = []; b.itens.forEach((it, i) => { if (!it) return; const g = grupos.find(g => g.it === it); if (g) g.n++; else grupos.push({ it, i, n: 1 }); });
  const Q = b.quadradinhos || BAU.quadradinhos, lugares = b.lugares || (b.lugares = {}), usados = Object.values(lugares);
  const longe = k => Math.min(99, ...usados.map(u => Math.abs(u % 8 - k % 8) + 2 * Math.abs(Math.floor(u / 8) - Math.floor(k / 8))));   // 8 por fileira; outra fileira conta mais
  for (const g of grupos) if (lugares[g.it] === undefined) {
    const livres = [...Array(Q).keys()].filter(k => !usados.includes(k)), melhor = Math.max(...livres.map(longe)), op = livres.filter(k => longe(k) >= melhor - 1);
    usados.push(lugares[g.it] = op[Math.floor(Math.random() * op.length)]);
  }
  let h = ''; for (let k = 0; k < Q; k++) { const g = grupos.find(g => lugares[g.it] === k); h += g ? `<div class="slot" data-i="${g.i}">${iconeDoItem(g.it) ? `<img src="${iconeDoItem(g.it)}" alt="">` : ''}${g.n > 1 ? `<b class="qtd">${g.n}</b>` : ''}</div>` : '<div class="slot"></div>'; }
  document.getElementById('itensBau').innerHTML = h;
}
elPainelBau.addEventListener('pointerdown', e => {
  e.preventDefault();
  if (e.target.id === 'fecharBau' || e.target === elPainelBau) return abrirPainelBau(null);
  const sl = e.target.closest('.slot'); if (!sl || !bauAberto) return;
  const i = +sl.dataset.i, it = bauAberto.itens[i]; if (!it) return;
  if (ESPECIAL[it]) { ESPECIAL[it](); bauAberto.itens[i] = null; tocarSom('cura', 0.5, null, 1.4); abrirPainelBau(bauAberto); return; }
  if (ARMAS[it] && ARMAS[it].usos && inv.includes(it)) {   // já tem essa arma: a nova só renova a vida útil
    usoArma[it] = usosDe(it); bauAberto.itens[i] = null; popups.push({ x: raf.x, y: raf.y, txt: `${it} novo!`, t: 0, cor: '#7dff8a' }); tocarSom('cura', 0.5, null, 1.4); desenharMochila(); return abrirPainelBau(bauAberto);
  }
  if (inv.includes(it)) {   // já tem: acumula no mesmo quadradinho (granada e pistola só somam as delas: granadas/balas)
    if (!ARMAS[it] || (!ARMAS[it].quantidade && !ARMAS[it].municao)) pilha[it] = (pilha[it] || 1) + 1;
    novaArma(it); bauAberto.itens[i] = null; tocarSom('cura', 0.5, null, 1.4); desenharMochila(); return abrirPainelBau(bauAberto);
  }
  const livre = [...Array(24).keys()].map(k => (k + BARRA) % 24).find(k => !inv[k]);   // primeiro a barra de baixo, depois a mochila
  if (livre === undefined) return popups.push({ x: raf.x, y: raf.y, txt: 'mochila cheia', t: 0, cor: '#ff8a5a' });
  inv[livre] = it; novaArma(it); bauAberto.itens[i] = null; tocarSom('cura', 0.5, null, 1.4); desenharMochila(); abrirPainelBau(bauAberto); mostrarMapa();
});

function desenharBau(b) {
  if (!FOLBAU) return;
  const S = FOLBAU.spr, k = BAU.largura * (b.escala || 1) * C.px_por_metro / S.quadro[0], [x, y] = telaDe(b.x, b.y), q = b.aberto ? 1 : 0, alto = (b.queda || 0) * C.px_por_metro;
  if (b.aereo) desenharCeu(b, x, y);   // paraquedas, sombra e anel (suprimentos.js)
  ctx.drawImage(FOLBAU.img, q * S.quadro[0], 0, S.quadro[0], S.quadro[1], x - S.pe[0] * k, y - alto - S.pe[1] * k, S.quadro[0] * k, S.quadro[1] * k);
}
