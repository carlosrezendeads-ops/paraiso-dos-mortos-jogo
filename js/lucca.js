// Paraíso dos Mortos — LUCCA, o menino ciborgue (Carlos 22/12).
// LASER no braço robô (ARMAS.laser, zumbis.js): não gasta munição, mata igual a pistola do Carlos e acerta de longe.
// CHAVINHA (#btLaser): ligada = sem arma na mão ele atira o laser; desligada = soca. Toda partida começa ligada.
// DRONE: segue o Lucca com um leve atraso e, a cada 3 s (Carlos 22/12), atira sozinho no zumbi mais perto; no especial NÃO atira (Carlos 22/12) e no fim solta as 5 sentex.
// ESPECIAL "SOBRECARGA" (especial.js chama luccaEspecial): 10 s com o laser 3x mais rápido, 70% de chance de matar na hora,
// fogo azul maior e mais comprido, zumbi atingido explode em sangue e o Lucca anda 2x mais rápido.
// No fim, o Lucca fica TRAVADO e o drone joga 5 SENTEX em volta dele, uma por vez, todas no chão em 2 s; aí explodem juntas
// (granada.js explodirGranada, raio grande, sem machucar o Lucca).
// Usa raf, zumbis, ARMAS, alvoDoTiro, golpearZumbis, telaDe, ctx, C, tocarSom, esp/ESP_CFG (jogo.js, zumbis.js, armas.js, especial.js).
'use strict';

const LUCCA = {
  drone: { zumbido: 0.035, cada: 3, alcance: 8, segue: 2.2, atras: 1.1, lado: 0.9, altura: 2.1, tamanho: 0.75, balanca: 0.08 },   // s; m; segue = quão rápido alcança (maior = menos atraso)
  raio: { vel: 32, rastro: 0.5, some: 0.05,   // Carlos 22/12: uma BARRA de luz de ~50 cm que viaja até o zumbi (igual o tiro do drone)
          largura: 0.07, estoura: 0.22, faiscas: 7 },   // estoura = s da explosãozinha azul onde o laser bateu   // Carlos 22/12: o tiro VIAJA do braço até o zumbi, bem rápido (m/s), com um rastro de 'rastro' m; some = s apagando depois de chegar
  sentex: { n: 5, tempo: 2, voo: 0.35, longe: 3, raio: 3.6, tamanho: 0.2, depois: 0.35 },   // 5 em 2 s; longe = m do Lucca até cada uma; raio = m que cada explosão pega
};
const lucca = { laser: true, drone: null, raios: [], sangue: [], sentex: [], fim: null, img: null, propulsor: null, mira: null, miraT: 0, tiroT: 0,
  nTiro: 0, saidos: [], sentexAmigos: [] };   // saidos = meus tiros recentes (os amigos desenham: juntos.js); sentexAmigos = as sentex de um Lucca amigo (só desenho e som)
const ehLucca = () => personagem === 'lucca';
const laserLigado = () => ehLucca() && lucca.laser;
const luccaTravado = () => !!lucca.fim;
const btLaser = document.getElementById('btLaser');

function mostrarChave() {
  btLaser.hidden = !ehLucca(); btLaser.classList.toggle('ligado', lucca.laser);
  btLaser.setAttribute('aria-label', lucca.laser ? 'Laser ligado (toque pra socar)' : 'Soco (toque pra ligar o laser)');
}
btLaser.addEventListener('pointerdown', e => {
  e.preventDefault(); e.stopPropagation(); if (!ehLucca()) return;
  lucca.laser = !lucca.laser; mostrarChave(); mostrarMunicao(); tocarSom('chute', 0.25, null, 2.2);
});
// começo de partida (jogo.js trocarPersonagem / recomecar): chavinha ligada, drone ao lado, nada pendente
function prepararLucca() {
  lucca.laser = true; lucca.drone = null; lucca.raios.length = 0; lucca.sangue.length = 0; lucca.sentex.length = 0; lucca.sentexAmigos.length = 0; lucca.saidos.length = 0; lucca.fim = null; mostrarChave();
  if (ehLucca()) pecasDoLucca();
}
let pecasPedidas = false;
function pecasDoLucca() {   // drone e propulsor: pra mim ou pra um amigo que joga de Lucca (juntos.js)
  if (pecasPedidas) return; pecasPedidas = true;
  carregar(`assets/lucca/drone.${EXT_DESENHO}`).then(im => { lucca.img = im; }).catch(() => {});
  Promise.all([carregar(`assets/lucca/lucca-propulsor.${EXT_DESENHO}`), buscar('assets/lucca/lucca-propulsor.json', 'json')]).then(([img, spr]) => { lucca.propulsor = { img, spr }; }).catch(() => { pecasPedidas = false; });
}

