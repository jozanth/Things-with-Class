# Design

## Context

O repositório é greenfield: contém o PDF de origem e a raiz OpenSpec, sem aplicação, specs existentes ou histórico de implementação. Ver `proposal.md` para a motivação.

Restrições que moldam a solução:

- aplicação 100% estática, sem framework, build, backend, CDN ou fontes externas;
- publicação no GitHub Pages em subpasta (`/Things-with-Class/`) e execução dos mesmos arquivos via Docker/nginx;
- funcionamento offline após o primeiro carregamento;
- interface e conteúdo em pt-BR, com acessibilidade de teclado e leitor de tela;
- o PDF não pode ser publicado; o conteúdo deve ser adaptado e creditado;
- o código Python exibido é material didático, não entrada executável;
- testes precisam rodar no navegador, inclusive no Pages e no container.

## Goals / Non-Goals

**Goals:**

- Simular de forma determinística os conceitos das sete estações: objetos, classes, `__init__`/`self`, estado de instância e classe, aliases, GC, encapsulamento/property, herança/MRO, dunders e exceções.
- Permitir que o estudante manipule objetos por ações guiadas e observe código, estado, referências, pilha e eventos.
- Oferecer missões verificáveis, progresso local, glossário e testes de cenário.
- Entregar PWA offline, Pages e Docker com paridade de comportamento.
- Manter o PDF fora do repositório e do site, com crédito ao autor.

**Non-Goals:**

- Interpretar Python arbitrário, imports, arquivos, loops, generators, decorators além de `property`, metaclasses ou classes definidas pelo usuário na interface.
- Oferecer editor de código livre, terminal, backend, contas, sincronização em nuvem ou analytics.
- Publicar o PDF, seus renders ou trechos extensos protegidos.
- Usar framework de UI, bundler, TypeScript ou etapa de compilação.
- Suportar navegadores antigos ou internacionalização além de pt-BR.

## Decisions

### 1. Runtime determinístico orientado a ações

O motor será um modelo de objetos em JavaScript, não um interpretador Python. A interface envia ações declarativas e serializáveis:

- `instantiate`, `call`, `get`, `set`, `setClass`, `delete`, `gc`, `tryCall`, `builtin`, `assign`, `alias`, `log`.

Cada ação produz `{ ok, result, error, events }`. O estado inclui classes, heap, variáveis globais, pilha de chamadas, contadores de referência e passo. A mesma sequência de ações, a partir do mesmo estado, produz o mesmo resultado.

Alternativas descartadas: Pyodide/Brython (pesados, dependem de download/WASM e executam código arbitrário), parser/interpretador Python próprio (escopo e risco muito maiores), traces pré-gravados (não permitem experimentação real).

### 2. Modelos didáticos declarativos

As classes didáticas ficam em `js/labs/models.js`, com metadados (nome, bases, docstring, atributos de classe, métodos, properties, código-fonte e linhas). Os métodos são funções JavaScript que operam sobre o runtime; o painel de código é apenas uma representação anotada, ligada por metadados de linha.

As estações e missões ficam em `js/labs/stations.js`, descrevendo objetivo, cenário inicial, ações disponíveis, critério de conclusão e conteúdo. O mesmo modelo alimenta a estação, a bancada livre e os testes.

Alternativa descartada: definições apenas em JSON. JSON não expressa o comportamento dos métodos; duplicar código e comportamento criaria divergência entre o mapa e o runtime.

### 3. Snapshots, replay e isolamento

O runtime produz snapshots serializáveis com classes, heap, globais, referências, pilha e passo. A navegação do trace pode restaurar um snapshot e reaplicar ações até o passo escolhido. Cada estação, missão e teste cria um runtime novo; nenhum estado é compartilhado entre execuções.

Alternativa descartada: pilha de undo manual. Replay a partir de snapshot é mais simples de testar, reproduz e explica melhor o determinismo.

### 4. MRO no estilo C3

A resolução de métodos usará linearização C3, com detecção de hierarquia inconsistente. `super()` começa a busca imediatamente após a classe que define o método em execução.

Alternativa descartada: busca depth-first da esquerda para a direita. Ela produz resultados incorretos em diamantes e não ensina a MRO real do Python.

