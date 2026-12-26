const FUNCTIONS = new Set(['sqrt', 'abs', 'sin', 'cos', 'tan', 'log', 'ln']);

function tokenize(source) {
  const tokens = [];
  const input = String(source);
  let i = 0;
  while (i < input.length) {
    const char = input[i];
    if (/\s/.test(char)) { i += 1; continue; }
    if (/[0-9.]/.test(char)) {
      let raw = char;
      i += 1;
      while (i < input.length && /[0-9.]/.test(input[i])) raw += input[i++];
      if ((raw.match(/\./g) || []).length > 1) throw new Error('Invalid number');
      const value = Number(raw);
      if (!Number.isFinite(value)) throw new Error('Invalid number');
      tokens.push({ type: 'number', value });
      continue;
    }
    if (/[a-z]/i.test(char)) {
      let name = char;
      i += 1;
      while (i < input.length && /[a-z]/i.test(input[i])) name += input[i++];
      tokens.push({ type: 'name', value: name.toLowerCase() });
      continue;
    }
    if ('+-*/^(),'.includes(char)) {
      tokens.push({ type: 'symbol', value: char });
      i += 1;
      continue;
    }
    throw new Error('Unsupported character in expression');
  }
  return tokens;
}

export function safeEval(expression) {
  const source = String(expression ?? '').trim();
  if (!source) throw new Error('Enter an expression');
  if (source.length > 160) throw new Error('Expression is too long');
  const tokens = tokenize(source);
  let index = 0;

  const peek = () => tokens[index];
  const take = () => tokens[index++];

  function parseExpression() {
    let value = parseTerm();
    while (peek()?.type === 'symbol' && (peek().value === '+' || peek().value === '-')) {
      const operator = take().value;
      const right = parseTerm();
      value = operator === '+' ? value + right : value - right;
    }
    return value;
  }

  function parseTerm() {
    let value = parsePower();
    while (peek()?.type === 'symbol' && (peek().value === '*' || peek().value === '/')) {
      const operator = take().value;
      const right = parsePower();
      if (operator === '/' && right === 0) throw new Error('Cannot divide by zero');
      value = operator === '*' ? value * right : value / right;
    }
    return value;
  }

  function parsePower() {
    let value = parseUnary();
    if (peek()?.type === 'symbol' && peek().value === '^') {
      take();
      value = value ** parsePower();
    }
    return value;
  }

  function parseUnary() {
    if (peek()?.type === 'symbol' && peek().value === '+') { take(); return parseUnary(); }
    if (peek()?.type === 'symbol' && peek().value === '-') { take(); return -parseUnary(); }
    return parsePrimary();
  }

  function parsePrimary() {
    const token = take();
    if (!token) throw new Error('Unexpected end of expression');
    if (token.type === 'number') return token.value;
    if (token.type === 'name') {
      if (token.value === 'pi') return Math.PI;
      if (token.value === 'e') return Math.E;
      if (!FUNCTIONS.has(token.value)) throw new Error(`Unknown name: ${token.value}`);
      if (take()?.value !== '(') throw new Error('Expected ( after function');
      const argument = parseExpression();
      if (take()?.value !== ')') throw new Error('Expected )');
      if (token.value === 'sqrt') {
        if (argument < 0) throw new Error('Square root needs a non-negative value');
        return Math.sqrt(argument);
      }
      if (token.value === 'abs') return Math.abs(argument);
      if (token.value === 'sin') return Math.sin(argument);
      if (token.value === 'cos') return Math.cos(argument);
      if (token.value === 'tan') return Math.tan(argument);
      if (token.value === 'ln') {
        if (argument <= 0) throw new Error('Logarithm needs a positive value');
        return Math.log(argument);
      }
      if (argument <= 0) throw new Error('Logarithm needs a positive value');
      return Math.log10(argument);
    }
    if (token.type === 'symbol' && token.value === '(') {
      const value = parseExpression();
      if (take()?.value !== ')') throw new Error('Expected )');
      return value;
    }
    throw new Error('Unexpected token');
  }

  const result = parseExpression();
  if (index !== tokens.length) throw new Error('Unexpected extra input');
  if (!Number.isFinite(result)) throw new Error('Result is not a finite number');
  return result;
}
