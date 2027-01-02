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

## 2026-12-31 — Primeira entrega da v0.1: scaffold, interface mobile-first e radar simulado

### Objetivo
Implementar o scaffold da aplicação com React, TypeScript e Vite, construir a interface mobile-first e entregar o primeiro radar funcional com entidades simuladas, mantendo rigorosamente o escopo aprovado da v0.1 e cobertura de testes para as regras centrais da simulação.

### Implementado
- Scaffold completo com React 19, TypeScript 5.8 (strict), Vite 6, ESLint 9 (flat config), Prettier 3, Vitest 3 e React Testing Library.
- Domínio puro de entidades (`src/features/entities/domain/entity.ts`) com os parâmetros consolidados da v0.1: até 3 sinais simultâneos, raio virtual de 100 m, distância crítica virtual de 8 m, cálculo de distância, rumo/direção cardeal e níveis de intensidade.
- Motor de simulação desacoplado de React e APIs do navegador (`src/features/entities/simulation/simulation.ts`), com relógio (`now`) e PRNG (`rng`) injetáveis, ciclo de investigação (`idle`, `active`, `ended`), comportamentos (`steady`, `intermittent`, `drifting`, `approaching`), expiração/desaparecimento inesperado, regra probabilística de manifestação (`evaluateManifestationCondition`) e projeção de leitura para o radar (`getRadarSnapshot`).
- Hook fino de orquestração (`src/features/exploration/useInvestigation.ts`) conectando o ciclo de investigação a um loop de atualização de 500 ms.
- Interface mobile-first de instrumento paranormal em CSS3 puro e SVG (`RadarDisplay`, `SignalMeter`, `App`), com modo simulado explicitamente identificado, medidor acessível de intensidade (texto + percentual + segmentos visuais), log de eventos em tempo real (`aria-live="polite"`), controles de iniciar/encerrar investigação sem penalidade e avisos de simulação fictícia e segurança.
- Suíte de testes unitários para regras centrais da simulação (15 testes) e testes de componentes do fluxo principal (2 testes).

### Arquivos criados
- `.gitignore`
- `.prettierignore`
- `.prettierrc`
- `eslint.config.js`
- `index.html`
- `package.json`
- `package-lock.json`
- `tsconfig.json`
- `vite.config.ts`
- `src/app/App.tsx`
- `src/app/main.tsx`
- `src/features/entities/domain/entity.ts`
- `src/features/entities/simulation/simulation.ts`
- `src/features/exploration/useInvestigation.ts`
- `src/features/radar/RadarDisplay.tsx`
- `src/features/radar/RadarDisplay.css`
- `src/features/radar/SignalMeter.tsx`
- `src/features/radar/SignalMeter.css`
- `src/styles/tokens.css`
- `src/styles/global.css`
- `src/styles/App.css`
- `tests/setup.ts`
- `tests/unit/simulation.test.ts`
- `tests/components/App.test.tsx`

### Arquivos modificados
- `README.md`
- `docs/IMPLEMENTATION_LOG.md`

### Arquivos removidos
- Nenhum.

### Decisões técnicas
- **Simulação pura em coordenadas cartesianas virtuais relativas ao jogador (`x`, `y` em metros):** simplifica o cálculo determinístico de distância, rumo e comportamentos sem depender de GPS real ou bibliotecas externas, facilitando a integração futura com deslocamentos aproximados da Geolocation API.
- **Radar implementado com SVG + CSS3 puro (sem Canvas nem bibliotecas visuais):** atende ao critério de simplicidade do `REVIEW.md`, garante nitidez em qualquer densidade de tela mobile, facilita acessibilidade (`role="img"`, `aria-label`) e respeita `prefers-reduced-motion`.
- **Dependências estritamente limitadas à primeira entrega:** não foram instalados `dexie`, `vite-plugin-pwa`, `@playwright/test`, Leaflet ou bibliotecas de câmera/AR nesta etapa, evitando dependências sem uso antes das entregas correspondentes.
- **Sem fontes externas (CDN) e com favicon SVG inline:** evita requisições externas desnecessárias, reduz latência e elimina erro 404 de `/favicon.ico`.
- **Árvore de diretórios sem pastas vazias:** seguida a convenção de `docs/PROJECT_STRUCTURE.md` criando somente diretórios com código real nesta entrega.

### Validação
- Format: PASS (`npm run format:check` — todos os arquivos compatíveis com Prettier)
- Lint: PASS (`npm run lint` — 0 erros, 0 warnings)
- Testes: PASS (`npm test` — 2 arquivos de teste, 17 testes aprovados em 2.15s)
- Build: PASS (`npm run build` — `tsc --noEmit` + `vite build`, 38 módulos transformados em 1.64s)
- Verificação visual mobile (390×844): PASS (estados pronto, ativo com blips simulados e encerrado validados no navegador; corrigidos alinhamento de rótulos, legenda de espera centralizada e favicon inline)
- E2E: NOT RUN (Playwright reservado para entrega posterior)

### Limitações e pendências
- Operação atual exclusivamente em modo simulado; adaptador de Geolocation API e orientação opcional ficam para entrega posterior da v0.1.
- Evento visual de manifestação/Game Over e efeitos sonoros (Web Audio API) ficam para a próxima etapa da v0.1 (a regra probabilística `evaluateManifestationCondition` já está modelada e testada no motor).
- Persistência local (Dexie/IndexedDB + backup JSON), configuração de PWA (`vite-plugin-pwa`), testes E2E (Playwright) e workflow de CI no GitHub Actions ficam para entregas seguintes da v0.1.

### Documentação
- `README.md` (status do projeto atualizado)
- `docs/IMPLEMENTATION_LOG.md` (esta entrada)

### Commit
- SHA: `782c4aece4b9ce71dc686185c2c71a370868ab14`
- Mensagem: `feat: scaffold v0.1 app with mobile-first UI and simulated radar`

### Deploy
- NOT CHECKED (pipeline de CI/CD e hospedagem no Render ainda não configurados nesta entrega).

## 2026-12-31 — Revisão independente e correções documentais da primeira entrega

### Objetivo
Registrar o Doc Review e Tech Review independentes da primeira entrega e corrigir as ressalvas documentais identificadas.

### Implementado
- README reorganizado para separar o que já foi implementado das etapas planejadas da v0.1.
- Removidas contradições que apresentavam câmera, AR, mapas e coleção como requisitos da v0.1.
- Stack alinhada ao código existente e às decisões aprovadas; Leaflet, OpenStreetMap e MediaDevices API não fazem parte da v0.1.
- Especificação atualizada com os parâmetros consolidados: até 3 sinais, raio virtual de 100 m e distância crítica virtual de 8 m.
- Documentada a regra recomendada de uma tentativa de manifestação por entrada na zona crítica.
- REVIEW atualizado com a revisão independente da primeira entrega, ressalvas técnicas e próxima etapa recomendada.
- Gate documental atualizado para não manter decisões já aprovadas como pendentes.

### Arquivos modificados
- `README.md`
- `docs/MVP_SPECIFICATION.md`
- `docs/REVIEW.md`
- `docs/IMPLEMENTATION_LOG.md`

### Validação
- Revisão textual dos quatro documentos após as alterações: PASS.
- Lint: NOT RUN — alteração exclusivamente documental.
- Testes: NOT RUN — alteração exclusivamente documental.
- Build: NOT RUN — alteração exclusivamente documental.
- E2E: NOT RUN.
- Deploy: NOT CHECKED — nenhuma alteração de aplicação ou infraestrutura.

### Limitações e pendências
- A manifestação ainda não está integrada ao ciclo da simulação; permanece como próxima entrega de código.
- Geolocation, Dexie/IndexedDB, PWA e CI permanecem etapas posteriores.
- A revisão não executou independentemente os comandos de validação reportados pelo Gemini na primeira entrega.
- O CI/CD e o deploy no Render ainda não foram verificados.

### Commit
- Commits desta atualização documental:
  - README: `a8ad3654509ea48a4cae8afeaca32b3b6c55b544`
  - MVP Specification: `3d3a5f4c644d369053d1da890c4afbad29965ce0`
  - Review: `695ec40b73fe22dbb9b4a5e3a1471da634063a3b`
- SHA deste registro: `6212ebc5022a7c9dcfad1865db8038c2346e8b17` (commit anterior ao ajuste deste campo).
- Mensagem: `docs: record first delivery review and documentation corrections`

### Deploy
- NOT CHECKED — alteração documental; pipeline e hospedagem permanecem não verificados.

## 2027-01-01 — Configuração inicial de CI/CD e Render

### Objetivo
Preparar a validação automatizada e o deploy contínuo da aplicação estática na branch `main`.

