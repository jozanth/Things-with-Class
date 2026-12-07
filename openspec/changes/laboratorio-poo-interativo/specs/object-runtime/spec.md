# Spec Delta

## Purpose

Fornecer um modelo determinístico e inspecionável de orientação a objetos para que o laboratório simule estado, chamadas, herança, protocolos e exceções sem executar Python arbitrário.

## ADDED Requirements

### Requirement: Simulação por ações declarativas
O runtime SHALL aplicar uma sequência de ações declarativas e serializáveis e SHALL produzir, para cada ação, status, resultado e eventos observáveis. A mesma sequência, a partir do mesmo estado inicial, SHALL produzir o mesmo estado final.

#### Scenario: Duas execuções equivalentes
- **WHEN** duas execuções recebem o mesmo estado inicial e a mesma sequência de ações
- **THEN** os snapshots finais são equivalentes

#### Scenario: Resposta de uma ação
- **WHEN** uma ação é aplicada
- **THEN** a resposta informa sucesso ou falha, o valor produzido e os eventos gerados

### Requirement: Identidade, aliases e referências
O runtime SHALL atribuir identidade estável a cada instância e SHALL diferenciar identidade de igualdade. Atribuir um objeto a outra variável SHALL criar um alias para a mesma instância, não uma cópia, e o runtime SHALL expor a contagem de referências.

#### Scenario: Criação de alias
- **WHEN** uma variável recebe o valor de outra que aponta para uma instância
- **THEN** as duas variáveis exibem o mesmo identificador e a contagem de referências aumenta

#### Scenario: Igualdade sem identidade
- **WHEN** duas instâncias têm os mesmos atributos, mas identificadores diferentes
- **THEN** a igualdade pode ser verdadeira enquanto a identidade é falsa

### Requirement: Atributos de instância e de classe
O runtime SHALL manter atributos de instância separados por objeto e atributos de classe compartilhados. Um atributo de instância com o mesmo nome de um atributo de classe SHALL sombrear o valor da classe apenas naquele objeto.

#### Scenario: Atributo de classe compartilhado
- **WHEN** um atributo de classe é lido por duas instâncias
- **THEN** ambas exibem o mesmo valor compartilhado

#### Scenario: Sombreamento por instância
- **WHEN** uma instância define um atributo com o mesmo nome de um atributo de classe
- **THEN** apenas essa instância passa a exibir o novo valor

### Requirement: Visibilidade de atributos e métodos
O runtime SHALL aplicar a convenção de nome privado com dois underscores à esquerda, incluindo name mangling, e SHALL tratar um underscore à esquerda como proteção por convenção. Acesso externo a um membro privado SHALL falhar com mensagem explicativa; acesso a um membro protegido SHALL emitir aviso sem bloquear.

#### Scenario: Acesso externo a membro privado
- **WHEN** um membro privado é acessado de fora da classe
- **THEN** o acesso é negado e um evento explica que ele é privado

#### Scenario: Acesso externo a membro protegido
- **WHEN** um membro protegido é acessado de fora da classe
- **THEN** o acesso é permitido e um aviso didático é registrado

#### Scenario: Acesso interno a membro privado
- **WHEN** um membro é acessado por um método da própria classe
- **THEN** o acesso ao membro privado é permitido

### Requirement: Properties com validação
O runtime SHALL resolver properties antes de atributos comuns, executando o getter na leitura e o setter na escrita. O setter SHALL poder transformar ou rejeitar o valor antes de armazená-lo.

#### Scenario: Leitura de property
- **WHEN** uma property é lida
- **THEN** o getter é executado e seu retorno é exibido

#### Scenario: Escrita com ajuste
- **WHEN** uma property é escrita com valor fora do intervalo permitido
- **THEN** o setter ajusta o valor antes de armazenar

#### Scenario: Property sem setter
- **WHEN** uma property sem setter é escrita
- **THEN** a escrita falha com mensagem explicativa

### Requirement: Herança e ordem de resolução de métodos
O runtime SHALL suportar herança simples e múltipla, calcular uma MRO consistente no estilo C3 e resolver métodos e atributos de classe seguindo essa ordem. `super()` SHALL iniciar a busca imediatamente após a classe que define o método em execução.

#### Scenario: Sobrescrita de método
- **WHEN** uma subclasse sobrescreve um método
- **THEN** a chamada usa a implementação da subclasse

#### Scenario: Método herdado
- **WHEN** uma subclasse não sobrescreve um método
- **THEN** a chamada usa a implementação herdada

#### Scenario: Herança múltipla
- **WHEN** uma classe usa herança múltipla
- **THEN** a MRO exibida é consistente e `super()` avança para a próxima classe dessa ordem

### Requirement: Protocolos especiais
O runtime SHALL acionar métodos especiais para representação, comparação, ordenação, soma e tamanho. Cada acionamento SHALL ser registrado como evento de protocolo, e a ausência do método SHALL produzir erro claro.

