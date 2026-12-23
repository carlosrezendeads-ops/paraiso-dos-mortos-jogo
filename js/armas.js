// Paraíso dos Mortos — VIDA ÚTIL DAS ARMAS (Carlos 09/12): vale pra toda arma que tiver 'usos' em ARMAS (zumbis.js).
// Cada golpe gasta 1 (no ar ou no zumbi). Barrinha no quadradinho do inventário: verde, vermelha dos 20% pra baixo.
// Acabou: no fim do golpe a arma some da mão e do inventário e fica quebrada no chão (cano: assets/objetos/cano-quebrado).
// PISTOLA (Carlos 09/12): não tem vida útil, tem MUNIÇÃO que acaba. Com ela na mão aparece a munição e quantas balas sobram (perto do botão de atacar).
// Usa raf, inv, ARMAS, desenharMochila, telaDe, ctx, C, popups, tocarSom, solidos, zumbis, golpearZumbis (jogo.js / zumbis.js).
'use strict';

const USO = { vermelho: 0.2 };   // parte da vida útil em que a barrinha fica vermelha
const usoArma = {};              // golpes que ainda restam de cada arma do inventário (só tem uma de cada)
for (const n in ARMAS) if (ARMAS[n].usos) usoArma[n] = ARMAS[n].usos;   // (a passiva do personagem muda isso: aplicarPassivas, passivas.js)
const quebradas = [];            // armas quebradas no chão: { x, y, arma, quebrada: true }
const FOLQ = {};                 // desenho de cada arma quebrada: { spr, img }
const carregarQuebradas = () => Promise.all(Object.keys(usoArma).map(async n => {
  try { const [spr, img] = await Promise.all([buscar(`assets/objetos/${n}-quebrado.json`, 'json'), carregar(`assets/objetos/${n}-quebrado.${EXT_DESENHO}`)]); FOLQ[n] = { spr, img }; } catch (e) {}
}));
const novaArma = n => {   // achou uma arma: vem inteira (e a pistola, com as balas dela)
  if (ARMAS[n] && ARMAS[n].usos && !armaSolta(n)) usoArma[n] = usosDe(n);   // arma solta: a vida útil vai no quadradinho dela (pegarItem)
  if (ARMAS[n] && ARMAS[n].chama) { balas[n] = ARMAS[n].municao; mostrarMunicao(); desenharMochila(); popups.push({ x: raf.x, y: raf.y, txt: 'gás cheio!', t: -0.4, cor: '#7dff6a' }); }   // lança-chamas: pegar outro só enche o tanque (30 s)
  else if (ARMAS[n] && ARMAS[n].municao) { balas[n] += quantosAoPegar(ARMAS[n].municao); mostrarMunicao(); }
  if (ARMAS[n] && ARMAS[n].quantidade) { if (ARMAS[n].torre) metralhadoras += ARMAS[n].quantidade; else if (ARMAS[n].barreira) barreiras += ARMAS[n].quantidade; else granadas += quantosAoPegar(ARMAS[n].quantidade); mostrarMunicao(); }   // granada (granada.js), barricada (barricada.js)
};

