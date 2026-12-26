// Paraíso dos Mortos — GRANADA (Carlos 11/12)
// Arremesso por cima do ombro (folha 'arremessando', mão direita). Ela cai a GRA.distancia m na frente do Rafael (ou na direção do zumbi mais perto),
// QUICA (Carlos 11/12): bate no chão, dá um pulo e mais um pulinho e para. Do 1º toque no chão até explodir: GRA.espera s,
// com o círculo do raio (no ponto onde ela PARA) piscando 2 vezes com o círculo do raio piscando 2 vezes no chão e explode: pega tudo num círculo de GRA.raio m (zumbi e o próprio Rafael).
// MIRA (Carlos 11/12): segurando o botão de atacar aparece o arco pontilhado até onde ela cai (e o círculo do raio, fraquinho); o direcional aponta; soltou, joga.
// EXPLOSÃO (Carlos 11/12): desenho do Codex, 4 quadros (clarão, bola de fogo, ossos e cabeça voando, fumaça e cratera): assets/objetos/explosao-granada (ferramentas/recortar_explosao.py).
// Carlos 17/12: a dos ossos e pedaços de zumbi só onde pegou zumbi; no vazio, a explosão NORMAL (o mesmo desenho sem os pedaços: explosao-granada-normal).
// A quantidade aparece no mesmo lugar da munição (armas.js: mostrarMunicao). Usa raf, inv, ARMAS, telaDe, ctx, C, zumbis, solidos... (jogo.js, zumbis.js, poderes.js, armas.js)
'use strict';

const GRA = {
  distancia: 5,      // m até onde ela cai
  espera: 1,         // s no chão até explodir (Carlos 11/12: 1 s)
  raio: 3,           // m que a explosão pega
  piscadas: 2,       // vezes que o círculo pisca antes de explodir
  voo: 0.55,         // s no ar
  altura: 1.7,       // m: sai da mão nessa altura (agachado: alturaAgachado)
  alturaAgachado: 1.1,
  arco: 1.4,         // m que ela sobe a mais no meio do voo
  solta: 0.55,       // parte do arremesso em que a mão solta (coluna 3 da folha)
  mira: 8,           // m: zumbi acordado até essa distância -> vira pra ele antes de jogar
  tiraRafael: 0.4,   // parte da vida cheia que tira do Rafael se ele estiver dentro do círculo
  tamanho: 0.45,     // m: altura do desenho da granada
  quiques: [[0.8, 0.35, 0.26], [0.3, 0.1, 0.14]],   // depois de cair: [m pra frente, m de altura, s] de cada pulo
  quadros: [0.07, 0.16, 0.26, 0.45],   // s de cada quadro da explosão (o último some aos poucos)
  tamanhoFogo: 0.95, // bola de fogo (2º quadro) = essa parte da largura do círculo
  marca: 6,          // s da marca queimada no chão
};
let granadas = 0;          // quantas o Rafael tem
const bombas = [];         // granadas: { c = caminho, x, y, z, fimX, fimY (onde para), t, pedaco, caiu, parou, espera, gira }
const estouros = [];       // explosões: { x, y, t }
let imgGranada = null, EXPL = null;
const carregarGranada = async () => {
  try { imgGranada = await carregar(`assets/ui/granada.${EXT_DESENHO}`); } catch (e) {}
  const folha = async n => { try { const [spr, img] = await Promise.all([buscar(`assets/objetos/${n}.json`, 'json'), carregar(`assets/objetos/${n}.${EXT_DESENHO}`)]); return { spr, img }; } catch (e) { return null; } };
  const [zumbi, normal] = await Promise.all([folha('explosao-granada'), folha('explosao-granada-normal')]); if (zumbi) EXPL = { zumbi, normal: normal || zumbi };
};
// caminho da granada: o voo até cair (GRA.distancia) e os quiques; parede no caminho encurta (sem quique se bater antes de cair)
const QUIQUE_TOTAL = GRA.quiques.reduce((a, q) => a + q[0], 0);
function caminhoGranada(fx, fy, z0) {
  const total = alcanceLivre(fx, fy, GRA.distancia + QUIQUE_TOTAL), x0 = raf.x + fx * 0.3, y0 = raf.y + fy * 0.3;
  let d = Math.min(GRA.distancia, total), resto = total - d;
  const segs = [{ d0: 0.3, d1: d, z0, alto: GRA.arco, t: GRA.voo }];
  for (const [q, alto, t] of GRA.quiques) { const e = Math.min(q, resto); if (e < 0.05) break; segs.push({ d0: d, d1: d + e, z0: 0, alto, t: t * Math.sqrt(e / q) }); d += e; resto -= e; }
  return { fx, fy, ox: raf.x, oy: raf.y, segs, fim: d, tempo: segs.reduce((a, g) => a + g.t, 0), queda: GRA.voo };
}
// onde ela está no tempo t do caminho: [x, y, z, número do pedaço]
function noCaminho(c, t) {
  for (let i = 0; i < c.segs.length; i++) {
    const g = c.segs[i];
    if (t <= g.t || i === c.segs.length - 1) { const u = Math.min(1, Math.max(0, t / g.t)), d = g.d0 + (g.d1 - g.d0) * u;
      return [c.ox + c.fx * d, c.oy + c.fy * d, g.z0 * (1 - u) + 4 * g.alto * u * (1 - u) + (i ? 0 : 0.08 * u) + 0.08 * (i ? 1 : 0), i]; }
    t -= g.t;
  }
}

