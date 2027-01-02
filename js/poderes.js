// Paraíso dos Mortos — PODERES dos zumbis (Carlos 08/12)
// Roberto (gordo): depois de morrer na mão (7 socos, 4 canos ou 3 tiros) grita e corre atrás do Rafael. Chegou pertinho (ou deu 5 s): para, incha, grita e EXPLODE veneno verde.
// Magrelo (magro): depois de morrer na mão (6 socos, 4 canos ou 3 tiros) ajoelha, arranca a CABEÇA e joga em linha reta, até 10 m.
// Quem tem poder diz no ZTIPOS: poder = 'explode' ou 'cabeca'. Usa zumbis, raf, resolver, telaDe, ctx, C...
'use strict';

const POD = {
  // tira = parte da vida CHEIA que vai embora; os dois também envenenam
  // raiva = s gritando antes de correr; tempo = s até explodir; encosta = m: Roberto que entra correndo (onda 9) estoura nisso; perto = m: chegou nisso, para; incha = s inchando; raio = m que a explosão pega
  // Rafael anda 3,2 e corre 5,8 m/s: correndo escapa, andando não
  explode: { raiva: 0.8, tempo: 5, encosta: 0.8, vel: 4.3, passo: 0.55, perto: 1.2, incha: 0.7, raio: 3.5, tira: 0.5, gas: 45 },
  cabeca: { mira: 1.0, solta: 1.4, fim: 1.8, vel: 8, alcance: 10, acerta: 0.5, tira: 0.4, altura: 0.6, some: 8, tonto: 3 },   // tonto = s atordoado (Carlos 24/12)   // s: para de mirar / joga / cai morto; m/s; m; m; parte; m; s no chão
};
const cabecas = [];        // voando ou caídas
let imgCabeca = null, tremor = 0;
const carregarCabeca = async () => { try { imgCabeca = await carregar(`assets/zumbis/cabeca-magro.${EXT_DESENHO}`); } catch (e) {} };
const usandoPoder = z => z.estado === 'furioso' || z.estado === 'jogando';   // já "morreu": não muda de ideia
// Carlos 17/12: o Roberto SURTADO (gritando e correndo atrás pra explodir) não é mais invencível. Soco não adianta. Para ele:
// 2 tiros de pistola (ou da metralhadora) ou 3 tiros de 12 de longe: para e ESTOURA ali mesmo; 3 golpes de cano ou taco: cai morto (assumido: sem explodir, senão pegava em quem bateu);
// crítico/headshot, 12 de perto (até 1,2 m) ou lança-chamas (lancachamas.js): morre na hora, sem explodir
const SURTO = { tiro: 2, doze: 3, cano: 3 };
const surtando = z => z.estado === 'furioso' && !z.correndo && z.incha == null;
function golpeNoSurto(z, arma) {   // golpearZumbis (zumbis.js) e a metralhadora (arma = { tiro: true })
  const n = arma.leque ? SURTO.doze : arma.tiro ? SURTO.tiro : (arma.como || arma.nome) === 'cano' ? SURTO.cano : 0;
  if (arma.som) tocarSom(arma.som, 0.95);
  if (!n) return true;   // soco, chute: nada
  const R = arma.nome ? regraDoGolpe(arma) : { chance: 0 }, critico = raf.instaT > 0 || Math.random() < R.chance, limpo = critico || (arma.mult || 0) >= 3;
  sangrar(z.x, z.y, z.x - raf.x, z.y - raf.y);
  z.surto = limpo ? 1 : (z.surto || 0) + 1 / n;
  if (z.surto < 0.999) { pagarGolpe(z); tocarSom('zdor', 0.6, z); return true; }
  if (critico) popups.push({ x: z.x, y: z.y, txt: raf.instaT > 0 ? 'INSTA KILL!' : R.texto, t: 0, cor: '#ff8a1f' });
  if (arma.tiro && !limpo) { explodir(z, Math.hypot(z.x - raf.x, z.y - raf.y)); return true; }   // tiro: para e estoura onde está
  pagarGolpe(z, critico ? CFG.moedasCritico : 0); tocarSom('zmorte', 1, z); z.caindo = true; z.porta = null; morrerZumbi(z);   // cai morto, sem explodir
  return true;
}

