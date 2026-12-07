import { clearState, loadState, updateState } from './storage.js';

export function getProgress() {
  const state = loadState();
  return {
    completedStations: state.completedStations.slice(),
    completedMissions: state.completedMissions.slice()
  };
}

export function isStationComplete(id) {
  return getProgress().completedStations.includes(Number(id));
}

export function isMissionComplete(id) {
  return getProgress().completedMissions.includes(id);
}

export function completeStation(id) {
  const state = loadState();
  const stations = new Set(state.completedStations.map(Number));
  stations.add(Number(id));
  return updateState({ completedStations: [...stations].sort((a, b) => a - b) }).completedStations;
}

export function completeMission(id) {
  const state = loadState();
  const missions = new Set(state.completedMissions);
  missions.add(id);
  return updateState({ completedMissions: [...missions].sort() }).completedMissions;
}

export function resetProgress() {
  return clearState();
}

export function progressSummary(totalStations = 7) {
  const progress = getProgress();
  const stations = progress.completedStations.filter((id) => id >= 1 && id <= totalStations).length;
  const missions = progress.completedMissions.length;
  return {
    stations,
    totalStations,
    missions,
    percent: Math.round((stations / totalStations) * 100)
  };
}
