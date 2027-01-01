// Paraíso dos Mortos — LOJAS POR DENTRO (Carlos 09/12): Paraíso do Encanador e Bella Casa; 15/12: mercado GP e farmácia Ultra Popular.
// Entrou pela porta da fachada: o telhado some, as paredes da frente (fachada e lateral sul) ficam a 15% e aparece o cômodo:
// a "casca" (chão + as 2 paredes do fundo, vistas por dentro) e os móveis (balcão, gôndolas, banheira), cada um uma figura
// separada, pra o Rafael passar na frente ou atrás deles. Paredes e móveis são sólidos; os zumbis entram e saem pela porta.
// Dados: assets/cena/interiores.json (squads/squad-jogos/rascunhos/mapa/interiores.py e interiores_grandes.py). Usa C, solidos, carregar, buscar (jogo.js).
// Porta na fachada oeste (padrão), leste (farmácia: abre pro estacionamento) ou sul (Cacau Show: porta na lateral; porta.x = meio do vão). Loja feita de várias peças (GP, 'grupo'): as do telhado somem
// e as da frente ('fantasmas') ficam a 15%. 'resto' = parte do prédio que fica fora da loja (estacionamento da farmácia), desenhada inteira.
'use strict';

const LOJA = { parede: 0.3, paredes: 0.15, porta: 1.3,   // m; opacidade das paredes da frente com o Rafael dentro; m do vão da porta pra fora/dentro (zumbi)
  libera: { 'paraiso-encanador': [2, 100], 'bella-casa': [3, 1000], farmacia: [4, 500], gp: [5, 2000], 'cacau-show': [6, 3000] },   // corrente e cadeado; abre com [onda concluída, moedas] (Carlos 15/12; ondas mudadas 16/12; Cacau Show 16/12). Loja fora da lista: aberta
  alturaCorrente: 2.4, aviso: 2.5,                          // m: altura das correntes na porta; distância da porta que mostra o aviso
  municao: { preco: 1000, perto: 2.2 } };                   // Carlos 15/12: parede do GP "MUNIÇÃO R$ 1000": perto dela, botão COMPRAR (moedas; distância em m)
let LOJAS = [];
const IMG_LOJA = {};   // arquivo -> imagem (baixa depois do JOGAR)

