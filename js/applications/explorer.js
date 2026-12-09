function icon(name) { return `<i data-lucide="${name}"></i>`; }
function prettyName(id) { return ({ root: 'Início', documents: 'Documentos', pictures: 'Imagens', downloads: 'Downloads', workspace: 'Área de trabalho' })[id] || 'Pasta'; }

export const explorerApp = {
  title: 'Explorador de arquivos', icon: 'folder-open', color: '#ffd27d', width: 760, height: 490, minWidth: 360, minHeight: 280,
  render(container, ctx) {
    container.innerHTML = `<div class="app-shell explorer"><div class="app-toolbar explorer-toolbar"><button class="icon-button" data-action="back" aria-label="Voltar">${icon('arrow-left')}</button><button class="icon-button" data-action="up" aria-label="Subir uma pasta">${icon('arrow-up')}</button><span class="explorer-location">${icon('folder')}<span data-role="path"></span></span><span class="toolbar-divider"></span><button class="icon-button" data-action="new-folder" aria-label="Nova pasta">${icon('folder-plus')}</button><button class="icon-button" data-action="new-file" aria-label="Novo arquivo">${icon('file-plus-2')}</button><button class="icon-button" data-action="rename" aria-label="Renomear" disabled>${icon('pencil')}</button><button class="icon-button" data-action="delete" aria-label="Excluir" disabled>${icon('trash-2')}</button><button class="icon-button" data-action="view" aria-label="Alternar visualização">${icon('list')}</button></div><div class="explorer-layout"><aside class="explorer-sidebar"><div class="app-section-title">Acesso rápido</div><div class="explorer-locations"></div></aside><div class="explorer-content"><div class="explorer-entries"></div></div></div><div class="statusbar"><span data-role="count">0 itens</span><span data-role="selected">Nenhum item selecionado</span></div></div>`;
    const locations = container.querySelector('.explorer-locations');
    const entries = container.querySelector('.explorer-entries');
    const path = container.querySelector('[data-role="path"]');
    const count = container.querySelector('[data-role="count"]');
    const selectedText = container.querySelector('[data-role="selected"]');
    const renameBtn = container.querySelector('[data-action="rename"]');
    const deleteBtn = container.querySelector('[data-action="delete"]');
    let currentId = ctx.params?.folderId || 'root';
    let selectedId = null;
    let history = [];
    let listMode = false;

    function renderLocations() {
      locations.innerHTML = '';
      const rootButton = makeLocation('root', 'house', 'Início');
      locations.append(rootButton);
      for (const [id, name, glyph] of [['documents','file-text','Documentos'],['pictures','image','Imagens'],['downloads','download','Downloads'],['workspace','monitor','Área de trabalho']]) locations.append(makeLocation(id, glyph, name));
      locations.querySelectorAll('button').forEach(button => button.classList.toggle('is-active', button.dataset.folder === currentId));
    }
    function makeLocation(id, glyph, label) {
      const button = document.createElement('button');
      button.type = 'button'; button.dataset.folder = id; button.innerHTML = icon(glyph) + `<span>${label}</span>`;
      button.addEventListener('click', () => navigate(id));
      return button;
    }
    function navigate(id, push = true) {
      if (!ctx.fs.get(id) || ctx.fs.get(id).type !== 'folder') return;
      if (push && id !== currentId) history.push(currentId);
      currentId = id; selectedId = null; render();
    }
    function render() {
      if (!ctx.fs.get(currentId)) currentId = 'root';
      const items = ctx.fs.list(currentId);
      path.textContent = ctx.fs.getPath(currentId);
      count.textContent = `${items.length} ${items.length === 1 ? 'item' : 'itens'}`;
      selectedText.textContent = selectedId ? ctx.fs.get(selectedId)?.name || 'Item selecionado' : 'Nenhum item selecionado';
      renameBtn.disabled = !selectedId; deleteBtn.disabled = !selectedId;
      renderLocations();
      entries.innerHTML = '';
      if (!items.length) {
        entries.innerHTML = `<div class="empty-state"><span class="empty-icon">${icon('folder-open')}</span><strong>Esta pasta está vazia</strong><p>Use os botões acima para criar uma pasta ou um arquivo de texto.</p></div>`;
      } else if (listMode) {
        const table = document.createElement('table'); table.className = 'explorer-list';
        table.innerHTML = '<thead><tr><th>Nome</th><th>Tipo</th><th>Local</th></tr></thead><tbody></tbody>';
        const body = table.querySelector('tbody');
        items.forEach(item => {
          const row = document.createElement('tr'); row.dataset.id = item.id; row.dataset.type = item.type; row.classList.toggle('is-selected', item.id === selectedId);
          const first = document.createElement('td'); first.innerHTML = icon(item.type === 'folder' ? 'folder' : 'file-text');
          const name = document.createElement('button'); name.type = 'button'; name.textContent = item.name; first.append(name);
          const type = document.createElement('td'); type.textContent = item.type === 'folder' ? 'Pasta' : 'Texto';
          const location = document.createElement('td'); location.textContent = prettyName(currentId);
          row.append(first, type, location); body.append(row); bindItem(row, item);
        });
        entries.append(table);
      } else {
        const grid = document.createElement('div'); grid.className = 'explorer-grid';
        items.forEach(item => {
          const card = document.createElement('button'); card.type = 'button'; card.className = 'file-item'; card.dataset.id = item.id; card.dataset.type = item.type; card.classList.toggle('is-selected', item.id === selectedId);
          card.innerHTML = icon(item.type === 'folder' ? 'folder' : 'file-text');
          const label = document.createElement('span'); label.textContent = item.name; card.append(label);
          grid.append(card); bindItem(card, item);
        });
        entries.append(grid);
      }
      window.lucide?.createIcons?.();
    }
    function bindItem(element, item) {
      element.addEventListener('click', () => { selectedId = item.id; render(); });
      element.addEventListener('dblclick', () => openItem(item));
      element.addEventListener('keydown', event => { if (event.key === 'Enter') openItem(item); });
    }
    function openItem(item) {
      if (item.type === 'folder') navigate(item.id);
      else ctx.openFile(item, currentId);
    }
    async function createItem(type) {
      const name = await ctx.dialog.prompt(type === 'folder' ? 'Nova pasta' : 'Novo arquivo de texto', '', type === 'folder' ? 'Nome da pasta' : 'nome.txt');
      if (name === null) return;
      try { const created = ctx.fs.create(currentId, type === 'folder' ? name : (name.includes('.') ? name : `${name}.txt`), type); selectedId = created.id; render(); ctx.notify(type === 'folder' ? 'Pasta criada' : 'Arquivo criado', created.name, type === 'folder' ? 'folder-plus' : 'file-plus-2'); }
      catch (error) { ctx.notify('Não foi possível criar o item', error.message, 'circle-alert'); }
    }
    async function renameSelected() {
      const item = ctx.fs.get(selectedId); if (!item) return;
      const name = await ctx.dialog.prompt('Renomear item', item.name, 'Novo nome');
      if (name === null) return;
      try { ctx.fs.rename(item.id, name); render(); ctx.notify('Item renomeado', name, 'pencil'); }
      catch (error) { ctx.notify('Não foi possível renomear', error.message, 'circle-alert'); }
    }
    async function deleteSelected() {
      const item = ctx.fs.get(selectedId); if (!item) return;
      const ok = await ctx.dialog.confirm(`Excluir “${item.name}”?`, item.type === 'folder' ? 'Os itens dentro desta pasta também serão removidos.' : 'O arquivo será removido deste espaço.', true);
      if (!ok) return;
      try { ctx.fs.remove(item.id); selectedId = null; render(); ctx.notify('Item excluído', item.name, 'trash-2'); }
      catch (error) { ctx.notify('Não foi possível excluir', error.message, 'circle-alert'); }
    }

    container.querySelector('.explorer-toolbar').addEventListener('click', event => {
      const action = event.target.closest('[data-action]')?.dataset.action;
      if (!action) return;
      if (action === 'back') { const previous = history.pop(); if (previous) navigate(previous, false); }
      if (action === 'up') { const parent = ctx.fs.getParent(currentId); if (parent) navigate(parent.id); }
      if (action === 'new-folder') createItem('folder');
      if (action === 'new-file') createItem('file');
      if (action === 'rename') renameSelected();
      if (action === 'delete') deleteSelected();
      if (action === 'view') { listMode = !listMode; event.target.closest('[data-action="view"]').innerHTML = icon(listMode ? 'grid-2x2' : 'list'); render(); }
    });
    const onChange = () => { if (!ctx.fs.get(currentId)) currentId = 'root'; render(); };
    document.addEventListener('nebula:filesystem-changed', onChange);
    render();
    return () => document.removeEventListener('nebula:filesystem-changed', onChange);
  }
};