// barrinha do quadradinho (HTML), só pra arma que gasta
function barraUso(item, i) {
  if (!item || !ARMAS[item] || !ARMAS[item].usos && !ARMAS[item].chama) return '';
  const p = ARMAS[item].chama ? Math.min(1, Math.max(0, balas[item]) / ARMAS[item].municao) : Math.min(1, Math.max(0, i != null && !(raf.slotMao === i && raf.naMao === item) ? usoSlot[i] : usoArma[item]) / usosDe(item));   // lança-chamas: o gás (Carlos 16/12)
  return `<i class="uso${p <= USO.vermelho ? ' baixo' : ''}" style="width:${(p * 80).toFixed(1)}%"></i>`;
}
// um golpe com a arma n: gasta 1; se acabou, marca o golpe pra quebrar a arma quando terminar
function gastarArma(n, golpe) {
  if (!ARMAS[n] || !ARMAS[n].usos) return;
  usoArma[n]--; if (raf.slotMao != null && inv[raf.slotMao] === n) usoSlot[raf.slotMao] = usoArma[n]; desenharMochila();
  if (usoArma[n] <= 0) golpe.quebra = n;
}
function quebrarArma(n) {
  const i = raf.naMao === n && raf.slotMao != null && inv[raf.slotMao] === n ? raf.slotMao : inv.indexOf(n); if (i >= 0) { inv[i] = null; usoSlot[i] = 0; }
  if (raf.naMao === n) { raf.naMao = null; raf.slotMao = null; }
  quebradas.push({ x: raf.x, y: raf.y, arma: n, quebrada: true, ang: Math.random() < 0.5 });
  popups.push({ x: raf.x, y: raf.y, txt: `o ${n} quebrou!`, t: -0.4, cor: '#ff8a6a' });
  tocarSom(ARMAS[n].som, 1, null, 0.7); desenharMochila();
}
function desenharQuebrada(q) {
  const F = FOLQ[q.arma] || FOLQ[ARMAS[q.arma].como]; if (!F) return;
  const S = F.spr, k = S.largura * C.px_por_metro / S.quadro[0], [x, y] = telaDe(q.x, q.y);
  ctx.drawImage(F.img, x - S.pe[0] * k, y - S.pe[1] * k, S.quadro[0] * k, S.quadro[1] * k);
}

// ---------- COMER (Carlos 12/12) ----------
// Sanduíche na mão: o botão de atacar vira COMER. Parado, em pé (agachado levanta). 3 mordidas rápidas, uma pose de 0,3 s cada, com o som de mordida
// (igual pra todos os personagens, sons.js); cada mordida cura 1/3 dos 25%. O sanduíche some da mochila na 1ª mordida. Levou pancada: para.
function comer() {
  if (raf.comendo || raf.soco || raf.chute || raf.morto || raf.martelo) return;
  if (raf.vida >= CFG.vida - 0.01) return popups.push({ x: raf.x, y: raf.y, txt: 'vida cheia', t: 0, cor: '#ffe28a' });
  if (raf.agachado) alternarAgachar();
  raf.comendo = { t: 0, mordidas: 0 };
}
const QUADROS_COMER = [1, 2, 3];   // levando à boca, mordendo, mastigando (colunas da folha 'comendo')
function atualizarComer(dt) {
  const C0 = raf.comendo, A = ARMAS.sanduiche; C0.t += dt;
  while (C0.mordidas < A.mordidas && C0.t >= C0.mordidas * A.tempoPose) {   // começou a pose: morde, cura e faz barulho
    if (C0.mordidas++ === 0) { if (pilha.sanduiche > 1) pilha.sanduiche--; else { const i = inv.indexOf('sanduiche'); if (i >= 0) inv[i] = null; delete pilha.sanduiche; } if (!inv.includes('sanduiche')) raf.naMao = null; desenharMochila(); }
    raf.vida = Math.min(CFG.vida, raf.vida + CFG.vida * A.cura / A.mordidas); somDeMordida();
    popups.push({ x: raf.x, y: raf.y, txt: '+' + Math.round(A.cura * 100 / A.mordidas) + '% VIDA', t: 0, cor: '#7dff8a' });
  }
  if (C0.t >= A.tempo) { raf.comendo = null; raf.guarda = 0; desenharMochila(); }
}

// ---------- PISTOLA ----------
const TIRO = { clarao: 0.06, altura: 1.3, alturaAgachado: 0.85, frente: 0.6, passo: 0.25 };   // s do fogo; m: altura e distância do cano da arma; m entre as conferidas da linha de tiro
const QTIRO = { pronto: 0, mira: 1, coice: 2, volta: 3 };   // colunas da folha 'atirando'
let clarao = 0, coiceT = 0;
// MUNIÇÃO SEPARADA POR ARMA (Carlos 16/12): pistola, calibre 12 e metralhadora, cada uma com o seu ícone e nome
const balas = { pistola: 0, calibre12: 0, metralhadora: 0, lanca: 0 };   // lanca = gás, em segundos de fogo (lancachamas.js)
const MUNICAO = { pistola: { item: 'municao', nome: 'munição de pistola', caixa: 30 }, calibre12: { item: 'municao-12', nome: 'munição de 12', caixa: 8 },
  metralhadora: { item: 'municao-metralhadora', nome: 'munição de metralhadora', caixa: 50 }, lanca: { item: 'combustivel', nome: 'gás', caixa: 30 } };   // lança-chamas: gás contado em segundos de fogo   // item = ícone (assets/ui) e nome na caixa; caixa = quantas vêm numa caixa (metralhadora: assumido)
