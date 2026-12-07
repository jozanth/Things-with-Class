const ok = (entry, predicate = () => true) => Boolean(entry?.ok) && predicate(entry.action, entry);
const failed = (entry, predicate = () => true) => !entry?.ok && predicate(entry.action, entry);
const hasEvent = (entry, type, predicate = () => true) =>
  Boolean(entry?.events?.some((event) => event.type === type && predicate(event)));

const byType = (history, type) => history.filter((entry) => entry.action?.type === type);

const collectEvents = (history) =>
  history.flatMap((entry) => (entry.events || []).filter((event) => event.type === 'gc'));

export const stationMissions = [
  {
    id: 'st1',
    stationId: 1,
    title: 'Provocar mudança e inspeção',
    description:
      'Chame upper() em uma string, append() na lista e use type() ou dir() para inspecionar um valor.',
    steps: [
      'Execute upper() na variável texto.',
      'Execute append(4) na lista numeros.',
      'Execute type() ou dir() em um dos valores.'
    ],
    check(runtime, history) {
      const upper = history.some((entry) => ok(entry, (a) => a.type === 'builtin' && a.name === 'upper'));
      const append = history.some((entry) => ok(entry, (a) => a.type === 'builtin' && a.name === 'append'));
      const inspect = history.some(
        (entry) => ok(entry, (a) => a.type === 'builtin' && (a.name === 'type' || a.name === 'dir'))
      );
      const texto = runtime.globals.get('texto');
      const numeros = runtime.globals.get('numeros');
      const list = numeros ? runtime.heap.get(Number(numeros.slice(4))) : null;
      return upper && append && inspect && texto === 'python' && list?.items?.length === 4;
    }
  },
  {
    id: 'st2',
    stationId: 2,
    title: 'Criar e dirigir um automóvel',
    description: 'Instancie um Automovel com placa ABC-1234 e chame dirigir(60).',
    steps: ['Crie Automovel("ABC-1234") como a2.', 'Chame o método dirigir com o argumento 60.'],
    check(runtime, history) {
      const created = history.some((entry) =>
        ok(entry, (a) => a.type === 'instantiate' && a.className === 'Automovel' && a.args?.[0] === 'ABC-1234')
      );
      const drove = history.some(
        (entry) =>
          ok(entry, (a) => a.type === 'call' && a.method === 'dirigir' && a.args?.[0] === 60) &&
          hasEvent(entry, 'log', (event) => event.message.includes('60 km/h'))
      );
      return created && drove;
    }
  },
  {
    id: 'st3',
    stationId: 3,
    title: 'Alias mantém o objeto vivo',
    description:
      'Crie um alias, remova a variável original, colete (o objeto deve continuar vivo), remova o alias e colete de novo.',
    steps: [
      'Crie o alias p1_alias a partir de p1.',
      'Remova a variável p1 e execute a coleta: o objeto continua no heap.',
      'Remova p1_alias, execute a coleta e veja o objeto marcado como coletado.'
    ],
    check(runtime, history) {
      const alias = history.some((entry) => ok(entry, (a) => a.type === 'alias' && a.from === 'p1'));
      const collects = collectEvents(history);
      const keptWithAlias = collects.some(
        (entry) => !entry.data?.collected?.some((item) => item.className === 'Pessoa')
      );
      const collected = runtime.collected.some((entry) => entry.className === 'Pessoa');
      return alias && keptWithAlias && collected;
    }
  },
  {
    id: 'st4',
    stationId: 4,
    title: 'Proteger o volume',
    description:
      'Defina o volume como 200, tente acessar o atributo privado, leia o protegido e aumente o volume perto do limite.',
    steps: [
      'Defina o volume como 200 e observe o limite de 100.',
      'Tente ler __volume: o acesso externo deve ser negado.',
      'Leia _garantia e observe o aviso de convenção.',
      'Chame aumentar(10) e confirme o retorno 100.'
    ],
    check(runtime, history) {
      const setHigh = history.some(
        (entry) => ok(entry, (a) => a.type === 'set' && a.attr === 'volume' && a.value === 200)
      );
      const denied = history.some(
        (entry) => failed(entry, (a) => a.type === 'get' && a.attr === '__volume') && entry.error?.kind === 'permission'
      );
      const protectedRead = history.some(
        (entry) => ok(entry, (a) => a.type === 'get' && a.attr === '_garantia') && hasEvent(entry, 'warning')
      );
      const increased = history.some(
        (entry) => ok(entry, (a) => a.type === 'call' && a.method === 'aumentar') && entry.result === 100
      );
      return setHigh && denied && protectedRead && increased;
    }
  },
  {
    id: 'st5',
    stationId: 5,
    title: 'Seguir a MRO',
    description:
      'Chame andar() no carro e no caminhão, confira as 6 rodas e observe a MRO de Aluno(Pessoa, Corredor).',
    steps: [
      'Chame carro.andar() e veja a sobrescrita.',
      'Chame caminhao.andar() e veja o encadeamento com super().',
      'Confira caminhao.rodas = 6 e a MRO de Aluno.'
    ],
    check(runtime, history) {
      const carDrove = history.some((entry) => ok(entry, (a) => a.type === 'call' && a.method === 'andar' && a.target === 'carro'));
      const truckDrove = history.some(
        (entry) =>
          ok(entry, (a) => a.type === 'call' && a.method === 'andar' && a.target === 'caminhao') &&
          String(entry.result).includes('carregando')
      );
      const mro = runtime.mroOf('Aluno');
      return (
        carDrove &&
        truckDrove &&
        mro.indexOf('Pessoa') < mro.indexOf('Corredor') &&
        runtime.globals.has('aluno')
      );
    }
  },
  {
    id: 'st6',
    stationId: 6,
    title: 'Acionar protocolos especiais',
    description: 'Use str, repr, ==, + e len para acionar os dunders de Carro e Garagem.',
    steps: [
      'Execute str(carro1) e repr(carro2).',
      'Compare carro1 == carro2 e some carro1 + carro2.',
      'Execute len(garagem) e confirme 3.'
    ],
    check(runtime, history) {
      const protocols = history.filter((entry) => ok(entry, (a) => a.type === 'protocol'));
      const ops = new Set(protocols.map((entry) => entry.action.op));
      const add = protocols.find((entry) => entry.action.op === 'add');
      const len = protocols.find((entry) => entry.action.op === 'len');
      return ops.has('str') && ops.has('repr') && ops.has('eq') && add?.result === 8 && len?.result === 3;
    }
  },
  {
    id: 'st7',
    stationId: 7,
    title: 'Capturar a exceção',
    description:
      'Tente sacar 150 sem captura, repita com tryCall/finally, capture por Exception e faça um saque válido.',
    steps: [
      'Chame sacar(150) e veja a exceção não capturada.',
      'Use tryCall com catch SaldoInsuficienteError e finally.',
      'Capture a mesma exceção com catch Exception.',
      'Saque 50 e confirme o saldo.'
    ],
    check(runtime, history) {
      const uncaught = history.some(
        (entry) => failed(entry, (a) => a.type === 'call' && a.method === 'sacar' && a.args?.[0] === 150) &&
          entry.error?.className === 'SaldoInsuficienteError'
      );
      const caught = history.some(
        (entry) => ok(entry, (a) => a.type === 'tryCall') && hasEvent(entry, 'caught') && hasEvent(entry, 'finally')
      );
      const bySuper = history.some(
        (entry) =>
          ok(entry, (a) => a.type === 'tryCall' && (a.catch || []).includes('Exception')) &&
          hasEvent(entry, 'caught', (event) => event.data?.caughtBy === 'Exception')
      );
      const withdrew = history.some(
        (entry) => ok(entry, (a) => a.type === 'call' && a.method === 'sacar' && a.args?.[0] === 50)
      );
      const conta = runtime.globals.get('conta');
      const saldo = conta ? runtime.heap.get(Number(conta.slice(4)))?.attrs?.saldo : null;
      return uncaught && caught && bySuper && withdrew && saldo === 50;
    }
  }
];