### Implementado
- Criado `.github/workflows/ci.yml` com gatilhos de push em `main` e pull requests direcionados a `main`.
- Pipeline executa `npm ci`, ESLint, Vitest e build de produção com Node.js 22.
- Adicionadas permissões mínimas de leitura, timeout e cancelamento de execuções obsoletas.
- Criado `render.yaml` para um Static Site Vite, com publicação de `./dist`, fallback SPA e cabeçalhos de segurança.
- Configurado `autoDeployTrigger: checksPass`, para o Render aguardar os checks de CI.
- Criado Blueprint `ghost-detector` no workspace Render, com sincronização automática da branch `main`.

### Validação
- GitHub Actions run #2: PASS.
- ESLint: PASS.
- Vitest: PASS.
- Build de produção: PASS.
- O primeiro run foi cancelado quando o commit seguinte chegou; o run #2, referente ao commit do Blueprint, concluiu com sucesso.
- Plano inicial do Blueprint: PLANNED, aguardando aprovação explícita para aplicar e criar o serviço.
- Deploy público: NOT DEPLOYED — serviço ainda não foi criado/aplicado.

### Arquivos
- `.github/workflows/ci.yml`
- `render.yaml`
- `README.md`
- `docs/IMPLEMENTATION_LOG.md`

### Evidência
- Workflow run: https://github.com/josevitor10975/ghost-detector/actions/runs/53072134384
- Commit do workflow: `1087d2ea59d619889d9b04f09d68433372f1146c`
- Commit do Blueprint: `50dbbb7612ae75ef743721dfcfb4c4fa65ff50d7`
- Blueprint ID: `exs-dcrgefflot8c73evf340`
- Plano inicial: https://dashboard.render.com/blueprint/exs-dcrgefflot8c73evf340/sync/exe-dcrgefvlot8c73evf410

### Pendência
Aprovar o plano inicial do Blueprint no Render para criar o Static Site e iniciar a primeira publicação. Após a aprovação, pushes subsequentes em `main` serão sincronizados automaticamente, condicionados aos checks de CI.

## 2027-01-01 — Etapa 2 da v0.1: manifestação, Game Over e áudio opcional

### Objetivo
Integrar `evaluateManifestationCondition()` ao ciclo da simulação com no máximo uma tentativa por entrada na zona crítica, encerrar automaticamente a investigação com estado visual de Game Over e adicionar efeito sonoro curto e opcional via Web Audio API, mantendo a arquitetura atual sem novas dependências.

### Implementado
- Integração de `evaluateManifestationCondition()` em `tickSimulation()` (`src/features/entities/simulation/simulation.ts`), avaliando no máximo uma tentativa por entrada de cada entidade visível na zona crítica (`<= 8 m`) por meio da flag `criticalAttempted` (resetada apenas quando a entidade sai da zona crítica).
- Emissão de evento explícito `entity_manifested`, registro de `manifestation` (`entityId`, `distanceMeters`, `bearingDegrees`, `cardinalDirection`, `timestamp`) e `endReason: 'manifestation'` no estado da simulação, encerrando automaticamente a investigação (`status: 'ended'`, `entities: []`) e retornando imediatamente para impedir eventos duplicados no mesmo tick ou em ticks subsequentes.
- Adaptador opcional de áudio em `src/lib/manifestationAudio.ts` usando Web Audio API nativa (síntese curta de ~0,62 s com glide descendente e filtro low-pass), respeitando políticas de autoplay (`unlock()` no gesto do usuário ao iniciar investigação ou ativar som) e degradando silenciosamente sem erros quando não suportado ou bloqueado.
- Atualização de `useInvestigation.ts` com controle de áudio opcional (`audioEnabled`, `audioSupported`, `audioStatus`, `toggleAudio`), exposição de `isGameOver`/`manifestation`/`endReason` e proteção contra reprodução duplicada do efeito sonoro para a mesma manifestação.
- Componente visual de manifestação e Game Over (`src/features/radar/ManifestationAlert.tsx` e `ManifestationAlert.css`) com silhueta espectral em SVG puro, alerta acessível (`role="alert"`, `aria-live="assertive"`), resumo de distância/setor, indicação opcional quando o áudio está mudo/indisponível/bloqueado e botão de reinício imediato (`Iniciar nova investigação`) sem recarregar a página.
- Suíte de testes ampliada para 28 testes (21 unitários de simulação, 3 unitários do adaptador de áudio e 4 testes de componentes) cobrindo todos os 7 cenários obrigatórios da etapa.

### Arquivos criados
- `src/lib/manifestationAudio.ts`
- `src/features/radar/ManifestationAlert.tsx`
- `src/features/radar/ManifestationAlert.css`
- `tests/unit/manifestationAudio.test.ts`

### Arquivos modificados
- `src/features/entities/domain/entity.ts`
- `src/features/entities/simulation/simulation.ts`
- `src/features/exploration/useInvestigation.ts`
- `src/app/App.tsx`
- `src/styles/App.css`
- `tests/unit/simulation.test.ts`
- `tests/components/App.test.tsx`
- `README.md`
- `docs/IMPLEMENTATION_LOG.md`

### Arquivos removidos
- Nenhum.

### Decisões técnicas
- **Rastreamento por entrada na zona crítica (`criticalAttempted` em `SimulatedEntity`):** impede sorteios repetidos a cada tick de 500 ms enquanto a entidade permanece dentro de `<= 8 m`, permitindo nova tentativa única somente se a entidade sair da zona crítica (`> 8 m`) e retornar.
- **Preservação de `InvestigationStatus = 'idle' | 'active' | 'ended'` com `endReason: 'manual' | 'manifestation'`:** evita refatorações amplas e mantém compatibilidade com o fluxo manual já existente, diferenciando explicitamente encerramento manual de Game Over.
- **Síntese Web Audio API sem arquivos externos nem bibliotecas adicionais:** gera o efeito sonoro curto localmente, zero dependências novas, zero requisições de rede e compatível com o escopo leve da v0.1.
- **Comunicação independente de áudio:** o estado visual de manifestação e Game Over é sempre exibido imediatamente, informando discretamente caso o som esteja mudo, indisponível ou bloqueado pelo navegador.

### Validação
- Format: PASS (`npm run format:check` — todos os arquivos compatíveis com Prettier)
- Lint: PASS (`npm run lint` — 0 erros, 0 warnings)
- Testes: PASS (`npm test` — 3 arquivos de teste, 28 testes aprovados em 2.28s)
- Build: PASS (`npm run build` — `tsc --noEmit` + `vite build`, 41 módulos transformados em 1.51s)
- Verificação visual mobile (390×844): PASS (0 erros de console, controle de áudio funcional e cabeçalho ajustado em duas linhas equilibradas para telas estreitas)
- E2E: NOT RUN (Playwright reservado para etapa posterior)

### Limitações e pendências
- Operação continua em modo simulado; Geolocation API (com fallback simulado), persistência local com Dexie.js/IndexedDB + backup JSON, PWA (`vite-plugin-pwa`) e testes E2E permanecem para as próximas etapas da v0.1.
- O deploy público no Render foi confirmado como concluído após a aprovação do Blueprint e os checks de CI.

### Documentação
- `README.md` (status da etapa e tabela de stack atualizados)
- `docs/IMPLEMENTATION_LOG.md` (esta entrada)

### Commit
- SHA: registrado no histórico da branch `main` no commit desta entrega.
- Mensagem: `feat: implement entity manifestation and game over`

### Deploy
- LIVE — deploy `dep-dcrgr0rncjis73bnknr0` concluído em 2027-01-01 às 02:21:03 UTC, commit `1a26b128c3a4fd21f543fa90a9fce2c75a74f7a3`.
- Serviço: `srv-dcrgfnqjnfac738l1790`.
- URL: https://ghost-detector-l4fs.onrender.com
- Trigger: `new_commit`.

## 2027-01-01 — Modernização da interface para White Theme minimalista com Tailwind CSS v4 e shadcn/ui

### Objetivo
Introduzir o design system com Tailwind CSS v4 (`@tailwindcss/vite`), `shadcn/ui` e `lucide-react`, migrando a camada de apresentação para um White Theme minimalista e mobile-first, sem alterar o motor de simulação, parâmetros de gameplay, fluxo de manifestação/Game Over ou regras de áudio.

