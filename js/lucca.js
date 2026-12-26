// Paraíso dos Mortos — LUCCA, o menino ciborgue (Carlos 22/12).
// LASER no braço robô (ARMAS.laser, zumbis.js): não gasta munição, mata igual a pistola do Carlos e acerta de longe.
// CHAVINHA (#btLaser): ligada = sem arma na mão ele atira o laser; desligada = soca. Toda partida começa ligada.
// DRONE: segue o Lucca com um leve atraso e, a cada 3 s (Carlos 22/12), atira sozinho no zumbi mais perto; no especial NÃO atira.
// ESPECIAL "SOBRECARGA" (especial.js chama luccaEspecial): 8 s; APERTANDO o atacar (Carlos 22/12: nada sozinho) o laser sai 3x mais rápido,
// laranja, 70% de chance de matar na hora (o zumbi explode em sangue), e dá pra andar atirando (1,6x mais rápido).
// FINALIZAÇÃO (Carlos 22/12, 4 s, Lucca travado e sem levar dano): ergue o punho de ferro e uma BOLA laranja cresce pulsando no propulsor;
// pula armando o soco, cai de joelho socando o chão; a bola vira uma CÚPULA tecnológica que cresce até 15 m (2 s, da mão), joga os zumbis 2 m e eles caem virando esqueleto, com clarão e explosão:
// todo zumbi que ela pega vira esqueleto na hora e cai (o chefão leva um dano grande). Folha lucca-finalizacao (ferramentas/recortar_finalizacao.py).
// COMBO DE CHOQUE (Carlos 25/12): 5 mortes rápidas (cada uma até CHOQUE.janela s da anterior) e um zumbi perto = corre até ele e dá um soco de choque;
// o zumbi fica em pé tremendo, eletrificado, e o choque pula pro mais perto dele, e dele pro próximo (até 3). Chegou no último: mais 2 s e todos caem mortos.
// Sem zumbi perto na 5ª morte: o combo cancela e a conta recomeça. Não conta no especial nem na finalização; o chefão não leva; o Roberto só cai e levanta.
// SOCO LASER (Carlos 25/12): igual a voadora do Léo: correndo, segura o atacar 1,5 s e solta = soca no ar e sai um PUNHO de luz azul de 2 m, reto, na direção do
// zumbi mais perto; atravessa tudo e destrói todo zumbi no caminho (estoura em sangue) até sumir. O chefão só leva um dano grande.
// Usa raf, zumbis, ARMAS, alvoDoTiro, golpearZumbis, telaDe, ctx, C, tocarSom, esp/ESP_CFG (jogo.js, zumbis.js, armas.js, especial.js).
'use strict';

const LUCCA = {
  drone: { zumbido: 0.035, cada: 3, alcance: 8, segue: 2.2, atras: 1.1, lado: 0.9, altura: 2.1, tamanho: 0.75, balanca: 0.08 },   // s; m; segue = quão rápido alcança (maior = menos atraso)
  raio: { vel: 32, rastro: 0.5, some: 0.05,   // Carlos 22/12: uma BARRA de luz de ~50 cm que viaja até o zumbi (igual o tiro do drone)
          largura: 0.07, estoura: 0.22, faiscas: 7 },   // estoura = s da explosãozinha azul onde o laser bateu   // Carlos 22/12: o tiro VIAJA do braço até o zumbi, bem rápido (m/s), com um rastro de 'rastro' m; some = s apagando depois de chegar
  // finalização: s desde o fim do especial. Quadros da folha: 0-2 punho erguido (2 = agacha), 3-6 no ar, 7-9 socando o chão
  // Carlos 22/12 (noite): 20% mais rápida (era dura 4, soco 2,3)
  fim: { dura: 4 * 0.8, quadros: [0, 0.5, 1.15, 1.5, 1.7, 1.9, 2.1, 2.3, 2.45, 2.75].map(t => t * 0.8), soco: 2.3 * 0.8, pulo: 1.1, bola: 0.32,   // pulo = m a mais que o jogo sobe no meio do pulo; bola = raio da bola (m)
         // Carlos 22/12 (noite): nasce do tamanho da mão (mao m) e cresce até os 15 m (Carlos: 20 era grande) em 'cresce' s; quem ela encosta espirra sangue, voa 'joga' m em 'voa' s e cai virando esqueleto
         cupula: { raio: 15, mao: 0.15, cresce: 2, some: 1.1, altura: 0.45, chefao: 0.08, clarao: 0.35, joga: 2, voa: 0.45, sobe: 0.6 } },   // Carlos 22/12 (noite): no chefão tira só 8%   // m; s até os 20 m; s sumindo; altura = do domo (x o raio); chefao = parte da vida que tira
  // Carlos 22/12: o REATOR STARK LRN da mochila carrega o laser. 30 tiros; acabou, 5 s carregando e volta cheio (barrinha azul embaixo da energia). No especial não gasta.
  // Carlos 22/12 (noite): e vai carregando SEMPRE devagar, atirando ou não: 10% a cada 4 s ('aos poucos')
  bateria: { tiros: 30, recarga: 5, aosPoucos: 0.1 / 4 },   // aosPoucos = parte da bateria por segundo
};
const lucca = { laser: true, drone: null, raios: [], sangue: [], fim: null, img: null, propulsor: null, mira: null, miraT: 0, tiroT: 0,
  nTiro: 0, saidos: [], cupulas: [], bateria: 30, carregando: 0 };   // bateria = tiros que ainda tem; carregando = s que faltam pra encher   // saidos = meus tiros recentes (os amigos desenham: juntos.js); cupulas = a minha e as dos amigos (desenho)
const ehLucca = () => personagem === 'lucca';
const laserLigado = () => ehLucca() && lucca.laser;
const luccaTravado = () => !!lucca.fim;
const btLaser = document.getElementById('btLaser');

function mostrarChave() {
  document.getElementById('reator').hidden = !ehLucca();   // o compartimento do reator na mochila (só o Lucca)
  document.getElementById('bateriaHud').hidden = !ehLucca();   // a barrinha azul também só pro Lucca
  btLaser.hidden = !ehLucca(); btLaser.classList.toggle('ligado', lucca.laser);
  btLaser.setAttribute('aria-label', lucca.laser ? 'Laser ligado (toque pra socar)' : 'Soco (toque pra ligar o laser)');
}
btLaser.addEventListener('pointerdown', e => {
  e.preventDefault(); e.stopPropagation(); if (!ehLucca()) return;
  lucca.laser = !lucca.laser; mostrarChave(); mostrarMunicao(); tocarSom('chute', 0.25, null, 2.2);
});
// começo de partida (jogo.js trocarPersonagem / recomecar): chavinha ligada, drone ao lado, nada pendente
// a bateria do laser (armas.js atirar): gasta 1 por tiro fora do especial; false = sem carga (carregando)
function gastarBateria() {
  if (sobrecarga()) return true;
  if (lucca.carregando > 0) { if (!popups.some(p => p.bateria)) popups.push({ x: raf.x, y: raf.y, txt: 'reator carregando...', t: -0.4, cor: '#5fd4ff', bateria: true }); tocarSom('vazio', 0.5); return false; }
  if ((lucca.bateria -= 1) < 1) { lucca.bateria = 0; lucca.carregando = LUCCA.bateria.recarga; tocarSom('vazio', 0.7, null, 0.7); lucca.somRecarga = tocarArquivo('recarga', 0.8); }   // Carlos 22/12 (noite): o som de carregar dura os 5 s
  return true;
}
const elBateria = document.getElementById('bateriaHud'), elBat = elBateria.querySelector('i'), elCargaReator = document.querySelector('#reator .carga u');
let batMostrada = -1;
function mostrarBateria() {   // cheia/gastando: azul do tamanho dos tiros que restam; carregando: enche em 5 s, piscando
  elBateria.hidden = !ehLucca(); if (!ehLucca()) return;
  const B = LUCCA.bateria, u = lucca.carregando > 0 ? 1 - lucca.carregando / B.recarga : lucca.bateria / B.tiros, k = Math.round(u * 200) + (lucca.carregando > 0 ? 1000 : 0);
  if (k === batMostrada) return; batMostrada = k;
  elBat.style.width = elCargaReator.style.width = (u * 100).toFixed(1) + '%'; elBateria.classList.toggle('carregando', lucca.carregando > 0);
}
function prepararLucca() {
  pararChiado(carlosFim.ativo); carlosFim.ativo = null; carlosFim.explosoes.length = 0; carlosFim.marcas.length = 0; carlosFim.faiscas.length = 0; if (personagem === 'carlos' && !FOLISCA) carregarIsca(); leoVoa.ativo = leoVoa.carga = null; leoVoa.sangrando.length = 0; leoVoa.ossos.length = 0; pocasSangue.length = 0; leoFim.ativo = null; leoFim.voando.length = 0; leoFim.buracos.length = 0; leoFim.cacos.length = 0; leoFim.poeira.length = 0;   // finalização do Léo (leo.js)   // finalização do Carlos (carlos.js)
  prepararGolpesCarlos(); prepararGolpesRafael(); socoLaser.punhos.length = 0; choque.n = 0; choque.pronto = null; if (choque.ativo) for (const z of choque.ativo.presos) z.choque = null; choque.ativo = null; choque.claroes.length = 0;
  lucca.laser = true; lucca.drone = null; lucca.raios.length = 0; lucca.sangue.length = 0; lucca.cupulas.length = 0; lucca.saidos.length = 0; lucca.fim = null; if (lucca.somRecarga) { try { lucca.somRecarga.stop(); } catch (e) {} lucca.somRecarga = null; } raf.sobe = 0; lucca.bateria = LUCCA.bateria.tiros; lucca.carregando = 0; mostrarChave(); mostrarBateria();
  if (ehLucca()) pecasDoLucca();
}
let pecasPedidas = false;
function pecasDoLucca() {   // drone e propulsor: pra mim ou pra um amigo que joga de Lucca (juntos.js)
  if (pecasPedidas) return; pecasPedidas = true;
  carregar(`assets/lucca/drone.${EXT_DESENHO}`).then(im => { lucca.img = im; }).catch(() => {});
  carregar(`assets/lucca/punho-laser.${EXT_DESENHO}`).then(im => { socoLaser.img = im; }).catch(() => {});
  Promise.all([carregar(`assets/lucca/lucca-propulsor.${EXT_DESENHO}`), buscar('assets/lucca/lucca-propulsor.json', 'json')]).then(([img, spr]) => { lucca.propulsor = { img, spr }; }).catch(() => { pecasPedidas = false; });
}

