# Ghost Detector

> Explore o desconhecido. Descubra o que se esconde ao seu redor.

**Ghost Detector** é uma experiência mobile-first de investigação paranormal fictícia. O jogador utiliza um radar simulado para investigar sinais e manifestações de entidades virtuais.

> **Aviso:** entidades, sinais, distâncias e manifestações são simulados. O aplicativo é entretenimento e não detecta fantasmas ou atividade paranormal real.

## Status do projeto

- **Versão:** 0.1.0 em desenvolvimento.
- **Etapa concluída:** scaffold inicial, radar em modo simulado, manifestação condicional, encerramento automático (Game Over), efeito sonoro opcional via Web Audio API e redesign **Dark Scientific Instrument** com Tailwind CSS v4 e shadcn/ui.
- **Próxima etapa:** integração da Geolocation API com fallback simulado, seguida de persistência local (Dexie.js) e PWA.
- **Plataforma-alvo:** navegadores móveis, com suporte PWA planejado para a v0.1.
- **Repositório:** https://github.com/josevitor10975/ghost-detector

**Documentação:** [Especificação do MVP](docs/MVP_SPECIFICATION.md) · [Estrutura do projeto](docs/PROJECT_STRUCTURE.md) · [Doc Review e Tech Review](docs/REVIEW.md) · [Implementation Log](docs/IMPLEMENTATION_LOG.md)

## Visão do produto

O jogo é single-player. O jogador inicia uma investigação, acompanha sinais no radar, observa alterações de intensidade e pode presenciar uma manifestação fictícia que encerra a sessão.

Ciclo pretendido da v0.1:

1. Iniciar uma investigação.
2. Usar a localização aproximada quando disponível; caso contrário, continuar em modo simulado claramente identificado.
3. Acompanhar até três sinais virtuais no radar.
4. Observar distância, direção e intensidade simuladas.
5. Encontrar comportamentos variáveis e possíveis desaparecimentos.
6. Poder ocorrer uma manifestação condicional, seguida de efeito sonoro e Game Over.

O radar é abstrato: não é um mapa geográfico e não oferece navegação. Câmera, sobreposição de aparições em vídeo e AR estão adiadas para versões futuras, fora da v0.1.

## Escopo da v0.1

### Incluído

- Interface mobile-first e responsiva (**Dark Scientific Instrument**, com composição em 2 colunas no desktop).
- Radar abstrato com sinais simulados.
- Até três entidades/sinais simultâneos.
- Raio virtual de geração de 100 m.
- Distância crítica virtual de 8 m.
- Comportamentos variáveis das entidades e intensidade do sinal.
- Geolocation API para localização aproximada, quando autorizada e disponível.
- Modo simulado como fallback, sem bloquear a experiência.
- Manifestação na própria interface, Game Over condicional e efeito sonoro.
- Preferências e histórico resumido de investigações armazenados localmente com Dexie.js/IndexedDB.
- Exportação e importação de backup JSON validado.
- PWA instalável.
- Testes automatizados, CI com GitHub Actions e hospedagem estática no Render.

### Fora do escopo da v0.1

- Câmera, vídeo ao vivo, aparições sobre a câmera e AR (planejados para versão futura).
- Mapas geográficos, tiles, Leaflet, OpenStreetMap e navegação.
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
| Radar | SVG + CSS | Representação visual autoral dos sinais e da manifestação |
| Áudio | Web Audio API | Efeito sonoro curto e opcional na manifestação |
| Testes | Vitest + React Testing Library | Testes unitários e de componentes |
| Qualidade | ESLint + Prettier | Lint e formatação |

### Planejada para etapas seguintes da v0.1

| Tecnologia | Responsabilidade |
|---|---|
| Geolocation API | Localização aproximada, com tratamento de permissões e precisão |
| Dexie.js + IndexedDB | Preferências e histórico resumido local |
| vite-plugin-pwa | Manifesto, instalação e cache do app shell |
| Playwright | Testes E2E dos fluxos críticos |
| GitHub Actions | CI: lint, testes e build |
| Render | Hospedagem estática via HTTPS |

Não há dependência de Leaflet, OpenStreetMap, MediaDevices API ou bibliotecas de AR na v0.1. DeviceOrientation API é opcional e não deve ser necessária para o radar funcionar. Não adicionar serviços externos ou dependências sem necessidade funcional e aprovação.

### Linguagens

- **TypeScript:** lógica e componentes React.
- **HTML5:** estrutura e recursos nativos do navegador.
- **CSS3 / Tailwind CSS v4:** design tokens semânticos, responsividade e animações do radar.

## Arquitetura e privacidade

A arquitetura deve permanecer proporcional ao tamanho do jogo:

- Separar domínio e simulação da interface React.
- Manter o motor de simulação testável sem GPS ou APIs do navegador.
- Utilizar adaptadores pequenos para capacidades do dispositivo.
- Criar módulos somente quando houver responsabilidade concreta.
- Evitar abstrações prematuras, backend e infraestrutura desnecessária.
- Não persistir coordenadas precisas nem trajetos.
- Identificar claramente o modo simulado e todas as manifestações como ficção.

- Solicitar localização somente quando a investigação começar.
- Considerar a margem de precisão informada pelo dispositivo.
- Não enviar coordenadas ou gravações para servidores.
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

O Blueprint do Render foi criado e seu primeiro plano foi gerado. A aplicação dos recursos ainda depende da aprovação do plano no Render; até essa aprovação, não considerar o site publicado. Depois da aprovação inicial, o Blueprint está configurado com sincronização automática da branch `main`.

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
