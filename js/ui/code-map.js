import { escapeHtml } from './dom.js';

function sectionFromStation(station) {
  const lines = station.code?.lines || [];
  return lines.map((line, index) => ({
    text: line.text,
    note: line.note,
    line: index + 1,
    className: null
  }));
}

function sectionsFromClasses(station, runtime) {
  return station.classes
    .map((name) => {
      const def = runtime.classDefs.get(name);
      if (!def?.source) return null;
      return {
        name,
        lineCount: def.source.split('\n').length,
        lines: def.source.split('\n').map((text, index) => ({
          text,
          note: def.annotations?.[index + 1] || '',
          line: index + 1,
          className: name
        }))
      };
    })
    .filter(Boolean);
}

export function renderCodeMap(container, { station, runtime }) {
  const noteBox = document.createElement('p');
  noteBox.className = 'code-note';
  noteBox.setAttribute('aria-live', 'polite');
  noteBox.innerHTML = '<strong>Anotação:</strong> passe o mouse ou use Tab para percorrer as linhas anotadas.';

  const scroll = document.createElement('div');
  scroll.className = 'code-scroll';

  if (station.code) {
    scroll.appendChild(makeSection({ name: station.code.title, lines: sectionFromStation(station) }, noteBox));
  } else {
    for (const section of sectionsFromClasses(station, runtime)) {
      scroll.appendChild(makeSection(section, noteBox));
    }
  }

  container.replaceChildren(scroll, noteBox);

  const highlight = (className, line) => {
    scroll.querySelectorAll('.code-line.is-active').forEach((node) => node.classList.remove('is-active'));
    if (!line) return;
    let selector = `.code-line[data-line="${Number(line)}"]`;
    if (className) {
      const section = [...scroll.querySelectorAll('.code-section')].find(
        (node) => node.dataset.className === className
      );
      const target = section?.querySelector(selector);
      if (target) {
        target.classList.add('is-active');
        target.scrollIntoView({ block: 'nearest' });
        return;
      }
    }
    const target = scroll.querySelector(selector);
    if (target) {
      target.classList.add('is-active');
      target.scrollIntoView({ block: 'nearest' });
    }
  };

  return { highlight, noteBox };
}

function makeSection(section, noteBox) {
  const wrapper = document.createElement('section');
  wrapper.className = 'code-section';
  if (section.name) wrapper.dataset.className = section.name;

  const title = document.createElement('h4');
  title.className = 'code-title';
  title.innerHTML = `<span>${escapeHtml(section.name || 'código')}</span><span>somente leitura</span>`;
  wrapper.appendChild(title);

  const list = document.createElement('ol');
  list.className = 'code-lines';
  for (const line of section.lines) {
    const item = document.createElement('li');
    item.className = 'code-line';
    item.dataset.line = String(line.line);
    if (section.name) item.dataset.className = section.name;
    if (line.text === '') item.classList.add('is-empty');
    if (line.note) {
      item.classList.add('has-note');
      item.tabIndex = 0;
      item.setAttribute('role', 'note');
      item.setAttribute('aria-label', `Linha ${line.line}. ${line.note}`);
      const show = () => {
        noteBox.innerHTML = `<strong>Linha ${line.line}:</strong> ${escapeHtml(line.note)}`;
      };
      item.addEventListener('mouseenter', show);
      item.addEventListener('focus', show);
      item.addEventListener('click', show);
      item.addEventListener('keydown', (event) => {
        if (event.key === 'Enter' || event.key === ' ') {
          event.preventDefault();
          show();
        }
      });
    }
    item.innerHTML =
      `<span class="code-line__number" aria-hidden="true">${line.line}</span>` +
      `<span class="code-line__text">${line.text ? escapeHtml(line.text) : '&nbsp;'}</span>`;
    list.appendChild(item);
  }
  wrapper.appendChild(list);
  return wrapper;
}
