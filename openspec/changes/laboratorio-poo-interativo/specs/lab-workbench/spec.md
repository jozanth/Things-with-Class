# Spec Delta

## Purpose

Oferecer uma bancada visual que torne visíveis o código, o estado dos objetos, as referências e os eventos de cada ação, com controles guiados e leitura acessível.

## ADDED Requirements

### Requirement: Layout de caderno de laboratório
A interface SHALL adotar a linguagem visual de um caderno de laboratório, com grade de papel, cartões de espécime, carimbos e código em fonte monoespaçada. O layout SHALL ser responsivo e SHALL usar apenas assets locais.

#### Scenario: Tema claro
- **WHEN** o laboratório é aberto no tema claro
- **THEN** os painéis, cartões e carimbos usam a linguagem de caderno de laboratório

#### Scenario: Tema escuro
- **WHEN** o tema escuro é ativado
- **THEN** a interface assume a aparência de quadro-negro sem perder legibilidade

#### Scenario: Tela estreita
- **WHEN** a viewport tem 360 px de largura
- **THEN** os painéis se empilham sem rolagem horizontal

#### Scenario: Sem assets externos
- **WHEN** a página é carregada
- **THEN** fontes, ícones e imagens vêm do próprio projeto

### Requirement: Mapa de código anotado
A interface SHALL exibir o código Python com números de linha, anotações didáticas e destaque da linha correspondente à ação atual. O código SHALL ser somente leitura e SHALL NOT ser executado pelo navegador.

#### Scenario: Destaque de linha
- **WHEN** uma ação é executada
- **THEN** a linha do método ou atributo envolvido é destacada

#### Scenario: Anotação didática
- **WHEN** o estudante passa por uma linha anotada
- **THEN** a explicação associada é exibida

#### Scenario: Código somente leitura
- **WHEN** o estudante tenta editar o código no painel
- **THEN** a edição não é permitida

#### Scenario: Evento ligado ao código
- **WHEN** um evento do trace é selecionado
- **THEN** a linha correspondente no mapa é destacada, quando existir

### Requirement: Inspector de estado
O inspector SHALL exibir variáveis globais, instâncias no heap, atributos de instância, atributos de classe, aliases, contagens de referência, MRO e pilha de chamadas. O inspector SHALL atualizar após cada ação e SHALL marcar objetos coletados.

#### Scenario: Nova instância
- **WHEN** uma instância é criada
- **THEN** um cartão de espécime aparece no heap com identificador, classe e atributos

#### Scenario: Alteração de atributo
- **WHEN** um atributo é definido
- **THEN** o cartão e a lista de atributos mostram o novo valor

#### Scenario: Alias visível
- **WHEN** duas variáveis apontam para a mesma instância
- **THEN** o inspector mostra as duas referências e a contagem de referências

#### Scenario: Objeto coletado
- **WHEN** uma instância é coletada
- **THEN** ela sai do heap ou é marcada visualmente como coletada

#### Scenario: MRO e pilha
- **WHEN** uma classe com herança é inspecionada
- **THEN** a MRO é exibida em ordem e a pilha de chamadas mostra os métodos ativos

### Requirement: Controles guiados
A bancada SHALL oferecer controles para instanciar, chamar método, ler atributo, definir atributo, remover variável, executar coleta e tentar chamada com captura. Os campos SHALL ser validados, ações inválidas SHALL ser explicadas e não SHALL existir editor de Python arbitrário.

#### Scenario: Instanciação por formulário
- **WHEN** o estudante escolhe uma classe e informa os argumentos
- **THEN** a instância é criada e o resultado é exibido

#### Scenario: Chamada com argumentos
- **WHEN** o estudante escolhe um método e informa os argumentos
- **THEN** o método é chamado e o retorno ou erro é exibido

#### Scenario: Argumento inválido
- **WHEN** um argumento obrigatório não é informado
- **THEN** o controle impede a ação e explica o que falta

#### Scenario: Reinício do cenário
- **WHEN** o estudante aciona o reinício
- **THEN** o cenário volta ao estado inicial e o trace é limpo

#### Scenario: Editor arbitrário ausente
- **WHEN** o estudante procura um campo para executar Python livre
- **THEN** a interface oferece apenas as ações guiadas

### Requirement: Trace, replay e navegação de passos
A interface SHALL registrar os eventos em ordem cronológica com tipo, mensagem e passo. O estudante SHALL poder filtrar eventos, selecionar um evento para ver o estado correspondente e reiniciar a sequência a partir do estado inicial.

#### Scenario: Registro de ações
- **WHEN** uma sequência de ações é executada
- **THEN** o trace lista os eventos na ordem em que ocorreram

#### Scenario: Estado de um evento
- **WHEN** um evento do trace é selecionado
- **THEN** o inspector mostra o estado correspondente àquele passo

