import { testSuites, createDemoFailureSuite } from '../labs/test-suites.js';
import { escapeHtml } from './dom.js';
import { initTheme } from './theme.js';
import { registerServiceWorker } from './pwa.js';

const params = new URLSearchParams(window.location.search);
const demoFailure = params.get('demo') === 'fail';
const autorun = params.get('autorun') === '1';
const suites = demoFailure ? [...testSuites, createDemoFailureSuite()] : [...testSuites];

function normalize(value) {
  if (value === undefined) return '__undefined__';
  if (typeof value === 'number' && Number.isNaN(value)) return '__NaN__';
  if (Array.isArray(value)) return value.map(normalize);
  if (value && typeof value === 'object') {
    const output = {};
    for (const key of Object.keys(value).sort()) output[key] = normalize(value[key]);
    return output;
  }
  return value;
}

function stableStringify(value) {
  return JSON.stringify(normalize(value), null, 2);
}

function deepEqual(a, b) {
  return stableStringify(a) === stableStringify(b);
}

function tick() {
  return new Promise((resolve) => setTimeout(resolve, 0));
}

function resultLabel(status) {
  if (status === 'pass') return 'Passou';
  if (status === 'fail') return 'Falhou';
  if (status === 'running') return 'Executando';
  return 'Pendente';
}

function badgeClass(status) {
  if (status === 'pass') return 'badge badge--ok';
  if (status === 'fail') return 'badge badge--danger';
  if (status === 'running') return 'badge badge--warn';
  return 'badge';
}

function caseDomId(suite, testCase, index) {
  return `case-${suite.id}-${index}-${testCase.name.replace(/[^\w]+/g, '-').toLowerCase()}`;
}

