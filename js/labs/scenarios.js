import { Runtime } from '../engine/runtime.js';
import { createModels } from './models.js';

export function createRuntime() {
  return new Runtime({ classes: createModels() });
}

export function createStationRuntime(station) {
  const runtime = createRuntime();
  if (typeof station.setup === 'function') station.setup(runtime);
  return runtime;
}

export function createFreeRuntime() {
  return createRuntime();
}
