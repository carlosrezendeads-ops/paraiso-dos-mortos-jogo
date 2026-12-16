// Paraíso dos Mortos — METRALHADORA AUTOMÁTICA (Carlos 15/12): fica no chão, em cima de pallets, e atira sozinha no zumbi MAIS PERTO dela.
// Na mão + botão de atacar: coloca na frente do personagem. Cada tiro joga o zumbi 1 m pra trás (TORRE.recuo, em metros do mundo:
// 1 m = C.px_por_metro px na tela). Zumbi simples (João, Maria, menino, magro) morre com 2 tiros, 20% das vezes com 1 só;
// grávida 2; Roberto 3; bebê 3. Tem muita bala, mas acaba: perto dela, o botão RECARREGA com a munição do jogador
// (a mesma das caixas de onda e da parede de munição do GP).
// Desenho: assets/objetos/metralhadora (ferramentas/recortar_metralhadora.py), cano pra baixo-esquerda; alvo à direita = espelhado.
// Usa raf, inv, ARMAS, ZTIPOS, solidos, zumbis, municao, muros (barricada.js), telaDe, ctx, C, EZ...
'use strict';

const TORRE = {
  alcance: 8,        // m: só atira em zumbi até essa distância (e com o caminho livre, sem parede)
  cadencia: 0.5,     // s entre um tiro e outro: 2 tiros por segundo (Carlos 15/12)
  carga: 150,        // balas que ela vem carregada e que cabem nela
  recuo: 1,          // m que o zumbi vai pra trás a cada tiro (Carlos 15/12)
  recuoDura: 0.2,    // s que ele leva pra recuar esse 1 m: rápido, tiro rápido
  umTiro: 0.2,       // chance de matar zumbi simples com 1 tiro só (Carlos 15/12)
  tiros: { lento: 2, mulher: 2, menino: 2, magro: 2, gravida: 2, gordo: 3, bebe: 3 },   // tiros pra matar (Carlos 15/12); gordo = Roberto
  simples: ['lento', 'mulher', 'menino', 'magro'],
  danoChefe: 8,      // chefão: igual às outras armas (danoChefe / vida dele), assumido
  lado: 0.9,         // m: o quadrado dos pallets no chão (bloqueia o zumbi e o jogador)
  altura: 2,         // m do chão ao topo da luz vermelha (escala do desenho; pallets na altura do joelho)
  dist: 1.3,         // m do personagem até onde ela fica
  perto: 1.4,        // m: perto assim o botão recarrega
  clarao: 0.07,      // s do clarão na boca do cano
  compra: 100,       // balas que a parede de munição do GP vende pra ela (mesmo preço da da pistola), assumido
};
let metralhadoras = 0;       // quantas o jogador tem pra colocar
const torres = [];           // colocadas: { x, y, balas, t, alvo, clarao, espelho, solido }
let FOLTORRE = null;
const carregarTorre = async () => { try { const [spr, img] = await Promise.all([buscar('assets/objetos/metralhadora.json', 'json'), carregar(`assets/objetos/metralhadora.${EXT_DESENHO}`)]); FOLTORRE = { spr, img, pronto: {} }; } catch (e) {} };

const caixaDaTorre = (x, y) => { const a = TORRE.lado / 2; return [x - a, x + a, y - a, y + a]; };
function ganharMetralhadoras(n) { metralhadoras += n; mostrarMunicao(); porNaMochila('metralhadora'); }

