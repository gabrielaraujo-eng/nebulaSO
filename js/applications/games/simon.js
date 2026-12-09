const BEST_KEY = 'nebula:games:simon:best';
const COLORS = ['coral', 'blue', 'amber', 'mint'];

function readBest() {
  try { return Number(localStorage.getItem(BEST_KEY)) || 0; } catch { return 0; }
}

export function mountSimon(stage) {
  let sequence = [];
  let inputIndex = 0;
  let accepting = false;
  let best = readBest();
  const timers = new Set();

  function later(callback, delay) {
    const id = window.setTimeout(() => { timers.delete(id); callback(); }, delay);
    timers.add(id);
    return id;
  }

  function setStatus(text) {
    const status = stage.querySelector('.simon-status');
    if (status) status.textContent = text;
  }

  function light(color, on) {
    const pad = stage.querySelector(`[data-simon-pad="${color}"]`);
    if (pad) {
      pad.classList.toggle('is-lit', on);
      pad.setAttribute('aria-pressed', String(on));
    }
  }

  function render() {
    stage.innerHTML = `<section class="simon-game"><div class="game-scoreline"><div><span>SIMON</span><strong>Repita a sequência de cores.</strong></div><div class="game-score"><small>RODADA</small><b>${sequence.length}</b></div><div class="game-score"><small>RECORDE</small><b>${best}</b></div><button class="button game-reset" type="button" data-simon-start>${sequence.length ? 'Recomeçar' : 'Começar'}</button></div><div class="simon-board" role="group" aria-label="Quatro cores do Simon">${COLORS.map((color, index) => `<button type="button" class="simon-pad" data-color="${color}" data-simon-pad="${color}" aria-label="Cor ${index + 1}" aria-pressed="false"></button>`).join('')}</div><p class="simon-status" aria-live="polite">Pressione Começar para iniciar.</p><p class="game-hint">Observe as luzes e repita com toque ou teclas 1 a 4.</p></section>`;
  }

  function playSequence() {
    accepting = false;
    setStatus('Observe a sequência…');
    let step = 0;
    function playNext() {
      if (step >= sequence.length) {
        accepting = true;
        inputIndex = 0;
        setStatus('Sua vez. Repita a sequência.');
        return;
      }
      const color = COLORS[sequence[step]];
      light(color, true);
      later(() => {
        light(color, false);
        step++;
        later(playNext, 150);
      }, 320);
    }
    later(playNext, 280);
  }

  function nextRound() {
    sequence.push(Math.floor(Math.random() * COLORS.length));
    render();
    playSequence();
  }

  function start() {
    timers.forEach(id => window.clearTimeout(id));
    timers.clear();
    COLORS.forEach(color => light(color, false));
    sequence = [];
    inputIndex = 0;
    accepting = false;
    nextRound();
  }

  function choose(color) {
    const index = COLORS.indexOf(color);
    if (!accepting || index < 0) return;
    accepting = false;
    light(color, true);
    later(() => light(color, false), 130);
    if (sequence[inputIndex] !== index) {
      const cleared = Math.max(0, sequence.length - 1);
      if (cleared > best) {
        best = cleared;
        try { localStorage.setItem(BEST_KEY, String(best)); } catch {}
      }
      setStatus(`Fim da sequência. Você chegou à rodada ${sequence.length}.`);
      const startButton = stage.querySelector('[data-simon-start]');
      if (startButton) startButton.textContent = 'Tentar de novo';
      return;
    }
    inputIndex++;
    if (inputIndex === sequence.length) {
      if (sequence.length > best) {
        best = sequence.length;
        try { localStorage.setItem(BEST_KEY, String(best)); } catch {}
      }
      setStatus('Boa! Preparando a próxima rodada…');
      later(nextRound, 650);
    } else accepting = true;
  }

  function onClick(event) {
    if (event.target.closest('[data-simon-start]')) { start(); return; }
    const pad = event.target.closest('[data-simon-pad]');
    if (pad) choose(pad.dataset.simonPad);
  }

  function onKey(event) {
    if (!stage.closest('.app-window')?.classList.contains('is-active')) return;
    const index = Number(event.key) - 1;
    if (index >= 0 && index < COLORS.length) {
      event.preventDefault();
      choose(COLORS[index]);
    }
  }

  stage.addEventListener('click', onClick);
  window.addEventListener('keydown', onKey);
  render();
  return () => {
    stage.removeEventListener('click', onClick);
    window.removeEventListener('keydown', onKey);
    timers.forEach(id => window.clearTimeout(id));
    timers.clear();
  };
}
