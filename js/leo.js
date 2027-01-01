// Paraíso dos Mortos — FINALIZAÇÃO DO ESPECIAL DO LÉO, o STRIKE (Carlos 23/12), como a do Lucca e a do Carlos. Acabou a fúria:
// TEM ZUMBI PERTO (até STRIKE.alcance m): ele agarra o mais perto (puxa até ele), levanta acima da cabeça e arremessa DEITADO; o zumbi voa
// STRIKE.dist m e todo zumbi no caminho explode em sangue, voa pro lado e vira esqueleto (poderes.js jogarVirandoEsqueleto). "STRIKE!"
// NÃO TEM: arranca um pedaço de concreto do chão (fica o buraco) e arremessa no chefão (perde STRIKE.chefao); sem chefão, no zumbi mais perto do mapa.
// Onde a pedra cai, quem estiver até STRIKE.raioPedra m também morre. Do começo ao fim ninguém atinge o Léo (jogo.js).
// Folha leo-strike (ferramentas/recortar_strike.py), 3 linhas de 10: 0-9 levanta e joga o zumbi, 10-19 arranca e joga o concreto, 20-27 acompanha e comemora,
// 28 o zumbi deitado voando, 29 o concreto voando, 30 o buraco. Usa raf, zumbis, ctx, telaDe, C, EX, EY, EZ, det, ZFOL, ZTIPOS.
'use strict';

const STRIKE = {
  alcance: 5, puxa: 0.2,   // Carlos 24/12: só pega zumbi PERTO (era 10 m e puxava de longe) e pega mais rápido (era 0,3); m; s puxando até a frente dele
  corre: 13, chega: 0.9,   // Carlos 24/12: vai correndo bem rápido até o zumbi (m/s) e para a esta distância dele (m)
  // Carlos 24/12: folha de cada zumbi (leo-strike-TIPO, recortar_strike.py TIPO): 0-9 de frente, 10-19 de costas, 20 ele voando. Sem folha: a do João
  folhas: { mulher: 'strike-mulher', magro: 'strike-magro', gravida: 'strike-gravida', gordo: 'strike-gordo' },
  voz: 0.56,   // Carlos 24/12: s do áudio (assets/sons/strike.mp3: risadinha e depois "strike") até a palavra: começa antes, pra palavra cair na hora que o braço joga
  raioRoberto: 3.5,   // Carlos 24/12: o Roberto jogado explode onde cai e mata quem estiver até aqui (m)
  dist: 12, vel: 16, largura: 1.2, mao: 2.3, arco: 1.2,   // zumbi: m de voo; m/s; m do caminho pra cada lado; m da mão (acima da cabeça); m que sobe a mais
  pedraVel: 18, pedraArco: 2.5, raioPedra: 2.5, alcancePedra: 30,   // concreto: m/s; m que sobe a mais; m em volta de onde cai; m do alvo mais longe
  chefao: 0.08, joga: 2.5, voa: 0.5, sobe: 0.8,   // igual à cúpula do Lucca e ao barril do Carlos
  buraco: 25,         // s do buraco no chão
  buracoLado: 90,     // px da folha: o buraco um pouco mais pro lado, pro pé do Léo nunca ficar em cima dele (Carlos 24/12)
  // [quadro, s]; o que voa sai da mão no começo do quadro marcado com 'solta'
  // Carlos 24/12: pegar e levantar mais rápido (os 4 primeiros quadros 30% mais curtos)
  zumbi: [[0, 0.14], [1, 0.17], [2, 0.14], [3, 0.17], [4, 0.3], [5, 0.2], [6, 0.12], [7, 0.12, 'solta'], [8, 0.2], [9, 0.15]],
  pedra: [[10, 0.17], [11, 0.21, 'arranca'], [12, 0.14], [13, 0.14], [14, 0.3], [15, 0.2], [16, 0.12], [17, 0.12, 'solta'], [18, 0.2], [19, 0.15]],
  costas: 31,   // Carlos 24/12: pra cima da tela, os mesmos passos de costas (quadros 31-50 = 0-19 + 31)
  fim: [[21, 0.15], [22, 0.25], [24, 0.15], [25, 0.35], [26, 0.3], [27, 0.35]],
  quadroZumbi: 28, quadroPedra: 29, quadroBuraco: 30,
};
const leoFim = { ativo: null, voando: [], buracos: [], cacos: [], poeira: [] };
const leoTravado = () => !!leoFim.ativo || !!(typeof leoVoa !== 'undefined' && leoVoa.ativo) || gigTravado();   // gigTravado: crescendo/encolhendo no especial 2 (leo-gigante.js)   // na finalização e no ar da voadora: não anda, não ataca, não leva dano
const folhaDoStrike = t => STRIKE.folhas[t] && FOL[STRIKE.folhas[t]] ? STRIKE.folhas[t] : null;
const PODE_AGARRAR = t => !['bebe', 'arrasta'].includes(t) && !ZTIPOS[t].chefe && (t !== 'gordo' || !!folhaDoStrike(t));   // o Roberto só com a folha dele (é bem maior)
const vivoNoMapa = z => z.estado !== 'morto' && !z.porta && !z.levado && z.estado !== 'saindo' && z.estado !== 'dormindo';

// direção no mundo de um ângulo da tela (0 = direita, PI/2 = baixo) e o contrário
function mundoDaTela(a) { const s0 = Math.cos(a), s1 = Math.sin(a), wx = (s0 * EY[1] - s1 * EY[0]) / det, wy = (EX[0] * s1 - EX[1] * s0) / det, d = Math.hypot(wx, wy) || 1; return [wx / d, wy / d]; }
const telaDoMundo = (x, y) => [x * EX[0] + y * EY[0], x * EX[1] + y * EY[1]];

