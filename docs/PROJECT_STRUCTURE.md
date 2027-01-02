# Ghost Detector — Estrutura do Projeto e Pipeline de Entidades

## 1. Objetivo

Este documento define a organização inicial de diretórios e arquivos do Ghost Detector e o processo de criação, integração e manutenção dos recursos visuais das entidades.

A estrutura deve ser pequena na v0.1 e permitir evolução posterior sem antecipar módulos que ainda não têm uso. A câmera é uma possibilidade para v0.2, não uma dependência atual.

A organização abaixo é uma proposta de referência para a implementação. O agente codificador deve respeitá-la e justificar qualquer alteração estrutural relevante.

## 2. Estrutura de diretórios proposta

```text
ghost-detector/
├── public/
│   ├── assets/
│   │   ├── entities/
│   │   │   └── <entity-id>/
│   │   │       ├── portrait.png
│   │   │       └── thumbnail.webp
│   │   ├── audio/
│   │   └── images/
│   ├── icons/
│   └── manifest.webmanifest
│
├── src/
│   ├── app/
│   │   ├── App.tsx
│   │   └── main.tsx
│   ├── components/
│   │   └── ui/
│   ├── features/
│   │   ├── entities/
│   │   │   ├── domain/
│   │   │   ├── simulation/
│   │   │   └── presentation/
│   │   ├── radar/
│   │   ├── exploration/
│   │   └── camera/              # evolução prevista para v0.2
│   ├── data/
│   │   └── entities/
│   │       └── catalog.ts
│   ├── hooks/
│   ├── lib/
│   ├── styles/
│   └── types/
│
├── tests/
│   ├── unit/
│   ├── components/
│   └── e2e/
│
├── docs/
│   ├── MVP_SPECIFICATION.md
│   ├── EXPLORATION_MAP_UX.md
│   ├── PROJECT_STRUCTURE.md
│   ├── REVIEW.md
│   └── IMPLEMENTATION_LOG.md
│
├── components.json
├── index.html
├── package.json
├── package-lock.json
├── tsconfig.json
├── vite.config.ts
├── eslint.config.js
└── README.md
```

A estrutura é evolutiva. Criar diretórios e módulos somente quando houver código real que justifique sua existência; não preencher a árvore com módulos vazios. O alias `@/*` mapeia para `src/*` em `tsconfig.json` e `vite.config.ts`.

### 2.1 Responsabilidades dos diretórios

| Caminho | Responsabilidade |
|---|---|
| `components.json` | Configuração do CLI oficial do shadcn/ui (preset `radix-nova`, Tailwind CSS v4, ícones `lucide`, aliases `@/*`). |
| `public/assets/entities/` | Imagens finais das entidades, organizadas por identificador (previsto para v0.2). |
| `public/assets/audio/` | Efeitos sonoros utilizados na experiência, caso arquivos externos sejam adotados. |
| `public/assets/images/` | Imagens gerais da interface que não pertencem a uma entidade específica. |
| `src/features/entities/domain/` | Tipos, contratos e regras centrais das entidades. |
| `src/features/entities/simulation/` | Estados, eventos e comportamentos simulados das entidades. |
| `src/features/entities/presentation/` | Adaptação dos dados das entidades para componentes visuais. |
| `src/features/radar/` | Radar SVG autoral, indicadores de direção, distância, intensidade e alerta de manifestação/Game Over. |
| `src/features/exploration/` | Fluxo de início, acompanhamento e encerramento de investigações. |
| `src/features/location/` | Contrato normalizado de localização (`location.ts`: validação, códigos de erro e fallback simulado) e adaptador isolado da Geolocation API (`geolocationAdapter.ts`, aquisição pontual via `getCurrentPosition`), sem expor APIs do browser ao domínio. |
| `src/features/geography/` | Contratos de elementos geográficos e matemática espacial (`geography.ts`), Location Context Engine (`contextEngine.ts`), adaptador substituível da Overpass API (`overpassAdapter.ts`) e hook `useGeographicContext.ts`. |
| `src/features/map/` | Apresentação cartográfica 3D com MapLibre GL JS (`ExplorationMap.tsx`, `ExplorationMap.css`, `mapConfig.ts`, `mapStyle.ts`, `maplibreClient.ts`) e painel de contexto urbano real (`GeographicContextPanel.tsx`), sem regras de simulação paranormal. |
| `src/features/camera/` | Integração com câmera e composição de aparições, prevista para v0.2. |
| `src/data/entities/` | Catálogo estático e metadados das entidades disponíveis no jogo (previsto para evolução futura). |
| `src/components/ui/` | Componentes locais reutilizáveis adicionados seletivamente via shadcn/ui (`button.tsx`, `card.tsx`, `badge.tsx`, `separator.tsx`), sem regras de gameplay. |
| `src/lib/` | Utilitários técnicos compartilhados (`utils.ts` para `cn` e `manifestationAudio.ts` para Web Audio API). |
| `src/styles/` | Folha global do design system (`globals.css` com Tailwind CSS v4 e tokens semânticos do tema Dark Scientific Instrument). |
| `.agents/skills/` | Skills instaladas no escopo do projeto (`frontend-design` da Anthropic, travada em `skills-lock.json`). |
| `src/types/` | Tipos compartilhados que não pertençam a uma feature específica. |
| `tests/` | Testes unitários, de componentes e de ponta a ponta. |
| `docs/` | Especificações e decisões técnicas do projeto. |

