// Paraíso dos Mortos — INVENCIBILIDADE (Carlos 15/12): item que vem UMA vez por jogo numa caixa do céu, da onda 5 em diante
// (assumido: sorteia em qual delas, a da onda 6 ou a da 8). Pegou: campo de força redondo em volta do jogador, brilhante e
// meio transparente, 5 s ligado e 5 s desligado, até ele morrer. Ligado: nada tira vida (golpe, explosão, ácido, veneno, granada).
// Desenho feito no código (bolha, anel no chão, arcos de energia girando, favos); ícone: assets/ui/escudo.png.
'use strict';

const ESCUDO = { liga: 5, desliga: 5, raio: 1.05, centro: 0.95, ondas: [6, 8], entra: 0.25, avisa: 1 };   // s; m; m do chão; ondas das caixas do céu; s do "estalo" ao ligar; último s pisca
const escudo = { tem: false, t: 0, jaVeio: false, onda: 0, toque: 0 };
const sortearOndaEscudo = () => { escudo.onda = ESCUDO.ondas[Math.floor(Math.random() * ESCUDO.ondas.length)]; };
sortearOndaEscudo();
const faseEscudo = () => escudo.t % (ESCUDO.liga + ESCUDO.desliga);
const escudoLigado = () => escudo.tem && !raf.morto && faseEscudo() < ESCUDO.liga;
function bloqueouDano() { if (!escudoLigado()) return false; escudo.toque = 0.3; return true; }   // perderVida / rafaelApanha (jogo.js)
ESPECIAL.escudo = () => { escudo.tem = true; escudo.t = 0; anunciar('INVENCIBILIDADE: campo de força 5 s ligado, 5 s desligado'); };

const elEscudo = document.getElementById('escudoHud'), elEscudoTxt = elEscudo.querySelector('span');
function atualizarEscudo(dt) {   // a cada quadro (jogo.js); pausado: dt = 0
  escudo.toque = Math.max(0, escudo.toque - dt);
  if (elEscudo.hidden === (escudo.tem && !raf.morto)) elEscudo.hidden = !(escudo.tem && !raf.morto);
  if (!escudo.tem || raf.morto) return;
  escudo.t += dt;
  const f = faseEscudo(), liga = f < ESCUDO.liga, txt = liga ? `${Math.ceil(ESCUDO.liga - f)}` : `${Math.ceil(ESCUDO.liga + ESCUDO.desliga - f)}`;
  if (elEscudoTxt.textContent !== txt) elEscudoTxt.textContent = txt;
  elEscudo.classList.toggle('ligado', liga);
}

