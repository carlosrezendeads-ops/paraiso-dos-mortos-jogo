// Paraíso dos Mortos — BARRICADA QUE O JOGADOR COLOCA (Carlos 15/12): pra impedir os zumbis de avançar e fazer um cerco.
// Na mão + segurando o botão de atacar: aparece a barricada "fantasma" na frente do personagem; o dedo no direcional escolhe pra que lado
// ela fica, só em 2 direções (as das ruas e prédios), sempre reta. Verde = dá pra colocar; vermelha = não (em cima de outra, de parede, de zumbi).
// Uma nunca fica em cima da outra, mas pode encostar: perto de outra na mesma direção, ela encaixa ponta com ponta sozinha. Soltou: coloca.
// Zumbi não passa; com ela entre ele e o jogador, ele bate nela até quebrar (BARREIRA.vida golpes). A bala passa por cima (baixo).
// Desenho: assets/objetos/barricada (ferramentas/recortar_barricada.py), 4 quadros: inteira, um pouco quebrada, bem quebrada, destroços
// (vai trocando conforme apanha; quebrou: os destroços ficam BARREIRA.restos s e somem). A outra direção é o mesmo desenho espelhado.
// Usa raf, inv, ARMAS, solidos, zumbis, telaDe, ctx, C, EX, EY, EZ, mira (granada.js), dentroDeSolido (poderes.js)...
'use strict';

const BARREIRA = {
  comp: 1.4,         // m de comprimento (ponta a ponta). Carlos 15/12: reforçada com ferro, um pouco maior
  prof: 0.4,         // m de espessura (o que bloqueia)
  dist: 1.4,         // m do personagem até o meio dela
  encaixe: 0.5,      // m: ponta a até isso da ponta de outra (mesma direção, mesma linha) -> encaixa encostada
  vida: 10,          // golpes de zumbi pra quebrar, qualquer zumbi (Carlos 15/12)
  conserto: 2,       // s martelando pra consertar uma etapa (Carlos 15/12)
  restos: 20,        // s que os destroços ficam no chão depois de quebrar (Carlos 15/12)
  some: 1.5,         // s sumindo devagar no fim
  explosao: 5,       // golpes que a explosão do Roberto conta, no raio dela (Carlos 16/12)
};
let barreiras = 0;           // quantas o jogador tem
const muros = [];            // colocadas: { x, y, eixo: 'x' | 'y', vida, solido }
let FOLMURO = null;
const carregarBarreira = async () => { try { const [spr, img] = await Promise.all([buscar('assets/objetos/barricada.json', 'json'), carregar(`assets/objetos/barricada.${EXT_DESENHO}`)]); FOLMURO = { spr, img, pronto: {} }; } catch (e) {} };

// caixa no chão [x0, x1, y0, y1] de uma barricada no meio (x, y) ao longo do eixo
const caixaDoMuro = (x, y, eixo) => { const a = BARREIRA.comp / 2, b = BARREIRA.prof / 2; return eixo === 'x' ? [x - a, x + a, y - b, y + b] : [x - b, x + b, y - a, y + a]; };
const sobrepoeCaixa = (p, q, folga = 0.01) => p[0] < q[1] - folga && p[1] > q[0] + folga && p[2] < q[3] - folga && p[3] > q[2] + folga;

