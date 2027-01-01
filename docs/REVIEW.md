# Ghost Detector — Doc Review e Tech Review

## 1. Finalidade

Este documento registra a revisão da documentação e das decisões técnicas antes da implementação da primeira versão funcional (v0.1).

A revisão verifica consistência, identifica riscos e separa decisões já aprovadas de pontos que ainda precisam de validação. Não autoriza expansão do escopo por conta própria.

**Estado desta revisão:** revisão documental e arquitetural preliminar concluída; implementação condicionada às decisões pendentes indicadas neste documento.

## 2. Doc Review

### 2.1 Documentos analisados

- [README.md](../README.md)
- [MVP_SPECIFICATION.md](MVP_SPECIFICATION.md)
- [PROJECT_STRUCTURE.md](PROJECT_STRUCTURE.md)

### 2.2 Problemas identificados

| Item | Situação encontrada | Tratamento |
|---|---|---|
| Escopo da câmera | README anterior descrevia câmera e sobreposição como parte do MVP, enquanto a especificação posiciona isso na v0.2. | README alinhado: câmera fora da v0.1. |
| Coleção de entidades | README anterior descrevia coleção/captura como parte do ciclo central, contrariando a identidade de investigador e a especificação. | Coleção removida do ciclo e dos critérios obrigatórios da v0.1. |
| Ciclo de jogo | README anterior descrevia uma experiência de caça e descoberta incompatível com a especificação mais recente. | Ciclo reescrito em torno de detecção, sinais, investigação e manifestações na interface. |
| Estrutura do projeto | Havia uma proposta de estrutura, mas faltava uma referência explícita à documentação de revisão e ao registro de implementação. | Atualizar a árvore documental. |
| Processo de implementação | Não existia um documento para registrar o trabalho efetivamente realizado pelo Gemini. | Criado `IMPLEMENTATION_LOG.md`. |

### 2.3 Resultado

O README passa a ser uma visão geral subordinada aos requisitos funcionais detalhados em `MVP_SPECIFICATION.md`. Em caso de divergência, o responsável pelo projeto deve resolver a inconsistência; o agente codificador não deve escolher silenciosamente o requisito mais conveniente.

## 3. Tech Review

### 3.1 Stack proposta

| Área | Avaliação | Recomendação |
|---|---|---|
| React + TypeScript + Vite | Adequada para uma PWA mobile-first. | Manter. |
| CSS3 | Suficiente para radar, HUD e animações 2D. | Manter; evitar framework visual adicional sem necessidade. |
| Vitest + React Testing Library | Adequados para lógica e componentes. | Manter. |
| Playwright | Útil para fluxos críticos no navegador. | Introduzir testes E2E essenciais, sem criar uma suíte excessiva no primeiro commit. |
| ESLint + Prettier | Adequados para consistência. | Manter. |
| vite-plugin-pwa | Adequado para instalação e app shell. | Manter; definir estratégia de cache e atualização sem prometer funcionamento offline de serviços externos. |
| IndexedDB + Dexie.js | Pode suportar persistência local. | Adiar até existir dado persistente real na v0.1; não adicionar banco local apenas por antecipação. |
| Leaflet + OpenStreetMap | Pode oferecer contexto cartográfico, mas não é necessário para a mecânica inicial do radar. | Não incluir no primeiro incremento sem requisito de mapa geográfico explícito. |
| Geolocation API | Necessária se a distribuição das entidades depender da posição do jogador. | Implementar com permissão explícita, tratamento de erro e precisão informada pelo dispositivo. |
| DeviceOrientation API | Suporte e permissões variam entre navegadores e dispositivos. | Tratar como capacidade opcional; radar deve ter alternativa sem bússola/sensor. |
| MediaDevices API | Não necessária para a v0.1. | Adiar para a v0.2. |
| Web Audio API | Útil para sinais e susto, mas pode depender de gesto do usuário para iniciar áudio. | Tratar áudio como capacidade opcional e respeitar políticas do navegador. |
| Canvas API | Pode servir para radar, mas SVG/CSS também podem ser suficientes. | Escolher a solução mais simples após protótipo; não assumir Canvas sem necessidade. |

### 3.2 Riscos técnicos e recomendações

