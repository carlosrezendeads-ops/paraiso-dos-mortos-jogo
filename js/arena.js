// Paraíso dos Mortos — ARENA DO CHEFÃO (Carlos 23/12): na primeira vez que o jogador chega a ARENA.perto m do chefão, ele dá uma
// cotovelada no chão (chefao.js 'cotovelada') e ali, em volta DELE, abre um círculo de 25 m: o chão treme, trinca em círculo, sobe fumaça,
// ficam X vermelhos e caveiras marcados no chão e sobem faíscas vermelhas da borda. Quem está dentro não sai até o chefão cair
// (quem estava fora é puxado pra dentro); zumbis e o chefão entram e saem à vontade, e os reforços continuam chegando.
// Fugiu do chefão por ARENA.fuga s sem a arena abrir: ele corre atrás até alcançar e abre (chefao.js).
// O desenho do chão é feito UMA vez numa imagem pronta deitada no chão (mesma conta do telaDe); a cada quadro só a fumaça e as faíscas mexem.
// Usa raf, zumbis, onda, ehChefe, ctx, EX, EY, EZ, telaDe, solidos, lojaDe (jogo.js, poderes.js, lojas.js).
'use strict';

const ARENA = { raio: 12.5,   // m: 25 m de uma ponta à outra
  perto: 11,       // m do chefão: a 1ª vez que o jogador chega a essa distância, ele abre a arena (a câmera mostra os dois)
  fuga: 30,        // s fugindo (sem a arena abrir): o chefão corre atrás até alcançar
  corpo: 0.45,     // m do jogador até a borda (o corpo não passa da linha)
  abre: 0.45,      // s do trincado correndo do centro até a borda
  some: 2,         // s apagando depois que o chefão cai
  alturaPredio: 3, // m: até essa altura um prédio esconde o chão atrás dele (lá a marca não é pintada)
  faiscas: 45,     // faíscas novas por segundo na borda
  fumaca: 36,     // bolas de fumaça na hora da pancada
  municao: 20 };   // s: Carlos 23/12 (equilíbrio): a cada 20 s cai 1 munição de pistola dentro da arena
const arena = { ativa: false, feita: false, x: 0, y: 0, t: 0, luz: 0, img: null, aviso: 0, bala: 0, faiscas: [], fumacas: [] };

