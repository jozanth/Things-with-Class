# Laboratório de POO

**Abra o laboratório publicado:** <https://jozanth.github.io/Things-with-Class/>

Um laboratório interativo, 100% estático e offline, para estudar orientação a objetos em Python 3. Sete estações guiadas mostram objetos, classes, `__init__`/`self`, estado de instância e de classe, aliases, coleta de lixo, encapsulamento com `property`, herança, MRO C3, dunders e exceções. Uma bancada livre permite montar experimentos com as mesmas classes curadas.

Não é preciso clonar, instalar dependências ou executar um build para usar o site publicado. Todo o comportamento acontece no navegador.

## Sumário

- [O que o laboratório oferece](#o-que-o-laboratório-oferece)
- [As sete estações e os modelos](#as-sete-estações-e-os-modelos)
- [Como usar](#como-usar)
- [Bancada livre](#bancada-livre)
- [Modelo de ações do runtime](#modelo-de-ações-do-runtime)
- [Progresso, glossário e missões](#progresso-glossário-e-missões)
- [Rodar localmente](#rodar-localmente)
- [Simular a subpasta do GitHub Pages](#simular-a-subpasta-do-github-pages)
- [Testes de cenário](#testes-de-cenário)
- [Docker e nginx](#docker-e-nginx)
- [PWA, offline e atualização](#pwa-offline-e-atualização)
- [Publicação no GitHub Pages](#publicação-no-github-pages)
- [Estrutura do projeto](#estrutura-do-projeto)
- [Modernização para Python 3](#modernização-para-python-3)
- [Créditos e adaptação](#créditos-e-adaptação)
- [Licença, privacidade e segurança](#licença-privacidade-e-segurança)

## O que o laboratório oferece

- Runtime didático determinístico em JavaScript, sem `eval`, sem interpretador Python e sem execução de texto livre.
- Classes, instâncias, heap, variáveis globais, aliases, contagem de referências, pilha de chamadas e snapshots.
- MRO calculada com C3, `super()` cooperativo e detecção de hierarquia inconsistente.
- Properties com getter/setter, name mangling e bloqueio de acesso privado externo.
- Protocolos `__str__`, `__repr__`, `__eq__`, `__lt__`, `__add__` e `__len__`.
- Exceções customizadas com `raise`, captura por classe ou superclasse, `finally` e desempilhamento.
- Coleta por marcação a partir de globais, pilha, atributos de classe e referências aninhadas.
- Mapa de código anotado, somente leitura, com destaque da linha ativa.
- Inspector, trace cronológico, filtro de eventos, seleção de estado histórico e replay determinístico.
- Missões verificáveis nas sete estações e quatro missões na bancada livre.
- Glossário pesquisável, página “Sobre”, tema claro/escuro, acessibilidade por teclado e `prefers-reduced-motion`.
- PWA offline, Docker/nginx e GitHub Pages usando os mesmos arquivos, sem build separado.

## As sete estações e os modelos

| Estação | Conceito | Modelos e exemplos |
| --- | --- | --- |
| 1 | Tudo é objeto | strings, listas, dicionários, métodos como `upper()` e `append()`, `type()` e `dir()` |
| 2 | Classe, `__init__` e `self` | `Automovel` com placa, `get_placa()` e `dirigir()` |
| 3 | Estado, aliases e coleta | `Pessoa` com `nome`, `idade`, `total`, alias, remoção e coleta |
| 4 | Encapsulamento e `property` | `Fone` com `_garantia`, `__volume`, property `volume` e `aumentar()` |
| 5 | Herança e MRO | `Veiculo`, `Carro`, `Caminhao`, `Corredor` e `Aluno(Pessoa, Corredor)` |
| 6 | Protocolos especiais | `Carro` com `__str__`, `__repr__`, `__eq__`, `__add__`; `Garagem` com `__len__` |
| 7 | Exceções | `Exception`, `SaldoInsuficienteError` e `Conta.sacar()` |

Os modelos são declarativos, com código-fonte anotado e comportamento em JavaScript. O mapa de código é apenas uma representação didática; ele não é executado.

## Como usar

1. Abra a [página publicada](https://jozanth.github.io/Things-with-Class/) ou sirva o projeto localmente.
2. Comece pela **Estação 1** ou escolha qualquer estação na página inicial.
3. Em cada estação, leia o conceito, o objetivo e as notas de Python 2; percorra o mapa de código com o mouse ou com Tab para ver as anotações.
4. Use as **Ações rápidas** ou os **Controles guiados**. Cada ação atualiza o resultado, o inspector, o mapa de código e o trace.
5. Abra o trace e selecione um evento para ver o estado daquele passo. Use **Reexecutar sequência** para provar que a mesma sequência produz o mesmo estado.
6. Conclua a missão da estação. O critério é verificado sobre o runtime real, não sobre um checkbox manual.
7. Use **Reiniciar cenário** para voltar ao estado inicial da estação; **Reiniciar progresso** apaga estações, missões e tema salvos no navegador.

O laboratório não tem editor de Python livre. Os argumentos aceitos nos formulários são literais simples: números, `True`/`False`, `None`, strings entre aspas e listas de literais; `@nome` referencia uma variável global.

## Bancada livre

A bancada usa apenas as classes curadas: `Automovel`, `Pessoa`, `Fone`, `Veiculo`, `Carro`, `Caminhao`, `Corredor`, `Aluno`, `Garagem`, `Conta` e `SaldoInsuficienteError`.

Os controles estão agrupados nos mesmos rótulos da interface:

- **Instanciar**: escolhe a classe, o nome da variável e os argumentos do `__init__`.
- **Chamar método**: escolhe uma instância e um método; `self` é passado automaticamente.
- **Ler e definir atributos**: lê ou grava um atributo, respeitando properties e visibilidade.
- **Alias, remoção e coleta**: cria uma segunda referência, remove variáveis e executa a coleta.
- **Tentar chamada**: executa um método com captura por classe/superclasse e `finally` opcional.

As quatro missões da bancada pedem: instanciar e dirigir um automóvel, provar que um alias mantém o objeto vivo, estacionar três carros em uma garagem e capturar `SaldoInsuficienteError` mantendo o saldo. O progresso delas é independente das sete estações.

## Modelo de ações do runtime

A interface envia ações declarativas e serializáveis. O conjunto permitido é fechado e documentado aqui; o runtime rejeita qualquer outro tipo de ação.

| Ação | Efeito |
| --- | --- |
| `instantiate` | cria uma instância, executa `__init__` e, se houver `target`, guarda a referência em uma variável global |
| `call` | chama um método de instância |
| `get` | lê um atributo de instância ou de classe |
| `set` | grava um atributo, acionando setter de property quando existir |
| `setClass` | grava um atributo de classe |
| `delete` | remove uma variável global ou um atributo de instância |
| `assign` | associa um valor literal ou referência a uma variável global |
| `alias` | cria uma segunda variável apontando para o mesmo objeto |
| `gc` | executa a coleta por marcação e registra o que saiu do heap |
| `tryCall` | chama um método com `catch` (lista de classes) e `finally` opcional |
| `builtin` | executa um built-in didático: `type`, `dir`, `len`, `str`, `repr`, `id` e métodos curados de string, lista e dicionário |
| `protocol` | aciona `str`, `repr`, `eq`, `lt`, `add` ou `len` sobre um valor |
| `log` | registra uma mensagem no trace sem alterar o heap |

Toda ação retorna `{ ok, result, error, events, step }`. `events` é a lista de eventos tipados com passo, mensagem, dados, linha, classe/método e pilha. Em caso de falha didática, `error` traz `kind` (`attribute`, `type`, `runtime`, `permission`, `collected` ou `mro`); uma exceção de modelo traz `kind: "exception"`, `className`, `message` e `stack`.

Snapshots incluem classes, heap, globais, referências, passo, sequência, próximo id e objetos coletados. Restaurar um snapshot e reaplicar a mesma sequência produz o mesmo snapshot. O módulo `js/engine/snapshot.js` expõe serialização, validação e comparação.

## Progresso, glossário e missões

O progresso fica em uma única chave versionada do `localStorage`: `poo-lab-v1`, com `{ completedStations, completedMissions, theme }`. Não há cookies, IndexedDB, contas ou sincronização. O botão **Reiniciar progresso** remove apenas essa chave; depois disso, o tema volta à preferência do sistema.

O glossário tem busca por termo ou definição, sem acentos obrigatórios, e cobre objetos, classes, instâncias, atributos, métodos, `self`, `__init__`, property, encapsulamento, name mangling, protegido, privado, herança, sobrescrita, `super()`, MRO, C3, dunder, protocolo, alias, referência, contagem de referências, heap, coleta, exceção, `raise`, `try`/`except`/`finally`, desempilhamento, trace, snapshot, mutável, imutável, `dir()` e `type()`.

## Rodar localmente

Não há dependências, instalação de pacotes ou etapa de build. Basta servir a raiz do repositório por HTTP — abrir `index.html` diretamente com `file://` não funciona porque o projeto usa ES modules e service worker.

Python 3 (Linux, macOS ou WSL), na raiz do repositório:

```bash
python3 -m http.server 8000
```

No Windows, se `python` estiver no PATH:

```powershell
python -m http.server 8000
```

Abra:

- aplicação: <http://localhost:8000/>
- testes: <http://localhost:8000/tests.html>
- testes com execução automática: <http://localhost:8000/tests.html?autorun=1>

Para encerrar o servidor, use `Ctrl+C`.

## Simular a subpasta do GitHub Pages

O Pages publica o projeto em `/Things-with-Class/`. Para reproduzir essa subpasta localmente sem alterar os arquivos:

```bash
rm -rf /tmp/poo-pages
mkdir -p /tmp/poo-pages/Things-with-Class
cp -r index.html tests.html 404.html .nojekyll manifest.webmanifest sw.js LICENSE README.md css js icons /tmp/poo-pages/Things-with-Class/
cd /tmp/poo-pages
python3 -m http.server 8000
```

Abra <http://localhost:8000/Things-with-Class/>. Confira as rotas com hash, o recarregamento, a página de testes, o service worker e o fallback de `404.html`. O PDF de origem não faz parte da cópia.

## Testes de cenário

`tests.html` é um harness próprio, sem framework e sem servidor de testes. Ele registra suítes, permite executar tudo, uma suíte ou um caso individual, e mostra resumo, esperado e obtido. Cada caso cria um runtime novo; os runtimes não compartilham heap, contadores nem passo.

- Executar tudo na interface e ver o resumo.
- `?autorun=1` executa a suíte inteira automaticamente e deixa o resultado em `document.documentElement.dataset.testStatus` (`passed`/`failed`) e em `window.__testResults`.
- `?demo=fail` adiciona um caso que falha de propósito para verificar o painel de detalhes.
- As suítes cobrem runtime, encapsulamento, MRO, coleta, protocolos, exceções, built-ins, modelos, sete estações, bancada, snapshots e conteúdo/créditos.

A página de testes é servida pelo mesmo `nginx` e pelo mesmo Pages; não há um runner Node ou Playwright no projeto.

## Docker e nginx

O container usa `nginx:alpine` e copia os arquivos estáticos, sem etapa de build. O `docker-compose.yml` publica a porta **8080** do host para a **80** do container.

No WSL, na raiz do repositório:

```bash
wsl docker compose up -d --build
```

Abra:

- aplicação: <http://localhost:8080/>
- testes: <http://localhost:8080/tests.html?autorun=1>
- teste de falha proposital: <http://localhost:8080/tests.html?autorun=1&demo=fail>

Verifique o resultado e encerre:

```bash
wsl docker compose ps
wsl docker compose logs --tail=50
wsl docker compose down
```

O `nginx.conf` define `try_files` com fallback para `index.html`, tipos MIME, cache curto para assets, `no-cache` para HTML, `sw.js` e manifest, cabeçalhos de segurança e bloqueio explícito de `.pdf`. O `Dockerfile` copia apenas os arquivos publicáveis; o PDF, o diretório `openspec/`, o histórico git e arquivos de desenvolvimento não entram na imagem.

Se `docker` não estiver no PATH do Windows, use sempre o prefixo `wsl docker ...` mostrado acima.

## PWA, offline e atualização

O `manifest.webmanifest` descreve o app instalável, com ícones locais e atalhos para a Estação 1, a bancada e os testes. O `sw.js` pré-cacheia o shell e todos os módulos, serve navegação com fallback para `index.html` e assets por cache-first. Não há fontes, ícones, scripts ou requisições externas.

Para testar offline:

1. Sirva o site por `http://localhost` ou HTTPS (o service worker não funciona em `file://`).
2. Abra a aplicação e aguarde o primeiro carregamento; o service worker instala o cache `poo-lab-v1`.
3. No DevTools, confirme o service worker em **Application → Service Workers** e o cache em **Cache Storage**.
4. Pare o servidor ou ative o modo offline e recarregue. A navegação deve continuar funcionando com o shell em cache.
5. Abra `tests.html` offline; os módulos e a página de testes também estão no pré-cache.

Para publicar uma alteração, incremente `CACHE_VERSION` em `sw.js` e ajuste a lista `ASSETS` se houver arquivo novo. A ativação remove caches antigos que começam com `poo-lab-`; a troca de controller recarrega a aba. O `pwa.js` mostra um aviso quando há versão nova e só envia `SKIP_WAITING` quando o usuário clica em **Recarregar**, evitando misturar HTML e assets de versões diferentes.

## Publicação no GitHub Pages

O site é publicado a partir da branch `main`, na raiz do repositório:

1. Os arquivos estáticos ficam na raiz (`index.html`, `tests.html`, `404.html`, `.nojekyll`, `manifest.webmanifest`, `sw.js`, `css/`, `js/`, `icons/`).
2. Em **Settings → Pages**, selecione **Deploy from a branch**, branch `main`, pasta `/ (root)`.
3. A URL publicada é <https://jozanth.github.io/Things-with-Class/>.
4. O `.nojekyll` impede o processamento Jekyll; o `404.html` cobre caminhos inexistentes.
5. Todos os caminhos são relativos e as rotas usam hash, para funcionar na subpasta.
6. O PDF de origem não é rastreado pelo git, não é copiado pelo Docker e não é publicado.

Depois de publicar, verifique a aplicação, `tests.html?autorun=1`, o modo offline e uma URL direta de PDF (deve retornar 404, não o arquivo).

## Estrutura do projeto

```text
index.html                 shell da aplicação e navegação
tests.html                 harness de testes no navegador
404.html                   fallback de caminhos inexistentes
.nojekyll                  desabilita Jekyll no Pages
manifest.webmanifest       metadados da PWA
sw.js                      service worker com cache versionada
README.md                  esta documentação
LICENSE                    licença MIT do código
.gitignore                 exclusões, incluindo o PDF de origem
.dockerignore              contexto enxuto para o build Docker
Dockerfile                 nginx:alpine com os arquivos estáticos
docker-compose.yml         publicação na porta 8080
nginx.conf                 fallback, MIME, cache e segurança
css/
  base.css                 tokens, tipografia, tema, reset e acessibilidade
  layout.css               shell, home, estações, bancada e testes
  components.css           botões, cartões, inspector, trace, glossário etc.
js/
  engine/
    errors.js              DidacticError, DidacticException e rótulos
    mro.js                 C3, linearização e detecção de inconsistência
    values.js              refs, clonagem, quoting, visibilidade e mangling
    runtime.js             classes, heap, ações, protocolos, GC e inspector
    snapshot.js            serialização, validação e comparação de snapshots
  labs/
    models.js              onze modelos didáticos com fonte e anotações
    stations.js            sete estações, cenários e ações rápidas
    missions.js            critérios das estações e da bancada
    scenarios.js           criação de runtimes isolados
    glossary.js            verbetes do glossário
    credits.js             créditos e notas de Python 2
    test-suites.js         suítes declarativas do harness
  ui/
    app.js                 shell, rotas e páginas
    router.js              roteador hash
    lab-view.js            estações e bancada
    controls.js            formulários guiados e validação
    inspector.js           variáveis, heap, MRO, pilha e coletados
    code-map.js            mapa de código anotado e linha ativa
    trace.js               trace, filtro, seleção e replay
    theme.js               tema claro/escuro e preferência do sistema
    progress.js            progresso versionado
    pwa.js                 registro do service worker e aviso de atualização
    storage.js             acesso à chave poo-lab-v1
    dom.js                 utilitários de DOM e escape
    test-runner.js         resumo, execução individual e detalhes de falha
icons/                     favicon SVG e ícones PNG locais
```

Não há framework, bundler, TypeScript, CDN, fontes externas, backend ou requisições de rede em tempo de execução. O único artefato “gerado” são os ícones PNG locais; a aplicação em si não tem build.

## Modernização para Python 3

Os exemplos são escritos em Python 3. As notas de legado aparecem nas estações e na página “Sobre”:

- `print` era um comando no Python 2; no Python 3 é uma função: `print("texto")`.
- `raw_input()` foi substituído por `input()`.
- A captura usava `except Erro, e:`; no Python 3 usa-se `except Erro as e:`.
- Comparações podiam usar `__cmp__`; no Python 3 o comum é `__eq__` e `__lt__`.
- Classes old-style deixaram de existir; todas as classes usam a MRO C3.
- Formatação com `%` e `format()` convive com f-strings no Python 3; os exemplos usam a forma moderna quando didática.

O laboratório não promete fidelidade total à linguagem: ele simula um subconjunto didático e explícito, suficiente para observar os conceitos das sete estações.

## Créditos e adaptação

- **Autor do conteúdo de origem:** Prof. Dr. Dilermando Piva Jr.
- **Obra:** *Python: Orientação a Objetos*.
- **Adaptação:** os exemplos foram reescritos para Python 3 e transformados em ações declarativas, estações, missões, inspector e trace. O PDF de origem **não** é distribuído, exibido para download, copiado para o repositório ou servido pelo site.
- **Aviso:** este é um projeto didático independente, sem vínculo oficial com o autor ou com a instituição de origem.

O crédito também aparece na página “Sobre” e no rodapé do site.

## Licença, privacidade e segurança

O código deste projeto é distribuído sob a [licença MIT](LICENSE). O conteúdo de origem é creditado acima e não é relicenciado nem redistribuído aqui.

- Não há backend, analytics, cookies, contas ou sincronização.
- A única persistência é `poo-lab-v1` no `localStorage` (progresso e tema).
- Não há `eval`, `Function`, execução de texto do usuário ou código Python arbitrário.
- Não há requisições de rede em tempo de execução; o service worker só busca os mesmos arquivos estáticos do site.
- O PDF de origem está no `.gitignore`, no `.dockerignore` e não é copiado pelo `Dockerfile`; uma URL direta para `.pdf` retorna 404 no nginx.
- Cabeçalhos do nginx incluem `X-Content-Type-Options`, `Referrer-Policy` e `X-Frame-Options`.