### Implementado
- Configuração do Tailwind CSS v4 com plugin oficial `@tailwindcss/vite` em `vite.config.ts` e aliases `@/*` em `tsconfig.json` e `vite.config.ts`.
- Inicialização oficial do `shadcn/ui` via CLI (`npx shadcn@latest init`, preset `radix-nova`, CSS variables, Lucide icons) gerando `components.json`, `src/lib/utils.ts` e `src/styles/globals.css`.
- Adição seletiva apenas dos 4 componentes necessários via CLI (`npx shadcn@latest add button card badge separator`): `Button`, `Card`, `Badge` e `Separator` em `src/components/ui/`. (`Tooltip` não foi instalado por não haver necessidade real em interface mobile-first com rótulos explícitos.)
- Definição do White Theme como padrão obrigatório (`color-scheme: light` em `:root` e `html`, independente da preferência de aparência do dispositivo) com tokens semânticos em `src/styles/globals.css`: fundo quase branco, cards brancos com bordas cinza claras, texto quase preto, cinza neutro secundário, verde (`--signal`) reservado a sinais e atividade do radar e vermelho (`--destructive`) reservado à proximidade crítica e Game Over.
- Atualização visual de `App.tsx`, `RadarDisplay.tsx`, `RadarDisplay.css`, `SignalMeter.tsx`, `ManifestationAlert.tsx` e `index.html`, preservando intacto o radar SVG autoral com suas animações (`radar-sweep-rotate`, `blip-pulse`, `blip-flicker`), todos os atributos ARIA (`aria-live`, `role="meter"`, `role="alert"`, `role="img"`), foco visível e `@media (prefers-reduced-motion: reduce)`.
- Limpeza dos arquivos CSS legados do tema escuro (`tokens.css`, `global.css`, `App.css`, `SignalMeter.css`, `ManifestationAlert.css`).
- Lockfile (`package-lock.json`) sincronizado e validado com `npm ci`.

### Dependências adicionadas
- Runtime / build UI: `tailwindcss`, `@tailwindcss/vite`, `shadcn`, `radix-ui`, `class-variance-authority`, `cn`, `lucide-react`, `tw-animate-css`, `@fontsource-variable/geist`.
- Desenvolvimento: `@types/node`.

### Arquivos criados
- `components.json`
- `src/components/ui/badge.tsx`
- `src/components/ui/button.tsx`
- `src/components/ui/card.tsx`
- `src/components/ui/separator.tsx`
- `src/lib/utils.ts`
- `src/styles/globals.css`

### Arquivos modificados
- `eslint.config.js`
- `index.html`
- `package.json`
- `package-lock.json`
- `tsconfig.json`
- `vite.config.ts`
- `src/app/App.tsx`
- `src/app/main.tsx`
- `src/features/radar/ManifestationAlert.tsx`
- `src/features/radar/RadarDisplay.css`
- `src/features/radar/RadarDisplay.tsx`
- `src/features/radar/SignalMeter.tsx`
- `README.md`
- `docs/PROJECT_STRUCTURE.md`
- `docs/IMPLEMENTATION_LOG.md`

### Arquivos removidos
- `src/styles/tokens.css`
- `src/styles/global.css`
- `src/styles/App.css`
- `src/features/radar/SignalMeter.css`
- `src/features/radar/ManifestationAlert.css`

### Decisões técnicas
- **Tailwind CSS v4 com `@tailwindcss/vite` e `@theme inline`:** segue a documentação oficial atual do Tailwind v4 e shadcn/ui, sem `tailwind.config.js` legado de v3.
- **White Theme fixo (`color-scheme: light` sem ativação automática de `.dark`):** garante identidade visual clara e consistente independentemente do tema do sistema operacional do dispositivo.
- **Seleção restrita de componentes shadcn/ui:** instalados somente `Button`, `Card`, `Badge` e `Separator`; `Tooltip` omitido por ser desnecessário em controles mobile-first já rotulados.
- **Radar SVG autoral preservado:** mantido em `RadarDisplay.tsx` + `RadarDisplay.css` com paleta clara de instrumento de precisão, preservando geometria, varredura animada, pulso de proximidade e anel crítico de 8 m.
- **Regra ESLint `react-refresh/only-export-components` ajustada somente em `src/components/ui/**`:** permite exportar variantes CVA (`buttonVariants`, `badgeVariants`) geradas pelo shadcn CLI sem enfraquecer o lint do restante da aplicação.
- **Zero alterações na lógica de jogo:** `entity.ts`, `simulation.ts`, `useInvestigation.ts`, `manifestationAudio.ts` e todos os testes existentes permaneceram inalterados.

### Validação
- `npm ci`: PASS (528 pacotes instalados de forma limpa a partir do `package-lock.json`)
- Lint: PASS (`npm run lint` — 0 erros, 0 warnings)
- Testes: PASS (`npm test` — 3 arquivos de teste, 28 testes aprovados em 2.91s)
- Build: PASS (`npm run build` — `tsc --noEmit` + `vite build`, 2402 módulos em 4.60s)
- Format: PASS (`npm run format:check` — todos os arquivos em conformidade com Prettier)
- Verificação visual mobile (`390×844`) e desktop (`1280×800`): PASS (White Theme ativo por padrão, contraste nítido, radar SVG com sweep e marcadores ativos, controle de áudio funcional, estados Pronto/Ativa/Encerrada validados, 0 erros de console e ausência de overflow horizontal)
- E2E: NOT RUN (reservado para etapa posterior)

### Limitações e pendências
- Próxima entrega funcional prevista no roadmap: integração da Geolocation API com fallback simulado, seguida de persistência local (Dexie.js/IndexedDB + backup JSON) e PWA.
- CI no GitHub Actions e deploy contínuo no Render serão validados automaticamente após o push deste commit na branch `main`.

### Documentação
- `README.md` (status e stack atualizados)
- `docs/PROJECT_STRUCTURE.md` (componentes shadcn/ui, `components.json`, `globals.css` e alias `@/*` documentados)
- `docs/IMPLEMENTATION_LOG.md` (esta entrada)
- `docs/MVP_SPECIFICATION.md` (não modificado — entrega estritamente visual/infraestrutura de UI)

### Commit
- SHA: registrado no histórico da branch `main` no commit desta entrega.
- Mensagem: `feat: introduce minimal white theme with shadcn ui`

### Deploy
- NOT CHECKED (aguarda execução do workflow de CI no GitHub Actions e sincronização automática do Render após push).

## 2027-01-01 — Ajuste visual para Dark Theme mantendo shadcn/ui

### Objetivo
Alternar o tema padrão da aplicação para Dark Theme minimalista preservando integralmente os componentes do `shadcn/ui` (`Button`, `Card`, `Badge`, `Separator`), Tailwind CSS v4, ícones `lucide-react`, radar SVG autoral e toda a lógica de simulação e áudio.

### Implementado
- Ativação do Dark Theme fixo (`<html class="dark">` em `index.html`, `color-scheme: dark` e tokens semânticos escuros em `:root, .dark` em `src/styles/globals.css`), com fundo obsidiana, cards escuros com bordas sutis, texto claro de alto contraste, verde (`--signal`) para sinais/atividade e vermelho (`--destructive`) para proximidade crítica e Game Over.
- Atualização dos gradientes e traços do radar SVG (`RadarDisplay.tsx`, `RadarDisplay.css`) e da silhueta espectral de Game Over (`ManifestationAlert.tsx`) para leitura em vidro escuro.
- Refinamento dos utilitários `dark:` nos badges de status, controle de áudio e botão de encerramento em `App.tsx` e `ManifestationAlert.tsx`.
- Atualização de `theme-color` (`#090b0a`) e favicon SVG inline em `index.html`.

### Arquivos modificados
- `index.html`
- `src/styles/globals.css`
- `src/app/App.tsx`
- `src/features/radar/RadarDisplay.tsx`
- `src/features/radar/RadarDisplay.css`
- `src/features/radar/ManifestationAlert.tsx`
- `README.md`
- `docs/PROJECT_STRUCTURE.md`
- `docs/IMPLEMENTATION_LOG.md`

### Validação
- Format: PASS (`npm run format:check`)
- Lint: PASS (`npm run lint` — 0 erros, 0 warnings)
- Testes: PASS (`npm test` — 3 arquivos, 28 testes aprovados em 2.77s)
- Build: PASS (`npm run build` — `tsc --noEmit` + `vite build`, 2402 módulos em 4.90s)
- Verificação visual mobile (`390×844`) e desktop (`1280×800`): PASS (Dark Theme ativo com alto contraste, radar animado com 2–3 sinais visíveis, controle de áudio funcional, 0 erros de console e ausência de overflow horizontal)

### Commit
- SHA: registrado no histórico da branch `main` no commit desta entrega.
- Mensagem: `feat: switch shadcn ui interface to dark theme`

### Deploy
- NOT CHECKED (sincronização automática do Render condicionada ao CI no GitHub Actions após push).

## 2027-01-01 — Frontend Design Redesign: White Theme editorial minimalista

### Objetivo
Executar um redesign consistente, editorial e com identidade própria da interface do Ghost Detector em White Theme padrão, guiado pela skill `frontend-design` da Anthropic, eliminando a aparência de dashboard SaaS e o excesso de cards/bordas/tiques de template, mantendo intactas todas as regras de negócio, simulação, radar, áudio, Game Over e testes.

