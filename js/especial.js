// Paraíso dos Mortos — ESPECIAL DE CADA PERSONAGEM (Carlos 18/12, igual ao Brawl Stars).
// Enche com o TEMPO de jogo (Carlos 30/12; antes era por mortes): especial 1 em ESP_CFG.acertos s, especial 2 em ESP_CFG.acertos2 s, cada um independente.
// Usando: a borda vai esvaziando como relógio, em sentido anti-horário, até acabar o tempo. Cheia: o botão pulsa, treme e solta fogo;
// o jogador usa quando quiser (botão próprio, do lado do de atacar; no PC, tecla E). Guardado não se perde; morreu, zera.
// Léo — FÚRIA (8 s): todo golpe sem arma de fogo vira o 3º soco (joga o zumbi longe) e bate 10x mais forte.
// Rafael — GIRO DO CANO (8 s): roda com o cano ENQUANTO segura o atacar (dá pra andar girando); todo zumbi em volta leva golpe com +100% de dano.
// Carlos — RAJADA (8 s): apertando o atacar, atira no zumbi mais perto, 3 tiros por segundo, alternando as duas mãos, SEM gastar bala; 50% de HEADSHOT.
// Acabou: volta pra arma de antes, gastando bala normal. Sem cano/pistola na mochila, o especial usa um mesmo assim (as caixas dão de sobra: passivas.js).
// Carlos 22/12: com o especial ligado NADA é sozinho: o tiro (Carlos, Lucca) e o giro (Rafael) só acontecem apertando o botão de atacar
// (segurando = continua; um toque = um tiro, ou um giro curto). Léo: a fúria já é nos socos dele.
// Os golpes do especial não enchem a borda de novo. Usa raf, zumbis, golpearZumbis, alvoDoTiro, ARMAS, personagem, telaDe, ctx, C (jogo.js, zumbis.js, armas.js).
'use strict';

