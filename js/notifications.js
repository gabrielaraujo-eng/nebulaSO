export function createNotifications({ toastRegion, panel, list, topButton, clearButton }) {
  let items = [];
  let toastId = 0;

  function renderList() {
    if (!items.length) {
      list.innerHTML = '<div class="empty-state compact"><span class="empty-icon"><i data-lucide="bell-off"></i></span><strong>Tudo em dia</strong><p>Suas notificações aparecerão aqui.</p></div>';
    } else {
      list.innerHTML = items.map(item => `<article class="notification-card"><i data-lucide="${item.icon}"></i><div><strong>${escapeHtml(item.title)}</strong><p>${escapeHtml(item.message)}</p><time>${escapeHtml(item.time)}</time></div></article>`).join('');
    }
    window.lucide?.createIcons?.();
    topButton.querySelector('.notification-dot')?.toggleAttribute('hidden', items.length === 0);
  }

  function notify(title, message, icon = 'sparkles', options = {}) {
    const time = new Intl.DateTimeFormat('pt-BR', { hour: '2-digit', minute: '2-digit' }).format(new Date());
    const item = { id: Date.now() + Math.random(), title, message, icon, time };
    items.unshift(item);
    items = items.slice(0, 12);
    renderList();
    if (options.quiet) return item;
    const toast = document.createElement('div');
    toast.className = 'toast';
    toast.dataset.toast = String(++toastId);
    toast.innerHTML = `<span class="toast-icon"><i data-lucide="${icon}"></i></span><span class="toast-copy"><strong>${escapeHtml(title)}</strong><span>${escapeHtml(message)}</span></span>`;
    toastRegion.append(toast);
    window.lucide?.createIcons?.();
    window.setTimeout(() => { toast.style.opacity = '0'; toast.style.transform = 'translateY(6px)'; window.setTimeout(() => toast.remove(), 220); }, 3600);
    return item;
  }

  function toggle() {
    const opening = panel.hidden;
    panel.hidden = !opening;
    topButton.setAttribute('aria-expanded', String(opening));
    if (opening) renderList();
  }

  topButton.addEventListener('click', toggle);
  clearButton.addEventListener('click', () => { items = []; renderList(); });
  return { notify, toggle, getAll: () => [...items] };
}

export function createDialogs(root) {
  function open({ title, message = '', value = '', placeholder = '', confirmText = 'Confirmar', cancelText = 'Cancelar', danger = false, input = true }) {
    return new Promise(resolve => {
      const overlay = document.createElement('div');
      overlay.className = 'dialog-overlay';
      const card = document.createElement('form');
      card.className = 'dialog-card';
      card.innerHTML = `<h2>${escapeHtml(title)}</h2>${message ? `<p>${escapeHtml(message)}</p>` : ''}${input ? `<input class="field" name="value" type="text" value="${escapeAttribute(value)}" placeholder="${escapeAttribute(placeholder)}" autocomplete="off">` : ''}<div class="dialog-actions"><button class="button dialog-cancel" type="button">${escapeHtml(cancelText)}</button><button class="button ${danger ? 'button-danger' : 'button-primary'} dialog-confirm" type="submit">${escapeHtml(confirmText)}</button></div>`;
      overlay.append(card);
      root.append(overlay);
      const field = card.querySelector('input');
      const finish = result => { overlay.remove(); resolve(result); };
      card.querySelector('.dialog-cancel').addEventListener('click', () => finish(null));
      card.addEventListener('submit', event => { event.preventDefault(); finish(input ? field.value.trim() : true); });
      overlay.addEventListener('pointerdown', event => { if (event.target === overlay) finish(null); });
      card.addEventListener('keydown', event => { if (event.key === 'Escape') finish(null); });
      if (field) { field.focus(); field.select(); }
      else card.querySelector('.dialog-confirm').focus();
    });
  }
  return {
    prompt: (title, value = '', placeholder = '') => open({ title, value, placeholder, input: true }),
    confirm: (title, message = '', danger = false) => open({ title, message, input: false, confirmText: danger ? 'Excluir' : 'Continuar', danger })
  };
}

function escapeHtml(value) {
  return String(value).replace(/[&<>"']/g, char => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[char]));
}
function escapeAttribute(value) { return escapeHtml(value).replace(/`/g, '&#96;'); }
