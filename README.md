# Ganbá

Nome na tela: Ganbá, "Remando até a posse". O endereço continua `central-estudos`.

Site estático de quizzes para concursos. Cada pessoa usa os mesmos quizzes e materiais, e o progresso fica salvo só no aparelho dela (localStorage). Não precisa de conta nem de servidor.

## Estrutura

```
index.html            página única do app
css/app.css           visual (celular primeiro, tema claro e escuro)
js/app.js             toda a lógica
js/som.js             os sons e a escolha de ligar ou desligar
js/plano.js           a conta do cronograma automático (não mexe na tela)
fichas/               o texto de cada ficha, que abre dentro do app
fichas.json           nome curto, seções e tamanho de cada ficha, para o cronograma automático
ferramentas/secoes.py lê o texto de uma ficha e escreve o bloco dela para o fichas.json
quizzes/index.json    lista dos quizzes
quizzes/*.json        um arquivo por quiz
flashcards.json       cartões de pergunta e resposta por matéria
materiais.json        fichas, mapas e lei seca de cada código
prazos.json           prazos e datas de prova
cronogramas/          modelos de cronograma que cada pessoa pode usar como ponto de partida
manifest.webmanifest  permite "Adicionar à tela inicial" no celular
img/                  ícones e capa.jpg (imagem da prévia do link)
.nojekyll             faz o GitHub Pages servir os arquivos como estão
```

## Publicar no GitHub Pages

1. No GitHub, crie um repositório **público** (ex.: `central-estudos`).
2. Na página do repositório: **Add file > Upload files**. Arraste todo o conteúdo desta pasta (não a pasta em si) e clique em **Commit changes**.
3. Vá em **Settings > Pages**. Em "Build and deployment", escolha **Deploy from a branch**, branch **main**, pasta **/ (root)** e salve.
4. Espere 1 ou 2 minutos. O endereço aparece no topo da mesma página: `https://SEU-USUARIO.github.io/central-estudos/`.
5. Mande o link para os amigos. No celular, eles podem usar "Adicionar à tela inicial" para abrir como app.

As fichas abrem dentro do app. Os links dos mapas e da lei seca só abrem para os amigos se estiverem compartilhados no Drive como "Qualquer pessoa com o link: leitor".

## Adicionar um quiz novo

1. Crie o arquivo em `quizzes/`, por exemplo `quizzes/nc06-q.json`:

```json
{
 "titulo": "Ética no serviço público",
 "criado": "2027-01-10",
 "ordemFixa": false,
 "minq": 4,
 "questoes": [
  {"s": "NC06-S1", "t": "Princípios", "q": "Enunciado (pode ter \n para quebrar linha)",
   "o": ["alternativa 1", "alternativa 2", "alternativa 3", "alternativa 4"],
   "c": 0, "h": "dica", "e": "explicação"}
 ]
}
```

   - `o` pode ter 4 ou 5 alternativas. `c` é a posição da correta, contando do 0.
   - `ordemFixa: true` mantém a ordem das questões (prova real). As alternativas continuam embaralhadas.
   - `minq` é o tempo-alvo por questão no modo prova, em minutos (padrão 4).
   - Não use "todas as anteriores" nem "A e C estão corretas": as letras mudam a cada tentativa.

2. Acrescente uma linha em `quizzes/index.json`:

```json
{"id": "NC06-Q", "arquivo": "quizzes/nc06-q.json", "titulo": "Ética no serviço público"}
```

   O começo do `id` (antes do hífen) liga o quiz ao material com o mesmo código em `materiais.json`. O link direto do quiz é `.../#quiz-nc06-q`.

3. Envie os dois arquivos pelo GitHub (Add file > Upload files, ou edite o index.json no lápis). Em 1 ou 2 minutos o quiz aparece para todos.

## Flashcards

`flashcards.json` é uma lista de conjuntos: `{"id": "MG01", "titulo": "...", "cartoes": [{"id": "MG01-01", "s": "MG01-S5", "t": "assunto", "q": "pergunta", "r": "resposta", "e": "explicação curta"}]}`. O que vem antes do hífen no `id` liga o conjunto ao material; um segundo conjunto da mesma matéria usa `-2` (ex.: `NC02-2`). `depois: "NC02-Q2"` (opcional) faz o conjunto entrar nas revisões só depois desse quiz. Não mude nem reaproveite o `id` de um cartão: as respostas de cada pessoa ficam ligadas a ele, no aparelho dela.

Se um arquivo tiver erro de formato, o app avisa na tela Início qual arquivo não carregou.

Em `materiais.json`, cada item aceita os campos `ficha`, `mapa`, `mapa2`..., `leiseca`, `leiseca2`... e `cronograma`. Cada um vira um botão na aba Materiais, com o botão dourado **Ler a ficha** em cima e, embaixo, Mapa e Quiz primeiro. No `titulo`, o que vem antes de `: ` é o nome da ficha e o resto vira uma linha menor.

