// Paraíso dos Mortos — ZUMBIS
// Categorias (gosto do Carlos, 03/12): LENTOS (andam inteiros ou rastejam pela metade do corpo), RÁPIDOS (correm)
// e FORTES (correm, mais devagar que os rápidos). Parte 1: o lento inteiro.
// Alguns DORMEM pelo mapa (deitados) e ACORDAM com barulho: andar normal bem perto, correr, martelar, tiro.
// Andar bem devagar (direcional só um pouco empurrado) ou agachado NÃO acorda.
// Usa o que está no jogo.js (raf, telaDe, resolver, OITO, popups...), carregado depois deste arquivo.
'use strict';

// NOMES que o Carlos usa (não aparecem no jogo): lento = João, mulher = Maria, gordo = Roberto, magro = Magrelo, menino = o Menino. Poderes: poderes.js
// vel = andar em m/s (Carlos 09/12: +15% em todos)
const ZTIPOS = {
  // golpes = quantos golpes de cada arma matam (Carlos 09/12); crítico do cano e headshot da pistola valem 3 (ARMAS.vezes). Chefão: vida em vidas do Rafael (ARMAS.danoChefe)
  lento: { golpes: { soco: 6, cano: 3, pistola: 3 }, morre: 'zumbi-lento-morrendo', esqueleto: 'zumbi-lento-esqueleto', arranca: 'zumbi-lento-arrancando', vel: 0.977, passo: 0.3, anda: 'zumbi-lento-andando', levanta: 'zumbi-lento-levantando', bate: 'zumbi-lento-batendo', apanha: 'zumbi-lento-apanhando', baleado: 'zumbi-lento-baleado', parado: 'zumbi-lento-parado' },
  // a mulher (Carlos 08/12): mesma força e jeito do lento, outra aparência e voz mais fina; o esqueleto é o mesmo
  mulher: { golpes: { soco: 6, cano: 3, pistola: 3 }, voz: 1.22, morre: 'zumbi-mulher-morrendo', esqueleto: 'zumbi-lento-esqueleto', arranca: 'zumbi-mulher-arrancando', vel: 0.977, passo: 0.3, anda: 'zumbi-mulher-andando', emPe: 'zumbi-mulher-dormindo-em-pe', bate: 'zumbi-mulher-batendo', apanha: 'zumbi-mulher-apanhando', baleado: 'zumbi-mulher-baleado', parado: 'zumbi-mulher-parado' },
  // Roberto 50% maior (Carlos 09/12): escala = desenho 1,5x; raio = m que ocupa entre os zumbis (os outros 0,32)
  // o gordo (Carlos 08/12): um pouco mais lento, voz mais grossa. Só entra pelas passagens, nunca dorme no mapa. Apanhou o bastante e ele corre e explode (sobra só o resto no chão)
  gordo: { golpes: { soco: 7, cano: 4, pistola: 5 }, poder: 'explode', escala: 1.5, raio: 0.42, voz: 0.8, morre: 'zumbi-gordo-explodindo', cai: 'zumbi-gordo-caindo', quadrosMorte: 6, arranca: 'zumbi-gordo-arrancando', vel: 0.747, passo: 0.26, anda: 'zumbi-gordo-andando', corre: 'zumbi-gordo-correndo', incha: 'zumbi-gordo-inchando', bate: 'zumbi-gordo-batendo', apanha: 'zumbi-gordo-apanhando', baleado: 'zumbi-gordo-baleado', parado: 'zumbi-gordo-parado' },
  // o magro (Carlos 08/12): manco (perna ruim arrastando), um pouco mais alto (folhas com 292 px, os outros 272). Apanhou o bastante e ele ajoelha e joga a cabeça; cai de lado, sem cabeça: esqueleto próprio
  magro: { golpes: { soco: 6, cano: 4, pistola: 3 }, poder: 'cabeca', voz: 0.92, morre: 'zumbi-magro-cabeca', cai: 'zumbi-magro-morrendo', esqueleto: 'zumbi-magro-esqueleto', arranca: 'zumbi-magro-arrancando', vel: 0.977, passo: 0.3, anda: 'zumbi-magro-andando', bate: 'zumbi-magro-batendo', apanha: 'zumbi-magro-apanhando', baleado: 'zumbi-magro-baleado', parado: 'zumbi-magro-parado' },
  // o MENINO (Carlos 14/12): zumbi comum de uns 12 anos, sem o braço esquerdo, arrasta a perna direita; mesma força e jeito do João e da Maria, um pouco menor que eles (escala) e só um pouquinho mais lento (vel: 5% a menos);
  // voz um pouco mais fina; esqueleto: o do João, do tamanho dele. Entra misturado com João e Maria (ZCFG.onda.menino)
  menino: { golpes: { soco: 6, cano: 3, pistola: 3 }, escala: 0.86, voz: 1.15, morre: 'zumbi-menino-morrendo', esqueleto: 'zumbi-lento-esqueleto', arranca: 'zumbi-menino-arrancando', vel: 0.928, passo: 0.3, anda: 'zumbi-menino-andando', bate: 'zumbi-menino-batendo', apanha: 'zumbi-menino-apanhando', baleado: 'zumbi-menino-baleado', parado: 'zumbi-menino-parado' },
  // a GRÁVIDA (Carlos 14/12): mão na barriga e o outro braço esticado; mesma força da Maria, um pouco mais lenta (assumido 10%). Morta, cai de costas e, depois de
  // parto.espera s, a barriga incha e rasga (folha 'parindo', parto.dura s) e sai o BEBÊ correndo. Entra a partir da onda 5 (ONDAS.gravidas)
  gravida: { golpes: { soco: 6, cano: 3, pistola: 3 }, voz: 1.08, morre: 'zumbi-gravida-morrendo', pare: 'zumbi-gravida-parindo', parto: { espera: 1.2, dura: 2.2 }, esqueleto: 'zumbi-lento-esqueleto', arranca: 'zumbi-gravida-arrancando', vel: 0.879, passo: 0.28, anda: 'zumbi-gravida-andando', bate: 'zumbi-gravida-batendo', apanha: 'zumbi-gravida-apanhando', baleado: 'zumbi-gravida-baleado', parado: 'zumbi-gravida-parado' },
  // o BEBÊ (Carlos 14/12): sai da barriga da grávida morta e corre de quatro pra cima do jogador, o DOBRO da velocidade do João e da Maria. Assumido: morre com 1 golpe de qualquer arma; o tamanho já vem da folha (refazer_zumbis.py BEBE)
  // ataque: ataca 2x mais rápido que os outros (Carlos 14/12); chutar: é baixinho, o golpe de perto nele é o CHUTE (ARMAS.chute, jogo.js atacar)
  bebe: { golpes: { soco: 1, cano: 1, pistola: 3 }, ataque: 2, chutar: true, raio: 0.2, voz: 1.6, morre: 'zumbi-bebe-morrendo', vel: 0.977 * 2, passo: 0.16, anda: 'zumbi-bebe-correndo', bate: 'zumbi-bebe-batendo' },
  // o chefão da onda 10 (chefao.js): folha com figura de 300 px desenhada 'escala' vezes maior = 2x o Magrelo (Carlos 22/12 noite: +10%)
  // Carlos 22/12: chefão com 10x mais vida (10 -> 100) e 60% mais rápido (vel 0,805 -> 1,288)
  chefao: { vida: 195,   // Carlos 24/12: 35% a menos (era 300; 23/12 tinha triplicado os 100)
    chefe: true, escala: 1.95 * 1.1, raio: 0.85, raioParede: 0.6, colado: 0.95, tempoMorre: 2, voz: 0.6, morre: 'chefao-morrendo', anda: 'chefao-andando', corre: 'chefao-correndo', soco: 'chefao-soco', mordida: 'chefao-mordida', garra: 'chefao-garra', cuspe: 'chefao-cuspe', invocando: 'chefao-invocando', cotovelada: 'chefao-cotovelada', grito: 'chefao-grito', vel: 0.805 * 1.6 * 1.5, passo: 0.5, passoCorre: 0.7 },   // Carlos 22/12 (noite): +50% de novo
  // DO CHÃO (Carlos 21/12, chao.js): meio esqueleto que corre 50% mais que João e Maria; o de meio corpo se arrasta na velocidade deles.
  // Só correm/arrastam: bater e apanhar usam a mesma folha; saiConcreto/saiTerra = saindo do buraco (1 linha, 10 quadros); morrendo: 1 linha, 10 quadros
  esqueleto: { golpes: { soco: 6, cano: 3, pistola: 3 }, voz: 0.85, morre: 'zumbi-esqueleto-morrendo', quadrosMorte: 10, anda: 'zumbi-esqueleto-correndo', bate: 'zumbi-esqueleto-correndo', apanha: 'zumbi-esqueleto-correndo', saiConcreto: 'zumbi-esqueleto-saindo-concreto', saiTerra: 'zumbi-esqueleto-saindo-terra', vel: 0.977 * 1.5, passo: 0.42 },
  arrasta: { golpes: { soco: 6, cano: 3, pistola: 3 }, voz: 0.75, raio: 0.3, morre: 'zumbi-esqueleto-arrastando-morrendo', quadrosMorte: 10, anda: 'zumbi-esqueleto-arrastando', bate: 'zumbi-esqueleto-arrastando', apanha: 'zumbi-esqueleto-arrastando', saiTerra: 'zumbi-esqueleto-arrastando-saindo', vel: 0.977, passo: 0.3 },
  // rapido: { vel: 5.0, ... }, forte: { vel: 3.6, ... }, rastejante: { ... }  — nas próximas partes
};
// ARMAS (Carlos 09/12): usos = golpes até quebrar (armas.js); chance de CRÍTICO (cano) ou HEADSHOT (pistola) = 25%, vale 'vezes' golpes
// danoChefe = quanto tira do chefão, na régua da vida do Rafael (100): soco o mais fraco, depois cano, depois tiro (assumido 15, 30, 45)
// folha = pose de ataque do Rafael (+ '-agachado'); andando/agachado com a arma = 'andando-NOME' / 'agachado-NOME'; uso = som de todo golpe (mesmo errando)
// PISTOLA (Carlos 09/12): não gasta, gasta MUNIÇÃO (armas.js). Assumido: mira sozinha no zumbi visível mais perto até 'alcance' m, segurar = vai atirando
const ARMAS = {
  soco: { danoChefe: 15, tempo: 0.3, alcance: 1.15, perto: 0, som: 'soco', folha: 'soco' },                                       // s de um golpe; m
  cano: { usos: 150, chance: 0.25, vezes: 3, critico: 'CRÍTICO!', danoChefe: 30, tempo: 0.37, alcance: 1.45, perto: 0.8, som: 'cano', uso: 'vento', folha: 'batendo-cano' },   // vento = o cano cortando o ar; perto = m: com o cano não precisa chegar colado
  taco: { como: 'cano', usos: 150, chance: 0.20, vezes: 3, critico: 'CRÍTICO!', danoChefe: 30, tempo: 0.37, alcance: 1.45, perto: 0.8, som: 'taco', uso: 'vento', folha: 'batendo-taco' },   // Carlos 12/12: quase igual ao cano, só com menos chance de crítico (20% contra 25%). 'como' = usa as poses e os golpes-pra-matar do cano (Carlos 17/12: o taco tem poses próprias; as do cano só enquanto as dele não chegaram)
  calibre12: { tiro: true, leque: 80, linha: 2.6, cheio: 2.5, chumbos: 16, boca: { frente: 0.5, altura: 0.95, agachado: 0.62 }, municao: 8, chance: 0.25, vezes: 3, critico: 'HEADSHOT!', danoChefe: 70, tempo: 0.8, alcance: 7, perto: 0, uso: 'tiro', folha: 'andando-calibre12', folhaAgachado: 'agachado-calibre12', golpesComo: 'pistola', golpesDiv: 2, coice: 0.18 },   // Carlos 12/12: calibre 12 (só as poses de ANDAR existem; as de atirar o gerador recusou): atira na pose de mira com coice desenhado no código; mata zumbi comum com 1 tiro, 'golpesDiv' = metade dos tiros da pistola; usa a mesma munição
  // Carlos 14/12: segura o botão = FUNIL de mira de 'leque' graus (Carlos: 120, depois 80) (direcional aponta; sem mexer, mira no zumbi mais perto); solta = atira (armas.js atirarLeque): pega TODO zumbi dentro do funil até 'alcance' m;
  // dano como uma 12 de verdade (Carlos 14/12): quanto mais perto, mais forte (danoTiro12 em armas.js): colado 1,5x; até 'cheio' m o comum morre com 1 tiro; depois cai até 30% no fim do alcance. chumbos = bolinhas desenhadas voando. boca = onde sai o fogo (m)
  sanduiche: { comer: true, cura: 0.25, mordidas: 3, tempoPose: 0.3, danoChefe: 0, tempo: 0.9, alcance: 0, perto: 0, folha: 'comendo' },   // Carlos 12/12: na mão, o botão de atacar vira COMER (jogo.js); cura 25% da vida em 3 mordidas rápidas (3 poses de 0,3 s)
  granada: { granada: true, quantidade: 3, danoChefe: 60, tempo: 0.75, alcance: 0, perto: 0, folha: 'arremessando' },   // Carlos 11/12 (granada.js); quantidade = quantas vêm; danoChefe assumido
  lanca: { tiro: true, chama: true, municao: 30, alcance: 7, danoChefe: 40, tempo: 0.25, perto: 0, boca: { frente: 0.45, altura: 0.95, agachado: 0.62 }, folha: 'andando-lanca', folhaAgachado: 'agachado-lanca' },   // Carlos 16/12: lança-chamas (lancachamas.js); municao = combustível que vem com ele
  pistola: { tiro: true, municao: 30, chance: 0.25, vezes: 3, critico: 'HEADSHOT!', danoChefe: 45, tempo: 0.32, alcance: 13, perto: 0, uso: 'tiro', folha: 'atirando' },   // municao = balas que vêm com ela
};
// CHUTE (Carlos 14/12): golpe de todos os personagens no zumbi baixinho (bebê); mesma pose de chutar a caixa; conta como soco no dano
ARMAS.barricada = { barreira: true, quantidade: 6, danoChefe: 0, tempo: 0.4, alcance: 0, perto: 0, folha: 'soco' };   // Carlos 15/12: barricada que o jogador coloca (barricada.js); folha: até ter as poses segurando ela
ARMAS.metralhadora = { torre: true, quantidade: 1, danoChefe: 0, tempo: 0.4, alcance: 0, perto: 0, folha: 'soco' };   // Carlos 15/12: metralhadora automática que se coloca no chão (metralhadora.js)
// LASER do Lucca (Carlos 22/12, lucca.js): não gasta munição; mata igual a pistola do Carlos (passivas.js golpe.laser) e acerta de mais longe. boca = o bico no pulso do braço robô (ele é menor)
ARMAS.laser = { tiro: true, laser: true, infinito: true, chance: 0.1, vezes: 3, critico: 'CRÍTICO!', danoChefe: 45, tempo: 0.27, alcance: 15,   /* Carlos 23/12: um pouco mais rápido que a pistola (0,32) */ perto: 0, uso: 'tiro', golpesComo: 'pistola', boca: { frente: 0.5, altura: 1.1, agachado: 0.72 }, folha: 'atirando-laser' };
ARMAS.chute = { danoChefe: 15, tempo: 0.7, alcance: 1.3, perto: 0, som: 'chute', golpesComo: 'soco', folha: 'chutando' };
for (const n in ARMAS) ARMAS[n].nome = n;
for (const t of ['lento', 'mulher', 'gordo', 'magro', 'gravida', 'bebe', 'menino']) ZTIPOS[t].queima = `zumbi-${t}-queimando`;   // morte queimada (lancachamas.js)
for (const t of ['lento', 'mulher', 'gordo', 'magro', 'gravida', 'bebe', 'menino', 'esqueleto', 'arrasta']) { ZTIPOS[t].eletro = `zumbi-${t}-eletrocutado`; ZTIPOS[t].decap = `zumbi-${t}-decapitado`; }
for (const t of ['lento', 'mulher', 'gordo', 'magro', 'gravida', 'bebe', 'arrasta']) ZTIPOS[t].partido = `zumbi-${t}-partido`;   // partido ao meio pelo cano serra do Rafael (rafael-golpes.js); menino e esqueleto: o gerador de imagem recusou, morrem do jeito normal   // levando o choque do combo do Lucca (lucca.js)
const armaNaMao = () => ARMAS[raf.naMao] || (typeof laserLigado === 'function' && laserLigado() ? ARMAS.laser : ARMAS.soco);   // Lucca com a chavinha ligada: mão vazia = laser (lucca.js)
const ZCFG = {
  raio: 0.32,           // m, colisão
  levantar: 2.0,        // s do chão até ficar de pé
  despertar: 1.1,       // s pra acordar quem dorme em pé
  balancoSono: 1.3,     // s de cada lado do balanço de quem dorme em pé
  visao: 7,             // m: acordado, vê o Rafael até aqui (mesmo ele quieto)
  perde: 18,            // m: mais longe que isso ele perde o Rafael e vai até onde viu por último
  colado: 0.45,         // m: o mais perto que o Rafael e um zumbi de pé ficam um do outro (Carlos 07/12: mais perto; era 0,62)
  alcance: 0.5,         // m: o zumbi chega até aqui do Rafael e ataca (era 0,75)
  // barulho do Rafael = raio em metros que acorda/atrai zumbi
  barulho: { andar: 3.5, correr: 11, martelada: 9, tiro: 30 },
  devagar: 0.6,         // direcional empurrado menos que isso = andando devagar, sem barulho
  tempoBate: 1.1,       // s de um ataque (ergue, avança, agarra, morde, volta)
  esperaBate: 0,        // s a mais entre um ataque e outro (o preparo de 0,5 s já separa)
  derrubado: { golpes: 2, chao: 2, levanta: 1.3 },   // Carlos 24/12: atingido por um zumbi que voa de um golpe: leva 2 golpes, fica 'chao' s deitado e levanta devagar ('levanta' s)
  preparo: 0.2,         // s parado de braços estendidos na frente do Rafael antes de atacar (Carlos 07/12: 0,5; 24/12: chegou, ataca mais rápido)
  tempoApanha: 0.45,    // s da reação ao golpe (Carlos 05/12: um pouco menos tempo na pose)
  // chegada pelas passagens entre os entulhos (Carlos 08/12): vem de fora, arranca as tábuas uma a uma e entra
  chegada: { longe: 3,   // Carlos 19/12: nascem mais perto da cerca (eram 6 m)
    fora: 0.5, dentro: 2.1, fila: 0.85, lugares: [0.2, 0.5, 0.8] },   // m; até 3 lado a lado na cerca, os outros esperam atrás
  // descanso antes de cada onda (Carlos 09/12): sem espera antes da 1 (Carlos 29/12), 10 s antes da 2 e 3; depois +5 s por onda até 40 s antes da 9; 1 min antes do chefão (10).
  // Da 11 em diante (assumido): 40 s, e 1 min antes de cada chefão. Conta depois de matar o último; os que dormem no mapa não contam
  // da onda 3 em diante (Carlos 09/12): os que chegam vêm cada vez mais juntos (na 9 já entra todo mundo) e todos, fora o chefão,
  // ganham +10% de velocidade (andar e correr) e +5% de velocidade de ataque a cada onda
  // ganho (Carlos 14/12) = quanto mais rápido que no começo andam E atacam, em cada onda (onda 1 = 0, onda 2 = +10%...); da 10 em diante fica o da 9
  onda: { descanso: [0, 10, 10, 15, 20, 25, 30, 35, 40, 60], descansoDepois: 40, aPartir: 3, juntaPorOnda: 0.15, ganho: [0.25, 0.30, 0.35, 0.45, 0.55, 0.65, 0.75, 0.85, 0.95] },   // Carlos 19/12: começo menos lento, fim menos absurdo (era 0/10/20/35/50/70/95/110/130%)
  tempoArranca: 2.4,    // s pra arrancar uma tábua
  alcanceCerca: 1.1,    // m: Rafael encostado na cerca leva golpe pelo vão (e acerta o zumbi também)
  maxCorpos: 15,        // mais que isso, o corpo mais antigo e longe some
  limiteCorpos: 30,     // mais que isso, o mais antigo some mesmo perto
  esqueleto: 60,        // s depois de morto o corpo vira esqueleto, na mesma posição (Carlos 08/12)
  viraEsqueleto: 3,     // s da troca (o corpo vai sumindo e o esqueleto aparece)
  recuaDoCorpo: 1.3,    // m
  tempoMorre: 0.8,      // s caindo até ficar morto no chão
  empurrao: 0.06,       // m que ele recua ao levar o golpe (Carlos 05/12: só um pouquinho)
  mira: 2.5,            // m: apertou socar com zumbi até aqui (perto ou médio perto), o Rafael vira, chega colado nele e soca; mais longe, soca no lugar
  investida: 7, investidaAgachado: 5,   // m/s dessa chegada
};
// ONDAS (Carlos 14/12): quantos de cada tipo entram em cada onda (número exato), no mapa todo, divididos entre as 6 passagens. Onda 1: + os 2 que dormem no mapa.
// joao = lento, maria = mulher, menino, magro = Magrelo, gordo = Roberto, gravida. ladosGordo = os Robertos entram em passagens de lados opostos do mapa.
// ritmo = s em média entre um e outro; correndo = Robertos já entram correndo e explodem ao levar qualquer golpe, ao encostar no jogador ou na cerca com tábua.
// chefoes: antes da onda a tela escurece e aparece CHEFÃO; reforco = enquanto ele vive, entra 1 zumbi de qualquer tipo a cada tantos s
const RUAS_GP = ['rua-lateral', 'ricarte'];
const ONDAS = [
  // Carlos 23/12: quantidades novas; vel = velocidade dos zumbis nessa onda (1-3: +25%, 4-9: +10%); ruas = só entram por essas passagens
  // (ondas 1-3: a rua lateral do GP e a Ricarte, em frente; nada pelas passagens da Zezé Amaral)
  { joao: 4, maria: 4, ritmo: 3, vel: 1.25, ruas: RUAS_GP },   // Carlos 19/12: ondas 1 e 2 mais rápidas (ritmo era 6 e 4)
  { joao: 6, maria: 7, ritmo: 2.5, vel: 1.25, ruas: RUAS_GP },
  { joao: 9, maria: 10, menino: 5, ritmo: 3.5, vel: 1.25, ruas: RUAS_GP },
  { joao: 15, maria: 14, menino: 10, magro: 4, ritmo: 3, vel: 1.1 },
  { joao: 25, maria: 26, menino: 15, magro: 10, gordo: 3, ladosGordo: true, ritmo: 2.5, vel: 1.1 },
  { joao: 40, maria: 40, menino: 20, magro: 14, gordo: 8, gravida: 4, ritmo: 2, vel: 1.1 },
  { joao: 50, maria: 45, menino: 22, magro: 24, gordo: 10, gravida: 8, ritmo: 1.6, vel: 1.1 },
  { joao: 60, maria: 50, menino: 35, magro: 30, gordo: 20, gravida: 25, ritmo: 1.3, vel: 1.1 },
  // Carlos 21/12: onda 9 em duas partes. 1ª: 10 Robertos andando, um de cada vez (robertoCada s), cada um por uma passagem.
  // 2ª (depois = só quando morrer todo mundo da 1ª): 30 grávidas juntas, espalhadas pelas passagens, e os zumbis do chão (doChao, chao.js)
  // Carlos 23/12: 30 Robertos, 3 de cada vez a cada 3 s, 50% mais rápidos SÓ nesta onda (robertoVel); 30 s depois do começo, 50 saem do chão
  // no meio do mapa (area), 1 a cada meio segundo; as 20 grávidas na 2ª parte
  { joao: 65, maria: 70, menino: 50, magro: 30, gordo: 30, robertoCada: 3, robertoJuntos: 3, robertoVel: 1.5, ritmo: 1.2, vel: 1.1, depois: { gravida: 20 }, depoisCada: 6,
    doChao: { total: 50, cada: 0.5, aos: 30, area: [-22, 6, 2, 40], entreSi: 2.2 } },   // Carlos 21/12: Robertos de 3 em 3 s; depois 10 grávidas (1 a cada 6 s) e 30 do chão (1 a cada 2 s, alternando o lugar)
  { chefoes: 1, reforco: 5 },   // Carlos 22/12 (noite): um zumbi a cada 5 s enquanto o chefão vive (chefao.js reforcarChefao)
];
const GRUPO = [[2, 2], [2, 2.5], [2, 3], [2.5, 3.5], [3, 4], [3, 4.5], [3, 5], [3.5, 5.5], [4, 6]];   // Carlos 29/12: de quantos em quantos entram, por onda [menos, mais]; da 9 em diante fica o da 9
const TIPOS_ONDA = { joao: 'lento', maria: 'mulher', menino: 'menino', magro: 'magro', gordo: 'gordo', gravida: 'gravida' };
function dadosDaOnda(n) {   // da 11 em diante (assumido, Carlos 14/12): igual à 9 com 10% a mais de cada tipo a cada onda; chefão de novo na 20, 30...
  if (n <= ONDAS.length) return ONDAS[n - 1];
  if (n % 10 === 0) return ONDAS[9];
  const D = { ...ONDAS[8] }; delete D.robertoVel; for (const k in TIPOS_ONDA) D[k] = Math.round(ONDAS[8][k] * (1 + 0.1 * (n - ONDAS.length))); return D;
}
// onde dormem: [x, y, tipo, direção da folha (0 baixo, 1 baixo-dir, 2 dir, 3 cima-dir, 4 cima), espelho, em pé?]
const ZUMBIS_MAPA = [   // Carlos 23/12: 4 dormindo, 2 em pé e 2 deitados, espalhados (eram 2)
  [-6.5, 13.5, 'lento', 0, false],          // João deitado, perto do início
  [-3.5, -6.0, 'mulher', 1, false, true],   // Maria em pé, perto do início
  [-12.0, 33.0, 'lento', 2, true],          // João deitado, mais pro sul da avenida (Carlos 24/12: era a Maria, que não tem o desenho de dormir deitada: só aparecia o "!")
  [-6.0, -21.0, 'mulher', 3, false, true],  // Maria em pé, mais pro norte da avenida (só a Maria tem o desenho de dormir em pé; deitado, só o João: folhaPronta confere)
];
const ZFOL = {};   // nome da folha -> {spr, img}
const zumbis = [];

