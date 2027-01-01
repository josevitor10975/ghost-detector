# Ghost Detector

> Explore o desconhecido. Descubra o que se esconde ao seu redor.

**Ghost Detector** é um jogo mobile-first de investigação paranormal fictícia. O jogador utiliza um detector simulado para investigar sinais e manifestações de entidades virtuais. A experiência é single-player e prioriza um ciclo simples de investigação, suspense e encerramento.

> **Aviso:** entidades, sinais, distâncias e manifestações são simulados. O aplicativo é uma experiência de entretenimento; não detecta fantasmas nem atividade paranormal real.

## Status do projeto

- **Versão em desenvolvimento:** 0.1.0
- **Etapa atual:** primeira entrega concluída — scaffold, interface mobile-first e radar em modo simulado.
- **Próxima etapa:** integrar manifestação condicional, Game Over e efeito sonoro.
- **Plataforma-alvo:** navegadores mobile, com PWA planejada para a v0.1.
- **Repositório:** https://github.com/josevitor10975/ghost-detector

**Documentação:** [Especificação do MVP](docs/MVP_SPECIFICATION.md) · [Estrutura do projeto](docs/PROJECT_STRUCTURE.md) · [Doc Review e Tech Review](docs/REVIEW.md) · [Implementation Log](docs/IMPLEMENTATION_LOG.md)

## Ciclo principal

1. O jogador inicia uma investigação.
2. O aplicativo utiliza a localização aproximada, quando disponível, ou oferece um modo simulado claramente identificado.
3. O radar apresenta sinais virtuais e indicadores de direção, distância e intensidade.
4. As entidades podem permanecer detectáveis, apresentar sinais intermitentes, mudar sua posição simulada ou desaparecer.
5. Uma manifestação pode ocorrer quando as condições de proximidade crítica e probabilidade forem satisfeitas.
6. A manifestação encerra a investigação com feedback visual, efeito sonoro opcional e mensagem **GAME OVER**.

A aproximação, por si só, não deve provocar Game Over. O jogador pode interromper a investigação sem penalidade.

## Escopo da v0.1

### Incluído

- Interface responsiva e mobile-first.
- Investigação single-player com radar abstrato.
- Geração e comportamento procedural de até três sinais simultâneos.
- Localização aproximada via Geolocation API, com fallback simulado.
- Intensidade e distância virtuais dos sinais.
- Manifestação condicional na interface e encerramento Game Over.
- Efeito sonoro básico, sem tornar o áudio obrigatório.
- Preferências e histórico resumido de investigações em armazenamento local (Dexie.js sobre IndexedDB).
- Exportação e importação de dados locais em JSON validado.
- PWA instalável.
- Testes automatizados, CI e publicação estática.

### Fora do escopo da v0.1

- Câmera, vídeo ao vivo e aparições sobre a imagem da câmera (planejados para v0.2).
- Realidade aumentada ou rastreamento espacial 3D.
- Mapas geográficos, tiles, navegação ou rotas.
- Coleção, inventário, captura, raridades e progressão extensa.
- Contas, autenticação, multiplayer ou recursos sociais.
- Backend, banco de dados remoto ou sincronização em nuvem.
- Rastreamento de localização em segundo plano.
- Detecção paranormal real.

## Stack tecnológica

### Implementada na primeira entrega

| Camada | Tecnologia | Uso |
|---|---|---|
| Interface | React 19 | Componentes e composição da aplicação |
| Linguagem | TypeScript 5.8 | Lógica e tipagem |
| Desenvolvimento/build | Vite 6 | Servidor local e compilação |
| Estilização | CSS3 | Layout, responsividade e animações |
| Radar | SVG + CSS | Representação visual dos sinais |
| Testes | Vitest + React Testing Library | Testes unitários e de componentes |
| Qualidade | ESLint + Prettier | Lint e formatação |

### Planejada para etapas seguintes da v0.1

| Tecnologia | Responsabilidade |
|---|---|
| Geolocation API | Localização aproximada, com tratamento de permissões e precisão |
| Web Audio API | Efeitos sonoros opcionais |
| Dexie.js + IndexedDB | Preferências e histórico resumido local |
| vite-plugin-pwa | Manifesto, instalação e cache do app shell |
| Playwright | Testes E2E dos fluxos críticos |
| GitHub Actions | CI: lint, testes e build |
| Render | Hospedagem estática via HTTPS |

