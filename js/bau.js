// Paraíso dos Mortos — CAIXA ACHADA NO CENÁRIO (Carlos 09/12): o jogador não começa com o mapa, acha ele numa caixa.
// Chegou perto: aparece o botão ABRIR; apertou: o Rafael chuta a caixa e a tampa abre. Tocou na caixa aberta: abre a tela com
// os quadradinhos (igual à mochila); tocou num item: vai pra mochila. A caixa fica no cenário (aberta) depois.
// Desenho: assets/objetos/caixa.png (2 quadros: fechada, aberta), feito por ferramentas/recortar_caixa.py.
// Carlos 16/12: o botão de socar perto de uma caixa fechada também chuta ela (jogo.js atacar).
// CAIXA GRANDE DA CACAU SHOW (Carlos 16/12): mesma largura, 2x o comprimento (assets/objetos/caixa-grande.png). Pra abrir, paga 500 moedas;
// abre com brilho amarelo dentro e os ícones sobem trocando sem parar, cada vez mais devagar (roleta), até parar num item:
// barulho de prêmio e o jogador ganha. Assumido: depois a tampa fecha e dá pra pagar de novo.
'use strict';

const BAU = { perto: 1.4, chute: 0.7, abreEm: 0.5, solido: 0.42, largura: 1.15, quadradinhos: 16,
  grande: { largura: 1.83, meio: [0.8, 0.25], perto: 0.9 } };   // caixa grande: m do desenho; metade do comprimento (x) e da largura (y); m da borda
const SORTEIO = { preco: 500, itens: ['granada5', 'municao100', 'calibre12', 'pistola', 'barricada12', 'vida2', 'escudo'],
  gira: 4.5, troca: [0.06, 0.55], sobe: 0.6, mostra: 1.3, fecha: 2.5 };   // s girando; s entre trocas (começo, fim); s subindo; s mostrando o prêmio; s até a tampa fechar
const NOME_PREMIO = { granada5: '5 granadas', municao100: '100 balas', calibre12: 'calibre 12', pistola: 'pistola', barricada12: '12 barricadas', vida2: 'vida extra', escudo: 'imortalidade' };   // m; s do chute; parte do chute em que a tampa abre; m; m (largura do desenho); itens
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
  { x: 5.1, y: -12.25, bau: true, grande: true, sorteio: true, aberto: false, loja: 'cacau-show', itens: [] });   // Carlos 16/12: a caixa grande do sorteio, encostada na parede do fundo