### Skills utilizadas e avaliação
- **`frontend-design` (`anthropics/skills`, commit `719bc4d770751e89b8937629f83a2f87bcdef070`) — Instalada no projeto:** copiada via `npx skills add anthropics/skills --skill frontend-design -a antigravity --copy` em `.agents/skills/frontend-design/` e travada em `skills-lock.json`. Guiou a direção editorial, protagonismo único do radar, eliminação de cards SaaS repetitivos, remoção de rótulos `ALL-CAPS` e middle dots decorativos, e o processo em 2 passes (proposta visual aprovada antes da implementação + autocrítica com screenshots).
- **`ui-skill` (`lcanady/ui-skill`, `@lhi/ui-skill@2.1.2`) — Investigada e não instalada:** o preset Vite/React da skill assume Tailwind CSS v3 (`tailwind.config.ts`, `@tailwind base/components/utilities`), recomenda `framer-motion`/`clsx`/`tailwind-merge`/`forwardRef` e estrutura `src/components/features/`, além de impor `backdrop-blur-xl` e sombras em camada dupla por padrão — em conflito técnico com Tailwind CSS v4 / React 19 / `docs/PROJECT_STRUCTURE.md` e em conflito visual com o brief. Foram adotados apenas os critérios objetivos compatíveis (tokens semânticos, 4 estados interativos, contraste WCAG AA e guarda `prefers-reduced-motion`).

### Decisões de design
- **White Theme padrão fixo (`color-scheme: light`):** fundo branco puro (`#ffffff`), superfície auxiliar discreta (`#f5f5f4`), tinta principal (`#0a0a0a`), cinza secundário (`#59595e`, contraste ~7:1), divisores finos (`#e4e4e2`), verde técnico (`#15803d`) reservado estritamente a sinais ativos e detecção, e vermelho técnico (`#c81e1e`) reservado estritamente a perigo crítico (`≤ 8 m`) e Game Over.
- **Eliminação de cards empilhados:** removidos os dois `Card`s empilhados que envolviam o radar e a telemetria. O radar SVG repousa diretamente no palco branco sem moldura de card, sem gradiente radial decorativo e sem `backdrop-blur`. `Card` do `shadcn/ui` permanece reservado apenas à moldura editorial limpa da tela de **Game Over** (`shadow-none`, `border-t-2 border-t-destructive`).
- **Composição responsiva editorial:** coluna única limpa no mobile (`390×844`) com CTA principal acima da dobra, expandindo para layout editorial em 2 colunas no desktop (`lg:grid-cols-[1.15fr_0.85fr]`, `max-w-[920px]`) onde a experiência completa cabe em uma única tela `1280×800` sem scroll vertical.
- **Hierarquia tipográfica editorial em sentence case:** `Geist Variable` local com distância em destaque (`text-3xl`/`text-4xl tabular-nums`), eliminação de `ALL-CAPS` em metadados e de middle dots (`·`) decorativos, e `font-mono` reservado apenas a graus, relógio e marcas de escala do radar.
- **Reutilização seletiva de `shadcn/ui`:** `Button`, `Badge`, `Separator` e `Card` preservados sem instalar novos componentes ou bibliotecas.

### Componentes alterados
- `App` (`src/app/App.tsx`) — cabeçalho editorial, split em 2 colunas no desktop, leituras estruturadas por `Separator`, log de eventos com acento lateral sutil e rodapé em 2 colunas no desktop.
- `RadarDisplay` (`src/features/radar/RadarDisplay.tsx` e `RadarDisplay.css`) — radar protagonista sobre branco (`340×340` viewBox, até `420px` no desktop), disco plano `#fafafa`, anéis hairline, legenda em sentence case e todas as animações funcionais preservadas.
- `SignalMeter` (`src/features/radar/SignalMeter.tsx`) — barra fina de 12 segmentos (`h-1.5`), leitura sem middle dots e semântica `role="meter"` intacta.
- `ManifestationAlert` (`src/features/radar/ManifestationAlert.tsx`) — Game Over editorial em White Theme com silhueta geométrica de traço fino (sem gradiente decorativo nem sombra pesada).

### Arquivos criados
- `.agents/skills/frontend-design/SKILL.md`
- `.agents/skills/frontend-design/LICENSE.txt`
- `skills-lock.json`

### Arquivos modificados
- `.prettierignore`
- `index.html`
- `src/styles/globals.css`
- `src/app/App.tsx`
- `src/features/radar/RadarDisplay.tsx`
- `src/features/radar/RadarDisplay.css`
- `src/features/radar/SignalMeter.tsx`
- `src/features/radar/ManifestationAlert.tsx`
- `README.md`
- `docs/PROJECT_STRUCTURE.md`
- `docs/IMPLEMENTATION_LOG.md`

### Arquivos removidos
- Nenhum.

### Dependências adicionadas ou removidas
- Nenhuma dependência npm adicionada ou removida (`package.json` e `package-lock.json` intactos).

### Validação
- Format: PASS (`npm run format:check`)
- Lint: PASS (`npm run lint` — 0 erros, 0 warnings)
- Testes: PASS (`npm test` — 3 arquivos, 28 testes aprovados sem alteração de regras ou testes)
- Build: PASS (`npm run build` — `tsc --noEmit` + `vite build`, 2402 módulos)
- Verificação visual mobile (`390×844`) e desktop (`1280×800`): PASS (White Theme padrão, 0 erros de console, zero overflow horizontal, composição desktop em 2 colunas sem scroll vertical, radar animado com 1–3 blips, controle de áudio e estados Pronto/Ativa/Encerrada validados)

### Limitações conhecidas
- Em viewports móveis muito curtas (`<= 844px`), o rodapé de avisos de simulação e segurança fica logo abaixo da dobra (o radar, as leituras e o botão principal permanecem totalmente visíveis acima da dobra).
- Rótulos internos de escala do radar (`50m`, `75m`) foram calibrados propositalmente como marcas secundárias discretas para não competir visualmente com os sinais ativos.
- Testes E2E com Playwright e próximas etapas funcionais (Geolocation API, Dexie/IndexedDB, PWA) continuam no roadmap posterior.

### Commit
- SHA: registrado no histórico da branch `main` no commit desta entrega.
- Mensagem: `feat: redesign UI with editorial minimal white theme`

### Deploy
- NOT CHECKED (aguarda CI no GitHub Actions e sincronização automática do Render após o push).

## 2027-01-01 — Dark Scientific Instrument Redesign

### Objetivo
Estabelecer o tema escuro padrão (**Dark Scientific Instrument**) com identidade própria de instrumento científico/terminal minimalista de monitoramento paranormal, com detalhes controlados em verde esmeralda e verde-limão, preservando integralmente a arquitetura editorial responsiva, os componentes `shadcn/ui` e todas as regras de negócio, simulação, radar, áudio e Game Over.

### Skills utilizadas
- **`frontend-design`** (`.agents/skills/frontend-design/SKILL.md`, `anthropics/skills`, commit `719bc4d770751e89b8937629f83a2f87bcdef070`, espelhada no catálogo de skills do Antigravity): lida integralmente antes da implementação e aplicada para manter um único protagonista visual (o radar), eliminar cards SaaS desnecessários, preservar tipografia em sentence case sem middle dots decorativos e manter iluminação sutil sem excesso de neon.
- **`web-app-development`** (skill interna do Antigravity): consultada como referência de responsividade, semântica HTML e hierarquia visual.
- Nenhuma nova skill ou dependência npm foi instalada.

### Decisões visuais
- **Dark Theme absoluto (`<html class="dark">`, `color-scheme: dark`):** carvão profundo (`#080B09`), grafite de superfície (`#101612`), superfície elevada (`#151D17`) e bordas calibradas (`#243329`), com texto principal `#F1F5F2` e secundário `#89958C` (contraste > 5.7:1, acima de WCAG AA).
- **Gradientes verdes funcionais e contidos (sem neon excessivo):** leve wash radial superior no fundo (`--ambient-canvas-glow`, 6% de opacidade), halo discreto atrás do disco do radar (`--radar-ambient-halo`, 11% no centro, alternando para `--radar-critical-halo` em estado crítico) e sweep do radar em gradiente esmeralda-para-limão (`--signal` → `--signal-accent`).
- **Rampa escalonada no medidor de intensidade:** transição funcional ao longo dos 12 segmentos (`--signal-dim` → `--signal` → `--signal-accent` → `--signal-high` → `--destructive`) sobre trilho `--surface-elevated`.
- **Console técnico de eventos:** faixa de status em `--surface` com borda fina `--border`, acento lateral esquerdo semântico (verde em operação ativa, vermelho em proximidade crítica/Game Over) e ponto indicador discreto com tipografia `font-mono`.
- **Controles semânticos:** botão primário em verde de sinal (`--primary: #39D879` com texto `#05140A`, contraste > 10.5:1) para iniciar/reiniciar investigação; botão de encerramento em superfície grafite com borda e texto em vermelho crítico (`--destructive: #F05252`).
- **Centralização total de tokens:** auditoria confirmou zero valores hexadecimais hardcoded em `src/app/` e `src/features/` — inclusive gradientes e traços SVG referenciam variáveis CSS de `src/styles/globals.css`.

