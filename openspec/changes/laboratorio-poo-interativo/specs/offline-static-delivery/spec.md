# Spec Delta

## Purpose

Entregar o laboratório como aplicação estática, offline-first e reproduzível, acessível por link direto no GitHub Pages e pelos mesmos arquivos em Docker/nginx.

## ADDED Requirements

### Requirement: Aplicação estática sem build
O laboratório SHALL ser uma aplicação de arquivos estáticos, aberta a partir de `index.html`, com HTML, CSS e JavaScript puros. Não SHALL exigir framework, etapa de build, backend ou instalação. Os caminhos SHALL ser relativos e as rotas SHALL usar hash para funcionar na raiz e em subpasta.

#### Scenario: Abertura no GitHub Pages
- **WHEN** a URL publicada é aberta
- **THEN** o laboratório carrega sem etapa de build

#### Scenario: Abertura em subpasta
- **WHEN** os arquivos são servidos em `/Things-with-Class/`
- **THEN** CSS, JavaScript, imagens e rotas continuam funcionando

#### Scenario: Rota direta
- **WHEN** uma rota hash de estação é aberta diretamente
- **THEN** a estação correta é exibida

#### Scenario: Sem backend
- **WHEN** o laboratório é usado
- **THEN** nenhuma chamada a servidor de aplicação é necessária

### Requirement: Sem rede em runtime e privacidade
O laboratório MUST NOT usar CDN, fontes externas, analytics, cookies de rastreamento ou requisições de rede em runtime. Todos os assets SHALL ser locais, e os dados de progresso e tema SHALL ficar apenas no armazenamento local do navegador.

#### Scenario: Nenhuma requisição externa
- **WHEN** a página é carregada e usada
- **THEN** o painel de rede não mostra requisições para domínios externos

#### Scenario: Funcionamento offline
- **WHEN** a conexão é desligada depois do primeiro carregamento
- **THEN** o laboratório continua abrindo e funcionando

#### Scenario: Dados locais
- **WHEN** o progresso ou o tema é alterado
- **THEN** apenas o armazenamento local do navegador é usado

### Requirement: PWA offline-first
O laboratório SHALL fornecer manifest e service worker, pré-cachear o shell e os assets necessários e continuar disponível após o primeiro carregamento. O escopo do service worker SHALL corresponder à subpasta publicada, e uma atualização SHALL substituir a versão anterior sem misturar arquivos de versões diferentes.

#### Scenario: Primeiro carregamento online
- **WHEN** o laboratório é aberto com rede pela primeira vez
- **THEN** o service worker instala e pré-cacheia os assets

#### Scenario: Recarregamento offline
- **WHEN** o laboratório é recarregado sem rede
- **THEN** a aplicação abre a partir do cache

#### Scenario: Escopo em subpasta
- **WHEN** o site é servido em `/Things-with-Class/`
- **THEN** o service worker controla apenas esse escopo

#### Scenario: Atualização
- **WHEN** uma nova versão é publicada
- **THEN** o navegador recebe os novos assets e não mistura versões antigas

### Requirement: Publicação no GitHub Pages
O laboratório SHALL ser publicável no GitHub Pages a partir do branch `main` e da raiz do repositório, com `.nojekyll` e fallback `404.html`. A URL publicada SHALL ser `https://jozanth.github.io/Things-with-Class/`.

#### Scenario: Deploy a partir de main
- **WHEN** a versão final é enviada para `main`
- **THEN** o GitHub Pages publica o conteúdo da raiz

#### Scenario: URL publicada
- **WHEN** a URL do Pages é aberta
- **THEN** o laboratório carrega com os estilos e scripts corretos

#### Scenario: Fallback de rota
- **WHEN** uma rota hash ou um caminho desconhecido é acessado
- **THEN** o fallback entrega a aplicação sem erro de 404 visível ao estudante

#### Scenario: PDF ausente no site
- **WHEN** uma URL do PDF é tentada no site publicado
- **THEN** o arquivo não é servido

