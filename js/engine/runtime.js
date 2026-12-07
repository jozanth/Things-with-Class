import { DidacticError, DidacticException } from './errors.js';
import { computeMRO, isSubclass } from './mro.js';
import {
  cloneData,
  isPrivateName,
  isProtectedName,
  isRef,
  makeRef,
  mangleName,
  quotePython,
  refId
} from './values.js';

const BUILTIN_CLASSES = [
  { name: 'object', bases: [] },
  { name: 'int', bases: ['object'] },
  { name: 'float', bases: ['object'] },
  { name: 'bool', bases: ['object'] },
  { name: 'str', bases: ['object'] },
  { name: 'list', bases: ['object'] },
  { name: 'dict', bases: ['object'] },
  { name: 'type', bases: ['object'] },
  { name: 'Exception', bases: ['object'] },
  { name: 'ValueError', bases: ['Exception'] },
  { name: 'TypeError', bases: ['Exception'] },
  { name: 'AttributeError', bases: ['Exception'] },
  { name: 'KeyError', bases: ['Exception'] },
  { name: 'IndexError', bases: ['Exception'] },
  { name: 'RuntimeError', bases: ['Exception'] }
];

const STRING_METHODS = [
  'capitalize', 'count', 'endswith', 'find', 'lower', 'replace', 'split',
  'startswith', 'strip', 'title', 'upper'
];
const LIST_METHODS = ['append', 'count', 'extend', 'index', 'insert', 'pop', 'remove'];
const DICT_METHODS = ['get', 'items', 'keys', 'values'];
const OBJECT_METHODS = ['__init__', '__repr__', '__str__'];
const ALLOWED_ACTIONS = new Set([
  'instantiate', 'call', 'get', 'set', 'setClass', 'delete', 'assign', 'alias',
  'gc', 'tryCall', 'builtin', 'protocol', 'log'
]);

function sortedUnique(values) {
  return [...new Set(values)].sort((a, b) => a.localeCompare(b, 'pt-BR'));
}

export class Runtime {
  constructor({ classes = [], globals = {} } = {}) {
    this.classDefs = new Map();
    this.mroCache = new Map();
    this.heap = new Map();
    this.globals = new Map();
    this.stack = [];
    this.step = 0;
    this.seq = 0;
    this.nextId = 1;
    this.collected = [];
    this.history = [];
    this.lastResponse = null;
    this._currentEvents = null;
    this._currentAction = null;
    this._actionLine = null;
    this._silent = 0;
    this._describeDepth = 0;

    for (const def of BUILTIN_CLASSES) this.defineClass({ ...def, builtin: true });
    for (const def of classes) this.defineClass(def);
    for (const [name, value] of Object.entries(globals)) this.globals.set(name, value);
  }

  // ---------- classes ----------
  defineClass(definition) {
    if (!definition || !definition.name) {
      throw new DidacticError('runtime', 'Definição de classe inválida: falta o nome.');
    }
    if (this.classDefs.has(definition.name)) {
      throw new DidacticError('runtime', `A classe '${definition.name}' já existe.`);
    }
    const def = {
      builtin: false,
      bases: ['object'],
      classAttrs: {},
      methods: {},
      properties: {},
      source: '',
      annotations: {},
      legacy: '',
      ...definition
    };
    def.bases = def.bases || ['object'];
    for (const base of def.bases) {
      if (!this.classDefs.has(base)) {
        throw new DidacticError('runtime', `A classe base '${base}' de '${def.name}' não existe.`);
      }
    }
    this.classDefs.set(def.name, def);
    try {
      this.mroCache.delete(def.name);
      const mro = computeMRO(def.name, this.classDefs, this.mroCache);
      def.mro = mro;
    } catch (error) {
      this.classDefs.delete(def.name);
      this.mroCache.clear();
      throw new DidacticError('mro', error.message);
    }
    return def;
  }

  classDef(name) {
    const def = this.classDefs.get(name);
    if (!def) throw new DidacticError('runtime', `A classe '${name}' não existe no laboratório.`);
    return def;
  }

  mroOf(name) {
    return this.classDef(name).mro || computeMRO(name, this.classDefs, this.mroCache);
  }

  classNames() {
    return [...this.classDefs.keys()];
  }

  isSubclass(child, parent) {
    return isSubclass(child, parent, this.classDefs, this.mroCache);
  }

  isInstance(value) {
    if (!isRef(value)) return false;
    return this.heap.get(refId(value))?.kind === 'instance';
  }

  // ---------- heap e eventos ----------
  _newObject(data) {
    const id = this.nextId++;
    const object = { id, kind: 'instance', attrs: {}, ...data };
    this.heap.set(id, object);
    return makeRef(id);
  }

  _object(ref) {
    if (!isRef(ref)) {
      throw new DidacticError('type', 'Era esperada uma instância, mas veio um valor simples.');
    }
    const id = refId(ref);
    const object = this.heap.get(id);
    if (!object) {
      const collected = this.collected.find((entry) => entry.id === id);
      if (collected) {
        throw new DidacticError(
          'collected',
          `O objeto obj#${id} (${collected.className}) já foi coletado e não pode mais ser acessado.`
        );
      }
      throw new DidacticError('runtime', `O objeto obj#${id} não existe no heap.`);
    }
    return object;
  }

  _frame() {
    return this.stack[this.stack.length - 1] || null;
  }

  emit(type, message, data = {}, extra = {}) {
    if (this._silent > 0) return null;
    const frame = this._frame();
    const event = {
      seq: ++this.seq,
      step: this.step,
      type,
      message,
      data: cloneData(data),
      line: extra.line ?? frame?.line ?? this._actionLine ?? null,
      className: extra.className ?? frame?.className ?? null,
      method: extra.method ?? frame?.method ?? null,
      stack: this.stack.map((item) => ({
        className: item.className,
        method: item.method,
        self: item.self,
        line: item.line
      }))
    };
    if (this._currentEvents) this._currentEvents.push(event);
    return event;
  }

  _stackSnapshot() {
    return this.stack.map((item) => ({
      className: item.className,
      method: item.method,
      self: item.self,
      line: item.line
    }));
  }

