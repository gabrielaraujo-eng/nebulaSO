function calculate(source) {
  const input = source.replace(/\s+/g, '');
  if (!input || !/^[\d.+\-*/()%]+$/.test(input)) throw new Error('Expressão inválida');
  const tokens = input.match(/(?:\d+\.?\d*|\.\d+|[()+\-*/%])/g) || [];
  if (tokens.join('') !== input) throw new Error('Expressão inválida');
  let index = 0;
  function expression() {
    let value = term();
    while (tokens[index] === '+' || tokens[index] === '-') {
      const op = tokens[index++]; const right = term(); value = op === '+' ? value + right : value - right;
    }
    return value;
  }
  function term() {
    let value = unary();
    while (tokens[index] === '*' || tokens[index] === '/') {
      const op = tokens[index++]; const right = unary();
      if (op === '/' && right === 0) throw new Error('Não é possível dividir por zero');
      value = op === '*' ? value * right : value / right;
    }
    return value;
  }
  function unary() {
    if (tokens[index] === '+') { index++; return unary(); }
    if (tokens[index] === '-') { index++; return -unary(); }
    let value = primary();
    while (tokens[index] === '%') { index++; value /= 100; }
    return value;
  }
  function primary() {
    const token = tokens[index++];
    if (token === '(') {
      const value = expression();
      if (tokens[index++] !== ')') throw new Error('Parênteses incompletos');
      return value;
    }
    const value = Number(token);
    if (!Number.isFinite(value)) throw new Error('Número inválido');
    return value;
  }
  const result = expression();
  if (index !== tokens.length || !Number.isFinite(result)) throw new Error('Expressão incompleta');
  return Number.parseFloat(result.toPrecision(12));
}

export const calculatorApp = {
  title: 'Calculadora', icon: 'calculator', color: '#a7cfff', width: 365, height: 500, minWidth: 320, minHeight: 390, singleInstance: true,
  render(container) {
    container.innerHTML = `<div class="app-shell calculator"><div class="calc-top"><span>PADRÃO</span><button class="calc-history" type="button">${'<i data-lucide="history"></i>'} Histórico</button></div><div class="calc-display"><div class="calc-expression" aria-live="polite"></div><div class="calc-result">0</div></div><div class="calc-grid"></div><div class="calc-history-list" hidden><div class="app-section-title">Cálculos recentes</div><div class="calc-history-items"></div><button class="button calc-history-clear" type="button">Limpar histórico</button></div></div>`;
    const buttons = [
      ['AC','clear','is-clear'],['( )','paren','is-operator'],['%','percent','is-operator'],['÷','/','is-operator'],
      ['7','7',''],['8','8',''],['9','9',''],['×','*','is-operator'],
      ['4','4',''],['5','5',''],['6','6',''],['−','-','is-operator'],
      ['1','1',''],['2','2',''],['3','3',''],['+','+','is-operator'],
      ['±','sign','is-operator'],['0','0',''],[',','.',''],['=','equal','is-equal']
    ];
    const grid = container.querySelector('.calc-grid');
    grid.innerHTML = buttons.map(([label, action, cls]) => `<button class="calc-key ${cls}" type="button" data-key="${action}">${label}</button>`).join('');
    const exprDisplay = container.querySelector('.calc-expression');
    const resultDisplay = container.querySelector('.calc-result');
    const historyPanel = container.querySelector('.calc-history-list');
    const historyItems = container.querySelector('.calc-history-items');
    let expression = '';
    let resultShown = false;
    let openParen = false;
    let history = [];
    function pretty(value) { return String(value).replace(/\./g, ','); }
    function update() { exprDisplay.textContent = expression.replace(/\*/g, '×').replace(/\//g, '÷').replace(/-/g, '−'); }
    function press(action) {
      if (action === 'clear') { expression = ''; resultDisplay.textContent = '0'; resultShown = false; update(); return; }
      if (action === 'equal') {
        try {
          const result = calculate(expression);
          history.unshift({ expression, result }); history = history.slice(0, 20);
          resultDisplay.textContent = pretty(result); exprDisplay.textContent = `${expression.replace(/\*/g,'×').replace(/\//g,'÷')} =`;
          expression = String(result); resultShown = true; renderHistory(); return;
        } catch (error) { resultDisplay.textContent = error.message; return; }
      }
      if (action === 'paren') { expression += openParen ? ')' : '('; openParen = !openParen; resultShown = false; update(); return; }
      if (action === 'percent') { expression += '%'; resultShown = false; update(); return; }
      if (action === 'sign') {
        const match = expression.match(/(\d+\.?\d*|\.\d+)$/);
        if (match) { const start = match.index; const prefix = expression.slice(0,start); expression = prefix.endsWith('-') ? prefix.slice(0,-1) + match[0] : prefix + '-' + match[0]; }
        else if (!expression) expression = '-';
        resultShown = false; update(); return;
      }
      if (['+','-','*','/'].includes(action)) {
        if (!expression && action !== '-') return;
        if (/[+\-*/]$/.test(expression)) expression = expression.slice(0,-1);
        expression += action; resultShown = false; update(); return;
      }
      if (action === '.') {
        const last = expression.split(/[+\-*/()%]/).pop();
        if (last.includes('.')) return;
        if (!last) expression += '0';
      }
      if (resultShown) { expression = ''; resultShown = false; }
      expression += action; resultDisplay.textContent = expression.replace(/\./g, ','); update();
    }
    function renderHistory() {
      historyItems.innerHTML = history.length ? history.map(item => `<button class="history-item" type="button"><small>${item.expression.replace(/</g,'&lt;').replace(/>/g,'&gt;')}</small><strong>${pretty(item.result)}</strong></button>`).join('') : '<div class="empty-state compact"><p>Nenhum cálculo recente.</p></div>';
      [...historyItems.querySelectorAll('.history-item')].forEach((button, index) => button.addEventListener('click', () => { expression = String(history[index].result); resultDisplay.textContent = pretty(history[index].result); update(); historyPanel.hidden = true; }));
    }
    grid.addEventListener('click', event => { const action = event.target.closest('[data-key]')?.dataset.key; if (action) press(action); });
    container.querySelector('.calc-history').addEventListener('click', () => { historyPanel.hidden = !historyPanel.hidden; renderHistory(); });
    container.querySelector('.calc-history-clear').addEventListener('click', () => { history = []; renderHistory(); });
    const onKey = event => {
      if (!container.closest('.app-window')?.classList.contains('is-active')) return;
      if (/^[0-9]$/.test(event.key)) press(event.key);
      else if (['+','-','*','/','%','.'].includes(event.key)) press(event.key);
      else if (event.key === 'Enter' || event.key === '=') { event.preventDefault(); press('equal'); }
      else if (event.key === 'Backspace') { expression = expression.slice(0,-1); update(); }
      else if (event.key === 'Escape') press('clear');
    };
    window.addEventListener('keydown', onKey);
    window.lucide?.createIcons?.();
    return () => window.removeEventListener('keydown', onKey);
  }
};
