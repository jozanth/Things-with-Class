import { renderCodeMap } from './code-map.js';
import { renderInspector } from './inspector.js';
import { renderTrace } from './trace.js';
import { mountControls } from './controls.js';
import { escapeHtml } from './dom.js';
import { createStationRuntime, createFreeRuntime } from '../labs/scenarios.js';
import { createModels } from '../labs/models.js';
import { Runtime } from '../engine/runtime.js';
import { evaluateMission, freeMissions, missionById } from '../labs/missions.js';
import { freeBenchClasses, stations } from '../labs/stations.js';
import { completeMission, completeStation, isMissionComplete, isStationComplete } from './progress.js';

class LabSession {
  constructor({ station = null, free = false }) {
    this.station = station;
    this.free = free;
    this.actions = [];
    this.events = [];
    this.snapshots = [];
    this.selectedEvent = null;
    this.filter = 'all';
    this.runtime = this.createRuntime();
    this.snapshots.push(this.runtime.toSnapshot());
  }

  createRuntime() {
    return this.station ? createStationRuntime(this.station) : createFreeRuntime();
  }

  run(action) {
    const response = this.runtime.run(action);
    this.actions.push(action);
    this.events.push(...response.events);
    this.snapshots.push(this.runtime.toSnapshot());
    this.selectedEvent = null;
    return response;
  }

  reset() {
    this.actions = [];
    this.events = [];
    this.snapshots = [];
    this.selectedEvent = null;
    this.runtime = this.createRuntime();
    this.snapshots.push(this.runtime.toSnapshot());
    return this.runtime;
  }

  replay() {
    const runtime = this.createRuntime();
    const events = [];
    const snapshots = [runtime.toSnapshot()];
    for (const action of this.actions) {
      const response = runtime.run(action);
      events.push(...response.events);
      snapshots.push(runtime.toSnapshot());
    }
    this.runtime = runtime;
    this.events = events;
    this.snapshots = snapshots;
    this.selectedEvent = null;
    return this.actions.length;
  }

  snapshotForStep(step) {
    return this.snapshots[Math.max(0, Math.min(step, this.snapshots.length - 1))];
  }

  inspectAt(step) {
    const runtime = Runtime.fromSnapshot(createModels(), this.snapshotForStep(step));
    return runtime.inspectState();
  }

  lastEventWithLine() {
    return [...this.events].reverse().find((event) => event.line) || null;
  }
}

function feedbackFromResponse(runtime, response) {
  if (!response) return null;
  if (!response.ok) {
    const error = response.error || {};
    if (error.kind === 'exception') {
      const stack = (error.stack || [])
        .map((frame) => `  ${frame.className}.${frame.method} (linha ${frame.line ?? '—'})`)
        .join('\n');
      return {
        kind: 'error',
        title: `Exceção não capturada: ${error.className}`,
        message: error.message,
        detail: stack ? `Desempilhamento:\n${stack}` : ''
      };
    }
    return {
      kind: 'error',
      title: 'Ação não permitida',
      message: error.message || 'A ação terminou em erro.'
    };
  }
  const warnings = response.events.filter((event) => event.type === 'warning');
  const described = runtime.describeValue(response.result);
  let detail = '';
  if (response.result && typeof response.result === 'object' && response.result.caught) {
    detail = `Capturada por except ${response.result.caughtBy}. A mensagem foi: ${response.result.message}`;
  }
  if (warnings.length) {
    return {
      kind: 'warn',
      title: 'Ação concluída com aviso',
      message: `Resultado: ${described}`,
      detail: warnings.map((event) => event.message).join(' ')
    };
  }
  return { kind: 'ok', title: 'Ação concluída', message: `Resultado: ${described}`, detail };
}