  // ---------- execução ----------
  run(action) {
    if (!action || typeof action !== 'object' || !action.type) {
      throw new DidacticError('runtime', 'A ação precisa de um campo "type".');
    }
    this.step += 1;
    const events = [];
    const previousEvents = this._currentEvents;
    this._currentEvents = events;
    this._currentAction = action;
    this._actionLine = action.line ?? null;
    let response;
    try {
      const result = this._dispatch(action);
      response = { ok: true, result: result === undefined ? null : result, error: null, events, step: this.step };
    } catch (error) {
      response = this._errorResponse(error, events);
    } finally {
      this._currentEvents = previousEvents;
      this._currentAction = null;
      this._actionLine = null;
    }
    this.history.push({
      action: cloneData(action),
      ok: response.ok,
      step: response.step,
      result: cloneData(response.result),
      error: response.error ? cloneData(response.error) : null,
      events: response.events.map((event) => cloneData(event))
    });
    this.lastResponse = response;
    return response;
  }

  _errorResponse(error, events) {
    if (error instanceof DidacticException) {
      const frames = error.frames || this._stackSnapshot();
      const exception = {
        kind: 'exception',
        className: error.className,
        message: error.message,
        objectId: error.objectId,
        stack: frames
      };
      this.emit(
        'exception',
        `${error.className}: ${error.message}`,
        { className: error.className, message: error.message, objectId: error.objectId },
        { className: error.className }
      );
      this.emit(
        'uncaught',
        `A exceção ${error.className} não foi capturada; a ação terminou em erro.`,
        { className: error.className },
        { className: error.className }
      );
      return { ok: false, result: null, error: exception, events, step: this.step };
    }
    if (error instanceof DidacticError) {
      const detail = {
        kind: error.kind,
        message: error.message,
        stack: error.frames || this._stackSnapshot()
      };
      this.emit('error', error.message, { kind: error.kind });
      return { ok: false, result: null, error: detail, events, step: this.step };
    }
    console.error('Erro inesperado no runtime:', error);
    const message = 'O runtime encontrou um erro interno ao aplicar a ação.';
    this.emit('error', message, { kind: 'runtime' });
    return {
      ok: false,
      result: null,
      error: { kind: 'runtime', message, stack: this._stackSnapshot() },
      events,
      step: this.step
    };
  }

  _dispatch(action) {
    if (!ALLOWED_ACTIONS.has(action.type)) {
      throw new DidacticError(
        'runtime',
        `A ação '${action.type}' não faz parte do conjunto didático permitido. ` +
          'Use os controles da bancada; código Python livre não é executado.'
      );
    }
    switch (action.type) {
      case 'instantiate':
        return this._actionInstantiate(action);
      case 'call':
        return this._actionCall(action);
      case 'get':
        return this._actionGet(action);
      case 'set':
        return this._actionSet(action);
      case 'setClass':
        return this._actionSetClass(action);
      case 'delete':
        return this._actionDelete(action);
      case 'assign':
        return this._actionAssign(action);
      case 'alias':
        return this._actionAlias(action);
      case 'gc':
        return this.collectGarbage();
      case 'tryCall':
        return this._actionTryCall(action);
      case 'builtin':
        return this._actionBuiltin(action);
      case 'protocol':
        return this._actionProtocol(action);
      case 'log':
        this.emit('log', String(action.message ?? ''), { message: action.message });
        return null;
      default:
        throw new DidacticError('runtime', 'Ação desconhecida.');
    }
  }

  _resolveValue(value) {
    if (value && typeof value === 'object' && value.$var) {
      if (!this.globals.has(value.$var)) {
        throw new DidacticError('runtime', `A variável '${value.$var}' não existe.`);
      }
      return this.globals.get(value.$var);
    }
    if (typeof value === 'string' && value.startsWith('@')) {
      const name = value.slice(1);
      if (!this.globals.has(name)) {
        throw new DidacticError('runtime', `A variável '${name}' não existe.`);
      }
      return this.globals.get(name);
    }
    return value;
  }

  // Para operandos de built-ins e protocolos, um nome de variável tem prioridade
  // sobre uma string literal. Literais continuam funcionando quando não há variável.
  _resolveOperand(value) {
    if (typeof value === 'string' && !isRef(value) && this.globals.has(value)) {
      return this.globals.get(value);
    }
    return this._resolveValue(value);
  }