const ESPECIAL = {   // pegou: acontece na hora, sem ocupar a mochila
  kit: () => { kitsGuardados++; mostrarKits(); },
  municao: () => { municao += quantosAoPegar(30); mostrarMunicao(); },
  granada1: () => ganharGranadas(1),
  granada5: () => ganharGranadas(5),
  municao100: () => { municao += quantosAoPegar(TORRE.compra); mostrarMunicao(); },   // munição da metralhadora: o mesmo tanto que a parede do GP vende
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
const folhaBau = async n => { const [spr, img] = await Promise.all([buscar(`assets/objetos/${n}.json`, 'json'), carregar(`assets/objetos/${n}.${EXT_DESENHO}`)]); return { spr, img }; };
const carregarBau = async () => { try { const [a, b] = await Promise.all(['caixa', 'caixa-grande'].map(folhaBau)); FOLBAU = Object.assign(a, { grande: b }); } catch (e) {} };
const elAbrir = document.getElementById('btAbrir'), elPainelBau = document.getElementById('painelBau');
const meioBau = b => b.grande ? BAU.grande.meio : [0, 0];
const distBau = b => { const [mx, my] = meioBau(b); return Math.hypot(Math.max(0, Math.abs(raf.x - b.x) - mx), Math.max(0, Math.abs(raf.y - b.y) - my)); };   // até a borda (grande) ou o meio
const bauPerto = () => baus.find(b => !b.queda && distBau(b) < (b.grande ? BAU.grande.perto : BAU.perto * (b.escala || 1)));
const solidoDoBau = b => b.grande ? { caixa: [b.x - BAU.grande.meio[0], b.x + BAU.grande.meio[0], b.y - BAU.grande.meio[1], b.y + BAU.grande.meio[1]] } : { ponto: [b.x, b.y, BAU.solido] };

function atualizarBau(dt) {
  const b = bauPerto();
  elAbrir.hidden = !(FOLBAU && b && !b.aberto && !raf.chute && !raf.morto);
  const txt = b && b.sorteio ? `ABRIR · ${SORTEIO.preco}` : 'ABRIR'; if (elAbrir.textContent !== txt) elAbrir.textContent = txt;
  for (const s of baus) if (s.sorteio) girarRoleta(s, dt);
  if (!raf.chute) return;
  const C2 = raf.chute, antes = C2.t; C2.t += dt; virarPro(C2.bau || C2.zumbi);
  if (C2.zumbi && antes < BAU.chute * BAU.abreEm && C2.t >= BAU.chute * BAU.abreEm) { const [fx, fy] = frenteDoRafael(); if (!golpearZumbis(fx, fy, C2.zumbi, ARMAS.chute)) tocarSom('chute', 0.4); }   // chute no bebê
  else if (C2.bau && antes < BAU.chute * BAU.abreEm && C2.t >= BAU.chute * BAU.abreEm) {   // a bota bateu: a tampa abre
    C2.bau.aberto = true; tocarSom('chute', 1); tremor = Math.max(tremor, 0.15);
    if (C2.bau.sorteio) { moedas -= SORTEIO.preco; elMoedas.textContent = moedas; C2.bau.itens = []; C2.bau.roda = { t: 0, prox: SORTEIO.sobe, k: Math.floor(Math.random() * SORTEIO.itens.length), trocou: 0 }; }
    else popups.push({ x: C2.bau.x, y: C2.bau.y, txt: 'toque na caixa', t: -0.6, cor: '#ffe28a' });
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
  if (b.sorteio && moedas < SORTEIO.preco) return popups.push({ x: raf.x, y: raf.y, txt: `precisa de ${SORTEIO.preco} moedas`, t: -0.4, cor: '#ff8a6a' });
  if (raf.agachado) alternarAgachar();   // pra chutar, levanta
  raf.soco = raf.martelo = raf.apanha = null; raf.guarda = 0; raf.chute = { t: 0, bau: b }; elAbrir.hidden = true;
}
elAbrir.addEventListener('pointerdown', e => { e.preventDefault(); e.stopPropagation(); chutarBau(); });

// roleta da caixa grande: troca o ícone cada vez mais devagar; parou = prêmio. Depois de pegar, a tampa fecha
function girarRoleta(b, dt) {
  const R = b.roda;
  if (!R) { if (b.aberto && !b.itens.some(Boolean) && (b.fecha = (b.fecha || 0) + dt) > SORTEIO.fecha) { b.aberto = false; b.fecha = 0; } return; }
  R.t += dt; if (R.t < SORTEIO.sobe) return;
  if (R.premio) { if (R.t - R.parou > SORTEIO.mostra) { b.roda = null; b.fecha = 0; pegarItem(b, 0); } return; }
  if (R.t < R.prox) return;
  const f = Math.min(1, (R.t - SORTEIO.sobe) / SORTEIO.gira), L = SORTEIO.itens.length;
  if (f >= 1) { R.premio = SORTEIO.itens[R.k]; R.parou = R.t; b.itens = [R.premio]; somPremio(); tremor = Math.max(tremor, 0.12); popups.push({ x: b.x, y: b.y, txt: `GANHOU: ${NOME_PREMIO[R.premio]}!`, t: -0.8, cor: '#ffe28a' }); return; }
  R.k = (R.k + 1 + Math.floor(Math.random() * (L - 1))) % L; R.trocou = R.t; R.prox = R.t + SORTEIO.troca[0] + (SORTEIO.troca[1] - SORTEIO.troca[0]) * f * f; somRoleta(0.4 + 0.6 * f);
}

// tocou na caixa aberta (perto dela): abre a tela da caixa. Vem antes do direcional (que pega o lado esquerdo da tela)
tela.addEventListener('pointerdown', e => {
  const b = bauPerto(); if (!b || !b.aberto || !FOLBAU || raf.chute || b.roda || !b.itens.some(Boolean)) return;
  const [px, py] = telaDe(b.x, b.y), sx = ((px - cam.x) * zoom + W / 2) / dpr, sy = ((py - cam.y) * zoom + H / 2) / dpr, r = (b.grande ? BAU.grande.largura : BAU.largura) * C.px_por_metro * zoom / dpr;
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
  if (pegarItem(bauAberto, +sl.dataset.i)) abrirPainelBau(bauAberto);
});
// tira o item i da caixa e dá pro jogador; false = não coube (fica na caixa)
function pegarItem(b, i) {
  const it = b.itens[i]; if (!it) return false;
  if (ESPECIAL[it]) ESPECIAL[it]();
  else if (ARMAS[it] && ARMAS[it].usos && inv.includes(it)) { usoArma[it] = usosDe(it); popups.push({ x: raf.x, y: raf.y, txt: `${it} novo!`, t: 0, cor: '#7dff8a' }); }   // já tem essa arma: a nova só renova a vida útil
  else if (inv.includes(it)) {   // já tem: acumula no mesmo quadradinho (granada e pistola só somam as delas: granadas/balas)
    if (!ARMAS[it] || (!ARMAS[it].quantidade && !ARMAS[it].municao)) pilha[it] = (pilha[it] || 1) + 1;
    novaArma(it);
  } else {
    const livre = [...Array(24).keys()].map(k => (k + BARRA) % 24).find(k => !inv[k]);   // primeiro a barra de baixo, depois a mochila
    if (livre === undefined) { popups.push({ x: raf.x, y: raf.y, txt: 'mochila cheia', t: 0, cor: '#ff8a5a' }); return false; }
    inv[livre] = it; novaArma(it); mostrarMapa();
  }
  b.itens[i] = null; tocarSom('cura', 0.5, null, 1.4); desenharMochila(); return true;
}

function desenharBau(b) {
  if (!FOLBAU) return;
  const F = b.grande ? FOLBAU.grande : FOLBAU, S = F.spr, k = (b.grande ? BAU.grande.largura : BAU.largura * (b.escala || 1)) * C.px_por_metro / S.quadro[0], q = b.aberto ? 1 : 0, alto = (b.queda || 0) * C.px_por_metro;
  const [mx, my] = meioBau(b), [x] = telaDe(b.x, b.y), [, y] = telaDe(b.x - mx, b.y + my);   // pé do desenho = canto da frente, embaixo
  if (b.aereo) desenharCeu(b, x, y);   // paraquedas, sombra e anel (suprimentos.js)
  ctx.drawImage(F.img, q * S.quadro[0], 0, S.quadro[0], S.quadro[1], x - S.pe[0] * k, y - alto - S.pe[1] * k, S.quadro[0] * k, S.quadro[1] * k);
  if (b.sorteio && b.aberto) dentroAceso(b);
}
// caixa grande aberta: o fundo dela fica amarelo e brilhando (a luz sai de dentro)
function dentroAceso(b) {
  const p = 0.5 + 0.5 * Math.sin(performance.now() / 1000 * 5), R = b.roda, luz = R ? Math.min(1, R.t / SORTEIO.sobe) : 1, [mx, my] = BAU.grande.meio;
  const boca = [[-1, -1], [1, -1], [1, 1], [-1, 1]].map(([a, c]) => telaDe(b.x + a * (mx - 0.07), b.y + c * (my - 0.06), 0.42)), [cx, cy] = telaDe(b.x, b.y, 0.3);
  ctx.save(); ctx.beginPath(); boca.forEach(([x, y], i) => i ? ctx.lineTo(x, y) : ctx.moveTo(x, y)); ctx.closePath();
  const g = ctx.createRadialGradient(cx, cy, 0, cx, cy, 0.9 * C.px_por_metro);
  g.addColorStop(0, `rgba(255,246,190,${luz})`); g.addColorStop(0.45, `rgba(255,214,70,${(0.85 + 0.15 * p) * luz})`); g.addColorStop(1, `rgba(230,150,20,${0.7 * luz})`);
  ctx.fillStyle = g; ctx.fill(); ctx.globalCompositeOperation = 'lighter'; ctx.globalAlpha = (0.25 + 0.3 * p) * luz; ctx.fill(); ctx.restore();
}
// brilho amarelo saindo da caixa aberta e o ícone da roleta subindo / trocando / parado no prêmio: por cima de tudo (jogo.js), pro jogador não tapar
function desenharRoleta(b) {
  if (!b.roda && !(b.aberto && b.itens.some(Boolean))) return;
  const R = b.roda, m = C.px_por_metro, T = performance.now() / 1000, p = 0.5 + 0.5 * Math.sin(T * 5);
  const [x, y] = telaDe(b.x, b.y, 0.4), luz = R ? Math.min(1, R.t / SORTEIO.sobe) : 1;
  ctx.save(); ctx.globalCompositeOperation = 'lighter'; ctx.globalAlpha = luz;
  for (const [w, a] of [[0.95, 0.22], [0.6, 0.3], [0.3, 0.35]]) {   // facho de luz saindo da boca da caixa: largo e fraco por fora, estreito e forte no meio
    const g = ctx.createLinearGradient(0, y, 0, y - 2.2 * m); g.addColorStop(0, `rgba(255,214,80,${a + 0.12 * p})`); g.addColorStop(1, 'rgba(255,214,80,0)');
    ctx.fillStyle = g; ctx.beginPath(); ctx.moveTo(x - w * m, y); ctx.lineTo(x + w * m, y); ctx.lineTo(x + w * 0.7 * m, y - 2.2 * m); ctx.lineTo(x - w * 0.7 * m, y - 2.2 * m); ctx.fill();
  }
  ctx.restore();
  const it = R ? (R.premio || SORTEIO.itens[R.k]) : b.itens.find(Boolean); if (!it) return;
  // o ícone sai pequeno de dentro e vai crescendo enquanto sobe; cada troca dá um pulinho de tamanho; o prêmio cresce um pouco mais
  const f = R ? Math.min(1, R.t / SORTEIO.sobe) : 1, img = imgIcone(IC[it] ? it : it.replace(/\d+$/, '')), sobe = f * 1.1 * m + Math.sin(T * 2.2) * 0.08 * m;
  const pulo = R && !R.premio ? Math.min(1, (R.t - R.trocou) / 0.12) : 1, s = 30 * (0.3 + 0.7 * f) * (0.8 + 0.2 * pulo) * (R && R.premio ? 1 + 0.15 * Math.min(1, (R.t - R.parou) * 6) : 1), cy = y - sobe;
  brilhoPulsando(x, cy, s / 2, '255,215,90'); if (img && img.complete) ctx.drawImage(img, x - s / 2, cy - s / 2, s, s);
  const n = { granada5: 5, municao100: 100, barricada12: 12 }[it];
  if (n) { ctx.font = 'bold 11px sans-serif'; ctx.textAlign = 'center'; ctx.lineWidth = 3; ctx.strokeStyle = 'rgba(0,0,0,.8)'; ctx.strokeText('x' + n, x + s / 2, cy + s / 2); ctx.fillStyle = '#ffe08a'; ctx.fillText('x' + n, x + s / 2, cy + s / 2); }
}
