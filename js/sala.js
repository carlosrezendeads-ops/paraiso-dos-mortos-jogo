// Paraíso dos Mortos — MULTIPLAYER NO MENU (Carlos 16/12): JOGADORES ONLINE -> CONVIDAR -> convite na tela do amigo -> ACEITAR ->
// ele escolhe o personagem -> SALA (os personagens lado a lado, o nick embaixo na cor do jogador) -> o anfitrião COMEÇA A PARTIDA.
// Até 4 jogadores (anfitrião + 3). Cor de cada um pela ordem de entrada (azul, amarelo, verde, rosa): nick, marcador no mapa e setinha (juntos.js).
'use strict';
const SALA = { max: 4, convite: 60000, cores: ['#4fc3f7', '#ffd54f', '#81c784', '#f48fb1'] };
const sala = { id: null, dono: false, dentro: false, dados: null, escolhido: null, convidados: {}, convite: null, saindo: false };
const esc = t => String(t ?? '').replace(/[<>&"']/g, c => `&#${c.charCodeAt(0)};`);
const corDe = ordem => SALA.cores[ordem] || SALA.cores[0];
const $s = id => document.getElementById(id);

// ---------- conectar e ouvir os convites ----------
function entrarOnline() {
  if (!perfil.nome) return;
  ligarRede().then(() => {
    atualizarPresenca({ estado: document.body.classList.contains('na-capa') ? 'menu' : 'jogando' });
    if (entrarOnline.ouvindo) return; entrarOnline.ouvindo = true;
    const meus = R('convites/' + rede.uid);
    rede.f.onChildAdded(meus, s => receberConvite(s.key, s.val()));
    rede.f.onChildRemoved(meus, s => { if (sala.convite && sala.convite.de === s.key && !sala.convite.aceito) fecharConvite(); });
  }).catch(() => {});
}
function receberConvite(de, c) {
  const velho = !c || !c.t || Date.now() - c.t > SALA.convite;
  if (velho || rede.estado !== 'menu' || sala.dentro || sala.convite) { if (velho) rede.f.remove(R(`convites/${rede.uid}/${de}`)).catch(() => {}); return; }
  sala.convite = { de, sala: c.sala, nick: c.nick };
  $s('conviteFoto').src = fotoDe(c.foto); $s('conviteNick').textContent = c.nick; $s('convite').hidden = false;
  clearTimeout(receberConvite.prazo); receberConvite.prazo = setTimeout(() => { if (sala.convite && !sala.convite.aceito) recusarConvite(); }, SALA.convite);
}
function fecharConvite() { $s('convite').hidden = true; if (sala.convite && !sala.convite.aceito) sala.convite = null; }
function recusarConvite() {
  if (sala.convite) rede.f.remove(R(`convites/${rede.uid}/${sala.convite.de}`)).catch(() => {});
  sala.convite = null; fecharConvite();
}
async function aceitarConvite() {
  const c = sala.convite; if (!c) return;
  c.aceito = true; clearTimeout(receberConvite.prazo);   // antes de apagar o convite (apagar avisa onChildRemoved)
  rede.f.remove(R(`convites/${rede.uid}/${c.de}`)).catch(() => {});
  $s('convite').hidden = true;
  const d = (await rede.f.get(R('salas/' + c.sala)).catch(() => null))?.val();
  if (!d || d.estado !== 'espera') { sala.convite = null; return capa.avisar('Essa sala não existe mais.'); }
  capa.modo = 'multi'; capa.ir('personagem');   // vai direto escolher o personagem; depois ENTRAR NA SALA
}

// ---------- JOGADORES ONLINE ----------
let pararOnline = null;
const ESTADOS = { menu: 'no menu', sala: 'numa sala', jogando: 'jogando' };
function abrirOnline() {
  sala.escolhido = null; $s('listaOnline').innerHTML = '<p class="vazio">Conectando...</p>'; botaoOnline();
  ligarRede().then(() => {
    fecharOnline();
    pararOnline = rede.f.onValue(R('online'), s => desenharOnline(s.val() || {}));
  }).catch(() => { $s('listaOnline').innerHTML = '<p class="vazio">Sem conexão com o servidor. Confira a internet.</p>'; });
}
function fecharOnline() { if (pararOnline) { pararOnline(); pararOnline = null; } }
function desenharOnline(todos) {
  const lista = $s('listaOnline'), na = sala.dados?.jogadores || {};
  const livre = u => todos[u].estado === 'menu' && !na[u];
  const ids = Object.keys(todos).filter(u => u !== rede.uid && todos[u].nick).sort((a, b) => livre(b) - livre(a) || todos[a].nick.localeCompare(todos[b].nick));
  if (sala.escolhido && (!todos[sala.escolhido] || !livre(sala.escolhido))) sala.escolhido = null;
  lista.innerHTML = !ids.length ? '<p class="vazio">Ninguém online agora. Mande o link do jogo pros seus amigos!</p>'
    : ids.map(u => `<button data-uid="${u}" class="${u === sala.escolhido ? 'sel' : ''}" ${livre(u) ? '' : 'disabled'}><img src="${esc(fotoDe(todos[u].foto))}" alt="">
      <b>${esc(todos[u].nick)}</b><small>${sala.convidados[u] ? 'convidado ✓' : ESTADOS[todos[u].estado] || ''}</small></button>`).join('');
  lista.querySelectorAll('button[data-uid]').forEach(b => { b.onclick = () => {
    sala.escolhido = b.dataset.uid; lista.querySelectorAll('button').forEach(x => x.classList.toggle('sel', x === b)); botaoOnline();
  }; });
  botaoOnline();
}
function botaoOnline() { if ($s('capa').dataset.pg === 'online') $s('proximo').disabled = !sala.escolhido || !!sala.convidados[sala.escolhido]; }
async function convidar() {
  const para = sala.escolhido; if (!para) return;
  $s('proximo').disabled = true;
  try {
    if (!sala.id) await criarSala();
    await rede.f.set(R(`convites/${para}/${rede.uid}`), { nick: perfil.nome, foto: perfil.foto || 'a01', sala: sala.id, t: rede.f.serverTimestamp() });
    sala.convidados[para] = true; capa.ir('sala');
  } catch (e) { capa.avisar('Não deu pra convidar. Confira a internet.'); botaoOnline(); }
}

// ---------- SALA ----------
const euNaSala = ordem => ({ nick: perfil.nome, foto: perfil.foto || 'a01', quem: capa.quem, ordem });
async function criarSala() {
  const ref = rede.f.push(R('salas'));
  Object.assign(sala, { id: ref.key, dono: true, dentro: true, saindo: false });
  await rede.f.set(ref, { dono: rede.uid, estado: 'espera', t: rede.f.serverTimestamp(), jogadores: { [rede.uid]: euNaSala(0) } });
  rede.f.onDisconnect(ref).remove();   // anfitrião fechou o jogo: a sala acaba
  ouvirSala(); atualizarPresenca({ estado: 'sala', quem: capa.quem });
}
async function entrarNaSala() {   // convidado, depois de escolher o personagem
  const id = sala.convite.sala; $s('proximo').disabled = true;
  try {
    let ordem;
    const r = await rede.f.runTransaction(R(`salas/${id}/jogadores`), js => {
      if (!js) return js;
      if (js[rede.uid]) return js;
      const usadas = Object.values(js).map(j => j.ordem);
      ordem = [0, 1, 2, 3].find(o => !usadas.includes(o)); if (ordem === undefined) return;   // cheia
      js[rede.uid] = euNaSala(ordem); return js;
    });
    if (!r.committed || !r.snapshot.val()?.[rede.uid]) { sala.convite = null; capa.avisar('A sala está cheia ou acabou.'); return capa.ir('inicio'); }
    Object.assign(sala, { id, dono: false, dentro: true, saindo: false }); sala.convite = null;
    rede.f.onDisconnect(R(`salas/${id}/jogadores/${rede.uid}`)).remove();
    ouvirSala(); atualizarPresenca({ estado: 'sala', quem: capa.quem }); capa.ir('sala');
  } catch (e) { capa.avisar('Não deu pra entrar na sala.'); $s('proximo').disabled = false; }
}
let pararSala = null;
function ouvirSala() {
  if (pararSala) pararSala();
  pararSala = rede.f.onValue(R('salas/' + sala.id), s => {
    const d = s.val(); sala.dados = d;
    if (sala.saindo) return;
    if (!d || !d.jogadores?.[rede.uid]) return salaFechou();
    if (d.estado === 'jogo') return comecarJuntos(d);
    desenharSala(d);
  });
}
function desenharSala(d) {
  if ($s('capa').dataset.pg !== 'sala') return;
  const js = Object.entries(d.jogadores || {}).map(([uid, j]) => ({ uid, ...j })), lugares = [];
  for (let o = 0; o < SALA.max; o++) {
    const j = js.find(x => x.ordem === o);
    lugares.push(j ? `<div class="lugar" style="--cor:${corDe(o)}"><img src="${desenhoUi(`capa-${NOMES[j.quem] ? j.quem : 'rafael'}-frente`)}" alt="">
        <b>${esc(j.nick)}</b><small>${j.uid === d.dono ? 'ANFITRIÃO' : NOMES[j.quem] || ''}</small></div>`
      : sala.dono ? `<button class="lugar vazio" data-convidar><i>＋</i><small>CONVIDAR</small></button>` : `<div class="lugar vazio"><small>vaga</small></div>`);
  }
  $s('lugares').innerHTML = lugares.join('');
  $s('lugares').querySelectorAll('[data-convidar]').forEach(b => { b.onclick = () => capa.ir('online'); });
  $s('proximo').disabled = !sala.dono || js.length < 2;
  $s('proximo').textContent = sala.dono ? 'COMEÇAR PARTIDA' : 'ESPERANDO...';
  $s('salaAviso').textContent = sala.dono ? (js.length < 2 ? 'Esperando o convidado aceitar...' : '') : 'O anfitrião começa a partida.';
}
function comecarSala() {
  if (!sala.dono || !sala.dados) return;
  $s('proximo').disabled = true;
  rede.f.update(R('salas/' + sala.id), { estado: 'jogo', tipo: capa.tipo, semente: Math.floor(Math.random() * 1e9), comeco: rede.f.serverTimestamp() }).catch(() => { $s('proximo').disabled = false; });
}
function sairDaSala() {
  if (!sala.id) return;
  sala.saindo = true; if (pararSala) { pararSala(); pararSala = null; }
  const ref = sala.dono ? R('salas/' + sala.id) : R(`salas/${sala.id}/jogadores/${rede.uid}`);
  rede.f.onDisconnect(ref).cancel().catch(() => {}); rede.f.remove(ref).catch(() => {});
  if (sala.dono) for (const u in sala.convidados) rede.f.remove(R(`convites/${u}/${rede.uid}`)).catch(() => {});
  Object.assign(sala, { id: null, dono: false, dentro: false, dados: null, convidados: {} });
  atualizarPresenca({ estado: 'menu' });
}
function salaFechou() {
  sairDaSala(); capa.ir('inicio'); capa.avisar('O anfitrião fechou a sala.');
}
function comecarJuntos(d) {   // todos ao mesmo tempo: a partida juntos (juntos.js)
  if (sala.comecou) return; sala.comecou = true;
  fecharOnline(); atualizarPresenca({ estado: 'jogando' });
  capa.multi = { sala: sala.id, dono: d.dono, eu: rede.uid, semente: d.semente, jogadores: d.jogadores, tipo: d.tipo === 'apocalipse' ? 'apocalipse' : 'historia' };   // o modo é o que o anfitrião escolheu
  capa.entrar(d.jogadores[rede.uid].quem, null);
}
document.getElementById('aceitar').onclick = aceitarConvite;
document.getElementById('recusar').onclick = recusarConvite;
