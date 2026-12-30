// Paraíso dos Mortos — COMBO e SEMTEX do Carlos (Carlos 25/12). A finalização do especial dele fica em carlos.js.
// COMBO "MIRA FINA": o golpe depois de 2 mortes em até 10 s (passivas.js COMBO) = ele saca a pistola e atira bem rápido em até 3 zumbis
// mais perto (até MIRA3.alcance m, sem parede no meio), MIRA3.tiros tiros em cada um; no último a CABEÇA EXPLODE. O zumbi fica MIRA3.emPe s
// em pé sem cabeça (folha zumbi-TIPO-decapitado, jorrando sangue) e cai sem cabeça. Ninguém perto na 3ª morte: cancela e recomeça a conta.
// Não conta no especial nem na finalização; o chefão não entra (o Roberto também perde a cabeça e morre).
// SEMTEX (igual a voadora do Léo, leo.js): correndo, segura o atacar 1,5 s e solta = joga uma bomba grudenta no zumbi mais perto
// (até SEMTEX.mira m; sem ninguém, cai SEMTEX.longe m na frente). Gruda nele e vai junto; pisca 3 vezes (0,8 s cada) e explode num raio
// de SEMTEX.raio m (granada.js explodirGranada: quem está dentro vira esqueleto; o chefão leva dano). Não machuca o Carlos.
// Usa raf, zumbis, ZTIPOS, ZFOL, ARMAS, telaDe, ctx, C, tocarSom (jogo.js, zumbis.js, armas.js, granada.js, poderes.js).
'use strict';

