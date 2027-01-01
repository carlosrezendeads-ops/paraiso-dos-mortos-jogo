// Paraíso dos Mortos — FASE CONCLUÍDA, PLACAR DA PARTIDA e OURO (Carlos 22/12).
// A fase 1 é este cenário, da onda 1 à 10; matou o chefão da onda 10 = concluiu: tela com o resumo (tempo geral, zumbis mortos, pontos, dano por tipo de golpe)
// e o OURO que o jogador ganha pelo desempenho (fica no perfil, pras skins). "CONTINUAR" segue nas ondas 11+; "MENU" volta pro começo.
// DANO: cada zumbi tem uma vida em pontos (VIDA_PTS); o dano de um golpe = a parte da vida que ele tirou x esses pontos. Assim a passiva de cada personagem
// já entra sozinha (o soco do Léo tira mais vida que o do Lucca, crítico tira mais...). O tipo do golpe vem de golpearZumbis (zumbis.js) ou de quem marcou o zumbi
// (z.fonte: granada, fogo, torre, cúpula do Lucca). Usa onda, cronometro, moedas (jogo.js), perfil (salvar.js).
'use strict';

const FASE = { nome: 'ZONA 1', zona: 'ZEZÉ AMARAL',   // Carlos 23/12: em vez de "fase", ZONA N - nome da zona
  ondaFinal: 10, espera: 3.5,   // s depois do chefão cair até a tela
  ouro: { concluir: 200, porZumbi: 2, porMilDano: 1, tempoBase: 30, porMinutoSobrando: 10 } };   // ouro: 200 por concluir + 2 por zumbi + 1 a cada 1000 de dano + 10 por minuto abaixo de 30 min
const VIDA_PTS = { gordo: 300, magro: 200, gravida: 150, bebe: 60, menino: 80, chefao: 5000, outro: 100 };
const TIPOS_DANO = ['Corpo a corpo', 'Tiro', 'Headshot', 'Crítico', 'Calibre 12', '12 de perto', 'Especial', 'Explosão', 'Fogo', 'Torre'];
const placar = { mortes: 0, pontos: 0, dano: {}, concluida: false };
const vidaPts = z => VIDA_PTS[z.tipo] || VIDA_PTS.outro;
function zerarPlacar(p) { Object.assign(placar, { mortes: 0, pontos: 0, dano: {}, concluida: false, maxHits: 0 }, p || {}); placar.dano = { ...(p && p.dano) }; }
const danoTotal = () => Object.values(placar.dano).reduce((a, b) => a + b, 0);
function somarDano(pts, tipo) { if (pts > 0) placar.dano[tipo] = (placar.dano[tipo] || 0) + pts; }
// golpe meu (golpearZumbis): de que tipo foi
function tipoDoGolpe(arma, critico) {
  if (golpeDoEspecial(arma)) return 'Especial';
  if (critico) return arma.tiro && !arma.laser ? 'Headshot' : 'Crítico';   // Carlos 23/12: o Lucca não tem headshot, tem crítico
  if (arma.nome === 'calibre12') return (arma.mult || 0) >= 3 ? '12 de perto' : 'Calibre 12';
  return arma.tiro ? 'Tiro' : 'Corpo a corpo';
}
let golpeAgora = null;   // zumbis.js golpearUm: { critico } do golpe que está acontecendo
function antesDoGolpe() { golpeAgora = null; return zumbis.map(z => [z, Math.min(1, z.dano || 0), z.estado]); }
function depoisDoGolpe(fotos, arma) {
  const tipo = tipoDoGolpe(arma, golpeAgora && golpeAgora.critico);
  for (const [z, d0, e0] of fotos) {
    if (e0 === 'morto') continue;
    const d1 = z.estado === 'morto' || z.acao && z.acao.morteDepois ? 1 : Math.min(1, z.dano || 0);
    if (d1 > d0) { somarDano((d1 - d0) * vidaPts(z), tipo); z.danoVisto = d1; }
  }
}
// a cada quadro: dano que não veio de golpearZumbis (granada, fogo, torre, cúpula) — só de zumbi marcado com z.fonte (o dos amigos não conta pra mim)
function contarDanoDoQuadro() {
  for (const z of zumbis) {
    if (!z.fonte) continue;
    const d1 = z.estado === 'morto' ? 1 : Math.min(1, z.dano || 0), d0 = z.danoVisto || 0;
    if (d1 > d0) { somarDano((d1 - d0) * vidaPts(z), z.fonte); z.danoVisto = d1; }
    if (z.estado === 'morto') z.fonte = null;
  }
}
const marcarFonte = (z, f) => { if (!z.fonte) { z.fonte = f; z.danoVisto = Math.min(1, z.dano || 0); } };

