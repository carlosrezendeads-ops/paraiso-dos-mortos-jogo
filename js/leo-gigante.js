// Paraíso dos Mortos — ESPECIAL 2 DO LÉO, o BOMBADO (Carlos 28/12). Aplica uma seringa de anabolizante no braço, as veias saltam e ele CRESCE até o tamanho do chefão,
// monstruosamente musculoso. GIGANTE.dura s (igual a fúria), andando e correndo na velocidade da fúria. Cada toque no atacar faz o próximo golpe,
// alternando: CHUTE (joga longe, como a fúria), PALMA (os zumbis em volta explodem em sangue) e ARREMESSO (pega até 2, um em cada mão, e joga
// um depois do outro: voam alto, girando, numa curva de gravidade, até sumir da tela, e não voltam). Sem ninguém pra pegar, pula pro chute.
// Perto do CHEFÃO: socos e chute de sola de gigante (jab, direto, chute pra frente, gancho, marretada), cada um com 5x o dano do soco normal.
// Golpes mais rápidos que os normais (ritmo da fúria). Do começo ao fim ninguém atinge o Léo (jogo.js); crescendo e encolhendo, ele não anda.
// Folhas: leo-especial2 (0-3 seringa, 4 rugido de gigante, 5-8 andando, 9 parado), leo-especial2-transforma (10 poses crescendo, a última = bíceps duplo), leo-especial2-golpes (0-2 chute, 3-4 palma, 5-8 pega e joga, 9 parado),
// leo-especial2-socos (0-2 jab, 3-5 direto, 6-7 gancho, 8-9 marretada). Recorte: ferramentas/recortar_finalizacao.py leo-gigante|leo-golpes|leo-socos.
'use strict';

const GIGANTE = {
  dura: 8, tamanho: 2.25,   // s de gigante (Carlos 28/12: 8, igual o especial 1); x o tamanho do Léo: Carlos 28/12, do tamanho do chefão (era 3x; chefão = 300/272 x 2,145 = 2,37 Rafaéis; Léo 1,06)
  injecao: [[0, 0.35], [1, 0.4], [2, 0.45]],   // [quadro, s] da folha leo-especial2: tira a seringa, aplica, empurra
  transforma: 0.21,   // s de cada uma das 10 poses da transformação (folha leo-especial2-transforma, Carlos 28/12): cresce um pouco a cada pose
  encolhe: 1.6,        // s voltando ao normal (Carlos 28/12): as poses da transformação ao contrário, desinchando, soltando vapor
  passo: 0.7,          // m andados por quadro da caminhada (passo pesado)
  pisada: 0.3,         // tremor de cada pisada
  ritmo: () => ataqueZumbi() * ESP_CFG.leo.ritmo,   // golpes mais rápidos que os normais (Carlos 28/12), como na fúria
  chute: { passos: [[0, 0.12], [1, 0.16, 'bate'], [2, 0.12]], alcance: 3.4, frente: 0.2 },   // frente: cos do ângulo (cone largo, é um pé gigante)
  palma: { passos: [[3, 0.16], [4, 0.26, 'bate']], raio: 4.2,
           baixa: [[0, 0.14], [1, 0.1], [2, 0.2, 'bate'], [3, 0.12], [4, 0.08]] },   // Carlos 28/12: nos zumbis a palma é BAIXA, esmagando no chão (folha especial2-palma 0-4); a alta (5-9) é pro chefão
  pega:  { passos: [[5, 0.14, 'pega'], [6, 0.3], [7, 0.2, 'joga1'], [8, 0.22, 'joga2'], [9, 0.08]], alcance: 4.2, puxa: 0.14 },
  // contra o chefão (Carlos 28/12): jab, direto, CHUTE PRA FRENTE com a sola do pé (folha dos golpes), gancho, marretada; f = a folha
  socos: [{ passos: [[0, 0.06], [1, 0.12, 'bate'], [2, 0.06]] }, { passos: [[3, 0.08], [4, 0.13, 'bate'], [5, 0.06]] }, { passos: [[0, 0.1], [1, 0.16, 'bate'], [2, 0.1]], f: 'especial2-golpes' },
          { passos: [[6, 0.09], [7, 0.13, 'bate']] }, { passos: [[8, 0.14], [9, 0.18, 'bate']] }, { passos: [[5, 0.1], [6, 0.07], [7, 0.14, 'bate'], [8, 0.06], [9, 0.06]], f: 'especial2-palma' }],   // a última: palma alta (Carlos 28/12)
  chefe: { perto: 5, alcance: 3.6, vezes: 5 },   // m do chefão pra trocar pros socos; alcance do soco; x o soco normal (Carlos 28/12)
  voo: { vel: 13, sobe: 12, g: 9.8, gira: 11, abre: 0.22, dura: 3.2 },   // arremesso: m/s pra frente, m/s pra cima, gravidade, rad/s girando, rad entre os dois, s até sumir
};
const FOLHAS_GIGANTE = ['especial2', 'especial2-transforma', 'especial2-golpes', 'especial2-socos', 'especial2-palma'].flatMap(f => ['', '-costas', '-baixo', '-lado', '-cima'].map(s => f + s));   // especial.js baixa todas
const gig = { ativo: null, voando: [], ondas: [], poeira: [] };
const gigante = () => !!gig.ativo;
const gigTravado = () => !!gig.ativo && gig.ativo.fase !== 'gigante';   // crescendo / encolhendo: não anda nem ataca
const gigGolpeando = () => !!(gig.ativo && gig.ativo.golpe);

