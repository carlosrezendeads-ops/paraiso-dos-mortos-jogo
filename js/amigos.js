// Paraíso dos Mortos — AJUDA DOS AMIGOS (Carlos 30/12): botão embaixo, à esquerda do agachar. Enche com AMIGOS.tempo s de jogo (por tempo,
// a partir da onda 1, independente dos especiais 1 e 2; dá pra usar junto com eles). Apertou: os OUTROS personagens (nunca o que está jogando)
// aparecem num RAIO DE LUZ BRANCA da largura deles (Carlos 01/01; e somem do mesmo jeito) e lutam sozinhos por AMIGOS.dura s, cada um COM O
// ESPECIAL 1 DELE, com as cores e a aura de verdade (especial.js auraDoEspecial): Léo FÚRIA, Rafael TORNADO (gira o cano), Carlos VELHO OESTE
// (duas pistolas com fogo), Lucca SOBRECARGA (laser laranja).
// Bem ativos: correm atrás do zumbi mais perto (sem dois no mesmo, se der), sempre DENTRO DA TELA; sem zumbi na tela, cada um procura sozinho (pontoDePasseio).
// Ninguém machuca eles, e eles nunca machucam o jogador (o Roberto que eles estouram não pega nele: poderes.js explodir, z.doAmigo).
// As mortes deles não contam pro combo (passivas.js). No multiplayer não tem (cada um já tem amigos de verdade).
'use strict';
const AMIGOS = { tempo: 40, dura: 10, luz: 0.45, cor: '#7ae0ff', procura: 30, espaco: 2,   // espaco: distância mínima entre um amigo e outro (m, Carlos 01/01: não ficam juntos); procura: até onde vão atrás de zumbi fora da tela (m)
  leo: { folha: 'soco', alcance: 1.2, cada: 0.34, vel: 6.6, arma: () => ({ ...ARMAS.soco, mult: ESP_CFG.leo.dano, doEspecial: true, semCombo: true, voa3: true }) },
  rafael: { folha: 'girando-cano', alcance: ESP_CFG.rafael.raio, cada: ESP_CFG.rafael.golpeCada, vel: 6.2, gira: true, arma: () => ({ ...ARMAS.cano, mult: ESP_CFG.rafael.dano, doEspecial: true, semCombo: true }) },
  carlos: { folha: 'duas-pistolas', fogo: 'duas-pistolas-fogo', alcance: 8, cada: ESP_CFG.carlos.cada, vel: 6.2, tiro: 'ouro', arma: () => ({ ...ARMAS.pistola, alcance: 8.5, doEspecial: true, semCombo: true, chance: ESP_CFG.carlos.headshot }) },
  lucca: { folha: 'atirando-laser', alcance: 8, cada: 0.16, vel: 6.2, tiro: 'laranja', arma: () => ({ ...ARMAS.laser, alcance: 8.5, doEspecial: true, semCombo: true }) } };
