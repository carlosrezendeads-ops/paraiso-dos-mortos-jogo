// Paraíso dos Mortos — MELHORIAS (Carlos 30/12; desde 01/01 só no MODO APOCALIPSE, a cada 30 s: apocalipse.js relogioDaMelhoria): aparece um quadro com 2 escolhas sorteadas; a escolhida deixa o
// personagem 15% melhor naquilo (escolher de novo soma: 1,15 x 1,15...), em cima do que o jogo já faz sozinho. O jogo pausa até escolher.
// No quadro só o nome ("+ATAQUE"), sem o número (Carlos 30/12). Fica salvo no "Salvar e sair" (salvar.js); morreu e recomeçou: zera (jogo.js recomecar).
'use strict';
const MELHORIA = { vezes: 1.15, espera: 1.2,   // espera: s depois do último zumbi cair até o quadro aparecer
  opcoes: { ataque: '+ATAQUE', vel: '+VELOCIDADE', ritmo: '+VELOCIDADE DE ATAQUE', vida: '+VIDA', especial: '+ESPECIAL', defesa: '+DEFESA' } };
const melhoria = { ataque: 0, vel: 0, ritmo: 0, vida: 0, especial: 0, defesa: 0 };   // quantas vezes cada uma foi escolhida
const fatorMelhoria = k => Math.pow(MELHORIA.vezes, melhoria[k] || 0);
// ataque: zumbis.js golpearZumbis · vel: jogo.js (andar e correr) · ritmo: jogo.js (golpe/tiro/arremesso) · vida: jogo.js perderVida, todo dano (e enche na hora) · defesa: só golpe de zumbi e do chefão (jogo.js, chefao.js) · especial: especial.js (cada morte enche mais)
const zerarMelhorias = () => { for (const k in melhoria) melhoria[k] = 0; fecharMelhoria(); };
function oferecerMelhoria() {   // apocalipse.js relogioDaMelhoria
  if (placar.concluida || raf.morto) return;
  setTimeout(() => {
    if (!jogando || raf.morto || placar.concluida) return;
    const el = document.getElementById('melhoria'), [a, b] = embaralhar(Object.keys(MELHORIA.opcoes));
    el.querySelector('h2').textContent = 'ESCOLHA UMA MELHORIA';
    el.querySelectorAll('button').forEach((bt, i) => { const k = i ? b : a; bt.textContent = MELHORIA.opcoes[k]; bt.onclick = () => escolherMelhoria(k); });
    el.hidden = false; document.body.classList.add('escolhendo');
  }, MELHORIA.espera * 1000);
}
function escolherMelhoria(k) {
  melhoria[k]++; if (k === 'vida') raf.vida = CFG.vida;
  popups.push({ x: raf.x, y: raf.y, txt: MELHORIA.opcoes[k], t: -0.4, cor: '#9dff7a' }); tocarSom('pegar', 0.8, null, 1.2);
  fecharMelhoria();
}
function fecharMelhoria() { const el = document.getElementById('melhoria'); if (el) el.hidden = true; document.body.classList.remove('escolhendo'); }
