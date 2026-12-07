import { DidacticError } from './errors.js';
import { cloneData } from './values.js';

export const SNAPSHOT_VERSION = 1;

export function snapshotOf(runtime) {
  if (!runtime || typeof runtime.toSnapshot !== 'function') {
    throw new DidacticError('runtime', 'O snapshot precisa de um runtime válido.');
  }
  return runtime.toSnapshot();
}

export function restoreRuntime(RuntimeClass, classes, snapshot) {
  if (typeof RuntimeClass?.fromSnapshot !== 'function') {
    throw new DidacticError('runtime', 'A classe Runtime informada não sabe restaurar snapshots.');
  }
  return RuntimeClass.fromSnapshot(classes, snapshot);
}

export function serializeSnapshot(snapshot) {
  return JSON.stringify(snapshot, null, 2);
}

export function parseSnapshot(text) {
  let parsed;
  try {
    parsed = JSON.parse(String(text));
  } catch {
    throw new DidacticError('runtime', 'O texto não contém um snapshot JSON válido.');
  }
  validateSnapshot(parsed);
  return parsed;
}

export function validateSnapshot(snapshot) {
  if (!snapshot || typeof snapshot !== 'object') {
    throw new DidacticError('runtime', 'Snapshot ausente ou inválido.');
  }
  if (snapshot.version !== SNAPSHOT_VERSION) {
    throw new DidacticError(
      'runtime',
      `Snapshot em versão desconhecida: ${String(snapshot.version)}. Esperada: ${SNAPSHOT_VERSION}.`
    );
  }
  if (!Array.isArray(snapshot.heap) || !Array.isArray(snapshot.globals) || !Array.isArray(snapshot.classes)) {
    throw new DidacticError('runtime', 'Snapshot incompleto: faltam heap, globais ou classes.');
  }
  return snapshot;
}

export function cloneSnapshot(snapshot) {
  return cloneData(snapshot);
}

export function snapshotsEqual(a, b) {
  return JSON.stringify(a) === JSON.stringify(b);
}