Não há dependência de Leaflet, OpenStreetMap, MediaDevices API ou bibliotecas de AR na v0.1. Não adicionar serviços externos ou dependências sem necessidade funcional e aprovação.

## Parâmetros iniciais da simulação

| Parâmetro | Valor inicial |
|---|---:|
| Sinais simultâneos | Até 3 |
| Raio virtual de geração | 100 m |
| Distância crítica virtual | 8 m |

Os parâmetros são valores iniciais para testes e balanceamento. As posições das entidades devem permanecer estáveis durante a sessão, com mudanças pontuais. A manifestação depende também de uma condição probabilística; proximidade isolada não força o evento.

## Arquitetura e princípios

A arquitetura deve permanecer proporcional ao tamanho do jogo:

- Separar domínio e simulação da interface React.
- Manter o motor de simulação testável sem GPS ou APIs do navegador.
- Utilizar adaptadores pequenos para capacidades do dispositivo.
- Criar módulos somente quando houver responsabilidade concreta.
- Evitar abstrações prematuras, backend e infraestrutura desnecessária.
- Não persistir coordenadas precisas nem trajetos.
- Identificar claramente o modo simulado e todas as manifestações como ficção.

## Privacidade e segurança

- Solicitar localização somente quando a investigação começar.
- Considerar a margem de precisão informada pelo dispositivo.
- Não enviar coordenadas ou gravações para servidores.
- Não armazenar coordenadas precisas ou trajetos no histórico.
- Oferecer modo simulado quando a localização estiver indisponível ou for negada.
- Não incentivar corrida, travessia de ruas, entrada em propriedades privadas ou acesso a áreas restritas.
- Permitir interromper a investigação a qualquer momento.
- O áudio deve ser opcional e respeitar as políticas de reprodução do navegador.

## Critérios de conclusão da v0.1

A v0.1 será considerada pronta quando:

- O ciclo de investigação puder ser iniciado, acompanhado e encerrado.
- Até três sinais forem gerados dentro do raio virtual definido.
- A intensidade reagir à distância simulada ou à localização aproximada.
- O modo simulado funcionar quando a localização não estiver disponível.
- A manifestação ocorrer somente quando as condições da simulação forem satisfeitas.
- O Game Over encerrar a investigação sem apagar o histórico persistente.
- O feedback visual e sonoro funcionar, com alternativa utilizável quando o áudio estiver indisponível.
- Preferências e histórico resumido forem persistidos localmente.
- Exportação e importação JSON validada funcionarem.
- A PWA puder ser instalada em navegador compatível.
- Testes, lint e build forem aprovados e a aplicação estiver publicada via HTTPS.

## Desenvolvimento e responsabilidades

- **Gemini — implementação:** analisa o código existente, implementa tarefas aprovadas, executa verificações, atualiza a documentação afetada e registra as entregas em `IMPLEMENTATION_LOG.md`.
- **ChatGPT — revisão:** realiza Doc Review e Tech Review independentes, compara código e documentação, identifica riscos e registra os resultados em `REVIEW.md`.
- **Responsável pelo projeto:** aprova decisões de produto, escopo e mudanças técnicas relevantes.

O trabalho ocorre diretamente na branch principal `main`. Um push não comprova, por si só, que CI ou deploy foram concluídos.

### CI/CD planejado

1. Um push na `main` inicia GitHub Actions.
2. O workflow instala dependências e executa lint, testes e build.
3. O Render publica o site estático após os checks de CI configurados serem aprovados.
4. O resultado do workflow e o deploy devem ser verificados separadamente.

Configuração prevista do Render:

| Configuração | Valor |
|---|---|
| Tipo | Static Site |
| Branch | `main` |
| Build Command | `npm ci && npm run build` |
| Publish Directory | `dist` |
| Deploy | Após aprovação dos checks de CI |

A configuração será validada quando o pipeline for implementado. O projeto não requer VPS, container ou servidor persistente para o MVP.

---

**Princípio do projeto:** construir primeiro um ciclo de investigação pequeno, funcional e confiável. Recursos futuros não devem atrasar nem ampliar desnecessariamente a v0.1.