// quadro da folha 'arremessando' (p = 0 a 1): segura e puxa o pino, arma o braço, solta, acompanha, volta
const quadroDoArremesso = p => p < 0.3 ? 0 : p < GRA.solta ? 1 : p < 0.75 ? 2 : p < 0.9 ? 3 : 4;

let mira = null;           // segurando o botão: { fx, fy, cam (caminho), manual, leque }. leque = calibre 12 (armas.js): mira em funil e solta = atira
const miraDe = A => A.granada ? granadas > 0 : A.torre ? metralhadoras > 0 : !!A.leque;   // torre: metralhadora.js (a barricada tem o jeito dela: barricada.js OBRA)
function comecarMira() { if (!miraDe(armaNaMao()) || raf.soco || mira) return; mira = { manual: false, leque: !!armaNaMao().leque, torre: !!armaNaMao().torre }; atualizarMira(0, 0); }
// até onde ela vai na direção (fx, fy): GRA.distancia, ou cai antes se tiver parede no caminho
function alcanceLivre(fx, fy, max = GRA.distancia) {
  for (let s = 0.25; s <= max; s += 0.25) if (dentroDeSolido(raf.x + fx * s, raf.y + fy * s)) return Math.max(0.5, s - 0.3);
  return max;
}
// a cada quadro mirando (jogo.js): direcional aponta; sem mexer, mira no zumbi mais perto (até GRA.mira m); ele fica plantado
function atualizarMira(ex, ey) {
  if (!mira) return;
  if (raf.morto || raf.soco || !miraDe(armaNaMao()) || mira.leque !== !!armaNaMao().leque || mira.torre !== !!armaNaMao().torre) { mira = null; return; }
  let fx, fy;
  if (ex || ey) { [fx, fy] = mundoDaDirecaoTela(ex, ey); escolherDirecao(ex, ey); mira.manual = true; }
  else if (!mira.manual && !mira.torre) { const z = zumbiMaisPerto(mira.leque ? armaNaMao().alcance : GRA.mira); if (z) { fx = z.x - raf.x; fy = z.y - raf.y; virarPro(z); } }
  if (fx === undefined) [fx, fy] = mira.fx !== undefined ? [mira.fx, mira.fy] : frenteDoRafael();
  const d = Math.hypot(fx, fy) || 1; mira.fx = fx / d; mira.fy = fy / d; if (mira.torre) posicionarTorre(mira); else if (!mira.leque) mira.cam = caminhoGranada(mira.fx, mira.fy, raf.agachado ? GRA.alturaAgachado : GRA.altura);
  raf.guarda = CFG.guarda;   // pose: segurando a granada (coluna 1 da folha)
}
function soltarMira() { if (!mira) return; const M = mira; mira = null; if (!pausado()) M.leque ? atirarLeque(armaNaMao(), M.fx, M.fy) : M.torre ? colocarTorre(M) : arremessar(M); }
function arremessar(M) {
  if (granadas <= 0 || raf.soco) return;
  raf.soco = { t: ARMAS.granada.tempo * 0.3, arma: ARMAS.granada, granada: true,   // já vem com o braço armado (pose da mira)
    fx: M.fx, fy: M.fy };
}
// chamado a cada quadro enquanto ele arremessa (jogo.js): na hora certa a granada sai da mão
function soltarGranada(antes, agora, T) {
  if (antes >= T * GRA.solta || agora < T * GRA.solta) return;
  const S = raf.soco, c = caminhoGranada(S.fx, S.fy, raf.agachado ? GRA.alturaAgachado : GRA.altura);   // a direção que estava na mira
  const [x, y, z] = noCaminho(c, 0), [fimX, fimY] = noCaminho(c, c.tempo);
  bombas.push({ c, x, y, z, fimX, fimY, t: 0, pedaco: 0, caiu: false, parou: false, espera: 0, gira: 0, lado: telaDe(S.fx, S.fy)[0] < telaDe(0, 0)[0] ? -1 : 1 });
  tocarSom('vento', 0.8, null, 0.8); avisarMundo({ t: 'G', c, lado: bombas[bombas.length - 1].lado });   // os amigos veem ela voar
  granadas--; mostrarMunicao();
  if (granadas <= 0) S.acabou = true;   // a última: no fim do arremesso a mão fica vazia
}
// acabou o arremesso (jogo.js): se não sobrou nenhuma, tira do inventário
function fimDoArremesso(S) {
  if (!S.acabou) return;
  const i = inv.indexOf('granada'); if (i >= 0) inv[i] = null;
  if (raf.naMao === 'granada') raf.naMao = null;
  desenharMochila();
}

