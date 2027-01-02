// Paraíso dos Mortos — PROTÓTIPO JOGÁVEL (Rafael andando no trecho Cacau Show)
// Cenário = peças da montagem (imagens/montagens/trecho-cacau-show) preparadas por jogo/ferramentas/preparar_cena.py
// Mundo em metros: x = oeste -> leste (0 = frente do lote do GP), y = rumo ao SUL (0 = borda sul da rua lateral)
'use strict';

const CFG = {
  metrosNaTela: 28,      // quantos metros cabem na largura da tela (deitada). Carlos 29/12: era 24, câmera um pouco mais longe; no menu dá pra ir de 25% mais perto a 25% mais longe (menu.js)
  alturaRafael: 2.13,    // altura do Rafael EM PÉ PARADO na tela, em metros (todas as folhas têm a mesma régua)
  andar: 3.68, correr: 6.67, // m/s (Carlos 16/12: +15% pros 3 personagens; era 3,2 e 5,8)
  raio: 0.3,             // raio do Rafael pra colisão (m)
  passo: 0.42,           // metros por quadro da animação (andando)
  passoCorrida: 0.62,    // metros por quadro correndo (passada mais longa)
  // Carlos 14/12: os jogáveis pareciam pequenos perto do João e da Maria (que são curvados): Carlos e Léo do tamanho deles em pé, o Rafael um pouco mais alto
  tamanho: { rafael: 1.1, carlos: 1.06, leo: 1.06, lucca: 1.0 },   // Carlos 29/12: Lucca um pouco mais alto (era 0,91; depois 0,97), ainda menor que os outros. Carlos 22/12: o Lucca tem 1,50 m (o Carlos 1,75): 1,06 x 1,50 / 1,75
  escalaCorrida: 1,      // ajuste de tamanho da folha de corrida pra bater com a de andar
  agachado: 1.5,         // m/s andando agachado
  tempoApanha: 0.55,     // s da reação do Rafael ao golpe do zumbi
  vida: 100, golpesPraMorrer: 6, vidaExtra: 1.5,   // vidaExtra: Carlos 23/12, todos os personagens com 50% a mais de vida (todo dano dividido por 1,5: 9 golpes de zumbi)
    // 6 golpes de zumbi matam o Rafael (Carlos 07/12); o veneno tira mais um pouco (EFE)
  tempoMorre: 1.3,       // s caindo; a tela de morte aparece um pouco depois
  guarda: 3,             // s em posição de luta depois de socar (se ficar parado)
  passoAgachado: 0.3,    // metros por quadro agachado
  estamina: { max: 100, gastoCorrendo: 12, volta: 8, voltaAndando: 12, voltaAgachado: 20, minimoPraCorrer: 15 },  // por segundo
  limites: [-40, 52, -39, 84],
  alemDaCerca: 2.5,     // m que o jogador sai pelo vão da cerca pra fora (Carlos 18/12)
  martelada: 0.42,       // s de uma martelada; 3 marteladas = 1 tábua
  tabuasNoInicio: 4,     // a cerca começa pela metade (4 de 8): os zumbis têm o que arrancar
  moedasCritico: 50, moedasFogo: 50,   // Carlos 16/12: crítico/headshot/Insta Kill e morte no fogo pagam um valor único, +50 (no lugar das moedas do golpe)
  moedasPorGolpe: { gordo: 20, magro: 15, gravida: 15, bebe: 15, chefao: 20, outro: 10 },   // Carlos 16/12: moedas a CADA golpe/tiro acertado (Roberto 20; Magrelo, grávida, bebê 15; os outros 10; chefão 20 assumido)
  moedasPorTabua: 25,   // norte/sul: fim do cenário montado (as barricadas ainda não estão no trecho)
};

const tela = document.getElementById('tela');
const ctx = tela.getContext('2d');
const info = document.getElementById('info'), elMoedas = document.querySelector('#moedas span'), barra = document.querySelector('#estamina i'), elVida = document.querySelector('#vida i');
const ehToque = matchMedia('(pointer: coarse)').matches || 'ontouchstart' in window;
if (ehToque) document.body.classList.add('toque');

let C, SPR, imgsChao = [], imgsObj = [], imgRafael, SPR_ANDA;
// folhas do Rafael (5 direções x 5 quadros cada); só 'andando' é obrigatória
// '-esq' = lados esquerdos desenhados de verdade (com o cano não dá pra espelhar: trocaria a mão)
const FOLHAS = ['andando', 'andando-cano', 'andando-cano-esq', 'correndo', 'agachado', 'agachado-cano', 'agachado-cano-esq', 'soco', 'soco-agachado', 'martelando', 'apanhando', 'apanhando-agachado', 'morrendo'], FOL = {};
const FOLHAS_DEPOIS = ['comendo', 'batendo-cano', 'batendo-cano-esq', 'batendo-cano-agachado', 'batendo-cano-agachado-esq', 'chutando', 'chutando-cano', 'chutando-cano-esq',
  'andando-pistola', 'andando-pistola-esq', 'agachado-pistola', 'agachado-pistola-esq', 'atirando', 'atirando-esq', 'atirando-agachado', 'atirando-agachado-esq',
  'arremessando', 'arremessando-esq', 'arremessando-agachado', 'arremessando-agachado-esq',
  'andando-calibre12', 'andando-calibre12-esq', 'agachado-calibre12', 'agachado-calibre12-esq', 'correndo-calibre12', 'chutando-calibre12', 'chutando-calibre12-esq',
  'andando-lanca', 'andando-lanca-esq', 'agachado-lanca', 'agachado-lanca-esq', 'correndo-lanca', 'chutando-lanca', 'chutando-lanca-esq'];   // baixam depois que o JOGAR aparece
// taco de beisebol (Carlos 17/12): poses próprias; até chegarem, usa as do cano (ARMAS.taco.como). Não seguram a entrada no jogo: baixam depois
const FOLHAS_TACO = ['andando-taco', 'andando-taco-esq', 'agachado-taco', 'agachado-taco-esq', 'batendo-taco', 'batendo-taco-esq', 'batendo-taco-agachado', 'batendo-taco-agachado-esq', 'chutando-taco', 'chutando-taco-esq'];
// personagem escolhido na abertura (capa.js): o Rafael vem carregado; Carlos e Léo baixam na tela da arte, com as mesmas folhas (assets/NOME/NOME-pose)
let personagem = 'rafael';
const folhaDe = async (quem, n) => { const [spr, img] = await Promise.all([buscar(`assets/${quem}/${quem}-${n}.json`, 'json'), carregar(`assets/${quem}/${quem}-${n}.${EXT_DESENHO}`)]); return { spr, img }; };
// escolhido = quem o jogador escolheu (já na hora da escolha): folha do Rafael que chega atrasada não entra no lugar da do Carlos/Léo (Carlos 14/12: o Léo aparecia com poses do Rafael)
let escolhido = 'rafael';
const carregarRafaelDepois = () => (escolhido === 'rafael' && carregarExtras('rafael'), Promise.all([...FOLHAS_DEPOIS, ...FOLHAS_TACO].map(async n => { try { const f = await folhaDe('rafael', n); if (escolhido === 'rafael' && personagem === 'rafael') FOL[n] = f; } catch (e) {} })));
// folhas que só um personagem tem (Carlos 22/12, Lucca): o braço robô é de um lado só, então os lados esquerdos são desenhados de verdade (-esq), e o laser
const FOLHAS_EXTRAS = { todos: ['atordoado'], leo: ['voadora', 'strike-mulher', 'strike-magro', 'strike-gravida', 'strike-gordo'] };   // Carlos 24/12: baixam em segundo plano, depois de escolher (não seguram a entrada)
const carregarExtras = quem => { for (const n of [...FOLHAS_EXTRAS.todos, ...(FOLHAS_EXTRAS[quem] || [])]) folhaTeimosa(quem, n).then(f => { if (personagem === quem) FOL[n] = f; }).catch(() => {}); };
const FOLHAS_DE = { lucca: ['andando-esq', 'agachado-esq', 'atirando-laser', 'atirando-laser-esq', 'atirando-laser-agachado', 'atirando-laser-agachado-esq', 'soco-esq', 'soco-agachado-esq'] };
const folhaTeimosa = async (quem, n) => { for (let i = 0; ; i++) try { return await folhaDe(quem, n); } catch (e) { if (i >= 2) throw e; } };   // tenta de novo se a internet falhar
async function trocarPersonagem(quem) {
  escolhido = quem; if (quem === personagem) return;
  const nomes = [...FOLHAS, ...FOLHAS_DEPOIS, ...(FOLHAS_DE[quem] || [])];
  // folha que esse personagem ainda não tem (Lucca: as das armas ainda vão ser desenhadas): fica a do Carlos no lugar, pra não travar a entrada
  const novas = await Promise.all(nomes.map(n => folhaTeimosa(quem, n).catch(e => { if (n === 'andando' || (FOLHAS_DE[quem] || []).includes(n)) throw e; return folhaTeimosa('carlos', n); })));
  if (escolhido !== quem) return;
  for (const n in FOL) if (!nomes.includes(n)) delete FOL[n];   // Carlos 01/01: TODAS as do personagem anterior saem (antes ficava o 'especial2' do Rafael e o Léo gigante virava Rafael em algumas direções); as do novo baixam de novo
  personagem = quem; nomes.forEach((n, i) => { FOL[n] = novas[i]; }); carregarExtras(quem); prepararLucca(); SPR = SPR_ANDA = FOL.andando.spr;
  FOLHAS_TACO.forEach(n => { delete FOL[n]; folhaTeimosa(quem, n).then(f => { if (personagem === quem) FOL[n] = f; }, () => {}); });   // as do taco do outro personagem saem; as dele chegam depois
  document.getElementById('retrato').src = `assets/ui/retrato-${quem}.${EXT_DESENHO}`; document.getElementById('retrato').alt = NOMES[quem];
  document.getElementById('nomePersonagem').textContent = NOMES[quem];
}
// no site os desenhos vão em WebP (publicar-site.sh troca esta linha pela ferramentas/desenhos_leves.py)
const EXT_DESENHO = 'webp';
// imagem via fetch + blob: funciona no PC (servidor local) e no link do claude.ai (que só aceita blob:/data: em <img>)
// buscar (09/12): no máximo BAIXA.juntos arquivos ao mesmo tempo (os outros esperam a vez). Só pede de novo o arquivo que ficar
// BAIXA.parado s sem chegar nada; demorar não é problema (antes: 20 s no total, e com internet fraca o telhado do GP nunca chegava e dava erro)
const BAIXA = { juntos: 8, parado: 15, vezes: 5 };
let baixando = 0; const filaBaixa = [];
// Organizer 17/12: as folhas do personagem escolhido furam a fila (antes esperavam ~60 MB do resto: 43 s pra entrar com o Carlos)
const urgente = src => src.startsWith(`assets/${escolhido}/`);
const vezDeBaixar = src => baixando < BAIXA.juntos ? (baixando++, Promise.resolve()) : new Promise(ok => urgente(src) ? filaBaixa.unshift(ok) : filaBaixa.push(ok));
const acabouDeBaixar = () => { const prox = filaBaixa.shift(); if (prox) prox(); else baixando--; };
async function buscar(src, tipo = 'blob') {
  await vezDeBaixar(src);
  try {
    for (let n = 1; ; n++) {
      const pare = new AbortController(); let prazo; const vigia = () => { clearTimeout(prazo); prazo = setTimeout(() => pare.abort(), BAIXA.parado * 1000); };
      try {
        vigia(); const r = await fetch(n === 1 ? src : `${src}?de-novo=${n}`, { signal: pare.signal }); if (!r.ok) throw src;
        const ler = r.body.getReader(), partes = [];
        for (;;) { const { done, value } = await ler.read(); if (done) break; partes.push(value); vigia(); }   // chegou um pedaço: o prazo recomeça
        return await new Response(new Blob(partes, { type: r.headers.get('content-type') || '' }))[tipo]();
      } catch (e) { if (n >= BAIXA.vezes) throw src; }
      finally { clearTimeout(prazo); }
    }
  } finally { acabouDeBaixar(); }
}
const imagensBaixadas = {};   // Organizer 17/12: a mesma imagem pedida de novo (móveis repetidos nas lojas) não baixa outra vez
function carregar(src) {
  return imagensBaixadas[src] || (imagensBaixadas[src] = buscar(src).then(blob => new Promise((ok, erro) => {
    const i = new Image(); i.onload = () => (i.decode ? i.decode().catch(() => {}) : Promise.resolve()).then(() => ok(i)); i.onerror = () => erro(src); i.src = URL.createObjectURL(blob);   // decode: abre a imagem fora do quadro (antes travava na 1ª vez que um zumbi novo aparecia)
  })).catch(e => { delete imagensBaixadas[src]; throw e; }));
}

// ---------- projeção ----------
let EX, EY, EZ, O, det;
const telaDe = (x, y, z = 0) => [O[0] + x * EX[0] + y * EY[0] + z * EZ[0], O[1] + x * EX[1] + y * EY[1] + z * EZ[1]];
function mundoDaDirecaoTela(sx, sy) {            // direção na tela -> direção no mundo
  return [(sx * EY[1] - sy * EY[0]) / det, (EX[0] * sy - EX[1] * sx) / det];
}