// risco azul do tiro (do braço ou do drone) até o zumbi, ou até o alcance na frente
// Carlos 22/12: laser azul no normal; no especial (SOBRECARGA) tudo LARANJA: feixe, explosãozinha, fogo da saída e o brilho (drone também)
const LASER_COR = {
  azul:    { brilho: '#1a8cff', meio: '#5ae8ff', miolo: '#eaffff', anel: '#9af4ff', c0: '235,255,255', c1: '90,232,255', c2: '20,120,255' },
  laranja: { brilho: '#ff5a0a', meio: '#ffa030', miolo: '#fff2d8', anel: '#ffc070', c0: '255,248,225', c1: '255,160,48', c2: '255,70,0' },
};
const sobrecarga = () => !!(esp.ativo && esp.ativo.quem === 'lucca');
// SEGUE O ZUMBI (Carlos 22/12): a barra vai até onde o zumbi ESTÁ (se ele andar, ela corrige) e o golpe só acontece quando ela chega (aoChegar)
function luccaRaio(x0, y0, z0, alvo, forte = false, doDrone = false, aoChegar = null) {
  const alcance = ARMAS.laser.alcance;
  let x1, y1, z1 = 1;
  if (alvo) { x1 = alvo.x; y1 = alvo.y; }
  else { const [fx, fy] = frenteDoRafael(); x1 = x0 + fx * alcance; y1 = y0 + fy * alcance; z1 = z0; }
  const dist = Math.hypot(x1 - x0, y1 - y0) || 0.1, r = { x0, y0, z0, x1, y1, z1, t: 0, forte, dist, alvo, cor: LASER_COR[sobrecarga() ? 'laranja' : 'azul'], aoChegar, anda: 0, chegouT: null };
  // REGRA do Carlos (22/12): o feixe NASCE na ponta do propulsor no instante do tiro e daí vai sozinho, reto, até o zumbi. Se o Lucca andar
  // depois, o feixe não vai junto: o ponto de saída fica preso no chão do mapa (r.preso), não nele. Fica preso no 1º desenho depois do tiro.
  if (!doDrone) { lucca.mira = alvo; lucca.miraT = performance.now() / 1000; lucca.tiroT = lucca.miraT; r.braco = true; r.h = raf.agachado ? 0.8 : 1.1; }
  lucca.raios.push(r);
  if (typeof juntos !== 'undefined' && juntos.ativo) lucca.saidos.push({ n: ++lucca.nTiro, t: performance.now(), d: [cm(x0), cm(y0), cm(z0), cm(x1), cm(y1), cm(r.h || z1), (forte ? 1 : 0) + (doDrone ? 2 : 0)] });
}
// MULTIPLAYER (juntos.js): meus tiros dos últimos 0,6 s vão junto com a minha posição (10x por segundo); o amigo desenha os que ainda não viu
function tirosParaRede() {
  const agora = performance.now(); while (lucca.saidos.length && agora - lucca.saidos[0].t > 600) lucca.saidos.shift();
  return lucca.saidos.length ? lucca.saidos.map(s => [s.n, ...s.d]) : null;
}
const droneParaRede = () => ehLucca() && lucca.drone && !raf.morto ? [cm(lucca.drone.x), cm(lucca.drone.y), lucca.drone.olha] : null;
function luccaDoAmigo(o, lz, dr) {   // chegou notícia de um amigo Lucca: tiros novos viram raios aqui (só desenho e som; quem acerta é ele)
  if (o.quem !== 'lucca') return;
  pecasDoLucca();
  if (dr) { if (!o.drone) o.drone = { x: dr[0] / 100, y: dr[1] / 100, t: 0 }; Object.assign(o.drone, { tx: dr[0] / 100, ty: dr[1] / 100, olha: dr[2] || 1 }); } else o.drone = null;
  if (!lz) return;
  const maior = Math.max(...lz.map(s => s[0])); if (o.lzN === undefined || maior < o.lzN) o.lzN = maior - lz.length;   // primeira notícia, ou ele recomeçou
  for (const [n, x0, y0, z0, x1, y1, h, fl] of lz) {
    if (n <= o.lzN) continue;
    const r = { x0: x0 / 100, y0: y0 / 100, z0: z0 / 100, x1: x1 / 100, y1: y1 / 100, z1: h / 100, h: h / 100, t: 0, forte: !!(fl & 1), alvo: null, cor: LASER_COR[fl & 1 ? 'laranja' : 'azul'], aoChegar: null, anda: 0, chegouT: null, copia: true };
    r.dist = Math.max(0.1, Math.hypot(r.x1 - r.x0, r.y1 - r.y0));
    if (!(fl & 2)) { r.braco = true; r.de = o; o.mira = { x: r.x1, y: r.y1 }; o.miraT = o.tiroT = performance.now() / 1000; }
    lucca.raios.push(r);
    if (Math.hypot(r.x0 - raf.x, r.y0 - raf.y) < 18) somLaser(r.forte);
  }
  o.lzN = maior;
}
// sentex de um amigo Lucca (recado 'SX', juntos.js): caem em volta dele e explodem juntas (só o desenho e o som)
function sentexDoAmigo(r) {
  const S = LUCCA.sentex;
  for (const [x, y, sai] of r.s) lucca.sentexAmigos.push({ x: x / 100, y: y / 100, sai: sai / 100, t: -1, x0: r.dx / 100, y0: r.dy / 100, espera: 0 });
}
function atualizarSentexAmigos(dt) {
  const S = LUCCA.sentex, L = lucca.sentexAmigos; if (!L.length) return;
  for (const s of L) {
    s.espera += dt;
    if (s.t < 0 && s.espera >= s.sai) { s.t = 0; tocarSom('vento', 0.5, s, 1.6); }
    else if (s.t >= 0) { const antes = s.t; s.t += dt; if (antes < S.voo && s.t >= S.voo) tocarSom('chute', 0.4, s, 1.8); }
  }
  if (L[0].espera >= S.tempo + S.depois) { for (const s of L) explodirGranada({ x: s.x, y: s.y, copia: true }, { raio: S.raio }); L.length = 0; }
}
// zumbi morto pelo ESPECIAL (Carlos 22/12): quando o laser chega, ele vira na hora uma SILHUETA DE SANGUE brilhando e explode em sangue pra todo lado
// (não sobra corpo). Até o laser chegar, continua em pé do jeito que estava (f0 = o desenho dele antes do tiro). espera = s até o laser chegar.
const SANGUE = { silhueta: 0.14, dura: 0.7, gotas: 34, vel: [2.5, 6.5], peso: 9 };
function explodirEmSangue(z, f0, espera) {
  if (ZTIPOS[z.tipo].chefe || z.estado !== 'morto' || !f0) return;
  z.desintegrado = true;   // figuraZumbi não desenha mais ele (zumbis.js)
  const gotas = []; for (let i = 0; i < SANGUE.gotas; i++) { const a = Math.random() * Math.PI * 2, v = SANGUE.vel[0] + Math.random() * (SANGUE.vel[1] - SANGUE.vel[0]); gotas.push({ dx: Math.cos(a) * v, dy: Math.sin(a) * v * 0.8 - 2.2, h: 0.3 + Math.random() * 1.1, r: 0.025 + Math.random() * 0.05 }); }
  lucca.sangue.push({ f: f0, x: z.x, y: z.y, t: -espera, gotas, chao: false });
}

