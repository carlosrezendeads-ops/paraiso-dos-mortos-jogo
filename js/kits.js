// Paraíso dos Mortos — CAIXA DE PRIMEIROS SOCORROS (Carlos 08/12)
// Cai de um dos zumbis mortos (sorteado) nas ondas 3, 5, 7 (1 caixa) e 9 (2 caixas). Fica girando, subindo e descendo.
// Pegou: GUARDA (Carlos 09/12). Aparece o botão da caixinha em cima do da mochila, com a quantidade (2, 3...). Tocou no botão: usa, +60% da vida. A caixa é desenhada em 3D aqui mesmo, sem imagem.
'use strict';

const KIT = { ondas: { 3: 1, 5: 1, 7: 1, 9: 2 }, cura: 0.6, pega: 0.8, giro: 1.6, sobe: 0.14, caixa: [0.27, 0.15, 0.31] };   // parte da vida cheia; m; rad/s; m; metade da largura, metade da fundura e altura (m)
const kits = [];
let kitsGuardados = 0;
const btKit = document.getElementById('btKit');
function mostrarKits() {
  btKit.hidden = !kitsGuardados; btKit.querySelector('b').textContent = kitsGuardados > 1 ? kitsGuardados : '';
}
function usarKit() {
  if (!kitsGuardados || raf.morto || pausado()) return;
  const veneno = raf.veneno > 0;   // Carlos 16/12: SÓ o kit tira o veneno (o lanche cura vida, mas o veneno continua)
  if (raf.vida >= CFG.vida && !veneno) return popups.push({ x: raf.x, y: raf.y, txt: 'vida cheia', t: 0, cor: '#ffe28a' });
  kitsGuardados--; mostrarKits(); raf.veneno = 0;
  if (veneno) popups.push({ x: raf.x, y: raf.y, txt: 'VENENO CURADO', t: -0.5, cor: '#7dff8a' });
  raf.vida = Math.min(CFG.vida, raf.vida + CFG.vida * KIT.cura); tocarSom('cura', 0.8);
  popups.push({ x: raf.x, y: raf.y, txt: '+' + KIT.cura * 100 + '% VIDA', t: 0, cor: '#7dff8a' });
}
btKit.addEventListener('pointerdown', e => { e.preventDefault(); e.stopPropagation(); usarKit(); });
function sortearKits(n, total) {   // qual morte da onda solta a caixa (1ª, 2ª, 3ª...)
  onda.mortes = 0; onda.kits = embaralhar([...Array(total).keys()]).slice(0, KIT.ondas[n] || 0);
}
function talvezSoltarKit(z) {
  if (ehConvidado()) return;   // multiplayer: quem sorteia é o anfitrião, e cai pra todos
  if (!z.deFora || !onda.kits.includes(onda.mortes++)) return;
  const b = z.porta, p = { x: z.x, y: z.y };
  if (b) [p.x, p.y] = naCerca(b, b.L / 2, -1.2);   // morreu do lado de fora: cai do lado de dentro
  else resolver(p, 0.5);
  const k = { id: novoId(), x: p.x, y: p.y, t: 0, kit: true }; kits.push(k); avisarMundo({ t: 'k', id: k.id, x: k.x, y: k.y });
}
function atualizarKits(dt) {
  for (let i = kits.length - 1; i >= 0; i--) {
    const k = kits[i]; k.t += dt;
    if (raf.morto || k.t < 0.5 || Math.hypot(raf.x - k.x, raf.y - k.y) > KIT.pega) continue;
    kits.splice(i, 1); avisarMundo({ t: 'kp', id: k.id }); kitsGuardados++; mostrarKits(); tocarSom('cura', 0.5, null, 1.4);
    popups.push({ x: raf.x, y: raf.y, txt: '+1 caixinha de remédio', t: 0, cor: '#7dff8a' });
  }
}
// uma face da caixa: 42 x 24 pontos, com a cruz vermelha (frente e trás) ou lisa
function faceKit(cruz, base) {
  const c = document.createElement('canvas'), x = c.getContext('2d'); c.width = 42; c.height = 24;
  const r = (cor, ...q) => { x.fillStyle = cor; x.fillRect(...q); };
  r('#4a4a46', 0, 0, 42, 24); r(base, 1, 1, 40, 22); r('#ffffff', 1, 1, 40, 1); r('#b9b8ad', 1, 21, 40, 2); r('#8f8e85', 1, 7, 40, 1);
  for (const [a, b, w] of [[4, 18, 5], [33, 4, 4], [30, 16, 7], [9, 4, 3]]) r('#cfcab8', a, b, w, 1);   // sujeirinha
  if (cruz) { r('#7c0f0c', 17, 3, 8, 18); r('#7c0f0c', 12, 8, 18, 8); r('#d3241d', 18, 4, 6, 16); r('#d3241d', 13, 9, 16, 6); r('#f0564c', 18, 4, 6, 1); r('#f0564c', 13, 9, 5, 1); r('#6d6d68', 5, 6, 4, 4); r('#6d6d68', 33, 6, 4, 4); }
  return c;
}
let FACES = null;
function desenharKit(k) {
  FACES = FACES || { frente: faceKit(true, '#f3f1e8'), lado: faceKit(false, '#d5d3c8'), cima: faceKit(true, '#ffffff') };
  const [L, F, A] = KIT.caixa, nasce = Math.min(1, k.t / 0.35), a = k.t * KIT.giro, z0 = 0.3 + Math.sin(k.t * 2.2) * KIT.sobe + (1 - nasce) * 0.8, c = Math.cos(a), s = Math.sin(a);
  const P = (u, v, z) => telaDe(k.x + u * c - v * s, k.y + u * s + v * c, z0 + z), [cx, cy] = telaDe(k.x, k.y), m = C.px_por_metro;
  ctx.save(); ctx.globalAlpha = nasce;
  const g = ctx.createRadialGradient(cx, cy, 0, cx, cy, m); g.addColorStop(0, 'rgba(255,255,255,.35)'); g.addColorStop(1, 'rgba(255,255,255,0)');   // clarão no chão: dá pra achar de longe
  ctx.save(); ctx.translate(0, cy / 2); ctx.scale(1, 0.5); ctx.fillStyle = g; ctx.beginPath(); ctx.arc(cx, cy, m, 0, 7); ctx.fill(); ctx.restore();
  ctx.fillStyle = 'rgba(0,0,0,.35)'; ctx.beginPath(); ctx.ellipse(cx, cy, 0.42 * m, 0.21 * m, 0, 0, 7); ctx.fill();
  const face = (img, o, dir, baixo) => {   // o = canto de cima à esquerda; dir e baixo = os cantos vizinhos
    ctx.save(); ctx.transform((dir[0] - o[0]) / 42, (dir[1] - o[1]) / 42, (baixo[0] - o[0]) / 24, (baixo[1] - o[1]) / 24, o[0], o[1]); ctx.imageSmoothingEnabled = false; ctx.drawImage(img, 0, 0, 42, 24); ctx.restore();
  };
  const lados = [[-L, F, L, F, 'frente'], [L, F, L, -F, 'lado'], [L, -F, -L, -F, 'frente'], [-L, -F, -L, F, 'lado']];
  for (const [u0, v0, u1, v1, f] of lados) { const o = P(u0, v0, A), d = P(u1, v1, A); if (d[0] > o[0]) face(FACES[f], o, d, P(u0, v0, 0)); }   // só as faces viradas pra câmera
  face(FACES.cima, P(-L, -F, A), P(L, -F, A), P(-L, F, A));
  ctx.restore();
}
