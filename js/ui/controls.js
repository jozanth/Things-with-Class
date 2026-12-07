import { escapeHtml } from './dom.js';

const REF = /^obj:\d+$/;
const NAME = /^[A-Za-z_]\w*$/;

function unique(values) {
  return [...new Set(values)];
}

function splitTopLevel(text) {
  const parts = [];
  let quote = null;
  let depth = 0;
  let current = '';
  for (let index = 0; index < text.length; index += 1) {
    const char = text[index];
    if (quote) {
      current += char;
      if (char === '\\' && index + 1 < text.length) {
        current += text[index + 1];
        index += 1;
      } else if (char === quote) quote = null;
      continue;
    }
    if (char === "'" || char === '"') {
      quote = char;
      current += char;
      continue;
    }
    if (char === '[' || char === '(' || char === '{') depth += 1;
    if (char === ']' || char === ')' || char === '}') depth -= 1;
    if (char === ',' && depth === 0) {
      parts.push(current.trim());
      current = '';
    } else {
      current += char;
    }
  }
  if (quote) throw new Error('Há uma string sem aspas de fechamento.');
  if (current.trim() || text.trim().endsWith(',')) parts.push(current.trim());
  return parts.filter((part) => part !== '');
}

export function parseLiteral(text) {
  const source = String(text).trim();
  if (source === '') throw new Error('Informe um valor.');
  if (source === 'None' || source === 'null') return null;
  if (source === 'True' || source === 'true') return true;
  if (source === 'False' || source === 'false') return false;
  if (/^-?\d+(\.\d+)?$/.test(source)) return Number(source);
  if (
    (source.startsWith('"') && source.endsWith('"')) ||
    (source.startsWith("'") && source.endsWith("'"))
  ) {
    const quote = source[0];
    const inner = source.slice(1, -1);
    try {
      return inner.replace(/\\(.)/g, (_, char) => {
        if (char === 'n') return '\n';
        if (char === 't') return '\t';
        if (char === quote || char === '\\') return char;
        return `\\${char}`;
      });
    } catch {
      throw new Error('Não foi possível ler a string.');
    }
  }
  if (source.startsWith('[') && source.endsWith(']')) {
    const inner = source.slice(1, -1).trim();
    if (!inner) return [];
    return splitTopLevel(inner).map((part) => parseLiteral(part));
  }
  if (source.startsWith('@') && NAME.test(source.slice(1))) return source;
  if (/^[A-Za-z_]\w*$/.test(source)) {
    throw new Error(`Use aspas para o texto ${source}, por exemplo "${source}".`);
  }
  throw new Error(`Valor não reconhecido: ${source}.`);
}

export function parseArgs(text) {
  const source = String(text ?? '').trim();
  if (!source) return [];
  return splitTopLevel(source).map((part) => parseLiteral(part));
}

function signatureOf(runtime, className, methodName) {
  const def = runtime.classDefs.get(className);
  if (!def) return null;
  for (const current of runtime.mroOf(className)) {
    const classDef = runtime.classDefs.get(current);
    const method = classDef.methods?.[methodName];
    if (!method) continue;
    const line = classDef.source.split('\n')[method.line - 1] || '';
    const match = line.match(/def\s+\w+\s*\(([^)]*)\)/);
    if (!match) return { min: 0, max: 0, params: [] };
    const params = splitTopLevel(match[1]);
    const withoutSelf = params.filter((param) => param !== 'self');
    const required = withoutSelf.filter((param) => !param.includes('='));
    return { min: required.length, max: withoutSelf.length, params: withoutSelf };
  }
  return { min: 0, max: 0, params: [] };
}

function validateCount(runtime, className, methodName, args, label) {
  const signature = signatureOf(runtime, className, methodName);
  if (!signature) return;
  if (args.length < signature.min) {
    throw new Error(
      `${label} espera pelo menos ${signature.min} argumento(s): ${
        signature.params.join(', ') || 'nenhum'
      }. Você informou ${args.length}.`
    );
  }
  if (args.length > signature.max) {
    throw new Error(`${label} aceita no máximo ${signature.max} argumento(s). Você informou ${args.length}.`);
  }
}

