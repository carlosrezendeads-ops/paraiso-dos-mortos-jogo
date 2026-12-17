// Paraíso dos Mortos — PARTIDA JUNTOS (multiplayer, Carlos 16/12). Até 4 jogadores na mesma rua.
// O aparelho do ANFITRIÃO manda nos zumbis (onde estão, ondas, cercas): cada zumbi persegue o jogador vivo mais perto; o golpe que pega num amigo vai pela internet.
// Os CONVIDADOS desenham os zumbis que chegam (6 vezes por segundo) e mandam pro anfitrião os golpes que deram. Cada um ganha as suas moedas.
// Todo mundo manda a própria posição e pose 10 vezes por segundo. Ninguém machuca ninguém (fogo, tiro e granada só pegam zumbi).
// Na tela: amigo visível = nick na cor dele em cima da cabeça com uma setinha apontando pra ela; fora da tela = nick + setinha na beirada, do lado onde ele está.
// No mapa: bolinha na cor de cada um. CAIU (sem vida): cronômetro de 30 s (com centésimos) em cima da cabeça e alerta vermelho piscando no mapa;
// um amigo vivo com caixinha de remédio chega perto, aparece REANIMAR do lado do botão de atacar: SEGURA 5 s (soltou, recomeça) e ele levanta com 20% da vida e tudo o que tinha.
// Não reanimado em 30 s: fica fora até o fim (a câmera mostra um amigo). Ninguém vivo: fim da partida pra todos.
// Usa rede.js (R, rede), sala.js (corDe, SALA), jogo.js, zumbis.js, poderes.js.
'use strict';
const JUNTOS = { envio: 0.1, envioZ: 0.16, suave: 12, caido: 30, reanimar: 5, perto: 1.6, vidaVolta: 0.2, maisZumbis: 0.6, golpeLocal: 1200, mortoLocal: 3000, cercaLocal: 1000 };
const juntos = { ativo: false, dono: false, eu: null, sala: null, mult: 1, cor: SALA.cores[0], outros: {}, tP: 0, tZ: 0, proxId: 0, porId: new Map(),
  estado: 0, caidoT: 0, reanimando: null, alvo: null, minhaExplosao: null, fim: false, para: [] };   // estado: 0 vivo, 1 caído, 2 fora
const ehConvidado = () => juntos.ativo && !juntos.dono;
const caminhoSala = c => `salas/${juntos.sala}/${c}`;
const cm = v => Math.round(v * 100), pct = v => Math.round((v ?? 1) * 100);

// ---------- começo ----------
function iniciarJuntos(m) {
  const jogs = m.jogadores, eu = jogs[m.eu];
  Object.assign(juntos, { ativo: true, dono: m.dono === m.eu, eu: m.eu, sala: m.sala, cor: corDe(eu.ordem), mult: 1 + JUNTOS.maisZumbis * (Object.keys(jogs).length - 1) });
  raf.x = INICIO[0] + eu.ordem * 0.9; raf.y = INICIO[1];   // um do lado do outro
  for (const uid in jogs) if (uid !== m.eu) {
    const j = jogs[uid]; juntos.outros[uid] = { uid, nick: j.nick, quem: NOMES[j.quem] ? j.quem : 'rafael', cor: corDe(j.ordem), x: INICIO[0] + j.ordem * 0.9, y: INICIO[1], tx: null, ty: null, f: 'andando', q: 0, l: 0, e: 0, v: 100, s: 0, c: 0, visto: false };
    folhasBaseDe(juntos.outros[uid].quem);
  }
  if (juntos.dono) prepararOnda(1);   // de novo, agora com mais zumbis (juntos.mult)
  else { zumbis.length = 0; }         // convidado: os zumbis vêm do anfitrião
  document.body.classList.add('juntos'); document.getElementById('salvarSair').hidden = true;
  const f = rede.f;
  f.onDisconnect(R(caminhoSala('p/' + juntos.eu))).remove();
  f.onValue(R(caminhoSala('p')), s => receberJogadores(s.val() || {}));
  f.onValue(R(caminhoSala('fim')), s => { if (s.val()) acabarJuntos(s.val()); });
  f.onValue(R(caminhoSala('estado')), s => { if (s.val() === null && juntos.ativo && !juntos.fim) acabarJuntos('O anfitrião saiu da partida.'); });
  if (!juntos.dono) f.onValue(R(caminhoSala('est')), s => { const v = s.val(); if (v) aplicarEstado(v); });
  f.onChildAdded(R(caminhoSala('cx/' + juntos.eu)), s => { receberRecado(s.val() || {}); f.remove(s.ref).catch(() => {}); });
}
const enviarRecado = (para, r) => rede.f.push(R(caminhoSala('cx/' + para)), { ...r, de: juntos.eu }).catch(() => {});