// a câmera mostra o jogador e o chefão juntos enquanto ele arma a cotovelada e um pouco depois da pancada (jogo.js)
const chefeNaCotovelada = () => zumbis.find(z => ehChefe(z) && z.estado !== 'morto' && ((z.acao && z.acao.tipo === 'cotovelada') || (arena.ativa && arena.t < 1.2 && Math.hypot(z.x - arena.x, z.y - arena.y) < 1)));
const chefeVivo = () => zumbis.some(z => ehChefe(z) && z.estado !== 'morto');
function abrirArena(x, y) {
  Object.assign(arena, { ativa: true, feita: true, x, y, t: 0, luz: 1, img: fazerArena(x, y), aviso: 0, bala: 0 });
  tremor = Math.max(tremor, 1.1); if (typeof vibrar === 'function') vibrar(500); tocarSom('explosao', 1, null, 0.5); tocarSom('explosao', 0.6, null, 0.35);
  for (let i = 0; i < ARENA.fumaca; i++) { const a = i / ARENA.fumaca * 6.283 + Math.random() * 0.2, r = ARENA.raio * (0.15 + Math.random() * 0.9);
    arena.fumacas.push({ x: x + Math.cos(a) * r, y: y + Math.sin(a) * r, z: 0, t: -r / ARENA.raio * ARENA.abre, vida: 1.6 + Math.random() * 1.2, tam: 0.8 + Math.random() * 1.2 }); }
  anunciar('NÃO HÁ SAÍDA!');
  const d = Math.hypot(raf.x - x, raf.y - y), max = ARENA.raio - ARENA.corpo;   // quem estava fora é puxado pra dentro
  if (d > max) { raf.x = x + (raf.x - x) / d * max; raf.y = y + (raf.y - y) / d * max; }
}
function atualizarArena(dt) {
  if (arena.ativa && (!chefeVivo() || placar.concluida)) arena.ativa = false;   // o chefão caiu: a marca apaga devagar
  if (!arena.ativa && arena.feita && !chefeVivo() && !onda.fila.some(f => f.tipo === 'chefao')) arena.feita = false;   // próximo chefão abre outra
  arena.t += dt; arena.luz = arena.ativa ? 1 : Math.max(0, arena.luz - dt / ARENA.some);
  if (arena.ativa && !ehConvidado()) soltarMunicaoArena(dt);   // multiplayer: quem solta é o anfitrião, cai pra todos
  if (!arena.luz) { arena.faiscas.length = 0; arena.fumacas.length = 0; arena.img = null; }
  if (arena.luz) for (let n = ARENA.faiscas * dt * arena.luz + Math.random(); n >= 1; n--) { const a = Math.random() * 6.283;   // faíscas vermelhas subindo da borda
    arena.faiscas.push({ x: arena.x + Math.cos(a) * ARENA.raio, y: arena.y + Math.sin(a) * ARENA.raio, z: 0, vz: 1.2 + Math.random() * 1.8, t: 0, vida: 0.7 + Math.random() * 0.7 }); }
  for (let i = arena.faiscas.length - 1; i >= 0; i--) { const f = arena.faiscas[i]; f.t += dt; f.z += f.vz * dt; if (f.t > f.vida) arena.faiscas.splice(i, 1); }
  for (let i = arena.fumacas.length - 1; i >= 0; i--) { const f = arena.fumacas[i]; f.t += dt; if (f.t > 0) f.z += 0.9 * dt; if (f.t > f.vida) arena.fumacas.splice(i, 1); }
  if (!arena.ativa || raf.morto) return;
  const dx = raf.x - arena.x, dy = raf.y - arena.y, d = Math.hypot(dx, dy), max = ARENA.raio - ARENA.corpo;
  arena.aviso = Math.max(0, arena.aviso - dt);
  if (d > max) {   // tentou passar da linha: volta pra borda
    raf.x = arena.x + dx / d * max; raf.y = arena.y + dy / d * max;
    if (!arena.aviso) { arena.aviso = 1.5; popups.push({ x: raf.x, y: raf.y, txt: 'não dá pra fugir!', t: -0.3, cor: '#ff6a5a' }); }
  }
}

