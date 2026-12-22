// Paraíso dos Mortos — LUCCA, o menino ciborgue (Carlos 22/12).
// LASER no braço robô (ARMAS.laser, zumbis.js): não gasta munição, mata igual a pistola do Carlos e acerta de longe.
// CHAVINHA (#btLaser): ligada = sem arma na mão ele atira o laser; desligada = soca. Toda partida começa ligada.
// DRONE: segue o Lucca com um leve atraso e, a cada 2 s, atira sozinho no zumbi mais perto (não se controla).
// ESPECIAL "SOBRECARGA" (especial.js chama luccaEspecial): 10 s com o laser 3x mais rápido, 70% de chance de matar na hora,
// fogo azul maior e mais comprido, zumbi atingido explode em sangue e o Lucca anda 2x mais rápido.
// No fim, o Lucca fica TRAVADO e o drone joga 5 SENTEX em volta dele, uma por vez, todas no chão em 2 s; aí explodem juntas
// (granada.js explodirGranada, raio grande, sem machucar o Lucca).
// Usa raf, zumbis, ARMAS, alvoDoTiro, golpearZumbis, telaDe, ctx, C, tocarSom, esp/ESP_CFG (jogo.js, zumbis.js, armas.js, especial.js).
'use strict';

const LUCCA = {
  drone: { cada: 2, alcance: 8, segue: 2.2, atras: 1.1, lado: 0.9, altura: 2.1, tamanho: 0.75, balanca: 0.08 },   // s; m; segue = quão rápido alcança (maior = menos atraso)
  raio: { vel: 60, rastro: 2.2, some: 0.06, largura: 0.07 },   // Carlos 22/12: o tiro VIAJA do braço até o zumbi, bem rápido (m/s), com um rastro de 'rastro' m; some = s apagando depois de chegar
  sentex: { n: 5, tempo: 2, voo: 0.35, longe: 3, raio: 3.6, tamanho: 0.2, depois: 0.35 },   // 5 em 2 s; longe = m do Lucca até cada uma; raio = m que cada explosão pega
};
const lucca = { laser: true, drone: null, raios: [], sentex: [], fim: null, img: null };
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
  lucca.laser = true; lucca.drone = null; lucca.raios.length = 0; lucca.sentex.length = 0; lucca.fim = null; mostrarChave();
  if (ehLucca() && !lucca.img) carregar(`assets/lucca/drone.${EXT_DESENHO}`).then(im => { lucca.img = im; }).catch(() => {});
}

// risco azul do tiro (do braço ou do drone) até o zumbi, ou até o alcance na frente
function luccaRaio(x0, y0, z0, alvo, forte = false, doDrone = false) {
  const alcance = ARMAS.laser.alcance;
  let x1, y1, z1 = 1;
  if (alvo) { x1 = alvo.x; y1 = alvo.y; }
  else { const [fx, fy] = frenteDoRafael(); x1 = x0 + fx * alcance; y1 = y0 + fy * alcance; z1 = z0; }
  const dist = Math.hypot(x1 - x0, y1 - y0) || 0.1, r = { x0, y0, z0, x1, y1, z1, t: 0, forte, dist, dura: dist / LUCCA.raio.vel + LUCCA.raio.some };
  // Carlos 22/12: o laser sai da PONTA DO PROPULSOR desenhado no braço (medida em cada folha do laser: 'ponta' no .json), na linha do braço
  const S = !doDrone && FOL[raf.folha] && FOL[raf.folha].spr, P = S && S.ponta && S.ponta[raf.linha], T = raf.tela;
  if (P && T) { const [px, py] = P[1] || P[0]; r.sx = (px - S.pe[0]) * T.k * (T.esp ? -1 : 1); r.sy = (py - S.pe[1]) * T.k; }
  lucca.raios.push(r);
}
// zumbi morto pelo especial: explode em sangue (sangue pra todo lado, que fica no chão, e o corpo vira ossos na hora)
function explodirEmSangue(z) {
  for (let i = 0; i < 4; i++) { const a = i * Math.PI / 2 + Math.random(); sangrar(z.x, z.y, Math.cos(a), Math.sin(a), true); }
  const T = ZTIPOS[z.tipo]; if (T.chefe || z.estado !== 'morto') return;
  z.esqueleto = T.poder === 'cabeca' || !T.esqueleto ? ZTIPOS.lento.esqueleto : T.esqueleto; z.t = Math.max(z.t, ZCFG.esqueleto + ZCFG.viraEsqueleto);
  lucca.raios.push({ estouro: true, x: z.x, y: z.y, t: 0 });
}