const MIRA3 = { alcance: 10, quantos: 3, tiros: 3, entre: 0.09, troca: 0.14, emPe: 2, cai: 0.8 };   // entre: s entre os tiros; troca: s mudando de zumbi; cai: s caindo depois dos 2 s
const carlosCombo = { ativo: null, cabecas: [] };
const ARMA_MIRA3 = { ...ARMAS.pistola, nome: 'mira fina', tempo: MIRA3.entre * 1.5, pose: 'atirando' };
const alturaCabeca = z => (ZTIPOS[z.tipo].escala || 1) * (z.tipo === 'bebe' ? 0.32 : z.tipo === 'arrasta' ? 0.55 : 1.6);
function comecarMiraFina() {   // passivas.js golpeDeCombo: o golpe depois das 2 mortes
  if (!inv.includes('pistola') || !(balas.pistola > 0)) return false;   // Carlos 29/12: só com pistola E munição (o combo não gasta bala); sem isso sai o golpe normal e o combo fica guardado
  const alvos = alvosDaMira(); if (!alvos.length) return false;
  carlosCombo.ativo = { alvos, i: 0, k: 0, prox: 0 }; popups.push({ x: raf.x, y: raf.y, txt: 'MIRA FINA!', t: -0.4, cor: '#ffd25a' });
  return true;
}
function alvosDaMira() {   // até 3 zumbis mais perto, sem parede no meio (o chefão não)
  return zumbis.filter(z => apanhavel(z) && !ehChefe(z) && !usandoPoder(z) && Math.hypot(z.x - raf.x, z.y - raf.y) < MIRA3.alcance && linhaLivre(raf.x, raf.y, z.x, z.y))
    .sort((a, b) => Math.hypot(a.x - raf.x, a.y - raf.y) - Math.hypot(b.x - raf.x, b.y - raf.y)).slice(0, MIRA3.quantos);
}
function atualizarCarlosGolpes(dt) {
  const C3 = carlosCombo;
  for (let i = C3.cabecas.length - 1; i >= 0; i--) if ((C3.cabecas[i].t += dt) > 0.9) C3.cabecas.splice(i, 1);
  for (const z of zumbis) if (z.decap && z.estado !== 'morto' && (z.decap.t += dt) >= MIRA3.emPe && z.decap.cabeca) cairSemCabeca(z);
  const A = C3.ativo;
  if (A && (A.prox -= dt) <= 0) {
    let z = A.alvos[A.i];
    while (z && (z.estado === 'morto' || (z.decap && z.decap.cabeca))) { z = A.alvos[++A.i]; A.k = 0; }   // morreu de outro jeito: pula
    if (!z || raf.morto) { for (const o of A.alvos) if (o.decap && !o.decap.cabeca) o.decap = null; C3.ativo = null; return; }   // acabou (ou o Carlos morreu): quem estava travado e não perdeu a cabeça volta a andar
    virarPro(z); raf.soco = { t: 0, arma: ARMA_MIRA3, alvo: z }; raf.guarda = 0; clarao = TIRO.clarao; tocarSom('tiro', 0.9, null, 1 + Math.random() * 0.1);
    fazerBarulho(raf.x, raf.y, ZCFG.barulho.tiro * (passiva().barulho || 1));
    if (!z.decap) Object.assign(z, { decap: { t: 0, cabeca: false }, acao: null, chao: null, alto: 0, encarando: false, quadro: 0 });   // o 1º tiro trava ele
    if (z.estado === 'acordando' || z.estado === 'dormindo') z.estado = 'cacando';
    sangrar(z.x, z.y, z.x - raf.x, z.y - raf.y);
    if (++A.k >= MIRA3.tiros) { explodirCabeca(z); A.i++; A.k = 0; A.prox = MIRA3.troca; } else A.prox = MIRA3.entre;
  }
}
function explodirCabeca(z) {   // o último tiro: a cabeça estoura; fica MIRA3.emPe s em pé
  z.decap = { t: 0, cabeca: true }; z.semCabeca = true;
  const h = alturaCabeca(z), gotas = [];
  for (let i = 0; i < 26; i++) { const a = Math.random() * 6.283, v = 1.5 + Math.random() * 4; gotas.push({ dx: Math.cos(a) * v, dy: Math.sin(a) * v * 0.7 - 2.5, r: 0.02 + Math.random() * 0.045, osso: i < 5 }); }
  carlosCombo.cabecas.push({ x: z.x, y: z.y, h, t: 0, gotas });
  for (let k = 0; k < 4; k++) { const a = Math.random() * 6.283; sangrar(z.x, z.y, Math.cos(a), Math.sin(a), true); }
  tocarSom('soco', 0.8, z, 0.6); tocarSom('zmorte', 0.45, z, 1.2); vibrar(40);
}
function cairSemCabeca(z) {   // 2 s depois: cai morto, sem cabeça (figuraZumbi continua na folha decapitado)
  z.decap = null; z.doCombo = true; creditarMorte(z); z.dano = 1; morrerZumbi(z);
}
// desenho do zumbi sem cabeça (zumbis.js figuraZumbi): em pé balançando (quadros 1-3, jorrando) e, morto, caindo (4-7) até ficar deitado (8)
function figuraSemCabeca(z, T) {
  const D = ZFOL[T.decap]; if (!D || !D.img) return null;
  const q = z.estado === 'morto' ? Math.min(7, 3 + Math.floor(z.t / (MIRA3.cai / 5))) : [0, 1, 2, 1][Math.floor(z.decap.t * 5) % 4];
  const resto = z.estado === 'morto' && z.t > ZCFG.esqueleto ? { alfa: Math.max(0, 1 - (z.t - ZCFG.esqueleto) / ZCFG.viraEsqueleto) } : {};   // o corpo some aos poucos (sem esqueleto: não tem cabeça)
  return { spr: D.spr, img: D.img, quadro: q, escala: (T.escala || 1) * (D.spr.escala || 1), linha: 0, espelhar: z.espelho, x: z.x, y: z.y, ...resto };
}
function desenharCabecasCarlos() {   // por cima das figuras (jogo.js): o estouro da cabeça
  const ppm = C.px_por_metro;
  for (const c of carlosCombo.cabecas) {
    const u = Math.min(1, c.t / 0.9), [cx, cy] = telaDe(c.x, c.y, c.h);
    if (c.t < 0.18) { const R = (0.25 + 0.6 * c.t / 0.18) * ppm, g = ctx.createRadialGradient(cx, cy, 0, cx, cy, R); g.addColorStop(0, 'rgba(255,90,70,0.8)'); g.addColorStop(1, 'rgba(120,0,0,0)'); ctx.globalAlpha = 1 - c.t / 0.18; ctx.fillStyle = g; ctx.beginPath(); ctx.arc(cx, cy, R, 0, Math.PI * 2); ctx.fill(); }
    for (const d of c.gotas) {
      const px = cx + d.dx * c.t * ppm, py = cy + (d.dy * c.t + 4.5 * c.t * c.t) * ppm;
      ctx.globalAlpha = Math.min(1, 1.5 * (1 - u)); ctx.fillStyle = d.osso ? '#d8cfb8' : '#7a0010'; ctx.beginPath(); ctx.arc(px, py, d.r * ppm, 0, Math.PI * 2); ctx.fill();
    }
  }
  for (const z of zumbis) if (z.decap && z.decap.cabeca && z.estado !== 'morto') {   // jorrando sangue do pescoço
    const [cx, cy] = telaDe(z.x, z.y, alturaCabeca(z) * 0.9), k = 1 - z.decap.t / MIRA3.emPe;
    for (let i = 0; i < 5; i++) { const s = (z.decap.t * 3 + i / 5) % 1, px = cx + Math.sin(i * 7.1 + z.x) * 0.12 * s * ppm, py = cy - (1.6 * s - 2.2 * s * s) * ppm * 0.5;
      ctx.globalAlpha = 0.9 * k * (1 - s); ctx.fillStyle = '#8a0012'; ctx.beginPath(); ctx.arc(px, py, (0.035 + 0.02 * (1 - s)) * ppm, 0, Math.PI * 2); ctx.fill(); }
  }
  ctx.globalAlpha = 1;
}

