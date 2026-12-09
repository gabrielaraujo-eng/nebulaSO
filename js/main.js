import { storage } from './storage.js';
import { createFileSystem } from './file-system.js';
import { WindowManager } from './window-manager.js';
import { createNotifications, createDialogs } from './notifications.js';
import { createSound } from './sound.js';
import { createDesktop } from './desktop.js';
import { createTaskbar } from './taskbar.js';
import { createStartMenu } from './start-menu.js';
import { APP_DEFINITIONS, APP_META } from './applications/index.js';

const $ = (selector, root = document) => root.querySelector(selector);
const $$ = (selector, root = document) => [...root.querySelectorAll(selector)];
let settings = storage.loadSettings();
let desktopState = storage.loadDesktop();
const fs = createFileSystem();
const dialog = createDialogs($('#dialog-root'));
const notifications = createNotifications({
  toastRegion: $('#toast-region'), panel: $('#notification-panel'), list: $('#notification-list'),
  topButton: $('#top-notifications'), clearButton: $('#clear-notifications')
});
const sound = createSound(() => settings);
const windowListeners = new Set();
let startMenu;
let desktop;
let taskbar;

function mergedDesktopState() { return { ...desktopState, iconSize: settings.iconSize }; }
function saveDesktopState(next) {
  desktopState = { ...desktopState, ...next };
  storage.saveDesktop(desktopState);
  desktop?.render();
  startMenu?.render();
}
function applySettings() {
  document.body.classList.toggle('theme-light', settings.theme === 'light');
  document.body.classList.toggle('theme-dark', settings.theme !== 'light');
  document.body.dataset.wallpaper = settings.wallpaper || 'aurora';
  document.body.dataset.accent = settings.accent || 'blue';
  document.body.classList.toggle('reduce-motion', Boolean(settings.reduceMotion));
  $('#workspace').dataset.wallpaper = settings.wallpaper || 'aurora';
  const quickVolume = $('#quick-volume-range');
  if (quickVolume) quickVolume.value = String(settings.volume);
  desktop?.render();
  window.lucide?.createIcons?.();
}
function updateSettings(patch) {
  settings = { ...settings, ...patch };
  storage.saveSettings(settings);
  applySettings();
}

const manager = new WindowManager({
  layer: $('#window-layer'),
  appDefinitions: APP_DEFINITIONS,
  getContext: instance => ({
    params: instance.params,
    fs,
    manager,
    dialog,
    notify: notifications.notify,
    openApp,
    openFile,
    getSettings: () => ({ ...settings }),
    updateSettings,
    resetIconOrder: () => desktop?.resetOrder(),
    onWindowsChanged: callback => windowListeners.add(callback),
    offWindowsChanged: callback => windowListeners.delete(callback)
  }),
  onChange: () => {
    taskbar?.render();
    [...windowListeners].forEach(callback => { try { callback(); } catch (error) { console.warn('Atualização de janela falhou.', error); } });
  }
});

function openApp(appId, params = {}) {
  const win = manager.open(appId, params);
  if (!win) return;
  desktopState.recentApps = [appId, ...(desktopState.recentApps || []).filter(id => id !== appId)].slice(0, 6);
  storage.saveDesktop(desktopState);
  startMenu?.render();
  sound.open();
  return win;
}
function openFile(file, folderId) {
  if (!file || file.type !== 'file') return;
  return openApp('notepad', { fileId: file.id, folderId, name: file.name });
}

function showContextMenu(items, x, y) {
  const menu = $('#context-menu');
  menu.innerHTML = '';
  items.forEach(item => {
    if (item.separator) { const separator = document.createElement('div'); separator.className = 'menu-separator'; menu.append(separator); return; }
    const button = document.createElement('button');
    button.type = 'button'; button.setAttribute('role', 'menuitem');
    button.innerHTML = `<i data-lucide="${item.icon || 'circle'}"></i><span>${item.label}</span>`;
    if (item.disabled) button.disabled = true;
    button.addEventListener('click', async () => { menu.hidden = true; await item.action?.(); });
    menu.append(button);
  });
  menu.hidden = false;
  const width = menu.offsetWidth || 210;
  const height = menu.offsetHeight || 190;
  menu.style.left = `${Math.max(8, Math.min(x, innerWidth - width - 8))}px`;
  menu.style.top = `${Math.max(8, Math.min(y, innerHeight - height - 8))}px`;
  window.lucide?.createIcons?.();
}

