import { Runtime } from './js/engine/runtime.js';
import { createModels } from './js/labs/models.js';

const mk = () => new Runtime({ classes: createModels() });
const show = (label, r) => console.log(label, r.ok, JSON.stringify(r.result), r.error?.message || '', r.events.map((e) => e.type + ':' + e.message).join(' | '));

let rt = mk();
show('auto default', rt.run({ type: 'instantiate', className: 'Automovel', target: 'a' }));
show('dirigir', rt.run({ type: 'call', target: 'a', method: 'dirigir', args: [60] }));

rt = mk();
show('p1', rt.run({ type: 'instantiate', className: 'Pessoa', args: ['Ana', 30], target: 'p1' }));
show('p2', rt.run({ type: 'instantiate', className: 'Pessoa', args: ['Bia', 25], target: 'p2' }));
show('total p1', rt.run({ type: 'get', target: 'p1', attr: 'total' }));
show('total p2', rt.run({ type: 'get', target: 'p2', attr: 'total' }));
show('alias', rt.run({ type: 'alias', from: 'p1', to: 'apelido' }));
show('delete p1', rt.run({ type: 'delete', variable: 'p1' }));
show('gc alive', rt.run({ type: 'gc' }));
console.log('heap after gc', [...rt.heap.keys()], 'collected', rt.collected);
show('delete alias', rt.run({ type: 'delete', variable: 'apelido' }));
show('gc collect', rt.run({ type: 'gc' }));
console.log('heap after gc2', [...rt.heap.keys()], 'collected', rt.collected);

rt = mk();
show('fone', rt.run({ type: 'instantiate', className: 'Fone', args: [50], target: 'f' }));
show('volume', rt.run({ type: 'get', target: 'f', attr: 'volume' }));
show('set 200', rt.run({ type: 'set', target: 'f', attr: 'volume', value: 200 }));
show('volume now', rt.run({ type: 'get', target: 'f', attr: 'volume' }));
show('private', rt.run({ type: 'get', target: 'f', attr: '__volume' }));
show('mangled private', rt.run({ type: 'get', target: 'f', attr: '_Fone__volume' }));
show('protected', rt.run({ type: 'get', target: 'f', attr: '_garantia' }));
show('aumentar', rt.run({ type: 'call', target: 'f', method: 'aumentar', args: [10] }));

rt = mk();
show('carro1', rt.run({ type: 'instantiate', className: 'Carro', args: ['ABC-1'], target: 'c1' }));
show('carro2', rt.run({ type: 'instantiate', className: 'Carro', args: ['ABC-2'], target: 'c2' }));
show('carro3', rt.run({ type: 'instantiate', className: 'Carro', args: ['ABC-3'], target: 'c3' }));
show('repr c1', rt.run({ type: 'builtin', name: 'repr', target: 'c1' }));
show('str c1', rt.run({ type: 'builtin', name: 'str', target: 'c1' }));
show('eq', rt.run({ type: 'protocol', op: 'eq', a: 'c1', b: 'c2' }));
show('add', rt.run({ type: 'protocol', op: 'add', a: 'c1', b: 'c2' }));
show('garagem', rt.run({ type: 'instantiate', className: 'Garagem', target: 'g' }));
show('estacionar', rt.run({ type: 'call', target: 'g', method: 'estacionar', args: ['@c1'] }));
show('len', rt.run({ type: 'protocol', op: 'len', a: 'g' }));
console.log('inspect carro', rt.inspectState().heap.find((o) => o.className === 'Carro')?.described);

rt = mk();
const c1 = rt.run({ type: 'instantiate', className: 'Carro', args: ['X'], target: 'c1' });
console.log('c1 ref', c1.result);
const caminhao = rt.run({ type: 'instantiate', className: 'Caminhao', args: ['areia'], target: 'cam' });
show('caminhao', caminhao);
console.log('mro caminhao', rt.mroOf('Caminhao'));
show('cam andar', rt.run({ type: 'call', target: 'cam', method: 'andar' }));
show('cam rodas', rt.run({ type: 'get', target: 'cam', attr: 'rodas' }));
console.log('mro aluno', rt.mroOf('Aluno'));
show('aluno', rt.run({ type: 'instantiate', className: 'Aluno', args: ['Ana', 20, 'M1'], target: 'al' }));
show('aluno estudar', rt.run({ type: 'call', target: 'al', method: 'estudar' }));
show('aluno correr', rt.run({ type: 'call', target: 'al', method: 'correr', args: [5] }));

rt = mk();
show('conta', rt.run({ type: 'instantiate', className: 'Conta', args: [100], target: 'cc' }));
show('sacar 150', rt.run({ type: 'call', target: 'cc', method: 'sacar', args: [150] }));
show('tryCall catch', rt.run({ type: 'tryCall', target: 'cc', method: 'sacar', args: [150], catch: ['SaldoInsuficienteError'], finally: true }));
show('tryCall super', rt.run({ type: 'tryCall', target: 'cc', method: 'sacar', args: [150], catch: ['Exception'], finally: true }));
show('sacar 50', rt.run({ type: 'call', target: 'cc', method: 'sacar', args: [50] }));
show('saldo', rt.run({ type: 'get', target: 'cc', attr: 'saldo' }));

rt = mk();
show('s1 upper', rt.run({ type: 'builtin', name: 'upper', target: 'texto' }));
const l = rt.seedList([1, 2, 3]);
rt.seedGlobal('numeros', l);
show('append', rt.run({ type: 'builtin', name: 'append', target: 'numeros', args: [4] }));
show('len', rt.run({ type: 'builtin', name: 'len', target: 'numeros' }));
show('type', rt.run({ type: 'builtin', name: 'type', target: 'numeros' }));
show('dir', rt.run({ type: 'builtin', name: 'dir', target: 'numeros' }));
show('free code', rt.run({ type: 'exec', code: 'print(1)' }));

rt = mk();
show('carro', rt.run({ type: 'instantiate', className: 'Carro', args: ['SNAP'], target: 'c' }));
const snap = rt.toSnapshot();
show('set', rt.run({ type: 'set', target: 'c', attr: 'placa', value: 'NEW' }));
const rt2 = Runtime.fromSnapshot(createModels(), snap);
show('restored get', rt2.run({ type: 'get', target: 'c', attr: 'placa' }));
const snap2 = rt2.toSnapshot();
console.log('snapshot equal after restore', JSON.stringify(snap) === JSON.stringify(snap2));