A lógica de simulação não deve importar componentes React, arquivos de imagem, MapLibre, provedores OSM ou APIs do navegador. A localização é fornecida por um adaptador e normalizada antes de chegar ao domínio. O contexto geográfico é consumido por uma camada própria; a apresentação MapLibre recebe dados normalizados. O mapa geoespacial 3D é a superfície principal da exploração e o radar paranormal é um instrumento complementar; permanecem componentes e modelos conceitualmente independentes. A direção visual e seus limites estão descritos em [EXPLORATION_MAP_UX.md](EXPLORATION_MAP_UX.md).

## 3. Organização dos recursos visuais das entidades

Na v0.1, entidades são dados simulados representados por indicadores do radar. Não é necessário criar imagens, pastas individuais ou catálogo visual. A organização de artes abaixo é uma convenção futura para v0.2.

Exemplo:

```text
public/assets/entities/
└── female-apparition/
    ├── portrait.png
    └── thumbnail.webp
```

Convenções:

- O identificador deve ser único, estável, em letras minúsculas e com palavras separadas por hífen.
- `portrait.png` será a arte principal da entidade, destinada a manifestações visuais e sobreposição na câmera.
- `thumbnail.webp` será uma versão reduzida e otimizada, caso a interface precise de miniaturas.
- Arquivos opcionais só devem ser adicionados quando existir um uso definido.
- Não utilizar nomes genéricos como `image1.png`, `ghost-final-new.png` ou nomes dependentes da ordem de criação.
- O caminho do recurso deve ser registrado no catálogo; componentes não devem montar caminhos arbitrários a partir de nomes exibidos ao jogador.

## 4. Catálogo e metadados

Os dados da entidade devem ficar separados de sua arte. O catálogo em TypeScript será a fonte de referência para os atributos estáticos.

Exemplo ilustrativo:

```ts
export interface EntityDefinition {
  id: string;
  name: string;
  category: string;
  rarity: "common" | "uncommon" | "rare" | "epic" | "legendary";
  description: string;
  assets: {
    portrait: string;
    thumbnail?: string;
  };
}

export const entities: EntityDefinition[] = [
  {
    id: "female-apparition",
    name: "A Aparição",
    category: "apparition",
    rarity: "rare",
    description: "Uma presença feminina de origem desconhecida.",
    assets: {
      portrait: "/assets/entities/female-apparition/portrait.png",
      thumbnail: "/assets/entities/female-apparition/thumbnail.webp",
    },
  },
];
```

O exemplo define apenas o formato de referência. Nomes, categorias, raridades e descrições definitivos devem ser aprovados como conteúdo do jogo, e não inventados durante uma alteração técnica sem validação.

Dados dinâmicos — como posição simulada, distância, intensidade, estado atual e comportamento — pertencem ao sistema de simulação, não ao catálogo estático.

## 5. Responsabilidade do Gemini na criação das entidades

Quando a criação de artes for aprovada para a v0.2, o Gemini poderá gerar imagens originais e integrar os arquivos ao repositório. Isso não é uma tarefa da v0.1.

Para cada nova entidade solicitada, deverá:

1. Consultar a especificação do MVP e as definições visuais já existentes.
2. Verificar o catálogo e a pasta de recursos para evitar identificadores duplicados.
3. Produzir uma imagem original coerente com a direção artística do Ghost Detector.
4. Salvar o arquivo gerado no caminho definido para aquela entidade, respeitando o identificador aprovado.
5. Verificar se o arquivo está no formato e nas dimensões esperadas e se pode ser utilizado no dispositivo móvel.
6. Otimizar o recurso quando necessário, preservando a qualidade visual.
7. Atualizar o catálogo com os metadados e o caminho correto do recurso.
8. Verificar referências quebradas e executar os testes e o build disponíveis.
9. Atualizar a documentação caso a criação introduza uma convenção ou decisão nova.
10. Revisar os arquivos alterados e preparar um commit descritivo.

O Gemini não deve substituir uma arte existente, alterar a identidade de uma entidade ou criar várias entidades adicionais sem solicitação explícita.

### 5.1 Diretrizes visuais para imagens de entidades

Para imagens destinadas à sobreposição na câmera (v0.2):

