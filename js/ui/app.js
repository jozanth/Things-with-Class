import { stations, stationById } from '../labs/stations.js';
import { freeMissions, missionById } from '../labs/missions.js';
import { glossary } from '../labs/glossary.js';
import { credits, python2Notes } from '../labs/credits.js';
import { mountBench, mountStation } from './lab-view.js';
import { escapeHtml } from './dom.js';
import { initTheme, applyTheme, resolveTheme } from './theme.js';
import { onRouteChange, parseRoute, setActiveNav } from './router.js';
import { registerServiceWorker } from './pwa.js';
import {
  getProgress,
  isStationComplete,
  progressSummary,
  resetProgress
} from './progress.js';

const app = document.querySelector('[data-app]');
const headerProgress = document.querySelector('[data-header-progress]');

const searchKey = (value) =>
  String(value)
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .toLowerCase();

function setDocumentTitle(title) {
  document.title = title ? `${title} · Laboratório de POO` : 'Laboratório de POO';
}

function updateHeaderProgress() {
  const progress = progressSummary(stations.length);
  if (headerProgress) {
    headerProgress.textContent = `${progress.stations}/${progress.totalStations}`;
    headerProgress.setAttribute(
      'aria-label',
      `${progress.stations} de ${progress.totalStations} estações concluídas`
    );
    headerProgress.title = `${progress.stations} de ${progress.totalStations} estações concluídas`;
  }
  return progress;
}

function resetButton() {
  return '<button class="button button--small button--quiet" type="button" data-reset-progress>Reiniciar progresso</button>';
}

function bindResetProgress(root) {
  root.querySelector('[data-reset-progress]')?.addEventListener('click', () => {
    const confirmed = window.confirm(
      'Reiniciar o progresso? As estações e missões concluídas serão apagadas. O tema também volta à preferência do sistema.'
    );
    if (!confirmed) return;
    resetProgress();
    applyTheme(resolveTheme());
    renderRoute();
  });
}