### Tokens criados ou modificados (`src/styles/globals.css`)
- Superfícies e texto: `--background` (`#080b09`), `--surface` (`#101612`), `--surface-elevated` (`#151d17`), `--card` (`#101612`), `--foreground` (`#f1f5f2`), `--muted-foreground` (`#89958c`), `--border` (`#243329`), `--ring` (`#8bffac`).
- Sinal e ação: `--primary` (`#39d879`), `--primary-hover` (`#52e38d`), `--primary-foreground` (`#05140a`), `--signal-dim` (`#21854a`), `--signal` (`#39d879`), `--signal-accent` (`#8bffac`), `--signal-soft`, `--signal-border`, `--signal-high` (`#e5a93b`).
- Crítico e Game Over: `--destructive` (`#f05252`), `--destructive-soft`, `--destructive-border`.
- Geometria do radar e iluminação: `--radar-well-center`, `--radar-well-mid`, `--radar-well-edge`, `--radar-ring-outer`, `--radar-ring`, `--radar-axis`, `--radar-tick`, `--radar-tick-major`, `--radar-cardinal`, `--radar-scale`, `--radar-critical-fill`, `--radar-critical-fill-alert`, `--radar-critical-stroke`, `--ambient-canvas-glow`, `--radar-ambient-halo`, `--radar-critical-halo`, `--manifestation-surface-glow`.

### Componentes alterados
- `App` (`src/app/App.tsx`) — cabeçalho em tema escuro, leitura principal em `font-mono` destacada em `--signal-accent` durante detecção ativa, console técnico de eventos com indicador de estado, CTA verde para iniciar/reiniciar e botão vermelho discreto para encerrar.
- `RadarDisplay` (`src/features/radar/RadarDisplay.tsx`, `RadarDisplay.css`) — disco escuro integrado ao fundo com halo funcional sutil, gradiente esmeralda-limão no sweep e todos os traços SVG dirigidos exclusivamente por tokens CSS.
- `SignalMeter` (`src/features/radar/SignalMeter.tsx`) — transição escalonada de intensidade em 12 segmentos (`--signal-dim` → `--signal` → `--signal-accent` → `--signal-high` → `--destructive`).
- `ManifestationAlert` (`src/features/radar/ManifestationAlert.tsx`) — estado crítico de Game Over em superfície grafite com iluminação superior vermelha controlada e silhueta SVG dirigida por tokens CSS.

### Arquivos modificados
- `index.html` (`class="dark"`, `theme-color` `#080B09` e favicon SVG escuro com agulha esmeralda-limão)
- `src/styles/globals.css`
- `src/app/App.tsx`
- `src/features/radar/RadarDisplay.tsx`
- `src/features/radar/RadarDisplay.css`
- `src/features/radar/SignalMeter.tsx`
- `src/features/radar/ManifestationAlert.tsx`
- `README.md`
- `docs/PROJECT_STRUCTURE.md`
- `docs/IMPLEMENTATION_LOG.md`

### Validação
- Format: PASS (`npm run format:check`)
- Lint: PASS (`npm run lint` — 0 erros, 0 warnings)
- Testes: PASS (`npm test` — 3 arquivos, 28 testes aprovados em 3.20s, cobrindo `idle`, `active`, `ended`, `Game Over` e áudio indisponível/bloqueado)
- Build: PASS (`npm run build` — `tsc --noEmit` + `vite build`, 2402 módulos em 4.54s)
- Auditoria de tokens: PASS (`ZERO HARDCODED HEX IN COMPONENTS` em `src/app` e `src/features`)
- Verificação visual mobile (`390×844`) e desktop (`1280×800`): PASS nos estados `idle`, `active` e `ended` (0 erros de console, zero overflow horizontal, desktop em 2 colunas sem scroll vertical, alto contraste e controle de áudio validado); estado `Game Over` validado por testes automatizados de componentes (não forçado manualmente no navegador para manter intactas as regras probabilísticas da simulação)

### Commit
- SHA: registrado no histórico da branch `main` no commit desta entrega.
- Mensagem: `feat: redesign UI with dark scientific instrument theme`

### Deploy
- NOT CHECKED (aguarda CI no GitHub Actions e sincronização automática do Render após o push).

## 2027-01-01 — Etapa 3A: Geolocation API e fallback simulado

### Objetivo
Implementar a primeira camada isolada de geolocalização utilizando a Browser Geolocation API (`navigator.geolocation.getCurrentPosition`), com contrato normalizado (`latitude`, `longitude`, `accuracyMeters`, `timestamp`, `source`), validação de coordenadas e precisão, tratamento completo de erros/contexto inseguro, fallback simulado explícito e integração desacoplada ao fluxo de investigação.

### Implementado
- Módulo puro de contrato, validação e fallback em `src/features/location/location.ts` (zero dependência de `window`/`navigator`), definindo `NormalizedLocation`, `LocationSource` (`'device' | 'simulated'`), `LocationErrorCode` (7 cenários: `permission_denied`, `position_unavailable`, `timeout`, `api_unavailable`, `insecure_context`, `invalid_coordinates`, `insufficient_accuracy`), `validateDeviceLocation()` e `createSimulatedLocation()`.
- Adaptador isolado da Browser Geolocation API em `src/features/location/geolocationAdapter.ts` (`createBrowserGeolocationProvider`), realizando exclusivamente aquisição pontual via `navigator.geolocation.getCurrentPosition` (sem `watchPosition`, sem rastreamento contínuo), validando `window.isSecureContext`, convertendo coordenadas/precisão/erros para o contrato normalizado e degradando com segurança para fallback simulado sem propagar `GeolocationPosition`.
- Integração neutra no motor de simulação (`src/features/entities/simulation/simulation.ts`): `SimulationState.referenceLocation` armazena a localização normalizada recebida em `startInvestigation()` sem conhecer a origem técnica dos dados e limpa `referenceLocation` para `null` no encerramento manual ou Game Over (sem persistência de coordenadas).
- Integração no fluxo de investigação (`src/features/exploration/useInvestigation.ts`): solicita localização apenas ao clicar em iniciar investigação, preserva o desbloqueio síncrono de áudio no gesto do usuário antes do `await`, protege contra respostas assíncronas obsoletas em caso de cancelamento/unmount e expõe `isAcquiringLocation`, `location`, `locationFallbackReason` e `locationNotice`.
- Identificação visual explícita da origem da localização em `src/app/App.tsx` e contexto acessível em `src/features/radar/RadarDisplay.tsx`: exibe `Localização solicitada ao iniciar` (idle/ended), `Obtendo localização do dispositivo...` durante aquisição, `Localização do dispositivo (±X m)` quando obtida do GPS ou `Localização simulada` acompanhada do motivo do fallback quando degradado.
- 15 novos testes automatizados (13 em `tests/unit/geolocation.test.ts`, 1 em `tests/unit/simulation.test.ts` e 1 em `tests/components/App.test.tsx`), elevando a suíte para 43 testes passando com a Geolocation API integralmente mockada.

### Arquivos criados
- `src/features/location/location.ts`
- `src/features/location/geolocationAdapter.ts`
- `tests/unit/geolocation.test.ts`

### Arquivos modificados
- `src/features/entities/simulation/simulation.ts`
- `src/features/exploration/useInvestigation.ts`
- `src/features/radar/RadarDisplay.tsx`
- `src/app/App.tsx`
- `tests/unit/simulation.test.ts`
- `tests/components/App.test.tsx`
- `README.md`
- `docs/PROJECT_STRUCTURE.md`
- `docs/IMPLEMENTATION_LOG.md`

### Arquivos removidos
- Nenhum.

### Decisões técnicas
- **Limiar inicial de precisão (`maxAccuracyMeters = 150 m`):** valor configurável via `LocationValidationConfig`, proporcional ao raio virtual de 100 m da v0.1 e sujeito a ajuste posterior conforme decisão em aberto de `docs/GEOLOCATION_AND_MAPS.md` seção 10.
- **`enableHighAccuracy: false`, `timeout: 8000 ms` e `maximumAge: 30_000 ms`:** aquisição pontual aproximada compatível com privacidade, economia de bateria e resposta rápida em dispositivos móveis; se exceder 8 s, entra automaticamente em localização simulada sem travar o jogador.
- **Fallback simulado honesto (`accuracyMeters: 0`, `source: 'simulated'`):** não inventa precisão falsa de GPS; a interface só apresenta `±X m` quando `source === 'device'`.
- **Desbloqueio de áudio síncrono antes da chamada assíncrona de geolocalização:** garante compatibilidade com políticas de autoplay de navegadores móveis mesmo após aguardar o prompt de permissão do GPS.
- **Zero dependências externas adicionadas** e nenhuma alteração em manifestação, áudio, Game Over ou regras de spawn/comportamento.