// risco azul do tiro (do braço ou do drone) até o zumbi, ou até o alcance na frente
// Carlos 22/12: laser azul no normal; no especial (SOBRECARGA) tudo LARANJA: feixe, explosãozinha, fogo da saída e o brilho (drone também)
const LASER_COR = {
  azul:    { brilho: '#1a8cff', meio: '#5ae8ff', miolo: '#eaffff', anel: '#9af4ff', c0: '235,255,255', c1: '90,232,255', c2: '20,120,255' },
  laranja: { brilho: '#ff5a0a', meio: '#ffa030', miolo: '#fff2d8', anel: '#ffc070', c0: '255,248,225', c1: '255,160,48', c2: '255,70,0' },
};
const sobrecarga = () => !!(esp.ativo && esp.ativo.quem === 'lucca');
// SEGUE O ZUMBI (Carlos 22/12): a barra vai até onde o zumbi ESTÁ (se ele andar, ela corrige) e o golpe só acontece quando ela chega (aoChegar)
function luccaRaio(x0, y0, z0, alvo, forte = false, doDrone = false, aoChegar = null) {
  const alcance = ARMAS.laser.alcance;
  let x1, y1, z1 = 1;
  if (alvo) { x1 = alvo.x; y1 = alvo.y; }
  else { const [fx, fy] = frenteDoRafael(); x1 = x0 + fx * alcance; y1 = y0 + fy * alcance; z1 = z0; }
  const dist = Math.hypot(x1 - x0, y1 - y0) || 0.1, r = { x0, y0, z0, x1, y1, z1, t: 0, forte, dist, alvo, cor: LASER_COR[sobrecarga() ? 'laranja' : 'azul'], aoChegar, anda: 0, chegouT: null };
  // REGRA do Carlos (22/12): o feixe NASCE na ponta do propulsor no instante do tiro e daí vai sozinho, reto, até o zumbi. Se o Lucca andar
  // depois, o feixe não vai junto: o ponto de saída fica preso no chão do mapa (r.preso), não nele. Fica preso no 1º desenho depois do tiro.
  if (!doDrone) { lucca.mira = alvo; lucca.miraT = performance.now() / 1000; lucca.tiroT = lucca.miraT; r.braco = true; r.h = raf.agachado ? 0.8 : 1.1; }
  lucca.raios.push(r);
  if (typeof juntos !== 'undefined' && juntos.ativo) lucca.saidos.push({ n: ++lucca.nTiro, t: performance.now(), d: [cm(x0), cm(y0), cm(z0), cm(x1), cm(y1), cm(r.h || z1), (forte ? 1 : 0) + (doDrone ? 2 : 0)] });
}
// MULTIPLAYER (juntos.js): meus tiros dos últimos 0,6 s vão junto com a minha posição (10x por segundo); o amigo desenha os que ainda não viu
function tirosParaRede() {
  const agora = performance.now(); while (lucca.saidos.length && agora - lucca.saidos[0].t > 600) lucca.saidos.shift();
  return lucca.saidos.length ? lucca.saidos.map(s => [s.n, ...s.d]) : null;
}
const droneParaRede = () => ehLucca() && lucca.drone && !raf.morto ? [cm(lucca.drone.x), cm(lucca.drone.y), lucca.drone.olha] : null;
function luccaDoAmigo(o, lz, dr) {   // chegou notícia de um amigo Lucca: tiros novos viram raios aqui (só desenho e som; quem acerta é ele)
  if (o.quem !== 'lucca') return;
  pecasDoLucca();
  if (dr) { if (!o.drone) o.drone = { x: dr[0] / 100, y: dr[1] / 100, t: 0 }; Object.assign(o.drone, { tx: dr[0] / 100, ty: dr[1] / 100, olha: dr[2] || 1 }); } else o.drone = null;
  if (!lz) return;
  const maior = Math.max(...lz.map(s => s[0])); if (o.lzN === undefined || maior < o.lzN) o.lzN = maior - lz.length;   // primeira notícia, ou ele recomeçou
  for (const [n, x0, y0, z0, x1, y1, h, fl] of lz) {
    if (n <= o.lzN) continue;
    const r = { x0: x0 / 100, y0: y0 / 100, z0: z0 / 100, x1: x1 / 100, y1: y1 / 100, z1: h / 100, h: h / 100, t: 0, forte: !!(fl & 1), alvo: null, cor: LASER_COR[fl & 1 ? 'laranja' : 'azul'], aoChegar: null, anda: 0, chegouT: null, copia: true };
    r.dist = Math.max(0.1, Math.hypot(r.x1 - r.x0, r.y1 - r.y0));
    if (!(fl & 2)) { r.braco = true; r.de = o; o.mira = { x: r.x1, y: r.y1 }; o.miraT = o.tiroT = performance.now() / 1000; }
    lucca.raios.push(r);
    if (Math.hypot(r.x0 - raf.x, r.y0 - raf.y) < 18) r.forte ? somLaserEspecial(0.7) : somBlaster(0.7);
  }
  o.lzN = maior;
}
// cúpula de um amigo Lucca (recado 'CU', juntos.js): só o desenho, o clarão e o som (quem mata é ele)
function cupulaDoAmigo(r) { abrirCupula(r.x / 100, r.y / 100, true); }
// zumbi morto pelo ESPECIAL (Carlos 22/12): quando o laser chega, ele vira na hora uma SILHUETA DE SANGUE brilhando e explode em sangue pra todo lado
// (não sobra corpo). Até o laser chegar, continua em pé do jeito que estava (f0 = o desenho dele antes do tiro). espera = s até o laser chegar.
const SANGUE = { silhueta: 0.14, dura: 0.7, gotas: 34, vel: [2.5, 6.5], peso: 9 };
function explodirEmSangue(z, f0, espera) {
  if (ZTIPOS[z.tipo].chefe || z.estado !== 'morto' || !f0) return;
  z.desintegrado = true;   // figuraZumbi não desenha mais ele (zumbis.js)
  const gotas = []; for (let i = 0; i < SANGUE.gotas; i++) { const a = Math.random() * Math.PI * 2, v = SANGUE.vel[0] + Math.random() * (SANGUE.vel[1] - SANGUE.vel[0]); gotas.push({ dx: Math.cos(a) * v, dy: Math.sin(a) * v * 0.8 - 2.2, h: 0.3 + Math.random() * 1.1, r: 0.025 + Math.random() * 0.05 }); }
  lucca.sangue.push({ f: f0, x: z.x, y: z.y, t: -espera, gotas, chao: false });
}

