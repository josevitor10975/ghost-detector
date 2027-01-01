# Ghost Detector

> Explore o desconhecido. Descubra o que se esconde ao seu redor.

**Ghost Detector** é uma experiência mobile-first de exploração paranormal fictícia, inspirada em jogos baseados em localização como Pokémon GO. O aplicativo utiliza a localização aproximada do jogador e um radar simulado para criar encontros com entidades sobrenaturais fictícias geradas proceduralmente.

> **Aviso:** todas as entidades, aparições, leituras e detecções paranormais são simuladas. O projeto é uma experiência de entretenimento; não detecta fantasmas ou atividade paranormal real.

## Status do projeto

- **Versão do brief:** 0.1.0
- **Etapa:** primeira entrega da v0.1 concluída (scaffold React/TypeScript/Vite, interface mobile-first e radar funcional em modo simulado)
- **Plataforma-alvo:** navegadores Android e Progressive Web App (PWA)
- **Repositório:** https://github.com/josevitor10975/ghost-detector

**Documentação:** [Especificação do MVP](docs/MVP_SPECIFICATION.md) · [Estrutura do projeto e pipeline de entidades](docs/PROJECT_STRUCTURE.md) · [Doc Review e Tech Review](docs/REVIEW.md) · [Implementation Log](docs/IMPLEMENTATION_LOG.md)

## Visão do produto

O mundo real será o cenário de exploração. Entidades fictícias serão distribuídas proceduralmente em posições geográficas aproximadas ao redor do jogador.

O ciclo principal da v0.1:

1. O jogador inicia uma investigação e, quando necessário, concede permissão de localização.
2. O aplicativo inicia a simulação de entidades virtuais próximas.
3. O radar apresenta sinais e indicadores de direção/distância simuladas.
4. A intensidade do detector muda conforme a proximidade virtual.
5. Entidades podem permanecer detectáveis, apresentar sinais instáveis, mudar sua posição simulada ou desaparecer.
6. Uma manifestação pode ocorrer na interface do jogo e, sob condições definidas, encerrar a investigação com um evento de susto.

A câmera e as aparições em PNG sobre o vídeo ao vivo estão planejadas para a **v0.2**. A v0.1 não usa câmera, mapa geográfico nem realidade aumentada.

A experiência é single-player. A v0.1 não terá mapa, câmera, coleção, contas, multiplayer ou backend. O foco é um único ciclo simples de investigação com radar, sinais e evento de manifestação.

## Stack tecnológica da v0.1

| Camada | Tecnologia | Responsabilidade |
|---|---|---|
| Interface | React | Interface baseada em componentes |
| Linguagem principal | TypeScript | Lógica da aplicação e tipagem |
| Build e desenvolvimento | Vite | Servidor local e compilação |
| Estilização | CSS3 | Layout responsivo, animações e efeitos |
| PWA | vite-plugin-pwa | Instalação e cache do app shell |
| Banco local | IndexedDB | Persistência de dados estruturados |
| Abstração do banco | Dexie.js | Esquema e operações no IndexedDB |
| Mapas | Leaflet | Visualização geográfica |
| Dados cartográficos | OpenStreetMap | Tiles e contexto geográfico |
| Localização | Geolocation API | Posição aproximada do jogador |
| Câmera | MediaDevices API | Acesso à câmera traseira e vídeo ao vivo |
| Orientação | DeviceOrientation API | Direção do radar, quando suportada |
| Gráficos | SVG e CSS | Radar e efeitos visuais simples |
| Áudio | Web Audio API | Alertas e efeitos sonoros |
| Testes | Vitest e React Testing Library | Testes unitários e de componentes |
| Testes E2E | Playwright | Validação de fluxos no navegador |
| Qualidade | ESLint e Prettier | Análise e padronização do código |
| Hospedagem | Render | Hospedagem estática |
| CI | GitHub Actions | Verificações e build automatizado |

### Linguagens

- **TypeScript:** lógica da aplicação e componentes React.
- **HTML5:** estrutura e recursos nativos do navegador.
- **CSS3:** estilos, responsividade e animações.

JavaScript também poderá ser utilizado em arquivos de configuração e ferramentas quando necessário.

A stack acima é a referência aprovada para a v0.1. Não adicionar bibliotecas de mapas, câmera, AR ou serviços externos sem necessidade funcional e aprovação.

## Arquitetura da aplicação

A arquitetura deve ser proporcional ao tamanho do jogo: poucos módulos claros, sem sistemas genéricos ou infraestrutura desnecessária. A simulação pode ser testada sem interface e sem GPS real.

A aplicação será organizada em poucos módulos com responsabilidades claras. Evitar abstrações prematuras e estruturas vazias.

### Camera Engine

Planejado para a **v0.2**. Não faz parte do escopo funcional obrigatório da v0.1.

- Solicitar acesso à câmera somente quando o recurso for ativado.
- Priorizar a câmera traseira em dispositivos móveis.
- Exibir o vídeo ao vivo e renderizar aparições fictícias sobre ele.
- Aplicar efeitos visuais opcionais, respeitando o desempenho do dispositivo.

