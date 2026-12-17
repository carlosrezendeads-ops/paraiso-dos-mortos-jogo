// Paraíso dos Mortos — CONEXÃO DO MULTIPLAYER (Carlos 16/12): Firebase (projeto paraiso-dos-mortos, plano grátis), Realtime Database + login anônimo.
// O programa do Firebase só baixa com o menu na tela (não atrasa o JOGAR). Cada aparelho ganha um código fixo (uid) sem pedir senha.
// online/UID = quem está com o jogo aberto (nick, foto, estado: menu | sala | jogando, personagem); some sozinho quando fecha.
// convites/PARA/DE = convite pra uma sala; salas/ID = a sala (dono, jogadores com nick/foto/personagem/cor, estado: espera | jogo) — sala.js e juntos.js.
'use strict';
const REDE = {
  sdk: 'https://www.gstatic.com/firebasejs/10.12.2/',
  cfg: {
    apiKey: 'AIzaSyAEqJSlx8nv3PQz6Ivju97BcGm6TnvMNtg', authDomain: 'paraiso-dos-mortos.firebaseapp.com',
    databaseURL: 'https://paraiso-dos-mortos-default-rtdb.firebaseio.com', projectId: 'paraiso-dos-mortos',
    storageBucket: 'paraiso-dos-mortos.firebasestorage.app', messagingSenderId: '59849309355', appId: '1:59849309355:web:43bdf4713c790399ee8bee',
  },
};
const rede = { uid: null, db: null, f: null, estado: 'menu', quem: null, ligada: false };
let redePronta = null;
const R = caminho => rede.f.ref(rede.db, caminho);
function ligarRede() {
  return redePronta || (redePronta = (async () => {
    const [app, auth, db] = await Promise.all(['app', 'auth', 'database'].map(m => import(`${REDE.sdk}firebase-${m}.js`)));
    const a = app.initializeApp(REDE.cfg), cred = await auth.signInAnonymously(auth.getAuth(a));
    Object.assign(rede, { uid: cred.user.uid, f: db, db: db.getDatabase(a) });
    db.onValue(R('.info/connected'), s => {   // caiu e voltou: marca de novo
      rede.ligada = !!s.val(); if (!rede.ligada) return;
      db.onDisconnect(R('online/' + rede.uid)).remove().then(() => atualizarPresenca());
    });
    return rede;
  })().catch(e => { redePronta = null; throw e; }));
}
// o que os outros veem de mim na lista de online
function atualizarPresenca(campos) {
  Object.assign(rede, campos || {});
  if (!rede.uid || !perfil.nome) return;
  rede.f.set(R('online/' + rede.uid), { nick: perfil.nome, foto: perfil.foto || 'a01', estado: rede.estado, quem: rede.quem || perfil.personagem || 'rafael', t: rede.f.serverTimestamp() }).catch(() => {});
}
