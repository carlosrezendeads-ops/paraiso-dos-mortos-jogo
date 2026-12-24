// Paraíso dos Mortos — SONS (Carlos 08/12): passos, socos, gritos do Rafael e zumbis.
// Um arquivo só (assets/sons/sons.mp3, feito por ferramentas/juntar_sons.py), baixado depois que o JOGAR aparece.
// Usa raf, zumbis e ZCFG; o volume e o liga/desliga ficam no menu ☰.
'use strict';

const SOM = {
  passo: { correndo: 0.19, andando: 0.09, devagar: 0.09, agachado: 0.1 },   // volume (Carlos 09/12: andar a 50% e correr a 70% do que era; 16/12: correr e andar -20%, agachado -60%; 16/12 de novo: andar e correr bem mais baixo, -60%); o ritmo vem da animação (pé no chão)
  ouve: 16,              // m: zumbi mais longe que isso não se ouve
  gemidoCada: [4, 9],    // s entre um gemido e outro de cada zumbi acordado
  gemidoVao: 1.3,        // s no mínimo entre gemidos de zumbis diferentes
};
let actx = null, saida = null, sonsBuf = null, sonsTab = null, sonsBruto = null, ultimoPe = 0, ultimoGemido = 0;
const sonsCfg = { ativa: true, volume: 80 }, ultimoSom = {};

// vozes do Carlos (13/12 e 16/12): Insta Kill, Mega Kill (nuke) e Double Points, arquivos à parte, baixam depois do JOGAR; tocam no volume 100%
// (não passam pelo volume do menu; só calam se o som estiver desligado)
const VOZES = { instakill: null, megakill: null, doublepoints: null, strike: null, comecar: null }, vozesBrutas = {};
const carregarVozes = () => Promise.all(Object.keys(VOZES).map(async n => { try { const r = await fetch(`assets/sons/${n}.mp3`); if (r.ok) { vozesBrutas[n] = await r.arrayBuffer(); abrirVozes(); } } catch (e) {} }));
function abrirVozes() { if (!actx) return; for (const n in vozesBrutas) { const b = vozesBrutas[n]; delete vozesBrutas[n]; actx.decodeAudioData(b, r => { VOZES[n] = r; }, () => {}); } }
function tocarVoz(n, desde = 0) { if (!VOZES[n] || !actx || !sonsCfg.ativa || actx.state !== 'running') return; const s = actx.createBufferSource(); s.buffer = VOZES[n]; s.connect(actx.destination); s.start(0, desde); }   // desde: s do arquivo onde começa
async function carregarSons() {
  carregarVozes(); carregarArquivos();
  try {
    const [a, t] = await Promise.all(['mp3', 'json'].map(e => fetch('assets/sons/sons.' + e))); if (!a.ok || !t.ok) return;
    sonsTab = await t.json(); sonsBruto = await a.arrayBuffer(); abrirSons();
  } catch (e) {}
}
// o navegador só libera som depois de um toque: ligarSons() é chamado no JOGAR
function ligarSons() {
  const A = window.AudioContext || window.webkitAudioContext; if (!A) return;
  if (!actx) { actx = new A(); saida = actx.createGain(); saida.connect(actx.destination); volumeSons(); abrirSons(); abrirVozes(); abrirArquivos(); }
  actx.resume().catch(() => {});
}
function abrirSons() {
  if (!actx || !sonsBruto) return;
  const b = sonsBruto; sonsBruto = null; actx.decodeAudioData(b, r => { sonsBuf = r; }, () => {});
}
function volumeSons() { if (saida) saida.gain.value = sonsCfg.ativa ? sonsCfg.volume / 100 : 0; }
// saiu do jogo: cala; voltou (ou tocou na tela): liga de novo
document.addEventListener('visibilitychange', () => { if (actx) (document.hidden ? actx.suspend() : actx.resume()).catch(() => {}); });
addEventListener('pointerdown', () => { if (actx && actx.state !== 'running') actx.resume().catch(() => {}); }, true);

// toca um som do grupo (sorteado, sem repetir o último); de = quem fez o barulho (longe = mais baixo, e do lado certo)
function tocarSom(grupo, vol = 1, de = null, tom = 1) {
  if (!sonsBuf || !sonsCfg.ativa || actx.state !== 'running') return false;
  let lado = 0; if (de && ZTIPOS[de.tipo]) tom *= ZTIPOS[de.tipo].voz || 1;
  if (de) {
    const dx = de.x - raf.x, dy = de.y - raf.y, d = Math.hypot(dx, dy); if (d >= SOM.ouve) return false;
    vol *= (1 - d / SOM.ouve) ** 1.5; lado = Math.max(-0.7, Math.min(0.7, (telaDe(de.x, de.y)[0] - telaDe(raf.x, raf.y)[0]) / (10 * C.px_por_metro)));
  }
  const l = sonsTab[grupo]; let i = Math.floor(Math.random() * l.length); if (i === ultimoSom[grupo]) i = (i + 1) % l.length; ultimoSom[grupo] = i;
  const s = actx.createBufferSource(), g = actx.createGain(); s.buffer = sonsBuf; s.playbackRate.value = tom * (0.94 + Math.random() * 0.12); g.gain.value = vol;
  s.connect(g);
  if (lado && actx.createStereoPanner) { const p = actx.createStereoPanner(); p.pan.value = lado; g.connect(p); p.connect(saida); } else g.connect(saida);
  s.start(0, l[i][0], l[i][1] + 0.05); return true;
}

