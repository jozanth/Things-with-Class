import { escapeHtml } from './dom.js';

export function renderInspector(container, { state, stack = null, viewingStep = null }) {
  const stackItems = stack || state.stack || [];
  const html = [];
  if (viewingStep !== null) {
    html.push(
      `<div class="feedback feedback--info"><strong>Modo histórico</strong>` +
        `<p>Mostrando o estado depois do passo ${escapeHtml(viewingStep)}. Ações novas voltam ao estado atual.</p></div>`
    );
  }

  html.push('<div class="inspector">');
  html.push('<section class="inspector-section" aria-label="Variáveis globais">');
  html.push('<h4>Variáveis globais</h4>');
  if (state.globals.length) {
    for (const item of state.globals) {
      html.push(
        `<div class="global-row"><code>${escapeHtml(item.name)}</code>` +
          `<span>${escapeHtml(item.described)}</span></div>`
      );
    }
  } else {
    html.push('<p class="empty">Nenhuma variável global ainda.</p>');
  }
  html.push('</section>');

  html.push('<section class="inspector-section" aria-label="Objetos no heap">');
  html.push(`<h4>Heap (${state.heap.length} objeto${state.heap.length === 1 ? '' : 's'})</h4>`);
  if (state.heap.length) {
    for (const object of state.heap) {
      const label =
        object.kind === 'instance'
          ? `Instância ${object.className} obj#${object.id}`
          : `${object.kind === 'list' ? 'Lista' : 'Dicionário'} obj#${object.id}`;
      html.push(`<article class="object-card" aria-label="${escapeHtml(label)}">`);
      html.push('<div class="object-card__head">');
      html.push(
        `<span class="object-card__title">obj#${object.id} · ${escapeHtml(object.className)}</span>` +
          `<span class="badge">${object.refCount} ref.</span>`
      );
      html.push('</div>');
      html.push(`<p class="object-card__repr">${escapeHtml(object.described)}</p>`);
      if (object.aliases.length) {
        html.push(
          `<p class="small muted">Aliases: ${object.aliases
            .map((name) => `<code>${escapeHtml(name)}</code>`)
            .join(', ')}</p>`
        );
      }
      if (object.kind === 'instance' && object.attrs.length) {
        html.push('<dl class="attr-list">');
        for (const attr of object.attrs) {
          html.push(
            `<div class="attr-row"><dt>${escapeHtml(attr.name)}</dt>` +
              `<dd>${escapeHtml(attr.described)}</dd></div>`
          );
        }
        html.push('</dl>');
      } else if (object.kind === 'list') {
        html.push(
          `<p class="small muted">Itens: ${
            object.items.length ? object.items.map((item) => escapeHtml(item.described)).join(', ') : 'vazia'
          }</p>`
        );
      } else if (object.kind === 'dict') {
        html.push('<dl class="attr-list">');
        for (const entry of object.entries) {
          html.push(
            `<div class="attr-row"><dt>${escapeHtml(entry.keyDescribed)}</dt>` +
              `<dd>${escapeHtml(entry.described)}</dd></div>`
          );
        }
        html.push('</dl>');
      }
      html.push('</article>');
    }
  } else {
    html.push('<p class="empty">O heap está vazio.</p>');
  }
  html.push('</section>');

  html.push('<section class="inspector-section" aria-label="Classes e MRO">');
  html.push('<h4>Classes e MRO</h4>');
  if (state.classes.length) {
    for (const item of state.classes) {
      html.push('<div class="object-card">');
      html.push(`<div class="object-card__title">${escapeHtml(item.name)}</div>`);
      html.push(
        `<ol class="mro-list" aria-label="MRO de ${escapeHtml(item.name)}">${item.mro
          .map((name) => `<li><code>${escapeHtml(name)}</code></li>`)
          .join('')}</ol>`
      );
      if (item.classAttrs.length) {
        html.push('<dl class="attr-list" style="margin-top:.3rem">');
        for (const attr of item.classAttrs) {
          html.push(
            `<div class="attr-row"><dt>${escapeHtml(attr.name)}</dt>` +
              `<dd>${escapeHtml(attr.described)}</dd></div>`
          );
        }
        html.push('</dl>');
      }
      html.push('</div>');
    }
  } else {
    html.push('<p class="empty">Nenhuma classe de modelo em uso.</p>');
  }
  html.push('</section>');

  html.push('<section class="inspector-section" aria-label="Pilha de chamadas">');
  html.push('<h4>Pilha de chamadas</h4>');
  if (stackItems.length) {
    html.push('<ol class="stack-list">');
    for (const frame of stackItems) {
      html.push(
        `<li>${escapeHtml(frame.className)}.${escapeHtml(frame.method)} ` +
          `<span class="muted">(self=${escapeHtml(frame.self || '—')})</span></li>`
      );
    }
    html.push('</ol>');
  } else {
    html.push('<p class="empty">Nenhuma chamada em andamento. Selecione um evento do trace para ver a pilha daquele momento.</p>');
  }
  html.push('</section>');

  if (state.collected.length) {
    html.push('<section class="inspector-section" aria-label="Objetos coletados">');
    html.push('<h4>Objetos coletados</h4><ul class="collected-list">');
    for (const item of state.collected) {
      html.push(
        `<li>obj#${item.id} · ${escapeHtml(item.className)} — coletado no passo ${item.step}</li>`
      );
    }
    html.push('</ul></section>');
  }

  html.push('</div>');
  container.innerHTML = html.join('');
}
