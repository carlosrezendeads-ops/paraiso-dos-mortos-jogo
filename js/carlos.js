// Paraíso dos Mortos — FINALIZAÇÃO DO ESPECIAL DO CARLOS (Carlos 23/12), como a do Lucca: acabou o Velho Oeste, ele joga pra cima e pra frente
// (FIM.dist m) um boneco de pano amarrado num barril de pólvora (a ISCA). Os zumbis até FIM.atrai m largam tudo e se amontoam em volta dela.
// FIM.espera s depois de ela cair, o Carlos aponta a pistola pro barril e atira: EXPLOSÃO enorme, e todo zumbi até FIM.raio m espirra sangue,
// voa e cai virando esqueleto (poderes.js jogarVirandoEsqueleto, igual à cúpula do Lucca); o chefão perde FIM.chefao da vida. Não pega no Carlos
// nem nos amigos. Do arremesso até a explosão ninguém atinge o Carlos (jogo.js rafaelApanha) e ele fica parado.
// Desenho da isca: assets/objetos/isca.png (2 quadros: em pé no chão, voando). Usa raf, zumbis, ctx, telaDe, C, FOL (folhas arremessando/atirando).
'use strict';

const FIM = {
  arremesso: 0.7,     // s da pose de arremesso (folha 'arremessando')
  voo: 0.8, dist: 5, arco: 2.6, mao: 1.7,   // s no ar; m na frente; m que sobe a mais no meio; m da mão
  espera: 4,          // s com a isca no chão, juntando zumbi
  mira: 0.45,         // s apontando antes do tiro
  depois: 0.7,        // s parado depois da explosão (ainda intocável)
  atrai: 30,          // m: zumbi até essa distância vai pra isca
  raio: 15,           // m da explosão
  chefao: 0.08, joga: 2.5, voa: 0.5, sobe: 0.8,   // como a cúpula do Lucca: chefão perde 8%; o zumbi voa 2,5 m
  marca: 25,          // s da marca queimada no chão
};
const carlosFim = { ativo: null, explosoes: [], marcas: [] };
const carlosTravado = () => !!carlosFim.ativo;
let FOLISCA = null;
const carregarIsca = async () => { try { const [spr, img] = await Promise.all([buscar('assets/objetos/isca.json', 'json'), carregar(`assets/objetos/isca.${EXT_DESENHO}`)]); FOLISCA = { spr, img }; } catch (e) {} };

function comecarFimCarlos() {
  if (raf.morto) return;
  // pra onde joga: das 16 direções, a que cai perto de mais zumbis; empate: a mais de lado na tela (pra cima/baixo da tela a isca some da vista)
  let melhor = null;
  for (let i = 0; i < 16; i++) {
    const a = i * Math.PI / 8, fx = Math.cos(a), fy = Math.sin(a);
    let d = FIM.dist; for (let s = 0.5; s <= FIM.dist; s += 0.25) if (dentroDeSolido(raf.x + fx * s, raf.y + fy * s)) { d = Math.max(1.5, s - 0.4); break; }   // parede no caminho: cai antes
    const x = raf.x + fx * d, y = raf.y + fy * d, tx = fx * EX[0] + fy * EY[0], ty = fx * EX[1] + fy * EY[1];
    let n = 0; for (const z of zumbis) if (z.estado !== 'morto' && !z.porta && Math.hypot(z.x - x, z.y - y) < 7) n++;
    const nota = n + d - 3 * Math.abs(ty) / (Math.hypot(tx, ty) || 1);
    if (!melhor || nota > melhor.nota) melhor = { nota, fx, fy, d };
  }
  const { fx, fy, d } = melhor;
  carlosFim.ativo = { t: 0, fx, fy, alvo: [raf.x + fx * d, raf.y + fy * d], isca: null, atirou: false, mao: raf.slotMao };
  raf.soco = null; raf.chute = null; raf.fimRajada = null; raf.naMao = null; virarPro({ x: raf.x + fx, y: raf.y + fy });
  tocarSom('grito', 0.7, null, 1.1);
}
// a isca no chão (os zumbis vão pra ela: zumbis.js)
const iscaDoCarlos = () => { const A = carlosFim.ativo; return A && A.isca && A.isca.pousou && !A.atirou ? A.isca : null; };