async function carregarLojas() {   // antes do JOGAR: só o arquivo de dados (pequeno)
  try { LOJAS = (await buscar('assets/cena/interiores.json', 'json')).lojas; } catch (e) { LOJAS = []; }
  for (const l of LOJAS) {
    l.porta.lado = l.porta.lado || 'oeste';   // sem lado no json = porta na fachada (oeste)
    if (l.grupo) {   // loja de várias peças: entra na lista no lugar da 1ª delas
      const ids = C.objetos.map((o, i) => o.grupo === l.grupo ? i : -1).filter(i => i >= 0);
      l.idx = ids.length ? ids[0] : -1; l.pecas = new Set(ids); l.fantasmas = ids.filter(i => l.frente.includes(C.objetos[i].nome));
    } else l.idx = C.objetos.findIndex(o => o.nome === l.nome);
    if (l.idx >= 0) C.objetos[l.idx].loja = l;
  }
  LOJAS = LOJAS.filter(l => l.idx >= 0);
}
const temLoja = nome => LOJAS.some(l => l.nome === nome);
// a fachada da porta: porta em x (oeste/leste, o vão corre em y) ou em y (sul/norte, o vão corre em x); lado = pra onde é a rua (+1 = leste/sul)
const portaNoY = l => l.porta.lado === 'sul' || l.porta.lado === 'norte';
const ladoPorta = l => l.porta.lado === 'leste' || l.porta.lado === 'sul' ? 1 : -1;
const planoPorta = l => ({ oeste: l.caixa[0], leste: l.caixa[1], norte: l.caixa[2], sul: l.caixa[3] })[l.porta.lado];
const meioPorta = l => portaNoY(l) ? l.porta.x : l.porta.y;
// ponto a 'fora' m pra fora da fachada e 'ao' m ao longo dela (a partir do meio do vão) -> [x, y] do mundo
const pontoDaPorta = (l, fora, ao = 0) => { const a = planoPorta(l) + ladoPorta(l) * fora, b = meioPorta(l) + ao; return portaNoY(l) ? [b, a] : [a, b]; };
// o ponto p visto da porta: [quanto está pra fora da fachada, quanto está ao longo dela a partir do meio do vão]
const relPorta = (l, p) => { const [u, v] = portaNoY(l) ? [p.y, p.x] : [p.x, p.y]; return [(u - planoPorta(l)) * ladoPorta(l), v - meioPorta(l)]; };
// Carlos 24/12: na frente de toda porta fica um corredor livre (o entulho da rua lateral encostava na porta da Cacau Show e o zumbi, mais largo, não passava)
function abrirFrenteDaPorta(l) {
  const a = meioPorta(l) - l.porta.largura / 2, b = meioPorta(l) + l.porta.largura / 2, p0 = planoPorta(l) - ladoPorta(l) * LOJA.porta, p1 = planoPorta(l) + ladoPorta(l) * (LOJA.porta + 0.4);   // do lado de dentro até um pouco depois do ponto de fora
  const [c0, c1] = [Math.min(p0, p1), Math.max(p0, p1)], corte = portaNoY(l) ? [a, b, c0, c1] : [c0, c1, a, b];
  for (let i = solidos.length - 1; i >= 0; i--) {
    const s = solidos[i], c = s.caixa; if (!c || c[0] >= corte[1] || c[1] <= corte[0] || c[2] >= corte[3] || c[3] <= corte[2]) continue;
    const pedacos = [[c[0], corte[0], c[2], c[3]], [corte[1], c[1], c[2], c[3]], [Math.max(c[0], corte[0]), Math.min(c[1], corte[1]), c[2], corte[2]], [Math.max(c[0], corte[0]), Math.min(c[1], corte[1]), corte[3], c[3]]]
      .filter(q => q[1] - q[0] > 0.01 && q[3] - q[2] > 0.01);
    solidos.splice(i, 1, ...pedacos.map(q => ({ ...s, caixa: q })));   // a caixa menos o corredor
  }
}
function solidosDasLojas() {   // 4 paredes (a da fachada com o vão da porta) + móveis
  for (const l of LOJAS) abrirFrenteDaPorta(l);   // antes das paredes da loja (que ficam inteiras)
  for (const l of LOJAS) {
    const [x0, x1, y0, y1] = l.caixa, p = LOJA.parede, a = meioPorta(l) - l.porta.largura / 2, b = meioPorta(l) + l.porta.largura / 2;
    const paredes = { oeste: [x0, x0 + p, y0, y1], leste: [x1 - p, x1, y0, y1], norte: [x0, x1, y0, y0 + p], sul: [x0, x1, y1 - p, y1] };
    for (const [lado, c] of Object.entries(paredes)) {
      if (lado !== l.porta.lado) { solidos.push({ caixa: c }); continue; }
      const [c0, c1] = portaNoY(l) ? [[c[0], a, c[2], c[3]], [b, c[1], c[2], c[3]]] : [[c[0], c[1], c[2], a], [c[0], c[1], b, c[3]]];
      solidos.push({ caixa: c0 }, { caixa: c1 });
      l.tranca = { caixa: portaNoY(l) ? [a, b, c[2], c[3]] : [c[0], c[1], a, b] };   // o vão da porta, enquanto está trancada (trancarLojas)
    }
    for (const m of l.moveis) solidos.push({ caixa: m.caixa, baixo: /balcao|caida|checkout|ilha|carrinho|banheira/.test(m.tipo) });   // baixo: bala e visão passam por cima (armas.js linhaLivre)
    for (const c of l.solidos || []) solidos.push({ caixa: c });   // paredes de fora da loja (laterais do estacionamento da farmácia)
  }
}
// trancada até o jogador pagar na porta (depois de concluir a onda dela); morreu: tranca de novo (salvar.js)
const trancada = l => apocalipse() || (!!LOJA.libera[l.nome] && !l.aberta);   // MODO APOCALIPSE (Carlos 01/01): todas fechadas, sem cadeado e sem abrir
const elDestrancar = document.getElementById('btDestrancar');
const portaPerto = () => !apocalipse() && LOJAS.find(l => { const [fora, ao] = relPorta(l, raf); return trancada(l) && Math.abs(ao) < l.porta.largura / 2 + 1 && fora > 0 && fora < LOJA.aviso; });
const podeAbrir = l => { const [n, custo] = LOJA.libera[l.nome]; return onda.n > n && moedas >= custo; };
function trancarLojas() {   // a cada quadro (jogo.js): a parede do vão e o botão de abrir
  for (const l of LOJAS) {
    const i = solidos.indexOf(l.tranca), t = trancada(l);
    if (t && i < 0) solidos.push(l.tranca); else if (!t && i >= 0) solidos.splice(i, 1);
  }
  const l = portaPerto(), mostra = !!(l && podeAbrir(l) && !raf.morto && IMG_LOJA['correntes.webp']);
  if (mostra) { const t = `ABRIR · ${LOJA.libera[l.nome][1]} moedas`; if (elDestrancar.textContent !== t) elDestrancar.textContent = t; }
  if (elDestrancar.hidden === mostra) elDestrancar.hidden = !mostra;
}
elDestrancar.addEventListener('pointerdown', e => {
  e.preventDefault(); e.stopPropagation(); const l = portaPerto(); if (!l || !podeAbrir(l)) return;
  moedas -= LOJA.libera[l.nome][1]; elMoedas.textContent = moedas; l.aberta = true; elDestrancar.hidden = true; avisarMundo({ t: 'l', nome: l.nome });   // aberta pra todos
  tocarSom('chute', 1); tremor = Math.max(tremor, 0.15); popups.push({ x: raf.x, y: raf.y, txt: '-' + LOJA.libera[l.nome][1], t: 0, cor: '#ff7a5a' });
});
const carregarLojasDepois = () => Promise.all([...LOJAS.flatMap(l => [l.casca, l.paredes, l.resto, ...l.moveis].filter(Boolean)), { arq: 'correntes.webp' }].map(async d => {
  try { IMG_LOJA[d.arq] = await carregar('assets/cena/' + d.arq); } catch (e) {}
}));
// em que loja está o ponto (o vão da porta conta como fora)
const lojaDe = p => LOJAS.find(l => { const [x0, x1, y0, y1] = l.caixa, s = l.porta.lado, q = lado => s === lado ? LOJA.parede : 0;
  return p.x > x0 + q('oeste') && p.x < x1 - q('leste') && p.y > y0 + q('norte') && p.y < y1 - q('sul'); });
