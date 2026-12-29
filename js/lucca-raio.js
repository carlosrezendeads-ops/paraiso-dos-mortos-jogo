// Paraíso dos Mortos — ESPECIAL 2 DO LUCCA, o RAIO DA MORTE (Carlos 28/12). RAIO.dura s. O propulsor do braço fica RAIO.propulsor x maior e,
// APERTANDO o atacar (segurando = contínuo; um toque = RAIO.toque s), sai um FEIXE CONTÍNUO VERMELHO, RAIO.grosso x mais grosso que o laser normal,
// SEM LIMITE de distância (até a parede). Segurando, o feixe PROCURA sempre o zumbi mais perto e GIRA até ele (RAIO.gira rad/s): todo zumbi por onde
// ele passa, girando ou parado, ESTOURA (Carlos 28/12: onde o laser relar, destrói). Soltou o botão, o feixe para. Todo zumbi que o feixe RELA ESTOURA: silhueta de sangue, sangue e
// PEDAÇOS (cabeça, tronco, braços, pernas: folha zumbi-TIPO-pedacos, ferramentas/recortar_pedacos.py) voando pra todo lado, quicando e ficando no chão.
// O Roberto também (sem o gás). O chefão leva 7x o dano dos tirinhos normais (Carlos 28/12): a cada tiro normal (0,27 s), 7 tiros de dano. O DRONE atira raios vermelhos rápidos (RAIO.drone.cada s): a CABEÇA do zumbi explode e ele cai.
// Lucca anda na velocidade do Carlos correndo (jogo.js, igual a sobrecarga) e ninguém o atinge. Os mortos aqui não enchem o especial.
'use strict';

const RAIO = {
  dura: 12, propulsor: 3,   // dura: Carlos 29/12, 12 s (era 8)
  grosso: 4 * 1.6, alcance: 80, largura: 0.72,   // Carlos 28/12: o feixe 60% mais largo (era 4x o laser normal; largura 0,45)
  toque: 0.35, gira: 9,   // s; x o propulsor; x a grossura do laser; m (sem limite: até a parede); m pra cada lado do feixe que estoura; s de feixe num toque; rad/s girando até o próximo
  chefe: 7,   // x o dano de um tirinho normal, a cada tirinho normal (ARMAS.laser.tempo)
  drone: { cada: 0.3, alcance: 12, segue: 2.2 },   // s entre os raios do drone; m; x a rapidez do drone seguindo
  pedaco: { metros: 0.8, g: 16, vida: 7, some: 1.5, sobe: [3, 6.5], sai: [2, 5.5], gira: 14 },   // m do maior pedaço; gravidade; s no chão; s sumindo; m/s
};
const rv = { ativo: null, pedacos: [], toque: -1e9, som: 0 };
const raioVermelho = () => !!rv.ativo;
const PEDACOS = {}; let pedindoPedacos = false;
const TIPOS_PEDACOS = ['lento', 'mulher', 'gordo', 'magro', 'gravida', 'menino', 'bebe', 'esqueleto', 'arrasta'];
function carregarPedacos() {   // especial.js mostrarEspecial: a borda 2 do Lucca passou da metade
  if (pedindoPedacos) return; pedindoPedacos = true;
  for (const t of TIPOS_PEDACOS) Promise.all([buscar(`assets/zumbis/zumbi-${t}-pedacos.json`, 'json'), carregar(`assets/zumbis/zumbi-${t}-pedacos.${EXT_DESENHO}`)]).then(([spr, img]) => { PEDACOS[t] = { spr, img }; }).catch(() => {});
}

function comecarRaioVermelho() {
  rv.ativo = { t: 0, mao: raf.naMao, slot: raf.slotMao, chefe: 0, fim: null, len: 0, alvo: null, ang: null };
  raf.soco = null; raf.chute = null; raf.naMao = null; raf.slotMao = null; lucca.laser = true; mostrarChave(); desenharMochila(); carregarPedacos();
  tremor = Math.max(tremor, 0.35); somLaserEspecial(1); tocarSom('explosao', 0.4, null, 1.8);
  popups.push({ x: raf.x, y: raf.y, txt: 'RAIO DA MORTE!', t: -0.8, cor: '#ff2a2a' });
}
function ataqueDoRaio() { if (!rv.ativo) return false; rv.toque = performance.now(); return true; }   // jogo.js atacar: o atacar é do feixe
const atirandoRaio = () => !!rv.ativo && !raf.morto && (apertandoAtaque() || performance.now() - rv.toque < RAIO.toque * 1000);

