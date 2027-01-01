// Paraíso dos Mortos — AJUDA DOS AMIGOS (Carlos 30/12): botão embaixo, à esquerda do agachar. Enche com AMIGOS.tempo s de jogo (Carlos 30/12: por tempo,
// independente dos especiais 1 e 2; dá pra usar junto com eles). Apertou:
// os OUTROS personagens (nunca o que está jogando) entram correndo e lutam sozinhos por AMIGOS.dura s, cada um com o golpe do especial 1 dele:
// Léo FÚRIA (soco que joga longe), Rafael TORNADO (gira o cano), Carlos VELHO OESTE (duas pistolas), Lucca SOBRECARGA (laser).
// Inteligentes: cada um caça o zumbi mais perto do jogador (sem dois no mesmo, se der); sem zumbi, ficam em volta do jogador. Ninguém machuca eles.
// Os especiais enchem por tempo, então matar não muda nada. No multiplayer não tem (cada um já tem amigos de verdade).
'use strict';
const AMIGOS = { tempo: 40, dura: 10, chega: 0.6, some: 0.5, cor: '#7ae0ff', procura: 18, perto: 2.2,
  leo: { folha: 'soco', alcance: 1.2, cada: 0.36, vel: 6.2, arma: () => ({ ...ARMAS.soco, mult: ESP_CFG.leo.dano, doEspecial: true, semCombo: true, voa3: true }) },
  rafael: { folha: 'girando-cano', alcance: ESP_CFG.rafael.raio, cada: ESP_CFG.rafael.golpeCada, vel: 5.6, gira: true, arma: () => ({ ...ARMAS.cano, mult: ESP_CFG.rafael.dano, doEspecial: true, semCombo: true }) },
  carlos: { folha: 'duas-pistolas-fogo', alcance: 9, cada: ESP_CFG.carlos.cada, vel: 5.8, tiro: '#ffd76a', arma: () => ({ ...ARMAS.pistola, alcance: 9.5, doEspecial: true, semCombo: true }) },
  lucca: { folha: 'atirando-laser', alcance: 9, cada: 0.16, vel: 5.8, tiro: '#5ae8ff', arma: () => ({ ...ARMAS.laser, alcance: 9.5, doEspecial: true, semCombo: true }) } };
