// Paraíso dos Mortos — PASSIVAS DOS PERSONAGENS (Carlos 12/12). Tudo que cada um tem de diferente fica aqui, em números.
// golpe[arma]: chance = chance de crítico; mata = crítico mata na hora (senão vale 'vezes' golpes); forca = multiplica o dano do golpe normal.
// 'tiro' vale pra qualquer arma de fogo (pistola, calibre 12 quando entrar). usos = multiplica a vida útil da arma.
// recuoSoco = quantas vezes mais o zumbi recua com o soco. corrida = velocidade de correr; cansaco = quanto a energia gasta correndo; barulho = alcance do barulho; vida = quanto aguenta a mais;
// forca/velocidade/resistencia = barras da escolha de personagem; lista = a passiva explicada. lote = quantidade de munição/granada ao pegar. Usa personagem (jogo.js), ARMAS (zumbis.js).
'use strict';

const PASSIVAS = {
  rafael: { forca: 65, velocidade: 65, resistencia: 70,   // barras da tela de escolha (0 a 100)
    lista: ['Cano: 30% de chance de CRÍTICO (mata o zumbi comum com 1 golpe)', 'O cano dura 2x mais (300 golpes em vez de 150)', '+10% de munição ao pegar nas caixas'],
    golpe: { cano: { chance: 0.30 }, taco: { chance: 0.25 } }, usos: { cano: 2, taco: 2 }, lote: 1.1 },
  carlos: { forca: 55, velocidade: 85, resistencia: 70,
    lista: ['Corre 15% mais rápido', 'Faz menos barulho: atrai menos zumbis ao correr e atirar', 'Qualquer arma de fogo (pistola, calibre 12): 30% de chance de matar com 1 tiro só', 'Cano: 15% de chance de crítico'],
    golpe: { cano: { chance: 0.15 }, taco: { chance: 0.10 }, tiro: { chance: 0.30, mata: true } }, corrida: 1.15, barulho: 0.7 },
  leo: { forca: 95, velocidade: 45, resistencia: 50,
    lista: ['Soco forte: 3 socos matam um zumbi comum', 'Soco crítico (30%): mata com 1 soco só', 'Soco empurra o zumbi 2,4x mais longe; no crítico, 5x mais longe e ele cai morto depois de recuar', '3º soco seguido: dano dobrado e joga o zumbi pro alto, 4 m pra trás (30% de chance de matar o Roberto sem ele explodir)', '+20% de vida: aguenta mais pancada', 'Corre 15% mais devagar e cansa 5% mais rápido', 'Cano: +25% de dano e 15% de crítico'],
    golpe: { soco: { chance: 0.30, mata: true, forca: 2, recuoCritico: 5 }, cano: { chance: 0.15, forca: 1.25 }, taco: { chance: 0.10, forca: 1.25 } }, vida: 1.2, recuoSoco: 2.4, corrida: 0.85,
    // Carlos 14/12: recuo do soco +20% (2 -> 2,4); 3º soco seguido no mesmo zumbi (até 'janela' s entre um e outro): 'dano' x o normal e voa 'recuo' m pra trás
    combo: { socos: 3, janela: 1.3, dano: 2, recuo: 4, dura: 2, sobe: 0.8, robertoLimpo: 0.3 }, cansaco: 1.045 },   // Carlos 16/12: +10% de resistência (cansava 1,15; agora 1,15 / 1,1)
};
const passiva = () => PASSIVAS[personagem] || {};
// regra do golpe de uma arma: chance de crítico, se mata na hora, força do golpe normal
function regraDoGolpe(arma) {
  const g = passiva().golpe || {}, r = g[arma.nome] || (arma.tiro && g.tiro) || {};
  return { chance: r.chance ?? arma.chance ?? 0, mata: !!r.mata, forca: r.forca || 1, recuo: r.recuoCritico || 0, texto: arma.critico || 'CRÍTICO!' };
}
const usosDe = n => Math.round(ARMAS[n].usos * ((passiva().usos || {})[n] || 1));
const quantosAoPegar = q => Math.round(q * (passiva().lote || 1));
// começou a partida com este personagem (depois de continuar o jogo salvo): arma inteira ganha a vida útil dele; arma gasta nunca passa do máximo dele
function aplicarPassivas() {
  for (const n in usoArma) usoArma[n] = usoArma[n] >= ARMAS[n].usos ? usosDe(n) : Math.min(usoArma[n], usosDe(n));
  desenharMochila();
}
