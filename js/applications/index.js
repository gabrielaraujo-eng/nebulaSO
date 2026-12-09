import { explorerApp } from './explorer.js';
import { calculatorApp } from './calculator.js';
import { settingsApp } from './settings.js';
import { notepadApp } from './notepad.js';
import { browserApp } from './browser.js';
import { taskManagerApp } from './task-manager.js';
import { gamesApp } from './games.js';

export const APP_DEFINITIONS = {
  explorer: explorerApp,
  calculator: calculatorApp,
  settings: settingsApp,
  notepad: notepadApp,
  browser: browserApp,
  taskManager: taskManagerApp,
  games: gamesApp
};

export const APP_META = [
  { id: 'explorer', title: 'Explorador de arquivos', icon: explorerApp.icon, color: explorerApp.color, desktop: true, pinned: true },
  { id: 'calculator', title: 'Calculadora', icon: calculatorApp.icon, color: calculatorApp.color, desktop: true, pinned: true },
  { id: 'notepad', title: 'Bloco de notas', icon: notepadApp.icon, color: notepadApp.color, desktop: true, pinned: true },
  { id: 'browser', title: 'Navegador', icon: browserApp.icon, color: browserApp.color, desktop: true, pinned: true },
  { id: 'settings', title: 'Configurações', icon: settingsApp.icon, color: settingsApp.color, desktop: true, pinned: false },
  { id: 'taskManager', title: 'Gerenciador de tarefas', icon: taskManagerApp.icon, color: taskManagerApp.color, desktop: true, pinned: false },
  { id: 'games', title: 'Jogos', icon: gamesApp.icon, color: gamesApp.color, desktop: true, pinned: false }
];
