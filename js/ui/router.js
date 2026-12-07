const routes = [
  { pattern: /^\/$/, name: 'home' },
  { pattern: /^\/estacoes\/?$/, name: 'home' },
  { pattern: /^\/estacao\/(\d+)\/?$/, name: 'station' },
  { pattern: /^\/bancada\/?$/, name: 'bench' },
  { pattern: /^\/glossario\/?$/, name: 'glossary' },
  { pattern: /^\/sobre\/?$/, name: 'about' },
  { pattern: /^\/testes\/?$/, name: 'tests' }
];

export function currentPath() {
  const raw = window.location.hash.replace(/^#/, '') || '/';
  return raw.startsWith('/') ? raw : `/${raw}`;
}

export function parseRoute(path = currentPath()) {
  for (const route of routes) {
    const match = path.match(route.pattern);
    if (match) return { name: route.name, params: match.slice(1), path };
  }
  return { name: 'notfound', params: [], path };
}

export function navigate(path) {
  const target = path.startsWith('#') ? path : `#${path.startsWith('/') ? path : `/${path}`}`;
  if (window.location.hash === target) {
    window.dispatchEvent(new HashChangeEvent('hashchange'));
  } else {
    window.location.hash = target;
  }
}

export function onRouteChange(handler) {
  window.addEventListener('hashchange', () => handler(parseRoute()));
  return () => handler(parseRoute());
}

export function setActiveNav(name) {
  const map = {
    home: '#/',
    station: '#/',
    bench: '#/bancada',
    glossary: '#/glossario',
    about: '#/sobre',
    tests: '#/testes',
    notfound: '#/'
  };
  const active = map[name] || '#/';
  document.querySelectorAll('[data-nav]').forEach((link) => {
    if (link.getAttribute('href') === active) link.setAttribute('aria-current', 'page');
    else link.removeAttribute('aria-current');
  });
}

export function stationPath(id) {
  return `#/estacao/${id}`;
}