### Validação
- Format: PASS (`npm run format:check`)
- Lint: PASS (`npm run lint` — 0 erros, 0 warnings)
- Testes: PASS (`npm test` — 4 arquivos, 43 testes aprovados em 3.36s: `geolocation.test.ts` 13, `simulation.test.ts` 22, `manifestationAudio.test.ts` 3, `App.test.tsx` 5)
- Build: PASS (`npm run build` — `tsc --noEmit` + `vite build`, 2404 módulos em 4.37s)
- Auditoria de arquitetura: PASS (`src/features/entities` sem `navigator`/`window`/`GeolocationPosition`/`watchPosition`; zero `watchPosition` em `src/`; zero hex hardcoded em componentes)
- Verificação visual mobile (`390×844`) e desktop (`1280×800`): PASS (estado inicial, timeout real em navegador headless ativando fallback `Localização simulada` com aviso explicativo, radar ativo e limpeza ao encerrar sem erros de console nem overflow)

### Limitações conhecidas
- Aquisição pontual única ao iniciar a investigação (`getCurrentPosition`); deslocamentos físicos durante a sessão não atualizam coordenadas automaticamente nesta etapa (por restrição de escopo e privacidade).
- OpenStreetMap, Overpass API, MapLibre GL JS, mapa interativo, Dexie/IndexedDB e PWA permanecem para etapas posteriores.

### Documentação
- `README.md` (status da Etapa 3A e Geolocation API movida para stack implementada)
- `docs/PROJECT_STRUCTURE.md` (correção de quebra de linha da tabela e detalhamento de `src/features/location/`)
- `docs/IMPLEMENTATION_LOG.md` (esta entrada)

### Commit
- SHA: registrado no histórico da branch `main` no commit desta entrega.
- Mensagem: `feat: implement geolocation api adapter and simulated fallback`

### Deploy
- NOT CHECKED (aguarda CI no GitHub Actions e sincronização automática do Render após o push).








## 2027-01-02 — Direção de UX da Etapa 3B: mapa geoespacial 3D

### Objetivo
Atualizar a documentação antes da implementação para registrar a nova direção visual da exploração: mapa geoespacial 3D/inclinado como palco principal, com ruas, cruzamentos, quadras e edifícios reais, preservando o radar paranormal como instrumento complementar.

### Decisões de produto documentadas
- O mapa passa a ocupar a maior área visual da exploração e fornece contexto geográfico reconhecível.
- A perspectiva inclinada/3D e a extrusão de edifícios são recursos de apresentação dependentes do estilo/tiles e da disponibilidade de dados; não criar cidade 3D manualmente.
- O radar circular atual não será descartado: permanece responsável por intensidade, estabilidade, direção relativa e estados de detecção/alerta.
- Sinais paranormais serão sobreposições ficcionais e aproximadas, visualmente distintas dos elementos OSM. Não associar entidades a endereços, edifícios ou POIs reais.
- Não transformar a experiência em navegador GPS: sem roteamento, instruções para virar esquinas, navegação turn-by-turn ou perseguição física de sinais.
- A Etapa 3A utiliza aquisição pontual. Não presumir que a posição do jogador será atualizada continuamente durante deslocamento.

### Precisão e degradação
- Registrar o caso de teste observado: precisão reportada de aproximadamente ±2.000 m, acima do limite de 150 m, acionando corretamente o fallback simulado.
- Não relaxar o limite de precisão para forçar a exibição de uma posição real.
- Quando a localização for simulada/insuficiente, a interface não deve apresentar um marcador pontual como se fosse GPS confiável.
- Falhas de dados geográficos não podem bloquear a investigação.

### Arquivos criados/modificados
- Criado `docs/EXPLORATION_MAP_UX.md`, com modelo mental, composição visual, hierarquia, sinais sobre o mapa, precisão, escopo e critérios de aceite.
- Atualizado `docs/GEOLOCATION_AND_MAPS.md` para refletir a direção de produto aprovada e retirar a indefinição sobre o mapa como tela principal.
- Atualizado `docs/MVP_SPECIFICATION.md` para alinhar os requisitos funcionais e visuais da exploração.
- Atualizado `docs/PROJECT_STRUCTURE.md` para documentar a separação entre mapa 3D e radar complementar.
- Atualizado `README.md` para apresentar a direção da Etapa 3B e ligar o novo documento.

### Estado
- Esta é uma atualização documental e uma decisão de direção de produto; não implementa MapLibre, OSM, Overpass, novos componentes ou dependências.
- Não altera a Etapa 3A nem as regras de simulação, manifestação, áudio ou Game Over.
- Validação de CI/build e revisão técnica da implementação não se aplicam a esta alteração documental; o CI do commit deverá ser acompanhado após o push.


## 2027-01-02 — Etapa 3B: Contexto geográfico OpenStreetMap e Exploração Geoespacial 3D

### Objetivo
Integrar dados geográficos reais do OpenStreetMap (via adaptador substituível da Overpass API e Location Context Engine) e transformar a interface principal de exploração em um mapa geoespacial 3D/inclinado renderizado com MapLibre GL JS (com extrusão de edifícios 3D, posição de referência honesta com círculo de incerteza e sobreposições ficcionais para os sinais simulados), preservando integralmente o radar circular como instrumento complementar e sem alterar simulação, manifestação, áudio ou Game Over.

### Implementado
- **Camada de geografia e Location Context Engine (`src/features/geography/`):**
  - `geography.ts`: contratos internos normalizados (`GeographicCategory`, `GeographicFeature`, `GeographicContextSummary`, `GeographicQueryResult`, `GeographicDataProvider`), limites de raio (`60–250 m`, padrão `180 m`), arredondamento de privacidade (`4` casas decimais, `~11 m`), distância Haversine e projeção de polígonos/deslocamentos espaciais para camadas visuais.
  - `contextEngine.ts`: classificação neutra de tags OSM (`road`, `building`, `park`, `poi`), extração opcional de altura (`height` / `building:levels`), deduplicação por ID OSM e por nome de via (mantendo o segmento mais próximo), detecção de dados vazios (`empty`), parciais (`partial` por `remark` ou elementos incompletos) e inválidos (`invalid_response`), sem jamais fabricar dados nem associar locais reais a atividade paranormal.
  - `overpassAdapter.ts`: adaptador substituível da Overpass API (`VITE_OVERPASS_ENDPOINT`, padrão `https://overpass-api.de/api/interpreter`) com consulta única balanceada por categoria (35 vias, 20 áreas verdes, 25 POIs nomeados e 40 edifícios), `[timeout:8][maxsize:2097152]`, timeout via `AbortController`, cache em memória por célula arredondada (TTL 10 min, máx. 20 entradas), deduplicação de requisições em andamento, bloqueio de chamadas externas quando `location.source === 'simulated'` e classificação explícita de HTTP 429, 504/408, 5xx, JSON inválido e erro de rede.
  - `useGeographicContext.ts`: hook fino que dispara a consulta geográfica apenas durante investigações ativas com localização real (`source === 'device'`) e cancela requisições em andamento ao encerrar ou desmontar.
- **Camada de mapa 3D (`src/features/map/`):**
  - `mapConfig.ts`: configuração de estilo/câmera (`zoom: 17.1`, `pitch3d: 54°`, `bearing: -18°`), URL configurável (`VITE_MAP_STYLE_URL`, padrão `https://tiles.openfreemap.org/styles/dark`) e geradores GeoJSON puros e testáveis para referência/círculo de incerteza do jogador, destaques neutros de POIs/parques reais OSM e zonas aproximadas de interferência para sinais simulados.
  - `mapStyle.ts`: ajuste da paleta Dark Scientific Instrument a partir dos tokens CSS (`globals.css`), camada `fill-extrusion` 3D de edifícios (`gd-buildings-3d` sobre `openmaptiles/building` com `render_height` e `render_min_height`, posicionada abaixo dos rótulos de ruas) e camadas GeoJSON separadas por domínio visual.
  - `maplibreClient.ts`: carregamento lazy de `maplibre-gl` (chunk assíncrono separado), detecção segura de WebGL sem ruído em `jsdom` e configuração explícita de `setWorkerUrl` compatível com Vite.
  - `ExplorationMap.tsx` + `ExplorationMap.css`: palco principal 3D com controles não-navegacionais (`3D/2D`, `Recentralizar`, `Zoom +/-`), respeito a `prefers-reduced-motion`, legenda separando `Sinais simulados (ficção)` de `Elementos urbanos reais (OSM)`, atribuição persistente `OpenFreeMap · © OpenMapTiles · © OpenStreetMap contributors (ODbL)`, estados explícitos de espera, aquisição, modo simulado sem posição real (com pré-visualização demonstrativa 3D estritamente opt-in e sinalizada como `"não é sua localização real"`) e fallback não-bloqueante em caso de falha de WebGL/tiles.
  - `GeographicContextPanel.tsx`: painel neutro de contexto urbano real (contagem por categoria e elementos nomeados mais próximos com distância factual aproximada), sem sugestões de acesso público/segurança ou associações paranormais.
