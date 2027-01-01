# Ghost Detector — Doc Review e Tech Review

## 1. Finalidade e responsabilidades

Este documento é a fonte de registro das revisões independentes de documentação (Doc Review) e tecnologia (Tech Review) realizadas sobre as entregas do Ghost Detector.

- **Gemini:** agente codificador. Implementa tarefas aprovadas, atualiza a documentação afetada e registra evidências no `IMPLEMENTATION_LOG.md`.
- **ChatGPT:** revisor independente. Examina documentação, código, arquitetura, testes e evidências; registra conclusões neste documento.
- **Responsável pelo projeto:** aprova decisões de produto, escopo e mudanças técnicas relevantes.

A revisão não autoriza expansão de escopo. O trabalho ocorre diretamente na branch principal `main`.

## 2. Revisão documental inicial — preparação da v0.1

### 2.1 Documentos analisados

- [README.md](../README.md)
- [MVP_SPECIFICATION.md](MVP_SPECIFICATION.md)
- [PROJECT_STRUCTURE.md](PROJECT_STRUCTURE.md)
- [IMPLEMENTATION_LOG.md](IMPLEMENTATION_LOG.md)

### 2.2 Decisões consolidadas

- Experiência single-player com radar abstrato.
- Localização aproximada quando autorizada e disponível; modo simulado como fallback.
- Até três sinais simultâneos, raio virtual de 100 m e distância crítica virtual de 8 m.
- Manifestação condicional: proximidade isolada não causa Game Over.
- Persistência local limitada a preferências e histórico resumido, sem coordenadas precisas ou trajetos.
- Câmera, vídeo, AR, mapas, coleção, backend e multiplayer fora da v0.1.
- Arquitetura pequena com React, TypeScript, Vite, CSS/SVG e simulação independente da interface.

### 2.3 Resultado

A documentação define o escopo da v0.1 e as responsabilidades de implementação/revisão. O README é uma visão geral; a especificação do MVP prevalece para requisitos funcionais. Em caso de conflito, o responsável pelo projeto deve decidir explicitamente.

## 3. Tech Review — decisões de arquitetura

### 3.1 Stack aprovada

| Área | Avaliação | Decisão |
|---|---|---|
| React + TypeScript + Vite | Adequados para uma aplicação mobile-first pequena. | Manter. |
| CSS3 + SVG | Suficientes para radar e HUD 2D. | Manter; sem framework visual adicional. |
| Vitest + React Testing Library | Adequados para regras e componentes. | Manter. |
| ESLint + Prettier | Adequados para consistência. | Manter. |
| Geolocation API | Necessária para posicionamento aproximado, com limitações de precisão e permissões. | Implementar com fallback simulado. |
| Web Audio API | Adequada para efeitos curtos, sujeita a políticas de autoplay. | Áudio opcional; jogo deve funcionar sem ele. |
| Dexie.js + IndexedDB | Adequados para dados locais estruturados. | Persistir somente preferências e histórico resumido. |
| vite-plugin-pwa | Adequado para instalação e cache do app shell. | Introduzir na etapa PWA; não prometer offline total. |
| Playwright | Útil para fluxos críticos no navegador. | Adicionar E2E essencial quando o fluxo estiver estável. |
| GitHub Actions + Render | Fluxo adequado para CI e hospedagem estática. | Configurar e verificar separadamente. |
| DeviceOrientation API | Suporte varia por navegador e dispositivo. | Opcional; radar não pode depender dela. |

Leaflet, OpenStreetMap, MediaDevices API, bibliotecas de câmera/AR, Canvas e backend não são necessários para a v0.1.

### 3.2 Riscos e controles

1. **Precisão geográfica:** considerar `coords.accuracy`, timestamps e indisponibilidade. Não apresentar precisão falsa.
2. **Fallback:** recusa ou falha de localização não deve bloquear o jogo; identificar claramente o modo simulado.
3. **Separação de responsabilidades:** domínio e simulação não devem importar React, DOM ou APIs de apresentação.
4. **Determinismo de testes:** permitir controle de relógio e aleatoriedade no motor.
5. **Privacidade:** não transmitir localização/imagens e não persistir coordenadas precisas ou trajetos.
6. **Áudio:** tratar reprodução como capacidade opcional; fornecer feedback visual equivalente.
7. **PWA:** cache do app shell não implica funcionamento offline de GPS, rede ou recursos externos.
8. **Segurança:** não incentivar deslocamentos apressados, travessias ou entrada em locais privados/restritos.
9. **Persistência:** evitar coleção, inventário ou progressão não aprovados.

