import { stations } from './js/labs/stations.js';
import { stationMissions, evaluateMission } from './js/labs/missions.js';
import { createStationRuntime } from './js/labs/scenarios.js';

for (const id of [3, 4, 5]) {
  const station = stations.find((s) => s.id === id);
  const rt = createStationRuntime(station);
  for (const quick of station.quickActions) rt.run(quick.action);
  const mission = stationMissions.find((m) => m.id === station.missionId);
  console.log('station', id, 'mission', evaluateMission(mission, rt));
  console.log(rt.history.map((e) => ({ action: e.action, ok: e.ok, result: e.result, error: e.error, events: e.events?.map((ev) => ev.type) })));
}