// botão de atacar com ela na mão (jogo.js): põe na frente, se couber (não em parede, barricada, outra metralhadora ou zumbi)
function colocarTorre() {
  if (metralhadoras <= 0) return;
  const [fx, fy] = frenteDoRafael(), x = raf.x + fx * TORRE.dist, y = raf.y + fy * TORRE.dist, c = caixaDaTorre(x, y);
  const perto = (p, r) => Math.hypot(Math.max(c[0], Math.min(p.x, c[1])) - p.x, Math.max(c[2], Math.min(p.y, c[3])) - p.y) < r;
  const bate = solidos.some(s => s.caixa ? sobrepoeCaixa(c, s.caixa, 0) : s.ponto && perto({ x: s.ponto[0], y: s.ponto[1] }, s.ponto[2]));
  if (bate || dentroDeSolido(x, y) || zumbis.some(z => z.estado !== 'morto' && perto(z, ZCFG.raio)))
    return popups.push({ x: raf.x, y: raf.y, txt: 'não cabe aqui', t: -0.4, cor: '#ff8a6a' });
  const t = { x, y, balas: TORRE.carga, t: 0, alvo: null, clarao: 0, espelho: false }; t.solido = { caixa: c, baixo: true, torre: t };
  torres.push(t); solidos.push(t.solido); tocarSom('chute', 0.8, t, 0.6); tremor = Math.max(tremor, 0.08);
  metralhadoras--; mostrarMunicao();
  if (metralhadoras <= 0) { const i = inv.indexOf('metralhadora'); if (i >= 0) inv[i] = null; if (raf.naMao === 'metralhadora') raf.naMao = null; desenharMochila(); }
}

// recarregar (jogo.js, botão de atacar): perto de uma que não está cheia e com munição na mochila
const torrePraRecarregar = () => municao > 0 && !zumbiMaisPerto(1.5) ? torres.find(t => t.balas < TORRE.carga && Math.hypot(t.x - raf.x, t.y - raf.y) < TORRE.perto) : null;
function recarregarTorre(t) {
  const n = Math.min(municao, TORRE.carga - t.balas); if (n <= 0) return;
  municao -= n; t.balas += n; mostrarMunicao(); tocarSom('chute', 0.6, t, 1.3);
  popups.push({ x: t.x, y: t.y, txt: `+${n} balas`, t: 0, cor: '#7dff6a' });
}

// a cada quadro: mira no mais perto e atira
function atualizarTorres(dt) {
  for (const t of torres) {
    if (t.clarao > 0) t.clarao -= dt;
    t.t -= dt; if (t.t > 0) continue;
    let alvo = null, melhor = TORRE.alcance;
    for (const z of zumbis) {
      if (!apanhavel(z)) continue;
      const d = Math.hypot(z.x - t.x, z.y - t.y);
      if (d < melhor && linhaLivre(t.x, t.y, z.x, z.y)) { melhor = d; alvo = z; }
    }
    t.alvo = alvo; if (!alvo) continue;
    if (t.balas <= 0) { t.t = 1; tocarSom('vazio', 0.5, t); continue; }   // acabou a bala: só estala (e a luz pisca: desenharTorre)
    t.t = TORRE.cadencia; t.balas--; t.clarao = TORRE.clarao;
    t.espelho = telaDe(alvo.x, alvo.y)[0] > telaDe(t.x, t.y)[0];
    tocarSom('tiro', 0.55, t, 1.15);
    tiroDaTorre(t, alvo);
  }
}
function tiroDaTorre(t, z) {
  const T = ZTIPOS[z.tipo], nx = t.x - z.x, ny = t.y - z.y, d = Math.hypot(nx, ny) || 1;
  if (z.correndo) return explodir(z, Math.hypot(z.x - raf.x, z.y - raf.y));   // Roberto correndo: estoura na hora (igual às outras armas)
  if (z.estado === 'acordando') z.estado = 'cacando';
  sangrar(z.x, z.y, -nx, -ny); soltarTabua(z, 0);
  if (T.chefe) { z.dano += TORRE.danoChefe / (T.vida * CFG.vida); z.brilho = CHEFE.brilho; z.ladoBrilho = Math.random() - 0.5; if (z.dano > 0.999) morrerZumbi(z); return; }
  z.dano += TORRE.simples.includes(z.tipo) && Math.random() < TORRE.umTiro ? 1 : 1 / (TORRE.tiros[z.tipo] || 2);
  tocarSom(z.dano > 0.999 ? 'zmorte' : 'zdor', 0.5, z);
  if (z.dano > 0.999) { if (T.poder) comecarPoder(z); else morrerZumbi(z); return; }
  if (!z.porta) {   // recua 1 m (o 'apanha' anda ZCFG.empurrao * empurra no total); pendurado na cerca não sai dela
    [z.dir, z.espelho] = direcaoDoMundo(nx, ny);
    z.acao = { tipo: 'apanha', empurra: TORRE.recuo / ZCFG.empurrao, dura: TORRE.recuoDura / ZCFG.tempoApanha, exato: true, tiro: true, t: 0, nx: nx / d, ny: ny / d }; z.quadro = 0; z.pronto = 0;
  }
}

