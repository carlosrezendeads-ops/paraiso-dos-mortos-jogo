// Paraíso dos Mortos — ZUMBIS
// Categorias (gosto do Carlos, 03/12): LENTOS (andam inteiros ou rastejam pela metade do corpo), RÁPIDOS (correm)
// e FORTES (correm, mais devagar que os rápidos). Parte 1: o lento inteiro.
// Alguns DORMEM pelo mapa (deitados) e ACORDAM com barulho: andar normal bem perto, correr, martelar, tiro.
// Andar bem devagar (direcional só um pouco empurrado) ou agachado NÃO acorda.
// Usa o que está no jogo.js (raf, telaDe, resolver, OITO, popups...), carregado depois deste arquivo.
'use strict';

const ZTIPOS = {
  // socos / canos = quantos golpes matam (combinado com o Carlos 01/11: comum = 5 socos ou 3 canos)
  lento: { socos: 5, canos: 3, morre: 'zumbi-lento-morrendo', esqueleto: 'zumbi-lento-esqueleto', vel: 0.85, passo: 0.3, anda: 'zumbi-lento-andando', levanta: 'zumbi-lento-levantando', bate: 'zumbi-lento-batendo', apanha: 'zumbi-lento-apanhando', parado: 'zumbi-lento-parado' },
  // rapido: { vel: 5.0, ... }, forte: { vel: 3.6, ... }, rastejante: { ... }  — nas próximas partes
};
const ZCFG = {
  raio: 0.32,           // m, colisão
  levantar: 2.0,        // s do chão até ficar de pé
  visao: 7,             // m: acordado, vê o Rafael até aqui (mesmo ele quieto)
  perde: 18,            // m: mais longe que isso ele perde o Rafael e vai até onde viu por último
  colado: 0.45,         // m: o mais perto que o Rafael e um zumbi de pé ficam um do outro (Carlos 07/12: mais perto; era 0,62)
  alcance: 0.5,         // m: o zumbi chega até aqui do Rafael e ataca (era 0,75)
  // barulho do Rafael = raio em metros que acorda/atrai zumbi
  barulho: { andar: 3.5, correr: 11, martelada: 9, tiro: 30 },
  devagar: 0.6,
  tempoBate: 1.1,       // s de um ataque (ergue, avança, agarra, morde, volta)
  esperaBate: 0,        // s a mais entre um ataque e outro (o preparo de 0,5 s já separa)
  preparo: 0.5,         // s parado de braços estendidos na frente do Rafael antes de atacar (Carlos 07/12)
  tempoApanha: 0.45,    // s da reação ao golpe (Carlos 05/12: um pouco menos tempo na pose)
  esqueleto: 60,        // s depois de morto o corpo vira esqueleto, na mesma posição (Carlos 08/12)
  viraEsqueleto: 3,     // s da troca (o corpo vai sumindo e o esqueleto aparece)
  recuaDoCorpo: 1.3,    // m
  tempoMorre: 0.8,      // s caindo até ficar morto no chão
  empurrao: 0.06,       // m que ele recua ao levar o golpe (Carlos 05/12: só um pouquinho)
  mira: 2.5,            // m: apertou socar com zumbi até aqui (perto ou médio perto), o Rafael vira, chega colado nele e soca; mais longe, soca no lugar
  investida: 7, investidaAgachado: 5,   // m/s dessa chegada
  alcanceGolpe: 1.15,   // m: até onde o soco do Rafael pega         // direcional empurrado menos que isso = andando devagar, sem barulho
};
// onde dormem: [x, y, tipo, direção da folha (0 baixo, 1 baixo-dir, 2 dir, 3 cima-dir, 4 cima), espelho]
const ZUMBIS_MAPA = [
  [-6.5, 13.5, 'lento', 0, false],     // avenida, pista de cá, perto do início
  [-15.5, 4.0, 'lento', 2, true],      // pista de lá
  [-4.0, 30.0, 'lento', 3, false],     // mais pro sul, perto do GP
  [-14.5, -14.0, 'lento', 1, true],    // rumo ao norte
];
const ZFOL = {};   // nome da folha -> {spr, img}
const zumbis = [];