### 5. Coleta com marcação e contagem de referências

A coleta parte de globais, pilha, atributos de classe e referências aninhadas, marca o que é alcançável e remove o restante do heap. A contagem de referências é mantida para o inspector; ciclos inalcançáveis são coletados pela marcação.

Alternativa descartada: apenas contagem de referências. Ciclos ficariam vivos e o exemplo de GC ficaria incorreto.

### 6. UI sem framework

A interface usará ES modules, um store central pequeno, funções de renderização e delegação de eventos. O roteamento será por hash (`#/estacao/3`, `#/bancada`, `#/testes`, `#/sobre`). O visual usará CSS custom properties, grade de papel em gradientes CSS e pilha de fontes locais; nenhum asset externo.

Alternativas descartadas: React/Vue (build, dependências e peso desnecessários), Web Components (mais boilerplate para o mesmo resultado).

### 7. Inspector e trace derivados do runtime

O runtime emite eventos tipados com passo, mensagem, dados e linha. A UI renderiza cartões de instância, atributos, aliases, MRO, pilha e eventos a partir dos snapshots e do log. Selecionar um evento restaura o estado correspondente; o código destaca a linha associada.

Alternativa descartada: o runtime manipular o DOM diretamente. Isso acoplaria motor e interface e impediria testar o estado sem navegador.

### 8. Progresso local versionado

Progresso e tema serão gravados em `localStorage` sob uma chave versionada, com `{ completedStations, completedMissions, theme }`. O botão de reinício limpa apenas essa chave. Não haverá cookies, IndexedDB ou sincronização.

Alternativa descartada: IndexedDB (complexidade desnecessária para poucos dados) e cookies (enviados ao servidor sem necessidade).

### 9. PWA com cache versionado

O `manifest.webmanifest` descreverá o app. O `sw.js` pré-cacheará o shell e os assets estáticos em uma cache versionada, servirá assets por cache-first e navegação com fallback para `index.html`. O escopo será relativo à subpasta publicada. A ativação de uma versão nova removerá caches antigos; sem `skipWaiting` automático, para não misturar HTML e assets de versões diferentes em abas abertas.

Alternativa descartada: Workbox (dependência e build) e ausência de service worker (quebra o requisito offline).

### 10. Pages e Docker com os mesmos arquivos

O site usará caminhos relativos, rotas hash, `.nojekyll` e `404.html`. O container usará `nginx:alpine`, copiará os arquivos estáticos e aplicará `try_files $uri $uri/ /index.html`. O Compose publicará a porta 8080 do host para a 80 do container. Não haverá build separado para Pages e Docker.

Alternativa descartada: gerar artefatos diferentes para cada destino; isso criaria divergência difícil de detectar.

### 11. Testes no navegador

`tests.html` terá um harness próprio, com casos declarativos, runtime isolado por caso e asserções sobre snapshots, eventos e erros. A página exibirá resumo, esperado e obtido. Os testes rodam no Pages, no container e localmente, sem framework ou servidor de testes.

Alternativa descartada: runner Node com Playwright. O projeto não tem build e a verificação precisa funcionar no ambiente publicado; o harness no navegador cobre o comportamento observável.

### 12. Visual e acessibilidade

A direção visual será caderno de laboratório: papel quadriculado, cartões de espécime, carimbos de conclusão, tipografia monoespaçada no código e tema escuro de quadro-negro. A implementação usará HTML semântico, headings hierárquicos, foco visível, rótulos ARIA, regiões `aria-live` para o trace, contraste adequado e respeito a `prefers-reduced-motion`. O inspector usará divulgação progressiva para não sobrecarregar telas pequenas.

Alternativa descartada: fontes e ícones externos. Violariam o requisito de operação offline e de ausência de CDN.

### 13. Conteúdo e fidelidade ao PDF

Os exemplos serão reescritos para Python 3 e organizados assim:

