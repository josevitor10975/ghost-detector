# Ghost Detector — MVP Specification

## 1. Objetivo do produto

Ghost Detector é uma experiência mobile-first de investigação paranormal fictícia, baseada em exploração geográfica e suspense. O jogador assume o papel de um **investigador paranormal** que utiliza um detector simulado para perceber e investigar entidades virtuais próximas.

O aplicativo é uma experiência de entretenimento. As entidades, os sinais, as distâncias de interação e os eventos são simulados; o produto não detecta atividade paranormal real.

## 2. Identidade e princípios da experiência

- O jogador é um investigador paranormal, não um caçador que captura ou combate fantasmas.
- A atividade central é detectar sinais, investigar a origem aparente e observar manifestações.
- Não existe mecânica de captura, combate ou derrota de entidades.
- O suspense deve vir principalmente da **imprevisibilidade dos comportamentos** e da **proximidade percebida** das entidades.
- O detector não deve revelar todas as informações de uma entidade de imediato. A incerteza sobre o que foi detectado faz parte da experiência.
- O jogo não deve depender de sustos constantes: desaparecimentos, sinais instáveis e aproximações podem criar variedade sem encerrar toda investigação.

## 3. Ciclo principal de investigação

### 3.1 Detecção

O aplicativo apresenta sinais de entidades virtuais nas proximidades do jogador. Uma situação ilustrativa pode mostrar dois fantasmas detectados a poucos metros, mas a quantidade e a distância devem ser determinadas pelo sistema de simulação.

O detector deve comunicar a presença de um sinal sem necessariamente revelar a identidade ou o comportamento da entidade.

### 3.2 Aproximação e intensidade do sinal

O jogador pode caminhar em direção à origem aparente do sinal para investigar. À medida que a distância simulada diminui, a intensidade do detector aumenta.

A interface deve tornar perceptível a relação entre proximidade e intensidade, por exemplo, por meio de níveis de sinal, animações, indicadores visuais ou efeitos sonoros.

A aproximação não deve ser tratada como uma obrigação. O jogador pode interromper a investigação a qualquer momento.

### 3.3 Comportamento imprevisível das entidades

As entidades podem apresentar comportamentos diferentes durante uma investigação. Entre os comportamentos previstos estão:

- Permanecer detectáveis por algum tempo.
- Apresentar sinais intermitentes ou instáveis.
- Alterar sua posição simulada.
- Aproximar-se do jogador dentro das regras virtuais do jogo.
- Desaparecer do radar antes que o jogador consiga observá-las de perto.

Esses comportamentos são elementos de suspense e variedade. Não representam atividade paranormal real.

### 3.4 Manifestação e evento de susto

Na primeira versão, a manifestação acontece na própria interface do jogo, sem exigir acesso à câmera. Uma entidade pode entrar em uma distância crítica **simulada** e provocar um evento de susto:

1. A entidade aparece repentinamente na interface.
2. O aplicativo reproduz um efeito sonoro curto, como um “buuuh”.
3. A interface apresenta a mensagem **GAME OVER**.
4. A investigação atual é encerrada.

O evento deve acontecer somente quando as condições definidas pela simulação forem satisfeitas, incluindo a proximidade crítica e a manifestação da entidade. Nem toda aproximação precisa provocar esse resultado.

O Game Over é uma consequência narrativa e lúdica. Não representa dano físico, ataque real ou ameaça ao jogador.

### 3.5 Evolução visual: radar e câmera

O sistema de entidades será desenvolvido em etapas. O radar permanece como instrumento principal de detecção, inclusive nas versões que adicionarem manifestações pela câmera.

- **Versão 0.1 — Radar:** entidades são representadas por pontos ou indicadores no radar. O jogador acompanha distância e intensidade do sinal. Os eventos de manifestação acontecem na interface do jogo, sem composição com a câmera.
- **Versão 0.2 — Manifestações na câmera:** entidades também podem ser representadas por imagens PNG com transparência, sobrepostas à imagem da câmera do dispositivo. Inicialmente, as aparições visuais devem respeitar as condições de proximidade comunicadas pelo detector.
- **Versão 0.3 — Comportamentos avançados:** poderão ser experimentadas manifestações menos previsíveis, incluindo aparições que não correspondam à distância indicada de forma literal. Essas ocorrências precisam obedecer a regras internas deliberadas e apresentar feedback coerente, para que não pareçam erros ou dessincronização do detector.

As versões 0.2 e 0.3 são evoluções planejadas, não requisitos para concluir a primeira entrega. A implementação deve manter separada a lógica de simulação das entidades da forma como elas são apresentadas (radar, interface ou câmera), evitando acoplamento que dificulte essa evolução.

## 3.6 Exploração geográfica e mapa

A experiência utiliza o ambiente geográfico real como contexto de investigação, sem afirmar que locais reais possuem atividade paranormal. A geografia é factual; entidades, sinais, distâncias de interação e manifestações continuam sendo ficcionais e simulados.