const QUEM_AMIGOS = ['leo', 'rafael', 'carlos', 'lucca'];
const amigos = { carga: 0, ativo: null, tiros: [] };   // ativo = { t, lista: [{ quem, x, y, ... }] }
const amigosAtivo = () => !!amigos.ativo;
const amigosCheio = () => amigos.carga >= AMIGOS.tempo;
const elAmigos = document.getElementById('btAmigos');
if (elAmigos) elAmigos.querySelector('img').src = `assets/ui/especial-amigos.${EXT_DESENHO}`;   // no site vira WebP (desenhos_leves.py)
const outrosPersonagens = () => QUEM_AMIGOS.filter(q => q !== personagem);   // o escolhido nunca aparece duplicado
function folhasDosAmigos() { for (const q of outrosPersonagens()) for (const n of ['andando', 'correndo', AMIGOS[q].folha, AMIGOS[q].fogo]) if (n) folhaDoOutro(q, n); }   // juntos.js: baixa a folha de outro personagem
function mostrarAmigos() {
  if (!elAmigos) return;
  elAmigos.hidden = typeof juntos !== 'undefined' && juntos.ativo;
  elAmigos.style.setProperty('--p', amigos.ativo ? Math.max(0, 1 - amigos.ativo.t / AMIGOS.dura) : Math.min(1, amigos.carga / AMIGOS.tempo));
  elAmigos.classList.toggle('cheio', amigosCheio() && !amigos.ativo); elAmigos.classList.toggle('usando', !!amigos.ativo);
}
function encherAmigos(dt) {   // a cada quadro (atualizarAmigos): enche com o tempo, a partir da onda 1; usando, não enche
  if (amigos.ativo || amigosCheio() || raf.morto || !(onda.comecou || onda.n > 1) || (typeof juntos !== 'undefined' && juntos.ativo)) return;
  amigos.carga = Math.min(AMIGOS.tempo, amigos.carga + dt * fatorMelhoria('especial'));   // +ESPECIAL (melhorias.js) vale aqui também
  if (amigos.carga >= AMIGOS.tempo * 0.6) folhasDosAmigos();   // perto de encher: já baixa os desenhos dos outros
  if (amigosCheio()) tocarSom('cura', 0.9, null, 0.8);   // pronto: só o som e a borda do botão (sem texto na tela, Carlos 01/01)
  mostrarAmigos();
}
// está dentro da tela? (margem em m: dos lados, em cima pra caber a cabeça, embaixo)
function naTela(x, y) {
  const [sx, sy] = telaDe(x, y), m = C.px_por_metro, mw = W / zoom / 2, mh = H / zoom / 2;
  return Math.abs(sx - cam.x) < mw - 0.9 * m && sy - cam.y > -mh + 2.3 * m && sy - cam.y < mh - 0.6 * m;
}
function chamarAmigos() {
  if (!amigosCheio() || amigos.ativo || raf.morto || pausado() || (typeof juntos !== 'undefined' && juntos.ativo)) return;
  folhasDosAmigos(); amigos.carga = 0;
  const lista = outrosPersonagens().map((quem, i) => {   // aparecem perto dele, em volta (cada um de um lado), dentro da tela
    let x = raf.x, y = raf.y;
    for (let k = 0; k < 20; k++) { const a = i * 2.1 + Math.random() * 1.2, r = 2.2 + Math.random() * 1.6, nx = raf.x + Math.cos(a) * r, ny = raf.y + Math.sin(a) * r; if (!dentroDeSolido(nx, ny) && naTela(nx, ny) && linhaLivre(raf.x, raf.y, nx, ny)) { x = nx; y = ny; break; } }
    return { quem, x, y, dir: 0, espelho: false, passo: 0, prox: AMIGOS.luz + 0.1 * i, golpe: 0, alvo: null, gira: 0, fogoT: 9, mao: 0 };
  });
  amigos.ativo = { t: 0, lista };
  tremor = Math.max(tremor, 0.3); tocarSom('grito', 1, null, 1.1);
  popups.push({ x: raf.x, y: raf.y, txt: 'AMIGOS!', t: -0.8, cor: AMIGOS.cor });   // sem o nome do especial em cima de cada um (Carlos 01/01)
  mostrarAmigos();
}
function acabarAmigos() { amigos.ativo = null; amigos.tiros.length = 0; mostrarAmigos(); }
function zerarAmigos() { amigos.carga = 0; acabarAmigos(); }
// golpe dado por um amigo: o golpe normal do jogo (zumbis.js golpearUm), só que saindo de onde o amigo está
let golpeDeAmigo = false;   // enquanto um amigo golpeia: não conta hit (hits.js)
function golpeDoAmigo(A, z, arma) {
  const [x, y] = [raf.x, raf.y]; raf.x = A.x; raf.y = A.y; z.doAmigo = true; golpeDeAmigo = true;   // doAmigo: não conta pro combo (passivas.js) e o Roberto não pega no jogador (poderes.js)
  try { return golpearUm(z.x - A.x, z.y - A.y, z, arma); } finally { raf.x = x; raf.y = y; golpeDeAmigo = false; }
}
function atualizarAmigos(dt) {
  encherAmigos(dt);
  const S = amigos.ativo; if (!S) return;
  if (raf.morto) return acabarAmigos();
  S.t += dt; mostrarAmigos();
  for (let i = amigos.tiros.length - 1; i >= 0; i--) if ((amigos.tiros[i].t += dt) > 0.1) amigos.tiros.splice(i, 1);
  if (S.t >= AMIGOS.dura) return acabarAmigos();
  const lutando = S.t > AMIGOS.luz && S.t < AMIGOS.dura - AMIGOS.luz;   // no raio de luz (chegando e indo embora) ficam parados
  const vivos = zumbis.filter(z => apanhavel(z) && naTela(z.x, z.y)), pegos = new Set();
  for (const A of S.lista) {
    const P = AMIGOS[A.quem];
    A.golpe = Math.max(0, A.golpe - dt); A.fogoT += dt; A.andando = false;
    if (!lutando) { A.gira = 0; continue; }
    // alvo: o zumbi da tela mais perto DELE que ainda não é de outro amigo (se todos já tiverem dono, o mais perto mesmo)
    const ordem = vivos.map(z => [Math.hypot(z.x - A.x, z.y - A.y), z]).sort((p, q) => p[0] - q[0]);
    const alvo = (ordem.find(([, z]) => !pegos.has(z)) || ordem[0] || [])[1] || null; A.alvo = alvo; if (alvo) pegos.add(alvo);
    let mx = 0, my = 0, quer = 0;
    if (!naTela(A.x, A.y)) { const d = Math.hypot(raf.x - A.x, raf.y - A.y) || 1; quer = d; mx = (raf.x - A.x) / d; my = (raf.y - A.y) / d; }   // saindo da tela: volta pro lado do jogador
    else if (alvo) { const d = Math.hypot(alvo.x - A.x, alvo.y - A.y); quer = d > P.alcance * 0.8 ? d - P.alcance * 0.5 : 0; mx = (alvo.x - A.x) / (d || 1); my = (alvo.y - A.y) / (d || 1); }
    else {   // sem zumbi na tela: cada um com personalidade própria (Carlos 01/01), não segue o jogador. Vai na direção do zumbi mais perto fora da
      // tela (parando na beirada) ou, sem nenhum, passeia: escolhe um ponto da tela, anda até lá, olha em volta um pouco e escolhe outro
      const longe = zumbis.filter(apanhavel).reduce((m, z) => { const d = Math.hypot(z.x - A.x, z.y - A.y); return d < m[0] ? [d, z] : m; }, [AMIGOS.procura, null])[1];
      if (longe) A.passeio = { x: longe.x, y: longe.y, espera: 0 };
      else if (!A.passeio || (A.passeio.espera -= dt) < -9) A.passeio = pontoDePasseio(A);
      const P2 = A.passeio, d = Math.hypot(P2.x - A.x, P2.y - A.y);
      if (d > 0.3) { quer = d; mx = (P2.x - A.x) / d; my = (P2.y - A.y) / d; }
      else if (P2.espera > 0) P2.espera -= dt; else A.passeio = pontoDePasseio(A);
    }
    const anda = Math.min(quer, P.vel * dt);
    if (anda > 0.001) { const ax = A.x, ay = A.y; A.x += mx * anda; A.y += my * anda; resolver(A); if (!naTela(A.x, A.y) && naTela(ax, ay)) { A.x = ax; A.y = ay; if (A.passeio) A.passeio = pontoDePasseio(A); } A.passo += Math.hypot(A.x - ax, A.y - ay); A.andando = true; }   // na beirada da tela: troca de rumo
    if (alvo || A.andando) [A.dir, A.espelho] = direcaoDoMundo(alvo ? alvo.x - A.x : mx, alvo ? alvo.y - A.y : my);
    A.gira = P.gira && alvo && Math.hypot(alvo.x - A.x, alvo.y - A.y) < P.alcance + 0.6 ? A.gira + dt : 0;
    if ((A.prox -= dt) > 0 || !alvo) continue;
    const d = Math.hypot(alvo.x - A.x, alvo.y - A.y); if (d > P.alcance || (P.tiro && !linhaLivre(A.x, A.y, alvo.x, alvo.y))) continue;
    A.prox = P.cada / ataqueZumbi(); A.golpe = P.cada * 0.9; A.mao = 1 - A.mao;
    if (P.gira) { for (const z of zumbis) if (apanhavel(z) && Math.hypot(z.x - A.x, z.y - A.y) < P.alcance) golpeDoAmigo(A, z, P.arma()); }   // tornado: todo mundo em volta
    else golpeDoAmigo(A, alvo, P.arma());
    if (P.tiro) { amigos.tiros.push({ x0: A.x, y0: A.y, x1: alvo.x, y1: alvo.y, cor: P.tiro, t: 0 }); A.fogoT = 0; }
  }
  if (lutando) afastarAmigos(dt);
}
// sempre um pouco de distância entre eles: quem está perto demais de outro é empurrado pro lado, devagar (sem sair da tela)
function afastarAmigos(dt) {
  const L = amigos.ativo.lista, k = Math.min(1, dt * 5);
  for (let i = 0; i < L.length; i++) for (let j = i + 1; j < L.length; j++) {
    const a = L[i], b = L[j]; let dx = b.x - a.x, dy = b.y - a.y, d = Math.hypot(dx, dy);
    if (d >= AMIGOS.espaco) continue;
    if (d < 0.01) { dx = Math.cos(i + j); dy = Math.sin(i + j); d = 1; }
    const e = (AMIGOS.espaco - d) / 2 * k, ux = dx / d * e, uy = dy / d * e;
    for (const [p, s] of [[a, -1], [b, 1]]) { const ox = p.x, oy = p.y; p.x += ux * s; p.y += uy * s; resolver(p); if (!naTela(p.x, p.y)) { p.x = ox; p.y = oy; } }
  }
}
// um lugar pra passear: dentro da tela, livre, a 3-8 m de onde ele está, longe dos outros amigos; chegando, fica 0,3-1 s olhando em volta
function pontoDePasseio(A) {
  for (let k = 0; k < 12; k++) { const a = Math.random() * 6.283, r = 3 + Math.random() * 5, x = A.x + Math.cos(a) * r, y = A.y + Math.sin(a) * r;
    if (naTela(x, y) && !dentroDeSolido(x, y) && linhaLivre(A.x, A.y, x, y) && amigos.ativo.lista.every(o => o === A || Math.hypot(o.x - x, o.y - y) > AMIGOS.espaco * 1.5)) return { x, y, espera: 0.3 + Math.random() * 0.7 }; }
  return { x: raf.x + (Math.random() - 0.5) * 4, y: raf.y + (Math.random() - 0.5) * 4, espera: 0.5 };
}
// desenho: entra na fila de figuras igual aos amigos do multiplayer (jogo.js)
function figurasDosAmigos() {
  const S = amigos.ativo; if (!S) return [];
  const L = AMIGOS.luz, alfa = Math.max(0, Math.min(1, (S.t - L * 0.4) / (L * 0.5), (AMIGOS.dura - S.t - L * 0.1) / (L * 0.5))), lista = [];   // aparece e some dentro do raio de luz
  for (const A of S.lista) {
    const P = AMIGOS[A.quem], Anda = folhaDoOutro(A.quem, 'andando'); if (!Anda) continue;
    const golpe = (P.gira ? A.gira > 0 : A.golpe > 0 || (P.tiro && A.alvo)) && folhaDoOutro(A.quem, P.folha), corre = !golpe && A.andando && folhaDoOutro(A.quem, 'correndo');
    const F = golpe || corre || Anda; let quadro, linha = A.dir, espelhar = A.espelho, corpo = null;
    if (golpe && P.gira) { quadro = Math.floor(A.gira / (ESP_CFG.rafael.volta / 8)) % 8; linha = 0; espelhar = false; }
    else if (golpe && F.spr.colunas === 2) {   // Carlos: as duas pistolas, alternando as mãos, com o fogo por cima
      quadro = A.mao; const FG = P.fogo && folhaDoOutro(A.quem, P.fogo);
      if (FG && A.fogoT < ESP_CFG.carlos.fogo.dura) corpo = { spr: FG.spr, img: FG.img, quadro: A.mao, linha, espelhar, alfa };
    }
    else if (golpe) quadro = A.golpe > 0 ? Math.min(F.spr.colunas - 1, Math.floor((1 - A.golpe / (P.cada * 0.9)) * F.spr.colunas)) : 0;
    else quadro = A.andando ? 1 + Math.floor(A.passo / 0.45) % 4 : 0;
    lista.push({ spr: F.spr, img: F.img, quadro, linha, espelhar, x: A.x, y: A.y, escala: (CFG.tamanho[A.quem] || 1) * SPR_ANDA.altura_parado / Anda.spr.altura_parado, alfa, corpo });
  }
  return lista;
}
// por cima: a aura do especial 1 de cada um, os tiros/laser e o raio de luz branca da chegada e da saída
function desenharTirosAmigos() {
  const S = amigos.ativo; if (!S) return;
  const m = C.px_por_metro, L = AMIGOS.luz, lutando = S.t > L * 0.6 && S.t < AMIGOS.dura - L * 0.6;
  if (lutando) for (const A of S.lista) if (A.quem !== 'rafael' || A.gira > 0) auraDoEspecial({ quem: A.quem, g: A.gira, gira: A.gira > 0 }, A.x, A.y);
  ctx.save(); ctx.globalCompositeOperation = 'lighter'; ctx.lineCap = 'round';
  for (const T of amigos.tiros) {   // Carlos: risco dourado; Lucca: laser laranja da sobrecarga (lucca.js LASER_COR)
    const [x0, y0] = telaDe(T.x0, T.y0, 1.25), [x1, y1] = telaDe(T.x1, T.y1, 1.1), u = 1 - T.t / 0.1, LC = T.cor === 'laranja' ? LASER_COR.laranja : null;
    for (const [cor, lw] of LC ? [[LC.brilho, 0.22], [LC.meio, 0.1], [LC.miolo, 0.04]] : [['#ffb03a', 0.1], ['#fff2c0', 0.035]]) {
      ctx.globalAlpha = u * (lw > 0.15 ? 0.5 : 1); ctx.strokeStyle = cor; ctx.lineWidth = lw * m; ctx.beginPath(); ctx.moveTo(x0, y0); ctx.lineTo(x1, y1); ctx.stroke();
    }
  }
  for (const A of S.lista) {   // raio de luz: chegando (começo) e indo embora (fim); largura do corpo, do chão até o alto da tela
    const u = S.t < L ? S.t / L : S.t > AMIGOS.dura - L ? (AMIGOS.dura - S.t) / L : -1; if (u < 0) continue;
    const forca = Math.sin(Math.min(1, u) * Math.PI), [x, y] = telaDe(A.x, A.y), topo = cam.y - H / zoom / 2 - 50, larg = 0.95 * m;   // da largura do corpo
    for (const [w, a] of [[larg * 1.9, 0.35], [larg * 1.2, 0.85], [larg * 0.7, 1]]) {
      const g = ctx.createLinearGradient(x - w / 2, 0, x + w / 2, 0); g.addColorStop(0, 'rgba(255,255,255,0)'); g.addColorStop(0.5, `rgba(255,255,255,${a * forca})`); g.addColorStop(1, 'rgba(255,255,255,0)');
      ctx.globalAlpha = 1; ctx.fillStyle = g; ctx.fillRect(x - w / 2, topo, w, y - topo + 0.1 * m);
    }
    ctx.globalAlpha = forca * 0.8; ctx.fillStyle = '#ffffff'; ctx.beginPath(); ctx.ellipse(x, y, larg * 0.9, larg * 0.35, 0, 0, Math.PI * 2); ctx.fill();   // clarão no chão
  }
  ctx.restore();
}
if (elAmigos) elAmigos.addEventListener('pointerdown', e => { e.preventDefault(); e.stopPropagation(); chamarAmigos(); });
addEventListener('keydown', e => { if (!e.repeat && e.code === 'KeyQ' && jogando) chamarAmigos(); });
