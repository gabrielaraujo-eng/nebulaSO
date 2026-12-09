const ICONS = {
  minimize: 'minus', maximize: 'square', restore: 'copy', close: 'x'
};

function button(icon, label, className = '') {
  const el = document.createElement('button');
  el.type = 'button';
  el.className = `window-control ${className}`.trim();
  el.setAttribute('aria-label', label);
  el.innerHTML = `<i data-lucide="${icon}"></i>`;
  return el;
}

export class WindowManager {
  constructor({ layer, appDefinitions, getContext, onChange = () => {} }) {
    this.layer = layer;
    this.apps = appDefinitions;
    this.getContext = getContext;
    this.onChange = onChange;
    this.windows = new Map();
    this.zIndex = 20;
    this.sequence = 0;
  }

  open(appId, params = {}) {
    const app = this.apps[appId];
    if (!app) return null;
    if (app.singleInstance) {
      const existing = [...this.windows.values()].find(win => win.appId === appId);
      if (existing) {
        if (existing.minimized) this.restore(existing.id);
        this.focus(existing.id);
        return existing;
      }
    }

    const id = `window-${++this.sequence}`;
    const compact = window.innerWidth <= 700;
    const width = compact ? Math.max(280, this.layer.clientWidth - 12) : Math.min(app.width || 640, Math.max(320, this.layer.clientWidth - 24));
    const height = compact ? Math.max(200, this.layer.clientHeight - 12) : Math.min(app.height || 450, Math.max(240, this.layer.clientHeight - 30));
    const offset = (this.sequence - 1) % 7 * 24;
    const left = compact ? 6 : Math.max(8, Math.round((this.layer.clientWidth - width) / 2 + offset - 50));
    const top = compact ? 6 : Math.max(8, Math.round((this.layer.clientHeight - height) / 2 + offset - 28));
    const el = document.createElement('section');
    el.className = 'app-window';
    el.dataset.windowId = id;
    el.dataset.appId = appId;
    el.setAttribute('role', 'dialog');
    el.setAttribute('aria-label', app.title);
    el.style.width = `${width}px`;
    el.style.height = `${height}px`;
    el.style.left = `${left}px`;
    el.style.top = `${top}px`;
    el.style.zIndex = String(++this.zIndex);
    if (app.color) el.style.setProperty('--app-color', app.color);

    const titlebar = document.createElement('header');
    titlebar.className = 'window-titlebar';
    titlebar.innerHTML = `<span class="window-app-glyph"><i data-lucide="${app.icon || 'app-window'}"></i></span><span class="window-title">${app.title}</span>`;
    const controls = document.createElement('div');
    controls.className = 'window-controls';
    const minimizeButton = button(ICONS.minimize, 'Minimizar');
    const maximizeButton = button(ICONS.maximize, 'Maximizar', 'maximize-control');
    const closeButton = button(ICONS.close, 'Fechar', 'close');
    controls.append(minimizeButton, maximizeButton, closeButton);
    titlebar.append(controls);

    const body = document.createElement('div');
    body.className = 'window-body';
    body.setAttribute('tabindex', '-1');
    const resizeHandle = document.createElement('span');
    resizeHandle.className = 'window-resize-handle';
    resizeHandle.setAttribute('aria-hidden', 'true');
    el.append(titlebar, body, resizeHandle);
    this.layer.append(el);

    const instance = { id, appId, app, element: el, body, title: app.title, minimized: false, maximized: false, restoreRect: null, cleanup: null, params };
    this.windows.set(id, instance);

    minimizeButton.addEventListener('click', event => { event.stopPropagation(); this.minimize(id); });
    maximizeButton.addEventListener('click', event => { event.stopPropagation(); this.toggleMaximize(id); });
    closeButton.addEventListener('click', event => { event.stopPropagation(); this.close(id); });
    el.addEventListener('pointerdown', () => this.focus(id));
    titlebar.addEventListener('dblclick', event => { if (!event.target.closest('.window-controls')) this.toggleMaximize(id); });
    this.#enableInteractions(instance);

    try {
      const cleanup = app.render(body, this.getContext(instance), instance);
      if (typeof cleanup === 'function') instance.cleanup = cleanup;
    } catch (error) {
      console.error(`Falha ao abrir ${app.title}`, error);
      body.innerHTML = `<div class="empty-state"><span class="empty-icon"><i data-lucide="triangle-alert"></i></span><strong>Não foi possível abrir este aplicativo</strong><p>Feche a janela e tente novamente.</p></div>`;
    }

    requestAnimationFrame(() => el.classList.add('is-visible'));
    window.lucide?.createIcons?.({ attrs: { 'stroke-width': 1.8 } });
    this.focus(id);
    this.onChange();
    return instance;
  }

