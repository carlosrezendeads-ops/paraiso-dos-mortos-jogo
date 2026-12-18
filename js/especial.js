// Paraíso dos Mortos — ESPECIAL DE CADA PERSONAGEM (Carlos 18/12, igual ao Brawl Stars).
// Cada golpe ou tiro que ACERTA um zumbi enche a borda do botão de especial (sentido horário). Cheia: o botão pulsa, treme e solta fogo;
// o jogador usa quando quiser (botão próprio, do lado do de atacar; no PC, tecla E). Guardado não se perde; morreu, zera.
// Léo — FÚRIA (10 s): todo golpe sem arma de fogo vira o 3º soco (joga o zumbi longe) e bate 10x mais forte.
// Rafael — GIRO DO CANO (10 s): roda sem parar com o cano (dá pra andar girando); todo zumbi em volta leva golpe com +100% de dano.
// Carlos — RAJADA (10 s): atira sozinho no zumbi mais perto, 3 tiros por segundo, alternando as duas mãos, SEM gastar bala; 50% de HEADSHOT.
// Acabou: volta pra arma de antes, gastando bala normal. Sem cano/pistola na mochila, o especial usa um mesmo assim (as caixas dão de sobra: passivas.js).
// Os golpes do especial não enchem a borda de novo. Usa raf, zumbis, golpearZumbis, alvoDoTiro, ARMAS, personagem, telaDe, ctx, C (jogo.js, zumbis.js, armas.js).
'use strict';

const ESP_CFG = {
  acertos: 15,   // acertos pra encher
  leo: { dura: 10, dano: 10, longe: { outro: 2, lento: 2, mulher: 2, magro: 2, gravida: 2.5, menino: 3, gordo: 1, bebe: 'some' } },   // x a distância do 3º soco (Carlos 18/12)
  rafael: { dura: 10, volta: 0.32, raio: 2.4, dano: 2 },   // s por volta; dano = +100%
  carlos: { dura: 10, cada: 1 / 3, headshot: 0.5 },
  cor: { leo: '#ff6a1a', rafael: '#ffb347', carlos: '#ffd34a' },
};
const esp = { carga: 0, ativo: null };   // ativo = { quem, t, ... }
const elEspecial = document.getElementById('btEspecial');
const especialCheio = () => esp.carga >= ESP_CFG.acertos;
const furia = () => esp.ativo && esp.ativo.quem === 'leo';
const golpeDoEspecial = a => !!(a && a.doEspecial);

function mostrarEspecial() {
  if (personagem === 'rafael' && esp.carga >= ESP_CFG.acertos * 0.5 && FOL['girando-cano'] === undefined) {   // a folha do giro baixa quando a borda passa da metade
    FOL['girando-cano'] = null; folhaDe('rafael', 'girando-cano').then(f => { FOL['girando-cano'] = f; }, () => { delete FOL['girando-cano']; });
  }
  elEspecial.style.setProperty('--p', Math.min(1, esp.carga / ESP_CFG.acertos));
  elEspecial.style.setProperty('--cor', ESP_CFG.cor[personagem] || '#ffd34a');
  elEspecial.classList.toggle('cheio', especialCheio() && !esp.ativo);
  elEspecial.classList.toggle('usando', !!esp.ativo);
}
// golpearZumbis (zumbis.js) chama a cada acerto
function carregarEspecial(arma) {
  if (esp.ativo || golpeDoEspecial(arma) || especialCheio()) return;
  esp.carga++; mostrarEspecial();
  if (especialCheio()) { tocarSom('cura', 0.9, null, 0.7); popups.push({ x: raf.x, y: raf.y, txt: 'ESPECIAL PRONTO!', t: -0.6, cor: ESP_CFG.cor[personagem] }); }
}
function zerarEspecial() { terminarEspecial(); esp.carga = 0; mostrarEspecial(); }

function usarEspecial() {
  if (!especialCheio() || esp.ativo || raf.morto || pausado() || (typeof juntos !== 'undefined' && juntos.estado !== 0)) return;
  const quem = ESP_CFG[personagem] ? personagem : 'rafael';
  esp.carga = 0; esp.ativo = { quem, t: 0, mao: raf.naMao, prox: 0, volta: 0 };
  raf.soco = null; raf.chute = null;
  if (quem === 'leo') raf.naMao = null;                 // fúria: no soco
  if (quem === 'rafael') raf.naMao = 'cano';            // giro: com o cano (o dele ou um "de mentira", sem gastar)
  if (quem === 'carlos') raf.naMao = 'pistola';         // rajada: com a pistola
  desenharMochila();
  tremor = Math.max(tremor, 0.35); tocarSom(quem === 'carlos' ? 'tiro' : 'grito', 1, null, quem === 'leo' ? 0.8 : 1);
  popups.push({ x: raf.x, y: raf.y, txt: { leo: 'FÚRIA!', rafael: 'GIRO DO CANO!', carlos: 'RAJADA!' }[quem], t: -0.8, cor: ESP_CFG.cor[quem] });
  mostrarEspecial();
}
function terminarEspecial() {
  const A = esp.ativo; if (!A) return;
  esp.ativo = null; raf.naMao = A.mao && inv.includes(A.mao) ? A.mao : null; if (A.quem === 'rafael') raf.soco = null; desenharMochila(); mostrarEspecial();
}