function feedbackHtml(feedback) {
  if (!feedback) {
    return '<div class="feedback"><strong>Pronto</strong><p>Escolha uma ação rápida ou use os controles guiados. O inspector e o trace serão atualizados.</p></div>';
  }
  const labels = { ok: 'Sucesso', warn: 'Aviso', error: 'Erro', info: 'Informação' };
  return (
    `<div class="feedback feedback--${feedback.kind}" role="status" aria-live="polite">` +
    `<strong>${escapeHtml(feedback.title || labels[feedback.kind] || 'Resultado')}</strong>` +
    `<p class="feedback__result">${escapeHtml(feedback.message || '')}</p>` +
    (feedback.detail ? `<pre class="exception-stack">${escapeHtml(feedback.detail)}</pre>` : '') +
    '</div>'
  );
}

function setFeedback(container, feedback) {
  container.innerHTML = feedbackHtml(feedback);
}

function renderMissionList(container, missions, { runtime, completed }) {
  const html = ['<div class="mission-list" style="display:grid;gap:.6rem">'];
  for (const mission of missions) {
    const done = completed.includes(mission.id);
    html.push(`<article class="mission${done ? ' is-complete' : ''}" data-mission-id="${mission.id}">`);
    html.push('<div class="object-card__head"><h3>' + escapeHtml(mission.title) + '</h3>');
    html.push(done ? '<span class="stamp">Concluída</span>' : '<span class="badge">Pendente</span>');
    html.push('</div>');
    html.push(`<p class="small muted">${escapeHtml(mission.description)}</p>`);
    if (!done) {
      html.push(`<ol>${mission.steps.map((step) => `<li>${escapeHtml(step)}</li>`).join('')}</ol>`);
    }
    html.push('</article>');
  }
  html.push('</div>');
  container.innerHTML = html.join('');
}

function stationStatusHtml(station) {
  const done = isStationComplete(station.id);
  return done
    ? '<span class="stamp">Estação concluída</span>'
    : '<span class="badge badge--accent">Em andamento</span>';
}

function stationMissionPanel(station) {
  const mission = missionById(station.missionId);
  if (!mission) return '';
  const done = isStationComplete(station.id) || isMissionComplete(station.missionId);
  return (
    `<section class="panel"><div class="panel__head"><h3>Missão</h3><span data-mission-status>${
      done ? '<span class="stamp">Concluída</span>' : '<span class="badge">Pendente</span>'
    }</span></div><div class="panel__body"><article class="mission${done ? ' is-complete' : ''}" data-station-mission>` +
    `<h3>${escapeHtml(mission.title)}</h3><p class="small muted">${escapeHtml(mission.description)}</p>` +
    `<ol>${mission.steps.map((step) => `<li>${escapeHtml(step)}</li>`).join('')}</ol>` +
    '</article></div></section>'
  );
}