const lojaPronta = l => l && [l.casca, l.paredes, l.resto].every(d => !d || IMG_LOJA[d.arq]);

// zumbi correndo atrás de quem está em outro lado da parede: vai pela porta (de fora: chega na frente da porta e entra)
function passagem(z, alvo) {
  const lz = lojaDe(z), la = lojaDe({ x: alvo[0], y: alvo[1] });
  if (lz === la) return alvo;
  const l = lz || la, [d, ao] = relPorta(l, z), naPorta = Math.abs(ao) < l.porta.largura / 2 - 0.3;   // d: quanto está pra fora da fachada
  const fora = pontoDaPorta(l, LOJA.porta), dentro = pontoDaPorta(l, -LOJA.porta);
  if (lz) return naPorta && d > -LOJA.porta - 0.3 ? fora : dentro;   // saindo: vai até a porta e passa
  return naPorta && d < LOJA.porta + 0.3 ? dentro : fora;            // entrando
}

// ---------- desenho (desenhar() em jogo.js) ----------
const desenharParte = (d, alfa = 1) => { const im = IMG_LOJA[d.arq]; if (!im) return; ctx.globalAlpha = alfa; ctx.drawImage(im, d.x, d.y, d.w, d.h); ctx.globalAlpha = 1; };
// móveis viram figuras: na frente ou atrás do Rafael conforme a posição dele em relação à caixa do móvel
function figurasDaLoja(l, pos) {
  const ch = raf.y - raf.x;
  return l.moveis.map(m => {
    const [x0, x1, y0, y1] = m.caixa, rafAtras = (raf.x > x1 && raf.y <= y1) || (raf.y < y0 && raf.x >= x0);   // mesma regra de rafaelAtras()
    return { movel: m, f: { x: (x0 + x1) / 2, y: (y0 + y1) / 2 }, r: [m.x, m.y, m.w, m.h], pos, dentro: true,
             chave: ch + (rafAtras ? 0.5 : -0.5) + 1e-4 * ((y0 + y1) / 2 - (x0 + x1) / 2) };   // entre os móveis: o mais da frente por cima
  });
}
// porta (logo depois do desenho do prédio): trancada = correntes com cadeado deitadas no plano da fachada;
// aberta = o vão fica preto, mostrando que abriu (Carlos 09/12)
// GP (porta embaixo da cobertura solar) e farmácia (porta do lado que a câmera não vê): as correntes vão por cima de tudo, com o jogador perto
const portaEscondida = l => l.grupo || l.porta.lado === 'leste' || l.porta.lado === 'norte';
function correntesPorCima() {   // depois de todos os objetos (jogo.js)
  if (apocalipse()) return;
  for (const l of LOJAS) if (portaEscondida(l) && trancada(l) && Math.hypot(raf.x - pontoDaPorta(l, 0)[0], raf.y - pontoDaPorta(l, 0)[1]) < 10) { ctx.globalAlpha = 1; desenharPorta(l, true); }
}
function desenharPorta(l, porCima = false) {
  if (apocalipse() || !LOJA.libera[l.nome] || (portaEscondida(l) && !porCima)) return;   // loja sem cadeado; porta escondida: só pelo correntesPorCima
  const w = l.porta.largura, A = pontoDaPorta(l, 0.05, -w / 2), B = pontoDaPorta(l, 0.05, w / 2), H = LOJA.alturaCorrente;
  if (!trancada(l)) {
    const q = [telaDe(...A, 0), telaDe(...B, 0), telaDe(...B, H), telaDe(...A, H)];
    ctx.fillStyle = '#050506'; ctx.beginPath(); ctx.moveTo(...q[0]); for (const p of q.slice(1)) ctx.lineTo(...p); ctx.closePath(); ctx.fill(); return;
  }
  const im = IMG_LOJA['correntes.webp']; if (!im) return;
  const [ox, oy] = telaDe(...A, H), u = w / im.width, v = H / im.height, E = portaNoY(l) ? EX : EY;   // m por px da imagem: largura ao longo da fachada, altura pra baixo
  ctx.save(); ctx.transform(E[0] * u, E[1] * u, -EZ[0] * v, -EZ[1] * v, ox, oy); ctx.drawImage(im, 0, 0); ctx.restore();
}
// perto da porta trancada (sem dar pra abrir ainda): "Requer onda N concluída + X moedas"
function avisoDaTranca() {
  const l = portaPerto(); if (!l || podeAbrir(l)) return;
  const [n, custo] = LOJA.libera[l.nome], [x, y] = telaDe(...pontoDaPorta(l, 0), LOJA.alturaCorrente + 0.6), txt = `Requer onda ${n} concluída + ${custo} moedas`;
  ctx.font = `bold ${Math.round(0.5 * C.px_por_metro)}px system-ui, sans-serif`; ctx.textAlign = 'center';
  ctx.lineWidth = 4; ctx.strokeStyle = '#000c'; ctx.strokeText(txt, x, y); ctx.fillStyle = '#ffd34a'; ctx.fillText(txt, x, y);
}
// lá dentro é escuro (Carlos 09/12: apocalipse, sem luz): sombra por cima do cômodo, mais clara perto da porta.
// Pintada uma vez numa imagem (gradiente a cada quadro pesava no celular)
function escuroDaLoja(l) {
  if (!l.escuro) {
    const c = l.contorno, xs = c.map(p => p[0]), ys = c.map(p => p[1]), x0 = Math.min(...xs), y0 = Math.min(...ys);
    const cv = document.createElement('canvas'); cv.width = Math.ceil(Math.max(...xs) - x0); cv.height = Math.ceil(Math.max(...ys) - y0);
    const g = cv.getContext('2d'), m = C.px_por_metro, [dx, dy] = [l.luz[0] - x0, l.luz[1] - y0], gr = g.createRadialGradient(dx, dy, m, dx, dy, (l.luz_raio || 14) * m);
    gr.addColorStop(0, 'rgba(8,8,14,0.15)'); gr.addColorStop(1, 'rgba(8,8,14,0.62)');
    g.fillStyle = gr; g.beginPath(); g.moveTo(c[0][0] - x0, c[0][1] - y0); for (const p of c.slice(1)) g.lineTo(p[0] - x0, p[1] - y0); g.closePath(); g.fill();
    l.escuro = { cv, x: x0, y: y0 };
  }
  ctx.drawImage(l.escuro.cv, l.escuro.x, l.escuro.y);
}