const iconChoices = ['sparkles', 'star', 'gem', 'layers-2', 'circle-dot', 'hexagon'];
async function handleContextMenu(context) {
  if (context.type === 'icon') {
    const appId = context.app.id;
    const current = context.override || {};
    const items = [
      { label: 'Abrir', icon: 'external-link', action: () => openApp(appId) },
      { label: 'Renomear atalho', icon: 'pencil', action: async () => { const label = await dialog.prompt('Renomear atalho', current.label || context.app.title, 'Nome do aplicativo'); if (label) { const override = { ...desktopState.iconOverrides?.[appId], label }; saveDesktopState({ iconOverrides: { ...desktopState.iconOverrides, [appId]: override } }); } } },
      { label: 'Alterar ícone', icon: 'shapes', action: () => { const currentIcon = current.icon || context.app.icon; const index = iconChoices.indexOf(currentIcon); const nextIcon = iconChoices[(index + 1 + iconChoices.length) % iconChoices.length]; const override = { ...desktopState.iconOverrides?.[appId], icon: nextIcon }; saveDesktopState({ iconOverrides: { ...desktopState.iconOverrides, [appId]: override } }); notifications.notify('Ícone atualizado', 'O atalho agora usa um novo símbolo.', 'sparkles'); } },
      { separator: true },
      { label: 'Configurações', icon: 'settings', action: () => openApp('settings') }
    ];
    showContextMenu(items, context.x, context.y);
    return;
  }
  const items = [
    { label: 'Atualizar área de trabalho', icon: 'rotate-cw', action: () => { desktop.render(); notifications.notify('Área de trabalho atualizada', 'Os atalhos foram recarregados.', 'circle-check', { quiet: true }); } },
    { label: 'Nova pasta', icon: 'folder-plus', action: async () => { const name = await dialog.prompt('Nova pasta na área de trabalho', '', 'Nome da pasta'); if (name) { try { const node = fs.create('workspace', name, 'folder'); notifications.notify('Pasta criada', node.name, 'folder-plus'); } catch (error) { notifications.notify('Não foi possível criar', error.message, 'circle-alert'); } } } },
    { label: 'Novo arquivo de texto', icon: 'file-plus-2', action: async () => { const name = await dialog.prompt('Novo arquivo de texto', '', 'nome.txt'); if (name) { try { const node = fs.create('workspace', name.includes('.') ? name : `${name}.txt`, 'file'); notifications.notify('Arquivo criado', node.name, 'file-plus-2'); } catch (error) { notifications.notify('Não foi possível criar', error.message, 'circle-alert'); } } } },
    { separator: true },
    { label: 'Organizar ícones', icon: 'list-filter', action: () => { const iconOrder = APP_META.map(app => app.id); saveDesktopState({ iconOrder }); notifications.notify('Atalhos organizados', 'Os ícones voltaram à ordem padrão.', 'layout-grid'); } },
    { label: 'Personalizar desktop', icon: 'palette', action: () => openApp('settings') },
    { label: 'Gerenciador de tarefas', icon: 'activity', action: () => openApp('taskManager') }
  ];
  showContextMenu(items, context.x, context.y);
}

desktop = createDesktop({
  root: $('#desktop-icons'), apps: APP_META.filter(app => app.desktop),
  getDesktopState: mergedDesktopState, saveDesktopState,
  openApp, onContextMenu: context => handleContextMenu(context)
});
taskbar = createTaskbar({ pinnedRoot: $('#taskbar-pinned'), runningRoot: $('#taskbar-running'), apps: APP_META, manager, openApp });
startMenu = createStartMenu({
  panel: $('#start-menu'), button: $('#start-button'), appRoot: $('#start-apps'), recentRoot: $('#recent-apps'),
  search: $('#app-search'), apps: APP_META, openApp, getRecent: () => desktopState.recentApps || [],
  actions: { lock: lockSession, restart: restartSystem, shutdown: shutdownSystem }
});
$$('#quick-panel [data-toggle]').forEach(toggle => {
  const enabled = Boolean(desktopState.quickToggles?.[toggle.dataset.toggle]);
  toggle.classList.toggle('is-on', enabled);
  const status = toggle.querySelector('small');
  if (status) status.textContent = toggle.dataset.toggle === 'focus' ? (enabled ? 'Ativado' : 'Desativado') : (enabled ? 'Ativado · simulado' : 'Desativado');
});
applySettings();
taskbar.render();

