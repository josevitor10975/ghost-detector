# Ghost Detector

> Explore o desconhecido. Descubra o que se esconde ao seu redor.

**Ghost Detector** é uma experiência mobile-first de investigação paranormal fictícia. O jogador utiliza um radar simulado para investigar sinais e manifestações de entidades virtuais.

> **Aviso:** entidades, sinais, distâncias e manifestações são simulados. O aplicativo é entretenimento e não detecta fantasmas ou atividade paranormal real.

## Status do projeto

- **Versão:** 0.1.0 em desenvolvimento.
- **Etapa concluída:** Etapa 3B — contexto geográfico real (OpenStreetMap via adaptador Overpass + Location Context Engine) e nova interface de exploração geoespacial 3D com MapLibre GL JS (`OpenFreeMap` + extrusão 3D de edifícios), preservando o radar circular como instrumento complementar.
- **Próxima etapa:** persistência local resumida (Dexie.js/IndexedDB + backup JSON) e suporte PWA (`vite-plugin-pwa`).
- **Plataforma-alvo:** navegadores móveis e desktop; mapa geoespacial 3D e contexto geográfico implementados na v0.1. Suporte PWA permanece planejado para etapa posterior.
- **Repositório:** https://github.com/josevitor10975/ghost-detector

**Documentação:** [Especificação do MVP](docs/MVP_SPECIFICATION.md) · [Geolocalização e mapas](docs/GEOLOCATION_AND_MAPS.md) · [Conceito de UX do mapa 3D](docs/EXPLORATION_MAP_UX.md) · [Estrutura do projeto](docs/PROJECT_STRUCTURE.md) · [Doc Review e Tech Review](docs/REVIEW.md) · [Implementation Log](docs/IMPLEMENTATION_LOG.md)

## Visão do produto

O jogo é single-player. O jogador inicia uma investigação, acompanha sinais no radar, observa alterações de intensidade e pode presenciar uma manifestação fictícia que encerra a sessão.

Ciclo pretendido da v0.1:

1. Iniciar uma investigação.
2. Usar a localização aproximada quando disponível; caso contrário, continuar em modo simulado claramente identificado.
3. Acompanhar até três sinais virtuais no radar.
4. Observar distância, direção e intensidade simuladas.
5. Encontrar comportamentos variáveis e possíveis desaparecimentos.
6. Poder ocorrer uma manifestação condicional, seguida de efeito sonoro e Game Over.

A exploração geoespacial 3D da Etapa 3B utiliza um mapa inclinado com MapLibre GL JS como palco principal da investigação, apresentando ruas, cruzamentos e edifícios reais (com extrusão 3D quando o estilo/tiles oferecem altura); o radar paranormal permanece como instrumento complementar para intensidade, direção relativa e estado dos sinais. O mapa não é navegador GPS, não fornece roteamento e não determina segurança ou acesso aos locais. Consulte [EXPLORATION_MAP_UX.md](docs/EXPLORATION_MAP_UX.md) para o conceito de UX. Câmera, sobreposição de aparições em vídeo e AR estão adiadas para versões futuras, fora da v0.1.

## Escopo da v0.1

### Incluído

- Interface mobile-first e responsiva (**Dark Scientific Instrument**, com mapa 3D como palco principal e painel de instrumentos/radar complementar).
- Radar abstrato com sinais simulados.
- Até três entidades/sinais simultâneos.
- Raio virtual de geração de 100 m.
- Distância crítica virtual de 8 m.
- Comportamentos variáveis das entidades e intensidade do sinal.
- Geolocation API para localização aproximada, quando autorizada e disponível.
- Contexto geográfico real: ruas, edifícios, parques e pontos de interesse obtidos de dados geográficos abertos.
- Mapa interativo 3D independente do radar paranormal.
- Modo simulado como fallback, sem bloquear a experiência.
- Manifestação na própria interface, Game Over condicional e efeito sonoro.
- Preferências e histórico resumido de investigações armazenados localmente com Dexie.js/IndexedDB.
- Exportação e importação de backup JSON validado.
- PWA instalável.
- Testes automatizados, CI com GitHub Actions e hospedagem estática no Render.

### Fora do escopo da v0.1

