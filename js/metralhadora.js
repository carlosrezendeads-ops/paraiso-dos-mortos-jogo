// Paraíso dos Mortos — METRALHADORA AUTOMÁTICA (Carlos 15/12): fica no chão, em cima de pallets, e atira sozinha no zumbi MAIS PERTO dela.
// Na mão: segura o botão de atacar, o dedo escolhe onde ela fica (igual à barricada), solta = coloca. Cada tiro joga o zumbi 1 m pra trás (TORRE.recuo, em metros do mundo:
// 1 m = C.px_por_metro px na tela). Zumbi simples (João, Maria, menino, magro) morre com 2 tiros, 20% das vezes com 1 só;
// grávida 2; Roberto 3; bebê 3. Tem muita bala, mas acaba: tocar nela abre o quadro MUNIÇÃO pra carregar com a munição do jogador
// (a mesma das caixas de onda e da parede de munição do GP).
// Desenho: assets/objetos/metralhadora (ferramentas/recortar_metralhadora.py): a base parada e o cano em 8 direções na tela (5 desenhadas,
// as 3 da direita espelhadas). O cano vai girando até o alvo (TORRE.giro) e só atira virado pra ele.
// VIDA (Carlos 16/12): zumbi colado nela bate até destruir (TORRE.vida golpes); não tem conserto. Barrinha de vida em cima (verde -> vermelha);
// com TORRE.fraca da vida ou menos troca pro desenho meio destruído e solta fumaça escura; destruída vira destroços no chão por TORRE.restos s e some.
// As balas que ela tinha ficam flutuando no lugar até o jogador passar por cima e pegar (Carlos 16/12).
// Usa raf, inv, ARMAS, ZTIPOS, solidos, zumbis, balas (armas.js), muros (barricada.js), telaDe, ctx, C, EZ...
'use strict';

const TORRE = {
  alcance: 8,        // m: só atira em zumbi até essa distância (e com o caminho livre, sem parede)
  cadencia: 0.5,     // s entre um tiro e outro: 2 tiros por segundo (Carlos 15/12)
  carga: 150,        // balas que ela vem carregada e que cabem nela
  recuo: 1,          // m que o zumbi vai pra trás a cada tiro (Carlos 15/12)
  recuoDura: 0.2,    // s que ele leva pra recuar esse 1 m: rápido, tiro rápido
  umTiro: 0.2,       // chance de matar zumbi simples com 1 tiro só (Carlos 15/12)
  tiros: { lento: 2, mulher: 2, menino: 2, magro: 2, gravida: 2, gordo: 3, bebe: 3 },   // tiros pra matar (Carlos 15/12); gordo = Roberto
  simples: ['lento', 'mulher', 'menino', 'magro'],
  danoChefe: 8,      // chefão: igual às outras armas (danoChefe / vida dele), assumido
  lado: 0.9,         // m: o quadrado dos pallets no chão (bloqueia o zumbi e o jogador)
  altura: 2,         // m do chão ao topo da luz vermelha (escala do desenho; pallets na altura do joelho)
  dist: 1.3,         // m do personagem até onde ela fica
  perto: 1.6,        // m: perto assim o botão de atacar abre o quadro MUNIÇÃO
  alcanceToque: 3,   // m: tocar nela na tela abre o quadro, com o personagem até essa distância
  clarao: 0.07,      // s do clarão na boca do cano
  giro: 9,           // rad/s que o cano gira (uma volta inteira em ~0,7 s)
  mira: 0.4,         // rad: virado até essa diferença pro alvo, já atira
  compra: 100,       // balas que a parede de munição do GP vende pra ela (mesmo preço da da pistola), assumido
  vida: 10,          // golpes de zumbi pra destruir, igual à barricada (Carlos 16/12)
  explosao: 5,       // golpes que a explosão do Roberto conta, no raio dela (Carlos 16/12)
  fraca: 0.3,        // com essa parte da vida ou menos: desenho meio destruído + fumaça escura (Carlos 16/12)
  restos: 20,        // s que os destroços ficam no chão (Carlos 16/12)
  some: 1.5,         // s sumindo devagar no fim
  pega: 0.8,         // m: o jogador perto assim das balas soltas pega elas
};
let metralhadoras = 0;       // quantas o jogador tem pra colocar
const torresGuardadas = [];  // Carlos 22/12 (noite): as que voltaram pra mochila guardam [balas, vida] (colocar de novo não enche de graça)
const torres = [];           // colocadas: { x, y, balas, vida, t, alvo, clarao, ang (pra onde o cano aponta, ângulo na tela), solido }
const caindoTorres = [];     // destruídas: destroços no chão por TORRE.restos s ({ x, y, ang, caindo })
const balasSoltas = [];      // as balas de uma destruída, flutuando até alguém pegar ({ x, y, balas, t })
let FOLTORRE = null;
const carregarTorre = async () => { try { const [spr, img] = await Promise.all([buscar('assets/objetos/metralhadora.json', 'json'), carregar(`assets/objetos/metralhadora.${EXT_DESENHO}`)]); FOLTORRE = { spr, img, pronto: {} }; } catch (e) {} };

