// Paraíso dos Mortos — PAUSA, PROGRESSO SALVO e PERFIL (Carlos 09/12). Tudo fica no próprio aparelho (localStorage): não precisa de conta.
// Salva sozinho: a cada SALVO.cada s jogando, no começo de cada onda, ao pausar e quando o app sai da tela.
// Ao abrir: CONTINUAR volta pro COMEÇO da onda em que parou, com a vida, as moedas, a mochila, as balas, o cano gasto, as cercas e as caixas como estavam.
// Morreu: começa tudo de novo (ZERO): onda 1, sem as armas, itens, balas, caixinhas de remédio e moedas que pegou; caixas fechadas e cheias de novo (Carlos 09/12).
// Perfil: nome do jogador + números (partidas, zumbis mortos, melhor onda). Usa o que está em jogo.js, zumbis.js, armas.js, bau.js e menu.js.
'use strict';

const SALVO = { chave: 'paraiso-dos-mortos-progresso', perfil: 'paraiso-dos-mortos-perfil', cada: 20, versao: 1 };
const lerSalvo = ch => { try { return JSON.parse(localStorage.getItem(ch)); } catch (e) { return null; } };
const gravar = (ch, v) => { try { localStorage.setItem(ch, JSON.stringify(v)); } catch (e) {} };
const perfil = { nome: '', partidas: 0, zumbisMortos: 0, melhorOnda: 0, ...lerSalvo(SALVO.perfil) };
const salvarPerfil = () => gravar(SALVO.perfil, perfil);
const contarMorte = () => { perfil.zumbisMortos++; };   // morrerZumbi (poderes.js)

// ---------- pausa ----------
// pausado = menu aberto (botão de pausa ou ☰), mudando os controles de lugar ou a tela ainda clareando na entrada: o jogo para (zumbis, ondas, tempo)
const pausado = () => document.getElementById('menu').classList.contains('aberto') || document.body.classList.contains('editando') || document.body.classList.contains('entrando');
function pausar() { if (!jogando || raf.morto) return; salvarJogo(); __menu.mostrar('pausa'); }
document.getElementById('btPausa').addEventListener('pointerdown', e => { e.preventDefault(); e.stopPropagation(); pausar(); });
document.getElementById('salvarSair').addEventListener('click', () => { salvarJogo(); location.reload(); });   // volta pra tela de início (com CONTINUAR)
addEventListener('keydown', e => { if (!e.repeat && e.code === 'KeyP') pausar(); });
document.addEventListener('visibilitychange', () => { if (document.hidden) pausar(); });   // atendeu o telefone, trocou de app: pausa e salva
addEventListener('pagehide', () => salvarJogo());

// ---------- salvar ----------
// o jogo do zero (tirado antes de começar): é o que vale depois que ele morre; cercas: recomecar() já arruma
const ZERO = {
  versao: SALVO.versao, onda: 1, cronometro: 0, moedas: 0, vida: CFG.vida, pos: INICIO, naMao: null,
  inv: [...inv], usoArma: { ...usoArma }, municao: 0, granadas: 0, kits: 0, cercas: null,
  baus: baus.map(b => ({ aberto: false, itens: [...b.itens] })), quebradas: [], mortosDoMapa: [], abertas: [],
};
function fotoDoJogo() {
  if (raf.morto) return { ...ZERO, quando: Date.now() };
  return {
    versao: SALVO.versao, quando: Date.now(), onda: onda.n, cronometro, moedas,
    vida: raf.vida, pos: [raf.x, raf.y], naMao: raf.naMao,
    inv: [...inv], usoArma: { ...usoArma }, municao, granadas, kits: kitsGuardados,
    cercas: BAR.map(b => b.feitas),
    baus: baus.map(b => ({ aberto: b.aberto, itens: [...b.itens] })),
    quebradas: quebradas.map(q => ({ ...q })), abertas: LOJAS.filter(l => l.aberta).map(l => l.nome),
    mortosDoMapa: ZUMBIS_MAPA.map((m, i) => i).filter(i => ZUMBIS_MAPA[i].morto || zumbis.some(z => z.mapa === ZUMBIS_MAPA[i] && z.estado === 'morto')),
  };
}
function salvarJogo() {
  if (!jogando) return;
  gravar(SALVO.chave, fotoDoJogo());
  perfil.melhorOnda = Math.max(perfil.melhorOnda, onda.n); salvarPerfil();
}
let salvoT = 0, salvoOnda = 1;
function salvarSozinho(dt) {   // chamado a cada quadro (jogo.js)
  if (!jogando || raf.morto) return;
  salvoT += dt;
  if (salvoT >= SALVO.cada || onda.n !== salvoOnda) { salvoT = 0; salvoOnda = onda.n; salvarJogo(); }
}

