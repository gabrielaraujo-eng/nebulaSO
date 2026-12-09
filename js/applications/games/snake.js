const BEST_KEY = 'nebula:games:snake:best';
const SIZE = 12;
const OPPOSITE = { up: 'down', down: 'up', left: 'right', right: 'left' };
const DELTAS = { up: [-1, 0], down: [1, 0], left: [0, -1], right: [0, 1] };

function readBest() {
  try { return Number(localStorage.getItem(BEST_KEY)) || 0; } catch { return 0; }
}

export function mountSnake(stage) {
  let snake;
  let food;
  let direction;
  let queuedDirection;
  let score;
  let best = readBest();
  let running = true;
  let paused = false;
  let timer = 0;

  function randomFood() {
    const open = [];
    for (let row = 0; row < SIZE; row++) {
      for (let col = 0; col < SIZE; col++) {
        if (!snake.some(part => part.row === row && part.col === col)) open.push({ row, col });
      }
    }
    return open.length ? open[Math.floor(Math.random() * open.length)] : null;
  }

  function draw(message = '') {
    const cells = [];
    for (let row = 0; row < SIZE; row++) {
      for (let col = 0; col < SIZE; col++) {
        const part = snake.findIndex(piece => piece.row === row && piece.col === col);
        const isFood = food?.row === row && food?.col === col;
        const kind = part === 0 ? ' snake-head' : part > 0 ? ' snake-body' : isFood ? ' snake-food' : '';
        const glyph = part === 0 ? '●' : isFood ? '◆' : '';
        cells.push(`<span class="snake-cell${kind}"${part === 0 ? ' aria-label="Cabeça"' : ''}>${glyph}</span>`);
      }
    }
    stage.innerHTML = `<section class="snake-game"><div class="game-scoreline"><div><span>COBRINHA</span><strong>Coma, cresça e evite as bordas.</strong></div><div class="game-score"><small>PONTOS</small><b>${score}</b></div><div class="game-score"><small>RECORDE</small><b>${best}</b></div><button class="button game-reset" type="button" data-snake-reset>Novo</button></div><div class="snake-board" role="img" aria-label="Tabuleiro da Cobrinha, ${score} pontos">${cells.join('')}</div><div class="game-directions snake-directions" aria-label="Direção da Cobrinha"><button type="button" data-snake-dir="up" aria-label="Cima">↑</button><div><button type="button" data-snake-dir="left" aria-label="Esquerda">←</button><button type="button" data-snake-dir="down" aria-label="Baixo">↓</button><button type="button" data-snake-dir="right" aria-label="Direita">→</button></div></div><p class="game-hint">Setas do teclado ou controles de toque.${paused ? ' Partida pausada.' : ''}</p>${message ? `<div class="game-message">${message}</div>` : ''}<div class="snake-actions"><button class="button" type="button" data-snake-pause>${paused ? 'Continuar' : 'Pausar'}</button></div></section>`;
  }

  function startTimer() {
    if (!timer) timer = window.setInterval(tick, 165);
  }

  function startNew() {
    snake = [{ row: 5, col: 5 }, { row: 5, col: 4 }, { row: 5, col: 3 }];
    direction = 'right';
    queuedDirection = 'right';
    score = 0;
    running = true;
    paused = false;
    food = randomFood();
    draw();
    startTimer();
  }

  function setDirection(next) {
    if (!running || paused || !DELTAS[next] || OPPOSITE[direction] === next) return;
    queuedDirection = next;
  }

  function tick() {
    if (!running || paused) return;
    direction = queuedDirection;
    const [rowDelta, colDelta] = DELTAS[direction];
    const head = { row: snake[0].row + rowDelta, col: snake[0].col + colDelta };
    const eating = food && head.row === food.row && head.col === food.col;
    const collisionBody = eating ? snake : snake.slice(0, -1);
    if (head.row < 0 || head.row >= SIZE || head.col < 0 || head.col >= SIZE || collisionBody.some(part => part.row === head.row && part.col === head.col)) {
      running = false;
      window.clearInterval(timer);
      timer = 0;
      draw('Fim de jogo. Tente outra partida.');
      return;
    }
    snake.unshift(head);
    if (eating) {
      score += 10;
      if (score > best) {
        best = score;
        try { localStorage.setItem(BEST_KEY, String(best)); } catch {}
      }
      food = randomFood();
      if (!food) {
        running = false;
        window.clearInterval(timer);
        timer = 0;
        draw('Você venceu: preencheu todo o tabuleiro.');
        return;
      }
    } else snake.pop();
    draw();
  }

  function onClick(event) {
    const directionButton = event.target.closest('[data-snake-dir]');
    if (directionButton) { setDirection(directionButton.dataset.snakeDir); return; }
    if (event.target.closest('[data-snake-reset]')) { startNew(); return; }
    if (event.target.closest('[data-snake-pause]')) { paused = !paused; draw(); }
  }

  function onKey(event) {
    if (!stage.closest('.app-window')?.classList.contains('is-active')) return;
    const keys = { ArrowUp: 'up', ArrowDown: 'down', ArrowLeft: 'left', ArrowRight: 'right', w: 'up', s: 'down', a: 'left', d: 'right' };
    const next = keys[event.key];
    if (next) { event.preventDefault(); setDirection(next); }
  }

  stage.addEventListener('click', onClick);
  window.addEventListener('keydown', onKey);
  startNew();
  return () => {
    stage.removeEventListener('click', onClick);
    window.removeEventListener('keydown', onKey);
    window.clearInterval(timer);
  };
}