function comecarStrike() {
  if (raf.morto) return;
  let alvo = null, dm = STRIKE.alcance;
  for (const z of zumbis) { if (!vivoNoMapa(z) || usandoPoder(z) || z.porta || !PODE_AGARRAR(z.tipo)) continue; const d = Math.hypot(z.x - raf.x, z.y - raf.y); if (d < dm && linhaLivre(raf.x, raf.y, z.x, z.y)) { dm = d; alvo = z; } }   // o mais perto, de qualquer tipo
  const A = { t: 0, mao: raf.slotMao, soltou: false };
  if (alvo) {   // primeiro corre até ele (atualizarStrike); a direção do arremesso é escolhida quando chega
    Object.assign(A, { tipo: 'zumbi', z: alvo, correndo: true, folha: folhaDoStrike(alvo.tipo) });
    alvo.acao = null; alvo.correndo = false; A.parado = [alvo.x, alvo.y];
    leoFim.ativo = A; raf.soco = null; raf.chute = null; raf.naMao = null; aquecerMortes(); return;
  }
  comecarArremesso(A);
}
// chegou no zumbi (ou é o concreto): pra onde joga e os passos da animação
function comecarArremesso(A) {
  const alvo = A.z;
  if (alvo) {
    // pra onde joga: das 16 direções, a com mais zumbi no caminho (Carlos 24/12: pra todo lado; empate: a de baixo da tela, que se vê melhor)
    let melhor = null;
    for (let i = 0; i < 16; i++) { const a = i * Math.PI / 8, [ux, uy] = mundoDaTela(a); let n = 0;
      for (const z of zumbis) { if (z === alvo || !vivoNoMapa(z)) continue; const px = z.x - raf.x, py = z.y - raf.y, ao = px * ux + py * uy; if (ao > 0 && ao < STRIKE.dist && Math.abs(px * uy - py * ux) < STRIKE.largura + 0.4) n++; }
      const nota = n + Math.sin(a) * 0.1; if (!melhor || nota > melhor.nota) melhor = { nota, ux, uy }; }
    Object.assign(A, { ux: melhor.ux, uy: melhor.uy, de: [alvo.x, alvo.y], para: [raf.x + melhor.ux * 0.9, raf.y + melhor.uy * 0.9] });
    alvo.acao = null; alvo.correndo = false; A.t = 0;
  } else {
    const chefe = zumbis.find(z => ehChefe(z) && z.estado !== 'morto' && Math.hypot(z.x - raf.x, z.y - raf.y) < STRIKE.alcancePedra);
    let mira = chefe; if (!mira) { let d0 = STRIKE.alcancePedra; for (const z of zumbis) { if (!vivoNoMapa(z)) continue; const d = Math.hypot(z.x - raf.x, z.y - raf.y); if (d < d0) { d0 = d; mira = z; } } }
    if (!mira) return;   // ninguém no mapa: sem finalização
    const dx = mira.x - raf.x, dy = mira.y - raf.y, d = Math.hypot(dx, dy) || 1;
    Object.assign(A, { tipo: 'pedra', mira, ux: dx / d, uy: dy / d });
  }
  const [tx, ty] = telaDoMundo(A.ux, A.uy);
  A.espelho = tx < 0; A.costas = ty < 0;   // o desenho joga pra baixo-direita (de frente) ou cima-direita (de costas); pra esquerda, espelhado
  const F = A.folha;   // folha do zumbi agarrado: quadros 0-9 (de frente) e 10-19 (de costas); a do João/concreto: 0-19 e 31-50
  A.passos = [...STRIKE[A.tipo].map(([q, d, m]) => [A.costas ? q + (F ? 10 : STRIKE.costas) : q, d, m, F || 'strike']), ...STRIKE.fim.map(([q, d]) => [q, d, null, 'strike'])];   // depois de jogar, vira pra câmera e comemora
  leoFim.ativo = A; raf.soco = null; raf.chute = null; raf.naMao = null;
  if (A.tipo === 'pedra') { tocarSom('grito', 0.8, null, 0.8); aquecerMortes(); }
}

// em que passo da animação está: [quadro, marca, começo do passo]
function passoDoStrike(A) { let t = A.t - (A.tipo === 'zumbi' ? STRIKE.puxa : 0), ini = 0; if (t < 0) return [A.passos[0][0], null, 0, A.passos[0][3]];
  for (const [q, d, marca, folha] of A.passos) { if (t < ini + d) return [q, marca, ini, folha]; ini += d; } return null; }

function atualizarStrike(dt) {
  for (let i = leoFim.voando.length - 1; i >= 0; i--) if (voar(leoFim.voando[i], dt)) leoFim.voando.splice(i, 1);
  atualizarCacos(dt);
  for (let i = leoFim.buracos.length - 1; i >= 0; i--) if ((leoFim.buracos[i].t += dt) > STRIKE.buraco) leoFim.buracos.splice(i, 1);
  const A = leoFim.ativo; if (!A) return;
  if (raf.morto) { if (A.z && A.z.levado && !A.soltou) { A.z.levado = false; A.z.x = A.para[0]; A.z.y = A.para[1]; } leoFim.ativo = null; return; }
  A.t += dt; const P = STRIKE;
  if (A.correndo) {   // correndo até o zumbi (ele fica parado esperando)
    const z = A.z; [z.x, z.y] = A.parado; z.acao = null; z.estado = 'cacando';
    if (!vivoNoMapa(z)) { leoFim.ativo = null; return; }
    const dx = z.x - raf.x, dy = z.y - raf.y, d = Math.hypot(dx, dy) || 1, ax = raf.x, ay = raf.y; virarPro(z);
    const v = Math.min(P.corre * dt, Math.max(0, d - P.chega)); raf.x += dx / d * v; raf.y += dy / d * v; resolver(raf, CFG.raio || 0.3);
    const andou = Math.hypot(raf.x - ax, raf.y - ay); raf.dist = (raf.dist || 0) + andou; A.correu = (A.correu || 0) + dt;
    if (d - v <= P.chega + 0.02 || (andou < v * 0.3 && A.correu > 0.1) || A.correu > 1.2) { A.correndo = false; comecarArremesso(A); tocarSom('grito', 0.8, null, 0.8); }
    return;
  }
  if (A.tipo === 'zumbi') {
    const z = A.z;
    if (A.t < P.puxa) { const u = A.t / P.puxa; z.x = A.de[0] + (A.para[0] - A.de[0]) * u; z.y = A.de[1] + (A.para[1] - A.de[1]) * u; z.estado = 'cacando'; z.acao = null; return; }   // puxado até a frente dele
    if (!z.levado) { z.levado = true; z.x = A.para[0]; z.y = A.para[1]; tocarSom('soco', 0.7, null, 0.7); }   // agora é o do desenho
  }
  const p = passoDoStrike(A);
  if (!p) { leoFim.ativo = null; if (A.mao != null && inv[A.mao]) porNaMao(A.mao); else { raf.naMao = null; raf.slotMao = null; } desenharMochila(); return; }
  const [, marca] = p;
  if (!A.falou) { let solta = A.tipo === 'zumbi' ? P.puxa : 0; for (const [, d, m] of A.passos) { if (m === 'solta') break; solta += d; }
    if (A.t >= solta - P.voz) { A.falou = true; tocarVoz('strike', Math.max(0, P.voz - (solta - A.t))); } }
  if (marca === 'arranca' && !A.arrancou) { A.arrancou = true; const [x, y] = ondeFicaOBuraco(A); leoFim.buracos.push({ x, y, t: 0, esp: A.espelho });   // Carlos 24/12: buraco no formato do concreto
    tocarSom('explosao', 0.5, null, 1.6); tocarSom('chute', 0.8, null, 0.7); tremor = Math.max(tremor, 0.5); sangrarPoeira(x, y); despedacar(x, y, 18, 0.5, [0.6, 2]); }
  if (marca === 'solta' && !A.soltou) { A.soltou = true; lancar(A); }
}
function sangrarPoeira(x, y) { for (let i = 0; i < 10; i++) { const a = Math.random() * 6.283, v = 0.8 + Math.random() * 1.6; leoFim.poeira.push({ x, y, z: 0.2, vx: Math.cos(a) * v, vy: Math.sin(a) * v, t: 0, vida: 1 + Math.random() * 0.6, tam: 0.5 + Math.random() * 0.5 }); } }   // poeira cinza do concreto

