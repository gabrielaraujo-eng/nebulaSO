export const taskManagerApp = {
  title: 'Gerenciador de tarefas', icon: 'activity', color: '#ffb29d', width: 680, height: 460, minWidth: 380, minHeight: 290, singleInstance: true,
  render(container, ctx) {
    container.innerHTML = `<div class="app-shell task-manager"><div class="task-overview"><div class="task-metric"><small>Aplicativos abertos</small><strong data-metric="apps">0</strong><div class="metric-bar"><i data-bar="apps"></i></div></div><div class="task-metric"><small>Memória simulada</small><strong data-metric="memory">— MB</strong><div class="metric-bar"><i data-bar="memory"></i></div></div><div class="task-metric"><small>Processamento estimado</small><strong data-metric="cpu">—%</strong><div class="metric-bar"><i data-bar="cpu"></i></div></div></div><div class="task-table-wrap"><table class="task-table"><thead><tr><th>Aplicativo</th><th>Status</th><th>Memória</th><th></th></tr></thead><tbody></tbody></table><p class="task-disclaimer">Os valores de memória e processamento são estimativas ilustrativas da simulação, não métricas do dispositivo.</p></div></div>`;
    const tbody = container.querySelector('tbody');
    let tick = 0;
    function render() {
      const windows = ctx.manager.getWindows();
      tbody.innerHTML = '';
      if (!windows.length) {
        const row = document.createElement('tr');
        const cell = document.createElement('td'); cell.colSpan = 4; cell.className = 'empty-state compact'; cell.textContent = 'Nenhum aplicativo em execução.'; row.append(cell); tbody.append(row);
      }
      windows.forEach((win, index) => {
        const row = document.createElement('tr');
        const appCell = document.createElement('td');
        appCell.innerHTML = `<i data-lucide="${win.icon || 'app-window'}" style="--app-color:${win.color || 'var(--accent)'}"></i>`;
        const name = document.createElement('span'); name.textContent = win.title; appCell.append(name);
        const status = document.createElement('td'); status.textContent = win.minimized ? 'Suspenso' : win.active ? 'Ativo' : 'Em execução';
        const memory = document.createElement('td'); memory.textContent = `${92 + index * 37} MB`;
        const action = document.createElement('td');
        const end = document.createElement('button'); end.type = 'button'; end.className = 'task-end'; end.setAttribute('aria-label', `Encerrar ${win.title}`); end.innerHTML = '<i data-lucide="square-x"></i>';
        end.addEventListener('click', () => { ctx.manager.close(win.id); ctx.notify('Aplicativo encerrado', win.title, 'circle-check'); render(); });
        action.append(end); row.append(appCell, status, memory, action); tbody.append(row);
      });
      const count = windows.length;
      const memoryValue = Math.min(88, 11 + count * 12 + Math.sin(tick / 2) * 2);
      const cpuValue = Math.max(1, Math.min(38, 3 + count * 2 + Math.abs(Math.sin(tick / 3) * 5)));
      container.querySelector('[data-metric="apps"]').textContent = String(count);
      container.querySelector('[data-metric="memory"]').textContent = `${Math.round(memoryValue * 52)} MB`;
      container.querySelector('[data-metric="cpu"]').textContent = `${cpuValue.toFixed(1)}%`;
      container.querySelector('[data-bar="apps"]').style.width = `${Math.min(100, count * 14)}%`;
      container.querySelector('[data-bar="memory"]').style.width = `${memoryValue}%`;
      container.querySelector('[data-bar="cpu"]').style.width = `${cpuValue * 2}%`;
      window.lucide?.createIcons?.(); tick++;
    }
    render();
    const timer = window.setInterval(render, 1800);
    const onChange = () => render();
    ctx.onWindowsChanged(onChange);
    return () => { window.clearInterval(timer); ctx.offWindowsChanged(onChange); };
  }
};
