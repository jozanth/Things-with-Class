import { escapeHtml } from './dom.js';

const typeLabels = {
  instantiate: 'instância',
  call: 'chamada',
  return: 'retorno',
  get: 'leitura',
  set: 'escrita',
  delete: 'remoção',
  alias: 'alias',
  assign: 'variável',
  property: 'property',
  builtin: 'built-in',
  protocol: 'protocolo',
  warning: 'aviso',
  exception: 'exceção',
  caught: 'captura',
  finally: 'finally',
  uncaught: 'não capturada',
  raise: 'raise',
  gc: 'coleta',
  collect: 'coletado',
  log: 'log',
  error: 'erro',
  scenario: 'cenário'
};

export function renderTrace(container, events, options = {}) {
  const { filter = 'all', selectedSeq = null, onSelect, onFilter, onReplay, viewingStep = null } = options;
  const types = [...new Set(events.map((event) => event.type))].sort();
  const visible = filter === 'all' ? events : events.filter((event) => event.type === filter);

  const html = [];
  html.push('<div class="trace-controls">');
  html.push('<label for="trace-filter">Filtrar</label>');
  html.push('<select id="trace-filter" data-trace-filter>');
  html.push(`<option value="all"${filter === 'all' ? ' selected' : ''}>Todas as ações</option>`);
  for (const type of types) {
    html.push(
      `<option value="${escapeHtml(type)}"${filter === type ? ' selected' : ''}>${escapeHtml(
        typeLabels[type] || type
      )}</option>`
    );
  }
  html.push('</select>');
  html.push(
    `<span class="badge">${visible.length} evento${visible.length === 1 ? '' : 's'}</span>` +
      `<button class="button button--small button--quiet" type="button" data-trace-replay>Reexecutar sequência</button>`
  );
  if (viewingStep !== null) {
    html.push('<button class="button button--small" type="button" data-trace-live>Voltar ao presente</button>');
  }
  html.push('</div>');

  html.push('<ol class="trace-list" aria-live="polite" aria-label="Trace cronológico">');
  if (visible.length) {
    for (const event of visible) {
      const selected = event.seq === selectedSeq;
      html.push(`<li class="trace-item"><button type="button" class="trace-button${selected ? ' is-selected' : ''}" data-seq="${event.seq}" aria-pressed="${selected}">`);
      html.push(`<span class="trace-step">p.${event.step}</span>`);
      html.push('<span class="trace-message">');
      html.push(
        `<span class="trace-badge trace-badge--${escapeHtml(event.type)}">${escapeHtml(
          typeLabels[event.type] || event.type
        )}</span>${escapeHtml(event.message)}`
      );
      html.push('</span>');
      if (event.line) {
        html.push(
          `<span class="trace-line">${escapeHtml(event.className || '')}${
            event.className ? ' · ' : ''
          }linha ${event.line}</span>`
        );
      }
      html.push('</button></li>');
    }
  } else {
    html.push('<li><p class="empty">Nenhum evento com esse filtro ainda. Execute uma ação.</p></li>');
  }
  html.push('</ol>');
  container.innerHTML = html.join('');

  container.querySelector('[data-trace-filter]')?.addEventListener('change', (event) => {
    onFilter?.(event.target.value);
  });
  container.querySelector('[data-trace-replay]')?.addEventListener('click', () => onReplay?.());
  container.querySelector('[data-trace-live]')?.addEventListener('click', () => onSelect?.(null));
  for (const button of container.querySelectorAll('[data-seq]')) {
    button.addEventListener('click', () => {
      const seq = Number(button.dataset.seq);
      onSelect?.(events.find((event) => event.seq === seq) || null);
    });
  }
}