function comecarGigante() {
  gig.ativo = { fase: 'cresce', t: 0, golpe: null, ordem: 0, soco: 0, mao: raf.naMao, slot: raf.slotMao, mortos: 0 };
  raf.soco = null; raf.chute = null; raf.naMao = null; raf.slotMao = null; desenharMochila();
  tocarSom('soco', 0.6, null, 1.4);
}
const comecoDoCrescer = () => GIGANTE.injecao.reduce((s, [, d]) => s + d, 0);
const fimDaInjecao = () => comecoDoCrescer() + 10 * GIGANTE.transforma;
// tamanho agora (1 = normal): cresce aos pulsos (coração batendo), passa um pouco do ponto e assenta
function escalaGigante() {
  const A = gig.ativo; if (!A) return 1; const G = GIGANTE;
  if (A.fase === 'cresce') { const t0 = comecoDoCrescer(), u = Math.max(0, Math.min(1, (A.t - t0) / (fimDaInjecao() - t0)));
    if (u <= 0) return 1; const pulsos = u + 0.035 * Math.sin(u * Math.PI * 20) * (1 - u), passa = u > 0.9 ? 1 + 0.07 * Math.sin((u - 0.9) / 0.1 * Math.PI) : 1;   // incha aos trancos (coração batendo), passa um pouco do ponto e assenta
    return (1 + (G.tamanho - 1) * Math.min(1, pulsos)) * passa; }
  if (A.fase === 'encolhe') { const u = Math.min(1, A.t / G.encolhe); return 1 + (G.tamanho - 1) * (1 - u * u * (3 - 2 * u)); }
  return G.tamanho * (1 + 0.012 * Math.sin(performance.now() / 160));   // respirando
}

