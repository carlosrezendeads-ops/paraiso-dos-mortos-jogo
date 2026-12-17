// Paraíso dos Mortos — PERFIL DO JOGADOR (Carlos 16/12): nick + foto, pedidos na primeira vez que abre o jogo.
// Foto: um dos avatares pintados (assets/ui/avatar-NN) ou "Enviar arquivo" (foto do celular, cortada quadrada e guardada pequena).
// No menu principal: a foto redonda + o nick no canto de cima à esquerda; tocar abre os números (partidas, zumbis mortos, partidas perdidas, recorde).
// perfil (salvar.js) guarda: nome, foto ('a01'..'a10' ou a imagem enviada), partidas, perdidas, zumbisMortos, melhorOnda.
'use strict';
const CONTA = { avatares: ['01', '02', '03', '04', '05', '06', '07', '08', '09', '10'], fotoLado: 160, fotoQualidade: 0.82 };
const fotoDe = f => !f ? desenhoUi('avatar-01') : f.startsWith('data:') ? f : desenhoUi('avatar-' + f.slice(1));

function abrirConta(primeira) {
  const $ = id => document.getElementById(id), tela = $('telaConta'), nick = $('contaNick'), grade = $('contaFotos');
  let foto = perfil.foto || null;
  $('contaTitulo').textContent = primeira ? 'CRIE SEU PERFIL' : 'EDITAR PERFIL';
  $('contaFechar').hidden = primeira;
  nick.value = perfil.nome || ''; $('contaAviso').textContent = '';
  const marcar = () => grade.querySelectorAll('[data-foto]').forEach(b => b.classList.toggle('sel', b.dataset.foto === foto || (b.dataset.foto === 'enviada' && foto && foto.startsWith('data:'))));
  grade.innerHTML = CONTA.avatares.map(n => `<button data-foto="a${n}"><img src="${desenhoUi('avatar-' + n)}" alt=""></button>`).join('')
    + `<button data-foto="enviada" class="enviar">${foto && foto.startsWith('data:') ? `<img src="${foto}" alt="">` : '<b>＋</b>'}<small>ENVIAR ARQUIVO</small></button>`;
  grade.querySelectorAll('[data-foto]').forEach(b => { b.onclick = () => {
    if (b.dataset.foto === 'enviada') return $('contaArquivo').click();
    foto = b.dataset.foto; marcar();
  }; });
  $('contaArquivo').value = '';
  $('contaArquivo').onchange = async () => {
    const arq = $('contaArquivo').files[0]; if (!arq) return;
    try { foto = await fotoPequena(arq); } catch (e) { $('contaAviso').textContent = 'Não deu pra abrir essa imagem.'; return; }
    grade.querySelector('.enviar').innerHTML = `<img src="${foto}" alt=""><small>ENVIAR ARQUIVO</small>`; marcar();
  };
  $('contaSalvar').onclick = () => {
    const n = nick.value.trim().slice(0, 16);
    if (!n) { $('contaAviso').textContent = 'Escreva seu nick.'; nick.focus(); return; }
    if (!foto) { $('contaAviso').textContent = 'Escolha uma foto.'; return; }
    perfil.nome = n; perfil.foto = foto; salvarPerfil(); tela.hidden = true; mostrarPerfil();
    entrarOnline();   // multiplayer (sala.js): aparece na lista de online; os outros veem o nick e a foto novos
  };
  $('contaFechar').onclick = () => { tela.hidden = true; };
  marcar(); tela.hidden = false;
}
// foto enviada: corta o meio quadrado e guarda pequena (cabe no aparelho e no servidor do multiplayer)
async function fotoPequena(arq) {
  const im = await baixarImagem(URL.createObjectURL(arq)), L = CONTA.fotoLado, lado = Math.min(im.width, im.height);
  const cv = document.createElement('canvas'); cv.width = cv.height = L;
  cv.getContext('2d').drawImage(im, (im.width - lado) / 2, (im.height - lado) / 2, lado, lado, 0, 0, L, L);
  URL.revokeObjectURL(im.src); return cv.toDataURL('image/jpeg', CONTA.fotoQualidade);
}
// chip do menu principal: foto redonda + nick
function mostrarPerfil() {
  const chip = document.getElementById('chipPerfil');
  chip.hidden = !perfil.nome; chip.querySelector('img').src = fotoDe(perfil.foto); chip.querySelector('b').textContent = perfil.nome;
}
function mostrarNumeros() {
  let rec = null; try { rec = JSON.parse(localStorage.getItem(CHAVE_RECORDE)); } catch (e) {}
  const $ = id => document.getElementById(id);
  $('infoTitulo').innerHTML = `<img class="fotoInfo" src="${fotoDe(perfil.foto)}" alt="">${perfil.nome.replace(/[<>&]/g, '')}`;
  $('infoTexto').innerHTML = `<dl><dt>Partidas jogadas</dt><dd>${perfil.partidas}</dd><dt>Zumbis mortos</dt><dd>${perfil.zumbisMortos}</dd>
    <dt>Partidas perdidas</dt><dd>${perfil.perdidas || 0}</dd><dt>Recorde</dt><dd>${perfil.melhorOnda ? `Onda ${perfil.melhorOnda}` : '—'}${rec ? ` · ${relogio(rec.t)}` : ''}</dd></dl>
    <button id="editarPerfil" class="mp">EDITAR PERFIL</button>`;
  $('caixaInfo').hidden = false;
  $('editarPerfil').onclick = () => { $('caixaInfo').hidden = true; abrirConta(false); };
}
function prepararConta() {
  document.getElementById('chipPerfil').onclick = mostrarNumeros;
  mostrarPerfil();
  if (!perfil.nome || !perfil.foto) abrirConta(true);   // primeira vez: pede o nick e a foto
  else entrarOnline();
}