const ESP_CFG = {
  acertos: 20,   // Carlos 30/12: POR TEMPO, não mais por mortes: s de jogo pra encher o especial 1 (era 15 mortes)
  acertos2: 30,   // s pro especial 2 (era 25 mortes). Cada borda enche sozinha: usar um não zera o outro; um interrompe o outro na hora
  vale: { gordo: 3 },   // Roberto vale 3; todos os outros (até o chefão) valem 1
  leo: { ritmo: 1.2, vel: 1.2, corre: 1.1, resiste: 1.25,   // Carlos 21/12: na fúria soca e anda 20% mais rápido; 24/12: corre 10% mais que o Carlos e cansa 25% menos correndo (resiste = resistência de corrida)
    menino: { longe: 1.5, rapido: 1.3 },   // Carlos 24/12: na fúria o menino voa 50% mais longe e 30% mais rápido que antes (fora dela: PASSIVAS.leo.menino)
    rapido: { menino: 1.4, bebe: 1.6 }, dura: 8, dano: 10, danoChefe: 3, longe: { outro: 2, lento: 2, mulher: 2, magro: 2, gravida: 2.5, menino: 3, gordo: 1, bebe: 'some' } },   // x a distância do 3º soco (Carlos 18/12); rapido: menino voa e cai 40% mais rápido, bebê sobe 60% mais rápido; danoChefe: no chefão o soco da fúria tira 3x, não 10x (Carlos 23/12, equilíbrio)
  rafael: { dura: 8, volta: 0.5 / 1.2, golpeCada: 0.2, raio: 2.4, dano: 2, vel: 1.4 },   // s por volta (Carlos 21/12: giro 2x mais rápido, era 1 s; depois +20% = 0,42 s por volta, 0,05 s por pose); dano = +100%; vel = anda/corre 40% mais rápido girando
  carlos: { dura: 8, cada: 0.32 / 1.3,   // s entre tiros: Carlos 23/12, 30% mais rápido que a pistola normal (0,32 s); era 15%
    headshot: 0.5, fogo: { tamanho: 1.8, dura: 0.16 } },
  lucca: { dura: 8, ritmo: 2.6 * 0.27 / 0.32, mata: 0.4, chefe: 1.15,   // ritmo: o especial no mesmo ritmo de antes (~8 tiros/s), mesmo com o laser normal mais rápido (Carlos 23/12)
            fogo: 2 },   // Carlos 22/12 (lucca.js): laser 2,6x mais rápido (noite: era 3x), 40% de matar com 1 tiro (Carlos 23/12; era 70%), fogo 2x maior; anda na velocidade do Carlos correndo (jogo.js); no fim a cúpula
  cor: { leo: '#ff6a1a', rafael: '#ffb347', carlos: '#ffd34a', lucca: '#ff9a2a' },
};
const esp = { carga: 0, carga2: 0, ativo: null, toque: -1e9 };   // carga / carga2 = s enchidos do especial 1 / 2   // ativo = { quem, t, ... }; toque = quando apertou atacar
const TOQUE_GIRO = 0.3;   // s de giro do Rafael num toque rápido no atacar
// atacar no especial (jogo.js atacar): Carlos, Rafael e Lucca não socam nem atiram do jeito normal, o especial é quem age; Léo soca normal
function ataqueNoEspecial() {
  const A = esp.ativo; if (!A || A.quem === 'leo') return false;
  esp.toque = performance.now(); A.pedido = true; return true;
}
const apertandoAtaque = () => segurando || teclas.has('Space');
const giraAgora = () => apertandoAtaque() || performance.now() - esp.toque < TOQUE_GIRO * 1000;
const elEspecial = document.getElementById('btEspecial'), elEspecial2 = document.getElementById('btEsp2');
const especialCheio = () => esp.carga >= ESP_CFG.acertos;
const especial2Cheio = () => esp.carga2 >= ESP_CFG.acertos2;
const furia = () => esp.ativo && esp.ativo.quem === 'leo' || gigante();   // Carlos 28/12: o gigante do especial 2 (leo-gigante.js) tem a velocidade e a força da fúria
const golpeDoEspecial = a => !!(a && a.doEspecial);