function golpeDoGigante() {   // jogo.js atacar: com o gigante ligado, o atacar é dele
  const A = gig.ativo; if (!A) return false;
  if (A.fase !== 'gigante' || A.golpe) return true;
  const chefe = zumbis.find(z => ehChefe(z) && z.estado !== 'morto' && Math.hypot(z.x - raf.x, z.y - raf.y) < GIGANTE.chefe.perto);
  if (chefe) { virarPro(chefe); const S = GIGANTE.socos[A.soco % GIGANTE.socos.length]; A.golpe = { tipo: 'soco', t: 0, passos: S.passos, folha: S.f || 'especial2-socos', alvo: chefe, feito: new Set() }; A.soco++; tocarSom('vento', 0.8, null, 0.7); return true; }
  let tipo = ['chute', 'palma', 'pega'][A.ordem % 3]; A.ordem++;
  if (tipo === 'pega' && !pegaveis().length) { tipo = 'chute'; A.ordem++; }   // ninguém pra pegar: chuta
  const perto = zumbiMaisPerto(tipo === 'chute' ? GIGANTE.chute.alcance : GIGANTE.pega.alcance); if (perto) virarPro(perto);
  A.golpe = { tipo, t: 0, passos: GIGANTE[tipo].passos, feito: new Set(), presos: [] };
  if (tipo === 'palma' && FOL['especial2-palma']) { A.golpe.passos = GIGANTE.palma.baixa; A.golpe.folha = 'especial2-palma'; }
  tocarSom('vento', 0.9, null, 0.6);
  return true;
}
const pegavel = z => vivoNoMapa(z) && apanhavel(z) && !usandoPoder(z) && !ehChefe(z) && !z.correndo && !voandoDoGolpe(z) && linhaLivre(raf.x, raf.y, z.x, z.y);
function pegaveis() { return zumbis.filter(z => pegavel(z) && Math.hypot(z.x - raf.x, z.y - raf.y) < GIGANTE.pega.alcance).sort((a, b) => Math.hypot(a.x - raf.x, a.y - raf.y) - Math.hypot(b.x - raf.x, b.y - raf.y)).slice(0, 2); }
// em que passo do golpe está: [quadro, marca, início do passo]
function passoDoGigante(G) { let ini = 0; for (const [q, d, m] of G.passos) { if (G.t < ini + d) return [q, m, ini]; ini += d; } return null; }

