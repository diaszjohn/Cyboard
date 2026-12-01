# Atividades de fixação

## Atividade 1 — Leia o fluxo

Explique, com suas palavras, o caminho completo quando o usuário cria uma nota:

```text
formulário → validação → addDoc → Firestore → onSnapshot → renderização
```

## Atividade 2 — Complete a tabela

| Operação | Função Firebase | Resultado esperado |
|---|---|---|
| criar conta |  |  |
| entrar |  |  |
| criar nota |  |  |
| editar nota |  |  |
| excluir nota |  |  |
| observar mudanças |  |  |

## Atividade 3 — Isolamento

Crie dois usuários no emulador. Cada um deve criar duas notas. Registre evidências de que nenhum consegue visualizar as notas do outro.

## Atividade 4 — Regra adversarial

Tente gravar:

- status `arquivado`;
- título com 81 caracteres;
- campo extra `admin: true`;
- `userId` de outra pessoa.

Preveja o resultado antes de executar os testes.

## Atividade 5 — Movimento acessível

Mova a mesma nota:

1. arrastando com mouse;
2. usando os botões de seta;
3. em uma largura de celular.

Explique por que mais de uma forma de interação é necessária.

## Atividade 6 — Correção de bug

Comente temporariamente o `updateDoc` de `moveNote`. A interface ainda funciona? O que acontece ao recarregar? Corrija e registre a causa.

## Atividade 7 — Evolução individual

Escolha uma melhoria:

- busca;
- prioridade;
- data limite;
- etiquetas;
- arquivamento.

Antes de implementar, escreva:

- novo requisito;
- campos adicionais;
- alteração das regras;
- testes necessários;
- impacto na interface.

## Desafio final

Apresente em cinco minutos:

1. problema resolvido;
2. arquitetura;
3. demonstração;
4. regra de segurança principal;
5. teste mais importante;
6. melhoria futura.