// mordida do sanduíche (Carlos 12/12): estalo de casca de pão + mastigada, feito aqui na hora (sem arquivo); o mesmo som pra todos
function somDeMordida() {
  if (!actx || !sonsCfg.ativa || actx.state !== 'running') return;
  const sr = actx.sampleRate, n = Math.floor(sr * 0.2), buf = actx.createBuffer(1, n, sr), d = buf.getChannelData(0);
  for (const [ms, forca] of [[0, 1], [28, 0.7], [62, 0.55], [105, 0.35]]) {   // vários estalinhos em seguida: crec-crec-crec
    const ini = Math.floor(sr * ms / 1000), tam = Math.floor(sr * 0.03);
    for (let i = 0; i < tam && ini + i < n; i++) d[ini + i] += (Math.random() * 2 - 1) * forca * Math.exp(-i / (tam * 0.28));
  }
  const s = actx.createBufferSource(), f = actx.createBiquadFilter(), g = actx.createGain(), t = actx.currentTime;
  s.buffer = buf; f.type = 'bandpass'; f.frequency.value = 1700 + Math.random() * 500; f.Q.value = 0.7; g.gain.value = 1.1;
  s.connect(f); f.connect(g); g.connect(saida); s.start(t);
  const o = actx.createOscillator(), og = actx.createGain();   // o baque grave da mordida
  o.type = 'sine'; o.frequency.setValueAtTime(170, t); o.frequency.exponentialRampToValueAtTime(70, t + 0.08);
  og.gain.setValueAtTime(0.5, t); og.gain.exponentialRampToValueAtTime(0.001, t + 0.1); o.connect(og); og.connect(saida); o.start(t); o.stop(t + 0.11);
}

