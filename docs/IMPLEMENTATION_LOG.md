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


## 2026-12-31 — Consolidação do escopo e resolução de inconsistências documentais

### Objetivo
Resolver decisões pendentes e alinhar README, especificação, revisão técnica e estrutura do projeto para liberar a implementação simples da v0.1.

### Implementado
- Consolidado o escopo single-player da v0.1: radar abstrato, sinais simulados, intensidade, manifestações na interface e Game Over condicional.
- Definidos parâmetros iniciais: até três sinais simultâneos, raio virtual de 100 m e distância crítica virtual de 8 m.
- Definido modo simulado como fallback quando a localização real não estiver disponível.
- Confirmada persistência local limitada a preferências e histórico resumido, com Dexie/IndexedDB e backup JSON.
- Removidos mapa, câmera, AR, coleção e backend do escopo da v0.1.
- Simplificada a estrutura de referência para evitar módulos e assets sem uso.

### Arquivos modificados
- `README.md`
- `docs/MVP_SPECIFICATION.md`
- `docs/REVIEW.md`
- `docs/PROJECT_STRUCTURE.md`

### Validação
- Lint: NOT RUN — alteração documental.
- Testes: NOT RUN — alteração documental.
- Build: NOT RUN — alteração documental.
- E2E: NOT RUN — alteração documental.
- Deploy: NOT CHECKED — nenhuma alteração de aplicação publicada nesta etapa.

### Limitações e pendências
- Frequência e duração exatas dos comportamentos ficam para balanceamento simples durante a implementação.
- Não há implementação funcional nesta etapa.
- Configuração real de GitHub Actions e Render será validada após existir aplicação.

### Documentação
- Documentos listados acima atualizados; este log registra a alteração documental.

### Commit
- SHA: será preenchido após a criação do commit.
- Mensagem: docs: simplify v0.1 scope and resolve specification gaps.