function criarZumbis() {
  for (const m of ZUMBIS_MAPA) if (folhaPronta(m) && !m.morto) criarDormindo(m);   // morto = já matou (jogo salvo: salvar.js)
}
// folhas que baixam depois do JOGAR (todo tipo fora o lento, e quem dorme em pé): esses zumbis só entram quando o desenho chega
const ZACOES = ['anda', 'corre', 'incha', 'cai', 'pare', 'soco', 'mordida', 'garra', 'cuspe', 'invocando', 'cotovelada', 'levanta', 'bate', 'apanha', 'baleado', 'parado', 'morre', 'esqueleto', 'arranca', 'saiConcreto', 'saiTerra'];
const tipoPronto = t => ZACOES.every(a => !ZTIPOS[t][a] || ZFOL[ZTIPOS[t][a]] && ZFOL[ZTIPOS[t][a]].img);
const folhaPronta = ([, , tipo, , , emPe]) => { const n = emPe ? ZTIPOS[tipo].emPe : ZTIPOS[tipo].levanta; return tipoPronto(tipo) && !!(n && ZFOL[n] && ZFOL[n].img); };   // sem o desenho de dormir (em pé ou deitado), não entra: ficaria invisível
async function carregarZumbisDepois() {
  carregarCabeca(); carregarAcido(); carregarRosto(); carregarChao();
  const faltam = ZUMBIS_MAPA.filter(m => !m.morto), nomes = new Set(Object.values(ZTIPOS).flatMap(T => [...ZACOES.map(a => T[a]), T.emPe, T.queima, T.eletro, T.decap, T.partido, T.grito]).filter(n => n && !ZFOL[n]));   // queima: morte queimada (lancachamas.js), não segura o zumbi de aparecer
  await Promise.all([...nomes].map(async n => {
    try { const [spr, img] = await Promise.all([fetch(`assets/zumbis/${n}.json`).then(r => r.json()), carregar(`assets/zumbis/${n}.${EXT_DESENHO}`)]); ZFOL[n] = { spr, img }; } catch (e) {}
  }));
  for (const m of faltam) if (folhaPronta(m) && !zumbis.some(z => z.mapa === m)) criarDormindo(m).nasceu = 0;   // surge aos poucos
}
function criarDormindo(mapa) {
  if (ehConvidado()) return {};   // multiplayer: no convidado os zumbis vêm do anfitrião
  const [x, y, tipo, dir, espelho, emPe] = mapa, z = { mapa, emPe, x, y, tipo, dir, espelho, estado: 'dormindo', t: 0, quadro: 0, dist: 0, ultimo: null, dano: 0 };   // dano: 0 a 1 (1 = morto)
  resolver(z, ZCFG.raio); zumbis.push(z); return z;
}

