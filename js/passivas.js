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
    lista: ['Braço pesado: com barra de ferro ou taco, bate mais forte; com a barra, às vezes derruba o zumbi de uma vez só', 'Barra de ferro e taco duram o dobro na mão dele'],   // Carlos 18/12: só o mais importante; 21/12: sem duplo sentido
    especial: { nome: 'TORNADO', texto: 'Vira um furacão de ferro: enquanto você segura o atacar, ele roda no meio da zumbizada. Quem chegar perto sai voando longe e ainda derruba os outros pelo caminho.' },
    golpe: { cano: { chance: 0.30 }, taco: { chance: 0 }, pistola: { chance: 0.15, mata: true } }, usos: { cano: 2, taco: 2 }, lote: 1.1,   // Carlos 27/12: crítico só com o cano (taco não; soco já não tinha)
    combo: { socos: 3, janela: 1.3, dano: 2, recuo: 6, dura: 2.6, sobe: 1, roberto: 3, robertoDura: 1.4 },   // Carlos 26/12: 3º golpe de cano/taco = tacada (zumbis.js); roberto = só recua 3 m, de pé
    bracos: 1.15, corrida: 1.07, cansaco: 1.03,
    // Carlos 23/12: quadros da escolha no padrão do Lucca (sem número nenhum nos textos)
    skin: 'Empresário de Ferro',
    historia: 'Antes do fim do mundo, o Rafael era um empresário de sucesso, dono da Bella Casa Shop e do Paraíso do Encanador. Quando o apocalipse começou, ele fez o que qualquer dono de loja faria: baixou as portas, trancou tudo e se escondeu lá dentro, esperando a poeira baixar. Mas a poeira não baixou. Quando finalmente criou coragem e pisou na rua, encontrou um mundo completamente diferente daquele que conhecia: vitrines quebradas, carros abandonados e mortos andando onde antes passavam clientes. Sem cliente pra atender e sem nota fiscal pra emitir, o Rafael pegou a primeira barra de ferro do estoque e se adaptou do único jeito possível: virou um verdadeiro guerreiro do fim. Hoje ele defende cada esquina do bairro como defendia as próprias lojas.',
    video: 'assets/ui/video-rafael.mp4',
    jogo: 'O Rafael é o mestre das armas de ferro. Com barra de ferro ou taco na mão, ele bate mais forte que todo mundo, às vezes derruba o zumbi de uma vez só, e as armas dele duram o dobro, porque ele sabe cuidar do material (é coisa de quem tem loja de ferragem). Quando abre uma caixa, sempre dá um jeito de achar uma barra de ferro nova. No especial, vira o Tornado: gira no meio da zumbizada e manda pelos ares quem chegar perto. Como ele mesmo diz: “aqui na minha loja, zumbi não entra… e se entrar, não sai inteiro”.' },   // resistência 68 (Carlos 16/12): 70/68
  carlos: { forca: 73, velocidade: 88, resistencia: 80,
    lista: ['Bom de mira: a pistola dele derruba zumbi bem mais rápido', 'De vez em quando acerta aquele tiro certeiro que resolve na hora'],
    especial: { nome: 'VELHO OESTE', texto: 'Saca as duas pistolas e vira o caubói do Paraíso: apertando o atacar, dispara uma rajada de tiros, uma mão de cada vez, sem gastar bala. No fim, joga um boneco de pano amarrado num barril de pólvora: os zumbis correm todos pra cima dele, e o Carlos acende o pavio com um tiro. Zumbi nenhum fica de pé pra contar história.' },
    golpe: { cano: { chance: 0.15 }, taco: { chance: 0.10 }, tiro: { chance: 0.30, mata: true }, pistola: { chance: 0.25, mata: true, tiros: { gordo: 4, outro: 2 } } }, corrida: 1.17, cansaco: 0.875, bracos: 1.33, barulho: 0.7,
    skin: 'Pistoleiro do Paraíso',
    historia: 'O Carlos era um homem tranquilo, pai de família, daqueles que fazem churrasco no domingo e cumprimentam o bairro inteiro pelo nome. Mas o apocalipse levou tudo o que ele tinha. Depois de perder tudo, a calma deu lugar a uma raiva que não cabia no peito, e o Carlos decidiu colocar cada gota dela num único objetivo: estourar cabeças de mortos-vivos. Passou dias e noites treinando no meio dos escombros, mirando em latas, garrafas e no que mais aparecesse, até transformar o tiro numa arte. Hoje ele é o pistoleiro mais certeiro do Paraíso: silencioso, rápido e sem desperdiçar uma bala sequer.',
    video: 'assets/ui/video-carlos.mp4',
    jogo: 'O Carlos é o melhor atirador do grupo. Com a pistola na mão, ele derruba zumbi bem mais rápido que os outros e, de vez em quando, acerta aquele tiro certeiro na cabeça que resolve na hora. Ele também é o mais rápido correndo, cansa menos e faz pouco barulho, então chama menos atenção da zumbizada. Nas caixas, sempre aparece uma pistola nova pra ele. No especial, vira o caubói do Velho Oeste: saca as duas pistolas e dispara uma rajada sem gastar bala. Como ele mesmo diz: “cada bala tem um endereço… e o endereço é sempre a cabeça”.' },
  leo: { forca: 95, velocidade: 45, resistencia: 50,
    lista: ['Soco de marreta: derruba zumbi na mão, sem precisar de arma', 'No 3º soco seguido, o zumbi sai voando longe'],
    especial: { nome: 'FÚRIA', texto: 'Os olhos pegam fogo e o Léo esquece que arma existe. Todo soco vira bomba: zumbi vira bola de boliche e o bebê vira foguete. No fim, STRIKE: ergue um zumbi acima da cabeça e arremessa em cima dos outros; sem zumbi perto, arranca um pedaço do chão e joga no chefão.' },
    golpe: { pistola: { chance: 0.15, mata: true }, soco: { chance: 0.30, mata: true, forca: 2, recuoCritico: 5 }, cano: { chance: 0.15, forca: 1.25 }, taco: { chance: 0.10, forca: 1.25 } }, vida: 1.2, recuoSoco: 2.4, corrida: 0.85 * 1.15,   /* Carlos 24/12: corre 15% mais rápido */
    // Carlos 14/12: recuo do soco +20% (2 -> 2,4); 3º soco seguido no mesmo zumbi (até 'janela' s entre um e outro): 'dano' x o normal e voa 'recuo' m pra trás
    combo: { socos: 3, janela: 1.3, dano: 2, recuo: 4, dura: 2, sobe: 0.8, robertoLimpo: 0.3 }, cansaco: 1.045,
    menino: { longe: 1.4, rapido: 1.15 },   // Carlos 24/12: o soco no menino joga ele 40% mais longe e 15% mais rápido
    skin: 'Monstro da Academia',
    historia: 'O Léo sempre foi apaixonado por musculação. Acordava pensando em supino, dormia pensando em agachamento e nunca, jamais, pulou um dia de perna. Aí veio o apocalipse e fechou todas as academias da cidade. Para muita gente, foi o fim do mundo; para o Léo, foi o fim do treino, o que era muito pior. Sem anilha, sem halter e sem espelho pra conferir o bíceps, ele precisou improvisar: hoje o único exercício dele é socar crânio de zumbi. Ele conta cada soco como repetição, chama os zumbis gordos de “carga extra” e garante que nunca esteve tão em forma. Arma? Pra quê, se ele tem dois braços?',
    video: 'assets/ui/video-leo.mp4',
    jogo: 'O Léo resolve tudo na mão. O soco dele é uma marreta: derruba zumbi sem precisar de arma nenhuma, e no terceiro soco seguido no mesmo zumbi, o coitado sai voando longe. Ele aguenta mais pancada que todo mundo, mas por ser grandão é o mais lento do grupo e cansa mais rápido correndo. No especial, entra na Fúria: os olhos pegam fogo, ele corre tão rápido quanto o Carlos e cada soco vira bomba (zumbi vira bola de boliche e o bebê vira foguete). Como ele mesmo diz: “hoje é dia de braço… e de cabeça de zumbi”.' },   // Carlos 16/12: +10% de resistência (cansava 1,15; agora 1,15 / 1,1)
  // Carlos 22/12: o menino ciborgue (lucca.js). Soco igual ao do Rafael (bracos 1,15: 6 socos; Carlos 23/12, equilíbrio; era 1,2 = 5 socos); laser: 4 tiros matam (Roberto 7), 10% de crítico (Carlos 23/12);
  // velocidade 76 = corre 0,75% por ponto acima de 65; resistência 80 = cansa como o Carlos
  lucca: { forca: 46, velocidade: 76, resistencia: 80,
    lista: ['Braço robô: atira laser sem gastar munição e acerta zumbi lá longe (a chavinha troca pro soco)', 'Drone parceiro: segue o Lucca pra todo lado e atira sozinho nos zumbis'],
    especial: { nome: 'SOBRECARGA', texto: 'O braço robô fica laranja e o laser dispara muito mais rápido (é só apertar o atacar): zumbi atingido vira chuva de sangue. No fim, ele carrega uma bola de energia no punho, pula e soca o chão: uma cúpula gigante transforma os zumbis em esqueleto.' },
    golpe: { laser: { chance: 0.1, tiros: { gordo: 7, outro: 4 }, especial: { chance: 0, tiros: { gordo: 3, outro: 2 } } } },   // Carlos 23/12: 4 tiros matam (Roberto 7), 10% de CRÍTICO (dano triplo, não mata na hora); no especial 2 tiros (Roberto 3), com 40% de matar com 1 (lucca.js)
    bracos: 1.15, corrida: 1.08, cansaco: 0.875, andar: 0.93,   // Carlos 22/12 (noite): anda e corre um pouco mais devagar que o Carlos
    // Carlos 22/12: quadros da escolha (capa.js): história + skin, e o vídeo com o "como ele joga"
    skin: 'Garoto Ciborgue',
    historia: 'Na guerra dos Vingadores contra o Thanos, o Lucca foi atingido pelos destroços da batalha e perdeu um braço. Como pedido de desculpas, o Tony Stark não conseguiu recuperar o braço dele… mas, no lugar, deu a ele o braço mais potente do universo. Agora, com esse poder nas mãos, o Lucca sente que tem a responsabilidade de proteger o mundo de uma nova invasão: os zumbis.',
    video: 'assets/ui/video-lucca.mp4',
    jogo: 'O diferencial do Lucca é o laser do braço robô, que nunca precisa de munição. Na mochila ele carrega o Reator Stark LRN, que se recarrega sozinho o tempo todo, até enquanto ele atira; e se a barrinha azul zerar, é só esperar um pouquinho que o reator enche de novo. Com a chavinha ele troca o laser pelo soco da mão de ferro, e o drone parceiro vai junto ajudando. Como o próprio Lucca diz: “bala é coisa de quem não tem reator”.' },
};
const passiva = () => PASSIVAS[personagem] || {};
// regra do golpe de uma arma: chance de crítico, se mata na hora, força do golpe normal
function regraDoGolpe(arma) {
  const g = passiva().golpe || {}; let r = g[arma.nome] || (arma.tiro && g.tiro) || {}; if (arma.doEspecial && r.especial) r = { ...r, ...r.especial };   // especial.js: regra própria no especial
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

// COMBO DE MORTES (Carlos 26/12): Carlos, Lucca e Rafael matam 2 zumbis em até COMBO.em s (da 1ª à 2ª) e o PRÓXIMO golpe é o combo
// (Carlos: MIRA FINA, carlos-golpes.js; Lucca: soco de CHOQUE, lucca.js; Rafael: CANO SERRA, rafael-golpes.js). Fica guardado até ele usar;
// sem zumbi pro combo na hora do golpe, sai o golpe normal e o combo continua guardado. Mortes do próprio combo, do especial e da finalização não contam.
const COMBO = { mortes: 2, em: 10, quem: ['carlos', 'lucca', 'rafael'], cor: { carlos: '#ffd25a', lucca: '#5fd4ff', rafael: '#ff9a3c' } };
const comboMortes = { relogio: 0, mortes: [], pronto: false };
function zerarComboMortes() { comboMortes.mortes.length = 0; comboMortes.pronto = false; }
function atualizarComboMortes(dt) { comboMortes.relogio += dt; }
function contarMorteCombo(z) {   // poderes.js morrerZumbi: toda morte
  const C = comboMortes;
  if (!COMBO.quem.includes(personagem) || C.pronto || z.doCombo || z.doAmigo || z.doChoque || z.decap || z.partido || z.daSerra) return;
  if (esp.ativo || misseisAtivo() || carlosFim.ativo || lucca.fim || rafaelFim.ativo || carlosCombo.ativo || choque.ativo || serra.voo || raf.soco && (raf.soco.arma === ARMA_CHOQUE || raf.soco.arma === ARMA_SERRA)) return;
  C.mortes = C.mortes.filter(t => C.relogio - t <= COMBO.em); C.mortes.push(C.relogio);
  if (C.mortes.length < COMBO.mortes) return;
  C.mortes.length = 0; C.pronto = true;
  popups.push({ x: raf.x, y: raf.y, txt: 'COMBO PRONTO!', t: 0, cor: COMBO.cor[personagem], rapido: true }); tocarSom('pegar', 0.6, null, 1.3);
}
function golpeDeCombo() {   // jogo.js atacar: o golpe que vem depois das 2 mortes
  if (!comboMortes.pronto) return false;
  const ok = personagem === 'carlos' ? comecarMiraFina() : personagem === 'lucca' ? comecarChoque() : personagem === 'rafael' ? comecarSerraDoCombo() : false;
  if (ok) comboMortes.pronto = false;
  return ok;
}
