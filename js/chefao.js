// Paraíso dos Mortos — CHEFÃO da onda 10 (Carlos 08/12)
// 2x o Magrelo, um pouco mais lento que o João. Leva dano como os outros, mas NÃO recua: só brilha vermelho onde o soco pegou e continua vindo.
// Golpes normais: 3 socos e 1 mordida. A cada 10 s, um especial. Com 20% da vida, corre (2x) e ataca 20% mais rápido e mais vezes.
// Garra: o braço estica e varre uma meia-lua na frente dele. Ácido: cospe em linha reta até bater em algo ou sair da tela.
// Usa zumbis, raf, solidos, telaDe, ctx, ZCFG, rafaelApanha...
'use strict';

const CHEFE = {   // dur = s do golpe; bate / mira / solta = em que parte dele (0 a 1); tira = parte da vida CHEIA do Rafael; m e m/s
  // Carlos 22/12 (noite): golpes e poderes 50% mais rápidos (dur / 1,5; ácido voa 1,5x); o ácido que pega INFECTA com veneno 2x mais rápido
  soco: { dur: 1.0 / 1.5, bate: 0.5, pega: 2, tira: 0.2 },
  mordida: { dur: 1.2 / 1.5, bate: 0.5, pega: 2, tira: 0.2 },
  // especiais: um a cada 10 s, esteja onde estiver; ora ácido, ora garra
  garra: { dur: 1.3 / 1.5, bate: 0.5, varre: [0.35, 0.6], raio: 3.4, tira: 0.5 },
  cuspe: { dur: 1.2 / 1.5, mira: 0.35, solta: 0.5, boca: 2.7, vel: 8 * 1.5 * 1.5, acerta: 0.7 * 1.6,   // Carlos 23/12: bola quase o dobro do tamanho (desenho x1,9, acerta mais largo) e 50% mais rápida
           tira: 0.5, infecta: 2,
           leque: { soltas: [0.4, 0.55, 0.7], graus: [-28, 0, 28] } },   // Carlos 22/12 (noite): na fúria cospe 3 ácidos seguidos, varrendo de um lado pro outro   // infecta = veneno quantas vezes mais rápido
  // Carlos 22/12 (noite): INVOCAÇÃO. Com o jogador a até 'alcance' m: para, levanta uma mão com a palma pra cima e sobem 8 zumbis do chão em círculo em volta dele
  // Carlos 22/12 (noite): o braço SOBE junto com os zumbis saindo da terra (subir = o tempo do buraco, chao.js), fica no alto 'segura' s com eles parados em pé
  // (ninguém acerta: ainda estão 'saindo'), e quando ele abaixa ('descer' s) os zumbis correm
  cotovelada: { dur: 1.8, bate: 0.62 },
  // Carlos 24/12: VOZ DO CHEFE (sons chefegrito e chefe, squads/squad-jogos/rascunhos/sons/fazer_chefe.py). Grito na tela CHEFE; no mapa, de vez em quando
  // um rosnado; às vezes para e GRITA (folha chefao-grito: enche o peito, joga a cabeça pra trás, urra). A 1ª vez que vê o jogador de perto, sempre grita.
  grito: { dur: 2.0, som: 0.12, quadros: [0.12, 0.25, 0.62, 0.85], ronco: [5, 11], gritaChance: 0.35, ve: 14, tom: 1 / 0.6 },   // s; quando começa o som; mudanças de quadro (fração); s entre um barulho e outro; chance de ser o grito com pose; m; tom (desfaz a voz grave de todo chefão)   // Carlos 23/12: fecha a mão, ergue e desce o cotovelo no chão; na pancada (bate) abre a arena (arena.js)
  invocando: { subir: 2.4 * 1.2,   // Carlos 23/12: os zumbis saem do chão 20% mais devagar; o braço sobe no mesmo ritmo
                segura: 2.5, descer: 0.6, dur: 2.4 * 1.2 + 2.5 + 0.6,   // Carlos 22/12 (noite): gesto mais lento e 2,5 s em pé
    zumbis: 8, raio: 3.2, alcance: 20, cada: 15, primeira: 6 },   // raio = m do círculo; cada = s entre uma e outra
  especialCada: 10,      // s
  socosPorMordida: 3,    // 3 socos, 1 mordida
  ate: 1.4, ataca: 1.7,  // m: chega até aqui do Rafael / daqui já bate
  preparo: 0.5 / 1.5,    // s entre um golpe normal e outro
  raiva: 0.2, correVezes: 2, furia: 1.2,   // Carlos 22/12 (noite): com 20% da vida corre (o dobro da velocidade) e ataca 20% mais rápido e mais vezes (golpes e especiais)
  brilho: 0.3,           // s do brilho vermelho ao levar golpe
  // Carlos 22/12 (noite): sem pose de apanhar (parece mais forte); golpe FORTE (dano no chefão >= forte: 12, granada, crítico...) só freia ele 'lentoDura' s
  forte: 60, lentoDura: 0.3, lentoVel: 0.45,
  poca: 3,               // s da poça de ácido no chão
};
const acidos = [];
let ACIDO = null;
const carregarAcido = async () => { try { const [spr, img] = await Promise.all([fetch('assets/zumbis/acido.json').then(r => r.json()), carregar(`assets/zumbis/acido.${EXT_DESENHO}`)]); ACIDO = { spr, img }; } catch (e) {} };
const ehChefe = z => !!(ZTIPOS[z.tipo] || {}).chefe;
const freiarChefe = (z, dano) => { if (dano >= CHEFE.forte) z.lento = CHEFE.lentoDura; };   // golpe forte: desacelera um instante