const caixaDaTorre = (x, y) => { const a = TORRE.lado / 2; return [x - a, x + a, y - a, y + a]; };
function novaTorre(g) { const t = { vida: TORRE.vida, ...g, t: 0, alvo: null, clarao: 0 }; t.solido = { caixa: caixaDaTorre(t.x, t.y), baixo: true, torre: t }; torres.push(t); solidos.push(t.solido); return t; }
function ganharMetralhadoras(n) { metralhadoras += n; mostrarMunicao(); porNaMochila('metralhadora'); }

// mirando (granada.js, igual à barricada): o dedo escolhe pra que lado ela fica, na frente do personagem; a base fica sempre igual
const angTela = (fx, fy) => Math.atan2(fx * EX[1] + fy * EY[1], fx * EX[0] + fy * EY[0]);   // direção no mundo -> ângulo na tela
function posicionarTorre(M) { M.bx = raf.x + M.fx * TORRE.dist; M.by = raf.y + M.fy * TORRE.dist; M.ok = cabeTorre(M.bx, M.by); }
// cabe aqui? não em parede/móvel, barricada, outra metralhadora, zumbi ou em cima do personagem
function cabeTorre(x, y) {
  const c = caixaDaTorre(x, y), perto = (p, r) => Math.hypot(Math.max(c[0], Math.min(p.x, c[1])) - p.x, Math.max(c[2], Math.min(p.y, c[3])) - p.y) < r;
  if (solidos.some(s => s.caixa ? sobrepoeCaixa(c, s.caixa, 0) : s.ponto && perto({ x: s.ponto[0], y: s.ponto[1] }, s.ponto[2])) || dentroDeSolido(x, y)) return false;
  return !perto(raf, CFG.raio) && !zumbis.some(z => z.estado !== 'morto' && perto(z, ZCFG.raio));
}
// soltou o botão (granada.js): coloca
function colocarTorre(M) {
  if (metralhadoras <= 0 || !M.ok) { if (M && !M.ok) popups.push({ x: raf.x, y: raf.y, txt: 'não cabe aqui', t: -0.4, cor: '#ff8a6a' }); return; }
  const [b0, v0] = torresGuardadas.pop() || [TORRE.carga, TORRE.vida];
  const t = novaTorre({ id: novoId(), x: M.bx, y: M.by, balas: b0, vida: v0, ang: angTela(M.fx, M.fy) }); tocarSom('chute', 0.8, t, 0.6);
  avisarMundo({ t: 'T', id: t.id, x: t.x, y: t.y, ang: t.ang, balas: t.balas });   // os outros ganham uma cópia (juntos.js) tremor = Math.max(tremor, 0.08);
  metralhadoras--; mostrarMunicao();
  if (metralhadoras <= 0) { const i = inv.indexOf('metralhadora'); if (i >= 0) inv[i] = null; if (raf.naMao === 'metralhadora') raf.naMao = null; desenharMochila(); }
}
// a metralhadora fantasma da mira: meio apagada, com o chão verde (cabe) ou vermelho (não cabe) — jogo.js
function desenharMiraTorre() {
  if (!mira || !mira.torre || mira.bx === undefined) return;
  const c = caixaDaTorre(mira.bx, mira.by), p = [[c[0], c[2]], [c[1], c[2]], [c[1], c[3]], [c[0], c[3]]].map(([a, b]) => telaDe(a, b));
  ctx.save(); ctx.globalAlpha = 0.4; ctx.fillStyle = mira.ok ? '#7dff6a' : '#ff4a3a'; ctx.beginPath(); p.forEach(([a, b], i) => i ? ctx.lineTo(a, b) : ctx.moveTo(a, b)); ctx.closePath(); ctx.fill(); ctx.restore();
  ctx.save(); ctx.globalAlpha = 0.55; desenharTorre({ x: mira.bx, y: mira.by, balas: TORRE.carga, clarao: 0, ang: angTela(mira.fx, mira.fy), fantasma: true }); ctx.restore();
}

