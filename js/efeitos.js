// Paraíso dos Mortos — EFEITOS: pingos de sangue e veneno (Carlos 07/12)
// Quando o zumbi acerta o Rafael: espirram pingos de sangue (caem e mancham o chão) e ele fica ENVENENADO por um tempo:
// o corpo pisca verde (a luz vai e volta, em qualquer pose) e ele solta uma fumacinha verde que fica pra trás como rastro.
// (Depois: barulho de tosse e antídoto.) Usa telaDe, ctx, C, raf do jogo.js.
'use strict';

const EFE = {
  veneno: 30,            // s envenenado depois de cada golpe (Carlos 07/12); outro golpe recomeça a contagem, não soma
  venenoCada: 3,         // s entre uma perda de vida e outra
  venenoTira: 2,         // vida (de 100) que perde a cada vez: veneno inteiro = 20
  pingos: 12,            // pingos de sangue por golpe
  maxPingos: 300,        // no ar ao mesmo tempo; passou disso, cada golpe solta só uns poucos (Carlos 01/01: a finalização do Léo no meio da horda soltava 1.200 e travava)
  manchaDura: 5,         // s que a mancha fica no chão até sumir
  maxManchas: 250,       // mais que isso, a mais antiga some (Carlos 01/01: no minuto 3 do Apocalipse eram 500 e travava)
  forteVezes: 3, manchaForte: 10, manchaSome: 3,   // especiais (Carlos 18/12): 3x os pingos; a mancha fica 10 s inteira e some em 3 s
  fumacaCada: 0.07,      // s entre uma fumacinha e outra
  fumacaDura: 1.6,       // s de vida de cada fumacinha
};
const pingos = [], manchas = [], fumacas = [];
let relogioEfe = 0, proximaFumaca = 0;

// REGRA (Carlos 07/12): TODO personagem que apanha sangra (Rafael, zumbis e os próximos) — chamar sangrar() ao levar o golpe.
// (x, y) = quem apanhou; (dx, dy) = direção do golpe no mundo (de quem bateu pra quem apanhou)
// forte (Carlos 18/12, golpes dos especiais): bem mais pingos, voando mais longe, e a mancha fica EFE.manchaForte s antes de ir sumindo
function sangrar(x, y, dx, dy, forte = false) {
  const d = Math.hypot(dx, dy) || 1; dx /= d; dy /= d;
  const n = Math.min(EFE.pingos * (forte ? EFE.forteVezes : 1), Math.max(2, EFE.maxPingos - pingos.length));
  for (let i = 0; i < n; i++) {
    const a = (Math.random() - 0.5) * (forte ? 2.8 : 2.2), v = (1.2 + Math.random() * 1.8) * (forte ? 1.5 : 1);
    const ux = dx * Math.cos(a) - dy * Math.sin(a), uy = dx * Math.sin(a) + dy * Math.cos(a);
    pingos.push({ x: x - dx * 0.15, y: y - dy * 0.15, z: 1.15 + Math.random() * 0.35,
      vx: ux * v, vy: uy * v, vz: 1 + Math.random() * 2, r: (0.025 + Math.random() * 0.03) * (forte ? 1.3 : 1), fica: forte ? EFE.manchaForte : 0 });
  }
}
function envenenar() { if (!(raf.veneno > 0)) raf.venenoT = 0; raf.veneno = EFE.veneno; }

function atualizarEfeitos(dt) {
  relogioEfe += dt;
  for (let i = pingos.length - 1; i >= 0; i--) {
    const p = pingos[i]; p.x += p.vx * dt; p.y += p.vy * dt; p.z += p.vz * dt; p.vz -= 9.8 * dt;
    if (p.z <= 0) { manchas.push({ x: p.x, y: p.y, r: p.r * (1.4 + Math.random()), t: 0, fica: p.fica }); if (manchas.length > EFE.maxManchas) manchas.shift(); pingos.splice(i, 1); }
  }
  for (let i = manchas.length - 1; i >= 0; i--) if ((manchas[i].t += dt) > (manchas[i].fica ? manchas[i].fica + EFE.manchaSome : EFE.manchaDura)) manchas.splice(i, 1);
  if (!(raf.veneno > 0)) raf.venenoVezes = 0;   // curou (kit) ou acabou
  if (raf.veneno > 0) {
    raf.venenoT += Math.min(dt, raf.veneno); raf.veneno = Math.max(0, raf.veneno - dt);
    const cada = EFE.venenoCada / (raf.venenoVezes || 1);   // ácido do chefão: infecção 2x mais rápida (chefao.js)
    if (raf.venenoT >= cada - 1e-6) { raf.venenoT -= cada; perderVida(EFE.venenoTira); }
    if (!(raf.veneno > 0)) raf.venenoVezes = 0;
    proximaFumaca -= dt;
    while (proximaFumaca <= 0) {   // fumacinha saindo do corpo; ela fica onde nasceu, então andando vira rastro
      proximaFumaca += EFE.fumacaCada;
      fumacas.push({ x: raf.x + (Math.random() - 0.5) * 0.9, y: raf.y + (Math.random() - 0.5) * 0.9, z: 0.1 + Math.random() * 1.2,
        r: 0.16 + Math.random() * 0.14, t: 0, sobe: 0.3 + Math.random() * 0.4, forca: Math.min(1, raf.veneno / 2) });
    }
  }
  for (let i = fumacas.length - 1; i >= 0; i--) {
    const f = fumacas[i]; f.t += dt; f.z += f.sobe * dt; f.r += 0.18 * dt;
    if (f.vx !== undefined) { const p = Math.exp(-2.5 * dt); f.x += f.vx * dt; f.y += f.vy * dt; f.vx *= p; f.vy *= p; }   // gás da explosão: espalha e para
    if (f.t > EFE.fumacaDura) fumacas.splice(i, 1);
  }
}

