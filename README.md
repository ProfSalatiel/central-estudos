# Central de Estudos

Site estático de quizzes para concursos. Cada pessoa usa os mesmos quizzes e materiais, e o progresso fica salvo só no aparelho dela (localStorage). Não precisa de conta nem de servidor.

## Estrutura

```
index.html            página única do app
css/app.css           visual (celular primeiro, tema claro e escuro)
js/app.js             toda a lógica
quizzes/index.json    lista dos quizzes
quizzes/*.json        um arquivo por quiz
materiais.json        fichas, mapas e lei seca de cada código
prazos.json           prazos e datas de prova
manifest.webmanifest  permite "Adicionar à tela inicial" no celular
img/                  ícones
.nojekyll             faz o GitHub Pages servir os arquivos como estão
```

## Publicar no GitHub Pages

1. No GitHub, crie um repositório **público** (ex.: `central-estudos`).
2. Na página do repositório: **Add file > Upload files**. Arraste todo o conteúdo desta pasta (não a pasta em si) e clique em **Commit changes**.
3. Vá em **Settings > Pages**. Em "Build and deployment", escolha **Deploy from a branch**, branch **main**, pasta **/ (root)** e salve.
4. Espere 1 ou 2 minutos. O endereço aparece no topo da mesma página: `https://SEU-USUARIO.github.io/central-estudos/`.
5. Mande o link para os amigos. No celular, eles podem usar "Adicionar à tela inicial" para abrir como app.

Os links das fichas, mapas e lei seca só abrem para os amigos se estiverem compartilhados no Drive como "Qualquer pessoa com o link: leitor".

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

Se um arquivo tiver erro de formato, o app avisa na tela Início qual arquivo não carregou.

Em `materiais.json`, cada item aceita os campos `ficha`, `mapa`, `mapa2`..., `leiseca`, `leiseca2`... e `cronograma`. Cada um vira um botão na aba Materiais.

## Testar no computador

Abrir o `index.html` direto com dois cliques não funciona, porque o navegador bloqueia a leitura dos JSON. Rode, dentro da pasta:

```
python3 -m http.server 8000
```

e abra `http://localhost:8000`.

## Privacidade

Nada é enviado para servidor nenhum. Tentativas, caderno de erros, revisões e treinos ficam no navegador de cada pessoa. Limpar os dados do navegador apaga tudo, por isso existe a aba Backup.
