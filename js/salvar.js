// Paraíso dos Mortos — PAUSA, PROGRESSO SALVO e PERFIL (Carlos 09/12). Tudo fica no próprio aparelho (localStorage): não precisa de conta.
// Carlos 14/12: todo jogo começa NOVO. Salva no "Salvar e sair" da pausa (e sozinho ao sair sem querer, 15/12), e só 1 jogo (o último salvo substitui o anterior),
// com nome: personagem · dia · onda · minuto. Ao tocar em 1 JOGADOR (ou MULTIPLAYER) com jogo salvo daquele modo: CONTINUAR JOGO ou INICIAR NOVA PARTIDA.
// Continuar volta pro COMEÇO da onda em que parou, com a vida, as moedas, a mochila, as balas, o cano gasto, as cercas e as caixas como estavam;
// o jogo salvo é usado (apagado) ao continuar: só volta a existir no próximo "Salvar e sair".
// Morreu: começa tudo de novo (ZERO): onda 1, sem as armas, itens, balas, caixinhas de remédio e moedas que pegou; caixas fechadas e cheias de novo (Carlos 09/12).
// Perfil: nome do jogador + números (partidas, zumbis mortos, melhor onda). Usa o que está em jogo.js, zumbis.js, armas.js, bau.js e menu.js.
'use strict';

const SALVO = { chave: 'paraiso-dos-mortos-progresso', perfil: 'paraiso-dos-mortos-perfil', versao: 2 };   // versão 2: os jogos salvos sozinhos (versão 1) não aparecem mais
const lerSalvo = ch => { try { return JSON.parse(localStorage.getItem(ch)); } catch (e) { return null; } };
const gravar = (ch, v) => { try { localStorage.setItem(ch, JSON.stringify(v)); } catch (e) {} };
const perfil = { nome: '', partidas: 0, zumbisMortos: 0, melhorOnda: 0, ...lerSalvo(SALVO.perfil) };
const salvarPerfil = () => gravar(SALVO.perfil, perfil);
const contarMorte = () => { perfil.zumbisMortos++; };   // morrerZumbi (poderes.js)

// ---------- pausa ----------
// pausado = menu aberto (botão de pausa ou ☰), mudando os controles de lugar ou a tela ainda clareando na entrada: o jogo para (zumbis, ondas, tempo)
const pausado = () => document.getElementById('menu').classList.contains('aberto') || document.body.classList.contains('editando') || document.body.classList.contains('entrando');
function pausar() { if (!jogando || raf.morto) return; __menu.mostrar('pausa'); }
document.getElementById('btPausa').addEventListener('pointerdown', e => { e.preventDefault(); e.stopPropagation(); pausar(); });
document.getElementById('salvarSair').addEventListener('click', () => { salvarJogo(); jogando = false; location.reload(); });   // volta pra tela de início (jogando = false: o pagehide não salva de novo)
document.getElementById('menuPrincipal').addEventListener('click', () => { jogando = false; location.reload(); });   // Carlos 15/12: antes não fazia nada; sai sem salvar (saiu de propósito)
addEventListener('keydown', e => { if (!e.repeat && e.code === 'KeyP') pausar(); });
// Carlos 15/12: saiu sem querer (fechou, trocou de app, a tela apagou): salva sozinho, igual ao "Salvar e sair".
// Voltou pro mesmo jogo sem fechar: o salvo automático sai (senão, depois de morrer, ainda daria pra continuar dele); se fechar de vez, fica.
let salvoAuto = false;
function salvarAoSair() { if (!jogando || raf.morto) return; salvarJogo(); salvoAuto = true; }
document.addEventListener('visibilitychange', () => {
  if (document.hidden) { pausar(); salvarAoSair(); }
  else if (salvoAuto) { salvoAuto = false; try { localStorage.removeItem(SALVO.chave); } catch (e) {} }
});
addEventListener('pagehide', salvarAoSair);   // fechou a aba ou o app