function lancar(A) {
  const P = STRIKE, x = raf.x + A.ux * 0.8, y = raf.y + A.uy * 0.8;
  let V;
  if (A.tipo === 'zumbi') V = { tipo: 'zumbi', z: A.z, zt: A.z.tipo, folha: A.folha, x0: x, y0: y, ux: A.ux, uy: A.uy, dist: P.dist, dur: P.dist / P.vel, arco: P.arco, pegos: new Set([A.z]) };
  else { const M = A.mira, d = Math.max(1, Math.hypot(M.x - x, M.y - y)); V = { tipo: 'pedra', x0: x, y0: y, ux: (M.x - x) / d, uy: (M.y - y) / d, dist: d, dur: d / P.pedraVel, arco: P.pedraArco, pegos: new Set() }; }
  Object.assign(V, { t: 0, x, y, h: P.mao, esp: A.espelho });
  leoFim.voando.push(V);
  tocarSom('chute', 1, null, 0.55); tremor = Math.max(tremor, 0.25);
  if (typeof juntos !== 'undefined' && juntos.ativo) avisarMundo({ t: 'LS', k: V.tipo, x: cm(x), y: cm(y), ux: Math.round(V.ux * 1000), uy: Math.round(V.uy * 1000), d: cm(V.dist), zt: V.zt || '' });   // os amigos veem o que voa (quem mata é o Léo)
}
function strikeDoAmigo(r) { tocarVoz('strike', STRIKE.voz); const P = STRIKE, d = r.d / 100, v = r.k === 'zumbi' ? P.vel : P.pedraVel, x = r.x / 100, y = r.y / 100, ux = r.ux / 1000, uy = r.uy / 1000;
  leoFim.voando.push({ tipo: r.k, zt: r.zt, x0: x, y0: y, x, y, ux, uy, dist: d, dur: d / v, arco: r.k === 'zumbi' ? P.arco : P.pedraArco, t: 0, h: P.mao, esp: telaDoMundo(ux, uy)[0] < 0, pegos: new Set(), copia: true }); }

// o que voa: true = acabou
function voar(V, dt) {
  const P = STRIKE; V.t += dt; const u = Math.min(1, V.t / V.dur);
  V.x = V.x0 + V.ux * V.dist * u; V.y = V.y0 + V.uy * V.dist * u; V.h = P.mao * (1 - u) + V.arco * 4 * u * (1 - u) + (V.tipo === 'zumbi' ? 0.3 * u : 0);
  const bateu = u < 1 && dentroDeSolido(V.x, V.y) && V.h < 2.5;
  if (V.tipo === 'zumbi' && !V.copia) for (const o of zumbis) {   // o zumbi deitado leva todo mundo do caminho
    if (V.pegos.has(o) || !vivoNoMapa(o)) continue;
    const px = o.x - V.x, py = o.y - V.y; if (Math.hypot(px, py) > P.largura + (ZTIPOS[o.tipo].raio || ZCFG.raio)) continue;
    V.pegos.add(o); const lado = px * V.uy - py * V.ux >= 0 ? 1 : -1;   // voa pro lado em que estava (e um pouco pra frente)
    jogarVirandoEsqueleto(o, o.x - V.uy * lado * 1.5 - V.ux * 0.8, o.y + V.ux * lado * 1.5 - V.uy * 0.8, P);
    tocarSom('soco', 0.9, o, 0.7); tremor = Math.max(tremor, 0.3);
  }
  if (!bateu && u < 1) return false;
  if (V.tipo === 'zumbi') {
    if (V.z && V.zt === 'gordo') {   // Carlos 24/12: o Roberto jogado EXPLODE onde cai e mata todo mundo em volta
      const z = V.z; z.levado = false; z.x = V.x; z.y = V.y; resolver(z, ZCFG.raio); z.dano = 1; marcarFonte(z, 'Especial'); creditarMorte(z); explodir(z, Math.hypot(z.x - raf.x, z.y - raf.y));
      for (const o of zumbis) if (o !== z && o.estado !== 'morto' && !o.porta && !o.levado && Math.hypot(o.x - V.x, o.y - V.y) <= P.raioRoberto + (ZTIPOS[o.tipo].chefe ? 1.5 : 0)) jogarVirandoEsqueleto(o, V.x, V.y, P);
      tocarSom('explosao', 1, V, 0.7); tremor = Math.max(tremor, 1.1);
    } else if (V.z) { const z = V.z; z.levado = false; z.x = V.x; z.y = V.y; resolver(z, ZCFG.raio); jogarVirandoEsqueleto(z, V.x - V.ux, V.y - V.uy, P); }
    sangrar(V.x, V.y, V.ux, V.uy, true); tocarSom('explosao', 0.5, V, 1.3); tremor = Math.max(tremor, 0.6);
    if (!V.copia) { popups.push({ x: V.x, y: V.y, txt: 'STRIKE!', t: 0, cor: '#ff6a1a' }); anunciar('STRIKE!'); }
  } else {   // o concreto se espatifa: quem estiver em volta morre, o chefão perde 8%
    if (!V.copia) for (const o of zumbis) if (o.estado !== 'morto' && !o.porta && !o.levado && Math.hypot(o.x - V.x, o.y - V.y) <= P.raioPedra + (ZTIPOS[o.tipo].chefe ? 1.5 : 0)) jogarVirandoEsqueleto(o, V.x - V.ux * 3, V.y - V.uy * 3, P);   // voam pra frente, no sentido da pedra (Carlos 01/01: antes o do alvo voltava pro Léo)
    tocarSom('explosao', 0.9, V, 0.8); tocarSom('chute', 1, V, 0.5); tremor = Math.max(tremor, 1); sangrarPoeira(V.x, V.y);
    despedacar(V.x, V.y, 24, 0.8, [1, 3.5]);
    if (!V.copia) popups.push({ x: V.x, y: V.y, txt: 'STRIKE!', t: 0, cor: '#ff6a1a' });
  }
  return true;
}
function atualizarCacos(dt) { const C2 = leoFim.cacos; for (let i = C2.length - 1; i >= 0; i--) { const c = C2[i]; c.t += dt; c.x += c.vx * dt; c.y += c.vy * dt; c.vz -= 14 * dt; c.z = Math.max(0, c.z + c.vz * dt); if (c.z === 0) { c.vx *= 0.8; c.vy *= 0.8; c.gira *= 0.8; if (c.vz < 0) c.vz = -c.vz * 0.3; } c.ang += c.gira * dt; if (c.t > 3) C2.splice(i, 1); }
  const Pz = leoFim.poeira; for (let i = Pz.length - 1; i >= 0; i--) { const p = Pz[i]; p.t += dt; p.x += p.vx * dt; p.y += p.vy * dt; p.vx *= 0.96; p.vy *= 0.96; p.z += 0.6 * dt; if (p.t > p.vida) Pz.splice(i, 1); } }