function comecarPoder(z) {
  Object.assign(z, { estado: ZTIPOS[z.tipo].poder === 'explode' ? 'furioso' : 'jogando', t: 0, quadro: 0, acao: null, encarando: false, pisca: 0, incha: null });
  tocarSom('zataque', 0.9, z);
}
// moedas (Carlos 16/12): cada golpe ou tiro do jogador que acerta paga pelo tipo do zumbi (zumbis.js); quem morre sem nunca ter
// apanhado do jogador (granada, metralhadora, explosão do Roberto, nuke) paga uma vez na morte, pra ninguém morrer de graça
// especial = valor único (crítico, fogo: CFG.moedasCritico/moedasFogo). Vários acertos no mesmo zumbi juntos (chumbos da 12) viram UM número só:
// somam no mesmo "+N"; se um deles foi especial, o zumbi paga só o valor único dele
// Carlos 01/01: golpe do jogador não mostra mais o "+N": conta um HIT (hits.js). Só a morte sem golpe (morte = true) mostra o "+N".
function pagarGolpe(z, especial = 0, morte = false) {
  const dobro = raf.dobroT > 0 ? 2 : 1, n = (especial || CFG.moedasPorGolpe[z.tipo] || CFG.moedasPorGolpe.outro) * dobro; z.pago = true;   // Double Points (suprimentos.js): dobro
  const agora = performance.now() / 1000; if (!morte && !(agora - (z.hitT ?? -9) < 0.02)) contarHit(); z.hitT = agora;   // vários chumbos no mesmo zumbi no mesmo instante = 1 hit
  const P = z.popMoeda, junto = P && agora - P.quando < 0.3;
  const ganha = !junto ? n : P.especial ? 0 : especial ? n - P.n : n;
  moedas += ganha; elMoedas.textContent = moedas; placar.pontos += ganha;   // pontos da partida (fase.js)
  if (junto) { if (!P.especial) { P.n = especial ? n : P.n + n; P.especial = !!especial; if (P.pop) P.pop.txt = '+' + P.n; } return; }
  z.popMoeda = { quando: agora, n, especial: !!especial };
  if (morte && !matandoTudo) popups.push(z.popMoeda.pop = { x: z.x, y: z.y, txt: '+' + n, t: 0 });
}
// Carlos 22/12 (noite): o chefão caiu: todo zumbi do mapa cai morto junto (sem explodir), e quem ia entrar não entra mais
function matarTodosComOChefe(c) {
  onda.fila.length = 0; fila9.length = 0; const antes = matandoTudo; matandoTudo = true;   // sem chuva de +moedas na tela
  for (const z of zumbis) if (z !== c && z.estado !== 'morto' && !ehChefe(z)) { z.dano = 1; z.acao = null; z.porta = null; z.creditado = true; if (ZTIPOS[z.tipo].poder) morrerLimpo(z); else morrerZumbi(z); }
  matandoTudo = antes;
}
// ESPECIAL QUE EXPLODE EM ESQUELETO (cúpula do Lucca, barril do Carlos): o zumbi espirra sangue, voa P.joga m pra longe de (cx, cy) em P.voa s
// e cai virando esqueleto (zumbis.js viraEsq); o chefão só perde P.chefao da vida. Conta como golpe do especial (não enche a barra de novo).
// antes da explosão/cúpula: abre (decode) as folhas de apanhar, morrer e esqueleto dos zumbis vivos, pra o navegador não travar abrindo tudo no quadro da explosão
const _aquecido = new Set(), _tela1 = document.createElement('canvas').getContext('2d');
function aquecerMortes() {
  const nomes = new Set([ZTIPOS.lento.esqueleto]);
  for (const z of zumbis) { const T = ZTIPOS[z.tipo]; if (T && z.estado !== 'morto') for (const v of Object.values(T)) if (typeof v === 'string' && ZFOL[v]) nomes.add(v); }
  for (const n of nomes) { const F = ZFOL[n]; if (!F || !F.img || _aquecido.has(n)) continue; _aquecido.add(n); (F.img.decode ? F.img.decode() : Promise.resolve()).then(() => _tela1.drawImage(F.img, 0, 0, 1, 1, 0, 0, 1, 1)).catch(() => {}); }
}
// especial ficou pronto (especial.js): deixa as folhas do personagem (finalização, zumbi agarrado) e as mortes já abertas antes de usar (Carlos 01/01: a 1ª finalização do Léo travava abrindo as imagens no meio da horda)
function aquecerFolhas() {
  for (const n in FOL) { const F = FOL[n], c = 'p:' + n; if (!F || !F.img || _aquecido.has(c)) continue; _aquecido.add(c); (F.img.decode ? F.img.decode() : Promise.resolve()).then(() => _tela1.drawImage(F.img, 0, 0, 1, 1, 0, 0, 1, 1)).catch(() => {}); }
  aquecerMortes();
}
function jogarVirandoEsqueleto(z, cx, cy, P) {
  z.creditado = true; marcarFonte(z, 'Especial'); const T = ZTIPOS[z.tipo];
  if (T.chefe) { z.dano += P.chefao; z.brilho = CHEFE.brilho; z.ladoBrilho = Math.random() - 0.5; if (z.dano > 0.999) { creditarMorte(z); morrerZumbi(z); } return; }
  z.porta = null; z.esqueleto = T.poder === 'cabeca' || !T.esqueleto ? ZTIPOS.lento.esqueleto : T.esqueleto;
  const dx = z.x - cx, dy = z.y - cy, d = Math.hypot(dx, dy) || 1;
  sangrar(z.x, z.y, dx, dy, true); sangrar(z.x, z.y, dx, dy, true); tocarSom('zmorte', 0.5, z);
  if (usandoPoder(z) || z.estado === 'saindo' || z.estado === 'dormindo') { z.dano = 1; morrerZumbi(z, ZCFG.esqueleto + ZCFG.viraEsqueleto * 0.5); return; }   // sem como voar: vira esqueleto ali mesmo
  z.dano = 0.999; z.quadro = 0; z.acao = { tipo: 'apanha', empurra: P.joga / ZCFG.empurrao, dura: P.voa / ZCFG.tempoApanha, sobe: P.sobe, morteDepois: true, viraEsq: true, t: 0, nx: -dx / d, ny: -dy / d };
}
function morrerZumbi(z, t = 0) {
  if (z.estado !== 'morto' && !z.pago) pagarGolpe(z, 0, true);
  if (z.estado !== 'morto') { placar.mortes++; contarMorteCombo(z); if (ehChefe(z)) { chefaoMorreu(z); matarTodosComOChefe(z); } }   // fase.js
  if (z.chao) { t = Math.max(t, ZTIPOS[z.tipo].tempoMorre || ZCFG.tempoMorre); z.chao = null; }   // derrubado (zumbis.js): já está deitado, não levanta pra cair de novo
  talvezSoltarKit(z); talvezSoltarPoder(z); contarMorte(); Object.assign(z, { estado: 'morto', t, quadro: 0, acao: null, encarando: false, pisca: 0 }); }

