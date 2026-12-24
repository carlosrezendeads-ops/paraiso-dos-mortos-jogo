// Paraíso dos Mortos — CAIXA DO CÉU (Carlos 12/12): de duas em duas ondas, quando o último zumbi cai, uma caixa grande desce de paraquedas
// num ponto do mapa que o Rafael consegue alcançar. Tem de 2 a 4 tipos de item; a 1ª leva a calibre 12; o coração "2" (segunda vida) vem UMA vez só na partida.
// Usa baus (bau.js): a caixa é um baú com 'aereo' e 'escala'; só dá pra abrir depois de pousar. Itens novos entram em POOL.
'use strict';

const CEU = {
  ondas: 2,            // cai depois das ondas 2, 4, 6...
  altura: 12, vel: 4.5, // m de onde cai; m/s
  escala: 1.55, quadradinhos: 32,   // caixa maior (desenho x1,55) e 4 fileiras de 8 quadradinhos
  distancia: [8, 32],  // m do Rafael: não cai colado nem do outro lado do mapa
  ondaDoCoracao: 6,    // o coração de segunda vida vem na caixa depois desta onda (só uma vez)
};
// o que pode vir: peso (sorte), qty = [mín, máx] de unidades; o que passa de 3 nunca vem (granada e sanduíche)
const POOL = {
  municao: { peso: 1, qty: [1, 1] },   // Carlos 16/12: munição separada (armas.js): pistola, 12 e metralhadora
  'municao-12': { peso: 1, qty: [1, 1] },
  'municao-metralhadora': { peso: 1, qty: [1, 1] },
  cano: { peso: 2, qty: [1, 1], senao: () => inv.includes('cano') && usoArma.cano > usosDe('cano') * 0.6 },   // quem tem cano novinho nem precisa
  granada: { peso: 2, qty: [1, 3], itens: ['granada1', 'granada2', 'granada3'] },
  sanduiche: { peso: 3, qty: [1, 3] },
  kit: { peso: 2, qty: [1, 1] },
  metralhadora: { peso: 1, qty: [1, 1], senao: () => onda.n < 3 },   // Carlos 15/12 (metralhadora.js): só depois da onda 3 concluída, assumido
  barricada: { peso: 4, qty: [10, 20], itens: [10, 11, 12, 13, 14, 15, 16, 17, 18, 19, 20].map(n => 'barricada' + n), senao: () => onda.n < 3 },   // Carlos 18/12: mais barricadas (10 a 20) e vem em TODA caixa do céu da onda 3 em diante   // Carlos 15/12 (barricada.js): só depois da onda 3 concluída; fora daqui, só nas caixas do GP
};
let caixasDoCeu = 0, coracaoJaVeio = false, segundaVida = false, metralhadorasDoCeu = 0;
const reiniciarCeu = () => { caixasDoCeu = 0; metralhadorasDoCeu = 0; coracaoJaVeio = false; segundaVida = false; for (let i = baus.length - 1; i >= 0; i--) if (baus[i].aereo) baus.splice(i, 1); };