function objectFor(runtime, name) {
  const value = runtime.globals.get(name);
  if (typeof value !== 'string' || !REF.test(value)) return null;
  return runtime.heap.get(Number(value.slice(4))) || null;
}

function methodNames(runtime, name) {
  const object = objectFor(runtime, name);
  if (!object || object.kind !== 'instance') return [];
  const names = [];
  for (const className of runtime.mroOf(object.className)) {
    const def = runtime.classDefs.get(className);
    for (const method of Object.keys(def.methods || {})) {
      if (method !== '__init__') names.push(method);
    }
  }
  return unique(names).sort((a, b) => a.localeCompare(b, 'pt-BR'));
}

function attributeNames(runtime, name) {
  const object = objectFor(runtime, name);
  if (!object) {
    if (runtime.classDefs.has(name)) {
      const names = [];
      for (const className of runtime.mroOf(name)) {
        const def = runtime.classDefs.get(className);
        names.push(...Object.keys(def.classAttrs || {}), ...Object.keys(def.properties || {}));
      }
      return unique(names).sort();
    }
    return [];
  }
  if (object.kind !== 'instance') return [];
  const names = Object.keys(object.attrs);
  for (const className of runtime.mroOf(object.className)) {
    const def = runtime.classDefs.get(className);
    names.push(...Object.keys(def.classAttrs || {}), ...Object.keys(def.properties || {}));
  }
  return unique(names).sort();
}

function globalTargets(runtime) {
  return [...runtime.globals.keys()];
}

function instanceTargets(runtime) {
  return [...runtime.globals.entries()]
    .filter(([, value]) => typeof value === 'string' && REF.test(value) && runtime.heap.get(Number(value.slice(4)))?.kind === 'instance')
    .map(([name]) => name);
}

function setOptions(select, options, { placeholder = null, value = null } = {}) {
  if (!select) return;
  const previous = value ?? select.value;
  const items = placeholder ? [{ value: '', label: placeholder }] : [];
  for (const option of options) {
    items.push(typeof option === 'string' ? { value: option, label: option } : option);
  }
  select.innerHTML = items
    .map((item) => `<option value="${escapeHtml(item.value)}">${escapeHtml(item.label)}</option>`)
    .join('');
  if (items.some((item) => item.value === previous)) select.value = previous;
}

function refreshDynamic(runtime, root) {
  const callTarget = root.querySelector('[data-call-target]');
  const tryTarget = root.querySelector('[data-try-target]');
  const getTarget = root.querySelector('[data-get-target]');
  const setTarget = root.querySelector('[data-set-target]');
  const targets = instanceTargets(runtime);
  const all = unique([...globalTargets(runtime), ...runtime.classNames()]);
  setOptions(callTarget, targets, { placeholder: 'Escolha uma instância' });
  setOptions(tryTarget, targets, { placeholder: 'Escolha uma instância' });
  setOptions(getTarget, all, { placeholder: 'Escolha uma variável ou classe' });
  setOptions(setTarget, all, { placeholder: 'Escolha uma variável ou classe' });
  setOptions(root.querySelector('[data-alias-from]'), globalTargets(runtime), { placeholder: 'Escolha a origem' });
  setOptions(root.querySelector('[data-delete-var]'), globalTargets(runtime), { placeholder: 'Escolha a variável' });

  for (const [targetSelect, methodSelect] of [
    [callTarget, root.querySelector('[data-call-method]')],
    [tryTarget, root.querySelector('[data-try-method]')]
  ]) {
    setOptions(methodSelect, methodNames(runtime, targetSelect?.value), { placeholder: 'Escolha o método' });
  }
  updateAttrSuggestions(runtime, root);
}

function updateAttrSuggestions(runtime, root) {
  for (const [select, inputName] of [
    ['[data-get-target]', '[data-get-attr]'],
    ['[data-set-target]', '[data-set-attr]']
  ]) {
    const target = root.querySelector(select)?.value;
    const input = root.querySelector(inputName);
    const listId = input?.getAttribute('list');
    if (!input || !listId) continue;
    const list = root.querySelector(`#${listId}`);
    if (!list) continue;
    list.innerHTML = attributeNames(runtime, target)
      .map((name) => `<option value="${escapeHtml(name)}"></option>`)
      .join('');
  }
}