- A localização aproximada do dispositivo fornece o ponto de referência da sessão, quando o jogador concede permissão.
- Dados geográficos reais podem identificar ruas, edifícios, parques, áreas verdes, estabelecimentos, monumentos e outros pontos de interesse mapeados.
- O mapa geográfico 3D/inclinado é a superfície visual principal da exploração, mostrando ruas, cruzamentos, quadras e edifícios reais quando os dados permitirem. O radar paranormal permanece abstrato e complementar, representando exclusivamente sinais e entidades simuladas.
- O jogador pode reconhecer o contexto das ruas e cruzamentos e visualizar sinais ficcionais como áreas/indicações aproximadas sobre o mapa. Não há navegação turn-by-turn, instrução para virar esquinas nem orientação para alcançar fisicamente um sinal.
- A disponibilidade e a completude dos dados dependem do mapeamento comunitário e do provedor consultado. Ausência de um elemento no mapa não prova que o local ou estrutura não exista.
- Um ponto de interesse não é automaticamente um local de manifestação. Qualquer associação temática ou evento deve ser uma regra ficcional explícita do jogo, nunca uma afirmação factual sobre o local.
- O modo simulado permanece disponível quando a localização real é negada/indisponível. Se a consulta geográfica falhar, o jogo mantém a investigação e informa que o contexto do mapa não está disponível.

### Fontes e responsabilidades técnicas

- **Geolocation API:** origem das coordenadas do dispositivo e da precisão reportada.
- **OpenStreetMap (OSM):** fonte dos dados geográficos abertos.
- **Overpass API ou provedor compatível:** consultas de elementos OSM por área/categoria; endpoint e política de produção serão avaliados separadamente.
- **MapLibre GL JS:** renderização do mapa interativo, estilos e marcadores. A biblioteca não fornece, por si só, tiles ou dados geográficos.
- **Location Context Engine:** módulo próprio que normaliza e classifica os dados retornados, calcula proximidade quando necessário e entrega contexto neutro ao jogo.

A atribuição exigida pelo OpenStreetMap/ODbL deve permanecer visível no mapa ou em local equivalente apropriado. O projeto deve respeitar os termos e limites do provedor de tiles e consultas escolhido; os servidores comunitários públicos não devem ser tratados como infraestrutura com SLA.

### Limites de privacidade e segurança

- Solicitar localização apenas ao iniciar uma investigação, com explicação clara.
- Não armazenar coordenadas exatas, histórico de localização ou trajetos.
- Não enviar coordenadas para backend próprio. Consultas externas podem revelar a área aproximada consultada ao provedor; reduzir a área e os dados enviados ao mínimo necessário.
- Não manter rastreamento em segundo plano.
- Dados OSM não garantem que um local seja público, acessível, seguro ou aberto naquele momento.
- Não criar instruções para entrar em propriedades privadas, terrenos abandonados, áreas restritas ou locais perigosos.
- Não incentivar o jogador a caminhar olhando para a tela; recomendar que pare em local seguro para consultar mapa e informações.

### Etapas de entrega

- **Etapa 3A — Geolocalização:** implementar adaptador da Geolocation API, estados de permissão, validação de coordenadas/precisão, timeout, indisponibilidade e fallback simulado. A simulação recebe uma posição normalizada por contrato e não importa APIs do navegador.
- **Etapa 3B — Contexto geográfico:** integrar OSM por um provedor de consulta avaliado, normalizar ruas/edifícios/parques/POIs, apresentar mapa via MapLibre GL JS e tratar carregamento, ausência de dados, erros e atribuição.
- A direção visual está definida: mapa geoespacial 3D como palco principal e radar como instrumento complementar. O formato responsivo exato do radar (painel compacto, módulo recolhível ou sobreposição) pode ser refinado por protótipo. Não acoplar o modelo geográfico ao componente do radar. Ver [EXPLORATION_MAP_UX.md](EXPLORATION_MAP_UX.md).
- Persistência com Dexie/IndexedDB e PWA são etapas posteriores e não devem ser antecipadas nesta entrega.

## 4. O que não faz parte do MVP

- Capturar, aprisionar ou colecionar fantasmas como objetivo central.
- Combater, ferir ou derrotar entidades.
- Mecânicas de fuga ou perseguição física.
- Afirmar que o aplicativo detecta fantasmas ou fenômenos sobrenaturais reais.
- Incentivar o jogador a correr, entrar em propriedades privadas ou acessar áreas restritas.
- Orientar o jogador a atravessar ruas ou se deslocar para locais perigosos para alcançar um sinal.

## 5. Segurança durante a exploração

A exploração geográfica deve ser secundária à segurança do jogador.

