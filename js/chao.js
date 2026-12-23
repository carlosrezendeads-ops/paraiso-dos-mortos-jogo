// ZUMBIS DO CHÃO (Carlos 21/12): na 2ª parte da onda 9 (zumbis.js, doChao), junto com a 1ª grávida, saem 30 do chão, 1 a cada 2 s,
// alternando a parte do mapa. 6 saem do canteiro do meio da avenida (terra; 3 deles são o de meio corpo, que se arrasta), o resto do concreto.
// Saem de um buraco (que some depois de 20 s), se levantam e já vêm correndo com os braços esticados: 50% mais rápidos que João e Maria
// (o de meio corpo, na velocidade deles). Fora das construções, longe do jogador.
const CHAO = {
  canteiro: { x: -9.38, y: [-33, -15, 3, 21, 45, 72], arrasta: 3 },   // entre as palmeiras, de ponta a ponta
  area: [-23, 6, -37, 81], longeDoJogador: 7, entreSi: 4, faixas: 4,    // concreto: espalhados em faixas do mapa, alternando
  sair: 1.6 * 1.2,                                                      // s saindo do buraco (10 quadros); Carlos 23/12: 20% mais devagar
  corre: 1.2,                                                           // Carlos 23/12: depois de sair, 20% mais rápidos que os outros
  buraco: { dura: 20, some: 3, largura: 2.4 },                          // m; fica 20 s e some em 3 s
};
const buracos = [], IMG_BURACO = {};
const fila9 = [];   // quem ainda vai sair: { t, x, y, tipo, chao }
let relogio9 = 0;

function carregarChao() {
  for (const k of ['asfalto', 'terra']) if (!IMG_BURACO[k]) carregar(`assets/zumbis/buraco-${k}.${EXT_DESENHO}`).then(im => IMG_BURACO[k] = im).catch(() => {});
}

function lugaresDoChao(total, area = CHAO.area, entreSi = CHAO.entreSi) {   // area/entreSi: a onda pode escolher (Carlos 23/12: onda 9 no meio do mapa)
  const C9 = CHAO.canteiro, L = [];
  const ok = (x, y) => !dentroDeSolido(x, y) && !lojaDe({ x, y }) && Math.hypot(x - raf.x, y - raf.y) > CHAO.longeDoJogador && L.every(p => Math.hypot(p.x - x, p.y - y) > entreSi);
  const terra = C9.y.map((y, i) => ({ x: C9.x, y, chao: 'terra', tipo: i % 2 ? 'arrasta' : 'esqueleto' })).filter(p => p.y >= area[2] - 3 && p.y <= area[3] + 3 && !dentroDeSolido(p.x, p.y));
  const [x0, x1, y0, y1] = area, F = CHAO.faixas, conc = [];
  for (let i = 0, tent = 0; conc.length < total - terra.length && tent < 4000; tent++) {
    const f = i % F, x = x0 + Math.random() * (x1 - x0), y = y0 + (f + Math.random()) * (y1 - y0) / F;
    if (Math.abs(x - C9.x) < 2.5) continue;   // o canteiro é só dos de terra
    if (ok(x, y)) { const p = { x, y, chao: 'asfalto', tipo: 'esqueleto' }; conc.push(p); L.push(p); i++; }
  }
  // alterna: um do canteiro, alguns do concreto, de faixa em faixa
  const ordem = [], cada = Math.max(1, Math.round(conc.length / Math.max(1, terra.length)));
  while (terra.length || conc.length) { if (terra.length) ordem.push(terra.shift()); for (let k = 0; k < cada && conc.length; k++) ordem.push(conc.shift()); }
  return ordem.slice(0, total);
}

function soltarDoChao(D, mult = 1) {
  carregarChao(); relogio9 = 0; fila9.length = 0;
  lugaresDoChao(Math.round(D.total * mult), D.area, D.entreSi).forEach((p, i) => fila9.push({ ...p, t: i * D.cada }));
}

function atualizarChao(dt) {
  for (let i = buracos.length - 1; i >= 0; i--) if ((buracos[i].t += dt) > CHAO.buraco.dura + CHAO.buraco.some) buracos.splice(i, 1);
  if (ehConvidado()) {   // multiplayer: o amigo vê o buraco de quem está saindo do chão (o anfitrião manda só o zumbi)
    for (const z of zumbis) if (z.estado === 'saindo' && !z.buraco && z.fig && z.fig.nome) { z.buraco = 1; buracos.push({ x: z.x, y: z.y + 0.15, chao: /concreto/.test(z.fig.nome) ? 'asfalto' : 'terra', t: 0 }); }
    return;
  }
  if (!fila9.length) return;
  relogio9 += dt;
  while (fila9.length && fila9[0].t <= relogio9) {
    const p = fila9.shift(), tipo = tipoPronto(p.tipo) ? p.tipo : null;
    if (!tipo) continue;   // folhas não chegaram: não sai (não trava a onda)
    buracos.push({ x: p.x, y: p.y + 0.15, chao: p.chao, t: 0 });
    const [dir, espelho] = direcaoDoMundo(raf.x - p.x, raf.y - p.y);
    zumbis.push({ x: p.x, y: p.y, tipo, dir, espelho, estado: 'saindo', sai: p.chao === 'terra' ? 'saiTerra' : 'saiConcreto', deFora: true, nasceu: 1.5, t: 0, quadro: 0, dist: 0, ultimo: null, dano: 0, chefe: p.chefe || null, doChao: true });
    tocarSom('zataque', 0.8, p, 0.7);
  }
}
const chaoPendente = () => fila9.length;   // a onda não acaba enquanto tiver zumbi pra sair do chão

function saindoDoChao(z, dt) {   // atualizarUm: levanta do buraco e já sai caçando
  const sair = z.chefe ? CHEFE.invocando.subir : CHAO.sair;   // invocação do chefão: sobe no ritmo do braço dele
  z.t += dt; z.quadro = Math.min(9, Math.floor(z.t / sair * 10));
  if (z.t >= sair && z.chefe && presoPeloChefe(z)) { z.t = sair; return; }   // em pé esperando ele baixar o braço
  if (z.t >= sair) { z.chefe = null; z.estado = 'cacando'; z.ultimo = [raf.x, raf.y]; z.quadro = 0; z.t = 0; }
}

function desenharBuracos() {
  const ppm = C.px_por_metro, B = CHAO.buraco;
  for (const b of buracos) {
    const im = IMG_BURACO[b.chao]; if (!im) continue;
    const [x, y] = telaDe(b.x, b.y), w = B.largura * ppm, h = w * im.height / im.width;
    ctx.globalAlpha = Math.max(0, Math.min(1, 1 - (b.t - B.dura) / B.some));
    ctx.drawImage(im, x - w / 2, y - h / 2, w, h);
  }
  ctx.globalAlpha = 1;
}
