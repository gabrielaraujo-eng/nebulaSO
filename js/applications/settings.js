const sections = [
  { id: 'appearance', label: 'Aparência', icon: 'palette' },
  { id: 'desktop', label: 'Área de trabalho', icon: 'layout-dashboard' },
  { id: 'sound', label: 'Som', icon: 'volume-2' },
  { id: 'system', label: 'Sistema', icon: 'settings-2' }
];

export const settingsApp = {
  title: 'Configurações', icon: 'settings', color: '#c4b0ff', width: 710, height: 510, minWidth: 420, minHeight: 330, singleInstance: true,
  render(container, ctx) {
    container.innerHTML = `<div class="app-shell settings-layout"><nav class="settings-nav"></nav><div class="settings-page"></div></div>`;
    const nav = container.querySelector('.settings-nav');
    const page = container.querySelector('.settings-page');
    let active = 'appearance';
    function buttonHtml(item) { return `<button type="button" data-section="${item.id}"><i data-lucide="${item.icon}"></i>${item.label}</button>`; }
    function renderNav() { nav.innerHTML = sections.map(buttonHtml).join(''); nav.querySelectorAll('button').forEach(button => button.classList.toggle('is-active', button.dataset.section === active)); }
    function renderPage() {
      const s = ctx.getSettings();
      if (active === 'appearance') {
        page.innerHTML = `<h2>Aparência</h2><p>Deixe o espaço com a sua cara.</p><section class="settings-group"><h3>Papel de parede</h3><div class="wallpaper-options">${[['aurora','Aurora'],['dusk','Entardecer'],['ocean','Oceano'],['paper','Brisa']].map(([id,label]) => `<button class="wallpaper-choice ${s.wallpaper === id ? 'is-active' : ''}" data-wallpaper="${id}" type="button"><span class="wallpaper-thumb" data-wall="${id}"></span><small>${label}</small></button>`).join('')}</div></section><section class="settings-group"><h3>Tema</h3><div class="setting-row"><div class="setting-copy"><strong>Modo de exibição</strong><small>Escolha como as janelas e menus aparecem.</small></div><select class="theme-switch" data-setting="theme"><option value="dark" ${s.theme === 'dark' ? 'selected' : ''}>Escuro</option><option value="light" ${s.theme === 'light' ? 'selected' : ''}>Claro</option></select></div></section><section class="settings-group"><h3>Cor de destaque</h3><div class="accent-options">${['blue','mint','violet','coral'].map(color => `<button class="accent-swatch ${s.accent === color ? 'is-active' : ''}" data-accent="${color}" type="button" aria-label="Cor ${color}"></button>`).join('')}</div></section>`;
      } else if (active === 'desktop') {
        page.innerHTML = `<h2>Área de trabalho</h2><p>Organize o que aparece no seu desktop.</p><section class="settings-group"><h3>Ícones</h3><div class="setting-row"><div class="setting-copy"><strong>Tamanho dos ícones</strong><small>Escolha a densidade dos atalhos.</small></div><div class="icon-size-options">${[['small','Pequeno'],['medium','Médio'],['large','Grande']].map(([id,label]) => `<button type="button" data-icon-size="${id}" class="${s.iconSize === id ? 'is-active' : ''}">${label}</button>`).join('')}</div></div><div class="setting-row"><div class="setting-copy"><strong>Restaurar organização</strong><small>Reposiciona os atalhos na ordem padrão.</small></div><button class="button" type="button" data-reset-icons>Restaurar</button></div></section>`;
      } else if (active === 'sound') {
        page.innerHTML = `<h2>Som</h2><p>Controle os sons discretos da interface.</p><section class="settings-group"><h3>Áudio do sistema</h3><div class="setting-row"><div class="setting-copy"><strong>Volume</strong><small>Os sons são sintetizados no navegador.</small></div><input class="settings-volume" data-setting="volume" type="range" min="0" max="100" value="${Number(s.volume)}"></div><div class="setting-row"><div class="setting-copy"><strong>Sons da interface</strong><small>Toques ao abrir aplicativos e receber avisos.</small></div><input type="checkbox" data-setting="soundEnabled" ${s.soundEnabled ? 'checked' : ''}></div></section>`;
      } else {
        page.innerHTML = `<h2>Sistema</h2><p>Preferências de inicialização e acessibilidade.</p><section class="settings-group"><h3>Inicialização</h3><div class="setting-row"><div class="setting-copy"><strong>Ao abrir Nébula</strong><small>Escolha a primeira tela após a animação inicial.</small></div><select class="setting-select" data-setting="startupBehavior"><option value="desktop" ${s.startupBehavior === 'desktop' ? 'selected' : ''}>Área de trabalho</option><option value="lock" ${s.startupBehavior === 'lock' ? 'selected' : ''}>Tela de bloqueio</option></select></div><div class="setting-row"><div class="setting-copy"><strong>Reduzir movimento</strong><small>Minimiza animações e transições.</small></div><input type="checkbox" data-setting="reduceMotion" ${s.reduceMotion ? 'checked' : ''}></div><div class="setting-row"><div class="setting-copy"><strong>Sobre o Nébula</strong><small>Um desktop interativo feito para o navegador.</small></div><span class="section-eyebrow">VERSÃO 1.0</span></div></section>`;
      }
      window.lucide?.createIcons?.();
    }
    function set(patch, refresh = true) { ctx.updateSettings(patch); if (refresh) renderPage(); }
    nav.addEventListener('click', event => { const id = event.target.closest('[data-section]')?.dataset.section; if (id) { active = id; renderNav(); renderPage(); } });
    page.addEventListener('click', event => {
      const wallpaper = event.target.closest('[data-wallpaper]')?.dataset.wallpaper;
      const accent = event.target.closest('[data-accent]')?.dataset.accent;
      const size = event.target.closest('[data-icon-size]')?.dataset.iconSize;
      if (wallpaper) set({ wallpaper });
      if (accent) set({ accent });
      if (size) set({ iconSize: size });
      if (event.target.closest('[data-reset-icons]')) { ctx.resetIconOrder(); ctx.notify('Ícones organizados', 'Os atalhos voltaram à ordem padrão.', 'layout-grid'); }
    });
    page.addEventListener('change', event => {
      const field = event.target.closest('[data-setting]'); if (!field) return;
      const key = field.dataset.setting;
      const value = field.type === 'checkbox' ? field.checked : field.type === 'range' ? Number(field.value) : field.value;
      set({ [key]: value });
    });
    page.addEventListener('input', event => { const field = event.target.closest('[data-setting="volume"]'); if (field) set({ volume: Number(field.value) }, false); });
    renderNav(); renderPage();
  }
};