export const freeMissions = [
  {
    id: 'free1',
    title: 'Primeiro experimento',
    description: 'Instancie Automovel como meu_carro e chame dirigir(60).',
    steps: ['Instancie Automovel("ABC-1234") na variável meu_carro.', 'Chame dirigir(60).'],
    check(runtime, history) {
      return history.some(
        (entry) =>
          ok(entry, (a) => a.type === 'instantiate' && a.className === 'Automovel' && a.target === 'meu_carro') &&
          history.some((other) => ok(other, (a) => a.type === 'call' && a.target === 'meu_carro' && a.method === 'dirigir'))
      );
    }
  },
  {
    id: 'free2',
    title: 'Alias, remoção e coleta',
    description: 'Prove que um alias mantém o objeto vivo e que a última referência permite a coleta.',
    steps: [
      'Crie um alias de uma variável que aponta para uma instância.',
      'Remova a variável original e colete: o objeto deve continuar no heap.',
      'Remova o alias, colete e observe o objeto coletado.'
    ],
    check(runtime, history) {
      return (
        history.some((entry) => ok(entry, (a) => a.type === 'alias')) &&
        runtime.collected.some((entry) => entry.className !== 'list' && entry.className !== 'dict')
      );
    }
  },
  {
    id: 'free3',
    title: 'Garagem cheia',
    description: 'Estacione três carros em uma Garagem e confirme len(garagem) = 3.',
    steps: [
      'Instancie uma Garagem.',
      'Instancie três Carro e chame garagem.estacionar(carro) para cada um.',
      'Execute o protocolo len na garagem.'
    ],
    check(runtime, history) {
      const protocols = history.filter((entry) => ok(entry, (a) => a.type === 'protocol' && a.op === 'len'));
      return protocols.some((entry) => entry.result === 3);
    }
  },
  {
    id: 'free4',
    title: 'Exceção sob controle',
    description: 'Crie uma Conta com saldo 100, tente sacar 150 e capture SaldoInsuficienteError.',
    steps: [
      'Instancie Conta(100).',
      'Use tryCall em sacar(150) com catch SaldoInsuficienteError e finally.',
      'Confirme que o saldo continua 100.'
    ],
    check(runtime, history) {
      const caught = history.some(
        (entry) =>
          ok(entry, (a) => a.type === 'tryCall' && a.method === 'sacar') &&
          hasEvent(entry, 'caught') &&
          hasEvent(entry, 'finally')
      );
      const conta = [...runtime.heap.values()].find((object) => object.className === 'Conta');
      return caught && conta?.attrs?.saldo === 100;
    }
  }
];

export function missionById(id) {
  return [...stationMissions, ...freeMissions].find((mission) => mission.id === id) || null;
}

export function evaluateMission(mission, runtime) {
  if (!mission) return false;
  try {
    return Boolean(mission.check(runtime, runtime.history));
  } catch {
    return false;
  }
}