function catchOptions(runtime) {
  const names = [...runtime.classDefs.keys()]
    .filter((name) => runtime.isSubclass(name, 'Exception'))
    .sort((a, b) => {
      if (a === 'Exception') return -1;
      if (b === 'Exception') return 1;
      return a.localeCompare(b, 'pt-BR');
    });
  return names;
}

function formHeader(title, hint) {
  return `<legend>${escapeHtml(title)}</legend>${
    hint ? `<p class="hint small" style="margin:0 0 .45rem">${escapeHtml(hint)}</p>` : ''
  }`;
}

function targetField(id, label, placeholder, extra = '') {
  return `<div class="field"><label for="${id}">${escapeHtml(label)}</label>
    <select id="${id}" ${extra}><option value="">${escapeHtml(placeholder)}</option></select></div>`;
}

export function mountControls(container, options) {
  const { runtime, classNames, onAction, onValidation } = options;
  const hasClasses = classNames.length > 0;
  const html = [];
  html.push('<div class="controls" data-controls>');
  html.push(`<fieldset class="fieldset"${hasClasses ? '' : ' disabled'}>`);
  html.push(formHeader('Instanciar', hasClasses ? 'Cria uma instância e a guarda em uma variável.' : 'Esta estação usa apenas valores embutidos; escolha uma classe na bancada livre.'));
  html.push('<div class="form-grid">');
  html.push(`<div class="field"><label for="ctl-class">Classe</label><select id="ctl-class" data-class-select>${classNames
    .map((name) => `<option value="${escapeHtml(name)}">${escapeHtml(name)}</option>`)
    .join('')}</select></div>`);
  html.push('<div class="field"><label for="ctl-var">Variável</label><input id="ctl-var" data-instantiate-var value="novo_obj" autocomplete="off" spellcheck="false"></div>');
  html.push('<div class="field field--full"><label for="ctl-init-args">Argumentos do __init__</label><input id="ctl-init-args" data-instantiate-args placeholder="ex.: 10 ou &quot;ABC-1234&quot;, 4" autocomplete="off"><span class="hint">Separe por vírgulas. Use aspas para textos.</span></div>');
  html.push('</div>');
  html.push('<div class="form-actions"><button class="button button--small button--primary" type="button" data-do-instantiate>Instanciar</button></div>');
  html.push('</fieldset>');

  html.push('<fieldset class="fieldset">');
  html.push(formHeader('Chamar método', 'Escolha a instância e o método; o self é passado automaticamente.'));
  html.push('<div class="form-grid">');
  html.push(targetField('ctl-call-target', 'Instância', 'Nenhuma instância', 'data-call-target'));
  html.push(targetField('ctl-call-method', 'Método', 'Escolha o método', 'data-call-method'));
  html.push('<div class="field field--full"><label for="ctl-call-args">Argumentos</label><input id="ctl-call-args" data-call-args placeholder="ex.: 60 ou &quot;areia&quot;" autocomplete="off"></div>');
  html.push('</div>');
  html.push('<div class="form-actions"><button class="button button--small button--primary" type="button" data-do-call>Chamar</button></div>');
  html.push('</fieldset>');

  html.push('<fieldset class="fieldset">');
  html.push(formHeader('Ler e definir atributos', 'Leia dados do objeto ou escreva um novo valor.'));
  html.push('<div class="form-grid">');
  html.push(targetField('ctl-get-target', 'Alvo da leitura', 'Variável ou classe', 'data-get-target'));
  html.push('<div class="field"><label for="ctl-get-attr">Atributo</label><input id="ctl-get-attr" data-get-attr list="attr-list-get" autocomplete="off" spellcheck="false"><datalist id="attr-list-get"></datalist></div>');
  html.push('</div>');
  html.push('<div class="form-actions"><button class="button button--small" type="button" data-do-get>Ler atributo</button></div>');
  html.push('<div class="form-grid" style="margin-top:.55rem">');
  html.push(targetField('ctl-set-target', 'Alvo da escrita', 'Variável ou classe', 'data-set-target'));
  html.push('<div class="field"><label for="ctl-set-attr">Atributo</label><input id="ctl-set-attr" data-set-attr list="attr-list-set" autocomplete="off" spellcheck="false"><datalist id="attr-list-set"></datalist></div>');
  html.push('<div class="field"><label for="ctl-set-value">Valor</label><input id="ctl-set-value" data-set-value placeholder="ex.: 200 ou &quot;texto&quot;" autocomplete="off"></div>');
  html.push('</div>');
  html.push('<div class="form-actions"><button class="button button--small" type="button" data-do-set>Definir atributo</button></div>');
  html.push('</fieldset>');

  html.push('<fieldset class="fieldset">');
  html.push(formHeader('Alias, remoção e coleta', 'Referências explicam por que um objeto continua vivo.'));
  html.push('<div class="form-grid">');
  html.push(targetField('ctl-alias-from', 'Variável de origem', 'Escolha a origem', 'data-alias-from'));
  html.push('<div class="field"><label for="ctl-alias-to">Novo nome</label><input id="ctl-alias-to" data-alias-to value="alias" autocomplete="off" spellcheck="false"></div>');
  html.push('</div>');
  html.push('<div class="form-actions"><button class="button button--small" type="button" data-do-alias>Criar alias</button></div>');
  html.push('<div class="form-grid" style="margin-top:.55rem">');
  html.push(targetField('ctl-delete-var', 'Variável', 'Escolha a variável', 'data-delete-var'));
  html.push('</div>');
  html.push('<div class="form-actions"><button class="button button--small button--danger" type="button" data-do-delete>Remover variável</button><button class="button button--small" type="button" data-do-gc>Executar coleta</button></div>');
  html.push('</fieldset>');

  html.push('<fieldset class="fieldset">');
  html.push(formHeader('Tentar chamada', 'Captura uma exceção por classe ou superclasse e executa finally.'));
  html.push('<div class="form-grid">');
  html.push(targetField('ctl-try-target', 'Instância', 'Nenhuma instância', 'data-try-target'));
  html.push(targetField('ctl-try-method', 'Método', 'Escolha o método', 'data-try-method'));
  html.push('<div class="field field--full"><label for="ctl-try-args">Argumentos</label><input id="ctl-try-args" data-try-args placeholder="ex.: 150" autocomplete="off"></div>');
  html.push('<div class="field"><label for="ctl-try-catch">Capturar como</label><select id="ctl-try-catch" data-try-catch>');
  for (const name of catchOptions(runtime)) {
    html.push(`<option value="${escapeHtml(name)}"${name === 'SaldoInsuficienteError' ? ' selected' : ''}>${escapeHtml(name)}</option>`);
  }
  html.push('</select></div>');
  html.push('<label class="check-row" for="ctl-try-finally"><input type="checkbox" id="ctl-try-finally" data-try-finally checked> Executar finally</label>');
  html.push('</div>');
  html.push('<div class="form-actions"><button class="button button--small button--primary" type="button" data-do-try>Executar tryCall</button></div>');
  html.push('</fieldset>');
  html.push('</div>');

  container.innerHTML = html.join('');
  const root = container.querySelector('[data-controls]');
  root.addEventListener('change', (event) => {
    const target = event.target;
    if (target.matches('[data-call-target]')) {
      setOptions(root.querySelector('[data-call-method]'), methodNames(runtime, target.value), { placeholder: 'Escolha o método' });
    }
    if (target.matches('[data-try-target]')) {
      setOptions(root.querySelector('[data-try-method]'), methodNames(runtime, target.value), { placeholder: 'Escolha o método' });
    }
    if (target.matches('[data-get-target], [data-set-target]')) {
      updateAttrSuggestions(runtime, root);
    }
  });

  const fail = (message) => onValidation?.(message);
  const argsFor = (selector) => {
    try {
      return parseArgs(root.querySelector(selector)?.value);
    } catch (error) {
      fail(error.message);
      return null;
    }
  };
  const requireValue = (selector, label) => {
    const value = root.querySelector(selector)?.value?.trim();
    if (!value) {
      fail(`Informe ${label}.`);
      return null;
    }
    return value;
  };
  const requireName = (selector, label) => {
    const value = requireValue(selector, label);
    if (value && !NAME.test(value)) {
      fail(`${label} deve ser um nome válido (letras, números e underscore, sem começar por número).`);
      return null;
    }
    return value;
  };

  root.querySelector('[data-do-instantiate]')?.addEventListener('click', () => {
    const className = root.querySelector('[data-class-select]')?.value;
    if (!className) return fail('Escolha uma classe.');
    const target = requireName('[data-instantiate-var]', 'o nome da variável');
    if (!target) return;
    const args = argsFor('[data-instantiate-args]');
    if (args === null) return;
    try {
      validateCount(runtime, className, '__init__', args, `O __init__ de ${className}`);
    } catch (error) {
      return fail(error.message);
    }
    onAction({ type: 'instantiate', className, args, target });
  });

  root.querySelector('[data-do-call]')?.addEventListener('click', () => {
    const target = requireValue('[data-call-target]', 'a instância');
    const method = requireValue('[data-call-method]', 'o método');
    if (!target || !method) return;
    const args = argsFor('[data-call-args]');
    if (args === null) return;
    try {
      const object = objectFor(runtime, target);
      if (!object) return fail('A variável escolhida não aponta para uma instância.');
      validateCount(runtime, object.className, method, args, `O método ${method}`);
    } catch (error) {
      return fail(error.message);
    }
    onAction({ type: 'call', target, method, args });
  });

  root.querySelector('[data-do-get]')?.addEventListener('click', () => {
    const target = requireValue('[data-get-target]', 'o alvo da leitura');
    const attr = requireValue('[data-get-attr]', 'o atributo');
    if (target && attr) onAction({ type: 'get', target, attr });
  });

  root.querySelector('[data-do-set]')?.addEventListener('click', () => {
    const target = requireValue('[data-set-target]', 'o alvo da escrita');
    const attr = requireValue('[data-set-attr]', 'o atributo');
    const raw = root.querySelector('[data-set-value]')?.value?.trim();
    if (!target || !attr) return;
    if (raw === '') return fail('Informe o valor que deve ser definido.');
    let value;
    try {
      value = parseLiteral(raw);
    } catch (error) {
      return fail(error.message);
    }
    onAction({ type: 'set', target, attr, value });
  });

  root.querySelector('[data-do-alias]')?.addEventListener('click', () => {
    const from = requireValue('[data-alias-from]', 'a variável de origem');
    const to = requireName('[data-alias-to]', 'o novo nome');
    if (from && to) onAction({ type: 'alias', from, to });
  });

  root.querySelector('[data-do-delete]')?.addEventListener('click', () => {
    const variable = requireValue('[data-delete-var]', 'a variável');
    if (variable) onAction({ type: 'delete', variable });
  });

  root.querySelector('[data-do-gc]')?.addEventListener('click', () => {
    onAction({ type: 'gc' });
  });

  root.querySelector('[data-do-try]')?.addEventListener('click', () => {
    const target = requireValue('[data-try-target]', 'a instância');
    const method = requireValue('[data-try-method]', 'o método');
    if (!target || !method) return;
    const args = argsFor('[data-try-args]');
    if (args === null) return;
    const catchName = root.querySelector('[data-try-catch]')?.value;
    const runFinally = root.querySelector('[data-try-finally]')?.checked;
    if (!catchName && !runFinally) return fail('Escolha uma classe para capturar ou marque finally.');
    try {
      const object = objectFor(runtime, target);
      if (!object) return fail('A variável escolhida não aponta para uma instância.');
      validateCount(runtime, object.className, method, args, `O método ${method}`);
    } catch (error) {
      return fail(error.message);
    }
    onAction({
      type: 'tryCall',
      target,
      method,
      args,
      catch: catchName ? [catchName] : [],
      finally: Boolean(runFinally)
    });
  });

  refreshDynamic(runtime, root);
  return {
    refresh() {
      refreshDynamic(runtime, root);
    },
    root
  };
}

export function suggestedTarget(prefix = 'obj') {
  return `${prefix}`;
}