| Estação | Conceito | Modelos e exemplos |
| --- | --- | --- |
| 1 | Tudo é objeto | strings, listas, dicionários, `type()`, `dir()` |
| 2 | Classe, `__init__`, `self` | `Automovel` com placa, `get_placa()`, `dirigir()` |
| 3 | Estado, aliases, GC | `Pessoa` com `nome`, `idade`, `total`, alias, `del`, coleta |
| 4 | Encapsulamento, property | `Fone` com `_garantia`, `__volume`, property `volume` |
| 5 | Herança e MRO | `Veiculo`, `Carro`, `Caminhao`, `Corredor`, `Aluno` |
| 6 | Dunders | `Carro` com `__str__`, `__repr__`, `__eq__`, `__add__`; `Garagem` com `__len__` |
| 7 | Exceções | `Exception`, `SaldoInsuficienteError`, `Conta` com `sacar()` |

As notas de legado explicarão `print` como comando, `raw_input`, `__cmp__`/`cmp` e a sintaxe antiga de `except`. A seção “Sobre” e o README creditarão o Prof. Dr. Dilermando Piva Jr. e a obra “Python: Orientação a Objetos”.

### 14. Estrutura de arquivos

```text
index.html
tests.html
404.html
.nojekyll
manifest.webmanifest
sw.js
README.md
LICENSE
.gitignore
css/
  base.css
  layout.css
  components.css
js/
  engine/runtime.js
  engine/mro.js
  engine/snapshot.js
  labs/models.js
  labs/stations.js
  labs/missions.js
  ui/app.js
  ui/router.js
  ui/inspector.js
  ui/code-map.js
  ui/trace.js
  ui/controls.js
  ui/theme.js
  ui/test-runner.js
Dockerfile
docker-compose.yml
nginx.conf
```

A estrutura pode ganhar arquivos auxiliares, mas não deve introduzir build, dependências externas ou backend.

### 15. Segurança e privacidade

Não haverá `eval`, `Function`, execução de texto do usuário, requisições de rede, analytics ou segredos. O conteúdo do PDF não será copiado para o site. O armazenamento local guardará apenas progresso e tema.

## Risks / Trade-offs

- **Simulador divergir do Python real** → manter o escopo didático explícito, cobrir os exemplos das estações com testes e evitar prometer fidelidade total da linguagem.
- **Complexidade de MRO e GC** → testar diamantes, `super()` encadeado, ciclos e aliases; manter o algoritmo isolado do restante do runtime.
- **Service worker servir versão misturada** → cache versionada, ativação sem mistura e remoção de caches antigos; testar atualização e recarregamento offline.
- **Rotas quebrarem na subpasta do Pages** → caminhos relativos, rotas hash, `.nojekyll`, `404.html` e teste servindo em `/Things-with-Class/`.
- **Inspector denso e pouco acessível** → divulgação progressiva, teclado, rótulos ARIA e revisão manual com viewport estreita.
- **Escopo de conteúdo crescer** → congelar as sete estações e os modelos da tabela; a bancada livre usa apenas classes curadas.
- **Lista de assets do service worker ficar desatualizada** → manter a lista explícita, revisar ao adicionar arquivos e validar o modo offline antes de publicar.
- **Docker indisponível no PATH do Windows** → usar `wsl docker` e documentar o comando no README.
- **Testes não automatizados em CI** → executar `tests.html` manualmente no Pages e no container; a página é a fonte de verificação comportamental.

## Migration Plan

1. Criar o scaffold estático e os estilos base.
2. Implementar runtime, MRO, snapshots, GC e modelos didáticos.
3. Implementar estações, missões, bancada livre, inspector, código e trace.
4. Adicionar testes de cenário e progresso local.
5. Adicionar manifest, service worker, `404.html`, `.nojekyll`.
6. Adicionar Docker, nginx, README, licença e `.gitignore`.
7. Validar localmente, no container e em subpasta simulando o Pages.
8. Publicar em `main`, habilitar Pages em `main`/raiz e verificar a URL.

Rollback: reverter o commit de publicação; o Pages republica a versão anterior. Não há dados de servidor para migrar. Se o esquema do `localStorage` mudar, usar uma nova chave versionada e ignorar a antiga.

## Open Questions

Nenhuma pendência que altere specs, abordagem ou tarefas. Ficam assumidos: licença MIT para o código, crédito ao conteúdo, porta 8080 no Compose e repositório `jozanth/Things-with-Class`.