// pose do Léo (jogo.js): [folha, quadro]
function poseDoStrike() { const A = leoFim.ativo; if (!A) return null;
  if (A.correndo) return ['correndo', 1 + Math.floor((raf.dist || 0) / 0.55) % 4];   // indo até o zumbi
  const p = passoDoStrike(A); return p ? [p[3], p[0]] : ['strike', STRIKE.fim[STRIKE.fim.length - 1][0]]; }

// o que voa: o zumbi deitado (do desenho, se for o João; senão o próprio zumbi virado de lado) ou o concreto girando devagar, com sombra
function desenharVoandoLeo(V) {
  const m = C.px_por_metro, [sx, sy] = telaDe(V.x, V.y), [, ty] = telaDe(V.x, V.y, V.h), kz = CFG.alturaRafael * -EZ[1] / SPR_ANDA.altura_parado;
  ctx.fillStyle = 'rgba(0,0,0,.3)'; ctx.beginPath(); ctx.ellipse(sx, sy, (V.tipo === 'zumbi' ? 0.8 : 0.5) * m, (V.tipo === 'zumbi' ? 0.3 : 0.24) * m, 0, 0, 7); ctx.fill();
  const fz = V.folha || STRIKE.folhas[V.zt], SZ = fz && FOL[fz];
  if (V.tipo === 'zumbi' && SZ && SZ.img) {   // Carlos 24/12: Maria, Magrelo, grávida e Roberto voando deitados (quadro 20 da folha deles)
    const q = SZ.spr.quadro, [px, py] = SZ.spr.voa.zumbi, c = SZ.spr.colunas;
    ctx.save(); ctx.translate(sx, ty); if (V.esp) ctx.scale(-1, 1);
    ctx.drawImage(SZ.img, 20 % c * q[0], Math.floor(20 / c) * q[1], q[0], q[1], -px * kz, -py * kz, q[0] * kz, q[1] * kz); ctx.restore(); return;
  }
  const S = FOL.strike;
  if (V.tipo === 'pedra' || V.zt === 'lento' || (V.tipo === 'zumbi' && !V.zt)) {
    if (!S || !S.img) return; const q = S.spr.quadro, Q = V.tipo === 'pedra' ? STRIKE.quadroPedra : STRIKE.quadroZumbi, [px, py] = S.spr.voa[V.tipo];
    ctx.save(); ctx.translate(sx, ty); if (V.esp) ctx.scale(-1, 1); if (V.tipo === 'pedra') ctx.rotate(V.t * 5);
    ctx.drawImage(S.img, Q % 10 * q[0], Math.floor(Q / 10) * q[1], q[0], q[1], -px * kz, -py * kz, q[0] * kz, q[1] * kz); ctx.restore(); return;
  }
  const T = ZTIPOS[V.zt], F = ZFOL[T.apanha] && ZFOL[T.apanha].img ? ZFOL[T.apanha] : ZFOL[T.anda]; if (!F || !F.img) return;
  const Z = F.spr, q = Z.quadro, k = kz * (T.escala || 1) * (Z.escala || 1), [tx] = telaDoMundo(V.ux, V.uy);
  ctx.save(); ctx.translate(sx, ty); ctx.rotate(tx >= 0 ? Math.PI / 2 : -Math.PI / 2);   // deitado, a cabeça pra frente
  ctx.drawImage(F.img, 0, 0, q[0], q[1], -Z.pe[0] * k, -Z.pe[1] * k * 0.55, q[0] * k, q[1] * k); ctx.restore();
}
// no chão (jogo.js, camada do chão): o buraco de onde saiu o concreto
function desenharBuracosLeo() {
  const S = FOL.strike; if (!S || !S.img || !leoFim.buracos.length) return;
  const q = S.spr.quadro, Q = STRIKE.quadroBuraco, kz = CFG.alturaRafael * -EZ[1] / SPR_ANDA.altura_parado, [px, py] = S.spr.pe;
  for (const b of leoFim.buracos) { const [x, y] = telaDe(b.x, b.y); ctx.globalAlpha = Math.min(1, (STRIKE.buraco - b.t) / 3);
    ctx.save(); ctx.translate(x, y); if (b.esp) ctx.scale(-1, 1); ctx.drawImage(S.img, Q % 10 * q[0], Math.floor(Q / 10) * q[1], q[0], q[1], -px * kz, -py * kz, q[0] * kz, q[1] * kz); ctx.restore(); }
  ctx.globalAlpha = 1;
}
// onde o concreto estava deitado no desenho (folha: spr.buraco, px do pé do Léo até o meio dele) -> ponto do mundo
function ondeFicaOBuraco(A) {
  const S = FOL.strike, kz = CFG.alturaRafael * -EZ[1] / SPR_ANDA.altura_parado, [ox0, oy] = S && S.spr.buraco ? S.spr[A.costas && S.spr.buracoCostas ? 'buracoCostas' : 'buraco'] : [78, -46], ox = ox0 + STRIKE.buracoLado;
  const dx = (A.espelho ? -ox : ox) * kz, dy = oy * kz;
  return [raf.x + (dx * EY[1] - dy * EY[0]) / det, raf.y + (EX[0] * dy - EX[1] * dx) / det];
}
// pedacinhos de concreto se despedaçando: cada um com um formato torto, girando, quicando e parando no chão
const CINZAS = ['#9a958c', '#86817a', '#aaa59b', '#77726b'];
function despedacar(x, y, n, z, [v0, v1]) {
  for (let i = 0; i < n; i++) { const a = Math.random() * 6.283, v = v0 + Math.random() * (v1 - v0), lados = 4 + Math.floor(Math.random() * 3), tam = 0.06 + Math.random() * (i < 4 ? 0.22 : 0.12);
    leoFim.cacos.push({ x: x + Math.cos(a) * 0.4, y: y + Math.sin(a) * 0.4, z, vx: Math.cos(a) * v, vy: Math.sin(a) * v, vz: 2.5 + Math.random() * 4.5, t: 0, tam, ang: Math.random() * 6.283, gira: (Math.random() - 0.5) * 14,
      forma: Array.from({ length: lados }, (_, k) => [k / lados * 6.283 + Math.random() * 0.6, 0.6 + Math.random() * 0.4]), cor: CINZAS[i % CINZAS.length] }); }
}
function desenharCacosLeo() {
  const m = C.px_por_metro;
  if (leoFim.poeira.length) { const B = bola('POEIRA_LEO', [[0, 'rgba(170,160,145,.3)'], [0.6, 'rgba(150,140,125,.12)'], [1, 'rgba(140,130,115,0)']]);   // imagem pronta (carlos.js bola)
    for (const p of leoFim.poeira) { const [x, y] = telaDe(p.x, p.y, p.z), u = p.t / p.vida, r = p.tam * m * (0.6 + u); ctx.globalAlpha = (1 - u) * 0.8; ctx.drawImage(B, x - r, y - r, r * 2, r * 2); } ctx.globalAlpha = 1; }
  if (!leoFim.cacos.length) return;
  ctx.strokeStyle = '#3a3632'; ctx.lineWidth = Math.max(1, m * 0.012);
  for (const c of leoFim.cacos) { const [x, y] = telaDe(c.x, c.y, c.z), r = c.tam * m; ctx.globalAlpha = Math.min(1, (3 - c.t) * 2); ctx.fillStyle = c.cor;
    ctx.beginPath(); c.forma.forEach(([a, d], k) => { const px = x + Math.cos(a + c.ang) * r * d, py = y + Math.sin(a + c.ang) * r * d * 0.75; k ? ctx.lineTo(px, py) : ctx.moveTo(px, py); }); ctx.closePath(); ctx.fill(); ctx.stroke(); }
  ctx.globalAlpha = 1;
}