// CARREGAR (Carlos 15/12): tocar nela (ou o botão de atacar perto dela) abre o quadro MUNIÇÃO. Toca na sua munição, depois no quadradinho
// da metralhadora (vazio ou com bala): entra até encher (TORRE.carga) e o que sobra fica com o jogador.
const elPainelTorre = document.getElementById('painelTorre'), elSlotTorre = document.getElementById('slotTorre'), elSuaMunicao = document.getElementById('suaMunicao');
let torreAberta = null, municaoNaMao = false;
const torrePerto = () => torres.find(t => Math.hypot(t.x - raf.x, t.y - raf.y) < TORRE.perto);
function abrirPainelTorre(t) {
  torreAberta = t; municaoNaMao = false; elPainelTorre.classList.toggle('aberto', !!t); if (t) mostrarPainelTorre();
}
function mostrarPainelTorre() {
  const t = torreAberta, ic = `<img src="${IC['municao-metralhadora']}" alt="">`, municao = balas.metralhadora;   // munição dela (armas.js)
  elSlotTorre.innerHTML = t.balas > 0 ? `${ic}<b class="qtd">${t.balas}</b>` : '';
  elSuaMunicao.innerHTML = municao > 0 ? `${ic}<b class="qtd">${municao}</b>` : '';
  elSuaMunicao.classList.toggle('escolhido', municaoNaMao);
  document.getElementById('cheioTorre').style.width = (100 * t.balas / TORRE.carga) + '%';
  document.getElementById('balasTorre').textContent = t.balas > 0 ? `${t.balas} / ${TORRE.carga}` : 'SEM MUNIÇÃO';
  document.getElementById('dicaTorre').textContent = !municao ? 'Você não tem munição (caixas de onda ou parede do GP)'
    : t.balas >= TORRE.carga ? 'Está cheia' : municaoNaMao ? 'Agora toque no quadradinho da metralhadora' : 'Toque na sua munição';
}
elPainelTorre.addEventListener('pointerdown', e => {
  e.preventDefault();
  if (e.target.id === 'fecharTorre' || e.target === elPainelTorre) return abrirPainelTorre(null);
  const t = torreAberta; if (!t) return;
  if (e.target.closest('#guardarTorre')) return guardarTorre(t);
  if (e.target.closest('#suaMunicao')) municaoNaMao = balas.metralhadora > 0 && !municaoNaMao;
  else if (e.target.closest('#slotTorre') && municaoNaMao) {
    const n = Math.min(balas.metralhadora, TORRE.carga - t.balas);   // até encher; o resto continua com o jogador
    if (n > 0) { balas.metralhadora -= n; t.balas += n; mostrarMunicao(); tocarSom('chute', 0.6, null, 1.3); popups.push({ x: t.x, y: t.y, txt: `+${n} balas`, t: 0, cor: '#7dff6a' }); }
    municaoNaMao = false;
  }
  mostrarPainelTorre();
});
// GUARDAR NA MOCHILA (Carlos 22/12 noite): o botão do quadro tira ela do chão e volta pra mochila, com as balas e a vida que tinha
function guardarTorre(t) {
  if (!t || t.de) return;
  const i = torres.indexOf(t); if (i < 0) return; torres.splice(i, 1); const j = solidos.indexOf(t.solido); if (j >= 0) solidos.splice(j, 1);
  torresGuardadas.push([t.balas, t.vida]); metralhadoras++; mostrarMunicao(); porNaMochila('metralhadora'); desenharMochila();
  avisarMundo({ t: 'tg', id: t.id });   // os outros tiram a cópia sem explosão (juntos.js)
  tocarSom('pegar', 0.9); popups.push({ x: raf.x, y: raf.y, txt: 'metralhadora guardada', t: -0.3, cor: '#7dff6a' }); abrirPainelTorre(null);
}
// tocou na tela em cima de uma metralhadora (jogo.js): longe = avisa pra chegar perto; perto = abre o quadro
function tocouNaTorre(cx, cy) {
  if (!FOLTORRE) return false;
  const wx = cam.x + (cx * dpr - W / 2) / zoom, wy = cam.y + (cy * dpr - H / 2) / zoom;   // ponto da tela -> px do cenário
  const t = torres.find(t => { const [q, esp] = quadroDaTorre(t.ang, t), I = imagemDaTorre(q, esp), [x, y] = telaDe(t.x, t.y); return wx > x - I.pe[0] && wx < x - I.pe[0] + I.cv.width && wy > y - I.pe[1] && wy < y + 4; });
  if (!t) return false;
  if (t.de) popups.push({ x: raf.x, y: raf.y, txt: 'metralhadora do amigo', t: -0.4, cor: '#ffd34a' });
  else if (Math.hypot(t.x - raf.x, t.y - raf.y) > TORRE.alcanceToque) popups.push({ x: raf.x, y: raf.y, txt: 'chegue mais perto', t: -0.4, cor: '#ffd34a' });
  else abrirPainelTorre(t);
  return true;
}

