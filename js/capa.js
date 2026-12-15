// Paraíso dos Mortos — abertura (Carlos 11/12):
// 1) barra de CARREGANDO com a porcentagem; 2) capa com o título e JOGAR (quem já jogou vê o personagem da última partida e gira ele);
// 3) modo de jogo (1 jogador / multiplayer, quadros desenhados); 4) escolha do personagem (3 fotos, o escolhido gira no meio);
// 5) arte com "carregando" por 5 s; 6) tela preta 1,5 s; 7) o jogo clareia em 3 s.
// Desenho do giro: assets/ui/capa-NOME.png, de frente girando para a direita: 8 poses (ferramentas/recortar_giro.py) ou
// giro liso tirado de vídeo, muitos quadros em grade (ferramentas/giro_video.py; Carlos 15/12: o de 8 poses parecia amador).
'use strict';
const CAPA = { pxPorVolta: 336, parado: 3000, sozinho: 0.05, atrito: 0.92, sombra: 0.32, arte: 5000, preto: 1500, clarear: 3000 };
const NOMES = { carlos: 'CARLOS', rafael: 'RAFAEL', leo: 'LÉO' };
const TITULOS = { inicio: 'PARAÍSO DOS MORTOS', modo: 'COMO VOCÊ QUER JOGAR?', personagem: 'ESCOLHA SEU PERSONAGEM' };
const capa = { artes: {}, prontas: {}, quem: null, pose: 0, vel: 0, dedo: null, modo: '1' };
capa.capaNaTela = new Promise(ok => { capa.abriu = ok; });

function mostrarCarga(p) {   // 0 a 100
  const v = Math.max(0, Math.min(100, Math.round(p)));
  document.getElementById('pct').textContent = v + '%';
  document.querySelector('#barra i').style.width = v + '%';
}

const desenhoUi = n => `assets/ui/${n}.${EXT_DESENHO}`;
const baixarImagem = src => new Promise((ok, erro) => { const i = new Image(); i.onload = () => ok(i); i.onerror = () => erro(src); i.src = src; });
function arteDoGiro(n) {   // baixa uma vez só
  // giro liso (folha pesada): primeiro o quadro de frente sozinho (leve, a capa abre rápido), a folha inteira chega depois e troca
  // (a folha só começa a baixar com a capa na tela, pra não dividir a internet com a barra de carregando, e fura a fila do cenário)
  return capa.artes[n] || (capa.artes[n] = buscar(`assets/ui/capa-${n}.json`, 'json').then(spr => {
    const inteira = () => carregar(desenhoUi(`capa-${n}`)).then(img => { capa.prontas[n] = { spr, img }; });
    if (!spr.frente) return inteira();
    capa.capaNaTela.then(() => baixarImagem(desenhoUi(`capa-${n}`))).then(img => { capa.prontas[n] = { spr, img }; }).catch(() => {});   // fora da fila do cenário
    return carregar(desenhoUi(`capa-${n}-frente`)).then(img => { if (!capa.prontas[n]) capa.prontas[n] = { spr: { ...spr, quadros: 1, colunas: 1 }, img }; });
  }).catch(() => { delete capa.artes[n]; }));
}
// personagem da última partida: baixa junto com o resto (só quem já jogou)
const personagemDaCapa = () => NOMES[perfil.personagem] ? perfil.personagem : 'rafael';
const jaJogou = () => perfil.partidas > 0 || !!lerSalvo(SALVO.chave);
// aoJogar(quem, salvo): salvo = jogo salvo pra continuar (ou nada = partida nova)
const carregarCapa = () => arteDoGiro(personagemDaCapa());