// a cada quadro (jogo.js), depois do movimento
function atualizarEspecial(dt) {
  const A = esp.ativo; if (!A) return;
  if (raf.morto) return terminarEspecial();
  A.t += dt;
  if (A.quem === 'leo') { if (A.t >= ESP_CFG.leo.dura) terminarEspecial(); return; }
  if (A.quem === 'rafael') {
    const R = ESP_CFG.rafael, ang = A.t / R.volta * Math.PI * 2;
    [raf.dir, raf.espelho] = direcaoDoMundo(Math.cos(ang), Math.sin(ang));
    raf.soco = { t: ARMAS.cano.tempo * 0.6, arma: ARMAS.cano, mao: Math.floor(A.t / 0.15) % 2, alvo: null, giro: true };   // pose do golpe com o braço esticado, trocando de lado
    const volta = Math.floor(A.t / R.volta * 3);   // 3 golpes por volta: pega quem estiver em volta
    if (volta > A.volta) {
      A.volta = volta; tocarSom('vento', 0.8, null, 1.3);
      for (const z of [...zumbis]) if (apanhavel(z) && Math.hypot(z.x - raf.x, z.y - raf.y) < R.raio && linhaLivre(raf.x, raf.y, z.x, z.y))
        golpearZumbis(0, 0, z, { ...ARMAS.cano, alcance: R.raio, doEspecial: true, mult: R.dano, nome: 'cano' });
    }
    if (A.t >= R.dura) terminarEspecial();
    return;
  }
  if (A.quem === 'carlos') {
    const K = ESP_CFG.carlos, P = ARMAS.pistola;
    if (A.t >= A.prox && !raf.soco) {
      A.prox = A.t + K.cada;
      const z = alvoDoTiro(P.alcance);
      if (z) {
        A.mao2 = !A.mao2; A.clarao2 = A.mao2 ? 0.06 : 0;   // alterna as mãos: um tiro de cada pistola (o da outra mão: desenharEspecial)
        virarPro(z); raf.soco = { t: 0, arma: P, alvo: z }; if (!A.mao2) clarao = TIRO.clarao; contarTiro(P); tocarSom(P.uso, 1, null, A.mao2 ? 1.06 : 1);
        fazerBarulho(raf.x, raf.y, ZCFG.barulho.tiro * (passiva().barulho || 1));
        golpearZumbis(0, 0, z, { ...P, doEspecial: true, headshot: K.headshot, critico: 'HEADSHOT!' });
      }
    }
    if (A.t >= K.dura) terminarEspecial();
  }
}
// a regra do golpe durante o especial (zumbis.js golpearZumbis): rajada 50% de headshot; fúria = 3º soco 10x
const criticoDoEspecial = arma => golpeDoEspecial(arma) && arma.headshot !== undefined && Math.random() < arma.headshot;   // rajada: 50% (o giro é dano em dobro, sem crítico garantido)

// por baixo do personagem: aura da fúria, anel do giro, brilho da rajada
function desenharEspecial() {
  const A = esp.ativo; if (!A) return;
  const m = C.px_por_metro, [x, y] = telaDe(raf.x, raf.y), T = performance.now() / 1000;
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
    const R = ESP_CFG.rafael, ang = A.t / R.volta * Math.PI * 2;
    for (let k = 0; k < 4; k++) {   // redemoinho (Carlos 18/12: girando de verdade, tipo tornado): faixas curvas em volta do corpo, de baixo até a cabeça
      const h = 0.25 + k * 0.45, rr = 0.55 + k * 0.08, a0 = ang * 1.3 + k * 1.7;
      ctx.strokeStyle = `rgba(255,236,200,${0.35 - k * 0.05})`; ctx.lineWidth = (0.09 - k * 0.012) * m; ctx.beginPath();
      for (let a = 0; a <= 2.6; a += 0.2) { const [px, py] = telaDe(raf.x + Math.cos(a0 + a) * rr, raf.y + Math.sin(a0 + a) * rr, h + a * 0.04); a ? ctx.lineTo(px, py) : ctx.moveTo(px, py); }
      ctx.stroke();
    }
    ctx.strokeStyle = '#ffd08a66'; ctx.lineWidth = 0.06 * m; ctx.beginPath();
    for (let a = 0; a <= Math.PI * 2 + 0.01; a += 0.2) { const [px, py] = telaDe(raf.x + Math.cos(a) * R.raio * 0.8, raf.y + Math.sin(a) * R.raio * 0.8); a ? ctx.lineTo(px, py) : ctx.moveTo(px, py); }
    ctx.stroke();
  } else {
    if (A.clarao2 > 0) {   // tiro da outra mão: clarão do lado oposto da boca da arma
      A.clarao2 -= 1 / 60; const [fx, fy] = frenteDoRafael(), [bx, by] = telaDe(raf.x + fx * 0.55 - fy * 0.35, raf.y + fy * 0.55 + fx * 0.35, raf.agachado ? 0.85 : 1.3);
      const g2 = ctx.createRadialGradient(bx, by, 0, bx, by, 0.35 * m); g2.addColorStop(0, '#fffbe8'); g2.addColorStop(0.4, '#ffd65aaa'); g2.addColorStop(1, '#ff8a2a00');
      ctx.fillStyle = g2; ctx.beginPath(); ctx.arc(bx, by, 0.35 * m, 0, Math.PI * 2); ctx.fill();
    }
    const r = (0.6 + 0.06 * Math.sin(T * 10)) * m, g = ctx.createRadialGradient(x, y - 0.8 * m, 0, x, y - 0.8 * m, r * 1.5);
    g.addColorStop(0, '#ffe08a44'); g.addColorStop(1, '#ffd34a00'); ctx.fillStyle = g; ctx.beginPath(); ctx.arc(x, y - 0.8 * m, r * 1.5, 0, Math.PI * 2); ctx.fill();
  }
  ctx.restore();
}

elEspecial.addEventListener('pointerdown', e => { e.preventDefault(); e.stopPropagation(); usarEspecial(); });
addEventListener('keydown', e => { if (!e.repeat && e.code === 'KeyE' && jogando) usarEspecial(); });
mostrarEspecial();