// a cada quadro (jogo.js), depois do movimento
function atualizarLucca(dt) {
  for (let i = lucca.raios.length - 1; i >= 0; i--) {
    const r = lucca.raios[i]; r.t += dt;
    if (r.chegouT === null) {
      if (r.alvo) { r.x1 = r.alvo.x; r.y1 = r.alvo.y; }   // o zumbi andou: a barra vai pra onde ele está agora
      r.dist = Math.max(0.1, Math.hypot(r.x1 - r.x0, r.y1 - r.y0)); r.anda += LUCCA.raio.vel * dt;
      if (r.anda >= r.dist) { r.chegouT = r.t; if (r.aoChegar) r.aoChegar(); }   // chegou: aí sim o golpe
    }
    if (r.chegouT !== null && r.t - r.chegouT > LUCCA.raio.some + LUCCA.raio.estoura || r.t > 4) lucca.raios.splice(i, 1);
  }
  for (let i = lucca.sangue.length - 1; i >= 0; i--) { const s = lucca.sangue[i]; s.t += dt;
    if (s.t >= 0 && !s.chao) { s.chao = true; for (let k = 0; k < 5; k++) { const a = k * Math.PI * 2 / 5 + Math.random(); sangrar(s.x, s.y, Math.cos(a), Math.sin(a), true); } }   // sangue no chão em volta
    if (s.para && !s.poca0 && s.t >= s.para + s.cai * 0.7) { s.poca0 = true; pocaDeSangue(s.x, s.y, s.poca); }   // voadora do Léo (leo.js): a silhueta caiu e virou poça
    if (s.t > (s.para ? Math.max(SANGUE.dura, s.para + s.cai) : SANGUE.dura)) lucca.sangue.splice(i, 1); }
  atualizarCupulas(dt); atualizarChoque(dt); atualizarSocoLaser(dt);
  if (typeof juntos !== 'undefined' && juntos.ativo) for (const o of Object.values(juntos.outros)) if (o.drone) {   // drone do amigo: anda suave até onde ele mandou
    const d = o.drone, k = 1 - Math.exp(-8 * dt); d.x += (d.tx - d.x) * k; d.y += (d.ty - d.y) * k; d.t += dt; }
  if (!ehLucca() || !jogando) return;
  if (lucca.carregando > 0 && (lucca.carregando -= dt) <= 0) { lucca.carregando = 0; lucca.bateria = LUCCA.bateria.tiros; lucca.somRecarga = null; tocarSom('cura', 0.35, null, 1.6); }
  else if (!lucca.carregando) lucca.bateria = Math.min(LUCCA.bateria.tiros, lucca.bateria + LUCCA.bateria.tiros * LUCCA.bateria.aosPoucos * dt);   // o reator enche devagar o tempo todo
  mostrarBateria();
  atualizarDrone(dt); atualizarFinalizacao(dt);
  if (lucca.drone && !raf.morto) zumbidoDrone(LUCCA.drone.zumbido);
}
function atualizarDrone(dt) {
  const D = LUCCA.drone, [fx, fy] = frenteDoRafael();
  const alvoX = raf.x - fx * D.atras + fy * D.lado, alvoY = raf.y - fy * D.atras - fx * D.lado;   // atrás e de lado
  const d = lucca.drone || (lucca.drone = { x: alvoX, y: alvoY, prox: D.cada, t: 0, olha: 1 });
  const k = 1 - Math.exp(-D.segue * dt); d.x += (alvoX - d.x) * k; d.y += (alvoY - d.y) * k; d.t += dt;
  if (raf.morto || lucca.fim || pausado()) return;
  if (sobrecarga()) { d.prox = Math.max(d.prox, 0.5); return; }   // especial: o drone espera (volta a atirar logo depois)
  if ((d.prox -= dt) > 0) return;
  let alvo = null, melhor = D.alcance;   // o zumbi mais perto do Lucca que o drone enxerga
  for (const z of zumbis) {
    if (!apanhavel(z)) continue;
    const dz = Math.hypot(z.x - raf.x, z.y - raf.y);
    if (dz < melhor && linhaLivre(d.x, d.y, z.x, z.y)) { melhor = dz; alvo = z; }
  }
  if (!alvo) { d.prox = 0.25; return; }   // ninguém perto: olha de novo logo
  d.prox = D.cada; d.olha = alvo.x - d.x >= 0 ? 1 : -1;
  luccaRaio(d.x, d.y, D.altura, alvo, false, true, () => { if (alvo.estado !== 'morto') golpearZumbis(0, 0, alvo, { ...ARMAS.laser, alcance: 99, drone: true }); }); somLaser();
}

// ESPECIAL (especial.js): APERTANDO o atacar (um toque = um tiro, segurando = vai atirando), tiros 3x mais rápidos no zumbi mais perto
// (ninguém no alcance: pra frente); dá pra andar 1,6x mais rápido ATIRANDO (folha andando-laser, Carlos 22/12)
function luccaEspecial(A, dt) {
  const K = ESP_CFG.lucca, L = ARMAS.laser, cada = L.tempo / K.ritmo;
  if (A.t >= K.dura - 0.5 && !A.somFim) { A.somFim = true; tocarArquivo('finalizacao', 0.7); }   // volume 70   // Carlos 22/12 (noite): o som da finalização (nave caindo) começa 0,5 s antes de ele erguer o punho
  if (A.t >= K.dura) { terminarEspecial(); comecarFinalizacao(); return; }
  const m = lucca.mira; if (raf.andando && m && m.estado !== 'morto' && performance.now() / 1000 - lucca.miraT < 0.5) virarPro(m);   // andando atirando: o corpo fica virado pro zumbi (as pernas andam)
  if (A.g < A.prox || !(apertandoAtaque() || A.pedido)) return;
  A.pedido = false; A.prox = A.g + cada; A.tiroT = A.t;
  const z = alvoDoTiro(L.alcance); if (z) virarPro(z);
  if (!raf.andando) raf.soco = { t: 0, arma: { ...L, tempo: cada }, alvo: z, anda: true };   // parado: a pose do tiro (andando, as pernas andam)
  clarao = TIRO.clarao; const [bx, by, bz] = bocaDaArma(L);
  luccaRaio(bx, by, bz, z, true, false, z ? () => {   // quando a barra chega: golpe; se morreu, vira sangue
    if (z.estado === 'morto') return; const f0 = figuraZumbi(z);
    golpearZumbis(0, 0, z, { ...L, doEspecial: true, headshot: z.tipo === 'gordo' || ehChefe(z) ? 0 : K.mata, critico: 'CRÍTICO!', danoChefe: L.danoChefe * K.chefe });   // chefe: Carlos 24/12, +15% no chefão   // Carlos 23/12: 40% de matar com 1 tiro (o Roberto e o chefão não: Carlos 23/12, equilíbrio)
    if (z.estado === 'morto') explodirEmSangue(z, f0, 0);
  } : null);
  contarTiro(L); somLaserEspecial(); fazerBarulho(raf.x, raf.y, ZCFG.barulho.tiro * (passiva().barulho || 1));
}