**Escopo inicial de AR:** sobreposição visual 2D sobre o vídeo da câmera. Rastreamento espacial avançado e frameworks nativos de realidade aumentada ficam fora do escopo planejado.

### Geolocation Engine

- Solicitar localização quando a exploração começar.
- Acompanhar a posição aproximada pela Geolocation API.
- Considerar a margem de precisão informada pelo dispositivo.
- Calcular distância e direção entre jogador e entidades.
- Tratar permissões negadas, GPS indisponível e posições desatualizadas.

### Spawn Engine

- Gerar entidades fictícias ao redor da posição aproximada do jogador.
- Atribuir identificador, coordenadas, raridade e duração.
- Manter posições geográficas estáveis durante a sessão.
- Evitar regeneração a cada renderização ou pequena atualização do GPS.
- Utilizar raio, probabilidade e limite de entidades configuráveis.

### Radar Engine

- Exibir radar circular com animação de varredura.
- Representar entidades próximas por marcadores.
- Calcular direção e distância aproximadas.
- Ajustar intensidade do sinal conforme a proximidade.
- Utilizar orientação do dispositivo quando disponível e autorizada.
- Oferecer alternativa quando os sensores não forem suportados ou confiáveis.

### Entity System

Cada definição estática de entidade deverá possuir:

- Identificador único.
- Nome e tipo.
- Raridade.
- Coordenadas geográficas aproximadas.
- Data de criação e expiração.
- Estado de descoberta.
- Referência opcional para recurso visual.

Categorias iniciais de raridade:

- Common
- Uncommon
- Rare
- Epic
- Legendary

A v0.1 utiliza as entidades como elementos da investigação e do radar. Um sistema de coleção não é requisito central da primeira versão.

### Persistence Layer

O **Dexie.js sobre IndexedDB** será utilizado para armazenar dados estruturados localmente:

- Entidades geradas e descobertas.
- Histórico de encontros.
- Progresso e estatísticas do jogador.
- Estado relevante da exploração.

O **LocalStorage** ficará restrito a pequenas preferências, como configurações de áudio e efeitos visuais.

Deverá existir exportação e importação dos dados locais para backup e restauração do progresso. A interface precisa informar que os dados do navegador podem ser perdidos quando o usuário limpa os dados do site ou remove o aplicativo.

## Experiência e identidade visual

A direção visual será a de um instrumento de investigação paranormal:

- Fundos escuros e detalhes em verde fosforescente.
- Controles e indicadores inspirados em radares.
- Tratamento de câmera com visão noturna.
- Interferências, linhas de varredura e ruído sutis.
- Animações atmosféricas, sem excesso de movimento.
- Tipografia técnica e legível.
- Controles adequados ao toque e layouts mobile-first.

Seções principais propostas:

1. **Exploração:** experiência principal e atividade próxima.
2. **Radar:** localização aproximada das entidades.
3. **Câmera:** vídeo ao vivo e aparições simuladas.
4. **Coleção:** entidades descobertas.
5. **Configurações:** permissões e preferências.

## Privacidade e segurança

- Solicitar localização e câmera de forma transparente, somente quando necessário.
- Processar localmente os quadros da câmera e os dados de localização.
- Não enviar gravações ou coordenadas do jogador para servidores.
- Evitar armazenar histórico de localização além do necessário para a experiência.
- Utilizar precisão geográfica compatível com o propósito do jogo.
- Identificar claramente todas as detecções como simulações.
- Não incentivar a entrada em propriedades privadas ou áreas restritas.
- Orientar o jogador a prestar atenção ao ambiente e nunca interagir com a tela ao atravessar ruas ou dirigir.

## Escopo da v0.1

### Incluído

- Interface responsiva e mobile-first.
- PWA instalável.
- Posicionamento GPS aproximado.
- Geração procedural de entidades geográficas.
- Radar interativo.
- Acesso à câmera traseira.
- Aparições simuladas sobre o vídeo ao vivo.
- Sinalização de proximidade.
- Coleção de entidades e histórico de encontros.
- Persistência local com IndexedDB e Dexie.js.
- Efeitos sonoros básicos.
- Exportação e importação do progresso.
- Testes automatizados e deploy de produção.

### Fora do escopo inicial

- Câmera e aparições sobre vídeo ao vivo (planejadas para v0.2).
- Coleção de entidades, raridades e progressão extensa.
- Mapas geográficos e navegação.
- Câmera e aparições sobre vídeo ao vivo (planejadas para v0.2).
- Coleção de entidades, raridades e progressão extensa.
- Mapas geográficos e navegação.
- Multiplayer e encontros compartilhados.
- Contas e autenticação.
- Banco de dados remoto ou backend da aplicação.
- Sincronização em nuvem.
- Recursos sociais e rankings globais.
- Detecção paranormal real.
- Rastreamento espacial 3D ou AR nativa avançada.
- Rastreamento de localização em segundo plano.

Essas limitações mantêm a primeira versão focada e leve. Recursos adicionais poderão ser reavaliados em versões futuras, conforme a necessidade.

## Infraestrutura e entrega contínua (CI/CD)