// ---------- jogadores ----------
function receberJogadores(ps) {
  for (const uid in juntos.outros) {
    const o = juntos.outros[uid], p = ps[uid];
    if (!p) { if (o.visto && !o.saiu) { o.saiu = true; anunciar(`${o.nick} SAIU`); } continue; }
    const antes = o.s;
    Object.assign(o, { tx: p.x / 100, ty: p.y / 100, f: p.f || 'andando', q: p.q || 0, l: p.l || 0, e: p.e || 0, v: p.v ?? 100, s: p.s || 0, c: (p.c || 0) / 100, visto: true, saiu: false });
    if (o.x === null || Math.hypot(o.tx - o.x, o.ty - o.y) > 4) { o.x = o.tx; o.y = o.ty; }
    if (antes === 0 && o.s === 1) anunciar(`${o.nick} CAIU!`);
    if (antes === 1 && o.s === 0) popups.push({ x: o.x, y: o.y, txt: 'REANIMADO!', t: 0, cor: '#7dff8a' });
  }
}
const outrosVivos = () => Object.values(juntos.outros).filter(o => o.visto && !o.saiu && o.s === 0);
function enviarMeuEstado() {
  rede.f.set(R(caminhoSala('p/' + juntos.eu)), { x: cm(raf.x), y: cm(raf.y), f: raf.folhaReal || 'andando', q: raf.quadro, l: raf.linha, e: raf.espelhar ? 1 : 0, v: Math.round(raf.vida), s: juntos.estado, c: cm(juntos.caidoT) }).catch(() => {});
}
// desenhos dos amigos: as folhas do personagem dele (o meu mesmo personagem usa as minhas)
const JFOL = {};
const FOLHAS_BASE = ['andando', 'correndo', 'agachado', 'morrendo', 'soco', 'apanhando'];
function folhaDoOutro(quem, n) {
  if (quem === personagem && FOL[n] && FOL[n].img) return FOL[n];
  const J = JFOL[quem] || (JFOL[quem] = {});
  if (J[n] === undefined) { J[n] = null; folhaDe(quem, n).then(f => { J[n] = f; }, () => {}); }
  return J[n];
}
function folhasBaseDe(quem) { for (const n of FOLHAS_BASE) folhaDoOutro(quem, n); }
function figurasDosOutros() {
  const lista = [];
  for (const o of Object.values(juntos.outros)) {
    if (!o.visto || o.saiu) continue;
    const F = folhaDoOutro(o.quem, o.f) || folhaDoOutro(o.quem, 'andando'), A = folhaDoOutro(o.quem, 'andando');
    if (!F || !A) continue;
    const usa = F === folhaDoOutro(o.quem, o.f);
    lista.push({ spr: F.spr, img: F.img, quadro: usa ? o.q : 0, linha: usa ? o.l : Math.min(4, o.l), espelhar: !!o.e, x: o.x, y: o.y, escala: (CFG.tamanho[o.quem] || 1) * SPR_ANDA.altura_parado / A.spr.altura_parado, deitado: o.s > 0, outro: o });
  }
  return lista;
}