// munição na arena (Carlos 23/12, equilíbrio): sem ela a pistola não serve contra o chefão. Cai no chão como item solto (suprimentos.js itensChao),
// longe do jogador e fora de parede; só uma de cada vez esperando alguém pegar
function soltarMunicaoArena(dt) {
  if ((arena.bala += dt) < ARENA.municao) return; arena.bala = 0;
  if (itensChao.some(it => it.arena)) return;
  for (let k = 0; k < 12; k++) {
    const a = Math.random() * 6.283, r = 3 + Math.random() * (ARENA.raio - 5), p = { x: arena.x + Math.cos(a) * r, y: arena.y + Math.sin(a) * r };
    if (Math.hypot(p.x - raf.x, p.y - raf.y) < 3) continue;
    resolver(p, 0.3); if (Math.hypot(p.x - arena.x, p.y - arena.y) > ARENA.raio - 1 || lojaDe(p)) continue;
    const it = { id: novoId(), tipo: 'item', nome: 'municao', n: 1, uso: 0, x: p.x, y: p.y, t: 0, solto: true, longe: true, arena: true }; itensChao.push(it);
    avisarMundo({ t: 'pc', id: it.id, x: it.x, y: it.y, tipo: 'item', nome: 'municao', pacote: { n: 1, uso: 0, cargas: [] } });
    popups.push({ x: p.x, y: p.y, txt: 'munição!', t: 0, cor: '#ffe28a' }); tocarSom('chute', 0.5, p, 1.4); return;
  }
}
// imagem pronta: tudo desenhado em metros, deitado no chão (a transformação é a mesma do telaDe), centro da arena = (0, 0)
function fazerArena(cx, cy) {
  const R = ARENA.raio, m = 1.8, pts = [[-R - m, -R - m], [R + m, -R - m], [-R - m, R + m], [R + m, R + m]].map(([x, y]) => [x * EX[0] + y * EY[0], x * EX[1] + y * EY[1]]);
  const x0 = Math.min(...pts.map(p => p[0])), x1 = Math.max(...pts.map(p => p[0])), y0 = Math.min(...pts.map(p => p[1])), y1 = Math.max(...pts.map(p => p[1]));
  const cv = document.createElement('canvas'); cv.width = Math.ceil(x1 - x0); cv.height = Math.ceil(y1 - y0);
  const g = cv.getContext('2d'); g.setTransform(EX[0], EX[1], EY[0], EY[1], -x0, -y0);
  let sorte = 7; const rnd = () => (sorte = (sorte * 16807) % 2147483647) / 2147483647;
  g.lineCap = g.lineJoin = 'round';
  // sombra avermelhada por dentro, mais forte na borda
  const gr = g.createRadialGradient(0, 0, R * 0.55, 0, 0, R); gr.addColorStop(0, 'rgba(90,0,0,0)'); gr.addColorStop(0.85, 'rgba(110,0,0,.25)'); gr.addColorStop(1, 'rgba(160,10,10,.4)');
  g.fillStyle = gr; g.beginPath(); g.arc(0, 0, R, 0, 7); g.fill();
  // TRINCADO: o círculo é uma rachadura (linha quebrada), com lascas pros dois lados
  const racha = (pontos, larg, cor) => { g.strokeStyle = cor; g.lineWidth = larg; g.beginPath(); pontos.forEach(([x, y], i) => i ? g.lineTo(x, y) : g.moveTo(x, y)); g.stroke(); };
  const anel = []; for (let i = 0; i < 140; i++) { const a = i / 140 * 6.283, r = R + (rnd() - 0.5) * 0.45; anel.push([Math.cos(a) * r, Math.sin(a) * r]); } anel.push(anel[0]);
  racha(anel, 0.5, 'rgba(15,0,0,.85)'); racha(anel, 0.2, 'rgba(200,20,15,.95)'); racha(anel, 0.06, 'rgba(255,140,90,.9)');
  for (let i = 0; i < 70; i++) {
    const a = rnd() * 6.283, lado = rnd() < 0.6 ? -1 : 1, L = 0.4 + rnd() * 1.4, p = [[Math.cos(a) * R, Math.sin(a) * R]];
    for (let k = 1; k <= 3; k++) { const r = R + lado * L * k / 3, aa = a + (rnd() - 0.5) * 0.06; p.push([Math.cos(aa) * r, Math.sin(aa) * r]); }
    racha(p, 0.1, 'rgba(20,0,0,.8)'); racha(p, 0.035, 'rgba(220,40,30,.8)');
  }
  // rachaduras saindo do centro (onde o cotovelo bateu) e o buraco da pancada
  for (let i = 0; i < 9; i++) {
    let a = i / 9 * 6.283 + rnd() * 0.5, r = 0.6; const p = [[Math.cos(a) * r, Math.sin(a) * r]], fim = R * (0.25 + rnd() * 0.35);
    while (r < fim) { r += 0.4 + rnd() * 0.6; a += (rnd() - 0.5) * 0.25; p.push([Math.cos(a) * r, Math.sin(a) * r]); }
    racha(p, 0.18, 'rgba(15,0,0,.8)'); racha(p, 0.06, 'rgba(210,30,20,.85)');
  }
  g.fillStyle = 'rgba(10,0,0,.7)'; g.beginPath(); g.arc(0, 0, 0.9, 0, 7); g.fill();
  // X vermelhos pintados no chão, como sangue
  const xis = (x, y, s, rot) => {
    g.save(); g.translate(x, y); g.rotate(rot); g.strokeStyle = 'rgba(150,0,0,.85)'; g.lineWidth = 0.22 * s;
    for (const k of [1, -1]) { g.beginPath(); g.moveTo(-0.6 * s, -0.6 * s * k); g.lineTo(0.6 * s, 0.6 * s * k); g.stroke(); }
    g.fillStyle = 'rgba(120,0,0,.8)'; for (let i = 0; i < 4; i++) { g.beginPath(); g.arc((rnd() - 0.5) * 1.4 * s, (rnd() - 0.5) * 1.4 * s, 0.05 + rnd() * 0.08, 0, 7); g.fill(); }
    g.restore();
  };
  for (let i = 0; i < 14; i++) { const a = (i + rnd() * 0.5) / 14 * 6.283, r = R * (0.42 + rnd() * 0.4); xis(Math.cos(a) * r, Math.sin(a) * r, 0.7 + rnd() * 0.5, rnd() * 0.8 - 0.4); }
  // caveiras horripilantes: crânio rachado, olhos fundos com brasa vermelha, dentes compridos, sangue escorrendo
  const caveira = (x, y, s, rot) => {
    g.save(); g.translate(x, y); g.rotate(rot); g.scale(s, s);
    g.fillStyle = 'rgba(0,0,0,.35)'; g.beginPath(); g.ellipse(0.06, 0.08, 0.62, 0.66, 0, 0, 7); g.fill();
    g.fillStyle = 'rgba(214,200,170,.95)'; g.strokeStyle = 'rgba(40,0,0,.95)'; g.lineWidth = 0.05;
    g.beginPath(); g.moveTo(-0.5, 0.05); g.bezierCurveTo(-0.55, -0.75, 0.55, -0.75, 0.5, 0.05); g.lineTo(0.38, 0.3); g.lineTo(0.3, 0.55); g.lineTo(-0.3, 0.55); g.lineTo(-0.38, 0.3); g.closePath(); g.fill(); g.stroke();
    g.strokeStyle = 'rgba(60,10,5,.9)'; g.lineWidth = 0.035; g.beginPath(); g.moveTo(0.1, -0.58); g.lineTo(0.02, -0.4); g.lineTo(0.12, -0.3); g.lineTo(0.04, -0.18); g.stroke();
    for (const k of [-1, 1]) {
      g.fillStyle = 'rgba(25,0,0,.98)'; g.beginPath(); g.ellipse(k * 0.2, -0.04, 0.15, 0.17, k * 0.35, 0, 7); g.fill();
      const b = g.createRadialGradient(k * 0.2, -0.03, 0, k * 0.2, -0.03, 0.1); b.addColorStop(0, 'rgba(255,90,40,1)'); b.addColorStop(1, 'rgba(180,0,0,0)'); g.fillStyle = b; g.beginPath(); g.arc(k * 0.2, -0.03, 0.1, 0, 7); g.fill();
    }
    g.fillStyle = 'rgba(25,0,0,.95)'; g.beginPath(); g.moveTo(0, 0.12); g.lineTo(-0.08, 0.27); g.lineTo(0.08, 0.27); g.closePath(); g.fill(); g.fillRect(-0.28, 0.33, 0.56, 0.08);
    g.fillStyle = 'rgba(230,220,195,.95)'; for (let k = -3; k <= 3; k++) { g.beginPath(); g.moveTo(k * 0.075 - 0.03, 0.33); g.lineTo(k * 0.075 + 0.03, 0.33); g.lineTo(k * 0.075, 0.47 + (k % 2 ? 0.05 : 0)); g.closePath(); g.fill(); }
    g.fillStyle = 'rgba(130,0,0,.85)'; for (let i = 0; i < 3; i++) { g.beginPath(); g.ellipse((rnd() - 0.5) * 0.5, 0.6 + rnd() * 0.25, 0.04, 0.09, 0, 0, 7); g.fill(); }
    g.restore();
  };
  for (let i = 0; i < 10; i++) { const a = (i + 0.5) / 10 * 6.283; caveira(Math.cos(a) * (R + 1), Math.sin(a) * (R + 1), 1.05, a + Math.PI / 2); }
  for (let i = 0; i < 5; i++) { const a = (i + rnd() * 0.6) / 5 * 6.283, r = R * (0.3 + rnd() * 0.35); caveira(Math.cos(a) * r, Math.sin(a) * r, 0.8 + rnd() * 0.3, rnd() * 6.283); }
  // onde tem prédio, parede ou loja a marca não aparece: nem no chão dele, nem no chão que fica escondido atrás dele na tela
  // (um ponto do chão fica atrás de um prédio de altura h se o prédio está em (x, y) + h * atras)
  const dt0 = EX[0] * EY[1] - EY[0] * EX[1], atras = [-(EZ[0] * EY[1] - EY[0] * EZ[1]) / dt0, -(EX[0] * EZ[1] - EZ[0] * EX[1]) / dt0];
  const perto = solidos.filter(s => s.caixa ? s.caixa[1] > cx - R - 8 && s.caixa[0] < cx + R + 8 && s.caixa[3] > cy - R - 8 && s.caixa[2] < cy + R + 8 : Math.hypot(s.ponto[0] - cx, s.ponto[1] - cy) < R + 8);
  const solido = (x, y) => perto.some(s => s.caixa ? x > s.caixa[0] && x < s.caixa[1] && y > s.caixa[2] && y < s.caixa[3] : Math.hypot(x - s.ponto[0], y - s.ponto[1]) < s.ponto[2]);
  const tapado = (wx, wy) => { for (let h = 0; h <= ARENA.alturaPredio; h += 0.5) { const px = wx + atras[0] * h, py = wy + atras[1] * h; if (solido(px, py) || lojaDe({ x: px, y: py })) return true; } return false; };
  g.globalCompositeOperation = 'destination-out'; g.fillStyle = '#000'; const P = 0.3;
  for (let y = -R - m; y < R + m; y += P) for (let x = -R - m; x < R + m; x += P) if (x * x + y * y < (R + m) ** 2 && tapado(cx + x + P / 2, cy + y + P / 2)) g.fillRect(x - 0.01, y - 0.01, P + 0.02, P + 0.02);
  g.globalCompositeOperation = 'source-over';
  return { cv, x0, y0 };
}
// no chão (depois do sangue): a marca; na hora da pancada o trincado corre do centro até a borda e o desenho treme
function desenharArena() {
  if (!arena.luz || !arena.img) return;
  const [cx, cy] = telaDe(arena.x, arena.y), I = arena.img, u = Math.min(1, arena.t / ARENA.abre), tr = arena.t < 0.6 ? (Math.random() - 0.5) * 6 * (1 - arena.t / 0.6) : 0;
  ctx.save(); ctx.globalAlpha = arena.luz * (0.88 + 0.12 * Math.sin(arena.t * 3));
  if (u < 1) { const r = ARENA.raio * u + 1.8; ctx.beginPath(); for (let i = 0; i <= 40; i++) { const a = i / 40 * 6.283, [x, y] = telaDe(arena.x + Math.cos(a) * r, arena.y + Math.sin(a) * r); i ? ctx.lineTo(x, y) : ctx.moveTo(x, y); } ctx.clip(); }
  ctx.drawImage(I.cv, cx + I.x0 + tr, cy + I.y0); ctx.restore();
}
// por cima de tudo: a fumaça da pancada e as faíscas vermelhas subindo da borda
function desenharArenaNoAr() {
  if (!arena.faiscas.length && !arena.fumacas.length) return;
  const m = C.px_por_metro;
  for (const f of arena.fumacas) { if (f.t < 0) continue; const u = f.t / f.vida, [x, y] = telaDe(f.x, f.y, f.z), r = f.tam * m * (0.5 + u);
    ctx.fillStyle = `rgba(55,40,38,${0.5 * (1 - u)})`; ctx.beginPath(); ctx.arc(x, y, r, 0, 7); ctx.fill(); }
  ctx.save(); ctx.globalCompositeOperation = 'lighter'; ctx.lineCap = 'round'; ctx.lineWidth = 2.2;
  for (const f of arena.faiscas) { const u = f.t / f.vida, [x, y] = telaDe(f.x, f.y, f.z), [, y2] = telaDe(f.x, f.y, Math.max(0, f.z - 0.25));
    ctx.strokeStyle = `rgba(255,${Math.round(60 + 80 * (1 - u))},40,${((1 - u) * arena.luz).toFixed(2)})`; ctx.beginPath(); ctx.moveTo(x, y); ctx.lineTo(x, y2); ctx.stroke(); }
  ctx.restore();
}
