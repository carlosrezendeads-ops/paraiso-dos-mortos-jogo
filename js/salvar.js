// Paraíso dos Mortos — PAUSA, PROGRESSO SALVO e PERFIL (Carlos 09/12). Tudo fica no próprio aparelho (localStorage): não precisa de conta.
// Carlos 14/12: todo jogo começa NOVO. Salva no "Salvar e sair" da pausa (e sozinho ao sair sem querer, 15/12), e só 1 jogo (o último salvo substitui o anterior),
// com nome: personagem · dia · onda · minuto. Ao tocar em 1 JOGADOR (ou MULTIPLAYER) com jogo salvo daquele modo: CONTINUAR JOGO ou INICIAR NOVA PARTIDA.
// Continuar volta EXATAMENTE onde parou (Carlos 21/12): cada zumbi no mesmo lugar e estado, a onda no mesmo ponto (quem ainda vai entrar, descanso,
// 2ª parte da onda 9, zumbis do chão e buracos), itens no chão, vida, moedas, mochila, balas, cercas e caixas. (Antes: voltava pro começo da onda.)
// o jogo salvo é usado (apagado) ao continuar: só volta a existir no próximo "Salvar e sair".
// Morreu: começa tudo de novo (ZERO): onda 1, sem as armas, itens, balas, caixinhas de remédio e moedas que pegou; caixas fechadas e cheias de novo (Carlos 09/12).
// Perfil: nick + foto (conta.js) + números (partidas, perdidas, zumbis mortos, melhor onda). Usa o que está em jogo.js, zumbis.js, armas.js, bau.js e menu.js.
'use strict';

const SALVO = { chave: 'paraiso-dos-mortos-progresso', perfil: 'paraiso-dos-mortos-perfil', versao: 2 };   // versão 2: os jogos salvos sozinhos (versão 1) não aparecem mais
const lerSalvo = ch => { try { return JSON.parse(localStorage.getItem(ch)); } catch (e) { return null; } };
const gravar = (ch, v) => { try { localStorage.setItem(ch, JSON.stringify(v)); } catch (e) {} };
const perfil = { nome: '', foto: null, partidas: 0, perdidas: 0, zumbisMortos: 0, melhorOnda: 0, ...lerSalvo(SALVO.perfil) };   // nick e foto: conta.js
const salvarPerfil = () => gravar(SALVO.perfil, perfil);
const contarMorte = () => { perfil.zumbisMortos++; };   // morrerZumbi (poderes.js)

// ---------- pausa ----------
// pausado = menu aberto (botão de pausa ou ☰), mudando os controles de lugar ou a tela ainda clareando na entrada: o jogo para (zumbis, ondas, tempo)
const pausado = () => (!juntos.ativo && (document.getElementById('menu').classList.contains('aberto') || document.body.classList.contains('editando') || document.body.classList.contains('escolhendo'))) || document.body.classList.contains('entrando');   // escolhendo: quadro de melhoria (melhorias.js)   // multiplayer: o jogo não para (os outros continuam)
function pausar() { if (!jogando || raf.morto) return; __menu.mostrar('pausa'); }
document.getElementById('btPausa').addEventListener('pointerdown', e => { e.preventDefault(); e.stopPropagation(); pausar(); });
document.getElementById('salvarSair').addEventListener('click', () => { salvarJogo(); jogando = false; location.reload(); });   // volta pra tela de início (jogando = false: o pagehide não salva de novo)
document.getElementById('menuPrincipal').addEventListener('click', () => { jogando = false; sairDosJuntos(); location.reload(); });   // Carlos 15/12: antes não fazia nada; sai sem salvar (saiu de propósito)
addEventListener('keydown', e => { if (!e.repeat && e.code === 'KeyP') pausar(); });
// Carlos 15/12: saiu sem querer (fechou, trocou de app, a tela apagou): salva sozinho, igual ao "Salvar e sair".
// Voltou pro mesmo jogo sem fechar: o salvo automático sai (senão, depois de morrer, ainda daria pra continuar dele); se fechar de vez, fica.
let salvoAuto = false;
function salvarAoSair() { if (!jogando || raf.morto || juntos.ativo) return; salvarJogo(); salvoAuto = true; }
document.addEventListener('visibilitychange', () => {
  if (document.hidden) { pausar(); salvarAoSair(); }
  else if (salvoAuto) { salvoAuto = false; try { localStorage.removeItem(SALVO.chave); } catch (e) {} }
});
addEventListener('pagehide', salvarAoSair);   // fechou a aba ou o app