// COMBO DE CHOQUE (Carlos 25/12): ver o começo do arquivo. Os zumbis presos (z.choque) ficam parados (zumbis.js atualizarUm) e tremendo (figuraZumbi)
const CHOQUE = { mortes: 5, janela: 3, alcance: 5, corre: 12, salto: 5, quantos: 3, pula: 0.3, dura: 2, zap: 0.42, espera: 0.8, roberto: 2 };   // janela: s entre uma morte e outra; alcance: m até o zumbi do soco; corre: m/s indo até ele; salto: m do choque pular; pula: s entre um pulo e outro; espera: s esperando o golpe que estava no meio acabar
const choque = { n: 0, ultima: -99, relogio: 0, pronto: null, ativo: null, claroes: [] };
const ARMA_CHOQUE = { ...ARMAS.soco, nome: 'choque', tempo: 0.4, pose: 'soco', aoGolpe: z => socoDeChoque(z) };
const presoNoChoque = z => apanhavel(z) && !ehChefe(z) && !usandoPoder(z);
function zumbiPraChoque(x, y, r) {
  let alvo = null; for (const z of zumbis) { if (!presoNoChoque(z)) continue; const d = Math.hypot(z.x - x, z.y - y); if (d < r && linhaLivre(x, y, z.x, z.y)) { r = d; alvo = z; } }
  return alvo;
}
function luccaMatou(z) {   // poderes.js morrerZumbi: toda morte enquanto joga de Lucca
  if (!ehLucca() || z.doChoque || choque.ativo || choque.pronto !== null || (raf.soco && raf.soco.arma === ARMA_CHOQUE) || sobrecarga() || lucca.fim) return;
  if (choque.relogio - choque.ultima > CHOQUE.janela) choque.n = 0;
  choque.ultima = choque.relogio;
  if (++choque.n >= CHOQUE.mortes) { choque.n = 0; choque.pronto = choque.relogio; }
}
function atualizarChoque(dt) {
  choque.relogio += dt;
  for (let i = choque.claroes.length - 1; i >= 0; i--) if ((choque.claroes[i].t += dt) > 0.4) choque.claroes.splice(i, 1);
  if (choque.pronto !== null) {
    if (!ehLucca() || raf.morto || lucca.fim || raf.tonto > 0 || choque.relogio - choque.pronto > CHOQUE.espera) choque.pronto = null;
    else if (!raf.soco && !raf.chute) {
      choque.pronto = null; const z = zumbiPraChoque(raf.x, raf.y, CHOQUE.alcance);   // ninguém perto: cancela (a conta já recomeçou)
      if (z) {
        const falta = Math.hypot(z.x - raf.x, z.y - raf.y) - distGolpe(z);
        raf.soco = { t: 0, arma: ARMA_CHOQUE, mao: raf.mao, alvo: z, indo: falta > 0.03, corre: falta > 0.35, vel: CHOQUE.corre }; raf.guarda = 0; virarPro(z);
        popups.push({ x: raf.x, y: raf.y, txt: 'CHOQUE!', t: -0.4, cor: '#5fd4ff' }); tocarSom('vento', 0.7, null, 1.3);
      }
    }
  }
  const A = choque.ativo; if (!A) return;
  A.t += dt; for (const z of A.presos) if (z.choque) z.choque.t += dt; for (const a of A.arcos) a.t += dt;
  if (A.fim === null && A.t >= A.prox) {   // o choque pula pro zumbi mais perto do último
    const ult = A.presos[A.presos.length - 1], prox = zumbiPraChoque(ult.x, ult.y, CHOQUE.salto);
    if (prox) { prenderNoChoque(prox, ult); A.prox = A.t + CHOQUE.pula; if (A.presos.length >= CHOQUE.quantos) A.fim = A.t; }
    else A.fim = A.t;   // não tem mais ninguém: para nos que pegou
  }
  if ((A.zap -= dt) <= 0) { A.zap = CHOQUE.zap; tocarSom('choque', 0.55, A.presos[Math.floor(Math.random() * A.presos.length)], 0.85 + Math.random() * 0.35); }
  if (A.fim !== null && A.t >= A.fim + CHOQUE.dura) {   // 2 s depois do último: caem mortos
    for (const z of A.presos) {
      const vivo = z.choque && z.estado !== 'morto'; z.choque = null; if (!vivo) continue;
      choque.claroes.push({ x: z.x, y: z.y, t: 0 });
      if (z.tipo === 'gordo') {   // Carlos 25/12: o Roberto só cai e levanta (não morre)
        const T = ZTIPOS[z.tipo], dx = z.x - raf.x, dy = z.y - raf.y, d = Math.hypot(dx, dy) || 1;
        if (folhaDoChao(T)) z.acao = { tipo: 'apanha', empurra: 0.3 / ZCFG.empurrao, dura: 0.6 / ZCFG.tempoApanha, sobe: 0.15, t: 0, nx: -dx / d, ny: -dy / d, derruba: true, semDano: true, chaoDura: CHOQUE.roberto };   // fica 2 s caído (Carlos 25/12)
        tocarSom('zdor', 0.6, z); continue;
      }
      z.doChoque = true; creditarMorte(z); z.dano = 1; morrerZumbi(z); tocarSom('zmorte', 0.5, z);
    }
    choque.ativo = null;
  }
}
function prenderNoChoque(z, de) {
  Object.assign(z, { choque: { t: 0 }, acao: null, chao: null, alto: 0, encarando: false, quadro: 0 }); if (z.estado === 'acordando') z.estado = 'cacando';
  const A = choque.ativo; A.presos.push(z); A.arcos.push({ de, z, t: 0 });
  tocarSom('choque', 0.9, z, 0.9 + Math.random() * 0.3);
}
function socoDeChoque(z) {   // jogo.js: o braço esticou
  if (!z || !presoNoChoque(z) || Math.hypot(z.x - raf.x, z.y - raf.y) > ARMAS.soco.alcance + 0.8) z = zumbiPraChoque(raf.x, raf.y, ARMAS.soco.alcance + 0.8);
  if (!z) return;
  choque.ativo = { t: 0, presos: [], arcos: [], prox: CHOQUE.pula, fim: null, zap: CHOQUE.zap };
  prenderNoChoque(z, null); tocarSom('pancada', 0.7, z, 1.3); vibrar(80); tremor = Math.max(tremor, 0.25); sangrar(z.x, z.y, z.x - raf.x, z.y - raf.y);
}
// SOCO LASER (ver o começo do arquivo): o punho anda reto PUNHO.vel m/s até PUNHO.longe m (some nos últimos PUNHO.some m)
const PUNHO = { mira: 12, vel: 16, longe: 30, some: 4, tamanho: 4.8, raio: 1.5, altura: 1.1, chefao: 0.1 };   // mira: m pra achar o zumbi mais perto; tamanho: m de largura do desenho (Carlos 25/12: mão de ~3 m pra pegar muitos zumbis; o resto é o rastro); raio: m de quem ele pega
const socoLaser = { punhos: [], img: null };
const ARMA_SOCO_LASER = { ...ARMAS.soco, nome: 'soco laser', tempo: 0.35, pose: 'soco', aoGolpe: () => soltarPunho() };
function comecarSocoLaser() {   // leo.js atualizarVoadora: soltou o botão carregado
  let alvo = null, melhor = PUNHO.mira;
  for (const z of zumbis) { if (!apanhavel(z) || z.porta) continue; const d = Math.hypot(z.x - raf.x, z.y - raf.y); if (d < melhor) { melhor = d; alvo = z; } }
  const [fx, fy] = frenteDoRafael(), ux = alvo ? (alvo.x - raf.x) / (melhor || 1) : fx, uy = alvo ? (alvo.y - raf.y) / (melhor || 1) : fy, d = Math.hypot(ux, uy) || 1;
  virarPro({ x: raf.x + ux, y: raf.y + uy });
  raf.soco = { t: 0, arma: ARMA_SOCO_LASER, mao: raf.mao, alvo: null, ux: ux / d, uy: uy / d }; raf.guarda = 0;
}
function soltarPunho() {   // jogo.js: o braço esticou
  const S = raf.soco; if (!S) return;
  socoLaser.punhos.push({ x: raf.x + S.ux * 0.6, y: raf.y + S.uy * 0.6, ux: S.ux, uy: S.uy, foi: 0, t: 0, pegos: new Set() });
  somLaserEspecial(); tocarSom('vento', 0.9, null, 0.7); tremor = Math.max(tremor, 0.2); vibrar(60); fazerBarulho(raf.x, raf.y, ZCFG.barulho.tiro);
}
function atualizarSocoLaser(dt) {
  for (let i = socoLaser.punhos.length - 1; i >= 0; i--) {
    const P = socoLaser.punhos[i], passo = PUNHO.vel * dt; P.t += dt; P.foi += passo; P.x += P.ux * passo; P.y += P.uy * passo;
    for (const z of zumbis) {   // atravessa tudo: quem estiver perto do punho estoura
      if (P.pegos.has(z) || z.estado === 'morto' || z.esperaFolha || z.levado || z.ossoVoa || z.estado === 'dormindo' || z.estado === 'saindo') continue;
      if (Math.hypot(z.x - P.x, z.y - P.y) > PUNHO.raio + (ZTIPOS[z.tipo].raio || ZCFG.raio)) continue;
      P.pegos.add(z); socarComPunho(z, P);
    }
    if (P.foi >= PUNHO.longe) socoLaser.punhos.splice(i, 1);
  }
}
function socarComPunho(z, P) {
  if (ehChefe(z)) { z.dano += PUNHO.chefao; z.brilho = CHEFE.brilho; z.ladoBrilho = Math.random() - 0.5; tocarSom('pancada', 0.8, z, 1.2); if (z.dano > 0.999) { creditarMorte(z); morrerZumbi(z); } return; }   // o chefão: só dano
  const f0 = figuraZumbi(z); z.choque = null; z.acao = null; z.chao = null; creditarMorte(z); z.dano = 1; morrerZumbi(z); explodirEmSangue(z, f0, 0);
  sangrar(z.x, z.y, P.ux, P.uy, true); tocarSom('zmorte', 0.5, z); tocarSom('soco', 0.6, z, 0.8);
}
function desenharSocoLaser(ppm) {   // dentro do 'lighter' de desenharLucca: o desenho do punho (fundo preto) some no 'lighter'
  const C2 = leoVoa.carga;
  if (ehLucca() && C2 && C2.pronta && !raf.morto) {   // carregado: brilho azul pulsando no Lucca
    const [cx, cy] = telaDe(raf.x, raf.y, 1), R = 0.7 * ppm, g = ctx.createRadialGradient(cx, cy, 0, cx, cy, R);
    g.addColorStop(0, 'rgba(120,220,255,0.35)'); g.addColorStop(1, 'rgba(20,100,255,0)'); ctx.globalAlpha = 0.6 + 0.4 * Math.sin(performance.now() / 70); ctx.fillStyle = g; ctx.beginPath(); ctx.arc(cx, cy, R, 0, Math.PI * 2); ctx.fill();
  }
  for (const P of socoLaser.punhos) {
    const [x, y] = telaDe(P.x, P.y, PUNHO.altura), [x2, y2] = telaDe(P.x + P.ux, P.y + P.uy, PUNHO.altura), ang = Math.atan2(y2 - y, x2 - x);
    const a = Math.min(1, P.t / 0.06, (PUNHO.longe - P.foi) / PUNHO.some), L = PUNHO.tamanho * ppm;
    ctx.save(); ctx.translate(x, y); ctx.rotate(ang); if (Math.abs(ang) > Math.PI / 2) ctx.scale(1, -1);   // indo pra esquerda: vira de ponta-cabeça pra os dedos ficarem em cima
    for (let k = 1; k <= 4; k++) {   // rastro
      ctx.globalAlpha = a * 0.18 * (5 - k) / 4; const im = socoLaser.img;
      if (im) ctx.drawImage(im, -L / 2 - k * 0.35 * ppm, -L * im.height / im.width / 2, L, L * im.height / im.width);
    }
    ctx.globalAlpha = a;
    if (socoLaser.img) { const im = socoLaser.img, h = L * im.height / im.width; ctx.drawImage(im, -L / 2, -h / 2, L, h); }
    else { ctx.strokeStyle = '#5ae8ff'; ctx.lineWidth = 0.06 * ppm; ctx.beginPath(); ctx.arc(0, 0, L * 0.35, 0, Math.PI * 2); ctx.stroke(); }   // o desenho ainda não chegou
    ctx.restore();
  }
}
// desenho: raios pulando no corpo de cada um, o raio de um pro outro e o clarão quando caem
function raioEletrico(x0, y0, x1, y1, ppm, larg, a) {
  const dx = x1 - x0, dy = y1 - y0, L = Math.hypot(dx, dy) || 1, nx = -dy / L, ny = dx / L, n = 7, P = [[x0, y0]];
  for (let i = 1; i < n; i++) { const o = (Math.random() - 0.5) * Math.min(L * 0.35, 0.45 * ppm); P.push([x0 + dx * i / n + nx * o, y0 + dy * i / n + ny * o]); }
  P.push([x1, y1]);
  for (const [w, c, al] of [[larg * 3, '#1a8cff', 0.35], [larg, '#5ae8ff', 0.9], [larg * 0.4, '#eaffff', 1]]) {
    ctx.globalAlpha = al * a; ctx.strokeStyle = c; ctx.lineWidth = w; ctx.beginPath(); P.forEach(([x, y], i) => i ? ctx.lineTo(x, y) : ctx.moveTo(x, y)); ctx.stroke();
  }
}
const alturaChoque = z => (ZTIPOS[z.tipo].escala || 1) * (z.tipo === 'bebe' ? 0.35 : z.tipo === 'arrasta' ? 0.55 : 1);   // os raios do tamanho do corpo (o bebê e o que se arrasta são baixos)
function desenharChoque(ppm) {   // dentro do 'lighter' de desenharLucca
  const A = choque.ativo;
  if (A) {
    for (const z of A.presos) {
      if (!z.choque || z.estado === 'morto') continue;
      const e = alturaChoque(z), [cx, cy] = telaDe(z.x, z.y, 0.95 * e), R = 0.75 * e * ppm, g = ctx.createRadialGradient(cx, cy, 0, cx, cy, R);
      g.addColorStop(0, 'rgba(160,240,255,0.45)'); g.addColorStop(0.5, 'rgba(40,150,255,0.25)'); g.addColorStop(1, 'rgba(20,80,255,0)');
      ctx.globalAlpha = 0.7 + 0.3 * Math.random(); ctx.fillStyle = g; ctx.beginPath(); ctx.arc(cx, cy, R, 0, Math.PI * 2); ctx.fill();
      for (let k = 0; k < 3; k++) {   // raios pulando pelo corpo
        const [ax, ay] = telaDe(z.x + (Math.random() - 0.5) * 0.6 * e, z.y, (0.2 + Math.random() * 0.7) * e), [bx, by] = telaDe(z.x + (Math.random() - 0.5) * 0.6 * e, z.y, (0.9 + Math.random() * 0.9) * e);
        raioEletrico(ax, ay, bx, by, ppm * 0.5, 0.025 * ppm, 0.9);
      }
    }
    for (const a of A.arcos) {   // de um pro outro: cresce em 0,1 s e fica estalando enquanto durar
      if (!a.de || !a.z.choque) continue;
      const [ax, ay] = telaDe(a.de.x, a.de.y, 1.1 * alturaChoque(a.de)), [bx, by] = telaDe(a.z.x, a.z.y, 1.1 * alturaChoque(a.z)), u = Math.min(1, a.t / 0.1);
      raioEletrico(ax, ay, ax + (bx - ax) * u, ay + (by - ay) * u, ppm, 0.04 * ppm, 1);
    }
    const a0 = A.arcos[0];
    if (a0 && a0.t < 0.25) { const [cx, cy] = telaDe(a0.z.x, a0.z.y, 1.1), u = a0.t / 0.25; estourinho(cx, cy, u, { cor: LASER_COR.azul, forte: true, fa: a0.fa || (a0.fa = Array.from({ length: 9 }, () => Math.random() * 6.283)) }, ppm * 2); }   // o soco: estouro azul
  }
  for (const c of choque.claroes) {   // caiu morto: clarão azul
    const u = c.t / 0.4, [cx, cy] = telaDe(c.x, c.y, 0.9), R = (0.6 + 0.8 * u) * ppm, g = ctx.createRadialGradient(cx, cy, 0, cx, cy, R);
    g.addColorStop(0, `rgba(235,255,255,${0.8 * (1 - u)})`); g.addColorStop(0.5, `rgba(90,232,255,${0.45 * (1 - u)})`); g.addColorStop(1, 'rgba(20,120,255,0)');
    ctx.globalAlpha = 1; ctx.fillStyle = g; ctx.beginPath(); ctx.arc(cx, cy, R, 0, Math.PI * 2); ctx.fill();
  }
}