// ---------- colisão ----------
const solidos = [];   // {caixa:[x0,x1,y0,y1]} ou {ponto:[x,y,r]}
function montarSolidos() {
  for (const o of C.objetos) {
    if (o.caixa && !o.loja) solidos.push({ caixa: o.caixa });   // loja que dá pra entrar: paredes e móveis (lojas.js)
    else if (o.ponto && o.ponto[2] > 0) solidos.push({ ponto: o.ponto });
  }
  // GP: vagas e cobertura solar andáveis até a frente da loja; pilares da cobertura
  if (!temLoja('gp')) solidos.push({ caixa: [GP_LOJA, 52, 0, 37] });   // com o interior (lojas.js), as paredes e os móveis do GP são os sólidos
  solidos.push({ caixa: [7.4, 60, -13.4, -8] });   // atrás da Cacau Show: fora da área
  // entradas dos zumbis: o jogador não passa da linha de entulho (nem pela abertura, onde vai a barricada)
  // ponta norte: onde está a linha de entulho na cena (-22 antes da Bella Casa; -38,5 com ela)
  const norte = (C.barricadas || []).find(b => b.nome === 'avenida-norte'), YN = norte ? norte.a[1] : -22;
  CFG.limites[2] = YN - 0.5 - CFG.alemDaCerca; CFG.limites[3] = 84 + CFG.alemDaCerca;
  // Carlos 18/12: pelo vão da cerca o jogador sai até CFG.alemDaCerca m pra fora (corredor do tamanho do vão) e ali tem um limite.
  // Cerca com todas as tábuas pregadas fecha o vão (só do lado de dentro: quem ficou fora consegue voltar)
  const FORA = { 'avenida-sul': [[-40, 52, 82, 90], 'x', 82, 1], 'avenida-norte': [[-40, 52, -60, YN], 'x', YN, -1], ricarte: [[-40, -24, 14.6, 23.4], 'y', -24, -1], 'rua-lateral': [[6.5, 60, -8.4, 0.4], 'y', 6.5, 1] };
  for (const nome in FORA) {
    const [cx, eixo, fixo, sinal] = FORA[nome], k = eixo === 'x' ? 0 : 1, ao = k ? [cx[2], cx[3]] : [cx[0], cx[1]], prof = k ? [cx[0], cx[1]] : [cx[2], cx[3]];
    const caixa = (a0, a1, p0, p1) => k ? [p0, p1, a0, a1] : [a0, a1, p0, p1];
    const vaos = (C.barricadas || []).filter(b => b.nome === nome).map(b => [Math.min(b.a[k], b.b[k]), Math.max(b.a[k], b.b[k])]).sort((p, q) => p[0] - q[0]);
    const fundo = sinal > 0 ? [fixo + CFG.alemDaCerca, prof[1]] : [prof[0], fixo - CFG.alemDaCerca];
    let ini = ao[0];
    for (const [v0, v1] of vaos) {
      if (v0 > ini) solidos.push({ caixa: caixa(ini, v0, prof[0], prof[1]) });
      solidos.push({ caixa: caixa(v0, v1, fundo[0], fundo[1]) });   // o limite no fim do corredor
      ini = v1;
    }
    if (ao[1] > ini) solidos.push({ caixa: caixa(ini, ao[1], prof[0], prof[1]) });
  }
  // o monte de entulho também é sólido (não sobe em cima): faixa de 1,7 m do lado de dentro da linha,
  // aberta só no vão da cerca, onde ele chega até as tábuas pra pregar
  const FAIXA = { 'avenida-sul': ['x', 82, -1.7, -40, 6.5], 'avenida-norte': ['x', YN, 1.7, -40, 1], ricarte: ['y', -24, 1.7, 14.6, 23.4], 'rua-lateral': ['y', 6.5, -1.7, -8.4, 0.4] };
  for (const nome in FAIXA) {
    const [eixo, fixo, prof, de, ate] = FAIXA[nome], k = eixo === 'x' ? 0 : 1;
    const vaos = (C.barricadas || []).filter(b => b.nome === nome).map(b => [Math.min(b.a[k], b.b[k]), Math.max(b.a[k], b.b[k])]).sort((p, q) => p[0] - q[0]);
    let ini = de; const [f0, f1] = [Math.min(fixo, fixo + prof), Math.max(fixo, fixo + prof)];
    for (const [v0, v1] of [...vaos, [ate, ate]]) {
      if (v0 > ini) solidos.push({ caixa: eixo === 'x' ? [ini, v0, f0, f1] : [f0, f1, ini, v0] });
      ini = v1;
    }
  }
  // Posto ABC: loja e quiosques sólidos; embaixo da cobertura dá pra andar (pilares e bombas no caminho)
  solidos.push({ caixa: [3, 30, 39.5, 45] }, { caixa: [22, 33, 45, 55] }, { caixa: [26, 34, 70, 78] });   // cômodos, prédio branco, quiosques
  for (const p of [[1.9, 77.6, 0.6], [-0.62, 55.82, 0.35], [0.82, 65.62, 0.35]]) solidos.push({ ponto: p });   // totem e pilares (bombas: peças próprias)
  for (let m = 0; m < 4; m++) for (const yp of [0.4, 3.3, 6.2, 9.0]) {
    const y = m * 9.25 + yp; solidos.push({ caixa: [2.5, 2.75, y - 0.12, y + 0.12] });
  }
}
const GP_LOJA = 8.0;

// ---------- barricadas (entradas dos zumbis) ----------
// Cada abertura vira uma cerca de tábuas em X entre estacas. O tamanho se ajusta à abertura (vãos de ~1,4 m).
// As tábuas são desenhadas NO PLANO da cerca (projeção iso), então servem pra qualquer direção de rua.
const BAR = [], TAB = [];   // TAB = imagens: tabua-1..4 e estaca
let imgEstaca, moedas = 0;
const popups = [];          // {x, y, txt, t}
function montarBarricadas() {
  let semente = 7; const rnd = () => (semente = (semente * 16807) % 2147483647) / 2147483647 - 0.5;
  for (const d of C.barricadas || []) {
    const [ax, ay] = d.a, [bx, by] = d.b, L = Math.hypot(bx - ax, by - ay), U = [(bx - ax) / L, (by - ay) / L];
    let n = [-U[1], U[0]]; const mx = (ax + bx) / 2, my = (ay + by) / 2;
    if ((-5 - mx) * n[0] + (40 - my) * n[1] > 0) n = [-n[0], -n[1]];   // n = pra FORA (lado dos zumbis)
    const vaos = Math.max(1, Math.round(L / 1.4)), v = L / vaos, estacas = [], tabuas = [];
    for (let k = 0; k <= vaos; k++) estacas.push({ u0: k * v + rnd() * 0.08, z0: 2.25 + rnd() * 0.15, ang: -Math.PI / 2 + rnd() * 0.06, c: 2.45, w: 0.3 });
    const tab = (u0, z0, u1, z1) => {   // tábua da posição (u0,z0) até (u1,z1), passando um pouco das pontas
      const dl = Math.hypot(u1 - u0, z1 - z0), du = (u1 - u0) / dl, dz = (z1 - z0) / dl;
      return { u0: u0 - du * 0.15, z0: z0 - dz * 0.15, ang: Math.atan2(dz, du), c: dl + 0.3, w: 0.36 + rnd() * 0.05, img: Math.floor((rnd() + 0.5) * 4) };
    };
    const j = () => rnd() * 0.12;
    for (let k = 0; k < vaos; k++) tabuas.push(tab(k * v + 0.05, 0.3 + j(), (k + 1) * v - 0.05, 1.9 + j()));    // "/"
    for (let k = 0; k < vaos; k++) tabuas.push(tab(k * v + 0.05, 1.9 + j(), (k + 1) * v - 0.05, 0.3 + j()));    // "\" (fecha o X)
    for (let k = 0; k < vaos; k++) tabuas.push(tab(k * v - 0.1, 1.1 + j(), (k + 1) * v + 0.1, 1.1 + j()));      // travessa no meio
    for (let k = 0; k < vaos; k++) tabuas.push(tab(k * v - 0.1, 1.85 + j(), (k + 1) * v + 0.1, 1.85 + j()));    // travessa em cima
    // de frente pra cerca: direção na tela pra onde o Rafael olha (linhas da folha martelando: baixo, direita, cima, esquerda)
    const sx = n[0] * EX[0] + n[1] * EY[0], sy = n[0] * EX[1] + n[1] * EY[1], an = Math.atan2(sy, sx);
    const linha = [1, 0, 3, 2][((Math.round(an / (Math.PI / 2)) % 4) + 4) % 4];
    BAR.push({ nome: d.nome, a: [ax, ay], U, n, L, mx, my, estacas, tabuas, feitas: Math.min(CFG.tabuasNoInicio, tabuas.length), linha, novo: 0, idx: C.objetos.length });
  }
  // ordem de desenho: antes do 1º entulho perto que fica na frente da cerca
  for (const b of BAR) {
    const kb = b.my - b.mx; let ult = -1;
    for (let i = 0; i < C.objetos.length; i++) {
      const o = C.objetos[i]; if (!o.ponto || Math.hypot(o.ponto[0] - b.mx, o.ponto[1] - b.my) > 4.5) continue;
      ult = i; if (o.ponto[1] - o.ponto[0] > kb) { b.idx = i; ult = -2; break; }
    }
    if (ult >= 0) b.idx = ult + 1;
  }
}
function barricadaPerto() {   // a cerca que o Rafael alcança (do lado de dentro)
  if (zumbiMaisPerto(1.5)) return null;   // zumbi em cima: o botão bate em vez de martelar
  for (const b of BAR) {
    const rx = raf.x - b.a[0], ry = raf.y - b.a[1], u = rx * b.U[0] + ry * b.U[1], dn = -(rx * b.n[0] + ry * b.n[1]);
    if (u > 0.1 && u < b.L - 0.1 && dn > -0.2 && dn < 0.75) return b;
  }
  return null;
}
const rafaelAtrasDaCerca = b => atrasDaCerca(b, raf);
const atrasDaCerca = (b, p) => {   // olhando da câmera, ele (Rafael ou zumbi) está atrás da cerca?
  const rx = p.x - b.a[0], ry = p.y - b.a[1], u = Math.max(0, Math.min(b.L, rx * b.U[0] + ry * b.U[1]));
  return (p.y - p.x) < (b.a[1] + u * b.U[1]) - (b.a[0] + u * b.U[0]);
};
function desenharPeca(b, p, img, alfa) {
  const Vu = [b.U[0] * EX[0] + b.U[1] * EY[0], b.U[0] * EX[1] + b.U[1] * EY[1]];
  const V = (pu, pz) => [pu * Vu[0] + pz * EZ[0], pu * Vu[1] + pz * EZ[1]];
  const du = Math.cos(p.ang), dz = Math.sin(p.ang), xa = V(du, dz), nr = V(-dz, du);
  const s0 = telaDe(b.a[0] + p.u0 * b.U[0], b.a[1] + p.u0 * b.U[1], p.z0);
  const kx = p.c / img.width, ky = p.w / img.height;
  ctx.save(); ctx.globalAlpha = alfa;
  ctx.transform(xa[0] * kx, xa[1] * kx, -nr[0] * ky, -nr[1] * ky, s0[0] + nr[0] * p.w / 2, s0[1] + nr[1] * p.w / 2);
  ctx.drawImage(img, 0, 0); ctx.restore();
}
// cerca com todas as tábuas: o jogador do lado de dentro não passa (Carlos 18/12; com tábua faltando, passa pelo vão)
function fecharCercas(p, r) {
  for (const b of BAR) {
    if (b.feitas < 1) continue;   // Carlos 18/12: com uma tábua que seja, o jogador já não passa (igual o zumbi); só sem nenhuma tábua
    const dx = p.x - b.a[0], dy = p.y - b.a[1], u = dx * b.U[0] + dy * b.U[1], f = dx * b.n[0] + dy * b.n[1];
    if (u < -r || u > b.L + r || f < -r || f > r * 0.5) continue;   // longe, ou já do lado de fora (volta pra dentro sem travar)
    p.x -= b.n[0] * (f + r); p.y -= b.n[1] * (f + r);
  }
}
function desenharBarricada(b, perto) {
  for (const e of b.estacas) desenharPeca(b, e, imgEstaca, 1);
  for (let i = 0; i < b.feitas; i++) {
    const t = b.tabuas[i], nova = i === b.feitas - 1 && b.novo > 0;
    desenharPeca(b, nova ? { ...t, z0: t.z0 + b.novo * 0.6 } : t, TAB[t.img], nova ? 1 - b.novo * 2 : 1);   // a nova cai no lugar
  }
  if (perto && b.feitas < b.tabuas.length) {   // próxima tábua em fantasma: mostra onde vai
    const t = b.tabuas[b.feitas]; desenharPeca(b, t, TAB[t.img], 0.22 + 0.12 * Math.sin(performance.now() / 180));
  }
}
function resolver(p, r = CFG.raio) {
  if (p === raf) fecharCercas(p, r);
  let bateu = true;   // não encostou em nada: não precisa repetir
  for (let it = 0; it < 3 && bateu; it++) { bateu = false; for (const s of solidos) {
    if (s.caixa) {
      const c = s.caixa, x0 = c[0], x1 = c[1], y0 = c[2], y1 = c[3];
      if (p.x < x0 - r || p.x > x1 + r || p.y < y0 - r || p.y > y1 + r) continue;   // longe: nem faz a conta
      const nx = Math.max(x0, Math.min(p.x, x1)), ny = Math.max(y0, Math.min(p.y, y1));
      let dx = p.x - nx, dy = p.y - ny, d = Math.hypot(dx, dy);
      if (d >= r) continue; bateu = true;
      if (d < 1e-6) {                     // centro dentro da caixa: sai pelo lado mais perto
        const op = [[p.x - x0, -1, 0], [x1 - p.x, 1, 0], [p.y - y0, 0, -1], [y1 - p.y, 0, 1]].sort((a, b) => a[0] - b[0])[0];
        p.x += op[1] * (op[0] + r); p.y += op[2] * (op[0] + r); continue;
      }
      p.x = nx + dx / d * r; p.y = ny + dy / d * r;
    } else {
      const q = s.ponto, x = q[0], y = q[1], m = r + q[2], dx = p.x - x, dy = p.y - y; if (dx > m || dx < -m || dy > m || dy < -m) continue;
      const d = Math.hypot(dx, dy); if (d < m && d > 1e-6) { p.x = x + dx / d * m; p.y = y + dy / d * m; bateu = true; }
    }
  } }
  const [a, b, c, d] = CFG.limites;
  p.x = Math.max(a, Math.min(b, p.x)); p.y = Math.max(c, Math.min(d, p.y));
}

// ---------- Rafael ----------
const INICIO = [-1.6, 3.5];
const raf = { x: INICIO[0], y: INICIO[1], dir: 0, espelho: false, quadro: 0, dist: 0, andando: false,
  agachado: false, naMao: null, estamina: 100, cansado: false, folha: 'andando',
  soco: null, mao: 0, guarda: 0, apanha: null, veneno: 0, venenoT: 0, vida: CFG.vida, morto: null };   // apanha = {t} enquanto reage ao golpe do zumbi   // soco = {t, mao} enquanto soca; guarda = segundos em posição de luta
// linhas da folha: 0 baixo, 1 baixo-direita, 2 direita, 3 cima-direita, 4 cima (esquerda = espelho)
const OITO = [[2, false], [1, false], [0, false], [1, true], [2, true], [3, true], [4, false], [3, false]];
function escolherDirecao(sx, sy) {   // ângulo na tela: 0 = direita, cresce pra baixo
  const a = Math.atan2(sy, sx); const s = ((Math.round(a / (Math.PI / 4)) % 8) + 8) % 8;
  [raf.dir, raf.espelho] = OITO[s];
}