// a cada quadro (jogo.js), depois do movimento
function atualizarLucca(dt) {
  for (let i = lucca.raios.length - 1; i >= 0; i--) {
    const r = lucca.raios[i]; r.t += dt;
    if (r.chegouT === null) {
      if (r.alvo) { r.x1 = r.alvo.x; r.y1 = r.alvo.y; }   // o zumbi andou: a barra vai pra onde ele está agora
      r.dist = Math.max(0.1, Math.hypot(r.x1 - r.x0, r.y1 - r.y0)); r.anda += LUCCA.raio.vel * dt;
      if (r.anda >= r.dist) { r.chegouT = r.t; if (r.aoChegar) r.aoChegar(); }   // chegou: aí sim o golpe
    }
    if (r.chegouT !== null && r.t - r.chegouT > LUCCA.raio.some + LUCCA.raio.estoura || r.t > 4) lucca.raios.splice(i, 1);
  }
  for (let i = lucca.sangue.length - 1; i >= 0; i--) { const s = lucca.sangue[i]; s.t += dt;
    if (s.t >= 0 && !s.chao) { s.chao = true; for (let k = 0; k < 5; k++) { const a = k * Math.PI * 2 / 5 + Math.random(); sangrar(s.x, s.y, Math.cos(a), Math.sin(a), true); } }   // sangue no chão em volta
    if (s.t > SANGUE.dura) lucca.sangue.splice(i, 1); }
  atualizarSentexAmigos(dt);
  if (typeof juntos !== 'undefined' && juntos.ativo) for (const o of Object.values(juntos.outros)) if (o.drone) {   // drone do amigo: anda suave até onde ele mandou
    const d = o.drone, k = 1 - Math.exp(-8 * dt); d.x += (d.tx - d.x) * k; d.y += (d.ty - d.y) * k; d.t += dt; }
  if (!ehLucca() || !jogando) return;
  atualizarDrone(dt); atualizarSentex(dt);
  if (lucca.drone && !raf.morto) zumbidoDrone(LUCCA.drone.zumbido);
}
function atualizarDrone(dt) {
  const D = LUCCA.drone, [fx, fy] = frenteDoRafael();
  const alvoX = raf.x - fx * D.atras + fy * D.lado, alvoY = raf.y - fy * D.atras - fx * D.lado;   // atrás e de lado
  const d = lucca.drone || (lucca.drone = { x: alvoX, y: alvoY, prox: D.cada, t: 0, olha: 1 });
  const k = 1 - Math.exp(-D.segue * dt); d.x += (alvoX - d.x) * k; d.y += (alvoY - d.y) * k; d.t += dt;
  if (raf.morto || lucca.fim || pausado()) return;
  if (sobrecarga()) { d.prox = Math.max(d.prox, 0.5); return; }   // especial: o drone espera (volta a atirar logo depois)
  if ((d.prox -= dt) > 0) return;
  let alvo = null, melhor = D.alcance;   // o zumbi mais perto do Lucca que o drone enxerga
  for (const z of zumbis) {
    if (!apanhavel(z)) continue;
    const dz = Math.hypot(z.x - raf.x, z.y - raf.y);
    if (dz < melhor && linhaLivre(d.x, d.y, z.x, z.y)) { melhor = dz; alvo = z; }
  }
  if (!alvo) { d.prox = 0.25; return; }   // ninguém perto: olha de novo logo
  d.prox = D.cada; d.olha = alvo.x - d.x >= 0 ? 1 : -1;
  luccaRaio(d.x, d.y, D.altura, alvo, false, true, () => { if (alvo.estado !== 'morto') golpearZumbis(0, 0, alvo, { ...ARMAS.laser, alcance: 99, drone: true }); }); somLaser();
}

