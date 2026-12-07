import { stations } from './js/labs/stations.js';
import { stationMissions, freeMissions, evaluateMission } from './js/labs/missions.js';
import { createStationRuntime, createFreeRuntime } from './js/labs/scenarios.js';

for (const station of stations) {
  const rt = createStationRuntime(station);
  console.log('\n== station', station.id, station.title, 'globals', [...rt.globals.keys()], 'heap', [...rt.heap.keys()]);
  for (const quick of station.quickActions) {
    const res = rt.run(quick.action);
    console.log(quick.label, '=>', res.ok, JSON.stringify(res.result), res.error?.message || '');
  }
  const mission = stationMissions.find((m) => m.id === station.missionId);
  console.log('mission', mission.title, evaluateMission(mission, rt));
}

const free = createFreeRuntime();
free.run({ type: 'instantiate', className: 'Conta', args: [100], target: 'cc' });
free.run({ type: 'tryCall', target: 'cc', method: 'sacar', args: [150], catch: ['SaldoInsuficienteError'], finally: true });
console.log('free4', evaluateMission(freeMissions.find((m) => m.id === 'free4'), free));

const free2 = createFreeRuntime();
free2.run({ type: 'instantiate', className: 'Pessoa', args: ['Ana', 20], target: 'p' });
free2.run({ type: 'alias', from: 'p', to: 'q' });
free2.run({ type: 'delete', variable: 'p' });
free2.run({ type: 'delete', variable: 'q' });
free2.run({ type: 'gc' });
console.log('free2', evaluateMission(freeMissions.find((m) => m.id === 'free2'), free2), free2.collected);
