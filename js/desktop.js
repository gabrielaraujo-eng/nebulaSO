function escapeHtml(value) { return String(value).replace(/[&<>"']/g, char => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[char])); }

export function createDesktop({ root, apps, getDesktopState, saveDesktopState, openApp, onContextMenu }) {
  let selected = null;
  function render() {
    const state = getDesktopState();
    const order = state.iconOrder || [];
    const ordered = [...apps].sort((a, b) => {
      const ai = order.indexOf(a.id); const bi = order.indexOf(b.id);
      return (ai === -1 ? 999 : ai) - (bi === -1 ? 999 : bi);
    });
    const overrides = state.iconOverrides || {};
    root.innerHTML = '';
    root.classList.toggle('icon-small', getDesktopState().iconSize === 'small');
    root.classList.toggle('icon-large', getDesktopState().iconSize === 'large');
    ordered.forEach(app => {
      const override = overrides[app.id] || {};
      const button = document.createElement('button');
      button.type = 'button'; button.className = 'desktop-icon'; button.draggable = true;
      button.dataset.app = app.id; button.dataset.icon = override.icon || app.icon;
      button.setAttribute('aria-label', override.label || app.title);
      button.style.setProperty('--app-color', app.color);
      button.innerHTML = `<span class="app-glyph"><i data-lucide="${escapeHtml(override.icon || app.icon)}"></i></span><span class="desktop-label">${escapeHtml(override.label || app.title)}</span>`;
      button.addEventListener('click', event => {
        root.querySelectorAll('.desktop-icon').forEach(icon => icon.classList.toggle('is-selected', icon === button));
        selected = app.id;
        if (window.matchMedia('(pointer: coarse)').matches) openApp(app.id);
      });
      button.addEventListener('dblclick', () => openApp(app.id));
      button.addEventListener('keydown', event => { if (event.key === 'Enter' || event.key === ' ') { event.preventDefault(); openApp(app.id); } });
      button.addEventListener('contextmenu', event => { event.preventDefault(); event.stopPropagation(); onContextMenu({ type: 'icon', app, override, x: event.clientX, y: event.clientY }); });
      button.addEventListener('dragstart', event => { event.dataTransfer.setData('text/plain', app.id); event.dataTransfer.effectAllowed = 'move'; button.classList.add('is-selected'); root.classList.add('is-dragging'); });
      button.addEventListener('dragend', () => { root.classList.remove('is-dragging'); root.querySelectorAll('.drop-target').forEach(item => item.classList.remove('drop-target')); });
      button.addEventListener('dragover', event => { event.preventDefault(); button.classList.add('drop-target'); });
      button.addEventListener('dragleave', () => button.classList.remove('drop-target'));
      button.addEventListener('drop', event => {
        event.preventDefault(); button.classList.remove('drop-target');
        const sourceId = event.dataTransfer.getData('text/plain');
        if (!sourceId || sourceId === app.id) return;
        const source = [...root.querySelectorAll('.desktop-icon')].find(item => item.dataset.app === sourceId);
        if (source) { root.insertBefore(source, button); saveOrder(); }
      });
      root.append(button);
    });
    window.lucide?.createIcons?.();
  }
  function saveOrder() {
    const iconOrder = [...root.querySelectorAll('.desktop-icon')].map(button => button.dataset.app);
    saveDesktopState({ ...getDesktopState(), iconOrder });
  }
  function resetOrder() { saveDesktopState({ ...getDesktopState(), iconOrder: [] }); render(); }
  function updateOverride(appId, patch) {
    const state = getDesktopState();
    const iconOverrides = { ...state.iconOverrides, [appId]: { ...(state.iconOverrides?.[appId] || {}), ...patch } };
    saveDesktopState({ ...state, iconOverrides }); render();
  }
  render();
  return { render, resetOrder, updateOverride, getSelected: () => selected };
}