// ESPECIAL (especial.js): tiros 3x mais rápidos, sozinho no zumbi mais perto; dá pra andar 1,6x mais rápido ATIRANDO (folha andando-laser, Carlos 22/12)
function luccaEspecial(A, dt) {
  const K = ESP_CFG.lucca, L = ARMAS.laser, cada = L.tempo / K.ritmo;
  const m = lucca.mira; if (raf.andando && m && m.estado !== 'morto' && performance.now() / 1000 - lucca.miraT < 0.5) virarPro(m);   // andando atirando: o corpo fica virado pro zumbi (as pernas andam)
  if (A.g >= A.prox) {
    const z = alvoDoTiro(L.alcance);
    if (z) {
      A.prox = A.g + cada; virarPro(z); A.tiroT = A.t;
      if (!raf.andando) raf.soco = { t: 0, arma: { ...L, tempo: cada }, alvo: z, anda: true };   // parado: a pose do tiro (andando, as pernas andam)
      clarao = TIRO.clarao; const [bx, by, bz] = bocaDaArma(L);
      luccaRaio(bx, by, bz, z, true, false, () => {   // quando a barra chega: golpe; se morreu, vira sangue
        if (z.estado === 'morto') return; const f0 = figuraZumbi(z);
        golpearZumbis(0, 0, z, { ...L, doEspecial: true, headshot: K.mata, critico: 'HEADSHOT!' });
        if (z.estado === 'morto') explodirEmSangue(z, f0, 0);
      });
      contarTiro(L); somLaser(true); fazerBarulho(raf.x, raf.y, ZCFG.barulho.tiro * (passiva().barulho || 1));
    }
  }
  if (A.t >= K.dura) { terminarEspecial(); comecarSentex(); }
}

// FIM DO ESPECIAL: o drone joga as 5 sentex (uma a cada 0,4 s), o Lucca travado; caiu a última, explodem juntas
function comecarSentex() {
  if (raf.morto) return;
  const S = LUCCA.sentex, giro = Math.random() * Math.PI * 2;
  lucca.fim = { t: 0, jogadas: 0, explodiu: false };
  lucca.sentex.length = 0;
  for (let i = 0; i < S.n; i++) {
    const a = giro + i * Math.PI * 2 / S.n; let r = S.longe;
    while (r > 1 && (dentroDeSolido(raf.x + Math.cos(a) * r, raf.y + Math.sin(a) * r) || !linhaLivre(raf.x, raf.y, raf.x + Math.cos(a) * r, raf.y + Math.sin(a) * r))) r -= 0.4;   // parede no caminho: cai mais perto
    lucca.sentex.push({ x: raf.x + Math.cos(a) * r, y: raf.y + Math.sin(a) * r, sai: i * S.tempo / S.n, t: -1, x0: 0, y0: 0 });
  }
  raf.soco = null; raf.chute = null; popups.push({ x: raf.x, y: raf.y, txt: 'SENTEX!', t: -0.6, cor: '#5ae8ff' });
  const d = lucca.drone || raf; avisarMundo({ t: 'SX', dx: cm(d.x), dy: cm(d.y), s: lucca.sentex.map(s => [cm(s.x), cm(s.y), cm(s.sai)]) });   // os amigos veem elas caírem e explodirem
}
function atualizarSentex(dt) {
  const F = lucca.fim; if (!F) return;
  const S = LUCCA.sentex, d = lucca.drone || raf; F.t += dt;
  for (const s of lucca.sentex) {
    if (s.t < 0 && F.t >= s.sai) { s.t = 0; s.x0 = d.x; s.y0 = d.y; tocarSom('vento', 0.5, s, 1.6); }   // sai do drone
    else if (s.t >= 0) { const antes = s.t; s.t += dt; if (antes < S.voo && s.t >= S.voo) tocarSom('chute', 0.4, s, 1.8); }   // grudou no chão
  }
  if (!F.explodiu && F.t >= S.tempo + S.depois) {   // todas no chão: explodem juntas
    F.explodiu = true;
    for (const s of lucca.sentex) explodirGranada({ x: s.x, y: s.y }, { raio: S.raio, poupaRafael: true, doEspecial: true });
    tremor = Math.max(tremor, 0.9); vibrar(600); lucca.sentex.length = 0; lucca.fim = null;
  }
  if (raf.morto) { lucca.sentex.length = 0; lucca.fim = null; }
}