// barulho num ponto: acorda quem dorme dentro do raio; quem está acordado vem atrás
function fazerBarulho(x, y, r) {
  if (r <= 0) return;
  if (ehConvidado()) return barulhoDoConvidado(x, y, r);   // multiplayer: o barulho acorda os zumbis lá no anfitrião
  for (const z of zumbis) {
    if (z.estado === 'morto' || z.porta || usandoPoder(z) || Math.hypot(z.x - x, z.y - y) > r) continue;
    if (z.estado === 'dormindo') {
      z.estado = 'acordando'; z.t = 0; tocarSom('zgemido', 0.6, z);
      popups.push({ x: z.x, y: z.y, txt: '!', t: 0, cor: '#ff5040' });
    } else if (z.estado !== 'acordando') { z.estado = 'cacando'; z.ultimo = [x, y]; }
  }
}

function direcaoDoMundo(wx, wy) {   // direção no mundo -> [linha da folha, espelho]
  const sx = wx * EX[0] + wy * EY[0], sy = wx * EX[1] + wy * EY[1];
  const s = ((Math.round(Math.atan2(sy, sx) / (Math.PI / 4)) % 8) + 8) % 8;
  return OITO[s];
}

// ---------- chegada pelas passagens ----------
const onda = { n: 1, fila: [], t: 0, tempo: 0, comecou: false };   // fila = quem ainda vai chegar [{t, tipo, b, dano}]; t = s de descanso que faltam; tempo = s desde o começo da onda
const VEL_GERAL = 1.15 * 1.15 * 1.15;   // Carlos 26/12: mais 15% pra todos (o chefão também; o Roberto correndo pra explodir não: poderes.js velRobertoCorrendo). Carlos 14/12: todo zumbi (andando, correndo, Roberto, chefão) 15% mais rápido, em todo o jogo, e depois mais 15% em cima disso (o ganho por onda continua por cima); o passo da animação acompanha porque conta por distância
const ganhoDaOnda = () => { const G = ZCFG.onda.ganho; return 1 + G[Math.min(Math.max(onda.n, 1), G.length) - 1]; };
// Carlos 18/12: em todas as ondas, todo zumbi +15% de velocidade, menos o Roberto, que fica 15% mais lento (andando e correndo). O chefão não muda (chefao.js)
// Carlos 18/12 PISTOLA: João, Maria, grávida, Magrelo, menino e bebê caem com 3 tiros; Roberto com 5 (Léo e Rafael, 15% de headshot).
// O Carlos (passivas.js golpe.pistola.tiros): 2 tiros e 25% de headshot.
const VEL_TIPO = t => t === ZTIPOS.gordo ? 0.85 : 1.15;
// Carlos 19/12: Roberto CORRENDO bem mais lento, subindo devagar nas últimas ondas e sempre mais devagar que qualquer personagem correndo
// (Léo, o mais lento, corre 5,7 m/s). m/s por onda; da 10 em diante fica o da 9.
const ROBERTO_CORRE = [3.4, 3.5, 3.6, 3.8, 4.0, 4.2, 4.4, 4.7, 4.0];   // Carlos 21/12: na onda 9 corre igual à onda 5 (a 1ª em que ele aparece)
const velRobertoCorrendo = () => Math.min(ROBERTO_CORRE[Math.min(Math.max(onda.n, 1), ROBERTO_CORRE.length) - 1], CFG.correr * 0.85 * 0.9);
const velOnda = () => (onda.n !== FASE.ondaFinal && dadosDaOnda(onda.n).vel) || 1;   // Carlos 23/12: +25% nas ondas 1-3, +10% da 4 em diante (menos na do chefão)
const velRoberto = () => (onda.n !== FASE.ondaFinal && dadosDaOnda(onda.n).robertoVel) || 1;   // Carlos 23/12: Roberto 50% mais rápido só na onda 9
const MAIS_RAPIDO = 1.15;   // Carlos 29/12: zumbis andam e atacam 15% mais rápido (o chefão NÃO: chefao.js usa VEL_GERAL e ATAQUE_GERAL direto)
const velZumbi = (T, vel = T.vel) => vel * VEL_GERAL * MAIS_RAPIDO * VEL_TIPO(T) * ganhoDaOnda() * velOnda() * (T === ZTIPOS.gordo ? velRoberto() : 1);   // vel = outra velocidade do mesmo tipo (Roberto correndo)
const ataqueZumbi = () => ganhoDaOnda();   // divide o tempo do preparo e do ataque (também acelera os golpes do jogador: jogo.js)
const ATAQUE_GERAL = 1.15;   // Carlos 26/12: zumbis (e chefão: chefao.js) atacam 15% mais rápido; o ritmo do jogador não muda
const ritmoZumbi = () => ataqueZumbi() * ATAQUE_GERAL * MAIS_RAPIDO;
const MAIS_ZUMBIS = 1.15 * 2;   // Carlos 29/12: o DOBRO (fora a onda do chefão). Carlos 26/12: 15% mais zumbis nas ondas 1 a 9 (todos os tipos, também os do chão e as grávidas da 2ª parte)
const multZumbis = () => (typeof juntos !== 'undefined' ? juntos.mult : 1) * (onda.n < FASE.ondaFinal ? MAIS_ZUMBIS : 1);   // multiplayer: x jogadores (juntos.js)
const sorteio = (a, b) => a + Math.random() * (b - a), embaralhar = l => l.map(v => [Math.random(), v]).sort((p, q) => p[0] - q[0]).map(p => p[1]);
function prepararOnda(n) {
  const D = dadosDaOnda(n), K = ZCFG.onda, fila = [], mult = (typeof juntos !== 'undefined' ? juntos.mult : 1) * (n < FASE.ondaFinal ? MAIS_ZUMBIS : 1), vezes = k => Array.from({ length: Math.round((D[k] || 0) * mult) }, () => TIPOS_ONDA[k]);   // multiplayer: mais zumbis (juntos.js)
  const espalhar = l => { const r = []; for (const t of l) { r.push(t); for (let i = r.length - 1; i > 0 && r[i] === r[i - 1]; i--) { const j = r.findIndex((x, k) => k < i - 1 && x !== t && r[k + 1] !== t); if (j < 0) break; [r[i], r[j]] = [r[j], r[i]]; } } return r; };   // mesma espécie nunca colada na outra, quando dá
  const lista = espalhar(embaralhar(Object.keys(TIPOS_ONDA).flatMap(vezes)));
  const junta = Math.max(0, 1 - K.juntaPorOnda * Math.max(0, n - K.aPartir + 1));   // parte do intervalo normal entre um e outro: 0 = todos juntos
  let t = sorteio(0, 2) * junta;
  // Carlos 14/12: bem variado de onde surgem. Cada espécie tem a sua rodada de passagens (as 6, uma de cada vez, em ordem sorteada), então a mesma espécie
  // não repete a passagem até passar por todas; e nunca entra pela mesma passagem de um dos 3 últimos que entraram, de qualquer espécie
  const bolsa = {}, recentes = [], PORTAS = D.ruas ? BAR.filter(b => D.ruas.includes(b.nome)) : BAR;   // ruas: só por essas passagens
  const porta = tipo => {
    if (tipo === 'gordo' && D.ladosGordo) {   // Robertos um de cada lado do mapa (Carlos 14/12): as 2 passagens mais longe uma da outra, alternando
      const par = BAR.flatMap(a => BAR.map(c => [a, c])).sort((p, q) => Math.hypot(q[0].mx - q[1].mx, q[0].my - q[1].my) - Math.hypot(p[0].mx - p[1].mx, p[0].my - p[1].my))[0];
      return par[fila.filter(f => f.tipo === 'gordo').length % 2];
    }
    if (!bolsa[tipo] || !bolsa[tipo].length) bolsa[tipo] = embaralhar(PORTAS.length ? PORTAS : BAR);
    let i = bolsa[tipo].findIndex(b => !recentes.includes(b)); if (i < 0) i = 0;
    const b = bolsa[tipo].splice(i, 1)[0]; recentes.push(b); if (recentes.length > 3) recentes.shift(); return b;
  };
  let noGrupo = 0, portaGrupo = null;   // quantos ainda faltam entrar do grupo da vez
  let nr = 0; const rodaRoberto = embaralhar(PORTAS.length ? PORTAS : BAR);   // os Robertos que vêm juntos: cada um por uma passagem; robertoCada: os Robertos entram um de cada vez, fora da conta dos outros
  for (const tipo of lista) { if (D.robertoCada && tipo === 'gordo') { fila.push({ t: 2 + Math.floor(nr / (D.robertoJuntos || 1)) * D.robertoCada + Math.random() * 0.4, b: rodaRoberto[nr++ % rodaRoberto.length], tipo }); continue; } if (!noGrupo) { noGrupo = Math.round(sorteio(...GRUPO[Math.min(n, GRUPO.length) - 1])); portaGrupo = porta(tipo); }
    fila.push({ t, b: tipo === 'gordo' && D.ladosGordo ? porta(tipo) : portaGrupo, tipo, correndo: tipo === 'gordo' && D.correndo });
    t += --noGrupo > 0 ? sorteio(0.15, 0.4) : D.ritmo * 0.6 * junta * sorteio(0.7, 1.3); }   // Carlos 29/12: entram em grupos pela mesma passagem (GRUPO), com menos tempo entre um grupo e outro
  for (let i = 0; i < (D.chefoes || 0); i++) fila.push({ t: 0, b: porta('chefao'), tipo: 'chefao' });
  Object.assign(onda, { n, fila: fila.sort((p, q) => p.t - q.t), t: K.descanso[n - 1] ?? (D.chefoes ? K.descanso[9] : K.descansoDepois), tempo: 0, reforco: 0, comecou: false, parte2: false, chao9: false });
  sortearKits(n, fila.length);
}
// zumbi que volta a valer de onde estava (multiplayer: assumi a partida; jogo salvo: continuar): sem golpe pela metade
function retomarZumbi(z, mortoT = 99) {
  z.local = 0; z.fig = null; z.tx = undefined; z.acao = null; z.tabua = null; z.quadro = 0; z.ultimo = null; z.nasceu = 1.5; z.dist = z.dist || 0;
  if (z.estado === 'morto') { z.t = mortoT; return; }
  z.t = 0;
  if (z.estado === 'jogando' || (z.estado === 'furioso' && !z.correndo)) Object.assign(z, { estado: 'cacando', incha: null, pisca: 0 });
  else if (z.estado === 'furioso') Object.assign(z, { t: POD.explode.raiva, incha: null });
  if (z.estado === 'arrancando' || z.estado === 'entrando') z.estado = 'parado';
  if (z.estado === 'saindo') z.estado = 'cacando';   // saindo do chão (chao.js): já sai caçando
}
const vivosDaOnda = () => zumbis.filter(z => z.deFora && z.estado !== 'morto').length;
const naCerca = (b, u, fora) => [b.a[0] + b.U[0] * u + b.n[0] * fora, b.a[1] + b.U[1] * u + b.n[1] * fora];   // u = ao longo da cerca; fora > 0 = lado de fora
function chegarZumbis(dt) {
  if (ehConvidado()) return;   // multiplayer: quem solta os zumbis é o anfitrião
  const K = ZCFG.chegada, dist = p => Math.hypot(p.x - raf.x, p.y - raf.y);
  const mortos = zumbis.filter(z => z.estado === 'morto'), some = z => zumbis.splice(zumbis.indexOf(z), 1);
  if (mortos.length > ZCFG.maxCorpos) { mortos.sort((a, b) => b.t - a.t); const v = mortos.find(z => dist(z) > 20) || (mortos.length > ZCFG.limiteCorpos && mortos[0]); if (v) some(v); }
  for (const z of mortos) if (!esqueletoDe(z) && z.t > fimDoCorpo(z) + ZCFG.viraEsqueleto) some(z);   // resto da explosão
  if (!onda.comecou) { if ((onda.t -= dt) > 0) return; onda.comecou = true; if (dadosDaOnda(onda.n).chefoes) abrirCenaChefao(); else anunciarOnda(onda.n); return; }
  onda.tempo += dt;
  reforcarChefao(dt);
  if (apocalipse()) alimentarApocalipse(dt);   // modo APOCALIPSE (apocalipse.js): a fila nunca acaba
  const DC = !apocalipse() && dadosDaOnda(onda.n).doChao;   // Carlos 23/12: os do chão saem 'aos' s depois do começo da onda (não esperam a 2ª parte)
  if (DC && DC.aos && !onda.chao9 && onda.tempo >= DC.aos && typeof soltarDoChao === 'function') { onda.chao9 = true; soltarDoChao(DC, multZumbis()); }
  const chaoFalta = DC && DC.aos && !onda.chao9;   // a onda não acaba antes deles saírem
  // zumbi da onda preso atrás de algo fora da tela chega de novo pela passagem mais perto (senão a onda nunca acabaria)
  for (let i = zumbis.length - 1; i >= 0; i--) {
    const z = zumbis[i]; if (!z.deFora || z.porta || z.estado === 'morto' || (usandoPoder(z) && !z.correndo)) continue;
    if (!z.marca || Math.hypot(z.x - z.marca[0], z.y - z.marca[1]) > 1) { z.marca = [z.x, z.y]; z.preso = 0; } else z.preso += dt;
    if (z.preso > 8 && dist(z) > 14 && z.correndo) { explodir(z, dist(z)); continue; }   // Roberto correndo empacado longe: estoura ali
    if (z.preso > 8 && dist(z) > 14) { zumbis.splice(i, 1); onda.fila.unshift({ t: 0, tipo: z.tipo, dano: z.dano, b: [...BAR].sort((p, q) => Math.hypot(p.mx - raf.x, p.my - raf.y) - Math.hypot(q.mx - raf.x, q.my - raf.y))[0] }); }
  }
  while (onda.fila.length && onda.fila[0].t <= onda.tempo) {
    const { b, tipo, dano = 0, correndo } = onda.fila.shift();
    const naFila = u => zumbis.filter(z => z.porta === b && z.u === u && z.estado !== 'morto').length;
    const u = ZTIPOS[tipo].chefe ? b.L / 2 : embaralhar(K.lugares.map(l => l * b.L)).sort((p, q) => naFila(p) - naFila(q))[0];   // o lugar mais vazio da cerca
    const [x, y] = naCerca(b, u, Math.max(K.longe, K.fora + (naFila(u) + 1) * K.fila));
    zumbis.push({ x, y, tipo: tipoPronto(tipo) ? tipo : 'lento', dir: 0, espelho: false, estado: 'chegando', porta: b, u, deFora: true, nasceu: 0, t: 0, quadro: 0, dist: 0, ultimo: null, dano });
    if (correndo && tipoPronto(tipo)) Object.assign(zumbis[zumbis.length - 1], { estado: 'furioso', correndo: true, t: POD.explode.raiva, incha: null, pisca: 0, acao: null });
  }
  if (apocalipse()) return;   // sem fim de onda
  const D9 = dadosDaOnda(onda.n);
  if (!onda.fila.length && !vivosDaOnda() && !chaoPendente() && !chaoFalta && D9.depois && !onda.parte2) {   // 2ª parte da onda: todas juntas, uma passagem pra cada
    onda.parte2 = true; const mult = multZumbis(); let i = 0; const bs = embaralhar(BAR);
    for (const [k, q] of Object.entries(D9.depois)) for (let j = 0; j < Math.round(q * mult); j++) onda.fila.push({ t: onda.tempo + j * (D9.depoisCada || 0.15), b: bs[i++ % bs.length], tipo: TIPOS_ONDA[k] });
    if (D9.doChao && !D9.doChao.aos && typeof soltarDoChao === 'function') soltarDoChao(D9.doChao, mult);   // chao.js: começa junto com a 1ª grávida (se não tiver hora marcada)
    return;
  }
  if (!onda.fila.length && !vivosDaOnda() && !chaoPendente() && !chaoFalta) { if (onda.n % CEU.ondas === 0) soltarCaixaDoCeu(); prepararOnda(onda.n + 1); oferecerMelhoria(); }   // Carlos 30/12: quadro com 2 melhorias (melhorias.js)   // de 2 em 2 ondas cai a caixa do céu (suprimentos.js)
}
// TÁBUA ARRANCADA (Carlos 08/12): é a MESMA da cerca (madeira, cor e tamanho), na mão e voando. Vale pra todo zumbi, de agora e do futuro.
const soltas = [];   // tábuas voando ou caídas no chão
const TABUA = { some: 2.5 };   // s no chão até sumir
function soltarTabua(z, forca) {   // forca 1 = joga pro lado; 0 = larga (apanhou ou morreu)
  if (!z.tabua) return;
  const b = z.porta, Vx = b.U[0] * EX[0] + b.U[1] * EY[0], lado = Math.sign(Vx) * (z.espelho ? -1 : 1);   // pro lado dos braços
  soltas.push({ b, t: z.tabua, x: z.x, y: z.y, z: z.dir > 2 ? 1.6 : 1.4, vx: (b.U[0] * lado * 2.6 + b.n[0] * 1.2) * forca, vy: (b.U[1] * lado * 2.6 + b.n[1] * 1.2) * forca, vz: 1.6 * forca,
    ang: anguloTabua(z), gira: (z.espelho ? -1 : 1) * (0.6 + 2 * forca), chao: 0 });
  z.tabua = null;
}
const anguloTabua = z => (z.dir > 2 ? 0.26 : -0.41) * (z.espelho ? -1 : 1);   // inclinação na tela, igual à das mãos
function atualizarTabuas(dt) {
  for (let i = soltas.length - 1; i >= 0; i--) {
    const s = soltas[i];
    if (s.z > 0.05) { s.x += s.vx * dt; s.y += s.vy * dt; s.z = Math.max(0.05, s.z + s.vz * dt); s.vz -= 9.8 * dt; s.ang += s.gira * dt; }
    else if ((s.chao += dt) > TABUA.some) soltas.splice(i, 1);
  }
}
// mesmo tamanho que ela tem pregada na cerca: comprimento e largura em metros, na régua da cerca
function desenharTabua(b, t, x, y, ang, alfa = 1) {
  const Vx = b.U[0] * EX[0] + b.U[1] * EY[0], Vy = b.U[0] * EX[1] + b.U[1] * EY[1], m = Math.hypot(Vx, Vy), img = TAB[t.img], c = t.c * m, l = t.w * Math.abs(Vx * EZ[1]) / m;
  ctx.save(); ctx.globalAlpha = alfa; ctx.translate(x, y); ctx.rotate(ang); ctx.drawImage(img, -c / 2, -l / 2, c, l); ctx.restore();
}
function desenharTabuaSolta(s) { const [x, y] = telaDe(s.x, s.y, s.z); desenharTabua(s.b, s.t, x, y, s.ang, Math.min(1, (TABUA.some - s.chao) / 0.8)); }
// zumbi segurando: de costas a tábua fica atrás do corpo; de frente, entre o corpo e as mãos (coluna 6 da folha)
function desenharSegurando(f, r, k) {
  const z = f.segura, costas = z.dir > 2, [cx, cy] = f.spr.tabua[+costas], px = r[0] + f.spr.pe[0] * k;
  const tab = () => desenharTabua(z.porta, z.tabua, px + (cx - f.spr.pe[0]) * k * (f.espelhar ? -1 : 1), r[1] + cy * k, anguloTabua(z));
  if (costas) tab();
  desenharFigura(f, r, k, true);
  if (!costas) { tab(); desenharFigura({ ...f, quadro: 5 }, r, k); }
}
// zumbi ainda na passagem: chegando (anda até a cerca), arrancando (tira tábua por tábua), entrando
function zumbiNaPassagem(z, dt, d) {
  const T = ZTIPOS[z.tipo], b = z.porta, K = ZCFG.chegada;
  const fora = (z.x - b.a[0]) * b.n[0] + (z.y - b.a[1]) * b.n[1];
  if (z.estado === 'arrancando') {
    [z.dir, z.espelho] = direcaoDoMundo(-b.n[0], -b.n[1]);
    if (!b.feitas && z.t < ZCFG.tempoArranca * 5 / 7) { z.estado = 'entrando'; z.t = 0; return; }   // não sobrou tábua pra ele: entra
    // Rafael colado na cerca: larga a tábua e ataca pelo vão
    if (z.t === 0 && d < ZCFG.alcanceCerca) { if ((z.pronto = (z.pronto || 0) + dt) >= ZCFG.preparo / ritmoZumbi()) { z.pronto = 0; z.acao = { tipo: 'bate', t: 0 }; tocarSom('zataque', 0.6, z); } z.quadro = 0; return; }
    z.pronto = 0;
    const antes = z.t / ZCFG.tempoArranca * 7; z.t += dt; const p = z.t / ZCFG.tempoArranca * 7;
    z.quadro = [0, 1, 2, 1, 2, 3, 4][Math.min(6, Math.floor(p))];
    if (antes < 5 && p >= 5 && b.feitas > 0) { b.feitas--; b.novo = 0; z.tabua = b.tabuas[b.feitas]; }   // a tábua saiu: fica na mão dele
    if (p >= 6) soltarTabua(z, 1);   // e joga fora
    if (p >= 7) z.t = 0;
    return;
  }
  const entrando = z.estado === 'entrando';
  if (entrando && b.feitas && fora > 0.2) { z.estado = 'arrancando'; z.t = 0; return; }   // fecharam de novo na cara dele
  if (entrando && (fora <= -K.dentro + 0.05 || (fora < -0.35 && d < 1))) { z.porta = null; z.estado = 'cacando'; z.ultimo = [raf.x, raf.y]; return; }
  // cada um puxa a sua tábua; no mesmo lugar, quem está mais longe da cerca espera atrás
  let frente = 0; if (!entrando) for (const o of zumbis) if (o !== z && o.porta === b && o.u === z.u && (o.estado === 'arrancando' || o.estado === 'chegando' && (o.x - b.a[0]) * b.n[0] + (o.y - b.a[1]) * b.n[1] < fora)) frente++;
  const [tx, ty] = naCerca(b, z.u, entrando ? -K.dentro : K.fora + frente * K.fila), dx = tx - z.x, dy = ty - z.y, dd = Math.hypot(dx, dy), v = Math.min(velZumbi(T) * dt, dd);
  if (dd < 0.04) { z.quadro = 0; if (!entrando && !frente) { z.estado = 'arrancando'; z.t = 0; } return; }
  z.x += dx / dd * v; z.y += dy / dd * v; z.dist += v;
  [z.dir, z.espelho] = direcaoDoMundo(dx, dy); z.quadro = 1 + Math.floor(z.dist / T.passo) % 4;
}