function atualizarGranadas(dt) {
  for (let i = bombas.length - 1; i >= 0; i--) {
    const b = bombas[i];
    b.t += dt;
    if (!b.parou) {
      const p = b.pedaco; [b.x, b.y, b.z, b.pedaco] = noCaminho(b.c, b.t); b.gira += b.lado * (b.pedaco ? 9 : 14) * dt;
      if (b.pedaco !== p || b.t >= b.c.tempo) {   // bateu no chão: toc (cada quique mais fraco)
        tocarSom('chute', 0.35 / (1 + p), b, 1.6 + 0.2 * p);
        if (!b.caiu) { b.caiu = true; fazerBarulho(b.x, b.y, ZCFG.barulho.andar); }
      }
      if (b.t >= b.c.tempo) b.parou = true;
    }
    if (b.caiu) b.espera += dt;
    if (b.espera >= GRA.espera) { bombas.splice(i, 1); explodirGranada(b); }
  }
  for (let i = estouros.length - 1; i >= 0; i--) if ((estouros[i].t += dt) > GRA.marca) estouros.splice(i, 1);
}

function explodirGranada(b, RAIO = GRA.raio) {   // RAIO: a Semtex do Carlos (carlos-golpes.js) é maior
  const pega = z => z.estado !== 'morto' && !ZTIPOS[z.tipo].chefe && Math.hypot(z.x - b.x, z.y - b.y) <= RAIO && linhaLivre(b.x, b.y, z.x, z.y);
  estouros.push({ x: b.x, y: b.y, t: 0, zumbi: zumbis.some(pega), raio: RAIO });   // pegou zumbi: a dos pedaços voando
  const dr = Math.hypot(raf.x - b.x, raf.y - b.y);
  tocarSom('explosao', 1, b); tremor = Math.max(tremor, Math.max(0.25, 1 - dr / 15)); fazerBarulho(b.x, b.y, ZCFG.barulho.tiro);
  if (b.copia) return;   // granada de um amigo: aqui só o desenho e o som (sem fogo amigo)
  for (const z of [...zumbis]) {
    if (z.estado === 'morto') continue;
    const dx = z.x - b.x, dy = z.y - b.y, d = Math.hypot(dx, dy);
    if (d > RAIO || !linhaLivre(b.x, b.y, z.x, z.y)) continue;   // atrás de parede: não pega
    sangrar(z.x, z.y, dx, dy); sangrar(z.x, z.y, dx, dy); marcarFonte(z, 'Explosão');   // placar (fase.js)
    const T = ZTIPOS[z.tipo];
    if (T.chefe) { z.dano += ARMAS.granada.danoChefe / (T.vida * CFG.vida); freiarChefe(z, ARMAS.granada.danoChefe); z.brilho = CHEFE.brilho; z.ladoBrilho = Math.random() - 0.5; if (z.dano > 0.999) { creditarMorte(z); morrerZumbi(z); } continue; }
    // Carlos 11/12: todo zumbi no círculo vira ESQUELETO na hora (nem o Roberto estoura nem o Magrelo joga a cabeça); a bola de fogo cobre a troca
    z.dano = 1; z.porta = null; z.esqueleto = T.poder === 'cabeca' || !T.esqueleto ? ZTIPOS.lento.esqueleto : T.esqueleto; tocarSom('zmorte', 0.5, z);   // Magrelo: esqueleto com crânio (Carlos 17/12)
    creditarMorte(z); morrerZumbi(z, ZCFG.esqueleto + ZCFG.viraEsqueleto);
  }
  if (!b.semtex && !raf.morto && dr <= RAIO && linhaLivre(b.x, b.y, raf.x, raf.y)) {   // dentro do círculo: o Rafael também se machuca
    vibrar(1500); sangrar(raf.x, raf.y, raf.x - b.x, raf.y - b.y); perderVida(CFG.vida * GRA.tiraRafael);
    if (!raf.morto) tocarSom('grito', 0.75);
  }
}

