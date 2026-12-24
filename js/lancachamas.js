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
  queima: { gordo: 1.0, outro: 0.3 },   // s de fogo até morrer (Carlos 21/12: mais rápido; era Roberto 1,5 s e os outros 0,5 s)
  cone: 0.924,         // Carlos 21/12: só tem 8 poses; o jato vira até 22,5° (cos 22,5° = 0,924) pro zumbi mais perto entre uma direção e outra
  abre: 0.45,          // Carlos 21/12: o jato pega também quem está entre uma direção e outra (8 poses: cada uma cobre 45°, ±22,5° = tan 0,41)
  sorte: 0.15, maximo: 2,   // roleta da Cacau Show: caiu no lança-chamas, só vale com essa sorte (~2% por giro), e no máximo 2 por jogo (Carlos: muita sorte, 1 ou 2 no jogo)
  chefe: 0.25,         // s entre um dano e outro no chefão
  acende: 0.06, apaga: 0.05,   // s do jato crescendo e sumindo (Carlos: as trocas têm que ser muito rápidas)
  fps: 24,             // quadros do fogo por segundo (12 quadros trocando rápido: Carlos quer o fogo em movimento)
  adiante: 0.15,       // m: o fogo nasce um pouco à frente do bico (Carlos 16/12)
  // onde fica o bico no desenho, em px da tela (zoom 1), a partir do ponto calculado (ARMAS.lanca.boca), por direção do mundo: medido nas folhas (16/12)
  bico: { '1,0': [-16, 4], '1,1': [-2.4, -9.2], '0,1': [-6.8, -7.2], '-1,1': [0, -20], '-1,0': [-4, 0], '-1,-1': [-5.2, -8], '0,-1': [6.4, -3.6], '1,-1': [0, 0] },
  grossura: 2.1,       // m: altura da imagem do jato (bem grosso: Carlos, muito forte)
  pedaco: 0.6,         // m de cada pedaço do jato na fila de desenho
  estouro: 1.6,        // m: altura do estouro de fogo na boca
  cinzas: 120,         // s que as cinzas ficam no chão até começarem a sumir (Carlos 16/12: uns 2 minutos)
  // morte queimada: quadros 0-2 (queimando) se repetem até 'cai'; depois 3 (de joelhos), 4 (preto no chão), 5 (desmanchando), 6 e 7 (cinzas)
  morte: { troca: 0.22, cai: 2.2, tempos: [2.2, 2.7, 3.5, 4.1, 5.6] },
};
const fogo = { ligado: false, forca: 0, t: 0, alcance: 0, chefe: 0 };
const sorteLanca = { saiu: 0 };   // quantos lança-chamas a roleta já deu neste jogo (salvo)
// a roleta parou no lança-chamas: vale? (se não, ela para no item seguinte)
const lancaVale = () => sorteLanca.saiu < LANCA.maximo && Math.random() < LANCA.sorte;
let FOGO = null;
const carregarFogo = async () => {
  const folha = async n => { const [spr, img] = await Promise.all([buscar(`assets/objetos/${n}.json`, 'json'), carregar(`assets/objetos/${n}.${EXT_DESENHO}`)]); return { spr, img }; };
  try { const [jato, boca] = await Promise.all([folha('fogo-jato'), folha('fogo-boca').catch(() => null)]); FOGO = { ...jato, boca }; } catch (e) {}
};