// ---------- zumbis: o anfitrião manda ----------
// cada zumbi persegue o jogador vivo mais perto; enquanto pensa nele, o "raf" dos zumbis vira esse jogador (posição e se está caído)
function alvoDoZumbi(z) {
  let melhor = juntos.estado === 0 ? Math.hypot(raf.x - z.x, raf.y - z.y) : Infinity, alvo = null;
  for (const o of outrosVivos()) { const d = Math.hypot(o.x - z.x, o.y - z.y); if (d < melhor) { melhor = d; alvo = o; } }
  return alvo;
}
function comAlvo(z, fn) {
  const a = juntos.ativo && juntos.dono ? alvoDoZumbi(z) : null;
  if (!a) return fn();
  const sx = raf.x, sy = raf.y, sm = raf.morto; raf.x = a.x; raf.y = a.y; raf.morto = null; juntos.alvo = a; juntos.salvo = { x: sx, y: sy };
  try { fn(); } finally {
    raf.x = sx; raf.y = sy; raf.morto = sm; juntos.alvo = null;
    const ex = juntos.minhaExplosao; juntos.minhaExplosao = null; if (ex) rafaelApanha(ex.z, ex.tira, true);   // a explosão pegou em mim também
  }
}
// golpe de zumbi no amigo (rafaelApanha chama): vai pra ele pela internet
function apanhaDoAmigo(z, tira, forte) {
  const a = juntos.alvo; if (!a) return false;
  enviarRecado(a.uid, { t: 'a', x: cm(z.x), y: cm(z.y), tipo: z.tipo || '', tira, forte: forte ? 1 : 0 });
  return true;
}
// Roberto explodiu: machuca todo jogador perto (o alvo já levou pelo rafaelApanha)
function explosaoNosAmigos(z, raio, tira, exceto) {
  if (!juntos.ativo || !juntos.dono) return;
  for (const o of outrosVivos()) if (o !== juntos.alvo && o.uid !== exceto && Math.hypot(o.x - z.x, o.y - z.y) <= raio) enviarRecado(o.uid, { t: 'a', x: cm(z.x), y: cm(z.y), tipo: z.tipo, tira, forte: 1 });
  if (juntos.alvo && juntos.estado === 0 && Math.hypot(juntos.salvo.x - z.x, juntos.salvo.y - z.y) <= raio) juntos.minhaExplosao = { z, tira };
}
const TIPOS_Z = Object.keys(ZTIPOS), ESTADOS_Z = ['dormindo', 'acordando', 'cacando', 'parado', 'chegando', 'arrancando', 'entrando', 'furioso', 'jogando', 'morto'];
let NOMES_FOLHA = null, IMG_NOME = new Map();
function nomesDasFolhas() {   // mesma lista nos dois lados: todas as folhas de zumbi que existem no jogo
  if (!NOMES_FOLHA) NOMES_FOLHA = [...new Set(Object.values(ZTIPOS).flatMap(T => [...ZACOES.map(a => T[a]), T.emPe, T.queima]).filter(Boolean))].sort();
  if (IMG_NOME.size < Object.keys(ZFOL).length) IMG_NOME = new Map(NOMES_FOLHA.filter(n => ZFOL[n] && ZFOL[n].img).map(n => [ZFOL[n].img, NOMES_FOLHA.indexOf(n)]));
  return NOMES_FOLHA;
}
function codificarZumbi(z) {
  const f = figuraZumbi(z), ni = f ? IMG_NOME.get(f.img) ?? -1 : -1, c = f && f.corpo ? IMG_NOME.get(f.corpo.img) ?? -1 : -1;
  return [z.id, TIPOS_Z.indexOf(z.tipo), cm(z.x), cm(z.y), ESTADOS_Z.indexOf(z.estado), Math.round(z.dano * 1000), z.porta ? BAR.indexOf(z.porta) + 1 : 0,
    (z.correndo ? 1 : 0) | (z.incha !== null && z.incha !== undefined ? 2 : 0) | (z.emPe ? 4 : 0), z.dir || 0, z.espelho ? 1 : 0,
    ni, f ? f.quadro : 0, f ? f.linha : 0, f && f.espelhar ? 1 : 0, pct(f && f.escala), pct(f && f.alfa), pct(f && f.pisca || 0), pct(f && f.sobe || 0), c, c >= 0 ? pct(f.corpo.alfa) : 0, f && f.golpe ? pct(f.golpe.forca) : 0];
}
function enviarZumbis() {
  nomesDasFolhas();
  const lista = [];
  for (const z of zumbis) { if (!z.id) { z.id = ++juntos.proxId; juntos.porId.set(z.id, z); } lista.push(codificarZumbi(z)); }
  rede.f.set(R(caminhoSala('est')), { z: lista, n: onda.n, c: onda.comecou ? 1 : 0, t: Math.ceil(Math.max(0, onda.t)), b: BAR.map(b => b.feitas) }).catch(() => {});
}
// convidado: os zumbis que chegaram do anfitrião
function aplicarEstado(est) {
  const agora = performance.now(), vistos = new Set(), N = nomesDasFolhas();
  for (const a of est.z || []) {
    const id = a[0]; vistos.add(id); let z = juntos.porId.get(id);
    if (!z) { z = { id, x: a[2] / 100, y: a[3] / 100, dist: 0, t: 0, quadro: 0, dir: 0, espelho: false, nasceu: 1.5, ultimo: null, dano: 0 }; juntos.porId.set(id, z); zumbis.push(z); }
    z.tx = a[2] / 100; z.ty = a[3] / 100;
    if (z.local > agora) continue;   // golpe meu ainda valendo (até o anfitrião confirmar)
    const estado = ESTADOS_Z[a[4]] || 'cacando';
    if (estado === 'morto' && z.estado !== 'morto') z.t = 0;
    Object.assign(z, { tipo: TIPOS_Z[a[1]] || 'lento', estado, dano: a[5] / 1000, porta: a[6] ? BAR[a[6] - 1] : null, correndo: !!(a[7] & 1), incha: a[7] & 2 ? 0 : null, emPe: !!(a[7] & 4), dir: a[8], espelho: !!a[9], acao: null });
    marcarBase(z);
    z.fig = a[10] >= 0 ? { nome: N[a[10]], quadro: a[11], linha: a[12], espelhar: !!a[13], escala: a[14] / 100, alfa: a[15] / 100, pisca: a[16] / 100, sobe: a[17] / 100, corpo: a[18] >= 0 ? { nome: N[a[18]], alfa: a[19] / 100 } : null, golpe: a[20] ? a[20] / 100 : 0 } : null;
  }
  for (let i = zumbis.length - 1; i >= 0; i--) { const z = zumbis[i]; if (!vistos.has(z.id) && !(z.local > agora)) { zumbis.splice(i, 1); juntos.porId.delete(z.id); } }
  if (est.n !== onda.n) { onda.n = est.n; sortearKits(onda.n, 20); }
  const comecou = !!est.c; if (comecou && !onda.comecou) { if (dadosDaOnda(onda.n).chefoes) abrirCenaChefao(); else anunciarOnda(onda.n); }
  onda.comecou = comecou; onda.t = est.t;
  (est.b || []).forEach((f, i) => { const b = BAR[i]; if (b && !(b.local > agora) && b.feitas !== f) { if (f > b.feitas) b.novo = 0.5; b.feitas = f; } });
}
// desenho de um zumbi que veio do anfitrião
function figuraDoEspelho(z) {
  const g = z.fig, F = ZFOL[g.nome]; if (!F || !F.img) return null;
  const C2 = g.corpo && ZFOL[g.corpo.nome];
  return { spr: F.spr, img: F.img, quadro: g.quadro, linha: g.linha, espelhar: g.espelhar, escala: g.escala, alfa: g.alfa < 1 ? g.alfa : undefined, pisca: g.pisca, sobe: g.sobe, x: z.x, y: z.y,
    golpe: g.golpe ? { forca: g.golpe, lado: 0.2 } : null, corpo: C2 && C2.img ? { spr: C2.spr, img: C2.img, quadro: 4, linha: g.linha, espelhar: g.espelhar, escala: g.escala, alfa: g.corpo.alfa, x: z.x, y: z.y } : null };
}
// convidado: anda os zumbis até onde o anfitrião disse (suave); os que eu acabei de acertar seguem o jogo normal por um instante
function atualizarEspelhos(dt) {
  const agora = performance.now(), k = 1 - Math.exp(-dt * JUNTOS.suave);
  for (const z of zumbis) {
    if (z.local > agora) { atualizarUm(z, dt); continue; }
    if (z.tx === undefined) continue;
    if (Math.hypot(z.tx - z.x, z.ty - z.y) > 3) { z.x = z.tx; z.y = z.ty; } else { z.x += (z.tx - z.x) * k; z.y += (z.ty - z.y) * k; }
  }
}
// convidado: o que mudou nos zumbis desde o último quadro (golpe, tiro no toque do botão, granada, fogo...) vai pro anfitrião
const marcarBase = z => { z.d0 = z.dano; z.e0 = z.estado; };
function mandarGolpes() {
  const agora = performance.now();
  for (const z of zumbis) {
    if (z.d0 === undefined || (z.dano <= z.d0 && z.estado === z.e0)) { marcarBase(z); continue; }
    const d = Math.hypot(raf.x - z.x, raf.y - z.y) || 1;
    enviarRecado(donoDaSala(), { t: 'g', id: z.id, d: Math.round(z.dano * 1000), e: z.estado, q: z.queimado ? 1 : 0, c: z.caindo ? 1 : 0, nx: cm((raf.x - z.x) / d), ny: cm((raf.y - z.y) / d) });
    const poder = z.estado === 'furioso' || z.estado === 'jogando';   // poder do zumbi (explodir, jogar a cabeça): quem faz é o anfitrião
    if (poder && z.e0 !== z.estado) { z.local = 0; Object.assign(z, { estado: z.e0 }); marcarBase(z); continue; }
    z.local = agora + (z.estado === 'morto' ? JUNTOS.mortoLocal : JUNTOS.golpeLocal); marcarBase(z);
  }
}
const donoDaSala = () => capa.multi && capa.multi.dono;
// convidado martelou uma tábua na cerca
function avisarCerca(b) {
  if (!ehConvidado()) return;
  b.local = performance.now() + JUNTOS.cercaLocal; enviarRecado(donoDaSala(), { t: 'c', i: BAR.indexOf(b) });
}