function atualizarRaioVermelho(dt) {
  atualizarPedacos(dt);
  const A = rv.ativo; if (!A) return;
  if (raf.morto) return acabarRaio();
  A.t += dt; elEspecial2.style.setProperty('--p', Math.max(0, 1 - A.t / RAIO.dura));
  if (A.t >= RAIO.dura) return acabarRaio();
  A.liga = atirandoRaio();
  if (!A.liga) { A.fim = null; A.ang = null; if (raf.soco && raf.soco.doRaio) raf.soco = null; return; }
  // pra onde: o zumbi mais perto que ele enxerga (sem limite); ninguém: pra frente. O feixe GIRA até lá, sem pular
  const z = alvoDoTiro(RAIO.alcance); A.alvo = z;
  const quer = z ? Math.atan2(z.y - raf.y, z.x - raf.x) : (([fx, fy]) => Math.atan2(fy, fx))(frenteDoRafael());
  const antes = A.ang ?? quer; let dif = Math.atan2(Math.sin(quer - antes), Math.cos(quer - antes)); const passo = RAIO.gira * dt;
  A.ang = Math.abs(dif) <= passo ? quer : antes + Math.sign(dif) * passo; dif = Math.atan2(Math.sin(A.ang - antes), Math.cos(A.ang - antes));
  const ux = Math.cos(A.ang), uy = Math.sin(A.ang); [raf.dir, raf.espelho] = direcaoDoMundo(ux, uy);
  let len = RAIO.alcance; if (!linhaLivre(raf.x, raf.y, raf.x + ux * len, raf.y + uy * len)) { let a = 0, b = len; for (let i = 0; i < 12; i++) { const m = (a + b) / 2; if (linhaLivre(raf.x, raf.y, raf.x + ux * m, raf.y + uy * m)) a = m; else b = m; } len = a; }   // a parede para o feixe
  A.ux = ux; A.uy = uy; A.len = len; A.fim = [raf.x + ux * len, raf.y + uy * len];
  lucca.mira = { x: A.fim[0], y: A.fim[1], estado: 'cacando' }; lucca.miraT = performance.now() / 1000;   // o propulsor aponta pro fim do feixe
  if (!raf.andando) raf.soco = { t: ARMAS.laser.tempo * 0.35, arma: ARMAS.laser, alvo: null, anda: true, doRaio: true };   // parado: a pose do tiro, braço esticado
  if ((rv.som -= dt) <= 0) { rv.som = 0.16; somLaserEspecial(0.45); fazerBarulho(raf.x, raf.y, ZCFG.barulho.tiro); }
  tremor = Math.max(tremor, 0.08); A.chefe -= dt;
  for (const o of [...zumbis]) {   // relou, estourou: no feixe agora ou no pedaço que ele varreu girando neste quadro
    if (o.estado === 'morto' || o.levado || o.desintegrado || o.porta || o.estado === 'saindo') continue;
    const px = o.x - raf.x, py = o.y - raf.y, d = Math.hypot(px, py), r = RAIO.largura + (ZTIPOS[o.tipo].raio || ZCFG.raio);
    const ao = px * ux + py * uy; let pega = ao >= 0 && ao <= len && Math.abs(px * uy - py * ux) <= r;
    if (!pega && dif && d <= len) { const da = Math.atan2(Math.sin(Math.atan2(py, px) - antes), Math.cos(Math.atan2(py, px) - antes)); pega = (dif > 0 ? da >= 0 && da <= dif : da <= 0 && da >= dif) && linhaLivre(raf.x, raf.y, o.x, o.y); }
    if (!pega) continue;
    if (ehChefe(o)) { if (A.chefe <= 0) { A.chefe = ARMAS.laser.tempo; golpearZumbis(0, 0, o, { ...ARMAS.laser, alcance: 999, doEspecial: true, headshot: 0, mult: RAIO.chefe }); } continue; }
    estourarEmPedacos(o, ux, uy);
  }
}
function acabarRaio() {
  const A = rv.ativo; rv.ativo = null; if (!A) return;
  if (raf.soco && raf.soco.doRaio) raf.soco = null; lucca.mira = null;
  if (A.mao && A.slot != null && inv[A.slot] === A.mao) porNaMao(A.slot); else { raf.naMao = null; raf.slotMao = null; }
  desenharMochila(); mostrarEspecial();
}
function zerarRaio() { rv.ativo = null; rv.pedacos.length = 0; }