// ---------- salvar ----------
// o jogo do zero (tirado antes de começar): é o que vale depois que ele morre; cercas: recomecar() já arruma
const ZERO = {
  versao: SALVO.versao, onda: 1, cronometro: 0, moedas: 0, vida: CFG.vida, pos: INICIO, naMao: null,
  inv: [...inv], pilha: {}, usoArma: { ...usoArma }, balas: {}, lancas: 0, granadas: 0, barreiras: 0, muros: [], metralhadoras: 0, torres: [], kits: 0, cercas: null,
  baus: baus.map(b => ({ aberto: false, itens: [...b.itens] })), quebradas: [], mortosDoMapa: [], abertas: [],
};
function fotoDoJogo() {
  if (raf.morto) return { ...ZERO, quando: Date.now() };
  return {
    versao: SALVO.versao, quando: Date.now(), modo: capa.modo, personagem, onda: onda.n, cronometro, moedas,
    vida: raf.vida, pos: [raf.x, raf.y], naMao: raf.naMao,
    inv: [...inv], pilha: { ...pilha }, usoArma: { ...usoArma }, balas: { ...balas }, lancas: sorteLanca.saiu, granadas, barreiras, muros: muros.map(m => ({ x: m.x, y: m.y, eixo: m.eixo, vida: m.vida })), metralhadoras, torres: torres.map(t => ({ x: t.x, y: t.y, balas: t.balas, vida: t.vida, ang: t.ang })), kits: kitsGuardados,
    cercas: BAR.map(b => b.feitas),
    baus: baus.map(b => ({ aberto: b.aberto, itens: [...b.itens] })),
    quebradas: quebradas.map(q => ({ ...q })), abertas: LOJAS.filter(l => l.aberta).map(l => l.nome),
    escudo: escudo.tem, escudoT: escudo.t, escudoJaVeio: escudo.jaVeio, escudoOnda: escudo.onda,   // invencibilidade (escudo.js)
    ceu: { caixas: caixasDoCeu, coracao: coracaoJaVeio, segundaVida },   // Carlos 15/12: antes o coração 2 se perdia ao continuar
    mortosDoMapa: ZUMBIS_MAPA.map((m, i) => i).filter(i => ZUMBIS_MAPA[i].morto || zumbis.some(z => z.mapa === ZUMBIS_MAPA[i] && z.estado === 'morto')),
  };
}
function salvarJogo() {
  if (!jogando || raf.morto) return;
  gravar(SALVO.chave, fotoDoJogo());
  perfil.melhorOnda = Math.max(perfil.melhorOnda, onda.n); salvarPerfil();
}
let salvoOnda = 1;
function salvarSozinho(dt) {   // chamado a cada quadro (jogo.js): o jogo NÃO se salva sozinho; só o perfil guarda a melhor onda
  if (!jogando || raf.morto || onda.n === salvoOnda) return;
  salvoOnda = onda.n; perfil.melhorOnda = Math.max(perfil.melhorOnda, onda.n); salvarPerfil();
}
// o jogo salvo do modo ('1' ou 'multi'), ou nada; nome dele: RAFAEL · 14/12/26 · Onda 3 · 12:40
const jogoSalvo = modo => { const s = lerSalvo(SALVO.chave); return s && s.versao === SALVO.versao && (s.modo || '1') === modo ? s : null; };
const nomeDoSalvo = s => { const d = new Date(s.quando), dd = n => String(n).padStart(2, '0');
  return `${NOMES[s.personagem] || 'RAFAEL'} · ${dd(d.getDate())}/${dd(d.getMonth() + 1)}/${dd(d.getFullYear() % 100)} · Onda ${s.onda} · ${relogio(s.cronometro)}`; };

// ---------- continuar ----------
function continuarJogo(s) {
  Object.assign(raf, { x: s.pos[0], y: s.pos[1], vida: s.vida, naMao: s.naMao });
  moedas = s.moedas; elMoedas.textContent = moedas; cronometro = s.cronometro; sorteLanca.saiu = s.lancas || 0;
  inv.splice(0, inv.length, ...s.inv); for (const k in pilha) delete pilha[k]; Object.assign(pilha, s.pilha || {}); Object.assign(usoArma, s.usoArma); for (const k in balas) balas[k] = (s.balas || {})[k] || 0; if (typeof s.municao === 'number') balas.pistola = s.municao;   // jogo salvo antes da munição separada (16/12): ia tudo pra pistola granadas = s.granadas || 0; barreiras = s.barreiras || 0; restaurarMuros(s.muros || []); metralhadoras = s.metralhadoras || 0; restaurarTorres(s.torres || []); kitsGuardados = s.kits || 0; mostrarKits();
  (s.cercas || []).forEach((f, i) => { if (BAR[i]) BAR[i].feitas = f; });
  s.baus.forEach((b, i) => { if (baus[i]) Object.assign(baus[i], b, { itens: [...b.itens], roda: null, fecha: 0 }); });
  quebradas.splice(0, quebradas.length, ...s.quebradas); for (const l of LOJAS) l.aberta = (s.abertas || []).includes(l.nome);   // lojas destrancadas (lojas.js)
  for (const i of s.mortosDoMapa) { const m = ZUMBIS_MAPA[i]; if (!m) continue; m.morto = true; const z = zumbis.find(z => z.mapa === m); if (z) zumbis.splice(zumbis.indexOf(z), 1); }
  Object.assign(escudo, { tem: !!s.escudo, t: s.escudoT || 0, jaVeio: !!s.escudoJaVeio }); if (s.escudoOnda) escudo.onda = s.escudoOnda; else sortearOndaEscudo();
  if (s.ceu) { caixasDoCeu = s.ceu.caixas; coracaoJaVeio = s.ceu.coracao; segundaVida = s.ceu.segundaVida; }
  prepararOnda(s.onda); salvoOnda = s.onda;   // a onda recomeça do começo (com o descanso de antes dela)
  desenharMochila(); mostrarMapa();
}
// tela do modo de jogo: nome do jogador (o CONTINUAR fica no menu principal, capa.js)
function prepararInicio() {
  const nome = document.getElementById('nomeJogador');
  nome.value = perfil.nome;
  nome.addEventListener('change', () => { perfil.nome = nome.value.trim().slice(0, 16); salvarPerfil(); mostrarPerfil(); });
  mostrarPerfil();
}
const usarSalvo = s => { try { localStorage.removeItem(SALVO.chave); } catch (e) {} continuarJogo(s); };   // continuou: o salvo foi usado
function mostrarPerfil() {   // chip do menu principal: "CARLOS · Melhor onda 9"
  const partes = [perfil.nome.toUpperCase(), perfil.melhorOnda ? `Melhor onda ${perfil.melhorOnda}` : ''].filter(Boolean);
  document.getElementById('perfil').textContent = partes.join(' · ');
}
