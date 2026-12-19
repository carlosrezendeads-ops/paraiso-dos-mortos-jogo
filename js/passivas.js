// Paraíso dos Mortos — PASSIVAS DOS PERSONAGENS (Carlos 12/12). Tudo que cada um tem de diferente fica aqui, em números.
// golpe[arma]: chance = chance de crítico; mata = crítico mata na hora (senão vale 'vezes' golpes); forca = multiplica o dano do golpe normal.
// 'tiro' vale pra qualquer arma de fogo (pistola, calibre 12 quando entrar). usos = multiplica a vida útil da arma.
// recuoSoco = quantas vezes mais o zumbi recua com o soco. corrida = velocidade de correr; cansaco = quanto a energia gasta correndo; barulho = alcance do barulho; vida = quanto aguenta a mais;
// bracos = multiplica a força de todo golpe sem arma de fogo (soco, cano, taco, também no chefão).
// forca/velocidade/resistencia = barras da escolha de personagem; lista = a passiva explicada. lote = quantidade de munição/granada ao pegar. Usa personagem (jogo.js), ARMAS (zumbis.js).
'use strict';

const PASSIVAS = {
  // Carlos 16/12: barras novas do Carlos e do Rafael, e o jogo segue elas: força = golpe (bracos, em relação à barra antiga: 75/65, 73/55);
  // velocidade = corrida, 0,75% a cada ponto acima de 65 (a mesma conta que já dava o Carlos 85 = +15% e o Léo 45 = -15%);
  // resistência = cansa menos correndo, na proporção da barra antiga 70 (68 -> 70/68 = cansa mais; 80 -> 70/80)
  rafael: { forca: 75, velocidade: 74, resistencia: 68,   // barras da tela de escolha (0 a 100)
    lista: ['Mestre do cano: 30% de chance de CRÍTICO (mata zumbi comum com 1 golpe)', 'Golpes 15% mais fortes e o cano dura o dobro'],   // Carlos 18/12: só o mais importante
    especial: { nome: 'TORNADO DO CANO', texto: 'Segura o cano feito taco de beisebol e gira até ficar tonto. Por 10 s, zumbi que chega perto leva cano em dobro e sai voando… e ainda leva o vizinho junto de carona.' },
    golpe: { cano: { chance: 0.30 }, taco: { chance: 0.25 }, pistola: { chance: 0.15, mata: true } }, usos: { cano: 2, taco: 2 }, lote: 1.1, bracos: 1.15, corrida: 1.07, cansaco: 1.03 },   // resistência 68 (Carlos 16/12): 70/68
  carlos: { forca: 73, velocidade: 88, resistencia: 80,
    lista: ['Pistola: zumbi comum cai com 2 tiros (os outros precisam de 3) e 25% de headshot', 'Outras armas de fogo: 30% de chance de matar com 1 tiro só'],
    especial: { nome: 'VELHO OESTE', texto: 'Saca as duas pistolas e vira o caubói do Paraíso. Por 10 s atira em todo zumbi por perto, uma mão de cada vez, sem gastar bala e com 50% de headshot. No fim sopra o cano e guarda no coldre, porque estilo também mata.' },
    golpe: { cano: { chance: 0.15 }, taco: { chance: 0.10 }, tiro: { chance: 0.30, mata: true }, pistola: { chance: 0.25, mata: true, tiros: { gordo: 4, outro: 2 } } }, corrida: 1.17, cansaco: 0.875, bracos: 1.33, barulho: 0.7 },
  leo: { forca: 95, velocidade: 45, resistencia: 50,
    lista: ['Soco forte: 3 socos matam um zumbi comum e 30% de chance de matar com 1 só', '3º soco seguido: o zumbi sai voando 4 m pra trás'],
    especial: { nome: 'FÚRIA', texto: 'Os olhos pegam fogo e o Léo esquece que arma existe. Por 10 s, todo soco vira o 3º soco, 10x mais forte: zumbi vira bola de boliche e o bebê vira foguete.' },
    golpe: { pistola: { chance: 0.15, mata: true }, soco: { chance: 0.30, mata: true, forca: 2, recuoCritico: 5 }, cano: { chance: 0.15, forca: 1.25 }, taco: { chance: 0.10, forca: 1.25 } }, vida: 1.2, recuoSoco: 2.4, corrida: 0.85,
    // Carlos 14/12: recuo do soco +20% (2 -> 2,4); 3º soco seguido no mesmo zumbi (até 'janela' s entre um e outro): 'dano' x o normal e voa 'recuo' m pra trás
    combo: { socos: 3, janela: 1.3, dano: 2, recuo: 4, dura: 2, sobe: 0.8, robertoLimpo: 0.3 }, cansaco: 1.045 },   // Carlos 16/12: +10% de resistência (cansava 1,15; agora 1,15 / 1,1)
};
const passiva = () => PASSIVAS[personagem] || {};
// regra do golpe de uma arma: chance de crítico, se mata na hora, força do golpe normal
function regraDoGolpe(arma) {
  const g = passiva().golpe || {}, r = g[arma.nome] || (arma.tiro && g.tiro) || {};
  return { chance: r.chance ?? arma.chance ?? 0, mata: !!r.mata, forca: (r.forca || 1) * (arma.tiro ? 1 : passiva().bracos || 1), recuo: r.recuoCritico || 0, tiros: r.tiros, texto: arma.critico || 'CRÍTICO!' };
}
const usosDe = n => Math.round(ARMAS[n].usos * ((passiva().usos || {})[n] || 1));
const quantosAoPegar = q => Math.round(q * (passiva().lote || 1));
// começou a partida com este personagem (depois de continuar o jogo salvo): arma inteira ganha a vida útil dele; arma gasta nunca passa do máximo dele
function aplicarPassivas() {
  for (const n in usoArma) usoArma[n] = usoArma[n] >= ARMAS[n].usos ? usosDe(n) : Math.min(usoArma[n], usosDe(n));
  desenharMochila();
}

// Carlos 18/12: cada personagem acha a arma do especial dele nas caixas, pra ter sempre de sobra:
// abriu uma caixa (chute) com MENOS de 2 dessa arma na mochila: aparece 1 nela; com 2, não aparece. Rafael = cano, Carlos = pistola; o Léo não precisa (soco).
// Vale no jogo sozinho e no multiplayer (cada um pelo seu personagem; o item novo aparece pra todos, juntos.js 'bp').
const PRESENTE = { rafael: 'cano', carlos: 'pistola' };
const quantasTem = it => armaSolta(it) ? inv.filter(x => x === it).length : inv.includes(it) ? (pilha[it] || 1) : 0;
function presenteNaCaixa(b) {
  const it = PRESENTE[personagem]; if (!it || b.sorteio || quantasTem(it) >= 2 || b.itens.includes(it)) return;
  b.itens.push(it); avisarMundo({ t: 'bp', id: b.id, it });
}