function homeView() {
  const progress = progressSummary(stations.length);
  const completed = new Set(progress.completedStations);
  const cards = stations
    .map((station) => {
      const done = completed.has(station.id);
      const mission = missionById(station.missionId);
      return `
        <a class="station-card${done ? ' is-complete' : ''}" href="#/estacao/${station.id}" aria-label="Estação ${station.id}: ${escapeHtml(station.title)}${done ? ' (concluída)' : ''}">
          <span class="station-card__number" aria-hidden="true">${String(station.id).padStart(2, '0')}</span>
          <h3>${escapeHtml(station.title)}</h3>
          <p>${escapeHtml(station.short)}</p>
          <div class="station-card__footer">
            <span>${escapeHtml(mission?.title || 'Missão guiada')}</span>
            ${done ? '<span class="badge badge--ok">concluída</span>' : '<span class="badge">abrir</span>'}
          </div>
        </a>`;
    })
    .join('');

  return `
    <section class="hero">
      <div class="hero-copy">
        <p class="eyebrow">Laboratório didático · Python 3</p>
        <h1>Objetos, classes e <em>referências</em> em movimento.</h1>
        <p class="hero-lead">Sete estações guiadas para ver o que acontece por dentro de uma instância: métodos, atributos, aliases, coleta de lixo, propriedades, herança, dunders e exceções.</p>
        <div class="hero-actions">
          <a class="button button--primary" href="#/estacao/1">Começar pela estação 1</a>
          <a class="button" href="#/bancada">Abrir bancada livre</a>
          <a class="button button--quiet" href="tests.html">Ver testes</a>
        </div>
      </div>
      <div class="hero-aside">
        <div class="specimen-label" aria-label="Ficha do laboratório">
          <span class="badge badge--accent">ficha de laboratório</span>
          <strong>Modelo de objetos observável</strong>
          <dl>
            <dt>Objeto</dt><dd>estado + comportamento</dd>
            <dt>Referência</dt><dd>alias não copia</dd>
            <dt>Coleta</dt><dd>marcação do alcançável</dd>
            <dt>Código</dt><dd>mapa anotado, não executável</dd>
            <dt>Entrega</dt><dd>estática e offline</dd>
          </dl>
          <span class="stamp">100% offline</span>
        </div>
      </div>
    </section>

    <section class="home-progress card card-pad" aria-label="Progresso local">
      <div class="progress">
        <strong>${progress.stations} de ${progress.totalStations} estações concluídas</strong>
        <div class="progress__track" role="progressbar" aria-valuemin="0" aria-valuemax="100" aria-valuenow="${progress.percent}" aria-label="Progresso nas estações">
          <div class="progress__bar" style="width:${progress.percent}%"></div>
        </div>
        <span class="progress__label">${progress.missions} missão(ões) da bancada concluída(s) · o progresso fica apenas neste navegador.</span>
      </div>
      ${resetButton()}
    </section>

    <div class="section-heading">
      <div>
        <p class="eyebrow">Percurso</p>
        <h2>As sete estações</h2>
        <p>Cada estação combina um conceito, um mapa de código anotado, ações rápidas, controles guiados, inspector e trace. A missão é verificada a partir do estado real do runtime.</p>
      </div>
      <span class="badge badge--accent">${progress.percent}% concluído</span>
    </div>
    <div class="station-grid">${cards}</div>

    <div class="section-heading">
      <div>
        <p class="eyebrow">Sem roteiro</p>
        <h2>Bancada livre</h2>
        <p>Use as classes curadas para montar seus próprios experimentos: instancie, chame métodos, crie aliases, remova referências e observe a coleta. Não há editor de Python livre.</p>
      </div>
      <a class="button button--primary" href="#/bancada">Experimentar na bancada</a>
    </div>
    <section class="panel">
      <div class="panel__head"><h2>Como o laboratório funciona</h2><span class="badge">${freeMissions.length} missões livres</span></div>
      <div class="panel__body two-col">
        <div class="callout"><p><strong>Ações declarativas.</strong> A interface envia ações como <code>instantiate</code>, <code>call</code>, <code>get</code>, <code>set</code>, <code>alias</code> e <code>gc</code>. O runtime devolve resultado, erro e eventos — não há <code>eval</code> nem interpretador Python.</p></div>
        <div class="callout"><p><strong>Estado visível.</strong> O inspector mostra variáveis, heap, atributos, aliases, contagem de referências, MRO, pilha e objetos coletados. O trace permite selecionar um evento e voltar ao estado daquele passo.</p></div>
        <div class="callout"><p><strong>Missões verificáveis.</strong> Cada estação tem um critério de conclusão calculado sobre o runtime. O progresso é salvo em <code>localStorage</code> e pode ser reiniciado a qualquer momento.</p></div>
        <div class="callout callout--warn"><p><strong>Conteúdo adaptado.</strong> Os exemplos foram reescritos para Python 3 a partir da obra <em>${escapeHtml(credits.work)}</em>, de ${escapeHtml(credits.author)}. O PDF de origem não é publicado, copiado para o site nem oferecido para download.</p></div>
      </div>
    </section>

    <div class="section-heading">
      <div>
        <p class="eyebrow">Créditos</p>
        <h2>Adaptação didática</h2>
        <p>${escapeHtml(credits.adaptation)}</p>
      </div>
      <a class="button button--quiet" href="#/sobre">Ler sobre o projeto</a>
    </div>
  `;
}