// mirando (granada.js: atualizarMira): o dedo aponta (fx, fy); a barricada fica na frente, atravessada, numa das 2 direções
function posicionarBarreira(M) {
  const ax = Math.abs(M.fx) >= Math.abs(M.fy), eixo = ax ? 'y' : 'x';   // apontou mais pra x: a parede corre em y (atravessada na frente)
  let x = raf.x + (ax ? Math.sign(M.fx) * BARREIRA.dist : 0), y = raf.y + (ax ? 0 : Math.sign(M.fy) * BARREIRA.dist);
  if (eixo === 'x') x = raf.x; else y = raf.y;
  // encaixe: perto da ponta de outra na mesma direção e na mesma linha -> encosta ponta com ponta, na ponta livre mais perto
  let melhor = null;
  for (const m of muros) {
    if (m.eixo !== eixo) continue;
    const tr = eixo === 'x' ? y - m.y : x - m.x; if (Math.abs(tr) > BARREIRA.prof + 0.25) continue;
    for (const s of [-1, 1]) {
      const cx = eixo === 'x' ? m.x + s * BARREIRA.comp : m.x, cy = eixo === 'x' ? m.y : m.y + s * BARREIRA.comp, d = Math.hypot(cx - x, cy - y);
      if (d < BARREIRA.comp * 0.5 + BARREIRA.encaixe && (!melhor || d < melhor[2]) && cabeBarreira(cx, cy, eixo)) melhor = [cx, cy, d];
    }
  }
  if (melhor) [x, y] = melhor;
  M.bx = x; M.by = y; M.eixo = eixo; M.ok = cabeBarreira(x, y, eixo);
}
// dá pra colocar aqui? não em cima de outra (encostar pode), nem dentro de parede/móvel, nem em cima de zumbi ou do personagem
function cabeBarreira(x, y, eixo) {
  const c = caixaDoMuro(x, y, eixo);
  if (muros.some(m => sobrepoeCaixa(c, caixaDoMuro(m.x, m.y, m.eixo)))) return false;
  for (const s of solidos) {
    if (s.muro) continue;
    if (s.caixa && sobrepoeCaixa(c, s.caixa, 0)) return false;
    if (s.ponto) { const nx = Math.max(c[0], Math.min(s.ponto[0], c[1])), ny = Math.max(c[2], Math.min(s.ponto[1], c[3])); if (Math.hypot(nx - s.ponto[0], ny - s.ponto[1]) < s.ponto[2]) return false; }
  }
  const perto = (p, r) => { const nx = Math.max(c[0], Math.min(p.x, c[1])), ny = Math.max(c[2], Math.min(p.y, c[3])); return Math.hypot(nx - p.x, ny - p.y) < r; };
  if (perto(raf, CFG.raio)) return false;
  return !zumbis.some(z => z.estado !== 'morto' && perto(z, ZCFG.raio));
}
// soltou o botão (granada.js: soltarMira): coloca
function colocarBarreira(M) {
  if (barreiras <= 0 || !M.eixo || !M.ok) return;
  const m = { id: novoId(), x: M.bx, y: M.by, eixo: M.eixo, vida: BARREIRA.vida }; m.solido = { caixa: caixaDoMuro(m.x, m.y, m.eixo), baixo: true, muro: m };
  muros.push(m); solidos.push(m.solido); avisarMundo({ t: 'M', id: m.id, x: m.x, y: m.y, eixo: m.eixo });   // a mesma pra todos
  for (const z of zumbis) if (z.estado !== 'morto') resolver(z, ZCFG.raio);
  tocarSom('chute', 0.7, m, 0.7); tremor = Math.max(tremor, 0.08);
  barreiras--; mostrarMunicao();
  if (barreiras <= 0) { const i = inv.indexOf('barricada'); if (i >= 0) inv[i] = null; if (raf.naMao === 'barricada') raf.naMao = null; desenharMochila(); }
}
function ganharBarreiras(n) {
  barreiras += n; mostrarMunicao();
  porNaMochila('barricada');
}
// zumbi andando atrás do jogador: tem barricada colada nele e no caminho? (zumbis.js) -> ele para e bate nela
function muroNoCaminho(z) {
  for (const m of muros) {
    const c = m.solido.caixa, nx = Math.max(c[0], Math.min(z.x, c[1])), ny = Math.max(c[2], Math.min(z.y, c[3]));
    if (Math.hypot(nx - z.x, ny - z.y) > ZCFG.raio + 0.12) continue;
    // o jogador está do outro lado da barricada?
    const lado = p => m.eixo === 'x' ? Math.sign(p.y - m.y) : Math.sign(p.x - m.x);
    if (lado(z) !== lado(raf)) return m;
  }
  return null;
}
// golpe do zumbi na barricada (zumbis.js, no meio do 'bate'): quebrou -> some
function baterNoMuro(m, z) {
  if (!muros.includes(m)) return;
  m.vida -= 1; m.treme = 0.25; mudouMuro(m);   // qualquer zumbi: 1 golpe (multiplayer: só o anfitrião, e avisa)
  tocarSom('chute', 0.6, m, 0.6);
  if (m.vida <= 0) quebrarMuro(m);
}
function quebrarMuro(m) {
  const i = muros.indexOf(m); if (i < 0) return; muros.splice(i, 1);
  const j = solidos.indexOf(m.solido); if (j >= 0) solidos.splice(j, 1);
  m.caindo = 0; caindoMuros.push(m);   // destroços no chão, depois somem (desenharMuro)
  tocarSom('cano', 1, m, 0.6); tocarSom('chute', 1, m, 0.5); tremor = Math.max(tremor, 0.15);
}
const caindoMuros = [];   // quebradas: destroços no chão por BARREIRA.restos s, depois somem
function atualizarMuros(dt) {
  for (const m of [...muros]) {
    if (m.treme > 0) m.treme -= dt;
  }
  for (let i = caindoMuros.length - 1; i >= 0; i--) if ((caindoMuros[i].caindo += dt) > BARREIRA.restos + BARREIRA.some) caindoMuros.splice(i, 1);
}