function atualizarGigante(dt) {
  for (let i = gig.voando.length - 1; i >= 0; i--) if (voarDoGigante(gig.voando[i], dt)) gig.voando.splice(i, 1);
  for (let i = gig.ondas.length - 1; i >= 0; i--) if ((gig.ondas[i].t += dt) > gig.ondas[i].dura) gig.ondas.splice(i, 1);
  for (let i = gig.poeira.length - 1; i >= 0; i--) { const p = gig.poeira[i]; p.t += dt; p.x += p.vx * dt; p.y += p.vy * dt; p.vx *= 0.94; p.vy *= 0.94; p.z += p.sobe * dt; if (p.t > p.vida) gig.poeira.splice(i, 1); }
  const A = gig.ativo; if (!A) return;
  if (raf.morto) return terminarGigante();
  A.t += dt; const G = GIGANTE;
  if (A.fase === 'cresce') {
    const t0 = comecoDoCrescer();
    if (A.t >= t0 && !A.veias) { A.veias = true; tocarSom('grito', 0.7, null, 0.55); }
    if (A.t >= t0) { tremor = Math.max(tremor, 0.25 + 0.35 * (A.t - t0)); if (Math.random() < dt * 14) poeirinha(raf.x, raf.y, 1.6, 1); }
    if (A.t >= fimDaInjecao() - 2 * GIGANTE.transforma && !A.rugiu) { A.rugiu = true; tocarSom('grito', 1, null, 0.45); tocarSom('explosao', 0.6, null, 0.6); tremor = Math.max(tremor, 1.1);
      gig.ondas.push({ x: raf.x, y: raf.y, t: 0, dura: 0.7, raio: 6, cor: '120,255,90' }); despedacar(raf.x, raf.y, 16, 0.2, [1.5, 4]); poeirinha(raf.x, raf.y, 3, 26);
      popups.push({ x: raf.x, y: raf.y, txt: 'BOMBADO!', t: -0.8, cor: ESP_CFG.cor.leo }); }
    if (A.t >= fimDaInjecao()) { A.fase = 'gigante'; A.t = 0; A.passoQ = -1; }
    return;
  }
  if (A.fase === 'encolhe') { if (Math.random() < dt * 18) vaporDoGigante(); if (A.t >= G.encolhe) acabarGigante(); return; }
  elEspecial2.style.setProperty('--p', Math.max(0, 1 - A.t / G.dura));   // relógio na borda do botão 2
  // pisadas: tremor e poeira a cada pé no chão
  const q = Math.floor((raf.dist || 0) / G.passo); if (raf.andando && q !== A.passoQ) { if (q % 2 === 0) { tremor = Math.max(tremor, G.pisada); poeirinha(raf.x, raf.y, 1.2, 5); tocarSom('chute', 0.35, null, 0.5); } A.passoQ = q; }
  if (A.golpe) atualizarGolpeGigante(A, dt);
  if (A.t >= G.dura && !A.golpe) { soltarPresos(A); A.fase = 'encolhe'; A.t = 0; tocarSom('vento', 0.8, null, 0.5); poeirinha(raf.x, raf.y, 2, 14); }
}
function atualizarGolpeGigante(A, dt) {
  const B = A.golpe; B.t += dt * GIGANTE.ritmo(); const p = passoDoGigante(B);
  for (const z of B.presos || []) if (!z.solto) { z.x = raf.x; z.y = raf.y; z.acao = null; z.estado = 'cacando'; }   // nas mãos: vai junto
  if (!p) { soltarPresos(A); A.golpe = null; return; }
  const [, marca] = p;
  if (!marca || B.feito.has(marca)) return; B.feito.add(marca);
  const [fx, fy] = frenteDoRafael();
  if (B.tipo === 'soco') {   // no chefão: 5x o soco normal (zumbis.js: semCombo = sem o 10x da fúria)
    const C = GIGANTE.chefe; golpearZumbis(fx, fy, B.alvo, { ...ARMAS.soco, alcance: C.alcance + 1, mult: C.vezes, semCombo: true });
    tremor = Math.max(tremor, 0.5); tocarSom('soco', 1, null, 0.6);
    return;
  }
  if (B.tipo === 'chute') {   // chute de gigante: todo zumbi na frente voa longe, igual a fúria
    const C = GIGANTE.chute; tocarSom('chute', 1, null, 0.55); tremor = Math.max(tremor, 0.55);
    for (const z of [...zumbis]) { if (!apanhavel(z) || z.levado || ehChefe(z)) continue; const dx = z.x - raf.x, dy = z.y - raf.y, d = Math.hypot(dx, dy);
      if (d < C.alcance && (dx * fx + dy * fy) / (d || 1) > C.frente && linhaLivre(raf.x, raf.y, z.x, z.y)) golpearZumbis(fx, fy, z, { ...ARMAS.soco, alcance: C.alcance + 1, som: null }); }
    return;
  }
  if (B.tipo === 'palma') {   // palma: estouro em volta, os zumbis explodem em sangue (igual o especial do Lucca)
    const P = GIGANTE.palma; tocarSom('explosao', 0.9, null, 1.25); tocarSom('soco', 1, null, 0.5); tremor = Math.max(tremor, 0.9);
    gig.ondas.push({ x: raf.x + fx * 0.8, y: raf.y + fy * 0.8, t: 0, dura: 0.45, raio: P.raio, cor: '255,240,200', alto: 2.6 * GIGANTE.tamanho * 0.55 });
    for (const z of [...zumbis]) { if (!apanhavel(z) || z.levado || ehChefe(z) || Math.hypot(z.x - raf.x, z.y - raf.y) > P.raio || !linhaLivre(raf.x, raf.y, z.x, z.y)) continue;
      const f0 = figuraZumbi(z); z.choque = null; z.acao = null; z.chao = null; marcarFonte(z, 'Especial'); creditarMorte(z); z.dano = 1; morrerZumbi(z); z.porta = null; explodirEmSangue(z, f0, 0); }
    return;
  }
  // pega: um em cada mão; joga o 1º, depois o 2º
  if (marca === 'pega') { B.presos = pegaveis(); for (const z of B.presos) { z.levado = true; z.acao = null; z.correndo = false; z.chao = null; z.choque = null; } if (B.presos.length) tocarSom('zdor', 1, B.presos[0]); }
  if (marca === 'joga1' || marca === 'joga2') { const z = B.presos[marca === 'joga1' ? 0 : 1]; if (z) arremessarDoGigante(A, z, marca === 'joga1' ? 1 : -1); }
}
// solta quem ainda estava na mão (acabou o tempo, morreu): cai ali na frente
function soltarPresos(A) { const B = A.golpe; if (!B || !B.presos) return; for (const z of B.presos) if (!z.solto) { z.solto = true; z.levado = false; const [fx, fy] = frenteDoRafael(); z.x = raf.x + fx; z.y = raf.y + fy; resolver(z, ZCFG.raio); } }
function arremessarDoGigante(A, z, lado) {
  const V = GIGANTE.voo, [fx, fy] = frenteDoRafael(), a = Math.atan2(fy, fx) + lado * V.abre, ux = Math.cos(a), uy = Math.sin(a);
  z.solto = true; const [mx, my] = maoNoMundo(lado);
  gig.voando.push({ z, t: 0, x: mx, y: my, h: 1.4 * GIGANTE.tamanho, ux, uy, vh: V.sobe, ang: 0, gira: V.gira * (Math.random() < 0.5 ? 1 : -1) });
  tocarSom('chute', 1, null, 0.45); tocarSom('zmorte', 0.9, z); tremor = Math.max(tremor, 0.4);
}
// onde fica a mão que segura (1 = a da frente, -1 = a de trás), no chão do mundo: um pouco pro lado de onde ele olha
function maoNoMundo(lado) { const [fx, fy] = frenteDoRafael(); return [raf.x + fx * 0.8 - fy * lado * 1.1, raf.y + fy * 0.8 + fx * lado * 1.1]; }
// o zumbi arremessado: sobe, faz a curva da gravidade, girando, e some longe (não volta)
function voarDoGigante(V, dt) {
  const G = GIGANTE.voo, z = V.z, vel = V.vel ?? G.vel; V.t += dt; V.x += V.ux * vel * dt; V.y += V.uy * vel * dt; V.vh -= G.g * dt; V.h += V.vh * dt; V.ang += V.gira * dt;   // vel/dura próprios: o gêiser do Rafael (rafael-geiser.js)
  if (V.t < (V.dura ?? G.dura)) return false;
  z.levado = false; z.x = V.x; z.y = V.y; z.dano = 1; marcarFonte(z, 'Especial'); creditarMorte(z); morrerZumbi(z); z.desintegrado = true; z.porta = null;
  return true;
}
function terminarGigante() { const A = gig.ativo; if (!A) return; soltarPresos(A); acabarGigante(); }
function acabarGigante() {
  const A = gig.ativo; gig.ativo = null; if (!A) return;
  if (A.mao && A.slot != null && inv[A.slot] === A.mao) porNaMao(A.slot); else { raf.naMao = null; raf.slotMao = null; }
  desenharMochila(); mostrarEspecial();
}
function zerarGigante() { if (gig.ativo) { soltarPresos(gig.ativo); gig.ativo = null; } for (const V of gig.voando) V.z.levado = false; gig.voando.length = 0; gig.ondas.length = 0; gig.poeira.length = 0; }
function vaporDoGigante() { const e = escalaGigante(), a = Math.random() * 6.283; gig.poeira.push({ x: raf.x + Math.cos(a) * 0.4 * e, y: raf.y + Math.sin(a) * 0.4 * e, z: 0.6 * e + Math.random() * 1.2 * e, vx: Math.cos(a) * 0.4, vy: Math.sin(a) * 0.4, sobe: 1.2, t: 0, vida: 1.1, tam: 0.3 + 0.15 * e, vapor: true }); }   // desinchando: vapor saindo do corpo
function poeirinha(x, y, r, n) { for (let i = 0; i < n; i++) { const a = Math.random() * 6.283, v = 0.6 + Math.random() * r; gig.poeira.push({ x: x + Math.cos(a) * 0.3, y: y + Math.sin(a) * 0.3, z: 0.1, vx: Math.cos(a) * v, vy: Math.sin(a) * v, sobe: 0.3 + Math.random() * 0.5, t: 0, vida: 0.8 + Math.random() * 0.7, tam: 0.35 + Math.random() * 0.5 }); } }

