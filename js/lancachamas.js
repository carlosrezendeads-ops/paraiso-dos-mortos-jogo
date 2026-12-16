// Paraíso dos Mortos — LANÇA-CHAMAS (Carlos 16/12): a melhor arma do jogo.
// Segurou o botão de atacar: jato de fogo LONGO e forte pra frente (dá pra andar atirando; parado, vira sozinho pro zumbi mais perto).
// Gasta COMBUSTÍVEL (munição dele, armas.js balas.lanca) enquanto sai fogo. Zumbi dentro do fogo esquenta e, passado o tempo dele,
// pega fogo e morre queimando: queima um tempo se debatendo, fica preto, cai e vira um monte de cinza bem preta (zumbi-TIPO-queimando).
// O chefão não queima inteiro: leva dano enquanto estiver no fogo. O fogo não atravessa parede.
// Desenhos: assets/objetos/fogo-jato (6 quadros, fundo preto, somado por cima) e as folhas 'andando-lanca' etc. de cada personagem.
'use strict';

const LANCA = {
  gasta: 1,            // gás por segundo de fogo: o tanque (ARMAS.lanca.municao) dá 30 s de fogo sem parar; soltou o botão, para de gastar (Carlos 16/12)
  largura: 0.75,       // m: meio-largura do jato que pega zumbi (no fim; no começo é mais fino)
  queima: { gordo: 1.5, outro: 0.5 },   // s de fogo até morrer: Roberto 1,5 s, os outros meio segundo (Carlos 16/12)
  sorte: 0.15, maximo: 2,   // roleta da Cacau Show: caiu no lança-chamas, só vale com essa sorte (~2% por giro), e no máximo 2 por jogo (Carlos: muita sorte, 1 ou 2 no jogo)
  chefe: 0.25,         // s entre um dano e outro no chefão
  acende: 0.12, apaga: 0.15,   // s do jato crescendo e sumindo
  fps: 18,             // quadros do fogo por segundo
  cinzas: 120,         // s que as cinzas ficam no chão até começarem a sumir (Carlos 16/12: uns 2 minutos)
  // morte queimada: quadros 0-2 (queimando) se repetem até 'cai'; depois 3 (de joelhos), 4 (preto no chão), 5 (desmanchando), 6 e 7 (cinzas)
  morte: { troca: 0.22, cai: 2.2, tempos: [2.2, 2.7, 3.5, 4.1, 5.6] },
};
const fogo = { ligado: false, forca: 0, t: 0, alcance: 0, chefe: 0 };
const sorteLanca = { saiu: 0 };   // quantos lança-chamas a roleta já deu neste jogo (salvo)
// a roleta parou no lança-chamas: vale? (se não, ela para no item seguinte)
const lancaVale = () => sorteLanca.saiu < LANCA.maximo && Math.random() < LANCA.sorte;
let FOGO = null;
const carregarFogo = async () => { try { const [spr, img] = await Promise.all([buscar('assets/objetos/fogo-jato.json', 'json'), carregar(`assets/objetos/fogo-jato.${EXT_DESENHO}`)]); FOGO = { spr, img }; } catch (e) {} };

// a cada quadro (jogo.js): liga enquanto o botão estiver apertado com o lança-chamas na mão
function atualizarFogo(dt, apertado) {
  const A = armaNaMao(), quer = apertado && A.chama && !raf.morto && !raf.chute && !raf.comendo;
  if (quer && balas.lanca <= 0 && !fogo.ligado && !fogo.avisou) { semMunicao(A); fogo.avisou = true; }
  if (!apertado) fogo.avisou = false;
  fogo.ligado = quer && balas.lanca > 0;
  fogo.forca = Math.max(0, Math.min(1, fogo.forca + (fogo.ligado ? dt / LANCA.acende : -dt / LANCA.apaga)));
  somFogo(fogo.forca);   // ronco do fogo (sons.js)
  if (!fogo.forca) return;
  fogo.t += dt;
  if (fogo.ligado) {
    balas.lanca = Math.max(0, balas.lanca - LANCA.gasta * dt); mostrarMunicao();
    if (!raf.andando) virarPro(zumbiMaisPerto(A.alcance));   // parado: o bico procura o zumbi mais perto
    raf.guarda = CFG.guarda;
  }
  // até onde vai: o alcance, ou até a primeira parede
  const [fx, fy] = frenteDoRafael(); let L = A.alcance * fogo.forca;
  if (!linhaLivre(raf.x, raf.y, raf.x + fx * L, raf.y + fy * L)) { let a = 0, b = L; for (let i = 0; i < 6; i++) { const m = (a + b) / 2; if (linhaLivre(raf.x, raf.y, raf.x + fx * m, raf.y + fy * m)) a = m; else b = m; } L = a; }
  fogo.alcance = L;
  if (!fogo.ligado) return;
  fogo.chefe -= dt;
  for (const z of zumbis) {
    if (!apanhavel(z)) continue;
    const dx = z.x - raf.x, dy = z.y - raf.y, ao = dx * fx + dy * fy, lado = Math.abs(dx * fy - dy * fx);
    if (ao < 0 || ao > L + ZCFG.raio || lado > LANCA.largura * (0.4 + 0.6 * ao / A.alcance) + ZCFG.raio) { z.calor = Math.max(0, (z.calor || 0) - dt); continue; }
    if (ZTIPOS[z.tipo].chefe) { if (fogo.chefe <= 0) queimarChefe(z, A); continue; }
    z.calor = (z.calor || 0) + dt;
    if (z.calor >= (LANCA.queima[z.tipo] || LANCA.queima.outro)) queimarZumbi(z);
  }
  if (fogo.chefe <= 0) fogo.chefe = LANCA.chefe;
}

