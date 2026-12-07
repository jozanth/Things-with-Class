# Spec Delta

## Purpose

Transformar os conceitos do material em sete estações práticas e uma bancada livre, com missões verificáveis, progresso e glossário, para que o estudante aprenda POO manipulando objetos.

## ADDED Requirements

### Requirement: Sete estações guiadas
O laboratório SHALL oferecer sete estações guiadas, cada uma com conceito, exemplo adaptado, cenário inicial, controles, missão e critério de conclusão. As estações SHALL cobrir, nesta ordem: tudo é objeto; classe, `__init__` e `self`; estado de instância e de classe, aliases e GC; encapsulamento e property; herança e MRO; dunders; exceções.

#### Scenario: Lista de estações
- **WHEN** o laboratório é aberto
- **THEN** as sete estações são listadas com título e objetivo

#### Scenario: Abertura de estação
- **WHEN** uma estação é selecionada
- **THEN** seu cenário inicial, mapa de código e controles são carregados

#### Scenario: Conclusão de missão
- **WHEN** o critério da missão é satisfeito
- **THEN** a estação é marcada como concluída

### Requirement: Estação 1 — tudo é objeto
A primeira estação SHALL explorar chamadas de método em strings, listas e dicionários, além de `type()` e `dir()`, mostrando a diferença entre criar um novo valor e modificar um valor no lugar.

#### Scenario: String imutável
- **WHEN** `upper()` é chamado em uma string
- **THEN** uma nova string em maiúsculas é exibida e a original permanece inalterada

#### Scenario: Lista mutável
- **WHEN** `append()` é chamado em uma lista
- **THEN** a lista original é modificada no lugar

#### Scenario: Inspeção de objeto
- **WHEN** `type()` ou `dir()` é chamado sobre um valor
- **THEN** o tipo ou os membros disponíveis são exibidos

### Requirement: Estação 2 — classe, `__init__` e `self`
A segunda estação SHALL usar a classe `Automovel` para mostrar definição de classe, inicializador `__init__`, argumento padrão, `self` implícito, acesso a atributo e chamada de método.

#### Scenario: Instanciação com padrão
- **WHEN** `Automovel()` é criado sem argumentos
- **THEN** a placa inicial é `XX-123`

#### Scenario: Instanciação com argumento
- **WHEN** `Automovel("ABC-1234")` é criado
- **THEN** a placa exibida é `ABC-1234`

#### Scenario: Chamada de método
- **WHEN** `dirigir(60)` é chamado
- **THEN** a mensagem “Estou dirigindo a 60 km/h” é exibida e registrada no trace

#### Scenario: `self` automático
- **WHEN** um método é chamado pela instância
- **THEN** o estudante não precisa passar `self` como argumento

### Requirement: Estação 3 — estado, aliases e coleta
A terceira estação SHALL usar `Pessoa` para contrastar atributos de instância com o contador de classe `total`, demonstrar aliases, remoção de variáveis, contagem de referências e coleta de objetos inalcançáveis.

#### Scenario: Contador de classe
- **WHEN** duas pessoas são instanciadas
- **THEN** `Pessoa.total` exibe 2 para ambas

#### Scenario: Estado independente
- **WHEN** o nome de uma pessoa é alterado
- **THEN** o nome da outra pessoa não muda

#### Scenario: Alias compartilhado
- **WHEN** uma variável recebe outra pessoa
- **THEN** as duas variáveis apontam para a mesma instância e o inspector mostra duas referências

#### Scenario: Objeto mantido por alias
- **WHEN** uma das variáveis é removida
- **THEN** a instância continua no heap por causa do alias restante

#### Scenario: Coleta após última referência
- **WHEN** a última variável que aponta para a instância é removida e a coleta é executada
- **THEN** a instância sai do heap e o evento de coleta é registrado

### Requirement: Estação 4 — encapsulamento e property
A quarta estação SHALL usar `Fone` para demonstrar atributo protegido, atributo privado com name mangling e property com getter e setter que limitam o volume ao intervalo de 0 a 100.

#### Scenario: Volume abaixo do mínimo
- **WHEN** um fone é criado com volume negativo
- **THEN** o volume armazenado é 0

#### Scenario: Volume acima do máximo
- **WHEN** o volume é definido como 200
- **THEN** o volume armazenado é 100

#### Scenario: Aumento com limite
- **WHEN** `aumentar(10)` é chamado perto do volume máximo
- **THEN** o volume é ajustado para 100 e o retorno é 100

#### Scenario: Acesso privado bloqueado
- **WHEN** o atributo privado de volume é acessado diretamente de fora da classe
- **THEN** o acesso é negado com explicação didática

#### Scenario: Acesso protegido com aviso
- **WHEN** o atributo `_garantia` é acessado de fora da classe
- **THEN** o valor é exibido e um aviso de convenção é registrado

### Requirement: Estação 5 — herança e MRO
A quinta estação SHALL demonstrar herança simples com `Veiculo`, `Carro` e `Caminhao`, herança múltipla com `Aluno`, sobrescrita de métodos, uso de `super()` e visualização da ordem de resolução de métodos.

#### Scenario: Método sobrescrito
- **WHEN** `Carro.andar()` é chamado
- **THEN** o resultado é “andei de carro”, e não o texto da classe base

#### Scenario: Inicialização com `super()`
- **WHEN** `Caminhao` é instanciado
- **THEN** o inicializador de `Carro` define 6 rodas e o caminhão recebe sua carga

#### Scenario: Chamada encadeada
- **WHEN** `Caminhao.andar()` é chamado
- **THEN** o resultado combina o comportamento de `Carro` com a carga