// SEMTEX
const SEMTEX = { mira: 10, voo: 0.5, arco: 1.4, longe: 6, gruda: 1.2, pisca: 0.8, vezes: 3, aceso: 0.25, raio: 5, tamanho: 0.32, mao: 1.6 };   // gruda: m do zumbi pra grudar nele; aceso: s da luz acesa em cada piscada
const semtex = { bombas: [] };
const ARMA_SEMTEX = { ...ARMAS.soco, nome: 'semtex', tempo: 0.55, pose: 'arremessando', arremesso: true, aoGolpe: () => soltarSemtex() };
function pedirSemtex() {
  if (!semtex.granada) { semtex.granada = true; carregarGranada(); }   // o desenho da explosão é o da granada (granada.js)
}
function comecarSemtex() {   // leo.js atualizarVoadora: soltou o botão carregado
  let alvo = null, melhor = SEMTEX.mira;
  for (const z of zumbis) { if (!apanhavel(z)) continue; const d = Math.hypot(z.x - raf.x, z.y - raf.y); if (d < melhor && linhaLivre(raf.x, raf.y, z.x, z.y)) { melhor = d; alvo = z; } }
  const [fx, fy] = frenteDoRafael(); if (alvo) virarPro(alvo);
  raf.soco = { t: 0, arma: ARMA_SEMTEX, alvo: null, semtexAlvo: alvo, fx, fy }; raf.guarda = 0;
}
function soltarSemtex() {   // jogo.js: o braço solta
  const S = raf.soco; if (!S) return;
  const z = S.semtexAlvo && S.semtexAlvo.estado !== 'morto' ? S.semtexAlvo : null, [fx, fy] = frenteDoRafael();
  const tx = z ? z.x : raf.x + fx * SEMTEX.longe, ty = z ? z.y : raf.y + fy * SEMTEX.longe;
  semtex.bombas.push({ x0: raf.x, y0: raf.y, tx, ty, alvo: z, x: raf.x, y: raf.y, h: SEMTEX.mao, t: 0, voando: true, preso: null, espera: 0, gira: 0 });
  tocarSom('vento', 0.8, null, 0.9);
}
function atualizarSemtex(dt) {
  for (let i = semtex.bombas.length - 1; i >= 0; i--) {
    const b = semtex.bombas[i]; b.t += dt;
    if (b.voando) {
      if (b.alvo && b.alvo.estado !== 'morto') { b.tx = b.alvo.x; b.ty = b.alvo.y; }   // vai atrás do zumbi
      const u = Math.min(1, b.t / SEMTEX.voo); b.x = b.x0 + (b.tx - b.x0) * u; b.y = b.y0 + (b.ty - b.y0) * u; b.h = SEMTEX.mao * (1 - u) + 1 * u + SEMTEX.arco * 4 * u * (1 - u); b.gira += 14 * dt;
      if (u >= 1) {
        b.voando = false;
        if (b.alvo && b.alvo.estado !== 'morto' && Math.hypot(b.alvo.x - b.x, b.alvo.y - b.y) < SEMTEX.gruda) { b.preso = b.alvo; tocarSom('chute', 0.5, b, 1.8); }   // grudou
        else { b.h = 0.08; tocarSom('chute', 0.4, b, 1.6); }
      }
      continue;
    }
    if (b.preso) { if (b.preso.estado === 'morto' && !b.preso.levado) b.preso = null; else { b.x = b.preso.x; b.y = b.preso.y; b.h = 1 * (ZTIPOS[b.preso.tipo].escala || 1) * (b.preso.tipo === 'bebe' ? 0.3 : 1); } }   // gruda: vai junto
    const antes = b.espera; b.espera += dt;
    for (let k = 0; k < SEMTEX.vezes; k++) if (antes < k * SEMTEX.pisca && b.espera >= k * SEMTEX.pisca) tocarSom('vazio', 0.9, b, 2.4);   // bip a cada piscada
    if (b.espera >= SEMTEX.vezes * SEMTEX.pisca) { semtex.bombas.splice(i, 1); explodirGranada({ x: b.x, y: b.y, semtex: true }, SEMTEX.raio); }
  }
}
const semtexAceso = b => !b.voando && b.espera % SEMTEX.pisca < SEMTEX.aceso;
function desenharSemtex() {   // por cima das figuras (jogo.js)
  const ppm = C.px_por_metro;
  for (const b of semtex.bombas) {
    if (!b.voando) {   // o círculo do raio piscando junto com a luz
      const aceso = semtexAceso(b); ctx.lineWidth = 0.06 * ppm; ctx.strokeStyle = aceso ? '#ff3b2a' : '#ff3b2a44'; ctx.fillStyle = aceso ? '#ff3b2a30' : '#ff3b2a0c';
      caminhoDoCirculo(b.x, b.y, SEMTEX.raio); ctx.fill(); ctx.stroke();
    }
    const [x, y] = telaDe(b.x, b.y, b.h), h = SEMTEX.tamanho * ppm;
    ctx.save(); ctx.translate(x, y); if (b.voando) ctx.rotate(b.gira);   // desenhada aqui (o gerador de imagem recusa bomba): bloco verde com fita preta, caixinha e a luz
    ctx.fillStyle = 'rgba(0,0,0,0.35)'; ctx.fillRect(-h * 0.5, -h * 0.22, h * 1.04, h * 0.6);
    ctx.fillStyle = '#6f7d58'; ctx.fillRect(-h / 2, -h * 0.3, h, h * 0.6); ctx.fillStyle = '#87956c'; ctx.fillRect(-h / 2, -h * 0.3, h, h * 0.12);
    ctx.fillStyle = '#1d1d1d'; ctx.fillRect(-h * 0.3, -h * 0.3, h * 0.12, h * 0.6); ctx.fillRect(h * 0.18, -h * 0.3, h * 0.12, h * 0.6);
    ctx.fillStyle = '#2a2a2a'; ctx.fillRect(-h * 0.14, -h * 0.42, h * 0.3, h * 0.24);
    ctx.fillStyle = semtexAceso(b) ? '#ff4a32' : '#5a1410'; ctx.beginPath(); ctx.arc(h * 0.01, -h * 0.3, h * 0.07, 0, Math.PI * 2); ctx.fill();
    ctx.restore();
    if (semtexAceso(b)) { const g = ctx.createRadialGradient(x, y, 0, x, y, 0.4 * ppm); g.addColorStop(0, 'rgba(255,60,40,0.8)'); g.addColorStop(1, 'rgba(255,0,0,0)'); ctx.globalCompositeOperation = 'lighter'; ctx.fillStyle = g; ctx.beginPath(); ctx.arc(x, y, 0.4 * ppm, 0, Math.PI * 2); ctx.fill(); ctx.globalCompositeOperation = 'source-over'; }
  }
  ctx.lineWidth = 1;
}
function prepararGolpesCarlos() {   // começo de partida (lucca.js prepararLucca)
  carlosCombo.ativo = null; carlosCombo.cabecas.length = 0; semtex.bombas.length = 0; misseis.ativo = null; misseis.subindo.length = misseis.caindo.length = misseis.fumacas.length = 0;
  if (personagem === 'carlos') pedirSemtex();
}