const FOLHAS_GIGANTE = ['especial2', 'especial2-transforma', 'especial2-golpes', 'especial2-socos', 'especial2-palma'].flatMap(f => ['', '-costas', '-baixo', '-lado', '-cima'].map(s => f + s));   // as folhas do Léo gigante (leo-gigante.js) nas 5 direções
function mostrarEspecial() {
  const folhasEsp = { rafael: ['girando-cano', 'finalizacao', 'especial2', 'especial2-geiser'], carlos: ['duas-pistolas', 'duas-pistolas-andando', 'duas-pistolas-fogo', 'fim-rajada', 'especial2'], lucca: ['andando-laser', 'andando-laser-esq', 'finalizacao'], leo: ['strike', ...FOLHAS_GIGANTE] }[personagem] || [];   // as folhas do especial baixam quando a borda passa da metade
  if (esp.carga >= ESP_CFG.acertos * 0.5) for (const fe of folhasEsp) if (FOL[fe] === undefined) {
    FOL[fe] = null; const quem = personagem; folhaDe(quem, fe).then(f => { if (personagem === quem) { FOL[fe] = f; if (f.img.decode) f.img.decode().catch(() => {}); } else delete FOL[fe]; }, () => { delete FOL[fe]; });
  }
  if (!esp.ativo) elEspecial.style.setProperty('--p', Math.min(1, esp.carga / ESP_CFG.acertos));
  elEspecial.style.setProperty('--cor', ESP_CFG.cor[personagem] || '#ffd34a');
  elEspecial.classList.toggle('cheio', especialCheio() && !esp.ativo);
  if (especialCheio() && !esp.ativo && personagem === 'lucca') prepararLaranja();
  if (personagem === 'lucca' && esp.carga2 >= ESP_CFG.acertos2 * 0.5) carregarPedacos();   // especial 2: os pedaços dos zumbis (lucca-raio.js)   // Lucca: as cópias laranja do especial (lucca.js)
  elEspecial.classList.toggle('usando', !!esp.ativo);
  elEspecial2.style.setProperty('--p', Math.min(1, esp.carga2 / ESP_CFG.acertos2)); elEspecial2.style.setProperty('--cor', ESP_CFG.cor[personagem] || '#ffd34a');
  elEspecial2.classList.toggle('cheio', especial2Cheio() && !especial2Ativo());
}
// zumbi que EU matei: só marca (Carlos 30/12: os especiais agora enchem por TEMPO, encherEspeciais)
function creditarMorte(z) { z.creditado = true; }
// a cada quadro: cada borda enche sozinha com o tempo de jogo (parado = não enche); a que está em uso não enche. +ESPECIAL (melhorias.js): enche mais rápido
function encherEspeciais(dt) {
  if (raf.morto || !(onda.comecou || onda.n > 1)) return;   // Carlos 01/01: começa a contar quando a onda 1 começa
  const k = dt * fatorMelhoria('especial'), a1 = esp.carga, a2 = esp.carga2;
  if (!esp.ativo) esp.carga = Math.min(ESP_CFG.acertos, esp.carga + k);
  if (!especial2Ativo()) esp.carga2 = Math.min(ESP_CFG.acertos2, esp.carga2 + k);
  const p1 = a1 < ESP_CFG.acertos && esp.carga >= ESP_CFG.acertos, p2 = a2 < ESP_CFG.acertos2 && esp.carga2 >= ESP_CFG.acertos2;
  if (p1 || p2) { tocarSom('cura', 0.9, null, 0.7); popups.push({ x: raf.x, y: raf.y, txt: p2 ? 'ESPECIAL 2 PRONTO!' : 'ESPECIAL 1 PRONTO!', t: -0.6, cor: ESP_CFG.cor[personagem] }); }
  if (a1 !== esp.carga || a2 !== esp.carga2) mostrarEspecial();
}
// um especial interrompe o outro (Carlos 30/12): apertou o 1 no meio do 2 (ou da finalização do 1), o outro para na hora
function pararEspecial2() {
  if (misseis.ativo) { for (const z of misseis.ativo.travou || []) z.naChuva = false; misseis.ativo = null; }
  if (gigante()) terminarGigante();
  if (raioVermelho()) acabarRaio();
  if (geiser()) acabarGeiser();
}
function pararFinalizacao() {   // as finalizações do especial 1 (Léo STRIKE, Rafael TERREMOTO, Carlos dinamite, Lucca cúpula)
  if (carlosFim.ativo) { pararChiado(carlosFim.ativo); carlosFim.ativo = null; }
  if (leoFim.ativo) { const A = leoFim.ativo; if (A.z && A.z.levado && !A.soltou) { A.z.levado = false; if (A.para) { A.z.x = A.para[0]; A.z.y = A.para[1]; } } leoFim.ativo = null; }
  if (rafaelFim.ativo) rafaelFim.ativo = null;
  if (lucca.fim) { lucca.fim = null; raf.sobe = 0; }
  raf.fimRajada = null;
}
function zerarEspecial() { terminarEspecial(); esp.carga = 0; esp.carga2 = 0; mostrarEspecial(); }