function glossaryView() {
  const entries = glossary
    .map(
      (entry) =>
        `<details class="glossary-entry" data-glossary-entry data-term="${escapeHtml(
          searchKey(entry.term)
        )}" data-text="${escapeHtml(searchKey(`${entry.term} ${entry.definition}`))}">
          <summary>${escapeHtml(entry.term)}</summary>
          <p>${escapeHtml(entry.definition)}</p>
        </details>`
    )
    .join('');
  return `
    <section class="prose" style="max-width:none">
      <p class="eyebrow">Referência rápida</p>
      <h1>Glossário</h1>
      <p class="hero-lead">Termos usados nas sete estações, no inspector e no trace. Filtre por nome ou definição; cada verbete abre com o teclado ou com um clique.</p>
      <div class="glossary-search">
        <label class="visually-hidden" for="glossary-filter">Filtrar termos</label>
        <input id="glossary-filter" data-glossary-filter type="search" placeholder="Filtrar por termo ou definição…" autocomplete="off">
        <span class="badge" data-glossary-count>${glossary.length} verbetes</span>
      </div>
      <div class="glossary-list" data-glossary-list>${entries}</div>
      <p class="empty" data-glossary-empty hidden>Nenhum verbete corresponde ao filtro.</p>
    </section>
  `;
}

function aboutView() {
  return `
    <section class="prose" style="max-width:none">
      <p class="eyebrow">Sobre</p>
      <h1>Um laboratório, não um curso completo</h1>
      <p class="hero-lead">Este site é uma adaptação didática interativa dos conceitos de orientação a objetos apresentados na obra <em>${escapeHtml(
        credits.work
      )}</em>, de ${escapeHtml(credits.author)}. Os exemplos foram reescritos para Python 3 e transformados em ações observáveis.</p>
      <div class="credit-box">
        <h2>Créditos</h2>
        <p><strong>Autor do conteúdo de origem:</strong> ${escapeHtml(credits.author)}</p>
        <p><strong>Obra:</strong> <em>${escapeHtml(credits.work)}</em></p>
        <p>${escapeHtml(credits.adaptation)}</p>
        <p class="small muted">${escapeHtml(credits.disclaimer)}</p>
      </div>
      <h2>O que o laboratório simula</h2>
      <ul>
        <li>Objetos, métodos, mutabilidade, <code>type()</code> e <code>dir()</code>.</li>
        <li>Classes, <code>__init__</code>, <code>self</code>, atributos de instância e de classe.</li>
        <li>Aliases, referências, coleta por marcação e contagem de referências.</li>
        <li>Encapsulamento por convenção, name mangling e <code>property</code>.</li>
        <li>Herança simples e múltipla, sobrescrita, <code>super()</code> e MRO C3.</li>
        <li>Dunders como <code>__str__</code>, <code>__repr__</code>, <code>__eq__</code>, <code>__add__</code> e <code>__len__</code>.</li>
        <li>Exceções, <code>raise</code>, captura por classe ou superclasse e <code>finally</code>.</li>
      </ul>
      <h2>O que ele não faz</h2>
      <div class="callout callout--warn">
        <p>Não há interpretador Python, editor livre, imports, loops, generators, metaclasses, backend, contas, analytics ou requisições de rede em tempo de execução. O código exibido é um mapa didático somente leitura; o comportamento vem dos modelos declarativos do runtime.</p>
      </div>
      <h2>Python 2 → Python 3</h2>
      <p>Os exemplos priorizam Python 3. As diferenças históricas aparecem em notas curtas nas estações:</p>
      <ul>${python2Notes.map((note) => `<li>${escapeHtml(note)}</li>`).join('')}</ul>
      <h2>Privacidade e armazenamento</h2>
      <p>O laboratório não envia dados para servidores. A única persistência é a chave <code>poo-lab-v1</code> no <code>localStorage</code>, com estações concluídas, missões da bancada e tema. Reiniciar o progresso apaga apenas essa chave.</p>
      <h2>Licença e publicação</h2>
      <p>O código deste projeto é distribuído sob a licença MIT. O conteúdo de origem é creditado acima e não é relicenciado nem redistribuído aqui. Consulte o arquivo <a href="LICENSE">LICENSE</a> do repositório e o <a href="README.md">README</a> para instruções de execução local, Docker e publicação.</p>
      <p class="small muted">Repositório: <a href="${escapeHtml(
        credits.repository
      )}" rel="noopener noreferrer">jozanth/Things-with-Class</a>.</p>
      <div class="station-toolbar">${resetButton()}</div>
    </section>
  `;
}