// FINALIZAÇÃO (4 s): punho erguido com a bola crescendo, pulo, soco no chão, cúpula
function comecarFinalizacao() {
  if (raf.morto) return;
  aquecerMortes(); lucca.fim = { t: 0, socou: false }; raf.soco = null; raf.chute = null; raf.dir = 1; raf.espelho = false;   // de frente pra câmera (baixo-direita)
  tocarSom('cura', 0.8, null, 0.6);
}
const quadroDaFinalizacao = t => { const Q = LUCCA.fim.quadros; let q = 0; while (q < Q.length - 1 && t >= Q[q + 1]) q++; return q; };
function atualizarFinalizacao(dt) {
  const F = lucca.fim; if (!F) return;
  if (raf.morto) { lucca.fim = null; raf.sobe = 0; return; }
  const P = LUCCA.fim; F.t += dt; raf.dir = 1; raf.espelho = false;
  const ini = P.quadros[3], u = (F.t - ini) / (P.soco - ini);   // no ar: sobe e desce num arco
  raf.sobe = u > 0 && u < 1 ? Math.sin(u * Math.PI) * P.pulo : 0;
  if (F.t < P.soco && Math.floor(F.t * 8) !== Math.floor((F.t - dt) * 8)) zumbidoCarga(F.t / P.soco);
  if (!F.socou && F.t >= P.soco) {   // SOCOU O CHÃO: a bola vira a cúpula
    F.socou = true; abrirCupula(raf.x, raf.y, false);
    if (typeof juntos !== 'undefined' && juntos.ativo) avisarMundo({ t: 'CU', x: cm(raf.x), y: cm(raf.y) });
  }
  if (F.socou && !F.somImpacto && F.t >= P.soco + 0.2) { F.somImpacto = true; tocarArquivo('impacto', 1); }   // Carlos 22/12 (noite): a explosão 0,2 s depois do soco, volume 100, junto com o som da nave
  if (F.t >= P.dura) { lucca.fim = null; raf.sobe = 0; }
}
function zumbidoCarga(u) { tocarSom('vento', 0.25 + 0.35 * u, null, 0.6 + u); }   // a bola carregando: um zumbido que vai subindo
function abrirCupula(x, y, copia) {
  lucca.cupulas.push({ x, y, t: 0, copia, pegos: new Set() });
  const dr = Math.hypot(raf.x - x, raf.y - y);
  tocarSom('explosao', 1, { x, y }, 0.7); tocarSom('explosao', 0.8, { x, y }, 0.45);   // estrondo grave
  tremor = Math.max(tremor, Math.max(0.4, 0.9 - dr / 40)); if (!copia) { vibrar(700); fazerBarulho(x, y, ZCFG.barulho.tiro * 2); }
}
function atualizarCupulas(dt) {
  const C2 = LUCCA.fim.cupula;
  for (let i = lucca.cupulas.length - 1; i >= 0; i--) {
    const c = lucca.cupulas[i]; c.t += dt;
    if (c.t > C2.cresce + C2.some) { lucca.cupulas.splice(i, 1); continue; }
    if (c.copia || c.t > C2.cresce + 0.05) continue;
    const R = C2.raio * raioDaCupula(c.t);   // quem a borda alcança vira esqueleto na hora
    for (const z of zumbis) {
      if (z.estado === 'morto' || c.pegos.has(z) || Math.hypot(z.x - c.x, z.y - c.y) > R) continue;
      c.pegos.add(z); jogarVirandoEsqueleto(z, c.x, c.y, C2);   // poderes.js
    }
  }
}
const raioDaCupula = t => { const C2 = LUCCA.fim.cupula, k0 = C2.mao / C2.raio, u = Math.min(1, t / C2.cresce); return k0 + (1 - k0) * (1 - (1 - u) ** 1.4); };   // da mão até o máximo em 2 s, quase constante (freia só um pouco no fim)