function usarEspecial() {
  if (!especialCheio() || esp.ativo || raf.morto || pausado() || (typeof juntos !== 'undefined' && juntos.estado !== 0)) return;
  pararEspecial2(); pararFinalizacao();   // Carlos 30/12: interrompe o 2 na hora
  const quem = ESP_CFG[personagem] ? personagem : 'rafael';
  esp.carga = 0; guardarUso(); esp.ativo = { quem, t: 0, mao: raf.naMao, slot: raf.slotMao, prox: 0, volta: 0, g: 0 }; raf.slotMao = null;
  raf.soco = null; raf.chute = null;
  if (quem === 'leo') raf.naMao = null;                 // fúria: no soco
  if (quem === 'rafael') raf.naMao = 'cano';            // giro: com o cano (o dele ou um "de mentira", sem gastar)
  if (quem === 'carlos') raf.naMao = 'pistola';         // rajada: com a pistola
  if (quem === 'lucca') { raf.naMao = null; lucca.laser = true; mostrarChave(); }   // sobrecarga: com o laser
  desenharMochila();
  tremor = Math.max(tremor, 0.35); tocarSom(quem === 'carlos' || quem === 'lucca' ? 'tiro' : 'grito', 1, null, quem === 'leo' ? 0.8 : quem === 'lucca' ? 1.6 : 1);
  popups.push({ x: raf.x, y: raf.y, txt: { leo: 'FÚRIA!', rafael: 'TORNADO!', carlos: 'VELHO OESTE!', lucca: 'SOBRECARGA!' }[quem], t: -0.8, cor: ESP_CFG.cor[quem] });
  mostrarEspecial();
}
function terminarEspecial() {
  const A = esp.ativo; if (!A) return;
  esp.ativo = null; raf.naMao = null; if (A.quem === 'carlos') { if (raf.soco && raf.soco.anda) raf.soco = null; if (FOL['fim-rajada'] && !raf.morto) raf.fimRajada = 0; }   // Carlos 18/12: sopra as armas, gira e guarda no coldre (1,5 s)
  if (A.mao && A.slot != null && inv[A.slot] === A.mao) porNaMao(A.slot); else raf.slotMao = null; if (A.quem === 'rafael') raf.soco = null; desenharMochila(); mostrarEspecial();
}

// a cada quadro (jogo.js), depois do movimento
function atualizarEspecial(dt) {
  encherEspeciais(dt);
  const A = esp.ativo; if (!A) return;
  if (raf.morto) return terminarEspecial();
  A.t += dt; A.g += dt * ataqueZumbi();   // Carlos 18/12: o ritmo do especial (giro, golpes, tiros) acelera nas ondas igual o ataque normal; os 8 s não mudam
  elEspecial.style.setProperty('--p', Math.max(0, 1 - A.t / ESP_CFG[A.quem].dura));   // relógio: a cor some em sentido anti-horário
  if (A.quem === 'leo') { if (A.t >= ESP_CFG.leo.dura) { terminarEspecial(); comecarStrike(); } return; }   // Carlos 23/12: a finalização STRIKE (leo.js)
  if (A.quem === 'lucca') return luccaEspecial(A, dt);
  if (A.quem === 'rafael') {
    const R = ESP_CFG.rafael, ang = A.g / R.volta * Math.PI * 2;
    if (A.t >= R.dura) { terminarEspecial(); comecarTerremoto(); return; }   // Carlos 26/12: a finalização TERREMOTO (rafael-golpes.js)
    A.gira = giraAgora(); A.pedido = false;
    if (!A.gira) { if (raf.soco && raf.soco.giro) raf.soco = null; return; }   // soltou o atacar: para de girar (anda normal com o cano)
    [raf.dir, raf.espelho] = direcaoDoMundo(Math.cos(ang), Math.sin(ang));
    raf.soco = { t: ARMAS.cano.tempo * 0.6, arma: ARMAS.cano, mao: Math.floor(A.g / 0.15) % 2, alvo: null, giro: true };   // pose do golpe com o braço esticado, trocando de lado
    const volta = Math.floor(A.g / R.golpeCada);   // a cada golpeCada s pega quem estiver em volta
    if (volta > A.volta) {
      A.volta = volta; tocarSom('vento', 0.8, null, 1.3);
      for (const z of [...zumbis]) if (apanhavel(z) && Math.hypot(z.x - raf.x, z.y - raf.y) < R.raio && linhaLivre(raf.x, raf.y, z.x, z.y))
        { golpearZumbis(0, 0, z, { ...ARMAS.cano, alcance: R.raio, doEspecial: true, mult: R.dano, nome: 'cano', voa3: true }); tocarSom('soco', 1, z, 0.9); tocarSom(z.dano > 0.999 ? 'zmorte' : 'zdor', 1, z); }   // Carlos 18/12: o zumbi apanhando, bem audível
    }
    return;
  }
  if (A.quem === 'carlos') {
    const K = ESP_CFG.carlos, P = ARMAS.pistola;
    if (A.g >= A.prox && !raf.soco && (apertandoAtaque() || A.pedido)) {
      A.prox = A.g + K.cada; A.pedido = false;
      const z = alvoDoTiro(P.alcance);
      if (z) {
        A.mao2 = !A.mao2; A.tiroT = A.t;   // alterna as mãos: um tiro de cada pistola (folha duas-pistolas)
        virarPro(z); raf.soco = { t: 0, arma: P, alvo: z, anda: true };   // anda: atira andando (Carlos 18/12) if (!FOL['duas-pistolas']) clarao = TIRO.clarao;
        contarTiro(P); tocarSom(P.uso, 1, null, A.mao2 ? 1.06 : 1);
        fazerBarulho(raf.x, raf.y, ZCFG.barulho.tiro * (passiva().barulho || 1));
        golpearZumbis(0, 0, z, { ...P, doEspecial: true, headshot: K.headshot, critico: 'HEADSHOT!', recuo1m: 1 });
      }
    }
    if (A.t >= K.dura) { terminarEspecial(); comecarFimCarlos(); }   // Carlos 23/12: a finalização com o boneco e o barril (carlos.js)
  }
}
// a regra do golpe durante o especial (zumbis.js golpearZumbis): rajada 50% de headshot; fúria = 3º soco 10x
const criticoDoEspecial = arma => golpeDoEspecial(arma) && arma.headshot !== undefined && Math.random() < arma.headshot;   // rajada: 50% (o giro é dano em dobro, sem crítico garantido)