// pose do Léo (jogo.js): [folha, quadro]. A mesma pose desenhada nas 5 direções (Carlos 28/12; a esquerda é o espelho): raf.dir 0 de frente (NOME-baixo),
// 1 frente-direita (NOME), 2 de lado (NOME-lado), 3 costas-direita (NOME-costas), 4 de costas (NOME-cima); sem a folha da direção, a mais parecida
const LADOS_GIGANTE = [['-baixo', ''], [''], ['-lado', ''], ['-costas', ''], ['-cima', '-costas', '']];
function poseDoGigante() {
  const p = poseDoGiganteFrente(); if (!p) return p;
  for (const suf of LADOS_GIGANTE[raf.dir] || ['']) if (FOL[p[0] + suf]) return [p[0] + suf, p[1]];
  return p;
}
function poseDoGiganteFrente() {
  const A = gig.ativo; if (!A || !FOL.especial2) return null;
  if (A.fase === 'cresce') { let ini = 0; for (const [q, d] of GIGANTE.injecao) { if (A.t < ini + d) return ['especial2', q]; ini += d; }
    const q = Math.min(9, Math.floor((A.t - ini) / GIGANTE.transforma)); return FOL['especial2-transforma'] ? ['especial2-transforma', q] : ['especial2', q < 5 ? 3 : 4]; }
  if (A.fase === 'encolhe') return FOL['especial2-transforma'] ? ['especial2-transforma', Math.max(0, 9 - Math.floor(A.t / GIGANTE.encolhe * 10))] : ['especial2', 9];   // a transformação ao contrário
  if (A.golpe) { const p = passoDoGigante(A.golpe), f = A.golpe.folha || 'especial2-golpes'; if (p && FOL[f]) return [f, p[0]]; }
  if (raf.andando) return ['especial2', 5 + Math.floor((raf.dist || 0) / GIGANTE.passo) % 4];
  return ['especial2', 9];
}