O fluxo de desenvolvimento e publicação utiliza o GitHub como fonte de verdade, GitHub Actions para integração contínua (CI) e Render para entrega contínua e hospedagem (CD).

### Fluxo de desenvolvimento e publicação

1. **Implementação — Gemini:** o agente codificador analisa o projeto, implementa somente o escopo aprovado, executa verificações locais, atualiza a documentação afetada e prepara um commit.
2. **Versionamento — GitHub:** o agente envia o commit diretamente para a branch principal `main`.
3. **Integração contínua — GitHub Actions:** um push na branch `main` dispara o workflow de CI, que instala as dependências, executa lint, testes automatizados e valida o build de produção.
4. **Entrega contínua — Render:** a integração nativa com GitHub detecta o push na branch `main` e inicia o processo de deploy. O Render deverá ser configurado para aguardar a aprovação dos checks de CI antes de publicar.
5. **Produção:** após a validação, o Render constrói e publica a aplicação estática. A nova versão fica disponível aos usuários por HTTPS.

GitHub Actions e Render reagem ao mesmo push, mas têm responsabilidades distintas: Actions valida a alteração; Render detecta a atualização do repositório e executa o deploy. **O GitHub Actions não precisa enviar um Deploy Hook ou uma requisição ao Render** neste modelo.

### Configuração do Render

| Configuração | Valor |
|---|---|
| Tipo de serviço | Static Site |
| Repositório | `josevitor10975/ghost-detector` |
| Branch de produção | `main` |
| Build Command | `npm ci && npm run build` |
| Publish Directory | `dist` |
| Deploy automático | Ativado para push na `main` |
| Deploy após CI | Aguardar checks de CI aprovados |

O Render executará seu próprio build para gerar os arquivos publicados em `dist/`. O build executado no GitHub Actions funciona como validação independente; portanto, o projeto poderá ser compilado mais de uma vez no fluxo.

Se a aplicação adotar roteamento client-side com React Router, deverá ser configurada uma regra de rewrite para direcionar rotas da SPA a `/index.html`.

O Render será responsável por hospedar os arquivos estáticos; não será necessário manter VPS, container ou servidor Node.js persistente para o MVP. A configuração final dos comandos deverá acompanhar os scripts e dependências realmente presentes no projeto.

Os tiles do mapa são fornecidos por um serviço externo e podem exigir conexão com a internet. A atribuição do OpenStreetMap e as políticas de uso do provedor de tiles deverão ser respeitadas.

## Critérios de aceitação

A v0.1 estará pronta para a primeira publicação quando:

- Puder ser instalado e iniciado em um navegador Android compatível.
- A localização aproximada funcionar quando autorizada, com modo simulado utilizável quando indisponível.
- Até três sinais forem gerados e mantidos estáveis durante a investigação.
- Distância e intensidade do radar reagirem à posição aproximada ou à simulação local.
- A câmera traseira exibir vídeo ao vivo.
- Aparições simuladas puderem ser renderizadas sobre o vídeo.
- Encontros puderem ser registrados e consultados na coleção.
- O progresso permanecer salvo após fechar e reabrir o aplicativo.
- Exportação e importação do progresso local funcionarem.
- Permissões negadas e recursos não suportados forem tratados adequadamente.
- A aplicação de produção estiver disponível via HTTPS.
- Testes e verificações automatizadas forem concluídos com sucesso.

## Responsabilidades de implementação

O agente codificador utilizado no projeto será o **Gemini**. Suas responsabilidades são:

- Analisar a estrutura e os padrões existentes antes de alterar o código.
- Implementar somente os requisitos e o escopo aprovados.
- Instalar e configurar dependências necessárias, justificando mudanças relevantes na stack.
- Criar e manter testes automatizados pertinentes às alterações.
- Executar localmente as verificações disponíveis, incluindo lint, testes e build.
- Corrigir falhas identificadas antes de enviar as alterações.
- Atualizar o README e outras documentações afetadas pela implementação.
- Revisar o estado final das alterações e preparar commits descritivos.
- Enviar commits diretamente para a branch principal `main`.

### Responsabilidades da automação

- **GitHub:** armazenar o código e o histórico de commits; a branch `main` é a fonte de verdade.
- **GitHub Actions (CI):** iniciar automaticamente após push na `main`, instalar dependências e executar lint, testes e build.
- **Render (CD):** detectar push na `main` pela integração com GitHub, aguardar os checks de CI configurados e publicar a aplicação após a aprovação.
- **Responsável pelo projeto:** revisar decisões de arquitetura, escopo, segurança e alterações de infraestrutura.

O agente codificador não deve considerar um push como confirmação de que a aplicação foi publicada. O resultado do CI deve ser verificado no GitHub Actions e o resultado do deploy, no Render.

As decisões de arquitetura e o escopo permanecem sujeitos à revisão do responsável pelo projeto. Decisões técnicas relevantes e desvios da proposta devem ser documentados com suas justificativas. Não ampliar o MVP nem adicionar infraestrutura sem aprovação.

---

**Princípio do projeto:** construir uma experiência mobile leve, sustentável e extensível. Priorizar o ciclo central de exploração antes de adicionar novos sistemas de gameplay.