// a cada quadro: mira no mais perto e atira
function atualizarTorres(dt) {
  for (let i = caindoTorres.length - 1; i >= 0; i--) if ((caindoTorres[i].caindo += dt) > TORRE.restos + TORRE.some) caindoTorres.splice(i, 1);
  for (let i = balasSoltas.length - 1; i >= 0; i--) {   // passou por cima: pega
    const b = balasSoltas[i]; b.t += dt;
    if (raf.morto || b.t < 0.6 || Math.hypot(raf.x - b.x, raf.y - b.y) > TORRE.pega) continue;
    balasSoltas.splice(i, 1); ganharBalas('metralhadora', b.balas); tocarSom('chute', 0.6, null, 1.3);
  }
  for (const t of torres) {
    if (t.clarao > 0) t.clarao -= dt;
    if (t.treme > 0) t.treme -= dt;
    t.t -= dt;
    let alvo = null, melhor = TORRE.alcance;
    for (const z of zumbis) {
      if (!apanhavel(z)) continue;
      const d = Math.hypot(z.x - t.x, z.y - t.y);
      if (d < melhor && linhaLivre(t.x, t.y, z.x, z.y)) { melhor = d; alvo = z; }
    }
    t.alvo = alvo; if (!alvo) continue;
    const falta = Math.atan2(Math.sin(angTela(alvo.x - t.x, alvo.y - t.y) - t.ang), Math.cos(angTela(alvo.x - t.x, alvo.y - t.y) - t.ang));   // -pi..pi
    t.ang += Math.sign(falta) * Math.min(Math.abs(falta), TORRE.giro * dt);   // gira até ele
    if (Math.abs(falta) > TORRE.mira || t.t > 0) { t.t = Math.max(t.t, 0); continue; }   // ainda virando ou esperando o próximo tiro
    if (t.de) { if (t.balas > 0) { t.t = TORRE.cadencia; t.clarao = TORRE.clarao; tocarSom('tiro', 0.55, t, 1.15); } else t.t = 1; continue; }   // cópia da de um amigo: só o desenho e o som
    if (t.balas <= 0) { t.t = 1; tocarSom('vazio', 0.5, t); continue; }   // acabou a bala: só estala (e a luz pisca: desenharTorre)
    t.t = TORRE.cadencia; t.balas--; t.clarao = TORRE.clarao;
    tocarSom('tiro', 0.55, t, 1.15);
    tiroDaTorre(t, alvo);
  }
}
function tiroDaTorre(t, z) {
  const T = ZTIPOS[z.tipo], nx = t.x - z.x, ny = t.y - z.y, d = Math.hypot(nx, ny) || 1; marcarFonte(z, 'Torre');   // placar (fase.js)
  if (z.correndo) return explodir(z, Math.hypot(z.x - raf.x, z.y - raf.y));   // Roberto correndo: estoura na hora (igual às outras armas)
  if (surtando(z)) return golpeNoSurto(z, { tiro: true });   // surtado: 2 tiros (poderes.js)
  if (z.estado === 'acordando') z.estado = 'cacando';
  sangrar(z.x, z.y, -nx, -ny); soltarTabua(z, 0);
  if (T.chefe) { z.dano += TORRE.danoChefe / (T.vida * CFG.vida); z.brilho = CHEFE.brilho; z.ladoBrilho = Math.random() - 0.5; if (z.dano > 0.999) morrerZumbi(z); return; }
  z.dano += TORRE.simples.includes(z.tipo) && Math.random() < TORRE.umTiro ? 1 : 1 / (TORRE.tiros[z.tipo] || 2);
  tocarSom(z.dano > 0.999 ? 'zmorte' : 'zdor', 0.5, z);
  if (z.dano > 0.999) { if (T.poder) comecarPoder(z); else morrerZumbi(z); return; }
  if (!z.porta) {   // recua 1 m (o 'apanha' anda ZCFG.empurrao * empurra no total); pendurado na cerca não sai dela
    [z.dir, z.espelho] = direcaoDoMundo(nx, ny);
    z.acao = { tipo: 'apanha', empurra: TORRE.recuo / ZCFG.empurrao, dura: TORRE.recuoDura / ZCFG.tempoApanha, exato: true, tiro: true, t: 0, nx: nx / d, ny: ny / d }; z.quadro = 0; z.pronto = 0;
  }
}

