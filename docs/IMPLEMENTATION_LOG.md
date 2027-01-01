# Ghost Detector — Implementation Log

Este documento registra alterações efetivamente implementadas no repositório. Deve ser atualizado pelo Gemini ao concluir cada tarefa ou etapa relevante.

## Regras de preenchimento

- Registrar somente trabalho realmente realizado.
- Não declarar lint, testes, build ou deploy como aprovados sem executar e verificar o resultado.
- Distinguir arquivos criados, modificados e removidos.
- Registrar decisões técnicas relevantes e explicar desvios da documentação aprovada.
- Informar limitações conhecidas e tarefas não concluídas.
- Registrar o SHA e a mensagem do commit correspondente quando disponível.
- Não usar este documento como substituto do histórico Git; ele resume o trabalho e suas evidências.

## Modelo de entrada

Copiar este modelo para cada entrega:

```md
## YYYY-MM-DD — Título da entrega

### Objetivo
O que esta etapa deveria entregar.

### Implementado
- Funcionalidades concluídas.

### Arquivos criados
- `path/to/file`

### Arquivos modificados
- `path/to/file`

### Arquivos removidos
- Nenhum / lista.

### Decisões técnicas
- Decisão e justificativa, ou "Nenhuma".

### Validação
- Lint: PASS / FAIL / NOT RUN
- Testes: PASS / FAIL / NOT RUN (informar comando e resumo)
- Build: PASS / FAIL / NOT RUN (informar comando e resumo)
- E2E: PASS / FAIL / NOT RUN

### Limitações e pendências
- Itens conhecidos que não foram resolvidos.

### Documentação
- Documentos atualizados.

### Commit
- SHA:
- Mensagem:

### Deploy
- NOT CHECKED / SUCCESS / FAILED
- Evidência ou URL, se aplicável.
```

## Registro inicial

### 2026-12-31 — Documentação e preparação para v0.1

#### Objetivo
Consolidar as decisões de produto, estrutura do projeto, revisão documental/técnica e processo de registro antes da implementação funcional.

#### Implementado
- Criado este registro de implementação.
- Criado documento de Doc Review e Tech Review.
- README alinhado ao escopo da v0.1, com câmera/AR e manifestações por imagem adiadas para v0.2.
- Removida a coleção de entidades do ciclo principal e dos requisitos obrigatórios da primeira versão.
- Documentadas recomendações técnicas e decisões que ainda exigem aprovação.

#### Validação
- Lint: NOT RUN — etapa documental.
- Testes: NOT RUN — ainda não há aplicação implementada.
- Build: NOT RUN — ainda não há aplicação implementada.
- E2E: NOT RUN — ainda não há aplicação implementada.
- Deploy: NOT CHECKED — nenhuma publicação de aplicação foi validada nesta etapa.

#### Limitações e pendências
- A implementação da v0.1 ainda não começou.
- Decisões de produto listadas em `REVIEW.md` seção 3.4 precisam de aprovação.
- A configuração de GitHub Actions e Render ainda precisa ser implementada/verificada quando a aplicação existir.

#### Commit
- SHA: será preenchido após o commit desta documentação.
- Mensagem: documentação de preparação da v0.1.
