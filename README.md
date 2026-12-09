# Nébula — Sistema Operacional Web

Nébula é um desktop interativo que roda no navegador. Abra janelas, organize atalhos e use aplicativos que salvam seus dados localmente.

[![Banner do Nébula — Sistema Operacional Web](assets/nebula-banner.png)](https://gabrielaraujo-eng.github.io/nebulaSO/)

**[▶ Iniciar o Nébula agora](https://gabrielaraujo-eng.github.io/nebulaSO/)** · **[Ver o código no GitHub](https://github.com/gabrielaraujo-eng/nebulaSO)**

## Recursos

- Desktop responsivo com menu iniciar, barra de tarefas, relógio, tela de inicialização, bloqueio e desligamento simulados.
- Janelas independentes que podem ser movidas, redimensionadas, minimizadas, maximizadas, restauradas e fechadas.
- Explorador com pastas e arquivos de texto persistentes; bloco de notas para criar, editar e salvar documentos.
- Calculadora com operações básicas, porcentagem, decimais e histórico.
- Configurações de wallpaper, tema claro/escuro, cor de destaque, volume, sons e tamanho dos ícones.
- Navegador com páginas locais fictícias; gerenciador que lista janelas e encerra aplicativos.
- Arcade local com seis jogos: 2048 e Cobrinha guardam recordes; Memória, jogo da velha contra o Nébula, Campo Minado com primeiro clique seguro e Simon completam a coleção. Inclui teclado e controles de toque, sem serviços externos.
- Menu de contexto, busca, atalhos de teclado, notificações e personalização de atalhos.

As preferências e os arquivos fictícios ficam no `localStorage` deste navegador. O navegador simulado e os indicadores de desempenho são locais e ilustrativos; não acessam a internet nem as métricas reais do dispositivo.

## Tecnologias

HTML5, CSS3 e JavaScript puro com módulos ES. Interact.js cuida do movimento e redimensionamento das janelas. Lucide fornece os ícones. As duas bibliotecas são carregadas em versões fixas por CDN. Não há framework, TypeScript, backend, banco de dados ou etapa de build.

## Atalhos

- `Ctrl + K`: pesquisar aplicativos.
- `Ctrl + Alt + L`: bloquear a sessão fictícia.
- `Ctrl + Shift + Esc`: abrir o gerenciador de tarefas.
- `Ctrl + E`: abrir o explorador de arquivos.
- `F5` na área de trabalho: atualizar os atalhos.

## Estrutura

```text
index.html                  ponto de entrada e estrutura do desktop
css/                        estilos do sistema, desktop, janelas e aplicativos
js/main.js                  inicialização e integração dos módulos
js/window-manager.js        ciclo de vida e interações das janelas
js/storage.js               persistência local versionada
js/file-system.js           árvore fictícia de pastas e documentos
js/desktop.js               atalhos e organização do desktop
js/taskbar.js               barra, janelas em execução e relógio
js/start-menu.js            menu iniciar e pesquisa
js/notifications.js         notificações e diálogos
js/applications/            sete aplicativos independentes, incluindo a Arcade local
js/applications/games/      módulos de Cobrinha, Campo Minado e Simon
assets/icon.svg             marca vetorial do Nébula
```