function criarZumbis() {
  for (const [x, y, tipo, dir, espelho] of ZUMBIS_MAPA) {
    const z = { x, y, tipo, dir, espelho, estado: 'dormindo', t: 0, quadro: 0, dist: 0, ultimo: null, dano: 0 };   // dano: 0 a 1 (1 = morto)
    resolver(z, ZCFG.raio); zumbis.push(z);
  }
}

// barulho num ponto: acorda quem dorme dentro do raio; quem está acordado vem atrás
function fazerBarulho(x, y, r) {
  if (r <= 0) return;
  for (const z of zumbis) {
    if (z.estado === 'morto' || Math.hypot(z.x - x, z.y - y) > r) continue;
    if (z.estado === 'dormindo') {
      z.estado = 'acordando'; z.t = 0;
      popups.push({ x: z.x, y: z.y, txt: '!', t: 0, cor: '#ff5040' });
    } else if (z.estado !== 'acordando') { z.estado = 'cacando'; z.ultimo = [x, y]; }
  }
}

function direcaoDoMundo(wx, wy) {   // direção no mundo -> [linha da folha, espelho]
  const sx = wx * EX[0] + wy * EY[0], sy = wx * EX[1] + wy * EY[1];
  const s = ((Math.round(Math.atan2(sy, sx) / (Math.PI / 4)) % 8) + 8) % 8;
  return OITO[s];
}