// ---------- controles ----------
const teclas = new Set();
addEventListener('keydown', e => {
  if (pausado()) return;   // salvar.js
  if (!e.repeat && (e.code === 'KeyC' || e.code === 'ControlLeft')) alternarAgachar();
  if (!e.repeat && /^Digit[1-8]$/.test(e.code)) usarItem(BARRA + +e.code[5] - 1);
  if (!e.repeat && (e.code === 'KeyM' || e.code === 'KeyI')) abrirMochila();
  if (!e.repeat && e.code === 'KeyH') usarKit();   // caixinha de remédio guardada
  if (e.code === 'Escape') abrirMochila(false);
  if (!e.repeat && e.code === 'KeyQ' && inv.includes('cano')) alternarArma('cano');
  if (!e.repeat && e.code === 'Space') atacar();
  teclas.add(e.code); if (e.code.startsWith('Arrow') || e.code === 'Space') e.preventDefault(); });
addEventListener('keyup', e => { teclas.delete(e.code); if (e.code === 'Space') soltarMira(); });
addEventListener('blur', () => teclas.clear());
const joy = { id: null, x0: 0, y0: 0, dx: 0, dy: 0 }, elJoy = document.getElementById('joy'), RJ = 55;
tela.addEventListener('pointerdown', e => {
  if (!pausado() && tocouNaTorre(e.clientX, e.clientY)) return;   // tocou na metralhadora: quadro MUNIÇÃO (metralhadora.js)
  if (joy.id !== null || e.clientX > innerWidth * 0.55) return;
  joy.id = e.pointerId; joy.x0 = e.clientX; joy.y0 = e.clientY; joy.dx = joy.dy = 0;
  elJoy.style.left = e.clientX + 'px'; elJoy.style.top = e.clientY + 'px'; elJoy.style.display = 'block';
  elJoy.firstElementChild.style.transform = '';
});
addEventListener('pointermove', e => {
  if (e.pointerId !== joy.id) return;
  let dx = e.clientX - joy.x0, dy = e.clientY - joy.y0; const d = Math.hypot(dx, dy);
  if (d > RJ) { dx *= RJ / d; dy *= RJ / d; }
  joy.dx = dx / RJ; joy.dy = dy / RJ;
  elJoy.firstElementChild.style.transform = `translate(${dx}px,${dy}px)`;
});
const soltar = e => { if (e.pointerId === joy.id) { joy.id = null; joy.dx = joy.dy = 0; elJoy.style.display = 'none'; } };
addEventListener('pointerup', soltar); addEventListener('pointercancel', soltar);
let correrFixo = false; const btCorrer = document.getElementById('correr');
btCorrer.addEventListener('pointerdown', e => { e.preventDefault(); correrFixo = !correrFixo; btCorrer.classList.toggle('ativo', correrFixo); });
const btAgachar = document.getElementById('agachar'), btAtacar = document.getElementById('atacar');
// ícones do botão de atacar: soco (mão vazia) ou a arma na mão
// ícones (assets/ui, gerados no Codex, coloridos no estilo do jogo); item da mochila usa o ícone de mesmo nome
const ICONES = ['correr', 'agachar', 'soco', 'cano', 'taco', 'pistola', 'municao', 'municao-12', 'municao-metralhadora', 'granada', 'mochila', 'kit', 'martelo', 'mapa', 'sanduiche', 'calibre12', 'vida2', 'caveira', 'nuke', 'escudo', 'barricada', 'metralhadora', 'dobro', 'lanca', 'combustivel', 'cronometro', 'reanimar', 'girar', 'check'], IC = {};
const icone = (bt, nome) => { const im = document.querySelector(`#${bt} img`); if (IC[nome]) im.src = IC[nome]; };
// Carlos 18/12: cada personagem tem os botões dele (correr, agachar, soco com a mão dele, especial); baixam quando ele é escolhido.
// Falta o desenho de um: fica o de antes (o do Rafael). assets/ui/NOME-QUEM (ferramentas/recortar_botoes.py)
// Lucca (Carlos 22/12): a mão de ferro no soco; com a chavinha do laser ligada, o botão de atacar mostra o braço atirando o laser (laser-lucca)
const BOTOES_DE = { leo: ['correr', 'agachar', 'soco', 'especial', 'especial2'], carlos: ['correr', 'agachar', 'soco', 'especial', 'especial2'], rafael: ['especial', 'especial2'], lucca: ['correr', 'agachar', 'soco', 'especial', 'laser', 'especial2'] }, IC_BASE = {};
async function botoesDoPersonagem(quem) {
  for (const n of ['correr', 'agachar', 'soco', 'especial', 'laser', 'especial2']) { if (!(n in IC_BASE)) IC_BASE[n] = IC[n]; IC[n] = IC_BASE[n]; }
  await Promise.all((BOTOES_DE[quem] || []).map(async n => { try { const r = await fetch(`assets/ui/${n}-${quem}.${EXT_DESENHO}`); if (r.ok) IC[n] = URL.createObjectURL(await r.blob()); } catch (e) {} }));
  icone('correr', 'correr'); icone('agachar', 'agachar'); icone('btEspecial', 'especial'); iconeAtaque = null; mostrarEspecial();
  const e2 = document.querySelector('#btEsp2 img'); e2.hidden = !IC.especial2; if (IC.especial2) e2.src = IC.especial2;   // especial 2: só quem já tem o desenho
}
// mochila: 24 lugares; 0-15 guardados (tela da mochila), 16-23 = barra de baixo (à mão)
const inv = Array(24).fill(null);
// Carlos 18/12: arma não junta no mesmo quadradinho: cada uma (cano, taco, pistola, calibre 12, lança-chamas) fica no seu, com a vida útil dela
// (usoSlot[i]); a munição é por tipo de arma (balas). raf.slotMao = o quadradinho da arma que está na mão.
const usoSlot = Array(24).fill(0);
const armaSolta = it => !!(ARMAS[it] && !ARMAS[it].quantidade && (ARMAS[it].usos || ARMAS[it].municao));
function guardarUso() { const n = raf.naMao, i = raf.slotMao; if (n && i != null && inv[i] === n && ARMAS[n].usos) usoSlot[i] = usoArma[n]; }
function porNaMao(i) { guardarUso(); const n = inv[i]; raf.naMao = n; raf.slotMao = i; if (ARMAS[n] && ARMAS[n].usos) usoArma[n] = usoSlot[i] || usosDe(n); }
function tirarDaMao() { guardarUso(); raf.naMao = null; raf.slotMao = null; }   // Carlos 14/12: ninguém começa com item (antes vinha um cano); tudo é achado nas caixas
// pilha (Carlos 14/12): item repetido fica num quadradinho só, com o número no canto (3 lanches = 1 ícone + "3"); quantos de cada, por nome
const pilha = {};
const numPilha = it => it && pilha[it] > 1 ? `<b class="qtd">${pilha[it]}</b>` : '';
const BARRA = 16, elMochila = document.getElementById('mochila'), painel = document.getElementById('painel');
let selecionado = null;
const slotHTML = i => `<div class="slot${raf.naMao && inv[i] === raf.naMao && (raf.slotMao == null || raf.slotMao === i) ? ' na-mao' : ''}${selecionado === i ? ' sel' : ''}" data-i="${i}">` +
  (inv[i] && IC[inv[i]] ? `<img src="${IC[inv[i]]}" alt="">` : '') + barraUso(inv[i], i) + numPilha(inv[i]) + '</div>';