function atualizarZumbis(dt) {
  atualizarTabuas(dt); atualizarCabecas(dt); atualizarAcidos(dt); atualizarKits(dt); atualizarPocas(dt);
  if (ehConvidado()) return atualizarEspelhos(dt);   // multiplayer: no convidado os zumbis vêm do anfitrião (juntos.js)
  for (const z of zumbis) comAlvo(z, () => atualizarUm(z, dt));   // multiplayer: cada zumbi persegue o jogador mais perto (juntos.js)
  // um não entra no outro
  for (let i = 0; i < zumbis.length; i++) for (let j = i + 1; j < zumbis.length; j++) {
    const a = zumbis[i], b = zumbis[j], A = ZTIPOS[a.tipo], B = ZTIPOS[b.tipo], m = (A.raio || ZCFG.raio) + (B.raio || ZCFG.raio), dx = b.x - a.x, dy = b.y - a.y;
    if (dx > m || dx < -m || dy > m || dy < -m || a.estado === 'morto' || b.estado === 'morto' || a.levado || b.levado) continue;
    const d = Math.hypot(dx, dy);
    if (d < m && d > 1e-6) { const ea = A.chefe ? 0 : B.chefe ? m - d : (m - d) / 2, eb = m - d - ea; a.x -= dx / d * ea; a.y -= dy / d * ea; b.x += dx / d * eb; b.y += dy / d * eb; }   // o chefão não sai do lugar: empurra
  }
}
// um zumbi (atualizarZumbis): acorda, anda, ataca, apanha
function atualizarUm(z, dt) {
    if (z.levado) return;   // nas mãos do Léo (leo.js): o desenho dele mostra o zumbi
    if (z.esperaFolha) { if (!tipoPronto(z.tipo)) return; z.esperaFolha = false; z.nasceu = 0; }   // jogo salvo (salvar.js): surge quando o desenho chegar
    if (z.nasceu < 1.5) z.nasceu += dt;
    if (z.estado === 'dormindo') return;
    if (z.estado === 'morto') { const q = z.caindo ? 5 : ZTIPOS[z.tipo].quadrosMorte || 5; z.t += dt; z.quadro = Math.min(q - 1, Math.floor(z.t * (z.caiRapido || 1) / (ZTIPOS[z.tipo].tempoMorre || ZCFG.tempoMorre) * q)); if (ZTIPOS[z.tipo].parto && !z.queimado && !z.doChoque && !z.partido) parir(z, ZTIPOS[z.tipo]); return; }   // cai e fica no chão (grávida: o parto; morta no choque do Lucca não pare: Carlos 25/12)
    if (z.choque || z.decap || z.naChuva) return;   // naChuva: chuva de mísseis do Carlos (carlos-golpes.js), parados de medo até acabar; decap: combo do Carlos (carlos-golpes.js), na mira / sem cabeça em pé; combo do Lucca (lucca.js): em pé levando choque, tremendo, até cair morto
    if (usandoPoder(z)) { atualizarPoder(z, dt); return; }
    if (z.estado === 'saindo') return saindoDoChao(z, dt);   // do chão (chao.js)
    if (z.estado === 'acordando') {
      const dur = z.emPe ? ZCFG.despertar : ZCFG.levantar; z.t += dt;
      z.quadro = z.emPe ? Math.min(4, 2 + Math.floor(z.t / dur * 3)) : Math.min(4, Math.floor(z.t / dur * 5));
      if (z.t >= dur) { z.estado = 'cacando'; z.ultimo = [raf.x, raf.y]; z.quadro = 0; }
      return;
    }
    const T = ZTIPOS[z.tipo], d = Math.hypot(raf.x - z.x, raf.y - z.y);
    if (T.chefe) { atualizarChefe(z, dt, d); return; }
    // ataque / reação ao golpe: fica plantado até terminar
    if (z.acao) {
      const antes = z.acao.t; z.acao.t += dt; const dur = z.acao.tipo === 'bate' ? ZCFG.tempoBate / ritmoZumbi() / (T.ataque || 1) : ZCFG.tempoApanha * (z.acao.dura || 1);   // dura: o 3º soco do Léo (voa mais tempo)
      z.quadro = Math.min(4, Math.floor(z.acao.t / dur * 5));
      if (z.acao.muro) { if (antes < dur * 0.6 && z.acao.t >= dur * 0.6) (z.acao.muro.balas !== undefined ? baterNaTorre : baterNoMuro)(z.acao.muro, z); }   // batendo na barricada (barricada.js) ou na metralhadora (metralhadora.js)
      else if (z.acao.tipo === 'bate' && !z.acao.isca && antes < dur * 0.6 && z.acao.t >= dur * 0.6 && d <= (z.porta ? ZCFG.alcanceCerca : ZCFG.alcance + 0.3)) rafaelApanha(z);   // agarrou/mordeu 
      if (z.acao.tipo === 'apanha' && !z.porta) { const F = u => { u = Math.min(1, u / dur); return 2 * u - u * u; }, e = (z.acao.exato ? F(z.acao.t) - F(antes) : (z.acao.sobe ? 1 / dur : Math.max(0, 1 - z.acao.t / dur) * 2 / dur) * dt) * ZCFG.empurrao * (z.acao.empurra || 1); z.x -= z.acao.nx * e; z.y -= z.acao.ny * e; resolver(z, ZCFG.raio); }   // no total recua ZCFG.empurrao (voando: velocidade igual o tempo todo)   // exato: a metralhadora (recua certinho 1 m)
      if (z.acao.sobe && !z.acao.some && !z.acao.semDano) derrubarNoCaminho(z, dur);   // semDano: levado pelo esqueleto da voadora (leo.js), só cai   // voando (soco do Léo): leva junto quem estiver no caminho
      if (z.acao.sobe) {   // 3º soco do Léo (Carlos 15/12): sobe num arco e cai; se morre, já vai trocando pra pose de caindo na descida e chega deitado
        const u = Math.min(1, z.acao.t / dur), q = T.quadrosMorte || 5; z.alto = 4 * z.acao.sobe * u * (1 - u);
        z.acao.noAr = (z.acao.morteDepois || z.acao.derruba) && u >= 0.5; if (z.acao.noAr) z.quadro = Math.min((z.acao.derruba ? 5 : q) - 1, Math.floor((u - 0.5) * 2 * (z.acao.derruba ? 5 : q)));   // derruba: chega deitado (Carlos 24/12)
      }
      if (z.acao.t >= dur) { const morre = z.acao.morteDepois, caiuNoAr = z.acao.noAr, limpo = z.acao.limpo, some = z.acao.some, viraEsq = z.acao.viraEsq; if (z.acao.derruba && !morre) z.chao = { t: 0, dura: z.acao.chaoDura, levanta: z.acao.levantaDura }; z.caiRapido = z.acao.rapido || 1; z.alto = 0; z.espera = z.acao.tipo === 'bate' ? ZCFG.esperaBate / (T.ataque || 1) : 0.2; z.acao = null; z.quadro = 0; if (morre) { z.dano = 1; if (viraEsq) morrerZumbi(z, ZCFG.esqueleto + ZCFG.viraEsqueleto * 0.5); else (limpo ? morrerLimpo : morrerZumbi)(z, caiuNoAr ? T.tempoMorre || ZCFG.tempoMorre : 0);   // viraEsq: cúpula do Lucca, cai já virando esqueleto
          if (some) { z.x = z.y = 1e4; } } }   // fúria: Roberto/Magrelo caem sem poder; o bebê subiu e sumiu
      return;
    }
    if (z.chao) { atualizarDerrubado(z, dt); return; }   // derrubado por um zumbi que voou: fica no chão e levanta
    if (raf.morto) {   // Rafael morreu: quem está em cima dele recua uns passos (pra não tampar o corpo) e para
      z.encarando = false; z.quadro = 0;
      if (!z.porta && d < ZCFG.recuaDoCorpo && d > 1e-6) {
        const ax = z.x, ay = z.y, e = velZumbi(T) * dt; z.x -= (raf.x - ax) / d * e; z.y -= (raf.y - ay) / d * e; resolver(z, ZCFG.raio);
        z.dist += Math.hypot(z.x - ax, z.y - ay); z.quadro = 4 - Math.floor(z.dist / T.passo) % 4;
      }
      return;
    }
    if (z.porta) { zumbiNaPassagem(z, dt, d); return; }
    const isca = iscaDoCarlos(); if (isca) { andarAteIsca(z, isca, dt, T); return; }   // Carlos 23/12: o boneco do Carlos chama todo mundo do mapa, 20% mais rápidos (carlos.js)
    if (z.espera > 0) z.espera -= dt;
    // chegou no Rafael: fica parado de braços estendidos olhando pra ele; depois de ZCFG.preparo s, ataca
    z.encarando = z.estado === 'cacando' && d <= ZCFG.alcance + 0.08;
    if (z.encarando) {
      [z.dir, z.espelho] = direcaoDoMundo(raf.x - z.x, raf.y - z.y);
      z.balanco = (z.balanco || 0) + dt;
      if (!(z.espera > 0) && (z.pronto = (z.pronto || 0) + dt) >= ZCFG.preparo / ritmoZumbi() / (T.ataque || 1)) { z.pronto = 0; z.acao = { tipo: 'bate', t: 0 }; z.quadro = 0; tocarSom('zataque', 0.6, z); }
      return;
    }
    if (!muroNoCaminho(z) && !torreColada(z)) z.pronto = 0;
    if (d < ZCFG.visao && linhaLivre(z.x, z.y, raf.x, raf.y)) { z.estado = 'cacando'; z.ultimo = [raf.x, raf.y]; }   // Carlos 15/12: parede tapa a visão (barulho continua passando)
    else if (z.deFora || z.estado === 'cacando' && d < ZCFG.perde) z.ultimo = [raf.x, raf.y];
    let andou = 0;
    const muro = z.estado === 'cacando' && (muroNoCaminho(z) || torreColada(z));   // barricada colada e o jogador do outro lado, ou metralhadora colada: para e bate nela (barricada.js, metralhadora.js)
    if (muro) {
      [z.dir, z.espelho] = direcaoDoMundo(muro.x - z.x, muro.y - z.y);
      if (!(z.espera > 0) && (z.pronto = (z.pronto || 0) + dt) >= ZCFG.preparo / ritmoZumbi() / (T.ataque || 1)) { z.pronto = 0; z.acao = { tipo: 'bate', t: 0, muro }; z.quadro = 0; tocarSom('zataque', 0.6, z); }
      z.quadro = 0; return;
    }
    if (z.estado === 'cacando' && z.ultimo) {
      const via = passagem(z, z.ultimo), [tx, ty] = via, dx = tx - z.x, dy = ty - z.y, dd = Math.hypot(dx, dy);   // via: a porta da loja, se o Rafael está do outro lado da parede (lojas.js)
      const pare = via !== z.ultimo ? 0.05 : z.deFora || d < ZCFG.perde ? ZCFG.alcance : 0.3;
      if (dd > pare) {
        const ax = z.x, ay = z.y, v = Math.min(velZumbi(T) * (z.doChao ? CHAO.corre : 1) * dt, dd - pare);   // do chão: corre mais (chao.js)
        z.x += dx / dd * v; z.y += dy / dd * v; resolver(z, ZCFG.raio);
        [z.dir, z.espelho] = direcaoDoMundo(dx, dy);
        andou = Math.hypot(z.x - ax, z.y - ay);
      } else if (d >= ZCFG.perde) z.estado = 'parado';               // chegou onde viu por último: fica por ali
      else [z.dir, z.espelho] = direcaoDoMundo(raf.x - z.x, raf.y - z.y);   // colado no Rafael: olha pra ele
    }
    z.dist += andou; z.quadro = andou > 0 ? 1 + Math.floor(z.dist / T.passo) % 4 : 0;
}