// ---------- salvar ----------
// o jogo do zero (tirado antes de começar): é o que vale depois que ele morre; cercas: recomecar() já arruma
const ZERO = {
  versao: SALVO.versao, onda: 1, cronometro: 0, moedas: 0, vida: CFG.vida, pos: INICIO, naMao: null,
  inv: [...inv], usoSlot: [...usoSlot], pilha: {}, usoArma: { ...usoArma }, balas: {}, lancas: 0, granadas: 0, barreiras: 0, muros: [], metralhadoras: 0, torres: [], kits: 0, cercas: null,
  baus: baus.map(b => ({ aberto: false, itens: [...b.itens] })), quebradas: [], mortosDoMapa: [], abertas: [],
};
function fotoDoJogo() {
  if (raf.morto) return { ...ZERO, quando: Date.now() };
  return {
    versao: SALVO.versao, quando: Date.now(), modo: capa.modo, tipo: modoJogo, apoc: { ...apoc }, personagem, onda: onda.n, cronometro, moedas, placar: { ...placar, dano: { ...placar.dano } },
    vida: raf.vida, pos: [raf.x, raf.y], naMao: raf.naMao,
    inv: [...inv], usoSlot: [...usoSlot], pilha: { ...pilha }, usoArma: { ...usoArma }, balas: { ...balas }, lancas: sorteLanca.saiu, granadas, barreiras, muros: muros.map(m => ({ x: m.x, y: m.y, eixo: m.eixo, vida: m.vida })), metralhadoras, guardadas: torresGuardadas.flat(), torres: torres.map(t => ({ x: t.x, y: t.y, balas: t.balas, vida: t.vida, ang: t.ang })), kits: kitsGuardados,
    cercas: BAR.map(b => b.feitas),
    baus: baus.map(b => ({ aberto: b.aberto, itens: [...b.itens] })),
    quebradas: quebradas.map(q => ({ ...q })), abertas: LOJAS.filter(l => l.aberta).map(l => l.nome),
    melhoria: { ...melhoria },   // melhorias.js
    escudo: escudo.tem, escudoT: escudo.t, escudoJaVeio: escudo.jaVeio, escudoOnda: escudo.onda,   // invencibilidade (escudo.js)
    ceu: { caixas: caixasDoCeu, metralhadoras: metralhadorasDoCeu, coracao: coracaoJaVeio, segundaVida },   // Carlos 15/12: antes o coração 2 se perdia ao continuar
    zumbis: zumbis.map(guardarZumbi),
    ondaAgora: { fila: onda.fila.map(f => ({ ...f, b: BAR.indexOf(f.b) })), t: onda.t, tempo: onda.tempo, reforco: onda.reforco, comecou: onda.comecou, parte2: !!onda.parte2, mortes: onda.mortes, kits: [...(onda.kits || [])] },
    chao: { fila: fila9.map(p => ({ ...p })), relogio: relogio9, buracos: buracos.map(b => ({ ...b })) },
    noChao: { kits: kits.map(soDados), itens: itensChao.map(soDados), poder: soDados(estadoPoder), caixasCeu: baus.filter(b => b.aereo).map(b => ({ ...soDados(b), itens: [...b.itens] })) },
    mortosDoMapa: ZUMBIS_MAPA.map((m, i) => i).filter(i => ZUMBIS_MAPA[i].morto || zumbis.some(z => z.mapa === ZUMBIS_MAPA[i] && z.estado === 'morto')),
  };
}
// só o que é dado (número, texto, sim/não, lista de números): o resto é ligação com outras coisas do jogo
const soDados = o => { const r = {}; for (const [k, v] of Object.entries(o)) if (v === null || ['number', 'string', 'boolean'].includes(typeof v) || Array.isArray(v) && v.every(n => typeof n === 'number')) r[k] = v; return r; };
const guardarZumbi = z => ({ ...soDados(z), porta: z.porta ? BAR.indexOf(z.porta) : -1, mapa: z.mapa ? ZUMBIS_MAPA.indexOf(z.mapa) : -1 });
function voltarZumbis(s) {   // continuar: os zumbis exatamente onde estavam (no lugar dos que o jogo criou ao abrir)
  zumbis.splice(0);
  for (const o of s.zumbis) {
    const z = { ...o, porta: o.porta >= 0 ? BAR[o.porta] : null, mapa: o.mapa >= 0 ? ZUMBIS_MAPA[o.mapa] : undefined };
    if (!z.mapa) delete z.mapa;
    retomarZumbi(z, z.t); if (!tipoPronto(z.tipo)) z.esperaFolha = true; zumbis.push(z);
  }
  const A = s.ondaAgora;
  Object.assign(onda, { ...A, fila: A.fila.map(f => ({ ...f, b: BAR[f.b] || BAR[0] })) });
  const C9 = s.chao || {}; fila9.splice(0, fila9.length, ...(C9.fila || [])); relogio9 = C9.relogio || 0; buracos.splice(0, buracos.length, ...(C9.buracos || []));
  if (buracos.length || fila9.length) carregarChao();
  const N = s.noChao || {}; kits.splice(0, kits.length, ...(N.kits || [])); itensChao.splice(0, itensChao.length, ...(N.itens || [])); if (N.poder) Object.assign(estadoPoder, N.poder);
  for (const b of N.caixasCeu || []) baus.push({ ...b, roda: null, fecha: 0 });   // caixa do céu no chão (ou caindo)
}
function salvarJogo() {
  if (!jogando || raf.morto || juntos.ativo) return;   // multiplayer não salva (o APOCALIPSE salva desde 01/01: um jogo só, o último)
  gravar(SALVO.chave, fotoDoJogo()); if (apocalipse()) return;
  perfil.melhorOnda = Math.max(perfil.melhorOnda, onda.n); salvarPerfil();
}
let salvoOnda = 1;
function salvarSozinho(dt) {   // chamado a cada quadro (jogo.js): o jogo NÃO se salva sozinho; só o perfil guarda a melhor onda
  if (!jogando || raf.morto || apocalipse() || onda.n === salvoOnda) return;
  salvoOnda = onda.n; perfil.melhorOnda = Math.max(perfil.melhorOnda, onda.n); salvarPerfil();
}
// o jogo salvo do modo ('1' ou 'multi'), ou nada; nome dele: RAFAEL · 14/12/26 · Onda 3 · 12:40
const jogoSalvo = modo => { const s = lerSalvo(SALVO.chave); return s && s.versao === SALVO.versao && (s.modo || '1') === modo ? s : null; };
const nomeDoSalvo = s => { const d = new Date(s.quando), dd = n => String(n).padStart(2, '0');
  return `${NOMES[s.personagem] || 'RAFAEL'} · ${dd(d.getDate())}/${dd(d.getMonth() + 1)}/${dd(d.getFullYear() % 100)} · ${ondaDoSalvo(s)} · ${relogio(s.cronometro)}`; };