function desenharMochila() {
  let h = ''; for (let i = BARRA; i < 24; i++) h += slotHTML(i); elMochila.innerHTML = h;
  if (painel.classList.contains('aberto')) {
    h = ''; for (let i = 0; i < BARRA; i++) h += slotHTML(i); document.getElementById('guardados').innerHTML = h;
    h = ''; for (let i = BARRA; i < 24; i++) h += slotHTML(i); document.getElementById('amao').innerHTML = h;
  }
  iconeAtaque = null; mostrarMunicao();
}
let iconeAtaque = null;
function atualizarIconeAtaque(perto) {
  const n = perto ? 'martelo' : raf.naMao || (laserLigado() && IC.laser ? 'laser' : 'soco');
  if (n !== iconeAtaque) { iconeAtaque = n; icone('atacar', n); btAtacar.classList.toggle('martelo', !!perto); btAtacar.classList.toggle('comer', n === 'sanduiche'); }
}
elMochila.addEventListener('pointerdown', e => { const sl = e.target.closest('.slot'); if (!sl) return; e.preventDefault(); usarItem(+sl.dataset.i); });
function usarItem(i) { if (ARMAS[inv[i]]) alternarArma(inv[i], i); else if (inv[i] === 'mapa') abrirMapaGrande(); }
function abrirMochila(abrir = !painel.classList.contains('aberto')) { painel.classList.toggle('aberto', abrir); selecionado = null; desenharMochila(); }
painel.addEventListener('pointerdown', e => {
  e.preventDefault();
  if (e.target === painel && selecionado !== null && inv[selecionado]) { soltarItem(selecionado); selecionado = null; return abrirMochila(false); }   // Carlos 22/12 (noite): item escolhido + toque fora do quadro = solta no mapa (bau.js)
  if (e.target.id === 'fechar' || e.target === painel) return abrirMochila(false);
  const sl = e.target.closest('.slot'); if (!sl) return;
  const i = +sl.dataset.i;
  if (selecionado === null) { if (inv[i]) selecionado = i; }                  // 1º toque: pega o item
  else { const a = selecionado; guardarUso(); [inv[a], inv[i]] = [inv[i], inv[a]]; [usoSlot[a], usoSlot[i]] = [usoSlot[i], usoSlot[a]]; selecionado = null;   // 2º toque: troca de lugar (com a vida útil de cada arma)
    if (raf.slotMao === a) raf.slotMao = i; else if (raf.slotMao === i) raf.slotMao = a;
    if (raf.naMao && (raf.slotMao != null ? raf.slotMao : inv.indexOf(raf.naMao)) < BARRA) tirarDaMao(); }      // arma guardada sai da mão
  desenharMochila();
});
document.getElementById('btMochila').addEventListener('pointerdown', e => { e.preventDefault(); abrirMochila(); });
function alternarAgachar() { raf.agachado = !raf.agachado; btAgachar.classList.toggle('ativo', raf.agachado); }
// arma da barra de baixo: toca = vai pra mão (troca a que estava); toca de novo = guarda (mão vazia: soco)
function alternarArma(n, i = inv.findIndex((x, k) => x === n && k >= BARRA)) {
  if (raf.soco || esp.ativo || i < BARRA) return;
  if (raf.naMao === n && (raf.slotMao == null || raf.slotMao === i)) tirarDaMao(); else porNaMao(i);
  desenharMochila();
}
let jogando = false;     // já apertou JOGAR
let segurando = false;   // botão de atacar apertado (martelar = segurar)
function atacar() {
  if (raf.morto || pausado()) return;
  if (golpeDoGigante() || ataqueDoRaio()) { btAtacar.classList.add('golpe'); setTimeout(() => btAtacar.classList.remove('golpe'), 150); return; }   // especial 2 do Léo: o atacar é do gigante (leo-gigante.js)
  if (ataqueNoEspecial()) { btAtacar.classList.add('golpe'); setTimeout(() => btAtacar.classList.remove('golpe'), 150); return; }   // especial ligado: quem age é o especial (especial.js)
  if (barricadaPerto() && (barricadaPerto().feitas < barricadaPerto().tabuas.length) || muroPraConsertar()) return;   // perto da cerca ou de barricada quebrada (barricada.js): martela (segurando)
  const tr = !armaNaMao().torre && !zumbiMaisPerto(1.5) && torrePerto(); if (tr) return abrirPainelTorre(tr);   // colado na metralhadora e sem zumbi em cima: quadro MUNIÇÃO (metralhadora.js)
  const bf = bauPerto(); if (bf && !bf.aberto && !zumbiMaisPerto(1.5)) return chutarBau();   // perto de caixa fechada e sem zumbi em cima: o soco vira chute na caixa (Carlos 16/12; bau.js)
  btAtacar.classList.add('golpe'); setTimeout(() => btAtacar.classList.remove('golpe'), 150);
  if (armaNaMao().comer) return comer();                      // sanduíche: come (passivas/armas.js)
  if (raf.soco || raf.chute || raf.comendo || luccaTravado() || carlosTravado() || leoTravado() || rafaelTravado() || raf.tonto > 0 || leoVoa.carga) return;   // tonto: cabeça do Magrelo; carga: segurando pra voadora (leo.js)
  if (golpeDeCombo()) return;   // 2 mortes em até 10 s: este golpe é o combo (passivas.js)
  if (!leoVoa.pula && segurarVoadora()) return;   // Léo correndo: segurar o socar = voadora (leo.js)   // Lucca travado na finalização do especial (lucca.js)
  if (armaNaMao().chama) return;   // lança-chamas: o fogo sai enquanto segura (lancachamas.js)
  if (armaNaMao().tiro && !armaNaMao().leque) return atirar(armaNaMao());   // pistola: armas.js
  if (armaNaMao().barreira) return colocarObra();   // barricada: coloca a fantasma verde (barricada.js)
  if (armaNaMao().granada || armaNaMao().leque || armaNaMao().torre) return comecarMira();   // segura = mira, solta = joga / coloca   // granada e calibre 12: segura = mira, solta = joga/atira              // granada: segura = mira, solta = joga (granada.js)
  const perto = zumbiMaisPerto(ZCFG.mira); if (perto && ZTIPOS[perto.tipo].chutar) return chutarZumbi(perto);   // bebê: chuta (de mão vazia ou com cano/taco)
  raf.soco = { t: 0, arma: armaNaMao(), mao: raf.mao, alvo: perto }; gastarArma(raf.naMao, raf.soco); if (raf.soco.arma.uso) tocarSom(raf.soco.arma.uso, 0.7); raf.mao = 1 - raf.mao;  // alterna direita / esquerda (cano: de lado / de cima)
  const z = raf.soco.alvo; virarPro(z);                      // zumbi perto: vira de frente pra ele sozinho (Carlos 05/12)
  if (z) { const falta = Math.hypot(z.x - raf.x, z.y - raf.y) - distGolpe(z); raf.soco.indo = falta > 0.03; raf.soco.corre = falta > 0.35; }   // e chega colado antes de socar (Carlos 07/12)
}
// investida: anda até o zumbi mirado; para quando encosta ou se algo estiver no caminho
function investir(dt) {
  const S = raf.soco, z = S.alvo, dx = z.x - raf.x, dy = z.y - raf.y, d = Math.hypot(dx, dy), falta = d - distGolpe(z);
  if (falta <= 0.03) { S.indo = false; return; }
  const v = Math.min((S.vel || (raf.agachado ? ZCFG.investidaAgachado : ZCFG.investida)) * (furia() ? ESP_CFG.leo.vel : 1) * dt, 0.25, falta);   // 0,25 m por quadro no máximo: não atravessa parede
  const ax = raf.x, ay = raf.y;
  raf.x += dx / d * v; raf.y += dy / d * v; resolver(raf); empurrarRafael();
  raf.dist += Math.hypot(raf.x - ax, raf.y - ay);
  if (d - Math.hypot(z.x - raf.x, z.y - raf.y) < v * 0.15) S.indo = false;   // travou: soca dali mesmo
  if (S.corre && !raf.agachado) fazerBarulho(raf.x, raf.y, ZCFG.barulho.andar);
}
// letreiro das ondas
const elOnda = document.getElementById('onda'), elAviso = document.getElementById('avisoOnda');
elOnda.addEventListener('pointerdown', () => { verQuadros = !verQuadros; mostrarOnda(); });   // mostra/esconde os quadros por segundo (e o degrau do modo leve)
const anunciarOnda = n => anunciar(apocalipse() ? 'APOCALIPSE' : 'ONDA ' + n);
function anunciar(txt) { elAviso.textContent = txt; elAviso.classList.remove('mostra'); void elAviso.offsetWidth; elAviso.classList.add('mostra'); }
function mostrarOnda() {
  const txt = (apocalipse() ? `💀 ${placar.mortes}` : onda.comecou ? `ONDA ${onda.n}` : `ONDA ${onda.n} em ${Math.ceil(Math.max(0, onda.t))} s`)   // sem a conta de zumbis (Carlos 09/12)
    + (cronometro ? ' · ⏱ ' + relogio(cronometro) : '') + (verQuadros ? ` · ${fps} q/s` + (nivelLeve ? ` · leve ${nivelLeve}` : '') : '');   // contador escondido: toca no placar de cima
  if (elOnda.textContent !== txt) elOnda.textContent = txt;
  mostrarChefe();
}
// TEMPO (Carlos 08/12): conta desde o começo da onda 1; ao morrer mostra quanto aguentou e o recorde (salvo no aparelho)
let cronometro = 0; const CHAVE_RECORDE = 'paraiso-dos-mortos-recorde';
const relogio = s => `${Math.floor(s / 60)}:${String(Math.floor(s % 60)).padStart(2, '0')}`;
function mostrarTempo() {
  if (apocalipse()) return mostrarFimApocalipse();
  let rec = null; try { rec = JSON.parse(localStorage.getItem(CHAVE_RECORDE)); } catch (e) {}
  const novo = cronometro >= 1 && (!rec || Math.floor(cronometro) > Math.floor(rec.t));
  if (novo) try { localStorage.setItem(CHAVE_RECORDE, JSON.stringify({ t: cronometro, onda: onda.n })); } catch (e) {}
  document.getElementById('tempoMorte').textContent = `Você aguentou ${relogio(cronometro)} · chegou na onda ${onda.n}`;
  document.getElementById('danoMorte').textContent = `💀 ${milhar(placar.mortes)} zumbis · 💥 Dano ${milhar(danoTotal())}`;   // Carlos 01/01 (fase.js placar)
  const el = document.getElementById('recorde'); el.classList.toggle('novo', novo);
  el.textContent = novo ? '🏆 NOVO RECORDE!' : rec ? `Recorde: ${relogio(rec.t)} (onda ${rec.onda})` : '';
}
function mostrarFimApocalipse() {   // APOCALIPSE (apocalipse.js): o placar é quantos zumbis matou; recorde de cada personagem
  const { novo, antes } = recordeApocalipse();
  document.getElementById('tempoMorte').textContent = `Você aguentou ${relogio(cronometro)}`;
  document.getElementById('danoMorte').textContent = `💀 ${milhar(placar.mortes)} zumbis · 💥 Dano ${milhar(danoTotal())}`;
  const el = document.getElementById('recorde'); el.classList.toggle('novo', novo);
  el.textContent = novo ? '🏆 NOVO RECORDE!' : antes && !juntos.ativo ? `Recorde do ${NOMES[personagem]}: ${milhar(antes.mortes)} zumbis` : '';
}
function perderVida(n) {
  if (raf.morto) return;
  if (raf.invulneravel > 0 || bloqueouDano() || luccaTravado() || carlosTravado() || leoTravado() || rafaelTravado() || gigante() || raioVermelho() || geiser()) return;   // Lucca na finalização do especial: não leva dano (lucca.js)   // bloqueouDano: campo de força ligado (escudo.js)
  raf.vida -= n / ((passiva().vida || 1) * CFG.vidaExtra * fatorMelhoria('vida')); if (raf.vida > 0.01) return;   // +VIDA (melhorias.js)
  const volta = gastarSegundaVida();   // coração 2 (suprimentos.js): cai morto, depois levanta e continua
  if (!volta && juntos.ativo) return cair();   // multiplayer: cai e espera um amigo reanimar (juntos.js)
  raf.vida = 0; raf.veneno = 0; raf.morto = { t: 0, volta }; raf.soco = raf.apanha = raf.martelo = null; raf.guarda = 0; abrirMochila(false); if (!volta) { mostrarTempo(); perfil.perdidas++; salvarPerfil(); }
  tocarSom('gritomorte', 0.8);
}
// recomeçar depois de morrer: volta pro início com a vida cheia e os zumbis de volta; cercas como no começo (tempo e recorde justos); moedas e mochila ficam
const elMorte = document.getElementById('morte');
function recomecar() {
  zerarMelhorias(); zerarAmigos(); zerarHits();
  Object.assign(raf, { x: INICIO[0], y: INICIO[1], dir: 0, espelho: false, vida: CFG.vida, morto: null, veneno: 0, tonto: 0, estamina: CFG.estamina.max, cansado: false });
  if (raf.agachado) alternarAgachar();
  zerarPlacar(); cronometro = tremor = soltas.length = cabecas.length = acidos.length = pocas.length = kits.length = zumbis.length = pingos.length = manchas.length = fumacas.length = fumacasTiro.length = chumbos.length = bombas.length = estouros.length = itensChao.length = fila9.length = buracos.length = 0; Object.assign(estadoPoder, { onda: 0, mortes: 0, insta: 0, nuke: 0, dobro: 0, jaInsta: false, jaNuke: false, jaDobro: false, ultimoForte: '', ultimaForte: -9 }); restaurarMuros([]); barreiras = 0; restaurarTorres([]); metralhadoras = 0; torresGuardadas.length = 0; for (const b of BAR) b.feitas = Math.min(CFG.tabuasNoInicio, b.tabuas.length); for (const m of ZUMBIS_MAPA) m.morto = false; criarZumbis(); prepararOnda(1);
  reiniciarCeu(); continuarJogo(ZERO); zerarEspecial(); prepararLucca(); if (apocalipse()) zerarApocalipse();   // morreu: começa tudo de novo, sem as armas, itens e moedas que pegou (Carlos 09/12)
  quadro.iniciado = false; elMorte.classList.remove('aberto');
}
document.getElementById('deNovo').addEventListener('click', e => { e.currentTarget.blur(); if (juntos.ativo) { sairDosJuntos(); return location.reload(); } recomecar(); });   // multiplayer: volta pro menu
// zumbi acertou o Rafael: a pose de apanhar só aparece se ele estiver PARADO (sem andar, socar ou martelar) — Carlos 05/12
// celular vibra quando ele leva dano (Carlos 09/12): golpe comum 0,4 s; explosão ou chefão 1,5 s (iPhone não deixa site vibrar)
const vibrar = ms => { try { if (navigator.vibrate) navigator.vibrate(ms); } catch (e) {} };
function rafaelApanha(z, tira = 1 / CFG.golpesPraMorrer, forte = false) {   // tira = parte da vida cheia; forte = explosão ou golpe do chefão
  if (juntos.alvo && apanhaDoAmigo(z, tira, forte)) return;   // multiplayer: o zumbi pegou um amigo (juntos.js)
  if (luccaTravado() || carlosTravado() || leoTravado() || rafaelTravado() || gigante() || raioVermelho() || geiser()) return;   // Carlos 22/12 (noite): na finalização do especial ninguém atinge o Lucca (nem pose, nem veneno)
  if (raf.morto || bloqueouDano()) return;   // campo de força: nem sangra nem envenena
  vibrar(forte || ehChefe(z) ? 1500 : 400);
  sangrar(raf.x, raf.y, raf.x - z.x, raf.y - z.y); envenenar();   // pingos de sangue + veneno sempre (Carlos 07/12)
  perderVida(CFG.vida * tira / fatorMelhoria('defesa')); if (raf.morto) return virarPro(z);   // +DEFESA (melhorias.js): golpe de zumbi tira menos
  tocarSom('grito', 0.75);
  if (raf.andando || raf.soco || raf.martelo) return;
  raf.apanha = { t: 0 }; raf.guarda = 0; virarPro(z);
}
// ATORDOADO (Carlos 24/12): a cabeça do Magrelo acertou = TONTO.dura s sem andar nem atacar, de cabeça baixa (folha 'atordoado'), com estrelinhas girando em cima da cabeça
const TONTO = { dura: 3, raio: 0.42, gira: 4.5, estrelas: 3, estrela: 0.36 };   // m: raio da roda de estrelas e tamanho de cada uma
function atordoar(s) {
  if (raf.morto || raf.invulneravel > 0 || bloqueouDano() || luccaTravado() || carlosTravado() || leoTravado() || rafaelTravado() || gigante() || raioVermelho() || geiser()) return;
  raf.tonto = s; raf.soco = raf.martelo = raf.chute = raf.comendo = raf.apanha = null; raf.guarda = 0; leoVoa.carga = null; soltarMira();
}
function atualizarTonto(dt) { if (raf.tonto > 0) raf.tonto = raf.morto ? 0 : Math.max(0, raf.tonto - dt); }
let ESTRELA = null;   // estrelinha pronta (desenhada uma vez)
function desenharTonto() {
  if (!(raf.tonto > 0) || raf.morto) return;
  if (!ESTRELA) { ESTRELA = document.createElement('canvas'); ESTRELA.width = ESTRELA.height = 40; const g = ESTRELA.getContext('2d'); g.translate(20, 20); g.beginPath();
    for (let i = 0; i < 10; i++) { const a = -Math.PI / 2 + i * Math.PI / 5, r = i % 2 ? 7 : 17; g.lineTo(Math.cos(a) * r, Math.sin(a) * r); }
    g.closePath(); g.fillStyle = '#ffe14a'; g.fill(); g.lineWidth = 3; g.strokeStyle = '#7a4a00'; g.stroke(); }
  const alto = CFG.alturaRafael * (CFG.tamanho[personagem] || 1) + 0.05, [x, y] = telaDe(raf.x, raf.y, alto), px = -EZ[1], t = relogioEfe * TONTO.gira;
  const alfa = Math.min(1, raf.tonto / 0.4, (TONTO.dura - raf.tonto) / 0.15 + 0.2);
  ctx.save(); ctx.globalAlpha = 0.55 * alfa; ctx.strokeStyle = '#ffffff'; ctx.lineWidth = px * 0.05;   // o redemoinho
  ctx.beginPath(); for (let i = 0; i <= 40; i++) { const a = t * 0.8 + i * 0.25, r = TONTO.raio * px * (0.25 + i / 40 * 0.75); i ? ctx.lineTo(x + Math.cos(a) * r, y + Math.sin(a) * r * 0.38) : ctx.moveTo(x + Math.cos(a) * r, y + Math.sin(a) * r * 0.38); } ctx.stroke();
  for (let i = 0; i < TONTO.estrelas; i++) {
    const a = t + i * 6.283 / TONTO.estrelas, frente = Math.sin(a), s = px * TONTO.estrela * (0.8 + 0.25 * frente);
    ctx.globalAlpha = alfa * (0.75 + 0.25 * frente); ctx.drawImage(ESTRELA, x + Math.cos(a) * TONTO.raio * px - s / 2, y + frente * TONTO.raio * px * 0.38 - s / 2, s, s);
  }
  ctx.restore();
}
// pra onde o Rafael está virado, no mundo (vetor de 1 m)
function frenteDoRafael() {
  const s8 = OITO.findIndex(([l, e]) => l === raf.dir && e === raf.espelho), ang = s8 * Math.PI / 4;
  const [fx, fy] = mundoDaDirecaoTela(Math.cos(ang), Math.sin(ang)), fd = Math.hypot(fx, fy); return [fx / fd, fy / fd];
}
function virarPro(z) { if (z) [raf.dir, raf.espelho] = direcaoDoMundo(z.x - raf.x, z.y - raf.y); }
btAgachar.addEventListener('pointerdown', e => { e.preventDefault(); alternarAgachar(); });
btAtacar.addEventListener('pointerdown', e => { e.preventDefault(); segurando = true; atacar(); });
for (const ev of ['pointerup', 'pointercancel', 'pointerleave']) btAtacar.addEventListener(ev, () => { segurando = false; soltarMira(); });   // granada: soltou o botão, joga
function lerEntrada() {
  if (raf.morto || raf.comendo) return { x: 0, y: 0, correr: false };   // comendo: parado
  let x = 0, y = 0;
  if (teclas.has('KeyA') || teclas.has('ArrowLeft')) x -= 1;
  if (teclas.has('KeyD') || teclas.has('ArrowRight')) x += 1;
  if (teclas.has('KeyW') || teclas.has('ArrowUp')) y -= 1;
  if (teclas.has('KeyS') || teclas.has('ArrowDown')) y += 1;
  if (x || y) { const d = Math.hypot(x, y); return { x: x / d, y: y / d, correr: teclas.has('ShiftLeft') || teclas.has('ShiftRight') || correrFixo }; }
  const m = Math.hypot(joy.dx, joy.dy);
  if (m < 0.18) return { x: 0, y: 0, correr: false };
  return { x: joy.dx, y: joy.dy, correr: correrFixo };
}