const apanhavel = z => !z.esperaFolha && !z.choque && !z.decap && z.estado !== 'dormindo' && z.estado !== 'morto' && z.estado !== 'saindo' && (!usandoPoder(z) || z.estado === 'furioso' && z.incha == null);   // Roberto correndo (estoura) ou surtado (poderes.js: golpeNoSurto)
// zumbi acordado mais perto do Rafael (até r metros) — o soco mira nele
const voandoDoGolpe = z => !!(z.acao && z.acao.sobe) && z.tipo !== 'gordo';   // voando do 3º soco do Léo (ou do giro/voadora): o próximo soco vai em outro zumbi ou no ar, sem arrancada (Carlos 25/12); o Roberto ainda conta
function zumbiMaisPerto(r) {
  let alvo = null, melhor = r;
  for (const z of zumbis) {
    if (!apanhavel(z) || voandoDoGolpe(z)) continue;
    const d = Math.hypot(z.x - raf.x, z.y - raf.y); if (z.porta && d > ZCFG.alcanceCerca) continue;   // do lado de fora: só encostado na cerca
    if (d < melhor && linhaLivre(raf.x, raf.y, z.x, z.y)) { melhor = d; alvo = z; }   // Carlos 15/12: zumbi do outro lado da parede não conta
  }
  return alvo;
}

