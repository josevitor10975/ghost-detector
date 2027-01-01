# Ghost Detector

> Explore o desconhecido. Descubra o que se esconde ao seu redor.

**Ghost Detector** é uma experiência mobile-first de exploração paranormal fictícia, inspirada em jogos baseados em localização como Pokémon GO. O aplicativo utiliza a localização aproximada do jogador, um radar simulado e sobreposições visuais na câmera para criar encontros com entidades sobrenaturais geradas proceduralmente.

> **Aviso:** todas as entidades, aparições, leituras e detecções paranormais são simuladas. O projeto é uma experiência de entretenimento; não detecta fantasmas ou atividade paranormal real.

## Status do projeto

- **Versão do brief:** 0.1.0
- **Etapa:** concepção e especificação inicial do MVP
- **Plataforma-alvo:** navegadores Android e Progressive Web App (PWA)
- **Repositório:** https://github.com/josevitor10975/ghost-detector

**Documentação técnica:** [Especificação do MVP](docs/MVP_SPECIFICATION.md) · [Estrutura do projeto e pipeline de entidades](docs/PROJECT_STRUCTURE.md)

## Visão do produto

O mundo real será o cenário de exploração. Entidades fictícias serão distribuídas proceduralmente em posições geográficas aproximadas ao redor do jogador.

O ciclo principal de jogo:

1. O jogador inicia uma exploração e concede permissão de localização.
2. O aplicativo acompanha sua posição aproximada.
3. O sistema gera entidades fictícias em pontos geográficos próximos.
4. O radar indica a direção e a distância aproximadas das entidades.
5. Os sinais visuais e sonoros mudam conforme o jogador se aproxima.
6. O jogador abre a câmera para visualizar uma aparição simulada sobre a imagem ao vivo.
7. O encontro é registrado e a entidade pode ser adicionada à coleção.

A primeira versão será **single-player e local-first**. Não haverá contas, multiplayer, banco de dados remoto ou sincronização em nuvem no MVP.

## Stack tecnológica proposta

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
| Gráficos | Canvas API e CSS | Radar, aparições e efeitos visuais |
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

A stack é uma proposta inicial e deve servir como referência para a implementação. Mudanças relevantes precisam ser justificadas e documentadas antes de serem adotadas.

## Arquitetura da aplicação

A aplicação será organizada em módulos com responsabilidades bem definidas.

### Camera Engine

- Solicitar acesso à câmera somente quando o recurso for ativado.
- Priorizar a câmera traseira em dispositivos móveis.
- Exibir o vídeo ao vivo.
- Renderizar aparições fictícias sobre o vídeo.
- Aplicar efeitos opcionais de visão noturna, ruído e interferência.

**Escopo inicial de AR:** sobreposição visual 2D sobre o vídeo da câmera. Rastreamento espacial avançado e frameworks nativos de realidade aumentada ficam fora do MVP.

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

### Entity e Collection System

Cada entidade deverá possuir:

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

O jogador poderá registrar encontros e consultar as entidades descobertas em sua coleção.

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

## Escopo do MVP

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

O MVP estará pronto para a primeira publicação quando:

- Puder ser instalado e iniciado em um navegador Android compatível.
- Permissões e posicionamento aproximado funcionarem corretamente.
- Entidades próximas forem geradas em posições geográficas estáveis.
- Distância e direção do radar reagirem ao movimento quando os sensores necessários estiverem disponíveis.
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