// ---------- câmera e tamanho ----------
let W = 0, H = 0, dpr = 1, zoom = 1; const cam = { x: 0, y: 0 };
// MODO LEVE automático (Carlos 02/01: "ainda está travando muito"): se o celular engasga, desenha a tela com menos nitidez e filtro simples; quando alivia, volta ao normal.
// Cada degrau: [nitidez máxima (pixels do aparelho por pixel da tela), filtro das imagens]. Os desenhos continuam os mesmos, só a tela é que muda.
const LEVE = { degraus: [[2, 'high'], [2, 'low'], [1.5, 'low'], [1, 'low']], lento: 22, rapido: 13, subir: 1.5, descer: 10 };   // ms por quadro (médio); s seguidos pra subir / descer um degrau
let nivelLeve = 0, msMedio = 16, tempoLento = 0, tempoRapido = 0, esperaDescer = LEVE.descer, filtro = 'high', verQuadros = false;
function medirLeve(ms, rodando) {
  if (!rodando || ms > 250) return;   // pausado ou aba escondida: não conta
  msMedio += (ms - msMedio) * 0.05;
  tempoLento = msMedio > LEVE.lento ? tempoLento + ms / 1000 : 0;
  tempoRapido = msMedio < LEVE.rapido ? tempoRapido + ms / 1000 : 0;
  if (tempoLento > LEVE.subir && nivelLeve < LEVE.degraus.length - 1) mudarLeve(1);
  else if (tempoRapido > esperaDescer && nivelLeve > 0) mudarLeve(-1);
}
function mudarLeve(d) {
  if (d > 0 && tempoRapido === 0 && nivelLeve > 0 && mudarLeve.desceu) esperaDescer = Math.min(120, esperaDescer * 2);   // desceu e engasgou de novo: espera mais pra tentar descer
  mudarLeve.desceu = d < 0; nivelLeve += d; tempoLento = tempoRapido = 0; msMedio = 16; redimensionar();
}
function redimensionar() {
  const [nitidez, f] = LEVE.degraus[nivelLeve]; filtro = f;
  dpr = Math.min(devicePixelRatio || 1, nitidez);
  W = Math.round(innerWidth * dpr); H = Math.round(innerHeight * dpr);
  tela.width = W; tela.height = H;
  zoom = Math.max(W, H) / (CFG.metrosNaTela * (1 + (window.ajusteCamera || 0) / 100) * C.px_por_metro);   // ajusteCamera: -25 (perto) a +25 (longe), menu.js
  ctx.imageSmoothingEnabled = true; ctx.imageSmoothingQuality = filtro;
}

// ---------- quem fica na frente ----------
function dentroCoberturaPosto(p = raf) { return p.x > -1.5 && p.x < 19 && p.y > 44 && p.y < 67; }
function dentroCoberturaGP(p = raf) { return p.x > 2.0 && p.x < GP_LOJA + 0.5 && p.y > 0 && p.y < 37; }
function rafaelAtras(o, p = raf) {   // o objeto esconde o Rafael (ou o zumbi p), olhando da câmera?
  let cx = o.caixa, px = p.x, py = p.y;
  if (o.grupo === 'gp') { if (dentroCoberturaGP(p)) return false; cx = [0, 52, 0, 37]; }
  if (o.grupo === 'posto') cx = [-2, 34, 39.5, 78];   // atrás de qualquer parte do posto: ele fica transparente
  if (cx) { const [x0, x1, y0, y1] = cx; if (o.loja && px > x0 && px < x1 && py > y0 && py < y1) return true; return (px > x1 && py <= y1) || (py < y0 && px >= x0); }
  if (o.ponto) return (py - px) < (o.ponto[1] - o.ponto[0]);
  return false;
}
const sobrepoe = (o, r) => o.x < r[0] + r[2] && o.x + o.w > r[0] && o.y < r[1] + r[3] && o.y + o.h > r[1];

// ---------- laço ----------
let tAnt = 0, fpsN = 0, fpsT = 0, fps = 0;
function quadro(t) {
  requestAnimationFrame(quadro);
  const ms = t - tAnt; let dt = Math.max(0, Math.min(0.05, ms / 1000 || 0)); tAnt = t;
  medirLeve(ms, jogando && !pausado() && !raf.morto);   // modo leve automático
  fpsN++; fpsT += dt; if (fpsT >= 0.5) { fps = Math.round(fpsN / fpsT); fpsN = 0; fpsT = 0; }
  if (cenaChefao > 0) { cenaChefao -= dt; dt = 0; }   // letreiro do chefão na tela: o jogo espera
  if (pausado()) dt = 0; else salvarSozinho(dt);      // pausa e progresso salvo: salvar.js

  // movimento
  const e = lerEntrada(), m = Math.min(1, Math.hypot(e.x, e.y));
  // martelar: segurando o ataque perto de uma cerca que falta tábua (3 marteladas = 1 tábua = moedas)
  const cerca = barricadaPerto(), falta = cerca && cerca.feitas < cerca.tabuas.length, muroC = !falta && muroPraConsertar();   // barricada quebrada (barricada.js)
  atualizarIconeAtaque(falta || !!muroC);
  for (const b of BAR) if (b.novo > 0) b.novo = Math.max(0, b.novo - dt * 3);
  if ((falta || muroC) && !raf.morto && (segurando || teclas.has('Space')) && !raf.soco) {
    const alvo = falta ? cerca : muroC;
    if (!raf.martelo || raf.martelo.b !== alvo) raf.martelo = { b: alvo, t: 0, batidas: 0, conserto: 0 };
    const M = raf.martelo, T = CFG.martelada, antes = M.t % T; M.t += dt;
    if (antes < T * 0.4 && M.t % T >= T * 0.4 || dt >= T) {   // bateu: 3º quadro, martelo na tábua
      tocarSom('martelo', 0.8);
      fazerBarulho(raf.x, raf.y, ZCFG.barulho.martelada);
      if (falta && ++M.batidas % 3 === 0) {
        cerca.feitas++; cerca.novo = 0.5; avisarCerca(cerca); moedas += CFG.moedasPorTabua; elMoedas.textContent = moedas;
        popups.push({ x: raf.x, y: raf.y, txt: '+' + CFG.moedasPorTabua, t: 0 });
      }
    }
    if (muroC && (M.conserto += dt) >= BARREIRA.conserto) { M.conserto = 0; consertarMuro(muroC); }   // barricada: uma etapa a cada BARREIRA.conserto s
  } else raf.martelo = null;
  if (raf.martelo && m > 0.6) raf.martelo = null;          // empurrou o direcional com força: larga o martelo
  atualizarBau(dt); atualizarCeu(dt); atualizarFogo(dt, segurando || teclas.has('Space'));   // lança-chamas (lancachamas.js)
  if (raf.fimRajada != null && (raf.soco || raf.morto || (raf.fimRajada += dt) >= 1.5)) raf.fimRajada = null;   // fim da rajada: 6 poses em 1,5 s; atacar corta
  raf.andando = m > 0 && raf.fimRajada == null && !(raf.tonto > 0) && !luccaTravado() && !carlosTravado() && !leoTravado() && !rafaelTravado() && !gigGolpeando() && (!raf.soco || raf.soco.giro || raf.soco.anda) && !raf.martelo && !raf.chute && !mira;   // socando/martelando/chutando/mirando a granada: fica plantado
  atualizarMira(m > 0 ? e.x : 0, m > 0 ? e.y : 0); atualizarObra();
  if (raf.soco && raf.soco.alvo) virarPro(raf.soco.alvo);     // mirando um zumbi: continua de frente pra ele
  else if (raf.soco && m > 0) escolherDirecao(e.x, e.y);     // sem alvo: vira pra onde o jogador aponta
  if (raf.andando) raf.guarda = 0;                           // andou/correu: sai da posição de luta
  if (raf.andando) {
    let [wx, wy] = mundoDaDirecaoTela(e.x, e.y); const d = Math.hypot(wx, wy); wx /= d; wy /= d;
    if (e.correr && raf.agachado && !raf.cansado) alternarAgachar();          // mandou correr: levanta
    const corre = e.correr && !raf.cansado && !raf.agachado;
    const v = ((sobrecarga() || raioVermelho()) && !raf.agachado ? CFG.correr * PASSIVAS.carlos.corrida   // Carlos 22/12 (noite): no especial o Lucca vai sempre na velocidade do Carlos correndo
    : furia() && corre && !raf.agachado ? CFG.correr * PASSIVAS.carlos.corrida * ESP_CFG.leo.corre / ESP_CFG.leo.vel   // Carlos 23/12: o Léo correndo na fúria = o Carlos correndo normal (o / vel desfaz o x vel do fim)
    : (corre ? CFG.correr * (passiva().corrida || 1) : raf.agachado ? CFG.agachado : CFG.andar * (passiva().andar || 1))) * Math.max(0.45, m) * (esp.ativo && esp.ativo.quem === 'rafael' ? ESP_CFG.rafael.vel : furia() ? ESP_CFG.leo.vel : 1) * (gigante() ? GIGANTE.vel : 1);   // Tornado e Fúria (especial.js): mais rápido; gigante do Léo (leo-gigante.js) mais um pouco
    const ax = raf.x, ay = raf.y;
    const vm = v * fatorMelhoria('vel'); raf.x += wx * vm * dt; raf.y += wy * vm * dt; resolver(raf); empurrarRafael();   // +VELOCIDADE (melhorias.js)
    const andou = Math.hypot(raf.x - ax, raf.y - ay);
    escolherDirecao(e.x, e.y);
    raf.correndo = corre && !!FOL.correndo;
    const passo = raf.correndo ? CFG.passoCorrida : raf.agachado ? CFG.passoAgachado : CFG.passo;
    raf.dist += andou; raf.quadro = raf.passoQ = 1 + (Math.floor(raf.dist / passo) % 4);   // passoQ: o passo, mesmo se o tiro trocar o quadro (Lucca andando atirando)
    if (andou < v * dt * 0.15) raf.quadro = 0;   // empurrando parede: fica parado
  } else raf.quadro = 0;
  if (!raf.andando || raf.quadro === 0) raf.correndo = false;
  // barulho: correr e andar normal fazem; andar devagar (direcional pouco empurrado) e agachado não
  const B = ZCFG.barulho;
  raf.barulho = !raf.andando || raf.quadro === 0 ? 0 : raf.correndo ? B.correr : raf.agachado || m < ZCFG.devagar ? 0 : B.andar;
  fazerBarulho(raf.x, raf.y, raf.barulho * (passiva().barulho || 1));
  if (jogando && (!raf.morto || juntos.ativo)) { chegarZumbis(dt); trancarLojas(); mostrarCompra(); atualizarEscudo(dt); if (onda.comecou || onda.n > 1) cronometro += dt; mostrarOnda(); }
  atualizarZumbis(dt); atualizarChao(dt); atualizarEspecial(dt); atualizarAmigos(dt); atualizarHits(dt); relogioDaMelhoria(dt); atualizarLucca(dt); atualizarFimCarlos(dt); atualizarCarlosGolpes(dt); atualizarComboMortes(dt); atualizarSemtex(dt); atualizarMisseis(dt); atualizarGigante(dt); atualizarRaioVermelho(dt); atualizarGeiser(dt); atualizarSerra(dt); atualizarTerremoto(dt); atualizarStrike(dt); atualizarVoadora(dt); atualizarTonto(dt); atualizarQueimando(dt); atualizarOndasChefe(dt); contarDanoDoQuadro(); atualizarJuntos(dt); empurrarRafael(); atualizarEfeitos(dt); atualizarGranadas(dt); atualizarMuros(dt); atualizarTorres(dt);
  // estamina: correr gasta; parado volta; andando volta um pouco mais rápido (Carlos 09/12); agachado, mais ainda
  const ES = CFG.estamina;
  raf.estamina += (raf.correndo ? -ES.gastoCorrendo * (passiva().cansaco || 1) / (furia() ? ESP_CFG.leo.resiste : 1) : raf.agachado ? ES.voltaAgachado : raf.andando ? ES.voltaAndando : ES.volta) * dt;
  raf.estamina = Math.max(0, Math.min(ES.max, raf.estamina));
  if (raf.estamina <= 0) raf.cansado = true; else if (raf.estamina >= ES.minimoPraCorrer) raf.cansado = false;
  // qual folha
  const comArma = p => { for (const v of raf.naMao ? [raf.naMao, armaNaMao().como] : []) if (v && FOL[`${p}-${v}`]) return `${p}-${v}`; return p; };   // folha segurando a arma, se já chegou (taco: a do cano até a dele chegar)
  let f = comArma('andando');
  if (raf.correndo) f = comArma('correndo');   // Carlos 14/12: correndo com a 12 (folha própria; as outras armas ainda correm sem ela)
  else if (raf.agachado) f = comArma('agachado');
  if (!FOL[f]) f = 'andando';
  // soco: guarda -> soco (direita ou esquerda) -> recolhe; depois fica CFG.guarda s em posição de luta se parado
  if (raf.soco && raf.soco.indo) investir(dt);
  if (raf.soco && raf.soco.indo) raf.quadro = raf.soco.corre ? 1 + Math.floor(raf.dist / (raf.agachado ? CFG.passoAgachado : CFG.passoCorrida)) % 4 : 0;
  else if (raf.soco) {
    const antesSoco = raf.soco.t; raf.soco.t += dt * ataqueZumbi() * (furia() ? ESP_CFG.leo.ritmo : 1) * ritmoDoPersonagem(raf.soco.arma) * fatorMelhoria('ritmo'); const T = raf.soco.arma.tempo;   // Carlos 15/12: golpe/tiro/arremesso acelera junto com o ataque dos zumbis da onda (andar não)
    if (raf.soco.granada) soltarGranada(antesSoco, raf.soco.t, T);   // granada sai da mão (granada.js)
    else if (!raf.soco.arma.tiro && antesSoco < T * 0.5 && raf.soco.t >= T * 0.5) {   // braço esticado: acertou zumbi na frente?
      const [fx, fy] = frenteDoRafael(); if (raf.soco.arma.aoGolpe) raf.soco.arma.aoGolpe(raf.soco.alvo); else golpearZumbis(fx, fy, raf.soco.alvo, raf.soco.arma);   // aoGolpe: choque e soco laser do Lucca (lucca.js)
    }
    if (raf.soco.t >= T) { const q = raf.soco.quebra, S0 = raf.soco; raf.soco = null; if (S0.granada) fimDoArremesso(S0); raf.guarda = CFG.guarda; if (q) quebrarArma(q); }   // último golpe da arma: quebra no fim
    else raf.quadro = raf.soco.granada || raf.soco.arma.arremesso ? quadroDoArremesso(raf.soco.t / T) : raf.soco.arma.tiro ? (raf.soco.arma.coice ? 0 : quadroDoTiro(raf.soco.t / T)) : 1 + raf.soco.mao * 2 + (raf.soco.t > T * 0.5 ? 1 : 0);
  } else if (raf.guarda > 0 && !raf.andando) { raf.guarda -= dt; raf.quadro = armaNaMao().coice ? 0 : armaNaMao().tiro ? QTIRO.mira : mira ? 1 : 0; }
  if (!raf.soco && (segurando || teclas.has('Space')) && armaNaMao().tiro && !armaNaMao().leque && !falta) atacar();   // segurando o botão com a pistola: vai atirando
  if ((raf.soco || raf.guarda > 0) && !raf.andando) {
    const fs = raf.soco && raf.soco.indo && raf.soco.corre ? (raf.agachado ? 'agachado' : 'correndo') : (raf.agachado ? armaNaMao().folhaAgachado || armaNaMao().folha + '-agachado' : raf.soco && raf.soco.arma.pose ? raf.soco.arma.pose : armaNaMao().folha);
    const fc = armaNaMao().como && fs.replace(raf.naMao, armaNaMao().como);   // taco: golpe com a pose do cano até a dele chegar
    if (FOL[fs]) f = fs; else if (fc && FOL[fc]) f = fc;
  }
  if (raf.apanha) raf.comendo = null;                       // levou pancada: para de comer
  if (raf.comendo) { atualizarComer(dt); if (raf.comendo && FOL.comendo) { f = 'comendo'; raf.guarda = 0; raf.quadro = QUADROS_COMER[Math.min(2, Math.floor(raf.comendo.t / ARMAS.sanduiche.tempoPose))]; } }
  if (raf.apanha && (raf.andando || raf.soco || raf.martelo)) raf.apanha = null;   // mexeu: sai da pose
  if (raf.apanha) {
    raf.apanha.t += dt; const fa = raf.agachado ? 'apanhando-agachado' : 'apanhando';
    if (raf.apanha.t >= CFG.tempoApanha) { raf.apanha = null; raf.guarda = CFG.guarda; }
    else if (FOL[fa]) { f = fa; raf.quadro = Math.min(4, Math.floor(raf.apanha.t / CFG.tempoApanha * 5)); }
  }
  if (raf.martelo && FOL.martelando) {
    f = 'martelando'; raf.guarda = 0; raf.quadro = Math.floor(raf.martelo.t / CFG.martelada * 5) % 5;
  }
  if (raf.chute) {   // chutando a caixa (com o cano na mão: folha própria, que tem os lados esquerdos desenhados)
    const fc = comArma('chutando');
    if (FOL[fc]) { f = fc; raf.quadro = Math.min(4, Math.floor(raf.chute.t / BAU.chute * 5)); }
  }
  if (raf.morto) {
    const M = raf.morto, sobe = M.volta ? (M.t - CFG.tempoMorre - VOLTA.caido) / VOLTA.levanta : -1;   // segunda vida: a morte ao contrário = levantando
    M.t += dt; f = 'morrendo'; raf.quadro = sobe > 0 ? Math.max(0, 4 - Math.floor(sobe * 5)) : Math.min(4, Math.floor(M.t / CFG.tempoMorre * 5));
    if (sobe >= 1) levantarDaMorte();
    else if (!M.volta && !M.caido && M.t > CFG.tempoMorre + 1) elMorte.classList.add('aberto');   // caído no multiplayer: fica no chão (juntos.js)
  }
  const giro = esp.ativo && esp.ativo.quem === 'rafael' && esp.ativo.gira && FOL['girando-cano'];   // especial do Rafael (especial.js): as 8 poses girando, trocando bem rápido
  if (giro) { f = 'girando-cano'; raf.quadro = (8 - Math.floor(esp.ativo.g / (ESP_CFG.rafael.volta / 8)) % 8) % 8; }   // de trás pra frente na folha = sentido horário na tela
  const duas = esp.ativo && esp.ativo.quem === 'carlos' && FOL['duas-pistolas'];   // rajada do Carlos: duas pistolas, um tiro de cada mão (coluna = a mão que atira)
  if (duas) {   // parado: a pose das duas pistolas; andando: as pernas andam (Carlos 18/12); o fogo (folha -fogo) só logo depois de cada tiro, na mão que atirou
    const anda = raf.andando && FOL['duas-pistolas-andando'], mao = esp.ativo.mao2 ? 1 : 0;
    f = anda ? 'duas-pistolas-andando' : 'duas-pistolas'; raf.quadro = anda ? Math.floor(raf.dist / 0.45) % 4 : mao;
    raf.fogoDuas = FOL['duas-pistolas-fogo'] && esp.ativo.t - (esp.ativo.tiroT ?? -9) < ESP_CFG.carlos.fogo.dura ? mao : null;
  } else raf.fogoDuas = null;
  if ((sobrecarga() || raioVermelho() && rv.ativo.liga) && raf.andando && !raf.agachado && FOL['andando-laser']) { f = 'andando-laser'; raf.quadro = raf.passoQ || 1; }   // Carlos 22/12: no especial o Lucca ANDA atirando (braço esticado, as pernas andam; o propulsor gira até o zumbi)
  if (raf.fimRajada != null && FOL['fim-rajada']) { f = 'fim-rajada'; raf.quadro = Math.min(5, Math.floor(raf.fimRajada / 0.25)); }
  if (luccaTravado() && FOL.finalizacao) { f = 'finalizacao'; raf.quadro = quadroDaFinalizacao(lucca.fim.t); }   // Carlos 22/12: finalização da sobrecarga (lucca.js): punho erguido, pulo, soco no chão
  if (raf.tonto > 0 && FOL.atordoado && !raf.morto) { f = 'atordoado'; raf.apanha = null; const t = TONTO.dura - raf.tonto; raf.quadro = t < 0.35 ? 0 : 1 + Math.floor((t - 0.35) / 0.4) % 4; }   // cabeça baixa, balançando (Carlos 24/12)
  const pc = poseDoGigante() || poseDoGeiser() || poseDosMisseis() || poseDoFimCarlos() || poseDoFimRafael() || poseDoStrike() || poseDaVoadora(); if (pc && FOL[pc[0]]) { [f, raf.quadro] = pc; }   // finalização do Léo (leo.js): levanta e joga o zumbi ou o concreto   // finalização do Carlos (carlos.js): arremesso do boneco, depois mira e tiro no barril
  raf.folha = f;
  if (giro) { raf.linha = 0; raf.espelhar = false; }
  else if (duas) { raf.linha = raf.dir; raf.espelhar = raf.espelho; }
  else if (f === 'finalizacao') { raf.linha = 0; raf.espelhar = false; }
  else if (f.startsWith('strike')) { raf.linha = Math.floor(raf.quadro / 10); raf.quadro %= 10; raf.espelhar = leoFim.ativo.espelho; }   // 30 quadros em 3 linhas de 10 (leo.js); jogando pra esquerda da tela, espelhado   // uma linha só, sempre de frente
  else if (f === 'fim-rajada') { raf.linha = 0; raf.espelhar = raf.espelho; }   // as duas mãos iguais: o lado esquerdo é o espelho
  else if (f === 'martelando') { raf.linha = raf.martelo.b.linha; raf.espelhar = false; }
  else if (raf.espelho && FOL[f + '-esq']) {      // com arma: lado esquerdo desenhado de verdade (espelhar trocaria a mão)
    f += '-esq'; raf.linha = raf.dir - 1; raf.espelhar = false;
  }
  else { raf.linha = raf.dir; raf.espelhar = raf.espelho; }
  if (FOL[f].spr.linhas === 1) raf.linha = 0;   // folha de uma linha só (especial 2 do Carlos e do Léo): sempre a linha 0, espelhada pro lado esquerdo
  SPR = FOL[f].spr; imgRafael = FOL[f].img; raf.folhaReal = f;   // folhaReal: os amigos desenham a mesma (juntos.js)

  atualizarSons(dt, m);

  // câmera segue o Rafael (suave), sem sair do mapa
  const [fcx, fcy] = frenteDoRafael(), kc = coiceAgora(), [px, py] = telaDe(raf.x - fcx * kc, raf.y - fcy * kc);   // coice da calibre 12 empurra o corpo pra trás (armas.js)
  const cv = chefeNaCotovelada(), foco = cv ? { x: (raf.x + cv.x) / 2, y: (raf.y + cv.y) / 2 } : focoDaCamera(), [qx, qy] = foco ? telaDe(foco.x, foco.y) : [px, py], alvoX = qx, alvoY = qy - 25;   // cotovelada do chefão (arena.js): mostra os dois   // fora (multiplayer): mostra um amigo
  const k = 1 - Math.exp(-dt * 8); cam.x += (alvoX - cam.x) * k; cam.y += (alvoY - cam.y) * k;
  if (!quadro.iniciado) { cam.x = alvoX; cam.y = alvoY; quadro.iniciado = true; }
  const mw = W / zoom / 2, mh = H / zoom / 2;
  cam.x = Math.max(mw, Math.min(C.tamanho[0] - mw, cam.x)); cam.y = Math.max(mh, Math.min(C.tamanho[1] - mh, cam.y));

  desenhar(px, py); desenharJuntos(); desenharMapa(dt);
  info.textContent = `${fps} fps · ${raf.x.toFixed(1)}, ${raf.y.toFixed(1)}`;   // escondido (Carlos 09/12: sem fps na tela); o teste do Bruno lê daqui
  elVida.style.width = (100 * raf.vida / CFG.vida) + '%'; elVida.parentNode.classList.toggle('veneno', raf.veneno > 0);
  barra.style.width = (100 * raf.estamina / CFG.estamina.max) + '%'; barra.classList.toggle('cansado', raf.cansado);
}