// a cada quadro (jogo.js): liga enquanto o botão estiver apertado com o lança-chamas na mão
function atualizarFogo(dt, apertado) {
  const A = armaNaMao(), quer = apertado && A.chama && !raf.morto && !raf.chute && !raf.comendo;
  if (quer && balas.lanca <= 0 && !fogo.ligado && !fogo.avisou) { semMunicao(A); fogo.avisou = true; }
  if (!apertado) fogo.avisou = false;
  fogo.ligado = quer && balas.lanca > 0;
  fogo.forca = Math.max(0, Math.min(1, fogo.forca + (fogo.ligado ? dt / LANCA.acende : -dt / LANCA.apaga)));
  somFogo(Math.max(fogo.forca, fogoDosAmigos()));   // ronco do fogo (sons.js), o meu ou o de um amigo perto
  if (!fogo.forca) { fogo.mira = null; return; }
  fogo.t += dt;
  if (fogo.ligado) {
    const antes = Math.ceil(100 * balas.lanca / A.municao); balas.lanca = Math.max(0, balas.lanca - LANCA.gasta * dt);
    if (Math.ceil(100 * balas.lanca / A.municao) !== antes) desenharMochila();   // a barrinha do gás desce (de 1 em 1%)
    if (!raf.andando) virarPro(zumbiMaisPerto(A.alcance));   // parado: o bico procura o zumbi mais perto
    raf.guarda = CFG.guarda;
  }
  // até onde vai: o alcance, ou até a primeira parede
  const [mx, my] = miraDoFogo(), k = fogo.mira ? Math.min(1, dt * 15) : 1, ax = fogo.mira ? fogo.mira[0] + (mx - fogo.mira[0]) * k : mx, ay = fogo.mira ? fogo.mira[1] + (my - fogo.mira[1]) * k : my, am = Math.hypot(ax, ay) || 1;
  fogo.mira = [ax / am, ay / am];   // vira suave (não pula de um zumbi pro outro)
  const [fx, fy] = fogo.mira; let L = A.alcance * fogo.forca;
  if (!linhaLivre(raf.x, raf.y, raf.x + fx * L, raf.y + fy * L)) { let a = 0, b = L; for (let i = 0; i < 6; i++) { const m = (a + b) / 2; if (linhaLivre(raf.x, raf.y, raf.x + fx * m, raf.y + fy * m)) a = m; else b = m; } L = a; }
  fogo.alcance = L;
  if (!fogo.ligado) return;
  fogo.chefe -= dt;
  for (const z of zumbis) {
    if (!apanhavel(z)) continue;
    const dx = z.x - raf.x, dy = z.y - raf.y, ao = dx * fx + dy * fy, lado = Math.abs(dx * fy - dy * fx);
    const alc = A.alcance * fogo.forca;   // Carlos 19/12: o alcance desenhado para na cerca, mas o fogo pega quem está grudado nela (arrancando tábua), como o tiro
    if (ao < 0 || ao > (ao <= L + ZCFG.raio ? L + ZCFG.raio : linhaLivre(raf.x, raf.y, z.x, z.y) ? alc + ZCFG.raio : -1) || lado > Math.max(LANCA.largura * (0.4 + 0.6 * ao / A.alcance), ao * LANCA.abre) + ZCFG.raio) { z.calor = Math.max(0, (z.calor || 0) - dt); continue; }
    if (ZTIPOS[z.tipo].chefe) { if (fogo.chefe <= 0) queimarChefe(z, A); continue; }
    if (surtando(z)) { queimarZumbi(z); continue; }   // Roberto surtado: pegou o fogo, morre na hora (Carlos 17/12)
    z.calor = (z.calor || 0) + dt;
    if (z.calor >= (LANCA.queima[z.tipo] || LANCA.queima.outro)) queimarZumbi(z);
  }
  if (fogo.chefe <= 0) fogo.chefe = LANCA.chefe;
}

// pegou fogo: morre na hora (paga e conta como morte) e passa a queimar no lugar
function queimarZumbi(z) {
  marcarFonte(z, 'Fogo');   // placar (fase.js)
  if (z.correndo) return explodir(z, Math.hypot(z.x - raf.x, z.y - raf.y));   // Roberto correndo: estoura na hora (igual às outras armas)
  pagarGolpe(z, CFG.moedasFogo); creditarMorte(z); morrerZumbi(z); z.queimado = true; z.caindo = false; tocarSom('zmorte', 1, z, 0.85);   // o gordo queimado não explode: só queima (assumido)
}
// chefão no fogo: tira danoChefe a cada LANCA.chefe s (na régua da vida dele, igual às outras armas)
function queimarChefe(z, A) {
  const T = ZTIPOS[z.tipo]; marcarFonte(z, 'Fogo'); if (z.estado === 'acordando') z.estado = 'cacando';
  z.dano += A.danoChefe / (T.vida * CFG.vida); z.brilho = CHEFE.brilho; z.ladoBrilho = Math.random() - 0.5;
  if (z.dano > 0.999) { creditarMorte(z); morrerZumbi(z); } else tocarSom('zdor', 0.5, z);
}
// quadro da morte queimada pelo tempo
function quadroQueimado(t) {
  const M = LANCA.morte; if (t < M.cai) return Math.floor(t / M.troca) % 3;
  const k = M.tempos.findIndex(x => t < x); return k < 0 ? 7 : 2 + k;
}