// ---------- recados ----------
function receberRecado(r) {
  if (r.t === 'a') {   // zumbi me pegou (lá no anfitrião)
    if (juntos.estado !== 0 || raf.morto) return;
    rafaelApanha({ x: r.x / 100, y: r.y / 100, tipo: r.tipo || 'lento' }, r.tira, !!r.forte);
  } else if (r.t === 'g' && juntos.dono) {   // golpe de um convidado num zumbi
    const z = juntos.porId.get(r.id); if (!z || z.estado === 'morto') return;
    z.dano = Math.max(z.dano, r.d / 1000); z.pago = true;   // as moedas ficam com quem bateu
    if (r.e === 'morto') {
      if (r.q) z.queimado = true; if (r.c) z.caindo = true;
      soltarTabua(z, 0);
      if (ZTIPOS[z.tipo].poder === 'explode' && !r.c && !r.q) { z.porta = null; explodir(z, Math.hypot(raf.x - z.x, raf.y - z.y), r.de); }   // o Roberto estourou na mão dele
      else Object.assign(z, { estado: 'morto', t: 0, quadro: 0, acao: null, encarando: false, pisca: 0, porta: null });
    } else if ((r.e === 'furioso' || r.e === 'jogando') && !usandoPoder(z)) comecarPoder(z);
    else if (!ehChefe(z) && !usandoPoder(z)) { z.acao = { tipo: 'apanha', t: 0, nx: r.nx / 100, ny: r.ny / 100 }; z.quadro = 0; z.pronto = 0; }
  } else if (r.t === 'c' && juntos.dono) {   // convidado pregou uma tábua
    const b = BAR[r.i]; if (b && b.feitas < b.tabuas.length) { b.feitas++; b.novo = 0.5; }
  } else if (r.t === 'r') reanimado();
}