- Formato preferencial: PNG.
- Fundo transparente, com canal alpha real.
- Composição vertical, preferencialmente proporção 9:16.
- A entidade deve estar inteiramente dentro dos limites da imagem, sem cortes acidentais.
- Silhueta e detalhes importantes devem permanecer legíveis em telas pequenas.
- Não incluir textos, nomes, molduras, interface, marca d'água ou elementos de HUD na arte.
- Evitar cenários opacos incorporados à imagem, pois o recurso será sobreposto ao vídeo da câmera.
- Manter coerência de iluminação, contraste, proporções e linguagem visual entre entidades do mesmo universo.
- Não adicionar efeitos de movimento ou animação dentro da imagem estática; esses efeitos pertencem à apresentação no aplicativo.

Essas diretrizes não obrigam a câmera a fazer parte da v0.1. As artes podem ser produzidas antecipadamente, mas sua integração no gameplay deve respeitar o roadmap.

## 6. Fluxo de criação e integração

O fluxo futuro de criação de artes será:

1. **Solicitação:** o responsável pelo projeto define a entidade ou aprova a proposta de criação.
2. **Geração:** Gemini produz a arte conforme as diretrizes visuais.
3. **Organização:** Gemini salva o arquivo na pasta correspondente em `public/assets/entities/<entity-id>/`.
4. **Cadastro:** Gemini adiciona ou atualiza a definição estática no catálogo.
5. **Integração:** a camada de apresentação utiliza a referência do catálogo quando a versão do jogo oferecer a representação visual correspondente.
6. **Validação:** Gemini verifica formato, transparência, dimensões, tamanho do arquivo, referência e build.
7. **Versionamento:** as alterações são registradas no GitHub por meio de commit descritivo na branch principal `main`.

Não utilizar links temporários de geração de imagem como referência permanente no jogo. Os arquivos finais devem estar versionados no próprio repositório.

## 7. Limites e critérios de qualidade

- Não armazenar imagens em Base64 dentro do código TypeScript.
- Não carregar imagens de URLs externas instáveis ou temporárias.
- Não misturar arquivos de arte com módulos de lógica de simulação.
- Não importar imagens de uma entidade diretamente em vários componentes com caminhos duplicados; utilizar o catálogo como referência.
- Não adicionar bibliotecas de geração de imagens ou processamento pesado ao runtime do aplicativo para executar uma tarefa que pode ser concluída durante a produção do recurso.
- Considerar o tamanho total dos recursos, pois o projeto é mobile-first e será distribuído como PWA.
- Confirmar que os recursos utilizados possuem origem autorizada e podem ser versionados no repositório.
- Não incluir dados pessoais, fotografias de terceiros ou conteúdo visual não autorizado.

## 8. Evolução por versão

| Versão | Uso dos recursos visuais |
|---|---|
| v0.1 | Somente indicadores no radar; não criar pipeline de imagens de entidades. |
| v0.2 | PNGs transparentes passam a ser utilizados nas manifestações sobre a imagem da câmera. |
| v0.3 | A apresentação pode receber variações e comportamentos visuais mais imprevisíveis, mantendo as regras de simulação separadas dos componentes visuais. |

## 9. Relação com outros documentos

- [README.md](../README.md): visão geral, stack, arquitetura e infraestrutura.
- [MVP_SPECIFICATION.md](MVP_SPECIFICATION.md): identidade, mecânicas e critérios funcionais.
- [REVIEW.md](REVIEW.md): Doc Review, Tech Review e gate de implementação.
- [IMPLEMENTATION_LOG.md](IMPLEMENTATION_LOG.md): registro factual das entregas, validações e commits do Gemini.
- Este documento: estrutura de diretórios, catálogo e pipeline de criação de recursos visuais.
- [DEVELOPMENT_WORKFLOW.md](DEVELOPMENT_WORKFLOW.md): processo de desenvolvimento e entrega, quando estiver disponível.


## 8. Arquitetura geográfica (Etapa 3)

A especificação detalhada e os contratos conceituais estão em [GEOLOCATION_AND_MAPS.md](GEOLOCATION_AND_MAPS.md). A estrutura é orientativa: criar arquivos/diretórios somente quando a implementação real justificar.

- `location/`: aquisição da posição do dispositivo e tratamento de permissões/precisão.
- `geography/`: consulta a fonte externa, normalização de elementos e contexto espacial.
- `map/`: renderização MapLibre e atribuição de dados.
- `entities/simulation/`: permanece independente de browser, rede e biblioteca cartográfica.

Não criar uma camada de backend apenas para intermediar consultas públicas sem requisito concreto. A Etapa 3B adota OpenFreeMap para tiles/estilos e Overpass API para consultar dados OSM, ambos configuráveis e sem SLA público. Verificar termos, limites, atribuição, disponibilidade e eventual custo antes de ampliar o tráfego ou migrar de provedor. Não assumir que servidores públicos comunitários são adequados a qualquer escala.