// a cada quadro (jogo.js), depois do movimento
function atualizarLucca(dt) {
  for (let i = lucca.raios.length - 1; i >= 0; i--) if ((lucca.raios[i].t += dt) > (lucca.raios[i].estouro ? 0.3 : lucca.raios[i].dura)) lucca.raios.splice(i, 1);
  if (!ehLucca() || !jogando) return;
  atualizarDrone(dt); atualizarSentex(dt);
}
function atualizarDrone(dt) {
  const D = LUCCA.drone, [fx, fy] = frenteDoRafael();
  const alvoX = raf.x - fx * D.atras + fy * D.lado, alvoY = raf.y - fy * D.atras - fx * D.lado;   // atrás e de lado
  const d = lucca.drone || (lucca.drone = { x: alvoX, y: alvoY, prox: D.cada, t: 0, olha: 1 });
  const k = 1 - Math.exp(-D.segue * dt); d.x += (alvoX - d.x) * k; d.y += (alvoY - d.y) * k; d.t += dt;
  if (raf.morto || lucca.fim || pausado()) return;
  if ((d.prox -= dt) > 0) return;
  let alvo = null, melhor = D.alcance;   // o zumbi mais perto do Lucca que o drone enxerga
  for (const z of zumbis) {
    if (!apanhavel(z)) continue;
    const dz = Math.hypot(z.x - raf.x, z.y - raf.y);
    if (dz < melhor && linhaLivre(d.x, d.y, z.x, z.y)) { melhor = dz; alvo = z; }
  }
  if (!alvo) { d.prox = 0.25; return; }   // ninguém perto: olha de novo logo
  d.prox = D.cada; d.olha = alvo.x - d.x >= 0 ? 1 : -1;
  luccaRaio(d.x, d.y, D.altura, alvo, false, true); tocarSom('tiro', 0.35, d, 2.1);
  golpearZumbis(0, 0, alvo, { ...ARMAS.laser, alcance: 99, drone: true });
}