// por baixo do personagem: aura da fúria, anel do giro, brilho da rajada
function desenharEspecial() { const A = esp.ativo; if (A) auraDoEspecial(A, raf.x, raf.y); }
function auraDoEspecial(A, wx, wy) {   // A = { quem, g, gira }: também a ajuda dos amigos (amigos.js) usa, cada um com a aura do especial 1 dele
  const m = C.px_por_metro, [x, y] = telaDe(wx, wy), T = performance.now() / 1000;
  ctx.save(); ctx.globalCompositeOperation = 'lighter';
  if (A.quem === 'leo') {
    const r = (0.75 + 0.08 * Math.sin(T * 14)) * m, g = ctx.createRadialGradient(x, y - 0.9 * m, 0, x, y - 0.9 * m, r * 1.6);
    g.addColorStop(0, '#ff8a2a66'); g.addColorStop(0.6, '#ff3a0a33'); g.addColorStop(1, '#ff3a0a00');
    ctx.fillStyle = g; ctx.beginPath(); ctx.ellipse(x, y - 0.9 * m, r, r * 1.6, 0, 0, Math.PI * 2); ctx.fill();
    for (let i = 0; i < 6; i++) {   // labaredas subindo
      const a = i / 6 * Math.PI * 2 + T * 3, fx = x + Math.cos(a) * 0.45 * m, fy = y - ((T * 2 + i / 6) % 1) * 1.8 * m;
      ctx.fillStyle = '#ffb24a55'; ctx.beginPath(); ctx.arc(fx, fy, 0.1 * m, 0, Math.PI * 2); ctx.fill();
    }
  } else if (A.quem === 'rafael') {
    if (!A.gira) { ctx.restore(); return; }
    const R = ESP_CFG.rafael, ang = A.g / R.volta * Math.PI * 2;
    // redemoinho transparente girando em sentido horário (na tela), mais rápido que o corpo: faixas curvas do pé até a cabeça
    const giro = A.g * Math.PI * 2 * 2.5, cy = y - 0.85 * m;
    const g = ctx.createRadialGradient(x, cy, 0.2 * m, x, cy, 1.1 * m); g.addColorStop(0, '#ffffff00'); g.addColorStop(0.7, '#ffe6c022'); g.addColorStop(1, '#ffe6c000');
    ctx.fillStyle = g; ctx.beginPath(); ctx.ellipse(x, cy, 1.1 * m, 1.0 * m, 0, 0, Math.PI * 2); ctx.fill();
    for (let k = 0; k < 7; k++) {
      const h = (0.1 + k * 0.27) * m, rx = (0.55 + k * 0.06) * m, ry = rx * 0.38, a0 = giro + k * 0.9;
      for (const [cor, lw, ini, fim] of [['255,240,210', 0.07, 0, 2.2], ['255,170,90', 0.04, 3.1, 4.6]]) {
        ctx.strokeStyle = `rgba(${cor},${0.42 - k * 0.04})`; ctx.lineWidth = lw * m; ctx.lineCap = 'round';
        ctx.beginPath(); ctx.ellipse(x, y - h, rx, ry, 0, a0 + ini, a0 + fim); ctx.stroke();
      }
    }
    ctx.strokeStyle = '#ffd08a55'; ctx.lineWidth = 0.05 * m; ctx.beginPath(); ctx.ellipse(x, y, ESP_CFG.rafael.raio * 0.75 * m, ESP_CFG.rafael.raio * 0.75 * m * 0.5, 0, 0, Math.PI * 2); ctx.stroke();   // alcance no chão
  } else {
    const r = (0.6 + 0.06 * Math.sin(T * 10)) * m, g = ctx.createRadialGradient(x, y - 0.8 * m, 0, x, y - 0.8 * m, r * 1.5), az = A.quem === 'lucca';   // Lucca: brilho laranja (Carlos 22/12)
    g.addColorStop(0, az ? '#ffa03066' : '#ffe08a44'); g.addColorStop(1, az ? '#ff5a0a00' : '#ffd34a00'); ctx.fillStyle = g; ctx.beginPath(); ctx.arc(x, y - 0.8 * m, r * 1.5, 0, Math.PI * 2); ctx.fill();
  }
  ctx.restore();
}