- Câmera, vídeo ao vivo, aparições sobre a câmera e AR (planejados para versão futura).
- Navegação turn-by-turn, roteamento de pedestres/veículos e instruções de deslocamento.
- Rastreamento contínuo em segundo plano ou armazenamento de trajetos.
- Coleção, captura, inventário, raridades como progressão ou sistemas extensos de evolução.
- Contas, autenticação, multiplayer, backend, banco remoto e sincronização em nuvem.
- Rastreamento de localização em segundo plano.
- Detecção paranormal real.

## Parâmetros iniciais de simulação

| Parâmetro | Valor inicial | Regra |
|---|---:|---|
| Sinais simultâneos | 3 | Limite máximo por investigação |
| Raio virtual de geração | 100 m | Área virtual ao redor da posição de referência |
| Distância crítica | 8 m | Proximidade em que uma manifestação pode ser avaliada |

A proximidade crítica não provoca Game Over automaticamente. A manifestação também depende da condição probabilística definida pelo motor. Para evitar sorteios repetidos a cada atualização, a avaliação deve ocorrer na entrada da entidade na zona crítica, com no máximo uma tentativa por aproximação. As posições permanecem estáveis durante a sessão, com mudanças pontuais previstas pelo comportamento. Os valores são parâmetros iniciais sujeitos a balanceamento.

## Stack tecnológica

### Implementada até a etapa atual

| Camada | Tecnologia | Uso |
|---|---|---|
| Interface | React 19 | Componentes e composição da aplicação |
| Linguagem | TypeScript 5.8 | Lógica e tipagem |
| Desenvolvimento/build | Vite 6 | Servidor local e compilação |
| Estilização | Tailwind CSS v4 (`@tailwindcss/vite`) + CSS3 | Tema **Dark Scientific Instrument** com tokens semânticos centralizados, gradientes funcionais sutis e responsividade |
| Design system | shadcn/ui (`radix-nova`) + Lucide React | Componentes locais seletivos (`Button`, `Card`, `Badge`, `Separator`) e ícones simples |
| Mapa geoespacial 3D | MapLibre GL JS + OpenFreeMap (OpenMapTiles) | Renderização 3D/inclinada de ruas, quadras e edifícios extrudados com estilo escuro configurável (`VITE_MAP_STYLE_URL`) e atribuição OSM |
| Contexto geográfico | OpenStreetMap + Overpass API (adaptador substituível) | Consulta pontual limitada (180 m), normalização via Location Context Engine, cache em memória e proteção contra falhas |
| Radar | SVG + CSS | Instrumento complementar autoral para sinais simulados, zona crítica e manifestação |
| Localização | Browser Geolocation API (`getCurrentPosition`) | Aquisição pontual aproximada, validação de coordenadas/precisão e fallback simulado |
| Áudio | Web Audio API | Efeito sonoro curto e opcional na manifestação |
| Testes | Vitest + React Testing Library | Testes unitários e de componentes |
| Qualidade | ESLint + Prettier | Lint e formatação |

### Planejada para etapas seguintes da v0.1

| Tecnologia | Responsabilidade |
|---|---|
| Dexie.js + IndexedDB | Preferências e histórico resumido local |
| vite-plugin-pwa | Manifesto, instalação e cache do app shell |
| Playwright | Testes E2E dos fluxos críticos |
| GitHub Actions | CI: lint, testes e build (já ativo na branch `main`) |
| Render | Hospedagem estática via HTTPS (já ativo na branch `main`) |

A camada cartográfica e o adaptador Overpass utilizam endpoints públicos comunitários (`OpenFreeMap` e `overpass-api.de`) sem chave de API, sem cookies e sem SLA garantido, ambos isolados atrás de configuração (`VITE_MAP_STYLE_URL` e `VITE_OVERPASS_ENDPOINT`) para substituição simples por self-hosting ou provedor dedicado caso o volume cresça. Leaflet não está selecionado. MediaDevices API e bibliotecas de AR permanecem fora do escopo atual. DeviceOrientation API é opcional e não deve ser necessária para o radar funcionar. Consulte [GEOLOCATION_AND_MAPS.md](docs/GEOLOCATION_AND_MAPS.md) para os contratos, provedores adotados, limites, políticas e decisões futuras.

### Linguagens

- **TypeScript:** lógica e componentes React.
- **HTML5:** estrutura e recursos nativos do navegador.
- **CSS3 / Tailwind CSS v4:** design tokens semânticos, responsividade e animações do radar.

## Arquitetura e privacidade

A arquitetura deve permanecer proporcional ao tamanho do jogo:

