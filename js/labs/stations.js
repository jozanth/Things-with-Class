const code1 = [
  { text: 'texto = "python"', note: 'Uma string é um objeto imutável: métodos como upper() devolvem uma nova string.' },
  { text: 'numeros = [1, 2, 3]', note: 'Uma lista é um objeto mutável: append() altera a própria lista.' },
  { text: 'dados = {"nome": "Ana"}', note: 'Um dicionário também é um objeto, com métodos como keys() e values().' },
  { text: '', note: '' },
  { text: 'texto.upper()', note: 'upper() cria e retorna "PYTHON"; a variável texto continua "python".' },
  { text: 'numeros.append(4)', note: 'append() modifica a lista no lugar e retorna None.' },
  { text: 'type(texto)', note: 'type() mostra a classe do objeto: str.' },
  { text: 'dir(numeros)', note: 'dir() lista os membros didáticos disponíveis no objeto.' }
];

export const stations = [
  {
    id: 1,
    title: 'Tudo é objeto',
    short: 'Objetos, métodos e mutabilidade',
    objective:
      'Explorar métodos de strings, listas e dicionários, diferenciar criação de novo valor e mutação no lugar, e inspecionar tipos e membros.',
    concept: [
      'Em Python, até os valores que parecem simples são objetos. Uma string, uma lista e um dicionário têm tipo e métodos próprios.',
      'Chamar um método é pedir que o objeto execute um comportamento. Alguns métodos criam um novo valor, como upper(); outros alteram o próprio objeto, como append().',
      'O inspector mostra que a string original não muda, enquanto a lista muda no lugar. O mesmo objeto pode ser referenciado por uma variável e observado no heap.'
    ],
    keyIdeas: ['Objeto', 'Método', 'Mutabilidade', 'type()', 'dir()'],
    classes: [],
    code: { title: 'objetos.py', lines: code1 },
    legacy: [
      'No Python 2, print era um comando e a divisão de inteiros podia truncar o resultado.',
      'raw_input() era usado para ler texto; no Python 3 ele se chama input().'
    ],
    setup(rt) {
      rt.seedGlobal('texto', 'python');
      rt.seedGlobal('numeros', rt.seedList([1, 2, 3]));
      rt.seedGlobal('dados', rt.seedDict([['nome', 'Ana']]));
    },
    quickActions: [
      {
        label: 'Chamar upper()',
        description: 'Devolve uma nova string; texto continua igual.',
        action: { type: 'builtin', name: 'upper', target: 'texto', line: 5 }
      },
      {
        label: 'Chamar append(4)',
        description: 'Altera numeros no lugar e retorna None.',
        action: { type: 'builtin', name: 'append', target: 'numeros', args: [4], line: 6 }
      },
      {
        label: 'Executar type(texto)',
        description: 'Mostra a classe do valor.',
        action: { type: 'builtin', name: 'type', target: 'texto', line: 7 }
      },
      {
        label: 'Executar dir(numeros)',
        description: 'Lista os membros didáticos da lista.',
        action: { type: 'builtin', name: 'dir', target: 'numeros', line: 8 }
      }
    ],
    missionId: 'st1'
  },
  {
    id: 2,
    title: 'Classe, __init__ e self',
    short: 'Criar automóveis a partir de um molde',
    objective:
      'Entender a definição de classe, o inicializador __init__, o argumento padrão, o self implícito e a chamada de métodos.',
    concept: [
      'Uma classe é o molde; cada instância é um objeto criado a partir dele. Automovel define o estado (placa) e o comportamento (get_placa e dirigir).',
      '__init__ é executado automaticamente na instanciação. O primeiro parâmetro, self, recebe a instância que está sendo criada; por isso não o passamos ao chamar um método pela instância.',
      'O valor padrão "XX-123" é usado quando nenhum argumento é informado. Um argumento explícito tem prioridade.'
    ],
    keyIdeas: ['Classe', 'Instância', '__init__', 'self', 'Argumento padrão'],
    classes: ['Automovel'],
    legacy: [
      'No Python 2, print "texto" era um comando; no Python 3 print() é uma função.',
      'A sintaxe de classes existe desde o Python 2, mas o Python 3 usa apenas classes new-style.'
    ],
    setup() {},
    quickActions: [
      {
        label: 'Instanciar Automovel()',
        description: 'Sem argumentos, a placa inicial é XX-123.',
        action: { type: 'instantiate', className: 'Automovel', args: [], target: 'a1', line: 2 }
      },
      {
        label: 'Instanciar Automovel("ABC-1234")',
        description: 'Informa uma placa explícita.',
        action: { type: 'instantiate', className: 'Automovel', args: ['ABC-1234'], target: 'a2', line: 2 }
      },
      {
        label: 'Ler a2.placa',
        description: 'Acessa um atributo de instância.',
        action: { type: 'get', target: 'a2', attr: 'placa', line: 3 }
      },
      {
        label: 'Chamar a2.dirigir(60)',
        description: 'Chama o método sem passar self.',
        action: { type: 'call', target: 'a2', method: 'dirigir', args: [60], line: 8 }
      }
    ],
    missionId: 'st2'
  },
  {
    id: 3,
    title: 'Estado, aliases e coleta',
    short: 'Quem mantém um objeto vivo?',
    objective:
      'Contrastar atributos de instância com o contador de classe, criar aliases, remover variáveis e entender a coleta de objetos inalcançáveis.',
    concept: [
      'Cada Pessoa tem nome e idade próprios. O atributo total pertence à classe e é compartilhado: depois de criar duas pessoas, total vale 2 para ambas.',
      'Um alias não copia o objeto: duas variáveis apontam para o mesmo identificador. Remover uma variável não destrói o objeto se outra referência continuar existindo.',
      'A coleta por marcação parte das variáveis, da pilha e dos atributos de classe. Objetos inalcançáveis saem do heap; objetos ainda apontados por um alias permanecem.'
    ],
    keyIdeas: ['Atributo de instância', 'Atributo de classe', 'Alias', 'Referência', 'Coleta'],
    classes: ['Pessoa'],
    legacy: [
      'No Python 2, a contagem de referências já existia, mas o coletor de ciclos era opcional em algumas versões.',
      'A sintaxe de print e de formatação de strings foi modernizada neste exemplo.'
    ],
    setup(rt) {
      rt.seedInstance('Pessoa', ['Ana', 30], 'p1');
      rt.seedInstance('Pessoa', ['Bia', 25], 'p2');
    },
    quickActions: [
      {
        label: 'Ler p1.total',
        description: 'Atributo de classe compartilhado: 2.',
        action: { type: 'get', target: 'p1', attr: 'total' }
      },
      {
        label: 'Criar alias p1_alias',
        description: 'p1_alias aponta para a mesma instância de p1.',
        action: { type: 'alias', from: 'p1', to: 'p1_alias' }
      },
      {
        label: 'Remover p1',
        description: 'A variável sai; o objeto pode continuar vivo pelo alias.',
        action: { type: 'delete', variable: 'p1' }
      },
      {
        label: 'Executar coleta',
        description: 'Marca o que é alcançável a partir das variáveis e da pilha.',
        action: { type: 'gc' }
      },
      {
        label: 'Remover p1_alias',
        description: 'Agora a última referência pode desaparecer.',
        action: { type: 'delete', variable: 'p1_alias' }
      },
      {
        label: 'Coletar novamente',
        description: 'Sem referências, a instância sai do heap.',
        action: { type: 'gc' }
      }
    ],
    missionId: 'st3'
  },
  {
    id: 4,
    title: 'Encapsulamento e property',
    short: 'Proteger o volume do fone',
    objective:
      'Demonstrar atributo protegido por convenção, atributo privado com name mangling e uma property com getter e setter validando o volume.',
    concept: [
      'Um underscore à esquerda, como _garantia, é um aviso de proteção por convenção. O Python não bloqueia o acesso, mas o laboratório registra um aviso didático.',
      'Dois underscores, como __volume, disparam name mangling: dentro da classe Fone o nome vira _Fone__volume. O acesso externo é bloqueado com explicação.',
      'A property volume é resolvida antes do atributo comum. O getter devolve o valor interno; o setter ajusta valores para o intervalo de 0 a 100.'
    ],
    keyIdeas: ['Encapsulamento', 'Protegido', 'Privado', 'Name mangling', 'Property'],
    classes: ['Fone'],
    legacy: [
      'No Python 2, properties podiam ser criadas com property(get, set); os decoradores @property se tornaram a forma mais comum no Python 3.',
      'A convenção de underscores já existia, mas não é um modificador de acesso como private em Java.'
    ],
    setup(rt) {
      rt.seedInstance('Fone', [50], 'fone');
    },
    quickActions: [
      {
        label: 'Definir volume = 200',
        description: 'O setter limita o valor a 100.',
        action: { type: 'set', target: 'fone', attr: 'volume', value: 200 }
      },
      {
        label: 'Ler volume',
        description: 'O getter devolve o valor interno.',
        action: { type: 'get', target: 'fone', attr: 'volume' }
      },
      {
        label: 'Ler fone.__volume',
        description: 'Acesso externo ao privado deve falhar.',
        action: { type: 'get', target: 'fone', attr: '__volume' }
      },
      {
        label: 'Ler fone._garantia',
        description: 'Acesso protegido é permitido com aviso.',
        action: { type: 'get', target: 'fone', attr: '_garantia' }
      },
      {
        label: 'Chamar aumentar(10)',
        description: 'Reutiliza a property e respeita o limite.',
        action: { type: 'call', target: 'fone', method: 'aumentar', args: [10] }
      }
    ],
    missionId: 'st4'
  },
  {
    id: 5,
    title: 'Herança e MRO',
    short: 'Veículos, caminhões e herança múltipla',
    objective:
      'Demonstrar herança simples e múltipla, sobrescrita, super() e a ordem de resolução de métodos calculada com C3.',
    concept: [
      'Carro herda de Veiculo e sobrescreve andar(). Caminhao herda de Carro, chama super().__init__ e combina o andar do carro com a carga.',
      'super() inicia a busca imediatamente após a classe que define o método em execução. A MRO de Caminhao é [Caminhao, Carro, Veiculo, object].',
      'Aluno herda de Pessoa e Corredor. A linearização C3 coloca Pessoa antes de Corredor, e os métodos das duas classes ficam acessíveis.'
    ],
    keyIdeas: ['Herança', 'Sobrescrita', 'super()', 'MRO', 'C3', 'Herança múltipla'],
    classes: ['Veiculo', 'Carro', 'Caminhao', 'Corredor', 'Aluno'],
    legacy: [
      'No Python 2, super() exigia argumentos explícitos: super(Caminhao, self).__init__(...).',
      'Classes old-style não usavam a MRO C3; no Python 3 todas as classes são new-style.'
    ],
    setup(rt) {
      rt.seedInstance('Carro', ['ABC-1234'], 'carro');
      rt.seedInstance('Caminhao', ['areia'], 'caminhao');
      rt.seedInstance('Aluno', ['Ana', 20, '2026-01'], 'aluno');
    },
    quickActions: [
      {
        label: 'Chamar carro.andar()',
        description: 'Usa a implementação sobrescrita em Carro.',
        action: { type: 'call', target: 'carro', method: 'andar' }
      },
      {
        label: 'Chamar caminhao.andar()',
        description: 'Combina Carro.andar com a carga via super().',
        action: { type: 'call', target: 'caminhao', method: 'andar' }
      },
      {
        label: 'Ler caminhao.rodas',
        description: 'O inicializador de Carro define 6 rodas para o caminhão.',
        action: { type: 'get', target: 'caminhao', attr: 'rodas' }
      },
      {
        label: 'Chamar aluno.correr(5)',
        description: 'Método herdado de Corredor na herança múltipla.',
        action: { type: 'call', target: 'aluno', method: 'correr', args: [5] }
      }
    ],
    missionId: 'st5'
  },
  {
    id: 6,
    title: 'Protocolos especiais',
    short: 'Dunders que respondem a operadores',
    objective:
      'Demonstrar __str__, __repr__, __eq__, __add__ e __len__ mostrando que str(), repr(), ==, + e len() acionam métodos especiais.',
    concept: [
      'Métodos com dois underscores no início e no fim são dunders. Eles não são chamados apenas pelo nome: operadores e funções nativas os acionam.',
      'Carro implementa __str__ para texto legível, __repr__ para depuração, __eq__ para igualdade de placa e rodas, e __add__ para somar rodas.',
      'Garagem implementa __len__; por isso len(garagem) devolve a quantidade de carros estacionados. Cada acionamento aparece no trace como evento de protocolo.'
    ],
    keyIdeas: ['Dunder', '__str__', '__repr__', '__eq__', '__add__', '__len__', 'Protocolo'],
    classes: ['Carro', 'Garagem'],
    legacy: [
      'No Python 2, __cmp__ podia concentrar comparações; no Python 3 use __eq__ e __lt__.',
      'A sintaxe de repr e str é semelhante, mas o Python 2 tratava Unicode de forma diferente.'
    ],
    setup(rt) {
      rt.seedInstance('Carro', ['ABC-1234'], 'carro1');
      rt.seedInstance('Carro', ['ABC-5678'], 'carro2');
      rt.seedInstance('Carro', ['XYZ-0001'], 'carro3');
      const garagem = rt.seedInstance('Garagem', [], 'garagem');
      for (const name of ['carro1', 'carro2', 'carro3']) {
        rt.seedCall(garagem, 'estacionar', [rt.globals.get(name)]);
      }
    },
    quickActions: [
      {
        label: 'Executar str(carro1)',
        description: 'Aciona __str__ e mostra texto legível.',
        action: { type: 'protocol', op: 'str', a: 'carro1' }
      },
      {
        label: 'Executar repr(carro2)',
        description: 'Aciona __repr__ e mostra a representação de depuração.',
        action: { type: 'protocol', op: 'repr', a: 'carro2' }
      },
      {
        label: 'Comparar carro1 == carro2',
        description: 'Aciona __eq__; placas diferentes produzem False.',
        action: { type: 'protocol', op: 'eq', a: 'carro1', b: 'carro2' }
      },
      {
        label: 'Somar carro1 + carro2',
        description: 'Aciona __add__ e soma as rodas.',
        action: { type: 'protocol', op: 'add', a: 'carro1', b: 'carro2' }
      },
      {
        label: 'Executar len(garagem)',
        description: 'Aciona __len__ e devolve 3.',
        action: { type: 'protocol', op: 'len', a: 'garagem' }
      }
    ],
    missionId: 'st6'
  },
  {
    id: 7,
    title: 'Exceções',
    short: 'Saque, erro e captura',
    objective:
      'Demonstrar raise, try, except, finally, captura por classe ou superclasse, mensagem customizada e desempilhamento da pilha.',
    concept: [
      'Conta.sacar verifica o saldo antes de alterar o estado. Quando o saque é maior que o saldo, raise SaldoInsuficienteError interrompe o método e preserva o saldo.',
      'tryCall permite capturar a exceção por classe exata ou por superclasse. O bloco finally executa tanto no sucesso quanto na exceção.',
      'Sem captura, a ação termina em erro observável: a interface mostra a classe, a mensagem e a pilha de chamadas registrada.'
    ],
    keyIdeas: ['raise', 'try', 'except', 'finally', 'Superclasse', 'Desempilhamento'],
    classes: ['SaldoInsuficienteError', 'Conta'],
    legacy: [
      'No Python 2, a captura usava except SaldoInsuficienteError, e: (com vírgula); no Python 3 usa-se as.',
      'A sintaxe de raise e finally é semelhante, mas a hierarquia de exceções e as mensagens foram modernizadas.'
    ],
    setup(rt) {
      rt.seedInstance('Conta', [100], 'conta');
    },
    quickActions: [
      {
        label: 'Chamar conta.sacar(150)',
        description: 'A exceção não é capturada; a ação termina em erro.',
        action: { type: 'call', target: 'conta', method: 'sacar', args: [150] }
      },
      {
        label: 'tryCall sacar(150) + finally',
        description: 'Captura SaldoInsuficienteError e executa finally.',
        action: {
          type: 'tryCall',
          target: 'conta',
          method: 'sacar',
          args: [150],
          catch: ['SaldoInsuficienteError'],
          finally: true
        }
      },
      {
        label: 'tryCall capturando Exception',
        description: 'Prova que a superclasse também captura a exceção.',
        action: {
          type: 'tryCall',
          target: 'conta',
          method: 'sacar',
          args: [150],
          catch: ['Exception'],
          finally: true
        }
      },
      {
        label: 'Chamar conta.sacar(50)',
        description: 'Saque válido: o saldo passa a 50.',
        action: { type: 'call', target: 'conta', method: 'sacar', args: [50] }
      },
      {
        label: 'Ler conta.saldo',
        description: 'Confirma o estado da conta.',
        action: { type: 'get', target: 'conta', attr: 'saldo' }
      }
    ],
    missionId: 'st7'
  }
];

export const freeBenchClasses = [
  'Automovel',
  'Pessoa',
  'Fone',
  'Veiculo',
  'Carro',
  'Caminhao',
  'Corredor',
  'Aluno',
  'Garagem',
  'Conta',
  'SaldoInsuficienteError'
];

export function stationById(id) {
  return stations.find((station) => station.id === Number(id)) || null;
}