// soco do Rafael: pega o alvo mirado (se ainda ao alcance) ou o zumbi mais perto na frente dele (fx, fy = direção no mundo)
// Carlos 18/12: zumbi voando com o soco do Léo (3º soco ou fúria) bate em quem estiver no caminho e leva junto: o outro voa na mesma direção
// e cai no MESMO lugar onde o primeiro vai cair (fim). Na fúria o atingido morre; no 3º soco normal leva o dano de um soco.
// Bateu no Roberto: para e cai ali (o Roberto não voa). Se quem voa é o Roberto, derruba qualquer um, até outro Roberto.
// DERRUBADO (Carlos 24/12): a pose de cair (a de morrer) parada no último quadro por ZCFG.derrubado.chao s, depois ela de trás pra frente = levantando devagar
const folhaDoChao = T => { const n = T.cai || ((T.quadrosMorte || 5) <= 6 && T.morre); return n && ZFOL[n] && ZFOL[n].img ? n : null; };   // os do chão (morte de 10 quadros) não deitam
function atualizarDerrubado(z, dt) {
  const C = ZCFG.derrubado, q = 5, t = z.chao.t += dt, ch = z.chao.dura ?? C.chao, lv = z.chao.levanta ?? C.levanta; z.encarando = false; z.pronto = 0;   // dura/levanta: os levados pelo esqueleto da voadora (leo.js)
  z.quadro = t < ch ? q - 1 : Math.max(0, q - 1 - Math.floor((t - ch) / lv * q));
  if (t >= ch + lv) { z.chao = null; z.quadro = 0; z.estado = 'cacando'; z.ultimo = [raf.x, raf.y]; }
}
function derrubarNoCaminho(z, dur) {
  const A = z.acao, rz = ZTIPOS[z.tipo].raio || ZCFG.raio;
  if (!A.fim) { const D = ZCFG.empurrao * (A.empurra || 1) * Math.max(0, 1 - A.t / dur); A.fim = [z.x - A.nx * D, z.y - A.ny * D]; }
  for (const o of zumbis) {
    if (o === z || !apanhavel(o) || o.porta || (o.acao && o.acao.sobe) || ZTIPOS[o.tipo].chefe) continue;
    if (Math.hypot(o.x - z.x, o.y - z.y) > rz + (ZTIPOS[o.tipo].raio || ZCFG.raio) + 0.15) continue;
    const D = (o.x - A.fim[0]) * A.nx + (o.y - A.fim[1]) * A.ny; if (D < 0.3) continue;   // já está depois de onde ele cai
    if (o.tipo === 'gordo' && z.tipo !== 'gordo') {   // bateu no Roberto: o Roberto nem se mexe e quem voava cai ali (só um Roberto voando derruba outro Roberto)
      A.t = Math.max(A.t, dur - 0.15); A.empurra = 0; A.fim = [z.x, z.y]; tocarSom('soco', 0.8, o, 0.7); tremor = Math.max(tremor, 0.15); return;
    }
    const T = ZTIPOS[o.tipo], resto = Math.max(0.35, dur - A.t);
    if (!furia()) o.dano += ZCFG.derrubado.golpes / T.golpes.soco;   // fora da fúria: vale 2 golpes (Carlos 24/12)
    const morre = furia() || o.dano > 0.999; if (morre) { o.dano = 0.999; creditarMorte(o); }
    o.acao = { tipo: 'apanha', empurra: D / ZCFG.empurrao, dura: resto / ZCFG.tempoApanha, sobe: (A.sobe || 0.8) * 0.75, t: 0, nx: A.nx, ny: A.ny, fim: A.fim, morteDepois: morre, limpo: morre && !!T.poder, derruba: !morre && !!folhaDoChao(T) };
    o.quadro = 0; o.estado = o.estado === 'acordando' || o.estado === 'dormindo' ? 'cacando' : o.estado;
    pagarGolpe(o, 0); sangrar(o.x, o.y, -A.nx, -A.ny, furia()); tocarSom('soco', 0.7, o, 0.85); tocarSom(morre ? 'zmorte' : 'zdor', 0.5, o);
  }
}
// o golpe que matou enche o especial (especial.js): olha quem estava vivo antes e quem morreu com este golpe
const vivoPraCarga = z => z.estado !== 'morto' && !usandoPoder(z) && !(z.acao && z.acao.morteDepois) && z.dano <= 0.999;
function golpearZumbis(fx, fy, mirado, arma = ARMAS.soco) {
  const fotos = antesDoGolpe(), antes = golpeDoEspecial(arma) ? null : zumbis.filter(vivoPraCarga), r = golpearUm(fx, fy, mirado, arma);
  depoisDoGolpe(fotos, arma);   // placar de dano (fase.js)
  if (antes) for (const z of antes) if (!vivoPraCarga(z)) creditarMorte(z);
  return r;
}
function golpearUm(fx, fy, mirado, arma) {
  let alvo = null, melhor = arma.alcance;
  const livre = z => linhaLivre(raf.x, raf.y, z.x, z.y);   // Carlos 15/12: soco e cano não atravessam parede
  if (mirado && apanhavel(mirado) && Math.hypot(mirado.x - raf.x, mirado.y - raf.y) < melhor && livre(mirado)) alvo = mirado;
  else for (const z of zumbis) {
    if (!apanhavel(z) || voandoDoGolpe(z)) continue;
    const dx = z.x - raf.x, dy = z.y - raf.y, d = Math.hypot(dx, dy);
    if (d < melhor && (dx * fx + dy * fy) / (d || 1) > 0.35 && livre(z)) { melhor = d; alvo = z; }
  }
  if (!alvo) return false;
  if (alvo.correndo) { if (arma.som) tocarSom(arma.som, 0.95); explodir(alvo, Math.hypot(alvo.x - raf.x, alvo.y - raf.y)); return true; }   // acertou: estoura na hora
  if (surtando(alvo)) return golpeNoSurto(alvo, arma);
  const nx = raf.x - alvo.x, ny = raf.y - alvo.y, d = Math.hypot(nx, ny) || 1;
  if (alvo.estado === 'acordando') alvo.estado = 'cacando';
  if (!ehChefe(alvo)) [alvo.dir, alvo.espelho] = direcaoDoMundo(nx, ny);   // vira pra quem bateu e recua
  sangrar(alvo.x, alvo.y, -nx, -ny, golpeDoEspecial(arma) || furia());   // mesmo sangue do Rafael; especial: muito mais e fica no chão (efeitos.js); vale pra todo tipo de zumbi (Carlos 07/12)
  soltarTabua(alvo, 0);
  // combo do Léo (passivas.js): 3º soco seguido no mesmo zumbi bate mais forte e joga ele longe
  // combo do Rafael (Carlos 26/12): 3º golpe seguido de cano ou taco no mesmo zumbi = tacada de beisebol, voa 6 m (o Roberto só recua 3 m, sem cair)
  const CB = !arma.semCombo && (arma.nome === 'soco' || furia() && !arma.tiro) && personagem !== 'rafael' && passiva().combo || personagem === 'rafael' && (arma.nome === 'cano' || arma.nome === 'taco') && !golpeDoEspecial(arma) && PASSIVAS.rafael.combo; let combo = false;   // fúria do Léo (especial.js): todo golpe sem arma de fogo // Carlos 27/12: o Rafael não tem combo de soco, só de cano/taco
  if (CB && furia()) combo = true;
  else if (CB) {
    const c = raf.combo || (raf.combo = { n: 0, t: -99, alvo: null }), agora = performance.now() / 1000;
    if (c.alvo !== alvo || agora - c.t > CB.janela) c.n = 0;
    c.n++; c.t = agora; c.alvo = alvo; if (c.n >= CB.socos) { combo = true; c.n = 0; }
  }
  const L3 = PASSIVAS.leo.combo;   // Carlos 18/12: o giro do Rafael joga o zumbi longe igual o 3º soco do Léo (e quem estiver no caminho voa junto: derrubarNoCaminho)
  const voa = combo && CB.roberto && alvo.tipo === 'gordo' ? { empurra: CB.roberto / ZCFG.empurrao, dura: CB.robertoDura, exato: true } : combo ? { empurra: CB.recuo / ZCFG.empurrao, dura: CB.dura, sobe: CB.sobe } : arma.voa3 && !ZTIPOS[alvo.tipo].chefe ? { empurra: L3.recuo / ZCFG.empurrao, dura: L3.dura, sobe: L3.sobe, limpo: !!ZTIPOS[alvo.tipo].poder } : null;
  const MN = alvo.tipo === 'menino' && CB && !CB.roberto ? (furia() ? ESP_CFG.leo.menino : passiva().menino) : null;   // Carlos 24/12: o soco do Léo joga o menino mais longe e mais rápido (na fúria, mais ainda)
  if (voa && alvo.tipo === 'menino') { const r = ESP_CFG.leo.rapido.menino * (MN ? MN.rapido : 1); voa.dura /= r; voa.rapido = r; }   // Carlos 18/12: o menino (mais leve) voa e cai 40% mais rápido, no 3º soco e na fúria
  if (voa && furia()) {   // FÚRIA do Léo (Carlos 18/12): voa mais longe que o 3º soco, por tipo (especial.js ESP_CFG.leo.longe); o bebê sobe e some
    const k = ESP_CFG.leo.longe[alvo.tipo] ?? ESP_CFG.leo.longe.outro;
    if (k === 'some') Object.assign(voa, { empurra: voa.empurra * 0.3, sobe: 3.2, dura: 1.1, some: true }); else voa.empurra *= k * (MN ? MN.longe : 1);
    if (k === 'some') voa.dura /= ESP_CFG.leo.rapido.bebe;   // o bebê sobe bem mais rápido
    voa.limpo = !!ZTIPOS[alvo.tipo].poder;   // Roberto e Magrelo: voam e caem mortos, sem explodir / jogar a cabeça
  }
  const R = regraDoGolpe(arma), T = ZTIPOS[alvo.tipo], insta = raf.instaT > 0 && !T.chefe, critico = insta || criticoDoEspecial(arma) || Math.random() < R.chance;   // passivas.js
  golpeAgora = { critico };   // fase.js: o tipo do golpe no placar de dano
  const normal = (T.chefe ? arma.danoChefe / (T.vida * CFG.vida) : 1 / Math.max(1, Math.ceil((R.tiros ? R.tiros[alvo.tipo] ?? R.tiros.outro : T.golpes[arma.golpesComo || arma.como || arma.nome]) / (arma.golpesDiv || 1)))) * R.forca * fatorMelhoria('ataque') * (arma.mult || 1) * (combo ? (furia() ? (T.chefe ? ESP_CFG.leo.danoChefe : ESP_CFG.leo.dano) : CB.roberto && alvo.tipo === 'gordo' ? 1 : CB.dano) : 1);   // mult: calibre 12, dano pela distância (armas.js)
  alvo.dano += critico ? ((R.mata || insta || T.poder && !arma.laser || arma.laser && arma.doEspecial) && !T.chefe ? 1 : normal * (arma.vezes || 3)) : normal;   // Roberto e Magrelo: crítico mata (o do laser do Lucca não: só dano triplo; Carlos 23/12); no especial do Lucca, os 40% matam com 1
  pagarGolpe(alvo, critico ? CFG.moedasCritico : 0);   // moedas por golpe; crítico = valor único (poderes.js)
  // Carlos 15/12: o Roberto morre SEM explodir com crítico/headshot, calibre 12 colado (até 1,2 m) ou 30% das vezes no 3º soco do Léo (granada: granada.js)
  // Carlos 17/12: o Magrelo também morre SEM jogar a cabeça com crítico ou 12 de perto (lança-chamas e granada: lancachamas.js, granada.js)
  const limpo = T.poder && !T.chefe && !alvo.correndo && (critico && !(arma.laser && !arma.doEspecial) ||   // crítico do laser do Lucca não mata na hora (Carlos 23/12)
    (arma.mult || 0) >= 3 || (T.poder === 'explode' && combo && Math.random() < (CB.robertoLimpo || 0)));
  if (limpo) alvo.dano = 1;
  if (combo && !critico) { popups.push({ x: alvo.x, y: alvo.y, txt: 'COMBO!', t: 0, cor: '#ffd34a', rapido: true }); tremor = Math.max(tremor, 0.25); }
  if (critico) { popups.push({ x: alvo.x, y: alvo.y, txt: insta ? 'INSTA KILL!' : R.texto, t: 0, cor: insta ? '#ffffff' : '#ff8a1f' }); sangrar(alvo.x, alvo.y, -nx, -ny); tremor = Math.max(tremor, 0.3); }
  if (arma.som) tocarSom(arma.som, critico ? 1 : 0.95, null, critico ? 0.8 : 1); tocarSom(alvo.dano > 0.999 ? 'zmorte' : 'zdor', 0.5, alvo);
  if (alvo.dano > 0.999 && (critico && R.recuo || voa) && (!ZTIPOS[alvo.tipo].poder || voa && voa.limpo) && !T.chefe) {   // soco crítico / 3º soco do Léo: recua bem longe e SÓ DEPOIS morre
    alvo.dano = 0.999; alvo.acao = { tipo: 'apanha', empurra: R.recuo, ...voa, morteDepois: true, t: 0, nx: nx / d, ny: ny / d }; alvo.quadro = 0; return true;
  }
  if (alvo.dano > 0.999 && arma.recuo1m && !ZTIPOS[alvo.tipo].poder && !T.chefe) {   // rajada do Carlos: recua 1 m já caindo e morre
    alvo.dano = 0.999; alvo.acao = { tipo: 'apanha', ...recuo1m(arma), tiro: true, morteDepois: true, t: 0, nx: nx / d, ny: ny / d }; alvo.quadro = 0; return true;
  }
  if (alvo.dano > 0.999) {
    if (limpo) morrerLimpo(alvo);   // Carlos 13/12: crítico ou Insta Kill no Roberto: cai morto, NÃO explode (pose caindo); 17/12: o Magrelo idem, com a cabeça
    else if (ZTIPOS[alvo.tipo].poder) comecarPoder(alvo); else morrerZumbi(alvo);
    return true;
  }
  if (ehChefe(alvo)) { freiarChefe(alvo, (arma.danoChefe || 0) * (arma.mult || 1) * R.forca * (critico ? arma.vezes || 3 : 1)); alvo.brilho = CHEFE.brilho; alvo.ladoBrilho = Math.random() - 0.5; return true; }   // não recua nem para: só brilha vermelho
  if (alvo.estado === 'arrancando') alvo.t = 0;   // apanhou: recomeça a puxar a tábua
  if (alvo.chao && !voa) return true;   // derrubado: apanha deitado (não levanta pra fazer a pose)
  alvo.acao = { tipo: 'apanha', empurra: (arma.nome === 'soco' ? passiva().recuoSoco : 1) * (MN && !voa ? MN.longe : 1), ...(MN && !voa ? { dura: 1 / MN.rapido } : {}), ...voa, ...recuo1m(arma), tiro: arma.tiro, t: 0, nx: nx / d, ny: ny / d };   // tiro: pose própria de levar bala alvo.quadro = 0; alvo.pronto = 0; alvo.ultimo = [raf.x, raf.y];
  return true;
}

