import { collapseEventModule, eventLayout, moduleLabels, moveEventModule } from './workshop-event-layout.js';

// Module sorting has its own pointer/keyboard lifecycle. It never handles Flow's data-order-* controls.
export function initEventModules(app, { currentEvent, persist }) {
  let drag;
  let suppressClick = false;
  const columns = () => [...app.querySelectorAll('[data-module-column]')];
  const announce = message => { const node = app.querySelector('[data-module-status]'); if (node) node.textContent = message; };
  const focus = id => [...app.querySelectorAll('[data-event-module]')]
    .find(node => node.dataset.eventModule === id)?.querySelector('[data-module-grip]')?.focus({ preventScroll: true });
  const save = (id, update) => persist(event => update(event), () => focus(id));

  function destination(id, direction) {
    const layout = eventLayout(currentEvent());
    const column = layout.columns.findIndex(ids => ids.includes(id));
    const ids = layout.columns[column];
    const index = ids.indexOf(id);
    if (direction === 'across') return { id, column: 1 - column };
    if (direction === 'up' && index > 0) return { id, column, before: ids[index - 1] };
    if (direction === 'down' && index < ids.length - 1) return { id, column, before: ids[index + 2] };
  }

  function start(handle, pointer) {
    const node = handle.closest('[data-event-module]');
    if (!node || app.querySelector('main[aria-busy="true"]')) return;
    drag = { handle, node, id: node.dataset.eventModule, pointer,
      next: undefined, originalParent: node.parentElement, originalNext: node.nextSibling };
    handle.setAttribute('aria-pressed', 'true');
    node.dataset.moduleDragging = '';
    announce('正在移动' + moduleLabels[drag.id] + '。方向键调整，回车保存，Escape 取消。');
  }

  function preview(next) {
    const column = columns()[next.column];
    if (!column) return;
    const before = [...column.querySelectorAll(':scope > [data-event-module]')].find(node => node.dataset.eventModule === next.before);
    column.insertBefore(drag.node, before ?? null);
    drag.next = next;
  }

  function end(commit) {
    if (!drag) return;
    const { handle, node, next, id, originalParent, originalNext, pointer } = drag;
    drag = undefined;
    if (pointer != null && app.hasPointerCapture(pointer)) app.releasePointerCapture(pointer);
    delete node.dataset.moduleDragging;
    handle.removeAttribute('aria-pressed');
    // Until the normal Studio save succeeds, the persisted layout remains the displayed baseline.
    originalParent.insertBefore(node, originalNext?.parentElement === originalParent ? originalNext : null);
    if (commit && next) save(id, event => moveEventModule(event, next));
    else { announce('已取消移动'); focus(id); }
  }

  app.addEventListener('click', event => {
    const node = event.target.closest('[data-event-module]');
    const button = event.target.closest('button');
    if (!node || !button) return;
    const id = node.dataset.eventModule;
    if (button.hasAttribute('data-module-toggle')) {
      const collapsed = button.getAttribute('aria-expanded') === 'true';
      save(id, event => collapseEventModule(event, id, collapsed));
    } else if (button.dataset.moduleMove) {
      const next = destination(id, button.dataset.moduleMove);
      if (next) save(id, event => moveEventModule(event, next));
    } else if (button.hasAttribute('data-module-grip')) {
      if (suppressClick) { suppressClick = false; return; }
      const menu = node.querySelector('.event-module-menu');
      menu.open = !menu.open;
    }
  });

  app.addEventListener('keydown', event => {
    if (drag && event.key === 'Escape') {
      event.preventDefault();
      end(false);
      return;
    }
    const handle = event.target.closest('[data-module-grip]');
    if (!handle) return;
    if (!drag && [' ', 'Enter'].includes(event.key)) {
      event.preventDefault();
      start(handle);
      return;
    }
    if (!drag || drag.handle !== handle || drag.pointer != null) return;
    if (['Escape', 'Enter', ' '].includes(event.key)) {
      event.preventDefault();
      end(event.key !== 'Escape');
      return;
    }
    if (!['ArrowUp', 'ArrowDown', 'ArrowLeft', 'ArrowRight'].includes(event.key)) return;
    event.preventDefault();
    const hosts = columns();
    let column = hosts.indexOf(drag.node.parentElement);
    const siblings = [...hosts[column].querySelectorAll(':scope > [data-event-module]')];
    const index = siblings.indexOf(drag.node);
    let before;
    if (event.key === 'ArrowUp') { if (!index) return; before = siblings[index - 1].dataset.eventModule; }
    if (event.key === 'ArrowDown') { if (index === siblings.length - 1) return; before = siblings[index + 2]?.dataset.eventModule; }
    if (event.key === 'ArrowLeft' || event.key === 'ArrowRight') {
      const nextColumn = event.key === 'ArrowLeft' ? 0 : 1;
      if (nextColumn === column) return;
      column = nextColumn;
    }
    preview({ id: drag.id, column, before });
    handle.focus({ preventScroll: true });
    drag.node.scrollIntoView({ block: 'nearest' });
    announce(moduleLabels[drag.id] + '，' + (column ? '右栏' : '左栏') + '第 ' +
      ([...hosts[column].children].indexOf(drag.node) + 1) + ' 位。回车保存。');
  });

  app.addEventListener('pointerdown', event => {
    const handle = event.target.closest('[data-module-grip]');
    if (!handle || event.button !== 0 || drag) return;
    start(handle, event.pointerId);
    if (!drag) return;
    drag.x = event.clientX;
    drag.y = event.clientY;
    // Capture on the stable app root: reparenting the module would release capture on its handle.
    app.setPointerCapture(event.pointerId);
  });
  app.addEventListener('pointermove', event => {
    if (!drag || drag.pointer !== event.pointerId) return;
    if (!drag.moved && Math.hypot(event.clientX - drag.x, event.clientY - drag.y) < 7) return;
    drag.moved = true;
    const hosts = columns();
    const host = document.elementFromPoint(event.clientX, event.clientY)?.closest('[data-module-column]');
    if (!host) return;
    const siblings = [...host.querySelectorAll(':scope > [data-event-module]')].filter(node => node !== drag.node);
    const before = siblings.find(node => { const box = node.getBoundingClientRect(); return event.clientY < box.top + box.height / 2; });
    preview({ id: drag.id, column: hosts.indexOf(host), before: before?.dataset.eventModule });
    if (event.clientY < 70) window.scrollBy(0, -18);
    else if (event.clientY > window.innerHeight - 70) window.scrollBy(0, 18);
  });
  app.addEventListener('pointerup', event => {
    if (!drag || drag.pointer !== event.pointerId) return;
    const moved = drag.moved;
    suppressClick = Boolean(moved);
    if (moved) setTimeout(() => { suppressClick = false; }, 0);
    end(Boolean(moved));
  });
  app.addEventListener('pointercancel', event => { if (drag?.pointer === event.pointerId) end(false); });
  app.addEventListener('lostpointercapture', event => {
    if (event.target === app && drag?.pointer === event.pointerId) end(false);
  });
  window.addEventListener('hashchange', () => end(false));
}
