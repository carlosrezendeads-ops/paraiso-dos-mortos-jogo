// Paraíso dos Mortos — abertura (Carlos 11/12):
// 1) barra de CARREGANDO com a porcentagem; 2) menu principal (Carlos 15/12: botões à esquerda, o personagem do menu girando no pedestal);
// 3) modo de jogo (1 jogador / multiplayer, quadros desenhados); 4) escolha do personagem (grande girando à esquerda, retratos e habilidades à direita);
// 5) arte com "carregando" por 5 s; 6) tela preta 1,5 s; 7) o jogo clareia em 3 s.
// Desenho do giro: assets/ui/capa-NOME.png, de frente girando para a direita: 8 poses (ferramentas/recortar_giro.py) ou
// giro liso tirado de vídeo, muitos quadros em grade (ferramentas/giro_video.py; Carlos 15/12: o de 8 poses parecia amador).
'use strict';
const CAPA = { pxPorVolta: 336, parado: 3000, sozinho: 0.05, atrito: 0.92, arte: 5000, preto: 1500, clarear: 3000 };
const ALTURA_CAPA = { rafael: 1, carlos: 0.94, leo: 0.94, lucca: 0.9 };   // Carlos 29/12: um pouco mais alto (era 0,81; depois 0,87), ainda menor que os outros. Carlos 22/12: o Lucca (1,50 m) bem menor   // Carlos 17/12: o Rafael um pouco maior que o Carlos e o Léo no giro
const NOMES = { carlos: 'CARLOS', rafael: 'RAFAEL', leo: 'LÉO', lucca: 'LUCCA' };
const TITULOS = { inicio: '', modo: 'COMO VOCÊ QUER JOGAR?', tipo: 'ESCOLHA O MODO', personagem: 'ESCOLHA SEU PERSONAGEM', online: 'JOGADORES ONLINE', sala: 'SALA MULTIPLAYER' };
const capa = { artes: {}, previas: {}, prontas: {}, quem: null, pose: 0, vel: 0, dedo: null, modo: '1', tipo: 'historia' };   // tipo: HISTÓRIA (ondas) ou APOCALIPSE (apocalipse.js), Carlos 01/01
capa.capaNaTela = new Promise(ok => { capa.abriu = () => { capa.aberta = true; ok(); }; });

function mostrarCarga(p) {   // 0 a 100
  const v = Math.max(0, Math.min(100, Math.round(p)));
  document.getElementById('pct').textContent = v + '%';
  document.querySelector('#barra i').style.width = v + '%';
}

const desenhoUi = n => `assets/ui/${n}.${EXT_DESENHO}`;
const baixarImagem = (src, pressa) => new Promise((ok, erro) => { const i = new Image(); if (pressa) i.fetchPriority = 'high'; i.onload = () => i.decode().catch(() => {}).then(() => ok(i)); i.onerror = () => erro(src); i.src = src; });   // decode: a folha do giro já pronta antes de aparecer (não engasga a tela)
function previaDoGiro(n) {   // a ficha do giro e o quadro de frente sozinho (leve): baixam antes do JOGAR, dos três (Carlos 17/12: a tela de escolha ficava vazia no celular)
  return capa.previas[n] || (capa.previas[n] = buscar(`assets/ui/capa-${n}.json`, 'json').then(spr => !spr.frente ? spr
    : (capa.aberta ? f => baixarImagem(f, true) : carregar)(desenhoUi(`capa-${n}-frente`)).then(img => { if (!capa.prontas[n]) capa.prontas[n] = { spr: { ...spr, quadros: 1, colunas: 1 }, img }; return spr; }))
    .catch(() => { delete capa.previas[n]; }));
}
function arteDoGiro(n) {   // a folha do giro inteira (pesada): só com a capa na tela (pra não dividir a internet com a barra de carregando), fora da fila do cenário, e troca o quadro de frente
  return capa.artes[n] || (capa.artes[n] = Promise.all([previaDoGiro(n), capa.capaNaTela]).then(([spr]) => spr && baixarImagem(desenhoUi(`capa-${n}`)).then(img => { capa.prontas[n] = { spr, img }; }))
    .catch(() => { delete capa.artes[n]; }));
}
// personagem do menu (o último escolhido): baixa junto com o resto
const personagemDaCapa = () => NOMES[perfil.personagem] ? perfil.personagem : 'rafael';
const carregarCapa = () => { arteDoGiro(personagemDaCapa()); return Promise.all(Object.keys(NOMES).map(previaDoGiro)); };