function atualizarPoder(z, dt) {
  const antes = z.t, dx = raf.x - z.x, dy = raf.y - z.y, d = Math.hypot(dx, dy) || 1; z.t += dt;
  if (z.estado === 'jogando') {
    const P = POD.cabeca;
    if (z.t < P.mira || !z.mira) { z.mira = [dx / d, dy / d]; [z.dir, z.espelho] = direcaoDoMundo(dx, dy); }
    z.quadro = z.t < P.mira / 2 ? 0 : z.t < P.mira ? 1 : z.t < P.solta ? 2 : 3;
    if (antes < P.mira && z.t >= P.mira) sangrar(z.x, z.y, -dx, -dy);
    if (antes < P.solta && z.t >= P.solta) {
      const [ux, uy] = z.mira; tocarSom('zmorte', 0.8, z);
      cabecas.push({ x: z.x + ux * 0.3, y: z.y + uy * 0.3, z: 1.3, ux, uy, foi: 0, ang: 0, livre: false, chao: 0, lado: telaDe(ux, uy)[0] < telaDe(0, 0)[0] ? -1 : 1 });
    }
    if (z.t >= P.fim) morrerZumbi(z, ZCFG.tempoMorre);
    return;
  }
  const P = POD.explode, corre = z.t - P.raiva;
  if (z.incha !== null) {   // parou: incha, grita e explode
    z.incha += dt; z.quadro = Math.min(4, Math.floor(z.incha / P.incha * 5)); z.pisca = 0.45 * z.incha / P.incha * (Math.sin(z.incha * 45) > 0);
    if (z.incha >= P.incha) explodir(z, d);
    return;
  }
  [z.dir, z.espelho] = direcaoDoMundo(dx, dy);
  z.pisca = 0.15 + 0.3 * Math.max(0, Math.sin(z.t * z.t * 3 + z.t * 8));   // pisca cada vez mais rápido
  if (corre < 0) return;
  if (z.correndo) { if (!raf.morto && d <= P.encosta) return explodir(z, d); }   // onda 9: sem limite de tempo, estoura ao encostar
  else if (corre >= P.tempo - P.incha || (!raf.morto && d <= P.perto)) { z.incha = 0; z.quadro = 0; tocarSom('zmorte', 1, z); return; }
  let ax = z.x, ay = z.y; const v = velRobertoCorrendo() * velOnda() * velRoberto() * dt, b = z.porta;
  if (!b) { const e = Math.min(v, d); z.x += dx / d * e; z.y += dy / d * e; resolver(z, ZCFG.raio); }
  else {   // ainda na passagem: com tábua não passa (estoura ali mesmo); aberta, entra correndo
    const [tx, ty] = naCerca(b, z.u, b.feitas ? ZCFG.chegada.fora : -ZCFG.chegada.dentro), px = tx - z.x, py = ty - z.y, dd = Math.hypot(px, py), e = Math.min(v, dd);
    if (dd > 0.05) { z.x += px / dd * e; z.y += py / dd * e; } else if (!b.feitas) z.porta = null;
    else if (z.correndo) { derrubarCerca(b, z); return explodir(z, d); }   // chegou na cerca com tábua: estoura e derruba
  }
  z.dist += Math.max(Math.hypot(z.x - ax, z.y - ay), v * 0.6); z.quadro = 1 + Math.floor(z.dist / P.passo) % 4;   // preso: corre no lugar
}
function explodir(z, d, exceto) {   // exceto: multiplayer, quem já levou a explosão no aparelho dele
  const P = POD.explode;
  for (let i = 0; i < 4; i++) sangrar(z.x, z.y, Math.cos(i * 1.57), Math.sin(i * 1.57));
  for (let i = 0; i < P.gas; i++) {   // nuvem de veneno até onde a explosão pega
    const a = Math.random() * 6.283, r = Math.sqrt(Math.random()) * P.raio;
    fumacas.push({ x: z.x + Math.cos(a) * r * 0.25, y: z.y + Math.sin(a) * r * 0.25, vx: Math.cos(a) * r * 1.6, vy: Math.sin(a) * r * 1.6, z: 0.2 + Math.random(), r: 0.5 + Math.random() * 0.5, t: 0, sobe: 0.3, forca: 1.7 });
  }
  tocarSom('explosao', 1, z); tremor = Math.max(tremor, Math.max(0, 1 - d / 15)); deixarPoca(z.x, z.y, true);
  morrerZumbi(z); z.porta = null; quebrarMurosPerto(z.x, z.y, P.raio); baterNasTorresPerto(z.x, z.y, P.raio);   // explosão = 5 golpes na barricada (barricada.js) e na metralhadora (metralhadora.js)
  for (const o of [...zumbis]) {   // Carlos 13/12: a explosão mata quem está em volta, como a granada; outro Roberto não morre: explode em cadeia
    if (o === z || o.estado === 'morto') continue;
    const T = ZTIPOS[o.tipo], dx = o.x - z.x, dy = o.y - z.y;
    if (Math.hypot(dx, dy) > P.raio || !linhaLivre(z.x, z.y, o.x, o.y) || T.chefe) continue;
    if (T.poder === 'explode') { if (o.incha === null || o.incha === undefined) Object.assign(o, { estado: 'furioso', incha: 0, quadro: 0, t: P.raiva, correndo: false, acao: null }); continue; }
    sangrar(o.x, o.y, dx, dy); o.dano = 1; o.porta = null; o.esqueleto = T.poder === 'cabeca' || !T.esqueleto ? ZTIPOS.lento.esqueleto : T.esqueleto; morrerZumbi(o, ZCFG.esqueleto + ZCFG.viraEsqueleto);
  }
  if (d <= P.raio && !z.semDano && !z.doAmigo) rafaelApanha(z, P.tira, true);   // doAmigo: Roberto que a ajuda dos amigos estourou não machuca o jogador (amigos.js)
  if (!z.semDano) explosaoNosAmigos(z, P.raio, P.tira, exceto);   // multiplayer: os amigos perto também (juntos.js)
}

