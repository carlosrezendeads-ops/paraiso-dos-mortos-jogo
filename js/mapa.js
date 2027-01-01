// Paraíso dos Mortos — MAPA (Carlos 09/12): o jogador não começa com ele, acha numa caixa (bau.js). Com o mapa na mochila:
// mapinha no canto da tela; tocou nele (ou no mapa da mochila), abre grande com um X pra fechar.
// Bolinha AZUL com setinha azul na frente = Rafael e pra onde ele está virado; bolinhas VERMELHAS = zumbis (o chefão maior).
// O chão e os prédios viram uma imagem pronta (uma pro mapinha, outra pro grande); a cada quadro só as bolinhas são desenhadas.
'use strict';

const elMapa = document.getElementById('mapa'), elMapaGrande = document.getElementById('mapaGrande'), elTelaMapa = document.getElementById('telaMapa');
const MAPAS = [{ c: elMapa, fundo: null }, { c: elTelaMapa, fundo: null }];
let J = null, relogioMapa = 0;   // J = pedaço do cenário que o mapa mostra (px do cenário)
const temMapa = () => inv.includes('mapa');
function mostrarMapa() { const tem = temMapa() && !!C; if (elMapa.hidden === !tem) return; elMapa.hidden = !tem; if (tem) montarMapa(); }
function montarMapa() {   // quando ganha o mapa, abre o grande ou a tela muda de tamanho
  if (!C || !temMapa()) return;
  const P = [], m = 3 * C.px_por_metro;   // a área das cercas + onde os zumbis chegam, com uma margem
  for (const b of BAR) for (const u of [0, b.L]) for (const f of [0, ZCFG.chegada.longe]) P.push(telaDe(...naCerca(b, u, f)));
  const xs = P.map(p => p[0]), ys = P.map(p => p[1]);
  J = { x: Math.min(...xs) - m, y: Math.min(...ys) - m }; J.w = Math.max(...xs) + m - J.x; J.h = Math.max(...ys) + m - J.y;
  elMapa.style.height = Math.round(elMapa.clientWidth * J.h / J.w) + 'px';
  const gw = Math.min(innerWidth * 0.9, (innerHeight * 0.86) * J.w / J.h); elTelaMapa.style.width = gw + 'px'; elTelaMapa.style.height = gw * J.h / J.w + 'px';
  const d = Math.min(devicePixelRatio || 1, 2);
  for (const M of MAPAS) {
    if (M.c === elTelaMapa && !elMapaGrande.classList.contains('aberto')) { M.fundo = null; continue; }
    M.c.width = Math.round(M.c.clientWidth * d); M.c.height = Math.round(M.c.clientHeight * d); if (!M.c.width) continue;
    const f = M.fundo = document.createElement('canvas'); f.width = M.c.width; f.height = M.c.height;
    const g = f.getContext('2d'), k = f.width / J.w, B = C.bloco;
    g.fillStyle = '#1a1c1e'; g.fillRect(0, 0, f.width, f.height); g.setTransform(k, 0, 0, k, -J.x * k, -J.y * k); g.imageSmoothingQuality = 'high';
    imgsChao.forEach((im, i) => { if (im) g.drawImage(im, i % C.blocos[0] * B, Math.floor(i / C.blocos[0]) * B, im.width + 1, im.height + 1); });
    C.objetos.forEach((o, i) => { if (imgsObj[i]) g.drawImage(imgsObj[i], o.x, o.y, o.w, o.h); });
    g.setTransform(1, 0, 0, 1, 0, 0); g.fillStyle = 'rgba(0,0,0,.22)'; g.fillRect(0, 0, f.width, f.height);   // escurece: as bolinhas aparecem mais
  }
  relogioMapa = 1;
}
function desenharMapa(dt) {
  if (!J || elMapa.hidden || (relogioMapa += dt) < 1 / 15) return;   // 15 vezes por segundo basta (e pesa menos)
  relogioMapa = 0;
  for (const M of MAPAS) {
    if (!M.fundo) continue;
    const g = M.c.getContext('2d'), k = M.c.width / J.w, s = M.c.width / 118 * (M.c === elTelaMapa ? 0.45 : 1);   // s: tamanho das bolinhas
    const naTela = (x, y) => { const [px, py] = telaDe(x, y); return [(px - J.x) * k, (py - J.y) * k]; };
    g.drawImage(M.fundo, 0, 0);
    g.fillStyle = '#ff2b1f'; g.beginPath();
    for (const z of zumbis) {
      if (z.estado === 'morto') continue;
      const [x, y] = naTela(z.x, z.y), r = (ehChefe(z) ? 2.8 : 1.5) * s; g.moveTo(x + r, y); g.arc(x, y, r, 0, 7);
    }
    g.fill();
    for (const b of baus) if (b.aereo && !b.aberto) {   // caixa do céu: ponto amarelo brilhando
      const [x, y] = naTela(b.x, b.y), p = 0.5 + 0.5 * Math.sin(performance.now() / 250);
      g.fillStyle = '#ffd23a'; g.shadowColor = '#ffe27a'; g.shadowBlur = (6 + 10 * p) * s / 2; g.beginPath(); g.arc(x, y, (2 + 0.7 * p) * s, 0, 7); g.fill(); g.shadowBlur = 0;
    }
    if (!apocalipse()) for (const l of LOJAS) if (LOJA.libera[l.nome]) cadeadoNoMapa(g, ...naTela(...pontoDaPorta(l, -2)), 3.2 * s, !trancada(l));   // lojas com cadeado (lojas.js), logo pra dentro da porta
    // Rafael: bolinha azul + setinha azul na frente, pra onde ele está virado (dir 0 baixo ... 4 cima; espelho = lado esquerdo)
    const [x, y] = naTela(raf.x, raf.y), a = raf.dir * Math.PI / 4, ux = Math.sin(a) * (raf.espelho ? -1 : 1), uy = Math.cos(a), R = 2.4 * s;
    marcadoresDoMapa(g, naTela, s);   // multiplayer: os amigos, cada um na sua cor (juntos.js)
    g.fillStyle = juntos.ativo ? juntos.cor : '#2f8cff'; g.strokeStyle = '#0b2a66'; g.lineWidth = 0.6 * s;
    g.beginPath(); g.moveTo(x + ux * (R + 4.2 * s), y + uy * (R + 4.2 * s));
    g.lineTo(x + ux * (R + 0.8 * s) - uy * 2.4 * s, y + uy * (R + 0.8 * s) + ux * 2.4 * s); g.lineTo(x + ux * (R + 0.8 * s) + uy * 2.4 * s, y + uy * (R + 0.8 * s) - ux * 2.4 * s); g.closePath(); g.fill(); g.stroke();
    g.beginPath(); g.arc(x, y, R, 0, 7); g.fill(); g.stroke();
  }
}
function abrirMapaGrande(abrir = true) {
  if (abrir && !temMapa()) return;
  elMapaGrande.classList.toggle('aberto', abrir); if (abrir) { montarMapa(); relogioMapa = 1; }
}
elMapa.addEventListener('pointerdown', e => { e.preventDefault(); e.stopPropagation(); abrirMapaGrande(); });
elMapaGrande.addEventListener('pointerdown', e => { e.preventDefault(); if (e.target.id === 'fecharMapa' || e.target === elMapaGrande) abrirMapaGrande(false); });

