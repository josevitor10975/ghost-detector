# Ghost Detector — Conceito de UX: Exploração Geoespacial 3D

## 1. Objetivo

Definir a direção visual da Etapa 3B: evoluir a tela de exploração de um radar isolado para uma experiência geoespacial na qual o jogador reconhece ruas, cruzamentos e edifícios reais em uma representação cartográfica tridimensional.

A proposta não é transformar o Ghost Detector em um navegador GPS. O mapa é o palco espacial da investigação; o detector paranormal continua sendo um instrumento ficcional que comunica sinais simulados.

**Direção aprovada de produto:** mapa geoespacial 3D como superfície visual principal da exploração, com o radar paranormal preservado como instrumento complementar de leitura de sinais.

## 2. Modelo mental da experiência

O jogador deve conseguir responder visualmente a três perguntas:
1. Onde estou em relação às ruas e aos edifícios próximos?
2. Em qual região ou direção aproximada o jogo está indicando atividade paranormal?
3. Quão forte está o sinal e como ele está se comportando?

O mapa responde à primeira pergunta. A camada de sinais e os instrumentos do detector respondem à segunda e à terceira. Não misturar elementos cartográficos reais com entidades fictícias.

## 3. Composição visual proposta

### 3.1 Mapa como palco principal
- O mapa ocupa a maior área útil da tela de exploração, sobretudo no mobile.
- Representa ruas, cruzamentos, quadras, edifícios, áreas verdes e pontos de interesse disponíveis nos dados geográficos.
- Utiliza perspectiva inclinada/isométrica e extrusão de edifícios quando o estilo de mapa e os dados permitirem, criando leitura de profundidade semelhante a mapas urbanos 3D.
- A câmera cartográfica deve priorizar legibilidade e contexto local; não perseguir movimentos ou orientar deslocamentos.
- O estilo visual deve integrar-se ao tema atual **Dark Scientific Instrument**, com contraste suficiente para ruas, rótulos, edifícios e sinais.
- A perspectiva 3D é uma camada de apresentação. Não é necessário modelar uma cidade 3D própria nem criar geometria de edifícios manualmente.

### 3.2 Posição do jogador
- Exibir um marcador distinto para a posição de referência recebida da Etapa 3A.
- Identificar a origem: localização do dispositivo ou localização simulada.
- Quando a origem for simulada, não apresentar o marcador como posição GPS real.
- Quando a precisão do dispositivo for insuficiente, representar a incerteza de forma honesta (por exemplo, uma área/círculo de incerteza), ou reduzir o nível de detalhe das afirmações espaciais.
- Não desenhar um marcador pontual altamente preciso quando a precisão reportada não sustentar essa aparência.
- A Etapa 3A atual usa aquisição pontual (getCurrentPosition). Portanto, o marcador representa a posição de referência capturada no início da investigação; não presumir atualização contínua enquanto o jogador se desloca.

### 3.3 Sinais paranormais sobre o mapa
- Representar sinais como sobreposição visual ficcional, separada dos símbolos cartográficos de ruas, edifícios e POIs.
- Usar área de interferência, halo, pulso, setor/direção aproximada ou marcador de zona, em vez de transformar a entidade em um POI real do OpenStreetMap.
- Preservar a incerteza: o detector informa uma indicação de jogo, não revela necessariamente a localização exata ou identidade da entidade.
- Distância e direção exibidas devem ser rotuladas como estimativas/simuladas quando derivadas do motor do jogo.
- Não associar automaticamente uma entidade a um edifício, estabelecimento ou endereço real.
- Não sugerir que um local real é assombrado, perigoso ou tem atividade paranormal.

### 3.4 Radar complementar
O radar circular atual não precisa ser descartado. Deve continuar como instrumento complementar, em painel compacto, módulo recolhível ou sobreposição secundária responsiva, conforme validação de UX.

Responsabilidades preservadas:
- intensidade e estabilidade do sinal;
- direção relativa/indicação de setor;
- distância estimada do jogo;
- estados de detecção e alerta;
- feedback de manifestação e Game Over.

O radar não deve ser fundido tecnicamente ao componente MapLibre. A composição visual pode aproximá-los, mas os componentes e modelos permanecem desacoplados.

## 4. Comportamento e hierarquia de informação
Prioridade visual sugerida:
1. Contexto espacial: ruas, cruzamentos e posição de referência.
2. Sinal paranormal ativo: área/direção aproximada e estado de detecção.
3. Instrumentos secundários: intensidade, distância simulada e estado da investigação.
4. Metadados cartográficos: nomes de ruas e POIs úteis, sem excesso de rótulos.

Exemplo conceitual: o jogador observa uma rua e o cruzamento seguinte; uma interferência discreta indica atividade na região além da esquina. O painel do detector informa a intensidade e uma distância virtual aproximada. O jogo não deve afirmar que existe uma entidade fisicamente posicionada naquela esquina.

## 5. Precisão, confiança e degradação
- A precisão é um raio estimado de incerteza (coords.accuracy), não uma garantia.
- Não reduzir artificialmente o valor de precisão nem ignorar o limite de validação de 150 m atualmente configurado.
- Se a precisão exceder o limite, manter o fallback simulado e identificar claramente essa condição.
- Com localização simulada, o mapa pode exibir uma área demonstrativa ou estado de mapa indisponível/sem posição real, mas nunca inventar uma localização do jogador.
- Se os dados geográficos não carregarem, manter o detector e a investigação disponíveis; mostrar estado vazio/indisponível sem fabricar ruas ou POIs.
- Evitar instruções como “vire à próxima esquina”, “vá até a entidade” ou roteamento. O sinal é uma pista lúdica, não uma instrução de navegação.