// POÇA DE VENENO (Carlos 24/12): onde o Roberto explode fica uma poça de ácido nos restos dele por POCA.dura s; o personagem que pisa nela fica infectado
const POCA = { dura: 30, raio: 1.1, tam: 1.35, surge: 0.4, some: 2, bolhas: 1.5 };   // s; m de quem pisa; x o tamanho da poça do ácido do chefão; s aparecendo/sumindo; bolhas de veneno por s
const pocas = [];
function deixarPoca(x, y, avisa) { if (pocas.some(p => p.t < 2 && Math.hypot(p.x - x, p.y - y) < 0.6)) return;   // multiplayer: a mesma explosão vinda de dois aparelhos
  pocas.push({ x, y, t: 0 }); if (avisa) avisarMundo({ t: 'pv', x: Math.round(x * 100) / 100, y: Math.round(y * 100) / 100 }); }   // multiplayer: os amigos veem e pisam também (juntos.js)
function atualizarPocas(dt) {
  for (let i = pocas.length - 1; i >= 0; i--) {
    const p = pocas[i]; p.t += dt; if (p.t > POCA.dura) { pocas.splice(i, 1); continue; }
    if (!raf.morto && p.t > POCA.surge && Math.hypot(raf.x - p.x, raf.y - p.y) < POCA.raio && !leoTravado() && !rafaelTravado() && !luccaTravado() && !carlosTravado()) envenenar();
    if (Math.random() < dt * POCA.bolhas) fumacas.push({ x: p.x + (Math.random() - 0.5) * 1.2, y: p.y + (Math.random() - 0.5) * 0.8, vx: 0, vy: 0, z: 0.05, r: 0.18 + Math.random() * 0.15, t: 0, sobe: 0.35, forca: 0.5 });
  }
}
function desenharPocas() {   // no chão, embaixo de tudo (jogo.js): o quadro da poça do ácido do chefão (chefao.js), maior
  if (!ACIDO || !pocas.length) return;
  const [w, h] = ACIDO.spr.quadro, k = 1.9 * 1.15 * ACIDO_TAM * POCA.tam * -EZ[1] / h;
  for (const p of pocas) {
    const [x, y] = telaDe(p.x, p.y, 0); ctx.globalAlpha = Math.min(1, p.t / POCA.surge, (POCA.dura - p.t) / POCA.some);
    const e = k * (0.6 + 0.4 * Math.min(1, p.t / POCA.surge)); ctx.drawImage(ACIDO.img, 5 * w, 0, w, h, x - w * e / 2, y - h * e / 2, w * e, h * e);
  }
  ctx.globalAlpha = 1;
}