function closePanels() {
  startMenu.hide();
  $('#quick-panel').hidden = true;
  $('#notification-panel').hidden = true;
  $('#top-notifications').setAttribute('aria-expanded', 'false');
  $('#context-menu').hidden = true;
}
function lockSession() {
  closePanels();
  $('#lock-screen').hidden = false;
  sound.click();
  window.lucide?.createIcons?.();
}
function unlockSession() {
  $('#lock-screen').hidden = true;
  $('#workspace').focus({ preventScroll: true });
  sound.open();
}
function shutdownSystem() {
  closePanels();
  $('#system-shell').classList.remove('is-ready');
  $('#system-shell').setAttribute('aria-hidden', 'true');
  $('#shutdown-screen').hidden = false;
  sound.close();
}
function finishBoot() {
  $('#boot-screen').classList.add('is-exiting');
  $('#system-shell').classList.add('is-ready');
  $('#system-shell').setAttribute('aria-hidden', 'false');
  window.setTimeout(() => { $('#boot-screen').hidden = true; }, 500);
  if (settings.startupBehavior === 'lock') $('#lock-screen').hidden = false;
  else $('#workspace').focus({ preventScroll: true });
  window.lucide?.createIcons?.();
}
function restartSystem() {
  closePanels();
  manager.closeAll();
  $('#shutdown-screen').hidden = true;
  $('#system-shell').classList.remove('is-ready');
  $('#system-shell').setAttribute('aria-hidden', 'true');
  $('#boot-screen').hidden = false;
  $('#boot-screen').classList.remove('is-exiting');
  notifications.notify('Reiniciando', 'O desktop será preparado novamente.', 'rotate-cw', { quiet: true });
  window.setTimeout(finishBoot, 1050);
}
$('#unlock-button').addEventListener('click', unlockSession);
$('#lock-screen').addEventListener('click', event => { if (event.target.id === 'lock-screen') unlockSession(); });
$('#lock-screen').addEventListener('keydown', event => { if (event.key === 'Enter' || event.key === ' ') unlockSession(); });
$('#power-on-button').addEventListener('click', () => {
  $('#shutdown-screen').hidden = true;
  $('#system-shell').classList.add('is-ready');
  $('#system-shell').setAttribute('aria-hidden', 'false');
  $('#workspace').focus({ preventScroll: true });
  sound.open();
});
$('#quick-settings-button').addEventListener('click', event => {
  event.stopPropagation(); const panel = $('#quick-panel'); panel.hidden = !panel.hidden; $('#notification-panel').hidden = true; $('#top-notifications').setAttribute('aria-expanded', 'false'); startMenu.hide(); window.lucide?.createIcons?.();
});
$('#quick-panel .panel-close').addEventListener('click', () => { $('#quick-panel').hidden = true; });
$('#quick-panel').addEventListener('click', event => {
  const toggle = event.target.closest('[data-toggle]');
  if (!toggle) return;
  const key = toggle.dataset.toggle;
  desktopState.quickToggles ||= {};
  const next = !desktopState.quickToggles[key];
  desktopState.quickToggles[key] = next;
  storage.saveDesktop(desktopState);
  toggle.classList.toggle('is-on', next);
  const small = toggle.querySelector('small');
  if (small) small.textContent = key === 'focus' ? (next ? 'Ativado' : 'Desativado') : (next ? 'Ativado · simulado' : 'Desativado');
  notifications.notify('Preferência atualizada', `${toggle.querySelector('span').textContent}: ${next ? 'ativado' : 'desativado'} nesta simulação.`, key === 'focus' ? 'moon-star' : 'circle-check', { quiet: true });
});
$('#quick-volume-range').addEventListener('input', event => updateSettings({ volume: Number(event.target.value) }));
$('#open-settings-from-quick').addEventListener('click', () => { $('#quick-panel').hidden = true; openApp('settings'); });
$('#taskbar-clock').addEventListener('click', () => { $('#quick-panel').hidden = true; notifications.toggle(); });
$('#show-desktop').addEventListener('click', () => {
  const visible = manager.getWindows().filter(win => !win.minimized);
  if (visible.length) visible.forEach(win => manager.minimize(win.id));
  else manager.getWindows().slice(-1).forEach(win => manager.restore(win.id));
});
$('#workspace').addEventListener('contextmenu', event => {
  if (event.target.closest('.app-window, .desktop-icon')) return;
  event.preventDefault();
  handleContextMenu({ type: 'desktop', x: event.clientX, y: event.clientY });
});

document.addEventListener('pointerdown', event => {
  const startButton = event.target.closest('#start-button, #brand-button');
  if (!startButton && !event.target.closest('#start-menu')) startMenu.hide();
  if (!event.target.closest('#quick-panel, #quick-settings-button')) $('#quick-panel').hidden = true;
  if (!event.target.closest('#notification-panel, #top-notifications, #taskbar-clock')) { $('#notification-panel').hidden = true; $('#top-notifications').setAttribute('aria-expanded', 'false'); }
  if (!event.target.closest('#context-menu')) $('#context-menu').hidden = true;
});
document.addEventListener('keydown', event => {
  if (!$('#lock-screen').hidden || !$('#shutdown-screen').hidden) return;
  if (event.key === 'Escape') { closePanels(); return; }
  if (event.ctrlKey && event.altKey && event.key.toLowerCase() === 'l') { event.preventDefault(); lockSession(); return; }
  if ((event.ctrlKey || event.metaKey) && event.key.toLowerCase() === 'k') { event.preventDefault(); startMenu.show(); $('#app-search').focus(); return; }
  if (event.ctrlKey && event.shiftKey && event.key === 'Escape') { event.preventDefault(); openApp('taskManager'); return; }
  if ((event.metaKey || event.ctrlKey) && event.key.toLowerCase() === 'e') { event.preventDefault(); openApp('explorer'); return; }
  if (event.key === 'F5' && document.activeElement === $('#workspace')) { event.preventDefault(); desktop.render(); notifications.notify('Área atualizada', 'Os atalhos foram recarregados.', 'rotate-cw', { quiet: true }); }
  if (event.key === 'F10' && event.shiftKey && document.activeElement === $('#workspace')) { event.preventDefault(); handleContextMenu({ type: 'desktop', x: 24, y: 80 }); }
});
window.addEventListener('resize', () => { $('#context-menu').hidden = true; });

window.nebula = { openApp, openFile, lock: lockSession, manager, filesystem: fs, get settings() { return { ...settings }; } };
window.setTimeout(finishBoot, 1050);