// PROPULSOR GIRANDO (Carlos 22/12): o laser tem que sair na linha do propulsor e chegar no zumbi, esteja onde estiver. O braço fica como está nas
// poses (8 direções); só o propulsor é peça separada (lucca-propulsor.png, deitado apontando pra direita: 'pivo' = onde gira, 'ponta' = bico),
// preso no ENCAIXE do antebraço (medido em cada quadro das folhas atirando-laser*: 'encaixe' no .json, então vai junto com o braço)
// e girado até o zumbi, em qualquer ângulo. Encurta quando aponta pra câmera ou pra longe dela (perspectiva).
let PERSP_MAX = 0;
// folhas com o braço esticado e o encaixe medido: atirando-laser* (parado) e andando-laser* (andando atirando no especial)
const folhaDoLaser = n => !!n && (n.startsWith('atirando-laser') || n.startsWith('andando-laser'));
function propulsorDoLucca() {
  const nf = raf.folhaReal || raf.folha; if (!ehLucca() || !FOL[nf]) return null;   // folhaReal: com o -esq (a folha que está desenhada de verdade)
  return propulsorCom({ S: FOL[nf].spr, nome: nf, linha: raf.linha, quadro: raf.quadro, T: raf.tela, x: raf.x, y: raf.y, agachado: raf.agachado, mira: lucca.mira, miraT: lucca.miraT, tiroT: lucca.tiroT, frente: frenteDoRafael });
}
// o mesmo propulsor num amigo que joga de Lucca (jogo.js, logo depois de desenhar a figura dele); guarda a ponta pro raio dele sair dali
function propulsorDoAmigo(f, r, k) {
  const o = f.outro; if (!o || o.quem !== 'lucca' || f.quadro !== o.q) return;
  const B = propulsorCom({ S: f.spr, nome: o.f, linha: f.linha, quadro: f.quadro, T: { fx: r[0] + f.spr.pe[0] * k, fy: r[1] + f.spr.pe[1] * k, k, esp: f.espelhar }, x: o.x, y: o.y, agachado: !!o.ag, mira: o.mira, miraT: o.miraT || 0, tiroT: o.tiroT || 0, frente: () => comoOutro(o, frenteDoRafael) });
  o.prop = B ? { ...B, x: o.x, y: o.y } : null; if (B) pintarPropulsor(B, 1);
}
function propulsorCom(P) {
  const L = lucca.propulsor, S = P.S, T = P.T;
  if (!L || !S || !S.encaixe || !T || !folhaDoLaser(P.nome)) return null;
  const E = S.encaixe[P.linha], [ex, ey] = E[P.quadro] || E[0], mx = T.fx + (ex - S.pe[0]) * T.k * (T.esp ? -1 : 1), my = T.fy + (ey - S.pe[1]) * T.k;   // encaixe na tela
  const agora = performance.now() / 1000, z = P.mira && agora - P.miraT < 0.8 ? P.mira : null, h = P.agachado ? 0.8 : 1.1;   // continua mirando nele até o laser chegar, mesmo se o tiro já matou
  let wx, wy, tx, ty;
  if (z) { wx = z.x - P.x; wy = z.y - P.y; [tx, ty] = telaDe(z.x, z.y, h); }   // mira no peito do zumbi
  else { [wx, wy] = P.frente(); [tx, ty] = telaDe(P.x + wx * 10, P.y + wy * 10, h); }
  if (!PERSP_MAX) for (let i = 0; i < 360; i++) { const a = i * Math.PI / 180; PERSP_MAX = Math.max(PERSP_MAX, Math.hypot(Math.cos(a) * EX[0] + Math.sin(a) * EY[0], Math.cos(a) * EX[1] + Math.sin(a) * EY[1])); }
  const wd = Math.hypot(wx, wy) || 1, enc = Math.max(0.45, Math.hypot((wx * EX[0] + wy * EY[0]) / wd, (wx * EX[1] + wy * EY[1]) / wd) / PERSP_MAX);
  const a = Math.atan2(ty - my, tx - mx), vira = Math.cos(a) < 0, esc = T.k * L.spr.comprimento_px / (L.spr.ponta[0] - L.spr.pivo[0]);   // apontando pra esquerda: desvira (a parte de cima fica em cima)
  const recuo = Math.max(0, 1 - (agora - P.tiroT) / 0.08) * 0.25 * (L.spr.ponta[0] - L.spr.pivo[0]);   // coice do tiro (px da peça)
  const d = (L.spr.ponta[0] - L.spr.pivo[0] - recuo) * esc * enc;
  return { mx, my, a, enc, vira, esc, recuo, ponta: [mx + d * Math.cos(a), my + d * Math.sin(a)] };
}
function desenharPropulsor(alfa) {   // jogo.js desenharRafael: por cima do corpo
  const B = propulsorDoLucca(); if (B) pintarPropulsor(B, alfa, emLaranja());
}
function pintarPropulsor(B, alfa, lar = false) {
  const L = lucca.propulsor;
  ctx.save(); ctx.globalAlpha = alfa; ctx.translate(B.mx, B.my); ctx.rotate(B.a); ctx.scale(B.esc * B.enc, B.esc * (B.vira ? -1 : 1)); ctx.translate(-B.recuo, 0);
  ctx.drawImage(lar ? laranja(L.img) : L.img, -L.spr.pivo[0], -L.spr.pivo[1]); ctx.restore();
}

// explosãozinha azul onde o laser bateu: clarão, anel abrindo e faíscas pra fora (u = 0..1)
function estourinho(x, y, u, r, ppm) {
  const C = r.cor, k = r.forte ? 1.5 : 1, R = 0.32 * ppm * k, fa = r.fa || (r.fa = Array.from({ length: LUCCA.raio.faiscas }, () => Math.random() * Math.PI * 2));
  const g = ctx.createRadialGradient(x, y, 0, x, y, R * (0.5 + 0.6 * u));
  g.addColorStop(0, `rgba(${C.c0},${0.95 * (1 - u)})`); g.addColorStop(0.4, `rgba(${C.c1},${0.7 * (1 - u)})`); g.addColorStop(1, `rgba(${C.c2},0)`);
  ctx.globalAlpha = 1; ctx.fillStyle = g; ctx.beginPath(); ctx.arc(x, y, R * (0.5 + 0.6 * u), 0, Math.PI * 2); ctx.fill();
  ctx.globalAlpha = 0.8 * (1 - u); ctx.strokeStyle = C.anel; ctx.lineWidth = 0.025 * ppm * k; ctx.beginPath(); ctx.ellipse(x, y, R * u * 1.1, R * u * 0.6, 0, 0, Math.PI * 2); ctx.stroke();
  ctx.strokeStyle = C.miolo; ctx.lineWidth = 0.02 * ppm * k;
  for (const a of fa) { const c = Math.cos(a), s = Math.sin(a) * 0.7; ctx.beginPath(); ctx.moveTo(x + c * R * u * 0.5, y + s * R * u * 0.5); ctx.lineTo(x + c * R * (0.3 + u), y + s * R * (0.3 + u)); ctx.stroke(); }
}
// zumbi do especial virando sangue: em pé até o laser chegar; aí silhueta de sangue brilhando e explosão de gotas pra todo lado
const telaSangue = document.createElement('canvas'), ctxSangue = telaSangue.getContext('2d');
function desenharSangueLucca(ppm) {
  const kz = CFG.alturaRafael * -EZ[1] / SPR_ANDA.altura_parado;
  for (const s of lucca.sangue) {
    const f = s.f, ke = kz * (f.escala || 1), q = f.spr.quadro, [zx, zy] = telaDe(s.x, s.y), r = [zx - f.spr.pe[0] * ke, zy - f.spr.pe[1] * ke, q[0] * ke, q[1] * ke];
    if (s.t < 0) { ctx.globalCompositeOperation = 'source-over'; desenharFigura(f, r, ke, true); continue; }   // o laser ainda não chegou
    const S = SANGUE, u = Math.min(1, s.t / S.dura);
    if (s.t < (s.para ? s.para + s.cai : S.silhueta * 1.6)) {   // para: a voadora do Léo (leo.js), a silhueta fica parada no ar e depois cai   // a silhueta: o desenho dele pintado de sangue, com brilho
      const w = Math.ceil(r[2]), h = Math.ceil(r[3]); if (telaSangue.width < w || telaSangue.height < h) { telaSangue.width = Math.max(w, telaSangue.width); telaSangue.height = Math.max(h, telaSangue.height); }
      ctxSangue.clearRect(0, 0, telaSangue.width, telaSangue.height); ctxSangue.globalCompositeOperation = 'source-over'; ctxSangue.save();
      if (f.espelhar) { ctxSangue.translate(w, 0); ctxSangue.scale(-1, 1); }
      ctxSangue.drawImage(f.img, f.quadro * q[0], f.linha * q[1], q[0], q[1], 0, 0, w, h); ctxSangue.restore();
      ctxSangue.globalCompositeOperation = 'source-in'; const gg = ctxSangue.createLinearGradient(0, 0, 0, h); gg.addColorStop(0, '#d0101a'); gg.addColorStop(1, '#6a0008'); ctxSangue.fillStyle = gg; ctxSangue.fillRect(0, 0, w, h);
      const c = s.para ? Math.max(0, (s.t - s.para) / s.cai) : 0, v = s.para ? 1 - 0.5 * c : Math.max(0, 1 - s.t / (S.silhueta * 1.6)), cresce = s.para ? 1 + 0.06 * Math.min(1, s.t / 0.1) : 1 + 0.12 * s.t / S.silhueta;
      const cw = cresce * (1 + 0.5 * c * c), ch = cresce * (1 - c) ** 1.5, ox = zx + (r[0] - zx) * cw, oy = zy + (r[1] - zy) * ch;   // caindo: achata pro chão e espalha
      ctx.globalCompositeOperation = 'source-over'; ctx.globalAlpha = v; ctx.drawImage(telaSangue, 0, 0, w, h, ox, oy, w * cw, h * ch);
      ctx.globalCompositeOperation = 'lighter'; ctx.globalAlpha = 0.55 * v * (s.para ? 0.6 + 0.4 * Math.sin(s.t * 20) ** 2 : 1); ctx.drawImage(telaSangue, 0, 0, w, h, ox, oy, w * cw, h * ch);
    }
    if (u >= 1) continue;
    ctx.globalCompositeOperation = 'lighter';   // clarão vermelho
    const [cx, cy] = telaDe(s.x, s.y, 0.9), R = (0.5 + 1.1 * u) * ppm, g = ctx.createRadialGradient(cx, cy, 0, cx, cy, R);
    g.addColorStop(0, `rgba(255,120,90,${0.75 * (1 - u)})`); g.addColorStop(0.5, `rgba(220,20,20,${0.45 * (1 - u)})`); g.addColorStop(1, 'rgba(120,0,0,0)'); ctx.globalAlpha = 1; ctx.fillStyle = g; ctx.beginPath(); ctx.arc(cx, cy, R, 0, Math.PI * 2); ctx.fill();
    const tt = Math.max(0, s.t - S.silhueta * 0.5);   // gotas voando pra todo lado (caem com o peso)
    for (const d of s.gotas) {
      const [gx, gy] = telaDe(s.x, s.y, d.h), px = gx + d.dx * tt * ppm, py = gy + (d.dy * tt + 0.5 * S.peso * tt * tt) * ppm, rr = d.r * ppm * (1 - 0.4 * u);
      ctx.globalCompositeOperation = 'source-over'; ctx.globalAlpha = Math.min(1, 1.4 * (1 - u)); ctx.fillStyle = '#8a0010'; ctx.beginPath(); ctx.arc(px, py, rr, 0, Math.PI * 2); ctx.fill();
      ctx.globalCompositeOperation = 'lighter'; ctx.globalAlpha = 0.5 * (1 - u); ctx.fillStyle = '#ff3a30'; ctx.beginPath(); ctx.arc(px, py, rr * 0.6, 0, Math.PI * 2); ctx.fill();
    }
  }
  ctx.globalCompositeOperation = 'source-over'; ctx.globalAlpha = 1;
}

