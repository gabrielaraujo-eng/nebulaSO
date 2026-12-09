const PAGES = {
  inicio: { title: 'Um lugar para as suas ideias.', subtitle: 'O seu desktop acompanha seu ritmo. Abra um aplicativo, ajuste o espaço e deixe o resto acontecer.', links: [['folder-open','Seus arquivos','Organize documentos e pastas.','arquivos'],['calculator','Calculadora','Faça uma conta rápida.','dicas'],['settings','Personalizar','Escolha as cores do seu desktop.','personalizar']] },
  arquivos: { title: 'Tudo no seu lugar.', subtitle: 'O Explorador de arquivos guarda o que você cria neste navegador. Pastas, documentos e notas continuam aqui quando voltar.', links: [['file-text','Documentos','Abra o explorador para ver seus arquivos.','arquivos'],['notebook-pen','Bloco de notas','Anote uma ideia e salve no seu espaço.','notas']] },
  dicas: { title: 'Atalhos que ajudam.', subtitle: 'Use Ctrl + Alt + L para bloquear a sessão. Pressione Ctrl + K para pesquisar aplicativos. Clique duas vezes em um ícone para abrir.', links: [['keyboard','Teclado','Os aplicativos respondem a atalhos comuns.','atalhos'],['layout-dashboard','Área de trabalho','Clique com o botão direito para ver opções.','personalizar']] },
  personalizar: { title: 'Este espaço é seu.', subtitle: 'Abra Configurações para escolher outro papel de parede, tema, cor de destaque, volume e tamanho dos ícones.', links: [['palette','Aparência','Quatro wallpapers e duas opções de tema.','personalizar'],['monitor','Desktop','Ajuste o tamanho dos ícones.','personalizar']] },
  notas: { title: 'Guarde o que importa.', subtitle: 'O Bloco de notas salva documentos no Explorador. As alterações são armazenadas localmente neste navegador.', links: [['notebook-pen','Criar uma nota','Abra o Bloco de notas no menu iniciar.','notas'],['hard-drive','Armazenamento local','Os dados ficam no localStorage do navegador.','arquivos']] },
  atalhos: { title: 'Atalhos rápidos.', subtitle: 'Ctrl + K pesquisa aplicativos. Ctrl + Alt + L bloqueia a sessão. Escape fecha menus e painéis abertos.', links: [['search','Pesquisar','Abra a busca de aplicativos.','atalhos'],['lock-keyhole','Bloquear sessão','A tela de bloqueio não protege o dispositivo.','atalhos']] }
};

export const browserApp = {
  title: 'Navegador', icon: 'globe-2', color: '#a4d7ff', width: 790, height: 530, minWidth: 380, minHeight: 300,
  render(container, ctx) {
    container.innerHTML = `<div class="app-shell fake-browser"><div class="browser-toolbar"><button class="icon-button" data-nav="back" aria-label="Voltar"><i data-lucide="arrow-left"></i></button><button class="icon-button" data-nav="forward" aria-label="Avançar"><i data-lucide="arrow-right"></i></button><button class="icon-button" data-nav="home" aria-label="Início"><i data-lucide="house"></i></button><form class="browser-address"><i data-lucide="shield-check"></i><input aria-label="Endereço local" value="nebula://inicio"><button class="icon-button" type="submit" aria-label="Abrir página"><i data-lucide="arrow-right"></i></button></form><button class="icon-button" data-nav="reload" aria-label="Atualizar"><i data-lucide="rotate-cw"></i></button></div><div class="browser-content"></div></div>`;
    const content = container.querySelector('.browser-content');
    const input = container.querySelector('.browser-address input');
    let history = ['inicio']; let index = 0;
    function renderPage(pageId) {
      const page = PAGES[pageId];
      if (!page) {
        content.innerHTML = `<div class="browser-article"><span class="crumb">Nébula / Página local</span><h2>Este endereço não existe</h2><p>O navegador fictício abre apenas páginas internas do Nébula. A internet não está conectada a esta janela.</p><button class="browser-local-link" data-local-page="inicio">Voltar à página inicial</button></div>`;
        input.value = `nebula://${pageId}`;
        return;
      }
      input.value = `nebula://${pageId}`;
      content.innerHTML = `<section class="browser-hero"><div class="browser-logo"><span class="orbit-mark"><i></i></span> Nébula / Espaço pessoal</div><h2>${page.title}</h2><p>${page.subtitle}</p></section><section class="browser-home-links"><h3>Explore o desktop</h3><div class="browser-link-grid">${page.links.map(([icon,title,desc,id]) => `<button class="browser-link-card" type="button" data-local-page="${id}" ${title === 'Seus arquivos' ? 'data-open-app="explorer"' : ''} ${title === 'Calculadora' ? 'data-open-app="calculator"' : ''} ${title === 'Personalizar' ? 'data-open-app="settings"' : ''}><i data-lucide="${icon}"></i><strong>${title}</strong><small>${desc}</small></button>`).join('')}</div></section>`;
      window.lucide?.createIcons?.();
    }
    function navigate(value, record = true) {
      const slug = String(value).replace(/^nebula:\/\//i, '').replace(/^\/+|\/+$/g, '').split(/[?#]/)[0] || 'inicio';
      if (record) { history = history.slice(0, index + 1); history.push(slug); index = history.length - 1; }
      renderPage(slug);
    }
    content.addEventListener('click', event => {
      const app = event.target.closest('[data-open-app]')?.dataset.openApp;
      const page = event.target.closest('[data-local-page]')?.dataset.localPage;
      if (app) { ctx.openApp(app); return; }
      if (page) navigate(page);
    });
    container.querySelector('.browser-address').addEventListener('submit', event => { event.preventDefault(); navigate(input.value); });
    container.querySelector('.browser-toolbar').addEventListener('click', event => {
      const action = event.target.closest('[data-nav]')?.dataset.nav;
      if (action === 'home') navigate('inicio');
      if (action === 'back' && index > 0) { index--; renderPage(history[index]); }
      if (action === 'forward' && index < history.length - 1) { index++; renderPage(history[index]); }
      if (action === 'reload') renderPage(history[index]);
    });
    renderPage('inicio');
  }
};