// ---------- fase concluída ----------
function chefaoMorreu(morto) {   // poderes.js morrerZumbi: o chefão da onda 10 caiu
  if (placar.concluida || onda.n !== FASE.ondaFinal || zumbis.some(z => z !== morto && ehChefe(z) && z.estado !== 'morto')) return;
  placar.concluida = true; placar.tempo = cronometro;
  setTimeout(mostrarFase, FASE.espera * 1000);
}
function ouroDaFase() {
  const O = FASE.ouro, min = placar.tempo / 60, d = danoTotal();
  const linhas = [['Zona concluída', O.concluir], ['Zumbis mortos', placar.mortes * O.porZumbi], ['Dano', Math.floor(d / 1000) * O.porMilDano], ['Tempo', Math.max(0, Math.round((O.tempoBase - min) * O.porMinutoSobrando))]];
  return { linhas, total: linhas.reduce((a, l) => a + l[1], 0) };
}
const milhar = n => Math.round(n).toLocaleString('pt-BR');
function mostrarFase() {
  if (raf.morto && !juntos.ativo) return;
  const el = document.getElementById('fase'), O = ouroDaFase();
  perfil.ouro = (perfil.ouro || 0) + O.total; perfil.fases = (perfil.fases || 0) + 1; salvarPerfil();
  el.querySelector('h1').innerHTML = `${FASE.nome} - ${FASE.zona}<small>CONCLUÍDA!</small>`;
  const tipos = TIPOS_DANO.filter(t => placar.dano[t] > 0), max = Math.max(1, ...tipos.map(t => placar.dano[t]));
  el.querySelector('.numeros').innerHTML = [['⏱ TEMPO', relogio(placar.tempo)], ['💀 ZUMBIS', milhar(placar.mortes)], ['★ PONTOS', milhar(placar.pontos)], ['💥 DANO', milhar(danoTotal())], ['🔥 HITS SEGUIDOS', milhar(placar.maxHits || 0)]]
    .map(([n, v]) => `<div><span>${n}</span><b>${v}</b></div>`).join('');
  el.querySelector('.danos').innerHTML = tipos.map(t => `<div><span>${t}</span><i><u style="width:${(placar.dano[t] / max * 100).toFixed(1)}%"></u></i><em>${milhar(placar.dano[t])}</em></div>`).join('') || '<p>sem dano registrado</p>';
  el.querySelector('.ouro').innerHTML = O.linhas.map(([n, v]) => `<div><span>${n}</span><em>+${v}</em></div>`).join('') + `<div class="total"><span>TOTAL</span><img src="assets/ui/moeda.${EXT_DESENHO}" alt=""><b>+0</b></div>`;
  el.classList.add('aberto'); tocarSom('cura', 1, null, 0.8);
  const b = el.querySelector('.total b'), t0 = performance.now();   // o ouro sobe contando
  const conta = () => { const u = Math.min(1, (performance.now() - t0) / 1500); b.textContent = '+' + Math.round(O.total * u * (2 - u)); if (u < 1) requestAnimationFrame(conta); };
  setTimeout(() => requestAnimationFrame(conta), 600);
}
document.getElementById('faseSeguir').addEventListener('click', e => { e.currentTarget.blur(); document.getElementById('fase').classList.remove('aberto'); });
document.getElementById('faseMenu').addEventListener('click', () => { jogando = false; try { localStorage.removeItem(SALVO.chave); } catch (e) {} sairDosJuntos(); location.reload(); });
