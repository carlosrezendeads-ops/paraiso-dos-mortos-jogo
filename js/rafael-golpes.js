// RAFAEL: golpe de correr e segurar e a finalização do especial (Carlos 26/12). O combo (3º golpe de cano/taco = tacada) fica em zumbis.js golpearZumbis.
//
// CANO SERRA: correndo com o cano (ou o taco) na mão, segura o atacar 1,5 s e solta (leo.js atualizarVoadora): o Rafael joga a arma girando
// na vertical igual uma serra no zumbi mais perto; ela parte o zumbi AO MEIO (folha zumbi-TIPO-partido: as metades caem e fica a poça)
// e volta girando pra mão dele. O chefão só leva dano. Sem zumbi perto: vai reto SERRA.longe m e volta.
//
// TERREMOTO (finalização do TORNADO, especial.js): no fim do giro ele bate o cano no chão com as duas mãos; o chão treme e racha num raio
// de 5 m: todo zumbi ali cai morto. O chefão só leva TERRA.chefao de dano. Enquanto isso ninguém atinge o Rafael (rafaelTravado).

const SERRA = { mira: 10, vel: 15, volta: 17, longe: 8, gira: 30, altura: 1.1, tamanho: 1.3, chefao: 0.08, quadro: 0.09 };
const serra = { voo: null };
const ARMA_SERRA = { ...ARMAS.soco, nome: 'serra', tempo: 0.45, pose: 'arremessando', arremesso: true, aoGolpe: () => soltarSerra() };

const TERRA = { raio: 5, dura: 1.5, bate: 0.75, quadros: 10, chefao: 0.08, rachas: 14, poeira: 1.4 };
const rafaelFim = { ativo: null, ondas: [] };
const rafaelTravado = () => !!rafaelFim.ativo || geiserTravado();   // geiserTravado: cravando o cano no especial 2 (rafael-geiser.js)