// círculo do raio no chão (o desenho segue a câmera inclinada: pontos do círculo de verdade, no mundo)
function caminhoDoCirculo(x, y, r) {
  ctx.beginPath();
  for (let k = 0; k <= 40; k++) { const a = k / 40 * Math.PI * 2, [sx, sy] = telaDe(x + Math.cos(a) * r, y + Math.sin(a) * r); if (k) ctx.lineTo(sx, sy); else ctx.moveTo(sx, sy); }
  ctx.closePath();
}
// no chão (antes das figuras): marca queimada
function desenharGranadasNoChao() {
  for (const e of estouros) {
    const s = 1 - Math.max(0, e.t - GRA.marca * 0.6) / (GRA.marca * 0.4);
    ctx.globalAlpha = 0.45 * s; ctx.fillStyle = '#140c06'; caminhoDoCirculo(e.x, e.y, 1.1 * (e.raio || GRA.raio) / GRA.raio); ctx.fill();
  }
  ctx.globalAlpha = 1;
}
// círculo piscando e a granada parada: por cima de tudo (telhado, poste), pra sempre dar pra ver onde vai pegar
function desenharCirculos() {
  for (const b of bombas) {
    if (!b.caiu) continue;
    const fase = b.espera / GRA.espera * GRA.piscadas, aceso = fase % 1 < 0.55;   // 2 piscadas no segundo de espera
    ctx.lineWidth = 0.07 * C.px_por_metro; ctx.strokeStyle = aceso ? '#ff3b2a' : '#ff3b2a55'; ctx.fillStyle = aceso ? '#ff3b2a40' : '#ff3b2a10';
    caminhoDoCirculo(b.fimX, b.fimY, GRA.raio); ctx.fill(); ctx.stroke();   // o círculo fica onde ela vai parar
    if (b.parou) desenharBomba(b);
  }
}
function desenharBomba(b) {
  if (!imgGranada) return;
  const h = GRA.tamanho * C.px_por_metro, w = h * imgGranada.width / imgGranada.height, [sx, sy] = telaDe(b.x, b.y), [x, y] = telaDe(b.x, b.y, b.z);
  ctx.globalAlpha = 0.3; ctx.fillStyle = '#000'; ctx.beginPath(); ctx.ellipse(sx, sy, w * 0.45, w * 0.22, 0, 0, Math.PI * 2); ctx.fill(); ctx.globalAlpha = 1;
  ctx.save(); ctx.translate(x, y - (b.parou ? h * 0.4 : 0)); ctx.rotate(b.parou ? 1.3 * b.lado : b.gira); ctx.drawImage(imgGranada, -w / 2, -h / 2, w, h); ctx.restore();
}
// no ar (por cima de tudo): granada voando/quicando e a explosão
const FIM_EXPL = GRA.quadros.reduce((a, b) => a + b, 0);
function desenharGranadasNoAr() {
  desenharCirculos();
  if (mira && !mira.leque && !mira.torre) desenharMira();
  for (const b of bombas) if (!b.parou) desenharBomba(b);
  if (!EXPL) return;
  const [ax] = telaDe(-GRA.raio, 0), [bx] = telaDe(GRA.raio, 0), [cx] = telaDe(0, -GRA.raio), [dx] = telaDe(0, GRA.raio);
  const largura = Math.max(Math.abs(bx - ax), Math.abs(dx - cx)) * GRA.tamanhoFogo;   // largura do círculo na tela
  for (const e of estouros) {
    if (e.t >= FIM_EXPL) continue;
    const F = e.zumbi ? EXPL.zumbi : EXPL.normal, S = F.spr, k = largura * (e.raio || GRA.raio) / GRA.raio / S.largura_ref;
    let q = 0, t = e.t; while (q < 3 && t >= GRA.quadros[q]) t -= GRA.quadros[q++];
    const [qx, qy, w, h, px, py] = S.quadros[q], [x, y] = telaDe(e.x, e.y);
    ctx.globalAlpha = q === 3 ? Math.max(0, 1 - (t / GRA.quadros[3]) ** 2) : 1;
    ctx.drawImage(F.img, qx, qy, w, h, x - px * k, y - py * k, w * k, h * k);
  }
  ctx.globalAlpha = 1;
}

