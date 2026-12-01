# Plano de aula — Notas Kanban com Firebase

Carga sugerida: 12 horas, adaptável para 8 horas.

## Competências

- desenvolver interface web responsiva;
- integrar front-end com serviço de autenticação e banco documental;
- aplicar CRUD e atualização em tempo real;
- implementar regras de autorização por usuário;
- testar e publicar uma aplicação web.

## Sequência didática

### Encontro 1 — Problema, arquitetura e preparação (2h)

- demonstração do produto final;
- levantamento de requisitos;
- desenho do fluxo de autenticação;
- modelo `users/{uid}/notes/{noteId}`;
- instalação, scripts e testes iniciais.

Evidência: diagrama e projeto executando localmente.

### Encontro 2 — Autenticação (2h)

- criação do projeto Firebase;
- aplicativo Web e variáveis de ambiente;
- cadastro, entrada, saída e recuperação;
- observação de sessão com `onAuthStateChanged`;
- mensagens de erro apropriadas.

Evidência: aluno cria uma conta no emulador, sai e entra novamente.

### Encontro 3 — Firestore e CRUD (2h)

- coleções, documentos e subcoleções;
- criação de notas;
- consulta em tempo real;
- edição e exclusão;
- timestamps do servidor.

Evidência: CRUD completo com atualização após recarregar.

### Encontro 4 — Kanban e interação (2h)

- agrupamento por estado;
- renderização segura com `textContent`;
- movimento por botões;
- drag-and-drop;
- alternativa acessível e responsividade.

Evidência: nota movida por mouse e por botão com persistência.

### Encontro 5 — Segurança e testes (2h)

- diferença entre esconder interface e autorizar no servidor;
- regras por UID;
- validação de campos;
- emuladores;
- testes de proprietário, intruso e visitante.

Evidência: testes das regras aprovados e tentativa de acesso cruzado bloqueada.

### Encontro 6 — Deploy e apresentação (2h)

- build de produção;
- publicação de regras e Hosting;
- roteiro de QA no endereço público;
- apresentação técnica curta;
- retrospectiva e próximos desafios.

Evidência: URL funcional, checklist e apresentação.

## Metodologia

- demonstração curta;
- implementação guiada em pequenos passos;
- checkpoint a cada etapa;
- pares para diagnóstico;
- explicação do aluno antes de copiar código;
- erro controlado para interpretar mensagens;
- mini revisão ao fim de cada encontro.

## Avaliação formativa

Perguntas durante o processo:

1. onde está a identidade do usuário?
2. por que a regra compara o UID?
3. o que acontece quando `onSnapshot` recebe uma alteração?
4. qual a diferença entre validação da interface e regra do banco?
5. por que o movimento precisa ser salvo no Firestore?
6. como verificar se duas contas estão isoladas?

## Recursos

- computador com navegador moderno;
- Node.js LTS, npm, Java 21 e Firebase CLI;
- projetor;
- Firebase Console;
- arquivos deste projeto;
- apresentação em `apresentacao/`;
- roteiro de atividades em `docs/ATIVIDADES.md`.

## Plano alternativo sem internet

Use Firebase Local Emulator Suite para Authentication e Firestore. Demonstre o deploy quando a conexão retornar. Os conceitos de autenticação, CRUD, regras e tempo real permanecem praticáveis localmente.