function atacarChefe(z, tipo, fx, fy) {   // (fx, fy) = pra onde ele bate
  const m = Math.hypot(fx, fy) || 1; z.acao = { tipo, t: 0 }; z.frente = [fx / m, fy / m]; z.quadro = 0; z.pronto = 0;
  [z.dir, z.espelho] = direcaoDoMundo(fx, fy); if (tipo !== 'grito') tocarSom('zataque', 1, z);
}
// ONDAS DO GRITO (Carlos 24/12): 3 riscos que saem da boca pra frente num leque de 100°, até 8 m; quem estiver MUITO perto (até 5 m) dentro do leque perde 15% da vida
const ONDA_GRITO = { alcance: 8, fere: 5, abre: 100, tira: 0.15, vel: 12, aneis: 3, entre: 0.22, altura: 2.4 };   // m; m; graus; parte da vida; m/s; quantos anéis; s entre eles; m do chão (boca)
const ondasChefe = [];
function atualizarOndasChefe(dt) {
  const O = ONDA_GRITO;
  for (let i = ondasChefe.length - 1; i >= 0; i--) {
    const w = ondasChefe[i]; w.t += dt;
    if (!w.bateu && !raf.morto) { const dx = raf.x - w.x, dy = raf.y - w.y, d = Math.hypot(dx, dy);
      if (w.t * O.vel >= d) { w.bateu = true;   // o primeiro anel chegou nele
        if (d <= O.fere && (dx * w.fx + dy * w.fy) / (d || 1) >= Math.cos(O.abre / 2 * Math.PI / 180)) { perderVida(CFG.vida * O.tira / fatorMelhoria('defesa')); vibrar(800); tocarSom('grito', 0.75); tremor = Math.max(tremor, 0.6); }
      } }
    if (w.t > O.alcance / O.vel + O.entre * O.aneis) ondasChefe.splice(i, 1);
  }
}
function desenharOndasChefe() {
  if (!ondasChefe.length) return; const O = ONDA_GRITO, meio = O.abre / 2 * Math.PI / 180;
  ctx.save(); ctx.lineCap = 'round';
  for (const w of ondasChefe) { const a0 = Math.atan2(w.fy, w.fx);
    for (let k = 0; k < O.aneis; k++) { const r = (w.t - k * O.entre) * O.vel; if (r <= 0.15 || r > O.alcance) continue; const u = r / O.alcance;
      ctx.globalAlpha = (1 - u) * 0.85; ctx.strokeStyle = k % 2 ? '#ffd9c2' : '#ffffff'; ctx.lineWidth = 7 * (1 - u) + 2; ctx.beginPath();
      for (let j = 0; j <= 18; j++) { const a = a0 - meio + 2 * meio * j / 18, [x, y] = telaDe(w.x + Math.cos(a) * r, w.y + Math.sin(a) * r, O.altura * (1 - u * 0.6)); j ? ctx.lineTo(x, y) : ctx.moveTo(x, y); }
      ctx.stroke(); } }
  ctx.restore(); ctx.globalAlpha = 1;
}
// barulhos do chefe pelo mapa (Carlos 24/12): rosnado solto ou, às vezes, o grito com a pose; devolve true se começou a gritar
function vozDoChefe(z, dt, d, dx, dy) {
  const G = CHEFE.grito, pode = !z.porta && ZFOL[ZTIPOS[z.tipo].grito] && ZFOL[ZTIPOS[z.tipo].grito].img && !raf.morto;
  if (!z.viu && pode && d <= G.ve) { z.viu = true; atacarChefe(z, 'grito', dx, dy); return true; }   // viu o jogador: o primeiro grito
  if ((z.ronco = (z.ronco ?? G.ronco[0]) - dt) > 0) return false;
  z.ronco = G.ronco[0] + Math.random() * (G.ronco[1] - G.ronco[0]);
  if (pode && Math.random() < G.gritaChance) { atacarChefe(z, 'grito', dx, dy); return true; }
  tocarSom('chefe', 1, z, G.tom); return false;
}
const ACIDO_TAM = 1.9;   // Carlos 23/12: tamanho da bola de veneno (quase o dobro)
function golpeDoChefe(z, dt, d, dx, dy) {
  dt *= ATAQUE_GERAL; if (z.correndo) dt *= CHEFE.furia;   // Carlos 26/12: golpes 15% mais rápidos (zumbis.js); na fúria: golpes e especiais 20% mais rápidos
  const tipo = z.acao.tipo, G = CHEFE[tipo], antes = z.acao.t / G.dur; z.acao.t += dt; const p = z.acao.t / G.dur, passou = v => antes < v && p >= v;
  z.quadro = Math.min(4, Math.floor(p * 5));
  if (tipo === 'cotovelada') { if (p < 0.3) { z.frente = [dx / (d || 1), dy / (d || 1)]; [z.dir, z.espelho] = direcaoDoMundo(dx, dy); } if (passou(G.bate)) abrirArena(z.x, z.y); }
  else if (tipo === 'grito') {
    const Q = G.quadros; z.quadro = Q.filter(q => p >= q).length;
    if (passou(G.som)) { tocarSom('chefegrito', 1, z, G.tom * 0.95); if (d < 12) tremor = Math.max(tremor, 0.35 * (1 - d / 12)); ondasChefe.push({ x: z.x, y: z.y, fx: z.frente[0], fy: z.frente[1], t: 0, z, bateu: false }); }
  }
  else if (tipo === 'invocando') {
    const t = z.acao.t; if (!z.acao.invocou) { z.acao.invocou = true; z.frente = [dx / (d || 1), dy / (d || 1)]; [z.dir, z.espelho] = direcaoDoMundo(dx, dy); invocarDoChao(z); }
    z.quadro = t < G.subir ? Math.min(4, Math.floor(t / G.subir * 5)) : t < G.subir + G.segura ? 4 : Math.max(0, 4 - Math.floor((t - G.subir - G.segura) / G.descer * 5));
  }
  else if (tipo === 'cuspe') {
    if (p < G.mira) { z.frente = [dx / (d || 1), dy / (d || 1)]; [z.dir, z.espelho] = direcaoDoMundo(dx, dy); }
    const L = G.leque, soltas = z.correndo ? L.soltas : [G.solta];
    soltas.forEach((s, i) => { if (!passou(s)) return;
      const g = z.correndo ? L.graus[i] * Math.PI / 180 : 0, [fx, fy] = z.frente, ux = fx * Math.cos(g) - fy * Math.sin(g), uy = fx * Math.sin(g) + fy * Math.cos(g), a = telaDe(0, 0), f = telaDe(ux, uy);
      acidos.push({ x: z.x + ux, y: z.y + uy, z: G.boca, ux, uy, ang: Math.atan2(f[1] - a[1], f[0] - a[0]), foi: 0, t: 0, livre: false, parou: null, chao: 0 });
      tocarSom('zdor', 1, z, 0.6);
    });
  } else if (passou(G.bate)) {   // garra: meia-lua toda na frente dele; soco e mordida: perto
    if (tipo === 'garra' && z.porta && z.porta.feitas) derrubarCerca(z.porta, z);
    if (!raf.morto && d <= (G.raio || G.pega) && dx * z.frente[0] + dy * z.frente[1] >= 0) { if (tipo !== 'mordida') tocarSom('soco', 1); rafaelApanha(z, G.tira); }
  }
  if (p >= 1) { z.acao = null; z.quadro = 0; }
}
// os 8 zumbis do chão em círculo em volta do jogador (chao.js: buraco e 'saindo', depois caçam como os outros)
function invocarDoChao(z) {
  const I = CHEFE.invocando, giro = Math.random() * Math.PI * 2; carregarChao();
  for (let i = 0; i < I.zumbis; i++) {
    const a = giro + i / I.zumbis * Math.PI * 2;
    for (const r of [I.raio, I.raio * 0.75, I.raio * 1.3]) {   // atrás de parede: tenta mais perto ou mais longe
      const x = raf.x + Math.cos(a) * r, y = raf.y + Math.sin(a) * r;
      if (dentroDeSolido(x, y) || !tipoPronto('esqueleto')) continue;
      fila9.unshift({ x, y, chao: 'asfalto', tipo: 'esqueleto', t: relogio9 - 1, chefe: z }); break;
    }
  }
  tocarSom('zataque', 1, z, 0.5); tremor = Math.max(tremor, 0.35);
}
// zumbi da invocação: fica parado em pé enquanto o chefão segura o braço no alto (chao.js saindoDoChao)
const presoPeloChefe = z => { const c = z.chefe, A = c && c.acao, I = CHEFE.invocando; return !!(A && A.tipo === 'invocando' && c.estado !== 'morto' && A.t < I.subir + I.segura); };
function atualizarChefe(z, dt, d) {
  const b = z.porta, dx = raf.x - z.x, dy = raf.y - z.y, T = ZTIPOS[z.tipo];
  z.brilho = Math.max(0, (z.brilho || 0) - dt); z.lento = Math.max(0, (z.lento || 0) - dt);
  z.correndo = z.dano >= 1 - CHEFE.raiva - 1e-6; const fu = (z.correndo ? CHEFE.furia : 1) * ATAQUE_GERAL;   // Carlos 26/12: +15% (zumbis.js); fúria: os relógios dos ataques andam 20% mais rápido (ataca mais vezes)
  if (!b && !arena.feita) z.fuga = (z.fuga || 0) + dt;   // Carlos 23/12: tempo sem a arena abrir; passou de ARENA.fuga, ele corre atrás
  if (!b) { z.relogio = (z.relogio || 0) + dt * fu; z.invoca = (z.invoca ?? CHEFE.invocando.cada - CHEFE.invocando.primeira) + dt * fu; }   // conta desde que entrou
  if (z.acao) return golpeDoChefe(z, dt, d, dx, dy);
  z.quadro = 0; if (raf.morto) return;
  if (vozDoChefe(z, dt, d, dx, dy)) return;
  let tx = raf.x, ty = raf.y, pare = CHEFE.ate;
  if (b) {   // na passagem: uma garrada derruba a cerca inteira e ele entra
    const K = ZCFG.chegada, fora = (z.x - b.a[0]) * b.n[0] + (z.y - b.a[1]) * b.n[1];
    if (fora <= -K.dentro + 0.1) { z.porta = null; z.estado = 'cacando'; return; }
    if (b.feitas && fora < 1.4 && fora > -0.3) return atacarChefe(z, 'garra', -b.n[0], -b.n[1]);
    [tx, ty] = naCerca(b, z.u, -K.dentro); pare = 0;
  } else if (!arena.feita && d <= ARENA.perto) {   // arena (Carlos 23/12): a 1ª vez que o jogador chega perto, cotovelada no chão
    if (ZFOL[T.cotovelada] && ZFOL[T.cotovelada].img) return atacarChefe(z, 'cotovelada', dx, dy);
    abrirArena(z.x, z.y);   // sem o desenho (ainda baixando): abre do mesmo jeito
  } else if (z.invoca >= CHEFE.invocando.cada && d <= CHEFE.invocando.alcance && ZFOL[T.invocando] && ZFOL[T.invocando].img) { z.invoca = 0; return atacarChefe(z, 'invocando', dx, dy); }
  else if (z.relogio >= CHEFE.especialCada) { z.relogio -= CHEFE.especialCada; z.especiais = (z.especiais || 0) + 1; return atacarChefe(z, z.especiais % 2 ? 'cuspe' : 'garra', dx, dy); }
  else if (d <= CHEFE.ataca && (z.pronto = (z.pronto || 0) + dt * fu) >= CHEFE.preparo) {
    z.golpes = (z.golpes || 0) + 1; return atacarChefe(z, z.golpes % (CHEFE.socosPorMordida + 1) ? 'soco' : 'mordida', dx, dy);
  }
  const mx = tx - z.x, my = ty - z.y, dd = Math.hypot(mx, my) || 1;
  z.correndo = z.dano >= 1 - CHEFE.raiva - 1e-6 || (!arena.feita && z.fuga >= ARENA.fuga);
  [z.dir, z.espelho] = direcaoDoMundo(mx, my);
  if (dd <= pare) return;
  const ax = z.x, ay = z.y, v = Math.min(T.vel * VEL_GERAL * (z.correndo ? CHEFE.correVezes : 1) * (z.lento > 0 ? CHEFE.lentoVel : 1) * dt, dd - pare);
  z.x += mx / dd * v; z.y += my / dd * v; if (!b) resolver(z, T.raioParede);
  const andou = Math.hypot(z.x - ax, z.y - ay); z.dist += andou; if (andou > 0) z.quadro = 1 + Math.floor(z.dist / (z.correndo ? T.passoCorre : T.passo)) % 4;
}
function derrubarCerca(b, z) {
  while (b.feitas > 0) {
    const t = b.tabuas[--b.feitas], [x, y] = naCerca(b, Math.max(0, Math.min(b.L, t.u0 + Math.cos(t.ang) * t.c / 2)), -0.1), s = Math.random() - 0.5;
    soltas.push({ b, t, x, y, z: 0.6 + Math.random(), vx: -b.n[0] * 3 + b.U[0] * s * 4, vy: -b.n[1] * 3 + b.U[1] * s * 4, vz: 2 + Math.random() * 2, ang: t.ang, gira: s * 14, chao: 0 });
  }
  tocarSom('explosao', 0.7, z, 1.5); tremor = Math.max(tremor, 0.5);
}

