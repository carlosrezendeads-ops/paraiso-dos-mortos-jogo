// Paraíso dos Mortos — MODO APOCALIPSE (Carlos 01/01): sem ondas. Os zumbis vão chegando sem parar, cada vez mais: começa com 1 de vez em quando
// e vai crescendo até vir muitos o tempo todo (ritmo do Carlos, 01/01: veja APOC.degrau). O placar é quantos zumbis você mata (recorde por personagem). O outro modo é o HISTÓRIA (as ondas).
// Por dentro usa a mesma chegada das ondas (zumbis.js chegarZumbis: onda.fila), só que a fila é alimentada aqui a cada quadro, e a onda nunca "acaba".
// A cada APOC.nivel s, sem aparecer nada na tela (Carlos 01/01: sem "nível 1, nível 2"): zumbis um pouco mais rápidos (onda.n, até 9; o chefão não vem) e 2 kits
// espalhados nas próximas mortes. A cada APOC.melhoria s: o quadro de melhoria (melhorias.js; só existe no APOCALIPSE). Salva no "Salvar e sair" (salvar.js). Caixa do céu a cada APOC.ceu s. Lojas todas fechadas, sem cadeado (lojas.js trancada). Não tem "continuar" (não salva).
// MULTIPLAYER (Carlos 01/01): o anfitrião solta os zumbis (em dobro, APOC.multi) e manda o nível e o relógio pros outros (juntos.js).
'use strict';
const APOC = {
  nivel: 60,                 // s por nível
  degrau: 20,                // s: a cada 20 s o ritmo sobe um degrau
  ritmo: [1 / 4, 1 / 3, 1 / 2, 1],   // zumbis por segundo nos primeiros degraus (1 a cada 4 s, 3 s, 2 s, 1 s); depois 2, 3, 4, 5... por segundo, sem parar
  multi: 2,                  // multiplayer: o dobro
  vivos: 60, vivosMulti: 80,    // no máximo tantos vivos ao mesmo tempo (Carlos 01/01: travava com muitos)
  melhoria: 30,              // s entre os quadros de melhoria (Carlos 01/01)
  ceu: 30,                   // s entre as caixas do céu (Carlos 01/01)
  tipos: [[0, 'joao', 6], [0, 'maria', 4], [40, 'menino', 2], [70, 'magro', 2], [120, 'gordo', 1], [180, 'gravida', 1]],   // [a partir de s, tipo (TIPOS_ONDA), peso no sorteio]
};
let modoJogo = 'historia';
const apocalipse = () => modoJogo === 'apocalipse';
const apoc = { nivel: 1, falta: 0, ceu: 0, melhoria: 0 };
function zerarApocalipse() {   // começo da partida e "tentar de novo"
  Object.assign(apoc, { nivel: 1, falta: 0, ceu: APOC.ceu, melhoria: APOC.melhoria });
  Object.assign(onda, { n: 1, fila: [], t: 0, tempo: 0, reforco: 0, comecou: false, parte2: false, chao9: false });
  kitsDoNivel();
}
function kitsDoNivel() { onda.mortes = 0; onda.kits = [Math.floor(sorteio(3, 20)), Math.floor(sorteio(25, 55))]; }   // kits.js talvezSoltarKit: em quais mortes cai um kit
function sortearTipo(t) {
  const L = APOC.tipos.filter(([de]) => t >= de), tot = L.reduce((s, [, , p]) => s + p, 0); let r = Math.random() * tot;
  for (const [, k, p] of L) if ((r -= p) < 0) return TIPOS_ONDA[k];
  return 'lento';
}
function subirNivel(nivel) {   // aqui e no convidado do multiplayer (juntos.js)
  apoc.nivel = nivel; onda.n = Math.min(9, nivel); kitsDoNivel();
}
function relogioDaMelhoria(dt) {   // a cada quadro (jogo.js), de cada jogador (no multiplayer cada um escolhe a sua): dt = 0 com o jogo pausado
  if (!apocalipse() || !onda.comecou || raf.morto || document.body.classList.contains('escolhendo')) return;
  if ((apoc.melhoria -= dt) <= 0) { apoc.melhoria = APOC.melhoria; oferecerMelhoria(); }
}
const ritmoApocalipse = t => { const d = Math.floor(t / APOC.degrau), R = APOC.ritmo; return (d < R.length ? R[d] : d - R.length + 2) * (juntos.ativo ? APOC.multi : 1); };   // zumbis por segundo
// a cada quadro (zumbis.js chegarZumbis, no lugar do fim de onda): põe na fila os próximos zumbis, cada um por uma passagem sorteada
function alimentarApocalipse(dt) {
  const t = onda.tempo, nivel = 1 + Math.floor(t / APOC.nivel);
  if (nivel > apoc.nivel) subirNivel(nivel);
  if ((apoc.ceu -= dt) <= 0) { apoc.ceu = APOC.ceu; soltarCaixaDoCeu(); }
  const teto = juntos.ativo ? APOC.vivosMulti : APOC.vivos;
  for (apoc.falta -= dt; apoc.falta <= 0 && vivosDaOnda() + onda.fila.length < teto; apoc.falta += 1 / ritmoApocalipse(t))
    onda.fila.push({ t: t + sorteio(0, 0.3), b: BAR[Math.floor(Math.random() * BAR.length)], tipo: sortearTipo(t) });
  if (apoc.falta < 0) apoc.falta = 0;   // lotado: espera abrir vaga
}
// recorde do APOCALIPSE: zumbis mortos, de cada personagem (no aparelho)
const CHAVE_APOC = 'paraiso-dos-mortos-recorde-apocalipse';
function recordeApocalipse() {
  let R = {}; try { R = JSON.parse(localStorage.getItem(CHAVE_APOC)) || {}; } catch (e) {}
  const antes = R[personagem], novo = !juntos.ativo && placar.mortes > 0 && (!antes || placar.mortes > antes.mortes);
  if (novo) { R[personagem] = { mortes: placar.mortes, t: cronometro }; try { localStorage.setItem(CHAVE_APOC, JSON.stringify(R)); } catch (e) {} }
  return { novo, antes };
}