### Requirement: Docker e nginx
O projeto SHALL incluir `Dockerfile`, `docker-compose.yml` e `nginx.conf` para servir os mesmos arquivos estáticos do Pages. O container SHALL entregar a aplicação, os assets e o fallback de rotas sem etapa de build.

#### Scenario: Subida com Compose
- **WHEN** `docker compose up` é executado
- **THEN** a aplicação responde na porta publicada e documentada no README

#### Scenario: Assets no container
- **WHEN** a aplicação é aberta pelo container
- **THEN** CSS, JavaScript, manifest e service worker carregam com os tipos corretos

#### Scenario: Fallback no nginx
- **WHEN** uma rota desconhecida é acessada no container
- **THEN** o nginx entrega a aplicação em vez de uma página de erro

#### Scenario: Paridade com Pages
- **WHEN** a mesma versão é aberta no Pages e no container
- **THEN** o conteúdo e as rotas se comportam de forma equivalente

### Requirement: Repositório sem o PDF
O repositório SHALL excluir `POO_material.pdf` e `POO_material.pdf:Zone.Identifier` por meio de `.gitignore`. O PDF não SHALL ser copiado, convertido, publicado ou incluído em artefatos do site.

#### Scenario: PDF fora do controle de versão
- **WHEN** `git status` é executado na raiz
- **THEN** o PDF e o `Zone.Identifier` não aparecem como arquivos rastreáveis

#### Scenario: PDF fora do site
- **WHEN** o site publicado ou o container é inspecionado
- **THEN** não há cópia do PDF entre os arquivos servidos

### Requirement: README, créditos e licença
O README SHALL abrir com um link direto para o laboratório e SHALL explicar que não é necessário clonar, baixar ou instalar nada. O README e a seção “Sobre” SHALL creditar o Prof. Dr. Dilermando Piva Jr. e a obra “Python: Orientação a Objetos”, explicar que o conteúdo foi adaptado e informar a licença do código com crédito ao conteúdo.

#### Scenario: Link direto no README
- **WHEN** o README é aberto
- **THEN** o primeiro link leva à aplicação publicada

#### Scenario: Crédito ao autor
- **WHEN** o README ou a seção “Sobre” é lido
- **THEN** o autor, o título do material e a natureza da adaptação são citados

#### Scenario: Licença
- **WHEN** a licença é consultada
- **THEN** o código é oferecido sob MIT e o conteúdo mantém o crédito ao autor

#### Scenario: Sem download do PDF
- **WHEN** o README é lido
- **THEN** não há link para baixar o PDF original

### Requirement: Verificação local e publicada
O projeto SHALL oferecer `tests.html` e SHALL funcionar tanto no GitHub Pages quanto no container. A verificação SHALL cobrir abertura da aplicação, execução dos testes, navegação por estações, funcionamento offline e ausência de erros no console.

#### Scenario: Testes no Pages
- **WHEN** `tests.html` é aberto na URL publicada
- **THEN** os testes executam e exibem o resultado

#### Scenario: Testes no container
- **WHEN** `tests.html` é aberto no container
- **THEN** os testes executam com o mesmo resultado

#### Scenario: Navegação completa
- **WHEN** as sete estações e a bancada livre são percorridas
- **THEN** nenhuma rota quebra e nenhum erro de console aparece

#### Scenario: Offline
- **WHEN** a aplicação é recarregada sem rede depois do primeiro acesso
- **THEN** ela continua funcional

### Requirement: Compatibilidade com navegadores modernos
O laboratório SHALL funcionar nas versões atuais de Chrome, Edge, Firefox e Safari, incluindo uso em viewport de celular. Recursos que exijam HTTPS, como service worker, SHALL ser tratados sem impedir o uso da aplicação quando indisponíveis.

#### Scenario: Navegador moderno
- **WHEN** o laboratório é aberto em um navegador moderno compatível
- **THEN** a aplicação carrega e as interações funcionam

#### Scenario: Sem service worker
- **WHEN** o service worker não está disponível
- **THEN** a aplicação continua utilizável, ainda que sem cache offline

#### Scenario: Celular
- **WHEN** o laboratório é aberto em um celular
- **THEN** a navegação e os controles permanecem utilizáveis