// pontos que o Rafael alcança: andando de metro em metro a partir de onde está, sem bater em parede, e fora de dentro de loja
function pontosAlcancaveis() {
  const [a, b, c, d] = CFG.limites, R = 0.7, livre = (x, y) => { const p = { x, y }; resolver(p, R); return Math.hypot(p.x - x, p.y - y) < 0.01 && !lojaDe(p); };
  const chave = (x, y) => Math.round(x) + ',' + Math.round(y), vistos = new Set([chave(raf.x, raf.y)]), fila = [[Math.round(raf.x), Math.round(raf.y)]], ok = [];
  for (let i = 0; i < fila.length; i++) {
    const [x, y] = fila[i];
    if (livre(x, y)) {
      const dist = Math.hypot(x - raf.x, y - raf.y); if (dist >= CEU.distancia[0] && dist <= CEU.distancia[1] && x > a + 2 && x < b - 2 && y > c + 2 && y < d - 2) ok.push([x, y]);
      for (const [dx, dy] of [[1, 0], [-1, 0], [0, 1], [0, -1]]) { const nx = x + dx, ny = y + dy, k = chave(nx, ny); if (!vistos.has(k) && nx > a && nx < b && ny > c && ny < d) { vistos.add(k); fila.push([nx, ny]); } }
    }
  }
  return ok;
}
const sortear = (n, a, b) => a + Math.floor(Math.random() * (b - a + 1));
function itensDaCaixa() {
  const itens = [];
  if (caixasDoCeu === 1) itens.push('calibre12');
  if (!coracaoJaVeio && onda.n >= CEU.ondaDoCoracao) { itens.push('vida2'); coracaoJaVeio = true; }
  if (!escudo.jaVeio && onda.n >= escudo.onda) { itens.push('escudo'); escudo.jaVeio = true; }   // invencibilidade: uma vez por jogo (escudo.js)
  const tipos = Object.keys(POOL).filter(k => !(POOL[k].senao && POOL[k].senao())), alvo = Math.max(2, sortear(0, 2, 4));   // 2 a 4 tipos no total
  const tem = new Set();
  if (tipos.includes('barricada')) tem.add('barricada');   // Carlos 18/12: barricada sempre
  if (tipos.includes('metralhadora') && metralhadorasDoCeu < 2) { tem.add('metralhadora'); metralhadorasDoCeu++; }   // Carlos 18/12: pelo menos 2 metralhadoras automáticas saem nas caixas do céu (as 2 primeiras da onda 3 em diante)
  while (tem.size + itens.length < alvo && tem.size < tipos.length) {
    const falta = tipos.filter(k => !tem.has(k)), soma = falta.reduce((s, k) => s + POOL[k].peso, 0); let r = Math.random() * soma, k = falta[0];
    for (const f of falta) { r -= POOL[f].peso; if (r <= 0) { k = f; break; } } tem.add(k);
  }
  for (const k of tem) {
    const P = POOL[k], q = sortear(0, ...P.qty);
    if (P.itens) itens.push(P.itens[q - P.qty[0]]); else for (let i = 0; i < q; i++) itens.push(k);   // itens[0] = a quantidade mínima
  }
  return itens;
}
function soltarCaixaDoCeu() {
  const pts = pontosAlcancaveis(); if (!pts.length) return;
  for (let i = baus.length - 1; i >= 0; i--) if (baus[i].aereo && !baus[i].itens.some(Boolean)) baus.splice(i, 1);   // caixa velha já vazia some
  caixasDoCeu++;
  const [x, y] = pts[Math.floor(Math.random() * pts.length)];
  const b = { id: novoId(), x, y, bau: true, aberto: false, aereo: true, escala: CEU.escala, quadradinhos: CEU.quadradinhos, queda: CEU.altura, itens: itensDaCaixa() }; baus.push(b);
  avisarMundo({ t: 'ceu', id: b.id, x, y, itens: b.itens });   // multiplayer: a mesma caixa pra todos
}
function atualizarCeu(dt) {
  atualizarPoderes(dt); atualizarArena(dt);   // arena do chefão (arena.js)
  if (raf.invulneravel > 0) raf.invulneravel -= dt;
  for (const b of baus) if (b.aereo && b.solo != null) b.solo += dt;   // s desde que pousou (o paraquedas murcha e cai)
  for (const b of baus) if (b.aereo && b.queda > 0) {
    b.queda = Math.max(0, b.queda - CEU.vel * dt);
    if (b.queda === 0) { b.solo = 0; tocarSom('chute', 1, null, 0.8); tremor = Math.max(tremor, 0.3); popups.push({ x: b.x, y: b.y, txt: 'caixa pousou!', t: 0, cor: '#ffe28a' }); }
  }
}
// desenho: a caixa na altura em que está; paraquedas (feito no código) enquanto cai; anel piscando depois de pousar, até abrir
// PARAQUEDAS (Carlos 24/12): desenho (assets/objetos/paraquedas, 10 quadros): descendo balança (0-2); a caixa pousou: murcha (3-5) e cai no chão do lado dela (6-9)
const PARA = { copa: 3.0, topo: 0.75, balanca: 1.5, murcha: 0.22, some: [40, 3] };   // m de largura da copa; m: tampa da caixa (onde as cordas se juntam); trocas/s balançando; s por quadro murchando; [s no chão até sumir, s sumindo]
let FOLPARA = null, pedindoPara = false;
function desenharParaquedas(b, x, y, m, h, t) {
  if (!FOLPARA) { if (!pedindoPara) { pedindoPara = true; Promise.all([buscar('assets/objetos/paraquedas.json', 'json'), carregar(`assets/objetos/paraquedas.${EXT_DESENHO}`)]).then(([spr, img]) => { FOLPARA = { spr, img }; }).catch(() => {}); } return false; }
  const S = FOLPARA.spr, k = PARA.copa * m / S.largura_copa, s = b.solo;
  if (s != null && s > PARA.some[0] + PARA.some[1]) return true;
  const q = s == null ? [0, 1, 2, 1][Math.floor(t * PARA.balanca) % 4] : Math.min(9, 3 + Math.floor(s / PARA.murcha));
  const alto = h + PARA.topo * m * (q < 3 ? 1 : Math.max(0, 1 - (q - 3) / 3));   // murchando, desce até o chão
  ctx.globalAlpha = s == null ? 1 : Math.max(0, Math.min(1, (PARA.some[0] + PARA.some[1] - s) / PARA.some[1]));
  ctx.drawImage(FOLPARA.img, q % 5 * S.quadro[0], Math.floor(q / 5) * S.quadro[1], S.quadro[0], S.quadro[1], x - S.pe[0] * k, y - alto - S.pe[1] * k, S.quadro[0] * k, S.quadro[1] * k);
  ctx.globalAlpha = 1; return true;
}
function desenharCeu(b, x, y) {
  const m = C.px_por_metro, h = b.queda * m, t = performance.now() / 1000;
  if (b.queda > 0) ctx.fillStyle = '#0005', ctx.beginPath(), ctx.ellipse(x, y, 0.5 * m, 0.25 * m, 0, 0, 7), ctx.fill();   // sombra no chão
  if (!desenharParaquedas(b, x, y, m, h, t) && b.queda > 0) {   // até o desenho chegar: o paraquedas feito no código
    const cx = x, cy = y - h - 1.0 * m, r = 1.5 * m;   // copa do paraquedas acima da caixa
    ctx.strokeStyle = '#e8e2cf'; ctx.lineWidth = 1.5; ctx.beginPath();
    for (const dx of [-1, -0.5, 0.5, 1]) { ctx.moveTo(cx + dx * r, cy); ctx.lineTo(x + dx * 0.3 * m, y - h - 0.7 * m); } ctx.stroke();
    const g = ctx.createLinearGradient(cx - r, cy, cx + r, cy); g.addColorStop(0, '#b34a2c'); g.addColorStop(0.5, '#f0e6cf'); g.addColorStop(1, '#b34a2c');
    ctx.fillStyle = g; ctx.strokeStyle = '#3a2418'; ctx.lineWidth = 2; ctx.beginPath(); ctx.moveTo(cx - r, cy); ctx.quadraticCurveTo(cx, cy - 1.6 * r, cx + r, cy);
    ctx.quadraticCurveTo(cx + r / 2, cy + 0.25 * r, cx, cy); ctx.quadraticCurveTo(cx - r / 2, cy + 0.25 * r, cx - r, cy); ctx.closePath(); ctx.fill(); ctx.stroke();
  }
  if (!b.aberto) {   // brilho amarelo em volta da caixa, até abrir
    const gy = y - h - 0.6 * m, rr = (2.1 + 0.35 * Math.sin(t * 4)) * m, g = ctx.createRadialGradient(x, gy, 0, x, gy, rr);
    g.addColorStop(0, 'rgba(255,214,60,0.55)'); g.addColorStop(1, 'rgba(255,214,60,0)'); ctx.fillStyle = g; ctx.beginPath(); ctx.arc(x, gy, rr, 0, 7); ctx.fill();
  }
}
// ITENS NOVOS (pegou: acontece na hora)
ESPECIAL.granada2 = () => ganharGranadas(2);
ESPECIAL.granada3 = () => ganharGranadas(3);
for (let n = 6; n <= 20; n++) ESPECIAL['barricada' + n] = () => ganharBarreiras(n);   // caixa de onda e do GP: de 6 a 12 (Carlos 15/12)
ESPECIAL.vida2 = () => { segundaVida = true; anunciar('Se você morrer, você tem uma segunda vida'); };
// morreu com a segunda vida (Carlos 16/12): cai morto como sempre, fica caído VOLTA.caido s e levanta (a morte ao contrário, VOLTA.levanta s, jogo.js);
// de pé: vida cheia, protegido por um instante, e os zumbis da onda que ainda estão vivos saem e entram TODOS de novo pelas passagens,
// no ritmo e na velocidade da onda atual. Os que já morreram não voltam.
const VOLTA = { caido: 1.2, levanta: 1.1, protegido: 3 };
function gastarSegundaVida() { if (!segundaVida) return false; segundaVida = false; return true; }
function levantarDaMorte() {
  const M = raf.morto || {};   // reanimado (multiplayer, juntos.js): levanta com só 20% da vida e os zumbis continuam onde estão
  Object.assign(raf, { vida: CFG.vida * (M.vida || 1), veneno: 0, morto: null, invulneravel: VOLTA.protegido });
  tocarSom('cura', 1, null, 0.8); tremor = Math.max(tremor, 0.2);
  if (M.reanimado) return anunciar('REANIMADO!');
  anunciar('SEGUNDA VIDA!'); reentrarZumbis();
}
function reentrarZumbis() {
  const D = dadosDaOnda(onda.n), K = ZCFG.onda, junta = Math.max(0, 1 - K.juntaPorOnda * Math.max(0, onda.n - K.aPartir + 1));
  const vivos = zumbis.filter(z => z.deFora && z.estado !== 'morto'); let t = onda.tempo + 1;
  const porta = (() => { let bolsa = []; return () => (bolsa.length ? bolsa : (bolsa = embaralhar(BAR))).pop(); })();   // uma passagem de cada vez, sorteadas
  for (const z of vivos) {
    zumbis.splice(zumbis.indexOf(z), 1);
    onda.fila.push({ t, b: porta(), tipo: z.tipo, dano: ZTIPOS[z.tipo].chefe ? z.dano : 0, correndo: !!z.correndo });   // chefão volta com o dano que já levou
    t += (D.ritmo || 2) * junta * sorteio(0.5, 1.5);
  }
  onda.fila.sort((p, q) => p.t - q.t);
}