export function mountStation(root, station, { onNavigate } = {}) {
  const session = new LabSession({ station });
  const mission = missionById(station.missionId);
  const concept = station.concept.map((paragraph) => `<p>${escapeHtml(paragraph)}</p>`).join('');
  const legacy = station.legacy?.length
    ? `<div class="legacy-notes"><h4>Notas de Python 2</h4><ul>${station.legacy
        .map((note) => `<li>${escapeHtml(note)}</li>`)
        .join('')}</ul></div>`
    : '';
  const keyIdeas = station.keyIdeas
    .map((idea) => `<span class="badge">${escapeHtml(idea)}</span>`)
    .join(' ');

  root.innerHTML = `
    <section class="station-header">
      <div>
        <p class="eyebrow">Estação ${station.id} de ${stations.length}</p>
        <h1>${escapeHtml(station.title)}</h1>
        <p class="hero-lead">${escapeHtml(station.objective)}</p>
        <p class="small">${keyIdeas}</p>
      </div>
      <div class="station-goal" data-station-status>${stationStatusHtml(station)}</div>
    </section>
    <section class="panel" style="margin-bottom:1rem">
      <div class="panel__head"><h2>Conceito</h2><span class="badge">${escapeHtml(station.short)}</span></div>
      <div class="panel__body prose">${concept}${legacy}</div>
    </section>
    <div class="station-toolbar">
      <a class="button button--small button--quiet" href="#/">← Estações</a>
      <button class="button button--small" type="button" data-reset>Reiniciar cenário</button>
      <a class="button button--small button--quiet" href="#/bancada">Abrir bancada livre</a>
    </div>
    <div class="station-layout">
      <div class="station-column">
        <section class="panel code-panel">
          <div class="panel__head"><h2>Mapa de código</h2><span class="badge">somente leitura</span></div>
          <div data-code-map></div>
        </section>
      </div>
      <div class="station-column">
        <section class="panel">
          <div class="panel__head"><h2>Ações rápidas</h2><span class="badge">${station.quickActions.length}</span></div>
          <div class="panel__body"><div class="quick-list">${station.quickActions
            .map(
              (quick, index) =>
                `<button class="quick-action" type="button" data-quick="${index}"><strong>${escapeHtml(
                  quick.label
                )}</strong><span>${escapeHtml(quick.description)}</span></button>`
            )
            .join('')}</div></div>
        </section>
        <section class="panel">
          <div class="panel__head"><h2>Controles guiados</h2><span class="badge">sem código livre</span></div>
          <div class="panel__body" data-controls-host></div>
        </section>
        <div data-feedback></div>
        ${stationMissionPanel(station)}
      </div>
      <div class="station-column station-column--inspector">
        <section class="panel">
          <div class="panel__head"><h2>Inspector</h2><span class="badge" data-step>passo 0</span></div>
          <div class="panel__body" data-inspector></div>
        </section>
      </div>
    </div>
    <div class="trace-wrap">
      <section class="panel">
        <div class="panel__head"><h2>Trace</h2><span class="badge" data-trace-count>0 eventos</span></div>
        <div class="panel__body" data-trace></div>
      </section>
    </div>
  `;

  const codeHost = root.querySelector('[data-code-map]');
  const codeMap = renderCodeMap(codeHost, { station, runtime: session.runtime });
  const controlsHost = root.querySelector('[data-controls-host]');
  const feedbackHost = root.querySelector('[data-feedback]');
  const inspectorHost = root.querySelector('[data-inspector]');
  const traceHost = root.querySelector('[data-trace]');
  const stepBadge = root.querySelector('[data-step]');
  const traceCount = root.querySelector('[data-trace-count]');
  let controls = null;

  const updateInspector = () => {
    if (session.selectedEvent) {
      const event = session.selectedEvent;
      renderInspector(inspectorHost, {
        state: session.inspectAt(event.step),
        stack: event.stack,
        viewingStep: event.step
      });
      stepBadge.textContent = `passo ${event.step} (histórico)`;
      codeMap.highlight(event.className, event.line);
      return;
    }
    renderInspector(inspectorHost, { state: session.runtime.inspectState() });
    stepBadge.textContent = `passo ${session.runtime.step}`;
    const active = session.lastEventWithLine();
    codeMap.highlight(active?.className, active?.line);
  };

  const updateTrace = () => {
    traceCount.textContent = `${session.events.length} evento${session.events.length === 1 ? '' : 's'}`;
    renderTrace(traceHost, session.events, {
      filter: session.filter,
      selectedSeq: session.selectedEvent?.seq ?? null,
      viewingStep: session.selectedEvent?.step ?? null,
      onSelect: (event) => {
        session.selectedEvent = event;
        updateInspector();
        updateTrace();
      },
      onFilter: (filter) => {
        session.filter = filter;
        updateTrace();
      },
      onReplay: () => {
        const count = session.replay();
        session.selectedEvent = null;
        setFeedback(feedbackHost, {
          kind: 'info',
          title: 'Sequência reexecutada',
          message: `${count} ação(ões) foram aplicadas a partir do estado inicial. O trace e o estado final são equivalentes.`
        });
        controls?.refresh();
        updateInspector();
        updateTrace();
      }
    });
  };

  const markMission = () => {
    if (!mission) return;
    if (evaluateMission(mission, session.runtime)) {
      completeStation(station.id);
      const status = root.querySelector('[data-station-status]');
      if (status) status.innerHTML = stationStatusHtml(station);
      const missionStatus = root.querySelector('[data-mission-status]');
      if (missionStatus) missionStatus.innerHTML = '<span class="stamp">Concluída</span>';
      root.querySelector('[data-station-mission]')?.classList.add('is-complete');
    }
  };

  const applyAction = (action) => {
    const response = session.run(action);
    setFeedback(feedbackHost, feedbackFromResponse(session.runtime, response));
    controls?.refresh();
    markMission();
    updateInspector();
    updateTrace();
    console.log(`[${station.title}]`, action.type, response.ok ? 'ok' : 'erro');
  };

  const applyValidation = (message) => {
    setFeedback(feedbackHost, {
      kind: 'error',
      title: 'Complete o formulário',
      message
    });
    feedbackHost.scrollIntoView({ block: 'nearest' });
  };

  controls = mountControls(controlsHost, {
    runtime: session.runtime,
    classNames: station.classes,
    onAction: applyAction,
    onValidation: applyValidation
  });

  root.querySelectorAll('[data-quick]').forEach((button) => {
    button.addEventListener('click', () => {
      const quick = station.quickActions[Number(button.dataset.quick)];
      if (quick) applyAction(quick.action);
    });
  });

  root.querySelector('[data-reset]')?.addEventListener('click', () => {
    session.reset();
    controls = mountControls(controlsHost, {
      runtime: session.runtime,
      classNames: station.classes,
      onAction: applyAction,
      onValidation: applyValidation
    });
    setFeedback(feedbackHost, {
      kind: 'info',
      title: 'Cenário reiniciado',
      message: 'O estado inicial da estação foi restaurado e o trace foi limpo.'
    });
    updateInspector();
    updateTrace();
  });

  updateInspector();
  updateTrace();
  setFeedback(feedbackHost, null);
  if (isStationComplete(station.id)) {
    // A estação já foi concluída em uma visita anterior; a missão continua registrada.
    root.querySelector('[data-station-status]').innerHTML = stationStatusHtml(station);
  }
  return { destroy() {} };
}

