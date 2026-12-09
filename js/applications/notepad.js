export const notepadApp = {
  title: 'Bloco de notas', icon: 'notebook-pen', color: '#9bd9ff', width: 680, height: 500, minWidth: 330, minHeight: 260,
  render(container, ctx, instance) {
    container.innerHTML = `<div class="app-shell notepad"><div class="note-toolbar"><button class="icon-button" data-action="new" type="button" aria-label="Novo documento"><i data-lucide="file-plus-2"></i></button><button class="icon-button" data-action="open" type="button" aria-label="Abrir explorador"><i data-lucide="folder-open"></i></button><span class="toolbar-divider"></span><input class="note-title" type="text" aria-label="Nome do documento"><span class="note-status">Salvo</span><button class="button button-primary" data-action="save" type="button"><i data-lucide="save"></i> Salvar</button></div><textarea class="note-editor" spellcheck="true" placeholder="Comece a escrever..."></textarea><div class="note-footer"><span data-words>0 palavras</span><span>Texto simples · Local</span></div></div>`;
    const title = container.querySelector('.note-title');
    const editor = container.querySelector('.note-editor');
    const status = container.querySelector('.note-status');
    const words = container.querySelector('[data-words]');
    let fileId = ctx.params?.fileId || null;
    let parentId = ctx.params?.folderId || 'documents';
    let dirty = false;
    function updateCount() {
      const count = editor.value.trim() ? editor.value.trim().split(/\s+/).length : 0;
      words.textContent = `${count} ${count === 1 ? 'palavra' : 'palavras'}`;
    }
    function setDirty(value) {
      dirty = value;
      status.textContent = dirty ? 'Alterações não salvas' : 'Salvo';
      status.style.color = dirty ? 'var(--accent)' : '';
      const cleanTitle = title.value.trim() || 'Sem título.txt';
      ctx.manager.updateTitle(instance.id, `${dirty ? '• ' : ''}${cleanTitle}`);
    }
    function load(file) {
      fileId = file?.id || null;
      if (file) {
        title.value = file.name;
        editor.value = file.content || '';
        parentId = ctx.fs.getParent(file.id)?.id || parentId;
      } else { title.value = 'Sem título.txt'; editor.value = ''; }
      setDirty(false); updateCount();
    }
    function save() {
      const name = title.value.trim() || 'Sem título.txt';
      const filename = name.includes('.') ? name : `${name}.txt`;
      try {
        const node = ctx.fs.saveText(fileId, filename, editor.value, parentId);
        fileId = node.id; title.value = node.name; setDirty(false);
        ctx.notify('Documento salvo', node.name, 'save');
      } catch (error) { ctx.notify('Não foi possível salvar', error.message, 'circle-alert'); }
    }
    function canDiscard() { return !dirty || window.confirm('Há alterações não salvas. Deseja descartá-las?'); }
    instance.beforeClose = canDiscard;
    container.querySelector('.note-toolbar').addEventListener('click', event => {
      const action = event.target.closest('[data-action]')?.dataset.action;
      if (action === 'save') save();
      if (action === 'new') { if (!canDiscard()) return; fileId = null; parentId = 'documents'; title.value = 'Sem título.txt'; editor.value = ''; setDirty(false); updateCount(); editor.focus(); }
      if (action === 'open') ctx.openApp('explorer');
    });
    editor.addEventListener('input', () => { setDirty(true); updateCount(); });
    title.addEventListener('input', () => setDirty(true));
    editor.addEventListener('keydown', event => { if ((event.ctrlKey || event.metaKey) && event.key.toLowerCase() === 's') { event.preventDefault(); save(); } });
    const file = fileId ? ctx.fs.get(fileId) : null;
    load(file);
    if (!fileId) { title.value = ctx.params?.name || 'Sem título.txt'; }
    window.lucide?.createIcons?.();
  }
};