- Separar domínio e simulação da interface React.
- Manter o motor de simulação testável sem GPS, rede, mapas ou APIs do navegador.
- Separar aquisição de coordenadas, consulta de dados geográficos, contexto espacial, simulação paranormal e apresentação cartográfica.
- Utilizar adaptadores pequenos para capacidades do dispositivo e provedores geográficos.
- Criar módulos somente quando houver responsabilidade concreta.
- Evitar abstrações prematuras, backend e infraestrutura desnecessária.
- Não persistir coordenadas precisas nem trajetos.
- Identificar claramente o modo simulado e todas as manifestações como ficção.

- Solicitar localização somente quando a investigação começar.
- Considerar a margem de precisão informada pelo dispositivo.
- Não enviar coordenadas ou gravações para servidores próprios. Consultas geográficas a provedores externos podem necessariamente revelar a área consultada; minimizar a precisão/área enviada e documentar o provedor utilizado.
- Não armazenar coordenadas precisas ou trajetos no histórico.
- Oferecer modo simulado quando a localização estiver indisponível ou for negada.
- Não incentivar corrida, travessia de ruas, entrada em propriedades privadas ou acesso a áreas restritas.
- Permitir interromper a investigação a qualquer momento.
- O áudio deve ser opcional e respeitar as políticas de reprodução do navegador.

## Estrutura do projeto

A estrutura efetiva deve refletir o código existente. Criar diretórios somente quando houver implementação que os justifique; a árvore de referência está em [PROJECT_STRUCTURE.md](docs/PROJECT_STRUCTURE.md).

## Infraestrutura e CI/CD

O GitHub é a fonte de verdade e a branch principal é `main`.

### Pipeline GitHub Actions

O workflow [CI](.github/workflows/ci.yml) é executado em pushes para `main` e em pull requests direcionados a `main`. Ele utiliza Node.js 22 e executa, nesta ordem:

1. `npm ci`
2. `npm run lint`
3. `npm test`
4. `npm run build`

O job de qualidade precisa concluir com sucesso para que o Render inicie a implantação. O workflow usa permissões somente de leitura para o conteúdo do repositório e cancela execuções antigas da mesma referência quando um commit mais novo chega.

### Render Static Site

O arquivo [render.yaml](../render.yaml) define o serviço estático e a integração com o GitHub:

| Configuração | Valor |
|---|---|
| Tipo | Static Site |
| Repositório | `josevitor10975/ghost-detector` |
| Branch | `main` |
| Build Command | `npm ci && npm run build` |
| Publish Directory | `./dist` |
| Auto deploy | `checksPass` — somente após os checks de CI passarem |
| SPA fallback | Rewrite de rotas para `/index.html` |

O serviço estático do Render está configurado para sincronização automática da branch `main`; o estado de cada publicação deve ser confirmado no painel do Render e pela URL pública.

### Fluxo de entrega

1. Gemini implementa uma tarefa aprovada e envia o commit para `main`.
2. GitHub Actions executa lint, testes e build.
3. Se os checks falharem, o Render não deve implantar aquele commit.
4. Quando todos os checks passarem, Render constrói e publica a versão estática.
5. A implantação deve ser conferida no painel do Render e pela URL pública do serviço.

Não considerar um push ou um build verde como prova isolada de publicação. Verificar o estado final do deploy no Render.

## Responsabilidades

- **Gemini:** implementação, testes, atualização documental afetada e registro factual no `IMPLEMENTATION_LOG.md`.
- **ChatGPT:** Doc Review e Tech Review independentes, comparação entre especificação, código e evidências.
- **Responsável pelo projeto:** aprovar mudanças de escopo, decisões relevantes e infraestrutura.

## Critérios de conclusão da v0.1

A v0.1 será considerada pronta quando:

- A investigação funcionar em localização aproximada ou modo simulado.
- Até três sinais forem gerados e atualizados conforme as regras documentadas.
- Distância e intensidade reagirem à simulação/localização.
- Comportamentos e desaparecimentos funcionarem.
- A manifestação condicional puder encerrar a investigação com feedback visual, sonoro e Game Over.
- Preferências e histórico resumido forem persistidos localmente, com exportação/importação JSON.
- A PWA puder ser instalada em navegador compatível.
- Permissões negadas e recursos indisponíveis forem tratados sem bloquear a experiência.
- Lint, testes e build passarem no CI.
- A aplicação estiver publicada via HTTPS no Render.

---

**Princípio do projeto:** concluir um ciclo pequeno e coerente de investigação antes de adicionar novos sistemas de gameplay.