// ---------- munição na parede do GP (Carlos 15/12) ----------
// Perto do quadro "MUNIÇÃO R$ 1000", dentro da loja: botão COMPRAR. Compra a munição cheia da arma de fogo que está na mão
// (a mesma quantidade que vem com ela: pistola 30, calibre 12 8; as duas usam a mesma munição).
const elComprar = document.getElementById('btComprar');
const quadroPerto = () => LOJAS.find(l => l.municao && lojaDe(raf) === l && Math.hypot(raf.x - l.municao.x, raf.y - l.municao.y) < LOJA.municao.perto);
function mostrarCompra() {   // a cada quadro (jogo.js)
  const mostra = !!(quadroPerto() && !raf.morto);
  if (elComprar.hidden === mostra) elComprar.hidden = !mostra;
}
elComprar.addEventListener('pointerdown', e => {
  e.preventDefault(); e.stopPropagation(); if (!quadroPerto()) return;
  const A = raf.naMao === 'metralhadora' || torres.length && !(ARMAS[raf.naMao] || {}).tiro ? { nome: 'metralhadora', municao: TORRE.compra } : ARMAS[raf.naMao], preco = LOJA.municao.preco;   // metralhadora (metralhadora.js): compra pra recarregar ela
  if (!A || !A.municao) return popups.push({ x: raf.x, y: raf.y, txt: 'pegue a arma na mão', t: -0.4, cor: '#ff8a6a' });
  if (moedas < preco) return popups.push({ x: raf.x, y: raf.y, txt: `faltam ${preco - moedas} moedas`, t: -0.4, cor: '#ff8a6a' });
  moedas -= preco; elMoedas.textContent = moedas; ganharBalas(A.nome, A.municao); tocarSom('chute', 0.6);
});