const QUEM_AMIGOS = ['leo', 'rafael', 'carlos', 'lucca'];
const amigos = { carga: 0, ativo: null, tiros: [] };   // ativo = { t, lista: [{ quem, x, y, ... }] }
const amigosAtivo = () => !!amigos.ativo;
const amigosCheio = () => amigos.carga >= AMIGOS.tempo;
const elAmigos = document.getElementById('btAmigos');
if (elAmigos) elAmigos.querySelector('img').src = `assets/ui/especial-amigos.${EXT_DESENHO}`;   // no site vira WebP (desenhos_leves.py)
const outrosPersonagens = () => QUEM_AMIGOS.filter(q => q !== personagem);   // o escolhido nunca aparece duplicado
function folhasDosAmigos() { for (const q of outrosPersonagens()) for (const n of ['andando', 'correndo', AMIGOS[q].folha]) folhaDoOutro(q, n); }   // juntos.js: baixa a folha de outro personagem
function mostrarAmigos() {
  if (!elAmigos) return;
  elAmigos.hidden = typeof juntos !== 'undefined' && juntos.ativo;
  elAmigos.style.setProperty('--p', amigos.ativo ? Math.max(0, 1 - amigos.ativo.t / AMIGOS.dura) : Math.min(1, amigos.carga / AMIGOS.tempo));
  elAmigos.classList.toggle('cheio', amigosCheio() && !amigos.ativo); elAmigos.classList.toggle('usando', !!amigos.ativo);
}
function encherAmigos(dt) {   // a cada quadro (atualizarAmigos): enche com o tempo; usando, não enche
  if (amigos.ativo || amigosCheio() || raf.morto || (typeof juntos !== 'undefined' && juntos.ativo)) return;
  amigos.carga = Math.min(AMIGOS.tempo, amigos.carga + dt * fatorMelhoria('especial'));   // +ESPECIAL (melhorias.js) vale aqui também
  if (amigos.carga >= AMIGOS.tempo * 0.6) folhasDosAmigos();   // perto de encher: já baixa os desenhos dos outros
  if (amigosCheio()) { popups.push({ x: raf.x, y: raf.y, txt: 'AMIGOS PRONTOS!', t: -0.6, cor: AMIGOS.cor }); tocarSom('cura', 0.9, null, 0.8); }
  mostrarAmigos();
}
function chamarAmigos() {
  if (!amigosCheio() || amigos.ativo || raf.morto || pausado() || (typeof juntos !== 'undefined' && juntos.ativo)) return;
  folhasDosAmigos(); amigos.carga = 0;
  const lista = outrosPersonagens().map((quem, i) => {   // chegam correndo de uns 7 m, de lados diferentes
    const a = Math.random() * 6.283 + i * 2.1; let x = raf.x + Math.cos(a) * 7, y = raf.y + Math.sin(a) * 7;
    for (let k = 0; k < 12 && dentroDeSolido(x, y); k++) { x = (x + raf.x) / 2; y = (y + raf.y) / 2; }
    return { quem, x, y, dir: 0, espelho: false, quadro: 0, passo: 0, prox: 0.3 + i * 0.15, golpe: 0, alvo: null, gira: 0 };
  });
  amigos.ativo = { t: 0, lista };
  tremor = Math.max(tremor, 0.3); tocarSom('grito', 1, null, 1.1);
  popups.push({ x: raf.x, y: raf.y, txt: 'AMIGOS!', t: -0.8, cor: AMIGOS.cor }); mostrarAmigos();
}
function acabarAmigos() { amigos.ativo = null; amigos.tiros.length = 0; mostrarAmigos(); }
function zerarAmigos() { amigos.carga = 0; acabarAmigos(); }
// golpe dado por um amigo: o golpe normal do jogo (zumbis.js golpearUm), só que saindo de onde o amigo está
function golpeDoAmigo(A, z, arma) {
  const [x, y] = [raf.x, raf.y]; raf.x = A.x; raf.y = A.y; z.doAmigo = true;   // doAmigo: essa morte não conta pro combo (passivas.js)
  try { return golpearUm(z.x - A.x, z.y - A.y, z, arma); } finally { raf.x = x; raf.y = y; }
}
function atualizarAmigos(dt) {
  encherAmigos(dt);
  const S = amigos.ativo; if (!S) return;
  if (raf.morto) return acabarAmigos();
  S.t += dt; mostrarAmigos();
  for (let i = amigos.tiros.length - 1; i >= 0; i--) if ((amigos.tiros[i].t += dt) > 0.08) amigos.tiros.splice(i, 1);
  if (S.t >= AMIGOS.dura) return acabarAmigos();
  const vivos = zumbis.filter(z => apanhavel(z) && Math.hypot(z.x - raf.x, z.y - raf.y) < AMIGOS.procura), pegos = new Set();
  for (const A of S.lista) {
    const P = AMIGOS[A.quem];
    // alvo: o zumbi mais perto DELE que ainda não é de outro amigo (se todos já tiverem dono, o mais perto mesmo)
    const ordem = vivos.map(z => [Math.hypot(z.x - A.x, z.y - A.y), z]).sort((p, q) => p[0] - q[0]);
    const alvo = (ordem.find(([, z]) => !pegos.has(z)) || ordem[0] || [])[1] || null; A.alvo = alvo; if (alvo) pegos.add(alvo);
    let mx = 0, my = 0, quer = 0;
    if (alvo) { const d = Math.hypot(alvo.x - A.x, alvo.y - A.y); quer = d > P.alcance * (P.tiro ? 0.85 : 0.8) ? d - P.alcance * 0.6 : 0; mx = (alvo.x - A.x) / (d || 1); my = (alvo.y - A.y) / (d || 1); }
    else { const d = Math.hypot(raf.x - A.x, raf.y - A.y); if (d > AMIGOS.perto) { quer = d - AMIGOS.perto; mx = (raf.x - A.x) / d; my = (raf.y - A.y) / d; } }
    const anda = Math.min(quer, P.vel * dt);
    if (anda > 0.001) { A.x += mx * anda; A.y += my * anda; resolver(A); A.passo += anda; }
    A.andando = anda > 0.001;
    if (alvo || A.andando) [A.dir, A.espelho] = direcaoDoMundo(alvo ? alvo.x - A.x : mx, alvo ? alvo.y - A.y : my);
    A.golpe = Math.max(0, A.golpe - dt);
    A.gira = P.gira && alvo && Math.hypot(alvo.x - A.x, alvo.y - A.y) < P.alcance + 0.6 ? A.gira + dt : 0;
    if ((A.prox -= dt) > 0 || !alvo) continue;
    const d = Math.hypot(alvo.x - A.x, alvo.y - A.y); if (d > P.alcance || (P.tiro && !linhaLivre(A.x, A.y, alvo.x, alvo.y))) continue;
    A.prox = P.cada / ataqueZumbi(); A.golpe = P.cada * 0.9; A.mao = 1 - (A.mao || 0);
    if (P.gira) { for (const z of zumbis) if (apanhavel(z) && Math.hypot(z.x - A.x, z.y - A.y) < P.alcance) golpeDoAmigo(A, z, P.arma()); }   // tornado: todo mundo em volta
    else golpeDoAmigo(A, alvo, P.arma());
    if (P.tiro) amigos.tiros.push({ x0: A.x, y0: A.y, x1: alvo.x, y1: alvo.y, cor: P.tiro, t: 0 });
  }
}
// desenho: entra na fila de figuras igual aos amigos do multiplayer (jogo.js)
function figurasDosAmigos() {
  const S = amigos.ativo; if (!S) return [];
  const lista = [], alfa = Math.min(1, S.t / AMIGOS.chega, (AMIGOS.dura - S.t) / AMIGOS.some);
  for (const A of S.lista) {
    const P = AMIGOS[A.quem], Anda = folhaDoOutro(A.quem, 'andando'); if (!Anda) continue;
    const golpe = (P.gira ? A.gira > 0 : A.golpe > 0) && folhaDoOutro(A.quem, P.folha), corre = A.andando && folhaDoOutro(A.quem, 'correndo');
    const F = golpe || corre || Anda; let quadro, linha = A.dir, espelhar = A.espelho;
    if (golpe && P.gira) { quadro = Math.floor(A.gira / (ESP_CFG.rafael.volta / 8)) % 8; linha = 0; espelhar = false; }
    else if (golpe) quadro = F.spr.colunas === 2 ? A.mao : Math.min(F.spr.colunas - 1, Math.floor((1 - A.golpe / (P.cada * 0.9)) * F.spr.colunas));
    else quadro = A.andando ? 1 + Math.floor(A.passo / 0.45) % 4 : 0;
    lista.push({ spr: F.spr, img: F.img, quadro, linha, espelhar, x: A.x, y: A.y, escala: (CFG.tamanho[A.quem] || 1) * SPR_ANDA.altura_parado / Anda.spr.altura_parado, alfa });
  }
  return lista;
}
function desenharTirosAmigos() {   // risco do tiro (Carlos) e do laser (Lucca)
  if (!amigos.tiros.length) return;
  ctx.save(); ctx.globalCompositeOperation = 'lighter'; ctx.lineCap = 'round';
  for (const T of amigos.tiros) {
    const [x0, y0] = telaDe(T.x0, T.y0, 1.25), [x1, y1] = telaDe(T.x1, T.y1, 1.1);
    ctx.globalAlpha = 1 - T.t / 0.08; ctx.strokeStyle = T.cor; ctx.lineWidth = 0.05 * C.px_por_metro; ctx.beginPath(); ctx.moveTo(x0, y0); ctx.lineTo(x1, y1); ctx.stroke();
  }
  ctx.restore();
}
if (elAmigos) elAmigos.addEventListener('pointerdown', e => { e.preventDefault(); e.stopPropagation(); chamarAmigos(); });
addEventListener('keydown', e => { if (!e.repeat && e.code === 'KeyQ' && jogando) chamarAmigos(); });