function abrirCapa(aoJogar) {
  const $ = id => document.getElementById(id), cartoes = document.querySelectorAll('.modo'), retratos = document.querySelectorAll('.retrato');
  const arte = $('arte').querySelector('img');
  capa.abriu();   // agora baixa o giro liso inteiro (arteDoGiro)
  // desenhos das próximas telas: baixam já com a capa na tela (fora da fila do cenário, pra não demorar)
  document.querySelectorAll('#pgModo img[data-ui]').forEach(i => { i.src = desenhoUi(i.dataset.ui); });
  retratos.forEach(b => { b.querySelector('img').src = desenhoUi(`retrato-${b.dataset.quem}`); });
  arte.src = desenhoUi('arte-carregando');
  const fichaDe = quem => {   // nome, barras (força, velocidade, resistência) e a passiva explicada
    const P = PASSIVAS[quem]; $('fNome').textContent = NOMES[quem];
    $('fBarras').innerHTML = [['FORÇA', 'forca'], ['VELOCIDADE', 'velocidade'], ['RESISTÊNCIA', 'resistencia']].map(([n, k]) => `<div class="barraF"><span>${n}</span><div><i style="width:${P[k]}%"></i></div><em>${P[k]}</em></div>`).join('');
    $('fLista').innerHTML = P.lista.map(t => `<li>${t}</li>`).join('');
  };
  const escolher = quem => {
    capa.quem = quem; capa.pose = 0; capa.vel = 0; arteDoGiro(quem);
    retratos.forEach(b => b.classList.toggle('sel', b.dataset.quem === quem)); fichaDe(quem);
  };
  const irPara = pg => {
    $('capa').dataset.pg = pg; $('titulo').textContent = TITULOS[pg]; $('aviso').textContent = '';
    $('voltar').hidden = $('proximo').hidden = pg === 'inicio';
    $('passo1').hidden = pg !== 'inicio'; $('pgModo').hidden = pg !== 'modo'; $('retratos').hidden = $('ficha').hidden = pg !== 'personagem';
    $('giro').hidden = !(pg === 'personagem' || (pg === 'inicio' && jaJogou()));
    if (pg === 'personagem') { escolher('rafael'); for (const n in NOMES) arteDoGiro(n); }   // chegou: o Rafael já vem escolhido
    if (pg === 'inicio') { capa.quem = personagemDaCapa(); capa.pose = 0; }
  };
  $('jogar').onclick = () => irPara('modo');
  $('voltar').onclick = () => irPara($('capa').dataset.pg === 'personagem' ? 'modo' : 'inicio');
  // jogo salvo deste modo (Carlos 14/12): ao tocar no modo pergunta CONTINUAR JOGO ou INICIAR NOVA PARTIDA
  let entrou = false;
  const entrar = (quem, salvo) => { if (entrou) return; entrou = true; $('proximo').onclick = null; $('escolhaSalvo').hidden = true; aoJogar(quem, salvo); };
  const novaPartida = () => {
    $('escolhaSalvo').hidden = true;
    if (capa.modo === 'multi') { $('aviso').textContent = 'Multiplayer chega em breve!'; return; }
    irPara('personagem');
  };
  const perguntar = () => {
    const s = jogoSalvo(capa.modo); if (!s) return false;
    $('nomeSalvo').textContent = nomeDoSalvo(s); $('escolhaSalvo').hidden = false;
    $('btContinuar').onclick = () => entrar(s.personagem || 'rafael', s);
    return true;
  };
  $('btNova').onclick = novaPartida;
  $('btFecharSalvo').onclick = () => { $('escolhaSalvo').hidden = true; };
  cartoes.forEach(b => { b.onclick = () => {
    capa.modo = b.dataset.modo; cartoes.forEach(c => c.classList.toggle('sel', c === b));
    $('aviso').textContent = capa.modo === 'multi' ? 'Multiplayer chega em breve!' : '';
    perguntar();
  }; });
  retratos.forEach(b => { b.onclick = () => escolher(b.dataset.quem); });
  $('proximo').onclick = () => {
    if ($('capa').dataset.pg === 'personagem') return entrar(capa.quem, null);
    if (!perguntar()) novaPartida();
  };
  $('carregando').hidden = true; $('capa').hidden = false; irPara('inicio'); ligarGiro();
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
    const [qw, qh] = arte.spr.quadro, n = arte.spr.quadros, k = Math.min(H * 0.94 / qh, W * 0.9 / qw);
    const q = ((Math.round(capa.pose) % n) + n) % n, px = W / 2, py = H * 0.97;
    g.fillStyle = `rgba(0,0,0,${CAPA.sombra})`; g.beginPath(); g.ellipse(px, py - 4 * r, qw * k * 0.36, qw * k * 0.08, 0, 0, Math.PI * 2); g.fill();
    const col = arte.spr.colunas || n;
    g.drawImage(arte.img, q % col * qw, Math.floor(q / col) * qh, qw, qh, px - arte.spr.pe[0] * k, py - qh * k, qw * k, qh * k);
  };
  requestAnimationFrame(desenhar);
}