  _resolveTarget(target) {
    if (typeof target === 'number') return { ref: makeRef(target) };
    if (typeof target === 'string') {
      if (isRef(target)) return { ref: target };
      if (/^#\d+$/.test(target)) return { ref: makeRef(Number(target.slice(1))) };
      if (this.globals.has(target)) {
        const value = this.globals.get(target);
        return isRef(value) ? { ref: value, name: target } : { value, name: target };
      }
      if (this.classDefs.has(target)) return { className: target };
    }
    throw new DidacticError(
      'runtime',
      `'${target}' não é uma variável, instância ou classe conhecida.`
    );
  }

  _requireRef(value, context = 'chamada') {
    if (!isRef(value)) {
      throw new DidacticError(
        'type',
        `A ${context} precisa de uma instância de classe, não de um valor simples.`
      );
    }
    this._object(value);
    return value;
  }

  // ---------- ações ----------
  _actionInstantiate(action) {
    const def = this.classDef(action.className);
    const args = (action.args || []).map((value) => this._resolveValue(value));
    const ref = this._instantiate(def.name, args, { target: action.target, line: action.line });
    return ref;
  }

  _instantiate(className, args = [], options = {}) {
    const def = this.classDef(className);
    const ref = this._newObject({ kind: 'instance', className, attrs: {} });
    this.emit(
      'instantiate',
      `Instância de ${className} criada: obj#${refId(ref)}.`,
      { id: refId(ref), className },
      { line: options.line, className }
    );
    try {
      const init = this._findMethod(className, '__init__');
      if (init) this._invoke(ref, '__init__', args, { startAt: init.owner });
      else if (args.length > 0) {
        throw new DidacticError('type', `A classe '${className}' não aceita argumentos no construtor.`);
      }
    } catch (error) {
      this.heap.delete(refId(ref));
      throw error;
    }
    if (options.target) {
      this.globals.set(options.target, ref);
      this.emit(
        'assign',
        `A variável '${options.target}' agora aponta para obj#${refId(ref)}.`,
        { variable: options.target, value: ref }
      );
    }
    return ref;
  }

  _actionCall(action) {
    const target = this._resolveTarget(action.target);
    if (!target.ref) {
      throw new DidacticError('type', 'Só é possível chamar métodos em instâncias.');
    }
    const args = (action.args || []).map((value) => this._resolveValue(value));
    return this._invoke(target.ref, action.method, args, { line: action.line });
  }

  _actionGet(action) {
    const target = this._resolveTarget(action.target);
    if (target.className) {
      return this.readClassAttr(target.className, action.attr);
    }
    if (!target.ref) {
      throw new DidacticError(
        'type',
        `O valor da variável '${target.name}' é simples e não tem o atributo '${action.attr}'.`
      );
    }
    return this.getAttr(target.ref, action.attr, null, { line: action.line });
  }

  _actionSet(action) {
    const value = this._resolveValue(action.value);
    const target = this._resolveTarget(action.target);
    if (target.className) {
      this.writeClassAttr(target.className, action.attr, value);
      return value;
    }
    if (!target.ref) {
      throw new DidacticError('type', 'Só é possível definir atributos em instâncias.');
    }
    return this.setAttr(target.ref, action.attr, value, null, { line: action.line });
  }

  _actionSetClass(action) {
    const value = this._resolveValue(action.value);
    this.writeClassAttr(action.className, action.attr, value);
    return value;
  }

  _actionDelete(action) {
    if (action.variable) {
      if (!this.globals.has(action.variable)) {
        throw new DidacticError('runtime', `A variável '${action.variable}' não existe.`);
      }
      const value = this.globals.get(action.variable);
      this.globals.delete(action.variable);
      this.emit(
        'delete',
        `A variável '${action.variable}' foi removida. O objeto só será coletado se não houver outra referência.`,
        { variable: action.variable, value }
      );
      return null;
    }
    if (action.target && action.attr) {
      const target = this._resolveTarget(action.target);
      if (!target.ref) throw new DidacticError('type', 'Só é possível remover atributos de instâncias.');
      return this.deleteAttr(target.ref, action.attr, null, { line: action.line });
    }
    throw new DidacticError('runtime', 'Informe a variável que deve ser removida.');
  }

  _actionAssign(action) {
    if (!action.variable) throw new DidacticError('runtime', 'Informe o nome da variável.');
    const value = this._resolveValue(action.value);
    if (isRef(value)) this._object(value);
    this.globals.set(action.variable, value);
    this.emit(
      'assign',
      `A variável '${action.variable}' recebeu ${this.describeValue(value)}.`,
      { variable: action.variable, value }
    );
    return value;
  }

  _actionAlias(action) {
    const from = action.from ?? action.source;
    const to = action.to ?? action.targetName;
    if (!from || !to) throw new DidacticError('runtime', 'Informe a variável de origem e o novo nome.');
    if (!this.globals.has(from)) {
      throw new DidacticError('runtime', `A variável '${from}' não existe.`);
    }
    const value = this.globals.get(from);
    this.globals.set(to, value);
    this.emit(
      'alias',
      `'${to}' é um alias de '${from}': as duas apontam para o mesmo objeto ${this.describeValue(value)}.`,
      { from, to, value }
    );
    return value;
  }

  // ---------- atributos ----------
  _findClassAttr(className, attr) {
    for (const current of this.mroOf(className)) {
      const def = this.classDefs.get(current);
      if (def.classAttrs && Object.prototype.hasOwnProperty.call(def.classAttrs, attr)) {
        return { owner: current, value: def.classAttrs[attr] };
      }
    }
    return null;
  }

  _findMethod(className, methodName) {
    for (const current of this.mroOf(className)) {
      const def = this.classDefs.get(current);
      if (def.methods && Object.prototype.hasOwnProperty.call(def.methods, methodName)) {
        return { owner: current, method: def.methods[methodName] };
      }
    }
    return null;
  }

  _findProperty(className, propertyName) {
    for (const current of this.mroOf(className)) {
      const def = this.classDefs.get(current);
      if (def.properties && Object.prototype.hasOwnProperty.call(def.properties, propertyName)) {
        return { owner: current, property: def.properties[propertyName], name: propertyName };
      }
    }
    return null;
  }

  _privateOwner(className, attr) {
    for (const current of this.mroOf(className)) {
      const prefix = `_${current.replace(/^_+/, '')}__`;
      if (attr.startsWith(prefix)) return current;
    }
    return null;
  }

  _accessName(object, attr, ctx, { external = true } = {}) {
    const className = object.className;
    let name = attr;
    if (isPrivateName(attr)) {
      if (external) {
        throw new DidacticError(
          'permission',
          `O atributo '${attr}' é privado. Use um método da classe ${className} ` +
            `(name mangling: '${mangleName(attr, className)}').`
        );
      }
      name = mangleName(attr, ctx?.owner || className);
      return name;
    }
    const owner = this._privateOwner(className, attr);
    if (owner) {
      const internal = !external && ctx?.owner === owner;
      if (!internal) {
        throw new DidacticError(
          'permission',
          `O atributo '${attr}' é privado da classe ${owner} e não deve ser acessado de fora.`
        );
      }
      return attr;
    }
    if (external && isProtectedName(attr)) {
      this.emit(
        'warning',
        `O atributo '${attr}' é protegido apenas por convenção (um underscore). ` +
          'O acesso foi permitido, mas deve ser feito com cuidado.',
        { attr, className }
      );
    }
    return name;
  }

  getAttr(ref, attr, ctx = null, options = {}) {
    const object = this._object(ref);
    if (object.kind !== 'instance') return this._containerAttr(object, attr, ref, options);
    const property = this._findProperty(object.className, attr);
    if (property) {
      const result = this._invokeProperty(ref, property, 'get', []);
      this.emit(
        'get',
        `A property '${attr}' retornou ${this.describeValue(result)}.`,
        { target: ref, attr, value: result, property: true },
        { line: options.line || property.property.get?.line }
      );
      return result;
    }
    const internal = Boolean(ctx && ctx.self === ref);
    const name = this._accessName(object, attr, ctx, { external: !internal });
    if (Object.prototype.hasOwnProperty.call(object.attrs, name)) {
      const value = object.attrs[name];
      this.emit(
        'get',
        `${object.className}.${attr} vale ${this.describeValue(value)}.`,
        { target: ref, attr, value },
        { line: options.line }
      );
      return value;
    }
    const classAttr = this._findClassAttr(object.className, name);
    if (classAttr) {
      this.emit(
        'get',
        `${object.className}.${attr} usa o atributo de classe de ${classAttr.owner}: ` +
          `${this.describeValue(classAttr.value)}.`,
        { target: ref, attr, value: classAttr.value, shared: true },
        { line: options.line }
      );
      return classAttr.value;
    }
    throw new DidacticError(
      'attribute',
      `O atributo '${attr}' não existe em ${object.className}.`
    );
  }

  setAttr(ref, attr, value, ctx = null, options = {}) {
    const object = this._object(ref);
    if (object.kind !== 'instance') {
      throw new DidacticError('attribute', 'Valores embutidos não recebem atributos personalizados.');
    }
    if (isRef(value)) this._object(value);
    const property = this._findProperty(object.className, attr);
    if (property) {
      if (!property.property.set) {
        throw new DidacticError(
          'attribute',
          `A property '${attr}' é somente leitura: ela não possui setter.`
        );
      }
      this._invokeProperty(ref, property, 'set', [value]);
      this.emit(
        'set',
        `A property '${attr}' recebeu ${this.describeValue(value)} e o setter foi executado.`,
        { target: ref, attr, value, property: true },
        { line: options.line || property.property.set?.line }
      );
      return value;
    }
    const internal = Boolean(ctx && ctx.self === ref);
    const name = this._accessName(object, attr, ctx, { external: !internal });
    object.attrs[name] = value;
    this.emit(
      'set',
      `${object.className}.${attr} foi definido como ${this.describeValue(value)}.`,
      { target: ref, attr, value },
      { line: options.line }
    );
    return value;
  }

  deleteAttr(ref, attr, ctx = null, options = {}) {
    const object = this._object(ref);
    if (object.kind !== 'instance') throw new DidacticError('attribute', 'Este valor não tem atributos removíveis.');
    const name = this._accessName(object, attr, ctx, { external: !(ctx && ctx.self === ref) });
    if (!Object.prototype.hasOwnProperty.call(object.attrs, name)) {
      throw new DidacticError('attribute', `O atributo '${attr}' não existe em ${object.className}.`);
    }
    const value = object.attrs[name];
    delete object.attrs[name];
    this.emit(
      'delete',
      `O atributo '${attr}' foi removido de ${object.className}.`,
      { target: ref, attr, value },
      { line: options.line }
    );
    return null;
  }

  readClassAttr(className, attr) {
    const classAttr = this._findClassAttr(className, attr);
    if (!classAttr) {
      throw new DidacticError('attribute', `A classe '${className}' não tem o atributo '${attr}'.`);
    }
    this.emit(
      'get',
      `${className}.${attr} vale ${this.describeValue(classAttr.value)} ` +
        `(atributo definido em ${classAttr.owner}).`,
      { className, attr, value: classAttr.value, shared: true }
    );
    return classAttr.value;
  }

  writeClassAttr(className, attr, value) {
    this.classDef(className);
    if (isRef(value)) this._object(value);
    const owner = this._findClassAttr(className, attr);
    const targetName = owner ? owner.owner : className;
    this.classDef(targetName).classAttrs[attr] = value;
    this.emit(
      'set',
      `${targetName}.${attr} foi definido como ${this.describeValue(value)}.`,
      { className: targetName, attr, value, shared: true }
    );
    return value;
  }

  _containerAttr(object, attr, ref, options) {
    if (object.kind === 'list' || object.kind === 'dict') {
      throw new DidacticError(
        'attribute',
        `Use um built-in didático (como ${object.kind === 'list' ? 'append' : 'keys'}) ` +
          `para operar sobre ${object.kind === 'list' ? 'uma lista' : 'um dicionário'}.`
      );
    }
    throw new DidacticError('attribute', `O atributo '${attr}' não existe.`, { target: ref });
  }

  // ---------- chamadas ----------
  _invoke(ref, methodName, args = [], options = {}) {
    const object = this._object(ref);
    if (object.kind !== 'instance') {
      throw new DidacticError('type', 'Métodos de modelo só existem em instâncias de classe.');
    }
    const mro = this.mroOf(object.className);
    let startIndex = 0;
    if (options.viaSuperFrom) {
      const current = mro.indexOf(options.viaSuperFrom);
      if (current < 0) {
        throw new DidacticError('runtime', `A classe '${options.viaSuperFrom}' não está na MRO.`);
      }
      startIndex = current + 1;
    } else if (options.startAt) {
      startIndex = mro.indexOf(options.startAt);
      if (startIndex < 0) startIndex = 0;
    }
    let owner = null;
    let method = null;
    for (let index = startIndex; index < mro.length; index += 1) {
      const def = this.classDefs.get(mro[index]);
      if (def.methods && Object.prototype.hasOwnProperty.call(def.methods, methodName)) {
        owner = mro[index];
        method = def.methods[methodName];
        break;
      }
    }
    if (!method) {
      throw new DidacticError(
        'attribute',
        `O método '${methodName}' não existe em ${object.className}.`
      );
    }
    const frame = {
      className: owner,
      method: methodName,
      self: ref,
      args: args.slice(),
      line: method.line ?? null
    };
    this.stack.push(frame);
    this.emit(
      'call',
      `Chamando ${owner}.${methodName}(${args.map((value) => this.describeValue(value)).join(', ')}).`,
      { target: ref, method: methodName, args },
      { line: frame.line, className: owner, method: methodName }
    );
    const ctx = {
      runtime: this,
      self: ref,
      owner,
      currentClass: owner,
      method: methodName,
      super: (name = methodName, superArgs = []) =>
        this._invoke(ref, name, superArgs, { viaSuperFrom: owner })
    };
    try {
      const raw = method.fn(this, ref, args, ctx);
      const result = raw === undefined ? null : raw;
      this.emit(
        'return',
        `${owner}.${methodName} retornou ${this.describeValue(result)}.`,
        { result, method: methodName },
        { line: frame.line, className: owner, method: methodName }
      );
      return result;
    } catch (error) {
      if ((error instanceof DidacticError || error instanceof DidacticException) && !error.frames) {
        error.frames = this._stackSnapshot();
      }
      throw error;
    } finally {
      this.stack.pop();
    }
  }

  callFrom(ref, startClass, methodName, args = []) {
    return this._invoke(ref, methodName, args, { startAt: startClass });
  }

  callMethod(ref, methodName, args = []) {
    return this._invoke(ref, methodName, args);
  }

  listAppend(ref, value) {
    const object = this._object(ref);
    if (object.kind !== 'list') throw new DidacticError('type', 'listAppend espera uma lista.');
    if (isRef(value)) this._object(value);
    object.items.push(value);
    this.emit('builtin', 'append() modificou a lista no lugar e retornou None.', {
      name: 'append',
      mutation: 'in-place',
      result: null
    });
    return null;
  }

  _invokeProperty(ref, property, kind, args) {
    const descriptor = kind === 'get' ? property.property.get : property.property.set;
    if (!descriptor) {
      throw new DidacticError(
        'attribute',
        `A property '${property.name}' não possui ${kind === 'get' ? 'getter' : 'setter'}.`
      );
    }
    const frame = {
      className: property.owner,
      method: kind === 'get' ? `get ${property.name}` : `set ${property.name}`,
      self: ref,
      args: args.slice(),
      line: descriptor.line ?? null
    };
    this.stack.push(frame);
    const ctx = {
      runtime: this,
      self: ref,
      owner: property.owner,
      currentClass: property.owner,
      method: property.name,
      super: (name = property.name, superArgs = []) =>
        this._invoke(ref, name, superArgs, { viaSuperFrom: property.owner })
    };
    try {
      const raw = descriptor.fn(this, ref, args, ctx);
      const result = raw === undefined ? null : raw;
      this.emit(
        'property',
        `${kind === 'get' ? 'Getter' : 'Setter'} da property '${property.name}' ` +
          `executou e retornou ${this.describeValue(result)}.`,
        { target: ref, property: property.name, kind, result },
        { line: frame.line, className: property.owner, method: frame.method }
      );
      return result;
    } catch (error) {
      if ((error instanceof DidacticError || error instanceof DidacticException) && !error.frames) {
        error.frames = this._stackSnapshot();
      }
      throw error;
    } finally {
      this.stack.pop();
    }
  }

  raiseException(className, message, attrs = {}) {
    const def = this.classDef(className);
    if (!this.isSubclass(def.name, 'Exception')) {
      throw new DidacticError('runtime', `'${className}' não é uma exceção: herde de Exception.`);
    }
    const ref = this._newObject({
      kind: 'instance',
      className,
      attrs: { message: String(message), ...attrs }
    });
    this.emit(
      'raise',
      `raise ${className}(${quotePython(message)})`,
      { className, message, objectId: refId(ref) },
      { className }
    );
    throw new DidacticException(className, String(message), ref);
  }

  _actionTryCall(action) {
    const target = this._resolveTarget(action.target);
    if (!target.ref) throw new DidacticError('type', 'tryCall precisa de uma instância.');
    const args = (action.args || []).map((value) => this._resolveValue(value));
    const catchNames = action.catch == null ? [] : Array.isArray(action.catch) ? action.catch : [action.catch];
    for (const name of catchNames) {
      this.classDef(name);
      if (!this.isSubclass(name, 'Exception')) {
        throw new DidacticError('type', `'${name}' não é uma classe de exceção.`);
      }
    }
    try {
      const result = this._invoke(target.ref, action.method, args, { line: action.line });
      if (action.finally) {
        this.emit('finally', 'O bloco finally foi executado após o sucesso.', { phase: 'success' });
      }
      return result;
    } catch (error) {
      if (!(error instanceof DidacticException)) {
        if (action.finally) {
          this.emit('finally', 'O bloco finally foi executado após o erro.', { phase: 'error' });
        }
        throw error;
      }
      const matched = catchNames.find((name) => this.isSubclass(error.className, name));
      if (matched) {
        this.emit(
          'exception',
          `${error.className}: ${error.message}`,
          { className: error.className, message: error.message, objectId: error.objectId },
          { className: error.className }
        );
        this.emit(
          'caught',
          `A exceção ${error.className} foi capturada por except ${matched}. O fluxo continua.`,
          { className: error.className, caughtBy: matched, objectId: error.objectId }
        );
        if (action.finally) {
          this.emit('finally', 'O bloco finally foi executado depois do except.', { phase: 'caught' });
        }
        return {
          caught: true,
          className: error.className,
          message: error.message,
          objectId: error.objectId,
          caughtBy: matched
        };
      }
      if (action.finally) {
        this.emit('finally', 'O bloco finally foi executado antes de a exceção continuar.', {
          phase: 'uncaught'
        });
      }
      throw error;
    }
  }

  // ---------- protocolos ----------
  _actionProtocol(action) {
    const a = this._resolveOperand(action.a ?? action.value);
    const b = this._resolveOperand(action.b);
    const map = {
      str: () => this.protocolStr(a),
      repr: () => this.protocolRepr(a),
      eq: () => this.protocolEq(a, b),
      lt: () => this.protocolLt(a, b),
      add: () => this.protocolAdd(a, b),
      len: () => this.protocolLen(a)
    };
    if (!map[action.op]) {
      throw new DidacticError('runtime', `O protocolo '${action.op}' não é didático.`);
    }
    const result = map[action.op]();
    this.emit(
      'protocol',
      `O protocolo __${action.op}__ foi acionado e produziu ${this.describeValue(result)}.`,
      { op: action.op, a, b, result },
      { line: action.line }
    );
    return result;
  }

  _customProtocol(ref, methodName, args = []) {
    const object = this._object(ref);
    if (object.kind !== 'instance') return undefined;
    const method = this._findMethod(object.className, methodName);
    if (!method) return undefined;
    return this._invoke(ref, methodName, args);
  }

  protocolStr(value) {
    if (isRef(value)) {
      const object = this._object(value);
      if (object.kind === 'list') return `[${object.items.map((item) => this.describeValue(item)).join(', ')}]`;
      if (object.kind === 'dict') {
        return `{${object.entries
          .map(([key, item]) => `${this.describeValue(key)}: ${this.describeValue(item)}`)
          .join(', ')}}`;
      }
      if (this.isSubclass(object.className, 'Exception')) {
        return String(object.attrs.message ?? object.className);
      }
      const custom = this._customProtocol(value, '__str__');
      if (custom !== undefined) return String(custom);
      return `<${object.className} obj#${object.id}>`;
    }
    if (Array.isArray(value)) return `[${value.map((item) => this.describeValue(item)).join(', ')}]`;
    if (value === null) return 'None';
    if (value === true) return 'True';
    if (value === false) return 'False';
    return String(value);
  }

  protocolRepr(value) {
    if (isRef(value)) {
      const object = this._object(value);
      if (object.kind === 'list') return `[${object.items.map((item) => this.describeValue(item)).join(', ')}]`;
      if (object.kind === 'dict') {
        return `{${object.entries
          .map(([key, item]) => `${this.describeValue(key)}: ${this.describeValue(item)}`)
          .join(', ')}}`;
      }
      if (this.isSubclass(object.className, 'Exception')) {
        return `${object.className}(${quotePython(object.attrs.message ?? '')})`;
      }
      const custom = this._customProtocol(value, '__repr__');
      if (custom !== undefined) return String(custom);
      return `<${object.className} obj#${object.id}>`;
    }
    if (typeof value === 'string') return quotePython(value);
    if (Array.isArray(value)) return `[${value.map((item) => this.describeValue(item)).join(', ')}]`;
    if (value === null) return 'None';
    if (value === true) return 'True';
    if (value === false) return 'False';
    return String(value);
  }

  protocolEq(a, b) {
    if (isRef(a)) {
      const custom = this._customProtocol(a, '__eq__', [b]);
      if (custom !== undefined) return Boolean(custom);
    }
    if (isRef(a) && isRef(b)) return a === b;
    return a === b;
  }

  protocolLt(a, b) {
    if (isRef(a)) {
      const custom = this._customProtocol(a, '__lt__', [b]);
      if (custom !== undefined) return Boolean(custom);
      throw new DidacticError('type', `A classe de ${this.describeValue(a)} não implementa __lt__.`);
    }
    if (typeof a === 'number' && typeof b === 'number') return a < b;
    if (typeof a === 'string' && typeof b === 'string') return a < b;
    throw new DidacticError('type', 'Não é possível ordenar esses valores com o conjunto didático.');
  }

  protocolAdd(a, b) {
    if (isRef(a)) {
      const custom = this._customProtocol(a, '__add__', [b]);
      if (custom !== undefined) return custom;
      throw new DidacticError('type', `A classe de ${this.describeValue(a)} não implementa __add__.`);
    }
    if (typeof a === 'number' && typeof b === 'number') return a + b;
    if (typeof a === 'string' && typeof b === 'string') return a + b;
    throw new DidacticError('type', 'Não é possível somar esses valores com o conjunto didático.');
  }

  protocolLen(value) {
    if (isRef(value)) {
      const object = this._object(value);
      if (object.kind === 'list') return object.items.length;
      if (object.kind === 'dict') return object.entries.length;
      const custom = this._customProtocol(value, '__len__');
      if (custom !== undefined) return custom;
      throw new DidacticError('type', `${object.className} não implementa __len__.`);
    }
    if (typeof value === 'string' || Array.isArray(value)) return value.length;
    throw new DidacticError('type', 'len() só está disponível para strings, listas e objetos com __len__.');
  }

  // ---------- built-ins didáticos ----------
  _actionBuiltin(action) {
    const name = action.name;
    if (!name) throw new DidacticError('runtime', 'Informe o built-in didático.');
    const hasTarget = Object.prototype.hasOwnProperty.call(action, 'target');
    const target = hasTarget ? this._resolveOperand(action.target) : undefined;
    const args = (action.args || []).map((value) => this._resolveValue(value));
    let result;
    switch (name) {
      case 'type':
        result = this._typeName(target);
        break;
      case 'dir':
        result = this._dirNames(target);
        break;
      case 'len':
        result = this.protocolLen(target);
        break;
      case 'str':
        result = this.protocolStr(target);
        break;
      case 'repr':
        result = this.protocolRepr(target);
        break;
      case 'id':
        result = isRef(target) ? target : null;
        break;
      default:
        result = this._builtinMethod(name, target, args);
    }
    this.emit(
      'builtin',
      `${name}(${[target, ...args].filter((value) => value !== undefined).map((value) => this.describeValue(value)).join(', ')}) → ${this.describeValue(result)}`,
      { name, target, args, result }
    );
    return result;
  }

  _typeName(value) {
    if (isRef(value)) return this._object(value).className;
    if (value === null) return 'NoneType';
    if (typeof value === 'string') return 'str';
    if (typeof value === 'number') return Number.isInteger(value) ? 'int' : 'float';
    if (typeof value === 'boolean') return 'bool';
    if (Array.isArray(value)) return 'list';
    if (this.classDefs.has(value)) return 'type';
    return typeof value;
  }

  _dirNames(value) {
    if (isRef(value)) {
      const object = this._object(value);
      if (object.kind === 'list') return sortedUnique([...LIST_METHODS, '__len__']);
      if (object.kind === 'dict') return sortedUnique([...DICT_METHODS, '__len__']);
      const names = [...Object.keys(object.attrs), ...OBJECT_METHODS];
      for (const className of this.mroOf(object.className)) {
        const def = this.classDefs.get(className);
        names.push(...Object.keys(def.classAttrs || {}));
        names.push(...Object.keys(def.methods || {}));
        names.push(...Object.keys(def.properties || {}));
      }
      return sortedUnique(names);
    }
    if (typeof value === 'string') return sortedUnique(STRING_METHODS);
    if (Array.isArray(value)) return sortedUnique(LIST_METHODS);
    if (this.classDefs.has(value)) {
      const def = this.classDef(value);
      return sortedUnique([
        ...Object.keys(def.classAttrs || {}),
        ...Object.keys(def.methods || {}),
        ...Object.keys(def.properties || {})
      ]);
    }
    throw new DidacticError('type', 'dir() está disponível para strings, listas, instâncias e classes.');
  }

  _builtinMethod(name, target, args) {
    if (STRING_METHODS.includes(name)) {
      if (typeof target !== 'string') {
        throw new DidacticError('type', `'${name}' é um método de string, mas o valor não é uma string.`);
      }
      return this._stringMethod(name, target, args);
    }
    if (LIST_METHODS.includes(name)) {
      const object = isRef(target) ? this._object(target) : null;
      if (!object || object.kind !== 'list') {
        throw new DidacticError('type', `'${name}' é um método de lista, mas o valor não é uma lista.`);
      }
      return this._listMethod(name, object, args);
    }
    if (DICT_METHODS.includes(name)) {
      const object = isRef(target) ? this._object(target) : null;
      if (!object || object.kind !== 'dict') {
        throw new DidacticError('type', `'${name}' é um método de dicionário, mas o valor não é um dicionário.`);
      }
      return this._dictMethod(name, object, args);
    }
    throw new DidacticError(
      'runtime',
      `O built-in '${name}' não faz parte do conjunto didático. Nenhum código foi executado.`
    );
  }

  _stringMethod(name, text, args) {
    const arg = (index, fallback = undefined) => (args[index] === undefined ? fallback : args[index]);
    switch (name) {
      case 'upper': return text.toUpperCase();
      case 'lower': return text.toLowerCase();
      case 'title': return text.replace(/\w\S*/g, (word) => word[0].toUpperCase() + word.slice(1).toLowerCase());
      case 'capitalize': return text.charAt(0).toUpperCase() + text.slice(1).toLowerCase();
      case 'strip': return text.trim();
      case 'replace': {
        const oldValue = arg(0);
        if (typeof oldValue !== 'string') throw new DidacticError('type', 'replace() espera o texto antigo.');
        return text.split(oldValue).join(String(arg(1, '')));
      }
      case 'split': {
        const separator = arg(0);
        return separator === undefined ? text.split(/\s+/) : text.split(String(separator));
      }
      case 'startswith': return text.startsWith(String(arg(0, '')));
      case 'endswith': return text.endsWith(String(arg(0, '')));
      case 'find': return text.indexOf(String(arg(0, '')));
      case 'count': return text.split(String(arg(0, ''))).length - 1;
      default:
        throw new DidacticError('runtime', `Método de string '${name}' não implementado.`);
    }
  }

  _listMethod(name, object, args) {
    const list = object.items;
    switch (name) {
      case 'append':
        list.push(args[0] === undefined ? null : args[0]);
        this.emit('builtin', 'append() modificou a lista no lugar e retornou None.', {
          name: 'append',
          mutation: 'in-place',
          result: null
        });
        return null;
      case 'pop': {
        if (!list.length) throw new DidacticError('runtime', 'pop() não pode remover de uma lista vazia.');
        const index = args[0] === undefined ? list.length - 1 : Number(args[0]);
        if (!Number.isInteger(index) || index < 0 || index >= list.length) {
          throw new DidacticError('type', 'O índice de pop() precisa existir na lista.');
        }
        return list.splice(index, 1)[0];
      }
      case 'extend': {
        const other = isRef(args[0]) ? this._object(args[0]) : null;
        const items = other?.kind === 'list' ? other.items : Array.isArray(args[0]) ? args[0] : null;
        if (!items) throw new DidacticError('type', 'extend() espera uma lista.');
        list.push(...items);
        return null;
      }
      case 'count':
        return list.filter((item) => item === args[0]).length;
      case 'index': {
        const index = list.indexOf(args[0]);
        if (index < 0) throw new DidacticError('runtime', 'O valor não está na lista.');
        return index;
      }
      case 'insert': {
        const index = Number(args[0]);
        if (!Number.isInteger(index)) throw new DidacticError('type', 'insert() espera um índice inteiro.');
        list.splice(index, 0, args[1] === undefined ? null : args[1]);
        return null;
      }
      case 'remove': {
        const index = list.indexOf(args[0]);
        if (index < 0) throw new DidacticError('runtime', 'O valor não está na lista.');
        list.splice(index, 1);
        return null;
      }
      default:
        throw new DidacticError('runtime', `Método de lista '${name}' não implementado.`);
    }
  }

  _dictMethod(name, object, args) {
    const entries = object.entries;
    const find = (key) => entries.find(([entryKey]) => entryKey === key);
    switch (name) {
      case 'keys': return entries.map(([key]) => key);
      case 'values': return entries.map(([, value]) => value);
      case 'items': return entries.map(([key, value]) => [key, value]);
      case 'get': {
        const found = find(args[0]);
        return found ? found[1] : args[1] === undefined ? null : args[1];
      }
      default:
        throw new DidacticError('runtime', `Método de dicionário '${name}' não implementado.`);
    }
  }

  // ---------- descrição de valores ----------
  describeValue(value) {
    this._describeDepth += 1;
    try {
      return this._describe(value, new Set(), 0);
    } finally {
      this._describeDepth -= 1;
    }
  }

  _describe(value, seen, depth) {
    if (value === null || value === undefined) return 'None';
    if (value === true) return 'True';
    if (value === false) return 'False';
    if (typeof value === 'string') {
      if (isRef(value)) {
        const id = refId(value);
        if (seen.has(id)) return value;
        const object = this.heap.get(id);
        if (!object) {
          const collected = this.collected.find((entry) => entry.id === id);
          return collected ? `${value} (coletado)` : `${value} (fora do heap)`;
        }
        if (depth > 2) return value;
        if (object.kind === 'list') {
          const next = new Set(seen).add(id);
          const items = object.items.map((item) => this._describe(item, next, depth + 1));
          return `[${items.join(', ')}]`;
        }
        if (object.kind === 'dict') {
          const next = new Set(seen).add(id);
          const entries = object.entries.map(
            ([key, item]) => `${this._describe(key, next, depth + 1)}: ${this._describe(item, next, depth + 1)}`
          );
          return `{${entries.join(', ')}}`;
        }
        if (this.isSubclass(object.className, 'Exception')) {
          return `${object.className}(${quotePython(object.attrs.message ?? '')})`;
        }
        if (this._describeDepth === 1 && depth === 0) {
          const repr = this._previewRepr(value);
          if (repr !== null) return repr;
        }
        return `<${object.className} obj#${id}>`;
      }
      return quotePython(value);
    }
    if (typeof value === 'number') return String(value);
    if (Array.isArray(value)) {
      if (depth > 2) return '[...]';
      return `[${value.map((item) => this._describe(item, seen, depth + 1)).join(', ')}]`;
    }
    if (typeof value === 'object') {
      if (this.classDefs.has(value.name)) return `<class '${value.name}'>`;
      return JSON.stringify(value);
    }
    return String(value);
  }

  _previewRepr(ref) {
    const object = this.heap.get(refId(ref));
    if (!object) return null;
    const method = this._findMethod(object.className, '__repr__');
    if (!method || this.classDefs.get(method.owner)?.builtin) return null;
    this._silent += 1;
    try {
      const result = this._invoke(ref, '__repr__', []);
      return typeof result === 'string' ? result : null;
    } catch {
      return null;
    } finally {
      this._silent -= 1;
    }
  }

  // ---------- coleta de lixo ----------
  _markValue(value, marked) {
    if (!isRef(value)) return;
    const id = refId(value);
    if (marked.has(id)) return;
    const object = this.heap.get(id);
    if (!object) return;
    marked.add(id);
    if (object.kind === 'instance') {
      for (const item of Object.values(object.attrs)) this._markValue(item, marked);
    } else if (object.kind === 'list') {
      for (const item of object.items) this._markValue(item, marked);
    } else if (object.kind === 'dict') {
      for (const [key, item] of object.entries) {
        this._markValue(key, marked);
        this._markValue(item, marked);
      }
    }
  }

  _roots() {
    const roots = [...this.globals.values()];
    for (const def of this.classDefs.values()) roots.push(...Object.values(def.classAttrs || {}));
    for (const frame of this.stack) {
      roots.push(frame.self, ...(frame.args || []));
    }
    return roots;
  }

  collectGarbage() {
    const marked = new Set();
    for (const value of this._roots()) this._markValue(value, marked);
    const removed = [];
    for (const object of [...this.heap.values()]) {
      if (!marked.has(object.id)) {
        removed.push({ id: object.id, className: object.className });
        this.heap.delete(object.id);
        this.collected.push({
          id: object.id,
          className: object.className,
          step: this.step,
          ref: makeRef(object.id)
        });
      }
    }
    removed.forEach((entry) => {
      this.emit(
        'collect',
        `obj#${entry.id} (${entry.className}) saiu do heap: não havia mais referências alcançáveis.`,
        entry
      );
    });
    this.emit(
      'gc',
      removed.length
        ? `Coleta concluída: ${removed.length} objeto(s) inalcançável(is) foram removidos.`
        : 'Coleta concluída: todos os objetos ainda são alcançáveis.',
      { collected: removed, kept: this.heap.size }
    );
    return removed;
  }

  _countReferences() {
    const counts = new Map();
    for (const object of this.heap.values()) counts.set(object.id, 0);
    const add = (value) => {
      if (!isRef(value)) return;
      const id = refId(value);
      if (counts.has(id)) counts.set(id, counts.get(id) + 1);
    };
    for (const value of this.globals.values()) add(value);
    for (const def of this.classDefs.values()) {
      for (const value of Object.values(def.classAttrs || {})) add(value);
    }
    for (const frame of this.stack) {
      add(frame.self);
      for (const value of frame.args || []) add(value);
    }
    for (const object of this.heap.values()) {
      if (object.kind === 'instance') {
        for (const value of Object.values(object.attrs)) add(value);
      } else if (object.kind === 'list') {
        for (const value of object.items) add(value);
      } else if (object.kind === 'dict') {
        for (const [key, value] of object.entries) {
          add(key);
          add(value);
        }
      }
    }
    return counts;
  }

  // ---------- inspector ----------
  inspectState() {
    const counts = this._countReferences();
    const aliases = new Map();
    for (const [name, value] of this.globals.entries()) {
      if (!isRef(value)) continue;
      const id = refId(value);
      if (!aliases.has(id)) aliases.set(id, []);
      aliases.get(id).push(name);
    }
    const heap = [...this.heap.values()]
      .sort((a, b) => a.id - b.id)
      .map((object) => {
        const base = {
          id: object.id,
          ref: object.id,
          kind: object.kind,
          className: object.className,
          described: this.describeValue(makeRef(object.id)),
          refCount: counts.get(object.id) || 0,
          aliases: aliases.get(object.id) || []
        };
        if (object.kind === 'instance') {
          base.attrs = Object.entries(object.attrs).map(([name, value]) => ({
            name,
            value,
            described: this._describe(value, new Set([object.id]), 1)
          }));
        } else if (object.kind === 'list') {
          base.items = object.items.map((value) => ({
            value,
            described: this._describe(value, new Set([object.id]), 1)
          }));
          base.size = object.items.length;
        } else if (object.kind === 'dict') {
          base.entries = object.entries.map(([key, value]) => ({
            key,
            value,
            keyDescribed: this._describe(key, new Set([object.id]), 1),
            described: this._describe(value, new Set([object.id]), 1)
          }));
          base.size = object.entries.length;
        }
        return base;
      });
    return {
      step: this.step,
      globals: [...this.globals.entries()].map(([name, value]) => ({
        name,
        value,
        described: this.describeValue(value),
        refId: isRef(value) ? refId(value) : null
      })),
      heap,
      collected: this.collected.map((entry) => ({ ...entry })),
      classes: [...this.classDefs.values()]
        .filter((def) => !def.builtin)
        .map((def) => ({
          name: def.name,
          mro: def.mro,
          classAttrs: Object.entries(def.classAttrs || {}).map(([name, value]) => ({
            name,
            value,
            described: this.describeValue(value)
          }))
        })),
      stack: this._stackSnapshot()
    };
  }

  // ---------- cenário e snapshots ----------
  seedGlobal(name, value) {
    if (isRef(value)) this._object(value);
    this.globals.set(name, value);
    return value;
  }

  seedList(items = []) {
    this._silent += 1;
    try {
      return this._newObject({ kind: 'list', className: 'list', items: items.map((item) => this._resolveValue(item)) });
    } finally {
      this._silent -= 1;
    }
  }

  seedDict(entries = []) {
    this._silent += 1;
    try {
      return this._newObject({
        kind: 'dict',
        className: 'dict',
        entries: entries.map(([key, value]) => [this._resolveValue(key), this._resolveValue(value)])
      });
    } finally {
      this._silent -= 1;
    }
  }

  seedInstance(className, args = [], target = null) {
    this._silent += 1;
    try {
      return this._instantiate(className, args.map((value) => this._resolveValue(value)), { target });
    } finally {
      this._silent -= 1;
    }
  }

  seedCall(ref, methodName, args = []) {
    this._silent += 1;
    try {
      return this._invoke(ref, methodName, args.map((value) => this._resolveValue(value)));
    } finally {
      this._silent -= 1;
    }
  }

  toSnapshot() {
    return {
      version: 1,
      step: this.step,
      seq: this.seq,
      nextId: this.nextId,
      globals: [...this.globals.entries()].map(([name, value]) => [name, cloneData(value)]),
      heap: [...this.heap.values()].map((object) => cloneData(object)),
      classes: [...this.classDefs.values()].map((def) => ({
        name: def.name,
        classAttrs: cloneData(def.classAttrs || {})
      })),
      collected: cloneData(this.collected)
    };
  }

  loadSnapshot(snapshot) {
    if (!snapshot || snapshot.version !== 1) {
      throw new DidacticError('runtime', 'Snapshot inválido ou em versão desconhecida.');
    }
    this.heap = new Map(snapshot.heap.map((object) => [object.id, cloneData(object)]));
    this.globals = new Map(snapshot.globals.map(([name, value]) => [name, cloneData(value)]));
    this.step = snapshot.step;
    this.seq = snapshot.seq;
    this.nextId = snapshot.nextId;
    this.collected = cloneData(snapshot.collected || []);
    this.stack = [];
    this.history = [];
    this.lastResponse = null;
    const attrsByClass = new Map(snapshot.classes.map((entry) => [entry.name, entry.classAttrs]));
    for (const [name, attrs] of attrsByClass.entries()) {
      const def = this.classDefs.get(name);
      if (!def) throw new DidacticError('runtime', `O snapshot referencia a classe desconhecida '${name}'.`);
      def.classAttrs = cloneData(attrs);
    }
    return this;
  }

  static fromSnapshot(classes, snapshot) {
    const runtime = new Runtime({ classes });
    runtime.loadSnapshot(snapshot);
    return runtime;
  }
}