// no chão (jogo.js, camada do chão): sombra grande e ondas de choque
function desenharGiganteChao() {
  const m = C.px_por_metro;
  for (const o of gig.ondas) { const u = o.t / o.dura, [x, y] = telaDe(o.x, o.y), r = o.raio * (0.25 + 0.75 * Math.sqrt(u)) * m;
    ctx.strokeStyle = `rgba(${o.cor},${0.7 * (1 - u)})`; ctx.lineWidth = (0.35 * (1 - u) + 0.05) * m; ctx.beginPath(); ctx.ellipse(x, y, r, r * 0.5, 0, 0, 7); ctx.stroke(); }
}
// por cima de tudo: aura verde crescendo, zumbis na mão e voando, poeira
function desenharGigante() {
  const m = C.px_por_metro, A = gig.ativo;
  for (const p of gig.poeira) { const [x, y] = telaDe(p.x, p.y, p.z), u = p.t / p.vida; ctx.fillStyle = p.vapor ? `rgba(235,240,235,${0.4 * (1 - u)})` : `rgba(150,140,125,${0.45 * (1 - u)})`; ctx.beginPath(); ctx.arc(x, y, p.tam * (0.6 + u) * m, 0, 7); ctx.fill(); }
  if (A && A.fase === 'cresce') for (const f of FOLHAS_GIGANTE.filter(f => !f.includes('transforma'))) if (FOL[f] && FOL[f].img && !A['aquecida-' + f]) {   // prepara (sobe pra placa de vídeo) as folhas dos golpes durante a transformação: o 1º golpe não engasga
    A['aquecida-' + f] = true; ctx.globalAlpha = 0.01; ctx.drawImage(FOL[f].img, 0, 0, 2, 2, 0, 0, 1, 1); ctx.globalAlpha = 1; }
  if (A && A.fase === 'cresce' && A.t >= comecoDoCrescer() - 0.3) {   // o efeito de crescer: brilho verde pulsando como coração, faíscas de energia subindo
    const T = A.t, e = escalaGigante(), [x, y] = telaDe(raf.x, raf.y), h = 1.9 * e * m, puls = 0.5 + 0.5 * Math.sin(T * 22);
    ctx.save(); ctx.globalCompositeOperation = 'lighter';
    const g = ctx.createRadialGradient(x, y - h * 0.5, 0, x, y - h * 0.5, h * 0.9); g.addColorStop(0, `rgba(140,255,90,${0.1 + 0.12 * puls})`); g.addColorStop(0.6, `rgba(60,220,60,${0.08 + 0.08 * puls})`); g.addColorStop(1, 'rgba(40,200,40,0)');
    ctx.fillStyle = g; ctx.beginPath(); ctx.ellipse(x, y - h * 0.5, h * 0.62, h * 0.9, 0, 0, 7); ctx.fill();
    for (let i = 0; i < 14; i++) { const a = i * 2.4 + T * 4, sx = x + Math.cos(a) * h * 0.35 * (0.5 + (i % 3) / 3), sy = y - ((T * 1.6 + i / 14) % 1) * h * 1.1;
      ctx.fillStyle = `rgba(170,255,120,${0.5 + 0.4 * puls})`; ctx.fillRect(sx - 0.04 * m, sy - 0.12 * m, 0.08 * m, 0.24 * m); }
    ctx.restore();
  }
  // zumbis na mão: pendurados pelo pescoço, balançando
  const B = A && A.golpe; if (B && B.presos && raf.tela) B.presos.forEach((z, i) => { if (z.solto) return; const [mx, my] = maoNaTela(i === 0 ? 1 : -1); desenharZumbiSolto(z, mx, my, Math.sin(performance.now() / 90 + i) * 0.25, 'pendurado'); });
  for (const V of gig.voando) { const [sx, sy] = telaDe(V.x, V.y), [, ty] = telaDe(V.x, V.y, V.h);
    ctx.fillStyle = 'rgba(0,0,0,.25)'; ctx.beginPath(); ctx.ellipse(sx, sy, 0.5 * m, 0.2 * m, 0, 0, 7); ctx.fill(); desenharZumbiSolto(V.z, sx, ty, V.ang, 'meio'); }
}
// a mão do desenho na tela (folha: spr.maos[quadro] = [[px da mão da frente], [px da de trás]]; sem medida: acima dos ombros)
function maoNaTela(lado) {
  const S = FOL[raf.folhaReal], T = raf.tela, M = S && S.spr.maos && S.spr.maos[raf.quadro];
  const [px, py] = M ? M[lado > 0 ? 0 : 1] : [S ? S.spr.pe[0] + lado * 60 : 0, S ? S.spr.pe[1] - 250 : 0];
  return [T.fx + (px - S.spr.pe[0]) * T.k * (T.esp ? -1 : 1), T.fy + (py - S.spr.pe[1]) * T.k];
}
// o zumbi fora do chão: 'pendurado' = a cabeça na mão (x, y); 'meio' = girando em volta do meio do corpo
function desenharZumbiSolto(z, x, y, ang, como) {
  const T = ZTIPOS[z.tipo], F = ZFOL[T.apanha] && ZFOL[T.apanha].img ? ZFOL[T.apanha] : ZFOL[T.anda]; if (!F || !F.img) return;
  const Z = F.spr, q = Z.quadro, k = CFG.alturaRafael * -EZ[1] / SPR_ANDA.altura_parado * (T.escala || 1) * (Z.escala || 1);
  ctx.save(); ctx.translate(x, y); ctx.rotate(ang); if (z.espelho) ctx.scale(-1, 1);
  ctx.drawImage(F.img, 0, 0, q[0], q[1], -Z.pe[0] * k, -(como === 'meio' ? Z.pe[1] * 0.55 : Z.pe[1] * 0.12) * k, q[0] * k, q[1] * k); ctx.restore();
}