Quando `ficha` é um arquivo do site (`fichas/mg01.json`), ela abre dentro do app, em `.../#ficha-mg01` (continua de onde a pessoa parou) ou `.../#ficha-mg01-s3` (direto na seção 3). O arquivo é baixado só ao abrir. O formato está no comentário "ficha para ler dentro do app" do `js/app.js`.

Na ficha, segurar o dedo num trecho deixa grifar e anotar. Os grifos ficam só no aparelho da pessoa (`grifos`, junto do progresso) e entram no backup. Se o texto da ficha mudar, o trecho é procurado de novo; sem achar, continua na lista "Meus grifos".

Ouvir a ficha usa só as vozes que o aparelho da pessoa já tem (0,8x a 2,5x); a voz e a velocidade escolhidas ficam em `central-estudos:voz` e `central-estudos:voz-vel`. No topo da ficha, o texugo rema de uma margem até o trapiche conforme a leitura; ao rolar para baixo, os botões saem e o rio fica. As etiquetas "Você errou aqui", o botão "Ler na ficha" e o lugar da leitura (`leituras`) usam só o progresso daquele aparelho e entram no backup. Ficha nova ou corrigida: trocar o arquivo em `fichas/`. Nada que seja só de uma pessoa entra na ficha.

## Visual

`js/visual.js` tem só os desenhos: a capa com a canoa, os ícones das matérias e a comemoração. A capa com a canoa e o mapa de constância aparecem para quem tem cronograma e usam só o progresso daquele aparelho; sem cronograma, aparece o texugo no trapiche, que acena a cada 10 segundos (`VISUAL.espera`). A imagem `img/capa.jpg` é só a prévia do link. Cada dia com tipo `prova` no cronograma vira uma bandeira (até três por vez, com o `curto` do grupo da mesma data), verde depois que passa. Quem não tem prova marcada pela frente (só matérias comuns, com ou sem data-limite) vê o objetivo que escreveu no topo e, no rio, um porto por matéria: verde quando todas as partes dela têm Feito. Ao terminar uma matéria e em 25%, 50% e 75% dos dias, sai um recado (`MARCOS` no `js/app.js`). O mapa mostra meses inteiros, até 9 semanas por tela, com setas para os outros meses. Ficha nova ganha a cor pelo prefixo (MG = Guarda e leis penais, o resto = Constituição e administração) e um ícone padrão. Para escolher, ponha no item dela em `materiais.json` os campos `familia` (`l` língua, `x` exatas e tecnologia, `d` Constituição e administração, `g` Guarda e leis penais) e `icone` (um nome da lista `FIG`).

O rodapé com a autoria fica no `index.html` (`div.autor`) e aparece no fim de todas as abas. Ele some no meio de um quiz ou de flashcards e na leitura da ficha.

## Cronograma

Cada pessoa monta o próprio cronograma na aba **Cronograma** (fica salvo só no aparelho dela) e marca **Feito** em cada hora do dia na tela Início. Para começar mais rápido, ela pode carregar um modelo de `cronogramas/` e editar.

### Revisões

A matéria volta no dia seguinte ao estudo. Depois, o acerto no quiz de revisão decide a data: 90% ou mais demora mais, menos de 60% volta amanhã. Nenhuma revisão passa da prova do cronograma da pessoa, e cada matéria volta uma última vez na semana antes dela. O botão **Começar a revisão do dia** mistura as matérias do dia (3, ou até 5 se juntar muita coisa). A barra de memória é uma estimativa. As regras completas estão no comentário "revisão espaçada" do `js/app.js`.

### Cronograma automático

O botão **Criar cronograma automático** (endereço direto: `.../#montar`, ou `.../#montar-receita` com um grupo já escolhido) faz quatro perguntas e monta os dias. As opções saem de `grupos.json`: um grupo aparece quando tem pelo menos uma ficha ligada e a prova não passou.

A pessoa pode marcar mais de um concurso. O plano segue a ordem das datas: a prova mais próxima primeiro, e o que já foi lido para ela não repete na seguinte; só entram as seções a mais. Quem escolhe só as matérias comuns pode pôr uma data-limite própria (`meta`).

**Horas e data de fim.** A pessoa diz quantas horas estuda por dia, de 1 a 8, e cada hora vira um campo do dia: `h1` até `h8`. Tarefa que ocupa mais de uma hora, como o simulado, guarda a duração em `t1` a `t8`. Quem tem prova marcada pode pôr uma data de fim (`fim`): em branco, o estudo vai até a véspera; antes da prova, a matéria nova para naquele dia e o resto fica para revisão; no dia da prova ou depois, a tela avisa e o estudo segue só até a véspera. A partir de 3 horas por dia, as revisões previstas ganham uma hora do dia, desde que a matéria continue cabendo; se não couber, voltam a ser lembrete. Com 1 ou 2 horas são sempre lembrete. O tempo que sobra vira treino, caderno de erros e simulado.

Ao salvar um cronograma novo, os dias que já passaram e os que têm Feito ficam guardados (`hist: true`), para o mapa de constância não perder nada.