const dentroDeSolido = (x, y) => solidos.some(s => s.caixa ? x > s.caixa[0] && x < s.caixa[1] && y > s.caixa[2] && y < s.caixa[3] : Math.hypot(x - s.ponto[0], y - s.ponto[1]) < s.ponto[2]);
function atualizarCabecas(dt) {
  tremor = Math.max(0, tremor - dt * 2.5);
  const P = POD.cabeca;
  for (let i = cabecas.length - 1; i >= 0; i--) {
    const c = cabecas[i];
    if (c.parou) {   // caiu: rola um pouco e fica no chão
      c.z = Math.max(0.2, c.z - 5 * dt); c.chao += dt;
      if (c.chao < 0.5) c.ang += c.lado * 7 * (0.5 - c.chao) * dt;
      if (c.chao > P.some) cabecas.splice(i, 1);
      continue;
    }
    const e = P.vel * dt; c.x += c.ux * e; c.y += c.uy * e; c.foi += e; c.ang += c.lado * 11 * dt;
    c.z = 0.2 + 1.1 * (1 - (c.foi / P.alcance) ** 2);
    const bateu = dentroDeSolido(c.x, c.y); if (!bateu) c.livre = true;   // jogada lá de fora da cerca: só bate em algo depois de entrar
    if (!raf.morto && Math.hypot(raf.x - c.x, raf.y - c.y) < P.acerta) { c.parou = true; tocarSom('soco', 1); rafaelApanha({ x: c.x - c.ux, y: c.y - c.uy }, P.tira); atordoar(P.tonto); }   // Carlos 24/12: além de infectar, deixa tonto
    else if (c.foi >= P.alcance || (bateu && c.livre)) { c.parou = true; sangrar(c.x, c.y, c.ux, c.uy); }
  }
}
function desenharCabeca(c) {
  if (!imgCabeca) return;
  const h = POD.cabeca.altura * -EZ[1], w = h * imgCabeca.width / imgCabeca.height, [sx, sy] = telaDe(c.x, c.y), [x, y] = telaDe(c.x, c.y, c.z);
  ctx.save(); ctx.globalAlpha = 0.3 * Math.min(1, POD.cabeca.some - c.chao); ctx.fillStyle = '#000';
  ctx.beginPath(); ctx.ellipse(sx, sy, w * 0.4, w * 0.2, 0, 0, Math.PI * 2); ctx.fill();
  ctx.globalAlpha = Math.min(1, POD.cabeca.some - c.chao); ctx.translate(x, y); ctx.rotate(c.ang); ctx.scale(c.lado, 1); ctx.drawImage(imgCabeca, -w / 2, -h / 2, w, h); ctx.restore();
}
