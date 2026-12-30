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
  grande: { largura: 1.87, meio: [0.8, 0.25], perto: 0.9 } };   // caixa grande: m do desenho; metade do comprimento (x) e da largura (y); m da borda
const SORTEIO = { preco: 500, itens: ['granada5', 'municao-metralhadora100', 'calibre12', 'pistola', 'barricada12', 'vida2', 'escudo', 'lanca'],   // lanca: lança-chamas (Carlos 16/12, assumido aqui)
  gira: 4.5, troca: [0.06, 0.55], abrindo: 0.2, sobe: 0.8, mostra: 1.3, fecha: 2.5 };   // s girando; s entre trocas (começo, fim); s com a tampa abrindo; s até o ícone acabar de subir; s mostrando o prêmio; s até a tampa fechar
const NOME_PREMIO = { granada5: '5 granadas', 'municao-metralhadora100': '100 de munição de metralhadora', calibre12: 'calibre 12', pistola: 'pistola', barricada12: '12 barricadas', vida2: 'vida extra', escudo: 'imortalidade', lanca: 'LANÇA-CHAMAS' };   // m; s do chute; parte do chute em que a tampa abre; m; m (largura do desenho); itens
const baus = [{ x: -9.4, y: 3, bau: true, aberto: false, itens: ['mapa', 'pistola', 'granada'] }];   // granada (Carlos 11/12): assumido aqui também, 3 granadas   // pistola (Carlos 09/12): assumido aqui na mesma caixa, com 30 balas
// Caixas dentro das lojas (Carlos 12/12): 'loja' = só aparece com o Rafael dentro dela. Itens que não ocupam lugar na mochila (ESPECIAL) são usados na hora de pegar.
baus.push(
  { x: 2.4, y: -36.2, bau: true, aberto: false, loja: 'bella-casa', itens: ['kit', 'municao', 'granada1'] },
  { x: 23.8, y: -31, bau: true, aberto: false, loja: 'bella-casa', itens: ['cano', 'sanduiche', 'sanduiche'] },
  { x: 2.4, y: -24.4, bau: true, aberto: false, loja: 'paraiso-encanador', itens: ['cano', 'calibre12'] },
  { x: 23.6, y: -15.2, bau: true, aberto: false, loja: 'paraiso-encanador', itens: ['kit', 'taco'] },
  // Carlos 15/12: 3 caixas no mercado GP com itens variados (munição, lanche, primeiros socorros, 2 armas: calibre 12 e taco, 1 granada)
  // e 2 na farmácia, com menos itens
  { x: 49.4, y: 10.0, bau: true, aberto: false, loja: 'gp', itens: ['sanduiche', 'kit', 'municao-metralhadora', 'barricada10'] },   // barricada: só no GP (fora as caixas de onda), de 6 a 12 (Carlos 15/12)
  { x: 40.5, y: 34.9, bau: true, aberto: false, loja: 'gp', itens: ['calibre12', 'sanduiche', 'granada1', 'metralhadora'] },
  { x: 16.0, y: 34.2, bau: true, aberto: false, loja: 'gp', itens: ['taco', 'municao-12', 'kit', 'barricada12'] },
  // Carlos 18/12: mais 2 caixas no GP: uma de kits médicos com coisas sortidas, outra com o lança-chamas (e gás)
  { x: 31.0, y: 18.5, bau: true, aberto: false, loja: 'gp', itens: ['kit', 'kit', 'kit', ...['sanduiche', 'granada1', 'municao', 'municao-12', 'sanduiche'].sort(() => Math.random() - 0.5).slice(0, 2)] },
  { x: 16.0, y: 14.0, bau: true, aberto: false, loja: 'gp', itens: ['lanca', 'combustivel'] },
  { x: -37.4, y: -9.0, bau: true, aberto: false, loja: 'farmacia', itens: ['kit', 'sanduiche'] },
  { x: -25.6, y: -16.6, bau: true, aberto: false, loja: 'farmacia', itens: ['kit'] },
  { x: 5.1, y: -12.25, bau: true, grande: true, sorteio: true, aberto: false, loja: 'cacau-show', itens: [] });   // Carlos 16/12: a caixa grande do sorteio, encostada na parede do fundo