- **Nova composição de exploração (`src/app/App.tsx`, `src/features/radar/RadarDisplay.tsx`, `src/styles/globals.css`):**
  - Mapa 3D promovido a superfície principal da exploração (mobile e desktop em 2 colunas), com telemetria, controles imediatos e **Radar complementar** recolhível (`compact`) mantendo integralmente os fluxos de manifestação, áudio e Game Over.
- **Testes automatizados (`57` testes em `6` arquivos):** adicionados `tests/unit/geography.test.ts` (9 testes), `tests/unit/mapOverlays.test.ts` (4 testes) e ampliado `tests/components/App.test.tsx` (6 testes).

### Dependências adicionadas
- `maplibre-gl` (`^6.23.1`, licença BSD-3-Clause) — renderização vetorial WebGL 3D/inclinada aprovada em arquitetura.

### Arquivos criados
- `src/features/geography/geography.ts`
- `src/features/geography/contextEngine.ts`
- `src/features/geography/overpassAdapter.ts`
- `src/features/geography/useGeographicContext.ts`
- `src/features/map/mapConfig.ts`
- `src/features/map/mapStyle.ts`
- `src/features/map/maplibreClient.ts`
- `src/features/map/ExplorationMap.tsx`
- `src/features/map/ExplorationMap.css`
- `src/features/map/GeographicContextPanel.tsx`
- `tests/unit/geography.test.ts`
- `tests/unit/mapOverlays.test.ts`

### Arquivos modificados
- `package.json`
- `package-lock.json`
- `vite.config.ts`
- `src/styles/globals.css`
- `src/features/radar/RadarDisplay.tsx`
- `src/app/App.tsx`
- `tests/components/App.test.tsx`
- `README.md`
- `docs/GEOLOCATION_AND_MAPS.md`
- `docs/EXPLORATION_MAP_UX.md`
- `docs/PROJECT_STRUCTURE.md`
- `docs/IMPLEMENTATION_LOG.md`

### Arquivos removidos
- Nenhum.

### Decisões técnicas
- **Tiles/estilo `OpenFreeMap` (`https://tiles.openfreemap.org/styles/dark`, substituível via `VITE_MAP_STYLE_URL`):** open-source (MIT / OpenMapTiles CC-BY / OpenStreetMap ODbL), sem API key, sem cookies e com camada vetorial `building` (`render_height`, `render_min_height`) para extrusão 3D; instância pública sem SLA, facilmente substituível por instância própria ou provedor comercial.
- **Dados geográficos `Overpass API` (`https://overpass-api.de/api/interpreter`, substituível via `VITE_OVERPASS_ENDPOINT`):** consulta única limitada (`180 m`, `[timeout:8][maxsize:2097152]`), coordenadas arredondadas para 4 casas decimais (~11 m), cache em memória por 10 min e deduplicação em andamento; instância pública sem SLA.
- **Integridade espacial preservada:** mantido o limiar de `150 m` e aquisição pontual da Etapa 3A; círculo de incerteza proporcional a `coords.accuracy` para localização real; modo simulado nunca envia `(0, 0)` para Overpass nem finge GPS real (oferecendo apenas pré-visualização 3D demonstrativa opt-in explicitamente identificada).
- **Separação estrita de camadas:** `src/features/entities/` e `src/features/radar/` permanecem 100% livres de imports de `maplibre-gl`, `geography/` e `map/`, e não há uso de `watchPosition` em `src/`.
- **Carregamento lazy do MapLibre:** isola o chunk WebGL (~278 kB gzip) do bundle inicial da aplicação (~109 kB gzip) e evita erros de inicialização em ambientes sem WebGL.

### Validação
- `npm ci`: PASS (551 pacotes instalados de forma limpa a partir de `package-lock.json`)
- Format: PASS (`npm run format:check`)
- Lint: PASS (`npm run lint` — 0 erros, 0 warnings)
- Testes: PASS (`npm test` — 6 arquivos, 57 testes aprovados em 4.76s: `simulation.test.ts` 22, `geolocation.test.ts` 13, `geography.test.ts` 9, `mapOverlays.test.ts` 4, `manifestationAudio.test.ts` 3, `App.test.tsx` 6)
- Build: PASS (`npm run build` — `tsc --noEmit` + `vite build`, 2418 módulos, chunks separados de `maplibre-gl` e `maplibre-gl-worker`)
- Auditoria de arquitetura: PASS (`ENTITIES PURE`, `RADAR PURE`, `NO WATCHPOSITION`)
- Verificação visual no navegador (`1280×800` desktop e `390×844` mobile via `vite preview`): PASS para composição responsiva, zero overflow horizontal, espaçamento mobile sem sobreposição nos estados do mapa, toggle do radar complementar, transição para fallback simulado, modo demonstrativo e encerramento limpo. Observação factual: o proxy do navegador sandbox bloqueou o chunk `/assets/maplibre-gl-*.js` com HTTP 403 (enquanto `vite preview` respondeu `200 OK` diretamente), exercitando e validando o estado de degradação `"Mapa 3D indisponível neste ambiente"` sem bloquear o radar; a renderização WebGL 3D ao vivo com tiles OpenFreeMap deverá ser conferida também na URL HTTPS pública do Render após o deploy.
- E2E: NOT RUN (Playwright reservado para etapa posterior)

### Limitações e pendências
- Endpoints públicos comunitários (`OpenFreeMap` e `overpass-api.de`) não oferecem SLA; monitorar disponibilidade e avaliar instância dedicada/self-hosted caso o tráfego cresça.
- A visualização WebGL 3D com tiles remotos e GPS real (`<= 150 m`) deve ser conferida em dispositivo móvel real na URL HTTPS publicada no Render.
- Persistência local (Dexie.js/IndexedDB + backup JSON), PWA (`vite-plugin-pwa`) e testes E2E (Playwright) permanecem para etapas posteriores.

### Documentação
- `README.md`
- `docs/GEOLOCATION_AND_MAPS.md`
- `docs/EXPLORATION_MAP_UX.md`
- `docs/PROJECT_STRUCTURE.md`
- `docs/IMPLEMENTATION_LOG.md`

### Commit
- SHA: registrado no histórico da branch `main` no commit desta entrega.
- Mensagem: `feat: implement 3d geospatial exploration map and osm context`

### Deploy
- NOT CHECKED (aguarda conclusão do CI no GitHub Actions e publicação automática no Render).


## 2027-01-02 — Alinhamento documental dos provedores geográficos

### Objetivo
Eliminar descrições desatualizadas que ainda apresentavam a escolha dos provedores de tiles e consultas geográficas como pendente, embora a Etapa 3B já registre decisões e integração implementadas.

### Implementado
- Diferenciadas as responsabilidades de OpenStreetMap (dados), OpenFreeMap (tiles e estilos), Overpass API (consulta de elementos OSM) e MapLibre GL JS (renderização e interação).
- Registrados os endpoints e variáveis de configuração já adotados: `VITE_MAP_STYLE_URL` e `VITE_OVERPASS_ENDPOINT`.
- Esclarecido que os serviços públicos não oferecem SLA e que a validação operacional com localização real é distinta da implementação e dos testes com fixtures.
- Removida a afirmação de que a escolha dos endpoints de produção ainda está pendente; futuras migrações por escala permanecem abertas.

### Arquivos modificados
- `docs/GEOLOCATION_AND_MAPS.md`
- `README.md`
- `docs/PROJECT_STRUCTURE.md`
- `docs/IMPLEMENTATION_LOG.md`

### Validação
- Lint: NOT RUN — alteração exclusivamente documental.
- Testes: NOT RUN — alteração exclusivamente documental.
- Build: NOT RUN — alteração exclusivamente documental.
- E2E: NOT RUN — alteração exclusivamente documental.
- Integração real com Overpass: NOT RUN nesta atualização.
- Validação de localização real do dispositivo: NOT RUN nesta atualização.

### Limitações e pendências
- Esta atualização não comprova disponibilidade dos provedores nem validação em campo.
- A precisão real do dispositivo continua dependente das coordenadas e da margem de erro efetivamente retornadas pela Geolocation API.

### Commits documentais
- `docs/GEOLOCATION_AND_MAPS.md`: `2a579f323ebc96a7cc50ce2bb3b3eadb3b183f08`
- `README.md`: `8a484816c02e9aabb5ddf28b461678d6650fd8bb`
- `docs/PROJECT_STRUCTURE.md`: `73a17d9d66b19ed28c6c4a7574983d44197f522d`


## 2027-01-02 — Estabilização técnica da Etapa 3B (mapa 3D, sincronização 2D/3D, geolocalização e Overpass)

### Objetivo
Revisar, estabilizar, corrigir e validar tecnicamente a implementação da Etapa 3B (resiliência do mapa e tiles, eliminação de loading infinito, sincronização dos modos 2D/3D, integridade da geolocalização com limite inegociável de `150 m` e endurecimento do adaptador Overpass), sem avançar para etapas futuras do roadmap.