// menu principal (Carlos 15/12): CONTINUAR (se tem jogo salvo), NOVO JOGO (modo -> personagem -> jogo), PERSONAGENS (ver e trocar o do menu),
// RECORDES, OPÇÕES (as do ☰) e COMO JOGAR. aoJogar(quem, salvo): salvo = jogo salvo pra continuar (ou nada = partida nova)
function abrirCapa(aoJogar) {
  const $ = id => document.getElementById(id), cartoes = document.querySelectorAll('.modo[data-modo]'), tipos = document.querySelectorAll('.modo[data-tipo]'), retratos = document.querySelectorAll('.retrato');
  const arte = $('arte').querySelector('img');
  capa.abriu();   // agora baixa o giro liso inteiro (arteDoGiro)
  // desenhos das próximas telas: baixam já com a capa na tela (fora da fila do cenário, pra não demorar)
  document.querySelectorAll('#pgModo img[data-ui], #pgTipo img[data-ui]').forEach(i => { i.src = desenhoUi(i.dataset.ui); });
  retratos.forEach(b => { b.querySelector('img').src = desenhoUi(`retrato-${b.dataset.quem}`); });
  const ARTES = ['arte-carregando', 'arte-carregando-leo', 'arte-carregando-carlos', 'arte-carregando-rafael', 'arte-carregando-chefao', 'arte-carregando-lucca', 'arte-carregando-lucca-carlos'];   // Carlos 22/12: as duas do Lucca   // Carlos 15/12: uma sorteada a cada partida
  arte.src = desenhoUi(ARTES[Math.floor(Math.random() * ARTES.length)]);
  const fichaDe = quem => {   // nome, barras (força, velocidade, resistência) e as habilidades
    const P = PASSIVAS[quem]; $('fNome').textContent = NOMES[quem];
    $('fBarras').innerHTML = [['FORÇA', 'forca'], ['VELOCIDADE', 'velocidade'], ['RESISTÊNCIA', 'resistencia']].map(([n, k]) => `<div class="barraF"><span>${n}</span><div><i style="width:${P[k]}%"></i></div><em>${P[k]}</em></div>`).join('');
    $('fLista').innerHTML = P.lista.map(t => `<li>${t}</li>`).join('');
    const E = P.especial; $('fEsp').innerHTML = E ? `<img src="assets/ui/especial-${quem}.${EXT_DESENHO}" alt=""><div><strong>${E.nome}</strong><p>${E.texto}</p></div>` : '';   // Carlos 18/12: o especial, com o ícone
    // Carlos 22/12: quadros de arrastar (história, jogo, ficha); quem ainda não tem história/vídeo mostra só a ficha
    $('cHist').hidden = !P.historia; $('cJogo').hidden = !P.jogo;
    if (P.historia) { $('cHist').querySelector('.nomeG').textContent = NOMES[quem]; $('cHist').querySelector('.skin span').textContent = P.skin || 'Padrão'; $('cHist').querySelector('p').textContent = P.historia; }
    const v = $('cJogo').querySelector('video'); v.pause(); v.removeAttribute('src');
    if (P.jogo) { $('cJogo').querySelector('p').textContent = P.jogo; v.dataset.src = P.video || ''; }
    const cartoes = [...$('quadrosF').children].filter(c => !c.hidden), NOMES_ABA = { cHist: 'HISTÓRIA', cJogo: 'JOGO', cFicha: 'FICHA' };
    $('abas').hidden = cartoes.length < 2; $('abas').innerHTML = cartoes.map(c => `<button data-c="${c.id}">${NOMES_ABA[c.id]}</button>`).join('');
    $('quadrosF').scrollLeft = 0; marcarAba();
  };
  const marcarAba = () => {   // qual quadro está na tela: aba acesa; o vídeo só toca (e só baixa) com o quadro dele aberto
    const C = $('quadrosF'), vis = [...C.children].filter(c => !c.hidden), i = Math.round(C.scrollLeft / Math.max(1, C.clientWidth)), atual = vis[i];
    $('abas').querySelectorAll('button').forEach(b => b.classList.toggle('sel', atual && b.dataset.c === atual.id));
    const v = $('cJogo').querySelector('video');
    if (atual && atual.id === 'cJogo' && v.dataset.src) { if (!v.getAttribute('src')) v.src = v.dataset.src; v.play().catch(() => {}); } else v.pause();
  };
  $('quadrosF').addEventListener('scroll', () => requestAnimationFrame(marcarAba), { passive: true });
  $('abas').addEventListener('click', e => { const b = e.target.closest('button'); if (!b) return; const C = $('quadrosF'), vis = [...C.children].filter(c => !c.hidden); C.scrollTo({ left: vis.findIndex(c => c.id === b.dataset.c) * C.clientWidth, behavior: 'smooth' }); });
  const escolher = quem => {
    capa.quem = quem; capa.pose = 0; capa.vel = 0; arteDoGiro(quem);
    retratos.forEach(b => b.classList.toggle('sel', b.dataset.quem === quem)); fichaDe(quem);
  };
  let soVer = false;   // PERSONAGENS do menu: só escolhe o personagem do menu (volta pro menu); NOVO JOGO: escolhe e joga
  const irPara = pg => {
    const antes = $('capa').dataset.pg;
    $('capa').dataset.pg = pg; $('titulo').textContent = TITULOS[pg]; $('aviso').textContent = ''; $('caixaInfo').hidden = true;
    $('voltar').hidden = $('proximo').hidden = pg === 'inicio'; $('proximo').disabled = false;
    $('pgModo').hidden = pg !== 'modo'; $('pgTipo').hidden = pg !== 'tipo'; $('retratos').hidden = $('ficha').hidden = pg !== 'personagem'; if (pg !== 'personagem') $('cJogo').querySelector('video').pause(); $('giro').hidden = pg === 'modo' || pg === 'tipo' || pg === 'online' || pg === 'sala';
    $('pgOnline').hidden = pg !== 'online'; $('pgSala').hidden = pg !== 'sala';
    const multi = !soVer && capa.modo === 'multi';   // multiplayer (sala.js): personagem -> JOGADORES ONLINE -> SALA
    $('proximo').textContent = pg === 'personagem' ? (soVer ? 'ESCOLHER' : !multi ? 'JOGAR' : sala.convite ? 'ENTRAR NA SALA' : 'PRÓXIMO') : pg === 'online' ? 'CONVIDAR' : 'PRÓXIMO';
    if (antes === 'online' && pg !== 'online') fecharOnline();
    if (pg === 'personagem' && antes !== 'online') { escolher(soVer ? personagemDaCapa() : 'rafael'); for (const n in NOMES) arteDoGiro(n); }   // novo jogo: o Rafael já vem escolhido
    if (pg === 'online') abrirOnline();
    if (pg === 'sala' && sala.dados) desenharSala(sala.dados);
    if (pg === 'inicio') { capa.quem = personagemDaCapa(); capa.pose = 0; mostrarSalvo(); if (sala.convite?.aceito) sala.convite = null; }
  };
  capa.ir = pg => { if (pg === 'personagem') soVer = false; irPara(pg); };
  capa.avisar = txt => { const a = $('avisoCapa'); a.textContent = txt; a.hidden = false; clearTimeout(capa.avisar.t); capa.avisar.t = setTimeout(() => { a.hidden = true; }, 4000); };
  const mostrarSalvo = () => {   // CONTINUAR só aparece com jogo salvo: "RAFAEL · Onda 6"
    const s = jogoSalvo('1'); $('btSeguir').hidden = !s;
    if (s) { $('subSeguir').textContent = `${NOMES[s.personagem] || 'RAFAEL'} · Onda ${s.onda}`; $('btSeguir').onclick = () => entrar(s.personagem || 'rafael', s); }
  };
  let entrou = false;
  const entrar = (quem, salvo) => { if (entrou) return; entrou = true; $('proximo').onclick = null; aoJogar(quem, salvo); };
  capa.entrar = entrar;
  const info = (titulo, html) => { $('infoTitulo').textContent = titulo; $('infoTexto').innerHTML = html; $('caixaInfo').hidden = false; };
  $('infoFechar').onclick = () => { $('caixaInfo').hidden = true; };
  $('jogar').onclick = () => { soVer = false; irPara('modo'); };
  const ACOES = {
    personagens: () => { soVer = true; irPara('personagem'); },
    opcoes: () => window.__menu && __menu.mostrar('inicio'),
    recordes: () => mostrarNumeros(),   // os números do perfil (conta.js)
    ajuda: () => info('COMO JOGAR', `<h3>MODOS</h3><p><b>História:</b> sobreviva às ondas de zumbis. A cada 10 ondas vem um chefão.<br><b>Apocalipse:</b> sem ondas, os zumbis vêm sem parar e cada vez mais. Bata o seu recorde de zumbis mortos.</p>
      <h3>NO CELULAR</h3><p>Direcional à esquerda anda. Botão grande ataca (segure para mirar a granada e a calibre 12). Os outros: correr, agachar, mochila e kit.</p>
      <h3>NO PC</h3><p>WASD ou setas anda, Shift corre, C agacha, Espaço ataca (segure para mirar), 1 a 8 usa item, M abre a mochila.</p>
      <h3>DICAS</h3><p>Abra as caixas das lojas e a caixa que cai do céu. Lojas trancadas abrem com moedas a partir de certa onda. Barulho atrai zumbi.</p>`),
  };
  document.querySelectorAll('[data-mp]').forEach(b => { b.onclick = () => ACOES[b.dataset.mp](); });
  $('voltar').onclick = () => {
    const pg = $('capa').dataset.pg;
    if (pg === 'sala') { sairDaSala(); return irPara('inicio'); }
    if (pg === 'online') return irPara(sala.dentro ? 'sala' : 'personagem');
    if (pg === 'personagem' && sala.convite?.aceito) { sala.convite = null; return irPara('inicio'); }   // desistiu do convite
    irPara(pg === 'personagem' && !soVer ? (capa.modo === 'multi' ? 'modo' : 'tipo') : pg === 'tipo' ? 'modo' : 'inicio');
  };
  cartoes.forEach(b => { b.onclick = () => {
    capa.modo = b.dataset.modo; cartoes.forEach(c => c.classList.toggle('sel', c === b));
  }; });
  tipos.forEach(b => { b.onclick = () => { capa.tipo = b.dataset.tipo; tipos.forEach(c => c.classList.toggle('sel', c === b)); }; });
  retratos.forEach(b => { b.onclick = () => escolher(b.dataset.quem); });
  $('proximo').onclick = () => {
    const pg = $('capa').dataset.pg;
    if (pg === 'modo') return irPara(capa.modo === 'multi' ? 'personagem' : 'tipo');   // 1 jogador: escolhe o modo (o multiplayer é só HISTÓRIA)
    if (pg === 'tipo') return irPara('personagem');
    if (pg === 'online') return convidar();
    if (pg === 'sala') return comecarSala();
    if (!soVer && capa.modo === 'multi') return sala.convite?.aceito ? entrarNaSala() : irPara('online');
    if (!soVer) return entrar(capa.quem, null);
    perfil.personagem = capa.quem; salvarPerfil(); arteDoGiro(capa.quem); irPara('inicio');   // o escolhido fica no menu
  };
  $('carregando').hidden = true; $('capa').hidden = false; irPara('inicio'); ligarGiro();
  prepararConta();   // primeira vez: nick e foto (conta.js)
}