- `fichas.json`: um item por ficha, `{"id": "NC03", "n": "Constituição", "de": "da Constituição", "secoes": [{"id": "S1", "t": "Direitos individuais e coletivos", "p": 1709}]}`. `de` é o nome com a preposição, usado nos botões do cronograma ("Ler ficha da Constituição", "Fazer quiz da Constituição"); sem ele, o botão mostra só o código. `p` é o número de palavras da seção, e uma hora do dia leva cerca de 1800. `mapas` (opcional) diz quais seções cada mapa extra cobre: `{"mapa2": ["S7"]}`. Ficha sem item aqui também entra, com as seções que aparecem nos quizzes dela, mas sem os nomes das seções.
- Para criar o item: baixe a ficha como texto (Arquivo > Fazer download > Texto simples) e rode `python3 ferramentas/secoes.py ficha.txt`. Confira os nomes e cole no `fichas.json`. Refaça quando a ficha ganhar ou perder seção.
- Em `grupos.json`: `materias[].secoes` e `menos` dizem o que cai; `simulado.blocos` dá o peso de cada ficha; `falta` vira aviso e horas "Por fora" (`vezes`: 2 ou 3 para o item que pesa mais); `cargos` (opcional) faz a pergunta do cargo: `[{"id": "1", "t": "Cargo 1", "fora": ["NC06"], "secoes": {"NC11": ["S2"]}}]`, e um item de `falta` com `"cargo": "1"` só vale para ele; `ordem` (só nas matérias comuns) é a ordem de entrada.
- `desde` (AAAA-MM-DD) em um quiz, ou `mapa3_desde` em um material, só entra no plano a partir desse dia.

### Concurso novo, a partir do edital

1. `concursos.json`: `id`, `nome`, `banca`, `data` da prova e `status`.
2. `prazos.json`: inscrição, pagamento e prova, cada item com `titulo`, `data` e `grupo` (o id do grupo em `grupos.json`). Quem tem cronograma vê no Início só as provas e os prazos dos concursos dele; prazo sem `grupo` aparece para todos. A aba Prazos mostra tudo.
3. `grupos.json`: um grupo com `concursos` (o id do passo 1), `materias` (as fichas que servem, com as seções que caem), `falta` (o que o edital cobra e não tem ficha), `simulado` se der para saber a divisão da prova, e `cargos` se mudar por cargo.
4. Ficha nova: `materiais.json`, `fichas.json` e o quiz em `quizzes/`.
5. Abra `.../#montar-<id do grupo>` e confira o resumo.

### Modelos prontos

Para oferecer um modelo novo, crie `cronogramas/nome.json`:

```json
{"titulo": "Nome do cronograma", "dias": [
 {"data": "2027-01-04", "semana": 1, "tema": "Direito Penal", "tipo": "estudo",
  "h1": "Ficha **MG04** e mapa MG04-M", "h2": "Quiz MG04-Q", "nota": "opcional"}
]}
```

`tipo` pode ser estudo, simulado, folga ou prova. `h2` até `h8` são opcionais, uma por hora de estudo. `**texto**` vira negrito, e códigos como MG04, MG04-M e MG04-Q viram botões. Depois acrescente o modelo em `cronogramas/index.json`:

```json
{"id": "nome", "arquivo": "cronogramas/nome.json", "titulo": "Nome do cronograma"}
```

Mudar um modelo não altera o cronograma de quem já carregou ele antes.

## Depois de mudar js ou css

No `index.html`, aumente o número em `?v=` nos cinco arquivos (`css/app.css`, `js/plano.js`, `js/som.js`, `js/visual.js` e `js/app.js`), para o navegador não misturar arquivo novo com antigo.

## Testar no computador

Abrir o `index.html` direto com dois cliques não funciona, porque o navegador bloqueia a leitura dos JSON. Rode, dentro da pasta:

```
python3 -m http.server 8000
```

e abra `http://localhost:8000`.

## Privacidade

Nada é enviado para servidor nenhum. Tentativas, caderno de erros, revisões e treinos ficam no navegador de cada pessoa. Limpar os dados do navegador apaga tudo, por isso existe a aba Backup.

## Materiais por concurso e simulado

- `concursos.json`: lista de provas (`id`, `nome`, `banca`, `data`, `status`). A mais próxima aparece na contagem do Início.
- `grupos.json`: um grupo por concurso. Campos: `nome`, `curto`, `concursos` (ids de `concursos.json`), `prefixos` (ex.: `["MG"]`), `materias` (`[{id, obs, secoes, menos}]`), `falta`, `extras` (prova anterior e cronograma, com `quiz` ou `url`), `nota` e `simulado`.
- `simulado`: `questoes`, `tempo`, `minq`, `alternativas`, `total`, `minimo`, `blocos` (`[{nome, n, pts, de:[{f:["MG04"], n}]}]`), `pular` (`["NC03-Q:11"]`), `avisos`, `como`, `fonte`. Bloco sem questões fica de fora e o simulado aparece como parcial.
- Na aba Materiais, a `nota` do grupo fica recolhida em "Regras e prazos desta prova", e de uma `obs` com mais de uma frase só a primeira aparece fechada: ponha nela o que decide.
- O progresso por concurso e os simulados feitos ficam só no aparelho de cada pessoa.