// manchas: no chão, antes das figuras
function desenharManchas() {
  const ppm = C.px_por_metro;
  const [vx0, vy0, vx1, vy1] = areaNaTela(1);
  for (const m of manchas) {
    const [x, y] = telaDe(m.x, m.y); if (x < vx0 || x > vx1 || y < vy0 || y > vy1) continue;   // fora da tela: não desenha
    const s = m.fica ? 1 - Math.max(0, m.t - m.fica) / EFE.manchaSome : 1 - Math.max(0, m.t - EFE.manchaDura * 0.6) / (EFE.manchaDura * 0.4);
    ctx.globalAlpha = 0.75 * s;
    const g = m.cresce ? Math.min(1, 0.3 + m.t / m.cresce) : 1;   // cresce: a poça da voadora se espalhando
    elipse(x, y, m.r * g * ppm, m.r * g * ppm * 0.5, '#5a0a08');   // jogo.js: bolinha pronta
  }
  ctx.globalAlpha = 1;
}

// pingos no ar e fumaça: por cima de tudo
function desenharEfeitosNoAr() {
  const ppm = C.px_por_metro;
  const [vx0, vy0, vx1, vy1] = areaNaTela(1);
  for (const p of pingos) {
    const [x, y] = telaDe(p.x, p.y, p.z); if (x < vx0 || x > vx1 || y < vy0 || y > vy1) continue;
    elipse(x, y, p.r * ppm, p.r * ppm * 1.4, '#9a1410');
  }
  for (const f of fumacas) {
    const [x, y] = telaDe(f.x, f.y, f.z), u = f.t / EFE.fumacaDura;
    const a = (u < 0.2 ? u / 0.2 : 1 - (u - 0.2) / 0.8) * 0.3 * f.forca, r = f.r * ppm;
    const g = ctx.createRadialGradient(x, y, 0, x, y, r);
    g.addColorStop(0, `rgba(120,230,80,${a})`); g.addColorStop(1, 'rgba(90,200,60,0)');
    ctx.fillStyle = g; ctx.beginPath(); ctx.arc(x, y, r, 0, Math.PI * 2); ctx.fill();
  }
}

// brilho verde no corpo (qualquer pose): pinta o quadro de verde e desenha por cima, a força vai e volta
const tinta = document.createElement('canvas'), tctx = tinta.getContext('2d');
function brilhoVeneno(img, sx, sy, sw, sh, x, y, w, h, espelhar, fx) {
  if (!(raf.veneno > 0)) return;
  if (tinta.width !== sw || tinta.height !== sh) { tinta.width = sw; tinta.height = sh; }
  tctx.globalCompositeOperation = 'source-over'; tctx.clearRect(0, 0, sw, sh);
  tctx.drawImage(img, sx, sy, sw, sh, 0, 0, sw, sh);
  tctx.globalCompositeOperation = 'source-atop'; tctx.fillStyle = '#6dff3a'; tctx.fillRect(0, 0, sw, sh);
  const pulso = 0.5 + 0.5 * Math.sin(relogioEfe * 5.5);
  ctx.save(); ctx.globalAlpha = (0.05 + 0.2 * pulso) * Math.min(1, raf.veneno / 1.5);
  if (espelhar) { ctx.translate(fx, 0); ctx.scale(-1, 1); ctx.drawImage(tinta, 0, 0, sw, sh, x - fx, y, w, h); }
  else ctx.drawImage(tinta, 0, 0, sw, sh, x, y, w, h);
  ctx.restore();
}
