# Ghost Detector — Geolocalização e Contexto Geográfico

## 1. Objetivo

A localização do jogador e o ambiente geográfico real ampliam o contexto da investigação. O jogador poderá reconhecer ruas, edifícios, parques e pontos de interesse próximos, enquanto o detector paranormal permanece um instrumento abstrato que representa entidades e eventos inteiramente simulados.

**Princípio fundamental:** geografia real como cenário/contexto; atividade paranormal como ficção. Nenhum dado do OpenStreetMap comprova assombração, perigo, atividade sobrenatural ou autorização de acesso.

## 2. Stack adotada na Etapa 3B

| Responsabilidade | Tecnologia/direção | Observação |
|---|---|---|
| Posição do dispositivo | Browser Geolocation API | Fonte de latitude, longitude, precisão e timestamp; exige contexto seguro e permissão do usuário. |
| Base geográfica | OpenStreetMap (OSM) | Dados abertos de ruas, edifícios, parques e pontos de interesse; observar atribuição e ODbL. |
| Consulta de elementos | Overpass API (`https://overpass-api.de/api/interpreter`) | Endpoint público adotado por configuração (`VITE_OVERPASS_ENDPOINT`); serviço compartilhado sem SLA. |
| Mapa interativo | MapLibre GL JS | Biblioteca de renderização; não inclui automaticamente tiles/dados nem hospedagem de tiles. |
| Contexto do jogo | Location Context Engine próprio | Normaliza elementos, categorias e proximidade; não gera afirmações paranormais factuais. |

Leaflet não está selecionado. Google Maps Platform não é dependência aprovada. Não adicionar SDKs ou serviços comerciais sem decisão explícita.

Referências oficiais:
- Geolocation API: https://developer.mozilla.org/en-US/docs/Web/API/Geolocation_API
- OpenStreetMap: https://www.openstreetmap.org/
- Copyright/atribuição OSM: https://www.openstreetmap.org/copyright
- Overpass API: https://wiki.openstreetmap.org/wiki/Overpass_API
- MapLibre GL JS: https://maplibre.org/maplibre-gl-js/docs/

## 3. Separação de responsabilidades

1. **Geolocation Provider:** encapsula `navigator.geolocation`; retorna posição normalizada ou erro tipado.
2. **Location model:** representa origem (`device` ou `simulated`), latitude, longitude, precisão em metros e timestamp. Não propagar objeto nativo `GeolocationPosition` pelo domínio.
3. **Geographic Data Provider:** consulta OSM/serviço compatível por bounding box ou raio e categoria; converte respostas externas em modelos internos estáveis.
4. **Location Context Engine:** classifica elementos geográficos, calcula distâncias aproximadas quando necessário e entrega contexto neutro ao jogo.
5. **Ghost Simulation:** continua responsável por entidades, sinais, probabilidades e manifestações. Não importa APIs de geolocalização, rede, OSM ou MapLibre.
6. **Map Presentation:** renderiza dados geográficos e posição do jogador. Não deve se tornar a fonte de verdade da simulação.

A posição real ou simulada pode ser fornecida ao motor por um contrato independente. A simulação não deve saber como a posição foi obtida.

## 4. Contrato conceitual de localização

O contrato interno deve conter, no mínimo:
- `latitude` e `longitude` finitas e dentro dos intervalos válidos;
- `accuracyMeters` finito e não negativo;
- `timestamp` válido;
- `source`: `device` ou `simulated`.

A implementação pode adaptar nomes/tipos ao padrão do repositório, mas não deve perder precisão, timestamp ou origem. Não inventar precisão para o fallback: indicar explicitamente que a posição é simulada. A integração da Geolocation API e a adoção do limiar `maxAccuracyMeters = 150 m` estão implementadas; a validação com coordenadas reais do dispositivo continua sendo uma evidência operacional separada e não deve ser presumida a partir de testes com fixtures.

### Tratamento obrigatório da Geolocation API

- Permissão concedida e coordenadas válidas.
- Permissão negada.
- Posição indisponível.
- Timeout.
- API indisponível ou contexto inseguro.
- Coordenadas inválidas.
- Precisão insuficiente para a regra de uso definida.
- Cancelamento/limpeza de observadores, se `watchPosition` vier a ser usado.

Preferir aquisição pontual (`getCurrentPosition`) na primeira entrega. Não iniciar rastreamento contínuo em segundo plano. Se uma atualização ativa for futuramente necessária, justificar consumo de bateria, privacidade e ciclo de vida.

A precisão `coords.accuracy` representa um raio de incerteza estimado em metros, não garantia de exatidão. Não comunicar precisão falsa nem tratar um ponto aproximado como endereço exato.

## 5. Dados geográficos e consulta

### Provedores adotados

A implementação da Etapa 3B utiliza responsabilidades distintas:

- **OpenStreetMap (OSM):** conjunto de dados geográficos de origem, incluindo vias, edifícios, áreas verdes e pontos de interesse; observar atribuição e licença ODbL.
- **OpenFreeMap:** serviço de tiles vetoriais e estilos cartográficos, com estilo padrão `https://tiles.openfreemap.org/styles/dark`, configurável por `VITE_MAP_STYLE_URL`. O estilo fornece a camada `building` utilizada para extrusão 3D quando os atributos de altura estão disponíveis.
- **Overpass API:** serviço de consulta aos elementos OSM, com endpoint padrão `https://overpass-api.de/api/interpreter`, configurável por `VITE_OVERPASS_ENDPOINT`.
- **MapLibre GL JS:** biblioteca cliente responsável por renderizar e permitir interação com o mapa; não é, por si só, um provedor de dados ou tiles.

OpenFreeMap e o endpoint público Overpass são serviços comunitários compartilhados, sem garantia de SLA. A adoção desses endpoints está decidida para a implementação atual; uma eventual migração por escala permanece uma decisão futura. A presença da integração no código não significa que disponibilidade contínua ou comportamento em campo estejam garantidos.

Categorias iniciais:
- vias/ruas;
- edifícios e estruturas;
- parques, áreas verdes e espaços abertos;
- pontos de interesse mapeados (por exemplo, monumentos, estabelecimentos e equipamentos públicos).

A consulta deve ser limitada à área necessária ao redor da posição de referência. Evitar baixar áreas extensas ou repetir consultas a cada atualização do GPS. Usar cache em memória e deduplicação durante a sessão quando adequado; persistência durável fica fora desta etapa.

OSM é colaborativo e pode conter dados incompletos, desatualizados ou com diferentes níveis de detalhe. Tratar tags ausentes e categorias desconhecidas sem falhar. Não inferir horário de funcionamento, acesso público, segurança, condição atual ou existência física apenas por uma tag.

O Overpass público é infraestrutura compartilhada, não um SLA. A implementação atual usa o endpoint documentado acima, com consultas limitadas e protegidas por timeout, tamanho máximo, cache e deduplicação. Não disparar consultas frequentes, paralelas ou amplas. Se o volume exigir, avaliar outro provedor ou instância própria e documentar URL, política de uso, limites e atribuição. A camada de provider deve permitir substituição sem reescrever o domínio.

## 6. Mapa e experiência

- MapLibre GL JS é a direção de renderização aprovada.
- **Direção de produto aprovada para a Etapa 3B:** mapa geoespacial 3D/inclinado como superfície visual principal da exploração, com ruas, cruzamentos, quadras e edifícios reais; radar paranormal preservado como instrumento complementar.
- A perspectiva 3D é uma camada de apresentação; não modelar uma cidade do zero. Usar extrusão de edifícios somente quando tiles/estilo e dados oferecerem suporte adequado.
- O mapa geográfico é separado conceitualmente e tecnicamente do radar paranormal.
- Mostrar a posição de referência do jogador apenas com origem e precisão adequadamente identificadas; não sugerir atualização contínua, pois a Etapa 3A usa aquisição pontual.
- Mostrar elementos reais com categorias/legendas que não os confundam com entidades fictícias.
- Sinais paranormais são sobreposições ficcionais (halo, pulso, setor ou área aproximada), nunca POIs OSM ou afirmações de assombração em locais reais.
- Distância/direção geradas pelo jogo devem ser identificadas como simuladas/estimadas; não orientar o jogador a virar esquinas ou alcançar fisicamente uma entidade.
- Exibir atribuição OSM de forma legível e persistente quando dados OSM forem usados.
- O estilo visual deve seguir a identidade Dark Scientific Instrument.
- O radar atual permanece complementar para intensidade, estabilidade, direção relativa e estados de detecção/alerta. Não fundir seu domínio ou componente ao MapLibre.
- Se a fonte de mapa/dados falhar, informar a indisponibilidade e preservar a investigação. Não substituir dados reais por POIs inventados sem rótulo explícito de simulação.
- Detalhamento visual e hierarquia de tela: [EXPLORATION_MAP_UX.md](EXPLORATION_MAP_UX.md).

## 7. Privacidade, segurança e licenças

- Solicitar localização apenas quando a investigação começar, com explicação clara do motivo.
- Não enviar localização para backend próprio.
- Consultas a um provedor geográfico externo podem revelar ao provedor a área consultada; minimizar extensão e frequência.
- Não persistir coordenadas exatas, trajetos ou histórico espacial.
- Não usar rastreamento em segundo plano.
- Respeitar a licença ODbL e manter atribuição/copyright conforme https://www.openstreetmap.org/copyright.
- Avaliar política de privacidade/termos do provedor de tiles e de consultas; OSM data, tiles e serviços públicos não são a mesma coisa.
- Nunca prometer que o mapa identifica locais seguros, públicos ou acessíveis. Não incentivar invasão, corrida, travessias perigosas ou uso do telefone enquanto caminha.

## 8. Etapas de implementação

### Etapa 3A — Geolocation API

Escopo:
- adaptador isolado para aquisição pontual de localização;
- contrato normalizado com latitude, longitude, precisão, timestamp e origem;
- tratamento de todos os estados/erros descritos na seção 4;
- fallback simulado claramente identificado;
- integração mínima com o fluxo de investigação, preservando o motor independente do browser;
- testes unitários para sucesso, negação, indisponibilidade, timeout, valores inválidos, precisão insuficiente e fallback.