function atualizarZumbis(dt) {
  for (const z of zumbis) {
    if (z.estado === 'dormindo') continue;
    if (z.estado === 'morto') { z.t += dt; z.quadro = Math.min(4, Math.floor(z.t / ZCFG.tempoMorre * 5)); continue; }   // cai e fica no chão
    if (z.estado === 'acordando') {
      z.t += dt; z.quadro = Math.min(4, Math.floor(z.t / ZCFG.levantar * 5));
      if (z.t >= ZCFG.levantar) { z.estado = 'cacando'; z.ultimo = [raf.x, raf.y]; z.quadro = 0; }
      continue;
    }
    const T = ZTIPOS[z.tipo], d = Math.hypot(raf.x - z.x, raf.y - z.y);
    // ataque / reação ao golpe: fica plantado até terminar
    if (z.acao) {
      const antes = z.acao.t; z.acao.t += dt; const dur = z.acao.tipo === 'bate' ? ZCFG.tempoBate : ZCFG.tempoApanha;
      z.quadro = Math.min(4, Math.floor(z.acao.t / dur * 5));
      if (z.acao.tipo === 'bate' && antes < dur * 0.6 && z.acao.t >= dur * 0.6 && d <= ZCFG.alcance + 0.3) rafaelApanha(z);   // agarrou/mordeu 
      if (z.acao.tipo === 'apanha') { const e = Math.max(0, 1 - z.acao.t / dur) * 2 / dur * ZCFG.empurrao * dt; z.x -= z.acao.nx * e; z.y -= z.acao.ny * e; resolver(z, ZCFG.raio); }   // no total recua ZCFG.empurrao
      if (z.acao.t >= dur) { z.espera = z.acao.tipo === 'bate' ? ZCFG.esperaBate : 0.2; z.acao = null; z.quadro = 0; }
      continue;
    }
    if (raf.morto) {   // Rafael morreu: quem está em cima dele recua uns passos (pra não tampar o corpo) e para
      z.encarando = false; z.quadro = 0;
      if (d < ZCFG.recuaDoCorpo && d > 1e-6) {
        const ax = z.x, ay = z.y, e = T.vel * dt; z.x -= (raf.x - ax) / d * e; z.y -= (raf.y - ay) / d * e; resolver(z, ZCFG.raio);
        z.dist += Math.hypot(z.x - ax, z.y - ay); z.quadro = 4 - Math.floor(z.dist / T.passo) % 4;
      }
      continue;
    }
    if (z.espera > 0) z.espera -= dt;
    // chegou no Rafael: fica parado de braços estendidos olhando pra ele; depois de ZCFG.preparo s, ataca
    z.encarando = z.estado === 'cacando' && d <= ZCFG.alcance + 0.08;
    if (z.encarando) {
      [z.dir, z.espelho] = direcaoDoMundo(raf.x - z.x, raf.y - z.y);
      z.balanco = (z.balanco || 0) + dt;
      if (!(z.espera > 0) && (z.pronto = (z.pronto || 0) + dt) >= ZCFG.preparo) { z.pronto = 0; z.acao = { tipo: 'bate', t: 0 }; z.quadro = 0; }
      continue;
    }
    z.pronto = 0;
    if (d < ZCFG.visao) { z.estado = 'cacando'; z.ultimo = [raf.x, raf.y]; }
    else if (z.estado === 'cacando' && d < ZCFG.perde) z.ultimo = [raf.x, raf.y];
    let andou = 0;
    if (z.estado === 'cacando' && z.ultimo) {
      const [tx, ty] = z.ultimo, dx = tx - z.x, dy = ty - z.y, dd = Math.hypot(dx, dy);
      const pare = d < ZCFG.perde ? ZCFG.alcance : 0.3;
      if (dd > pare) {
        const ax = z.x, ay = z.y, v = Math.min(T.vel * dt, dd - pare);
        z.x += dx / dd * v; z.y += dy / dd * v; resolver(z, ZCFG.raio);
        [z.dir, z.espelho] = direcaoDoMundo(dx, dy);
        andou = Math.hypot(z.x - ax, z.y - ay);
      } else if (d >= ZCFG.perde) z.estado = 'parado';               // chegou onde viu por último: fica por ali
      else [z.dir, z.espelho] = direcaoDoMundo(raf.x - z.x, raf.y - z.y);   // colado no Rafael: olha pra ele
    }
    z.dist += andou; z.quadro = andou > 0 ? 1 + Math.floor(z.dist / T.passo) % 4 : 0;
  }
  // um não entra no outro
  for (let i = 0; i < zumbis.length; i++) for (let j = i + 1; j < zumbis.length; j++) {
    if (zumbis[i].estado === 'morto' || zumbis[j].estado === 'morto') continue;
    const a = zumbis[i], b = zumbis[j], dx = b.x - a.x, dy = b.y - a.y, d = Math.hypot(dx, dy), m = ZCFG.raio * 2;
    if (d < m && d > 1e-6) { const e = (m - d) / 2; a.x -= dx / d * e; a.y -= dy / d * e; b.x += dx / d * e; b.y += dy / d * e; }
  }
}

// zumbi acordado mais perto do Rafael (até r metros) — o soco mira nele
function zumbiMaisPerto(r) {
  let alvo = null, melhor = r;
  for (const z of zumbis) {
    if (z.estado === 'dormindo' || z.estado === 'morto') continue;
    const d = Math.hypot(z.x - raf.x, z.y - raf.y); if (d < melhor) { melhor = d; alvo = z; }
  }
  return alvo;
}

