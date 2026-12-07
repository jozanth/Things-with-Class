export const REF_PATTERN = /^obj:\d+$/;

export function isRef(value) {
  return typeof value === 'string' && REF_PATTERN.test(value);
}

export function refId(value) {
  return isRef(value) ? Number(value.slice(4)) : null;
}

export function makeRef(id) {
  return `obj:${id}`;
}

export function cloneData(value) {
  if (value === undefined) return null;
  if (typeof structuredClone === 'function') {
    try {
      return structuredClone(value);
    } catch {
      /* valores com métodos não chegam aqui */
    }
  }
  return JSON.parse(JSON.stringify(value));
}

export function quotePython(text) {
  return `'${String(text).replace(/\\/g, '\\\\').replace(/'/g, "\\'")}'`;
}

export function isPrivateName(name) {
  return name.startsWith('__') && !name.endsWith('__');
}

export function isProtectedName(name) {
  return name.startsWith('_') && !name.startsWith('__') && !name.endsWith('__');
}

export function mangleName(name, className) {
  if (!isPrivateName(name)) return name;
  const cleanClass = className.replace(/^_+/, '');
  return `_${cleanClass}${name}`;
}