// ---------- ESPECIAL 2: CHUVA DE MÍSSEIS (Carlos 28/12) ----------
// Botão 2 cheio (25 mortes, especial.js): o Carlos saca um lança-mísseis de 6 canos, aponta pro céu e solta MISSIL.porVez mísseis a cada MISSIL.rajada s
// (Carlos 28/12: bem rápido), até sair MISSIL.n; eles somem lá em cima. Caem OS MESMOS MISSIL.n, um a cada MISSIL.entre s (0,2 s), cobrindo TODO o raio de
// MISSIL.area m em volta dele sem buraco (MISSIL.aneis: o do meio + anéis; conta feita pra 8 m cobrirem os 20 m), em ordem sorteada (sempre tem um caindo perto, na tela).
// Cada um explode MISSIL.raio m (granada.js explodirGranada: quem está dentro vira esqueleto; o chefão leva dano) e deixa fumaça que some aos poucos.
// Os zumbis da área param de medo enquanto chove (zumbis.js atualizarUm: naChuva); a parede não protege (vem do céu).
// O Carlos fica parado, sem levar dano, e gargalha de braços abertos (folha carlos-especial2) até MISSIL.ri s depois da última explosão. Os mortos aqui não enchem o especial.
const MISSIL = { n: 96, porVez: 6, rajada: 0.15, entre: 0.2, area: 20, raio: 8, aneis: [[4, 2.5, 0], [11, 6.5, 0.3], [17, 10.5, 0.1], [27, 14.5, 0.4], [37, 19, 0.2]],   // [quantos, raio do anel m, giro]. Carlos 29/12: 96 em 20 m (antes 30 m: a maioria caía fora da tela), 1 a cada 0,2 s pra ver cada um
                 dispara: 0.8, cai: 0.3, aviso: 0.45, espera: 1, ri: 3, sobe: 34,   // Carlos 29/12: 1 s depois do último disparo já explode o 1º; queda e explosões mais rápidas; ri 4,8: o especial 2 inteiro dá 12 s
                 altura: 2.3, ceu: 26, riso: 0.17, fumaca: 4.5, marca: 2.2 };   // espera: s parado entre o último que sobe e o 1º que cai; marca = raio (m) da marca queimada