// pra onde o jato vai: a frente da pose (8 direções) ou, se tiver zumbi a até 22,5° dela, direto nele (Carlos 21/12: entre uma direção e outra não acertava)
function miraDoFogo() {
  const [fx, fy] = frenteDoRafael(); let melhor = null, dm = ARMAS.lanca.alcance + ZCFG.raio;
  for (const z of zumbis) {
    if (!apanhavel(z)) continue;
    const dx = z.x - raf.x, dy = z.y - raf.y, d = Math.hypot(dx, dy);
    if (d < 0.05 || d > dm || (dx * fx + dy * fy) / d < LANCA.cone || !linhaLivre(raf.x, raf.y, z.x, z.y)) continue;
    melhor = [dx / d, dy / d]; dm = d;
  }
  return melhor || [fx, fy];
}

// o jato (Carlos 16/12): nasce um pouco À FRENTE do bico (LANCA.adiante) e vai em pedaços de LANCA.pedaco m, cada um na fila de desenho
// (jogo.js) com a profundidade do seu ponto: prédio, poste ou zumbi na frente cobre o fogo, e o fogo cobre o que está atrás dele.
// Somado por cima (o preto da imagem some). Na boca, o estouro de fogo pintado (fogo-boca), no 1º pedaço.
function pedacosDoFogo() {
  fogo.geo = null; fogo.sobGP = fogo.sobPosto = false; if (!FOGO || !fogo.forca || fogo.alcance < 0.2) return [];
  const A = ARMAS.lanca, S = FOGO.spr, [fx, fy] = fogo.mira || frenteDoRafael(), [bx, by, bz] = bocaDaArma(A), costas = raf.dir >= 3;   // de costas: o bico fica atrás do corpo
  const ini = (costas ? 0.55 : 0) + LANCA.adiante, cheio = Math.max(ini + 0.5, A.alcance * fogo.forca), fim = Math.min(cheio, fogo.alcance);
  if (fim <= ini + 0.05) return [];
  const [ox, oy] = LANCA.bico[`${Math.round(fx)},${Math.round(fy)}`] || [0, 0];
  const [x0, y0] = telaDe(bx + fx * ini, by + fy * ini, bz).map((v, i) => v + (i ? oy : ox)), [x1, y1] = telaDe(bx + fx * cheio, by + fy * cheio, bz).map((v, i) => v + (i ? oy : ox)), comp = Math.hypot(x1 - x0, y1 - y0); if (comp < 4) return [];
  const g = fogo.geo = { x0, y0, ang: Math.atan2(y1 - y0, x1 - x0), kx: comp / S.comprimento, ky: LANCA.grossura * C.px_por_metro / S.quadro[1] * (0.85 + 0.15 * fogo.forca),
    q: Math.floor(fogo.t * LANCA.fps) % S.linhas, L: S.comprimento, boca: [bx + fx * ini, by + fy * ini, bz] };
  const n = Math.max(1, Math.ceil((fim - ini) / LANCA.pedaco)), meia = LANCA.grossura * C.px_por_metro, lista = [];
  for (let k = 0; k < n; k++) {
    const d0 = ini + (fim - ini) * k / n, d1 = ini + (fim - ini) * (k + 1) / n, dm = (d0 + d1) / 2;
    const [ax, ay] = telaDe(bx + fx * d0, by + fy * d0, bz), [cx, cy] = telaDe(bx + fx * d1, by + fy * d1, bz);
    const P = { x: bx + fx * dm, y: by + fy * dm }; if (dentroCoberturaGP(P)) fogo.sobGP = true; if (dentroCoberturaPosto(P)) fogo.sobPosto = true;   // fogo embaixo da cobertura: ela fica transparente (jogo.js)
    lista.push({ x: bx + fx * dm, y: by + fy * dm, a: (d0 - ini) / (cheio - ini), b: (d1 - ini) / (cheio - ini), primeiro: k === 0,
      r: [Math.min(ax, cx) - meia, Math.min(ay, cy) - meia, Math.abs(cx - ax) + 2 * meia, Math.abs(cy - ay) + 2 * meia] });
  }
  return lista;
}
function desenharPedacoFogo(p) {
  const F = p.G || fogo, g = F.geo, S = FOGO.spr; if (!g) return;   // G = jato de um amigo (juntos.js)
  ctx.save(); ctx.globalCompositeOperation = 'lighter'; ctx.globalAlpha = F.forca;
  ctx.translate(g.x0, g.y0); ctx.rotate(g.ang); ctx.scale(g.kx, g.ky);
  const sa = p.a * g.L, sb = Math.min(S.quadro[0], p.b * g.L + (p.primeiro ? 0 : 0));
  ctx.drawImage(FOGO.img, S.boca[0] + sa, g.q * S.quadro[1], sb - sa, S.quadro[1], sa, -S.boca[1], sb - sa, S.quadro[1]);
  ctx.restore();
  if (p.primeiro) desenharBocaFogo(F);
}
// estouro de fogo na boca: pintado (assets/objetos/fogo-boca), piscando junto com o jato
function desenharBocaFogo(F = fogo) {
  const g = F.geo, B = FOGO.boca; if (!g || !B) return;
  const S = B.spr, k = LANCA.estouro * C.px_por_metro / S.quadro[1] * (0.7 + 0.3 * F.forca), q = Math.floor(F.t * LANCA.fps) % S.quadros, c = q % S.colunas, l = Math.floor(q / S.colunas);
  ctx.save(); ctx.globalCompositeOperation = 'lighter'; ctx.globalAlpha = F.forca;
  ctx.translate(g.x0, g.y0); ctx.rotate(g.ang); ctx.scale(k, k);
  ctx.drawImage(B.img, c * S.quadro[0], l * S.quadro[1], S.quadro[0], S.quadro[1], -S.boca[0], -S.boca[1], S.quadro[0], S.quadro[1]);
  ctx.restore();
}

