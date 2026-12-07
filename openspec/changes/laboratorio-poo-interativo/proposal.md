# Proposal

## Why

O material “Python: Orientação a Objetos”, do Prof. Dr. Dilermando Piva Jr., concentra os fundamentos de POO em slides estáticos, com vários exemplos em Python 2. O estudante vê o conceito, mas não consegue manipular o estado dos objetos, acompanhar referências, visualizar a MRO, provocar exceções ou entender quando um objeto se torna elegível para coleta. Falta uma prática guiada, imediata e offline que transforme os slides em experimentos observáveis, sem instalar Python, criar conta ou depender de backend.

## What Changes

- Criar um laboratório web 100% estático e em pt-BR, com sete estações guiadas e uma bancada livre.
- Implementar um runtime didático determinístico em JavaScript que simula classes, instâncias, atributos de instância e de classe, properties, herança/MRO, dunders, exceções, referências e garbage collection. O código Python exibido é um mapa anotado, não um interpretador.
- Expor inspector de objetos, mapa de código, trace de eventos, controles guiados, missões, progresso, glossário e testes de cenário executados em runtimes isolados.
- Modernizar os exemplos do PDF para Python 3 e registrar, em notas curtas, as diferenças legadas do Python 2.
- Entregar como PWA offline-first, com manifest e service worker, publicável no GitHub Pages a partir de `main`/raiz e servível pelos mesmos arquivos via Docker e nginx.
- Não publicar o PDF. Citar autor e obra no README e na seção “Sobre”, mantendo o PDF e o `Zone.Identifier` fora do repositório público.

## Capabilities

### New Capabilities

- `object-runtime`: modelo determinístico e serializável de classes, instâncias, atributos, properties, herança/MRO, dunders, exceções, referências, snapshots e garbage collection.
- `guided-oop-labs`: sete estações conceituais e bancada livre, com conteúdo adaptado, missões, progresso, glossário e testes de cenário.
- `lab-workbench`: superfície interativa de caderno de laboratório, com mapa de código, inspector de estado, trace, controles, temas e acessibilidade.
- `offline-static-delivery`: entrega estática sem build e sem rede em runtime, PWA offline, GitHub Pages, Docker/nginx, higiene do repositório e créditos.

### Modified Capabilities

- Nenhuma. O projeto não possui specs existentes.

## Impact

- Novos arquivos na raiz: `index.html`, `tests.html`, `manifest.webmanifest`, `sw.js`, `404.html`, `.nojekyll`, `README.md`, `LICENSE` e `.gitignore`.
- Novos diretórios: `css/`, `js/engine/`, `js/labs/`, `js/ui/` e, se necessário, `assets/`.
- Infraestrutura: `Dockerfile`, `docker-compose.yml` e `nginx.conf`.
- Sem framework, sem build, sem backend, sem CDN, sem fontes externas e sem requisições de rede em runtime.
- O PDF não será copiado, convertido ou disponibilizado; o conteúdo será adaptado e creditado.
- Publicação em `https://jozanth.github.io/Things-with-Class/` e execução local via Docker.
- Riscos principais: fidelidade didática do simulador, definição do escopo das sete estações, cache do service worker sob subpasta e acessibilidade do inspector.