// soco do Rafael: pega o alvo mirado (se ainda ao alcance) ou o zumbi mais perto na frente dele (fx, fy = direção no mundo)
function golpearZumbis(fx, fy, mirado, arma = 'socos') {   // arma: 'socos' ou 'canos'
  let alvo = null, melhor = ZCFG.alcanceGolpe;
  if (mirado && mirado.estado !== 'dormindo' && mirado.estado !== 'morto' && Math.hypot(mirado.x - raf.x, mirado.y - raf.y) < melhor) alvo = mirado;
  else for (const z of zumbis) {
    if (z.estado === 'dormindo' || z.estado === 'morto') continue;
    const dx = z.x - raf.x, dy = z.y - raf.y, d = Math.hypot(dx, dy);
    if (d < melhor && (dx * fx + dy * fy) / (d || 1) > 0.35) { melhor = d; alvo = z; }
  }
  if (!alvo) return false;
  const nx = raf.x - alvo.x, ny = raf.y - alvo.y, d = Math.hypot(nx, ny) || 1;
  if (alvo.estado === 'acordando') alvo.estado = 'cacando';
  [alvo.dir, alvo.espelho] = direcaoDoMundo(nx, ny);   // vira pra quem bateu e recua
  sangrar(alvo.x, alvo.y, -nx, -ny);   // mesmo sangue do Rafael; vale pra todo tipo de zumbi (Carlos 07/12)
  alvo.dano += 1 / ZTIPOS[alvo.tipo][arma];
  if (alvo.dano > 0.999) { alvo.estado = 'morto'; alvo.t = 0; alvo.quadro = 0; alvo.acao = null; alvo.encarando = false; return true; }
  alvo.acao = { tipo: 'apanha', t: 0, nx: nx / d, ny: ny / d }; alvo.quadro = 0; alvo.pronto = 0; alvo.ultimo = [raf.x, raf.y];
  return true;
}

// distância mínima entre o Rafael e o zumbi: de pé chega colado; deitado/levantando ocupa mais espaço
const distMinima = z => z.estado === 'dormindo' || z.estado === 'acordando' ? CFG.raio + ZCFG.raio : ZCFG.colado;
// o Rafael não atravessa zumbi (nem deitado)
function empurrarRafael() {
  for (const z of zumbis) {
    if (z.estado === 'morto') continue;   // corpo no chão: passa por cima
    const dx = raf.x - z.x, dy = raf.y - z.y, d = Math.hypot(dx, dy), m = distMinima(z);
    if (d < m && d > 1e-6) { raf.x = z.x + dx / d * m; raf.y = z.y + dy / d * m; }
  }
}

// figura pra desenhar: folha, quadro, linha, espelho
function figuraZumbi(z) {
  const T = ZTIPOS[z.tipo], E = ZFOL[T.esqueleto];
  if (z.estado === 'morto' && z.t > ZCFG.esqueleto && E && E.img) {
    const some = 1 - (z.t - ZCFG.esqueleto) / ZCFG.viraEsqueleto, M = ZFOL[T.morre], fig = { linha: z.dir, espelhar: z.espelho, x: z.x, y: z.y };
    return { ...fig, spr: E.spr, img: E.img, quadro: 0, corpo: some > 0 ? { ...fig, spr: M.spr, img: M.img, quadro: 4, alfa: some } : null };
  }
  const parado = !z.acao && z.encarando && ZFOL[T.parado] && ZFOL[T.parado].img;
  const nome = z.estado === 'morto' ? T.morre : z.acao ? T[z.acao.tipo] : parado ? T.parado : z.estado === 'dormindo' || z.estado === 'acordando' ? T.levanta : T.anda, F = ZFOL[nome];
  if (!F || !F.img) return null;
  const q = parado ? [0, 1, 2, 3, 4, 3, 2, 1][Math.floor(z.balanco * 5) % 8] : z.estado === 'dormindo' ? 0 : z.quadro;   // parado: balança devagar, vai e volta
  return { spr: F.spr, img: F.img, quadro: q, linha: z.dir, espelhar: z.espelho, x: z.x, y: z.y };
}

function folhasZumbis() {   // nomes das folhas a carregar
  const s = new Set(); for (const k in ZTIPOS) for (const f of ['anda', 'levanta', 'bate', 'apanha', 'parado', 'morre', 'esqueleto']) if (ZTIPOS[k][f]) s.add(ZTIPOS[k][f]); return [...s];
}