// golpes mais rápidos de um personagem: Léo (Carlos 29/12) só os socos, 15% (arma, chute e voadora não); Rafael (Carlos 01/01) todo golpe de perto, 15% (tiro não)
const RITMO_DE = { leo: a => a.nome === 'soco' ? 1.15 : 1, rafael: a => a.tiro ? 1 : 1.15 };
const ritmoDoPersonagem = a => RITMO_DE[personagem] ? RITMO_DE[personagem](a) : 1;
const areaNaTela = (m = 0) => { const a = m * C.px_por_metro, w = W / zoom / 2, h = H / zoom / 2; return [cam.x - w - a, cam.y - h - a, cam.x + w + a, cam.y + h + a]; };   // pedaço do mundo que aparece (m = folga em metros)
function desenhar(px, py) {
  ctx.setTransform(1, 0, 0, 1, 0, 0); ctx.fillStyle = '#1a1c1e'; ctx.fillRect(0, 0, W, H);
  const treme = () => tremor * (Math.random() - 0.5) * 0.35 * C.px_por_metro * zoom;   // explosão perto
  const ox = Math.round(W / 2 - cam.x * zoom + treme()), oy = Math.round(H / 2 - cam.y * zoom + treme());
  ctx.setTransform(zoom, 0, 0, zoom, ox, oy);
  const [vx0, vy0, vx1, vy1] = areaNaTela();
  // chão
  const B = C.bloco, [nx, ny] = C.blocos;
  for (let j = Math.max(0, Math.floor(vy0 / B)); j <= Math.min(ny - 1, Math.floor(vy1 / B)); j++)
    for (let i = Math.max(0, Math.floor(vx0 / B)); i <= Math.min(nx - 1, Math.floor(vx1 / B)); i++) {
      const im = imgsChao[j * nx + i]; if (im) ctx.drawImage(im, i * B, j * B, im.width + 0.6, im.height + 0.6);
    }
  desenharManchas(); desenharPocasSangue(); desenharTerremoto(); desenharMisseisChao(); desenharGiganteChao(); desenharPedacosNoChao(); desenharGeiserChao(); desenharPocas(); desenharBuracos(); desenharMarcasCarlos(); desenharBuracosLeo(); desenharCargaVoadora(); desenharArena();   // sangue no chão; buracos dos zumbis do chão (chao.js); arena do chefão (arena.js)
  desenharGranadasNoChao();   // granada no chão e o círculo do raio piscando (granada.js)
  desenharFunil();            // calibre 12: funil da mira no chão (armas.js)
  desenharGarras();    // meia-lua da garra do chefão
  // Rafael: retângulo na tela
  const k = CFG.alturaRafael * (CFG.tamanho[personagem] || 1) * -EZ[1] / SPR_ANDA.altura_parado * ((raf.folha || '').startsWith('correndo') && !gigante() ? CFG.escalaCorrida : 1) * escalaGigante();   // gigante do Léo (leo-gigante.js): até 3x
  const fw = SPR.quadro[0], fh = SPR.quadro[1];
  const rr = [px - SPR.pe[0] * k, py - SPR.pe[1] * k - (raf.sobe || 0) * C.px_por_metro, fw * k, fh * k];   // sobe: o Lucca no ar na finalização (a sombra fica no chão)
  // em que ponto da lista ele entra: antes da 1ª peça que o esconde
  let pos = C.objetos.length;
  const dentro = lojaDe(raf), noComodo = lojaPronta(dentro) ? dentro : null;   // dentro de loja (lojas.js): telhado some, paredes da frente a 15%
  const perto = barricadaPerto(); let atrasCerca = false; const tampa = new Set();   // prédios que tampam o Rafael ficam transparentes
  for (let i = 0; i < C.objetos.length; i++) {
    const o = C.objetos[i]; if (!sobrepoe(o, rr) || !rafaelAtras(o)) continue;
    if (pos === C.objetos.length) pos = i;
    if (o.caixa || o.grupo) tampa.add(o.grupo || i);
  }
  if (noComodo) { pos = noComodo.idx; tampa.delete(noComodo.idx); }
  // zumbis: cada um entra na lista antes da 1ª peça que o esconde; no mesmo ponto, quem está mais pra trás vem primeiro
  const kz = CFG.alturaRafael * -EZ[1] / SPR_ANDA.altura_parado, figs = [{ raf: true, r: rr, pos, chave: raf.y - raf.x }];
  for (const z of zumbis) {
    const f = figuraZumbi(z); if (!f) continue;
    const [zx, zy] = telaDe(z.x, z.y), q = f.spr.quadro, ke = kz * (f.escala || 1);
    const r = [zx - f.spr.pe[0] * ke, zy - f.spr.pe[1] * ke, q[0] * ke, q[1] * ke];
    if (r[0] > vx1 || r[1] > vy1 || r[0] + r[2] < vx0 || r[1] + r[3] < vy0) continue;
    let zp = C.objetos.length;
    for (let i = 0; i < C.objetos.length; i++) { const o = C.objetos[i]; if (sobrepoe(o, r) && rafaelAtras(o, z)) { zp = i; break; } }
    const zDentro = noComodo && lojaDe(z) === noComodo; if (zDentro) zp = noComodo.idx;
    figs.push({ f, r, pos: zp, dentro: zDentro, chave: z.estado === 'morto' && z.t >= (z.queimado ? LANCA.morte.tempos[0] : ZCFG.tempoMorre) ? -1e9 : z.y - z.x, deitado: z.estado === 'morto' || deitado(z) });
  }
  for (const f of [...figurasDosOutros(), ...figurasDosAmigos()]) {   // multiplayer: os amigos (juntos.js), como os zumbis; e a ajuda dos amigos (amigos.js)
    const [zx, zy] = telaDe(f.x, f.y), q = f.spr.quadro, ke = kz * f.escala, r = [zx - f.spr.pe[0] * ke, zy - f.spr.pe[1] * ke, q[0] * ke, q[1] * ke];
    if (r[0] > vx1 || r[1] > vy1 || r[0] + r[2] < vx0 || r[1] + r[3] < vy0) continue;
    let zp = C.objetos.length; for (let i = 0; i < C.objetos.length; i++) { const o = C.objetos[i]; if (sobrepoe(o, r) && rafaelAtras(o, f)) { zp = i; break; } }
    figs.push({ f, r, pos: zp, chave: f.y - f.x, deitado: f.deitado });
  }
  for (const s of [...soltas, ...cabecas, ...acidos, ...kits, ...balasSoltas, ...baus.filter(b => !b.queda && (!b.loja || (noComodo && noComodo.nome === b.loja))), ...quebradas]) {   // tábua jogada fora, cabeça do Magrelo, ácido do chefão, caixa de vida e caixa achada: entra na fila de desenho como uma figura
    const [x, y] = telaDe(s.x, s.y, s.z), r = [x - 30, y - 15, 60, 30]; let sp = C.objetos.length;
    for (let i = 0; i < C.objetos.length; i++) { const o = C.objetos[i]; if (sobrepoe(o, r) && rafaelAtras(o, s)) { sp = i; break; } }
    figs.push({ solta: s, f: s, r, pos: s.loja ? noComodo.idx : sp, dentro: !!s.loja, chave: s.chao || s.quebrada ? -1e8 : s.y - s.x });   // no chão: embaixo de quem pisa
  }
  for (const m of [...muros, ...caindoMuros]) {   // barricadas colocadas (barricada.js): quem está do lado da câmera passa por cima
    const [x, y] = telaDe(m.x, m.y), r = [x - 40, y - 45, 80, 50]; let sp = C.objetos.length;
    for (let i = 0; i < C.objetos.length; i++) { const o = C.objetos[i]; if (sobrepoe(o, r) && rafaelAtras(o, m)) { sp = i; break; } }
    const cm = chaveDoMuro(m); figs.push({ muro: m, f: m, r, pos: sp, chave: cm });
    for (const g of figs) { if (g.muro || !g.f && !g.raf) continue; const p = g.raf ? raf : g.f; if (Math.hypot(p.x - m.x, p.y - m.y) > BARREIRA.comp / 2 + 1) continue; g.chave = frenteDoMuro(m, p) ? Math.max(g.chave, cm + 1e-3) : Math.min(g.chave, cm - 1e-3); }
  }
  for (const t of [...torres, ...caindoTorres]) {   // metralhadoras (metralhadora.js) e destroços: como os baús
    const [x, y] = telaDe(t.x, t.y), r = [x - 30, y - 50, 60, 55]; let sp = C.objetos.length;
    for (let i = 0; i < C.objetos.length; i++) { const o = C.objetos[i]; if (sobrepoe(o, r) && rafaelAtras(o, t)) { sp = i; break; } }
    figs.push({ torre: t, f: t, r, pos: sp, chave: chaveDaTorre(t) });
  }
  { const A = carlosFim.ativo, I = A && A.isca; if (I && !A.explodiu) {   // o boneco com o barril do Carlos (carlos.js), na sua profundidade
    const [x, y] = telaDe(I.x, I.y, I.z), r = [x - 30, y - 70, 60, 75]; let sp = C.objetos.length;
    for (let i = 0; i < C.objetos.length; i++) { const o = C.objetos[i]; if (sobrepoe(o, r) && rafaelAtras(o, I)) { sp = i; break; } }
    figs.push({ isca: I, f: I, r, pos: sp, chave: I.y - I.x }); } }
  for (const V of leoFim.voando) {   // o zumbi ou o concreto que o Léo jogou (leo.js)
    const [x, y] = telaDe(V.x, V.y, V.h), r = [x - 50, y - 50, 100, 100]; let sp = C.objetos.length;
    for (let i = 0; i < C.objetos.length; i++) { const o = C.objetos[i]; if (sobrepoe(o, r) && rafaelAtras(o, V)) { sp = i; break; } }
    figs.push({ voaLeo: V, f: V, r, pos: sp, chave: V.y - V.x }); }
  for (const p of [...pedacosDoFogo(), ...pedacosDosAmigos()]) {   // jato do lança-chamas em pedaços, cada um na sua profundidade (lancachamas.js)
    let sp = C.objetos.length; for (let i = 0; i < C.objetos.length; i++) { const o = C.objetos[i]; if (sobrepoe(o, p.r) && rafaelAtras(o, p)) { sp = i; break; } }
    figs.push({ fogo: p, f: p, r: p.r, pos: noComodo ? noComodo.idx : sp, dentro: !!noComodo, chave: p.y - p.x });
  }
  if (noComodo) figs.push(...figurasDaLoja(noComodo, noComodo.idx));
  figs.sort((a, b) => a.chave - b.chave);
  // figura de trás que encosta numa da frente não pode entrar depois dela na lista (ex.: zumbi atrás de uma palmeira e o Rafael logo atrás do zumbi)
  const objEntre = (r, a, b) => { for (let i = a; i < b; i++) if (sobrepoe(C.objetos[i], r)) return true; return false; };
  const encosta = (a, b) => a[0] < b[0] + b[2] && a[0] + a[2] > b[0] && a[1] < b[1] + b[3] && a[1] + a[3] > b[1];
  for (let j = 1; j < figs.length; j++) for (let i = 0; i < j; i++) {
    const A = figs[i], Bf = figs[j];
    if (A.pos > Bf.pos && encosta(A.r, Bf.r) && !objEntre(A.r, Bf.pos, A.pos)) A.pos = Bf.pos;
  }
  if (noComodo) for (const g of figs) if (g.raf || g.dentro) g.pos = noComodo.idx;   // o que está no cômodo fica no cômodo (depois do chão dele)
  const sobGP = dentroCoberturaGP() || fogo.sobGP, sobPosto = dentroCoberturaPosto() || fogo.sobPosto;   // Carlos 16/12: fogo do lança-chamas embaixo da cobertura também deixa ela transparente
  // cercas: na vez delas na lista; perto do Rafael, antes ou depois dele conforme quem está na frente
  const antes = [], depois = [];
  for (const b of BAR) {
    let i = b.idx; const atras = Math.hypot(raf.x - b.mx, raf.y - b.my) < b.L / 2 + 3 && rafaelAtrasDaCerca(b);
    if (atras && i < pos) i = pos; if (!atras && i >= pos && Math.hypot(raf.x - b.mx, raf.y - b.my) < b.L / 2 + 3) i = pos;
    if (atras && b.feitas) atrasCerca = true;
    (atras ? depois : antes).push([i, b]);
    // zumbi perto da cerca: do mesmo lado do Rafael (e ele por perto) entra na vez dele; senão, logo antes ou logo depois da cerca
    const rafPerto = Math.hypot(raf.x - b.mx, raf.y - b.my) < b.L / 2 + 3;
    for (const g of figs) {
      if (g.raf || Math.hypot(g.f.x - b.mx, g.f.y - b.my) > b.L / 2 + 2) continue;
      const za = atrasDaCerca(b, g.f);
      if (rafPerto && za === rafaelAtrasDaCerca(b)) g.pos = pos;
      else { g.lado = za ? -1 : 1; g.pos = za ? Math.min(g.pos, i) : Math.max(g.pos, i); }
    }
  }
  const desenharZ = g => { if (g.isca) return desenharIsca(); if (g.voaLeo) return desenharVoandoLeo(g.voaLeo); if (g.fogo) return desenharPedacoFogo(g.fogo); if (g.movel) return desenharParte(g.movel); if (g.muro) return desenharMuro(g.muro); if (g.torre) return desenharTorre(g.torre); if (g.solta) return g.solta.quebrada ? desenharQuebrada(g.solta) : g.solta.balas !== undefined ? desenharBalasSoltas(g.solta) : g.solta.bau ? desenharBau(g.solta) : g.solta.kit ? desenharKit(g.solta) : g.solta.ux === undefined ? desenharTabuaSolta(g.solta) : g.solta.lado ? desenharCabeca(g.solta) : desenharAcido(g.solta); if (g.f.segura) return desenharSegurando(g.f, g.r, kz * (g.f.escala || 1)); const ke = kz * (g.f.escala || 1); desenharFigura(g.f, g.r, ke, !g.deitado); if (g.f.outro) propulsorDoAmigo(g.f, g.r, ke); if (g.f.golpe) brilhoGolpe(g.f, g.r, ke); if (g.f.corpo) desenharFigura(g.f.corpo, g.r, ke); };   // corpo = zumbi sumindo por cima do esqueleto
  const porPos = []; for (const g of figs) (porPos[g.pos] || (porPos[g.pos] = [])).push(g);   // cada peça só olha as suas figuras (Carlos 01/01: com muitos zumbis pesava)
  for (let i = 0; i <= C.objetos.length; i++) {
    const fi = porPos[i] || SEM_FIGURAS;
    if (noComodo && i === noComodo.idx) {   // estacionamento (fora da loja), chão e paredes do fundo; paredes da frente a 15%
      if (noComodo.resto) desenharParte(noComodo.resto); desenharParte(noComodo.casca);
      if (noComodo.paredes) desenharParte(noComodo.paredes, LOJA.paredes);
      else for (const j of noComodo.fantasmas) if (imgsObj[j]) { const q = C.objetos[j]; ctx.globalAlpha = LOJA.paredes; ctx.drawImage(imgsObj[j], q.x, q.y, q.w, q.h); ctx.globalAlpha = 1; }
    }   // chão e paredes do fundo; paredes da frente a 15% por baixo dos móveis (Carlos 09/12: gôndolas 100%)
    for (const g of fi) if (g.lado === -1) desenharZ(g);
    for (const [j, b] of antes) if (j === i) desenharBarricada(b, b === perto);
    for (const g of fi) if (!g.lado) { if (g.raf) desenharRafael(rr, k, 1); else desenharZ(g); }
    for (const [j, b] of depois) if (j === i) desenharBarricada(b, b === perto);
    for (const g of fi) if (g.lado === 1) desenharZ(g);
    const o = C.objetos[i]; if (!o) continue;
    if (noComodo && i === noComodo.idx) { escuroDaLoja(noComodo); continue; }   // sem telhado
    if (noComodo && noComodo.pecas && noComodo.pecas.has(i)) continue;          // GP: as outras peças do prédio (telhado some; a frente já foi a 15%)
    if (o.x > vx1 || o.y > vy1 || o.x + o.w < vx0 || o.y + o.h < vy0) continue;
    ctx.globalAlpha = (sobGP && o.frente_gp) || (sobPosto && o.grupo === 'posto') || tampa.has(o.grupo || i) ? 0.4 : 1;
    if (imgsObj[i]) ctx.drawImage(imgsObj[i], o.x, o.y, o.w, o.h);   // peça longe que ainda está chegando
    if (o.loja) desenharPorta(o.loja);
  }
  ctx.globalAlpha = 1; correntesPorCima();   // lojas.js
  const atrasChefe = figs.some(g => g.f && g.f.escala > 1 && !g.deitado && g.chave > raf.y - raf.x && Math.abs(g.f.x - raf.x) < 4 && px > g.r[0] && px < g.r[0] + g.r[2] && py > g.r[1]);
  if (pos < C.objetos.length || atrasCerca || atrasChefe) desenharRafael(rr, k, atrasChefe ? 0.65 : 0.38, true);   // silhueta por cima quando está atrás de algo
  desenharEscudo();        // campo de força (escudo.js)
  desenharEfeitosNoAr();   // pingos de sangue e fumacinha do veneno
  desenharEspecial();      // aura/rastro do especial (especial.js)
  desenharClarao();        // fogo do cano da pistola
  desenharLucca();         // laser, drone, bola e cúpula do Lucca (lucca.js)
  desenharTirosAmigos(); desenharFaiscasCarlos(); desenharCacosLeo(); desenharTonto(); desenharPersonagemArdendo(); desenharOndasChefe(); desenharExplosoesCarlos(); desenharCabecasCarlos(); desenharSemtex(); desenharMisseis(); desenharGigante(); desenharPedacosNoAr(); desenharGeiser(); desenharSerra();   // cabeças estourando e Semtex (carlos-golpes.js); faíscas do pavio e explosão do barril do Carlos (carlos.js)
  desenharPoderes();   // Insta Kill e Nuke boiando (suprimentos.js)
  desenharArenaNoAr();   // fumaça e faíscas da arena do chefão (arena.js)
  for (const b of baus) if (b.queda > 0) desenharBau(b);   // caixa do céu caindo: por cima de tudo (suprimentos.js)
  for (const b of baus) if (b.sorteio && noComodo && noComodo.nome === b.loja) desenharRoleta(b);   // roleta da caixa grande (bau.js)
  desenharMiraTorre();   // metralhadora fantasma da mira (metralhadora.js)
  desenharMiraMuro();   // barricada fantasma da mira, por cima de tudo pra não sumir atrás de árvore (barricada.js)
  desenharGranadasNoAr();  // granada voando e explosão
  avisoDaTranca();
  // +25 subindo da cabeça
  ctx.font = `bold ${Math.round(0.55 * C.px_por_metro)}px system-ui, sans-serif`; ctx.textAlign = 'center';
  for (let i = popups.length - 1; i >= 0; i--) {
    const p = popups[i]; p.t += 1 / 60; if (p.t > (p.rapido ? 1 : 1.1)) { popups.splice(i, 1); continue; }
    const [x, y] = telaDe(p.x, p.y, 2.5 + p.t * 0.9);
    ctx.globalAlpha = p.rapido ? Math.max(0, Math.min(1, (p.t + 0.001) / 0.2, (1 - p.t) / 0.6)) : Math.min(1, 2.2 - p.t * 2);   // rapido: aparece e some com fade em 1 s (COMBO, Carlos 01/01) ctx.lineWidth = 4; ctx.strokeStyle = '#000a'; ctx.strokeText(p.txt, x, y);
    ctx.fillStyle = p.cor || '#ffd34a'; ctx.fillText(p.txt, x, y);
  }
  ctx.globalAlpha = 1;
}

