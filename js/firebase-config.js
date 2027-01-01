/* Configuração do Firebase do Ganbá (projeto ganba-teimoso, conta do Ganbá, plano grátis Spark), colada em 31/12/2026.
   Esses valores não são senha: o que protege o banco são as regras (firestore.rules). */
window.GANBA_FIREBASE = {
  apiKey: "AIzaSyBYdKsC0NOwZYCmGn2JkKMPO1xxABZKdMU",
  authDomain: "ganba-teimoso.firebaseapp.com",
  projectId: "ganba-teimoso",
  storageBucket: "ganba-teimoso.firebasestorage.app",
  messagingSenderId: "851497062598",
  appId: "1:851497062598:web:4508dd08af61d9c29847c7",
  camposNovos: false, /* painel do administrador: false = chave de e-mail e campos novos só com ?conta=novos; true = para todos (atualizar a privacidade antes) */
  soTeste: false  /* lançado para todos em 31/12/2026; true volta a esconder (só com ?conta=teste) */
};