#### Scenario: Replay determinístico
- **WHEN** a mesma sequência é reproduzida a partir do estado inicial
- **THEN** o trace e o estado final são equivalentes

#### Scenario: Filtro de eventos
- **WHEN** um filtro de tipo é aplicado
- **THEN** apenas os eventos daquele tipo permanecem visíveis

### Requirement: Feedback didático
A interface SHALL exibir mensagens de sucesso, aviso e erro em pt-BR. Exceções SHALL aparecer em um painel com classe e mensagem, e avisos de visibilidade SHALL explicar a convenção sem depender apenas de cor.

#### Scenario: Aviso de membro protegido
- **WHEN** um membro protegido é acessado externamente
- **THEN** um aviso textual explica que se trata de convenção

#### Scenario: Exceção exibida
- **WHEN** uma exceção não capturada ocorre
- **THEN** o painel mostra a classe, a mensagem e o passo do erro

#### Scenario: Confirmação de sucesso
- **WHEN** uma ação termina com sucesso
- **THEN** a interface confirma o resultado com texto e não apenas com cor

### Requirement: Rotas hash e navegação
O laboratório SHALL usar rotas hash para estações, bancada livre, glossário, “Sobre” e testes. Links diretos SHALL abrir a página correta, e os botões de voltar e avançar do navegador SHALL funcionar.

#### Scenario: Link direto para estação
- **WHEN** a URL aponta para uma estação específica
- **THEN** essa estação é aberta

#### Scenario: Recarregar rota
- **WHEN** a página é recarregada em uma rota hash
- **THEN** o mesmo conteúdo é exibido

#### Scenario: Navegação pelo histórico
- **WHEN** o estudante usa voltar e avançar do navegador
- **THEN** a rota e o conteúdo acompanham o histórico

### Requirement: Acessibilidade
A interface SHALL ser navegável por teclado, com foco visível, headings semânticos, rótulos ARIA, contraste adequado e respeito à preferência de movimento reduzido. Nenhuma informação SHALL depender apenas de cor.

#### Scenario: Navegação por teclado
- **WHEN** o estudante percorre a interface com Tab e Shift+Tab
- **THEN** todos os controles recebem foco em ordem lógica

#### Scenario: Foco visível
- **WHEN** um controle recebe foco
- **THEN** o indicador de foco é visível

#### Scenario: Leitor de tela
- **WHEN** um leitor de tela anuncia o inspector
- **THEN** os rótulos descrevem o objeto, os atributos e o estado

#### Scenario: Movimento reduzido
- **WHEN** o sistema prefere movimento reduzido
- **THEN** animações não essenciais são desativadas

#### Scenario: Contraste
- **WHEN** o tema claro ou escuro é usado
- **THEN** texto e controles mantêm contraste legível

### Requirement: Tema claro e escuro
A interface SHALL permitir alternar entre tema claro e escuro, SHALL persistir a escolha e SHALL respeitar a preferência do sistema quando não houver escolha salva.

#### Scenario: Alternância de tema
- **WHEN** o estudante alterna o tema
- **THEN** as cores mudam imediatamente

#### Scenario: Persistência do tema
- **WHEN** a página é recarregada
- **THEN** o tema escolhido é mantido

#### Scenario: Preferência do sistema
- **WHEN** não há escolha salva e o sistema prefere tema escuro
- **THEN** o laboratório inicia no tema escuro

### Requirement: Página de testes
A página de testes SHALL listar suítes e casos, permitir executar todos ou um caso individual, exibir resumo e mostrar esperado e obtido em falhas. Cada caso SHALL usar um runtime isolado e SHALL funcionar sem rede.

#### Scenario: Executar todos
- **WHEN** o estudante aciona “executar todos”
- **THEN** a página mostra o total de testes e quantos passaram ou falharam

#### Scenario: Detalhe de falha
- **WHEN** um teste falha
- **THEN** a página mostra o valor esperado, o valor obtido e a mensagem

#### Scenario: Teste individual
- **WHEN** um teste individual é executado
- **THEN** apenas aquele caso roda e seu resultado é exibido

#### Scenario: Testes sem rede
- **WHEN** a página de testes é aberta offline
- **THEN** os testes locais continuam disponíveis

### Requirement: Responsividade e desempenho percebido
A interface SHALL manter os controles e o inspector utilizáveis em desktop, tablet e celular, sem rolagem horizontal e sem deslocamentos bruscos de layout durante as ações.

#### Scenario: Viewport de celular
- **WHEN** a largura é 360 px
- **THEN** controles, código e inspector continuam acessíveis

#### Scenario: Viewport de desktop
- **WHEN** a largura é 1440 px
- **THEN** os painéis aproveitam o espaço sem linhas excessivamente longas

#### Scenario: Ação sem salto
- **WHEN** uma ação atualiza o inspector e o trace
- **THEN** o layout não salta nem esconde o controle acionado