baus.forEach((b, i) => { b.id = 'f' + i; });   // id igual em todos os aparelhos (multiplayer, juntos.js)
const ESPECIAL = {   // pegou: acontece na hora, sem ocupar a mochila
  kit: () => { kitsGuardados++; mostrarKits(); },
  granada1: () => ganharGranadas(1),
  granada5: () => ganharGranadas(5),
  ...Object.fromEntries(Object.keys(MUNICAO).map(a => [MUNICAO[a].item, () => ganharBalas(a, quantosAoPegar(MUNICAO[a].caixa))])),   // munição de cada arma (armas.js)
  'municao-metralhadora100': () => ganharBalas('metralhadora', quantosAoPegar(TORRE.compra)),   // prêmio da caixa grande: o mesmo tanto que a parede do GP vende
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
const folhaBau = async n => {   // caixa-grande: 3 quadros (fechada, abrindo, aberta acesa) + a luz pintada que sai dela (fundo preto, somada por cima)
  const [spr, img] = await Promise.all([buscar(`assets/objetos/${n}.json`, 'json'), carregar(`assets/objetos/${n}.${EXT_DESENHO}`)]);
  return { spr, img, brilho: spr.brilho && await carregar(`assets/objetos/${n}-brilho.${EXT_DESENHO}`) };
};
const carregarBau = async () => {   // Carlos 29/12: a caixinha primeiro e sozinha (antes esperava a grande, e com o Léo, que baixa muita folha, demorava pra aparecer)
  try { FOLBAU = await folhaBau('caixa'); FOLBAU.grande = await folhaBau('caixa-grande'); } catch (e) {} };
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
    else { avisarMundo({ t: 'ba', id: C2.bau.id }); presenteNaCaixa(C2.bau); C2.mostrar = true; }   // abriu pra todos; a arma do personagem (passivas.js); Carlos 21/12: chutou, já mostra o que tem dentro (fecha no X)
  }
  if (C2.t >= BAU.chute) { raf.chute = null; if (C2.mostrar && !raf.morto) abrirPainelBau(C2.bau); }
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
  if (f >= 1 && SORTEIO.itens[R.k] === 'lanca') { if (lancaVale()) sorteLanca.saiu++; else R.k = (R.k + 1) % L; }   // lança-chamas: só com muita sorte (lancachamas.js)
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
  // item repetido (3 lanches) = 1 quadradinho só, com o número no canto; tocar pega todos (Carlos 16/12). Cada tipo fica num quadradinho sorteado, longe dos outros
  // (linhas e colunas diferentes quando dá), e não muda de lugar enquanto a caixa existe (Carlos 14/12)
  const grupos = []; b.itens.forEach((it, i) => { if (!it) return; const g = grupos.find(g => g.it === it); if (g) g.n++; else grupos.push({ it, i, n: 1 }); });
  const Q = b.quadradinhos || BAU.quadradinhos, lugares = b.lugares || (b.lugares = {}), usados = Object.values(lugares);
  const longe = k => Math.min(99, ...usados.map(u => Math.abs(u % 8 - k % 8) + 2 * Math.abs(Math.floor(u / 8) - Math.floor(k / 8))));   // 8 por fileira; outra fileira conta mais
  for (const g of grupos) if (lugares[g.it] === undefined) {
    const livres = [...Array(Q).keys()].filter(k => !usados.includes(k)), melhor = Math.max(...livres.map(longe)), op = livres.filter(k => longe(k) >= melhor - 1);
    usados.push(lugares[g.it] = op[Math.floor(Math.random() * op.length)]);
  }
  let h = ''; for (let k = 0; k < Q; k++) { const g = grupos.find(g => lugares[g.it] === k); h += g ? `<div class="slot" data-i="${g.i}">${iconeDoItem(g.it) ? `<img src="${iconeDoItem(g.it)}" alt="">` : ''}${armaDaMunicao(g.it) ? `<i class="nome">${MUNICAO[armaDaMunicao(g.it)].nome}</i>` : ''}${g.n > 1 ? `<b class="qtd">${g.n}</b>` : ''}</div>` : '<div class="slot"></div>'; }
  document.getElementById('itensBau').innerHTML = h;
}
// Carlos 18/12 (igual ao Minecraft): tocar pega TODOS os repetidos; SEGURAR e arrastar o dedo pra esquerda escolhe quantos pegar (3, 2, 1),
// o número aparece grande em cima do item; soltou = pega esse tanto. Serve pra deixar lanche pro amigo no multiplayer
const BAU_ARRASTO = { passo: 26, comeca: 8 };   // px de dedo por item; px até valer como arrasto
let arrastoBau = null;
const elQuantos = document.createElement('div'); elQuantos.id = 'quantosBau'; elQuantos.hidden = true; document.body.appendChild(elQuantos);
const quantosNaCaixa = (B, it) => B.itens.filter(x => x === it).length;
function mostrarQuantos(A) {
  const r = A.slot.getBoundingClientRect(); elQuantos.hidden = false;
  elQuantos.style.left = (r.left + r.width / 2) + 'px'; elQuantos.style.top = (r.top - 8) + 'px';
  elQuantos.innerHTML = `<b>${A.k}</b><small>de ${A.n}</small><i>← menos · mais →</i>`;
}
elPainelBau.addEventListener('pointerdown', e => {
  e.preventDefault();
  if (e.target.id === 'fecharBau' || e.target === elPainelBau) return abrirPainelBau(null);
  const sl = e.target.closest('.slot'); if (!sl || !bauAberto || sl.dataset.i === undefined) return;
  const B = bauAberto, it = B.itens[+sl.dataset.i], n = quantosNaCaixa(B, it);
  arrastoBau = { B, it, n, k: n, x0: e.clientX, slot: sl, moveu: false, id: e.pointerId };
  try { elPainelBau.setPointerCapture(e.pointerId); } catch (_) {}
  if (n > 1) mostrarQuantos(arrastoBau);
});
elPainelBau.addEventListener('pointermove', e => {
  const A = arrastoBau; if (!A || e.pointerId !== A.id || A.n < 2) return;
  const dx = e.clientX - A.x0; if (Math.abs(dx) > BAU_ARRASTO.comeca) A.moveu = true;
  const k = Math.max(1, Math.min(A.n, A.n + Math.round(dx / BAU_ARRASTO.passo)));
  if (k !== A.k) { A.k = k; mostrarQuantos(A); tocarSom('vazio', 0.3, null, 1.2 + 0.4 * k / A.n); }
});
function soltarArrastoBau(e) {
  const A = arrastoBau; if (!A || e.pointerId !== A.id) return;
  arrastoBau = null; elQuantos.hidden = true;
  if (e.type === 'pointercancel' || bauAberto !== A.B) return;
  let pegou = 0;
  for (let i = 0; i < A.B.itens.length && pegou < A.k; i++) if (A.B.itens[i] === A.it) { if (!pegarItem(A.B, i)) break; pegou++; }   // para se a mochila encher
  if (pegou) abrirPainelBau(A.B);
}
elPainelBau.addEventListener('pointerup', soltarArrastoBau);
elPainelBau.addEventListener('pointercancel', soltarArrastoBau);
// tira o item i da caixa e dá pro jogador; false = não coube (fica na caixa)
function pegarItem(b, i) {
  const it = b.itens[i]; if (!it) return false;
  if (it === 'mapa' && inv.includes('mapa')) { popups.push({ x: raf.x, y: raf.y, txt: 'só 1 mapa por jogador', t: 0, cor: '#ffe28a' }); return false; }   // Carlos 18/12: no multiplayer cada um pega o seu
  if (ESPECIAL[it]) ESPECIAL[it]();
  else if (inv.includes(it) && !armaSolta(it)) {   // Carlos 18/12: arma não junta (cada uma no seu quadradinho)   // já tem: acumula no mesmo quadradinho (granada e pistola só somam as delas: granadas/balas)
    if (!ARMAS[it] || (!ARMAS[it].quantidade && !ARMAS[it].municao)) pilha[it] = (pilha[it] || 1) + 1;
    novaArma(it);
  } else {
    const livre = [...Array(24).keys()].map(k => (k + BARRA) % 24).find(k => !inv[k]);   // primeiro a barra de baixo, depois a mochila
    if (livre === undefined) { popups.push({ x: raf.x, y: raf.y, txt: 'mochila cheia', t: 0, cor: '#ff8a5a' }); return false; }
    inv[livre] = it; usoSlot[livre] = ARMAS[it] && ARMAS[it].usos ? usosDe(it) : 0; novaArma(it); mostrarMapa();
  }
  b.itens[i] = null; tocarSom('pegar', 0.8); desenharMochila();
  if (!b.sorteio) avisarMundo({ t: 'bi', id: b.id, i });   // some da caixa pra todos (a roleta é de cada um)
  return true;
}