function atualizarAcidos(dt) {
  const G = CHEFE.cuspe;
  for (let i = acidos.length - 1; i >= 0; i--) {
    const a = acidos[i]; a.t += dt;
    if (a.parou) { a.chao += dt; if (a.chao > CHEFE.poca) acidos.splice(i, 1); continue; }
    const e = G.vel * dt; a.x += a.ux * e; a.y += a.uy * e; a.foi += e; a.z = Math.max(1.1, G.boca - a.foi * 0.9);
    const bateu = dentroDeSolido(a.x, a.y); if (!bateu) a.livre = true;
    const pegou = !raf.morto && Math.hypot(raf.x - a.x, raf.y - a.y) < G.acerta;
    if (pegou || (bateu && a.livre)) { a.parou = pegou ? 'rafael' : 'coisa'; a.x -= a.ux * 0.2; a.y -= a.uy * 0.2; a.livre = true; tocarSom('explosao', 0.55, a, 1.8); if (pegou) { rafaelApanha({ x: a.x - a.ux, y: a.y - a.uy }, G.tira, true); if (raf.veneno > 0) raf.venenoVezes = G.infecta; } continue; }
    const [sx, sy] = telaDe(a.x, a.y, a.z);   // passou do Rafael e saiu da tela: some
    if ((raf.x - a.x) * a.ux + (raf.y - a.y) * a.uy < 0 && (Math.abs(sx - cam.x) > W / zoom / 2 + 80 || Math.abs(sy - cam.y) > H / zoom / 2 + 80)) acidos.splice(i, 1);
  }
}
function desenharAcido(a) {
  if (!ACIDO) return;
  const [w, h] = ACIDO.spr.quadro, k = 1.9 * 1.15 * ACIDO_TAM * -EZ[1] / h, explode = a.parou && a.chao < 0.45, poca = a.parou && !explode;   // quadro = 1,9 m de altura
  const q = !a.parou ? Math.floor(a.t * 10) % 2 : explode ? 2 + Math.floor(a.chao / 0.15) : 5, [x, y] = telaDe(a.x, a.y, poca ? 0 : a.z);
  ctx.save(); ctx.globalAlpha = poca ? Math.min(1, CHEFE.poca - a.chao) : 1; ctx.translate(x, y);
  if (!a.parou) ctx.rotate(a.ang);
  ctx.drawImage(ACIDO.img, q * w, 0, w, h, -w * k / 2, -h * k / 2, w * k, h * k); ctx.restore();
}
// risco da garra: meia-lua no chão que o braço varreu (mostra até onde pega)
function desenharGarras() {
  for (const z of zumbis) {
    if (!z.acao || z.acao.tipo !== 'garra' || !z.frente) continue;
    const G = CHEFE.garra, p = (z.acao.t / G.dur - G.varre[0]) / (G.varre[1] - G.varre[0]); if (p <= 0 || p >= 2.2) continue;
    const a0 = Math.atan2(z.frente[1], z.frente[0]) - Math.PI / 2, ate = Math.min(1, p) * Math.PI, alfa = p > 1 ? (2.2 - p) / 1.2 : 1;
    const arco = r => { for (let i = 0; i <= 16; i++) { const a = a0 + ate * i / 16, [x, y] = telaDe(z.x + Math.cos(a) * r, z.y + Math.sin(a) * r, 0.05); i ? ctx.lineTo(x, y) : ctx.moveTo(x, y); } };
    ctx.beginPath(); ctx.moveTo(...telaDe(z.x, z.y)); for (let i = 0; i <= 16; i++) { const a = a0 + ate * i / 16; ctx.lineTo(...telaDe(z.x + Math.cos(a) * G.raio, z.y + Math.sin(a) * G.raio)); }
    ctx.closePath(); ctx.globalAlpha = 0.16 * alfa; ctx.fillStyle = '#c01810'; ctx.fill();
    ctx.strokeStyle = '#ffd9c8'; for (const [r, l] of [[1, 5], [0.9, 4], [0.8, 3], [0.7, 2]]) { ctx.globalAlpha = 0.6 * alfa * r; ctx.lineWidth = l; ctx.beginPath(); arco(G.raio * r); ctx.stroke(); }
  }
  ctx.globalAlpha = 1;
}
// brilho vermelho leve em volta do lugar do golpe (dentro do corpo)
const tela2 = document.createElement('canvas'), c2 = tela2.getContext('2d');
function brilhoGolpe(f, r, k) {
  const [w, h] = f.spr.quadro, g = f.golpe; if (tela2.width !== w || tela2.height !== h) { tela2.width = w; tela2.height = h; }
  c2.globalCompositeOperation = 'source-over'; c2.clearRect(0, 0, w, h); c2.drawImage(f.img, f.quadro * w, f.linha * h, w, h, 0, 0, w, h);
  const px = f.spr.pe[0] + g.lado * 40 * (f.espelhar ? -1 : 1), py = f.spr.pe[1] - f.spr.altura_parado * 0.42, R = f.spr.altura_parado * 0.32, gr = c2.createRadialGradient(px, py, 0, px, py, R);
  gr.addColorStop(0, 'rgba(255,40,20,1)'); gr.addColorStop(1, 'rgba(255,40,20,0)');
  c2.globalCompositeOperation = 'source-in'; c2.fillStyle = gr; c2.fillRect(0, 0, w, h);
  const fx = r[0] + f.spr.pe[0] * k; ctx.save(); ctx.globalAlpha = 0.28 * g.forca;   // Carlos 22/12 (noite): só uma leve vermelhada, transparente (mostra o chefão) ctx.translate(fx, r[1]); if (f.espelhar) ctx.scale(-1, 1);
  ctx.drawImage(tela2, -f.spr.pe[0] * k, 0, w * k, h * k); ctx.restore();
}
// a tela escurece, aparece CHEFÃO bem grande e volta pro jogo (parado enquanto isso)
const elCena = document.getElementById('cenaChefao'), CENA = 2.5;   // Carlos 24/12: mais rápida (era 4) e escrito CHEFE; s (a animação no index.html tem o mesmo tempo)
let cenaChefao = 0;
function abrirCenaChefao() { cenaChefao = CENA; elCena.classList.remove('mostra'); void elCena.offsetWidth; elCena.classList.add('mostra'); if (VOZES.comecar) tocarVoz('comecar'); else tocarSom('chefegrito', 1, null, 0.95); tremor = Math.max(tremor, 0.5); }   // Carlos 24/12: o grito do chefe (o mesmo da tela de carregamento, que o Carlos aprovou)
// enquanto o chefão vive: 1 zumbi de qualquer tipo, por qualquer passagem, a cada 20 s
const REFORCO = { tipos: ['lento', 'mulher', 'menino', 'magro'], ruas: ['rua-lateral', 'ricarte'] };
function reforcarChefao(dt) {
  const cada = dadosDaOnda(onda.n).reforco; if (!cada || !(onda.fila.some(f => f.tipo === 'chefao') || zumbis.some(z => ehChefe(z) && z.estado !== 'morto'))) return;
  if ((onda.reforco = (onda.reforco || 0) + dt) < cada) return;
  // Carlos 22/12 (noite): só pra atrapalhar: João, Maria, menino e Magrelo alternando, pela rua lateral (paralela ao GP) e pela Ricarte (do outro lado, em frente), alternando
  onda.reforco -= cada; const n = onda.reforcoN = (onda.reforcoN || 0) + 1, tipos = REFORCO.tipos.filter(t => tipoPronto(t)), ruas = BAR.filter(b => REFORCO.ruas.includes(b.nome));
  if (!tipos.length) return;
  onda.fila.unshift({ t: 0, b: ruas.length ? ruas[n % ruas.length] : BAR[n % BAR.length], tipo: tipos[n % tipos.length] });
}
// rosto, nome (BRUTUMOR) e barra de vida dele, embaixo do letreiro da onda
const elChefe = document.getElementById('chefe');
const carregarRosto = () => { elChefe.querySelector('img').src = `assets/ui/retrato-chefao.${EXT_DESENHO}`; };   // depois do JOGAR
function mostrarChefe() {
  const z = zumbis.find(z => ehChefe(z) && z.estado !== 'morto'); elChefe.hidden = !z;
  if (z) elChefe.querySelector('i').style.width = Math.max(0, 100 * (1 - z.dano)) + '%';
}
