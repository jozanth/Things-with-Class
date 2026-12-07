import { Runtime } from '../engine/runtime.js';
import { DidacticError } from '../engine/errors.js';
import { createRuntime, createStationRuntime, createFreeRuntime } from './scenarios.js';
import { createModels } from './models.js';
import { stations } from './stations.js';
import { stationMissions, freeMissions, evaluateMission, missionById } from './missions.js';
import { glossary } from './glossary.js';
import { credits, python2Notes } from './credits.js';
import {
  cloneSnapshot,
  parseSnapshot,
  restoreRuntime,
  serializeSnapshot,
  snapshotsEqual
} from '../engine/snapshot.js';

const findObject = (runtime, className) =>
  [...runtime.heap.values()].find((object) => object.className === className) || null;

const globalObject = (runtime, name) => {
  const value = runtime.globals.get(name);
  if (typeof value !== 'string' || !value.startsWith('obj:')) return null;
  return runtime.heap.get(Number(value.slice(4))) || null;
};

const eventTypes = (response) => response.events.map((event) => event.type);

const quickRun = (station) => {
  const runtime = createStationRuntime(station);
  const responses = station.quickActions.map((quick) => runtime.run(quick.action));
  const mission = missionById(station.missionId);
  return {
    responses,
    runtime,
    mission,
    missionDone: evaluateMission(mission, runtime)
  };
};

const stationMetadata = {
  count: stations.length,
  ids: stations.map((station) => station.id),
  missionIds: stations.map((station) => station.missionId),
  allHaveSeven: stations.length === 7,
  allHaveLegacy: stations.every((station) => Array.isArray(station.legacy) && station.legacy.length >= 2),
  allHaveConcept: stations.every((station) => Array.isArray(station.concept) && station.concept.length >= 2),
  allHaveActions: stations.every((station) => station.quickActions.length >= 4),
  allHaveMission: stations.every((station) => Boolean(missionById(station.missionId)))
};

const modelDefs = createModels();
const requiredModels = [
  'Automovel',
  'Pessoa',
  'Fone',
  'Veiculo',
  'Carro',
  'Caminhao',
  'Corredor',
  'Aluno',
  'Garagem',
  'SaldoInsuficienteError',
  'Conta'
];

function getRef(runtime, name) {
  const value = runtime.globals.get(name);
  if (typeof value !== 'string' || !value.startsWith('obj:')) {
    throw new Error(`A variável ${name} não aponta para um objeto.`);
  }
  return value;
}

function makeCar(runtime, plate, target) {
  return runtime.run({ type: 'instantiate', className: 'Carro', args: [plate], target }).result;
}