// desenho: a imagem grande já reduzida uma vez pro tamanho da tela (normal e espelhada), não a cada quadro (regra 4)
function imagemDoMuro(espelho, q) {
  // tamanho: a parede de ponta a ponta = BARREIRA.comp na tela; o desenho sobe menos que a câmera do jogo, então inclina (os postes continuam em pé)
  // pra uma encostar na outra sem degrau
  const F = FOLMURO, V = EX, k = BARREIRA.comp * Math.abs(V[0]) / F.spr.comprimento, sobe = Math.abs(V[1] / V[0]) - F.spr.subida, chave = (espelho ? 'e' : 'n') + q + k.toFixed(4);
  if (!F.pronto[chave]) {
    const w = Math.ceil(F.spr.quadro[0] * k), h0 = Math.ceil(F.spr.quadro[1] * k), extra = Math.ceil(sobe * w), cv = document.createElement('canvas'); cv.width = w; cv.height = h0 + extra;
    const g = cv.getContext('2d'); g.imageSmoothingQuality = 'high';
    g.setTransform(espelho ? -1 : 1, -sobe, 0, 1, espelho ? w : 0, extra);   // x da imagem (antes de espelhar) sobe 'sobe' por px
    g.drawImage(F.img, q * F.spr.quadro[0], 0, F.spr.quadro[0], F.spr.quadro[1], 0, 0, w, h0);
    const xs = F.spr.pe[0] * k, px = espelho ? w - xs : xs, py = F.spr.pe[1] * k + extra - sobe * xs;
    F.pronto[chave] = { cv, pe: [px, py] };
  }
  return F.pronto[chave];
}
// qual quadro: inteira até perder 1/3 da vida, depois um pouco quebrada, bem quebrada; quebrou = destroços
// etapas: inteira, um pouco quebrada, bem quebrada (quadros 0, 1, 2); topo[i] = a vida mais alta da etapa i (10, 7, 3 golpes que faltam)
const topoEtapa = i => Math.round(BARREIRA.vida * (3 - i) / 3);
const quadroDoMuro = m => { if (!FOLMURO || (FOLMURO.spr.quadros || 1) < 4) return 0; if (m.caindo !== undefined) return 3; const v = m.vida ?? BARREIRA.vida; return v > topoEtapa(1) ? 0 : v > topoEtapa(2) ? 1 : 2; };
// consertar (jogo.js, igual às tábuas da cerca): segurando o botão colado numa barricada que apanhou, a cada BARREIRA.conserto s volta uma etapa
function muroPraConsertar() {
  if (zumbiMaisPerto(1.5)) return null;   // zumbi em cima: o botão bate em vez de martelar
  for (const m of muros) {
    if (m.vida >= BARREIRA.vida) continue;
    const c = m.solido.caixa, nx = Math.max(c[0], Math.min(raf.x, c[1])), ny = Math.max(c[2], Math.min(raf.y, c[3]));
    if (Math.hypot(nx - raf.x, ny - raf.y) > CFG.raio + 0.45) continue;
    // de frente pra ela: a linha da folha martelando (baixo, direita, cima, esquerda), igual à cerca
    const n = m.eixo === 'x' ? [0, Math.sign(m.y - raf.y) || 1] : [Math.sign(m.x - raf.x) || 1, 0], an = Math.atan2(n[0] * EX[1] + n[1] * EY[1], n[0] * EX[0] + n[1] * EY[0]);
    m.linha = [1, 0, 3, 2][((Math.round(an / (Math.PI / 2)) % 4) + 4) % 4];
    return m;
  }
  return null;
}
function consertarMuro(m) {
  const q = quadroDoMuro(m); m.vida = q > 0 ? topoEtapa(q - 1) : BARREIRA.vida; mudouMuro(m);
  popups.push({ x: m.x, y: m.y, txt: 'consertada', t: 0, cor: '#7dff8a' });
}
// o desenho mostra a parede indo de baixo-esquerda pra cima-direita; o eixo do mundo que aparece assim na tela fica sem espelhar
const espelhoDoEixo = eixo => { const v = eixo === 'x' ? EX : EY; return !(v[0] * v[1] < 0); };
function desenharMuro(m, alfa, cor) {
  if (!FOLMURO) return;
  const I = imagemDoMuro(espelhoDoEixo(m.eixo), quadroDoMuro(m)), [x, y] = telaDe(m.x, m.y), tx = m.treme > 0 ? Math.sin(m.treme * 80) * 2 : 0;
  const quebrada = m.caindo !== undefined;
  ctx.globalAlpha = (alfa ?? 1) * (quebrada ? Math.min(1, (BARREIRA.restos + BARREIRA.some - m.caindo) / BARREIRA.some) : 1);
  ctx.drawImage(I.cv, x - I.pe[0] + tx, y - I.pe[1]);
  ctx.globalAlpha = 1;
  if (!quebrada && !cor) barraDeVida(x, y - I.pe[1] - 3, m.vida / BARREIRA.vida);
  if (cor) {   // fantasma da mira: pinta por cima de verde ou vermelho
    ctx.save(); ctx.globalAlpha = 0.35; ctx.fillStyle = cor; const c = caixaDoMuro(m.x, m.y, m.eixo), p = [[c[0], c[2]], [c[1], c[2]], [c[1], c[3]], [c[0], c[3]]].map(([a, b]) => telaDe(a, b));
    ctx.globalCompositeOperation = 'source-over'; ctx.beginPath(); p.forEach(([a, b], i) => i ? ctx.lineTo(a, b) : ctx.moveTo(a, b)); ctx.closePath(); ctx.fill(); ctx.restore();
  }
}
// barrinha de vida (Carlos 16/12), aqui e na metralhadora: pequena, verde cheia, vai ficando vermelha conforme apanha
function barraDeVida(x, y, f) {
  f = Math.max(0, Math.min(1, f)); const w = 22, h = 3;
  ctx.fillStyle = 'rgba(0,0,0,0.65)'; ctx.fillRect(x - w / 2 - 1, y - h - 1, w + 2, h + 2);
  ctx.fillStyle = `hsl(${Math.round(120 * f)},85%,48%)`; ctx.fillRect(x - w / 2, y - h, w * f, h);
}
// o fantasma da mira, por cima do chão (jogo.js)
function desenharMiraMuro() {
  if (!mira || !mira.barreira || !mira.eixo) return;
  desenharMuro({ x: mira.bx, y: mira.by, eixo: mira.eixo }, 0.55, mira.ok ? '#7dff6a' : '#ff4a3a');
}
// ordem de desenho: quem está na frente da parede (lado da câmera) passa por cima dela (jogo.js)
const frenteDoMuro = (m, p) => m.eixo === 'x' ? p.y > m.y : p.x < m.x;
const chaveDoMuro = m => m.y - m.x;
// explosão do Roberto (poderes.js): conta BARREIRA.explosao golpes nas que estão no raio
function quebrarMurosPerto(x, y, r) { if (ehConvidado()) return; for (const m of [...muros]) if (Math.hypot(m.x - x, m.y - y) < r + BARREIRA.comp / 2) { m.vida -= BARREIRA.explosao; m.treme = 0.25; mudouMuro(m); if (m.vida <= 0) quebrarMuro(m); } }   // multiplayer: quem quebra é o anfitrião
// jogo salvo (salvar.js): tira as de agora e põe as guardadas
function restaurarMuros(lista) {
  for (const m of muros) { const j = solidos.indexOf(m.solido); if (j >= 0) solidos.splice(j, 1); }
  muros.length = caindoMuros.length = 0;
  for (const g of lista) { const m = { ...g }; m.solido = { caixa: caixaDoMuro(m.x, m.y, m.eixo), baixo: true, muro: m }; muros.push(m); solidos.push(m.solido); }
}