// ESPECIAL (especial.js): tiros 3x mais rápidos, sozinho no zumbi mais perto (dá pra andar 2x mais rápido atirando)
function luccaEspecial(A, dt) {
  const K = ESP_CFG.lucca, L = ARMAS.laser, cada = L.tempo / K.ritmo;
  if (A.g >= A.prox) {
    const z = alvoDoTiro(L.alcance);
    if (z) {
      A.prox = A.g + cada; virarPro(z); A.tiroT = A.t;
      if (!raf.andando) raf.soco = { t: 0, arma: { ...L, tempo: cada }, alvo: z, anda: true };   // parado: a pose do tiro (andando, as pernas andam)
      clarao = TIRO.clarao; const [bx, by, bz] = bocaDaArma(L); luccaRaio(bx, by, bz, z, true);
      contarTiro(L); tocarSom('tiro', 0.5, null, 1.7 + Math.random() * 0.2); fazerBarulho(raf.x, raf.y, ZCFG.barulho.tiro * (passiva().barulho || 1));
      golpearZumbis(0, 0, z, { ...L, doEspecial: true, headshot: K.mata, critico: 'HEADSHOT!' });
      if (z.estado === 'morto' || z.dano > 0.999) explodirEmSangue(z);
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

// desenho: os riscos do laser, as sentex e o drone (por cima das figuras: ele voa)
function desenharLucca() {
  const ppm = C.px_por_metro, T = performance.now() / 1000;
  ctx.save(); ctx.globalCompositeOperation = 'lighter'; ctx.lineCap = 'round';
  for (const r of lucca.raios) {
    if (r.estouro) {   // explodiu em sangue: um clarão vermelho rápido
      const [x, y] = telaDe(r.x, r.y, 0.9), u = r.t / 0.3, g = ctx.createRadialGradient(x, y, 0, x, y, (0.4 + 0.9 * u) * ppm);
      g.addColorStop(0, `rgba(255,60,40,${0.7 * (1 - u)})`); g.addColorStop(1, 'rgba(160,0,0,0)'); ctx.fillStyle = g; ctx.beginPath(); ctx.arc(x, y, (0.4 + 0.9 * u) * ppm, 0, Math.PI * 2); ctx.fill();
      continue;
    }
    const R = LUCCA.raio, frente = Math.min(r.dist, r.t * R.vel), tras = Math.max(0, frente - R.rastro * (r.forte ? 1.6 : 1)), chegou = r.t * R.vel >= r.dist;   // o raio andando: da cauda até a ponta
    const [ax, ay] = r.sx != null && raf.tela ? [raf.tela.fx + r.sx, raf.tela.fy + r.sy] : telaDe(r.x0, r.y0, r.z0), [bx, by] = telaDe(r.x1, r.y1, r.z1);   // da ponta do braço (acompanha o Lucca) até o alvo
    const em = f => [ax + (bx - ax) * f / r.dist, ay + (by - ay) * f / r.dist];
    const [x0, y0] = em(chegou ? Math.max(tras, frente - R.rastro * (1 - (r.t - r.dist / R.vel) / R.some)) : tras), [x1, y1] = em(frente);
    const a = chegou ? Math.max(0, 1 - (r.t - r.dist / R.vel) / R.some) : 1, w = R.largura * ppm * (r.forte ? 2.2 : 1);
    ctx.globalAlpha = 0.45 * a; ctx.strokeStyle = '#1a8cff'; ctx.lineWidth = w * 2.6; ctx.beginPath(); ctx.moveTo(x0, y0); ctx.lineTo(x1, y1); ctx.stroke();
    ctx.globalAlpha = 0.9 * a; ctx.strokeStyle = '#5ae8ff'; ctx.lineWidth = w; ctx.beginPath(); ctx.moveTo(x0, y0); ctx.lineTo(x1, y1); ctx.stroke();
    ctx.globalAlpha = a; ctx.strokeStyle = '#eaffff'; ctx.lineWidth = w * 0.35; ctx.beginPath(); ctx.moveTo(x0, y0); ctx.lineTo(x1, y1); ctx.stroke();
    ctx.globalAlpha = a; ctx.fillStyle = '#eaffff'; ctx.beginPath(); ctx.arc(x1, y1, w * 0.9, 0, Math.PI * 2); ctx.fill();   // a ponta do raio
    if (chegou) { ctx.globalAlpha = 0.8 * a; ctx.fillStyle = '#9af4ff'; ctx.beginPath(); ctx.arc(x1, y1, w * 2.2, 0, Math.PI * 2); ctx.fill(); }   // faísca onde bateu
  }
  ctx.restore(); ctx.globalAlpha = 1;
  if (!ehLucca() || !jogando) return;
  const S = LUCCA.sentex;
  for (const s of lucca.sentex) {
    if (s.t < 0) continue;
    const u = Math.min(1, s.t / S.voo), x = s.x0 + (s.x - s.x0) * u, y = s.y0 + (s.y - s.y0) * u, z = (1 - u) * LUCCA.drone.altura + Math.sin(u * Math.PI) * 0.8;
    const [sx, sy] = telaDe(x, y), [px, py] = telaDe(x, y, z), r = S.tamanho * ppm;
    ctx.globalAlpha = 0.35; ctx.fillStyle = '#000'; ctx.beginPath(); ctx.ellipse(sx, sy, r, r * 0.5, 0, 0, Math.PI * 2); ctx.fill(); ctx.globalAlpha = 1;
    ctx.fillStyle = '#2b2f36'; ctx.strokeStyle = '#11141a'; ctx.lineWidth = 0.02 * ppm; ctx.beginPath(); ctx.ellipse(px, py, r, r * 0.75, 0, 0, Math.PI * 2); ctx.fill(); ctx.stroke();
    const pisca = (T * (u >= 1 ? 6 : 3)) % 1 < 0.5;   // luz piscando (mais rápido no chão)
    ctx.fillStyle = pisca ? '#ff3a2a' : '#5ae8ff'; ctx.beginPath(); ctx.arc(px, py - r * 0.15, r * 0.3, 0, Math.PI * 2); ctx.fill();
    if (u >= 1) { ctx.strokeStyle = pisca ? '#ff3b2a88' : '#ff3b2a33'; ctx.lineWidth = 0.05 * ppm; caminhoDoCirculo(s.x, s.y, S.raio); ctx.stroke(); }   // o alcance no chão
  }
  if (raf.morto) return;
  const d = lucca.drone; if (!d) return;
  const D = LUCCA.drone, [sx, sy] = telaDe(d.x, d.y), [x, y] = telaDe(d.x, d.y, D.altura + Math.sin(d.t * 3) * D.balanca), h = D.tamanho * ppm;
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