// ---------- caído, reanimar, fora ----------
function cair() {   // perderVida (jogo.js): sem vida no multiplayer
  raf.vida = 0; raf.veneno = 0; raf.morto = { t: 0, caido: true }; raf.soco = raf.apanha = raf.martelo = null; raf.guarda = 0; abrirMochila(false);
  juntos.estado = 1; juntos.caidoT = JUNTOS.caido; tocarSom('gritomorte', 0.8); enviarMeuEstado();
}
function reanimado() {
  if (juntos.estado !== 1) return;
  juntos.estado = 0; juntos.caidoT = 0;
  raf.morto = { t: CFG.tempoMorre + VOLTA.caido, volta: true, vida: JUNTOS.vidaVolta, reanimado: true };   // levanta (a morte ao contrário) com 20% da vida
  enviarMeuEstado();
}
// amigo caído perto (pra reanimar)
function caidoPerto() {
  if (juntos.estado !== 0 || raf.morto || !kitsGuardados) return null;
  let melhor = JUNTOS.perto, alvo = null;
  for (const o of Object.values(juntos.outros)) if (o.visto && !o.saiu && o.s === 1) { const d = Math.hypot(o.x - raf.x, o.y - raf.y); if (d < melhor) { melhor = d; alvo = o; } }
  return alvo;
}
const btReanimar = document.getElementById('btReanimar');
let segurandoReanimar = false;
btReanimar.addEventListener('pointerdown', e => { e.preventDefault(); segurandoReanimar = true; });
for (const ev of ['pointerup', 'pointercancel', 'pointerleave']) btReanimar.addEventListener(ev, () => { segurandoReanimar = false; });
addEventListener('keydown', e => { if (e.code === 'KeyR') segurandoReanimar = true; });
addEventListener('keyup', e => { if (e.code === 'KeyR') segurandoReanimar = false; });
function atualizarReanimar(dt) {
  const alvo = caidoPerto();
  btReanimar.hidden = !alvo;
  if (!alvo || !segurandoReanimar) { juntos.reanimando = null; btReanimar.style.setProperty('--p', 0); return; }
  if (!juntos.reanimando || juntos.reanimando.uid !== alvo.uid) juntos.reanimando = { uid: alvo.uid, t: 0 };
  juntos.reanimando.t += dt; btReanimar.style.setProperty('--p', Math.min(1, juntos.reanimando.t / JUNTOS.reanimar));
  if (juntos.reanimando.t >= JUNTOS.reanimar) {
    kitsGuardados--; mostrarKits(); enviarRecado(alvo.uid, { t: 'r' }); tocarSom('cura', 1);
    popups.push({ x: alvo.x, y: alvo.y, txt: 'REANIMADO!', t: 0, cor: '#7dff8a' }); juntos.reanimando = null; segurandoReanimar = false;
  }
}
// câmera de quem está fora: mostra um amigo vivo
function focoDaCamera() {
  if (!juntos.ativo || juntos.estado !== 2) return null;
  return outrosVivos()[0] || Object.values(juntos.outros).find(o => o.visto && o.s === 1) || null;
}
function acabarJuntos(msg) {
  if (juntos.fim) return; juntos.fim = true;
  if (juntos.dono) rede.f.set(R(caminhoSala('fim')), typeof msg === 'string' ? msg : 'TODOS CAÍRAM').catch(() => {});
  perfil.perdidas++; salvarPerfil(); mostrarTempo();
  document.querySelector('#morte h1').textContent = typeof msg === 'string' ? msg : 'TODOS CAÍRAM';
  document.getElementById('deNovo').textContent = 'VOLTAR AO MENU';
  elMorte.classList.add('aberto');
}
function sairDosJuntos() {   // menu principal / voltar ao menu
  if (!juntos.ativo) return;
  rede.f.remove(R(caminhoSala('p/' + juntos.eu))).catch(() => {});
  if (juntos.dono) rede.f.remove(R('salas/' + juntos.sala)).catch(() => {});
}