// SOLTAR NO MAPA (Carlos 22/12 noite): o item escolhido na mochila sai inteiro (a pilha, as granadas, as metralhadoras com as balas delas, a arma com a vida útil)
// e fica flutuando no chão (suprimentos.js itensChao, tipo 'item') até alguém passar por cima. Não some sozinho.
function soltarItem(i) {
  const nome = inv[i]; if (!nome) return;
  guardarUso(); if (raf.slotMao === i || (raf.naMao === nome && raf.slotMao == null)) tirarDaMao();
  const it = { id: novoId(), tipo: 'item', nome, n: 1, uso: usoSlot[i] || 0, x: raf.x + 0.5, y: raf.y + 0.5, t: 0, solto: true, longe: false };
  if (nome === 'granada') { it.n = granadas; granadas = 0; }
  else if (nome === 'barricada') { it.n = barreiras; barreiras = 0; }
  else if (nome === 'metralhadora') { it.n = metralhadoras; metralhadoras = 0; it.cargas = torresGuardadas.splice(0).flat(); }
  else if (pilha[nome]) { it.n = pilha[nome]; delete pilha[nome]; }
  const p = { x: it.x, y: it.y }; resolver(p, 0.3); it.x = p.x; it.y = p.y;   // não cai dentro de parede
  inv[i] = null; usoSlot[i] = 0; itensChao.push(it); mostrarMunicao(); desenharMochila(); if (nome === 'mapa') mostrarMapa();
  avisarMundo({ t: 'pc', id: it.id, x: it.x, y: it.y, tipo: 'item', nome, pacote: { n: it.n, uso: it.uso, cargas: it.cargas || [] } });
  tocarSom('chute', 0.5, null, 1.4);
}
// passou por cima de um item solto: volta pra mochila do jeito que saiu (false = não coube)
function devolverItem(it) {
  const { nome } = it, n = it.n || 1;
  if (nome === 'granada') { ganharGranadas(n); return true; }
  if (nome === 'barricada') { ganharBarreiras(n); return true; }
  if (nome === 'metralhadora') { const c = it.cargas || []; for (let k = 0; k < c.length; k += 2) torresGuardadas.push([c[k], c[k + 1]]); metralhadoras += n; mostrarMunicao(); porNaMochila('metralhadora'); return true; }
  if (nome === 'mapa' && inv.includes('mapa')) return false;
  if (inv.includes(nome) && !armaSolta(nome)) { pilha[nome] = (pilha[nome] || 1) + n; desenharMochila(); return true; }
  const livre = [...Array(24).keys()].map(k => (k + BARRA) % 24).find(k => !inv[k]); if (livre === undefined) return false;
  inv[livre] = nome; usoSlot[livre] = it.uso || 0; if (n > 1) pilha[nome] = n; desenharMochila(); mostrarMapa(); return true;
}