// Carlos 18/12: cada tiro da rajada do Carlos empurra o zumbi 1 m certinho (igual a metralhadora), rápido
const recuo1m = arma => arma.recuo1m ? { empurra: arma.recuo1m / ZCFG.empurrao, dura: TORRE.recuoDura / ZCFG.tempoApanha, exato: true } : {};
// distância mínima entre o Rafael e o zumbi: de pé chega colado; deitado/levantando ocupa mais espaço
const deitado = z => !!z.chao || !z.emPe && (z.estado === 'dormindo' || z.estado === 'acordando');
const distMinima = z => deitado(z) ? CFG.raio + ZCFG.raio : ZTIPOS[z.tipo].colado || ZCFG.colado;
const distGolpe = z => Math.max(distMinima(z), armaNaMao().perto);   // até onde ele chega pra bater
// o Rafael não atravessa zumbi (nem deitado)
function empurrarRafael() {
  for (const z of zumbis) {
    if (z.estado === 'morto') continue;   // corpo no chão: passa por cima
    const dx = raf.x - z.x, dy = raf.y - z.y, d = Math.hypot(dx, dy), m = distMinima(z);
    if (d < m && d > 1e-6) { raf.x = z.x + dx / d * m; raf.y = z.y + dy / d * m; }
  }
}