// arte "carregando" -> tela preta -> o jogo aparece clareando. preparar = o que precisa terminar de baixar; montar = chamado já no escuro
async function abertura(preparar, montar) {
  const arte = document.getElementById('arte'), preto = document.getElementById('preto'), espera = ms => new Promise(ok => setTimeout(ok, ms));
  arte.classList.add('aberta');
  await Promise.all([espera(CAPA.arte), preparar]);
  preto.style.transition = 'none'; preto.style.opacity = 1; preto.style.display = 'block';
  arte.classList.remove('aberta'); montar();
  await espera(CAPA.preto);
  preto.style.transition = `opacity ${CAPA.clarear}ms linear`; preto.style.opacity = 0;
  await espera(CAPA.clarear);
  preto.style.display = 'none';
}

// ---------- personagem girando ----------
// pedestal do menu (Carlos 15/12): disco de pedra escura com o anel verde tóxico brilhando; os pés ficam no centro do disco.
// Fica parado: desenhado uma vez numa imagem pronta (só refaz se o tamanho mudar)
let PED = null;
function pedestal(g, x, y, raio, r) {
  const ry = raio * 0.22, alto = raio * 0.13, m = 20 * r, w = Math.ceil(raio * 2 + m * 2), h = Math.ceil(ry * 2 + alto + m * 2), chave = `${w}x${h}`;
  if (!PED || PED.chave !== chave) {
    const cv = document.createElement('canvas'); cv.width = w; cv.height = h; const c = cv.getContext('2d'), cx = w / 2, cy = m + ry;
    c.fillStyle = '#0b0e0d'; c.beginPath(); c.ellipse(cx, cy + alto, raio, ry, 0, 0, Math.PI * 2); c.fill(); c.fillRect(cx - raio, cy, raio * 2, alto);   // lateral
    const tampa = c.createLinearGradient(0, cy - ry, 0, cy + ry); tampa.addColorStop(0, '#4a524d'); tampa.addColorStop(1, '#262c29');
    c.fillStyle = tampa; c.beginPath(); c.ellipse(cx, cy, raio, ry, 0, 0, Math.PI * 2); c.fill();
    c.strokeStyle = '#9bd65a'; c.lineWidth = 2.5 * r; c.shadowColor = '#9bd65a'; c.shadowBlur = 16 * r;
    c.beginPath(); c.ellipse(cx, cy, raio * 0.8, ry * 0.8, 0, 0, Math.PI * 2); c.stroke(); c.stroke();
    c.shadowBlur = 0; c.fillStyle = 'rgba(0,0,0,0.38)'; c.beginPath(); c.ellipse(cx, cy, raio * 0.42, ry * 0.42, 0, 0, Math.PI * 2); c.fill();   // sombra dos pés
    PED = { chave, cv, cx, cy };
  }
  g.drawImage(PED.cv, x - PED.cx, y - PED.cy);
}
function ligarGiro() {
  const giro = document.getElementById('giro'), cv = giro.querySelector('canvas'), g = cv.getContext('2d');
  giro.addEventListener('pointerdown', e => { capa.dedo = { x: e.clientX, t: performance.now() }; capa.vel = 0; giro.setPointerCapture(e.pointerId); });
  giro.addEventListener('pointermove', e => {
    if (!capa.dedo) return;
    const dx = e.clientX - capa.dedo.x, agora = performance.now();
    const n = capa.prontas[capa.quem]?.spr.quadros || 8, d = dx * n / CAPA.pxPorVolta;   // arrastar a mesma distância = 1 volta, com 8 ou 72 quadros
    capa.pose += d; capa.vel = d / Math.max(1, agora - capa.dedo.t) * 16;   // quadros por quadro de tela (60/s)
    capa.dedo = { x: e.clientX, t: agora };
  });
  const solta = () => { capa.dedo = null; capa.soltou = performance.now(); };
  giro.addEventListener('pointerup', solta); giro.addEventListener('pointercancel', solta);
  const desenhar = () => {
    if (document.getElementById('inicio').style.display === 'none') return;   // entrou no jogo: para
    requestAnimationFrame(desenhar);
    const arte = capa.prontas[capa.quem], liso = arte && arte.spr.quadros > 8;
    if (!capa.dedo) {   // soltou: continua girando e vai parando (8 poses: encaixa numa pose; giro liso: depois de 3 s gira devagar sozinho)
      capa.pose += capa.vel; capa.vel *= CAPA.atrito;
      if (Math.abs(capa.vel) < 0.02) {
        capa.vel = 0;
        if (!liso) capa.pose += (Math.round(capa.pose) - capa.pose) * 0.3;
        else if (performance.now() - (capa.soltou || 0) > CAPA.parado) capa.pose += CAPA.sozinho * arte.spr.quadros / 72;
      }
    }
    const r = devicePixelRatio || 1, W = Math.round(cv.clientWidth * r), H = Math.round(cv.clientHeight * r);
    if (cv.width !== W || cv.height !== H) { cv.width = W; cv.height = H; }
    g.clearRect(0, 0, W, H);
    if (!arte || giro.hidden) return;
    const [qw, qh] = arte.spr.quadro, n = arte.spr.quadros, k = Math.min(H * 0.86 / qh, W * 0.9 / qw) * (ALTURA_CAPA[capa.quem] || 1);
    const q = ((Math.round(capa.pose) % n) + n) % n, px = W / 2, py = H * 0.9;
    pedestal(g, px, py, qw * k * 0.62, r);
    const col = arte.spr.colunas || n;
    g.drawImage(arte.img, q % col * qw, Math.floor(q / col) * qh, qw, qh, px - arte.spr.pe[0] * k, py - qh * k, qw * k, qh * k);
  };
  requestAnimationFrame(desenhar);
}