export const testSuites = [
  {
    id: 'runtime-actions',
    name: 'Runtime · ações, estado e isolamento',
    description:
      'Instanciação, chamadas, leitura e escrita, atributos de classe, alias, ações declarativas e isolamento entre execuções.',
    cases: [
      {
        name: 'Instanciar Automovel cria um objeto com placa padrão',
        expected: { ok: true, ref: 'obj:1', placa: 'XX-123' },
        run() {
          const runtime = createRuntime();
          const created = runtime.run({ type: 'instantiate', className: 'Automovel', target: 'a' });
          const placa = runtime.run({ type: 'get', target: 'a', attr: 'placa' });
          return { ok: created.ok, ref: created.result, placa: placa.result };
        }
      },
      {
        name: 'dirigir(60) emite log com a velocidade e retorna None',
        expected: { ok: true, result: null, logged: 'Estou dirigindo a 60 km/h' },
        run() {
          const runtime = createRuntime();
          runtime.run({ type: 'instantiate', className: 'Automovel', target: 'a' });
          const response = runtime.run({ type: 'call', target: 'a', method: 'dirigir', args: [60] });
          const log = response.events.find((event) => event.type === 'log');
          return { ok: response.ok, result: response.result, logged: log?.message || null };
        }
      },
      {
        name: 'Instâncias diferentes têm estado independente',
        expected: ['AAA-0001', 'XX-123'],
        run() {
          const runtime = createRuntime();
          runtime.run({ type: 'instantiate', className: 'Automovel', target: 'a' });
          runtime.run({ type: 'instantiate', className: 'Automovel', target: 'b' });
          runtime.run({ type: 'set', target: 'a', attr: 'placa', value: 'AAA-0001' });
          return [
            runtime.run({ type: 'get', target: 'a', attr: 'placa' }).result,
            runtime.run({ type: 'get', target: 'b', attr: 'placa' }).result
          ];
        }
      },
      {
        name: 'Pessoa.total é compartilhado entre instâncias',
        expected: [2, 2],
        run() {
          const runtime = createRuntime();
          runtime.run({ type: 'instantiate', className: 'Pessoa', args: ['Ana', 30], target: 'p1' });
          runtime.run({ type: 'instantiate', className: 'Pessoa', args: ['Bia', 25], target: 'p2' });
          return [
            runtime.run({ type: 'get', target: 'p1', attr: 'total' }).result,
            runtime.run({ type: 'get', target: 'p2', attr: 'total' }).result
          ];
        }
      },
      {
        name: 'setClass altera o atributo de classe e novas instâncias o usam',
        expected: { total: 6, response: 6 },
        run() {
          const runtime = createRuntime();
          runtime.run({ type: 'setClass', className: 'Pessoa', attr: 'total', value: 5 });
          const created = runtime.run({ type: 'instantiate', className: 'Pessoa', args: ['Carla', 40], target: 'p' });
          const total = runtime.run({ type: 'get', target: 'p', attr: 'total' }).result;
          return { total, response: runtime.run({ type: 'get', target: 'p', attr: 'total' }).result };
        }
      },
      {
        name: 'assign, alias e delete mantêm as referências corretas',
        expected: { aliasRef: true, ownerName: 'Ana', deleted: false },
        run() {
          const runtime = createRuntime();
          runtime.run({ type: 'instantiate', className: 'Pessoa', args: ['Ana', 30], target: 'p' });
          const pRef = getRef(runtime, 'p');
          runtime.run({ type: 'alias', from: 'p', to: 'q' });
          const qRef = getRef(runtime, 'q');
          runtime.run({ type: 'delete', variable: 'p' });
          const name = runtime.run({ type: 'get', target: 'q', attr: 'nome' }).result;
          return { aliasRef: pRef === qRef, ownerName: name, deleted: runtime.globals.has('p') };
        }
      },
      {
        name: 'log registra uma mensagem sem alterar o heap',
        expected: { ok: true, type: 'log', message: 'olá', heap: 0 },
        run() {
          const runtime = createRuntime();
          const response = runtime.run({ type: 'log', message: 'olá' });
          return {
            ok: response.ok,
            type: response.events[0]?.type || null,
            message: response.events[0]?.message || null,
            heap: runtime.heap.size
          };
        }
      },
      {
        name: 'Runtimes isolados não compartilham heap nem contador de passo',
        expected: { heapA: 1, heapB: 1, totalA: 1, totalB: 1, idA: 'obj:1', idB: 'obj:1' },
        run() {
          const a = createRuntime();
          const b = createRuntime();
          a.run({ type: 'instantiate', className: 'Pessoa', args: ['Ana', 20], target: 'p' });
          b.run({ type: 'instantiate', className: 'Pessoa', args: ['Bia', 21], target: 'p' });
          return {
            heapA: a.heap.size,
            heapB: b.heap.size,
            totalA: a.run({ type: 'get', target: 'p', attr: 'total' }).result,
            totalB: b.run({ type: 'get', target: 'p', attr: 'total' }).result,
            idA: getRef(a, 'p'),
            idB: getRef(b, 'p')
          };
        }
      },
      {
        name: 'Ação fora do conjunto didático é rejeitada',
        expected: { ok: false, kind: 'runtime', mentionsDidacticSet: true },
        run() {
          const runtime = createRuntime();
          const response = runtime.run({ type: 'exec', code: 'print(1)' });
          return {
            ok: response.ok,
            kind: response.error?.kind || null,
            mentionsDidacticSet: /conjunto didático/i.test(response.error?.message || '')
          };
        }
      }
    ]
  },
  {
    id: 'runtime-visibility',
    name: 'Runtime · encapsulamento e property',
    description:
      'Name mangling, acesso privado bloqueado, convenção protegida, property com getter/setter e property somente leitura.',
    cases: [
      {
        name: 'Setter da property limita o volume a 100',
        expected: 100,
        run() {
          const runtime = createRuntime();
          runtime.run({ type: 'instantiate', className: 'Fone', args: [50], target: 'f' });
          runtime.run({ type: 'set', target: 'f', attr: 'volume', value: 200 });
          return runtime.run({ type: 'get', target: 'f', attr: 'volume' }).result;
        }
      },
      {
        name: 'Setter da property limita o volume a 0',
        expected: 0,
        run() {
          const runtime = createRuntime();
          runtime.run({ type: 'instantiate', className: 'Fone', args: [50], target: 'f' });
          runtime.run({ type: 'set', target: 'f', attr: 'volume', value: -30 });
          return runtime.run({ type: 'get', target: 'f', attr: 'volume' }).result;
        }
      },
      {
        name: 'Acesso externo a __volume é bloqueado com explicação de name mangling',
        expected: { ok: false, kind: 'permission', explainsMangling: true },
        run() {
          const runtime = createRuntime();
          runtime.run({ type: 'instantiate', className: 'Fone', args: [50], target: 'f' });
          const response = runtime.run({ type: 'get', target: 'f', attr: '__volume' });
          return {
            ok: response.ok,
            kind: response.error?.kind || null,
            explainsMangling: /name mangling/i.test(response.error?.message || '')
          };
        }
      },
      {
        name: 'Acesso ao nome já desfigurado _Fone__volume também é bloqueado',
        expected: { ok: false, kind: 'permission' },
        run() {
          const runtime = createRuntime();
          runtime.run({ type: 'instantiate', className: 'Fone', args: [50], target: 'f' });
          const response = runtime.run({ type: 'get', target: 'f', attr: '_Fone__volume' });
          return { ok: response.ok, kind: response.error?.kind || null };
        }
      },
      {
        name: 'Atributo protegido é lido com aviso didático',
        expected: { ok: true, value: 12, warning: true },
        run() {
          const runtime = createRuntime();
          runtime.run({ type: 'instantiate', className: 'Fone', args: [50], target: 'f' });
          const response = runtime.run({ type: 'get', target: 'f', attr: '_garantia' });
          return {
            ok: response.ok,
            value: response.result,
            warning: response.events.some((event) => event.type === 'warning')
          };
        }
      },
      {
        name: 'aumentar(10) reutiliza a property e respeita o limite',
        expected: { result: 100, volume: 100 },
        run() {
          const runtime = createRuntime();
          runtime.run({ type: 'instantiate', className: 'Fone', args: [95], target: 'f' });
          const response = runtime.run({ type: 'call', target: 'f', method: 'aumentar', args: [10] });
          return {
            result: response.result,
            volume: runtime.run({ type: 'get', target: 'f', attr: 'volume' }).result
          };
        }
      },
      {
        name: 'Property sem setter rejeita a escrita',
        expected: { ok: false, kind: 'attribute', readOnly: true, getter: 7 },
        run() {
          const runtime = new Runtime({
            classes: [
              {
                name: 'SomenteLeitura',
                bases: ['object'],
                properties: {
                  valor: { get: { fn: () => 7 } }
                }
              }
            ]
          });
          runtime.run({ type: 'instantiate', className: 'SomenteLeitura', target: 's' });
          const before = runtime.run({ type: 'get', target: 's', attr: 'valor' });
          const response = runtime.run({ type: 'set', target: 's', attr: 'valor', value: 9 });
          return {
            ok: response.ok,
            kind: response.error?.kind || null,
            readOnly: /somente leitura/i.test(response.error?.message || ''),
            getter: before.result
          };
        }
      },
      {
        name: 'O setter emite evento de property e altera o valor interno',
        expected: { result: 80, types: ['set', 'property', 'set'], volume: 80 },
        run() {
          const runtime = createRuntime();
          runtime.run({ type: 'instantiate', className: 'Fone', args: [50], target: 'f' });
          const response = runtime.run({ type: 'set', target: 'f', attr: 'volume', value: 80 });
          return {
            result: response.result,
            types: eventTypes(response),
            volume: runtime.run({ type: 'get', target: 'f', attr: 'volume' }).result
          };
        }
      }
    ]
  },
  {
    id: 'runtime-mro',
    name: 'Runtime · herança, super() e MRO C3',
    description:
      'Linearização de Carro/Caminhao/Aluno, sobrescrita, encadeamento cooperativo, diamante e hierarquia inconsistente.',
    cases: [
      {
        name: 'MRO de Aluno(Pessoa, Corredor) é [Aluno, Pessoa, Corredor, object]',
        expected: ['Aluno', 'Pessoa', 'Corredor', 'object'],
        run() {
          return createRuntime().mroOf('Aluno');
        }
      },
      {
        name: 'MRO de Caminhao é [Caminhao, Carro, Veiculo, object]',
        expected: ['Caminhao', 'Carro', 'Veiculo', 'object'],
        run() {
          return createRuntime().mroOf('Caminhao');
        }
      },
      {
        name: 'Caminhao reutiliza Carro e define 6 rodas',
        expected: { rodas: 6, placa: 'CAM-0000', andar: 'andei de carro carregando areia' },
        run() {
          const runtime = createRuntime();
          runtime.run({ type: 'instantiate', className: 'Caminhao', args: ['areia'], target: 'cam' });
          return {
            rodas: runtime.run({ type: 'get', target: 'cam', attr: 'rodas' }).result,
            placa: runtime.run({ type: 'get', target: 'cam', attr: 'placa' }).result,
            andar: runtime.run({ type: 'call', target: 'cam', method: 'andar' }).result
          };
        }
      },
      {
        name: 'super() percorre a MRO do diamante na ordem D → B → C → A',
        expected: 'D>B>C>A',
        run() {
          const cls = (name, bases, fn) => ({ name, bases, methods: { f: { fn } } });
          const runtime = new Runtime({
            classes: [
              cls('A', ['object'], () => 'A'),
              cls('B', ['A'], (rt, self, args, ctx) => `B>${ctx.super('f', [])}`),
              cls('C', ['A'], (rt, self, args, ctx) => `C>${ctx.super('f', [])}`),
              cls('D', ['B', 'C'], (rt, self, args, ctx) => `D>${ctx.super('f', [])}`)
            ]
          });
          runtime.run({ type: 'instantiate', className: 'D', target: 'd' });
          return runtime.run({ type: 'call', target: 'd', method: 'f' }).result;
        }
      },
      {
        name: 'Hierarquia inconsistente é detectada como erro de MRO',
        expected: { name: 'DidacticError', kind: 'mro', mentionsLinearization: true },
        run() {
          try {
            new Runtime({
              classes: [
                { name: 'A', bases: ['object'] },
                { name: 'B', bases: ['object'] },
                { name: 'C', bases: ['A', 'B'] },
                { name: 'D', bases: ['B', 'A'] },
                { name: 'E', bases: ['C', 'D'] }
              ]
            });
            return { name: null, kind: null, mentionsLinearization: false };
          } catch (error) {
            return {
              name: error.constructor.name,
              kind: error.kind || null,
              mentionsLinearization: /MRO|lineariza/i.test(error.message)
            };
          }
        }
      },
      {
        name: 'isSubclass reconhece a herança indireta',
        expected: [true, true, false],
        run() {
          const runtime = createRuntime();
          return [
            runtime.isSubclass('Aluno', 'Pessoa'),
            runtime.isSubclass('Aluno', 'Corredor'),
            runtime.isSubclass('Corredor', 'Pessoa')
          ];
        }
      }
    ]
  },
  {
    id: 'runtime-gc',
    name: 'Runtime · aliases, referências e coleta',
    description:
      'Contagem de referências, sobrevivência por alias, coleta da última referência, ciclo inalcançável e alcance por atributo.',
    cases: [
      {
        name: 'Alias mantém a instância viva depois da remoção da variável original',
        expected: { alive: true, collected: 0 },
        run() {
          const runtime = createRuntime();
          runtime.run({ type: 'instantiate', className: 'Pessoa', args: ['Ana', 30], target: 'p' });
          runtime.run({ type: 'alias', from: 'p', to: 'q' });
          runtime.run({ type: 'delete', variable: 'p' });
          runtime.run({ type: 'gc' });
          return { alive: Boolean(findObject(runtime, 'Pessoa')), collected: runtime.collected.length };
        }
      },
      {
        name: 'Sem referências, a instância é coletada',
        expected: { collected: 1, className: 'Pessoa', heap: 0 },
        run() {
          const runtime = createRuntime();
          runtime.run({ type: 'instantiate', className: 'Pessoa', args: ['Ana', 30], target: 'p' });
          runtime.run({ type: 'delete', variable: 'p' });
          runtime.run({ type: 'gc' });
          return {
            collected: runtime.collected.length,
            className: runtime.collected[0]?.className || null,
            heap: runtime.heap.size
          };
        }
      },
      {
        name: 'Ciclo inalcançável é removido pela marcação',
        expected: { collected: 2, classes: ['list', 'list'], heap: 0 },
        run() {
          const runtime = createRuntime();
          const a = runtime.seedList([]);
          const b = runtime.seedList([]);
          runtime.listAppend(a, b);
          runtime.listAppend(b, a);
          runtime.seedGlobal('a', a);
          runtime.seedGlobal('b', b);
          runtime.run({ type: 'delete', variable: 'a' });
          runtime.run({ type: 'delete', variable: 'b' });
          runtime.run({ type: 'gc' });
          return {
            collected: runtime.collected.length,
            classes: runtime.collected.map((entry) => entry.className),
            heap: runtime.heap.size
          };
        }
      },
      {
        name: 'Objeto alcançável por atributo não é coletado',
        expected: { collected: 0, friendAlive: true },
        run() {
          const runtime = createRuntime();
          runtime.run({ type: 'instantiate', className: 'Pessoa', args: ['Ana', 30], target: 'p' });
          runtime.run({ type: 'instantiate', className: 'Pessoa', args: ['Bia', 25], target: 'q' });
          runtime.run({ type: 'set', target: 'p', attr: 'amiga', value: '@q' });
          runtime.run({ type: 'delete', variable: 'q' });
          runtime.run({ type: 'gc' });
          const p = globalObject(runtime, 'p');
          return {
            collected: runtime.collected.length,
            friendAlive: Boolean(p?.attrs?.amiga && runtime.heap.get(Number(p.attrs.amiga.slice(4))))
          };
        }
      },
      {
        name: 'Contagem de referências reflete variáveis e aliases',
        expected: { count: 2, aliases: ['p', 'q'] },
        run() {
          const runtime = createRuntime();
          runtime.run({ type: 'instantiate', className: 'Pessoa', args: ['Ana', 30], target: 'p' });
          runtime.run({ type: 'alias', from: 'p', to: 'q' });
          const object = runtime.inspectState().heap.find((item) => item.className === 'Pessoa');
          return { count: object.refCount, aliases: object.aliases };
        }
      }
    ]
  },
  {
    id: 'runtime-protocols',
    name: 'Runtime · protocolos e dunders',
    description:
      'str(), repr(), ==, +, len() e < acionando métodos especiais, incluindo eventos de protocolo.',
    cases: [
      {
        name: 'str(carro) aciona __str__',
        expected: 'Carro ABC-1234 com 4 rodas',
        run() {
          const runtime = createRuntime();
          makeCar(runtime, 'ABC-1234', 'c');
          return runtime.run({ type: 'protocol', op: 'str', a: 'c' }).result;
        }
      },
      {
        name: 'repr(carro) aciona __repr__',
        expected: "Carro(placa='ABC-1234', rodas=4)",
        run() {
          const runtime = createRuntime();
          makeCar(runtime, 'ABC-1234', 'c');
          return runtime.run({ type: 'protocol', op: 'repr', a: 'c' }).result;
        }
      },
      {
        name: 'Igualdade compara placa e rodas, não identidade',
        expected: [true, false, true],
        run() {
          const runtime = createRuntime();
          makeCar(runtime, 'IGUAL', 'a');
          makeCar(runtime, 'IGUAL', 'b');
          makeCar(runtime, 'OUTRO', 'c');
          return [
            runtime.run({ type: 'protocol', op: 'eq', a: 'a', b: 'b' }).result,
            runtime.run({ type: 'protocol', op: 'eq', a: 'a', b: 'c' }).result,
            runtime.run({ type: 'protocol', op: 'eq', a: 'a', b: 'a' }).result
          ];
        }
      },
      {
        name: 'Soma de dois carros aciona __add__ e soma as rodas',
        expected: 8,
        run() {
          const runtime = createRuntime();
          makeCar(runtime, 'A', 'a');
          makeCar(runtime, 'B', 'b');
          return runtime.run({ type: 'protocol', op: 'add', a: 'a', b: 'b' }).result;
        }
      },
      {
        name: 'len(garagem) aciona __len__ e devolve 3',
        expected: 3,
        run() {
          const runtime = createRuntime();
          const garage = runtime.seedInstance('Garagem', [], 'g');
          for (const plate of ['A', 'B', 'C']) {
            const car = runtime.seedInstance('Carro', [plate]);
            runtime.seedCall(garage, 'estacionar', [car]);
          }
          return runtime.run({ type: 'protocol', op: 'len', a: 'g' }).result;
        }
      },
      {
        name: '__lt__ customizado responde ao protocolo de ordenação',
        expected: [true, false],
        run() {
          const runtime = new Runtime({
            classes: [
              {
                name: 'Ponto',
                bases: ['object'],
                methods: {
                  __init__: {
                    fn: (rt, self, args, ctx) => {
                      rt.setAttr(self, 'x', args[0], ctx);
                      return null;
                    }
                  },
                  __lt__: {
                    fn: (rt, self, args, ctx) =>
                      rt.getAttr(self, 'x', ctx) < rt.getAttr(args[0], 'x')
                  }
                }
              }
            ]
          });
          runtime.run({ type: 'instantiate', className: 'Ponto', args: [1], target: 'a' });
          runtime.run({ type: 'instantiate', className: 'Ponto', args: [2], target: 'b' });
          return [
            runtime.run({ type: 'protocol', op: 'lt', a: 'a', b: 'b' }).result,
            runtime.run({ type: 'protocol', op: 'lt', a: 'b', b: 'a' }).result
          ];
        }
      },
      {
        name: 'O protocolo emite evento próprio no trace',
        expected: { type: 'protocol', op: 'len', result: 3 },
        run() {
          const runtime = createRuntime();
          const garage = runtime.seedInstance('Garagem', [], 'g');
          for (const plate of ['A', 'B', 'C']) {
            runtime.seedCall(garage, 'estacionar', [runtime.seedInstance('Carro', [plate])]);
          }
          const response = runtime.run({ type: 'protocol', op: 'len', a: 'g' });
          const event = response.events.find((item) => item.type === 'protocol');
          return { type: event?.type || null, op: event?.data?.op || null, result: response.result };
        }
      }
    ]
  },
  {
    id: 'runtime-exceptions',
    name: 'Runtime · exceções e tryCall',
    description:
      'raise, exceção não capturada, captura exata, captura por superclasse, finally no sucesso e no erro.',
    cases: [
      {
        name: 'sacar(150) sem captura termina em SaldoInsuficienteError e preserva o saldo',
        expected: { ok: false, kind: 'exception', className: 'SaldoInsuficienteError', saldo: 100 },
        run() {
          const runtime = createRuntime();
          runtime.run({ type: 'instantiate', className: 'Conta', args: [100], target: 'c' });
          const response = runtime.run({ type: 'call', target: 'c', method: 'sacar', args: [150] });
          return {
            ok: response.ok,
            kind: response.error?.kind || null,
            className: response.error?.className || null,
            saldo: runtime.run({ type: 'get', target: 'c', attr: 'saldo' }).result
          };
        }
      },
      {
        name: 'tryCall captura pela classe exata e executa finally',
        expected: {
          ok: true,
          caughtBy: 'SaldoInsuficienteError',
          finally: true,
          saldo: 100
        },
        run() {
          const runtime = createRuntime();
          runtime.run({ type: 'instantiate', className: 'Conta', args: [100], target: 'c' });
          const response = runtime.run({
            type: 'tryCall',
            target: 'c',
            method: 'sacar',
            args: [150],
            catch: ['SaldoInsuficienteError'],
            finally: true
          });
          return {
            ok: response.ok,
            caughtBy: response.result?.caughtBy || null,
            finally: response.events.some((event) => event.type === 'finally'),
            saldo: runtime.run({ type: 'get', target: 'c', attr: 'saldo' }).result
          };
        }
      },
      {
        name: 'tryCall captura a exceção pela superclasse Exception',
        expected: { caughtBy: 'Exception', className: 'SaldoInsuficienteError' },
        run() {
          const runtime = createRuntime();
          runtime.run({ type: 'instantiate', className: 'Conta', args: [100], target: 'c' });
          const response = runtime.run({
            type: 'tryCall',
            target: 'c',
            method: 'sacar',
            args: [150],
            catch: ['Exception'],
            finally: true
          });
          return {
            caughtBy: response.result?.caughtBy || null,
            className: response.result?.className || null
          };
        }
      },
      {
        name: 'finally executa no sucesso e o saque válido desconta o saldo',
        expected: { result: 50, finallyPhase: 'success', saldo: 50 },
        run() {
          const runtime = createRuntime();
          runtime.run({ type: 'instantiate', className: 'Conta', args: [100], target: 'c' });
          const response = runtime.run({
            type: 'tryCall',
            target: 'c',
            method: 'sacar',
            args: [50],
            finally: true
          });
          const finallyEvent = response.events.find((event) => event.type === 'finally');
          return {
            result: response.result,
            finallyPhase: finallyEvent?.data?.phase || null,
            saldo: runtime.run({ type: 'get', target: 'c', attr: 'saldo' }).result
          };
        }
      },
      {
        name: 'finally executa antes de uma exceção não capturada continuar',
        expected: { ok: false, className: 'SaldoInsuficienteError', finallyPhase: 'uncaught' },
        run() {
          const runtime = createRuntime();
          runtime.run({ type: 'instantiate', className: 'Conta', args: [100], target: 'c' });
          const response = runtime.run({
            type: 'tryCall',
            target: 'c',
            method: 'sacar',
            args: [150],
            catch: [],
            finally: true
          });
          const finallyEvent = response.events.find((event) => event.type === 'finally');
          return {
            ok: response.ok,
            className: response.error?.className || null,
            finallyPhase: finallyEvent?.data?.phase || null
          };
        }
      },
      {
        name: 'A exceção customizada carrega saldo, valor e mensagem',
        expected: { saldo: 100, valor: 150, message: 'Saldo insuficiente: saldo R$ 100, saque R$ 150' },
        run() {
          const runtime = createRuntime();
          runtime.run({ type: 'instantiate', className: 'Conta', args: [100], target: 'c' });
          runtime.run({ type: 'call', target: 'c', method: 'sacar', args: [150] });
          const exception = findObject(runtime, 'SaldoInsuficienteError');
          return {
            saldo: exception?.attrs?.saldo ?? null,
            valor: exception?.attrs?.valor ?? null,
            message: exception?.attrs?.message ?? null
          };
        }
      }
    ]
  },
  {
    id: 'runtime-builtins',
    name: 'Runtime · built-ins didáticos',
    description:
      'Métodos de string, lista e dicionário, type(), dir(), len() e rejeição de operações fora do conjunto.',
    cases: [
      {
        name: 'upper() devolve nova string e não altera a original',
        expected: { result: 'PYTHON', original: 'python' },
        run() {
          const runtime = createRuntime();
          runtime.seedGlobal('texto', 'python');
          const response = runtime.run({ type: 'builtin', name: 'upper', target: 'texto' });
          return { result: response.result, original: runtime.globals.get('texto') };
        }
      },
      {
        name: 'append() muta a lista no lugar e retorna None',
        expected: { result: null, length: 4, items: '1, 2, 3, 4' },
        run() {
          const runtime = createRuntime();
          runtime.seedGlobal('numeros', runtime.seedList([1, 2, 3]));
          const response = runtime.run({ type: 'builtin', name: 'append', target: 'numeros', args: [4] });
          const list = globalObject(runtime, 'numeros');
          return { result: response.result, length: list.items.length, items: list.items.join(', ') };
        }
      },
      {
        name: 'type() e dir() inspecionam o valor',
        expected: { type: 'str', dirIncludesUpper: true, dirCount: 11 },
        run() {
          const runtime = createRuntime();
          runtime.seedGlobal('texto', 'python');
          const type = runtime.run({ type: 'builtin', name: 'type', target: 'texto' });
          const dir = runtime.run({ type: 'builtin', name: 'dir', target: 'texto' });
          return {
            type: type.result,
            dirIncludesUpper: dir.result.includes('upper'),
            dirCount: dir.result.length
          };
        }
      },
      {
        name: 'len() funciona para string, lista e dicionário',
        expected: [6, 3, 2],
        run() {
          const runtime = createRuntime();
          runtime.seedGlobal('texto', 'python');
          runtime.seedGlobal('lista', runtime.seedList([1, 2, 3]));
          runtime.seedGlobal('dicionario', runtime.seedDict([['a', 1], ['b', 2]]));
          return [
            runtime.run({ type: 'builtin', name: 'len', target: 'texto' }).result,
            runtime.run({ type: 'builtin', name: 'len', target: 'lista' }).result,
            runtime.run({ type: 'builtin', name: 'len', target: 'dicionario' }).result
          ];
        }
      },
      {
        name: 'Métodos de dicionário leem chaves e valores',
        expected: { keys: ['a', 'b'], values: [1, 2], get: 2 },
        run() {
          const runtime = createRuntime();
          runtime.seedGlobal('d', runtime.seedDict([['a', 1], ['b', 2]]));
          return {
            keys: runtime.run({ type: 'builtin', name: 'keys', target: 'd' }).result,
            values: runtime.run({ type: 'builtin', name: 'values', target: 'd' }).result,
            get: runtime.run({ type: 'builtin', name: 'get', target: 'd', args: ['b'] }).result
          };
        }
      },
      {
        name: 'Built-in fora do conjunto didático é rejeitado',
        expected: { ok: false, kind: 'runtime', mentionsDidacticSet: true },
        run() {
          const runtime = createRuntime();
          runtime.seedGlobal('texto', 'python');
          const response = runtime.run({ type: 'builtin', name: 'open', target: 'texto' });
          return {
            ok: response.ok,
            kind: response.error?.kind || null,
            mentionsDidacticSet: /didátic/i.test(response.error?.message || '')
          };
        }
      }
    ]
  },
  {
    id: 'models',
    name: 'Modelos didáticos e código-fonte',
    description:
      'Os onze modelos curados têm fonte anotada, métodos, classes base e comportamentos esperados.',
    cases: [
      {
        name: 'Todos os modelos curados estão registrados na ordem didática',
        expected: requiredModels,
        run() {
          return modelDefs.map((model) => model.name);
        }
      },
      {
        name: 'Todo modelo tem fonte anotada e pelo menos um comportamento',
        expected: true,
        run() {
          return modelDefs.every(
            (model) =>
              typeof model.source === 'string' &&
              model.source.includes('class ') &&
              Object.keys(model.annotations || {}).length >= 2 &&
              (Object.keys(model.methods || {}).length > 0 || Object.keys(model.properties || {}).length > 0)
          );
        }
      },
      {
        name: 'Automovel expõe placa, get_placa e dirigir',
        expected: { source: true, methods: ['__init__', 'dirigir', 'get_placa'], defaultPlate: true },
        run() {
          const model = modelDefs.find((item) => item.name === 'Automovel');
          const runtime = createRuntime();
          runtime.run({ type: 'instantiate', className: 'Automovel', target: 'a' });
          return {
            source: model.source.includes('class Automovel') && model.source.includes('def dirigir'),
            methods: Object.keys(model.methods).sort(),
            defaultPlate: runtime.run({ type: 'get', target: 'a', attr: 'placa' }).result === 'XX-123'
          };
        }
      },
      {
        name: 'Fone declara property volume com getter e setter',
        expected: { hasGetter: true, hasSetter: true, sourceHasMangling: true },
        run() {
          const model = modelDefs.find((item) => item.name === 'Fone');
          return {
            hasGetter: Boolean(model.properties?.volume?.get),
            hasSetter: Boolean(model.properties?.volume?.set),
            sourceHasMangling: model.source.includes('self.__volume')
          };
        }
      },
      {
        name: 'Conta levanta SaldoInsuficienteError no código-fonte e no runtime',
        expected: { sourceRaises: true, error: true },
        run() {
          const model = modelDefs.find((item) => item.name === 'Conta');
          const runtime = createRuntime();
          runtime.run({ type: 'instantiate', className: 'Conta', args: [100], target: 'c' });
          const response = runtime.run({ type: 'call', target: 'c', method: 'sacar', args: [150] });
          return {
            sourceRaises: model.source.includes('raise SaldoInsuficienteError'),
            error: response.error?.className === 'SaldoInsuficienteError'
          };
        }
      },
      {
        name: 'Herança dos modelos produz as MROs didáticas',
        expected: {
          aluno: ['Aluno', 'Pessoa', 'Corredor', 'object'],
          carro: ['Carro', 'Veiculo', 'object'],
          caminhao: ['Caminhao', 'Carro', 'Veiculo', 'object']
        },
        run() {
          const runtime = createRuntime();
          return {
            aluno: runtime.mroOf('Aluno'),
            carro: runtime.mroOf('Carro'),
            caminhao: runtime.mroOf('Caminhao')
          };
        }
      }
    ]
  },
  {
    id: 'stations',
    name: 'Estações guiadas e missões',
    description:
      'Metadados das sete estações, cenário inicial, ações rápidas e critérios de conclusão. Cada caso cria um runtime novo.',
    cases: [
      {
        name: 'As sete estações têm missão, conceito, ações e notas de Python 2',
        expected: {
          count: 7,
          ids: [1, 2, 3, 4, 5, 6, 7],
          missionIds: ['st1', 'st2', 'st3', 'st4', 'st5', 'st6', 'st7'],
          allHaveSeven: true,
          allHaveLegacy: true,
          allHaveConcept: true,
          allHaveActions: true,
          allHaveMission: true
        },
        run() {
          return stationMetadata;
        }
      },
      ...stations.map((station) => ({
        name: `Estação ${station.id} · ${station.title}: a sequência conclui a missão`,
        expected: true,
        run() {
          const { missionDone } = quickRun(station);
          return missionDone;
        }
      })),
      {
        name: 'Reiniciar o cenário recria o estado inicial sem compartilhar heap',
        expected: { firstGlobals: ['p1', 'p2'], total: 2, secondHeap: 2, isolated: true },
        run() {
          const station = stations.find((item) => item.id === 3);
          const first = createStationRuntime(station);
          first.run({ type: 'instantiate', className: 'Pessoa', args: ['Carla', 22] });
          const second = createStationRuntime(station);
          return {
            firstGlobals: [...first.globals.keys()].filter((name) => name.startsWith('p')),
            total: second.run({ type: 'get', target: 'p1', attr: 'total' }).result,
            secondHeap: second.heap.size,
            isolated: first.heap.size !== second.heap.size
          };
        }
      }
    ]
  },
  {
    id: 'workbench',
    name: 'Bancada livre e missões',
    description:
      'Experimentos livres com classes curadas: instância e método, alias e coleta, garagem e exceção sob controle.',
    cases: [
      {
        name: 'Missão 1: criar meu_carro e dirigir',
        expected: true,
        run() {
          const runtime = createFreeRuntime();
          runtime.run({
            type: 'instantiate',
            className: 'Automovel',
            args: ['ABC-1234'],
            target: 'meu_carro'
          });
          runtime.run({ type: 'call', target: 'meu_carro', method: 'dirigir', args: [60] });
          return evaluateMission(freeMissions.find((mission) => mission.id === 'free1'), runtime);
        }
      },
      {
        name: 'Missão 2: alias mantém vivo e a última referência permite coletar',
        expected: true,
        run() {
          const runtime = createFreeRuntime();
          runtime.run({ type: 'instantiate', className: 'Pessoa', args: ['Ana', 20], target: 'p' });
          runtime.run({ type: 'alias', from: 'p', to: 'q' });
          runtime.run({ type: 'delete', variable: 'p' });
          runtime.run({ type: 'gc' });
          const alive = runtime.heap.size === 1;
          runtime.run({ type: 'delete', variable: 'q' });
          runtime.run({ type: 'gc' });
          return (
            alive &&
            evaluateMission(freeMissions.find((mission) => mission.id === 'free2'), runtime)
          );
        }
      },
      {
        name: 'Missão 3: estacionar três carros e obter len = 3',
        expected: true,
        run() {
          const runtime = createFreeRuntime();
          const garage = runtime.run({ type: 'instantiate', className: 'Garagem', target: 'garagem' }).result;
          for (const plate of ['A-1', 'B-2', 'C-3']) {
            runtime.run({ type: 'instantiate', className: 'Carro', args: [plate], target: `carro_${plate[0]}` });
          }
          for (const target of ['carro_A', 'carro_B', 'carro_C']) {
            runtime.run({ type: 'call', target: 'garagem', method: 'estacionar', args: [`@${target}`] });
          }
          runtime.run({ type: 'protocol', op: 'len', a: 'garagem' });
          return Boolean(garage) && evaluateMission(freeMissions.find((mission) => mission.id === 'free3'), runtime);
        }
      },
      {
        name: 'Missão 4: capturar SaldoInsuficienteError e manter o saldo',
        expected: true,
        run() {
          const runtime = createFreeRuntime();
          runtime.run({ type: 'instantiate', className: 'Conta', args: [100], target: 'conta' });
          runtime.run({
            type: 'tryCall',
            target: 'conta',
            method: 'sacar',
            args: [150],
            catch: ['SaldoInsuficienteError'],
            finally: true
          });
          return evaluateMission(freeMissions.find((mission) => mission.id === 'free4'), runtime);
        }
      },
      {
        name: 'A bancada oferece apenas o conjunto curado de classes',
        expected: { count: 11, includesConta: true, excludesPyodide: true },
        run() {
          const runtime = createFreeRuntime();
          const userClasses = runtime
            .classNames()
            .filter((name) => !runtime.classDefs.get(name)?.builtin);
          return {
            count: userClasses.length,
            includesConta: userClasses.includes('Conta'),
            excludesPyodide: !userClasses.includes('Pyodide')
          };
        }
      }
    ]
  },
  {
    id: 'snapshots',
    name: 'Snapshots, replay e determinismo',
    description:
      'Serialização, restauração, igualdade de snapshots e reaplicação determinística de uma sequência de ações.',
    cases: [
      {
        name: 'Restaurar um snapshot e ler o estado produz o mesmo snapshot',
        expected: { placa: 'SNAP-1', equal: true },
        run() {
          const runtime = createRuntime();
          runtime.run({ type: 'instantiate', className: 'Carro', args: ['SNAP-1'], target: 'c' });
          runtime.run({ type: 'call', target: 'c', method: 'andar' });
          const snapshot = runtime.toSnapshot();
          const restored = restoreRuntime(Runtime, createModels(), cloneSnapshot(snapshot));
          const equal = snapshotsEqual(snapshot, restored.toSnapshot());
          const placa = restored.run({ type: 'get', target: 'c', attr: 'placa' }).result;
          return { placa, equal };
        }
      },
      {
        name: 'Serialize e parse de snapshot preservam o conteúdo',
        expected: true,
        run() {
          const runtime = createRuntime();
          runtime.run({ type: 'instantiate', className: 'Fone', args: [50], target: 'f' });
          const snapshot = runtime.toSnapshot();
          const parsed = parseSnapshot(serializeSnapshot(snapshot));
          return snapshotsEqual(snapshot, parsed);
        }
      },
      {
        name: 'A mesma sequência de ações produz o mesmo snapshot final',
        expected: true,
        run() {
          const actions = [
            { type: 'instantiate', className: 'Pessoa', args: ['Ana', 20], target: 'p' },
            { type: 'call', target: 'p', method: 'aniversario' },
            { type: 'alias', from: 'p', to: 'q' },
            { type: 'set', target: 'q', attr: 'nome', value: 'Ana Maria' },
            { type: 'instantiate', className: 'Carro', args: ['DET-1'], target: 'c' },
            { type: 'protocol', op: 'add', a: 'c', b: 'c' }
          ];
          const run = () => {
            const runtime = createRuntime();
            for (const action of actions) runtime.run(action);
            return runtime.toSnapshot();
          };
          return snapshotsEqual(run(), run());
        }
      },
      {
        name: 'Snapshot em versão desconhecida é rejeitado',
        expected: { name: 'DidacticError', kind: 'runtime', mentionsVersion: true },
        run() {
          try {
            parseSnapshot(JSON.stringify({ version: 99, heap: [], globals: [], classes: [] }));
            return { name: null, kind: null, mentionsVersion: false };
          } catch (error) {
            return {
              name: error.constructor.name,
              kind: error instanceof DidacticError ? error.kind : null,
              mentionsVersion: /versão/i.test(error.message)
            };
          }
        }
      }
    ]
  },
  {
    id: 'content',
    name: 'Conteúdo, créditos e shell estático',
    description:
      'Glossário, notas de Python 2, créditos ao autor, idioma, tema, acessibilidade básica e ausência de recursos externos.',
    cases: [
      {
        name: 'O glossário cobre os conceitos centrais',
        expected: { count: glossary.length, hasObjeto: true, hasMro: true, hasExcecao: true, hasColeta: true },
        run() {
          const terms = glossary.map((entry) => entry.term);
          return {
            count: glossary.length,
            hasObjeto: terms.includes('Objeto'),
            hasMro: terms.includes('MRO'),
            hasExcecao: terms.includes('Exceção'),
            hasColeta: terms.includes('Coleta de lixo')
          };
        }
      },
      {
        name: 'Os créditos identificam o autor, a obra e a adaptação',
        expected: {
          author: 'Prof. Dr. Dilermando Piva Jr.',
          work: 'Python: Orientação a Objetos',
          adaptationMentionsPython3: true,
          disclaimer: true
        },
        run() {
          return {
            author: credits.author,
            work: credits.work,
            adaptationMentionsPython3: /Python 3/.test(credits.adaptation),
            disclaimer: Boolean(credits.disclaimer)
          };
        }
      },
      {
        name: 'As notas de Python 2 cobrem print, input, except e __cmp__',
        expected: { count: python2Notes.length, print: true, input: true, except: true, cmp: true },
        run() {
          const joined = python2Notes.join(' ');
          return {
            count: python2Notes.length,
            print: /print/.test(joined),
            input: /input/.test(joined),
            except: /except/.test(joined),
            cmp: /__cmp__/.test(joined)
          };
        }
      },
      {
        name: 'O shell dos testes declara pt-BR, tema, skip link e manifest',
        expected: { lang: 'pt-BR', theme: true, skipLink: true, manifest: true },
        run() {
          return {
            lang: document.documentElement.lang,
            theme: Boolean(document.querySelector('[data-theme-toggle]')),
            skipLink: Boolean(document.querySelector('.skip-link')),
            manifest: Boolean(document.querySelector('link[rel="manifest"]'))
          };
        }
      },
      {
        name: 'Nenhum recurso externo ou link para PDF é carregado pela página de testes',
        expected: { external: 0, pdfLinks: 0, pdfScripts: 0 },
        run() {
          const resources = [
            ...document.querySelectorAll('script[src]'),
            ...document.querySelectorAll('link[href]'),
            ...document.querySelectorAll('img[src]')
          ];
          const external = resources.filter((node) => {
            const url = new URL(node.getAttribute('src') || node.getAttribute('href'), location.href);
            return url.origin !== location.origin;
          }).length;
          const pdfLinks = [...document.querySelectorAll('a[href]')].filter((node) =>
            /\.pdf($|[?#])/i.test(node.getAttribute('href'))
          ).length;
          const pdfScripts = resources.filter((node) =>
            /\.pdf($|[?#])/i.test(node.getAttribute('src') || node.getAttribute('href') || '')
          ).length;
          return { external, pdfLinks, pdfScripts };
        }
      }
    ]
  }
];

export function createDemoFailureSuite() {
  return {
    id: 'demo-failure',
    name: 'Demonstração · falha proposital',
    description:
      'Este suíte só aparece com ?demo=fail na URL e serve para verificar o resumo e os detalhes de falha do harness.',
    cases: [
      {
        name: 'Este caso falha de propósito: esperado 42, obtido 41',
        expected: 42,
        run: () => 41
      }
    ]
  };
}

export function suiteById(id) {
  return testSuites.find((suite) => suite.id === id) || null;
}