export async function mountTestRunner(host) {
  initTheme();
  registerServiceWorker();

  host.innerHTML = `
    <div class="tests-header">
      <div>
        <p class="eyebrow">Verificação comportamental</p>
        <h1>Testes de cenário</h1>
        <p class="hero-lead">O harness roda no próprio navegador, sem build e sem servidor de testes. Cada caso usa um runtime novo e compara o valor obtido com o esperado.</p>
      </div>
      <div class="tests-actions">
        <button class="button button--primary" type="button" data-run-all>Executar tudo</button>
        <a class="button button--quiet" href="index.html">← Voltar ao laboratório</a>
      </div>
    </div>
    ${demoFailure ? `<div class="feedback feedback--warn" role="note"><strong>Modo de demonstração de falha</strong><p>O suíte “Demonstração · falha proposital” foi incluído por causa de <code>?demo=fail</code>. Remova o parâmetro para voltar à execução normal.</p></div>` : ''}
    <div class="summary-grid" data-summary>
      <div class="summary-card"><span class="summary-card__label">Total</span><strong data-total>${suites.reduce((sum, suite) => sum + suite.cases.length, 0)}</strong></div>
      <div class="summary-card"><span class="summary-card__label">Passaram</span><strong data-passed>0</strong></div>
      <div class="summary-card"><span class="summary-card__label">Falharam</span><strong data-failed>0</strong></div>
      <div class="summary-card"><span class="summary-card__label">Pendentes</span><strong data-pending>${suites.reduce((sum, suite) => sum + suite.cases.length, 0)}</strong></div>
      <div class="summary-card"><span class="summary-card__label">Tempo</span><strong data-duration>0 ms</strong></div>
    </div>
    <div class="progress" style="margin-bottom:1rem" aria-hidden="true">
      <div class="progress__track"><div class="progress__bar" data-progress style="width:0%"></div></div>
    </div>
    <p class="feedback" data-live role="status" aria-live="polite"><strong>Pronto</strong><p>Clique em “Executar tudo” ou execute um suíte/caso individual.</p></p>
    <div class="test-suites" data-suites></div>
    <div class="callout" style="margin-top:1.2rem">
      <p><strong>Como ler os resultados.</strong> “Esperado” é o valor declarado pelo caso; “Obtido” é o que o runtime devolveu. Em uma falha, a mensagem mostra a diferença e o painel de detalhes fica aberto. O teste de falha proposital só é incluído com <code>?demo=fail</code>.</p>
    </div>
  `;

  const runAllButton = host.querySelector('[data-run-all]');
  const suitesHost = host.querySelector('[data-suites]');
  const live = host.querySelector('[data-live]');
  const summary = {
    total: host.querySelector('[data-total]'),
    passed: host.querySelector('[data-passed]'),
    failed: host.querySelector('[data-failed]'),
    pending: host.querySelector('[data-pending]'),
    duration: host.querySelector('[data-duration]'),
    progress: host.querySelector('[data-progress]')
  };

  const records = [];
  for (const suite of suites) {
    const section = document.createElement('section');
    section.className = 'test-suite';
    section.dataset.suite = suite.id;
    section.innerHTML =
      `<div class="test-suite__head"><div><h2>${escapeHtml(suite.name)}</h2>` +
      `<p class="small muted">${escapeHtml(suite.description || '')}</p></div>` +
      `<button class="button button--small button--quiet" type="button" data-run-suite>Executar suíte</button></div>` +
      `<div class="test-list"></div>`;
    const list = section.querySelector('.test-list');
    suite.cases.forEach((testCase, index) => {
      const id = caseDomId(suite, testCase, index);
      const article = document.createElement('article');
      article.className = 'test-case';
      article.dataset.caseId = id;
      article.innerHTML =
        `<div class="test-case__head">` +
        `<div class="test-case__title"><span class="${badgeClass('pending')}" data-status>Pendente</span>` +
        `<strong>${escapeHtml(testCase.name)}</strong></div>` +
        `<button class="button button--small" type="button" data-run-case>Executar</button>` +
        `</div>` +
        `<details class="test-case__details">` +
        `<summary>Esperado e obtido</summary>` +
        `<div class="test-case__values">` +
        `<div><strong>Esperado</strong><pre data-expected></pre></div>` +
        `<div><strong>Obtido</strong><pre data-actual>—</pre></div>` +
        `</div>` +
        `<p class="test-case__error" data-error hidden></p>` +
        `</details>`;
      article.querySelector('[data-expected]').textContent = stableStringify(testCase.expected);
      const record = {
        suite,
        testCase,
        index,
        article,
        status: 'pending',
        actual: undefined,
        duration: 0,
        error: null
      };
      records.push(record);
      list.appendChild(article);
    });
    suitesHost.appendChild(section);
  }

  let running = false;

  function updateSummary() {
    const passed = records.filter((record) => record.status === 'pass').length;
    const failed = records.filter((record) => record.status === 'fail').length;
    const pending = records.filter((record) => record.status === 'pending').length;
    const duration = records.reduce((sum, record) => sum + record.duration, 0);
    summary.total.textContent = String(records.length);
    summary.passed.textContent = String(passed);
    summary.failed.textContent = String(failed);
    summary.pending.textContent = String(pending);
    summary.duration.textContent = `${duration.toFixed(duration < 10 ? 1 : 0)} ms`;
    const done = passed + failed;
    summary.progress.style.width = `${records.length ? (done / records.length) * 100 : 0}%`;
    document.documentElement.dataset.testPassed = String(passed);
    document.documentElement.dataset.testFailed = String(failed);
    document.documentElement.dataset.testPending = String(pending);
    window.__testResults = { total: records.length, passed, failed, pending, duration };
  }

  function setLive(kind, title, message) {
    live.className = `feedback feedback--${kind}`;
    live.innerHTML = `<strong>${escapeHtml(title)}</strong><p>${escapeHtml(message)}</p>`;
  }

  function renderRecord(record) {
    const status = record.article.querySelector('[data-status]');
    status.className = badgeClass(record.status);
    status.textContent = resultLabel(record.status);
    const actual = record.article.querySelector('[data-actual]');
    actual.textContent =
      record.actual === undefined ? '—' : stableStringify(record.actual);
    const error = record.article.querySelector('[data-error]');
    if (record.error) {
      error.hidden = false;
      error.textContent = record.error;
    } else {
      error.hidden = true;
      error.textContent = '';
    }
    record.article.classList.toggle('is-pass', record.status === 'pass');
    record.article.classList.toggle('is-fail', record.status === 'fail');
    if (record.status === 'fail') {
      record.article.querySelector('details').open = true;
    }
  }

  async function runRecord(record, { silent = false } = {}) {
    record.status = 'running';
    renderRecord(record);
    const started = performance.now();
    try {
      const actual = await record.testCase.run();
      record.actual = actual;
      record.error = null;
      record.status = deepEqual(actual, record.testCase.expected) ? 'pass' : 'fail';
      if (record.status === 'fail') {
        record.error =
          `Esperado ${stableStringify(record.testCase.expected)}, ` +
          `mas o runtime devolveu ${stableStringify(actual)}.`;
      }
    } catch (error) {
      record.actual = { erro: error.message };
      record.error = error.stack || error.message;
      record.status = 'fail';
    }
    record.duration = performance.now() - started;
    renderRecord(record);
    updateSummary();
    if (!silent) {
      setLive(
        record.status === 'pass' ? 'ok' : 'error',
        record.status === 'pass' ? 'Caso aprovado' : 'Caso reprovado',
        `${record.testCase.name} — ${record.status === 'pass' ? 'o valor obtido coincide com o esperado.' : record.error}`
      );
    }
    return record;
  }

  async function runSuite(suite) {
    const subset = records.filter((record) => record.suite === suite);
    for (const record of subset) {
      await runRecord(record, { silent: true });
      await tick();
    }
    const failed = subset.filter((record) => record.status === 'fail').length;
    setLive(
      failed ? 'warn' : 'ok',
      failed ? 'Suíte com falhas' : 'Suíte concluída',
      `${suite.name}: ${subset.length - failed} de ${subset.length} caso(s) passaram.`
    );
  }

  async function runAll() {
    if (running) return window.__testResults;
    running = true;
    runAllButton.disabled = true;
    host.setAttribute('aria-busy', 'true');
    document.documentElement.dataset.testStatus = 'running';
    for (const record of records) {
      record.status = 'pending';
      record.actual = undefined;
      record.error = null;
      record.article.querySelector('details').open = false;
      renderRecord(record);
    }
    updateSummary();
    setLive('info', 'Executando', `${records.length} caso(s) em ${suites.length} suíte(s)...`);
    for (const record of records) {
      await runRecord(record, { silent: true });
      await tick();
    }
    const stats = window.__testResults;
    setLive(
      stats.failed ? 'error' : 'ok',
      stats.failed ? 'Execução terminada com falhas' : 'Todos os testes passaram',
      `${stats.passed} aprovado(s), ${stats.failed} reprovado(s), ${stats.pending} pendente(s), em ${stats.duration.toFixed(1)} ms.`
    );
    document.documentElement.dataset.testStatus = stats.failed ? 'failed' : 'passed';
    host.setAttribute('aria-busy', 'false');
    runAllButton.disabled = false;
    running = false;
    return stats;
  }

  host.addEventListener('click', (event) => {
    const runCase = event.target.closest('[data-run-case]');
    if (runCase) {
      const article = runCase.closest('[data-case-id]');
      const record = records.find((item) => item.article === article);
      if (record && !running) runRecord(record);
      return;
    }
    const runSuiteButton = event.target.closest('[data-run-suite]');
    if (runSuiteButton) {
      const section = runSuiteButton.closest('[data-suite]');
      if (section && !running) runSuite(section.dataset.suite);
    }
  });
  runAllButton.addEventListener('click', () => runAll());

  updateSummary();
  if (autorun) {
    await runAll();
  }
  return { suites, records, runAll, updateSummary };
}

function ready() {
  const host = document.querySelector('[data-test-app]');
  if (host) mountTestRunner(host);
}

if (document.readyState === 'loading') {
  document.addEventListener('DOMContentLoaded', ready, { once: true });
} else {
  ready();
}
