// Paraíso dos Mortos — MODO APOCALIPSE (Carlos 01/01): sem ondas. Os zumbis vão chegando sem parar, cada vez mais: começa com 1 de vez em quando
// e vai crescendo até vir muitos o tempo todo. O placar é quantos zumbis você mata (recorde por personagem). O outro modo é o HISTÓRIA (as ondas).
// Por dentro usa a mesma chegada das ondas (zumbis.js chegarZumbis: onda.fila), só que a fila é alimentada aqui a cada quadro, e a onda nunca "acaba".
// A cada APOC.nivel s sobe um NÍVEL: zumbis um pouco mais rápidos (onda.n = nível, até 9; o chefão não vem), quadro de melhoria (melhorias.js) e 2 kits
// espalhados nas próximas mortes. Caixa do céu a cada APOC.ceu s. Não tem "continuar" (não salva) e não tem multiplayer.
'use strict';
const APOC = {
  nivel: 60,                 // s por nível
  ritmo: [0.25, 0.32, 3],    // zumbis por segundo: no começo (1 a cada 4 s), quanto sobe por minuto, no máximo
  grupo: 50,                 // s: a cada tanto, os grupos que entram juntos pela mesma passagem crescem 1
  vivos: 80,                 // no máximo tantos vivos ao mesmo tempo (pro jogo não pesar)
  ceu: 120,                  // s entre as caixas do céu
  tipos: [[0, 'joao', 6], [15, 'maria', 3], [40, 'menino', 2], [70, 'magro', 2], [100, 'gordo', 1], [160, 'gravida', 1]],   // [a partir de s, tipo (TIPOS_ONDA), peso no sorteio]
};
let modoJogo = 'historia';
const apocalipse = () => modoJogo === 'apocalipse';
const apoc = { nivel: 1, falta: 0, ceu: 0 };
function zerarApocalipse() {   // começo da partida e "tentar de novo"
  Object.assign(apoc, { nivel: 1, falta: 0, ceu: APOC.ceu });
  Object.assign(onda, { n: 1, fila: [], t: 0, tempo: 0, reforco: 0, comecou: false, parte2: false, chao9: false });
  kitsDoNivel();
}
function kitsDoNivel() { onda.mortes = 0; onda.kits = [Math.floor(sorteio(3, 20)), Math.floor(sorteio(25, 55))]; }   // kits.js talvezSoltarKit: em quais mortes cai um kit
function sortearTipo(t) {
  const L = APOC.tipos.filter(([de]) => t >= de), tot = L.reduce((s, [, , p]) => s + p, 0); let r = Math.random() * tot;
  for (const [, k, p] of L) if ((r -= p) < 0) return TIPOS_ONDA[k];
  return 'lento';
}
// a cada quadro (zumbis.js chegarZumbis, no lugar do fim de onda): põe na fila os próximos zumbis
function alimentarApocalipse(dt) {
  const t = onda.tempo, nivel = 1 + Math.floor(t / APOC.nivel);
  if (nivel > apoc.nivel) { apoc.nivel = nivel; onda.n = Math.min(9, nivel); kitsDoNivel(); oferecerMelhoria(); anunciar('NÍVEL ' + nivel); }
  if ((apoc.ceu -= dt) <= 0) { apoc.ceu = APOC.ceu; soltarCaixaDoCeu(); }
  if ((apoc.falta -= dt) > 0 || vivosDaOnda() + onda.fila.length >= APOC.vivos) return;
  const R = APOC.ritmo, porSeg = Math.min(R[2], R[0] + R[1] * t / 60), grupo = 1 + Math.floor(Math.random() * (1 + t / APOC.grupo));
  const b = BAR[Math.floor(Math.random() * BAR.length)];
  for (let i = 0; i < grupo; i++) onda.fila.push({ t: t + i * sorteio(0.15, 0.4), b, tipo: sortearTipo(t) });
  apoc.falta = grupo / porSeg * sorteio(0.7, 1.3);
}
// recorde do APOCALIPSE: zumbis mortos, de cada personagem (no aparelho)
const CHAVE_APOC = 'paraiso-dos-mortos-recorde-apocalipse';
function recordeApocalipse() {
  let R = {}; try { R = JSON.parse(localStorage.getItem(CHAVE_APOC)) || {}; } catch (e) {}
  const antes = R[personagem], novo = placar.mortes > 0 && (!antes || placar.mortes > antes.mortes);
  if (novo) { R[personagem] = { mortes: placar.mortes, t: cronometro }; try { localStorage.setItem(CHAVE_APOC, JSON.stringify(R)); } catch (e) {} }
  return { novo, antes };
}