- O aplicativo não deve instruir nem incentivar travessias de ruas, corrida ou deslocamentos apressados.
- Não deve direcionar o jogador a propriedades privadas, áreas restritas, terrenos abandonados ou locais perigosos.
- O jogador deve poder interromper ou ignorar uma investigação sem penalidade.
- A interface deve evitar exigir que o jogador olhe continuamente para a tela enquanto caminha.
- Alertas e instruções devem recomendar que o jogador pare em um local seguro antes de consultar o mapa ou interagir com o detector.
- A distância crítica e os movimentos das entidades são regras virtuais; não devem ser usados para incentivar aproximação física arriscada.
- O aplicativo não deve prometer que consegue determinar se uma coordenada corresponde a um espaço público e seguro. O jogador deve respeitar sinalização, acesso permitido e condições reais do ambiente.

## 6. Princípios de interface e feedback

- O detector deve ser o principal instrumento de investigação.
- A intensidade do sinal deve ser compreensível e apresentar mudanças perceptíveis.
- A interface deve preservar a incerteza sobre a entidade até que o jogo decida revelar mais informações.
- Desaparecimentos e sinais intermitentes devem ser comunicados sem confundir o jogador com falhas técnicas.
- O evento de susto deve combinar manifestação visual, efeito sonoro e mensagem Game Over.
- Deve existir uma forma clara de encerrar uma investigação e iniciar outra, sem apagar automaticamente dados persistentes do jogador.

## 7. Critérios funcionais iniciais

A implementação do MVP deverá permitir verificar que:

1. O aplicativo consegue apresentar entidades virtuais próximas usando a localização do dispositivo, quando autorizada e disponível.
2. O detector apresenta sinais e altera sua intensidade de acordo com a distância simulada.
3. Entidades podem desaparecer ou mudar de comportamento durante a investigação.
4. Uma entidade pode provocar o evento de susto quando as condições de proximidade crítica e manifestação forem atendidas.
5. O evento de susto apresenta a entidade na tela, reproduz o efeito sonoro e exibe Game Over.
6. O Game Over encerra a investigação atual, sem apagar automaticamente o progresso persistente.
7. O jogador pode ignorar ou interromper uma investigação.
8. A interface não orienta o jogador a atravessar ruas, correr ou entrar em locais privados ou perigosos.
9. Na versão 0.1, a experiência principal funciona sem depender da câmera; se localização ou áudio não estiverem disponíveis ou forem negados, o aplicativo informa a limitação e mantém uma experiência degradada utilizável sempre que possível.
10. Quando disponíveis, dados geográficos reais contextualizam a investigação por meio de ruas, edifícios, parques e pontos de interesse, sem alterar a natureza simulada das manifestações.
11. A falha do provedor geográfico não bloqueia o radar nem a investigação; o mapa informa a indisponibilidade e não apresenta dados inventados como reais.

## 8. Parâmetros iniciais e decisões de implementação

Os seguintes parâmetros estão definidos para a v0.1 e não são decisões em aberto:

| Parâmetro | Valor inicial | Regra |
|---|---:|---|
| Entidades/sinais simultâneos | 3 | Limite máximo por investigação |
| Raio virtual de geração | 100 m | Área virtual ao redor da posição de referência do jogador |
| Distância crítica | 8 m | Zona em que a condição de manifestação pode ser avaliada |

A distância crítica não provoca manifestação automaticamente. A condição probabilística também precisa ser satisfeita. Para evitar tentativas repetidas a cada atualização do motor, a avaliação deve ocorrer na entrada da entidade na zona crítica, com no máximo uma tentativa por aproximação. As posições permanecem estáveis durante a sessão, com mudanças pontuais previstas pelo comportamento.

Frequências, durações e probabilidades internas poderão ser balanceadas durante a implementação, desde que não alterem a identidade ou os limites aprovados. A posição virtual deve ser gerada de forma reproduzível/testável.

Continuam para refinamento de implementação, sem ampliar o escopo:
- Formato exato do registro resumido de investigações concluídas ou interrompidas.
- Detalhes de reinício após Game Over.
- Detalhes técnicos e visuais da sobreposição PNG na câmera, exclusivamente para versão futura.
- Regras de manifestações avançadas previstas para versões futuras.

O agente codificador não deve inventar decisões de produto que alterem a identidade ou o escopo descritos aqui. Quando uma decisão necessária não estiver coberta, deve propor a opção mínima e solicitar validação antes de ampliar o escopo.

## 9. Relação com a documentação geral

- [README.md](../README.md): visão geral, stack, arquitetura, privacidade e infraestrutura.
- Este documento: mecânicas e critérios funcionais do MVP.
- [PROJECT_STRUCTURE.md](PROJECT_STRUCTURE.md): estrutura de diretórios, catálogo e pipeline de criação de recursos visuais.
- [REVIEW.md](REVIEW.md): revisão documental e técnica e condições para iniciar a implementação.
- [IMPLEMENTATION_LOG.md](IMPLEMENTATION_LOG.md): registro das entregas e validações realizadas pelo agente codificador.
- [DEVELOPMENT_WORKFLOW.md](DEVELOPMENT_WORKFLOW.md): processo de desenvolvimento, CI e publicação, quando esse documento estiver disponível.
