# Conta do Ganbá: login com Google e progresso no Firebase

Branch `login-firebase`. Nada disto está no ar. Enquanto `js/firebase-config.js` estiver vazio, o site funciona como sempre.

## O que tem aqui
- `js/conta.js`: login com Google, sobe e traz o progresso, Sair, Apagar minha conta, comprovante dos títulos. Seção "Conta" no topo da engrenagem.
- `js/firebase-config.js`: o espaço vazio para colar a configuração.
- `js/vendor/firebase-ganba.js`: só o pedaço do Firebase que o Ganbá usa (login e banco "lite"), 276 KB, carregado só quando a configuração existe.
- `firestore.rules`: regras do banco (cada pessoa só mexe no que é dela; o resto fechado).

## Passo a passo no Firebase (no computador, uns 15 minutos)
1. Abra console.firebase.google.com com a conta Google que vai ser a dona do Ganbá. Toque em **Criar um projeto**, nome **ganba**. O Google Analytics não precisa: pode desligar. O plano que já vem é o grátis (Spark): não precisa pôr cartão.
2. Na página do projeto, toque no ícone **</>** (Web). Apelido: **Ganbá site**. Não marque o Hosting. Toque em **Registrar app**. Vai aparecer um bloco `firebaseConfig` com apiKey, authDomain, projectId, storageBucket, messagingSenderId e appId. Copie esse bloco.
3. Menu **Authentication** > **Vamos começar** > aba **Método de login** > **Google** > **Ativar**. Nome público do projeto: **Ganbá**. E-mail de suporte: o seu. **Salvar**.
4. Ainda em Authentication > **Configurações** > **Domínios autorizados** > **Adicionar domínio**: `profsalatiel.github.io`.
5. Menu **Firestore Database** > **Criar banco de dados**. Local: **southamerica-east1 (São Paulo)** (não dá para trocar depois). Comece no **modo de produção**. Criar.
6. Em Firestore Database > aba **Regras**: apague o que estiver lá, cole todo o arquivo `firestore.rules` e toque em **Publicar**.

Para o app Android (depois): no mesmo projeto, adicionar um app Android com o pacote `com.ganba.app` e a impressão digital SHA-1 da chave do app.

## O que mandar de volta
O bloco `firebaseConfig` do passo 2. Ele não é senha (todo site com Firebase mostra esses valores); quem protege o banco são as regras do passo 6.

## Como a sincronização funciona
- O progresso continua no aparelho (`central-estudos:v1` e as outras chaves `central-estudos:*`). O `conta.js` só copia para a conta e traz de volta, sem mexer no `app.js`.
- Banco: `usuarios/{uid}` (nome, e-mail, datas) e `usuarios/{uid}/progresso/{parte}.{n}` (cada campo do progresso em JSON; as escolhas do aparelho, como 10 ou 15 minutos das Revisões, vão na parte `preferencias`). Parte grande vira pedaços de até 300 mil caracteres.
- Primeiro login: o progresso do aparelho sobe para a conta. Aparelho novo e vazio: traz o da conta. Os dois com progresso diferente: pergunta qual guardar, e o outro fica numa cópia no aparelho (`central-estudos:conta-copia`).
- Depois do login: cada mudança sobe 5 segundos depois; ao abrir o app (ou voltar depois de 2 minutos) traz o que mudou em outro aparelho. Sem internet, espera e sobe quando volta.
- No app Android a aba Backup some. O Google não deixa fazer login dentro do WebView: o app precisa fazer o login nativo e chamar `window.GanbaConta.tokenGoogle(idToken)`. O `conta.js` chama `GanbaApp.entrarComGoogle()` quando a pessoa toca em Entrar. Sem isso no app, o botão avisa que chega na próxima versão.
- Títulos Aprovado e Empossado: `GanbaConta.guardaComprovante(id, "aprovado" | "empossado", arquivo, concurso)` reduz o print e guarda em `usuarios/{uid}/comprovantes/{id}`. O Storage do Firebase não existe mais no plano grátis (desde out/2024), por isso o print vai como texto no banco. Falta ligar isso na tela dos títulos.

## Contas do plano grátis
Por dia: 50 mil leituras e 20 mil gravações. Cada sincronização lê umas 16 partes; cada estudo grava só as partes que mudaram. Dá para centenas de pessoas antes de pensar em plano pago.

## Testado
Firebase de mentira (emuladores) no computador do Claude: 20 testes das regras e 13 testes com dois aparelhos (primeiro login, aparelho novo, mudança sobe sozinha, traz de outro aparelho, pergunta quando os dois mudam, parte grande em pedaços, sair, apagar conta).

## Gerar de novo o js/vendor/firebase-ganba.js
`npm install firebase@13.5.1 esbuild` e `npx esbuild entrada.js --bundle --format=esm --minify --target=es2019 --outfile=firebase-ganba.js`, com a entrada exportando de `firebase/app`, `firebase/auth` e `firebase/firestore/lite` as funções importadas no `conta.js`.