// pegou fogo: morre na hora (paga e conta como morte) e passa a queimar no lugar
function queimarZumbi(z) {
  if (z.correndo) return explodir(z, Math.hypot(z.x - raf.x, z.y - raf.y));   // Roberto correndo: estoura na hora (igual às outras armas)
  pagarGolpe(z, CFG.moedasFogo); morrerZumbi(z); z.queimado = true; z.caindo = false; tocarSom('zmorte', 1, z, 0.85);   // o gordo queimado não explode: só queima (assumido)
}
// chefão no fogo: tira danoChefe a cada LANCA.chefe s (na régua da vida dele, igual às outras armas)
function queimarChefe(z, A) {
  const T = ZTIPOS[z.tipo]; if (z.estado === 'acordando') z.estado = 'cacando';
  z.dano += A.danoChefe / (T.vida * CFG.vida); z.brilho = CHEFE.brilho; z.ladoBrilho = Math.random() - 0.5;
  if (z.dano > 0.999) morrerZumbi(z); else tocarSom('zdor', 0.5, z);
}
// quadro da morte queimada pelo tempo
function quadroQueimado(t) {
  const M = LANCA.morte; if (t < M.cai) return Math.floor(t / M.troca) % 3;
  const k = M.tempos.findIndex(x => t < x); return k < 0 ? 7 : 2 + k;
}

// o jato: da boca da arma pra frente, girado na direção dele na tela; somado por cima (o preto da imagem some)
function desenharFogo() {
  if (!FOGO || !fogo.forca || fogo.alcance < 0.2) return;
  const A = ARMAS.lanca, S = FOGO.spr, [fx, fy] = frenteDoRafael(), [bx, by, bz] = bocaDaArma(A), costas = raf.dir >= 3;   // de costas: o bico fica atrás do corpo, o fogo nasce depois da cabeça
  const cheio = A.alcance * fogo.forca, ini = costas ? 0.55 : 0, [x0, y0] = telaDe(bx + fx * ini, by + fy * ini, bz), [x1, y1] = telaDe(bx + fx * cheio, by + fy * cheio, bz);
  const comp = Math.hypot(x1 - x0, y1 - y0); if (comp < 4) return;
  const corte = Math.min(1, (fogo.alcance - ini) / (cheio - ini));   // parede no caminho: o jato acaba nela (corta, não encolhe)
  const q = Math.floor(fogo.t * LANCA.fps) % S.linhas, kx = comp / S.comprimento, ky = 2.1 * C.px_por_metro / S.quadro[1];   // jato bem grosso (Carlos: muito forte)
  ctx.save(); ctx.globalCompositeOperation = 'lighter'; ctx.globalAlpha = fogo.forca;
  ctx.translate(x0, y0); ctx.rotate(Math.atan2(y1 - y0, x1 - x0)); ctx.scale(kx, ky * (0.85 + 0.15 * fogo.forca));
  ctx.drawImage(FOGO.img, 0, q * S.quadro[1], S.quadro[0] * corte, S.quadro[1], -S.boca[0], -S.boca[1], S.quadro[0] * corte, S.quadro[1]);
  ctx.restore();
}