### Problemas identificados
1. **Risco de loading infinito no mapa (`ExplorationMap.tsx`):** não havia timeout de carregamento inicial do estilo/tiles MapLibre nem proteção `try/catch` em torno de `applyDarkInstrumentMapLayers` ou validação de estilo inválido/vazio.
2. **Ausência de recuperação e distinção pós-carga (`ExplorationMap.tsx`, `useGeographicContext.ts`, `GeographicContextPanel.tsx`):** erros de tiles ocorridos após `style.load` e eventos `webglcontextlost` não eram tratados; não havia botão `"Tentar novamente"` nem recuperação ao evento `online` do navegador para falhas temporárias de mapa ou Overpass.
3. **Condições de corrida na alternância 2D/3D (`ExplorationMap.tsx`):** alternar `3D → 2D` durante o carregamento inicial era perdido quando `style.load` concluía (camada `gd-buildings-3d` permanecia visível e pitch em 54°); animações de câmera concorrentes e `recenter` podiam competir com a seleção do usuário; callbacks inline em props (`mapLoader`, `checkWebGLSupported`) podiam recriar a instância MapLibre em rerenders.
4. **Aborto compartilhado em `inFlight` no Overpass (`overpassAdapter.ts`):** quando dois chamadores (ou dupla montagem do `React.StrictMode`) compartilhavam a mesma requisição em andamento e o primeiro abortava seu `AbortSignal`, o `AbortController` compartilhado cancelava a requisição do chamador ativo.
5. **Defesa em profundidade de `maxAccuracyMeters = 150 m` e travamento silencioso de `getCurrentPosition`:** camadas consumidoras (`overpassAdapter.ts`, `useGeographicContext.ts`, `ExplorationMap.tsx`) verificavam apenas `source === 'device'` sem revalidar `accuracyMeters <= 150`; o adaptador de geolocalização dependia apenas do timeout interno do navegador sem timer defensivo caso o browser nunca invocasse os callbacks.

### Correções realizadas
- **`src/features/map/ExplorationMap.tsx` e `src/features/map/mapStyle.ts`:**
  - Adicionado timeout de carregamento inicial (`12 s`, configurável via `loadTimeoutMs`) encerrando instâncias travadas e evitando loading infinito.
  - Adicionada validação estrutural `isValidLoadedMapStyle()` e isolamento em `try/catch` para extrusão 3D opcional em estilos incompletos.
  - Diferenciadas explicitamente as falhas por domínio (`webgl_unavailable`, `webgl_context_lost`, `style_invalid`, `timeout`, `tiles_error`), exibindo aviso não-bloqueante de tiles pós-carga e recuperação manual (`Tentar novamente`) e automática ao evento `online`.
  - Unificada a sincronização de câmera em `applyPerspectiveMode()` (usando refs atualizadas no `style.load`, `map.stop()`, `setMaxPitch(0)` em 2D / `60°` em 3D, sincronização de `gd-buildings-3d` e preservação do modo 2D/3D em `recenter` e atualizações geográficas).
  - Estabilizados refs de `mapLoader` e `checkWebGLSupported` para evitar recriação espúria do mapa em rerenders.
- **`src/features/location/location.ts` e `src/features/location/geolocationAdapter.ts`:**
  - Adicionado predicado puro `isReliableDeviceLocation()` reforçando `source === 'device'`, coordenadas finitas, timestamp válido e `accuracyMeters <= 150` em `overpassAdapter.ts`, `useGeographicContext.ts` e `ExplorationMap.tsx`.
  - Adicionado timer defensivo de segurança (`timeoutMs + 1500 ms`, limpo no `finish()`) no adaptador da Geolocation API contra travamentos silenciosos de navegadores.
- **`src/features/geography/overpassAdapter.ts`, `src/features/geography/useGeographicContext.ts`, `src/features/map/GeographicContextPanel.tsx` e `src/app/App.tsx`:**
  - Implementada deduplicação `inFlight` com contagem de chamadores ativos (`activeWaiters`), impedindo que o aborto de um chamador (ex.: `React.StrictMode`) cancele o outro.
  - Adicionado `retry()` e recuperação automática no evento `online` em `useGeographicContext.ts`, ligados ao botão `"Tentar novamente"` em `GeographicContextPanel.tsx`.
- **Testes ampliados (`68` testes em `7` arquivos):** criado `tests/components/ExplorationMap.test.tsx` (5 testes determinísticos de ciclo de vida MapLibre, timeout, estilo inválido, tiles pós-carga, `webglcontextlost`, recuperação e sincronização 2D/3D durante carregamento) e expandidos `tests/unit/geography.test.ts` (12 testes), `tests/unit/geolocation.test.ts` (15 testes) e `tests/components/App.test.tsx` (7 testes), incluindo fixtures controladas de Amarante-PI (`-6.2414, -42.8548`).

### Arquivos criados
- `tests/components/ExplorationMap.test.tsx`

### Arquivos modificados
- `src/features/location/location.ts`
- `src/features/location/geolocationAdapter.ts`
- `src/features/geography/overpassAdapter.ts`
- `src/features/geography/useGeographicContext.ts`
- `src/features/map/mapStyle.ts`
- `src/features/map/ExplorationMap.tsx`
- `src/features/map/GeographicContextPanel.tsx`
- `src/app/App.tsx`
- `tests/unit/geolocation.test.ts`
- `tests/unit/geography.test.ts`
- `tests/components/App.test.tsx`
- `docs/GEOLOCATION_AND_MAPS.md`
- `docs/IMPLEMENTATION_LOG.md`

### Decisões técnicas
- Mantidos exatamente os provedores adotados (`OpenStreetMap`, `OpenFreeMap`, `Overpass API`, `MapLibre GL JS` e `Browser Geolocation API`), variáveis `VITE_MAP_STYLE_URL` / `VITE_OVERPASS_ENDPOINT` e o limiar inegociável `maxAccuracyMeters = 150 m`.
- Testes de ciclo de vida MapLibre usam injeção opcional de `mapLoader`/`checkWebGLSupported`/`loadTimeoutMs` sem adicionar bibliotecas de teste ou depender de rede/WebGL no CI.
- Nenhuma dependência npm adicionada; motor de simulação (`src/features/entities/`), manifestação, áudio e Game Over permaneceram intactos.

### Validação
- Format: PASS (`npm run format:check`)
- Lint: PASS (`npm run lint` — 0 erros, 0 warnings)
- Testes: PASS (`npm test` — 7 arquivos, 68 testes aprovados em 5.56s: `simulation.test.ts` 22, `geolocation.test.ts` 15, `geography.test.ts` 12, `App.test.tsx` 7, `ExplorationMap.test.tsx` 5, `mapOverlays.test.ts` 4, `manifestationAudio.test.ts` 3)
- Build: PASS (`npm run build` — `tsc --noEmit` + `vite build`, 2418 módulos em 8.87s)
- E2E: NOT RUN (não há suíte Playwright/E2E configurada nesta etapa)
- Auditoria de arquitetura: PASS (`ENTITIES PURE`, `RADAR PURE`, `NO WATCHPOSITION`)
- Integração real com Overpass API: **TENTADA E INDISPONÍVEL NESTE AMBIENTE** — executada chamada controlada real com `createOverpassGeographicProvider` (fixture Amarante-PI `-6.2414, -42.8548`, raio 180 m); a conexão a `overpass-api.de:443` falhou neste ambiente remoto (`curl (7) Failed to connect to overpass-api.de port 443`), e o adaptador tratou a falha em 306 ms com `errorCode: 'network_error'` sem bloquear o app. Todos os cenários de resposta HTTP 200/vazio/parcial/`remark`/408/429/504/5xx/JSON inválido/timeout local/rede permanecem cobertos por testes unitários com mocks.
- Validação real da localização do dispositivo (HTTPS + GPS físico `<= 150 m`): **NOT RUN** neste ambiente remoto headless (sem hardware GPS físico nem permissão interativa de dispositivo móvel); fixtures de Amarante-PI foram usadas exclusivamente como dados controlados de teste e não substituem a validação em campo.
- GitHub Actions CI: será verificado imediatamente após o push deste commit na branch `main`.

### Limitações que permaneceram
- Ausência de validação em campo com GPS real via HTTPS (`accuracy <= 150 m`) em dispositivo físico.
- Ausência de resposta HTTP 200 ao vivo da Overpass API a partir deste ambiente VM (restrição de conectividade à porta 443 de `overpass-api.de`); validar consulta real na URL HTTPS publicada no Render.
- Serviços públicos (`OpenFreeMap` e `overpass-api.de`) continuam sem garantia de SLA.
- Suíte E2E (Playwright), persistência local (Dexie/IndexedDB) e PWA permanecem fora do escopo desta etapa.

### Commit
- SHA: registrado no histórico da branch `main` no commit desta entrega.
- Mensagem: `fix: stabilize 3d map resilience, 2d/3d sync, and overpass concurrency`