// som do lança-chamas (Carlos 16/12: "tipo de maçarico"), feito aqui na hora, sem arquivo: CHIADO forte e agudo de gás saindo sob pressão
// + RONCO grave do fogo tremendo + um "FUUUM" quando acende. Volume acompanha a força do jato.
let fogoSom = null;
const RUIDOS = {};
function ruido(seg, grave) {   // grave: ruído marrom (ronco); senão branco (chiado). Feito uma vez e guardado
  const chave = seg + (grave ? 'g' : 'b'); if (RUIDOS[chave]) return RUIDOS[chave];
  const sr = actx.sampleRate, buf = actx.createBuffer(1, sr * seg, sr), d = buf.getChannelData(0); let v = 0;
  for (let i = 0; i < d.length; i++) { const w = Math.random() * 2 - 1; d[i] = grave ? (v = v * 0.97 + w * 0.15) * 2.2 : w; }
  return RUIDOS[chave] = buf;
}
function somFogo(forca) {
  if (!actx || actx.state !== 'running') return;
  if (!fogoSom) {
    if (!forca) return;
    const t = actx.currentTime, liga = (src, ...nos) => { nos.reduce((a, b) => (a.connect(b), b), src); return src; };
    const chiado = actx.createBufferSource(), hp = actx.createBiquadFilter(), pico = actx.createBiquadFilter(), gC = actx.createGain();
    chiado.buffer = ruido(2, false); chiado.loop = true; hp.type = 'highpass'; hp.frequency.value = 1400; pico.type = 'peaking'; pico.frequency.value = 3200; pico.Q.value = 1.2; pico.gain.value = 9; gC.gain.value = 0.16;
    const ronco = actx.createBufferSource(), lp = actx.createBiquadFilter(), gR = actx.createGain(), lfo = actx.createOscillator(), lg = actx.createGain();
    ronco.buffer = ruido(2, true); ronco.loop = true; lp.type = 'lowpass'; lp.frequency.value = 520; lp.Q.value = 0.9; gR.gain.value = 0.9;
    lfo.frequency.value = 9; lg.gain.value = 160; lfo.connect(lg); lg.connect(lp.frequency);   // o fogo tremendo
    const g = actx.createGain(); g.gain.value = 0; g.connect(saida);
    liga(chiado, hp, pico, gC, g); liga(ronco, lp, gR, g); chiado.start(); ronco.start(); lfo.start();
    // FUUUM ao acender: ruído com o filtro abrindo de grave pra agudo e sumindo
    const fu = actx.createBufferSource(), ff = actx.createBiquadFilter(), fg = actx.createGain();
    fu.buffer = ruido(0.6, false); ff.type = 'lowpass'; ff.frequency.setValueAtTime(250, t); ff.frequency.exponentialRampToValueAtTime(4000, t + 0.3);
    fg.gain.setValueAtTime(0, t); fg.gain.linearRampToValueAtTime(sonsCfg.ativa ? 0.9 : 0, t + 0.06); fg.gain.exponentialRampToValueAtTime(0.001, t + 0.55);
    liga(fu, ff, fg, saida); fu.start(t); fu.stop(t + 0.6);
    fogoSom = { fontes: [chiado, ronco, lfo], g };
  }
  fogoSom.g.gain.setTargetAtTime(sonsCfg.ativa ? forca * 1.4 : 0, actx.currentTime, 0.04);
  if (!forca) { const F = fogoSom; fogoSom = null; setTimeout(() => F.fontes.forEach(f => { try { f.stop(); } catch (e) {} }), 300); }
}
// roleta e prêmio da caixa grande (Carlos 16/12), feitos aqui na hora (sem arquivo)
function nota(freq, ini, dura, vol, tipo = 'triangle') {
  const o = actx.createOscillator(), g = actx.createGain(), t = actx.currentTime + ini;
  o.type = tipo; o.frequency.value = freq; g.gain.setValueAtTime(0.0001, t); g.gain.exponentialRampToValueAtTime(vol, t + 0.01); g.gain.exponentialRampToValueAtTime(0.0001, t + dura);
  o.connect(g); g.connect(saida); o.start(t); o.stop(t + dura + 0.02);
}
const somLiberado = () => actx && sonsCfg.ativa && actx.state === 'running';
function somRoleta(vol) { if (somLiberado()) { nota(1400 + Math.random() * 200, 0, 0.05, 0.18 * vol, 'square'); nota(700, 0, 0.04, 0.12 * vol); } }   // tic de cada troca
function somPremio() {   // tan-tan-tan-tããã subindo, com um brilho em cima
  if (!somLiberado()) return;
  [523, 659, 784].forEach((f, i) => nota(f, i * 0.09, 0.16, 0.35));
  for (const f of [1047, 1319, 1568]) nota(f, 0.27, 0.9, 0.22);
  for (let i = 0; i < 6; i++) nota(2093 + i * 220, 0.3 + i * 0.05, 0.12, 0.08, 'sine');
}

// a cada quadro: pé do Rafael no chão (quadros 1 e 3 das folhas de andar, correr e agachar) e gemidos
function atualizarSons(dt, forca) {   // forca = quanto o direcional está empurrado (0 a 1)
  const indo = raf.soco && raf.soco.indo && raf.soco.corre;
  if (raf.morto || !(raf.andando || indo)) ultimoPe = 0;
  else if ((raf.quadro === 1 || raf.quadro === 3) && raf.quadro !== ultimoPe) {
    ultimoPe = raf.quadro;
    const P = SOM.passo, jeito = raf.agachado ? 'agachado' : raf.correndo || indo ? 'correndo' : forca < ZCFG.devagar ? 'devagar' : 'andando';
    tocarSom('passo', P[jeito], null, jeito === 'correndo' ? 1.05 : jeito === 'andando' ? 1 : 0.88);
  }
  ultimoGemido += dt;
  if (raf.morto) return;
  for (const z of zumbis) {
    if (z.estado === 'dormindo' || z.estado === 'morto' || z.acao) continue;
    if (z.gemido === undefined) z.gemido = Math.random() * 3;
    if ((z.gemido -= dt) > 0 || ultimoGemido < SOM.gemidoVao) continue;
    const [a, b] = SOM.gemidoCada; z.gemido = a + Math.random() * (b - a);
    if (tocarSom('zgemido', 0.5, z)) ultimoGemido = 0;
  }
}

