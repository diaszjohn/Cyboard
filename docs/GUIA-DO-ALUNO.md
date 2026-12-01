# Guia do aluno — Notas Kanban com Firebase

## Visão geral

Você construirá uma aplicação completa de anotações. Cada estudante poderá criar uma conta, entrar com e-mail e senha e visualizar somente suas próprias notas. As notas aparecem em um quadro de trabalho com três colunas: Pendente, Desenvolvimento e Concluído.

Ao final, a aplicação estará publicada na internet pelo Firebase Hosting.

Tempo sugerido: 8 a 12 horas, divididas em etapas curtas.

## Resultado esperado

A aplicação deve permitir:

1. criar uma conta;
2. entrar e sair;
3. solicitar recuperação de senha;
4. criar nota com título e descrição;
5. editar e excluir nota;
6. mover nota entre as colunas;
7. arrastar e soltar no computador;
8. mover por botões no celular ou teclado;
9. manter os dados depois de atualizar a página;
10. impedir que um usuário acesse notas de outro.

## Etapa 1 — Entender antes de programar

### O problema

Anotações soltas não mostram o estágio do trabalho. O Kanban resolve isso representando o fluxo visualmente.

### Estados

| Valor salvo | Texto exibido | Significado |
|---|---|---|
| `pendente` | Pendente | ainda não começou |
| `desenvolvimento` | Desenvolvimento | está sendo realizada |
| `concluido` | Concluído | foi finalizada |

### Modelo documental

Cada conta criada pelo Firebase recebe um identificador único chamado `uid`.

Usaremos este caminho:

```text
users/{uid}/notes/{noteId}
```

Isso significa: dentro do espaço do usuário existe uma coleção de notas.

Checkpoint: desenhe no papel dois usuários diferentes e pelo menos duas notas para cada um.

## Etapa 2 — Preparar o projeto

Crie a pasta e inicialize um projeto Vite ou use os arquivos fornecidos:

```bash
npm install
cp .env.example .env.local
```

Comandos úteis:

```bash
npm run dev
npm test
npm run build
```

Observe `package.json`. Ele registra dependências e scripts reproduzíveis. Evite instalar bibliotecas globalmente sem necessidade.

Checkpoint: `npm test` deve concluir os testes de domínio e interface.

## Etapa 3 — Criar o projeto no Firebase

1. acesse o Firebase Console;
2. escolha “Adicionar projeto”;
3. defina um nome e um identificador único;
4. não é obrigatório ativar Analytics nesta atividade;
5. adicione um aplicativo Web;
6. copie a configuração web.

Preencha `.env.local`. As variáveis precisam começar com `VITE_` para serem lidas pelo Vite.

Atenção: não use conta de serviço no navegador. Chaves administrativas permitem ações privilegiadas e pertencem somente a ambientes de servidor.

Checkpoint: `src/firebase.js` deve iniciar sem informar configuração ausente.

## Etapa 4 — Ativar e compreender a autenticação

Ative E-mail/senha em Authentication > Método de login.

No código, observe quatro operações:

- `createUserWithEmailAndPassword`: cria a conta;
- `signInWithEmailAndPassword`: entra;
- `signOut`: encerra a sessão;
- `sendPasswordResetEmail`: envia recuperação.

`onAuthStateChanged` é o observador da sessão. Quando recebe um usuário, exibimos o quadro. Quando recebe `null`, exibimos a tela de acesso.

Checkpoint:

- crie uma conta no emulador;
- saia;
- entre novamente;
- tente uma senha inválida e observe a mensagem.

## Etapa 5 — Criar o Firestore

Crie o banco em modo de produção. Escolha uma região próxima do público.

No Firestore:

- coleção é um conjunto de documentos;
- documento é um registro;
- campo é uma informação do documento;
- subcoleção é uma coleção dentro do caminho de um documento.

Campos usados:

- `title`: texto obrigatório, até 80 caracteres;
- `content`: texto opcional, até 1000 caracteres;
- `status`: uma das três etapas;
- `order`: número usado para ordenação;
- `userId`: proprietário da nota;
- `createdAt` e `updatedAt`: horários do servidor.

Checkpoint: explique por que `createdAt` usa `serverTimestamp()` em vez do relógio do navegador.

## Etapa 6 — Criar notas

A função `makeNewNote` limpa espaços e define o estado inicial como `pendente`.

A gravação usa:

```js
addDoc(collection(db, "users", uid, "notes"), dados)
```

Antes de salvar, `validateNoteInput` verifica título e tamanho. Essa validação melhora a experiência, mas não é a fronteira de segurança. As regras repetem as limitações no servidor.

Checkpoint: crie uma nota sem descrição e outra com descrição.

## Etapa 7 — Atualização em tempo real

Usamos `onSnapshot` na coleção do usuário. O Firebase envia uma nova fotografia da consulta sempre que os dados mudam.

Fluxo:

```text
Firestore → onSnapshot → lista de notas → agrupamento → renderização
```

A função `groupNotesByStatus` sempre cria as três colunas, mesmo quando alguma está vazia.

Checkpoint: abra duas janelas com a mesma conta. Crie uma nota em uma delas e observe a outra.

## Etapa 8 — Editar e excluir

Editar usa `updateDoc`. Excluir usa `deleteDoc` após confirmação.

A interface guarda `editingId` somente enquanto o formulário está editando. A identidade real do documento continua no Firestore.