**Caso observado em teste:** o navegador retornou precisão aproximada de ±2.000 m, acima do limite atual de 150 m. A aplicação corretamente ativou localização simulada. Esse resultado não autoriza relaxar o limiar apenas para exibir o mapa como se a posição fosse precisa.

## 6. Direção técnica para a Etapa 3B
- **OpenStreetMap:** fonte de dados de ruas, edifícios, áreas verdes e POIs.
- **Overpass API ou provedor compatível:** consulta de elementos OSM por área/categoria, após avaliação de política, limites e disponibilidade.
- **MapLibre GL JS:** renderização do mapa, estilo, perspectiva inclinada, símbolos e extrusão 3D quando houver dados adequados.
- **Camada de geografia:** normaliza os dados externos em contratos internos; não expõe payloads do provider aos componentes.
- **Camada de mapa:** recebe localização normalizada e elementos geográficos normalizados; não contém regras de entidades.
- **Radar:** continua independente do mapa e recebe apenas os dados de apresentação necessários do estado de investigação.

MapLibre GL JS não fornece, por si só, tiles, dados OSM, geocodificação nem hospedagem. A fonte de tiles/estilo e o endpoint de consulta devem ser escolhidos e documentados antes de produção. Atribuição OpenStreetMap deve permanecer visível.

## 7. Limites de escopo da Etapa 3B
**Incluído:** provider geográfico substituível; consulta limitada de ruas, edifícios, parques e POIs; normalização e classificação; mapa interativo MapLibre com perspectiva inclinada/3D quando suportada; marcador de posição de referência com origem e incerteza; sobreposição de sinais simulados; radar complementar; estados de carregamento, erro e ausência de dados; testes com providers mockados.

**Não incluído:** rastreamento contínuo (watchPosition) ou localização em segundo plano; navegação turn-by-turn, roteamento ou instruções de caminhada; orientação para virar esquinas ou alcançar fisicamente uma entidade; posicionamento paranormal factual ou associação automática a POIs/edifícios reais; persistência de coordenadas ou trajetos; backend próprio, AR ou câmera; alteração das regras de manifestação, áudio e Game Over.

Qualquer necessidade de atualização contínua da posição deve ser proposta como decisão separada, com avaliação de privacidade, bateria, permissões e ciclo de vida. Não introduzir silenciosamente essa capacidade na Etapa 3B.

## 8. Critérios de aceite visual e funcional
- O mapa é a superfície principal da exploração e apresenta contexto urbano legível.
- A perspectiva inclinada/3D melhora a compreensão espacial sem prejudicar legibilidade, desempenho ou acessibilidade.
- Ruas/edifícios/POIs reais são visualmente distintos dos sinais fictícios.
- O radar atual continua disponível como instrumento complementar.
- A origem e a precisão da posição de referência são comunicadas honestamente.
- Localização simulada ou precisão insuficiente não é apresentada como posição real.
- Falha do provider geográfico não bloqueia a investigação.
- Atribuição OSM e política do provider são respeitadas.
- Não há navegação, rastreamento contínuo nem orientação de deslocamento.
- Testes, lint e build passam; decisões e evidências são registradas no Implementation Log.

## 9. Decisões aplicadas na Etapa 3B e validações pendentes

Implementação entregue na Etapa 3B (todas configuráveis/reversíveis):
1. **Provider de tiles/estilo e dados:** OpenFreeMap Dark (`VITE_MAP_STYLE_URL`, com estilização Dark Scientific Instrument e camada `fill-extrusion` 3D sobre `openmaptiles/building`) + Overpass API (`VITE_OVERPASS_ENDPOINT`) por adaptador `GeographicDataProvider`.
2. **Estratégia de consulta e cache:** consulta única sob demanda ao iniciar investigação com localização real (`source === 'device'`), raio de 180 m, arredondamento para 4 casas decimais (~11 m), cache em memória por 10 min e deduplicação em andamento; zero consultas externas em modo simulado.
3. **Perspectiva e extrusão 3D:** câmera inicial em `zoom: 17.1`, `pitch: 54°` e `bearing: -18°`, com controle rápido `3D / 2D` e `Recentralizar` respeitando `prefers-reduced-motion`.
4. **Representação da incerteza e modo simulado:** círculo de incerteza proporcional a `coords.accuracy` para localização do dispositivo; estado honesto `"Modo simulado — sem posição real"` quando degradado, com pré-visualização 3D demonstrativa estritamente opt-in e marcada como `"não é sua localização real"`.
5. **Radar complementar:** módulo recolhível (`Recolher` / `Expandir`, expandido por padrão) integrado na coluna de instrumentos no desktop e logo abaixo dos controles principais no mobile, desacoplado do MapLibre.

Permanecem para validação em ambiente real de produção (HTTPS no Render): inspeção visual em dispositivo móvel real com WebGL e GPS físico, e avaliação de provedor com SLA caso o tráfego cresça.