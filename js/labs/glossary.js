export const glossary = [
  {
    term: 'Objeto',
    definition:
      'Valor que reúne estado e comportamento. Em Python, strings, listas, dicionários e instâncias de classes são objetos.'
  },
  {
    term: 'Classe',
    definition:
      'Molde que descreve os atributos e métodos de um tipo de objeto. Uma classe cria instâncias quando é chamada.'
  },
  {
    term: 'Instância',
    definition:
      'Objeto concreto criado a partir de uma classe. Cada instância tem identidade própria e, normalmente, seus próprios atributos.'
  },
  {
    term: 'Atributo',
    definition:
      'Valor guardado em um objeto ou em uma classe. Atributos de instância pertencem a um objeto; atributos de classe são compartilhados.'
  },
  {
    term: 'Método',
    definition:
      'Função definida em uma classe que opera sobre uma instância. Ao chamar objeto.metodo(), a instância chega ao parâmetro self.'
  },
  {
    term: 'self',
    definition:
      'Nome convencional do primeiro parâmetro de um método de instância. Ele recebe o próprio objeto e não é passado explicitamente na chamada.'
  },
  {
    term: '__init__',
    definition:
      'Inicializador executado automaticamente quando uma instância é criada. Ele prepara os atributos iniciais do objeto.'
  },
  {
    term: 'Property',
    definition:
      'Atributo controlado por getter e setter. A leitura e a escrita executam métodos, permitindo validação e transformação.'
  },
  {
    term: 'Encapsulamento',
    definition:
      'Ideia de esconder detalhes internos e expor uma interface controlada. Python usa convenções e properties, não modificadores de acesso.'
  },
  {
    term: 'Name mangling',
    definition:
      'Transformação de nomes com dois underscores à esquerda dentro de uma classe. __volume em Fone vira _Fone__volume, dificultando o acesso externo.'
  },
  {
    term: 'Protegido',
    definition:
      'Membro com um underscore à esquerda, como _garantia. É uma convenção: o acesso externo funciona, mas gera aviso didático.'
  },
  {
    term: 'Privado',
    definition:
      'Membro com dois underscores à esquerda. O name mangling e o runtime bloqueiam o acesso externo e explicam a convenção.'
  },
  {
    term: 'Herança',
    definition:
      'Relação em que uma classe reaproveita atributos e métodos de outra. A subclasse pode sobrescrever comportamentos.'
  },
  {
    term: 'Sobrescrita',
    definition:
      'Redefinição de um método herdado na subclasse. A chamada pela instância usa a implementação mais específica da MRO.'
  },
  {
    term: 'super()',
    definition:
      'Função que inicia a busca de um método imediatamente após a classe atual na MRO. É usada para chamar a implementação da base.'
  },
  {
    term: 'MRO',
    definition:
      'Ordem de resolução de métodos. Define em que sequência as classes são consultadas ao procurar um método ou atributo de classe.'
  },
  {
    term: 'C3',
    definition:
      'Algoritmo de linearização usado pelo Python para calcular a MRO de herança múltipla de forma consistente.'
  },
  {
    term: 'Dunder',
    definition:
      'Método com dois underscores no início e no fim, como __str__, __eq__ e __len__. Operadores e funções nativas acionam esses métodos.'
  },
  {
    term: 'Protocolo',
    definition:
      'Conjunto de métodos especiais que um objeto implementa para responder a operações como str(), ==, + e len().'
  },
  {
    term: 'Alias',
    definition:
      'Segunda variável que aponta para o mesmo objeto. Criar um alias não copia a instância nem aumenta a identidade: apenas as referências.'
  },
  {
    term: 'Referência',
    definition:
      'Ligação entre uma variável, atributo ou pilha e um objeto no heap. Enquanto existir uma referência alcançável, o objeto pode continuar vivo.'
  },
  {
    term: 'Contagem de referências',
    definition:
      'Número de ligações que apontam para um objeto. O inspector mostra a contagem para explicar aliases e coleta.'
  },
  {
    term: 'Heap',
    definition:
      'Área onde o runtime guarda instâncias, listas e dicionários. O inspector exibe cada objeto com identificador, classe e atributos.'
  },
  {
    term: 'Coleta de lixo',
    definition:
      'Processo de remover objetos que não são alcançáveis a partir de variáveis, pilha e atributos de classe.'
  },
  {
    term: 'Coleta por marcação',
    definition:
      'Estratégia que marca tudo o que é alcançável e remove o restante. Ela lida com ciclos inalcançáveis, diferentemente da contagem de referências isolada.'
  },
  {
    term: 'Exceção',
    definition:
      'Objeto que representa um erro ou situação excepcional. Em Python, exceções normalmente herdam de Exception.'
  },
  {
    term: 'raise',
    definition:
      'Comando que levanta uma exceção. Ele interrompe o fluxo normal até encontrar um except compatível ou terminar em erro.'
  },
  {
    term: 'try / except / finally',
    definition:
      'Estrutura de tratamento: try tenta executar; except captura exceções compatíveis; finally executa sempre, com ou sem exceção.'
  },
  {
    term: 'Desempilhamento',
    definition:
      'Saída dos métodos ativos, de dentro para fora, quando uma exceção não é capturada. O trace registra a pilha no momento do erro.'
  },
  {
    term: 'Trace',
    definition:
      'Registro cronológico das ações e eventos do runtime. Cada evento tem passo, tipo, mensagem, linha e pilha quando aplicável.'
  },
  {
    term: 'Snapshot',
    definition:
      'Cópia serializável do estado do runtime: classes, heap, globais, referências, pilha e passo. Permite restaurar e reproduzir ações.'
  },
  {
    term: 'Mutável',
    definition:
      'Objeto cujo conteúdo pode ser alterado no lugar, como uma lista. append() muda a lista e retorna None.'
  },
  {
    term: 'Imutável',
    definition:
      'Objeto cujo conteúdo não muda depois de criado, como uma string. upper() devolve uma nova string em vez de alterar a original.'
  },
  {
    term: 'dir()',
    definition:
      'Built-in didático que lista os membros disponíveis de um valor, instância ou classe. O laboratório oferece um conjunto curado de membros.'
  },
  {
    term: 'type()',
    definition:
      'Built-in didático que mostra a classe de um valor. Em Python, type() retorna o próprio objeto de tipo; aqui ele é exibido de forma simplificada.'
  }
];

export function glossaryTerm(term) {
  return glossary.find((entry) => entry.term.toLowerCase() === String(term).toLowerCase()) || null;
}