export function mountBench(root) {
  const session = new LabSession({ free: true });
  const completed = freeMissions.filter((mission) => isMissionComplete(mission.id)).map((mission) => mission.id);
  const classDocs = freeBenchClasses
    .map((name) => {
      const def = session.runtime.classDefs.get(name);
      return def ? { name, doc: def.doc || '' } : null;
    })
    .filter(Boolean);

  root.innerHTML = `
    <section class="station-header">
      <div>
        <p class="eyebrow">Bancada livre</p>
        <h1>Experimente sem roteiro</h1>
        <p class="hero-lead">Escolha uma classe, crie instâncias, chame métodos, monte aliases e execute a coleta. Tudo passa pelo runtime didático e aparece no inspector.</p>
      </div>
      <div class="station-goal"><p><strong>Sem editor de Python.</strong> O laboratório aceita apenas ações guiadas e valores literais simples.</p></div>
    </section>
    <div class="bench-layout">
      <div class="bench-main">
        <section class="panel">
          <div class="panel__head"><h2>Controles guiados</h2><span class="badge">ações serializáveis</span></div>
          <div class="panel__body" data-controls-host></div>
        </section>
        <div data-feedback></div>
        <section class="panel">
          <div class="panel__head"><h2>Trace</h2><span class="badge" data-trace-count>0 eventos</span></div>
          <div class="panel__body" data-trace></div>
        </section>
      </div>
      <aside class="bench-side">
        <section class="panel">
          <div class="panel__head"><h2>Missões da bancada</h2><span class="badge">${completed.length}/${freeMissions.length}</span></div>
          <div class="panel__body" data-free-missions></div>
        </section>
        <section class="panel">
          <div class="panel__head"><h2>Inspector</h2><span class="badge" data-step>passo 0</span></div>
          <div class="panel__body" data-inspector></div>
        </section>
        <section class="panel">
          <div class="panel__head"><h2>Classes curadas</h2><span class="badge">${classDocs.length}</span></div>
          <div class="panel__body"><ul class="small">${classDocs
            .map((item) => `<li><strong>${escapeHtml(item.name)}</strong> — ${escapeHtml(item.doc)}</li>`)
            .join('')}</ul></div>
        </section>
      </aside>
    </div>
    <div class="station-toolbar" style="margin-top:1rem">
      <a class="button button--small button--quiet" href="#/">← Estações</a>
      <button class="button button--small" type="button" data-reset>Limpar cenário</button>
    </div>
  `;

  const controlsHost = root.querySelector('[data-controls-host]');
  const feedbackHost = root.querySelector('[data-feedback]');
  const inspectorHost = root.querySelector('[data-inspector]');
  const traceHost = root.querySelector('[data-trace]');
  const stepBadge = root.querySelector('[data-step]');
  const traceCount = root.querySelector('[data-trace-count]');
  const missionsHost = root.querySelector('[data-free-missions]');
  let controls = null;

  const updateMissions = () => {
    const done = freeMissions.filter((mission) => isMissionComplete(mission.id)).map((mission) => mission.id);
    renderMissionList(missionsHost, freeMissions, { runtime: session.runtime, completed: done });
  };

  const updateInspector = () => {
    if (session.selectedEvent) {
      const event = session.selectedEvent;
      renderInspector(inspectorHost, {
        state: session.inspectAt(event.step),
        stack: event.stack,
        viewingStep: event.step
      });
      stepBadge.textContent = `passo ${event.step} (histórico)`;
      return;
    }
    renderInspector(inspectorHost, { state: session.runtime.inspectState() });
    stepBadge.textContent = `passo ${session.runtime.step}`;
  };

  const updateTrace = () => {
    traceCount.textContent = `${session.events.length} evento${session.events.length === 1 ? '' : 's'}`;
    renderTrace(traceHost, session.events, {
      filter: session.filter,
      selectedSeq: session.selectedEvent?.seq ?? null,
      viewingStep: session.selectedEvent?.step ?? null,
      onSelect: (event) => {
        session.selectedEvent = event;
        updateInspector();
        updateTrace();
      },
      onFilter: (filter) => {
        session.filter = filter;
        updateTrace();
      },
      onReplay: () => {
        const count = session.replay();
        setFeedback(feedbackHost, {
          kind: 'info',
          title: 'Sequência reexecutada',
          message: `${count} ação(ões) foram reaplicadas a partir do estado inicial.`
        });
        controls?.refresh();
        updateInspector();
        updateTrace();
        updateMissions();
      }
    });
  };

  const markMissions = () => {
    let changed = false;
    for (const mission of freeMissions) {
      if (!isMissionComplete(mission.id) && evaluateMission(mission, session.runtime)) {
        completeMission(mission.id);
        changed = true;
      }
    }
    if (changed) updateMissions();
  };

  const applyAction = (action) => {
    const response = session.run(action);
    setFeedback(feedbackHost, feedbackFromResponse(session.runtime, response));
    controls?.refresh();
    markMissions();
    updateInspector();
    updateTrace();
    console.log('[Bancada]', action.type, response.ok ? 'ok' : 'erro');
  };

  const applyValidation = (message) => {
    setFeedback(feedbackHost, { kind: 'error', title: 'Complete o formulário', message });
    feedbackHost.scrollIntoView({ block: 'nearest' });
  };

  const mount = () => {
    controls = mountControls(controlsHost, {
      runtime: session.runtime,
      classNames: freeBenchClasses,
      onAction: applyAction,
      onValidation: applyValidation
    });
  };

  mount();
  updateMissions();
  updateInspector();
  updateTrace();
  setFeedback(feedbackHost, {
    kind: 'info',
    title: 'Bancada pronta',
    message: 'Crie uma instância para começar. As missões ao lado mostram experimentos sugeridos.'
  });

  root.querySelector('[data-reset]')?.addEventListener('click', () => {
    session.reset();
    mount();
    setFeedback(feedbackHost, {
      kind: 'info',
      title: 'Cenário limpo',
      message: 'O heap, as variáveis e o trace voltaram ao estado inicial. As missões concluídas continuam no progresso.'
    });
    updateInspector();
    updateTrace();
  });

  return { destroy() {} };
}