function podeSerra() { return personagem === 'rafael' && raf.correndo && (raf.naMao === 'cano' || raf.naMao === 'taco') && !esp.ativo && !rafaelFim.ativo && !serra.voo && !(raf.tonto > 0); }
function comecarSerra() {   // leo.js atualizarVoadora: soltou o botão carregado
  if (raf.naMao !== 'cano' && raf.naMao !== 'taco') return;
  let alvo = null, melhor = SERRA.mira;
  for (const z of zumbis) { if (!apanhavel(z)) continue; const d = Math.hypot(z.x - raf.x, z.y - raf.y); if (d < melhor && linhaLivre(raf.x, raf.y, z.x, z.y)) { melhor = d; alvo = z; } }
  if (alvo) virarPro(alvo);
  raf.soco = { t: 0, arma: ARMA_SERRA, alvo: null, serraAlvo: alvo }; raf.guarda = 0; carregarPocaSangue();
}
function comecarSerraDoCombo() {   // passivas.js golpeDeCombo: o golpe depois das 2 mortes (precisa do cano/taco na mão e de um zumbi até SERRA.mira m)
  if (personagem !== 'rafael' || raf.naMao !== 'cano' && raf.naMao !== 'taco' || serra.voo) return false;
  if (!zumbis.some(z => apanhavel(z) && Math.hypot(z.x - raf.x, z.y - raf.y) < SERRA.mira && linhaLivre(raf.x, raf.y, z.x, z.y))) return false;
  comecarSerra(); return true;
}
function soltarSerra() {   // jogo.js: o braço solta a arma
  const S = raf.soco; if (!S || serra.voo) return;
  const [fx, fy] = frenteDoRafael(), z = S.serraAlvo && S.serraAlvo.estado !== 'morto' ? S.serraAlvo : null;
  serra.voo = { x: raf.x, y: raf.y, alvo: z, fx, fy, ida: true, andou: 0, ang: 0, arma: raf.naMao, slot: raf.slotMao };
  raf.naMao = null; raf.slotMao = null; desenharMochila();
  tocarSom('vento', 1, null, 0.7);
}
function atualizarSerra(dt) {
  const V = serra.voo; if (!V) return;
  V.ang += SERRA.gira * dt;
  if (Math.floor(V.ang / Math.PI) !== Math.floor((V.ang - SERRA.gira * dt) / Math.PI)) tocarSom('vento', 0.35, V, 1.6);   // o zunido girando
  if (V.ida) {
    if (V.alvo && (V.alvo.estado === 'morto' || V.alvo.partido)) V.alvo = null;
    const tx = V.alvo ? V.alvo.x : null, ty = V.alvo ? V.alvo.y : null;
    let dx = V.fx, dy = V.fy;
    if (V.alvo) { const d = Math.hypot(tx - V.x, ty - V.y) || 1; dx = (tx - V.x) / d; dy = (ty - V.y) / d; V.fx = dx; V.fy = dy; }
    const p = SERRA.vel * dt; V.x += dx * p; V.y += dy * p; V.andou += p;
    if (V.alvo && Math.hypot(V.alvo.x - V.x, V.alvo.y - V.y) < 0.45) { serrarZumbi(V.alvo); V.ida = false; }
    else if (V.andou > (V.alvo ? SERRA.mira * 1.5 : SERRA.longe) || dentroDeSolido(V.x, V.y)) V.ida = false;
    return;
  }
  const dx = raf.x - V.x, dy = raf.y - V.y, d = Math.hypot(dx, dy), p = SERRA.volta * dt;   // volta pra mão
  if (d <= p + 0.3 || raf.morto) {
    serra.voo = null;
    if (!raf.morto && !raf.naMao && V.slot != null && inv[V.slot] === V.arma) { porNaMao(V.slot); desenharMochila(); }
    tocarSom('pegar', 0.7, null, 0.8); return;
  }
  V.x += dx / d * p; V.y += dy / d * p;
}
function serrarZumbi(z) {
  tocarSom('soco', 1, z, 0.7); tocarSom('zmorte', 0.8, z); tremor = Math.max(tremor, 0.3);
  if (ZTIPOS[z.tipo].chefe) { z.dano = Math.min(0.999, z.dano + SERRA.chefao); z.brilho = CHEFE.brilho; return; }
  const nx = serra.voo.fx, ny = serra.voo.fy;
  z.daSerra = true;
  if (z.tipo === 'menino') { voarComoFuriaDoLeo(z, nx, ny); return; }   // Carlos 26/12: o menino não parte, voa longe igual o soco do especial do Léo
  for (let i = 0; i < 4; i++) sangrar(z.x, z.y, nx * (0.5 + Math.random()), ny * (0.5 + Math.random()) + (Math.random() - 0.5), true);   // muito sangue
  z.choque = null; z.decap = null; z.acao = null; z.chao = null; z.partido = true;
  creditarMorte(z); z.dano = 1; morrerZumbi(z);
  setTimeout(() => { if (zumbis.includes(z)) pocaDeSangue(z.x, z.y, 0.85); }, 450);   // as metades caíram: a poça
}
// o mesmo voo do menino no soco da FÚRIA do Léo (zumbis.js golpearUm): distância do 3º soco x longe da fúria, mais rápido
function voarComoFuriaDoLeo(z, nx, ny) {
  const CB = PASSIVAS.leo.combo, L = ESP_CFG.leo, r = L.rapido.menino * L.menino.rapido;
  sangrar(z.x, z.y, nx, ny, true);
  z.choque = null; z.decap = null; z.chao = null; creditarMorte(z);
  z.dano = 0.999; z.quadro = 0;
  z.acao = { tipo: 'apanha', empurra: CB.recuo / ZCFG.empurrao * L.longe.menino * L.menino.longe, dura: CB.dura / r, rapido: r, sobe: CB.sobe, morteDepois: true, t: 0, nx: -nx, ny: -ny };   // n aponta pra quem bateu (igual golpearUm)
}
// zumbis.js figuraZumbi: o zumbi partido ao meio (8 quadros: corta, abre, caem, poça), depois some aos poucos
function figuraPartido(z, T) {
  const D = ZFOL[T.partido]; if (!D || !D.img) return null;
  const q = Math.min(7, Math.floor(z.t / SERRA.quadro));
  const resto = z.t > ZCFG.esqueleto ? { alfa: Math.max(0, 1 - (z.t - ZCFG.esqueleto) / ZCFG.viraEsqueleto) } : {};
  return { spr: D.spr, img: D.img, quadro: q, escala: (T.escala || 1) * (D.spr.escala || 1), linha: 0, espelhar: z.espelho, x: z.x, y: z.y, ...resto };
}
function desenharSerra() {   // por cima das figuras (jogo.js): a arma girando no ar
  const V = serra.voo; if (!V) return;
  const img = imgArma(V.arma), m = C.px_por_metro, [x, y] = telaDe(V.x, V.y, SERRA.altura), L = SERRA.tamanho * m;
  ctx.save(); ctx.translate(x, y);
  ctx.globalAlpha = 0.25; ctx.strokeStyle = '#dfe6ea'; ctx.lineWidth = 0.05 * m; ctx.beginPath(); ctx.arc(0, 0, L / 2, 0, Math.PI * 2); ctx.stroke();   // o borrão da roda girando
  ctx.globalAlpha = 1; ctx.rotate(V.ang);
  if (img && img.complete) ctx.drawImage(img, -L / 2, -L / 2 * img.height / img.width, L, L * img.height / img.width);
  else { ctx.fillStyle = '#8a8f93'; ctx.fillRect(-L / 2, -0.04 * m, L, 0.08 * m); }
  ctx.restore();
}
const IMG_ARMA = {};
function imgArma(n) { if (!IMG_ARMA[n]) { IMG_ARMA[n] = new Image(); IMG_ARMA[n].src = `assets/ui/${n}.${EXT_DESENHO}`; } return IMG_ARMA[n]; }