const fimDaRajada = () => MISSIL.dispara + (MISSIL.n / MISSIL.porVez - 1) * MISSIL.rajada;
const primeiroCai = () => fimDaRajada() + MISSIL.espera;
const fimDosMisseis = () => primeiroCai() + (MISSIL.n - 1) * MISSIL.entre + MISSIL.ri;
const misseis = { ativo: null, subindo: [], caindo: [], fumacas: [] };
const misseisAtivo = () => !!misseis.ativo;
function pontosDosMisseis() {   // os MISSIL.n lugares em volta do Carlos (giro sorteado), depois embaralhados
  const g = Math.random() * Math.PI * 2, ord = [];
  for (const [n, r, giro] of [...MISSIL.aneis].reverse()) {
    const passo = n > 2 ? Math.floor(n / 2) - (n % 4 === 0 ? 1 : 0) : 1;   // meia volta (sem divisor comum com n): pula pro outro lado do anel
    for (let k = 0; k < n; k++) { const a = g + giro + (k * passo % n) / n * Math.PI * 2; ord.push({ x: raf.x + Math.cos(a) * r, y: raf.y + Math.sin(a) * r }); }
  }
  for (let i = ord.length - 1; i > 0; i--) { const j = Math.floor(Math.random() * (i + 1)); [ord[i], ord[j]] = [ord[j], ord[i]]; }   // Carlos 29/12: embaralhado (de fora pra dentro, os 1ºs 7 s caíam todos fora da tela)
  return ord;
}
function comecarMisseis() {   // especial.js usarEspecial2
  if (raf.morto) return;
  misseis.ativo = { t: 0, saiu: 0, prox: 0, alvos: pontosDosMisseis() }; raf.soco = null; raf.chute = null; raf.andando = false;
  tocarSom('pegar', 0.9, null, 0.6);
}
function atualizarMisseis(dt) {
  for (let i = misseis.fumacas.length - 1; i >= 0; i--) { const f = misseis.fumacas[i]; f.t += dt; f.z += f.vz * dt; f.x += f.vx * dt; f.y += f.vy * dt; if (f.t > f.dura) misseis.fumacas.splice(i, 1); }
  for (let i = misseis.subindo.length - 1; i >= 0; i--) { const m = misseis.subindo[i]; m.t += dt; m.z += MISSIL.sobe * dt; if (m.z > MISSIL.ceu * 1.5) misseis.subindo.splice(i, 1); }
  for (let i = misseis.caindo.length - 1; i >= 0; i--) {
    const m = misseis.caindo[i]; m.t += dt;
    if (m.t >= MISSIL.aviso) { misseis.caindo.splice(i, 1); explodirMissil(m); }
  }
  const A = misseis.ativo; if (!A) return;
  if (raf.morto) { for (const z of A.travou || []) z.naChuva = false; misseis.ativo = null; return; }
  A.t += dt;
  if (A.saiu && !A.travou) {   // os mísseis subiram: os zumbis da área param de medo até a chuva acabar (todos lá dentro são pegos)
    A.travou = zumbis.filter(z => z.estado !== 'morto' && !ehChefe(z) && Math.hypot(z.x - raf.x, z.y - raf.y) <= MISSIL.area + MISSIL.raio * 0.5);
    for (const z of A.travou) { z.naChuva = true; z.acao = null; }
  }
  while (A.saiu < MISSIL.n && A.t >= MISSIL.dispara + A.saiu / MISSIL.porVez * MISSIL.rajada) {   // 6 de uma vez (um por cano) pro céu, bem rápido
    tocarSom('explosao', 0.35, null, 1.7); tocarSom('vento', 0.8, null, 0.6); tremor = Math.max(tremor, 0.3); vibrar(60); A.tiro = A.t;
    for (let k = 0; k < MISSIL.porVez; k++, A.saiu++) misseis.subindo.push({ x: raf.x + (k % 3 - 1) * 0.16, y: raf.y + (k < 3 ? -0.08 : 0.08), z: MISSIL.altura + k * 0.05, t: 0 });   // os 6 canos: 2 fileiras de 3
  }
  while (A.prox < MISSIL.n && A.t >= primeiroCai() + A.prox * MISSIL.entre - MISSIL.aviso) {   // marca no chão e o míssil descendo
    const p = A.alvos[A.prox++]; misseis.caindo.push({ x: p.x, y: p.y, t: 0 });
  }
  if (A.t >= fimDosMisseis()) { for (const z of A.travou || []) z.naChuva = false; misseis.ativo = null; }
}
function explodirMissil(m) {
  explodirGranada({ x: m.x, y: m.y, semtex: true, ceu: true, marca: MISSIL.marca }, MISSIL.raio);
  for (let k = 0; k < 11; k++) { const a = Math.random() * Math.PI * 2, r = Math.sqrt(Math.random()) * MISSIL.raio * 0.3;   // a fumaça nasce no meio do fogo e sobe abrindo (11 por míssil: caindo 1 a cada 0,2 s dá a mesma fumaça na tela que a chuva de 24)
    misseis.fumacas.push({ x: m.x + Math.cos(a) * r, y: m.y + Math.sin(a) * r, z: 0.8 + Math.random() * 2, vz: 0.7 + Math.random() * 0.9, vx: Math.cos(a) * 0.25 + 0.15, vy: Math.sin(a) * 0.25,
      r: 0.5 + Math.random() * 0.7, t: -0.35 - Math.random() * 0.5, dura: MISSIL.fumaca * (0.7 + Math.random() * 0.5), cor: 175 + Math.floor(Math.random() * 45) }); }
}
// pose (jogo.js): 0-2 saca e aponta pro céu, 3 coice (a cada rajada), 4-5 abaixa; depois a gargalhada (6-7 de braços abertos, 8-9 com o braço esticado), alternando
function poseDosMisseis() {
  const A = misseis.ativo; if (!A || !FOL.especial2) return null;
  const fr = fimDaRajada() + 0.25;
  if (A.t < MISSIL.dispara) return ['especial2', A.t < 0.25 ? 0 : A.t < 0.5 ? 1 : 2];
  if (A.t < fr) return ['especial2', A.tiro != null && A.t - A.tiro < 0.1 ? 3 : 2];   // apontando pro céu; coice a cada rajada
  if (A.t < primeiroCai()) return ['especial2', A.t < fr + 0.25 ? 4 : 5];   // Carlos 29/12: só começa a rir quando o 1º míssil explode
  const r = A.t - primeiroCai(), par = Math.floor(r / 1.4) % 2 ? 8 : 6;
  return ['especial2', par + Math.floor(r / MISSIL.riso) % 2];
}
function desenharUmMissil(x, y, ang, m) {   // corpo cinza-oliva, ponta vermelha, aletas e o fogo atrás
  const L = 0.9 * m, W = 0.17 * m;
  ctx.save(); ctx.translate(x, y); ctx.rotate(ang);
  const g = ctx.createLinearGradient(0, L * 0.5, 0, L * 1.6); g.addColorStop(0, '#fff3b0'); g.addColorStop(0.3, '#ff9a2a'); g.addColorStop(1, 'rgba(255,80,20,0)');
  ctx.fillStyle = g; ctx.beginPath(); ctx.moveTo(-W * 0.4, L * 0.5); ctx.lineTo(0, L * (1.3 + Math.random() * 0.3)); ctx.lineTo(W * 0.4, L * 0.5); ctx.fill();
  ctx.fillStyle = '#3c3f33'; ctx.beginPath(); ctx.moveTo(-W, L * 0.5); ctx.lineTo(-W * 1.9, L * 0.62); ctx.lineTo(-W, L * 0.2); ctx.moveTo(W, L * 0.5); ctx.lineTo(W * 1.9, L * 0.62); ctx.lineTo(W, L * 0.2); ctx.fill();
  ctx.fillStyle = '#6d7259'; ctx.fillRect(-W / 2, -L * 0.3, W, L * 0.8);
  ctx.fillStyle = '#c9a43a'; ctx.fillRect(-W / 2, L * 0.05, W, L * 0.06);
  ctx.fillStyle = '#b8281e'; ctx.beginPath(); ctx.moveTo(-W / 2, -L * 0.3); ctx.quadraticCurveTo(0, -L * 0.62, W / 2, -L * 0.3); ctx.fill();
  ctx.restore();
}
function desenharMisseisChao() {   // no chão (jogo.js): o círculo vermelho de aviso onde o míssil vai cair
  const m = C.px_por_metro;
  for (const c of misseis.caindo) {
    const u = c.t / MISSIL.aviso; ctx.save();
    ctx.globalAlpha = 0.07 + 0.08 * u; ctx.fillStyle = '#ff2a1a'; caminhoDoCirculo(c.x, c.y, MISSIL.raio * u); ctx.fill();   // enche de leve até a hora de cair
    ctx.globalAlpha = 0.35 + 0.35 * (Math.sin(c.t * 30) * 0.5 + 0.5); ctx.strokeStyle = '#ff3a22'; ctx.lineWidth = 0.04 * m; caminhoDoCirculo(c.x, c.y, MISSIL.raio); ctx.stroke();
    ctx.globalAlpha = 0.8; ctx.lineWidth = 0.06 * m; caminhoDoCirculo(c.x, c.y, 0.5); ctx.stroke();   // o miolo: onde cai
    ctx.restore();
  }
}
const NUVENS = {};   // a bolinha de fumaça desenhada uma vez só por tom (a cada quadro só escala)
function nuvemDeFumaca(c) {
  c = c - c % 10; if (NUVENS[c]) return NUVENS[c];
  const cv = document.createElement('canvas'); cv.width = cv.height = 64; const g = cv.getContext('2d'), gr = g.createRadialGradient(32, 32, 0, 32, 32, 32);
  gr.addColorStop(0, `rgba(${c},${c - 4},${c - 8},1)`); gr.addColorStop(0.55, `rgba(${c},${c - 4},${c - 8},0.55)`); gr.addColorStop(1, `rgba(${c},${c - 4},${c - 8},0)`);
  g.fillStyle = gr; g.fillRect(0, 0, 64, 64); return (NUVENS[c] = cv);
}
function desenharMisseis() {   // por cima das figuras (jogo.js): subindo, descendo e a fumaça
  const m = C.px_por_metro;
  for (const s of misseis.subindo) { const [x, y] = telaDe(s.x, s.y, s.z); desenharUmMissil(x, y, 0, m); }
  for (const c of misseis.caindo) { const u = Math.max(0, (c.t - (MISSIL.aviso - MISSIL.cai)) / MISSIL.cai); if (u <= 0) continue; const [x, y] = telaDe(c.x, c.y, MISSIL.ceu * (1 - u)); desenharUmMissil(x, y, Math.PI, m); }
  for (const f of misseis.fumacas) {
    if (f.t < 0) continue; const u = f.t / f.dura, [x, y] = telaDe(f.x, f.y, f.z), r = f.r * (0.7 + u * 1.6) * m;
    ctx.globalAlpha = 0.6 * (1 - u * u) * Math.min(1, f.t * 3);   // fumaça macia, some aos poucos
    ctx.drawImage(nuvemDeFumaca(f.cor), x - r, y - r, r * 2, r * 2);
  }
  ctx.globalAlpha = 1;
}