// PROPULSOR GIRANDO (Carlos 22/12): o laser tem que sair na linha do propulsor e chegar no zumbi, esteja onde estiver. O braço fica como está nas
// poses (8 direções); só o propulsor é peça separada (lucca-propulsor.png, deitado apontando pra direita: 'pivo' = onde gira, 'ponta' = bico),
// preso no ENCAIXE do antebraço (medido em cada quadro das folhas atirando-laser*: 'encaixe' no .json, então vai junto com o braço)
// e girado até o zumbi, em qualquer ângulo. Encurta quando aponta pra câmera ou pra longe dela (perspectiva).
let PERSP_MAX = 0;
// folhas com o braço esticado e o encaixe medido: atirando-laser* (parado) e andando-laser* (andando atirando no especial)
const folhaDoLaser = n => !!n && (n.startsWith('atirando-laser') || n.startsWith('andando-laser'));
function propulsorDoLucca() {
  const nf = raf.folhaReal || raf.folha; if (!ehLucca() || !FOL[nf]) return null;   // folhaReal: com o -esq (a folha que está desenhada de verdade)
  return propulsorCom({ S: FOL[nf].spr, nome: nf, linha: raf.linha, quadro: raf.quadro, T: raf.tela, x: raf.x, y: raf.y, agachado: raf.agachado, mira: lucca.mira, miraT: lucca.miraT, tiroT: lucca.tiroT, frente: frenteDoRafael });
}
// o mesmo propulsor num amigo que joga de Lucca (jogo.js, logo depois de desenhar a figura dele); guarda a ponta pro raio dele sair dali
function propulsorDoAmigo(f, r, k) {
  const o = f.outro; if (!o || o.quem !== 'lucca' || f.quadro !== o.q) return;
  const B = propulsorCom({ S: f.spr, nome: o.f, linha: f.linha, quadro: f.quadro, T: { fx: r[0] + f.spr.pe[0] * k, fy: r[1] + f.spr.pe[1] * k, k, esp: f.espelhar }, x: o.x, y: o.y, agachado: !!o.ag, mira: o.mira, miraT: o.miraT || 0, tiroT: o.tiroT || 0, frente: () => comoOutro(o, frenteDoRafael) });
  o.prop = B ? { ...B, x: o.x, y: o.y } : null; if (B) pintarPropulsor(B, 1);
}
function propulsorCom(P) {
  const L = lucca.propulsor, S = P.S, T = P.T;
  if (!L || !S || !S.encaixe || !T || !folhaDoLaser(P.nome)) return null;
  const E = S.encaixe[P.linha], [ex, ey] = E[P.quadro] || E[0], mx = T.fx + (ex - S.pe[0]) * T.k * (T.esp ? -1 : 1), my = T.fy + (ey - S.pe[1]) * T.k;   // encaixe na tela
  const agora = performance.now() / 1000, z = P.mira && agora - P.miraT < 0.8 ? P.mira : null, h = P.agachado ? 0.8 : 1.1;   // continua mirando nele até o laser chegar, mesmo se o tiro já matou
  let wx, wy, tx, ty;
  if (z) { wx = z.x - P.x; wy = z.y - P.y; [tx, ty] = telaDe(z.x, z.y, h); }   // mira no peito do zumbi
  else { [wx, wy] = P.frente(); [tx, ty] = telaDe(P.x + wx * 10, P.y + wy * 10, h); }
  if (!PERSP_MAX) for (let i = 0; i < 360; i++) { const a = i * Math.PI / 180; PERSP_MAX = Math.max(PERSP_MAX, Math.hypot(Math.cos(a) * EX[0] + Math.sin(a) * EY[0], Math.cos(a) * EX[1] + Math.sin(a) * EY[1])); }
  const wd = Math.hypot(wx, wy) || 1, enc = Math.max(0.45, Math.hypot((wx * EX[0] + wy * EY[0]) / wd, (wx * EX[1] + wy * EY[1]) / wd) / PERSP_MAX);
  const a = Math.atan2(ty - my, tx - mx), vira = Math.cos(a) < 0, esc = T.k * L.spr.comprimento_px / (L.spr.ponta[0] - L.spr.pivo[0]);   // apontando pra esquerda: desvira (a parte de cima fica em cima)
  const recuo = Math.max(0, 1 - (agora - P.tiroT) / 0.08) * 0.25 * (L.spr.ponta[0] - L.spr.pivo[0]);   // coice do tiro (px da peça)
  const d = (L.spr.ponta[0] - L.spr.pivo[0] - recuo) * esc * enc;
  return { mx, my, a, enc, vira, esc, recuo, ponta: [mx + d * Math.cos(a), my + d * Math.sin(a)] };
}
function desenharPropulsor(alfa) {   // jogo.js desenharRafael: por cima do corpo
  const B = propulsorDoLucca(); if (B) pintarPropulsor(B, alfa);
}
function pintarPropulsor(B, alfa) {
  const L = lucca.propulsor;
  ctx.save(); ctx.globalAlpha = alfa; ctx.translate(B.mx, B.my); ctx.rotate(B.a); ctx.scale(B.esc * B.enc, B.esc * (B.vira ? -1 : 1)); ctx.translate(-B.recuo, 0);
  ctx.drawImage(L.img, -L.spr.pivo[0], -L.spr.pivo[1]); ctx.restore();
}