1. **Localização não equivale a posicionamento exato.** A aplicação deve considerar `coords.accuracy`, posições desatualizadas e indisponibilidade do GPS. Não apresentar precisão falsa.
2. **Não exigir movimento físico para testar o jogo.** Criar uma fonte de localização simulada/injetável para testes automatizados e desenvolvimento, sem expor um modo de depuração perigoso na experiência de produção.
3. **Separar simulação de interface.** O domínio e o motor de simulação não devem importar React, DOM, câmera ou componentes visuais. Devem receber entradas e produzir estados/eventos testáveis.
4. **Definir uma fonte de tempo controlável.** Comportamentos temporizados precisam ser testáveis sem depender de esperas reais; injetar relógio/timers ou usar fake timers nos testes.
5. **Evitar acoplamento prematuro com mapas.** O radar pode representar direção e intensidade sem exigir tiles, mapas ou serviços externos na primeira entrega.
6. **Privacidade local.** Não transmitir coordenadas nem imagens. Solicitar localização apenas ao iniciar uma investigação e interromper observação quando a investigação terminar.
7. **PWA não significa offline total.** O app shell pode ser armazenado em cache; localização depende do dispositivo e recursos cartográficos externos, caso adicionados, podem exigir internet.
8. **Acessibilidade e segurança.** Não depender exclusivamente de cor ou áudio para comunicar sinais; oferecer controles legíveis e orientar o jogador a parar em local seguro.
9. **Áudio.** O jogo deve continuar utilizável se o áudio estiver desativado ou bloqueado pelo navegador.
10. **Persistência com propósito.** Não implementar coleção ou banco local amplo antes de definir exatamente quais registros da investigação precisam sobreviver ao encerramento.

### 3.3 Arquitetura mínima recomendada para v0.1

- **App/UI:** composição das telas e controles.
- **Investigation flow:** estados de investigação (inativa, ativa, encerrada) e transições.
- **Entity domain:** tipos e contratos de entidades.
- **Entity simulation:** geração e comportamento virtual, sem dependência de UI ou APIs do navegador.
- **Radar presentation:** renderização dos sinais e indicadores recebidos da simulação.
- **Platform adapters:** adaptadores pequenos para geolocalização e áudio, com fallback e tratamento de permissões.
- **Tests:** testes unitários para regras e transições; testes de componentes para feedback principal; E2E mínimo para iniciar/encerrar investigação.

Esta é uma separação lógica, não uma exigência de criar dezenas de arquivos ou abstrações genéricas. O agente deve começar pequeno e extrair módulos quando houver responsabilidade concreta.

### 3.4 Decisões de produto ainda necessárias

A especificação registra parâmetros em aberto. Antes de finalizar o comportamento jogável, o responsável pelo projeto deve aprovar ao menos:

- Se a localização real é obrigatória para o primeiro protótipo ou se a primeira iteração deve usar uma localização simulada.
- Qual experiência mínima deve ocorrer quando localização não estiver disponível.
- Se a v0.1 terá persistência de algum registro de investigação ou se toda a sessão será temporária.
- Parâmetros iniciais de raio, número de sinais simultâneos, intensidade e distância crítica.
- Se Leaflet/mapa geográfico é realmente necessário na v0.1.

O Gemini pode apresentar uma proposta curta e tecnicamente justificada para esses pontos, mas não deve transformá-los em decisões de produto sem aprovação.

## 4. Gate de implementação

A implementação da v0.1 pode começar quando:

- [x] README e especificação deixam claro que câmera/AR não fazem parte da v0.1.
- [x] Captura/coleção não é tratada como objetivo central.
- [x] A estrutura separa simulação e apresentação.
- [x] Existe um processo de registro de implementação.
- [ ] O responsável aprova as decisões de produto pendentes da seção 3.4.
- [ ] O Gemini confirma o plano incremental e os comandos de validação antes de iniciar alterações extensas.

## 5. Como usar esta revisão

Esta revisão é uma referência inicial, não uma aprovação permanente de qualquer implementação futura. Mudanças de stack, permissões, persistência, arquitetura ou escopo devem ser reavaliadas quando surgirem evidências concretas.

Após cada entrega relevante, o revisor deve verificar:
- **Doc Review:** documentação atualizada, coerente e compatível com o comportamento entregue.
- **Tech Review:** arquitetura, testes, segurança, privacidade, desempenho e manutenção.
- **Evidence:** commits, comandos executados e resultados reais de lint, testes e build.