  #enableInteractions(instance) {
    const { element, app } = instance;
    const api = window.interact;
    if (typeof api !== 'function') {
      let start = null;
      element.querySelector('.window-titlebar').addEventListener('pointerdown', event => {
        if (event.target.closest('.window-controls') || instance.maximized) return;
        start = { x: event.clientX, y: event.clientY, left: element.offsetLeft, top: element.offsetTop };
        event.currentTarget.setPointerCapture?.(event.pointerId);
      });
      element.querySelector('.window-titlebar').addEventListener('pointermove', event => {
        if (!start) return;
        element.style.left = `${Math.max(0, start.left + event.clientX - start.x)}px`;
        element.style.top = `${Math.max(0, start.top + event.clientY - start.y)}px`;
      });
      element.querySelector('.window-titlebar').addEventListener('pointerup', () => { start = null; });
      return;
    }
    const draggable = api(element).draggable({
      allowFrom: '.window-titlebar', ignoreFrom: '.window-controls, button', inertia: true,
      modifiers: [api.modifiers.restrictRect({ restriction: this.layer, endOnly: true })],
      listeners: { move: event => {
        if (instance.maximized) return;
        const left = Number.parseFloat(element.style.left) || 0;
        const top = Number.parseFloat(element.style.top) || 0;
        element.style.left = `${left + event.dx}px`;
        element.style.top = `${top + event.dy}px`;
      } }
    });
    draggable.resizable({
      edges: { right: true, bottom: true }, inertia: true,
      modifiers: [api.modifiers.restrictSize({ min: { width: Math.min(app.minWidth || 320, element.offsetWidth), height: Math.min(app.minHeight || 220, element.offsetHeight) }, max: { width: this.layer.clientWidth, height: this.layer.clientHeight } })],
      listeners: { move: event => {
        if (instance.maximized) return;
        element.style.width = `${event.rect.width}px`;
        element.style.height = `${event.rect.height}px`;
      } }
    });
    instance.interactable = draggable;
  }

  focus(id) {
    const instance = this.windows.get(id);
    if (!instance) return;
    this.windows.forEach(win => win.element.classList.toggle('is-active', win.id === id && !win.minimized));
    if (instance.minimized) {
      instance.minimized = false;
      instance.element.classList.remove('is-minimized');
    }
    instance.element.style.zIndex = String(++this.zIndex);
    this.onChange();
  }

  minimize(id) {
    const instance = this.windows.get(id);
    if (!instance) return;
    instance.minimized = true;
    instance.element.classList.add('is-minimized');
    instance.element.classList.remove('is-active');
    const remaining = [...this.windows.values()].filter(win => win.id !== id && !win.minimized).sort((a, b) => Number(b.element.style.zIndex) - Number(a.element.style.zIndex))[0];
    if (remaining) this.focus(remaining.id);
    this.onChange();
  }

  restore(id) {
    const instance = this.windows.get(id);
    if (!instance) return;
    instance.minimized = false;
    instance.element.classList.remove('is-minimized');
    this.focus(id);
  }

  toggleMaximize(id) {
    const instance = this.windows.get(id);
    if (!instance) return;
    const control = instance.element.querySelector('.maximize-control');
    if (!instance.maximized) {
      instance.restoreRect = { left: instance.element.style.left, top: instance.element.style.top, width: instance.element.style.width, height: instance.element.style.height };
      instance.maximized = true;
      instance.element.classList.add('is-maximized');
      if (control) { control.innerHTML = '<i data-lucide="copy"></i>'; control.setAttribute('aria-label', 'Restaurar'); }
    } else {
      instance.maximized = false;
      instance.element.classList.remove('is-maximized');
      Object.assign(instance.element.style, instance.restoreRect || {});
      if (control) { control.innerHTML = '<i data-lucide="square"></i>'; control.setAttribute('aria-label', 'Maximizar'); }
    }
    window.lucide?.createIcons?.();
    this.focus(id);
  }

  close(id) {
    const instance = this.windows.get(id);
    if (!instance) return;
    if (instance.beforeClose && !instance.beforeClose()) return;
    try { instance.cleanup?.(); } catch (error) { console.warn('Limpeza do aplicativo falhou.', error); }
    instance.interactable?.unset?.();
    instance.element.remove();
    this.windows.delete(id);
    const next = [...this.windows.values()].filter(win => !win.minimized).sort((a, b) => Number(b.element.style.zIndex) - Number(a.element.style.zIndex))[0];
    if (next) this.focus(next.id);
    this.onChange();
  }

  closeApp(appId) { [...this.windows.values()].filter(win => win.appId === appId).forEach(win => this.close(win.id)); }
  closeAll() { [...this.windows.keys()].forEach(id => this.close(id)); }
  getWindows() { return [...this.windows.values()].map(win => ({ id: win.id, appId: win.appId, title: win.title, icon: win.app.icon, color: win.app.color, minimized: win.minimized, maximized: win.maximized, active: win.element.classList.contains('is-active') })); }
  get(id) { return this.windows.get(id) || null; }
  updateTitle(id, title) { const win = this.windows.get(id); if (win) { win.title = title; win.element.querySelector('.window-title').textContent = title; this.onChange(); } }
}