function desenharRafael(rr, k, alfa, semSombra) {
  const [x, y, w, h] = rr, fx = x + SPR.pe[0] * k, fy = y + SPR.pe[1] * k;
  if (!semSombra) raf.tela = { fx, fy, k, esp: raf.espelhar };   // onde ele está na tela (o laser do Lucca sai da ponta do braço desenhado: lucca.js)
  if (!semSombra && !(raf.morto && raf.quadro > 2)) {
    ctx.globalAlpha = 0.32;
    const gs = escalaGigante(); elipse(fx + 2, fy - 1 + (raf.sobe || 0) * C.px_por_metro, 0.42 * gs * C.px_por_metro, 0.2 * gs * C.px_por_metro, '#000');
  }
  if (raf.folhaReal === 'girando-cano') for (const [d, a] of [[3, 0.12], [2, 0.22], [1, 0.38]])   // giro (especial.js): as poses de antes, transparentes por cima = rastro do giro
    { ctx.globalAlpha = alfa * a; ctx.drawImage(imgRafael, ((raf.quadro + d) % 8) * SPR.quadro[0], 0, SPR.quadro[0], SPR.quadro[1], x, y, w, h); }
  if (!semSombra) rastroDaVoadora(x, y, w, h, k, alfa);   // Carlos 25/12: rastro de velocidade da voadora do Léo (leo.js)
  const imgR = emLaranja() ? laranja(imgRafael) : imgRafael;   // Lucca no especial: o brilho azul vira laranja (lucca.js)
  ctx.globalAlpha = alfa;
  const sx = raf.quadro * SPR.quadro[0], sy = raf.linha * SPR.quadro[1];
  if (raf.espelhar) {
    ctx.save(); ctx.translate(fx, 0); ctx.scale(-1, 1);
    ctx.drawImage(imgR, sx, sy, SPR.quadro[0], SPR.quadro[1], -SPR.pe[0] * k, y, w, h);
    ctx.restore();
  } else ctx.drawImage(imgR, sx, sy, SPR.quadro[0], SPR.quadro[1], x, y, w, h);
  const FG = raf.fogoDuas != null && FOL['duas-pistolas-fogo'];   // rajada do Carlos: o fogo da arma que atirou, por cima
  if (FG) {   // Carlos 18/12: no especial o fogo sai MAIOR (1,8x em volta do meio dele), com um brilho somado por cima
    const qx = raf.fogoDuas * FG.spr.quadro[0], [cx, cy] = (FG.spr.centro_fogo || [])[raf.linha]?.[raf.fogoDuas] || [SPR.pe[0], SPR.pe[1] / 2], E = ESP_CFG.carlos.fogo;
    ctx.save(); if (raf.espelhar) { ctx.translate(fx, 0); ctx.scale(-1, 1); ctx.translate(-fx, 0); }
    const px = x + cx * k, py = y + cy * k; ctx.translate(px, py); ctx.scale(E.tamanho, E.tamanho); ctx.translate(-px, -py);
    ctx.drawImage(FG.img, qx, sy, SPR.quadro[0], SPR.quadro[1], x, y, w, h);
    ctx.globalCompositeOperation = 'lighter'; ctx.globalAlpha = alfa * 0.6; ctx.drawImage(FG.img, qx, sy, SPR.quadro[0], SPR.quadro[1], x, y, w, h); ctx.restore(); }
  if (!semSombra) desenharPropulsor(alfa);   // Lucca atirando: o propulsor gira no encaixe do antebraço até o zumbi (lucca.js)
  ctx.globalAlpha = 1;
  if (!semSombra) brilhoVeneno(imgRafael, sx, sy, SPR.quadro[0], SPR.quadro[1], x, y, w, h, raf.espelhar, fx);   // envenenado: pisca verde
}