const ondaDoSalvo = s => s.tipo === 'apocalipse' ? 'Apocalipse' : `Onda ${s.onda}`;

// ---------- continuar ----------
function continuarJogo(s) {
  Object.assign(raf, { x: s.pos[0], y: s.pos[1], vida: s.vida, naMao: s.naMao });
  moedas = s.moedas; elMoedas.textContent = moedas; cronometro = s.cronometro; zerarPlacar(s.placar);   // placar da partida (fase.js) sorteLanca.saiu = s.lancas || 0;
  inv.splice(0, inv.length, ...s.inv); usoSlot.fill(0); if (s.usoSlot) s.usoSlot.forEach((u, k) => { usoSlot[k] = u || 0; }); else inv.forEach((it, k) => { if (it && ARMAS[it] && ARMAS[it].usos) usoSlot[k] = usoArma[it] || usosDe(it); }); for (const k in pilha) delete pilha[k]; Object.assign(pilha, s.pilha || {}); Object.assign(usoArma, s.usoArma); for (const k in balas) balas[k] = (s.balas || {})[k] || 0; if (typeof s.municao === 'number') balas.pistola = s.municao;   // jogo salvo antes da munição separada (16/12): ia tudo pra pistola
  granadas = s.granadas || 0; barreiras = s.barreiras || 0; restaurarMuros(s.muros || []); metralhadoras = s.metralhadoras || 0; torresGuardadas.length = 0; for (let k = 0; k < (s.guardadas || []).length; k += 2) torresGuardadas.push([s.guardadas[k], s.guardadas[k + 1]]); restaurarTorres(s.torres || []); kitsGuardados = s.kits || 0; mostrarKits();
  (s.cercas || []).forEach((f, i) => { if (BAR[i]) BAR[i].feitas = f; });
  s.baus.forEach((b, i) => { if (baus[i]) Object.assign(baus[i], b, { itens: [...b.itens], roda: null, fecha: 0 }); });
  quebradas.splice(0, quebradas.length, ...s.quebradas); for (const l of LOJAS) l.aberta = (s.abertas || []).includes(l.nome);   // lojas destrancadas (lojas.js)
  for (const i of s.mortosDoMapa) { const m = ZUMBIS_MAPA[i]; if (!m) continue; m.morto = true; const z = zumbis.find(z => z.mapa === m); if (z) zumbis.splice(zumbis.indexOf(z), 1); }
  Object.assign(melhoria, s.melhoria || {});
  Object.assign(escudo, { tem: !!s.escudo, t: s.escudoT || 0, jaVeio: !!s.escudoJaVeio }); if (s.escudoOnda) escudo.onda = s.escudoOnda; else sortearOndaEscudo();
  if (s.ceu) { caixasDoCeu = s.ceu.caixas; metralhadorasDoCeu = s.ceu.metralhadoras || 0; coracaoJaVeio = s.ceu.coracao; segundaVida = s.ceu.segundaVida; }
  prepararOnda(s.onda); salvoOnda = s.onda;   // jogo salvo antigo (sem zumbis): a onda recomeça do começo
  if (s.zumbis && s.ondaAgora) voltarZumbis(s);   // Carlos 21/12: volta exatamente onde estava
  if (s.apoc) Object.assign(apoc, s.apoc);   // APOCALIPSE: ritmo, caixa do céu e melhoria de onde parou
  desenharMochila(); mostrarMapa();
}
const usarSalvo = s => { try { localStorage.removeItem(SALVO.chave); } catch (e) {} continuarJogo(s); };   // continuou: o salvo foi usado