// desenho: a imagem grande reduzida uma vez pro tamanho da tela (normal e espelhada), não a cada quadro (regra 4)
function imagemDaTorre(espelho) {
  const F = FOLTORRE, k = TORRE.altura * -EZ[1] / F.spr.altura, chave = (espelho ? 'e' : 'n') + k.toFixed(4);
  if (!F.pronto[chave]) {
    const w = Math.ceil(F.spr.quadro[0] * k), h = Math.ceil(F.spr.quadro[1] * k), cv = document.createElement('canvas'); cv.width = w; cv.height = h;
    const g = cv.getContext('2d'); g.imageSmoothingQuality = 'high'; if (espelho) { g.translate(w, 0); g.scale(-1, 1); } g.drawImage(F.img, 0, 0, w, h);
    const px = espelho ? w - F.spr.pe[0] * k : F.spr.pe[0] * k, bx = espelho ? w - F.spr.boca[0] * k : F.spr.boca[0] * k;
    F.pronto[chave] = { cv, pe: [px, F.spr.pe[1] * k], boca: [bx - px, (F.spr.boca[1] - F.spr.pe[1]) * k], luz: [(espelho ? w - F.spr.luz[0] * k : F.spr.luz[0] * k) - px, (F.spr.luz[1] - F.spr.pe[1]) * k] };
  }
  return F.pronto[chave];
}
function desenharTorre(t) {
  if (!FOLTORRE) return;
  const I = imagemDaTorre(t.espelho), [x, y] = telaDe(t.x, t.y);
  ctx.drawImage(I.cv, x - I.pe[0], y - I.pe[1]);
  if (t.clarao > 0) {   // clarão na boca do cano
    const bx = x + I.boca[0], by = y + I.boca[1], r = 7 + Math.random() * 4;
    ctx.save(); ctx.globalCompositeOperation = 'lighter'; const g = ctx.createRadialGradient(bx, by, 0, bx, by, r);
    g.addColorStop(0, 'rgba(255,250,200,1)'); g.addColorStop(0.4, 'rgba(255,190,60,0.8)'); g.addColorStop(1, 'rgba(255,120,0,0)');
    ctx.fillStyle = g; ctx.beginPath(); ctx.arc(bx, by, r, 0, 7); ctx.fill(); ctx.restore();
  }
  if (t.balas <= 0 && Math.floor(performance.now() / 300) % 2) {   // sem bala: a luz vermelha pisca
    const lx = x + I.luz[0], ly = y + I.luz[1];
    ctx.save(); ctx.globalCompositeOperation = 'lighter'; const g = ctx.createRadialGradient(lx, ly, 0, lx, ly, 9);
    g.addColorStop(0, 'rgba(255,80,60,0.9)'); g.addColorStop(1, 'rgba(255,0,0,0)'); ctx.fillStyle = g; ctx.beginPath(); ctx.arc(lx, ly, 9, 0, 7); ctx.fill(); ctx.restore();
  }
  // balas que sobram, em cima dela
  const tx = x, ty = y - I.pe[1] - 4, txt = t.balas > 0 ? String(t.balas) : 'SEM BALA';
  ctx.save(); ctx.font = 'bold 11px sans-serif'; ctx.textAlign = 'center'; ctx.lineWidth = 3; ctx.strokeStyle = 'rgba(0,0,0,0.8)'; ctx.strokeText(txt, tx, ty);
  ctx.fillStyle = t.balas > 0 ? '#ffe08a' : '#ff6a5a'; ctx.fillText(txt, tx, ty); ctx.restore();
}
const chaveDaTorre = t => t.y - t.x;
// jogo salvo (salvar.js)
function restaurarTorres(lista) {
  for (const t of torres) { const j = solidos.indexOf(t.solido); if (j >= 0) solidos.splice(j, 1); }
  torres.length = 0;
  for (const g of lista) { const t = { x: g.x, y: g.y, balas: g.balas, t: 0, alvo: null, clarao: 0, espelho: false }; t.solido = { caixa: caixaDaTorre(t.x, t.y), baixo: true, torre: t }; torres.push(t); solidos.push(t.solido); }
}