// elipse cheia de uma cor (sombra, mancha, pingo): uma bolinha pronta só copiada e esticada (Carlos 01/01: desenhar a forma a cada vez pesava com muitos zumbis)
const ELIPSES = {}, SEM_FIGURAS = [];
function elipse(x, y, rx, ry, cor) {   // a bolinha vem no tamanho mais perto do que vai aparecer (encolher uma grande pra um pingo pesava)
  const t = Math.max(rx, ry) * 2 * zoom, n = t <= 8 ? 8 : t <= 16 ? 16 : t <= 32 ? 32 : t <= 64 ? 64 : 128, c = cor + n;
  let im = ELIPSES[c];
  if (!im) { im = ELIPSES[c] = document.createElement('canvas'); im.width = im.height = n; const g = im.getContext('2d'); g.fillStyle = cor; g.beginPath(); g.arc(n / 2, n / 2, n / 2 - n / 128, 0, Math.PI * 2); g.fill(); }
  ctx.imageSmoothingQuality = 'low'; ctx.drawImage(im, x - rx, y - ry, rx * 2, ry * 2); ctx.imageSmoothingQuality = filtro;   // a bolinha já está quase no tamanho: o filtro simples fica igual e não refaz o filtro caro a cada uma
}
function desenharFigura(f, r, k, sombra) {   // zumbi (ou outra figura de folha): f = {spr, img, quadro, linha, espelhar}
  let [x, y, w, h] = r; const fx = x + f.spr.pe[0] * k, fy = y + f.spr.pe[1] * k, q = f.spr.quadro;
  if (sombra) {
    ctx.globalAlpha = 0.3; elipse(fx + 2, fy - 1, 0.4 * (f.escala ** 1.6 || 1) * C.px_por_metro, 0.19 * (f.escala ** 1.6 || 1) * C.px_por_metro, '#000'); ctx.globalAlpha = 1;
  }
  if (f.alfa !== undefined) ctx.globalAlpha = f.alfa;
  const sx = f.quadro * q[0], sy = f.linha * q[1];
  if (f.sobe) y -= f.sobe * C.px_por_metro;   // no ar (3º soco do Léo): o desenho sobe, a sombra fica no chão
  if (f.espelhar) { ctx.translate(fx, 0); ctx.scale(-1, 1); }   // sem save/restore por zumbi (pesava com muitos, Carlos 01/01): desfaz na mão
  const dx = f.espelhar ? -f.spr.pe[0] * k : x;
  ctx.drawImage(f.img, sx, sy, q[0], q[1], dx, y, w, h);
  if (f.pisca > 0) { ctx.globalAlpha = f.pisca; ctx.globalCompositeOperation = 'lighter'; ctx.drawImage(f.img, sx, sy, q[0], q[1], dx, y, w, h); ctx.globalCompositeOperation = 'source-over'; }   // pisca = desenha de novo por cima, somando luz (Roberto quase explodindo)
  if (f.espelhar) { ctx.scale(-1, 1); ctx.translate(-fx, 0); }
  const O = f.corpo; if (O) {   // por cima, mesmo quadro (ajuda dos amigos, amigos.js: o fogo das duas pistolas do Carlos), com um brilho somado
    ctx.save(); if (f.espelhar) { ctx.translate(fx, 0); ctx.scale(-1, 1); }
    for (const [op, a] of [['source-over', 1], ['lighter', 0.6]]) { ctx.globalCompositeOperation = op; ctx.globalAlpha = (f.alfa ?? 1) * a; ctx.drawImage(O.img, O.quadro * q[0], sy, q[0], q[1], f.espelhar ? -f.spr.pe[0] * k : x, y, w, h); }
    ctx.restore();
  }
  ctx.globalAlpha = 1;
}

// ---------- início ----------
// peças do cenário que baixam depois do JOGAR: sempre a mais perto do Rafael primeiro; quando chega tudo, o mapa (se ele tiver) é refeito
const cenaDepois = [];
const guardarCena = (t, i, im) => { if (t === 'c') imgsChao[i] = im; else imgsObj[i] = im; };
function cenarioDepois() {
  let faltam = cenaDepois.length;
  const proxima = () => {
    if (!cenaDepois.length) return;
    const [px, py] = telaDe(raf.x, raf.y); let k = 0, melhor = Infinity;
    cenaDepois.forEach(([, , , x, y], j) => { const d = (x - px) ** 2 + (y - py) ** 2; if (d < melhor) { melhor = d; k = j; } });
    const [t, i, src] = cenaDepois.splice(k, 1)[0];
    carregar(src).then(im => guardarCena(t, i, im), () => {}).then(() => { if (--faltam === 0 && temMapa()) montarMapa(); proxima(); });
  };
  for (let n = 0; n < BAIXA.juntos; n++) proxima();
}
async function iniciar() {
  const bt = document.getElementById('jogar');
  const paginaPronta = document.readyState === 'loading' ? new Promise(ok => addEventListener('DOMContentLoaded', ok)) : Promise.resolve();
  const capaPronta = paginaPronta.then(carregarCapa).catch(() => {});   // personagem do menu (capa.js): junto com o resto (só o quadro de frente, leve)
  try {
    C = await buscar('assets/cena/cena.json', 'json');
    // fichas dos desenhos: todas ao mesmo tempo (uma por uma demorava segundos)
    const ficha = src => buscar(src, 'json').catch(() => null);
    const nz = [...folhasZumbis()];
    const [fr, fz] = await Promise.all([Promise.all(FOLHAS.map(n => ficha(`assets/rafael/rafael-${n}.json`))), Promise.all(nz.map(n => ficha(`assets/zumbis/${n}.json`)))]);
    FOLHAS.forEach((n, i) => { if (fr[i]) FOL[n] = { spr: fr[i] }; });
    nz.forEach((n, i) => { if (fz[i]) ZFOL[n] = { spr: fz[i] }; });
    SPR = SPR_ANDA = FOL.andando.spr;
    EX = C.EX; EY = C.EY; EZ = C.EZ; O = C.origem; det = EX[0] * EY[1] - EY[0] * EX[1];
    await carregarLojas(); montarSolidos(); solidosDasLojas(); for (const b of baus) solidos.push(solidoDoBau(b)); montarBarricadas(); prepararOnda(1);
    // cenário (09/12): antes do JOGAR só o chão e as peças perto de onde o Rafael começa; o resto baixa depois (cenarioDepois)
    const [nx, ny] = C.blocos, B = C.bloco, lista = [], [sx, sy] = telaDe(...INICIO), m = CFG.metrosNaTela * C.px_por_metro * 0.8;
    const perto = (x, y, w, h) => x < sx + m && x + w > sx - m && y < sy + m && y + h > sy - m;
    for (let j = 0; j < ny; j++) for (let i = 0; i < nx; i++) (perto(i * B, j * B, B, B) ? lista : cenaDepois).push(['c', j * nx + i, `assets/cena/chao_${i}_${j}.jpg`, (i + 0.5) * B, (j + 0.5) * B]);
    C.objetos.forEach((o, i) => (perto(o.x, o.y, o.w, o.h) ? lista : cenaDepois).push(['o', i, 'assets/cena/' + o.arq, o.x + o.w / 2, o.y + o.h]));
    for (const n in FOL) lista.push(['r', n, `assets/rafael/rafael-${n}.${EXT_DESENHO}`]);
    for (let i = 0; i < 4; i++) lista.push(['t', i, `assets/barricada/tabua-${i + 1}.${EXT_DESENHO}`]);
    lista.push(['t', 'e', `assets/barricada/estaca.${EXT_DESENHO}`]);
    for (const n in ZFOL) lista.push(['z', n, `assets/zumbis/${n}.${EXT_DESENHO}`]);
    let feitos = 0;
    await Promise.all(lista.map(async ([t, i, src]) => {
      const im = await carregar(src);
      if (t === 'c' || t === 'o') guardarCena(t, i, im);
      else if (t === 'z') ZFOL[i].img = im; else if (t === 't') { if (i === 'e') imgEstaca = im; else TAB[i] = im; } else FOL[i].img = im;
      mostrarCarga(95 * ++feitos / lista.length);
    }));
    await capaPronta;
  } catch (e) { document.querySelector('#carregando span').textContent = 'ERRO AO CARREGAR: ' + e; return; }
  await Promise.all(ICONES.map(async n => { const r = await fetch(`assets/ui/${n}.${EXT_DESENHO}`); if (r.ok) IC[n] = URL.createObjectURL(await r.blob()); }));
  mostrarMapa(); addEventListener('resize', montarMapa);
  icone('correr', 'correr'); icone('agachar', 'agachar'); icone('btMochila', 'mochila'); icone('btKit', 'kit'); icone('btReanimar', 'reanimar');
  desenharMochila(); redimensionar(); addEventListener('resize', redimensionar);
  mostrarCarga(100); bt.disabled = false;
  if (window.__musica) { __musica.menu(); __musica.carregar(); }   // a música só baixa depois que o JOGAR aparece; a do menu começa já (Carlos 18/12)
  requestAnimationFrame(quadro);
  carregarBau(); cenarioDepois(); criarZumbis(); carregarFogo(); carregarQuebradas(); carregarGranada(); carregarBarreira(); carregarTorre(); carregarRafaelDepois(); carregarZumbisDepois(); carregarSons(); carregarLojasDepois();   // depois que o JOGAR aparece: não atrasa a abertura
  abrirCapa((quem, salvo) => {   // escolheu o personagem e apertou PRÓXIMO, ou CONTINUAR JOGO (salvo)
    ligarSons(); if (window.__musica) __musica.comecar();   // o som e a tela cheia só são liberados dentro do toque
    atualizarPresenca({ estado: 'jogando', quem });   // multiplayer (rede.js): na lista de online aparece "jogando"
    if (ehToque) try { const el = document.documentElement, tc = el.requestFullscreen || el.webkitRequestFullscreen;   // iPhone não tem tela cheia (Carlos 21/12: travava aqui)
      const r = tc && tc.call(el, { navigationUI: 'hide' }); if (r && r.then) r.then(() => screen.orientation && screen.orientation.lock && screen.orientation.lock('landscape')).catch(() => {}); } catch (e) {}
    document.body.classList.add('entrando');   // jogo parado até a tela clarear
    abertura(Promise.all([trocarPersonagem(quem).catch(() => {}), botoesDoPersonagem(quem)]), () => {   // com a tela preta: monta o jogo por trás
      modoJogo = (salvo ? salvo.tipo : capa.multi ? capa.multi.tipo : capa.tipo) === 'apocalipse' ? 'apocalipse' : 'historia'; if (apocalipse()) zerarApocalipse();    // modo (capa.js; apocalipse.js); jogo salvo: o modo dele
      if (salvo) usarSalvo(salvo); aplicarPassivas(); if (capa.multi) iniciarJuntos(capa.multi);   // multiplayer (juntos.js)
      perfil.partidas++; perfil.personagem = personagem; salvarPerfil();
      document.getElementById('inicio').style.display = 'none'; document.body.classList.remove('na-capa');
    }).then(() => { document.body.classList.remove('entrando'); jogando = true; if (window.__musica) __musica.tocar(); });   // a música do jogo só depois do carregamento (Carlos 18/12)
  });
}
window.__jogo = { raf, BAR, zumbis, fazerBarulho, golpearZumbis, get C() { return C; }, get moedas() { return moedas; } };
iniciar();