Fora do escopo:
- MapLibre, tiles, Overpass e consultas OSM;
- telas/UX de mapa;
- Dexie/IndexedDB, histórico e PWA;
- rastreamento em segundo plano;
- alteração das regras de manifestação, áudio ou Game Over.

### Etapa 3B — Contexto geográfico

Escopo:
- provider OSM/Overpass ou alternativa compatível após avaliação;
- consulta limitada por área e categorias;
- normalização de vias, edifícios, parques e POIs;
- Location Context Engine;
- visualização MapLibre e atribuição;
- estados de carregamento, vazio, falha e dados parciais;
- testes com respostas simuladas, categorias desconhecidas, dados vazios e erros do provider.

Fora do escopo:
- navegação/roteamento;
- persistência durável;
- backend próprio sem necessidade;
- mecânicas que afirmem assombração real;
- alterações no motor probabilístico, áudio ou Game Over.

## 9. Critérios de aceite

- A origem real/simulada é explícita e testável.
- O motor de simulação não importa APIs do navegador, MapLibre nem clientes de rede.
- Coordenadas e precisão são validadas.
- A negação/falha da localização não bloqueia o modo simulado.
- A indisponibilidade dos dados geográficos não bloqueia a investigação.
- Dados reais são visualmente distintos de entidades simuladas.
- O mapa mantém atribuição exigida.
- Consultas externas são limitadas e seguem as políticas do provedor selecionado.
- Não há persistência de coordenadas exatas/rotas nem rastreamento em segundo plano.
- A interface não orienta deslocamentos inseguros nem presume acesso público.
- Testes, lint e build passam; implementação e decisões são registradas no Implementation Log.

## 10. Decisões implementadas na Etapa 3B e itens ainda abertos

### Decisões técnicas adotadas na Etapa 3B (reversíveis via configuração/adaptador)
1. **Tiles e estilo vetorial:** `OpenFreeMap` (`https://tiles.openfreemap.org/styles/dark`, substituível via `VITE_MAP_STYLE_URL`). Open-source (MIT / OpenMapTiles CC-BY / OpenStreetMap ODbL), sem chave de API, sem cookies e com camada vetorial `building` (`render_height`, `render_min_height`) usada para extrusão 3D (`fill-extrusion`). Instância pública **sem garantia de SLA**.
2. **Endpoint de dados geográficos:** `Overpass API` (`https://overpass-api.de/api/interpreter`, substituível via `VITE_OVERPASS_ENDPOINT`) atrás da interface `GeographicDataProvider`. Consulta única por investigação real (`source === 'device'` e precisão `<= 150 m`), com raio padrão de **180 m** (clamped entre 60 m e 250 m), `[timeout:8][maxsize:2097152]`, limites balanceados por categoria (35 vias, 20 áreas verdes, 25 POIs nomeados e 40 edifícios), coordenadas arredondadas para 4 casas decimais (~11 m) para minimização de privacidade, cache em memória por célula (TTL 10 min, máximo 20 entradas) e deduplicação ref-counted de requisições em andamento (resistente a abortos de um único chamador / React StrictMode). Instância pública **sem garantia de SLA**.
3. **Resiliência e recuperação do mapa 3D:** timeout explícito de carregamento inicial (`12 s`) evitando loading infinito, validação estrutural do estilo carregado, diferenciação explícita entre falha de tiles/estilo/WebGL, falha de dados geográficos (Overpass) e falha de localização, recuperação manual (`Tentar novamente`) e automática ao retornar conectividade (`online`), além de sincronização determinística de câmera/camada `gd-buildings-3d` na alternância `2D/3D` (inclusive durante o carregamento inicial).
4. **Disposição do radar complementar:** painel lateral direito no desktop e módulo recolhível (`Recolher` / `Expandir`, aberto por padrão) abaixo das leituras no mobile, mantendo `RadarDisplay` completamente desacoplado de MapLibre e `geography/`.
5. **Limiar de precisão mantido:** `maxAccuracyMeters = 150 m` (Etapa 3A) preservado sem relaxamento e reforçado em profundidade via `isReliableDeviceLocation()` nas camadas de Overpass e mapa; localizações reais exibem círculo de incerteza proporcional a `coords.accuracy` no mapa 3D.

### Decisões ainda abertas para evolução futura
1. **Infraestrutura com SLA em escala:** caso o volume de usuários cresça além do uso moderado aceitável nos servidores comunitários, avaliar instância dedicada/self-hosted de OpenFreeMap (PMTiles/Btrfs) e instância própria ou provedor comercial de Overpass, sem necessidade de reescrever o domínio.
2. **Eventual calibração futura do limiar de precisão (`150 m`)** caso futuras mecânicas passem a depender de distância física real.
3. **Atualização de posição durante deslocamento** permanece deliberadamente fora da Etapa 3B e exige decisão separada de privacidade, bateria e ciclo de vida.