Pergunta: por que nunca devemos confiar em um identificador vindo da tela sem aplicar regras no banco?

Checkpoint:

- altere título e descrição;
- cancele uma edição;
- exclua uma nota;
- recarregue a página.

## Etapa 9 — Construir o Kanban

`groupNotesByStatus` separa as notas por estado. A interface cria um cartão com `createNoteCard`.

O texto do usuário é aplicado com `textContent`. Isso evita interpretar títulos e descrições como HTML.

Para mover por botão, calculamos a etapa anterior ou seguinte com `getAdjacentStatus` e persistimos:

```js
updateDoc(referencia, {
  status: novoStatus,
  order: Date.now(),
  updatedAt: serverTimestamp()
})
```

Checkpoint: tente mover uma nota além da primeira e da última coluna. Os botões impossíveis devem estar desativados.

## Etapa 10 — Arrastar e soltar

No início do arraste, o identificador da nota vai para `dataTransfer`.

No destino:

1. `dragover` permite a entrega;
2. `drop` recebe o identificador;
3. a nota é localizada na lista atual;
4. `moveNote` atualiza o documento;
5. `onSnapshot` redesenha o quadro.

Drag-and-drop não funciona igualmente bem para todas as pessoas ou dispositivos. Por isso os botões de seta não são opcionais: são uma alternativa funcional.

Checkpoint: mova uma nota pelo mouse e depois somente pelos botões.

## Etapa 11 — Proteger dados com regras

A regra central é:

```text
request.auth.uid == userId
```

As regras também:

- negam usuários não autenticados;
- recusam campos desconhecidos;
- limitam tamanho de título e descrição;
- aceitam somente três estados;
- impedem trocar `userId` durante atualização;
- negam qualquer caminho não declarado.

Execute:

```bash
npm run test:rules
```

Os testes usam três situações:

1. proprietário autenticado;
2. outro usuário autenticado;
3. visitante não autenticado.

Checkpoint: altere temporariamente uma regra no emulador, observe um teste falhar e restaure a proteção.

No modo de desenvolvimento, a aplicação conecta aos emuladores por padrão. Isso evita gravar exercícios no projeto de produção por engano. Inicie Authentication e Firestore antes do Vite:

```bash
firebase emulators:start --only auth,firestore
```

Use `VITE_USE_EMULATORS=false` somente quando houver intenção explícita de acessar a produção localmente.

## Etapa 12 — Testar como usuário

Roteiro mínimo:

- [ ] cadastro funciona;
- [ ] login inválido informa erro sem revelar detalhes;
- [ ] duas contas não compartilham notas;
- [ ] criar, editar e excluir funcionam;
- [ ] movimento por seta funciona;
- [ ] drag-and-drop persiste;
- [ ] recarregar mantém os dados;
- [ ] logout volta para a tela de entrada;
- [ ] tema claro/escuro funciona;
- [ ] aplicação funciona em largura de celular.

## Etapa 13 — Gerar o build

```bash
npm run build
```

O Vite cria a pasta `dist`. Esta pasta contém a versão otimizada para produção.

Teste o build:

```bash
npm run preview
```

Não publique `src` manualmente no Hosting quando o projeto está configurado para usar `dist`.

## Etapa 14 — Fazer deploy

Confirme o projeto para evitar publicar no ambiente errado:

```bash
firebase projects:list
firebase use
```

Publique:

```bash
firebase deploy --project seu-projeto --only firestore,hosting
```

Anote a URL final. Repita o roteiro de testes no endereço publicado.

## Etapa 15 — Diagnóstico de erros comuns

### `auth/operation-not-allowed`

O método E-mail/senha não foi ativado no Firebase Authentication.

### `Missing or insufficient permissions`

As regras recusaram a operação. Confira o usuário autenticado, o caminho e `userId`.

### A aplicação abre, mas não conecta

Revise `.env.local`, reinicie o Vite e verifique se o aplicativo Web pertence ao mesmo projeto.

### O emulador do Firestore não inicia

Confirme Java 21 e se a porta 8080 está livre.

### A nota muda de coluna, mas volta depois

O estado foi alterado somente no DOM. Persista `status` com `updateDoc`.

### O deploy foi para outro projeto

Use sempre `--project identificador` e confira `.firebaserc`.

## Desafios de evolução

1. adicionar etiquetas por cor;
2. permitir busca por título;
3. adicionar data limite;
4. criar prioridade baixa, média e alta;
5. ordenar dentro da mesma coluna;
6. usar confirmação por e-mail;
7. adicionar login Google;
8. criar modo arquivado sem perder histórico;
9. escrever testes de acessibilidade automatizados;
10. transformar o projeto em PWA.

## Entrega do aluno

Entregue:

- repositório sem segredos;
- URL do Firebase Hosting;
- captura das regras publicadas;
- conta de demonstração criada pelo avaliador, não uma senha compartilhada;
- pequeno relatório com decisões, dificuldades e melhorias futuras;
- evidência de testes executados.

## Critérios de avaliação

| Critério | Pontos |
|---|---:|
| autenticação e sessão | 2,0 |
| CRUD das notas | 2,0 |
| Kanban e persistência do movimento | 2,0 |
| regras e isolamento por usuário | 2,0 |
| responsividade, acessibilidade e clareza | 1,0 |
| testes, documentação e deploy | 1,0 |

Total: 10 pontos.