function notFoundView(path) {
  return `
    <section class="prose">
      <p class="eyebrow">Rota não encontrada</p>
      <h1>Esta página não existe no laboratório.</h1>
      <p class="hero-lead">O endereço <code>${escapeHtml(path)}</code> não corresponde a uma estação, à bancada, ao glossário ou à página “Sobre”.</p>
      <div class="hero-actions">
        <a class="button button--primary" href="#/">Voltar ao início</a>
        <a class="button button--quiet" href="tests.html">Abrir testes</a>
      </div>
    </section>
  `;
}

function testsView() {
  return `
    <section class="prose">
      <p class="eyebrow">Verificação</p>
      <h1>Testes de cenário</h1>
      <p class="hero-lead">O harness completo roda no navegador, sem build. Cada caso isolado verifica runtime, modelos, estações, bancada, snapshots e conteúdo.</p>
      <div class="hero-actions">
        <a class="button button--primary" href="tests.html">Abrir a página de testes</a>
        <a class="button button--quiet" href="tests.html?autorun=1">Abrir e executar tudo</a>
      </div>
      <div class="callout">
        <p>Na página de testes, use <code>?autorun=1</code> para executar a suíte inteira automaticamente. O modo <code>?demo=fail</code> inclui um caso que falha de propósito para verificar o painel de detalhes.</p>
      </div>
    </section>
  `;
}

function renderGlossaryInteractions(root) {
  const filter = root.querySelector('[data-glossary-filter]');
  const list = root.querySelector('[data-glossary-list]');
  const count = root.querySelector('[data-glossary-count]');
  const empty = root.querySelector('[data-glossary-empty]');
  if (!filter || !list) return;
  filter.addEventListener('input', () => {
    const query = searchKey(filter.value.trim());
    let visible = 0;
    for (const entry of list.querySelectorAll('[data-glossary-entry]')) {
      const match = !query || entry.dataset.text.includes(query);
      entry.hidden = !match;
      if (match) visible += 1;
    }
    if (count) count.textContent = `${visible} verbete${visible === 1 ? '' : 's'}`;
    if (empty) empty.hidden = visible !== 0;
  });
}

function renderRoute() {
  const route = parseRoute();
  const path = route.path;
  setActiveNav(route.name);
  updateHeaderProgress();

  if (route.name === 'home') {
    app.innerHTML = homeView();
    setDocumentTitle('Estações');
    bindResetProgress(app);
  } else if (route.name === 'station') {
    const station = stationById(route.params[0]);
    if (!station) {
      app.innerHTML = notFoundView(path);
      setDocumentTitle('Rota não encontrada');
    } else {
      mountStation(app, station);
      setDocumentTitle(`Estação ${station.id}: ${station.title}`);
    }
  } else if (route.name === 'bench') {
    mountBench(app);
    setDocumentTitle('Bancada livre');
  } else if (route.name === 'glossary') {
    app.innerHTML = glossaryView();
    renderGlossaryInteractions(app);
    setDocumentTitle('Glossário');
  } else if (route.name === 'about') {
    app.innerHTML = aboutView();
    bindResetProgress(app);
    setDocumentTitle('Sobre');
  } else if (route.name === 'tests') {
    app.innerHTML = testsView();
    setDocumentTitle('Testes');
  } else {
    app.innerHTML = notFoundView(path);
    setDocumentTitle('Rota não encontrada');
  }

  app.focus({ preventScroll: true });
  window.scrollTo(0, 0);
  updateHeaderProgress();
}

function start() {
  initTheme();
  if (!window.location.hash) {
    window.history.replaceState(null, '', '#/');
  }
  onRouteChange(renderRoute);
  renderRoute();
  registerServiceWorker();
  if (getProgress().completedStations.length) updateHeaderProgress();
}

if (app) start();