// cadeado no mapa (Carlos 15/12): fechado = dourado com a alça descida; aberto = verde com a alça levantada e solta de um lado
function cadeadoNoMapa(g, x, y, r, aberto) {
  g.lineWidth = r * 0.32; g.strokeStyle = '#1b1b1b'; g.lineCap = 'round';
  const sobe = aberto ? r * 0.55 : 0, alca = () => { g.beginPath(); g.moveTo(x - r * 0.5, y - r * 0.1); g.lineTo(x - r * 0.5, y - r * 0.55 - sobe); g.arc(x, y - r * 0.55 - sobe, r * 0.5, Math.PI, 0); if (!aberto) g.lineTo(x + r * 0.5, y - r * 0.1); g.stroke(); };
  alca(); g.lineWidth = r * 0.18; g.strokeStyle = aberto ? '#bfe9c4' : '#e9e2c8'; alca();
  g.fillStyle = aberto ? '#3fbf57' : '#e0a92a'; g.strokeStyle = '#1b1b1b'; g.lineWidth = r * 0.14;
  g.beginPath(); g.rect(x - r * 0.8, y - r * 0.15, r * 1.6, r * 1.15); g.fill(); g.stroke();
  g.fillStyle = '#1b1b1b'; g.beginPath(); g.arc(x, y + r * 0.32, r * 0.17, 0, 7); g.fill(); g.fillRect(x - r * 0.07, y + r * 0.35, r * 0.14, r * 0.35);
}
