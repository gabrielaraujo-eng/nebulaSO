import { mountSnake } from './games/snake.js';
import { mountMinesweeper } from './games/minesweeper.js';
import { mountSimon } from './games/simon.js';

const BEST_KEY = 'nebula:games:2048:best';
const MEMORY_SYMBOLS = ['✦', '◈', '☼', '✿', '●', '☾', '⬡', '❋'];

function readBest() {
  try { return Number(localStorage.getItem(BEST_KEY)) || 0; } catch { return 0; }
}

export const gamesApp = {
  title: 'Jogos', icon: 'gamepad-2', color: '#b6a7ff', width: 760, height: 590, minWidth: 350, minHeight: 420,
  render(container) {
    container.innerHTML = `<div class="app-shell games-app"><header class="games-heading"><div><span class="games-eyebrow">NÉBULA · ARCADE</span><h2>Hora de jogar.</h2><p>Seis jogos rápidos, direto no seu desktop.</p></div><span class="games-mark" aria-hidden="true"><i data-lucide="gamepad-2"></i></span></header><nav class="games-tabs" aria-label="Escolher jogo"><button type="button" data-game-tab="2048" class="is-active">2048</button><button type="button" data-game-tab="memory">Memória</button><button type="button" data-game-tab="tic">Jogo da velha</button><button type="button" data-game-tab="snake">Cobrinha</button><button type="button" data-game-tab="minesweeper">Campo minado</button><button type="button" data-game-tab="simon">Simon</button></nav><main class="games-stage" aria-live="polite"></main><footer class="games-footer"><span class="games-status">Feito para uma pausa.</span><span>Local · sem anúncios</span></footer></div>`;
    const stage = container.querySelector('.games-stage');
    const status = container.querySelector('.games-status');
    const tabs = [...container.querySelectorAll('[data-game-tab]')];
    let activeGame = '2048';
    let board = [];
    let score = 0;
    let best = readBest();
    let cards = [];
    let turns = 0;
    let locked = false;
    let tic = Array(9).fill('');
    let ticDone = false;
    let memoryRound = 0;
    let ticRound = 0;
    let activeCleanup = () => {};
    const timers = new Set();

    function later(callback, delay) {
      const id = window.setTimeout(() => { timers.delete(id); callback(); }, delay);
      timers.add(id);
      return id;
    }
    function renderTabs() { tabs.forEach(tab => tab.classList.toggle('is-active', tab.dataset.gameTab === activeGame)); }
    function emptyCells() { return board.map((value, index) => value ? -1 : index).filter(index => index >= 0); }
    function spawnTile() {
      const empty = emptyCells();
      if (!empty.length) return;
      board[empty[Math.floor(Math.random() * empty.length)]] = Math.random() < .9 ? 2 : 4;
    }
    function reset2048() { board = Array(16).fill(0); score = 0; spawnTile(); spawnTile(); render2048(); }
    function tileClass(value) { return value ? ` tile-${Math.min(value, 2048)}` : ' tile-empty'; }
    function render2048(message = '') {
      const over = emptyCells().length === 0 && !board.some((value, index) => (index % 4 < 3 && value === board[index + 1]) || (index < 12 && value === board[index + 4]));
      stage.innerHTML = `<section class="game-2048"><div class="game-scoreline"><div><span>2048</span><strong>Deslize, junte, chegue ao 2048.</strong></div><div class="game-score"><small>PONTOS</small><b>${score}</b></div><div class="game-score"><small>RECORDE</small><b>${best}</b></div><button class="button game-reset" type="button" data-game-reset="2048"><i data-lucide="rotate-cw"></i> Novo</button></div><div class="board-2048" role="grid" aria-label="Tabuleiro 2048">${board.map((value, index) => `<div role="gridcell" class="tile${tileClass(value)}" aria-label="${value || 'vazio'}">${value || ''}</div>`).join('')}</div><div class="game-directions" aria-label="Mover peças"><button type="button" data-move="up" aria-label="Mover para cima">↑</button><div><button type="button" data-move="left" aria-label="Mover para esquerda">←</button><button type="button" data-move="down" aria-label="Mover para baixo">↓</button><button type="button" data-move="right" aria-label="Mover para direita">→</button></div></div><p class="game-hint">Use as setas do teclado ou os controles. Cada combinação soma os pontos.</p>${message ? `<div class="game-message">${message}</div>` : over ? '<div class="game-message">Sem movimentos. Comece uma nova partida.</div>' : ''}</section>`;
      window.lucide?.createIcons?.();
    }
    function collapse(line) {
      const values = line.filter(Boolean);
      let gained = 0;
      for (let i = 0; i < values.length - 1; i++) {
        if (values[i] === values[i + 1]) { values[i] *= 2; gained += values[i]; values.splice(i + 1, 1); }
      }
      while (values.length < 4) values.push(0);
      return { values, gained };
    }
    function move(direction) {
      if (activeGame !== '2048') return;
      const before = board.join(',');
      let gained = 0;
      for (let lineNo = 0; lineNo < 4; lineNo++) {
        let indexes;
        if (direction === 'left' || direction === 'right') indexes = [0, 1, 2, 3].map(col => lineNo * 4 + col);
        else indexes = [0, 1, 2, 3].map(row => row * 4 + lineNo);
        if (direction === 'right' || direction === 'down') indexes.reverse();
        const result = collapse(indexes.map(index => board[index]));
        gained += result.gained;
        indexes.forEach((index, position) => { board[index] = result.values[position]; });
      }
      if (before === board.join(',')) return;
      score += gained;
      if (score > best) { best = score; try { localStorage.setItem(BEST_KEY, String(best)); } catch {} }
      spawnTile();
      render2048(board.some(value => value >= 2048) ? '2048 alcançado. Você pode continuar jogando.' : '');
    }
    function resetMemory() {
      memoryRound++;
      const symbols = [...MEMORY_SYMBOLS, ...MEMORY_SYMBOLS].sort(() => Math.random() - .5);
      cards = symbols.map((symbol, index) => ({ id: index, symbol, matched: false, open: false }));
      turns = 0; locked = false; renderMemory();
    }
    function renderMemory() {
      const matched = cards.filter(card => card.matched).length / 2;
      stage.innerHTML = `<section class="memory-game"><div class="game-scoreline"><div><span>MEMÓRIA</span><strong>Encontre os oito pares.</strong></div><div class="game-score"><small>JOGADAS</small><b>${turns}</b></div><div class="game-score"><small>PARES</small><b>${matched}/8</b></div><button class="button game-reset" type="button" data-game-reset="memory"><i data-lucide="rotate-cw"></i> Embaralhar</button></div><div class="memory-grid">${cards.map(card => `<button type="button" class="memory-card${card.open || card.matched ? ' is-open' : ''}${card.matched ? ' is-matched' : ''}" data-card="${card.id}" aria-label="${card.open || card.matched ? `Carta ${card.symbol}` : 'Carta virada'}" ${card.matched || card.open || locked ? 'disabled' : ''}>${card.open || card.matched ? card.symbol : '<i data-lucide="sparkles"></i>'}</button>`).join('')}</div><p class="game-hint">Abra duas cartas por vez. Os pares encontrados ficam revelados.</p>${matched === 8 ? '<div class="game-message">Boa memória. Você encontrou todos os pares.</div>' : ''}</section>`;
      window.lucide?.createIcons?.();
    }
    function chooseCard(id) {
      const card = cards[id];
      if (!card || card.open || card.matched || locked) return;
      card.open = true;
      const open = cards.filter(item => item.open && !item.matched);
      if (open.length === 2) {
        turns++;
        if (open[0].symbol === open[1].symbol) open.forEach(item => { item.matched = true; });
        else {
          locked = true; renderMemory();
          const round = memoryRound;
          later(() => {
            if (round !== memoryRound) return;
            cards.forEach(item => { if (!item.matched) item.open = false; });
            locked = false;
            if (activeGame === 'memory') renderMemory();
          }, 780);
          return;
        }
      }
      renderMemory();
    }
    function resetTic() { ticRound++; tic = Array(9).fill(''); ticDone = false; status.textContent = 'Você joga com X · Nébula com O.'; renderTic(); }
    function winner(cells) {
      const lines = [[0,1,2],[3,4,5],[6,7,8],[0,3,6],[1,4,7],[2,5,8],[0,4,8],[2,4,6]];
      return lines.find(([a,b,c]) => cells[a] && cells[a] === cells[b] && cells[b] === cells[c])?.map(i => i) || null;
    }
    function renderTic() {
      const win = winner(tic);
      const label = win ? (tic[win[0]] === 'X' ? 'Você venceu.' : 'Nébula venceu.') : tic.every(Boolean) ? 'Empate. Boa partida.' : 'Sua vez: escolha uma casa.';
      stage.innerHTML = `<section class="tic-game"><div class="game-scoreline"><div><span>JOGO DA VELHA</span><strong>Uma partida contra o Nébula.</strong></div><span class="tic-status">${label}</span><button class="button game-reset" type="button" data-game-reset="tic"><i data-lucide="rotate-cw"></i> Reiniciar</button></div><div class="tic-board" role="grid" aria-label="Tabuleiro do jogo da velha">${tic.map((mark, index) => `<button type="button" class="tic-cell${mark ? ` mark-${mark.toLowerCase()}` : ''}" data-tic-cell="${index}" aria-label="Casa ${index + 1}${mark ? `, ${mark}` : ''}" ${mark || ticDone ? 'disabled' : ''}>${mark}</button>`).join('')}</div><p class="game-hint">Você começa com X. O Nébula responde com O.</p></section>`;
      window.lucide?.createIcons?.();
    }
    function finishTic() {
      if (winner(tic)) { ticDone = true; if (activeGame === 'tic') renderTic(); return true; }
      if (tic.every(Boolean)) { ticDone = true; if (activeGame === 'tic') renderTic(); return true; }
      return false;
    }
    function playTic(index) {
      if (tic[index] || ticDone) return;
      tic[index] = 'X';
      if (finishTic()) return;
      const round = ticRound;
      later(() => {
        if (ticDone || round !== ticRound) return;
        const open = tic.map((value, i) => value ? -1 : i).filter(i => i >= 0);
        if (!open.length) return;
        const choice = open[Math.floor(Math.random() * open.length)];
        tic[choice] = 'O';
        if (!finishTic() && activeGame === 'tic') renderTic();
      }, 260);
      if (activeGame === 'tic') renderTic();
    }
    function showGame(game) {
      if (game === activeGame) return;
      activeCleanup();
      activeCleanup = () => {};
      activeGame = game; renderTabs();
      if (game === '2048') render2048();
      else if (game === 'memory') renderMemory();
      else if (game === 'tic') renderTic();
      else if (game === 'snake') activeCleanup = mountSnake(stage);
      else if (game === 'minesweeper') activeCleanup = mountMinesweeper(stage);
      else if (game === 'simon') activeCleanup = mountSimon(stage);
      window.lucide?.createIcons?.();
    }
    container.addEventListener('click', event => {
      const tab = event.target.closest('[data-game-tab]');
      if (tab) { showGame(tab.dataset.gameTab); return; }
      const reset = event.target.closest('[data-game-reset]');
      if (reset) { if (reset.dataset.gameReset === '2048') reset2048(); else if (reset.dataset.gameReset === 'memory') resetMemory(); else resetTic(); return; }
      const direction = event.target.closest('[data-move]')?.dataset.move;
      if (direction) { move(direction); return; }
      const memoryCard = event.target.closest('[data-card]');
      if (memoryCard) { chooseCard(Number(memoryCard.dataset.card)); return; }
      const cell = event.target.closest('[data-tic-cell]');
      if (cell) playTic(Number(cell.dataset.ticCell));
    });
    const onKey = event => {
      if (!container.closest('.app-window')?.classList.contains('is-active')) return;
      const directions = { ArrowUp: 'up', ArrowDown: 'down', ArrowLeft: 'left', ArrowRight: 'right' };
      if (activeGame === '2048' && directions[event.key]) { event.preventDefault(); move(directions[event.key]); }
    };
    window.addEventListener('keydown', onKey);
    reset2048();
    renderTabs();
    return () => { activeCleanup(); window.removeEventListener('keydown', onKey); timers.forEach(id => window.clearTimeout(id)); };
  }
};
