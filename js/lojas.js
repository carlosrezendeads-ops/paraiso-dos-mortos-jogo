// Paraíso dos Mortos — LOJAS POR DENTRO (Carlos 09/12): Paraíso do Encanador e Bella Casa.
// Entrou pela porta da fachada: o telhado some, as paredes da frente (fachada e lateral sul) ficam a 15% e aparece o cômodo:
// a "casca" (chão + as 2 paredes do fundo, vistas por dentro) e os móveis (balcão, gôndolas, banheira), cada um uma figura
// separada, pra o Rafael passar na frente ou atrás deles. Paredes e móveis são sólidos; os zumbis entram e saem pela porta.
// Dados: assets/cena/interiores.json (squads/squad-jogos/rascunhos/mapa/interiores.py). Usa C, solidos, carregar, buscar (jogo.js).
'use strict';

const LOJA = { parede: 0.3, paredes: 0.15, porta: 1.3 };   // m; opacidade das paredes da frente com o Rafael dentro; m do vão da porta pra fora/dentro (zumbi)
let LOJAS = [];
const IMG_LOJA = {};   // arquivo -> imagem (baixa depois do JOGAR)

async function carregarLojas() {   // antes do JOGAR: só o arquivo de dados (pequeno)
  try { LOJAS = (await buscar('assets/cena/interiores.json', 'json')).lojas; } catch (e) { LOJAS = []; }
  for (const l of LOJAS) { l.idx = C.objetos.findIndex(o => o.nome === l.nome); if (l.idx >= 0) C.objetos[l.idx].loja = l; }
  LOJAS = LOJAS.filter(l => l.idx >= 0);
}
const temLoja = nome => LOJAS.some(l => l.nome === nome);
function solidosDasLojas() {   // 4 paredes (a da fachada com o vão da porta) + móveis
  for (const l of LOJAS) {
    const [x0, x1, y0, y1] = l.caixa, p = LOJA.parede, a = l.porta.y - l.porta.largura / 2, b = l.porta.y + l.porta.largura / 2;
    solidos.push({ caixa: [x0, x1, y0, y0 + p] }, { caixa: [x0, x1, y1 - p, y1] }, { caixa: [x1 - p, x1, y0, y1] },
                 { caixa: [x0, x0 + p, y0, a] }, { caixa: [x0, x0 + p, b, y1] });
    for (const m of l.moveis) solidos.push({ caixa: m.caixa });
  }
}
const carregarLojasDepois = () => Promise.all(LOJAS.flatMap(l => [l.casca, l.paredes, ...l.moveis]).map(async d => {
  try { IMG_LOJA[d.arq] = await carregar('assets/cena/' + d.arq); } catch (e) {}
}));
// em que loja está o ponto (o vão da porta conta como fora)
const lojaDe = p => LOJAS.find(l => p.x > l.caixa[0] + LOJA.parede && p.x < l.caixa[1] && p.y > l.caixa[2] && p.y < l.caixa[3]);
const lojaPronta = l => l && IMG_LOJA[l.casca.arq] && IMG_LOJA[l.paredes.arq];

// zumbi correndo atrás de quem está em outro lado da parede: vai pela porta (de fora: chega na frente da porta e entra)
function passagem(z, alvo) {
  const lz = lojaDe(z), la = lojaDe({ x: alvo[0], y: alvo[1] });
  if (lz === la) return alvo;
  const l = lz || la, py = l.porta.y, x0 = l.caixa[0], naPorta = Math.abs(z.y - py) < l.porta.largura / 2 - 0.3;
  if (lz) return naPorta && z.x < x0 + LOJA.porta + 0.3 ? [x0 - LOJA.porta, py] : [x0 + LOJA.porta, py];   // saindo: vai até a porta e passa
  return naPorta && z.x > x0 - LOJA.porta - 0.3 ? [x0 + LOJA.porta, py] : [x0 - LOJA.porta, py];            // entrando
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
// lá dentro é escuro (Carlos 09/12: apocalipse, sem luz): sombra por cima do cômodo, mais clara perto da porta.
// Pintada uma vez numa imagem (gradiente a cada quadro pesava no celular)
function escuroDaLoja(l) {
  if (!l.escuro) {
    const c = l.contorno, xs = c.map(p => p[0]), ys = c.map(p => p[1]), x0 = Math.min(...xs), y0 = Math.min(...ys);
    const cv = document.createElement('canvas'); cv.width = Math.ceil(Math.max(...xs) - x0); cv.height = Math.ceil(Math.max(...ys) - y0);
    const g = cv.getContext('2d'), m = C.px_por_metro, [dx, dy] = [l.luz[0] - x0, l.luz[1] - y0], gr = g.createRadialGradient(dx, dy, m, dx, dy, 14 * m);
    gr.addColorStop(0, 'rgba(8,8,14,0.15)'); gr.addColorStop(1, 'rgba(8,8,14,0.62)');
    g.fillStyle = gr; g.beginPath(); g.moveTo(c[0][0] - x0, c[0][1] - y0); for (const p of c.slice(1)) g.lineTo(p[0] - x0, p[1] - y0); g.closePath(); g.fill();
    l.escuro = { cv, x: x0, y: y0 };
  }
  ctx.drawImage(l.escuro.cv, l.escuro.x, l.escuro.y);
}