// ---------- a cada quadro ----------
function atualizarJuntos(dt) {
  if (!juntos.ativo) return;
  if (ehConvidado()) mandarGolpes();
  const k = 1 - Math.exp(-dt * JUNTOS.suave);
  for (const o of Object.values(juntos.outros)) {
    if (o.tx === null) continue;
    o.x += (o.tx - o.x) * k; o.y += (o.ty - o.y) * k;
    if (o.s === 1) o.c = Math.max(0, o.c - dt);
  }
  if (juntos.estado === 1 && !juntos.fim) { juntos.caidoT = Math.max(0, juntos.caidoT - dt); if (juntos.caidoT <= 0) { juntos.estado = 2; enviarMeuEstado(); } }
  atualizarReanimar(dt);
  if ((juntos.tP += dt) >= JUNTOS.envio) { juntos.tP = 0; enviarMeuEstado(); }
  if (juntos.dono && (juntos.tZ += dt) >= JUNTOS.envioZ) { juntos.tZ = 0; enviarZumbis(); }
  if (juntos.dono && !juntos.fim && juntos.estado !== 0 && !outrosVivos().length) {   // ninguém de pé
    const algumVisto = Object.values(juntos.outros).some(o => o.visto);
    if (algumVisto || juntos.estado === 2) acabarJuntos('TODOS CAÍRAM');
  }
}

