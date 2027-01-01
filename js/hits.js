// Paraíso dos Mortos — CONTADOR DE HITS (Carlos 01/01): no lugar do "+moedas" em cada golpe, aparece a contagem de acertos seguidos,
// como nos jogos de luta ("12 HITS"). 2 s sem acertar = zera (some com fade). Cada zumbi acertado conta 1 (o tornado pegando 5 = +5).
// A cor começa amarela e vai esquentando conforme o número sobe (HITS.cores). Os acertos da ajuda dos amigos não contam (amigos.js).
// As moedas continuam entrando no contador de cima (poderes.js pagarGolpe); o "+N" só aparece em quem morre sem ter apanhado (granada etc.).
'use strict';
const HITS = { zera: 2, cores: [[1, '#ffe14a'], [10, '#ffc02e'], [20, '#ff9a1f'], [35, '#ff6a14'], [55, '#ff3a12'], [80, '#ff1f4a'], [120, '#ff2ab0']] };   // [a partir de, cor]
const hits = { n: 0, t: 0 };
const elHits = document.getElementById('hits'), elHitsN = elHits.querySelector('b');
const corDoHit = n => HITS.cores.reduce((c, [de, cor]) => n >= de ? cor : c, HITS.cores[0][1]);
function contarHit() {
  if (typeof golpeDeAmigo !== 'undefined' && golpeDeAmigo) return;
  hits.n++; hits.t = 0; elHitsN.textContent = hits.n; placar.maxHits = Math.max(placar.maxHits || 0, hits.n);   // maior sequência: vai pro resultado (fase.js) e pra tela de morte
  elHits.style.setProperty('--cor', corDoHit(hits.n)); elHits.classList.toggle('quente', hits.n >= 80);
  elHits.classList.remove('some', 'bate'); void elHits.offsetWidth; elHits.classList.add('bate'); elHits.hidden = false;   // pulinho a cada acerto
}
function atualizarHits(dt) {
  if (!hits.n) return;
  if ((hits.t += dt) >= HITS.zera) { hits.n = 0; elHits.classList.add('some'); }   // fade (CSS); escondido de vez depois
}
function zerarHits() { hits.n = 0; hits.t = 0; elHits.hidden = true; }
elHits.addEventListener('animationend', e => { if (e.animationName === 'hitsSome' && !hits.n) elHits.hidden = true; });