// VOADORA (Carlos 24/12): o Léo chegando CORRENDO e SEGURANDO o socar por VOA.carga s carrega a voadora; ao SOLTAR o botão (Carlos 25/12) ela sai sozinha no zumbi mais perto
// (até VOA.mira m, qualquer direção): voa até ele com a perna esticada. Sem zumbi nesse raio: voadora no ar, VOA.dist m pra onde ele está virado
// e acerta todo zumbi do caminho: ESTOURA em sangue pra todo lado (o Magrelo também); o Roberto só estoura se já levou dano, senão recua 4 m, cai e levanta; o chefão leva um pouco mais que o 3º soco (combo x VOA.forca).
// Precisa estar correndo quando aperta ("chegar correndo"); depois pode parar. Soltou antes: é o soco de sempre. Folha leo-voadora: 5 linhas = as 5 direções (esquerda = espelho), 5 quadros = sai do chão, pula, chute, ainda no ar, cai.
const VOA = { carga: 1.5, dur: 0.75, dist: 4.2, alcance: 0.95, forca: 1.25, mira: 8, passa: 0.6, recuo: 4,   // carga: s segurando (Carlos 25/12); mira: m até o zumbi mais perto; passa: m que voa além dele; recuo: m que o Roberto inteiro recua. Voo: 24/12 25% mais rápido (era 0,85 s); 25/12 15% mais lento que isso (0,75 s)
  quadros: [0.07, 0.15, 0.41, 0.55],   // s em que troca de quadro (o 5º, caindo agachado, vai até o fim)
  acerta: [0.18, 0.59], anda: [0.07, 0.59], sangue: 0.07,   // s em que o pé acerta; s em que ele avança; s entre espirros de sangue de quem voa
  alto: 0.85, sobe: [0.05, 0.18, 0.45, 0.61],   // m que ele sobe (Carlos 24/12: o pé chega no peito/pescoço do zumbi); s: começa a subir, já no alto (quando o pé acerta), começa a descer, no chão
  osso: { vel: 9, longe: 12, roberto: 4, alto: 1.6, sai: 0.5 },   // Carlos 25/12: voa igual o 3º soco do combo (arco, velocidade igual, sem girar), mas 2x mais rápido (combo: 4 m em 0,9 s) e 12 m; roberto: o Roberto só 4 m; sai: m do chão quando sai
  resto: { para: 0.12, cai: 0.3, poca: 0.85 },   // Carlos 25/12: a silhueta só aparece e já cai (era 0,5 s parada)
  leva: { raio: 0.45, sobe: 0.6, chao: 1.5, levanta: 0.8 } };   // quem o esqueleto leva: m de alcance; m que sobe; s caído desacordado (Carlos 25/12); s levantando   // a silhueta de sangue fica parada no ar 0,5 s, cai em 0,35 s e vira uma poça (m de raio)