// ---------- PODERES SOLTOS PELOS ZUMBIS (Carlos 13/12): Insta Kill e Nuke; Double Points (Carlos 16/12: 30 s com moedas em dobro por golpe) ----------
// Num zumbi sorteado da onda, ao morrer, sai um ícone boiando. Insta Kill: ondas 2, 5, 8... (onda sim, pula 2). Nuke: ondas 5, 7, 9... (só da 5 em diante).
const PODER = { instaOndas: [2, 3], nukeAPartir: 5, instaMortes: [2, 6], nukeMortes: [3, 8], dobroOndas: [3, 2], dobroMortes: [4, 9], duracao: 30, some: 40, pega: 0.9, longe: 25 };   // longe (Carlos 22/12 noite): m mínimos entre um Mega Kill e um Insta Kill no chão   // double points: ondas 3, 5, 7... (assumido)   // [a partir da onda, de quantas em quantas]; qual morte da onda (sorteio)
const itensChao = [], estadoPoder = { onda: 0, mortes: 0, insta: 0, nuke: 0, dobro: 0, jaInsta: false, jaNuke: false, jaDobro: false, ultimoForte: '', ultimaForte: -9 };
let matandoTudo = false;
function talvezSoltarPoder(z) {   // chamado em morrerZumbi (poderes.js)
  if (matandoTudo || ZTIPOS[z.tipo].chefe || ehConvidado()) return;   // multiplayer: quem sorteia é o anfitrião, e cai pra todos
  const P = estadoPoder;
  const vez = ([a, b], M) => onda.n >= a && (onda.n - a) % b === 0 ? sortear(0, ...M) : 0;
  if (P.onda !== onda.n) Object.assign(P, { onda: onda.n, mortes: 0, jaInsta: false, jaNuke: false, jaDobro: false, dobro: vez(PODER.dobroOndas, PODER.dobroMortes),
    insta: onda.n >= PODER.instaOndas[0] && (onda.n - PODER.instaOndas[0]) % PODER.instaOndas[1] === 0 ? sortear(0, ...PODER.instaMortes) : 0,
    nuke: onda.n >= PODER.nukeAPartir && onda.n % 2 === 1 ? sortear(0, ...PODER.nukeMortes) : 0 });
  if (P.onda === onda.n && P.mortes === 0) {   // Carlos 22/12 (noite): Mega Kill e Insta Kill nunca na mesma onda, nem um na onda logo depois do outro (o Double Points pode vir junto)
    if (P.insta && P.nuke) { if (P.ultimoForte === 'instakill') P.insta = 0; else P.nuke = 0; }   // os dois na mesma onda: vem o que não veio por último (vão alternando)
    if (P.ultimoForte === 'instakill' && P.ultimaForte === onda.n - 1) P.nuke = 0;   // Mega Kill não vem na onda logo depois do Insta Kill
  }
  P.mortes++;
  const cai = tipo => { const it = { id: novoId(), x: z.x, y: z.y, tipo, t: 0 }; itensChao.push(it); avisarMundo({ t: 'pc', id: it.id, x: it.x, y: it.y, tipo }); };
  const longeDo = rival => !itensChao.some(o => o.tipo === rival && Math.hypot(o.x - z.x, o.y - z.y) < PODER.longe);   // perto do outro no chão: espera um zumbi que morra mais longe
  if (P.insta && !P.jaInsta && P.mortes >= P.insta && longeDo('nuke')) { P.jaInsta = true; P.ultimoForte = 'instakill'; P.ultimaForte = onda.n; cai('instakill'); }
  else if (P.nuke && !P.jaNuke && P.mortes >= P.nuke && longeDo('instakill')) { P.jaNuke = true; P.ultimoForte = 'nuke'; P.ultimaForte = onda.n; cai('nuke'); }
  else if (P.dobro && !P.jaDobro && P.mortes >= P.dobro) { P.jaDobro = true; cai('dobro'); }
}
const elInsta = document.createElement('div'); elInsta.id = 'instaKill'; elInsta.hidden = true; elInsta.innerHTML = '<img alt=""><b></b>'; document.body.appendChild(elInsta);
const elDobro = document.createElement('div'); elDobro.id = 'dobroHud'; elDobro.hidden = true; elDobro.innerHTML = '<img alt=""><b></b>'; document.body.appendChild(elDobro);
const elFlash = document.createElement('div'); elFlash.id = 'flashNuke'; document.body.appendChild(elFlash);
function atualizarPoderes(dt) {
  if (raf.instaT > 0) { raf.instaT -= dt; if (raf.instaT <= 0) { raf.instaT = 0; elInsta.hidden = true; } else elInsta.querySelector('b').textContent = Math.ceil(raf.instaT) + ' s'; }
  if (raf.dobroT > 0) { raf.dobroT -= dt; if (raf.dobroT <= 0) { raf.dobroT = 0; elDobro.hidden = true; } else elDobro.querySelector('b').textContent = Math.ceil(raf.dobroT) + ' s'; }
  for (let i = itensChao.length - 1; i >= 0; i--) {
    const it = itensChao[i]; it.t += dt;
    if (it.solto) {   // item que alguém soltou da mochila: não some; quem soltou só pega de volta depois de se afastar
      const d = Math.hypot(it.x - raf.x, it.y - raf.y); if (!it.longe) { if (d > PODER.pega + 0.4) it.longe = true; continue; }
      if (raf.morto || d >= PODER.pega) continue;
      if (!devolverItem(it.pacote ? { nome: it.nome, ...it.pacote } : it)) { if (!it.avisou) { it.avisou = true; popups.push({ x: raf.x, y: raf.y, txt: it.nome === 'mapa' ? 'só 1 mapa por jogador' : 'mochila cheia', t: 0, cor: '#ff8a5a' }); } continue; }
      itensChao.splice(i, 1); tocarSom('pegar', 0.8); avisarMundo({ t: 'pp', id: it.id, tipo: 'item' }); continue;
    }
    if (it.t > PODER.some) { itensChao.splice(i, 1); continue; }
    if (!raf.morto && Math.hypot(it.x - raf.x, it.y - raf.y) < PODER.pega) { itensChao.splice(i, 1); avisarMundo({ t: 'pp', id: it.id, tipo: it.tipo }); ({ nuke: usarNuke, dobro: usarDobro, instakill: usarInstaKill })[it.tipo](); }   // vale pro time todo
  }
}
function usarInstaKill() {
  raf.instaT = PODER.duracao; tocarVoz('instakill');   // áudio do Carlos (sons.js)
  const im = elInsta.querySelector('img'); if (IC.caveira && im.src !== IC.caveira) im.src = IC.caveira; elInsta.hidden = false;
  popups.push({ x: raf.x, y: raf.y, txt: 'INSTA KILL!', t: 0, cor: '#ffffff' });
}
function usarDobro() {   // Double Points: cada golpe paga o dobro (poderes.js pagarGolpe)
  raf.dobroT = PODER.duracao; tocarVoz('doublepoints');   // áudio do Carlos (sons.js)
  const im = elDobro.querySelector('img'); if (IC.dobro && im.src !== IC.dobro) im.src = IC.dobro; elDobro.hidden = false;
  popups.push({ x: raf.x, y: raf.y, txt: 'DOUBLE POINTS!', t: 0, cor: '#ffd84a' });
}
function usarNuke() {
  matandoTudo = true; tocarSom('explosao', 1); tocarVoz('megakill');   // Carlos 16/12: a voz "Mega Kill" e o letreiro
  popups.push({ x: raf.x, y: raf.y, txt: 'MEGA KILL!', t: 0, cor: '#ffb14a' }); tremor = Math.max(tremor, 1.2); vibrar && vibrar(800);
  elFlash.classList.remove('vai'); void elFlash.offsetWidth; elFlash.classList.add('vai');
  for (const z of [...zumbis]) {
    if (z.estado === 'morto') continue;
    const T = ZTIPOS[z.tipo]; if (T.chefe) continue;
    if (T.poder === 'explode') { if (z.incha === null || z.incha === undefined) Object.assign(z, { estado: 'furioso', incha: 0, quadro: 0, t: POD.explode.raiva, correndo: false, acao: null, semDano: true }); continue; }   // o gordão para e explode
    z.dano = 1; z.porta = null; z.esqueleto = T.esqueleto || ZTIPOS.lento.esqueleto; morrerZumbi(z, ZCFG.esqueleto + ZCFG.viraEsqueleto);
  }
  // Carlos 18/12: só morre quem já entrou no mapa; os que ainda não entraram continuam vindo (onda.fila fica como está)
  matandoTudo = false;
}
const ICI = {};
const imgItem = n => { const k = 'item:' + n, src = iconeDoItem(n); if (!ICI[k] && src) { ICI[k] = new Image(); ICI[k].src = src; } return ICI[k]; };   // ícone do item solto (o mesmo da mochila)
const imgIcone = n => { if (!ICI[n] && IC[n]) { ICI[n] = new Image(); ICI[n].src = IC[n]; } return ICI[n]; };
// brilho pulsando em volta do que está no chão pra pegar (Carlos 16/12: insta-kill, nuke e as balas da metralhadora), pra ninguém esquecer
function brilhoPulsando(x, y, r, cor) {
  const p = 0.5 + 0.5 * Math.sin(performance.now() / 1000 * 4.5), R = r * (1.5 + 0.6 * p);
  ctx.save(); ctx.globalCompositeOperation = 'lighter';
  const g = ctx.createRadialGradient(x, y, r * 0.3, x, y, R); g.addColorStop(0, `rgba(${cor},${0.35 + 0.45 * p})`); g.addColorStop(0.6, `rgba(${cor},${0.15 + 0.2 * p})`); g.addColorStop(1, `rgba(${cor},0)`);
  ctx.fillStyle = g; ctx.beginPath(); ctx.arc(x, y, R, 0, 7); ctx.fill(); ctx.restore();
}
function desenharPoderes() {   // por cima de tudo, boiando pra cima e pra baixo, com brilho
  const t = performance.now() / 1000, m = C.px_por_metro;
  for (const it of itensChao) {
    const ICP = it.solto ? [it.nome, '170,230,255'] : { nuke: ['nuke', '255,150,40'], dobro: ['dobro', '255,215,60'], instakill: ['caveira', '255,255,255'] }[it.tipo], img = it.solto ? imgItem(it.nome) : imgIcone(ICP[0]); if (!img || !img.complete) continue;
    if (!it.solto && it.t > PODER.some - 8 && Math.sin(t * 14) > 0) continue;   // pisca antes de sumir (o item solto não some)
    const [sx, sy] = telaDe(it.x, it.y), alto = (1.15 + 0.18 * Math.sin(t * 3 + it.x)) * m, r = 0.5 * m, cor = ICP[1];
    ctx.fillStyle = '#0004'; ctx.beginPath(); ctx.ellipse(sx, sy, 0.3 * m, 0.15 * m, 0, 0, 7); ctx.fill();
    brilhoPulsando(sx, sy - alto, r, cor);
    ctx.drawImage(img, sx - r, sy - alto - r, r * 2, r * 2);
  }
}