#### Scenario: Herança múltipla
- **WHEN** a MRO de `Aluno(Pessoa, Corredor)` é exibida
- **THEN** `Pessoa` aparece antes de `Corredor` e os métodos de ambas são acessíveis

### Requirement: Estação 6 — protocolos especiais
A sexta estação SHALL demonstrar `__str__`, `__repr__`, `__eq__`, `__add__` e `__len__` por meio de `Carro` e `Garagem`, mostrando que operadores e funções nativas acionam esses métodos.

#### Scenario: Representação legível
- **WHEN** um carro é convertido para texto
- **THEN** o resultado de `__str__` é exibido

#### Scenario: Representação de depuração
- **WHEN** o carro é exibido no inspector ou em `repr()`
- **THEN** o resultado de `__repr__` é exibido

#### Scenario: Soma de carros
- **WHEN** dois carros com 4 rodas são somados
- **THEN** o resultado é 8

#### Scenario: Igualdade de carros
- **WHEN** dois carros são comparados com `==`
- **THEN** o resultado segue a implementação de `__eq__`

#### Scenario: Tamanho da garagem
- **WHEN** `len()` é chamado em uma garagem com três carros
- **THEN** o resultado é 3

### Requirement: Estação 7 — exceções
A sétima estação SHALL usar `Conta` e `SaldoInsuficienteError` para demonstrar `raise`, `try`, `except`, `finally`, captura por superclasse, mensagem customizada e desempilhamento da pilha.

#### Scenario: Saque acima do saldo
- **WHEN** uma conta com saldo 100 tenta sacar 150
- **THEN** `SaldoInsuficienteError` é levantada e o saldo permanece 100

#### Scenario: Captura da exceção
- **WHEN** o `except` captura `SaldoInsuficienteError`
- **THEN** o fluxo continua e o trace registra a captura

#### Scenario: Saque válido
- **WHEN** uma conta com saldo 100 saca 50
- **THEN** o saldo passa a 50

#### Scenario: Bloco finally
- **WHEN** o bloco `finally` está configurado
- **THEN** ele é executado mesmo quando a exceção é levantada

#### Scenario: Exceção não capturada
- **WHEN** a exceção não é capturada
- **THEN** a estação exibe o erro e o desempilhamento registrado

### Requirement: Bancada livre com missões
A bancada livre SHALL permitir escolher classes disponíveis, instanciar, chamar métodos, ler e definir atributos, criar aliases, remover variáveis, executar coleta e tentar chamadas com captura. A interação SHALL ocorrer por controles guiados, sem editor de Python arbitrário, e cada missão SHALL validar o estado resultante.

#### Scenario: Experimento livre
- **WHEN** o estudante escolhe uma classe, instancia e chama um método
- **THEN** o inspector e o trace refletem a ação

#### Scenario: Alias e coleta
- **WHEN** o estudante cria um alias, remove uma variável e executa a coleta
- **THEN** a bancada mostra por que o objeto continua vivo ou foi coletado

#### Scenario: Missão validada
- **WHEN** o estado do runtime satisfaz a missão da bancada
- **THEN** a missão é marcada como concluída

#### Scenario: Código arbitrário rejeitado
- **WHEN** o estudante tenta inserir código Python em vez de usar os controles
- **THEN** a bancada não executa o texto

### Requirement: Progresso, glossário e testes de cenário
O laboratório SHALL persistir o progresso localmente, oferecer um glossário de termos e executar testes de cenário em runtimes isolados. Os testes SHALL exibir resultado, esperado e obtido, sem depender de rede.

#### Scenario: Progresso persistido
- **WHEN** uma estação é concluída e a página é recarregada
- **THEN** a conclusão continua registrada

#### Scenario: Reinício do progresso
- **WHEN** o estudante aciona o reinício
- **THEN** o progresso armazenado é limpo

#### Scenario: Glossário
- **WHEN** um termo do glossário é aberto
- **THEN** sua definição em pt-BR é exibida

#### Scenario: Teste com falha
- **WHEN** um teste de cenário falha
- **THEN** a página mostra o valor esperado e o valor obtido

#### Scenario: Testes offline
- **WHEN** a página de testes é executada sem rede
- **THEN** todos os cenários locais continuam executando

### Requirement: Fidelidade ao material e modernização
O conteúdo SHALL ser adaptado do material “Python: Orientação a Objetos”, do Prof. Dr. Dilermando Piva Jr., e SHALL citar autor e obra na seção “Sobre” e no README. Os exemplos SHALL usar Python 3 e SHALL incluir notas curtas sobre diferenças legadas do Python 2. O PDF não SHALL ser publicado nem oferecido para download.

#### Scenario: Crédito ao autor
- **WHEN** a seção “Sobre” é aberta
- **THEN** o nome do autor e o título do material são exibidos

#### Scenario: Nota de legado
- **WHEN** um exemplo tem equivalente antigo em Python 2
- **THEN** uma nota explica diferenças como `print` como comando, `raw_input`, `__cmp__`/`cmp` e a sintaxe antiga de `except`

#### Scenario: PDF não publicado
- **WHEN** o repositório e o site são inspecionados
- **THEN** não há link de download nem cópia pública do PDF

### Requirement: Conteúdo em pt-BR
O conteúdo das estações, da bancada, do glossário e das mensagens didáticas SHALL estar em português brasileiro, com termos técnicos explicados e uso consistente entre código, texto e interface.

#### Scenario: Texto da estação
- **WHEN** uma estação é aberta
- **THEN** títulos, explicações, missões e mensagens estão em pt-BR

#### Scenario: Termo técnico
- **WHEN** um termo como MRO, alias, property ou dunder aparece pela primeira vez
- **THEN** há explicação em pt-BR acessível no texto ou no glossário