function atualizarFimCarlos(dt) {
  for (let i = carlosFim.explosoes.length - 1; i >= 0; i--) { const e = carlosFim.explosoes[i]; e.t += dt; for (const p of e.pedacos) { p.t += dt; p.x += p.vx * dt; p.y += p.vy * dt; p.vz -= 14 * dt; p.z = Math.max(0, p.z + p.vz * dt); } if (e.t > 4) carlosFim.explosoes.splice(i, 1); }
  for (let i = carlosFim.marcas.length - 1; i >= 0; i--) if ((carlosFim.marcas[i].t += dt) > FIM.marca) carlosFim.marcas.splice(i, 1);
  const A = carlosFim.ativo; if (!A) return;
  if (raf.morto) { carlosFim.ativo = null; return; }
  const antes = A.t; A.t += dt; const solta = FIM.arremesso * GRA.solta;
  if (antes < solta && A.t >= solta) { const [ax, ay] = A.alvo; A.isca = { x0: raf.x + A.fx * 0.4, y0: raf.y + A.fy * 0.4, x: raf.x, y: raf.y, z: FIM.mao, ax, ay, t: 0, pousou: false }; tocarSom('chute', 0.6, null, 0.8); }
  const I = A.isca;
  if (I && !I.pousou) {
    I.t += dt; const u = Math.min(1, I.t / FIM.voo);
    I.x = I.x0 + (I.ax - I.x0) * u; I.y = I.y0 + (I.ay - I.y0) * u; I.z = FIM.mao * (1 - u) + FIM.arco * 4 * u * (1 - u);
    if (u >= 1) { I.pousou = true; I.z = 0; I.chao = A.t; tocarSom('chute', 0.9, I, 0.6); tremor = Math.max(tremor, 0.15); fazerBarulho(I.x, I.y, FIM.atrai); }
  }
  if (I && I.pousou && !A.atirou) {
    const falta = I.chao + FIM.espera - A.t;
    if (falta <= FIM.mira) { virarPro(I); raf.naMao = 'pistola'; }   // aponta a pistola pro barril
    if (falta <= 0) { A.atirou = true; A.tiro = A.t; tocarSom('tiro', 1); explodirBarril(I.x, I.y); }
  }
  if (A.atirou && A.t >= A.tiro + FIM.depois) { carlosFim.ativo = null; if (A.mao != null && inv[A.mao]) porNaMao(A.mao); else { raf.naMao = null; raf.slotMao = null; } desenharMochila(); }   // volta a arma que estava na mão
}

function explodirBarril(x, y) {
  for (const z of [...zumbis]) if (z.estado !== 'morto' && Math.hypot(z.x - x, z.y - y) <= FIM.raio) jogarVirandoEsqueleto(z, x, y, FIM);
  tremor = Math.max(tremor, 2.2); if (typeof vibrar === 'function') vibrar(900);
  tocarSom('explosao', 1, null, 0.55); tocarSom('explosao', 1, null, 0.4); if (typeof tocarArquivo === 'function') tocarArquivo('impacto', 1);
  const pedacos = [];
  for (let i = 0; i < 70; i++) { const a = Math.random() * 6.283, v = 4 + Math.random() * 14; pedacos.push({ x, y, z: 0.5, vx: Math.cos(a) * v, vy: Math.sin(a) * v, vz: 4 + Math.random() * 10, t: 0, brasa: i % 3 !== 0, tam: 0.06 + Math.random() * 0.12 }); }
  const fumaca = []; for (let i = 0; i < 26; i++) fumaca.push({ a: Math.random() * 6.283, r: Math.random() * 2.5, vz: 1.5 + Math.random() * 2.5, tam: 1.2 + Math.random() * 1.6, atraso: Math.random() * 0.5 });
  carlosFim.explosoes.push({ x, y, t: 0, pedacos, fumaca });
  carlosFim.marcas.push({ x, y, t: 0 });
  if (typeof juntos !== 'undefined' && juntos.ativo) avisarMundo({ t: 'CB', x: cm(x), y: cm(y) });   // os amigos veem a explosão (quem mata é quem jogou)
}
function barrilDoAmigo(r) {   // recado 'CB' (juntos.js): só o desenho, o tremor e o som
  const x = r.x / 100, y = r.y / 100; tremor = Math.max(tremor, 1.4); tocarSom('explosao', 1, { x, y }, 0.5);
  carlosFim.explosoes.push({ x, y, t: 0, pedacos: [], fumaca: [] }); carlosFim.marcas.push({ x, y, t: 0 });
}

// zumbi indo pra isca (zumbis.js): anda até ficar amontoado em volta, de braços esticados pra ela, sem atacar ninguém
function andarAteIsca(z, I, dt, T) {
  const dx = I.x - z.x, dy = I.y - z.y, d = Math.hypot(dx, dy) || 1, para = 0.6 + ((z.x * 7.13 + z.y * 3.7) % 1 + 1) % 1 * 1.6;
  z.estado = 'cacando'; z.pronto = 0; let andou = 0;
  if (d > para) { const ax = z.x, ay = z.y, v = Math.min(velZumbi(T) * (z.doChao ? CHAO.corre : 1) * dt, d - para); z.x += dx / d * v; z.y += dy / d * v; resolver(z, ZCFG.raio); andou = Math.hypot(z.x - ax, z.y - ay); }
  [z.dir, z.espelho] = direcaoDoMundo(dx, dy); z.encarando = andou === 0;
  z.dist += andou; z.quadro = andou > 0 ? 1 + Math.floor(z.dist / T.passo) % 4 : 0;
}

