const STORAGE_KEY = 'turtlewatch-widget-layout-v1';

function readLayout() {
  try {
    const value = JSON.parse(localStorage.getItem(STORAGE_KEY) || '{}');
    return value && typeof value === 'object' ? value : {};
  } catch (_) {
    return {};
  }
}

function writeLayout(layout) {
  try { localStorage.setItem(STORAGE_KEY, JSON.stringify(layout)); } catch (_) { /* local storage is optional */ }
}

function number(value, fallback) {
  const parsed = Number(value);
  return Number.isFinite(parsed) ? parsed : fallback;
}

export function initWidgetLayout() {
  const header = document.querySelector('header');
  const pages = [...document.querySelectorAll('main > section.page')];
  if (!header || !pages.length || document.getElementById('widget-layout-toggle')) return;

  const toggle = document.createElement('button');
  toggle.type = 'button';
  toggle.id = 'widget-layout-toggle';
  toggle.className = 'widget-layout-toggle';
  toggle.setAttribute('aria-pressed', 'false');
  toggle.textContent = 'Fenster anordnen';
  header.append(toggle);

  const status = document.createElement('output');
  status.id = 'widget-layout-status';
  status.className = 'widget-layout-status';
  status.setAttribute('role', 'status');
  header.append(status);

  const layout = readLayout();
  let editing = false;
  let activePage = 'overview';
  let drag = null;

  const pageFor = id => pages.find(page => page.id === id);
  const pageTitle = page => page?.querySelector('h2')?.textContent?.trim() || page?.id || 'Modul';
  const chrome = [header, document.querySelector('main > aside'), document.querySelector('main > nav'), document.getElementById('message')].filter(Boolean);
  const viewportBounds = page => {
    const chromeBottom = Math.max(0, ...chrome.map(node => node.getBoundingClientRect().bottom));
    const width = Math.min(page.offsetWidth, Math.max(1, window.innerWidth - 8));
    const height = Math.min(page.offsetHeight, Math.max(1, window.innerHeight - chromeBottom - 8));
    return {
      minLeft: 4,
      maxLeft: Math.max(4, window.innerWidth - width - 4),
      minTop: Math.min(chromeBottom + 8, Math.max(4, window.innerHeight - height - 4)),
      maxTop: Math.max(4, window.innerHeight - height - 4),
    };
  };
  const clampPosition = (page, left, top) => {
    const bounds = viewportBounds(page);
    return {
      left: Math.max(bounds.minLeft, Math.min(left, bounds.maxLeft)),
      top: Math.max(bounds.minTop, Math.min(top, bounds.maxTop)),
    };
  };

  function savePage(page) {
    if (!page) return;
    const rect = page.getBoundingClientRect();
    const position = clampPosition(page, rect.left, rect.top);
    page.style.left = `${position.left}px`;
    page.style.top = `${position.top}px`;
    layout[page.id] = {
      left: Math.round(position.left), top: Math.round(position.top),
      width: Math.round(rect.width), height: Math.round(rect.height),
    };
    writeLayout(layout);
  }

  function restorePage(page) {
    if (!page) return;
    const saved = layout[page.id];
    const availableWidth = Math.max(1, window.innerWidth - 8);
    const chromeBottom = Math.max(0, ...chrome.map(node => node.getBoundingClientRect().bottom));
    const availableHeight = Math.max(1, window.innerHeight - chromeBottom - 8);
    if (!saved) {
      const rect = page.getBoundingClientRect();
      const position = clampPosition(page, rect.left, rect.top);
      page.style.left = `${position.left}px`;
      page.style.top = `${position.top}px`;
      return;
    }
    const width = Math.min(availableWidth, Math.max(Math.min(280, availableWidth), Math.min(number(saved.width, page.offsetWidth), availableWidth)));
    const height = Math.min(availableHeight, Math.max(Math.min(220, availableHeight), Math.min(number(saved.height, page.offsetHeight), availableHeight)));
    page.style.width = `${width}px`;
    page.style.height = `${height}px`;
    // Apply the stored size before clamping the position. Otherwise the
    // normal-flow height can push a valid saved top value upward.
    const position = clampPosition(page, number(saved.left, 8), number(saved.top, 8));
    page.style.left = `${position.left}px`;
    page.style.top = `${position.top}px`;
  }

  function clearWindowStyles(page) {
    page.style.left = '';
    page.style.top = '';
    page.style.width = '';
    page.style.height = '';
  }

  function lockPageContent(page, locked) {
    if (!page) return;
    page.classList.toggle('widget-window-content-locked', locked);
    for (const element of page.querySelectorAll('input, select, textarea, button:not(.widget-window-grip), summary, a')) {
      if (locked) {
        if (!Object.prototype.hasOwnProperty.call(element.dataset, 'widgetPreviousTabindex')) {
          element.dataset.widgetPreviousTabindex = element.getAttribute('tabindex') ?? '';
        }
        if ('disabled' in element) {
          element.dataset.widgetPreviousDisabled = String(element.disabled);
          element.disabled = true;
        }
        element.tabIndex = -1;
      } else {
        if ('disabled' in element && Object.prototype.hasOwnProperty.call(element.dataset, 'widgetPreviousDisabled')) {
          element.disabled = element.dataset.widgetPreviousDisabled === 'true';
          delete element.dataset.widgetPreviousDisabled;
        }
        const previous = element.dataset.widgetPreviousTabindex;
        if (previous === '') element.removeAttribute('tabindex');
        else if (previous !== undefined) element.setAttribute('tabindex', previous);
        delete element.dataset.widgetPreviousTabindex;
      }
    }
    if (locked && page.contains(document.activeElement)) document.activeElement.blur();
  }

  function blockEditingInteraction(event) {
    if (!editing) return;
    const target = event.target instanceof Element ? event.target : null;
    if (!target) return;
    if (target.closest('#widget-layout-toggle, .widget-window-grip')) return;
    // The browser's native resize handle belongs to the active fixed page.
    if (event.type === 'pointerdown' && target === pageFor(activePage)) return;
    event.preventDefault();
    event.stopPropagation();
  }

  function setEditing(next) {
    // Read the geometry while the fixed widget styles are still applied.
    // Clearing them first would measure the normal document-flow position
    // and overwrite the user's saved arrangement.
    if (!next && activePage) savePage(pageFor(activePage));
    editing = next;
    document.body.classList.toggle('widget-layout-editing', editing);
    toggle.setAttribute('aria-pressed', String(editing));
    toggle.textContent = editing ? 'Anordnung fertig' : 'Fenster anordnen';
    status.textContent = editing ? 'Bearbeitungsmodus: Fenster am Griff verschieben und an der Ecke vergrößern.' : '';
    for (const page of pages) {
      page.classList.toggle('widget-window', editing && page.id === activePage);
      const grip = page.querySelector('.widget-window-grip');
      if (grip) grip.hidden = !(editing && page.id === activePage);
      lockPageContent(page, editing && page.id === activePage);
      if (!editing) clearWindowStyles(page);
    }
    if (editing) restorePage(pageFor(activePage));
  }

  function move(x, y) {
    if (!drag) return;
    const page = drag.page;
    const position = clampPosition(page, x - drag.offsetX, y - drag.offsetY);
    page.style.left = `${position.left}px`;
    page.style.top = `${position.top}px`;
  }

  function finish(commit = true) {
    if (!drag) return;
    const { page, pointerId } = drag;
    try { drag.grip.releasePointerCapture(pointerId); } catch (_) { /* capture may already be gone */ }
    drag = null;
    page.classList.remove('widget-window-dragging');
    if (commit) savePage(page);
  }

  function addGrip(page) {
    if (page.querySelector('.widget-window-grip')) return;
    const grip = document.createElement('button');
    grip.type = 'button';
    grip.className = 'widget-window-grip';
    grip.hidden = true;
    grip.textContent = '↕↔';
    grip.title = 'Fenster verschieben';
    grip.setAttribute('aria-label', `${pageTitle(page)} verschieben`);
    page.prepend(grip);
    grip.addEventListener('pointerdown', event => {
      if (!editing || page.id !== activePage || event.button !== 0) return;
      event.preventDefault();
      const rect = page.getBoundingClientRect();
      drag = { page, grip, pointerId: event.pointerId, offsetX: event.clientX - rect.left, offsetY: event.clientY - rect.top };
      page.classList.add('widget-window-dragging');
      grip.setPointerCapture?.(event.pointerId);
    });
    grip.addEventListener('pointermove', event => { if (drag?.page === page) move(event.clientX, event.clientY); });
    grip.addEventListener('pointerup', () => finish(true));
    grip.addEventListener('pointercancel', () => finish(false));
    grip.addEventListener('keydown', event => {
      if (!editing || page.id !== activePage || !event.altKey || !['ArrowUp', 'ArrowDown', 'ArrowLeft', 'ArrowRight'].includes(event.key)) return;
      event.preventDefault();
      const rect = page.getBoundingClientRect();
      const step = event.shiftKey ? 40 : 10;
      const dx = event.key === 'ArrowLeft' ? -step : event.key === 'ArrowRight' ? step : 0;
      const dy = event.key === 'ArrowUp' ? -step : event.key === 'ArrowDown' ? step : 0;
      const position = clampPosition(page, rect.left + dx, rect.top + dy);
      page.style.left = `${position.left}px`;
      page.style.top = `${position.top}px`;
      savePage(page);
    });
  }

  function activate(id) {
    if (editing && id && id !== activePage) savePage(pageFor(activePage));
    activePage = id || activePage;
    for (const page of pages) {
      page.classList.toggle('widget-window', editing && page.id === activePage);
      const grip = page.querySelector('.widget-window-grip');
      if (grip) grip.hidden = !(editing && page.id === activePage);
      lockPageContent(page, editing && page.id === activePage);
      if (editing && page.id === activePage) restorePage(page);
      else clearWindowStyles(page);
    }
    // Scenario mode can change the active page's content while navigation is
    // still being laid out. Reapply the viewport clamp after that reflow.
    if (editing) requestAnimationFrame(() => restorePage(pageFor(activePage)));
  }

  pages.forEach(addGrip);
  for (const type of ['pointerdown', 'click', 'dblclick', 'input', 'change', 'keydown', 'keyup', 'beforeinput']) {
    document.addEventListener(type, blockEditingInteraction, true);
  }
  toggle.addEventListener('click', () => setEditing(!editing));
  document.addEventListener('tw-navigation', event => activate(event.detail));
  window.addEventListener('resize', () => {
    if (editing) restorePage(pageFor(activePage));
  });
  document.addEventListener('tw-scenario-mode', () => {
    if (!editing) return;
    requestAnimationFrame(() => restorePage(pageFor(activePage)));
  });
  window.addEventListener('beforeunload', () => { if (editing) savePage(pageFor(activePage)); });
  activate(activePage);
}