elEspecial.addEventListener('pointerdown', e => { e.preventDefault(); e.stopPropagation(); usarEspecial(); });
const ESPECIAL2 = { carlos: () => comecarMisseis(), leo: () => comecarGigante(), lucca: () => comecarRaioVermelho(), rafael: () => comecarGeiser() };   // Carlos 28/12: o especial 2 de cada um (os outros ainda vão ser criados)
const especial2Ativo = () => misseisAtivo() || gigante() || raioVermelho() || geiser();
function usarEspecial2() {   // botão 2 cheio: usa o especial 2 (Carlos 30/12: só a borda dele zera; se o 1 estiver ligado, ele para na hora)
  if (!especial2Cheio() || especial2Ativo() || raf.morto || pausado()) return;
  const f = ESPECIAL2[personagem];
  if (!f) { popups.push({ x: raf.x, y: raf.y, txt: 'ESPECIAL 2 EM BREVE', t: 0, cor: ESP_CFG.cor[personagem] }); return; }
  if (esp.ativo) terminarEspecial();   // o 1 para na hora, sem a finalização
  pararFinalizacao(); raf.soco = null;
  esp.carga2 = 0; mostrarEspecial(); f();
}
elEspecial2.addEventListener('pointerdown', e => { e.preventDefault(); e.stopPropagation(); usarEspecial2(); });
addEventListener('keydown', e => { if (!e.repeat && e.code === 'KeyE' && jogando) usarEspecial(); if (!e.repeat && e.code === 'KeyR' && jogando) usarEspecial2(); });
mostrarEspecial();