// explosãozinha azul onde o laser bateu: clarão, anel abrindo e faíscas pra fora (u = 0..1)
function estourinho(x, y, u, r, ppm) {
  const C = r.cor, k = r.forte ? 1.5 : 1, R = 0.32 * ppm * k, fa = r.fa || (r.fa = Array.from({ length: LUCCA.raio.faiscas }, () => Math.random() * Math.PI * 2));
  const g = ctx.createRadialGradient(x, y, 0, x, y, R * (0.5 + 0.6 * u));
  g.addColorStop(0, `rgba(${C.c0},${0.95 * (1 - u)})`); g.addColorStop(0.4, `rgba(${C.c1},${0.7 * (1 - u)})`); g.addColorStop(1, `rgba(${C.c2},0)`);
  ctx.globalAlpha = 1; ctx.fillStyle = g; ctx.beginPath(); ctx.arc(x, y, R * (0.5 + 0.6 * u), 0, Math.PI * 2); ctx.fill();
  ctx.globalAlpha = 0.8 * (1 - u); ctx.strokeStyle = C.anel; ctx.lineWidth = 0.025 * ppm * k; ctx.beginPath(); ctx.ellipse(x, y, R * u * 1.1, R * u * 0.6, 0, 0, Math.PI * 2); ctx.stroke();
  ctx.strokeStyle = C.miolo; ctx.lineWidth = 0.02 * ppm * k;
  for (const a of fa) { const c = Math.cos(a), s = Math.sin(a) * 0.7; ctx.beginPath(); ctx.moveTo(x + c * R * u * 0.5, y + s * R * u * 0.5); ctx.lineTo(x + c * R * (0.3 + u), y + s * R * (0.3 + u)); ctx.stroke(); }
}
// zumbi do especial virando sangue: em pé até o laser chegar; aí silhueta de sangue brilhando e explosão de gotas pra todo lado
const telaSangue = document.createElement('canvas'), ctxSangue = telaSangue.getContext('2d');
function desenharSangueLucca(ppm) {
  const kz = CFG.alturaRafael * -EZ[1] / SPR_ANDA.altura_parado;
  for (const s of lucca.sangue) {
    const f = s.f, ke = kz * (f.escala || 1), q = f.spr.quadro, [zx, zy] = telaDe(s.x, s.y), r = [zx - f.spr.pe[0] * ke, zy - f.spr.pe[1] * ke, q[0] * ke, q[1] * ke];
    if (s.t < 0) { ctx.globalCompositeOperation = 'source-over'; desenharFigura(f, r, ke, true); continue; }   // o laser ainda não chegou
    const S = SANGUE, u = s.t / S.dura;
    if (s.t < S.silhueta * 1.6) {   // a silhueta: o desenho dele pintado de sangue, com brilho
      const w = Math.ceil(r[2]), h = Math.ceil(r[3]); if (telaSangue.width < w || telaSangue.height < h) { telaSangue.width = Math.max(w, telaSangue.width); telaSangue.height = Math.max(h, telaSangue.height); }
      ctxSangue.clearRect(0, 0, telaSangue.width, telaSangue.height); ctxSangue.globalCompositeOperation = 'source-over'; ctxSangue.save();
      if (f.espelhar) { ctxSangue.translate(w, 0); ctxSangue.scale(-1, 1); }
      ctxSangue.drawImage(f.img, f.quadro * q[0], f.linha * q[1], q[0], q[1], 0, 0, w, h); ctxSangue.restore();
      ctxSangue.globalCompositeOperation = 'source-in'; const gg = ctxSangue.createLinearGradient(0, 0, 0, h); gg.addColorStop(0, '#d0101a'); gg.addColorStop(1, '#6a0008'); ctxSangue.fillStyle = gg; ctxSangue.fillRect(0, 0, w, h);
      const v = Math.max(0, 1 - s.t / (S.silhueta * 1.6)), cresce = 1 + 0.12 * s.t / S.silhueta, ox = zx + (r[0] - zx) * cresce, oy = zy + (r[1] - zy) * cresce;
      ctx.globalCompositeOperation = 'source-over'; ctx.globalAlpha = v; ctx.drawImage(telaSangue, 0, 0, w, h, ox, oy, w * cresce, h * cresce);
      ctx.globalCompositeOperation = 'lighter'; ctx.globalAlpha = 0.55 * v; ctx.drawImage(telaSangue, 0, 0, w, h, ox, oy, w * cresce, h * cresce);
    }
    ctx.globalCompositeOperation = 'lighter';   // clarão vermelho
    const [cx, cy] = telaDe(s.x, s.y, 0.9), R = (0.5 + 1.1 * u) * ppm, g = ctx.createRadialGradient(cx, cy, 0, cx, cy, R);
    g.addColorStop(0, `rgba(255,120,90,${0.75 * (1 - u)})`); g.addColorStop(0.5, `rgba(220,20,20,${0.45 * (1 - u)})`); g.addColorStop(1, 'rgba(120,0,0,0)'); ctx.globalAlpha = 1; ctx.fillStyle = g; ctx.beginPath(); ctx.arc(cx, cy, R, 0, Math.PI * 2); ctx.fill();
    const tt = Math.max(0, s.t - S.silhueta * 0.5);   // gotas voando pra todo lado (caem com o peso)
    for (const d of s.gotas) {
      const [gx, gy] = telaDe(s.x, s.y, d.h), px = gx + d.dx * tt * ppm, py = gy + (d.dy * tt + 0.5 * S.peso * tt * tt) * ppm, rr = d.r * ppm * (1 - 0.4 * u);
      ctx.globalCompositeOperation = 'source-over'; ctx.globalAlpha = Math.min(1, 1.4 * (1 - u)); ctx.fillStyle = '#8a0010'; ctx.beginPath(); ctx.arc(px, py, rr, 0, Math.PI * 2); ctx.fill();
      ctx.globalCompositeOperation = 'lighter'; ctx.globalAlpha = 0.5 * (1 - u); ctx.fillStyle = '#ff3a30'; ctx.beginPath(); ctx.arc(px, py, rr * 0.6, 0, Math.PI * 2); ctx.fill();
    }
  }
  ctx.globalCompositeOperation = 'source-over'; ctx.globalAlpha = 1;
}

