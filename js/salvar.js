// Paraíso dos Mortos — PAUSA, PROGRESSO SALVO e PERFIL (Carlos 09/12). Tudo fica no próprio aparelho (localStorage): não precisa de conta.
// Salva sozinho: a cada SALVO.cada s jogando, no começo de cada onda, ao pausar e quando o app sai da tela.
// Ao abrir: CONTINUAR volta pro COMEÇO da onda em que parou, com a vida, as moedas, a mochila, as balas, o cano gasto, as cercas e as caixas como estavam.
// Morreu e fechou: volta como no TENTAR DE NOVO (onda 1, vida cheia; moedas e mochila ficam).
// Perfil: nome do jogador + números (partidas, zumbis mortos, melhor onda). Usa o que está em jogo.js, zumbis.js, armas.js, bau.js e menu.js.
'use strict';

const SALVO = { chave: 'paraiso-dos-mortos-progresso', perfil: 'paraiso-dos-mortos-perfil', cada: 20, versao: 1 };
const lerSalvo = ch => { try { return JSON.parse(localStorage.getItem(ch)); } catch (e) { return null; } };
const gravar = (ch, v) => { try { localStorage.setItem(ch, JSON.stringify(v)); } catch (e) {} };
const perfil = { nome: '', partidas: 0, zumbisMortos: 0, melhorOnda: 0, ...lerSalvo(SALVO.perfil) };
const salvarPerfil = () => gravar(SALVO.perfil, perfil);
const contarMorte = () => { perfil.zumbisMortos++; };   // morrerZumbi (poderes.js)

// ---------- pausa ----------
// pausado = menu aberto (botão de pausa ou ☰) ou mudando os controles de lugar: o jogo para (zumbis, ondas, tempo)
const pausado = () => document.getElementById('menu').classList.contains('aberto') || document.body.classList.contains('editando');
function pausar() { if (!jogando || raf.morto) return; salvarJogo(); __menu.mostrar('pausa'); }
document.getElementById('btPausa').addEventListener('pointerdown', e => { e.preventDefault(); e.stopPropagation(); pausar(); });
document.getElementById('salvarSair').addEventListener('click', () => { salvarJogo(); location.reload(); });   // volta pra tela de início (com CONTINUAR)
addEventListener('keydown', e => { if (!e.repeat && e.code === 'KeyP') pausar(); });
document.addEventListener('visibilitychange', () => { if (document.hidden) pausar(); });   // atendeu o telefone, trocou de app: pausa e salva
addEventListener('pagehide', () => salvarJogo());

// ---------- salvar ----------
function fotoDoJogo() {
  const morto = !!raf.morto;   // morreu: salva como ficaria no TENTAR DE NOVO
  return {
    versao: SALVO.versao, quando: Date.now(), onda: morto ? 1 : onda.n, cronometro: morto ? 0 : cronometro, moedas,
    vida: morto ? CFG.vida : raf.vida, pos: morto ? INICIO : [raf.x, raf.y], naMao: raf.naMao,
    inv: [...inv], usoArma: { ...usoArma }, municao,
    cercas: BAR.map(b => morto ? Math.min(CFG.tabuasNoInicio, b.tabuas.length) : b.feitas),
    baus: baus.map(b => ({ aberto: b.aberto, itens: [...b.itens] })),
    quebradas: quebradas.map(q => ({ ...q })),
    mortosDoMapa: morto ? [] : ZUMBIS_MAPA.map((m, i) => i).filter(i => ZUMBIS_MAPA[i].morto || zumbis.some(z => z.mapa === ZUMBIS_MAPA[i] && z.estado === 'morto')),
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
  inv.splice(0, inv.length, ...s.inv); Object.assign(usoArma, s.usoArma); municao = s.municao;
  s.cercas.forEach((f, i) => { if (BAR[i]) BAR[i].feitas = f; });
  s.baus.forEach((b, i) => { if (baus[i]) Object.assign(baus[i], b); });
  quebradas.splice(0, quebradas.length, ...s.quebradas);
  for (const i of s.mortosDoMapa) { const m = ZUMBIS_MAPA[i]; if (!m) continue; m.morto = true; const z = zumbis.find(z => z.mapa === m); if (z) zumbis.splice(zumbis.indexOf(z), 1); }
  prepararOnda(s.onda); salvoOnda = s.onda;   // a onda recomeça do começo (10 s de descanso antes)
  desenharMochila(); mostrarMapa();
}
// tela de início: CONTINUAR (se tem jogo salvo) ou NOVO JOGO; nome do jogador
function prepararInicio(jogar) {
  const s = lerSalvo(SALVO.chave), novo = document.getElementById('novoJogo'), nome = document.getElementById('nomeJogador');
  nome.value = perfil.nome;
  nome.addEventListener('change', () => { perfil.nome = nome.value.trim().slice(0, 16); salvarPerfil(); mostrarPerfil(); });
  mostrarPerfil();
  if (!s || s.versao !== SALVO.versao) return;
  jogar.textContent = `CONTINUAR · ONDA ${s.onda}`; novo.hidden = false;
  let certeza = false;
  novo.onclick = () => {   // apaga o progresso: pede um segundo toque
    if (!certeza) { certeza = true; novo.textContent = 'Apagar o progresso? Toque de novo'; return; }
    try { localStorage.removeItem(SALVO.chave); } catch (e) {}
    jogar.textContent = 'JOGAR'; novo.hidden = true; jogar.dataset.novo = '1';
  };
  jogar.dataset.novo = '';
  return () => { if (!jogar.dataset.novo) continuarJogo(s); };
}
function mostrarPerfil() {
  let rec = null; try { rec = JSON.parse(localStorage.getItem(CHAVE_RECORDE)); } catch (e) {}
  document.getElementById('perfil').textContent = (perfil.partidas ? `${perfil.partidas} ${perfil.partidas === 1 ? 'partida' : 'partidas'} · ${perfil.zumbisMortos} zumbis mortos · melhor onda ${perfil.melhorOnda}` : '') +
    (rec ? ` · recorde ${relogio(rec.t)}` : '');
}