function desenharEscudo() {   // depois do jogador (jogo.js desenhar)
  if (!escudoLigado()) return;
  const f = faseEscudo(), T = performance.now() / 1000, m = C.px_por_metro;
  let a = 1, s = 1;
  if (f < ESCUDO.entra) { s = 0.55 + 0.45 * (f / ESCUDO.entra); a = f / ESCUDO.entra; }                     // liga: cresce
  if (f > ESCUDO.liga - ESCUDO.avisa) a *= 0.45 + 0.55 * (0.5 + 0.5 * Math.cos((f - ESCUDO.liga + ESCUDO.avisa) * 28));   // vai desligar: pisca
  a = Math.min(1, a + escudo.toque * 2);                                                                       // levou golpe: acende
  const [x, y] = telaDe(raf.x, raf.y, ESCUDO.centro), r = ESCUDO.raio * m * s * (1 + 0.025 * Math.sin(T * 5)), [cx, cy] = telaDe(raf.x, raf.y, 0);
  ctx.save(); ctx.globalCompositeOperation = 'lighter';
  // anel no chão
  ctx.globalAlpha = 0.35 * a; ctx.fillStyle = '#2aa8ff'; ctx.beginPath(); ctx.ellipse(cx, cy, r * 0.95, r * 0.62, 0, 0, Math.PI * 2); ctx.fill();
  // bolha: miolo quase transparente, borda brilhante
  ctx.globalAlpha = a;
  const g = ctx.createRadialGradient(x - r * 0.3, y - r * 0.35, r * 0.05, x, y, r);
  g.addColorStop(0, 'rgba(190,245,255,0.16)'); g.addColorStop(0.6, 'rgba(40,150,255,0.06)');
  g.addColorStop(0.9, 'rgba(80,200,255,0.32)'); g.addColorStop(1, 'rgba(170,240,255,0.55)');
  ctx.fillStyle = g; ctx.beginPath(); ctx.arc(x, y, r, 0, Math.PI * 2); ctx.fill();
  // favos (hexágonos) que acendem numa onda que passa pela bolha
  ctx.save(); ctx.beginPath(); ctx.arc(x, y, r, 0, Math.PI * 2); ctx.clip();
  const h = r * 0.24, dx = h * 1.5, dy = h * Math.sqrt(3);
  ctx.lineWidth = Math.max(1, r * 0.018);
  for (let i = -5; i <= 5; i++) for (let j = -4; j <= 4; j++) {
    const hx = x + i * dx, hy = y + j * dy + (i % 2 ? dy / 2 : 0), d = Math.hypot(hx - x, hy - y) / r; if (d > 1.05) continue;
    const brilho = 0.08 + 0.5 * Math.max(0, Math.sin(T * 3 - (hx - x) / r * 3 + (hy - y) / r * 2)) ** 6 + 0.25 * d * d;
    ctx.strokeStyle = `rgba(150,230,255,${brilho})`; ctx.beginPath();
    for (let k = 0; k < 6; k++) { const an = Math.PI / 3 * k; ctx[k ? 'lineTo' : 'moveTo'](hx + h * 0.92 * Math.cos(an), hy + h * 0.92 * Math.sin(an)); }
    ctx.closePath(); ctx.stroke();
  }
  ctx.restore();
  // borda e arcos de energia girando (largo e fraco por baixo = brilho; fino e forte por cima)
  ctx.strokeStyle = 'rgba(160,235,255,0.75)'; ctx.lineWidth = Math.max(1.5, r * 0.035); ctx.beginPath(); ctx.arc(x, y, r, 0, Math.PI * 2); ctx.stroke();
  for (const [vel, ini, tam, fat] of [[2.1, 0, 1.1, 1], [-1.4, 2.2, 0.8, 0.93], [2.9, 4.1, 0.6, 0.86]]) {
    const a0 = ini + T * vel, rr = r * fat;
    ctx.strokeStyle = 'rgba(60,180,255,0.35)'; ctx.lineWidth = r * 0.14; ctx.beginPath(); ctx.arc(x, y, rr, a0, a0 + tam); ctx.stroke();
    ctx.strokeStyle = 'rgba(235,252,255,0.95)'; ctx.lineWidth = Math.max(1.5, r * 0.04); ctx.beginPath(); ctx.arc(x, y, rr, a0, a0 + tam); ctx.stroke();
  }
  // faíscas na borda
  ctx.fillStyle = 'rgba(240,252,255,0.95)';
  for (let k = 0; k < 6; k++) { const an = T * 1.7 + k * 1.047 + Math.sin(T * 7 + k) * 0.3, rr = r * (0.97 + 0.05 * Math.sin(T * 11 + k)); ctx.beginPath(); ctx.arc(x + rr * Math.cos(an), y + rr * Math.sin(an), r * 0.035, 0, Math.PI * 2); ctx.fill(); }
  // brilho do reflexo em cima à esquerda
  const gb = ctx.createRadialGradient(x - r * 0.42, y - r * 0.48, 0, x - r * 0.42, y - r * 0.48, r * 0.3);
  gb.addColorStop(0, 'rgba(255,255,255,0.55)'); gb.addColorStop(1, 'rgba(255,255,255,0)');
  ctx.fillStyle = gb; ctx.beginPath(); ctx.arc(x - r * 0.42, y - r * 0.48, r * 0.3, 0, Math.PI * 2); ctx.fill();
  ctx.restore();
}