// mira: arco pontilhado (o mesmo caminho do voo, com os quiques) + anel onde ela para + o círculo do raio, tracejado e fraco
function desenharMira() {
  const c = mira.cam; if (!c) return;
  const ppm = C.px_por_metro, n = Math.max(8, Math.round(c.fim / 0.3)), anda = (relogioEfe * 1.5) % 1;   // pontinhos andando pra frente
  ctx.lineWidth = 0.025 * ppm; ctx.strokeStyle = '#000a';
  for (let k = 0; k < n; k++) {
    const u = (k + anda) / n, [wx, wy, wz, p] = noCaminho(c, u * c.tempo);
    const [x, y] = telaDe(wx, wy, wz);
    ctx.globalAlpha = 0.5 + 0.5 * Math.min(1, u * 4); ctx.fillStyle = '#fff';
    ctx.beginPath(); ctx.arc(x, y, (p ? 0.045 : 0.06) * ppm, 0, Math.PI * 2); ctx.fill(); ctx.stroke();
  }
  const [x1, y1] = noCaminho(c, c.tempo);
  ctx.globalAlpha = 1;
  ctx.setLineDash([0.25 * ppm, 0.18 * ppm]); ctx.lineWidth = 0.05 * ppm; ctx.strokeStyle = '#ff5a4a99'; caminhoDoCirculo(x1, y1, GRA.raio); ctx.stroke(); ctx.setLineDash([]);
  ctx.lineWidth = 0.07 * ppm; ctx.strokeStyle = '#fff'; caminhoDoCirculo(x1, y1, 0.35); ctx.stroke();
  ctx.fillStyle = '#ffffff40'; ctx.fill();
}