function desenharBau(b) {
  if (!FOLBAU || (b.grande && !FOLBAU.grande)) return;
  const F = b.grande ? FOLBAU.grande : FOLBAU, S = F.spr, k = (b.grande ? BAU.grande.largura : BAU.largura * (b.escala || 1)) * C.px_por_metro / S.quadro[0], alto = (b.queda || 0) * C.px_por_metro;
  const [mx, my] = meioBau(b), [x] = telaDe(b.x, b.y), [, y] = telaDe(b.x - mx, b.y + my);   // pé do desenho = canto da frente, embaixo
  if (b.aereo) desenharCeu(b, x, y);   // paraquedas, sombra e anel (suprimentos.js)
  const q = !b.aberto ? 0 : S.colunas < 3 ? 1 : b.roda && b.roda.t < SORTEIO.abrindo ? 1 : 2;   // caixa grande: um instante com a tampa abrindo e a luz vazando
  ctx.drawImage(F.img, q * S.quadro[0], 0, S.quadro[0], S.quadro[1], x - S.pe[0] * k, y - alto - S.pe[1] * k, S.quadro[0] * k, S.quadro[1] * k);
  if (F.brilho && q === 2) luzDaCaixa(b, F);
}
// a luz pintada saindo da caixa grande aberta: acende devagar e pulsa (somada por cima, 'lighter')
function luzDaCaixa(b, F) {
  const B = F.spr.brilho, R = b.roda, luz = R ? Math.min(1, (R.t - SORTEIO.abrindo) / 0.4) : 1, p = 0.5 + 0.5 * Math.sin(performance.now() / 1000 * 4);
  const [mx, my] = BAU.grande.meio, [x, y] = telaDe(b.x, b.y, 0.4), boca = telaDe(b.x + mx, b.y + my)[0] - telaDe(b.x - mx, b.y - my)[0], k = boca * 0.55 / B.largura;   // largura = só o miolo mais claro da boca; a faixa inteira é ~1,4x isso
  ctx.save(); ctx.globalCompositeOperation = 'lighter'; ctx.globalAlpha = Math.max(0, luz) * (0.75 + 0.25 * p);
  const ka = k * (0.96 + 0.08 * p);   // a luz sobe e desce um pouquinho junto com o pulso
  ctx.drawImage(F.brilho, x - B.boca[0] * k, y - B.boca[1] * ka, B.tamanho[0] * k, B.tamanho[1] * ka); ctx.restore();
}
// o ícone da roleta subindo / trocando / parado no prêmio: por cima de tudo (jogo.js), pro jogador não tapar
function desenharRoleta(b) {
  if (!b.roda && !(b.aberto && b.itens.some(Boolean))) return;
  const R = b.roda, m = C.px_por_metro, T = performance.now() / 1000, [x, y] = telaDe(b.x, b.y, 0.4);
  const it = R ? (R.premio || SORTEIO.itens[R.k]) : b.itens.find(Boolean); if (!it || R && R.t < SORTEIO.abrindo) return;
  // o ícone sai pequeno de dentro e vai crescendo enquanto sobe; cada troca dá um pulinho de tamanho; o prêmio cresce um pouco mais
  const f = R ? Math.max(0, Math.min(1, (R.t - SORTEIO.abrindo) / (SORTEIO.sobe - SORTEIO.abrindo))) : 1, img = imgIcone(IC[it] ? it : it.replace(/\d+$/, '')), sobe = f * 1.1 * m + Math.sin(T * 2.2) * 0.08 * m;
  const pulo = R && !R.premio ? Math.min(1, (R.t - R.trocou) / 0.12) : 1, s = 30 * (0.3 + 0.7 * f) * (0.8 + 0.2 * pulo) * (R && R.premio ? 1 + 0.15 * Math.min(1, (R.t - R.parou) * 6) : 1), cy = y - sobe;
  if (img && img.complete) ctx.drawImage(img, x - s / 2, cy - s / 2, s, s);
  const n = { granada5: 5, 'municao-metralhadora100': 100, barricada12: 12 }[it];
  if (n) { ctx.font = 'bold 11px sans-serif'; ctx.textAlign = 'center'; ctx.lineWidth = 3; ctx.strokeStyle = 'rgba(0,0,0,.8)'; ctx.strokeText('x' + n, x + s / 2, cy + s / 2); ctx.fillStyle = '#ffe08a'; ctx.fillText('x' + n, x + s / 2, cy + s / 2); }
}
