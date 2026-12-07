import { DidacticError } from '../engine/errors.js';

const lineOf = (source, needle, occurrence = 1) => {
  const lines = source.split('\n');
  let found = 0;
  for (let index = 0; index < lines.length; index += 1) {
    if (lines[index].includes(needle)) {
      found += 1;
      if (found === occurrence) return index + 1;
    }
  }
  return 1;
};

const arg = (args, index, fallback = undefined) =>
  args[index] === undefined ? fallback : args[index];

const required = (args, index, name) => {
  if (args[index] === undefined || args[index] === null) {
    throw new DidacticError('type', `O argumento '${name}' é obrigatório.`);
  }
  return args[index];
};

const numberArg = (value, name) => {
  if (typeof value !== 'number' || Number.isNaN(value)) {
    throw new DidacticError('type', `O argumento '${name}' deve ser um número.`);
  }
  return value;
};

const automovelSource = `class Automovel:
    def __init__(self, placa="XX-123"):
        self.placa = placa

    def get_placa(self):
        return self.placa

    def dirigir(self, velocidade):
        print(f"Estou dirigindo a {velocidade} km/h")`;

const pessoaSource = `class Pessoa:
    total = 0

    def __init__(self, nome, idade):
        self.nome = nome
        self.idade = idade
        Pessoa.total += 1

    def aniversario(self):
        self.idade += 1
        return self.idade`;

const foneSource = `class Fone:
    def __init__(self, volume=50):
        self._garantia = 12
        self.__volume = 0
        self.volume = volume

    @property
    def volume(self):
        return self.__volume

    @volume.setter
    def volume(self, valor):
        if valor < 0:
            valor = 0
        if valor > 100:
            valor = 100
        self.__volume = valor

    def aumentar(self, passo=10):
        self.volume = self.volume + passo
        return self.volume`;

const veiculoSource = `class Veiculo:
    def __init__(self, rodas=4):
        self.rodas = rodas

    def andar(self):
        return "andei"`;

const carroSource = `class Carro(Veiculo):
    def __init__(self, placa="XXX-0000", rodas=4):
        super().__init__(rodas)
        self.placa = placa

    def andar(self):
        return "andei de carro"

    def __str__(self):
        return f"Carro {self.placa} com {self.rodas} rodas"

    def __repr__(self):
        return f"Carro(placa='{self.placa}', rodas={self.rodas})"

    def __eq__(self, outro):
        return self.placa == outro.placa and self.rodas == outro.rodas

    def __add__(self, outro):
        return self.rodas + outro.rodas`;

const caminhaoSource = `class Caminhao(Carro):
    def __init__(self, carga):
        super().__init__("CAM-0000", 6)
        self.carga = carga

    def andar(self):
        return super().andar() + f" carregando {self.carga}"`;

const corredorSource = `class Corredor:
    def __init__(self):
        self.velocidade = 0

    def correr(self, distancia):
        self.velocidade = distancia
        return f"corri {distancia} km"`;

const alunoSource = `class Aluno(Pessoa, Corredor):
    def __init__(self, nome, idade, matricula):
        super().__init__(nome, idade)
        Corredor.__init__(self)
        self.matricula = matricula

    def estudar(self):
        return f"{self.nome} está estudando"`;

const garagemSource = `class Garagem:
    def __init__(self):
        self.carros = []

    def estacionar(self, carro):
        self.carros.append(carro)
        return len(self.carros)

    def __len__(self):
        return len(self.carros)`;

const saldoSource = `class SaldoInsuficienteError(Exception):
    def __init__(self, saldo, valor):
        super().__init__(f"Saldo insuficiente: saldo R$ {saldo}, saque R$ {valor}")
        self.saldo = saldo
        self.valor = valor`;

const contaSource = `class Conta:
    def __init__(self, saldo=0):
        self.saldo = saldo

    def sacar(self, valor):
        if valor > self.saldo:
            raise SaldoInsuficienteError(self.saldo, valor)
        self.saldo -= valor
        return self.saldo`;

