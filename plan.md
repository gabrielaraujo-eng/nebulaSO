# Plano — Sistema Operacional Web

## Abordagem

Aplicação estática, em português, com HTML semântico, CSS responsivo e JavaScript puro por módulos ES. O estado de preferências e do sistema de arquivos fictício será versionado no `localStorage`; a importação/exportação de arquivos reais não será simulada. As janelas serão criadas por um gerenciador comum e terão foco, minimizar, maximizar/restaurar, fechar e redimensionamento via Interact.js. Lucide fornece ícones e SortableJS não será necessário: ícones do desktop serão reposicionáveis com APIs nativas de arrastar e soltar. As bibliotecas entram por CDN com versão fixa.

O site não precisa de servidor ou banco: um servidor estático somente atende o preview; a publicação final será compatível com hospedagem estática e GitHub Pages. Controles e aplicativos manterão estado real dentro das capacidades de uma simulação de navegador, sem fingir acesso à internet, arquivos locais, hardware ou métricas reais do sistema operacional.

## Estrutura

- `index.html`: estrutura da tela de boot, bloqueio, área de trabalho, taskbar, menus, notificações e pontos de montagem dos aplicativos.
- `css/`: tokens e estilos-base, desktop/taskbar, janelas e aplicativos, com tema claro/escuro e breakpoints.
- `js/main.js`: inicialização, atalhos globais, ciclo boot/bloqueio/reinício/desligamento e coordenação dos módulos.
- `js/storage.js`: leitura/gravação versionada e tolerante a dados ausentes ou inválidos no `localStorage`.
- `js/window-manager.js`: ciclo de vida das janelas, foco/z-index, tarefas, minimizar, maximizar, restauração e Interact.js.
- `js/desktop.js`, `taskbar.js`, `start-menu.js`, `notifications.js`: ícones, menu iniciar, relógio, indicadores e mensagens.
- `js/file-system.js`: árvore fictícia persistente, operações e caminhos.
- `js/applications/`: explorador, calculadora, configurações, bloco de notas, navegador fictício, gerenciador de tarefas e Arcade local. `games.js` coordena os seis modos; `games/snake.js`, `games/minesweeper.js` e `games/simon.js` implementam os novos jogos.
- `assets/`: favicon e arte vetorial autoral de wallpaper, sem imagens externas necessárias à experiência inicial.
- `public/manus-routes.json`: rota raiz servida pelo preview.

## Direção visual

Três direções candidatas: desktop cromado inspirado em hardware futurista (0,06); “Nébula”, um desktop atmosférico de vidro fosco com superfícies azul-noite e cor ciano viva (0,08); estação retrô de terminal com fósforo verde (0,03). Escolhida: **Nébula**, uma interface de desktop contemporânea com identidade própria, inspirada na noção de luzes calmas sobre um espaço noturno, sem imitar um sistema comercial.

- **Movimento:** glassmorphism contido e visualização de desktop de alta fidelidade, equilibrando superfícies nítidas e transparências.
- **Princípios:** hierarquia legível; profundidade funcional; movimento curto e previsível; controles acessíveis por mouse, teclado e toque.
- **Cores:** azul-ardósia e índigo escuros dão contraste e calma; branco-gelo organiza o tema claro; ciano elétrico identifica foco/seleção, editável pelo usuário.
- **Layout:** área de trabalho livre e ampla; janelas sobrepostas em vez de grade de cartões; menu iniciar ancorado na barra inferior e painéis utilitários compactos.
- **Elementos assinatura:** marca orbital em forma de eclipse; contorno ciano de foco; taskbar translúcida com brilho sutil.
- **Interação:** clique traz janela à frente; duplo clique ou toque abre apps; alças e cabeçalhos diferenciam redimensionamento de movimentação; ações destrutivas pedem confirmação.
- **Animação:** boot breve com marca orbital; janelas surgem com fade/escala leve; menu e notificações entram sem deslocamento exagerado; respeitar `prefers-reduced-motion`.
- **Tipografia:** `Inter` por sistema/Arial como fallback, títulos compactos e textos funcionais legíveis; números tabulares no relógio e calculadora.
- **Essência de marca:** “um espaço de trabalho digital para explorar no navegador”; acessível, curioso, confiável.
- **Voz:** direta e calorosa. Exemplos: “Tudo no seu lugar.” e “Este espaço é seu.”
- **Logotipo:** órbita incompleta sobre um pequeno núcleo luminoso, renderizada em SVG; wordmark “Nébula” em caixa normal, sem depender de imagem raster.
- **Cor proprietária:** ciano glacial ajustável pelo usuário.

## Limites

É uma simulação, não um sistema operacional. O navegador fictício navega apenas por páginas locais embutidas. O uso e processamento no gerenciador de tarefas são indicadores ilustrativos, não dados de hardware. O localStorage tem limites de espaço do navegador e vale por perfil/origem; não existe sincronização em nuvem. Sons só tocam depois de interação do usuário e respeitam volume, estado silenciado e preferência de movimento/som.