#### Scenario: Representação em texto
- **WHEN** um objeto com `__str__` é exibido como texto
- **THEN** o resultado do `__str__` é usado

#### Scenario: Comparação de igualdade
- **WHEN** dois objetos com `__eq__` são comparados
- **THEN** o resultado do `__eq__` determina a igualdade

#### Scenario: Soma de objetos
- **WHEN** dois objetos com `__add__` são somados
- **THEN** o resultado do `__add__` é retornado

#### Scenario: Tamanho de objeto
- **WHEN** um objeto com `__len__` é passado a `len()`
- **THEN** o resultado do `__len__` é retornado

### Requirement: Exceções e desempilhamento
O runtime SHALL permitir levantar exceções customizadas que herdam de `Exception`, capturar por classe ou superclasse, executar `finally` e registrar o desempilhamento da pilha de chamadas. Uma exceção não capturada SHALL encerrar a ação em estado de erro observável.

#### Scenario: Exceção dentro de método
- **WHEN** uma exceção é levantada dentro de um método
- **THEN** o log mostra o desempilhamento daquele método e dos chamadores

#### Scenario: Captura por superclasse
- **WHEN** um `except` captura uma superclasse da exceção
- **THEN** a exceção é tratada e o fluxo continua

#### Scenario: Bloco finally
- **WHEN** existe um bloco `finally`
- **THEN** ele é executado tanto no sucesso quanto na exceção

#### Scenario: Exceção não capturada
- **WHEN** nenhum `except` captura a exceção
- **THEN** a ação termina com erro e a interface pode exibir a exceção

### Requirement: Snapshots, replay e isolamento
O runtime SHALL produzir snapshots que incluam classes, heap, variáveis globais, referências, pilha de chamadas e passo atual. Reaplicar uma sequência de ações a partir de um snapshot SHALL reproduzir o mesmo estado, e cada execução de teste SHALL usar um runtime isolado.

#### Scenario: Replay a partir de snapshot
- **WHEN** um snapshot é restaurado e a mesma sequência de ações é reaplicada
- **THEN** o novo snapshot é equivalente ao original

#### Scenario: Testes isolados
- **WHEN** dois testes executam em paralelo
- **THEN** as alterações de um não aparecem no estado do outro

#### Scenario: Descarte de runtime de teste
- **WHEN** um teste termina
- **THEN** seu runtime pode ser descartado sem afetar os demais

### Requirement: Coleta de objetos inalcançáveis
O runtime SHALL identificar instâncias inalcançáveis a partir de variáveis, pilha, atributos de classe e referências aninhadas, e SHALL coletá-las. Aliases mantêm o objeto vivo, ciclos inalcançáveis são coletados e a coleta SHALL ser registrada no log.

#### Scenario: Remoção da última referência
- **WHEN** a última referência a uma instância é removida
- **THEN** a próxima coleta remove a instância do heap

#### Scenario: Alias mantém o objeto vivo
- **WHEN** uma instância ainda tem um alias
- **THEN** ela não é coletada

#### Scenario: Ciclo inalcançável
- **WHEN** um ciclo de objetos fica sem referências externas
- **THEN** o ciclo é coletado

#### Scenario: Acesso a instância coletada
- **WHEN** uma instância já coletada é acessada
- **THEN** o acesso falha com mensagem explicativa

### Requirement: Built-ins didáticos
O runtime SHALL oferecer um conjunto curado de built-ins e métodos usados pelas estações, incluindo `type`, `dir`, `len`, métodos de string, lista e dicionário. O runtime MUST NOT executar código Python arbitrário, usar `eval` ou fazer requisições de rede.

#### Scenario: Método de string
- **WHEN** `upper()` é chamado em uma string
- **THEN** uma nova string em maiúsculas é retornada e o evento é registrado

#### Scenario: Mutação de lista
- **WHEN** `append()` é chamado em uma lista
- **THEN** a lista é modificada no lugar e o retorno é `None`

#### Scenario: Inspeção de tipo e membros
- **WHEN** `type()` ou `dir()` é chamado
- **THEN** o tipo ou a lista de membros didáticos é exibida

#### Scenario: Código fora do conjunto curado
- **WHEN** uma ação tenta executar código fora do conjunto curado
- **THEN** o runtime rejeita a ação sem executá-la

### Requirement: Determinismo e mensagens em pt-BR
O runtime SHALL ser determinístico e SHALL emitir mensagens didáticas em português brasileiro. Falhas SHALL distinguir erro de atributo, erro de tipo, erro de runtime e exceção didática, sem expor detalhes internos irrelevantes.

#### Scenario: Repetição determinística
- **WHEN** a mesma sequência de ações é repetida em um runtime limpo
- **THEN** os mesmos eventos, valores e erros são produzidos

#### Scenario: Atributo inexistente
- **WHEN** um atributo inexistente é acessado
- **THEN** a mensagem em pt-BR explica que o atributo não existe

#### Scenario: Exceção didática
- **WHEN** uma exceção didática é levantada
- **THEN** a mensagem usa o texto definido pela exceção
