// Paraíso dos Mortos — menu de extras (☰): Música (ligar/desligar, volume), Câmera (perto/longe) e Controles (mover e mudar o tamanho dos botões).
// Tudo fica salvo no aparelho (localStorage).
'use strict';
(() => {
  const $ = id => document.getElementById(id);
  const CHAVE = 'paraiso-dos-mortos-config';
  const EDITAVEIS = ['correr', 'atacar', 'agachar', 'btMochila', 'btKit', 'mochila'];
  const NOMES = { correr: 'Correr', atacar: 'Atacar', agachar: 'Agachar', btMochila: 'Mochila', btKit: 'Caixinha de remédio', mochila: 'Barra de itens' };
  let cfg = { musica: { ativa: true, volume: 70 }, efeitos: { ...sonsCfg }, botoes: {}, camera: 0 };   // camera: -25 (25% mais perto) a +25 (25% mais longe), jogo.js redimensionar
  try { const s = JSON.parse(localStorage.getItem(CHAVE)); if (s) cfg = { ...cfg, ...s, musica: { ...cfg.musica, ...s.musica }, efeitos: { ...cfg.efeitos, ...s.efeitos } }; } catch (e) {}
  const aplicarEfeitos = () => { Object.assign(sonsCfg, cfg.efeitos); volumeSons(); };
  aplicarEfeitos();
  const textoCamera = v => v ? `${Math.abs(v)}% mais ${v < 0 ? 'perto' : 'longe'}` : 'Padrão';
  const aplicarCamera = () => { window.ajusteCamera = cfg.camera; try { redimensionar(); } catch (e) {} };   // antes do cenário carregar não dá: o jogo chama redimensionar quando começa
  aplicarCamera();
  const salvar = () => { try { localStorage.setItem(CHAVE, JSON.stringify(cfg)); } catch (e) {} };

  // ---------- música de fundo: as faixas se alternam, com fade in no começo e fade out no fim de cada uma ----------
  const FAIXAS = ['assets/musica/tema-1.mp3', 'assets/musica/tema-2.mp3'];
  const FADE = 3;   // segundos
  const musica = { faixas: [], atual: 0, tocando: false };
  // Carlos 18/12: música do MENU PRINCIPAL (Electro Zombies, sem os 25 s do começo; fade in curtinho e fade out no fim já no arquivo, e volta do começo).
  // Toca da capa até a partida começar; no volume padrão do menu (70) fica em 40%. Se o navegador não deixar tocar sozinho, começa no 1º toque.
  const MENU = { url: 'assets/musica/menu.mp3', volume: 0.4, padrao: 70 }; let menuA = null, somComecar = null;
  function tocarMenu() {
    if (musica.tocando || musica.saindo) return;
    if (!menuA) { menuA = new Audio(MENU.url); menuA.loop = true; menuA.preload = 'auto'; somComecar = ['comecar', 'comecar-impacto'].map(n => { const a = new Audio(`assets/sons/${n}.mp3`); a.preload = 'auto'; return a; }); }   // o grito e o impacto, juntos
    menuA.volume = Math.min(1, MENU.volume * cfg.musica.volume / MENU.padrao);
    if (!cfg.musica.ativa) { menuA.pause(); return; }
    menuA.play().catch(() => addEventListener('pointerdown', tocarMenu, { once: true, capture: true }));
  }
  async function carregarMusica() {
    for (const url of FAIXAS) {
      try {
        const r = await fetch(url); if (!r.ok) continue;
        const a = new Audio(URL.createObjectURL(await r.blob())); a.volume = 0;
        a.addEventListener('ended', proxima);
        musica.faixas.push(a); if (musica.faixas.length === 1) aplicarMusica();
      } catch (e) {}
    }
  }
  function proxima() {
    const n = musica.faixas.length; if (!n) return;
    musica.atual = (musica.atual + 1) % n;
    const a = musica.faixas[musica.atual]; a.currentTime = 0; a.volume = 0; aplicarMusica();
  }
  function aplicarMusica() {
    if (menuA && !musica.tocando && !musica.saindo) tocarMenu();
    const a = musica.faixas[musica.atual]; if (!a) return;
    if (cfg.musica.ativa && musica.tocando) a.play().catch(() => {}); else a.pause();
  }
  setInterval(() => {   // fade: volume sobe nos primeiros FADE s e desce nos últimos FADE s
    const a = musica.faixas[musica.atual]; if (!a || a.paused) return;
    const t = a.currentTime, d = a.duration;
    let f = Math.min(1, t / FADE);
    if (isFinite(d)) f = Math.min(f, Math.max(0, (d - t) / FADE));
    a.volume = Math.max(0, Math.min(1, f * cfg.musica.volume / 100));
  }, 50);
  window.__musica = { carregar: carregarMusica, comecar() {   // apertou pra começar a partida (qualquer modo, Carlos 18/12): a música do menu some num fade bem curtinho (0,3 s),
      musica.saindo = true;   // tocam o grito e o impacto juntos (80%) e a tela de carregamento fica sem música
      if (menuA && !menuA.paused) { const v0 = menuA.volume, t0 = performance.now(), f = setInterval(() => { const u = (performance.now() - t0) / 300; if (u >= 1) { menuA.pause(); clearInterval(f); } else menuA.volume = v0 * (1 - u); }, 20); }
      if (somComecar && sonsCfg.ativa) for (const s of somComecar) { s.volume = 0.8; s.currentTime = 0; s.play().catch(() => {}); }
    },
    tocar() { musica.tocando = true; if (menuA) menuA.pause(); aplicarMusica(); },   // a partida já está na tela: entra a música do jogo
    menu: tocarMenu, get cfg() { return cfg.musica; }, get estado() { const a = musica.faixas[musica.atual]; return a && { faixa: musica.atual, t: a.currentTime, dur: a.duration, vol: a.volume, pausada: a.paused, carregadas: musica.faixas.length }; } };

  // ---------- posição e tamanho dos botões ----------
  function aplicarBotao(id, b) {
    const el = $(id); if (!el) return;
    if (!b) { el.style.left = el.style.top = el.style.right = el.style.bottom = el.style.transform = ''; return; }
    el.style.left = b.x + 'px'; el.style.top = b.y + 'px'; el.style.right = el.style.bottom = 'auto';
    el.style.transform = `scale(${b.s})`;
  }
  const aplicarTodos = () => EDITAVEIS.forEach(id => aplicarBotao(id, cfg.botoes[id]));
  aplicarTodos();
  addEventListener('resize', () => {   // não deixa botão salvo sair da tela
    for (const id in cfg.botoes) { const b = cfg.botoes[id]; b.x = Math.min(b.x, innerWidth - 30); b.y = Math.min(b.y, innerHeight - 30); }
    aplicarTodos();
  });

  // ---------- menu ----------
  const menu = $('menu'), telaMenu = $('telaMenu');
  let tela = null, antes = 'inicio';   // "Voltar" da música volta pra tela de onde veio (extras ou opções da pausa)
  function mostrar(qual) {
    if (qual === 'volta') qual = antes;
    else if (qual === 'musica' || qual === 'camera') antes = tela || 'inicio';
    tela = qual;
    for (const s of telaMenu.querySelectorAll('[data-tela]')) s.hidden = s.dataset.tela !== qual;
    menu.classList.toggle('aberto', !!qual);
    if (qual === 'camera') { $('camAjuste').value = cfg.camera; $('camAjusteN').textContent = textoCamera(cfg.camera); }
    if (qual === 'musica') { $('musAtiva').checked = cfg.musica.ativa; $('musVol').value = cfg.musica.volume; $('musVolN').textContent = cfg.musica.volume; $('efeAtiva').checked = cfg.efeitos.ativa; $('efeVol').value = cfg.efeitos.volume; $('efeVolN').textContent = cfg.efeitos.volume; }
  }
  window.__menu = { mostrar };   // pausa (salvar.js)
  $('btMenu').addEventListener('pointerdown', e => { e.preventDefault(); e.stopPropagation(); mostrar(menu.classList.contains('aberto') ? null : 'inicio'); });
  menu.addEventListener('pointerdown', e => { if (e.target === menu) mostrar(null); e.stopPropagation(); });
  telaMenu.addEventListener('click', e => {
    const b = e.target.closest('[data-ir]'); if (!b) return;
    if (b.dataset.ir === 'controles') return editar();
    mostrar(b.dataset.ir || null);
  });
  $('musAtiva').addEventListener('change', e => { cfg.musica.ativa = e.target.checked; salvar(); aplicarMusica(); });
  $('musVol').addEventListener('input', e => { cfg.musica.volume = +e.target.value; $('musVolN').textContent = e.target.value; salvar(); aplicarMusica(); });
  $('camAjuste').addEventListener('input', e => { cfg.camera = +e.target.value; $('camAjusteN').textContent = textoCamera(cfg.camera); salvar(); aplicarCamera(); });
  $('efeAtiva').addEventListener('change', e => { cfg.efeitos.ativa = e.target.checked; salvar(); aplicarEfeitos(); });
  $('efeVol').addEventListener('input', e => { cfg.efeitos.volume = +e.target.value; $('efeVolN').textContent = e.target.value; salvar(); aplicarEfeitos(); });
  addEventListener('keydown', e => { if (e.code === 'Escape' && menu.classList.contains('aberto')) mostrar(null); });

  // ---------- editor de controles ----------
  const ed = $('editor'), ferr = $('ferramentas');
  let rascunho = null, sel = null, arrasto = null;
  const caixaDe = id => { const r = $(id).getBoundingClientRect(); return r; };
  function atual(id) {   // posição/tamanho atual (salvo ou o padrão do CSS)
    if (rascunho[id]) return rascunho[id];
    const el = $(id), s = 1; el.style.transform = el.style.transform || '';
    const r = el.getBoundingClientRect();
    return { x: r.left, y: r.top, s };
  }
  function editar() {
    mostrar(null); rascunho = JSON.parse(JSON.stringify(cfg.botoes)); sel = null;
    document.body.classList.add('editando'); ed.hidden = false; marcar();
  }
  function sair(guardar) {
    if (guardar) { cfg.botoes = rascunho; salvar(); }
    rascunho = null; sel = null; arrasto = null; document.body.classList.remove('editando'); ed.hidden = true; ferr.hidden = true;
    aplicarTodos(); marcar();
  }
  function marcar() {
    for (const id of EDITAVEIS) $(id).classList.toggle('selecionado', id === sel);
    if (!sel) { ferr.hidden = true; $('edDica').textContent = 'Toque num botão pra mover ou mudar o tamanho'; return; }
    const b = atual(sel); $('edDica').textContent = `${NOMES[sel]}: arraste pra mover`;
    $('edTam').textContent = Math.round(b.s * 100) + '%';
    ferr.hidden = false;
    const r = caixaDe(sel);   // ferramentas perto do botão, sem sair da tela
    const fw = ferr.offsetWidth, fh = ferr.offsetHeight;
    let x = r.left + r.width / 2 - fw / 2, y = r.top - fh - 8;
    if (y < 50) y = r.bottom + 8;
    ferr.style.left = Math.max(6, Math.min(innerWidth - fw - 6, x)) + 'px'; ferr.style.top = Math.max(50, Math.min(innerHeight - fh - 6, y)) + 'px';
  }
  function fixar(id) {   // passa o botão pra posição absoluta (left/top) antes de mexer
    if (rascunho[id]) return rascunho[id];
    const el = $(id), r = el.getBoundingClientRect();
    el.style.transform = 'scale(1)';
    const w = el.offsetWidth, h = el.offsetHeight;
    // left/top do elemento sem escala: centro da caixa visível menos metade do tamanho
    const b = { x: r.left + r.width / 2 - w / 2, y: r.top + r.height / 2 - h / 2, s: 1 };
    rascunho[id] = b; aplicarBotao(id, b); return b;
  }
  // no modo edição os toques nos botões não chegam no jogo
  addEventListener('pointerdown', e => {
    if (!rascunho) return;
    const el = e.target.closest(EDITAVEIS.map(i => '#' + i).join(','));
    if (el) {
      e.preventDefault(); e.stopPropagation();
      sel = el.id; const b = fixar(sel);
      arrasto = { id: e.pointerId, x0: e.clientX, y0: e.clientY, bx: b.x, by: b.y };
      marcar();
    } else if (!e.target.closest('#editor, #ferramentas')) { e.stopPropagation(); sel = null; marcar(); }
  }, true);
  addEventListener('pointermove', e => {
    if (!arrasto || e.pointerId !== arrasto.id) return;
    const b = rascunho[sel], el = $(sel);
    b.x = Math.max(-el.offsetWidth / 2, Math.min(innerWidth - el.offsetWidth / 2, arrasto.bx + e.clientX - arrasto.x0));
    b.y = Math.max(-el.offsetHeight / 2, Math.min(innerHeight - el.offsetHeight / 2, arrasto.by + e.clientY - arrasto.y0));
    aplicarBotao(sel, b); marcar();
  }, true);
  const solta = e => { if (arrasto && e.pointerId === arrasto.id) arrasto = null; };
  addEventListener('pointerup', solta, true); addEventListener('pointercancel', solta, true);
  function tamanho(d) {
    if (!sel) return; const b = fixar(sel);
    b.s = Math.round(Math.max(0.5, Math.min(2, b.s + d)) * 10) / 10; aplicarBotao(sel, b); marcar();
  }
  $('edMenos').addEventListener('click', () => tamanho(-0.1));
  $('edMais').addEventListener('click', () => tamanho(0.1));
  $('edCancelar').addEventListener('click', () => sair(false));
  $('edSalvar').addEventListener('click', () => sair(true));
  $('edPadrao').addEventListener('click', () => { rascunho = {}; sel = null; EDITAVEIS.forEach(id => aplicarBotao(id, null)); marcar(); });
})();