// desenho: os riscos do laser, o drone, a bola e a cúpula (por cima das figuras)
function desenharLucca() {
  const ppm = C.px_por_metro, T = performance.now() / 1000;
  if (lucca.sangue.length) { ctx.save(); desenharSangueLucca(ppm); ctx.restore(); }
  ctx.save(); ctx.globalCompositeOperation = 'lighter'; ctx.lineCap = 'round';
  for (const r of lucca.raios) {
    const R = LUCCA.raio, frente = Math.min(r.dist, r.anda), tras = Math.max(0, frente - R.rastro * (r.forte ? 1.4 : 1)), chegou = r.chegouT !== null, pos = chegou ? r.t - r.chegouT : 0;   // o raio andando: da cauda até a ponta
    if (r.braco && !r.preso) {   // prende a saída na ponta do propulsor (do jeito que está desenhado agora), presa ao mapa
      const quem = r.de || raf, B = r.de ? r.de.prop : propulsorDoLucca(), [px, py] = telaDe(B && r.de ? B.x : quem.x, B && r.de ? B.y : quem.y);
      if (B) r.preso = { x: r.de ? B.x : raf.x, y: r.de ? B.y : raf.y, ox: B.ponta[0] - px, oy: B.ponta[1] - py };
      else if (r.t > 0.05) { const [qx, qy] = telaDe(r.x0, r.y0, r.z0); r.preso = { x: quem.x, y: quem.y, ox: qx - px, oy: qy - py }; }   // sem a pose do tiro (andando no especial): da mão
      else continue;
    }
    const [ax, ay] = r.preso ? (([px, py]) => [px + r.preso.ox, py + r.preso.oy])(telaDe(r.preso.x, r.preso.y)) : telaDe(r.x0, r.y0, r.z0);
    const [bx, by] = telaDe(r.x1, r.y1, r.braco ? r.h : r.z1);   // até o peito do zumbi
    const em = f => [ax + (bx - ax) * f / r.dist, ay + (by - ay) * f / r.dist];
    const [x0, y0] = em(chegou ? Math.max(tras, frente - R.rastro * (1 - pos / R.some)) : tras), [x1, y1] = em(frente);
    const a = chegou ? Math.max(0, 1 - pos / R.some) : 1, w = R.largura * ppm * (r.forte ? 2.2 : 1);
    if (chegou) { const u = pos / R.estoura; if (u < 1) estourinho(x1, y1, u, r, ppm); }   // Carlos 22/12: chegou no zumbi = explosãozinha azul bem pequena
    if (a <= 0) continue;
    ctx.globalAlpha = 0.45 * a; ctx.strokeStyle = r.cor.brilho; ctx.lineWidth = w * 2.6; ctx.beginPath(); ctx.moveTo(x0, y0); ctx.lineTo(x1, y1); ctx.stroke();
    ctx.globalAlpha = 0.9 * a; ctx.strokeStyle = r.cor.meio; ctx.lineWidth = w; ctx.beginPath(); ctx.moveTo(x0, y0); ctx.lineTo(x1, y1); ctx.stroke();
    ctx.globalAlpha = a; ctx.strokeStyle = r.cor.miolo; ctx.lineWidth = w * 0.35; ctx.beginPath(); ctx.moveTo(x0, y0); ctx.lineTo(x1, y1); ctx.stroke();
    ctx.globalAlpha = a; ctx.fillStyle = r.cor.miolo; ctx.beginPath(); ctx.arc(x1, y1, w * 0.9, 0, Math.PI * 2); ctx.fill();   // a ponta do raio
  }
  desenharChoque(ppm); desenharSocoLaser(ppm);
  ctx.restore(); ctx.globalAlpha = 1;
  if (typeof juntos !== 'undefined' && juntos.ativo) for (const o of Object.values(juntos.outros)) if (o.drone && !o.saiu && o.s === 0) desenharDrone(o.drone);   // drone do amigo Lucca
  desenharBola(ppm, T); for (const c of lucca.cupulas) desenharCupula(c, ppm);
  if (ehLucca() && jogando && !raf.morto && lucca.drone) desenharDrone(lucca.drone, emLaranja());
}
// a BOLA laranja no punho de ferro: cresce do zero até o soco, pulsando e tremendo; no ar vai junto com o punho
function desenharBola(ppm, T) {
  const F = lucca.fim, S = FOL.finalizacao && FOL.finalizacao.spr, Tl = raf.tela, P = LUCCA.fim;
  if (!F || F.t >= P.soco || !S || !Tl || raf.folhaReal !== 'finalizacao') return;
  const [px, py] = S.punho[raf.quadro], x = Tl.fx + (px - S.pe[0]) * Tl.k + (Math.random() - 0.5) * 3, y = Tl.fy + (py - S.pe[1]) * Tl.k + (Math.random() - 0.5) * 3;
  const u = Math.min(1, F.t / (P.soco * 0.85)), r = P.bola * ppm * (0.15 + 0.85 * u) * (1 + 0.14 * Math.sin(T * 38));
  ctx.save(); ctx.globalCompositeOperation = 'lighter';
  const g = ctx.createRadialGradient(x, y, 0, x, y, r * 2.2); g.addColorStop(0, '#fff6e0'); g.addColorStop(0.25, '#ffb040ee'); g.addColorStop(0.55, '#ff5a0a88'); g.addColorStop(1, '#ff300000');
  ctx.fillStyle = g; ctx.beginPath(); ctx.arc(x, y, r * 2.2, 0, Math.PI * 2); ctx.fill();
  ctx.fillStyle = '#fff2d0'; ctx.beginPath(); ctx.arc(x, y, r * 0.55, 0, Math.PI * 2); ctx.fill();
  ctx.strokeStyle = '#ffc070'; ctx.lineWidth = 0.02 * ppm;   // raiozinhos estalando em volta
  for (let i = 0; i < 6; i++) { let a = Math.random() * Math.PI * 2, d = r * 0.8; ctx.beginPath(); ctx.moveTo(x + Math.cos(a) * d, y + Math.sin(a) * d);
    for (let k = 0; k < 3; k++) { a += (Math.random() - 0.5) * 0.9; d += r * 0.45; ctx.lineTo(x + Math.cos(a) * d, y + Math.sin(a) * d); } ctx.globalAlpha = 0.5 + 0.5 * Math.random(); ctx.stroke(); }
  ctx.restore();
}
// a CÚPULA: domo de energia laranja com a grade tecnológica (anéis e meridianos), anel brilhando no chão, clarão branco no começo.
// Desenhada UMA vez numa imagem pronta, já do tamanho máximo (a câmera é linear: menor é só a mesma imagem encolhida); a cada quadro é um desenho só.
let CUPULA_PRONTA = null;
function cupulaPronta(ppm) {
  if (CUPULA_PRONTA && CUPULA_PRONTA.ppm === ppm) return CUPULA_PRONTA;
  const C2 = LUCCA.fim.cupula, R = C2.raio, H = R * C2.altura, [ox, oy] = telaDe(0, 0);
  const ponto = (ang, alt) => { const k = Math.cos(alt), [x, y] = telaDe(Math.cos(ang) * R * k, Math.sin(ang) * R * k, H * Math.sin(alt)); return [x - ox, y - oy]; };
  const pts = []; for (let i = 0; i < 64; i++) { pts.push(ponto(i / 64 * Math.PI * 2, 0), ponto(i / 64 * Math.PI * 2, Math.PI / 2 * 0.95)); }
  const borda = 0.2 * ppm, x0 = Math.min(...pts.map(p => p[0])) - borda, x1 = Math.max(...pts.map(p => p[0])) + borda, y0 = Math.min(...pts.map(p => p[1])) - borda, y1 = Math.max(...pts.map(p => p[1])) + borda;
  const cv = document.createElement('canvas'); cv.width = Math.ceil(x1 - x0); cv.height = Math.ceil(y1 - y0); const g = cv.getContext('2d'); g.translate(-x0, -y0); g.lineCap = 'round';
  const trecho = l => l.forEach(([x, y], i) => i ? g.lineTo(x, y) : g.moveTo(x, y));
  g.beginPath(); trecho(Array.from({ length: 49 }, (_, i) => ponto(i / 48 * Math.PI * 2, 0))); g.closePath();   // o chão dentro + a borda brilhando
  g.globalAlpha = 0.25; g.fillStyle = '#ff7a18'; g.fill();
  g.globalAlpha = 0.9; g.strokeStyle = '#ffb050'; g.lineWidth = 0.18 * ppm; g.stroke(); g.globalAlpha = 1; g.strokeStyle = '#fff0d0'; g.lineWidth = 0.06 * ppm; g.stroke();
  g.beginPath(); trecho(Array.from({ length: 25 }, (_, i) => ponto(Math.PI * 0.75 + i / 24 * Math.PI, Math.PI / 2 * Math.sin(i / 24 * Math.PI)))); g.closePath();   // o domo cheio de energia
  g.globalAlpha = 0.2; g.fillStyle = '#ff8a20'; g.fill();
  g.beginPath();   // a grade: anéis e meridianos
  for (let k = 1; k <= 4; k++) trecho(Array.from({ length: 49 }, (_, i) => ponto(i / 48 * Math.PI * 2, k / 5 * Math.PI / 2)));
  for (let m = 0; m < 16; m++) trecho(Array.from({ length: 13 }, (_, i) => ponto(m / 16 * Math.PI * 2, i / 12 * Math.PI / 2)));
  g.globalAlpha = 0.55; g.strokeStyle = '#ff9a30'; g.lineWidth = 0.06 * ppm; g.stroke();
  return CUPULA_PRONTA = { cv, x0, y0, ppm };
}
function desenharCupula(c, ppm) {
  const C2 = LUCCA.fim.cupula, k = raioDaCupula(c.t), a = c.t < C2.cresce ? 1 : Math.max(0, 1 - (c.t - C2.cresce) / C2.some);
  if (a <= 0 || k < 0.003) return;
  const P = cupulaPronta(ppm), [cx, cy] = telaDe(c.x, c.y);
  ctx.save(); ctx.globalCompositeOperation = 'lighter'; ctx.globalAlpha = a;
  ctx.drawImage(P.cv, cx + P.x0 * k, cy + P.y0 * k, P.cv.width * k, P.cv.height * k);
  if (c.t < C2.clarao) { ctx.setTransform(1, 0, 0, 1, 0, 0); ctx.globalCompositeOperation = 'source-over'; ctx.globalAlpha = (1 - c.t / C2.clarao) * 0.85; ctx.fillStyle = '#fff4e0'; ctx.fillRect(0, 0, ctx.canvas.width, ctx.canvas.height); }   // clarão na tela toda
  ctx.restore();
}
// Carlos 22/12: no especial (e na finalização) o brilho do Lucca é LARANJA: braço, visor, propulsor e drone. Uma cópia de cada desenho
// com o azul trocado por laranja (feita uma vez só e guardada; as do especial são feitas quando a borda enche, pra não travar na hora)
const LARANJA = new WeakMap();
const emLaranja = () => ehLucca() && (sobrecarga() || luccaTravado());
function laranja(img) {
  if (!img || !img.width) return img; let c = LARANJA.get(img); if (c) return c === 1 ? img : c;   // 1 = ainda preparando: o normal por enquanto
  c = document.createElement('canvas'); c.width = img.width; c.height = img.height; const g = c.getContext('2d'); g.drawImage(img, 0, 0);
  const d = g.getImageData(0, 0, c.width, c.height), p = d.data;
  for (let i = 0; i < p.length; i += 4) {
    const r = p[i], gg = p[i + 1], b = p[i + 2];
    const ciano = b >= 100 && b >= r + 40 && gg >= r + 20, visor = gg >= 130 && gg >= r + 15 && b >= r + 5;   // visor: azul bem clarinho, quase cinza
    if (p[i + 3] < 20 || !(ciano || visor)) continue;
    const v = Math.max(gg, b) / 255, w = Math.max(0, (Math.min(gg, b) - 200) / 55);   // w = o miolo quase branco continua claro
    p[i] = 255 * Math.min(1, v * 1.08); p[i + 1] = (150 + 90 * w) * v; p[i + 2] = (40 + 170 * w) * v;
  }
  LARANJA.set(img, 1); createImageBitmap(d).then(bm => LARANJA.set(img, bm), () => LARANJA.delete(img));   // ImageBitmap: desenha tão rápido quanto o desenho normal
  return img;
}
function prepararLaranja() {   // especial.js mostrarEspecial: a borda encheu
  const lista = ['andando', 'andando-esq', 'atirando-laser', 'atirando-laser-esq', 'atirando-laser-agachado', 'atirando-laser-agachado-esq', 'andando-laser', 'andando-laser-esq', 'finalizacao']
    .map(n => FOL[n] && FOL[n].img).concat([lucca.img, lucca.propulsor && lucca.propulsor.img]).filter(im => im && !LARANJA.has(im));
  lista.forEach((im, i) => setTimeout(() => laranja(im), 60 * i));   // um por vez, sem travar
}
function desenharDrone(d, lar = false) {
  const ppm = C.px_por_metro, D = LUCCA.drone, [sx, sy] = telaDe(d.x, d.y), [x, y] = telaDe(d.x, d.y, D.altura + Math.sin(d.t * 3) * D.balanca), h = D.tamanho * ppm;
  ctx.globalAlpha = 0.25; ctx.fillStyle = '#000'; ctx.beginPath(); ctx.ellipse(sx, sy, h * 0.45, h * 0.2, 0, 0, Math.PI * 2); ctx.fill(); ctx.globalAlpha = 1;   // sombra no chão
  if (lucca.img) {
    const w = h * lucca.img.width / lucca.img.height;
    ctx.save(); ctx.translate(x, y); if (d.olha < 0) ctx.scale(-1, 1); ctx.drawImage(lar ? laranja(lucca.img) : lucca.img, -w / 2, -h / 2, w, h); ctx.restore();
  } else {   // sem o desenho ainda: um drone simples
    ctx.fillStyle = '#30353d'; ctx.beginPath(); ctx.ellipse(x, y, h * 0.32, h * 0.2, 0, 0, Math.PI * 2); ctx.fill();
    for (const [ox, oy] of [[-0.45, -0.2], [0.45, -0.2], [-0.45, 0.18], [0.45, 0.18]]) { ctx.strokeStyle = '#5ae8ffaa'; ctx.lineWidth = 0.03 * ppm; ctx.beginPath(); ctx.ellipse(x + ox * h, y + oy * h, h * 0.2, h * 0.08, 0, 0, Math.PI * 2); ctx.stroke(); }
    ctx.fillStyle = '#5ae8ff'; ctx.beginPath(); ctx.arc(x, y, h * 0.07, 0, Math.PI * 2); ctx.fill();
  }
}