// ---------- continuar ----------
function continuarJogo(s) {
  Object.assign(raf, { x: s.pos[0], y: s.pos[1], vida: s.vida, naMao: s.naMao });
  moedas = s.moedas; elMoedas.textContent = moedas; cronometro = s.cronometro;
  inv.splice(0, inv.length, ...s.inv); Object.assign(usoArma, s.usoArma); municao = s.municao; granadas = s.granadas || 0; kitsGuardados = s.kits || 0; mostrarKits();
  (s.cercas || []).forEach((f, i) => { if (BAR[i]) BAR[i].feitas = f; });
  s.baus.forEach((b, i) => { if (baus[i]) Object.assign(baus[i], b, { itens: [...b.itens] }); });
  quebradas.splice(0, quebradas.length, ...s.quebradas); for (const l of LOJAS) l.aberta = (s.abertas || []).includes(l.nome);   // lojas destrancadas (lojas.js)
  for (const i of s.mortosDoMapa) { const m = ZUMBIS_MAPA[i]; if (!m) continue; m.morto = true; const z = zumbis.find(z => z.mapa === m); if (z) zumbis.splice(zumbis.indexOf(z), 1); }
  prepararOnda(s.onda); salvoOnda = s.onda;   // a onda recomeça do começo (com o descanso de antes dela)
  desenharMochila(); mostrarMapa();
}
// tela do modo de jogo: com jogo salvo, ele continua (ou NOVO JOGO, que apaga); nome do jogador. Devolve o que continua o salvo na hora de entrar
function prepararInicio() {
  const s = lerSalvo(SALVO.chave), novo = document.getElementById('novoJogo'), nome = document.getElementById('nomeJogador'), aviso = document.getElementById('continuar');
  nome.value = perfil.nome;
  nome.addEventListener('change', () => { perfil.nome = nome.value.trim().slice(0, 16); salvarPerfil(); mostrarPerfil(); });
  mostrarPerfil();
  if (!s || s.versao !== SALVO.versao) return () => {};
  aviso.textContent = `Continua da onda ${s.onda}`; aviso.hidden = false; novo.hidden = false;
  let certeza = false, apagou = false;
  novo.onclick = () => {   // apaga o progresso: pede um segundo toque
    if (!certeza) { certeza = true; novo.textContent = 'Apagar o progresso? Toque de novo'; return; }
    try { localStorage.removeItem(SALVO.chave); } catch (e) {}
    aviso.hidden = true; novo.hidden = true; apagou = true;
  };
  return () => { if (!apagou) continuarJogo(s); };
}
function mostrarPerfil() {
  let rec = null; try { rec = JSON.parse(localStorage.getItem(CHAVE_RECORDE)); } catch (e) {}
  document.getElementById('perfil').textContent = (perfil.partidas ? `${perfil.partidas} ${perfil.partidas === 1 ? 'partida' : 'partidas'} · ${perfil.zumbisMortos} zumbis mortos · melhor onda ${perfil.melhorOnda}` : '') +
    (rec ? ` · recorde ${relogio(rec.t)}` : '');
}