// o zumbi estoura: silhueta de sangue + gotas (lucca.js explodirEmSangue) e os pedaços voando
function estourarEmPedacos(z, ux, uy) {
  const f0 = figuraZumbi(z); z.choque = null; z.acao = null; z.chao = null; z.decap = null; z.doChoque = true;   // doChoque: a grávida não pare
  marcarFonte(z, 'Especial'); creditarMorte(z); z.dano = 1; morrerZumbi(z); z.porta = null; explodirEmSangue(z, f0, 0);
  for (let k = 0; k < 3; k++) { const a = Math.random() * 6.283; sangrar(z.x, z.y, Math.cos(a), Math.sin(a), true); }
  tocarSom('explosao', 0.35, z, 1.7); tocarSom('zmorte', 0.4, z, 1.1);
  const P = PEDACOS[z.tipo]; if (!P) return; const T = ZTIPOS[z.tipo], R = RAIO.pedaco;
  P.spr.pecas.forEach((p, i) => { const a = Math.random() * 6.283, v = R.sai[0] + Math.random() * (R.sai[1] - R.sai[0]);
    rv.pedacos.push({ P, i, x: z.x, y: z.y, h: (0.4 + 0.9 * Math.random()) * (T.escala || 1), vx: Math.cos(a) * v + ux * 2, vy: Math.sin(a) * v + uy * 2, vh: R.sobe[0] + Math.random() * (R.sobe[1] - R.sobe[0]),
      ang: Math.random() * 6.283, gira: (Math.random() - 0.5) * 2 * R.gira, esc: (T.escala || 1) * (z.tipo === 'bebe' ? 0.5 : 1),   // o bebê é pequeno
      t: 0, chao: false, esp: Math.random() < 0.5 }); });
}
function atualizarPedacos(dt) {
  const R = RAIO.pedaco, L = rv.pedacos;
  for (let i = L.length - 1; i >= 0; i--) { const p = L[i]; p.t += dt;
    if (!p.chao) { p.x += p.vx * dt; p.y += p.vy * dt; p.vh -= R.g * dt; p.h += p.vh * dt; p.ang += p.gira * dt;
      if (dentroDeSolido(p.x, p.y)) { p.x -= p.vx * dt; p.y -= p.vy * dt; p.vx *= -0.3; p.vy *= -0.3; }   // bateu na parede: volta
      if (p.h <= 0) { p.h = 0; if (p.vh < -3) { p.vh = -p.vh * 0.3; p.vx *= 0.5; p.vy *= 0.5; p.gira *= 0.5; sangrar(p.x, p.y, p.vx, p.vy); } else { p.chao = true; p.t = 0; } } }   // quica uma vez e fica
    else if (p.t > R.vida + R.some) L.splice(i, 1); }
}
// um pedaço na tela (gira no ar; no chão fica deitado no ângulo em que caiu)
function desenharPedaco(p) {
  const S = p.P.spr, pc = S.pecas[p.i], m = C.px_por_metro, k = RAIO.pedaco.metros / S.maior * m * p.esc, [x, y] = telaDe(p.x, p.y, p.h);
  if (p.chao) ctx.globalAlpha = Math.max(0, Math.min(1, (RAIO.pedaco.vida + RAIO.pedaco.some - p.t) / RAIO.pedaco.some));
  ctx.save(); ctx.translate(x, y); ctx.rotate(p.ang); if (p.esp) ctx.scale(-1, 1);
  ctx.drawImage(p.P.img, pc[0], pc[1], pc[2], pc[3], -pc[2] * k / 2, -pc[3] * k / 2, pc[2] * k, pc[3] * k); ctx.restore(); ctx.globalAlpha = 1;
}
function desenharPedacosNoChao() { for (const p of rv.pedacos) if (p.chao) desenharPedaco(p); }   // jogo.js, camada do chão
function desenharPedacosNoAr() {   // jogo.js, por cima das figuras: os que voam (com sombra)
  const m = C.px_por_metro;
  for (const p of rv.pedacos) if (!p.chao) { const [sx, sy] = telaDe(p.x, p.y); ctx.globalAlpha = 0.25; ctx.fillStyle = '#000'; ctx.beginPath(); ctx.ellipse(sx, sy, 0.18 * m, 0.08 * m, 0, 0, 7); ctx.fill(); ctx.globalAlpha = 1; desenharPedaco(p); }
}
// o feixe (lucca.js desenharLucca, dentro do 'lighter'): da ponta do propulsor até o fim, grosso, vermelho, tremendo; clarão nas duas pontas
function desenharFeixe(ppm) {
  const A = rv.ativo; if (!A || !A.liga || !A.fim) return;
  const B = propulsorDoLucca(); let ax, ay; if (B) [ax, ay] = B.ponta; else { const [bx, by, bz] = bocaDaArma(ARMAS.laser); [ax, ay] = telaDe(bx, by, bz); }
  const [bx, by] = telaDe(A.fim[0], A.fim[1], raf.agachado ? 0.8 : 1.1), T = performance.now() / 1000, w = LUCCA.raio.largura * RAIO.grosso * ppm * (1 + 0.12 * Math.sin(T * 60));
  for (const [cor, lw, al] of [['255,0,0', 2.8, 0.35], ['255,40,20', 1.6, 0.55], ['255,110,80', 1, 0.9], ['255,235,220', 0.4, 1]]) {
    ctx.globalAlpha = al; ctx.strokeStyle = `rgb(${cor})`; ctx.lineWidth = w * lw; ctx.beginPath(); ctx.moveTo(ax, ay); ctx.lineTo(bx, by); ctx.stroke(); }
  for (const [x, y, r] of [[ax, ay, 0.7], [bx, by, 2]]) { const R = w * r * (1 + 0.2 * Math.sin(T * 45)), g = ctx.createRadialGradient(x, y, 0, x, y, R);
    g.addColorStop(0, 'rgba(255,240,220,0.95)'); g.addColorStop(0.4, 'rgba(255,60,30,0.7)'); g.addColorStop(1, 'rgba(200,0,0,0)'); ctx.globalAlpha = 1; ctx.fillStyle = g; ctx.beginPath(); ctx.arc(x, y, R, 0, 7); ctx.fill(); }
}
// DRONE no especial 2 (lucca.js atualizarDrone): raios vermelhos rápidos, a cabeça explode e o zumbi cai (carlos-golpes.js explodirCabeca)
function droneDoRaio(d, dt) {
  if ((d.prox -= dt) > 0) return; d.prox = RAIO.drone.cada;
  let alvo = null, melhor = RAIO.drone.alcance;
  for (const z of zumbis) { if (!apanhavel(z) || z.levado) continue; const dz = Math.hypot(z.x - raf.x, z.y - raf.y); if (dz < melhor && linhaLivre(d.x, d.y, z.x, z.y)) { melhor = dz; alvo = z; } }
  if (!alvo) { d.prox = 0.1; return; }
  d.olha = alvo.x - d.x >= 0 ? 1 : -1;
  if (!ehChefe(alvo)) Object.assign(alvo, { decap: { t: 0, cabeca: false }, acao: null, chao: null, alto: 0, encarando: false, quadro: 0 });   // travado: a cabeça vai estourar
  luccaRaio(d.x, d.y, LUCCA.drone.altura, alvo, true, true, () => {
    if (alvo.estado === 'morto') return;
    if (ehChefe(alvo)) { golpearZumbis(0, 0, alvo, { ...ARMAS.laser, alcance: 99, drone: true, doEspecial: true, headshot: 0 }); return; }
    marcarFonte(alvo, 'Especial'); explodirCabeca(alvo); alvo.decap.t = MIRA3.emPe - 0.3;   // cai logo (Carlos 28/12: rápido)
  });
  const r = lucca.raios[lucca.raios.length - 1]; if (r) r.cor = LASER_COR.vermelho;
  somLaser(true);
}
