const SIDE = 9;
const MINE_COUNT = 10;
const CELL_COUNT = SIDE * SIDE;

export function mountMinesweeper(stage) {
  let cells = [];
  let state = 'ready';
  let flagMode = false;
  let opened = 0;

  function neighbors(index) {
    const row = Math.floor(index / SIDE);
    const col = index % SIDE;
    const result = [];
    for (let dr = -1; dr <= 1; dr++) {
      for (let dc = -1; dc <= 1; dc++) {
        if (!dr && !dc) continue;
        const r = row + dr;
        const c = col + dc;
        if (r >= 0 && r < SIDE && c >= 0 && c < SIDE) result.push(r * SIDE + c);
      }
    }
    return result;
  }

  function reset() {
    cells = Array.from({ length: CELL_COUNT }, () => ({ mine: false, open: false, flagged: false, count: 0 }));
    state = 'ready';
    flagMode = false;
    opened = 0;
    draw();
  }

  function placeMines(safeIndex) {
    const choices = Array.from({ length: CELL_COUNT }, (_, index) => index).filter(index => index !== safeIndex);
    for (let i = choices.length - 1; i > 0; i--) {
      const j = Math.floor(Math.random() * (i + 1));
      [choices[i], choices[j]] = [choices[j], choices[i]];
    }
    choices.slice(0, MINE_COUNT).forEach(index => { cells[index].mine = true; });
    cells.forEach((cell, index) => { cell.count = neighbors(index).filter(next => cells[next].mine).length; });
    state = 'playing';
  }

  function draw() {
    const flagged = cells.filter(cell => cell.flagged).length;
    const status = state === 'ready' ? 'Primeiro clique seguro' : state === 'won' ? 'Campo limpo. Você venceu!' : state === 'lost' ? 'Você encontrou uma mina.' : 'Encontre as minas sem clicar nelas.';
    const grid = cells.map((cell, index) => {
      const lostMine = state === 'lost' && cell.mine;
      const label = cell.open ? (cell.mine ? 'Mina' : cell.count ? `${cell.count} vizinhas` : 'Vazia') : cell.flagged ? 'Bandeira' : `Casa ${index + 1}`;
      const content = cell.open ? (cell.mine ? '✹' : cell.count || '') : lostMine ? '✹' : cell.flagged ? '⚑' : '';
      const classes = `mine-cell${cell.open ? ' is-open' : ''}${cell.mine && (cell.open || lostMine) ? ' is-mine' : ''}${cell.flagged ? ' is-flagged' : ''}`;
      return `<button type="button" class="${classes}" data-mine-cell="${index}" data-count="${cell.count}" aria-label="${label}" ${cell.open || state === 'won' || state === 'lost' ? 'disabled' : ''}>${content}</button>`;
    }).join('');
    stage.innerHTML = `<section class="minesweeper-game"><div class="game-scoreline"><div><span>CAMPO MINADO</span><strong>Abra as casas sem encontrar minas.</strong></div><div class="game-score"><small>MINAS</small><b>${Math.max(0, MINE_COUNT - flagged)}</b></div><button class="button game-reset" type="button" data-mine-reset aria-label="Nova partida">Novo</button></div><div class="mine-status" aria-live="polite">${status}</div><div class="mine-board" role="grid" aria-label="Campo minado 9 por 9">${grid}</div><div class="mine-controls"><button class="button${flagMode ? ' is-selected' : ''}" type="button" data-mine-flag-toggle aria-pressed="${flagMode}">${flagMode ? 'Bandeira: ligada' : 'Marcar bandeira'}</button><span>Clique direito ou ative bandeira no toque.</span></div></section>`;
  }

  function toggleFlag(index) {
    const cell = cells[index];
    if (!cell || cell.open || state === 'won' || state === 'lost') return;
    const flags = cells.filter(item => item.flagged).length;
    if (!cell.flagged && flags >= MINE_COUNT) return;
    cell.flagged = !cell.flagged;
    draw();
  }

  function reveal(index) {
    const first = cells[index];
    if (!first || first.open || first.flagged || state === 'won' || state === 'lost') return;
    if (state === 'ready') placeMines(index);
    if (cells[index].mine) {
      cells[index].open = true;
      state = 'lost';
      draw();
      return;
    }
    const stack = [index];
    const seen = new Set();
    while (stack.length) {
      const current = stack.pop();
      if (seen.has(current)) continue;
      seen.add(current);
      const cell = cells[current];
      if (!cell || cell.open || cell.flagged || cell.mine) continue;
      cell.open = true;
      opened++;
      if (cell.count === 0) stack.push(...neighbors(current));
    }
    if (opened === CELL_COUNT - MINE_COUNT) state = 'won';
    draw();
  }

  function onClick(event) {
    if (event.target.closest('[data-mine-reset]')) { reset(); return; }
    if (event.target.closest('[data-mine-flag-toggle]')) { flagMode = !flagMode; draw(); return; }
    const cell = event.target.closest('[data-mine-cell]');
    if (!cell) return;
    const index = Number(cell.dataset.mineCell);
    if (flagMode) toggleFlag(index); else reveal(index);
  }

  function onContextMenu(event) {
    const cell = event.target.closest('[data-mine-cell]');
    if (!cell) return;
    event.preventDefault();
    toggleFlag(Number(cell.dataset.mineCell));
  }

  stage.addEventListener('click', onClick);
  stage.addEventListener('contextmenu', onContextMenu);
  reset();
  return () => {
    stage.removeEventListener('click', onClick);
    stage.removeEventListener('contextmenu', onContextMenu);
  };
}
