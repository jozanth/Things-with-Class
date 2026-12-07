// Linearização C3, no estilo do Python.
function inconsistent(name) {
  const error = new Error(
    `Hierarquia inconsistente para a classe '${name}'. ` +
      'A ordem de resolução de métodos (MRO) não pôde ser calculada com C3.'
  );
  error.code = 'MRO_INCONSISTENT';
  return error;
}

export function computeMRO(name, classMap, cache = new Map()) {
  if (cache.has(name)) return cache.get(name);
  const def = classMap.get(name);
  if (!def) {
    const error = new Error(`A classe base '${name}' não foi definida.`);
    error.code = 'MISSING_BASE';
    throw error;
  }
  if (def._visitingMro) throw inconsistent(name);
  def._visitingMro = true;
  const bases = def.bases || [];
  const parentMros = bases.map((base) => computeMRO(base, classMap, cache));
  const sequences = [...parentMros.map((mro) => mro.slice()), bases.slice()];
  const result = [name];
  while (sequences.some((seq) => seq.length > 0)) {
    let candidate = null;
    for (const seq of sequences) {
      if (!seq.length) continue;
      const head = seq[0];
      const appearsInTail = sequences.some((other) => other.slice(1).includes(head));
      if (!appearsInTail) {
        candidate = head;
        break;
      }
    }
    if (!candidate) {
      def._visitingMro = false;
      throw inconsistent(name);
    }
    result.push(candidate);
    for (const seq of sequences) {
      if (seq[0] === candidate) seq.shift();
    }
  }
  def._visitingMro = false;
  cache.set(name, result);
  return result;
}

export function isSubclass(child, parent, classMap, cache = new Map()) {
  if (child === parent) return true;
  const mro = computeMRO(child, classMap, cache);
  return mro.includes(parent);
}