// desenho: os riscos do laser, as sentex e o drone (por cima das figuras: ele voa)
function desenharLucca() {
  const ppm = C.px_por_metro, T = performance.now() / 1000;
  if (lucca.sangue.length) { ctx.save(); desenharSangueLucca(ppm); ctx.restore(); }
  ctx.save(); ctx.globalCompositeOperation = 'lighter'; ctx.lineCap = 'round';
  for (const r of lucca.raios) {
    const R = LUCCA.raio, frente = Math.min(r.dist, r.anda), tras = Math.max(0, frente - R.rastro * (r.forte ? 1.4 : 1)), chegou = r.chegouT !== null, pos = chegou ? r.t - r.chegouT : 0;   // o raio andando: da cauda até a ponta
    if (r.braco && !r.preso) {   // prende a saída na ponta do propulsor (do jeito que está desenhado agora), presa ao mapa
      const quem = r.de || raf, B = r.de ? r.de.prop : propulsorDoLucca(), [px, py] = telaDe(B && r.de ? B.x : quem.x, B && r.de ? B.y : quem.y);
      if (B) r.preso = { x: r.de ? B.x : raf.x, y: r.de ? B.y : raf.y, ox: B.ponta[0] - px, oy: B.ponta[1] - py };
      else if (r.t > 0.05) { const [qx, qy] = telaDe(r.x0, r.y0, r.z0); r.preso = { x: quem.x, y: quem.y, ox: qx - px, oy: qy - py }; }   // sem a pose do tiro (andando no especial): da mão
      else continue;
    }
    const [ax, ay] = r.preso ? (([px, py]) => [px + r.preso.ox, py + r.preso.oy])(telaDe(r.preso.x, r.preso.y)) : telaDe(r.x0, r.y0, r.z0);
    const [bx, by] = telaDe(r.x1, r.y1, r.braco ? r.h : r.z1);   // até o peito do zumbi
    const em = f => [ax + (bx - ax) * f / r.dist, ay + (by - ay) * f / r.dist];
    const [x0, y0] = em(chegou ? Math.max(tras, frente - R.rastro * (1 - pos / R.some)) : tras), [x1, y1] = em(frente);
    const a = chegou ? Math.max(0, 1 - pos / R.some) : 1, w = R.largura * ppm * (r.forte ? 2.2 : 1);
    if (chegou) { const u = pos / R.estoura; if (u < 1) estourinho(x1, y1, u, r, ppm); }   // Carlos 22/12: chegou no zumbi = explosãozinha azul bem pequena
    if (a <= 0) continue;
    ctx.globalAlpha = 0.45 * a; ctx.strokeStyle = r.cor.brilho; ctx.lineWidth = w * 2.6; ctx.beginPath(); ctx.moveTo(x0, y0); ctx.lineTo(x1, y1); ctx.stroke();
    ctx.globalAlpha = 0.9 * a; ctx.strokeStyle = r.cor.meio; ctx.lineWidth = w; ctx.beginPath(); ctx.moveTo(x0, y0); ctx.lineTo(x1, y1); ctx.stroke();
    ctx.globalAlpha = a; ctx.strokeStyle = r.cor.miolo; ctx.lineWidth = w * 0.35; ctx.beginPath(); ctx.moveTo(x0, y0); ctx.lineTo(x1, y1); ctx.stroke();
    ctx.globalAlpha = a; ctx.fillStyle = r.cor.miolo; ctx.beginPath(); ctx.arc(x1, y1, w * 0.9, 0, Math.PI * 2); ctx.fill();   // a ponta do raio
  }
  ctx.restore(); ctx.globalAlpha = 1;
  if (typeof juntos !== 'undefined' && juntos.ativo) for (const o of Object.values(juntos.outros)) if (o.drone && !o.saiu && o.s === 0) desenharDrone(o.drone);   // drone do amigo Lucca
  const S = LUCCA.sentex;
  for (const s of [...lucca.sentexAmigos, ...(ehLucca() && jogando ? lucca.sentex : [])]) {
    if (s.t < 0) continue;
    const u = Math.min(1, s.t / S.voo), x = s.x0 + (s.x - s.x0) * u, y = s.y0 + (s.y - s.y0) * u, z = (1 - u) * LUCCA.drone.altura + Math.sin(u * Math.PI) * 0.8;
    const [sx, sy] = telaDe(x, y), [px, py] = telaDe(x, y, z), r = S.tamanho * ppm;
    ctx.globalAlpha = 0.35; ctx.fillStyle = '#000'; ctx.beginPath(); ctx.ellipse(sx, sy, r, r * 0.5, 0, 0, Math.PI * 2); ctx.fill(); ctx.globalAlpha = 1;
    ctx.fillStyle = '#2b2f36'; ctx.strokeStyle = '#11141a'; ctx.lineWidth = 0.02 * ppm; ctx.beginPath(); ctx.ellipse(px, py, r, r * 0.75, 0, 0, Math.PI * 2); ctx.fill(); ctx.stroke();
    const pisca = (T * (u >= 1 ? 6 : 3)) % 1 < 0.5;   // luz piscando (mais rápido no chão)
    ctx.fillStyle = pisca ? '#ff3a2a' : '#5ae8ff'; ctx.beginPath(); ctx.arc(px, py - r * 0.15, r * 0.3, 0, Math.PI * 2); ctx.fill();
    if (u >= 1) { ctx.strokeStyle = pisca ? '#ff3b2a88' : '#ff3b2a33'; ctx.lineWidth = 0.05 * ppm; caminhoDoCirculo(s.x, s.y, S.raio); ctx.stroke(); }   // o alcance no chão
  }
  if (ehLucca() && jogando && !raf.morto && lucca.drone) desenharDrone(lucca.drone);
}
function desenharDrone(d) {
  const ppm = C.px_por_metro, D = LUCCA.drone, [sx, sy] = telaDe(d.x, d.y), [x, y] = telaDe(d.x, d.y, D.altura + Math.sin(d.t * 3) * D.balanca), h = D.tamanho * ppm;
  ctx.globalAlpha = 0.25; ctx.fillStyle = '#000'; ctx.beginPath(); ctx.ellipse(sx, sy, h * 0.45, h * 0.2, 0, 0, Math.PI * 2); ctx.fill(); ctx.globalAlpha = 1;   // sombra no chão
  if (lucca.img) {
    const w = h * lucca.img.width / lucca.img.height;
    ctx.save(); ctx.translate(x, y); if (d.olha < 0) ctx.scale(-1, 1); ctx.drawImage(lucca.img, -w / 2, -h / 2, w, h); ctx.restore();
  } else {   // sem o desenho ainda: um drone simples
    ctx.fillStyle = '#30353d'; ctx.beginPath(); ctx.ellipse(x, y, h * 0.32, h * 0.2, 0, 0, Math.PI * 2); ctx.fill();
    for (const [ox, oy] of [[-0.45, -0.2], [0.45, -0.2], [-0.45, 0.18], [0.45, 0.18]]) { ctx.strokeStyle = '#5ae8ffaa'; ctx.lineWidth = 0.03 * ppm; ctx.beginPath(); ctx.ellipse(x + ox * h, y + oy * h, h * 0.2, h * 0.08, 0, 0, Math.PI * 2); ctx.stroke(); }
    ctx.fillStyle = '#5ae8ff'; ctx.beginPath(); ctx.arc(x, y, h * 0.07, 0, Math.PI * 2); ctx.fill();
  }
}