// zumbi caçando colado nela (zumbis.js): para e bate nela
function torreColada(z) {
  for (const t of torres) { const c = t.solido.caixa; if (Math.hypot(Math.max(c[0], Math.min(z.x, c[1])) - z.x, Math.max(c[2], Math.min(z.y, c[3])) - z.y) <= ZCFG.raio + 0.12) return t; }
  return null;
}
// golpe de zumbi (zumbis.js): 1 golpe; explosão do Roberto (poderes.js): TORRE.explosao golpes; acabou a vida = destruída
function baterNaTorre(t, z, n = 1) {
  if (!torres.includes(t)) return;
  if (t.de) { t.treme = 0.25; tocarSom('cano', 0.5, t, 1.4); return enviarRecado(t.de, { t: 'tb', id: t.id, n }); }   // a de um amigo: o golpe vai pra ele
  t.vida -= n; t.treme = 0.25; tocarSom('cano', 0.5, t, 1.4);
  if (t.vida > 0) return;
  torres.splice(torres.indexOf(t), 1); const j = solidos.indexOf(t.solido); if (j >= 0) solidos.splice(j, 1);
  caindoTorres.push({ x: t.x, y: t.y, ang: t.ang, caindo: 0 });
  if (t.balas > 0) balasSoltas.push({ x: t.x - 0.45, y: t.y + 0.45, balas: t.balas, t: 0 });   // as balas que tinha ficam flutuando pra pegar (um pouco pra frente: por cima dos destroços e da fumaça)
  if (torreAberta === t) abrirPainelTorre(null);
  tocarSom('explosao', 0.5, t, 1.3); tocarSom('cano', 1, t, 0.7); tremor = Math.max(tremor, 0.2);
}
function baterNasTorresPerto(x, y, r) { for (const t of [...torres]) if (Math.hypot(t.x - x, t.y - y) < r + TORRE.lado / 2) baterNaTorre(t, null, TORRE.explosao); }

