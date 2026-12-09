export function createStartMenu({ panel, button, appRoot, recentRoot, search, apps, openApp, getRecent, actions }) {
  let query = '';
  function renderApps() {
    const filtered = apps.filter(app => app.title.toLocaleLowerCase('pt-BR').includes(query));
    appRoot.innerHTML = filtered.map(app => `<button type="button" class="start-app-button" data-app="${app.id}" style="--app-color:${app.color}"><span class="app-glyph"><i data-lucide="${app.icon}"></i></span><span>${app.title}</span></button>`).join('');
    appRoot.querySelectorAll('[data-app]').forEach(button => button.addEventListener('click', () => { openApp(button.dataset.app); hide(); search.value = ''; query = ''; renderApps(); }));
    const recent = getRecent().map(id => apps.find(app => app.id === id)).filter(Boolean).slice(0, 4);
    const recentSection = panel.querySelector('#recent-apps-section');
    recentSection.hidden = query.length > 0;
    recentRoot.innerHTML = recent.length ? recent.map(app => `<button type="button" class="recent-app-button" data-recent="${app.id}" style="--app-color:${app.color}"><i data-lucide="${app.icon}"></i><span>${app.title}</span><small>Recente</small></button>`).join('') : '<div class="empty-state compact"><p>Os aplicativos usados aparecerão aqui.</p></div>';
    recentRoot.querySelectorAll('[data-recent]').forEach(button => button.addEventListener('click', () => { openApp(button.dataset.recent); hide(); }));
    window.lucide?.createIcons?.();
  }
  function show() { panel.hidden = false; button.setAttribute('aria-expanded', 'true'); renderApps(); search.focus(); }
  function hide() { panel.hidden = true; button.setAttribute('aria-expanded', 'false'); }
  function toggle() { panel.hidden ? show() : hide(); }
  button.addEventListener('click', toggle);
  document.querySelector('#brand-button').addEventListener('click', toggle);
  document.querySelector('#all-apps-button').addEventListener('click', () => { search.focus(); search.value = ''; query = ''; renderApps(); });
  search.addEventListener('input', () => { query = search.value.trim().toLocaleLowerCase('pt-BR'); renderApps(); });
  document.querySelector('#lock-button').addEventListener('click', () => { hide(); actions.lock(); });
  document.querySelector('#restart-button').addEventListener('click', () => { hide(); actions.restart(); });
  document.querySelector('#shutdown-button').addEventListener('click', () => { hide(); actions.shutdown(); });
  renderApps();
  return { show, hide, toggle, render: renderApps };
}