// ---------- na tela: nicks, setinhas, cronômetro ----------
function desenharJuntos() {
  if (!juntos.ativo) return;
  ctx.setTransform(1, 0, 0, 1, 0, 0);
  const px = (x, y, z) => { const [a, b] = telaDe(x, y, z); return [(a - cam.x) * zoom + W / 2, (b - cam.y) * zoom + H / 2]; };
  const fonte = Math.round(13 * dpr), m = 46 * dpr, pisca = Math.sin(performance.now() / 160) > 0;
  ctx.font = `800 ${fonte}px system-ui, sans-serif`; ctx.textAlign = 'center'; ctx.textBaseline = 'alphabetic'; ctx.lineJoin = 'round';
  const texto = (t, x, y, cor) => { ctx.lineWidth = 4 * dpr; ctx.strokeStyle = '#000c'; ctx.strokeText(t, x, y); ctx.fillStyle = cor; ctx.fillText(t, x, y); };
  const seta = (x, y, ang, cor, tam) => {   // triângulo apontando pro ângulo
    ctx.save(); ctx.translate(x, y); ctx.rotate(ang); ctx.beginPath(); ctx.moveTo(tam, 0); ctx.lineTo(-tam * 0.6, -tam * 0.75); ctx.lineTo(-tam * 0.6, tam * 0.75); ctx.closePath();
    ctx.lineWidth = 3 * dpr; ctx.strokeStyle = '#000c'; ctx.stroke(); ctx.fillStyle = cor; ctx.fill(); ctx.restore();
  };
  const cronometro = (x, y, s) => {   // ícone + 29.87
    const t = s.toFixed(2), tam = 26 * dpr;
    if (IC.cronometro && imgCron.src !== IC.cronometro) imgCron.src = IC.cronometro;
    if (imgCron.complete && imgCron.naturalWidth) ctx.drawImage(imgCron, x - tam - 4 * dpr, y - tam * 0.8, tam, tam);
    ctx.textAlign = 'left'; texto(t, x, y, pisca || s > 10 ? '#ff5a4a' : '#ffffff'); ctx.textAlign = 'center';
  };
  for (const o of Object.values(juntos.outros)) {
    if (!o.visto || o.saiu || o.x === null) continue;
    const alto = 2.25 * (CFG.tamanho[o.quem] || 1), [hx, hy] = px(o.x, o.y, o.s ? 0.6 : alto);
    const cor = o.s === 1 && pisca ? '#ff3b30' : o.cor;
    if (hx > 0 && hx < W && hy > 0 && hy < H) {   // na tela: nick em cima da cabeça + setinha pra baixo
      if (o.s === 1) cronometro(hx, hy - 34 * dpr, o.c);
      texto(o.nick, hx, hy - 16 * dpr, cor); seta(hx, hy - 8 * dpr, Math.PI / 2, cor, 6 * dpr);
    } else {   // fora da tela: na beirada, do lado dele
      const cx = W / 2, cy = H / 2, dx = hx - cx, dy = hy - cy, kx = (W / 2 - m) / Math.abs(dx || 1e-6), ky = (H / 2 - m) / Math.abs(dy || 1e-6), kk = Math.min(kx, ky);
      const ex = cx + dx * kk, ey = cy + dy * kk, ang = Math.atan2(dy, dx);
      seta(ex + Math.cos(ang) * 14 * dpr, ey + Math.sin(ang) * 14 * dpr, ang, cor, 9 * dpr);
      texto(o.nick, ex - Math.cos(ang) * 8 * dpr, ey - Math.sin(ang) * 8 * dpr + fonte / 3, cor);
      if (o.s === 1) cronometro(ex - Math.cos(ang) * 8 * dpr, ey - Math.sin(ang) * 8 * dpr + fonte * 1.4, o.c);
    }
  }
  if (juntos.estado === 1) { const [hx, hy] = px(raf.x, raf.y, 0.6); cronometro(hx, hy - 20 * dpr, juntos.caidoT); }
  if (juntos.estado === 2 && !juntos.fim) { ctx.textAlign = 'center'; texto('VOCÊ ESTÁ FORA · assistindo os amigos', W / 2, H - 70 * dpr, '#ffd34a'); }
}
const imgCron = new Image();
// no mapa (mapa.js): bolinha na cor de cada um; caído pisca vermelho com brilho
function marcadoresDoMapa(g, naTela, s) {
  if (!juntos.ativo) return;
  const pisca = 0.5 + 0.5 * Math.sin(performance.now() / 140);
  for (const o of Object.values(juntos.outros)) {
    if (!o.visto || o.saiu || o.x === null) continue;
    const [x, y] = naTela(o.x, o.y), caido = o.s === 1;
    g.fillStyle = caido ? '#ff2b1f' : o.cor; g.strokeStyle = '#000'; g.lineWidth = 0.6 * s;
    if (caido) { g.shadowColor = '#ff2b1f'; g.shadowBlur = (8 + 14 * pisca) * s / 2; }
    g.beginPath(); g.arc(x, y, (caido ? 2.6 + 1.4 * pisca : 2.3) * s, 0, 7); g.fill(); g.stroke(); g.shadowBlur = 0;
  }
}
