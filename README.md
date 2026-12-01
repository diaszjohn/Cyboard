# Notas Kanban — projeto de referência com Firebase

Aplicação didática de bloco de notas com autenticação, dados privados por usuário, atualização em tempo real e quadro Kanban com três etapas:

- Pendente;
- Desenvolvimento;
- Concluído.

A nota pode ser movimentada por arrastar e soltar ou pelos botões de seta, alternativa importante para teclado, telas sensíveis ao toque e acessibilidade.

Aplicação publicada: https://notas-kanban-aula.web.app

## O que o aluno aprende

- criar um projeto web com Vite e JavaScript modular;
- cadastrar e autenticar usuários com Firebase Authentication;
- salvar, consultar, editar e excluir documentos no Cloud Firestore;
- separar os dados de cada usuário pelo `uid`;
- proteger dados com regras do Firestore, sem confiar somente na interface;
- usar `onSnapshot` para receber alterações em tempo real;
- implementar um quadro Kanban com drag-and-drop;
- testar regras e funções antes do deploy;
- publicar uma aplicação no Firebase Hosting.

## Tecnologias

- HTML5 semântico;
- CSS responsivo com tema claro/escuro;
- JavaScript ES Modules;
- Vite;
- Firebase Authentication;
- Cloud Firestore;
- Firebase Hosting;
- Vitest e JSDOM;
- Firebase Local Emulator Suite.

## Estrutura principal

```text
.
├── apresentacao/          # PPTX, PDF, roteiro e imagens
├── docs/                  # material didático detalhado
├── src/
│   ├── domain.js          # regras puras das notas
│   ├── firebase.js        # inicialização do Firebase
│   ├── main.js            # autenticação, Firestore e eventos
│   ├── styles.css         # layout responsivo e temas
│   └── ui.js              # criação segura dos cartões
├── tests/
│   ├── domain.test.js
│   ├── firestore.rules.test.js
│   └── ui.test.js
├── firestore.rules
├── firebase.json
├── index.html
└── package.json
```

## 1. Pré-requisitos

Instale:

- Node.js 20, 22 ou 24 LTS;
- npm;
- Java 21 para o emulador do Firestore;
- Firebase CLI.

Confirme:

```bash
node --version
npm --version
java -version
firebase --version
```

Faça login no Firebase:

```bash
firebase login
```

## 2. Baixar e preparar

```bash
npm install
cp .env.example .env.local
```

Não publique `.env.local`. O arquivo já está ignorado pelo Git.

## 3. Criar o projeto Firebase do zero

No Firebase Console:

1. clique em “Adicionar projeto”;
2. use um identificador único, como `notas-kanban-seunome`;
3. o Google Analytics é opcional para esta aula;
4. conclua a criação;
5. na visão geral, adicione um aplicativo Web;
6. copie a configuração exibida.

Preencha `.env.local`:

```dotenv
VITE_FIREBASE_API_KEY=...
VITE_FIREBASE_AUTH_DOMAIN=seu-projeto.firebaseapp.com
VITE_FIREBASE_PROJECT_ID=seu-projeto
VITE_FIREBASE_STORAGE_BUCKET=seu-projeto.firebasestorage.app
VITE_FIREBASE_MESSAGING_SENDER_ID=...
VITE_FIREBASE_APP_ID=...
```

A configuração web identifica o projeto, mas a proteção real dos dados está nas regras do Firestore e na autenticação. Nunca coloque chaves administrativas ou contas de serviço no front-end.

## 4. Ativar autenticação

No Firebase Console:

1. abra “Authentication”;
2. clique em “Começar”;
3. abra “Método de login”;
4. selecione “E-mail/senha”;
5. ative a primeira opção de e-mail e senha;
6. salve.

A aplicação oferece criar conta, entrar, sair e recuperar senha.

## 5. Criar o Firestore

1. abra “Firestore Database”;
2. clique em “Criar banco de dados”;
3. escolha o modo de produção;
4. selecione uma região próxima dos usuários — este projeto usa `southamerica-east1`;
5. conclua.

Não use regras abertas em produção.

## 6. Modelo de dados

Cada usuário possui sua própria subcoleção:

```text
users/{uid}/notes/{noteId}
```

Exemplo de documento:

```json
{
  "title": "Revisar regras",
  "content": "Testar acesso com dois usuários",
  "status": "pendente",
  "order": 1796050000000,
  "userId": "uid-do-usuario",
  "createdAt": "timestamp do servidor",
  "updatedAt": "timestamp do servidor"
}
```

O caminho já separa os usuários. As regras ainda verificam `request.auth.uid == userId`, porque organização visual não substitui autorização.

## 7. Executar localmente

```bash
npm run dev
```

Abra o endereço exibido pelo Vite.

Durante o desenvolvimento, a aplicação conecta aos emuladores por padrão. Esse comportamento evita que exercícios locais gravem dados no projeto de produção por engano. Inicie-os em outro terminal antes do Vite:

```bash
firebase emulators:start --only auth,firestore
```

A interface dos emuladores fica, por padrão, em `http://127.0.0.1:4000`.

Somente quando houver intenção explícita de testar a produção localmente, crie `.env.development.local` com:

```dotenv
VITE_USE_EMULATORS=false
```

Não use essa opção em exercícios comuns da turma.

## 8. Executar testes

Funções e componentes:

```bash
npm test
```

Regras do Firestore:

```bash
npm run test:rules
```

Build de produção:

```bash
npm run build
```

Validação completa:

```bash
npm run check
```

O projeto possui 10 testes de domínio/interface e 6 testes das regras de segurança.

## 9. Publicar regras e site

Associe o diretório ao projeto correto em `.firebaserc` ou use o identificador explicitamente.

```bash
npm run build
firebase deploy --project seu-projeto --only firestore,hosting
```

Depois do deploy, verifique:

- criação e entrada de conta;
- criação de nota;
- edição e exclusão;
- movimento entre as três colunas;
- atualização após recarregar a página;
- isolamento usando duas contas diferentes;
- layout no celular;
- saída e nova entrada.

## Segurança aplicada

- somente usuários autenticados acessam notas;
- cada usuário acessa apenas `users/{seu uid}/notes`;
- `userId` precisa coincidir com o usuário autenticado;
- somente os campos previstos são aceitos;
- título, conteúdo, status e ordem são validados no servidor;
- estados aceitos: `pendente`, `desenvolvimento` e `concluido`;
- conteúdo renderizado com `textContent`, evitando inserir HTML do usuário;
- configuração local e arquivos de ambiente não entram no Git.

## Decisões de acessibilidade

- HTML semântico e link “Pular para o conteúdo”;
- foco visível;
- mensagens com `aria-live`;
- contraste nos temas claro e escuro;
- botões de seta como alternativa ao drag-and-drop;
- cartões alcançáveis pelo teclado;
- respeito a `prefers-reduced-motion`;
- quadro horizontal no celular para preservar as três etapas.

## Fluxo sugerido para a aula

1. compreender o problema e desenhar o modelo;
2. executar os testes e observar o estado inicial;
3. configurar Firebase e variáveis de ambiente;
4. implementar autenticação;
5. criar o CRUD de notas;
6. escutar dados em tempo real;
7. organizar o Kanban;
8. adicionar drag-and-drop e alternativa acessível;
9. escrever e testar regras;
10. gerar build e publicar.

O tutorial completo está em `docs/GUIA-DO-ALUNO.md`.