// pose do Carlos (jogo.js): arremesso, depois parado; na mira e no tiro, a folha 'atirando'
function poseDoFimCarlos() {
  const A = carlosFim.ativo; if (!A) return null;
  if (A.t < FIM.arremesso && FOL.arremessando) return ['arremessando', quadroDoArremesso(A.t / FIM.arremesso)];
  const I = A.isca, falta = I && I.pousou ? I.chao + FIM.espera - A.t : 9;
  if (A.atirou && FOL.atirando) return ['atirando', A.t - A.tiro < 0.12 ? QTIRO.coice : A.t - A.tiro < 0.3 ? QTIRO.volta : QTIRO.mira];
  if (falta <= FIM.mira && FOL.atirando) return ['atirando', QTIRO.mira];
  return null;
}

// a isca: voando (girando) ou em pé no chão, com sombra
function desenharIsca() {
  const A = carlosFim.ativo, I = A && A.isca; if (!I || A.atirou) return;
  const m = C.px_por_metro, [sx, sy] = telaDe(I.x, I.y), [, ty] = telaDe(I.x, I.y, I.z);
  ctx.fillStyle = 'rgba(0,0,0,.35)'; ctx.beginPath(); ctx.ellipse(sx, sy, 0.55 * m, 0.27 * m, 0, 0, 7); ctx.fill();
  const pisca = I.pousou && (I.chao + FIM.espera - A.t) < 1.2 && Math.sin(A.t * 30) > 0;   // pavio aceso piscando no fim
  if (FOLISCA) {
    const S = FOLISCA.spr, [w, h] = S.quadro, k = 1.75 * m / h;   // o boneco do tamanho de um homem (~1,7 m)
    if (I.pousou) ctx.drawImage(FOLISCA.img, 0, 0, w, h, sx - S.pe[0] * k, ty - S.pe[1] * k, w * k, h * k);
    else { ctx.save(); ctx.translate(sx, ty - 0.6 * m); ctx.rotate(Math.sin(I.t * 11) * 0.5); ctx.drawImage(FOLISCA.img, w, 0, w, h, -w * k / 2, -h * k / 2, w * k, h * k); ctx.restore(); }   // voando: balança os braços e pernas
  } else {   // sem o desenho: um barril simples
    ctx.fillStyle = '#6b4424'; ctx.fillRect(sx - 0.22 * m, ty - 0.7 * m, 0.44 * m, 0.7 * m); ctx.fillStyle = '#c9b48a'; ctx.beginPath(); ctx.arc(sx, ty - 0.95 * m, 0.2 * m, 0, 7); ctx.fill();
  }
  if (pisca || (I.pousou && Math.random() < 0.3)) { const [px, py] = telaDe(I.x, I.y, 1.0); ctx.save(); ctx.globalCompositeOperation = 'lighter'; ctx.fillStyle = 'rgba(255,200,80,.9)'; ctx.beginPath(); ctx.arc(px, py, 3 + Math.random() * 3, 0, 7); ctx.fill(); ctx.restore(); }
}
// manchas redondas prontas (feitas uma vez): fumaça, as camadas da bola de fogo e a marca queimada; a cada quadro só drawImage
const BOLAS = {};
function bola(nome, cores) {
  if (BOLAS[nome]) return BOLAS[nome];
  const c = document.createElement('canvas'); c.width = c.height = 128; const g = c.getContext('2d'), gr = g.createRadialGradient(64, 64, 0, 64, 64, 64);
  cores.forEach(([p, cor]) => gr.addColorStop(p, cor)); g.fillStyle = gr; g.fillRect(0, 0, 128, 128); return BOLAS[nome] = c;
}
const FUMACA = () => bola('fumaca', [[0, 'rgba(60,52,48,1)'], [1, 'rgba(60,52,48,0)']]);
const MARCA = () => bola('marca', [[0, 'rgba(10,6,4,1)'], [0.5, 'rgba(25,15,10,.7)'], [1, 'rgba(30,20,10,0)']]);
const FOGO = [[1, '255,80,20'], [0.72, '255,150,40'], [0.45, '255,220,120'], [0.22, '255,255,240']].map(([k, c]) => [k, bola('fogo' + k, [[0, `rgba(${c},.95)`], [1, `rgba(${c},0)`]])]);
// marca queimada no chão (camada do chão, jogo.js)
function desenharMarcasCarlos() {
  for (const k of carlosFim.marcas) {
    const [x, y] = telaDe(k.x, k.y), r = 5 * C.px_por_metro, a = Math.min(1, (FIM.marca - k.t) / 3);
    ctx.globalAlpha = 0.75 * a; ctx.drawImage(MARCA(), x - r, y - r / 2, 2 * r, r); ctx.globalAlpha = 1;
  }
}
// A EXPLOSÃO (por cima de tudo): clarão branco na tela inteira, bola de fogo enorme subindo, onda de choque no chão até os 15 m,
// brasas e lascas voando, coluna de fumaça. Provisório até o Carlos descrever o visual.
function desenharExplosoesCarlos() {
  const m = C.px_por_metro;
  for (const e of carlosFim.explosoes) {
    const t = e.t, [x, y] = telaDe(e.x, e.y);
    // onda de choque no chão
    if (t < 0.7) { const u = t / 0.7, r = FIM.raio * (1 - (1 - u) ** 2); ctx.save(); ctx.translate(x, y); ctx.scale(1, 0.5);
      ctx.strokeStyle = `rgba(255,220,160,${0.8 * (1 - u)})`; ctx.lineWidth = 0.6 * m * (1 - u) + 2; ctx.beginPath(); ctx.arc(0, 0, r * m, 0, 7); ctx.stroke();
      ctx.strokeStyle = `rgba(120,90,60,${0.5 * (1 - u)})`; ctx.lineWidth = 1.4 * m * (1 - u) + 2; ctx.beginPath(); ctx.arc(0, 0, r * m * 0.92, 0, 7); ctx.stroke(); ctx.restore(); }
    // fumaça subindo
    for (const f of e.fumaca) { const tt = t - 0.25 - f.atraso; if (tt < 0) continue; const u = tt / 3.5; if (u > 1) continue;
      const [fx, fy] = telaDe(e.x + Math.cos(f.a) * f.r * (1 + u), e.y + Math.sin(f.a) * f.r * (1 + u), 1 + f.vz * tt), R = f.tam * m * (0.6 + u * 1.1);
      ctx.globalAlpha = 0.32 * (1 - u); ctx.drawImage(FUMACA(), fx - R, fy - R, 2 * R, 2 * R); }
    ctx.globalAlpha = 1;
    // bola de fogo
    if (t < 1.1) { const u = Math.min(1, t / 0.3), fade = t < 0.5 ? 1 : 1 - (t - 0.5) / 0.6, R = 6 * m * (0.25 + 0.75 * u), [bx, by] = telaDe(e.x, e.y, 1.5 + t * 2);
      ctx.save(); ctx.globalCompositeOperation = 'lighter';
      ctx.globalAlpha = fade; for (const [k, im] of FOGO) ctx.drawImage(im, bx - R * k, by - R * k, 2 * R * k, 2 * R * k);
      ctx.restore();
      if (EXPL && t < 1.2) { const F = EXPL.normal, S = F.spr, q = Math.min(3, Math.floor(t / 0.3)), [qx, qy, w, h, px, py] = S.quadros[q];   // o desenho da explosão da granada, do tamanho de 9 m de raio, por cima
        const [ax] = telaDe(-9, 0), [bx] = telaDe(9, 0), k = Math.abs(bx - ax) * GRA.tamanhoFogo / S.largura_ref;
        ctx.save(); ctx.globalAlpha = q === 3 ? fade * 0.8 : 1; ctx.drawImage(F.img, qx, qy, w, h, x - px * k, y - py * k, w * k, h * k); ctx.restore(); }
    }
    // brasas e lascas voando
    ctx.save(); ctx.globalCompositeOperation = 'lighter';
    for (const p of e.pedacos) { if (p.t > 2.2) continue; const [px, py] = telaDe(p.x, p.y, p.z), a = 1 - p.t / 2.2;
      ctx.fillStyle = p.brasa ? `rgba(255,${150 + Math.floor(80 * a)},60,${a})` : `rgba(120,80,40,${a})`; ctx.fillRect(px - p.tam * m / 2, py - p.tam * m / 2, p.tam * m, p.tam * m); }
    ctx.restore();
  }
}
// clarão na tela inteira (por cima do HUD do canvas)
function desenharClaraoCarlos() {
  for (const e of carlosFim.explosoes) if (e.t < 0.3) { ctx.save(); ctx.setTransform(1, 0, 0, 1, 0, 0); ctx.fillStyle = `rgba(255,245,220,${0.9 * (1 - e.t / 0.3)})`; ctx.fillRect(0, 0, ctx.canvas.width, ctx.canvas.height); ctx.restore(); }
}