// qual desenho pra cada direção na tela (8 setores de 45°, 0 = direita, sentido horário): [quadro, espelhado]
const SETOR_TORRE = [[2, true], [0, true], [1, false], [0, false], [2, false], [3, false], [4, false], [3, true]];
// a folha: 5 direções inteira, as mesmas 5 meio destruída (FOLTORRE.spr.dano = onde começam), depois os destroços (spr.destrocos)
const fraca = t => t.vida <= TORRE.vida * TORRE.fraca;
const quadroDaTorre = (ang, t) => {
  const S = FOLTORRE.spr, [q, e] = SETOR_TORRE[((Math.round(ang / (Math.PI / 4)) % 8) + 8) % 8];
  if (t && t.caindo !== undefined && S.destrocos !== undefined) return [S.destrocos, e];
  return [Math.min(q + (t && S.dano !== undefined && fraca(t) ? S.dano : 0), S.quadros.length - 1), e];
};
// desenho: a imagem grande reduzida uma vez pro tamanho da tela (cada direção, normal e espelhada), não a cada quadro (regra 4)
function imagemDaTorre(q, espelho) {
  const F = FOLTORRE, Q = F.spr.quadros[q], k0 = TORRE.altura * -EZ[1] / F.spr.altura, k = k0 / Q.escala, chave = q + (espelho ? 'e' : 'n') + k0.toFixed(4);
  if (!F.pronto[chave]) {
    const [QW, QH] = F.spr.quadro, w = Math.ceil(QW * k), h = Math.ceil(QH * k), cv = document.createElement('canvas'); cv.width = w; cv.height = h;
    const g = cv.getContext('2d'); g.imageSmoothingQuality = 'high'; if (espelho) { g.translate(w, 0); g.scale(-1, 1); }
    g.drawImage(F.img, q * QW, 0, QW, QH, 0, 0, w, h);
    const X = p => espelho ? w - p[0] * k : p[0] * k, pe = [X(Q.pe), Q.pe[1] * k], rel = p => p && [X(p) - pe[0], p[1] * k - pe[1]];
    F.pronto[chave] = { cv, pe, boca: rel(Q.boca), luz: rel(Q.luz) };
  }
  return F.pronto[chave];
}
function desenharTorre(t) {
  if (!FOLTORRE) return;
  const [q, esp] = quadroDaTorre(t.ang, t), I = imagemDaTorre(q, esp), [x0, y] = telaDe(t.x, t.y), x = x0 + (t.treme > 0 ? Math.sin(t.treme * 80) * 2 : 0);
  if (t.caindo !== undefined) {   // destroços: sumindo no fim; fumaça nos primeiros segundos
    ctx.globalAlpha = Math.min(1, (TORRE.restos + TORRE.some - t.caindo) / TORRE.some); ctx.drawImage(I.cv, x - I.pe[0], y - I.pe[1]); ctx.globalAlpha = 1;
    if (t.caindo < 8) fumacaEscura(x, y - 8, 1 - t.caindo / 8);
    return;
  }
  ctx.drawImage(I.cv, x - I.pe[0], y - I.pe[1]);
  if (!t.fantasma && fraca(t)) fumacaEscura(x + (I.luz ? I.luz[0] * 0.5 : 0), y - I.pe[1] * 0.55, 1);
  if (t.clarao > 0 && I.boca) {   // clarão na boca do cano
    const bx = x + I.boca[0], by = y + I.boca[1], r = 7 + Math.random() * 4;
    ctx.save(); ctx.globalCompositeOperation = 'lighter'; const g = ctx.createRadialGradient(bx, by, 0, bx, by, r);
    g.addColorStop(0, 'rgba(255,250,200,1)'); g.addColorStop(0.4, 'rgba(255,190,60,0.8)'); g.addColorStop(1, 'rgba(255,120,0,0)');
    ctx.fillStyle = g; ctx.beginPath(); ctx.arc(bx, by, r, 0, 7); ctx.fill(); ctx.restore();
  }
  if (t.balas <= 0 && I.luz && Math.floor(performance.now() / 300) % 2) {   // sem bala: a luz vermelha pisca
    const lx = x + I.luz[0], ly = y + I.luz[1];
    ctx.save(); ctx.globalCompositeOperation = 'lighter'; const g = ctx.createRadialGradient(lx, ly, 0, lx, ly, 9);
    g.addColorStop(0, 'rgba(255,80,60,0.9)'); g.addColorStop(1, 'rgba(255,0,0,0)'); ctx.fillStyle = g; ctx.beginPath(); ctx.arc(lx, ly, 9, 0, 7); ctx.fill(); ctx.restore();
  }
  if (t.fantasma) return;
  barraDeVida(x, y - I.pe[1] - 3, t.vida / TORRE.vida);
  // balas que sobram, em cima dela
  const tx = x, ty = y - I.pe[1] - 10, txt = t.balas > 0 ? String(t.balas) : 'SEM MUNIÇÃO';
  ctx.save(); ctx.font = 'bold 11px sans-serif'; ctx.textAlign = 'center'; ctx.lineWidth = 3; ctx.strokeStyle = 'rgba(0,0,0,0.8)'; ctx.strokeText(txt, tx, ty);
  ctx.fillStyle = t.balas > 0 ? '#ffe08a' : '#ff6a5a'; ctx.fillText(txt, tx, ty); ctx.restore();
}
// fumaça escura subindo (meio destruída): poucas bolinhas que sobem e se apagam, calculadas pelo relógio (nada guardado)
function fumacaEscura(x, y, forca) {
  const s = performance.now() / 1000;
  ctx.save();
  for (let i = 0; i < 8; i++) {
    const u = (s * 0.5 + i / 8) % 1, r = 4 + u * 14;
    ctx.globalAlpha = Math.min(1, (1 - u) * 1.6) * 0.75 * forca * Math.min(1, u * 6); ctx.fillStyle = i % 2 ? '#141414' : '#2e2b28';
    ctx.beginPath(); ctx.arc(x + Math.sin(u * 5 + i * 2) * 5 + u * 10, y - u * 60, r, 0, 7); ctx.fill();
  }
  ctx.restore();
}
const chaveDaTorre = t => t.y - t.x;
// balas soltas: o ícone da munição flutuando, subindo e descendo, com clarão no chão e a quantidade
function desenharBalasSoltas(b) {
  const img = imgIcone('municao-metralhadora');   // suprimentos.js
  const [x, y] = telaDe(b.x, b.y), m = C.px_por_metro, nasce = Math.min(1, b.t / 0.35), sobe = (0.45 + Math.sin(b.t * 2.2) * 0.12) * -EZ[1] + (1 - nasce) * 20;
  ctx.save(); ctx.globalAlpha = nasce;
  const g = ctx.createRadialGradient(x, y, 0, x, y, m * 0.8); g.addColorStop(0, 'rgba(255,220,120,.4)'); g.addColorStop(1, 'rgba(255,220,120,0)');
  ctx.save(); ctx.translate(0, y / 2); ctx.scale(1, 0.5); ctx.fillStyle = g; ctx.beginPath(); ctx.arc(x, y, m * 0.8, 0, 7); ctx.fill(); ctx.restore();
  ctx.fillStyle = 'rgba(0,0,0,.3)'; ctx.beginPath(); ctx.ellipse(x, y, 0.3 * m, 0.15 * m, 0, 0, 7); ctx.fill();
  const s = 34; brilhoPulsando(x, y - sobe, s / 2, '255,215,90'); if (img && img.complete) ctx.drawImage(img, x - s / 2, y - sobe - s / 2, s, s);
  ctx.font = 'bold 11px sans-serif'; ctx.textAlign = 'center'; ctx.lineWidth = 3; ctx.strokeStyle = 'rgba(0,0,0,0.8)'; ctx.strokeText(b.balas, x, y - sobe - s / 2 - 3);
  ctx.fillStyle = '#ffe08a'; ctx.fillText(b.balas, x, y - sobe - s / 2 - 3);
  ctx.restore();
}
// jogo salvo (salvar.js)
function restaurarTorres(lista) {
  for (const t of torres) { const j = solidos.indexOf(t.solido); if (j >= 0) solidos.splice(j, 1); }
  torres.length = caindoTorres.length = balasSoltas.length = 0;
  for (const g of lista) novaTorre({ x: g.x, y: g.y, balas: g.balas, vida: g.vida ?? TORRE.vida, ang: g.ang ?? angTela(-1, 0) });
}
