export function createTaskbar({ pinnedRoot, runningRoot, apps, manager, openApp }) {
  const pinned = apps.filter(app => app.pinned);
  pinnedRoot.innerHTML = '';
  pinned.forEach(app => {
    const button = makeButton(app, 'Abrir ' + app.title);
    button.classList.add('taskbar-pinned-app');
    button.dataset.pinnedApp = app.id;
    button.addEventListener('click', () => {
      const running = manager.getWindows().filter(win => win.appId === app.id);
      const active = running.find(win => win.active);
      if (active) manager.minimize(active.id); else if (running.length) manager.restore(running[0].id); else openApp(app.id);
    });
    pinnedRoot.append(button);
  });
  function makeButton(app, label) {
    const button = document.createElement('button');
    button.type = 'button'; button.title = label; button.setAttribute('aria-label', label); button.style.setProperty('--app-color', app.color || 'var(--accent)');
    button.innerHTML = `<span class="app-glyph"><i data-lucide="${app.icon || 'app-window'}"></i></span>`;
    return button;
  }
  function render() {
    const windows = manager.getWindows();
    runningRoot.innerHTML = '';
    windows.forEach(win => {
      const meta = apps.find(app => app.id === win.appId) || { title: win.title, icon: win.icon, color: win.color };
      const button = makeButton(meta, win.title);
      button.classList.toggle('is-active', win.active);
      button.classList.add('taskbar-window');
      button.addEventListener('click', () => {
        const current = manager.get(win.id);
        if (!current) return;
        if (current.active && !current.minimized) manager.minimize(win.id); else manager.restore(win.id);
      });
      runningRoot.append(button);
    });
    pinned.forEach(app => {
      const isOpen = windows.some(win => win.appId === app.id);
      pinnedRoot.querySelector(`[data-pinned-app="${app.id}"]`)?.classList.toggle('is-open', isOpen);
    });
    window.lucide?.createIcons?.();
  }
  const time = document.querySelector('#clock-time');
  const date = document.querySelector('#clock-date');
  const widgetDate = document.querySelector('#widget-date');
  const lockTime = document.querySelector('#lock-time');
  const lockDate = document.querySelector('#lock-date');
  function updateClock() {
    const now = new Date();
    const timeValue = new Intl.DateTimeFormat('pt-BR', { hour: '2-digit', minute: '2-digit' }).format(now);
    const dateValue = new Intl.DateTimeFormat('pt-BR', { day: '2-digit', month: '2-digit', year: 'numeric' }).format(now);
    const readableDate = new Intl.DateTimeFormat('pt-BR', { weekday: 'long', day: 'numeric', month: 'long' }).format(now);
    time.textContent = timeValue; date.textContent = dateValue;
    if (widgetDate) widgetDate.textContent = new Intl.DateTimeFormat('pt-BR', { day: 'numeric', month: 'long' }).format(now).toUpperCase();
    if (lockTime) lockTime.textContent = timeValue;
    if (lockDate) lockDate.textContent = readableDate;
  }
  updateClock();
  const clockTimer = window.setInterval(updateClock, 15000);
  return { render, destroy: () => clearInterval(clockTimer) };
}
