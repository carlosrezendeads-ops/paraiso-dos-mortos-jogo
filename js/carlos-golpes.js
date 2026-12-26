// Paraíso dos Mortos — COMBO e SEMTEX do Carlos (Carlos 25/12). A finalização do especial dele fica em carlos.js.
// COMBO "MIRA FINA": 3 mortes rápidas (cada uma até MIRA3.janela s da anterior) = ele saca a pistola e atira bem rápido em até 3 zumbis
// mais perto (até MIRA3.alcance m, sem parede no meio), MIRA3.tiros tiros em cada um; no último a CABEÇA EXPLODE. O zumbi fica MIRA3.emPe s
// em pé sem cabeça (folha zumbi-TIPO-decapitado, jorrando sangue) e cai sem cabeça. Ninguém perto na 3ª morte: cancela e recomeça a conta.
// Não conta no especial nem na finalização; o chefão não entra (o Roberto também perde a cabeça e morre).
// SEMTEX (igual a voadora do Léo, leo.js): correndo, segura o atacar 1,5 s e solta = joga uma bomba grudenta no zumbi mais perto
// (até SEMTEX.mira m; sem ninguém, cai SEMTEX.longe m na frente). Gruda nele e vai junto; pisca 3 vezes (0,8 s cada) e explode num raio
// de SEMTEX.raio m (granada.js explodirGranada: quem está dentro vira esqueleto; o chefão leva dano). Não machuca o Carlos.
// Usa raf, zumbis, ZTIPOS, ZFOL, ARMAS, telaDe, ctx, C, tocarSom (jogo.js, zumbis.js, armas.js, granada.js, poderes.js).
'use strict';

const MIRA3 = { mortes: 3, janela: 3, alcance: 10, quantos: 3, tiros: 3, entre: 0.09, troca: 0.14, emPe: 2, cai: 0.8, espera: 0.8 };   // entre: s entre os tiros; troca: s mudando de zumbi; cai: s caindo depois dos 2 s
const carlosCombo = { n: 0, ultima: -99, relogio: 0, pronto: null, ativo: null, cabecas: [] };
const ARMA_MIRA3 = { ...ARMAS.pistola, nome: 'mira fina', tempo: MIRA3.entre * 1.5, pose: 'atirando' };
const alturaCabeca = z => (ZTIPOS[z.tipo].escala || 1) * (z.tipo === 'bebe' ? 0.32 : z.tipo === 'arrasta' ? 0.55 : 1.6);
function carlosMatou(z) {   // poderes.js morrerZumbi: toda morte enquanto joga de Carlos
  const C3 = carlosCombo;
  if (personagem !== 'carlos' || z.decap || z.doCombo || C3.ativo || C3.pronto !== null || esp.ativo || carlosFim.ativo) return;
  if (C3.relogio - C3.ultima > MIRA3.janela) C3.n = 0;
  C3.ultima = C3.relogio;
  if (++C3.n >= MIRA3.mortes) { C3.n = 0; C3.pronto = C3.relogio; }
}
function alvosDaMira() {   // até 3 zumbis mais perto, sem parede no meio (o chefão não)
  return zumbis.filter(z => apanhavel(z) && !ehChefe(z) && !usandoPoder(z) && Math.hypot(z.x - raf.x, z.y - raf.y) < MIRA3.alcance && linhaLivre(raf.x, raf.y, z.x, z.y))
    .sort((a, b) => Math.hypot(a.x - raf.x, a.y - raf.y) - Math.hypot(b.x - raf.x, b.y - raf.y)).slice(0, MIRA3.quantos);
}
function atualizarCarlosGolpes(dt) {
  const C3 = carlosCombo; C3.relogio += dt;
  for (let i = C3.cabecas.length - 1; i >= 0; i--) if ((C3.cabecas[i].t += dt) > 0.9) C3.cabecas.splice(i, 1);
  for (const z of zumbis) if (z.decap && z.estado !== 'morto' && (z.decap.t += dt) >= MIRA3.emPe && z.decap.cabeca) cairSemCabeca(z);
  if (C3.pronto !== null) {
    if (personagem !== 'carlos' || raf.morto || carlosFim.ativo || raf.tonto > 0 || C3.relogio - C3.pronto > MIRA3.espera) C3.pronto = null;
    else if (!raf.soco && !raf.chute) {
      C3.pronto = null; const alvos = alvosDaMira();   // ninguém perto: cancela (a conta já recomeçou)
      if (alvos.length) { C3.ativo = { alvos, i: 0, k: 0, prox: 0 }; popups.push({ x: raf.x, y: raf.y, txt: 'MIRA FINA!', t: -0.4, cor: '#ffd25a' }); }
    }
  }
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
  Object.assign(carlosCombo, { n: 0, pronto: null, ativo: null }); carlosCombo.cabecas.length = 0; semtex.bombas.length = 0;
  if (personagem === 'carlos') pedirSemtex();
}
