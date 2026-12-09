import { storage } from './storage.js';

function seedFileSystem() {
  return {
    id: 'root', name: 'Início', type: 'folder', children: [
      { id: 'documents', name: 'Documentos', type: 'folder', children: [
        { id: 'welcome-note', name: 'Leia-me.txt', type: 'file', mime: 'text/plain', content: 'Bem-vindo ao Nébula.\n\nEste desktop vive no seu navegador. Abra Configurações para mudar o papel de parede, o tema e a cor de destaque.\n\nSeus documentos e preferências ficam salvos neste navegador.' },
        { id: 'ideas-note', name: 'Ideias.md', type: 'file', mime: 'text/markdown', content: '# Ideias\n\n- Organizar o espaço de trabalho\n- Anotar algo interessante\n- Experimentar os aplicativos do Nébula\n' }
      ]},
      { id: 'pictures', name: 'Imagens', type: 'folder', children: [] },
      { id: 'downloads', name: 'Downloads', type: 'folder', children: [] },
      { id: 'workspace', name: 'Área de trabalho', type: 'folder', children: [
        { id: 'welcome-file', name: 'Bem-vindo.txt', type: 'file', mime: 'text/plain', content: 'Tudo no seu lugar.\n\nDica: use Ctrl + Alt + L para bloquear a sessão.' }
      ]}
    ]
  };
}

function safeName(raw) {
  return String(raw ?? '').trim().replace(/[\\/:*?"<>|]/g, '-').slice(0, 80);
}

function createId() {
  return `item-${Date.now().toString(36)}-${Math.random().toString(36).slice(2, 8)}`;
}

export function createFileSystem() {
  let tree = storage.loadFileSystem();
  if (!tree || tree.type !== 'folder' || !Array.isArray(tree.children)) {
    tree = seedFileSystem();
    storage.saveFileSystem(tree);
  }

  function find(id, node = tree, parent = null) {
    if (node.id === id) return { node, parent };
    for (const child of node.children || []) {
      const result = find(id, child, node);
      if (result) return result;
    }
    return null;
  }

  function commit() {
    const saved = storage.saveFileSystem(tree);
    document.dispatchEvent(new CustomEvent('nebula:filesystem-changed'));
    return saved;
  }

  function requireFolder(id) {
    const result = find(id);
    if (!result || result.node.type !== 'folder') throw new Error('Esta pasta não está disponível.');
    return result.node;
  }

  function getPath(id) {
    if (id === tree.id) return 'Início';
    const parts = [];
    let cursor = find(id)?.node;
    while (cursor && cursor.id !== tree.id) {
      parts.unshift(cursor.name);
      const parent = find(cursor.id)?.parent;
      cursor = parent;
    }
    return ['Início', ...parts].join(' / ');
  }

  return {
    get root() { return tree; },
    list(folderId = tree.id) { return [...requireFolder(folderId).children].sort((a, b) => a.type === b.type ? a.name.localeCompare(b.name, 'pt-BR') : a.type === 'folder' ? -1 : 1); },
    get(id) { return find(id)?.node || null; },
    getParent(id) { return find(id)?.parent || null; },
    getPath,
    create(folderId, name, type = 'file', content = '') {
      const parent = requireFolder(folderId);
      const clean = safeName(name);
      if (!clean) throw new Error('Digite um nome para o item.');
      if (parent.children.some(item => item.name.toLocaleLowerCase('pt-BR') === clean.toLocaleLowerCase('pt-BR'))) throw new Error('Já existe um item com esse nome nesta pasta.');
      const node = type === 'folder'
        ? { id: createId(), name: clean, type: 'folder', children: [] }
        : { id: createId(), name: clean, type: 'file', mime: 'text/plain', content: String(content) };
      parent.children.push(node);
      commit();
      return node;
    },
    rename(id, name) {
      const found = find(id);
      if (!found || !found.parent) throw new Error('Este item não pode ser renomeado.');
      const clean = safeName(name);
      if (!clean) throw new Error('Digite um nome para o item.');
      if (found.parent.children.some(item => item.id !== id && item.name.toLocaleLowerCase('pt-BR') === clean.toLocaleLowerCase('pt-BR'))) throw new Error('Este nome já está sendo usado.');
      found.node.name = clean;
      commit();
      return found.node;
    },
    remove(id) {
      const found = find(id);
      if (!found || !found.parent) throw new Error('Este item não pode ser excluído.');
      found.parent.children = found.parent.children.filter(item => item.id !== id);
      commit();
      return found.node;
    },
    saveText(id, name, content, folderId = 'documents') {
      if (id) {
        const found = find(id);
        const node = found?.node;
        if (!node || node.type !== 'file') throw new Error('O documento não foi encontrado.');
        if (name?.trim()) {
          const clean = safeName(name);
          if (!clean) throw new Error('Digite um nome para o item.');
          if (found.parent.children.some(item => item.id !== id && item.name.toLocaleLowerCase('pt-BR') === clean.toLocaleLowerCase('pt-BR'))) throw new Error('Este nome já está sendo usado.');
          node.name = clean;
        }
        node.content = String(content);
        commit();
        return node;
      }
      return this.create(folderId, name || 'Sem título.txt', 'file', content);
    },
    search(query) {
      const needle = String(query || '').trim().toLocaleLowerCase('pt-BR');
      if (!needle) return [];
      const matches = [];
      const walk = node => {
        for (const child of node.children || []) {
          if (child.name.toLocaleLowerCase('pt-BR').includes(needle)) matches.push({ ...child, path: getPath(child.id) });
          if (child.type === 'folder') walk(child);
        }
      };
      walk(tree);
      return matches;
    },
    refresh() { tree = storage.loadFileSystem() || seedFileSystem(); return tree; }
  };
}