const armaDaMunicao = it => Object.keys(MUNICAO).find(a => MUNICAO[a].item === it || MUNICAO[a].item === it.replace(/\d+$/, ''));   // 'municao-12' ou 'municao-metralhadora100'
function ganharBalas(arma, n, x = raf.x, y = raf.y) {
  if (ARMAS[arma] && ARMAS[arma].chama) { balas[arma] = ARMAS[arma].municao; mostrarMunicao(); desenharMochila(); return popups.push({ x, y, txt: 'gás cheio!', t: 0, cor: '#7dff6a' }); }   // lança-chamas: recarregar = encher o tanque
  balas[arma] += n; mostrarMunicao(); popups.push({ x, y, txt: `+${n} ${MUNICAO[arma].nome}`, t: 0, cor: '#7dff6a' });
}
// quanto o corpo anda pra trás (m) no coice: vai e volta suave nos primeiros 0,4 s do tiro
const coiceAgora = () => { if (coiceT <= 0) return 0; coiceT -= 1 / 60; const A = armaNaMao(); return (A.coice || 0) * Math.sin(Math.max(0, coiceT) / (A.tempo * 0.5) * Math.PI); };
const elMunicao = document.getElementById('municao');
function mostrarMunicao() {
  const A = armaNaMao(), gr = A.granada || A.barreira || A.torre, n = A.granada ? granadas : A.barreira ? barreiras : A.torre ? metralhadoras : Math.ceil(balas[A.nome] || 0), ic = IC[A.granada ? 'granada' : A.barreira ? 'barricada' : A.torre ? 'metralhadora' : (MUNICAO[A.nome] || MUNICAO.pistola).item];   // granada/barricada na mão: quantas sobram
  elMunicao.hidden = !A.tiro && !gr || !!A.chama || !!A.infinito;   // laser: sem contador   // lança-chamas: o gás é a barrinha do quadradinho (Carlos 16/12)
  elMunicao.querySelector('span').textContent = n; elMunicao.classList.toggle('acabou', n <= 0);
  const im = elMunicao.querySelector('img'); if (ic && im.src !== ic) im.src = ic;
}
// a bala passa daqui até ali sem bater em parede? (só as caixas: prédios, muros; poste e árvore fina não seguram)
function linhaLivre(x0, y0, x1, y1) {
  const d = Math.hypot(x1 - x0, y1 - y0), n = Math.ceil(d / TIRO.passo);
  const dentro = (c, x, y) => x > c[0] && x < c[1] && y > c[2] && y < c[3];
  for (const s of solidos) {
    const c = s.caixa; if (!c || s.baixo || dentro(c, x0, y0) || dentro(c, x1, y1)) continue;   // Carlos 18/12: zumbi arrancando a tábua fica na área de fora (caixa sólida): dá pra bater e atirar nele
    if (Math.max(x0, x1) < c[0] || Math.min(x0, x1) > c[1] || Math.max(y0, y1) < c[2] || Math.min(y0, y1) > c[3]) continue;
    for (let i = 1; i < n; i++) if (dentro(c, x0 + (x1 - x0) * i / n, y0 + (y1 - y0) * i / n)) return false;
  }
  return true;
}
// mira sozinha: o zumbi acordado mais perto que dá pra ver, até o alcance
function alvoDoTiro(alcance) {
  let alvo = null, melhor = alcance;
  for (const z of zumbis) {
    if (!apanhavel(z)) continue;
    const d = Math.hypot(z.x - raf.x, z.y - raf.y);
    if (d < melhor && linhaLivre(raf.x, raf.y, z.x, z.y)) { melhor = d; alvo = z; }
  }
  return alvo;
}
function atirar(A) {
  if (A.laser && !gastarBateria()) { raf.soco = { t: 0, arma: A, alvo: null }; return; }   // laser do Lucca: não gasta bala, gasta a bateria do reator (lucca.js)
  const tem = A.infinito || balas[A.nome] > 0;
  const z = tem ? alvoDoTiro(A.alcance) : null; virarPro(z);
  raf.soco = { t: 0, arma: A, alvo: z };
  if (!tem) return semMunicao(A);
  if (!A.infinito) { balas[A.nome]--; mostrarMunicao(); } clarao = TIRO.clarao; contarTiro(A);
  if (A.coice) coiceT = A.tempo * 0.5;
  if (A.laser) { const [bx, by, bz] = bocaDaArma(A); luccaRaio(bx, by, bz, z, false, false, z && (() => { if (z.estado !== 'morto') golpearZumbis(0, 0, z, A); })); }   // a barra azul (lucca.js): o golpe é quando ela chega
  if (A.laser) somBlaster(); else tocarSom(A.uso, A.volume || 1, null, A.tom || (A.coice ? 0.75 : 1)); fazerBarulho(raf.x, raf.y, ZCFG.barulho.tiro * (passiva().barulho || 1));   // tiro acorda e chama os zumbis de longe
  if (z && !A.laser) golpearZumbis(0, 0, z, A);
}
function semMunicao(A) { tocarSom('vazio', 0.8); popups.push({ x: raf.x, y: raf.y, txt: `sem ${MUNICAO[A.nome].nome}`, t: -0.4, cor: '#ff8a6a' }); }
// CALIBRE 12 (Carlos 14/12): solta o botão da mira = atira em leque; acerta todo zumbi dentro do funil (golpesDiv pela metade longe)
const chumbos = [];   // bolinhas voando: {x, y, z, vx, vy, t, vida}
function atirarLeque(A, fx, fy) {
  if (raf.soco) return;
  [raf.dir, raf.espelho] = direcaoDoMundo(fx, fy); raf.soco = { t: 0, arma: A, alvo: null };
  if (balas[A.nome] <= 0) return semMunicao(A);
  balas[A.nome]--; mostrarMunicao(); contarTiro(A); clarao = TIRO.clarao * 1.6; coiceT = A.tempo * 0.5; tremor = Math.max(tremor, 0.18);
  tocarSom(A.uso, 1, null, 0.75); fazerBarulho(raf.x, raf.y, ZCFG.barulho.tiro * (passiva().barulho || 1));
  const [bx, by, bz] = bocaDaArma(A), meio = Math.atan2(fy, fx), abre = A.leque * Math.PI / 360;
  for (let i = 0; i < A.chumbos; i++) {
    const a = meio + (Math.random() * 2 - 1) * abre * (0.35 + 0.65 * Math.random()), v = sorteio(26, 38);
    chumbos.push({ x: bx, y: by, z: bz * sorteio(0.85, 1.05), vx: Math.cos(a) * v, vy: Math.sin(a) * v, t: 0, vida: sorteio(0.6, 1) * A.alcance / v });
  }
  const cos = Math.cos(abre);
  for (const z of [...zumbis]) {
    if (!apanhavel(z)) continue;
    const dx = z.x - raf.x, dy = z.y - raf.y, d = Math.hypot(dx, dy);
    if (d > A.alcance || (d > 0.3 && (dx * fx + dy * fy) / d < cos) || !linhaLivre(raf.x, raf.y, z.x, z.y)) continue;
    golpearZumbis(0, 0, z, { ...A, mult: danoTiro12(A, d) });
  }
}
// 12 de verdade: colado no zumbi 1,5x; até 'cheio' m 1 (comum morre com 1 tiro); depois os chumbos se espalham e cai até 0,3 no fim do alcance
// Carlos 14/12: à queima-roupa (até 1,2 m) muito forte (3x); cai até o normal em A.cheio m; longe quase nada (15% no fim do alcance)
const danoTiro12 = (A, d) => d <= 1.2 ? 3 : d <= A.cheio ? 1 + 2 * (A.cheio - d) / (A.cheio - 1.2) : Math.max(0.15, 1 - 0.85 * (d - A.cheio) / (A.alcance - A.cheio));
// de onde sai o fogo (mundo): a boca da arma na mão
function bocaDaArma(A = armaNaMao()) {
  const B = A.boca || { frente: TIRO.frente, altura: TIRO.altura, agachado: TIRO.alturaAgachado }, [fx, fy] = frenteDoRafael();
  return [raf.x + fx * B.frente, raf.y + fy * B.frente, raf.agachado ? B.agachado : B.altura];
}
// funil da mira no chão (antes das figuras): de 'leque' graus, até o alcance; pontinhos andando pra fora
// mira da 12 (Carlos 14/12): só 2 linhas curtas verdes nos lados do leque (80°), pra saber pra onde vai o tiro
function desenharFunil() {
  if (!mira || !mira.leque || mira.fx === undefined) return;
  const A = armaNaMao(), ppm = C.px_por_metro, meio = Math.atan2(mira.fy, mira.fx), abre = A.leque * Math.PI / 360;
  const ponto = (a, r) => telaDe(raf.x + Math.cos(a) * r, raf.y + Math.sin(a) * r);
  ctx.save(); ctx.lineCap = 'round';
  for (const lado of [-1, 1]) {
    const [x0, y0] = ponto(meio + lado * abre, 0.45), [x1, y1] = ponto(meio + lado * abre, A.linha), g = ctx.createLinearGradient(x0, y0, x1, y1);
    g.addColorStop(0, '#5dff4a'); g.addColorStop(0.75, '#5dff4acc'); g.addColorStop(1, '#5dff4a00');   // verde chamativo (Carlos 14/12)
    ctx.strokeStyle = '#000a'; ctx.lineWidth = 0.09 * ppm; ctx.globalAlpha = 0.35; ctx.beginPath(); ctx.moveTo(x0, y0); ctx.lineTo(x1, y1); ctx.stroke();
    ctx.globalAlpha = 1; ctx.strokeStyle = g; ctx.lineWidth = 0.055 * ppm; ctx.shadowColor = '#5dff4a'; ctx.shadowBlur = 0.12 * ppm; ctx.beginPath(); ctx.moveTo(x0, y0); ctx.lineTo(x1, y1); ctx.stroke();
  }
  ctx.restore();
}
// quadro da folha durante o tiro (p = 0 a 1): coice, volta, mira
const quadroDoTiro = p => p < 0.35 ? QTIRO.coice : p < 0.65 ? QTIRO.volta : QTIRO.mira;
// fogo na boca da arma, por um instante (Carlos 14/12: o da 12 parecia falso): labareda comprida na direção do tiro + raios + miolo branco,
// fumaça que fica e sobe, e os chumbos riscando o ar
const fumacasTiro = [];
function desenharClarao() {
  const dt = 1 / 60, ppm = C.px_por_metro;
  for (let i = chumbos.length - 1; i >= 0; i--) {
    const c = chumbos[i]; c.t += dt; if (c.t > c.vida) { chumbos.splice(i, 1); continue; }
    const [x0, y0] = telaDe(c.x, c.y, c.z); c.x += c.vx * dt; c.y += c.vy * dt; c.z = Math.max(0.05, c.z - 1.2 * dt);
    const [x1, y1] = telaDe(c.x, c.y, c.z), u = c.t / c.vida;
    ctx.globalAlpha = 0.9 * (1 - u * 0.6); ctx.strokeStyle = '#ffe9a0'; ctx.lineWidth = 0.035 * ppm; ctx.beginPath(); ctx.moveTo(x0, y0); ctx.lineTo(x1, y1); ctx.stroke();
    ctx.fillStyle = '#fff6d0'; ctx.beginPath(); ctx.arc(x1, y1, 0.03 * ppm, 0, Math.PI * 2); ctx.fill();
  }
  for (let i = fumacasTiro.length - 1; i >= 0; i--) {
    const f = fumacasTiro[i]; f.t += dt; if (f.t > f.vida) { fumacasTiro.splice(i, 1); continue; }
    const u = f.t / f.vida, [x, y] = telaDe(f.x + f.vx * f.t, f.y + f.vy * f.t, f.z + 0.5 * f.t), r = (0.12 + 0.35 * u) * ppm;
    ctx.globalAlpha = 0.35 * (1 - u); ctx.fillStyle = '#c9c4bb'; ctx.beginPath(); ctx.arc(x, y, r, 0, Math.PI * 2); ctx.fill();
  }
  ctx.globalAlpha = 1;
  fogoDaBoca(); claroesDosAmigos();   // o meu e o dos amigos (juntos.js)
}
function fogoDaBoca(prop) {   // prop = propulsor do Lucca de um amigo (juntos.js); o meu vem de propulsorDoLucca
  const dt = 1 / 60, ppm = C.px_por_metro;
  if (clarao <= 0) return;
  const A = armaNaMao(), grande = !!A.leque, [bx, by, bz] = bocaDaArma(A), [fx, fy] = frenteDoRafael(); let [x, y] = telaDe(bx, by, bz);
  const azul = !!A.laser, kz = azul ? (esp.ativo && esp.ativo.quem === 'lucca' ? ESP_CFG.lucca.fogo : 1) : 1;   // laser do Lucca: fogo azul; no especial maior e mais comprido (Carlos 22/12)
  if (!azul && clarao >= TIRO.clarao * (grande ? 1.6 : 1) - dt / 2) for (let i = 0; i < (grande ? 5 : 2); i++) fumacasTiro.push({ x: bx, y: by, z: bz, vx: fx * sorteio(0.3, 1.2) + sorteio(-0.3, 0.3), vy: fy * sorteio(0.3, 1.2) + sorteio(-0.3, 0.3), t: 0, vida: sorteio(0.5, 0.9) });
  clarao -= dt;
  let [px, py] = telaDe(bx + fx, by + fy, bz), ang = Math.atan2(py - y, px - x);
  const B = azul && (prop !== undefined ? prop : propulsorDoLucca());   // Carlos 22/12: o clarão do laser nasce COLADO na ponta do propulsor, na linha dele (o raio sai daí)
  if (B) { [x, y] = B.ponta; ang = B.a; }
  const L = (grande ? 0.95 : 0.5) * kz * ppm * sorteio(0.85, 1.15), W = (grande ? 0.32 : 0.18) * kz * ppm;
  ctx.save(); ctx.translate(x, y); ctx.rotate(ang); ctx.globalCompositeOperation = 'lighter';
  const g = ctx.createRadialGradient(0, 0, 0, 0, 0, L);
  if (azul && kz > 1) { g.addColorStop(0, '#fff6e0'); g.addColorStop(0.25, '#ffa030ee'); g.addColorStop(0.6, '#ff5a0a99'); g.addColorStop(1, '#ff300000'); }   // especial do Lucca: fogo laranja (Carlos 22/12)
  else if (azul) { g.addColorStop(0, '#f2ffff'); g.addColorStop(0.25, '#5ae8ffee'); g.addColorStop(0.6, '#1a8cff99'); g.addColorStop(1, '#0040ff00'); }
  else { g.addColorStop(0, '#fffbe8'); g.addColorStop(0.25, '#ffd65aee'); g.addColorStop(0.6, '#ff8a2a99'); g.addColorStop(1, '#ff4a1000'); }
  ctx.fillStyle = g; ctx.beginPath(); ctx.moveTo(-0.05 * L, 0);
  ctx.quadraticCurveTo(0.3 * L, -W, L, -W * 0.25 * sorteio(0.5, 1.4)); ctx.lineTo(L * sorteio(0.8, 1), 0); ctx.lineTo(L, W * 0.25 * sorteio(0.5, 1.4)); ctx.quadraticCurveTo(0.3 * L, W, -0.05 * L, 0); ctx.fill();
  for (let i = 0; i < (grande ? 6 : 4); i++) {   // raios curtos pros lados
    const a = sorteio(-1.1, 1.1), r = L * sorteio(0.25, 0.55); ctx.strokeStyle = azul ? '#9af4ffcc' : '#ffd98acc'; ctx.lineWidth = 0.03 * ppm;
    ctx.beginPath(); ctx.moveTo(0, 0); ctx.lineTo(Math.cos(a) * r, Math.sin(a) * r); ctx.stroke();
  }
  const m = ctx.createRadialGradient(0, 0, 0, 0, 0, W * 0.9); m.addColorStop(0, '#ffffff'); m.addColorStop(1, azul ? '#c0f8ff00' : '#fff3c000');
  ctx.fillStyle = m; ctx.beginPath(); ctx.arc(0, 0, W * 0.9, 0, Math.PI * 2); ctx.fill();
  ctx.restore();
}