// ---------- TERREMOTO ----------
function comecarTerremoto() {   // especial.js: acabou o TORNADO
  if (raf.morto) return;
  rafaelFim.ativo = { t: 0, bateu: false, mao: raf.slotMao, arma: raf.naMao };
  raf.soco = null; raf.chute = null; tocarSom('grito', 0.8, null, 0.9);
}
function atualizarTerremoto(dt) {
  for (let i = rafaelFim.ondas.length - 1; i >= 0; i--) { const o = rafaelFim.ondas[i]; o.t += dt; for (const p of o.poeira) { p.t += dt; p.z += p.vz * dt; p.vz -= 6 * dt; } if (o.t > 2.5) rafaelFim.ondas.splice(i, 1); }
  const A = rafaelFim.ativo; if (!A) return;
  if (raf.morto) { rafaelFim.ativo = null; return; }
  A.t += dt;
  if (!A.bateu && A.t >= TERRA.bate) { A.bateu = true; bateuNoChao(); }
  if (A.t >= TERRA.dura) rafaelFim.ativo = null;
}
function bateuNoChao() {
  tremor = Math.max(tremor, 1.2); vibrar(200); tocarSom('explosao', 1, null, 0.55); tocarSom('soco', 1, null, 0.5);
  fazerBarulho(raf.x, raf.y, ZCFG.barulho.tiro);
  const rachas = [], poeira = [];
  for (let i = 0; i < TERRA.rachas; i++) {   // rachaduras saindo do Rafael, em zigue-zague
    const a = i / TERRA.rachas * Math.PI * 2 + Math.random() * 0.3, pts = [[0, 0]]; let r = 0;
    while (r < TERRA.raio) { r += 0.25 + Math.random() * 0.35; const b = a + (Math.random() - 0.5) * 0.35; pts.push([Math.cos(b) * Math.min(r, TERRA.raio), Math.sin(b) * Math.min(r, TERRA.raio)]); }
    rachas.push(pts);
  }
  for (let i = 0; i < 40; i++) { const a = Math.random() * Math.PI * 2, r = Math.random() * TERRA.raio; poeira.push({ x: raf.x + Math.cos(a) * r, y: raf.y + Math.sin(a) * r, z: 0, vz: 1 + Math.random() * 2, t: -r / 12, s: 0.25 + Math.random() * 0.35 }); }
  rafaelFim.ondas.push({ x: raf.x, y: raf.y, t: 0, rachas, poeira });
  for (const z of [...zumbis]) {
    if (z.estado === 'morto' || z.porta || z.levado) continue;
    const d = Math.hypot(z.x - raf.x, z.y - raf.y); if (d > TERRA.raio) continue;
    if (ZTIPOS[z.tipo].chefe) { z.dano = Math.min(0.999, z.dano + TERRA.chefao); z.brilho = CHEFE.brilho; continue; }
    setTimeout(() => {   // a onda chega primeiro em quem está perto
      if (z.estado === 'morto' || !zumbis.includes(z)) return;
      z.choque = null; z.decap = null; z.acao = null; z.chao = null; z.espera = 0;
      creditarMorte(z); z.dano = 1; sangrar(z.x, z.y, 0, 0); morrerLimpo(z);
    }, d / 12 * 1000);
  }
}
const quadroDoTerremoto = t => Math.min(TERRA.quadros - 1, Math.floor(t / TERRA.dura * TERRA.quadros));
// jogo.js: a pose (folha 'finalizacao' do Rafael; sem ela, a batida do cano)
function poseDoFimRafael() {
  const A = rafaelFim.ativo; if (!A) return null;
  if (FOL.finalizacao) return ['finalizacao', quadroDoTerremoto(A.t)];
  return ['batendo-cano', Math.min(3, Math.floor(A.t / TERRA.bate * 3))];
}
function desenharTerremoto() {   // no chão (jogo.js), depois das manchas: rachaduras, onda e poeira
  if (!rafaelFim.ondas.length) return;
  const m = C.px_por_metro;
  for (const o of rafaelFim.ondas) {
    const some = Math.max(0, Math.min(1, (2.5 - o.t) / 0.8)), cresce = Math.min(1, o.t / 0.35);
    ctx.save(); ctx.strokeStyle = `rgba(28,20,14,${0.7 * some})`; ctx.lineWidth = 0.03 * m; ctx.lineJoin = 'round';
    for (const pts of o.rachas) {
      ctx.beginPath(); const n = Math.max(2, Math.ceil(pts.length * cresce));
      for (let i = 0; i < n; i++) { const [sx, sy] = telaDe(o.x + pts[i][0], o.y + pts[i][1]); i ? ctx.lineTo(sx, sy) : ctx.moveTo(sx, sy); }
      ctx.stroke();
    }
    const R = TERRA.raio * Math.min(1, o.t / 0.42);   // a onda de choque correndo pelo chão
    if (o.t < 0.6) { ctx.strokeStyle = `rgba(210,190,150,${0.7 * (1 - o.t / 0.6)})`; ctx.lineWidth = 0.18 * m; caminhoDoCirculo(o.x, o.y, R); ctx.stroke(); }
    for (const p of o.poeira) {
      if (p.t < 0) continue; const [sx, sy] = telaDe(p.x, p.y, Math.max(0, p.z)), a = Math.max(0, 0.55 * (1 - p.t / TERRA.poeira));
      if (!a) continue; ctx.fillStyle = `rgba(150,130,105,${a})`; ctx.beginPath(); ctx.arc(sx, sy, p.s * m * (1 + p.t), 0, Math.PI * 2); ctx.fill();
    }
    ctx.restore();
  }
}
function prepararGolpesRafael() { zerarGeiser(); serra.voo = null; rafaelFim.ativo = null; rafaelFim.ondas.length = 0; }