### 3.3 Arquitetura mínima

- **App/UI:** composição da interface e controles.
- **Investigation flow:** estados e transições da investigação.
- **Entity domain:** tipos, parâmetros e regras de domínio.
- **Entity simulation:** geração, atualização e eventos, sem dependência de UI.
- **Radar presentation:** visualização dos sinais.
- **Platform adapters:** integrações pequenas com geolocalização e áudio.
- **Tests:** testes unitários, de componentes e E2E essenciais.

A separação é lógica, não uma exigência de criar muitos arquivos. Criar módulos somente quando houver responsabilidade concreta.

## 4. Doc Review e Tech Review — primeira entrega (31/12/2026)

**Entrega analisada:** scaffold, interface mobile-first e radar simulado.  
**Commit:** [782c4ae](https://github.com/josevitor10975/ghost-detector/commit/782c4aece4b9ce71dc686185c2c71a370868ab14)

### 4.1 Doc Review

**Resultado: aprovado com correções documentais**

Ressalvas identificadas e tratadas nesta atualização:

- README misturava tecnologias planejadas ou descartadas com a stack efetivamente aprovada, incluindo Leaflet, OpenStreetMap e MediaDevices API.
- README listava câmera, aparições em vídeo, coleção e mapas como itens incluídos na v0.1, embora estivessem fora do escopo.
- Os parâmetros 3 sinais / 100 m / 8 m ainda apareciam como decisões abertas na especificação.
- O gate de implementação mantinha caixas pendentes para decisões já consolidadas.
- O histórico de implementação ainda continha SHA pendente, apesar do commit já existir.

A atualização do README separa tecnologias já implementadas das planejadas, remove contradições de escopo e deixa explícito o estado real do CI/CD. A especificação agora registra os parâmetros aprovados e a regra de uma tentativa de manifestação por aproximação. O Implementation Log terá seu SHA corrigido no registro desta revisão.

### 4.2 Tech Review

**Resultado: aprovado com pendência funcional**

Pontos positivos observados no código:

- Domínio de entidades separado da apresentação.
- Motor de simulação independente de React e das APIs do navegador.
- Radar implementado com SVG e CSS, sem dependência visual adicional.
- Parâmetros de simulação coerentes com o escopo: limite de três sinais, raio de 100 m e distância crítica de 8 m.
- Relógio e gerador pseudoaleatório injetáveis, facilitando testes determinísticos.
- Interface mobile-first com estados de investigação, feedback de intensidade e modo simulado identificado.
- Acessibilidade básica com atributos ARIA e respeito a `prefers-reduced-motion`.

Pendência funcional principal:

- `evaluateManifestationCondition()` existe e possui testes, mas não está integrada ao ciclo `tickSimulation`. A proximidade crítica é registrada, porém ainda não produz o evento de manifestação nem encerra a investigação.
- Ainda faltam manifestação visual, encerramento automático/Game Over e efeito sonoro.
- O hook atual atualiza a simulação em intervalo de 500 ms; a tentativa probabilística deve ocorrer uma única vez na entrada da zona crítica, evitando sorteios repetidos em cada tick.
- Geolocation, persistência Dexie, PWA e CI ainda são etapas posteriores.

### 4.3 Evidências e limites da revisão

O Implementation Log da entrega informa 17 testes aprovados, lint, build e verificação visual mobile. Esses resultados são registros do agente codificador. Não foram executados independentemente pelo revisor nesta análise; portanto, não são apresentados como validação independente.

Não foi identificado workflow de GitHub Actions na estrutura consultada nesta entrega. CI/CD e deploy no Render permanecem não verificados.

### 4.4 Próxima entrega recomendada

Implementar somente o ciclo de manifestação e encerramento:

1. Integrar a condição probabilística ao motor, com uma tentativa por entrada na zona crítica.
2. Emitir evento explícito de manifestação.
3. Encerrar a investigação automaticamente e apresentar Game Over.
4. Reproduzir efeito sonoro curto, opcional e compatível com as políticas do navegador.
5. Testar manifestação bem-sucedida, falha probabilística, encerramento e prevenção de eventos duplicados.

Não iniciar Geolocation, persistência, PWA ou CI antes de concluir e revisar essa etapa. Não realizar refatoração ampla: a arquitetura atual é proporcional ao projeto.

## 5. Gate e critérios para próximas revisões

A v0.1 está liberada dentro do escopo documentado. Cada entrega relevante deve ser revisada com base em:

- **Doc Review:** coerência entre README, especificação, estrutura, implementação e log.
- **Tech Review:** arquitetura, comportamento, testes, segurança, privacidade e desempenho.
- **Evidence:** commit, comandos executados e resultados verificáveis de lint, testes, build e deploy.

Mudanças de escopo, stack, permissões, persistência ou infraestrutura exigem aprovação do responsável pelo projeto antes da implementação.

## 6. Doc Review e Tech Review — Etapa 2 (01/01/2027)

**Entrega analisada:** manifestação condicional, Game Over e áudio opcional.  
**Commit:** [1a26b12](https://github.com/josevitor10975/ghost-detector/commit/1a26b128c3a4fd21f543fa90a9fce2c75a74f7a3)

### 6.1 Doc Review

**Resultado: aprovado com atualização de status operacional.**

- README atualiza corretamente a etapa concluída, próxima etapa e stack implementada.
- Implementation Log descreve funcionalidades, arquivos, decisões e validações da entrega.
- A especificação do MVP permanece alinhada ao comportamento implementado: manifestação condicional, áudio opcional e Game Over.
- O registro original de implementação ainda dizia que o deploy dependia da aprovação inicial do Blueprint. Essa informação foi superada: o serviço já existe e a entrega deste commit está LIVE no Render. O Implementation Log foi corrigido nesta revisão.

### 6.2 Tech Review

**Resultado: aprovado.**

Pontos verificados no código:

- A regra probabilística está integrada a `tickSimulation()`; uma tentativa é registrada por entrada na zona crítica e só é liberada novamente quando a entidade sai da zona.
- A manifestação bem-sucedida emite `entity_manifested`, registra distância/setor/horário e encerra a investigação.
- O estado final impede ticks e eventos de manifestação duplicados após Game Over.
- O estado `endReason` diferencia encerramento manual de manifestação.
- O hook interrompe o intervalo quando a investigação deixa de estar ativa e evita tocar o mesmo evento mais de uma vez.
- O Game Over possui feedback visual independente de áudio, informação acessível e ação para reiniciar sem recarregar a página.
- O áudio usa Web Audio API nativa, sem dependências externas, e trata ausência de suporte e bloqueio de reprodução.
- Não foram introduzidas dependências adicionais nem serviços externos.
- Os testes cobrem sucesso/falha probabilística, uma tentativa por aproximação, saída e reentrada na zona, encerramento, duplicidade, reinício e falhas de áudio.

### 6.3 Evidências

- GitHub Actions run #4: [CI concluído com sucesso](https://github.com/josevitor10975/ghost-detector/actions/runs/53075082243).
- Job Quality checks: checkout, setup Node, instalação, ESLint, testes e build concluídos com sucesso.
- O Implementation Log reporta 28 testes aprovados, lint sem erros/avisos e build de produção aprovado. O resultado do workflow foi verificado no GitHub; os comandos não foram repetidos localmente pelo revisor.
- Render deploy: [commit 1a26b12 em produção](https://dashboard.render.com/static/srv-dcrgfnqjnfac738l1790), status `live`, trigger `new_commit`.
- URL pública: https://ghost-detector-l4fs.onrender.com
- A verificação visual mobile reportada no Implementation Log é evidência do agente codificador; não foi reproduzida independentemente nesta revisão.

### 6.4 Ressalvas e pendências

- `criticalAttempted` está declarado como opcional em `SimulatedEntity`, embora o fluxo atual inicialize e mantenha esse estado explicitamente. Torná-lo obrigatório (`boolean`) seria uma pequena melhoria de contrato de tipos, não um bloqueio desta entrega.
- A cobertura E2E com Playwright continua pendente para uma etapa posterior.
- Geolocation, persistência local e PWA continuam fora desta entrega e permanecem como próximas etapas do roadmap.

### 6.5 Decisão e próxima etapa

A Etapa 2 está aprovada e concluída. Não há bloqueadores técnicos identificados nesta revisão.

A próxima etapa do roadmap é a integração da Geolocation API, com permissão explícita, tratamento de precisão/indisponibilidade e fallback simulado. A simulação deve continuar independente da API do navegador; localização real não pode ser requisito para iniciar ou concluir uma investigação.