// morre sem usar o poder: pose 'cai' (Roberto caindo, Magrelo caindo de costas COM a cabeça: esqueleto do lento, que tem crânio)
function morrerLimpo(z, t) { z.caindo = true; z.porta = null; if (ZTIPOS[z.tipo].poder === 'cabeca') z.esqueleto = ZTIPOS.lento.esqueleto; morrerZumbi(z, t); }
// esqueleto do zumbi: o do tipo, ou o que a granada deu (z.esqueleto: o gordo não tem o dele, usa o do lento, maior)
// grávida morta: a barriga incha e rasga (quadros da folha 'parindo') e, no quadro do rasgo, sai o bebê correndo pra cima do jogador
const tempoParto = (z, T) => z.t - (T.tempoMorre || ZCFG.tempoMorre) - T.parto.espera;
function parir(z, T) {
  const tp = tempoParto(z, T); if (tp < 0 || z.pariu || !ZFOL[T.pare] || !ZFOL[T.pare].img) return;
  z.quadroParto = Math.min(3, Math.floor(tp / T.parto.dura * 4));   // incha, rasga, o bebê saindo; no fim ele pula fora e fica a barriga aberta (quadro 4)
  if (tp >= T.parto.dura) {
    z.pariu = true; sangrar(z.x, z.y, 0, 0); tocarSom('zataque', 0.7, z);
    if (!tipoPronto('bebe')) return;
    const dx = raf.x - z.x, dy = raf.y - z.y, d = Math.hypot(dx, dy) || 1, b = { x: z.x + dx / d * 0.25, y: z.y + dy / d * 0.25, tipo: 'bebe', dir: 0, espelho: false, estado: 'cacando', deFora: true, nasceu: 1.5, t: 0, quadro: 0, dist: 0, ultimo: [raf.x, raf.y], dano: 0 };
    [b.dir, b.espelho] = direcaoDoMundo(dx, dy); zumbis.push(b);
  }
}
const esqueletoDe = z => z.queimado || z.semCabeca || z.partido ? null : z.esqueleto || ZTIPOS[z.tipo].esqueleto;   // queimado vira cinza, não esqueleto
const fimDoCorpo = z => z.queimado ? LANCA.cinzas : ZCFG.esqueleto;   // s até o corpo começar a sumir (cinza: 2 min, Carlos 16/12)
// figura pra desenhar: folha, quadro, linha, espelho
function figuraZumbi(z) {
  if (z.desintegrado || z.levado) return null;   // virou sangue no especial do Lucca (lucca.js desenha a explosão)
  if (z.fig && !(z.local > performance.now())) return figuraDoEspelho(z);   // multiplayer: desenho que veio do anfitrião (juntos.js)
  const T = ZTIPOS[z.tipo], E = ZFOL[esqueletoDe(z)];
  if (z.semCabeca && (z.estado === 'morto' || z.decap)) { const f = figuraSemCabeca(z, T); if (f) return f; }   // combo do Carlos: sem cabeça (carlos-golpes.js)
  if (z.partido && z.estado === 'morto') { const f = figuraPartido(z, T); if (f) return f; }   // cano serra do Rafael: partido ao meio (rafael-golpes.js)
  if (z.ossoVoa) return E && E.img ? { spr: E.spr, img: E.img, quadro: 0, linha: z.dir, espelhar: z.espelho, x: z.x, y: z.y, escala: T.escala, sobe: z.ossoVoa.h } : null;   // voadora do Léo (leo.js): o esqueleto voando longe, num arco
  if (z.estado === 'morto' && z.t > ZCFG.esqueleto && E && E.img) {
    const some = 1 - (z.t - ZCFG.esqueleto) / ZCFG.viraEsqueleto, M = ZFOL[T.parto && z.pariu && ZFOL[T.pare] ? T.pare : z.caindo && ZFOL[T.cai] ? T.cai : T.morre], fig = { linha: z.dir, espelhar: z.espelho, x: z.x, y: z.y, escala: T.escala };   // escala: o esqueleto e o corpo sumindo do tamanho do zumbi (Menino menor, Roberto maior)
    return { ...fig, spr: E.spr, img: E.img, quadro: 0, corpo: some > 0 ? { ...fig, spr: M.spr, img: M.img, quadro: 4, alfa: some } : null };
  }
  const resto = z.estado === 'morto' && !esqueletoDe(z) && z.t > fimDoCorpo(z) ? { alfa: Math.max(0, 1 - (z.t - fimDoCorpo(z)) / ZCFG.viraEsqueleto) } : {};
  if (z.queimado && ZFOL[T.queima] && ZFOL[T.queima].img) { const Q = ZFOL[T.queima]; return { spr: Q.spr, img: Q.img, quadro: quadroQueimado(z.t), escala: (T.escala || 1) * (Q.spr.escala || 1), linha: 0, espelhar: z.espelho, x: z.x, y: z.y, ...resto }; }   // lança-chamas
  if (z.estado === 'saindo') { const S = ZFOL[T[z.sai]]; return S && S.img ? { spr: S.spr, img: S.img, quadro: z.quadro, escala: (T.escala || 1) * (S.spr.escala || 1), linha: 0, espelhar: false, x: z.x, y: z.y } : null; }   // saindo do buraco (chao.js)
  const parado = !z.acao && z.encarando && ZFOL[T.parado] && ZFOL[T.parado].img;
  if (z.estado === 'morto' && T.parto && z.quadroParto !== undefined) { const P = ZFOL[T.pare]; return { spr: P.spr, img: P.img, quadro: z.pariu ? 4 : z.quadroParto, escala: (T.escala || 1) * (P.spr.escala || 1), linha: z.dir, espelhar: z.espelho, x: z.x, y: z.y, ...resto }; }   // grávida: barriga rasgando
  const ch = z.choque && z.estado !== 'morto' ? z.choque : null;   // combo de choque do Lucca: pose de apanhando, tremendo e piscando
  if (ch && ZFOL[T.eletro] && ZFOL[T.eletro].img) {   // folha do eletrocutado: tremendo (1-4), raio-X piscando (5-6), depois de 1,2 s chamuscado com fumaça (7-8)
    const E2 = ZFOL[T.eletro], k = Math.floor(ch.t * 12) % 4, raioX = ch.t * 1000 % 520 < 80;
    const q = raioX ? (k < 2 ? 4 : 5) : ch.t > 1.2 && k % 2 === 0 ? (k === 0 ? 6 : 7) : k;
    return { spr: E2.spr, img: E2.img, quadro: q, escala: (T.escala || 1) * (E2.spr.escala || 1), linha: 0, espelhar: z.espelho, x: z.x + (Math.random() - 0.5) * 0.05, y: z.y, pisca: raioX ? 0 : 0.15 + 0.15 * Math.sin(ch.t * 40) ** 2 };
  }
  const nome = ch ? T.apanha : z.estado === 'morto' || z.estado === 'jogando' ? (z.caindo && ZFOL[T.cai] && ZFOL[T.cai].img ? T.cai : T.morre) : z.estado === 'furioso' ? (z.incha === null ? T.corre : T.incha) : z.chao && !z.acao ? folhaDoChao(T) || T.anda : z.acao ? (z.acao.noAr ? (z.acao.derruba ? folhaDoChao(T) : T.morre) : z.acao.tiro && ZFOL[T.baleado] && ZFOL[T.baleado].img ? T.baleado : T[z.acao.tipo]) : z.estado === 'arrancando' && ZFOL[T.arranca] ? T.arranca : parado ? T.parado : z.estado === 'dormindo' || z.estado === 'acordando' ? (z.emPe ? T.emPe : T.levanta) : z.correndo ? T.corre : T.anda, F = ZFOL[nome];
  if (!F || !F.img) return null;
  const q = ch ? 1 + Math.floor(ch.t * 16) % 2 : parado ? [0, 1, 2, 3, 4, 3, 2, 1][Math.floor(z.balanco * 5) % 8] : z.estado === 'dormindo' ? (z.emPe ? Math.floor((relogioEfe + Math.abs(z.x)) / ZCFG.balancoSono) % 2 : 0) : z.quadro;   // parado: balança devagar, vai e volta
  return { spr: F.spr, img: F.img, quadro: q, pisca: ch ? 0.35 + 0.35 * Math.sin(ch.t * 40) ** 2 : z.pisca, sobe: z.alto || 0, escala: (T.escala || 1) * (F.spr.escala || 1),   // spr.escala: folha recortada em outro tamanho (Roberto caindo)
    golpe: z.brilho > 0 && z.estado !== 'morto' ? { forca: z.brilho / CHEFE.brilho, lado: z.ladoBrilho } : null, linha: F.spr.linhas === 1 ? 0 : F.spr.linhas === 2 ? +(z.dir > 2) : z.dir, espelhar: z.espelho, x: z.x + (ch ? (Math.random() - 0.5) * 0.07 : 0), y: z.y, segura: z.tabua && nome === T.arranca && F.spr.tabua && q === 3 ? z : null,   // folha de 2 linhas: baixo-direita e cima-direita
    ...resto, ...(z.nasceu < 1.5 ? { alfa: z.nasceu / 1.5 } : {}) };   // surge aos poucos lá fora
}

const folhasZumbis = () => ZACOES.filter(a => a !== 'baleado').map(a => ZTIPOS.lento[a]).filter(Boolean);   // folhas que carregam antes do JOGAR (levando tiro só depois); o resto: carregarZumbisDepois()
