# Painel do administrador do Ganbá

Página `admin.html` (não aparece em lugar nenhum do site, e os buscadores não mostram). Três partes:

- **Visão geral:** pessoas com conta, quem estudou hoje e nos últimos 7 dias, quantas estudam para cada concurso e quantas aceitam e-mails. Vem só do perfil de cada pessoa, nunca do progresso.
- **Ver como:** Tudo liberado, Meu progresso ou Tudo bloqueado. Liga só na aba do navegador em que você escolheu (`js/vercomo.js`). O progresso de verdade não muda e a conta fica desligada nessa aba. Uma faixa amarela no topo do site mostra o modo e tem o botão Voltar.
- **E-mails e Envios:** quatro modelos (Boas-vindas, Material novo, Prazo chegando, Aviso geral), para todo mundo ou para quem estuda um concurso, com prévia e teste para você. O painel só põe o envio na fila; quem manda é o script do Gmail do Ganbá.

## Quem entra
Só quem tem um documento em `admins/{uid}` no banco. As regras do Firestore conferem isso: esconder a página não é a proteção. Nenhum e-mail fica escrito no código (o repositório é público).

## O que muda na Conta
- Chave **Quero receber e-mails do Ganbá**, desligada até a pessoa ligar.
- O perfil (`usuarios/{uid}`) ganha `aceitaEmail`, `concursos` (do cronograma) e `ultimoDia` (último dia de estudo). `saiuEm` é gravado pelo script quando alguém toca em "Não quero mais receber".
- Enquanto `camposNovos` estiver `false` em `js/firebase-config.js`, a chave e os campos novos só valem para quem abrir o site com `?conta=novos` (desliga com `?conta=velhos`). Para todo mundo: `camposNovos: true`, depois de atualizar a página de privacidade.

## Passo a passo para ligar (no computador)

### 1. Regras novas
Firebase > Firestore Database > Regras: apagar tudo, colar o arquivo `firestore.rules` e **Publicar**. Elas continuam deixando tudo que já funcionava.

### 2. Sua conta de administrador
1. No site, entre com a conta Google que vai ser a de administrador.
2. Firebase > Authentication > Usuários: copie o **UID do usuário** dessa conta.
3. Firestore Database > Dados > **Iniciar coleção**. ID da coleção: `admins`. ID do documento: cole o UID. Campo `desde`, tipo string, valor `2027`. Salvar.

### 3. Script do Gmail do Ganbá
1. Entre em script.google.com **com a conta time.ganba** e crie um **Novo projeto**, nome `Ganbá e-mails`.
2. Engrenagem (Configurações do projeto) > marque **Mostrar arquivo de manifesto "appsscript.json"**.
3. No editor: cole `ferramentas/apps-script/Codigo.gs` no lugar do `Código.gs`, e `ferramentas/apps-script/appsscript.json` no `appsscript.json`. Salve.
4. **Implantar > Nova implantação > App da Web.** Executar como: **Eu**. Quem pode acessar: **Qualquer pessoa**. Implantar e autorizar (é a conta do Ganbá pedindo para usar o Gmail dela e o banco). Esse endereço é o do link "Não quero mais receber".
5. Escolha a função `instalar` e toque em **Executar**. No registro devem aparecer "Banco: OK" e quantos e-mails ainda dá para mandar hoje.

### 4. Testar
1. Abra `admin.html` no site. Deve aparecer o painel.
2. Em E-mails, toque em **Mandar teste para mim**. Em até uns 10 minutos o e-mail chega na sua conta.

## Boas-vindas automáticas
Quem cria a conta depois que o script foi instalado recebe uma vez o e-mail `email/boas-vindas-automatico.html`, com o nome trocado. Quem já recebeu fica na coleção `boasVindas` (fechada para o site). As escolhas do que receber ficam na Conta, na engrenagem, e começam desligadas.

## Limites
- Gmail comum pelo script: 100 pessoas por dia. O que passar sai no dia seguinte, sem repetir ninguém.
- O script olha a fila a cada 10 minutos e manda até 40 por vez.

## Testado
Firebase de mentira (emuladores): 47 testes das regras (27 novos: admin só lê perfis, nunca o progresso; ninguém vira admin pelo site; envio só pelo admin, teste só para o próprio e-mail) e o caminho todo no navegador: ligar a chave e ver os campos no perfil, painel com os números, fila de teste e de envio, Ver como liberado e bloqueado sem mexer no progresso de verdade.
