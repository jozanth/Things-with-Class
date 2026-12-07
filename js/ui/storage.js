export const STORAGE_KEY = 'poo-lab-v1';

const defaults = () => ({
  version: 1,
  completedStations: [],
  completedMissions: [],
  theme: null
});

export function loadState() {
  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    if (!raw) return defaults();
    const parsed = JSON.parse(raw);
    return {
      ...defaults(),
      ...parsed,
      completedStations: Array.isArray(parsed.completedStations) ? parsed.completedStations : [],
      completedMissions: Array.isArray(parsed.completedMissions) ? parsed.completedMissions : []
    };
  } catch {
    return defaults();
  }
}

export function saveState(state) {
  const next = { ...defaults(), ...state, version: 1 };
  try {
    localStorage.setItem(STORAGE_KEY, JSON.stringify(next));
  } catch {
    /* armazenamento indisponível: o laboratório continua sem persistir */
  }
  return next;
}

export function updateState(patch) {
  return saveState({ ...loadState(), ...patch });
}

export function clearState() {
  try {
    localStorage.removeItem(STORAGE_KEY);
  } catch {
    /* ignore */
  }
  return defaults();
}