export function createModels() {
  return [
    {
      name: 'Automovel',
      bases: ['object'],
      doc: 'Um automóvel com placa e comportamento de dirigir.',
      classAttrs: {},
      source: automovelSource,
      annotations: {
        [lineOf(automovelSource, 'class Automovel')]: 'Uma classe descreve o molde dos objetos Automovel.',
        [lineOf(automovelSource, 'def __init__')]:
          '__init__ é o inicializador: roda automaticamente quando a classe é instanciada.',
        [lineOf(automovelSource, 'self.placa = placa')]:
          'self é a instância atual. Aqui a placa é gravada no objeto, não na classe.',
        [lineOf(automovelSource, 'def get_placa')]: 'Um método de leitura: devolve o estado do objeto.',
        [lineOf(automovelSource, 'def dirigir')]:
          'O método usa self implicitamente quando é chamado pela instância.',
        [lineOf(automovelSource, 'print(')]:
          'Modernização: no Python 2 isto seria print "Estou dirigindo a %d km/h" % velocidade.'
      },
      legacy: 'No Python 2, print era um comando (sem parênteses) e a formatação usava %; o exemplo foi adaptado para f-string no Python 3.',
      methods: {
        __init__: {
          line: lineOf(automovelSource, 'def __init__'),
          fn: (rt, self, args, ctx) => {
            rt.setAttr(self, 'placa', arg(args, 0, 'XX-123'), ctx);
            return null;
          }
        },
        get_placa: {
          line: lineOf(automovelSource, 'def get_placa'),
          fn: (rt, self, args, ctx) => rt.getAttr(self, 'placa', ctx)
        },
        dirigir: {
          line: lineOf(automovelSource, 'def dirigir'),
          fn: (rt, self, args, ctx) => {
            const velocidade = numberArg(required(args, 0, 'velocidade'), 'velocidade');
            const mensagem = `Estou dirigindo a ${velocidade} km/h`;
            rt.emit('log', mensagem, { velocidade });
            return null;
          }
        }
      }
    },
    {
      name: 'Pessoa',
      bases: ['object'],
      doc: 'Pessoa com estado de instância e um contador compartilhado na classe.',
      classAttrs: { total: 0 },
      source: pessoaSource,
      annotations: {
        [lineOf(pessoaSource, 'total = 0')]: 'total é um atributo de classe: todas as instâncias leem o mesmo valor.',
        [lineOf(pessoaSource, 'def __init__')]: 'Cada instância recebe seu próprio nome e sua própria idade.',
        [lineOf(pessoaSource, 'Pessoa.total += 1')]:
          'O contador de classe é incrementado; por isso duas pessoas mostram total 2.',
        [lineOf(pessoaSource, 'def aniversario')]: 'Métodos podem alterar o estado da própria instância.'
      },
      legacy: 'No Python 2, o contador de classe era escrito da mesma forma; a diferença principal estava na sintaxe de impressão e de classes antigas (old-style).',
      methods: {
        __init__: {
          line: lineOf(pessoaSource, 'def __init__'),
          fn: (rt, self, args, ctx) => {
            rt.setAttr(self, 'nome', required(args, 0, 'nome'), ctx);
            rt.setAttr(self, 'idade', numberArg(required(args, 1, 'idade'), 'idade'), ctx);
            const total = rt.readClassAttr('Pessoa', 'total');
            rt.writeClassAttr('Pessoa', 'total', total + 1);
            return null;
          }
        },
        aniversario: {
          line: lineOf(pessoaSource, 'def aniversario'),
          fn: (rt, self, args, ctx) => {
            const idade = rt.getAttr(self, 'idade', ctx);
            rt.setAttr(self, 'idade', numberArg(idade, 'idade') + 1, ctx);
            return rt.getAttr(self, 'idade', ctx);
          }
        }
      }
    },
    {
      name: 'Fone',
      bases: ['object'],
      doc: 'Fone com atributo protegido, privado e property de volume limitado.',
      classAttrs: {},
      source: foneSource,
      annotations: {
        [lineOf(foneSource, 'self._garantia')]:
          'Um underscore sinaliza proteção por convenção: o acesso externo é permitido, mas gera aviso.',
        [lineOf(foneSource, 'self.__volume = 0')]:
          'Dois underscores disparam name mangling: o nome vira _Fone__volume.',
        [lineOf(foneSource, '@property')]: 'A property permite ler self.volume como se fosse um atributo comum.',
        [lineOf(foneSource, '@volume.setter')]:
          'O setter valida e ajusta o valor antes de guardar. É aqui que 200 vira 100.',
        [lineOf(foneSource, 'def aumentar')]: 'aumentar() reutiliza a property; por isso respeita o limite.'
      },
      legacy: 'Python 2 não tinha a sintaxe atual de property com decoradores em todos os casos; usava-se property(get, set) ou __getattr__ com mais código.',
      methods: {
        __init__: {
          line: lineOf(foneSource, 'def __init__'),
          fn: (rt, self, args, ctx) => {
            rt.setAttr(self, '_garantia', 12, ctx);
            rt.setAttr(self, '__volume', 0, ctx);
            rt.setAttr(self, 'volume', arg(args, 0, 50), ctx);
            return null;
          }
        },
        aumentar: {
          line: lineOf(foneSource, 'def aumentar'),
          fn: (rt, self, args, ctx) => {
            const passo = numberArg(arg(args, 0, 10), 'passo');
            const atual = rt.getAttr(self, 'volume', ctx);
            rt.setAttr(self, 'volume', atual + passo, ctx);
            return rt.getAttr(self, 'volume', ctx);
          }
        }
      },
      properties: {
        volume: {
          get: {
            line: lineOf(foneSource, 'def volume'),
            fn: (rt, self, args, ctx) => rt.getAttr(self, '__volume', ctx)
          },
          set: {
            line: lineOf(foneSource, '@volume.setter'),
            fn: (rt, self, args, ctx) => {
              let valor = numberArg(required(args, 0, 'valor'), 'valor');
              if (valor < 0) valor = 0;
              if (valor > 100) valor = 100;
              rt.setAttr(self, '__volume', valor, ctx);
              return valor;
            }
          }
        }
      }
    },
    {
      name: 'Veiculo',
      bases: ['object'],
      doc: 'Classe base para veículos.',
      classAttrs: {},
      source: veiculoSource,
      annotations: {
        [lineOf(veiculoSource, 'def __init__')]: 'A base guarda o número de rodas.',
        [lineOf(veiculoSource, 'def andar')]: 'Este método será sobrescrito por Carro.'
      },
      legacy: 'A herança simples já existia no Python 2; a chamada super() ficou mais previsível com as classes new-style.',
      methods: {
        __init__: {
          line: lineOf(veiculoSource, 'def __init__'),
          fn: (rt, self, args, ctx) => {
            rt.setAttr(self, 'rodas', numberArg(arg(args, 0, 4), 'rodas'), ctx);
            return null;
          }
        },
        andar: {
          line: lineOf(veiculoSource, 'def andar'),
          fn: () => 'andei'
        }
      }
    },
    {
      name: 'Carro',
      bases: ['Veiculo'],
      doc: 'Carro com placa, dunders de representação, igualdade e soma.',
      classAttrs: {},
      source: carroSource,
      annotations: {
        [lineOf(carroSource, 'def __init__')]: 'Carro chama super().__init__ para reutilizar o estado de Veiculo.',
        [lineOf(carroSource, 'def __str__')]: '__str__ é usado por str() e por mensagens legíveis.',
        [lineOf(carroSource, 'def __repr__')]: '__repr__ é a representação de depuração usada pelo inspector.',
        [lineOf(carroSource, 'def __eq__')]: '== aciona __eq__; comparar placas e rodas é diferente de comparar identidade.',
        [lineOf(carroSource, 'def __add__')]: '+ aciona __add__; dois carros de 4 rodas somam 8.'
      },
      legacy: 'No Python 2, __cmp__ podia concentrar comparações; no Python 3 use __eq__ e __lt__.',
      methods: {
        __init__: {
          line: lineOf(carroSource, 'def __init__'),
          fn: (rt, self, args, ctx) => {
            ctx.super('__init__', [numberArg(arg(args, 1, 4), 'rodas')]);
            rt.setAttr(self, 'placa', arg(args, 0, 'XXX-0000'), ctx);
            return null;
          }
        },
        andar: {
          line: lineOf(carroSource, 'def andar', 1),
          fn: () => 'andei de carro'
        },
        __str__: {
          line: lineOf(carroSource, 'def __str__'),
          fn: (rt, self, args, ctx) =>
            `Carro ${rt.getAttr(self, 'placa', ctx)} com ${rt.getAttr(self, 'rodas', ctx)} rodas`
        },
        __repr__: {
          line: lineOf(carroSource, 'def __repr__'),
          fn: (rt, self, args, ctx) =>
            `Carro(placa='${rt.getAttr(self, 'placa', ctx)}', rodas=${rt.getAttr(self, 'rodas', ctx)})`
        },
        __eq__: {
          line: lineOf(carroSource, 'def __eq__'),
          fn: (rt, self, args, ctx) => {
            const outro = args[0];
            if (!rt.isInstance(outro)) return false;
            return (
              rt.getAttr(self, 'placa', ctx) === rt.getAttr(outro, 'placa') &&
              rt.getAttr(self, 'rodas', ctx) === rt.getAttr(outro, 'rodas')
            );
          }
        },
        __add__: {
          line: lineOf(carroSource, 'def __add__'),
          fn: (rt, self, args, ctx) => {
            const outro = args[0];
            if (!rt.isInstance(outro)) {
              throw new DidacticError('type', '__add__ espera outro carro.');
            }
            return rt.getAttr(self, 'rodas', ctx) + rt.getAttr(outro, 'rodas');
          }
        }
      }
    },
    {
      name: 'Caminhao',
      bases: ['Carro'],
      doc: 'Caminhão que reutiliza Carro com super() e acrescenta carga.',
      classAttrs: {},
      source: caminhaoSource,
      annotations: {
        [lineOf(caminhaoSource, 'super().__init__')]:
          'super() começa a busca depois de Caminhao na MRO; por isso chega a Carro.',
        [lineOf(caminhaoSource, 'def andar')]:
          'super().andar() combina o comportamento de Carro com o estado do caminhão.'
      },
      legacy: 'No Python 2, super() exigia argumentos explícitos: super(Caminhao, self).__init__(...).',
      methods: {
        __init__: {
          line: lineOf(caminhaoSource, 'def __init__'),
          fn: (rt, self, args, ctx) => {
            ctx.super('__init__', ['CAM-0000', 6]);
            rt.setAttr(self, 'carga', required(args, 0, 'carga'), ctx);
            return null;
          }
        },
        andar: {
          line: lineOf(caminhaoSource, 'def andar'),
          fn: (rt, self, args, ctx) =>
            `${ctx.super('andar', [])} carregando ${rt.getAttr(self, 'carga', ctx)}`
        }
      }
    },
    {
      name: 'Corredor',
      bases: ['object'],
      doc: 'Mixin didático para herança múltipla.',
      classAttrs: {},
      source: corredorSource,
      annotations: {
        [lineOf(corredorSource, 'def __init__')]: 'Corredor guarda a velocidade.',
        [lineOf(corredorSource, 'def correr')]: 'O método será acessível por Aluno(Pessoa, Corredor).'
      },
      legacy: 'No Python 2, a ordem da herança múltipla e a MRO funcionavam de forma diferente para classes old-style.',
      methods: {
        __init__: {
          line: lineOf(corredorSource, 'def __init__'),
          fn: (rt, self, args, ctx) => {
            rt.setAttr(self, 'velocidade', 0, ctx);
            return null;
          }
        },
        correr: {
          line: lineOf(corredorSource, 'def correr'),
          fn: (rt, self, args, ctx) => {
            const distancia = numberArg(required(args, 0, 'distancia'), 'distancia');
            rt.setAttr(self, 'velocidade', distancia, ctx);
            return `corri ${distancia} km`;
          }
        }
      }
    },
    {
      name: 'Aluno',
      bases: ['Pessoa', 'Corredor'],
      doc: 'Aluno com herança múltipla de Pessoa e Corredor.',
      classAttrs: {},
      source: alunoSource,
      annotations: {
        [lineOf(alunoSource, 'class Aluno')]:
          'A MRO de Aluno(Pessoa, Corredor) é [Aluno, Pessoa, Corredor, object].',
        [lineOf(alunoSource, 'super().__init__')]: 'super() alcança Pessoa antes de Corredor.',
        [lineOf(alunoSource, 'Corredor.__init__')]:
          'A chamada explícita à base inicializa o estado de Corredor.'
      },
      legacy: 'A herança múltipla existe no Python 2, mas a MRO C3 e a chamada cooperativa com super() são mais claras no Python 3.',
      methods: {
        __init__: {
          line: lineOf(alunoSource, 'def __init__'),
          fn: (rt, self, args, ctx) => {
            const nome = required(args, 0, 'nome');
            const idade = numberArg(required(args, 1, 'idade'), 'idade');
            ctx.super('__init__', [nome, idade]);
            rt.callFrom(self, 'Corredor', '__init__', []);
            rt.setAttr(self, 'matricula', required(args, 2, 'matricula'), ctx);
            return null;
          }
        },
        estudar: {
          line: lineOf(alunoSource, 'def estudar'),
          fn: (rt, self, args, ctx) => `${rt.getAttr(self, 'nome', ctx)} está estudando`
        }
      }
    },
    {
      name: 'Garagem',
      bases: ['object'],
      doc: 'Garagem que acumula carros e implementa __len__.',
      classAttrs: {},
      source: garagemSource,
      annotations: {
        [lineOf(garagemSource, 'self.carros = []')]: 'A lista é um objeto mutável guardado no atributo da instância.',
        [lineOf(garagemSource, 'def estacionar')]: 'append() altera a lista no lugar.',
        [lineOf(garagemSource, 'def __len__')]: 'len(garagem) aciona __len__ e devolve a quantidade de carros.'
      },
      legacy: 'No Python 2, len() também acionava __len__, mas a sintaxe de classes e de impressão era diferente.',
      methods: {
        __init__: {
          line: lineOf(garagemSource, 'def __init__'),
          fn: (rt, self, args, ctx) => {
            rt.setAttr(self, 'carros', rt.seedList([]), ctx);
            return null;
          }
        },
        estacionar: {
          line: lineOf(garagemSource, 'def estacionar'),
          fn: (rt, self, args, ctx) => {
            const carro = required(args, 0, 'carro');
            if (!rt.isInstance(carro)) throw new DidacticError('type', 'estacionar() espera um carro.');
            const carros = rt.getAttr(self, 'carros', ctx);
            rt.listAppend(carros, carro);
            return rt.protocolLen(carros);
          }
        },
        __len__: {
          line: lineOf(garagemSource, 'def __len__'),
          fn: (rt, self, args, ctx) => rt.protocolLen(rt.getAttr(self, 'carros', ctx))
        }
      }
    },
    {
      name: 'SaldoInsuficienteError',
      bases: ['Exception'],
      doc: 'Exceção didática para saques acima do saldo.',
      classAttrs: {},
      source: saldoSource,
      annotations: {
        [lineOf(saldoSource, 'class SaldoInsuficienteError')]:
          'Uma exceção customizada herda de Exception e pode ser capturada como Exception.',
        [lineOf(saldoSource, 'super().__init__')]:
          'A mensagem é passada para a classe base Exception.'
      },
      legacy: 'No Python 2, a captura usava except SaldoInsuficienteError, e: (com vírgula) em vez de as.',
      methods: {
        __init__: {
          line: lineOf(saldoSource, 'def __init__'),
          fn: (rt, self, args, ctx) => {
            const saldo = numberArg(required(args, 0, 'saldo'), 'saldo');
            const valor = numberArg(required(args, 1, 'valor'), 'valor');
            rt.setAttr(self, 'message', `Saldo insuficiente: saldo R$ ${saldo}, saque R$ ${valor}`, ctx);
            rt.setAttr(self, 'saldo', saldo, ctx);
            rt.setAttr(self, 'valor', valor, ctx);
            return null;
          }
        }
      }
    },
    {
      name: 'Conta',
      bases: ['object'],
      doc: 'Conta bancária que levanta SaldoInsuficienteError.',
      classAttrs: {},
      source: contaSource,
      annotations: {
        [lineOf(contaSource, 'class Conta')]: 'Conta guarda o saldo e valida cada saque.',
        [lineOf(contaSource, 'raise SaldoInsuficienteError')]:
          'raise interrompe o método e leva a exceção para quem chamou.',
        [lineOf(contaSource, 'self.saldo -= valor')]: 'O saque válido altera o estado da instância.'
      },
      legacy: 'No Python 2, a cláusula except usava vírgula e a mensagem de exceção era acessada de outra forma.',
      methods: {
        __init__: {
          line: lineOf(contaSource, 'def __init__'),
          fn: (rt, self, args, ctx) => {
            rt.setAttr(self, 'saldo', numberArg(arg(args, 0, 0), 'saldo'), ctx);
            return null;
          }
        },
        sacar: {
          line: lineOf(contaSource, 'def sacar'),
          fn: (rt, self, args, ctx) => {
            const valor = numberArg(required(args, 0, 'valor'), 'valor');
            const saldo = rt.getAttr(self, 'saldo', ctx);
            if (valor > saldo) {
              rt.raiseException(
                'SaldoInsuficienteError',
                `Saldo insuficiente: saldo R$ ${saldo}, saque R$ ${valor}`,
                { saldo, valor }
              );
            }
            rt.setAttr(self, 'saldo', saldo - valor, ctx);
            return saldo - valor;
          }
        }
      }
    }
  ];
}