// SONS DO LUCCA (Carlos 22/12), feitos na hora pelo navegador (não baixam nada): o "piu" do laser e o zumbido do drone
// SONS DO LUCCA em arquivo (Carlos 22/12), baixam depois do JOGAR junto com os outros e passam pelo volume do menu:
// laser = o tiro simples (blaster); finalizacao = a nave caindo, começa 0,5 s antes de ele erguer o punho (volume 70); impacto = explosão, 0,2 s depois do soco no chão (volume 100); recarga = os 5 s do reator enchendo depois de esvaziar; especial = o tiro do especial (1,5 s do começo do arquivo do Carlos) (lucca.js)
const ARQ = { laser: null, finalizacao: null, impacto: null, recarga: null, especial: null }, arqBruto = {};
const ARQ_NOME = { laser: 'laser', finalizacao: 'finalizacao-lucca', impacto: 'impacto-lucca', recarga: 'recarga-lucca', especial: 'laser-especial' };
const carregarArquivos = () => Promise.all(Object.keys(ARQ).map(n => fetch(`assets/sons/${ARQ_NOME[n]}.mp3`).then(r => r.ok ? r.arrayBuffer() : null).then(b => { if (b) { arqBruto[n] = b; abrirArquivos(); } }).catch(() => {})));
function abrirArquivos() { if (!actx) return; for (const n in arqBruto) { const b = arqBruto[n]; delete arqBruto[n]; actx.decodeAudioData(b, r => { ARQ[n] = r; }, () => {}); } }
function tocarArquivo(n, vol = 1, tom = 1) {
  if (!ARQ[n] || !actx || !sonsCfg.ativa || actx.state !== 'running') return null;
  const s = actx.createBufferSource(), g = actx.createGain(); s.buffer = ARQ[n]; s.playbackRate.value = tom; g.gain.value = vol; s.connect(g); g.connect(saida); s.start(); return s;   // devolve o som, pra poder parar no meio
}
// tiro do especial: cada tiro toca os 1,5 s; no máximo 4 ao mesmo tempo (o mais antigo para), pra não estourar o som
const tirosEsp = [];
function somLaserEspecial(vol = 1) {
  if (!ARQ.especial) return somLaser(true);
  const s = tocarArquivo('especial', 0.5 * vol, 0.97 + Math.random() * 0.06); if (!s) return;
  tirosEsp.push(s); s.onended = () => { const i = tirosEsp.indexOf(s); if (i >= 0) tirosEsp.splice(i, 1); };
  if (tirosEsp.length > 4) { const v = tirosEsp.shift(); try { v.stop(); } catch (e) {} }
}
const somBlaster = (vol = 1) => { if (!ARQ.laser) return somLaser(); tocarArquivo('laser', 0.55 * vol, 0.96 + Math.random() * 0.08); };
function somLaser(forte = false) {
  if (!actx || !sonsCfg.ativa || actx.state !== 'running') return;
  const t = actx.currentTime, d = forte ? 0.16 : 0.12, o = actx.createOscillator(), o2 = actx.createOscillator(), g = actx.createGain(), f = actx.createBiquadFilter();
  o.type = 'sawtooth'; o2.type = 'square'; const a = (forte ? 1500 : 2200) * (0.95 + Math.random() * 0.1);
  o.frequency.setValueAtTime(a, t); o.frequency.exponentialRampToValueAtTime(a * 0.18, t + d);
  o2.frequency.setValueAtTime(a * 0.5, t); o2.frequency.exponentialRampToValueAtTime(a * 0.09, t + d);
  f.type = 'lowpass'; f.frequency.value = 5200; g.gain.setValueAtTime(0.0001, t); g.gain.exponentialRampToValueAtTime(forte ? 0.16 : 0.12, t + 0.008); g.gain.exponentialRampToValueAtTime(0.0001, t + d);
  o.connect(f); o2.connect(f); f.connect(g); g.connect(saida); o.start(t); o2.start(t); o.stop(t + d + 0.02); o2.stop(t + d + 0.02);
}
let zumbido = null;   // drone: zumbido baixinho de hélice; chamado a cada quadro, e se parar de ser chamado (pausa, outro personagem) cala sozinho
function zumbidoDrone(vol) {
  if (!actx || actx.state !== 'running') return;
  if (!zumbido) {
    const o = actx.createOscillator(), o2 = actx.createOscillator(), lfo = actx.createOscillator(), lg = actx.createGain(), f = actx.createBiquadFilter(), g = actx.createGain();
    o.type = 'sawtooth'; o.frequency.value = 118; o2.type = 'sawtooth'; o2.frequency.value = 123; lfo.frequency.value = 7; lg.gain.value = 4; lfo.connect(lg); lg.connect(o.frequency); lg.connect(o2.frequency);
    f.type = 'bandpass'; f.frequency.value = 900; f.Q.value = 0.7; g.gain.value = 0; o.connect(f); o2.connect(f); f.connect(g); g.connect(saida); o.start(); o2.start(); lfo.start();
    zumbido = { g, para: () => { try { o.stop(); o2.stop(); lfo.stop(); } catch (e) {} } };
  }
  const g = zumbido.g.gain, t = actx.currentTime; g.cancelScheduledValues(t); g.setValueAtTime(g.value, t);
  g.linearRampToValueAtTime(sonsCfg.ativa ? vol : 0, t + 0.06); g.setTargetAtTime(0, t + 0.3, 0.08);
}