const leoVoa = { carga: null, ativo: null, sangrando: [], ossos: [] };
const voadoraAtiva = () => !!leoVoa.ativo;
// atacar() (jogo.js): correndo com a mão vazia, o Léo começa a carregar a voadora em vez de socar (o Lucca, o soco laser: Carlos 25/12)
function segurarVoadora() {
  if (personagem === 'carlos') { if (!raf.correndo || esp.ativo || carlosFim.ativo || raf.tonto > 0) return false; leoVoa.carga = { t: 0 }; pedirSemtex(); return true; }   // Carlos: a Semtex (carlos-golpes.js)
  if (personagem === 'rafael') { if (!podeSerra()) return false; leoVoa.carga = { t: 0 }; return true; }   // Rafael: o cano serra (rafael-golpes.js)
  if (personagem === 'lucca') { if (!raf.correndo || ARMAS[raf.naMao] || sobrecarga() || lucca.fim || raf.tonto > 0) return false; leoVoa.carga = { t: 0 }; pecasDoLucca(); return true; }   // Lucca: o soco laser (lucca.js)
  if (personagem !== 'leo' || !raf.correndo || armaNaMao().nome !== 'soco' || !FOL.voadora || leoVoa.ativo || raf.tonto > 0) return false;
  leoVoa.carga = { t: 0 }; carregarPocaSangue(); return true;
}
function atualizarVoadora(dt) {
  const C = leoVoa.carga;
  if (C) {
    if (raf.morto || raf.tonto > 0) leoVoa.carga = null;
    else if (!(segurando || teclas.has('Space'))) { leoVoa.carga = null; if (C.t >= VOA.carga) { ({ lucca: comecarSocoLaser, carlos: comecarSemtex, rafael: comecarSerra }[personagem] || comecarVoadora)(); } else { leoVoa.pula = true; atacar(); leoVoa.pula = false; } }   // soltou: carregada = voadora; antes disso = soco normal
    else if ((C.t += dt) >= VOA.carga && !C.pronta) { C.pronta = true; tocarSom('pegar', 0.6, null, 1.3); vibrar(40); }   // carregou: avisa (aí é só soltar)
  }
  const A = leoVoa.ativo;
  if (A) {
    const antes = A.t; A.t += dt;
    if (A.t > VOA.anda[0] && antes < VOA.anda[1]) {   // avança no ar (devagar no começo e no fim)
      const F = t => { const u = Math.max(0, Math.min(1, (t - VOA.anda[0]) / (VOA.anda[1] - VOA.anda[0]))); return u * u * (3 - 2 * u); };
      const e = (F(A.t) - F(antes)) * A.dist, ax = raf.x, ay = raf.y;
      for (let k = 0; k < 4; k++) { raf.x += A.ux * e / 4; raf.y += A.uy * e / 4; resolver(raf); }
      raf.dist += Math.hypot(raf.x - ax, raf.y - ay);
    }
    const [s0, s1, s2, s3] = VOA.sobe, liso = u => { u = Math.max(0, Math.min(1, u)); return u * u * (3 - 2 * u); };
    raf.sobe = VOA.alto * (A.t < s2 ? liso((A.t - s0) / (s1 - s0)) : 1 - liso((A.t - s2) / (s3 - s2)));   // sobe rápido, fica no alto no chute e desce (a sombra fica no chão)
    if (A.t >= VOA.acerta[0] && A.t <= VOA.acerta[1]) for (const z of zumbis) {
      if (A.pegos.has(z) || !apanhavel(z) || z.porta || z.levado) continue;
      const px = z.x - raf.x, py = z.y - raf.y, r = VOA.alcance + (ZTIPOS[z.tipo].raio || ZCFG.raio);
      if (Math.hypot(px, py) > r || px * A.ux + py * A.uy < -0.2) continue;
      A.pegos.add(z); chutarNaVoadora(z, A);
    }
    if (A.t >= VOA.dur) { leoVoa.ativo = null; raf.guarda = CFG.guarda; raf.sobe = 0; }
  }
  for (let i = pocasSangue.length - 1; i >= 0; i--) if ((pocasSangue[i].t += dt) > POCA_S.dura) pocasSangue.splice(i, 1);
  for (let i = leoVoa.ossos.length - 1; i >= 0; i--) {   // esqueletos voando longe: andam reto, em curva pro alto, e caem já esqueleto
    const O = leoVoa.ossos[i], z = O.z, P = VOA.osso, passo = Math.min(P.vel * dt, O.longe - O.foi), nx = z.x + O.ux * passo, ny = z.y + O.uy * passo;
    let bateu = dentroDeSolido(nx, ny); if (!bateu) { z.x = nx; z.y = ny; O.foi += passo; }
    if (!bateu) bateu = levarNoCaminho(O, z);   // Carlos 25/12: quem está no caminho vai junto (o Roberto para o esqueleto)
    const u = O.foi / O.longe; z.ossoVoa = { h: P.sai * (1 - u) + P.alto * Math.min(1, O.longe / P.longe * 1.5) * 4 * u * (1 - u) };   // arco como o do combo (zumbis.js: 4 x sobe x u x (1 - u))
    if (bateu || O.foi >= O.longe - 1e-6) {   // caiu: fica o esqueleto no chão
      z.ossoVoa = null; z.t = Math.max(z.t, ZCFG.esqueleto + ZCFG.viraEsqueleto + 0.01);
      for (let k = 0; k < 3; k++) { const a = Math.random() * 6.283; sangrar(z.x, z.y, Math.cos(a), Math.sin(a)); }
      tocarSom('cano', 0.5, z, 0.7); leoVoa.ossos.splice(i, 1);
    }
  }
  for (let i = leoVoa.sangrando.length - 1; i >= 0; i--) {   // quem levou a voadora espirra sangue enquanto voa; caiu morto: estoura
    const S = leoVoa.sangrando[i], z = S.z; S.t += dt;
    const voando = z.acao && z.acao.sobe && z.estado !== 'morto';
    if (voando && (S.cada -= dt) <= 0) { S.cada = VOA.sangue; const a = Math.random() * 6.283; sangrar(z.x, z.y, Math.cos(a), Math.sin(a), true); }
    if (!voando || S.t > 3) { if (z.estado === 'morto' || z.dano > 0.999) { for (let k = 0; k < 8; k++) sangrar(z.x, z.y, Math.cos(k * 0.785), Math.sin(k * 0.785), true); tocarSom('zmorte', 0.6, z); } leoVoa.sangrando.splice(i, 1); }
  }
}
function comecarVoadora() {
  let [ux, uy] = frenteDoRafael(); const d0 = Math.hypot(ux, uy) || 1; ux /= d0; uy /= d0;
  let alvo = null, melhor = VOA.mira, dist = VOA.dist;   // o zumbi mais perto, em qualquer direção (Carlos 25/12: vai nele mesmo se estiver virado pro lado errado)
  for (const z of zumbis) { if (!apanhavel(z) || z.porta || z.levado) continue; const d = Math.hypot(z.x - raf.x, z.y - raf.y); if (d < melhor && linhaLivre(raf.x, raf.y, z.x, z.y)) { melhor = d; alvo = z; } }
  if (alvo) { const d = melhor || 1; ux = (alvo.x - raf.x) / d; uy = (alvo.y - raf.y) / d; dist = d + VOA.passa; }
  virarPro({ x: raf.x + ux, y: raf.y + uy });
  leoVoa.ativo = { t: 0, ux, uy, dist, pegos: new Set() }; raf.soco = raf.apanha = null; raf.guarda = 0;
  tocarSom('vento', 0.9); tocarSom('grito', 0.5, null, 0.85); fazerBarulho(raf.x, raf.y, ZCFG.barulho.correr);
}
// o esqueleto voando bate em quem está atrás: o zumbi voa junto até onde o esqueleto para e cai DESACORDADO (não morre) por VOA.leva.chao s,
// levanta e volta a correr atrás do Léo. O Roberto e o chefão não são levados: o esqueleto bate e cai ali (devolve true)
// POÇA DE SANGUE (Carlos 25/12): desenho do Codex (assets/objetos/poca-sangue, 4 poças); fica onde a silhueta cai, cresce rápido, fica POCA_S.dura s e some aos poucos
const POCA_S = { dura: 20, some: 3, cresce: 0.3, largura: 1.5 };   // largura: x o diâmetro da poça (VOA.resto.poca x 2)
let FOLPOCA = null, pedindoPoca = false; const pocasSangue = [];
const carregarPocaSangue = () => { if (FOLPOCA || pedindoPoca) return; pedindoPoca = true; Promise.all([buscar('assets/objetos/poca-sangue.json', 'json'), carregar(`assets/objetos/poca-sangue.${EXT_DESENHO}`)]).then(([spr, img]) => { FOLPOCA = { spr, img }; }).catch(() => { pedindoPoca = false; }); };
function pocaDeSangue(x, y, r) {   // lucca.js chama quando a silhueta caiu
  if (FOLPOCA) pocasSangue.push({ x, y, r, t: 0, v: Math.floor(Math.random() * FOLPOCA.spr.quadros), esp: Math.random() < 0.5 });
  else manchas.push({ x, y, r, t: 0, fica: EFE.manchaForte * 2, cresce: 0.35 });   // o desenho ainda não chegou: a mancha redonda
}
function desenharPocasSangue() {   // no chão (jogo.js), junto das manchas
  if (!pocasSangue.length) return;
  const S = FOLPOCA.spr, [qw, qh] = S.quadro, m = C.px_por_metro;
  for (const p of pocasSangue) {
    const [x, y] = telaDe(p.x, p.y), k = p.r * 2 * POCA_S.largura * m / S.largura[p.v] * Math.min(1, 0.35 + p.t / POCA_S.cresce);
    ctx.globalAlpha = Math.max(0, Math.min(1, (POCA_S.dura - p.t) / POCA_S.some));
    ctx.save(); ctx.translate(x, y); if (p.esp) ctx.scale(-1, 1); ctx.drawImage(FOLPOCA.img, p.v * qw, 0, qw, qh, -qw * k / 2, -qh * k / 2, qw * k, qh * k); ctx.restore();
  }
  ctx.globalAlpha = 1;
}
function levarNoCaminho(O, z) {
  const fim = [z.x + O.ux * (O.longe - O.foi), z.y + O.uy * (O.longe - O.foi)], L = VOA.leva;
  for (const o of zumbis) {
    if (o === z || !apanhavel(o) || o.porta || o.levado || (o.acao && o.acao.sobe)) continue;
    if (Math.hypot(o.x - z.x, o.y - z.y) > L.raio + (ZTIPOS[o.tipo].raio || ZCFG.raio)) continue;
    if ((o.x - z.x) * O.ux + (o.y - z.y) * O.uy < -0.2) continue;   // já ficou pra trás
    if (o.tipo === 'gordo' || ZTIPOS[o.tipo].chefe) { tocarSom('soco', 0.9, o, 0.7);   // Roberto e chefão: o esqueleto bate e cai ali
      tremor = Math.max(tremor, 0.2); return true; }
    const D = Math.max(0.3, (fim[0] - o.x) * O.ux + (fim[1] - o.y) * O.uy - (O.levou = (O.levou || 0) + 1) * 0.35), resto = Math.max(0.25, D / VOA.osso.vel);
    o.acao = { tipo: 'apanha', empurra: D / ZCFG.empurrao, dura: resto / ZCFG.tempoApanha, sobe: L.sobe, t: 0, nx: -O.ux, ny: -O.uy, derruba: !!folhaDoChao(ZTIPOS[o.tipo]), chaoDura: L.chao, levantaDura: L.levanta, semDano: true };
    o.quadro = 0; if (o.estado === 'acordando' || o.estado === 'dormindo') o.estado = 'cacando';
    sangrar(o.x, o.y, O.ux, O.uy); tocarSom('soco', 0.8, o, 0.85); tocarSom('zdor', 0.5, o);
  }
  return false;
}
function chutarNaVoadora(z, A) {
  const T = ZTIPOS[z.tipo];
  if (T.poder === 'explode' && !(z.dano > 0) && !z.correndo) {   // Roberto inteiro (Carlos 24/12): não estoura, só recua VOA.recuo m, cai e levanta
    const nx = z.x - raf.x, ny = z.y - raf.y, d = Math.hypot(nx, ny) || 1;
    z.acao = { tipo: 'apanha', empurra: VOA.recuo / ZCFG.empurrao, dura: 1.6, sobe: 0.5, t: 0, nx: -nx / d, ny: -ny / d, derruba: !!folhaDoChao(T) }; z.quadro = 0;
    for (let k = 0; k < 3; k++) { const a = Math.random() * 6.283; sangrar(z.x, z.y, Math.cos(a), Math.sin(a)); }
    tremor = Math.max(tremor, 0.35); tocarSom('soco', 1, z, 0.75); tocarSom('zdor', 0.6, z); return;
  }
  const comum = !T.chefe, f0 = comum ? figuraZumbi(z) : null;
  // todo zumbi estoura em sangue na hora (o Magrelo também; o Roberto só se já tinha levado dano: Carlos 24/12); o chefão leva o golpe do combo x VOA.forca
  const arma = { ...ARMAS.soco, nome: 'voadora', golpesComo: 'soco', voa3: !comum, alcance: VOA.alcance + 0.6, mult: comum ? 99 : PASSIVAS.leo.combo.dano * VOA.forca * (PASSIVAS.leo.golpe.soco.forca || 1), som: 'chute' };
  golpearZumbis(A.ux, A.uy, z, arma);   // fx, fy = a direção
  for (let k = 0; k < 3; k++) { const a = Math.random() * 6.283; sangrar(z.x, z.y, Math.cos(a), Math.sin(a), true); }
  if (comum && z.estado === 'morto' && f0) estourarNaVoadora(z, f0, A);
  else if (!T.chefe) leoVoa.sangrando.push({ z, t: 0, cada: 0 });
  tremor = Math.max(tremor, 0.5); tocarSom('pancada', 1, z); vibrar(120);   // Carlos 24/12: pancada forte e alta
}
// Carlos 24/12: explosão de sangue; no lugar do zumbi fica a SILHUETA de sangue parada no ar (lucca.js desenha), que depois cai e vira poça;
// o esqueleto voa longe na direção do chute, rápido, num arco como o do combo, e fica no chão
function estourarNaVoadora(z, f0, A) {
  const T = ZTIPOS[z.tipo], gotas = [];
  for (let i = 0; i < SANGUE.gotas * 1.5; i++) { const a = Math.random() * Math.PI * 2, v = SANGUE.vel[0] + Math.random() * (SANGUE.vel[1] - SANGUE.vel[0]); gotas.push({ dx: Math.cos(a) * v, dy: Math.sin(a) * v * 0.8 - 2.2, h: 0.3 + Math.random() * 1.1, r: 0.025 + Math.random() * 0.05 }); }
  lucca.sangue.push({ f: f0, x: z.x, y: z.y, t: 0, gotas, chao: false, para: VOA.resto.para, cai: VOA.resto.cai, poca: VOA.resto.poca });
  z.esqueleto = T.poder === 'cabeca' || !T.esqueleto ? ZTIPOS.lento.esqueleto : T.esqueleto; z.porta = null;
  z.ossoVoa = { h: VOA.osso.sai }; leoVoa.ossos.push({ z, ux: A.ux, uy: A.uy, foi: 0, longe: T.poder === 'explode' ? VOA.osso.roberto : VOA.osso.longe });
  tocarSom('explosao', 0.45, z, 1.6);
}
// RASTRO (Carlos 25/12): voando, ficam cópias do Léo nos pontos por onde ele passou, cada vez mais apagadas (degradê), e somem logo depois
const RASTRO = { cada: 0.025, quantos: 7, dura: 0.2, forte: 0.5 };   // s entre cópias; quantas no máximo; s até a última sumir; transparência da mais nova
function rastroDaVoadora(x, y, w, h, k, alfa) {
  const R = leoVoa.rastro || (leoVoa.rastro = []), agora = relogioEfe;
  if (leoVoa.ativo && raf.folhaReal === 'voadora' && (!R.length || agora - R[R.length - 1].t >= RASTRO.cada)) { R.push({ x: raf.x, y: raf.y, sobe: raf.sobe || 0, q: raf.quadro, l: raf.linha, esp: raf.espelhar, t: agora }); if (R.length > RASTRO.quantos) R.shift(); }
  while (R.length && agora - R[0].t > RASTRO.dura) R.shift();
  if (!R.length || !FOL.voadora) return;
  const F = FOL.voadora, q = F.spr.quadro, [cx, cy] = telaDe(raf.x, raf.y), pe0 = x + SPR.pe[0] * k, pe1 = y + SPR.pe[1] * k + (raf.sobe || 0) * C.px_por_metro;   // o pé dele no chão, na tela
  for (let i = 0; i < R.length; i++) { const g = R[i], [gx, gy] = telaDe(g.x, g.y), u = 1 - (agora - g.t) / RASTRO.dura; if (Math.hypot(gx - cx, gy - cy) < 3) continue;
    const fx = pe0 + gx - cx, fy = pe1 + gy - cy - g.sobe * C.px_por_metro;   // o pé da cópia
    ctx.globalAlpha = alfa * RASTRO.forte * u * (i + 1) / R.length;   // a mais velha, a mais apagada
    ctx.save(); ctx.translate(fx, fy); if (g.esp) ctx.scale(-1, 1);
    ctx.drawImage(F.img, g.q * q[0], g.l * q[1], q[0], q[1], -F.spr.pe[0] * k, -F.spr.pe[1] * k, q[0] * k, q[1] * k); ctx.restore(); }
  ctx.globalAlpha = alfa;
}
function poseDaVoadora() {
  const A = leoVoa.ativo; if (!A) return null;
  const q = VOA.quadros.findIndex(t => A.t < t); return ['voadora', q < 0 ? 4 : q];
}
// carregando: um arco laranja em volta do pé enchendo (no chão, embaixo do Léo)
function desenharCargaVoadora() {
  const C = leoVoa.carga; if (!C) return;
  const [x, y] = telaDe(raf.x, raf.y, 0), u = Math.min(1, C.t / VOA.carga), r = 0.55 * -EZ[1];
  ctx.save(); ctx.translate(x, y); ctx.scale(1, 0.5); ctx.lineWidth = r * 0.12; ctx.lineCap = 'round';
  ctx.strokeStyle = 'rgba(0,0,0,0.35)'; ctx.beginPath(); ctx.arc(0, 0, r, 0, 6.283); ctx.stroke();
  if (u >= 1) ctx.lineWidth *= 1.3 + 0.5 * Math.abs(Math.sin(C.t * 9));   // carregada: pulsa
  ctx.strokeStyle = u >= 1 ? '#fff2a0' : '#ff8a1f'; ctx.beginPath(); ctx.arc(0, 0, r, -1.571, -1.571 + u * 6.283); ctx.stroke(); ctx.restore();
}