// ZUMBI QUEIMANDO (Carlos 24/12): grita bastante enquanto queima; e o personagem que passa EM CIMA dele (perto não) pega fogo e perde vida
// 50% mais rápido que infectado (veneno: EFE.venenoTira a cada EFE.venenoCada s). Só enquanto estiver em cima do fogo.
const QUEIMA = { raio: 0.5, cada: 0.5, mais: 1.5, grito: [0.35, 0.8], arde: 0.4 };   // m; s entre perdas de vida; x o veneno; s entre gritos; s que a chama fica nele depois de sair
const queimando = z => z.queimado && z.estado === 'morto' && z.t < LANCA.morte.tempos[1];   // em pé queimando e caindo, até ficar preto no chão
function atualizarQueimando(dt) {
  let emCima = false;
  for (const z of zumbis) {
    if (!queimando(z)) continue;
    if ((z.gritoT = (z.gritoT ?? 0.1) - dt) <= 0) { z.gritoT = QUEIMA.grito[0] + Math.random() * (QUEIMA.grito[1] - QUEIMA.grito[0]); tocarSom(Math.random() < 0.5 ? 'zdor' : 'zmorte', 0.55 + Math.random() * 0.3, z, 0.8 + Math.random() * 0.5); }
    if (!raf.morto && Math.hypot(raf.x - z.x, raf.y - z.y) < QUEIMA.raio) emCima = true;
  }
  if (emCima) raf.ardendo = QUEIMA.arde; else raf.ardendo = Math.max(0, (raf.ardendo || 0) - dt);
  if (emCima) {
    if ((raf.fogoT = (raf.fogoT || 0) + dt) >= QUEIMA.cada) { raf.fogoT -= QUEIMA.cada; perderVida(EFE.venenoTira / EFE.venenoCada * QUEIMA.mais * QUEIMA.cada); if (Math.random() < 0.5) tocarSom('grito', 0.5); }
  } else raf.fogoT = 0;
}
function desenharPersonagemArdendo() {   // chamas feitas no código subindo pelas pernas (por cima de tudo, somadas)
  if (!(raf.ardendo > 0) || raf.morto) return;
  const [x, y] = telaDe(raf.x, raf.y, 0), px = -EZ[1], t = relogioEfe, a = Math.min(1, raf.ardendo / QUEIMA.arde);
  ctx.save(); ctx.globalCompositeOperation = 'lighter';
  for (let i = 0; i < 5; i++) {
    const fx = x + (i - 2) * px * 0.12, h = px * (0.55 + 0.35 * Math.abs(Math.sin(t * 9 + i * 1.7))), w = px * 0.13;
    const g = ctx.createLinearGradient(fx, y, fx, y - h); g.addColorStop(0, `rgba(255,120,20,${0.75 * a})`); g.addColorStop(0.6, `rgba(255,200,60,${0.5 * a})`); g.addColorStop(1, 'rgba(255,240,150,0)');
    ctx.fillStyle = g; ctx.beginPath(); ctx.moveTo(fx - w, y); ctx.quadraticCurveTo(fx - w, y - h * 0.5, fx + Math.sin(t * 7 + i) * w * 0.6, y - h); ctx.quadraticCurveTo(fx + w, y - h * 0.5, fx + w, y); ctx.closePath(); ctx.fill();
  }
  ctx.restore();
}
